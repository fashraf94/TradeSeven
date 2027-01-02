// src/flagship/solo/once.js
//
// What never changes is worked out once: the same question, asked again, gets
// the answer it got.

export const once = (fn) => { const seen = new Map(); return (...args) => { const key = args.join('|'); if (!seen.has(key)) seen.set(key, fn(...args)); return seen.get(key); }; };
