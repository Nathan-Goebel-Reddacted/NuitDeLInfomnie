from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import ORIENTATION_PROMPT
from app.strand.tools.knowledge_base import lookup_protocol
from app.strand.tools.resource import add_resource, get_resources_near


@tool
async def orientation(question: str) -> str:
    """Spécialiste orientation : se repérer sans GPS, retrouver son chemin, signaux de détresse."""
    agent = Agent(
        model=get_model(),
        system_prompt=ORIENTATION_PROMPT,
        tools=[lookup_protocol, get_resources_near, add_resource],
        name="orientation",
    )
    return str(await agent.invoke_async(question))
