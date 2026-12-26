// QuizArena am Fernseher: Verbindung mit dem Handy des Admins und Bedienung mit den Pfeiltasten der Fernbedienung.
import { h, set, icon, app, get, read, write, prefs, savePrefs, modal, toast, fmtCode } from './util.js';
import { shell } from './pages.js';
import { Game, qr, saveHost } from './game.js';
import { scan } from './scan.js';
import { unlock, silent } from './sound.js';
const UA = /smart-?tv|smarttv|tizen|web0s|webos|netcast|hbbtv|googletv|google tv|android tv|crkey|bravia|aft[a-z]{1,5}\b|viera|philipstv|vidaa|hisense|roku|appletv/i;
const looksTv = () => UA.test(navigator.userAgent) && !/mobile safari.*wv/i.test(navigator.userAgent);
export const isTv = () => { const v = read('qa_tv', null); return v == null ? looksTv() : !!v; };
export const setTv = on => { write('qa_tv', on ? 1 : 0); look(); };
const look = () => document.documentElement.toggleAttribute('data-tv', isTv());
look();

// ---------- Welcher Fernseher gehört zu diesem Handy? ----------
export const myTv = () => { const t = read('qa_mytv', null); return t && Date.now() - t.at < 12 * 36e5 ? t.id : null; };
const keep = id => write('qa_mytv', id ? { id, at: Date.now() } : null);
export const forgetTv = () => keep(null);

