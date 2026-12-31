// api/_utils/dailyBars/dailyBarsImportGuard.test.js
//
// Beta task 5.1 — THE NIGHTLY PRICES' OWN BOUNDARY (build prompt rules 3, 5 and 10; the founder's own row for the list
// module, ruling Q-1, sits in the research list's boundary test beside the listing).
//
// 1. Nothing outside this task's files IMPORTS the library (api/_utils/dailyBars/) or its cron, so no game job, route,
//    screen or agent reads the research list, the stored bars or the vendor file through it. An import scan of every
//    code file in the repo that mentions the name: every import, re-export, dynamic import and require, read by the
//    house parser (filmRoom/__fixtures__/jsSource.js, so an import written inside a string or a comment is not one) and
//    resolved against the file's own folder, case-insensitively (Windows resolves './DailyBars/List.js'). Out of scope
//    by design: a path assembled at run time.
// 2. The game is untouched: the rankings job, the chart's evidence sweep and the setup evaluator import none of it.
// 3. Inside the library: only constants.js names the vendor's host and only fetch.js puts the key in an address;
//    nothing reads the environment (the key is the cron's, handed down); nothing logs except run.js's two lines (the
//    run's one line of sessions, outcomes and counts; a write failure's session and error name); every collection
//    written is one of the task's own.
// 4. Rule 5, no model call and no search, over the library, the cron and the scripts: no model or search client is
//    named, and no package is imported but node's own and firebase-admin.
// Planted rows prove the scanner catches each way in.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf } from '../filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const CODE_FILE = /\.(?:[cm]?js|jsx|ts|tsx)$/;
const SKIP = new Set(['node_modules', 'dist', 'coverage', 'docs']);

const LIB = 'api/_utils/dailyBars/';
/**
 * This task's files outside the library folder: the cron and its tests, the run-stop probe, the backfill and the morning
 * count (session 2) and their tests, the emulator rows.
 */
const ALLOWED_OUTSIDE = new Set([
  'api/cron/daily-bars.js',
  'api/cron/daily-bars.test.js',
  'api/cron/daily-bars.dark.test.js',
  'scripts/daily-bars-probe.mjs',
  'scripts/daily-bars-probe.test.js',
  'scripts/daily-bars-backfill.mjs',
  'scripts/daily-bars-backfill.test.js',
  'scripts/daily-bars-count.mjs',
  'scripts/daily-bars-count.test.js',
  'scripts/experiments/card-coverage-count/source.mjs',
  'scripts/experiments/stop-room/stops.mjs',
  'test/rules/dailyBarsStore.rules.mjs',
  // Beta task 5.2 (the setup scan, pure): its one door to this library, and the row reader's own proof on the fake database.
  'api/_utils/setupScan/source.js',
  'api/_utils/setupScan/rows.test.js',
  // Beta task 3.2 (the check on a followed plan, pure): its one door to this library (the plan thread's ruling 15, 22 Dec 2026).
  'api/_utils/planChecks/source.js',
  // Beta task 5.2, session 2: the 2026 measurement's one door (hand-run, read-only, from a local file after one read).
  'scripts/experiments/setup-scan-2026/source.mjs',
  // The offline setup lab (the plan thread's prompt of 22 Dec 2026): its one door (hand-run, offline, from the measurement's
  // saved file: the two readers of that file and the facts' own functions, never the store).
  'scripts/experiments/setup-lab/source.mjs',
  // Beta task 5.3 (the fact sheet): its one door for the pure files, its one reader, its stored fixture and its stock rows.
  'api/_utils/factSheet/source.js',
  'api/_utils/factSheet/reader.js',
  'api/_utils/factSheet/__fixtures__/stored.js',
  'api/_utils/factSheet/stock.test.js',
  // Beta task 5.2, session 3: the scan's store (the nightly job's reads of the stored bars, nights and facts).
  'api/_utils/setupScan/store.js',
  // Plans from a direction, session 2: a board row's one door to the nightly facts (the founder's answer 9, 22 Dec 2026).
  'api/_utils/directionPlans/source.js',
  // The price-move wake (rule version plan-wake/2; the founder's go of 23 Dec 2026, decision A): A TEST FILE ONLY. It proves the
  // wake's pure decision on a fact made by this library's own function. No product file of the wake imports this library:
  // the job reads the stored documents by their id (planWakes.census.test.js holds that).
  'api/_utils/planWakes/moves.stored.test.js',
  // Pilot build S3 (the plan page's picture): its one door for the pure files, its one reader, and its stored fixture.
  'api/_utils/planPicture/source.js',
  'api/_utils/planPicture/reader.js',
  'api/_utils/planPicture/__fixtures__/worlds.js',
  // Pilot build S2 (offered directions): its one door for the pure files (a window of sessions, the latest final night, the
  // list's stocks and sectors) and its one reader (the nights' answers on splits, and the 12 funds' kept prices).
  'api/_utils/offeredDirections/source.js',
  'api/_utils/offeredDirections/reader.js',
  // Beta task 6.2, session 2 (the offline count of sized setups; the plan thread's go of 23 Dec 2026, P3): its one door
  // (hand-run and offline: the two readers, which read the database they are handed, here the measurement's saved file and
  // never the live store; and the facts' own functions for the 61-session window and the 20-session dollar volume).
  'scripts/experiments/trade-sizing-count/source.mjs',
  // Beta task 3.3 (the update panel): its one door (the price since following: a symbol's stored bars, a history as the
  // facts read it, the sessions back from a night, a night's split answer, the stock's sector fund and the nights' answers).
  'api/_utils/planUpdates/source.js',
]);
/** The hand-run scripts: they print to the process's stdout, the library never does. */
const SCRIPTS = ['scripts/daily-bars-probe.mjs', 'scripts/daily-bars-backfill.mjs', 'scripts/daily-bars-count.mjs'];
const isTaskFile = (p) => p.startsWith(LIB) || ALLOWED_OUTSIDE.has(p);

