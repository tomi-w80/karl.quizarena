// Liest die kompakten Fragendateien (*.txt). Aufruf zum Prüfen: node content/parse.mjs content/geografie.txt
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function parseLine(line, category) {
  const p = line.split('|').map(s => s.trim());
  if (p.length < 5) throw new Error(`nur ${p.length} Felder`);
  const [sub, diff, text, ans, explanation, asOf = '', img = ''] = p;
  if (!/^[123]$/.test(diff)) throw new Error('Schwierigkeit muss 1-3 sein');
  if (!sub || !text || !ans || !explanation) throw new Error('leeres Pflichtfeld');
  if (text.length > 200) throw new Error('Frage länger als 200 Zeichen');
  if (explanation.length > 400) throw new Error('Erklärung länger als 400 Zeichen');
  const q = { sub, difficulty: +diff, text, explanation, category, source: '' };
  if (asOf) q.asOf = asOf;
  if (img) {
    const m = img.match(/^flag:([a-z]{2}(-[a-z]{3})?)$/);
    if (!m) throw new Error('unbekanntes Bild ' + img);
    q.image = `/assets/flags/${m[1]}.svg`;
  }
  const parts = s => s.split(';;').map(x => x.trim());
  if (ans === 'W' || ans === 'F') Object.assign(q, { type: 'truefalse', options: ['Richtig', 'Falsch'], correct: [ans === 'W' ? 0 : 1] });
  else if (ans[0] === '~') {
    const [a, min, max, tol, unit = ''] = parts(ans.slice(1));
    const n = [a, min, max, tol].map(Number);
    if (n.some(Number.isNaN) || n[0] < n[1] || n[0] > n[2] || n[3] <= 0) throw new Error('Schätzfrage ungültig');
    Object.assign(q, { type: 'estimate', answer: n[0], min: n[1], max: n[2], tolerance: n[3], unit });
  } else if (ans[0] === '>') Object.assign(q, { type: 'order', options: parts(ans.slice(1)) });
  else if (ans[0] === '=') Object.assign(q, { type: 'text', accepted: parts(ans.slice(1)), ignoreCase: true });
  else if (/^[+-]/.test(ans) && ans.includes(';;')) {
    const o = parts(ans);
    if (o.some(x => !/^[+-]/.test(x))) throw new Error('Mehrfachauswahl braucht +/- vor jeder Antwort');
    Object.assign(q, { type: 'multi', options: o.map(x => x.slice(1)), correct: o.flatMap((x, i) => x[0] === '+' ? [i] : []) });
    if (!q.correct.length || q.correct.length === o.length) throw new Error('Mehrfachauswahl ohne richtige/falsche');
  } else Object.assign(q, { type: img ? 'image' : 'choice', options: parts(ans), correct: [0] });
  if (q.options) {
    if (q.options.length < 2 || q.options.length > 6) throw new Error('2-6 Antworten nötig');
    if (new Set(q.options.map(o => o.toLowerCase())).size !== q.options.length) throw new Error('doppelte Antwort');
    if (q.options.some(o => !o || o.length > 80)) throw new Error('Antwort leer oder über 80 Zeichen');
  }
  return q;
}
export function parseFile(file) {
  const category = path.basename(file, '.txt'), out = [], errors = [], seen = new Set();
  fs.readFileSync(file, 'utf8').split('\n').forEach((l, i) => {
    if (!l.trim() || l.startsWith('#')) return;
    try {
      const q = parseLine(l, category);
      const k = q.text.toLowerCase() + (q.image || '');
      if (seen.has(k)) throw new Error('doppelte Frage');
      seen.add(k); out.push(q);
    } catch (e) { errors.push(`Zeile ${i + 1}: ${e.message}`); }
  });
  return { out, errors };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const f of process.argv.slice(2)) {
  const { out, errors } = parseFile(f), c = (k) => out.reduce((a, q) => (a[q[k]] = (a[q[k]] || 0) + 1, a), {});
  console.log(f, out.length, 'Fragen', c('type'), 'Schwierigkeit', c('difficulty'), c('sub'));
  errors.forEach(e => console.log('  FEHLER', e));
}
