import uuid
from unittest.mock import patch

import pytest

from django.core.signing import TimestampSigner

from core.helpers.constants import SESSION_TOKEN_SALT
from core.helpers.exceptions import InvalidAccessCodeError
from core.services.session_service import create_session


@pytest.mark.parametrize(
    ("configured_code", "submitted_code"),
    [
        ("correct-code", "wrong-code"),
        ("", "anything"),
        (None, "anything"),
    ],
)
def test_create_session_raises_for_invalid_code(settings, configured_code, submitted_code):
    settings.ACCESS_CODE = configured_code

    with pytest.raises(InvalidAccessCodeError):
        create_session(submitted_code)


# Test that the token carries a random session id, which the conversation tokens are tied to
def test_create_session_returns_a_signed_session_id(settings):
    settings.ACCESS_CODE = "correct-code"

    result = create_session("correct-code")

    session_id = TimestampSigner(salt=SESSION_TOKEN_SALT).unsign(result["token"], max_age=60)
    assert uuid.UUID(hex=session_id).version == 4


# Test the uniqueness with the clock stopped, so it can't come from the token's timestamp
def test_create_session_returns_different_tokens_at_the_same_time(settings):
    settings.ACCESS_CODE = "correct-code"

    with patch("time.time", return_value=1_700_000_000):
        first = create_session("correct-code")["token"]
        second = create_session("correct-code")["token"]

    # Token format: <session id>:<timestamp>:<signature>
    assert first.split(":")[1] == second.split(":")[1]
    assert first.split(":")[0] != second.split(":")[0]
