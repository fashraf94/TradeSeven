// api/_utils/archetypeSentence/archetypeSentenceImportGuard.test.js
//
// Beta task 6.1, session 1 — WHAT THE FOLDER REACHES, AND WHAT REACHES IT. The pure core: no store, no network, no
// switch, and nothing calls it.
//
//   1  the folder's files, and what each one loads: the folder leaves itself through ONE file, source.js, to seven
//      named modules (the read, three of the plan page's format functions, the market calendar)
//   2  nothing it reaches, followed to the end, is the fact sheet, the plan check, the update panel, a plan's text, the
//      research records or a model's client: NO SHEET VALUE CAN REACH THE BUILDER
//   3  its own files hold no clock, no random source, no setting, no store, no network call and nothing that waits
//   4  dark: no file outside the folder loads it, and none names it but the three guards that list it
//   5  the readings it takes by name are the plan page's own (planPicture/steps.js)
//
// The exam's own folders (scripts/experiments) are not walked: this build never reads them. The exam's runner, when it
// is built, will load this folder from there.

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import { READINGS as STEP_READINGS } from '../planPicture/steps.js';
import { CLOSE_AGAINST, READINGS } from './model.js';
import * as door from './source.js';

// It reads the tree and parses what the folder reaches: a few seconds alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/archetypeSentence/';
const READ = 'api/_utils/archetypeRead/';
const PICTURE = 'api/_utils/planPicture/';
const NOT_WALKED = 'scripts/experiments/';
const slash = (p) => p.replaceAll('\\', '/');
const isCode = (f) => /\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(f);
const TOPS = ['api', 'src', 'public', 'scripts', 'test'].filter((top) => existsSync(join(ROOT, top)));
const FILES = TOPS.flatMap((top) => readdirSync(join(ROOT, top), { recursive: true })
  .map((f) => slash(join(top, String(f))))
  .filter((f) => isCode(f) && !f.includes('node_modules/') && !f.startsWith(NOT_WALKED) && statSync(join(ROOT, f)).isFile()))
  .map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/');
const code = (f) => stripComments(f.text, f.path);
/** Every module a file loads (import, export-from, dynamic import, require), a local one resolved against the file. */
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const lib = FILES.filter((f) => f.path.startsWith(LIB));
const product = lib.filter((f) => !isTest(f.path));
const own = (name) => product.find((f) => f.path === `${LIB}${name}`);
const isOurs = (p) => /^(?:api|src|scripts|test|public)\//.test(p);
/** A local module's file: as written, or with the extension a bundler would add. */
const fileOf = (p) => (existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile() ? p : ['.js', '.jsx', '.mjs', '/index.js'].map((e) => `${p}${e}`).find((c) => existsSync(join(ROOT, c))) ?? p);
/** Everything reached from the given files, followed to the end. `planted` stands in for a file's text. */
function reachedFrom(starts, planted = {}) {
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    // a package is not followed, and a data file (a .json a module loads) is reached but holds no import to follow
    if (!isOurs(path) || !isCode(path)) return;
    const text = planted[path] ?? (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), 'utf8') : null);
    if (text === null) return;
    if (opaqueImportsOf(text, path).length > 0) seen.add(`(an import no static reading can follow, in ${path})`);
    for (const next of importsOf({ path, text })) walk(isOurs(next) ? fileOf(next) : next);
  };
  for (const s of starts) walk(s);
  return [...seen].sort();
}

