from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import WEB_SEARCH_PROMPT
from app.strand.tools.protocol_source import add_protocol_source
from app.strand.tools.web import web_search


@tool
async def recherche_internet(question: str) -> str:
    """Fallback en ligne : cherche sur le web une info non couverte par les spécialistes offline."""
    agent = Agent(
        model=get_model(),
        system_prompt=WEB_SEARCH_PROMPT,
        tools=[web_search, add_protocol_source],
        name="recherche-internet",
    )
    return str(await agent.invoke_async(question))
