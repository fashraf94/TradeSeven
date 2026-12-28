// api/_utils/factSheet/factSheetImportGuard.test.js
//
// Beta task 5.3 — THE FOLDER'S BOUNDARY, read from the source by the house parser: what it may import, that only reader.js
// takes a database, that nothing writes, and that nothing in the app uses it yet (the prompt's section 3). A later task
// that connects it adds its own file here.

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

// It reads the whole tree: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 15_000 });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/factSheet/';
const slash = (p) => p.replaceAll('\\', '/');
const FILES = ['api', 'src', 'scripts', 'test'].flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f) && !f.includes('node_modules/') && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const textOf = (path) => FILES.find((f) => f.path === path)?.text ?? readFileSync(join(ROOT, path), 'utf8');
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s)) : s));
const product = FILES.filter((f) => f.path.startsWith(LIB) && !/\.test\.\w+$/.test(f.path) && !f.path.includes('/__fixtures__/'));
const own = (name) => product.find((f) => f.path === `${LIB}${name}`);
const code = (name) => stripComments(own(name).text, 'a file of the fact sheet');

/** Every module a file loads, and every module those load. */
function reachedBy(start) {
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    if (!/\.(?:js|jsx|mjs)$/.test(path) || !existsSync(join(ROOT, path))) return;
    for (const p of importsOf({ path, text: textOf(path) })) walk(existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile() ? p : existsSync(join(ROOT, `${p}.js`)) ? `${p}.js` : p);
  };
  walk(start);
  return seen;
}

