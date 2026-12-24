// api/_utils/planChecks/check.session2.test.js
//
// The pure check (check.js), the rows session 2 adds (the go of 23 Dec 2026, sections 3 and 4):
//   - the wake's move is the move of record: the check shows no second number of its own for a move a wake carries
//   - a part the wake says is not known stays not known
//   - two move nights in a row, the first not yet answered: one check, one update, and it names both nights
//   - a check woken for a move is an ordinary check: "no public cause found" is the result `quiet` with a "moved" line
//   - the next news read reaches back far enough for a headline that waits
//   - the list of unread things holds 60, and says when the oldest are dropped
//
// Every check is built from a made-up case through the replay's own builder (replay.js inputsOfCase), and every wake
// with a move through the job's own mapping (readings.js wakeForCheckOf). No model is called: each answer is written
// in the row. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { runCheck } from './check.js';
import { MOVED_LINES } from './lines.js';
import { UNREAD_MAX, checkIdOf, updateIdOf } from './model.js';
import { cannedPaidStepOf, inputsOfCase } from './replay.js';
import { wakeForCheckOf } from './readings.js';
import { etDateOf } from '../sharedResearch/session.js';

// Thursday 11 Feb 2027, then Friday 12; Monday 15 is closed (Presidents' Day); then Tuesday 16
const NIGHT = '2027-02-11';
const BODY = '(made up) Several large Deere dealers in the Midwest said farms had cancelled about one in ten spring orders for large tractors after crop prices fell. '
  + 'The dealers said the cancellations came mostly from farms that grow corn and soybeans, and that orders for smaller machines had held up. Deere did not comment.';
const QUOTE = 'farms had cancelled about one in ten spring orders for large tractors';
const LINE = 'Deere dealers said farms cancelled about one in ten spring orders for large tractors.';

/** One market day's stored prices, as the nightly prices leave them. */
const S = (date, close, move = 0.001, o = {}) => ({
  date, close, move, unusual: o.unusual === true,
  fund: { symbol: 'XLI', close: 141.3, move: o.fundMove ?? 0.001 },
  market: { symbol: 'SPY', close: 702.1, move: o.marketMove ?? 0.001 },
});
const closesOn = (date) => ({ date, close: 509.1, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } });
const lastOn = (night, o = {}) => ({ night, seenItemIds: [], seenReports: [], closes: closesOn(night), priceTestedTo: null, dateReached: false, ...o });
const headline = (id, publishedAt, o = {}) => ({
  id, title: `Deere (DE) dealers report cancelled spring tractor orders ${id}`, body: BODY, link: `https://finance.example.com/made-up/${id}`,
  source: 'finance.example.com', publishedAt, symbols: ['DE.US'], ...o,
});

// The night's own stored figures for the day. They differ from every wake's on purpose: -4.3%, -0.2% and +0.1%.
// The night's close is the last check's close, so the three moves side by side (worked out from the closes, since the
// last check) are all 0.0%: the only place -4.3% can come from is the day's own stored figure.
const OWN = Object.freeze({ move: -0.0431, fundMove: -0.0021, marketMove: 0.0011 });
const OWN_SESSION = (date, o = {}) => S(date, 509.1, OWN.move, { fundMove: OWN.fundMove, marketMove: OWN.marketMove, ...o });

/** A made-up case in the replay's shape: Deere, followed on 1 Feb, last checked the night before, woken for a move. */
const caseOf = (o = {}) => ({
  caseId: 's2', night: NIGHT,
  plan: {
    symbol: 'DE', name: 'Deere & Company', followedOn: '2027-02-01',
    question: 'Do rising farm equipment orders show up in Deere\'s next report?',
    fact: { text: 'Deere said large tractor orders for the spring season were ahead of last year.', url: 'https://news.example.com/made-up/deere-spring-orders', publishedDate: '2027-01-28' },
    wrongIf: { check: 'news', text: 'Deere says spring tractor orders have fallen below last year.' },
    peers: [], health: { state: 'holding', strainedChecks: 0, calmChecks: 0 }, ...(o.plan ?? {}),
  },
  wokenBy: ['unusual_move'], lastCheck: lastOn('2027-02-10'),
  prices: { sessions: [OWN_SESSION(NIGHT)] },
  ...Object.fromEntries(Object.entries(o).filter(([k]) => k !== 'plan')),
});

/**
 * A stored wake the price-move rule made, with its move of record (`facts.move`, planWakes/moves.js says the shape).
 * A part given as null is one the wake says is not known. The wake's own numbers: -6.1%, +0.3% and -0.5%.
 */
const WAKE = Object.freeze({ stock: -0.0612, fund: 0.0033, market: -0.0047 });
const storedWake = (day, { stock = WAKE.stock, fund = WAKE.fund, market = WAKE.market, wakeId = `wake-move-${day}` } = {}) => ({
  wakeId, reason: 'unusual_move',
  facts: {
    move: {
      night: day, symbol: 'DE', closes: { from: '2027-02-09', to: day },
      stock: { symbol: 'DE', move: stock, close: 477.94, priorClose: 509.1 },
      sectorFund: fund === null ? { known: false, symbol: 'XLI', move: null, reason: 'fact_missing' } : { known: true, symbol: 'XLI', move: fund, close: 141.77, priorClose: 141.3 },
      market: market === null ? { known: false, symbol: 'SPY', move: null, reason: 'fact_missing' } : { known: true, symbol: 'SPY', move: market, close: 698.8, priorClose: 702.1 },
    },
  },
});
const moveWake = (day, o) => wakeForCheckOf(storedWake(day, o));
/** The same wake as the wake job made them before its move of record: an id and a reason, no move. */
const bareWake = (day) => ({ wakeId: `wake-move-${day}`, reason: 'unusual_move' });
const moveView = (day, { move = WAKE.stock, fundMove = WAKE.fund, marketMove = WAKE.market } = {}) => ({
  kind: 'move', id: `move:${day}`, symbol: 'DE', day, move, fundSymbol: 'XLI', fundMove, marketSymbol: 'SPY', marketMove,
});

const never = () => cannedPaidStepOf({ canned: {} }).paidStep; // throws when any paid step is asked for
const check = (c, { wakes, last, paidStep = never() } = {}) => {
  const base = inputsOfCase(c);
  return runCheck({ ...base, ...(wakes ? { wakes } : {}), ...(last ? { last } : {}), paidStep });
};

/** Every number anywhere in a value. */
const numbersIn = (value, out = []) => {
  if (typeof value === 'number') out.push(value);
  else if (Array.isArray(value)) for (const v of value) numbersIn(v, out);
  else if (value !== null && typeof value === 'object') for (const v of Object.values(value)) numbersIn(v, out);
  return out;
};
const OWN_NUMBERS = [OWN.move, OWN.fundMove, OWN.marketMove];
const WAKE_LINE = 'DE moved -6.1% on Thursday, February 11. Its sector fund moved +0.3% and the market -0.5%.';
const OWN_LINE = 'DE moved -4.3% on Thursday, February 11. Its sector fund moved -0.2% and the market +0.1%.';

