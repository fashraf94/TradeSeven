// scripts/experiments/setup-lab/lab.guard.test.js
//
// The offline setup lab, ITS FENCE, held by reading the files themselves (the prompt's rules 1, 2 and 5, and "nothing in
// api/ or src/ imports the lab"). Each rule has planted rows: made-up files that break it, which the same detector catches.
//
//   no outcomes         no lab file reaches the scan's ending.js, stageB.js or priceSources.js, directly or through any file it
//                       imports; and the measurement's own door, which re-exports them, is never imported
//   one door            every import that leaves the lab's folder is in source.mjs, but for Astra's count in parity.mjs
//   offline             only node's file, path, url and line readers are imported: no network, no store, no model, no environment
//   same answer         no clock and no random number in the lab's code
//   raw prices          the lab's code never names the adjusted close
//   who writes          only the two terminal commands and the memory of variants tried may take a writing function of the
//                       file system, and those take two; every other file takes readers only
//   who imports it      nothing under api/ or src/, and nothing else under scripts/, names the lab
//
// HOW IT READS. Imports are read by the repository's own parser (api/_utils/filmRoom/__fixtures__/jsSource.js, the one the
// scan's and the nightly prices' guards use): a comment inside an import, a dynamic import and a `require` are all seen, and
// a load no reading can follow (an import of a computed value) is itself a failure. The other rules read the code with its
// comments taken out. WHAT IT DOES NOT CLAIM: it reads names as they are written. Code written to hide from it (a name put
// together at run time, `eval`) is outside any reading of the source; `eval` and `Function` are refused by name, and the rest
// is for the reviewer who reads the code.

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, resolveImport, stripComments } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const LAB = 'scripts/experiments/setup-lab/';
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const CODE_RE = /\.(?:mjs|js|jsx|cjs|ts|tsx|mts|cts)$/;
/** A row that reads thousands of files: on a cold disk that is seconds. */
const WALK = 120_000;

function filesUnder(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) filesUnder(file, out);
    else out.push(file);
  }
  return out;
}
const read = (file) => ({ path: rel(file), text: readFileSync(file, 'utf8') });

/** Every module a text names: static imports and re-exports, `import('…')` and `require('…')`, whatever comments sit in them. */
export const importsOf = (text, where = 'a planted file') => importSpecifiersOf(text, where);
/** The code of a text: its comments taken out, strings and all else as written. */
const codeOf = (f) => stripComments(f.text, f.path);

/** The file a local import names, or null (a package, a builtin, an asset). A local import that names no file throws. */
function resolved(from, spec) {
  const file = resolveImport(path.join(ROOT, from), spec, ROOT);
  return file === null ? null : rel(file);
}

const texts = new Map();
const textOf = (file) => {
  if (!texts.has(file)) texts.set(file, readFileSync(path.join(ROOT, file), 'utf8'));
  return texts.get(file);
};

/** Every file reached from `start` by imports, with the path that reached it. `made`: made-up files by path. */
function reachedFrom(start, made = new Map()) {
  const via = new Map([[start, null]]);
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.shift();
    const text = made.get(file) ?? textOf(file);
    for (const spec of importsOf(text, file)) {
      const to = resolved(file, spec);
      if (to && !via.has(to)) { via.set(to, file); queue.push(to); }
    }
  }
  return via;
}

// this file holds the planted rows, so it is not read as one of the lab's own
const LAB_FILES = filesUnder(HERE).filter((f) => CODE_RE.test(f) && path.resolve(f) !== fileURLToPath(import.meta.url)).map(read);
const isTest = (f) => /\.test\.js$/.test(f.path);
const isFixture = (f) => f.path.includes('/__fixtures__/');
const CODE = LAB_FILES.filter((f) => !isTest(f) && !isFixture(f));
const planted = (text, name = 'zzPlanted.mjs') => ({ path: `${LAB}${name}`, text });

const OUTCOME_FILES = Object.freeze(['api/_utils/setupScan/ending.js', 'api/_utils/setupScan/stageB.js', 'api/_utils/setupScan/priceSources.js']);
const MEASUREMENT_DOOR = 'scripts/experiments/setup-scan-2026/source.mjs';

