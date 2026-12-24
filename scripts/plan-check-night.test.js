// scripts/plan-check-night.test.js
//
// One night's checks on followed plans, counted (scripts/plan-check-night.mjs), run with doubles only: the script itself
// is never executed here. It reads the night's stored checks and the plans still woken, writes nothing, and prints counts
// and codes: no player, no plan, no stock and no line a player reads.
//
// The stored checks are REAL ones: the job, run with the doubles of api/_utils/planChecks/__fixtures__/checkNight.js.

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCheckNight, EXIT } from './plan-check-night.mjs';
import { importSpecifiersOf, stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { makeWakeDb } from '../api/_utils/planWakes/__fixtures__/wakeDb.js';
import { CHECK_RUN_SCHEMA_ID, CLAIM_STALE_MS, checkIdOf } from '../api/_utils/planChecks/model.js';
import {
  NIGHT, MORNING, UID, PLAN_ID, checkDbOf, seedOf, planOfNight, runAt, vendorOf, modelOf, searchOf, headlineOf,
} from '../api/_utils/planChecks/__fixtures__/checkNight.js';

const AFTER_THE_RUNS = Date.parse('2026-12-19T14:00:00.000Z'); // the same Saturday, after the morning's last run
async function go(db, argv = [], extra = {}) {
  const printed = [];
  const deps = { loadEnv: vi.fn(async () => {}), getDb: vi.fn(async () => db), print: (l) => printed.push(l), now: () => new Date(MORNING), ...extra };
  return { code: await runCheckNight({ argv, ...deps }), printed, deps };
}
const looks = (printed) => printed.filter((l) => l.startsWith('LOOK AT'));
const lineOf = (printed, name) => printed.find((l) => l.startsWith(name));

describe('the night\'s checks, counted', () => {
  it('a night with an applied check: the whole summary, ending "LOOK AT     nothing"; the latest night when none is named', async () => {
    const db = checkDbOf();
    await runAt(db);
    const { code, printed } = await go(db, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(printed).toEqual([
      `the check on a followed plan: the night of ${NIGHT}`,
      'checks      stored 1: applied 1, not applied 0, still running 0',
      'results     quiet 1, read_through 0, strained 0, wrong_if 0, data_gap 0; plans ended by code 0',
      'woken by    check_date 1 (a check with two reasons counts under each); moves of record 0',
      'paid        of the 1 applied checks, nothing 1 (100%); paid steps 0 (first 0, second 0, searches 0), 0.00 a check; refused by the ledger: none; steps that failed: none',
      'money       every stored check, applied or not: paid steps 0 (first 0, second 0; a lost call counts as made), searches 0; cost known $0.0000; steps whose cost is not known 0 (charged at the amount set aside); on checks not applied or still running: 0 steps, $0.0000',
      'gaps        results that are a gap, by reason: none; every gap met: none',
      'updates     written 1, not sent: none; items 0, 0.00 a check',
      'headlines   stored 0, with no publication 0; shown with no publication 0; news reads cut at the vendor\'s limit 0',
      'wakes       closed without a check of their own: none; closed or withdrawn while a check ran 0; checks that answered a wake of an earlier night 0',
      'left woken  0 plans: no check started 0, held behind an earlier night\'s unfinished check 0, check still running 0, check not applied 0, woken again since their check 0',
      'other       fact sheet not stored: none; counted the stock alone 0',
      'LOOK AT     nothing',
    ]);
    // none named: the latest night a run would check, which that Saturday morning is Friday's
    expect((await go(db)).printed).toEqual(printed);
  });
  it('a check that paid for both steps and a search: the paid line says so, and there is still nothing to look at', async () => {
    const db = checkDbOf();
    await runAt(db, {
      vendor: vendorOf({ headlines: [headlineOf({ n: 1 }), headlineOf({ n: 2, text: 'short' })] }),
      model: modelOf({ one: { flagged: [1, 2] }, two: { verdict: 'none', item: null, quote: null, line: null } }),
      search: searchOf([{ url: 'https://www.example.com/a', title: 'Deere dealers report', host: 'www.example.com', publishedDate: NIGHT, highlights: ['Dealers report inventories falling for a third month in a row, the company said.'] }]),
    });
    const { printed } = await go(db, [NIGHT]);
    expect(lineOf(printed, 'paid')).toBe('paid        of the 1 applied checks, nothing 0 (0%); paid steps 2 (first 1, second 1, searches 1), 2.00 a check; refused by the ledger: none; steps that failed: none');
    expect(lineOf(printed, 'money')).toBe('money       every stored check, applied or not: paid steps 2 (first 1, second 1; a lost call counts as made), searches 1; cost known $0.0330; steps whose cost is not known 0 (charged at the amount set aside); on checks not applied or still running: 0 steps, $0.0000');
    expect(lineOf(printed, 'headlines')).toBe('headlines   stored 2, with no publication 0; shown with no publication 0; news reads cut at the vendor\'s limit 0');
    expect(looks(printed)).toEqual(['LOOK AT     nothing']);
  });
  it('a woken plan with no check: "no check was started", and what happens next by whether a run is still to come', async () => {
    const db = checkDbOf();
    const { code, printed } = await go(db, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(printed).toHaveLength(13);
    expect(lineOf(printed, 'checks')).toBe('checks      stored 0: applied 0, not applied 0, still running 0');
    expect(lineOf(printed, 'paid')).toBe('paid        of the 0 applied checks, nothing 0 (no check yet); paid steps 0 (first 0, second 0, searches 0), ? a check; refused by the ledger: none; steps that failed: none');
    expect(lineOf(printed, 'left woken')).toBe('left woken  1 plans: no check started 1, held behind an earlier night\'s unfinished check 0, check still running 0, check not applied 0, woken again since their check 0');
    expect(looks(printed)).toEqual(['LOOK AT     woken plans no check was started for: 1 (not reached in the run\'s time, the player no longer admitted, or the plan\'s last check cannot be read; their wakes stay open: a run of the job still to come takes them up)']);
    // after the morning's last run, the same night says the next morning takes them up
    expect(looks((await go(db, [NIGHT], { now: () => new Date(AFTER_THE_RUNS) })).printed)).toEqual(['LOOK AT     woken plans no check was started for: 1 (not reached in the run\'s time, the player no longer admitted, or the plan\'s last check cannot be read; their wakes stay open: no run is left for this night: the next morning\'s run takes them up; none is paid twice)']);
    // planted: once the job has run, the same night has nothing to look at
    await runAt(db);
    expect(looks((await go(db, [NIGHT])).printed)).toEqual(['LOOK AT     nothing']);
  });
  it('a check a run left unfinished is said, and one a run is still working on is not', async () => {
    const running = (planId, claimedAt) => ({
      schema: CHECK_RUN_SCHEMA_ID, checkId: checkIdOf({ planId, night: NIGHT }), planId, userId: 'player-x', symbol: 'DE', night: NIGHT,
      state: 'running', claim: { runId: 'run-x', at: new Date(claimedAt).toISOString() }, startedAt: new Date(claimedAt).toISOString(), updatedAt: new Date(claimedAt).toISOString(), steps: {}, lateWakes: [],
    });
    const db = checkDbOf();
    await runAt(db);
    const young = running('plan-young', MORNING - 1_000);
    db.put(`ideaChecks/${young.checkId}`, young);
    const first = await go(db, [NIGHT]);
    expect(lineOf(first.printed, 'checks')).toBe('checks      stored 2: applied 1, not applied 0, still running 1');
    expect(looks(first.printed)).toEqual(['LOOK AT     nothing']);
    const stale = running('plan-stale', MORNING - CLAIM_STALE_MS);
    db.put(`ideaChecks/${stale.checkId}`, stale);
    const second = await go(db, [NIGHT]);
    expect(lineOf(second.printed, 'checks')).toBe('checks      stored 3: applied 1, not applied 0, still running 2');
    expect(looks(second.printed)).toEqual(['LOOK AT     checks a run left unfinished: 1 (a run of the job still to come takes them up; a paid call that was lost is not made again)']);
  });
  it('a plan held behind an EARLIER night\'s unfinished check: the script reads the checks still running, counts the plan by itself, and prints neither the plan nor the night', async () => {
    const db = checkDbOf();
    // Thursday night's check of the same plan, left unfinished by a run that failed
    const earlier = { schema: CHECK_RUN_SCHEMA_ID, checkId: checkIdOf({ planId: PLAN_ID, night: '2026-12-17' }), planId: PLAN_ID, userId: UID, symbol: 'DE', night: '2026-12-17', state: 'running', claim: { runId: 'run-thursday', at: '2026-12-18T13:05:00.000Z' }, startedAt: '2026-12-18T13:05:00.000Z', updatedAt: '2026-12-18T13:05:00.000Z', steps: {}, lateWakes: [] };
    db.put(`ideaChecks/${earlier.checkId}`, earlier);
    const { code, printed } = await go(db, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(lineOf(printed, 'checks')).toBe('checks      stored 0: applied 0, not applied 0, still running 0');
    expect(lineOf(printed, 'left woken')).toBe('left woken  1 plans: no check started 0, held behind an earlier night\'s unfinished check 1, check still running 0, check not applied 0, woken again since their check 0');
    expect(looks(printed)).toEqual(['LOOK AT     checks of an EARLIER night still unfinished: 1, on 1 plans (a plan is not checked again until its earlier check finishes; woken tonight and held behind one: 1). A check that fails the same way on every run stays here until someone looks']);
    for (const never of [PLAN_ID, UID, '2026-12-17', 'run-thursday', earlier.checkId]) expect(printed.join('\n')).not.toContain(never);
    // the job's next run takes the earlier check up FIRST (here it has no wake of its own night left to answer, so it
    // is closed as not applied), and only then checks the plan for tonight: after it, nothing is left to look at
    const out = await runAt(db, { at: MORNING });
    expect(out).toMatchObject({ unfinished: 1, unfinishedTaken: 1, behindUnfinished: 0, outcomes: { no_wakes: 1, applied: 1 } });
    expect(db.peek(`ideaChecks/${earlier.checkId}`)).toMatchObject({ state: 'done', applied: false, notApplied: 'no_wakes_left' });
    const after = await go(db, [NIGHT]);
    expect(lineOf(after.printed, 'left woken')).toBe('left woken  0 plans: no check started 0, held behind an earlier night\'s unfinished check 0, check still running 0, check not applied 0, woken again since their check 0');
    expect(looks(after.printed)).toEqual(['LOOK AT     nothing']);
  });
  it('the checks still running cannot be read: it says so, counts the rest, and prints nothing of the failure', async () => {
    const db = checkDbOf();
    await runAt(db);
    let asked = 0;
    // the night's own checks are read first; the second read of the store, by state, fails
    const broken = { ...db, collection: (name) => { if (name === 'ideaChecks') { asked += 1; if (asked === 2) throw new Error('secret in here'); } return db.collection(name); } };
    const { code, printed } = await go(broken, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(lineOf(printed, 'checks')).toBe('checks      stored 1: applied 1, not applied 0, still running 0');
    expect(looks(printed)).toEqual(['LOOK AT     the unfinished checks of earlier nights were not read, so a plan held behind one is counted under "no check started"']);
    expect(printed.join('\n')).not.toContain('secret');
  });
  it('the latest night when none is named follows the clock: on Tuesday morning it is Monday\'s', async () => {
    const db = checkDbOf();
    await runAt(db);
    const queries = db.log.queries.length;
    const { code, printed } = await go(db, [], { now: () => new Date('2026-12-22T12:00:00.000Z') });
    expect(code).toBe(EXIT.OK);
    expect(printed[0]).toBe('the check on a followed plan: the night of 2026-12-21');
    expect(lineOf(printed, 'checks')).toBe('checks      stored 0: applied 0, not applied 0, still running 0');
    expect(db.log.queries.slice(queries)[0].where).toEqual([['night', '==', '2026-12-21']]);
  });
  it('the plans still woken cannot be read: it says "not read" and that "not reached" is not known, and the checks are still counted', async () => {
    const db = checkDbOf();
    await runAt(db);
    const broken = { ...db, collection: (name) => { if (name === 'ideaWakes') throw new Error('secret in here'); return db.collection(name); } };
    const { code, printed } = await go(broken, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(lineOf(printed, 'checks')).toBe('checks      stored 1: applied 1, not applied 0, still running 0');
    expect(lineOf(printed, 'left woken')).toBe('left woken  not read');
    expect(looks(printed)).toEqual(['LOOK AT     the plans still woken were not read, so "not reached" is not known for this night']);
    expect(printed.join('\n')).not.toContain('secret');
  });
});

describe('what it refuses, and what it says when it cannot run', () => {
  it.each([[['yesterday']], [['2026-12-25']], [['2026-12-19']], [[NIGHT, NIGHT]], [['--all']], [['']], [[`${NIGHT} `]]])('refused arguments %j: nothing is loaded and no database is opened', async (argv) => {
    const { code, deps, printed } = await go(null, argv);
    expect(code).toBe(EXIT.BAD_ARGS);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.getDb).not.toHaveBeenCalled();
    expect(printed).toEqual(['plan-check-night: give one market session as YYYY-MM-DD, or nothing for the latest night']);
  });
  it('planted: the same night, given properly, is read', async () => {
    const { code, deps } = await go(checkDbOf(), [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(deps.loadEnv).toHaveBeenCalledTimes(1);
    expect(deps.getDb).toHaveBeenCalledTimes(1);
  });
  it('a day the calendar does not reach, with no night named: it says so and opens nothing', async () => {
    const { code, deps, printed } = await go(null, [], { now: () => new Date('2040-01-05T12:00:00.000Z') });
    expect(code).toBe(EXIT.BAD_ARGS);
    expect(printed).toEqual(['plan-check-night: the calendar names no completed session for today']);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.getDb).not.toHaveBeenCalled();
  });
  it('no database: it says so with its own exit code, and never prints the error\'s message', async () => {
    const { code, printed } = await go(null, [NIGHT], { getDb: async () => { throw new Error('secret in here: the key is abc'); } });
    expect(code).toBe(EXIT.NO_DB);
    expect(printed).toEqual(['plan-check-night: no database (the Firebase settings are not set)']);
    expect(EXIT).toEqual({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_DB: 4 });
  });
  it('the checks cannot be read: the run fails, and nothing of the error is printed by it', async () => {
    const db = checkDbOf();
    const broken = { ...db, collection: (name) => { if (name === 'ideaChecks') throw new Error('secret in here'); return db.collection(name); } };
    const printed = [];
    await expect(runCheckNight({ argv: [NIGHT], loadEnv: async () => {}, getDb: async () => broken, print: (l) => printed.push(l), now: () => new Date(MORNING) })).rejects.toThrow();
    // no half summary: a night whose checks were not read prints no count at all
    expect(printed).toEqual([]);
  });
});

describe('it only reads', () => {
  it('writes nothing; its queries are the night\'s checks and the wake reader\'s own', async () => {
    const db = checkDbOf();
    await runAt(db);
    const before = db.everything();
    const commits = db.log.commits.length;
    const queries = db.log.queries.length;
    await go(db, [NIGHT]);
    expect(db.everything()).toEqual(before);
    expect(db.log.commits.length).toBe(commits);
    const asked = db.log.queries.slice(queries);
    expect(asked.map((q) => q.collection)).toEqual(['ideaChecks', 'ideaWakes', 'ideaChecks']);
    // the checks: one equality on the night; the wakes: the wake reader's own one equality on the state; then the
    // checks still running, of any night: one equality on the state
    expect(asked[0]).toEqual({ collection: 'ideaChecks', where: [['night', '==', NIGHT]], orderBy: null, limit: null, select: null });
    expect(asked[1].where).toEqual([['state', '==', 'open']]);
    expect(asked[1].orderBy).toBe(null);
    expect(asked[2]).toEqual({ collection: 'ideaChecks', where: [['state', '==', 'running']], orderBy: null, limit: null, select: null });
  });
  it('a night with woken plans and no check: it still writes nothing', async () => {
    const db = checkDbOf();
    const before = db.everything();
    const commits = db.log.commits.length;
    await go(db, [NIGHT]);
    expect(db.everything()).toEqual(before);
    expect(db.log.commits.length).toBe(commits);
  });
  it('an empty database: zeros, and nothing written', async () => {
    const db = makeWakeDb();
    const { code, printed } = await go(db, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    expect(lineOf(printed, 'checks')).toBe('checks      stored 0: applied 0, not applied 0, still running 0');
    expect(db.everything()).toEqual({});
  });
  it('the script never writes, asks a vendor or a model, or reads a key: by its own text and imports', () => {
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'plan-check-night.mjs');
    const text = readFileSync(file, 'utf8');
    expect(importSpecifiersOf(text, file).sort()).toEqual([
      '../api/_utils/firebaseAdmin.js', '../api/_utils/planChecks/night.js', '../api/_utils/planChecks/reader.js', '../api/_utils/planWakes/model.js', '../api/_utils/planWakes/reader.js',
      './loadLocalEnv.js', './loadLocalEnv.js', 'node:path', 'node:process', 'node:url',
    ]);
    const code = stripComments(text, file);
    expect(code).not.toMatch(/\.(?:set|update|create|delete|add|commit)\s*\(|runTransaction|fetch\s*\(|EODHD|ANTHROPIC|EXA|process\.env/);
    // nothing runs on import: the one call of the summary sits behind the "run directly" test
    expect(code.match(/runCheckNight\s*\(/g)).toHaveLength(2);
    expect(code).toMatch(/if \(isDirectRun\(import\.meta\.url, process\.argv\[1\]\)\) \{\s*runCheckNight\(/);
  });
});

describe('it prints no player, no plan, no stock and no line a player reads', () => {
  const PLANTED_PLAN = 'plan-PLANTED-7731';
  const PLANTED_PLAYER = 'player-PLANTED-5512';
  const PLANTED_RUN = 'run-PLANTED-9001';
  /** Every text value in a document, however deep. */
  function textsOf(v, out = []) {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) v.forEach((x) => textsOf(x, out));
    else if (v !== null && typeof v === 'object') Object.values(v).forEach((x) => textsOf(x, out));
    return out;
  }
  async function paidNight() {
    const db = checkDbOf(seedOf({ plan: planOfNight({ planId: PLANTED_PLAN, userId: PLANTED_PLAYER }) }));
    await runAt(db, {
      runId: PLANTED_RUN,
      vendor: vendorOf({ headlines: [headlineOf({ n: 1 }), headlineOf({ n: 2, text: 'short' })] }),
      model: modelOf({ one: { flagged: [1, 2] }, two: { verdict: 'none', item: null, quote: null, line: null } }),
      search: searchOf([{ url: 'https://www.example.com/a', title: 'Deere dealers report', host: 'www.example.com', publishedDate: NIGHT, highlights: ['Dealers report inventories falling for a third month in a row, the company said.'] }]),
    });
    return db;
  }
  it('a real paid check, its update and its closed wakes: none of their words is printed', async () => {
    const db = await paidNight();
    const stored = Object.values(db.all('ideaChecks'))[0];
    const update = Object.values(db.all('ideaUpdates'))[0];
    // the row stands on documents that hold all of it
    expect(stored).toMatchObject({ userId: PLANTED_PLAYER, planId: PLANTED_PLAN, symbol: 'DE', paidSteps: 2 });
    expect(stored.claim.runId).toBe(PLANTED_RUN);
    expect(update.line.text.length).toBeGreaterThan(10);
    expect(stored.record.inputs.news.items).toHaveLength(2);
    const printed = [...(await go(db, [NIGHT])).printed, ...(await go(db, [NIGHT], { now: () => new Date(AFTER_THE_RUNS) })).printed].join('\n');
    for (const never of [PLANTED_PLAN, PLANTED_PLAYER, PLANTED_RUN, 'PLANTED', 'Deere', 'reuters', 'example.com', 'https://', stored.checkId, stored.updateId, update.line.text]) expect(printed).not.toContain(never);
    expect(printed).not.toMatch(/\bDE\b/);
    // every text of the stored check and of the update that is 12 characters or longer (an id, a title, an address, a
    // time, a hash, a line), but a result's own name: none is printed
    const long = [...new Set([...textsOf(stored), ...textsOf(update)].filter((t) => t.length >= 12 && t !== 'read_through'))];
    expect(long.length).toBeGreaterThan(40);
    for (const t of long) expect(printed, t).not.toContain(t);
  });
  it('a woken plan with no check: its player, its plan and its wake are counted and never named', async () => {
    const db = checkDbOf(seedOf({ plan: planOfNight({ planId: PLANTED_PLAN, userId: PLANTED_PLAYER }) }));
    const wakeIds = Object.keys(db.all('ideaWakes'));
    expect(wakeIds).toHaveLength(1);
    const printed = (await go(db, [NIGHT])).printed.join('\n');
    expect(printed).toContain('no check started 1');
    for (const never of [PLANTED_PLAN, PLANTED_PLAYER, 'PLANTED', wakeIds[0]]) expect(printed).not.toContain(never);
    expect(printed).not.toMatch(/\bDE\b/);
  });
  it('stored checks whose EVERY text is planted, and a planted open wake: nothing planted is printed; free text where a code belongs prints as "other"', async () => {
    const db = await paidNight();
    const real = Object.values(db.all('ideaChecks'))[0];
    let n = 0;
    const KEEP = new Set(['schema', 'night', 'state', 'checkId']);
    const plant = (v, top = false) => {
      if (typeof v === 'string') { n += 1; return `PLANTED secret words ${n}`; }
      if (Array.isArray(v)) return v.map((x) => plant(x));
      if (v !== null && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, top && KEEP.has(k) ? x : plant(x)]));
      return v;
    };
    const copyOf = (planId, change = () => {}) => {
      const doc = structuredClone(real);
      doc.checkId = checkIdOf({ planId, night: NIGHT });
      doc.lateWakes = [{ wakeId: 'w1', reason: 'unusual_move', openedNight: NIGHT }];
      doc.record.gaps = [{ code: 'reading_not_finished', why: 'model_error', symbol: 'DE' }];
      doc.record.items = [{ kind: 'headline', title: 'A headline', publication: 'Reuters', quote: 'word for word' }];
      const planted = plant(doc, true);
      change(planted);
      return planted;
    };
    for (const doc of [copyOf('plan-a'), copyOf('plan-b', (d) => { d.result = 'data_gap'; }), copyOf('plan-c', (d) => { d.applied = false; })]) db.put(`ideaChecks/${doc.checkId}`, doc);
    // an open wake whose every text is planted too (the reader counts it as one that cannot be used, or as a woken plan)
    const wake = Object.values(checkDbOf().all('ideaWakes'))[0];
    db.put('ideaWakes/planted-wake', { ...plant(wake), wakeId: 'planted-wake', state: 'open', opened: { ...wake.opened } });
    expect(n).toBeGreaterThan(300);
    const { code, printed } = await go(db, [NIGHT]);
    expect(code).toBe(EXIT.OK);
    const all = printed.join('\n');
    expect(all).not.toContain('PLANTED');
    expect(all).not.toContain('secret');
    expect(all).not.toMatch(/\bDE\b/);
    // the planted texts were counted where a code was expected, under "other"
    expect(lineOf(printed, 'checks')).toBe('checks      stored 4: applied 3, not applied 1, still running 0');
    expect(lineOf(printed, 'gaps')).toBe('gaps        results that are a gap, by reason: other 1; every gap met: other:other 2');
    expect(lineOf(printed, 'wakes')).toContain('closed without a check of their own: other 3;');
    expect(looks(printed)).toContain('LOOK AT     checks not applied: other 1');
  });
});
