import { sanitizeQuestion, problem, TYPES, PUZZLES } from '../core/questions.js';
const COLS = ['typ', 'frage', 'antwort1', 'antwort2', 'antwort3', 'antwort4', 'antwort5', 'antwort6', 'richtig', 'zeit', 'punkte', 'bonus', 'erklaerung', 'quelle', 'schwierigkeit', 'kategorie', 'minimum', 'maximum', 'toleranz', 'einheit', 'bild', 'audio', 'video', 'ziel', 'antwort7', 'antwort8', 'antwort9', 'antwort10', 'antwort11', 'antwort12', 'inhalt', 'zusatz'];
// Felder, die keine eigene Spalte haben, stehen als JSON in „zusatz“.
const EXTRA = { multi: ['partial', 'maxPick'], order: ['partial'], estimate: ['decimals', 'year', 'speed', 'slider', 'step'], map: ['distance', 'maxKm', 'mapKm', 'speed'], uncover: ['effect'], text: ['ignoreCase'] };
const BASE = new Set(['id', 'type', 'text', 'image', 'audio', 'video', 'time', 'points', 'bonus', 'explanation', 'source', 'difficulty', 'category', 'sub']);
const TNAMES = { choice: 'multiple-choice', truefalse: 'richtig-falsch', multi: 'mehrfachauswahl', estimate: 'schaetzfrage', order: 'sortieren', text: 'texteingabe', image: 'bild', map: 'karte', audio: 'audio', video: 'video', poll: 'umfrage', decision: 'entscheidung', wordcloud: 'wortwolke', open: 'offen', scale: 'skala', slide: 'folie', uncover: 'bild-erkennen', letters: 'buchstabenpuzzle', spell: 'buchstabieren', jigsaw: 'bilderpuzzle', memory: 'memory', timeline: 'zeitstrahl', numsort: 'zahlen-sortieren', sentence: 'satz-bauen', connect: 'verbinden', cloze: 'lueckentext', crossword: 'kreuzwortraetsel', recall: 'gedaechtnis', math: 'rechenaufgabe', flag: 'flaggenpuzzle', error: 'fehler-finden' };
const BACK = Object.fromEntries(Object.entries(TNAMES).flatMap(([k, v]) => [[v, k], [k, k]]));
// Führende Formelzeichen werden entschärft, damit Tabellenprogramme nichts ausführen.
const cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return /[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
export const toCsv = rows => '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n') + '\r\n';
export function parseCsv(text) {
  text = text.replace(/^\ufeff/, '');
  const first = text.split('\n')[0], sep = [';', ',', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cur = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false; } else cur += c; }
    else if (c === '"' && !cur) inQ = true;
    else if (c === sep) { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
const n = s => { const x = parseFloat(String(s).trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return Number.isFinite(x) ? x : undefined; };
export function questionsFromCsv(text) {
  const rows = parseCsv(text); if (rows.length < 2) return [];
  const head = rows[0].map(h => h.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ /g, ''));
  if (!head.includes('frage')) throw new Error('Die Spalte „frage“ fehlt. Nutze am besten die CSV-Vorlage.');
  return rows.slice(1, 201).map(r => {
    const g = k => { const i = head.indexOf(k); let v = i < 0 ? '' : (r[i] || '').trim(); return /^'[=+\-@]/.test(v) ? v.slice(1) : v; };
    const tk = g('typ').toLowerCase().replace(/[ _]/g, '-').replace(/ä/g, 'ae').replace(/ü/g, 'ue'), type = BACK[tk] || 'choice', ok = g('richtig');
    const options = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => g('antwort' + i)).filter(Boolean);
    const q = { type, text: g('frage'), options, time: n(g('zeit')) ?? 30, points: n(g('punkte')) ?? undefined, bonus: /^(1|ja|true|x)$/i.test(g('bonus')), explanation: g('erklaerung'), source: g('quelle'), difficulty: { leicht: 1, mittel: 2, schwer: 3 }[g('schwierigkeit').toLowerCase()] || n(g('schwierigkeit')) || 2, category: g('kategorie').toLowerCase(), image: g('bild'), audio: g('audio'), video: g('video') };
    if (type === 'truefalse') q.correct = [/^(richtig|wahr|w|ja|true|1)$/i.test(ok) ? 0 : /^(falsch|f|nein|false|0|2)$/i.test(ok) ? 1 : -1];
    else if (TYPES[type].single || type === 'multi') q.correct = ok.split(/[,|/ ]+/).filter(Boolean).map(x => /^([1-9]|1[0-2])$/.test(x) ? +x - 1 : options.findIndex(o => o.toLowerCase() === x.toLowerCase())).concat(options.findIndex(o => o.toLowerCase() === ok.toLowerCase())).filter(i => i >= 0);
    if (type === 'estimate') Object.assign(q, { answer: n(ok), min: n(g('minimum')), max: n(g('maximum')), tolerance: n(g('toleranz')), unit: g('einheit') });
    if (type === 'text') q.accepted = ok.split('|');
    if (PUZZLES[type]) Object.assign(q, PUZZLES[type].from(g('inhalt')));
    try { const z = JSON.parse(g('zusatz') || '{}'); for (const [k, v] of Object.entries(z)) if (!BASE.has(k)) q[k] = v; } catch { /* unlesbarer Zusatz: Standardwerte */ }
    if (type === 'scale') q.max = n(g('maximum')) || 10;
    if (type === 'slide') q.body = g('erklaerung');
    if (type === 'map') { const [x, y, rr, ar] = g('ziel').split('/').map(Number); if (rr) q.target = { x, y, r: rr, ar: ar || 1 }; }
    return q;
  });
}
const extra = (q, P) => { const k = P ? Object.keys(q).filter(k => !BASE.has(k) && !P.skip.includes(k) && !['delay', 'asOf'].includes(k)) : EXTRA[q.type] || [], e = k.filter(k => q[k] !== undefined && q[k] !== '' && q[k] !== null); return e.length ? JSON.stringify(Object.fromEntries(e.map(k => [k, q[k]]))) : ''; };
export function questionsToCsv(qs) {
  return toCsv([COLS, ...qs.map(q => {
    const P = PUZZLES[q.type], o = q.options || [], ok = q.type === 'estimate' ? q.answer : q.type === 'text' ? q.accepted.join('|') : q.type === 'truefalse' ? ['richtig', 'falsch'][q.correct[0]] : q.correct ? q.correct.map(i => i + 1).join(',') : '';
    return [TNAMES[q.type], q.text, ...[0, 1, 2, 3, 4, 5].map(i => q.type === 'truefalse' ? '' : o[i]?.text), ok, q.time, q.points, q.bonus ? 'ja' : '', q.type === 'slide' ? q.body : q.explanation, q.source, ['', 'leicht', 'mittel', 'schwer'][q.difficulty], q.category, q.min, q.max, q.tolerance, q.unit, q.image, q.audio, q.video, q.target ? `${q.target.x}/${q.target.y}/${q.target.r}/${q.target.ar}` : '', ...[6, 7, 8, 9, 10, 11].map(i => o[i]?.text), P ? P.csv(q) : '', extra(q, P)];
  })]);
}
export const template = () => questionsToCsv([
  { type: 'choice', text: 'Was ist die Hauptstadt von Kanada?', options: ['Toronto', 'Ottawa', 'Vancouver', 'Montreal'], correct: [1], time: 20, points: 1000, explanation: 'Ottawa ist seit 1857 Hauptstadt.', difficulty: 2, category: 'geografie' },
  { type: 'truefalse', text: 'Der Dreißigjährige Krieg endete 1648.', correct: [0], time: 15, points: 1000, difficulty: 1, category: 'geschichte' },
  { type: 'multi', text: 'Welche dieser Länder grenzen an Deutschland?', options: ['Frankreich', 'Spanien', 'Polen', 'Österreich'], correct: [0, 2, 3], time: 30, points: 1000, difficulty: 1 },
  { type: 'estimate', text: 'Wie hoch ist der Mount Everest ungefähr?', answer: 8849, min: 0, max: 12000, tolerance: 800, unit: 'm', time: 30, points: 1000, difficulty: 2 },
  { type: 'order', text: 'Sortiere von früh nach spät.', options: ['Mauerbau', 'Mondlandung', 'Mauerfall'], time: 45, points: 1000, difficulty: 2 },
  { type: 'text', text: 'Wie heißt das Rentier mit der roten Nase?', accepted: ['Rudolph', 'Rudolf'], time: 30, points: 1000, difficulty: 1 },
  { type: 'letters', text: 'Wie heißt die Hauptstadt Deutschlands?', word: 'Berlin', time: 60, difficulty: 1 },
  { type: 'timeline', text: 'Ordne die Ereignisse.', events: [{ text: 'Westfälischer Frieden', year: 1648 }, { text: 'Französische Revolution', year: 1789 }, { text: 'Deutsche Wiedervereinigung', year: 1990 }], time: 60, difficulty: 2 },
  { type: 'connect', text: 'Welche Hauptstadt gehört zu welchem Land?', pairs: [{ a: 'Italien', b: 'Rom' }, { a: 'Spanien', b: 'Madrid' }, { a: 'Polen', b: 'Warschau' }], time: 60, difficulty: 1 },
  { type: 'cloze', text: 'Ergänze die Lücken.', cloze: 'Der [Rhein] fließt durch [Köln|Koeln].', time: 60, difficulty: 1 },
  { type: 'math', text: 'Rechne aus.', expr: '12 × 7 + 5', time: 45, difficulty: 1 },
  { type: 'poll', text: 'Was ist euer Lieblingsweihnachtsessen?', options: ['Kartoffelsalat und Würstchen', 'Weihnachtsgans', 'Raclette', 'Fondue'], time: 30, points: 0, difficulty: 1 },
  { type: 'wordcloud', text: 'Was verbindet ihr mit Weihnachten?', time: 45, points: 0, difficulty: 1 },
  { type: 'scale', text: 'Wie gut hat euch das Essen geschmeckt?', max: 10, time: 30, points: 0, difficulty: 1 },
].map(sanitizeQuestion));
export function gameToCsv(g) {
  const d = v => (v / 1000).toFixed(2).replace('.', ','), mc = (q, v) => v == null ? '' : typeof v === 'object' && !Array.isArray(v) ? `${v.x.toFixed(3)}/${v.y.toFixed(3)}` : q.options ? [].concat(v).map(i => q.options[i]).join(' > ') : v;
  const rows = [['Quiz', g.title], ['Datum', new Date(g.at).toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })], ['Teilnehmer', g.players.length], []];
  rows.push(['Platz', 'Name', 'Team', 'Punkte', 'Richtig', 'Falsch oder offen', 'Ø Antwortzeit (s)', ...g.questions.map((q, i) => `Frage ${i + 1}`)]);
  for (const p of g.players) rows.push([p.rank, p.name, p.team != null && g.teams ? g.teams.find(t => t.i === p.team)?.name : '', p.score, p.correct, p.wrong, d(p.avg), ...g.questions.map(q => { const l = p.log.find(l => l.i === q.i); return l ? mc(q.q, l.v) : ''; })]);
  rows.push([], ['Nr.', 'Frage', 'Antworten', 'Richtig', 'Falsch', 'Ohne Antwort', 'Ø Zeit (s)', 'Verteilung']);
  g.questions.forEach((q, i) => rows.push([i + 1, q.q.text, q.n, q.correct, q.wrong, q.none, d(q.n ? q.ms / q.n : 0), q.counts ? q.counts.map((c, k) => `${q.q.options[k]}: ${c}`).join(' | ') : (q.texts || q.values || []).join(' | ')]));
  return toCsv(rows);
}
export function review(list) { return list.slice(0, 200).map(r => { const q = sanitizeQuestion(r); return { q, problem: problem(q) }; }); }
