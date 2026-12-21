// api/_utils/cronSecretAuth.test.js
//
// The scheduler guard (row F, Dec 2026): one meaning. Admitted: `Authorization: Bearer <CRON_SECRET>` with the secret
// set and not blank. Refused: everything else, on every method. The founder's Q-4 condition: the guard admits exactly
// what film-room-debrief.js admitted before it moved onto the guard (its DF-7 expression, copied below as it stood at
// main b7c6cc115, api/cron/film-room-debrief.js:42-44) — the go-live check rests on that job's 200s.

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isCronSecretValid } from './cronSecretAuth.js';
import { stripComments } from './filmRoom/__fixtures__/jsSource.js';

const SECRET = 'made-up-guard-secret';
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD', undefined];

/** film-room-debrief's guard before this change, verbatim in meaning: true = admitted. */
function debriefAdmittedBefore(req, secret) {
  return !(typeof secret !== 'string' || secret.trim() === '' || req.headers?.authorization !== `Bearer ${secret}`);
}

/** Sets CRON_SECRET for one check: a string, or undefined for "not set". */
function withSecret(secret, fn) {
  if (secret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = secret;
  return fn();
}

let saved;
let had;
beforeEach(() => { had = Object.prototype.hasOwnProperty.call(process.env, 'CRON_SECRET'); saved = process.env.CRON_SECRET; });
afterEach(() => { if (had) process.env.CRON_SECRET = saved; else delete process.env.CRON_SECRET; });

// The Phase 0 report's section 4 table, one row per case, plus the edges around it. `secret` is the stored value
// (undefined = not set); `req` is the request; `admitted` is the one meaning.
const CASES = [
  // admitted
  { name: 'the bearer with the secret', secret: SECRET, req: { headers: { authorization: `Bearer ${SECRET}` } }, admitted: true },
  { name: 'the bearer, with the scheduler\'s other headers beside it', secret: SECRET, req: { headers: { authorization: `Bearer ${SECRET}`, 'x-vercel-cron-schedule': '*/10 * * * *', 'user-agent': 'vercel-cron/1.0' } }, admitted: true },
  { name: 'the bearer, plus x-vercel-cron (the header changes nothing)', secret: SECRET, req: { headers: { authorization: `Bearer ${SECRET}`, 'x-vercel-cron': '1' } }, admitted: true },
  { name: 'a stored secret with spaces around it, sent exactly as stored (never trimmed)', secret: `  ${SECRET} `, req: { headers: { authorization: `Bearer   ${SECRET} ` } }, admitted: true },
  { name: 'a non-ASCII secret, sent exactly', secret: 'sécret-ü-🔑', req: { headers: { authorization: 'Bearer sécret-ü-🔑' } }, admitted: true },
  // the header alone
  { name: 'x-vercel-cron: 1 alone, secret set', secret: SECRET, req: { headers: { 'x-vercel-cron': '1' } }, admitted: false },
  { name: 'x-vercel-cron: 1 alone, secret not set', secret: undefined, req: { headers: { 'x-vercel-cron': '1' } }, admitted: false },
  { name: 'x-vercel-cron: 1 alone, secret empty', secret: '', req: { headers: { 'x-vercel-cron': '1' } }, admitted: false },
  { name: 'x-vercel-cron: 1 with a wrong bearer', secret: SECRET, req: { headers: { 'x-vercel-cron': '1', authorization: 'Bearer wrong' } }, admitted: false },
  // an unset, empty or blank secret
  { name: '"Bearer undefined", secret not set', secret: undefined, req: { headers: { authorization: 'Bearer undefined' } }, admitted: false },
  { name: '"Bearer null", secret not set', secret: undefined, req: { headers: { authorization: 'Bearer null' } }, admitted: false },
  { name: '"Bearer " (empty), secret empty', secret: '', req: { headers: { authorization: 'Bearer ' } }, admitted: false },
  { name: '"Bearer" with no space, secret empty', secret: '', req: { headers: { authorization: 'Bearer' } }, admitted: false },
  { name: 'a blank secret sent exactly (DF-7 R-6: only spaces is no secret)', secret: '   ', req: { headers: { authorization: 'Bearer    ' } }, admitted: false },
  { name: 'a tab-and-newline secret sent exactly', secret: '\t\n', req: { headers: { authorization: 'Bearer \t\n' } }, admitted: false },
  { name: 'no authorization header, secret not set', secret: undefined, req: { headers: {} }, admitted: false },
  // wrong forms with the secret set
  { name: 'a wrong secret', secret: SECRET, req: { headers: { authorization: 'Bearer wrong-secret' } }, admitted: false },
  { name: 'lower-case "bearer"', secret: SECRET, req: { headers: { authorization: `bearer ${SECRET}` } }, admitted: false },
  { name: 'upper-case "BEARER"', secret: SECRET, req: { headers: { authorization: `BEARER ${SECRET}` } }, admitted: false },
  { name: 'the secret with no "Bearer "', secret: SECRET, req: { headers: { authorization: SECRET } }, admitted: false },
  { name: 'two spaces after "Bearer"', secret: SECRET, req: { headers: { authorization: `Bearer  ${SECRET}` } }, admitted: false },
  { name: 'a trailing space', secret: SECRET, req: { headers: { authorization: `Bearer ${SECRET} ` } }, admitted: false },
  { name: 'a leading space', secret: SECRET, req: { headers: { authorization: ` Bearer ${SECRET}` } }, admitted: false },
  { name: 'the stored secret trimmed, when it was stored with spaces', secret: `  ${SECRET} `, req: { headers: { authorization: `Bearer ${SECRET}` } }, admitted: false },
  { name: 'the secret with one more character', secret: SECRET, req: { headers: { authorization: `Bearer ${SECRET}x` } }, admitted: false },
  { name: 'the secret with one fewer character', secret: SECRET, req: { headers: { authorization: `Bearer ${SECRET.slice(0, -1)}` } }, admitted: false },
  { name: 'the x-admin-secret header with the secret', secret: SECRET, req: { headers: { 'x-admin-secret': SECRET } }, admitted: false },
  { name: 'a capitalised "Authorization" key (Node lower-cases real headers; the guard reads only `authorization`)', secret: SECRET, req: { headers: { Authorization: `Bearer ${SECRET}` } }, admitted: false },
  { name: '?secret=<secret> in the query', secret: SECRET, req: { headers: {}, query: { secret: SECRET } }, admitted: false },
  { name: '?testMode=true in the query', secret: SECRET, req: { headers: {}, query: { testMode: 'true' } }, admitted: false },
  { name: '?testMode=true with the header', secret: SECRET, req: { headers: { 'x-vercel-cron': '1' }, query: { testMode: 'true', force: 'true' } }, admitted: false },
  { name: 'the secret in the body', secret: SECRET, req: { headers: {}, body: { secret: SECRET, authorization: `Bearer ${SECRET}` } }, admitted: false },
  { name: 'an array authorization value', secret: SECRET, req: { headers: { authorization: [`Bearer ${SECRET}`] } }, admitted: false },
  { name: 'a non-string secret-shaped value', secret: SECRET, req: { headers: { authorization: { toString: () => `Bearer ${SECRET}` } } }, admitted: false },
  // no headers at all
  { name: 'no headers object', secret: SECRET, req: {}, admitted: false },
  { name: 'headers: null', secret: SECRET, req: { headers: null }, admitted: false },
  { name: 'no request at all', secret: SECRET, req: undefined, admitted: false },
  // Session 2 review (L1-1): the digests must keep every UTF-16 code unit. A one-byte encoding ('latin1', 'ascii')
  // would give a secret with a character above U+00FF the same digest as its low-byte alias.
  { name: 'a secret with a character above U+00FF, against its low-byte alias', secret: 'made-up-\u0129', req: { headers: { authorization: 'Bearer made-up-)' } }, admitted: false },
  // An encoding pin only: no real header or environment value carries a lone surrogate (Node turns one into U+FFFD),
  // but 'utf8' would hash these two alike, and the guard's comment calls its encoding lossless.
  { name: 'a lone surrogate sent, U+FFFD stored (pins the lossless encoding)', secret: 'x\ufffd', req: { headers: { authorization: 'Bearer x\ud800' } }, admitted: false },
];

describe('the one meaning, on every method', () => {
  for (const c of CASES) {
    it(`${c.admitted ? 'admits' : 'refuses'}: ${c.name}`, () => {
      for (const method of METHODS) {
        const req = c.req === undefined ? undefined : { ...c.req, ...(method ? { method } : {}) };
        expect(withSecret(c.secret, () => isCronSecretValid(req)), String(method)).toBe(c.admitted);
      }
    });
  }

  it('GET and POST give the same answer on every case', () => {
    for (const c of CASES) {
      if (c.req === undefined) continue;
      const get = withSecret(c.secret, () => isCronSecretValid({ ...c.req, method: 'GET' }));
      const post = withSecret(c.secret, () => isCronSecretValid({ ...c.req, method: 'POST' }));
      expect(post, c.name).toBe(get);
    }
  });
});

describe('the founder\'s Q-4 condition: the guard admits exactly what film-room-debrief admitted', () => {
  it('agrees with the DF-7 expression on every case, on GET and POST', () => {
    let admittedCount = 0;
    for (const c of CASES) {
      for (const method of ['GET', 'POST']) {
        const req = c.req === undefined ? { method } : { ...c.req, method };
        const before = debriefAdmittedBefore(req, c.secret);
        const now = withSecret(c.secret, () => isCronSecretValid(req));
        expect(now, `${method} ${c.name}`).toBe(before);
        if (now) admittedCount += 1;
      }
    }
    // Anti-vacuous: the table has admitted rows, so agreement is not "both always refuse".
    expect(admittedCount).toBeGreaterThanOrEqual(10);
  });

  it('agrees over a sweep of secrets and requests built from them', () => {
    const secrets = [undefined, '', ' ', '  \t', 'a', ' a', 'a ', SECRET, `${SECRET} `, 'Bearer', 'undefined', 'null', 'é', '🔑'];
    const requests = (s) => {
      const base = s === undefined ? 'undefined' : s;
      return [
        {}, { headers: {} }, { headers: { 'x-vercel-cron': '1' } },
        { headers: { authorization: `Bearer ${base}` } }, { headers: { authorization: `Bearer ${base.trim()}` } },
        { headers: { authorization: `bearer ${base}` } }, { headers: { authorization: base } },
        { headers: { authorization: `Bearer ${base}x` } }, { headers: { authorization: 'Bearer undefined' } },
        { headers: { authorization: 'Bearer ' } }, { headers: { authorization: `Bearer ${SECRET}` } },
      ];
    };
    let checked = 0;
    let admitted = 0;
    for (const stored of secrets) {
      for (const sent of secrets) {
        for (const req of requests(sent)) {
          const before = debriefAdmittedBefore(req, stored);
          expect(withSecret(stored, () => isCronSecretValid(req)), `${JSON.stringify(stored)} / ${JSON.stringify(req)}`).toBe(before);
          checked += 1;
          if (before) admitted += 1;
        }
      }
    }
    expect(checked).toBe(secrets.length * secrets.length * 11);
    expect(admitted).toBeGreaterThan(0);
  });
});

describe('how it reads', () => {
  it('reads CRON_SECRET when called, not when loaded', () => {
    const req = { headers: { authorization: 'Bearer first-secret' } };
    expect(withSecret('first-secret', () => isCronSecretValid(req))).toBe(true);
    expect(withSecret('second-secret', () => isCronSecretValid(req))).toBe(false);
    expect(withSecret(undefined, () => isCronSecretValid(req))).toBe(false);
  });

  it('writes nothing to the request and answers a boolean', () => {
    const req = Object.freeze({ method: 'POST', headers: Object.freeze({ authorization: `Bearer ${SECRET}` }) });
    expect(withSecret(SECRET, () => isCronSecretValid(req))).toBe(true);
  });

  it('compares in constant time over digests, through the one module (no plain comparison of the header)', () => {
    const src = stripComments(readFileSync(resolve(import.meta.dirname, 'cronSecretAuth.js'), 'utf8'), 'cronSecretAuth.js');
    expect(src).toMatch(/timingSafeEqual\(digestOf\(authorization\), digestOf\(`Bearer \$\{secret\}`\)\)/);
    expect(src).toMatch(/createHash\('sha256'\)/);
    expect(src).not.toMatch(/authorization\s*[!=]==(?!\s*'string')/); // only its type is compared plainly
    expect(src).not.toMatch(/[!=]==\s*`Bearer/);
    expect(src).not.toMatch(/x-vercel-cron/);
    expect(src).not.toMatch(/req\.(method|query|body)|req\?\.(method|query|body)/);
  });

  // Session 2 review (L1-2): the rows above test what the guard answers; this pins how it answers. A short-cut that
  // answers the same on every row (a length check before the digest compare, an endsWith, a one-byte encoding) would
  // leave every other row green. The guard's code, comments stripped and whitespace collapsed, must be exactly this:
  // a change to its code changes this pin on purpose; a comment-only edit or CRLF line endings leave it green.
  it('is exactly the reviewed code, nothing added before the digest compare', () => {
    const src = stripComments(readFileSync(resolve(import.meta.dirname, 'cronSecretAuth.js'), 'utf8'), 'cronSecretAuth.js');
    expect(src.replace(/\s+/g, ' ').trim()).toBe([
      "import { createHash, timingSafeEqual } from 'node:crypto';",
      "const digestOf = (text) => createHash('sha256').update(text, 'utf16le').digest();",
      'export function isCronSecretValid(req) {',
      'const secret = process.env.CRON_SECRET;',
      "if (typeof secret !== 'string' || secret.trim() === '') return false;",
      'const authorization = req?.headers?.authorization;',
      "if (typeof authorization !== 'string') return false;",
      `return timingSafeEqual(digestOf(authorization), digestOf(\`Bearer \${secret}\`));`,
      '}',
    ].join(' '));
  });
});
