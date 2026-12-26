// Verwaltet alle Räume eines Servers: Codes, Beitritt, Begrenzung von Fehlversuchen, Aufräumen, Wiederherstellung.
import { sanitizeQuestion } from './questions.js';
import { Room, newRoomData, same } from './room.js';
const LIMITS = { idleLobby: 3 * 3600e3, idle: 90 * 60e3, podium: 60 * 60e3, empty: 60 * 60e3 };

export class Hub {
  // store: { save(data), remove(code), loadAll() }, onFinish(room,result,users), themes()
  constructor({ store, onFinish, themes, log = () => {}, maxRooms = 500 }) { Object.assign(this, { store, onFinish, themes, log, maxRooms }); this.rooms = new Map(); this.tvs = new Map(); this.wish = new Map(); this.fails = new Map(); this.reported = 0; }
  hooks() {
    return { now: () => Date.now(), themes: this.themes, tv: (r, id) => this.showOn(r, id), save: r => Promise.resolve(this.store.save(r.d)).catch(e => this.log('save', e)),
      finish: (r, res, users) => Promise.resolve(this.onFinish?.(r.d, res, users)).catch(e => this.log('finish', e)),
      closed: r => { this.rooms.delete(r.d.code); Promise.resolve(this.store.remove(r.d.code)).catch(e => this.log('remove', e)); } };
  }
  async restore() {
    for (const d of await this.store.loadAll()) {
      if (this.rooms.has(d.code) || Date.now() - d.active > LIMITS.idleLobby) { this.store.remove(d.code); continue; }
      // Nach einem Neustart erhalten laufende Fragen mindestens 15 Sekunden, damit sich alle neu verbinden können.
      const min = Date.now() + 15000;
      if (!d.paused) { if (d.endsAt && d.endsAt < min) d.endsAt = min; if (d.deadline && d.deadline < min) d.deadline = min; }
      d.questions = d.questions.map(sanitizeQuestion); // Räume aus einer älteren Version
      this.rooms.set(d.code, new Room(d, this.hooks()));
    }
  }
  create({ hostUser, settings, passHash, game, test }) {
    if (this.rooms.size >= this.maxRooms) return { error: 'Zurzeit sind alle Spielräume belegt. Bitte versuche es in ein paar Minuten erneut.' };
    if (hostUser && [...this.rooms.values()].filter(r => r.d.hostUser === hostUser).length >= 20) return { error: 'Du hast bereits 20 offene Räume. Schließe zuerst einen davon.' };
    let code; do code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); while (this.rooms.has(code));
    const room = new Room(newRoomData({ code, hostUser, settings, passHash, game, test, now: Date.now() }), this.hooks());
    this.rooms.set(code, room); room.saveSoon();
    return { code, hostToken: room.d.hostToken };
  }
  // Woher kamen die Fragen der letzten Runde? Für „Noch einmal“ mit frischen Fragen
  source(code, token) { const r = this.rooms.get(code); return r && same(token || '', r.d.hostToken) ? { src: r.d.src || null, mode: r.d.settings.mode } : { error: 'Dieser Raum gehört nicht zu dir oder existiert nicht mehr.' }; }
  reload(code, token, game) { const r = this.rooms.get(code); if (!r || !same(token || '', r.d.hostToken)) return { error: 'Dieser Raum gehört nicht zu dir oder existiert nicht mehr.' }; if (!['lobby', 'podium'].includes(r.d.phase)) return { error: 'Das Spiel läuft noch.' }; r.load(game); return { ok: true }; }
  row(r) { const d = r.d; return { code: d.code, name: d.settings.name, title: d.title, category: d.category, difficulty: d.difficulty, mode: d.settings.mode, players: r.players.length, max: d.settings.maxPlayers, status: d.phase === 'lobby' ? 'lobby' : d.phase === 'podium' ? 'ende' : 'läuft', locked: d.locked, pass: !!d.passHash, public: d.settings.public, created: d.created }; }
  listPublic() { return [...this.rooms.values()].filter(r => r.d.settings.public && !r.d.locked && !r.d.test && r.conns.size).map(r => this.row(r)); }
  listAll() { return [...this.rooms.values()].map(r => ({ ...this.row(r), online: r.conns.size, hostUser: r.d.hostUser })); }
  mine(user) { return [...this.rooms.values()].filter(r => user && r.d.hostUser === user && !r.d.test).map(r => ({ ...this.row(r), hostToken: r.d.hostToken })); }
  end(code, reason) { const r = this.rooms.get(code); if (r) r.close(reason || 'Dieser Raum wurde von der Administration beendet.'); return { ok: !!r }; }
  blocked(ip) { const f = this.fails.get(ip); return f && f.until > Date.now() && f.n >= 25; }
  fail(ip) { const now = Date.now(), f = this.fails.get(ip); if (!f || f.until < now) this.fails.set(ip, { n: 1, until: now + 5 * 60e3 }); else f.n++; }
  info(code, ip) {
    if (this.blocked(ip)) return { error: 'Zu viele falsche Codes. Bitte warte fünf Minuten.', status: 429 };
    const r = this.rooms.get(code);
    if (!r) { this.fail(ip); return { error: 'Diesen Raum gibt es nicht oder er ist abgelaufen. Prüfe den sechsstelligen Code.', status: 404 }; }
    return { code, name: r.d.settings.name, title: r.d.title, mode: r.d.settings.mode, theme: r.d.settings.theme, pass: !!r.d.passHash, locked: r.d.locked, spectators: r.d.settings.spectators, full: r.players.length >= r.d.settings.maxPlayers, phase: r.d.phase };
  }
  stats() { const l = [...this.rooms.values()]; return { rooms: l.length, connections: l.reduce((a, r) => a + r.conns.size, 0), players: l.reduce((a, r) => a + r.players.length, 0) }; }

  // Wartende Fernseher: Ihre zufällige Kennung steht nur im QR-Code auf dem Bildschirm.
  showOn(room, id, late) {
    if (!/^[a-z0-9]{16}$/.test(id)) return 'Dieser Fernseher ist nicht bekannt. Scanne den QR-Code noch einmal.'; if (room.d.screen && room.tvId === id) return null;
    let c = this.tvs.get(id);
    if (!c) for (const r of this.rooms.values()) { // Der Fernseher zeigt noch einen Raum: umschalten darf nur, wem der Raum gehört, oder wenn dort kein Admin mehr ist
      const o = r.screens().find(x => x.tvId === id); if (!o) continue; if (r === room) return null;
      if (r.d.hostUser !== room.d.hostUser && [...r.conns].some(x => x.role === 'host')) return 'Der Fernseher zeigt gerade ein anderes Spiel.';
      r.conns.delete(o); r.d.screen = null; r.tvId = null; r.changed(); c = o; break;
    }
    if ((!c || c.gone) && !late) { // Fernseher verbindet sich vielleicht gerade neu: kurz warten
      if (this.wish.size > 500) this.wish.clear(); const w = { room }; this.wish.set(id, w); setTimeout(() => { if (this.wish.get(id) !== w) return; this.wish.delete(id); const e = this.showOn(room, id, true); if (e && !room.closed) for (const x of room.conns) if (x.role === 'host') room.err(x, 'tv', e); }, 6000).unref?.(); return null;
    }
    if (!c || c.gone) return 'Der Fernseher ist nicht erreichbar. Öffne QuizArena dort neu und scanne den QR-Code noch einmal.';
    this.wish.delete(id); this.tvs.delete(id); c.tv = null; room.tvId = id; room.attachScreen(c); return null;
  }
  // conn: { send(str), close(code, reason), ip, userId, verify(pass, stored) }
  open(conn) { conn.t0 = Date.now(); conn.msgs = 0; }
  async message(conn, raw) {
    const now = Date.now();
    if (now - conn.t0 > 10000) { conn.t0 = now; conn.msgs = 0; }
    if (++conn.msgs > 80) return conn.close(4008, 'zu viele Nachrichten');
    if (typeof raw !== 'string' || raw.length > 8000) return conn.close(4009, 'Nachricht zu groß');
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    if (m.t === 'ping') return conn.send('{"t":"pong"}');
    if (conn.room) { if (conn.room.closed) return; return conn.room.onMessage(conn, m); }
    const err = (code, text) => conn.send(JSON.stringify({ t: 'error', code, text, fatal: true }));
    if (!['host', 'join', 'resume', 'tv', 'screen'].includes(m.t) || conn.busy) return;
    if (this.blocked(conn.ip)) return err('limit', 'Zu viele Fehlversuche. Bitte warte fünf Minuten.');
    if (m.t === 'tv') {
      if (conn.tv || !/^[a-z0-9]{16}$/.test(m.id || '')) return;
      const old = this.tvs.get(m.id); if (!old && this.tvs.size >= this.maxRooms) return err('full', 'Zurzeit warten zu viele Fernseher. Bitte versuche es in ein paar Minuten erneut.');
      if (old) { old.tv = null; old.close(4001, 'ersetzt'); }
      conn.tv = conn.tvId = m.id; this.tvs.set(m.id, conn); conn.send('{"t":"tv"}'); const w = this.wish.get(m.id); if (w && !w.room.closed) this.showOn(w.room, m.id, true); return;
    }
    const room = this.rooms.get(String(m.code || '').replace(/\D/g, ''));
    if (!room) { this.fail(conn.ip); return err('gone', 'Diesen Raum gibt es nicht oder er ist abgelaufen.'); }
    if (m.t === 'host') {
      if (!room.attachHost(conn, m.token)) { this.fail(conn.ip); return err('auth', 'Du bist nicht der Gastgeber dieses Raums.'); }
      if (room.s.hostPlays && !conn.pid && m.name) { const e = room.join(conn, { ...m, spectator: false, isHost: true, userId: conn.userId }); if (e) room.err(conn, ...e); }
      return;
    }
    if (m.t === 'screen') { if (!room.d.screen || !same(m.token || '', room.d.screen)) { this.fail(conn.ip); return err('token', 'Der Fernseher ist nicht mehr mit diesem Raum verbunden.'); } conn.tvId = String(m.id || '').slice(0, 16); room.tvId = conn.tvId; room.attachScreen(conn); const w = this.wish.get(conn.tvId); if (w && w.room !== room && !w.room.closed) { this.wish.delete(conn.tvId); const e = this.showOn(w.room, conn.tvId, true); if (e) for (const x of w.room.conns) if (x.role === 'host') w.room.err(x, 'tv', e); } return; }
    if (m.t === 'resume') { if (!room.resume(conn, m.token)) { this.fail(conn.ip); err('token', 'Dein Platz in diesem Raum ist nicht mehr vorhanden. Tritt bitte neu bei.'); } return; }
    if (room.d.passHash) {
      conn.busy = true; const ok = !!m.password && await conn.verify(String(m.password).slice(0, 100), room.d.passHash); conn.busy = false;
      if (room.closed || conn.gone) return;
      if (!ok) { this.fail(conn.ip); return err('password', m.password ? 'Das Passwort stimmt nicht.' : 'Dieser Raum ist mit einem Passwort geschützt.'); }
    }
    const e = room.join(conn, { name: m.name, avatar: m.avatar, spectator: m.spectator === true, userId: conn.userId });
    if (e) err(...e);
  }
  closed(conn) { conn.gone = true; if (conn.tv && this.tvs.get(conn.tv) === conn) this.tvs.delete(conn.tv); conn.room?.detach(conn); }
  sweep() {
    const now = Date.now();
    for (const [ip, f] of this.fails) if (f.until < now) this.fails.delete(ip);
    for (const r of [...this.rooms.values()]) {
      const idle = now - r.d.active, lim = r.d.phase === 'podium' ? LIMITS.podium : !r.conns.size ? (r.d.test || r.s.mode === 'solo' ? 10 * 60e3 : LIMITS.empty) : r.d.phase === 'lobby' ? LIMITS.idleLobby : LIMITS.idle;
      if (idle > lim) r.close('Dieser Raum ist abgelaufen, weil längere Zeit niemand gespielt hat.');
    }
  }
}
