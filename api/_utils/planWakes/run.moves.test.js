// api/_utils/planWakes/run.moves.test.js
//
// THE NIGHTLY RUN AND THE PRICE-MOVE WAKE (rule version plan-wake/2; the founder's rulings of 22 Dec 2026 and the go of 23
// Dec 2026), on the store's in-memory double. What the run reads, and what it never does:
//   - the switch off: the job reads nothing new. Zero reads of dailyRiskFacts, and the night's summary has neither
//     `wokenBy.unusual_move` nor the `moves` block, whatever the store holds;
//   - the switch on: ONE batched read, of the followed stocks plus the market's fund, through the mask, every document the
//     night's own; an owner not admitted writes nothing and their stock is not read;
//   - one plan and one night is one paid check: a move on a night that already wakes the plan adds its reason, never a check;
//   - a document that is not there yet: no wake; the night is partial for that reason only while a run is left; after the
//     last run it is counted `facts_not_stored` and never made up on a later night. A document that is there and says "not
//     known" does not make the night partial.
// No request leaves this file.

import { describe, it, expect, vi } from 'vitest';

vi.mock('../../../src/config/planWakeFlags.js', () => ({ PLAN_WAKE_ENABLED: true, PLAN_WAKE_MOVES_ENABLED: true }));

import { runPlanWake } from './run.js';
import { readWokenPlans } from './reader.js';
import { wakeIdOf, PLAN_WAKE_RULE_VERSION } from './model.js';
import { MOVE_FACT_FIELDS_READ, moveAnswerOf } from './moves.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';
import { stockDoc, quietDoc, downDoc, marketDoc, missingDoc } from './__fixtures__/moveFacts.js';

const KEY = 'planted-vendor-key-5127';
const NIGHT = '2026-12-15';
const NEXT = '2026-12-16'; // the next session, and the morning the night's runs are on
const FIRST = (night) => Date.parse(`${new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10)}T11:45:00.000Z`);
const SECOND = (night) => FIRST(night) + 3_600_000;
const quiet = () => ({ log: vi.fn(), error: vi.fn(), warn: vi.fn() });

/** A vendor that lists no report; `asked` counts its requests. */
const vendor = () => {
  const fetchImpl = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ earnings: [] }) }));
  return { fetchImpl };
};
const ADMITTED = { 'u-1': 'owner', 'u-2': 'invited' };
const runOn = (db, night, { at = FIRST(night), movesOn, log = quiet(), v = vendor(), ...extra } = {}) => runPlanWake({
  db, now: () => at, handlerStartMs: at, apiKey: KEY, fetchImpl: v.fetchImpl, admissionOf: (uid) => ADMITTED[uid] ?? null,
  peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log, ...(movesOn === undefined ? {} : { movesOn }), ...extra,
});

/** A followed plan whose check date is far off, so nothing but a move wakes it. */
const plan = (planId, symbol, patch = {}) => ({
  schema: 'fantasytrades.plan/1', planId, userId: 'u-1', rev: 1, createdAt: '2026-11-13T15:00:00.000Z', updatedAt: '2026-11-13T15:00:00.000Z',
  status: 'following', choice: { symbol, option: 'follow' }, nextCheck: { date: '2027-01-20', rule: 'first_check' },
  health: { state: 'not_checked', at: null, reason: null }, known: [], research: { fields: { peers: { items: [], dropped: [] } } }, words: 'what the player wrote', ...patch,
});
const plansOf = (...plans) => Object.fromEntries(plans.map((p) => [`ideaPlans/${p.planId}`, p]));
const factsOf = (...docs) => Object.fromEntries(docs.map((d) => [`dailyRiskFacts/${d.session}_${d.symbol}`, d]));
const factReads = (db) => db.log.getAlls.filter((g) => g.paths.some((p) => p.startsWith('dailyRiskFacts/')));
const withoutFacts = (docs) => Object.fromEntries(Object.entries(docs).filter(([p]) => !p.startsWith('dailyRiskFacts/')));
const moveId = (planId, symbol, night = NIGHT) => wakeIdOf({ planId, reason: 'unusual_move', key: { symbol, date: night } });
const wakesOf = (db) => Object.values(db.all('ideaWakes'));
const nightOf = (db, night = NIGHT) => db.peek(`ideaWakeNights/${night}`);

