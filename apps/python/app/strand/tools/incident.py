import pymysql
from strands import tool

from app.strand.tools.db import _connect, _json

_STATUSES = {"ouvert", "en_cours", "clos"}


@tool
def report_incident(
    type: str,
    description: str | None = None,
    zone: str | None = None,
    lat: float | None = None,
    lng: float | None = None,
) -> str:
    """Crée un signalement d'incident (statut initial : ouvert)."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO incident (type, description, zone, lat, lng) "
                "VALUES (%s, %s, %s, %s, %s)",
                (type, description, zone, lat, lng),
            )
            return f"Incident créé (id={cur.lastrowid})."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def update_incident(
    incident_id: int, status: str | None = None, description: str | None = None
) -> str:
    """Met à jour le statut (ouvert/en_cours/clos) et/ou la description d'un incident."""
    if status is not None and status not in _STATUSES:
        return f"Statut invalide : {status}. Attendu : ouvert, en_cours ou clos."
    fields, params = [], []
    if status is not None:
        fields.append("status = %s")
        params.append(status)
    if description is not None:
        fields.append("description = %s")
        params.append(description)
    if not fields:
        return "Rien à mettre à jour."
    params.append(incident_id)
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute("SELECT 1 FROM incident WHERE id = %s", (incident_id,))
            if cur.fetchone() is None:
                return f"Aucun incident id={incident_id}."
            cur.execute(f"UPDATE incident SET {', '.join(fields)} WHERE id = %s", params)
            return f"Incident {incident_id} mis à jour."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def list_incidents(status: str | None = None, limit: int = 50) -> str:
    """Liste les incidents, filtrés par statut si fourni. Plus récents d'abord."""
    limit = max(1, min(limit, 200))
    sql = "SELECT id, type, description, zone, status, created_at, updated_at FROM incident"
    params: list = []
    if status:
        sql += " WHERE status = %s"
        params.append(status)
    sql += " ORDER BY id DESC LIMIT %s"
    params.append(limit)
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(sql, params)
            return _json(cur.fetchall())
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"
