// Server für den Eigenbetrieb: Node.js ab Version 22.13, SQLite eingebaut, einzige Laufzeitabhängigkeit: ws.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { WebSocketServer } from 'ws';
import { createApp, initDb, saveGame, cleanup } from './app.js';
import { verifyPass } from './crypto.js';
import { Hub } from '../core/hub.js';
import seed from './seed.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PUB = path.join(root, 'public');
const env = process.env, PORT = +(env.PORT || 3000), HOST = env.HOST || '0.0.0.0', DATA = path.resolve(env.DATA_DIR || path.join(root, 'data')), TRUST = ['1', 'cloudflare'].includes(env.TRUST_PROXY), PUBLIC_HOST = env.PUBLIC_URL ? new URL(env.PUBLIC_URL) : null;
const log = (...a) => console.log(new Date().toISOString(), ...a);
fs.mkdirSync(path.join(DATA, 'media'), { recursive: true });

const sql = new DatabaseSync(path.join(DATA, 'quizarena.db'));
sql.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000');
const cache = new Map(), st = s => { let p = cache.get(s); if (!p) { p = sql.prepare(s); if (cache.size < 300) cache.set(s, p); } return p; };
const db = {
  all: async (s, ...a) => st(s).all(...a), get: async (s, ...a) => st(s).get(...a), run: async (s, ...a) => st(s).run(...a),
  batch: async ops => { sql.exec('BEGIN'); try { for (const [s, a] of ops) st(s).run(...a); sql.exec('COMMIT'); } catch (e) { sql.exec('ROLLBACK'); throw e; } },
};
const mf = id => path.join(DATA, 'media', path.basename(id));
const media = {
  put: (id, b) => fs.promises.writeFile(mf(id), b), del: id => fs.promises.rm(mf(id), { force: true }),
  get: async (id, r) => { let s; try { s = await fs.promises.stat(mf(id)); } catch { return null; } let range = null; if (r) { const start = r.start ?? Math.max(0, s.size - r.end), end = r.start == null || r.end == null ? s.size - 1 : Math.min(r.end, s.size - 1); range = { start, end }; if (start > end) return { size: s.size, range: { start: s.size, end } }; } return { size: s.size, range, body: Readable.toWeb(fs.createReadStream(mf(id), range || {})) }; },
};
await initDb(db, seed, log);
const code = await db.get("SELECT v FROM settings WHERE k='setup_code'");
if (code) log(`Einrichtungscode für die Administration: ${code.v}  (Konto anlegen, dann unter /admin eingeben)`);

const hub = new Hub({
  log, onFinish: (d, r, u) => saveGame(db, d, r, u),
  store: { save: d => db.run('INSERT INTO rooms (code,active,data) VALUES (?,?,?) ON CONFLICT(code) DO UPDATE SET active=excluded.active,data=excluded.data', d.code, d.active, JSON.stringify(d)), remove: c => db.run('DELETE FROM rooms WHERE code=?', c), loadAll: async () => (await db.all('SELECT data FROM rooms')).map(r => JSON.parse(r.data)) },
});
await hub.restore();
const app = createApp({ db, media, hub, config: { log, operator: env.OPERATOR || '' } });

const CSP = "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
const HEAD = { 'content-security-policy': CSP, 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'permissions-policy': 'camera=(self), microphone=(self), geolocation=()', 'x-frame-options': 'DENY' };
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', glb: 'model/gltf-binary', woff2: 'font/woff2', mp3: 'audio/mpeg', wav: 'audio/wav', mp4: 'video/mp4', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8' };
const ipOf = r => TRUST ? (env.TRUST_PROXY === 'cloudflare' && r.headers['cf-connecting-ip'] || String(r.headers['x-forwarded-for'] || '').split(',').pop().trim() || r.socket.remoteAddress) : r.socket.remoteAddress;
const proto = r => TRUST && r.headers['x-forwarded-proto'] ? String(r.headers['x-forwarded-proto']).split(',')[0].trim() : PUBLIC_HOST ? PUBLIC_HOST.protocol.slice(0, -1) : 'http';