describe('the lab holds no outcome (rule 1)', () => {
  const outcomesReachedBy = (file, made) => {
    const via = reachedFrom(file, made);
    return [...OUTCOME_FILES, MEASUREMENT_DOOR].filter((f) => via.has(f));
  };
  const reachedByPlanted = (text) => outcomesReachedBy(`${LAB}zzPlanted.mjs`, new Map([[`${LAB}zzPlanted.mjs`, text]]));
  it('the three files exist, so the rule names something', () => {
    for (const f of [...OUTCOME_FILES, MEASUREMENT_DOOR]) expect(existsSync(path.join(ROOT, f)), f).toBe(true);
  });
  it('no lab file reaches ending.js, stageB.js, priceSources.js or the measurement\'s door, through any file it imports', () => {
    expect(LAB_FILES.length).toBeGreaterThan(8);
    expect(LAB_FILES.map((f) => [f.path, outcomesReachedBy(f.path)]).filter(([, hit]) => hit.length > 0)).toEqual([]);
  }, WALK);
  it('no lab file loads a module by a value no reading can follow', () => {
    expect(LAB_FILES.flatMap((f) => opaqueImportsOf(f.text, f.path).map((o) => `${f.path}: ${o}`))).toEqual([]);
    expect(opaqueImportsOf("const name = '../../../api/_utils/setupScan/' + 'ending.js';\nconst m = await import(name);\n", 'planted')).toEqual(['import() of a computed value']);
    expect(opaqueImportsOf("import { createRequire } from 'node:module';\nconst m = createRequire(import.meta.url)('./x.cjs');\n", 'planted').length).toBeGreaterThan(0);
  });
  it('planted: a lab file that imports stageB.js, and one that reaches it through the measurement\'s door', () => {
    expect(reachedByPlanted("import { stageB } from '../../../api/_utils/setupScan/stageB.js';\n")).toContain(OUTCOME_FILES[1]);
    expect(reachedByPlanted("export { evidenceFor } from '../setup-scan-2026/source.mjs';\n")).toEqual(expect.arrayContaining([...OUTCOME_FILES, MEASUREMENT_DOOR]));
    expect(reachedByPlanted("const m = await import('../../../api/_utils/setupScan/ending.js');\n")).toContain(OUTCOME_FILES[0]);
  }, WALK);
  it('planted: the same imports written to slip past a reader of lines', () => {
    // a comment with an apostrophe and a semicolon inside the braces
    expect(reachedByPlanted("import {\n  stageB, // the measurement's stage; kept\n} from '../../../api/_utils/setupScan/stageB.js';\n")).toContain(OUTCOME_FILES[1]);
    // a block comment before the statement, and one inside a dynamic import
    expect(reachedByPlanted("/* c */ import { endingOf } from '../../../api/_utils/setupScan/ending.js';\n")).toContain(OUTCOME_FILES[0]);
    expect(reachedByPlanted("const m = await import(/* later */ '../../../api/_utils/setupScan/priceSources.js');\n")).toContain(OUTCOME_FILES[2]);
    // a template with nothing in it, and a require
    expect(reachedByPlanted('const m = await import(`../../../api/_utils/setupScan/ending.js`);\n')).toContain(OUTCOME_FILES[0]);
    expect(reachedByPlanted("const m = require('../../../api/_utils/setupScan/stageB.js');\n")).toContain(OUTCOME_FILES[1]);
    // an import that is only a comment is no import
    expect(reachedByPlanted("// import { stageB } from '../../../api/_utils/setupScan/stageB.js';\nexport const x = 1;\n")).toEqual([]);
  }, WALK);
});

