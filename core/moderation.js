// Einfache Wortsperre für Namen, Begriffe und freie Texte. Ergänzt die manuelle Moderation, ersetzt sie nicht.
const BLOCK = ['arschloch', 'arschgesicht', 'fotze', 'wichser', 'hurensohn', 'nutte', 'schlampe', 'ficken', 'ficker', 'gefickt', 'fickt', 'scheisse', 'scheiss', 'schwuchtel', 'missgeburt', 'nigger', 'kanake', 'hitler', 'heilh', 'siegheil', 'himmler', 'goebbels', 'vergasen', 'penis', 'vagina', 'muschi', 'titten', 'pimmel', 'porno', 'vergewalt', 'fuck', 'shit', 'bitch', 'cunt', 'nigga', 'faggot', 'whore', 'asshole', 'kinderfick'];
const EXACT = ['hure', 'arsch', 'nazi', 'nsdap', 'sex', 'fick', 'kacke', 'dick', 'pedo', 'mongo', 'spast', 'neger', 'huren', 'schwanz', 'idiot'];
const leet = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
export function isBlocked(text) {
  const low = String(text).toLowerCase().replace(/ß/g, 'ss').normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  if (low.split(/[^a-z0-9]+/).some(w => EXACT.includes(w))) return true;
  const squash = low.replace(/[013457@$!]/g, c => leet[c]).replace(/[^a-z]/g, '');
  return BLOCK.some(b => squash.includes(b));
}
// Entfernt Steuer-, Richtungs- und Null-Breite-Zeichen.
export const clean = (s, max = 200) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u00ad\u200b-\u200c\u200e-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, max);