describe('the wake\'s move is the move of record (the go for session 2, section 3 point 2)', () => {
  it('the job\'s mapping hands the check the wake\'s own numbers, field by field', () => {
    expect(moveWake(NIGHT)).toEqual({
      wakeId: 'wake-move-2027-02-11', reason: 'unusual_move',
      move: {
        day: NIGHT, move: -0.0612, fundSymbol: 'XLI', fundMove: 0.0033, marketSymbol: 'SPY', marketMove: -0.0047,
        // the wake's own two sessions and closes come with it, for the three moves side by side over that same day
        from: '2027-02-09', close: 477.94, priorClose: 509.1, fundClose: 141.77, fundPriorClose: 141.3, marketClose: 698.8, marketPriorClose: 702.1,
      },
    });
  });

  it('the line, the items and the list of moves answered hold the wake\'s numbers, digit for digit, while the night\'s stored prices hold different ones', async () => {
    const out = await check(caseOf(), { wakes: [moveWake(NIGHT)] });
    expect([out.result, out.reason, out.paidSteps]).toEqual(['quiet', 'moved_no_reading', 0]);
    expect(out.line).toEqual({ text: WAKE_LINE, by: 'code', code: 'quiet_moved_no_reading' });
    expect(out.items).toEqual([moveView(NIGHT)]);
    // the update a player reads
    expect(out.update.line).toEqual({ text: WAKE_LINE, by: 'code', code: 'quiet_moved_no_reading' });
    expect(out.update.items).toEqual([moveView(NIGHT)]);
    expect(out.update.wokenMoves).toEqual([moveView(NIGHT)]);
    // the record a second reader replays the decision from
    expect(out.record.line).toEqual(out.update.line);
    expect(out.record.items).toEqual([moveView(NIGHT)]);
    expect(out.record.wokenMoves).toEqual([moveView(NIGHT)]);
    expect(out.record.decisions.find((d) => d.step === 'moves')).toMatchObject({ code: 'unusual', facts: { days: [NIGHT], ofRecord: [NIGHT] } });
    expect(out.carry.moveSaid).toBe(NIGHT);
  });

  it('the night\'s own stored figure is nowhere in the update, and in the record only as the prices that were handed in', async () => {
    const out = await check(caseOf(), { wakes: [moveWake(NIGHT)] });
    const shown = numbersIn(out.update);
    for (const n of [WAKE.stock, WAKE.fund, WAKE.market]) expect(shown, `the wake's ${n}`).toContain(n);
    for (const n of OWN_NUMBERS) expect(shown, `the night's own ${n}`).not.toContain(n);
    expect(JSON.stringify(out.update)).not.toMatch(/-4\.3%|-0\.2%|\+0\.1%/);
    const { inputs, ...decided } = out.record;
    for (const n of OWN_NUMBERS) expect(numbersIn(decided), `the night's own ${n}`).not.toContain(n);
    expect(JSON.stringify(decided)).not.toMatch(/-4\.3%|-0\.2%|\+0\.1%/);
    // rule 10: the record keeps what the check was handed, as it was handed
    expect(inputs.prices.sessions).toEqual([OWN_SESSION(NIGHT)]);
  });

  it('planted: the same night with a wake that carries no move states the night\'s own stored figure, so the rows above can fail', async () => {
    const out = await check(caseOf(), { wakes: [bareWake(NIGHT)] });
    expect([out.result, out.reason, out.line.text]).toEqual(['quiet', 'moved_no_reading', OWN_LINE]);
    expect(out.update.items).toEqual([moveView(NIGHT, OWN)]);
    for (const n of OWN_NUMBERS) expect(numbersIn(out.update)).toContain(n);
    expect(out.update.wokenMoves).toBeUndefined();
    expect(out.record.wokenMoves).toBeUndefined();
  });

  it('a night the stored prices mark as unusual with their own figure: the wake\'s move is still the only one stated', async () => {
    const marked = caseOf({ prices: { sessions: [OWN_SESSION(NIGHT, { unusual: true })] } });
    const out = await check(marked, { wakes: [moveWake(NIGHT)] });
    expect(out.line.text).toBe(WAKE_LINE);
    expect(out.update.items).toEqual([moveView(NIGHT)]);
    for (const n of OWN_NUMBERS) expect(numbersIn(out.update)).not.toContain(n);
    expect(out.record.decisions.find((d) => d.step === 'moves').facts.days).toEqual([NIGHT]);
    // planted: with no move on the wake, the marked day's own figure is the one stated
    const own = await check(marked, { wakes: [bareWake(NIGHT)] });
    expect(own.line.text).toBe(OWN_LINE);
  });

  it('a move with many digits, as two stored closes give it, is carried whole: nothing is rounded or worked out again', async () => {
    const long = 51.99 / 47.7 - 1; // 0.0899371069182389...
    const out = await check(caseOf(), { wakes: [moveWake(NIGHT, { stock: long })] });
    expect(out.update.items[0].move).toBe(long);
    expect(out.update.wokenMoves[0].move).toBe(long);
    expect(JSON.stringify(out.update)).toContain(`"move":${String(long)}`);
    expect(out.line.text).toBe('DE moved +9.0% on Thursday, February 11. Its sector fund moved +0.3% and the market -0.5%.');
  });

  it('what a paid reading is handed says the wake\'s move too, never the night\'s own figure', async () => {
    const paid = cannedPaidStepOf({ canned: { two: { verdict: 'none', item: null, quote: null, line: null }, found: { items: [] } } });
    await check(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT)], paidStep: paid.paidStep });
    expect(paid.calls).toHaveLength(1);
    const asked = paid.calls[0].request.user;
    expect(asked).toContain('1. [move] DE closed -6.1% on 2027-02-11. Its sector fund XLI moved +0.3% and the market SPY -0.5%.');
    expect(asked).not.toMatch(/-4\.3%|-0\.2%|\+0\.1%/);
    // planted: with no move on the wake, the reading is handed the night's own figure
    const own = cannedPaidStepOf({ canned: { two: { verdict: 'none', item: null, quote: null, line: null }, found: { items: [] } } });
    await check(caseOf({ canSearch: true, prices: { sessions: [OWN_SESSION(NIGHT, { unusual: true })] } }), { wakes: [bareWake(NIGHT)], paidStep: own.paidStep });
    expect(own.calls[0].request.user).toContain('1. [move] DE closed -4.3% on 2027-02-11. Its sector fund XLI moved -0.2% and the market SPY +0.1%.');
  });

  it('a wake\'s move that three readings already failed on: the night\'s own stored figure is still not looked at, and what is not known about the move is the wake\'s to say', async () => {
    // No run of the job hands this in today: a wake handed to a check was opened after the last check's night
    // (run.js keeps only those), and a move wake carries the move of the night it was opened on, so the last check
    // cannot hold a failed reading against that move. The check holds the rule all the same.
    const LATER = '2027-02-17';
    const spent = lastOn('2027-02-16', { unread: { [`move:${NIGHT}`]: { failed: 3, why: 'timeout' } } });
    const later = (o = {}) => caseOf({ night: LATER, lastCheck: spent, prices: { sessions: [OWN_SESSION(LATER)] }, ...o });
    const movesGapOf = (out) => out.record.gaps.filter((g) => g.code === 'moves_not_stored').map((g) => [g.day, g.fundStored, g.marketStored]);
    // the wake says its sector fund's move is not known, while the night's stored prices hold one for their own day
    const notKnown = await check(later(), { wakes: [moveWake(NIGHT, { fund: null })] });
    expect([notKnown.result, notKnown.reason, notKnown.paidSteps]).toEqual(['data_gap', 'reading_given_up', 0]);
    expect(notKnown.items).toEqual([moveView(NIGHT, { fundMove: null })]);
    expect(movesGapOf(notKnown)).toEqual([[NIGHT, false, true]]);
    // the wake knows every part, while the night's stored prices hold no fund move for their own day
    const noFund = { ...OWN_SESSION(LATER), fund: { symbol: 'XLI', close: 141.3, move: null } };
    const known = await check(later({ prices: { sessions: [noFund] } }), { wakes: [moveWake(NIGHT)] });
    expect([known.result, known.reason]).toEqual(['data_gap', 'reading_given_up']);
    expect(known.items).toEqual([moveView(NIGHT)]);
    expect(movesGapOf(known)).toEqual([]);
    for (const out of [notKnown, known]) for (const n of OWN_NUMBERS) expect(numbersIn(out.update), `the night's own ${n}`).not.toContain(n);
  });
});

describe('a part the wake says is not known stays not known (section 3 point 3)', () => {
  it('the sector fund\'s move not known: the shorter line, no number for the fund, although the night\'s stored prices hold one', async () => {
    const out = await check(caseOf(), { wakes: [moveWake(NIGHT, { fund: null })] });
    expect([out.result, out.reason]).toEqual(['quiet', 'moved_no_reading']);
    expect(out.line).toEqual({ text: 'DE moved -6.1% on Thursday, February 11. The market moved -0.5%.', by: 'code', code: 'quiet_moved_no_reading_market' });
    expect(out.update.items).toEqual([moveView(NIGHT, { fundMove: null })]);
    expect(out.update.wokenMoves).toEqual([moveView(NIGHT, { fundMove: null })]);
    expect(out.update.line.text).not.toMatch(/sector fund/);
    for (const n of OWN_NUMBERS) expect(numbersIn(out.update)).not.toContain(n);
    // the part that is not known is recorded as a gap, and is never the result
    expect(out.record.gaps).toEqual([{ code: 'moves_not_stored', symbol: 'DE', day: NIGHT, fundStored: false, marketStored: true, result: false, forward: false, standing: true, run: null }]);
  });

  it('the market\'s move not known, and neither known: each its own shorter line', async () => {
    const market = await check(caseOf(), { wakes: [moveWake(NIGHT, { market: null })] });
    expect([market.result, market.line]).toEqual(['quiet', { text: 'DE moved -6.1% on Thursday, February 11. Its sector fund moved +0.3%.', by: 'code', code: 'quiet_moved_no_reading_fund' }]);
    expect(market.update.items).toEqual([moveView(NIGHT, { marketMove: null })]);
    expect(market.update.line.text).not.toMatch(/market/);
    const alone = await check(caseOf(), { wakes: [moveWake(NIGHT, { fund: null, market: null })] });
    expect([alone.result, alone.line]).toEqual(['quiet', { text: 'DE moved -6.1% on Thursday, February 11.', by: 'code', code: 'quiet_moved_no_reading_alone' }]);
    expect(alone.update.items).toEqual([moveView(NIGHT, { fundMove: null, marketMove: null })]);
    for (const out of [market, alone]) for (const n of OWN_NUMBERS) expect(numbersIn(out.update)).not.toContain(n);
  });

  it('with a search that finds no cause: the shorter line, then "We found no public cause."', async () => {
    const paid = cannedPaidStepOf({ canned: { two: { verdict: 'none', item: null, quote: null, line: null }, found: { items: [] } } });
    const out = await check(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT, { fund: null })], paidStep: paid.paidStep });
    expect([out.result, out.reason]).toEqual(['quiet', 'moved_nothing_found']);
    expect(out.line).toEqual({ text: 'DE moved -6.1% on Thursday, February 11. The market moved -0.5%. We found no public cause.', by: 'code', code: 'quiet_moved_nothing_found_market' });
  });

  it('planted: the same wake with every part known says all three', async () => {
    const out = await check(caseOf(), { wakes: [moveWake(NIGHT)] });
    expect(out.line.code).toBe('quiet_moved_no_reading');
    expect(out.record.gaps).toEqual([]);
  });
});

describe('two move nights in a row, the first not yet answered: one check, one update, and it names both nights (section 3 point 4)', () => {
  const EARLIER = '2027-02-10';
  const twoNights = () => caseOf({ lastCheck: lastOn('2027-02-09'), prices: { sessions: [S(EARLIER, 498.3, -0.0212, { fundMove: 0.0017, marketMove: 0.0009 }), OWN_SESSION(NIGHT)] } });
  const first = () => moveWake(EARLIER, { stock: 0.0584, fund: 0.0041, market: 0.0029 });
  const firstView = moveView(EARLIER, { move: 0.0584, fundMove: 0.0041, marketMove: 0.0029 });

  it('both wakes are answered by the one check of the night; its one update names each night, the newest first, and the line states the newest', async () => {
    const out = await check(twoNights(), { wakes: [first(), moveWake(NIGHT)] });
    expect(out.ran).toBe(true);
    expect(out.checkId).toBe(checkIdOf({ planId: 'plan-s2', night: NIGHT }));
    expect(out.record.wakes).toEqual([{ wakeId: 'wake-move-2027-02-10', reason: 'unusual_move' }, { wakeId: 'wake-move-2027-02-11', reason: 'unusual_move' }]);
    expect(out.record.wokenBy).toEqual(['unusual_move']);
    expect(out.update.updateId).toBe(updateIdOf(out.checkId));
    expect([out.update.result, out.update.line]).toEqual(['quiet', { text: WAKE_LINE, by: 'code', code: 'quiet_moved_no_reading' }]);
    expect(out.update.items).toEqual([moveView(NIGHT), firstView]);
    expect(out.update.wokenMoves).toEqual([moveView(NIGHT), firstView]);
    expect(out.record.wokenMoves).toEqual([moveView(NIGHT), firstView]);
    expect(out.record.decisions.find((d) => d.step === 'moves')).toMatchObject({ facts: { days: [NIGHT, EARLIER], ofRecord: [NIGHT, EARLIER] } });
    // neither night's own stored figure is shown: -4.3% on the 11th, -2.1% on the 10th
    for (const n of [...OWN_NUMBERS, -0.0212, 0.0017, 0.0009]) expect(numbersIn(out.update)).not.toContain(n);
  });

  it('the order the wakes are handed in changes nothing a player reads', async () => {
    const a = await check(twoNights(), { wakes: [first(), moveWake(NIGHT)] });
    const b = await check(twoNights(), { wakes: [moveWake(NIGHT), first()] });
    expect(b.update).toEqual(a.update);
    expect(b.record.wokenMoves).toEqual(a.record.wokenMoves);
  });

  it('planted: with the first night\'s wake already answered, the update names the one night', async () => {
    const out = await check(twoNights(), { wakes: [moveWake(NIGHT)] });
    expect(out.update.items).toEqual([moveView(NIGHT)]);
    expect(out.update.wokenMoves).toEqual([moveView(NIGHT)]);
  });

  it('a second run of the same night is the same check and the same update: never a second one', async () => {
    const a = await check(twoNights(), { wakes: [first(), moveWake(NIGHT)] });
    const b = await check({ ...twoNights(), nowIso: '2027-02-12T13:30:00.000Z' }, { wakes: [first(), moveWake(NIGHT)] });
    expect([b.checkId, b.update.updateId]).toEqual([a.checkId, a.update.updateId]);
    // and a night that already has its check gets no second one
    const again = await check(twoNights(), { wakes: [first(), moveWake(NIGHT)], last: a.carry });
    expect(again).toEqual({ ran: false, why: 'night_already_checked', checkId: a.checkId });
  });
});

