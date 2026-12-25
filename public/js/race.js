// Rennbahn des Tierrennens: jede Figur läuft vom alten zum neuen Punktestand, nach der letzten Frage bis ins Ziel.
import { h, avatar, avParts, fmt, calm } from './util.js';
const LEFT = ['huhn', 'einhorn', 'rentier', 'drache']; // diese Köpfe schauen nach links und werden gespiegelt
export function raceTrack(rows, me, { still, finale } = {}) {
  const list = [...rows]; if (me && !list.some(r => r.id === me.id)) list.push(me); list.sort((a, b) => a.n - b.n || (a.id < b.id ? -1 : 1));
  const runs = [], el = h('ol.race', { class: finale ? 'finale' : '' }, list.map(r => {
    const run = h('div.runner', h('span.gallop', { class: LEFT.includes(avParts(r.avatar)[0]) ? 'flip' : '' }, avatar(r.avatar))); runs.push([run, r]);
    return h('li', { class: [r.id === me?.id ? 'me' : '', r.rank === 1 && r.score > 0 ? 'first' : ''].join(' ') }, h('div.lab', h('b', r.rank ? `${r.rank}.` : '–'), h('span.nm', r.name), h('span.sc', fmt(r.score))), h('div.lane', h('div.way', run), h('i.goal', { 'aria-hidden': 'true' })));
  }));
  const put = (e, x) => { e.style.left = x * 100 + '%'; };
  if (still || calm()) runs.forEach(([e, r]) => put(e, r.to));
  else { runs.forEach(([e, r]) => put(e, r.from)); setTimeout(() => runs.forEach(([e, r], i) => { if (r.to <= r.from) return; const s = 1.1 + (r.to - r.from) * 2.2 + i % 3 * .12; e.style.transition = `left ${s}s cubic-bezier(.45,.05,.4,1)`; e.classList.add('run'); put(e, r.to); setTimeout(() => e.classList.remove('run'), s * 1000); }), 500); }
  return el;
}
