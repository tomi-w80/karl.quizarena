# QuizArena auf dem eigenen Server (Docker)

Ziel: QuizArena läuft unter **https://quizarena.karl-warnecke.de** und aktualisiert sich selbst. Die Adresse ist ein
Vorschlag nach dem Muster der anderen Apps. Für eine andere Adresse nur die nginx-Datei und den DNS-Eintrag anpassen.

```
Änderung auf main ──► GitHub Actions: Tests + Image bauen ──► ghcr.io/tomi-w80/karl.quizarena:latest
Server: Watchtower prüft alle 5 Minuten ◄─────────────────────┘ und startet den Container neu

Internet ──► nginx (HTTPS) ──► 192.168.0.13:8091 ──► Container quizarena (8088) ──► Volume quizarena_data
```

Der Port 8091 liegt neben Lebenssimulator (8088), karl.website (8089) und Wichteljagd (8090).

## Einmalige Einrichtung

### 1. DNS
A-Record (und ggf. AAAA) `quizarena.karl-warnecke.de` → öffentliche IP-Adresse, die auf den nginx zeigt.

### 2. Image freigeben
Nach dem ersten Bau in GitHub unter *Packages → karl.quizarena → Package settings → Change visibility* auf **Public**
stellen, oder auf dem Server `docker login ghcr.io` ausführen und bei Watchtower die Zeile mit `config.json` einkommentieren.

### 3. Container starten

```sh
mkdir -p /root/docker/quizarena && cd /root/docker/quizarena
B=https://raw.githubusercontent.com/tomi-w80/karl.quizarena/main/deploy
curl -fsSL -o docker-compose.yml $B/docker-compose.yml
curl -fsSLO $B/update.sh && curl -fsSLO $B/backup.sh && chmod +x update.sh backup.sh
docker compose up -d
```

Prüfen: `docker ps --filter name=quizarena` zeigt „healthy“, `curl -s http://192.168.0.13:8091/healthz` meldet `"ok":true`.
Hat der Server die Adresse 192.168.0.13 nicht, `APP_BIND=…` in eine `.env` daneben schreiben.

### 4. nginx
[`nginx-quizarena.conf`](nginx-quizarena.conf) auf dem Rechner mit dem nginx ablegen:

```sh
certbot certonly --nginx -d quizarena.karl-warnecke.de
curl -fsSL -o /etc/nginx/sites-available/quizarena.karl-warnecke.de $B/nginx-quizarena.conf
ln -s /etc/nginx/sites-available/quizarena.karl-warnecke.de /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

(`$B` wie in Schritt 3.) **Anders als bei den bisherigen Apps** braucht QuizArena den Block `location = /ws` für die
Echtzeitverbindung und `client_max_body_size` für Uploads. Ohne den ersten lädt die Seite, aber niemand kann einem Raum
beitreten. HTTPS ist Pflicht, sonst lässt sich die App nicht installieren.

### 5. Administration und Impressum

```sh
docker logs quizarena 2>&1 | grep Einrichtungscode
```

Auf der Website ein Konto anlegen, `/admin` öffnen, den Code eingeben und die Betreiberangaben eintragen. Anders als die
anderen Apps speichert QuizArena Daten auf dem Server (Quizze, Spielergebnisse, freiwillige Konten). Die Seite
„Datenschutz und Impressum“ beschreibt das; bitte vor dem öffentlichen Start gegenlesen.

### Andere Varianten

- **Nginx Proxy Manager auf einem anderen Rechner:** Scheme `http`, Ziel `192.168.0.13`, Port `8091`,
  **„Websockets Support“ einschalten**, SSL anfordern, unter *Advanced* `client_max_body_size 64m;`.
- **Nginx Proxy Manager in Docker auf demselben Server:** `docker-compose.npm.yml` als `docker-compose.yml` verwenden,
  `PROXY_NETWORK=<Netzwerk von NPM>` in die `.env`, Ziel `quizarena`, Port `8088`, „Websockets Support“ an.
- **Caddy statt nginx:** zusätzlich `Caddyfile` holen, dann `docker compose --profile https up -d`. Caddy belegt 80 und 443.
  Eine andere Adresse steht als `DOMAIN=…` in der `.env`.

## Updates

Nichts zu tun: Eine Änderung auf `main` ist nach dem Bau innerhalb von 5 Minuten auf dem Server. Laufende Spiele werden
beim Neustart gesichert, die Geräte verbinden sich nach wenigen Sekunden von selbst neu. Datenbankänderungen bringt die
neue Version beim Start mit, das Volume bleibt.

Sofort aktualisieren, oder wenn sich die Compose-Datei geändert hat: `./update.sh`

Bestimmte Version festhalten: in der Compose-Datei statt `:latest` den Tag `:sha-<commit>` eintragen. Vor größeren
Updates eine Sicherung anlegen.

## Sicherung

```sh
./backup.sh                              # nach ./backups, die letzten 14 bleiben
./backup.sh --zurueck backups/DATEI      # einspielen, ersetzt den aktuellen Stand
```

Täglich um 4 Uhr per `crontab -e`:
`0 4 * * * /root/docker/quizarena/backup.sh >> /root/docker/quizarena/backup.log 2>&1`

`docker compose down` behält die Daten, `docker compose down -v` **löscht sie**.

## Wenn etwas nicht geht

| Anzeichen | Ursache |
|---|---|
| Seite lädt, aber Beitreten hängt | WebSocket-Weiterleitung fehlt (`location = /ws` bzw. „Websockets Support“) |
| „Anfrage von einer fremden Website abgelehnt“ | Der Proxy reicht `Host` nicht weiter |
| Zu viele Versuche bei allen gleichzeitig | `X-Forwarded-For` fehlt oder `TRUST_PROXY` steht auf 0 |
| Upload bricht ab | `client_max_body_size` zu klein |

Protokoll: `docker logs --tail 100 quizarena`
