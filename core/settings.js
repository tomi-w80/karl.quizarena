import { clean, isBlocked } from './moderation.js';
export const THEMES = ['standard', 'weihnachten', 'winter', 'mittelalter', 'koenigreich', 'weltraum', 'schule', 'geburtstag', 'halloween', 'sommer', 'dschungel', 'unterwasser', 'neon', 'dunkel', 'rom', 'weltreise', 'geschichte'];
// Ein Profil ist ein Avatar mit oder ohne Hut, gespeichert als „huhn“ oder „huhn+krone“
export const HATS = ['zylinder', 'krone', 'partyhut', 'weihnachtsmuetze', 'zauberhut', 'cowboyhut', 'piratenhut', 'kochmuetze', 'kappe', 'doktorhut', 'wikingerhelm', 'schleife', 'blumenkranz'];
export const cleanAvatar = v => { if (typeof v !== 'string') return null; const [a, hat, x] = v.split('+'); return AVATARS.includes(a) && x === undefined && (hat === undefined || HATS.includes(hat)) ? v : null; };
export const AVATARS = ['huhn', 'kueken', 'pinguin', 'panda', 'koala', 'tiger', 'baer', 'wolf', 'affe', 'schwein', 'kuh', 'frosch', 'maus', 'hamster', 'einhorn', 'eule', 'koenig', 'koenigin', 'ritter', 'weihnachtsmann', 'schneemann', 'rentier', 'wichtel', 'katze', 'kaninchen', 'hund', 'fuchs', 'loewe', 'roboter', 'astronaut', 'zauberer', 'drache'];
// force: Einstellungen, die der Modus festlegt; preset: Vorschläge, die der Gastgeber ändern darf
export const MODES = {
  classic: { name: 'Klassisch' },
  team: { name: 'Teammodus' },
  solo: { name: 'Einzelspieler', force: { hostPlays: true, maxPlayers: 1, public: false, spectators: false } },
  christmas: { name: 'Weihnachtsmodus', force: { theme: 'weihnachten' }, preset: { music: 'weihnachten' } },
  king: { name: 'Königsmodus', force: { theme: 'koenigreich' }, preset: { music: 'koenig' } },
  survival: { name: 'Überlebensmodus' },
  tournament: { name: 'Turniermodus' },
  race: { name: 'Tierrennen' },
  maps: { name: 'Landkarten-Jagd', gen: 'maps' },
  melody: { name: 'Melodien raten', gen: 'melody', preset: { music: 'aus' } },
  sounds: { name: 'Geräusche raten', own: 'audio', force: { public: false } },
  whoami: { name: 'Wer bin ich?', own: 'image', force: { public: false } },
  duel: { name: 'Duellmodus', force: { maxPlayers: 2 } },
  learn: { name: 'Lernmodus', force: { scoring: 'accuracy', time: 0 } },
  random: { name: 'Zufallsmodus' },
  survey: { name: 'Umfragemodus', force: { scoring: 'none' } },
  family: { name: 'Familienmodus', force: { public: false } },
  blitz: { name: 'Blitzmodus', force: { scoring: 'speed' } },
  expert: { name: 'Expertenmodus' },
};
const int = (v, d, lo, hi) => { const n = parseInt(v, 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const pick = (v, list, d) => list.includes(v) ? v : d;
export function sanitizeSettings(r = {}, themes = THEMES) {
  const mode = Object.hasOwn(MODES, r.mode) ? r.mode : 'classic';
  let name = clean(r.name, 50); if (!name || isBlocked(name)) name = 'QuizArena-Raum';
  const s = {
    name, mode, maxPlayers: int(r.maxPlayers, 50, 1, 100),
    time: r.time === 'quiz' || r.time == null || r.time === '' ? 'quiz' : int(r.time, 30, 0, 600),
    scoring: pick(r.scoring, ['speed', 'accuracy', 'double', 'custom', 'none'], 'speed'), customPoints: int(r.customPoints, 1000, 10, 2000),
    theme: pick(r.theme, themes, 'standard'), music: pick(r.music, ['auto', 'lobby', 'spannung', 'weihnachten', 'koenig', 'aus'], 'auto'),
    public: r.public === true, auto: r.auto === true, shuffleQuestions: r.shuffleQuestions === true, shuffleAnswers: r.shuffleAnswers !== false,
    showOnPlayers: r.showOnPlayers !== false, spectators: r.spectators !== false, hostPlays: r.hostPlays === true, board: r.board !== false,
    teamCount: int(r.teamCount, 2, 2, 8), teamRule: pick(r.teamRule, ['sum', 'avg'], 'sum'), tournamentRule: pick(r.tournamentRule, ['sum', 'knockout'], 'sum'),
  };
  if (mode === 'race' && s.scoring === 'none') s.scoring = 'speed'; // ohne Punkte käme niemand vom Start
  return Object.assign(s, MODES[mode].force);
}
