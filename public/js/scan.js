// QR-Code mit der Kamera scannen. Das Bild bleibt auf dem Gerät und wird nur dort ausgewertet.
import { h, set, modal } from './util.js';
// Gilt nur für Einladungen von QuizArena: ein Link mit /j/123456 oder der nackte Code
// Der Admin-Code auf dem Fernseher: ein Link mit /tv/ und einer zufälligen Kennung
export function tvFrom(text) { try { return /^\/tv\/([a-z0-9]{16})\/?$/.exec(new URL(String(text || '').trim()).pathname)?.[1] || null; } catch { return null; } }
export function codeFrom(text) { const t = String(text || '').trim(); if (/^\d{3}\s?\d{3}$/.test(t)) return t.replace(/\s/, ''); try { return /^\/j\/(\d{6})\/?$/.exec(new URL(t).pathname)?.[1] || null; } catch { return null; } }
// Manche Bilder erkennt der Leser nur in einer anderen Größe. Darum wechseln Größe und Ausschnitt (Anteil der Bildmitte) von Bild zu Bild.
const SICHT = [[720, 1], [480, 1], [600, .7], [360, 1]];
async function reader() {
  const js = async () => { const f = (await import('./vendor/jsqr.js')).default, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); let n = 0; return v => { const [max, teil] = SICHT[n++ % SICHT.length], w = v.videoWidth * teil, H = v.videoHeight * teil, k = Math.min(1, max / Math.max(w, H)); c.width = w * k; c.height = H * k; x.drawImage(v, (v.videoWidth - w) / 2, (v.videoHeight - H) / 2, w, H, 0, 0, c.width, c.height); return f(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })?.data; }; };
  try { if (window.BarcodeDetector && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) { const d = new BarcodeDetector({ formats: ['qr_code'] }); let own = null; return async v => { if (own) return own(v); try { return (await d.detect(v))[0]?.rawValue; } catch { own = await js(); return own(v); } }; } } catch { /* eigener Leser */ }
  return js();
}
const WHY = { NotAllowedError: 'Der Zugriff auf die Kamera ist nicht erlaubt. Erlaube ihn in den Einstellungen des Browsers und versuche es noch einmal.', NotFoundError: 'An diesem Gerät wurde keine Kamera gefunden.', NotReadableError: 'Die Kamera wird gerade von einer anderen App benutzt. Schließe sie und versuche es noch einmal.' };
export function scan(onCode, onTv) {
  let stream, dead = false; const stop = () => { dead = true; stream?.getTracks().forEach(t => t.stop()); };
  const video = h('video', { playsinline: true, muted: true, 'aria-label': 'Kamerabild' }), msg = h('p.center', { role: 'status' }, 'Die Kamera startet …'), box = h('div.scanbox', video, h('i')); video.muted = true;
  const m = modal('QR-Code scannen', h('div.col', box, msg), [['Code lieber eintippen', null, 'quiet']], { onclose: stop });
  const fail = e => { stop(); box.remove(); set(msg, WHY[e?.name] || 'Die Kamera lässt sich hier nicht öffnen.', h('br'), 'Du kannst auch die Kamera-App deines Handys auf den QR-Code halten oder den Code eintippen.'); };
  (async () => {
    if (!navigator.mediaDevices?.getUserMedia) return fail();
    try {
      const [st, read] = await Promise.all([navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1280 } } }).then(s => { stream = s; if (dead) stop(); return s; }), reader()]);
      if (dead) return; video.srcObject = st; await video.play(); msg.textContent = 'Halte den QR-Code vom Bildschirm des Gastgebers in den Rahmen.';
      while (!dead) {
        const t = video.readyState >= 2 && await read(video); if (dead) return;
        if (t) { const v = onTv && tvFrom(t); if (v) { navigator.vibrate?.(60); m.close(); return onTv(v); } const c = codeFrom(t); if (c) { navigator.vibrate?.(60); m.close(); return onCode(c); } msg.textContent = 'Das ist kein QR-Code von QuizArena. Scanne den Code aus der Lobby.'; }
        await new Promise(r => setTimeout(r, 140));
      }
    } catch (e) { if (!dead) fail(e); }
  })();
}