describe('a check woken for a move is an ordinary check: "no public cause found" is the result quiet with a "moved" line (section 3 point 1)', () => {
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const FOUND = { items: [{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: NIGHT, highlights: ['(made up) Machinery makers fell with the wider market.'] }] };
  // the same night as an ordinary check meets it: woken for its date, the stored prices marking the day with the same numbers
  const ordinaryCase = (o = {}) => caseOf({ wokenBy: ['check_date'], prices: { sessions: [S(NIGHT, 487.2, WAKE.stock, { unusual: true, fundMove: WAKE.fund, marketMove: WAKE.market })] }, ...o });
  const decidedOf = (o) => ({ result: o.result, reason: o.reason, line: o.line, items: o.items, health: o.health, nextCheck: o.nextCheck, ends: o.ends, known: o.known, paidSteps: o.paidSteps, costUsd: o.costUsd });

  it('one search, nothing found that bears on the plan: quiet, "We found no public cause.", the plan stays holding', async () => {
    const paid = cannedPaidStepOf({ canned: { two: NONE, found: FOUND } });
    const out = await check(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT)], paidStep: paid.paidStep });
    expect(paid.calls.map((c) => [c.step, c.search])).toEqual([['two', { symbol: 'DE', question: 'Why did Deere & Company (DE) shares move on 2027-02-11?' }]]);
    expect([out.result, out.reason, out.paidSteps]).toEqual(['quiet', 'moved_nothing_found', 1]);
    expect(out.line).toEqual({ text: `${WAKE_LINE} We found no public cause.`, by: 'code', code: 'quiet_moved_nothing_found' });
    expect([out.health.before.state, out.health.after.state, out.ends]).toEqual(['holding', 'holding', null]);
    expect(out.update).toMatchObject({ result: 'quiet', health: { before: 'holding', after: 'holding' }, wokenBy: ['unusual_move'], planEnded: false, knownAdded: false });
    expect(MOVED_LINES).toContain(out.update.line.code);
  });

  it('no reading made (the job cannot search): quiet, the move stated, nothing paid', async () => {
    const out = await check(caseOf(), { wakes: [moveWake(NIGHT)] });
    expect([out.result, out.reason, out.paidSteps, out.costUsd]).toEqual(['quiet', 'moved_no_reading', 0, 0]);
    expect(MOVED_LINES).toContain(out.update.line.code);
    expect(out.record.decisions.find((d) => d.step === 'paid').code).toBe('not_run_move_alone_no_search');
  });

  it.each([
    ['holding, and no search', { state: 'holding', strainedChecks: 0, calmChecks: 0 }, false],
    ['holding, with a search', { state: 'holding', strainedChecks: 0, calmChecks: 0 }, true],
    ['strained on its second check, with a search', { state: 'strained', strainedChecks: 1, calmChecks: 0 }, true],
    ['strained on its rest turn', { state: 'strained', strainedChecks: 3, calmChecks: 2 }, true],
  ])('a plan %s: what is decided is what a check woken for its date decides on the same night', async (_title, health, canSearch) => {
    const canned = { two: NONE, found: FOUND };
    const woken = await check(caseOf({ canSearch, plan: { health } }), { wakes: [moveWake(NIGHT)], paidStep: cannedPaidStepOf({ canned }).paidStep });
    const ordinary = await check(ordinaryCase({ canSearch, plan: { health } }), { paidStep: cannedPaidStepOf({ canned }).paidStep });
    expect(decidedOf(woken)).toEqual(decidedOf(ordinary));
    expect(woken.result).toBe('quiet');
    expect([woken.record.wokenBy, ordinary.record.wokenBy]).toEqual([['unusual_move'], ['check_date']]);
  });

  it('a strained plan woken for a move with no cause found stays strained and counts one more calm check, as any quiet check does', async () => {
    const health = { state: 'strained', strainedChecks: 1, calmChecks: 0 };
    const out = await check(caseOf({ canSearch: true, plan: { health } }), { wakes: [moveWake(NIGHT)], paidStep: cannedPaidStepOf({ canned: { two: NONE, found: FOUND } }).paidStep });
    expect([out.result, out.health.after.state, out.health.after.strainedChecks, out.health.after.calmChecks]).toEqual(['quiet', 'strained', 2, 1]);
    expect(out.update.line.code).toBe('quiet_moved_nothing_found');
  });

  it('planted: a page the reading takes as bearing on the plan is an ordinary strained result, not a "moved" line', async () => {
    const found = { items: [{ url: 'https://markets.example.com/deere', title: 'Deere dealers report cancellations', host: 'markets.example.com', publishedDate: NIGHT, highlights: [BODY] }] };
    const paid = cannedPaidStepOf({ canned: { two: { verdict: 'strained', item: 2, quote: QUOTE, line: LINE }, found } });
    const out = await check(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT)], paidStep: paid.paidStep });
    expect([out.result, out.reason, out.health.after.state]).toEqual(['strained', 'model_strained', 'strained']);
    expect(MOVED_LINES).not.toContain(out.update.line.code);
    // the move of record is still on the update, whatever its line says
    expect(out.update.wokenMoves).toEqual([moveView(NIGHT)]);
  });
});

describe('the news read reaches back far enough for a headline that waits (section 4 point 1)', () => {
  const FRIDAY = '2027-02-12';
  const TUESDAY = '2027-02-16';
  const FAIL = { one: { fail: 'timeout' } };
  const failing = () => cannedPaidStepOf({ canned: FAIL }).paidStep;
  /** A made-up vendor: it answers a read with the headlines published on or after the day the read starts. */
  const vendorOf = (all) => (fromDay) => all.filter((h) => etDateOf(h.publishedAt) >= fromDay);
  const quietNight = (night, o = {}) => caseOf({ night, wokenBy: ['check_date'], prices: { sessions: [S(night, 509.1)] }, ...o });

  it('a check with nothing left unread leaves both reads to start on its own night', async () => {
    const out = await check(quietNight(NIGHT));
    expect(out.carry.readFrom).toEqual({ news: NIGHT, earnings: NIGHT });
  });

  it('a headline left unread by a reading that failed is handed in again across two checks, and shown on the third', async () => {
    const A = headline('a', '2027-02-11T14:30:00.000Z'); // 9:30 AM Eastern on Thursday the 11th
    const read = vendorOf([A]);

    // Thursday: the reading fails
    const one = await check(quietNight(NIGHT, { items: read('2027-02-10') }), { paidStep: failing() });
    expect([one.result, one.reason, one.carry.unread, one.carry.readFrom.news]).toEqual(['data_gap', 'reading_not_finished', { a: { failed: 1, why: 'timeout' } }, '2027-02-11']);

    // Friday: the read starts where Thursday's check said, so the headline is handed in again; the reading fails again
    const two = await check(quietNight(FRIDAY, { items: read(one.carry.readFrom.news) }), { last: one.carry, paidStep: failing() });
    expect(two.record.inputs.news.items.map((i) => i.id)).toEqual(['a']);
    expect([two.carry.unread, two.carry.readFrom.news]).toEqual([{ a: { failed: 2, why: 'timeout' } }, '2027-02-11']);
    // the day is earlier than Friday's own night: a read that started on the night would miss it
    expect(two.carry.readFrom.news < two.carry.night).toBe(true);
    expect(read(two.carry.night)).toEqual([]);

    // Tuesday: handed in a third time, read, and shown
    const reads = cannedPaidStepOf({ canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: QUOTE, line: LINE } } });
    const three = await check(quietNight(TUESDAY, { items: read(two.carry.readFrom.news) }), { last: two.carry, paidStep: reads.paidStep });
    expect([three.result, three.reason]).toEqual(['strained', 'model_strained']);
    expect(three.update.line).toEqual({ text: LINE, by: 'model', code: null });
    expect(three.update.items).toEqual([{ kind: 'headline', id: 'a', title: A.title, url: A.link, source: 'finance.example.com', publication: 'finance.example.com', publishedDate: '2027-02-11', quote: QUOTE }]);
    // once it is read, nothing waits: the next read starts on the check's own night again
    expect([three.carry.unread, three.carry.seen.news, three.carry.readFrom.news]).toEqual([{}, ['a'], TUESDAY]);
  });

  it('planted: a read that starts on the last check\'s night hands the waiting headline in to nobody, and it is never shown; the check keeps asking for its day', async () => {
    const A = headline('a', '2027-02-11T14:30:00.000Z');
    const read = vendorOf([A]);
    const one = await check(quietNight(NIGHT, { items: read('2027-02-10') }), { paidStep: failing() });
    const two = await check(quietNight(FRIDAY, { items: read(one.carry.readFrom.news) }), { last: one.carry, paidStep: failing() });
    const missed = await check(quietNight(TUESDAY, { items: read(two.carry.night) }), { last: two.carry });
    expect([missed.result, missed.reason, missed.update.items]).toEqual(['quiet', 'nothing_new', []]);
    expect(missed.update.line.text).toBe('Nothing new on DE since the last check on Friday, February 12.');
    // the count stays, and so does the day the next read must reach back to
    expect([missed.carry.unread, missed.carry.readFrom.news]).toEqual([{ a: { failed: 2, why: 'timeout' } }, '2027-02-11']);
  });

  it('several headlines left unread: the read starts on the day of the oldest', async () => {
    const all = [headline('old', '2027-02-08T15:00:00.000Z'), headline('mid', '2027-02-10T15:00:00.000Z'), headline('new', '2027-02-11T15:00:00.000Z')];
    const out = await check(quietNight(NIGHT, { items: all }), { paidStep: failing() });
    expect(Object.keys(out.carry.unread).sort()).toEqual(['mid', 'new', 'old']);
    expect(out.carry.readFrom.news).toBe('2027-02-08');
    // planted: without the oldest, the day is the next oldest's
    const fewer = await check(quietNight(NIGHT, { items: all.slice(1) }), { paidStep: failing() });
    expect(fewer.carry.readFrom.news).toBe('2027-02-10');
    // planted: the same three, read: nothing waits
    const read = await check(quietNight(NIGHT, { items: all }), { paidStep: cannedPaidStepOf({ canned: { one: { flagged: [] } } }).paidStep });
    expect([read.carry.unread, read.carry.readFrom.news]).toEqual([{}, NIGHT]);
  });

  it('a headline published the morning after the night, before the check ran, and left unread: the read still starts no later than the night', async () => {
    // 6:30 AM Eastern on Friday the 12th; the check of Thursday's night runs at 7:00 AM Eastern that Friday
    const out = await check(quietNight(NIGHT, { items: [headline('early', '2027-02-12T11:30:00.000Z')] }), { paidStep: failing() });
    expect(out.carry.unread).toEqual({ early: { failed: 1, why: 'timeout' } });
    expect(out.carry.readFrom.news).toBe(NIGHT);
  });

  it('a headline a strained plan\'s rest check did not read waits: the read starts on its day, and the next check reads it', async () => {
    const W = headline('w', '2027-02-09T15:00:00.000Z');
    const strained = { health: { state: 'strained', strainedChecks: 3, calmChecks: 2 } };
    const rest = await check(quietNight(NIGHT, { plan: strained, items: [W] }));
    expect([rest.reason, rest.paidSteps, rest.carry.rested, rest.carry.readFrom.news]).toEqual(['rest_turn', 0, true, '2027-02-09']);
    const next = await check(quietNight(FRIDAY, { plan: { health: { state: 'strained', strainedChecks: 4, calmChecks: 3 } }, items: vendorOf([W])(rest.carry.readFrom.news) }), {
      last: rest.carry, paidStep: cannedPaidStepOf({ canned: { one: { flagged: [] } } }).paidStep,
    });
    expect([next.paidSteps, next.carry.seen.news, next.carry.readFrom.news]).toEqual([1, ['w'], FRIDAY]);
  });

  it('a night whose news read failed cannot tell what is still owed: the day the last check left is kept', async () => {
    const one = await check(quietNight(NIGHT, { items: [headline('a', '2027-02-11T14:30:00.000Z')] }), { paidStep: failing() });
    const blind = await check(quietNight(FRIDAY, { newsFailed: true }), { last: one.carry });
    expect([blind.carry.unread, blind.carry.readFrom.news]).toEqual([{ a: { failed: 1, why: 'timeout' } }, '2027-02-11']);
    // planted: the last check left nothing unread, so the same failed night keeps the last check's own night, which is as far back as it asked
    const calm = await check(quietNight(NIGHT));
    const blindCalm = await check(quietNight(FRIDAY, { newsFailed: true }), { last: calm.carry });
    expect(blindCalm.carry.readFrom.news).toBe(NIGHT);
  });

  it('the day is never later than the check\'s own night, whatever the night leaves', async () => {
    const A = headline('a', '2027-02-11T14:30:00.000Z');
    const one = await check(quietNight(NIGHT, { items: [A] }), { paidStep: failing() });
    const two = await check(quietNight(FRIDAY, { items: [A, headline('late', '2027-02-13T02:00:00.000Z')] }), { last: one.carry, paidStep: failing() });
    const three = await check(quietNight(TUESDAY, { newsFailed: true }), { last: two.carry });
    const four = await check(quietNight('2027-02-17', { items: [] }), { last: three.carry });
    const outs = [one, two, three, four];
    expect(outs.map((o) => o.carry.readFrom.news)).toEqual(['2027-02-11', '2027-02-11', '2027-02-11', '2027-02-11']);
    for (const o of outs) {
      expect(o.carry.readFrom.news <= o.carry.night, o.carry.night).toBe(true);
      expect(o.carry.readFrom.earnings <= o.carry.night, o.carry.night).toBe(true);
    }
  });

  it('a report that waits for its figures holds the earnings read back to its day, until the figures are read', async () => {
    const waiting = { symbol: 'DE', date: '2027-02-10', timing: 'BeforeMarket', period: '2027-01-31', epsActual: null, epsEstimate: 5.2 };
    const one = await check(quietNight(NIGHT, { reports: [waiting] }));
    expect([one.carry.readFrom.earnings, one.carry.readFrom.news]).toEqual(['2027-02-10', NIGHT]);
    const out = cannedPaidStepOf({ canned: { one: { flagged: [] } } });
    const two = await check(quietNight(FRIDAY, { reports: [{ ...waiting, epsActual: 4.77 }] }), { last: one.carry, paidStep: out.paidStep });
    expect([two.carry.seen.reports, two.carry.readFrom.earnings]).toEqual([['DE|2027-01-31|2027-02-10'], FRIDAY]);
  });
});

