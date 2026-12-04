from fastapi import APIRouter
from pydantic import BaseModel

from app.strand.tools.db import _connect
from app.strand.tools.knowledge_base import _all_protocols

router = APIRouter(tags=["content"])


class Protocol(BaseModel):
    id: str
    title: str
    keywords: list[str]
    steps: list[str]
    warnings: list[str]


class EmergencyNumber(BaseModel):
    name: str
    number: str


class EmergencyZone(BaseModel):
    code: str
    label: str
    numbers: list[EmergencyNumber]


@router.get("/protocols", response_model=list[Protocol])
def protocols() -> list[dict]:
    return _all_protocols()


@router.get("/emergency", response_model=list[EmergencyZone])
def emergency() -> list[dict]:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute(
            "SELECT z.code, z.label, n.name, n.number "
            "FROM emergency_zone z "
            "JOIN emergency_number n ON n.zone_id = z.id "
            "ORDER BY z.id, n.position"
        )
        rows = cur.fetchall()
    zones: dict[str, dict] = {}
    for r in rows:
        zone = zones.setdefault(r["code"], {"code": r["code"], "label": r["label"], "numbers": []})
        zone["numbers"].append({"name": r["name"], "number": r["number"]})
    return list(zones.values())
