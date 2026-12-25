// Version 5: Trefferflächen auf Karten, frische Fragen in jedem Spiel, Melodien raten und Landkarten-Jagd
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite'; import zlib from 'node:zlib'; import http from 'node:http';
import { server, Browser, room, hostOf, player, pick, sleep, quiz, Q } from './lib.mjs';
import seed from '../backend/seed.js'; import AREAS from '../core/areas.js'; import { MAPS } from '../core/geo.js'; import { sanitizeQuestion, grade, points, deviation } from '../core/questions.js'; import { sanitizeSettings } from '../core/settings.js';
let S; before(async () => { S = await server(); }); after(() => S.stop());
const N = () => new Browser(S.base), db = f => { const d = new DatabaseSync(path.join(S.dir, 'quizarena.db'), { readOnly: true }); try { return f(d); } finally { d.close(); } };
const at = (map, lon, lat) => { const [x, y] = MAPS[map].at(lon, lat); return { x: x / MAPS[map].w, y: y / MAPS[map].h }; }, q = area => sanitizeQuestion({ type: 'map', text: 'x', image: `/assets/maps/${AREAS[area].map}.svg`, area, maxKm: 1000 });
test('Jede Trefferfläche: der Zielpunkt trifft, jede Kartenfrage der Bibliothek passt zu ihrer Karte', () => {
  for (const k of Object.keys(AREAS)) { const z = q(k); assert.equal(z.area, k); assert.equal(grade(z, z.target).share, 1, k); }
  assert.equal(seed.library.filter(x => x.area?.startsWith('kreis:')).length, 294); assert.equal(seed.library.filter(x => x.pic).length, seed.library.filter(x => /^(Flagge|Umriss) und Karte$/.test(x.sub)).length);
});
test('Italien: überall im Land volle Punkte, egal wie schnell; daneben weniger; falsche Fläche wird verworfen', () => {
  const it = q('land:it'), s = sanitizeSettings({}); for (const [lon, lat] of [[9.2, 45.5], [12.5, 41.9], [16.5, 39.2], [14.2, 37.5], [9, 40]]) { const v = at('europa', lon, lat); assert.deepEqual(grade(it, v), { correct: true, share: 1 }); assert.equal(points(it, 1, 19000, 20000, s), 1000); }
  const wien = grade(it, at('europa', 16.4, 48.2)), oslo = grade(it, at('europa', 10.7, 59.9)); assert.equal(wien.correct, false); assert.ok(wien.share > .5 && wien.share <= .7); assert.equal(oslo.share, 0);
  assert.equal(sanitizeQuestion({ type: 'map', text: 'x', image: '/assets/maps/welt.svg', area: 'land:it' }).area, undefined); assert.equal(sanitizeQuestion({ type: 'map', text: 'x', image: '/assets/maps/welt.svg', area: '__proto__' }).area, undefined);
  assert.equal(deviation(q('kreis:harz'), at('kreise', 11.15, 51.79)), 0, 'Quedlinburg liegt im Landkreis Harz'); assert.ok(deviation(q('kreis:harz'), at('kreise', 11.57, 48.14)) > 300); assert.equal(deviation(q('fluss:flussde-rhein'), at('flussde', 6.96, 50.94)), 0, 'Köln liegt am Rhein');
});
const fragen = code => db(d => JSON.parse(d.prepare('SELECT data FROM rooms WHERE code=?').get(code).data)), play = async (b, body) => { const r = await room(b, body); await sleep(1100); return { r, d: fragen(r.code) }; };
const kern = x => JSON.stringify([x.text, x.image, x.pic, x.audio, x.area, x.word, x.expr, x.statement, x.sentence, x.events, x.pairs, x.items, x.colors]);
test('Fertige Quizze bringen bei jedem Spiel andere Fragen', async () => {
  const b = N(), all = []; for (let i = 0; i < 4; i++) { const { d } = await play(b, { quizId: 'start-geografie', settings: {} }); assert.equal(d.questions.length, 20); assert.ok(d.questions.every(x => x.category === 'geografie' && !x.lib)); all.push(...d.questions.map(kern)); }
  assert.equal(new Set(all).size, 80, 'keine Wiederholung in vier Spielen'); const { d } = await play(N(), { quizId: 'start-familienweihnacht', settings: {} }); assert.equal(d.questions[0].type, 'slide'); assert.equal(d.questions.length, 19);
  const alle = (await b.get('/api/quizzes?scope=public')).items.filter(z => z.id.startsWith('start-')); assert.equal(alle.length, 25); await Promise.all(alle.map(async (z, i) => { const { d } = await play(new Browser(S.base, `10.5.0.${i + 1}`), { quizId: z.id, settings: { mode: 'solo' } }); assert.equal(d.questions.length, z.count, z.id); }));
});
test('„Noch einmal“ zieht neu, eigene Quizze bleiben gleich, Fremde dürfen nicht', async () => {
  const b = N(), { r, d } = await play(b, { random: { categories: ['tiere'], count: 10 }, settings: {} }), one = d.questions.map(kern); assert.equal((await N().req('POST', `/api/rooms/${r.code}/reload`, { token: 'x', same: true })).status, 400);
  await b.post(`/api/rooms/${r.code}/reload`, { token: r.hostToken, same: true }); await sleep(1300); const two = fragen(r.code).questions; assert.ok(two.every(x => x.category === 'tiere')); assert.equal(two.filter(x => one.includes(kern(x))).length, 0);
  const id = await quiz(b, [Q.choice, Q.truefalse]), e = await play(b, { quizId: id, settings: {} }); assert.deepEqual(e.d.questions.map(x => x.text), [Q.choice.text, Q.truefalse.text]); await b.post(`/api/rooms/${e.r.code}/reload`, { token: e.r.hostToken, same: true }); await sleep(1300); assert.deepEqual(fragen(e.r.code).questions.map(x => x.text), [Q.choice.text, Q.truefalse.text]);
});
test('Gemischte Zufallsfragen verteilen sich auf alle Kategorien; Löschen vergisst die gesehenen Fragen', async () => {
  const b = N(), { d } = await play(b, { random: { count: 20 }, settings: {} }), n = {}; for (const x of d.questions) n[x.category] = (n[x.category] || 0) + 1; assert.equal(Object.keys(n).length, 9); assert.ok(Object.values(n).every(v => v === 2 || v === 3), JSON.stringify(n));
  const c = () => db(d => d.prepare('SELECT COUNT(*) n FROM seen').get().n), v = c(); await b.ok('DELETE', '/api/auth/account', {}); assert.equal(c(), v - 20);
});
test('Landkarten-Jagd und Melodien raten: Themen, Anzahl, Punkte, keine Lösung vor dem Ende', async () => {
  const b = N(), k = await play(b, { settings: { mode: 'maps' }, gen: { topics: ['landkreise'], count: 15 } }); assert.ok(k.d.questions.length === 15 && k.d.questions.every(x => x.area.startsWith('kreis:'))); const m = await play(b, { settings: { mode: 'maps' }, gen: { count: 12 } }); assert.equal(new Set(m.d.questions.map(x => x.sub)).size, 8);
  const { r, d } = await play(b, { settings: { mode: 'maps' }, gen: { topics: ['flaggen'], count: 5 } }), h = await hostOf(b, r), p = await player(S.base, r.code, 'Paul'), x = d.questions[0], name = AREAS[x.area].name; h.host('start'); await p.phase('question', 0); await h.phase('question', 0); await sleep(400);
  for (const c of [p, h]) { const raw = c.raw.join(''); assert.ok(!raw.includes(x.area) && !raw.includes(name) && !raw.includes('"target"'), 'Lösung zu früh'); assert.match(c.s.q.pic, /flags\/[0-9a-f]{12}\.svg/); }
  p.answer({ x: x.target.x, y: x.target.y }); await p.phase('reveal', 0); assert.equal(p.me.last.pts, 1000); assert.equal(p.me.last.correct, true); assert.equal(p.s.sol.area.name, name); assert.ok(p.s.sol.area.d.startsWith('M'));
  const l = await play(b, { settings: { mode: 'melody' }, gen: { topics: ['kinder', 'weihnachten'], count: 10 } }); assert.ok(l.d.questions.length === 10 && l.d.questions.every(x => x.type === 'audio' && /Kinder|Weihnachts/.test(x.sub))); assert.equal(new Set(l.d.questions.map(x => x.audio)).size, 10); for (const c of [h, p]) c.close();
});
test('Große Karten kommen gepackt an', async () => {
  const get = h => new Promise((res, rej) => http.get(S.base + '/assets/maps/kreise.svg', { headers: h }, r => { const l = []; r.on('data', x => l.push(x)); r.on('end', () => res({ h: r.headers, b: Buffer.concat(l) })); }).on('error', rej)), a = await get({}), z = await get({ 'accept-encoding': 'gzip' }); assert.equal(z.h['content-encoding'], 'gzip'); assert.ok(z.b.length < a.b.length / 3); assert.ok(zlib.gunzipSync(z.b).equals(a.b));
});
test('Umrisse und Eintippen: kein Ländername vor dem Ende, andere Schreibweisen zählen', async () => {
  const um = seed.library.filter(x => x.sub === 'Umrisse'), ein = seed.library.filter(x => x.sub === 'Land eintippen'); assert.ok(um.length > 150 && ein.length > 200); const ohne = q => sanitizeQuestion(q);
  for (const [id, v] of [['ut-us', 'usa'], ['ut-us', 'Amerika'], ['ut-nl', 'holland'], ['tc-zurich', 'die Schweiz'], ['tk-us', 'amerika']]) assert.equal(grade(ohne(seed.library.find(x => x.id === id)), v).correct, true, id + v); assert.equal(grade(ohne(seed.library.find(x => x.id === 'tc-mailand')), 'Spanien').correct, false);
  const b = N(), { r, d } = await play(b, { quizId: 'start-eintippen', settings: {} }), h = await hostOf(b, r), p = await player(S.base, r.code, 'Paul'), x = d.questions[0]; h.host('start'); await p.phase('question', 0); await h.phase('question', 0); await sleep(300);
  for (const c of [p, h]) assert.ok(!c.raw.join('').includes('"accepted"') && !c.raw.join('').includes(x.explanation)); p.answer(x.accepted[0].toLowerCase()); await p.phase('reveal', 0); assert.equal(p.me.last.correct, true); for (const c of [h, p]) c.close();
});
test('Eigene Fragen: anlegen, ändern, löschen, privat, spielen und dazumischen', async () => {
  const b = N(), f = N(); assert.deepEqual(await b.get('/api/own'), { id: null, items: [] }); assert.equal((await b.req('POST', '/api/own', { q: { type: 'choice', text: 'Leer', options: ['a', 'b'] } })).status, 400);
  let r; for (const k of ['choice', 'truefalse', 'estimate', 'text', 'order']) r = await b.post('/api/own', { q: { ...Q[k], id: undefined, text: 'Eigen ' + k } }); assert.equal(r.items.length, 5); assert.match(r.id, /^mf-/); assert.ok(r.items.every(x => !x.problem));
  const x = r.items.find(i => i.type === 'text'); r = await b.post('/api/own', { q: { ...x, text: 'Eigen neu' } }); assert.equal(r.items.length, 5); assert.ok(r.items.some(i => i.text === 'Eigen neu'));
  assert.equal((await f.req('GET', '/api/quizzes/' + r.id)).status, 404); assert.equal((await f.get('/api/own')).items.length, 0); assert.equal((await f.req('DELETE', '/api/own/' + x.id)).status, 404); assert.ok(!(await f.get('/api/quizzes?scope=public')).items.some(z => z.id === r.id));
  const nur = await play(b, { quizId: r.id, settings: {} }); assert.equal(nur.d.questions.length, 5); const eig = l => l.filter(q => q.text.startsWith('Eigen ')).length;
  const mix = await play(b, { random: { categories: ['tiere'], count: 10 }, mine: 3, settings: {} }); assert.equal(mix.d.questions.length, 13); assert.equal(eig(mix.d.questions), 3); const fremd = await play(f, { random: { categories: ['tiere'], count: 10 }, mine: 3, settings: {} }); assert.equal(eig(fremd.d.questions), 0);
  r = await b.ok('DELETE', '/api/own/' + x.id); assert.equal(r.items.length, 4); const [p, q] = await Promise.all([1, 2].map(i => b.post('/api/own', { q: { ...Q.choice, id: undefined, text: 'Gleichzeitig ' + i } }))); assert.ok(p && q); assert.equal((await b.get('/api/own')).items.length, 6);
});
