// api/_utils/planPicture/planPictureImportGuard.test.js
//
// Pilot build S3 — THE FOLDER'S BOUNDARY, read from the source by the house parser:
//   rule 1   no model call is reachable from the folder, and it writes nothing. One file takes a database, and hands it to
//            these named readers alone; the answer's file passes the route's function on to it, and never calls it
//   rule 3   no rule is copied: no average, high, low, threshold or restating of a price is written here
//   dark     one route imports the folder, through its answer's file (the plan page, session 2), and no screen names it:
//            outside it, only that route and its own practice run do. mode.js keeps it off

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { callNamesOf, importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import * as source from './source.js';

// It reads the whole tree and parses what the folder reaches: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/planPicture/';
const PRACTICE = 'scripts/experiments/plan-picture-practice/';
const READER = `${LIB}reader.js`;
/** What the route calls (the plan page, session 2): the plan or the form by its id, then the reader. */
const ANSWER = `${LIB}answer.js`;
const ROUTE = 'api/forge/shared-research.js';
/** The two files of the archetype's own sentence (beta task 6.1, session 1) that name this folder: its own import guard, and its one door. */
const SENTENCE = ['archetypeSentenceImportGuard.test.js', 'source.js'].map((n) => `api/_utils/archetypeSentence/${n}`);
const slash = (p) => p.replaceAll('\\', '/');

/** Every top folder that can hold code the app or a job runs: all but the installed packages, the documents and what a build writes. */
const TOPS = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('.') && !['node_modules', 'docs', 'dist', 'coverage'].includes(d.name)).map((d) => d.name);
const FILES = TOPS.flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f) && !f.includes('node_modules/') && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/');
const code = (f) => stripComments(f.text, f.path);
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const product = FILES.filter((f) => f.path.startsWith(LIB) && !isTest(f.path));
const own = (name) => product.find((f) => f.path === `${LIB}${name}`);
const PURE = product.filter((f) => ![ANSWER, READER].includes(f.path));

