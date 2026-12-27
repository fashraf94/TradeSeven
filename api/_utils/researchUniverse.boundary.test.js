// api/_utils/researchUniverse.boundary.test.js
//
// Research universe Build 1: THE OFF SWITCH (build prompt sections 3.3 and 4). Nothing outside the two new modules
// and their tests imports researchUniverse.js or researchDirectory.js, so no game read, rank, pin, Wire hash,
// scheduled job or client bundle can reach them. When a later build connects one surface, it adds that file here
// on purpose, in its own commit.
//
// The scan is a plain, case-insensitive NAME scan of the path and text of every code file in the repo (api/ and src/,
// which the build prompt names, and also scripts/, the other code folders and the root config files such as
// vite.config.js, which could put the directory into the client bundle), with no comment stripping: a mention
// anywhere fails, which fails closed. Case-insensitive because Windows resolves './ResearchUniverse.js' to
// researchUniverse.js. The names include the generator's (build-research-directory), so nothing imports its fetch
// and writer either. Skipped: dot-folders (other sessions' worktrees live under .claude/), node_modules, build
// output and docs/. Out of scope by design: a path assembled at run time from pieces (no honest import does that).
//
// Build 2 (build prompt section 5.7) adds two more names, each with its own allowed files:
//   - the fetch module, api/_utils/researchMeasures.js: researchUniverse.js and it may be named only by each other, the
//     hand-run script (scripts/research-stock.mjs) and their tests;
//   - the per-stock math, api/_utils/stockMeasures.js: named only by the rankings job (compute-rankings.js), the
//     research modules and their tests.
// Any other file naming one fails.
//
// Build 3b (Work an idea accepts research companies; build prompt section 9) adds EXACTLY these importers, each named
// below in its own set: the session's universe (sharedResearch/sessionUniverse.js: the research list, the directory's
// names for the lookup), the research rows (sharedResearch/researchRows.js: the research list and the fetch module), the
// equip route's guard (api/agent/equip-watchlist.js: isResearchStock, RU-18), and their tests. The switch's own name,
// SHARED_RESEARCH_UNIVERSE_MODE(S), contains "RESEARCH_UNIVERSE": it is set aside before the scan, so a file that names
// only the switch (the flag module, its pin, the flag guard's note, a route test's mock) passes, and any other mention in
// the same file still fails (a planted row proves it).
//
// The research form (beta task 1.2, slice A) adds EXACTLY these three: the form's rules
// (sharedResearch/form.js: researchNameOf, so a ticker-shaped word that is a research company is read as one),
// reached only by the research route's form action behind SHARED_RESEARCH_FORM_MODE; the form's test (the directory's
// names); and the exam's one read-only market snapshot (scripts/experiments/.../fetchMarketSnapshot.mjs: the
// directory's symbols, so research stocks have a close and an earnings date).
//
// Beta task 1.3 (the wider stock list for invited players; the founder's ruling 5) adds EXACTLY this one: the exam's
// report (scripts/experiments/.../report.mjs: researchNameOf, so a research company on a form's lines prints with its
// name, as a game company does). A read-only script of the exam; no route, job or screen imports it.
//
// Beta task 5.1 (the nightly prices; the founder's ruling Q-1 of 16 Dec 2026) adds EXACTLY these two: the nightly
// list module (api/_utils/dailyBars/list.js: the directory's symbols and each stock's sector, through
// researchSectorOf) and its test. THIS IS THE FIRST SCHEDULED READER OF THE RESEARCH LIST: a nightly job
// (api/cron/daily-bars.js, dark behind DAILY_BARS_ENABLED) keeps the vendor's daily prices for the list's stocks and,
// from session 2, their risk facts, and NOTHING ELSE: no rank, no pin, no Wire hash, no screen, no agent. No game job
// and no agent reads the list through it. Two guards keep that: the founder's row below fails when any file but the
// task's files NAMED in DAILY_LIST_NAMERS names the list module by its path; and the library's own guard
// (api/_utils/dailyBars/dailyBarsImportGuard.test.js) fails when any file outside the task imports ANY file of the
// library, so a reach through the nightly run is caught there, and it pins the list module's importers by name, so a
// new library file importing it by a bare './list.js' (which names no folder) is caught there too. The run stop 1 probe (scripts/daily-bars-probe.mjs: run
// by hand, read-only, never scheduled) also reads the list through the module. Session 2 adds, in their own commit, the
// backfill (scripts/daily-bars-backfill.mjs: run by hand once, after the founder's go at run stop 2, into the same
// store) and the morning count (scripts/daily-bars-count.mjs: run by hand, read-only), each naming the list module;
// their tests do not.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as rankingConfig from './rankingConfig.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CODE_FILE = /\.(?:[cm]?js|jsx|ts|tsx)$/;
const SKIP = new Set(['node_modules', 'dist', 'coverage', 'docs']);
const NAMES = /research[-_]?(?:universe|directory)/i;

