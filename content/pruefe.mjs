// Prüft Fragendateien in content/mehr: Format, Regeln und doppelte Fragen gegenüber allen anderen Dateien derselben Kategorie.
// Aufruf: node content/pruefe.mjs tiere-1 [weitere]   (Dateiname = Kategorie-Buchstabe/Zahl)
import fs from 'node:fs'; import { parseFile } from './parse.mjs'; import { sanitizeQuestion, problem } from '../core/questions.js';
const D = new URL('.', import.meta.url).pathname, STOP = new Set('der die das den dem des ein eine einer eines einem einen und oder in im am an auf zu zum zur von vom für mit bei ist sind war wurde wird welcher welche welches welchem welchen wie was wo wer wem wen man heißt nennt sich als hat es er sie nicht aus nach diese dieser dieses'.split(' '));
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ß ]+/g, ' ').trim(), words = s => new Set(norm(s).split(/\s+/).filter(w => w && !STOP.has(w)));
const ans = q => norm(q.type === 'truefalse' ? '' : q.options?.[q.correct?.[0] ?? 0]?.text ?? q.options?.[q.correct?.[0] ?? 0] ?? q.accepted?.[0] ?? q.answer ?? '');
const list = f => parseFile(f).out.map((q, i) => ({ q, i, f, t: norm(q.text), w: words(q.text), a: ans(q) }));
const same = (x, y) => { if (x.t === y.t && x.a === y.a) return true; if (x.a !== y.a || (x.q.type === 'truefalse') !== (y.q.type === 'truefalse')) return false; let n = 0; for (const w of x.w) if (y.w.has(w)) n++; return n / Math.max(1, Math.min(x.w.size, y.w.size)) >= .75 && n >= 2; };
let bad = 0; for (const name of process.argv.slice(2)) {
  const f = `${D}mehr/${name.replace(/\.txt$/, '')}.txt`, cat = name.split('-')[0], errs = [...parseFile(f).errors.map(String)], mine = list(f), others = [`${D}${cat}.txt`, ...fs.readdirSync(D + 'mehr').filter(x => x.startsWith(cat + '-') && !f.endsWith(x)).map(x => `${D}mehr/${x}`)].flatMap(list), sub = {}, typ = {}, dif = [0, 0, 0];
  mine.forEach((m, i) => { const q = m.q, p = problem(sanitizeQuestion(q)); if (p) errs.push(`${p}: ${q.text}`); if (!q.explanation) errs.push('Erklärung fehlt: ' + q.text); if (q.text.length > 200) errs.push('Frage zu lang: ' + q.text); const o = (q.options || []).map(z => z.text ?? z); if (new Set(o.map(norm)).size < o.length && !/\d/.test(o.join())) errs.push('gleiche Antworten: ' + q.text); if (o.some(z => z.length > 75)) errs.push('Antwort zu lang: ' + q.text);
    if (q.type === 'choice' && o.length > 2 && m.a.length > 3 && ` ${m.t} `.includes(` ${m.a} `)) errs.push('Lösung steht in der Frage: ' + q.text);
    const d = [...others, ...mine.slice(0, i)].find(y => same(m, y)); if (d) errs.push(`DOPPELT: „${q.text}“ wie „${d.q.text}“ (${d.f.split('/').pop()})`); sub[q.sub] = (sub[q.sub] || 0) + 1; typ[q.type] = (typ[q.type] || 0) + 1; dif[q.difficulty - 1]++; });
  bad += errs.length; console.log(`${name}: ${mine.length} Fragen, ${errs.length} Meldungen, leicht/mittel/schwer ${dif.join('/')}`, JSON.stringify(typ), JSON.stringify(sub)); errs.forEach(e => console.log('  -', e));
} process.exit(bad ? 1 : 0);
