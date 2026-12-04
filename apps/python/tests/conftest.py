import os
import re
from pathlib import Path

import pymysql
import pytest
from pymysql.constants import CLIENT
from pymysql.cursors import DictCursor

TEST_DB = "NDI_data_test"
_TEMPLATE = Path(__file__).resolve().parents[3] / "template.sql"
_PRELUDE = re.compile(r".*?USE\s+`?NDI_data`?\s*;", re.IGNORECASE | re.DOTALL)


def _server_params() -> dict:
    return {
        "host": os.getenv("DB_HOST", "127.0.0.1"),
        "port": int(os.getenv("DB_PORT", "3306")),
        "user": os.getenv("DB_USER", "root"),
        "password": os.getenv("DB_PASSWORD", "root"),
        "charset": "utf8mb4",
    }


def _schema_body() -> str:
    return _PRELUDE.sub("", _TEMPLATE.read_text(encoding="utf-8"), count=1)


@pytest.fixture(scope="session", autouse=True)
def _test_schema():
    try:
        server = pymysql.connect(autocommit=True, **_server_params())
    except pymysql.MySQLError as exc:
        pytest.skip(f"MySQL indisponible pour les tests DB : {exc}")

    with server, server.cursor() as cur:
        cur.execute(f"DROP DATABASE IF EXISTS `{TEST_DB}`")
        cur.execute(f"CREATE DATABASE `{TEST_DB}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")

    loader = pymysql.connect(
        database=TEST_DB,
        autocommit=True,
        client_flag=CLIENT.MULTI_STATEMENTS,
        **_server_params(),
    )
    with loader, loader.cursor() as cur:
        cur.execute(_schema_body())
        while cur.nextset():
            pass

    os.environ["DB_NAME"] = TEST_DB
    yield


@pytest.fixture
def db_conn():
    conn = pymysql.connect(
        database=TEST_DB, cursorclass=DictCursor, autocommit=True, **_server_params()
    )
    try:
        yield conn
    finally:
        conn.close()