const zip = new Map(), gzip = promisify(zlib.gzip); // gepackte Texte, je Datei und Stand einmal berechnet
async function serveStatic(req, res, pathname) {
  let f = path.normalize(path.join(PUB, decodeURIComponent(pathname))); if (f !== PUB && !f.startsWith(PUB + path.sep)) { res.writeHead(404); return res.end(); }
  let s; try { s = await fs.promises.stat(f); } catch { /* unten */ }
  if (!s?.isFile()) { if (/^\/(assets|js|fonts)\/|\.\w{2,5}$/.test(pathname)) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('Nicht gefunden'); } f = path.join(PUB, 'index.html'); s = await fs.promises.stat(f); }
  const etag = `"${s.size.toString(36)}-${Math.floor(s.mtimeMs).toString(36)}"`, h = { ...HEAD, etag, 'content-type': MIME[path.extname(f).slice(1)] || 'application/octet-stream', 'cache-control': /\/(fonts|assets)\//.test(f) ? 'public, max-age=604800' : 'no-cache' };
  if (req.headers['if-none-match'] === etag) { res.writeHead(304, h); return res.end(); }
  if (/\.(js|css|svg|html|webmanifest)$/.test(f) && s.size > 1000) {
    h.vary = 'accept-encoding';
    if (!req.headers.range && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { let z = zip.get(f); if (z?.etag !== etag) zip.set(f, z = { etag, body: await gzip(await fs.promises.readFile(f)) }); res.writeHead(200, { ...h, 'content-encoding': 'gzip', 'content-length': z.body.length }); return res.end(req.method === 'HEAD' ? undefined : z.body); }
  }
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''); let r = null;
  if (m && +m[1] < s.size) { r = { start: +m[1], end: m[2] ? Math.min(+m[2], s.size - 1) : s.size - 1 }; h['content-range'] = `bytes ${r.start}-${r.end}/${s.size}`; }
  h['accept-ranges'] = 'bytes'; h['content-length'] = r ? r.end - r.start + 1 : s.size; res.writeHead(r ? 206 : 200, h);
  if (req.method === 'HEAD') return res.end(); fs.createReadStream(f, r || {}).pipe(res);
}
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `${proto(req)}://${req.headers.host || 'localhost'}`);
    if (u.pathname === '/healthz') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ ok: true, ...hub.stats() })); }
    if (!/^\/(api|media)\//.test(u.pathname)) { if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); return res.end(); } return await serveStatic(req, res, u.pathname); }
    const body = !['GET', 'HEAD'].includes(req.method), headers = new Headers(); for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, String(v));
    const r = await app.handle(new Request(u, { method: req.method, headers, ...(body ? { body: Readable.toWeb(req), duplex: 'half' } : {}) }), { ip: ipOf(req) });
    const h = { ...HEAD }; r.headers.forEach((v, k) => { h[k] = v; }); const sc = r.headers.getSetCookie(); if (sc.length) h['set-cookie'] = sc; res.writeHead(r.status, h);
    if (r.body && req.method !== 'HEAD') Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res); else res.end();
  } catch (e) { log('Fehler', e?.message); if (!res.headersSent) res.writeHead(400); res.end(); }
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 16384, perMessageDeflate: { threshold: 1024 } }), perIp = new Map();
server.on('upgrade', async (req, sock, head) => {
  sock.on('error', () => {}); const no = s => { sock.write(`HTTP/1.1 ${s}\r\nConnection: close\r\n\r\n`); sock.destroy(); };
  try {
    const u = new URL(req.url, `${proto(req)}://${req.headers.host}`); if (u.pathname !== '/ws') return no('404 Not Found');
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) return no('403 Forbidden');
    const raw = ipOf(req); if ((perIp.get(raw) || 0) >= 300) return no('429 Too Many Requests');
    const user = await app.userOf(new Request(u, { headers: { cookie: req.headers.cookie || '' } })), ip = await app.ipKey(raw);
    wss.handleUpgrade(req, sock, head, ws => {
      perIp.set(raw, (perIp.get(raw) || 0) + 1);
      const conn = { send: s => { if (ws.readyState === 1 && ws.bufferedAmount < 2e6) ws.send(s); }, close: (c, r) => ws.close(c, r), ip, userId: user?.id || null, verify: verifyPass };
      hub.open(conn); ws.alive = true; ws.on('pong', () => { ws.alive = true; });
      ws.on('message', (d, bin) => { ws.alive = true; if (!bin) hub.message(conn, d.toString()).catch(e => log('ws', e)); }); ws.on('error', () => {});
      ws.on('close', () => { const n = perIp.get(raw) - 1; n > 0 ? perIp.set(raw, n) : perIp.delete(raw); hub.closed(conn); });
    });
  } catch { no('400 Bad Request'); }
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) ws.terminate(); else { ws.alive = false; ws.ping(); } } }, 15000);
setInterval(() => hub.sweep(), 60000);
const tidy = () => cleanup(db, media).catch(e => log('Aufräumen', e)); setTimeout(tidy, 30000); setInterval(tidy, 6 * 3600e3);
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, async () => { log('Beende, Spielstände werden gesichert'); for (const r of hub.rooms.values()) await hub.store.save(r.d); sql.close(); process.exit(0); });
server.listen(PORT, HOST, () => log(`QuizArena läuft auf http://localhost:${PORT}  (Daten: ${DATA})`));
