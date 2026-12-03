import os
from functools import lru_cache

from strands.models.ollama import OllamaModel

AI_ENABLED: bool = os.getenv("AI_ENABLED", "false").lower() == "true"
OLLAMA_URL: str = os.getenv("OLLAMA_URL", "http://ollama:11434").rstrip("/")
OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "")

if AI_ENABLED and not OLLAMA_MODEL:
    raise RuntimeError(
        "AI_ENABLED=true but OLLAMA_MODEL is not set — define it in the environment "
        "(e.g. qwen2.5:3b in local, qwen2.5:14b in prod)."
    )


@lru_cache(maxsize=1)
def get_model() -> OllamaModel:
    return OllamaModel(host=OLLAMA_URL, model_id=OLLAMA_MODEL)
