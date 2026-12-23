// scripts/plan-wake-night.test.js
//
// The night's summary (scripts/plan-wake-night.mjs), run with doubles only: the script itself is never executed here. It
// reads one night's document and writes nothing; its lines say the night's state, the counts, and what to look at.
// Since beta task 3.2, session 2 it also reads the night's stored checks (one query) and prints one line of them.

import { describe, it, expect, vi } from 'vitest';

vi.mock('../src/config/planWakeFlags.js', () => ({ PLAN_WAKE_ENABLED: true }));

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runNight, linesOf, centralOf, EXIT, MOVES_TOGETHER } from './plan-wake-night.mjs';
import { runPlanWake } from '../api/_utils/planWakes/run.js';
import { makeWakeDb } from '../api/_utils/planWakes/__fixtures__/wakeDb.js';
import { stockDoc, downDoc, quietDoc, marketDoc, missingDoc, RESTATED } from '../api/_utils/planWakes/__fixtures__/moveFacts.js';
import { importSpecifiersOf, stripComments } from '../api/_utils/filmRoom/__fixtures__/jsSource.js';
import { NIGHT as CHECK_NIGHT, MORNING as CHECK_MORNING, UID as CHECK_UID, PLAN_ID as CHECK_PLAN, checkDbOf, runAt } from '../api/_utils/planChecks/__fixtures__/checkNight.js';

const NIGHT = '2026-12-15';
const MORNING = Date.parse('2026-12-16T11:45:00.000Z');
const plan = (planId, userId) => ({
  planId, userId, rev: 1, createdAt: '2026-11-13T15:00:00.000Z', status: 'following', choice: { symbol: 'AAA', option: 'follow' },
  nextCheck: { date: NIGHT, rule: 'first_check' }, health: { state: 'not_checked' }, known: [], research: { fields: { peers: { items: [], dropped: [] } } },
});
/** A night as the job really stores it. */
async function decided({ status = 200 } = {}) {
  const db = makeWakeDb({ 'ideaPlans/plan-1': plan('plan-1', 'u-1'), 'ideaPlans/plan-2': { ...plan('plan-2', 'u-2'), nextCheck: { date: '2026-12-22' } }, 'ideaPlans/plan-3': plan('plan-3', 'u-3') });
  await runPlanWake({
    db, now: () => MORNING, handlerStartMs: MORNING, apiKey: 'k', fetchImpl: async () => ({ ok: status === 200, status, json: async () => ({ earnings: [] }) }),
    admissionOf: (uid) => (uid === 'u-3' ? null : 'owner'), peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: { log() {}, error() {} },
  });
  return db;
}
async function go(db, argv = [], extra = {}) {
  const printed = [];
  const deps = { loadEnv: vi.fn(async () => {}), getDb: vi.fn(async () => db), print: (l) => printed.push(l), now: () => new Date(MORNING), ...extra };
  return { code: await runNight({ argv, ...deps }), printed, deps };
}

