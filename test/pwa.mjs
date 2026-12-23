// Prüft die Installierbarkeit als App: node test/pwa.mjs   (BASE=https://… für eine laufende Installation)
import { createRequire } from 'node:module'; import { server } from './lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = process.env.BASE ? { base: process.env.BASE, stop() {} } : await server(), b = await chromium.launch(), c = await b.newContext({ ignoreHTTPSErrors: process.env.SELBSTSIGNIERT === '1' }), p = await c.newPage(); let bad = 0;
const ok = (t, v, x = '') => { console.log(v ? '✔' : '✖', t, v ? '' : x); if (!v) bad++; };
await p.goto(S.base); await p.waitForSelector('.giant'); const cdp = await c.newCDPSession(p);
await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForSelector('.giant');
ok('Service Worker steuert die Seite', await p.evaluate(() => !!navigator.serviceWorker.controller));
const m = await cdp.send('Page.getAppManifest'); ok('Manifest ohne Fehler', m.errors.length === 0 && m.data, JSON.stringify(m.errors));
const inst = (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter(e => e.errorId !== 'in-incognito'); ok('Browser hält die Seite für installierbar', !inst.length, JSON.stringify(inst));
const keys = await p.evaluate(async () => { const c = await caches.open((await caches.keys())[0]); return (await c.keys()).map(r => new URL(r.url).pathname); });
ok('Alle Programmdateien liegen im Vorrat', keys.length >= 19, keys.length); ok('Keine Spiel- oder Kontodaten im Vorrat', !keys.some(k => /^\/(api|media|ws)/.test(k)));
await c.setOffline(true); await p.goto(S.base + '/entdecken').catch(() => {}); ok('Startet ohne Netz mit klarem Hinweis', await p.waitForSelector('text=nicht erreichbar', { timeout: 5000 }).then(() => true, () => false));
await c.setOffline(false); ok('Läuft nach Rückkehr des Netzes von selbst weiter', await p.waitForSelector('.giant, h1:has-text("Quiz entdecken")', { timeout: 20000 }).then(() => true, () => false));
await p.goto(S.base + '/einstellungen'); await p.click('text=Als App installieren'); await b.close(); await S.stop(); process.exit(bad ? 1 : 0);
