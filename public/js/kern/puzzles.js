// Puzzle-Fragetypen. Jeder Typ beschreibt: Bereinigung, Prüfung, Austeilen, Antwort lesen, Bewerten, Lösung.
// deal() trennt, was Spieler sehen dürfen (pub), von dem, was nur der Server weiß (key).
// parse() übersetzt die Eingabe in Begriffe der Originalfrage; sie wird erst mit der Auflösung an Spieler geschickt.
import { clean } from './clean.js';
import { num, int, mediaUrl, shuffle, shuffleUnlike, normText, list, yearText, round } from './base.js';

const isIdx = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
const uniq = v => { const a = v.filter(x => x !== null); return new Set(a).size === a.length; };
const slots = (v, len, n) => Array.isArray(v) && v.length === len && v.every(x => x === null || isIdx(x, n)) && uniq(v) && v.some(x => x !== null);
const full = (ok, share, partial = true) => ({ correct: ok, share: ok ? 1 : partial ? Math.min(.999999, Math.max(0, share)) : 0 });
export const upper = s => [...String(s)].map(c => c === 'ß' ? c : c.toLocaleUpperCase('de')).join('');
const side = x => typeof x === 'object' && x ? { text: clean(x.text, 80), image: mediaUrl(x.image) } : { text: clean(x, 80), image: '' };
const pairs = (r, max) => (Array.isArray(r) ? r : []).slice(0, max).map(p => ({ a: side(p?.a), b: side(p?.b) }));
const pairProblem = (l, min) => l.length < min ? `Es braucht mindestens ${min} Paare.` : l.some(p => !p.a.text && !p.a.image || !p.b.text && !p.b.image) ? 'Mindestens ein Paar ist unvollständig.' : null;
const label = s => s.text || 'Bild';
const same = (a, b) => a.text === b.text && a.image === b.image;
const splitPairs = s => String(s).split('|').map(x => { const i = x.indexOf('='); return { a: x.slice(0, i < 0 ? undefined : i).trim(), b: i < 0 ? '' : x.slice(i + 1).trim() }; });

export function levenshtein(a, b) {
  a = [...a]; b = [...b]; let row = b.map((_, i) => i + 1); row.unshift(0);
  a.forEach((x, i) => { let prev = i; row[0] = i + 1; b.forEach((y, j) => { const t = row[j + 1]; row[j + 1] = Math.min(t + 1, row[j] + 1, prev + (x === y ? 0 : 1)); prev = t; }); });
  return row[b.length];
}
// Längste Folge, die schon in der richtigen Reihenfolge steht: faire Teilpunkte auch bei verschobenen Karten
const inOrder = vals => { const best = []; vals.forEach((v, i) => { best[i] = 1 + Math.max(0, ...vals.slice(0, i).map((w, j) => w <= v ? best[j] : 0)); }); return Math.max(...best); };
const orderShare = vals => vals.length < 2 ? 1 : (inOrder(vals) - 1) / (vals.length - 1);

export function parseNumber(s) {
  s = clean(s, 30).replace(/−/g, '-').replace(/\s/g, ''); let m;
  if ((m = /^(-?\d+)\/(\d+)$/.exec(s))) return +m[2] ? m[1] / m[2] : null;
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?%?$/.test(s)) s = s.replace(/\./g, '');
  if ((m = /^(-?\d+(?:[.,]\d+)?)(%?)$/.exec(s))) return +m[1].replace(',', '.') / (m[2] ? 100 : 1);
  return null;
}
// Rechnet einen Ausdruck aus, ohne Programmcode auszuführen. Unlesbares ergibt null.
export function calc(src) {
  const t = clean(src, 80).replace(/[×·]/g, '*').replace(/[÷:]/g, '/').replace(/[−–]/g, '-').replace(/²/g, '^2').replace(/³/g, '^3').replace(/=.*$/, '').replace(/\s/g, '').replace(/,/g, '.'); let i = 0;
  const sum = () => { let x = prod(); while (t[i] === '+' || t[i] === '-') x = t[i++] === '+' ? x + prod() : x - prod(); return x; };
  const prod = () => { let x = unary(); while (t[i] === '*' || t[i] === '/') x = t[i++] === '*' ? x * unary() : x / unary(); return x; };
  const unary = () => t[i] === '-' ? (i++, -unary()) : pow();
  const pow = () => { const x = atom(); return t[i] === '^' ? (i++, x ** unary()) : x; };
  const atom = () => { if (t[i] === '√') { i++; return Math.sqrt(atom()); } if (t[i] === '(') { i++; const x = sum(); if (t[i++] !== ')') throw 0; return x; } const m = /^\d+(\.\d+)?/.exec(t.slice(i)); if (!m) throw 0; i += m[0].length; return +m[0]; };
  try { if (!t) return null; const x = sum(); return i === t.length && Number.isFinite(x) ? round(x, 6) : null; } catch { return null; }
}
export const gapsOf = s => { const parts = [], gaps = []; let last = 0; for (const m of String(s).matchAll(/\[([^\[\]]+)\]/g)) { parts.push(s.slice(last, m.index)); gaps.push(m[1].split('|').map(x => x.trim()).filter(Boolean)); last = m.index + m[0].length; } parts.push(String(s).slice(last)); return { parts, gaps }; };
export const wordsOf = s => clean(s, 300).split(/\s+/).filter(Boolean);

