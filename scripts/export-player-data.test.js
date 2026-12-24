// scripts/export-player-data.test.js
//
// The founder's command to copy one invited player's work to a file (export-player-data.mjs), run through runCli with
// a database double whose every write throws and a file writer handed in: never the real command, never an environment
// file, never a network. The arguments, the uid gate and the emulator gate before anything is read, the run and its
// table, what the file holds and never holds, the refusals that write no file, the runs with nothing to copy, the
// failure line, the two files written once and never over another, and no player's words in anything it prints.

import { readFileSync, mkdtempSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import { runCli, parseArgs, emulatorProblemOf, writeCopyFilesIn, isDirectRun, EXIT, USAGE, OUT_DIR, RUNBOOK, EMULATOR_VARIABLES } from './export-player-data.mjs';
import { REMOVAL_STORES, COPY_STORES, COPY_KIND, COPY_VERSION } from '../api/_utils/playerExport/model.js';
import { copySeed, makeCopyDb, readOnly } from '../api/_utils/playerExport/__fixtures__/copySeed.js';
import { stripComments, importSpecifiersOf, opaqueImportsOf } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..');
const SOURCE = readFileSync(path.join(HERE, 'export-player-data.mjs'), 'utf8');
const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';
const seedA = copySeed(A, 'a');
const seedB = copySeed(B, 'b', { day: '2026-12-10' });
const GLOBAL_DAY = { 'sharedResearchQuota/_global': { etDate: '2026-12-19', steps: 40, framings: 3, investigationsOpened: 9 } };
const BOTH = { ...seedA.docs, ...seedB.docs, ...GLOBAL_DAY };
const NOW = '2026-12-24T21:00:00.000Z';
const STEM_A = `2026-12-24T21-00-00-000Z-player-copy-${A}`;
const TARGET = 'the test double';
const UID = ['--uid', A, '--confirm-uid', A];
const IN_FILE = COPY_STORES.filter((s) => s.part !== null).map((s) => s.key);

/** How many documents of `seed` sit in a store, counted from their paths alone (never by the code under test). */
function foundIn(seed, uid, store) {
  const paths = Object.keys(seed.docs);
  if (store.key === 'ops') return paths.filter((p) => p.startsWith(`playerSpend/${uid}/ops/`)).length;
  return paths.filter((p) => p.split('/').length === 2 && p.startsWith(`${store.collection}/`)).length;
}

/** A run's world: the database (every write throws), what was printed, what was handed to the files' writer, the order. */
function world(docs = BOTH) {
  const base = makeCopyDb(docs);
  const db = readOnly(base);
  const printed = [];
  const files = [];
  const order = [];
  const deps = {
    getDb: vi.fn(async () => { order.push('getDb'); return db; }),
    loadEnv: vi.fn(async () => { order.push('loadEnv'); }),
    target: TARGET,
    now: () => NOW,
    print: (s) => printed.push(String(s)),
    writeFiles: vi.fn((stem, bodiesOf) => {
      order.push('writeFiles');
      const bodies = bodiesOf(`${stem}.json`);
      files.push({ stem, json: bodies.json, page: bodies.page });
      return { json: `${OUT_DIR}/${stem}.json`, page: `${OUT_DIR}/${stem}.txt` };
    }),
  };
  const text = () => printed.join('\n');
  const snapshot = () => JSON.stringify(base.paths().map((p) => [p, base.raw(p)]));
  return { base, db, printed, files, order, deps, text, snapshot };
}
const run = (w, argv, extra = {}) => runCli(argv, { ...w.deps, ...extra });
/** No read of any kind reached the database double. */
const untouched = (w) => expect([w.base.calls.queries, w.base.calls.getAlls, w.base.calls.lists, w.base.calls.commits, w.base.calls.deletes]).toEqual([[], [], [], [], []]);

describe('the arguments', () => {
  it('the usage line, and the two flags, each once', () => {
    expect(USAGE.split('\n')[0]).toBe('node scripts/export-player-data.mjs --uid <id> --confirm-uid <id>');
    expect(parseArgs([...UID])).toEqual({ uid: A, confirmUid: A, help: false });
    expect(parseArgs(['--confirm-uid', B, '--uid', A])).toEqual({ uid: A, confirmUid: B, help: false });
    expect(parseArgs(['-h']).help).toBe(true);
    expect(parseArgs(['--help']).help).toBe(true);
    expect(parseArgs([])).toEqual({ uid: null, confirmUid: null, help: false });
  });
  it.each([
    ['the removal\'s --go', [...UID, '--go'], /^unknown argument "--go"$/],
    ['a place to write to', [...UID, '--out', 'x'], /^unknown argument "--out"$/],
    ['a force', [...UID, '--force'], /^unknown argument "--force"$/],
    ['a bare word', [...UID, 'go'], /^unknown argument "go"$/],
    ['the uid twice', ['--uid', A, '--uid', A, '--confirm-uid', A], /^--uid is given twice$/],
    ['help twice, in its two spellings', ['-h', '--help'], /^--help is given twice$/],
    ['a flag without its value', ['--uid', '--confirm-uid', A], /^--uid needs a value$/],
    ['a value at the end', [...UID.slice(0, 3)], /^--confirm-uid needs a value$/],
  ])('%s is refused, saying why', (_, argv, why) => {
    expect(() => parseArgs(argv)).toThrow(why);
  });
  it('a bad argument: FAILED with the usage, and nothing read or written', async () => {
    const w = world();
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.FAILED);
    expect(w.printed).toEqual(['FAILED: unknown argument "--go"', '', USAGE]);
    expect(w.order).toEqual([]);
    untouched(w);
  });
  it('--help prints the usage and touches nothing', async () => {
    const w = world();
    expect(await run(w, ['--help', ...UID])).toBe(EXIT.DONE);
    expect(w.printed).toEqual([USAGE]);
    expect(w.order).toEqual([]);
    untouched(w);
  });
  it('the exit codes', () => {
    expect(EXIT).toEqual({ DONE: 0, FAILED: 1, REFUSED: 2, NOTHING: 3 });
  });
});

