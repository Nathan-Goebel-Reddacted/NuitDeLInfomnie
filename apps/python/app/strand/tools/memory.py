from app.strand.tools.db import _connect


def ensure_conversation(session_id: str) -> int:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT id FROM conversation WHERE session_id = %s", (session_id,))
        row = cur.fetchone()
        if row is not None:
            return row["id"]
        cur.execute("INSERT INTO conversation (session_id) VALUES (%s)", (session_id,))
        return cur.lastrowid


def load_history(session_id: str) -> list[dict]:
    with _connect() as conn, conn.cursor() as cur:
        cur.execute("SELECT id FROM conversation WHERE session_id = %s", (session_id,))
        row = cur.fetchone()
        if row is None:
            return []
        cur.execute(
            "SELECT role, content FROM message WHERE conversation_id = %s ORDER BY id",
            (row["id"],),
        )
        return [{"role": r["role"], "content": [{"text": r["content"]}]} for r in cur.fetchall()]


def save_turn(session_id: str, user_text: str, assistant_text: str) -> None:
    conversation_id = ensure_conversation(session_id)
    with _connect() as conn, conn.cursor() as cur:
        cur.executemany(
            "INSERT INTO message (conversation_id, role, content) VALUES (%s, %s, %s)",
            [
                (conversation_id, "user", user_text),
                (conversation_id, "assistant", assistant_text),
            ],
        )