const LET = /[^\p{L}\d]/gu;
// Legt Wörter zu einem Gitter. Gleiche Eingabe ergibt immer dasselbe Gitter.
export function crossword(entries) {
  const words = entries.map((e, i) => ({ i, w: upper(e.word).replace(LET, '') })).filter(e => e.w.length > 1).sort((a, b) => b.w.length - a.w.length || a.i - b.i), g = new Map(), placed = [], K = (x, y) => x + ',' + y;
  const fits = (w, x, y, d) => { const dx = d ? 0 : 1, dy = d ? 1 : 0; let cross = 0; if (g.has(K(x - dx, y - dy)) || g.has(K(x + dx * w.length, y + dy * w.length))) return -1;
    for (let k = 0; k < w.length; k++) { const cx = x + dx * k, cy = y + dy * k, c = g.get(K(cx, cy)); if (c) { if (c.ch !== w[k] || c.dirs.has(d)) return -1; cross++; } else if (g.has(K(cx + dy, cy + dx)) || g.has(K(cx - dy, cy - dx))) return -1; } return cross; };
  const put = (e, x, y, d) => { for (let k = 0; k < e.w.length; k++) { const key = K(x + (d ? 0 : k), y + (d ? k : 0)), c = g.get(key); c ? c.dirs.add(d) : g.set(key, { ch: e.w[k], dirs: new Set([d]) }); } placed.push({ i: e.i, x, y, d, len: e.w.length }); };
  const box = () => { const p = [...g.keys()].map(k => k.split(',').map(Number)); return [Math.min(...p.map(a => a[0])), Math.min(...p.map(a => a[1])), Math.max(...p.map(a => a[0])), Math.max(...p.map(a => a[1]))]; };
  let rest = words;
  while (rest.length) {
    if (!g.size) { put(rest[0], 0, 0, 0); rest = rest.slice(1); continue; }
    let best = null; const [x0, y0, x1, y1] = box();
    for (const e of rest) for (const [key, c] of g) for (let k = 0; k < e.w.length; k++) if (e.w[k] === c.ch) for (const d of [0, 1]) {
      const [cx, cy] = key.split(',').map(Number), x = d ? cx : cx - k, y = d ? cy - k : cy, n = fits(e.w, x, y, d); if (n < 1) continue;
      const W = Math.max(x1, x + (d ? 0 : e.w.length - 1)) - Math.min(x0, x), H = Math.max(y1, y + (d ? e.w.length - 1 : 0)) - Math.min(y0, y), s = n * 40 - Math.max(W, H) * 3 - W * H * .1; if (!best || s > best.s) best = { s, e, x, y, d };
    }
    if (best) { put(best.e, best.x, best.y, best.d); rest = rest.filter(e => e !== best.e); } else { put(rest[0], x0, y1 + 2, 0); rest = rest.slice(1); } // kein gemeinsamer Buchstabe: eigene Zeile
  }
  if (!g.size) return { w: 0, h: 0, cells: [], letters: [], words: [] };
  const [x0, y0, x1, y1] = box(), cells = [...g].map(([k, c]) => { const [x, y] = k.split(',').map(Number); return { x: x - x0, y: y - y0, ch: c.ch }; }).sort((a, b) => a.y - b.y || a.x - b.x), at = (x, y) => cells.findIndex(c => c.x === x && c.y === y), starts = new Map();
  const ws = placed.map(p => ({ i: p.i, x: p.x - x0, y: p.y - y0, d: p.d, len: p.len })).sort((a, b) => a.y - b.y || a.x - b.x || a.d - b.d);
  for (const w of ws) { const k = K(w.x, w.y); if (!starts.has(k)) starts.set(k, starts.size + 1); w.no = starts.get(k); w.cells = Array.from({ length: w.len }, (_, k) => at(w.x + (w.d ? 0 : k), w.y + (w.d ? k : 0))); }
  return { w: x1 - x0 + 1, h: y1 - y0 + 1, cells: cells.map(({ x, y }) => [x, y]), letters: cells.map(c => c.ch), words: ws };
}
export const FLAG_COLORS = { schwarz: ['Schwarz', '#17171b'], rot: ['Rot', '#d2202f'], gold: ['Gold', '#ffce1f'], weiss: ['Weiß', '#ffffff'], blau: ['Blau', '#1c44a8'], gruen: ['Grün', '#138a45'], hellblau: ['Hellblau', '#6fb7ea'], orange: ['Orange', '#f28a1e'] };
export const FLAG_LAYOUTS = { h3: ['Drei Streifen quer', 3], v3: ['Drei Streifen hoch', 3], h2: ['Zwei Streifen quer', 2], v2: ['Zwei Streifen hoch', 2], nordic: ['Kreuz', 2], nordic3: ['Kreuz mit Rand', 3], disc: ['Kreis auf Fläche', 2] };
export const letterRows = w => clean(w, 40).split(/\s+/).filter(Boolean).map(x => [...upper(x)]);
const nice = x => { const p = 10 ** Math.floor(Math.log10(Math.max(1, x))); return x / p > 5 ? p : x / p > 2 ? p / 2 : p / 5; };
export function yearRange(q) {
  const y = q.events.map(e => e.year).filter(v => v != null); if (!y.length) return [0, 2000];
  const lo = Math.min(...y), hi = Math.max(...y), st = Math.max(1, Math.round(nice(Math.max(10, hi - lo) / 2))), pad = Math.max(5, (hi - lo) * .15);
  return [q.from ?? Math.floor((lo - pad) / st) * st, q.to ?? Math.ceil((hi + pad) / st) * st];
}

