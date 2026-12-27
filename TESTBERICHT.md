# Testbericht Version 6.1 (Stand 27.12.2026)

Alle Tests liefen auf **einem Rechner** in der Entwicklungsumgebung. Mehrere Spieler waren mehrere echte Verbindungen zum
echten Server, aber keine echten Handys und keine verschiedenen Internetanschlüsse.

## Durchgeführt und bestanden

| Bereich | Wie |
|---|---|
| Spiellogik, Punkte, Rangliste, Konten, Import und Export, Rechte, Wiederverbindung | `npm test`, 69 Tests |
| Lied erraten (Version 5.2): Sound hochgeladen, falsche Titel ergänzt, im Spiel geraten, Lösung vorher nicht sichtbar; Handy und PC | `test/lied-browser.mjs` |
| Eigenes Quiz (Version 5.1): Frage für Frage gebaut, Seite neu geladen, Titel gegeben, wiedergefunden, geändert, verschoben, gelöscht, gespielt, dazugemischt, privat gegenüber Fremden; Umriss auf der Karte, Land eintippen; Handy und PC | `test/eigene-browser.mjs`, `test/v5.test.mjs` |
| Version 5: Trefferflächen aller Karten, volle Punkte überall in Italien, keine Lösung vor dem Ende, vier Spiele ohne Wiederholung, „Noch einmal“ mit neuen Fragen | `test/v5.test.mjs` |
| Version 5: Landkarten-Jagd auf Handy und PC angetippt, Melodien raten mit Plattenspieler, Weltreise, Kartenfrage im Editor | `test/v5-browser.mjs` |
| Fernseher: Verbindung per Admin-Code, reine Anzeige ohne Steuerrechte, keine Lösung vor der Auflösung, fremder Zugriff, Raumwechsel, Neustart | `test/tv.test.mjs` |
| Fernseher im Browser: Admin-Handy, Pfeiltasten und OK, Anzeige bei 1920 × 1080 und 960 × 540, alle Fragearten passen auf den Bildschirm | `test/tv-browser.mjs`, `test/tv-passt.mjs` |
| Version 4: Diagramm und Punkteliste nach der Frage, Tierrennen bis zum Zieleinlauf, Geräusche raten mit nachgestelltem Mikrofon, Wer bin ich? mit Foto, Aufnahme im Editor, Mikrofon verweigert | `test/v4-browser.mjs` |
| Version 3: Gastgeber rät mit, QR-Code mit nachgestellter Kamera gescannt (schräg, verrauscht), fremder QR-Code, keine Kamera, Kopf und Hut, Rangliste | `test/v3-browser.mjs` |
| Jeder neue Fragetyp: richtig, teilweise und falsch gelöst, keine Lösung vor der Auflösung, keine doppelte Antwort, letzter Stand zählt bei Zeitablauf | `test/puzzles.test.mjs` |
| Schätzformel mit den Beispielen aus dem Pflichtenheft (1480 ergibt 1.960 Punkte und so weiter) | `test/puzzles.test.mjs` |
| Jeder neue Fragetyp per Klick gelöst, nachgestelltes iPhone als Spieler und PC als Hauptbildschirm | `test/puzzles-browser.mjs` |
| Jeder neue Fragetyp im Editor angelegt, gespeichert und neu geladen, Bilderpuzzle mit Bild-Upload | `test/editor-browser.mjs` |
| Update von Version 4 (früher auch von Version 1, 2 und 3): Konto, Quiz, Spielverlauf und ein laufendes Spiel mit Punktestand bleiben | `test/upgrade.mjs` |
| Grafikstufen, Schalter, reduzierte Bewegung, Einstellungen, Profil, Administration, schmales Handy mit großer Schrift | `test/grafik.mjs` |
| 3D-Grafik: Kulissen je Format, Bilder der Spielmodi, Pokal und Krone drehbar, Rückfall ohne Bilder und ohne schnelle Grafik, Freigabe des Grafikspeichers | `test/grafik3d.mjs` |
| Ganzer Durchlauf auf PC, Handy und Tablet, alle Spielwelten, Weihnachts-, Königs- und Teammodus | `test/e2e.mjs`, `test/looks.mjs` |
| Last: 10 Räume mit je 50 Spielern | 2.000 Antworten, alle verbunden, keine falsch gewertet, Lösung nach höchstens 78 ms |
| PWA: installierbar, Start ohne Netz mit Hinweis | `test/pwa.mjs` |
| Variante für Cloudflare Workers | nur der Bau, kein Spieltest seit Version 1 (Bau zuletzt mit Version 2) |

