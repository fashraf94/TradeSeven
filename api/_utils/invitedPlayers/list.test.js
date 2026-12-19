// api/_utils/invitedPlayers/list.test.js
//
// Beta task 2.4 (ruling R1 of 17 Dec 2026): THE INVITED LIST. Read at call time, fail-closed (unset, empty or malformed
// admits nobody), never throws; nothing but the gate reads it, no module but this one names the variable, and no module
// under src/ can reach the list (or the gate that reads it) through any import chain, so no client carries it. The rest
// of this folder (the notice's words, the player view) is not held back from a client: the form's screen may need the
// notice's words. The parser is never mocked.

import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseInvitedPlayers, readInvitedPlayers, isInvitedPlayer, INVITED_PLAYERS_ENV } from './list.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..', '..');
const ENV = 'INVITED_PLAYER_UIDS';
afterEach(() => { delete process.env[ENV]; });

describe('the parse: fail-closed', () => {
  it('the variable\'s name', () => {
    expect(INVITED_PLAYERS_ENV).toBe(ENV);
  });
  it.each([
    ['unset', undefined],
    ['not a string', 42],
    ['an array', ['u2']],
    ['empty', ''],
    ['commas only', ' , ,, '],
    ['one entry with a space inside', 'u2,u 3'],
    ['one entry with a slash', 'u2,u3/x'],
    ['a semicolon list', 'u2;u3'],
    ['an entry over 128 characters', `u2,${'a'.repeat(129)}`],
    ['a quoted entry', '"u2"'],
  ])('%s: nobody', (_, raw) => {
    expect(parseInvitedPlayers(raw)).toEqual([]);
    expect(Object.isFrozen(parseInvitedPlayers(raw))).toBe(true);
  });
  it('a list of ids: each, trimmed, in order; empty entries skipped', () => {
    expect(parseInvitedPlayers(' u2 , u3,,abc_DEF-9 ')).toEqual(['u2', 'u3', 'abc_DEF-9']);
    expect(parseInvitedPlayers('a'.repeat(128))).toEqual(['a'.repeat(128)]);
  });
});

describe('the read: at call time, never throws', () => {
  it('a change to the variable is read by the next call (nothing cached)', () => {
    expect(isInvitedPlayer('u2')).toBe(false);
    process.env[ENV] = 'u2';
    expect(isInvitedPlayer('u2')).toBe(true);
    expect(readInvitedPlayers()).toEqual(['u2']);
    process.env[ENV] = 'u3';
    expect(isInvitedPlayer('u2')).toBe(false);
    delete process.env[ENV];
    expect(isInvitedPlayer('u3')).toBe(false);
  });
  it.each([[undefined], [null], [''], [42], [{ uid: 'u2' }], [['u2']]])('a caller id that is not a non-empty string (%s) is never invited', (uid) => {
    process.env[ENV] = 'u2';
    expect(isInvitedPlayer(uid)).toBe(false);
  });
  it('a malformed list admits nobody, the well-formed entries in it included', () => {
    process.env[ENV] = 'u2,not a uid!';
    expect(isInvitedPlayer('u2')).toBe(false);
  });
  it('no read at module scope', () => {
    const src = readFileSync(path.join(HERE, 'list.js'), 'utf8');
    expect(src).not.toMatch(/^(let|var) /m);
    expect(src.match(/process\.env/g)).toHaveLength(1);
    expect(src).toMatch(/export function readInvitedPlayers\(\) \{\r?\n\s+try \{\r?\n\s+return parseInvitedPlayers\(typeof process !== 'undefined' \? process\.env\?\.\[INVITED_PLAYERS_ENV\] : undefined\);/);
  });
});

// ── nothing else reads it (ruling R1: "Nothing else reads the list") ──
const SKIP_DIR = new Set(['node_modules', '.git', 'dist', 'coverage', '.claude', '.vercel', 'docs', '__fixtures__']);
function modules(dir, out = []) {
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIR.has(ent.name) || ent.name.startsWith('.')) continue;
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) modules(abs, out);
    else if (/\.(m?js|jsx|cjs|ts|tsx)$/.test(ent.name) && !/\.test\.|\.rules\.mjs$/.test(ent.name)) out.push(abs);
  }
  return out;
}
const rel = (f) => path.relative(REPO, f).split(path.sep).join('/');
/** A module's code without its comments (a comment that names the variable reads nothing). */
const codeOf = (f) => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