/** The two modules and their tests, the generator that writes the directory and its test, and the generator's corrections list and its test (Build 2): the only files that may name them. */
const ALLOWED = new Set([
  'api/_utils/researchUniverse.js',
  'api/_utils/researchDirectory.js',
  'api/_utils/researchUniverse.test.js',
  'api/_utils/researchDirectory.test.js',
  'api/_utils/researchUniverse.boundary.test.js',
  'api/_utils/researchUniverse.precedence.test.js',
  // Beta task 5.3 (the fact sheet): its one door reads a listed company's name; its import guard names that door's modules.
  'api/_utils/factSheet/source.js',
  'api/_utils/factSheet/factSheetImportGuard.test.js',
  // Monitoring in tabs, the server half (ruling 10 of 25 Dec 2026): the update panel's one door reads a listed company's
  // industry; its import guard names that door's modules.
  'api/_utils/planUpdates/source.js',
  'api/_utils/planUpdates/planUpdatesImportGuard.test.js',
  'scripts/build-research-directory.mjs',
  'scripts/build-research-directory.test.js',
  'scripts/research-directory-corrections.mjs',
  'scripts/research-directory-corrections.test.js',
  // Build 2: the fetch module imports researchUniverse.js; its test reads the research sector.
  'api/_utils/researchMeasures.js',
  'api/_utils/researchMeasures.test.js',
  'api/_utils/researchMeasures.precedence.test.js',
  // Build 3b: the session's universe, the research rows, the equip route's guard, and their tests.
  'api/_utils/sharedResearch/sessionUniverse.js',
  'api/_utils/sharedResearch/sessionUniverse.test.js',
  'api/_utils/sharedResearch/everydayNames.test.js',
  'api/_utils/sharedResearch/researchRows.js',
  'api/_utils/sharedResearch/researchRows.test.js',
  'api/forge/shared-research.research.route.test.js',
  'api/agent/equip-watchlist.js',
  'api/agent/equip-watchlist.researchOnly.test.js',
  // The research form (slice A): the form's rules, its test, and the exam's market snapshot.
  'api/_utils/sharedResearch/form.js',
  'api/_utils/sharedResearch/form.test.js',
  'scripts/experiments/agent-evals/e2-research-exam/fetchMarketSnapshot.mjs',
  // Beta task 1.3: the exam's report names a research company on a form's lines (the founder's ruling 5).
  'scripts/experiments/agent-evals/e2-research-exam/report.mjs',
  // Beta task 5.1 (ruling Q-1): the nightly prices' list, the first scheduled reader of the research list, and its test.
  'api/_utils/dailyBars/list.js',
  'api/_utils/dailyBars/list.test.js',
]);

/** Build 3b: the switch's own name, set aside before the scan (see the header). */
const SWITCH_NAME = /\bSHARED_RESEARCH_UNIVERSE_MODES?\b/g;

