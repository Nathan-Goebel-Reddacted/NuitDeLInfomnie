# Nuit de l'info — starter kit polyglotte
# Orchestration Docker Compose + outillage. `make help` pour la liste des cibles.

COMPOSE := docker compose

.DEFAULT_GOAL := help

# --- Activation par stack (.env) ---------------------------------------------
# Chaque bool *_ENABLED=true active le profil Compose de la stack. .env absent →
# tout activé par défaut. Copier .env.example en .env pour personnaliser.
-include .env
REACT_ENABLED  ?= true
BUN_ENABLED    ?= true
PYTHON_ENABLED ?= true
CPP_ENABLED    ?= true
CSHARP_ENABLED ?= true
MYSQL_ENABLED  ?= true

PROFILE_FLAGS := \
	$(if $(filter true,$(REACT_ENABLED)),--profile react) \
	$(if $(filter true,$(BUN_ENABLED)),--profile bun) \
	$(if $(filter true,$(PYTHON_ENABLED)),--profile python) \
	$(if $(filter true,$(CPP_ENABLED)),--profile cpp) \
	$(if $(filter true,$(CSHARP_ENABLED)),--profile csharp) \
	$(if $(filter true,$(MYSQL_ENABLED)),--profile mysql)

PROD := $(COMPOSE) -f docker-compose.prod.yml $(PROFILE_FLAGS)

# --- Orchestration globale ---------------------------------------------------

.PHONY: up
up: ## Démarre les stacks activées dans .env (docker compose up)
	$(COMPOSE) $(PROFILE_FLAGS) up

.PHONY: down
down: ## Arrête et nettoie toutes les stacks
	$(COMPOSE) down

.PHONY: logs
logs: ## Suit les logs des stacks activées (Ctrl-C pour quitter)
	$(COMPOSE) $(PROFILE_FLAGS) logs -f

.PHONY: ps
ps: ## Liste les conteneurs des stacks activées
	$(COMPOSE) $(PROFILE_FLAGS) ps

.PHONY: clean
clean: ## Arrête tout + supprime volumes, conteneurs orphelins et images du projet
	$(COMPOSE) down --volumes --remove-orphans --rmi local

.PHONY: build
build: ## Build les images (dev) des stacks activées dans .env
	$(COMPOSE) $(PROFILE_FLAGS) build

.PHONY: deploy
deploy: ## Build les images prod des stacks activées (stages `prod`)
	$(PROD) build

.PHONY: prod-up
prod-up: ## Démarre les images prod des stacks activées (sans hot reload ; react :5173→80)
	$(PROD) up

.PHONY: prod-upd
prod-upd: ## Build + démarre les images prod en détaché (utilisé par le CI/CD)
	$(PROD) up -d --build

.PHONY: install
install: install-hooks install-react install-bun install-python install-cpp install-csharp ## Pose les hooks git + installe les deps (hôte) de chaque stack
	@echo "✔ install terminé. Rappel : le SDK .NET 8 reste un prérequis hôte (cf. README)."

.PHONY: install-hooks
install-hooks:
	@echo "→ hooks git (lefthook)"
	@if command -v lefthook >/dev/null 2>&1; then lefthook install; \
	elif command -v npx >/dev/null 2>&1; then npx --yes lefthook install; \
	elif command -v bunx >/dev/null 2>&1; then bunx lefthook install; \
	else echo "  lefthook introuvable (ni npx ni bunx) — cf. README"; fi

.PHONY: install-react
install-react:
	@echo "→ deps react (bun install)"
	@if command -v bun >/dev/null 2>&1; then cd apps/react && bun install; \
	elif command -v npm >/dev/null 2>&1; then cd apps/react && npm install; \
	else echo "  ni bun ni npm — skip (cf. README)"; fi

.PHONY: install-bun
install-bun:
	@echo "→ deps bun (bun install)"
	@if command -v bun >/dev/null 2>&1; then cd apps/bun && bun install; \
	else echo "  bun absent — skip (cf. README)"; fi

.PHONY: install-python
install-python:
	@echo "→ deps python (venv + requirements)"
	@if command -v python3 >/dev/null 2>&1; then \
		cd apps/python && python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt ruff; \
	else echo "  python3 absent — skip (cf. README)"; fi

.PHONY: install-cpp
install-cpp:
	@echo "→ outillage cpp (clang-format via venv pip)"
	@if command -v python3 >/dev/null 2>&1; then \
		python3 -m venv apps/cpp/.venv && apps/cpp/.venv/bin/pip install -q clang-format; \
	else echo "  python3 absent — clang-format non installé (cf. README)"; fi

.PHONY: install-csharp
install-csharp:
	@echo "→ deps csharp (dotnet restore)"
	@if command -v dotnet >/dev/null 2>&1; then cd apps/csharp && dotnet restore; \
	else echo "  dotnet absent — skip (prérequis hôte, cf. README)"; fi

.PHONY: lint
lint: ## Lint toutes les stacks (sur l'hôte, y compris dotnet format)
	@echo "→ JS/TS (react, bun)"
	@cd apps/react && npx --no-install eslint . && npx --no-install prettier --check .
	@cd apps/bun && npx --no-install eslint . && npx --no-install prettier --check .
	@echo "→ Python (ruff, via venv)"
	@cd apps/python && .venv/bin/ruff check . && .venv/bin/ruff format --check .
	@echo "→ C/C++ (clang-format, via venv)"
	@apps/cpp/.venv/bin/clang-format --dry-run --Werror apps/cpp/src/*.cpp apps/cpp/src/*.c
	@echo "→ C# (dotnet format)"
	@cd apps/csharp && dotnet format --verify-no-changes

.PHONY: test
test: ## Lance les tests de chaque stack (squelette — à brancher par stack)
	@echo "→ aucun test défini pour l'instant."
	@echo "  À brancher par stack : react→vitest, bun→'bun test', python→pytest, cpp→ctest, csharp→'dotnet test'."

# --- Démarrage par stack -----------------------------------------------------

.PHONY: react-up
react-up: ## Démarre uniquement la stack React (http://localhost:5173)
	$(COMPOSE) up react

.PHONY: bun-up
bun-up: ## Démarre uniquement la stack Bun (http://localhost:3000)
	$(COMPOSE) up bun

.PHONY: python-up
python-up: ## Démarre uniquement la stack Python (http://localhost:8000)
	$(COMPOSE) up python

.PHONY: cpp-build
cpp-build: ## Compile la stack C/C++ (CMake, via l'image Docker)
	$(COMPOSE) build cpp

.PHONY: cpp-up
cpp-up: ## Compile et exécute la stack C/C++ (run-and-exit)
	$(COMPOSE) up cpp

.PHONY: csharp-up
csharp-up: ## Exécute la stack C# / .NET 8 (run-and-exit)
	$(COMPOSE) up csharp

.PHONY: mysql-up
mysql-up: ## Démarre uniquement MySQL (localhost:3306)
	$(COMPOSE) up mysql

# --- Aide --------------------------------------------------------------------

.PHONY: help
help: ## Affiche cette aide
	@grep -hE '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'
