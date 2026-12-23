import test from 'node:test'; import assert from 'node:assert/strict';
import { server, Browser, Client, room, hostOf, player, pick, Q, quiz, sleep } from './lib.mjs';
let S, B; test.before(async () => { S = await server(); B = new Browser(S.base); }); test.after(() => S.stop());
const go = async (h, cs = []) => { h.host('start'); await Promise.all([h, ...cs].map(c => c.until(c => c.s.phase === 'question' || c.s.phase === 'slide', 'Start'))); };
const settle = () => sleep(400); // Freigabe der Antworten abwarten
const next = async (h, cs, i) => { h.host('next'); if (i != null) await Promise.all([h, ...cs].map(c => c.until(c => c.s.i === i && ['question', 'slide'].includes(c.s.phase), 'Frage ' + i))); await settle(); };

test('Verbindungsabbruch: Name, Punkte und Antwort bleiben; Neustart des Servers', async () => {
  const id = await quiz(B, [Q.choice, { ...Q.truefalse, time: 60 }, Q.poll]), r = await room(B, { quizId: id, settings: { board: false } }); let h = await hostOf(B, r), a = await player(S.base, r.code, 'Anna'), b = await player(S.base, r.code, 'Ben'); const tok = a.joined.token; await go(h, [a, b]); await settle();
  a.answer(pick(a, 'Ottawa')); await a.answered(); a.ws.terminate(); let a2 = new Client(S.base, { t: 'resume', code: r.code, token: tok }); await a2.until(c => c.me); assert.equal(a2.me.name, 'Anna'); assert.equal(a2.me.answered, true); a2.answer(0); await a2.err('dup');
  h.ws.terminate(); await b.until(c => !c.s.hostOn, 'Gastgeber weg'); b.answer(pick(b, 'Toronto')); await b.phase('reveal', 0); assert.ok(a2.me.score > 500 || (await a2.phase('reveal', 0), a2.me.score > 500)); const sc = a2.me.score;
  h = await hostOf(B, r); assert.equal(h.s.phase, 'reveal'); await next(h, [a2, b], 1); b.answer(0); await b.answered(); await S.restart(); h = await hostOf(B, r); a2 = new Client(S.base, { t: 'resume', code: r.code, token: tok }); await a2.until(c => c.me); assert.equal(a2.s.phase, 'question'); assert.equal(a2.me.score, sc); assert.equal(h.s.count, 1, 'Bens Antwort überlebt den Neustart');
  const x = new Client(S.base, { t: 'resume', code: r.code, token: 'falsch' }); await x.err('token'); h.host('kick', { pid: a2.me.id }); await a2.until(c => c.msgs.some(m => m.t === 'kicked')); const k = new Client(S.base, { t: 'resume', code: r.code, token: tok }); await k.err('token');
});
