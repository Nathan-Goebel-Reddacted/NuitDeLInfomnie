import json
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta

import httpx
import pytest
from fastapi import APIRouter, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.pool import StaticPool

import admin
import ai
import analytics
import auth
import bootstrap_admin
import catalog
import users


@pytest.fixture
def api_client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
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
                "nom TEXT NOT NULL, prénom TEXT NOT NULL, anniversaire DATE, "
                "mail TEXT NOT NULL UNIQUE, téléphone TEXT, password_hash TEXT NOT NULL)"
            )
        )
        connection.execute(
            text(
                "CREATE TABLE tag ("
                '"Id" INTEGER PRIMARY KEY AUTOINCREMENT, "Tag" TEXT NOT NULL UNIQUE)'
            )
        )
        connection.execute(
            text(
                'CREATE TABLE "Bibliothèque" ('
                "id INTEGER PRIMARY KEY AUTOINCREMENT, idTag INTEGER, "
                "nom TEXT NOT NULL, description TEXT)"
            )
        )
        connection.execute(
            text(
                "CREATE TABLE audience_daily ("
                "day DATE NOT NULL, page TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, "
                "PRIMARY KEY (day, page))"
            )
        )

    monkeypatch.setattr(analytics, "engine", test_engine)
    monkeypatch.setattr(admin, "LOKI_URL", "http://loki:3100")
    monkeypatch.setattr(auth, "engine", test_engine)
    monkeypatch.setattr(bootstrap_admin, "engine", test_engine)
    monkeypatch.setattr(users, "engine", test_engine)
    monkeypatch.setattr(catalog, "engine", test_engine)
    monkeypatch.setenv("AUTH_SECRET", "test-secret-with-at-least-32-bytes")
    monkeypatch.setenv("ADMIN_EMAILS", "admin@example.com")

    app = FastAPI()
    api = APIRouter(prefix="/api")
    api.include_router(auth.router)
    api.include_router(admin.router)
    api.include_router(analytics.router)
    api.include_router(users.router)
    api.include_router(catalog.router)
    api.include_router(ai.router)
    app.include_router(api)
    with TestClient(app) as client:
        yield client
    test_engine.dispose()


def _register(client: TestClient, email: str) -> dict:
    response = client.post(
        "/api/auth/register",
        json={
            "first_name": "Ada",
            "last_name": "Lovelace",
            "email": email,
            "password": "long-enough-password",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_profile_and_password_routes(api_client: TestClient) -> None:
    user = _register(api_client, "ada@example.com")

    profile = api_client.get(f"/api/users/{user['id']}")
    assert profile.status_code == 200
    assert profile.json()["email"] == "ada@example.com"

    updated = api_client.patch(
        f"/api/users/{user['id']}",
        json={"first_name": "Augusta", "birthday": "1815-12-10"},
    )
    assert updated.status_code == 200
    assert updated.json()["first_name"] == "Augusta"
    assert updated.json()["birthday"] == "1815-12-10"

    changed = api_client.post(
        "/api/auth/change-password",
        json={
            "current_password": "long-enough-password",
            "new_password": "another-long-password",
        },
    )
    assert changed.status_code == 200
    assert (
        api_client.post(
            "/api/auth/login",
            json={"email": "ada@example.com", "password": "long-enough-password"},
        ).status_code
        == 401
    )
    assert (
        api_client.post(
            "/api/auth/login",
            json={"email": "ada@example.com", "password": "another-long-password"},
        ).status_code
        == 200
    )
    assert api_client.delete(f"/api/users/{user['id']}").status_code == 204
    assert api_client.get("/api/auth/me").status_code == 401


def test_user_cannot_access_other_profiles_or_admin_routes(api_client: TestClient) -> None:
    user = _register(api_client, "ada@example.com")
    with auth.engine.begin() as connection:
        result = connection.execute(
            text(
                "INSERT INTO users (nom, prénom, mail, password_hash) "
                "VALUES ('Byron', 'Augusta', 'augusta@example.com', :password_hash)"
            ),
            {"password_hash": auth.hash_password("another-long-password")},
        )
    other_user_id = result.lastrowid

    assert api_client.get(f"/api/users/{other_user_id}").status_code == 403
    assert api_client.get("/api/users").status_code == 403
    assert api_client.post("/api/tags", json={"label": "secours"}).status_code == 403
    assert api_client.get("/api/tags").status_code == 200
    assert api_client.get(f"/api/users/{user['id']}").status_code == 200


def test_admin_can_manage_tags_and_library(api_client: TestClient) -> None:
    bootstrap_admin.create_admin_account(
        "admin@example.com",
        "Admin",
        "EpiVigile",
        "long-enough-password",
    )
    login = api_client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "long-enough-password"},
    )
    assert login.status_code == 200
    user_list = api_client.get("/api/users")
    assert user_list.status_code == 200
    assert all("password_hash" not in user for user in user_list.json())

    tag = api_client.post("/api/tags", json={"label": "secours"})
    assert tag.status_code == 201
    tag_id = tag.json()["id"]

    entry = api_client.post(
        "/api/library",
        json={"name": "Kit de secours", "description": "Matériel essentiel", "tag_id": tag_id},
    )
    assert entry.status_code == 201
    entry_id = entry.json()["id"]
    assert api_client.get("/api/library?q=Kit").json()[0]["tag"] == "secours"

    updated = api_client.patch(f"/api/library/{entry_id}", json={"tag_id": None})
    assert updated.status_code == 200
    assert updated.json()["tag_id"] is None

    assert api_client.patch(f"/api/tags/{tag_id}", json={"label": "urgence"}).status_code == 200
    assert api_client.delete(f"/api/library/{entry_id}").status_code == 204
    assert api_client.delete(f"/api/tags/{tag_id}").status_code == 204


