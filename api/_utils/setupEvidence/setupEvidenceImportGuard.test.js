// api/_utils/setupEvidence/setupEvidenceImportGuard.test.js
//
// ID-1 Build 1 — WHO CALLS THE STORE. Built as a framework library with no caller; each caller since
// (the ID-1 observer, Slice 2, the chart evidence read route and sweep) arrived here as a deliberate change
// to this one list, each behind its own gate.
//
// One scan over every source file in the code trees and at the repo root, on real
// text with the comments left in, because a mention in a comment is cheap to allow
// by name and a missed caller is not. A file counts when any string in it carries
// the library's folder or either collection as a path segment. That is every way to
// reach the store in writing: an import of any form (static, dynamic, require,
// vi.mock, glob, new URL), a direct `.collection('setupEvidence')` and a doc path.
// Only a name built at run time gets past it. One row per file found, never a
// hard-coded count, and "the guard bites" rows on a temporary tree with a planted
// caller of each form.

import { describe, it, expect, afterAll } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix, resolve } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../../..');
const LIBRARY = 'api/_utils/setupEvidence';
const ROOTS = ['api', 'src', 'scripts', 'test', 'tester', 'tracer', 'discovery', 'research', 'fixtures', '__mocks__'];
const CODE_RE = /\.(js|jsx|mjs|cjs|mts|cts|ts|tsx)$/;
/** The folder or a collection as one path segment: a longer name that only starts the same is not it. */
const NAMES_LIBRARY_RE = /['"`/]setupEvidence(?:Claims)?['"`/]/;

/** The only files outside the library that may name it. */
const ALLOWED_OUTSIDE = new Set([
  'test/rules/setupEvidenceDenials.rules.mjs',
  'test/rules/setupEvidenceStore.rules.mjs',
  // ID-1 Build 2 (shape note V1.7 §8; docs/audits/20261104_BUILD_ACTIVATION_OBSERVER.md): the activation observer,
  // behind ACTIVATION_EVIDENCE_ENABLED and the cockpit allowlist, its census and their tests — each by exact filename.
  'api/_utils/activationEvidence/tenant.js', // the one caller: getOrAcquireSnapshot and readSnapshot
  'api/_utils/activationEvidence/writer.js', // reads setupEvidence/{id} inside the finalisation transaction (never the claims)
  'api/_utils/activationEvidence/discover.js', // the store's pure key and session modules (snapshotIdOf, lastCompletedSessionAt)
  'api/_utils/activationEvidence/__fixtures__/activationSnapshots.js', // test fixture: real snapshot documents through acquire.js
  'api/_utils/activationEvidence/constants.test.js', // pins the restated store constants to acquire.js and store.js
  'api/_utils/activationEvidence/discover.test.js', // the key rows (key.js)
  'api/_utils/activationEvidence/activationEvidenceBoundary.test.js', // pins discover.js's store imports by name
  'scripts/census-activation-evidence.mjs', // the read-only census: key.js, sessionAt.js, field-masked reads of both collections
  'scripts/census-activation-evidence.test.js', // the census's import pin names the store's modules
  'test/rules/activationObserver.rules.mjs', // the observer against the emulator, with the real store underneath
  // Beta task 5.2, session 2: the 2026 measurement's one door, hand-run. It names the collection for one masked, read-only
  // read of stored records, and takes the document id from key.js. Never the store, never the claims. Each by exact filename.
  'scripts/experiments/setup-scan-2026/source.mjs',
  'scripts/experiments/setup-scan-2026/setupScan2026.test.js', // pins the collection the run stop names, by value
  // Measured Trend Evidence Slice 2 (docs/audits/20261107_BUILD_SETUP_MENU_LABELS.md): the setup-label reader and
  // acquisition tenant, behind SETUP_MENU_LABELS_ENABLED and the cockpit allowlist, their fixture and tests — each by
  // exact filename. The census (scripts/census-setup-menu-labels.mjs) names neither the library nor its collections.
  'api/_utils/setupMenuLabels/reads.js', // the tick's reader: readSnapshot, snapshotIdOf, lastCompletedSessionAt (never getOrAcquireSnapshot)
  'api/_utils/setupMenuLabels/tenant.js', // the acquisition tenant: the one Slice 2 caller of getOrAcquireSnapshot
  'api/_utils/setupMenuLabels/__fixtures__/menuSnapshots.js', // test fixture: real snapshot documents through acquire.js
  'api/_utils/setupMenuLabels/constants.test.js', // pins the restated store constants to acquire.js and store.js
  'api/_utils/setupMenuLabels/reads.test.js', // the reader's rows, with an in-memory setupEvidence collection
  'api/_utils/setupMenuLabels/tenant.test.js', // the tenant's rows, the store mocked; its static caller row (A1.1)
  'api/cron/agent-evaluate.setupMenuLabels.test.js', // the tick end to end: an in-memory setupEvidence collection
  'test/rules/setupMenuLabelsTenant.rules.mjs', // the tenant against the emulator, with the real store underneath
  // The Research Record Extension (7 Nov 2026; docs/design/20261107_RESEARCH_RECORD_EXTENSION_V1.md): the collection's
  // NAME as one value of a closed vocabulary — a finding's source record kind — never an import, a read or a write.
  // The list lives in a DATA-ONLY module so that this listing covers no code (review B1); extension.test.js pins that
  // the module holds the one frozen list and nothing else.
  'api/_utils/researchRecords/findingRecordKinds.js', // FINDING_RECORD_KINDS (a finding's source.recordKind / an evidenceItem ref's recordKind)
  'api/_utils/researchRecords/extension.test.js', // pins that closed list by value against the schema version, and the module's data-only shape
  // The chart's evidence, PR A — the read route (docs/specs/CHART_EVIDENCE_SPEC_V1.md RR-1, RR-9), behind
  // CHART_READ_MODE: readSnapshot and lastCompletedSessionAt only, never getOrAcquireSnapshot or the claims. Its
  // projection helper (api/_utils/setupRead/projection.js) names no collection and is not a caller. Each by exact filename.
  'api/research/setup-read.js', // the route: readSnapshot for the last completed session, then the one before; nothing else of the store
  'api/research/setup-read.test.js', // the route's rows: the REAL readSnapshot over an in-memory db that fails on any claims touch or write
  'api/_utils/setupRead/__fixtures__/readRecords.js', // test fixture: real records through acquire.js (acquireOnce + snapshotDocOf)
  'api/_utils/setupRead/projection.test.js', // pins the projection's schema version to acquire.js SNAPSHOT_SCHEMA_VERSION
  // The chart's evidence, PR B — the daily sweep (docs/specs/CHART_EVIDENCE_SPEC_V1.md SW-1 – SW-9), behind
  // SETUP_EVIDENCE_SWEEP_ENABLED. The cron (api/cron/setup-evidence-sweep.js), the gate, the constants and the state
  // module name neither the library nor its collections and are not callers; the files below do. Each by exact filename.
  'api/_utils/setupEvidenceSweep/sweep.js', // the sweep: readSnapshot, then getOrAcquireSnapshot with a counting fetchPayload
  'api/_utils/setupEvidenceSweep/sweep.test.js', // the sweep's rows, the REAL store over an in-memory db
  'api/_utils/setupEvidenceSweep/constants.test.js', // pins the restated store constants to acquire.js and store.js
  'scripts/census-setup-evidence-sweep.mjs', // the read-only day-after census: key.js, sessionAt.js, field-masked reads of the records
  'scripts/census-setup-evidence-sweep.test.js', // the census's import pin and its rows
  'test/rules/setupEvidenceSweep.rules.mjs', // the sweep against the emulator, with the real store underneath
  // The setup frequency count (17 Nov 2026; docs/audits/20261117_SETUP_FREQUENCY_COUNT.md): a read-only experiment,
  // never deployed. Each by exact filename.
  'scripts/experiments/setup-frequency/storeReplay.mjs', // requestWindowOf, EVIDENCE_SOURCE, classifyEvidence and sessionAt.js around the pure adapter + evaluator, on a local slice of fetched bars; no acquire path, no store read or write
  'scripts/experiments/setup-frequency/exportProduction.mjs', // field-masked reads of setupEvidence records through a restricted reader; no write
  // The Directions paper test (2 Dec 2026; docs/audits/20261202_DIRECTIONS_PAPER_TEST.md): a read-only experiment, never
  // deployed. By exact filename.
  'scripts/experiments/directions-paper-test/run.mjs', // readSnapshot only (never getOrAcquireSnapshot or the claims), through a get-only proxy
  // Its round 2 (2 Dec 2026; the experiment prompt's rule 2 exception): the same read, the same proxy. By exact filename.
  'scripts/experiments/directions-paper-test-round2/run.mjs', // readSnapshot only, through round 1's get-only proxy
  // Its round 3 (5 Dec 2026; the experiment prompt's rule 2 exception): the same read, the same proxy. By exact filename.
  'scripts/experiments/directions-paper-test-round3/run.mjs', // readSnapshot only, through round 1's get-only proxy
  // The two base cards, first measurement (3 Dec 2026; the experiment prompt's rule 2 exception): a field-masked query of
  // the stored records through round 1's read-only proxy. By exact filename.
  'scripts/experiments/base-cards-first-measurement/readProduction.mjs', // one field-masked query of setupEvidence; no write
  // The chart's read, PB-1 (build prompt of 5 Dec 2026; docs/audits/20261205_BUILD_CHART_ROOM_AND_TAGS.md): the founder's
  // read-only list of a session's Pullback and Resume names, in the census's shape. Each by exact filename.
  'scripts/list-setup-pullback-names.mjs', // key.js, sessionAt.js, field-masked reads of the ranked stocks' records; no write
  'scripts/list-setup-pullback-names.test.js', // the list's import pin and its rows, on records through acquire.js
]);
const isListed = (file) => ALLOWED_OUTSIDE.has(file);

function walk(repo, rel, out = []) {
  let entries;
  try { entries = readdirSync(join(repo, rel), { withFileTypes: true }); } catch { return out; }
  for (const entry of entries) {
    const p = `${rel}/${entry.name}`;
    if (entry.isDirectory()) { if (entry.name !== 'node_modules') walk(repo, p, out); }
    else if (CODE_RE.test(entry.name)) out.push(p);
  }
  return out;
}

/** Every code file the scan reads: the trees, and the files at the repo root. */
function codeFiles(repo) {
  const atRoot = readdirSync(repo, { withFileTypes: true }).filter((e) => e.isFile() && CODE_RE.test(e.name)).map((e) => e.name);
  return [...atRoot, ...ROOTS.flatMap((root) => walk(repo, root))];
}

/** The files outside the library that name it. */
function findCallers(repo) {
  return codeFiles(repo).filter((file) => !file.startsWith(`${LIBRARY}/`) && NAMES_LIBRARY_RE.test(readFileSync(join(repo, file), 'utf8'))).sort();
}

/** The library's modules at any depth, tests aside. */
function libraryModules(repo) {
  return walk(repo, LIBRARY).filter((f) => !f.includes('.test.')).map((f) => f.slice(LIBRARY.length + 1)).sort();
}

const SPECIFIER_RE = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)['"`]([^'"`]+)['"`]/g;
const specifiersOf = (text) => [...text.matchAll(SPECIFIER_RE)].map((m) => m[1]);
/** What the library must never reach. */
const FORBIDDEN_RE = /^api\/(cron|agent)\/|featureFlags/;
const resolvedOf = (file, specifier) => (specifier.startsWith('.') ? posix.normalize(posix.join(posix.dirname(file), specifier)) : specifier);

const callers = findCallers(REPO);

describe('nothing calls the store', () => {
  it('the scan is alive: it reads the code trees and the root, and finds this build\'s own emulator suites', () => {
    const files = codeFiles(REPO);
    expect(files.length).toBeGreaterThan(1_500);
    expect(files).toEqual(expect.arrayContaining(['firestore.rules.emulator.test.js', 'vite.config.js', `${LIBRARY}/index.js`]));
    expect(callers).toEqual(expect.arrayContaining([...ALLOWED_OUTSIDE]));
  });
  it.each(callers.map((file) => [file]))('%s is on the list', (file) => {
    expect(isListed(file)).toBe(true);
  });
  it('no cron schedule names it — camel, kebab, snake or dotted — but the chart evidence sweep by its exact path', () => {
    // The chart's evidence, PR B (docs/specs/CHART_EVIDENCE_SPEC_V1.md SW-1): one cron reaches the store, through
    // api/_utils/setupEvidenceSweep/sweep.js. Matched in camel and kebab case, so a second entry cannot pass on its spelling
    // (review L3-2).
    const text = readFileSync(join(REPO, 'vercel.json'), 'utf8');
    expect(text).not.toMatch(/setupEvidence/i);
    const named = JSON.parse(text).crons.filter((c) => /setup[-_.]?evidence/i.test(JSON.stringify(c)));
    expect(named).toEqual([{ path: '/api/cron/setup-evidence-sweep', schedule: '30 12,22,23 * * 1-5' }]);
  });
  it('the library is its six modules, and reaches no flag and no handler: nothing from api/cron, api/agent or the flag module', () => {
    const modules = libraryModules(REPO);
    expect(modules).toEqual(['acquire.js', 'classify.js', 'index.js', 'key.js', 'sessionAt.js', 'store.js']);
    for (const name of modules) {
      const file = `${LIBRARY}/${name}`;
      for (const specifier of specifiersOf(readFileSync(join(REPO, file), 'utf8'))) {
        expect([file, resolvedOf(file, specifier)]).not.toEqual([file, expect.stringMatching(FORBIDDEN_RE)]);
      }
    }
  });
});

describe('the guard bites: a planted caller of each form is found, and is not on the list', () => {
  const trees = [];
  afterAll(() => { for (const t of trees) rmSync(t, { recursive: true, force: true }); });
  const plant = (rel, text) => {
    const repo = mkdtempSync(join(tmpdir(), 'setup-evidence-guard-'));
    trees.push(repo);
    mkdirSync(dirname(join(repo, rel)), { recursive: true });
    writeFileSync(join(repo, rel), text);
    return repo;
  };

  it.each([
    ['a named import from a cron', 'api/cron/x.js', "import { getOrAcquireSnapshot } from '../_utils/setupEvidence/index.js';"],
    ['an import over several lines', 'api/cron/x.js', "import {\n  readSnapshot,\n} from '../_utils/setupEvidence/index.js';"],
    ['an import of one module from a sibling', 'api/_utils/x.js', "import { snapshotIdOf } from './setupEvidence/key.js';"],
    ['the folder alone', 'api/_utils/x.js', "import lib from './setupEvidence';"],
    ['a re-export', 'api/_utils/x.js', "export { readSnapshot } from './setupEvidence/index.js';"],
    ['a dynamic import', 'api/cron/x.js', "const m = await import('../_utils/setupEvidence/index.js');"],
    ['a dynamic import with a bundler comment', 'api/cron/x.js', "const m = await import(/* @vite-ignore */ '../_utils/setupEvidence/index.js');"],
    ['a require', 'scripts/x.cjs', "const m = require('../api/_utils/setupEvidence/index.js');"],
    ['createRequire', 'scripts/x.mjs', "const m = createRequire(import.meta.url)('../api/_utils/setupEvidence/index.js');"],
    ['a specifier held in a variable', 'scripts/x.mjs', "const spec = '../api/_utils/setupEvidence/index.js'; await import(spec);"],
    ['new URL', 'scripts/x.mjs', "await import(new URL('../api/_utils/setupEvidence/index.js', import.meta.url));"],
    ['a bare side-effect import', 'api/_utils/x.js', "import './setupEvidence/index.js';"],
    ['from src', 'src/utils/x.js', "import { readSnapshot } from '../../api/_utils/setupEvidence/index.js';"],
    ['a mock in a test elsewhere', 'api/cron/x.test.js', "vi.mock('../_utils/setupEvidence/index.js');"],
    ['a suite elsewhere', 'test/rules/other.rules.mjs', "import { readSnapshot } from '../../api/_utils/setupEvidence/index.js';"],
    ['a .mts file', 'scripts/x.mts', "import { readSnapshot } from '../api/_utils/setupEvidence/index.js';"],
    ['a test at the repo root', 'x.test.js', "import { readSnapshot } from './api/_utils/setupEvidence/index.js';"],
    ['a file in __mocks__', '__mocks__/x.js', "export * from '../api/_utils/setupEvidence/index.js';"],
    ['a file in tester', 'tester/x.js', "import '../api/_utils/setupEvidence/index.js';"],
    ['a file in tracer', 'tracer/x.js', "import '../api/_utils/setupEvidence/index.js';"],
    ['a file in discovery', 'discovery/x.mjs', "import '../api/_utils/setupEvidence/index.js';"],
    ['a file in research', 'research/x.js', "import '../api/_utils/setupEvidence/index.js';"],
    ['a file in fixtures', 'fixtures/x.js', "import '../api/_utils/setupEvidence/index.js';"],
    ['a .jsx file', 'src/x.jsx', "import '../api/_utils/setupEvidence/index.js';"],
    ['a .ts file', 'src/x.ts', "import '../api/_utils/setupEvidence/index.js';"],
    ['a .tsx file', 'src/x.tsx', "import '../api/_utils/setupEvidence/index.js';"],
    ['a .cts file', 'scripts/x.cts', "import '../api/_utils/setupEvidence/index.js';"],
    ['a direct write to the snapshots', 'api/cron/x.js', "await db.collection('setupEvidence').doc(id).set(x);"],
    ['a direct read of the claims', 'scripts/x.mjs', 'await db.collection("setupEvidenceClaims").get();'],
    ['a collection name held in a constant', 'api/cron/x.js', "const C = 'setupEvidence'; await db.collection(C).get();"],
    ['a path-style doc reference', 'scripts/x.mjs', 'await db.doc(`setupEvidence/${id}`).get();'],
    ['a doc path with a leading slash', 'scripts/x.mjs', "await db.doc('/setupEvidenceClaims/x').get();"],
  ])('%s', (_label, file, text) => {
    expect(findCallers(plant(file, text)).filter((f) => !isListed(f))).toEqual([file]);
  });

  it('a library file that imports a cron, a handler or the flag module is seen', () => {
    const file = `${LIBRARY}/x.js`;
    const text = "import a from '../../cron/x.js';\nimport b from '../../agent/y.js';\nimport c from '../../../src/config/featureFlags.js';\n";
    const resolved = specifiersOf(text).map((s) => resolvedOf(file, s));
    expect(resolved).toEqual(['api/cron/x.js', 'api/agent/y.js', 'src/config/featureFlags.js']);
    for (const r of resolved) expect(r).toMatch(FORBIDDEN_RE);
  });
  it('a module added anywhere under the library shows in its list, at any depth', () => {
    expect(libraryModules(plant(`${LIBRARY}/sub/cron.js`, "import '../../cron/x.js';"))).toEqual(['sub/cron.js']);
  });
  it('the library\'s own files, and a name that only starts the same, are not callers', () => {
    const repo = plant(`${LIBRARY}/x.js`, "import './key.js'; const c = 'setupEvidence';");
    mkdirSync(join(repo, 'api/_utils/other'), { recursive: true });
    writeFileSync(join(repo, 'api/_utils/other/y.js'), "import { a } from './setupEvidenceHelpers.js'; const c = 'setupEvidenceLog';");
    expect(findCallers(repo)).toEqual([]);
  });
});