/** Build 2: the fetch module. Named only by itself, the hand-run script, their tests and this file. */
const FETCH_NAMES = /research[-_]?measures|research-stock\.(?:m?js|test)/i;
const FETCH_ALLOWED = new Set([
  'api/_utils/researchMeasures.js',
  'api/_utils/researchMeasures.test.js',
  'api/_utils/researchMeasures.precedence.test.js',
  'scripts/research-stock.mjs',
  'scripts/research-stock.test.js',
  'api/_utils/researchUniverse.boundary.test.js',
  // Build 3b: the research rows fetch and read a research company's numbers; their tests and the route's research rows.
  'api/_utils/sharedResearch/researchRows.js',
  'api/_utils/sharedResearch/researchRows.test.js',
  'api/forge/shared-research.research.route.test.js',
]);

/** Build 2: the per-stock math. Named only by the rankings job, the research modules and their tests, and this file. */
const MEASURES_NAMES = /stock[-_]?measures/i;
const MEASURES_ALLOWED = new Set([
  'api/_utils/stockMeasures.js',
  'api/_utils/stockMeasures.test.js',
  'api/cron/compute-rankings.js',
  'api/cron/compute-rankings.measuresGolden.test.js',
  'api/cron/compute-rankings.beatRateSource.test.js',
  'api/_utils/__fixtures__/stockMeasuresGoldenInputs.js',
  'api/_utils/researchMeasures.js',
  'api/_utils/researchMeasures.test.js',
  'scripts/research-stock.mjs',
  'scripts/research-stock.test.js',
  'api/_utils/researchUniverse.boundary.test.js',
]);

/**
 * Beta task 5.1 (ruling Q-1): the nightly list module, named only by these files, each by name (a new file of the task
 * that names it is added here in its own commit, as session 2's backfill will be).
 */
const DAILY_LIST_NAMES = /dailyBars[\\/]list\b/i;
const DAILY_LIST_NAMERS = new Set([
  'api/_utils/dailyBars/list.js', // the module
  'api/_utils/dailyBars/list.test.js',
  'api/_utils/dailyBars/dailyBarsImportGuard.test.js', // the library's guard pins who imports it
  'scripts/daily-bars-probe.mjs', // run stop 1's probe: hand-run, read-only
  'scripts/daily-bars-probe.test.js',
  'scripts/daily-bars-backfill.mjs', // session 2's backfill: hand-run once, at run stop 2
  'scripts/daily-bars-count.mjs', // session 2's morning count: hand-run, read-only
  'scripts/experiments/card-coverage-count/source.mjs',
  'scripts/experiments/setup-scan-2026/source.mjs', // beta task 5.2, session 2: the 2026 measurement's one door (hand-run, read-only)
  'api/_utils/setupScan/source.js', // beta task 5.2: the setup scan's one door to the nightly prices (each stock's sector and fund, the list's version)
  'api/_utils/factSheet/source.js', // beta task 5.3: the fact sheet's one door (what is listed, each stock's sector fund, the list's version)
  'api/_utils/setupScan/store.js', // beta task 5.2, session 3: the nightly job's list of stocks
  'api/_utils/offeredDirections/source.js', // pilot build S2 (offered directions): its one door (the list's stocks, each one's sector, the funds, the list's version)
  'api/_utils/researchUniverse.boundary.test.js', // this file
]);
const dailyListOffendersIn = (files) => files.filter((f) => (DAILY_LIST_NAMES.test(f.path) || DAILY_LIST_NAMES.test(f.text)) && !DAILY_LIST_NAMERS.has(f.path)).map((f) => f.path);

function walk(rel, out) {
  for (const ent of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
    if (ent.name.startsWith('.') || SKIP.has(ent.name)) continue;
    const child = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) walk(child, out);
    else if (CODE_FILE.test(ent.name)) out.push(child);
  }
  return out;
}

/** Files (repo-relative path, text) that name either module and are not allowed to. The switch's own name is set aside (Build 3b). */
function offendersIn(files, allowed = ALLOWED, names = NAMES) {
  return files.filter((f) => (names.test(f.path) || names.test(f.text.replace(SWITCH_NAME, ''))) && !allowed.has(f.path)).map((f) => f.path);
}

