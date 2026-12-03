import pymysql
from strands import tool

from app.strand.tools.db import _connect


@tool
def add_protocol_source(protocol_slug: str, url: str, title: str | None = None) -> str:
    """Enregistre une source web (URL + titre) rattachée à un protocole existant (par slug)."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT id FROM protocol WHERE slug = %s", (protocol_slug,))
            row = cur.fetchone()
            if row is None:
                return f"Aucun protocole « {protocol_slug} »."
            cur.execute(
                "INSERT INTO protocol_source (protocol_id, url, title) VALUES (%s, %s, %s)",
                (row["id"], url, title),
            )
            return f"Source enregistrée (id={cur.lastrowid})."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"
