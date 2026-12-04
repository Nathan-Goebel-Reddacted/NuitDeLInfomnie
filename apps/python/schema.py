import logging

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger("db")


def ensure_user_roles(engine: Engine) -> None:
    try:
        inspector = inspect(engine)
        if not inspector.has_table("users"):
            logger.warning("Table users absente : colonne role non vérifiée")
            return
        if any(column["name"] == "role" for column in inspector.get_columns("users")):
            return
        with engine.begin() as connection:
            connection.execute(
                text(
                    "ALTER TABLE users "
                    "ADD COLUMN role ENUM('user', 'admin') NOT NULL DEFAULT 'user'"
                )
            )
        logger.info("Colonne users.role ajoutée")
    except SQLAlchemyError:
        logger.warning("Impossible de vérifier la colonne users.role", exc_info=True)
