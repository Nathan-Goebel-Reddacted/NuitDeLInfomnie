import argparse
import html
import io
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

USER_AGENT = "EpiVigile-dev/1.0 (projet etudiant Nuit de l'Info)"
API = "https://commons.wikimedia.org/w/api.php"
LICENCES = re.compile(r"^(CC BY(-SA)? [0-9.]+|CC0|Public domain|PD.*)$", re.IGNORECASE)
MOTS_EXCLUS = re.compile(
    r"(map|carte|flag|drapeau|logo|coat|seal|diagram|chart|locator|graph|svg|patient|sick|dead|"
    r"corpse|body|victim|stamp|poster|aircraft|air force|airport|airline|boeing|embraer|airbus|"
    r"jet|fighter|hawks|ticket|show|visit|minister|meeting|students|museum|sculpture|monument|"
    r"gallery|cemetery|mausoleum|banner|association|zoo|skansen|cage|captive|tierpark|global|"
    r"infographic|document|portrait|ceremony|conference|iss0|view of|postzegel|skeleton|"
    r"magnitude|displacement|reaper|president|helicopter|burana)",
    re.IGNORECASE,
)

RECHERCHES = {
    "seisme": ("earthquake damage", "Séismes"),
    "inondation": ("flood", "Crues et inondations"),
    "cyclone": ("cyclone damage", "Cyclones tropicaux"),
    "tsunami": ("tsunami", "Tsunamis"),
    "submersion": ("coastal flooding", "Submersion marine"),
    "secheresse": ("drought", "Sécheresse"),
    "pm25": ("smog", "Pollution de l'air"),
    "eau": ("polluted river", "Eau insalubre"),
    "paludisme": ("mosquito net", "Paludisme"),
    "conflits": ("refugee camp", "Conflits"),
}

ORDRE = ["naturel", "sanitaire", "environnement", "faune", "global"]


def telecharger(url):
    for essai in range(6):
        requete = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(requete, timeout=60) as reponse:
                return reponse.read()
        except urllib.error.HTTPError as erreur:
            if erreur.code != 429:
                raise
            time.sleep(int(erreur.headers.get("Retry-After") or 0) or 20 * (essai + 1))
        except (urllib.error.URLError, TimeoutError):
            time.sleep(10 * (essai + 1))
    raise RuntimeError("trop de requêtes refusées (429)")


def nettoyer(texte):
    return html.unescape(re.sub(r"<[^>]+>", "", texte or "")).strip()


def chercher(requete):
    parametres = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",
        "gsrsearch": f"{requete} filetype:bitmap",
        "gsrlimit": "30",
        "prop": "imageinfo",
        "iiprop": "url|extmetadata|mime|size",
        "iiurlwidth": "800",
    }
    donnees = json.loads(telecharger(API + "?" + urllib.parse.urlencode(parametres)))
    pages = donnees.get("query", {}).get("pages", {}).values()
    return sorted(pages, key=lambda p: p.get("index", 99))


def choisir(requete, exclus, obligatoires):
    for page in chercher(requete):
        titre = page["title"]
        if titre in exclus or MOTS_EXCLUS.search(titre):
            continue
        if not any(mot.lower() in titre.lower() for mot in obligatoires):
            continue
        info = page["imageinfo"][0]
        meta = info.get("extmetadata", {})
        licence = nettoyer(meta.get("LicenseShortName", {}).get("value"))
        if info.get("mime") != "image/jpeg" or not LICENCES.match(licence):
            continue
        if info["width"] < 1000 or info["width"] < info["height"] * 1.2:
            continue
        return page, info, meta, licence
    return None


