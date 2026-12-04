from collections.abc import Iterator

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.pool import StaticPool

import auth
from admin import router as admin_router
from auth import hash_password
from auth import router as auth_router
from schema import ensure_user_roles

PASSWORD = "long-enough-password"


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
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
                "password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user')"
            )
        )
        for email, role in [("admin@example.com", "admin"), ("user@example.com", "user")]:
            connection.execute(
                text(
                    "INSERT INTO users (nom, prénom, mail, password_hash, role) "
                    "VALUES ('Nom', 'Prénom', :email, :hash, :role)"
                ),
                {"email": email, "hash": hash_password(PASSWORD), "role": role},
            )
    monkeypatch.setattr(auth, "engine", test_engine)
    monkeypatch.setenv("AUTH_SECRET", "test-secret-with-at-least-32-bytes")

    app = FastAPI()
    app.include_router(auth_router, prefix="/api")
    app.include_router(admin_router, prefix="/api")
    with TestClient(app) as test_client:
        yield test_client
    test_engine.dispose()


def login(client: TestClient, email: str) -> None:
    response = client.post("/api/auth/login", json={"email": email, "password": PASSWORD})
    assert response.status_code == 200


def test_me_exposes_the_role(client: TestClient) -> None:
    login(client, "admin@example.com")
    assert client.get("/api/auth/me").json()["role"] == "admin"


def test_admin_routes_require_an_admin(client: TestClient) -> None:
    assert client.get("/api/auth/admin/users").status_code == 401
    login(client, "user@example.com")
    response = client.get("/api/auth/admin/users")
    assert response.status_code == 403
    assert response.json()["detail"] == "Accès réservé aux administrateurs."


def test_admin_lists_users_admins_first(client: TestClient) -> None:
    login(client, "admin@example.com")
    users = client.get("/api/auth/admin/users").json()
    assert [u["email"] for u in users] == ["admin@example.com", "user@example.com"]


def test_admin_creates_an_admin_account(client: TestClient) -> None:
    login(client, "admin@example.com")
    response = client.post(
        "/api/auth/admin/users",
        json={
            "first_name": "Grace",
            "last_name": "Hopper",
            "email": "Grace@Example.com",
            "password": PASSWORD,
            "role": "admin",
        },
    )
    assert response.status_code == 201
    assert response.json()["role"] == "admin"
    assert response.json()["email"] == "grace@example.com"


def test_admin_promotes_and_demotes_a_user(client: TestClient) -> None:
    login(client, "admin@example.com")
    users = client.get("/api/auth/admin/users").json()
    user_id = next(u["id"] for u in users if u["email"] == "user@example.com")

    promoted = client.patch(f"/api/auth/admin/users/{user_id}", json={"role": "admin"})
    assert promoted.status_code == 200
    assert promoted.json()["role"] == "admin"

    demoted = client.patch(f"/api/auth/admin/users/{user_id}", json={"role": "user"})
    assert demoted.json()["role"] == "user"

    assert client.patch("/api/auth/admin/users/999", json={"role": "admin"}).status_code == 404


def test_admin_cannot_remove_own_rights(client: TestClient) -> None:
    login(client, "admin@example.com")
    me = client.get("/api/auth/me").json()
    response = client.patch(f"/api/auth/admin/users/{me['id']}", json={"role": "user"})
    assert response.status_code == 400
    assert client.get("/api/auth/me").json()["role"] == "admin"


def test_ensure_user_roles_skips_missing_table_and_existing_column() -> None:
    empty = create_engine("sqlite://")
    ensure_user_roles(empty)
    assert not inspect(empty).has_table("users")

    with_role = create_engine("sqlite://")
    with with_role.begin() as connection:
        connection.execute(text("CREATE TABLE users (id INTEGER PRIMARY KEY, role TEXT)"))
    ensure_user_roles(with_role)
    assert [c["name"] for c in inspect(with_role).get_columns("users")] == ["id", "role"]
