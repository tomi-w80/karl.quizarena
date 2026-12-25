// Adapter für Cloudflare Workers: D1 (env.DB), R2 (env.STORAGE), ein Durable Object (env.ROOMS) als zentraler Raumserver.
// Dieselbe Spiellogik und API wie im Eigenbetrieb (backend/node.js).
import { createApp, initDb, saveGame, cleanup } from '../backend/app.js';
import { verifyPass } from '../backend/crypto.js';
import { Hub } from '../core/hub.js';
import seed from '../backend/seed.js';

const log = (...a) => console.log(...a.map(x => x?.stack || x));
export const CSP = "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'";
const makeDb = D => { const st = (s, a) => D.prepare(s).bind(...a.map(x => x === undefined ? null : x)); return { all: async (s, ...a) => (await st(s, a).all()).results, get: (s, ...a) => st(s, a).first(), run: (s, ...a) => st(s, a).run(), batch: async ops => { if (ops.length) await D.batch(ops.map(([s, a]) => st(s, a))); } }; };
const makeMedia = B => ({
  put: (id, b, type) => B.put(id, b, { httpMetadata: { contentType: type } }), del: id => B.delete(id),
  get: async (id, r) => { const m = await B.head(id); if (!m) return null; if (!r) { const o = await B.get(id); return o && { size: m.size, range: null, body: o.body }; }
    const start = r.start ?? Math.max(0, m.size - r.end), end = r.start == null || r.end == null ? m.size - 1 : Math.min(r.end, m.size - 1); if (start > end) return { size: m.size, range: { start: m.size, end } };
    const o = await B.get(id, { range: { offset: start, length: end - start + 1 } }); return o && { size: m.size, range: { start, end }, body: o.body }; },
});
let ready = null; // Datenbank je Instanz höchstens einmal vorbereiten
const prepare = db => ready ||= initDb(db, seed, log).catch(e => { ready = null; throw e; });

export class QuizHub {
  constructor(state, env) {
    this.state = state; this.db = makeDb(env.DB); this.media = makeMedia(env.STORAGE); this.perIp = new Map(); this.tidied = Date.now();
    this.hub = new Hub({ log, onFinish: (d, r, u) => saveGame(this.db, d, r, u), store: {
      save: d => this.db.run('INSERT INTO rooms (code,active,data) VALUES (?,?,?) ON CONFLICT(code) DO UPDATE SET active=excluded.active,data=excluded.data', d.code, d.active, JSON.stringify(d)),
      remove: c => this.db.run('DELETE FROM rooms WHERE code=?', c), loadAll: async () => (await this.db.all('SELECT data FROM rooms')).map(r => JSON.parse(r.data)) } });
    state.blockConcurrencyWhile(async () => { await prepare(this.db); await this.hub.restore(); });
    setInterval(() => { this.hub.sweep(); if (Date.now() - this.tidied > 6 * 3600e3) this.tidy(); }, 60000);
  }
  tidy() { this.tidied = Date.now(); this.state.waitUntil(cleanup(this.db, this.media).catch(e => log('Aufräumen', e))); }
  async fetch(req) {
    if (new URL(req.url).pathname === '/rpc') {
      const { m, a } = await req.json(); if (!['create', 'source', 'reload', 'listPublic', 'listAll', 'mine', 'end', 'info', 'stats'].includes(m)) return new Response(null, { status: 404 });
      return Response.json(await this.hub[m](...a) ?? null);
    }
    const ip = req.headers.get('x-qa-ip'), n = this.perIp.get(ip) || 0; if (n >= 300) return new Response('Zu viele Verbindungen', { status: 429 });
    this.perIp.set(ip, n + 1); const [client, ws] = Object.values(new WebSocketPair()); ws.accept(); let open = true;
    const conn = { ip, userId: req.headers.get('x-qa-user') || null, verify: verifyPass, send: s => { if (open) try { ws.send(s); } catch { end(); } }, close: (c, r) => { try { ws.close(c, r); } catch { /* schon zu */ } end(); } };
    // Bricht eine Verbindung ohne Abschied ab, fällt sie über das ausbleibende Lebenszeichen auf (die Website meldet sich regelmäßig).
    let seen = Date.now(); const alive = setInterval(() => { if (Date.now() - seen > 45000) conn.close(4010, 'keine Antwort'); }, 15000);
    const end = () => { if (!open) return; open = false; clearInterval(alive); const k = this.perIp.get(ip) - 1; k > 0 ? this.perIp.set(ip, k) : this.perIp.delete(ip); this.hub.closed(conn); };
    this.hub.open(conn); ws.addEventListener('message', e => { seen = Date.now(); if (typeof e.data === 'string') this.hub.message(conn, e.data).catch(x => log('ws', x)); }); ws.addEventListener('close', () => { try { ws.close(); } catch { /* schon zu */ } end(); }); ws.addEventListener('error', end);
    return new Response(null, { status: 101, webSocket: client });
  }
}

let app = null;
function getApp(env) {
  if (app) return app; const db = makeDb(env.DB), stub = () => env.ROOMS.get(env.ROOMS.idFromName('main'));
  const hub = new Proxy({}, { get: (_, m) => async (...a) => { const r = await stub().fetch('https://hub/rpc', { method: 'POST', body: JSON.stringify({ m, a }) }); if (!r.ok) throw new Error('Raumserver: ' + r.status); return r.json(); } });
  return app = Object.assign(createApp({ db, media: makeMedia(env.STORAGE), hub, config: { log, operator: env.OPERATOR || '' } }), { db, stub });
}
const secure = (r, extra = {}) => { const h = new Headers(r.headers); for (const [k, v] of Object.entries({ 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'permissions-policy': 'camera=(self), microphone=(self), geolocation=()', ...extra })) h.set(k, v); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); };
// Antwortet auf alles, was zu QuizArena gehört. html: Inhalt der index.html, wird für alle Seitenadressen ausgeliefert.
export async function handleQuiz(req, env, html) {
  const u = new URL(req.url), ip = env.TEST_IP === '1' && req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || '?';
  if (/^\/(api|media)\//.test(u.pathname)) { const a = getApp(env); await prepare(a.db); return secure(await a.handle(req, { ip })); }
  if (u.pathname === '/ws') {
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    const o = req.headers.get('origin'); if (o && new URL(o).host !== u.host) return new Response('Fremde Website', { status: 403 });
    const a = getApp(env); await prepare(a.db); const user = await a.userOf(req), h = new Headers(req.headers); h.set('x-qa-user', user?.id || ''); h.set('x-qa-ip', await a.ipKey(ip));
    return a.stub().fetch(new Request('https://hub/ws', { headers: h }));
  }
  if (u.pathname === '/healthz') { const r = await getApp(env).stub().fetch('https://hub/rpc', { method: 'POST', body: '{"m":"stats","a":[]}' }); return Response.json({ ok: r.ok, ...await r.json() }); }
  if (!['GET', 'HEAD'].includes(req.method)) return new Response(null, { status: 405 });
  if (/^\/(assets|js|css|fonts)\/|\.\w{2,12}$/.test(u.pathname)) return null; // Dateien liefert der Hoster
  return secure(new Response(req.method === 'HEAD' ? null : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } }), { 'content-security-policy': CSP });
}
