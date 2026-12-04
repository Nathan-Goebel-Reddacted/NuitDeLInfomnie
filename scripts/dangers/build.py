import argparse
import json
import time
import urllib.parse
import urllib.request
from pathlib import Path

from openpyxl import load_workbook

USER_AGENT = "EpiVigile-dev/1.0 (projet etudiant Nuit de l'Info)"
INFORM_URL = "https://drmkc.jrc.ec.europa.eu/inform-index/Portals/0/InfoRM/2026/INFORM_Risk_Mid_2026_v073.xlsx"
INFORM_FEUILLE = "INFORM Risk 2026 (a-z)"
GHO = "https://ghoapi.azureedge.net/api/"
GBIF = "https://api.gbif.org/v1/"
SEUIL_GBIF = 10
BASES_GBIF = [
    "HUMAN_OBSERVATION",
    "OCCURRENCE",
    "PRESERVED_SPECIMEN",
    "MATERIAL_SAMPLE",
    "MACHINE_OBSERVATION",
]

SOURCES = {
    "inform": {
        "nom": "INFORM Risk Index 2026, Commission européenne (JRC)",
        "url": "https://drmkc.jrc.ec.europa.eu/inform-index",
    },
    "oms": {"nom": "Observatoire mondial de la santé (OMS)", "url": "https://www.who.int/data/gho"},
    "oms-fiches": {
        "nom": "Principaux repères de l'OMS",
        "url": "https://www.who.int/news-room/fact-sheets",
    },
    "gbif": {"nom": "GBIF, observations d'espèces", "url": "https://www.gbif.org"},
}

CATEGORIES = {
    "global": {
        "nom": "Global",
        "description": "Indice de risque global INFORM : aléas naturels et humains (conflits), vulnérabilité de la population et capacité à faire face.",
        "sources": ["inform"],
    },
    "sanitaire": {
        "nom": "Sanitaire",
        "description": "Risque d'épidémies et maladies présentes (paludisme, dengue, choléra…).",
        "sources": ["inform", "oms", "oms-fiches"],
    },
    "naturel": {
        "nom": "Catastrophes naturelles",
        "description": "Séismes, inondations, cyclones, tsunamis et sécheresses.",
        "sources": ["inform"],
    },
    "environnement": {
        "nom": "Environnement",
        "description": "Pollution de l'air aux particules fines et eau ou assainissement insalubres.",
        "sources": ["oms"],
    },
    "faune": {
        "nom": "Faune et flore",
        "description": "Animaux dangereux, insectes vecteurs de maladies et plantes toxiques observés dans le pays.",
        "sources": ["gbif"],
    },
}

ALEAS = {
    "Earthquake": {
        "id": "seisme",
        "nom": "Séismes",
        "conseil": "Repérer les consignes d'évacuation ; pendant la secousse, s'abriter sous un meuble solide, loin des vitres.",
    },
    "River Flood": {
        "id": "inondation",
        "nom": "Crues et inondations",
        "conseil": "Suivre les alertes météo et ne jamais traverser une route ou une rivière en crue.",
    },
    "Tropical Cyclone": {
        "id": "cyclone",
        "nom": "Cyclones tropicaux",
        "conseil": "Se renseigner sur la saison cyclonique, suivre les bulletins et les consignes de mise à l'abri.",
    },
    "Tsunami": {
        "id": "tsunami",
        "nom": "Tsunamis",
        "conseil": "Après un fort séisme ou un retrait soudain de la mer, rejoindre immédiatement les hauteurs.",
    },
    "Coastal flood": {
        "id": "submersion",
        "nom": "Submersion marine",
        "conseil": "Éviter le bord de mer lors des tempêtes et des grandes marées annoncées.",
    },
    "Drought": {
        "id": "secheresse",
        "nom": "Sécheresse",
        "conseil": "Prévoir des réserves d'eau et respecter les interdictions de feu en période sèche.",
    },
}

NOMS_NIVEAU = {1: "faible", 2: "modéré", 3: "élevé", 4: "très élevé"}