describe('nothing else reads the list', () => {
  it('no module but list.js names the variable in its code (api, src, scripts; tests, comments and docs aside)', { timeout: 30_000 }, () => {
    const files = ['api', 'src', 'scripts'].flatMap((d) => modules(path.join(REPO, d)));
    expect(files.length).toBeGreaterThan(500);
    const naming = files.filter((f) => codeOf(f).includes(ENV)).map(rel);
    expect(naming).toEqual(['api/_utils/invitedPlayers/list.js']);
    // the strip is alive: the gate and the route name it in their comments only
    expect(readFileSync(path.join(REPO, 'api/_utils/sharedResearch/gate.js'), 'utf8')).toContain(ENV);
    expect(codeOf(path.join(REPO, 'api/_utils/sharedResearch/gate.js'))).not.toContain(ENV);
  });
  it('one module imports list.js: the gate', { timeout: 30_000 }, () => {
    const files = ['api', 'src', 'scripts'].flatMap((d) => modules(path.join(REPO, d)));
    const LIST = path.join(HERE, 'list.js');
    const importing = files.filter((f) => /\.(m?js|jsx)$/.test(f) && importsOf(f).some((spec) => resolveImport(f, spec) === LIST)).map(rel);
    expect(importing).toEqual(['api/_utils/sharedResearch/gate.js']);
    // and the gate reads it in one place: the invited admission, on the form's switch
    const gate = readFileSync(path.join(REPO, 'api/_utils/sharedResearch/gate.js'), 'utf8');
    expect(gate.match(/\bisInvitedPlayer\(/g)).toHaveLength(1);
    expect(gate).toContain("return sharedResearchFormMode() === 'allowlist' && isInvitedPlayer(uid) === true;");
  });
});

// ── unreachable from src/: a static walk of every relative import from every non-test module under src/ ──
const RESOLVE_EXT = ['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx'];
function resolveImport(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  for (const ext of RESOLVE_EXT) {
    const candidate = base + ext;
    if (existsSync(candidate) && /\.(m?js|jsx)$/.test(candidate)) return candidate;
  }
  return null;
}
const SPEC_RE = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|^import\s+['"]([^'"]+)['"]/gm;
const importsOf = (file) => [...readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').matchAll(SPEC_RE)].map((m) => m[1] || m[2] || m[3]).filter(Boolean);
function reachedFromSrc() {
  const roots = modules(path.join(REPO, 'src')).filter((f) => /\.(m?js|jsx)$/.test(f) && !/\.ARCHIVED\./.test(f));
  const seen = new Set(roots);
  const stack = [...roots];
  while (stack.length) {
    const file = stack.pop();
    for (const spec of importsOf(file)) {
      const next = resolveImport(file, spec);
      if (next && !seen.has(next)) { seen.add(next); stack.push(next); }
    }
  }
  return { roots: roots.length, reached: new Set([...seen].map(rel)) };
}

describe('no client module can carry it', () => {
  it('no import chain from any src/ module reaches the list or the gate (and the walk is alive)', { timeout: 30_000 }, () => {
    const { roots, reached } = reachedFromSrc();
    expect(roots).toBeGreaterThan(100);
    expect([...reached].filter((f) => f === 'api/_utils/invitedPlayers/list.js')).toEqual([]);
    expect([...reached].filter((f) => f === 'api/_utils/sharedResearch/gate.js')).toEqual([]);
    // the walk is alive: it reaches server modules the client legitimately imports
    expect(reached.has('api/_utils/callRecords/copy.js')).toBe(true);
  });
});
