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

## Quickstart

```bash
make install   # hooks git + deps lint portables
make up         # démarre toutes les stacks
make help       # liste toutes les cibles
```

Autres cibles : `make down`, `make build`, `make lint`, `make <stack>-up`.

## Prérequis hôte

- **Docker** + Docker Compose (runtime de toutes les stacks).
- **Node ou Bun** : `make install` récupère **lefthook** via `npx`/`bunx` (aucun binaire global
  requis) et pose le hook git `pre-commit`.
- **Linters** (lint sur l'hôte, pas dans Docker, pour la vitesse du pré-commit) :
  - eslint + prettier (deps JS des apps), `ruff` (Python) → à avoir sur l'hôte.
  - `clang-format` (C/C++) et le **SDK .NET 8** (`dotnet format`) → **à installer soi-même** (non
    portables via Make).

> `dotnet format` n'est **pas** déclenché au commit (trop lent) — il tourne via `make lint`.