describe('the uid gate: nothing is read for a missing, mismatched, misshapen or reserved id', () => {
  const LONG = 'a'.repeat(129);
  it.each([
    ['no uid', [], 'give the account id twice'],
    ['no confirmation', ['--uid', A], 'give the account id twice'],
    ['only the confirmation', ['--confirm-uid', A], 'give the account id twice'],
    ['two different ids', ['--uid', A, '--confirm-uid', B], 'are not the same'],
    ['the same but for a letter\'s case', ['--uid', A, '--confirm-uid', A.toLowerCase()], 'are not the same'],
    ['the same but for a space', ['--uid', A, '--confirm-uid', `${A} `], 'are not the same'],
    ['a path for an id', ['--uid', 'a/b', '--confirm-uid', 'a/b'], 'not an account id\'s shape'],
    ['an address for an id', ['--uid', 'p@example.com', '--confirm-uid', 'p@example.com'], 'not an account id\'s shape'],
    ['an id with a space', ['--uid', 'a b', '--confirm-uid', 'a b'], 'not an account id\'s shape'],
    ['an id too long', ['--uid', LONG, '--confirm-uid', LONG], 'not an account id\'s shape'],
    ['the app-wide counter\'s id', ['--uid', '_global', '--confirm-uid', '_global'], 'is reserved'],
    ['a name the database keeps', ['--uid', '__x__', '--confirm-uid', '__x__'], 'is reserved'],
  ])('%s: refused before the environment or the database is touched, and no file is written', async (_, argv, why) => {
    const w = world();
    const before = w.snapshot();
    expect(await run(w, argv)).toBe(EXIT.REFUSED);
    expect(w.printed).toHaveLength(1);
    expect(w.printed[0]).toMatch(/^REFUSED {2}the uid: .*\. Nothing was read\.$/);
    expect(w.printed[0]).toContain(why);
    expect(w.order).toEqual([]);
    expect(w.deps.loadEnv).not.toHaveBeenCalled();
    expect(w.deps.getDb).not.toHaveBeenCalled();
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
    untouched(w);
    expect(w.snapshot()).toBe(before);
  });
  it('the gate holds with a database that cannot be touched at all: every use of it throws', async () => {
    const trap = new Proxy({}, { get() { throw new Error('test: the database was touched'); } });
    const printed = [];
    const code = await runCli(['--uid', A, '--confirm-uid', B], {
      getDb: async () => trap, loadEnv: async () => { throw new Error('test: the environment was loaded'); },
      print: (s) => printed.push(s), writeFiles: () => { throw new Error('test: a file was written'); }, now: () => NOW,
    });
    expect(code).toBe(EXIT.REFUSED);
    expect(printed).toEqual(['REFUSED  the uid: --uid and --confirm-uid are not the same. Nothing was read.']);
  });
  it('the order of a good run: the environment, then the database, then the two files', async () => {
    const w = world();
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.order).toEqual(['loadEnv', 'getDb', 'writeFiles']);
  });
});

