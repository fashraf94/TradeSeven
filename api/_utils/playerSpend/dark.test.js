// api/_utils/playerSpend/dark.test.js
//
// The player's ledger was dark in session 1 (beta task 2.3): nothing outside its own folder imported it. Session 2 wired
// the research form, and the importer list below became its one caller: sharedResearch/store.js (the four writers that
// reserve and settle) and the route, api/forge/shared-research.js (the refusal counts, refusals.js), and the tests that
// hold them. A new importer anywhere fails here.
// Also held here, by reading the sources: no network, no model client and no environment read in the ledger (rule 11);
// no rounding of its own (all of it goes through spend.js's helpers, rule 5); no state kept at the top of a module, in
// any form these scans can see (the switch is never cached, ruling 3); and spend.js's one appended export line, its
// last (ruling 8). These are scans of the sources: what they cannot see, the rows of switch.test.js and store.test.js
// hold by behaviour (a stop on the very next reservation, a failed read after good ones).

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const MODULES = ['limits.js', 'money.js', 'switch.js', 'ledger.js', 'store.js', 'refusals.js'];
const SKIP = new Set(['node_modules', 'dist', '.git', 'coverage', '.vercel', '.claude']);
const posix = (p) => p.split(sep).join('/');

/**
 * Who may import the ledger (session 2), and WHICH of its modules each may name (review SC-3: a file pinned without its
 * modules would let the route take the ledger's store and make a second caller): its one caller's two modules, then the
 * tests that hold them.
 */
const IMPORTERS = {
  'api/_utils/sharedResearch/store.js': ['store'], // beginStep reserves; recordStep, recordRead and failStep settle or release
  'api/forge/shared-research.js': ['refusals'], // the refusal counts, outside any transaction; never the ledger itself
  'api/_utils/sharedResearch/formSpend.test.js': ['ledger', 'limits', 'money'], // the maxima the ledger prices for each step kind
  'api/_utils/sharedResearch/store.spend.test.js': ['limits', 'money', 'store'], // the four writers' ledger calls, on the race double
  'api/forge/shared-research.formSpend.route.test.js': ['limits', 'money', 'store'], // the route's reservations, refusals, ceiling and counts
  // the invited players' task (rulings of 17 Dec 2026): the spend refusals an invited player meets (step_in_flight fills the open reservations), a test only
  'api/forge/shared-research.invitedPlayers.route.test.js': ['limits', 'store'],
  // the by-hand removal of one invited player's data (ruling R7 of 17 Dec 2026): the ledger's and the refusal counts'
  // collection names, to find one player's documents and delete them; it calls neither module's functions
  'api/_utils/playerRemoval/model.js': ['ledger', 'refusals'],
  // the job that finishes a run after the app closes (plans from a direction, session 3; the go of 23 Dec 2026, section 4,
  // item 3): it READS the paid-calls switch, once a pass, to advance nothing while paid research is off. The switch's
  // reader only: never the ledger, its store or its money
  'api/_utils/directionPlans/job.js': ['switch'],
  'test/rules/playerRemoval.rules.mjs': ['refusals'], // its emulator proof: a refusal count written by the ledger's own writer
  // The check on a followed plan (beta task 3.2, session 2; the plan thread's ruling 20 of 22 Dec 2026): the ledger's
  // second caller. Its store reserves on the `monitoring` line before each paid step and settles or releases after
  // (reserveStep, settleStep, finishCheck); no other file of the check names the ledger.
  'api/_utils/planChecks/store.js': ['store'],
  'api/_utils/planChecks/spend.test.js': ['store'], // what the check hands the ledger, run through the ledger's own three functions
  'api/_utils/planChecks/run.faults.test.js': ['limits', 'store'], // the job's fault rows: a player's open list filled to the ledger's own limit, through the ledger's own reservation; a test only
  'api/_utils/planChecks/planChecks.guards.test.js': ['store'], // the check's own row: of its files, only store.js imports the ledger
};

function sourcesUnder(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sourcesUnder(full, out);
    else if (/\.(c|m)?jsx?$|\.tsx?$/.test(name)) out.push(full);
  }
  return out;
}