Nur mit Version 1.0 geprüft: Docker hinter nginx mit HTTPS, Container-Austausch im Spiel, Sicherung und Rücksicherung.

## Noch offen

- [ ] QuizArena auf einem echten Fernseher (Samsung, LG, Fire TV, Google TV): Bild, Fernbedienung und Ton; hier lief es nur in Chromium mit Fernsehgröße und nachgestellten Tasten
- [ ] 3D-Pokal auf echten Handys und Fernsehern; hier lief er nur mit nachgestellter Grafikkarte
- [ ] Ältere Fernseher: Dort soll eine verständliche Meldung erscheinen, geprüft ist sie nur nachgestellt
- [ ] Die Lieder nach Gehör prüfen; verglichen wurden nur die Noten von 28 älteren und 6 der 40 neuen Lieder mit einer Notensammlung
- [ ] Die neuen Wissensfragen einzeln nachschlagen; gegengelesen sind sie, online nachgeschlagen nur einzelne
- [ ] Aufnahme mit echtem Handymikrofon, vor allem auf dem iPhone, und Abspielen auf anderen Geräten
- [ ] Version 5 auf dem Server unter der öffentlichen Adresse
- [ ] QR-Code scannen in der App mit echter Handykamera, vor allem auf dem iPhone; der eingebaute Leser von Chrome auf Android lief hier nicht, nur jsQR
- [ ] Sitz der Hüte auf iPhone und Samsung, deren Tierköpfe anders gezeichnet sind
- [ ] Flüssigkeit der Spielwelten auf leistungsschwachen Smartphones
- [ ] Spiel mit echten Geräten in **verschiedenen Netzen** (WLAN und Mobilfunk), QR-Code mit echter Kamera
- [ ] Safari auf iPhone und iPad, Firefox, Samsung Internet
- [ ] Installation als App auf echtem Android und iPhone
- [ ] Musik und Klänge nach Gehör beurteilen
- [ ] Lasttest über das Internet auf dem Zielserver
- [ ] Watchtower, Caddy und die Variante für Nginx Proxy Manager im echten Betrieb
- [ ] Variante für Cloudflare Workers (`hosting/`) im echten Betrieb; Last- und Browsertest liefen lokal nur mit Version 1

## Fragenbibliothek

Alle Fragen wurden verfasst und in einem zweiten Durchgang gegengelesen, bis auf 8 später ausgetauschte. Dabei fiel keine
falsch markierte Lösung auf. Die 100 Fragen aus Version 3 wurden verfasst, aber nicht einzeln online nachgeschlagen. Nur ausgewählte Fakten wurden online nachgeschlagen, eine redaktionelle Prüfung durch
Menschen fehlt. Für die drei Themenquizze der Version 2 wurden Einwohnerzahl Deutschlands, Länge des Rheins, Fläche Frankreichs und
das Gründungsjahr Augsburgs nachgeschlagen, die übrigen Angaben nicht. 
Für Version 5 kamen gut 7.300 Wissensfragen dazu. Ein zweiter Durchgang hat alle gegengelesen, etwa 110 korrigiert und etwa 36 gestrichen; online nachgeschlagen wurden nur
einzelne Fakten. Alle 294 Autokennzeichen wurden geprüft. Sportfragen gibt es nicht mehr. Fehler lassen sich unter `/admin` korrigieren.
