import test from 'node:test'; import assert from 'node:assert/strict';
import { sanitizeQuestion as sq, grade, points, parseAnswer, problem, normText } from '../core/questions.js';
import { sanitizeSettings } from '../core/settings.js'; import { isBlocked } from '../core/moderation.js';
import seed from '../backend/seed.js'; import { Q } from './lib.mjs';
const S = x => sanitizeSettings({ ...x });
test('Punkte: Tempo, Richtigkeit, Bonus, Obergrenze', () => {
  const q = sq(Q.choice), b = sq({ ...Q.choice, bonus: true });
  assert.equal(points(q, 1, 0, 20000, S()), 1000); assert.equal(points(q, 1, 20000, 20000, S()), 500); assert.equal(points(q, 1, 10000, 20000, S()), 750);
  assert.equal(points(q, 1, 19000, 20000, S({ scoring: 'accuracy' })), 1000); assert.equal(points(b, 1, 0, 20000, S()), 2000); assert.equal(points(b, 1, 0, 20000, S({ scoring: 'double' })), 2000);
  assert.equal(points(q, 1, 0, 20000, S({ scoring: 'none' })), 0); assert.equal(points(q, 1, 5, 20000, S({ scoring: 'custom', customPoints: 300 })), 300); assert.equal(points(q, 0, 0, 20000, S()), 0);
  assert.equal(points(q, 1, 99999, 0, S()), 1000, 'ohne Zeitlimit zählt Tempo nicht'); assert.equal(points(sq(Q.poll), 1, 0, 20000, S()), 0);
});
test('Bewertung je Fragetyp', () => {
  const g = (k, v, x) => { const q = sq({ ...Q[k], ...x }); return grade(q, parseAnswer(q, v)); };
  assert.equal(g('multi', [3, 0, 2]).share, 1); assert.ok(Math.abs(g('multi', [0, 2]).share - 2 / 3) < 1e-9); assert.equal(g('multi', [0, 1]).share, 0); assert.equal(g('multi', [0, 2], { partial: false }).share, 0);
  assert.equal(g('estimate', 8849).share, 1); assert.ok(g('estimate', 8900).share > g('estimate', 9500).share); assert.equal(g('estimate', 5000).share, 0);
  assert.equal(g('order', [0, 1, 2]).correct, true); assert.ok(Math.abs(g('order', [0, 2, 1]).share - 1 / 3) < 1e-9);
  assert.equal(g('text', ' rudolf! ').correct, true); assert.equal(g('text', 'rudolf', { ignoreCase: false }).correct, false); assert.equal(g('text', 'Comet').correct, false);
  assert.equal(g('map', { x: .52, y: .41 }).correct, true); assert.equal(g('map', { x: .6, y: .4 }).correct, false); assert.equal(g('poll', 1).correct, null);
});
test('Ungültige Antworten werden verworfen', () => { for (const [k, v] of [['choice', 9], ['choice', '0'], ['choice', -1], ['multi', [0, 0]], ['multi', []], ['order', [0, 1]], ['estimate', NaN], ['estimate', '5'], ['scale', 11], ['scale', 1.5], ['map', { x: 2, y: 0 }], ['text', ''], ['text', { a: 1 }], ['open', null], ['slide', 1]]) assert.equal(parseAnswer(sq(Q[k]), v), null, k + JSON.stringify(v)); });
test('Unvollständige Fragen werden erkannt', () => { assert.match(problem(sq({ type: 'choice', text: 'x', options: ['a', 'b'] })), /richtige Antwort/); assert.match(problem(sq({ type: 'image', text: 'x', options: ['a', 'b'], correct: [0] })), /Bild/); assert.match(problem(sq({ ...Q.estimate, answer: 99999 })), /außerhalb/); for (const k in Q) assert.equal(problem(sq(Q[k])), null, k); });
test('Fremde Medienadressen und unbekannte Felder werden entfernt', () => { const q = sq({ ...Q.image, image: 'https://boese.example/x.png', evil: 1, __proto__: { a: 1 } }); assert.equal(q.image, ''); assert.equal(q.evil, undefined); assert.equal(sq({ image: 'javascript:alert(1)' }).image, ''); });
test('Schreibweisen', () => { assert.equal(normText('Müller-Straße.'), normText('mueller - strasse')); assert.equal(normText('Café'), 'cafe'); });
test('Namensfilter', () => { assert.ok(isBlocked('Hitler')); assert.ok(isBlocked('H1tler')); for (const n of ['Oma Erna', 'Mongolei', 'Anna', 'Dietrich', 'Assistent']) assert.ok(!isBlocked(n), n); });
test('Bibliothek: Umfang, Vollständigkeit, keine Lösung in Dateinamen', () => {
  const n = {}; for (const q of seed.library) n[q.category] = (n[q.category] || 0) + 1; const all = seed.library.length;
  assert.ok(all >= 10000, `${all} Fragen`); assert.equal(n.sport, undefined); assert.ok(n.geografie / all > .25 && n.musik / all > .15, JSON.stringify(n)); for (const k of ['geschichte', 'allgemeinwissen', 'tiere', 'filme', 'naturwissenschaften', 'raetsel']) assert.ok(n[k] / all > .07, k + n[k]); assert.ok(n.weihnachten >= 450);
  for (const q of seed.library) { assert.equal(problem(q), null, q.id); if (!q.id.startsWith('pz-')) assert.ok(q.explanation, 'Erklärung ' + q.id); assert.ok([1, 2, 3].includes(q.difficulty)); assert.ok(!q.image || /(flags|umrisse)\/[0-9a-f]{12}\.svg|maps\//.test(q.image), q.image); assert.ok(!q.audio || /audio\/[0-9a-f]{12}\.mp3/.test(q.audio)); }
  assert.equal(new Set(seed.library.map(q => JSON.stringify([q.text, q.image, q.pic, q.audio, q.area, q.options?.[0], q.pairs, q.events, q.word, q.sentence, q.statement, q.expr, q.items, q.colors]))).size, seed.library.length, 'keine doppelten Fragen');
});
