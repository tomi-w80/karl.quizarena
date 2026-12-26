// Serverseitige Spiellogik eines Raums. Clients senden nur Absichten; Zeit, Richtigkeit und Punkte bestimmt allein diese Klasse.
import { TYPES, PUZZLES, isScored, isPuzzle, parseAnswer, grade, points, shuffle, normText, problem, deviation } from './questions.js';
import { round } from './base.js';
import { clean, isBlocked } from './moderation.js';
import { AVATARS, cleanAvatar, sanitizeSettings } from './settings.js';
import { areaFor } from './area-hit.js';
import { OWN_MAX, ownKind, ownEntry, ownQuestions } from './own.js';

const TEAM_NAMES = ['Team Rot', 'Team Blau', 'Team Gold', 'Team Grün', 'Team Violett', 'Team Türkis', 'Team Orange', 'Team Rosa'];
const EMOJIS = ['👏', '😂', '😮', '❤️', '🎉', '🔥', '😭', '🎄'];
const GRACE = 400; // ms Netzwerk-Kulanz nach Zeitablauf; die gewertete Zeit wird auf das Limit gekappt
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
export const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };

export function newRoomData({ code, hostUser = null, settings, passHash = '', game, test = false, now }) {
  return { v: 1, code, hostToken: hex(24), hostUser, settings, passHash, test, created: now, active: now, phase: 'lobby', qi: -1, deadline: null, openAt: null, endsAt: null, paused: null, locked: false, players: {}, teams: [], answers: {}, drafts: {}, work: {}, deal: null, perm: null, hist: [], gameNo: 0, started: null, result: null, hiddenWords: [], shownOpen: [], feats: {}, own: [], ...game };
}

export class Room {
  constructor(data, hooks) {
    this.d = data; data.drafts ||= {}; data.work ||= {}; data.own ||= []; this.h = hooks; this.conns = new Set(); this.timer = null; this.flushT = null; this.saveT = null; this.countDirty = false; this.closed = false;
    if (data.settings.mode === 'team') this.ensureTeams();
    this.arm();
  }
  get s() { return this.d.settings; }
  get q() { return this.d.questions[this.d.qi]; }
  get list() { return Object.values(this.d.players); }
  get players() { return this.list.filter(p => !p.spectator); }
  get alive() { return this.players.filter(p => p.out == null); }
  online(p) { for (const c of this.conns) if (c.pid === p.id) return true; return false; }
  now() { return this.h.now(); }

