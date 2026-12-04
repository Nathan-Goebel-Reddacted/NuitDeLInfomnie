import content


def test_protocols_returns_all(db_conn):
    data = content.protocols()
    assert len(data) == 7
    slugs = {p["id"] for p in data}
    assert "hemorragie" in slugs
    hemo = next(p for p in data if p["id"] == "hemorragie")
    assert hemo["steps"] and isinstance(hemo["steps"], list)


def test_emergency_groups_numbers_by_zone(db_conn):
    data = content.emergency()
    france = next((z for z in data if z["code"] == "france"), None)
    assert france is not None
    assert any(n["number"] == "112" for n in france["numbers"])