describe('the night\'s summary', () => {
  it('a complete night: its counts, US Central times, and nothing to look at; the latest night when none is named', async () => {
    const db = await decided();
    const { code, printed } = await go(db);
    expect(code).toBe(EXIT.OK);
    expect(printed).toEqual([
      `what wakes research: the night of ${NIGHT}, complete`,
      'runs        1; first Dec 16, 5:45 AM Central, last Dec 16, 5:45 AM Central; rules plan-wake/2',
      'plans       read 3: woken 1, not due 1, owner not admitted 1, ended 0, not judged 0',
      'woken by    check_date 1 (a plan with two reasons counts under each)',
      'earnings    complete: symbols read 1, failed 0, unknown 0; vendor requests 1; not woken for a report: none',
      'changed     (by the runs that recorded the night) wakes made 1 (open 1), opened 0, reinstated 0, only dates added 0, withdrawn none; requests answered 0, closed with their plan 0, waiting 0',
      `checks      none stored for the night (the check's own summary: node scripts/plan-check-night.mjs ${NIGHT})`,
      'LOOK AT     nothing',
    ]);
    expect((await go(db, [NIGHT])).printed).toEqual(printed);
    // the price-move wake's switch was off: the night holds nothing of a move, and no line of it is printed
    expect(printed.join('\n')).not.toMatch(/move/i);
  });
  it('a partial night says what is not finished and why', async () => {
    const { printed } = await go(await decided({ status: 503 }));
    expect(printed[0]).toBe(`what wakes research: the night of ${NIGHT}, partial`);
    expect(printed.filter((l) => l.startsWith('LOOK AT'))).toEqual([
      'LOOK AT     the night is not finished (earnings_not_read): the next scheduled run finishes it',
      'LOOK AT     the earnings read is failed: a report was not guessed; check dates were still woken',
    ]);
  });
  it('a night the last run left partial is not said to be finished later; before a holiday there is a second morning (review A-9, V-2)', () => {
    const at = (night, iso) => linesOf({ night, state: 'partial', partialWhy: ['earnings_not_read'], earnings: { state: 'partial' } }, Date.parse(iso)).find((l) => l.includes('not finished'));
    expect(at(NIGHT, '2026-12-16T12:44:59.000Z')).toContain('the next scheduled run finishes it');
    expect(at(NIGHT, '2026-12-16T12:45:00.000Z')).toContain('no run is left for it');
    expect(at('2026-12-24', '2026-12-25T18:00:00.000Z')).toContain('the next scheduled run finishes it');
    expect(at('2026-12-24', '2026-12-26T18:00:00.000Z')).toContain('no run is left for it');
  });
  it('every count that needs a person is on its own line', () => {
    const lines = linesOf({
      night: NIGHT, state: 'partial', partialWhy: ['writes_not_applied'], earnings: { state: 'complete' }, notApplied: { rev_moved: 2 }, wakesUnreadable: { state_unknown: 1 },
      plans: { notJudged: { peers_unreadable: 3 }, unreadable: 4, wakesOfPlansNotRead: 6 }, requestsUnreadable: 5, requestsUnused: { plan_missing: 7 }, missed: { count: 2, nights: ['2026-12-11', '2026-12-14'] },
    }).filter((l) => l.startsWith('LOOK AT'));
    expect(lines).toHaveLength(9);
    for (const want of ['writes_not_applied', 'rev_moved 2', 'state_unknown 1', 'peers_unreadable 3', 'cannot be read: 4', 'requests that cannot be read: 5', 'gone or cannot be read: 6', 'plan_missing 7', '2026-12-11, 2026-12-14']) expect(lines.join('\n')).toContain(want);
  });
  describe('the price-move wake\'s lines (rule version plan-wake/2): only for a night decided with its switch on', () => {
    const SECOND = MORNING + 3_600_000;
    const following = (planId, symbol, userId = 'u-1') => ({ ...plan(planId, userId), choice: { symbol, option: 'follow' }, nextCheck: { date: '2027-01-20', rule: 'first_check' } });
    const facts = (...docs) => Object.fromEntries(docs.map((d) => [`dailyRiskFacts/${d.session}_${d.symbol}`, d]));
    /** A night as the job really stores it with the switch on, read at `at`. */
    async function movedNight(seed, at = MORNING) {
      const db = makeWakeDb(seed);
      await runPlanWake({
        db, now: () => at, handlerStartMs: at, apiKey: 'k', fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ earnings: [] }) }),
        admissionOf: () => 'owner', peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: { log() {}, error() {} }, movesOn: true,
      });
      return db;
    }
    const moveLines = (printed) => printed.filter((l) => /^move/.test(l));
    const looks = (printed) => printed.filter((l) => l.startsWith('LOOK AT'));

    it('prints the move wakes, up and down, the "not known" nights by reason, the move wakes after a report, and the stocks with no document', async () => {
      const db = await movedNight({
        'ideaPlans/p-1': following('p-1', 'AAA'), 'ideaPlans/p-2': following('p-2', 'BBB'), 'ideaPlans/p-3': following('p-3', 'CCC'), 'ideaPlans/p-4': following('p-4', 'DDD'), 'ideaPlans/p-5': following('p-5', 'EEE'),
        ...facts(stockDoc({ night: NIGHT, symbol: 'AAA' }), downDoc({ night: NIGHT, symbol: 'BBB' }), quietDoc({ night: NIGHT, symbol: 'CCC' }), missingDoc('gap_in_window', { night: NIGHT, symbol: 'DDD' }),
          stockDoc({ night: NIGHT, symbol: 'EEE', restated: [...RESTATED] }), marketDoc({ night: NIGHT })),
      });
      const { code, printed } = await go(db);
      expect(code).toBe(EXIT.OK);
      expect(printed[0]).toBe(`what wakes research: the night of ${NIGHT}, complete`);
      expect(printed).toContain('woken by    unusual_move 2 (a plan with two reasons counts under each)');
      expect(moveLines(printed)).toEqual([
        'moves       followed plans 5, a move asked for 5 of them: woken by a move 2 (up 1, down 1), quiet 1, not known 2 (gap_in_window 1, split_restated 1), a move from before the plan was made 0; move wakes on the session after the plan\'s own report 0',
        'move facts  read: followed stocks a move was asked for 5, with a stored price fact 5, with no document 0; not known though the stored fact showed a move beyond the line: split_restated 1; the market\'s move known',
      ]);
      // the two lines sit between the earnings and what changed; the checks' line comes after what changed
      expect(printed.map((l) => l.split(' ')[0])).toEqual(['what', 'runs', 'plans', 'woken', 'earnings', 'moves', 'move', 'changed', 'checks', 'LOOK']);
      expect(looks(printed)).toEqual(['LOOK AT     nothing']);
    });
    it('some followed stocks have no stored price fact: how many, and that the next run reads again; after the last run, that none is made up', async () => {
      const seed = { 'ideaPlans/p-1': following('p-1', 'AAA'), 'ideaPlans/p-2': following('p-2', 'BBB'), 'ideaPlans/p-3': following('p-3', 'CCC'), ...facts(quietDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })) };
      const first = await go(await movedNight(seed));
      expect(first.printed[0]).toBe(`what wakes research: the night of ${NIGHT}, partial`);
      expect(moveLines(first.printed)[1]).toBe('move facts  read: followed stocks a move was asked for 3, with a stored price fact 1, with no document 2; not known though the stored fact showed a move beyond the line: none; the market\'s move known');
      expect(looks(first.printed)).toEqual([
        'LOOK AT     the night is not finished (move_facts_not_stored): the next scheduled run finishes it',
        'LOOK AT     2 of the 3 followed stocks had no stored price fact for the night: the next scheduled run reads again',
      ]);
      const last = await go(await movedNight(seed, SECOND), [], { now: () => new Date(SECOND) });
      expect(last.printed[0]).toBe(`what wakes research: the night of ${NIGHT}, complete`);
      expect(moveLines(last.printed)[0]).toContain('not known 2 (facts_not_stored 2)');
      expect(looks(last.printed)).toEqual(['LOOK AT     2 of the 3 followed stocks had no stored price fact for the night: no move wake for those stocks, and none is made up later']);
      // one stock alone is said too
      const one = { ...seed, ...facts(quietDoc({ night: NIGHT, symbol: 'BBB' })) };
      expect(looks((await go(await movedNight(one, SECOND), [], { now: () => new Date(SECOND) })).printed)).toEqual(['LOOK AT     1 of the 3 followed stocks had no stored price fact for the night: no move wake for those stocks, and none is made up later']);
      expect(looks((await go(await movedNight(one))).printed)).toEqual([
        'LOOK AT     the night is not finished (move_facts_not_stored): the next scheduled run finishes it',
        'LOOK AT     1 of the 3 followed stocks had no stored price fact for the night: the next scheduled run reads again',
      ]);
    });
    it('no followed stock has a stored price fact: it says in words that the nightly prices did not finish', async () => {
      const seed = { 'ideaPlans/p-1': following('p-1', 'AAA'), 'ideaPlans/p-2': following('p-2', 'BBB') };
      const last = await go(await movedNight(seed, SECOND), [], { now: () => new Date(SECOND) });
      expect(moveLines(last.printed)[1]).toBe('move facts  read: followed stocks a move was asked for 2, with a stored price fact 0, with no document 2; not known though the stored fact showed a move beyond the line: none; the market\'s move not known (facts_not_stored)');
      expect(looks(last.printed)).toEqual(['LOOK AT     none of the 2 followed stocks had a stored price fact for the night: the nightly prices did not finish; no move wake for the night, and none is made up later']);
      const first = await go(await movedNight(seed));
      expect(looks(first.printed)).toEqual([
        'LOOK AT     the night is not finished (move_facts_not_stored): the next scheduled run finishes it',
        'LOOK AT     none of the 2 followed stocks had a stored price fact for the night: the nightly prices did not finish; the next scheduled run reads again',
      ]);
    });
    const night = (moves, extra = {}) => ({ night: NIGHT, state: 'complete', partialWhy: [], earnings: { state: 'complete' }, moves: { read: true, afterOwnReport: 0, stocks: { asked: 0, stored: 0, notStored: 0 }, market: { known: true }, ...moves }, ...extra });
    const counts = (of, woken, followed = of) => ({ followed, of, woken, up: woken, down: 0, quiet: of - woken, notKnown: {}, withheld: {}, beforePlan: {} });
    it.each([
      [5, 20, true], [5, 5, true], [6, 24, true], [30, 100, true], [8, 32, true],
      [4, 4, false], [4, 16, false], [5, 21, false], [7, 29, false], [0, 0, false], [0, 40, false],
    ])('a move woke %i of %i followed plans: LOOK AT says so only at 5 plans or more AND a quarter or more of them (%s)', (woken, of, said) => {
      const lines = looks(linesOf(night({ plans: counts(of, woken) }), MORNING));
      expect(lines).toEqual(said ? [`LOOK AT     a move woke ${woken} of the ${of} followed plans in one night (at least 5, and at least a quarter of them): many stocks moved together`] : ['LOOK AT     nothing']);
      expect(MOVES_TOGETHER).toEqual({ plans: 5, share: 0.25 });
    });
    it('the share is of the followed plans, not only of the plans a move was asked for (the go\'s decision E; the review, MV-9)', () => {
      // 5 woken of the 12 plans a move was asked for is over a quarter of those; 21 plans are followed, and 5 is under a quarter of them
      const under = linesOf(night({ plans: counts(12, 5, 21) }), MORNING);
      expect(looks(under)).toEqual(['LOOK AT     nothing']);
      expect(moveLines(under)[0]).toContain('moves       followed plans 21, a move asked for 12 of them: woken by a move 5 (up 5, down 0), quiet 7,');
      expect(looks(linesOf(night({ plans: counts(12, 5, 20) }), MORNING))).toEqual(['LOOK AT     a move woke 5 of the 20 followed plans in one night (at least 5, and at least a quarter of them): many stocks moved together']);
    });
    it('the read failed at the latest run, after an earlier run woke plans for a move: the line says so, and does not say no plan was woken (the review, MV-6)', () => {
      const doc = night({ read: false, plans: { ...counts(3, 2), quiet: 0, notKnown: { facts_not_read: 1 } }, stocks: { asked: 3, stored: 0, notStored: 0 }, market: { known: false, reason: 'facts_not_read' } });
      expect(looks(linesOf(doc, MORNING + 3_600_000))).toEqual(['LOOK AT     the stored price facts could not be read at the night\'s latest run, so that run knew no stock\'s move (plans an earlier run woke for a move: 2): no further move wake for the night, and none is made up later']);
      expect(looks(linesOf(doc, MORNING))).toEqual(['LOOK AT     the stored price facts could not be read at the night\'s latest run, so that run knew no stock\'s move (plans an earlier run woke for a move: 2): the next scheduled run reads again']);
      expect(moveLines(linesOf(doc, MORNING))[0]).toContain('woken by a move 2 (up 2, down 0), quiet 0, not known 1 (facts_not_read 1)');
      // one plan alone is said too
      const one = night({ read: false, plans: { ...counts(3, 1), quiet: 0, notKnown: { facts_not_read: 2 } }, stocks: { asked: 3, stored: 0, notStored: 0 }, market: { known: false, reason: 'facts_not_read' } });
      expect(looks(linesOf(one, MORNING + 3_600_000))).toEqual(['LOOK AT     the stored price facts could not be read at the night\'s latest run, so that run knew no stock\'s move (plans an earlier run woke for a move: 1): no further move wake for the night, and none is made up later']);
    });
    it('the read failed, a version the wake does not know, and the echo after a report: each is said', () => {
      const failed = linesOf(night({ read: false, plans: { ...counts(3, 0), quiet: 0, notKnown: { facts_not_read: 3 } }, stocks: { asked: 3, stored: 0, notStored: 0 }, market: { known: false, reason: 'facts_not_read' } }), MORNING + 3_600_000);
      expect(moveLines(failed)[1]).toBe('move facts  NOT read: followed stocks a move was asked for 3, with a stored price fact 0, with no document 0; not known though the stored fact showed a move beyond the line: none; the market\'s move not known (facts_not_read)');
      expect(looks(failed)).toEqual(['LOOK AT     the stored price facts could not be read at the night\'s latest run, so that run knew no stock\'s move: no move wake for the night, and none is made up later']);
      const odd = linesOf(night({ plans: { ...counts(4, 1), quiet: 0, notKnown: { fact_version_unknown: 2, fact_unreadable: 1 }, beforePlan: { move_before_plan: 1 } }, afterOwnReport: 1, stocks: { asked: 4, stored: 4, notStored: 0 } }), MORNING);
      expect(moveLines(odd)[0]).toBe('moves       followed plans 4, a move asked for 4 of them: woken by a move 1 (up 1, down 0), quiet 0, not known 3 (fact_version_unknown 2, fact_unreadable 1), a move from before the plan was made 1; move wakes on the session after the plan\'s own report 1');
      expect(looks(odd)).toEqual(['LOOK AT     stored price facts the wake could not use: fact_version_unknown 2, fact_unreadable 1']);
      // a move beyond the line that made no wake, because the wake's own place holds a document that cannot be used
      const taken = linesOf(night({ plans: { ...counts(4, 1), quiet: 2, notKnown: { wake_unusable: 1 }, withheld: { wake_unusable: 1 } }, stocks: { asked: 4, stored: 4, notStored: 0 } }), MORNING);
      expect(moveLines(taken)[0]).toContain('not known 1 (wake_unusable 1)');
      expect(moveLines(taken)[1]).toContain('not known though the stored fact showed a move beyond the line: wake_unusable 1;');
      expect(looks(taken)).toEqual(['LOOK AT     a move beyond the line made no wake for 1 of the plans: the wake\'s own place holds a stored document that cannot be used']);
    });
    it('a night with no `moves` prints neither line, whatever else it holds', () => {
      const lines = linesOf({ night: NIGHT, state: 'complete', partialWhy: [], earnings: { state: 'complete' }, wokenBy: { check_date: 2 } }, MORNING);
      expect(lines.filter((l) => /move/i.test(l))).toEqual([]);
      expect(lines).toHaveLength(7);
    });
  });
  describe('the line of the night\'s checks, and the dates-only count (beta task 3.2, session 2)', () => {
    const checksLine = (printed) => printed.filter((l) => l.startsWith('checks'));
    const noneStored = (night) => `checks      none stored for the night (the check's own summary: node scripts/plan-check-night.mjs ${night})`;
    it('no check stored for the night: it says so, names the checks\' own script, and sits between what changed and LOOK AT', async () => {
      const { printed } = await go(await decided());
      expect(checksLine(printed)).toEqual([noneStored(NIGHT)]);
      expect(printed.map((l) => l.split(' ')[0])).toEqual(['what', 'runs', 'plans', 'woken', 'earnings', 'changed', 'checks', 'LOOK']);
    });
    it('a night with a stored check: the line counts it, by result, and how many paid nothing; nothing of the player is printed', async () => {
      // the check is a real one: the job, run with the doubles of planChecks/__fixtures__/checkNight.js
      const db = checkDbOf();
      const before = (await go(db, [CHECK_NIGHT], { now: () => new Date(CHECK_MORNING) })).printed;
      await runAt(db);
      const stored = Object.values(db.all('ideaChecks'));
      expect(stored).toHaveLength(1);
      expect(stored[0]).toMatchObject({ night: CHECK_NIGHT, userId: CHECK_UID, planId: CHECK_PLAN, symbol: 'DE', state: 'done', applied: true, result: 'quiet', paidSteps: 0 });
      const { code, printed } = await go(db, [CHECK_NIGHT], { now: () => new Date(CHECK_MORNING) });
      expect(code).toBe(EXIT.OK);
      expect(checksLine(printed)).toEqual([`checks      stored 1: applied 1 (quiet 1), not applied 0, still running 0; paid nothing 1 of 1; more: node scripts/plan-check-night.mjs ${CHECK_NIGHT}`]);
      // the latest night at that hour is the same night
      expect((await go(db, [], { now: () => new Date(CHECK_MORNING) })).printed).toEqual(printed);
      // planted: before the check ran, the same night's line said none was stored, and no other line differs
      expect(checksLine(before)).toEqual([noneStored(CHECK_NIGHT)]);
      expect(printed.filter((l) => !l.startsWith('checks'))).toEqual(before.filter((l) => !l.startsWith('checks')));
      // counts and codes only: no player, no plan, no stock, no id, no line a player reads
      const all = printed.join('\n');
      expect(stored[0].record.line.text.length).toBeGreaterThan(10);
      for (const never of [CHECK_UID, CHECK_PLAN, stored[0].checkId, stored[0].updateId, stored[0].claim.runId, stored[0].record.line.text]) expect(all).not.toContain(never);
      expect(all).not.toMatch(/\bDE\b/);
    });
    it('the read of the checks throws: the line says "not read", the rest of the night is printed all the same, and the error is never printed', async () => {
      const db = await decided();
      const good = (await go(db)).printed;
      const broken = { ...db, collection: (name) => { if (name === 'ideaChecks') throw new Error('secret in here'); return db.collection(name); } };
      const { code, printed } = await go(broken);
      expect(code).toBe(EXIT.OK);
      expect(checksLine(printed)).toEqual(['checks      not read']);
      expect(printed.filter((l) => !l.startsWith('checks'))).toEqual(good.filter((l) => !l.startsWith('checks')));
      expect(printed.join('\n')).not.toContain('secret');
      // planted: the same double with the checks readable prints the counted line
      expect(checksLine(good)).toEqual([noneStored(NIGHT)]);
    });
    it('linesOf prints no line of checks unless one is handed in; one handed in is printed as it is, after what changed', () => {
      const doc = { night: NIGHT, state: 'complete', partialWhy: [], earnings: { state: 'complete' } };
      const bare = linesOf(doc, MORNING);
      expect(bare.some((l) => l.startsWith('checks'))).toBe(false);
      expect(linesOf(doc, MORNING, null)).toEqual(bare);
      const withLine = linesOf(doc, MORNING, 'checks      a line');
      expect(withLine).toHaveLength(bare.length + 1);
      expect(withLine.filter((l) => l !== 'checks      a line')).toEqual(bare);
      expect(withLine.map((l) => l.split(' ')[0]).slice(-3)).toEqual(['changed', 'checks', 'LOOK']);
    });
    it('the `changed` line says how many wakes only had dates added', () => {
      const changed = (changes) => linesOf({ night: NIGHT, state: 'complete', partialWhy: [], earnings: { state: 'complete' }, changes }, MORNING).find((l) => l.startsWith('changed'));
      expect(changed({ created: { open: 2 }, opened: 1, reinstated: 0, noted: 3, withdrawn: {} })).toContain('wakes made 2 (open 2), opened 1, reinstated 0, only dates added 3, withdrawn none;');
      expect(changed({ created: { open: 2 }, opened: 1, reinstated: 4, noted: 0, withdrawn: {} })).toContain('reinstated 4, only dates added 0, withdrawn none;');
      // a night recorded before the count existed says it is not known, never zero
      expect(changed({ created: { open: 2 }, opened: 1, reinstated: 0, withdrawn: {} })).toContain('reinstated 0, only dates added ?, withdrawn none;');
    });
    it('a night no run decided: it says so, and the checks are never read', async () => {
      const db = makeWakeDb();
      const queries = db.log.queries.length;
      const { code, printed } = await go(db, ['2026-12-14']);
      expect(code).toBe(EXIT.NO_NIGHT);
      expect(checksLine(printed)).toEqual([]);
      expect(db.log.queries.slice(queries).map((q) => q.collection)).toEqual(['ideaWakeNights']);
    });
  });
  it('writes nothing and reads only the night\'s document and the night\'s checks', async () => {
    const db = await decided();
    const before = db.everything();
    const commits = db.log.commits.length;
    const queries = db.log.queries.length;
    await go(db);
    expect(db.everything()).toEqual(before);
    expect(db.log.commits.length).toBe(commits);
    const asked = db.log.queries.slice(queries);
    expect(asked.map((q) => q.collection)).toEqual(['ideaWakeNights', 'ideaChecks']);
    // the checks: one equality on the night, no ordering, so no index of its own
    expect(asked[1]).toEqual({ collection: 'ideaChecks', where: [['night', '==', NIGHT]], orderBy: null, limit: null, select: null });
  });
  it('a night with a stored check: the script still writes nothing', async () => {
    const db = checkDbOf();
    await runAt(db);
    const before = db.everything();
    const commits = db.log.commits.length;
    await go(db, [CHECK_NIGHT], { now: () => new Date(CHECK_MORNING) });
    expect(db.everything()).toEqual(before);
    expect(db.log.commits.length).toBe(commits);
  });
  it.each([[['yesterday']], [['2026-12-25']], [['2026-12-19']], [[NIGHT, NIGHT]], [['--all']]])('refused arguments %j: nothing is loaded and no database is opened', async (argv) => {
    const { code, deps, printed } = await go(null, argv);
    expect(code).toBe(EXIT.BAD_ARGS);
    expect(deps.loadEnv).not.toHaveBeenCalled();
    expect(deps.getDb).not.toHaveBeenCalled();
    expect(printed.join('\n')).not.toContain(argv[0]);
  });
  it('no database, and no night: each says so, with its own exit code', async () => {
    expect((await go(null, [], { getDb: async () => { throw new Error('secret in here'); } }))).toMatchObject({ code: EXIT.NO_DB, printed: ['plan-wake-night: no database (the Firebase settings are not set)'] });
    expect(await go(makeWakeDb(), ['2026-12-14'])).toMatchObject({ code: EXIT.NO_NIGHT, printed: ['plan-wake-night: no run has decided the night of 2026-12-14'] });
  });
  it('a time is US Central in either season; one that is not a time is said', () => {
    expect(centralOf('2026-07-16T11:45:00.000Z')).toBe('Jul 16, 6:45 AM Central');
    expect(centralOf(null)).toBe('?');
  });
  it('the script never writes, asks a vendor, or reads a key: by its own text and imports', () => {
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'plan-wake-night.mjs');
    const text = readFileSync(file, 'utf8');
    // the two planChecks modules are pure counting (night.js) and one read (reader.js): neither writes
    expect(importSpecifiersOf(text, file).sort()).toEqual(['../api/_utils/firebaseAdmin.js', '../api/_utils/planChecks/night.js', '../api/_utils/planChecks/reader.js', '../api/_utils/planWakes/model.js', '../api/_utils/planWakes/store.js', './loadLocalEnv.js', './loadLocalEnv.js', 'node:path', 'node:process', 'node:url']);
    expect(stripComments(text, file)).not.toMatch(/\.(?:set|update|create|delete|add|commit)\s*\(|runTransaction|fetch\s*\(|EODHD|process\.env/);
  });
});
