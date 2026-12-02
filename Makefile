# Nuit de l'info — starter kit polyglotte
# Orchestration Docker Compose + outillage. `make help` pour la liste des cibles.

COMPOSE := docker compose

.DEFAULT_GOAL := help

# --- Orchestration globale ---------------------------------------------------

.PHONY: up
up: ## Démarre toutes les stacks (docker compose up)
	$(COMPOSE) up

.PHONY: down
down: ## Arrête et nettoie toutes les stacks
	$(COMPOSE) down

.PHONY: build
build: ## Build les images de toutes les stacks
	$(COMPOSE) build

.PHONY: install
install: ## Installe les hooks git (lefthook) + rappel deps lint
	@if command -v lefthook >/dev/null 2>&1; then \
		lefthook install; \
	elif command -v npx >/dev/null 2>&1; then \
		npx --yes lefthook install; \
	elif command -v bunx >/dev/null 2>&1; then \
		bunx lefthook install; \
	else \
		echo "lefthook introuvable et ni npx ni bunx dispo — cf. README (prérequis hôte)"; \
	fi
	@echo "Rappel : linters (eslint/prettier, ruff, clang-format, SDK .NET 8) = prérequis hôte (cf. README)."

.PHONY: lint
lint: ## Lint toutes les stacks (sur l'hôte, y compris dotnet format)
	@echo "→ JS/TS (react, bun)"
	@cd apps/react && npx --no-install eslint . && npx --no-install prettier --check .
	@cd apps/bun && npx --no-install eslint . && npx --no-install prettier --check .
	@echo "→ Python (ruff)"
	@cd apps/python && ruff check . && ruff format --check .
	@echo "→ C/C++ (clang-format)"
	@clang-format --dry-run --Werror apps/cpp/src/*.cpp apps/cpp/src/*.c
	@echo "→ C# (dotnet format)"
	@cd apps/csharp && dotnet format --verify-no-changes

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

# --- Aide --------------------------------------------------------------------

.PHONY: help
help: ## Affiche cette aide
	@grep -hE '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'
