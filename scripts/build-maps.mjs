// Erzeugt die Karten mit Landkreisen und Flüssen sowie core/areas.js mit den Trefferflächen (Länder, Kreise, Flüsse, Meere).
// Aufruf: node scripts/build-maps.mjs <Ordner>. Der Ordner enthält
//   kreise.json      geoBoundaries-DEU-ADM3_simplified.geojson (Bundesamt für Kartographie und Geodäsie, dl-de/by-2-0), github.com/wmgeolab/geoBoundaries
//   ne_10m_rivers_lake_centerlines.json, ne_10m_rivers_europe.json, ne_50m_rivers_lake_centerlines.json, ne_50m_geography_marine_polys.json, ne_10m_admin_1.json   Natural Earth (gemeinfrei), github.com/nvkelso/natural-earth-vector
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { feature } from 'topojson-client';
import { MAPS } from '../core/geo.js'; import { laender } from '../content/laender.mjs';
const src = process.argv[2]; if (!src) throw new Error('Ordner mit den Kartendaten fehlt.');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), P = (...a) => path.join(root, ...a), J = f => JSON.parse(fs.readFileSync(path.join(src, f))).features;
const polys = g => !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates, lines = g => !g ? [] : g.type === 'LineString' ? [g.coordinates] : g.coordinates;
const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const world = {}; for (const f of ['countries-110m', 'countries-50m', 'countries-10m']) { const t = JSON.parse(fs.readFileSync(P(`node_modules/world-atlas/${f}.json`))); world[f] = feature(t, t.objects.countries).features; }
const areas = {}, slug = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// Koordinaten auf Kartenpixel runden; mehrfach getroffene Pixel fallen weg.
const px = (m, pts, step, wrap = 0) => { const out = []; let l = null; for (const [lo, la] of pts) { const [x, y] = wrap ? [((lo + wrap) - m.box[0]) * m.k, m.at(0, la)[1]] : [(lo - m.box[0]) * m.k, m.at(0, la)[1]], p = [Math.round(Math.max(-200, Math.min(m.w + 200, x)) / step) * step, Math.round(Math.max(-200, Math.min(m.h + 200, y)) / step) * step]; if (!l || p[0] !== l[0] || p[1] !== l[1]) out.push(p); l = p; } return out; };
const str = (r, z) => 'M' + r.map(p => p.join(' ')).join('L') + (z ? 'Z' : '');
const unwrap = ring => { let off = 0, prev = null; const r = ring.map(([x, y]) => { if (prev !== null) { if (x - prev > 180) off -= 360; else if (x - prev < -180) off += 360; } prev = x; return [x + off, y]; }); return Math.min(...r.map(p => p[0])) < -185 ? r.map(([x, y]) => [x + 360, y]) : r; };
function area(key, mapName, name, rings, line) {
  const m = MAPS[mapName], r = rings.filter(x => x.length > (line ? 1 : 2) && x.some(([X, Y]) => X >= 0 && Y >= 0 && X <= m.w && Y <= m.h)); if (!r.length) { console.error('Leer:', key); process.exitCode = 1; return; }
  // Zielpunkt für die Anzeige: bei Flächen ein Punkt im Inneren, bei Flüssen die Mitte des längsten Abschnitts
  const big = r.reduce((a, b) => span(b) > span(a) ? b : a); let c;
  if (line) c = big[big.length >> 1]; else { const xs = big.map(p => p[0]), ys = big.map(p => p[1]), x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(m.w, Math.max(...xs)), y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(m.h, Math.max(...ys)); let best = -1; for (let i = 1; i < 24; i++) for (let k = 1; k < 24; k++) { const x = x0 + (x1 - x0) * i / 24, y = y0 + (y1 - y0) * k / 24; if (!inRing(x, y, big)) continue; const d = Math.min(...big.map(p => Math.hypot(p[0] - x, p[1] - y))); if (d > best) { best = d; c = [x, y]; } } c ||= big[0]; }
  areas[key] = { map: mapName, name, ...(line ? { line: 1 } : {}), c: c.map(v => Math.round(v * 10) / 10), d: r.map(x => str(x, !line)).join('') };
}
const span = r => { const xs = r.map(p => p[0]), ys = r.map(p => p[1]); return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) + r.length / 1e3; };
// ---- Länder ----
const en = new Intl.DisplayNames(['en'], { type: 'region' });
for (const l of laender) for (const [mn, file] of [['welt', 'countries-110m'], ['europa', 'countries-50m']]) {
  if (mn === 'europa' ? l.teil !== 'Europa' || ['ad', 'ru'].includes(l.iso) : l.klein || l.teil === 'Europa' && l.iso !== 'ru') continue;
  const f = world[file].find(f => f.properties.name === (l.map || en.of(l.iso.toUpperCase()))); if (!f) { console.error('Land fehlt:', l.name, mn); process.exitCode = 1; continue; }
  const m = MAPS[mn]; area(`land:${l.iso}`, mn, l.name, polys(f.geometry).flatMap(p => { const r = unwrap(p[0]), w = mn === 'welt' && r.every(q => q[0] < m.box[0] + .01) ? 360 : 0; return [px(m, r, .5, w)]; }));
}
// ---- Landkreise ----
const staaten = J('ne_10m_admin_1.json').filter(f => f.properties.iso_a2 === 'DE');
{
  const m = MAPS.kreise, de = polys(world['countries-10m'].find(f => f.properties.name === 'Germany').geometry), land = (x, y) => de.some(p => inRing(x, y, p[0])), by = {}; let out = '';
  for (const f of J('kreise.json')) (by[f.properties.shapeName] ||= []).push(f);
  for (const [n, fs2] of Object.entries(by)) {
    // Küstenkreise und der Bodensee kommen doppelt vor: einmal als Land, einmal als Wasserfläche
    const share = f => { const p = polys(f.geometry).flatMap(p => p[0]), xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; let n = 0, k = 0; for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) { const x = a[0] + (a[1] - a[0]) * i / 30, y = a[2] + (a[3] - a[2]) * j / 30; if (polys(f.geometry).some(q => inRing(x, y, q[0]))) { n++; if (land(x, y)) k++; } } return n ? k / n : 0; };
    const f = fs2.length > 1 ? fs2.map(f => [share(f), f]).sort((a, b) => b[0] - a[0])[0][1] : fs2[0];
    const rings = polys(f.geometry).flatMap(p => p.map(r => px(m, r, 1))).filter(r => r.length > 3); out += rings.map(r => str(r, 1)).join('');
    const city = /, (Kreisfreie Stadt|Stadtkreis)$/.test(n) || ['Berlin', 'Hamburg'].includes(n);
    if (!city) {
      const key = 'kreis:' + slug(n); area(key, 'kreise', n.replace(/, Landkreis$/, '').replace(' (DE)', '').replace(/^Landkreis /, '').replace('a. Inn', 'am Inn').replace('a.d.', 'an der').replace('i.d. OPf.', 'in der Oberpfalz').replace('i. Fichtel', 'im Fichtel'), rings);
      const { lon, lat } = m.inv(areas[key].c[0] / m.w, areas[key].c[1] / m.h); areas[key].in = staaten.find(f => polys(f.geometry).some(p => inRing(lon, lat, p[0])))?.properties.name_de; if (!areas[key].in) console.error('Bundesland fehlt', n);
    }
  }
  let rest = ''; for (const f of world['countries-10m']) if (f.properties.name !== 'Germany') for (const p of polys(f.geometry)) if (p[0].some(([x, y]) => x > m.box[0] - 3 && x < m.box[2] + 3 && y > m.box[1] - 3 && y < m.box[3] + 3)) rest += str(px(m, p[0], 1), 1);
  svg('kreise', m, `<path d="${rest}" fill="#cfd3c0" stroke="#fff" stroke-width="1.5"/><path d="${out}" fill="#8dbb7c" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/>`);
}
function svg(name, m, body) { fs.writeFileSync(P('public/assets/maps', name + '.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" width="${m.w}" height="${m.h}"><rect width="100%" height="100%" fill="#a9d3e8"/>${body}</svg>`); }
// ---- Flüsse: [Name, Bezeichnungen im Datensatz, Filter für falsch zugeordnete Abschnitte] ----
const base = n => { const s = fs.readFileSync(P(`public/assets/maps/${n}.svg`), 'utf8'); return s.slice(s.indexOf('/>') + 2, s.lastIndexOf('</svg>')); };
const FLUSS = {
  flussde: { base: 'deutschland', files: ['ne_10m_rivers_lake_centerlines.json', 'ne_10m_rivers_europe.json'], list: [['Rhein', 'Rhein Rhin Rhine'], ['Donau', 'Donau Danube'], ['Elbe', 'Elbe'], ['Oder', 'Oder'], ['Weser', 'Weser', (x, y) => y > 51.42], ['Werra', 'Weser', (x, y) => y <= 51.42], ['Main', 'Main'], ['Mosel', 'Mosel'], ['Neckar', 'Neckar'], ['Isar', 'Isar'], ['Inn', 'Inn'], ['Ems', 'Ems'], ['Ruhr', 'Ruhr'], ['Saale', 'Saale'], ['Lausitzer Neiße', 'Lausitzer_Neiße'], ['Spree', 'Spree', (x, y) => x > 13.2 && y < 52.545], ['Havel', 'Spree', (x, y) => !(x > 13.2 && y < 52.545)], ['Aller', 'Aller', (x, y) => y > 52.7 || x > 10.05 && y > 52], ['Leine', 'Aller', (x, y) => !(y > 52.7 || x > 10.05 && y > 52)], ['Regnitz', 'Regnitz'], ['', 'Fulda Lippe Saar Unstrut Schwarze_Elster Weiße_Elster Zwickauer_Mulde Salzach Eger']] },
  flusseu: { base: 'europa', files: ['ne_50m_rivers_lake_centerlines.json'], list: [['Donau', 'Donau Danube'], ['Rhein', 'Rhein Rhin Rhine Waal Lek Nederrijn'], ['Elbe', 'Elbe'], ['Oder', 'Oder'], ['Weichsel', 'Vistula'], ['Dnepr', 'Dnipro Dnepre'], ['Don', 'Don'], ['Wolga', 'Volga'], ['Rhône', 'Rhône'], ['Loire', 'Loire'], ['Seine', 'Seine'], ['Garonne', 'Garonne'], ['Ebro', 'Ebro'], ['Tajo', 'Tajo Tejo'], ['Duero', 'Duero'], ['Po', 'Po'], ['Themse', 'Thames'], ['Theiß', 'Tisa Tisza'], ['Dnister', 'Dniester'], ['Düna', 'Daugava'], ['Drau', 'Drava']] },
  flusswelt: { base: 'welt', files: ['ne_50m_rivers_lake_centerlines.json'], list: [['Nil', 'Nile El_Bahr_el_Abyad Bahr_el_Jebel Victoria_Nile Albert_Nile Rosetta_Branch Damietta_Branch'], ['Amazonas', 'Amazonas Marañón Ucayali'], ['Kongo', 'Congo Lualaba'], ['Niger', 'Niger'], ['Sambesi', 'Zambezi'], ['Oranje', 'Orange'], ['Mississippi', 'Mississippi'], ['Missouri', 'Missouri'], ['Yukon', 'Yukon'], ['Mackenzie', 'Mackenzie'], ['Colorado', 'Colorado', (x, y) => x < -104 && y > 28], ['Rio Grande', 'Rio_Grande'], ['Sankt-Lorenz-Strom', 'St._Lawrence'], ['Paraná', 'Paraná'], ['Orinoco', 'Orinoco'], ['Ganges', 'Ganges'], ['Indus', 'Indus Shiquan'], ['Brahmaputra', 'Brahmaputra Yarlung Dihang'], ['Mekong', 'Mekong Lancang Za'], ['Jangtsekiang', 'Yangtze Chang_Jiang Jinsha Tongtian Tuotuo'], ['Gelber Fluss', 'Huang'], ['Lena', 'Lena'], ['Ob', 'Ob'], ['Jenissei', 'Yenisey Verkhniy_Yenisey'], ['Amur', 'Amur Heilong_Jiang'], ['Euphrat', 'Euphrates Firat Al_Furat'], ['Tigris', 'Tigris Dicle'], ['Murray', 'Murray'], ['Darling', 'Darling'], ['Wolga', 'Volga'], ['Donau', 'Donau Danube'], ['Ural', 'Ural']] },
};
for (const [mn, F] of Object.entries(FLUSS)) {
  const m = MAPS[mn], [x0, y0, x1, y1] = m.box, fs2 = F.files.flatMap(J); let all = '';
  for (const [name, keys, ok = () => true] of F.list) {
    const set = new Set(keys.split(' ').map(k => k.replaceAll('_', ' '))), segs = []; for (const f of fs2) { const n = f.properties.name_de || f.properties.name || ''; if (!set.has(n.replace(/\s+/g, ' '))) continue; if (n === 'Glan') continue; for (const l of lines(f.geometry)) { let cur = []; for (const p of l) { if (ok(p[0], p[1]) && p[0] > x0 - 1 && p[0] < x1 + 1 && p[1] > y0 - 1 && p[1] < y1 + 1) cur.push(p); else { if (cur.length > 1) segs.push(cur); cur = []; } } if (cur.length > 1) segs.push(cur); } }
    const rings = segs.map(s => px(m, s, .5)); if (name) area(`fluss:${mn}-${slug(name)}`, mn, name, rings, true); all += rings.filter(r => r.length > 1).map(r => str(r)).join('');
  }
  svg(mn, m, base(F.base) + `<path d="${all}" fill="none" stroke="#1f6fc4" stroke-width="${mn === 'flusswelt' ? 3 : 4}" stroke-linecap="round" stroke-linejoin="round"/>`);
}
// ---- Meere ----
const MEER = { europa: 'Nordsee|Ostsee|Mittelmeer:Mittelmeer,Balearen-Meer,Tyrrhenisches Meer,Ionisches Meer,Adriatisches Meer,Ägäisches Meer,Golfe du Lion,Alboran Sea,Ligurisches Meer,Ligurian Sea|Schwarzes Meer|Adriatisches Meer|Ägäisches Meer|Ionisches Meer|Tyrrhenisches Meer|Biskaya|Irische See|Ärmelkanal|Bottnischer Meerbusen|Finnischer Meerbusen|Europäisches Nordmeer',
  welt: 'Atlantischer Ozean:Atlantischer Ozean,Sargassosee,Golf von Guinea,Biskaya,Labradorsee|Pazifischer Ozean:Pazifischer Ozean,Philippinensee,Korallenmeer,Tasmansee,Golf von Alaska|Indischer Ozean:Indischer Ozean,Arabisches Meer,Golf von Bengalen,Lakkadivensee,Große Australische Bucht,Straße von Mosambik|Arktischer Ozean:Arktischer Ozean,Barentssee,Karasee,Laptewsee,Ostsibirische See,East Siberian Sea,Beaufortsee,Tschuktschensee,Grönlandsee|Karibisches Meer|Golf von Mexiko|Rotes Meer|Persischer Golf|Arabisches Meer|Golf von Bengalen|Südchinesisches Meer|Japanisches Meer|Kaspisches Meer|Hudson Bay|Beringmeer|Tasmansee|Korallenmeer|Golf von Guinea|Mittelmeer:Mittelmeer,Balearen-Meer,Tyrrhenisches Meer,Ionisches Meer,Adriatisches Meer,Ägäisches Meer' };
const marine = J('ne_50m_geography_marine_polys.json');
for (const [mn, l] of Object.entries(MEER)) for (const z of l.split('|')) {
  const m = MAPS[mn], [name, from = name] = z.split(':'), set = new Set(from.split(',')), hit = marine.filter(f => set.has(f.properties.name_de || f.properties.name)), key = `meer:${mn}-${slug(name)}`;
  const rings = hit.flatMap(f => polys(f.geometry)).flatMap(p => { const r = p[0], w = mn === 'welt' && r.some(q => q[0] < -170.5) ? 360 : 0; return w ? [px(m, r, .5, 0), px(m, r, .5, w)] : [px(m, r, .5)]; });
  area(key, mn, name, rings);
}
const n = p => Object.keys(areas).filter(k => k.startsWith(p)).length;
fs.writeFileSync(P('core/areas.js'), `// Erzeugt durch scripts/build-maps.mjs. Nur für den Server: Trefferflächen in Kartenpixeln.\nexport default ${JSON.stringify(areas)};\n`);
console.log(n('land:'), 'Länder,', n('kreis:'), 'Landkreise,', n('fluss:'), 'Flüsse,', n('meer:'), 'Meere');
