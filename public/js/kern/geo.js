// Projektionen der eingebauten Karten und Entfernungen auf der Erdkugel
const merc = lat => Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)), unmerc = y => (Math.atan(Math.exp(y)) - Math.PI / 4) * 360 / Math.PI;
export const MAPS = {
  welt: { file: 'countries-110m', box: [-170, -56, 190, 80], w: 1600, merc: false },
  europa: { file: 'countries-50m', box: [-25, 34, 45, 71.5], w: 1400, merc: true },
  deutschland: { file: 'countries-10m', box: [4.8, 47, 16.2, 55.3], w: 1100, merc: true },
  kreise: { box: [5.6, 47.2, 15.3, 55.1], w: 1100, merc: true },
  flussde: { box: [4.8, 47, 16.2, 55.3], w: 1100, merc: true },
  flusseu: { box: [-25, 34, 45, 71.5], w: 1400, merc: true },
  flusswelt: { box: [-170, -56, 190, 80], w: 1600, merc: false },
};
for (const m of Object.values(MAPS)) {
  const [x0, y0, x1, y1] = m.box; m.y = m.merc ? merc : l => l; m.k = m.w / (x1 - x0); m.ky = m.merc ? m.k * 180 / Math.PI : m.k * 1.15;
  m.Y1 = m.y(y1); m.h = Math.round((m.Y1 - m.y(y0)) * m.ky);
  m.at = (lon, lat) => [((lon < x0 ? lon + 360 : lon) - x0) * m.k, (m.Y1 - m.y(Math.max(-84, Math.min(84, lat)))) * m.ky];
  m.inv = (x, y) => { const Y = m.Y1 - y * m.h / m.ky, lon = x0 + x * m.w / m.k; return { lon: lon > 180 ? lon - 360 : lon, lat: m.merc ? unmerc(Y) : Y }; };
}
export const mapOf = url => MAPS[/^\/assets\/maps\/([a-z]+)\.svg$/.exec(url || '')?.[1]] || null;
export function haversine(a, b) {
  const r = Math.PI / 180, dla = (b.lat - a.lat) * r, dlo = (b.lon - a.lon) * r, h = Math.sin(dla / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dlo / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
// Entfernung in Kilometern. Eigene Karten rechnen mit der angegebenen Kartenbreite.
export function distanceKm(q, a, b) {
  const m = mapOf(q.image); if (m) return haversine(m.inv(a.x, a.y), m.inv(b.x, b.y));
  return Math.hypot(a.x - b.x, (a.y - b.y) / (q.target?.ar || 1)) * (q.mapKm || 0);
}
