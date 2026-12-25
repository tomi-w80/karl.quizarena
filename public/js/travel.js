// Weltreise: Zwischen den Fragen fliegt ein Flugzeug auf der Karte von Stadt zu Stadt.
import { h, svg } from './util.js';
import { MAPS } from './kern/geo.js';
const STOPS = [['Berlin', 13.4, 52.5], ['Paris', 2.35, 48.86], ['New York', -74, 40.7], ['Rio de Janeiro', -43.2, -22.9], ['Kapstadt', 18.4, -33.9], ['Kairo', 31.2, 30], ['Dubai', 55.3, 25.2], ['Delhi', 77.2, 28.6], ['Tokio', 139.7, 35.7], ['Sydney', 151.2, -33.9], ['Singapur', 103.8, 1.4], ['Moskau', 37.6, 55.8]];
const M = MAPS.welt, at = i => M.at(...STOPS[i % STOPS.length].slice(1)), arc = (a, b) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(a[0] - b[0], a[1] - b[1]) * .22; return `M${a.join(' ')}Q${mx} ${my} ${b.join(' ')}`; };
export function travelMap(i, { still } = {}) {
  const from = at(i), to = at(i + 1), names = [STOPS[i % STOPS.length][0], STOPS[(i + 1) % STOPS.length][0]], leg = svg('path', { d: arc(from, to), class: 'leg' }), plane = svg('g', { class: 'plane' }, svg('path', { d: 'M46 0Q46-6 36-7L14-8L-8-40H-18L-8-8L-28-7L-38-20H-46L-40 0L-46 20H-38L-28 7L-8 8L-18 40H-8L14 8L36 7Q46 6 46 0z' }));
  const map = svg('svg', { viewBox: `0 60 ${M.w} ${M.h - 130}`, role: 'img', 'aria-label': `Weltreise: von ${names[0]} nach ${names[1]}` }, svg('image', { href: '/assets/maps/welt.svg', width: M.w, height: M.h }), Array.from({ length: i % STOPS.length }, (_, k) => svg('path', { d: arc(at(k), at(k + 1)), class: 'been' })), leg, Array.from({ length: i % STOPS.length + 2 }, (_, k) => { const [cx, cy] = at(k); return svg('circle', { cx, cy, r: 11, class: k > i % STOPS.length ? 'next' : '' }); }), plane);
  const L = leg.getTotalLength(), put = f => { const p = leg.getPointAtLength(L * f), a = leg.getPointAtLength(Math.max(0, L * f - 2)), b = leg.getPointAtLength(Math.min(L, L * f + 2)); plane.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI}) scale(${.75 + .6 * Math.sin(Math.PI * f)})`); leg.setAttribute('stroke-dasharray', `${L * f} ${L}`); };
  const el = h('figure.travel', map, h('figcaption', h('span', names[0]), h('b', names[1])));
  if (still) put(1); else { put(0); let t0; const step = t => { t0 ??= t + 500; const f = Math.min(1, Math.max(0, (t - t0) / 2600)); put(f < .5 ? 2 * f * f : 1 - (2 - 2 * f) ** 2 / 2); if (f < 1 && (el.isConnected || t < t0)) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  return el;
}
