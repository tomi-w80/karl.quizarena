import test, { describe } from 'node:test'; import assert from 'node:assert/strict';
import { server, Browser, Client, room, hostOf, player, pick, Q, quiz, sleep } from './lib.mjs';
let S; test.before(async () => { S = await server(); }); test.after(() => S.stop());
const go = async (h, cs = []) => { h.host('start'); await Promise.all([h, ...cs].map(c => c.until(c => c.s.phase === 'question' || c.s.phase === 'slide', 'Start'))); };
const settle = () => sleep(400); // Freigabe der Antworten abwarten
const next = async (h, cs, i) => { h.host('next'); if (i != null) await Promise.all([h, ...cs].map(c => c.until(c => c.s.i === i && ['question', 'slide'].includes(c.s.phase), 'Frage ' + i))); await settle(); };

describe('Spiel', { concurrency: 8 }, () => {
test('Alle 16 Fragetypen, Bonus, Rangliste, Siegerehrung, neue Runde', async () => { const B = new Browser(S.base);
  const keys = Object.keys(Q), qs = [...keys.map(k => Q[k]), { ...Q.choice, bonus: true }], id = await quiz(B, qs), r = await room(B, { quizId: id, settings: { board: false, scoring: 'accuracy' } });
  assert.match(r.code, /^\d{6}$/); const h = await hostOf(B, r), a = await player(S.base, r.code, 'Anna'), b = await player(S.base, r.code, 'Ben');
  await h.until(c => c.s.players.length === 2); await go(h, [a, b]); await settle();
  const right = { choice: c => pick(c, 'Ottawa'), truefalse: () => 0, multi: c => ['Frankreich', 'Polen', 'Österreich'].map(t => pick(c, t)), estimate: () => 8849, order: c => ['Antike', 'Mittelalter', 'Neuzeit'].map(t => pick(c, t)), text: () => 'rudolf', image: c => pick(c, 'Logo'), map: () => ({ x: .5, y: .4 }), audio: c => pick(c, 'B'), video: c => pick(c, 'B'), poll: () => 0, decision: () => 1, wordcloud: () => 'Schnee', open: () => 'Bescherung', scale: () => 8 };
  const wrong = { choice: c => pick(c, 'Toronto'), truefalse: () => 1, multi: c => [pick(c, 'Spanien')], estimate: () => 1, order: c => ['Neuzeit', 'Antike', 'Mittelalter'].map(t => pick(c, t)), text: () => 'Comet', image: c => pick(c, 'Hund'), map: () => ({ x: .1, y: .1 }), audio: c => pick(c, 'A'), video: c => pick(c, 'A'), poll: () => 1, decision: () => 1, wordcloud: () => 'schnee', open: () => 'Singen', scale: () => 4 };
  let score = 0;
  for (let i = 0; i < qs.length; i++) {
    const t = qs[i].type; if (i) await next(h, [a, b], i); assert.equal(a.s.q.type, t); if (t === 'slide') continue;
    a.answer(right[t](a)); await a.answered(); assert.equal(a.me.last, undefined, 'keine Auflösung vor Rundenende'); b.answer(wrong[t](b)); await Promise.all([a, b, h].map(c => c.phase('reveal', i)));
    const scored = a.s.q.scored; assert.equal(a.me.last.correct, scored ? true : null, t); assert.equal(b.me.last.correct, scored ? false : null, t); assert.equal(b.me.last.pts, 0, t);
    assert.equal(a.me.last.pts, scored ? (qs[i].bonus || t === 'estimate' ? 2000 : 1000) : 0, t); score += a.me.last.pts; assert.equal(a.me.score, score);
    if (t === 'poll') assert.deepEqual(a.s.sol.counts.reduce((x, y) => x + y), 2); if (t === 'wordcloud') { assert.equal(a.s.sol.words.length, 1); assert.equal(a.s.sol.words[0].n, 2); h.host('hideWord', { w: a.s.sol.words[0].k }); await a.until(c => !c.s.sol.words.length, 'Begriff ausgeblendet'); }
    if (t === 'open') { assert.equal(a.s.sol.open.length, 0, 'offene Antworten zuerst nur beim Gastgeber'); assert.equal(h.s.sol.open.length, 2); h.host('showOpen', { pid: h.s.sol.open.find(o => o.text === 'Singen').pid }); await a.until(c => c.s.sol.open.length === 1, 'Freigabe'); assert.equal(a.s.sol.open[0].text, 'Singen'); assert.equal(a.s.sol.open[0].name, undefined); }
    if (t === 'scale') assert.equal(a.s.sol.avg, 6);
  }
  h.host('next'); await Promise.all([a, b, h].map(c => c.phase('podium'))); assert.deepEqual(a.s.ranking.map(p => p.name), ['Anna', 'Ben']); assert.equal(a.s.ranking[0].score, score); assert.ok(a.me.awards.includes('flawless')); assert.ok(a.me.awards.includes('streak10'));
  h.host('again'); await a.phase('lobby'); assert.equal(a.me.score, 0); await go(h, [a, b]); assert.equal(a.s.g, 2, 'zweite Runde im selben Raum');
  const g = (await B.get('/api/games')).items[0]; assert.equal(g.winner, 'Anna'); const d = await B.get('/api/games/' + g.id); assert.equal(d.questions.length, 16); const csv = await B.req('GET', `/api/games/${g.id}/csv`); assert.match(csv.t, /Anna/); assert.equal((await new Browser(S.base).req('GET', '/api/games/' + g.id)).status, 404, 'fremder Verlauf gesperrt');
});
test('Lösungen erreichen vor dem Auflösen weder Spieler noch Zuschauer', async () => { const B = new Browser(S.base);
  const id = await quiz(B, ['choice', 'multi', 'estimate', 'order', 'text', 'map'].map(k => ({ ...Q[k], explanation: 'GEHEIM' }))), r = await room(B, { quizId: id, settings: {} }), h = await hostOf(B, r), a = await player(S.base, r.code, 'A'), z = await player(S.base, r.code, 'Z', { spectator: true });
  await go(h, [a, z]);
  for (let i = 0; i < 6; i++) {
    await settle(); for (const c of [a, z, h]) for (const t of c.raw.filter(t => t.includes(`"i":${i},`) && t.includes('"phase":"question"'))) { assert.ok(!/"(correct|answer|accepted|target|tolerance|explanation|sol)":(?!0|null)/.test(t.replace(/"me":.*/, '')), t); assert.ok(!t.includes('GEHEIM') && !t.includes('8849') && !t.includes('Rudolph')); }
    h.host('skip'); await a.phase('reveal', i); assert.ok(a.s.sol); h.host('next'); await sleep(80); if (a.s.phase === 'board' || h.s.phase === 'board') h.host('next'); if (i < 5) await a.phase('question', i + 1);
  }
});
test('Manipulation: doppelt, zu früh, zu spät, ungültig, falsche Rolle, erfundene Punkte', async () => { const B = new Browser(S.base);
  const id = await quiz(B, [Q.choice, { ...Q.choice, time: 3 }, { ...Q.choice, delay: 5 }]), r = await room(B, { quizId: id, settings: { board: false } }), h = await hostOf(B, r), a = await player(S.base, r.code, 'Mallory'), b = await player(S.base, r.code, 'Bob'); await go(h, [a, b]); await settle();
  a.host('skip'); await a.err('forbidden'); a.answer(77); await a.err('invalid'); a.answer(pick(a, 'Toronto'), { pts: 99999, score: 99999, correct: true, ms: 0 }); await a.answered(); a.answer(pick(a, 'Ottawa')); await a.err('dup'); assert.equal(a.me.score, 0);
  h.host('skip'); await a.phase('reveal', 0); assert.equal(a.me.last.pts, 0); a.errs.length = 0; a.answer(pick(a, 'Ottawa')); await a.err('late');
  await next(h, [a, b], 1); await sleep(3600); await a.phase('reveal', 1); a.errs.length = 0; a.answer(0); await a.err('late'); assert.equal(a.me.last.answered, false, 'Zeitlimit beendet die Frage von selbst');
  h.host('next'); await a.phase('question', 2); a.answer(0); await a.err('early');
  const fake = new Client(S.base, { t: 'host', code: r.code, token: r.code }); await fake.err('auth'); const no = new Client(S.base, { t: 'host', code: r.code }); await no.err('auth'); assert.equal(h.s.phase, 'question');
});
test('Lobby: doppelte Namen, Filter, umbenennen, sperren, Bereitschaft, Passwort, Plätze, Zuschauer', async () => { const B = new Browser(S.base);
  const id = await quiz(B, [Q.choice]), r = await room(B, { quizId: id, password: 'Lebkuchen', settings: { maxPlayers: 3, spectators: false } }), h = await hostOf(B, r), J = (n, x = {}) => new Client(S.base, { t: 'join', code: r.code, name: n, password: 'Lebkuchen', ...x });
  await J('A', { password: '' }).err('password'); await J('A', { password: 'x' }).err('password'); const a = await player(S.base, r.code, 'Mia', { password: 'Lebkuchen' }), b = await player(S.base, r.code, 'mia', { password: 'Lebkuchen' }); assert.equal(b.me.name, 'mia (2)'); await J('Hitler').err('name'); await J('  ').err('name'); await J('Z', { spectator: true }).err('nospec');
  a.send({ t: 'ready', v: true }); await h.until(c => c.s.players.find(p => p.name === 'Mia')?.ready); h.host('rename', { pid: a.me.id, name: 'Mia-Sophie' }); await a.until(c => c.me.name === 'Mia-Sophie'); a.send({ t: 'emoji', v: '🎉' }); await b.until(c => c.msgs.some(m => m.t === 'emoji' && m.v === '🎉'));
  h.host('lock', { v: true }); await h.until(c => c.s.locked); await J('C').err('locked'); h.host('lock', { v: false }); await h.until(c => !c.s.locked); await player(S.base, r.code, 'C', { password: 'Lebkuchen' }); await J('D').err('full');
});
test('Räume sind voneinander unabhängig, öffentliche Liste zeigt nur freigegebene', async () => { const B = new Browser(S.base);
  const id = await quiz(B, [Q.choice, Q.truefalse]), rs = await Promise.all([0, 1, 2, 3].map(i => room(B, { quizId: id, settings: { name: 'Raum ' + i, public: i === 2, board: false } }))); assert.equal(new Set(rs.map(r => r.code)).size, 4);
  const hs = await Promise.all(rs.map(r => hostOf(B, r))), ps = await Promise.all(rs.map((r, i) => player(S.base, r.code, 'P' + i))); await go(hs[0], [ps[0]]); await settle(); ps[0].answer(pick(ps[0], 'Ottawa')); await ps[0].phase('reveal'); for (const i of [1, 2, 3]) { assert.equal(ps[i].s.phase, 'lobby'); assert.equal(ps[i].s.players.length, 1); assert.equal(ps[i].me.score, 0); }
  const pub = (await new Browser(S.base).get('/api/rooms/public')).items; assert.deepEqual(pub.map(x => x.name), ['Raum 2']); assert.ok(!JSON.stringify(pub).includes('hostToken')); assert.deepEqual((await new Browser(S.base).get('/api/rooms/mine')).items, []); hs[3].host('close'); await ps[3].until(c => c.msgs.some(m => m.t === 'closed')); assert.equal((await new Browser(S.base).req('GET', '/api/rooms/' + rs[3].code)).status, 404);
});
test('Pause hält die Zeit an', async () => { const B = new Browser(S.base); const id = await quiz(B, [{ ...Q.choice, time: 3 }]), r = await room(B, { quizId: id, settings: {} }), h = await hostOf(B, r), a = await player(S.base, r.code, 'A'); await go(h, [a]); await settle(); h.host('pause'); await a.until(c => c.s.paused); a.answer(0); await a.err('paused'); await sleep(4200); assert.equal(a.s.phase, 'question'); h.host('resume'); await a.until(c => !c.s.paused); assert.ok(a.s.left > 1500, String(a.s.left)); a.answer(0); await a.phase('reveal'); });
test('Verdeckter Modus zeigt Spielern weder Frage noch Antworttexte', async () => { const B = new Browser(S.base); const id = await quiz(B, [Q.choice]), r = await room(B, { quizId: id, settings: { showOnPlayers: false } }), h = await hostOf(B, r), a = await player(S.base, r.code, 'A'); await go(h, [a]); assert.equal(a.s.q.text, ''); assert.ok(a.s.q.options.every(o => !o.text)); assert.equal(h.s.q.text, Q.choice.text); });

const run = async (mode, settings, qs, n, play, extra = {}, B = new Browser(S.base)) => { const id = qs && await quiz(B, qs), r = await room(B, { ...(id ? { quizId: id } : {}), settings: { mode, board: false, ...settings }, ...extra }), h = await hostOf(B, r), ps = await Promise.all(Array.from({ length: n }, (_, i) => player(S.base, r.code, 'P' + i))); await h.until(c => c.s.players.length === n); return { r, h, ps, play }; };
const tf = (n, x = {}) => Array.from({ length: n }, () => ({ ...Q.truefalse, ...x }));
async function rounds(h, ps, plan) { await go(h, ps); for (let i = 0; i < plan.length; i++) { await settle(); ps.forEach((p, k) => { if (plan[i][k] != null) p.answer(plan[i][k]); }); await h.phase('reveal', i); h.host('next'); await h.until(c => c.s.phase !== 'reveal'); if (h.s.phase === 'board') { h.host('next'); await h.until(c => c.s.phase !== 'board'); } if (h.s.phase === 'podium') break; await Promise.all(ps.map(p => p.phase('question', i + 1))); } }
test('Teammodus: Summe und Durchschnitt', async () => { const B = new Browser(S.base); for (const [rule, want] of [['sum', 2000], ['avg', 1000]]) { const { h, ps } = await run('team', { teamCount: 2, teamRule: rule, scoring: 'accuracy' }, tf(1), 3); h.host('team', { pid: ps[0].me.id, team: 0 }); h.host('team', { pid: ps[1].me.id, team: 0 }); h.host('team', { pid: ps[2].me.id, team: 1 }); h.host('teamName', { team: 0, name: 'Rentiere' }); await h.until(c => c.s.teams[0].name === 'Rentiere'); await rounds(h, ps, [[0, 0, 1]]); assert.equal(h.s.teams[0].name, 'Rentiere'); assert.equal(h.s.teams[0].score, want); } });
test('Überlebensmodus: drei Leben, danach Zuschauer, letzter gewinnt', async () => { const B = new Browser(S.base); const { h, ps } = await run('survival', {}, tf(6), 2); await rounds(h, ps, [[0, 1], [0, 1], [0, 1]]); assert.equal(h.s.phase, 'podium'); assert.equal(h.s.ranking[0].name, 'P0'); assert.equal(ps[1].me.out, true); assert.equal(ps[1].me.lives, 0); });
test('Turnier: Runden und K.-o.', async () => { const B = new Browser(S.base); const id = await quiz(B, tf(1)), { h, ps } = await run('tournament', { tournamentRule: 'knockout', scoring: 'accuracy' }, null, 4, null, { rounds: [{ title: 'Vorrunde', quizId: id }, { title: 'Finale', quizId: id }] }, B); await rounds(h, ps, [[0, 0, 1, 1], [0, 1, null, null]]); assert.equal(h.s.phase, 'podium'); assert.equal(h.s.ranking[0].name, 'P0'); assert.ok(ps[3].me.out); await ps[0].phase('podium'); assert.ok(ps[0].me.awards.includes('tournament')); });
test('Duell braucht genau zwei Spieler', async () => { const B = new Browser(S.base); const { h, r } = await run('duel', {}, tf(1), 1); h.host('start'); await h.err('duel'); await player(S.base, r.code, 'X'); await new Client(S.base, { t: 'join', code: r.code, name: 'Y' }).err('full'); });
test('Lern-, Blitz-, Experten-, Umfrage-, Zufalls-, Familien-, Königs- und Weihnachtsmodus', async () => { const B = new Browser(S.base);
  let x = await run('learn', {}, tf(1), 1); await go(x.h, x.ps); assert.equal(x.h.s.left, null); assert.equal(x.h.s.q.time, 0);
  x = await run('blitz', {}, tf(1), 1); await go(x.h, x.ps); assert.equal(x.h.s.q.time, 7);
  x = await run('expert', {}, null, 1, null, { random: { categories: [], count: 5 } }); assert.equal(x.h.s.total, 5);
  x = await run('random', {}, null, 1, null, { random: { categories: ['sport', 'musik'], count: 7 } }); assert.equal(x.h.s.total, 7);
  x = await run('survey', {}, [Q.poll, Q.choice, Q.scale], 2); assert.equal(x.h.s.total, 2); await rounds(x.h, x.ps, [[0, 1], [5, 7]]); assert.equal(x.h.s.compete, false); assert.equal(x.h.s.summary[1].avg, 6);
  const f = await room(B, { quizId: 'start-familie', settings: { mode: 'family', public: true } }); assert.ok(!(await B.get('/api/rooms/public')).items.some(i => i.code === f.code));
  x = await run('king', {}, tf(1), 2); await rounds(x.h, x.ps, [[0, 1]]); await x.ps[0].phase('podium'); assert.ok(x.ps[0].me.awards.includes('king')); assert.equal(x.h.s.settings.theme, 'koenigreich'); x = await run('christmas', {}, tf(1), 1); assert.equal(x.h.s.settings.theme, 'weihnachten');
});
test('Einzelspieler speichert Bestleistung, Gastgeber kann mitspielen', async () => { const B = new Browser(S.base);
  const id = await quiz(B, tf(2)), r = await room(B, { quizId: id, settings: { mode: 'solo' } }), h = await hostOf(B, r, { name: 'Ich' }); await h.until(c => c.me); await rounds(h, [h], [[0], [0]]); assert.ok(h.me.score > 1500); await sleep(100); assert.equal((await B.get('/api/quizzes/' + id)).best, h.me.score);
  const r2 = await room(B, { quizId: id, settings: { hostPlays: true, board: false } }), h2 = await hostOf(B, r2, { name: 'Chef' }), p = await player(S.base, r2.code, 'Gast'); await rounds(h2, [h2, p], [[0, 1], [0, 1]]); assert.equal(h2.s.ranking[0].name, 'Chef');
});
test('Automatischer Ablauf ohne Zutun', async () => { const B = new Browser(S.base); const { h, ps } = await run('classic', { auto: true, board: true }, tf(2), 2); await go(h, ps); for (let i = 0; i < 2; i++) { await ps[1].phase('question', i, 20000); await settle(); ps[0].answer(0); ps[1].answer(1); await ps[1].phase('reveal', i); } await ps[1].phase('podium', null, 20000); });
test('Version 3: Kopf mit Hut, Gastgeber rät mit und kann in der Lobby aus- und einsteigen', async () => { const B = new Browser(S.base);
  const r = await room(B, { quizId: await quiz(B, [Q.choice]), settings: { hostPlays: true, board: false } }), h = await hostOf(B, r, { name: 'Karl', avatar: 'huhn+krone' }), p = await player(S.base, r.code, 'Paul', { avatar: 'pinguin+zylinder' }), x = await player(S.base, r.code, 'Mia', { avatar: 'huhn+<b>' });
  assert.equal(h.me.avatar, 'huhn+krone'); assert.equal(p.me.avatar, 'pinguin+zylinder'); assert.match(x.me.avatar, /^[a-z]+$/, 'unbekannter Hut wird verworfen');
  for (const bad of ['huhn+krone+krone', '+krone', 'huhn+', 'huhn+toString', 5]) p.send({ t: 'avatar', v: bad }); p.send({ t: 'avatar', v: 'fuchs+kappe' }); await p.until(c => c.me.avatar === 'fuchs+kappe'); assert.ok(p.msgs.filter(m => m.t === 'state').every(m => ['pinguin+zylinder', 'fuchs+kappe'].includes(m.me?.avatar)));
  h.host('sitOut'); await h.until(c => !c.me && c.s.players.length === 2, 'ausgestiegen'); p.host('sitIn', { name: 'Hacker' }); h.host('sitIn', { name: '' }); await h.err('name'); h.host('sitIn', { name: 'Karl', avatar: 'huhn+krone' }); await h.until(c => c.me?.name === 'Karl', 'eingestiegen'); h.host('sitIn', { name: 'Doppelt' });
  await go(h, [p, x]); await settle(); h.host('sitOut'); h.answer(pick(h, 'Ottawa')); p.answer(pick(p, 'Toronto')); x.answer(pick(x, 'Toronto')); await h.phase('reveal'); h.host('next'); await p.phase('podium');
  assert.equal(p.s.ranking.length, 3); assert.deepEqual([p.s.ranking[0].name, p.s.ranking[0].rank, p.s.ranking[0].avatar], ['Karl', 1, 'huhn+krone']); for (const c of [h, p, x]) c.close();
});
});
