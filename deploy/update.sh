#!/usr/bin/env bash
# QuizArena sofort aktualisieren.
# (Neue Versionen spielt Watchtower ohnehin alle 5 Minuten automatisch ein.)
#  - holt die aktuelle docker-compose.yml aus dem Repository (die .env bleibt unverändert)
#  - lädt die neuesten Images und startet geänderte Container neu
#  - prüft, ob die App antwortet
set -euo pipefail
cd "$(dirname "$(readlink -f "$0")")"

set -a
[ -f .env ] && . ./.env
set +a

# Quelle der Compose-Datei; für die Nginx-Proxy-Manager-Variante in der .env setzen:
# COMPOSE_URL=https://raw.githubusercontent.com/tomi-w80/karl.quizarena/main/deploy/docker-compose.npm.yml
REPO_URL="${COMPOSE_URL:-https://raw.githubusercontent.com/tomi-w80/karl.quizarena/main/deploy/docker-compose.yml}"
HEALTH_URL="http://${APP_BIND:-192.168.0.13}:${APP_PORT:-8091}/healthz"

echo "▶ Compose-Datei prüfen …"
if curl -fsSL -o docker-compose.yml.neu "$REPO_URL"; then
  if cmp -s docker-compose.yml docker-compose.yml.neu; then
    rm docker-compose.yml.neu
    echo "  unverändert"
  else
    cp docker-compose.yml docker-compose.yml.bak
    mv docker-compose.yml.neu docker-compose.yml
    if ! docker compose config -q; then
      mv docker-compose.yml.bak docker-compose.yml
      echo "✖ Neue Compose-Datei ist fehlerhaft – alte Version wiederhergestellt." >&2
      exit 1
    fi
    echo "  aktualisiert (vorherige Version: docker-compose.yml.bak)"
  fi
else
  rm -f docker-compose.yml.neu
  echo "  GitHub nicht erreichbar – bestehende Compose-Datei wird verwendet"
fi

echo "▶ Neueste Images laden …"
docker compose pull quizarena watchtower

echo "▶ Container starten …"
docker compose up -d --remove-orphans quizarena watchtower

echo "▶ App prüfen ($HEALTH_URL) …"
for i in $(seq 1 15); do
  if curl -fsS -o /dev/null "$HEALTH_URL" 2>/dev/null; then
    echo "✔ QuizArena läuft."
    docker compose ps
    exit 0
  fi
  sleep 2
done
echo "✖ Die App antwortet nicht. Log:" >&2
docker compose logs --tail 30 quizarena >&2
exit 1
