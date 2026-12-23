// scripts/remove-player-data.test.js
//
// The founder's command to remove one invited player's data (remove-player-data.mjs), run through runCli with a
// database double and a storage double handed in: never the real command, never an environment file, never a network.
// The arguments, the uid gate and the emulator gate before anything is read, the plan that deletes nothing, the removal
// and its receipt, the refusals, the shadow log first and searched by default, when "left: 0" may be printed, the
// checkpoint a run keeps before its first delete, a crash, a late write and a late line and the same command run again
// after each, the run on another machine (no checkpoint), the failure line, and no player's words in anything it
// prints or writes.

import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import {
  runCli, parseArgs, manifestOf, cleanOf, isDirectRun, emulatorProblemOf, shadowCredentialsOf, EXIT, USAGE, OUT_DIR, EMULATOR_VARIABLES,
  CHECKPOINT_KIND, checkpointRecordOf, CLOSE_KIND, closeRecordOf, isCheckpointFileOf, checkpointProblemOf, readCheckpointsIn, mergeWindows, checkpointOf,
} from './remove-player-data.mjs';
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
const DAYS = `${DAY}..${DAY}`;
const TARGET = 'the test double';
const file = (day, name) => `${SHADOW_PREFIX}${day}/${name}.jsonl`;
const researchLine = (uid) => shadowLine({ userId: uid, gameMode: 'shared_research', battleId: null, validationNotes: [PLAYER_WORDS] });
const gameLine = (uid, gameMode) => shadowLine({ userId: uid, gameMode, userMessage: PLAYER_WORDS });
const lastLine = (w) => w.printed.filter((l) => l.startsWith('left: '));
// the words a run prints when it is not clean, restated here so that a change to them is a change to a row
const NO_DAYS_LEFT = 'the shadow log, not searched: nothing of theirs is left to date it, and this machine holds no checkpoint of this removal (run the same command on the machine that ran this removal\'s first --go; if that cannot be done, give the days a receipt of this removal names with --days, then bring the receipts to a session)';
const BY_HAND_LINE = 'days given by hand: no session, event or checkpoint of the player\'s on this machine dates the shadow log, so no run can check these days, and this receipt never says "left: 0"';
const NONE_RAN_LINE = 'shadow log  nothing to search: no session or event of theirs while the notice was still here (now, or by the checkpoint of an earlier run), so no step of theirs ran';
const NO_SHADOW_LEFT = 'left: the shadow log, not searched (--no-shadow): run the same command again without --no-shadow (if it is refused, or cannot date the shadow log, bring the receipts to a session).';
const FROM_DB = 'their sessions and events';
const FROM_CHECKPOINT = 'the checkpoint of an earlier run on this machine';
/** Another machine: the same records written, none read back (its folder holds no checkpoint). */
const ELSEWHERE = { readCheckpoints: async () => [] };
const CHECKPOINT_A = checkpointRecordOf(A);
const CLOSE_A = closeRecordOf(A);
/** The last close a run of `w` wrote, as a later run on this machine reads it: its file and its time. */
const lastCloseOf = (w) => { const i = w.records.findLastIndex((r) => r.kind === CLOSE_A); return { path: `${OUT_DIR}/run-${i}-${CLOSE_A}.json`, at: w.records[i].body.at }; };
const closedLine = (c) => `a removal of theirs on this machine was closed at ${c.at} (${c.path}); no checkpoint kept before it dates this run`;
const closedLeft = (c) => `left: the shadow log, not searched: nothing of theirs is left to date it, and ${closedLine(c)}. If the request you are answering came before that time, that removal answered it; if after, run the same command on the machine that ran this removal's first --go, or bring the receipts to a session.`;
const byHandLeft = (days) => `the shadow log on any day outside ${days}: these days were given by hand, and no run can check them (bring the receipts to a session)`;
const TOO_BIG_WAY_ON = 'Bring this line to a session; or, to remove the stores now, run with --no-shadow and bring its receipt to a session for the shadow log.';
const receiptPartOf = (w) => w.printed.slice(w.printed.lastIndexOf('player removal: RECEIPT'));
/** A's pilot over two UTC days: a third form session on 2026-12-18, the day before pilotSeed's (review T-2). */
const TWO_DAY = { ...pilotSeed(A, 'a'), 'sharedResearchSessions/s_a_3': { userId: A, shape: 'form', createdAt: '2026-12-18T10:00:00.000Z', updatedAt: '2026-12-18T11:00:00.000Z' }, ...pilotSeed(B, 'b') };
const TWO_DAYS = '2026-12-18..2026-12-19';
const EVENTS = Object.keys(pilotSeed(A, 'a')).find((p) => p.endsWith('/ev_a_1')).split('/')[0];
/** The anchor: the stores that date the shadow log, deleted last; pilotSeed fills every store, one batch each. */
const ANCHOR_HELD = `${STORES.filter((s) => ['events', 'sessions'].includes(s.key)).map((s) => s.label).join(' and ')}, kept so that the same command run again still dates the shadow log`;
const BEFORE_ANCHOR = STORES.length - 2;
/** An activity longer than one run's days: a session a year and more before pilotSeed's. */
const TOO_LONG = { ...pilotSeed(A, 'a'), 'sharedResearchSessions/s_a_old': { userId: A, shape: 'form', createdAt: '2025-11-01T10:00:00.000Z', updatedAt: '2025-11-01T10:00:00.000Z' } };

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
    target: TARGET,
    now: () => `2026-12-21T12:00:0${(tick += 1) % 10}.000Z`,
    print: (s) => printed.push(String(s)),
    writeRecord: vi.fn((kind, body) => { records.push({ kind, body: JSON.parse(JSON.stringify(body)) }); return `${OUT_DIR}/run-${kind}.json`; }),
    // this machine's folder: the checkpoints the runs above wrote for that uid, read back by their name (the kind)
    readCheckpoints: vi.fn(async (uid) => records.map((r, i) => ({ ...r, i })).filter((r) => r.kind === checkpointRecordOf(uid) || r.kind === closeRecordOf(uid)).map((r) => ({ path: `${OUT_DIR}/run-${r.i}-${r.kind}.json`, body: r.body }))),
  };
  const text = () => printed.join('\n');
  return { db, bucket, printed, records, deps, text };
}
const checkpointsOf = (w) => w.records.filter((r) => r.kind === CHECKPOINT_A).map((r) => r.body);
const closesOf = (w) => w.records.filter((r) => r.kind === CLOSE_A).map((r) => r.body);
const run = (w, argv, extra = {}) => runCli(argv, { ...w.deps, ...extra });
const UID = ['--uid', A, '--confirm-uid', A];
const receiptOf = (w) => w.records.findLast((r) => r.kind === 'receipt').body;

describe('the arguments', () => {
  it('the known flags, each once', () => {
    expect(parseArgs([...UID])).toMatchObject({ uid: A, confirmUid: A, go: false, noShadow: false, days: null, help: false });
    expect(parseArgs([...UID, '--go', '--days', '2026-12-18..2026-12-19'])).toMatchObject({ go: true, noShadow: false, daysList: ['2026-12-18', '2026-12-19'] });
    expect(parseArgs([...UID, '--go', '--no-shadow'])).toMatchObject({ go: true, noShadow: true });
    expect(parseArgs(['-h']).help).toBe(true);
  });
  it.each([
    ['an unknown flag', [...UID, '--force'], /^unknown argument "--force"$/],
    ['the retired --shadow', [...UID, '--shadow'], /^unknown argument "--shadow"$/],
    ['a flag twice', [...UID, '--go', '--go'], /^--go is given twice$/],
    ['the uid twice', ['--uid', A, '--uid', A, '--confirm-uid', A], /^--uid is given twice$/],
    ['a flag without its value', ['--uid', '--confirm-uid', A], /^--uid needs a value$/],
    ['a value at the end', ['--uid'], /^--uid needs a value$/],
    ['--days with --no-shadow', [...UID, '--no-shadow', '--days', '2026-12-18..2026-12-19'], /leave out --no-shadow/],
    ['--days that are not days', [...UID, '--days', 'last week'], /^days: give two UTC days/],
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
    expect(w.deps.readCheckpoints).not.toHaveBeenCalled();
    expect(w.db.paths()).toEqual(before);
  });
});