TEXTES_CATEGORIE = {
    "global": {
        1: "Risque global faible selon l'indice INFORM.",
        2: "Risque global modéré : quelques fragilités face aux crises.",
        3: "Risque global élevé : forte exposition aux crises et population vulnérable.",
        4: "Risque global très élevé : crises graves et capacités de réponse très limitées.",
    },
    "sanitaire": {
        1: "Risque épidémique faible.",
        2: "Risque épidémique modéré.",
        3: "Risque épidémique élevé.",
        4: "Risque épidémique très élevé.",
    },
    "naturel": {
        1: "Exposition faible aux catastrophes naturelles.",
        2: "Exposition modérée aux catastrophes naturelles.",
        3: "Exposition élevée aux catastrophes naturelles.",
        4: "Exposition très élevée aux catastrophes naturelles.",
    },
    "environnement": {
        1: "Qualité de l'environnement plutôt bonne.",
        2: "Pollution ou accès à l'eau saine à surveiller.",
        3: "Pollution de l'air ou eau insalubre préoccupantes.",
        4: "Pollution de l'air ou eau insalubre très préoccupantes.",
    },
    "faune": {
        1: "Peu d'espèces dangereuses recensées.",
        2: "Quelques espèces dangereuses recensées.",
        3: "Nombreuses espèces dangereuses recensées.",
        4: "Très nombreuses espèces dangereuses recensées.",
    },
}


def lire_json(chemin):
    return json.loads(Path(chemin).read_text(encoding="utf-8"))


def ecrire_json(chemin, donnees, indent=None):
    Path(chemin).write_text(
        json.dumps(donnees, ensure_ascii=False, indent=indent) + "\n", encoding="utf-8"
    )


def telecharger(url, essais=5):
    for essai in range(essais):
        try:
            requete = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(requete, timeout=120) as reponse:
                return reponse.read()
        except Exception:
            if essai == essais - 1:
                raise
            time.sleep(2 * (essai + 1))


def en_cache(chemin, producteur):
    chemin = Path(chemin)
    if chemin.exists():
        return lire_json(chemin)
    donnees = producteur()
    ecrire_json(chemin, donnees)
    return donnees


def nombre(valeur):
    if valeur is None:
        return None
    try:
        return float(valeur)
    except (TypeError, ValueError):
        return None


def lire_inform(chemin):
    classeur = load_workbook(chemin, read_only=True, data_only=True)
    lignes = list(classeur[INFORM_FEUILLE].iter_rows(values_only=True))
    entetes = [str(c).strip() if c is not None else "" for c in lignes[1]]
    resultat = {}
    for ligne in lignes[2:]:
        valeurs = dict(zip(entetes, ligne))
        iso = valeurs.get("ISO3")
        if not iso or len(str(iso)) != 3:
            continue
        resultat[str(iso)] = {
            cle: nombre(v) for cle, v in valeurs.items() if cle not in ("COUNTRY", "ISO3")
        }
    return resultat


def gho_dernier(indicateur, filtre=None):
    url = GHO + indicateur
    if filtre:
        url += "?$filter=" + urllib.parse.quote(filtre)
    lignes = json.loads(telecharger(url))["value"]
    resultat = {}
    for ligne in lignes:
        if ligne.get("SpatialDimType") != "COUNTRY" or ligne.get("NumericValue") is None:
            continue
        iso = ligne["SpatialDim"]
        annee = ligne.get("TimeDim") or 0
        if iso not in resultat or annee > resultat[iso]["annee"]:
            resultat[iso] = {"valeur": ligne["NumericValue"], "annee": annee}
    return resultat


def gbif_presence(latin, cle=None):
    correspondance = (
        {"usageKey": cle, "rank": "FIXE"}
        if cle
        else json.loads(telecharger(GBIF + "species/match?name=" + urllib.parse.quote(latin)))
    )
    cle = correspondance.get("usageKey")
    if not cle:
        return {"cle": None, "pays": {}}
    parametres = [
        ("taxonKey", cle),
        ("facet", "country"),
        ("facetLimit", 300),
        ("limit", 0),
        ("occurrenceStatus", "PRESENT"),
        ("hasGeospatialIssue", "false"),
        ("year", "2000,2026"),
    ] + [("basisOfRecord", b) for b in BASES_GBIF]
    reponse = json.loads(
        telecharger(GBIF + "occurrence/search?" + urllib.parse.urlencode(parametres))
    )
    pays = {}
    for facette in reponse.get("facets", []):
        for compte in facette.get("counts", []):
            pays[compte["name"]] = compte["count"]
    time.sleep(0.3)
    return {"cle": cle, "rang": correspondance.get("rank"), "pays": pays}


def niveau_inform(score):
    if score is None:
        return None
    if score < 3.5:
        return 1
    if score < 5.0:
        return 2
    if score < 6.5:
        return 3
    return 4


def niveau_seuils(valeur, seuils):
    if valeur is None:
        return None
    for i, seuil in enumerate(seuils):
        if valeur < seuil:
            return i + 1
    return 4


def nombre_fr(valeur, decimales=1):
    texte = f"{valeur:.{decimales}f}".replace(".", ",")
    return texte


