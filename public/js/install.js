// Installation als App (PWA)
import { h, modal, toast } from './util.js';
let ask = null;
export const isApp = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
addEventListener('appinstalled', () => { ask = null; toast('QuizArena ist installiert.', 'good'); });
export async function install() {
  if (isApp()) return toast('QuizArena läuft bereits als App.');
  if (ask) { const p = ask; ask = null; try { await p.prompt(); await p.userChoice; return; } catch { /* dann die Anleitung */ } }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  modal('Als App installieren', h('div.col', ios
    ? h('ol', h('li', 'Seite in Safari öffnen und auf das Teilen-Symbol tippen.'), h('li', '„Zum Home-Bildschirm“ wählen.'), h('li', 'Mit „Hinzufügen“ bestätigen.'))
    : [h('p', h('b', 'Android (Chrome): '), 'Menü ⋮ öffnen und „App installieren“ oder „Zum Startbildschirm hinzufügen“ wählen.'), h('p', h('b', 'Computer (Chrome, Edge): '), 'In der Adresszeile auf das Installieren-Symbol klicken.')],
  h('small', 'Danach startet QuizArena mit eigenem Symbol. Zum Spielen brauchst du weiterhin Internet. Mitspieler müssen nichts installieren.')));
}
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
