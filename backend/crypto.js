const enc = new TextEncoder(), hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const randomHex = n => hexOf(crypto.getRandomValues(new Uint8Array(n)));
export const sha256 = async s => hexOf(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export function equal(a, b) { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; }
// PBKDF2-SHA512. Workers erlauben höchstens 100.000 Iterationen je Aufruf, deshalb werden mehrere Durchgänge verkettet.
async function derive(pass, salt, rounds) {
  let key = enc.encode(pass), out;
  for (let i = 0; i < rounds; i++) {
    const k = await crypto.subtle.importKey('raw', key, 'PBKDF2', false, ['deriveBits']);
    out = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: enc.encode(salt + i), iterations: 100000 }, k, 512);
    key = new Uint8Array(out);
  }
  return hexOf(out);
}
export async function hashPass(pass, rounds = 3) { const salt = randomHex(16); return `p5$${rounds}$${salt}$${await derive(pass, salt, rounds)}`; }
export async function verifyPass(pass, stored) {
  const [v, r, salt, h] = String(stored).split('$'); if (v !== 'p5') return false;
  return equal(await derive(pass, salt, +r), h);
}