const onDisk = (p) => readFileSync(join(ROOT, p), 'utf8');
const isCode = (p) => /^(?:api|src|scripts|test)\/.*\.(?:js|jsx|mjs|cjs)$/.test(p) && existsSync(join(ROOT, p));
/** A local module as the file it names, with or without its extension. */
const fileOf = (p) => (existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile() ? p : ['.js', '.jsx', '.mjs', '/index.js'].map((e) => `${p}${e}`).find((c) => existsSync(join(ROOT, c))) ?? p);
/** Everything reached from `starts`: repository files by path, whatever else by its specifier. */
function reachedFrom(starts, read = onDisk) {
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    if (!isCode(path)) return;
    const text = read(path);
    if (opaqueImportsOf(text, path).length > 0) seen.add(`(an import no static reading can follow, in ${path})`);
    for (const next of importsOf({ path, text })) walk(/^(?:api|src|scripts|test)\//.test(next) ? fileOf(next) : next);
  };
  for (const s of starts) walk(s);
  return [...seen].sort();
}
const notOurs = (reached) => reached.filter((p) => !/^(?:api|src)\//.test(p) || !existsSync(join(ROOT, p)));
const matching = (pattern, reached, read = onDisk) => reached.filter((p) => isCode(p) && pattern.test(stripComments(read(p), p)));
const withLine = (file, line) => (p) => (p === file ? `${onDisk(p)}\n${line}\n` : onDisk(p));

describe('the folder as the guard reads it', () => {
  it('holds these files, and reads the repository (the guard itself is running)', () => {
    expect(product.map((f) => f.path.slice(LIB.length)).sort()).toEqual(['answer.js', 'bands.js', 'format.js', 'held.js', 'mode.js', 'model.js', 'picture.js', 'plan.js', 'reader.js', 'replay.js', 'source.js', 'steps.js', 'window.js']);
    expect(FILES.length).toBeGreaterThan(1500);
    expect(TOPS).toEqual(expect.arrayContaining(['api', 'public', 'scripts', 'src', 'test']));
  });
  it('each file imports exactly these, and none by a path no static reading can follow', () => {
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    expect(Object.fromEntries(product.map((f) => [f.path.slice(LIB.length), importsOf(f).map((p) => (p.startsWith(LIB) ? p.slice(LIB.length) : p)).sort()]))).toEqual({
      // what the route calls: the switch, the names of a refusal and the reader. No store: the route hands in its own readers
      'answer.js': ['mode.js', 'model.js', 'reader.js'],
      'bands.js': ['model.js', 'source.js'],
      'format.js': ['source.js'],
      // how many of the steps hold, from the stored row alone, for the update panel: the steps are steps.js's
      'held.js': ['model.js', 'source.js', 'steps.js'],
      'mode.js': [],
      'model.js': [],
      'picture.js': ['format.js', 'model.js', 'plan.js', 'source.js', 'steps.js', 'window.js'],
      'plan.js': ['model.js', 'source.js'],
      // the reader: five folders' read doors (the company's stored report dates are the replay's: monitoring in tabs, Part E), the
      // plans' schema and finished-form rule, the form's shape, and its own files
      'reader.js': [
        'api/_utils/archetypeRead/reader.js', 'api/_utils/companyReports/reader.js', 'api/_utils/dailyBars/factsReader.js', 'api/_utils/dailyBars/reader.js', 'api/_utils/ideaPlans/model.js', 'api/_utils/setupScan/reader.js',
        'held.js', 'mode.js', 'model.js', 'picture.js', 'plan.js', 'replay.js', 'source.js', 'src/constants/sharedResearch.js', 'window.js',
      ],
      // the pattern's replay: the picture's own function for the night the plan came in, the days since and tonight's levels
      'replay.js': ['format.js', 'model.js', 'picture.js', 'source.js', 'steps.js', 'window.js'],
      // the one door of the pure files: constants and pure functions
      'source.js': [
        ...['families', 'format', 'lines', 'model', 'read', 'view'].map((n) => `api/_utils/archetypeRead/${n}.js`), 'api/_utils/corporateActionsNotTrusted.js', ...['facts', 'splits'].map((n) => `api/_utils/dailyBars/${n}.js`),
        ...['evidenceValues', 'tfSetupV1', 'thresholds'].map((n) => `api/_utils/setupEvaluator/${n}.js`), ...['constants', 'dv1', 'rows', 'schedule'].map((n) => `api/_utils/setupScan/${n}.js`), 'src/services/levelDetection.js',
      ].sort(),
      'steps.js': ['format.js', 'model.js', 'source.js'],
      'window.js': ['bands.js', 'format.js', 'model.js', 'source.js'],
    });
    expect(product.filter((f) => /\bimport\s*\*|\bexport\s*\*/.test(code(f))).map((f) => f.path)).toEqual([]);
  });
  it('the one door passes on these names and no other, and holds nothing of its own', () => {
    expect(Object.keys(source).sort()).toEqual([
      'ANSWERS', 'COVER_NOT_KNOWN_REASON', 'CT1_FAMILY', 'CT_CHECKS', 'CT_VOLUME_FLOOR', 'DV1_FAMILY', 'DV_CHECKS', 'LABELS', 'LEVELS_WHY', 'LINES_VERSION', 'NIGHT', 'NOT_TRUSTED_VERSION', 'PATTERNS', 'PLAY_THE_PATTERN', 'ROW_NOT_UNDERSTOOD', 'SECTOR',
      'STATES', 'TF1_FAMILY', 'TF_SETUP_V1_THRESHOLDS', 'TILE_LINES', 'VOLUME_FLOOR', 'compareDecimal', 'computeTfFacts', 'coverOf', 'coverStocksOf', 'ctVolumeMultiple', 'dayText', 'detectLevels', 'entryChecks', 'exactSplitsIn', 'filled', 'historyOf', 'level', 'notTrustedIn', 'planReadOf', 'playerViewOf',
      'priceText', 'reading', 'restateBars', 'scheduleOf', 'sessionsBack', 'strengthOf', 'tenthsText', 'toDecimal', 'unitsOf', 'valueOf', 'volumeMultiple', 'windowOf',
    ]);
    expect(code(own('source.js')).replace(/export\s*\{[^}]*\}\s*from\s*'[^']+';/g, '').trim()).toBe('');
  });
});

describe('rule 1: code only, and it writes nothing', () => {
  const MODELS = /anthropic|gemini|gemma|openai|genai|\bllm|modelturn|modelclient/i;
  it('no model call is reachable: outside the repository the folder reaches the database\'s package and node:crypto, and no file it reaches is a model\'s', () => {
    const all = reachedFrom(product.map((f) => f.path));
    expect(notOurs(all)).toEqual(['firebase-admin/app', 'firebase-admin/firestore', 'node:crypto']);
    expect(all.length).toBeGreaterThan(80);
    expect(all.filter((p) => MODELS.test(p))).toEqual([]);
    // What names a call out of the process is the price vendor's, reached through the scan's bars adapter. It is there
    // before this folder is: the scan's own row builder reaches the same four. No function handed on by the one door calls
    // it, and reader.test.js runs every world with fetch refused.
    const out = matching(/\bfetch\b|https?:\/\/|XMLHttpRequest|WebSocket|\baxios\b/, all);
    expect(out).toEqual(['api/_utils/dailyBars/constants.js', 'api/_utils/eodhdFetchGuard.js', 'api/_utils/marketDataCache.js', 'api/_utils/tournamentPrices.js']);
    expect(out.filter((p) => !reachedFrom(['api/_utils/setupScan/row.js']).includes(p))).toEqual([]);
    expect(out.filter((p) => /anthropic|generativelanguage|openai|perplexity/i.test(stripComments(onDisk(p), p)))).toEqual([]);
  });
  it('planted: a model\'s package, the plans\' store or a computed import, anywhere down the walk, is found', () => {
    const planted = (file, line) => notOurs(reachedFrom([READER], withLine(file, line)));
    expect(planted(`${LIB}model.js`, "import Anthropic from '@anthropic-ai/sdk';")).toContain('@anthropic-ai/sdk');
    expect(planted('api/_utils/setupScan/series.js', "import { runModelTurn } from '../sharedResearch/modelTurn.js';")).toContain('@anthropic-ai/sdk');
    expect(planted(`${LIB}plan.js`, "import '../ideaPlans/store.js';")).toContain('@anthropic-ai/sdk');
    expect(planted(`${LIB}plan.js`, 'const m = await import(name);')).toContain(`(an import no static reading can follow, in ${LIB}plan.js)`);
  });
  it('one file takes a database; the answer\'s file hands the route\'s function on to it and never calls it; those two alone wait for anything', () => {
    expect(product.filter((f) => /\bdb\b/.test(code(f))).map((f) => f.path)).toEqual([READER]);
    expect(product.filter((f) => /getDb/.test(code(f))).map((f) => f.path)).toEqual([ANSWER, READER]);
    // named three times in the answer's file: it takes the function, and hands it to the picture's reader or to the replay's
    expect(code(own('answer.js')).match(/\bgetDb\b.?/g)).toEqual(['getDb,', 'getDb,', 'getDb,']);
    expect(code(own('answer.js'))).toContain('await readPlanPicture(getDb, { uid, plan, session })');
    expect(code(own('answer.js'))).toContain('await readPatternReplay(getDb, { uid, plan, startDay: replay.startDayOf(plan), todayEt: replay.todayEt })');
    expect(product.filter((f) => /\basync\b|\bawait\b|\bPromise\b|\.then\s*\(/.test(code(f))).map((f) => f.path)).toEqual([ANSWER, READER]);
    expect(PURE.flatMap((f) => importsOf(f)).filter((p) => p.endsWith('eader.js') || p.endsWith('/store.js'))).toEqual([]);
  });
  it('the reader hands the database to these six folders\' readers, by name, and asks it for nothing but a document\'s or a query\'s get', () => {
    const reader = code({ path: READER, text: onDisk(READER) });
    expect([...reader.matchAll(/import\s*\{([^}]*)\}\s*from\s*'\.\.\/([^.'][^']*)'/g)].map(([, names, from]) => [from, names.split(',').map((n) => n.trim()).filter(Boolean)])).toEqual([
      ['archetypeRead/reader.js', ['readArchetypeRead']], ['dailyBars/factsReader.js', ['readFacts']], ['dailyBars/reader.js', ['readBars']], ['companyReports/reader.js', ['readReportDates']],
      ['ideaPlans/model.js', ['IDEA_PLANS_COLLECTION', 'PLAN_SCHEMA_ID', 'planRefusalOf']], ['setupScan/reader.js', ['readCases', 'readNight', 'readRow', 'readRowOfNight']],
    ]);
    // the wrapper is the one place a call is made on it; the rest hand it on
    expect([...reader.matchAll(/db\.(\w+)\(/g)].map((m) => m[1])).toEqual(['collection', 'collection']);
    expect([...reader.matchAll(/(?<!function )\b(\w+)\((db|scan), /g)].map((m) => `${m[1]}(${m[2]})`).sort()).toEqual([
      // the picture's, and the replay's (its own two steps are readCame and readCoverThen); and the kept cases of one stock,
      // handed on for the tracked numbers of a followed plan: readCases(db) and readNight(db), the scan's read door as it is
      'readArchetypeRead(scan)', 'readArchetypeRead(scan)', 'readBars(db)', 'readCame(scan)', 'readCases(db)', 'readCases(scan)', 'readCoverThen(scan)', 'readFacts(db)', 'readFacts(db)', 'readFacts(scan)', 'readFacts(scan)', 'readFacts(scan)',
      'readHistory(db)', 'readHistory(db)', 'readHistory(db)', 'readHistory(db)', 'readNight(db)', 'readReportDates(db)', 'readRow(scan)', 'readRowOfNight(scan)', 'readRowOfNight(scan)', 'readRowOfNight(scan)',
    ]);
    // it asks for one document and one list itself, both by the plans' own constant; every other one is the doors' to name
    expect(reader.match(/scan\.\w+\([^)]*\)/g)).toEqual(['scan.collection(IDEA_PLANS_COLLECTION)', 'scan.collection(IDEA_PLANS_COLLECTION)']);
    expect(reader.match(/\.where\([^)]*\)/g)).toEqual(['.where(...by)', ".where('userId', '==', uid)"]);
    expect(/dailyBars'|setupScan\w*'|'agents'|'ideaPlans'|dailyRiskFacts/.test(reader)).toBe(false);
  });
  it('no file names a call that writes to a database', () => {
    const WRITERS = ['create', 'update', 'delete', 'add', 'batch', 'commit', 'runTransaction', 'bulkWriter', 'recursiveDelete', 'getAll', '[computed]'];
    const membersOf = (f) => [...new Set(memberNamesOf(f.text, f.path).map((m) => m.name))];
    expect(product.flatMap((f) => membersOf(f).filter((m) => WRITERS.includes(m)).map((m) => `${f.path}: ${m}`))).toEqual([]);
    // one `set`: the wrapper's own Map
    expect(product.filter((f) => membersOf(f).includes('set')).map((f) => f.path)).toEqual([READER]);
    expect(code(own('reader.js')).match(/\w+\.set\(/g)).toEqual(['asked.set(']);
    for (const planted of ["db.collection('x').doc('y').update(row)", "ref['delete']()", 'db.batch()', 'const w = ref.create; w(row)', "db.collection('x').add(row)"]) expect(membersOf({ text: planted, path: 'planted.js' }).filter((m) => WRITERS.includes(m)), planted).toHaveLength(1);
  });
  it('no clock, environment, log, timer, random number, network or model in any file of the folder', () => {
    const banned = /firebase|firestore|getAdminDb|globalThis|\bprocess\b|import\.meta|Date\.now|new Date\b|(?<!new )\bDate\(|\bDate\s*\[|\bIntl\b|performance\.|Math\.random|console\.|setTimeout|setInterval|localStorage|\brequire\s*\(|\bfetch\b|https?:|anthropic|gemini|openai|claude/i;
    expect(product.filter((f) => banned.test(code(f))).map((f) => f.path)).toEqual([]);
    for (const planted of ['const n = Date.now();', 'new Date()', 'process.env.X', 'console.log(p)', 'getAdminDb()', 'Math.random()', 'await fetch(u)', "new Intl.DateTimeFormat('en-US')"]) expect(banned.test(planted), planted).toBe(true);
  });
});

describe('rules 3 and 5: no rule is copied, and no price is restated here', () => {
  it('no average, high, low or restating is worked out in the folder: each is a function of the scan or of the nightly prices, called', () => {
    expect(product.filter((f) => /\.reduce\(|Math\.(?:max|min)|calculateSMA|calculateATR/.test(code(f))).map((f) => f.path)).toEqual([]);
    expect(product.filter((f) => /\.ratio\s*[*/]|[*/]\s*\w*\.ratio|adjustedClose|adjusted_close/.test(code(f))).map((f) => f.path)).toEqual([]);
    const calls = (name) => callNamesOf(own(name).text, own(name).path).map((c) => c.name);
    expect(calls('window.js')).toEqual(expect.arrayContaining(['computeTfFacts', 'entryChecks', 'windowOf', 'exactSplitsIn', 'restateBars', 'notTrustedIn', 'strengthOf']));
    expect(calls('steps.js')).toEqual(expect.arrayContaining(['valueOf', 'compareDecimal', 'filled']));
  });
  it('no size of a rule is written: the slow average\'s length is the evaluator\'s, and the sizes written are the days drawn', () => {
    const literal = /(?<![\w.'/-])(?:0?\.\d+|1\.50*|60|50|49|20|14|55|109|122)(?![\w.'/%-])/;
    expect(product.flatMap((f) => code(f).split('\n').filter((l) => literal.test(l)).map((l) => `${f.path.slice(LIB.length)}: ${l.trim()}`))).toEqual(['model.js: export const CANDLE_DAYS = 60;', 'model.js: export const FUND_DAYS = 20;']);
    for (const planted of ['bars.slice(0, 50)', 'if (n < 109) return;', 'low - 0.25 * atr', 'multiple >= 1.5']) expect(literal.test(planted), planted).toBe(true);
  });
});

describe('dark: one route imports the folder, and the folder is off', () => {
  const isTheFolder = (p) => p.toLowerCase() === LIB.toLowerCase().slice(0, -1) || p.toLowerCase().startsWith(LIB.toLowerCase());
  const importersIn = (files) => files.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('planpicture') && importsOf(f).some(isTheFolder)).map((f) => f.path).sort();
  it('outside the folder, only the shared-research route, the update panel\'s door (the switch, and how many steps hold), that panel\'s reader test, the monitoring screens\' examples, the archetype\'s sentence (three format functions; nothing calls it) and the folder\'s own practice run import it, and the route its one function', () => {
    // Beta task 3.3 (the update panel): its one door imports mode.js, the switch's reader, so the panel offers the way
    // into "Play the pattern" only while the picture is on (the plan thread's ruling of 24 Dec 2026, answer 10); and
    // held.js, which counts the steps that hold from the row the panel already reads (its rulings 7 and 10 of 25 Dec
    // 2026). It loads no reader and no picture of this folder (the row below holds that). The panel reader's own test reads this
    // folder's stored worlds as its fixture and turns the switch in a mock: a test, which nothing the app runs loads.
    // Monitoring in tabs, the screens (the written go of 27 Dec 2026, ruling 8): the test that makes their examples with the
    // server's own functions does the same, asks for a replay as the route asks, and holds the screen's rounding to this folder's.
    // Beta task 6.1, session 1 (the archetype's own sentence): its one door takes format.js's three functions (a percent, a
    // size against the close, a ratio), so a number it hands a model is written as this page writes it; its own guard reads
    // steps.js, to hold that its readings are this page's. Pure and dark: no reader, no picture, and nothing the app runs imports it.
    // "Feel alive", part B, page 1 (the tracked numbers of a followed plan; the plan thread's page of 1 Jan 2027, which allows
    // this importer's line): its one door takes the "not trusted" list and the stored exact splits from source.js, and from
    // reader.js the one function that hands on a stock's kept cases. No picture is made for it. Its reader's test reads
    // cases the scan's own case functions shaped, from this folder's stored worlds (as the update panel's reader's test does).
    const TRACKING_DOOR = 'api/_utils/planTracking/source.js';
    const TRACKING_READER_TEST = 'api/_utils/planTracking/reader.test.js';
    expect(importsOf(FILES.find((f) => f.path === TRACKING_READER_TEST)).filter(isTheFolder)).toEqual([`${LIB}__fixtures__/worlds.js`]);
    expect(importersIn(FILES)).toEqual([...SENTENCE, TRACKING_READER_TEST, TRACKING_DOOR, 'api/_utils/planUpdates/monitoringAnswers.test.js', 'api/_utils/planUpdates/reader.test.js', 'api/_utils/planUpdates/source.js', ROUTE, `${PRACTICE}practice.mjs`]);
    expect(importsOf(FILES.find((f) => f.path === TRACKING_DOOR)).filter(isTheFolder)).toEqual([`${LIB}source.js`, `${LIB}reader.js`]);
    expect([...onDisk(TRACKING_DOOR).matchAll(/export \{([^}]*)\} from '\.\.\/planPicture\/\w+\.js';/g)].flatMap(([, names]) => names.split(',').map((n) => n.trim())).sort()).toEqual(['exactSplitsIn', 'notTrustedIn', 'readKeptCases']);
    expect(importsOf(FILES.find((f) => f.path === 'api/_utils/planUpdates/monitoringAnswers.test.js')).filter(isTheFolder).sort()).toEqual([`${LIB}__fixtures__/worlds.js`, `${LIB}answer.js`, `${LIB}format.js`]);
    expect(importsOf(FILES.find((f) => f.path === SENTENCE[1])).filter(isTheFolder)).toEqual([`${LIB}format.js`]);
    expect(importsOf(FILES.find((f) => f.path === SENTENCE[0])).filter(isTheFolder)).toEqual([`${LIB}steps.js`]);
    expect(importsOf(FILES.find((f) => f.path === 'api/_utils/planUpdates/reader.test.js')).filter(isTheFolder)).toEqual([`${LIB}__fixtures__/worlds.js`]);
    expect(importsOf(FILES.find((f) => f.path === 'api/_utils/planUpdates/source.js')).filter(isTheFolder)).toEqual([`${LIB}mode.js`, `${LIB}held.js`]);
    expect(reachedFrom([`${LIB}held.js`]).filter(isTheFolder).sort()).toEqual(['format.js', 'held.js', 'model.js', 'source.js', 'steps.js'].map((n) => `${LIB}${n}`));
    const route = code({ path: ROUTE, text: onDisk(ROUTE) });
    expect(route.match(/import[^;]*planPicture[^;]*;/g)).toEqual(["import { pictureAnswerOf } from '../_utils/planPicture/answer.js';"]);
    expect(route.match(/pictureAnswerOf\(/g)).toHaveLength(1);
  });
  it.each([
    ['a route', 'api/forge/zz.js', "import { readPlanPicture } from '../_utils/planPicture/reader.js';"],
    ['a screen', 'src/components/Plans/Zz.jsx', "import { NO_PICTURE } from '../../../api/_utils/planPicture/model.js';"],
    ['a load when it runs', 'api/cron/zz.js', "const m = await import('../_utils/planPicture/reader.js');"],
    ['a path with no extension, in another case', 'api/agent/z.js', "import { pictureOf } from '../_utils/PlanPicture/picture';"],
    ['the folder itself', 'api/agent/z.js', "import x from '../_utils/planPicture';"],
  ])('planted: %s is found', (_what, path, text) => {
    expect(importersIn([{ path, text }])).toEqual([path]);
  });
  it('no rule, index, route, job, schedule or served page names it, and no switch outside the folder turns it on', () => {
    const names = (text) => /plan-?_?picture/i.test(text);
    const atRoot = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isFile() && /\.(?:js|mjs|cjs|ts|json|html|rules)$/.test(d.name) && d.name !== 'package-lock.json').map((d) => d.name);
    expect(atRoot).toEqual(expect.arrayContaining(['index.html', 'vercel.json', 'firestore.rules', 'firestore.indexes.json', 'package.json']));
    expect(atRoot.filter((n) => names(readFileSync(join(ROOT, n), 'utf8')))).toEqual([]);
    expect(FILES.filter((f) => /^(?:api|src|public)\//.test(f.path) && !f.path.startsWith(LIB) && names(f.text)).map((f) => f.path).sort()).toEqual([
      // the archetype read's two files say who fills its steps; the four guards list this folder's files as users of theirs
      'api/_utils/archetypeRead/archetypeReadImportGuard.test.js', 'api/_utils/archetypeRead/families.js', 'api/_utils/archetypeRead/lines.js',
      // beta task 6.1, session 1 (the archetype's own sentence): its own guard, and its one door, which takes three format functions
      ...SENTENCE,
      'api/_utils/companyReports/companyReportsImportGuard.test.js',
      'api/_utils/dailyBars/dailyBarsImportGuard.test.js',
      // "Feel alive", part B, page 1 (the tracked numbers of a followed plan): its one door, its own guard, which names what
      // that door takes, and its reader's test, whose cases are this folder's stored worlds
      'api/_utils/planTracking/planTrackingImportGuard.test.js', 'api/_utils/planTracking/reader.test.js', 'api/_utils/planTracking/source.js',
      // beta task 3.3 (the update panel): its one door, which reads this folder's switch, its own guard, which says so,
      // and its reader's test, whose fixture is this folder's stored worlds; the monitoring screens' examples, made from them too
      'api/_utils/planUpdates/monitoringAnswers.test.js', 'api/_utils/planUpdates/planUpdatesImportGuard.test.js', 'api/_utils/planUpdates/reader.test.js', 'api/_utils/planUpdates/source.js',
      'api/_utils/setupScan/setupScanImportGuard.test.js',
      // the plan page, session 2: the one route that answers with it
      ROUTE,
    ]);
  });
});
