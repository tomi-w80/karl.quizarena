// Fragetypen, Bereinigung, Bewertung. Läuft ohne Abhängigkeiten auf Node und Cloudflare Workers.
import { clean } from './moderation.js';
import { newId, mediaUrl, num, shuffle, normText, round } from './base.js';
import { PUZZLES } from './puzzles.js';
import { distanceKm, mapOf } from './geo.js';
import { areaFor, areaCenter, areaDistance } from './area-hit.js';
export { newId, mediaUrl, shuffle, normText, PUZZLES };

export const TYPES = {
  choice: { name: 'Multiple Choice', options: [2, 6], scored: true, single: true },
  truefalse: { name: 'Richtig oder falsch', options: [2, 2], scored: true, single: true },
  multi: { name: 'Mehrfachauswahl', options: [2, 12], scored: true },
  estimate: { name: 'Schätzfrage', scored: true },
  order: { name: 'Sortieren', options: [2, 8], scored: true },
  text: { name: 'Texteingabe', scored: true },
  image: { name: 'Bilderquiz', options: [2, 6], scored: true, single: true, needs: 'image' },
  map: { name: 'Kartenquiz', scored: true, needs: 'image' },
  audio: { name: 'Audioquiz', options: [2, 6], scored: true, single: true, needs: 'audio' },
  video: { name: 'Videoquiz', options: [2, 6], scored: true, single: true, needs: 'video' },
  uncover: { name: 'Bild erkennen', options: [2, 6], scored: true, single: true, needs: 'image' },
  letters: { name: 'Buchstabenpuzzle', scored: true, puzzle: true },
  spell: { name: 'Buchstabieren', scored: true, puzzle: true },
  jigsaw: { name: 'Bilderpuzzle', scored: true, puzzle: true },
  memory: { name: 'Memory', scored: true, puzzle: true },
  timeline: { name: 'Zeitstrahl', scored: true, puzzle: true },
  numsort: { name: 'Zahlen sortieren', scored: true, puzzle: true },
  sentence: { name: 'Satz bauen', scored: true, puzzle: true },
  connect: { name: 'Verbinden', scored: true, puzzle: true },
  cloze: { name: 'Lückentext', scored: true, puzzle: true },
  crossword: { name: 'Kreuzworträtsel', scored: true, puzzle: true },
  recall: { name: 'Gedächtnis', scored: true, puzzle: true },
  math: { name: 'Rechenaufgabe', scored: true, puzzle: true },
  flag: { name: 'Flaggenpuzzle', scored: true, puzzle: true },
  error: { name: 'Fehler finden', scored: true, puzzle: true },
  poll: { name: 'Umfrage', options: [2, 6] },
  decision: { name: 'Entscheidungsfrage', options: [2, 6] },
  wordcloud: { name: 'Wortwolke' },
  open: { name: 'Offene Frage' },
  scale: { name: 'Bewertungsskala' },
  slide: { name: 'Präsentationsfolie' },
};
export const isPuzzle = q => !!TYPES[q.type]?.puzzle;
export const isScored = q => !!TYPES[q.type]?.scored;

const digits = v => (String(v).split('.')[1] || '').length;