def plans(pays, especes, noms):
    categories = pays["categories"]
    candidates = [(k, categories[k]) for k in ORDRE if k in categories]
    candidates.sort(key=lambda kc: (-kc[1]["niveau"], ORDRE.index(kc[0])))
    nom_en = noms[0]
    resultat = []
    for categorie, details in candidates:
        if categorie == "faune":
            presentes = sorted(details.get("especes", []), key=lambda e: -e["observations"])
            for presente in [e for e in presentes if e["groupe"] != "plantes"][:2]:
                espece = especes[presente["id"]]
                resultat.append(
                    {
                        "categorie": "faune",
                        "nom": espece["nom"],
                        "pourquoi": espece["danger"],
                        "recherche": espece["latin"],
                        "obligatoires": [espece["latin"].split()[0]],
                    }
                )
            continue
        indicateurs = sorted(details.get("indicateurs", []), key=lambda i: -i["niveau"])
        for indicateur in indicateurs:
            if indicateur["id"] in RECHERCHES and indicateur["niveau"] >= 2:
                motcle, libelle = RECHERCHES[indicateur["id"]]
                resultat.append(
                    {
                        "categorie": categorie,
                        "nom": libelle,
                        "recherche": f"{motcle} {nom_en}",
                        "obligatoires": noms,
                    }
                )
    resultat.append(
        {
            "categorie": None,
            "nom": "Paysage du pays",
            "recherche": f"{nom_en} landscape",
            "obligatoires": noms,
        }
    )
    return resultat


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dangers", required=True)
    parser.add_argument("--ne", required=True)
    parser.add_argument("--photos", required=True)
    parser.add_argument("--zones", required=True)
    parser.add_argument("--seulement", default="")
    parser.add_argument("--exclure", default="{}")
    parser.add_argument("--paysage", default="")
    args = parser.parse_args()

    dangers = json.loads(Path(args.dangers).read_text(encoding="utf-8"))
    ne = json.loads(Path(args.ne).read_text(encoding="utf-8"))
    noms_en = {
        f["properties"]["ADM0_A3"]: list(
            dict.fromkeys([f["properties"]["NAME"], f["properties"]["NAME_EN"]])
        )
        for f in ne["features"]
    }
    chemin_photos = Path(args.photos)
    photos = json.loads(chemin_photos.read_text(encoding="utf-8")) if chemin_photos.exists() else {}
    zones = Path(args.zones)
    zones.mkdir(parents=True, exist_ok=True)
    seulement = set(filter(None, args.seulement.split(",")))
    exclure = json.loads(args.exclure)
    paysage = set(filter(None, args.paysage.split(",")))

    for pays in dangers["pays"]:
        code = pays["code"]
        if seulement and code not in seulement:
            continue
        if not seulement and (code in photos or pays.get("zone")):
            continue
        if pays.get("zone") and pays["zone"].get("categorie") == "sanitaire" and code not in photos:
            continue
        exclus = set(exclure.get(code, []))
        if code in photos:
            exclus.add("File:" + photos[code]["image"]["titre"])
        choix = None
        projets = plans(pays, dangers["especes"], noms_en.get(code, [code]))
        for projet in projets[-1:] if code in paysage else projets:
            choix = choisir(projet["recherche"], exclus, projet["obligatoires"])
            time.sleep(1)
            if choix:
                break
        if not choix:
            print(f"{code}: aucune image", flush=True)
            continue
        page, info, meta, licence = choix
        image = Image.open(io.BytesIO(telecharger(info["thumburl"]))).convert("RGB")
        image.thumbnail((560, 560))
        destination = zones / f"{code.lower()}.jpg"
        image.save(destination, "JPEG", quality=78, optimize=True, progressive=True)
        photos[code] = {
            "nom": projet["nom"],
            "image": {
                "fichier": f"/zones/{destination.name}",
                "titre": page["title"].removeprefix("File:"),
                "auteur": nettoyer(meta.get("Artist", {}).get("value"))[:120] or "Auteur inconnu",
                "licence": licence,
                "licenceUrl": nettoyer(meta.get("LicenseUrl", {}).get("value")) or None,
                "page": info["descriptionurl"],
            },
        }
        if projet["categorie"]:
            photos[code]["categorie"] = projet["categorie"]
        if "pourquoi" in projet:
            photos[code]["pourquoi"] = projet["pourquoi"]
        chemin_photos.write_text(
            json.dumps(dict(sorted(photos.items())), ensure_ascii=False, indent=1) + "\n",
            encoding="utf-8",
        )
        print(f"{code}: {projet['nom']} | {page['title']} | {licence}", flush=True)
        time.sleep(2)


if __name__ == "__main__":
    main()
