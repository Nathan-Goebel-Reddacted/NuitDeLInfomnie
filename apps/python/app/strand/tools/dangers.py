import json
import os
import re
from functools import cache
from pathlib import Path

from strands import tool

from app.strand.tools.knowledge_base import _normalize

_parents = Path(__file__).resolve().parents
_REPO_ROOT = _parents[5] if len(_parents) > 5 else _parents[-1]


def _resolve(env: str, mount: str, repo_rel: str) -> Path:
    override = os.getenv(env)
    if override:
        return Path(override)
    mount_path = Path(mount)
    if mount_path.exists():
        return mount_path
    return _REPO_ROOT / repo_rel


def _dangers_path() -> Path:
    return _resolve("DANGERS_PATH", "/app/data/dangers.json", "apps/react/public/dangers.json")


def _countries_path() -> Path:
    return _resolve(
        "COUNTRIES_PATH", "/app/data/countries.geojson", "apps/react/public/countries.geojson"
    )


def _read(path: Path) -> dict:
    if not path.exists():
        raise FileNotFoundError(
            f"Fichier de données dangers introuvable : {path}. "
            "Vérifie le montage Docker ou DANGERS_PATH/COUNTRIES_PATH."
        )
    return json.loads(path.read_text(encoding="utf-8"))


@cache
def _load(dangers_path: str, countries_path: str) -> dict:
    data = _read(Path(dangers_path))
    geo = _read(Path(countries_path))

    name_to_code: dict[str, str] = {}
    code_to_nom: dict[str, str] = {}
    for feature in geo["features"]:
        props = feature.get("properties", {})
        nom, code = props.get("nom"), props.get("code")
        if nom and code:
            name_to_code[_normalize(nom)] = code
            code_to_nom[code] = nom

    pays = data["pays"]
    return {
        "niveaux": data["niveaux"],
        "categories": data["categories"],
        "sources": data["sources"],
        "maladies": data["maladies"],
        "especes": data["especes"],
        "pays": pays,
        "pays_by_code": {p["code"]: p for p in pays},
        "name_to_code": name_to_code,
        "code_to_nom": code_to_nom,
    }


def _data() -> dict:
    return _load(str(_dangers_path()), str(_countries_path()))


def _resolve_code(pays: str) -> str | None:
    data = _data()
    if pays in data["pays_by_code"]:
        return pays
    code = data["name_to_code"].get(_normalize(pays))
    if code and code in data["pays_by_code"]:
        return code
    return pays.upper() if pays.upper() in data["pays_by_code"] else None


def match_pays(text: str) -> str | None:
    needle = _normalize(text)
    data = _data()
    best: tuple[int, str] | None = None
    for nom, code in data["name_to_code"].items():
        if len(nom) < 4 or code not in data["pays_by_code"]:
            continue
        if re.search(rf"\b{re.escape(nom)}\b", needle) and (best is None or len(nom) > best[0]):
            best = (len(nom), code)
    return best[1] if best else None


def format_pays(code: str) -> str:
    data = _data()
    entry = data["pays_by_code"][code]
    lines = [f"Risques — {data['code_to_nom'].get(code, code)} :"]
    for cat, value in entry["categories"].items():
        label = data["categories"].get(cat, {}).get("nom", cat)
        parts = [p for p in (_niveau_label(value.get("niveau")), value.get("texte")) if p]
        if parts:
            lines.append(f"- {label} : {' — '.join(parts)}")
    zone = entry.get("zone")
    if zone and zone.get("pourquoi"):
        lines.append(f"⚠️ {zone.get('nom', 'Zone à risque')} : {zone['pourquoi']}")
    return "\n".join(lines)


def _niveau_label(niveau: int | None) -> str | None:
    if niveau is None:
        return None
    return _data()["niveaux"].get(str(niveau))


def _deref_especes(entries: list[dict]) -> list[dict]:
    especes = _data()["especes"]
    out = []
    for ref in entries:
        meta = especes.get(ref.get("id"), {})
        out.append(
            {
                "nom": meta.get("nom", ref.get("id")),
                "danger": meta.get("danger"),
                "groupe": ref.get("groupe") or meta.get("groupe"),
                "observations": ref.get("observations"),
            }
        )
    return out


def _deref_maladies(entries: list[dict]) -> list[dict]:
    maladies = _data()["maladies"]
    out = []
    for ref in entries:
        meta = maladies.get(ref.get("maladie"), {})
        out.append(
            {
                "nom": meta.get("nom", ref.get("maladie")),
                "detail": ref.get("detail"),
                "prevention": meta.get("prevention"),
            }
        )
    return out


@tool
def lookup_pays(pays: str) -> str:
    """Risques santé et dangers d'un pays (par nom FR ou code ISO) : niveaux par catégorie
    (sanitaire, naturel, environnement, faune, global), texte et indicateurs."""
    code = _resolve_code(pays)
    if code is None:
        return (
            f"Pays inconnu : « {pays} ». Donne un nom de pays en français "
            "(ex. Brésil) ou un code ISO à trois lettres (ex. BRA)."
        )

    entry = _data()["pays_by_code"][code]
    categories = {}
    for cat, value in entry["categories"].items():
        niveau = value.get("niveau")
        bloc = {
            "niveau": niveau,
            "niveau_label": _niveau_label(niveau),
            "texte": value.get("texte"),
            "indicateurs": value.get("indicateurs", []),
        }
        if value.get("especes"):
            bloc["especes"] = _deref_especes(value["especes"])
        if value.get("maladies"):
            bloc["maladies"] = _deref_maladies(value["maladies"])
        categories[cat] = bloc

    result = {"code": code, "categories": categories}
    if entry.get("zone"):
        result["zone"] = {
            "nom": entry["zone"].get("nom"),
            "pourquoi": entry["zone"].get("pourquoi"),
        }
    return json.dumps(result, ensure_ascii=False)


@tool
def lookup_espece(terme: str) -> str:
    """Identifie une espèce dangereuse (animaux, vecteurs, plantes toxiques) par nom commun ou
    nom latin, et renvoie son danger et son groupe."""
    needle = _normalize(terme)
    if not needle:
        return "Précise un nom d'espèce (ex. mamba, échide, anophèle)."
    matches = []
    for key, meta in _data()["especes"].items():
        haystack = _normalize(f"{meta.get('nom', '')} {meta.get('latin', '')} {key}")
        if needle in haystack:
            matches.append(
                {
                    "nom": meta.get("nom"),
                    "latin": meta.get("latin"),
                    "danger": meta.get("danger"),
                    "groupe": meta.get("groupe"),
                }
            )
    if not matches:
        return f"Aucune espèce trouvée pour « {terme} »."
    return json.dumps(matches, ensure_ascii=False)


@tool
def lookup_maladie(terme: str) -> str:
    """Renseigne une maladie (transmission, prévention, source officielle) par son nom."""
    needle = _normalize(terme)
    if not needle:
        return "Précise un nom de maladie (ex. paludisme, dengue, choléra)."
    matches = []
    for key, meta in _data()["maladies"].items():
        haystack = _normalize(f"{meta.get('nom', '')} {key}")
        if needle in haystack:
            matches.append(
                {
                    "nom": meta.get("nom"),
                    "transmission": meta.get("transmission"),
                    "prevention": meta.get("prevention"),
                    "source": meta.get("source"),
                }
            )
    if not matches:
        return f"Aucune maladie trouvée pour « {terme} »."
    return json.dumps(matches, ensure_ascii=False)
