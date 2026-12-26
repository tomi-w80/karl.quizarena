import { h, set, app, get, prefs, icon, toast } from './util.js';
import { applyLook, setTheme } from './theme.js';
import { playMusic } from './sound.js';
import './install.js';
import * as home from './home.js';
import * as pages from './pages.js';
import { isTv, tvHome, tvPair } from './tv.js';
const root = document.getElementById('app'); let current = null, nav = 0;
const R = [
  [/^\/$/, el => isTv() ? app.go('/tv', true) : home.home(el)], [/^\/tv$/, tvHome], [/^\/tv\/([a-z0-9]{16})$/, tvPair], [/^\/(?:j|beitreten)(?:\/(\d{3} ?\d{3}))?$/, home.join], [/^\/erstellen$/, home.create], [/^\/spiel\/(\d{6})$/, home.play], [/^\/gastgeber\/(\d{6})$/, home.host],
  [/^\/quiz\/([\w-]+)$/, pages.quizPage], [/^\/meine-quizze$/, pages.mine], [/^\/entdecken$/, pages.discover], [/^\/einzelspieler$/, pages.solo], [/^\/raeume$/, pages.rooms], [/^\/spielmodi$/, pages.modes], [/^\/bibliothek$/, pages.library], [/^\/verlauf$/, pages.historyList], [/^\/verlauf\/([\w-]+)$/, pages.historyGame], [/^\/statistik$/, pages.stats], [/^\/einstellungen$/, pages.settings], [/^\/hilfe$/, pages.help], [/^\/datenschutz$/, pages.privacy], [/^\/konto$/, pages.account],
  [/^\/eigene-fragen$/, async el => (await import('./eigene.js')).eigene(el)], [/^\/quiz-machen(?:\/([\w-]+))?$/, async (el, id) => (await import('./eigene.js')).bauen(el, id)], [/^\/editor\/([\w-]+)$/, async (el, id) => (await import('./editor.js')).editor(el, id)], [/^\/admin$/, async el => (await import('./admin.js')).admin(el)],
];
app.go = (url, replace) => { if (url !== location.pathname + location.search) history[replace ? 'replaceState' : 'pushState'](null, '', url); route(); };
app.refresh = async () => { app.boot = await get('/api/boot'); };
async function route() {
  const n = ++nav; const leave = current; current = null; try { await leave?.(); } catch { /* weiter */ } if (n !== nav) return;
  document.querySelectorAll('dialog').forEach(d => d.remove()); const m = R.map(([re, f]) => [re.exec(decodeURI(location.pathname)), f]).find(x => x[0]); const el = h('div'); set(root, el); scrollTo(0, 0); document.title = 'QuizArena – Spielen. Wissen. Gewinnen.';
  if (!/^\/(spiel|gastgeber)\//.test(location.pathname)) { setTheme('standard'); playMusic(null); }
  if (!m) return pages.shell(el, 'Seite nicht gefunden', h('div.empty', h('p', 'Diese Seite gibt es nicht.'), h('a.btn', { href: '/' }, 'Zur Startseite')));
  try { const c = await m[1](el, ...m[0].slice(1)); if (n === nav) current = typeof c === 'function' ? c : null; else if (typeof c === 'function') c(); }
  catch (e) { if (n === nav) pages.shell(el, 'Das hat nicht geklappt', h('div.empty', h('p', e.message), h('div.row.center', h('button.btn', { onclick: route }, 'Erneut versuchen'), h('a.btn.quiet', { href: '/' }, 'Zur Startseite')))); }
}
addEventListener('popstate', route);
document.addEventListener('click', e => { const a = e.target.closest('a[href^="/"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button || a.target || a.hasAttribute('download') || a.pathname.startsWith('/api/')) return; e.preventDefault(); app.go(a.pathname + a.search); });
applyLook(); matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyLook);
(async () => { for (let i = 0; ; i++) try { await app.refresh(); return route(); } catch (e) { set(root, h('div.page.center.mt', h('h1', 'QuizArena ist gerade nicht erreichbar'), h('p.mt', navigator.onLine === false ? 'Du bist offline. Zum Spielen braucht QuizArena eine Internetverbindung.' : e.message), h('p', 'Neuer Versuch läuft …'))); await new Promise(r => setTimeout(r, Math.min(8000, 1500 * (i + 1)))); } })();