// Bringt beliebige Eingaben in die feste Struktur. Unvollständige Fragen bleiben (Entwurf) erhalten.
export function sanitizeQuestion(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const type = Object.hasOwn(TYPES, r.type) ? r.type : 'choice', T = TYPES[type];
  const q = {
    id: typeof r.id === 'string' && /^[a-z0-9]{6,20}$/.test(r.id) ? r.id : newId(), type,
    text: clean(r.text, type === 'slide' ? 200 : 300),
    image: mediaUrl(r.image), audio: mediaUrl(r.audio), video: mediaUrl(r.video),
    time: Math.round(num(r.time, 30, 0, 600)), points: Math.round(num(r.points, type === 'estimate' ? 2000 : 1000, 0, type === 'estimate' ? 2000 : 1000)), bonus: !!r.bonus,
    delay: Math.round(num(r.delay, 0, 0, 300)),
    explanation: clean(r.explanation, 600), source: clean(r.source, 300), asOf: clean(r.asOf, 20),
    difficulty: Math.round(num(r.difficulty, 2, 1, 3)), category: clean(r.category, 40), sub: clean(r.sub, 60),
  };
  if (q.time && q.time < 3) q.time = 3;
  if (T.options) {
    let o = (Array.isArray(r.options) ? r.options : []).slice(0, T.options[1]).map(x => typeof x === 'object' && x ? { text: clean(x.text, 120), image: mediaUrl(x.image) } : { text: clean(x, 120), image: '' });
    if (type === 'truefalse') o = [{ text: 'Richtig', image: '' }, { text: 'Falsch', image: '' }];
    while (o.length < T.options[0]) o.push({ text: '', image: '' });
    q.options = o;
  }
  if (T.single || type === 'multi') {
    const c = [...new Set((Array.isArray(r.correct) ? r.correct : []).filter(i => Number.isInteger(i) && i >= 0 && i < q.options.length))];
    q.correct = T.single ? c.slice(0, 1) : c.sort((a, b) => a - b);
  }
  if (type === 'multi' || type === 'order') q.partial = !!r.partial;
  if (type === 'multi') q.maxPick = Math.round(num(r.maxPick, 0, 0, 12));
  if (type === 'uncover') q.effect = ['tiles', 'blur', 'zoom'].includes(r.effect) ? r.effect : 'tiles';
  if (T.puzzle) Object.assign(q, PUZZLES[type].clean(r));
  if (type === 'estimate') {
    q.answer = num(r.answer, null); q.min = num(r.min, null); q.max = num(r.max, null); q.step = num(r.step, 1, 1e-6);
    // Fragen aus Version 1 kennen keine Nachkommastellen: aus Lösung und Schrittweite ableiten
    q.decimals = Math.round(num(r.decimals, Math.min(6, Math.max(digits(q.answer ?? 0), digits(q.step))), 0, 6)); q.year = r.year === true; q.speed = r.speed === true;
    q.tolerance = num(r.tolerance, 10, 0); q.unit = clean(r.unit, 20); q.slider = r.slider !== false;
  }
  if (type === 'text') { q.accepted = (Array.isArray(r.accepted) ? r.accepted : []).slice(0, 20).map(x => clean(x, 100)).filter(Boolean); q.ignoreCase = r.ignoreCase !== false; }
  if (type === 'map') {
    const t = r.target;
    q.target = t && typeof t === 'object' ? { x: num(t.x, .5, 0, 1), y: num(t.y, .5, 0, 1), r: num(t.r, .05, .005, .5), ar: num(t.ar, 1, .1, 10) } : null;
    q.distance = r.distance === true; q.maxKm = num(r.maxKm, 500, 1, 20000); q.mapKm = num(r.mapKm, 0, 0, 50000); q.speed = r.speed === true;
    q.pic = mediaUrl(r.pic); // Zusatzbild neben der Karte, zum Beispiel eine Flagge
    const a = areaFor(r.area, q.image); if (a) { q.area = r.area; q.target = areaCenter(a); q.distance = true; }
  }
  if (type === 'scale') { q.max = Math.round(num(r.max, 10, 2, 10)); q.minLabel = clean(r.minLabel, 40); q.maxLabel = clean(r.maxLabel, 40); }
  if (type === 'slide') { q.body = clean(r.body, 1200); }
  return q;
}
// Gibt eine verständliche Fehlermeldung oder null zurück.
export function problem(q) {
  const T = TYPES[q.type];
  if (!q.text && !(q.type === 'slide' && (q.body || q.image))) return 'Der Fragetext fehlt.';
  if (T.puzzle) return PUZZLES[q.type].problem(q);
  if (T.needs && !q[T.needs]) return { image: 'Es fehlt ein Bild.', audio: 'Es fehlt eine Audiodatei.', video: 'Es fehlt eine Videodatei.' }[T.needs];
  if (T.options) {
    if (q.options.some(o => !o.text && !o.image)) return 'Mindestens ein Antwortfeld ist leer.';
    if (!q.options.some(o => o.image) && new Set(q.options.map(o => o.text.toLowerCase())).size < q.options.length) return 'Zwei Antworten sind gleich.';
  }
  if (q.correct && !q.correct.length) return 'Es ist keine richtige Antwort markiert.';
  if (q.type === 'estimate') {
    if (q.answer === null) return 'Der richtige Wert fehlt.';
    if (q.min !== null && q.max !== null && q.max <= q.min) return 'Der größte Wert muss über dem kleinsten liegen.';
    if (!(q.tolerance > 0)) return 'Die maximale Abweichung muss größer als null sein.';
    if (q.min !== null && q.answer < q.min || q.max !== null && q.answer > q.max) return 'Der richtige Wert liegt außerhalb des Bereichs.';
  }
  if (q.type === 'text' && !q.accepted.length) return 'Es ist keine gültige Antwort hinterlegt.';
  if (q.type === 'map' && !q.target) return 'Der Zielbereich auf der Karte fehlt.';
  if (q.type === 'map' && q.distance && !mapOf(q.image) && !q.mapKm) return 'Gib an, wie viele Kilometer die Karte breit ist, oder nutze einen Zielbereich.';
  if (q.type === 'multi' && q.maxPick && q.maxPick >= q.options.length) return 'Die begrenzte Auswahl muss kleiner sein als die Zahl der Antworten.';
  return null;
}
// Prüft und normalisiert eine Spielerantwort (Indizes bereits in Originalreihenfolge). null = ungültig.
export function parseAnswer(q, v, key) {
  if (isPuzzle(q)) return PUZZLES[q.type].parse(q, v, key);
  const n = q.options?.length, idx = i => Number.isInteger(i) && i >= 0 && i < n;
  switch (q.type) {
    case 'choice': case 'truefalse': case 'image': case 'audio': case 'video': case 'uncover': case 'poll': case 'decision': return idx(v) ? v : null;
    case 'multi': return Array.isArray(v) && v.length && v.length <= (q.maxPick || n) && v.every(idx) && new Set(v).size === v.length ? [...v].sort((a, b) => a - b) : null;
    case 'order': return Array.isArray(v) && v.length === n && v.every(idx) && new Set(v).size === n ? v : null;
    case 'estimate': return typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e15 && (q.min === null || v >= q.min) && (q.max === null || v <= q.max) ? round(v, q.decimals) : null;
    case 'scale': return Number.isInteger(v) && v >= 1 && v <= q.max ? v : null;
    case 'text': { const s = clean(v, 100); return typeof v === 'string' && s ? s : null; }
    case 'wordcloud': { const s = clean(v, 30); return typeof v === 'string' && s ? s : null; }
    case 'open': { const s = clean(v, 300); return typeof v === 'string' && s ? s : null; }
    case 'map': return v && typeof v === 'object' && [v.x, v.y].every(c => typeof c === 'number' && c >= 0 && c <= 1) ? { x: v.x, y: v.y } : null;
  }
  return null;
}
// Abweichung einer Schätzung bzw. Entfernung in km; auf 9 Stellen gerundet, damit gleiche Abweichungen wirklich gleich sind
export const deviation = (q, v) => q.type === 'estimate' ? round(Math.abs(v - q.answer), 9) : q.type === 'map' && q.area ? round(areaDistance(q.area, v), 3) : q.type === 'map' && q.distance ? round(distanceKm(q, v, q.target), 3) : null;
// share: Anteil der Punkte 0..1, correct: gilt als richtige Antwort
export function grade(q, v) {
  if (!isScored(q)) return { correct: null, share: 0 };
  if (isPuzzle(q)) return PUZZLES[q.type].grade(q, v);
  let share = 0, correct = false;
  if (q.type === 'multi') {
    const hit = v.filter(i => q.correct.includes(i)).length, miss = v.length - hit;
    const need = Math.min(q.correct.length, q.maxPick || 99), bad = q.options.length - q.correct.length;
    correct = hit === need && !miss;
    // Alle falschen Antworten zusammen kosten so viel, wie alle richtigen bringen: Wahlloses Ankreuzen ergibt null.
    share = correct ? 1 : q.partial ? Math.max(0, hit / need - (miss ? miss / Math.min(bad, q.maxPick || 99) : 0)) : 0;
  } else if (q.type === 'order') {
    const ok = v.filter((x, i) => x === i).length;
    correct = ok === v.length; share = correct ? 1 : q.partial ? ok / v.length : 0;
  } else if (q.type === 'estimate') {
    share = Math.max(0, 1 - deviation(q, v) / q.tolerance); correct = share >= .5; // ab der Hälfte der Punkte zählt es als Treffer
  } else if (q.type === 'text') { correct = q.accepted.some(a => normText(a, q.ignoreCase) === normText(v, q.ignoreCase)); share = +correct; }
  else if (q.type === 'map' && q.area) { const d = deviation(q, v); correct = d === 0; share = correct ? 1 : Math.max(0, 1 - d / q.maxKm) * .7; } // daneben: höchstens 70 Prozent
  else if (q.type === 'map' && q.distance) { share = Math.max(0, 1 - deviation(q, v) / q.maxKm); correct = share >= .5; }
  else if (q.type === 'map') { correct = Math.hypot(v.x - q.target.x, (v.y - q.target.y) / q.target.ar) <= q.target.r; share = +correct; }
  else { correct = q.correct[0] === v; share = +correct; }
  return { correct, share };
}
export const MAX_POINTS = 2000;
export function points(q, share, ms, limitMs, s) {
  if (!isScored(q) || s.scoring === 'none' || share <= 0) return 0;
  let base = s.scoring === 'custom' ? s.customPoints : q.points;
  if (q.bonus) base *= 2;
  if (s.scoring === 'double') base *= 2;
  base = Math.min(q.points > 1000 ? 2 * MAX_POINTS : MAX_POINTS, base);
  const exact = q.type === 'estimate' || q.type === 'map' && q.distance; // Genauigkeit zählt, Tempo nur auf Wunsch
  const fast = (s.scoring === 'speed' || s.scoring === 'double') && limitMs > 0 && (!exact || q.speed) ? 1 - .5 * Math.min(1, Math.max(0, ms / limitMs)) : 1;
  return exact ? round(base * share * fast) : Math.round(base * share * fast);
}
export function sanitizeQuiz(raw) {
  const r = raw && typeof raw === 'object' ? raw : {}, seen = new Set();
  return {
    title: clean(r.title, 100), description: clean(r.description, 500), cover: mediaUrl(r.cover), category: clean(r.category, 40) || 'gemischt',
    difficulty: Math.round(num(r.difficulty, 2, 1, 3)), language: /^[a-z]{2}$/.test(r.language) ? r.language : 'de',
    theme: /^[a-z]{3,20}$/.test(r.theme) ? r.theme : 'standard', music: /^[a-z]{3,20}$/.test(r.music) ? r.music : 'auto',
    audience: clean(r.audience, 60), duration: Math.round(num(r.duration, 0, 0, 600)),
    questions: (Array.isArray(r.questions) ? r.questions : []).slice(0, 200).map(sanitizeQuestion).map(q => { if (seen.has(q.id)) q.id = newId(); seen.add(q.id); return q; }),
  };
}
export const estimateMinutes = qs => Math.max(1, Math.round(qs.reduce((a, q) => a + (q.type === 'slide' ? 12 : (q.time || 30) * .7 + 12), 0) / 60));