describe('Build 2: the scanner catches every way of reaching the fetch module and the per-stock math (planted)', () => {
  it.each([
    ['a route importing the fetch module', 'api/stocks/research.js', "import { fetchResearchStock } from '../_utils/researchMeasures.js';", FETCH_ALLOWED, FETCH_NAMES],
    ['a cron importing the fetch module', 'api/cron/zz-research.js', "const m = await import('../_utils/researchMeasures.js');", FETCH_ALLOWED, FETCH_NAMES],
    ['a screen importing the fetch module', 'src/components/Research/x.jsx', "import { readResearchStock } from '../../../api/_utils/researchMeasures';", FETCH_ALLOWED, FETCH_NAMES],
    ['a case variant of the fetch module', 'src/g.ts', "import x from '../api/_utils/ResearchMeasures.js';", FETCH_ALLOWED, FETCH_NAMES],
    ['an importer of the hand-run script', 'api/cron/zz2.js', "import { runCli } from '../../scripts/research-stock.mjs';", FETCH_ALLOWED, FETCH_NAMES],
    ['a game module importing the per-stock math', 'api/cron/compute-estimates.js', "import { extractMetrics } from '../_utils/stockMeasures.js';", MEASURES_ALLOWED, MEASURES_NAMES],
    ['a screen importing the per-stock math', 'src/components/x.jsx', "import { getQuarterlyTTM } from '../../api/_utils/stockMeasures';", MEASURES_ALLOWED, MEASURES_NAMES],
    ['a file named for the per-stock math', 'api/_utils/stock_measures_copy.js', 'export const X = 1;', MEASURES_ALLOWED, MEASURES_NAMES],
  ])('%s', (_title, p, text, allowed, names) => {
    expect(offendersIn([{ path: p, text }], allowed, names)).toEqual([p]);
  });
  it('passes the allowed files', () => {
    expect(offendersIn([...FETCH_ALLOWED].map((p) => ({ path: p, text: "import './researchMeasures.js';" })), FETCH_ALLOWED, FETCH_NAMES)).toEqual([]);
    expect(offendersIn([...MEASURES_ALLOWED].map((p) => ({ path: p, text: "import './stockMeasures.js';" })), MEASURES_ALLOWED, MEASURES_NAMES)).toEqual([]);
  });
  it('the rankings job may import the per-stock math but never the fetch module or the research list', () => {
    expect(MEASURES_ALLOWED.has('api/cron/compute-rankings.js')).toBe(true);
    expect(FETCH_ALLOWED.has('api/cron/compute-rankings.js')).toBe(false);
    expect(ALLOWED.has('api/cron/compute-rankings.js')).toBe(false);
  });
});

describe('the scanner catches every way of reaching the modules (planted)', () => {
  it.each([
    ['a static import', 'src/a.js', "import { researchUniverse } from '../api/_utils/researchUniverse.js';"],
    ['a dynamic import', 'api/b.js', "const m = await import('./_utils/researchDirectory.js');"],
    ['a re-export', 'api/_utils/c.js', "export * from './researchUniverse.js';"],
    ['a require', 'api/d.cjs', "const d = require('./_utils/researchDirectory');"],
    ['a path without its extension', 'src/e.jsx', "import { isResearchStock } from '../api/_utils/researchUniverse';"],
    ['a case variant (Windows resolves it)', 'src/f.ts', "import x from '../api/_utils/ResearchDirectory.js';"],
    ['a mention in a comment (fails closed)', 'api/g.mjs', '// later: wire researchUniverse here'],
    ['a file named for it (a copy is not an import, but it is not the off switch either)', 'src/data/researchDirectoryCopy.js', 'export const X = 1;'],
    ['an allowed file name at another path', 'src/researchUniverse.js', 'export const X = 1;'],
    ['a root config file putting the directory in the client bundle', 'vite.config.js', "import { RESEARCH_DIRECTORY } from './api/_utils/researchDirectory.js';"],
    ['a hand-run script', 'scripts/zz-readout.mjs', "import { researchUniverse } from '../api/_utils/researchUniverse.js';"],
    ['an importer of the generator (its graph holds the EODHD fetch and the writer)', 'api/cron/zz.js', "import { houseSpelling } from '../../scripts/build-research-directory.mjs';"],
    ['a hyphenated or underscored file name', 'src/data/research_directory.js', 'export const X = 1;'],
  ])('%s', (_title, p, text) => {
    expect(offendersIn([{ path: p, text }])).toEqual([p]);
  });
  it('passes a clean file and the allowed files', () => {
    const files = [{ path: 'src/clean.js', text: "import { ALL_TICKERS } from '../api/_utils/rankingConfig.js';" },
      ...[...ALLOWED].map((p) => ({ path: p, text: "import './researchUniverse.js'; import './researchDirectory.js';" }))];
    expect(offendersIn(files)).toEqual([]);
  });
});