def indicateur(id_, nom, valeur, unite, niveau, conseil=None, annee=None):
    resultat = {"id": id_, "nom": nom, "valeur": round(valeur, 1), "unite": unite, "niveau": niveau}
    if annee:
        resultat["annee"] = annee
    if conseil:
        resultat["conseil"] = conseil
    return resultat


def categorie_naturel(inform):
    if not inform or inform.get("Natural") is None:
        return None
    indicateurs = []
    for colonne, alea in ALEAS.items():
        score = inform.get(colonne)
        if score is None:
            continue
        indicateurs.append(
            indicateur(alea["id"], alea["nom"], score, "/10", niveau_inform(score), alea["conseil"])
        )
    indicateurs.sort(key=lambda i: -i["valeur"])
    niveau = niveau_inform(inform["Natural"])
    principaux = [i for i in indicateurs if i["niveau"] >= 2][:2]
    texte = TEXTES_CATEGORIE["naturel"][niveau]
    if principaux:
        texte += (
            " Principaux aléas : "
            + " et ".join(f"{i['nom'].lower()} ({nombre_fr(i['valeur'])}/10)" for i in principaux)
            + "."
        )
    return {
        "niveau": niveau,
        "score": inform["Natural"],
        "texte": texte,
        "indicateurs": indicateurs,
    }


def categorie_sanitaire(inform, paludisme, manuel):
    indicateurs = []
    niveaux = []
    if inform and inform.get("Epidemic") is not None:
        n = niveau_inform(inform["Epidemic"])
        niveaux.append(n)
        indicateurs.append(
            indicateur(
                "epidemie",
                "Risque d'épidémie (INFORM)",
                inform["Epidemic"],
                "/10",
                n,
                "Mettre à jour ses vaccins et consulter un centre de vaccinations internationales avant le départ.",
            )
        )
    if paludisme and paludisme["valeur"] > 0:
        n = niveau_seuils(paludisme["valeur"], [10, 100, 250])
        niveaux.append(n)
        indicateurs.append(
            indicateur(
                "paludisme",
                "Paludisme (cas pour 1 000 personnes exposées)",
                paludisme["valeur"],
                "‰",
                n,
                "Moustiquaire imprégnée, répulsif et traitement préventif prescrit par un médecin.",
                paludisme["annee"],
            )
        )
    if manuel:
        niveaux.append(manuel["niveau"])
    if not niveaux:
        return None
    niveau = max(niveaux)
    texte = manuel["resume"] if manuel else TEXTES_CATEGORIE["sanitaire"][niveau]
    if not manuel and paludisme and paludisme["valeur"] >= 1:
        texte += f" Paludisme présent : {nombre_fr(paludisme['valeur'], 0)} cas par an pour 1 000 personnes exposées."
    resultat = {"niveau": niveau, "texte": texte, "indicateurs": indicateurs}
    if inform and inform.get("Epidemic") is not None:
        resultat["score"] = inform["Epidemic"]
    if manuel:
        resultat["maladies"] = manuel["risques"]
    return resultat


def categorie_environnement(pm25, wash):
    indicateurs = []
    if pm25:
        n = niveau_seuils(pm25["valeur"], [10, 25, 40])
        indicateurs.append(
            indicateur(
                "pm25",
                "Particules fines PM2,5 (recommandation OMS : 5 µg/m³)",
                pm25["valeur"],
                "µg/m³",
                n,
                "Les jours de pic, limiter les efforts en plein air ; un masque FFP2 protège des particules fines.",
                pm25["annee"],
            )
        )
    if wash:
        n = niveau_seuils(wash["valeur"], [5, 20, 50])
        indicateurs.append(
            indicateur(
                "eau",
                "Décès liés à l'eau et à l'assainissement insalubres (pour 100 000 hab.)",
                wash["valeur"],
                "",
                n,
                "Boire de l'eau en bouteille ou traitée, éviter les glaçons et crudités, se laver souvent les mains.",
                wash["annee"],
            )
        )
    if not indicateurs:
        return None
    niveau = max(i["niveau"] for i in indicateurs)
    texte = TEXTES_CATEGORIE["environnement"][niveau]
    if pm25:
        fois = pm25["valeur"] / 5
        texte += f" L'air contient en moyenne {nombre_fr(pm25['valeur'])} µg/m³ de particules fines"
        texte += (
            f", soit {nombre_fr(fois)} fois la valeur recommandée par l'OMS."
            if fois >= 1.5
            else "."
        )
    return {"niveau": niveau, "texte": texte, "indicateurs": indicateurs}


POIDS = {"animaux": 2, "vecteurs": 2, "plantes": 0.5}