describe('one door, and offline', () => {
  const ASTRA = Object.freeze(['../card-coverage-count/cards.mjs', '../card-coverage-count/windows.mjs']);
  const leavesLab = (f, spec) => spec.startsWith('.') && !(resolved(f.path, spec) ?? `${LAB}?`).startsWith(LAB);
  const strayOf = (f) => importsOf(f.text, f.path).filter((spec) => leavesLab(f, spec) && f.path !== `${LAB}source.mjs` && !(f.path === `${LAB}parity.mjs` && ASTRA.includes(spec)));
  const NODE = Object.freeze(['node:fs', 'node:path', 'node:url', 'node:readline']);
  const TEST_ONLY = Object.freeze(['vitest', 'node:os']);
  const packagesOf = (f) => importsOf(f.text, f.path).filter((spec) => !spec.startsWith('.') && !NODE.includes(spec) && !((isTest(f) || isFixture(f)) && TEST_ONLY.includes(spec)));

  it('every import that leaves the folder is in source.mjs; parity.mjs alone also reads Astra\'s count', () => {
    expect(LAB_FILES.map((f) => [f.path, strayOf(f)]).filter(([, s]) => s.length > 0)).toEqual([]);
    const parity = LAB_FILES.find((f) => f.path === `${LAB}parity.mjs`);
    expect(importsOf(parity.text, parity.path).filter((s) => leavesLab(parity, s)).sort()).toEqual([...ASTRA].sort());
  });
  it('every local import names a file that is there', () => {
    // a local import that names no file throws in the resolver: none does
    expect(LAB_FILES.flatMap((f) => importsOf(f.text, f.path).filter((s) => s.startsWith('.')).map((s) => resolved(f.path, s))).filter((to) => to === null)).toEqual([]);
    expect(() => resolved(`${LAB}zz.mjs`, './no-such-file.mjs')).toThrow(/names no module/);
  });
  it('only node\'s file, path, url and line readers are imported: no network, no store, no model', () => {
    expect(LAB_FILES.map((f) => [f.path, packagesOf(f)]).filter(([, s]) => s.length > 0)).toEqual([]);
  });
  // every use of `process` is the command line or the exit code; `eval` and `Function` are refused by name
  const NET = /\bfetch\b|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|https?:\/\/|\bglobalThis\b|\beval\b|\bFunction\b|\bprocess\b(?!\s*\.\s*(?:argv|exitCode)\b)/;
  it('the lab\'s code reads no environment and calls no network', () => {
    expect(CODE.filter((f) => NET.test(codeOf(f))).map((f) => f.path)).toEqual([]);
    for (const made of [
      'const r = await fetch(url);', 'const k = process.env.KEY;', "const k = process['env'].KEY;", 'const { env } = process;', 'const f = globalThis.fetch;', 'const p = process;',
      "const u = 'https://example.com/prices';", "eval('1 + 1');", "const f = new Function('return 1');",
    ]) expect(NET.test(made), made).toBe(true);
    for (const fine of ['main(process.argv.slice(2));', 'process.exitCode = 1;', 'if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run();']) expect(NET.test(fine), fine).toBe(false);
  });
  it('planted: a second door, and a package', () => {
    expect(strayOf(planted("import { calculateSMA } from '../../../api/_utils/technicalCalculations.js';\n", 'zz.mjs'))).toHaveLength(1);
    expect(strayOf(planted("import { evaluateCards } from '../card-coverage-count/cards.mjs';\n", 'cards.mjs'))).toHaveLength(1);
    expect(strayOf(planted("import {\n  calculateSMA, // the app's own; average\n} from '../../../api/_utils/technicalCalculations.js';\n", 'zz.mjs'))).toHaveLength(1);
    expect(packagesOf(planted("import admin from 'firebase-admin';\nimport https from 'node:https';\nimport { readFile } from 'node:fs/promises';\nconst cp = require('node:child_process');\n", 'zz.mjs'))).toEqual(['firebase-admin', 'node:https', 'node:fs/promises', 'node:child_process']);
  });
});