describe('the emulator gate: this command copies live data only', () => {
  it('emulatorProblemOf names the setting by name, never its value', () => {
    expect(EMULATOR_VARIABLES).toEqual(['FIRESTORE_EMULATOR_HOST']);
    expect(emulatorProblemOf({})).toBeNull();
    expect(emulatorProblemOf(undefined)).toBeNull();
    expect(emulatorProblemOf({ FIRESTORE_EMULATOR_HOST: '  ' })).toBeNull();
    const one = emulatorProblemOf({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' });
    expect(one).toMatch(/^FIRESTORE_EMULATOR_HOST is set \(the value is not printed\): this command copies live data only/);
    expect(one).not.toContain('127.0.0.1');
  });
  it('a problem refuses after the environment is loaded and before the database is opened', async () => {
    const w = world();
    expect(await run(w, UID, { targetProblem: () => 'FIRESTORE_EMULATOR_HOST is set (the value is not printed): x' })).toBe(EXIT.REFUSED);
    expect(w.printed).toEqual(['REFUSED  FIRESTORE_EMULATOR_HOST is set (the value is not printed): x. Nothing was read.']);
    expect(w.order).toEqual(['loadEnv']);
    untouched(w);
  });
  it('the direct run hands the gate the process\'s own environment', () => {
    expect(stripComments(SOURCE)).toContain('targetProblem: () => emulatorProblemOf(process.env)');
  });
});

describe('the run: it reads, prints a row per store, writes one file and its page, and changes nothing', () => {
  it('one row per store in the removal\'s order: found, and how many went in the file or why none; exit 0', async () => {
    const w = world();
    const before = w.snapshot();
    expect(await run(w, UID)).toBe(EXIT.DONE);
    const rows = REMOVAL_STORES.map((s) => ({ label: s.label, found: foundIn(seedA, A, s), spec: COPY_STORES.find((c) => c.key === s.key) }));
    for (const r of rows) expect(r.found, r.label).toBeGreaterThan(0);
    const total = rows.reduce((n, r) => n + r.found, 0);
    const copied = rows.filter((r) => r.spec.part !== null).reduce((n, r) => n + r.found, 0);
    expect(total).toBe(Object.keys(seedA.docs).length);
    expect(w.printed).toEqual([
      'player copy (nothing in the database is changed)',
      `player      ${A}`,
      `database    ${TARGET}`,
      `time        ${NOW}`,
      '',
      `${'store'.padEnd(34)}${'found'.padStart(7)}   in the file`,
      ...rows.map((r) => `${r.label.padEnd(34)}${String(r.found).padStart(7)}   ${r.spec.part === null ? `stays out (${r.spec.why})` : `${r.found}, as "${r.spec.part}"`}`),
      `${'total'.padEnd(34)}${String(total).padStart(7)}   ${copied}`,
      '',
      `the file    ${OUT_DIR}/${STEM_A}.json`,
      `its page    ${OUT_DIR}/${STEM_A}.txt`,
      `Both are whole, and nothing in the database was changed. Next: ${RUNBOOK}, step 3 (read the file before you send it).`,
    ]);
    expect(w.printed.filter((l) => l.includes('stays out'))).toHaveLength(10);
    expect(w.printed.filter((l) => / as "/.test(l)).map((l) => l.split('"')[1])).toEqual(['planUpdates', 'plans', 'research', 'forms']);
    expect(w.snapshot()).toBe(before);
    expect(w.db.writeAttempts).toEqual([]);
    expect([w.base.calls.commits, w.base.calls.deletes]).toEqual([[], []]);
  });

  it('the file: one, named for the time and the player; it holds every text the player made or was shown, and none that stays out', async () => {
    const w = world();
    await run(w, UID);
    expect(w.files).toHaveLength(1);
    const [{ stem, json, page }] = w.files;
    expect(stem).toBe(STEM_A);
    const file = JSON.parse(json);
    expect(Object.keys(file)).toEqual(['kind', 'version', 'madeAt', 'parts']);
    expect([file.kind, file.version, file.madeAt]).toEqual([COPY_KIND, COPY_VERSION, NOW]);
    expect(Object.keys(file.parts)).toEqual(['forms', 'research', 'plans', 'planUpdates']);
    expect(seedA.kept.length).toBeGreaterThan(30);
    expect(seedA.held.length).toBeGreaterThan(30);
    for (const m of seedA.kept) expect(json.includes(m), m).toBe(true);
    for (const m of seedA.held) expect(json.includes(m), m).toBe(false);
    expect(json).not.toMatch(/held-/);
    // readable: indented, one field to a line, ending in a new line
    expect(json.endsWith('\n')).toBe(true);
    expect(json.split('\n').length).toBeGreaterThan(200);
    // the page names the file it sits beside, and holds none of the player's words
    expect(page).toContain(`${STEM_A}.json`);
    expect(page).not.toMatch(/kept-|held-/);
  });

  it('a player\'s file holds nothing of a second player\'s, and neither player\'s account id', async () => {
    const w = world();
    await run(w, UID);
    await run(w, ['--uid', B, '--confirm-uid', B]);
    const [a, b] = w.files;
    expect(b.stem).toBe(`2026-12-24T21-00-00-000Z-player-copy-${B}`);
    for (const text of [a.json, a.page]) { expect(text).not.toMatch(/kept-b-|held-b-|_b_/); expect(text).not.toContain(B); }
    for (const text of [b.json, b.page]) { expect(text).not.toMatch(/kept-a-|held-a-|_a_/); expect(text).not.toContain(A); }
    expect(a.json).not.toContain(A);
    expect(b.json).not.toContain(B);
    for (const m of seedB.kept) expect(b.json.includes(m), m).toBe(true);
    // the same file whether or not the other player's documents are in the database
    const alone = world({ ...seedA.docs });
    await run(alone, UID);
    expect(alone.files[0].json).toBe(a.json);
  });

  it('nothing it prints holds a field\'s value: no text of the player\'s, kept or held, in any line', async () => {
    const w = world();
    await run(w, UID);
    expect(w.text()).not.toMatch(/kept-|held-/);
    for (const line of w.printed) expect(line.length, line).toBeLessThan(200);
  });

  it('the notice: with documents but no notice, the run says so before the file\'s path and still writes; with it, it says nothing', async () => {
    const { [`playerNotices/${A}`]: notice, ...rest } = seedA.docs;
    expect(notice).toBeTruthy();
    const w = world(rest);
    expect(await run(w, UID)).toBe(EXIT.DONE);
    const at = w.printed.findIndex((l) => l.startsWith('NO NOTICE for this id'));
    expect(at).toBeGreaterThan(-1);
    expect(w.printed[at]).toContain('Check the id against the request before you send this file.');
    expect(w.printed[at + 1]).toMatch(/^the file {4}/);
    expect(w.files).toHaveLength(1);
    const withIt = world();
    await run(withIt, UID);
    expect(withIt.text()).not.toContain('NO NOTICE');
    // the notice's acceptance is not in the file either way, so the two files are the same
    expect(w.files[0].json).toBe(withIt.files[0].json);
  });
});

describe('the refusals: printed, exit 2, and no file is written', () => {
  it.each([
    ['a session that is not a research form', { 'sharedResearchSessions/s_old': { userId: A, shape: 'builder', createdAt: 'x', updatedAt: 'x', note: 'held-a-stray' } }, 'sharedResearchSessions/s_old: a session that is not a research form'],
    ['a research record of another origin', { 'researchWork/rw_old': { userId: A, origin: 'idea_book', question: 'held-a-stray' } }, 'researchWork/rw_old: a research record whose origin is not the shared research'],
    ['a notice whose owner field holds someone else', { [`playerNotices/${A}`]: { userId: B, version: 2, acceptedAt: 'x' } }, `playerNotices/${A}: found by the player's id, but its owner field holds someone else`],
    ['a day counter with the app-wide counter\'s shape', { [`sharedResearchQuota/${A}`]: { etDate: 'x', steps: 1, framings: 1, investigationsOpened: 1 } }, `sharedResearchQuota/${A}: a day counter without a player's day's shape`],
    ['a subcollection this copy does not know', { 'ideaPlans/s_a_1/notes/n1': { text: 'held-a-stray' } }, 'ideaPlans/s_a_1/notes: a subcollection this copy does not know'],
    ['an update with nothing a player was shown', { 'ideaUpdates/u_empty': { userId: A } }, 'ideaUpdates/u_empty: a document that cannot be read as one of ideaUpdates'],
    ['a session with no form in it', { 'sharedResearchSessions/s_bare': { userId: A, shape: 'form', sessionId: 's_bare', createdAt: '2026-12-19T09:30:00.000Z', updatedAt: '2026-12-19T09:30:00.000Z' } }, 'sharedResearchSessions/s_bare: a document that cannot be read as one of sharedResearchSessions'],
    ['a research record with the owner\'s fields alone', { 'researchWork/rw_bare': { userId: A, origin: 'shared_research' } }, 'researchWork/rw_bare: a document that cannot be read as one of researchWork'],
  ])('%s', async (_, extra, line) => {
    const w = world({ ...BOTH, ...extra });
    const before = w.snapshot();
    expect(await run(w, UID)).toBe(EXIT.REFUSED);
    const refused = w.printed.filter((l) => l.startsWith('REFUSED  '));
    expect(refused).toHaveLength(1);
    expect(refused[0].startsWith(`REFUSED  ${line}`), refused[0]).toBe(true);
    expect(w.printed.at(-1)).toBe('No file was written. Bring these lines to a session.');
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
    expect(w.text()).not.toMatch(/kept-|held-|the file {4}/);
    expect(w.snapshot()).toBe(before);
  });
  it('a query that answers with another player\'s documents: every one refused, no file', async () => {
    const w = world();
    w.base.hooks.ignoreWhere = true;
    expect(await run(w, UID)).toBe(EXIT.REFUSED);
    expect(w.printed.filter((l) => l.startsWith('REFUSED  ')).length).toBeGreaterThan(8);
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
  });
});

describe('nothing to copy: exit 3, and no file is written', () => {
  it('an id with nothing anywhere: NOTHING FOUND', async () => {
    const w = world({ ...seedB.docs, ...GLOBAL_DAY });
    expect(await run(w, UID)).toBe(EXIT.NOTHING);
    expect(w.printed.at(-1)).toBe('NOTHING FOUND for this id in any store. Stop: the id is wrong, this is not the live database, or their data was removed. No file was written.');
    expect(w.printed.filter((l) => /^total/.test(l))).toEqual([`${'total'.padEnd(34)}${'0'.padStart(7)}   0`]);
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
  });
  const NOTHING_TO_COPY = 'NOTHING TO COPY: documents were found for this id, but none is work that goes in a file (no form, research, plan or update). No file was written.';
  it('only our own bookkeeping for the id (a ledger, a day\'s counts): NOTHING TO COPY', async () => {
    const w = world({ [`playerSpend/${A}`]: seedA.docs[`playerSpend/${A}`], [`sharedResearchQuota/${A}`]: seedA.docs[`sharedResearchQuota/${A}`], ...seedB.docs });
    expect(await run(w, UID)).toBe(EXIT.NOTHING);
    expect(w.printed.at(-1)).toBe(NOTHING_TO_COPY);
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
    expect(w.text()).not.toContain('NO NOTICE');
  });
  it('a player who accepted the notice and did nothing else has no work to copy: NOTHING TO COPY', async () => {
    const w = world({ [`playerNotices/${A}`]: seedA.docs[`playerNotices/${A}`] });
    expect(await run(w, UID)).toBe(EXIT.NOTHING);
    expect(w.printed.at(-1)).toBe(NOTHING_TO_COPY);
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
  });
  it('everything of the player\'s but the four stores that go in (the notice, the requests, the history, our bookkeeping): NOTHING TO COPY', async () => {
    const out = Object.fromEntries(Object.entries(seedA.docs).filter(([p]) => !/^(sharedResearchSessions|researchWork|ideaPlans|ideaUpdates)\//.test(p)));
    expect(Object.keys(out).length).toBeGreaterThan(10);
    const w = world(out);
    expect(await run(w, UID)).toBe(EXIT.NOTHING);
    expect(w.printed.at(-1)).toBe(NOTHING_TO_COPY);
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
  });
});

describe('a failure: exit 1, a line with addresses, keys, paths and ids taken out, and nothing changed', () => {
  it('the database cannot be opened: the error\'s class and a scrubbed message, never the raw one', async () => {
    const w = world();
    const err = Object.assign(new Error('7 PERMISSION_DENIED for svc-account@project-x1.iam.gserviceaccount.com at C:\\Users\\someone\\checkout\\key.json'), { name: 'TypeError' });
    expect(await run(w, UID, { getDb: async () => { throw err; } })).toBe(EXIT.FAILED);
    expect(w.printed).toEqual([
      'FAILED: TypeError: 7 PERMISSION_DENIED for [address] at [path]',
      `Nothing in the database was changed. If a file of this run is under ${OUT_DIR}/, it is not whole: delete it. If it fails the same way twice, stop and bring this line to a session.`,
    ]);
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
  });
  it('a read that fails part-way: no file, exit 1', async () => {
    const w = world();
    const flaky = new Proxy(w.db, { get(target, key) { if (key === 'getAll') return async () => { throw new Error('boom'); }; return target[key]; } });
    expect(await run(w, UID, { getDb: async () => flaky })).toBe(EXIT.FAILED);
    expect(w.printed[0]).toBe('FAILED: Error: boom');
    expect(w.deps.writeFiles).not.toHaveBeenCalled();
  });
  it('the file cannot be written: exit 1, and the line says a part-written file is not whole', async () => {
    const w = world();
    expect(await run(w, UID, { writeFiles: () => { throw new Error('EACCES: permission denied, open \'C:\\x\\y.json\''); } })).toBe(EXIT.FAILED);
    const failed = w.printed.filter((l) => l.startsWith('FAILED: '));
    expect(failed).toEqual(['FAILED: Error: EACCES: permission denied, open [path]']);
    expect(w.printed.at(-1)).toContain('it is not whole: delete it');
    expect(w.text()).not.toContain('Both are whole');
  });
  it('the environment cannot be loaded: exit 1 before the database is opened', async () => {
    const w = world();
    expect(await run(w, UID, { loadEnv: async () => { throw new Error('boom'); } })).toBe(EXIT.FAILED);
    expect(w.deps.getDb).not.toHaveBeenCalled();
    untouched(w);
  });
});

describe('the two files: written once, and never over another', () => {
  const inTemp = (fn) => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'player-copy-test-'));
    try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
  };
  const bodies = (tag) => (fileName) => ({ json: `{"tag":"${tag}"}\n`, page: `page of ${fileName} ${tag}\n` });
  const read = (dir, name) => readFileSync(path.join(dir, name), 'utf8');

  it('the first run writes <stem>.json and <stem>.txt; it makes the folder; the page is made knowing its file\'s name', () => inTemp((tmp) => {
    const dir = path.join(tmp, 'deep', 'player-export');
    expect(writeCopyFilesIn(dir, 'rel/dir', 'stem', bodies('one'))).toEqual({ json: 'rel/dir/stem.json', page: 'rel/dir/stem.txt' });
    expect(readdirSync(dir).sort()).toEqual(['stem.json', 'stem.txt']);
    expect(read(dir, 'stem.json')).toBe('{"tag":"one"}\n');
    expect(read(dir, 'stem.txt')).toBe('page of stem.json one\n');
  }));

  it('a second run of the same name writes two new files with a number, and the first two are as they were', () => inTemp((dir) => {
    writeCopyFilesIn(dir, 'r', 'stem', bodies('one'));
    expect(writeCopyFilesIn(dir, 'r', 'stem', bodies('two'))).toEqual({ json: 'r/stem-2.json', page: 'r/stem-2.txt' });
    expect(writeCopyFilesIn(dir, 'r', 'stem', bodies('three'))).toEqual({ json: 'r/stem-3.json', page: 'r/stem-3.txt' });
    expect(readdirSync(dir).sort()).toEqual(['stem-2.json', 'stem-2.txt', 'stem-3.json', 'stem-3.txt', 'stem.json', 'stem.txt']);
    expect([read(dir, 'stem.json'), read(dir, 'stem.txt')]).toEqual(['{"tag":"one"}\n', 'page of stem.json one\n']);
    expect([read(dir, 'stem-2.json'), read(dir, 'stem-2.txt')]).toEqual(['{"tag":"two"}\n', 'page of stem-2.json two\n']);
  }));

  it('a name is taken when either of its two files is there: the page alone, or the file alone', () => inTemp((dir) => {
    writeFileSync(path.join(dir, 'stem.txt'), 'someone\'s page');
    writeFileSync(path.join(dir, 'stem-2.json'), 'someone\'s file');
    expect(writeCopyFilesIn(dir, 'r', 'stem', bodies('new'))).toEqual({ json: 'r/stem-3.json', page: 'r/stem-3.txt' });
    expect([read(dir, 'stem.txt'), read(dir, 'stem-2.json')]).toEqual(['someone\'s page', 'someone\'s file']);
    expect(readdirSync(dir).sort()).toEqual(['stem-2.json', 'stem-3.json', 'stem-3.txt', 'stem.txt']);
  }));

  it('a file that appears after the name was found free is not written over: the run fails, and that file is as it was', () => inTemp((dir) => {
    const late = (which) => (fileName) => {
      writeFileSync(path.join(dir, which === 'json' ? fileName : fileName.replace(/\.json$/, '.txt')), 'arrived first');
      return { json: 'ours', page: 'ours' };
    };
    expect(() => writeCopyFilesIn(dir, 'r', 'one', late('json'))).toThrow(/EEXIST/);
    expect(read(dir, 'one.json')).toBe('arrived first');
    expect(() => writeCopyFilesIn(dir, 'r', 'two', late('page'))).toThrow(/EEXIST/);
    expect(read(dir, 'two.txt')).toBe('arrived first');
  }));

  it('fifty names taken: it gives up, and writes nothing', () => inTemp((dir) => {
    for (let n = 1; n <= 50; n += 1) writeFileSync(path.join(dir, `${n === 1 ? 'stem' : `stem-${n}`}.json`), 'taken');
    const made = vi.fn(bodies('x'));
    expect(() => writeCopyFilesIn(dir, 'r', 'stem', made)).toThrow('every name tried for this run\'s files is taken');
    expect(made).not.toHaveBeenCalled();
    expect(readdirSync(dir)).toHaveLength(50);
  }));

  it('the whole command twice at the same time of day: four files, the first two byte for byte as the first run left them', async () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'player-copy-test-'));
    try {
      const writeFiles = (stem, bodiesOf) => writeCopyFilesIn(tmp, OUT_DIR, stem, bodiesOf);
      const w = world();
      expect(await run(w, UID, { writeFiles })).toBe(EXIT.DONE);
      const first = [read(tmp, `${STEM_A}.json`), read(tmp, `${STEM_A}.txt`)];
      expect(await run(w, UID, { writeFiles })).toBe(EXIT.DONE);
      expect(readdirSync(tmp).sort()).toEqual([`${STEM_A}-2.json`, `${STEM_A}-2.txt`, `${STEM_A}.json`, `${STEM_A}.txt`].sort());
      expect([read(tmp, `${STEM_A}.json`), read(tmp, `${STEM_A}.txt`)]).toEqual(first);
      expect(read(tmp, `${STEM_A}-2.json`)).toBe(first[0]);
      // each page names the file beside it
      expect(first[1]).toContain(`${STEM_A}.json`);
      expect(read(tmp, `${STEM_A}-2.txt`)).toContain(`${STEM_A}-2.json`);
      expect(w.printed.filter((l) => l.startsWith('the file    '))).toEqual([`the file    ${OUT_DIR}/${STEM_A}.json`, `the file    ${OUT_DIR}/${STEM_A}-2.json`]);
      for (const m of seedA.kept) expect(first[0].includes(m), m).toBe(true);
    } finally { rmSync(tmp, { recursive: true, force: true }); }
  });
});

