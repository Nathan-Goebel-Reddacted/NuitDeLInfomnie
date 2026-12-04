from app.strand.tools.protocol_source import add_protocol_source


def test_add_source_to_existing_protocol(db_conn):
    with db_conn.cursor() as cur:
        cur.execute("DELETE FROM protocol_source")

    result = add_protocol_source("hemorragie", "https://example.org/hemo", "Fiche hémorragie")
    assert "enregistrée" in result.lower()

    with db_conn.cursor() as cur:
        cur.execute(
            "SELECT ps.url FROM protocol_source ps "
            "JOIN protocol p ON ps.protocol_id = p.id WHERE p.slug = %s",
            ("hemorragie",),
        )
        rows = cur.fetchall()
    assert [r["url"] for r in rows] == ["https://example.org/hemo"]


def test_add_source_unknown_protocol(db_conn):
    result = add_protocol_source("inconnu", "https://example.org/x")
    assert "aucun protocole" in result.lower()
