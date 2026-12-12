import pytest

from django.core.cache import cache


@pytest.fixture(autouse=True)
def clean_throttle_cache(settings):
    """Keep throttle counters in memory, so view tests need no database, and
    reset them, since the cache outlives a single test.
    """
    settings.CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
    cache.clear()
