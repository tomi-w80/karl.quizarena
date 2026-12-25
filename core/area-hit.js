// Trefferprüfung für Länder, Landkreise, Meere (Flächen) und Flüsse (Linien) auf den eingebauten Karten
import AREAS from './areas.js';
import { MAPS, haversine } from './geo.js';
const cache = new Map();
const rings = key => { if (!cache.has(key)) { if (cache.size > 400) cache.clear(); cache.set(key, AREAS[key].d.split('M').slice(1).map(s => s.replace('Z', '').split('L').map(p => p.split(' ').map(Number)))); } return cache.get(key); };
export const areaFor = (key, image) => typeof key === 'string' && Object.hasOwn(AREAS, key) && image === `/assets/maps/${AREAS[key].map}.svg` ? AREAS[key] : null;
export function areaCenter(a) { const m = MAPS[a.map]; return { x: a.c[0] / m.w, y: a.c[1] / m.h, r: .03, ar: m.w / m.h }; }
// 0 = getroffen, sonst Kilometer bis zum nächsten Punkt der Fläche oder des Flusses
export function areaDistance(key, v) {
  const a = AREAS[key], m = MAPS[a.map], x = v.x * m.w, y = v.y * m.h; let best = Infinity, near = null, inside = false;
  for (const r of rings(key)) for (let i = 0, n = r.length; i < n - (a.line ? 1 : 0); i++) {
    const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % n], dx = x2 - x1, dy = y2 - y1;
    if (!a.line && (y1 > y) !== (y2 > y) && x < dx * (y - y1) / dy + x1) inside = !inside;
    const t = Math.max(0, Math.min(1, dx || dy ? ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy) : 0)), px = x1 + t * dx, py = y1 + t * dy, d = Math.hypot(x - px, y - py);
    if (d < best) { best = d; near = [px, py]; }
  }
  if (inside || best <= m.w * (a.line ? .018 : .006)) return 0; // Finger sind breiter als Grenzen
  return Math.max(.001, haversine(m.inv(v.x, v.y), m.inv(near[0] / m.w, near[1] / m.h)));
}
