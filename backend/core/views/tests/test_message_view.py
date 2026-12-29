import time
from unittest.mock import patch

import pytest

from django.core.signing import TimestampSigner
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from core.helpers.constants import (
    MAX_FOLLOW_UP_QUESTIONS,
    SESSION_TOKEN_MAX_AGE_SECONDS,
    SESSION_TOKEN_SALT,
)
from core.helpers.error_messages import ERROR_MESSAGES
from core.helpers.exceptions import InvalidModelResponseError, PlanGenerationError
from core.services.conversation_service import start_conversation

SESSION_ID = "session"

PLAN = {
    "steps": [
        {
            "resource": {
                "id": "1",
                "name": "Shelter A",
                "category": "Shelter",
                "description": "desc",
                "address": "123 St",
                "phone": "555",
                "hours": "24/7",
            },
            "why": "closest",
            "next_step": "walk in",
        }
    ],
    "follow_up_questions": [],
}


def _messages_url() -> str:
    return reverse("messages")


def _valid_token() -> str:
    return TimestampSigner(salt=SESSION_TOKEN_SALT).sign(SESSION_ID)


def _authenticated_client() -> APIClient:
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {_valid_token()}")
    return client


def _body(**overrides) -> dict:
    """A valid request body for a new conversation of the authenticated session."""
    return {
        "question": "Just one person",
        "conversation_token": start_conversation(SESSION_ID),
        **overrides,
    }


def _expired_conversation_token() -> str:
    with patch("time.time", return_value=time.time() - SESSION_TOKEN_MAX_AGE_SECONDS - 1):
        return start_conversation(SESSION_ID)


@patch("core.views.message_view.generate_followup_response")
def test_post_without_history_returns_reply_with_no_plan(mock_generate_followup_response, settings):
    settings.SECURE_SSL_REDIRECT = False
    mock_generate_followup_response.return_value = {
        "reply": "Got it, one more question.",
        "plan": None,
    }
    client = _authenticated_client()

    response = client.post(_messages_url(), _body(), format="json")

    assert response.status_code == status.HTTP_200_OK
    assert response.data == {"reply": "Got it, one more question.", "plan": None}
    mock_generate_followup_response.assert_called_once_with(
        message="Just one person", history=[], follow_up_count=1
    )


