// Geräusch mit dem Mikrofon aufnehmen, anhören und als Datei hochladen. Vor dem Hochladen bleibt alles auf dem Gerät.
import { h, set, icon, act, api, toast, upload, modal } from './util.js';
const MAX = 10; // Sekunden
const WHY = { NotAllowedError: 'Der Zugriff auf das Mikrofon ist nicht erlaubt. Erlaube ihn in den Einstellungen des Browsers und versuche es noch einmal.', NotFoundError: 'An diesem Gerät wurde kein Mikrofon gefunden.', NotReadableError: 'Das Mikrofon wird gerade von einer anderen App benutzt.' };
// Liefert { el, blob(), stop() }; on() wird nach jeder Änderung gerufen
export function recorder(on) {
  const el = h('div.rec'); let blob = null, url = '', stream, mr, t, busy = false;
  const off = () => { clearInterval(t); stream?.getTracks().forEach(x => x.stop()); stream = null; }, free = () => { if (url) URL.revokeObjectURL(url); url = ''; };
  const idle = note => set(el, blob ? h('audio', { src: url, controls: true }) : null, note ? h('p.center', { role: 'alert' }, note) : null, h('button.btn.big', { type: 'button', class: blob ? 'quiet' : 'red', onclick: start }, icon('mic', 24), blob ? 'Noch einmal aufnehmen' : 'Aufnahme starten'), blob ? null : h('small.center', `Höchstens ${MAX} Sekunden`));
  async function start() {
    if (busy) return; if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return idle('Dieser Browser kann nichts aufnehmen. Wähle stattdessen eine Audiodatei aus.'); busy = true;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); if (!busy) { s.getTracks().forEach(x => x.stop()); return; } stream = s;
      const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'].find(x => MediaRecorder.isTypeSupported(x)), parts = []; mr = new MediaRecorder(s, type ? { mimeType: type } : {});
      mr.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; mr.onstop = () => { off(); if (!busy) return; busy = false; const b = new Blob(parts, { type: mr.mimeType }); if (b.size) { free(); blob = b; url = URL.createObjectURL(b); } idle(b.size ? '' : 'Es wurde nichts aufgenommen. Versuche es noch einmal.'); on?.(); };
      const from = performance.now(), n = h('b', '0,0'), bar = h('i'); set(el, h('div.recnow', { role: 'status' }, h('span.dot'), 'Aufnahme läuft', n), h('div.prog', bar), h('button.btn.big.red', { type: 'button', onclick: () => mr.state !== 'inactive' && mr.stop() }, 'Fertig')); mr.start();
      t = setInterval(() => { const x = (performance.now() - from) / 1000; n.textContent = Math.min(MAX, x).toFixed(1).replace('.', ','); bar.style.width = Math.min(100, x / MAX * 100) + '%'; if (x >= MAX && mr.state !== 'inactive') mr.stop(); }, 100);
    } catch (e) { off(); busy = false; idle(WHY[e?.name] || 'Das Mikrofon lässt sich hier nicht öffnen.'); }
  }
  idle(); return { el, blob: () => blob, stop: () => { busy = false; if (mr && mr.state !== 'inactive') mr.stop(); off(); free(); } };
}
export async function sendBlob(kind, blob) { toast('Wird hochgeladen …'); return (await api('POST', '/api/media?kind=' + kind, null, blob)).url; }
// Fenster für den Quiz-Editor: liefert die Adresse der Aufnahme oder null
export const recordDlg = () => new Promise(r => { let out = null; const rec = recorder(), m = modal('Geräusch aufnehmen', rec.el, [['Übernehmen', async () => { if (!rec.blob()) throw new Error('Nimm zuerst ein Geräusch auf.'); out = await sendBlob('audio', rec.blob()); }, 'green']], { onclose: () => r(out) }); m.d.addEventListener('close', rec.stop); });
// Eigene Aufgabe in der Lobby. kind: 'audio' oder 'image'; send({ url, text })
export function ownDlg(kind, send) {
  const audio = kind === 'audio', name = h('input', { maxlength: 60, autocomplete: 'off', placeholder: audio ? 'Zum Beispiel: Staubsauger' : 'Zum Beispiel: Oma Erna, Erna' }); let url = '';
  const pic = h('div.rec'), rec = audio ? recorder(() => { url = ''; }) : null, file = async () => { const u = await upload(kind); if (u) { url = u; set(audio ? rec.el : pic, audio ? h('audio', { src: u, controls: true }) : h('img', { src: u, alt: 'Dein Foto' })); } };
  if (!audio) set(pic, h('button.btn.big.blue', { type: 'button', onclick: act(file) }, icon('plus', 24), 'Foto machen oder auswählen'));
  const m = modal(audio ? 'Dein Geräusch' : 'Dein Foto', h('div.col', audio ? rec.el : pic, audio ? h('button.btn.sm.quiet', { type: 'button', onclick: act(async () => { rec.stop(); await file(); }) }, 'Lieber eine Audiodatei auswählen') : null, h('label.field', h('span', audio ? 'Was hört man?' : 'Wer ist das?'), name, h('small', audio ? 'Das ist die richtige Antwort. Die falschen denkt sich QuizArena aus.' : 'Mehrere Schreibweisen mit Komma trennen. Alle zählen als richtig.')), h('small', audio ? 'Nimm keine Gespräche auf. Die Aufnahme wird nach dem Spiel automatisch gelöscht.' : 'Nimm nur Fotos von Leuten, die damit einverstanden sind. Das Foto wird nach dem Spiel automatisch gelöscht.')),
    [['Hinzufügen', async () => { if (!url && !rec?.blob()) throw new Error(audio ? 'Nimm zuerst ein Geräusch auf.' : 'Wähle zuerst ein Foto aus.'); if (!name.value.trim()) { name.focus(); throw new Error(audio ? 'Schreib dazu, was man hört.' : 'Schreib dazu, wer das ist.'); } url ||= await sendBlob('audio', rec.blob()); send({ url, text: name.value }); }, 'green']]);
  m.d.addEventListener('close', () => rec?.stop()); return m;
}
