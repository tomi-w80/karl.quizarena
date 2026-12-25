// Erzeugt backend/seed.js sowie Karten, Melodien, Flaggen und Schriften unter public/. Nur nötig, wenn content/ geändert wurde.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { feature } from 'topojson-client';
import { parseFile } from '../content/parse.mjs';
import { MAPS } from '../core/geo.js';
import { schaetzen, puzzle, orte } from '../content/puzzles.mjs';
import { raetselkiste, schaetzfragen } from '../content/puzzles2.mjs';
import { inWelchemLand, auch, umrissTippen } from '../content/eintippen.mjs';
import { umrisse } from '../content/umrisse.mjs';
import { laender, zwillinge } from '../content/laender.mjs';
import { kennzeichen, fluesse, meere, staedte } from '../content/erdkunde.mjs';
import { lieder } from '../content/melodien.mjs';
import AREAS from '../core/areas.js';
import { sanitizeQuestion, sanitizeQuiz, problem } from '../core/questions.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), P = (...a) => path.join(root, ...a), out = P('public/assets');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
for (const d of ['public/assets/umrisse', 'public/assets/flags', 'public/assets/maps', 'public/assets/audio', 'public/fonts']) fs.mkdirSync(P(d), { recursive: true });
for (const f of ['unbounded', 'figtree']) fs.copyFileSync(P(`node_modules/@fontsource-variable/${f}/files/${f}-latin-wght-normal.woff2`), P(`public/fonts/${f}.woff2`));

