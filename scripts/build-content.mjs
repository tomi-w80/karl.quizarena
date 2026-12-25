// Erzeugt backend/seed.js sowie Karten, Melodien, Flaggen und Schriften unter public/. Nur nötig, wenn content/ geändert wurde.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { feature } from 'topojson-client';
import { parseFile } from '../content/parse.mjs';
import { MAPS } from '../core/geo.js';
import { schaetzen, puzzle, orte } from '../content/puzzles.mjs';
import { sanitizeQuestion, sanitizeQuiz, problem } from '../core/questions.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), P = (...a) => path.join(root, ...a), out = P('public/assets');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const d of ['public/assets/flags', 'public/assets/maps', 'public/assets/audio', 'public/fonts']) fs.mkdirSync(P(d), { recursive: true });
for (const f of ['unbounded', 'figtree']) fs.copyFileSync(P(`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`), P(`public/fonts/${f}.woff2`));

// ---- Karten (Natural Earth, gemeinfrei) in Mercator- bzw. Plattkartenprojektion ----
for (const [name, m] of Object.entries(MAPS)) {
  const [x0, y0, x1, y1] = m.box, { k, ky, Y1 } = m;
  const topo = JSON.parse(fs.readFileSync(P(`node_modules/world-atlas/${m.file}.json`))), fc = feature(topo, topo.objects.countries); let d = '', de = '';
  for (const f of fc.features) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    if (f.properties.name === 'Antarctica') continue;
    for (const ring of poly) { let off = 0, prev = null; for (const pt of ring) { const raw = pt[0]; if (prev !== null) { if (raw - prev > 180) off -= 360; else if (raw - prev < -180) off += 360; } prev = raw; pt[0] = raw + off; } if (Math.min(...ring.map(p => p[0])) < -185) ring.forEach(p => { p[0] += 360; }); } // Datumsgrenze glätten
    const c = poly[0], wrap = name === 'welt' && c.every(p => p[0] < x0 + .01) ? 360 : 0;
    if (!c.some(([x, y]) => x + wrap > x0 - 6 && x + wrap < x1 + 6 && y > y0 - 6 && y < y1 + 6)) continue;
    let s = ''; for (const ring of poly) { let last = ''; s += 'M'; ring.forEach(([x, y]) => { const p = [((x + wrap) - x0) * k, (Y1 - m.y(Math.max(-84, Math.min(84, y)))) * ky].map(v => Math.round(Math.max(-300, Math.min(m.w + 300, v)) * 2) / 2).join(' '); if (p !== last) s += (last ? 'L' : '') + p; last = p; }); s += 'Z'; }
    if (name === 'deutschland' && f.properties.name === 'Germany') de += s; else d += s;
  }
  const st = 'stroke="#fff" stroke-width="1.5" stroke-linejoin="round"';
  fs.writeFileSync(path.join(out, 'maps', name + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" width="${m.w}" height="${m.h}"><rect width="100%" height="100%" fill="#a9d3e8"/><path d="${d}" fill="${de ? '#cfd3c0' : '#8dbb7c'}" ${st}/>${de ? `<path d="${de}" fill="#8dbb7c" ${st}/>` : ''}</svg>`);
}
// Vereinfachte Landflächen für den drehenden Globus der Geografiewelt
{ const topo = JSON.parse(fs.readFileSync(P('node_modules/world-atlas/land-110m.json'))), rings = []; for (const f of feature(topo, topo.objects.land).features) for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) { const r = [], src = poly[0]; for (const p of src) { const l = r.at(-1); if (!l || Math.hypot((p[0] - l[0]) * Math.cos(p[1] * Math.PI / 180), p[1] - l[1]) > 2.2) r.push(p.map(Math.round)); } if (r.length > 4) rings.push(r.flat()); }
  fs.writeFileSync(P('public/js/land.js'), `// Erzeugt durch scripts/build-content.mjs aus Natural Earth (gemeinfrei)\nexport default ${JSON.stringify(rings)};\n`); }