export const PUZZLES = {
  letters: {
    clean: r => ({ word: clean(r.word, 40).replace(/\n/g, ' '), extra: upper(clean(r.extra, 12).replace(/\s/g, '')), hint: clean(r.hint, 120), partial: r.partial === true }),
    problem: q => letterRows(q.word).flat().length < 2 ? 'Das Lösungswort braucht mindestens zwei Buchstaben.' : null,
    deal(q) { const rows = letterRows(q.word), all = rows.flat(), t = shuffleUnlike([...all, ...q.extra], x => x.slice(0, all.length).join('') === all.join('')); return { pub: { tiles: t, words: rows.map(r => r.length), hint: q.hint, partial: q.partial }, key: t }; },
    parse(q, v, key) { const n = letterRows(q.word).flat().length; return slots(v, n, key.length) ? v.map(i => i === null ? '·' : key[i]).join('') : null; },
    grade(q, a) { const s = letterRows(q.word).flat(), g = [...a], ok = s.filter((c, i) => c === g[i]).length; return full(ok === s.length, ok / s.length, q.partial); },
    sol: q => ({ words: letterRows(q.word).map(r => r.join('')) }), text: (q, a) => a, show: q => upper(q.word), csv: q => q.word, from: s => ({ word: s }), skip: ['word'],
  },
  spell: {
    clean: r => ({ word: clean(r.word, 60), accepted: list(r.accepted, 10, 60), ignoreCase: r.ignoreCase !== false, ignoreAccents: r.ignoreAccents === true, partial: r.partial === true, flash: int(r.flash, 0, 0, 30) }),
    problem: q => !q.word ? 'Das gesuchte Wort fehlt.' : null,
    deal: q => ({ pub: { ignoreCase: q.ignoreCase, accents: !q.ignoreAccents, partial: q.partial }, key: null }),
    before: q => q.flash ? { secs: q.flash, word: q.word } : null,
    parse(q, v) { const s = clean(v, 60); return typeof v === 'string' && s ? s : null; },
    norm(q, s) { s = clean(s, 60); if (q.ignoreCase) s = s.toLocaleLowerCase('de'); return q.ignoreAccents ? s.normalize('NFD').replace(/(?<![aouAOU])\u0308|[\u0300-\u0307\u0309-\u036f]/g, '').normalize('NFC') : s.normalize('NFC'); },
    fixes(q, a) { return Math.min(...[q.word, ...q.accepted].map(w => levenshtein(this.norm(q, w), this.norm(q, a)))); },
    grade(q, a) { const f = this.fixes(q, a), n = [...q.word].length; return full(f === 0, 1 - f * 2 / n, q.partial); },
    sol: q => ({ word: q.word, accepted: q.accepted }), text: (q, a) => a, show: q => q.word, csv: q => [q.word, ...q.accepted].join('|'), from: s => { const [w, ...a] = s.split('|'); return { word: w, accepted: a }; }, skip: ['word', 'accepted'],
  },
  jigsaw: { // Das Bild wird schon im Editor zerschnitten und verwürfelt gespeichert. Spieler erhalten nur den verwürfelten Bogen.
    clean(r) { const grid = int(r.grid, 3, 2, 5), n = grid * grid, k = Array.isArray(r.sheetKey) && r.sheetKey.length === n && r.sheetKey.every(i => isIdx(i, n)) && uniq(r.sheetKey) ? r.sheetKey : []; return { grid, sheet: k.length ? mediaUrl(r.sheet) : '', sheetKey: k, ratio: num(r.ratio, 1.5, .3, 3), partial: r.partial !== false, preview: r.preview === true }; },
    problem: q => !q.image ? 'Es fehlt ein Bild.' : !q.sheet ? 'Das Bild muss noch in Teile zerlegt werden.' : null,
    deal(q) { const o = shuffleUnlike(q.sheetKey.map((_, i) => i), x => x.some((c, p) => q.sheetKey[c] === p)); return { pub: { grid: q.grid, sheet: q.sheet, ratio: q.ratio, order: o, preview: q.preview ? q.image : '', partial: q.partial }, key: null }; },
    parse: (q, v) => Array.isArray(v) && v.length === q.sheetKey.length && v.every(i => isIdx(i, v.length)) && uniq(v) ? v.map(c => q.sheetKey[c]) : null,
    grade(q, a) { const ok = a.filter((p, i) => p === i).length; return full(ok === a.length, ok / a.length, q.partial); },
    sol: q => ({ image: q.image, grid: q.grid, ratio: q.ratio }), text: (q, a) => `${a.filter((p, i) => p === i).length} von ${a.length} Teilen richtig`, show: () => 'Vollständiges Bild', csv: () => '', from: () => ({}), skip: [],
  },
  memory: {
    clean: r => ({ pairs: pairs(r.pairs, 10) }), problem: q => pairProblem(q.pairs, 2),
    deal(q) { const cards = shuffle(q.pairs.flatMap((_, p) => [{ p, s: 'a' }, { p, s: 'b' }])); return { pub: { n: cards.length }, key: cards }; },
    parse: () => null,
    // Bis zum Doppelten der Paarzahl kosten Versuche nichts, danach je Versuch 5 %, höchstens die Hälfte.
    grade(q, a) { const n = q.pairs.length, eff = Math.max(.5, 1 - Math.max(0, a.tries - 2 * n) * .05); return { correct: a.found === n, share: a.found / n * eff }; },
    sol: q => ({ pairs: q.pairs }), text: (q, a) => `${a.found} von ${q.pairs.length} Paaren in ${a.tries} Versuchen`, show: q => q.pairs.map(p => `${label(p.a)} = ${label(p.b)}`).join(', '), csv: q => q.pairs.map(p => `${p.a.text} = ${p.b.text}`).join(' | '), from: s => ({ pairs: splitPairs(s) }), skip: ['pairs'],
  },
  timeline: {
    clean: r => ({ events: (Array.isArray(r.events) ? r.events : []).slice(0, 8).map(e => ({ text: clean(e?.text, 90), year: num(e?.year, null, -1e6, 1e5) === null ? null : int(e.year, 0, -1e6, 1e5) })), place: r.place === true, tolerance: num(r.tolerance, 100, 1, 1e6), from: r.from == null || r.from === '' ? null : int(r.from, null, -1e6, 1e5), to: r.to == null || r.to === '' ? null : int(r.to, null, -1e6, 1e5), partial: r.partial !== false }),
    problem(q) { if (q.events.length < 2) return 'Es braucht mindestens zwei Ereignisse.'; if (q.events.some(e => !e.text || e.year === null)) return 'Mindestens ein Ereignis hat keinen Text oder kein Jahr.'; if (q.events.some(e => e.year === 0)) return 'Ein Jahr 0 gibt es nicht. Auf 1 v. Chr. (-1) folgt das Jahr 1.'; const [a, b] = yearRange(q); return q.place && (b <= a || q.events.some(e => e.year < a || e.year > b)) ? 'Mindestens ein Jahr liegt außerhalb des Zeitstrahls.' : null; },
    deal(q) { const o = shuffleUnlike(q.events.map((_, i) => i), x => x.every((e, i) => !i || q.events[x[i - 1]].year <= q.events[e].year)), [from, to] = yearRange(q); return { pub: { items: o.map(i => q.events[i].text), place: q.place, ...(q.place ? { from, to } : {}) }, key: o }; },
    parse(q, v, key) { const n = key.length; if (!Array.isArray(v) || v.length !== n) return null; if (q.place) { if (!v.every(y => y === null || typeof y === 'number' && Number.isFinite(y) && Math.abs(y) <= 1e6) || v.every(y => y === null)) return null; const a = []; key.forEach((e, i) => { a[e] = v[i] === null ? null : Math.round(v[i]); }); return a; } return v.every(i => isIdx(i, n)) && uniq(v) ? v.map(i => key[i]) : null; },
    grade(q, a) { if (q.place) { const s = q.events.map((e, i) => a[i] === null ? 0 : Math.max(0, 1 - Math.abs(a[i] - e.year) / q.tolerance)), t = s.reduce((x, y) => x + y, 0) / s.length; return { correct: t >= .5, share: q.partial || t === 1 ? t : 0 }; } const s = orderShare(a.map(i => q.events[i].year)); return full(s === 1, s, q.partial); },
    sol(q) { const [from, to] = yearRange(q); return { events: q.events.map((e, i) => ({ ...e, i })).sort((a, b) => a.year - b.year), place: q.place, tolerance: q.tolerance, from, to }; },
    text: (q, a) => q.place ? q.events.map((e, i) => `${e.text}: ${a[i] === null ? 'offen' : yearText(a[i])}`).join(', ') : a.map(i => q.events[i].text).join(' > '), show: q => [...q.events].sort((a, b) => a.year - b.year).map(e => `${e.text} (${yearText(e.year)})`).join(', '),
    csv: q => q.events.map(e => `${e.text} = ${e.year}`).join(' | '), from: s => ({ events: splitPairs(s).map(p => ({ text: p.a, year: p.b })) }), skip: ['events'],
  },
  numsort: {
    clean: r => ({ numbers: list(r.numbers, 10, 16), desc: r.desc === true, partial: r.partial !== false }),
    problem: q => q.numbers.length < 3 ? 'Es braucht mindestens drei Zahlen.' : q.numbers.some(n => parseNumber(n) === null) ? 'Mindestens ein Eintrag ist keine Zahl. Erlaubt sind zum Beispiel 12, -3, 0,5, 3/4 und 20 %.' : null,
    vals: (q, a) => a.map(i => parseNumber(q.numbers[i]) * (q.desc ? -1 : 1)),
    deal(q) { const o = shuffleUnlike(q.numbers.map((_, i) => i), x => orderShare(this.vals(q, x)) === 1); return { pub: { tiles: o.map(i => q.numbers[i]), desc: q.desc }, key: o }; },
    parse: (q, v, key) => Array.isArray(v) && v.length === key.length && v.every(i => isIdx(i, key.length)) && uniq(v) ? v.map(i => key[i]) : null,
    grade(q, a) { const s = orderShare(this.vals(q, a)); return full(s === 1, s, q.partial); },
    sol(q) { return { tiles: [...q.numbers].sort((a, b) => (parseNumber(a) - parseNumber(b)) * (q.desc ? -1 : 1)), desc: q.desc }; }, text: (q, a) => a.map(i => q.numbers[i]).join(' > '), show(q) { return this.sol(q).tiles.join(q.desc ? ' > ' : ' < '); }, csv: q => q.numbers.join(' | '), from: s => ({ numbers: s.split('|') }), skip: ['numbers'],
  },
  sentence: {
    clean: r => ({ sentence: clean(r.sentence, 200).replace(/\n/g, ' '), accepted: list(r.accepted, 5, 200), extras: list(r.extras, 6, 30), partial: r.partial === true }),
    problem: q => wordsOf(q.sentence).length < 3 ? 'Der Satz braucht mindestens drei Wörter.' : null,
    deal(q) { const w = wordsOf(q.sentence), t = shuffleUnlike([...w, ...q.extras], x => x.join(' ').startsWith(q.sentence)); return { pub: { tiles: t, n: w.length }, key: t }; },
    parse: (q, v, key) => Array.isArray(v) && v.length && v.length <= key.length && v.every(i => isIdx(i, key.length)) && uniq(v) ? v.map(i => key[i]).join(' ') : null,
    grade(q, a) { const n = s => wordsOf(s).join(' '), all = [q.sentence, ...q.accepted]; if (all.some(s => n(s) === a)) return { correct: true, share: 1 }; const g = a.split(' '); return full(false, Math.max(...all.map(s => { const w = wordsOf(s); return w.filter((x, i) => x === g[i]).length / Math.max(w.length, g.length); })), q.partial); },
    sol: q => ({ sentence: q.sentence, accepted: q.accepted }), text: (q, a) => a, show: q => q.sentence, csv: q => [q.sentence, ...q.accepted].join(' | '), from: s => { const [w, ...a] = s.split('|'); return { sentence: w, accepted: a }; }, skip: ['sentence', 'accepted'],
  },
  connect: {
    clean: r => ({ pairs: pairs(r.pairs, 8), partial: r.partial !== false }), problem: q => pairProblem(q.pairs, 2),
    deal(q) { const i = q.pairs.map((_, k) => k), l = shuffle(i), r = shuffleUnlike(i, x => x.every((y, k) => y === l[k])); return { pub: { left: l.map(k => q.pairs[k].a), right: r.map(k => q.pairs[k].b) }, key: { l, r } }; },
    parse(q, v, key) { if (!slots(v, key.l.length, key.l.length)) return null; const a = []; key.l.forEach((o, i) => { a[o] = v[i] === null ? null : key.r[v[i]]; }); return a; },
    ok: (q, i, x) => x !== null && (x === i || same(q.pairs[x].b, q.pairs[i].b)),
    grade(q, a) { const n = a.filter((x, i) => this.ok(q, i, x)).length; return full(n === a.length, n / a.length, q.partial); },
    sol: q => ({ pairs: q.pairs }), text: (q, a) => a.map((x, i) => `${label(q.pairs[i].a)} = ${x === null ? 'offen' : label(q.pairs[x].b)}`).join(', '), show: q => q.pairs.map(p => `${label(p.a)} = ${label(p.b)}`).join(', '), csv: q => q.pairs.map(p => `${p.a.text} = ${p.b.text}`).join(' | '), from: s => ({ pairs: splitPairs(s) }), skip: ['pairs'],
  },
  cloze: {
    clean: r => ({ cloze: clean(r.cloze, 600), bank: r.bank === true, extras: list(r.extras, 8, 40), ignoreCase: r.ignoreCase !== false, partial: r.partial !== false }),
    problem(q) { const g = gapsOf(q.cloze).gaps; return !g.length ? 'Setze mindestens ein Wort in eckige Klammern, damit eine Lücke entsteht.' : g.length > 12 ? 'Es sind höchstens zwölf Lücken möglich.' : g.some(x => !x.length) ? 'Eine Lücke ist leer.' : null; },
    deal(q) { const { parts, gaps } = gapsOf(q.cloze), bank = q.bank ? shuffleUnlike([...gaps.map(g => g[0]), ...q.extras], x => gaps.length > 1 && gaps.every((g, i) => g[0] === x[i])) : null; return { pub: { parts, n: gaps.length, bank }, key: bank }; },
    parse(q, v, key) { const n = gapsOf(q.cloze).gaps.length; if (key) return slots(v, n, key.length) ? v.map(i => i === null ? '' : key[i]) : null; if (!Array.isArray(v) || v.length !== n || !v.every(s => typeof s === 'string')) return null; const a = v.map(s => clean(s, 60)); return a.some(Boolean) ? a : null; },
    ok: (q, g, s) => !!s && g.some(x => normText(x, q.ignoreCase) === normText(s, q.ignoreCase)),
    grade(q, a) { const g = gapsOf(q.cloze).gaps, n = g.filter((x, i) => this.ok(q, x, a[i])).length; return full(n === g.length, n / g.length, q.partial); },
    sol(q) { return gapsOf(q.cloze); }, marks(q, a) { return gapsOf(q.cloze).gaps.map((g, i) => this.ok(q, g, a[i])); }, text: (q, a) => a.map(x => x || 'offen').join(', '), show: q => gapsOf(q.cloze).gaps.map(g => g[0]).join(', '), csv: q => q.cloze, from: s => ({ cloze: s }), skip: ['cloze'],
  },
  crossword: {
    clean: r => ({ entries: (Array.isArray(r.entries) ? r.entries : []).slice(0, 12).map(e => ({ word: upper(clean(e?.word, 16)).replace(LET, ''), clue: clean(e?.clue, 140) })), partial: r.partial !== false }),
    problem(q) { return q.entries.length < 2 ? 'Es braucht mindestens zwei Wörter.' : q.entries.some(e => e.word.length < 2 || !e.clue) ? 'Mindestens ein Wort oder Hinweis fehlt.' : new Set(q.entries.map(e => e.word)).size < q.entries.length ? 'Zwei Wörter sind gleich.' : null; },
    deal(q) { const g = crossword(q.entries); return { pub: { w: g.w, h: g.h, cells: g.cells, words: g.words.map(w => ({ no: w.no, d: w.d, cells: w.cells, clue: q.entries[w.i].clue })) }, key: null }; },
    parse(q, v) { const n = crossword(q.entries).cells.length; if (!Array.isArray(v) || v.length !== n || !v.every(s => typeof s === 'string' && [...s].length <= 1)) return null; const a = v.map(s => upper(s) || '·').join(''); return /[^·]/.test(a) ? a : null; },
    grade(q, a) { const g = crossword(q.entries), c = [...a], n = g.words.filter(w => w.cells.every(i => c[i] === g.letters[i])).length; return full(n === g.words.length, n / g.words.length, q.partial); },
    sol(q) { const g = crossword(q.entries); return { w: g.w, h: g.h, cells: g.cells, letters: g.letters, words: g.words.map(w => ({ no: w.no, d: w.d, cells: w.cells, clue: q.entries[w.i].clue, word: q.entries[w.i].word })) }; },
    text(q, a) { const g = crossword(q.entries), c = [...a]; return g.words.map(w => w.cells.map(i => c[i]).join('')).join(', '); }, show: q => q.entries.map(e => e.word).join(', '), csv: q => q.entries.map(e => `${e.word} = ${e.clue}`).join(' | '), from: s => ({ entries: splitPairs(s).map(p => ({ word: p.a, clue: p.b })) }), skip: ['entries'],
  },
  recall: {
    clean: r => ({ items: list(r.items, 12, 30), extras: list(r.extras, 12, 30), secs: int(r.secs, 8, 3, 60), partial: r.partial !== false }),
    problem: q => q.items.length < 2 ? 'Es braucht mindestens zwei Dinge zum Einprägen.' : !q.extras.length ? 'Es braucht mindestens einen falschen Begriff zur Ablenkung.' : new Set([...q.items, ...q.extras].map(s => s.toLowerCase())).size < q.items.length + q.extras.length ? 'Ein Begriff kommt doppelt vor.' : null,
    deal(q) { const p = shuffle([...q.items, ...q.extras]); return { pub: { pool: p, n: q.items.length }, key: p }; }, before: q => ({ secs: q.secs, items: q.items }),
    parse: (q, v, key) => Array.isArray(v) && v.length && v.length <= q.items.length && v.every(i => isIdx(i, key.length)) && uniq(v) ? v.map(i => key[i]) : null,
    grade(q, a) { const hit = a.filter(x => q.items.includes(x)).length, miss = a.length - hit; return full(hit === q.items.length && !miss, (hit - miss) / q.items.length, q.partial); },
    sol: q => ({ items: q.items, extras: q.extras }), text: (q, a) => a.join(', '), show: q => q.items.join(', '), csv: q => q.items.join(' | '), from: s => ({ items: s.split('|') }), skip: ['items'],
  },
  math: {
    clean(r) { const expr = clean(r.expr, 80), own = r.answer == null || r.answer === '' || r.auto === true ? null : num(r.answer, null), auto = calc(expr); return { expr, answer: own ?? auto, auto: own === null, decimals: int(r.decimals, 0, 0, 4) }; },
    problem: q => !q.expr ? 'Die Rechenaufgabe fehlt.' : q.answer === null ? 'Das Ergebnis lässt sich nicht ausrechnen. Trage es von Hand ein.' : null,
    deal: q => ({ pub: { expr: q.expr, decimals: q.decimals, neg: true }, key: null }), parse: (q, v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e15 ? round(v, 6) : null,
    grade(q, a) { const ok = Math.abs(a - round(q.answer, q.decimals)) < 1e-9 || Math.abs(a - q.answer) < 1e-6; return { correct: ok, share: +ok }; },
    sol: q => ({ expr: q.expr, answer: round(q.answer, q.decimals) }), text: (q, a) => String(a).replace('.', ','), show: q => String(round(q.answer, q.decimals)).replace('.', ','), csv: q => q.expr, from: s => ({ expr: s }), skip: ['expr'],
  },
  flag: {
    clean(r) { const layout = Object.hasOwn(FLAG_LAYOUTS, r.layout) ? r.layout : 'h3', ok = c => Object.hasOwn(FLAG_COLORS, c); return { layout, colors: Array.from({ length: FLAG_LAYOUTS[layout][1] }, (_, i) => ok(r.colors?.[i]) ? r.colors[i] : ''), extras: [...new Set((Array.isArray(r.extras) ? r.extras : []).filter(ok))], partial: r.partial === true }; },
    problem: q => q.colors.some(c => !c) ? 'Mindestens ein Feld der Flagge hat noch keine Farbe.' : null,
    deal(q) { const have = new Set([...q.colors, ...q.extras]); for (const c of shuffle(Object.keys(FLAG_COLORS))) if (have.size < 5) have.add(c); return { pub: { layout: q.layout, n: q.colors.length, palette: Object.keys(FLAG_COLORS).filter(c => have.has(c)) }, key: null }; },
    parse: (q, v) => Array.isArray(v) && v.length === q.colors.length && v.every(c => c === null || Object.hasOwn(FLAG_COLORS, c)) && v.some(Boolean) ? v : null,
    grade(q, a) { const n = q.colors.filter((c, i) => c === a[i]).length; return full(n === a.length, n / a.length, q.partial); },
    sol: q => ({ layout: q.layout, colors: q.colors }), text: (q, a) => a.map(c => c ? FLAG_COLORS[c][0] : 'offen').join(', '), show(q) { return this.text(q, q.colors); }, csv: q => `${q.layout}: ${q.colors.join(', ')}`, from: s => { const [l, c = ''] = s.split(':'); return { layout: l.trim(), colors: c.split(',').map(x => x.trim()) }; }, skip: ['layout', 'colors'],
  },
  error: {
    clean(r) { const statement = clean(r.statement, 300).replace(/\n/g, ' '), n = wordsOf(statement).length; return { statement, wrong: [...new Set((Array.isArray(r.wrong) ? r.wrong : []).filter(i => isIdx(i, n)))].sort((a, b) => a - b).slice(0, 4), fix: clean(r.fix, 300), partial: r.partial !== false }; },
    problem: q => wordsOf(q.statement).length < 3 ? 'Die Aussage braucht mindestens drei Wörter.' : !q.wrong.length ? 'Tippe das falsche Wort in der Aussage an.' : !q.fix ? 'Die richtige Aussage fehlt.' : null,
    deal: q => ({ pub: { words: wordsOf(q.statement), n: q.wrong.length }, key: null }), parse: (q, v) => Array.isArray(v) && v.length && v.length <= q.wrong.length && v.every(i => isIdx(i, wordsOf(q.statement).length)) && uniq(v) ? [...v].sort((a, b) => a - b) : null,
    grade(q, a) { const n = a.filter(i => q.wrong.includes(i)).length; return full(n === q.wrong.length, n / q.wrong.length, q.partial); },
    sol: q => ({ words: wordsOf(q.statement), wrong: q.wrong, fix: q.fix }), text: (q, a) => a.map(i => wordsOf(q.statement)[i]).join(', '), show: q => q.fix, csv: q => wordsOf(q.statement).map((w, i) => q.wrong.includes(i) ? `*${w}*` : w).join(' ') + ' | ' + q.fix, from: s => { const [a, b = ''] = s.split('|'), w = wordsOf(a); return { statement: w.map(x => x.replace(/^\*|\*$/g, '')).join(' '), wrong: w.flatMap((x, i) => /^\*.*\*$/.test(x) ? [i] : []), fix: b }; }, skip: ['statement', 'wrong', 'fix'],
  },
};
