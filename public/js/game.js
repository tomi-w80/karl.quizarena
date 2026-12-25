// Verbindung zum Raum, Gastgeber- und Spieleransicht
import { nq, h, svg, set, icon, avatar, AV, avParts, app, prefs, savePrefs, read, write, toast, oops, act, modal, confirmBox, ask, field, select, toggle, fmt, fmtCode, copyText, post, get, api, calm } from './util.js';
import { setTheme, confetti, T } from './theme.js';
import { fx, playMusic, unlock } from './sound.js';
import * as P from './play.js';
import { HAT, hatSvg } from './hats.js';
import qrcode from './vendor/qrcode.js';
const EMO = ['👏', '😂', '😮', '❤️', '🎉', '🔥', '😭', '🎄'];
export const link = c => `${location.origin}/j/${c}`;
export function qr(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return svg('svg', { viewBox: `-2 -2 ${n + 4} ${n + 4}`, class: 'qr', role: 'img', 'aria-label': 'QR-Code zum Beitreten', 'shape-rendering': 'crispEdges' }, svg('rect', { x: -2, y: -2, width: n + 4, height: n + 4, fill: '#fff' }), svg('path', { d, fill: '#24163f' })); }
const store = { host: () => read('qa_host', {}), seat: () => read('qa_seats', {}) };
export function saveHost(code, token, name) { const l = store.host(); l[code] = { token, name, at: Date.now() }; for (const k of Object.keys(l)) if (Date.now() - l[k].at > 864e5) delete l[k]; write('qa_host', l); }
export const dropHost = c => { const l = store.host(); delete l[c]; write('qa_host', l); };
const seatKey = c => 'qa_seat_' + c;
export const seatOf = c => { try { return sessionStorage.getItem(seatKey(c)) || store.seat()[c]?.token; } catch { return store.seat()[c]?.token; } };
function saveSeat(c, token) { try { sessionStorage.setItem(seatKey(c), token); } catch { /* egal */ } const l = store.seat(); l[c] = { token, at: Date.now() }; for (const k of Object.keys(l)) if (Date.now() - l[k].at > 864e5) delete l[k]; write('qa_seats', l); }
export function dropSeat(c) { try { sessionStorage.removeItem(seatKey(c)); } catch { /* egal */ } const l = store.seat(); delete l[c]; write('qa_seats', l); }

