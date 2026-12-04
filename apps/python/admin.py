import hashlib
import json
import logging
import os
from datetime import UTC, datetime, timedelta
from typing import Literal

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field, ValidationError

from auth import require_admin
from rate_limit import RateLimiter

logger = logging.getLogger("api.admin")
router = APIRouter(prefix="/admin", tags=["admin"])

LOKI_URL = os.environ.get("LOKI_URL", "http://loki:3100").rstrip("/")
LOKI_QUERY = '{project="nuit-starter-kit",service="python"}'
LOKI_TIMEOUT_SECONDS = 5.0
LOG_WINDOW = timedelta(hours=24)


class LokiStream(BaseModel):
    stream: dict[str, str]
    values: list[tuple[str, str]]


class LokiData(BaseModel):
    result: list[LokiStream]


class LokiResponse(BaseModel):
    status: Literal["success"]
    data: LokiData


class AdminLogEntry(BaseModel):
    id: str
    ts: datetime
    service: Literal["api", "front"]
    level: Literal["error", "warning", "info"]
    message: str = Field(max_length=2000)
    path: str | None = Field(default=None, max_length=500)
    status: int | None = None
    stack: str | None = Field(default=None, max_length=8000)


def _optional_text(value: object, max_length: int) -> str | None:
    if not isinstance(value, str):
        return None
    return value[:max_length]


def _log_level(value: object) -> Literal["error", "warning", "info"]:
    level = value.lower() if isinstance(value, str) else ""
    if level in {"error", "critical", "fatal"}:
        return "error"
    if level in {"warn", "warning"}:
        return "warning"
    return "info"


def _entry(timestamp_ns: str, line: str) -> AdminLogEntry:
    try:
        timestamp = datetime.fromtimestamp(int(timestamp_ns) / 1_000_000_000, tz=UTC)
    except (OverflowError, OSError, ValueError) as exc:
        raise ValueError("Horodatage Loki invalide.") from exc

    try:
        payload = json.loads(line)
    except json.JSONDecodeError:
        payload = {}
    if not isinstance(payload, dict):
        payload = {}

    source = payload.get("source")
    message = _optional_text(payload.get("msg"), 2000) or "Ligne de journal sans message."
    raw_status = payload.get("status")
    try:
        status_code = int(raw_status) if raw_status is not None else None
    except (TypeError, ValueError):
        status_code = None

    return AdminLogEntry(
        id=hashlib.sha256(f"{timestamp_ns}\0{line}".encode()).hexdigest()[:20],
        ts=timestamp,
        service="front" if source == "front" else "api",
        level=_log_level(payload.get("level")),
        message=message,
        path=_optional_text(payload.get("path") or payload.get("url"), 500),
        status=status_code,
        stack=_optional_text(payload.get("stack") or payload.get("exc"), 8000),
    )


@router.get(
    "/logs",
    response_model=list[AdminLogEntry],
    dependencies=[Depends(require_admin), Depends(RateLimiter(20))],
)
def list_logs(limit: int = Query(default=200, ge=1, le=500)) -> list[AdminLogEntry]:
    end = datetime.now(UTC)
    start = end - LOG_WINDOW
    params = {
        "query": LOKI_QUERY,
        "limit": str(limit),
        "direction": "backward",
        "start": str(int(start.timestamp() * 1_000_000_000)),
        "end": str(int(end.timestamp() * 1_000_000_000)),
    }

    try:
        response = httpx.get(
            f"{LOKI_URL}/loki/api/v1/query_range",
            params=params,
            timeout=LOKI_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
    except httpx.HTTPError as exc:
        logger.error("Loki query failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Le service de journaux est indisponible.",
        ) from None

    try:
        loki_response = LokiResponse.model_validate(response.json())
        entries = [
            _entry(timestamp_ns, line)
            for stream in loki_response.data.result
            for timestamp_ns, line in stream.values
        ]
    except (ValidationError, ValueError) as exc:
        logger.error("Loki returned an invalid response: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Le service de journaux a renvoyé une réponse invalide.",
        ) from None

    return sorted(entries, key=lambda entry: entry.ts, reverse=True)
