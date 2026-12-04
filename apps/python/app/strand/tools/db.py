import json
import os
from contextlib import contextmanager

import pymysql
from pymysql.cursors import DictCursor


def _config() -> dict:
    return {
        "host": os.getenv("DB_HOST", "127.0.0.1"),
        "port": int(os.getenv("DB_PORT", "3306")),
        "user": os.getenv("DB_USER", "root"),
        "password": os.getenv("DB_PASSWORD", "root"),
        "database": os.getenv("DB_NAME", "NDI_data"),
        "charset": "utf8mb4",
    }


@contextmanager
def _connect():
    conn = pymysql.connect(cursorclass=DictCursor, autocommit=True, **_config())
    try:
        yield conn
    finally:
        conn.close()


def _json(rows: list[dict]) -> str:
    return json.dumps(rows, default=str, ensure_ascii=False)