def test_admin_logs_requires_admin(api_client: TestClient) -> None:
    _register(api_client, "ada@example.com")

    response = api_client.get("/api/admin/logs")

    assert response.status_code == 403


def test_admin_logs_reads_loki_and_omits_private_fields(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    bootstrap_admin.create_admin_account(
        "admin@example.com",
        "Admin",
        "EpiVigile",
        "long-enough-password",
    )
    login = api_client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "long-enough-password"},
    )
    assert login.status_code == 200

    timestamp_ns = str(int(datetime.now(UTC).timestamp() * 1_000_000_000))
    line = json.dumps(
        {
            "level": "error",
            "msg": "Erreur front",
            "source": "front",
            "url": "/admin",
            "stack": "Trace de test",
            "user_agent": "ne doit pas être exposé",
        }
    )
    loki_response = {
        "status": "success",
        "data": {
            "resultType": "streams",
            "result": [
                {
                    "stream": {"project": "nuit-starter-kit", "service": "python"},
                    "values": [[timestamp_ns, line]],
                }
            ],
        },
    }
    captured_url: str | None = None
    captured_params: dict[str, str] = {}

    def fake_get(url: str, *, params: dict[str, str], timeout: float) -> httpx.Response:
        nonlocal captured_url
        captured_url = url
        captured_params.update(params)
        request = httpx.Request("GET", url)
        return httpx.Response(200, json=loki_response, request=request)

    monkeypatch.setattr(admin.httpx, "get", fake_get)

    response = api_client.get("/api/admin/logs?limit=12")

    assert response.status_code == 200
    assert captured_url == "http://loki:3100/loki/api/v1/query_range"
    assert captured_params["limit"] == "12"
    entry = response.json()[0]
    assert entry == {
        "id": entry["id"],
        "ts": entry["ts"],
        "service": "front",
        "level": "error",
        "message": "Erreur front",
        "path": "/admin",
        "status": None,
        "stack": "Trace de test",
    }


