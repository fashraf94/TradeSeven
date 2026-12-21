// scripts/remove-player-data.test.js
//
// The founder's command to remove one invited player's data (remove-player-data.mjs), run through runCli with a
// database double and a storage double handed in: never the real command, never an environment file, never a network.
// The arguments, the uid gate before anything is read, the plan that deletes nothing, the removal and its receipt, the
// refusals, the shadow log first, a crash and the run after it, a late write (left), and no player's words in anything
// it prints or writes.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import { runCli, parseArgs, manifestOf, isDirectRun, EXIT, USAGE, OUT_DIR } from './remove-player-data.mjs';
import { planFirestore } from '../api/_utils/playerRemoval/firestore.js';
import { SHADOW_PREFIX, SHADOW_READ_MAX } from '../api/_utils/playerRemoval/shadow.js';
import { STORES } from '../api/_utils/playerRemoval/model.js';
import { makeRemovalDb, makeShadowBucket, pilotSeed, GLOBAL_DAY, PLAYER_WORDS, shadowLine } from '../api/_utils/playerRemoval/__fixtures__/removalDoubles.js';
import { stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';

const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';
const EVERY_A = Object.keys(pilotSeed(A, 'a')).sort();
const EVERY_B = Object.keys(pilotSeed(B, 'b')).sort();
const DAY = '2026-12-19';
const file = (day, name) => `${SHADOW_PREFIX}${day}/${name}.jsonl`;
const researchLine = (uid) => shadowLine({ userId: uid, gameMode: 'shared_research', battleId: null, validationNotes: [PLAYER_WORDS] });
const gameLine = (uid, gameMode) => shadowLine({ userId: uid, gameMode, userMessage: PLAYER_WORDS });

/** A run's world: the two doubles, what was printed, what was written, and the deps that hand them in. */
function world({ seed, files = {}, trace = null } = {}) {
  const db = makeRemovalDb(seed ?? { ...pilotSeed(A, 'a'), ...pilotSeed(B, 'b', { day: '2026-12-10' }), ...GLOBAL_DAY }, { trace });
  const bucket = makeShadowBucket(files, { trace });
  const printed = [];
  const records = [];
  let tick = 0;
  const deps = {
    getDb: vi.fn(async () => db),
    getBucket: vi.fn(async () => bucket),
    loadEnv: vi.fn(async () => {}),
    now: () => `2026-12-21T12:00:0${(tick += 1) % 10}.000Z`,
    print: (s) => printed.push(String(s)),
    writeRecord: vi.fn((kind, body) => { records.push({ kind, body: JSON.parse(JSON.stringify(body)) }); return `${OUT_DIR}/run-${kind}.json`; }),
  };
  const text = () => printed.join('\n');
  return { db, bucket, printed, records, deps, text };
}
const run = (w, argv, extra = {}) => runCli(argv, { ...w.deps, ...extra });
const UID = ['--uid', A, '--confirm-uid', A];

describe('the arguments', () => {
  it('the known flags, each once', () => {
    expect(parseArgs([...UID])).toMatchObject({ uid: A, confirmUid: A, go: false, shadow: false, days: null, help: false });
    expect(parseArgs([...UID, '--go', '--shadow', '--days', '2026-12-18..2026-12-19'])).toMatchObject({ go: true, shadow: true, daysList: ['2026-12-18', '2026-12-19'] });
    expect(parseArgs(['-h']).help).toBe(true);
  });
  it.each([
    ['an unknown flag', [...UID, '--force'], /^unknown argument "--force"$/],
    ['a flag twice', [...UID, '--go', '--go'], /^--go is given twice$/],
    ['the uid twice', ['--uid', A, '--uid', A, '--confirm-uid', A], /^--uid is given twice$/],
    ['a flag without its value', ['--uid', '--confirm-uid', A], /^--uid needs a value$/],
    ['a value at the end', ['--uid'], /^--uid needs a value$/],
    ['--days without --shadow', [...UID, '--days', '2026-12-18..2026-12-19'], /give --shadow with it/],
    ['--days that are not days', [...UID, '--shadow', '--days', 'last week'], /^days: give two UTC days/],
    ['a bare word', [...UID, 'go'], /^unknown argument "go"$/],
  ])('%s is refused, saying why', (_, argv, why) => {
    expect(() => parseArgs(argv)).toThrow(why);
  });
  it('a bad argument: FAILED with the usage, and nothing read', async () => {
    const w = world();
    expect(await run(w, [...UID, '--force'])).toBe(EXIT.FAILED);
    expect(w.text()).toContain('FAILED: unknown argument');
    expect(w.text()).toContain(USAGE);
    expect(w.deps.loadEnv).not.toHaveBeenCalled();
    expect(w.deps.getDb).not.toHaveBeenCalled();
  });
  it('--help prints the usage and touches nothing', async () => {
    const w = world();
    expect(await run(w, ['--help', ...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.printed).toEqual([USAGE]);
    expect(w.deps.loadEnv).not.toHaveBeenCalled();
    expect(w.deps.getDb).not.toHaveBeenCalled();
    expect(w.deps.writeRecord).not.toHaveBeenCalled();
  });
});

describe('the uid gate: nothing is read for a missing, mismatched, misshapen or reserved id', () => {
  it.each([
    ['no uid', ['--go']],
    ['no confirmation', ['--uid', A, '--go']],
    ['two different ids', ['--uid', A, '--confirm-uid', B, '--go']],
    ['a path for an id', ['--uid', 'a/b', '--confirm-uid', 'a/b', '--go']],
    ['the app-wide counter\'s id', ['--uid', '_global', '--confirm-uid', '_global', '--go']],
    ['a name the database keeps', ['--uid', '__x__', '--confirm-uid', '__x__', '--go']],
  ])('%s: refused before the environment, the database or the bucket is touched', async (_, argv) => {
    const w = world();
    const before = w.db.paths();
    expect(await run(w, argv)).toBe(EXIT.REFUSED);
    expect(w.printed).toHaveLength(1);
    expect(w.printed[0]).toMatch(/^REFUSED {2}the uid: .*Nothing was read\.$/);
    expect(w.deps.loadEnv).not.toHaveBeenCalled();
    expect(w.deps.getDb).not.toHaveBeenCalled();
    expect(w.deps.getBucket).not.toHaveBeenCalled();
    expect(w.deps.writeRecord).not.toHaveBeenCalled();
    expect(w.db.paths()).toEqual(before);
  });
});

describe('the plan: it reads, prints a row per store, writes a manifest of paths, and deletes nothing', () => {
  it('one row per store with its count, the activity, the manifest; exit 0, nothing deleted', async () => {
    const w = world();
    const before = w.db.paths();
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.db.paths()).toEqual(before);
    const t = w.text();
    expect(t).toContain('player removal: PLAN (nothing is deleted)');
    for (const s of STORES) expect(t).toMatch(new RegExp(`^${s.label.replace(/[{}/]/g, '\\$&')}\\s+\\d+$`, 'm'));
    expect(t).toMatch(/^total\s+16$/m);
    expect(t).toContain('activity    first 2026-12-19T09:30:00.000Z, last 2026-12-19T16:00:00.000Z');
    expect(t).toContain('shadow log  not searched: add --shadow to search the 1 day(s) 2026-12-19 to 2026-12-19');
    expect(t).toContain(`manifest    ${OUT_DIR}/run-plan-manifest.json`);
    expect(t).toContain('PLAN ONLY: nothing was deleted. To delete, run the same command with --go.');
    expect(w.deps.getBucket).not.toHaveBeenCalled();
  });
  it('the manifest: paths only, every one of A\'s and none of B\'s; no field\'s value', async () => {
    const w = world();
    await run(w, UID);
    expect(w.records.map((r) => r.kind)).toEqual(['plan-manifest']);
    const m = w.records[0].body;
    expect(Object.keys(m).sort()).toEqual(['activity', 'anomalies', 'at', 'kind', 'mode', 'shadow', 'stores', 'uid']);
    expect(m.stores.flatMap((s) => s.paths).sort()).toEqual(EVERY_A);
    for (const s of m.stores) expect(Object.keys(s).sort()).toEqual(['paths', 'store']);
    const json = JSON.stringify(m);
    for (const p of EVERY_B) expect(json).not.toContain(p);
    for (const value of [PLAYER_WORDS, 'following', 'settled', '1200', 'paid_calls_stopped']) expect(json).not.toContain(value);
  });
  it('manifestOf keeps nothing but paths, codes and dates, whatever a plan entry carries', () => {
    const plan = { stores: [{ label: 'x', found: [{ path: 'x/1', ref: { secret: PLAYER_WORDS }, owner: A, updateTime: { v: 1 } }] }], anomalies: [], window: null };
    expect(JSON.stringify(manifestOf({ uid: A, at: 't', mode: 'plan', plan, shadow: null }))).not.toContain(PLAYER_WORDS);
  });
});

describe('--go: deletes what a fresh plan finds, counts again, and prints a receipt', () => {
  it('every document of A\'s gone, B\'s and the app-wide counter the same; found, deleted and left per store; left: 0', async () => {
    const w = world();
    const keep = Object.fromEntries([...EVERY_B, 'sharedResearchQuota/_global'].map((p) => [p, w.db.raw(p)]));
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    for (const [p, raw] of Object.entries(keep)) expect(w.db.raw(p), p).toEqual(raw);
    const t = w.text();
    expect(t).toContain('player removal: RECEIPT');
    expect(t).toMatch(/^playerSpend\/\{uid\}\/ops\s+2\s+2\s+0$/m);
    expect(t).toMatch(/^sharedResearchSessions\s+2\s+2\s+0$/m);
    expect(t).toMatch(/^shadow log\s+not searched \(run with --shadow\)$/m);
    expect(t).toContain('playerSpend: deleting the player\'s ledger resets their month');
    expect(t).toMatch(/^started {5}2026-12-21T/m);
    expect(t).toMatch(/^ended {7}2026-12-21T/m);
    expect(w.printed.filter((l) => l.startsWith('left: '))).toEqual(['left: 0']);
    expect(w.records.map((r) => r.kind)).toEqual(['go-manifest', 'receipt']);
    const receipt = w.records[1].body;
    expect(receipt.rows.every((r) => r.found === r.deleted && r.left === 0)).toBe(true);
    expect(receipt.rows.reduce((n, r) => n + r.deleted, 0)).toBe(EVERY_A.length);
  });
  it('safe to run twice: a clean second run finds 0 and deletes nothing', async () => {
    const w = world();
    await run(w, [...UID, '--go']);
    const commits = w.db.calls.commits.length;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.text()).toMatch(/^total\s+0$/m);
    expect(w.db.calls.commits.length).toBe(commits); // nothing found, no batch opened
    expect(w.text()).toMatch(/^sharedResearchSessions\s+0\s+0\s+0$/m);
    expect(w.printed.filter((l) => l.startsWith('left: '))).toEqual(['left: 0']);
  });
  it('a crash between batches (exit 1, run again), then the rerun finishes; nothing of B\'s touched', async () => {
    const w = world();
    const keep = Object.fromEntries(EVERY_B.map((p) => [p, w.db.raw(p)]));
    w.db.hooks.failCommitAt = 5;
    expect(await run(w, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.FAILED);
    expect(w.text()).toContain('Run the same command again');
    expect(w.db.paths().filter((p) => EVERY_A.includes(p)).length).toBe(EVERY_A.length - 4);
    w.db.hooks.failCommitAt = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.DONE);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    for (const [p, raw] of Object.entries(keep)) expect(w.db.raw(p), p).toEqual(raw);
    expect(w.db.calls.deletes.filter((p) => EVERY_B.includes(p))).toEqual([]);
  });
  it('a late write after the deletes: the recount finds it, the receipt names the store, exit 3', async () => {
    const w = world();
    w.db.hooks.afterCommit = (n, db) => {
      if (n === STORES.length) db.put('sharedResearchSessions/s_a_late', { userId: A, shape: 'form', createdAt: '2026-12-21T12:00:00.000Z' });
    };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toMatch(/^sharedResearchSessions\s+2\s+2\s+1$/m);
    expect(w.printed.filter((l) => l.startsWith('left: '))).toEqual(['left: sharedResearchSessions. Run the same command again.']);
  });
});

describe('the refusals: printed, exit 2, nothing deleted; no flag overrides them', () => {
  it.each([
    ['a session that is not a form', { 'sharedResearchSessions/s_a_9': { userId: A, shape: 'builder' } }, 'a session that is not a research form'],
    ['a record of another origin', { 'researchWork/rw_a_9': { userId: A, origin: 'dialogue' } }, 'a research record whose origin is not the shared research'],
    ['a document at the player\'s id whose owner is someone else', { [`playerNotices/${A}`]: { userId: B } }, 'its owner field holds someone else'],
  ])('%s', async (_, extra, line) => {
    const w = world({ seed: { ...pilotSeed(A, 'a'), ...pilotSeed(B, 'b'), ...extra } });
    const before = w.db.paths();
    expect(await run(w, [...UID, '--go', '--shadow'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(line);
    expect(w.text()).toMatch(/^REFUSED {2}/m);
    expect(w.text()).toContain('Nothing was deleted.');
    expect(w.db.calls.commits).toEqual([]);
    expect(w.bucket.calls.deletes).toEqual([]);
    expect(w.db.paths()).toEqual(before);
  });
});

describe('--shadow: the player\'s research lines on their days, deleted first', () => {
  const files = () => ({
    [file(DAY, 'a1')]: researchLine(A),
    [file(DAY, 'a2')]: researchLine(A),
    [file(DAY, 'b1')]: researchLine(B),
    [file(DAY, 'ag')]: gameLine(A, 'workshop'),
    [file('2026-12-10', 'b2')]: researchLine(B),
  });
  it('the plan lists and reads the days, names A\'s research files and counts the game\'s; deletes nothing', async () => {
    const w = world({ files: files() });
    expect(await run(w, [...UID, '--shadow'])).toBe(EXIT.DONE);
    expect(w.bucket.calls.lists).toEqual([`${SHADOW_PREFIX}${DAY}/`]);
    expect(w.bucket.calls.deletes).toEqual([]);
    const t = w.text();
    expect(t).toContain('shadow log  4 file(s) on 1 day(s), 2026-12-19 to 2026-12-19');
    expect(t).toContain('this player\'s research lines: 2 file(s) (deleted with --go)');
    expect(t).toContain(`              ${file(DAY, 'a1')}`);
    expect(t).toContain('this player\'s lines from the game: 1 file(s) (workshop 1): kept, not part of this removal');
    expect(w.records[0].body.shadow.research).toEqual([file(DAY, 'a1'), file(DAY, 'a2')]);
  });
  it('--go deletes the shadow files before any Firestore commit; only A\'s research files go; the receipt has the shadow row', async () => {
    const trace = [];
    const w = world({ files: files(), trace });
    expect(await run(w, [...UID, '--shadow', '--go'])).toBe(EXIT.DONE);
    expect(trace.slice(0, 2)).toEqual([`shadow:${file(DAY, 'a1')}`, `shadow:${file(DAY, 'a2')}`]);
    expect(trace.slice(2).every((e) => e.startsWith('commit:'))).toBe(true);
    expect(w.bucket.names()).toEqual([file('2026-12-10', 'b2'), file(DAY, 'ag'), file(DAY, 'b1')]);
    expect(w.text()).toMatch(/^shadow log \(research lines\)\s+2\s+2\s+0$/m);
    expect(w.text()).toContain('the player\'s 1 file(s) from the game on these days: kept, not part of this removal');
    expect(w.records[1].body.shadow).toEqual({ found: 2, deleted: 2, left: 0, notRead: 0, gameKept: 1 });
    expect(w.printed.filter((l) => l.startsWith('left: '))).toEqual(['left: 0']);
  });
  it('a file holding A\'s line beside B\'s: refused whole, nothing deleted anywhere', async () => {
    const w = world({ files: { ...files(), [file(DAY, 'mx')]: `${researchLine(A)}${researchLine(B)}` } });
    expect(await run(w, [...UID, '--shadow', '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(`REFUSED  ${file(DAY, 'mx')}: a shadow log file holding this player's line beside someone else's`);
    expect(w.bucket.calls.deletes).toEqual([]);
    expect(w.db.calls.commits).toEqual([]);
  });
  it('more files on the days than one sitting reads: the count printed, none read, refused', async () => {
    const many = Object.fromEntries(Array.from({ length: SHADOW_READ_MAX + 1 }, (_, i) => [file(DAY, `n${i}`), researchLine(B)]));
    const w = world({ files: many });
    expect(await run(w, [...UID, '--shadow', '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(`shadow log  ${SHADOW_READ_MAX + 1} file(s) on 1 day(s)`);
    expect(w.text()).toContain(`more than one sitting reads (${SHADOW_READ_MAX}): none was read. Split the days with --days.`);
    expect(w.bucket.calls.downloads).toEqual([]);
    expect(w.db.calls.commits).toEqual([]);
  });
  it('a file that cannot be read is kept and named in the receipt: exit 3, run again', async () => {
    const w = world({ files: files() });
    const bucket = makeShadowBucket(files(), { failDownload: [file(DAY, 'a2')] });
    expect(await run(w, [...UID, '--shadow', '--go'], { getBucket: async () => bucket })).toBe(EXIT.LEFT);
    expect(w.text()).toContain('could not be read: 1 file(s)');
    expect(w.printed.filter((l) => l.startsWith('left: '))).toEqual(['left: shadow log (1 file(s) not read). Run the same command again.']);
    expect(bucket.has(file(DAY, 'a2'))).toBe(true);
  });
  it('after the stores are gone, the days are given by hand: --days', async () => {
    const w = world({ files: files() });
    await run(w, [...UID, '--go']); // the stores first, without the shadow log
    w.printed.length = 0;
    expect(await run(w, [...UID, '--shadow'])).toBe(EXIT.DONE);
    expect(w.text()).toContain('shadow log  no days to search (no activity dates; give --days FROM..TO)');
    expect(await run(w, [...UID, '--shadow', '--days', '2026-12-19..2026-12-19', '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'b1'))).toBe(true);
  });
});

describe('no player\'s words, in anything it prints or writes', () => {
  it('across a plan, a removal with the shadow log, a refusal and a crash', async () => {
    const out = [];
    for (const [argv, setup] of [
      [UID, null],
      [[...UID, '--shadow', '--go'], null],
      [[...UID, '--go'], (w) => w.db.put('researchWork/rw_a_9', { userId: A, origin: 'dialogue', question: PLAYER_WORDS })],
      [[...UID, '--go'], (w) => { w.db.hooks.failCommitAt = 2; }],
    ]) {
      const w = world({ files: { [file(DAY, 'a1')]: researchLine(A), [file(DAY, 'ag')]: gameLine(A, 'workshop') } });
      if (setup) setup(w);
      await run(w, argv);
      out.push(w.text(), JSON.stringify(w.records));
    }
    const all = out.join('\n');
    expect(all).not.toContain(PLAYER_WORDS);
    expect(all).not.toContain('zebra');
  });
});

describe('the module: a door that reads nothing until it is run, and never at import', () => {
  const src = readFileSync(new URL('./remove-player-data.mjs', import.meta.url), 'utf8');
  const code = stripComments(src, 'remove-player-data.mjs');
  it('no shebang; no environment file, database or storage client among its static imports', () => {
    expect(src.startsWith('#!')).toBe(false);
    // every static import, a bare one (`import 'x'`) included
    const statics = [...code.matchAll(/^import\s+(?:[^;'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gms)].map((m) => m[1]);
    expect(statics).toEqual([
      'node:process', 'node:fs', 'node:path', 'node:url',
      '../api/_utils/playerRemoval/model.js', '../api/_utils/playerRemoval/firestore.js', '../api/_utils/playerRemoval/shadow.js',
    ]);
  });
  it('the environment is read in one place, for the shadow log\'s credential, by name', () => {
    expect([...code.matchAll(/process\.env\b[.\w]*/g)].map((m) => m[0])).toEqual(['process.env.GCS_CREDENTIALS']);
    expect(code).not.toMatch(/console\.(log|error|warn)\([^)]*(raw|credentials)/);
  });
  it('the uid is checked before the environment is loaded or the database opened', () => {
    const body = code.slice(code.indexOf('export async function runCommand'));
    const gate = body.indexOf('uidProblemOf(');
    expect(gate).toBeGreaterThan(0);
    expect(gate).toBeLessThan(body.indexOf('deps.loadEnv()'));
    expect(body.indexOf('deps.loadEnv()')).toBeLessThan(body.indexOf('deps.getDb()'));
  });
  it('it runs only as the entry point: the full paths compared', () => {
    const here = path.resolve('scripts', 'remove-player-data.mjs');
    const url = pathToFileURL(here).href;
    expect(isDirectRun(url, here)).toBe(true);
    expect(isDirectRun(url, path.resolve('other', 'scripts', 'remove-player-data.mjs'))).toBe(false);
    expect(isDirectRun(url, 'remove-player-data.mjs')).toBe(false);
    expect(isDirectRun(url, undefined)).toBe(false);
    expect(isDirectRun(import.meta.url.replace('.test.js', '.mjs'), process.argv[1])).toBe(false); // under the test runner
  });
  it('the plan the command prints is the one firestore.js makes', async () => {
    const w = world();
    await run(w, UID);
    const plan = await planFirestore(w.db, A);
    expect(w.records[0].body.stores.map((s) => s.paths.length)).toEqual(plan.stores.map((s) => s.found.length));
  });
});
