import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.strand import orchestrator
from app.strand.agents.database import run_database_agent
from app.strand.model import AI_ENABLED, OLLAMA_MODEL, OLLAMA_URL
from auth import require_admin
from rate_limit import RateLimiter

MAX_PROMPT_CHARS = 8000

router = APIRouter(prefix="/ai", tags=["ai"])


class ChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=MAX_PROMPT_CHARS)
    session_id: str | None = Field(default=None, max_length=64)


class ChatResponse(BaseModel):
    model: str
    reply: str
    session_id: str


class DatabaseResponse(BaseModel):
    model: str
    reply: str


@router.get("/health", dependencies=[Depends(RateLimiter(30))])
async def health() -> dict[str, object]:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(f"{OLLAMA_URL}/api/tags")
            resp.raise_for_status()
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Ollama health check timed out.") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="Ollama is unavailable.") from exc

    tags = resp.json().get("models", [])
    pulled = {m.get("name", "") for m in tags}
    model_pulled = OLLAMA_MODEL in pulled
    return {"ollama_reachable": True, "model": OLLAMA_MODEL, "model_pulled": model_pulled}


@router.post(
    "/chat",
    response_model=ChatResponse,
    dependencies=[Depends(RateLimiter(10))],
)
async def chat(req: ChatRequest) -> ChatResponse:
    try:
        session_id, reply = await orchestrator.reply(req.prompt, req.session_id)
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="AI backend timed out") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="AI backend is unavailable.") from exc

    return ChatResponse(model=OLLAMA_MODEL, reply=reply, session_id=session_id)


@router.post(
    "/database",
    response_model=DatabaseResponse,
    dependencies=[Depends(require_admin), Depends(RateLimiter(10))],
)
async def database(req: ChatRequest) -> DatabaseResponse:
    try:
        reply = await run_database_agent(req.prompt)
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="AI backend timed out") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="AI backend is unavailable.") from exc
    return DatabaseResponse(model=OLLAMA_MODEL, reply=reply)


__all__ = ["AI_ENABLED", "router"]