// ---- Karten (Natural Earth, gemeinfrei) in Mercator- bzw. Plattkartenprojektion ----
for (const [name, m] of Object.entries(MAPS)) {
  if (!m.file) continue; // Landkreise und Flüsse: scripts/build-maps.mjs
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
const KM = { welt: 4000, europa: 1200, deutschland: 300, kreise: 300, flussde: 300, flusseu: 1000, flusswelt: 3000 };
const loc = (map, text, lon, lat, r, difficulty, explanation, sub = /^Wo liegt /.test(text) ? 'Städte auf der Karte' : 'Karte', area) => { const m = MAPS[map], [x, y] = m.at(lon, lat); return { type: 'map', category: 'geografie', sub, difficulty, time: 30, text, image: `/assets/maps/${map}.svg`, target: { x: x / m.w, y: y / m.h, r, ar: m.w / m.h }, explanation, ...(area ? { area, maxKm: KM[map] } : {}) }; };
const maps = [
  loc('welt', 'Wo befindet sich der Mount Everest?', 86.9, 28, .045, 2, 'Der Mount Everest liegt im Himalaya an der Grenze zwischen Nepal und China (Tibet).'),
  loc('welt', 'Markiere Madagaskar.', 46.8, -19, .035, 1, 'Madagaskar liegt vor der Südostküste Afrikas und ist die viertgrößte Insel der Welt.', 'Länder auf der Karte', 'land:mg'),
  loc('welt', 'Markiere Neuseeland.', 172.5, -41.5, .04, 1, 'Neuseeland liegt rund 2.000 Kilometer südöstlich von Australien.', 'Länder auf der Karte', 'land:nz'),
  loc('welt', 'Markiere Japan.', 138, 37, .04, 1, 'Japan besteht aus vier großen und Tausenden kleinen Inseln.', 'Länder auf der Karte', 'land:jp'),
  loc('welt', 'Wo mündet der Amazonas ins Meer?', -50, 0, .045, 2, 'Der Amazonas mündet im Norden Brasiliens nahe dem Äquator in den Atlantik.'),
  loc('welt', 'Wo liegt Kapstadt?', 18.4, -33.9, .035, 2, 'Kapstadt liegt am südwestlichen Ende Afrikas.'),
  loc('europa', 'Markiere Frankreich.', 2.5, 46.6, .085, 1, 'Frankreich reicht vom Ärmelkanal bis zum Mittelmeer.', 'Länder auf der Karte', 'land:fr'),
  loc('europa', 'Wo lag das historische Königreich Böhmen?', 14.6, 49.9, .05, 3, 'Das Königreich Böhmen lag im westlichen Teil des heutigen Tschechien; sein Zentrum war Prag.', 'Historische Karten'),
  loc('europa', 'Markiere Island.', -18.8, 65, .06, 1, 'Island liegt knapp südlich des Polarkreises im Nordatlantik.', 'Länder auf der Karte', 'land:is'),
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
// Drei Klangfarben: Spieluhr für Kinderlieder, Orgelpfeifen für Volkslieder, Klavier für alles andere, Glocken zu Weihnachten
const VOICE = { klavier: [[1, 1, 2.6], [2, .4, 5.6], [4, .25, 9.6]], spieluhr: [[1, 1, 3], [3, .3, 7], [6.27, .12, 14]], pfeife: [[1, 1, .5], [2, .28, .6], [3, .16, .7], [4, .06, 1]], glocken: [[1, 1, 2], [2, .5, 3], [2.76, .22, 5], [5.4, .1, 9]] };
function render(name, notes, voice) {
  const R = 44100, end = Math.max(...notes.map(([a, d]) => a + d)), buf = new Float32Array(Math.ceil((end + 1) * R)), f = path.join(tmp, name + '.mp3');
  for (const [a, d, fr] of notes) for (let i = 0, n = (d + .6) * R; i < n; i++) { const x = i / R, e = Math.min(1, x / (voice === 'pfeife' ? .025 : .005)) * (x > d ? Math.exp(-(voice === 'pfeife' ? 22 : 9) * (x - d)) : 1); let v = 0; for (const [h, g, k] of VOICE[voice]) v += g * Math.exp(-k * x) * Math.sin(2 * Math.PI * fr * h * x); buf[Math.floor(a * R) + i] += e * (voice === 'pfeife' ? .22 : .28) * v; }
  const pcm = Buffer.alloc(buf.length * 2); buf.forEach((v, i) => pcm.writeInt16LE(Math.max(-1, Math.min(1, v)) * 32000, i * 2));
  // Unveränderte Lieder nicht jedes Mal neu umwandeln
  const lager = path.join(os.tmpdir(), 'quizarena-lieder'), fertig = path.join(lager, createHash('sha256').update(pcm).digest('hex') + '.mp3'); if (fs.existsSync(fertig)) { fs.copyFileSync(fertig, f); return end; }
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(R), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '64k', f], { input: pcm }); fs.mkdirSync(lager, { recursive: true }); fs.copyFileSync(f, fertig); return end;
}
for (const [name, [bpm, s]] of Object.entries(TUNES)) { const t = s.split(' '), notes = []; let at = .1; for (let i = 0; i < t.length; i += 2) { const d = +t[i + 1] * 60 / bpm; notes.push([at, d, freq(t[i])]); at += d; } render(name, notes, 'klavier'); }
const FARBE = { kinder: 'spieluhr', volk: 'pfeife', xmas: 'glocken', klassik: 'klavier', welt: 'klavier' }, laengen = [];
for (const [name, , tempo, gruppe, , tr, noten] of lieder) {
  const notes = []; let at = .1; for (const n of noten.split(' ')) { const m = /^([\^_]?)([A-Ga-gz])(,?)(\d*)$/.exec(n); if (!m) throw new Error(`${name}: Note ${n}`); const d = +(m[4] || 1) * 60 / tempo; if (m[2] !== 'z') notes.push([at, d, 440 * 2 ** ((N[m[2].toUpperCase()] + 60 - 69 + (/[a-g]/.test(m[2]) ? 12 : 0) - (m[3] ? 12 : 0) + (m[1] === '^' ? 1 : m[1] === '_' ? -1 : 0) + tr) / 12)]); at += d; }
  laengen.push([name, Math.round(render(name, notes, FARBE[gruppe]) * 10) / 10]);
}
console.log('Lieder:', laengen.map(l => l.join(' ')).join(', '));
const tune = (file, options, difficulty, explanation, category = 'musik', sub = category === 'weihnachten' ? 'Weihnachtslieder erkennen' : /ode|elise/.test(file) ? 'Klassik erkennen' : 'Kinderlieder erkennen') => ({ type: 'audio', category, sub, difficulty, time: 30, text: category === 'weihnachten' ? 'Welches Weihnachtslied ist das?' : 'Welche Melodie ist das?', audio: `/assets/audio/${file}.mp3`, options, correct: [0], explanation });
const tunes = [
  tune('jingle-bells', ['Jingle Bells', 'O du fröhliche', 'Kling, Glöckchen, klingelingeling', 'Süßer die Glocken nie klingen'], 1, '„Jingle Bells“ schrieb James Lord Pierpont; das Lied erschien 1857.', 'weihnachten'),
  tune('stille-nacht', ['Stille Nacht, heilige Nacht', 'Leise rieselt der Schnee', 'Es ist ein Ros entsprungen', 'Ihr Kinderlein, kommet'], 1, 'Das Lied erklang erstmals an Heiligabend 1818 in Oberndorf bei Salzburg.', 'weihnachten'),
  tune('o-tannenbaum', ['O Tannenbaum', 'Morgen, Kinder, wird’s was geben', 'Alle Jahre wieder', 'Vom Himmel hoch, da komm ich her'], 1, 'Die bekannte Textfassung stammt von Ernst Anschütz aus dem Jahr 1824.', 'weihnachten'),
  tune('ode-an-die-freude', ['Ode an die Freude', 'Eine kleine Nachtmusik', 'Der Frühling (Vivaldi)', 'Hochzeitsmarsch'], 1, 'Beethoven vertonte Schillers Gedicht im Schlusssatz seiner 9. Sinfonie. Die Melodie ist heute die Europahymne.'),
  tune('fuer-elise', ['Für Elise', 'Mondscheinsonate', 'Türkischer Marsch', 'Träumerei'], 2, 'Beethoven schrieb das Klavierstück um 1810; veröffentlicht wurde es erst 1867.'),
  tune('bruder-jakob', ['Bruder Jakob', 'Alle meine Entchen', 'Hänschen klein', 'Fuchs, du hast die Gans gestohlen'], 1, 'Das französische Original heißt „Frère Jacques“ und wird gern als Kanon gesungen.'),
];
const GRUPPE = { kinder: ['musik', 'Kinderlieder erkennen'], volk: ['musik', 'Volkslieder erkennen'], xmas: ['weihnachten', 'Weihnachtslieder erkennen'], klassik: ['musik', 'Klassik erkennen'], welt: ['musik', 'Lieder der Welt erkennen'] };
// Falsche Antworten: immer dieselbe Auswahl für dieselbe Frage, damit sich der Fragenstand nicht bei jedem Bau ändert
const misch = (key, list) => list.map(x => [createHash('md5').update(key + JSON.stringify(x)).digest('hex'), x]).sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1]);
const titel = g => [...lieder.filter(l => l[3] === g).map(l => l[1]), ...tunes.filter(t => t.sub === GRUPPE[g][1]).map(t => t.options[0])];
const lied = lieder.map(([file, name, , g, d, , , expl]) => ({ ...tune(file, [name, ...misch(file, titel(g).filter(t => t !== name)).slice(0, 3)], d, expl, ...GRUPPE[g]), id: 'lied-' + file }));
// ---- Erdkunde aus Listen: Hauptstädte, Flaggen und alles, was man auf der Karte antippt ----
const nah = (l, n, tabu = () => false) => misch(l.iso + n, laender.filter(x => x !== l && !(/^h/.test(n) && x.hauptstadt === '-') && x.teil === l.teil && !tabu(x))).sort((a, b) => Math.abs(a.d - l.d) - Math.abs(b.d - l.d)).slice(0, 7), drei = (l, n, tabu) => misch(n + l.iso, nah(l, n, tabu)).slice(0, 3);
const geo = (id, sub, difficulty, q) => ({ id, category: 'geografie', sub, difficulty, ...(q.options ? { correct: [0] } : {}), ...q }), tipp = (id, sub, d, area, text, explanation, x = {}) => geo(id, sub, d, { type: 'map', time: 30, text, image: `/assets/maps/${AREAS[area].map}.svg`, area, maxKm: KM[AREAS[area].map], explanation, ...x });
const erde = [];
for (const l of laender) {
  const zw = x => zwillinge.some(p => p.includes(l.iso) && p.includes(x.iso)), flag = `/assets/flags/${l.iso}.svg`, stadt = l.hauptstadt, eigen = stadt === '-' || stadt.includes(l.name.slice(0, 5));
  if (!eigen) erde.push(geo('hs-' + l.iso, 'Hauptstädte', l.d, { type: 'choice', text: `Wie heißt die Hauptstadt ${l.von}?`, options: [stadt, ...drei(l, 'hs').map(x => x.hauptstadt)], explanation: `${stadt} ist die Hauptstadt ${l.von}.` }), geo('hl-' + l.iso, 'Hauptstädte', l.d, { type: 'choice', text: `Zu welchem Land gehört die Hauptstadt ${stadt}?`, options: [l.name, ...drei(l, 'hl').map(x => x.name)], explanation: `${stadt} ist die Hauptstadt ${l.von}.` }));
  erde.push(geo('fl-' + l.iso, 'Flaggen', l.d, { type: 'choice', image: flag, text: 'Zu welchem Land gehört diese Flagge?', options: [l.name, ...drei(l, 'fl', zw).map(x => x.name)], explanation: `Das ist die Flagge ${l.von}.` }));
  if (AREAS['land:' + l.iso]) erde.push(tipp('fk-' + l.iso, 'Flagge und Karte', l.d, 'land:' + l.iso, 'Zu welchem Land gehört diese Flagge? Tippe auf das Land.', `Das ist die Flagge ${l.von}. Die Hauptstadt heißt ${stadt}.`, { pic: flag }), tipp('lk-' + l.iso, 'Länder auf der Karte', l.d, 'land:' + l.iso, `Finde das Land: ${l.name}`, `Die Hauptstadt ${l.von} heißt ${stadt}.`));
}
// Umrisse: Welches Land, welches Bundesland ist das?
for (const l of laender) if (umrisse['land:' + l.iso]) {
  const bild = `/assets/umrisse/land-${l.iso}.svg`, d = Math.min(3, l.klein ? 3 : l.d + (['it', 'de', 'fr', 'gb', 'es', 'us', 'au', 'gr'].includes(l.iso) ? 0 : 1)), gross = x => umrisse['land:' + x.iso];
  erde.push(geo('um-' + l.iso, 'Umrisse', d, { type: 'choice', image: bild, text: 'Welches Land ist das?', options: [l.name, ...drei(l, 'um', x => !gross(x)).map(x => x.name)], explanation: `Das ist der Umriss ${l.von}. Das Land liegt ${{ Afrika: 'in Afrika', Asien: 'in Asien', Europa: 'in Europa', Nordamerika: 'in Nordamerika', Südamerika: 'in Südamerika', Ozeanien: 'in Ozeanien' }[l.teil]}.` }));
  if (AREAS['land:' + l.iso]) erde.push(tipp('uk-' + l.iso, 'Umriss und Karte', d, 'land:' + l.iso, 'Welches Land hat diesen Umriss? Tippe auf das Land.', `Das ist der Umriss ${l.von}.`, { pic: bild }));
}
const bkurz = b => b.toLowerCase().replace(/[^a-z]/g, ''), BUND = Object.keys(umrisse).filter(k => k.startsWith('bund:')).map(k => k.slice(5));
for (const b of BUND) erde.push(geo('ub-' + bkurz(b), 'Umrisse', ['Bayern', 'Schleswig-Holstein', 'Baden-Württemberg', 'Niedersachsen'].includes(b) ? 1 : 2, { type: 'choice', image: `/assets/umrisse/bund-${bkurz(b)}.svg`, text: 'Welches deutsche Bundesland ist das?', options: [b, ...misch('ub' + b, BUND.filter(x => x !== b)).slice(0, 3)], explanation: `Das ist der Umriss ${b === 'Saarland' ? 'des Saarlands' : 'von ' + b}.` }));
// Selbst eintippen: In welchem Land liegt die Stadt? Welches Land hat diesen Umriss?
const landVon = iso => { const l = laender.find(x => x.iso === iso); if (!l) throw new Error('Land unbekannt: ' + iso); return l; }, gilt = l => [...new Set([l.name, ...(auch[l.iso] || '').split('|').filter(Boolean)])];
for (const [stadt, iso, d, expl] of inWelchemLand) { const l = landVon(iso); erde.push(geo('tc-' + stadt.normalize('NFD').toLowerCase().replace(/[^a-z]/g, ''), 'Land eintippen', +d, { type: 'text', time: 30, text: `In welchem Land liegt ${stadt}? Tippe es ein.`, accepted: gilt(l), ignoreCase: true, explanation: `${expl}` })); }
for (const iso of new Set(umrissTippen)) { const l = landVon(iso); if (!umrisse['land:' + iso]) throw new Error('Umriss fehlt: ' + iso); erde.push(geo('ut-' + iso, 'Land eintippen', ['it', 'de', 'fr', 'gb', 'us', 'au'].includes(iso) ? 1 : 2, { type: 'text', time: 30, image: `/assets/umrisse/land-${iso}.svg`, text: 'Welches Land ist das? Tippe den Namen ein.', accepted: gilt(l), ignoreCase: true, explanation: `Das ist der Umriss ${l.von}.` })); }
const TEILWORT = { Afrika: ['Afrika'], Asien: ['Asien'], Europa: ['Europa'], Nordamerika: ['Nordamerika', 'Mittelamerika', 'Amerika', 'Nord-Amerika', 'Zentralamerika'], Südamerika: ['Südamerika', 'Amerika', 'Süd-Amerika'], Ozeanien: ['Ozeanien', 'Australien', 'Australien und Ozeanien'] };
for (const l of laender) if (!l.klein && !['ru', 'tr', 'eg', 'ge', 'am', 'az', 'kz', 'cy', 'id', 'au', 'tl', 'za', 'cf'].includes(l.iso)) erde.push(geo('tk-' + l.iso, 'Land eintippen', Math.min(3, l.d), { type: 'text', time: 30, text: `Auf welchem Erdteil liegt ${l.name}? Tippe ihn ein.`, accepted: TEILWORT[l.teil], ignoreCase: true, explanation: `Die richtige Antwort ist ${l.teil}.` }));
const TEILE = ['Afrika', 'Asien', 'Europa', 'Nordamerika', 'Südamerika', 'Ozeanien'], GRENZFALL = ['eg', 'tr', 'ru', 'kz', 'az', 'ge', 'am', 'cy', 'id', 'tl', 'pa', 'tt', 'us', 'fr', 'de', 'au'];
for (const l of laender) if (!GRENZFALL.includes(l.iso)) erde.push(geo('kt-' + l.iso, 'Kontinente', Math.max(1, l.d - 1), { type: 'choice', text: `Zu welchem Erdteil gehört ${/^(Bahamas|Komoren|Marshallinseln|Malediven|Salomonen|Seychellen|Philippinen|Niederlande|Vereinigte|USA)/.test(l.name) ? `das Land „${l.name}“` : `„${l.name}“`}?`, options: [l.teil, ...misch('kt' + l.iso, TEILE.filter(t => t !== l.teil)).slice(0, 3)], explanation: l.hauptstadt === '-' ? `${l.name} zählt zu ${l.teil}.` : `Die Hauptstadt ${l.von} heißt ${l.hauptstadt}.` }));
// Landkreise: Bundesland und Autokennzeichen
const kreise = Object.entries(AREAS).filter(([k]) => k.startsWith('kreis:')).map(([k, a]) => ({ slug: k.slice(6), name: a.name, land: a.in })), LAENDER = [...new Set(kreise.map(k => k.land))], imLand = l => l === 'Saarland' ? 'im Saarland' : 'in ' + l;
for (const l of LAENDER) { const c = kennzeichen[l].split(' '), k = kreise.filter(x => x.land === l); if (c.length !== k.length) throw new Error(`Kennzeichen ${l}: ${c.length} statt ${k.length}`); k.forEach((x, i) => { x.kz = c[i]; }); }
if (new Set(kreise.map(k => k.kz)).size !== kreise.length) throw new Error('Kennzeichen doppelt');
for (const k of kreise) {
  const lk = /kreis|Region|verband|region/i.test(k.name) ? `„${k.name}“` : `der Landkreis ${k.name}`;
  if (!/Mecklenburg|Vorpommern|Sachsen|Saar(?!burg)|Rhein-Pfalz|Region Hannover/.test(k.name)) erde.push(geo('bl-' + k.slug, 'Landkreise', 2, { type: 'choice', text: `In welchem Bundesland liegt ${lk}?`, options: [k.land, ...misch('bl' + k.slug, LAENDER.filter(l => l !== k.land)).slice(0, 3)], explanation: `Autos von dort haben das Kennzeichen ${k.kz}.` }));
  erde.push(geo('kz-' + k.slug, 'Autokennzeichen', /^(M|H|L|A|HZ|KS|DA|GÖ|MZ|FR|KA|HD|TÜ|OS|HI|GS|CE|LG|R|PA|WÜ|BA|BT|TR|GAP|NF|OH|PI)$/.test(k.kz) ? 1 : k.kz.length === 1 ? 2 : k.name.toUpperCase().startsWith(k.kz) ? 2 : 3, { type: 'choice', text: `Auf dem Autokennzeichen steht ${k.kz}. Woher kommt das Auto?`, options: [k.name, ...misch('kz' + k.slug, kreise.filter(x => x !== k && x.kz[0] === k.kz[0]).concat(misch('kx' + k.slug, kreise.filter(x => x !== k && x.kz[0] !== k.kz[0])).slice(0, 3)).slice(0, 12)).slice(0, 3).map(x => x.name)], explanation: `${k.kz} steht für ${k.name} ${imLand(k.land)}.` }));
}
for (const [key, a] of Object.entries(AREAS)) {
  const [art, slug] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
  if (art === 'kreis') {
    const der = /kreis$|Kreis( |$)|^(Rhein-Kreis|Eifelkreis|Altmarkkreis)/.test(a.name), n = /^(Region|Städteregion) /.test(a.name) ? 'die ' + a.name : /^Regionalverband/.test(a.name) ? 'der ' + a.name : der ? 'der ' + a.name : ['Nordrhein-Westfalen', 'Schleswig-Holstein'].includes(a.in) ? 'der Kreis ' + a.name : 'der Landkreis ' + a.name;
    const xs = [...a.d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map(m => [+m[1], +m[2]]), g = (Math.max(...xs.map(p => p[0])) - Math.min(...xs.map(p => p[0]))) * (Math.max(...xs.map(p => p[1])) - Math.min(...xs.map(p => p[1])));
    erde.push(tipp('kr-' + slug, 'Landkreise auf der Karte', g > 9000 ? 2 : 3, key, `Wo liegt ${n}?`, `${n[0].toUpperCase() + n.slice(1)} liegt ${a.in === 'Saarland' ? 'im Saarland' : 'in ' + a.in}.`));
  } else if (art === 'fluss') { const f = fluesse[a.name]; if (a.name === 'Sankt-Lorenz-Strom') continue; if (!f) { console.error('Fluss ohne Text', a.name); process.exitCode = 1; continue; } erde.push(tipp(`fs-${slug}`, 'Flüsse auf der Karte', +f[1], key, `Wo fließt ${f[0]}? Tippe auf den Fluss.`, f[2])); }
  else if (art === 'meer') { const f = meere[a.name]; if (!f) { console.error('Meer ohne Text', a.name); process.exitCode = 1; continue; } erde.push(tipp(`me-${slug}`, 'Meere auf der Karte', +f[1], key, `Zeige ${f[0]}.`, f[2])); }
}
staedte.forEach(([map, name, lon, lat, d, expl], i) => erde.push({ ...loc(map, `Wo liegt ${name}?`, +lon, +lat, .03, +d, expl), distance: true, maxKm: KM[map], id: 'st-' + map + i }));
// ---- Bibliothek ----
const categories = [['weihnachten', 'Weihnachten', '🎄'], ['geografie', 'Geografie', '🌍'], ['geschichte', 'Geschichte', '🏛️'], ['allgemeinwissen', 'Allgemeinwissen', '💡'], ['tiere', 'Tiere und Natur', '🐾'], ['musik', 'Musik', '🎵'], ['filme', 'Filme und Serien', '🎬'], ['naturwissenschaften', 'Naturwissenschaften', '🔬'], ['sport', 'Sport', '⚽'], ['raetsel', 'Rätsel und Spaß', '🧩']].map(([id, name, icon]) => ({ id, name, icon }));
const library = []; let bad = 0;
const RAUS = new Set(['sport']); // Sport ist auf Wunsch nicht mehr dabei. Die Kategorie bleibt für eigene Quizze.
const push = (q, id) => { const time = q.time || ({ order: 45, text: 40, multi: 30, estimate: 30 }[q.type] || 20) + (q.text.length > 110 ? 10 : 0); const z = { ...sanitizeQuestion({ partial: q.type === 'order' || q.type === 'multi', ...q, time }), id }, p = problem(z); if (p) { bad++; console.error('FEHLER', id, p, q.text); } library.push(z); if (z.image && !fs.existsSync(P('public' + z.image)) && !/flags|umrisse/.test(z.image)) { bad++; console.error('Bild fehlt', z.image); } return z; };
for (const { id } of categories) { if (RAUS.has(id)) continue; const { out: qs, errors } = parseFile(P(`content/${id}.txt`)); errors.forEach(e => { bad++; console.error(id, e); }); qs.forEach((q, i) => push(q, id.slice(0, 6) + String(i + 1).padStart(3, '0'))); console.log(id, qs.length); }
for (const f of fs.readdirSync(P('content/mehr')).filter(f => f.endsWith('.txt')).sort()) { const [id, teil] = f.slice(0, -4).split('-'), { out: qs, errors } = parseFile(P('content/mehr/' + f)); errors.forEach(e => { bad++; console.error(f, e); }); qs.forEach((q, i) => push({ ...q, category: id }, `${id.slice(0, 6)}x${teil}${String(i + 1).padStart(3, '0')}`)); console.log(f, qs.length); }
const base = library.length; maps.forEach((q, i) => push(q, 'karte' + String(i + 1).padStart(3, '0'))); tunes.forEach((q, i) => push(q, 'melodie' + String(i + 1).padStart(3, '0')));
// Doppelte auslassen: gleicher Fragetext mit gleicher Lösung
const kern = q => JSON.stringify([q.type === 'map' && !q.area ? 'ort' : q.type, q.text.replace(/^Markiere |^Finde das Land: |\.$/g, ''), q.image && /flags|umrisse/.test(q.image) ? q.image : '', q.pic || '', q.type === 'memory' || q.type === 'connect' ? q.pairs : q.type === 'timeline' ? q.events : q.options?.[0]?.text || q.sentence || q.statement || q.expr || q.items || q.colors || q.word || '']), da = new Set(library.map(kern));
const flaggen = new Set(library.filter(q => q.type !== 'map' && q.image?.includes('/flags/')).map(q => q.image));
const dazu = ({ id, ...q }) => { if (RAUS.has(q.category)) return; const p = sanitizeQuestion(q), k = kern(p); if (da.has(k) || id.startsWith('fl-') && flaggen.has(q.image)) return; da.add(k); push(q, id); };
lied.forEach(dazu); erde.forEach(dazu);
orte.forEach((q, i) => q.type === 'map' && dazu({ ...q, category: 'geografie', sub: /Everest/.test(q.text) ? 'Karte' : 'Städte auf der Karte', difficulty: 2, id: 'or-' + i }));
[...schaetzen.filter(q => q.type === 'estimate').map(q => ({ sub: 'Schätzfragen', difficulty: 2, ...q })), ...schaetzfragen].forEach((q, i) => dazu({ ...q, bonus: false, id: 'sf-' + i }));
const FEST = ['jigsaw', 'cloze', 'crossword', 'numsort', 'map']; [...puzzle.filter(q => !FEST.includes(q.type) && !q.place).map(q => ({ category: { timeline: 'geschichte', memory: 'geografie', letters: 'geografie', error: 'geografie', connect: 'allgemeinwissen', spell: 'musik' }[q.type] || 'raetsel', sub: 'Puzzles', difficulty: 2, ...q })), ...raetselkiste].forEach((q, i) => dazu({ ...q, id: 'pz-' + i }));
// Neutrale Dateinamen: Die Adresse eines Bildes oder Klangs darf die Lösung nicht verraten.
const hide = n => createHash('sha256').update('quizarena:' + n).digest('hex').slice(0, 12);
for (const d of ['flags', 'audio', 'umrisse']) for (const f of fs.readdirSync(path.join(out, d))) fs.rmSync(path.join(out, d, f));
const UM = Object.fromEntries(Object.entries(umrisse).map(([k, d]) => [k.startsWith('bund:') ? 'bund-' + bkurz(k.slice(5)) : k.replace(':', '-'), d]));
for (const q of library) {
  const m = (q.pic || q.image)?.match(/flags\/(.+)\.svg/), a = q.audio?.match(/audio\/(.+)\.mp3/);
  if (m) { const u = `/assets/flags/${hide(m[1])}.svg`; if (q.pic) q.pic = u; else q.image = u; fs.writeFileSync(P('public' + u), fs.readFileSync(P(`node_modules/flag-icons/flags/4x3/${m[1]}.svg`), 'utf8').replace(/ id="flag-icons-[a-z-]+"/, '')); }
  const u = (q.pic || q.image)?.match(/umrisse\/(.+)\.svg/);
  if (u) { const n = `/assets/umrisse/${hide(u[1])}.svg`; if (q.pic) q.pic = n; else q.image = n; fs.writeFileSync(P('public' + n), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" rx="28" fill="#14224f"/><path d="${UM[u[1]]}" fill="#ffc94d" stroke="#ffc94d" stroke-width="2.5" stroke-linejoin="round" fill-rule="evenodd"/></svg>`); }
  if (a) { q.audio = `/assets/audio/${hide(a[1])}.mp3`; fs.copyFileSync(path.join(tmp, a[1] + '.mp3'), P('public' + q.audio)); }
}
// ---- Vorgefertigte Quizze ----
// pool beschreibt, woraus der Server bei jedem Spiel neu zieht; die mitgelieferten Fragen sind nur ein Beispiel für die Vorschau.
const flagge = q => (q.image || '').includes('/flags/'), ART = { std: q => !['map', 'audio'].includes(q.type) && !flagge(q), flag: q => q.type !== 'map' && flagge(q), map: q => q.type === 'map', audio: q => q.type === 'audio' };
const passt = p => q => (!p.cat || p.cat.includes(q.category)) && (!p.sub || p.sub.includes(q.sub)) && !(p.not || []).includes(q.sub) && (!p.types || p.types.includes(q.type)) && (!p.kind || ART[p.kind](q)) && (!p.diff || q.difficulty === p.diff);
const quizzes = [], quiz = (id, title, description, category, theme, questions, x = {}) => quizzes.push({ id, ...sanitizeQuiz({ title, description, category, theme, language: 'de', difficulty: 2, audience: 'Alle', ...x, questions }) });
const frisch = (id, title, description, category, theme, picks, { plan, time, keep, ...x } = {}) => {
  const got = picks.map(p => { const l = library.filter(passt(p)); if (l.length < p.n * 2) { bad++; console.error('Vorrat zu klein', id, l.length, p); } return misch(id, l.map(q => q.id)).slice(0, p.n).map(i => library.find(q => q.id === i)); });
  const fest = plan ? plan.map(x => typeof x === 'number' ? got[x].shift() : x) : got.flat(); quiz(id, title, description, category, theme, time ? fest.map(q => ({ ...q, time })) : fest, x); quizzes.at(-1).pool = { picks, ...(plan ? { plan: plan.map(x => typeof x === 'number' ? x : sanitizeQuestion(x)) } : {}), ...(time ? { time } : {}), ...(keep ? { keep } : {}) };
};
const XL = 'Weihnachtslieder erkennen', LIED = ['Kinderlieder erkennen', 'Volkslieder erkennen', 'Klassik erkennen', 'Lieder der Welt erkennen', XL];
frisch('start-familienweihnacht', 'Das große Familien-Weihnachtsquiz', 'Wissen, Melodien, Umfragen und eine Wortwolke: der fertige Quizabend für die ganze Familie.', 'weihnachten', 'weihnachten', [{ n: 5, cat: ['weihnachten'], kind: 'std', diff: 1 }, { n: 5, cat: ['weihnachten'], kind: 'std', diff: 2 }, { n: 3, cat: ['weihnachten'], sub: [XL] }, { n: 1, cat: ['weihnachten'], kind: 'std', diff: 3 }], { audience: 'Familien', difficulty: 1, plan: [
  { type: 'slide', text: 'Willkommen zum Weihnachtsquiz!', body: 'Haltet eure Handys bereit. Schnelle richtige Antworten bringen die meisten Punkte.' },
  { type: 'poll', text: 'Was ist euer Lieblingsweihnachtsessen?', options: ['Kartoffelsalat und Würstchen', 'Weihnachtsgans', 'Raclette', 'Fondue'], time: 30 },
  0, 0, 0, 0, 0, 2, { type: 'wordcloud', text: 'Was verbindet ihr mit Weihnachten?', time: 45 }, 1, 1, 1, 1, 1, 2,
  { type: 'decision', text: 'Würdest du lieber beim Weihnachtsmann in der Werkstatt arbeiten oder seinen Schlitten fliegen?', options: ['In der Werkstatt', 'Den Schlitten fliegen'], time: 20 }, 2, 3, { type: 'scale', text: 'Wie weihnachtlich ist euch gerade zumute?', max: 10, minLabel: 'Gar nicht', maxLabel: 'Sehr', time: 30 }] });
frisch('start-neu3', 'Frisch gemischt', '20 Fragen aus allen Kategorien.', 'gemischt', 'standard', [{ n: 20, kind: 'std' }], { difficulty: 1 });
frisch('start-melodien', 'Erkennst du das Lied?', 'Kinderlieder, Volkslieder, Klassik und Weihnachtslieder zum Raten.', 'musik', 'neon', [{ n: 12, sub: LIED }], { difficulty: 1 });
frisch('start-flaggenkarte', 'Flagge sucht Land', 'Du siehst eine Flagge und tippst auf der Karte auf das passende Land.', 'geografie', 'weltreise', [{ n: 15, sub: ['Flagge und Karte'] }]);
frisch('start-eintippen', 'Tipp das Land ein!', 'Städte und Umrisse, aber ohne Auswahl: Ihr schreibt das Land selbst.', 'geografie', 'weltreise', [{ n: 15, sub: ['Land eintippen'] }]);
frisch('start-umrisse', 'Welches Land ist das?', 'Du siehst nur den Umriss. Erkennst du das Land?', 'geografie', 'weltreise', [{ n: 12, sub: ['Umrisse'] }, { n: 4, sub: ['Umriss und Karte'] }]);
frisch('start-kennzeichen', 'Woher kommt das Auto?', 'Autokennzeichen und Landkreise aus ganz Deutschland.', 'geografie', 'weltreise', [{ n: 12, sub: ['Autokennzeichen'] }, { n: 6, sub: ['Landkreise'] }]);
frisch('start-landkreise', 'Landkreise in Deutschland', 'Alle 294 Landkreise können drankommen. Findest du sie auf der Karte?', 'geografie', 'weltreise', [{ n: 15, sub: ['Landkreise auf der Karte'] }], { difficulty: 3 });
frisch('start-fluesse', 'Flüsse und Meere', 'Tippe auf den richtigen Fluss oder das richtige Meer.', 'geografie', 'unterwasser', [{ n: 8, sub: ['Flüsse auf der Karte'] }, { n: 8, sub: ['Meere auf der Karte'] }]);
const PZ = (n, ...types) => ({ n, sub: ['Puzzles'], types }), stueck = t => puzzle.find(q => q.type === t);
frisch('start-puzzle', 'Der große Puzzle-Abend', 'Buchstaben, Bilder, Memory, Zeitstrahl und mehr in einem Quiz.', 'gemischt', 'standard', [PZ(2, 'letters'), PZ(2, 'timeline'), PZ(1, 'memory'), PZ(1, 'connect'), PZ(1, 'spell'), PZ(1, 'flag'), PZ(1, 'math'), PZ(1, 'sentence'), PZ(1, 'error'), PZ(1, 'recall')], { plan: [0, stueck('jigsaw'), 1, puzzle.find(q => q.place), 2, 4, 3, stueck('cloze'), 5, stueck('numsort'), 6, 0, 7, 8, 9, 1, stueck('crossword')] });
frisch('start-schaetzen', 'Gut geschätzt!', 'Jahreszahlen, Höhen, Längen und Flächen. Wer am nächsten dran ist, gewinnt.', 'allgemeinwissen', 'geschichte', [{ n: 10, sub: ['Schätzfragen'] }]);
frisch('start-orte', 'Triff den Ort', 'Je näher am Ziel, desto mehr Punkte.', 'geografie', 'weltreise', [{ n: 10, sub: ['Städte auf der Karte'] }]);
frisch('start-weihnachten', 'Weihnachten rund um die Welt', 'Bräuche, Lieder, Filme und Geschichten zum Fest.', 'weihnachten', 'weihnachten', [{ n: 20, cat: ['weihnachten'], kind: 'std' }]);
frisch('start-geografie', 'Einmal um die Erde', 'Hauptstädte, Flüsse, Gebirge und Rekorde.', 'geografie', 'weltreise', [{ n: 20, cat: ['geografie'], kind: 'std' }]);
frisch('start-flaggen', 'Flaggen erkennen', 'Welche Flagge gehört zu welchem Land?', 'geografie', 'weltreise', [{ n: 20, cat: ['geografie'], kind: 'flag' }]);
frisch('start-karten', 'Wo liegt das?', 'Tippe auf die Karte: Welt, Europa und Deutschland.', 'geografie', 'weltreise', [{ n: 16, cat: ['geografie'], sub: ['Länder auf der Karte', 'Städte auf der Karte'] }]);
frisch('start-geschichte', 'Zeitreise durch die Geschichte', 'Von den Pyramiden bis zur Wiedervereinigung.', 'geschichte', 'mittelalter', [{ n: 20, cat: ['geschichte'], kind: 'std' }]);
frisch('start-allgemein', 'Allgemeinwissen querbeet', 'Ein bisschen von allem für gemischte Runden.', 'allgemeinwissen', 'standard', [{ n: 20, cat: ['allgemeinwissen'], kind: 'std' }]);
frisch('start-tiere', 'Tierisch gut', 'Haustiere, Wildtiere, Wälder und Meere.', 'tiere', 'dschungel', [{ n: 20, cat: ['tiere'], kind: 'std' }]);
frisch('start-musik', 'Ohren auf: das Musikquiz', 'Instrumente, Komponisten und Melodien zum Erkennen.', 'musik', 'neon', [{ n: 12, cat: ['musik'], kind: 'std' }, { n: 4, cat: ['musik'], kind: 'audio' }]);
frisch('start-filme', 'Film ab!', 'Zeichentrick, Serien und große Rollen.', 'filme', 'dunkel', [{ n: 15, cat: ['filme'], kind: 'std' }]);
frisch('start-natur', 'Labor und Sternwarte', 'Physik, Chemie, Biologie und Astronomie.', 'naturwissenschaften', 'weltraum', [{ n: 15, cat: ['naturwissenschaften'], kind: 'std' }]);
// frisch('start-sport', 'Anpfiff', 'Fußball, Olympia und Rekorde.', 'sport', 'sommer', [{ n: 15, cat: ['sport'], kind: 'std' }]);
frisch('start-raetsel', 'Knobelabend', 'Scherzfragen, Logik und Wortspiele.', 'raetsel', 'koenigreich', [{ n: 15, cat: ['raetsel'], kind: 'std' }], { time: 60 });
quiz('start-familie', 'Familienquiz zum Anpassen', 'Speichere eine Kopie und trage eure Namen und Antworten ein.', 'gemischt', 'geburtstag', [
  { type: 'poll', text: 'Wer steht morgens am frühesten auf?', options: ['Mama', 'Papa', 'Oma', 'Opa'], time: 30 }, { type: 'open', text: 'Was ist Omas Lieblingsessen?', time: 60 }, { type: 'poll', text: 'Wer erzählt die meisten Witze?', options: ['Mama', 'Papa', 'Oma', 'Opa'], time: 30 }, { type: 'poll', text: 'Wer schmückt jedes Jahr den Weihnachtsbaum?', options: ['Mama', 'Papa', 'Die Kinder', 'Alle zusammen'], time: 30 }, { type: 'wordcloud', text: 'Beschreibt unsere Familie mit einem Wort.', time: 45 }], { audience: 'Familien', difficulty: 1 });
quiz('start-umfrage', 'Stimmungsbild für die Runde', 'Nur Abstimmungen, ganz ohne Gewinner.', 'gemischt', 'sommer', [
  { type: 'scale', text: 'Wie gut hat euch das Essen geschmeckt?', max: 10, minLabel: 'Ging so', maxLabel: 'Köstlich', time: 30 }, { type: 'poll', text: 'Was machen wir als Nächstes?', options: ['Noch ein Spiel', 'Spaziergang', 'Film schauen', 'Nachtisch'], time: 30 }, { type: 'decision', text: 'Würdest du lieber König eines kleinen Landes oder Präsident eines großen Landes sein?', options: ['König eines kleinen Landes', 'Präsident eines großen Landes'], time: 30 }, { type: 'open', text: 'Was war heute dein schönster Moment?', time: 90 }, { type: 'wordcloud', text: 'Ein Wort für diesen Tag?', time: 45 }]);
for (const z of quizzes) z.questions.forEach((q, i) => { const p = problem(q); if (p) { bad++; console.error(z.id, i, p); } });
const seed = { categories, library, quizzes }; seed.version = createHash('sha256').update(JSON.stringify(seed).replace(/"id":"[a-z0-9]{12}"/g, '')).digest('hex').slice(0, 12);
fs.writeFileSync(P('backend/seed.js'), `// Erzeugt durch scripts/build-content.mjs – nicht von Hand ändern.\nexport default ${JSON.stringify(seed).replace(/[\u2028\u2029]/g, '')};\n`);
console.log(`${base} Wissensfragen + ${library.length - base} weitere (Karten, Flaggen, Lieder, Puzzles), ${quizzes.length} Quizze, Version ${seed.version}`); if (bad) process.exit(1);
