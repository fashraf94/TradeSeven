// api/_utils/companyReports/companyReportsImportGuard.test.js
//
// Monitoring in tabs, the server half, Part A: THE FOLDER'S BOUNDARY, read from the source by the house parser.
//   who runs it   the nightly wake job alone loads the run, and nobody outside the folder the store's one write
//   who reads it  the readers named below, through reader.js
//   no way back   the research route, which every player's request goes through, reaches neither the run, the write nor the
//                 vendor's calendar through this folder
//   one writer    store.js, with one plain `set` of one stock's document; and no file outside the folder names the collection
//
// It walks api/, src/ and scripts/ but not scripts/experiments/, where practice runs live.

import { describe, it, expect, vi } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, memberNamesOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

// It reads the tree and parses what the route reaches: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const LIB = 'api/_utils/companyReports/';
const JOB = 'api/cron/plan-wake.js';
const ROUTE = 'api/forge/shared-research.js';

/** Who may load each file of the folder from outside it. */
const IMPORTERS = Object.freeze({
  'model.js': [],
  'reader.js': ['api/_utils/planPicture/reader.js', 'api/_utils/planUpdates/source.js'],
  'run.js': [JOB],
  'store.js': [],
});

/** Every code file under `top`, and never a folder named in `skip` (its name is not even listed). */
function filesUnder(top, skip = []) {
  const out = [];
  const walk = (dir) => {
    for (const d of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const path = `${dir}/${d.name}`;
      if (d.isDirectory()) { if (d.name !== 'node_modules' && !skip.includes(path)) walk(path); } else if (/\.(?:js|jsx|mjs|cjs|ts|tsx)$/.test(d.name)) out.push(path);
    }
  };
  walk(top);
  return out;
}
const FILES = [...filesUnder('api'), ...filesUnder('src'), ...filesUnder('scripts', ['scripts/experiments'])].map((path) => ({ path, text: readFileSync(join(ROOT, path), 'utf8') }));
const isTest = (p) => /\.test\.\w+$/.test(p) || p.includes('/__fixtures__/') || p.includes('/__testsupport__/');
const code = (f) => stripComments(f.text, f.path);
const importsOf = ({ path, text }) => importSpecifiersOf(text, path).map((s) => (s.startsWith('.') ? posix.normalize(posix.join(posix.dirname(path), s.replace(/[?#].*$/s, ''))) : s));
const product = FILES.filter((f) => f.path.startsWith(LIB) && !isTest(f.path));
const own = (name) => product.find((f) => f.path === `${LIB}${name}`);

/** Does this specifier name the file, whatever its case and with or without its extension? */
const names = (spec, name) => [`${LIB}${name}`, `${LIB}${name.replace(/\.js$/, '')}`].some((p) => p.toLowerCase() === spec.toLowerCase());
const importersIn = (files, name) => files.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('companyreports') && importsOf(f).some((s) => names(s, name))).map((f) => f.path).sort();

const onDisk = (p) => readFileSync(join(ROOT, p), 'utf8');
const isCode = (p) => /^(?:api|src)\/.*\.(?:js|jsx|mjs|cjs)$/.test(p) && existsSync(join(ROOT, p));
const fileOf = (p) => (existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile() ? p : ['.js', '.jsx', '.mjs', '/index.js'].map((e) => `${p}${e}`).find((c) => existsSync(join(ROOT, c))) ?? p);
/** Everything reached from `start`: repository files by path, whatever else by its specifier. */
function reachedFrom(start, read = onDisk) {
  const seen = new Set();
  const walk = (path) => {
    if (seen.has(path)) return;
    seen.add(path);
    if (!isCode(path)) return;
    for (const next of importsOf({ path, text: read(path) })) walk(/^(?:api|src)\//.test(next) ? fileOf(next) : next);
  };
  walk(start);
  return seen;
}

describe('the folder as the guard reads it', () => {
  it('holds these files, each importing exactly these, and none by a path no static reading can follow', () => {
    expect(FILES.length).toBeGreaterThan(1500);
    expect(product.flatMap((f) => opaqueImportsOf(f.text, f.path))).toEqual([]);
    expect(Object.fromEntries(product.map((f) => [f.path.slice(LIB.length), importsOf(f).map((p) => (p.startsWith(LIB) ? p.slice(LIB.length) : p)).sort()]))).toEqual({
      'model.js': [],
      'reader.js': ['model.js'],
      // the wakes' batches, calendar and followed plans, and the vendor's report calendar as the form and the wakes read it
      'run.js': ['api/_utils/planWakes/earnings.js', 'api/_utils/planWakes/model.js', 'api/_utils/planWakes/store.js', 'api/_utils/sharedResearch/formMarket.js', 'model.js', 'reader.js', 'store.js'],
      'store.js': ['model.js'],
    });
  });
  it('the readers name no vendor, no key and no clock: only the run asks outside, through the fetch it is handed', () => {
    const outside = /\bfetch\w*\s*\(|https?:|apiKey|process\b|readEarningsDates/i;
    expect(product.filter((f) => outside.test(code(f))).map((f) => f.path)).toEqual([`${LIB}run.js`]);
    expect(product.filter((f) => /\bprocess\b|globalThis|Date\.now|console\./.test(code(f))).map((f) => f.path)).toEqual([]);
  });
});

describe('who loads it', () => {
  it.each(Object.entries(IMPORTERS))('%s: these files and no other, tests included', (name, expected) => {
    expect(importersIn(FILES, name)).toEqual([...expected].sort());
  });
  it('nothing loads the folder itself, or a file of it that is not named above', () => {
    const loads = FILES.filter((f) => !f.path.startsWith(LIB) && f.text.toLowerCase().includes('companyreports')).flatMap((f) => importsOf(f).filter((s) => s.toLowerCase().startsWith(LIB.toLowerCase().slice(0, -1))).map((s) => `${f.path}: ${s}`));
    expect(loads.filter((l) => !Object.keys(IMPORTERS).some((n) => names(l.split(': ')[1], n)))).toEqual([]);
  });
  it.each([
    ['a route', 'api/forge/zz.js', "import { writeReportDates } from '../_utils/companyReports/store.js';", 'store.js'],
    ['a screen', 'src/components/Plans/Zz.jsx', "import { REPORT_DATES_COLLECTION } from '../../../api/_utils/companyReports/model.js';", 'model.js'],
    ['a load when it runs', 'api/cron/zz.js', "const m = await import('../_utils/companyReports/run.js');", 'run.js'],
    ['a path with no extension, in another case', 'api/agent/z.js', "import { readReportDates } from '../_utils/CompanyReports/reader';", 'reader.js'],
    ['a script', 'scripts/zz.mjs', "import { runReportDates } from '../api/_utils/companyReports/run.js';", 'run.js'],
  ])('planted: %s is found', (_what, path, text, name) => {
    expect(importersIn([{ path, text }], name)).toEqual([path]);
  });
});

describe('a player\'s request never reaches the run or the write', () => {
  const NEVER = [`${LIB}run.js`, `${LIB}store.js`];
  it('from the research route: neither', () => {
    const reached = reachedFrom(ROUTE);
    expect(reached.size).toBeGreaterThan(100);
    expect(NEVER.filter((p) => reached.has(p))).toEqual([]);
  });
  it('planted: the route\'s own import of either, however deep, is found', () => {
    const planted = (file, line) => reachedFrom(ROUTE, (p) => (p === file ? `${onDisk(p)}\n${line}\n` : onDisk(p)));
    expect(planted('api/_utils/planUpdates/source.js', "export { runReportDates } from '../companyReports/run.js';").has(`${LIB}run.js`)).toBe(true);
    expect(planted('api/_utils/planUpdates/reader.js', "import { writeReportDates } from '../companyReports/store.js';").has(`${LIB}store.js`)).toBe(true);
  });
});

describe('one writer', () => {
  const WRITES = new Set(['create', 'set', 'update', 'delete', 'add', 'runTransaction', 'batch', 'commit', 'recursiveDelete', 'bulkWriter']);
  const writesIn = (f) => memberNamesOf(f.text, f.path).filter((m) => WRITES.has(m.name)).map((m) => m.name).sort();
  it('the store sets one document; the reader sets only the Map it answers with; the run and the model write nothing', () => {
    expect(Object.fromEntries(product.map((f) => [f.path.slice(LIB.length), writesIn(f)]))).toEqual({
      'model.js': [],
      'reader.js': ['set'], // the Map it answers with
      'run.js': [],
      'store.js': ['set'],
    });
    expect(code(own('store.js')).match(/\bref\.set\(record\)/g)).toHaveLength(1);
    expect(code(own('reader.js'))).toContain('stored.set(');
    // the run takes the write from the store and calls it at one place
    expect(code(own('run.js')).match(/\bwriteReportDates\(/g)).toHaveLength(1);
  });
  it('planted: a write in the reader or the run is found', () => {
    expect(writesIn({ path: 'planted.js', text: "async function f(db) { await db.collection('companyReportDates').doc('A').update({}); }" })).toEqual(['update']);
    const run = own('run.js');
    expect(writesIn({ ...run, text: `${run.text}\nexport const f = (db) => db.collection('companyReportDates').add({ n: 1 });\n` })).toEqual(['add']);
  });
  // a write needs the collection's name: whoever has neither the name nor the folder's own files cannot make one
  const namersIn = (files) => files.filter((f) => !f.path.startsWith(LIB) && !isTest(f.path) && f.text.includes('companyReportDates') && code(f).includes('companyReportDates')).map((f) => f.path);
  it('no file of the app, its jobs or its scripts names the collection outside the folder', () => {
    expect(code(own('model.js'))).toContain("'companyReportDates'");
    expect(namersIn(FILES)).toEqual([]);
  });
  it('planted: another job\'s own write is found by the name, and a comment that says it is not', () => {
    const job = FILES.find((f) => f.path === 'api/cron/plan-check.js');
    const planted = (line) => namersIn([{ ...job, text: `${job.text}\n${line}\n` }]);
    expect(planted("export const zz = (db) => db.collection('companyReportDates').doc('PWR').set({ reports: [] });")).toEqual([job.path]);
    expect(planted('// the wake job keeps companyReportDates')).toEqual([]);
  });
});
