// api/_utils/playerSpend/dark.test.js
//
// The player's ledger is dark in session 1 (beta task 2.3): nothing outside its own folder imports it, so nothing calls
// it and nothing is written. Session 2 wires the research form and changes the importer list below to its one caller.
// Also held here, by reading the sources: no network, no model client and no environment read in the ledger (rule 11);
// no rounding of its own (all of it goes through spend.js's helpers, rule 5); nothing remembered between calls (the
// switch is never cached, ruling 3); and spend.js changed by its one appended export line (ruling 9).

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const MODULES = ['limits.js', 'money.js', 'switch.js', 'ledger.js', 'store.js'];
const SKIP = new Set(['node_modules', 'dist', '.git', 'coverage', '.vercel', '.claude']);
const posix = (p) => p.split(sep).join('/');

function sourcesUnder(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sourcesUnder(full, out);
    else if (/\.(c|m)?jsx?$|\.tsx?$/.test(name)) out.push(full);
  }
  return out;
}

describe('the ledger is dark: nothing outside its folder imports it', () => {
  it('no module or test under api/, src/, scripts/ or test/ names a module of the ledger, but the ledger\'s own', () => {
    const files = ['api', 'src', 'scripts', 'test'].flatMap((d) => sourcesUnder(join(ROOT, d)));
    expect(files.length).toBeGreaterThan(1000);
    const NAMES = /playerSpend\/(limits|money|switch|ledger|store)(\.js)?['"`]/;
    const importers = files.filter((f) => !posix(relative(ROOT, f)).startsWith('api/_utils/playerSpend/')).filter((f) => NAMES.test(readFileSync(f, 'utf8')));
    expect(importers.map((f) => posix(relative(ROOT, f)))).toEqual([]);
  }, 60_000); // a walk of every source file: seconds on a cold or busy disk
});

describe('what the ledger\'s modules hold, read from their sources', () => {
  const source = (m) => readFileSync(join(HERE, m), 'utf8');
  it('no network, no model client and no environment read (rule 11)', () => {
    for (const m of MODULES) {
      expect(source(m), m).not.toMatch(/\bfetch\s*\(|node:(http|https|net)|['"](http|https|net)['"]|@anthropic-ai|queryExa|exaClient|process\.env|XMLHttpRequest/);
    }
  });
  it('no rounding of their own: every figure is rounded by spend.js\'s helpers (rule 5)', () => {
    for (const m of MODULES) expect(source(m), m).not.toMatch(/Math\.(round|ceil|floor|trunc)\s*\(|\.toFixed\s*\(|\.toPrecision\s*\(/);
  });
  it('nothing remembered between calls: no state at the top of a module, so the switch is read every time (ruling 3)', () => {
    for (const m of MODULES) {
      for (const line of source(m).split(/\r?\n/)) {
        expect(line, m).not.toMatch(/^(export\s+)?(let|var)\s/);
        expect(line, m).not.toMatch(/^(export\s+)?const\s+\w+\s*=\s*(new\s+(Map|Set|WeakMap|WeakRef)\b|\{\s*\}|\[\s*\])/);
      }
    }
  });
  it('the money helpers are spend.js\'s own, re-exported; spend.js gained exactly one export line, its last (ruling 9)', () => {
    expect(source('money.js')).toMatch(/export \{\s*nanosOf, usdOf, incurredChargeNanos, maxCallChargeMicros, spendMonthOf, isInstant, OP_ID,\s*\} from '\.\.\/practiceField\/spend\.js';/);
    const spend = readFileSync(join(ROOT, 'api/_utils/practiceField/spend.js'), 'utf8').split(/\r?\n/).filter((l) => l.trim() !== '');
    expect(spend.at(-1)).toBe('export { nanosOf, usdOf, isInstant, OP_ID };');
    expect(spend.filter((l) => /^export \{/.test(l))).toHaveLength(1);
  });
});
