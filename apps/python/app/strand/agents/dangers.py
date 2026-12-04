from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import DANGERS_PROMPT
from app.strand.tools.dangers import lookup_espece, lookup_maladie, lookup_pays
from app.strand.tools.incident import report_incident


@tool
async def dangers_sante(question: str) -> str:
    """Spécialiste dangers et santé : risques d'un pays, espèces dangereuses, maladies."""
    agent = Agent(
        model=get_model(),
        system_prompt=DANGERS_PROMPT,
        tools=[lookup_pays, lookup_espece, lookup_maladie, report_incident],
        name="dangers-sante",
    )
    return str(await agent.invoke_async(question))
