from pathlib import Path

import pytest

from app.strand.tools import dangers

_PUBLIC = Path(__file__).resolve().parents[3] / "apps" / "react" / "public"


@pytest.fixture
def repo_paths(monkeypatch):
    monkeypatch.setenv("DANGERS_PATH", str(_PUBLIC / "dangers.json"))
    monkeypatch.setenv("COUNTRIES_PATH", str(_PUBLIC / "countries.geojson"))


def test_loader_counts(repo_paths):
    data = dangers._data()
    assert len(data["pays"]) == 177
    assert len(data["especes"]) == 42
    assert len(data["maladies"]) == 18


def test_loader_is_cached(repo_paths):
    assert dangers._data() is dangers._data()


def test_name_index_resolves_accent_insensitive(repo_paths):
    index = dangers._data()["name_to_code"]
    assert index[dangers._normalize("Brésil")] == "BRA"
    assert index[dangers._normalize("bresil")] == "BRA"


def test_env_override_is_respected(repo_paths):
    assert dangers._dangers_path() == _PUBLIC / "dangers.json"
    assert dangers._countries_path() == _PUBLIC / "countries.geojson"


def test_missing_file_raises_clear_error(monkeypatch, tmp_path):
    monkeypatch.setenv("DANGERS_PATH", str(tmp_path / "absent.json"))
    monkeypatch.setenv("COUNTRIES_PATH", str(_PUBLIC / "countries.geojson"))
    with pytest.raises(FileNotFoundError, match="introuvable"):
        dangers._load(str(tmp_path / "absent.json"), str(_PUBLIC / "countries.geojson"))


def test_lookup_pays_by_name_and_code(repo_paths):
    import json

    by_name = json.loads(dangers.lookup_pays("Brésil"))
    by_code = json.loads(dangers.lookup_pays("BRA"))
    assert by_name["code"] == "BRA" == by_code["code"]
    assert by_name["categories"] == by_code["categories"]
    assert by_name["categories"]["sanitaire"]["niveau_label"]


def test_lookup_pays_dereferences_especes(repo_paths):
    import json

    result = json.loads(dangers.lookup_pays("Afghanistan"))
    especes = result["categories"]["faune"]["especes"]
    assert any(e["nom"] == "Échide carénée" for e in especes)


def test_lookup_pays_unknown_is_graceful(repo_paths):
    assert "inconnu" in dangers.lookup_pays("Pays imaginaire").lower()


def test_lookup_espece_by_name_and_latin(repo_paths):
    import json

    by_name = json.loads(dangers.lookup_espece("mamba"))
    by_latin = json.loads(dangers.lookup_espece("Dendroaspis"))
    assert any(e["nom"] == "Mamba noir" and e["groupe"] for e in by_name)
    assert any(e["nom"] == "Mamba noir" and e["danger"] for e in by_latin)


def test_lookup_espece_accent_insensitive(repo_paths):
    import json

    assert json.loads(dangers.lookup_espece("echide"))


def test_lookup_espece_nothing_found(repo_paths):
    assert "aucune espèce" in dangers.lookup_espece("licorne").lower()


def test_lookup_maladie_known(repo_paths):
    import json

    result = json.loads(dangers.lookup_maladie("paludisme"))
    assert result[0]["transmission"] and result[0]["prevention"] and result[0]["source"]


def test_lookup_maladie_nothing_found(repo_paths):
    assert "aucune maladie" in dangers.lookup_maladie("rhume des foins").lower()