describe('the ledger\'s importers: the research form\'s caller and the plan check\'s store, each by name (session 2; beta task 3.2)', () => {
  it('under api/, src/, scripts/ and test/, only the form\'s writers, its route, the plan check\'s store and their tests name a module of the ledger, but the ledger\'s own', () => {
    const files = ['api', 'src', 'scripts', 'test'].flatMap((d) => sourcesUnder(join(ROOT, d)));
    expect(files.length).toBeGreaterThan(1000);
    const NAMES = /playerSpend\/(limits|money|switch|ledger|store|refusals)(\.js)?['"`]/g;
    const named = {};
    for (const f of files.filter((x) => !posix(relative(ROOT, x)).startsWith('api/_utils/playerSpend/'))) {
      const modules = [...new Set([...readFileSync(f, 'utf8').matchAll(NAMES)].map((m) => m[1]))].sort();
      if (modules.length) named[posix(relative(ROOT, f))] = modules;
    }
    expect(named).toEqual(IMPORTERS);
  }, 60_000); // a walk of every source file: seconds on a cold or busy disk
  it('the scan sees every module a file names, each once (the walk is alive)', () => {
    const NAMES = /playerSpend\/(limits|money|switch|ledger|store|refusals)(\.js)?['"`]/g;
    const src = "import a from '../_utils/playerSpend/refusals.js';\nimport { b } from '../_utils/playerSpend/store.js';\nconst c = await import('../_utils/playerSpend/store.js');";
    expect([...new Set([...src.matchAll(NAMES)].map((m) => m[1]))].sort()).toEqual(['refusals', 'store']);
  });
});

describe('what the ledger\'s modules hold, read from their sources', () => {
  const source = (m) => readFileSync(join(HERE, m), 'utf8');
  it('no network, no model client and no environment read (rule 11)', () => {
    for (const m of MODULES) {
      expect(source(m), m).not.toMatch(/\bfetch\s*\(|node:(http|https|net)|['"](http|https|net)['"]|@anthropic-ai|queryExa|exaClient|process\.env|XMLHttpRequest/);
    }
  });
  it('no rounding of their own: every figure is rounded by spend.js\'s helpers (rule 5)', () => {
    // Math's roundings, fixed-point text, the remainder, the bitwise truncations, BigInt and parsing back from text.
    const ROUNDING = /Math\.(round|ceil|floor|trunc)\s*\(|\.toFixed\s*\(|\.toPrecision\s*\(|\s%=?\s|~~|\|\s*0\b|>>>?\s*0\b|\bBigInt\b|\bparse(Int|Float)\s*\(/;
    for (const m of MODULES) expect(source(m), m).not.toMatch(ROUNDING);
  });
  it('no state kept at the top of a module: no let or var, no collection or bare object held, no global, no function run where it is made (ruling 3)', () => {
    for (const m of MODULES) {
      expect(source(m), m).not.toMatch(/\bglobalThis\b|\bglobal\.|\)\s*\(\s*\)/);
      for (const line of source(m).split(/\r?\n/)) {
        expect(line, m).not.toMatch(/^(export\s+)?(let|var)\s/);
        // A constant at the top of a module is a frozen value, a literal, a pattern or a function: never new, { or [.
        expect(line, m).not.toMatch(/^(export\s+)?const\s+\w+\s*=\s*(new\s|\{|\[)/);
      }
    }
  });
  it('the money helpers are spend.js\'s own, re-exported; spend.js gained exactly one export line, its last (ruling 8)', () => {
    expect(source('money.js')).toMatch(/export \{\s*nanosOf, usdOf, incurredChargeNanos, maxCallChargeMicros, spendMonthOf, isInstant, OP_ID, NANOS_PER_MICRO, PRICED_CACHE_TTLS,\s*\} from '\.\.\/practiceField\/spend\.js';/);
    const spend = readFileSync(join(ROOT, 'api/_utils/practiceField/spend.js'), 'utf8').split(/\r?\n/).filter((l) => l.trim() !== '');
    expect(spend.at(-1)).toBe('export { nanosOf, usdOf, isInstant, OP_ID, NANOS_PER_MICRO, PRICED_CACHE_TTLS };');
    expect(spend.filter((l) => /^export \{/.test(l))).toHaveLength(1);
  });
});