describe('Build 3b: the name of the switch is set aside, and nothing else', () => {
  it('a file that names only the switch passes', () => {
    expect(offendersIn([{ path: 'src/config/x.js', text: "export const SHARED_RESEARCH_UNIVERSE_MODE = 'off'; export const SHARED_RESEARCH_UNIVERSE_MODES = [];" }])).toEqual([]);
  });
  it.each([
    ['the switch and an import of the research list', "import { SHARED_RESEARCH_UNIVERSE_MODE } from './flags.js';\nimport { isResearchStock } from './researchUniverse.js';"],
    ['the switch and a mention in a comment', '// SHARED_RESEARCH_UNIVERSE_MODE gates researchDirectory here'],
    ['a longer name that only starts like the switch', 'const SHARED_RESEARCH_UNIVERSE_MODE_COPY = 1;'],
    ['the research list spelled in lower case', 'const research_universe = 1;'],
  ])('%s still fails', (_t, text) => {
    expect(offendersIn([{ path: 'api/zz.js', text }])).toEqual(['api/zz.js']);
  });
  it('the new importers are allowed by name, and nothing else in their folders is', () => {
    for (const p of ['api/_utils/sharedResearch/sessionUniverse.js', 'api/_utils/sharedResearch/researchRows.js', 'api/agent/equip-watchlist.js']) expect(ALLOWED.has(p)).toBe(true);
    expect(FETCH_ALLOWED.has('api/_utils/sharedResearch/researchRows.js')).toBe(true);
    for (const p of ['api/forge/shared-research.js', 'api/_utils/sharedResearch/store.js', 'api/_utils/sharedResearch/companies.js', 'api/agent/unequip-watchlist.js']) {
      expect(ALLOWED.has(p), p).toBe(false);
      expect(FETCH_ALLOWED.has(p), p).toBe(false);
    }
  });
});

describe('nothing outside the two modules and their tests names them', () => {
  const files = walk('', []);
  it('scans every code file in the repo: api/, src/, scripts/, the other code folders and the root config files', () => {
    expect(files.length).toBeGreaterThan(4000);
    for (const p of ['api/_utils/rankingConfig.js', 'src/App.jsx', 'api/_utils/wireGenerationSurface.js', 'api/cron/compute-rankings.js',
      'scripts/fetch-ticker-industries.js', 'scripts/build-research-directory.mjs', 'vite.config.js', 'tailwind.config.js', 'vitest.config.js']) {
      expect(files).toContain(p);
    }
    expect(files.some((p) => p.startsWith('.') || p.includes('/.') || p.includes('node_modules/'))).toBe(false);
  });
  it('every allowed file exists (no stale allowance)', () => {
    for (const p of [...ALLOWED, ...FETCH_ALLOWED, ...MEASURES_ALLOWED]) expect(existsSync(path.join(ROOT, p))).toBe(true);
  });
  // Read at collection time, outside any row's timeout (about 2 seconds for ~3,000 files on a quiet machine).
  const scanned = files.map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') }));
  it('finds no other file naming researchUniverse or researchDirectory', () => {
    expect(offendersIn(scanned)).toEqual([]);
  });
  it('Build 2: finds no other file naming the fetch module or the hand-run script', () => {
    expect(offendersIn(scanned, FETCH_ALLOWED, FETCH_NAMES)).toEqual([]);
  });
  it('Build 2: finds no other file naming the per-stock math (the rankings job and the research modules only)', () => {
    expect(offendersIn(scanned, MEASURES_ALLOWED, MEASURES_NAMES)).toEqual([]);
  });
  it('Beta task 5.1 (ruling Q-1, the founder\'s row): nothing outside the task\'s files imports the nightly list module', () => {
    expect(dailyListOffendersIn(scanned)).toEqual([]);
    // alive: every named file is scanned and names the module, so the row sees what it guards
    expect(scanned.filter((f) => DAILY_LIST_NAMES.test(f.text)).map((f) => f.path).sort()).toEqual([...DAILY_LIST_NAMERS].sort());
  });
});

