// Eigene Aufgaben aus der Lobby: Geräusche aufnehmen („Geräusche raten“) oder Fotos zeigen („Wer bin ich?“)
import { sanitizeQuestion, problem, mediaUrl, normText, shuffle } from './questions.js';
import { clean, isBlocked } from './moderation.js';
import { MODES } from './settings.js';
export const OWN_MAX = 3; // Aufgaben je Person
const EXT = { image: /\.(png|jpg|gif|webp)$/, audio: /\.(mp3|ogg|wav|m4a|webm)$/ };
// Falsche Antworten, wenn die Runde selbst zu wenige verschiedene Geräusche liefert
const NOISES = ['Klospülung', 'Staubsauger', 'Türklingel', 'Hundebellen', 'Katzenmiauen', 'Wasserhahn', 'Schlüsselbund', 'Föhn', 'Klatschen', 'Schnarchen', 'Reißverschluss', 'Mikrowelle', 'Tastatur', 'Niesen', 'Papier zerreißen', 'Topfdeckel', 'Treppensteigen', 'Fahrradklingel', 'Chips essen', 'Wecker'];
export const ownKind = mode => MODES[mode]?.own || null;
const names = t => t.split(/[,/]/).map(x => x.trim()).filter(Boolean);
// Rückgabe: Eintrag oder Fehlertext
export function ownEntry(kind, pid, id, m) {
  const url = mediaUrl(m.url), text = clean(m.text, 60).replace(/\n/g, ' ');
  if (!url.startsWith('/media/') || !EXT[kind].test(url)) return kind === 'audio' ? 'Es fehlt ein Geräusch.' : 'Es fehlt ein Foto.';
  if (!names(text).length) return kind === 'audio' ? 'Schreib dazu, was man hört.' : 'Schreib dazu, wer das ist.';
  if (isBlocked(text)) return 'Dieser Text ist nicht erlaubt. Bitte schreib etwas anderes.';
  return { id, pid, url, text };
}
const near = (a, b) => { a = normText(a, true); b = normText(b, true); return a.includes(b) || b.includes(a); };
export function ownQuestions(kind, list) {
  return shuffle([...list]).map(e => {
    const right = names(e.text)[0], base = { time: kind === 'audio' ? 30 : 45, difficulty: 2, category: 'gemischt' }; let q;
    if (kind === 'image') q = { ...base, type: 'text', text: 'Wer ist das?', image: e.url, accepted: names(e.text) };
    else {
      const wrong = []; for (const t of [...shuffle(list.filter(x => x !== e).map(x => names(x.text)[0])), ...shuffle([...NOISES])]) if (wrong.length < 3 && ![right, ...wrong].some(x => near(x, t))) wrong.push(t);
      q = { ...base, type: 'audio', text: 'Was ist das für ein Geräusch?', audio: e.url, options: [right, ...wrong], correct: [0] };
    }
    return { ...sanitizeQuestion(q), by: e.pid };
  }).filter(q => !problem(q));
}
