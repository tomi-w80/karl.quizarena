# Auftrag: Fragen gegenlesen

Du liest eine Fragendatei von QuizArena (deutsches Familienquiz) kritisch gegen. Jemand anderes hat sie aus dem Gedächtnis geschrieben. Format: `content/FORMAT.md` (erste Antwort ist die richtige).
Lies **jede Zeile** (in Portionen von etwa 150) und prüfe:
- Stimmt die Lösung wirklich? Ist sie die einzige richtige, oder wäre eine der „falschen“ Antworten auch richtig? Stimmen W/F, Reihenfolgen, Zahlen und die Erklärung?
- Ist die Frage eindeutig, verständlich, familientauglich, in richtigem Deutsch? Verrät sie die Lösung? Passt die Schwierigkeit grob?
- Kommt derselbe Fakt in der Datei mehrfach vor? Dann eine davon streichen.
Bei Zweifeln schlage nach (WebSearch, über ToolSearch laden, Modus standard, ohne Angaben zu Personen oder Projekt); höchstens etwa 25 Suchen, für die wackligsten Fakten.
Korrigiere Fehler direkt in der Datei (kleine, gezielte Änderungen per Skript). Was sich nicht sicher klären lässt: Zeile löschen. Ändere nichts aus reinem Geschmack und nur diese Datei. Kein git, keine Unteragenten.
Danach `node content/pruefe.mjs <datei ohne .txt>` ohne Meldungen. Melde nur: gelesene Zeilen, Zahl der Korrekturen und Löschungen, die wichtigsten Beispiele.
