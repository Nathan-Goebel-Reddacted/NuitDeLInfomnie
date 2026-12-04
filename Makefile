COMPOSE := docker compose

.DEFAULT_GOAL := help

-include .env
REACT_ENABLED  ?= true
PYTHON_ENABLED ?= true
MYSQL_ENABLED  ?= true
OLLAMA_ENABLED ?= true
LOGS_ENABLED   ?= true

PROFILE_FLAGS := \
	$(if $(filter true,$(REACT_ENABLED)),--profile react) \
	$(if $(filter true,$(PYTHON_ENABLED)),--profile python) \
	$(if $(filter true,$(MYSQL_ENABLED)),--profile mysql) \
	$(if $(filter true,$(OLLAMA_ENABLED)),--profile ollama) \
	$(if $(filter true,$(LOGS_ENABLED)),--profile logs)

PROD := $(COMPOSE) -f docker-compose.prod.yml $(PROFILE_FLAGS)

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
	$(PROD) up -d --build --remove-orphans

.PHONY: install
install: install-hooks install-react install-python ## Pose les hooks git + installe les deps (hôte) de chaque stack
	@echo "✔ install terminé."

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

.PHONY: install-python
install-python:
	@echo "→ deps python (venv + requirements)"
	@if command -v python3 >/dev/null 2>&1; then \
		cd apps/python && python3 -m venv .venv && .venv/bin/pip install -q -r requirements.txt ruff; \
	else echo "  python3 absent — skip (cf. README)"; fi

.PHONY: lint
lint: ## Lint toutes les stacks (sur l'hôte)
	@echo "→ JS/TS (react)"
	@cd apps/react && npx --no-install eslint . && npx --no-install prettier --check .
	@echo "→ Python (ruff, via venv)"
	@cd apps/python && .venv/bin/ruff check . && .venv/bin/ruff format --check .

.PHONY: test
test: ## Lance les tests de chaque stack (squelette — à brancher par stack)
	@echo "→ aucun test défini pour l'instant."
	@echo "  À brancher par stack : react→vitest, python→pytest."

.PHONY: react-up
react-up: ## Démarre uniquement la stack React (http://localhost:5173)
	$(COMPOSE) up react

.PHONY: python-up
python-up: ## Démarre uniquement la stack Python (http://localhost:8000)
	$(COMPOSE) up python

.PHONY: mysql-up
mysql-up: ## Démarre uniquement MySQL (localhost:3306)
	$(COMPOSE) up mysql

.PHONY: ollama-up
ollama-up: ## Démarre uniquement Ollama (API http://localhost:11434)
	$(COMPOSE) up ollama

.PHONY: ollama-pull
MODEL ?= $(OLLAMA_MODEL)
ollama-pull: ## Tire le modèle OLLAMA_MODEL du .env dans Ollama (override: make ollama-pull MODEL=…)
	$(COMPOSE) exec ollama ollama pull $(MODEL)

.PHONY: prod-ollama-pull
prod-ollama-pull: ## Tire OLLAMA_MODEL dans la stack prod (à lancer sur le serveur)
	$(PROD) exec ollama ollama pull $(MODEL)

.PHONY: admin
admin: ## Donne les droits admin à un compte (make admin EMAIL=… ; RETIRER=1 pour les retirer)
	$(COMPOSE) exec python python manage_admin.py $(EMAIL) $(if $(RETIRER),--retirer)

.PHONY: prod-admin
prod-admin: ## Pareil que admin, sur la stack prod (à lancer sur le serveur)
	$(PROD) exec python python manage_admin.py $(EMAIL) $(if $(RETIRER),--retirer)

.PHONY: grafana-up
grafana-up: ## Démarre la stack de logs Loki + Alloy + Grafana (http://localhost:3001)
	$(COMPOSE) up loki alloy grafana

.PHONY: help
help: ## Affiche cette aide
	@grep -hE '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'
