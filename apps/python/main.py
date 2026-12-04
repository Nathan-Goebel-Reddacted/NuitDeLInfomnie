import logging
import os
import time
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import APIRouter, Depends, FastAPI, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError, SQLAlchemyError

import ai
from admin import router as admin_router
from auth import router as auth_router
from db import engine
from logging_setup import setup_logging
from rate_limit import RateLimiter
from schema import ensure_user_roles

setup_logging()
logger = logging.getLogger("api")
front_logger = logging.getLogger("front")

DOCS = os.environ.get("API_DOCS", "true").lower() == "true"


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    ensure_user_roles(engine)
    yield


app = FastAPI(
    lifespan=lifespan,
    title="Nuit de l'info — Python",
    docs_url="/docs" if DOCS else None,
    redoc_url="/redoc" if DOCS else None,
    openapi_url="/openapi.json" if DOCS else None,
)
api = APIRouter(prefix="/api")
api.include_router(auth_router)
api.include_router(admin_router)

DB_UNREACHABLE_CODES = {1045, 2003, 2005, 2006, 2013}


@app.exception_handler(SQLAlchemyError)
async def database_error(request: Request, exc: SQLAlchemyError) -> JSONResponse:
    orig_args = getattr(exc.orig, "args", ()) if isinstance(exc, DBAPIError) else ()
    unreachable = bool(orig_args) and orig_args[0] in DB_UNREACHABLE_CODES
    return JSONResponse(
        {"error": "Base de données indisponible" if unreachable else "Erreur base de données"},
        status_code=503 if unreachable else 500,
    )


@app.middleware("http")
async def access_log(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    start = time.perf_counter()
    path = request.url.path
    fields: dict[str, object] = {"method": request.method, "path": path}
    try:
        response = await call_next(request)
    except Exception:
        fields["duration_ms"] = round((time.perf_counter() - start) * 1000, 1)
        logger.exception("unhandled error on %s %s", request.method, path, extra={"fields": fields})
        return JSONResponse({"error": "Internal server error"}, status_code=500)

    client = request.client.host if request.client else ""
    if path == "/" and client in ("127.0.0.1", "::1"):
        return response

    fields["status"] = response.status_code
    fields["duration_ms"] = round((time.perf_counter() - start) * 1000, 1)
    if response.status_code >= 500:
        level = logging.ERROR
    elif response.status_code >= 400:
        level = logging.WARNING
    else:
        level = logging.INFO
    logger.log(
        level,
        "%s %s %s",
        request.method,
        path,
        response.status_code,
        extra={"fields": fields},
    )
    return response


if ai.AI_ENABLED:
    app.include_router(ai.router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello from Python 🐍"}


@api.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@api.get("/db/health")
def db_health() -> dict[str, str]:
    """Vérifie que MySQL répond (si MySQL est arrêté : erreur loggée par db.py + 500)."""
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"database": "ok"}


class FrontLog(BaseModel):
    level: Literal["error", "warn", "info"] = "error"
    message: str = Field(max_length=2000)
    stack: str | None = Field(default=None, max_length=8000)
    url: str | None = Field(default=None, max_length=500)
    user_agent: str | None = Field(default=None, max_length=300)


FRONT_LEVELS = {"error": logging.ERROR, "warn": logging.WARNING, "info": logging.INFO}


@api.post("/logs", status_code=204, dependencies=[Depends(RateLimiter(30))])
def front_log(entry: FrontLog) -> Response:
    front_logger.log(
        FRONT_LEVELS[entry.level],
        entry.message,
        extra={
            "fields": {
                "source": "front",
                "stack": entry.stack,
                "url": entry.url,
                "user_agent": entry.user_agent,
            }
        },
    )
    return Response(status_code=204)


app.include_router(api)

if os.environ.get("DEMO_ERRORS", "true").lower() == "true":
    from demo import router as demo_router

    app.include_router(demo_router)
