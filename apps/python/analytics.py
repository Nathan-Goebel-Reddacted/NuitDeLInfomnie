import calendar
from datetime import UTC, date, datetime
from typing import Literal

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel
from sqlalchemy import text

from db import engine
from rate_limit import RateLimiter

router = APIRouter(prefix="/analytics", tags=["analytics"])

AudiencePage = Literal[
    "/",
    "/carte",
    "/bibliotheque",
    "/aide",
    "/statistiques",
    "/pays/:code",
]


class PageView(BaseModel):
    page: AudiencePage


def _retention_cutoff(today: date) -> date:
    month_index = today.year * 12 + today.month - 1 - 25
    year, month = divmod(month_index, 12)
    month += 1
    return date(year, month, min(today.day, calendar.monthrange(year, month)[1]))


def _purge_expired(connection, cutoff: date) -> None:
    connection.execute(
        text("DELETE FROM audience_daily WHERE day < :cutoff"),
        {"cutoff": cutoff},
    )


@router.post(
    "/view",
    status_code=204,
    dependencies=[Depends(RateLimiter(60))],
)
def record_page_view(entry: PageView) -> Response:
    today = datetime.now(UTC).date()
    cutoff = _retention_cutoff(today)
    with engine.begin() as connection:
        _purge_expired(connection, cutoff)
        if engine.dialect.name == "sqlite":
            statement = """
                INSERT INTO audience_daily (day, page, views)
                VALUES (:day, :page, 1)
                ON CONFLICT(day, page) DO UPDATE SET views = views + 1
            """
        else:
            statement = """
                INSERT INTO audience_daily (day, page, views)
                VALUES (:day, :page, 1)
                ON DUPLICATE KEY UPDATE views = views + 1
            """
        connection.execute(text(statement), {"day": today, "page": entry.page})
    return Response(status_code=204)


@router.get("/stats")
def read_statistics() -> dict[str, object]:
    today = datetime.now(UTC).date()
    cutoff = _retention_cutoff(today)
    with engine.begin() as connection:
        _purge_expired(connection, cutoff)
        rows = connection.execute(
            text(
                """
                SELECT page, SUM(views) AS views,
                       SUM(CASE WHEN day = :today THEN views ELSE 0 END) AS today
                FROM audience_daily
                WHERE day >= :cutoff
                GROUP BY page
                ORDER BY page
                """
            ),
            {"today": today, "cutoff": cutoff},
        ).mappings()
        pages = [
            {"page": row["page"], "views": int(row["views"]), "today": int(row["today"])}
            for row in rows
        ]
    return {
        "pages": pages,
        "retention_cutoff": cutoff.isoformat(),
        "generated_at": datetime.now(UTC).isoformat(),
    }
