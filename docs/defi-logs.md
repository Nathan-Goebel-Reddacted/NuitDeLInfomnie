# Défi « Enregistrement des erreurs » — documentation

Solution : chaque composant du projet écrit ses erreurs sur sa sortie standard en **JSON**
(date, niveau, composant, message, contexte). **Grafana Alloy** collecte les logs de tous les
conteneurs Docker du projet, **Loki** les stocke **7 jours**, **Grafana** les affiche dans un
dashboard qui classe les erreurs par origine. Tout est intégré au projet principal (pas de
projet annexe) et se lance avec Docker Compose.

## Accès démo (pour le jury)

> À compléter avant le rendu.

| Quoi | Lien | Identifiants |
|------|------|--------------|
| Dépôt du projet | `<URL du dépôt GitHub>` | — |
| Site (page qui déclenche les erreurs) | `<URL du site>/demo-erreurs` | — |
| Consultation des erreurs (Grafana) | `<URL du serveur>:3001` | `jury` / `<GRAFANA_VIEWER_PASSWORD>` |

Le compte `jury` est en **lecture seule** (rôle Viewer : il consulte, ne modifie rien).

**Scénario de démo (2 min)** : ouvrir `/demo-erreurs`, cliquer sur les boutons, puis ouvrir
Grafana → dashboard « Logs du site » (page d'accueil) : les erreurs apparaissent en quelques
secondes, rangées par origine, avec date/heure, composant et message.

---

## 1. Ce qui est enregistré

| Niveau du projet | Exemples d'erreurs enregistrées | Produit par |
|------------------|----------------------------------|-------------|
| **Front (navigateur)** | Erreur JS non gérée (`TypeError`…), promesse rejetée, log explicite `log('error', …)` | `apps/react/src/lib/logger.ts` → API |
| **API (exécution du code)** | Exception non gérée (avec traceback), erreur métier gérée, réponse HTTP 4xx/5xx | `apps/python/main.py` |
| **API (interprétation / démarrage)** | `SyntaxError`, `ModuleNotFoundError` au lancement | uvicorn (texte brut, capté aussi) |
| **Base de données (requête)** | Requête SQL invalide (code MySQL, message **et requête fautive**) | `apps/python/db.py` |
| **Base de données (connexion)** | MySQL arrêté/injoignable (2003), accès refusé (1045) | `apps/python/db.py` |
| **Serveur MySQL** | Lignes `[ERROR]` du serveur | conteneur `mysql` |
| **Serveur web** | Erreurs Vite (dev) ; accès nginx en JSON avec statut HTTP (prod) | `apps/react/nginx.conf` |
| **Tout autre service ajouté** | Lignes contenant error / exception / fatal / panic | collecte automatique |

Exemple de ligne enregistrée (erreur SQL) :

```json
{"ts": "2026-12-03T19:43:13+00:00", "level": "error", "logger": "db",
 "msg": "SQL error: Table 'app.table_qui_nexiste_pas' doesn't exist",
 "component": "mysql", "error_type": "ProgrammingError", "mysql_code": 1146,
 "sql": "SELECT id, nom FROM table_qui_nexiste_pas WHERE id = %(id)s"}
```

Les paramètres des requêtes SQL, les query strings des URL et les mots de passe ne sont **jamais**
enregistrés (données personnelles).

## 2. Architecture

```
 Navigateur ──(erreurs JS : POST /api/logs)──┐
                                             ▼
 nginx (prod) / Vite (dev) ──────────► API FastAPI ──► MySQL
      │ stdout (JSON)                        │ stdout (JSON)   │ stdout
      └──────────────┬───────────────────────┴─────────────────┘
                     ▼  (docker-proxy : accès Docker en LECTURE seule)
              Grafana Alloy  — collecte + label niveau
                     ▼
                   Loki      — stockage 7 jours (volume loki-data)
                     ▼
                  Grafana    — dashboard « Logs du site » (port 3001)
```

## 3. Installation et configuration

### Prérequis

Docker Engine + Docker Compose (testé avec Docker 29.8.2), `make`.

### Lancer en local

```bash
cp .env.example .env      # puis ajuster si besoin (voir variables ci-dessous)
make up                   # site, API, MySQL et stack de logs
```

| Service | URL |
|---------|-----|
| Site / page de démo | http://localhost:5173/demo-erreurs |
| API (doc Swagger) | http://localhost:8000/docs |
| Grafana | http://localhost:3001 (`admin` / `GRAFANA_ADMIN_PASSWORD`) |

Lancer uniquement la stack de logs : `make grafana-up`. La désactiver : `LOGS_ENABLED=false`.

### Variables (`.env`)

| Variable | Rôle | Défaut |
|----------|------|--------|
| `LOGS_ENABLED` | Active Loki + Alloy + Grafana | `true` |
| `GRAFANA_ADMIN_PASSWORD` | Mot de passe admin Grafana (à la 1ʳᵉ création du volume). **Obligatoire en prod** | `admin` (dev) |
| `GRAFANA_VIEWER_USER` / `GRAFANA_VIEWER_PASSWORD` | Compte lecture seule créé automatiquement (vide = pas de compte) | `jury` / vide |
| `GRAFANA_BIND_ADDR` | Prod : `0.0.0.0` = Grafana public, `127.0.0.1` = tunnel SSH seulement | `127.0.0.1` |
| `DEMO_ERRORS` | Active les routes `/api/demo/*` qui déclenchent des erreurs | `true` |
| `API_DOCS` | Doc interactive de l'API (`/docs`) | `true` (dev) / `false` (prod) |
| `MYSQL_*` | Base et identifiants, aussi passés à l'API (`DB_*`) | `app` |

### Production

Un push sur `main` déploie automatiquement (`.github/workflows/deploy.yml` → `make prod-upd`).
Le `.env` du serveur est géré par Infisical : y définir **avant** le déploiement :

- `GRAFANA_ADMIN_PASSWORD` (fort) — **sans elle, le déploiement s'arrête** avec un message
  explicite (Grafana ne démarre jamais avec `admin/admin`) ;
- `GRAFANA_VIEWER_PASSWORD` (compte `jury`) ;
- `GRAFANA_BIND_ADDR=0.0.0.0` pour que le jury accède à Grafana (sinon :
  `ssh -L 3001:localhost:3001 <user>@<serveur>`) ;
- des mots de passe forts pour `MYSQL_*`.

Sécurité en prod : seul le site (port 81) et Grafana (3001, si ouvert) sont joignables depuis
Internet. L'API (8000) et MySQL (3306) n'écoutent que sur le serveur lui-même ; le public passe par
nginx, qui limite le débit et pose les en-têtes de sécurité. Après la démo : `DEMO_ERRORS=false`.

## 4. Consulter les erreurs

1. Ouvrir Grafana et se connecter. Le dashboard **« Logs du site »** s'ouvre directement.
2. Choisir la période en haut à droite (**Last 7 days** pour les derniers jours ; rétention 7 j).
3. Lecture :
   - **Erreurs par origine** (graphique) : nombre d'erreurs dans le temps, une couleur par composant.
   - **Tous les logs** : tout, filtrable par service et par recherche texte (champ *Recherche*).
   - Section **« Erreurs par origine »** : un panneau par composant — *Front React*, *API Python*,
     *Serveur web*, *Base de données (requêtes SQL + serveur MySQL)*, *Autres services*.
4. Chaque ligne affiche **date et heure**, et un message lisible (`[MySQL 1146] … — SQL : …`).
   Cliquer dessus déplie le détail : composant (`service`, `logger`), niveau, traceback, URL…

Recherches avancées (menu **Explore**, compte admin) :

| Besoin | Requête LogQL |
|--------|---------------|
| Erreurs de l'API | `{service="python", level="error"}` |
| Erreurs SQL | `{service="python"} \| json \| logger="db"` |
| Erreurs du navigateur | `{project="nuit-starter-kit"} \| json \| source="front"` |
| Texte libre | `{project="nuit-starter-kit"} \|= "paiement"` |

## 5. Fichiers et lignes concernés

Chemins relatifs à la racine du dépôt (numéros de ligne à la date de rédaction).

### Production des erreurs

| Fichier : lignes | Rôle |
|------------------|------|
| `apps/python/logging_setup.py:13-25` | `JsonFormatter` : transforme chaque log Python en une ligne JSON (`ts`, `level`, `logger`, `msg`, champs de contexte, `exc` = traceback). |
| `apps/python/logging_setup.py:29-42` | `setup_logging()` : envoie tous les logs (dont ceux d'uvicorn) sur stdout au format JSON ; remplace l'access log d'uvicorn. |
| `apps/python/main.py:17` | Active la configuration de logs au démarrage de l'API. |
| `apps/python/main.py:21-27` | Doc `/docs` activée seulement si `API_DOCS=true` (coupée en prod). |
| `apps/python/main.py:30-40` | Gestionnaire des erreurs base de données : réponse 503 (base injoignable) ou 500 ; le détail est loggé par `db.py`. |
| `apps/python/main.py:43-73` | Middleware : 1 ligne par requête HTTP (méthode, chemin, statut, durée) ; niveau `error` si 5xx, `warning` si 4xx ; exception non gérée → `logger.exception` (l. 54) avec traceback. |
| `apps/python/main.py:86-92` | `GET /api/db/health` : teste MySQL (échec → erreur loggée). |
| `apps/python/main.py:97-122` | `POST /api/logs` : reçoit les erreurs du navigateur (validation `FrontLog` l. 97-102, anti-flood 30/min/IP l. 108) et les enregistre avec `source="front"`. |
| `apps/python/main.py:127-130` | Branche les routes de démo si `DEMO_ERRORS=true`. |
| `apps/python/ratelimit.py` | Anti-flood par IP : `client_ip()` (l. 14) ne croit `X-Real-IP` que s'il vient de nginx (réseau interne) ; `RateLimiter` (l. 28) renvoie 429 au-delà de la limite. |
| `apps/python/db.py:27-32` | Connexion MySQL (paresseuse : l'API démarre même sans base). |
| `apps/python/db.py:35-57` | Écouteur SQLAlchemy `handle_error` : **toute** erreur SQL ou de connexion est loggée avec code MySQL, message, type et requête SQL (sans paramètres). |
| `apps/python/demo.py:16-60` | Routes de démo (limitées à 20/min/IP, l. 16-18) : crash Python, SQL invalide, accès BDD refusé, erreur gérée. |
| `apps/react/src/lib/logger.ts:8-34` | `log(niveau, message, stack)` : envoie une erreur à `/api/logs` (`sendBeacon`, repli `fetch keepalive`), 20 max par page, URL sans query string. |
| `apps/react/src/lib/logger.ts:41-50` | Capture automatique des erreurs JS non gérées (`error`, l. 42) et des promesses rejetées (`unhandledrejection`, l. 46). |
| `apps/react/src/main.tsx:7` | Active la capture au chargement du site. |
| `apps/react/src/pages/ErrorDemo.tsx` | Page `/demo-erreurs` : un bouton par type d'erreur. |
| `apps/react/nginx.conf:2-11`, `19` | Prod : access log nginx en JSON (statut HTTP, durée, chemin), healthcheck exclu. |

### Transmission

| Fichier : lignes | Rôle |
|------------------|------|
| `apps/react/vite.config.ts:13-15` | Dev : relaie `/api` du navigateur vers l'API (erreurs front comprises). |
| `apps/react/nginx.conf:32-41` | Prod : relaie `/api` vers l'API (`X-Real-IP` = vraie IP du visiteur), limite 10 req/s/IP (l. 13, 33-34 → 429). |
| `apps/react/nginx.conf:23-27` | Prod : en-têtes de sécurité (CSP, anti-iframe, nosniff, Referrer/Permissions-Policy). |
| `apps/react/Dockerfile:20` | Installe cette config nginx dans l'image de prod (nginx sans root, port 8080). |
| `observability/alloy/config.alloy:1-37` | Découverte des conteneurs du projet (rafraîchie toutes les 5 s) ; ajoute les labels `service`, `container`, `project` ; exclut la stack de logs elle-même (l. 21-26, évite une boucle). |
| `observability/alloy/config.alloy:39-44` | Lit stdout/stderr de chaque conteneur (via `docker-proxy`). |
| `observability/alloy/config.alloy:46-57` | Extrait le champ `level` du JSON comme label (filtre rapide `level="error"`). |
| `observability/alloy/config.alloy:59-63` | Envoie à Loki. |
| `docker-compose.yml:25-30` (prod : `docker-compose.prod.yml:25-31`) | Passe à l'API la connexion MySQL, `DEMO_ERRORS` (et `API_DOCS` en prod). |
| `docker-compose.yml:12` | Cible du proxy Vite (`API_URL`). |
| `docker-compose.yml:66-74` (prod : `69-78`) | Service `docker-proxy` : seul accès au socket Docker, en lecture seule (écritures refusées). |
| `docker-compose.yml:76-88` (prod : `80-93`) | Service Alloy (n'a pas accès au socket Docker). |

### Stockage et consultation

| Fichier : lignes | Rôle |
|------------------|------|
| `observability/loki/loki.yml:31-35` | Rétention 7 jours (`retention_period: 168h` + compacteur). |
| `docker-compose.yml:57-64` (prod : `59-66`) | Service Loki, données dans le volume `loki-data`. |
| `observability/grafana/provisioning/datasources/loki.yml` | Branche Loki comme source de données de Grafana. |
| `observability/grafana/provisioning/dashboards/dashboards.yml` | Charge automatiquement le dashboard au démarrage. |
| `observability/grafana/dashboards/site-logs.json` | Dashboard « Logs du site » : graphiques (panneaux 1-2), tous les logs (3), section « Erreurs par origine » (10-15). |
| `docker-compose.yml:90-107` (prod : `95-114`) | Service Grafana ; en prod, adresse d'écoute `GRAFANA_BIND_ADDR` (prod l. 101) et mot de passe admin obligatoire (prod l. 104). |
| `observability/grafana/create-viewer.sh` + `docker-compose.yml:110-123` (prod : `117-130`) | Service `grafana-init` : crée/met à jour le compte lecture seule du jury. |
| `Makefile:15`, `Makefile:116` | Activation `LOGS_ENABLED` et cible `make grafana-up`. |

## 6. Limites connues

- Les routes `/api/demo/*` sont publiques (limitées à 20 appels/min/IP ; désactivables avec
  `DEMO_ERRORS=false` après la démo).
- La CSP de nginx n'autorise que les ressources du site lui-même : pour charger une police, une
  image ou une API externe en prod, ajouter son domaine dans `apps/react/nginx.conf` (l. 23).
- Les compteurs anti-flood de l'API sont en mémoire : remis à zéro au redémarrage, et propres à
  chaque processus.
- Si le mot de passe admin Grafana est changé dans l'interface, `grafana-init` ne peut plus
  mettre à jour le compte jury (message explicite dans ses logs) : le créer alors à la main
  (*Administration → Users*).
