#!/bin/sh
# Crée (ou met à jour) un compte Grafana en LECTURE SEULE (rôle Viewer) pour le jury / la démo.
# Lancé une fois par le service `grafana-init` des fichiers compose. Idempotent.
#   GRAFANA_URL, GF_ADMIN_USER, GF_ADMIN_PASSWORD : accès admin
#   VIEWER_USER, VIEWER_PASSWORD                    : compte à créer (vide = rien à faire)
set -u

if [ -z "${VIEWER_PASSWORD:-}" ]; then
  echo "grafana-init: GRAFANA_VIEWER_PASSWORD vide, aucun compte lecteur créé."
  exit 0
fi

i=0
until curl -fs "$GRAFANA_URL/api/health" >/dev/null; do
  i=$((i + 1))
  [ "$i" -ge 60 ] && echo "grafana-init: Grafana injoignable." && exit 1
  sleep 2
done

AUTH="$GF_ADMIN_USER:$GF_ADMIN_PASSWORD"
BODY=$(printf '{"name":"%s","login":"%s","password":"%s","email":"%s@demo.local"}' \
  "$VIEWER_USER" "$VIEWER_USER" "$VIEWER_PASSWORD" "$VIEWER_USER")

code=$(curl -s -o /tmp/out -w '%{http_code}' -u "$AUTH" -H 'Content-Type: application/json' \
  -X POST "$GRAFANA_URL/api/admin/users" -d "$BODY")

case "$code" in
  200)
    echo "grafana-init: compte lecteur '$VIEWER_USER' créé."
    ;;
  401)
    echo "grafana-init: identifiants admin refusés (mot de passe admin changé dans l'UI ?)."
    exit 0
    ;;
  *)
    # Déjà existant : on remet son mot de passe à la valeur configurée.
    id=$(curl -s -u "$AUTH" "$GRAFANA_URL/api/users/lookup?loginOrEmail=$VIEWER_USER" \
      | sed -n 's/.*"id":\([0-9]*\).*/\1/p' | head -n 1)
    if [ -n "$id" ]; then
      curl -s -o /dev/null -u "$AUTH" -H 'Content-Type: application/json' -X PUT \
        "$GRAFANA_URL/api/admin/users/$id/password" \
        -d "$(printf '{"password":"%s"}' "$VIEWER_PASSWORD")"
      echo "grafana-init: compte lecteur '$VIEWER_USER' déjà présent, mot de passe mis à jour."
    else
      echo "grafana-init: création impossible (HTTP $code) : $(cat /tmp/out)"
      exit 1
    fi
    ;;
esac
