import asyncio

from app.strand import orchestrator
from app.strand.tools import memory


def _clear(db_conn):
    with db_conn.cursor() as cur:
        cur.execute("DELETE FROM message")
        cur.execute("DELETE FROM conversation")


def test_history_roundtrip_in_agent_format(db_conn):
    _clear(db_conn)
    memory.save_turn("sess-a", "bonjour", "salut")
    memory.save_turn("sess-a", "ça va ?", "oui")

    assert memory.load_history("sess-a") == [
        {"role": "user", "content": [{"text": "bonjour"}]},
        {"role": "assistant", "content": [{"text": "salut"}]},
        {"role": "user", "content": [{"text": "ça va ?"}]},
        {"role": "assistant", "content": [{"text": "oui"}]},
    ]


def test_load_history_unknown_session(db_conn):
    _clear(db_conn)
    assert memory.load_history("jamais-vue") == []


def test_reply_generates_session_and_persists(db_conn, monkeypatch):
    _clear(db_conn)

    class FakeAgent:
        async def invoke_async(self, prompt):
            return "réponse simulée"

    monkeypatch.setattr(orchestrator, "build_agent", lambda messages=None: FakeAgent())

    session_id, text = asyncio.run(orchestrator.reply("bonjour"))
    assert session_id
    assert text == "réponse simulée"
    assert [m["role"] for m in memory.load_history(session_id)] == ["user", "assistant"]


def test_reply_reuses_history_for_same_session(db_conn, monkeypatch):
    _clear(db_conn)
    seen = {}

    class FakeAgent:
        def __init__(self, messages):
            seen["messages"] = messages

        async def invoke_async(self, prompt):
            return "ok"

    monkeypatch.setattr(orchestrator, "build_agent", lambda messages=None: FakeAgent(messages))

    sid, _ = asyncio.run(orchestrator.reply("premier", "sess-fixe"))
    asyncio.run(orchestrator.reply("second", sid))

    assert seen["messages"] == [
        {"role": "user", "content": [{"text": "premier"}]},
        {"role": "assistant", "content": [{"text": "ok"}]},
    ]
