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
install: ## Installe les hooks git + deps lint portables (lefthook, JS, ruff)
	@command -v lefthook >/dev/null 2>&1 && lefthook install || echo "lefthook absent — cf. README (prérequis hôte)"
	@echo "Rappel : clang-format et le SDK .NET 8 sont des prérequis hôte (cf. README)."

.PHONY: lint
lint: ## Lint toutes les stacks (y compris dotnet format)
	@echo "lint : branché par chaque stack (unités 02→07)"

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
