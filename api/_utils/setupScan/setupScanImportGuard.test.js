// api/_utils/setupScan/setupScanImportGuard.test.js
//
// Beta task 5.2, session 1 — THE FOLDER'S BOUNDARY, read from the source by the house parser: what it may import, that nothing uses it
// yet, that it reaches no store, network, clock, model or environment, and that the rule set and the levels are called,
// never copied (rules 2 to 6). A later session that connects it adds its own names here.
// Session 3: two files take a database, store.js (the job's) and reader.js (the read door), and they import no other door
// to one; every other product file is still pure, and none of them imports either. The nightly job and the count line are
// the only files outside that use the folder: nothing in the app does.

import { describe, it, expect, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

// It loads modules and reads the whole tree: about 2 seconds alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 15_000 });

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const LIB = 'api/_utils/setupScan/';
const LIST = 'api/_utils/corporateActionsNotTrusted.js';
const NIGHTLY = 'api/_utils/dailyBars/';
const slash = (p) => p.replaceAll('\\', '/');

const FILES = ['api', 'src', 'scripts', 'test'].flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f) && !f.includes('node_modules/') && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
/** Every module a file loads, resolved against the file. */
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s)) : s));
/** The files outside the folder that name `word` (lower case) at all, in any case: only those are parsed. */
const outsideNaming = (word) => FILES.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes(word));
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/');
const code = (text) => stripComments(text, 'a file of the scan');
const lib = FILES.filter((f) => f.path.startsWith(LIB));
const product = lib.filter((f) => !isTest(f.path));