describe('1. the folder\'s files, and what each one loads', () => {
  it('the files, by hand: seven that ship, and their tests and fixture', () => {
    expect(product.map((f) => f.path.slice(LIB.length)).sort()).toEqual(['checks.js', 'model.js', 'packet.js', 'prompt.js', 'sentenceEnd.js', 'source.js', 'words.js']);
    expect(lib.filter((f) => isTest(f.path)).map((f) => f.path.slice(LIB.length)).sort()).toEqual([
      '__fixtures__/rows.js', 'archetypeSentenceImportGuard.test.js', 'checks.test.js', 'examinedFamilies.test.js', 'packet.test.js', 'prompt.test.js', 'sentenceEnd.test.js',
      'words.test.js',
    ]);
    // and nothing in the folder is of another kind: a stored answer, a data file, a script
    expect(readdirSync(join(ROOT, LIB), { recursive: true }).map((f) => slash(String(f))).filter((f) => statSync(join(ROOT, LIB, f)).isFile() && !isCode(f))).toEqual([]);
  });
  it('what each shipped file loads, by hand; nothing is loaded by a path that is worked out', () => {
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    expect(Object.fromEntries(product.map((f) => [f.path.slice(LIB.length), importsOf(f).map((p) => (p.startsWith(LIB) ? p.slice(LIB.length) : p)).sort()]))).toEqual({
      'checks.js': ['model.js', 'packet.js', 'sentenceEnd.js', 'words.js'],
      'model.js': ['source.js'],
      'packet.js': ['model.js', 'source.js'],
      'prompt.js': ['model.js', 'node:crypto'],
      'sentenceEnd.js': [],
      'source.js': [
        `${READ}families.js`, `${READ}format.js`, `${READ}lines.js`, `${READ}model.js`, `${READ}read.js`,
        `${PICTURE}format.js`,
        'src/utils/marketCalendar.js',
      ],
      'words.js': [],
    });
    expect(product.filter((f) => /\bimport\s*\*|\bexport\s*\*/.test(code(f))).map((f) => f.path)).toEqual([]);
  });
  it('THE FOLDER LEAVES ITSELF THROUGH ONE FILE: only source.js loads a module of the repository outside it', () => {
    expect(product.filter((f) => importsOf(f).some((p) => isOurs(p) && !p.startsWith(LIB))).map((f) => f.path)).toEqual([`${LIB}source.js`]);
    // and the only package any of them loads is the hash, for the prompt's version
    expect([...new Set(product.flatMap((f) => importsOf(f)).filter((p) => !isOurs(p)))]).toEqual(['node:crypto']);
    expect(code(own('prompt.js')).match(/\bcreateHash\b/g)).toHaveLength(2);
  });
  it('what the one door passes on, by hand', () => {
    expect(Object.keys(door).sort()).toEqual([
      'ANSWERS', 'PLACEHOLDER_FORMATS', 'READ_FAMILIES', 'READ_LINES', 'VOLUME_FLOOR', 'dayText', 'filled', 'getSessionForDate', 'percentText', 'priceText', 'ratioOf',
      'readOf', 'reading', 'sizeText', 'unitsOf', 'valueOf', 'volumeMultiple',
    ]);
    // it holds no code of its own: every line of it is a comment or a re-export
    expect(code(own('source.js')).split('\n').map((l) => l.trim()).filter((l) => l !== '' && !/^export \{[^}]+\} from '[^']+';$/.test(l))).toEqual([]);
  });
  it('the read\'s reader, its store and its view are not taken: the builder is handed a row, and reads none', () => {
    const taken = importsOf(own('source.js'));
    for (const name of ['reader.js', 'source.js', 'view.js']) expect(taken, name).not.toContain(`${READ}${name}`);
    for (const name of ['reader.js', 'picture.js', 'answer.js', 'held.js', 'steps.js', 'mode.js', 'source.js']) expect(taken, name).not.toContain(`${PICTURE}${name}`);
  });
});

