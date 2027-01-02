// api/_utils/planTracking/planTrackingImportGuard.test.js
//
// "Feel alive", part B, page 1 (the tracked numbers of a followed plan): THE FOLDER'S BOUNDARY, read from the source by the
// house parser.
//   one door      only source.js loads a file of another task. Each file's imports, and each name it takes from the
//                 door, are pinned: a file that starts to read more shows here by name
//   pure files    constants.js, defaults.js, calendar.js, model.js and inputs.js hold no database, no clock, no chance,
//                 no network, no log and no rounding
//   one reader    reader.js alone takes a database, hands it only to functions that read, and never writes
//   no spend      nothing in the folder names a model, a search, a vendor, a key or an address
//   one way in    outside the folder only the research route loads it, and only its reader; no file under src/ does
//   the player's  nothing in the folder reads a list of plans, of players or of outcomes: one plan in, its numbers out
//
// It walks api/ and src/ and no other folder.

import { describe, it, expect, vi } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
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
    'a clock': /\bDate\.now\b|\bnew\s+Date\s*\(\s*\)|\bperformance\b|\bsetTimeout\b|\bsetInterval\b|\bsetImmediate\b/,
    chance: /\bMath\.random\b|\bcrypto\b|\brandomUUID\b/,
    'a database': /\bdb\b|\.collection\s*\(|\.doc\s*\(|\.getAll\s*\(|\.where\s*\(|\bfirestore\b|\bfirebase\b/i,
    'the network or the machine': /\bfetch\w*\s*\(|https?:\/\/|\bprocess\b|\brequire\s*\(|\bimport\s*\(/,
    'a log': /\bconsole\b/,
    rounding: /\bMath\.(?:round|floor|ceil|trunc|fround)\b|\.toFixed\s*\(|\.toPrecision\s*\(|\bparseInt\b|\bIntl\b/,
    'a wait': /\bawait\b|\basync\b|\bPromise\b|\.then\s*\(/,
  });
  it.each(PURE)('%s', (name) => {
    const text = code(own(name));
    expect(Object.entries(NEVER).filter(([, re]) => re.test(text)).map(([what]) => what)).toEqual([]);
  });
  it('planted: each of them is found', () => {
    const planted = {
      'a clock': ['const now = Date.now();', 'const d = new Date();', 'setTimeout(f, 10);'],
      chance: ['const r = Math.random();'],
      'a database': ['const snap = await db.collection("ideaPlans").get();', 'ref.doc(id)'],
      'the network or the machine': ['const r = fetch(url);', 'const key = process.env.KEY;', "const u = 'https://example.com';"],
      'a log': ['console.warn("x");'],
      rounding: ['const r = Math.round(x * 100) / 100;', 'x.toFixed(2)', 'Math.floor(x)'],
      'a wait': ['const x = await read();', 'async function f() {}'],
    };
    for (const [what, lines] of Object.entries(planted)) for (const line of lines) expect(NEVER[what].test(line), line).toBe(true);
    // a moment handed in is not a clock: the pure files do make a date of a number
    expect(NEVER['a clock'].test('new Date(ms).toISOString()')).toBe(false);
  });
});

describe('one reader: reader.js takes the database, hands it to functions that read, and never writes', () => {
  const text = code(own('reader.js'));
  it('the database is only handed on: no call is made on it here', () => {
    expect(text.match(/\bdb\s*\??\.\s*\w+/g) ?? []).toEqual([]);
    expect([...new Set(text.match(/\b\w+\(db\b/g) ?? [])].sort()).toEqual(['historiesOnce(db', 'nightsOnce(db', 'readBars(db', 'readKeptCases(db', 'readNightAnswers(db', 'readTracked(db', 'rowTrackingOf(db']);
  });
  it('it writes nothing: no write of the admin SDK is named', () => {
    const WRITES = /\.(?:create|update|delete|add|batch|runTransaction|bulkWriter|commit)\s*\(|\bFieldValue\b|\{\s*merge\s*:/;
    expect(WRITES.test(text)).toBe(false);
    // `.set(` is a Map's here, and only of these three: the days held, a symbol's years held, and the answer built
    expect([...new Set(text.match(/\b\w+\.set\(/g) ?? [])].sort()).toEqual(['held.set(', 'out.set(']);
    for (const planted of ['await ref.update({ a: 1 });', 'tx.create(ref, doc)', 'await db.runTransaction(f)', 'ref.set(doc, { merge: true })']) expect(WRITES.test(planted), planted).toBe(true);
  });
  it('it reads no clock, no chance and no key, and logs nothing', () => {
    expect(/\bDate\.now\b|\bnew\s+Date\s*\(\s*\)|\bperformance\b|\bsetTimeout\b|\bsetInterval\b|\bMath\.random\b|\bprocess\b|\bconsole\b|\bfetch\w*\s*\(/.test(text)).toBe(false);
  });
  it('it keeps nothing between two requests: no value is held at the top of the file', () => {
    // every `const`/`let` at the start of a line (the file's own level) is a function or a pure helper
    expect(text.match(/^(?:const|let|var)\s+\w+/gm) ?? []).toEqual(['const hasText']);
    expect(text.match(/^(?:export\s+)?(?:async\s+)?function\s+\w+/gm)).toEqual(['function nightsOnce', 'function historiesOnce', 'async function readTracked', 'export function rowTrackingOf']);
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
  it('no file of the folder names a collection, a list of plans or of players, a count or a sum across them', () => {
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
  const importersOf = (target) => FILES.filter((f) => !f.path.startsWith(LIB) && importsOf(f).includes(target)).map((f) => f.path).sort();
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
    expect(FILES.filter((f) => f.path.startsWith('src/') && importsOf(f).some((p) => p.startsWith(LIB))).map((f) => f.path)).toEqual([]);
  });
  it('the route takes one name from it, and calls it once, behind the switch', () => {
    const route = FILES.find((f) => f.path === ROUTE);
    expect(takenFrom(route, '../_utils/planTracking/reader.js')).toEqual(['rowTrackingOf']);
    expect(code(route).match(/\browTrackingOf\s*\(/g)).toHaveLength(1);
    // one call, as the value of the tab read's one option, behind a question asked at that moment
    expect(code(route)).toMatch(/trackedOf: \w+\(\) \? rowTrackingOf\(db, \{ uid, nowMs \}\) : null,/);
  });
});
