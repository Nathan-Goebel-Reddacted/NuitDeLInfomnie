import asyncio
from pathlib import Path

import pytest

from app.strand import orchestrator, router

_PUBLIC = Path(__file__).resolve().parents[3] / "apps" / "react" / "public"


@pytest.fixture
def repo_paths(monkeypatch):
    monkeypatch.setenv("DANGERS_PATH", str(_PUBLIC / "dangers.json"))
    monkeypatch.setenv("COUNTRIES_PATH", str(_PUBLIC / "countries.geojson"))


def test_route_protocol(db_conn):
    out = router.route("j'ai une hémorragie au bras, ça saigne")
    assert out is not None
    assert "1." in out


def test_route_pays(repo_paths, db_conn):
    out = router.route("quels sont les risques au Brésil ?")
    assert out is not None
    assert out.startswith("Risques — Brésil")


def test_route_emergency(db_conn):
    out = router.route("quel numéro d'urgence appeler ?")
    assert out is not None
    assert "112" in out


def test_route_unknown_returns_none(db_conn):
    assert router.route("raconte-moi une histoire drôle") is None


def test_reply_uses_deterministic_without_llm(db_conn, monkeypatch):
    def boom(*args, **kwargs):
        raise AssertionError("le LLM ne doit pas être construit sur un match déterministe")

    monkeypatch.setattr(orchestrator, "build_agent", boom)

    session_id, text = asyncio.run(orchestrator.reply("j'ai une hémorragie"))
    assert session_id
    assert "1." in text