describe('the fact sheet\'s boundary', () => {
  it('the folder holds these files, and none of them loads a module it does not name', () => {
    expect(product.map((f) => f.path.slice(LIB.length)).sort()).toEqual(['build.js', 'forReader.js', 'model.js', 'reader.js', 'source.js']);
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    expect(FILES.length).toBeGreaterThan(1500);
  });
  it('the shape and the readers\' cut import nothing outside the folder; the builder goes through one door', () => {
    expect(importsOf(own('model.js'))).toEqual([]);
    expect(importsOf(own('forReader.js'))).toEqual([`${LIB}model.js`]);
    expect(importsOf(own('build.js')).sort()).toEqual([`${LIB}model.js`, `${LIB}source.js`]);
  });
  it('the door names these modules, and passes on these pure functions and constants: no reader, no store, no run', async () => {
    expect(importsOf(own('source.js')).sort()).toEqual([
      'api/_utils/corporateActionsNotTrusted.js', ...['constants', 'facts', 'list', 'splits'].map((n) => `api/_utils/dailyBars/${n}.js`),
      ...['earnings', 'model', 'requests', 'rules'].map((n) => `api/_utils/planWakes/${n}.js`), 'api/_utils/rankingConfig.js', 'api/_utils/researchUniverse.js',
      'api/_utils/setupEvaluator/volumePolicy.js', 'api/_utils/sharedResearch/gameCompanyNames.js', 'api/_utils/sharedResearch/session.js',
    ].sort());
    expect(Object.keys(await import('./source.js')).sort()).toEqual([
      'ALL_TICKERS', 'CHECK_REQUEST_RECENT_MAX', 'CORPORATE_ACTIONS_NOT_TRUSTED', 'EARNINGS_AHEAD_SESSIONS', 'FACT_NAMES', 'FIRST_SESSION', 'FROM_CODE', 'FUND_FACTS',
      'GAME_COMPANY_NAMES', 'GAME_LIST_ON', 'GAME_NAMES_ON', 'HEADS_UP_SESSIONS', 'NOT_TRUSTED_VERSION', 'SECTOR_FUNDS', 'STOCK_UNIVERSE', 'WAKE_STATES', 'classifyVolume',
      'earningsUnknownReasonOf', 'etDateOf', 'isIsoDay', 'kindOf', 'listRecord', 'planMadeSessionOf', 'researchNameOf', 'sectorFundOf', 'sessionAheadOf', 'sessionOf', 'sessionsBack',
      'splitAnswerAt', 'wakeIdOf', 'windowOf',
    ]);
  });
  it('only reader.js takes a database, through the readers of the nightly prices and of the wakes', () => {
    expect(importsOf(own('reader.js')).sort()).toEqual([
      ...['factsReader', 'factsRun'].map((n) => `api/_utils/dailyBars/${n}.js`), `${LIB}build.js`, `${LIB}source.js`, ...['reader', 'store'].map((n) => `api/_utils/planWakes/${n}.js`),
    ].sort());
    // by name: a store module also holds writers, and none of them may come through
    expect([...code('reader.js').matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\.\/([^']*)'/g)].map(([, names, from]) => [from, names.split(',').map((n) => n.trim()).filter(Boolean)])).toEqual([
      ['dailyBars/factsReader.js', ['readFacts']], ['dailyBars/factsRun.js', ['readHistories', 'readNightAnswers']],
      ['planWakes/reader.js', ['readWokenPlansOf']], ['planWakes/store.js', ['checkRequestRefOf', 'readNight', 'readWakesByIds']],
    ]);
    expect(product.filter((f) => /\bdb\b/.test(code(f.path.slice(LIB.length)))).map((f) => f.path)).toEqual([`${LIB}reader.js`]);
    // a file that waits for nothing reads no store, whatever its arguments are called
    expect(product.filter((f) => /\basync\b|\bawait\b|\bPromise\b|\.then\b/.test(code(f.path.slice(LIB.length)))).map((f) => f.path)).toEqual([`${LIB}reader.js`]);
  });
  it('the pure files name no module that takes a database, and reach one only through two files that are pure themselves (5.1\'s facts and 3.1\'s rules)', () => {
    const takesOne = (paths) => [...paths].filter((p) => p.startsWith('firebase') || (/^(?:api|src)\/.*\.(?:js|jsx|mjs)$/.test(p) && /getFirestore|firebase-admin|\bdb\.(?:collection|getAll|runTransaction)\(/.test(stripComments(textOf(p), p)))).sort();
    for (const name of ['model.js', 'forReader.js']) expect(takesOne(reachedBy(`${LIB}${name}`)), name).toEqual([]);
    const reached = takesOne(reachedBy(`${LIB}build.js`));
    expect(reached).toEqual(['api/_utils/callRecords/release.js', 'api/_utils/dailyBars/reader.js', 'api/_utils/dailyBars/store.js', 'api/_utils/marketDataCache.js', 'firebase-admin/app', 'firebase-admin/firestore']);
    const theirs = new Set([...takesOne(reachedBy('api/_utils/dailyBars/facts.js')), ...takesOne(reachedBy('api/_utils/planWakes/rules.js'))]);
    expect(reached.filter((p) => !theirs.has(p))).toEqual([]);
    expect(importsOf(own('source.js')).filter((p) => reached.includes(p))).toEqual([]);
  });
  it('no store call, write, network, clock, chance, environment or log in any of them', () => {
    const banned = /firebase|firestore|getAdminDb|\bfetch\b|globalThis|https?:|\bprocess\b|import\.meta|Date\.now|new Date\s*\(\s*\)|new Date\b(?!\s*\()|(?<!new )\bDate\(|\bDate\s*\[|performance\.|Math\.random|console\.|setTimeout|setInterval|anthropic|gemini|\.collection\s*\(|\.doc\s*\(|\.batch\s*\(|\.create\s*\(|\.update\s*\(|\.add\s*\(|\.runTransaction|\bIntl\b|marketFacts/i;
    expect(product.filter((f) => banned.test(code(f.path.slice(LIB.length)))).map((f) => f.path)).toEqual([]);
    for (const planted of ['const n = Date.now();', 'const d = new Date();', 'await fetch(u)', 'db.collection(x)', 'process.env.X', 'ref.create(row)', "db.doc('x')", 'plan.marketFacts = x', 'const s = Date();', 'ref.update(row)', 'Math.random()', "new Intl.DateTimeFormat('en-CA').format()"]) expect(banned.test(planted), planted).toBe(true);
    // the one Date is given a day, and nothing is written, to a map either
    expect(code('build.js').match(/new Date\([^)]*\)/g)).toEqual(['new Date(ms)']);
    const writers = ['set', 'delete', 'create', 'update', 'add', 'commit', 'batch', 'bulkWriter', 'recursiveDelete', 'runTransaction', 'getAll', '[computed]'];
    const named = (text) => memberNamesOf(text, 'a file of the fact sheet').map((m) => m.name).filter((n) => writers.includes(n));
    expect(product.flatMap((f) => named(f.text))).toEqual([]);
    for (const planted of ['refOf(db, id).set({ a: 1 })', 'await refOf(db)?.delete()', "store['getAll'](ref)", 'const w = ref.set']) expect(named(planted).length, planted).toBe(1);
  });
  it('no price is restated and no vendor-adjusted close is read (rule 7)', () => {
    for (const f of product) expect(code(f.path.slice(LIB.length)), f.path).not.toMatch(/restateBars|adjustedClose|adjusted_close|\.ratio\s*[*/]|[*/]\s*\w*\.ratio/);
  });
  // Beta task 3.2, session 2 (the go of 23 Dec 2026, section 2 point 5: "The check's record stores the whole fact sheet
  // it acted on"): the check's job reads the sheet through the fact sheet's own reader (planChecks/run.js), and its
  // tests use the fact sheet's stored-night fixture.
  it('nothing outside the folder names it but the guards\' lists, its own practice run and the check on a followed plan, and only the practice run and the check\'s job import it', () => {
    const naming = FILES.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('factsheet') && stripComments(f.text, f.path).toLowerCase().includes('factsheet'));
    expect(naming.map((f) => f.path).sort()).toEqual([
      // beta task 6.1 (the archetype's own sentence): two of its tests name this folder, to prove no fact-sheet value reaches its packet
      'api/_utils/archetypeSentence/archetypeSentenceImportGuard.test.js', 'api/_utils/archetypeSentence/packet.test.js',
      'api/_utils/dailyBars/dailyBarsImportGuard.test.js',
      'api/_utils/planChecks/__fixtures__/checkNight.js', 'api/_utils/planChecks/planChecks.guards.test.js', 'api/_utils/planChecks/readings.test.js',
      'api/_utils/planChecks/run.js', 'api/_utils/planChecks/run.test.js',
      // beta task 3.3 (the update panel): two of its tests use the fact sheet's stored-night fixture (a plan followed at
      // a given time; the nights' records). No file of the panel that the app runs names this folder.
      'api/_utils/planUpdates/reader.test.js', 'api/_utils/planUpdates/since.test.js',
      'api/_utils/planWakes/planWakes.census.test.js', 'api/_utils/researchUniverse.boundary.test.js',
      'api/_utils/setupScan/setupScanImportGuard.test.js', 'scripts/experiments/fact-sheet-practice/practice.mjs',
    ]);
    const importing = naming.filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path).sort();
    // of the shipped files, the check's job alone; the rest are its tests, their fixture and the practice run
    expect(importing.filter((p) => !/\.test\.|__fixtures__\//.test(p))).toEqual(['api/_utils/planChecks/run.js', 'scripts/experiments/fact-sheet-practice/practice.mjs']);
    expect(importing.filter((p) => /\.test\.|__fixtures__\//.test(p))).toEqual([
      'api/_utils/planChecks/__fixtures__/checkNight.js', 'api/_utils/planChecks/readings.test.js', 'api/_utils/planChecks/run.test.js',
      'api/_utils/planUpdates/reader.test.js', 'api/_utils/planUpdates/since.test.js',
    ]);
  });
});
