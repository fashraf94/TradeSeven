// api/_utils/planChecks/run.tooLarge.test.js
//
// THE NIGHTLY JOB OF THE CHECK WHEN A REQUEST IS BUILT LARGER THAN ITS CEILING (beta task 3.2, session 2; rule 6).
// The review of the job asked for this row end to end (docs/audits/20261223_PLAN_CHECK_SESSION2_REVIEW.md, JQ-6): the
// money was set aside before the request was built, so a request that turns out too large must still close its
// reservation, make no model call, and leave a gap by name.
//
// The news reader cuts an article before the check sees it, so no real night builds an oversized request. The one
// thing this file replaces is the size test itself (spend.js `checkRequestOverOf`), for the step a row names; every
// other export of spend.js is the real one, and everything else is the same real modules and the same doubles as
// run.test.js. No request leaves this file and nothing is paid.

import { describe, it, expect, vi, afterEach } from 'vitest';

const over = vi.hoisted(() => ({ steps: [], asked: [] }));
vi.mock('./spend.js', async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    checkRequestOverOf: (args) => {
      over.asked.push(args.step);
      return over.steps.includes(args.step) ? { systemBytes: 1, userBytes: 2, maxBytes: 1 } : real.checkRequestOverOf(args);
    },
  };
});

const { checkIdOf, checkOpIdOf, updateIdOf } = await import('./model.js');
const {
  NIGHT, UID, PLAN_ID, planOfNight, seedOf, checkDbOf, headlineOf, vendorOf, modelOf, searchOf, runAt, wakesAfter, moveFactOf, factDocs,
} = await import('./__fixtures__/checkNight.js');

afterEach(() => { over.steps = []; over.asked = []; vi.restoreAllMocks(); });

const CHECK_ID = checkIdOf({ planId: PLAN_ID, night: NIGHT });
const checkIn = (db) => db.peek(`ideaChecks/${CHECK_ID}`);
const updateIn = (db) => db.peek(`ideaUpdates/${updateIdOf(CHECK_ID)}`);
const ledgerIn = (db) => db.peek(`playerSpend/${UID}`);
const opIn = (db, step) => db.peek(`playerSpend/${UID}/ops/${checkOpIdOf({ checkId: CHECK_ID, step })}`);
/** A plan woken by an unusual move alone: its check goes straight to step two, with one search. */
const moveOnly = () => {
  const plan = planOfNight();
  return checkDbOf(seedOf({ plan, nights: [], more: { ...wakesAfter(plan, [{ night: NIGHT, move: moveFactOf() }]), ...factDocs(moveFactOf()) } }));
};

describe('a request built larger than its ceiling (rule 6: a reservation is always settled or released)', () => {
  it('step one: no model call; its reservation is released, nothing is charged, and the result is a gap by name', async () => {
    over.steps = ['one'];
    const db = checkDbOf();
    const model = modelOf({});
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf()] }), model });
    expect(over.asked).toEqual(['one']);
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 0 });
    const check = checkIn(db);
    expect(check.steps.one).toMatchObject({ state: 'settled', close: 'release', called: false, searched: false, costUsd: null, costUnknown: false, ledger: 'ok' });
    expect(check.record.paid.map((p) => [p.step, p.called, p.failed, p.costUnknown])).toEqual([['one', false, 'request_too_large', false]]);
    expect(check.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: 'request_too_large' }));
    expect(opIn(db, 'one')).toMatchObject({ state: 'released' });
    expect(ledgerIn(db).open).toEqual({});
    expect(updateIn(db).line.by).toBe('code');
  });

  it('step two, after its search was made and paid for: no model call; the search is settled at what it reported, and the result is a gap, never "no public cause found"', async () => {
    over.steps = ['two'];
    const db = moveOnly();
    const model = modelOf({});
    const search = searchOf([{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: NIGHT, highlights: ['(made up) Machinery makers fell with the wider market.'] }]);
    const out = await runAt(db, { model, search });
    expect(search.asked).toHaveLength(1);
    expect(over.asked).toEqual(['two']);
    expect(model.calls).toEqual([]);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 0 });
    const check = checkIn(db);
    expect(check.steps.two).toMatchObject({ state: 'settled', close: 'settle', called: false, searched: true, costUsd: null, searchCostUsd: 0.005, costUnknown: false, ledger: 'ok' });
    expect(check.record.paid.map((p) => [p.step, p.called, p.searched, p.failed, p.searchCostUsd])).toEqual([['two', false, true, 'request_too_large', 0.005]]);
    expect(opIn(db, 'two')).toMatchObject({ state: 'settled', searchesMade: 1, attemptsMade: 0 });
    expect(ledgerIn(db).open).toEqual({});
    expect(check.result).toBe('data_gap');
    expect(check.reason).not.toMatch(/moved/);
  });

  it('step two, built on the things in hand after its search did not answer: no model call; the failed search is settled at its set-aside, and the record says the search failed', async () => {
    over.steps = ['two'];
    const db = checkDbOf();
    const model = modelOf({ one: { flagged: [1, 2] } });
    const out = await runAt(db, { vendor: vendorOf({ headlines: [headlineOf({ n: 1 }), headlineOf({ n: 2, text: '' })] }), model, search: { search: async () => ({ error: 'retrieval_timeout' }) } });
    expect(over.asked).toEqual(['one', 'two']);
    expect(model.calls.map((c) => c.step)).toEqual(['one']);
    expect(out).toMatchObject({ outcomes: { applied: 1 }, results: { data_gap: 1 }, paidSteps: 1 });
    const check = checkIn(db);
    expect(check.steps.two).toMatchObject({ state: 'settled', close: 'settle', called: false, searched: true, costUsd: null, searchCostUsd: null, costUnknown: true, ledger: 'ok' });
    const paid = check.record.paid[1];
    expect([paid.step, paid.called, paid.searched, paid.searchFailed, paid.failed]).toEqual(['two', false, true, true, 'request_too_large']);
    expect(opIn(db, 'two')).toMatchObject({ state: 'settled', searchesMade: 1, attemptsMade: 0 });
    expect(ledgerIn(db).open).toEqual({});
  });

  it('planted: with the size test answering "fits", the same two nights make their model calls', async () => {
    const quiet = checkDbOf();
    const one = modelOf({ one: { flagged: [] } });
    await runAt(quiet, { vendor: vendorOf({ headlines: [headlineOf()] }), model: one });
    expect(one.calls.map((c) => c.step)).toEqual(['one']);
    const moved = moveOnly();
    const two = modelOf({ two: { verdict: 'none', item: null, quote: null, line: null } });
    await runAt(moved, { model: two, search: searchOf([]) });
    expect(two.calls.map((c) => c.step)).toEqual(['two']);
    expect(over.asked).toEqual(['one', 'two']);
  });
});
