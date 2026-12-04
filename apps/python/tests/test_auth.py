from collections.abc import Iterator
from http.cookies import SimpleCookie

import auth
import pytest
from fastapi import HTTPException, Response
from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool
from starlette.requests import Request

import auth
from auth import hash_password, verify_password


@pytest.fixture(autouse=True)
def auth_database(monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    with test_engine.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE users ("
                "id INTEGER PRIMARY KEY AUTOINCREMENT, "
                "nom TEXT NOT NULL, prénom TEXT NOT NULL, mail TEXT NOT NULL UNIQUE, "
                "password_hash TEXT NOT NULL)"
            )
        )
    monkeypatch.setattr(auth, "engine", test_engine)
    monkeypatch.setenv("AUTH_SECRET", "test-secret-with-at-least-32-bytes")
    yield
    test_engine.dispose()


def test_password_hash_is_salted_and_verifies_password() -> None:
    first_hash = auth.hash_password("correct horse battery staple")
    second_hash = auth.hash_password("correct horse battery staple")

    assert first_hash != second_hash
    assert auth.verify_password("correct horse battery staple", first_hash)
    assert not auth.verify_password("wrong password", first_hash)
    assert not auth.verify_password("password", "not-a-password-hash")


def test_register_login_and_current_user_use_http_only_cookie() -> None:
    first_hash = hash_password("correct horse battery staple")
    second_hash = hash_password("correct horse battery staple")

    assert first_hash != second_hash
    assert verify_password("correct horse battery staple", first_hash)
    assert not verify_password("wrong password", first_hash)


def test_malformed_password_hash_is_rejected() -> None:
    assert not verify_password("password", "not-a-password-hash")


def test_registration_and_login_use_password_hash_and_http_only_cookie() -> None:
    registration_response = Response()
    registered_user = auth.register(
        auth.RegisterRequest(
            first_name="Ada",
            last_name="Lovelace",
            email="ADA@example.com",
            password="long-enough-password",
        ),
        registration_response,
    )

    assert registered_user.email == "ada@example.com"
    cookie = SimpleCookie()
    cookie.load(registration_response.headers["set-cookie"])
    assert cookie[auth.AUTH_COOKIE_NAME]["httponly"]

    with auth.engine.connect() as connection:
        stored_hash = connection.execute(
            text("SELECT password_hash FROM users WHERE mail = :email"),
            {"email": "ada@example.com"},
        ).scalar_one()
    assert stored_hash != "long-enough-password"
    assert auth.verify_password("long-enough-password", stored_hash)

    request = Request(
        {
            "type": "http",
            "method": "GET",
            "scheme": "http",
            "path": f"{auth.AUTH_COOKIE_PATH}/me",
            "query_string": b"",
            "headers": [
                (
                    b"cookie",
                    f"{auth.AUTH_COOKIE_NAME}={cookie[auth.AUTH_COOKIE_NAME].value}".encode(),
                )
            ],
        }
    )
    assert auth._current_user(request) == registered_user

    with auth.engine.connect() as connection:
        stored_hash = connection.execute(
            text("SELECT password_hash FROM users WHERE mail = :email"),
            {"email": "ada@example.com"},
        ).scalar_one()
    assert stored_hash != "long-enough-password"
    assert verify_password("long-enough-password", stored_hash)

    login_response = Response()
    logged_in_user = auth.login(
        auth.LoginRequest(email=" ADA@example.com ", password="long-enough-password"),
        login_response,
    )
    assert logged_in_user.id == registered_user.id
    assert auth.AUTH_COOKIE_NAME in login_response.headers["set-cookie"]


def test_login_rejects_wrong_password() -> None:
    with auth.engine.begin() as connection:
        connection.execute(
            text(
                "INSERT INTO users (nom, prénom, mail, password_hash) "
                "VALUES ('Lovelace', 'Ada', 'ada@example.com', :password_hash)"
            ),
            {"password_hash": auth.hash_password("correct-password")},
            {"password_hash": hash_password("correct-password")},
        )

    with pytest.raises(HTTPException) as error:
        auth.login(
            auth.LoginRequest(email="ada@example.com", password="wrong-password"),
            Response(),
        )

    assert error.value.status_code == 401
