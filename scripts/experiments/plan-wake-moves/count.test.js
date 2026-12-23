// scripts/experiments/plan-wake-moves/count.test.js
//
// The price-move wake's count (count.mjs; Phase 0 of 23 Dec 2026, committed with the build): a small made-up market whose
// every number is worked out by hand below. The count is the wake's own decision (api/_utils/planWakes/moves.js) added up:
// these rows hold that it adds up right, that it reads the "not trusted" list through that decision and not itself, and
// that it works out no return after any move. The real count is hand-run on the saved 2026 file; its results stay outside
// the repository. Nothing here reads that file or any store.

import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { answerOf, countMoves, keptWithGap, main, movePatternsOf, parseArgs, percentileOf, resultFilesOf, runsOf, spreadOf, DEFAULT_OUT, DEFAULT_SNAPSHOT, FILES, GAP_SESSIONS, PER, REPLAY_WINDOW_NIGHTS, TOGETHER_SHARES } from './count.mjs';
import { moveAnswerOf, MOVE_NOT_KNOWN_CODES } from '../../../api/_utils/planWakes/moves.js';
import { stockDoc, quietDoc, downDoc, marketDoc, missingDoc, notKnownCases, RESTATED, NOT_TRUSTED_STOCK } from '../../../api/_utils/planWakes/__fixtures__/moveFacts.js';
import { MOVE_PATTERN_NIGHTS } from '../../../api/_utils/planWakes/__fixtures__/movePatterns.js';
import { importSpecifiersOf } from '../../../api/_utils/filmRoom/__fixtures__/jsSource.js';

const SESSIONS = ['2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'];
/** The made-up market's window is 3 sessions, so its span starts on the third night (index 2): five nights are counted. */
const REQUIRED = 3;
const asResult = (doc) => {
  const u = doc.facts.unusualMove;
  if (u.window) u.window = { ...u.window, required: REQUIRED };
  return { symbol: doc.symbol, facts: doc.facts };
};

/**
 * Night by night (index 0..6; the span is 2..6):
 *   AAPL  a hard night up on 0, 2 and 3 and down on 5; quiet on 1, 4 and 6
 *   BBB   no bar on 2; a hard night on 4 whose window crosses a stored split (withheld); quiet otherwise
 *   ENHA  on the "not trusted" list every night; on 6 the stored fact says the move was beyond the line (withheld)
 *   XLK   (AAPL's sector fund) unusual on 3 alone; SPY unusual on 5 alone
 */
function nightOf(i, night) {
  const aapl = [0, 2, 3].includes(i) ? stockDoc({ night, symbol: 'AAPL' }) : i === 5 ? downDoc({ night, symbol: 'AAPL' }) : quietDoc({ night, symbol: 'AAPL' });
  const bbb = i === 2 ? missingDoc('no_bar_tonight', { night, symbol: 'BBB' }) : i === 4 ? stockDoc({ night, symbol: 'BBB', restated: [...RESTATED] }) : quietDoc({ night, symbol: 'BBB' });
  const enha = i === 6 ? stockDoc({ night, symbol: NOT_TRUSTED_STOCK }) : quietDoc({ night, symbol: NOT_TRUSTED_STOCK });
  const xlk = i === 3 ? stockDoc({ night, symbol: 'XLK' }) : quietDoc({ night, symbol: 'XLK' });
  const spy = i === 5 ? { ...stockDoc({ night, symbol: 'SPY' }) } : marketDoc({ night });
  return [aapl, bbb, enha, xlk, spy].map(asResult);
}
const world = (extra = {}) => ({ sessions: SESSIONS, stocks: ['AAPL', 'BBB', NOT_TRUSTED_STOCK], funds: ['XLK', 'SPY'], gameStocks: ['AAPL'], nightFacts: async (i, night) => nightOf(i, night), ...extra });

