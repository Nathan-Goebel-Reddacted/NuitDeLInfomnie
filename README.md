# Nuit de l'info — Starter Kit polyglotte

Base monorepo neutre et **prête à l'emploi** pour démarrer vite un projet sans connaître encore sa
stack. Pas de DDD : on copie, on remplit. Runtime **100% Docker Compose**, orchestration **Make**,
lint en **pré-commit** via Lefthook.

## Stacks fournies

| Stack  | Dossier       | Démarrage        | Port  |
|--------|---------------|------------------|-------|
| React  | `apps/react`  | `make react-up`  | 5173  |
| Bun    | `apps/bun`    | `make bun-up`    | 3000  |
| Python | `apps/python` | `make python-up` | 8000  |
| C/C++  | `apps/cpp`    | `make cpp-up`    | — (run-and-exit) |
| C#     | `apps/csharp` | `make csharp-up` | — (run-and-exit) |
| MySQL  | (service)     | `make mysql-up`  | 3306  |

> **MySQL** est un service optionnel (profil `mysql`), pas une app : données persistées dans le
> volume `mysql-data`, config via les variables `MYSQL_*` du `.env`. Aucune stack n'en dépend par
> défaut — ajouter un `depends_on` dans le service qui l'utilise (cf. `docker-compose.yml`).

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
| `make bun-up`    | Bun (serveur HTTP) | http://localhost:3000 |
| `make python-up` | Python (FastAPI)   | http://localhost:8000 |
| `make cpp-up`    | C/C++ (CMake)      | run-and-exit (stdout) |
| `make csharp-up` | C# / .NET 8        | run-and-exit (stdout) |
| `make mysql-up`  | MySQL 8.4          | localhost:3306 |

> C/C++ : `make cpp-build` compile sans exécuter.

### Qualité

| Commande | Effet |
|----------|-------|
| `make lint` | Lint **toutes** les stacks sur l'hôte (eslint + prettier, ruff, clang-format, `dotnet format`) |
| `make test` | Lance les tests de chaque stack (squelette — à brancher par stack) |

> Le hook `pre-commit` (Lefthook) relance déjà eslint/prettier/ruff/clang-format sur les fichiers
> *staged*. `dotnet format` n'est **pas** déclenché au commit (trop lent) — uniquement via `make lint`.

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
| `make install-bun`    | `bun install` dans `apps/bun` |
| `make install-python` | venv + `requirements.txt` + `ruff` dans `apps/python` |
| `make install-cpp`    | venv + `clang-format` (pip) pour `apps/cpp` |
| `make install-csharp` | `dotnet restore` dans `apps/csharp` |

### Activation des stacks (`.env`)

Chaque `*_ENABLED=true/false` active/désactive le profil Compose correspondant pour `make up`,
`build`, `logs`, `ps`, `deploy`, `prod-up`. `.env` absent → **tout activé**. Variables :
`REACT_ENABLED`, `BUN_ENABLED`, `PYTHON_ENABLED`, `CPP_ENABLED`, `CSHARP_ENABLED`, `MYSQL_ENABLED`,
plus la config MySQL (`MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`,
`MYSQL_PORT`).

## Prérequis hôte

- **Docker** + Docker Compose (runtime de toutes les stacks).
- **Node ou Bun** : `make install` récupère **lefthook** via `npx`/`bunx` (aucun binaire global
  requis) et pose le hook git `pre-commit`.
- **Linters** installés par `make install` (aucun binaire système requis) :
  - eslint + prettier (deps JS), `ruff` (venv Python), `clang-format` (venv pip, C/C++).
- **SDK .NET 8** (`dotnet` / `dotnet format`) → **seul prérequis à installer soi-même** (trop gros,
  non portable via pip/npm).

> `dotnet format` n'est **pas** déclenché au commit (trop lent) — il tourne via `make lint`.