describe('same input, same answer; raw prices; who writes', () => {
  // any mention of Date at all, of the machine's calendar (Intl), of a random source, of a timer, or of a file's times
  const CLOCK = /\bDate\b|\bIntl\b|\bTemporal\b|\bMath\s*\.\s*random\b|\bperformance\b|\bhrtime\b|\buptime\b|\brandomUUID\b|\bgetRandomValues\b|\b(?:mtime|ctime|atime|birthtime)(?:Ms|Ns)?\b|\bsetTimeout\b|\bsetInterval\b|\bsetImmediate\b/;
  /** What a lab file may take of the file system: readers; and, for the three files that write, these two more. */
  const READERS = Object.freeze(['createReadStream', 'existsSync', 'readFileSync', 'readdirSync', 'statSync']);
  const WRITING = Object.freeze(['mkdirSync', 'writeFileSync']);
  const WRITERS = Object.freeze([`${LAB}parity.mjs`, `${LAB}run.mjs`, `${LAB}tried.mjs`]);
  /** A statement that takes names from node:fs: an import, or a re-export, which hands a name on without the word import. */
  const FS_TAKEN = /\b(?:import|export)\s+([^;]*?)\s+from\s*['"](?:node:)?fs['"]/g;
  /** The names a file takes from node:fs, or a line saying it took the whole module (which names nothing, so it is refused). */
  const fsNamesOf = (f) => {
    const out = [];
    for (const [, clause] of codeOf(f).matchAll(FS_TAKEN)) {
      const names = /^\{([\s\S]*)\}$/.exec(clause.trim());
      if (!names) out.push(`the whole module (${clause.trim()})`);
      else out.push(...names[1].split(',').map((n) => n.trim().split(/\s+as\s+/)[0]).filter(Boolean));
    }
    return out;
  };
  /** The two writers under another name: `writeFileSync as save` would write where no reader of calls could see it. */
  const renamedWritersOf = (f) => [...codeOf(f).matchAll(FS_TAKEN)].flatMap(([, clause]) => clause.match(/\b(?:mkdirSync|writeFileSync)\s+as\s+\w+/g) ?? []);
  /**
   * Every use of the two writers in a file's code: `name(its first argument)` for a call, the path it writes; and a line
   * for any other use (handed on as a value, it could be called where this reader does not look).
   */
  const writesOf = (f) => {
    const code = codeOf(f);
    const taken = [...code.matchAll(FS_TAKEN)].map((x) => [x.index, x.index + x[0].length]);
    const out = [];
    for (const x of code.matchAll(/\b(mkdirSync|writeFileSync)\b/g)) {
      if (taken.some(([from, to]) => x.index >= from && x.index < to)) continue;
      let i = x.index + x[0].length;
      while (/\s/.test(code[i] ?? '')) i += 1;
      if (code[i] !== '(') { out.push(`${x[1]} used as a value`); continue; }
      let depth = 0;
      let end = i + 1;
      for (; end < code.length; end += 1) {
        const ch = code[end];
        if ('([{'.includes(ch)) depth += 1;
        else if (')]}'.includes(ch)) { if (depth === 0) break; depth -= 1; } else if (ch === ',' && depth === 0) break;
      }
      out.push(`${x[1]}(${code.slice(i + 1, end).trim()})`);
    }
    return out;
  };
  /**
   * EVERY PLACE THE LAB WRITES, by file, as written. A folder the person gave with --out, which each command refuses
   * inside a repository and beside its input before anything is written; and the lab's own two files, through assertOwn.
   * A write that is not on this list is a new place the lab can write: it is read by a person before it is added here.
   */
  const WRITES = Object.freeze({
    [`${LAB}parity.mjs`]: ['mkdirSync(o.out)', 'writeFileSync(path.join(o.out, name))'],
    [`${LAB}run.mjs`]: ['mkdirSync(a.out)', 'writeFileSync(path.join(a.out, name))'],
    [`${LAB}tried.mjs`]: ['writeFileSync(assertOwn(file))', 'writeFileSync(assertOwn(file))', 'mkdirSync(a.out)', 'writeFileSync(path.join(a.out, name))'],
  });
  /** What each file that writes to --out says before it does: outside every repository, and nowhere near the input. */
  const OUT_CHECKS = Object.freeze({
    [`${LAB}parity.mjs`]: [/if \(!outsideRepository\(o\.out\)\) throw new LabError\(/, /if \(near && !outsideInput\(o\.out, near\)\) throw new LabError\(/],
    [`${LAB}run.mjs`]: [/if \(!outsideRepository\(a\.out\)\) throw new LabError\(/, /if \(!outsideInput\(a\.out, a\.input\)\) throw new LabError\(/],
    [`${LAB}tried.mjs`]: [/if \(a\.out !== null && !outsideRepository\(a\.out\)\) throw new LabError\(/, /if \(a\.out !== null && !outsideInput\(a\.out, a\.input\)\) throw new LabError\(/],
  });
  const notAllowed = (f) => fsNamesOf(f).filter((n) => !READERS.includes(n) && !(WRITERS.includes(f.path) && WRITING.includes(n)));
  /** A load that takes a module without naming what it takes of it. */
  const LOADS = /\brequire\s*\(|\bimport\s*\(/;

  it('no clock and no random number in the lab\'s code (rule 2)', () => {
    expect(CODE.filter((f) => CLOCK.test(codeOf(f))).map((f) => f.path)).toEqual([]);
    for (const made of [
      'const at = Date.now();', 'const d = new Date();', 'x.sort(() => Math.random() - 0.5)', 'const t = performance.now()', 'const D = Date; D.now();', "const t = Date['now']();",
      'const up = process.uptime();', 'const when = statSync(file).mtimeMs;', 'setTimeout(run, 10);', 'const id = crypto.randomUUID();',
      // a clock without the word Date: the machine's calendar
      "const today = new Intl.DateTimeFormat('en-CA').format();", 'const now = Temporal.Now.plainDateISO();',
    ]) expect(CLOCK.test(made), made).toBe(true);
    // the caller's date, written out, is no clock
    for (const fine of ['const DATE = /^\\d{4}-\\d{2}-\\d{2}$/;', "if (a.date === null) throw new LabError('--date is missing');", 'const updated = entry.date;']) expect(CLOCK.test(fine), fine).toBe(false);
  });
  it('the lab\'s code never names the adjusted close (rule 5)', () => {
    const ADJUSTED = /adjusted/i;
    expect(CODE.filter((f) => ADJUSTED.test(codeOf(f))).map((f) => f.path)).toEqual([]);
    expect(ADJUSTED.test('const c = bar.adjustedClose;')).toBe(true);
  });
  it('a lab file takes readers of the file system by name; only the terminal commands and the memory of variants tried take the two that write', () => {
    expect(CODE.map((f) => [f.path, notAllowed(f)]).filter(([, names]) => names.length > 0)).toEqual([]);
    // the files that write take exactly the two writers, and nothing that removes, renames or copies
    for (const p of WRITERS) {
      const f = CODE.find((x) => x.path === p);
      if (f) expect(fsNamesOf(f).filter((n) => !READERS.includes(n)).sort(), p).toEqual(WRITING);
    }
    expect(CODE.filter((f) => !WRITERS.includes(f.path) && fsNamesOf(f).some((n) => WRITING.includes(n))).map((f) => f.path)).toEqual([]);
    // and no lab code loads a module without naming what it takes
    expect(CODE.filter((f) => LOADS.test(codeOf(f))).map((f) => f.path)).toEqual([]);
  });
  it('every place the lab writes is on one list: a folder given with --out, checked first, or the lab\'s own two files through assertOwn', () => {
    expect(Object.keys(WRITES)).toEqual(WRITERS);
    for (const p of WRITERS) {
      const f = CODE.find((x) => x.path === p);
      expect(f, p).toBeDefined();
      expect(writesOf(f), p).toEqual(WRITES[p]);
      for (const check of OUT_CHECKS[p]) expect(codeOf(f), `${p} ${check}`).toMatch(check);
    }
    // no lab file takes a writer under another name, and no other lab file uses one at all
    expect(CODE.flatMap((f) => renamedWritersOf(f).map((n) => `${f.path}: ${n}`))).toEqual([]);
    expect(CODE.filter((f) => !WRITERS.includes(f.path)).flatMap((f) => writesOf(f).map((w) => `${f.path}: ${w}`))).toEqual([]);
  });
  it('planted: a write to a rule set, a writer handed on as a value, taken under another name, or handed on by a re-export', () => {
    const own = CODE.find((x) => x.path === `${LAB}run.mjs`);
    // a branch no test reaches still shows: this row reads what the file says, not what a run does
    const ruleSet = planted(`${own.text}\nif (process.argv.includes('--apply')) writeFileSync(path.join(REPOSITORY, 'api/_utils/setupEvaluator/thresholds.js'), 'x');\n`, 'run.mjs');
    expect(writesOf(ruleSet)).toEqual([...WRITES[`${LAB}run.mjs`], "writeFileSync(path.join(REPOSITORY, 'api/_utils/setupEvaluator/thresholds.js'))"]);
    expect(writesOf(planted("import { writeFileSync } from 'node:fs';\nconst save = writeFileSync;\nsave('api/x.js', '');\n"))).toEqual(['writeFileSync used as a value']);
    expect(writesOf(planted("import { mkdirSync } from 'node:fs';\n[HERE].forEach(mkdirSync);\n"))).toEqual(['mkdirSync used as a value']);
    expect(writesOf(planted("import { writeFileSync } from 'node:fs';\nwriteFileSync(\n  path.join(a.out, `${name}.md`), // where\n  text);\n"))).toEqual(['writeFileSync(path.join(a.out, `${name}.md`))']);
    expect(renamedWritersOf(planted("import { readFileSync, writeFileSync as save } from 'node:fs';\nsave('api/x.js', '');\n"))).toEqual(['writeFileSync as save']);
    // a re-export takes a name from node:fs without the word import
    const takes = (line, name = 'zz.mjs') => notAllowed(planted(`${line}\n`, name));
    expect(takes("export { rmSync as gone } from 'node:fs';")).toEqual(['rmSync']);
    expect(takes("export { rmSync as gone } from 'node:fs';", 'run.mjs')).toEqual(['rmSync']);
    expect(takes("export { writeFileSync } from 'fs';")).toEqual(['writeFileSync']);
    expect(takes("export * from 'node:fs';")).toEqual(['the whole module (*)']);
    expect(takes("export * as files from 'node:fs';", 'tried.mjs')).toEqual(['the whole module (* as files)']);
    expect(takes("export { readFileSync } from 'node:fs';")).toEqual([]);
  });
  it('planted: a file that takes a writer, a remover, or the whole module', () => {
    const takes = (line, name = 'zz.mjs') => notAllowed(planted(`${line}\n`, name));
    expect(takes("import { readFileSync, writeFileSync } from 'node:fs';")).toEqual(['writeFileSync']);
    expect(takes("import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';", 'run.mjs')).toEqual([]);
    for (const name of ['truncateSync', 'cpSync', 'rmSync', 'rmdirSync', 'unlinkSync', 'renameSync', 'appendFileSync', 'createWriteStream', 'copyFileSync', 'openSync', 'promises', 'symlinkSync', 'chmodSync', 'mkdtempSync']) {
      expect(takes(`import { ${name} } from 'node:fs';`), name).toEqual([name]);
      // not even a file that may write takes one of these
      expect(takes(`import { ${name} } from 'node:fs';`, 'tried.mjs'), name).toEqual([name]);
    }
    expect(takes("import { writeFileSync as save } from 'node:fs';")).toEqual(['writeFileSync']);
    expect(takes("import fs from 'node:fs';")).toEqual(['the whole module (fs)']);
    expect(takes("import * as fs from 'fs';")).toEqual(['the whole module (* as fs)']);
    expect(takes("import {\n  readFileSync, // the reader; kept\n  rmSync,\n} from 'node:fs';")).toEqual(['rmSync']);
    for (const made of ["const fs = require('node:fs');", "const fs = await import('node:fs');", "const fs = await import(/* x */ 'node:fs');"]) expect(LOADS.test(made), made).toBe(true);
    expect(LOADS.test("import { readFileSync } from 'node:fs';")).toBe(false);
  });
});

describe('who imports the lab', () => {
  const NAMES_LAB = /setup-lab(?![A-Za-z])/;
  const isRead = (f) => CODE_RE.test(f) || /\.json$/.test(f);
  const product = [...filesUnder(path.join(ROOT, 'api')), ...filesUnder(path.join(ROOT, 'src'))].filter(isRead);
  const otherScripts = filesUnder(path.join(ROOT, 'scripts')).filter((f) => isRead(f) && !rel(f).startsWith(LAB));
  it('nothing under api/ or src/ names the lab', () => {
    expect(product.length).toBeGreaterThan(1000);
    expect(product.filter((f) => NAMES_LAB.test(readFileSync(f, 'utf8'))).map(rel).filter((p) => !GUARDS_THAT_LIST_THE_DOOR.includes(p))).toEqual([]);
    expect(NAMES_LAB.test("import { runCards } from '../../scripts/experiments/setup-lab/runner.mjs';")).toBe(true);
    expect(NAMES_LAB.test("const labels = 'setup-labels';")).toBe(false);
  }, WALK);
  it('nothing else under scripts/ names it either, so no product file reaches it through a script', () => {
    expect(otherScripts.length).toBeGreaterThan(100);
    expect(otherScripts.filter((f) => NAMES_LAB.test(readFileSync(f, 'utf8'))).map(rel)).toEqual([]);
  }, WALK);
  it('the guards that list the lab\'s door list that one file and no other of the lab', () => {
    for (const p of GUARDS_THAT_LIST_THE_DOOR) {
      const named = readFileSync(path.join(ROOT, p), 'utf8').match(/scripts\/experiments\/setup-lab\/[A-Za-z0-9_./-]*/g) ?? [];
      expect([...new Set(named)], p).toEqual([`${LAB}source.mjs`]);
    }
  });
});

/** The two import guards that pin who may read the nightly prices and the setup scan: each lists the lab's one door. */
const GUARDS_THAT_LIST_THE_DOOR = Object.freeze(['api/_utils/dailyBars/dailyBarsImportGuard.test.js', 'api/_utils/setupScan/setupScanImportGuard.test.js']);