describe('the list of unread things holds 60 (section 4 point 2)', () => {
  const failing = () => cannedPaidStepOf({ canned: { one: { fail: 'timeout' } } }).paidStep;
  const idOf = (n) => `u${String(n).padStart(2, '0')}`;
  /** `count` things earlier checks left unread, the oldest first, each with two failed readings against it. */
  const unreadOf = (count) => Object.fromEntries(Array.from({ length: count }, (_, k) => [idOf(k + 1), { failed: 2, why: 'timeout' }]));
  const fresh = ['n1', 'n2', 'n3'].map((id, k) => headline(id, `2027-02-11T1${k + 3}:00:00.000Z`));
  const nightOf = (count, o = {}) => caseOf({ wokenBy: ['check_date'], prices: { sessions: [S(NIGHT, 509.1)] }, lastCheck: lastOn('2027-02-10', { unread: unreadOf(count) }), items: fresh, ...o });

  it('the limit is 60', () => {
    expect(UNREAD_MAX).toBe(60);
  });

  it('sixty left before and three more tonight: the three oldest counts are dropped, exactly sixty are kept, and the record says how many went', async () => {
    const out = await check(nightOf(60), { paidStep: failing() });
    const kept = Object.keys(out.carry.unread);
    expect(kept).toHaveLength(60);
    expect(kept).toEqual([...Array.from({ length: 57 }, (_, k) => idOf(k + 4)), ...kept.slice(57)]);
    expect(kept.slice(57).sort()).toEqual(['n1', 'n2', 'n3']);
    for (const gone of ['u01', 'u02', 'u03']) expect(kept).not.toContain(gone);
    expect(out.carry.unread.u04).toEqual({ failed: 2, why: 'timeout' });
    expect(out.carry.unread.n1).toEqual({ failed: 1, why: 'timeout' });
    const said = out.record.decisions.filter((d) => d.step === 'unread');
    expect(said).toHaveLength(1);
    expect(said[0]).toMatchObject({ step: 'unread', code: 'oldest_dropped', facts: { dropped: 3, kept: 60 } });
    // what the record keeps is what the next check is handed
    expect(out.record.carry.unread).toEqual(out.carry.unread);
  });

  it('planted: fifty-seven before and three tonight is exactly sixty: nothing is dropped and nothing is said', async () => {
    const out = await check(nightOf(57), { paidStep: failing() });
    const kept = Object.keys(out.carry.unread);
    expect(kept).toHaveLength(60);
    expect(kept.slice(0, 3)).toEqual(['u01', 'u02', 'u03']);
    expect(out.record.decisions.filter((d) => d.step === 'unread')).toEqual([]);
  });

  it('seventy before and three tonight: thirteen go, sixty stay', async () => {
    const out = await check(nightOf(70), { paidStep: failing() });
    expect(Object.keys(out.carry.unread)).toHaveLength(60);
    expect(Object.keys(out.carry.unread)[0]).toBe('u14');
    expect(out.record.decisions.find((d) => d.step === 'unread').facts).toEqual({ dropped: 13, kept: 60 });
  });

  it('a thing whose count was dropped is new again with no failed reading against it; one that was kept goes on from its count', async () => {
    const out = await check(nightOf(60), { paidStep: failing() });
    // Friday: the vendor returns a dropped thing (u01) and a kept one (u30); the reading fails again
    const friday = caseOf({
      night: '2027-02-12', wokenBy: ['check_date'], prices: { sessions: [S('2027-02-12', 509.1)] },
      items: [headline('u01', '2027-02-11T09:00:00.000Z'), headline('u30', '2027-02-11T09:05:00.000Z')],
    });
    const next = await check(friday, { last: out.carry, paidStep: failing() });
    expect(next.carry.unread.u01).toEqual({ failed: 1, why: 'timeout' });
    expect(next.carry.unread.u30).toEqual({ failed: 3, why: 'timeout' });
    // the list was full, so the one newcomer (u01, new again) pushes out the oldest count left (u04), and the record says so
    expect(Object.keys(next.carry.unread)).toHaveLength(60);
    expect(Object.keys(next.carry.unread)).not.toContain('u04');
    expect(next.record.decisions.find((d) => d.step === 'unread')).toMatchObject({ code: 'oldest_dropped', facts: { dropped: 1, kept: 60 } });
  });
});

// ── the rows the review of the job added (docs/audits/20261223_PLAN_CHECK_SESSION2_REVIEW.md) ─────────────────────
const quietNightOf = (night, o = {}) => caseOf({ night, wokenBy: ['check_date'], prices: { sessions: [S(night, 509.1)] }, ...o });
const paidCodesOf = (out) => out.record.decisions.filter((d) => d.step === 'paid').map((d) => d.code);

describe('after a lost call (the job\'s `lostCall`): a gap by name, whatever is or is not new (rule 5; ruling 9)', () => {
  const afterLoss = (c, { paidStep = never(), ...o } = {}) => runCheck({ ...inputsOfCase(c), ...o, lostCall: true, paidStep });
  const notMade = () => {
    const calls = [];
    return { calls, paidStep: async ({ step }) => { calls.push(step); return { ok: false, reason: 'call_lost', called: false, costUnknown: false, costUsd: null }; } };
  };

  it('nothing new tonight: still a gap with its reason said, and no paid step is asked for', async () => {
    const out = await afterLoss(quietNightOf(NIGHT));
    expect([out.result, out.paidSteps, out.costUsd]).toEqual(['data_gap', 0, 0]);
    expect(out.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: 'call_lost' }));
    expect(paidCodesOf(out)).toEqual(['not_run_call_lost']);
    expect(out.line.by).toBe('code');
    // planted: the same night with no lost call is quiet, with nothing said about a reading
    const calm = await check(quietNightOf(NIGHT));
    expect([calm.result, paidCodesOf(calm)]).toEqual(['quiet', ['not_run_nothing_new']]);
    expect(calm.record.gaps.filter((g) => g.code === 'reading_not_finished')).toEqual([]);
  });

  it('a new headline tonight: the step the job does not make is recorded as not called, the result is a gap, and the headline has one failed reading against it', async () => {
    const step = notMade();
    const out = await afterLoss(quietNightOf(NIGHT, { items: [headline('a', '2027-02-11T14:30:00.000Z')] }), { paidStep: step.paidStep });
    expect(step.calls).toEqual(['one']);
    expect([out.result, out.paidSteps]).toEqual(['data_gap', 0]);
    expect(out.record.paid.map((p) => [p.step, p.called, p.failed, p.costUnknown])).toEqual([['one', false, 'call_lost', false]]);
    expect(out.record.gaps.filter((g) => g.code === 'reading_not_finished')).toEqual([expect.objectContaining({ why: 'call_lost' })]);
    expect(out.carry.unread).toEqual({ a: { failed: 1, why: 'call_lost' } });
    // nothing was handed to a model: the record does not say the headline was
    expect(out.record.inputs.news.items.map((i) => [i.id, i.handed])).toEqual([['a', false]]);
  });

  it('a move woke the plan, and the job can search: no search and no reading; the gap, never "no public cause found"', async () => {
    const step = notMade();
    const out = await afterLoss(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT)], paidStep: step.paidStep });
    expect(step.calls).toEqual(['two']);
    expect([out.result, out.paidSteps]).toEqual(['data_gap', 0]);
    expect(MOVED_LINES).not.toContain(out.line.code);
    expect(out.record.paid.map((p) => [p.step, p.called, p.failed])).toEqual([['two', false, 'call_lost']]);
  });
});

