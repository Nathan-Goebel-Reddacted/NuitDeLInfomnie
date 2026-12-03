"""Limitation de débit en mémoire, par adresse IP cliente (anti-flood des routes publiques).

Usage : `@router.post("/x", dependencies=[Depends(RateLimiter(30))])` → 30 appels/min/IP,
au-delà réponse 429 (elle-même loggée en warning par le middleware d'accès).
"""

import ipaddress
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request


def client_ip(request: Request) -> str:
    """IP réelle du client.

    L'en-tête X-Real-IP (posé par nginx) n'est cru que si la requête arrive d'une adresse
    interne (nginx, réseau Docker) : un client externe ne peut pas s'inventer une IP.
    """
    peer = request.client.host if request.client else ""
    try:
        internal = ipaddress.ip_address(peer).is_private
    except ValueError:
        internal = False
    return request.headers.get("x-real-ip", peer) if internal else peer


class RateLimiter:
    def __init__(self, limit: int, window_s: float = 60.0) -> None:
        self.limit = limit
        self.window_s = window_s
        self._hits: defaultdict[str, deque[float]] = defaultdict(deque)

    def __call__(self, request: Request) -> None:
        now = time.monotonic()
        hits = self._hits[client_ip(request)]
        while hits and now - hits[0] > self.window_s:
            hits.popleft()
        if len(hits) >= self.limit:
            raise HTTPException(status_code=429, detail="Trop de requêtes, réessayez plus tard.")
        hits.append(now)
        if len(self._hits) > 10_000:  # borne mémoire
            self._hits.clear()
