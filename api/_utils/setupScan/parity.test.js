// api/_utils/setupScan/parity.test.js
//
// Beta task 5.2, session 1 — THE SAME ANSWER ON THE 228 (Phase 0, question 2; ruling R-1: the proof is on `entry`). One
// set of bars goes down both paths:
//   (a) as the vendor's own daily rows through the 228's REAL acquisition, the code the evidence sweep runs (the read
//       route's test fixture recordFor drives it, with the fetch replaced by these rows);
//   (b) as kept nightly bars with their stored splits through the scan (rows.js evidenceFor).
// The two records must be equal whole: every fact, check, window, low, date, refusal, reason and verdict. FOUR FIELDS may
// differ, each named, and nothing else: `source` (also stamped on each fact), `sourceMeta`, `evidenceClass` and
// `requestedAsOf`.
//
// THE NAMED EXCEPTION (R-1): on the row, not on `entry`, three game stocks answer differently on purpose, because they
// are on the "not trusted" list. Counted below.

import { describe, it, expect } from 'vitest';
import { recordFor } from '../setupRead/__fixtures__/readRecords.js';
import { ALL_TICKERS } from '../rankingConfig.js';
import { CORPORATE_ACTIONS_NOT_TRUSTED } from '../corporateActionsNotTrusted.js';
import { ANCHOR_DATE, SCENARIOS } from '../setupEvaluator/__fixtures__/syntheticBars.js';
import { evidenceFor, lookbackFrom } from './rows.js';
import { gateOf } from './gate.js';
import { historyFrom, indicatedFor, keptBars, nightsTo, pullbackBars, breakoutBars } from './__fixtures__/scanBars.js';

const NAMED_DIFFERENCES = ['source', 'sourceMeta', 'evidenceClass', 'requestedAsOf'];

/** The record without the four named fields (`source` is also inside each used fact). */
function withoutNamed(entry) {
  const out = structuredClone(entry);
  for (const f of NAMED_DIFFERENCES) delete out[f];
  for (const f of Object.values(out.factsUsed)) delete f.source;
  return out;
}

const FETCHED = { eve: 'T23:10:00.000Z', morning: 'T10:20:00.000Z' };
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

/**
 * Both paths over one set of raw bars (newest first) and exact splits. The vendor's adjusted close is raw ÷ the later splits'
 * ratios, and × `dividend(bar, i)` for a cash dividend, which only the vendor's holds.
 */
async function both({ symbol = 'AAPL', bars, splits = [], session = bars[0].date, dividend = () => 1 }) {
  const vendor = bars.map((b, i) => {
    let factor = 1;
    for (const s of [...splits].sort((x, y) => (x.date < y.date ? 1 : -1))) if (b.date < s.date) factor *= s.ratio;
    return { date: b.date, open: b.open, high: b.high, low: b.low, close: b.close, adjusted_close: (b.close / factor) * dividend(b, i), volume: b.volume };
  });
  const { record } = await recordFor({ session, symbol, fetchedAt: `${session}${FETCHED.eve}`, rows: vendor });
  const kept = bars.map((b) => ({ ...b, adjustedClose: b.close, fetchedAt: `${nextDay(session)}${FETCHED.morning}`, source: 'eodhd/eod-bulk-last-day/US' }));
  const history = historyFrom(symbol, kept, splits);
  const scan = evidenceFor({ symbol, session, history, nights: nightsTo(session) });
  return { game: record.entry, scan: scan.entry, row: gateOf({ symbol, history, ...scan }), record };
}

const verdictOf = (e) => `${e.verdict}(${e.reason ?? e.pattern})`;
const S = '2026-06-24';
const at = (i) => keptBars(S)[i].date;
const split = (i, ratio) => [{ date: at(i), ratio, split: `${ratio}/1` }];

