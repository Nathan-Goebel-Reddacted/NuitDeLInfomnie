# EpiVigile — Nuit de l'info

**EpiVigile** rassemble sur une seule carte les dangers de chaque pays (risques sanitaires,
catastrophes naturelles, environnement, faune et flore) avec des conseils pour s'en protéger.

Le projet repose sur un starter kit monorepo : runtime **100% Docker Compose**, orchestration
**Make**, lint en **pré-commit** via Lefthook.

## Le site

| Page | URL | Contenu |
|------|-----|---------|
| Accueil | `/` | Présentation, carte du monde, catégories, zones à risque, sources |
| Carte | `/carte` | Carte des 177 pays par catégorie (`?categorie=`), recherche, résumé du pays (`?pays=`) |
| Fiche pays | `/pays/IND` | Niveaux par catégorie, maladies, indicateurs, espèces, photo, conseils |
| Bibliothèque | `/bibliotheque` | 42 espèces dangereuses (animaux, vecteurs, plantes) et les pays où elles vivent (`?espece=`) |
| Aide | `/aide` | FAQ et liens officiels |
| Connexion / Inscription | `/connexion`, `/inscription` | Compte utilisateur (`?retour=` pour revenir à la page d'origine) |
| Administration | `/admin` | Réservée aux admins : journal des logs et gestion des comptes (`?onglet=comptes`) |
| Démo des erreurs | `/demo-erreurs` | Déclenche chaque type d'erreur pour vérifier les logs |

La carte, les fiches et la bibliothèque sont publiques. Le compte sert à s'identifier, et le rôle
admin donne accès à `/admin`.

### Données

Tout est servi en statique depuis `apps/react/public/` :

- `countries.geojson` : contours des pays ;
- `dangers.json` : niveaux de risque, maladies, indicateurs, espèces et zone illustrée de chaque
  pays ;
- `zones/*.jpg` : une photo Wikimedia Commons par pays (licence et auteur dans `dangers.json`).

Sources : indice **INFORM Risk 2026** (Commission européenne), **Observatoire mondial de la santé**
(OMS) et **GBIF** pour les observations d'espèces. Les scripts de génération sont dans
`scripts/dangers/` :

```bash
python scripts/dangers/build.py --raw /tmp/dangers-raw --dossier scripts/dangers   --pays apps/react/public/countries.geojson --sortie apps/react/public/dangers.json
python scripts/dangers/photos.py --help   # photos des zones (Pillow requis)
```

## Stacks fournies

| Stack  | Dossier       | Démarrage        | Port  |
|--------|---------------|------------------|-------|
| React  | `apps/react`  | `make react-up`  | 5173  |
| Python | `apps/python` | `make python-up` | 8000  |
| MySQL  | (service)     | `make mysql-up`  | 3306  |
| Ollama | (service)     | `make ollama-up` | 11434 |
| Logs (Grafana) | `observability/` | `make grafana-up` | 3001 |

> **MySQL** et **Ollama** sont des services optionnels (profils `mysql` / `ollama`), pas des apps :
> données/modèles persistés dans les volumes `mysql-data` / `ollama-data`, config via les variables
> `MYSQL_*` / `OLLAMA_*` du `.env`. Aucune stack n'en dépend par défaut — ajouter un `depends_on`
> dans le service qui l'utilise (cf. `docker-compose.yml`).

## Quickstart

```bash
cp .env.example .env   # (optionnel) choisir les stacks à activer
make install           # hooks git + deps lint portables
make up                # démarre toutes les stacks activées
make help              # liste toutes les cibles
```

## Authentification

L'API FastAPI expose :

- `POST /api/auth/register` pour créer un compte ;
- `POST /api/auth/login` pour ouvrir une session ;
- `GET /api/auth/me` pour retrouver le compte connecté (avec `is_admin`) ;
- `POST /api/auth/logout` pour fermer la session.

Les mots de passe sont stockés sous forme de hash PBKDF2-SHA256. La session utilise un
cookie HTTP-only, valable 30 minutes. Avant de démarrer, définir `AUTH_SECRET` dans `.env`
avec une valeur aléatoire d'au moins 32 caractères, par exemple `openssl rand -hex 32`.
En production, le cookie `Secure` impose HTTPS.

`ADMIN_EMAILS` contient les adresses e-mail des administrateurs, séparées par des virgules.
Seuls ces comptes peuvent lister/gérer tous les utilisateurs, modifier les tags et la bibliothèque,
ou utiliser l'agent IA de gestion de base. Les autres comptes ne peuvent consulter et modifier que
leur propre profil. Les tags et la bibliothèque sont lisibles sans compte.
Les adresses de cette liste ne peuvent pas s'inscrire publiquement. Après avoir configuré
`ADMIN_EMAILS` et démarré l'API, créer chaque compte initialement depuis le conteneur :
`docker compose --profile python exec python python bootstrap_admin.py` (dev) ou
`docker compose -f docker-compose.prod.yml --profile python exec python python bootstrap_admin.py`
(production). Le script demande les informations de compte et saisit le mot de passe sans
l'afficher.

Routes complémentaires :

- `POST /api/auth/change-password` change le mot de passe après vérification de l'ancien ;
- `GET /api/users/{id}`, `PATCH /api/users/{id}` et `DELETE /api/users/{id}` gèrent son propre profil ;
- `GET /api/users` liste les comptes (admin uniquement) ;
- `GET /api/tags[/{id}]` et `GET /api/library[/{id}]` sont publics ;
- `POST`, `PATCH` et `DELETE` sur `/api/tags` et `/api/library` sont réservés aux admins ;
- `/api/library` accepte `q`, `tag_id`, `limit` et `offset`.

MySQL charge `template.sql` au premier démarrage d'un volume. Pour une base déjà créée
avant l'ajout de `password_hash`, exécuter une migration manuelle :
`ALTER TABLE users ADD COLUMN password_hash VARCHAR(255) NULL;`. Les comptes existants
sans hash devront être recréés ou recevoir un mot de passe par un processus de réinitialisation.

### Page d'administration

`/admin` n'est accessible qu'aux comptes dont l'adresse figure dans `ADMIN_EMAILS` (créés avec
`bootstrap_admin.py`, voir plus haut). Les autres comptes voient « Accès réservé aux
administrateurs ». Elle a deux onglets :