describe('the switch off: the job reads nothing new', () => {
  /** A store that holds everything a move wake would need: a hard night for the plan's own stock, and the market's. */
  const seed = () => ({ ...plansOf(plan('p-1', 'AAA'), plan('p-2', 'BBB', { nextCheck: { date: NIGHT, rule: 'first_check' } })), ...factsOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), downDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })) });

  it.each([['not handed in', undefined], ['false', false], ['the text "true"', 'true'], ['1', 1], ['null', null], ['an object', {}]])('the switch %s: zero reads of dailyRiskFacts, no query of it, and no move in the summary, the answer or any wake', async (_, movesOn) => {
    const db = makeWakeDb(seed());
    const answer = await runOn(db, NIGHT, { movesOn });
    expect(answer).toMatchObject({ ok: true, state: 'complete' });
    // ZERO reads of the stored facts
    expect(factReads(db)).toEqual([]);
    expect(db.log.queries.filter((q) => q.collection === 'dailyRiskFacts')).toEqual([]);
    expect([...new Set(db.log.getAlls.flatMap((g) => g.paths).map((p) => p.split('/')[0]))].every((c) => ['ideaPlans', 'ideaWakes', 'ideaCheckRequests'].includes(c))).toBe(true);
    // the night's summary has neither `wokenBy.unusual_move` nor the `moves` block
    const night = nightOf(db);
    expect(Object.keys(night.wokenBy).sort()).toEqual(['check_date', 'earnings_own', 'earnings_peer', 'request']);
    expect('moves' in night).toBe(false);
    expect('moves' in answer).toBe(false);
    expect(Object.keys(answer.wokenBy).sort()).toEqual(['check_date', 'earnings_own', 'earnings_peer', 'request']);
    expect(JSON.stringify([answer, withoutFacts(db.everything())])).not.toMatch(/unusual_move|"moves"|"move"/);
    // the plan whose check date came is woken as before; the hard nights wake no one
    expect(wakesOf(db).map((w) => [w.planId, w.reason])).toEqual([['p-2', 'check_date']]);
    // the stamp is version 2's, switch on or off (ruling 8)
    expect(night.ruleVersion).toBe('plan-wake/2');
    expect(PLAN_WAKE_RULE_VERSION).toBe('plan-wake/2');
  });
  it('off, the store ends exactly as it would with no stored fact at all', async () => {
    const withFacts = makeWakeDb(seed());
    const none = makeWakeDb(withoutFacts(seed()));
    const a = await runOn(withFacts, NIGHT);
    const b = await runOn(none, NIGHT);
    expect(a).toEqual(b);
    expect(withoutFacts(withFacts.everything())).toEqual(none.everything());
    expect(withFacts.log.getAlls).toEqual(none.log.getAlls);
    expect(withFacts.log.queries).toEqual(none.log.queries);
  });
  it('the control: the same store with the switch on does read them, and wakes both plans for their move', async () => {
    const db = makeWakeDb(seed());
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(factReads(db)).toHaveLength(1);
    expect(answer.wokenBy.unusual_move).toBe(2);
    expect(wakesOf(db).map((w) => [w.planId, w.reason]).sort()).toEqual([['p-1', 'unusual_move'], ['p-2', 'check_date'], ['p-2', 'unusual_move']]);
  });
});

