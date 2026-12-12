import pytest

from django.conf import settings as django_settings
from django.core.signing import TimestampSigner
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework.throttling import SimpleRateThrottle

from core.helpers.constants import (
    SESSION_TOKEN_SALT,
    THROTTLE_SCOPE_DAILY,
    THROTTLE_SCOPE_MESSAGES,
    THROTTLE_SCOPE_QUERIES,
)
from core.throttling import GlobalDailyThrottle


@pytest.fixture
def no_daily_limit(monkeypatch):
    """Lets the per-IP tests go past the (lower) daily cap."""
    monkeypatch.setitem(SimpleRateThrottle.THROTTLE_RATES, THROTTLE_SCOPE_DAILY, None)


def _authenticated_client() -> APIClient:
    client = APIClient()
    token = TimestampSigner(salt=SESSION_TOKEN_SALT).sign("session")
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


def _limit(scope: str) -> int:
    rate = django_settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"][scope]
    return int(rate.split("/")[0])


def _exhaust(client: APIClient, scope: str, **extra: str) -> None:
    # An empty body fails validation (400), so no external API is ever called,
    # but the request still counts against the limit.
    for _ in range(_limit(scope)):
        response = client.post(reverse(scope), {}, **extra)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.parametrize("scope", [THROTTLE_SCOPE_QUERIES, THROTTLE_SCOPE_MESSAGES])
def test_request_over_the_limit_returns_429(scope, settings, no_daily_limit):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    _exhaust(client, scope)

    response = client.post(reverse(scope), {})

    assert response.status_code == status.HTTP_429_TOO_MANY_REQUESTS
    assert "detail" in response.data
    assert "Retry-After" in response.headers


def test_limit_is_per_ip(settings, no_daily_limit):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    _exhaust(client, THROTTLE_SCOPE_QUERIES, HTTP_X_FORWARDED_FOR="203.0.113.1")

    response = client.post(reverse(THROTTLE_SCOPE_QUERIES), {}, HTTP_X_FORWARDED_FOR="203.0.113.2")

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_spoofed_forwarded_for_prefix_does_not_reset_the_limit(settings, no_daily_limit):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    _exhaust(client, THROTTLE_SCOPE_QUERIES, HTTP_X_FORWARDED_FOR="203.0.113.1")

    response = client.post(
        reverse(THROTTLE_SCOPE_QUERIES),
        {},
        HTTP_X_FORWARDED_FOR="198.51.100.9, 203.0.113.1",
    )

    assert response.status_code == status.HTTP_429_TOO_MANY_REQUESTS


def test_each_endpoint_has_its_own_limit(settings, no_daily_limit):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    _exhaust(client, THROTTLE_SCOPE_QUERIES)

    response = client.post(reverse(THROTTLE_SCOPE_MESSAGES), {})

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def _use_up_the_day(client: APIClient, scope: str) -> None:
    # A different IP each time, so only the global counter can be what blocks.
    for n in range(_limit(THROTTLE_SCOPE_DAILY)):
        response = client.post(reverse(scope), {}, HTTP_X_FORWARDED_FOR=f"203.0.113.{n}")
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.parametrize("scope", [THROTTLE_SCOPE_QUERIES, THROTTLE_SCOPE_MESSAGES])
def test_daily_limit_is_shared_by_all_ips(scope, settings):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    _use_up_the_day(client, scope)

    response = client.post(reverse(scope), {}, HTTP_X_FORWARDED_FOR="198.51.100.9")

    assert response.status_code == status.HTTP_429_TOO_MANY_REQUESTS


def test_daily_limit_is_counted_per_endpoint(settings):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    _use_up_the_day(client, THROTTLE_SCOPE_QUERIES)

    response = client.post(reverse(THROTTLE_SCOPE_MESSAGES), {})

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_daily_limit_frees_up_after_24_hours(settings, monkeypatch):
    settings.SECURE_SSL_REDIRECT = False
    client = _authenticated_client()
    now = 1_000_000.0
    monkeypatch.setattr(GlobalDailyThrottle, "timer", lambda self: now)
    _use_up_the_day(client, THROTTLE_SCOPE_QUERIES)

    now += 24 * 60 * 60
    response = client.post(reverse(THROTTLE_SCOPE_QUERIES), {})

    assert response.status_code == status.HTTP_400_BAD_REQUEST
