import logging
import time
import uuid

from strands import Agent

from app.strand.agents.dangers import dangers_sante
from app.strand.agents.database import base_de_donnees
from app.strand.agents.digital_services import services_numeriques
from app.strand.agents.first_aid import premiers_secours
from app.strand.agents.orientation import orientation
from app.strand.agents.shelter_water import abri_eau
from app.strand.agents.web_research import recherche_internet
from app.strand.model import OLLAMA_MODEL, get_model
from app.strand.prompts import ORCHESTRATOR_PROMPT
from app.strand.router import route
from app.strand.tools import memory

logger = logging.getLogger("ai")


def _log(mode: str, start: float, result: object = None) -> None:
    fields: dict[str, object] = {
        "ai_mode": mode,
        "duration_ms": round((time.perf_counter() - start) * 1000, 1),
    }
    metrics = getattr(result, "metrics", None)
    usage = getattr(metrics, "accumulated_usage", None)
    if isinstance(usage, dict) and "totalTokens" in usage:
        fields["total_tokens"] = usage["totalTokens"]
    logger.info("ai reply", extra={"fields": fields})


def build_agent(messages: list[dict] | None = None) -> Agent:
    return Agent(
        model=get_model(),
        system_prompt=ORCHESTRATOR_PROMPT,
        messages=messages or [],
        tools=[
            premiers_secours,
            abri_eau,
            orientation,
            services_numeriques,
            dangers_sante,
            base_de_donnees,
            recherche_internet,
        ],
        name="ia-mere",
    )


async def reply(prompt: str, session_id: str | None = None) -> tuple[str, str]:
    session_id = session_id or str(uuid.uuid4())
    start = time.perf_counter()

    direct = route(prompt)
    if direct is not None:
        memory.save_turn(session_id, prompt, direct)
        _log("deterministe", start)
        return session_id, direct

    agent = build_agent(memory.load_history(session_id))
    result = await agent.invoke_async(prompt)
    text = str(result)
    memory.save_turn(session_id, prompt, text)
    _log("llm", start, result)
    return session_id, text


__all__ = ["OLLAMA_MODEL", "build_agent", "reply"]