describe('the switch on: the read, counted', () => {
  it('followed stocks plus one, in one batched read by id, through the mask; nothing dated after the night; no vendor call for it', async () => {
    const db = makeWakeDb({
      ...plansOf(
        plan('p-1', 'AAA'),
        plan('p-2', 'BBB', { userId: 'u-2' }),
        plan('p-3', 'AAA', { userId: 'u-2' }), // the same stock as p-1: read once
        // a peer is counted for reports, never for a move: the plan's own stock only (ruling 2)
        plan('p-4', 'CCC', { research: { fields: { peers: { items: [{ symbol: 'PEER', name: 'x' }], dropped: [] } } } }),
        plan('p-5', 'DDD', { userId: 'u-9' }), // its owner is not admitted
        plan('p-6', 'EEE', { status: 'ended', ended: { at: '2026-12-01T15:00:00.000Z', by: 'player', reason: 'player_stopped' } }),
      ),
      ...factsOf(quietDoc({ night: NIGHT, symbol: 'AAA' }), quietDoc({ night: NIGHT, symbol: 'BBB' }), quietDoc({ night: NIGHT, symbol: 'CCC' }), marketDoc({ night: NIGHT }),
        stockDoc({ night: NEXT, symbol: 'AAA' }), stockDoc({ night: '2026-12-14', symbol: 'BBB' })),
    });
    const off = makeWakeDb(db.everything());
    const v = vendor();
    const answer = await runOn(db, NIGHT, { movesOn: true, v });
    const reads = factReads(db);
    // ONE read: three followed stocks of admitted owners, plus the market's fund
    expect(reads).toHaveLength(1);
    expect(reads[0].paths).toEqual([`dailyRiskFacts/${NIGHT}_AAA`, `dailyRiskFacts/${NIGHT}_BBB`, `dailyRiskFacts/${NIGHT}_CCC`, `dailyRiskFacts/${NIGHT}_SPY`]);
    expect(reads[0].paths).toHaveLength(answer.moves.stocks.asked + 1);
    expect(reads[0].fieldMask).toEqual([...MOVE_FACT_FIELDS_READ]);
    // nothing dated after the night, no other night, no query of the collection
    expect(reads[0].paths.every((p) => p.startsWith(`dailyRiskFacts/${NIGHT}_`))).toBe(true);
    expect(db.log.queries.filter((q) => q.collection === 'dailyRiskFacts')).toEqual([]);
    // the same vendor requests as with the switch off: a move asks the vendor nothing
    const vOff = vendor();
    await runOn(off, NIGHT, { v: vOff });
    expect(v.fetchImpl.mock.calls.map((c) => new URL(c[0]).searchParams.get('symbols'))).toEqual(vOff.fetchImpl.mock.calls.map((c) => new URL(c[0]).searchParams.get('symbols')));
    // and every other read is the one the switch off makes
    expect(db.log.queries).toEqual(off.log.queries);
    expect(db.log.getAlls.filter((g) => !reads.includes(g))).toEqual(off.log.getAlls);
    // the summary: five plans are followed; a move was asked for four of them (the fifth's owner is not admitted); none woken; the market known
    expect(answer.moves).toEqual({
      read: true, plans: { followed: 5, of: 4, woken: 0, up: 0, down: 0, quiet: 4, notKnown: {}, withheld: {}, beforePlan: {} }, afterOwnReport: 0,
      stocks: { asked: 3, stored: 3, notStored: 0 }, market: { known: true },
    });
    expect(nightOf(db).moves).toEqual(answer.moves);
    expect(answer.state).toBe('complete');
    expect(wakesOf(db)).toEqual([]);
  });
  it('no followed plan: the market\'s document alone is read, and the summary says no stock was asked for', async () => {
    const db = makeWakeDb(factsOf(marketDoc({ night: NIGHT })));
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(factReads(db).map((g) => g.paths)).toEqual([[`dailyRiskFacts/${NIGHT}_SPY`]]);
    expect(answer.moves.stocks).toEqual({ asked: 0, stored: 0, notStored: 0 });
    expect(answer.state).toBe('complete');
  });
});