describe('a step the run had no time left to begin (the job\'s `out_of_time`): a gap, and no failed reading counted', () => {
  it.each([
    ['out_of_time', {}],
    ['search_failed', { a: { failed: 1, why: 'search_failed' } }],
  ])('%s', async (reason, unread) => {
    const paidStep = async () => ({ ok: false, reason, called: false, costUnknown: false, costUsd: null });
    const out = await check(quietNightOf(NIGHT, { items: [headline('a', '2027-02-11T14:30:00.000Z')] }), { paidStep });
    expect([out.result, out.paidSteps]).toEqual(['data_gap', 0]);
    expect(out.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: reason }));
    expect(out.carry.unread).toEqual(unread);
    // either way the headline still waits: the next read starts no later than its day, and it is not marked as seen
    expect([out.carry.readFrom.news, out.carry.seen.news]).toEqual(['2027-02-11', []]);
  });
});

describe('a first check whose read failed: the next read still starts where the plan started', () => {
  // followed on Saturday 6 Feb 2027: the plan's start day is the 6th, the first market day on or after it Monday the 8th
  const firstCheck = (o = {}) => caseOf({ lastCheck: null, wokenBy: ['check_date'], prices: { sessions: [S(NIGHT, 509.1)] }, plan: { followedOn: '2027-02-06' }, ...o });

  it('both reads failed: the news read is held to the start day, the earnings read to the first market day', async () => {
    const out = await check(firstCheck({ newsFailed: true, earningsFailed: true }));
    expect(out.record.since).toMatchObject({ first: true, startDay: '2027-02-06' });
    expect(out.carry.readFrom).toEqual({ news: '2027-02-06', earnings: '2027-02-08' });
  });

  it('each read by itself', async () => {
    expect((await check(firstCheck({ newsFailed: true }))).carry.readFrom).toEqual({ news: '2027-02-06', earnings: NIGHT });
    expect((await check(firstCheck({ earningsFailed: true }))).carry.readFrom).toEqual({ news: NIGHT, earnings: '2027-02-08' });
  });

  it('planted: a first check that read both leaves both reads to start on its own night', async () => {
    expect((await check(firstCheck())).carry.readFrom).toEqual({ news: NIGHT, earnings: NIGHT });
  });

  it('and the second check, with the read still down, keeps the day', async () => {
    const one = await check(firstCheck({ newsFailed: true }));
    const two = await check(quietNightOf('2027-02-12', { plan: { followedOn: '2027-02-06' }, newsFailed: true }), { last: one.carry });
    expect(two.carry.readFrom.news).toBe('2027-02-06');
  });
});

describe('a move held for a reading is not dropped by a night whose stored prices were not read', () => {
  const FRIDAY = '2027-02-12';
  const TUESDAY = '2027-02-16';
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const moveDay = S(NIGHT, 477.94, WAKE.stock, { unusual: true, fundMove: WAKE.fund, marketMove: WAKE.market });

  it('the reading on the move fails; the next night has no prices; the night after finds the move again and reads it', async () => {
    // Thursday: the move's wake, and a reading that fails
    const one = await check(caseOf({ canSearch: true, prices: { sessions: [moveDay] } }), { wakes: [moveWake(NIGHT)], paidStep: cannedPaidStepOf({ canned: { two: { fail: 'timeout' } } }).paidStep });
    expect([one.result, one.carry.movesSince, one.carry.seen.moves]).toEqual(['data_gap', '2027-02-10', []]);
    // Friday: the stored prices were not read. The span the moves are read from stays open
    const two = await check(quietNightOf(FRIDAY, { pricesFailed: true }), { last: one.carry });
    expect([two.carry.movesSince, two.carry.seen.moves]).toEqual(['2027-02-10', []]);
    // Tuesday: the prices are back, the move of Thursday is found in them, and one search reads it
    const paid = cannedPaidStepOf({ canned: { two: NONE } });
    const three = await check(caseOf({ night: TUESDAY, wokenBy: ['check_date'], canSearch: true, prices: { sessions: [S(TUESDAY, 480.1), S(FRIDAY, 479.2), moveDay] } }), { last: two.carry, paidStep: paid.paidStep });
    expect(three.record.decisions.find((d) => d.step === 'moves').facts.days).toEqual([NIGHT]);
    expect(paid.calls.map((c) => c.step)).toEqual(['two']);
    expect([three.result, three.carry.movesSince]).toEqual(['quiet', TUESDAY]);
  });

  it('a night with no prices that answered a wake\'s own move keeps that move as seen: the open span does not hand it in a second time', async () => {
    const last = lastOn('2027-02-10');
    const paid = cannedPaidStepOf({ canned: { two: NONE } });
    const one = await check(caseOf({ canSearch: true, pricesFailed: true }), { wakes: [moveWake(NIGHT)], paidStep: paid.paidStep });
    expect(one.record.gaps).toContainEqual(expect.objectContaining({ code: 'prices_not_in' }));
    expect([one.carry.movesSince, one.carry.seen.moves]).toEqual([last.night, [`move:${NIGHT}`]]);
    // the next night, prices back, the same day marked unusual in them: not a new thing
    const never2 = never();
    const two = await check(caseOf({ night: FRIDAY, wokenBy: ['check_date'], canSearch: true, prices: { sessions: [S(FRIDAY, 479.2), moveDay] } }), { last: one.carry, paidStep: never2 });
    expect(two.record.decisions.find((d) => d.step === 'moves').facts.days).toEqual([]);
    expect(two.carry.movesSince).toBe(FRIDAY);
  });

  it('planted: with the prices read on the night between, the held move is found that night', async () => {
    const one = await check(caseOf({ canSearch: true, prices: { sessions: [moveDay] } }), { wakes: [moveWake(NIGHT)], paidStep: cannedPaidStepOf({ canned: { two: { fail: 'timeout' } } }).paidStep });
    const paid = cannedPaidStepOf({ canned: { two: NONE } });
    const two = await check(caseOf({ night: FRIDAY, wokenBy: ['check_date'], canSearch: true, prices: { sessions: [S(FRIDAY, 479.2), moveDay] } }), { last: one.carry, paidStep: paid.paidStep });
    expect(two.record.decisions.find((d) => d.step === 'moves').facts.days).toEqual([NIGHT]);
    expect(two.carry.movesSince).toBe(FRIDAY);
  });
});

describe('the vendor\'s list cut at its limit while an earlier check still owed a headline: recorded, never a line', () => {
  const FRIDAY = '2027-02-12';
  const TUESDAY = '2027-02-16';
  const A = headline('a', '2027-02-11T14:30:00.000Z');
  const failing = () => cannedPaidStepOf({ canned: { one: { fail: 'timeout' } } }).paidStep;
  const withCut = (c, { last, cut = true }) => { const base = inputsOfCase(c); return runCheck({ ...base, last, readings: { ...base.readings, news: { ...base.readings.news, cut } }, paidStep: never() }); };
  const owedOf = (out) => out.record.decisions.filter((d) => d.step === 'news_owed').map((d) => [d.code, d.facts]);
  /** Two checks that failed to read `a`: the second leaves its read starting before its own night. */
  const twoFailed = async () => {
    const one = await check(quietNightOf(NIGHT, { items: [A] }), { paidStep: failing() });
    const two = await check(quietNightOf(FRIDAY, { items: [A] }), { last: one.carry, paidStep: failing() });
    expect([two.carry.readFrom.news, two.carry.night]).toEqual(['2027-02-11', FRIDAY]);
    return two;
  };

  it('owed from before the last check\'s night, and the list came back cut: the record says so, with the day and how many came back', async () => {
    const two = await twoFailed();
    const out = await withCut(quietNightOf(TUESDAY, { items: [] }), { last: two.carry });
    expect(owedOf(out)).toEqual([['cut_while_owed', { owedFrom: '2027-02-11', waiting: two.carry.newsWaiting, lastReadFailed: false, returned: 0 }]]);
    // it changes nothing a player reads: the same night with the list whole gives the same result and line
    const whole = await withCut(quietNightOf(TUESDAY, { items: [] }), { last: two.carry, cut: false });
    expect(owedOf(whole)).toEqual([]);
    expect([out.result, out.line, out.update?.line ?? null]).toEqual([whole.result, whole.line, whole.update?.line ?? null]);
  });

  it('planted: a cut list with nothing owed from before the last check\'s night says nothing', async () => {
    const calm = await check(quietNightOf(NIGHT));
    expect(owedOf(await withCut(quietNightOf(FRIDAY, { items: [] }), { last: calm.carry }))).toEqual([]);
    // and a first check has no last check to owe from
    expect(owedOf(await withCut(caseOf({ lastCheck: null, wokenBy: ['check_date'], prices: { sessions: [S(NIGHT, 509.1)] } }), { last: null }))).toEqual([]);
  });

  it('a night whose news read failed cannot be cut: nothing is said', async () => {
    const two = await twoFailed();
    const base = inputsOfCase(quietNightOf(TUESDAY, { newsFailed: true }));
    const out = await runCheck({ ...base, last: two.carry, readings: { ...base.readings, news: { ...base.readings.news, cut: true } }, paidStep: never() });
    expect(owedOf(out)).toEqual([]);
  });
});