- **Journal** : logs réels via `GET /api/admin/logs`, route réservée aux admins (Loki activé
  requis ; dernières 24 h, maximum 200 événements) ;
- **Comptes** (`/admin?onglet=comptes`) : liste des comptes via `GET /api/users`, avec
  suppression via `DELETE /api/users/{id}`.

## Commandes utiles

Tout passe par `make` (wrapper Docker Compose). `make help` reste la source de vérité.

### Cycle de vie

| Commande | Effet |
|----------|-------|
| `make up` | Démarre les stacks activées dans `.env` (premier plan, logs attachés) |
| `make down` | Arrête et supprime les conteneurs de toutes les stacks |
| `make build` | (Re)build les images **dev** des stacks activées |
| `make logs` | Suit les logs des stacks activées (`Ctrl-C` pour quitter) |
| `make ps` | Liste les conteneurs des stacks activées |
| `make clean` | `down` + purge les **volumes**, conteneurs orphelins et images locales du projet |

### Démarrer une seule stack

| Commande | Stack | URL |
|----------|-------|-----|
| `make react-up`  | React (Vite + HMR) | http://localhost:5173 |
| `make python-up` | Python (FastAPI)   | http://localhost:8000 |
| `make mysql-up`  | MySQL 8.4          | localhost:3306 |
| `make ollama-up` | Ollama (runtime LLM) | http://localhost:11434 |
| `make grafana-up` | Loki + Alloy + Grafana | http://localhost:3001 |