describe('the switch on: a hard night wakes the plan, with the move of record', () => {
  const seed = (...docs) => ({ ...plansOf(plan('p-1', 'AAA')), ...factsOf(...docs) });

  it.each([['up', stockDoc, 'up'], ['down', downDoc, 'down']])('a move %s: one open wake, made by the run, holding the stock\'s, the fund\'s and the market\'s move and the measure', async (_, docOf, direction) => {
    const stock = docOf({ night: NIGHT, symbol: 'AAA' });
    const db = makeWakeDb(seed(stock, marketDoc({ night: NIGHT })));
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(answer).toMatchObject({ ok: true, state: 'complete', partialWhy: [], wokenBy: { check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0, unusual_move: 1 }, plans: { woken: 1 } });
    expect(answer.moves.plans).toEqual({ followed: 1, of: 1, woken: 1, up: direction === 'up' ? 1 : 0, down: direction === 'down' ? 1 : 0, quiet: 0, notKnown: {}, withheld: {}, beforePlan: {} });
    const wakes = wakesOf(db);
    expect(wakes).toHaveLength(1);
    const [wake] = wakes;
    expect(wake).toMatchObject({ wakeId: moveId('p-1', 'AAA'), planId: 'p-1', userId: 'u-1', reason: 'unusual_move', key: { symbol: 'AAA', date: NIGHT }, state: 'open', dueSession: NIGHT, ruleVersion: 'plan-wake/2' });
    expect(wake.opened).toMatchObject({ night: NIGHT, late: false });
    // the move of record: exactly what the pure decision says of the stored documents
    expect(wake.facts.move).toEqual(moveAnswerOf({ night: NIGHT, symbol: 'AAA', doc: stock, market: marketDoc({ night: NIGHT }) }).move);
    expect(wake.facts.move.night).toBe(NIGHT);
    expect(wake.facts.move.stock).toEqual({ symbol: 'AAA', move: stock.facts.move.value, close: stock.facts.move.close, priorClose: 47.7 });
    expect(Math.sign(wake.facts.move.stock.move)).toBe(direction === 'up' ? 1 : -1);
    expect(wake.facts.move.sectorFund).toEqual({ known: true, symbol: 'XLK', move: stock.facts.sectorFund.move, close: stock.facts.sectorFund.close, priorClose: stock.facts.sectorFund.priorClose });
    expect(wake.facts.move.market).toEqual({ known: true, symbol: 'SPY', move: 603.71 / 602.2 - 1, close: 603.71, priorClose: 602.2 });
    expect(wake.facts.move.measure).toMatchObject({ name: 'unusualMove', beyond: true, smaller: 120, of: 120, lineRank: 3 });
    // no judgement and no "because": the wake holds numbers, names and dates, and no sentence
    expect(JSON.stringify(wake.facts.move)).not.toMatch(/because|caused|due to|news|likely/i);
    // task 3.2 reads the plan as woken once, for this one reason
    const woken = await readWokenPlans(db, { night: NIGHT });
    expect(woken.plans).toEqual([{ planId: 'p-1', userId: 'u-1', wakeIds: [moveId('p-1', 'AAA')], reasons: ['unusual_move'], since: NIGHT, late: false }]);
    // the answer names no player and no plan
    expect(JSON.stringify(answer)).not.toMatch(/p-1|u-1/);
  });
  it('a move on a night that already wakes the plan adds its reason and no check: one woken plan, two wakes, read as ONE by task 3.2', async () => {
    const db = makeWakeDb({ ...plansOf(plan('p-1', 'AAA', { nextCheck: { date: NIGHT, rule: 'first_check' } })), ...factsOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })) });
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(answer.plans.woken).toBe(1);
    expect(answer.wokenBy).toEqual({ check_date: 1, earnings_own: 0, earnings_peer: 0, request: 0, unusual_move: 1 });
    expect(wakesOf(db).map((w) => [w.reason, w.state]).sort()).toEqual([['check_date', 'open'], ['unusual_move', 'open']]);
    // the plan's writes went in together, in one commit
    expect(db.log.commits.filter((c) => c.some((x) => x.path.startsWith('ideaWakes/')))).toHaveLength(1);
    const woken = await readWokenPlans(db, { night: NIGHT });
    expect(woken.plans).toHaveLength(1); // one plan: one paid check
    expect(woken.plans[0]).toMatchObject({ planId: 'p-1', reasons: ['check_date', 'unusual_move'] });
    expect(woken.plans[0].wakeIds).toHaveLength(2);
  });
  it('an owner who is not admitted writes nothing, and their stock is not read', async () => {
    const db = makeWakeDb({ ...plansOf(plan('p-1', 'AAA', { userId: 'u-9' })), ...factsOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })) });
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(wakesOf(db)).toEqual([]);
    expect(factReads(db).map((g) => g.paths)).toEqual([[`dailyRiskFacts/${NIGHT}_SPY`]]);
    expect(answer.plans.notWoken.not_admitted).toBe(1);
    expect(answer.moves.plans).toMatchObject({ of: 0, woken: 0 });
    expect(db.log.commits.flat().map((x) => x.path.split('/')[0])).toEqual(['ideaWakeNights']);
  });
  it.each([
    ['check_date_unreadable', { nextCheck: { date: 'soon' } }],
    ['check_date_outside_calendar', { nextCheck: { date: '2031-01-06' } }],
    ['peers_unreadable', { research: { fields: { peers: 'none' } } }],
    ['plan_status_unreadable', { status: 'paused' }],
  ])('a plan that cannot be judged (%s) gets no move wake on a hard night: it is written once as not judged, and nothing is paid', async (code, patch) => {
    const db = makeWakeDb({ ...plansOf(plan('p-1', 'AAA', patch)), ...factsOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })) });
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(wakesOf(db).filter((w) => w.reason === 'unusual_move')).toEqual([]);
    expect(wakesOf(db).map((w) => [w.reason, w.state])).toEqual(code === 'plan_status_unreadable' ? [] : [['not_judged', 'not_judged']]);
    expect(answer.wokenBy.unusual_move).toBe(0);
    expect(answer.moves.plans).toMatchObject({ of: 0, woken: 0 });
    expect(answer.plans.woken).toBe(0);
    expect((await readWokenPlans(db, { night: NIGHT })).plans).toEqual([]);
  });
  it('the market\'s document is not stored: the wake is made, `market` is not known with its reason, and the night is not held for it', async () => {
    const db = makeWakeDb(seed(stockDoc({ night: NIGHT, symbol: 'AAA' })));
    const answer = await runOn(db, NIGHT, { movesOn: true });
    expect(answer.state).toBe('complete');
    expect(answer.moves.market).toEqual({ known: false, reason: 'facts_not_stored' });
    const [wake] = wakesOf(db);
    expect(wake.facts.move.market).toEqual({ known: false, symbol: 'SPY', move: null, reason: 'facts_not_stored' });
    expect(wake.facts.move.stock.move).toBe(51.99 / 47.7 - 1);
  });
  it('the second run of a complete night reads nothing and writes nothing', async () => {
    const db = makeWakeDb(seed(stockDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })));
    await runOn(db, NIGHT, { movesOn: true });
    const before = db.everything();
    const reads = db.log.getAlls.length;
    expect(await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) })).toEqual({ ok: true, night: NIGHT, already: 'complete' });
    expect(db.everything()).toEqual(before);
    expect(db.log.getAlls).toHaveLength(reads);
  });
  it('three hard nights in a row are three wakes, each its own night\'s (decision C)', async () => {
    const nights = ['2026-12-15', '2026-12-16', '2026-12-17'];
    const db = makeWakeDb({ ...plansOf(plan('p-1', 'AAA')), ...factsOf(...nights.flatMap((n) => [stockDoc({ night: n, symbol: 'AAA' }), marketDoc({ night: n })])) });
    for (const n of nights) expect((await runOn(db, n, { movesOn: true })).wokenBy.unusual_move).toBe(1);
    expect(wakesOf(db).map((w) => [w.reason, w.key.date, w.state]).sort()).toEqual(nights.map((n) => ['unusual_move', n, 'open']));
    expect(factReads(db).map((g) => g.paths)).toEqual(nights.map((n) => [`dailyRiskFacts/${n}_AAA`, `dailyRiskFacts/${n}_SPY`]));
  });
});

