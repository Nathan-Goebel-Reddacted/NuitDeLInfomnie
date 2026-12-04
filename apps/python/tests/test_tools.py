from app.strand.tools.emergency import find_zone
from app.strand.tools.knowledge_base import find_protocol


def test_find_protocol_known_topic(db_conn):
    proto = find_protocol("j'ai une hémorragie au bras, ça saigne")
    assert proto is not None
    assert proto["id"] == "hemorragie"


def test_find_protocol_matches_without_accents(db_conn):
    assert find_protocol("hemorragie")["id"] == "hemorragie"


def test_find_protocol_unknown_topic(db_conn):
    assert find_protocol("comment installer un serveur web") is None


def test_find_zone_france(db_conn):
    zone = find_zone("France")
    assert zone["label"] == "France"
    assert any(c["number"] == "112" for c in zone["numbers"])


def test_find_zone_unknown_falls_back_to_default(db_conn):
    zone = find_zone("pays imaginaire")
    assert zone["numbers"]