> **Ollama — assistance IA.** Le modèle est résolu depuis le `.env` de la machine via `OLLAMA_MODEL`
> (petit en local, gros en prod), consommé à la fois par le pull et par l'app Python. Une fois le
> service démarré (`make ollama-up`) :
>
> | Env | Modèle (défaut) | Commande de pull |
> |-----|-----------------|------------------|
> | Local (léger) | `qwen2.5:3b` | `make ollama-pull` (ou `make ollama-pull MODEL=…`) |
> | Prod (gros)   | `qwen2.5:14b` (via Infisical) | `make prod-ollama-pull` (sur le serveur) |
>
> L'assistance IA côté app (endpoints `/api/ai/*`) est gatée par `AI_ENABLED` (`true` en local,
> `false` en prod par défaut). Le chat d'urgence est public et limité en débit; les outils de base
> de données sont exclus du chat public et disponibles via `/api/ai/database` aux administrateurs.

## Conformité et mesure d’audience

Le pied de page donne accès aux mentions légales, à la politique de confidentialité et aux
statistiques publiques. La mesure compte les pages publiques par jour côté serveur, sans cookie,
identifiant de visiteur ni adresse IP conservée dans la table d’audience. Les données agrégées
sont purgées au prochain envoi de mesure ou affichage des statistiques lorsqu’elles dépassent
25 mois. Les boutons Facebook et LinkedIn sont des liens simples :
aucun script ou contenu social n’est chargé avant un clic.

La table `audience_daily` est créée par `template.sql` pour une nouvelle base. Pour une base MySQL
déjà initialisée, appliquer une fois :

```sql
CREATE TABLE audience_daily (
    `day` DATE NOT NULL,
    `page` VARCHAR(40) NOT NULL,
    `views` BIGINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (`day`, `page`)
) ENGINE=InnoDB;
```

Les pages juridiques reprennent les coordonnées communiquées. L’entité juridique et l’adresse
complète de l’éditeur, ainsi que l’emplacement exact du centre de données, restent à confirmer.
Le serveur public est encore en HTTP et son API d’audience doit être déployée.

## Logs (Grafana)

Profil `logs` (`LOGS_ENABLED`). **Alloy** lit les logs de tous les conteneurs du projet via le
socket Docker, **Loki** les stocke (7 jours, volume `loki-data`), **Grafana** les affiche
(dashboard « Logs du site » ouvert par défaut ; login `admin` / `GRAFANA_ADMIN_PASSWORD`).
La configuration de production borne aussi les fichiers Docker à 5 fichiers de 10 Mo maximum par
conteneur ; cette rotation est une limite de taille, pas une durée d’expiration garantie.

- **API Python** : une ligne JSON par requête (`method`, `path`, `status`, `duration_ms`).
- **Front React** : les erreurs JS non gérées sont envoyées automatiquement à `POST /api/logs`.
- **nginx (prod)** : access log JSON.
- **Dashboard** : graphique des erreurs empilées par origine, tous les logs avec recherche, puis
  en bas une section **« Erreurs par origine »** avec un panneau par source : Front React
  (navigateur), API Python, serveur web (Vite en dev / nginx en prod), MySQL, autres services.
- En **prod**, Grafana n'écoute que sur `127.0.0.1:3001` du serveur : y accéder par tunnel SSH
  (`ssh -L 3001:localhost:3001 <user>@<serveur>`).

### Envoyer ses propres logs

**Front React** — `src/lib/logger.ts` (niveaux `'error'`, `'warn'`, `'info'`) :

```ts
import { log } from './lib/logger';

try {
  await envoyerFormulaire();
} catch (e) {
  log('error', "Échec d'envoi du formulaire", e instanceof Error ? e.stack : undefined);
}

log('warn', 'Panier vide au moment du paiement');
```

Passe par `/api/logs` (max 20 logs par page, 30/min par client côté API) et apparaît dans le
panneau « Front React — erreurs du navigateur » du dashboard.