describe('a stored fact that is not there yet', () => {
  const seed = (...docs) => ({ ...plansOf(plan('p-1', 'AAA'), plan('p-2', 'BBB', { nextCheck: { date: NIGHT, rule: 'first_check' } })), ...factsOf(...docs) });

  it('at the first run: no move wake; the night is partial for that reason alone; the rest is decided; the next run reads again and makes it', async () => {
    const db = makeWakeDb(seed(quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })));
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ ok: true, state: 'partial', partialWhy: ['move_facts_not_stored'] });
    expect(first.moves.plans).toMatchObject({ of: 2, woken: 0, quiet: 1, notKnown: { facts_not_stored: 1 } });
    expect(first.moves.stocks).toEqual({ asked: 2, stored: 1, notStored: 1 });
    // what does not hang on the missing document is decided and written at once
    expect(wakesOf(db).map((w) => [w.planId, w.reason])).toEqual([['p-2', 'check_date']]);
    expect(nightOf(db)).toMatchObject({ state: 'partial', partialWhy: ['move_facts_not_stored'], runs: 1 });
    // the nightly prices finish; the 6:45 run reads again, by id, and wakes the plan
    db.put(`dailyRiskFacts/${NIGHT}_AAA`, stockDoc({ night: NIGHT, symbol: 'AAA' }));
    const second = await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) });
    expect(second).toMatchObject({ ok: true, state: 'complete', partialWhy: [], wokenBy: { check_date: 1, unusual_move: 1 } });
    expect(second.moves.plans).toMatchObject({ of: 2, woken: 1, up: 1, quiet: 1, notKnown: {} });
    expect(factReads(db)).toHaveLength(2);
    expect(wakesOf(db).map((w) => [w.planId, w.reason]).sort()).toEqual([['p-1', 'unusual_move'], ['p-2', 'check_date']]);
    expect(nightOf(db)).toMatchObject({ state: 'complete', runs: 2, changes: { created: { scheduled: 0, open: 2, not_judged: 0 }, writes: 2 } });
    // the earnings the first run read are not asked for again
    expect(second.earnings.requests).toBe(0);
  });
  it('still not there at the last run: the night is complete, the stock is counted `facts_not_stored`, and no later night makes the wake up', async () => {
    const db = makeWakeDb(seed(quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })));
    expect((await runOn(db, NIGHT, { movesOn: true })).state).toBe('partial');
    const last = await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) });
    expect(last).toMatchObject({ state: 'complete', partialWhy: [] });
    expect(last.moves.plans.notKnown).toEqual({ facts_not_stored: 1 });
    expect(last.moves.stocks).toEqual({ asked: 2, stored: 1, notStored: 1 });
    expect(nightOf(db)).toMatchObject({ state: 'complete', moves: { plans: { notKnown: { facts_not_stored: 1 } } } });
    // the document arrives late, a hard night: the next night reads only its own night, and the 15th's move wakes no one
    db.put(`dailyRiskFacts/${NIGHT}_AAA`, stockDoc({ night: NIGHT, symbol: 'AAA' }));
    for (const s of ['AAA', 'BBB']) db.put(`dailyRiskFacts/${NEXT}_${s}`, quietDoc({ night: NEXT, symbol: s }));
    db.put(`dailyRiskFacts/${NEXT}_SPY`, marketDoc({ night: NEXT }));
    const before = db.log.getAlls.length;
    const next = await runOn(db, NEXT, { movesOn: true });
    expect(next).toMatchObject({ state: 'complete', wokenBy: { unusual_move: 0 } });
    expect(db.log.getAlls.slice(before).flatMap((g) => g.paths).filter((p) => p.startsWith('dailyRiskFacts/'))).toEqual([`dailyRiskFacts/${NEXT}_AAA`, `dailyRiskFacts/${NEXT}_BBB`, `dailyRiskFacts/${NEXT}_SPY`]);
    expect(wakesOf(db).filter((w) => w.reason === 'unusual_move')).toEqual([]);
    expect(nightOf(db).moves.plans.notKnown).toEqual({ facts_not_stored: 1 }); // the 15th's own record stays as it was
  });
  it('a stock read for a plan the rules cannot judge holds no night: no move is asked for it, so its missing document is not waited for (the review, MV-3)', async () => {
    // p-1 is followed and its owner admitted, but its check date cannot be read: not judged, and AAA is never asked for a move
    const db = makeWakeDb({ ...plansOf(plan('p-1', 'AAA', { nextCheck: { date: 'soon' } }), plan('p-2', 'BBB')), ...factsOf(quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })) });
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ ok: true, state: 'complete', partialWhy: [] });
    expect(first.moves.plans).toMatchObject({ of: 1, quiet: 1, notKnown: {} });
    expect(first.moves.stocks).toEqual({ asked: 1, stored: 1, notStored: 0 });
    expect(nightOf(db)).toMatchObject({ state: 'complete', runs: 1 });
    // the control: the same store with p-1 able to be judged does wait for AAA's document
    const judged = makeWakeDb({ ...plansOf(plan('p-1', 'AAA'), plan('p-2', 'BBB')), ...factsOf(quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })) });
    expect(await runOn(judged, NIGHT, { movesOn: true })).toMatchObject({ state: 'partial', partialWhy: ['move_facts_not_stored'], moves: { stocks: { asked: 2, stored: 1, notStored: 1 } } });
  });
  it('a run that is the night\'s only one left (the 6:45 run alone): not partial, counted, and not made up', async () => {
    const db = makeWakeDb(seed(quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })));
    const only = await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) });
    expect(only).toMatchObject({ state: 'complete', partialWhy: [] });
    expect(only.moves.plans.notKnown).toEqual({ facts_not_stored: 1 });
  });
  it('none of the followed stocks has a document (the nightly prices did not finish): the same, for every stock, and the market too', async () => {
    const db = makeWakeDb(seed());
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ state: 'partial', partialWhy: ['move_facts_not_stored'] });
    expect(first.moves).toMatchObject({ read: true, stocks: { asked: 2, stored: 0, notStored: 2 }, market: { known: false, reason: 'facts_not_stored' }, plans: { notKnown: { facts_not_stored: 2 } } });
    const last = await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) });
    expect(last).toMatchObject({ state: 'complete' });
    expect(last.moves.stocks).toEqual({ asked: 2, stored: 0, notStored: 2 });
  });
  it.each(['no_bar_tonight', 'too_few_sessions', 'gap_in_window', 'split_in_window', 'splits_unknown'])('a document that is there and says "not known" (%s) does not make the night partial', async (reason) => {
    const db = makeWakeDb(seed(missingDoc(reason, { night: NIGHT, symbol: 'AAA' }), quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })));
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ state: 'complete', partialWhy: [] });
    expect(first.moves.plans.notKnown).toEqual({ [reason]: 1 });
    expect(first.moves.stocks).toEqual({ asked: 2, stored: 2, notStored: 0 });
  });
  it('a document of a version the wake does not know is "not known" and does not make the night partial either', async () => {
    const db = makeWakeDb(seed({ ...stockDoc({ night: NIGHT, symbol: 'AAA' }), schemaVersion: 2 }, quietDoc({ night: NIGHT, symbol: 'BBB' }), marketDoc({ night: NIGHT })));
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ state: 'complete', partialWhy: [] });
    expect(first.moves.plans.notKnown).toEqual({ fact_version_unknown: 1 });
    expect(wakesOf(db).filter((w) => w.reason === 'unusual_move')).toEqual([]);
  });
});

