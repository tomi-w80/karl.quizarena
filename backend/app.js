// HTTP-API auf Basis von Request/Response. Läuft unverändert unter Node (backend/node.js) und als Cloudflare Worker (hosting/).
import { sanitizeQuiz, sanitizeQuestion, problem, isScored, shuffle, estimateMinutes, newId } from '../core/questions.js';
import { sanitizeSettings, THEMES, MODES, AVATARS, HATS } from '../core/settings.js';
import { clean, isBlocked } from '../core/moderation.js';
import { SCHEMA } from './schema.js';
import { randomHex, sha256, hashPass, verifyPass, equal } from './crypto.js';
import { questionsFromCsv, questionsToCsv, template, gameToCsv, review } from './csv.js';

class Fail extends Error { constructor(status, text) { super(text); this.status = status; } }
const fail = (s, t) => { throw new Fail(s, t); };
const DAY = 86400e3, SESSION = 180 * DAY;
const J = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const file = (body, name, type) => new Response(body, { headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store', 'content-disposition': `attachment; filename="${name.replace(/[^\w.-]+/g, '_').slice(0, 80)}"` } });

export async function initDb(db, seed, log = () => {}) {
  await db.batch(SCHEMA.map(s => [s, []]));
  const cur = await db.get('SELECT v FROM settings WHERE k=?', 'seed');
  if (cur?.v === seed.version) return;
  const now = Date.now(), ops = [];
  seed.categories.forEach((c, i) => ops.push(['INSERT INTO categories (id,name,icon,pos) VALUES (?,?,?,?) ON CONFLICT(id) DO NOTHING', [c.id, c.name, c.icon, i]]));
  for (const q of seed.library) ops.push(['INSERT INTO library (id,category,sub,difficulty,type,text,data) VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET category=excluded.category,sub=excluded.sub,difficulty=excluded.difficulty,type=excluded.type,text=excluded.text,data=excluded.data WHERE edited=0', [q.id, q.category, q.sub, q.difficulty, q.type, q.text, JSON.stringify(q)]]);
  for (const z of seed.quizzes) ops.push(['INSERT INTO quizzes (id,owner,builtin,visibility,title,category,difficulty,language,count,duration,created,updated,published,data) VALUES (?,NULL,1,\'public\',?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,category=excluded.category,difficulty=excluded.difficulty,count=excluded.count,duration=excluded.duration,updated=excluded.updated,data=excluded.data WHERE edited=0', [z.id, z.title, z.category, z.difficulty, z.language, z.questions.length, estimateMinutes(z.questions), now, now, now, JSON.stringify(z)]]);
  // Was aus dem Vorrat gestrichen wurde, verschwindet auch aus bestehenden Datenbanken. Von Hand Geändertes bleibt.
  const lib = new Set(seed.library.map(q => q.id)), std = new Set(seed.quizzes.map(z => z.id));
  for (const { id } of await db.all('SELECT id FROM library WHERE edited=0')) if (!lib.has(id)) ops.push(['DELETE FROM library WHERE id=?', [id]]);
  for (const { id } of await db.all('SELECT id FROM quizzes WHERE builtin=1 AND edited=0 AND id LIKE \'start-%\'')) if (!std.has(id)) ops.push(['DELETE FROM quizzes WHERE id=?', [id]], ['DELETE FROM favorites WHERE quiz_id=?', [id]]);
  for (let i = 0; i < ops.length; i += 50) await db.batch(ops.slice(i, i + 50));
  await db.run('INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO NOTHING', 'setup_code', randomHex(8));
  await db.run('INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', 'seed', seed.version);
  log(`Datenbank vorbereitet: ${seed.library.length} Fragen, ${seed.quizzes.length} Quizze`);
}
// Wird vom Raumserver nach jedem Spiel aufgerufen.
export async function saveGame(db, d, res, users) {
  const at = res.at, ops = [];
  if (d.hostUser) ops.push(['INSERT INTO games (id,host,title,mode,players,winner,at,data) VALUES (?,?,?,?,?,?,?,?)', [randomHex(12), d.hostUser, res.title, res.mode, res.players.length, res.compete ? res.players.filter(p => p.rank === 1).map(p => p.name).join(', ') : '', at, JSON.stringify(res)]]);
  for (const u of users) {
    ops.push(['INSERT INTO plays (user_id,quiz_id,title,mode,score,correct,wrong,won,at) VALUES (?,?,?,?,?,?,?,?,?)', [u.userId, res.quizId, res.title, res.mode, u.score, u.correct, u.wrong, u.won ? 1 : 0, at]]);
    for (const a of u.awards) ops.push(['INSERT INTO awards (user_id,award,n,first) SELECT ?,?,1,? FROM users WHERE id=? AND guest=0 ON CONFLICT(user_id,award) DO UPDATE SET n=n+1', [u.userId, a, at, u.userId]]);
  }
  if (ops.length) await db.batch(ops);
}
export async function cleanup(db, media) {
  const now = Date.now();
  await db.batch([
    ['DELETE FROM sessions WHERE expires<?', [now]], ['DELETE FROM limits WHERE until<?', [now]], ['DELETE FROM seen WHERE at<?', [now - 365 * DAY]], ['DELETE FROM rooms WHERE active<?', [now - DAY]],
    ['DELETE FROM games WHERE at<?', [now - 365 * DAY]], ['DELETE FROM plays WHERE at<?', [now - 730 * DAY]],
    ['DELETE FROM reports WHERE done=1 AND at<?', [now - 90 * DAY]], ['DELETE FROM audit WHERE at<?', [now - 365 * DAY]],
  ]);
  for (const u of await db.all('SELECT id FROM users WHERE guest=1 AND seen<? LIMIT 200', now - 180 * DAY)) await wipeUser(db, u.id);
  // Medien, auf die 24 Stunden nach dem Hochladen nichts mehr verweist
  const old = await db.all('SELECT id FROM media WHERE created<? ORDER BY RANDOM() LIMIT 300', now - DAY);
  for (const m of old) {
    const k = `%${m.id}%`, u = await db.get('SELECT 1 x FROM quizzes WHERE data LIKE ? UNION ALL SELECT 1 FROM library WHERE data LIKE ? UNION ALL SELECT 1 FROM templates WHERE data LIKE ? UNION ALL SELECT 1 FROM rooms WHERE data LIKE ? LIMIT 1', k, k, k, k);
    if (!u) { await media.del(m.id); await db.run('DELETE FROM media WHERE id=?', m.id); }
  }
}
async function wipeUser(db, id) {
  await db.batch([
    ['DELETE FROM quizzes WHERE owner=?', [id]], ['DELETE FROM games WHERE host=?', [id]], ['DELETE FROM plays WHERE user_id=?', [id]], ['DELETE FROM seen WHERE user_id=?', [id]], ['DELETE FROM awards WHERE user_id=?', [id]],
    ['DELETE FROM favorites WHERE user_id=?', [id]], ['DELETE FROM templates WHERE user_id=?', [id]], ['UPDATE media SET owner=NULL WHERE owner=?', [id]], ['UPDATE reports SET reporter=NULL WHERE reporter=?', [id]],
    ['DELETE FROM sessions WHERE user_id=?', [id]], ['DELETE FROM users WHERE id=?', [id]],
  ]);
}
function sniff(b) {
  const h = (o, s) => [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (b[0] === 0x89 && h(1, 'PNG')) return ['png', 'image/png']; if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (h(0, 'GIF8')) return ['gif', 'image/gif']; if (h(0, 'RIFF') && h(8, 'WEBP')) return ['webp', 'image/webp']; if (h(0, 'RIFF') && h(8, 'WAVE')) return ['wav', 'audio/wav'];
  if (h(0, 'OggS')) return ['ogg', 'audio/ogg']; if (h(0, 'ID3') || b[0] === 0xff && (b[1] & 0xe6) === 0xe2) return ['mp3', 'audio/mpeg'];
  if (h(4, 'ftyp')) return h(8, 'M4A') ? ['m4a', 'audio/mp4'] : ['mp4', 'video/mp4']; if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return ['webm', 'video/webm'];
  return null;
}
// Cloudflare D1 erlaubt höchstens 50 Bytes je Suchmuster
const like = q => { q = q.replace(/[\\%_]/g, ' '); while (new TextEncoder().encode(q).length > 46) q = q.slice(0, -1); return `%${q}%`; };
const MAXSIZE = { image: 8e6, audio: 15e6, video: 60e6 };

export function createApp({ db, media, hub, config = {} }) {
  const routes = [];
  const on = (method, path, fn, opt = {}) => routes.push({ method, re: new RegExp('^' + path.replace(/:(\w+)/g, '(?<$1>[A-Za-z0-9_.-]+)') + '$'), fn, ...opt });
  const setting = async (k, d) => { const r = await db.get('SELECT v FROM settings WHERE k=?', k); return r ? JSON.parse(r.v) : d; };
  const setSetting = (k, v) => db.run('INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, JSON.stringify(v));
  async function limit(k, max, secs, text = 'Zu viele Versuche. Bitte warte ein paar Minuten.') {
    const now = Date.now();
    const r = await db.get('INSERT INTO limits (k,n,until) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<? THEN 1 ELSE n+1 END, until=CASE WHEN until<? THEN excluded.until ELSE until END RETURNING n', k, now + secs * 1000, now, now);
    if (r.n > max) fail(429, text);
  }
  const ipKey = async c => (await sha256('qa' + c.ip)).slice(0, 20); // IP-Adressen werden nur gekürzt gehasht und kurzzeitig gespeichert
  const themes = async () => { const off = await setting('themes_off', []); return THEMES.filter(t => t === 'standard' || !off.includes(t)); };

  // ---------- Sitzung ----------
  async function userOf(req) {
    const sid = /(?:^|;\s*)qa_sid=([a-f0-9]{64})/.exec(req.headers.get('cookie') || '')?.[1];
    if (!sid) return null;
    const h = await sha256(sid), u = await db.get('SELECT u.*, s.expires FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id=? AND s.expires>?', h, Date.now());
    if (!u || u.disabled) return null;
    if (Date.now() - u.seen > DAY) await db.batch([['UPDATE users SET seen=? WHERE id=?', [Date.now(), u.id]], ['UPDATE sessions SET expires=? WHERE id=?', [Date.now() + SESSION, h]]]);
    u.sid = h; return u;
  }
  const cookie = (c, v, age) => `qa_sid=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${c.url.protocol === 'https:' ? '; Secure' : ''}`;
  async function login(c, uid) { const sid = randomHex(32); await db.run('INSERT INTO sessions (id,user_id,expires) VALUES (?,?,?)', await sha256(sid), uid, Date.now() + SESSION); c.set = cookie(c, sid, SESSION / 1000); }
  // Ohne Konto entsteht erst beim ersten Speichern ein anonymes Gastprofil, das nur an diesem Browser hängt.
  async function ensure(c) {
    if (c.user) return c.user;
    await limit('guest:' + await ipKey(c), 60, 3600);
    const id = randomHex(12), now = Date.now();
    await db.run('INSERT INTO users (id,guest,created,seen) VALUES (?,1,?,?)', id, now, now);
    await login(c, id); return c.user = { id, guest: 1, role: 'user' };
  }
  const pubUser = u => u ? { id: u.id, name: u.name, guest: !!u.guest, admin: u.role === 'admin' } : null;
  const admin = c => c.user?.role === 'admin' ? c.user : fail(403, 'Dieser Bereich ist nur für Administratoren.');
  const audit = (c, action, target = '') => db.run('INSERT INTO audit (at,admin,action,target) VALUES (?,?,?,?)', Date.now(), c.user.name, action, String(target).slice(0, 200));
  const creds = b => {
    const name = clean(b.name, 24), pass = String(b.password || '');
    if (!/^[\p{L}\p{N}_. -]{3,24}$/u.test(name)) fail(400, 'Der Benutzername braucht 3 bis 24 Zeichen (Buchstaben, Ziffern, Leerzeichen, Punkt, Binde- oder Unterstrich).');
    if (isBlocked(name)) fail(400, 'Dieser Benutzername ist nicht erlaubt.');
    if (pass.length < 8 || pass.length > 200) fail(400, 'Das Passwort braucht mindestens 8 Zeichen.');
    return { name, pass };
  };

  on('GET', '/api/boot', async c => ({
    user: pubUser(c.user), categories: await db.all('SELECT c.id,c.name,c.icon,(SELECT COUNT(*) FROM library l WHERE l.category=c.id AND l.active=1) AS n FROM categories c ORDER BY pos,name'),
    themes: await themes(), modes: Object.fromEntries(Object.entries(MODES).map(([k, m]) => [k, { name: m.name, force: m.force, preset: m.preset, own: m.own, gen: m.gen }])), avatars: AVATARS, hats: HATS,
    operator: await setting('operator', config.operator || ''), notice: await setting('notice', ''),
  }));
  on('POST', '/api/auth/register', async c => {
    await limit('reg:' + await ipKey(c), 10, 3600);
    const { name, pass } = creds(c.body);
    if (await db.get('SELECT 1 x FROM users WHERE name=?', name)) fail(409, 'Diesen Benutzernamen gibt es schon.');
    const now = Date.now(), h = await hashPass(pass); let id = c.user?.guest ? c.user.id : null;
    if (id) { await db.run('UPDATE users SET name=?, pass=?, guest=0, seen=? WHERE id=?', name, h, now, id); await db.run('DELETE FROM sessions WHERE user_id=?', id); }
    else { id = randomHex(12); await db.run('INSERT INTO users (id,name,pass,created,seen) VALUES (?,?,?,?,?)', id, name, h, now, now); }
    await login(c, id); return { user: pubUser(await db.get('SELECT * FROM users WHERE id=?', id)) };
  });
  const dummy = hashPass('x');
  on('POST', '/api/auth/login', async c => {
    const name = clean(c.body.name, 24);
    await limit('login:' + await ipKey(c), 20, 600); await limit('loginu:' + name.toLowerCase(), 15, 600);
    const u = await db.get('SELECT * FROM users WHERE name=? AND guest=0', name), ok = await verifyPass(String(c.body.password || '').slice(0, 200), u?.pass || await dummy);
    if (!u || !ok) fail(401, 'Benutzername oder Passwort stimmt nicht.');
    if (u.disabled) fail(403, 'Dieses Konto ist gesperrt.');
    if (c.user?.guest) { // Inhalte des Gastprofils übernehmen
      const g = c.user.id;
      await db.batch([['UPDATE quizzes SET owner=? WHERE owner=?', [u.id, g]], ['UPDATE games SET host=? WHERE host=?', [u.id, g]], ['UPDATE plays SET user_id=? WHERE user_id=?', [u.id, g]], ['UPDATE media SET owner=? WHERE owner=?', [u.id, g]], ['UPDATE templates SET user_id=? WHERE user_id=?', [u.id, g]], ['UPDATE OR IGNORE favorites SET user_id=? WHERE user_id=?', [u.id, g]], ['UPDATE OR IGNORE seen SET user_id=? WHERE user_id=?', [u.id, g]]]);
      await wipeUser(db, g);
    }
    await login(c, u.id); return { user: pubUser(u) };
  });
  on('POST', '/api/auth/logout', async c => { if (c.user) await db.run('DELETE FROM sessions WHERE id=?', c.user.sid); c.set = cookie(c, '', 0); return { ok: true }; });
  on('POST', '/api/auth/password', async c => {
    if (!c.user || c.user.guest) fail(401, 'Bitte melde dich an.'); await limit('pw:' + c.user.id, 10, 600);
    if (!await verifyPass(String(c.body.old || ''), c.user.pass)) fail(403, 'Das bisherige Passwort stimmt nicht.');
    const { pass } = creds({ name: c.user.name, password: c.body.password });
    await db.run('UPDATE users SET pass=? WHERE id=?', await hashPass(pass), c.user.id); await db.run('DELETE FROM sessions WHERE user_id=? AND id<>?', c.user.id, c.user.sid); return { ok: true };
  });
  on('DELETE', '/api/auth/account', async c => {
    if (!c.user) fail(401, 'Es ist kein Profil vorhanden.');
    if (!c.user.guest) { await limit('pw:' + c.user.id, 10, 600); if (!await verifyPass(String(c.body.password || ''), c.user.pass)) fail(403, 'Das Passwort stimmt nicht.'); }
    if (c.user.role === 'admin' && (await db.get("SELECT COUNT(*) n FROM users WHERE role='admin'")).n < 2) fail(400, 'Du bist die einzige Administration. Ernenne zuerst eine zweite Person.');
    await wipeUser(db, c.user.id); c.set = cookie(c, '', 0); return { ok: true };
  });
  on('GET', '/api/auth/export', async c => {
    if (!c.user) fail(401, 'Es ist kein Profil vorhanden.'); const id = c.user.id;
    return file(JSON.stringify({ konto: { name: c.user.name, erstellt: new Date(c.user.created) }, quizze: (await db.all('SELECT data FROM quizzes WHERE owner=?', id)).map(r => JSON.parse(r.data)), spiele: (await db.all('SELECT data FROM games WHERE host=?', id)).map(r => JSON.parse(r.data)), teilnahmen: await db.all('SELECT * FROM plays WHERE user_id=?', id), auszeichnungen: await db.all('SELECT * FROM awards WHERE user_id=?', id) }, null, 2), 'quizarena-meine-daten.json', 'application/json');
  });

  // ---------- Quizze ----------
  const META = 'q.id,q.title,q.category,q.difficulty,q.language,q.count,q.duration,q.plays,q.visibility,q.builtin,q.updated,q.published,json_extract(q.data,\'$.description\') AS description,json_extract(q.data,\'$.cover\') AS cover,json_extract(q.data,\'$.theme\') AS theme';
  const getQuiz = async (c, id, write) => {
    const r = await db.get('SELECT q.*, u.name AS author FROM quizzes q LEFT JOIN users u ON u.id=q.owner WHERE q.id=?', id); if (!r) fail(404, 'Dieses Quiz gibt es nicht (mehr).');
    const own = !!c.user && r.owner === c.user.id, adm = c.user?.role === 'admin' && !!r.builtin;
    if (write ? !(own || adm) : !(own || adm || r.visibility === 'public')) fail(write ? 403 : 404, write ? 'Du darfst dieses Quiz nicht bearbeiten.' : 'Dieses Quiz gibt es nicht oder es ist privat.');
    r.own = own; r.edit = own || adm; r.d = JSON.parse(r.data); r.d.questions = r.d.questions.map(sanitizeQuestion); return r; // ergänzt Felder, die ältere Versionen noch nicht kannten
  };
  const cols = z => [z.title || 'Unbenanntes Quiz', z.category, z.difficulty, z.language, z.questions.length, z.duration || estimateMinutes(z.questions)];
  const quizProblems = z => { const p = z.questions.map((q, i) => ({ i, id: q.id, text: problem(q) })).filter(x => x.text); if (!z.title) p.unshift({ i: -1, text: 'Der Titel fehlt.' }); if (!z.questions.length) p.push({ i: -1, text: 'Das Quiz hat noch keine Fragen.' }); return p; };
  on('GET', '/api/quizzes', async c => {
    const g = k => c.url.searchParams.get(k) || '', scope = g('scope'), w = [], a = [];
    if (scope === 'mine') { if (!c.user) return { items: [], more: false }; w.push('q.owner=?'); a.push(c.user.id); }
    else if (scope === 'favorites') { if (!c.user) return { items: [], more: false }; w.push('q.id IN (SELECT quiz_id FROM favorites WHERE user_id=?)', "(q.visibility='public' OR q.owner=?)"); a.push(c.user.id, c.user.id); }
    else w.push("q.visibility='public'");
    if (g('category')) { w.push('q.category=?'); a.push(g('category')); }
    if (g('difficulty')) { w.push('q.difficulty=?'); a.push(+g('difficulty')); }
    if (g('language')) { w.push('q.language=?'); a.push(g('language')); }
    if (g('q')) { w.push("(q.title LIKE ? ESCAPE '\\' OR json_extract(q.data,'$.description') LIKE ? ESCAPE '\\')"); const k = like(g('q')); a.push(k, k); }
    const range = (k, col) => { const m = /^(\d*)-(\d*)$/.exec(g(k)); if (m) { if (m[1]) { w.push(col + '>=?'); a.push(+m[1]); } if (m[2]) { w.push(col + '<=?'); a.push(+m[2]); } } };
    range('count', 'q.count'); range('duration', 'q.duration');
    const sort = { new: 'q.published DESC', plays: 'q.plays DESC', title: 'q.title COLLATE NOCASE', updated: 'q.updated DESC' }[g('sort')] || (scope === 'mine' ? 'q.updated DESC' : 'q.plays DESC, q.builtin DESC'), off = Math.max(0, +g('offset') || 0);
    const l = await db.all(`SELECT ${META}, u.name AS author, ${c.user ? '(SELECT 1 FROM favorites f WHERE f.user_id=? AND f.quiz_id=q.id)' : 'NULL'} AS fav FROM quizzes q LEFT JOIN users u ON u.id=q.owner WHERE ${w.join(' AND ')} ORDER BY ${sort}, q.id LIMIT 41 OFFSET ?`, ...(c.user ? [c.user.id] : []), ...a, off);
    return { items: l.slice(0, 40), more: l.length > 40 };
  });
  async function insertQuiz(c, z) {
    const u = await ensure(c), n = (await db.get('SELECT COUNT(*) n FROM quizzes WHERE owner=?', u.id)).n;
    if (n >= 300) fail(400, 'Du hast das Maximum von 300 Quizzen erreicht.');
    const id = randomHex(8), now = Date.now();
    await db.run("INSERT INTO quizzes (id,owner,visibility,title,category,difficulty,language,count,duration,created,updated,data) VALUES (?,?,'private',?,?,?,?,?,?,?,?,?)", id, u.id, ...cols(z), now, now, JSON.stringify(z)); return id;
  }
  // Eigene Fragen: ein privates Quiz je Person, das ohne Editor befüllt wird
  const OWN = 'Meine Fragen', ownRow = u => db.get("SELECT id,data FROM quizzes WHERE owner=? AND id LIKE 'mf-%' ORDER BY updated DESC LIMIT 1", u), ownQs = r => r ? JSON.parse(r.data).questions.map(sanitizeQuestion) : [], ownView = (id, qs) => ({ id, items: qs.map(q => ({ ...q, problem: problem(q) || undefined })).reverse() });
  const ownSave = (id, d, qs) => { const z = sanitizeQuiz({ ...d, questions: qs }); return db.run('UPDATE quizzes SET count=?,duration=?,updated=?,data=? WHERE id=?', z.questions.length, estimateMinutes(z.questions), Date.now(), JSON.stringify(z), id); };
  const reihe = new Map(), nacheinander = (u, f) => { const p = (reihe.get(u) || Promise.resolve()).then(f, f); reihe.set(u, p); const weg = () => { if (reihe.get(u) === p) reihe.delete(u); }; p.then(weg, weg); return p; }; // zwei Speichervorgänge derselben Person überschreiben sich nicht
  on('GET', '/api/own', async c => { const r = c.user ? await ownRow(c.user.id) : null; return ownView(r?.id || null, ownQs(r)); });
  on('POST', '/api/own', async c => {
    const u = await ensure(c); await limit('own:' + u.id, 300, 3600); const q = sanitizeQuestion(c.body.q), p = problem(q); if (p) fail(400, p); return nacheinander(u.id, async () => {
    let r = await ownRow(u.id); if (!r) { const old = await insertQuiz(c, sanitizeQuiz({ title: OWN, category: 'gemischt', difficulty: 2, questions: [] })), id = 'mf-' + old; await db.run('UPDATE quizzes SET id=? WHERE id=?', id, old); r = await ownRow(u.id); }
    const qs = ownQs(r), i = qs.findIndex(x => x.id === q.id); if (i >= 0) qs[i] = q; else if (qs.length >= 200) fail(400, 'Mehr als 200 eigene Fragen sind nicht möglich.'); else qs.push(q);
    await ownSave(r.id, JSON.parse(r.data), qs); return ownView(r.id, qs);
  }); });
  on('DELETE', '/api/own/:id', c => nacheinander(c.user?.id, async () => { const r = c.user ? await ownRow(c.user.id) : null; if (!r) fail(404, 'Diese Frage gibt es nicht mehr.'); const qs = ownQs(r).filter(q => q.id !== c.p.id); await ownSave(r.id, JSON.parse(r.data), qs); return ownView(r.id, qs); }));
  on('POST', '/api/quizzes', async c => { await limit('newq:' + await ipKey(c), 120, 3600); return { id: await insertQuiz(c, sanitizeQuiz(c.body)) }; }, { max: 1.5e6 });
  on('GET', '/api/quizzes/:id', async c => {
    const r = await getQuiz(c, c.p.id), best = c.user ? (await db.get("SELECT MAX(score) b FROM plays WHERE user_id=? AND quiz_id=? AND mode='solo'", c.user.id, r.id))?.b : null;
    const o = { id: r.id, visibility: r.visibility, builtin: !!r.builtin, own: r.own, edit: r.edit, author: r.author, plays: r.plays, updated: r.updated, best, fresh: r.d.pool ? true : undefined, fav: c.user ? !!await db.get('SELECT 1 x FROM favorites WHERE user_id=? AND quiz_id=?', c.user.id, r.id) : false };
    // Lösungen sieht nur, wer das Quiz bearbeiten darf.
    if (r.edit) return { ...o, quiz: r.d, problems: quizProblems(r.d) };
    return { ...o, quiz: { ...r.d, questions: r.d.questions.map(q => ({ type: q.type, text: q.text, difficulty: q.difficulty, bonus: q.bonus, time: q.time })) } };
  });
  on('PUT', '/api/quizzes/:id', async c => {
    const r = await getQuiz(c, c.p.id, true), z = sanitizeQuiz(c.body), p = quizProblems(z); let vis = r.visibility, hidden = false;
    if (vis === 'public' && p.length && !r.builtin) { vis = 'private'; hidden = true; }
    await db.run('UPDATE quizzes SET title=?,category=?,difficulty=?,language=?,count=?,duration=?,visibility=?,updated=?,edited=1,data=? WHERE id=?', ...cols(z), vis, Date.now(), JSON.stringify(z), r.id);
    if (r.builtin) await audit(c, 'Vorgefertigtes Quiz bearbeitet', z.title);
    return { ok: true, problems: p, visibility: vis, hidden };
  }, { max: 1.5e6 });
  on('POST', '/api/quizzes/:id/visibility', async c => {
    const r = await getQuiz(c, c.p.id, true), pub = c.body.public === true;
    if (pub) {
      if (c.user.guest) fail(403, 'Zum Veröffentlichen brauchst du ein kostenloses Konto.');
      const p = quizProblems(r.d); if (p.length) fail(400, `Noch nicht fertig: ${p[0].i >= 0 ? `Frage ${p[0].i + 1}: ` : ''}${p[0].text}`);
      if (isBlocked(r.d.title + ' ' + r.d.description)) fail(400, 'Titel oder Beschreibung enthalten unzulässige Begriffe.');
    }
    await db.run('UPDATE quizzes SET visibility=?, published=? WHERE id=?', pub ? 'public' : 'private', pub ? Date.now() : null, r.id); return { visibility: pub ? 'public' : 'private' };
  });
  on('DELETE', '/api/quizzes/:id', async c => { const r = await getQuiz(c, c.p.id, true); await db.batch([r.builtin ? ["UPDATE quizzes SET visibility='private', edited=1 WHERE id=?", [r.id]] : ['DELETE FROM quizzes WHERE id=?', [r.id]], ['DELETE FROM favorites WHERE quiz_id=?', [r.id]]]); if (r.builtin) await audit(c, 'Vorgefertigtes Quiz gelöscht', r.title); return { ok: true }; });
  on('POST', '/api/quizzes/:id/copy', async c => { const r = await getQuiz(c, c.p.id); return { id: await insertQuiz(c, sanitizeQuiz({ ...r.d, title: (r.d.title + ' (Kopie)').slice(0, 100) })) }; });
  on('POST', '/api/quizzes/:id/favorite', async c => { const u = await ensure(c); await getQuiz(c, c.p.id); await db.run(c.body.on ? 'INSERT OR IGNORE INTO favorites (user_id,quiz_id) VALUES (?,?)' : 'DELETE FROM favorites WHERE user_id=? AND quiz_id=?', u.id, c.p.id); return { ok: true }; });
  on('POST', '/api/quizzes/:id/report', async c => { await limit('rep:' + await ipKey(c), 10, 3600); const r = await getQuiz(c, c.p.id), reason = clean(c.body.reason, 500); if (!reason) fail(400, 'Bitte beschreibe kurz, was nicht stimmt.'); await db.run('INSERT INTO reports (id,quiz_id,reason,reporter,at) VALUES (?,?,?,?,?)', randomHex(8), r.id, reason, c.user?.id || null, Date.now()); return { ok: true }; });
  on('GET', '/api/quizzes/:id/export', async c => { const r = await getQuiz(c, c.p.id, true); return c.url.searchParams.get('format') === 'csv' ? file(questionsToCsv(r.d.questions), r.title + '.csv', 'text/csv') : file(JSON.stringify({ format: 'quizarena', version: 2, ...r.d }, null, 2), r.title + '.json', 'application/json'); });
  on('GET', '/api/csv-template', async () => file(template(), 'quizarena-vorlage.csv', 'text/csv'));
  on('POST', '/api/import', async c => {
    await limit('imp:' + await ipKey(c), 60, 3600); let raw, meta = {};
    try {
      const t = String(c.body.content || '');
      if (/^\s*[\[{]/.test(t)) { const o = JSON.parse(t); raw = Array.isArray(o) ? o : o.questions; if (!Array.isArray(raw)) throw new Error('In der JSON-Datei fehlt die Liste „questions“.'); const { questions, ...m } = sanitizeQuiz(Array.isArray(o) ? {} : o); meta = m; }
      else raw = questionsFromCsv(t);
    } catch (e) { fail(400, e instanceof SyntaxError ? 'Die JSON-Datei ist beschädigt und kann nicht gelesen werden.' : e.message); }
    if (!raw.length) fail(400, 'In der Datei wurden keine Fragen gefunden.');
    return { meta, items: review(raw) };
  }, { max: 1.5e6 });

  // ---------- Fragenbibliothek ----------
  on('GET', '/api/library', async c => {
    const g = k => c.url.searchParams.get(k) || '', w = ['active=1'], a = [];
    for (const k of ['category', 'sub', 'type']) if (g(k)) { w.push(k + '=?'); a.push(g(k)); }
    if (g('difficulty')) { w.push('difficulty=?'); a.push(+g('difficulty')); }
    if (g('q')) { w.push("text LIKE ? ESCAPE '\\'"); a.push(like(g('q'))); }
    const W = w.join(' AND '), off = Math.max(0, +g('offset') || 0);
    return { total: (await db.get(`SELECT COUNT(*) n FROM library WHERE ${W}`, ...a)).n, items: (await db.all(`SELECT id,data FROM library WHERE ${W} ORDER BY category,sub,id LIMIT 30 OFFSET ?`, ...a, off)).map(r => ({ ...sanitizeQuestion(JSON.parse(r.data)), id: r.id })), subs: g('category') ? (await db.all('SELECT DISTINCT sub FROM library WHERE active=1 AND category=? ORDER BY sub', g('category'))).map(r => r.sub) : [] };
  });
  // Zieht Fragen aus der Bibliothek: zuerst solche, die diese Person noch nie oder am längsten nicht hatte,
  // gleichmäßig über Kategorien und Themen verteilt und ohne zwei Fragen zum selben Land in einer Runde.
  const KIND = { std: "type NOT IN ('map','audio') AND data NOT LIKE '%/assets/flags/%'", flag: "type<>'map' AND data LIKE '%/assets/flags/%'", map: "type='map'", audio: "type='audio'" };
  async function draw({ n, cat = [], sub = [], not = [], kind, diff, types = [] }, user, used = new Set()) {
    const w = ['active=1'], a = [], within = (col, l, no) => { if (l.length) { w.push(`${col} ${no ? 'NOT ' : ''}IN (${l.map(() => '?')})`); a.push(...l); } };
    within('category', cat); within('sub', sub); within('sub', not, true); within('type', types); if (KIND[kind]) w.push(`(${KIND[kind]})`); if ([1, 2, 3].includes(+diff)) { w.push('difficulty=?'); a.push(+diff); }
    const rows = await db.all(`SELECT id,category,sub,(SELECT at FROM seen WHERE user_id=? AND qid=library.id) at FROM library WHERE ${w.join(' AND ')}`, user || '', ...a), l = shuffle(rows).sort((x, y) => (x.at || 0) - (y.at || 0));
    const nc = new Set(l.map(r => r.category)).size, ns = new Set(l.map(r => r.category + r.sub)).size, out = [], cn = {}, sn = {}, fact = id => id.slice(id.indexOf('-') + 1);
    const caps = [[Math.max(1, Math.floor(n / Math.max(1, nc))), Math.max(1, Math.ceil(n / Math.max(1, ns)))], [Math.ceil(n / Math.max(1, nc)), Math.max(1, Math.ceil(n / Math.max(1, ns)))], [Math.ceil(n / Math.max(1, nc)), Math.max(2, Math.ceil(2 * n / Math.max(1, ns)))], [Infinity, Infinity]];
    // Zuerst nur Ungesehenes; reicht das nicht, kommen die Fragen dazu, die am längsten her sind
    for (const [seen, [cc, sc]] of [...caps.map(c => [false, c]), ...caps.map(c => [true, c])]) for (const r of l) {
      if (out.length >= n) break; const s = r.category + r.sub, f = fact(r.id);
      if (!seen && r.at || used.has(f) || (cn[r.category] || 0) >= cc || (sn[s] || 0) >= sc) continue;
      used.add(f); cn[r.category] = (cn[r.category] || 0) + 1; sn[s] = (sn[s] || 0) + 1; out.push(r.id);
    }
    const data = new Map(); for (let i = 0; i < out.length; i += 50) { const part = out.slice(i, i + 50); for (const r of await db.all(`SELECT id,data FROM library WHERE id IN (${part.map(() => '?')})`, ...part)) data.set(r.id, JSON.parse(r.data)); }
    return shuffle(out).map(id => ({ ...sanitizeQuestion(data.get(id)), id: newId(), lib: id }));
  }
  const remember = async (user, qs) => { const now = Date.now(), ids = [...new Set(qs.map(q => q.lib).filter(Boolean))]; for (const q of qs) delete q.lib; for (let i = 0; i < ids.length; i += 50) await db.batch(ids.slice(i, i + 50).map(id => ['INSERT INTO seen (user_id,qid,at) VALUES (?,?,?) ON CONFLICT(user_id,qid) DO UPDATE SET at=excluded.at', [user, id, now]])); };
  const howMany = (v, d = 10) => Math.min(100, Math.max(1, parseInt(v) || d));
  async function randomQuestions({ categories, difficulty, count, time }, user, used) {
    const cat = (Array.isArray(categories) ? categories : []).filter(x => typeof x === 'string').slice(0, 30), qs = await draw({ n: howMany(count), cat, diff: difficulty }, user, used);
    return qs.map(q => time !== undefined && time !== null && time !== '' ? { ...sanitizeQuestion({ ...q, time: +time }), lib: q.lib } : q);
  }
  // Fertige Quizze von QuizArena beschreiben nur, welche Themen vorkommen; die Fragen werden bei jedem Spiel neu gezogen.
  async function fromPool(pool, spec, user, used) {
    const diff = +spec.difficulty || 0, sum = pool.picks.reduce((a, p) => a + p.n, 0), want = +spec.count && !pool.plan ? Math.min(+spec.count, 100) : sum, got = []; let rest = want;
    for (const [i, p] of pool.picks.entries()) { const n = i === pool.picks.length - 1 ? rest : Math.min(rest, Math.round(p.n * want / sum)); rest -= n; got.push(n ? await draw({ ...p, n, ...(diff ? { diff } : {}) }, user, used) : []); }
    const fix = q => pool.time ? { ...q, time: pool.time } : q;
    if (pool.plan) return pool.plan.map(x => typeof x === 'number' ? got[x].shift() : { ...sanitizeQuestion(x), id: newId() }).filter(Boolean).map(fix);
    return (pool.keep ? got.flat() : shuffle(got.flat())).map(fix);
  }
  on('POST', '/api/quizzes/random', async c => {
    const qs = await randomQuestions(c.body, c.user?.id); if (!qs.length) fail(400, 'Für diese Auswahl gibt es keine Fragen in der Bibliothek.');
    const cats = c.body.categories || []; return { id: await insertQuiz(c, sanitizeQuiz({ title: clean(c.body.title, 100) || 'Zufallsquiz', category: cats.length === 1 ? cats[0] : 'gemischt', difficulty: c.body.difficulty || 2, questions: qs })), count: qs.length };
  });
  on('GET', '/api/templates', async c => c.user ? { items: (await db.all('SELECT id,name,data FROM templates WHERE user_id=? ORDER BY name', c.user.id)).map(r => ({ id: r.id, name: r.name, q: sanitizeQuestion(JSON.parse(r.data)) })) } : { items: [] });
  on('POST', '/api/templates', async c => { const u = await ensure(c), q = sanitizeQuestion(c.body.q); if ((await db.get('SELECT COUNT(*) n FROM templates WHERE user_id=?', u.id)).n >= 200) fail(400, 'Mehr als 200 Vorlagen sind nicht möglich.'); await db.run('INSERT INTO templates (id,user_id,name,data) VALUES (?,?,?,?)', randomHex(8), u.id, clean(c.body.name, 80) || q.text.slice(0, 80) || 'Vorlage', JSON.stringify(q)); return { ok: true }; });
  on('DELETE', '/api/templates/:id', async c => { await db.run('DELETE FROM templates WHERE id=? AND user_id=?', c.p.id, c.user?.id || ''); return { ok: true }; });

  // ---------- Medien ----------
  on('POST', '/api/media', async c => {
    const u = await ensure(c); await limit('up:' + u.id, 100, 3600, 'Du hast sehr viele Dateien hochgeladen. Bitte warte etwas.');
    const b = c.bytes, t = sniff(b); if (!t) fail(415, 'Dieses Dateiformat wird nicht unterstützt. Erlaubt sind PNG, JPG, GIF, WebP, MP3, OGG, WAV, M4A, MP4 und WebM.');
    const kind = t[1].split('/')[0], want = c.url.searchParams.get('kind'); let [ext, type] = t;
    if (want === 'audio' && ext === 'mp4') { ext = 'm4a'; type = 'audio/mp4'; } else if (want === 'video' && ext === 'ogg' || want && want !== kind && !(want === 'audio' && ext === 'webm')) fail(415, `Hier wird eine ${{ image: 'Bild', audio: 'Audio', video: 'Video' }[want] || 'andere '}datei erwartet.`);
    if (b.length > MAXSIZE[kind]) fail(413, `Die Datei ist zu groß. Erlaubt sind ${MAXSIZE[kind] / 1e6} MB.`);
    const used = (await db.get('SELECT COALESCE(SUM(size),0) s FROM media WHERE owner=?', u.id)).s, quota = u.guest ? 80e6 : 400e6;
    if (used + b.length > quota) fail(413, `Dein Speicherplatz (${quota / 1e6} MB) ist voll. Lösche Quizze mit großen Medien.`);
    const id = `${randomHex(16)}.${ext}`; await media.put(id, b, type);
    await db.run('INSERT INTO media (id,owner,type,size,created) VALUES (?,?,?,?,?)', id, u.id, type, b.length, Date.now()); return { url: '/media/' + id };
  }, { raw: true, max: 60e6 });
  on('GET', '/media/:id', async c => {
    if (!/^[a-f0-9]{32}\.[a-z0-9]{3,4}$/.test(c.p.id)) fail(404, 'Datei nicht gefunden.');
    const m = /^bytes=(\d*)-(\d*)$/.exec(c.req.headers.get('range') || ''), r = await media.get(c.p.id, m && (m[1] || m[2]) ? { start: m[1] ? +m[1] : null, end: m[2] ? +m[2] : null } : null);
    if (!r) fail(404, 'Datei nicht gefunden.');
    const h = { 'content-type': { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm' }[c.p.id.split('.')[1]], 'cache-control': 'public, max-age=31536000, immutable', 'accept-ranges': 'bytes', 'content-security-policy': "default-src 'none'; sandbox" };
    if (r.range) { if (r.range.start >= r.size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${r.size}` } }); h['content-range'] = `bytes ${r.range.start}-${r.range.end}/${r.size}`; h['content-length'] = String(r.range.end - r.range.start + 1); return new Response(r.body, { status: 206, headers: h }); }
    h['content-length'] = String(r.size); return new Response(r.body, { headers: h });
  });

  // ---------- Räume ----------
  async function part(c, spec, mode, used = new Set()) {
    if (spec?.quizId) {
      const r = await getQuiz(c, String(spec.quizId));
      if (r.d.pool && !spec.only) {
        const qs = await fromPool(r.d.pool, { ...spec, difficulty: mode === 'expert' ? 3 : spec.difficulty }, c.user?.id, used); if (!qs.length) fail(400, 'In diesem Quiz gibt es keine Fragen mit dem gewählten Schwierigkeitsgrad.');
        await db.run('UPDATE quizzes SET plays=plays+1 WHERE id=?', r.id); return { title: r.d.title, quizId: r.id, category: r.category, difficulty: r.difficulty, theme: r.d.theme, music: r.d.music, questions: qs };
      }
      let qs = r.d.questions.filter(q => !problem(q));
      if (Array.isArray(spec.only) && r.edit) qs = r.d.questions.filter(q => spec.only.includes(q.id) && !problem(q));
      if (!qs.length) { const p = quizProblems(r.d)[0]; fail(400, 'Dieses Quiz hat noch keine spielbaren Fragen.' + (p ? ' ' + p.text : '')); }
      if (+spec.difficulty) { qs = qs.filter(q => q.difficulty === +spec.difficulty); if (!qs.length) fail(400, 'In diesem Quiz gibt es keine Fragen mit dem gewählten Schwierigkeitsgrad.'); }
      if (+spec.count && +spec.count < qs.length) { const keep = new Set(shuffle(qs.map((_, i) => i)).slice(0, +spec.count)); qs = qs.filter((_, i) => keep.has(i)); }
      if (!spec.only) await db.run('UPDATE quizzes SET plays=plays+1 WHERE id=?', r.id);
      return { title: r.d.title, quizId: r.id, category: r.category, difficulty: r.difficulty, theme: r.d.theme, music: r.d.music, questions: qs };
    }
    const rd = spec?.random || {}, qs = await randomQuestions({ ...rd, difficulty: mode === 'expert' ? 3 : rd.difficulty }, c.user?.id, used);
    if (!qs.length) fail(400, 'Für diese Auswahl gibt es keine Fragen in der Bibliothek.');
    const cats = Array.isArray(rd.categories) ? rd.categories : [], n = cats.length ? (await db.all(`SELECT name FROM categories WHERE id IN (${cats.slice(0, 30).map(() => '?')})`, ...cats.slice(0, 30))).map(x => x.name) : [];
    return { title: n.length ? (n.length > 2 ? 'Gemischte Fragen' : n.join(' und ')) : 'Gemischte Fragen', quizId: null, category: cats.length === 1 ? cats[0] : 'gemischt', difficulty: +rd.difficulty || 2, questions: qs };
  }
  // Modi mit eigenem Fragenvorrat: Themen und Anzahl wählt der Gastgeber
  const GEN = {
    maps: { cat: 'geografie', theme: 'weltreise', topics: { flaggen: ['Flagge und Karte'], umrisse: ['Umriss und Karte'], eintippen: ['Land eintippen'], landkreise: ['Landkreise auf der Karte'], fluesse: ['Flüsse auf der Karte'], meere: ['Meere auf der Karte'], staedte: ['Städte auf der Karte'], laender: ['Länder auf der Karte'] } },
    melody: { cat: null, theme: 'neon', topics: { kinder: ['Kinderlieder erkennen'], volk: ['Volkslieder erkennen'], weihnachten: ['Weihnachtslieder erkennen'], klassik: ['Klassik erkennen'], welt: ['Lieder der Welt erkennen'] } },
  };
  async function buildGame(c, b, mode) {
    const g = await buildFresh(c, b, mode); await remember(c.user.id, g.questions);
    if (!MODES[mode].own) g.src = JSON.parse(JSON.stringify({ quizId: b.quizId, only: b.only, count: b.count, difficulty: b.difficulty, random: b.random, rounds: b.rounds, title: b.title, gen: b.gen, mine: b.mine })); return g;
  }
  async function buildFresh(c, b, mode) {
    const G = GEN[MODES[mode].gen];
    if (G) {
      const g = b.gen || {}, all = Object.keys(G.topics), on = (Array.isArray(g.topics) ? g.topics : []).filter(t => all.includes(t)), use = shuffle(on.length ? on : all), n = howMany(g.count), used = new Set(), qs = [];
      for (const [i, t] of use.entries()) { const k = Math.floor(n / use.length) + (i < n % use.length ? 1 : 0); if (k) qs.push(...await draw({ n: k, cat: G.cat ? [G.cat] : [], sub: G.topics[t], diff: g.difficulty }, c.user?.id, used)); }
      if (qs.length < n) qs.push(...await draw({ n: n - qs.length, cat: G.cat ? [G.cat] : [], sub: use.flatMap(t => G.topics[t]), diff: g.difficulty }, c.user?.id, used));
      if (!qs.length) fail(400, 'Für diese Auswahl gibt es keine Fragen in der Bibliothek.');
      return { title: MODES[mode].name, quizId: null, category: G.cat || 'musik', difficulty: +g.difficulty || 2, theme: G.theme, questions: shuffle(qs), rounds: [{ title: MODES[mode].name, end: qs.length - 1 }] };
    }
    if (MODES[mode].own) return { title: MODES[mode].name, quizId: null, category: 'gemischt', difficulty: 2, questions: [], rounds: [] };
    if (mode === 'tournament') {
      const rs = (Array.isArray(b.rounds) ? b.rounds : []).slice(0, 8); if (rs.length < 2) fail(400, 'Ein Turnier braucht mindestens zwei Runden.');
      const questions = [], rounds = [], used = new Set();
      for (const r of rs) { const p = await part(c, r, mode, used); questions.push(...p.questions); rounds.push({ title: clean(r.title, 40) || p.title, end: questions.length - 1 }); }
      return { title: clean(b.title, 80) || 'Turnier', quizId: null, category: 'gemischt', difficulty: 2, questions, rounds };
    }
    const p = await part(c, b, mode); let qs = p.questions;
    if (mode === 'survey') { qs = qs.filter(q => !isScored(q)); if (!qs.some(q => q.type !== 'slide')) fail(400, 'Der Umfragemodus braucht ein Quiz mit Umfragen, offenen Fragen, Wortwolken oder Bewertungen.'); }
    if (mode === 'expert') { qs = qs.filter(q => q.difficulty === 3 || q.type === 'slide'); if (!qs.some(q => q.type !== 'slide')) fail(400, 'Der Expertenmodus braucht ein Quiz mit schweren Fragen.'); }
    // Auf Wunsch eigene Fragen an zufälligen Stellen dazumischen
    const extra = Math.min(50, Math.max(0, parseInt(b.mine) || 0)); if (extra && mode !== 'survey' && mode !== 'expert') { const da = new Set(qs.map(q => q.id)); for (const q of shuffle(ownQs(await ownRow(c.user.id)).filter(q => !problem(q) && !da.has(q.id))).slice(0, extra)) qs.splice(Math.floor(Math.random() * (qs.length + 1)), 0, q); }
    if (qs.length > 100) qs = qs.slice(0, 100);
    return { ...p, questions: qs, rounds: [{ title: p.title, end: qs.length - 1 }] };
  }
  on('POST', '/api/rooms', async c => {
    await limit('room:' + await ipKey(c), 60, 3600, 'Du hast sehr viele Räume erstellt. Bitte warte etwas.');
    const u = await ensure(c), s = sanitizeSettings(c.body.settings, await themes()), game = await buildGame(c, c.body, s.mode);
    if (s.theme === 'standard' && c.body.settings?.theme == null && game.theme) s.theme = sanitizeSettings({ theme: game.theme }, await themes()).theme;
    delete game.theme; delete game.music;
    const pw = String(c.body.password || '').slice(0, 100), r = await hub.create({ hostUser: u.id, settings: s, passHash: pw ? await hashPass(pw, 1) : '', game, test: c.body.test === true && s.mode === 'solo' });
    if (r.error) fail(503, r.error); return r;
  });
  on('POST', '/api/rooms/:code/reload', async c => {
    await ensure(c); const mode = Object.hasOwn(MODES, c.body.mode) ? c.body.mode : 'classic', from = c.body.same === true ? await hub.source(c.p.code, String(c.body.token || '')) : null; if (from?.error) fail(400, from.error);
    if (from && !from.src) return { same: true }; // Raum aus einer älteren Version: dieselben Fragen noch einmal
    const game = await buildGame(c, from ? from.src : c.body, from ? from.mode : mode); delete game.theme; delete game.music;
    const r = await hub.reload(c.p.code, String(c.body.token || ''), game); if (r.error) fail(400, r.error); return r;
  });
  on('GET', '/api/rooms/public', async () => ({ items: await hub.listPublic() }));
  on('GET', '/api/rooms/mine', async c => ({ items: c.user ? await hub.mine(c.user.id) : [] }));
  on('GET', '/api/rooms/:code', async c => { const r = await hub.info(c.p.code.replace(/\D/g, ''), await ipKey(c)); if (r.error) fail(r.status, r.error); return r; });

  // ---------- Verlauf ----------
  on('GET', '/api/games', async c => ({ items: c.user ? await db.all('SELECT id,title,mode,players,winner,at FROM games WHERE host=? ORDER BY at DESC LIMIT 200', c.user.id) : [] }));
  const game = async c => { const r = await db.get('SELECT * FROM games WHERE id=? AND host=?', c.p.id, c.user?.id || ''); if (!r) fail(404, 'Diesen Spielverlauf gibt es nicht.'); return JSON.parse(r.data); };
  on('GET', '/api/games/:id', game);
  on('GET', '/api/games/:id/csv', async c => { const g = await game(c); return file(gameToCsv(g), `Ergebnis_${g.title}.csv`, 'text/csv'); });
  on('DELETE', '/api/games/:id', async c => { await db.run('DELETE FROM games WHERE id=? AND host=?', c.p.id, c.user?.id || ''); return { ok: true }; });
  on('GET', '/api/stats', async c => {
    if (!c.user) return { total: null, recent: [], awards: [], best: [] }; const id = c.user.id;
    return { total: await db.get('SELECT COUNT(*) games, COALESCE(SUM(won),0) wins, COALESCE(SUM(correct),0) correct, COALESCE(SUM(wrong),0) wrong, COALESCE(MAX(score),0) best, COALESCE(SUM(score),0) score FROM plays WHERE user_id=?', id), hosted: (await db.get('SELECT COUNT(*) n FROM games WHERE host=?', id)).n, recent: await db.all('SELECT title,mode,score,correct,wrong,won,at FROM plays WHERE user_id=? ORDER BY at DESC LIMIT 30', id), awards: await db.all('SELECT award,n,first FROM awards WHERE user_id=? ORDER BY n DESC', id), best: await db.all("SELECT title, MAX(score) score, COUNT(*) n FROM plays WHERE user_id=? AND mode='solo' AND quiz_id IS NOT NULL GROUP BY quiz_id ORDER BY MAX(at) DESC LIMIT 20", id) };
  });

  // ---------- Administration ----------
  on('POST', '/api/admin/claim', async c => {
    if (!c.user || c.user.guest) fail(401, 'Bitte melde dich zuerst mit einem Konto an.'); await limit('claim:' + await ipKey(c), 5, 3600); await limit('claim', 30, 3600);
    const code = await db.get("SELECT v FROM settings WHERE k='setup_code'"); if (!code || !equal(String(c.body.code || '').trim(), code.v)) fail(403, 'Der Einrichtungscode stimmt nicht.');
    await db.batch([["UPDATE users SET role='admin' WHERE id=?", [c.user.id]], ["DELETE FROM settings WHERE k='setup_code'", []]]); return { ok: true };
  });
  const A = (m, p, fn, o) => on(m, '/api/admin' + p, async c => { admin(c); return fn(c); }, o);
  A('GET', '/overview', async () => { const n = async (s, ...a) => (await db.get(s, ...a)).n, d = Date.now() - 30 * DAY; return { users: await n('SELECT COUNT(*) n FROM users WHERE guest=0'), guests: await n('SELECT COUNT(*) n FROM users WHERE guest=1'), quizzes: await n('SELECT COUNT(*) n FROM quizzes WHERE builtin=0'), publicQuizzes: await n("SELECT COUNT(*) n FROM quizzes WHERE visibility='public' AND builtin=0"), library: await n('SELECT COUNT(*) n FROM library WHERE active=1'), games: await n('SELECT COUNT(*) n FROM games'), games30: await n('SELECT COUNT(*) n FROM games WHERE at>?', d), media: await db.get('SELECT COUNT(*) n, COALESCE(SUM(size),0) size FROM media'), reports: await n('SELECT COUNT(*) n FROM reports WHERE done=0'), live: await hub.stats(), themesOff: await setting('themes_off', []), notice: await setting('notice', ''), operator: await setting('operator', config.operator || ''), audit: await db.all('SELECT * FROM audit ORDER BY at DESC LIMIT 40') }; });
  A('GET', '/rooms', async () => ({ items: (await hub.listAll()).map(({ hostUser, ...r }) => r) }));
  A('DELETE', '/rooms/:code', async c => { await audit(c, 'Raum beendet', c.p.code); return hub.end(c.p.code); });
  A('GET', '/users', async c => ({ items: await db.all('SELECT u.id,u.name,u.role,u.disabled,u.created,u.seen,(SELECT COUNT(*) FROM quizzes q WHERE q.owner=u.id) quizzes FROM users u WHERE guest=0 AND name LIKE ? ORDER BY name LIMIT 200', like(c.url.searchParams.get('q') || '')) }));
  A('POST', '/users/:id', async c => {
    const u = await db.get('SELECT * FROM users WHERE id=? AND guest=0', c.p.id); if (!u) fail(404, 'Dieses Konto gibt es nicht.'); const b = c.body, self = u.id === c.user.id;
    if (self && (b.role || b.disabled || b.delete)) fail(400, 'Das eigene Konto lässt sich hier nicht ändern.');
    if (b.password) { creds({ name: u.name, password: b.password }); await db.run('UPDATE users SET pass=? WHERE id=?', await hashPass(b.password), u.id); await db.run('DELETE FROM sessions WHERE user_id=?', u.id); await audit(c, 'Passwort zurückgesetzt', u.name); }
    if (b.role) { await db.run('UPDATE users SET role=? WHERE id=?', b.role === 'admin' ? 'admin' : 'user', u.id); await audit(c, 'Rolle geändert: ' + b.role, u.name); }
    if (typeof b.disabled === 'boolean') { await db.run('UPDATE users SET disabled=? WHERE id=?', +b.disabled, u.id); if (b.disabled) await db.run('DELETE FROM sessions WHERE user_id=?', u.id); await audit(c, b.disabled ? 'Konto gesperrt' : 'Konto entsperrt', u.name); }
    if (b.delete) { await wipeUser(db, u.id); await audit(c, 'Konto gelöscht', u.name); } return { ok: true };
  });
  A('GET', '/reports', async () => ({ items: await db.all('SELECT r.*, q.title, q.visibility, u.name AS author FROM reports r LEFT JOIN quizzes q ON q.id=r.quiz_id LEFT JOIN users u ON u.id=q.owner ORDER BY r.done, r.at DESC LIMIT 100') }));
  A('POST', '/reports/:id', async c => { await db.run('UPDATE reports SET done=1 WHERE id=?', c.p.id); await audit(c, 'Meldung erledigt', c.p.id); return { ok: true }; });
  // Moderation betrifft nur öffentliche Inhalte; private Quizze bleiben auch der Administration verborgen.
  A('GET', '/quizzes', async () => ({ items: await db.all(`SELECT ${META}, u.name AS author FROM quizzes q LEFT JOIN users u ON u.id=q.owner WHERE q.visibility='public' ORDER BY q.builtin, q.published DESC LIMIT 300`) }));
  A('GET', '/quizzes/:id', async c => { const r = await db.get("SELECT data,title FROM quizzes WHERE id=? AND visibility='public'", c.p.id); if (!r) fail(404, 'Dieses Quiz ist nicht öffentlich.'); return JSON.parse(r.data); });
  A('POST', '/quizzes/:id/unpublish', async c => { const r = await db.get("SELECT title FROM quizzes WHERE id=? AND visibility='public'", c.p.id); if (!r) fail(404, 'Dieses Quiz ist nicht öffentlich.'); await db.run("UPDATE quizzes SET visibility='private', published=NULL WHERE id=?", c.p.id); await audit(c, 'Veröffentlichung zurückgezogen', r.title); return { ok: true }; });
  A('POST', '/quizzes', async c => { const z = sanitizeQuiz(c.body), now = Date.now(), id = randomHex(8); if (!z.title) fail(400, 'Der Titel fehlt.'); await db.run("INSERT INTO quizzes (id,owner,builtin,visibility,title,category,difficulty,language,count,duration,created,updated,data) VALUES (?,NULL,1,'private',?,?,?,?,?,?,?,?,?)", id, ...cols(z), now, now, JSON.stringify(z)); await audit(c, 'Vorgefertigtes Quiz angelegt', z.title); return { id }; });
  A('POST', '/library', async c => {
    const q = sanitizeQuestion(c.body.q), p = problem(q); if (p) fail(400, p); if (!await db.get('SELECT 1 x FROM categories WHERE id=?', q.category)) fail(400, 'Bitte wähle eine vorhandene Kategorie.');
    const id = c.body.id || 'a' + randomHex(6); q.id = id;
    await db.run('INSERT INTO library (id,category,sub,difficulty,type,text,data,edited) VALUES (?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET category=excluded.category,sub=excluded.sub,difficulty=excluded.difficulty,type=excluded.type,text=excluded.text,data=excluded.data,edited=1', id, q.category, q.sub, q.difficulty, q.type, q.text, JSON.stringify(q)); await audit(c, 'Bibliotheksfrage gespeichert', q.text); return { id };
  });
  A('DELETE', '/library/:id', async c => { await db.run('UPDATE library SET active=0, edited=1 WHERE id=?', c.p.id); await audit(c, 'Bibliotheksfrage entfernt', c.p.id); return { ok: true }; });
  A('POST', '/categories', async c => { const id = clean(c.body.id || c.body.name, 40).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name = clean(c.body.name, 40); if (!id || !name) fail(400, 'Der Name fehlt.'); await db.run('INSERT INTO categories (id,name,icon) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, icon=excluded.icon', id, name, clean(c.body.icon, 8) || '❓'); await audit(c, 'Kategorie gespeichert', name); return { id }; });
  A('DELETE', '/categories/:id', async c => { if ((await db.get('SELECT COUNT(*) n FROM library WHERE category=? AND active=1', c.p.id)).n) fail(400, 'Diese Kategorie enthält noch Fragen.'); await db.run('DELETE FROM categories WHERE id=?', c.p.id); await audit(c, 'Kategorie gelöscht', c.p.id); return { ok: true }; });
  A('POST', '/settings', async c => { const b = c.body; if (Array.isArray(b.themesOff)) await setSetting('themes_off', b.themesOff.filter(t => THEMES.includes(t) && t !== 'standard')); if (typeof b.notice === 'string') await setSetting('notice', clean(b.notice, 300)); if (typeof b.operator === 'string') await setSetting('operator', clean(b.operator, 1000)); await audit(c, 'Einstellungen geändert'); return { ok: true }; });

  async function handle(req, { ip = '?' } = {}) {
    const url = new URL(req.url); if (!url.pathname.startsWith('/api/') && !url.pathname.startsWith('/media/')) return null;
    const c = { req, url, ip, body: {} };
    try {
      let hit, known = false;
      for (const r of routes) { const m = r.re.exec(url.pathname); if (m) { known = true; if (r.method === (req.method === 'HEAD' ? 'GET' : req.method)) { hit = r; c.p = m.groups || {}; break; } } }
      if (!hit) fail(known ? 405 : 404, 'Diese Adresse gibt es nicht.');
      if (!['GET', 'HEAD'].includes(req.method)) {
        const o = req.headers.get('origin'), site = req.headers.get('sec-fetch-site'); // Schutz vor fremden Websites (CSRF)
        if (o && new URL(o).host !== url.host || site === 'cross-site') fail(403, 'Anfrage von einer fremden Website abgelehnt.');
        const max = hit.max || 1e5; if (+(req.headers.get('content-length') || 0) > max) fail(413, 'Die Datei oder Anfrage ist zu groß.');
        const buf = new Uint8Array(await req.arrayBuffer()); if (buf.length > max) fail(413, 'Die Datei oder Anfrage ist zu groß.');
        if (hit.raw) c.bytes = buf;
        else if (buf.length) { if (!/^application\/json/.test(req.headers.get('content-type') || '')) fail(415, 'Es wird JSON erwartet.'); try { c.body = JSON.parse(new TextDecoder().decode(buf)); } catch { fail(400, 'Die Anfrage ist beschädigt.'); } if (!c.body || typeof c.body !== 'object') c.body = {}; }
      }
      if (!url.pathname.startsWith('/media/')) c.user = await userOf(req);
      const out = await hit.fn(c), res = out instanceof Response ? out : J(out);
      if (c.set) res.headers.append('set-cookie', c.set); return res;
    } catch (e) { if (e instanceof Fail) return J({ error: e.message }, e.status, c.set ? { 'set-cookie': c.set } : {}); config.log?.('Fehler', req.method, url.pathname, e?.stack || e); return J({ error: 'Auf dem Server ist ein Fehler aufgetreten. Bitte versuche es erneut.' }, 500); }
  }
  return { handle, userOf, ipKey: ip => ipKey({ ip }) };
}