const loc = (map, text, lon, lat, r, difficulty, explanation, sub = 'Karte') => { const m = MAPS[map], [x, y] = m.at(lon, lat); return { type: 'map', category: 'geografie', sub, difficulty, time: 30, text, image: `/assets/maps/${map}.svg`, target: { x: x / m.w, y: y / m.h, r, ar: m.w / m.h }, explanation }; };
const maps = [
  loc('welt', 'Wo befindet sich der Mount Everest?', 86.9, 28, .045, 2, 'Der Mount Everest liegt im Himalaya an der Grenze zwischen Nepal und China (Tibet).'),
  loc('welt', 'Markiere Madagaskar.', 46.8, -19, .035, 1, 'Madagaskar liegt vor der Südostküste Afrikas und ist die viertgrößte Insel der Welt.'),
  loc('welt', 'Markiere Neuseeland.', 172.5, -41.5, .04, 1, 'Neuseeland liegt rund 2.000 Kilometer südöstlich von Australien.'),
  loc('welt', 'Markiere Japan.', 138, 37, .04, 1, 'Japan besteht aus vier großen und Tausenden kleinen Inseln.'),
  loc('welt', 'Wo mündet der Amazonas ins Meer?', -50, 0, .045, 2, 'Der Amazonas mündet im Norden Brasiliens nahe dem Äquator in den Atlantik.'),
  loc('welt', 'Wo liegt Kapstadt?', 18.4, -33.9, .035, 2, 'Kapstadt liegt am südwestlichen Ende Afrikas.'),
  loc('europa', 'Markiere Frankreich.', 2.5, 46.6, .085, 1, 'Frankreich reicht vom Ärmelkanal bis zum Mittelmeer.'),
  loc('europa', 'Wo lag das historische Königreich Böhmen?', 14.6, 49.9, .05, 3, 'Das Königreich Böhmen lag im westlichen Teil des heutigen Tschechien; sein Zentrum war Prag.', 'Historische Karten'),
  loc('europa', 'Markiere Island.', -18.8, 65, .06, 1, 'Island liegt knapp südlich des Polarkreises im Nordatlantik.'),
  loc('europa', 'Wo liegt Rom?', 12.5, 41.9, .035, 1, 'Rom liegt in Mittelitalien, nahe der Westküste am Fluss Tiber.'),
  loc('europa', 'Wo liegt Athen?', 23.7, 38, .035, 2, 'Athen liegt auf der Halbinsel Attika im Südosten Griechenlands.'),
  loc('europa', 'Wo liegt Lissabon?', -9.1, 38.7, .035, 2, 'Lissabon liegt an der Mündung des Tejo in den Atlantik.'),
  loc('deutschland', 'Wo liegt Quedlinburg?', 11.15, 51.79, .06, 3, 'Quedlinburg liegt nördlich des Harzes in Sachsen-Anhalt. Seine Altstadt ist UNESCO-Welterbe.'),
  loc('deutschland', 'Wo liegt Berlin?', 13.4, 52.5, .06, 1, 'Berlin liegt im Nordosten Deutschlands und ist ganz von Brandenburg umgeben.'),
  loc('deutschland', 'Wo liegt München?', 11.57, 48.14, .06, 1, 'München liegt an der Isar, nördlich der Alpen.'),
  loc('deutschland', 'Wo liegt Köln?', 6.96, 50.94, .06, 2, 'Köln liegt am Rhein im Westen Deutschlands.'),
];
// ---- Melodien: gemeinfreie Weisen, hier selbst synthetisiert ----
const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, freq = n => 440 * 2 ** ((N[n[0]] + (n.includes('#') ? 1 : 0) + (+n.at(-1) + 1) * 12 - 69) / 12);
const TUNES = {
  'jingle-bells': [200, 'E4 1 E4 1 E4 2 E4 1 E4 1 E4 2 E4 1 G4 1 C4 1.5 D4 .5 E4 4 F4 1 F4 1 F4 1.5 F4 .5 F4 1 E4 1 E4 1 E4 .5 E4 .5 E4 1 D4 1 D4 1 E4 1 D4 2 G4 2'],
  'stille-nacht': [110, 'G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3'],
  'o-tannenbaum': [110, 'G4 1 C5 .75 C5 .25 C5 1.5 D5 .5 E5 .75 E5 .25 E5 1.5 E5 .5 D5 .5 E5 .5 F5 1 B4 1 D5 1 C5 2'],
  'ode-an-die-freude': [130, 'E4 1 E4 1 F4 1 G4 1 G4 1 F4 1 E4 1 D4 1 C4 1 C4 1 D4 1 E4 1 E4 1.5 D4 .5 D4 2 E4 1 E4 1 F4 1 G4 1 G4 1 F4 1 E4 1 D4 1 C4 1 C4 1 D4 1 E4 1 D4 1.5 C4 .5 C4 2'],
  'fuer-elise': [150, 'E5 .5 D#5 .5 E5 .5 D#5 .5 E5 .5 B4 .5 D5 .5 C5 .5 A4 1.5 C4 .5 E4 .5 A4 .5 B4 1.5 E4 .5 G#4 .5 B4 .5 C5 1.5 E4 .5 E5 .5 D#5 .5 E5 .5 D#5 .5 E5 .5 B4 .5 D5 .5 C5 .5 A4 2'],
  'bruder-jakob': [130, 'C4 1 D4 1 E4 1 C4 1 C4 1 D4 1 E4 1 C4 1 E4 1 F4 1 G4 2 E4 1 F4 1 G4 2 G4 .5 A4 .5 G4 .5 F4 .5 E4 1 C4 1 G4 .5 A4 .5 G4 .5 F4 .5 E4 1 C4 1 C4 1 G3 1 C4 2 C4 1 G3 1 C4 2'],
};
for (const [name, [bpm, s]] of Object.entries(TUNES)) {
  const f = path.join(tmp, name + '.mp3');
  const t = s.split(' '), R = 44100, notes = []; let at = .1; for (let i = 0; i < t.length; i += 2) { const d = +t[i + 1] * 60 / bpm; notes.push([at, d, freq(t[i])]); at += d; }
  const buf = new Float32Array(Math.ceil((at + 1) * R));
  for (const [a, d, fr] of notes) for (let i = 0, n = (d + .6) * R; i < n; i++) { const x = i / R, e = Math.min(1, x / .005) * Math.exp(-2.6 * x) * (x > d ? Math.exp(-9 * (x - d)) : 1); buf[Math.floor(a * R) + i] += e * .28 * (Math.sin(2 * Math.PI * fr * x) + .4 * Math.sin(4 * Math.PI * fr * x) * Math.exp(-3 * x) + .25 * Math.sin(8 * Math.PI * fr * x) * Math.exp(-7 * x)); }
  const pcm = Buffer.alloc(buf.length * 2); buf.forEach((v, i) => pcm.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32000, i * 2));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(R), '-ac', '1', '-i', '-', '-b:a', '96k', f], { input: pcm });
}
const tune = (file, options, difficulty, explanation, category = 'musik', sub = 'Melodien erkennen') => ({ type: 'audio', category, sub, difficulty, time: 30, text: category === 'weihnachten' ? 'Welches Weihnachtslied ist das?' : 'Welche Melodie ist das?', audio: `/assets/audio/${file}.mp3`, options, correct: [0], explanation });
const tunes = [
  tune('jingle-bells', ['Jingle Bells', 'O du fröhliche', 'Kling, Glöckchen, klingelingeling', 'Süßer die Glocken nie klingen'], 1, '„Jingle Bells“ schrieb James Lord Pierpont; das Lied erschien 1857.', 'weihnachten'),
  tune('stille-nacht', ['Stille Nacht, heilige Nacht', 'Leise rieselt der Schnee', 'Es ist ein Ros entsprungen', 'Ihr Kinderlein, kommet'], 1, 'Das Lied erklang erstmals an Heiligabend 1818 in Oberndorf bei Salzburg.', 'weihnachten'),
  tune('o-tannenbaum', ['O Tannenbaum', 'Morgen, Kinder, wird’s was geben', 'Alle Jahre wieder', 'Vom Himmel hoch, da komm ich her'], 1, 'Die bekannte Textfassung stammt von Ernst Anschütz aus dem Jahr 1824.', 'weihnachten'),
  tune('ode-an-die-freude', ['Ode an die Freude', 'Eine kleine Nachtmusik', 'Der Frühling (Vivaldi)', 'Hochzeitsmarsch'], 1, 'Beethoven vertonte Schillers Gedicht im Schlusssatz seiner 9. Sinfonie. Die Melodie ist heute die Europahymne.'),
  tune('fuer-elise', ['Für Elise', 'Mondscheinsonate', 'Türkischer Marsch', 'Träumerei'], 2, 'Beethoven schrieb das Klavierstück um 1810; veröffentlicht wurde es erst 1867.'),
  tune('bruder-jakob', ['Bruder Jakob', 'Alle meine Entchen', 'Hänschen klein', 'Fuchs, du hast die Gans gestohlen'], 1, 'Das französische Original heißt „Frère Jacques“ und wird gern als Kanon gesungen.'),
];
// ---- Bibliothek ----
const categories = [['weihnachten', 'Weihnachten', '🎄'], ['geografie', 'Geografie', '🌍'], ['geschichte', 'Geschichte', '🏛️'], ['allgemeinwissen', 'Allgemeinwissen', '💡'], ['tiere', 'Tiere und Natur', '🐾'], ['musik', 'Musik', '🎵'], ['filme', 'Filme und Serien', '🎬'], ['naturwissenschaften', 'Naturwissenschaften', '🔬'], ['sport', 'Sport', '⚽'], ['raetsel', 'Rätsel und Spaß', '🧩']].map(([id, name, icon]) => ({ id, name, icon }));
const library = []; let bad = 0;
const push = (q, id) => { const time = q.time || ({ order: 45, text: 40, multi: 30, estimate: 30 }[q.type] || 20) + (q.text.length > 110 ? 10 : 0); const z = { ...sanitizeQuestion({ partial: q.type === 'order' || q.type === 'multi', ...q, time }), id }, p = problem(z); if (p) { bad++; console.error('FEHLER', id, p, q.text); } library.push(z); if (z.image && !fs.existsSync(P('public' + z.image)) && !z.image.includes('/flags/')) { bad++; console.error('Bild fehlt', z.image); } return z; };
for (const { id } of categories) { const { out: qs, errors } = parseFile(P(`content/${id}.txt`)); errors.forEach(e => { bad++; console.error(id, e); }); qs.forEach((q, i) => push(q, id.slice(0, 6) + String(i + 1).padStart(3, '0'))); console.log(id, qs.length); }
const base = library.length; maps.forEach((q, i) => push(q, 'karte' + String(i + 1).padStart(3, '0'))); tunes.forEach((q, i) => push(q, 'melodie' + String(i + 1).padStart(3, '0')));
// Neutrale Dateinamen: Die Adresse eines Bildes oder Klangs darf die Lösung nicht verraten.
const hide = n => createHash('sha256').update('quizarena:' + n).digest('hex').slice(0, 12);
for (const d of ['flags', 'audio']) for (const f of fs.readdirSync(path.join(out, d))) fs.rmSync(path.join(out, d, f));
for (const q of library) {
  const m = q.image?.match(/flags\/(.+)\.svg/), a = q.audio?.match(/audio\/(.+)\.mp3/);
  if (m) { q.image = `/assets/flags/${hide(m[1])}.svg`; fs.writeFileSync(P('public' + q.image), fs.readFileSync(P(`node_modules/flag-icons/flags/4x3/${m[1]}.svg`), 'utf8').replace(/ id="flag-icons-[a-z-]+"/, '')); }
  if (a) { q.audio = `/assets/audio/${hide(a[1])}.mp3`; fs.copyFileSync(path.join(tmp, a[1] + '.mp3'), P('public' + q.audio)); }
}
// ---- Vorgefertigte Quizze ----
const by = (cat, f = () => true) => library.filter(q => q.category === cat && f(q)), spread = (l, n) => l.filter((_, i) => Math.floor(i * n / l.length) !== Math.floor((i - 1) * n / l.length)).slice(0, n), std = q => !['map', 'audio'].includes(q.type);
const quizzes = [], quiz = (id, title, description, category, theme, questions, x = {}) => quizzes.push({ id, ...sanitizeQuiz({ title, description, category, theme, language: 'de', difficulty: 2, audience: 'Alle', ...x, questions }) });
const xm = by('weihnachten', std);
quiz('start-familienweihnacht', 'Das große Familien-Weihnachtsquiz', 'Wissen, Melodien, Umfragen und eine Wortwolke: der fertige Quizabend für die ganze Familie.', 'weihnachten', 'weihnachten', [
  { type: 'slide', text: 'Willkommen zum Weihnachtsquiz!', body: 'Haltet eure Handys bereit. Schnelle richtige Antworten bringen die meisten Punkte.' },
  { type: 'poll', text: 'Was ist euer Lieblingsweihnachtsessen?', options: ['Kartoffelsalat und Würstchen', 'Weihnachtsgans', 'Raclette', 'Fondue'], time: 30 },
  ...spread(xm.filter(q => q.difficulty === 1), 5), library.find(q => q.id === 'melodie001'), { type: 'wordcloud', text: 'Was verbindet ihr mit Weihnachten?', time: 45 }, ...spread(xm.filter(q => q.difficulty === 2), 5), library.find(q => q.id === 'melodie002'),
  { type: 'decision', text: 'Würdest du lieber beim Weihnachtsmann in der Werkstatt arbeiten oder seinen Schlitten fliegen?', options: ['In der Werkstatt', 'Den Schlitten fliegen'], time: 20 }, library.find(q => q.id === 'melodie003'), { ...xm.filter(q => q.difficulty === 3).at(-1), bonus: true }, { type: 'scale', text: 'Wie weihnachtlich ist euch gerade zumute?', max: 10, minLabel: 'Gar nicht', maxLabel: 'Sehr', time: 30 }], { audience: 'Familien', difficulty: 1 });
