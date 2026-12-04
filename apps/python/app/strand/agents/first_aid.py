from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import FIRST_AID_PROMPT
from app.strand.tools.knowledge_base import lookup_protocol


@tool
async def premiers_secours(question: str) -> str:
    """Spécialiste premiers secours : saignements, inconscience, arrêt cardiaque, brûlures."""
    agent = Agent(
        model=get_model(),
        system_prompt=FIRST_AID_PROMPT,
        tools=[lookup_protocol],
        name="premiers-secours",
    )
    return str(await agent.invoke_async(question))
