# Testbericht Version 1.0 (Stand 23.12.2026)

Alle Tests liefen auf **einem Rechner** in der Entwicklungsumgebung. Mehrere Spieler waren mehrere echte Verbindungen zum
echten Server, aber keine echten Handys und keine verschiedenen Internetanschlüsse.

## Durchgeführt und bestanden

| Bereich | Wie |
|---|---|
| Spiellogik, Punkte, Rangliste, Gleichstand | `npm test`, 29 Tests |
| Alle Fragetypen und Spielmodi, Turnier, Teams, Überleben | `npm test` |
| Keine Lösung vor der Auflösung, doppelte und manipulierte Antworten, fremder Gastgeberzugriff | `npm test` |
| Räume getrennt, Passwort, Sperren, Entfernen, Umbenennen, Pause, automatischer Ablauf | `npm test` |
| Verbindungsabbruch von Spieler und Gastgeber, Neustart des Servers im Spiel | `npm test` |
| Konten, private Quizze, Import und Export, Uploads, Ratenbegrenzung, Administration | `npm test` |
| Last: 10 Räume mit je 50 Spielern, 2.000 Antworten | alle verbunden, keine falsch gewertet, Auflösung nach höchstens 90 ms |
| Browserdurchlauf in Chromium: PC, nachgestelltes iPhone und Tablet, TV-Größe | `test/e2e.mjs`, `test/looks.mjs` |
| PWA: installierbar, Start ohne Netz mit Hinweis | `test/pwa.mjs` |
| Docker: Image für amd64 gebaut, Compose-Dateien geprüft, Container gesund | von Hand |
| Docker hinter nginx mit HTTPS, 2 Räume mit je 50 Spielern | `deploy/nginx-quizarena.conf` mit Testzertifikat und ohne IPv6 |
| Container-Austausch mitten im Spiel: Punkte, Frage und Spieler bleiben | von Hand |
| Sicherung und Rücksicherung mit eigenem Quiz und Medium | `deploy/backup.sh` |

## Noch offen

- [ ] Installation auf dem Server unter der öffentlichen Adresse, danach `BASE=https://… npm run test:browser`
- [ ] Spiel mit echten Geräten in **verschiedenen Netzen** (WLAN und Mobilfunk), QR-Code mit echter Kamera
- [ ] Safari auf iPhone und iPad, Firefox, Samsung Internet
- [ ] Installation als App auf echtem Android und iPhone
- [ ] Musik und Klänge nach Gehör beurteilen
- [ ] Lasttest über das Internet auf dem Zielserver
- [ ] Watchtower, Caddy und die Variante für Nginx Proxy Manager im echten Betrieb
- [ ] Variante für Cloudflare Workers (`hosting/`) im echten Betrieb; lokal liefen Last- und Browsertest

## Fragenbibliothek

Alle Fragen wurden verfasst und in einem zweiten Durchgang gegengelesen, bis auf 8 später ausgetauschte. Dabei fiel keine
falsch markierte Lösung auf. Nur ausgewählte Fakten wurden online nachgeschlagen, eine redaktionelle Prüfung durch
Menschen fehlt. Fehler lassen sich unter `/admin` korrigieren.