**API Python** — le `logging` standard, rien à installer :

```python
import logging

logger = logging.getLogger("inscriptions")  # nom libre, filtrable dans Grafana

logger.info("nouvel inscrit")
logger.warning("email déjà utilisé", extra={"fields": {"email_domaine": "gmail.com"}})

try:
    traiter()
except Exception:
    logger.exception("traitement impossible")  # ajoute la traceback
```

`extra={"fields": {...}}` ajoute des champs filtrables à la ligne JSON. Requêtes HTTP et
plantages sont déjà loggés automatiquement.

**Tout autre service Docker du projet** — écrire sur stdout (`print`, `console.log`…) suffit :
Alloy collecte tout. De préférence une ligne JSON avec un champ `level` pour filtrer par niveau :
`{"level": "error", "msg": "connexion BDD perdue"}`.

> Ne jamais logger de mot de passe, token ou donnée personnelle complète (email, adresse…).

### Retrouver ses logs (Grafana → *Explore*)

| Ce qu'on cherche | Requête |
|---|---|
| Erreurs de l'API | `{service="python", level="error"}` |
| Erreurs du front | `{project="nuit-starter-kit"} \| json \| source="front"` |
| Logs d'un logger Python | `{service="python"} \| json \| logger="inscriptions"` |
| Texte libre | `{project="nuit-starter-kit"} \|= "paiement"` |

`service` et `level` se filtrent directement entre `{}` ; tous les autres champs (`source`,
`logger`, champs de `extra`…) se filtrent après `| json`.

### Qualité

| Commande | Effet |
|----------|-------|
| `make lint` | Lint **toutes** les stacks sur l'hôte (eslint + prettier, ruff) |
| `make test` | Lance les tests de chaque stack (squelette — à brancher par stack) |

> Le hook `pre-commit` (Lefthook) relance déjà eslint/prettier/ruff sur les fichiers *staged*.

### Production (sans hot reload)

| Commande | Effet |
|----------|-------|
| `make deploy`  | Build les images **prod** (stages `prod`) des stacks activées |
| `make prod-up` | Démarre les images prod (React servi par nginx : `5173→80`). Healthchecks + `restart` actifs |

### Installation (détail de `make install`)

| Commande | Effet |
|----------|-------|
| `make install-hooks`  | Pose le hook git `pre-commit` (lefthook via `npx`/`bunx`) |
| `make install-react`  | `bun install` dans `apps/react` |
| `make install-python` | venv + `requirements.txt` + `ruff` dans `apps/python` |

### Activation des stacks (`.env`)

Chaque `*_ENABLED=true/false` active/désactive le profil Compose correspondant pour `make up`,
`build`, `logs`, `ps`, `deploy`, `prod-up`. `.env` absent → **tout activé**. Variables :
`REACT_ENABLED`, `PYTHON_ENABLED`, `MYSQL_ENABLED`, `OLLAMA_ENABLED`, `LOGS_ENABLED`, plus la config
MySQL (`MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `MYSQL_PORT`), la
config Ollama (`OLLAMA_PORT`, `OLLAMA_MODEL` = modèle tiré/appelé, `AI_ENABLED` = gate des endpoints
`/api/ai/*`), l'auth (`AUTH_SECRET`, `ADMIN_EMAILS`) et `GRAFANA_ADMIN_PASSWORD`. Sans
`AUTH_SECRET`, l'inscription et la connexion répondent 503. En prod, ces valeurs viennent
d'Infisical, et la stack prod refuse de démarrer si `AUTH_SECRET` ou `ADMIN_EMAILS` manque.

## Prérequis hôte

- **Docker** + Docker Compose (runtime de toutes les stacks).
- **Node ou Bun** : `make install` récupère **lefthook** via `npx`/`bunx` (aucun binaire global
  requis) et pose le hook git `pre-commit`.
- **Linters** installés par `make install` (aucun binaire système requis) :
  - eslint + prettier (deps JS), `ruff` (venv Python).
