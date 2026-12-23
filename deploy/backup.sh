#!/usr/bin/env bash
# Sichert Datenbank und Medien von QuizArena im laufenden Betrieb.
#   ./backup.sh [Zielordner]                 Sicherung anlegen (Standard: ./backups, die letzten 14 bleiben)
#   ./backup.sh --zurueck DATEI.tar.gz       Sicherung einspielen (ersetzt den aktuellen Stand!)
set -euo pipefail
C="${CONTAINER:-quizarena}"
if [ "${1:-}" = "--zurueck" ]; then
  F="$(readlink -f "${2:?Datei fehlt}")"; tar -tzf "$F" sicherung/quizarena.db >/dev/null
  read -r -p "Aktuellen Stand durch $(basename "$F") ersetzen? (ja/nein) " a; [ "$a" = ja ] || exit 1
  IMG="$(docker inspect -f '{{.Config.Image}}' "$C")"
  docker stop "$C" >/dev/null
  docker run --rm -i --volumes-from "$C" --entrypoint sh "$IMG" -c 'rm -rf /data/* && tar -xzf - -C /data && mv /data/sicherung/quizarena.db /data/ && rmdir /data/sicherung' < "$F"
  docker start "$C" >/dev/null; echo "✔ Eingespielt."; exit 0
fi
D="${1:-$(dirname "$(readlink -f "$0")")/backups}"; mkdir -p "$D"; F="$D/quizarena-$(date +%Y-%m-%d_%H%M%S).tar.gz"
docker exec "$C" node --no-warnings -e '
  const fs=require("fs"),{DatabaseSync}=require("node:sqlite");fs.rmSync("/data/sicherung",{recursive:true,force:true});fs.mkdirSync("/data/sicherung");
  new DatabaseSync("/data/quizarena.db").exec("VACUUM INTO \x27/data/sicherung/quizarena.db\x27");
  const n=new DatabaseSync("/data/sicherung/quizarena.db").prepare("SELECT COUNT(*) n FROM library").get().n;if(!n)throw new Error("Sicherung ist leer");console.log(`Geprüft: ${n} Fragen in der Bibliothek`)'
docker exec "$C" tar -czf - -C /data sicherung media > "$F.teil"
docker exec "$C" rm -rf /data/sicherung
mv "$F.teil" "$F"; echo "✔ $F ($(du -h "$F" | cut -f1))"
ls -1t "$D"/quizarena-*.tar.gz | tail -n +15 | xargs -r rm --