/** Hand-built cases: name, what goes in, and the verdict both paths must give. */
const CASES = [
  ['a pullback', { bars: pullbackBars(S) }, 'valid(pullback_resume)'],
  ['a breakout', { bars: breakoutBars(S) }, 'valid(breakout)'],
  ['a breakout and a pullback on one night', { bars: breakoutBars(S, { patch: (b) => { b[2].low = 97.51; } }) }, 'valid(breakout)'],
  ['no split, no setup', { bars: keptBars(S) }, 'invalid(no_setup)'],
  ['a downtrend', { bars: keptBars(S, { closeAt: (i) => 70.13 + 0.31 * i }) }, 'invalid(regime)'],
  ['a 2-for-1 split inside the window', { bars: pullbackBars(S), splits: split(10, 2) }, 'unknown(basis_discontinuity)'],
  ['a 2-for-1 split on tonight\'s session', { bars: pullbackBars(S), splits: split(0, 2) }, 'unknown(basis_discontinuity)'],
  ['a 2-for-1 split on the window\'s second-oldest session, its last night', { bars: pullbackBars(S), splits: split(53, 2) }, 'unknown(basis_discontinuity)'],
  ['a 2-for-1 split on the window\'s oldest session: out of the window', { bars: pullbackBars(S), splits: split(54, 2) }, 'valid(pullback_resume)'],
  ['a 1-for-10 reverse split inside the window', { bars: pullbackBars(S), splits: split(20, 0.1) }, 'unknown(basis_discontinuity)'],
  ['a 3-for-100 stock dividend: under the adapter\'s 10% line', { bars: pullbackBars(S), splits: split(10, 1.03) }, 'valid(pullback_resume)'],
  ['two splits, both under the line', { bars: pullbackBars(S), splits: [...split(10, 1.03), ...split(30, 1.067)] }, 'valid(pullback_resume)'],
  ['a missing session inside the window', { bars: pullbackBars(S).filter((b) => b.date !== at(20)) }, 'unknown(missing_bar)'],
  ['a missing session older than the window', { bars: pullbackBars(S).filter((b) => b.date !== at(60)) }, 'valid(pullback_resume)'],
  ['no bar tonight', { bars: pullbackBars(S).slice(1), session: S }, 'unknown(missing_bar)'],
  ['54 bars', { bars: pullbackBars(S, { n: 54 }) }, 'unknown(insufficient_history)'],
  ['55 bars', { bars: pullbackBars(S, { n: 55 }) }, 'valid(pullback_resume)'],
  // the two bars the store would not keep (rows.test.js): handed the same rows, both paths still say the same
  ['a close of zero inside the window', { bars: pullbackBars(S, { patch: (b) => { b[8].close = 0; } }) }, 'unknown(missing_fact)'],
  ['a low of zero on tonight\'s bar', { bars: pullbackBars(S, { patch: (b) => { b[0].low = 0; } }) }, 'unknown(missing_fact)'],
  ['no volume tonight, a pullback', { bars: pullbackBars(S, { patch: (b) => { b[0].volume = null; } }) }, 'valid(pullback_resume)'],
  ['no volume tonight, a breakout\'s close', { bars: breakoutBars(S, { patch: (b) => { b[0].volume = 0; } }) }, 'unknown(missing_fact)'],
  ['a pullback too far above its average', { bars: pullbackBars(S, { range: 0.4 }) }, 'invalid(extended)'],
];

describe('one set of bars, both paths: the evaluator\'s record is the same', () => {
  it.each(CASES)('%s', async (_name, input, verdict) => {
    const { game, scan } = await both(input);
    expect(verdictOf(scan)).toBe(verdict);
    expect(withoutNamed(scan)).toEqual(withoutNamed(game));
  });
  // The evaluator's own scenario catalogue (its golden cases), as far as a kept bar can hold them: a kept bar's four
  // prices are always numbers (5.1 checks them when it keeps the bar), so the two null-price scenarios cannot reach it.
  const entries = Object.entries(SCENARIOS).filter(([, s]) => s.kind === 'entry');
  const holdable = entries.filter(([, s]) => s.build().bars.every((b) => [b.open, b.high, b.low, b.close].every(Number.isFinite)));
  it.each(holdable)('the evaluator\'s scenario %s', async (_name, scenario) => {
    const { game, scan } = await both({ bars: scenario.build().bars.map((b) => ({ ...b })), session: ANCHOR_DATE });
    expect(withoutNamed(scan)).toEqual(withoutNamed(game));
  });
  it('how many: every case above and the evaluator\'s own, with none silently dropped', () => {
    expect(CASES).toHaveLength(22);
    expect(entries.length - holdable.length).toBe(3); // null_high_bar5, null_high_bar20, c1_pullback_null_atr
    expect(holdable.length).toBe(39);
  });
});

