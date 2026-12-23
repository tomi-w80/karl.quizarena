# Format der Fragendateien
Eine Frage pro Zeile, Dateiname = Kategorie. Felder mit `|` getrennt (darf im Text nicht vorkommen):

`Unterkategorie|Schwierigkeit 1-3|Frage|Antworten|Erklärung|Stand (optional, z. B. 2024)|Bild (optional)`

Antworten:
- Multiple Choice: `Richtig;;Falsch;;Falsch;;Falsch` – **die erste ist immer die richtige** (gemischt wird später)
- Richtig/Falsch: `W` oder `F` (Frage ist dann eine Aussage)
- Mehrfachauswahl: `+richtig;;+richtig;;-falsch;;-falsch`
- Schätzfrage: `~Wert;;Minimum;;Maximum;;Toleranz;;Einheit`
- Sortieren: `>erstes;;zweites;;drittes;;viertes` in richtiger Reihenfolge (Frage nennt die Richtung)
- Texteingabe: `=Hauptschreibweise;;Variante;;Variante`
- Bild: nur `flag:xx` mit ISO-Ländercode klein, z. B. `flag:pt`

Prüfen: `node content/parse.mjs content/*.txt`

Puzzles, Schätzfragen und Ortsfragen der drei Themenquizze stehen als Objekte in `content/puzzles.mjs`.
