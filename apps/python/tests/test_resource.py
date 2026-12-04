import json

from app.strand.tools.resource import add_resource, get_resources_near


def test_add_and_find_nearest(db_conn):
    with db_conn.cursor() as cur:
        cur.execute("DELETE FROM resource")

    add_resource("eau", "Source proche", 48.8566, 2.3522, zone="france")
    add_resource("eau", "Source lointaine", 43.2965, 5.3698, zone="france")

    rows = json.loads(get_resources_near(48.86, 2.35, type="eau", limit=1))
    assert len(rows) == 1
    assert rows[0]["name"] == "Source proche"


def test_filter_by_type(db_conn):
    with db_conn.cursor() as cur:
        cur.execute("DELETE FROM resource")

    add_resource("abri", "Abri", 48.0, 2.0)
    add_resource("eau", "Point d'eau", 48.0, 2.0)

    rows = json.loads(get_resources_near(48.0, 2.0, type="abri"))
    assert [r["type"] for r in rows] == ["abri"]
