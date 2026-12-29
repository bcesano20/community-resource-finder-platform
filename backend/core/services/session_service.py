import uuid

from django.conf import settings
from django.core.signing import TimestampSigner

from core.helpers.constants import SESSION_TOKEN_SALT
from core.helpers.exceptions import InvalidAccessCodeError


def create_session(access_code: str) -> dict:
    if not settings.ACCESS_CODE or access_code != settings.ACCESS_CODE:
        raise InvalidAccessCodeError()

    signer = TimestampSigner(salt=SESSION_TOKEN_SALT)

    # With that /api/session/ signs an uuid and auth exposes that uuid in the request.user
    return {"token": signer.sign(uuid.uuid4().hex)}
