// api/_utils/archetypeRead/archetypeReadImportGuard.test.js
//
// Beta task 6.5 — THE FOLDER'S BOUNDARY, read from the source by the house parser:
//   rule 1   no model call is reachable from the folder: every module any of its files loads, followed to the end, is a
//            file of this repository or `node:crypto`. No package at all: no model's, no vendor's, no database's
//   rule 2   it writes nothing: one file takes a database, its calls on it are two queries, and no file names a call that
//            writes. No rule, index, route or job names the folder
//   rule 5   Part 2 of the lines (the steps of "Play the pattern") is used by nothing yet
//   dark     nothing the app runs imports the folder: outside it, only the practice run's two scripts do
// The task that wires the read to the plan's page adds its own file to the two lists it then breaks, in one line each.

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { callNamesOf, importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import * as source from './source.js';

// It reads the whole tree and parses what the folder reaches: about two seconds alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..', '..');
const LIB = 'api/_utils/archetypeRead/';
const PRACTICE = 'scripts/experiments/archetype-read-practice/';
const slash = (p) => p.replaceAll('\\', '/');

const FILES = ['api', 'src', 'scripts', 'test'].flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f) && !f.includes('node_modules/') && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const fileAt = (path) => FILES.find((f) => f.path === path);
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/');
const code = (f) => stripComments(f.text, f.path);
/** Every module a file loads (import, export-from, dynamic import, require), a local one resolved against the file. */
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const lib = FILES.filter((f) => f.path.startsWith(LIB));
const product = lib.filter((f) => !isTest(f.path));
const PURE = ['families.js', 'format.js', 'lines.js', 'model.js', 'read.js', 'source.js', 'view.js'].map((n) => `${LIB}${n}`);
const READER = `${LIB}reader.js`;