describe('the vendor\'s list cut while a headline of the last check\'s OWN night was left unread (the count the last check kept)', () => {
  const FRIDAY = '2027-02-12';
  const A = headline('a', '2027-02-11T14:30:00.000Z');
  const withCut = (c, { last, cut = true }) => { const base = inputsOfCase(c); return runCheck({ ...base, last, readings: { ...base.readings, news: { ...base.readings.news, cut } }, paidStep: never() }); };
  const owedOf = (out) => out.record.decisions.filter((d) => d.step === 'news_owed').map((d) => [d.code, d.facts]);

  it.each([
    ['the ledger refused the money', async () => ({ ok: false, refused: 'month_limit' })],
    ['the run had no time for the step', async () => ({ ok: false, reason: 'out_of_time', called: false, searched: false, costUnknown: false, costUsd: null })],
  ])('%s: the read still starts on the night itself, the count says one waits, and the next cut read says a headline was owed', async (_why, paidStep) => {
    const one = await check(quietNightOf(NIGHT, { items: [A] }), { paidStep });
    // nothing counts against the headline, and the read's start is the night: only the count says one is owed
    expect([one.carry.readFrom.news, one.carry.night, one.carry.newsWaiting, one.carry.unread]).toEqual([NIGHT, NIGHT, 1, {}]);
    const out = await withCut(quietNightOf(FRIDAY, { items: [] }), { last: one.carry });
    expect(owedOf(out)).toEqual([['cut_while_owed', { owedFrom: NIGHT, waiting: 1, lastReadFailed: false, returned: 0 }]]);
    // planted: the same carry with nothing left waiting says nothing (this is what the check said before the count)
    expect(owedOf(await withCut(quietNightOf(FRIDAY, { items: [] }), { last: { ...one.carry, newsWaiting: 0 } }))).toEqual([]);
    // and a carry of an older shape, with no count, is read as none waiting
    const { newsWaiting: _dropped, ...older } = one.carry;
    expect(owedOf(await withCut(quietNightOf(FRIDAY, { items: [] }), { last: older }))).toEqual([]);
  });

  it('the count is 0 after a reading that finished, and after a night with nothing new', async () => {
    const read = await check(quietNightOf(NIGHT, { items: [A] }), { paidStep: cannedPaidStepOf({ canned: { one: { flagged: [] } } }).paidStep });
    expect([read.paidSteps, read.carry.newsWaiting, read.carry.seen.news]).toEqual([1, 0, ['a']]);
    expect((await check(quietNightOf(NIGHT))).carry.newsWaiting).toBe(0);
  });
});

describe('the one search did not answer, and a headline in hand carries its own article (the job\'s `searchFailed`)', () => {
  // `a` has its article; `b` has a title only, so the one search is asked for `b`
  const A = headline('a', '2027-02-11T14:30:00.000Z');
  const B = headline('b', '2027-02-11T15:30:00.000Z', { body: '' });
  const night = (o = {}) => quietNightOf(NIGHT, { items: [A, B], canSearch: true, ...o });
  const OK = { ok: true, model: 'model-of-the-row', costUsd: 0.008, elapsedMs: 5, usage: null, attempts: 1, found: null, costUnknown: false };
  /** A paid step as the job makes it: step one flags both; step two is built from what is in hand, and answers `two`. */
  const stepOf = ({ two, searchFailed = true }) => {
    const calls = [];
    return {
      calls,
      paidStep: async ({ step, search, build, textInHand }) => {
        calls.push({ step, search, textInHand });
        if (step === 'one') { build(); return { ...OK, output: { flagged: [1, 2] } }; }
        // as the job builds it: nothing found after a search that answered, or the things in hand after one that failed
        const request = build(searchFailed ? null : { items: [] }, { searchFailed });
        const nOf = (id) => Number(new RegExp(`(\\d+)\\. \\[headline\\] [^\\n]*orders ${id} \\(`).exec(request.user)[1]);
        return { ...OK, output: typeof two === 'function' ? two(nOf) : two, searched: true, searchCostUsd: null, costUnknown: searchFailed, ...(searchFailed ? { searchFailed: true } : {}) };
      },
    };
  };
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const gapsOf = (out) => out.record.gaps.filter((g) => g.code === 'reading_not_finished').map((g) => g.why);

  it('the step is told that a thing in hand carries its own text; the search is asked for the headline that has none', async () => {
    const step = stepOf({ two: NONE });
    await check(night(), { paidStep: step.paidStep });
    expect(step.calls).toEqual([
      { step: 'one', search: null, textInHand: undefined },
      { step: 'two', search: { symbol: 'DE', question: B.title }, textInHand: true },
    ]);
    // two headlines with a title only: nothing in hand has its own text
    const bare = stepOf({ two: NONE });
    await check(night({ items: [{ ...A, body: '' }, B] }), { paidStep: bare.paidStep });
    expect(bare.calls[1].textInHand).toBe(false);
    // a move alone: nothing in hand has its own text
    const move = stepOf({ two: NONE });
    await check(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT)], paidStep: move.paidStep });
    expect(move.calls).toEqual([{ step: 'two', search: expect.objectContaining({ symbol: 'DE' }), textInHand: false }]);
  });

  it('nothing found in what was read: the headline with its article is read and done; the one the search was for is not, with one failed reading; the result is a gap by name', async () => {
    const step = stepOf({ two: NONE });
    const out = await check(night(), { paidStep: step.paidStep });
    expect([out.result, out.paidSteps]).toEqual(['data_gap', 2]);
    expect(gapsOf(out)).toEqual(['search_failed']);
    expect(out.carry.unread).toEqual({ b: { failed: 1, why: 'search_failed' } });
    expect(out.carry.seen.news).toEqual(['a']);
    expect(out.carry.newsWaiting).toBe(1);
    expect(out.record.paid.map((p) => [p.step, p.called, p.searched, p.searchFailed ?? null, p.failed])).toEqual([['one', true, undefined, null, null], ['two', true, true, true, null]]);
    expect(out.record.decisions.find((d) => d.step === 'paid_two')).toMatchObject({ code: 'none', facts: { searchFailed: true, notRead: 'b' } });
    expect(MOVED_LINES).not.toContain(out.line.code);
    // the next check takes `b` up again as new, and never `a`
    const noTime = async () => ({ ok: false, reason: 'out_of_time', called: false, searched: false, costUnknown: false, costUsd: null });
    const after = await check(quietNightOf('2027-02-12', { items: [A, B], canSearch: true }), { last: out.carry, paidStep: noTime });
    expect(after.record.inputs.news.items.map((i) => [i.id, i.new])).toEqual([['b', true]]);
  });

  it('something that may go against the reason, read in the article in hand: the result is strained on that headline; the failed search is still recorded, and its headline still waits', async () => {
    const step = stepOf({ two: (nOf) => ({ verdict: 'strained', item: nOf('a'), quote: QUOTE, line: LINE }) });
    const out = await check(night(), { paidStep: step.paidStep });
    expect([out.result, out.reason]).toEqual(['strained', 'model_strained']);
    expect(out.items.map((i) => i.id)).toEqual(['a']);
    expect(gapsOf(out)).toEqual(['search_failed']);
    expect(out.carry.unread).toEqual({ b: { failed: 1, why: 'search_failed' } });
    expect(out.carry.seen.news).toEqual(['a']);
  });

  it('a finding that rests on the very headline the search was for: that headline is read too, and nothing counts against it', async () => {
    const step = stepOf({ two: (nOf) => ({ verdict: 'strained', item: nOf('b'), quote: 'dealers report cancelled spring tractor orders', line: LINE }) });
    const out = await check(night(), { paidStep: step.paidStep });
    expect(out.result).toBe('strained');
    expect(out.items.map((i) => i.id)).toEqual(['b']);
    expect(out.carry.unread).toEqual({});
    expect([...out.carry.seen.news].sort()).toEqual(['a', 'b']);
    expect(gapsOf(out)).toEqual(['search_failed']);
  });

  it('planted: the same answers from a search that DID answer (and found nothing) are a finished reading of both: quiet, no gap', async () => {
    const step = stepOf({ two: NONE, searchFailed: false });
    const out = await check(night(), { paidStep: step.paidStep });
    expect([out.result, gapsOf(out), out.carry.unread]).toEqual(['quiet', [], {}]);
    expect([...out.carry.seen.news].sort()).toEqual(['a', 'b']);
    expect(out.record.paid[1]).toMatchObject({ searched: true, searchFailed: false });
  });

  it('the record says "searched" only for a search that was made', async () => {
    const answering = (two) => async ({ step, build }) => { if (step === 'one') { build(); return { ...OK, output: { flagged: [1, 2] } }; } return two; };
    const searchedOf = async (two) => (await check(night(), { paidStep: answering(two) })).record.paid.find((p) => p.step === 'two').searched;
    expect(await searchedOf({ ok: false, refused: 'month_limit' })).toBe(false);
    expect(await searchedOf({ ok: false, reason: 'out_of_time', called: false, searched: false, costUnknown: false, costUsd: null })).toBe(false);
    expect(await searchedOf({ ok: false, reason: 'call_lost', called: false, searched: false, costUnknown: false, costUsd: null })).toBe(false);
    expect(await searchedOf({ ok: false, reason: 'out_of_time', called: false, searched: true, costUnknown: true, costUsd: null })).toBe(true);
    expect(await searchedOf({ ok: false, reason: 'search_failed', called: false, searched: true, costUnknown: true, costUsd: null })).toBe(true);
    // a call lost with an earlier run: nobody knows whether its search ran, and the record says exactly that
    expect(await searchedOf({ ok: false, reason: 'call_lost', searched: null, costUnknown: true, costUsd: null })).toBe(null);
    // an answer that does not say (the replay's): a search was asked, and it is taken as made
    expect(await searchedOf({ ok: false, reason: 'timeout', costUnknown: false, costUsd: 0.02 })).toBe(true);
  });

  it('the record says the search failed whichever way the caller says it: on its answer, by the step\'s reason, or when it had the request built', async () => {
    const answering = (two) => async ({ step, build }) => { if (step === 'one') { build(); return { ...OK, output: { flagged: [1, 2] } }; } return typeof two === 'function' ? two(build) : two; };
    const failedOf = async (two) => (await check(night(), { paidStep: answering(two) })).record.paid.find((p) => p.step === 'two').searchFailed;
    // the step made no call (nothing to read), and gives the reason alone
    expect(await failedOf({ ok: false, reason: 'search_failed', called: false, searched: true, costUnknown: true, costUsd: null })).toBe(true);
    // the turn threw after the search failed: the answer carries the flag
    expect(await failedOf({ ok: false, reason: 'step_threw', called: true, searched: true, searchFailed: true, costUnknown: true, costUsd: null })).toBe(true);
    // the caller said so only when it had the request built, and its answer forgot: the record still says it, and the gap is there
    const forgot = await check(night(), { paidStep: answering((build) => { build(null, { searchFailed: true }); return { ...OK, output: NONE, searched: true }; }) });
    expect(forgot.record.paid.find((p) => p.step === 'two').searchFailed).toBe(true);
    expect([forgot.result, gapsOf(forgot)]).toEqual(['data_gap', ['search_failed']]);
    // planted: a search that answered, and a turn that failed for its own reason
    expect(await failedOf({ ok: false, reason: 'timeout', called: true, searched: true, costUnknown: false, costUsd: 0.02 })).toBe(false);
  });
});

