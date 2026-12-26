// Alle Klänge werden im Browser erzeugt. Weihnachtsmusik: gemeinfreie Melodien, der Rest ist eigens für QuizArena geschrieben.
import { prefs } from './util.js';
let ac, master, music, timer, playing = null, pos = 0, at = 0;
const S = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, hz = n => 440 * 2 ** ((S[n[0]] + (n[1] === '#' ? 1 : 0) + (+n.at(-1) + 1) * 12 - 69) / 12);
export function unlock() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.connect(ac.destination); music = ac.createGain(); music.connect(master); level(); } if (ac.state === 'suspended') ac.resume(); }
export const silent = () => !ac || ac.state !== 'running';
export function level() { if (!ac) return; master.gain.value = (prefs.volume / 100) ** 1.5; music.gain.value = prefs.music ? .5 : 0; }
addEventListener('prefs', level); for (const e of ['pointerdown', 'keydown']) addEventListener(e, unlock, { passive: true });
function tone(f, t, d, { type = 'triangle', v = .2, to = master, slide } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(to); o.start(t); o.stop(t + d + .03); }
const seq = (s, step, o) => { let t = ac.currentTime + .02; for (const x of s.split(' ')) { const [n, l = 1] = x.split(':'); if (n !== '-') for (const k of n.split('+')) tone(hz(k), t, step * l * 1.6, o); t += step * l; } };
const FX = {
  tap: () => tone(640, ac.currentTime, .05, { v: .07 }), low: () => tone(1180, ac.currentTime, .08, { type: 'square', v: .06 }),
  tick: () => tone(880, ac.currentTime, .07, { type: 'square', v: .06 }), go: () => seq('C5 E5 G5 C6:3', .09), join: () => seq('G5 C6', .07, { v: .1 }), sent: () => tone(520, ac.currentTime, .14, { slide: 780, v: .15 }),
  right: () => seq('E5 G5 C6:2', .1, { v: .22 }), wrong: () => seq('E4 D#4 D4:3', .15, { type: 'sawtooth', v: .07 }), streak: () => seq('C5 E5 G5 C6 E6 G6:2', .07, { v: .18 }), timeup: () => seq('A4 A4 F4:3', .16, { type: 'square', v: .06 }), board: () => seq('G4 C5 E5 G5:2', .11, { v: .16 }),
  gallop: () => { for (let i = 0; i < 16; i++) tone(i % 4 === 3 ? 96 : 150, ac.currentTime + i * .1 + (i % 4 === 3 ? .03 : 0), .06, { v: i % 4 === 3 ? 0 : .16, slide: 70 }); },
  win: () => seq('C5 C5 C5 E5+G4:3 C5+E5 E5+G5:2 G5+C6:5', .15, { v: .16 }), king: () => seq('G4+C4:2 G4+C4 C5+E4:3 G4+C4 C5+E4 E5+G4:3 C5+E4 E5+G4 G5+C5:6', .16, { type: 'sawtooth', v: .06 }), xmas: () => seq('E5 E5 E5:2 E5 E5 E5:2 E5 G5 C5 D5 E5:4', .17, { v: .17 }),
};
export function fx(n) { if (!ac || !prefs.sfx || !prefs.volume) return; try { FX[n]?.(); } catch { /* kein Ton möglich */ } }
// Musik: [Schrittlänge s, Melodie, Bass] – jeder Schritt eine Achtel
const M = {
  lobby: [.2, 'E5 - G5 - C5 - - - D5 - F5 - A4 - - - G4 - B4 - D5 - G5 - E5 - D5 - C5 - - -', 'C3 - - G3 - - C3 - D3 - - A3 - - D3 - G3 - - D3 - - G3 - C3 - G3 - C3 - - -'],
  spannung: [.21, 'A4 - - E4 - - A4 - - B4 - - C5 - B4 - G4 - - D4 - - G4 - - A4 - - B4 - A4 -', 'A2 - A2 - A2 - A2 - F2 - F2 - F2 - F2 - G2 - G2 - G2 - G2 - E2 - E2 - E2 - E2 -'],
  weihnachten: [.24, 'E5 - E5 - E5 - - - E5 - E5 - E5 - - - E5 - G5 - C5 - - D5 E5 - - - - - - - F5 - F5 - F5 - - F5 F5 - E5 - E5 - E5 E5 E5 - D5 - D5 - E5 - D5 - - - G5 - - -', 'C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 - F3 - A3 - F3 - A3 - C3 - G3 - C3 - G3 - D3 - A3 - D3 - A3 - G3 - D3 - G3 - - -'],
  koenig: [.26, 'C5 - - G4 C5 - E5 - D5 - - B4 D5 - - - E5 - - C5 E5 - G5 - F5 - E5 - D5 - - -', 'C3 - - - G3 - - - G2 - - - D3 - - - C3 - - - G3 - - - F3 - - - G3 - - -'],
};
export function playMusic(n) {
  if (n === playing) return; clearInterval(timer); playing = n; if (!n || !M[n]) return; pos = 0; at = 0;
  timer = setInterval(() => { if (!ac || ac.state !== 'running' || !prefs.music || document.hidden && at) { at = 0; return; } const [st, a, b] = M[n], A = M[n]._a ||= a.split(' '), B = M[n]._b ||= b.split(' '); if (at < ac.currentTime) at = ac.currentTime + .05; while (at < ac.currentTime + .35) { const x = A[pos % A.length], y = B[pos % B.length]; if (x !== '-') tone(hz(x), at, st * 2.4, { v: .11, to: music, type: n === 'koenig' ? 'sawtooth' : 'triangle' }); if (y !== '-') tone(hz(y), at, st * 2, { v: .13, to: music, type: 'sine' }); pos++; at += st; } }, 120);
}