@patch("core.views.message_view.generate_followup_response")
def test_post_maps_history_roles_and_ignores_them_for_the_count(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    mock_generate_followup_response.return_value = {"reply": "Here is the plan.", "plan": PLAN}
    client = _authenticated_client()
    history = [
        {"role": "assistant", "text": "What kind of help do they need?"},
        {"role": "volunteer", "text": "Food and shelter"},
        {"role": "assistant", "text": "How many people?"},
    ]

    response = client.post(_messages_url(), _body(history=history), format="json")

    assert response.status_code == status.HTTP_200_OK
    assert response.data == {"reply": "Here is the plan.", "plan": PLAN}
    mock_generate_followup_response.assert_called_once_with(
        message="Just one person",
        history=[
            {"role": "assistant", "content": "What kind of help do they need?"},
            {"role": "user", "content": "Food and shelter"},
            {"role": "assistant", "content": "How many people?"},
        ],
        follow_up_count=1,
    )


@patch("core.views.message_view.generate_followup_response")
def test_post_without_auth_header_returns_401_and_does_not_call_the_service(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    client = APIClient()

    response = client.post(_messages_url(), {"question": "Just one person"}, format="json")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    mock_generate_followup_response.assert_not_called()


@patch("core.views.message_view.generate_followup_response")
def test_post_with_invalid_token_returns_401_and_does_not_call_the_service(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION="Bearer garbage")

    response = client.post(_messages_url(), {"question": "Just one person"}, format="json")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert "detail" in response.data
    mock_generate_followup_response.assert_not_called()


@patch("core.views.message_view.generate_followup_response")
def test_post_without_question_returns_400_and_does_not_call_the_service(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()

    response = client.post(_messages_url(), {}, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "question" in response.data
    mock_generate_followup_response.assert_not_called()


@patch("core.views.message_view.generate_followup_response")
def test_post_with_invalid_history_role_returns_400_and_does_not_call_the_service(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    history = [{"role": "narrator", "text": "Once upon a time"}]

    response = client.post(_messages_url(), _body(history=history), format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "history" in response.data
    mock_generate_followup_response.assert_not_called()


@patch("core.views.message_view.generate_followup_response")
def test_post_when_plan_generation_fails_returns_502(mock_generate_followup_response, settings):
    settings.SECURE_SSL_REDIRECT = False
    mock_generate_followup_response.side_effect = PlanGenerationError()
    client = _authenticated_client()

    response = client.post(_messages_url(), _body(), format="json")

    assert response.status_code == status.HTTP_502_BAD_GATEWAY
    assert "detail" in response.data


@patch("core.views.message_view.generate_followup_response")
def test_post_when_model_response_is_invalid_returns_502(mock_generate_followup_response, settings):
    settings.SECURE_SSL_REDIRECT = False
    mock_generate_followup_response.side_effect = InvalidModelResponseError()
    client = _authenticated_client()

    response = client.post(_messages_url(), _body(), format="json")

    assert response.status_code == status.HTTP_502_BAD_GATEWAY
    assert "detail" in response.data


@patch("core.views.message_view.generate_followup_response")
def test_post_without_conversation_token_returns_400_and_does_not_call_the_service(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()

    response = client.post(_messages_url(), {"question": "Just one person"}, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "conversation_token" in response.data
    mock_generate_followup_response.assert_not_called()


# Test that a 409, and not a 400, is what tells the frontend to drop the conversation
@pytest.mark.parametrize(
    "make_token",
    [
        pytest.param(lambda: "garbage", id="malformed"),
        pytest.param(lambda: start_conversation(SESSION_ID) + "x", id="modified"),
        pytest.param(_expired_conversation_token, id="expired"),
        pytest.param(lambda: start_conversation("other-session"), id="another-session"),
    ],
)
@patch("core.views.message_view.generate_followup_response")
def test_post_with_invalid_conversation_returns_409_and_does_not_call_the_service(
    mock_generate_followup_response, make_token, settings
):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()

    response = client.post(_messages_url(), _body(conversation_token=make_token()), format="json")

    assert response.status_code == status.HTTP_409_CONFLICT
    assert response.data == {"detail": ERROR_MESSAGES["INVALID_CONVERSATION_ERROR"]}
    mock_generate_followup_response.assert_not_called()


# Test the bypass that the server-side counter closes: the history is never sent
@patch("core.views.message_view.generate_followup_response")
def test_post_over_the_follow_up_limit_returns_403_even_without_history(
    mock_generate_followup_response, settings
):
    settings.SECURE_SSL_REDIRECT = False
    mock_generate_followup_response.return_value = {"reply": "Got it.", "plan": None}
    client = _authenticated_client()
    body = _body()

    for _ in range(MAX_FOLLOW_UP_QUESTIONS):
        response = client.post(_messages_url(), body, format="json")
        assert response.status_code == status.HTTP_200_OK
    response = client.post(_messages_url(), body, format="json")

    assert response.status_code == status.HTTP_403_FORBIDDEN
    assert response.data == {"detail": ERROR_MESSAGES["FOLLOW_UP_LIMIT_REACHED_ERROR"]}
    # The last allowed question arrives as the limit, which makes the service force a plan
    counts = [
        call.kwargs["follow_up_count"] for call in mock_generate_followup_response.call_args_list
    ]
    assert counts == list(range(1, MAX_FOLLOW_UP_QUESTIONS + 1))


@patch("core.views.message_view.generate_followup_response")
def test_post_that_fails_does_not_use_up_a_follow_up(mock_generate_followup_response, settings):
    settings.SECURE_SSL_REDIRECT = False
    reply = {"reply": "Got it.", "plan": None}
    mock_generate_followup_response.side_effect = [
        PlanGenerationError(),
        *[reply] * MAX_FOLLOW_UP_QUESTIONS,
    ]
    client = _authenticated_client()
    body = _body()

    codes = [
        client.post(_messages_url(), body, format="json").status_code
        for _ in range(MAX_FOLLOW_UP_QUESTIONS + 2)
    ]

    assert codes == [
        status.HTTP_502_BAD_GATEWAY,
        *[status.HTTP_200_OK] * MAX_FOLLOW_UP_QUESTIONS,
        status.HTTP_403_FORBIDDEN,
    ]


def test_get_is_not_allowed(settings):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()

    response = client.get(_messages_url())

    assert response.status_code == status.HTTP_405_METHOD_NOT_ALLOWED
