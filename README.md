# QuizArena – Version 6.1

**Spielen. Wissen. Gewinnen.** Kostenlose Online-Quizplattform für Familie, Schule und Feste: Raum erstellen, Code
teilen, gemeinsam spielen. Mitspieler öffnen nur die Website und geben Code und Namen ein, ohne Anmeldung und ohne
Installation. Wer mag, installiert QuizArena als App (PWA).

- **Betrieb auf dem eigenen Server, Updates, Sicherung:** [`deploy/README.md`](deploy/README.md)
- **Aufbau des Codes:** [`ARCHITEKTUR.md`](ARCHITEKTUR.md)
- **Was getestet wurde und was nicht:** [`TESTBERICHT.md`](TESTBERICHT.md)

## Was drin ist

- **Echter Online-Mehrspieler** über WebSockets: sechsstelliger Code, QR-Code und Einladungslink, Lobby, Teams,
  private und öffentliche Räume, Passwort, Zuschauer, automatische Wiederverbindung
- **Mitmachen per QR-Code:** direkt in der App scannen, mit der Kamera-App oder den Code eintippen
- **Fernseher:** `/tv` am Fernseher öffnen, der Admin verbindet ihn per QR-Code mit dem Handy und wählt dort alles aus, oder alles mit der Fernbedienung. Der Fernseher zeigt nur an, steuern kann nur der Admin
- **3D-Grafik:** 16 Spielwelten und 19 Spielmodus-Bilder, mit Blender aus Code gebaut (`blender/`), dazu ein drehbarer Pokal bei der Siegerehrung. Auf schwachen Geräten bleiben Standbilder
- **Eigenes Profil:** Name, 32 Köpfe (Huhn, Pinguin, Panda …) und 13 Hüte
- **Der Gastgeber rät mit**, auf Wunsch zeigt sein Gerät nur den Hauptbildschirm
- **Tierrennen:** Die Figuren laufen nach jeder Frage auf einer Rennbahn weiter, am Ende gibt es einen Zieleinlauf
- **Geräusche raten:** Jeder nimmt in der Lobby Geräusche mit dem Handy auf, die anderen raten
- **Wer bin ich?:** Jeder zeigt Fotos, die anderen tippen den Namen ein
- **Landkarten-Jagd:** Flaggen, 294 Landkreise, Flüsse, Meere, Städte und Länder auf der Karte antippen; ein Treffer in der Fläche bringt die volle Punktzahl
- **Melodien raten:** Lieder in fünf Gruppen, abgespielt auf einem Plattenspieler
- **Auflösung:** Haben alle geantwortet, erscheint sofort ein Diagramm mit der Anzahl je Antwort und danach die Punkteliste, die Schnellsten zuerst
- **Spielmodi:** Klassisch, Team, Einzelspieler, Weihnachten, König, Überleben, Turnier, Duell, Lernen, Zufall, Umfrage,
  Familie, Blitz, Experten, Tierrennen, Geräusche raten, Wer bin ich?, Landkarten-Jagd, Melodien raten
- **Fragetypen:** Multiple Choice, Richtig/Falsch, Mehrfachauswahl (bis zwölf Antworten), Schätzen mit Zahlenstrahl,
  Rechnen, Fehler finden, Texteingabe, Bild, Bild erkennen, Karte mit Entfernung, Audio, Video, Umfrage, Wortwolke, offene
  Frage, Skala, Folie, Entscheidung; jede wertbare Frage auch als Bonusfrage
- **Puzzles:** Buchstabenpuzzle, Buchstabieren, Satz bauen, Lückentext, Kreuzworträtsel, Bilderpuzzle, Memory, Gedächtnis,
  Zeitstrahl, Sortieren, Zahlen sortieren, Verbinden, Flaggenpuzzle
