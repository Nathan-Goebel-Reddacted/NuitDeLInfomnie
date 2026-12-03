from strands import tool

from app.strand.tools.db import _connect


def find_zone(zone: str = "France") -> dict:
    code = zone.strip().lower()
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT id, label FROM emergency_zone WHERE code = %s", (code,))
        row = cur.fetchone()
        if row is None:
            cur.execute("SELECT id, label FROM emergency_zone WHERE code = 'default'")
            row = cur.fetchone()
        cur.execute(
            "SELECT name, number FROM emergency_number WHERE zone_id = %s ORDER BY position",
            (row["id"],),
        )
        numbers = cur.fetchall()
    return {"label": row["label"], "numbers": numbers}


@tool
def emergency_contacts(zone: str = "France") -> str:
    """Numéros d'urgence pour une zone géographique (défaut : France)."""
    data = find_zone(zone)
    lines = [f"Numéros d'urgence — {data['label']} :"]
    lines += [f"- {c['name']} : {c['number']}" for c in data["numbers"]]
    return "\n".join(lines)
