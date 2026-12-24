// scripts/setup-scan-night.test.js
//
// Beta task 5.2, session 3 — THE COUNT LINE, run with doubles; the script itself is never run (it reads the live database).
// The project first, a stuck night before anything else, counts that are the stored summary's, no stock named, no write.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, vi } from 'vitest';
import { centralOf, EXIT, linesOf, runCount } from './setup-scan-night.mjs';
import { FAMILIES } from '../api/_utils/setupScan/families.js';
import { makeScanDb } from '../api/_utils/setupScan/__fixtures__/scanDb.js';
import { AWAY, killAt, reveal, run, stored, storeFailingFor, worldTo } from '../api/_utils/setupScan/__fixtures__/scanRun.js';
import { morningAfter, NIGHTS, S, STOCKS } from '../api/_utils/setupScan/__fixtures__/scanWorld.js';
import { importSpecifiersOf, stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';

vi.setConfig({ testTimeout: 30_000 });

const NONE = (family) => `series      ${family}: no night is finished or was found waiting yet. Either the job has not run, or its first night is begun and not finished: the job's log says which`;
/** The database with one document of it that cannot be read: its `get` throws an error with a planted message and a code. */
const unreadable = (db, collection, id) => ({ ...db, collection: (name) => { const real = db.collection(name); return { ...real, doc: (d) => (name === collection && d === id ? { ...real.doc(d), get: async () => { throw Object.assign(new Error(AWAY.message), { code: AWAY.code }); } } : real.doc(d)) }; } });
const AGAIN = 'Run this again: the name and code are those of the read that failed from this machine';
const UNREAD = (family) => `series      ${family}: COULD NOT BE READ (Error, code ${AWAY.code}). Nothing is known of this family here; each other family has its own lines. ${AGAIN}`;
const UNREAD_NIGHT = (night) => `night       ${night}: ITS SUMMARY COULD NOT BE READ (Error, code ${AWAY.code}). The series above was read; this night's counts are not known here. ${AGAIN}`;
/** One family's lines of the count line: from its `series` line to the next family's. */
const blockOf = (lines, family) => { const at = lines.findIndex((l) => l.startsWith(`series      ${family}`)); const next = lines.findIndex((l, i) => i > at && l.startsWith('series ')); return lines.slice(at, next < 0 ? undefined : next); };
const DUE = (through, next) => `LOOK AT     nights are due and not finished, through ${through}: the next scheduled run begins with ${next}. If this line says the same tomorrow, the job's log says why`;

/** Of one family, as the runs these rows read are (scanRun.js). `{ families: undefined }` is the register whole, as the script has it. */
async function go(db, argv = [], over = {}) {
  const printed = [];
  const deps = { argv, families: FAMILIES.slice(0, 1), loadEnv: vi.fn(async () => {}), env: () => ({ FIREBASE_PROJECT_ID: 'a-made-up-project', FIREBASE_PRIVATE_KEY: 'a planted key' }), getDb: vi.fn(async () => db), print: (l) => printed.push(l), now: () => morningAfter(NIGHTS[2]), ...over };
  return { code: await runCount(deps), printed, deps };
}

describe('the count line', () => {
  it('the project first; then the latest finished night by its stored counts, in US Central, with nothing to look at but the near-stop entry', async () => {
    const db = worldTo(NIGHTS[2]);
    await run(db, morningAfter(NIGHTS[2]));
    const { code, printed } = await go(db);
    expect([code, printed]).toEqual([EXIT.OK, [
      'project     a-made-up-project',
      `series      tf1: from 2026-12-21; last finished night ${NIGHTS[2]} (Dec 24, 5:35 AM Central); last changed Dec 24, 5:35 AM Central`,
      `night       ${NIGHTS[2]}: finished Dec 24, 5:35 AM Central, on its first morning; reading 0 s, planning 0 s, writing 0 s`,
      ...printed.slice(3, 6),
      printed[6],
      printed[7],
      'LOOK AT     nothing',
    ]]);
    const night = db.peek(`setupScanNights/${NIGHTS[2]}_tf1`);
    expect(printed[3]).toBe(`rows        6 of 6 stocks handed in (0 left the list): setup ${night.rows.setup}, nothing yet ${night.rows.nothing_yet}, could not be judged ${night.rows.not_judged}`);
    expect(printed[5]).toBe('not judged  missing_bar 1');
    expect(printed[6]).toMatch(/^cases {7}made 1; fill checks 0 \(none\); endings /);
    expect(printed[7]).toMatch(/^rules {7}\S+, \S+, \S+, list [0-9a-f]{12}$/);
    const second = (await go(db, [NIGHTS[1]])).printed;
    expect(second.some((l) => l === 'LOOK AT     entries within half a percent of their stop: 1')).toBe(true); // ORCL's, and it is not named
    expect(STOCKS.filter((s) => new RegExp(`\\b${s}\\b`).test([...printed, ...second].join('\n')))).toEqual([]);
  });
  it('a stuck night is the first thing after the project, before a family\'s counts and before one that is not stuck', async () => {
    const db = worldTo(S);
    for (const day of [1, 2, 3]) await run(db, new Date(morningAfter(NIGHTS[1]).getTime() + day * 86_400_000));
    const { code, printed } = await go(db, [], { families: [{ family: 'zz' }, FAMILIES[0]] });
    expect(code).toBe(EXIT.NO_NIGHT); // `zz` was never begun
    expect(printed.slice(0, 3)).toEqual([
      'project     a-made-up-project',
      `STUCK       tf1: the night of ${NIGHTS[1]} was first found waiting Dec 24, 5:35 AM Central and last Dec 26, 5:35 AM Central, on 3 mornings, for the prices of 1 night (${NIGHTS[1]}); its own risk facts. The repair is the nightly prices' own backfill; once repaired, the next scheduled run goes on by itself. The job never skips a night`,
      NONE('zz'),
    ]);
    expect(printed.filter((l) => l.startsWith('night '))).toEqual([expect.stringContaining(`${S}: finished`)]);
  });
  it('a night that waits but is not stuck is said in its place; asked for by its date, it has no counts', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(NIGHTS[1]));
    const { printed } = await go(db);
    expect(printed[2]).toBe(`waiting     the night of ${NIGHTS[1]} was first found waiting Dec 23, 5:35 AM Central and last Dec 23, 5:35 AM Central, on 1 morning, for the prices of 1 night (${NIGHTS[1]}); its own risk facts`);
    expect(printed.join('\n')).not.toMatch(/STUCK/);
    expect((await go(db, [NIGHTS[1]])).printed.slice(3)).toEqual([`night       ${NIGHTS[1]}: not finished; last found waiting Dec 23, 5:35 AM Central`, DUE(NIGHTS[2], NIGHTS[1])]);
  });
  it('a night that is due and was not finished is said, with where the next run goes on from', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    expect((await go(db)).printed).toContain(DUE(NIGHTS[2], `the night after ${S}`));
  });
  it('a wait that is over, with its night still not finished, is not "nothing to look at": the last time it was found waiting is said, and the night is due', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(NIGHTS[1]));
    reveal(db, NIGHTS[1]);
    killAt(db, db.log.writes + 3);
    await run(db, morningAfter(NIGHTS[1], 2));
    expect(Object.keys(db.all('setupScanRows')).some((id) => id.startsWith(NIGHTS[1]))).toBe(true); // it is being written
    const { printed } = await go(db);
    expect(printed[2]).toMatch(/^waiting {5}the night of 2026-12-22 was first found waiting Dec 23, 5:35 AM Central and last Dec 23, 5:35 AM Central/);
    expect(printed.filter((l) => l.startsWith('LOOK AT'))).toEqual([DUE(NIGHTS[2], NIGHTS[1])]);
  });
  it('a first night that waits: said, with the nights that are due from the floor on', async () => {
    const db = worldTo('2026-12-18');
    await run(db, morningAfter(S));
    const { code, printed } = await go(db);
    expect([code, printed[1], printed.at(-1)]).toEqual([EXIT.OK, expect.stringContaining('last finished night none; last changed Dec 22, 5:35 AM Central'), DUE(NIGHTS[2], S)]);
  });
  it('of many nights a wait is for, three are named', () => {
    const series = { floor: S, lastFinished: null, updatedAt: null, waiting: { night: S, since: null, mornings: 1 } };
    const of = (nightsNotComplete) => linesOf({ family: 'tf1', series, waiting: { waitingFor: { nightsNotComplete } }, night: null, latest: S })[1];
    expect(of(['a', 'b', 'c', 'd', 'e'])).toContain('for the prices of 5 nights (a, b, c, …)');
    expect(of(['a', 'b', 'c'])).toContain('for the prices of 3 nights (a, b, c)');
  });
  it('a first night begun and not finished is not told as a job that never ran', async () => {
    const db = worldTo(S);
    killAt(db, 3);
    await run(db, morningAfter(S));
    expect(Object.keys(db.all('setupScanRows')).length).toBeGreaterThan(0);
    expect(await go(db)).toMatchObject({ code: EXIT.NO_NIGHT, printed: ['project     a-made-up-project', NONE('tf1')] });
  });
  it('what a person must look at is said by its count: refused cases, stocks not handed in, second writes, a late night', () => {
    const night = { night: S, status: 'finished', at: '2026-12-26T11:35:00.000Z', reconstruction: true, took: { readMs: 12_000, planMs: 61_400, writeMs: 2_600 }, stocks: { handed: 2470, listed: 2469, leftTheList: 1 }, rows: { total: 2469, setup: 230, nothing_yet: 2100, not_judged: 139 }, setupsByPattern: { breakout: 30, pullback_resume: 200 }, notJudgedByReason: { missing_bar: 139 }, casesMade: 230, fillChecks: { total: 200, passed: 150, failed: 50 }, endings: { total: 0 }, versions: { version: 'v', ruleSet: { setupVersion: 'r' }, levelsRule: 'l', listVersion: 'x' }, refusedByReason: { levels_of_another_rule: 4 }, notHanded: 2, alreadyHeld: { rows: 3, cases: 0, fillChecks: 0, endings: 0 }, entriesNearStop: 0 };
    const lines = linesOf({ family: 'tf1', series: { floor: S, lastFinished: S, lastFinishedAt: night.at, updatedAt: night.at, waiting: null }, waiting: null, night, latest: S });
    expect(lines.slice(1)).toEqual([
      `night       ${S}: finished Dec 26, 5:35 AM Central, later than its first morning; reading 12 s, planning 61 s, writing 3 s`,
      'rows        2,469 of 2,470 stocks handed in (1 left the list): setup 230, nothing yet 2,100, could not be judged 139',
      'setups      breakout 30, pullback_resume 200',
      'not judged  missing_bar 139',
      'cases       made 230; fill checks 200 (passed 150, failed 50); endings 0 (none)',
      'rules       v, r, l, list x',
      'LOOK AT     cases the plan refused: levels_of_another_rule 4',
      'LOOK AT     stocks with something unfinished that were not handed in: 2',
      'LOOK AT     second writes that were refused (another run was writing): rows 3',
    ]);
  });
  it('unless told otherwise it says every family of the register, in its order, each with its own night, counts and rules', async () => {
    const db = worldTo(NIGHTS[2]);
    await run(db, morningAfter(NIGHTS[2]), { families: FAMILIES });
    const { code, printed } = await go(db, [], { families: undefined });
    expect([code, printed.filter((l) => l.startsWith('series ')).map((l) => l.slice(0, 50))]).toEqual([EXIT.OK, ['tf1', 'dv1', 'ct1'].map((f) => `series      ${f}: from 2026-12-21; last finished night `.slice(0, 50))]);
    const from = (family) => printed.slice(printed.findIndex((l) => l.startsWith(`series      ${family}`)));
    const second = from('dv1');
    const { rows } = db.peek(`setupScanNights/${NIGHTS[2]}_dv1`);
    expect(second[2]).toBe(`rows        6 of 6 stocks handed in (0 left the list): setup ${rows.setup}, nothing yet ${rows.nothing_yet}, could not be judged ${rows.not_judged}`);
    expect(second.find((l) => l.startsWith('rules '))).toMatch(/^rules {7}setup-scan\/v1, dv-setup-v1[^,]*, first-close-above-levels\/v0\.1, list [0-9a-f]{12}$/);
    // the third (session 5): its own night, its own counts, its own rules, and the last lines of the whole
    const third = from('ct1');
    const mine = db.peek(`setupScanNights/${NIGHTS[2]}_ct1`).rows;
    expect(third.slice(0, 3)).toEqual([
      `series      ct1: from 2026-12-21; last finished night ${NIGHTS[2]} (Dec 24, 5:35 AM Central); last changed Dec 24, 5:35 AM Central`,
      `night       ${NIGHTS[2]}: finished Dec 24, 5:35 AM Central, on its first morning; reading 0 s, planning 0 s, writing 0 s`,
      `rows        6 of 6 stocks handed in (0 left the list): setup ${mine.setup}, nothing yet ${mine.nothing_yet}, could not be judged ${mine.not_judged}`,
    ]);
    expect(third.find((l) => l.startsWith('rules '))).toMatch(/^rules {7}setup-scan\/v1, ct-setup-v1, failed-breakdown-levels\/v0\.1, list [0-9a-f]{12}$/);
    expect([third.at(-1), third.length]).toEqual(['LOOK AT     nothing', 8]);
  });
  it.each(['tf1', 'dv1', 'ct1'])('a family whose series could not be read at the start of a run (session 5, rule 9) is shown behind by that night: %s, with the other two at their night', async (broken) => {
    const NAMES = ['tf1', 'dv1', 'ct1'];
    const db = worldTo(NIGHTS[2]);
    await run(db, morningAfter(NIGHTS[1]), { families: FAMILIES });
    const { answer } = await run(db, morningAfter(NIGHTS[2]), { families: FAMILIES, store: storeFailingFor(db, broken) });
    expect(answer.families.map((f) => [f.family, f.status])).toEqual(NAMES.map((f) => [f, f === broken ? 'failed' : 'up_to_date']));
    const { code, printed } = await go(db, [], { families: undefined });
    expect(code).toBe(EXIT.OK);
    const series = NAMES.map((f) => `series      ${f}: from 2026-12-21; last finished night ${f === broken ? NIGHTS[1] : NIGHTS[2]} (`);
    expect(printed.filter((l) => l.startsWith('series ')).map((l, i) => l.slice(0, series[i].length))).toEqual(series);
    const due = printed.filter((l) => l.startsWith('LOOK AT     nights are due'));
    expect(due).toEqual([DUE(NIGHTS[2], `the night after ${NIGHTS[1]}`)]);
    // the line is in the block of the family that failed, and in no other
    const blockOf = (family) => { const at = printed.findIndex((l) => l.startsWith(`series      ${family}`)); const next = printed.findIndex((l, i) => i > at && l.startsWith('series ')); return printed.slice(at, next < 0 ? undefined : next); };
    expect(NAMES.filter((f) => blockOf(f).includes(due[0]))).toEqual([broken]);
  });
  it('and one that failed on the first night ever has no series yet: said for that family alone, with the exit code for it', async () => {
    const db = worldTo(S);
    const { answer } = await run(db, morningAfter(S), { families: FAMILIES, store: storeFailingFor(db, 'ct1') });
    expect(answer.families.map((f) => [f.family, f.status])).toEqual([['tf1', 'up_to_date'], ['dv1', 'up_to_date'], ['ct1', 'failed']]);
    const { code, printed } = await go(db, [], { families: undefined, now: () => morningAfter(S) });
    expect([code, printed.at(-1), printed.filter((l) => l.startsWith('series ')).length]).toEqual([EXIT.NO_NIGHT, NONE('ct1'), 3]);
    expect(printed.filter((l) => l.startsWith('night ')).map((l) => l.slice(0, 40))).toEqual(Array(2).fill(`night       ${S}: finished Dec 22, 5:35 AM`.slice(0, 40)));
  });
  it.each(['tf1', 'dv1', 'ct1'].flatMap((f) => [[f, 'series', 'setupScanState', () => f], [f, 'night\'s summary', 'setupScanNights', (night) => `${night}_${f}`]]))('the line reads the families apart too (session 5, rule 9): when the %s %s cannot be read, that is said in its place and the other two are said as they are', async (broken, _what, collection, idOf) => {
    const NAMES = ['tf1', 'dv1', 'ct1'];
    const db = worldTo(NIGHTS[2]);
    await run(db, morningAfter(NIGHTS[2]), { families: FAMILIES });
    const whole = (await go(db, [], { families: undefined })).printed;
    const { code, printed } = await go(unreadable(db, collection, idOf(NIGHTS[2])), [], { families: undefined });
    expect([code, printed[0]]).toEqual([EXIT.FAILED, whole[0]]);
    for (const f of NAMES.filter((x) => x !== broken)) expect(blockOf(printed, f), f).toEqual(blockOf(whole, f));
    // its series unreadable: one line, and nothing is known of it. Its night's summary unreadable: the series is said as it is, and the night by its date
    const mine = collection === 'setupScanState' ? [UNREAD(broken)] : [blockOf(whole, broken)[0], UNREAD_NIGHT(NIGHTS[2])];
    expect(blockOf(printed, broken)).toEqual(mine);
    expect([printed.length, printed.join('\n').includes(AWAY.message)]).toEqual([whole.length - blockOf(whole, broken).length + mine.length, false]);
  });
  it('a waiting night whose summary cannot be read: the wait is said without its reason, everything else as it is, and the exit code is 1', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(NIGHTS[1]));
    const whole = (await go(db)).printed;
    const { code, printed } = await go(unreadable(db, 'setupScanNights', `${NIGHTS[1]}_tf1`));
    expect([code, whole[2].startsWith('waiting     ')]).toEqual([EXIT.FAILED, true]);
    expect(printed[2]).toBe(`waiting     the night of ${NIGHTS[1]} was first found waiting Dec 23, 5:35 AM Central and last Dec 23, 5:35 AM Central, on 1 morning, for a reason that COULD NOT BE READ (Error, code ${AWAY.code})`);
    expect([printed.length, printed.filter((l, i) => i !== 2)]).toEqual([whole.length, whole.filter((l, i) => i !== 2)]);
    expect(printed.join('\n')).not.toContain(AWAY.message);
  });
  it('a night asked for that has no summary, in a family whose waiting night\'s summary cannot be read: both are said, and the exit code is 1', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(NIGHTS[1]));
    const asked = '2026-12-18';
    const whole = await go(db, [asked]);
    const { code, printed } = await go(unreadable(db, 'setupScanNights', `${NIGHTS[1]}_tf1`), [asked]);
    expect([whole.code, whole.printed]).toEqual([EXIT.NO_NIGHT, ['project     a-made-up-project', `series      tf1: no summary for the night of ${asked}`]]);
    expect([code, printed]).toEqual([EXIT.FAILED, [...whole.printed, `waiting     the night of ${NIGHTS[1]} was first found waiting Dec 23, 5:35 AM Central and last Dec 23, 5:35 AM Central, on 1 morning, for a reason that COULD NOT BE READ (Error, code ${AWAY.code})`]]);
  });
  it('and when that family is stuck, the wait that could not be read is said once, in its STUCK line, and not again under the night asked for', async () => {
    const db = worldTo(S);
    for (const day of [1, 2, 3]) await run(db, new Date(morningAfter(NIGHTS[1]).getTime() + day * 86_400_000));
    const asked = '2026-12-18';
    const { code, printed } = await go(unreadable(db, 'setupScanNights', `${NIGHTS[1]}_tf1`), [asked]);
    expect([code, printed.length, printed[1].startsWith('STUCK       tf1: '), printed[1].includes(`, for a reason that COULD NOT BE READ (Error, code ${AWAY.code}). The repair`), printed[2]]).toEqual([EXIT.FAILED, 3, true, true, `series      tf1: no summary for the night of ${asked}`]);
  });
  it('a night asked for by its date whose summary cannot be read: said under that family\'s series, the other two as they are, with exit code 1 and not the code of a night that has no summary', async () => {
    const db = worldTo(NIGHTS[2]);
    await run(db, morningAfter(NIGHTS[2]), { families: FAMILIES });
    const whole = (await go(db, [NIGHTS[1]], { families: undefined })).printed;
    const { code, printed } = await go(unreadable(db, 'setupScanNights', `${NIGHTS[1]}_dv1`), [NIGHTS[1]], { families: undefined });
    expect([code, blockOf(printed, 'tf1'), blockOf(printed, 'ct1')]).toEqual([EXIT.FAILED, blockOf(whole, 'tf1'), blockOf(whole, 'ct1')]);
    expect(blockOf(printed, 'dv1')).toEqual([blockOf(whole, 'dv1')[0], UNREAD_NIGHT(NIGHTS[1])]);
    expect(printed.join('\n')).not.toContain(AWAY.message);
  });
  it.each([['waiting night\'s', NIGHTS[1]], ['last finished night\'s', S]])('a stuck night is said first for every family, also for the one whose %s summary cannot be read', async (_what, night) => {
    const db = worldTo(S);
    for (const day of [1, 2, 3]) await run(db, new Date(morningAfter(NIGHTS[1]).getTime() + day * 86_400_000), { families: FAMILIES });
    const whole = (await go(db, [], { families: undefined })).printed;
    const { code, printed } = await go(unreadable(db, 'setupScanNights', `${night}_tf1`), [], { families: undefined });
    const stuck = (lines) => lines.slice(1, 4);
    expect(stuck(whole).map((l) => l.slice(0, 16))).toEqual(['STUCK       tf1:', 'STUCK       dv1:', 'STUCK       ct1:']);
    const [was] = stuck(whole);
    const mine = night === S ? was : `${was.split(', for ')[0]}, for a reason that COULD NOT BE READ (Error, code ${AWAY.code}). The repair${was.split('. The repair')[1]}`;
    expect([code, stuck(printed)]).toEqual([EXIT.FAILED, [mine, ...stuck(whole).slice(1)]]);
    expect(blockOf(printed, 'tf1')).toEqual(night === S ? [blockOf(whole, 'tf1')[0], UNREAD_NIGHT(S), ...blockOf(whole, 'tf1').filter((l) => l.startsWith('LOOK AT     nights are due'))] : blockOf(whole, 'tf1'));
    expect([blockOf(printed, 'dv1'), blockOf(printed, 'ct1'), printed.join('\n').includes(AWAY.message)]).toEqual([blockOf(whole, 'dv1'), blockOf(whole, 'ct1'), false]);
  });
  it('a family that cannot be read ends the line with exit code 1, whatever the others are; an error with no code is said by its name alone', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S), { families: FAMILIES.slice(0, 2) });
    // `ct1` has no night yet (exit code 3 by itself) and `tf1` cannot be read: the failure is the code
    const bad = { ...db, collection: (name) => { const real = db.collection(name); return { ...real, doc: (id) => (name === 'setupScanState' && id === 'tf1' ? { ...real.doc(id), get: async () => { throw new RangeError(AWAY.message); } } : real.doc(id)) }; } };
    const { code, printed } = await go(bad, [], { families: undefined, now: () => morningAfter(S) });
    expect([code, printed[1].slice(0, 54), printed.at(-1), printed.join('\n').includes(AWAY.message)]).toEqual([EXIT.FAILED, 'series      tf1: COULD NOT BE READ (RangeError). Nothi', NONE('ct1'), false]);
    // with every series away each family is said so, and no line speaks of others that are "said as they are"
    const none = { ...db, collection: (name) => { const real = db.collection(name); return { ...real, doc: (id) => (name === 'setupScanState' ? { ...real.doc(id), get: async () => { throw Object.assign(new Error(AWAY.message), { code: AWAY.code }); } } : real.doc(id)) }; } };
    const all = await go(none, [], { families: undefined, now: () => morningAfter(S) });
    expect([all.code, all.printed.slice(1)]).toEqual([EXIT.FAILED, ['tf1', 'dv1', 'ct1'].map(UNREAD)]);
    expect((await go(db, [], { families: undefined, now: () => morningAfter(S) })).code).toBe(EXIT.NO_NIGHT);
  });
  it('it writes nothing', async () => {
    const db = worldTo(S);
    await run(db, morningAfter(S));
    const [before, writes] = [stored(db), db.log.writes];
    await go(db);
    expect([stored(db) === before, db.log.writes]).toEqual([true, writes]);
  });
  it.each([[['yesterday']], [[S, S]], [['--all']]])('refused arguments %j: nothing is loaded and no database is opened', async (argv) => {
    const { code, deps, printed } = await go(null, argv);
    expect([code, printed.length]).toEqual([EXIT.BAD_ARGS, 1]);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.getDb).not.toHaveBeenCalled();
  });
  it('no database, no series and no such night each say so, with their own exit code; no setting but the project\'s id is ever printed', async () => {
    const none = await go(null, [], { getDb: async () => { throw new Error('a planted key'); } });
    expect([none.code, none.printed]).toEqual([EXIT.NO_DB, ['project     a-made-up-project', 'setup-scan-night: no database (the Firebase settings are not set)']]);
    expect(await go(makeScanDb(), [], { env: () => ({}) })).toMatchObject({ code: EXIT.NO_NIGHT, printed: ['project     (not set)', NONE('tf1')] });
    const db = worldTo(S);
    await run(db, morningAfter(S));
    expect(await go(db, ['2026-12-18'])).toMatchObject({ code: EXIT.NO_NIGHT, printed: ['project     a-made-up-project', 'series      tf1: no summary for the night of 2026-12-18'] });
  });
  it('a time is US Central in either season; one that is not a time is said', () => {
    expect([centralOf('2026-07-16T11:45:00.000Z'), centralOf(null)]).toEqual(['Jul 16, 6:45 AM Central', '?']);
  });
  it('the script never writes, makes a request, or reads a key: by its own text and imports', () => {
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'setup-scan-night.mjs');
    const text = readFileSync(file, 'utf8');
    expect(importSpecifiersOf(text, file).sort()).toEqual([...['families', 'reader', 'series', 'store'].map((n) => `../api/_utils/setupScan/${n}.js`), '../api/_utils/firebaseAdmin.js', './loadLocalEnv.js', './loadLocalEnv.js', 'node:path', 'node:process', 'node:url'].sort());
    expect(stripComments(text, file)).not.toMatch(/\.(?:set|update|create|delete|add|commit)\s*\(|runTransaction|fetch\s*\(|EODHD|PRIVATE_KEY|create(?:Rows|Cases)|add(?:FillChecks|Endings)|finishNight|noteWaiting/);
  });
});