describe('the read fails', () => {
  const failing = (db) => {
    const real = db.getAll;
    db.getAll = async (...args) => {
      if (args[0]?.path?.startsWith('dailyRiskFacts/')) throw Object.assign(new Error(`14 UNAVAILABLE: ${KEY}`), { code: 14 });
      return real(...args);
    };
    return db;
  };
  const seed = () => ({ ...plansOf(plan('p-1', 'AAA'), plan('p-2', 'BBB', { nextCheck: { date: NIGHT, rule: 'first_check' } })), ...factsOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })) });

  it('no move wake is made from a read that failed, the rest of the night is decided, the night waits for the next run, and the log holds no key', async () => {
    const db = failing(makeWakeDb(seed()));
    const log = quiet();
    const first = await runOn(db, NIGHT, { movesOn: true, log });
    expect(first).toMatchObject({ ok: true, state: 'partial', partialWhy: ['move_facts_not_stored'], wokenBy: { check_date: 1, unusual_move: 0 } });
    expect(first.moves).toMatchObject({ read: false, plans: { of: 2, woken: 0, notKnown: { facts_not_read: 2 } }, stocks: { asked: 2, stored: 0, notStored: 0 }, market: { known: false, reason: 'facts_not_read' } });
    expect(wakesOf(db).map((w) => w.reason)).toEqual(['check_date']);
    expect(log.error).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(log.error.mock.calls)).toContain('the stored move facts could not be read');
    expect(JSON.stringify([log.error.mock.calls, first, db.everything()])).not.toContain(KEY);
  });
  it('a later run whose read fails still counts the move wake an earlier run of the night made (the review, MV-6)', async () => {
    // run 1 reads the facts and wakes p-1 for its move; the night is partial, because BBB has no document yet
    const db = makeWakeDb({ ...plansOf(plan('p-1', 'AAA'), plan('p-2', 'BBB')), ...factsOf(stockDoc({ night: NIGHT, symbol: 'AAA' }), marketDoc({ night: NIGHT })) });
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ state: 'partial', wokenBy: { unusual_move: 1 }, moves: { plans: { of: 2, woken: 1, up: 1 } } });
    // run 2 cannot read the facts at all: it knows no stock's move, and the wake run 1 made is still the night's
    failing(db);
    const last = await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) });
    expect(last).toMatchObject({ state: 'complete', wokenBy: { unusual_move: 1 } });
    expect(last.moves).toMatchObject({ read: false, plans: { of: 2, woken: 1, up: 1, down: 0, notKnown: { facts_not_read: 1 } } });
    expect(nightOf(db).moves.plans).toMatchObject({ of: 2, woken: 1, up: 1, notKnown: { facts_not_read: 1 } });
    expect(wakesOf(db).filter((x) => x.reason === 'unusual_move')).toHaveLength(1);
  });
  it('failing again at the last run: the night is complete, counted `facts_not_read`, and never a wake', async () => {
    const db = failing(makeWakeDb(seed()));
    await runOn(db, NIGHT, { movesOn: true });
    const last = await runOn(db, NIGHT, { movesOn: true, at: SECOND(NIGHT) });
    expect(last).toMatchObject({ state: 'complete', partialWhy: [] });
    expect(last.moves.plans.notKnown).toEqual({ facts_not_read: 2 });
    expect(wakesOf(db).filter((w) => w.reason === 'unusual_move')).toEqual([]);
  });
  it('a failed read on a night no stock was asked for a move holds no night: nothing waits on it (the review, MV-13)', async () => {
    // p-1 cannot be judged (its check date cannot be read), so its stock is read and never asked for a move
    const db = failing(makeWakeDb(plansOf(plan('p-1', 'AAA', { nextCheck: { date: 'soon' } }))));
    const first = await runOn(db, NIGHT, { movesOn: true });
    expect(first).toMatchObject({ ok: true, state: 'complete', partialWhy: [] });
    expect(first.moves).toMatchObject({ read: false, stocks: { asked: 0, stored: 0, notStored: 0 } });
    expect(first.moves.plans).toMatchObject({ followed: 1, of: 0, woken: 0 });
    expect(nightOf(db)).toMatchObject({ state: 'complete', runs: 1 });
    // and with no plan at all
    const none = failing(makeWakeDb({}));
    expect(await runOn(none, NIGHT, { movesOn: true })).toMatchObject({ ok: true, state: 'complete', partialWhy: [], moves: { read: false, stocks: { asked: 0 } } });
    // the control: one stock asked for a move, and the same failed read does hold the night
    const asked = failing(makeWakeDb(plansOf(plan('p-1', 'AAA'))));
    expect(await runOn(asked, NIGHT, { movesOn: true })).toMatchObject({ state: 'partial', partialWhy: ['move_facts_not_stored'], moves: { read: false, stocks: { asked: 1 } } });
  });
});