describe('a turn made after a failed search for a MOVE: the move is not counted as read, whatever the caller did', () => {
  // The job makes no call here (nothing in hand carries its own text). The check's own rule still holds if a caller
  // does: the thing the search was for is not read, so the move is held for the next check and never called "no cause".
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const OK = { ok: true, model: 'model-of-the-row', costUsd: 0.008, elapsedMs: 5, usage: null, attempts: 1, found: null, searchCostUsd: null };
  const answering = (extra) => async ({ build }) => { build(null); return { ...OK, output: NONE, searched: true, ...extra }; };
  const moveNight = (paidStep) => check(caseOf({ canSearch: true }), { wakes: [moveWake(NIGHT)], paidStep });

  it('the result is a gap by name, the move has one failed reading, and the span the move is read from stays open', async () => {
    const out = await moveNight(answering({ searchFailed: true, costUnknown: true }));
    expect([out.result, out.paidSteps]).toEqual(['data_gap', 1]);
    expect(out.record.gaps).toContainEqual(expect.objectContaining({ code: 'reading_not_finished', why: 'search_failed' }));
    expect(MOVED_LINES).not.toContain(out.line.code);
    expect(Object.values(out.carry.unread)).toEqual([{ failed: 1, why: 'search_failed' }]);
    // exactly what a turn that failed leaves: the move still waits
    const failed = await moveNight(cannedPaidStepOf({ canned: { two: { fail: 'timeout' } } }).paidStep);
    expect(out.carry.movesSince).toBe(failed.carry.movesSince);
    expect(out.carry.movesSince).not.toBe(NIGHT);
  });

  it('planted: the same turn after a search that answered is a finished reading: quiet, "no public cause", and the span closes on the night', async () => {
    const out = await moveNight(answering({ costUnknown: false }));
    expect([out.result, out.reason, out.carry.unread, out.carry.movesSince]).toEqual(['quiet', 'moved_nothing_found', {}, NIGHT]);
  });
});

describe('which things step two reads beside a search, and what a failed search leaves (the second fresh reader\'s JG-1, JG-2 and JG-4)', () => {
  const OK = { ok: true, model: 'model-of-the-row', costUsd: 0.008, elapsedMs: 5, usage: null, attempts: 1, found: null };
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const PAGE = { items: [{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: NIGHT, highlights: ['(made up) Machinery makers fell with the wider market.'] }] };
  /**
   * A paid step as the job makes it (run.js paidStepOf). `flagged`: step one's answer. `search`: 'failed', 'page' (it
   * found one page) or 'nothing' (it answered with none). `two`: step two's answer, or a function of the item numbers.
   */
  const jobOf = ({ flagged, two = NONE, search = 'failed' }) => {
    const seen = { calls: [], user: null };
    const paidStep = async ({ step, search: asked, build, textInHand }) => {
      seen.calls.push({ step, search: asked, textInHand });
      if (step === 'one') { build(); return { ...OK, output: { flagged } }; }
      const failed = asked !== null && search === 'failed';
      // with nothing in hand that carries its own text, the job makes no call after a failed search
      if (failed && textInHand !== true) return { ok: false, reason: 'search_failed', called: false, searched: true, searchFailed: true, costUnknown: true, costUsd: null };
      const request = build(failed ? null : search === 'page' ? PAGE : { items: [] }, { searchFailed: failed });
      seen.user = request.user;
      const nOf = (id) => Number(new RegExp(`(\\d+)\\. \\[headline\\] [^\\n]*orders ${id} \\(`).exec(request.user)[1]);
      return { ...OK, output: typeof two === 'function' ? two(nOf) : two, searched: asked !== null, searchCostUsd: null, costUnknown: failed, ...(failed ? { searchFailed: true } : {}) };
    };
    return { paidStep, seen };
  };
  // the newest first, as the check lists them: a later minute is listed earlier
  const article = (id, minute) => headline(id, `2027-02-11T14:${minute}:00.000Z`);
  const bare = (id, minute) => headline(id, `2027-02-11T14:${minute}:00.000Z`, { body: '' });
  const night = (items) => quietNightOf(NIGHT, { items, canSearch: true });
  const twoOf = (out) => out.record.paid.find((p) => p.step === 'two');
  const handedOf = (out) => twoOf(out).handed.map((h) => (h.kind === 'found' ? 'found' : h.id));
  const gapsOf = (out) => out.record.gaps.filter((g) => g.code === 'reading_not_finished').map((g) => g.why);
  const seenOf = (out) => [...out.carry.seen.news].sort();

  describe('JG-1: two headlines with a title only stand ahead of one with its article', () => {
    const items = () => [article('a', 10), bare('b1', 20), bare('b2', 30)];

    it('the search does not answer: its place is free, so the step reads three of the check\'s own, the article among them', async () => {
      const job = jobOf({ flagged: [1, 2, 3] });
      const out = await check(night(items()), { paidStep: job.paidStep });
      expect(job.seen.calls[1]).toEqual({ step: 'two', search: { symbol: 'DE', question: bare('b2', 30).title }, textInHand: true });
      expect(handedOf(out)).toEqual(['b2', 'b1', 'a']);
      expect(job.seen.user).toContain(QUOTE);
      expect([out.result, gapsOf(out)]).toEqual(['data_gap', ['search_failed']]);
      // the article and the other title are read; the one the search was for is not, and has one failed reading
      expect(seenOf(out)).toEqual(['a', 'b1']);
      expect(out.carry.unread).toEqual({ b2: { failed: 1, why: 'search_failed' } });
      expect(twoOf(out)).toMatchObject({ searched: true, searchFailed: true, searchFor: 'b2', found: [] });
    });

    it('planted: the search answers: the step reads two of its own beside the page found, and the article waits for the next check', async () => {
      const job = jobOf({ flagged: [1, 2, 3], search: 'page' });
      const out = await check(night(items()), { paidStep: job.paidStep });
      expect(handedOf(out)).toEqual(['b2', 'b1', 'found']);
      expect(job.seen.user).not.toContain(QUOTE);
      expect([out.result, gapsOf(out), seenOf(out), out.carry.unread, out.carry.newsWaiting]).toEqual(['quiet', [], ['b1', 'b2'], {}, 1]);
    });

    it('planted: three titles and no article: nothing in hand has its own text, so no call is made, and the two that were to be read each have one failed reading', async () => {
      const job = jobOf({ flagged: [1, 2, 3] });
      const out = await check(night([bare('a', 10), bare('b1', 20), bare('b2', 30)]), { paidStep: job.paidStep });
      expect(job.seen.calls[1].textInHand).toBe(false);
      expect(job.seen.user).toBe(null);
      expect([out.result, out.carry.unread]).toEqual(['data_gap', { b2: { failed: 1, why: 'search_failed' }, b1: { failed: 1, why: 'search_failed' } }]);
    });
  });

  describe('JG-2: the thing the search is for is always one of the things the step reads', () => {
    // newest first: two with their articles, then the one with a title only that the search is for
    const items = () => [bare('b', 10), article('d', 20), article('a', 30)];

    it('the search answers: the search\'s own headline takes the second place, the page found the third; the other article waits', async () => {
      const job = jobOf({ flagged: [1, 2, 3], search: 'page' });
      const out = await check(night(items()), { paidStep: job.paidStep });
      expect(job.seen.calls[1].search).toEqual({ symbol: 'DE', question: bare('b', 10).title });
      expect(handedOf(out)).toEqual(['a', 'b', 'found']);
      // the headline whose search was paid for is read by the step that paid for it: it is not searched again
      expect([out.result, seenOf(out), out.carry.unread, out.carry.newsWaiting]).toEqual(['quiet', ['a', 'b'], {}, 1]);
    });

    it('the search does not answer: all three are read from; the two articles are done, and the search\'s own headline has its one failed reading', async () => {
      const job = jobOf({ flagged: [1, 2, 3] });
      const out = await check(night(items()), { paidStep: job.paidStep });
      expect(handedOf(out)).toEqual(['a', 'd', 'b']);
      expect([out.result, gapsOf(out), seenOf(out)]).toEqual(['data_gap', ['search_failed'], ['a', 'd']]);
      expect(out.carry.unread).toEqual({ b: { failed: 1, why: 'search_failed' } });
    });

    it('four flagged, the search\'s own headline last: it still takes a place, with or without the search\'s answer', async () => {
      const four = () => [bare('b', 10), article('e', 15), article('d', 20), article('a', 30)];
      const found = await check(night(four()), { paidStep: jobOf({ flagged: [1, 2, 3, 4], search: 'page' }).paidStep });
      expect(handedOf(found)).toEqual(['a', 'b', 'found']);
      const failed = await check(night(four()), { paidStep: jobOf({ flagged: [1, 2, 3, 4] }).paidStep });
      expect(handedOf(failed)).toEqual(['a', 'd', 'b']);
      expect(failed.carry.unread).toEqual({ b: { failed: 1, why: 'search_failed' } });
      // the one that was not handed waits, with nothing counted against it
      expect([seenOf(failed), failed.carry.newsWaiting]).toEqual([['a', 'd'], 2]);
    });

    it('planted: with no search to make, the step reads the first three as they are listed', async () => {
      const job = jobOf({ flagged: [1, 2, 3] });
      const out = await check(quietNightOf(NIGHT, { items: items() }), { paidStep: job.paidStep });
      expect(job.seen.calls[1].search).toBe(null);
      expect(handedOf(out)).toEqual(['a', 'd', 'b']);
    });
  });

  describe('JG-4: a read-through beside a failed search (session 1\'s ruling 4a: the item is shown, the health stays, nothing joins "what we know")', () => {
    const items = () => [article('a', 10), bare('b', 30)];
    const strainedPlan = { health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } };

    it('the read-through rests on the article in hand: the result is the gap, the article is shown under it and is not read again, and a strained plan stays strained', async () => {
      const job = jobOf({ flagged: [1, 2], two: (nOf) => ({ verdict: 'read_through', item: nOf('a'), quote: QUOTE, line: LINE }) });
      const out = await check(quietNightOf(NIGHT, { items: items(), canSearch: true, plan: strainedPlan }), { paidStep: job.paidStep });
      expect([out.result, gapsOf(out)]).toEqual(['data_gap', ['search_failed']]);
      expect(out.items.map((i) => i.id)).toEqual(['a']);
      expect(out.known.add).toBe(null);
      expect([out.health.before.state, out.health.after.state]).toEqual(['strained', 'strained']);
      expect(out.line.by).toBe('code');
      expect([seenOf(out), out.carry.unread]).toEqual([['a'], { b: { failed: 1, why: 'search_failed' } }]);
    });

    it('the read-through rests on the very headline the search was for: everything is read, and the gap is still said, because the search failed', async () => {
      const job = jobOf({ flagged: [1, 2], two: (nOf) => ({ verdict: 'read_through', item: nOf('b'), quote: 'dealers report cancelled spring tractor orders', line: LINE }) });
      const out = await check(night(items()), { paidStep: job.paidStep });
      expect([out.result, gapsOf(out)]).toEqual(['data_gap', ['search_failed']]);
      expect(out.items.map((i) => i.id)).toEqual(['b']);
      expect(out.known.add).toBe(null);
      expect([seenOf(out), out.carry.unread]).toEqual([['a', 'b'], {}]);
    });

    it('planted: the same read-through after a search that answered joins "what we know", and a strained plan is holding again', async () => {
      const job = jobOf({ flagged: [1, 2], search: 'nothing', two: (nOf) => ({ verdict: 'read_through', item: nOf('a'), quote: QUOTE, line: LINE }) });
      const out = await check(quietNightOf(NIGHT, { items: items(), canSearch: true, plan: strainedPlan }), { paidStep: job.paidStep });
      expect([out.result, gapsOf(out)]).toEqual(['read_through', []]);
      expect(out.known.add).not.toBe(null);
      expect([out.health.before.state, out.health.after.state]).toEqual(['strained', 'holding']);
    });
  });
});