export class Game {
  // hello: erste Nachricht { t:'host'|'join'|'resume', ... }; onFatal(code, text)
  constructor(root, code, hello, onFatal) { Object.assign(this, { root, code, hello, onFatal, key: '', tries: 0, dead: false, first: true }); this.onVis = () => { if (!document.hidden && !this.dead && this.ws?.readyState !== 1) this.connect(); }; document.addEventListener('visibilitychange', this.onVis); addEventListener('online', this.onVis); this.onKey = e => this.keys(e); addEventListener('keydown', this.onKey); this.beat = setInterval(() => { if (this.ws?.readyState === 1) { if (performance.now() - this.seen > 22000) { this.ws.close(); return; } this.ws.send('{"t":"ping"}'); } }, 8000); this.connect(); }
  destroy() { this.dead = true; clearInterval(this.beat); clearTimeout(this.rt); document.removeEventListener('visibilitychange', this.onVis); removeEventListener('online', this.onVis); removeEventListener('keydown', this.onKey); this.ws?.close(); this.net?.remove(); this.lock?.release?.().catch(() => {}); playMusic(null); setTheme('standard'); document.querySelectorAll('.float').forEach(x => x.remove()); }
  connect() {
    clearTimeout(this.rt); if (this.dead || this.ws && this.ws.readyState < 2 && this.ws.readyState === 0) return; const old = this.ws; if (old) { old.onclose = null; old.close(); }
    const ws = this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { this.seen = performance.now(); ws.send(JSON.stringify({ code: this.code, ...this.hello })); };
    ws.onmessage = e => { this.seen = performance.now(); let m; try { m = JSON.parse(e.data); } catch { return; } this.msg(m); };
    ws.onclose = () => { if (this.dead || ws !== this.ws) return; this.net ||= h('div.net', { role: 'alert' }, 'Verbindung unterbrochen. Es wird neu verbunden …'); if (!this.net.isConnected && !this.first) document.body.append(this.net); this.rt = setTimeout(() => this.connect(), Math.min(6000, 400 * 1.7 ** this.tries++) + Math.random() * 300); if (this.first && this.tries > 5) { this.fatal('net', 'Der Spielserver ist nicht erreichbar. Prüfe deine Internetverbindung.'); } };
  }
  fatal(c, t) { this.destroy(); this.onFatal(c, t); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); else toast('Gerade keine Verbindung. Bitte kurz warten.', 'bad'); }
  cmd(m) { this.send({ t: 'host', ...m }); }
  msg(m) {
    if (m.t === 'state') { this.tries = 0; this.first = false; this.net?.remove(); this.state(m.s, m.me); }
    else if (m.t === 'joined') { this.role = m.role; if (m.role === 'player') { saveSeat(this.code, m.token); this.hello = { t: 'resume', token: m.token }; } else if (this.hello.name) this.hello = { t: 'host', token: this.hello.token }; }
    else if (m.t === 'count') { if (this.s && m.i === this.s.i && this.cntEl) { this.cntEl.textContent = m.n; this.cntOf.textContent = `von ${m.of}`; } }
    else if (m.t === 'emoji') this.float(m);
    else if (m.t === 'card') { if (m.i === this.s?.i) this.root.querySelector('.t-memory')?.card?.(m); }
    else if (m.t === 'error') { if (m.fatal) this.fatal(m.code, m.text); else { toast(m.text, 'bad'); if (['invalid', 'paused', 'early'].includes(m.code) && this.s) { this.key = ''; this.state(this.s, this.me); } } }
    else if (m.t === 'closed') { dropSeat(this.code); dropHost(this.code); this.fatal('closed', m.text); }
    else if (m.t === 'kicked') { dropSeat(this.code); this.fatal('kicked', 'Der Gastgeber hat dich aus dem Raum entfernt.'); }
    else if (m.t === 'replaced') this.fatal('replaced', 'Dieses Spiel ist jetzt in einem anderen Fenster oder Gerät geöffnet.');
  }
  float(m) { if (document.querySelectorAll('.float').length > 25) return; const e = h('div.float', { 'aria-hidden': 'true', style: { left: 8 + Math.random() * 80 + '%' } }, m.v, m.name ? h('small', m.name) : null); document.body.append(e); setTimeout(() => e.remove(), 2800); }
  get isHost() { return this.role === 'host'; } get plays() { return !!this.me && !this.me.spectator; }
  get solo() { return this.s.settings.mode === 'solo'; }
  keys(e) {
    if (e.target.closest?.('input,textarea,select,dialog,.map,.grip,.puz,.answer') || document.querySelector('dialog') || !this.s || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { const b = this.root.querySelectorAll('.opts button.opt')[e.key - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    else if (e.key === 'f' || e.key === 'F') this.fullscreen();
    else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest?.('button,a,summary')) { const b = this.root.querySelector('[data-next]'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
  }
  fullscreen() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => toast('Vollbild ist auf diesem Gerät nicht möglich.')); }
  state(s, me) {
    const p = this.s; this.s = s; this.me = me; this.at = performance.now(); if (s.settings.theme !== this.theme) setTheme(this.theme = s.settings.theme);
    const key = [s.phase, s.g, s.i, s.paused, s.q?.bare].join('|'), fresh = key !== this.key, sig = JSON.stringify([s, me], (k, v) => ['left', 'opens', 'count', 'of', 'el', 'draft', 'work'].includes(k) ? undefined : v);
    if (s.phase === 'question' && s.i !== p?.i && this.cntEl) this.cntEl = null;
    if (!fresh && sig === this.sig) { if (this.cntEl) { this.cntEl.textContent = s.count; this.cntOf.textContent = `von ${s.of}`; } return; }
    this.sig = sig;
    if (!fresh && s.phase === 'question' && !this.answeredChanged(me)) { const box = this.root.querySelector('.modlist'); if (box && s.sol?.open) set(box, P.openList(s.sol.open, m => this.cmd(m))); if (this.cntEl) { this.cntEl.textContent = s.count; this.cntOf.textContent = `von ${s.of}`; } return; }
    this.key = key; this.was = me?.answered; this.cntEl = null; clearTimeout(this.openT);
    if (fresh && document.querySelector('dialog') && s.phase !== p?.phase) document.querySelectorAll('dialog').forEach(d => { d.close(); d.remove(); });
    const st = h('div.stage', { class: [this.isHost && !this.plays ? 'host' : '', fresh ? '' : 'still'].join(' ') }); this.build(st); set(this.root, st); if (fresh) { scrollTo(0, 0); this.sounds(p); }
    if (!this.lock && navigator.wakeLock) { this.lock = {}; navigator.wakeLock.request('screen').then(l => { this.lock = l; l.addEventListener('release', () => { this.lock = null; }); }).catch(() => {}); }
  }
  answeredChanged(me) { return this.was !== me?.answered; }
  // Musik läuft nur am Gastgebergerät (oder allein), damit im selben Raum nichts doppelt klingt.
  sounds(p) {
    const s = this.s, me = this.me, loud = this.isHost, m = s.settings.music, xm = s.settings.theme === 'weihnachten', ki = s.settings.theme === 'koenigreich';
    if (loud && s.phase !== 'podium') { const media = s.q && (s.q.audio || s.q.video); playMusic(m === 'aus' || s.paused || media ? null : m !== 'auto' ? m : xm ? 'weihnachten' : ki ? 'koenig' : s.phase === 'question' ? 'spannung' : 'lobby'); } else playMusic(null);
    if (!p) return;
    if (s.phase === 'reveal') { if (me?.last && me.last.correct != null) { fx(me.last.correct ? (me.streak >= 3 ? 'streak' : 'right') : 'wrong'); } else if (loud) fx('timeup'); }
    if (s.phase === 'board' && loud) fx('board'); if (s.phase === 'question' && p.phase !== 'question') fx('go');
    if (s.phase === 'podium') { if (loud || me?.rank === 1) setTimeout(() => fx(xm ? 'xmas' : s.settings.mode === 'king' ? 'king' : 'win'), calm() ? 0 : 1300); if (s.compete) { setTimeout(() => confetti(), calm() ? 0 : 1500); setTimeout(() => confetti(90), 3600); } }
  }
  bar(title, extra) { const s = this.s; return h('div.bar', h('img', { src: '/assets/logo.svg', alt: 'QuizArena', width: 34, height: 34 }), h('span.t', title), extra, s.phase !== 'lobby' && !this.solo ? h('span', { title: 'Spielcode' }, fmtCode(s.code)) : null, h('button.ghost', { type: 'button', 'aria-label': prefs.volume ? 'Ton ausschalten' : 'Ton einschalten', onclick: e => { savePrefs({ volume: prefs.volume ? 0 : 60 }); set(e.currentTarget, icon(prefs.volume ? 'sound' : 'mute')); } }, icon(prefs.volume ? 'sound' : 'mute')), document.documentElement.requestFullscreen ? h('button.ghost', { type: 'button', 'aria-label': 'Vollbild', onclick: () => this.fullscreen() }, icon('full')) : null, h('button.ghost', { type: 'button', 'aria-label': this.isHost ? 'Raum schließen' : 'Raum verlassen', onclick: () => this.leave() }, icon('x'))); }
  async leave() {
    if (this.isHost) { if (this.s.phase !== 'podium' && !this.solo && !await confirmBox('Raum schließen?', 'Alle Spieler verlassen damit den Raum. Bei einem laufenden Spiel geht der Spielstand verloren.', 'Raum schließen')) return; const back = this.s.test ? history.length > 1 : false; this.cmd({ c: 'close' }); this.quit = true; dropHost(this.code); this.destroy(); back ? history.back() : app.go('/'); }
    else { if (this.s.phase !== 'podium' && !await confirmBox('Raum verlassen?', this.s.phase === 'lobby' ? 'Du kannst mit dem Code wieder beitreten.' : 'Dein Punktestand bleibt erhalten, wenn du auf diesem Gerät zurückkommst.', 'Verlassen')) return; const keep = !['lobby', 'podium'].includes(this.s.phase); this.send({ t: 'leave' }); if (!keep) dropSeat(this.code); this.destroy(); app.go('/'); }
  }
  build(st) {
    const s = this.s, f = { lobby: this.lobby, countdown: this.countdown, question: this.question, slide: this.slide, reveal: this.reveal, board: this.board, podium: this.podium }[s.phase], main = h('div.main');
    const t = s.i != null ? `Frage ${s.i + 1} von ${s.total}${s.round ? ` (${s.round})` : ''}` : s.settings.name; st.append(this.bar(t)); if (s.i != null) st.append(h('div.prog', h('i', { style: { width: `${(s.i + (s.phase === 'question' ? 0 : 1)) / s.total * 100}%` } })));
    st.append(main); f.call(this, main, st);
    if (s.paused) st.append(h('div.veil', { role: 'status' }, h('h1', 'Pause'), h('p', this.isHost ? 'Die Zeit ist angehalten.' : 'Gleich geht es weiter.'), this.isHost ? h('button.btn.big.green', { type: 'button', 'data-next': true, onclick: () => this.cmd({ c: 'resume' }) }, icon('play'), 'Fortsetzen') : null));
    if (!this.isHost && !s.hostOn && !s.paused && s.phase !== 'podium') main.prepend(h('div.explain.center', 'Der Gastgeber ist gerade nicht verbunden. Der Spielstand bleibt erhalten.'));
  }
  hostbar(...b) { const s = this.s; return h('div.hostbar', b, !this.solo && ['question', 'reveal', 'board', 'slide'].includes(s.phase) ? [h('button.btn.quiet', { type: 'button', onclick: () => this.cmd({ c: 'pause' }) }, icon('pause', 20), 'Pause'), h('button.btn.quiet', { type: 'button', onclick: () => this.playersDlg() }, icon('users', 20), 'Spieler'), h('button.btn.quiet', { type: 'button', onclick: async () => { if (await confirmBox('Spiel beenden?', 'Die Siegerehrung erscheint sofort, die restlichen Fragen entfallen.', 'Spiel beenden')) this.cmd({ c: 'finish' }); } }, 'Beenden')] : null); }
  nextBtn(text, m = { c: 'next' }) { return h('button.btn.big.green', { type: 'button', 'data-next': true, onclick: e => { unlock(); e.currentTarget.disabled = true; setTimeout(b => { b.disabled = false; }, 1200, e.currentTarget); this.cmd(m); } }, text); }
  emobar() { return h('div.emobar', { role: 'group', 'aria-label': 'Reaktion senden' }, EMO.map(e => h('button', { type: 'button', 'aria-label': `Reaktion ${e}`, onclick: () => this.send({ t: 'emoji', v: e }) }, e))); }

  // ---------- Lobby ----------
  lobby(main, st) {
    const s = this.s, me = this.me, host = this.isHost, active = s.players.filter(p => !p.spectator), spec = s.players.filter(p => p.spectator), prev = this.seenPl; if (prev != null && host && active.length > prev) fx('join'); this.seenPl = active.length;
    const pl = p => host ? h('button.pl', { type: 'button', class: p.on ? '' : 'off', title: 'Spieler verwalten', onclick: () => this.playerDlg(p) }, avatar(p.avatar), p.name, p.ready ? h('span.ok', { title: 'Bereit' }, icon('check', 20)) : null) : h('div.pl', { class: p.on ? '' : 'off' }, avatar(p.avatar), p.name, p.ready ? h('span.ok', { title: 'Bereit' }, icon('check', 20)) : null);
    if (this.solo) { main.append(h('div.status', h('span.face', '🎯'), h('h1', s.title), h('p', `${s.total} ${s.total === 1 ? 'Frage' : 'Fragen'}`), this.nextBtn('Jetzt spielen', { c: 'start' }))); return; }
    const url = link(s.code), code = h('section.codecard', h('small', 'Öffne ', h('b', location.host), ' und gib den Code ein. Oder scanne den QR-Code.'), h('div.code', { 'aria-label': 'Spielcode ' + s.code.split('').join(' ') }, fmtCode(s.code)), this.qrEl ||= qr(url), h('div.row', h('button.btn.sm', { type: 'button', onclick: () => copyText(s.code, 'Code kopiert') }, 'Code kopieren'), h('button.btn.sm', { type: 'button', onclick: () => copyText(url, 'Link kopiert') }, 'Link kopieren'), h('a.btn.sm.green', { href: 'https://wa.me/?text=' + encodeURIComponent(`Spiel mit bei „${s.settings.name}“ auf QuizArena! Code: ${fmtCode(s.code)}\n${url}`), target: '_blank', rel: 'noopener noreferrer' }, 'Per WhatsApp senden'), navigator.share ? h('button.btn.sm.blue', { type: 'button', onclick: () => navigator.share({ title: 'QuizArena', text: `Spiel mit bei „${s.settings.name}“! Code: ${fmtCode(s.code)}`, url }).catch(() => {}) }, 'Teilen') : null), s.pass ? h('small', 'Beim Beitreten wird das Raumpasswort abgefragt.') : null);
    const mode = app.boot.modes[s.settings.mode].name, info = h('div.meta', h('span', s.title), h('span', nq(s.total)), h('span', mode), h('span', { 'aria-live': 'polite' }, `${active.length} von ${s.settings.maxPlayers} Spielern`), s.locked ? h('span', 'Raum gesperrt') : null);
    const list = s.teams ? h('div.teams', s.teams.map((t, i) => h('section.team', { class: 'c' + i }, h('div.row', h('h3.grow', t.name), host ? h('button.ghost', { type: 'button', 'aria-label': `${t.name} umbenennen`, onclick: async () => { const n = await ask('Team umbenennen', 'Teamname', t.name, 'Umbenennen', { maxlength: 24 }); if (n) this.cmd({ c: 'teamName', team: i, name: n }); } }, icon('pen', 20)) : null), h('div.players', active.filter(p => p.team === i).map(pl))))) : h('div.players', active.map(pl));
    const right = h('section.col.info', { style: { alignContent: 'start' } }, h('h1', s.settings.name), info, s.rounds ? h('ol', { style: { margin: 0 } }, s.rounds.map(r => h('li', r))) : null, active.length ? list : h('div.empty', h('p', 'Noch ist niemand da. Teile den Code, dann erscheinen alle Spieler sofort hier.')), spec.length ? h('div.col', h('h3', 'Zuschauer'), h('div.players', spec.map(pl))) : null);
    if (host) { main.append(h('div.lobby', code, right)); st.append(this.emobar(), this.hostbar(h('button.btn.big.green', { type: 'button', 'data-next': true, disabled: !active.length, onclick: () => { unlock(); this.cmd({ c: 'start' }); } }, icon('play'), 'Spiel starten'), me ? null : h('button.btn.blue', { type: 'button', onclick: () => this.sitInDlg() }, icon('user', 20), 'Selbst mitraten'), h('button.btn.quiet', { type: 'button', onclick: () => this.cmd({ c: 'lock', v: !s.locked }) }, icon(s.locked ? 'open' : 'lock', 20), s.locked ? 'Raum öffnen' : 'Raum sperren'), s.teams ? h('button.btn.quiet', { type: 'button', onclick: () => this.cmd({ c: 'mixTeams' }) }, icon('dice', 20), 'Teams mischen') : null, h('button.btn.quiet', { type: 'button', onclick: () => this.settingsDlg() }, icon('gear', 20), 'Einstellungen'))); }
    else { main.append(h('div.status', { style: { flex: 'none' } }, h('button.avatar', { type: 'button', title: 'Avatar und Hut ändern', 'aria-label': 'Avatar und Hut ändern', style: { fontSize: '4.5rem' }, onclick: () => this.avatarDlg() }, [...avatar(me.avatar).childNodes]), h('h1', me.name), h('p', me.spectator ? 'Du schaust zu. Gleich geht es los.' : me.ready ? 'Du bist bereit. Gleich geht es los.' : 'Du bist dabei. Sag Bescheid, wenn du bereit bist.'), me.spectator ? null : h('button.btn.big', { type: 'button', class: me.ready ? 'quiet' : 'green', onclick: () => this.send({ t: 'ready', v: !me.ready }) }, me.ready ? 'Doch noch nicht' : 'Ich bin bereit')), right); st.append(this.emobar()); }
  }
  avatarDlg() { let v = this.me.avatar; modal('Dein Profil', avatarPicker(v, a => { v = a; }), [['Übernehmen', () => { savePrefs({ avatar: v }); this.send({ t: 'avatar', v }); }, 'green']]); }
  sitInDlg() { let v = prefs.avatar || 'huhn'; const n = h('input', { value: prefs.name, maxlength: 20, autocomplete: 'nickname', placeholder: 'So sehen dich die anderen' }); modal('Selbst mitraten', h('div.col', field('Dein Name', n), avatarPicker(v, a => { v = a; })), [['Mitraten', () => { if (!n.value.trim()) { n.focus(); return false; } savePrefs({ name: n.value.trim(), avatar: v }); this.cmd({ c: 'sitIn', name: n.value, avatar: v }); }, 'green']]); }
  playerDlg(p) {
    const s = this.s, m = modal(p.name, h('div.col', p.id === this.me?.id && s.phase === 'lobby' ? h('button.btn.quiet', { type: 'button', onclick: () => { m.close(); this.avatarDlg(); } }, icon('smile', 20), 'Avatar und Hut ändern') : null, s.teams && !p.spectator && s.phase === 'lobby' ? field('Team', select(s.teams.map(t => [t.i, t.name]), p.team, v => { this.cmd({ c: 'team', pid: p.id, team: +v }); m.close(); })) : null, h('button.btn.quiet', { type: 'button', onclick: async () => { m.close(); const n = await ask('Spieler umbenennen', 'Neuer Name', p.name, 'Umbenennen', { maxlength: 20 }); if (n) this.cmd({ c: 'rename', pid: p.id, name: n }); } }, icon('pen', 20), 'Umbenennen'), p.host ? null : h('button.btn.red', { type: 'button', onclick: () => { this.cmd({ c: 'kick', pid: p.id }); m.close(); } }, icon('trash', 20), 'Aus dem Raum entfernen'), p.host && s.phase === 'lobby' ? h('button.btn.quiet', { type: 'button', onclick: () => { this.cmd({ c: 'sitOut' }); m.close(); } }, icon('eye', 20), 'Doch nicht mitraten') : null));
  }
  playersDlg() { const m = modal('Spieler', h('ul.list', this.s.players.map(p => h('li', avatar(p.avatar), h('span.grow', p.name, p.on ? null : h('small', ' (getrennt)'), p.spectator ? h('small', ' (schaut zu)') : null), h('button.btn.sm.quiet', { type: 'button', onclick: () => { m.close(); this.playerDlg(p); } }, 'Verwalten'))))); }
  settingsDlg() {
    const v = { ...this.s.settings }, f = app.boot.modes[v.mode].force || {}, on = k => x => { v[k] = x; };
    modal('Raumeinstellungen', h('div.col', f.theme ? null : field('Spielwelt', select(app.boot.themes.map(t => [t, T[t].name]), v.theme, on('theme'))), field('Musik', select(MUSIC, v.music, on('music'))), 'time' in f ? null : field('Zeitlimit', select(TIMES, String(v.time), on('time'))), f.scoring ? null : field('Punktesystem', select(SCORING, v.scoring, on('scoring'))), toggle('Automatisch weiterschalten', v.auto, on('auto')), toggle('Fragen auch auf den Spielergeräten zeigen', v.showOnPlayers, on('showOnPlayers')), toggle('Zwischenrangliste zeigen', v.board, on('board')), toggle('Antworten mischen', v.shuffleAnswers, on('shuffleAnswers')), toggle('Zuschauer erlauben', v.spectators, on('spectators'))), [['Übernehmen', () => this.cmd({ c: 'settings', v }), 'green']]);
  }

  // ---------- Ablauf ----------
  countdown(main) { const n = h('b'), box = h('div.bigcount', { 'aria-live': 'assertive' }, h('h1', this.s.title), n, h('p', this.me?.spectator ? 'Du schaust zu.' : 'Mach dich bereit!')); let last; const end = performance.now() + this.s.left, tick = () => { const x = Math.min(3, Math.ceil((end - performance.now()) / 1000)); if (x !== last && x > 0) { last = x; n.textContent = x; n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; if (n.isConnected) fx('tick'); } if (!this.s.paused && this.s.phase === 'countdown' && x > 0) setTimeout(tick, 80); }; tick(); main.append(box); }
  counter() { this.cntEl = h('b', this.s.count); this.cntOf = h('span', `von ${this.s.of}`); return h('div.cnt', this.cntEl, this.cntOf, h('span.sr', 'Antworten')); }
  question(main, st) {
    const s = this.s, q = s.q, me = this.me, big = this.isHost && !this.plays, watch = !this.plays || me.out, late = s.opens > 400;
    if (q.bonus) main.append(h('div.bonus', 'Bonusfrage mit doppelten Punkten')); if (q.text) main.append(h('h1.qtext', q.text));
    const line = h('i'), tb = h('div.timebar', { 'aria-hidden': 'true' }, line), r = P.ring(s.left == null ? null : s.left, q.time * 1000, { onlow: () => { if (prefs.tick && (this.isHost || this.plays && !me.answered)) fx('low'); }, onframe: f => { line.style.transform = `scaleX(${f})`; tb.className = 'timebar' + (f < .25 ? ' low' : f < .5 ? ' half' : ''); } }); if (s.paused) { r.stop?.(); r.tick?.(s.left); } if (s.left != null) main.prepend(tb);
    const unc = q.type === 'uncover' && q.image ? P.uncover(q, s.el || 0, q.time * 1000) : null; if (s.paused) unc?.freeze(s.el || 0);
    const med = P.mediaBox(q, { autoplay: this.isHost && !s.paused && s.opens > 0, unc }); const slot = h('div'), inside = big && !med && !P.CHOICE.includes(q.type), mid = h('div.mid', { class: inside ? 'inside' : med ? '' : 'nomedia' }, r, inside ? slot : med, this.solo ? h('div.cnt', h('b', fmt(me.score)), 'Punkte') : this.counter()); main.append(mid);
    if (!inside) main.append(slot);
    if (!watch && me.answered) set(slot, h('div.status', h('div.verdict', h('div.mark', icon('check', 46)), h('h1', 'Antwort abgegeben'), h('p', s.settings.scoring === 'none' || !q.scored ? 'Danke! Gleich geht es weiter.' : 'Warte auf die Auflösung.')), this.isHost ? null : this.emobar()));
    else { const fill = () => { if (watch) set(slot, q.bare ? h('div.status', h('h2', 'Die Frage steht auf dem Hauptbildschirm.')) : P.hostQuestion(q)); else set(slot, P.answerArea(q, v => this.send({ t: 'answer', i: s.i, g: s.g, v }), { draft: this.me?.draft, work: this.me?.work, save: v => { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: 'draft', i: s.i, g: s.g, v })); }, flip: k => this.send({ t: 'flip', i: s.i, g: s.g, k }) })); };
      if (late && !s.paused) { const c = h('b'); set(slot, h('div.status', s.q.show ? P.preview(q, s.q.show) : h('h2', 'Schau und hör genau hin'), h('p', s.q.show ? 'Noch ' : 'Antworten in ', c, ' Sekunden'))); const end = performance.now() + s.opens, k = () => { if (this.s !== s && this.s.i !== s.i) return; const l = end - performance.now(); if (l <= 0) return fill(); c.textContent = Math.ceil(l / 1000); this.openT = setTimeout(k, 100); }; k(); } else fill(); }
    if (watch && !big && me && !me.spectator && me.out) main.prepend(h('div.explain.center', 'Du bist ausgeschieden und schaust jetzt zu.'));
    if (big && q.type === 'open') main.append(h('div.modlist', P.openList(s.sol?.open, m => this.cmd(m))));
    if (s.settings.mode === 'survival' && this.plays && !me.out) mid.after(h('div.center.hearts', { 'aria-label': `${me.lives} Leben` }, '❤️'.repeat(me.lives)));
    if (this.isHost && !(this.solo && !me.answered && q.time === 0)) st.append(this.hostbar(this.solo ? h('button.btn.quiet', { type: 'button', onclick: () => this.cmd({ c: 'skip' }) }, 'Überspringen') : h('button.btn.green', { type: 'button', 'data-next': true, onclick: () => this.cmd({ c: 'skip' }) }, 'Jetzt auflösen'))); else if (this.solo) st.append(h('div.hostbar', h('button.btn.quiet', { type: 'button', onclick: () => this.cmd({ c: 'skip' }) }, 'Lösung zeigen')));
  }
  slide(main, st) { const q = this.s.q; main.append(h('h1.qtext', q.text || ' ')); const med = P.mediaBox(q, { autoplay: this.isHost }); if (med) main.append(h('div.mid', med)); if (q.body) main.append(h('div.explain', { style: { whiteSpace: 'pre-line', margin: med ? '0 auto' : 'auto' } }, q.body)); if (this.isHost) st.append(this.hostbar(this.nextBtn('Weiter'))); }
  again() { this.key = ''; this.sig = ''; const s = this.s; this.state(s, this.me); this.root.querySelector('.stage').classList.add('still'); }
  reveal(main, st) {
    const s = this.s, q = s.q, sol = s.sol, me = this.me, big = this.isHost && !this.plays, l = me?.last, end = s.i + 1 >= s.total;
    const opts = { mine: me?.mine, me: this.plays ? me : null, big, redraw: () => { const old = this.root.querySelector('.solbox'); if (old) set(old, P.solutionView(q, sol, opts)); } }; if (this.isHost) opts.cmd = m => this.cmd(m);
    if (this.plays && l) {
      const v = l.correct == null ? h('div.verdict', h('h1', l.answered ? 'Danke für deine Antwort' : 'Keine Antwort abgegeben')) : h('div.verdict', { class: l.correct ? 'ok' : l.pts ? 'part' : 'no' }, h('div.mark', icon(l.correct ? 'check' : 'x', 46)), h('h1', !l.answered ? 'Zeit abgelaufen' : l.d != null ? (l.d === 0 && q.type === 'estimate' ? 'Exakt getroffen!' : l.correct ? 'Stark geschätzt!' : l.pts ? 'Nicht ganz' : 'Zu weit weg') : l.correct ? 'Richtig!' : l.pts ? 'Teilweise richtig' : 'Leider falsch'), l.d ? h('span', q.type === 'map' ? `${P.km(l.d)} entfernt` : `${Number(l.d).toLocaleString('de-DE', { maximumFractionDigits: 6 })} daneben`) : null, l.auto ? h('small', { style: { color: '#fff' } }, 'Dein letzter Stand wurde gewertet.') : null, s.settings.scoring !== 'none' ? h('div.pts', '+' + fmt(l.pts)) : null, me.streak > 1 ? h('span', `🔥 ${me.streak} richtige in Folge`) : null, me.out ? h('b', 'Du bist ausgeschieden.') : s.settings.mode === 'survival' ? h('span.hearts', '❤️'.repeat(Math.max(0, me.lives))) : null);
      main.append(h('div.status', { style: { flex: 'none' } }, v, q.scored && s.settings.scoring !== 'none' ? h('div.kv', this.solo ? null : h('div', h('b', `${me.rank ?? '–'}.`), 'Platz'), h('div', h('b', fmt(me.score)), 'Punkte'), h('div', h('b', me.streak), 'Serie')) : null));
    }
    if (q.text) main.append(h('h2.qtext', { style: this.plays ? { fontSize: '1.2rem' } : null }, q.text)); if (big && q.image && !['map', 'jigsaw'].includes(q.type)) main.append(h('div.mid', { style: { flex: 'none' } }, h('div.med', h('img', { src: q.image, alt: '', style: { maxHeight: '22vh' } }))));
    main.append(h('div.solbox', { class: 'x-' + q.type }, P.solutionView(q, sol, opts)), P.explain(sol) || ''); if (this.isHost && q.scored && !this.solo) main.append(h('p.center', { style: { margin: '0 auto' } }, sol.best ? '' : sol.full != null ? '' : `${sol.right} von ${sol.n} Antworten ${sol.right === 1 ? 'war' : 'waren'} richtig.`));
    if (this.isHost) st.append(this.hostbar(this.nextBtn(end ? (s.settings.mode === 'survey' || s.settings.scoring === 'none' ? 'Zum Abschluss' : this.solo ? 'Zum Ergebnis' : 'Zur Siegerehrung') : 'Weiter')));
  }
  board(main, st) {
    const s = this.s, me = this.me; main.append(h('h1.center.sign', { style: { fontSize: 'clamp(1.5rem,4vw,2.8rem)' } }, s.roundEnd ? `${s.round} ist beendet` : 'Zwischenstand'));
    if (s.teams) main.append(P.boardList(s.teams.map(t => ({ ...t, id: 't' + t.i })), 't' + me?.team)); main.append(P.boardList(s.top, me?.id, s));
    if (this.plays && !s.top.some(r => r.id === me.id)) main.append(h('div.explain.center', `Du bist auf Platz ${me.rank} mit ${fmt(me.score)} Punkten.`)); if (me?.out && s.roundEnd) main.append(h('div.explain.center', 'Du bist in dieser Runde ausgeschieden und schaust ab jetzt zu.'));
    if (this.isHost) st.append(this.hostbar(this.nextBtn(s.roundEnd ? 'Nächste Runde' : 'Nächste Frage')));
  }
  podium(main, st) {
    const s = this.s, me = this.me, r = s.ranking, king = s.settings.mode === 'king', xm = s.settings.theme === 'weihnachten';
    if (this.solo) { const best = r[0]; main.append(h('div.status', h('span.face', best.score && me.correct / Math.max(1, s.scored) >= .8 ? '🏆' : '🎉'), h('h1', 'Geschafft!'), h('div.kv', h('div', h('b', fmt(me.score)), 'Punkte'), h('div', h('b', `${me.correct} von ${s.scored}`), 'richtig')), h('p', this.bestEl = h('span')), P.awardChips(me.awards))); if (!s.test && this.quizId) { const k = 'qa_best', b = read(k, {}), old = b[this.quizId]; if (old == null || me.score > old) { b[this.quizId] = me.score; write(k, b); this.bestEl.textContent = old == null ? 'Das ist deine erste Bestleistung für dieses Quiz.' : `Neue persönliche Bestleistung! Bisher waren es ${fmt(old)} Punkte.`; } else this.bestEl.textContent = `Deine Bestleistung: ${fmt(old)} Punkte.`; } }
    else if (!s.compete) { main.append(h('div.status', { style: { flex: 'none' } }, h('span.face', '🙌'), h('h1', 'Danke fürs Mitmachen!')), h('div.col', { style: { width: 'min(900px,100%)', margin: '0 auto' } }, (s.summary || []).map(summaryRow))); }
    else {
      const rows = s.teams ? s.teams.map(t => ({ ...t, id: 't' + t.i })) : r, w = rows[0], order = [rows[1], rows[0], rows[2]];
      main.append(h('h1.center.sign', { style: { fontSize: 'clamp(1.7rem,5vw,3.2rem)' } }, king && w ? `${w.name} ${avParts(w.avatar)[0] === 'koenigin' && w.avatar ? 'ist Quizkönigin' : w.avatar && avParts(w.avatar)[0] === 'koenig' ? 'ist Quizkönig' : 'trägt die Quizkrone'}!` : 'Siegerehrung')); if (xm) main.append(h('div.lights', { 'aria-hidden': 'true' }, Array.from({ length: 14 }, (_, i) => h('i', { class: 'k' + i % 5 }))));
      main.append(h('div.podium', order.map((p, i) => { const pos = [2, 1, 3][i]; return p ? h('div.pod', { class: `p${pos} ${king && pos === 1 ? 'throne' : ''}` }, king && pos === 1 ? h('span.crown', '👑') : h('span.medal', ['🥈', '🥇', '🥉'][i]), p.avatar ? avatar(p.avatar) : null, h('strong', p.name), h('span', `${fmt(p.score)} Punkte`), h('i', { class: '' }, p.rank)) : h('div.pod'); })));
      if (xm) main.append(h('div.gifts', { 'aria-hidden': 'true' }, '🎁 🎄 🎁 ⭐ 🎁 🎄 🎁'));
      if (me && !me.spectator) main.append(h('div.status', { style: { flex: 'none', padding: 0 } }, h('h2', `Du bist auf Platz ${me.rank} mit ${fmt(me.score)} Punkten.`), P.awardChips(me.awards)));
      main.append(h('section.final', h('h2.center', s.teams ? 'Alle Spieler' : 'Rangliste'), P.boardList(r, me?.id)), h('small.center', 'Bei Punktgleichheit zählen erst die richtigen Antworten, dann die kürzere Antwortzeit.'));
    }
    if (this.isHost) st.append(this.hostbar(this.solo ? h('button.btn.big.green', { type: 'button', 'data-next': true, onclick: () => this.cmd({ c: 'again' }) }, 'Noch einmal') : [h('button.btn.big.green', { type: 'button', onclick: () => this.newRound() }, 'Neue Runde mit allen'), h('button.btn.quiet', { type: 'button', onclick: act(async () => { const g = (await get('/api/games')).items.find(x => x.at > Date.now() - 36e5 && x.title === s.title); if (!g) return toast('Das Ergebnis wird noch gespeichert. Versuche es gleich noch einmal.'); location.href = `/api/games/${g.id}/csv`; }) }, 'Ergebnisse als CSV')], h('button.btn.quiet', { type: 'button', onclick: () => this.leave() }, this.solo ? (s.test ? 'Zurück' : 'Zur Startseite') : 'Raum schließen'))); else st.append(this.emobar(), h('p.center', { style: { margin: '0 auto' } }, 'Bleib im Raum, wenn ihr noch eine Runde spielt.'));
  }
  async newRound() {
    const s = this.s, tok = store.host()[this.code]?.token || this.hello.token; let quiz = ''; const [a, b] = await Promise.all([get('/api/quizzes?scope=mine'), get('/api/quizzes')]).catch(e => { oops(e); return [{ items: [] }, { items: [] }]; }), o = [['', `Noch einmal: ${s.title}`], ...a.items.map(q => [q.id, q.title]), ...b.items.map(q => [q.id, q.title])], cat = { v: '' };
    modal('Neue Runde', h('div.col', h('p', 'Alle Spieler bleiben im Raum. Die Punkte beginnen wieder bei null.'), s.settings.mode === 'tournament' ? null : [field('Quiz', select(o, '', v => { quiz = v; })), field('Oder zufällige Fragen', select([['', 'Keine Zufallsfragen'], ['*', 'Aus allen Kategorien'], ...app.boot.categories.filter(c => c.n).map(c => [c.id, c.name])], '', v => { cat.v = v; }))]), [['Zur Lobby', async () => { if (cat.v || quiz) await post(`/api/rooms/${this.code}/reload`, { token: tok, mode: s.settings.mode, ...(cat.v ? { random: { categories: cat.v === '*' ? [] : [cat.v], count: Math.min(30, s.total) } } : { quizId: quiz }) }); else this.cmd({ c: 'again' }); }, 'green']]);
  }
}
export const summaryRow = q => h('section.panel', h('h3', q.text || 'Folie'), q.counts ? h('div.col.mt', { style: { gap: '7px' } }, q.options.map((o, i) => { const sum = q.counts.reduce((a, b) => a + b, 0) || 1; return h('div', { class: 'k' + i % 12 }, h('div.row', h('span.grow', o), h('b', `${q.counts[i]} (${Math.round(q.counts[i] / sum * 100)} %)`)), h('div.prog', { style: { height: '10px' } }, h('i', { style: { width: `${q.counts[i] / sum * 100}%`, background: 'var(--c)' } }))); })) : q.avg != null ? h('p', `Durchschnitt: ${q.avg.toLocaleString('de-DE', { maximumFractionDigits: 1 })}${q.max && q.type === 'scale' ? ` von ${q.max}` : ''}`) : h('p', `${q.n} ${q.n === 1 ? 'Antwort' : 'Antworten'}`));
export const MUSIC = [['auto', 'Passend zum Design'], ['lobby', 'Fröhlich'], ['spannung', 'Spannend'], ['weihnachten', 'Weihnachtlich'], ['koenig', 'Königlich'], ['aus', 'Keine Musik']];
export const TIMES = [['quiz', 'Wie im Quiz eingestellt'], ...[5, 10, 15, 20, 30, 45, 60, 90, 120, 180].map(s => [String(s), `${s} Sekunden`]), ['0', 'Kein Zeitlimit']];
export const SCORING = [['speed', 'Richtigkeit und Geschwindigkeit'], ['accuracy', 'Nur Richtigkeit'], ['double', 'Doppelte Punkte'], ['custom', 'Eigene Punktzahl'], ['none', 'Keine Punkte']];
// Profil: Kopf und Hut auswählen, mit Vorschau. on(wert) bekommt „huhn“ oder „huhn+krone“.
export function avatarPicker(cur, on) {
  let [a, hat] = avParts(cur), tab = 'a'; const face = h('div.preview'), tabs = h('div.tabs'), grid = h('div.avatars', { role: 'radiogroup' });
  const cell = (on2, label, inner, pick) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(on2), 'aria-label': label, title: label, onclick: e => { pick(); grid.querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b === e.currentTarget))); show(); on(hat ? `${a}+${hat}` : a); } }, inner);
  const show = () => set(face, avatar(hat ? `${a}+${hat}` : a), h('span', AV[a][1], hat ? h('small', `mit ${HAT[hat][0]}`) : null));
  const draw = () => {
    set(tabs, [['a', 'Kopf'], ['h', 'Hut']].map(([k, t]) => h('button.chip', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { tab = k; draw(); } }, t))); grid.setAttribute('aria-label', tab === 'a' ? 'Avatar' : 'Hut');
    set(grid, tab === 'a' ? app.boot.avatars.filter(x => AV[x]).map(x => cell(x === a, AV[x][1], AV[x][0], () => { a = x; })) : [cell(!hat, 'Ohne Hut', icon('x', 26), () => { hat = ''; }), ...app.boot.hats.filter(x => HAT[x]).map(x => cell(x === hat, HAT[x][0], hatSvg(x), () => { hat = x; }))]);
  }; draw(); show(); return h('div.profil', face, tabs, grid);
}
