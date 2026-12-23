// Entfernt Steuerzeichen und begrenzt die Länge
export const clean = (s, max = 200) => String(s ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u00ad\u200b-\u200c\u200e-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, max);