quiz('start-neu3', 'Frisch gemischt', '20 neue Fragen aus allen Kategorien.', 'gemischt', 'standard', categories.flatMap(({ id }) => { const l = by(id, std).slice(-10); return [l[0], l[5]]; }), { difficulty: 1 });
quiz('start-puzzle', 'Der große Puzzle-Abend', 'Buchstaben, Bilder, Memory, Zeitstrahl und mehr: alle neuen Aufgaben in einem Quiz.', 'gemischt', 'standard', puzzle);
quiz('start-schaetzen', 'Gut geschätzt!', 'Jahreszahlen, Höhen, Längen und Flächen. Wer am nächsten dran ist, gewinnt.', 'allgemeinwissen', 'geschichte', schaetzen);
quiz('start-orte', 'Triff den Ort', 'Je näher am Ziel, desto mehr Punkte.', 'geografie', 'weltreise', orte);
quiz('start-weihnachten', 'Weihnachten rund um die Welt', 'Bräuche, Lieder, Filme und Geschichten zum Fest.', 'weihnachten', 'weihnachten', spread(xm, 20));
quiz('start-geografie', 'Einmal um die Erde', 'Hauptstädte, Flüsse, Gebirge und Rekorde.', 'geografie', 'weltreise', spread(by('geografie', q => std(q) && !q.image), 20));
quiz('start-flaggen', 'Flaggen erkennen', 'Welche Flagge gehört zu welchem Land?', 'geografie', 'weltreise', by('geografie', q => std(q) && q.image));
quiz('start-karten', 'Wo liegt das?', 'Tippe auf die Karte: Welt, Europa und Deutschland.', 'geografie', 'weltreise', by('geografie', q => q.type === 'map'));
quiz('start-geschichte', 'Zeitreise durch die Geschichte', 'Von den Pyramiden bis zur Wiedervereinigung.', 'geschichte', 'mittelalter', spread(by('geschichte'), 20));
quiz('start-allgemein', 'Allgemeinwissen querbeet', 'Ein bisschen von allem für gemischte Runden.', 'allgemeinwissen', 'standard', spread(by('allgemeinwissen'), 20));
quiz('start-tiere', 'Tierisch gut', 'Haustiere, Wildtiere, Wälder und Meere.', 'tiere', 'dschungel', spread(by('tiere'), 20));
quiz('start-musik', 'Ohren auf: das Musikquiz', 'Instrumente, Komponisten und Melodien zum Erkennen.', 'musik', 'neon', [...spread(by('musik', std), 12), ...by('musik', q => q.type === 'audio')]);
quiz('start-filme', 'Film ab!', 'Zeichentrick, Serien und große Rollen.', 'filme', 'dunkel', spread(by('filme'), 15));
quiz('start-natur', 'Labor und Sternwarte', 'Physik, Chemie, Biologie und Astronomie.', 'naturwissenschaften', 'weltraum', spread(by('naturwissenschaften'), 15));
quiz('start-sport', 'Anpfiff', 'Fußball, Olympia und Rekorde.', 'sport', 'sommer', spread(by('sport'), 15));
quiz('start-raetsel', 'Knobelabend', 'Scherzfragen, Logik und Wortspiele.', 'raetsel', 'koenigreich', spread(by('raetsel'), 15).map(q => ({ ...q, time: 60 })));
quiz('start-familie', 'Familienquiz zum Anpassen', 'Speichere eine Kopie und trage eure Namen und Antworten ein.', 'gemischt', 'geburtstag', [
  { type: 'poll', text: 'Wer steht morgens am frühesten auf?', options: ['Mama', 'Papa', 'Oma', 'Opa'], time: 30 }, { type: 'open', text: 'Was ist Omas Lieblingsessen?', time: 60 }, { type: 'poll', text: 'Wer erzählt die meisten Witze?', options: ['Mama', 'Papa', 'Oma', 'Opa'], time: 30 }, { type: 'poll', text: 'Wer schmückt jedes Jahr den Weihnachtsbaum?', options: ['Mama', 'Papa', 'Die Kinder', 'Alle zusammen'], time: 30 }, { type: 'wordcloud', text: 'Beschreibt unsere Familie mit einem Wort.', time: 45 }], { audience: 'Familien', difficulty: 1 });