- **Quiz-Editor** mit automatischer Speicherung, Vorschau, Vorlagen, Import und Export (JSON, CSV)
- **Eigenes Quiz** direkt von der Startseite, Frage für Frage: Quizfrage, Richtig oder falsch, Schätzfrage, Tippfrage, Lied erraten (eigener Sound), Verschiebefrage und alle übrigen Arten; speichern, immer wieder spielen oder zu anderen Fragen mischen
- **11.025 Fragen** in 9 Kategorien: 8.275 geschriebene Wissensfragen, dazu Karten, Flaggen, Länderumrisse, Autokennzeichen, 92 Lieder zum Anhören und Puzzles; 25 fertige Quizze, die bei jedem Spiel neue Fragen ziehen
- 17 bewegte Spielwelten, Grafikstufen von Niedrig bis Ultra, reduzierte Bewegung, größere Schrift, stärkerer Kontrast
- eigene Musik und Klänge, Siegerehrung, Auszeichnungen, Statistik, Verlauf mit CSV-Export
- Freiwillige Konten und ein Administrationsbereich

Punkte und Antwortzeiten berechnet nur der Server. Lösungen verlassen ihn erst, wenn die Frage beendet ist.

## Lokal starten

```sh
docker compose -f deploy/docker-compose.lokal.yml up -d --build    # http://localhost:8091
```

oder ohne Docker mit Node.js ab 22.13:

```sh
npm install
npm start                                                          # http://localhost:3000
```

## Administration einrichten

Beim ersten Start steht im Protokoll ein **Einrichtungscode**. Konto anlegen, `/admin` öffnen, Code eingeben. Der Code
gilt genau einmal. **Vor dem öffentlichen Betrieb** dort die Betreiberangaben (Impressum) eintragen; bis dahin steht auf
der Seite ein Hinweis statt eines Impressums.

## Einstellungen (Umgebungsvariablen)

| Name | Standard | Bedeutung |
|---|---|---|
| `PORT` / `HOST` | 3000 (im Container 8088) / 0.0.0.0 | Adresse des Servers |
| `DATA_DIR` | `./data` (im Container `/data`) | Datenbank und Medien |
| `TRUST_PROXY` | 0 | `1` hinter nginx oder Caddy, `cloudflare` nur, wenn alles über Cloudflare kommt |
| `PUBLIC_URL` | leer | öffentliche Adresse, falls der Proxy `X-Forwarded-Proto` nicht setzt |
| `OPERATOR` | leer | Betreiberangaben, solange unter `/admin` nichts eingetragen ist |

## Tests

```sh
npm test               # Spiellogik, API, alle Modi, Wiederverbindung
npm run test:load      # Lasttest (10 Räume mit je 50 Spielern), z. B. node test/load.mjs 2 50 3
npm run test:browser   # Durchlauf im Browser (braucht Playwright mit Chromium)
npm run test:pwa       # Installierbarkeit und Start ohne Netz
npm run test:puzzles   # löst jeden neuen Fragetyp per Klick auf Handy und PC
npm run test:editor    # legt jeden neuen Fragetyp im Editor an
npm run test:grafik    # Grafikstufen, reduzierte Bewegung, Verwaltungsseiten
```

Mit `BASE=https://…` prüfen Lasttest, Browser- und PWA-Test eine laufende Installation.

## Bekannte Grenzen

- Zum Spielen ist immer eine Internetverbindung nötig. Offline startet die App nur mit einem Hinweis.
- Vergessene Passwörter setzt ein Administrator zurück, denn E-Mail-Adressen werden bewusst nicht erfragt.
- Die Fragenbibliothek ist öffentlich einsehbar, einschließlich der Lösungen.
- Alle Räume laufen in einem Serverprozess; mehrere parallele Container für dieselbe Datenbank sind nicht vorgesehen.
- Die Ländergrenzen der Karten stammen unverändert aus Natural Earth. Für die Umrisse wurden weit entfernte Gebiete weggelassen, Nordzypern zu Zypern, Somaliland zu Somalia und die Krim zur Ukraine gezählt.

## Lizenz

GNU General Public License v3.0 oder später, siehe [`LICENSE`](LICENSE). Fremde Bestandteile: [`THIRD-PARTY.md`](THIRD-PARTY.md).
