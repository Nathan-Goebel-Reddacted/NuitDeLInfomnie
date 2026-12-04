import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.strand import orchestrator
from app.strand.model import AI_ENABLED, OLLAMA_MODEL, OLLAMA_URL

MAX_PROMPT_CHARS = 8000

router = APIRouter(prefix="/ai", tags=["ai"])


class ChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=MAX_PROMPT_CHARS)
    session_id: str | None = Field(default=None, max_length=64)


class ChatResponse(BaseModel):
    model: str
    reply: str
    session_id: str


@router.get("/health")
async def health() -> dict[str, object]:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(f"{OLLAMA_URL}/api/tags")
            resp.raise_for_status()
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail=f"Ollama unreachable: {exc}") from exc

    tags = resp.json().get("models", [])
    pulled = {m.get("name", "") for m in tags}
    model_pulled = OLLAMA_MODEL in pulled
    return {"ollama_reachable": True, "model": OLLAMA_MODEL, "model_pulled": model_pulled}


@router.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    try:
        session_id, reply = await orchestrator.reply(req.prompt, req.session_id)
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="AI backend timed out") from exc
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"AI backend error: {exc}") from exc

    return ChatResponse(model=OLLAMA_MODEL, reply=reply, session_id=session_id)


__all__ = ["AI_ENABLED", "router"]
