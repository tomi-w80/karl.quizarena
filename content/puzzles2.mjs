// Zusätzliche Puzzles und Schätzfragen für die Bibliothek, aus denen fertige Quizze bei jedem Spiel neu ziehen
import { laender } from './laender.mjs';
const z = s => s.trim().split('\n').map(l => l.split('|')), pr = l => l.map(([a, b]) => ({ a: { text: a }, b: { text: b } }));
const P = (category, difficulty, q) => ({ category, sub: 'Puzzles', difficulty, ...q });
// Wort|Kategorie|Frage|Hinweis
const wort = z(`
Adventskranz|weihnachten|Woran zündet man jeden Sonntag vor Weihnachten eine Kerze mehr an?|Er ist rund und grün.
Schneemann|weihnachten|Wer hat eine Nase aus einer Karotte?|Bei Tauwetter geht es ihm schlecht.
Lebkuchen|weihnachten|Welches Gebäck kommt oft aus Nürnberg?|Es duftet nach Zimt und Nelken.
Rentier|weihnachten|Welches Tier zieht den Schlitten des Weihnachtsmanns?|Eines davon heißt Rudolf.
Elefant|tiere|Welches Landtier ist das schwerste?|Es hat einen Rüssel.
Schildkröte|tiere|Welches Tier trägt sein Haus aus Knochen und Horn mit sich?|Manche werden über 100 Jahre alt.
Eichhörnchen|tiere|Wer versteckt im Herbst Nüsse?|Es hat einen buschigen Schwanz.
Giraffe|tiere|Welches Tier ist das höchste der Welt?|Es frisst Blätter von hohen Bäumen.
Pinguin|tiere|Welcher Vogel kann nicht fliegen, aber sehr gut schwimmen?|Er trägt einen schwarz-weißen Frack.
Vulkan|geografie|Wie heißt ein Berg, aus dem Lava kommt?|Der Ätna ist einer.
Kompass|allgemeinwissen|Welches Gerät zeigt, wo Norden ist?|Seine Nadel ist magnetisch.
Saturn|naturwissenschaften|Welcher Planet ist für seine auffälligen Ringe bekannt?|Er ist der sechste von der Sonne aus.
Mikroskop|naturwissenschaften|Womit sieht man winzige Dinge groß?|Man findet es im Biologieraum.
Klavier|musik|Welches Instrument hat meistens 88 Tasten?|Es hat schwarze und weiße Tasten.
Trompete|musik|Welches Blechblasinstrument hat drei Ventile und klingt hell?|Sie ist kleiner als die Posaune.
Pyramide|geschichte|Welches Bauwerk ließen sich Pharaonen als Grab bauen?|Die bekanntesten stehen in Gizeh.
Ritterburg|geschichte|Wo lebten im Mittelalter viele Adlige?|Sie hatte oft eine Zugbrücke.
Fahrrad|sport|Womit fährt man bei der Tour de France?|Es hat zwei Räder.
Regenbogen|naturwissenschaften|Was siehst du manchmal, wenn es regnet und die Sonne scheint?|Er hat viele Farben.
Schmetterling|tiere|Was wird aus einer Raupe?|Er hat bunte Flügel.
Feuerwehr|allgemeinwissen|Wen rufst du unter 112, wenn es brennt?|Sie fährt rote Autos.
Leuchtturm|allgemeinwissen|Was zeigt Schiffen nachts den Weg?|Er steht an der Küste.
`).map(([word, cat, text, hint], i) => P(cat, i % 3 ? 2 : 1, { type: 'letters', text, word, hint, partial: true, time: 45 }));
const schreib = z(`
Quarantäne|allgemeinwissen|Schreibe das Wort: Zeit, in der man wegen einer Ansteckung allein bleiben muss.|Das Wort kommt von „vierzig“: So viele Tage mussten Schiffe früher warten.
Portemonnaie|allgemeinwissen|Schreibe das französische Wort für Geldbeutel, das mit P beginnt.|Auch „Portmonee“ ist erlaubt.
Rhododendron|tiere|Schreibe den Namen des immergrünen Strauchs, der mit Rh beginnt und im Frühling üppig blüht.|Der Name kommt aus dem Griechischen und heißt „Rosenbaum“.
Thermometer|naturwissenschaften|Schreibe den Namen des Geräts, das die Temperatur misst.|Nach dem T steht ein H.
Xylofon|musik|Schreibe den Namen des Instruments mit Holzstäben, das mit X beginnt.|Auch „Xylophon“ ist richtig.
Zucchini|allgemeinwissen|Schreibe den Namen des grünen Gemüses, das wie eine Gurke aussieht und mit Z beginnt.|Zwei C, dann ein H.
Karussell|allgemeinwissen|Schreibe das Wort: Es dreht sich auf dem Jahrmarkt im Kreis.|Ein R, zwei S und zwei L.
Dinosaurier|tiere|Schreibe das Wort für die ausgestorbenen Riesenechsen.|Der Name bedeutet „schreckliche Echse“.
Rhinozeros|tiere|Schreibe das andere Wort für Nashorn, das mit Rh beginnt.|Es kommt aus dem Griechischen: „Nase“ und „Horn“.
Sphinx|geschichte|Schreibe den Namen der Figur mit Löwenkörper und Menschenkopf bei den Pyramiden.|Sie ist rund 73 Meter lang.
`).map(([word, cat, text, explanation]) => P(cat, 3, { type: 'spell', text, word, accepted: { Portemonnaie: ['Portmonee'], Xylofon: ['Xylophon'] }[word] || [], partial: true, time: 40, explanation }));
const ev = (...l) => l.map(([year, text]) => ({ text, year }));
const zeit = [
  ev([-776, 'Erste überlieferte Olympische Spiele'], [-44, 'Ermordung Caesars'], [79, 'Ausbruch des Vesuvs bei Pompeji'], [476, 'Ende des Weströmischen Reichs']),
  ev([800, 'Kaiserkrönung Karls des Großen'], [1492, 'Kolumbus erreicht Amerika'], [1517, 'Luthers 95 Thesen'], [1648, 'Westfälischer Frieden']),
  ev([1769, 'Geburt Napoleons'], [1804, 'Napoleon wird Kaiser der Franzosen'], [1815, 'Schlacht bei Waterloo'], [1871, 'Gründung des Deutschen Kaiserreichs']),
  ev([1886, 'Patent für das Auto von Carl Benz'], [1903, 'Erster Motorflug der Brüder Wright'], [1969, 'Erste Menschen auf dem Mond'], [2007, 'Das erste iPhone']),
  ev([1949, 'Gründung der Bundesrepublik und der DDR'], [1961, 'Bau der Berliner Mauer'], [1989, 'Fall der Berliner Mauer'], [2002, 'Der Euro kommt als Bargeld']),
  ev([1685, 'Geburt von Johann Sebastian Bach'], [1756, 'Geburt von Mozart'], [1770, 'Geburt von Beethoven'], [1840, 'Geburt von Tschaikowski']),
  ev([1912, 'Untergang der Titanic'], [1914, 'Beginn des Ersten Weltkriegs'], [1939, 'Beginn des Zweiten Weltkriegs'], [1945, 'Ende des Zweiten Weltkriegs']),
  ev([1937, 'Schneewittchen von Disney'], [1994, 'Der König der Löwen'], [1995, 'Toy Story'], [2013, 'Die Eiskönigin']),
].map((events, i) => P(i === 5 ? 'musik' : i === 7 ? 'filme' : 'geschichte', 2, { type: 'timeline', text: 'Was geschah zuerst? Ordne von früh nach spät.', time: 60, events }));
// Hauptstadt-Paare: jede Runde andere Länder
const gut = laender.filter(l => l.d <= 2 && !l.hauptstadt.includes(l.name)), paare = Array.from({ length: 10 }, (_, i) => gut.filter((_, k) => k % 10 === i).slice(0, 6)).map((l, i) => P('geografie', 2, { type: i % 2 ? 'connect' : 'memory', text: 'Welche Hauptstadt gehört zu welchem Land?', time: i % 2 ? 60 : 90, pairs: pr(l.slice(0, i % 2 ? 5 : 6).map(x => [x.name, x.hauptstadt])) }));
const verbinden = [
  ['tiere', 'Wie heißt das Jungtier?', [['Pferd', 'Fohlen'], ['Schwein', 'Ferkel'], ['Schaf', 'Lamm'], ['Reh', 'Kitz']]],
  ['musik', 'Wer komponierte was?', [['Mozart', 'Die Zauberflöte'], ['Beethoven', 'Für Elise'], ['Vivaldi', 'Die vier Jahreszeiten'], ['Tschaikowski', 'Schwanensee']]],
  ['weihnachten', 'Wie sagt man „Frohe Weihnachten“?', [['Englisch', 'Merry Christmas'], ['Spanisch', 'Feliz Navidad'], ['Französisch', 'Joyeux Noël'], ['Italienisch', 'Buon Natale']]],
  ['naturwissenschaften', 'Welches Zeichen gehört zu welchem Stoff?', [['Gold', 'Au'], ['Eisen', 'Fe'], ['Sauerstoff', 'O'], ['Silber', 'Ag']]],
  ['filme', 'Wer gehört zu wem?', [['Asterix', 'Obelix'], ['Tom', 'Jerry'], ['Biene Maja', 'Willi'], ['Sherlock Holmes', 'Dr. Watson']]],
  ['sport', 'Was gehört zu welchem Sport?', [['Tennis', 'Aufschlag'], ['Fußball', 'Eckstoß'], ['Boxen', 'Kinnhaken'], ['Golf', 'Abschlag']]],
].map(([c, text, l]) => P(c, 2, { type: 'connect', text, time: 60, pairs: pr(l) }));
const satz = z(`
Wer andern eine Grube gräbt fällt selbst hinein|Loch
Der Apfel fällt nicht weit vom Stamm|Birne
Viele Köche verderben den Brei|Suppe
Wer zuletzt lacht lacht am besten|zuerst
Es ist nicht alles Gold was glänzt|Silber
Aller guten Dinge sind drei|vier
`).map(([sentence, x]) => P('raetsel', 2, { type: 'sentence', text: 'Bilde das Sprichwort.', sentence, extras: [x], partial: true, time: 50 }));
const fehler = [['Der Blauwal ist der größte Fisch der Welt', 'Fisch', 'Der Blauwal ist ein Säugetier.', 'tiere'], ['Spinnen haben sechs Beine', 'sechs', 'Spinnen haben acht Beine.', 'tiere'], ['Die Sonne ist ein Planet', 'Planet', 'Die Sonne ist ein Stern.', 'naturwissenschaften'], ['Ein Fußballspiel dauert zweimal 40 Minuten', '40', 'Bei den Erwachsenen dauert es zweimal 45 Minuten.', 'sport'], ['Napoleon war Kaiser der Spanier', 'Spanier', 'Napoleon war Kaiser der Franzosen.', 'geschichte'], ['Rudolf das Rentier hat eine grüne Nase', 'grüne', 'Rudolf hat eine rote Nase.', 'weihnachten']].map(([statement, w, fix, c]) => P(c, 1, { type: 'error', text: 'Welches Wort ist falsch?', statement, wrong: [statement.split(' ').indexOf(w)], fix, time: 30 }));
const rechnen = [['7 × 8 + 4', 1], ['100 − 6 × 9', 2], ['144 ÷ 12 + 15', 2], ['15 × 15', 3], ['3 × (18 − 7)', 2], ['250 + 375', 1]].map(([expr, d]) => P('raetsel', d, { type: 'math', text: 'Kopfrechnen!', expr, time: 30 }));
const flagge = [['Deutschlands', 'h3', ['schwarz', 'rot', 'gold']], ['Frankreichs', 'v3', ['blau', 'weiss', 'rot']], ['Irlands', 'v3', ['gruen', 'weiss', 'orange']], ['der Niederlande', 'h3', ['rot', 'weiss', 'blau']], ['Belgiens', 'v3', ['schwarz', 'gold', 'rot']]].map(([n, layout, colors]) => P('geografie', 2, { type: 'flag', text: `Male die Flagge ${n} aus.`, layout, colors, partial: true, time: 40 }));
const merken = [[['Zelt', 'Lampe', 'Seil', 'Messer', 'Karte'], ['Kompass', 'Decke', 'Topf', 'Hut'], 'Was war im Rucksack?', 'raetsel'], [['Apfel', 'Käse', 'Brot', 'Milch', 'Eier'], ['Butter', 'Birne', 'Wurst', 'Saft'], 'Was lag im Einkaufskorb?', 'raetsel'], [['Stern', 'Kugel', 'Engel', 'Glocke', 'Lametta'], ['Kerze', 'Schleife', 'Herz', 'Zapfen'], 'Was hing am Weihnachtsbaum?', 'weihnachten']].map(([items, extras, text, c]) => P(c, 2, { type: 'recall', text, items, extras, secs: 8, time: 30 }));
export const raetselkiste = [...wort, ...schreib, ...zeit, ...paare, ...verbinden, ...satz, ...fehler, ...rechnen, ...flagge, ...merken];

