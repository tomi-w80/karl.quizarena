// Pokal und Krone der Siegerehrung. Zuerst steht dort ein fertiges Bild; auf den Stufen Hoch und Ultra
// lädt three.js nach und tauscht es gegen ein drehbares 3D-Modell. Fehlt WebGL oder ruckelt es, bleibt das Bild.
import { h, calm } from './util.js';
import { level } from './theme.js';
let stage = null, off = false; const NAME = { pokal: 'Pokal', krone: 'Krone' };
export function trophy(kind) {
  const box = h('div.trophy', { role: 'img', 'aria-label': NAME[kind] }, h('img', { src: `/assets/3d/${kind}.webp`, alt: '', width: 420, height: 420 }));
  if (!off && level() > 1 && !calm()) requestAnimationFrame(() => load(kind).then(s => { if (s && box.isConnected) s.show(box); }).catch(() => { off = true; }));
  return box;
}
function load(kind) { if (stage?.kind !== kind) { stage?.p.then(s => s?.free(), () => {}); stage = { kind, p: build(kind) }; } return stage.p; }
async function build(kind) {
  const X = await import('./vendor/three.js'), cv = document.createElement('canvas');
  const ren = new X.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); ren.toneMapping = X.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15;
  // Kleine Lichtbox statt einer Umgebungsdatei: Gold braucht etwas zum Spiegeln.
  const room = new X.Scene(), panel = (x, y, z, w, hh, d, k) => { const m = new X.Mesh(new X.BoxGeometry(w, hh, d), new X.MeshBasicMaterial({ color: new X.Color(...k) })); m.position.set(x, y, z); room.add(m); };
  room.add(new X.Mesh(new X.BoxGeometry(20, 20, 20), new X.MeshBasicMaterial({ color: 0x4a3d6e, side: X.BackSide }))); panel(-6, 4, 4, .2, 7, 5, [9, 8, 6]); panel(6, 2, 3, .2, 6, 3, [3, 4, 8]); panel(0, 9, 0, 8, .2, 6, [7, 7, 7]); panel(0, 0, 9, 1.6, 9, .2, [5, 4.6, 3.6]);
  const pm = new X.PMREMGenerator(ren), env = pm.fromScene(room, .03); pm.dispose(); room.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  const sc = new X.Scene(), cam = new X.PerspectiveCamera(30, 1, .1, 30), spin = new X.Group(); sc.environment = env.texture; sc.add(spin); const sun = new X.DirectionalLight(0xfff0d0, 1.6); sun.position.set(-2, 4, 4); sc.add(sun);
  const { scene: model } = await new X.GLTFLoader().loadAsync(`/assets/3d/${kind}.glb`), b = new X.Box3().setFromObject(model), mid = b.getCenter(new X.Vector3()), size = b.getSize(new X.Vector3()).length(); model.position.sub(mid); spin.add(model); cam.position.set(0, size * .28, size * 1.72); cam.lookAt(0, 0, 0);
  let box = null, raf = 0, last = 0, a = -.5, v = 0, drag = null, slow = 0, n = 0;
  const free = () => { cancelAnimationFrame(raf); box?.classList.remove('live'); cv.remove(); box = null; model.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); env.dispose(); ren.dispose(); ren.forceContextLoss(); if (stage?.kind === kind) stage = null; };
  const go = t => {
    if (!box?.isConnected) { const old = box; setTimeout(() => { if (box === old && !box?.isConnected) free(); }, 4000); raf = 0; return; }
    const dt = Math.min(.05, (t - last) / 1000 || 0); if (t - last > 90 && !document.hidden) slow++; last = t; if (++n === 60) { if (slow > 25) { off = true; return free(); } slow = n = 0; }
    if (drag === null) { a += (.75 + v) * dt; v *= Math.exp(-dt * 1.6); } spin.rotation.y = a; ren.render(sc, cam); raf = requestAnimationFrame(go);
  };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); off = true; box?.classList.remove('live'); cancelAnimationFrame(raf); });
  cv.addEventListener('pointerdown', e => { drag = e.clientX; v = 0; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (drag === null) return; const d = (e.clientX - drag) * .013; a += d; v = d * 45; drag = e.clientX; }); for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, () => { drag = null; });
  return { free, show(b) { box = b; const w = Math.round(b.clientWidth) || 160; ren.setSize(w, w, false); b.append(cv); ren.render(sc, cam); b.classList.add('live'); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(go); } };
}