// ---------- Startbildschirm auf dem Fernseher ----------
export async function tvHome(el) {
  if (!isTv() && innerWidth < 900) return howTo(el);
  setTv(true); let id = read('qa_tvid', null); if (!/^[a-z0-9]{16}$/.test(id || '')) { id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); write('qa_tvid', id); }
  const url = `${location.origin}/tv/${id}`, state = h('p.tvstate', { role: 'status' }, 'Verbindung wird aufgebaut …'), rem = h('button.btn.big.blue', { type: 'button', onclick: () => app.go('/erstellen') }, icon('play'), 'Mit der Fernbedienung auswählen');
  set(el, h('div.tvhome', h('div.tvleft', h('h1', h('img', { src: '/assets/logo.svg', alt: '' }), 'QuizArena'),
    h('ol', h('li', h('b', 'Der Admin scannt den QR-Code'), h('span', 'mit der Kamera vom Handy.')), h('li', h('b', 'Der Admin wählt alles aus'), h('span', 'Spiel, Quiz und Einstellungen, direkt am Handy.')), h('li', h('b', 'Alle spielen mit'), h('span', 'Hier erscheint gleich der Spielcode für die anderen.'))),
    h('div.row', rem, h('button.btn.quiet', { type: 'button', onclick: () => { setTv(false); app.go('/'); } }, 'Normale Ansicht'))), h('section.codecard', h('b', 'Nur für den Admin'), qr(url), h('small', 'Das Handy wird zur Fernbedienung.'), state)));
  setTimeout(() => el.isConnected && rem.focus({ preventScroll: true }), 50);
  // Warten, bis der Admin einen Raum schickt
  let dead = false, ws, rt, beat, game = null, tries = 0, seen = 0;
  const seat = read('qa_tvroom', null), stop = () => { clearTimeout(rt); clearInterval(beat); if (ws) { ws.onclose = ws.onmessage = null; ws.close(); ws = null; } };
  const back = text => { game = null; write('qa_tvroom', null); if (dead) return; app.go('/tv', true); if (text) toast(text); };
  const show = (code, token) => { stop(); write('qa_tvroom', { code, token }); set(el); game = new Game(el, code, { t: 'screen', token, id }, (c, t) => back(c === 'token' || c === 'gone' ? '' : t)); };
  const wait = () => {
    if (dead) return; ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { seen = performance.now(); ws.send(JSON.stringify({ t: 'tv', id })); };
    ws.onmessage = e => { seen = performance.now(); let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'tv') { tries = 0; state.textContent = 'Bereit. Warte auf das Handy.'; } else if (m.t === 'joined') show(m.code, m.token); else if (m.t === 'error') state.textContent = m.text; };
    ws.onclose = () => { state.textContent = 'Verbindung unterbrochen. Es wird neu verbunden …'; rt = setTimeout(wait, Math.min(8000, 600 * 1.7 ** tries++)); };
  };
  if (seat?.code) show(seat.code, seat.token); else { wait(); beat = setInterval(() => { if (ws?.readyState === 1) { if (performance.now() - seen > 22000) ws.close(); else ws.send('{"t":"ping"}'); } }, 8000); }
  return () => { dead = true; stop(); if (game && !game.dead) { write('qa_tvroom', null); game.destroy(); } };
}
// Eine lange Rangliste läuft auf dem Fernseher von selbst durch, dort kann niemand wischen
let ruhe = 0, inhalt = ''; setInterval(() => {
  const st = isTv() && document.querySelector('.stage.host'); if (!st || st.querySelector('.hostbar') || document.querySelector('dialog[open]')) return;
  const max = document.documentElement.scrollHeight - innerHeight, k = st.querySelector('.bar')?.textContent + st.querySelector('h1,h2')?.textContent; if (k !== inhalt) { inhalt = k; ruhe = 100; scrollTo(0, 0); return; }
  if (max < 12 || ruhe-- > 0) return; if (scrollY >= max - 1) { scrollTo(0, 0); ruhe = 130; } else { scrollBy(0, 1.5); if (scrollY >= max - 1) ruhe = 130; }
}, 40);
// Am Handy oder Computer: so kommt QuizArena auf den Fernseher
function howTo(el) {
  shell(el, 'Am Fernseher spielen', h('div.panel.col', h('ol.steps3', h('li', 'Öffne am Fernseher den Internet-Browser.'), h('li', 'Gib diese Adresse ein: ', h('b', location.host + '/tv')), h('li', 'Scanne den QR-Code, der dort erscheint.')), h('button.btn.big.green', { type: 'button', onclick: () => scan(() => {}, id => app.go('/tv/' + id)) }, icon('scan', 24), 'QR-Code am Fernseher scannen'), h('p', 'Du bist dann der Admin: Du wählst am Handy alles aus und startest das Spiel. Der Fernseher zeigt die Fragen groß für alle.'), h('details', h('summary', 'Mein Fernseher hat keinen Browser'), h('p', 'Dann hilft ein Fire TV Stick, ein Google TV oder ein Laptop am HDMI-Anschluss. Du kannst auch den Bildschirm eines Computers auf den Fernseher übertragen.'))), { narrow: true });
}
// Am Handy des Admins, nach dem Scannen
export async function tvPair(el, id) {
  keep(id); const r = (await get('/api/rooms/mine').catch(() => ({ items: [] }))).items.filter(x => x.mode !== 'solo');
  shell(el, 'Fernseher verbunden', h('div.panel.col.center', h('span.avatar', { style: { fontSize: '3.5rem' } }, '📺'), h('h2', 'Du bist der Admin'), h('p', 'Wähle hier alles aus. Der Fernseher zeigt dein Spiel, sobald du den Raum öffnest. Die anderen können nur mitspielen.'), h('a.btn.big.green', { href: '/erstellen' }, icon('play'), 'Spiel auswählen'), h('a.btn.quiet', { href: '/eigene-fragen' }, icon('pen', 20), 'Meine eigenen Quizze'), r.map(x => h('button.btn.blue', { type: 'button', onclick: () => { saveHost(x.code, x.hostToken, prefs.name || null); app.go('/gastgeber/' + x.code); } }, `Offenen Raum zeigen: ${x.name} (${fmtCode(x.code)})`))), { narrow: true });
}
// In der Lobby des Admins
export function tvDlg(game) {
  if (game.s.tv) return modal('Fernseher', h('p', 'Der Fernseher zeigt dieses Spiel.'), [['Vom Fernseher trennen', () => { forgetTv(); game.cmd({ c: 'tvOff' }); }, 'quiet'], ['Alles klar', null, 'green']]);
  modal('Auf dem Fernseher zeigen', h('ol', h('li', 'Öffne am Fernseher den Internet-Browser.'), h('li', 'Gib diese Adresse ein: ', h('b', location.host + '/tv')), h('li', 'Scanne hier den QR-Code, der am Fernseher erscheint.')), [['QR-Code scannen', () => { setTimeout(() => scan(() => toast('Das ist der Spielcode. Scanne den Admin-Code am Fernseher.', 'bad'), id => { keep(id); game.cmd({ c: 'tv', id }); })); }, 'green']]);
}

