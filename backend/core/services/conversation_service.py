import uuid
from dataclasses import dataclass

from django.core.cache import cache
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner

from core.helpers.constants import (
    CONVERSATION_TOKEN_SALT,
    FOLLOW_UP_CACHE_PREFIX,
    MAX_FOLLOW_UP_QUESTIONS,
    SESSION_TOKEN_MAX_AGE_SECONDS,
)
from core.helpers.exceptions import FollowUpLimitReachedError, InvalidConversationError

_signer = TimestampSigner(salt=CONVERSATION_TOKEN_SALT)


@dataclass(frozen=True)
class FollowUpSlot:
    cache_key: str
    number: int  # position of this follow-up in the conversation, starting at 1


def start_conversation(session_id: str) -> str:
    """Return a signed token for a new conversation, tied to the given session."""
    return _signer.sign(f"{session_id}:{uuid.uuid4().hex}")


def reserve_follow_up(conversation_token: str, session_id: str) -> FollowUpSlot:
    """Validate the token and take one of the conversation's follow-up slots.

    Each slot is its own cache key, holding only its number. `cache.add` writes
    a key only if it doesn't exist, so parallel requests can't take the same
    slot. `cache.incr` isn't safe here: on DatabaseCache it's a separate read
    and write, and it resets the key's timeout to the default.
    """
    try:
        value = _signer.unsign(conversation_token, max_age=SESSION_TOKEN_MAX_AGE_SECONDS)
    except (BadSignature, SignatureExpired) as exc:
        raise InvalidConversationError() from exc

    token_session_id, conversation_id = value.split(":", 1)
    if token_session_id != session_id:
        raise InvalidConversationError()

    for number in range(1, MAX_FOLLOW_UP_QUESTIONS + 1):
        key = f"{FOLLOW_UP_CACHE_PREFIX}:{conversation_id}:{number}"
        if cache.add(key, number, timeout=SESSION_TOKEN_MAX_AGE_SECONDS):
            return FollowUpSlot(cache_key=key, number=number)

    raise FollowUpLimitReachedError()


def release_follow_up(slot: FollowUpSlot) -> None:
    """Give the slot back, so a failed answer doesn't use up a follow-up."""
    cache.delete(slot.cache_key)
