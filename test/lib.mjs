// Startet einen echten Server mit leerer Datenbank und spielt über HTTP und WebSocket gegen ihn.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { WebSocket } from 'ws';
export const sleep = ms => new Promise(r => setTimeout(r, ms));
let port = 4100 + process.pid % 800;
export async function server(env = {}, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-test-'))) {
  const p = ++port, base = env.BASE || `http://127.0.0.1:${p}`; let out = '';
  const start = async () => { const c = spawn(process.execPath, ['--no-warnings', 'backend/node.js'], { env: { ...process.env, PORT: p, HOST: '127.0.0.1', DATA_DIR: dir, TRUST_PROXY: '1', ...env } }); c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/healthz')).ok) return c; } catch { /* startet noch */ } await sleep(100); } throw new Error('Server startet nicht: ' + out); };
  let c = await start(); const s = { base, dir, log: () => out, setup: () => /Administration: (\w+)/.exec(out)[1], async restart(sig = 'SIGTERM') { const e = new Promise(r => c.once('exit', r)); c.kill(sig); await e; c = await start(); }, async stop() { const e = new Promise(r => c.once('exit', r)); c.kill('SIGKILL'); await e; fs.rmSync(dir, { recursive: true, force: true }); } };
  return s;
}
let ipn = 0;
export class Browser { // eigener Cookie-Speicher und eigene (über den Proxy-Header gemeldete) Adresse
  constructor(base, ip = `10.${++ipn >> 8}.${ipn & 255}.7`) { Object.assign(this, { base, ip, cookie: '' }); }
  async req(method, url, body, h = {}) {
    const raw = body instanceof Uint8Array, r = await fetch(this.base + url, { method, headers: { 'x-forwarded-for': this.ip, cookie: this.cookie, ...(body !== undefined && !raw ? { 'content-type': 'application/json' } : {}), ...h }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) });
    const sc = r.headers.get('set-cookie'); if (sc) this.cookie = sc.split(';')[0]; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = null; } return { status: r.status, j, t, h: r.headers };
  }
  async ok(m, u, b, h) { const r = await this.req(m, u, b, h); if (r.status !== 200) throw new Error(`${m} ${u}: ${r.status} ${r.t}`); return r.j ?? r.t; }
  get(u) { return this.ok('GET', u); } post(u, b = {}) { return this.ok('POST', u, b); }
}
export class Client {
  constructor(base, hello, { cookie = '', ip = `10.200.${++ipn >> 8}.${ipn & 255}` } = {}) {
    this.msgs = []; this.errs = []; this.raw = []; this.s = null; this.me = null; this.w = [];
    this.ws = new WebSocket(base.replace(/^http/, 'ws') + '/ws', { headers: { 'x-forwarded-for': ip, ...(cookie ? { cookie } : {}) } });
    this.ws.on('open', () => this.send(hello)); this.ws.on('error', () => {}); this.ws.on('close', c => { this.closed = c; this.poke(); });
    this.ws.on('message', d => { const t = d.toString(), m = JSON.parse(t); this.raw.push(t); this.msgs.push(m); if (m.t === 'joined') { this.joined = m; } if (m.t === 'error') this.errs.push(m); if (m.t === 'state') { this.s = m.s; this.me = m.me; } this.poke(); });
  }
  poke() { this.w = this.w.filter(f => !f()); }
  send(m) { this.ws.send(JSON.stringify(m)); }
  host(c, x = {}) { this.send({ t: 'host', c, ...x }); }
  until(f, what = f.toString(), ms = 8000) { return new Promise((res, rej) => { let t; const chk = () => { const v = f(this); if (v) { clearTimeout(t); res(v); return true; } return false; }; if (chk()) return; t = setTimeout(() => { this.w = this.w.filter(x => x !== chk); rej(new Error(`Zeitüberschreitung: ${what}; Phase ${this.s?.phase}, i ${this.s?.i}, Fehler ${JSON.stringify(this.errs)}`)); }, ms); this.w.push(chk); }); }
  phase(p, i, ms) { return this.until(c => c.s?.phase === p && (i == null || c.s.i === i), `${p} ${i ?? ''}`, ms); }
  err(code) { return this.until(c => c.errs.find(e => e.code === code), 'Fehler ' + code); }
  answer(v, x = {}) { this.send({ t: 'answer', i: this.s.i, g: this.s.g, v, ...x }); }
  async answered() { return this.until(c => c.me?.answered, 'answered'); }
  close() { this.ws.close(); }
}
export const room = async (b, body) => b.post('/api/rooms', body);
export const hostOf = (b, r, x = {}) => { const c = new Client(b.base, { t: 'host', code: r.code, token: r.hostToken, ...x }, { cookie: b.cookie, ip: b.ip }); return c.until(c => c.s, 'host').then(() => c); };
export const player = (base, code, name, x = {}, o) => { const c = new Client(base, { t: 'join', code, name, avatar: 'fuchs', ...x }, o); return c.until(c => c.s && c.me, 'join ' + name).then(() => c); };
// Antwort in der Reihenfolge, in der dieser Spieler die Optionen sieht
export const pick = (c, text) => c.s.q.options.findIndex(o => o.text === text);
export const Q = {
  choice: { type: 'choice', text: 'Hauptstadt von Kanada?', options: ['Ottawa', 'Toronto', 'Vancouver', 'Montreal'], correct: [0], time: 20, explanation: 'GEHEIM-Erklaerung' },
  truefalse: { type: 'truefalse', text: 'Der Dreißigjährige Krieg endete 1648.', correct: [0], time: 20 },
  multi: { type: 'multi', text: 'Nachbarn von Deutschland?', options: ['Frankreich', 'Spanien', 'Polen', 'Österreich'], correct: [0, 2, 3], partial: true, time: 20 },
  estimate: { type: 'estimate', text: 'Höhe des Mount Everest?', answer: 8849, min: 0, max: 12000, tolerance: 1000, unit: 'm', points: 2000, time: 20 },
  order: { type: 'order', text: 'Chronologisch', options: ['Antike', 'Mittelalter', 'Neuzeit'], partial: true, time: 20 },
  text: { type: 'text', text: 'Rentier mit roter Nase?', accepted: ['Rudolph', 'Rudolf'], time: 20 },
  image: { type: 'image', text: 'Welches Bild?', image: '/assets/logo.svg', options: ['Logo', 'Hund'], correct: [0], time: 20 },
  map: { type: 'map', text: 'Quedlinburg', image: '/assets/maps/deutschland.svg', target: { x: .5, y: .4, r: .05, ar: 1 }, time: 20 },
  audio: { type: 'audio', text: 'Melodie?', audio: '/assets/audio/x.mp3', options: ['A', 'B'], correct: [1], time: 20 },
  video: { type: 'video', text: 'Video?', video: '/assets/x.mp4', options: ['A', 'B'], correct: [1], time: 20 },
  poll: { type: 'poll', text: 'Lieblingsessen?', options: ['Raclette', 'Fondue'], time: 20 }, decision: { type: 'decision', text: 'König oder Präsident?', options: ['König', 'Präsident'], time: 20 },
  wordcloud: { type: 'wordcloud', text: 'Weihnachten?', time: 20 }, open: { type: 'open', text: 'Schönster Moment?', time: 20 }, scale: { type: 'scale', text: 'Essen?', max: 10, time: 20 }, slide: { type: 'slide', text: 'Willkommen', body: 'Hallo' },
};
export const quiz = async (b, questions, x = {}) => (await b.post('/api/quizzes', { title: 'Testquiz', ...x, questions })).id;