/** Only a file whose text mentions the name can import the library by a written path; only those are parsed. */
const MENTIONS = /daily-?bars/i;
/** Every local module a file imports (import, export-from, dynamic import, require), as repo paths; packages are skipped. */
function importsOf(file) {
  // a file inside the library can import a sibling by a bare './list.js', which names no "dailyBars": always parsed
  if (!file.path.startsWith(LIB) && !MENTIONS.test(file.text)) return [];
  return importSpecifiersOf(file.text, file.path)
    .filter((spec) => spec.startsWith('.'))
    .map((spec) => path.posix.normalize(path.posix.join(path.posix.dirname(file.path), spec.replace(/[?#].*$/s, ''))));
}
/** The library or its cron: the folder, or the cron's module with or without its extension. */
const LIBRARY_TARGET = /^api\/_utils\/dailybars(?:\/|$)|^api\/cron\/daily-bars(?:\.js)?$/i;
const LIST_TARGET = /^api\/_utils\/dailybars\/list(?:\.js)?$/i;
const offendersIn = (files) => files.filter((f) => !isTaskFile(f.path) && importsOf(f).some((t) => LIBRARY_TARGET.test(t))).map((f) => f.path);

function walk(rel, out) {
  for (const ent of readdirSync(path.join(ROOT, rel || '.'), { withFileTypes: true })) {
    if (ent.name.startsWith('.') || SKIP.has(ent.name)) continue;
    const child = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) walk(child, out);
    else if (CODE_FILE.test(ent.name)) out.push(child);
  }
  return out;
}
const FILES = walk('', []).map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') }));
const libFiles = () => FILES.filter((f) => f.path.startsWith(LIB) && !f.path.includes('/__fixtures__/') && !/\.test\.js$/.test(f.path));

describe('the boundary: only this task\'s files import the library or its cron', () => {
  it('the scan read the repo (api, src, scripts, test) and resolved imports', () => {
    expect(FILES.length).toBeGreaterThan(1000);
    for (const top of ['api/', 'src/', 'scripts/', 'test/']) expect(FILES.some((f) => f.path.startsWith(top)), top).toBe(true);
    // The scheduler guard (row F, Dec 2026) added the one guard's module to the cron's imports.
    expect(importsOf(FILES.find((f) => f.path === 'api/cron/daily-bars.js'))).toEqual(['api/_utils/firebaseAdmin.js', 'api/_utils/dailyBars/gate.js', 'api/_utils/dailyBars/run.js', 'api/_utils/cronSecretAuth.js']);
  });
  it('no file outside the task imports them', () => {
    expect(offendersIn(FILES)).toEqual([]);
  });
  it('every allowed file outside the library exists', () => {
    for (const p of ALLOWED_OUTSIDE) expect(existsSync(path.join(ROOT, p)), p).toBe(true);
  });
  it('the list module is imported by exactly these files: the library\'s night, file, reader and facts modules, their tests and fixture, the probe, the backfill and the count (a new importer, inside the library or not, is added here by name)', () => {
    const importers = FILES.filter((f) => importsOf(f).some((t) => LIST_TARGET.test(t))).map((f) => f.path).sort();
    expect(importers).toEqual([
      `${LIB}__fixtures__/bulkFile.js`, `${LIB}facts.js`, `${LIB}factsReader.js`, `${LIB}factsRun.js`, `${LIB}file.js`, `${LIB}file.test.js`,
      `${LIB}list.test.js`, `${LIB}reader.js`, `${LIB}reader.test.js`, `${LIB}run.js`, `${LIB}run.test.js`,
      'api/_utils/factSheet/source.js',
      'api/_utils/offeredDirections/source.js', // pilot build S2: the list's stocks, each one's sector, the funds and the list's version
      'api/_utils/planUpdates/source.js', // the facts a plan keeps at its follow (the plan thread's ruling 2 of 31 Dec 2026): the list's version
      'api/_utils/setupScan/source.js',
      'api/_utils/setupScan/store.js',
      'scripts/daily-bars-backfill.mjs', 'scripts/daily-bars-count.mjs', 'scripts/daily-bars-probe.mjs', 'scripts/daily-bars-probe.test.js',
      'scripts/experiments/card-coverage-count/source.mjs',
      'scripts/experiments/setup-scan-2026/source.mjs',
    ]);
    // planted: a new library file importing its sibling by a bare path, with no "dailyBars" anywhere in its text
    const planted = { path: `${LIB}zzFeed.js`, text: "import { LIST_STOCKS } from './list.js';\nexport const n = LIST_STOCKS.length;\n" };
    expect(importsOf(planted).some((t) => LIST_TARGET.test(t))).toBe(true);
  });
});

describe('the scanner catches each way in (planted)', () => {
  it.each([
    ['a route importing the list', 'api/stocks/x.js', "import { LIST_STOCKS } from '../_utils/dailyBars/list.js';"],
    ['a cron dynamically importing the store', 'api/cron/zz.js', "const s = await import('../_utils/dailyBars/store.js');"],
    ['a screen importing the run', 'src/components/x.jsx', "import { runDailyBars } from '../../api/_utils/dailyBars/run.js';"],
    ['a case variant (Windows resolves it)', 'src/g.ts', "import x from '../api/_utils/DailyBars/List.js';"],
    ['a path without its extension', 'api/agent/z.js', "import { KEPT_SYMBOLS } from '../_utils/dailyBars/list';"],
    ['an agent importing the fixtures', 'api/agent/y.js', "import { bulkFile } from '../_utils/dailyBars/__fixtures__/bulkFile.js';"],
    ['a re-export', 'api/_utils/zz.js', "export * from './dailyBars/run.js';"],
    ['a require', 'api/zz.cjs', "const r = require('./_utils/dailyBars/fetch');"],
    ['a side-effect import', 'src/zz.js', "import '../api/_utils/dailyBars/gate.js';"],
    ['an importer of the cron', 'api/cron/other.js', "import handler from './daily-bars.js';"],
    ['an importer of the cron without its extension', 'api/cron/other2.js', "const h = await import('./daily-bars');"],
    ['the game\'s rankings job importing the library', 'api/cron/compute-rankings.js', "import { KEPT_SYMBOLS } from '../_utils/dailyBars/list.js';"],
    ['a hand-run script that is not the task\'s', 'scripts/zz-readout.mjs', "import { runDailyBars } from '../api/_utils/dailyBars/run.js';"],
  ])('%s', (_name, p, text) => {
    expect(offendersIn([{ path: p, text }])).toEqual([p]);
  });
  it.each([
    ['the setup evaluator\'s own daily-bars adapter (a different module)', 'api/x.js', "import { buildDailyEvidence } from './setupEvaluator/dailyBarsAdapter.js';"],
    ['a path written in a list, not imported (the research list\'s boundary test)', 'api/_utils/zz.test.js', "const ALLOWED = new Set(['api/_utils/dailyBars/list.js']);"],
    ['a mention in a comment', 'src/config/zz.js', '// the cron api/cron/daily-bars.js reads this'],
    ['a package of the same name', 'api/zz.js', "import x from 'dailyBars/list';"],
    ['an import written inside a string (a planted row of another guard)', 'api/_utils/zz.test.js', "const row = \"import { LIST_STOCKS } from '../_utils/dailyBars/list.js';\";"],
  ])('%s is not an import of the library', (_name, p, text) => {
    expect(offendersIn([{ path: p, text }])).toEqual([]);
  });
});

describe('the game is untouched (rule 3)', () => {
  // The evidence store's own folder is left out by name (its import guard forbids naming it); the repo-wide scan above covers it.
  const GAME = ['api/cron/compute-rankings.js', 'api/cron/setup-evidence-sweep.js', 'api/_utils/setupEvaluator/', 'api/_utils/setupEvidenceSweep/', 'api/_utils/rankingConfig.js'];
  it('the rankings job, the evidence sweep and the setup evaluator neither import nor name any of it', () => {
    const game = FILES.filter((f) => GAME.some((g) => f.path === g || (g.endsWith('/') && f.path.startsWith(g))));
    expect(game.length).toBeGreaterThan(20);
    expect(offendersIn(game)).toEqual([]);
    expect(game.filter((f) => /dailyBars\/|cron\/daily-bars|dailyBarFiles|dailyBarNights|dailyRiskFacts|DAILY_BARS_ENABLED/i.test(f.text)).map((f) => f.path)).toEqual([]);
  });
});

describe('inside the library (rules 5 and 10)', () => {
  // the task's code that runs: the library, the cron and the three scripts (their tests excluded)
  const taskCode = () => [...libFiles(), ...FILES.filter((f) => f.path === 'api/cron/daily-bars.js' || SCRIPTS.includes(f.path))];
  it('only constants.js names the vendor\'s host; only fetch.js reads it and builds the key into an address', () => {
    expect(libFiles().filter((f) => /eodhd\.com/i.test(f.text)).map((f) => f.path)).toEqual(['api/_utils/dailyBars/constants.js']);
    expect(FILES.find((f) => f.path === `${LIB}fetch.js`).text).toMatch(/VENDOR_BASE/);
    expect(libFiles().filter((f) => /\bapi_token\b/.test(f.text)).map((f) => f.path)).toEqual([`${LIB}fetch.js`]);
  });
  it('nothing in the library reads the environment: the key is the cron\'s, handed down', () => {
    expect(libFiles().filter((f) => /process\.env|import\.meta\.env/.test(f.text)).map((f) => f.path)).toEqual([]);
  });
  it('the library logs in run.js only: the run\'s one line (sessions, outcomes, counts) and a write failure\'s session and error name (stocks, or splits)', () => {
    const logs = libFiles().flatMap((f) => [...f.text.matchAll(/console\.(\w+)\(([^\n]*)/g)].map((m) => [f.path, m[1], m[2]]));
    // nothing writes to the process's streams directly, around the census
    expect(taskCode().filter((f) => /process\s*\.\s*(?:stdout|stderr)|\bwriteSync\s*\(\s*[12]\b/.test(f.text) && !SCRIPTS.includes(f.path)).map((f) => f.path)).toEqual([]);
    expect(logs).toEqual([
      [`${LIB}run.js`, 'log', '`${LOG_PREFIX} run ${JSON.stringify({ status: summary.status, target: summary.target, downloads: summary.downloads, nights, facts })}`);'],
      [`${LIB}run.js`, 'error', "`${LOG_PREFIX} stock writes failed`, JSON.stringify({ session, name: String(err?.name ?? 'Error').slice(0, 40) }));"],
      [`${LIB}run.js`, 'error', "`${LOG_PREFIX} split writes failed`, JSON.stringify({ session, name: String(err?.name ?? 'Error').slice(0, 40) }));"],
    ]);
    // the run line's nights and facts carry only these fields
    expect(FILES.find((f) => f.path === `${LIB}run.js`).text).toContain('const nights = summary.nights.map((n) => ({ session: n.session, outcome: n.outcome, reason: n.reason ?? null, bars: n.bars ?? null, lacked: n.lacked ?? null }));');
    expect(FILES.find((f) => f.path === `${LIB}run.js`).text).toContain('const facts = (summary.facts ?? []).map((n) => ({ session: n.session, outcome: n.outcome, reason: n.reason ?? null }));');
  });
  it('the cron reads the vendor key in one place: inside the handler, after the switch is checked', () => {
    const text = FILES.find((f) => f.path === 'api/cron/daily-bars.js').text;
    const reads = [...text.matchAll(/EODHD_API_KEY/g)].map((m) => m.index);
    const handlerAt = text.indexOf('export default async function handler(');
    const switchAt = text.indexOf('if (!dailyBarsFlagOn()) return res.status(200).json({ skipped: true });');
    expect(reads).toHaveLength(1);
    expect(handlerAt).toBeGreaterThan(-1);
    expect(switchAt).toBeGreaterThan(handlerAt);
    expect(reads[0]).toBeGreaterThan(switchAt);
  });
  it('no model call and no search: no model or search client is named, in the library, the cron or the scripts', () => {
    const CLIENTS = /anthropic|openai|@google\/genai|gemini|exa\.ai|perplexity|tavily|serpapi|claudeClient|callModel/i;
    expect(taskCode()).toHaveLength(libFiles().length + 4);
    expect(taskCode().filter((f) => CLIENTS.test(f.text)).map((f) => f.path)).toEqual([]);
  });
  it('no package is imported by the library, the cron or the scripts but node\'s own and firebase-admin', () => {
    const PACKAGES_ALLOWED = /^(?:node:|firebase-admin(?:\/|$))/;
    const bare = taskCode().flatMap((f) => importSpecifiersOf(f.text, f.path).filter((sp) => !sp.startsWith('.') && !sp.startsWith('/')).map((sp) => [f.path, sp]));
    expect(bare.filter(([, sp]) => !PACKAGES_ALLOWED.test(sp))).toEqual([]);
    // planted: a model client added to the cron or the probe is caught
    for (const planted of ["import Anthropic from '@anthropic-ai/sdk';", "const { default: OpenAI } = await import('openai');"]) {
      expect(importSpecifiersOf(planted, 'api/cron/daily-bars.js').filter((sp) => !PACKAGES_ALLOWED.test(sp))).toHaveLength(1);
    }
  });
  it('every collection the library names is one of the task\'s own', () => {
    const named = libFiles().flatMap((f) => [...f.text.matchAll(/collection\(\s*'([^']+)'/g)].map((m) => m[1]));
    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((c) => !['dailyBarFiles', 'dailyBars', 'dailyBarNights', 'dailyRiskFacts', 'dailySplitFiles'].includes(c))).toEqual([]);
  });
});
