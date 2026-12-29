import threading
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from unittest.mock import patch

import pytest

from django.core.cache import cache
from django.core.signing import TimestampSigner
from django.db import connection
from django.utils import timezone

from core.helpers.constants import (
    MAX_FOLLOW_UP_QUESTIONS,
    SESSION_TOKEN_MAX_AGE_SECONDS,
    SESSION_TOKEN_SALT,
)
from core.helpers.exceptions import FollowUpLimitReachedError, InvalidConversationError
from core.services.conversation_service import (
    release_follow_up,
    reserve_follow_up,
    start_conversation,
)

# These tests use the real DatabaseCache, unlike the view tests: the in-memory
# cache has its own atomic `incr` that keeps the timeout, so it would hide the
# bugs that the numbered slots prevent.

SESSION_ID = "session-a"
OTHER_SESSION_ID = "session-b"


def _start_conversation_seconds_ago(seconds: int) -> str:
    with patch("time.time", return_value=time.time() - seconds):
        return start_conversation(SESSION_ID)


def _use_all_follow_ups(token: str) -> None:
    for _ in range(MAX_FOLLOW_UP_QUESTIONS):
        reserve_follow_up(token, SESSION_ID)


# Test that the follow up after the last allowed one is rejected (the view maps it to a 403)
@pytest.mark.django_db
def test_reserve_follow_up_raises_when_the_limit_is_reached():
    token = start_conversation(SESSION_ID)

    numbers = [reserve_follow_up(token, SESSION_ID).number for _ in range(MAX_FOLLOW_UP_QUESTIONS)]

    assert numbers == list(range(1, MAX_FOLLOW_UP_QUESTIONS + 1))
    with pytest.raises(FollowUpLimitReachedError):
        reserve_follow_up(token, SESSION_ID)


# Test that a new recording starts with all its follow ups, even in the same session
@pytest.mark.django_db
def test_reserve_follow_up_counts_each_conversation_separately():
    _use_all_follow_ups(start_conversation(SESSION_ID))

    assert reserve_follow_up(start_conversation(SESSION_ID), SESSION_ID).number == 1


# Test the tokens that weren't signed as a conversation by the backend (the view maps it to a 409)
@pytest.mark.parametrize(
    "make_token",
    [
        pytest.param(lambda: "not-a-token", id="malformed"),
        pytest.param(lambda: start_conversation(SESSION_ID) + "x", id="modified-signature"),
        pytest.param(
            lambda: start_conversation(OTHER_SESSION_ID).replace(OTHER_SESSION_ID, SESSION_ID),
            id="modified-session",
        ),
        pytest.param(
            lambda: TimestampSigner(salt=SESSION_TOKEN_SALT).sign(f"{SESSION_ID}:abc"),
            id="signed-as-session-token",
        ),
    ],
)
def test_reserve_follow_up_raises_for_an_invalid_token(make_token):
    with pytest.raises(InvalidConversationError):
        reserve_follow_up(make_token(), SESSION_ID)


def test_reserve_follow_up_raises_for_an_expired_token():
    token = _start_conversation_seconds_ago(SESSION_TOKEN_MAX_AGE_SECONDS + 1)

    with pytest.raises(InvalidConversationError):
        reserve_follow_up(token, SESSION_ID)


@pytest.mark.django_db
def test_reserve_follow_up_accepts_a_token_close_to_expiring():
    token = _start_conversation_seconds_ago(SESSION_TOKEN_MAX_AGE_SECONDS - 60)

    assert reserve_follow_up(token, SESSION_ID).number == 1


# Test that another session can't use the token, nor spend the follow ups of its owner
@pytest.mark.django_db
def test_reserve_follow_up_raises_for_a_token_from_another_session():
    token = start_conversation(SESSION_ID)

    with pytest.raises(InvalidConversationError):
        reserve_follow_up(token, OTHER_SESSION_ID)

    assert reserve_follow_up(token, SESSION_ID).number == 1


# Test that a failed answer doesn't move the counter: the same slot is free again
@pytest.mark.django_db
def test_release_follow_up_gives_the_slot_back():
    token = start_conversation(SESSION_ID)
    reserve_follow_up(token, SESSION_ID)
    failed_slot = reserve_follow_up(token, SESSION_ID)

    release_follow_up(failed_slot)

    assert reserve_follow_up(token, SESSION_ID) == failed_slot
    with pytest.raises(FollowUpLimitReachedError):
        reserve_follow_up(token, SESSION_ID)


# Test that releasing a slot that no longer exists doesn't hide the original error
@pytest.mark.django_db
def test_release_follow_up_ignores_a_slot_that_no_longer_exists():
    slot = reserve_follow_up(start_conversation(SESSION_ID), SESSION_ID)
    cache.delete(slot.cache_key)

    release_follow_up(slot)


# Test the uniqueness with the clock stopped, so it can't come from the token's timestamp
@pytest.mark.parametrize("second_session_id", [SESSION_ID, OTHER_SESSION_ID])
def test_start_conversation_returns_different_tokens_at_the_same_time(second_session_id):
    with patch("time.time", return_value=1_700_000_000):
        first = start_conversation(SESSION_ID)
        second = start_conversation(second_session_id)

    # Token format: <session id>:<conversation id>:<timestamp>:<signature>
    assert first.split(":")[2] == second.split(":")[2]
    assert first.split(":")[1] != second.split(":")[1]


# Test that the slots live as long as the token, otherwise the limit would reset before it expires
@pytest.mark.django_db
def test_reserved_slots_do_not_expire_before_the_token():
    token = start_conversation(SESSION_ID)
    # DatabaseCache drops the microseconds of the expiration date
    expected = timezone.now() + timedelta(seconds=SESSION_TOKEN_MAX_AGE_SECONDS - 1)
    _use_all_follow_ups(token)

    conversation_id = token.split(":")[1]
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT expires FROM django_cache WHERE cache_key LIKE %s", [f"%{conversation_id}%"]
        )
        expirations = [row[0] for row in cursor.fetchall()]

    assert expirations
    assert all(expires >= expected for expires in expirations)


# Test that parallel requests can't take more follow ups than allowed. It needs real
# transactions, since each thread uses its own database connection.
@pytest.mark.django_db(transaction=True)
def test_reserve_follow_up_respects_the_limit_with_parallel_requests():
    token = start_conversation(SESSION_ID)
    requests = 8
    barrier = threading.Barrier(requests, timeout=10)

    def reserve(_: int) -> int | None:
        try:
            connection.ensure_connection()
            barrier.wait()  # all the threads reserve at the same moment
            return reserve_follow_up(token, SESSION_ID).number
        except FollowUpLimitReachedError:
            return None
        finally:
            connection.close()

    with ThreadPoolExecutor(max_workers=requests) as executor:
        results = list(executor.map(reserve, range(requests)))

    reserved = sorted(number for number in results if number is not None)
    assert reserved == list(range(1, MAX_FOLLOW_UP_QUESTIONS + 1))