describe('Beta task 5.1 (ruling Q-1): the nightly list module\'s row catches each way in (planted)', () => {
  it.each([
    ['a game job importing it', 'api/cron/compute-rankings.js', "import { LIST_STOCKS } from '../_utils/dailyBars/list.js';"],
    ['an agent importing it', 'api/agent/zz.js', "const m = await import('../_utils/dailyBars/list.js');"],
    ['a screen importing it without its extension', 'src/components/zz.jsx', "import { KEPT_SYMBOLS } from '../../api/_utils/dailyBars/list';"],
    ['a case variant (Windows resolves it)', 'api/zz.js', "import x from './_utils/DailyBars/List.js';"],
    ['a require', 'api/zz.cjs', "const l = require('./_utils/dailyBars/list');"],
    ['a script that is not the task\'s', 'scripts/zz-readout.mjs', "import { LIST_STOCKS } from '../api/_utils/dailyBars/list.js';"],
    ['a new script that looks like the task\'s but is not named', 'scripts/daily-bars-agent-feed.mjs', "import { LIST_STOCKS } from '../api/_utils/dailyBars/list.js';"],
    ['a new cron file beside the task\'s cron', 'api/cron/daily-bars.agent.js', "import { LIST_STOCKS } from '../_utils/dailyBars/list.js';"],
    // a bare './list.js' from a new library file names no folder: the library's guard pins those importers by name
    ['a new file inside the library naming it by its folder', 'api/_utils/dailyBars/agentFeed.js', "import { LIST_STOCKS } from '../dailyBars/list.js';"],
  ])('%s', (_title, p, text) => {
    expect(dailyListOffendersIn([{ path: p, text }])).toEqual([p]);
  });
  it('passes the named files, and only them', () => {
    expect(dailyListOffendersIn([...DAILY_LIST_NAMERS].map((p) => ({ path: p, text: "import { LIST_STOCKS } from './dailyBars/list.js';" })))).toEqual([]);
  });
  it('the list module and its test are listed by name, and no other file of the task is', () => {
    expect(ALLOWED.has('api/_utils/dailyBars/list.js')).toBe(true);
    expect(ALLOWED.has('api/_utils/dailyBars/list.test.js')).toBe(true);
    expect([...ALLOWED].filter((p) => /dailyBars|daily-bars/i.test(p))).toEqual(['api/_utils/dailyBars/list.js', 'api/_utils/dailyBars/list.test.js']);
  });
});

describe('loading the accessor leaves the game list as it was', () => {
  const snapshot = () => JSON.stringify(
    Object.keys(rankingConfig).sort().map((k) => [k, typeof rankingConfig[k] === 'function' ? String(rankingConfig[k]) : rankingConfig[k]]),
    (_k, v) => (v instanceof Set ? [...v] : v),
  );
  it('every rankingConfig export is unchanged after researchUniverse.js loads, and the 228 are still 228', async () => {
    const before = snapshot();
    const mod = await import('./researchUniverse.js');
    expect(mod.researchUniverse.has('GLW')).toBe(true);
    expect(snapshot()).toBe(before);
    expect(rankingConfig.ALL_TICKERS.length).toBe(228);
    expect(rankingConfig.ALL_TICKERS).not.toContain('GLW');
    expect(Object.hasOwn(rankingConfig.TICKER_TO_SECTOR, 'GLW')).toBe(false);
  });
});