describe('the four named differences, and that they are the only ones', () => {
  it('what differs on one night, field by field', async () => {
    const { game, scan } = await both({ bars: pullbackBars(S) });
    const differing = Object.keys(game).filter((k) => JSON.stringify(game[k]) !== JSON.stringify(scan[k]));
    expect(differing.sort()).toEqual(['factsUsed', 'source', 'sourceMeta']); // factsUsed: its `source` stamps only (withoutNamed)
    expect([game.source, scan.source]).toEqual(['eodhd_eod', 'eodhd/eod-bulk-last-day/US']);
    expect(scan.sourceMeta).toEqual({ fetchedAt: '2026-06-25T10:20:00.000Z', from: lookbackFrom(S), to: S, adjustedCloseFrom: 'stored_splits' });
  });
  it('the same lookback as the 228\'s own request: 130 calendar days, read off its record', async () => {
    const { record } = await both({ bars: pullbackBars(S) });
    expect(record.sourceMeta).toMatchObject({ from: lookbackFrom(S), to: S });
  });
  it('the bars\' class differs only where the fetch times do: a night fetched long after is a reconstruction', async () => {
    const { game, scan } = await both({ bars: pullbackBars(S) });
    expect([game.evidenceClass.bars, scan.evidenceClass.bars]).toEqual(['contemporaneous', 'contemporaneous']);
    const late = evidenceFor({ symbol: 'AAPL', session: S, history: historyFrom('AAPL', pullbackBars(S)), nights: nightsTo(S) });
    expect(late.entry.evidenceClass.bars).toBe('later_reconstruction');
  });
  it('the proof can fail: one cent on one low, or a split one session apart, is seen', async () => {
    const { game } = await both({ bars: pullbackBars(S) });
    const { scan } = await both({ bars: pullbackBars(S, { patch: (b) => { b[2].low = 97.52; } }) });
    expect(withoutNamed(scan)).not.toEqual(withoutNamed(game));
    const a = await both({ bars: pullbackBars(S), splits: split(10, 2) });
    const b = await both({ bars: pullbackBars(S), splits: split(11, 2) });
    expect(withoutNamed(a.game)).not.toEqual(withoutNamed(b.scan));
  });
});

