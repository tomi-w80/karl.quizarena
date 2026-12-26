// Fernseher: Verbindung über den Admin-Code, nur Anzeige, Wechsel des Raums, Neustart
import test from 'node:test'; import assert from 'node:assert/strict'; import { server, Browser, Client, room, hostOf, player, pick, Q, quiz, sleep } from './lib.mjs';
let S, B, id; test.before(async () => { S = await server(); B = new Browser(S.base); id = await quiz(B, [Q.choice, Q.open]); }); test.after(() => S.stop());
const ID = c => c.repeat(16), tv = async i => { const c = new Client(S.base, { t: 'tv', id: i }); await c.until(c => c.msgs.some(m => m.t === 'tv'), 'wartet'); return c; }, neu = (b = B) => room(b, { quizId: id, settings: {} });

test('Fernseher zeigt den Raum des Admins, steuert nichts und verrät nichts', async () => {
  const t = await tv(ID('a')), r = await neu(), h = await hostOf(B, r), a = await player(S.base, r.code, 'Anna'), b = await player(S.base, r.code, 'Ben'); assert.equal(h.s.tv, undefined);
  a.send({ t: 'host', c: 'tv', id: ID('a') }); await a.err('forbidden'); assert.equal(t.joined, undefined, 'Mitspieler dürfen den Fernseher nicht verbinden');
  h.host('tv', { id: 'kurz' }); await h.err('tv'); h.host('tv', { id: ID('a') }); await t.phase('lobby'); await h.until(c => c.s.tv === true); assert.equal(t.joined.role, 'screen'); assert.equal(t.me, null); assert.equal(t.s.players.length, 2); assert.equal(t.s.n, 2, 'zählt nicht als Spieler');
  for (const c of ['start', 'close', 'kick']) { t.errs = []; t.host(c, { pid: a.me.id }); await t.err('forbidden'); } t.send({ t: 'answer', i: 0, g: 1, v: 0 }); assert.equal(h.s.phase, 'lobby');
  assert.ok(!t.raw.join().includes(r.hostToken), 'kein Admin-Schlüssel'); h.host('start'); await t.phase('question', 0); await sleep(400); assert.ok(!t.raw.join().includes('GEHEIM') && t.s.sol === undefined); assert.equal(t.s.q.text, Q.choice.text);
  a.answer(pick(a, 'Ottawa')); await sleep(60); b.answer(pick(b, 'Toronto')); await t.phase('reveal', 0); assert.equal(t.s.gain[0].name, 'Anna'); assert.ok(t.s.sol.counts);
  h.host('next'); await t.phase('board'); h.host('next'); await t.phase('question', 1); await sleep(400); a.answer('Streng geheim'); await h.until(c => c.s.sol?.open?.length === 1); assert.ok(!t.raw.join().includes('Streng geheim')); b.answer('Zwei'); await t.phase('reveal', 1); assert.equal(t.s.sol.open.length, 0, 'offene Antworten erst nach Freigabe'); assert.ok(!t.raw.join().includes('Streng geheim'));
  h.host('showOpen', { pid: a.me.id }); await t.until(c => c.s.sol.open.length === 1); h.host('finish'); await t.phase('podium');
  h.host('tvOff'); await t.until(c => c.msgs.some(m => m.t === 'closed')); await h.until(c => !c.s.tv); const x = new Client(S.base, { t: 'screen', code: r.code, token: t.joined.token }); await x.err('token'); h.close(); a.close(); b.close();
});
test('Raum wechseln, fremder Zugriff, Verbindungsabbruch und Neustart', async () => {
  const t = await tv(ID('b')), r = await neu(), h = await hostOf(B, r); h.host('tv', { id: ID('b') }); await t.phase('lobby');
  const F = new Browser(S.base), r3 = await room(F, { random: { count: 3 }, settings: {} }), f = await hostOf(F, r3); f.host('tv', { id: ID('b') }); await f.err('tv'); assert.equal(t.s.code, r.code, 'Fremde können den Fernseher nicht übernehmen');
  const r2 = await neu(), h2 = await hostOf(B, r2); h2.host('tv', { id: ID('b') }); await t.until(c => c.s.code === r2.code, 'neuer Raum'); await h.until(c => !c.s.tv); assert.equal(t.joined.code, r2.code);
  const tok = t.joined.token; t.ws.terminate(); await h2.until(c => !c.s.tv); let n = new Client(S.base, { t: 'screen', code: r2.code, token: tok, id: ID('b') }); await n.phase('lobby'); await sleep(2500); await S.restart(); const h3 = await hostOf(B, r2); n = new Client(S.base, { t: 'screen', code: r2.code, token: tok, id: ID('b') }); await n.phase('lobby');
  h3.host('tv', { id: ID('c') }); await sleep(300); const sp = new Client(S.base, { t: 'tv', id: ID('c') }); await sp.phase('lobby'); assert.equal(sp.joined.role, 'screen', 'Fernseher darf etwas später kommen'); const y = new Client(S.base, { t: 'screen', code: r2.code, token: 'falsch' }); await y.err('token'); const bad = new Client(S.base, { t: 'tv', id: 'kurz' }); await sleep(200); assert.equal(bad.msgs.length, 0);
});