// ---- Puzzles: Beispiele, die richtige Eingabe zum ausgeteilten Brett und eine teilweise richtige ----
const pr = (...l) => l.map(([a, b]) => ({ a: { text: a }, b: { text: b } })), idx = (pool, words) => { const used = new Set(); return words.map(w => { const i = pool.findIndex((t, k) => t === w && !used.has(k)); used.add(i); return i; }); };
export const KEY = [4, 8, 0, 6, 2, 7, 1, 3, 5];
export const PUZ = {
  letters: { q: { type: 'letters', text: 'Hauptstadt?', word: 'Süße Nüsse', extra: 'XQ', hint: 'Tipp', partial: true }, solve: b => idx(b.tiles, [...'SÜßENÜSSE']), secret: 'SÜßE' },
  spell: { q: { type: 'spell', text: 'Takt?', word: 'Rhythmus', accepted: ['Rythmus-Alt'], partial: true }, solve: () => 'rhythmus', secret: 'Rhythmus' },
  jigsaw: { q: { type: 'jigsaw', text: 'Bild?', image: '/assets/puzzle/bild.webp', sheet: '/assets/puzzle/teile.webp', sheetKey: KEY, grid: 3, ratio: 1.5 }, solve: b => KEY.map((_, p) => KEY.indexOf(p)), secret: 'bild.webp' },
  timeline: { q: { type: 'timeline', text: 'Ordne', events: [{ text: 'Caesar', year: -44 }, { text: 'Mauerfall', year: 1989 }, { text: 'Frieden', year: 1648 }] }, solve: b => idx(b.items, ['Caesar', 'Frieden', 'Mauerfall']), secret: '1989' },
  place: { q: { type: 'timeline', text: 'Platziere', place: true, tolerance: 100, events: [{ text: 'Caesar', year: -44 }, { text: 'Frieden', year: 1648 }] }, solve: b => b.items.map(t => t === 'Caesar' ? -44 : 1648), secret: '1648' },
  numsort: { q: { type: 'numsort', text: 'Zahlen', numbers: ['1/2', '-3', '0,75', '20 %'] }, solve: b => idx(b.tiles, ['-3', '20 %', '1/2', '0,75']), secret: null },
  sentence: { q: { type: 'sentence', text: 'Satz', sentence: 'Der frühe Vogel fängt den Wurm', extras: ['Käfer'], partial: true }, solve: b => idx(b.tiles, 'Der frühe Vogel fängt den Wurm'.split(' ')), secret: 'Der frühe Vogel' },
  connect: { q: { type: 'connect', text: 'Verbinde', pairs: pr(['Goethe', 'Faust'], ['Schiller', 'Tell'], ['Ende', 'Momo']) }, solve: b => b.left.map(l => b.right.findIndex(r => r.text === { Goethe: 'Faust', Schiller: 'Tell', Ende: 'Momo' }[l.text])), secret: null },
  cloze: { q: { type: 'cloze', text: 'Lücken', cloze: 'Der [Rhein|Rhin] fließt durch [Köln].' }, solve: () => ['rhin', 'köln'], secret: 'Köln' },
  bank: { q: { type: 'cloze', text: 'Lücken', cloze: 'Der [Rhein] fließt durch [Köln].', bank: true, extras: ['Elbe'] }, solve: b => idx(b.bank, ['Rhein', 'Köln']), secret: null },
  crossword: { q: { type: 'crossword', text: 'Kreuz', entries: [{ word: 'STERN', clue: 'Oben' }, { word: 'KERZE', clue: 'Brennt' }, { word: 'ENGEL', clue: 'Flügel' }] }, solve: b => { const w = { Oben: 'STERN', Brennt: 'KERZE', Flügel: 'ENGEL' }, v = b.cells.map(() => ''); b.words.forEach(x => x.cells.forEach((c, i) => { v[c] = w[x.clue][i].toLowerCase(); })); return v; }, secret: 'STERN' },
  recall: { q: { type: 'recall', text: 'Merken', items: ['Puppe', 'Ball', 'Buch'], extras: ['Roller', 'Zug'], secs: 3 }, solve: b => idx(b.pool, ['Ball', 'Puppe', 'Buch']), secret: null },
  math: { q: { type: 'math', text: 'Rechne', expr: '98765 × 7' }, solve: () => 691355, secret: '691355' },
  flag: { q: { type: 'flag', text: 'Italien', layout: 'v3', colors: ['gruen', 'weiss', 'rot'], partial: true }, solve: () => ['gruen', 'weiss', 'rot'], secret: '"colors"' },
  error: { q: { type: 'error', text: 'Fehler?', statement: 'Der Krieg endete 1748', wrong: [3], fix: 'Der Krieg endete 1648' }, solve: () => [3], secret: '1648' },
};
for (const p of Object.values(PUZ)) Object.assign(p.q, { time: 60, explanation: 'GEHEIM-Erklaerung' });
export const MEMORY = { type: 'memory', text: 'Paare', time: 60, pairs: pr(['Paris', 'Frankreich'], ['Rom', 'Italien'], ['Wien', 'Österreich']) };