/** A local module as the file it names, or as written when no such file is there. */
const moduleFileOf = (p) => (existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile() ? p : ['.js', '.jsx', '.mjs', '/index.js'].map((e) => `${p}${e}`).find((c) => existsSync(join(ROOT, c))) ?? p);
/** Everything reached from `starts`, each start included: repository files by path, and whatever else by its specifier. */
function reachedFrom(starts, read = (p) => readFileSync(join(ROOT, p), 'utf8')) {
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    // a package or a builtin is an end; so is a path that names no file, which `notOurs` then reports
    if (!/^(?:api|src|scripts|test)\//.test(path) || !/\.(?:js|jsx|mjs|cjs)$/.test(path) || !existsSync(join(ROOT, path))) return;
    const text = read(path);
    if (opaqueImportsOf(text, path).length > 0) seen.add(`(an import no static reading can follow, in ${path})`);
    for (const next of importsOf({ path, text })) walk(next.startsWith('api/') || next.startsWith('src/') || next.startsWith('scripts/') || next.startsWith('test/') ? moduleFileOf(next) : next);
  };
  for (const s of starts) walk(s);
  return [...seen].sort();
}
/** What was reached that is no file of the repository: a package, a builtin, a path that names no file. */
const notOurs = (reached) => reached.filter((p) => !/^(?:api|src)\//.test(p) || !existsSync(join(ROOT, p)));

describe('the folder as the guard reads it', () => {
  it('reads the folder and the repository (the guard itself is running)', () => {
    expect(product.map((f) => f.path.slice(LIB.length)).sort()).toEqual(['families.js', 'format.js', 'lines.js', 'model.js', 'read.js', 'reader.js', 'source.js', 'view.js']);
    expect(lib.filter((f) => isTest(f.path)).map((f) => f.path.slice(LIB.length)).sort()).toEqual([
      '__fixtures__/rows.js', 'archetypeReadImportGuard.test.js', 'families.test.js', 'format.test.js', 'lines.test.js', 'read.test.js', 'reader.test.js', 'view.test.js',
    ]);
    expect(FILES.length).toBeGreaterThan(1500);
    for (const top of ['api/', 'src/', 'scripts/', 'test/']) expect(FILES.some((f) => f.path.startsWith(top)), top).toBe(true);
  });
  it('each file imports exactly these, and none by a path no static reading can follow', () => {
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    expect(Object.fromEntries(product.map((f) => [f.path.slice(LIB.length), importsOf(f).map((p) => (p.startsWith(LIB) ? p.slice(LIB.length) : p)).sort()]))).toEqual({
      'families.js': ['lines.js', 'model.js', 'source.js'],
      'format.js': ['source.js'],
      'lines.js': [],
      'model.js': [],
      'read.js': ['families.js', 'format.js', 'lines.js', 'model.js', 'source.js'],
      // the reader: the plans' collection name and schema, the scan's read door, and the folder's own files
      'reader.js': ['api/_utils/ideaPlans/model.js', 'api/_utils/setupScan/reader.js', 'families.js', 'read.js'],
      // the one door of the pure files: constants and pure functions
      'source.js': ['api/_utils/rankingConfig.js', 'api/_utils/setupEvaluator/evidenceValues.js', 'api/_utils/setupEvaluator/thresholds.js', 'api/_utils/setupScan/constants.js'],
      'view.js': ['model.js'],
    });
    expect(product.filter((f) => /\bimport\s*\*|\bexport\s*\*/.test(code(f))).map((f) => f.path)).toEqual([]);
  });
  it('the one door passes on these names and no other, and holds nothing of its own', () => {
    expect(Object.keys(source).sort()).toEqual([
      'DV1_FAMILY', 'LEVELS_WHY', 'NO_TARGET_WHY', 'ROW_ANSWERS', 'SCAN_VERSION', 'STOCK_UNIVERSE', 'TF1_FAMILY', 'TF_SETUP_V1_THRESHOLDS', 'describeRuleSet', 'multiplyDecimal', 'toDecimal', 'toNumber',
    ]);
    expect(code(fileAt(`${LIB}source.js`)).replace(/export\s*\{[^}]*\}\s*from\s*'[^']+';/g, '').trim()).toBe('');
  });
  it('the tests reach outside the folder through the fixtures, the house parser and, for the two reads the reader makes itself, their stores', () => {
    const outside = Object.fromEntries(lib.filter((f) => isTest(f.path)).map((f) => [f.path.slice(LIB.length), importsOf(f).filter((p) => p.startsWith('api/') && !p.startsWith(LIB)).sort()]).filter(([, list]) => list.length > 0));
    expect(outside).toEqual({
      '__fixtures__/rows.js': [
        'api/_utils/setupEvaluator/tfSetupV1.js',
        'api/_utils/setupScan/__fixtures__/dv1World.js', 'api/_utils/setupScan/__fixtures__/scanBars.js', 'api/_utils/setupScan/__fixtures__/scanDb.js', 'api/_utils/setupScan/__fixtures__/scanWorld.js',
        'api/_utils/setupScan/dv1.js', 'api/_utils/setupScan/families.js', 'api/_utils/setupScan/reader.js', 'api/_utils/setupScan/row.js', 'api/_utils/setupScan/source.js',
      ],
      'archetypeReadImportGuard.test.js': ['api/_utils/filmRoom/__fixtures__/jsSource.js'],
      'reader.test.js': ['api/_utils/ideaPlans/store.js', 'api/_utils/sharedResearch/store.js'],
    });
  });
});

describe('rule 1: no model call is reachable from the folder', () => {
  it('the walker follows an import to the end: from the plans\' store it reaches the model\'s package, from the scan\'s source the database\'s', () => {
    expect(notOurs(reachedFrom(['api/_utils/ideaPlans/store.js']))).toContain('@anthropic-ai/sdk');
    expect(notOurs(reachedFrom(['api/_utils/sharedResearch/store.js']))).toContain('@anthropic-ai/sdk');
    expect(notOurs(reachedFrom(['api/_utils/setupScan/source.js']))).toEqual(expect.arrayContaining(['firebase-admin/firestore']));
    expect(reachedFrom(['api/_utils/setupScan/source.js'])).toContain('api/_utils/eodhdFetchGuard.js'); // why the join does not take the scan's sector function from there
    // planted: a pure file that loads a model's package, a vendor's client, or a module by a computed path
    const planted = (line) => notOurs(reachedFrom([`${LIB}view.js`], (p) => (p === `${LIB}model.js` ? `${line}\n${readFileSync(join(ROOT, p), 'utf8')}` : readFileSync(join(ROOT, p), 'utf8'))));
    expect(planted("import Anthropic from '@anthropic-ai/sdk';")).toEqual(['@anthropic-ai/sdk']);
    expect(planted("const { GoogleGenAI } = await import('@google/genai');")).toEqual(['@google/genai']);
    expect(planted("const sdk = require('openai');")).toEqual(['openai']);
    expect(planted("import { runModelTurn } from '../sharedResearch/modelTurn.js';")).toContain('@anthropic-ai/sdk');
    expect(planted("import '../ideaPlans/store.js';")).toContain('@anthropic-ai/sdk');
    expect(planted('const m = await import(name);')).toEqual([`(an import no static reading can follow, in ${LIB}model.js)`]);
    expect(planted("import x from '../noSuchModule.js';")).toEqual(['api/_utils/noSuchModule.js']);
    expect(planted('')).toEqual([]);
  });
  it('from every file of the folder, everything reached is a file of this repository or node:crypto', () => {
    for (const f of product) expect(notOurs(reachedFrom([f.path])), f.path).toEqual(f.path === `${LIB}lines.js` || f.path === `${LIB}model.js` || f.path === `${LIB}view.js` ? [] : ['node:crypto']);
    const all = reachedFrom(product.map((f) => f.path));
    expect(notOurs(all)).toEqual(['node:crypto']);
    expect(all.length).toBeGreaterThan(60);
    // and none of it is the model's turn, a model's client or the price vendor's
    expect(all.filter((p) => /anthropic|gemini|gemma|openai|genai|llm|modelturn|modelclient|eodhd|finnhub|firebaseadmin/i.test(p))).toEqual([]);
  });
  it('no file of the folder names a model, a network call or a key', () => {
    const named = /anthropic|gemini|gemma|openai|claude|\bllm\b|genai|api[_-]?key|\bfetch\b|https?:|XMLHttpRequest|WebSocket/i;
    expect(product.filter((f) => named.test(code(f))).map((f) => f.path)).toEqual([]);
    for (const planted of ["const c = new Anthropic();", "await fetch(url)", "const k = process.env.GEMINI_API_KEY;", "const u = 'https://eodhd.com/api';"]) expect(named.test(planted)).toBe(true);
  });
});

describe('rule 2: it writes nothing', () => {
  /** Every call that writes to a database, and the two ways to a document other than a query (the reader has no use for either). */
  const WRITERS = ['set', 'create', 'update', 'delete', 'add', 'batch', 'commit', 'runTransaction', 'bulkWriter', 'recursiveDelete', 'getAll', 'doc'];
  const membersOf = (f) => [...new Set(memberNamesOf(f.text, f.path).map((m) => m.name))];

  it('one file takes a database, and it alone waits for anything', () => {
    expect(product.filter((f) => /\bdb\b/.test(code(f))).map((f) => f.path)).toEqual([READER]);
    expect(product.filter((f) => /\basync\b|\bawait\b|\bPromise\b|\.then\s*\(/.test(code(f))).map((f) => f.path)).toEqual([READER]);
    expect(product.filter((f) => importsOf(f).includes(READER)).map((f) => f.path)).toEqual([]);
  });
  it('its calls on the database are two queries: the player\'s agents and the player\'s plans', () => {
    const reader = code(fileAt(READER));
    expect([...reader.matchAll(/db\s*\.\s*(\w+)\s*\(([^)]*)\)\s*\.\s*(\w+)\s*\(([^)]*)\)\s*\.\s*(\w+)\s*\(/g)].map((m) => m.slice(1, 6))).toEqual([
      ['collection', 'AGENTS_COLLECTION', 'where', "'ownerId', '==', uid", 'get'],
      ['collection', 'IDEA_PLANS_COLLECTION', 'where', "'userId', '==', uid", 'get'],
    ]);
    expect([...reader.matchAll(/\bdb\b/g)]).toHaveLength(2 + 3 + 4); // the two queries; three functions take it; it is handed on four times
    expect([...reader.matchAll(/(?<!function )\b(readRow|readArchetypeOf|readFollowedPlans)\(db, /g)].map((m) => m[1]).sort()).toEqual(['readArchetypeOf', 'readFollowedPlans', 'readRow', 'readRow']);
    expect(reader).toContain("const AGENTS_COLLECTION = 'agents';");
    const calls = callNamesOf(fileAt(READER).text, READER).map((c) => c.name);
    expect(['collection', 'where', 'get'].map((n) => calls.filter((c) => c === n).length)).toEqual([2, 2, 2]);
    expect(calls).not.toContain('[computed]');
  });
  it('the reader names no call that writes, and the scan\'s read door it calls has none either', () => {
    expect(membersOf(fileAt(READER)).filter((m) => WRITERS.includes(m))).toEqual([]);
    expect(membersOf(fileAt('api/_utils/setupScan/reader.js')).filter((m) => WRITERS.filter((w) => w !== 'doc').includes(m))).toEqual([]);
    for (const planted of ["db.collection('x').doc('y').set(row)", "ref['update'](row)", 'snap.ref?.delete()', 'db.batch()', 'const w = ref.create; w(row)', 'db.runTransaction(f)', "db.collection('x').add(row)"]) {
      expect(membersOf({ text: planted, path: 'planted.js' }).filter((m) => WRITERS.includes(m)), planted).not.toEqual([]);
    }
    // the pure files take no database: what they add to is a set or a list of their own
    expect(PURE.map(fileAt).flatMap((f) => membersOf(f).filter((m) => WRITERS.includes(m)).map((m) => `${f.path.slice(LIB.length)}: ${m}`))).toEqual(['read.js: add']);
  });
  it('no store, clock, environment, log, timer or random number in any file of the folder', () => {
    const banned = /firebase|firestore|getAdminDb|globalThis|\bprocess\b|import\.meta|Date\.now|new Date\b|(?<!new )\bDate\(|\bDate\s*\[|performance\.|Math\.random|console\.|setTimeout|setInterval|localStorage|\brequire\s*\(/i;
    expect(product.filter((f) => banned.test(code(f))).map((f) => f.path)).toEqual([]);
    for (const planted of ['const n = Date.now();', 'const d = new Date();', 'process.env.X', 'console.log(row)', 'const s = Date();', "const n = Date['now']();", 'getAdminDb()', 'Math.random()', "require('fs')"]) expect(banned.test(planted)).toBe(true);
  });
  it('no rule, index, route, job or schedule names the folder', () => {
    for (const name of ['firestore.rules', 'firestore.indexes.json', 'vercel.json', 'firebase.json', 'package.json']) {
      expect(existsSync(join(ROOT, name)), name).toBe(true);
      expect(/archetype-?_?read/i.test(readFileSync(join(ROOT, name), 'utf8')), name).toBe(false);
    }
    // and no file under api/ or src/ outside the folder names it at all, but the scan's guard, which lists who uses the scan
    expect(FILES.filter((f) => /^(?:api|src)\//.test(f.path) && !f.path.startsWith(LIB) && /archetype-?_?read(?![a-z])/i.test(f.text)).map((f) => f.path).sort()).toEqual([
      'api/_utils/setupScan/setupScanImportGuard.test.js',
    ]);
  });
});

describe('dark: nothing the app runs imports the folder', () => {
  /** The folder, or a file under it, however the path's case is written. */
  const isTheFolder = (p) => p.toLowerCase() === LIB.toLowerCase().slice(0, -1) || p.toLowerCase().startsWith(LIB.toLowerCase());
  /** Only a file that names the folder can import it by a written path; only those are parsed. */
  const importersIn = (files) => files.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('archetyperead') && importsOf(f).some(isTheFolder)).map((f) => f.path).sort();

  it('outside the folder, only the practice run\'s two scripts import it', () => {
    expect(importersIn(FILES)).toEqual([`${PRACTICE}linesFile.mjs`, `${PRACTICE}practice.mjs`]);
    expect(importersIn(FILES).filter((p) => /^(?:api|src)\//.test(p))).toEqual([]);
  });
  it.each([
    ['a route importing the reader', 'api/plans/read.js', "import { readArchetypeRead } from '../_utils/archetypeRead/reader.js';"],
    ['a screen importing the lines', 'src/components/Plans/Read.jsx', "import { READ_LINES } from '../../../api/_utils/archetypeRead/lines.js';"],
    ['a cron loading it when it runs', 'api/cron/zz.js', "const m = await import('../_utils/archetypeRead/read.js');"],
    ['a re-export', 'api/_utils/zz.js', "export * from './archetypeRead/view.js';"],
    ['a require', 'api/zz.cjs', "const r = require('./_utils/archetypeRead/reader');"],
    ['a path without its extension', 'api/agent/z.js', "import { readOf } from '../_utils/archetypeRead/read';"],
    ['a path in another case', 'api/agent/z.js', "import { readOf } from '../_utils/ArchetypeRead/read.js';"],
    ['the folder itself', 'api/agent/z.js', "import x from '../_utils/archetypeRead';"],
    ['a side-effect import', 'src/zz.js', "import '../api/_utils/archetypeRead/families.js';"],
    ['the fixtures', 'api/agent/y.js', "import { ROWS } from '../_utils/archetypeRead/__fixtures__/rows.js';"],
  ])('planted: %s is found', (_what, path, text) => {
    expect(importersIn([{ path, text }])).toEqual([path]);
  });
  it.each([
    ['a path written in a list, not imported', 'api/_utils/zz.test.js', "const ALLOWED = ['api/_utils/archetypeRead/reader.js'];"],
    ['a folder of a longer name', 'api/zz.js', "import x from './_utils/archetypeReadings/read.js'; // archetypeRead"],
    ['an import written inside a comment', 'api/zz.js', "// import { readOf } from './_utils/archetypeRead/read.js';"],
  ])('planted: %s is not an import of it', (_what, path, text) => {
    expect(importersIn([{ path, text }])).toEqual([]);
  });
});

describe('rule 5: Part 2 of the lines is used by nothing yet', () => {
  const naming = (word) => FILES.filter((f) => f.text.includes(word) && code(f).includes(word)).map((f) => f.path).sort();

  it('the steps of "Play the pattern" are named by the constants file, its tests and the comparison with the lines file, and by nothing else', () => {
    expect(naming('PLAY_THE_PATTERN').filter((p) => !isTest(p))).toEqual([`${LIB}lines.js`, `${PRACTICE}linesFile.mjs`]);
    expect(naming('PLAY_THE_PATTERN').filter(isTest)).toEqual([`${LIB}archetypeReadImportGuard.test.js`, `${LIB}families.test.js`, `${LIB}lines.test.js`]);
  });
  it('no file of the folder takes the constants file whole, so none can reach Part 2 by another name', () => {
    const takers = product.filter((f) => importsOf(f).includes(`${LIB}lines.js`));
    expect(takers.map((f) => f.path.slice(LIB.length))).toEqual(['families.js', 'read.js']);
    for (const f of takers) {
      const named = /import\s*\{([^}]*)\}\s*from\s*'\.\/lines\.js'/.exec(code(f))[1].split(',').map((s) => s.trim()).filter(Boolean);
      expect(named.includes('PLAY_THE_PATTERN'), f.path).toBe(false);
      expect(named.every((n) => /^[A-Z_]+$/.test(n)), f.path).toBe(true);
    }
    expect(importsOf(fileAt(`${LIB}view.js`))).not.toContain(`${LIB}lines.js`);
  });
});
