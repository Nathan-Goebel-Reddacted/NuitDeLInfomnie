# Nuit de l'info — Starter Kit polyglotte

Base monorepo neutre et **prête à l'emploi** pour démarrer vite un projet sans connaître encore sa
stack. Pas de DDD : on copie, on remplit. Runtime **100% Docker Compose**, orchestration **Make**,
lint en **pré-commit** via Lefthook.

## Stacks fournies

| Stack  | Dossier       | Démarrage        | Port  |
|--------|---------------|------------------|-------|
| React  | `apps/react`  | `make react-up`  | 5173  |
| Python | `apps/python` | `make python-up` | 8000  |
| MySQL  | (service)     | `make mysql-up`  | 3306  |
| Ollama | (service)     | `make ollama-up` | 11434 |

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

> **Ollama — assistance IA.** Le modèle est résolu depuis le `.env` de la machine via `OLLAMA_MODEL`
> (petit en local, gros en prod), consommé à la fois par le pull et par l'app Python. Une fois le
> service démarré (`make ollama-up`) :
>
> | Env | Modèle (défaut) | Commande de pull |
> |-----|-----------------|------------------|
> | Local (léger) | `qwen2.5:3b` | `make ollama-pull` (ou `make ollama-pull MODEL=…`) |
> | Prod (gros)   | `qwen2.5:14b` (via Infisical) | `make prod-ollama-pull` (sur le serveur) |
>
> L'assistance IA côté app (endpoints `/ai/*`) est gatée par `AI_ENABLED` (`true` en local,
> `false` en prod tant qu'il n'y a pas d'auth/rate-limit).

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
`REACT_ENABLED`, `PYTHON_ENABLED`, `MYSQL_ENABLED`, `OLLAMA_ENABLED`, plus la config MySQL
(`MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, `MYSQL_PORT`) et la config
Ollama (`OLLAMA_PORT`, `OLLAMA_MODEL` = modèle tiré/appelé, `AI_ENABLED` = gate des endpoints `/ai/*`).

## Prérequis hôte

- **Docker** + Docker Compose (runtime de toutes les stacks).
- **Node ou Bun** : `make install` récupère **lefthook** via `npx`/`bunx` (aucun binaire global
  requis) et pose le hook git `pre-commit`.
- **Linters** installés par `make install` (aucun binaire système requis) :
  - eslint + prettier (deps JS), `ruff` (venv Python).
