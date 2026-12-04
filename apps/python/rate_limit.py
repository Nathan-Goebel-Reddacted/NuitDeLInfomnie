import ipaddress
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request


def _client_ip(request: Request) -> str:
    peer = request.client.host if request.client else ""
    try:
        is_internal = ipaddress.ip_address(peer).is_private
    except ValueError:
        is_internal = False
    return request.headers.get("x-real-ip", peer) if is_internal else peer


class RateLimiter:
    def __init__(self, limit: int, window_seconds: float = 60.0) -> None:
        self.limit = limit
        self.window_seconds = window_seconds
        self._hits: defaultdict[str, deque[float]] = defaultdict(deque)

    def __call__(self, request: Request) -> None:
        now = time.monotonic()
        client_hits = self._hits[_client_ip(request)]
        while client_hits and now - client_hits[0] >= self.window_seconds:
            client_hits.popleft()

        if len(client_hits) >= self.limit:
            raise HTTPException(
                status_code=429,
                detail="Trop de requêtes, réessayez plus tard.",
                headers={"Retry-After": str(int(self.window_seconds))},
            )

        client_hits.append(now)
        if len(self._hits) > 10_000:
            self._hits.clear()
