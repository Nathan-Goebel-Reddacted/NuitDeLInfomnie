from strands import Agent, tool

from app.strand.model import get_model
from app.strand.prompts import DATABASE_PROMPT
from app.strand.tools.database import (
    add_bibliotheque,
    add_tag,
    list_tags,
    list_users,
    search_bibliotheque,
    search_users,
)
from app.strand.tools.incident import list_incidents, report_incident, update_incident


async def run_database_agent(question: str) -> str:
    agent = Agent(
        model=get_model(),
        system_prompt=DATABASE_PROMPT,
        tools=[
            list_users,
            search_users,
            list_tags,
            add_tag,
            search_bibliotheque,
            add_bibliotheque,
            report_incident,
            update_incident,
            list_incidents,
        ],
        name="base-de-donnees",
    )
    return str(await agent.invoke_async(question))


@tool
async def base_de_donnees(question: str) -> str:
    """Spécialiste base de données réservé aux requêtes administrateur authentifiées."""
    return await run_database_agent(question)


__all__ = ["base_de_donnees", "run_database_agent"]