// ---------- Fernbedienung ----------
const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], 37: [-1, 0], 39: [1, 0], 38: [0, -1], 40: [0, 1] }, SEL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex="0"]:not(.reel)';
const top = () => [...document.querySelectorAll('dialog[open]')].pop() || document;
const isText = e => e.matches?.('textarea,input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=number],[type=button],[type=submit])');
const box = e => (e.matches('.toggle input') ? e.closest('.toggle') : e).getBoundingClientRect();
let last = null;
function list() { return [...top().querySelectorAll(SEL)].filter(e => { if (e.disabled || e.closest('[hidden],[aria-hidden=true]')) return false; const r = box(e); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }); }
export function step(dx, dy) {
  const l = list(), cur = l.includes(document.activeElement) ? document.activeElement : null; if (!l.length) return null;
  if (!cur) { const near = last && l.map(e => { const r = box(e); return [Math.hypot(r.left - last.left, r.top - last.top), e]; }).sort((a, b) => a[0] - b[0])[0]; return near && near[0] < 400 ? near[1] : l.find(e => e.matches('[data-next],[autofocus],.btn.green')) || l[0]; }
  const a = box(cur); let best = null, bs = Infinity;
  for (const e of l) {
    if (e === cur) continue; const b = box(e);
    // Abstand in Richtung der Taste und Versatz quer dazu; Überlappung quer zählt als „gleiche Zeile“
    const go = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : dy > 0 ? b.top - a.bottom : a.top - b.bottom, mid = dx ? dx * (b.left + b.right - a.left - a.right) / 2 : dy * (b.top + b.bottom - a.top - a.bottom) / 2;
    if (mid <= 1 || go < -Math.min(dx ? a.width : a.height, dx ? b.width : b.height) * .5) continue;
    const off = dx ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), cen = dx ? Math.abs(b.top + b.bottom - a.top - a.bottom) / 2 : Math.abs(b.left + b.right - a.left - a.right) / 2;
    if (dx && off > 0) continue; const s = Math.max(0, go) + off * 2.2 + cen * .25; if (s < bs) { bs = s; best = e; }
  }
  return best;
}
function focus(e) { e.focus({ preventScroll: true }); last = box(e); e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'auto' }); }
function choose(sel) { const m = modal(sel.closest('.field')?.querySelector('span')?.textContent || 'Auswählen', h('div.col.tvopts', [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selected ? 'green' : 'quiet', onclick: () => { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); m.close(); sel.isConnected && focus(sel); } }, o.textContent)))); setTimeout(() => { const b = m.d.querySelector('.tvopts .green') || m.d.querySelector('.tvopts button'); b && focus(b); }); }
let goBack = null; export const onBack = f => { goBack = f; };
addEventListener('keydown', e => {
  if (!isTv() || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, d = DIR[e.key] || DIR[e.keyCode];
  if (['GoBack', 'BrowserBack', 'XF86Back', 'Escape'].includes(e.key) || e.keyCode === 461 || e.keyCode === 10009) {
    const o = [...document.querySelectorAll('dialog[open]')].pop(); if (o) { e.preventDefault(); o.dispatchEvent(new Event('cancel', { cancelable: true })); return; }
    if (location.pathname === '/tv' && !document.querySelector('.stage')) return; // hier beendet die Taste den Browser
    e.preventDefault(); const x = document.querySelector('.stage .bar button[data-leave]'); x ? x.click() : history.length > 1 ? history.back() : app.go('/tv'); return;
  }
  if (d) {
    if (isText(t) && d[0] && t.value) return; if (t.type === 'range' && d[0]) return;
    if (t.type === 'number' && d[0]) { e.preventDefault(); d[0] > 0 ? t.stepUp() : t.stepDown(); t.dispatchEvent(new Event('input', { bubbles: true })); return; }
    e.preventDefault(); e.stopPropagation(); const n = step(...d); if (n) focus(n); else if (d[1]) (top() === document ? window : top().querySelector('.dlg'))?.scrollBy(0, d[1] * innerHeight * .5); return;
  }
  if (e.key === 'Enter' || e.keyCode === 13) { if (t.tagName === 'SELECT') { e.preventDefault(); e.stopPropagation(); choose(t); } else if (t.type === 'checkbox') { e.preventDefault(); e.stopPropagation(); t.click(); } }
  else if (['MediaPlayPause', 'MediaPlay', 'MediaPause'].includes(e.key) || [415, 19, 10252].includes(e.keyCode)) document.querySelector('.stage [data-pause],.veil [data-next]')?.click();
}, true);
// Der Fernseher spielt den Ton erst nach einem Tastendruck, das verlangen manche Browser
const hint = h('div.tvsound', { role: 'status' }, icon('mute', 26), 'Drücke OK auf der Fernbedienung für den Ton');
setInterval(() => { const on = isTv() && prefs.volume && document.querySelector('.stage') && silent(); if (on && !hint.isConnected) document.body.append(hint); else if (!on && hint.isConnected) hint.remove(); }, 700);
if (isTv()) try { unlock(); } catch { /* erst nach Tastendruck */ }