describe('the setup scan\'s boundary', () => {
  it('reads the folder and the repository (the guard itself is running)', () => {
    expect(product.map((f) => f.path.slice(LIB.length)).sort()).toEqual([
      'case.js', 'constants.js', 'ct1.js', 'dv1.js', 'ending.js', 'families.js', 'fence.js', 'gate.js', 'levels.js', 'night.js', 'priceSources.js', 'reader.js', 'row.js', 'rows.js', 'run.js', 'schedule.js', 'series.js', 'source.js', 'stageB.js', 'store.js', 'summary.js', 'switch.js',
    ]);
    expect(FILES.length).toBeGreaterThan(1500);
  });
  it('imports exactly these modules from outside the folder, and no package', () => {
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    const outside = [...new Set(product.flatMap(importsOf).filter((p) => !p.startsWith(LIB)))].sort();
    expect(outside).toEqual([
      LIST,
      ...['constants', 'facts', 'factsRun', 'list', 'reader', 'run', 'splits'].map((n) => `${NIGHTLY}${n}.js`),
      'api/_utils/practiceField/windows.js',
      'api/_utils/setupEvaluator/dailyBarsAdapter.js', 'api/_utils/setupEvaluator/evidenceValues.js', 'api/_utils/setupEvaluator/tfSetupV1.js', 'api/_utils/setupEvaluator/thresholds.js',
      'api/_utils/setupRead/projection.js',
      'src/components/Research/ChartRead/setupLevels.js', 'src/config/setupScanFlags.js', 'src/data/practiceFieldSlots.js',
    ]);
  });
  it('the nightly prices come through one file, and to the store', () => {
    expect(product.filter((f) => importsOf(f).some((p) => p.startsWith(NIGHTLY))).map((f) => f.path)).toEqual([`${LIB}source.js`, `${LIB}store.js`]);
  });
  it('the store and the read door are the only files that take a database, and no other product file imports either', () => {
    const doors = ['reader.js', 'store.js'].map((n) => `${LIB}${n}`);
    expect(product.filter((f) => /\bdb\b/.test(code(f.text))).map((f) => f.path)).toEqual(doors);
    expect(product.filter((f) => importsOf(f).some((p) => doors.includes(p))).map((f) => f.path)).toEqual([`${LIB}store.js`]);
  });
  it('that file passes on these pure functions and constants, and no reader that takes a database', async () => {
    expect(Object.keys(await import('./source.js')).sort()).toEqual([
      'COLLECTIONS', 'LIST_VERSION', 'asAdapterRows', 'basisOf', 'historyOf', 'kindOf', 'sectorFundOf', 'sectorIdOf', 'sessionOf', 'sessionsBack', 'splitAnswerAt',
    ]);
  });
  it('nothing outside the folder uses it but the nightly job, the count line (session 3), the 2026 measurement\'s one door (session 2), the archetype\'s read (beta task 6.5), the plan page\'s picture (pilot build S3), the offline setup lab\'s one door, the sizing rule with its fixture (beta task 6.2) and the offline count\'s one door, however the path is written', () => {
    expect(outsideNaming('setupscan').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path).sort()).toEqual([
      // Beta task 6.5 (the archetype's read on a followed plan): its reader calls the read door, its one door for the pure
      // files takes the scan's constants, and its fixture makes rows with the scan's own functions. Nothing in the app imports it.
      'api/_utils/archetypeRead/__fixtures__/rows.js', 'api/_utils/archetypeRead/reader.js', 'api/_utils/archetypeRead/source.js',
      // Pilot build S3 (the plan page's picture): its reader calls the read door, its one door for the pure files takes the
      // scan's own functions for the drawn lines, and its fixture makes rows and cases with them. Nothing in the app imports it.
      'api/_utils/planPicture/__fixtures__/worlds.js', 'api/_utils/planPicture/reader.js', 'api/_utils/planPicture/source.js',
      'api/_utils/planUpdates/source.js', // the update panel's one door takes LIST_VERSION from this folder's door, as it is exported today, for what a plan keeps at its follow (the exam owner's one line of 31 Dec 2026; the plan thread's ruling 2, its second way)
      // Beta task 6.2 (sizing a paper trade; the plan thread's go of 23 Dec 2026, P3): the rule judges a setup at a price with
      // the scan's own exact check and stop band (levels.js), and its fixture makes its setups with the scan's own levels.
      // Pure files. Nothing the app runs imports them.
      'api/_utils/practiceField/__fixtures__/tradeSizingCases.js', 'api/_utils/practiceField/tradeSizing.js',
      'api/cron/setup-scan.js', 'api/cron/setup-scan.test.js',
      // The offline setup lab (the plan thread's prompt of 22 Dec 2026): its one door. A hand-run workbench that reads the
      // measurement's saved file and takes the scan's gate, levels, schedule, case and row as they are. Nothing in the app imports it.
      'scripts/experiments/setup-lab/source.mjs',
      'scripts/experiments/setup-scan-2026/source.mjs',
      // Beta task 6.2, session 2 (the offline count of sized setups): its one door. A hand-run count that reads the
      // measurement's saved file and takes the scan's families, each one's plan of a night and its gate as they are, with no
      // outcome asked for. Nothing in the app imports it.
      'scripts/experiments/trade-sizing-count/source.mjs',
      'scripts/setup-scan-night.mjs', 'scripts/setup-scan-night.test.js', 'test/rules/setupScanStore.rules.mjs',
    ]);
  });
  it('the "not trusted" list imports nothing, and only the scan, the fact sheet (beta task 5.3), the price-move wake\'s decision (rule version plan-wake/2), the plan page\'s picture (pilot build S3) and the check on a followed plan (beta task 3.2) read it', () => {
    expect(importsOf(FILES.find((f) => f.path === LIST))).toEqual([]);
    const stem = LIST.slice(0, -'.js'.length).toLowerCase();
    // the wake reads the list itself and says "not known" (the founder's go of 23 Dec 2026, decision B): its third reader
    // the plan page's picture asks whether the plan's stock is on it over the days it draws, and then draws nothing (pilot build S3)
    // offered directions leave a stock on it out of the night's count of unusual moves, as the wake does (pilot build S2; the plan thread's ruling 6 of 23 Dec 2026)
    // the check on a followed plan asks it through its one door to the nightly prices (ruling 5 of 22 Dec 2026; the go of 23 Dec 2026, section 2 point 7)
    expect(outsideNaming('corporateactionsnottrusted').filter((f) => importsOf(f).some((p) => p.toLowerCase().startsWith(stem))).map((f) => f.path).sort()).toEqual(['api/_utils/factSheet/source.js', 'api/_utils/offeredDirections/source.js', 'api/_utils/planChecks/source.js', 'api/_utils/planPicture/source.js', 'api/_utils/planWakes/moves.js']);
  });
  it('no store, network, clock, model, environment, log or timer in the product files; the store and the read door touch the database they are handed, and nothing else of these', () => {
    const banned = /firebase|firestore|getAdminDb|\bfetch\b|globalThis|https?:|\bprocess\b|import\.meta|Date\.now|new Date\s*\(\s*\)|new Date\b(?!\s*\()|(?<!new )\bDate\(|\bDate\s*\[|performance\.|Math\.random|console\.|setTimeout|setInterval|anthropic|gemini|\.collection\s*\(|\.doc\s*\(|\.batch\s*\(|\.create\s*\(|\.update\s*\(|\.runTransaction/i;
    const onHandle = /\.collection\s*\(|\.doc\s*\(|\.create\s*\(|\.update\s*\(|\.runTransaction/g;
    const doors = ['reader.js', 'store.js'].map((n) => `${LIB}${n}`);
    // every call in the two that could write, delete or fill a map: the read door has none, and the store's own are these
    const writes = (f) => [...code(f.text).matchAll(/([\w)\]]+)\s*\??\.\s*(set|create|update|delete|add|bulkWriter|recursiveDelete|commit)\b/g)].map((m) => `${m[1]}.${m[2]}`).sort();
    expect(doors.map((d) => writes(FILES.find((f) => f.path === d)))).toEqual([[], ['out.set', 'out.set', 'ref.create', 'tx.set', 'tx.set', 'tx.update']]);
    for (const planted of ["db.collection('x').doc('y').set(row)", "db.collection('x').doc('y')\n  .delete()", 'ref.update(row)', 'db.recursiveDelete(ref)', 'snap.ref?.delete()', "const w = ref.set; w(row)"]) expect(writes({ text: planted })).toHaveLength(1);
    expect([...product, FILES.find((f) => f.path === LIST)].filter((f) => banned.test(doors.includes(f.path) ? code(f.text).replace(onHandle, '') : code(f.text))).map((f) => f.path)).toEqual([]);
    for (const planted of ['const n = Date.now();', 'const d = new Date();', 'await fetch(u)', 'db.collection(x)', 'process.env.X', 'ref.create(row)', "db.doc('x').set(row)", 'db.batch()', 'const f = globalThis.fetch;', 'const d = new Date;', 'const d = new Date ();', 'ref.update(row)', 'const s = Date();', "const n = Date['now']();", "process['env']"]) expect(banned.test(planted)).toBe(true);
  });
  it('the vendor\'s adjusted close is never read: the field is named only in comments', () => {
    expect(product.filter((f) => /adjustedClose\b|adjusted_close/.test(code(f.text))).map((f) => f.path)).toEqual([]);
  });
  it('the rules are called, never copied: no threshold, stop fraction, band or slot length is written here (what the levels are is held by levelsImported.test.js)', () => {
    // 0.25 the stop's fraction (or a quarter), 1.5 the volume multiple, 0.03 and 0.08 the band, 55 the bars, 20/50/14 the windows,
    // 0.1 the split check, 10 the slot's sessions (a date cut from a time, `.slice(0, 10)`, is none of these)
    const literal = /(?<![\w.'/-])(?:0?\.250*|1\.50*|0?\.030*|0?\.080*|0?\.10*|55|54|50|20|14|10)(?![\w.'/%-])|\/\s*4\b/;
    expect(product.flatMap((f) => code(f.text).replaceAll('.slice(0, 10)', '').split('\n').filter((l) => literal.test(l)).map((l) => `${f.path}: ${l.trim()}`))).toEqual([]);
    expect(literal.test('const s = low - 0.25 * atr;')).toBe(true);
    expect(literal.test('if (bars.length < 55) return;')).toBe(true);
    expect(['low - atr / 4', '0.250 * atr', 'length < 54', 'step > 0.1', 'const SLOT_LENGTH = 10;'].every((t) => literal.test(t))).toBe(true);
    // and the one place each comes from is called
    const names = (file, name) => code(FILES.find((f) => f.path === `${LIB}${file}`).text).includes(name);
    expect([names('levels.js', 'setupLevelsOf(read)'), names('levels.js', 'levelsApply(read)'), names('rows.js', 'evaluateTfEntry(evidence)'), names('rows.js', 'MIN_COMPLETED_BARS'), names('schedule.js', 'slotSessions(SLOT)')]).toEqual([true, true, true, true, true]);
  });
  it('the second family takes its averages, range and prior high from the evaluator, its windows from its rule set, and its refusals from the one gate (session 4)', () => {
    const dv1 = code(FILES.find((f) => f.path === `${LIB}dv1.js`).text);
    expect(['computeTfFacts({ bars: bars ?? [] })', 'bars.slice(1) })', 'T.smaSlowLength', 'T.swingLookbackBars', 'T.atrLength', 'windowRefusalOf({', 'windowEvidenceFor({', 'averageLevelsFor'].filter((t) => !dv1.includes(t))).toEqual([]);
    const having = (re) => product.filter((f) => re.test(code(f.text))).map((f) => f.path.slice(LIB.length));
    expect(having(/calculateSMA|calculateATR|\.reduce\(/)).toEqual([]); // no average is worked out anywhere
    expect(having(/Math\.max/)).toEqual(['run.js']); // the run's clock, and no highest price
    // where a listed date is asked for: the gate for a window, the row for 5.1's facts, the ending for a hold
    expect(having(/notTrustedIn\(/)).toEqual(['ending.js', 'gate.js', 'row.js']);
  });
  it('the third family takes its low, floor, average, range, volume and trend from the evaluator, its windows from its rule set, its stop\'s fraction from the Chart view (session 5)', () => {
    const text = (file) => code(FILES.find((f) => f.path === `${LIB}${file}`).text);
    const ct1 = text('ct1.js');
    expect([
      'computeTfFacts({ bars: bars ?? [] })', 'today.evidence.pullbackLows[0]?.low', 'swingLow: floor', 'deriveRegime(entryChecks(today.facts, today.evidence.pullbackLows))',
      'T.swingLookbackBars', 'T.smaFastLength', 'T.atrLength', 'T.volumeAverageLength', 'MIN_COMPLETED_BARS', 'windowEvidenceFor({', 'breakdownLevelsFor',
    ].filter((t) => !ct1.includes(t))).toEqual([]);
    // the one number of its own is the volume multiple, written once; nothing walks the bars, and all it reads off a bar itself is two dates
    expect(ct1.match(/\b1\.2\b/g)).toEqual(['1.2']);
    expect(ct1.match(/Math\.|\.sort\(|\.slice\(|\bfor\s*\(|\bwhile\s*\(|\.reduce\(/g)).toBe(null);
    expect(ct1.match(/\bbars\[[^\]]*\]\.\w+/g)).toEqual(['bars[0].date', 'bars[bars.length - 1].date']);
    // the stop is the low less the Chart view's own fraction: the two rules that start from a low share one function
    const levels = text('levels.js');
    expect(['const lowStopOf = ({ low, atr }) => subtractDecimal(D(low), multiplyDecimal(D(STOP_ATR_FRACTION), D(atr)));', 'const exact = lowStopOf({ low, atr });', ': lowStopOf(levels));'].filter((t) => !levels.includes(t))).toEqual([]);
    // and it reads no fund, no "not trusted" list and no split of its own: those are the gate's
    expect(ct1.match(/sectorFundOf|fundHistory|notTrustedIn|exactSplitsIn|windowRefusalOf/g)).toBe(null);
  });
  it('uses nothing that restates a price: no split-restating function is named', () => {
    expect(product.filter((f) => /restateBars|\.ratio\s*\*|\/\s*\w*\.ratio|\*\s*\w*\.ratio/.test(code(f.text))).map((f) => f.path)).toEqual([]);
  });
  it('the measurement\'s outcome stage reaches no price but what it is handed', () => {
    expect(importsOf(FILES.find((f) => f.path === `${LIB}stageB.js`)).sort()).toEqual(['case.js', 'ending.js', 'fence.js', 'priceSources.js', 'schedule.js'].map((f) => `${LIB}${f}`));
    expect(slash(relative(ROOT, HERE))).toBe(LIB.slice(0, -1));
  });
});