describe('one stock\'s answer on one night is the wake\'s own decision', () => {
  const night = '2026-12-18';
  it('a hard night up, a hard night down and a quiet one', () => {
    expect(answerOf('MVA', night, stockDoc({ night }).facts)).toEqual({ known: true, why: null, beyond: true, up: true });
    expect(answerOf('MVA', night, downDoc({ night }).facts)).toEqual({ known: true, why: null, beyond: true, up: false });
    expect(answerOf('MVA', night, quietDoc({ night }).facts)).toEqual({ known: true, why: null, beyond: false, up: true });
  });
  it('every "not known" reason a stored document can give is passed on by its own code, with what the fact itself said', () => {
    const cases = notKnownCases(night);
    // the two that are no stored fact at all (a document not there, a version not known) cannot arise from computed facts
    const fromFacts = Object.entries(cases).filter(([code]) => !['facts_not_stored', 'fact_version_unknown', 'fact_unreadable'].includes(code));
    expect(fromFacts.map(([code]) => code).sort()).toEqual(['gap_in_window', 'no_bar_tonight', 'not_trusted', 'split_in_window', 'split_restated', 'splits_unknown', 'too_few_sessions']);
    for (const [code, c] of fromFacts) {
      const a = answerOf(c.symbol, night, c.doc.facts);
      expect([code, a.known, a.why, a.beyond]).toEqual([code, false, code, c.beyond]);
      expect(MOVE_NOT_KNOWN_CODES).toContain(a.why);
      // it is the wake's decision, not a second one: the same answer the nightly job would reach
      const own = moveAnswerOf({ night, symbol: c.symbol, doc: c.doc });
      expect([a.known, a.why, a.beyond]).toEqual([own.known, own.reason, own.beyond]);
    }
  });
  it('a window on the "not trusted" list is withheld through the wake\'s decision: this file does not read the list', () => {
    const facts = stockDoc({ night, symbol: NOT_TRUSTED_STOCK }).facts;
    expect(answerOf(NOT_TRUSTED_STOCK, night, facts)).toEqual({ known: false, why: 'not_trusted', beyond: true, up: true });
    expect(answerOf('MVA', night, stockDoc({ night }).facts).known).toBe(true);
    const specs = importSpecifiersOf(readFileSync(new URL('./count.mjs', import.meta.url), 'utf8'), 'count.mjs');
    expect(specs.sort()).toEqual(['../../../api/_utils/planWakes/moves.js', '../setup-scan-2026/offline.mjs', '../setup-scan-2026/source.mjs', 'node:fs', 'node:os', 'node:path', 'node:process', 'node:url']);
  });
});

describe('the helpers', () => {
  it('the nearest-rank percentile, and a list\'s spread', () => {
    expect(percentileOf([], 50)).toBeNull();
    expect([5, 50, 95, 100].map((p) => percentileOf([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], p))).toEqual([1, 5, 10, 10]);
    expect(percentileOf([7], 5)).toBe(7);
    expect(spreadOf([0, 12.6, 0])).toEqual({ stocks: 3, p5: 0, middle: 0, p95: 12.6, highest: 12.6, mean: 4.2, none: 2 });
    expect(spreadOf([])).toEqual({ stocks: 0, p5: null, middle: null, p95: null, highest: null, mean: null, none: 0 });
  });
  it('nights in a row, and the wakes a gap would leave', () => {
    expect(runsOf([])).toEqual([]);
    expect(runsOf([0, 1, 3, 7, 8, 9])).toEqual([2, 1, 3]);
    expect(keptWithGap([0, 1, 3, 5, 9, 10], 5)).toEqual([0, 5, 10]);
    expect(keptWithGap([4], 5)).toEqual([4]);
    expect([PER, GAP_SESSIONS, [...TOGETHER_SHARES]]).toEqual([21, 5, [0.05, 0.1, 0.2, 0.3]]);
  });
  it('the arguments: the two defaults, each override, and an unknown one refused without being repeated', () => {
    expect(parseArgs([])).toEqual({ ok: true, snapshot: DEFAULT_SNAPSHOT, out: DEFAULT_OUT });
    expect(parseArgs(['--snapshot=a.ndjson', '--out=b'])).toMatchObject({ ok: true });
    expect(parseArgs(['--snapshot=a.ndjson']).snapshot.endsWith('a.ndjson')).toBe(true);
    const refused = parseArgs(['--out=b', '--secret=planted-4471']);
    expect(refused).toEqual({ ok: false, error: 'unknown argument (argument 2; not shown)' });
    expect(DEFAULT_OUT.replaceAll('\\', '/')).toMatch(/pd-measurements\/plan-wake-moves$/);
    expect(FILES).toEqual({ summary: 'count.json', moves: 'moves.json', patterns: 'patterns.json' });
  });
  it('a refused argument stops the run before any file is read, and the argument is not printed', async () => {
    const said = [];
    expect(await main({ argv: ['--secret=planted-4471'], say: (l) => said.push(l) })).toBe(2);
    expect(said).toEqual(['unknown argument (argument 1; not shown)']);
  });
});

