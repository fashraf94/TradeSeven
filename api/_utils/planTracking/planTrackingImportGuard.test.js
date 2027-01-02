// api/_utils/planTracking/planTrackingImportGuard.test.js
//
// "Feel alive", part B, page 1 (the tracked numbers of a followed plan): THE FOLDER'S BOUNDARY, read from the source by the
// house parser.
//   one door      only source.js loads a file of another task. Each file's imports, and each name it takes from the
//                 door, are pinned: a file that starts to read more shows here by name
//   pure files    constants.js, defaults.js, calendar.js, model.js and inputs.js hold no database, no clock, no chance,
//                 no network, no log and no rounding
//   one reader    reader.js alone takes a database, hands it only to functions that read, and never writes
//   nothing kept  no file holds a value at its own level between two requests, but the calendar's days (calendar.js KEPT)
//   no spend      nothing in the folder names a model, a search, a vendor, a key or an address
//   one way in    outside the folder only the research route loads it, and only its reader; no file under src/ does
//   the player's  nothing in the folder reads a list of plans, of players or of outcomes: one plan in, its numbers out
//
// It walks api/ and src/ and no other folder: an importer under scripts/ or test/ would not show here.
//
// THE ROWS THAT READ TEXT HOLD THE FORMS THEY NAME, and each has its planted lines beside it. A fault written in a form
// none of them names is the review's to find.

import { describe, it, expect, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
// The dependency-surface guard for the one module this folder takes from src/ (utils/marketCalendar.js, passed on by the
// door; BUILD_RULES section 4): the door is loaded here as the server loads it, and is never mocked.
import * as source from './source.js';

// It reads api/ and src/ and parses the folder: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/planTracking/';
const ROUTE = 'api/forge/shared-research.js';
const slash = (p) => p.replaceAll('\\', '/');

const FILES = ['api', 'src'].flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f) && !f.includes('node_modules/') && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/') || p.includes('/__testsupport__/');
const code = (f) => stripComments(f.text, f.path);
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const product = FILES.filter((f) => f.path.startsWith(LIB) && !isTest(f.path));
const own = (name) => product.find((f) => f.path === `${LIB}${name}`);
const short = (p) => (p.startsWith(LIB) ? p.slice(LIB.length) : p);
/** The names a file takes from `from`, as written in its imports of it. */
const takenFrom = (f, from) => [...code(f).matchAll(/import\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)]
  .filter((m) => m[2] === from).flatMap((m) => m[1].split(',').map((n) => n.trim()).filter(Boolean)).sort();
/** The names a file passes on from `from` (`export { … } from`). */
const passedOnFrom = (f, from) => [...code(f).matchAll(/export\s*\{([^}]*)\}\s*from\s*'([^']+)'/g)]
  .filter((m) => m[2] === from).flatMap((m) => m[1].split(',').map((n) => n.trim()).filter(Boolean)).sort();

const PURE = ['calendar.js', 'constants.js', 'defaults.js', 'inputs.js', 'model.js'];
/**
 * A clock, in the forms written: `Date.now`, `new Date()` and `new Date` with nothing in the brackets or no brackets,
 * `Date()` called as a function, `Date[...]`, and the timers. A date made of a number handed in is none.
 */
