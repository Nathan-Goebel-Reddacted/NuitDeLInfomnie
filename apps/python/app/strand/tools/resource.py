import pymysql
from strands import tool

from app.strand.tools.db import _connect, _json


@tool
def get_resources_near(lat: float, lng: float, type: str | None = None, limit: int = 10) -> str:
    """Points d'intérêt (hôpital, point d'eau, abri...) les plus proches de lat/lng.

    type filtre par catégorie si fourni. limit borne le nombre de résultats.
    """
    limit = max(1, min(limit, 50))
    sql = "SELECT id, type, name, description, lat, lng, zone FROM resource"
    params: list = []
    if type:
        sql += " WHERE type = %s"
        params.append(type)
    sql += " ORDER BY (POW(lat - %s, 2) + POW(lng - %s, 2)) LIMIT %s"
    params += [lat, lng, limit]
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(sql, params)
            return _json(cur.fetchall())
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"


@tool
def add_resource(
    type: str,
    name: str,
    lat: float,
    lng: float,
    description: str | None = None,
    zone: str | None = None,
    source: str | None = None,
) -> str:
    """Enregistre un point d'intérêt géolocalisé. type : hopital, eau, abri, pharmacie..."""
    try:
        with _connect() as conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO resource (type, name, description, lat, lng, zone, source) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s)",
                (type, name, description, lat, lng, zone, source),
            )
            return f"Ressource ajoutée (id={cur.lastrowid})."
    except pymysql.MySQLError as exc:
        return f"Erreur base de données : {exc}"
