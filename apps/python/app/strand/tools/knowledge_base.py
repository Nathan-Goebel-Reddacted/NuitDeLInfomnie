import json
import unicodedata

from strands import tool

from app.strand.tools.db import _connect


def _normalize(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    return "".join(c for c in text if unicodedata.category(c) != "Mn")


def _all_protocols() -> list[dict]:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT slug, title, keywords, steps, warnings FROM protocol")
        rows = cur.fetchall()
    return [
        {
            "id": r["slug"],
            "title": r["title"],
            "keywords": json.loads(r["keywords"]),
            "steps": json.loads(r["steps"]),
            "warnings": json.loads(r["warnings"]),
        }
        for r in rows
    ]


def find_protocol(topic: str) -> dict | None:
    query = _normalize(topic)
    best: dict | None = None
    best_score = 0
    for proto in _all_protocols():
        score = sum(1 for kw in proto["keywords"] if _normalize(kw) in query)
        if score > best_score:
            best, best_score = proto, score
    return best


def _format(proto: dict) -> str:
    lines = [proto["title"], ""]
    lines += [f"{i}. {step}" for i, step in enumerate(proto["steps"], 1)]
    if proto.get("warnings"):
        lines += ["", "⚠️ " + " ".join(proto["warnings"])]
    return "\n".join(lines)


@tool
def lookup_protocol(topic: str) -> str:
    """Protocole de survie pour un thème : premiers secours, eau, abri, orientation."""
    proto = find_protocol(topic)
    if proto is None:
        return (
            "Aucun protocole précis trouvé. Reformule avec un mot-clé concret "
            "(hémorragie, inconscience, brûlure, eau, froid, se repérer)."
        )
    return _format(proto)
