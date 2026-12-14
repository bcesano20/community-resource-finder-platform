from rest_framework.request import Request
from rest_framework.throttling import ScopedRateThrottle, SimpleRateThrottle
from rest_framework.views import APIView

from core.helpers.constants import THROTTLE_SCOPE_DAILY


class IPScopedRateThrottle(ScopedRateThrottle):
    """ScopedRateThrottle that always identifies the client by IP.

    DRF's version keys authenticated requests on `request.user.pk`, but
    SessionUser has no identity (and no `pk`) — the IP is all there is.
    """

    def get_cache_key(self, request: Request, view: APIView) -> str:
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}


class GlobalDailyThrottle(SimpleRateThrottle):
    """Caps the calls each endpoint accepts per 24 hours, from all clients together.

    The window slides: a slot frees up 24 hours after the call that used it.
    """

    scope = THROTTLE_SCOPE_DAILY

    def get_cache_key(self, request: Request, view: APIView) -> str:
        # No IP in the key, so everyone shares one counter per endpoint.
        return self.cache_format % {"scope": self.scope, "ident": view.throttle_scope}