quiz('start-umfrage', 'Stimmungsbild für die Runde', 'Nur Abstimmungen, ganz ohne Gewinner.', 'gemischt', 'sommer', [
  { type: 'scale', text: 'Wie gut hat euch das Essen geschmeckt?', max: 10, minLabel: 'Ging so', maxLabel: 'Köstlich', time: 30 }, { type: 'poll', text: 'Was machen wir als Nächstes?', options: ['Noch ein Spiel', 'Spaziergang', 'Film schauen', 'Nachtisch'], time: 30 }, { type: 'decision', text: 'Würdest du lieber König eines kleinen Landes oder Präsident eines großen Landes sein?', options: ['König eines kleinen Landes', 'Präsident eines großen Landes'], time: 30 }, { type: 'open', text: 'Was war heute dein schönster Moment?', time: 90 }, { type: 'wordcloud', text: 'Ein Wort für diesen Tag?', time: 45 }]);
for (const z of quizzes) z.questions.forEach((q, i) => { const p = problem(q); if (p) { bad++; console.error(z.id, i, p); } });
const seed = { categories, library, quizzes }; seed.version = createHash('sha256').update(JSON.stringify(seed).replace(/"id":"[a-z0-9]{12}"/g, '')).digest('hex').slice(0, 12);
fs.writeFileSync(P('backend/seed.js'), `// Erzeugt durch scripts/build-content.mjs – nicht von Hand ändern.\nexport default ${JSON.stringify(seed).replace(/[\u2028\u2029]/g, '')};\n`);
console.log(`${base} Wissensfragen + ${library.length - base} Karten-/Audiofragen, ${quizzes.length} Quizze, Version ${seed.version}`); if (bad) process.exit(1);
