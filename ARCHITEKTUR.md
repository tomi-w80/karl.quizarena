# Aufbau

```
Browser (public/) ── HTTP /api ──► backend/app.js ──► SQLite, Medien
        └────────── WebSocket /ws ──► core/hub.js ──► core/room.js (ein Objekt je Raum)
```

- `core/` – Spiellogik ohne Bezug zu Server oder Datenbank: Fragetypen und Wertung (`questions.js`), Modi und
  Raumeinstellungen (`settings.js`), Spielablauf (`room.js`), Raumverwaltung und Nachrichten (`hub.js`), Namensfilter
- `public/js/kern/` – Regeln der Puzzles, Textbereinigung und Geografie, die Server und Browser gemeinsam nutzen
- `backend/` – `app.js` (API, Konten, Administration), `node.js` (Server für den Eigenbetrieb), `schema.js` (Tabellen),
  `seed.js` (erzeugte Fragenbibliothek, nicht von Hand ändern)
- `content/` – Fragen als Text, Format in `content/FORMAT.md`; `npm run inhalte` erzeugt daraus `backend/seed.js`
- `public/` – Oberfläche als ES-Module ohne Bauschritt; `sw.js` und `js/install.js` machen daraus die App (PWA)
- `hosting/` – Variante für Cloudflare Workers (D1, R2, Durable Object), nur lokal erprobt
- `deploy/` – Docker Compose, nginx, Caddy, Update und Sicherung
- `test/` – Tests, siehe `TESTBERICHT.md`

## Regeln

- Lösungen stehen vor der Auflösung in keiner Nachricht an Clients. `test/game.test.mjs` prüft das.
- Zeit und Punkte bestimmt nur der Server.
- Dateinamen von Bildern und Klängen dürfen die Antwort nicht verraten.
- Kein `innerHTML`, keine Inline-Skripte oder -Stile (strenge Content-Security-Policy).
- Neues JavaScript-Modul: in `APP_FILES` in `public/sw.js` eintragen.
- Neuer Fragetyp: `core/questions.js`, Name und Symbol in `public/js/types.js`, Anzeige in `play.js`, Formular in `editor.js`.
- Neues Puzzle: Regeln in `public/js/kern/puzzles.js`, Spiel- und Lösungsansicht in `puzzles.js`, Formular in `puzzle-edit.js`.
- Spielwelten zeichnet `theme.js`: `paint` das Standbild, `overlay` die Bewegung.
