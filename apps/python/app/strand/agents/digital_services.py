from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import DIGITAL_SERVICES_PROMPT
from app.strand.tools.emergency import emergency_contacts


@tool
async def services_numeriques(question: str) -> str:
    """Spécialiste services numériques : numéros d'urgence, joindre les secours."""
    agent = Agent(
        model=get_model(),
        system_prompt=DIGITAL_SERVICES_PROMPT,
        tools=[emergency_contacts],
        name="services-numeriques",
    )
    return str(await agent.invoke_async(question))
