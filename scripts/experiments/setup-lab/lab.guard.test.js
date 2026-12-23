// scripts/experiments/setup-lab/lab.guard.test.js
//
// The offline setup lab, ITS FENCE, held by reading the files themselves (the prompt's rules 1, 2 and 5, and "nothing in
// api/ or src/ imports the lab"). Each rule has a planted row: a made-up file that breaks it, which the same detector catches.
//
//   no outcomes         no lab file reaches the scan's ending.js, stageB.js or priceSources.js, directly or through any file it
//                       imports; and the measurement's own door, which re-exports them, is never imported
//   one door            every import that leaves the lab's folder is in source.mjs, but for Astra's count in parity.mjs
//   offline             only node's file, path, url and line readers are imported: no network, no store, no model, no environment
//   same answer         no clock and no random number in the lab's code
//   raw prices          the lab's code never names the adjusted close
//   who writes          only the two terminal commands and the record of variants tried write a file
//   who imports it      nothing under api/ or src/ names the lab

import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../..');
const LAB = 'scripts/experiments/setup-lab/';
const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
const CODE_RE = /\.(?:mjs|js|jsx|cjs|ts|tsx)$/;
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

/** Every module a text names: an import or export statement's `from '…'`, a bare `import '…'`, `import('…')` and `require('…')`. */
export function importsOf(text) {
  const out = [];
  const re = /(?:^|[\n;])\s*(?:import|export)\b[^;'"`]*?\bfrom\s*['"]([^'"\n]+)['"]|\bimport\s*['"]([^'"\n]+)['"]|\bimport\s*\(\s*['"`]([^'"`\n]+)['"`]\s*\)|\brequire\s*\(\s*['"`]([^'"`\n]+)['"`]\s*\)/g;
  for (let m = re.exec(text); m; m = re.exec(text)) out.push(m[1] ?? m[2] ?? m[3] ?? m[4]);
  return out;
}

/** The file a relative import names, or null (a package, or a file that is not there). */
function resolved(from, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(path.join(ROOT, from)), spec);
  for (const tail of ['', '.js', '.mjs', '.jsx', '/index.js']) {
    const file = base + tail;
    if (existsSync(file) && statSync(file).isFile()) return rel(file);
  }
  return null;
}

/** Every file reached from `start` by imports, with the path that reached it. `texts`: planted files by path. */
function reachedFrom(start, texts = new Map()) {
  const via = new Map([[start, null]]);
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.shift();
    const text = texts.get(file) ?? readFileSync(path.join(ROOT, file), 'utf8');
    for (const spec of importsOf(text)) {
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

const OUTCOME_FILES = Object.freeze(['api/_utils/setupScan/ending.js', 'api/_utils/setupScan/stageB.js', 'api/_utils/setupScan/priceSources.js']);
const MEASUREMENT_DOOR = 'scripts/experiments/setup-scan-2026/source.mjs';

describe('the lab holds no outcome (rule 1)', () => {
  const outcomesReachedBy = (file, texts) => {
    const via = reachedFrom(file, texts);
    return [...OUTCOME_FILES, MEASUREMENT_DOOR].filter((f) => via.has(f));
  };
  it('the three files exist, so the rule names something', () => {
    for (const f of [...OUTCOME_FILES, MEASUREMENT_DOOR]) expect(existsSync(path.join(ROOT, f)), f).toBe(true);
  });
  it('no lab file reaches ending.js, stageB.js, priceSources.js or the measurement\'s door, through any file it imports', () => {
    expect(LAB_FILES.length).toBeGreaterThan(8);
    expect(LAB_FILES.map((f) => [f.path, outcomesReachedBy(f.path)]).filter(([, hit]) => hit.length > 0)).toEqual([]);
  }, WALK);
  it('planted: a lab file that imports stageB.js, and one that reaches it through the measurement\'s door', () => {
    const direct = `${LAB}zzPlanted.mjs`;
    expect(outcomesReachedBy(direct, new Map([[direct, "import { stageB } from '../../../api/_utils/setupScan/stageB.js';\n"]]))).toContain(OUTCOME_FILES[1]);
    expect(outcomesReachedBy(direct, new Map([[direct, "export { evidenceFor } from '../setup-scan-2026/source.mjs';\n"]]))).toEqual(expect.arrayContaining([...OUTCOME_FILES, MEASUREMENT_DOOR]));
    expect(outcomesReachedBy(direct, new Map([[direct, "const m = await import('../../../api/_utils/setupScan/ending.js');\n"]]))).toContain(OUTCOME_FILES[0]);
  });
});

describe('one door, and offline', () => {
  const ASTRA = Object.freeze(['../card-coverage-count/cards.mjs', '../card-coverage-count/windows.mjs']);
  const leavesLab = (f, spec) => spec.startsWith('.') && !(resolved(f.path, spec) ?? `${LAB}?`).startsWith(LAB);
  const strayOf = (f) => importsOf(f.text).filter((spec) => leavesLab(f, spec) && f.path !== `${LAB}source.mjs` && !(f.path === `${LAB}parity.mjs` && ASTRA.includes(spec)));
  const NODE = Object.freeze(['node:fs', 'node:path', 'node:url', 'node:readline']);
  const TEST_ONLY = Object.freeze(['vitest', 'node:os']);
  const packagesOf = (f) => importsOf(f.text).filter((spec) => !spec.startsWith('.') && !NODE.includes(spec) && !((isTest(f) || isFixture(f)) && TEST_ONLY.includes(spec)));

  it('every import that leaves the folder is in source.mjs; parity.mjs alone also reads Astra\'s count', () => {
    expect(LAB_FILES.map((f) => [f.path, strayOf(f)]).filter(([, s]) => s.length > 0)).toEqual([]);
    const parity = LAB_FILES.find((f) => f.path === `${LAB}parity.mjs`);
    expect(importsOf(parity.text).filter((s) => leavesLab(parity, s)).sort()).toEqual([...ASTRA].sort());
  });
  it('every relative import names a file that is there', () => {
    expect(LAB_FILES.flatMap((f) => importsOf(f.text).filter((s) => s.startsWith('.') && resolved(f.path, s) === null).map((s) => `${f.path}: ${s}`))).toEqual([]);
  });
  it('only node\'s file, path, url and line readers are imported: no network, no store, no model', () => {
    expect(LAB_FILES.map((f) => [f.path, packagesOf(f)]).filter(([, s]) => s.length > 0)).toEqual([]);
  });
  it('the lab\'s code reads no environment and calls no network', () => {
    const NET = /\bfetch\s*\(|\bprocess\s*\.\s*env\b|\bXMLHttpRequest\b|\bWebSocket\b|https?:\/\//;
    expect(CODE.filter((f) => NET.test(f.text)).map((f) => f.path)).toEqual([]);
    expect(NET.test('const r = await fetch(url);')).toBe(true);
    expect(NET.test('const k = process.env.KEY;')).toBe(true);
  });
  it('planted: a second door, and a package', () => {
    expect(strayOf({ path: `${LAB}zz.mjs`, text: "import { calculateSMA } from '../../../api/_utils/technicalCalculations.js';\n" })).toHaveLength(1);
    expect(strayOf({ path: `${LAB}cards.mjs`, text: "import { evaluateCards } from '../card-coverage-count/cards.mjs';\n" })).toHaveLength(1);
    expect(packagesOf({ path: `${LAB}zz.mjs`, text: "import admin from 'firebase-admin';\nimport https from 'node:https';\n" })).toEqual(['firebase-admin', 'node:https']);
  });
});

describe('same input, same answer; raw prices; who writes', () => {
  const CLOCK = /\bDate\s*\.\s*now\b|\bnew\s+Date\b|\bDate\s*\(|\bMath\s*\.\s*random\b|\bperformance\s*\.|\bhrtime\b|\brandomUUID\b|\bgetRandomValues\b/;
  const WRITES = /\b(?:writeFileSync|writeFile|appendFileSync|appendFile|writeSync|createWriteStream|renameSync|rmSync|unlinkSync|copyFileSync|mkdirSync|openSync)\b/;
  const WRITERS = Object.freeze([`${LAB}parity.mjs`, `${LAB}run.mjs`, `${LAB}tried.mjs`]);

  it('no clock and no random number in the lab\'s code (rule 2)', () => {
    expect(CODE.filter((f) => CLOCK.test(f.text)).map((f) => f.path)).toEqual([]);
    for (const planted of ['const at = Date.now();', 'const d = new Date();', 'x.sort(() => Math.random() - 0.5)', 'const t = performance.now()']) expect(CLOCK.test(planted), planted).toBe(true);
  });
  it('the lab\'s code never names the adjusted close (rule 5)', () => {
    const ADJUSTED = /adjusted/i;
    expect(CODE.filter((f) => ADJUSTED.test(f.text.split('\n').filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*')).join('\n'))).map((f) => f.path)).toEqual([]);
    expect(ADJUSTED.test('const c = bar.adjustedClose;')).toBe(true);
  });
  it('only the terminal commands and the record of variants tried write a file', () => {
    expect(CODE.filter((f) => WRITES.test(f.text)).map((f) => f.path).filter((p) => !WRITERS.includes(p))).toEqual([]);
    expect(WRITES.test("writeFileSync('api/_utils/setupEvaluator/thresholds.js', text)")).toBe(true);
  });
});

describe('who imports the lab', () => {
  const NAMES_LAB = /setup-lab(?![A-Za-z])/;
  const product = [...filesUnder(path.join(ROOT, 'api')), ...filesUnder(path.join(ROOT, 'src'))].filter((f) => CODE_RE.test(f) || /\.json$/.test(f));
  it('nothing under api/ or src/ names the lab', () => {
    expect(product.length).toBeGreaterThan(1000);
    expect(product.filter((f) => NAMES_LAB.test(readFileSync(f, 'utf8'))).map(rel).filter((p) => !GUARDS_THAT_LIST_THE_DOOR.includes(p))).toEqual([]);
    expect(NAMES_LAB.test("import { runCards } from '../../scripts/experiments/setup-lab/runner.mjs';")).toBe(true);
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