describe('where the paths part in production, outside the proof above: Phase 0\'s D1 to D6, those a fixture can show', () => {
  it('D3, a special dividend above 10%: the vendor\'s adjusted close carries it and the 228 refuses; the kept prices hold splits only, so the scan judges, and nothing on the row says so (counted against the 228\'s records in session 2)', async () => {
    const { game, scan, row } = await both({ bars: pullbackBars(S), dividend: (_b, i) => (i >= 10 ? 0.85 : 1) });
    expect(verdictOf(game)).toBe('unknown(basis_discontinuity)');
    expect(verdictOf(scan)).toBe('valid(pullback_resume)');
    expect(row).toMatchObject({ answer: 'setup', why: null });
  });
  it('an ordinary dividend parts nothing, unless both already refuse: then only the ratios they quote differ', async () => {
    const small = (_b, i) => (i >= 6 ? 0.995 : 1);
    const plain = await both({ bars: pullbackBars(S), dividend: small });
    expect(withoutNamed(plain.scan)).toEqual(withoutNamed(plain.game));
    const split2 = await both({ bars: pullbackBars(S), splits: split(10, 2), dividend: small });
    expect([split2.game.reason, split2.scan.reason]).toEqual(['basis_discontinuity', 'basis_discontinuity']);
    expect(split2.scan.refusal.detail).not.toEqual(split2.game.refusal.detail);
  });
  it('D2, a day the store kept no bar for because one price was no price: a gap on the scan, a missing fact or even a verdict on the 228', async () => {
    const gone = (patch) => ({ vendor: pullbackBars(S, { patch }), kept: pullbackBars(S).filter((b) => b.date !== at(8)) });
    const zeroClose = gone((b) => { b[8].close = 0; });
    const zeroOpen = gone((b) => { b[8].open = 0; });
    expect([verdictOf((await both({ bars: zeroClose.vendor })).game), verdictOf((await both({ bars: zeroOpen.vendor })).game)]).toEqual(['unknown(missing_fact)', 'valid(pullback_resume)']);
    expect((await both({ bars: zeroClose.kept })).row).toMatchObject({ answer: 'not_judged', why: 'missing_bar' });
  });
  it('D4 on the window\'s oldest session only: the same verdict and the same row; the record says the adjusted close is absent there', async () => {
    const { game } = await both({ bars: pullbackBars(S) });
    const history = historyFrom('AAPL', pullbackBars(S));
    const scan = evidenceFor({ symbol: 'AAPL', session: S, history, nights: nightsTo(S, { [at(54)]: null }) });
    expect([game.evidence.adjustment.metadata, scan.entry.evidence.adjustment.metadata]).toEqual(['present', 'absent']);
    expect(scan.entry.evidence.adjustment.missingDates).toEqual([at(54)]);
    const same = (e) => { const x = withoutNamed(e); delete x.evidence.adjustment; return x; };
    expect(same(scan.entry)).toEqual(same(game));
    expect(gateOf({ symbol: 'AAPL', history, ...scan }).answer).toBe('setup');
  });
  it('D4, a split flagged with no ratio: the vendor\'s adjusted close carries it and refuses; the kept prices cannot, and the row\'s own gate says so', async () => {
    const bars = pullbackBars(S);
    const { game } = await both({ bars, splits: split(10, 2) });
    expect(game.reason).toBe('basis_discontinuity');
    const history = historyFrom('AAPL', bars);
    const scan = evidenceFor({ symbol: 'AAPL', session: S, history, nights: nightsTo(S, { [at(10)]: indicatedFor('AAPL') }) });
    expect(scan.evidence.checks).toMatchObject({ splitCheck: 'not_available', splitCheckReason: 'adjusted_close_missing' });
    expect(verdictOf(scan.entry)).toBe('valid(pullback_resume)'); // the evaluator judged straight across it
    expect(gateOf({ symbol: 'AAPL', history, ...scan })).toMatchObject({ answer: 'not_judged', why: 'split_unverified' });
  });
  it('D5, the named exception, counted: the listed game stocks are CMCSA, HON and SPGI; their `entry` is the 228\'s, their row says "not trusted"', async () => {
    const listed = CORPORATE_ACTIONS_NOT_TRUSTED.filter((e) => ALL_TICKERS.includes(e.symbol));
    expect(listed.map((e) => e.symbol).sort()).toEqual(['CMCSA', 'HON', 'SPGI']);
    const SESSIONS = { CMCSA: '2026-03-23', HON: '2026-07-15', SPGI: '2026-07-15' };
    for (const e of listed) {
      const session = SESSIONS[e.symbol];
      const ratio = Number(e.ratio.split('/')[0]) / Number(e.ratio.split('/')[1]);
      const { game, scan, row } = await both({ symbol: e.symbol, bars: pullbackBars(session, { n: 55 }), splits: [{ date: e.to, ratio, split: e.ratio }] });
      expect(withoutNamed(scan)).toEqual(withoutNamed(game));
      expect(verdictOf(game)).toBe('valid(pullback_resume)'); // the 228's path judges it today
      expect(row).toMatchObject({ answer: 'not_judged', why: 'not_trusted' });
    }
  });
});