def categorie_faune(iso2, continent, especes, presences):
    trouvees = []
    score = 0
    for groupe, liste in especes.items():
        for espece in liste:
            compte = presences[espece["id"]]["pays"].get(iso2, 0)
            if "continents" in espece and continent not in espece["continents"]:
                continue
            if compte >= SEUIL_GBIF:
                trouvees.append({"id": espece["id"], "groupe": groupe, "observations": compte})
                score += espece.get("poids", POIDS[groupe])
    niveau = niveau_seuils(score, [5, 10, 16])
    texte = TEXTES_CATEGORIE["faune"][niveau]
    noms = {e["id"]: e["nom"] for liste in especes.values() for e in liste}
    exemples = [
        noms[t["id"]]
        for t in sorted(trouvees, key=lambda t: (POIDS[t["groupe"]] * -1, -t["observations"]))
    ][:3]
    if exemples:
        texte += " Par exemple : " + ", ".join(e[0].lower() + e[1:] for e in exemples) + "."
    return {"niveau": niveau, "score": score, "texte": texte, "especes": trouvees}


def categorie_globale(inform, autres):
    indicateurs = []
    if inform and inform.get("INFORM RISK") is not None:
        for colonne, id_, nom in [
            ("INFORM RISK", "inform", "Indice de risque INFORM"),
            ("Human", "conflits", "Aléas humains (conflits)"),
            ("VULNERABILITY", "vulnerabilite", "Vulnérabilité de la population"),
            ("LACK OF COPING CAPACITY", "capacite", "Manque de capacité à faire face"),
        ]:
            score = inform.get(colonne)
            if score is not None:
                indicateurs.append(indicateur(id_, nom, score, "/10", niveau_inform(score)))
        niveau = niveau_inform(inform["INFORM RISK"])
        texte = TEXTES_CATEGORIE["global"][niveau]
        humain = inform.get("Human")
        if humain is not None and humain >= 5:
            texte += f" Conflits et violences : risque {NOMS_NIVEAU[niveau_inform(humain)]} ({nombre_fr(humain)}/10)."
        return {
            "niveau": niveau,
            "score": inform["INFORM RISK"],
            "texte": texte,
            "indicateurs": indicateurs,
        }
    niveaux = [c["niveau"] for c in autres if c]
    if not niveaux:
        return None
    niveau = max(1, min(4, round(sum(niveaux) / len(niveaux))))
    texte = (
        TEXTES_CATEGORIE["global"][niveau]
        + " (Estimation à partir des autres catégories : pays absent de l'indice INFORM.)"
    )
    return {"niveau": niveau, "texte": texte, "indicateurs": []}


CORRESPONDANCES_ISO = {"KOS": "XKX", "SDS": "SSD", "PSX": "PSE", "CYN": "CYP", "SOL": "SOM"}


def codes_iso(ne):
    resultat = {}
    for f in ne["features"]:
        p = f["properties"]
        a3 = p["ADM0_A3"]
        iso3 = p.get("ISO_A3_EH") if p.get("ISO_A3_EH") not in (None, "-99") else p.get("ISO_A3")
        if iso3 in (None, "-99"):
            iso3 = CORRESPONDANCES_ISO.get(a3, a3)
        iso2 = p.get("ISO_A2_EH") if p.get("ISO_A2_EH") not in (None, "-99") else p.get("ISO_A2")
        iso2 = {"KOS": "XK", "CYN": "CY", "SOL": "SO"}.get(a3, iso2)
        resultat[a3] = {
            "iso3": CORRESPONDANCES_ISO.get(iso3, iso3),
            "iso2": None if iso2 in (None, "-99") else iso2,
            "continent": p.get("CONTINENT"),
        }
    return resultat