describe('the count, on a made-up market worked out by hand', () => {
  it('asks for each night once, in order, and for nothing else', async () => {
    const nightFacts = vi.fn(async (i, night) => nightOf(i, night));
    await countMoves(world({ nightFacts }));
    expect(nightFacts.mock.calls).toEqual(SESSIONS.map((s, i) => [i, s]));
  });
  it('every night of the file, and the span the report counts in', async () => {
    const { summary } = await countMoves(world());
    expect(summary.scope).toEqual({ sessions: 7, first: '2026-12-09', last: '2026-12-17', stocks: 3, funds: 2, gameStocks: 1, notTrusted: 'not-trusted/1' });
    expect(summary.window).toEqual({ required: 3, spanStart: 2, spanFirst: '2026-12-11', spanLast: '2026-12-17', spanNights: 5 });
    // all 7 nights x 3 stocks: AAPL wakes on 0, 2, 3, 5; ENHA is never known; BBB is not known twice
    expect(summary.allNights).toEqual({ stockNights: 21, wake: 4, quiet: 8, notKnown: { not_trusted: 7, no_bar_tonight: 1, split_restated: 1 } });
    // the span's 5 nights x 3 stocks
    expect(summary.span).toEqual({
      stockNights: 15, wake: 3, quiet: 5, notKnown: { no_bar_tonight: 1, not_trusted: 5, split_restated: 1 }, withheldMoves: { split_restated: 1, not_trusted: 1 },
      up: 2, down: 1, known: 8, wakeShareOfKnown: 0.375, oneIn: 2.7, factOk: 14, factBeyond: 5,
    });
    // the counts add up: every stock-night is a wake, quiet, or not known for one reason
    const s = summary.span;
    expect(s.wake + s.quiet + Object.values(s.notKnown).reduce((a, b) => a + b, 0)).toBe(s.stockNights);
    expect(s.up + s.down).toBe(s.wake);
    // the fact as stored said "beyond" 5 times: 3 woke, 2 were withheld
    expect(s.factBeyond).toBe(s.wake + Object.values(s.withheldMoves).reduce((a, b) => a + b, 0));
  });
  it('per stock, nights in a row, and what moved beside it', async () => {
    const { summary, moves } = await countMoves(world());
    // AAPL: 3 wakes in 5 nights = 12.6 a month of 21 sessions; the other two never woke
    expect(summary.perStockPer21.allStocks).toEqual({ stocks: 3, p5: 0, middle: 0, p95: 12.6, highest: 12.6, mean: 4.2, none: 2 });
    expect(summary.perStockPer21.gameStocks).toMatchObject({ stocks: 1, middle: 12.6 });
    // the fact as stored (the looser reading): BBB's and ENHA's withheld nights count, one each = 4.2 a month
    expect(summary.perStockPer21.allStocksFactAsStored).toMatchObject({ stocks: 3, p5: 4.2, middle: 4.2, highest: 12.6, none: 0 });
    // with at most one wake in any 5 sessions AAPL keeps the first of its three: 4.2
    expect(summary.perStockPer21.allStocksWithGap).toMatchObject({ highest: 4.2 });
    expect(summary.wakesPerStock).toEqual({ 0: 2, 3: 1 });
    // AAPL's span nights 0, 1 and 3: one run of two and one single
    expect(summary.inARow).toEqual({ runs: { 1: 1, 2: 1, 3: 0, '4+': 0, longest: 2 }, wakesThatFollowAWakeOfTheNightBefore: 1, droppedByGap: { gap: 5, wakes: 2, share: 0.667 } });
    // of AAPL's 3 wakes: its fund was unusual on one (index 3), the market on one (index 5)
    expect(summary.beside).toEqual({ wakes: 3, fund: 1, fundNotKnown: 0, noFund: 0, market: 1, marketNotKnown: 0, fundOrMarket: 2, fundShare: 0.333, marketShare: 0.333, fundOrMarketShare: 0.667 });
    expect(moves).toMatchObject({ spanFirst: '2026-12-11', spanNights: 5, quietStocks: 0, stocks: { AAPL: { wakes: [0, 1, 3], asStored: [0, 1, 3] }, BBB: { wakes: [], asStored: [2] }, [NOT_TRUSTED_STOCK]: { wakes: [], asStored: [4] } } });
  });
  it('night by night: how many woke, the nights the list moved together, and the busiest nights', async () => {
    const { summary, moves } = await countMoves(world());
    expect(moves.nights).toEqual([
      { session: '2026-12-11', wakes: 1, known: 1, marketUnusual: false, sectorFundsUnusual: 0 },
      { session: '2026-12-14', wakes: 1, known: 2, marketUnusual: false, sectorFundsUnusual: 1 },
      { session: '2026-12-15', wakes: 0, known: 1, marketUnusual: false, sectorFundsUnusual: 0 },
      { session: '2026-12-16', wakes: 1, known: 2, marketUnusual: true, sectorFundsUnusual: 0 },
      { session: '2026-12-17', wakes: 0, known: 2, marketUnusual: false, sectorFundsUnusual: 0 },
    ]);
    expect(summary.nightly).toMatchObject({ nights: 5, noWake: 2, wakesANight: { p5: 0, middle: 1, p95: 1 }, marketUnusualNights: 1, wakesOnMarketUnusualNights: 1 });
    expect(summary.nightly.shareANight).toEqual({ middle: 0.5, p95: 1, highest: 1 });
    expect(summary.nightly.together.map((t) => [t.atLeast, t.nights, t.wakes, t.marketUnusualOn])).toEqual([[0.05, 3, 3, 1], [0.1, 3, 3, 1], [0.2, 3, 3, 1], [0.3, 3, 3, 1]]);
    expect(summary.topNights.map((n) => [n.session, n.wakes, n.known, n.up, n.down])).toEqual([
      ['2026-12-11', 1, 1, 1, 0], ['2026-12-14', 1, 2, 1, 0], ['2026-12-16', 1, 2, 0, 1], ['2026-12-15', 0, 1, 0, 0], ['2026-12-17', 0, 2, 0, 0],
    ]);
  });
  it('a night with no answer for a listed stock stops the count; so does a first night that names no window', async () => {
    await expect(countMoves(world({ nightFacts: async (i, night) => nightOf(i, night).filter((r) => r.symbol !== 'BBB') }))).rejects.toThrow(/no answer for a listed stock/);
    const noWindow = (r) => ({ ...r, facts: { ...r.facts, unusualMove: { ok: false, reason: 'no_bar_tonight' } } });
    await expect(countMoves(world({ nightFacts: async (i, night) => nightOf(i, night).map(noWindow) }))).rejects.toThrow(/names no window size/);
  });
});

