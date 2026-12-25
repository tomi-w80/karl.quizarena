# Auftrag: viele neue Quizfragen für QuizArena

QuizArena ist ein deutsches Familienquiz (Kinder ab etwa 8 Jahren, Eltern, Großeltern). Du schreibst neue Fragen für eine Kategorie.
1. Lies `content/FORMAT.md` (Zeilenformat) und die vorhandene Datei `content/<kategorie>.txt` (Stil; nichts davon wiederholen).
2. Schreibe nach `content/mehr/<deine-datei>.txt`, in mehreren Portionen (höchstens etwa 150 Zeilen pro Schreibvorgang, anhängen).
3. Prüfe mit `node content/pruefe.mjs <deine-datei>` (ohne .txt) und behebe jede Meldung. Ist eine gemeldete DOPPELT-Frage wirklich eine andere, formuliere sie trotzdem um.

Regeln
- **Nur Fakten, bei denen du sicher bist.** Im Zweifel eine andere Frage. Genau eine Antwort darf richtig sein; falsche Antworten sind eindeutig falsch, plausibel und von derselben Art (Land zu Land, Jahr zu Jahr) und ähnlich lang.
- Keine zwei Fragen zum selben Fakt, auch nicht andersherum gefragt. Die Lösung steht nicht in der Frage. Viele verschiedene Themen und Fragearten statt immer desselben Satzmusters.
- Einfaches, richtiges Deutsch mit Umlauten und „deutschen Anführungszeichen“. Fragetext höchstens etwa 130 Zeichen, Antworten höchstens 45. Erklärung: ein kurzer Satz (höchstens etwa 110 Zeichen), der etwas Neues sagt und nicht nur die Lösung wiederholt.
- Etwa 40 % leicht (1), 45 % mittel (2), 15 % schwer (3). Leicht heißt: Ein Grundschulkind kann es wissen.
- Meist Multiple Choice mit vier Antworten; dazwischen etwa 12 % Richtig/Falsch (halb W, halb F), 4 % Mehrfachauswahl, 3 % Sortieren, 3 % Texteingabe mit Varianten, 3 % Schätzfragen.
- Zeitabhängiges (Rekorde, Einwohner, Ämter) nur mit Bezugsjahr im Feld „Stand“, am besten ganz vermeiden.
- Familientauglich: nichts Sexuelles, Brutales, Abwertendes; keine lebenden Privatpersonen. Keine Liedtexte oder Filmzitate, die über einen Titel oder wenige Wörter hinausgehen.
- Für passende Reihen (zum Beispiel Werk und Komponist) darfst du eine Tabelle schreiben und sie mit einem kleinen Skript im Scratchpad in Zeilen verwandeln. Höchstens die Hälfte der Datei darf so entstehen, jede Zeile braucht eine eigene Erklärung aus der Tabelle, und die falschen Antworten müssen passen und falsch sein.
- Ändere nur deine eigene Datei. Kein git, keine Unteragenten, nichts installieren.
Zum Schluss melde nur: Anzahl, Ergebnis der Prüfung und Fragen, bei denen du unsicher bist.
