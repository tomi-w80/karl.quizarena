// Version 4 im Browser: Tierrennen, Geräusche raten mit nachgestelltem Mikrofon, Wer bin ich? mit Foto, Aufnahme im Editor
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process';
import { server, player, sleep, Q, pick } from './lib.mjs';
const { chromium, devices } = createRequire(import.meta.url)(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright'), dir = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), 'qa-v4-')); fs.mkdirSync(dir, { recursive: true });
const S = await server(), probs = [], br = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const open = async (view = { ...devices['iPhone 13'], defaultBrowserType: undefined }) => { const c = await br.newContext({ ...view, permissions: ['microphone'], locale: 'de-DE' }), p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => probs.push(e.message)); p.on('console', m => m.type() === 'error' && probs.push(m.text())); p.shot = async n => { await p.screenshot({ path: `${dir}/${n}.png` }); const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 1) probs.push(`${n} ist ${w}px zu breit`); }; await p.goto(S.base); return p; };
const btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' }), must = (x, t) => { if (!x) throw new Error(t); }, step = async (t, f) => { await f(); console.log('✓', t); }, codeOf = p => p.url().match(/\d{6}/)[0];
const make = async (p, mode, q) => { await p.goto(`${S.base}/erstellen?modus=${mode}${q ? '&quiz=' + q : ''}`); await p.getByLabel('Dein Name').fill('Karl'); await p.shot(mode + '-0-erstellen'); await btn(p, 'Raum öffnen').click(); await p.waitForURL(/gastgeber\/\d{6}/); return codeOf(p); };
const join = async (p, code, name) => { await p.goto(`${S.base}/j/${code}`); await p.getByLabel('Dein Name').fill(name); await btn(p, /beitreten/i).last().click(); await p.getByRole('heading', { name, exact: true }).waitFor(); };
const race = async () => {
  const k = await open(), id = await k.evaluate(async q => (await (await fetch('/api/quizzes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'Rennquiz', questions: q }) })).json()).id, [Q.choice, Q.choice, Q.choice]);
  await step('Tierrennen: Strecke nach jeder Frage und Zieleinlauf', async () => {
    const code = await make(k, 'race', id), ps = await Promise.all([['Paul', 'pinguin+zylinder'], ['Mia', 'katze+schleife'], ['Oma Erna', 'einhorn+krone'], ['Ben', 'panda+kappe'], ['Lena', 'fuchs+partyhut']].map(([n, a]) => player(S.base, code, n, { avatar: a })));
    await btn(k, 'Spiel starten').click();
    for (let i = 0; i < 3; i++) { await ps[0].phase('question', i); await sleep(500); for (const [n, p] of ps.entries()) { p.answer(pick(p, n <= i + 1 ? 'Ottawa' : 'Toronto')); await sleep(60); } await k.locator('.opt', { hasText: i < 2 ? 'Ottawa' : 'Montreal' }).click(); await ps[0].phase('reveal', i); if (!i) { await k.locator('.achart').waitFor(); must(await k.locator('.achart li').count() === 4 && await k.locator('.achart li.ok', { hasText: 'Ottawa' }).locator('b').textContent() === '3', 'Diagramm'); must(await k.locator('.gain li').count() === 3, 'Punkteliste'); await sleep(2200); await k.shot('diagramm'); await k.screenshot({ path: `${dir}/diagramm-ganz.png`, fullPage: true }); } await k.locator('[data-next]').click(); await k.locator('.race').waitFor(); must(await k.locator('.race li').count() === 6, 'Bahnen'); if (i === 2) { await k.getByText('Zieleinlauf').waitFor(); await sleep(1500); await k.shot('race-3-lauf'); } await sleep(3200); await k.shot(`race-${i + 1}-strecke`); if (i < 2) { await sleep(100); await k.locator('[data-next]').click(); } }
    const goal = await k.evaluate(() => { const l = [...document.querySelectorAll('.race li')].map(e => ({ n: e.querySelector('.nm').textContent, x: parseFloat(e.querySelector('.runner').style.left) })); return l.sort((a, b) => b.x - a.x)[0]; }); must(goal.x === 100, 'niemand im Ziel'); await btn(k, 'Zur Siegerehrung').click(); await k.getByText('Rangliste').waitFor(); for (const p of ps) p.close();
  });
  await k.context().close();
};
const sounds = async () => {
  const [k, p] = await Promise.all([open(), open()]); let code;
  await step('Geräusch mit dem Mikrofon aufnehmen', async () => {
    code = await make(k, 'sounds'); must(await btn(k, 'Spiel starten').isDisabled(), 'Start ohne Geräusch möglich'); await btn(k, 'Geräusch aufnehmen').click(); await btn(k, 'Hinzufügen').click(); await k.getByText('Nimm zuerst ein Geräusch auf.').waitFor(); await btn(k, 'Aufnahme starten').click(); await sleep(1500); await k.shot('sounds-1-aufnahme'); await btn(k, 'Fertig').click(); await k.locator('.rec audio').waitFor(); await k.getByLabel('Was hört man?').fill('Piepsen'); await k.shot('sounds-2-fertig'); await btn(k, 'Hinzufügen').click(); await k.locator('.ownrow', { hasText: 'Piepsen' }).waitFor();
    await join(p, code, 'Paul'); await btn(p, 'Geräusch aufnehmen').click(); await btn(p, 'Aufnahme starten').click(); await sleep(900); await btn(p, 'Fertig').click(); await p.locator('.rec audio').waitFor(); await p.getByLabel('Was hört man?').fill('Roboter'); await btn(p, 'Hinzufügen').click(); await p.locator('.ownrow').waitFor(); await k.getByText('2 Geräusche').waitFor(); await k.shot('sounds-3-lobby');
  });
  await step('Aufnahme abspielen und raten', async () => {
    await btn(k, 'Spiel starten').click(); for (let i = 0; i < 2; i++) { await k.getByText(`Frage ${i + 1} von 2`).waitFor({ timeout: 12000 }); await sleep(600); const mine = await k.getByText('Das ist deine Aufgabe').count(), g = mine ? p : k; must(await (mine ? k : p).getByText('Das ist deine Aufgabe').count() === 1, 'Hinweis fehlt'); const s = await g.evaluate(async () => { const a = document.querySelector('.med audio'); await a.play(); await new Promise(r => setTimeout(r, 300)); return [a.currentTime, a.error]; }); must(s[0] > 0 && !s[1], 'Aufnahme spielt nicht'); await g.shot('sounds-4-frage'); await g.locator('.opt', { hasText: mine ? 'Piepsen' : 'Roboter' }).click(); await g.getByText('Richtig!').waitFor(); await (mine ? k : p).getByText('Das war deine Aufgabe').waitFor(); await k.locator('[data-next]').click(); if (await k.getByText('Zwischenstand').count() || i === 0 && await k.getByText('Zwischenstand').waitFor({ timeout: 1500 }).then(() => 1, () => 0)) { await sleep(1300); await k.locator('[data-next]').click(); } }
    await k.getByText('Rangliste').waitFor(); await btn(k, 'Neue Runde mit allen').click(); await btn(k, 'Zur Lobby').click(); await k.getByText('0 Geräusche').waitFor(); await btn(p, 'Geräusch aufnehmen').waitFor();
  });
  await Promise.all([k, p].map(x => x.context().close()));
};
const who = async () => {
  const [k, p] = await Promise.all([open(), open()]);
  await step('Wer bin ich?: Foto hinzufügen, Name eintippen', async () => {
    const code = await make(k, 'whoami'); await join(p, code, 'Mia'); await btn(k, 'Foto hinzufügen').click(); const f = k.waitForEvent('filechooser'); await btn(k, 'Foto machen oder auswählen').click(); await (await f).setFiles('public/assets/icon-512.png'); await k.locator('.rec img').waitFor(); await k.getByLabel('Wer ist das?').fill('Oma Erna, Erna'); await k.shot('whoami-1-foto'); await btn(k, 'Hinzufügen').click(); await k.locator('.ownrow').waitFor(); await btn(k, 'Spiel starten').click();
    await p.getByText('Wer ist das?').waitFor(); await p.getByLabel('Deine Antwort').fill('erna'); await p.shot('whoami-2-raten'); await p.keyboard.press('Enter'); await p.getByText('Richtig!').waitFor(); await p.getByText('Von Karl').waitFor(); await p.shot('whoami-3-loesung');
  });
  await Promise.all([k, p].map(x => x.context().close()));
};
const rest = async () => {
  const d = await open({ viewport: { width: 1280, height: 800 } }), w = await open();
  await step('Aufnahme im Quiz-Editor, Spielmodi auf dem PC, Mikrofon verweigert', async () => {
    await d.goto(S.base + '/spielmodi'); await sleep(900); await d.screenshot({ path: `${dir}/modi.png`, fullPage: true }); await d.goto(S.base + '/editor/neu'); await d.getByLabel('Fragetyp').selectOption('audio'); await btn(d, 'Geräusch aufnehmen').click(); await btn(d, 'Aufnahme starten').click(); await sleep(700); await btn(d, 'Fertig').click(); await btn(d, 'Übernehmen').click(); await d.locator('.media audio').waitFor();
    await w.evaluate(() => { navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('x', 'NotAllowedError'); }; }); await w.evaluate(() => import('/js/record.js').then(m => { m.recordDlg(); })); await btn(w, 'Aufnahme starten').click(); await w.getByText('Der Zugriff auf das Mikrofon ist nicht erlaubt.').waitFor();
  });
};
const r = await Promise.allSettled([race(), sounds(), who(), rest()]); await br.close(); await S.stop();
for (const x of r) if (x.status === 'rejected') console.log('✗', x.reason.message.slice(0, 700), x.reason.stack.split('\n').find(l => /v4-browser/.test(l))); console.log(probs.length ? probs : 'Keine Browserfehler, nichts zu breit.'); process.exit(probs.length || r.some(x => x.status === 'rejected') ? 1 : 0);
