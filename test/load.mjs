// Lasttest: node test/load.mjs [Räume] [Spieler je Raum] [Fragen]   Ziel über BASE=https://… oder eigener Testserver
import { server, Browser, Client, room, hostOf, quiz, Q, sleep } from './lib.mjs';
const [R = 10, P = 50, N = 4] = process.argv.slice(2).map(Number), ext = process.env.BASE; const S = ext ? { base: ext, stop() {} } : await server();
const pct = (a, p) => { a = [...a].sort((x, y) => x - y); return a.length ? Math.round(a[Math.min(a.length - 1, Math.floor(a.length * p))]) : NaN; };
const lat = { join: [], question: [], ack: [], reveal: [] }; let fail = 0, wrong = 0;
await Promise.all(Array.from({ length: R }, async (_, r) => {
  const b = new Browser(S.base), id = await quiz(b, Array.from({ length: N }, () => ({ ...Q.truefalse, time: 30 }))), rm = await room(b, { quizId: id, settings: { board: false, maxPlayers: Math.min(100, P) } }), h = await hostOf(b, rm);
  const ps = await Promise.all(Array.from({ length: P }, async (_, i) => { await sleep(i * 20); const t = performance.now(), c = new Client(S.base, { t: 'join', code: rm.code, name: `S${i}`, avatar: 'fuchs' }); try { await c.until(c => c.me, 'join', 20000); lat.join.push(performance.now() - t); return c; } catch (e) { fail++; console.error(e.message); } }));
  const l = ps.filter(Boolean); await h.until(c => c.s.players.length === l.length, 'alle in der Lobby', 20000); h.host('start');
  for (let q = 0; q < N; q++) {
    let t0 = null; await Promise.all([h, ...l].map(async c => { await c.until(c => c.s.phase === 'question' && c.s.i === q, 'Frage', 20000); const t = performance.now(); t0 ??= t; lat.question.push(t - t0); })); await sleep(400);
    let last = 0; await Promise.all(l.map(async (c, i) => { await sleep(Math.random() * 1500); const t = performance.now(); last = Math.max(last, t); c.answer(i % 2); await c.until(c => c.me.answered || c.s.phase === 'reveal', 'Bestätigung', 20000); lat.ack.push(performance.now() - t); await c.until(c => c.s.phase === 'reveal' && c.s.i === q, 'Lösung', 20000); lat.reveal.push(performance.now() - last); if (c.me.last.correct !== (i % 2 === 0)) wrong++; }));
    h.host('next');
  }
  await Promise.all(l.map(c => c.phase('podium', null, 20000))); if (l[0].s.ranking.length !== l.length || l.some((c, i) => c.me.correct !== (i % 2 ? 0 : N))) wrong++; h.host('close'); await sleep(200); for (const c of [h, ...l]) c.close();
}));
console.log(`${R} Räume mit je ${P} Spielern, ${N} Fragen, ${R * P * N} Antworten`); console.log('Nicht verbunden:', fail, ' falsch gewertet:', wrong);
for (const [k, n] of [['join', 'Beitritt'], ['question', 'Versatz der Frage zwischen Geräten'], ['ack', 'Antwort bestätigt'], ['reveal', 'Lösung nach letzter Antwort']]) console.log(`${n}: Median ${pct(lat[k], .5)} ms, 95 % ${pct(lat[k], .95)} ms, höchstens ${pct(lat[k], 1)} ms`);
await S.stop(); process.exit(fail || wrong ? 1 : 0);
