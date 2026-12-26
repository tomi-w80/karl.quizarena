// Kleine Helfer: DOM ohne innerHTML (dadurch kein Einschleusen von HTML möglich), API, Dialoge, Einstellungen.
export function h(tag, props, ...kids) {
  let cls = ''; const m = tag.split('.'); if (m.length > 1) { tag = m[0] || 'div'; cls = m.slice(1).join(' '); }
  const el = document.createElement(tag); if (cls) el.className = cls;
  if (props != null && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'class') el.className = (cls + ' ' + v).trim();
    else if (k === 'style') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : el.style[a] = b;
    else if (['value', 'checked', 'disabled', 'selected', 'muted', 'autoplay', 'controls', 'loop'].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids); if (props?.value != null && tag === 'select') el.value = props.value; return el;
}
export function add(el, kids) { for (const k of [kids].flat(Infinity)) if (k != null && k !== false && k !== '') el.append(k instanceof Node ? k : String(k)); return el; }
export const set = (el, ...k) => { el.replaceChildren(); return add(el, k); };
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, props = {}, ...kids) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) if (v != null) e.setAttribute(k, v); add(e, kids); return e; }
const ICONS = {
  screen: 'M3 5h18v11H3zM8 20h8M12 16v4',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM14 8h2v2M8 14h2v2M14 14h2v2',
  plus: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8', users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 11a3 3 0 1 0-1-5.800M17 14.200c2.7.4 4.5 2.7 4.5 5.8', pen: 'M4 20l1-4L16.5 4.500a2.1 2.1 0 0 1 3 3L8 19zM14.5 6.500l3 3', globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 21c0-4 3.3-6.5 7.5-6.500s7.5 2.5 7.5 6.5', cup: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v3M8 21h8M9.5 18h5V21', stack: 'M12 3l9 5-9 5-9-5zM3 12.500l9 5 9-5M3 17l9 5 9-5', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', book: 'M5 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5zM19 4h-4a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h4z', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3.5 2', chart: 'M4 20h16M7 20v-7M12 20V6M17 20v-10', gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2.500v3M12 18.500v3M2.5 12h3M18.5 12h3M5.3 5.300l2.1 2.100M16.6 16.600l2.1 2.100M5.3 18.700l2.1-2.100M16.6 7.400l2.1-2.1', mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11.5a6 6 0 0 0 12 0M12 17.500V21M8.500 21h7', help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.500a2.5 2.5 0 1 1 3.5 2.300c-.7.3-1 .9-1 1.700M12 16.500v.2',
  back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6L6 18', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', grip: 'M9 6v.1M15 6v.1M9 12v.1M15 12v.1M9 18v.1M15 18v.1', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', open: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 6.5-1.8', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', sound: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5', check: 'M5 12.500l4.5 4.500L19 7', heart: 'M12 20S4 15 4 9.200A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.200C20 15 12 20 12 20z', share: 'M8 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM22 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM7.7 10.700l8.6-4.400M7.7 13.300l8.6 4.4', eye: 'M2 12s3.5-6.5 10-6.500S22 12 22 12s-3.5 6.5-10 6.500S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', file: 'M6 3h8l4 4v14H6zM14 3v4h4', dice: 'M4 4h16v16H4zM8.5 8.500v.1M15.5 15.500v.1M15.5 8.500v.1M8.5 15.500v.1M12 12v.1', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', next: 'M9 5l7 7-7 7', smile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8 14c1 1.7 2.4 2.5 4 2.500s3-.8 4-2.500M9 9.500v.1M15 9.500v.1',
};
export const icon = (n, size = 24) => svg('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': n === 'grip' || n === 'dice' ? 2.4 : 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'icon' }, svg('path', { d: ICONS[n] || ICONS.help }));
// Eigene Antwortsymbole: Krone, Mond, Stern, Blitz, Blatt, Tropfen
const SHAPES = ['M3 19h18v-2.500H3zM3 15h18l1-9-5.5 4L12 4 7.5 10 2 6z', 'M20 14.500A8.5 8.5 0 1 1 10 3.500a7 7 0 0 0 10 11z', 'M12 2l3 6.5 7 .9-5.2 4.9 1.4 7L12 17.8 5.8 21.300l1.4-7L2 9.400l7-.9z', 'M13.5 2L4 13.500h6L8.5 22 20 9.500h-6.500z', 'M20.5 3.500C9 3 3.5 8 4 15c0 1.5.4 2.7 1 3.700L3.3 21l1.5 1 1.6-2c6 1.5 14-1.5 14.1-16.500zM7 17c2-4 5-7 9-9.5-3 3.5-5.5 6.5-7.5 10z', 'M12 2s7 7.5 7 12.500a7 7 0 0 1-14 0C5 9.5 12 2 12 2z', 'M12 21S3 15.500 3 9.200A4.8 4.8 0 0 1 12 6.800a4.8 4.8 0 0 1 9 2.400C21 15.500 12 21 12 21z', 'M12 1.500L21.5 12 12 22.500 2.5 12z', 'M12 2.500L1.5 12H5v9.500h5.500V15h3v6.500H19V12h3.500z', 'M12 2l9 10h-5v10H8V12H3z', 'M9 2.500h6V9h6.500v6H15v6.500H9V15H2.5V9H9z', 'M4 2h16v3l-6 7 6 7v3H4v-3l6-7-6-7z'];
export const SHAPE_NAMES = ['Krone', 'Mond', 'Stern', 'Blitz', 'Blatt', 'Tropfen', 'Herz', 'Raute', 'Haus', 'Pfeil', 'Kreuz', 'Sanduhr'];
export const shape = (i, size = 30) => svg('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'currentColor', class: 'shape', role: 'img', 'aria-label': SHAPE_NAMES[i % 12] }, svg('path', { d: SHAPES[i % 12] }));
import { HAT, hatSvg } from './hats.js';
export const AV = { huhn: ['🐔', 'Huhn'], kueken: ['🐥', 'Küken'], pinguin: ['🐧', 'Pinguin'], panda: ['🐼', 'Panda'], koala: ['🐨', 'Koala'], tiger: ['🐯', 'Tiger'], baer: ['🐻', 'Bär'], wolf: ['🐺', 'Wolf'], affe: ['🐵', 'Affe'], schwein: ['🐷', 'Schwein'], kuh: ['🐮', 'Kuh'], frosch: ['🐸', 'Frosch'], maus: ['🐭', 'Maus'], hamster: ['🐹', 'Hamster'], einhorn: ['🦄', 'Einhorn'], eule: ['🦉', 'Eule'], koenig: ['🤴', 'König'], koenigin: ['👸', 'Königin'], ritter: ['🛡️', 'Ritter'], weihnachtsmann: ['🎅', 'Weihnachtsmann'], schneemann: ['⛄', 'Schneemann'], rentier: ['🦌', 'Rentier'], wichtel: ['🧝', 'Wichtel'], katze: ['🐱', 'Katze'], kaninchen: ['🐰', 'Kaninchen'], hund: ['🐶', 'Hund'], fuchs: ['🦊', 'Fuchs'], loewe: ['🦁', 'Löwe'], roboter: ['🤖', 'Roboter'], astronaut: ['🧑‍🚀', 'Astronaut'], zauberer: ['🧙', 'Zauberer'], drache: ['🐲', 'Drache'] };
// Wie weit der Hut unter der Oberkante sitzt (in em), damit er bei jedem Kopf auf der Stirn landet
const HAT_TOP = { kaninchen: .08, einhorn: -.1, rentier: -.22, ritter: -.26, kueken: -.2, eule: -.3, pinguin: -.36, schneemann: -.3 };
export const avParts = v => { const [a, hat] = String(v || '').split('+'); return [AV[a] ? a : 'katze', HAT[hat] ? hat : '']; };
export const avatar = (id, cls = '') => { const [a, hat] = avParts(id); return h('span.avatar', { class: cls, 'aria-hidden': 'true' }, AV[a][0], hat ? h('span.hat', { style: { top: (HAT_TOP[a] ?? -.16) + 'em' } }, hatSvg(hat)) : null); };

const DEF = { look: 'dark', motion: 'auto', volume: 60, music: true, sfx: true, gfx: 'auto', gfxBg: true, gfxParts: true, gfxShadow: true, gfxGlow: true, tick: true, bigtext: false, contrast: false, name: '', avatar: '' };
export const prefs = { ...DEF, ...read('qa_prefs', {}) };
export function read(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }
export function write(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus */ } }
export function savePrefs(p) { Object.assign(prefs, p); write('qa_prefs', prefs); dispatchEvent(new Event('prefs')); }
export const calm = () => prefs.motion === 'off' || prefs.motion === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function api(method, url, body, raw) {
  let r; try { r = await fetch(url, { method, headers: raw ? { 'content-type': 'application/octet-stream' } : body ? { 'content-type': 'application/json' } : {}, body: raw || (body ? JSON.stringify(body) : undefined), credentials: 'same-origin' }); }
  catch { throw new Error('Keine Verbindung zum Server. Prüfe dein Internet und versuche es erneut.'); }
  const d = await r.json().catch(() => ({})); if (!r.ok) { const e = new Error(d.error || 'Der Server hat nicht wie erwartet geantwortet.'); e.status = r.status; throw e; } return d;
}
export const get = u => api('GET', u), post = (u, b) => api('POST', u, b || {});
export function toast(text, kind = '') { const t = h('div.toast', { class: kind }, text); const d = [...document.querySelectorAll('dialog[open]')].pop(); if (d) { let b = d.querySelector('.toasts'); if (!b) d.append(b = h('div.toasts', { 'aria-live': 'polite' })); b.append(t); } else document.getElementById('toasts').append(t); // ein offenes Fenster würde die Meldung sonst verdecken
  setTimeout(() => t.remove(), kind === 'bad' ? 6000 : 3200); }