describe('a first check on the plan\'s own start day whose news read failed: the next cut read says headlines were owed (JG-6)', () => {
  const FRIDAY = '2027-02-12';
  const firstOnStartDay = (o = {}) => caseOf({ lastCheck: null, wokenBy: ['check_date'], prices: { sessions: [S(NIGHT, 509.1)] }, plan: { followedOn: NIGHT }, ...o });
  const withCut = (c, { last, cut = true }) => { const base = inputsOfCase(c); return runCheck({ ...base, last, readings: { ...base.readings, news: { ...base.readings.news, cut } }, paidStep: never() }); };
  const owedOf = (out) => out.record.decisions.filter((d) => d.step === 'news_owed').map((d) => [d.code, d.facts]);

  it('the failed read leaves no count (null, not 0), and its start is the night itself; the next read, cut, is said to be cut while owed', async () => {
    const one = await check(firstOnStartDay({ newsFailed: true }));
    expect([one.carry.readFrom.news, one.carry.night, one.carry.newsWaiting]).toEqual([NIGHT, NIGHT, null]);
    const out = await withCut(quietNightOf(FRIDAY, { plan: { followedOn: NIGHT }, items: [] }), { last: one.carry });
    expect(owedOf(out)).toEqual([['cut_while_owed', { owedFrom: NIGHT, waiting: 0, lastReadFailed: true, returned: 0 }]]);
  });

  it('planted: the same first check with its news read, then a cut list: nothing was owed', async () => {
    const one = await check(firstOnStartDay());
    expect(one.carry.newsWaiting).toBe(0);
    expect(owedOf(await withCut(quietNightOf(FRIDAY, { plan: { followedOn: NIGHT }, items: [] }), { last: one.carry }))).toEqual([]);
  });
});

describe('a flagged move that had no place in the second step is not called answered, and the next check finds it again (the third fresh reader\'s JH-1)', () => {
  const EARLIER = '2027-02-10';
  const FRIDAY = '2027-02-12';
  const NONE = { verdict: 'none', item: null, quote: null, line: null };
  const PAGE = { items: [{ url: 'https://markets.example.com/wrap', title: 'Stocks slip at midday', host: 'markets.example.com', publishedDate: NIGHT, highlights: ['(made up) Machinery makers fell with the wider market.'] }] };
  const NO_CAUSE = ' We found no public cause.';
  // both days are unusual in the stored prices too, so a later check with no wake still finds them
  const sessions = () => [S(EARLIER, 498.3, -0.0212, { unusual: true, fundMove: 0.0017, marketMove: 0.0009 }), OWN_SESSION(NIGHT, { unusual: true })];
  const handedOf = (out) => out.record.paid.find((p) => p.step === 'two').handed.map((h) => (h.kind === 'found' ? 'found' : h.id));
  const twoFacts = (out) => out.record.decisions.find((d) => d.step === 'paid_two').facts;
  const daysOf = (out) => out.record.decisions.find((d) => d.step === 'moves').facts.days;
  const stepOf = (canned) => cannedPaidStepOf({ canned: { two: NONE, found: PAGE, ...canned } });

  describe('two move nights and a headline with a title only: the one search is for the headline, which takes the second place', () => {
    const B = headline('b', '2027-02-11T15:30:00.000Z', { body: '' });
    const twoMoves = () => caseOf({ lastCheck: lastOn('2027-02-09'), canSearch: true, items: [B], prices: { sessions: sessions() } });
    const wakes = () => [moveWake(EARLIER, { stock: 0.0584, fund: 0.0041, market: 0.0029 }), moveWake(NIGHT)];
    const tonight = () => check(twoMoves(), { wakes: wakes(), paidStep: stepOf({ one: { flagged: [1, 2, 3] } }).paidStep });

    it('the earlier night\'s move is not in the request: it is named as not read, the span it is read from stays open, and the move that was read is kept as seen', async () => {
      const out = await tonight();
      expect(handedOf(out)).toEqual(['move:2027-02-11', 'b', 'found']);
      expect(twoFacts(out).movesNotRead).toEqual(['move:2027-02-10']);
      // the line is about the night's own move, which the reading did look into
      expect([out.result, out.reason, out.line.text]).toEqual(['quiet', 'moved_nothing_found', `${WAKE_LINE}${NO_CAUSE}`]);
      expect(out.carry.movesSince).toBe('2027-02-09');
      expect(out.carry.seen.moves).toEqual(['move:2027-02-11']);
      // nothing failed: no gap, and no failed reading against anything
      expect([out.record.gaps.filter((g) => g.code === 'reading_not_finished'), out.carry.unread]).toEqual([[], {}]);
    });

    it('the next check is handed the move that waited, and not the one already read; once it is read the span closes', async () => {
      const one = await tonight();
      const next = stepOf({});
      const friday = caseOf({ night: FRIDAY, wokenBy: ['check_date'], canSearch: true, items: [B], prices: { sessions: [...sessions(), S(FRIDAY, 509.1)] } });
      const two = await check(friday, { last: one.carry, paidStep: next.paidStep });
      expect(daysOf(two)).toEqual([EARLIER]);
      expect(handedOf(two)).toEqual(['move:2027-02-10', 'found']);
      expect([two.result, two.reason, two.carry.movesSince]).toEqual(['quiet', 'moved_nothing_found', FRIDAY]);
      expect(twoFacts(two).movesNotRead).toBe(undefined);
    });

    it('planted: with the headline carrying its article no search is asked: all three are read, and the span closes on the night', async () => {
      const c = caseOf({ lastCheck: lastOn('2027-02-09'), canSearch: true, items: [headline('b', '2027-02-11T15:30:00.000Z')], prices: { sessions: sessions() } });
      const out = await check(c, { wakes: wakes(), paidStep: stepOf({ one: { flagged: [1, 2, 3] } }).paidStep });
      expect(handedOf(out)).toEqual(['move:2027-02-11', 'move:2027-02-10', 'b']);
      expect([twoFacts(out).movesNotRead, out.carry.movesSince, out.reason]).toEqual([undefined, NIGHT, 'moved_nothing_found']);
    });
  });

  describe('two reports stand ahead of the night\'s move, and a headline is flagged too (so the one search is for the first report): the move the line is about was not read', () => {
    const report = (symbol) => ({ symbol, date: NIGHT, timing: 'BeforeMarket', period: '2026-12-31', epsActual: 4.77, epsEstimate: 4.2 });
    const peers = [{ symbol: 'CAT', why: 'sells to the same farms and builders' }];
    const withReports = (reports) => caseOf({ canSearch: true, plan: { peers }, reports, items: [headline('a', '2027-02-11T14:30:00.000Z')], prices: { sessions: [OWN_SESSION(NIGHT, { unusual: true })] } });

    it('the move is stated alone, never with "We found no public cause.", and it waits for the next check', async () => {
      // the stock's own report and its peer's, both out before the night's open
      const out = await check(withReports([report('DE'), report('CAT')]), { wakes: [moveWake(NIGHT)], paidStep: stepOf({ one: { flagged: [1, 2, 3, 4] } }).paidStep });
      expect(out.record.paid[1].searchFor).toBe('DE|2026-12-31|2027-02-11');
      expect(handedOf(out)).toEqual(['DE|2026-12-31|2027-02-11', 'CAT|2026-12-31|2027-02-11', 'found']);
      expect(twoFacts(out).movesNotRead).toEqual(['move:2027-02-11']);
      expect([out.result, out.reason, out.line]).toEqual(['quiet', 'moved_no_reading', { text: WAKE_LINE, by: 'code', code: 'quiet_moved_no_reading' }]);
      expect(out.line.text).not.toContain('public cause');
      expect(out.carry.movesSince).not.toBe(NIGHT);
      expect(out.carry.seen.moves).toEqual([]);
    });

    it('the same crowd ahead of the same move at the next check: the move is not stated a second time in the same words (the fourth fresh reader\'s JK-1)', async () => {
      const first = await check(withReports([report('DE'), report('CAT')]), { wakes: [moveWake(NIGHT)], paidStep: stepOf({ one: { flagged: [1, 2, 3, 4] } }).paidStep });
      expect([first.line.code, first.carry.moveSaid]).toEqual(['quiet_moved_no_reading', NIGHT]);
      // Friday: two newer reports, the headline that waited, and the move that waited, read from the stored prices
      const later = (symbol) => ({ symbol, date: FRIDAY, timing: 'BeforeMarket', period: '2027-01-31', epsActual: 5.1, epsEstimate: 4.9 });
      const friday = caseOf({
        night: FRIDAY, wokenBy: ['check_date'], canSearch: true, plan: { peers }, reports: [later('DE'), later('CAT')],
        items: [headline('a', '2027-02-11T14:30:00.000Z')], prices: { sessions: [OWN_SESSION(NIGHT, { unusual: true }), S(FRIDAY, 509.1)] },
      });
      const two = await check(friday, { last: first.carry, paidStep: stepOf({ one: { flagged: [1, 2, 3, 4] } }).paidStep });
      expect(daysOf(two)).toEqual([NIGHT]);
      expect(twoFacts(two).movesNotRead).toEqual(['move:2027-02-11']);
      // a paid check that again had no place for the move says nothing of it: it was stated once, and still waits
      expect([two.result, two.paidSteps, two.reason]).toEqual(['quiet', 2, 'nothing_flagged']);
      expect(MOVED_LINES).not.toContain(two.line?.code);
      expect(two.carry.moveSaid).toBe(NIGHT);
      expect(two.carry.movesSince).toBe(first.carry.movesSince);
    });

    it('planted: with one report the move has its place: it is read, and the line says no public cause was found', async () => {
      const out = await check(withReports([report('CAT')]), { wakes: [moveWake(NIGHT)], paidStep: stepOf({ one: { flagged: [1, 2, 3] } }).paidStep });
      expect(handedOf(out)).toEqual(['CAT|2026-12-31|2027-02-11', 'move:2027-02-11', 'found']);
      expect([twoFacts(out).movesNotRead, out.reason, out.line.text, out.carry.movesSince]).toEqual([undefined, 'moved_nothing_found', `${WAKE_LINE}${NO_CAUSE}`, NIGHT]);
    });
  });
});