// Kategorie|Schwierigkeit|Frage|Antwort|Abweichung|Einheit oder „jahr“|Erklärung
export const schaetzfragen = z(`
geschichte|2|In welchem Jahr wurde Karl der Große zum Kaiser gekrönt?|800|300|jahr|Papst Leo III. krönte Karl an Weihnachten 800 in Rom.
geschichte|2|In welchem Jahr erreichte Kolumbus Amerika?|1492|200|jahr|Am 12. Oktober 1492 landete er auf einer Insel der Bahamas.
geschichte|2|In welchem Jahr begann die Französische Revolution?|1789|150|jahr|Am 14. Juli 1789 wurde die Bastille gestürmt.
geschichte|2|In welchem Jahr wurde Julius Caesar ermordet?|-44|300|jahr|Er starb am 15. März 44 v. Chr., an den Iden des März.
geschichte|3|In welchem Jahr zerstörte der Vesuv Pompeji?|79|300|jahr|Der Ausbruch geschah im Jahr 79 n. Chr.
geschichte|1|In welchem Jahr sank die Titanic?|1912|80|jahr|Das Schiff sank im April 1912 nach dem Zusammenstoß mit einem Eisberg.
geschichte|2|In welchem Jahr wurde das Brandenburger Tor fertig?|1791|150|jahr|Es wurde von 1788 bis 1791 gebaut.
geschichte|3|In welchem Jahr wurde Quedlinburg zum ersten Mal in einer Urkunde erwähnt?|922|400|jahr|König Heinrich I. stellte hier 922 eine Urkunde aus.
geografie|1|Wie hoch ist die Zugspitze?|2962|1500|m|Mit 2.962 Metern ist sie Deutschlands höchster Berg.
geografie|2|Wie hoch ist der Mont Blanc?|4806|2000|m|Die Höhe schwankt mit der Eiskappe; 2023 wurden rund 4.806 Meter gemessen.
geografie|2|Wie hoch ist der Brocken?|1141|700|m|Der Brocken ist der höchste Berg des Harzes.
geografie|2|Wie hoch ist der Kilimandscharo?|5895|2500|m|Er ist der höchste Berg Afrikas.
geografie|2|Wie lang ist die Donau?|2850|1500|km|Sie ist nach der Wolga der zweitlängste Fluss Europas.
geografie|3|Wie groß ist der Bodensee?|536|400|km²|Er gehört zu Deutschland, Österreich und der Schweiz.
geografie|1|Wie viele Landkreise hat Deutschland (Stand 2025)?|294|200|Landkreise|Dazu kommen 106 kreisfreie Städte.
geografie|2|Wie weit ist es in Luftlinie von Berlin nach Rom?|1180|800|km|Rund 1.180 Kilometer trennen die beiden Hauptstädte.
allgemeinwissen|1|Wie hoch ist der Eiffelturm mit Antennen?|330|200|m|Seit 2022 misst er 330 Meter.
allgemeinwissen|2|Wie hoch ist der Berliner Fernsehturm?|368|200|m|Er ist das höchste Bauwerk Deutschlands.
allgemeinwissen|2|Wie viele Stufen führen im Kölner Dom auf den Südturm?|533|350|Stufen|Oben wartet ein weiter Blick über den Rhein.
allgemeinwissen|1|Wie viele Karten hat ein Skatspiel?|32|25|Karten|Es sind acht Karten in jeder der vier Farben.
tiere|1|Wie schwer kann ein Blauwal werden?|150|120|Tonnen|Große Tiere wiegen um die 150 Tonnen, einzelne noch mehr.
tiere|2|Wie schnell kann ein Gepard rennen?|100|60|km/h|Er schafft um die 100 km/h, aber nur auf kurzer Strecke.
tiere|2|Wie viele Zähne hat ein ausgewachsener Hund?|42|25|Zähne|Eine Katze hat nur 30.
tiere|1|Wie viele Stunden schläft ein Koala ungefähr am Tag?|20|10|Stunden|Eukalyptusblätter geben wenig Energie.
naturwissenschaften|2|Wie viele Knochen hat ein erwachsener Mensch?|206|150|Knochen|Babys haben rund 300, viele wachsen später zusammen.
naturwissenschaften|2|Wie weit ist der Mond im Durchschnitt von der Erde entfernt?|384400|250000|km|Licht braucht dafür nur gut eine Sekunde.
naturwissenschaften|2|Wie viele Tage braucht der Mars für eine Runde um die Sonne?|687|400|Tage|Ein Marsjahr dauert fast zwei Erdenjahre.
sport|1|Wie lang ist ein Marathon?|42.195|20|km|Die krumme Zahl geht auf die Olympischen Spiele 1908 in London zurück.
sport|2|Wie hoch hängt ein Basketballkorb?|3.05|1.5|m|Das entspricht zehn englischen Fuß.
sport|2|In welchem Jahr fanden die ersten Olympischen Spiele der Neuzeit statt?|1896|80|jahr|Sie wurden in Athen ausgetragen.
musik|2|In welchem Jahr wurde Wolfgang Amadeus Mozart geboren?|1756|150|jahr|Er kam am 27. Januar 1756 in Salzburg zur Welt.
musik|1|Wie viele Tasten hat ein normales Klavier?|88|50|Tasten|52 sind weiß und 36 schwarz.
weihnachten|1|In welchem Jahr erklang „Stille Nacht“ zum ersten Mal?|1818|120|jahr|Das war an Heiligabend 1818 in Oberndorf bei Salzburg.
weihnachten|2|Wie viele Christbäume werden in Deutschland ungefähr pro Jahr verkauft?|25|20|Millionen|Schätzungen liegen zwischen 23 und 30 Millionen, meistens Nordmanntannen.
filme|2|In welchem Jahr kam „Der König der Löwen“ ins Kino?|1994|30|jahr|Der Zeichentrickfilm lief 1994 an.
filme|2|In welchem Jahr erschien der erste „Krieg der Sterne“-Film?|1977|30|jahr|Er lief 1977 in den USA an.
`).map(([category, d, text, a, tol, unit, explanation]) => ({ type: 'estimate', category, sub: 'Schätzfragen', difficulty: +d, points: 2000, time: 45, text, answer: +a, tolerance: +tol, explanation, ...(unit === 'jahr' ? { year: true } : { unit }), ...(a.includes('.') ? { decimals: a.split('.')[1].length } : {}) }));