export const oops = e => toast(e?.message || String(e), 'bad');
// Führt eine Aktion aus, sperrt den Knopf währenddessen und zeigt Fehler an
export const act = fn => async e => { const b = e?.currentTarget; if (e?.preventDefault) e.preventDefault(); if (b?.disabled) return; const btn = b?.tagName === 'FORM' ? b.querySelector('[type=submit]') : b; if (btn) btn.disabled = true; try { await fn(e); } catch (x) { oops(x); } finally { if (btn) btn.disabled = false; } };
export function modal(title, body, actions = [], opt = {}) {
  const d = h('dialog', { class: opt.wide ? 'wide' : '' }), close = v => { d.close(); d.remove(); opt.onclose?.(v); };
  add(d, [h('header', h('h2', title), h('button.ghost.round', { type: 'button', 'aria-label': 'Schließen', onclick: () => close() }, icon('x'))), h('div.dlg', body), actions.length ? h('footer', actions.map(([t, fn, cls]) => h('button.btn', { type: 'button', class: cls || '', onclick: act(async () => { if (await fn?.() !== false) close(true); }) }, t))) : null]);
  d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.addEventListener('click', e => { if (e.target === d) close(); }); document.body.append(d); d.showModal(); return { d, close };
}
export const confirmBox = (title, text, yes, cls = 'red') => new Promise(r => { let ok = false; modal(title, h('p', text), [['Abbrechen', null, 'quiet'], [yes, () => { ok = true; }, cls]], { onclose: () => r(ok) }); });
export const ask = (title, label, value = '', yes = 'Speichern', attrs = {}) => new Promise(r => { let v = null; const i = h('input', { value, ...attrs }), m = modal(title, h('form', { onsubmit: e => { e.preventDefault(); v = i.value; m.close(); } }, field(label, i)), [['Abbrechen', null, 'quiet'], [yes, () => { v = i.value; }, 'green']], { onclose: () => r(v) }); i.focus(); i.select?.(); });
export const field = (label, input, hint) => h('label.field', h('span', label), input, hint ? h('small', hint) : null);
export const select = (opts, value, onchange, attrs = {}) => h('select', { value, onchange: e => onchange?.(e.target.value), ...attrs }, opts.map(([v, t]) => h('option', { value: v }, t)));
export const toggle = (label, checked, onchange, hint) => h('label.toggle', h('input', { type: 'checkbox', checked, role: 'switch', onchange: e => onchange?.(e.target.checked) }), h('i'), h('span', label, hint ? h('small', hint) : null));
export const fmt = n => Number(n).toLocaleString('de-DE', { maximumFractionDigits: 2 });
export const fmtCode = c => String(c).replace(/(\d{3})(\d{3})/, '$1 $2');
export const when = t => new Date(t).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
export const DIFF = ['', 'Leicht', 'Mittel', 'Schwer'];
export async function copyText(t, msg) { try { await navigator.clipboard.writeText(t); } catch { const a = h('textarea', { value: t }); document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast(msg, 'good'); }
export function download(url) { const a = h('a', { href: url, download: '' }); document.body.append(a); a.click(); a.remove(); }
// Sortieren per Ziehen (Maus, Finger, Stift). Pfeiltasten auf dem Griff funktionieren ebenfalls.
export function sortable(list, onMove, handle = '.grip') {
  list.addEventListener('pointerdown', e => {
    const g = e.target.closest(handle), it = g?.closest('[data-i]'); if (!it || it.parentNode !== list || e.button) return; e.preventDefault();
    const items = [...list.children].filter(x => x.dataset.i != null), from = items.indexOf(it), rects = items.map(x => x.getBoundingClientRect()), y0 = e.clientY, sc0 = scrollY; let to = from; it.classList.add('drag');
    const gap = rects[1] ? Math.abs(rects[1].top - rects[0].top) - rects[0].height : 8;
    const mv = ev => { const dy = ev.clientY - y0 + scrollY - sc0, mid = rects[from].top + rects[from].height / 2 + dy; it.style.transform = `translateY(${dy}px)`; to = from; rects.forEach((r, i) => { const c = r.top + r.height / 2; if (i < from && mid < c) to = Math.min(to, i); if (i > from && mid > c) to = Math.max(to, i); }); items.forEach((x, i) => { if (i !== from) x.style.transform = i > from && i <= to ? `translateY(${-rects[from].height - gap}px)` : i < from && i >= to ? `translateY(${rects[from].height + gap}px)` : ''; }); if (ev.clientY < 70) scrollBy(0, -12); else if (ev.clientY > innerHeight - 70) scrollBy(0, 12); };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); items.forEach(x => { x.style.transform = ''; }); it.classList.remove('drag'); if (to !== from) onMove(from, to); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  list.addEventListener('keydown', e => { const g = e.target.closest(handle), it = g?.closest('[data-i]'); if (!it || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const n = [...list.children].filter(x => x.dataset.i != null), a = n.indexOf(it), b = a + (e.key === 'ArrowUp' ? -1 : 1); if (b >= 0 && b < n.length) { onMove(a, b); setTimeout(() => list.children[b]?.querySelector(handle)?.focus()); } });
}
export const move = (a, f, t) => { const x = a.splice(f, 1)[0]; a.splice(t, 0, x); return a; };
export async function pickFile(accept) { return new Promise(r => { const i = h('input', { type: 'file', accept }); i.onchange = () => r(i.files[0] || null); i.click(); }); }
export async function upload(kind) {
  const f = await pickFile({ image: 'image/png,image/jpeg,image/gif,image/webp', audio: 'audio/*,.mp3,.ogg,.wav,.m4a', video: 'video/mp4,video/webm' }[kind]); if (!f) return null; let blob = f;
  if (kind === 'image' && f.type !== 'image/gif') { // verkleinern; entfernt dabei auch Standortdaten aus Fotos
    const b = await createImageBitmap(f).catch(() => { throw new Error('Dieses Bild kann nicht gelesen werden. Nutze PNG, JPG, WebP oder GIF.'); }), k = Math.min(1, 1600 / Math.max(b.width, b.height)), c = h('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) }); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
    blob = await new Promise(r => c.toBlob(r, 'image/webp', .86)); if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88));
  }
  toast('Datei wird hochgeladen …'); return (await api('POST', '/api/media?kind=' + kind, null, blob)).url;
}
export const app = { boot: null, go: null };
export const catName = id => app.boot?.categories.find(c => c.id === id)?.name || (id === 'gemischt' ? 'Gemischt' : id || 'Gemischt');
export const catIcon = id => app.boot?.categories.find(c => c.id === id)?.icon || '🎲';
export const nq = n => n === 1 ? '1 Frage' : `${fmt(n)} Fragen`;
