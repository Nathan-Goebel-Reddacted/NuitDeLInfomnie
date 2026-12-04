"""Connexion MySQL + enregistrement de TOUTES les erreurs SQL dans les logs.

Chaque échec côté base (MySQL injoignable, identifiants refusés, requête SQL invalide,
contrainte violée…) produit une ligne JSON `logger="db"` / `level="error"` avec le code
d'erreur MySQL, le message et la requête SQL fautive (sans ses paramètres, qui peuvent
contenir des données personnelles).
"""

import logging
import os

from sqlalchemy import create_engine, event
from sqlalchemy.engine import URL, Engine, ExceptionContext

logger = logging.getLogger("db")


def _url() -> URL:
    user = os.environ.get("DB_USER", "app")
    password = os.environ.get("DB_PASSWORD", "app")
    host = os.environ.get("DB_HOST", "localhost")
    port = os.environ.get("DB_PORT", "3306")
    name = os.environ.get("DB_NAME", "NDI_data")
    return URL.create(
        "mysql+pymysql",
        username=user,
        password=password,
        host=host,
        port=int(port),
        database=name,
        query={"charset": "utf8mb4"},
    )
    return f"mysql+pymysql://{user}:{password}@{host}:{port}/{name}?charset=utf8mb4"


engine = create_engine(
    _url(),
    pool_pre_ping=True,
    pool_recycle=3600,
    connect_args={"connect_timeout": 3},
)


@event.listens_for(Engine, "handle_error")
def log_sql_error(context: ExceptionContext) -> None:
    if context.is_pre_ping:
        return
    error = context.original_exception
    args = getattr(error, "args", ())
    code = args[0] if args and isinstance(args[0], int) else None
    message = str(args[1]) if len(args) > 1 else str(error)
    statement = " ".join(context.statement.split()) if context.statement else None
    logger.error(
        "SQL error: %s",
        message,
        extra={
            "fields": {
                "component": "mysql",
                "error_type": type(error).__name__,
                "mysql_code": code,
                "sql": statement[:1000] if statement else None,
                "connection_failed": context.is_disconnect or statement is None,
            }
        },
    )
