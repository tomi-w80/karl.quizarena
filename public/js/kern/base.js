// Gemeinsame Bausteine der Fragetypen
import { clean } from './clean.js';
export const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => (b % 36).toString(36)).join('');
const MEDIA = /^\/(media\/[a-z0-9]{20,40}\.(png|jpg|gif|webp|mp3|ogg|wav|m4a|mp4|webm)|assets\/[a-z0-9_\/-]+\.(svg|png|webp|jpg|mp3|wav|mp4))$/;
export const mediaUrl = u => typeof u === 'string' && MEDIA.test(u) ? u : '';
export const num = (v, d, lo = -1e15, hi = 1e15) => { const n = typeof v === 'number' ? v : parseFloat(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
export const int = (v, d, lo, hi) => Math.round(num(v, d, lo, hi));
export const round = (x, digits = 6) => { const f = 10 ** digits; return Math.round((x + Number.EPSILON) * f) / f; };
export function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Mischt so lange, bis die Reihenfolge nicht schon die Lösung ist (sofern das möglich ist).
export function shuffleUnlike(a, solved) { let r = shuffle(a); for (let i = 0; i < 30 && solved(r); i++) r = shuffle(a); return r; }
export const normText = (s, ignoreCase = true) => {
  s = clean(s, 200).replace(/[.!?,;:]+$/, '').replace(/\s*-\s*/g, '-').trim();
  return ignoreCase ? s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g, '') : s;
};
export const list = (v, max, len = 60) => (Array.isArray(v) ? v : []).slice(0, max).map(x => clean(x, len)).filter(Boolean);
export const yearText = y => y < 0 ? `${-y} v. Chr.` : String(y);