describe('2. no sheet value can reach the builder: what the folder reaches, followed to the end', () => {
  const all = reachedFrom(product.map((f) => f.path));
  /** The fact sheet, the plan check, the update panel and the wakes, a plan's own text and events, the directions, the research records. */
  const KEPT_OUT = /(?:^|\/)(?:factSheet|planChecks|planUpdates|planWakes|ideaPlans|ideaEvents|directionPlans|offeredDirections|researchRecords|sharedResearch|companyReports|hypothesisRecords|callRecords|explore|learning|kb|huddle|filmRoom|filmTape)\//;
  const MODELS = /anthropic|gemini|gemma|openai|genai|perplexity|llm|modelturn|modelclient/i;

  it('every path is one a static reading can follow, and the walk goes far', () => {
    expect(all.filter((p) => p.startsWith('('))).toEqual([]);
    expect(all.length).toBeGreaterThan(20);
    expect(all).toEqual(expect.arrayContaining([`${READ}read.js`, `${PICTURE}format.js`, 'src/utils/marketCalendar.js', 'node:crypto']));
  });
  it('none of it is the fact sheet, the plan check, the update panel, a plan\'s text, a research record or a model\'s client', () => {
    expect(all.filter((p) => KEPT_OUT.test(p))).toEqual([]);
    expect(all.filter((p) => MODELS.test(p))).toEqual([]);
    for (const folder of ['factSheet', 'planChecks', 'planUpdates', 'ideaPlans', 'researchRecords', 'sharedResearch', 'companyReports']) expect(existsSync(join(ROOT, 'api/_utils', folder)), folder).toBe(true);
  });
  // The plan thread's ruling of 27 Dec 2026, when two tests of this folder joined the fact sheet's own list of files that
  // name it: no file of this folder that the app runs may name the fact sheet's folder, in its code or in a comment.
  it('no file of the folder that the app runs names the fact sheet\'s folder, and the two tests that do are the two on its list', () => {
    const names = (text) => text.toLowerCase().includes('factsheet');
    expect(product.filter((f) => names(f.text)).map((f) => f.path)).toEqual([]);
    expect(lib.filter((f) => names(f.text)).map((f) => f.path).sort()).toEqual([`${LIB}archetypeSentenceImportGuard.test.js`, `${LIB}packet.test.js`]);
  });
  it.each([
    ['the fact sheet\'s builder', "import { sheetOf } from '../factSheet/sheet.js';", 'api/_utils/factSheet/sheet.js'],
    ['the plan check\'s paid run', "export { endOfSentence } from '../planChecks/paid.js';", 'api/_utils/planChecks/paid.js'],
    ['the update panel\'s reader, loaded when it runs', "const m = await import('../planUpdates/reader.js');", 'api/_utils/planUpdates/reader.js'],
    ['a plan\'s own document', "import { planOf } from '../ideaPlans/model.js';", 'api/_utils/ideaPlans/model.js'],
    ['a model\'s client', "import Anthropic from '@anthropic-ai/sdk';", '@anthropic-ai/sdk'],
  ])('planted in the door: %s is found', (_what, line, found) => {
    const planted = reachedFrom(product.map((f) => f.path), { [`${LIB}source.js`]: `${own('source.js').text}\n${line}\n` });
    expect(planted).toContain(found);
    expect(planted.some((p) => KEPT_OUT.test(p) || MODELS.test(p))).toBe(true);
  });
  it('planted in the door: an import whose path is worked out is said to be one no reading can follow', () => {
    const planted = reachedFrom(product.map((f) => f.path), { [`${LIB}source.js`]: `${own('source.js').text}\nconst m = await import(name);\n` });
    expect(planted.filter((p) => p.startsWith('('))).toEqual([`(an import no static reading can follow, in ${LIB}source.js)`]);
  });
  it('the packages reached: the hash, and the store\'s package, which the plan page\'s format file reaches through its own door and this folder never calls', () => {
    expect(all.filter((p) => !isOurs(p))).toEqual(['firebase-admin/app', 'firebase-admin/firestore', 'node:crypto']);
    // without the plan page's format file, the folder reaches the hash alone: the read's pure files load no store
    const withoutThePicture = reachedFrom(product.map((f) => f.path), { [`${LIB}source.js`]: own('source.js').text.split('\n').filter((l) => !l.includes('/planPicture/')).join('\n') });
    expect(withoutThePicture.filter((p) => !isOurs(p))).toEqual(['node:crypto']);
    expect(withoutThePicture.filter((p) => p.startsWith(PICTURE))).toEqual([]);
  });
});