  // ---------- Verbindungen ----------
  send(c, m) { try { c.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { /* Verbindung schon zu */ } }
  err(c, code, text) { this.send(c, { t: 'error', code, text }); }
  attachHost(c, token) {
    if (!same(token || '', this.d.hostToken)) return false;
    for (const o of this.conns) if (o.role === 'host' && o !== c) { this.send(o, { t: 'replaced' }); this.conns.delete(o); o.close(4001, 'ersetzt'); }
    c.role = 'host'; c.room = this;
    c.pid = this.list.find(p => p.isHost)?.id || null;
    this.conns.add(c); this.touch(); this.send(c, { t: 'joined', role: 'host', code: this.d.code }); this.changed(); return true;
  }
  // Fernseher: reine Anzeige. Er sieht, was alle sehen dürfen, und kann nichts steuern.
  attachScreen(c) {
    for (const o of this.screens()) if (o !== c) { this.send(o, { t: 'closed', text: 'Das Spiel läuft jetzt auf einem anderen Fernseher.' }); this.conns.delete(o); o.close(4001, 'ersetzt'); }
    this.d.screen ||= hex(24); c.role = 'screen'; c.room = this; c.pid = null; this.conns.add(c); this.touch();
    this.send(c, { t: 'joined', role: 'screen', code: this.d.code, token: this.d.screen }); this.changed();
  }
  screens() { return [...this.conns].filter(c => c.role === 'screen'); }
  // Rückgabe: Fehlercode oder null
  join(c, { name, avatar, spectator, isHost, userId }) {
    const d = this.d;
    if (d.locked && !isHost) return ['locked', 'Der Raum ist gesperrt. Bitte den Gastgeber, ihn zu öffnen.'];
    const ended = d.phase === 'podium';
    if (spectator && !this.s.spectators) return ['nospec', 'In diesem Raum sind keine Zuschauer erlaubt.'];
    if (!spectator && this.players.length >= this.s.maxPlayers) return ['full', 'Der Raum ist voll.' + (this.s.spectators ? ' Du kannst noch als Zuschauer beitreten.' : '')];
    if (spectator && this.list.length - this.players.length >= 100) return ['full', 'Es sind keine Zuschauerplätze mehr frei.'];
    if (!spectator && !['lobby', 'podium'].includes(d.phase) && ['survival', 'duel', 'tournament'].includes(this.s.mode)) return ['running', 'Dieses Spiel läuft bereits.' + (this.s.spectators ? ' Du kannst als Zuschauer beitreten.' : '')];
    name = clean(name, 20).replace(/\n/g, ' ');
    if (!name) return ['name', 'Bitte gib einen Namen ein.'];
    if (isBlocked(name)) return ['name', 'Dieser Name ist nicht erlaubt. Bitte wähle einen anderen.'];
    const id = hex(6), p = { id, token: hex(24), userId: userId || null, name: this.uniqueName(name), avatar: cleanAvatar(avatar) || AVATARS[Math.floor(Math.random() * AVATARS.length)], spectator: !!spectator, isHost: !!isHost, ready: !!isHost, joined: this.now(), team: null, ...this.fresh() };
    d.players[id] = p;
    if (this.s.mode === 'team' && !spectator) p.team = this.smallestTeam();
    if (ended) p.late = true;
    this.attachPlayer(c, p, isHost);
    return null;
  }
  fresh() { return { score: 0, correct: 0, wrong: 0, time: 0, streak: 0, best: 0, lives: 3, out: null, rank: null, prevRank: null, log: [], awards: [], last: null }; }
  uniqueName(name, exceptId) {
    const used = new Set(this.list.filter(p => p.id !== exceptId).map(p => p.name.toLowerCase()));
    if (!used.has(name.toLowerCase())) return name;
    for (let i = 2; ; i++) { const n = `${name.slice(0, 16)} (${i})`; if (!used.has(n.toLowerCase())) return n; }
  }
  resume(c, token) {
    const p = this.list.find(p => same(token || '', p.token));
    if (!p) return false;
    this.attachPlayer(c, p, false); return true;
  }
  attachPlayer(c, p, asHost) {
    for (const o of this.conns) if (o !== c && o.pid === p.id && o.role !== 'host') { this.send(o, { t: 'replaced' }); this.conns.delete(o); o.close(4001, 'ersetzt'); }
    c.pid = p.id; c.room = this; if (!asHost) c.role = 'player';
    this.conns.add(c); this.touch();
    this.send(c, { t: 'joined', role: c.role, code: this.d.code, pid: p.id, token: p.token, name: p.name });
    this.changed();
  }
  detach(c) {
    if (!this.conns.delete(c)) return;
    this.changed(false);
    if (this.d.phase === 'question' && !this.d.paused && this.conns.size) this.checkAll();
  }
  touch() { this.d.active = this.now(); }

  // ---------- Nachrichten ----------
  onMessage(c, m) {
    this.touch();
    const p = c.pid && this.d.players[c.pid];
    switch (m.t) {
      case 'answer': return p && this.answer(c, p, m);
      case 'draft': return p && this.draft(p, m);
      case 'flip': return p && this.flip(c, p, m);
      case 'ready': if (p) { p.ready = !!m.v; this.changed(); } return;
      case 'avatar': if (p && this.d.phase === 'lobby' && cleanAvatar(m.v)) { p.avatar = m.v; this.changed(); } return;
      case 'own': return p && this.ownAdd(c, p, m);
      case 'ownDel': if (p && this.d.phase === 'lobby') { this.d.own = this.d.own.filter(e => e.pid !== p.id || e.id !== m.id); this.changed(); } return;
      case 'emoji': {
        const n = this.now();
        if (!p && c.role !== 'host' || !EMOJIS.includes(m.v) || n - (c.lastEmoji || 0) < 700) return;
        c.lastEmoji = n; return this.all({ t: 'emoji', v: m.v, name: p?.name || '' });
      }
      case 'leave': if (c.role === 'screen') return c.close(4000, 'verlassen'); if (p && c.role !== 'host') { this.conns.delete(c); if (['lobby', 'podium'].includes(this.d.phase) || p.spectator) { delete this.d.players[p.id]; this.ownDrop(p.id); } c.close(4000, 'verlassen'); this.changed(); this.d.phase === 'question' && this.checkAll(); } return;
      case 'host': return c.role === 'host' ? this.hostCmd(c, m) : this.err(c, 'forbidden', 'Nur der Gastgeber darf das.');
    }
  }
  // ---------- Eigene Geräusche und Fotos ----------
  ownAdd(c, p, m) {
    const d = this.d, kind = ownKind(this.s.mode); if (!kind || d.phase !== 'lobby' || p.spectator) return;
    if (d.own.filter(e => e.pid === p.id).length >= OWN_MAX) return this.err(c, 'own', `Mehr als ${OWN_MAX} sind pro Person nicht möglich.`);
    const e = ownEntry(kind, p.id, hex(5), m); if (typeof e === 'string') return this.err(c, 'own', e);
    d.own.push(e); p.ready = true; this.changed();
  }
  ownDrop(pid) { if (this.d.phase === 'lobby') this.d.own = this.d.own.filter(e => e.pid !== pid); }
  mine(p) { return !!this.q?.by && this.q.by === p.id; }
  // Wer bei dieser Frage antworten darf: alle Aktiven außer der Person, von der die Aufgabe stammt
  get guessers() { return this.alive.filter(p => !this.mine(p)); }
  // Darf dieser Spieler jetzt etwas eingeben? Sonst Fehlercode und Text.
  refuse(p, m) {
    const d = this.d, now = this.now();
    if (d.phase !== 'question' || m.i !== d.qi || m.g !== d.gameNo) return ['late', 'Die Zeit für diese Frage ist abgelaufen.'];
    if (d.paused) return ['paused', 'Das Spiel ist pausiert.'];
    if (p.spectator || p.out != null) return ['spectator', 'Du schaust gerade nur zu.'];
    if (this.mine(p)) return ['own', 'Das ist deine eigene Aufgabe. Diesmal raten die anderen.'];
    if (d.answers[p.id]) return ['dup', 'Du hast diese Frage schon beantwortet.'];
    if (now < d.openAt - 150) return ['early', 'Die Antworten sind noch nicht freigegeben.'];
    if (d.endsAt && now > d.endsAt + GRACE) return ['late', 'Die Zeit für diese Frage ist abgelaufen.'];
    return null;
  }
  // Übersetzt die Eingabe eines Geräts (gemischte Reihenfolge) in die Originalfrage. null = ungültig
  read(v) {
    const d = this.d;
    if (d.perm) { const map = i => Number.isInteger(i) && i >= 0 && i < d.perm.length ? d.perm[i] : -1; v = Array.isArray(v) ? v.map(map) : map(v); }
    return parseAnswer(this.q, v, d.deal?.key);
  }
  answer(c, p, m) {
    const d = this.d, no = this.refuse(p, m); if (no) return this.err(c, ...no);
    const v = this.q.type === 'memory' ? this.memo(p) : this.read(m.v);
    if (v === null) return this.err(c, 'invalid', 'Diese Antwort ist ungültig.');
    this.accept(c, p, v);
  }
  accept(c, p, v) {
    const d = this.d; d.answers[p.id] = { v, ms: Math.max(0, Math.min(this.now() - d.openAt, d.endsAt ? d.endsAt - d.openAt : Infinity)) };
    delete d.drafts[p.id]; this.sendState(c); this.count(); this.saveSoon(); this.checkAll();
  }
  // Zwischenstand eines Puzzles: übersteht einen Verbindungsabbruch und zählt, wenn die Zeit abläuft
  draft(p, m) {
    if (this.refuse(p, m) || !isPuzzle(this.q) && !['order', 'multi'].includes(this.q.type) || this.q.type === 'memory' || JSON.stringify(m.v ?? null).length > 2500) return;
    if (this.read(m.v) === null) delete this.d.drafts[p.id]; else this.d.drafts[p.id] = m.v;
    this.saveSoon();
  }
  memo(p) { const w = this.d.work[p.id]; return { found: (w?.found.length || 0) / 2, tries: w?.tries || 0 }; }
  card(k) { const { p, s } = this.d.deal.key[k]; return this.q.pairs[p][s]; }
  // Memory: Karteninhalte verlassen den Server erst beim Aufdecken
  flip(c, p, m) {
    if (this.q?.type !== 'memory') return; const no = this.refuse(p, m); if (no) return this.err(c, ...no);
    const d = this.d, key = d.deal.key, k = m.k, w = d.work[p.id] ||= { open: null, found: [], tries: 0 };
    if (!Number.isInteger(k) || k < 0 || k >= key.length || w.found.includes(k) || w.open === k) return;
    const o = { t: 'card', i: d.qi, k, c: this.card(k) };
    if (w.open === null) w.open = k; else { w.tries++; o.with = w.open; o.match = key[k].p === key[w.open].p; if (o.match) w.found.push(w.open, k); w.open = null; }
    o.tries = w.tries; o.found = w.found.length / 2; this.send(c, o); this.saveSoon();
    if (w.found.length === key.length) this.accept(c, p, this.memo(p));
  }
  count() { if (!this.countT) this.countT = setTimeout(() => { this.countT = null; if (this.d.phase === 'question') { this.all({ t: 'count', i: this.d.qi, n: Object.keys(this.d.answers).length, of: this.expected() }); if (this.q.type === 'open' || this.q.type === 'wordcloud') this.hosts(); } }, 60); }
  expected() { return this.guessers.filter(p => this.online(p) || this.d.answers[p.id]).length; }
  checkAll() {
    if (this.d.phase !== 'question' || this.d.paused) return;
    const a = this.guessers.filter(p => this.online(p));
    if (a.length && a.every(p => this.d.answers[p.id])) this.endQuestion();
  }

  // ---------- Gastgeber ----------
  hostCmd(c, m) {
    const d = this.d, p = m.pid && d.players[m.pid];
    switch (m.c) {
      case 'start': return this.start(c);
      case 'next': return this.next();
      case 'skip': return d.phase === 'question' && !d.paused ? this.endQuestion() : null;
      case 'pause': if (!d.paused && ['question', 'reveal', 'board', 'slide', 'countdown'].includes(d.phase)) { d.paused = this.now(); this.arm(); this.changed(); } return;
      case 'resume': if (d.paused) { const x = this.now() - d.paused; for (const k of ['deadline', 'openAt', 'endsAt']) if (d[k]) d[k] += x; d.paused = null; this.arm(); this.changed(); } return;
      case 'finish': return ['lobby', 'podium'].includes(d.phase) ? null : this.finish();
      case 'lock': d.locked = !!m.v; return this.changed();
      case 'tv': { const e = this.h.tv?.(this, String(m.id || '')); return e && this.err(c, 'tv', e); }
      case 'tvOff': for (const o of this.screens()) { this.send(o, { t: 'closed', text: 'Der Fernseher ist wieder frei.' }); this.conns.delete(o); o.close(4001, 'getrennt'); } d.screen = null; this.tvId = null; return this.changed();
      case 'kick':
        if (!p || p.isHost) return;
        for (const o of [...this.conns]) if (o.pid === p.id) { this.send(o, { t: 'kicked' }); this.conns.delete(o); o.close(4002, 'entfernt'); }
        delete d.players[p.id]; delete d.answers[p.id]; this.ownDrop(p.id); this.changed(); return this.checkAll();
      case 'rename': { const n = clean(m.name, 20).replace(/\n/g, ' '); if (p && n) { p.name = this.uniqueName(n, p.id); this.changed(); } return; }
      case 'team': if (p && d.phase === 'lobby' && d.teams[m.team]) { p.team = m.team; this.changed(); } return;
      case 'teamName': { const n = clean(m.name, 24); if (d.teams[m.team] && n) { d.teams[m.team].name = n; this.changed(); } return; }
      case 'mixTeams': if (d.phase === 'lobby') { shuffle(this.players).forEach((x, i) => { x.team = i % d.teams.length; }); this.changed(); } return;
      case 'hideWord': { const w = String(m.w || ''), i = d.hiddenWords.indexOf(w); if (w) i < 0 ? d.hiddenWords.push(w) : d.hiddenWords.splice(i, 1); return this.changed(); }
      case 'showOpen': { const i = d.shownOpen.indexOf(m.pid); if (d.answers[m.pid]) i < 0 ? d.shownOpen.push(m.pid) : d.shownOpen.splice(i, 1); return this.changed(); }
      case 'sitIn': { // Gastgeber rät in der Lobby doch noch mit
        if (d.phase !== 'lobby' || this.s.mode === 'solo' || this.list.some(x => x.isHost)) return;
        const e = this.join(c, { name: m.name, avatar: m.avatar, spectator: false, isHost: true, userId: c.userId });
        if (e) return this.err(c, ...e);
        this.s.hostPlays = true; return this.changed();
      }
      case 'sitOut': {
        const own = this.list.find(x => x.isHost); if (d.phase !== 'lobby' || this.s.mode === 'solo' || !own) return;
        delete d.players[own.id]; this.ownDrop(own.id); c.pid = null; this.s.hostPlays = false; return this.changed();
      }
      case 'dropOwn': if (p && d.phase === 'lobby') { this.ownDrop(p.id); this.changed(); } return;
      case 'again': if (d.phase === 'podium') { this.reset(); this.changed(); } return;
      case 'settings': // nur in der Lobby und nur unkritische Felder
        if (d.phase !== 'lobby') return;
        { const keep = {}; for (const k of ['theme', 'music', 'auto', 'showOnPlayers', 'spectators', 'board', 'shuffleAnswers', 'scoring', 'customPoints', 'time', 'maxPlayers']) if (m.v && k in m.v) keep[k] = m.v[k];
          d.settings = sanitizeSettings({ ...this.s, ...keep }, this.h.themes?.()); return this.changed(); }
      case 'close': return this.close('Der Gastgeber hat den Raum geschlossen.');
    }
  }
  // Neue Fragen für die nächste Runde mit denselben Spielern
  load(game) { Object.assign(this.d, game); this.reset(); this.changed(); }
  reset() {
    const d = this.d;
    Object.assign(d, { phase: 'lobby', qi: -1, deadline: null, openAt: null, endsAt: null, paused: null, answers: {}, drafts: {}, work: {}, deal: null, perm: null, hist: [], result: null, started: null, hiddenWords: [], shownOpen: [], feats: {}, own: [] });
    if (ownKind(this.s.mode)) { d.questions = []; d.rounds = []; }
    for (const p of this.list) { Object.assign(p, this.fresh(), { ready: p.isHost, late: false }); if (!p.isHost && !this.online(p)) delete d.players[p.id]; }
    if (this.s.mode === 'team') { this.ensureTeams(); for (const p of this.players) if (p.team == null) p.team = this.smallestTeam(); }
    this.arm();
  }
  ensureTeams() { const n = this.s.teamCount; while (this.d.teams.length < n) this.d.teams.push({ name: TEAM_NAMES[this.d.teams.length] }); this.d.teams.length = n; }
  smallestTeam() { const n = this.d.teams.map((_, i) => this.players.filter(p => p.team === i).length); return n.indexOf(Math.min(...n)); }

  // ---------- Ablauf ----------
  start(c) {
    const d = this.d;
    if (d.phase !== 'lobby') return;
    if (!this.players.length) return this.err(c, 'empty', 'Es ist noch kein Spieler im Raum.');
    if (this.s.mode === 'duel' && this.players.length !== 2) return this.err(c, 'duel', 'Für ein Duell braucht es genau zwei Spieler.');
    const kind = ownKind(this.s.mode);
    if (kind) {
      if (this.players.length < 2) return this.err(c, 'own', 'Zum Raten braucht ihr mindestens zwei Spieler.');
      if (!d.own.length) return this.err(c, 'own', kind === 'audio' ? 'Es hat noch niemand ein Geräusch aufgenommen.' : 'Es hat noch niemand ein Foto hinzugefügt.');
      d.questions = ownQuestions(kind, d.own); d.rounds = [{ title: d.title, end: d.questions.length - 1 }];
    }
    if (!d.questions.length) return this.err(c, 'noq', 'Dieses Quiz enthält keine spielbaren Fragen.');
    d.gameNo++; d.started = this.now(); d.startCount = this.players.length;
    for (const p of this.list) Object.assign(p, this.fresh());
    if (this.s.shuffleQuestions && d.rounds.length <= 1) d.questions = shuffle(d.questions);
    this.phase('countdown', 3600);
  }
  phase(name, ms) { const d = this.d; d.phase = name; d.deadline = ms ? this.now() + ms : null; if (name !== 'question') { d.openAt = null; d.endsAt = null; } this.arm(); this.changed(); }
  arm() {
    clearTimeout(this.timer); this.timer = null;
    const d = this.d; if (d.paused || this.closed) return;
    const at = d.phase === 'question' ? (d.endsAt ? d.endsAt + GRACE : null) : d.deadline;
    if (at) this.timer = setTimeout(() => this.tick(), Math.max(0, at - this.now()));
  }
  tick() { if (this.closed || this.d.paused) return; this.d.phase === 'question' ? this.endQuestion() : this.next(true); }
  limit(q) {
    const s = this.s; let t = s.time === 'quiz' ? q.time : s.time;
    if (s.mode === 'learn') return 0;
    if (s.mode === 'blitz') t = Math.min(t || 99, isPuzzle(q) ? 25 : ['text', 'order', 'map', 'multi', 'open', 'wordcloud'].includes(q.type) ? 12 : 7);
    return t;
  }
  begin(i) {
    const d = this.d, q = d.questions[i], now = this.now();
    d.qi = i; d.answers = {}; d.drafts = {}; d.work = {}; d.deal = null; d.hiddenWords = []; d.shownOpen = []; d.deadline = null; d.perm = null;
    if (q.type === 'slide') return this.phase('slide', this.s.auto ? 12000 : 0);
    if (q.options) {
      const idx = q.options.map((_, k) => k);
      if (q.type === 'order') { do d.perm = shuffle(idx); while (d.perm.every((x, k) => x === k)); }
      else d.perm = this.s.shuffleAnswers && q.type !== 'truefalse' ? shuffle(idx) : idx;
    }
    if (isPuzzle(q)) d.deal = PUZZLES[q.type].deal(q);
    const t = this.limit(q), before = isPuzzle(q) && PUZZLES[q.type].before?.(q)?.secs || 0;
    d.openAt = now + Math.max(q.delay || 0, before) * 1000 + 300; d.endsAt = t ? d.openAt + t * 1000 : null;
    d.phase = 'question'; this.arm(); this.changed();
  }
  next(auto) {
    const d = this.d; if (d.paused) return;
    if (d.phase === 'countdown') return auto ? this.begin(0) : null;
    if (d.phase === 'question') return; // erst auflösen (skip)
    if (d.phase === 'reveal' && this.showBoard()) return this.phase('board', this.s.auto ? 6000 : 0);
    if (['reveal', 'board', 'slide'].includes(d.phase)) {
      if (this.over() || d.qi + 1 >= d.questions.length) return this.finish();
      return this.begin(d.qi + 1);
    }
  }
  roundEnd() { const r = this.d.rounds; return r.length > 1 && r.some(x => x.end === this.d.qi); }
  // Länge der Rennstrecke: alle Punkte, die in diesem Spiel höchstens möglich sind
  track() { return this.d.questions.reduce((a, q) => a + points(q, 1, 0, 0, this.s), 0) || 1; }
  raceRow(p) {
    const last = this.d.qi + 1 >= this.d.questions.length, L = this.track(), top = Math.max(0, ...this.players.map(x => x.score)), was = p.score - (p.last?.qi === this.d.qi ? p.last.pts : 0), pos = x => round(Math.max(0, x) / L * .9, 4);
    return { id: p.id, name: p.name, avatar: p.avatar, score: p.score, rank: p.rank, n: p.joined, from: pos(was), to: last ? (top ? round(p.score / top, 4) : 0) : pos(p.score) };
  }
  showBoard() {
    if (this.s.mode === 'race' && isScored(this.q)) return true; // auch nach der letzten Frage: der Zieleinlauf
    if (this.over() || this.s.mode === 'survey' || this.s.scoring === 'none') return false;
    if (this.d.qi + 1 >= this.d.questions.length) return false; // direkt zur Siegerehrung
    return this.roundEnd() || this.s.board && isScored(this.q) && this.players.length > 1;
  }
  over() { return this.s.mode === 'survival' && (this.d.startCount > 1 ? this.alive.length <= 1 : !this.alive.length); }
  endQuestion() {
    const d = this.d, q = this.q; if (d.phase !== 'question') return;
    const scored = isScored(q), lim = d.endsAt ? d.endsAt - d.openAt : 0;
    const act = this.guessers, res = { counts: q.options && q.type !== 'order' ? q.options.map(() => 0) : null, correct: 0, wrong: 0, none: 0, ms: 0, n: 0, answers: [] };
    for (const p of act) if (!d.answers[p.id]) { // nicht abgeschickte Zwischenstände zählen mit der vollen Zeit
      const w = this.memo(p), v = q.type === 'memory' ? (w.tries ? w : null) : p.id in d.drafts ? this.read(d.drafts[p.id]) : null;
      if (v !== null) d.answers[p.id] = { v, ms: lim || this.now() - d.openAt, auto: true };
    }
    let fastest = null;
    for (const p of act) {
      const a = d.answers[p.id]; let r = { correct: scored ? false : null, share: 0 }, pts = 0;
      if (a) {
        r = grade(q, a.v); pts = points(q, r.share, a.ms, lim, this.s);
        res.n++; res.ms += a.ms;
        if (res.counts) for (const i of [].concat(a.v)) res.counts[i]++;
        if (r.correct && (!fastest || a.ms < fastest.ms)) fastest = { p, ms: a.ms };
      }
      if (scored) {
        if (r.correct) { res.correct++; p.correct++; p.streak++; p.best = Math.max(p.best, p.streak); } else { a ? res.wrong++ : res.none++; p.wrong++; p.streak = 0; }
        p.score = round(p.score + pts); p.time += a ? a.ms : lim || 0;
        if (this.s.mode === 'survival' && !r.correct && --p.lives <= 0) p.out = d.qi;
        if (r.correct) { if (!d.feats.first) { d.feats.first = true; this.award(act.length === 1 ? p : this.firstCorrect(act), 'first'); } for (const n of [3, 5, 10]) if (p.streak === n) this.award(p, 'streak' + n); }
      }
      p.last = { qi: d.qi, answered: !!a, correct: r.correct, pts, ms: a?.ms ?? null, auto: a?.auto, d: a ? deviation(q, a.v) ?? undefined : undefined };
      p.log.push({ i: d.qi, v: a ? (isPuzzle(q) ? PUZZLES[q.type].text(q, a.v) : a.v) : null, c: r.correct, pts, ms: a ? a.ms : null });
    }
    // Wer die Aufgabe beigesteuert hat, bekommt so viele Punkte wie die anderen im Schnitt
    const by = this.alive.find(p => this.mine(p));
    if (by) { const pts = act.length ? Math.round(act.reduce((a, p) => a + p.last.pts, 0) / act.length) : 0; by.score = round(by.score + pts); by.last = { qi: d.qi, answered: false, correct: null, pts, ms: null, own: true }; by.log.push({ i: d.qi, v: null, c: null, pts, ms: null }); }
    // Alle letzten Überlebenden scheiden gleichzeitig aus: dann entscheidet die Punktzahl.
    if (fastest && (!d.feats.fast || fastest.ms < d.feats.fast.ms)) d.feats.fast = { pid: fastest.p.id, ms: fastest.ms };
    if (scored) this.rank();
    if (this.s.mode === 'tournament' && this.s.tournamentRule === 'knockout' && this.roundEnd() && d.qi + 1 < d.questions.length) {
      const a = this.ranked().filter(p => p.out == null), keep = Math.max(2, Math.ceil(a.length / 2));
      a.slice(keep).forEach(p => { p.out = d.qi; });
    }
    res.q = { type: q.type, text: q.text, options: q.options?.map(o => o.text || 'Bild'), correct: q.correct, answer: q.answer, unit: q.unit, accepted: q.accepted, max: q.max, year: q.year, show: isPuzzle(q) ? PUZZLES[q.type].show(q) : undefined, category: q.category };
    if (['open', 'wordcloud', 'text'].includes(q.type)) res.texts = act.filter(p => d.answers[p.id]).map(p => d.answers[p.id].v);
    if (['estimate', 'scale'].includes(q.type)) res.values = act.filter(p => d.answers[p.id]).map(p => d.answers[p.id].v);
    if (isPuzzle(q)) res.texts = act.filter(p => d.answers[p.id]).map(p => PUZZLES[q.type].text(q, d.answers[p.id].v));
    delete res.answers; d.hist[d.qi] = res;
    this.phase('reveal', this.s.auto ? (q.explanation ? 9000 : 6000) : 0);
  }
  firstCorrect(act) { const d = this.d; return act.filter(p => d.answers[p.id] && grade(this.q, d.answers[p.id].v).correct).sort((a, b) => d.answers[a.id].ms - d.answers[b.id].ms)[0]; }
  award(p, id) { if (p && !p.awards.includes(id)) p.awards.push(id); }
  // Reihenfolge: noch im Spiel > später ausgeschieden > Punkte > richtige Antworten > kürzere Antwortzeit. Danach geteilter Platz.
  cmp(a, b) { const o = p => p.out == null ? 1e9 : p.out; return o(b) - o(a) || b.score - a.score || b.correct - a.correct || a.time - b.time; }
  ranked() { return [...this.players].sort((a, b) => this.cmp(a, b) || a.joined - b.joined); }
  rank() { const l = this.ranked(); l.forEach((p, i) => { p.prevRank = p.rank; p._r = i && !this.cmp(l[i - 1], p) ? l[i - 1]._r : i + 1; }); l.forEach(p => { p.rank = p._r; delete p._r; }); }
  teamRank() {
    const t = this.d.teams.map((x, i) => { const m = this.players.filter(p => p.team === i), sum = m.reduce((a, p) => a + p.score, 0); return { i, name: x.name, n: m.length, score: this.s.teamRule === 'avg' ? round(sum / (m.length || 1), 2) : round(sum) }; }).sort((a, b) => b.score - a.score);
    t.forEach((x, i) => { x.rank = i && t[i - 1].score === x.score ? t[i - 1].rank : i + 1; }); return t;
  }
  finish() {
    const d = this.d; clearTimeout(this.timer);
    this.rank();
    const played = d.hist.filter(Boolean), scoredN = played.filter(h => TYPES[h.q.type].scored).length, compete = this.s.mode !== 'survey' && this.s.scoring !== 'none' && scoredN > 0;
    if (compete) {
      if (d.feats.fast) this.award(d.players[d.feats.fast.pid], 'fastest');
      for (const p of this.players) {
        if (scoredN >= 5 && p.correct === scoredN - p.log.filter(l => l.c === null && d.questions[l.i].by === p.id).length) this.award(p, 'flawless');
        for (const [cat, id] of [['geografie', 'geo'], ['geschichte', 'history'], ['weihnachten', 'xmas']]) {
          const l = p.log.filter(x => d.questions[x.i].category === cat && x.c !== null);
          if (l.length >= 5 && l.filter(x => x.c).length / l.length >= .8) this.award(p, id);
        }
        if (p.rank === 1 && this.players.length > 1 && p.score > 0) { if (this.s.mode === 'king') this.award(p, 'king'); if (this.s.mode === 'tournament') this.award(p, 'tournament'); }
      }
    }
    d.result = {
      title: d.title, quizId: d.quizId || null, room: this.s.name, mode: this.s.mode, at: this.now(), started: d.started, compete, scored: scoredN,
      teams: this.s.mode === 'team' ? this.teamRank() : null,
      players: this.ranked().map(p => ({ name: p.name, avatar: p.avatar, score: p.score, correct: p.correct, wrong: p.wrong, avg: p.log.filter(l => l.ms != null).reduce((a, l, _, x) => a + l.ms / x.length, 0), rank: p.rank, team: p.team, best: p.best, awards: p.awards, log: p.log })),
      questions: d.hist.map((h, i) => h && { i, ...h }).filter(Boolean),
    };
    this.phase('podium');
    if (!d.test && played.length) this.h.finish?.(this, d.result, this.players.filter(p => p.userId).map(p => ({ userId: p.userId, awards: p.awards, score: p.score, correct: p.correct, wrong: p.wrong, won: compete && p.rank === 1 && this.players.length > 1 })));
  }
  close(reason) {
    if (this.closed) return; this.closed = true; clearTimeout(this.timer); clearTimeout(this.saveT); clearTimeout(this.flushT); clearTimeout(this.countT);
    for (const c of this.conns) { this.send(c, { t: 'closed', text: reason }); c.close(4003, 'geschlossen'); }
    this.conns.clear(); this.h.closed?.(this);
  }

  // ---------- Zustand an Clients ----------
  changed(save = true) { if (save) this.saveSoon(); if (!this.flushT) this.flushT = setTimeout(() => { this.flushT = null; this.flush(); }, 25); }
  saveSoon() { if (!this.saveT && !this.closed) this.saveT = setTimeout(() => { this.saveT = null; if (!this.closed) this.h.save?.(this); }, 800); }
  all(m) { const s = JSON.stringify(m); for (const c of this.conns) this.send(c, s); }
  flush() { const cache = {}; for (const c of this.conns) this.sendState(c, cache); }
  hosts() { for (const c of this.conns) if (c.role === 'host') this.sendState(c); }
  sendState(c, cache = {}) {
    const p = c.pid && this.d.players[c.pid], kind = c.role === 'host' ? 'host' : c.role === 'screen' ? 'screen' : p?.spectator || this.s.showOnPlayers ? 'full' : 'bare';
    const shared = cache[kind] ||= JSON.stringify(this.view(kind));
    this.send(c, `{"t":"state","s":${shared},"me":${JSON.stringify(p ? this.me(p) : null)}}`);
  }
  me(p) {
    const d = this.d, a = d.answers[p.id], rev = ['reveal', 'board', 'podium'].includes(d.phase);
    const o = { id: p.id, name: p.name, avatar: p.avatar, spectator: p.spectator, ready: p.ready, team: p.team, lives: p.lives, out: p.out != null, answered: !!a, score: p.score, rank: p.rank, streak: p.streak, correct: p.correct, wrong: p.wrong, awards: p.awards, late: p.late };
    if (d.phase === 'lobby' && ownKind(this.s.mode)) o.own = d.own.filter(e => e.pid === p.id).map(({ id, url, text }) => ({ id, url, text }));
    if (this.q && this.mine(p) && ['question', 'reveal'].includes(d.phase)) o.author = true;
    if (d.phase === 'board' && this.s.mode === 'race' && !p.spectator) o.race = this.raceRow(p);
    // Während einer laufenden Frage wird nichts über Richtigkeit verraten.
    if (rev && p.last?.qi === d.qi) o.last = p.last;
    if (!a) { if (d.phase === 'question') { if (d.drafts[p.id]) o.draft = d.drafts[p.id]; const w = d.work[p.id]; if (w) o.work = { tries: w.tries, found: w.found.map(k => [k, this.card(k)]), open: w.open === null ? null : [w.open, this.card(w.open)] }; } }
    else if (isPuzzle(this.q || {})) { if (rev && d.phase !== 'podium') { o.mine = a.v; const P = PUZZLES[this.q.type]; o.mineText = P.text(this.q, a.v); if (P.marks) o.marks = P.marks(this.q, a.v); } } // Originalbegriffe würden vorher die Lösung verraten
    else o.mine = d.perm && a.v !== null ? (Array.isArray(a.v) ? a.v.map(i => d.perm.indexOf(i)) : d.perm.indexOf(a.v)) : a.v;
    return o;
  }
  pub(p) { return { id: p.id, name: p.name, avatar: p.avatar, ready: p.ready, spectator: p.spectator || undefined, team: p.team ?? undefined, on: this.online(p), host: p.isHost || undefined, own: this.d.phase === 'lobby' && this.d.own.filter(e => e.pid === p.id).length || undefined }; }
  row(p) { return { id: p.id, name: p.name, avatar: p.avatar, score: p.score, rank: p.rank, diff: p.prevRank ? p.prevRank - p.rank : 0, streak: p.streak, team: p.team ?? undefined, out: p.out != null || undefined, lives: this.s.mode === 'survival' ? p.lives : undefined }; }
  view(kind) {
    const d = this.d, s = this.s, now = d.paused || this.now(), q = this.q, host = kind === 'host';
    const v = {
      code: d.code, phase: d.phase, g: d.gameNo, paused: !!d.paused, locked: d.locked, title: d.title, test: d.test || undefined, total: d.questions.length, pass: !!d.passHash,
      settings: s, n: this.players.length, spectators: this.list.length - this.players.length,
      left: d.phase === 'question' ? (d.endsAt ? Math.max(0, d.endsAt - now) : null) : d.deadline ? Math.max(0, d.deadline - now) : null,
      hostOn: [...this.conns].some(c => c.role === 'host'), tv: this.screens().length > 0 || undefined,
    };
    if (s.mode === 'team') v.teams = ['board', 'podium'].includes(d.phase) ? this.teamRank() : d.teams.map((t, i) => ({ i, name: t.name }));
    if (d.phase === 'lobby') { v.players = this.list.map(p => this.pub(p)); v.rounds = d.rounds.length > 1 ? d.rounds.map(r => r.title) : undefined; }
    else if (host) v.players = this.list.map(p => this.pub(p));
    if (q && ['question', 'reveal', 'slide', 'board'].includes(d.phase)) {
      const rev = d.phase === 'reveal';
      v.i = d.qi; v.round = d.rounds.length > 1 ? d.rounds.find(r => d.qi <= r.end)?.title : undefined; v.roundEnd = d.phase === 'board' && this.roundEnd() || undefined;
      if (d.phase !== 'board') {
        const bare = kind === 'bare' && !rev;
        v.q = { type: q.type, text: bare ? '' : q.text, image: bare && q.type !== 'map' || q.type === 'jigsaw' && !rev ? '' : q.image, audio: bare ? '' : q.audio, video: bare ? '' : q.video, bonus: q.bonus, cat: q.category || undefined, scored: isScored(q), time: this.limit(q), bare: bare || undefined, body: q.body };
        if (q.options) v.q.options = d.perm ? d.perm.map(i => bare && q.type !== 'order' ? { text: '', image: '' } : q.options[i]) : q.options;
        for (const k of ['min', 'max', 'step', 'unit', 'slider', 'minLabel', 'maxLabel', 'decimals', 'year', 'effect', 'maxPick']) if (q[k] != null && q[k] !== '') v.q[k] = q[k];
        if (d.deal) { v.q.board = d.deal.pub; const b = d.openAt > now && PUZZLES[q.type].before?.(q); if (b) v.q.show = b; }
        if (q.type === 'multi' && !bare) v.q.partial = q.partial; if (q.type === 'map') { v.q.distance = q.distance; if (q.pic && !bare) v.q.pic = q.pic; if (q.area) v.q.line = q.area.startsWith('fluss:') || undefined; }
        if (d.openAt) v.el = Math.max(0, now - d.openAt);
        if (d.openAt) v.opens = Math.max(0, d.openAt - now);
        v.count = Object.keys(d.answers).length; v.of = this.expected();
      }
      if (rev) v.sol = this.solution(host);
      else if (host && ['open', 'wordcloud'].includes(q.type) && d.phase === 'question') v.sol = { open: this.openList(true) };
    }
    if (d.phase === 'lobby' && ownKind(s.mode)) v.total = d.own.length;
    // Punkte dieser Frage: die meisten zuerst, bei Gleichstand die schnellere Antwort
    if (d.phase === 'reveal' && isScored(q) && s.scoring !== 'none' && s.mode !== 'solo') v.gain = this.players.filter(p => p.last?.qi === d.qi && p.last.pts > 0 && !p.last.own).sort((a, b) => b.last.pts - a.last.pts || a.last.ms - b.last.ms).slice(0, 8).map(p => ({ id: p.id, name: p.name, avatar: p.avatar, pts: p.last.pts, ms: p.last.ms }));
    if (d.phase === 'reveal' && q?.by) v.by = d.players[q.by]?.name;
    if (d.phase === 'board' && s.mode === 'race') { v.race = this.ranked().slice(0, 8).map(p => this.raceRow(p)); v.finale = d.qi + 1 >= d.questions.length || undefined; }
    if (['reveal', 'board'].includes(d.phase)) v.top = this.ranked().slice(0, 5).map(p => this.row(p));
    if (d.phase === 'podium') { v.ranking = this.ranked().map(p => this.row(p)); v.compete = d.result?.compete; v.scored = d.result?.scored; if (host || kind === 'screen' || s.mode === 'survey') v.summary = d.result?.questions.map(h => ({ i: h.i, type: h.q.type, text: h.q.text, options: h.q.options, counts: h.counts, n: h.n, correct: h.correct, wrong: h.wrong + h.none, avg: h.values?.length ? h.values.reduce((a, b) => a + b, 0) / h.values.length : undefined, max: h.q.max })); }
    return v;
  }
  openList(all) { const d = this.d; return Object.entries(d.answers).filter(([id]) => all || d.shownOpen.includes(id)).map(([id, a]) => ({ pid: all ? id : undefined, name: all ? d.players[id]?.name : undefined, text: a.v, shown: d.shownOpen.includes(id), flagged: all && isBlocked(a.v) || undefined })); }
  solution(host) {
    const d = this.d, q = this.q, r = d.hist[d.qi], o = { explanation: q.explanation, source: q.source, asOf: q.asOf, n: r.n, right: r.correct }, vals = Object.values(d.answers).map(a => a.v);
    if (r.counts) o.counts = d.perm.map(i => r.counts[i]);
    if (q.correct) o.correct = d.perm.flatMap((i, k) => q.correct.includes(i) ? [k] : []);
    if (q.type === 'order') o.order = q.options;
    if (isPuzzle(q)) { const P = PUZZLES[q.type]; Object.assign(o, P.sol(q)); const l = this.players.filter(p => d.answers[p.id]); o.full = l.filter(p => p.last?.correct).length; const m = new Map(); for (const p of l) { const t = P.text(q, d.answers[p.id].v); m.set(t, (m.get(t) || 0) + 1); } o.given = [...m].filter(([t]) => !isBlocked(t)).map(([text, n]) => ({ text, n })).sort((a, b) => b.n - a.n).slice(0, 6); if (q.type === 'memory') o.stats = l.map(p => ({ name: p.name, avatar: p.avatar, ...d.answers[p.id].v })).sort((a, b) => b.found - a.found || a.tries - b.tries).slice(0, 5); }
    if (q.type === 'estimate' || q.type === 'map' && q.distance) o.best = this.players.filter(p => d.answers[p.id] && p.last?.d != null).map(p => ({ id: p.id, name: p.name, avatar: p.avatar, v: d.answers[p.id].v, d: p.last.d, pts: p.last.pts })).sort((a, b) => a.d - b.d).slice(0, 8);
    if (q.type === 'estimate') { o.answer = q.answer; o.tolerance = q.tolerance; o.values = vals.slice(0, 100); }
    if (q.type === 'text') {
      o.accepted = q.accepted; const m = new Map();
      for (const v of vals) { const k = normText(v, q.ignoreCase), e = m.get(k) || { text: v, n: 0, ok: grade(q, v).correct }; e.n++; m.set(k, e); }
      o.given = [...m.values()].filter(e => !isBlocked(e.text)).sort((a, b) => b.n - a.n).slice(0, 8);
    }
    if (q.type === 'map') { o.target = q.target; o.distance = q.distance; o.maxKm = q.maxKm; o.points = vals; const a = areaFor(q.area, q.image); if (a) o.area = { d: a.d, line: a.line, name: a.name }; }
    if (q.type === 'scale') { o.counts = Array.from({ length: q.max }, (_, i) => vals.filter(v => v === i + 1).length); o.avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null; }
    if (q.type === 'open') o.open = this.openList(host);
    if (q.type === 'wordcloud') {
      const m = new Map();
      for (const v of vals) { const k = normText(v), e = m.get(k) || { w: v, k, n: 0 }; e.n++; m.set(k, e); }
      const l = [...m.values()].map(e => ({ ...e, hidden: d.hiddenWords.includes(e.k) !== isBlocked(e.w) })).sort((a, b) => b.n - a.n).slice(0, 80);
      o.words = host ? l : l.filter(e => !e.hidden);
    }
    return o;
  }
}
export const playable = qs => qs.filter(q => !problem(q));
