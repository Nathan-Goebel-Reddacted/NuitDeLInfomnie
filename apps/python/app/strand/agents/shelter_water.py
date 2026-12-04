from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import SHELTER_WATER_PROMPT
from app.strand.tools.knowledge_base import lookup_protocol
from app.strand.tools.resource import add_resource, get_resources_near


@tool
async def abri_eau(question: str) -> str:
    """Spécialiste abri et eau : froid, hypothermie, abri, rendre l'eau potable."""
    agent = Agent(
        model=get_model(),
        system_prompt=SHELTER_WATER_PROMPT,
        tools=[lookup_protocol, get_resources_near, add_resource],
        name="abri-eau",
    )
    return str(await agent.invoke_async(question))
