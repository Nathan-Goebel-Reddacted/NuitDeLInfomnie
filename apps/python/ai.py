import os

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

AI_ENABLED: bool = os.getenv("AI_ENABLED", "false").lower() == "true"
OLLAMA_URL: str = os.getenv("OLLAMA_URL", "http://ollama:11434").rstrip("/")
OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "")

if AI_ENABLED and not OLLAMA_MODEL:
    raise RuntimeError(
        "AI_ENABLED=true but OLLAMA_MODEL is not set — define it in the environment "
        "(e.g. qwen2.5:3b in local, qwen2.5:14b in prod)."
    )

REQUEST_TIMEOUT_S = 120.0
MAX_PROMPT_CHARS = 8000

router = APIRouter(prefix="/ai", tags=["ai"])


class ChatRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=MAX_PROMPT_CHARS)


class ChatResponse(BaseModel):
    model: str
    reply: str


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
    payload = {
        "model": OLLAMA_MODEL,
        "messages": [{"role": "user", "content": req.prompt}],
        "stream": False,
    }
    try:
        async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_S) as client:
            resp = await client.post(f"{OLLAMA_URL}/api/chat", json=payload)
            resp.raise_for_status()
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="Ollama timed out") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail=f"Ollama error: {exc}") from exc

    reply = resp.json().get("message", {}).get("content", "")
    return ChatResponse(model=OLLAMA_MODEL, reply=reply)