describe('the move nights laid on two windows, for the replay of the number of record', () => {
  // a span of 10 nights and windows of 6: span nights 0 to 5, and 4 to 9
  const moves = { spanNights: 10, quietStocks: 3, stocks: { A: { wakes: [0, 5, 9], asStored: [0, 5, 9] }, B: { wakes: [4], asStored: [4, 6] }, C: { wakes: [], asStored: [2] }, D: { wakes: [0, 5], asStored: [0, 5] } } };
  it('each stock gives its first and its last window; a pattern is the window\'s own nights from 0; quiet stocks and quiet windows count as no move', () => {
    const got = movePatternsOf(moves, 6);
    expect(got.nights).toBe(6);
    expect(got.windows).toEqual([0, 4]);
    // A: [0,5] then [5,9] as 1,5; B: [4] then [4] as 0; C: none twice; D: [0,5] then [5] as 1; the 3 quiet stocks: none, 6 times
    expect(got.patterns).toEqual([['', 8], ['0', 1], ['1', 1], ['4', 1], ['0,5', 2], ['1,5', 1]]);
    expect(got.stockWindows).toBe(14);
    expect(got.stockWindows).toBe((Object.keys(moves.stocks).length + moves.quietStocks) * 2);
  });
  it('it reads the letter of the ruling (`wakes`), never the fact as stored, and names no stock', () => {
    const got = movePatternsOf(moves, 6);
    expect(JSON.stringify(got)).not.toMatch(/"[ABCD]"|asStored/);
    // B's and C's withheld nights (6 and 2) are in no pattern
    expect(got.patterns.map(([p]) => p)).not.toContain('2');
    expect(got.patterns.find(([p]) => p === '0,2')).toBeUndefined();
  });
  it('the run writes three files, the third being these patterns: what the replay\'s fixture is a copy of (the review, MV-4)', () => {
    const files = resultFilesOf({ summary: { rate: 0.025 }, moves }, 6);
    expect(files.map(([name]) => name)).toEqual(['count.json', 'moves.json', 'patterns.json']);
    expect(JSON.parse(files[0][1])).toEqual({ rate: 0.025 });
    expect(JSON.parse(files[1][1])).toEqual(moves);
    expect(JSON.parse(files[2][1])).toEqual(movePatternsOf(moves, 6));
    expect(files.every(([, text]) => text.endsWith('\n'))).toBe(true);
    // the patterns file names no stock
    expect(files[2][1]).not.toMatch(/"[ABCD]"|asStored/);
    // the run's own window is the fixture's: a quarter of trading. The made-up market here is 10 nights long, too short for it
    expect(REPLAY_WINDOW_NIGHTS).toBe(63);
    expect(MOVE_PATTERN_NIGHTS).toBe(REPLAY_WINDOW_NIGHTS);
    expect(() => resultFilesOf({ summary: {}, moves })).toThrow(/shorter than the window/);
  });
  it('a window as long as the span is one window, counted twice over; a longer one is refused', () => {
    expect(movePatternsOf(moves, 10)).toMatchObject({ windows: [0, 0], stockWindows: 14 });
    expect(() => movePatternsOf(moves, 11)).toThrow(/shorter than the window/);
    expect(() => movePatternsOf({}, 6)).toThrow(/shorter than the window/);
  });
});

describe('no outcomes: counts of moves only', () => {
  it('the result holds counts, dates of moves and rates, and no price, no close and no return after a move', async () => {
    const { summary, moves } = await countMoves(world());
    const keys = new Set();
    const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { keys.add(k); walk(x); } };
    walk({ summary, moves: { ...moves, stocks: Object.values(moves.stocks) } });
    expect([...keys].filter((k) => /close|price|return|gain|loss|after|forward|next|pnl|profit/i.test(k))).toEqual([]);
  });
  it('the file names no later price: it is handed each night\'s facts and nothing else of the market', () => {
    const text = readFileSync(new URL('./count.mjs', import.meta.url), 'utf8');
    const code = text.split('\n').filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/**')).join('\n');
    expect(code).not.toMatch(/\.close\b|priorClose|\.bars\b|forward|sessionAfter|returnAfter/);
    // the saved file is read through the measurement's last night and no further
    expect(code).toMatch(/loadFile\(args\.snapshot, \{ lastNight: MEASUREMENT_LAST_NIGHT \}\)/);
  });
});
