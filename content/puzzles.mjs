// Vorgefertigte Quizze mit den Fragetypen aus Version 2. Wird von scripts/build-content.mjs eingelesen.
import { MAPS } from '../core/geo.js'; import fs from 'node:fs';
const at = (m, lon, lat) => { const M = MAPS[m], [x, y] = M.at(lon, lat); return { image: `/assets/maps/${m}.svg`, target: { x: x / M.w, y: y / M.h, r: .03, ar: M.w / M.h } }; };
const cut = JSON.parse(fs.readFileSync(new URL('./puzzle-bild.json', import.meta.url))), pr = (...l) => l.map(([a, b]) => ({ a: { text: a }, b: { text: b } }));
const est = (text, answer, tolerance, x, explanation) => ({ type: 'estimate', category: 'geografie', points: 2000, time: 45, text, answer, tolerance, explanation, ...x }), jahr = (text, a, t, e, x) => est(text, a, t, { year: true, category: 'geschichte', ...x }, e);
export const schaetzen = [
  { type: 'slide', text: 'Gut geschätzt!', body: 'Hier zählt nur, wie nah ihr dran seid. Lasst euch ruhig Zeit: Schnelligkeit bringt keine Extrapunkte.' },
  jahr('In welchem Jahr endete der Dreißigjährige Krieg?', 1648, 200, 'Der Westfälische Frieden von 1648 beendete den Krieg.'),
  est('Wie hoch ist der Mount Everest?', 8849, 2000, { unit: 'm' }, 'China und Nepal gaben die Höhe 2020 gemeinsam mit 8.849 Metern an (8.848,86 m).'),
  jahr('In welchem Jahr wurde Augsburg gegründet?', -15, 500, 'Als Gründungsjahr gilt 15 v. Chr. unter Kaiser Augustus. Der römische Name war Augusta Vindelicum.'),
  est('Wie lang ist der Rhein?', 1233, 600, { unit: 'km' }, 'Lange stand 1.320 Kilometer in vielen Büchern, vermutlich durch einen Zahlendreher. Richtig sind rund 1.233 Kilometer.'),
  est('Wie viele Einwohner hatte Deutschland am 31. Dezember 2024?', 83.6, 20, { unit: 'Millionen', decimals: 1, source: 'Statistisches Bundesamt, Stand 31.12.2024' }, 'Das Statistische Bundesamt zählte 83.577.140 Menschen.'),
  est('Wie groß ist die Fläche Frankreichs in Europa, mit Korsika und ohne Überseegebiete?', 544000, 300000, { unit: 'km²' }, 'Es sind rund 544.000 Quadratkilometer. Deutschland hat rund 358.000.'),
  jahr('In welchem Jahr wurde Rom der Sage nach gegründet?', -753, 500, 'Der Sage nach gründete Romulus die Stadt 753 v. Chr.', { bonus: true }),
];
export const puzzle = [
  { type: 'letters', text: 'Wie heißt die Hauptstadt Deutschlands?', word: 'Berlin', hint: 'Sie liegt an der Spree.', partial: true, time: 45, explanation: 'Berlin ist seit der Wiedervereinigung 1990 wieder die Hauptstadt.' },
  { type: 'jigsaw', text: 'Setze das Weihnachtsbild zusammen.', image: '/assets/puzzle/bild.webp', sheet: '/assets/puzzle/teile.webp', sheetKey: cut.key, grid: 3, ratio: 1.5, partial: true, time: 90 },
  { type: 'timeline', text: 'Was geschah zuerst? Ordne von früh nach spät.', time: 60, events: [{ text: 'Westfälischer Frieden', year: 1648 }, { text: 'Beginn der Französischen Revolution', year: 1789 }, { text: 'Gründung des Deutschen Kaiserreichs', year: 1871 }, { text: 'Deutsche Wiedervereinigung', year: 1990 }] },
  { type: 'timeline', text: 'Setze die Ereignisse auf den Zeitstrahl.', time: 90, place: true, tolerance: 400, from: -1000, to: 2000, events: [{ text: 'Ermordung Caesars', year: -44 }, { text: 'Kaiserkrönung Karls des Großen', year: 800 }, { text: 'Kolumbus erreicht Amerika', year: 1492 }] },
  { type: 'memory', text: 'Welche Hauptstadt gehört zu welchem Land?', time: 90, pairs: pr(['Frankreich', 'Paris'], ['Italien', 'Rom'], ['Polen', 'Warschau'], ['Spanien', 'Madrid'], ['Schweden', 'Stockholm'], ['Österreich', 'Wien']) },
  { type: 'map', text: 'Wo liegt Quedlinburg?', ...at('deutschland', 11.15, 51.79), distance: true, maxKm: 300, time: 45, explanation: 'Quedlinburg liegt am Nordrand des Harzes in Sachsen-Anhalt.' },
  { type: 'spell', text: 'Schreibe das Wort für einen gleichmäßigen Takt, das mit R beginnt.', word: 'Rhythmus', partial: true, time: 30, explanation: 'Nach R und T steht jeweils ein H: Rhythmus.' },
  { type: 'connect', text: 'Wer schrieb was?', time: 60, pairs: pr(['Goethe', 'Faust'], ['Schiller', 'Wilhelm Tell'], ['Shakespeare', 'Hamlet'], ['Michael Ende', 'Momo']) },
  { type: 'cloze', text: 'Welche Wörter fehlen im Lied?', cloze: 'O Tannenbaum, o Tannenbaum,\nwie [grün] sind deine [Blätter]!', bank: true, extras: ['schön', 'Zweige', 'Nadeln'], time: 40, category: 'weihnachten', explanation: 'Im Original von Ernst Anschütz heißt es oft auch „wie treu sind deine Blätter“.' },
  { type: 'flag', text: 'Male die Flagge Italiens aus.', layout: 'v3', colors: ['gruen', 'weiss', 'rot'], partial: true, time: 40, category: 'geografie' },
  { type: 'numsort', text: 'Ordne die Zahlen.', numbers: ['1/2', '-3', '0,75', '12', '20 %'], time: 45, category: 'raetsel' },
  { type: 'math', text: 'Kopfrechnen!', expr: '12 × 7 + 5', time: 30, category: 'raetsel', explanation: 'Punkt vor Strich: 84 + 5 = 89.' },
  { type: 'sentence', text: 'Bilde das Sprichwort.', sentence: 'Morgenstund hat Gold im Mund', extras: ['Silber'], partial: true, time: 45 },
  { type: 'error', text: 'Welches Wort ist falsch?', statement: 'Der Mount Everest liegt in den Alpen', wrong: [6], fix: 'Der Mount Everest liegt im Himalaya.', time: 30 },
  { type: 'recall', text: 'Was lag auf dem Gabentisch?', items: ['Puppe', 'Ball', 'Buch', 'Schal', 'Kerze'], extras: ['Roller', 'Mütze', 'Zug', 'Uhr'], secs: 8, time: 30, category: 'weihnachten' },
  { type: 'crossword', text: 'Löse das kleine Weihnachtsrätsel.', time: 120, category: 'weihnachten', entries: [{ word: 'STERN', clue: 'Leuchtet auf der Spitze des Baums' }, { word: 'RENTIER', clue: 'Zieht den Schlitten' }, { word: 'KERZE', clue: 'Brennt am Adventskranz' }, { word: 'ENGEL', clue: 'Bote mit Flügeln' }] },
];
export const orte = [['Wo liegt Augsburg?', 'deutschland', 10.898, 48.371, 300, 'Augsburg liegt in Bayern, nordwestlich von München.'], ['Wo liegt Quedlinburg?', 'deutschland', 11.15, 51.79, 300, 'Quedlinburg liegt am Nordrand des Harzes.'], ['Wo befindet sich der Mount Everest?', 'welt', 86.925, 27.988, 3000, 'Der Mount Everest liegt im Himalaya auf der Grenze zwischen Nepal und China.'], ['Wo liegt die Hauptstadt Kanadas?', 'welt', -75.697, 45.421, 3000, 'Ottawa liegt im Osten Kanadas in der Provinz Ontario.']].map(([text, m, lo, la, maxKm, explanation]) => ({ type: 'map', category: 'geografie', time: 45, text, ...at(m, lo, la), distance: true, maxKm, explanation }));