describe('the emulator gate: the live run never reads an emulator (review P-2)', () => {
  it('emulatorProblemOf names each setting by name, never its value', () => {
    expect(EMULATOR_VARIABLES).toEqual(['FIRESTORE_EMULATOR_HOST', 'STORAGE_EMULATOR_HOST']);
    expect(emulatorProblemOf({})).toBeNull();
    expect(emulatorProblemOf({ FIRESTORE_EMULATOR_HOST: '', STORAGE_EMULATOR_HOST: '  ' })).toBeNull();
    const one = emulatorProblemOf({ FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' });
    expect(one).toMatch(/^FIRESTORE_EMULATOR_HOST is set \(the value is not printed\): this command removes live data only/);
    expect(one).not.toContain('127.0.0.1');
    expect(emulatorProblemOf({ FIRESTORE_EMULATOR_HOST: 'h:1', STORAGE_EMULATOR_HOST: 'h:2' })).toMatch(/^FIRESTORE_EMULATOR_HOST and STORAGE_EMULATOR_HOST are set/);
  });
  it('a problem refuses after the environment is loaded and before the database or the bucket is opened', async () => {
    const w = world();
    expect(await run(w, [...UID, '--go'], { targetProblem: () => 'FIRESTORE_EMULATOR_HOST is set (the value is not printed): x' })).toBe(EXIT.REFUSED);
    expect(w.printed).toEqual(['REFUSED  FIRESTORE_EMULATOR_HOST is set (the value is not printed): x. Nothing was read.']);
    expect(w.deps.loadEnv).toHaveBeenCalledTimes(1);
    expect(w.deps.getDb).not.toHaveBeenCalled();
    expect(w.deps.getBucket).not.toHaveBeenCalled();
    expect(w.deps.writeRecord).not.toHaveBeenCalled();
    expect(w.deps.readCheckpoints).not.toHaveBeenCalled();
  });
  it('the plan and the receipt name the database they read', async () => {
    const w = world();
    await run(w, [...UID, '--go']);
    expect(w.printed.filter((l) => l.startsWith('database    '))).toEqual([`database    ${TARGET}`, `database    ${TARGET}`]);
    expect(w.records.filter((r) => r.kind !== CHECKPOINT_A && r.kind !== CLOSE_A).map((r) => r.body.target)).toEqual([TARGET, TARGET]);
  });
});

describe('the plan: it reads, prints a row per store and the shadow log, writes a manifest of paths, and deletes nothing', () => {
  it('one row per store with its count, the activity, the shadow log searched by default, the manifest; exit 0, nothing deleted', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    const before = w.db.paths();
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.db.paths()).toEqual(before);
    expect(w.bucket.calls.deletes).toEqual([]);
    const t = w.text();
    expect(t).toContain('player removal: PLAN (nothing is deleted)');
    for (const s of STORES) expect(t).toMatch(new RegExp(`^${s.label.replace(/[{}/]/g, '\\$&')}\\s+\\d+$`, 'm'));
    expect(t).toMatch(/^total\s+22$/m);
    expect(t).not.toContain('NOTHING FOUND');
    expect(t).toContain(`activity    first 2026-12-19T09:30:00.000Z, last 2026-12-19T16:00:00.000Z (from ${FROM_DB})`);
    expect(t).toContain(`shadow log  1 file(s) on 1 day(s), ${DAYS}`);
    expect(t).toContain('this player\'s research lines: 1 file(s) (deleted with --go)');
    expect(t).toContain(`manifest    ${OUT_DIR}/run-plan-manifest.json`);
    expect(t).toContain('PLAN ONLY: nothing was deleted. To delete, run the same command with --go.');
    expect(w.bucket.calls.lists).toEqual([`${SHADOW_PREFIX}${DAY}/`]);
  });
  it('the manifest: paths and file names only, every one of A\'s and none of B\'s; no field\'s value', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A), [file(DAY, 'b1')]: researchLine(B) } });
    await run(w, UID);
    expect(w.records.map((r) => r.kind)).toEqual(['plan-manifest']);
    const m = w.records[0].body;
    expect(Object.keys(m).sort()).toEqual(['activity', 'anomalies', 'at', 'checkpoints', 'closed', 'kind', 'mode', 'shadow', 'stores', 'target', 'uid']);
    expect(m.stores.flatMap((s) => s.paths).sort()).toEqual(EVERY_A);
    for (const s of m.stores) expect(Object.keys(s).sort()).toEqual(['paths', 'store']);
    expect(m.checkpoints).toEqual([]);
    expect(m.closed).toBeNull();
    expect(m.shadow).toMatchObject({ mode: 'searched', activityFrom: 'database', days: DAYS, activityDays: DAYS, covers: true, listed: 2, research: [file(DAY, 'a1')] });
    const json = JSON.stringify(m);
    for (const p of EVERY_B) expect(json).not.toContain(p);
    expect(json).not.toContain(file(DAY, 'b1'));
    for (const value of [PLAYER_WORDS, 'following', 'settled', '1200', 'paid_calls_stopped']) expect(json).not.toContain(value);
  });
  it('manifestOf keeps nothing but paths, names, codes and dates, whatever a plan entry carries', () => {
    const plan = { stores: [{ label: 'x', found: [{ path: 'x/1', ref: { secret: PLAYER_WORDS }, owner: A, updateTime: { v: 1 } }] }], anomalies: [], window: null };
    const part = { mode: 'searched', activityDays: [], days: [DAY], covers: true, shadow: { listed: 1, overCap: false, research: [{ name: 'f', file: { secret: PLAYER_WORDS } }], game: [], mixed: [], unreadable: [] } };
    for (const p of [part, null]) expect(JSON.stringify(manifestOf({ uid: A, at: 't', mode: 'plan', target: 'x', plan, part: p }))).not.toContain(PLAYER_WORDS);
  });
  it('an id with nothing anywhere: NOTHING FOUND, and no "left: 0" from a removal of nothing (review R-3)', async () => {
    const Z = 'Zz0PlayerNobodyyyyyyyyyyyyy3';
    const w = world();
    expect(await run(w, ['--uid', Z, '--confirm-uid', Z])).toBe(EXIT.DONE);
    expect(w.text()).toMatch(/^total\s+0$/m);
    expect(w.text()).toContain('NOTHING FOUND for this id in any store.');
    expect(w.text()).toContain('On a first run, stop: the id is wrong, or this is not the live database.');
    w.printed.length = 0;
    expect(await run(w, ['--uid', Z, '--confirm-uid', Z, '--go'])).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual([`left: ${NO_DAYS_LEFT}.`]);
  });
});

describe('the notice: accepted before anything else, so a first plan without it is the wrong id or the wrong database (review R-3)', () => {
  it('documents but no notice: the plan says NO NOTICE and how to read it; with the notice, it says nothing', async () => {
    const seed = pilotSeed(A, 'a');
    delete seed[`playerNotices/${A}`];
    const w = world({ seed });
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.text()).toContain('NO NOTICE for this id: an invited player accepts it before anything else is written. After an earlier removal of it, that is expected. On a first run, stop: the id is wrong, or this is not the live database.');
    expect(w.text()).not.toContain('NOTHING FOUND');
    const ok = world();
    await run(ok, UID);
    expect(ok.text()).not.toContain('NO NOTICE');
  });
  it('after a crash that deleted the notice first, the rerun says NO NOTICE and finishes', async () => {
    const w = world();
    w.db.hooks.failCommitAt = 2;
    expect(await run(w, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.FAILED);
    expect(w.db.has(`playerNotices/${A}`)).toBe(false);
    w.db.hooks.failCommitAt = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.text()).toContain('NO NOTICE for this id');
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a --go run says at its head that the deletes follow the plan; a plan says nothing is deleted', async () => {
    const w = world();
    await run(w, UID);
    expect(w.printed[0]).toBe('player removal: PLAN (nothing is deleted)');
    w.printed.length = 0;
    await run(w, [...UID, '--go']);
    expect(w.printed[0]).toBe('player removal: PLAN for --go (the deletes follow it)');
    expect(w.text()).not.toContain('PLAN (nothing is deleted)');
  });
});