const CLOCK = /\bDate\s*\.\s*now\b|\bnew\s+Date\b(?!\s*\(\s*[^\s)])|(?<!new\s+)\bDate\s*\(|\bDate\s*\[|\bperformance\b|\bsetTimeout\b|\bsetInterval\b|\bsetImmediate\b/;

describe('the folder\'s files', () => {
  it('are these seven, and no other', () => {
    expect(product.map((f) => short(f.path)).sort()).toEqual(['calendar.js', 'constants.js', 'defaults.js', 'inputs.js', 'model.js', 'reader.js', 'source.js']);
  });
  it('no import that a static reading cannot follow, and no package', () => {
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path).map((o) => `${short(f.path)}: ${o}`))).toEqual([]);
    expect(product.flatMap((f) => importsOf(f).filter((p) => !/^(?:api|src)\//.test(p)).map((p) => `${short(f.path)}: ${p}`))).toEqual([]);
  });
});

describe('one door: only source.js loads another task\'s file', () => {
  it('each file\'s imports, file by file', () => {
    const got = Object.fromEntries(product.map((f) => [short(f.path), importsOf(f).map(short).sort()]));
    expect(got).toEqual({
      'calendar.js': ['source.js'],
      'constants.js': [],
      'defaults.js': ['source.js'],
      'inputs.js': ['constants.js', 'source.js'],
      'model.js': ['calendar.js', 'constants.js', 'defaults.js'],
      'reader.js': ['calendar.js', 'inputs.js', 'model.js', 'source.js'],
      'source.js': ['api/_utils/directionPlans/row.js', 'api/_utils/planPicture/reader.js', 'api/_utils/planPicture/source.js', 'api/_utils/planUpdates/source.js', 'src/utils/marketCalendar.js'],
    });
  });
  it('the door passes on these names, each from this file, and defines nothing of its own', () => {
    const door = own('source.js');
    expect({
      calendar: passedOnFrom(door, '../../../src/utils/marketCalendar.js'),
      panel: passedOnFrom(door, '../planUpdates/source.js'),
      picture: passedOnFrom(door, '../planPicture/source.js'),
      pictureReader: passedOnFrom(door, '../planPicture/reader.js'),
      row: passedOnFrom(door, '../directionPlans/row.js'),
    }).toEqual({
      calendar: ['getSessionForDate'],
      panel: ['etDateOf', 'historyOf', 'latestNightOf', 'planCheckFlagOn', 'readBars', 'readNightAnswers', 'splitAnswerAt'],
      picture: ['exactSplitsIn', 'notTrustedIn'],
      pictureReader: ['readKeptCases'],
      row: ['SPAN_MEDIUM_MONTHS', 'monthsAfter'],
    });
    expect(Object.keys(source).sort()).toEqual([
      'SPAN_MEDIUM_MONTHS', 'etDateOf', 'exactSplitsIn', 'getSessionForDate', 'historyOf', 'latestNightOf', 'monthsAfter', 'notTrustedIn',
      'planCheckFlagOn', 'readBars', 'readKeptCases', 'readNightAnswers', 'splitAnswerAt',
    ]);
    // nothing but `export { … } from`: no function, no constant and no import of its own
    expect(code(door).replace(/export\s*\{[^}]*\}\s*from\s*'[^']+';/g, '').trim()).toBe('');
  });
  it('the names each file takes from the door, name by name', () => {
    expect(Object.fromEntries(product.filter((f) => f.path !== `${LIB}source.js`).map((f) => [short(f.path), takenFrom(f, './source.js')]))).toEqual({
      'calendar.js': ['etDateOf', 'getSessionForDate'],
      'constants.js': [],
      'defaults.js': ['SPAN_MEDIUM_MONTHS', 'monthsAfter'],
      'inputs.js': ['exactSplitsIn', 'notTrustedIn', 'splitAnswerAt'],
      'model.js': [],
      'reader.js': ['historyOf', 'latestNightOf', 'planCheckFlagOn', 'readBars', 'readKeptCases', 'readNightAnswers'],
    });
  });
  it('the functions that take a database go to reader.js alone', () => {
    const takesDb = ['readBars', 'readKeptCases', 'readNightAnswers'];
    for (const name of PURE) expect(takenFrom(own(name), './source.js').filter((n) => takesDb.includes(n)), name).toEqual([]);
    // and every function of the door whose name says it reads is one of those three
    expect(Object.keys(source).filter((n) => /^read/.test(n)).sort()).toEqual(takesDb);
  });
});

describe('the pure files: no database, no clock, no chance, no network, no log, no rounding', () => {
  const NEVER = Object.freeze({
    'a clock': CLOCK,
    chance: /\bMath\.random\b|\bcrypto\b|\brandomUUID\b/,
    'a database': /\bdb\b|\.collection\s*\(|\.doc\s*\(|\.getAll\s*\(|\.where\s*\(|\bfirestore\b|\bfirebase\b/i,
    'the network or the machine': /\bfetch\w*\s*\(|https?:\/\/|\bprocess\b|\brequire\s*\(|\bimport\s*\(/,
    'a log': /\bconsole\b/,
    // the last four: a number cut to a whole one by a bit operation, and a remainder taken off it
    rounding: /\bMath\.(?:round|floor|ceil|trunc|fround)\b|\.toFixed\s*\(|\.toPrecision\s*\(|\.toExponential\s*\(|\.toLocaleString\s*\(|\bparseInt\b|\bIntl\b|(?<!\|)\|\s*0\b|~~|>>>?\s*0\b|%/,
    'a wait': /\bawait\b|\basync\b|\bPromise\b|\.then\s*\(/,
  });
  it.each(PURE)('%s', (name) => {
    const text = code(own(name));
    expect(Object.entries(NEVER).filter(([, re]) => re.test(text)).map(([what]) => what)).toEqual([]);
  });
  it('planted: each of them is found', () => {
    const planted = {
      'a clock': ['const now = Date.now();', 'const d = new Date();', 'setTimeout(f, 10);', 'const ms = +new Date;', 'const s = Date.parse(Date());', "const now = Date['now']();", 'const now = Date . now();', 'new Date ( )'],
      chance: ['const r = Math.random();'],
      'a database': ['const snap = await db.collection("ideaPlans").get();', 'ref.doc(id)'],
      'the network or the machine': ['const r = fetch(url);', 'const key = process.env.KEY;', "const u = 'https://example.com';"],
      'a log': ['console.warn("x");'],
      rounding: ['const r = Math.round(x * 100) / 100;', 'x.toFixed(2)', 'Math.floor(x)', 'const whole = x | 0;', 'const whole = ~~x;', 'const whole = x >> 0;', 'x.toExponential(2)', 'x.toLocaleString()', 'const cut = x - x % step;'],
      'a wait': ['const x = await read();', 'async function f() {}'],
    };
    for (const [what, lines] of Object.entries(planted)) for (const line of lines) expect(NEVER[what].test(line), line).toBe(true);
    // a moment handed in is not a clock: the pure files do make a date of a number, and read a stored time
    for (const fine of ['new Date(ms).toISOString()', 'Date.parse(night.at) < entryOpenMs', 'const day = etDateOf(ms);', 'Date.UTC(y, m, d)']) expect(NEVER['a clock'].test(fine), fine).toBe(false);
    // a value or nothing is not a cut
    expect(NEVER.rounding.test('const n = count || 0;')).toBe(false);
  });
});

describe('one reader: reader.js takes the database, hands it to functions that read, and never writes', () => {
  const text = code(own('reader.js'));
  const WRITES = /\.(?:create|update|delete|add|batch|runTransaction|bulkWriter|commit)\s*\(|\bFieldValue\b|\{\s*merge\s*:/;
  const REACHES_IN = /\.(?:collection|collectionGroup|doc|getAll|where|listDocuments|listCollections)\s*\(/;
  const HANDED = ['historiesOnce(db', 'nightsOnce(db', 'readBars(db', 'readKeptCases(db', 'readNightAnswers(db', 'readTracked(db', 'rowTrackingOf(db'];
  /** What a text of the reader breaks, by name: none for the file as it is. */
  const broken = (t) => [
    ['a call on the database', (t.match(/\bdb\s*\??\.\s*\w+/g) ?? []).length > 0],
    // every mention of it is a function's first argument: never another name for it, an object around it, a later argument or a computed name
    ['the database somewhere but a first argument', (t.match(/\bdb\b/g) ?? []).length !== (t.match(/\b\w+\(db\b/g) ?? []).length],
    ['the database handed to another function', [...new Set(t.match(/\b\w+\(db\b/g) ?? [])].sort().join() !== HANDED.join()],
    ['a call that reaches into a database', REACHES_IN.test(t)],
    ['a write of the admin SDK', WRITES.test(t)],
    // `.set(` is a Map's here, three times: the days held, a symbol's years held, and the answer built
    ['a .set( that is not one of the three Maps\'', (t.match(/\.set\s*\(/g) ?? []).length !== 3 || [...new Set(t.match(/\b\w+\.set\(/g) ?? [])].sort().join() !== 'held.set(,out.set('],
    ['a clock, chance, a key, the network or a log', CLOCK.test(t) || /\bMath\.random\b|\bcrypto\b|\bprocess\b|\bconsole\b|\bfetch\w*\s*\(/.test(t)],
    // every `const`/`let` at the start of a line (the file's own level) is a function or a pure helper; nothing hangs on a
    // function of the file or on the machine's own objects
    ['a value held at the top of the file', (t.match(/^(?:export\s+)?(?:const|let|var)\s+\w+/gm) ?? []).join() !== 'const hasText'],
    ['something kept on a function or on the machine', /\b(?:rowTrackingOf|readTracked|nightsOnce|historiesOnce)\s*(?:\.|\[)|\bglobalThis\b|\bglobal\s*\.|\bWeakMap\b|\bWeakRef\b/.test(t)],
  ].filter(([, bad]) => bad).map(([what]) => what);

  it('as it is: the database is only handed on, nothing is written, no clock is read and nothing is kept', () => {
    expect(broken(text)).toEqual([]);
    expect(text.match(/^(?:export\s+)?(?:async\s+)?function\s+\w+/gm)).toEqual(['function nightsOnce', 'function historiesOnce', 'async function readTracked', 'export function rowTrackingOf']);
  });
  it.each([
    ['a call on the database', 'const snap = await db.collection(name).get();'],
    ['a write of the admin SDK', 'await ref.update({ a: 1 });'],
    ['a write of the admin SDK', 'tx.create(ref, doc);'],
    ['a write of the admin SDK', 'ref.set(doc, { merge: true });'],
    ['a .set( that is not one of the three Maps\'', 'await ref.set(piece);'],
    // the write a reader of this guard slipped past its first form: the handle under another name, the `.set(` after a call
    ['a .set( that is not one of the three Maps\'', 'const keep = (piece, store) => store.collection(\'planTracked\').doc(piece.id).set(piece);'],
    ['a call that reaches into a database', 'const keep = (piece, store) => store.collection(\'planTracked\').doc(piece.id).set(piece);'],
    ['the database somewhere but a first argument', 'await keep({ id: plan.planId }, db);'],
    ['the database somewhere but a first argument', 'const tools = { db };'],
    ['the database somewhere but a first argument', 'const store = db;'],
    ['the database somewhere but a first argument', 'const col = db[name](path);'],
    ['the database handed to another function', 'await keep(db, piece);'],
    ['a clock, chance, a key, the network or a log', 'const now = Date.now();'],
    ['a clock, chance, a key, the network or a log', 'const ms = +new Date;'],
    ['a clock, chance, a key, the network or a log', 'const s = Date.parse(Date());'],
    ['a clock, chance, a key, the network or a log', 'console.warn(plan.planId);'],
    ['a value held at the top of the file', 'const CACHE = new Map();'],
    ['a value held at the top of the file', 'let last = null;'],
    ['something kept on a function or on the machine', '  rowTrackingOf.kept ??= new Map();'],
    ['something kept on a function or on the machine', '  globalThis.__planTracked ??= new Map();'],
  ])('planted, and found: %s — %s', (what, line) => {
    expect(broken(`${text}\n${line}\n`)).toContain(what);
  });
});

describe('nothing kept: no file of the folder holds a value at its own level, but the calendar\'s days', () => {
  /** The values a file holds at its own level that can change: a `let` or a `var`, or a container that is not frozen. */
  const heldBy = (t) => [
    ...(t.match(/^(?:export\s+)?(?:let|var)\s+\w+/gm) ?? []),
    ...[...t.matchAll(/^(?:export\s+)?const\s+(\w+)\s*=\s*(?:new\s+\w+|\[|\{)/gm)].map((m) => m[1]),
  ];
  it('the one such value is calendar.js KEPT: each day\'s calendar answer, nothing read and nothing of a player', () => {
    expect(Object.fromEntries(product.map((f) => [short(f.path), heldBy(code(f))]).filter(([, held]) => held.length > 0))).toEqual({ 'calendar.js': ['KEPT'] });
    expect(product.filter((f) => /\bglobalThis\b|\bglobal\s*\.|\bWeakMap\b|\bWeakRef\b/.test(code(f))).map((f) => short(f.path))).toEqual([]);
  });
  it('planted, and found: a Map, a list, an object, a let', () => {
    expect(heldBy('const SEEN = new Map();\nexport const LIST = [];\nconst BY = {};\nlet count = 0;\nexport const FROZEN = Object.freeze({});\nconst f = () => [];')).toEqual(['let count', 'SEEN', 'LIST', 'BY']);
  });
});

describe('no spend: the folder calls no model, no search and no vendor', () => {
  const SPENDS = /modelTurn|runTurn|anthropic|openai|gemma|\bexa(?:Search|Client)?\b|exa-js|webSearch|searchOf|eodhd|elevenlabs|apiKey|\bfetch\w*\(|https?:\/\//i;
  it('in code, no file of the folder names a model, a search, a vendor, a key or an address', () => {
    expect(product.filter((f) => SPENDS.test(code(f))).map((f) => short(f.path))).toEqual([]);
    expect(Object.keys(source).filter((n) => /turn|search|fetch|vendor|spend|charge/i.test(n))).toEqual([]);
    for (const planted of ["import { runTurn } from '../sharedResearch/modelTurn.js';", 'const r = await fetch(url);', "const u = 'https://example.com/x';"]) expect(SPENDS.test(planted), planted).toBe(true);
  });
});

describe('the player\'s own plans only: one plan in, its numbers out', () => {
  it('no file of the folder names a collection of plans, of updates, of checks or of players, a leaderboard, a cohort, a band or an exam', () => {
    const ACROSS = /\bcollectionGroup\b|ideaPlans|ideaUpdates|ideaChecks|\busers\b|\bagents\b|\bleaderboard\b|\bcohort\b|\bband(?:s)?\b|\bexam\b/i;
    expect(product.filter((f) => ACROSS.test(code(f))).map((f) => short(f.path))).toEqual([]);
    for (const planted of ["db.collectionGroup('ideaPlans')", "db.collection('users')", 'const bands = bandsOf(cases);']) expect(ACROSS.test(planted), planted).toBe(true);
  });
  it('the reader\'s one export takes one player and answers a rule for one plan', () => {
    const text = code(own('reader.js'));
    expect(text.match(/^export\s+.*$/gm)).toEqual(['export function rowTrackingOf(db, { uid, nowMs }) {']);
    expect(text).toMatch(/if \(!hasText\(uid\) \|\| plan\?\.userId !== uid\) throw new TypeError\(/);
  });
});

describe('one way in: outside the folder only the research route loads it', () => {
  // a file outside the folder can load a file of it only by an import that names the folder, so only the files whose text
  // names it (in any case: Windows resolves a path whatever its case) have their imports read. Reading the imports of
  // every file of api/ and src/ took this row twelve seconds on Linux and past thirty on a loaded PC.
  const NAMERS = FILES.filter((f) => !f.path.startsWith(LIB) && /plantracking/i.test(f.text));
  const importersOf = (target) => NAMERS.filter((f) => importsOf(f).some((p) => p.toLowerCase() === target.toLowerCase())).map((f) => f.path).sort();
  it('the reader is loaded by the route alone, and no other file of the folder is loaded from outside it', () => {
    expect(importersOf(`${LIB}reader.js`)).toEqual([ROUTE]);
    for (const name of ['calendar.js', 'defaults.js', 'inputs.js', 'model.js', 'source.js']) expect(importersOf(`${LIB}${name}`), name).toEqual([]);
    // the ids are read by the rows that hold the tab's and the route's answers
    expect(importersOf(`${LIB}constants.js`)).toEqual(['api/forge/shared-research.planTracking.route.test.js']);
    expect(importersOf(`${LIB}__fixtures__/tracking.js`)).toEqual([]);
  });
  it('no file under src/ loads the folder, and none outside src/config names it', () => {
    // (under src/config the switch's own pin test holds the line of the route that calls the folder's reader)
    const named = FILES.filter((f) => f.path.startsWith('src/') && !f.path.startsWith('src/config/') && /planTracking\b|plan-tracking/.test(f.text)).map((f) => f.path);
    expect(named).toEqual([]);
    expect(NAMERS.filter((f) => f.path.startsWith('src/') && importsOf(f).some((p) => p.toLowerCase().startsWith(LIB.toLowerCase()))).map((f) => f.path)).toEqual([]);
  });
  it('the route takes one name from it, and calls it once, behind the switch', () => {
    const route = FILES.find((f) => f.path === ROUTE);
    expect(takenFrom(route, '../_utils/planTracking/reader.js')).toEqual(['rowTrackingOf']);
    expect(code(route).match(/\browTrackingOf\s*\(/g)).toHaveLength(1);
    // one call, as the value of the tab read's one option, behind a question asked at that moment
    // behind the switch, asked first; and never for an invited player, whose view does not name the piece
    expect(code(route)).toMatch(/trackedOf: \w+\(\) && invited !== true \? rowTrackingOf\(db, \{ uid, nowMs \}\) : null,/);
  });
});
