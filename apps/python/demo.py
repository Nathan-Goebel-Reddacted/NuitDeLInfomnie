"""Routes de démonstration : déclenchent volontairement chaque type d'erreur pour montrer
qu'elle est bien enregistrée (Grafana → dashboard « Logs du site »).

Désactivables avec DEMO_ERRORS=false.
"""

import logging

from fastapi import APIRouter, Depends
from sqlalchemy import create_engine, text

from db import engine
from ratelimit import RateLimiter

logger = logging.getLogger("demo")
# Routes publiques qui produisent des erreurs : 20 appels/min/IP max, toutes routes confondues.
router = APIRouter(
    prefix="/api/demo", tags=["démo erreurs"], dependencies=[Depends(RateLimiter(20))]
)


@router.get("/crash")
def crash() -> dict[str, float]:
    """Erreur d'exécution Python non gérée (ZeroDivisionError) → 500 + traceback loggée."""
    total = 0
    return {"moyenne": 10 / total}


@router.get("/sql-error")
def sql_error() -> list[dict[str, object]]:
    """Requête SQL invalide (table inexistante) → erreur MySQL 1146 loggée avec la requête."""
    with engine.connect() as conn:
        rows = conn.execute(
            text("SELECT id, nom FROM table_qui_nexiste_pas WHERE id = :id"), {"id": 1}
        )
        return [dict(r._mapping) for r in rows]


@router.get("/db-auth-error")
def db_auth_error() -> dict[str, str]:
    """Échec de connexion à la base (mot de passe refusé) → erreur MySQL 1045 loggée."""
    bad_url = engine.url.set(username="utilisateur_inconnu", password="mauvais_mdp")
    bad_engine = create_engine(bad_url, connect_args={"connect_timeout": 3})
    try:
        with bad_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    finally:
        bad_engine.dispose()
    return {"status": "inattendu : connexion réussie"}


@router.get("/handled-error")
def handled_error() -> dict[str, str]:
    """Erreur métier gérée par le code (l'API répond 200) mais enregistrée explicitement."""
    try:
        int("pas-un-nombre")
    except ValueError:
        logger.exception(
            "conversion impossible du code promo", extra={"fields": {"code_promo": "pas-un-nombre"}}
        )
    return {"status": "erreur gérée et enregistrée"}