describe('3. pure: the folder\'s own files hold no clock, no random source, no setting, no store, no network call and nothing that waits', () => {
  const holds = (pattern) => product.filter((f) => pattern.test(code(f))).map((f) => f.path.slice(LIB.length));

  it('no clock and no random source', () => {
    expect(holds(/\bDate\b|\bperformance\b|\bMath\.random\b|\bsetTimeout\b|\bsetInterval\b|\bcrypto\.random|\brandomUUID\b|\brandomBytes\b/)).toEqual([]);
  });
  it('no setting of the machine it runs on, and no switch', () => {
    expect(holds(/\bprocess\b|\bimport\.meta\b|\bglobalThis\b|featureFlags|_ENABLED\b|\bFLAG\b/)).toEqual([]);
  });
  it('no store and no network', () => {
    expect(holds(/\bdb\b|getDb|firestore|firebase|\.collection\s*\(|\.doc\s*\(|\bfetch\s*\(|\baxios\b|https?:\/\/|XMLHttpRequest|WebSocket|\brequire\s*\(/i)).toEqual([]);
  });
  it('nothing that waits, and nothing written to a log or a file', () => {
    expect(holds(/\basync\b|\bawait\b|\bPromise\b|\.then\s*\(/)).toEqual([]);
    expect(holds(/\bconsole\b|\bnode:fs\b|writeFile|appendFile/)).toEqual([]);
  });
  it('the patterns bite on planted lines', () => {
    const planted = ['const now = new Date();', 'const x = Math.random();', 'const k = process.env.KEY;', 'const s = await db.collection("x").get();', 'await fetch(u);', 'console.log(packet);'];
    const patterns = [/\bDate\b/, /\bMath\.random\b/, /\bprocess\b/, /\bdb\b/, /\bfetch\s*\(/, /\bconsole\b/];
    expect(planted.map((line, i) => patterns[i].test(stripComments(line, 'planted.js')))).toEqual([true, true, true, true, true, true]);
  });
});

describe('4. dark: nothing calls it', () => {
  /** The folder, or a file under it, however the path's case is written. */
  const isTheFolder = (p) => p.toLowerCase() === LIB.toLowerCase().slice(0, -1) || p.toLowerCase().startsWith(LIB.toLowerCase());
  /** Only a file that names the folder can load it by a written path; only those are parsed. */
  const importersIn = (files) => files.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('archetypesentence') && importsOf(f).some(isTheFolder)).map((f) => f.path).sort();
  const names = (text) => /archetype-?_?sentence/i.test(text);

  it('the walk covers the app, its routes, its jobs and their tests', () => {
    expect(TOPS).toEqual(['api', 'src', 'public', 'scripts', 'test']);
    expect(FILES.length).toBeGreaterThan(2000);
    for (const start of ['api/', 'src/', 'scripts/', 'test/']) expect(FILES.some((f) => f.path.startsWith(start)), start).toBe(true);
    expect(FILES.filter((f) => f.path.startsWith(NOT_WALKED))).toEqual([]);
  });
  it('NO FILE OUTSIDE THE FOLDER LOADS IT: no route, no job, no screen, no script and no test', () => {
    expect(importersIn(FILES)).toEqual([]);
  });
  it.each([
    ['a route', 'api/forge/zz.js', "import { packetOf } from '../_utils/archetypeSentence/packet.js';"],
    ['a screen', 'src/components/Plans/Zz.jsx', "import { SYSTEM_LINES } from '../../../api/_utils/archetypeSentence/prompt.js';"],
    ['a job loading it when it runs', 'api/cron/zz.js', "const m = await import('../_utils/archetypeSentence/checks.js');"],
    ['a re-export', 'api/_utils/zz.js', "export * from './archetypeSentence/model.js';"],
    ['a require', 'api/zz.cjs', "const c = require('./_utils/archetypeSentence/checks');"],
    ['a path with no extension, in another case', 'api/agent/z.js', "import { checkAnswer } from '../_utils/ArchetypeSentence/checks';"],
    ['the folder itself', 'api/agent/z.js', "import x from '../_utils/archetypeSentence';"],
    ['the fixture', 'api/agent/y.test.js', "import { inputFor } from '../_utils/archetypeSentence/__fixtures__/rows.js';"],
  ])('planted: %s is found', (_what, path, text) => {
    expect(importersIn([{ path, text }])).toEqual([path]);
  });
  it.each([
    ['a path written in a list, not loaded', 'api/_utils/zz.test.js', "const ALLOWED = ['api/_utils/archetypeSentence/source.js'];"],
    ['a folder of a longer name', 'api/zz.js', "import x from './_utils/archetypeSentences/x.js'; // archetypeSentence"],
    ['an import written inside a comment', 'api/zz.js', "// import { packetOf } from './_utils/archetypeSentence/packet.js';"],
  ])('planted: %s is not a load of it', (_what, path, text) => {
    expect(importersIn([{ path, text }])).toEqual([]);
  });
  it('no file outside the folder names it, but the three guards that list its files: two as users of theirs, the fact sheet\'s as tests that name it', () => {
    expect(FILES.filter((f) => !f.path.startsWith(LIB) && names(f.text)).map((f) => f.path).sort()).toEqual([
      `${READ}archetypeReadImportGuard.test.js`, 'api/_utils/factSheet/factSheetImportGuard.test.js', `${PICTURE}planPictureImportGuard.test.js`,
    ]);
  });
  it('no rule, index, route, job, schedule or served page names it', () => {
    for (const name of ['firestore.rules', 'firestore.indexes.json', 'vercel.json', 'firebase.json', 'package.json']) {
      expect(existsSync(join(ROOT, name)), name).toBe(true);
      expect(names(readFileSync(join(ROOT, name), 'utf8')), name).toBe(false);
    }
    const atRoot = readdirSync(ROOT, { withFileTypes: true }).filter((d) => d.isFile() && /\.(?:js|mjs|cjs|ts|json|html|rules)$/.test(d.name) && d.name !== 'package-lock.json').map((d) => d.name);
    expect(atRoot).toEqual(expect.arrayContaining(['index.html', 'vite.config.js', 'vercel.json', 'package.json']));
    expect(atRoot.filter((name) => names(readFileSync(join(ROOT, name), 'utf8')))).toEqual([]);
    const served = readdirSync(join(ROOT, 'public'), { recursive: true }).map((f) => slash(join('public', String(f)))).filter((f) => statSync(join(ROOT, f)).isFile() && /\.(?:js|mjs|json|html|txt|webmanifest)$/.test(f));
    expect(served.filter((f) => names(readFileSync(join(ROOT, f), 'utf8')))).toEqual([]);
    expect(['{ "path": "/api/archetype_sentence" }', "import('./api/_utils/archetype-sentence/x.js')", 'archetypeSentence'].map(names)).toEqual([true, true, true]);
  });
  it('in this folder, only the door, this guard and the fixture name the read\'s folder; only the door and this guard name the plan page\'s', () => {
    expect(lib.filter((f) => /archetype-?_?read(?![a-z])/i.test(f.text)).map((f) => f.path.slice(LIB.length)).sort()).toEqual(['__fixtures__/rows.js', 'archetypeSentenceImportGuard.test.js', 'source.js']);
    expect(lib.filter((f) => /plan-?_?picture/i.test(f.text)).map((f) => f.path.slice(LIB.length)).sort()).toEqual(['archetypeSentenceImportGuard.test.js', 'source.js']);
    // the fixture is the one test file that loads the read's own fixtures; this guard is the one that loads the plan page's steps
    expect(lib.filter((f) => importsOf(f).some((p) => p.startsWith(READ))).map((f) => f.path.slice(LIB.length)).sort()).toEqual(['__fixtures__/rows.js', 'source.js']);
    expect(lib.filter((f) => importsOf(f).some((p) => p.startsWith(PICTURE))).map((f) => f.path.slice(LIB.length)).sort()).toEqual(['archetypeSentenceImportGuard.test.js', 'source.js']);
  });
});

describe('5. the readings taken by name are the plan page\'s own', () => {
  it('every reading the page\'s steps take for a family is in the packet under the same name, from the same place on the row', () => {
    expect(Object.keys(STEP_READINGS).sort()).toEqual(expect.arrayContaining(['dv1', 'tf1']));
    for (const family of ['tf1', 'dv1']) {
      for (const [key, from] of Object.entries(STEP_READINGS[family])) {
        expect(from.kind, `${family} ${key}`).toBe('reading');
        expect(READINGS[family][key], `${family} ${key}`).toMatchObject({ from: from.name, format: 'price' });
      }
    }
  });
  it('by hand: the page\'s readings, and the four the packet adds to them', () => {
    expect(Object.fromEntries(Object.entries(READINGS.tf1).map(([key, spec]) => [key, spec.from]))).toEqual({
      close: 'tf1/close', sma20: 'tf1/sma20', sma50: 'tf1/sma50', sma50_5ago: 'tf1/sma50_5ago', high20: 'tf1/high20_prior', low3: 'tf1/low3_min',
      extension_limit: 'tf1/extension_guard', volume_multiple: 'multiple', volume_floor: 'floor',
    });
    expect(Object.fromEntries(Object.entries(READINGS.dv1).map(([key, spec]) => [key, spec.from]))).toEqual({
      close: 'dv1/close', close_prev: 'dv1/close_prior', sma50: 'dv1/sma50', sma50_prev: 'dv1/sma50_prior', high20: 'dv1/high20_prior',
      stock_move_20: 'dv1/move20', sector_move_20: 'dv1/fund_move20',
    });
    expect(Object.keys(READINGS.tf1).filter((key) => !Object.hasOwn(STEP_READINGS.tf1, key))).toEqual(['volume_multiple', 'volume_floor']);
    expect(Object.keys(READINGS.dv1).filter((key) => !Object.hasOwn(STEP_READINGS.dv1, key))).toEqual(['stock_move_20', 'sector_move_20']);
  });
  it('the Diversifier\'s two moves are the ones the page\'s own step reads, under the page\'s own names', () => {
    const steps = stripComments(readFileSync(join(ROOT, `${PICTURE}steps.js`), 'utf8'), `${PICTURE}steps.js`);
    expect(steps).toContain("stock_move_20: move('dv1/move20')");
    expect(steps).toContain("sector_move_20: move('dv1/fund_move20')");
  });
  it('the close is set against readings the packet holds, each a price', () => {
    for (const family of ['tf1', 'dv1']) for (const key of CLOSE_AGAINST[family]) expect(READINGS[family][key]?.format, `${family} ${key}`).toBe('price');
    expect(CLOSE_AGAINST).toEqual({ tf1: ['sma20', 'sma50', 'high20', 'extension_limit'], dv1: ['sma50', 'high20'] });
  });
});