describe('the command\'s source: what it loads, where it writes, and that importing it does nothing', () => {
  const CODE = stripComments(SOURCE);
  it('it loads the copy\'s two modules and node\'s own; the environment file and the database client only inside the functions a direct run hands in', () => {
    expect(importSpecifiersOf(SOURCE, 'export-player-data.mjs')).toEqual([
      'node:process', 'node:buffer', 'node:fs', 'node:path', 'node:url',
      '../api/_utils/playerExport/model.js', '../api/_utils/playerExport/firestore.js',
      './loadLocalEnv.js', './loadLocalEnv.js', '../api/_utils/firebaseAdmin.js',
    ]);
    expect(opaqueImportsOf(SOURCE, 'export-player-data.mjs')).toEqual([]);
    // the three late loads are `await import(` inside loadProductionEnv and productionDb, never at the top
    expect(CODE.match(/^import [^\n]*loadLocalEnv|^import [^\n]*firebaseAdmin/m)).toBeNull();
    expect(CODE.match(/await import\(/g)).toHaveLength(3);
  });
  it('of node\'s file functions it names only those that make a folder and create a new file: none that overwrites, renames or removes', () => {
    expect(CODE).toContain("import { mkdirSync, openSync, writeSync, fsyncSync, closeSync, existsSync } from 'node:fs';");
    expect(CODE.match(/openSync\([^)]*\)/g)).toEqual(["openSync(file, 'wx')"]);
    expect(CODE).not.toMatch(/writeFileSync|writeFile\(|appendFile|rmSync|rmdir|unlink|rename|copyFile|truncate|createWriteStream|node:fs\/promises/);
  });
  it('it never names the shadow log, a storage bucket, a model or a search', () => {
    expect(CODE).not.toMatch(/shadow|storage|bucket|anthropic|exa\b|fetch\(/i);
  });
  it('the files go under scripts/output/, which git ignores', () => {
    expect(OUT_DIR).toBe('scripts/output/player-export');
    expect(readFileSync(path.join(REPO, '.gitignore'), 'utf8').split(/\r?\n/)).toContain('scripts/output/');
  });
  it('the runbook it names is there', () => {
    expect(RUNBOOK).toBe('docs/EXPORT_PLAYER_DATA_RUNBOOK.md');
    expect(readFileSync(path.join(REPO, RUNBOOK), 'utf8')).toContain('node scripts/export-player-data.mjs --uid <id> --confirm-uid <id>');
  });
  it('a failure prints errorLineOf, never the raw message; the run starts only when the module is the entry point', () => {
    expect(CODE).toContain('print(`FAILED: ${errorLineOf(err)}`)');
    expect(CODE).toContain('if (isDirectRun(import.meta.url, process.argv[1])) {');
  });
  it('isDirectRun compares the full resolved paths: this test\'s import of the module ran nothing', () => {
    const script = path.join(HERE, 'export-player-data.mjs');
    const url = pathToFileURL(script).href;
    expect(isDirectRun(url, script)).toBe(true);
    expect(isDirectRun(url, path.join(HERE, 'export-player-data.test.js'))).toBe(false);
    expect(isDirectRun(url, path.join(os.tmpdir(), 'export-player-data.mjs'))).toBe(false);
    expect(isDirectRun(url, undefined)).toBe(false);
    expect(isDirectRun(url, '')).toBe(false);
    expect(IN_FILE).toEqual(['updates', 'plans', 'records', 'sessions']);
  });
});