def test_admin_logs_reports_loki_unavailable(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    bootstrap_admin.create_admin_account(
        "admin@example.com",
        "Admin",
        "EpiVigile",
        "long-enough-password",
    )
    api_client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "long-enough-password"},
    )

    def unavailable(*args: object, **kwargs: object) -> httpx.Response:
        request = httpx.Request("GET", "http://loki:3100/loki/api/v1/query_range")
        raise httpx.ConnectError("Loki indisponible", request=request)

    monkeypatch.setattr(admin.httpx, "get", unavailable)

    response = api_client.get("/api/admin/logs")

    assert response.status_code == 503
    assert response.json()["detail"] == "Le service de journaux est indisponible."


def test_admin_account_must_be_bootstrapped(api_client: TestClient) -> None:
    response = api_client.post(
        "/api/auth/register",
        json={
            "first_name": "Admin",
            "last_name": "EpiVigile",
            "email": "admin@example.com",
            "password": "long-enough-password",
        },
    )

    assert response.status_code == 403
    with pytest.raises(ValueError, match="ADMIN_EMAILS"):
        bootstrap_admin.create_admin_account(
            "other@example.com",
            "Admin",
            "EpiVigile",
            "long-enough-password",
        )


def test_public_ai_chat_is_rate_limited_and_does_not_require_login(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_reply(prompt: str, session_id: str | None = None) -> tuple[str, str]:
        return session_id or "session-test", f"Réponse à : {prompt}"

    monkeypatch.setattr(ai.orchestrator, "reply", fake_reply)
    responses = [api_client.post("/api/ai/chat", json={"prompt": "Bonjour"}) for _ in range(11)]

    assert all(response.status_code == 200 for response in responses[:10])
    assert responses[0].json()["reply"] == "Réponse à : Bonjour"
    assert responses[10].status_code == 429
    assert responses[10].headers["retry-after"]


def test_database_ai_route_is_admin_only(
    api_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    async def fake_database_agent(question: str) -> str:
        return f"Consultation : {question}"

    monkeypatch.setattr(ai, "run_database_agent", fake_database_agent)
    assert api_client.post("/api/ai/database", json={"prompt": "liste les tags"}).status_code == 401

    _register(api_client, "ada@example.com")
    assert api_client.post("/api/ai/database", json={"prompt": "liste les tags"}).status_code == 403

    bootstrap_admin.create_admin_account(
        "admin@example.com",
        "Admin",
        "EpiVigile",
        "long-enough-password",
    )
    admin_login = api_client.post(
        "/api/auth/login",
        json={"email": "admin@example.com", "password": "long-enough-password"},
    )
    assert admin_login.status_code == 200
    response = api_client.post("/api/ai/database", json={"prompt": "liste les tags"})
    assert response.status_code == 200
    assert response.json()["reply"] == "Consultation : liste les tags"


def test_audience_counts_pages_without_storing_visitor_identifiers(
    api_client: TestClient,
) -> None:
    assert api_client.post("/api/analytics/view", json={"page": "/carte"}).status_code == 204
    assert api_client.post("/api/analytics/view", json={"page": "/carte"}).status_code == 204
    assert api_client.post("/api/analytics/view", json={"page": "/connexion"}).status_code == 422

    statistics = api_client.get("/api/analytics/stats")
    assert statistics.status_code == 200
    assert statistics.json()["pages"] == [{"page": "/carte", "views": 2, "today": 2}]
    assert "ip" not in statistics.text.lower()
    assert "user_agent" not in statistics.text.lower()


def test_audience_statistics_purge_data_older_than_25_months(
    api_client: TestClient,
) -> None:
    cutoff = analytics._retention_cutoff(datetime.now(UTC).date())
    with analytics.engine.begin() as connection:
        connection.execute(
            text("INSERT INTO audience_daily (day, page, views) VALUES (:day, :page, :views)"),
            {"day": cutoff - timedelta(days=1), "page": "/carte", "views": 9},
        )

    statistics = api_client.get("/api/analytics/stats")

    assert statistics.status_code == 200
    assert statistics.json()["pages"] == []
    with analytics.engine.connect() as connection:
        remaining = connection.execute(text("SELECT COUNT(*) FROM audience_daily")).scalar_one()
    assert remaining == 0