def principale(categories):
    candidates = [(k, c) for k, c in categories.items() if k != "global" and c]
    candidates.sort(
        key=lambda kc: (
            -kc[1]["niveau"],
            ["naturel", "sanitaire", "environnement", "faune"].index(kc[0]),
        )
    )
    return candidates[0][0] if candidates else None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw", required=True)
    parser.add_argument("--dossier", required=True)
    parser.add_argument("--pays", required=True)
    parser.add_argument("--sortie", required=True)
    args = parser.parse_args()

    raw = Path(args.raw)
    raw.mkdir(parents=True, exist_ok=True)
    dossier = Path(args.dossier)

    inform_xlsx = raw / "inform.xlsx"
    if not inform_xlsx.exists():
        inform_xlsx.write_bytes(telecharger(INFORM_URL))
    inform = en_cache(raw / "inform.json", lambda: lire_inform(inform_xlsx))
    ne_chemin = raw / "ne.geojson"
    if not ne_chemin.exists():
        ne_chemin.write_bytes(
            telecharger(
                "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"
            )
        )
    iso = codes_iso(lire_json(ne_chemin))

    pm25 = en_cache(
        raw / "oms-pm25.json", lambda: gho_dernier("SDGPM25", "Dim1 eq 'RESIDENCEAREATYPE_TOTL'")
    )
    wash = en_cache(raw / "oms-wash.json", lambda: gho_dernier("SDGWSHBOD", "Dim1 eq 'SEX_BTSX'"))
    paludisme = en_cache(raw / "oms-paludisme.json", lambda: gho_dernier("MALARIA_EST_INCIDENCE"))

    especes = lire_json(dossier / "especes.json")
    presences = en_cache(
        raw / "gbif.json",
        lambda: {
            e["id"]: gbif_presence(e["latin"], e.get("cle"))
            for liste in especes.values()
            for e in liste
        },
    )

    manuel = lire_json(dossier / "manuel.json")
    manuels = {p["code"]: p for p in manuel["pays"]}
    photos_chemin = dossier / "photos.json"
    photos = lire_json(photos_chemin) if photos_chemin.exists() else {}

    pays_geo = lire_json(args.pays)
    sortie = []
    manquants = []
    for f in pays_geo["features"]:
        code = f["properties"]["code"]
        codes = iso.get(code, {"iso3": code, "iso2": None, "continent": None})
        donnees_inform = inform.get(codes["iso3"])
        man = manuels.get(code)
        categories = {
            "sanitaire": categorie_sanitaire(donnees_inform, paludisme.get(codes["iso3"]), man),
            "naturel": categorie_naturel(donnees_inform),
            "environnement": categorie_environnement(
                pm25.get(codes["iso3"]), wash.get(codes["iso3"])
            ),
            "faune": categorie_faune(codes["iso2"], codes["continent"], especes, presences)
            if codes["iso2"]
            else None,
        }
        categories["global"] = categorie_globale(donnees_inform, list(categories.values()))
        categories = {k: v for k, v in categories.items() if v}
        if not categories:
            manquants.append(code)
            continue
        entree = {"code": code, "categories": categories}
        if man:
            zone = {k: v for k, v in man["zone"].items() if k != "recherche"}
            zone["categorie"] = "sanitaire"
            entree["zone"] = zone
        elif code in photos:
            photo = photos[code]
            cat = photo.get("categorie") or principale(categories)
            entree["zone"] = {
                "nom": photo["nom"],
                "pourquoi": photo.get("pourquoi") or categories.get(cat, {}).get("texte", ""),
                "categorie": cat,
                "image": photo["image"],
            }
        if donnees_inform and donnees_inform.get("Lack of Reliability (*)") is not None:
            entree["fiabilite"] = donnees_inform["Lack of Reliability (*)"]
        sortie.append(entree)

    resultat = {
        "miseAJour": manuel["miseAJour"],
        "avertissement": "Informations générales et indicatives, calculées à partir d'indices officiels (INFORM, OMS) et d'observations d'espèces (GBIF). Elles ne remplacent ni un avis médical ni les conseils officiels aux voyageurs : consultez la page « Conseils aux voyageurs » du ministère des Affaires étrangères avant tout départ.",
        "niveaux": manuel["niveaux"],
        "categories": CATEGORIES,
        "sources": SOURCES,
        "maladies": manuel["maladies"],
        "especes": {
            e["id"]: {"nom": e["nom"], "latin": e["latin"], "danger": e["danger"], "groupe": groupe}
            for groupe, liste in especes.items()
            for e in liste
        },
        "pays": sortie,
    }
    ecrire_json(args.sortie, resultat, indent=1)

    print("pays:", len(sortie), "sans données:", manquants)
    for cat in ["global", "sanitaire", "naturel", "environnement", "faune"]:
        repartition = {n: 0 for n in range(1, 5)}
        absents = []
        for p in sortie:
            c = p["categories"].get(cat)
            if c:
                repartition[c["niveau"]] += 1
            else:
                absents.append(p["code"])
        print(cat, repartition, "absents:", absents)
    print("sans photo:", len([p for p in sortie if "zone" not in p]))
    print("especes sans cle:", [k for k, v in presences.items() if not v["cle"]])
    print(
        "especes:",
        {
            k: (v.get("rang"), len([c for c in v["pays"].values() if c >= SEUIL_GBIF]))
            for k, v in presences.items()
        },
    )


if __name__ == "__main__":
    main()