describe('--go: deletes what a fresh plan finds, counts again, and prints a receipt', () => {
  it('every document of A\'s gone, B\'s and the app-wide counter the same; found, deleted and left per store; the shadow log\'s row and days; left: 0', async () => {
    const w = world();
    const keep = Object.fromEntries([...EVERY_B, 'sharedResearchQuota/_global'].map((p) => [p, w.db.raw(p)]));
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    for (const [p, raw] of Object.entries(keep)) expect(w.db.raw(p), p).toEqual(raw);
    const t = w.text();
    expect(t).toContain('player removal: RECEIPT');
    expect(t).toMatch(/^playerSpend\/\{uid\}\/ops\s+2\s+2\s+0$/m);
    expect(t).toMatch(/^sharedResearchSessions\s+2\s+2\s+0$/m);
    expect(t).toMatch(/^shadow log \(research lines\)\s+0\s+0\s+0$/m);
    expect(t).toContain(`shadow days ${DAYS}`);
    expect(t).toContain('playerSpend: deleting the player\'s ledger resets their month');
    expect(t).toMatch(/^started {5}2026-12-21T/m);
    expect(t).toMatch(/^ended {7}2026-12-21T/m);
    expect(lastLine(w)).toEqual(['left: 0']);
    expect(w.records.map((r) => r.kind)).toEqual(['go-manifest', CHECKPOINT_A, 'receipt', CLOSE_A]);
    const receipt = receiptOf(w);
    expect(receipt.rows.every((r) => r.found === r.deleted && r.left === 0)).toBe(true);
    expect(receipt.rows.reduce((n, r) => n + r.deleted, 0)).toBe(EVERY_A.length);
    expect(receipt).toMatchObject({ left: 0, storesKept: false, checkpoint: `${OUT_DIR}/run-${CHECKPOINT_A}.json`, activity: { first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' } });
    expect(receipt.shadow).toEqual({ mode: 'searched', activityFrom: 'database', days: DAYS, activityDays: DAYS, covers: true, byHand: false, found: 0, deleted: 0, left: 0, late: 0, gameKept: 0 });
    // the checkpoint: the window the plan read, the uid and the time; nothing else
    expect(checkpointsOf(w)).toEqual([{ kind: CHECKPOINT_KIND, uid: A, at: receipt.startedAt, window: { first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' }, noneRan: false }]);
    expect(receiptPartOf(w)).toContain(`checkpoint  ${OUT_DIR}/run-${CHECKPOINT_A}.json (keep this folder: the same command run again reads the player's days from it)`);
    // the close: written after the receipt, before "left: 0" is printed; the uid, the time and the receipt's file
    expect(closesOf(w)).toEqual([{ kind: CLOSE_KIND, uid: A, at: receipt.endedAt, receipt: `${OUT_DIR}/run-receipt.json` }]);
    expect(receiptPartOf(w)).toContain(`closed      ${OUT_DIR}/run-${CLOSE_A}.json (this removal is closed on this machine: a later run finds 0 and names this file)`);
    expect(receiptPartOf(w).indexOf(`closed      ${OUT_DIR}/run-${CLOSE_A}.json (this removal is closed on this machine: a later run finds 0 and names this file)`)).toBeLessThan(receiptPartOf(w).indexOf('left: 0'));
  });
  it('safe to run twice: after the close, the same command again finds 0, deletes nothing, names the close and never says "left: 0" (the build prompt\'s line 44: "says found 0"; refuter K)', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    const commits = w.db.calls.commits.length;
    const close = lastCloseOf(w);
    const records = w.records.length;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.db.calls.commits.length).toBe(commits); // nothing found, no batch opened
    expect(w.bucket.calls.deletes).toEqual([file(DAY, 'a1')]); // the first run's only
    expect(w.text()).toMatch(/^total\s+0$/m);
    expect(w.text()).toContain('NOTHING FOUND for this id in any store. After an earlier removal of it, that is expected.');
    expect(w.printed).toContain(`closed      ${closedLine(close)}`);
    expect(w.text()).toContain('activity    none found in the sessions, the event record or a checkpoint on this machine since that close');
    expect(w.text()).toContain('shadow log  not searched: no activity dates, no checkpoint on this machine since the close above, and no --days');
    expect(w.text()).not.toContain(FROM_CHECKPOINT);
    expect(lastLine(w)).toEqual([closedLeft(close)]);
    // it keeps no checkpoint and writes no close of its own: only its manifest and its receipt
    expect(w.records.slice(records).map((r) => r.kind)).toEqual(['go-manifest', 'receipt']);
    const manifest = w.records.filter((r) => r.kind === 'go-manifest').at(-1).body;
    expect(manifest).toMatchObject({ checkpoints: [], closed: close.path });
  });
  it('on another machine (no checkpoint): the second run finds 0 and, with nothing left to date the shadow log, never says "left: 0"; days by hand neither (review T-1)', async () => {
    const w = world();
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(lastLine(w)).toEqual(['left: 0']); // the first receipt is the record
    const days = receiptOf(w).shadow.days;
    expect(days).toBe(DAYS);
    const commits = w.db.calls.commits.length;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'], ELSEWHERE)).toBe(EXIT.LEFT); // no activity dates and no checkpoint
    expect(w.text()).toMatch(/^total\s+0$/m);
    expect(w.text()).toContain('activity    none found in the sessions, the event record or a checkpoint on this machine');
    expect(w.text()).toContain('shadow log  not searched: no activity dates, no checkpoint on this machine and no --days (an earlier receipt or manifest names the days)');
    expect(w.text()).toMatch(/^sharedResearchSessions\s+0\s+0\s+0$/m);
    expect(receiptPartOf(w)).toContain(`${'shadow log'.padEnd(34)}  not searched (no days)`);
    expect(lastLine(w)).toEqual([`left: ${NO_DAYS_LEFT}.`]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--days', days, '--go'], ELSEWHERE)).toBe(EXIT.LEFT);
    expect(w.db.calls.commits.length).toBe(commits); // nothing found, no batch opened
    expect(w.text()).toContain(BY_HAND_LINE);
    // the receipt itself names them, under its shadow days, not only the plan above it
    const receiptPart = receiptPartOf(w);
    expect(receiptPart[receiptPart.findIndex((l) => l.startsWith('shadow days ')) + 1]).toBe(`            ${BY_HAND_LINE}`);
    expect(receiptPart).toContain(`shadow days ${days}`);
    expect(receiptOf(w).shadow).toMatchObject({ mode: 'searched', days, byHand: true, covers: false });
    expect(receiptOf(w)).toMatchObject({ storesKept: false, left: [byHandLeft(days)] });
    expect(lastLine(w)).toEqual([`left: ${byHandLeft(days)}.`]);
  });
  it('a crash between batches (exit 1, run again), then the rerun finishes; nothing of B\'s touched', async () => {
    const w = world();
    const keep = Object.fromEntries(EVERY_B.map((p) => [p, w.db.raw(p)]));
    w.db.hooks.failCommitAt = 5;
    expect(await run(w, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.FAILED);
    expect(w.text()).toContain('Some documents or files may already be deleted. Run the same command again');
    expect(w.db.paths().filter((p) => EVERY_A.includes(p)).length).toBe(EVERY_A.length - 4);
    w.db.hooks.failCommitAt = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.DONE);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    for (const [p, raw] of Object.entries(keep)) expect(w.db.raw(p), p).toEqual(raw);
    expect(w.db.calls.deletes.filter((p) => EVERY_B.includes(p))).toEqual([]);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a late write to the ledger before the sessions and the events go: they are kept, and the same command again finishes (the build prompt: a second run after a late write finishes the job)', async () => {
    const w = world();
    const ledger = pilotSeed(A, 'a')[`playerSpend/${A}`];
    w.db.hooks.afterCommit = (n, db) => { if (n === BEFORE_ANCHOR) db.put(`playerSpend/${A}`, { ...ledger, spentMicros: 1300 }); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.db.has(`playerNotices/${A}`)).toBe(false);
    expect(w.db.paths().filter((p) => p.startsWith('sharedResearchSessions/s_a_') || p.startsWith(`${EVENTS}/ev_a_`)).length).toBe(4);
    expect(lastLine(w)).toEqual([`left: playerSpend. Run the same command again; ${ANCHOR_HELD}.`]);
    expect(receiptOf(w)).toMatchObject({ anchorKept: true, storesKept: false });
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a late write after the deletes: the recount finds it, the receipt names the store, exit 3', async () => {
    const w = world();
    w.db.hooks.afterCommit = (n, db) => {
      if (n === STORES.length) db.put('sharedResearchSessions/s_a_late', { userId: A, shape: 'form', createdAt: '2026-12-21T12:00:00.000Z' });
    };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toMatch(/^sharedResearchSessions\s+2\s+2\s+1$/m);
    expect(lastLine(w)).toEqual(['left: sharedResearchSessions. Run the same command again.']);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.text()).toContain(`(from ${FROM_DB}, and the checkpoint of an earlier run on this machine)`);
    expect(w.db.has('sharedResearchSessions/s_a_late')).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
});

describe('the refusals: printed, exit 2, nothing deleted; no flag overrides them', () => {
  it.each([
    ['a session that is not a form', { 'sharedResearchSessions/s_a_9': { userId: A, shape: 'builder' } }, 'a session that is not a research form'],
    ['a record of another origin', { 'researchWork/rw_a_9': { userId: A, origin: 'dialogue' } }, 'a research record whose origin is not the shared research'],
    ['a document at the player\'s id whose owner is someone else', { [`playerNotices/${A}`]: { userId: B } }, 'its owner field holds someone else'],
  ])('%s', async (_, extra, line) => {
    const w = world({ seed: { ...pilotSeed(A, 'a'), ...pilotSeed(B, 'b'), ...extra }, files: { [file(DAY, 'a1')]: researchLine(A) } });
    const before = w.db.paths();
    for (const argv of [[...UID, '--go'], [...UID, '--go', '--no-shadow']]) {
      w.printed.length = 0;
      expect(await run(w, argv)).toBe(EXIT.REFUSED);
      expect(w.text()).toContain(line);
      expect(w.text()).toMatch(/^REFUSED {2}/m);
      expect(w.text()).toContain('Nothing was deleted.');
    }
    expect(w.db.calls.commits).toEqual([]);
    expect(w.bucket.calls.deletes).toEqual([]);
    expect(w.db.paths()).toEqual(before);
  });
});

describe('the shadow log: searched by default on the player\'s days, deleted first; "left: 0" only after a search that covers them', () => {
  const files = () => ({
    [file(DAY, 'a1')]: researchLine(A),
    [file(DAY, 'a2')]: researchLine(A),
    [file(DAY, 'b1')]: researchLine(B),
    [file(DAY, 'ag')]: gameLine(A, 'workshop'),
    [file('2026-12-10', 'b2')]: researchLine(B),
    [file('2026-12-18', 'a0')]: researchLine(A),
  });
  it('the plan lists and reads the days, names A\'s research files and counts the game\'s; deletes nothing', async () => {
    const w = world({ files: files() });
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.bucket.calls.lists).toEqual([`${SHADOW_PREFIX}${DAY}/`]);
    expect(w.bucket.calls.deletes).toEqual([]);
    const t = w.text();
    expect(t).toContain(`shadow log  4 file(s) on 1 day(s), ${DAYS}`);
    expect(t).toContain('this player\'s research lines: 2 file(s) (deleted with --go)');
    expect(t).toContain(`              ${file(DAY, 'a1')}`);
    expect(t).toContain('this player\'s lines from the game on these days: 1 file(s) (workshop 1): kept, not part of this removal');
    expect(w.records[0].body.shadow.research).toEqual([file(DAY, 'a1'), file(DAY, 'a2')]);
  });
  it('--go deletes the shadow files before any Firestore commit; only A\'s research files on the days go; the receipt has the shadow row', async () => {
    const trace = [];
    const w = world({ files: files(), trace });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(trace.slice(0, 2)).toEqual([`shadow:${file(DAY, 'a1')}`, `shadow:${file(DAY, 'a2')}`]);
    expect(trace.slice(2).every((e) => e.startsWith('commit:'))).toBe(true);
    expect(w.bucket.names()).toEqual([file('2026-12-10', 'b2'), file('2026-12-18', 'a0'), file(DAY, 'ag'), file(DAY, 'b1')]);
    expect(w.text()).toMatch(/^shadow log \(research lines\)\s+2\s+2\s+0$/m);
    expect(w.text()).toContain('the player\'s 1 file(s) from the game on these days: kept, not part of this removal');
    expect(receiptOf(w).shadow).toEqual({ mode: 'searched', activityFrom: 'database', days: DAYS, activityDays: DAYS, covers: true, byHand: false, found: 2, deleted: 2, left: 0, late: 0, gameKept: 1 });
    expect(w.text()).not.toContain('days given by hand');
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a file holding A\'s line beside B\'s: refused whole, nothing deleted anywhere', async () => {
    const w = world({ files: { ...files(), [file(DAY, 'mx')]: `${researchLine(A)}${researchLine(B)}` } });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(`REFUSED  ${file(DAY, 'mx')}: a shadow log file holding this player's line beside someone else's`);
    expect(w.bucket.calls.deletes).toEqual([]);
    expect(w.db.calls.commits).toEqual([]);
  });
  it('a file that cannot be read: refused whole, nothing deleted; read again, the removal finishes (review S-1)', async () => {
    const w = world({ files: files() });
    const failing = makeShadowBucket(files(), { failDownload: [file(DAY, 'a2')] });
    for (const argv of [UID, [...UID, '--go']]) {
      w.printed.length = 0;
      expect(await run(w, argv, { getBucket: async () => failing })).toBe(EXIT.REFUSED);
      expect(w.text()).toContain(`REFUSED  ${file(DAY, 'a2')}: a shadow log file that could not be read.`);
      expect(w.text()).toContain('Nothing was deleted.');
    }
    expect(failing.calls.deletes).toEqual([]);
    expect(w.db.calls.commits).toEqual([]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a2'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('more files on the days than one sitting reads: the count and the files per day printed, none read, refused', async () => {
    const many = Object.fromEntries(Array.from({ length: SHADOW_READ_MAX + 1 }, (_, i) => [file(DAY, `n${i}`), researchLine(B)]));
    const w = world({ files: many });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(`shadow log  ${SHADOW_READ_MAX + 1} file(s) on 1 day(s)`);
    expect(w.text()).toContain(`more than one sitting reads (${SHADOW_READ_MAX}): none was read. Files per day:`);
    expect(w.text()).toContain(`              ${DAY}  ${SHADOW_READ_MAX + 1}`);
    expect(w.text()).toContain(`none was read (the files per day are above). ${TOO_BIG_WAY_ON}`);
    expect(w.text()).not.toMatch(/in parts/);
    expect(w.bucket.calls.downloads).toEqual([]);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.records[0].body.shadow.perDay).toEqual({ [DAY]: SHADOW_READ_MAX + 1 });
  });
  it('--no-shadow removes the stores and never says "left: 0"; the same command without --no-shadow then searches the checkpoint\'s days and finishes (review S-2, refuter N)', async () => {
    const w = world({ files: files() });
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    expect(w.deps.getBucket).not.toHaveBeenCalled();
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    expect(w.text()).toContain(`shadow log  not searched (--no-shadow): the player's days are ${DAYS}`);
    expect(receiptPartOf(w)).toContain(`${'shadow log'.padEnd(34)}  not searched (--no-shadow)`);
    expect(receiptPartOf(w)).toContain(`shadow days ${DAYS} (the player's activity)`);
    expect(lastLine(w)).toEqual([NO_SHADOW_LEFT]);
    expect(receiptOf(w)).toMatchObject({ shadow: { mode: 'skipped', activityDays: DAYS, found: 0 }, left: [expect.stringContaining('the shadow log, not searched')] });
    expect(checkpointsOf(w)).toEqual([expect.objectContaining({ window: { first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' }, noneRan: false })]);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(true);
    w.printed.length = 0;
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.text()).toContain(`shadow log  4 file(s) on 1 day(s), ${DAYS}`);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'a2'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'b1'))).toBe(true);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('--no-shadow, then on another machine: --days deletes its lines and is not "left: 0" (review S-2, T-1)', async () => {
    const w = world({ files: files() });
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    w.printed.length = 0;
    expect(await run(w, UID, ELSEWHERE)).toBe(EXIT.DONE);
    expect(w.text()).toContain('shadow log  not searched: no activity dates, no checkpoint on this machine and no --days (an earlier receipt or manifest names the days)');
    w.printed.length = 0;
    expect(await run(w, [...UID, '--days', DAYS, '--go'], ELSEWHERE)).toBe(EXIT.LEFT);
    expect(w.text()).toContain(BY_HAND_LINE);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'b1'))).toBe(true);
    expect(lastLine(w)).toEqual([`left: ${byHandLeft(DAYS)}.`]);
  });
  const overCap = () => {
    const per = Math.floor(SHADOW_READ_MAX / 2) + 1;
    const many = {};
    for (const day of ['2026-12-18', DAY]) for (let i = 0; i < per - 1; i += 1) many[file(day, `n${i}`)] = researchLine(B);
    many[file('2026-12-18', 'a0')] = researchLine(A);
    many[file(DAY, 'a1')] = researchLine(A);
    return world({ seed: TWO_DAY, files: many });
  };
  it('over the cap, then --no-shadow, then one of the player\'s days by hand: the checkpoint\'s days are not covered, so never "left: 0" while a line is left (review T-1)', async () => {
    const w = overCap();
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    expect(lastLine(w).at(-1)).toBe(NO_SHADOW_LEFT);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    // the stores are gone: --no-shadow has nothing left to remove, so the refusal offers a session only
    expect(w.printed.filter((l) => l.startsWith('REFUSED  the shadow log:'))).toEqual([expect.stringMatching(/none was read \(the files per day are above\)\. Bring this line to a session\.$/)]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--days', '2026-12-18..2026-12-18', '--go'])).toBe(EXIT.LEFT);
    expect(w.bucket.has(file('2026-12-18', 'a0'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(true);
    expect(lastLine(w)).toEqual([`left: the stores, kept until the shadow log is searched on every one of the player's days (${TWO_DAYS}).`]);
    expect(receiptOf(w).left).not.toBe(0);
  });
  it('the same on another machine: days by hand, never "left: 0" while a line is left (review T-1)', async () => {
    const w = overCap();
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--days', TWO_DAYS, '--go'], ELSEWHERE)).toBe(EXIT.REFUSED);
    expect(w.printed.filter((l) => l.startsWith('REFUSED  the shadow log:'))).toEqual([expect.stringMatching(/none was read \(the files per day are above\)\. Bring this line to a session\.$/)]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--days', '2026-12-18..2026-12-18', '--go'], ELSEWHERE)).toBe(EXIT.LEFT);
    expect(w.bucket.has(file('2026-12-18', 'a0'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(true);
    expect(lastLine(w)).toEqual([`left: ${byHandLeft('2026-12-18..2026-12-18')}.`]);
  });
  it('over the cap while the stores are still there: the refusal offers --no-shadow as well as a session', async () => {
    const w = overCap();
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(`none was read (the files per day are above). ${TOO_BIG_WAY_ON}`);
  });
  it('a player who accepted the notice and ran no step: nothing to search in the shadow log, and left: 0; the same command again, the same', async () => {
    const w = world({ seed: { [`playerNotices/${A}`]: pilotSeed(A, 'a')[`playerNotices/${A}`], ...pilotSeed(B, 'b') }, files: files() });
    expect(await run(w, UID)).toBe(EXIT.DONE);
    expect(w.text()).toContain('activity    none found in the sessions, the event record or a checkpoint on this machine');
    expect(w.text()).toContain(NONE_RAN_LINE);
    expect(w.text()).not.toMatch(/NOTHING FOUND|NO NOTICE/);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.deps.getBucket).not.toHaveBeenCalled();
    expect(w.db.has(`playerNotices/${A}`)).toBe(false);
    expect(receiptOf(w).shadow).toMatchObject({ mode: 'none-ran', covers: false, found: 0 });
    expect(receiptPartOf(w)).toContain(NONE_RAN_LINE);
    expect(checkpointsOf(w)).toEqual([expect.objectContaining({ window: null, noneRan: true })]);
    expect(lastLine(w)).toEqual(['left: 0']);
    expect(closesOf(w)).toHaveLength(1);
    // the notice is gone now and the removal closed: its "no step ran" checkpoint no longer counts, and the second run
    // finds 0 and names the close (the build prompt's line 44: "says found 0"; refuter K)
    const close = lastCloseOf(w);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toContain('NOTHING FOUND');
    expect(w.text()).not.toContain(NONE_RAN_LINE);
    expect(lastLine(w)).toEqual([closedLeft(close)]);
  });
  it('a crash in that run after the notice went: the checkpoint keeps "no step ran", and the same command again finishes', async () => {
    const w = world({ seed: { [`playerNotices/${A}`]: pilotSeed(A, 'a')[`playerNotices/${A}`], [`playerSpend/${A}`]: pilotSeed(A, 'a')[`playerSpend/${A}`], ...pilotSeed(B, 'b') } });
    w.db.hooks.failCommitAt = 2;
    expect(await run(w, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.FAILED);
    expect(w.db.has(`playerNotices/${A}`)).toBe(false);
    expect(w.db.has(`playerSpend/${A}`)).toBe(true);
    w.db.hooks.failCommitAt = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.text()).toContain(NONE_RAN_LINE);
    expect(w.db.has(`playerSpend/${A}`)).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
    // on another machine the same rerun cannot know that no step ran
    const elsewhere = world({ seed: { [`playerSpend/${A}`]: pilotSeed(A, 'a')[`playerSpend/${A}`] } });
    expect(await run(elsewhere, [...UID, '--go'], ELSEWHERE)).toBe(EXIT.LEFT);
    expect(lastLine(elsewhere)).toEqual([`left: ${NO_DAYS_LEFT}.`]);
  });
  it('the same player with --days: refused, nothing deleted; it says what it read, never what the shadow log holds (refuter N)', async () => {
    const w = world({ seed: { [`playerNotices/${A}`]: pilotSeed(A, 'a')[`playerNotices/${A}`], ...pilotSeed(B, 'b') }, files: files() });
    expect(await run(w, [...UID, '--days', DAYS, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain('REFUSED  --days: no session, event or checkpoint of theirs dates the shadow log, and the notice is still here, so this run reads them as a player who ran no step. If an earlier receipt of theirs names shadow days, bring it to a session; otherwise run the same command without --days.');
    expect(w.text()).not.toContain('holds nothing of theirs');
    expect(w.deps.getBucket).not.toHaveBeenCalled();
    expect(w.db.calls.commits).toEqual([]);
    // the notice gone in a run that failed, its open checkpoint saying no step had run: the same refusal, worded for it
    const crashed = world({ seed: { [`playerNotices/${A}`]: pilotSeed(A, 'a')[`playerNotices/${A}`], [`playerSpend/${A}`]: pilotSeed(A, 'a')[`playerSpend/${A}`], ...pilotSeed(B, 'b') }, files: files() });
    crashed.db.hooks.failCommitAt = 2;
    expect(await run(crashed, [...UID, '--go'], { batchSize: 1 })).toBe(EXIT.FAILED);
    crashed.db.hooks.failCommitAt = null;
    crashed.printed.length = 0;
    expect(await run(crashed, [...UID, '--days', DAYS, '--go'])).toBe(EXIT.REFUSED);
    expect(crashed.text()).toContain('and the checkpoint of an earlier run says no step of theirs had run, so this run reads them as a player who ran no step.');
    expect(crashed.deps.getBucket).not.toHaveBeenCalled();
  });
  it('a session or an event of theirs with no date: refused, with or without --days, and with --no-shadow; the days cannot be read (review T-5; refuter K: K-2)', async () => {
    for (const [seed, n] of [
      [{ ...pilotSeed(A, 'a'), 'sharedResearchSessions/s_a_9': { userId: A, shape: 'form' } }, 1],
      [{ ...pilotSeed(A, 'a'), [`${EVENTS}/ev_a_9`]: { userId: A }, [`${EVENTS}/ev_a_8`]: { userId: A, at: 'not a time' } }, 2],
      // the notice and one session, undated: not "no step ran" (review T-5's sequence)
      [{ [`playerNotices/${A}`]: pilotSeed(A, 'a')[`playerNotices/${A}`], 'sharedResearchSessions/s_a_9': { userId: A, shape: 'form', createdAt: 'yesterday' } }, 1],
    ]) {
      for (const argv of [[...UID, '--go'], [...UID, '--days', DAYS, '--go'], [...UID, '--no-shadow', '--go']]) {
        const w = world({ seed, files: files() });
        expect(await run(w, argv)).toBe(EXIT.REFUSED);
        expect(checkpointsOf(w)).toEqual([]);
        expect(w.text()).toContain(`shadow log  not searched: ${n} session(s) or event(s) of theirs carry no date`);
        expect(w.text()).toContain(`REFUSED  the shadow log: ${n} session(s) or event(s) of theirs carry no date, so the days to search cannot be read. Bring this line to a session.`);
        expect(w.deps.getBucket).not.toHaveBeenCalled();
        expect(w.db.calls.commits).toEqual([]);
      }
    }
  });
  it('once the notice is gone, no activity is not proof: without --days the shadow log is not searched and it is not left: 0', async () => {
    const w = world({ seed: { [`playerSpend/${A}`]: pilotSeed(A, 'a')[`playerSpend/${A}`] }, files: files() });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toContain('NO NOTICE for this id');
    expect(lastLine(w)).toEqual([`left: ${NO_DAYS_LEFT}.`]);
  });
  it('--days that do not cover the player\'s activity: their files on those days go, the stores are kept, and it is not "left: 0"', async () => {
    const w = world({ files: files() });
    const before = w.db.paths();
    expect(await run(w, [...UID, '--days', '2026-12-18..2026-12-18', '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toContain(`these days do not cover the player's activity (${DAYS}): the stores are kept in this run`);
    expect(w.bucket.has(file('2026-12-18', 'a0'))).toBe(false);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(true);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.db.paths()).toEqual(before);
    expect(lastLine(w)).toEqual([`left: the stores, kept until the shadow log is searched on every one of the player's days (${DAYS}).`]);
    expect(receiptPartOf(w)).toContain('shadow days 2026-12-18..2026-12-18 (not every day of the player\'s activity: the stores were kept)');
    expect(receiptOf(w)).toMatchObject({ storesKept: true, shadow: { covers: false, deleted: 1 } });
  });
  it('a player active on two days, --days on one of them: the stores are kept, and it is not "left: 0" (review T-2)', async () => {
    const w = world({ seed: TWO_DAY, files: { [file('2026-12-18', 'a0')]: researchLine(A), [file(DAY, 'a1')]: researchLine(A) } });
    expect(await run(w, [...UID, '--days', DAYS, '--go'])).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual([`left: the stores, kept until the shadow log is searched on every one of the player's days (${TWO_DAYS}).`]);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(w.bucket.has(file('2026-12-18', 'a0'))).toBe(true);
    // the same command without --days searches both days, and finishes
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.calls.lists).toContain(`${SHADOW_PREFIX}2026-12-18/`);
    expect(w.bucket.has(file('2026-12-18', 'a0'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('an event of theirs outside their sessions\' days dates the shadow log too (review T-2)', async () => {
    const w = world({ seed: { ...pilotSeed(A, 'a'), [`${EVENTS}/ev_a_9`]: { userId: A, at: '2026-12-21T09:00:00.000Z' } }, files: { [file('2026-12-21', 'a2')]: researchLine(A) } });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(receiptOf(w).shadow).toMatchObject({ days: '2026-12-19..2026-12-21', found: 1, deleted: 1 });
    expect(w.bucket.has(file('2026-12-21', 'a2'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('an activity longer than one run\'s days: refused without --days, never a crash (review S-4)', async () => {
    const w = world({ seed: TOO_LONG });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain(`REFUSED  the shadow log: the player's activity spans more than 366 days. ${TOO_BIG_WAY_ON}`);
    expect(w.deps.getBucket).not.toHaveBeenCalled();
    expect(w.db.calls.commits).toEqual([]);
  });
  it('an activity longer than one run\'s days, with --days: the stores are kept, and it is not "left: 0" (review T-2)', async () => {
    const w = world({ seed: TOO_LONG, files: { [file(DAY, 'a1')]: researchLine(A) } });
    expect(await run(w, [...UID, '--days', DAYS, '--go'])).toBe(EXIT.LEFT);
    expect(w.db.calls.commits).toEqual([]);
    expect(lastLine(w)).toEqual(['left: the stores, kept until the shadow log is searched on every one of the player\'s days.']);
  });
  it('an activity longer than one run\'s days, with --no-shadow: the stores go; the checkpoint keeps the whole window, so the same command again is refused, never "left: 0"', async () => {
    const w = world({ seed: TOO_LONG });
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    expect(w.db.calls.commits.length).toBeGreaterThan(0);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    expect(lastLine(w)).toEqual([NO_SHADOW_LEFT]);
    expect(checkpointsOf(w)).toEqual([expect.objectContaining({ window: { first: '2025-11-01T10:00:00.000Z', last: '2026-12-19T16:00:00.000Z' } })]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain('REFUSED  the shadow log: the player\'s activity spans more than 366 days.');
  });
  it('a checkpoint and the database together over a year (a player let back in and removed again): refused, never "left: 0" (the runbook names it)', async () => {
    const w = world();
    w.records.push({ kind: CHECKPOINT_A, body: { kind: CHECKPOINT_KIND, uid: A, at: '2025-11-02T00:00:00.000Z', window: { first: '2025-11-01T10:00:00.000Z', last: '2025-11-01T11:00:00.000Z' }, noneRan: false } });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.REFUSED);
    expect(w.text()).toContain('REFUSED  the shadow log: the player\'s activity spans more than 366 days.');
    expect(w.db.calls.commits).toEqual([]);
  });
  it('a checkpoint over a year beside the notice alone, with --days: the activity is too long, never "no step ran" (battery 7, P9r2)', async () => {
    const w = world({ seed: { [`playerNotices/${A}`]: pilotSeed(A, 'a')[`playerNotices/${A}`], ...pilotSeed(B, 'b', { day: '2026-12-10' }), ...GLOBAL_DAY }, files: { [file(DAY, 'a1')]: researchLine(A) } });
    w.records.push({ kind: CHECKPOINT_A, body: { kind: CHECKPOINT_KIND, uid: A, at: '2026-12-20T00:00:00.000Z', window: { first: '2025-11-01T10:00:00.000Z', last: '2026-12-19T16:00:00.000Z' }, noneRan: false } });
    expect(await run(w, [...UID, '--days', DAYS, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).not.toContain(NONE_RAN_LINE);
    expect(w.db.has(`playerNotices/${A}`)).toBe(true);
    expect(lastLine(w)).toEqual(['left: the stores, kept until the shadow log is searched on every one of the player\'s days.']);
  });
  it('a planned file there again after its delete: the recount finds it left, the anchor is kept, and the same command again finishes', async () => {
    const w = world({ files: files() });
    w.db.hooks.afterCommit = (n) => { if (n === 1) w.bucket.rewrite(file(DAY, 'a1'), researchLine(A)); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toMatch(/^shadow log \(research lines\)\s+2\s+2\s+1$/m);
    expect(lastLine(w)).toEqual([`left: ${ANCHOR_HELD}; the shadow log (1 file(s) still there; run the same command again).`]);
    expect(receiptOf(w).shadow).toMatchObject({ left: 1, late: 0 });
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a line logged before the sessions and the events go: they are kept, and the same command again finds it and finishes (review S-3, T-1)', async () => {
    const w = world({ files: files() });
    w.db.hooks.afterCommit = (n) => { if (n === BEFORE_ANCHOR) w.bucket.rewrite(file(DAY, 'a9'), researchLine(A)); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.db.calls.commits.length).toBe(BEFORE_ANCHOR);
    expect(lastLine(w)).toEqual([`left: ${ANCHOR_HELD}; the shadow log (1 file(s) logged since the plan; run the same command again).`]);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a9'))).toBe(false);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a line logged after the sessions\' last batch: the checkpoint dates the same command run again, which finds it and finishes (refuter N: N-B1)', async () => {
    const w = world({ files: files() });
    w.db.hooks.afterCommit = (n) => { if (n === STORES.length) w.bucket.rewrite(file(DAY, 'a9'), researchLine(A)); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(w.text()).toMatch(/^shadow log \(research lines\)\s+2\s+2\s+1$/m);
    expect(lastLine(w)).toEqual(['left: the shadow log (1 file(s) logged since the plan; run the same command again).']);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a9'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('the same line on another machine: --days deletes it, and is not "left: 0" (review S-3, T-1)', async () => {
    const w = world({ files: files() });
    w.db.hooks.afterCommit = (n) => { if (n === STORES.length) w.bucket.rewrite(file(DAY, 'a9'), researchLine(A)); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--days', DAYS, '--go'], ELSEWHERE)).toBe(EXIT.LEFT);
    expect(w.bucket.has(file(DAY, 'a9'))).toBe(false);
    expect(lastLine(w)).toEqual([`left: ${byHandLeft(DAYS)}.`]);
  });
  it('a line logged during a run on days given by hand: named with the days given, not the activity\'s (there is none)', async () => {
    const w = world({ seed: pilotSeed(B, 'b') });
    const bucket = makeShadowBucket({ [file(DAY, 'a1')]: researchLine(A) }, { afterDelete: (name, b) => { if (name.endsWith('/a1.jsonl')) b.rewrite(file(DAY, 'a9'), researchLine(A)); } });
    expect(await run(w, [...UID, '--days', DAYS, '--go'], { getBucket: async () => bucket })).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual([`left: ${byHandLeft(DAYS)}; the shadow log (1 file(s) logged since the plan; run again with --days ${DAYS}).`]);
  });
  it('the recount lists every day of the plan: a line logged on its last day is found (review T-2)', async () => {
    const w = world({ seed: TWO_DAY, files: { [file('2026-12-18', 'a0')]: researchLine(A) } });
    w.db.hooks.afterCommit = (n) => { if (n === STORES.length) w.bucket.rewrite(file(DAY, 'a9'), researchLine(A)); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual(['left: the shadow log (1 file(s) logged since the plan; run the same command again).']);
    expect(receiptOf(w).shadow).toMatchObject({ days: TWO_DAYS, late: 1 });
  });
  it('a shadow delete that fails after another file went: "may already be deleted", and the stores untouched (review T-4)', async () => {
    const w = world({ seed: pilotSeed(A, 'a') });
    const bucket = makeShadowBucket({ [file(DAY, 'a1')]: researchLine(A), [file(DAY, 'a2')]: researchLine(A) }, { failDelete: [file(DAY, 'a2')] });
    expect(await run(w, [...UID, '--go'], { getBucket: async () => bucket })).toBe(EXIT.FAILED);
    expect(bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(bucket.has(file(DAY, 'a2'))).toBe(true);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.text()).toContain('Some documents or files may already be deleted. Run the same command again');
    expect(w.text()).not.toContain('Nothing was deleted.');
  });
});

describe('the checkpoint: kept before the first delete, so that the same command run again finishes the job (refuter N)', () => {
  const EVENTS_COMMIT = STORES.length - 1; // pilotSeed fills every store, one batch each: the events, then the sessions
  const SESSIONS_COMMIT = STORES.length;
  const notice = () => pilotSeed(A, 'a')[`playerNotices/${A}`];
  it('a throw after the sessions\' last batch, before the receipt (N-C1): FAILED, and the same command again finishes', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    w.db.hooks.afterCommit = (n) => { if (n === SESSIONS_COMMIT) throw new Error('UNAVAILABLE: the connection dropped'); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.FAILED);
    expect(w.text()).toContain('Some documents or files may already be deleted. Run the same command again, on this machine: it reads the checkpoint this run kept, plans afresh and finishes the job.');
    expect(w.records.map((r) => r.kind)).toEqual(['go-manifest', CHECKPOINT_A]);
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(receiptOf(w).shadow).toMatchObject({ activityFrom: 'checkpoint', days: DAYS, covers: true });
    // the rerun's manifest names the checkpoint it read (battery 7, K31)
    expect(w.records.filter((r) => r.kind === 'go-manifest').at(-1).body.checkpoints).toEqual([`${OUT_DIR}/run-1-${CHECKPOINT_A}.json`]);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a failure on the final recount\'s listing (N-C2): FAILED, and the same command again finishes', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    let lists = 0;
    // the plan's listing, the count before the sessions and events go, then the final count's
    const flaky = { ...w.bucket, getFiles: async (q) => { lists += 1; if (lists === 3) throw new Error('503 Service Unavailable'); return w.bucket.getFiles(q); } };
    expect(await run(w, [...UID, '--go'], { getBucket: async () => flaky })).toBe(EXIT.FAILED);
    expect(lists).toBe(3);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('the receipt cannot be written (N-C3): FAILED, and the same command again finishes', async () => {
    const w = world();
    const writeRecord = vi.fn((kind, body) => { if (kind === 'receipt') throw new Error('ENOSPC: no space left on device'); return w.deps.writeRecord(kind, body); });
    expect(await run(w, [...UID, '--go'], { writeRecord })).toBe(EXIT.FAILED);
    expect(w.records.map((r) => r.kind)).toEqual(['go-manifest', CHECKPOINT_A]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a late write to a store after the count before the sessions and events go (N-B2): left, and the same command again finishes', async () => {
    const w = world();
    const ledger = pilotSeed(A, 'a')[`playerSpend/${A}`];
    w.db.hooks.afterCommit = (n, db) => { if (n === EVENTS_COMMIT) db.put(`playerSpend/${A}`, { ...ledger, spentMicros: 1300 }); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual(['left: playerSpend. Run the same command again.']);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.db.has(`playerSpend/${A}`)).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('another player\'s line on a plan day that cannot be read in the final count (N-F1): left, and the same command again finishes', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    const real = w.bucket;
    let fail = true;
    const flaky = {
      ...real,
      getFiles: async (q) => {
        const [files] = await real.getFiles(q);
        return [files.map((f) => (f.name.endsWith('/b9.jsonl') ? { ...f, download: async () => { if (fail) { fail = false; throw new Error('socket hang up'); } return f.download(); } } : f))];
      },
    };
    w.db.hooks.afterCommit = (n) => { if (n === EVENTS_COMMIT) real.rewrite(file(DAY, 'b9'), researchLine(B)); };
    expect(await run(w, [...UID, '--go'], { getBucket: async () => flaky })).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual(['left: the shadow log (1 file(s) logged since the plan; run the same command again).']);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'], { getBucket: async () => flaky })).toBe(EXIT.DONE);
    expect(real.has(file(DAY, 'b9'))).toBe(true);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a crash between the events\' batch and the sessions\', with a day only the events dated and a late line on it (N-A1): the checkpoint keeps that day', async () => {
    const w = world({ seed: { ...pilotSeed(A, 'a'), [`${EVENTS}/ev_a_9`]: { userId: A, at: '2026-12-21T09:00:00.000Z' }, ...pilotSeed(B, 'b') } });
    w.db.hooks.afterCommit = (n) => { if (n === EVENTS_COMMIT) w.bucket.rewrite(file('2026-12-20', 'a9'), researchLine(A)); };
    w.db.hooks.failCommitAt = SESSIONS_COMMIT;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.FAILED);
    w.db.hooks.afterCommit = null;
    w.db.hooks.failCommitAt = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(receiptOf(w).shadow).toMatchObject({ activityFrom: 'both', days: '2026-12-19..2026-12-21' });
    expect(w.bucket.has(file('2026-12-20', 'a9'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a late notice and a late line after the count before the sessions and events go (N-D1): the checkpoint keeps it from reading as "no step ran"', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    w.db.hooks.afterCommit = (n, db) => { if (n === EVENTS_COMMIT) { db.put(`playerNotices/${A}`, notice()); w.bucket.rewrite(file(DAY, 'a9'), researchLine(A)); } };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.LEFT);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.text()).not.toContain('nothing to search');
    expect(w.bucket.has(file(DAY, 'a9'))).toBe(false);
    expect(w.db.has(`playerNotices/${A}`)).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('--no-shadow and a late notice (N-D2): the same command without --no-shadow searches the checkpoint\'s days, never "no step ran"', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A), [file(DAY, 'a2')]: researchLine(A) } });
    w.db.hooks.afterCommit = (n, db) => { if (n === EVENTS_COMMIT) db.put(`playerNotices/${A}`, notice()); };
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect([...w.bucket.calls.deletes].sort()).toEqual([file(DAY, 'a1'), file(DAY, 'a2')]);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('the checkpoint cannot be written: FAILED, nothing deleted anywhere; the same command again finishes', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    const before = w.db.paths();
    const writeRecord = vi.fn((kind, body) => { if (kind === CHECKPOINT_A) throw new Error('EACCES: permission denied'); return w.deps.writeRecord(kind, body); });
    expect(await run(w, [...UID, '--go'], { writeRecord })).toBe(EXIT.FAILED);
    expect(w.text()).toContain('Nothing was deleted. If it fails the same way twice, stop and bring this line to a session.');
    expect(w.text()).not.toContain('may already be deleted');
    expect(w.bucket.calls.deletes).toEqual([]);
    expect(w.db.calls.commits).toEqual([]);
    expect(w.db.paths()).toEqual(before);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('a plan writes no checkpoint; a run on days by hand with nothing to date writes none', async () => {
    const w = world();
    await run(w, UID);
    expect(checkpointsOf(w)).toEqual([]);
    const bare = world({ seed: pilotSeed(B, 'b'), files: { [file(DAY, 'a1')]: researchLine(A) } });
    expect(await run(bare, [...UID, '--days', DAYS, '--go'])).toBe(EXIT.LEFT);
    expect(checkpointsOf(bare)).toEqual([]);
  });
  it('the writer and the reader are handed in together or not at all: half of them fails before anything is read', async () => {
    for (const extra of [{ readCheckpoints: undefined }, { writeRecord: undefined }, { readCheckpoints: null }, { writeRecord: null }]) {
      const w = world();
      expect(await run(w, [...UID, '--go'], extra)).toBe(EXIT.FAILED);
      expect(w.printed).toEqual(['FAILED: writeRecord and readCheckpoints are handed in together, or neither is. Nothing was read.']);
      expect(w.deps.loadEnv).not.toHaveBeenCalled();
      expect(w.deps.getDb).not.toHaveBeenCalled();
    }
  });
  it.each([
    ['not JSON', undefined, 'is not JSON'],
    ['another player\'s', { kind: CHECKPOINT_KIND, uid: B, at: 't', window: null, noneRan: true }, 'names another player'],
    ['not a checkpoint', { kind: 'player-removal-receipt', uid: A }, 'is not a checkpoint'],
    ['another player\'s close', { kind: CLOSE_KIND, uid: B, at: '2026-12-21T12:00:01.000Z' }, 'names another player'],
    ['a close without its time', { kind: CLOSE_KIND, uid: A, at: 'today' }, 'is a close without its time'],
  ])('a file named as this player\'s checkpoint that is %s: refused before the database is read, naming the file only', async (_, body, why) => {
    const w = world();
    const readCheckpoints = async () => [{ path: `${OUT_DIR}/zz-checkpoint-${A}.json`, body }];
    expect(await run(w, [...UID, '--go'], { readCheckpoints })).toBe(EXIT.REFUSED);
    expect(w.printed).toEqual([`REFUSED  ${OUT_DIR}/zz-checkpoint-${A}.json: a file named as this player's checkpoint or close that ${why}. Nothing was read from the database. Bring this line to a session.`]);
    expect(w.deps.getDb).not.toHaveBeenCalled();
    expect(w.text()).not.toContain(B);
  });
  it('checkpointProblemOf: the whole body checked, a fixed phrase each', () => {
    const ok = { kind: CHECKPOINT_KIND, uid: A, at: 't', window: { first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' }, noneRan: false };
    expect(checkpointProblemOf(ok, A)).toBeNull();
    expect(checkpointProblemOf({ ...ok, window: null, noneRan: true }, A)).toBeNull();
    for (const [body, why] of [
      [null, 'is not JSON'], [[ok], 'is not JSON'], ['text', 'is not JSON'],
      [{ ...ok, kind: 'x' }, 'is not a checkpoint'],
      [{ ...ok, uid: B }, 'names another player'], [{ ...ok, uid: A.toLowerCase() }, 'names another player'],
      [{ ...ok, window: null, noneRan: false }, 'has no window and does not say that no step ran'],
      [{ ...ok, window: null }, 'has no window and does not say that no step ran'],
      [{ ...ok, noneRan: true }, 'has a window and says that no step ran'],
      [{ ...ok, noneRan: undefined }, 'has a window and says that no step ran'],
      [{ ...ok, window: { first: 'yesterday', last: ok.window.last } }, 'has a window that is not two times in order'],
      [{ ...ok, window: { first: '2026-12-19', last: ok.window.last } }, 'has a window that is not two times in order'],
      [{ ...ok, window: { first: ok.window.last, last: ok.window.first } }, 'has a window that is not two times in order'],
      [{ ...ok, window: [] }, 'has a window that is not two times in order'],
    ]) expect(checkpointProblemOf(body, A), JSON.stringify(body)).toBe(why);
    // a close: its kind, this uid and a time
    const close = { kind: CLOSE_KIND, uid: A, at: '2026-12-21T12:00:01.000Z', receipt: `${OUT_DIR}/run-receipt.json` };
    expect(checkpointProblemOf(close, A)).toBeNull();
    for (const [body, why] of [
      [{ ...close, uid: B }, 'names another player'], [{ ...close, uid: undefined }, 'names another player'],
      [{ ...close, at: 'today' }, 'is a close without its time'], [{ ...close, at: undefined }, 'is a close without its time'],
      [{ ...close, at: '2026-12-21' }, 'is a close without its time'], [{ ...close, kind: 'player-removal-closed' }, 'is not a checkpoint'],
    ]) expect(checkpointProblemOf(body, A), JSON.stringify(body)).toBe(why);
  });
  it('isCheckpointFileOf: the whole name, the stamp, then exactly this uid', () => {
    const stamp = '2026-12-21T12-00-01-000Z';
    expect(isCheckpointFileOf(`${stamp}-checkpoint-${A}.json`, A)).toBe(true);
    expect(isCheckpointFileOf(`${stamp}-closed-${A}.json`, A)).toBe(true);
    for (const name of [
      `${stamp}-closed-x-${A}.json`, `${stamp}-closed-${A}.json.tmp`, `${stamp}-checkpoint-${A}.json.tmp`, `${stamp}-closed-${B}.json`,
      `${stamp}-closedcheckpoint-${A}.json`, `${stamp}-close-${A}.json`, `closed-${A}.json`,
      `${stamp}-checkpoint-x-${A}.json`, `${stamp}-checkpoint-checkpoint-${A}.json`, `${stamp}-checkpoint-${A}x.json`,
      `${stamp}-checkpoint-${A}.json.bak`, `checkpoint-${A}.json`, `zz-checkpoint-${A}.json`, `${stamp}-receipt.json`,
      `${stamp}-checkpoint-${B}.json`, `${stamp}-checkpoint-${A.toLowerCase()}.json`, `a/${stamp}-checkpoint-${A}.json`,
    ]) expect(isCheckpointFileOf(name, A), name).toBe(false);
    expect(isCheckpointFileOf(`${stamp}-checkpoint-a.b.json`, 'a.b')).toBe(true);
    expect(isCheckpointFileOf(`${stamp}-checkpoint-aXb.json`, 'a.b')).toBe(false); // a '.' in a uid is a '.'
  });
  it('readCheckpointsIn: only the files named for this uid are opened, oldest first, a close after a checkpoint of the same time; one that is not JSON comes back unread; no folder is none; one that cannot be read fails', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'zz-removal-'));
    try {
      const stamp = (s) => `2026-12-21T12-00-0${s}-000Z`;
      const body = { kind: CHECKPOINT_KIND, uid: A, at: 't', window: null, noneRan: true };
      const close = { kind: CLOSE_KIND, uid: A, at: '2026-12-21T12:00:06.000Z' };
      writeFileSync(path.join(dir, `${stamp(6)}-closed-${A}.json`), JSON.stringify(close));
      writeFileSync(path.join(dir, `${stamp(6)}-checkpoint-${A}.json`), JSON.stringify(body));
      writeFileSync(path.join(dir, `${stamp(2)}-checkpoint-${A}.json`), 'not json');
      writeFileSync(path.join(dir, `${stamp(1)}-checkpoint-${A}.json`), JSON.stringify(body));
      writeFileSync(path.join(dir, `${stamp(3)}-checkpoint-${B}.json`), 'not json either');
      writeFileSync(path.join(dir, `${stamp(4)}-checkpoint-x-${A}.json`), 'not json either');
      writeFileSync(path.join(dir, `${stamp(5)}-receipt.json`), 'not json either');
      writeFileSync(path.join(dir, `${stamp(7)}-closed-${A}.json.tmp`), 'not json either');
      expect(readCheckpointsIn(dir, 'shown', A)).toEqual([
        { path: `shown/${stamp(1)}-checkpoint-${A}.json`, body },
        { path: `shown/${stamp(2)}-checkpoint-${A}.json`, body: undefined },
        { path: `shown/${stamp(6)}-checkpoint-${A}.json`, body },
        { path: `shown/${stamp(6)}-closed-${A}.json`, body: close },
      ]);
      expect(readCheckpointsIn(path.join(dir, 'none'), 'shown', A)).toEqual([]);
      // a folder named as one: not "is not JSON" (a refusal the runbook says not to touch) but a failure, run again
      mkdirSync(path.join(dir, `${stamp(8)}-checkpoint-${A}.json`));
      expect(() => readCheckpointsIn(dir, 'shown', A)).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('mergeWindows and checkpointOf: the window spans every one read; a run keeps a window or "no step ran", never days by hand', () => {
    const w1 = { first: '2026-12-18T10:00:00.000Z', last: '2026-12-18T11:00:00.000Z' };
    const w2 = { first: '2026-12-19T09:30:00.000Z', last: '2026-12-19T16:00:00.000Z' };
    expect(mergeWindows([null, w2, w1, null])).toEqual({ first: w1.first, last: w2.last });
    expect(mergeWindows([w2])).toEqual(w2);
    expect(mergeWindows([null, undefined])).toBeNull();
    expect(checkpointOf({ uid: A, at: 't', part: { window: w2, noneRan: false } })).toEqual({ kind: CHECKPOINT_KIND, uid: A, at: 't', window: w2, noneRan: false });
    expect(checkpointOf({ uid: A, at: 't', part: { window: null, noneRan: true } })).toEqual({ kind: CHECKPOINT_KIND, uid: A, at: 't', window: null, noneRan: true });
    expect(checkpointOf({ uid: A, at: 't', part: { window: null, noneRan: false, byHand: true, days: [DAY] } })).toBeNull();
  });
});

describe('the close: a removal that ended "left: 0" is closed on its machine, and no checkpoint kept before the close dates a later run (refuter K)', () => {
  const notice = () => pilotSeed(A, 'a')[`playerNotices/${A}`];
  const code = stripComments(readFileSync(new URL('./remove-player-data.mjs', import.meta.url), 'utf8'), 'remove-player-data.mjs');
  /** Another machine: its own folder, written and read back as world()'s is. */
  function machine() {
    const records = [];
    const writeRecord = vi.fn((kind, body) => { records.push({ kind, body: JSON.parse(JSON.stringify(body)) }); return `${OUT_DIR}/m2-${kind}.json`; });
    const readCheckpoints = vi.fn(async (uid) => records.map((r, i) => ({ ...r, i })).filter((r) => r.kind === checkpointRecordOf(uid) || r.kind === closeRecordOf(uid)).map((r) => ({ path: `${OUT_DIR}/m2-${r.i}-${r.kind}.json`, body: r.body })));
    return { records, pair: { writeRecord, readCheckpoints }, lost: { writeRecord, readCheckpoints: async () => [] } };
  }
  const letBackIn = (w) => { for (const [p, d] of Object.entries(pilotSeed(A, 'a'))) w.db.put(p, d); };
  it.each([
    ['ran no step', () => ({ seed: { [`playerNotices/${A}`]: notice(), ...pilotSeed(B, 'b', { day: '2026-12-10' }) }, files: {} })],
    ['was active in November', () => ({ seed: { ...pilotSeed(A, 'a', { day: '2026-11-10' }), ...pilotSeed(B, 'b', { day: '2026-12-10' }) }, files: { [file('2026-11-10', 'a0')]: researchLine(A) } })],
  ])('a player who %s, removed here, let back in and removed again with the stores on another machine: back here it is never "left: 0" with their line held (K-1)', async (_, first) => {
    const w = world(first());
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE); // the first removal, on this machine: closed
    const close = lastCloseOf(w);
    letBackIn(w);
    w.bucket.rewrite(file(DAY, 'a1'), researchLine(A));
    const m2 = machine();
    expect(await run(w, [...UID, '--no-shadow', '--go'], m2.pair)).toBe(EXIT.LEFT); // the second removal's stores, on M2
    expect(w.db.paths().filter((p) => EVERY_A.includes(p))).toEqual([]);
    // M2's folder lost: it sends the founder to the machine of THIS removal's first --go, which is M2 itself
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'], m2.lost)).toBe(EXIT.LEFT);
    expect(lastLine(w)).toEqual([`left: ${NO_DAYS_LEFT}.`]);
    // back on this machine (K-1a, K-1b, K-1d): the earlier removal's checkpoint, from before its close, dates nothing
    w.printed.length = 0;
    const getBucket = vi.fn(async () => w.bucket); // a fresh mock: vi.fn of a mock would carry its earlier calls
    expect(await run(w, [...UID, '--go'], { getBucket })).toBe(EXIT.LEFT);
    expect(getBucket).not.toHaveBeenCalled();
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(true);
    expect(w.text()).not.toContain(NONE_RAN_LINE);
    expect(w.text()).not.toContain(FROM_CHECKPOINT);
    expect(lastLine(w)).toEqual([closedLeft(close)]);
    // control: on M2, with its folder, the second removal's own checkpoint dates the run, and it finishes
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'], m2.pair)).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
  });
  it('removed again on this machine after a close: its own checkpoint, kept after the close, dates the rerun after a crash; the earlier one is not merged (control)', async () => {
    const w = world({ seed: { ...pilotSeed(A, 'a', { day: '2026-11-10' }), ...pilotSeed(B, 'b', { day: '2026-12-10' }) } });
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    letBackIn(w);
    const base = w.db.calls.commits.length;
    w.db.hooks.afterCommit = (n) => {
      if (n === base + STORES.length - 1) w.bucket.rewrite(file(DAY, 'a9'), researchLine(A)); // a late line, at the events' batch
      if (n === base + STORES.length) throw new Error('UNAVAILABLE: the connection dropped'); // after the sessions' batch
    };
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.FAILED);
    w.db.hooks.afterCommit = null;
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(receiptOf(w).shadow).toMatchObject({ activityFrom: 'checkpoint', days: DAYS, covers: true });
    expect(w.bucket.has(file(DAY, 'a9'))).toBe(false);
    expect(lastLine(w)).toEqual(['left: 0']);
    expect(closesOf(w)).toHaveLength(2);
  });
  it('the close cannot be written: FAILED (its deletes are done), and the same command again closes it with "left: 0"', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    const writeRecord = vi.fn((kind, body) => { if (kind === CLOSE_A) throw new Error('ENOSPC: no space left on device'); return w.deps.writeRecord(kind, body); });
    expect(await run(w, [...UID, '--go'], { writeRecord })).toBe(EXIT.FAILED);
    expect(w.text()).toContain('Some documents or files may already be deleted. Run the same command again, on this machine');
    expect(lastLine(w)).toEqual([]);
    expect(closesOf(w)).toEqual([]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(receiptOf(w).shadow).toMatchObject({ activityFrom: 'checkpoint', covers: true });
    expect(lastLine(w)).toEqual(['left: 0']);
    expect(closesOf(w)).toHaveLength(1);
  });
  it('a run that is not clean writes no close: its checkpoint still dates the same command run again', async () => {
    const w = world({ files: { [file(DAY, 'a1')]: researchLine(A) } });
    expect(await run(w, [...UID, '--no-shadow', '--go'])).toBe(EXIT.LEFT);
    expect(closesOf(w)).toEqual([]);
    w.printed.length = 0;
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.DONE);
    expect(w.bucket.has(file(DAY, 'a1'))).toBe(false);
    expect(closesOf(w)).toHaveLength(1);
  });
  it('in the code: the close is written after the receipt\'s file and before the receipt is printed, only for a clean run; the local writer writes whole or not at all', () => {
    const body = code.slice(code.indexOf('export async function runCommand'));
    const close = body.indexOf('deps.writeRecord(closeRecordOf(uid)');
    expect(close).toBeGreaterThan(body.indexOf("deps.writeRecord('receipt', receipt)"));
    expect(close).toBeLessThan(body.indexOf('for (const line of receiptLines('));
    expect(body).toContain('const closePath = clean ? deps.writeRecord(closeRecordOf(uid)');
    const writer = code.slice(code.indexOf('function writeLocalRecord'), code.indexOf('function readLocalCheckpoints'));
    const steps = ['openSync(`${file}.tmp`', 'writeSync(fd', 'fsyncSync(fd)', 'closeSync(fd)', 'renameSync(`${file}.tmp`, file)'].map((s) => writer.indexOf(s));
    expect(steps.every((at) => at > 0)).toBe(true);
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
    expect(writer).not.toContain('writeFileSync');
  });
});

describe('cleanOf: the one gate of "left: 0" (review T-1)', () => {
  const zero = Object.fromEntries(STORES.map((s) => [s.key, 0]));
  const searched = { mode: 'searched', covers: true, byHand: false, keepStores: false };
  const count = (left, late) => ({ left, late });
  it.each([
    ['a search that covers the activity, none left, none late', { part: searched, leftBy: zero, shadowCount: count(0, 0) }, true],
    ['no step ran: the notice, no session, no event', { part: { mode: 'none-ran', covers: false }, leftBy: zero, shadowCount: null }, true],
    ['a store counted again above 0', { part: searched, leftBy: { ...zero, sessions: 1 }, shadowCount: count(0, 0) }, false],
    ['no step ran, but a store counted again above 0', { part: { mode: 'none-ran', covers: false }, leftBy: { ...zero, ledger: 1 }, shadowCount: null }, false],
    ['days that do not cover the activity', { part: { ...searched, covers: false, keepStores: true }, leftBy: zero, shadowCount: count(0, 0) }, false],
    ['days given by hand', { part: { ...searched, covers: false, byHand: true }, leftBy: zero, shadowCount: count(0, 0) }, false],
    ['a file still there', { part: searched, leftBy: zero, shadowCount: count(1, 0) }, false],
    ['a line logged since the plan', { part: searched, leftBy: zero, shadowCount: count(0, 1) }, false],
    ['--no-shadow', { part: { mode: 'skipped', covers: false }, leftBy: zero, shadowCount: null }, false],
    ['nothing dates the shadow log, and no days', { part: { mode: 'no-days', covers: false }, leftBy: zero, shadowCount: null }, false],
  ])('%s', (_, state, clean) => {
    expect(cleanOf(state)).toBe(clean);
  });
});

describe('a failure: its class and a cleaned message, and whether anything may be deleted (review P-1)', () => {
  const leaky = () => {
    const e = new Error(`svc-reader@zzproj-census.iam.gserviceaccount.com does not have storage.objects.list access. -----BEGIN PRIVATE KEY-----\nMIIzzkey\n-----END PRIVATE KEY----- at projects/zzproj/buckets/x for ${A}`);
    e.name = 'ApiError';
    return e;
  };
  it('a failure before any delete: no address, key, path or id; "Nothing was deleted."', async () => {
    const w = world();
    const bucket = { getFiles: async () => { throw leaky(); } };
    expect(await run(w, UID, { getBucket: async () => bucket })).toBe(EXIT.FAILED);
    const failed = w.printed.filter((l) => l.startsWith('FAILED: '));
    expect(failed).toHaveLength(1);
    expect(failed[0]).toMatch(/^FAILED: ApiError: \[address\] does not have storage\.objects\.list access\. \[key\] at \[path\] for \[id\]$/);
    for (const bad of ['svc-reader', 'gserviceaccount', 'BEGIN', 'MIIzzkey', 'projects/zzproj', A]) expect(w.text()).not.toContain(bad);
    expect(w.text()).toContain('Nothing was deleted. If it fails the same way twice, stop and bring this line to a session.');
    expect(w.text()).not.toContain('may already be deleted');
  });
  it('a failure after the deletes began: the same cleaning, and "run the same command again"', async () => {
    const w = world();
    w.db.hooks.afterCommit = (n) => { if (n === 1) throw leaky(); };
    expect(await run(w, [...UID, '--go'])).toBe(EXIT.FAILED);
    expect(w.text()).not.toContain('gserviceaccount');
    expect(w.text()).toContain('Some documents or files may already be deleted. Run the same command again');
  });
  it('a class name that is not an error class prints as Error', async () => {
    const w = world();
    const bucket = { getFiles: async () => { const e = new Error('boom'); e.name = A; throw e; } };
    await run(w, UID, { getBucket: async () => bucket });
    expect(w.printed.filter((l) => l.startsWith('FAILED: '))).toEqual(['FAILED: Error: boom']);
  });
});

describe('the shadow log\'s credential: read by name, never repeated (review P-4)', () => {
  it('missing or not JSON: a fixed message, never the value', () => {
    expect(() => shadowCredentialsOf(undefined)).toThrow(/^GCS_CREDENTIALS is not set: the shadow log cannot be read/);
    expect(() => shadowCredentialsOf('  ')).toThrow(/^GCS_CREDENTIALS is not set/);
    let message = '';
    try { shadowCredentialsOf('zzsecretvalue-not-json'); } catch (err) { message = err.message; }
    expect(message).toBe('GCS_CREDENTIALS is set but is not JSON (the service account, as the shadow logger reads it)');
    expect(shadowCredentialsOf('{"type":"service_account"}')).toEqual({ type: 'service_account' });
  });
});

describe('no player\'s words, in anything it prints or writes', () => {
  it('across a plan, a removal with the shadow log, a refusal, a crash and a run without the shadow log', async () => {
    const out = [];
    for (const [argv, setup] of [
      [UID, null],
      [[...UID, '--go'], null],
      [[...UID, '--go'], (w) => w.db.put('researchWork/rw_a_9', { userId: A, origin: 'dialogue', question: PLAYER_WORDS })],
      [[...UID, '--go'], (w) => { w.db.hooks.failCommitAt = 2; }],
      [[...UID, '--no-shadow', '--go'], null],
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
  it('the environment is read in two places, by name: the shadow log\'s credential, and the emulator gate at the entry point', () => {
    expect([...code.matchAll(/process\.env\b[.\w]*/g)].map((m) => m[0])).toEqual(['process.env.GCS_CREDENTIALS', 'process.env']);
    expect(code).toContain('shadowCredentialsOf(process.env.GCS_CREDENTIALS)');
    expect(code).toContain('targetProblem: () => emulatorProblemOf(process.env)');
    expect(code).not.toMatch(/console\.(log|error|warn)\([^)]*(raw|credentials)/);
  });
  it('the uid is checked before the environment is loaded, and the emulator gate before the database is opened', () => {
    const body = code.slice(code.indexOf('export async function runCommand'));
    const gate = body.indexOf('uidProblemOf(');
    expect(gate).toBeGreaterThan(0);
    expect(gate).toBeLessThan(body.indexOf('deps.loadEnv()'));
    expect(body.indexOf('deps.loadEnv()')).toBeLessThan(body.indexOf('deps.targetProblem()'));
    expect(body.indexOf('deps.targetProblem()')).toBeLessThan(body.indexOf('deps.readCheckpoints(uid)'));
    expect(body.indexOf('deps.readCheckpoints(uid)')).toBeLessThan(body.indexOf('deps.getDb()'));
  });
  it('the checkpoint is written before the first delete: before the deletes are marked as begun, and before the shadow log\'s', () => {
    const body = code.slice(code.indexOf('export async function runCommand'));
    const write = body.indexOf('deps.writeRecord(checkpointRecordOf(uid)');
    expect(write).toBeGreaterThan(body.indexOf('if (!parsed.go)'));
    expect(write).toBeLessThan(body.indexOf('deps.progress.deleting = true'));
    expect(body.indexOf('deps.progress.deleting = true')).toBeLessThan(body.indexOf('deleteShadowFiles('));
    expect(body.indexOf('deleteShadowFiles(')).toBeLessThan(body.indexOf('deleteFound('));
  });
  it('a failure prints errorLineOf, never the raw message', () => {
    const body = code.slice(code.indexOf('export async function runCli'));
    expect(body).toContain('print(`FAILED: ${errorLineOf(err)}`)');
    expect(body.match(/err\.message/g)).toEqual(['err.message']); // the argument error only: the command's own text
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
