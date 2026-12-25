// api/_utils/planChecks/fundSplits.test.js
//
// A FUND'S OWN SPLIT (beta task 3.2; the plan thread's answer 1 on session 2, 23 Dec 2026, built after the Gate B
// sitting): "Across a fund's own split the check never restates the fund's side and never shows a move for it. It says
// the move is not known for that stretch." These rows follow it from the stored prices to the record:
//   1  the stored prices: which of the funds' splits are handed on, with no read more than before
//   2  the three moves side by side: the fund's side withheld, and the stock's own move as it was
//   3  a one-day move, and what the model is handed
//   4  the record: a code of its own, the inputs a second reader needs, and no line a player reads
// The stored documents are the fact sheet's fixture night. No model is called: every answer is written in the row.

import { describe, it, expect } from 'vitest';
import { GAPS, FUND_SPLIT_REASONS, threeMovesOf, withoutSplitFund } from './free.js';
import { MARKET_FUND, readCheckPrices, readCheckShared } from './source.js';
import { gatherReadings } from './readings.js';
import { runCheck } from './check.js';
import { KEY, MORNING, NIGHT, checkDbOf, factDocs, moveFactOf, planOfNight, seedOf, vendorOf, wakesAfter } from './__fixtures__/checkNight.js';

const NOW = new Date(MORNING).toISOString();
const SPLIT = (date, ratio = 2) => ({ [date]: { date, ratio, split: `${ratio}/1` } });
/** The night's documents with a split of `symbol` stored, or a night's own splits answer replaced. */
function docsWith({ splits = {}, nights = {}, more = {} } = {}) {
  const docs = seedOf({ more });
  for (const [symbol, s] of Object.entries(splits)) docs[`dailyBars/${symbol}_2026`].splits = { ...docs[`dailyBars/${symbol}_2026`].splits, ...s };
  for (const [day, answer] of Object.entries(nights)) docs[`dailyBarNights/${day}`].splits = answer;
  return docs;
}
const ASK = { symbol: 'DE', night: NIGHT, closesAfter: '2026-12-10', splitsAfter: '2026-12-10', movesAfter: '2026-12-11', startDay: '2026-12-10' };
async function pricesOf(docs, over = {}) {
  const db = checkDbOf(docs);
  const shared = { ...(await readCheckShared(db, NIGHT)), marketFacts: new Map() };
  const before = db.log.getAlls.length;
  const out = await readCheckPrices(db, { ...ASK, shared, ...over });
  return { out, reads: db.log.getAlls.slice(before).flatMap((g) => g.paths).sort() };
}

// ── 1 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('1. the stored prices hand on the two funds\' own splits, from what was already read', () => {
  it('none on a night with none', async () => {
    const { out } = await pricesOf(docsWith());
    expect(out.fundSplits).toEqual([]);
  });
  it('the sector fund\'s and the market\'s, an exact ratio included; the stock\'s own stays where it was; and not one document more is read', async () => {
    const plain = await pricesOf(docsWith());
    const { out, reads } = await pricesOf(docsWith({ splits: { XLI: SPLIT('2026-12-16'), SPY: SPLIT('2026-12-17', 3), DE: SPLIT('2026-12-15') } }));
    expect(out.fundSplits).toEqual([{ symbol: 'XLI', date: '2026-12-16', kind: 'exact' }, { symbol: 'SPY', date: '2026-12-17', kind: 'exact' }]);
    expect(out.splits).toEqual([{ date: '2026-12-15', kind: 'exact', ratio: 2 }]);
    expect(reads).toEqual(plain.reads);
    expect(MARKET_FUND).toBe('SPY');
  });
  it('one the night\'s file names with no ratio kept, one a night\'s own scan indicates, and a night whose answer was never recorded', async () => {
    const { out } = await pricesOf(docsWith({ nights: {
      '2026-12-14': { held: true, splits: [{ symbol: 'XLI', date: '2026-12-14' }], rejected: [] },
      '2026-12-15': { held: false, by: 'ratio_check', scan: { indicated: ['SPY'], unknown: ['XLI'] } },
      '2026-12-16': null,
    } }));
    expect(out.fundSplits).toEqual([
      { symbol: 'XLI', date: '2026-12-14', kind: 'indicated' }, { symbol: 'XLI', date: '2026-12-15', kind: 'unknown' }, { symbol: 'XLI', date: '2026-12-16', kind: 'unknown' },
      { symbol: 'SPY', date: '2026-12-15', kind: 'indicated' }, { symbol: 'SPY', date: '2026-12-16', kind: 'unknown' },
    ]);
  });
  it('only the days a move is measured over: a split on the base day itself, or before it, is not handed on', async () => {
    const { out } = await pricesOf(docsWith({ splits: { XLI: { ...SPLIT('2026-12-10'), ...SPLIT('2026-12-09') } } }));
    expect(out.fundSplits).toEqual([]);
    // the moves may be read from an earlier day than the splits of the stock: that day counts too
    const late = await pricesOf(docsWith({ splits: { XLI: SPLIT('2026-12-15') } }), { splitsAfter: '2026-12-17', movesAfter: '2026-12-14' });
    expect(late.out.fundSplits).toEqual([{ symbol: 'XLI', date: '2026-12-15', kind: 'exact' }]);
    expect(late.out.splits).toEqual([]);
  });
  it('a stock with no sector fund, or a fund with nothing stored, is no fault: only the other fund is asked', async () => {
    const docs = docsWith({ splits: { SPY: SPLIT('2026-12-16') } });
    for (const key of Object.keys(docs)) if (key.startsWith('dailyBars/XLI_')) delete docs[key];
    const { out } = await pricesOf(docs);
    expect(out.state).toBe('read');
    expect(out.fundSplits.filter((s) => s.symbol === 'SPY')).toEqual([{ symbol: 'SPY', date: '2026-12-16', kind: 'exact' }]);
    expect((await pricesOf(docsWith({ splits: { SPY: SPLIT('2026-12-16') } }), { symbol: 'NO-SUCH-STOCK' })).out.fundSplits).toEqual([{ symbol: 'SPY', date: '2026-12-16', kind: 'exact' }]);
  });
  it('the readings of a check carry them only when there is one', async () => {
    const gather = async (docs) => {
      const db = checkDbOf(docs);
      const wakes = Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/')).map(([, v]) => v);
      return gatherReadings(db, { plan: planOfNight(), night: NIGHT, nowIso: NOW, wakes, lastDoc: null, base: '2026-12-10', shared: { ...(await readCheckShared(db, NIGHT)), marketFacts: new Map() }, apiKey: KEY, fetchImpl: vendorOf().fetchImpl });
    };
    expect(Object.hasOwn((await gather(docsWith())).readings.prices, 'fundSplits')).toBe(false);
    expect((await gather(docsWith({ splits: { XLI: SPLIT('2026-12-16') } }))).readings.prices.fundSplits).toEqual([{ symbol: 'XLI', date: '2026-12-16', kind: 'exact' }]);
  });
});

// ── 2 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
describe('2. the three moves side by side: the fund\'s side is withheld across its own split, never restated', () => {
  const base = { date: '2027-02-09', close: 500, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } };
  // the fund's close is halved by a two-for-one split: read as a move it would be about 50% down
  const sessions = [{ date: '2027-02-12', close: 520, fund: { symbol: 'XLI', close: 71.36 }, market: { symbol: 'SPY', close: 709.121 } }];
  const three = (fundSplits, o = {}) => threeMovesOf({ symbol: 'DE', base, sessions, splits: [], fundSplits, night: '2027-02-12', ...o });

  it.each([['exact', 'fund_own_split'], ['indicated', 'fund_own_split'], ['unknown', 'fund_split_unknown']])('%s: no move, no pair of closes, and why (%s); the stock\'s and the market\'s stand', (kind, reason) => {
    const out = three([{ symbol: 'XLI', date: '2027-02-11', kind }]);
    expect(out.fund).toEqual({ symbol: 'XLI', fromClose: null, toClose: 71.36, move: null, reason });
    expect(out.stock.move).toBeCloseTo(0.04, 10);
    expect(out.market.move).toBeCloseTo(0.01, 10);
    expect(FUND_SPLIT_REASONS).toContain(reason);
  });
  it('the market fund\'s own split withholds the market\'s side, and only that', () => {
    const out = three([{ symbol: 'SPY', date: '2027-02-12', kind: 'exact' }], { sessions: [{ ...sessions[0], fund: { symbol: 'XLI', close: 142.713 } }] });
    expect(out.market).toEqual({ symbol: 'SPY', fromClose: null, toClose: 709.121, move: null, reason: 'fund_own_split' });
    expect(out.fund.move).toBeCloseTo(0.01, 10);
    expect(out.stock.move).toBeCloseTo(0.04, 10);
  });
  it('the stretch is the days after its first day, up to and including the night', () => {
    const reasonOf = (date) => three([{ symbol: 'XLI', date, kind: 'exact' }]).fund.reason ?? null;
    expect(['2027-02-08', '2027-02-09', '2027-02-10', '2027-02-12', '2027-02-16'].map(reasonOf)).toEqual([null, null, 'fund_own_split', 'fund_own_split', null]);
  });
  it('a known split comes before a night with no answer, whatever order they are handed in', () => {
    const [known, unknown] = [{ symbol: 'XLI', date: '2027-02-12', kind: 'exact' }, { symbol: 'XLI', date: '2027-02-10', kind: 'unknown' }];
    for (const list of [[known, unknown], [unknown, known]]) expect(three(list).fund.reason).toBe('fund_own_split');
  });
  it('another fund\'s split, or none handed in, changes nothing', () => {
    const plain = three(undefined);
    expect(plain.fund.move).toBeCloseTo(71.36 / 141.3 - 1, 10);
    for (const list of [[], null, [{ symbol: 'XLK', date: '2027-02-11', kind: 'exact' }], [{ symbol: 'XLI', date: 'soon', kind: 'exact' }], [null]]) expect(three(list), JSON.stringify(list)).toEqual(plain);
  });
  it('a stock\'s own split is handled as before: an exact one restates its earlier close, and the fund\'s side is not touched by it', () => {
    const out = three([], { base: { ...base, close: 1000 }, splits: [{ date: '2027-02-11', kind: 'exact', ratio: 2 }], sessions: [{ ...sessions[0], fund: { symbol: 'XLI', close: 142.713 } }] });
    expect(out.stock).toMatchObject({ fromCloseRestated: 500 });
    expect(out.stock.move).toBeCloseTo(0.04, 10);
    expect(out.fund.move).toBeCloseTo(0.01, 10);
  });
});

// ── 3 and 4: the check itself ──────────────────────────────────────────────────────────────────────────────────────
const N = '2027-02-11';
const plan = () => ({
  schema: 'fantasytrades.plan/1', planId: 'plan-1', userId: 'player-1', rev: 4, createdAt: '2027-02-01T17:00:00.000Z', status: 'following',
  choice: { symbol: 'DE', name: 'Deere & Company', option: 'follow' },
  research: { fields: { question: { text: 'Do rising orders show up in the next report?' }, fact: { text: 'Deere said large tractor orders were ahead of last year.' }, wrongIf: { state: 'filled', check: 'news', text: 'Deere says spring orders have fallen below last year.', value: null }, peers: { items: [], dropped: [] } } },
  known: [], health: { state: 'holding', at: null, reason: null, strainedChecks: 0, calmChecks: 0 },
});
/** One night's check: the stock up 2% since the last check, and its fund's close halved by the fund's own split. */
function inputs({ fundSplits, sessions = null, unusual = false, wakes = null, paidStep = async () => { throw new Error('a paid step was asked for'); }, items = [] } = {}) {
  const day = { date: N, close: 519.28, move: 0.02, unusual, fund: { symbol: 'XLI', close: 70.65, move: -0.5 }, market: { symbol: 'SPY', close: 702.8, move: 0.001 } };
  return {
    plan: plan(), wakes: wakes ?? [{ wakeId: 'wake-1', reason: 'check_date' }], night: N, nightCloseIso: `${N}T21:00:00.000Z`, nowIso: '2027-02-12T12:00:00.000Z', admission: 'invited',
    counted: [{ symbol: 'DE', as: 'stock' }], universe: { has: (s) => s === 'DE' },
    last: { night: '2027-02-10', checkId: 'check-before', seen: { news: [], reports: [], moves: [] }, priceStopped: null, unread: {}, closes: { date: '2027-02-10', close: 509.1, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } }, priceTestedTo: '2027-02-10', dateReached: false, gapRuns: {}, newsWaiting: 0 },
    readings: {
      prices: { state: 'read', source: 'row', sessions: sessions ?? [day], splits: [], ...(fundSplits === undefined ? {} : { fundSplits }) }, start: null,
      earnings: { state: 'read', readAt: NOW, bySymbol: { DE: { state: 'read', reports: [] } } }, news: { state: 'read', readAt: NOW, cut: false, items },
    },
    notTrusted: () => null, canSearch: false, paidStep,
  };
}
const XLI_SPLIT = [{ symbol: 'XLI', date: N, kind: 'exact' }];
const HEADLINE = { newsId: 'a', title: 'Deere (DE) dealers report cancelled spring tractor orders', url: 'https://finance.example.com/a', source: 'finance.example.com', publishedAt: '2027-02-11T13:40:00.000Z', body: '(made up) Farms cancelled orders.' };

describe('3. what the model is handed, and a one-day move', () => {
  it('the plan\'s block in both paid steps has the stock\'s and the market\'s moves and says nothing of the fund\'s; without the split it says it', async () => {
    const asked = async (fundSplits) => {
      const texts = [];
      await runCheck(inputs({ fundSplits, items: [HEADLINE], paidStep: async ({ step, build }) => { texts.push(build(null).user); return { ok: true, output: step === 'one' ? { flagged: [1] } : { verdict: 'none', item: null, quote: null, line: null }, model: 'row-model', costUsd: 0.01, elapsedMs: 5 }; } }));
      return texts;
    };
    const plain = await asked(undefined);
    const withheld = await asked(XLI_SPLIT);
    expect([plain.length, withheld.length]).toEqual([2, 2]);
    for (const text of plain) expect(text).toMatch(/-50\.0%/);
    for (const text of withheld) {
      expect(text).not.toMatch(/50\.0%|XLI/);
      expect(text).toMatch(/\+2\.0%/);
    }
  });
  it('a stored move of the night the fund split on: the stock\'s move stands as an item, the fund\'s side is taken out, and the line says only the parts that are known', async () => {
    const out = await runCheck(inputs({ fundSplits: XLI_SPLIT, unusual: true, wakes: [{ wakeId: 'wake-1', reason: 'unusual_move' }], paidStep: async () => ({ ok: true, output: { flagged: [] }, model: 'row-model', costUsd: 0.01, elapsedMs: 5 }) }));
    expect(out.items).toMatchObject([{ kind: 'move', day: N, move: 0.02, fundSymbol: 'XLI', fundMove: null, marketMove: 0.001 }]);
    expect(out.line.code).toMatch(/_market$/);
    expect(out.line.text).not.toMatch(/fund|50/);
    expect(out.record.gaps.map((g) => g.code)).toEqual(expect.arrayContaining(['fund_own_split', 'moves_not_stored']));
  });
  it('a check woken for a move on a night whose stored fact is not unusual says the night\'s own move, and the fund\'s side of it is taken out too', async () => {
    const woken = { wakes: [{ wakeId: 'wake-1', reason: 'unusual_move' }] };
    const plain = await runCheck(inputs(woken));
    expect(plain.line.text).toMatch(/sector fund moved -50\.0%/);
    const out = await runCheck(inputs({ ...woken, fundSplits: XLI_SPLIT }));
    expect(out.line.code).toMatch(/_market$/);
    expect(out.line.text).not.toMatch(/fund|50/);
  });
  it('the wake\'s own move of that night: its numbers are kept for the stock and the market, and a fund\'s figure on it is not shown', async () => {
    const move = { day: N, from: '2027-02-10', move: 0.0201, priorClose: 509.1, close: 519.33, fundSymbol: 'XLI', fundMove: -0.5, fundPriorClose: 141.3, fundClose: 70.65, marketSymbol: 'SPY', marketMove: 0.001, marketPriorClose: 702.1, marketClose: 702.8 };
    const run = (fundSplits) => runCheck(inputs({ fundSplits, wakes: [{ wakeId: 'wake-1', reason: 'unusual_move', move }], paidStep: async () => ({ ok: true, output: { flagged: [] }, model: 'row-model', costUsd: 0.01, elapsedMs: 5 }) }));
    const plain = await run(undefined);
    expect(plain.update.moves.fund).toMatchObject({ fromClose: 141.3, toClose: 70.65, move: -0.5 });
    const out = await run(XLI_SPLIT);
    expect(out.update.moves).toMatchObject({ ofRecord: true, stock: { move: 0.0201 }, fund: { symbol: 'XLI', fromClose: null, toClose: null, move: null, reason: 'fund_own_split' }, market: { move: 0.001 } });
    expect(JSON.stringify(out.update)).not.toMatch(/-0\.5\b/);
  });
  it('the wake\'s own reading withholds a fund across the fund\'s split already: from the stored facts, with the split stored, no figure of the fund\'s reaches a check', async () => {
    const fact = moveFactOf({ fund: { ok: false, reason: 'split_restated', fund: 'XLI' } });
    const p = planOfNight();
    const db = checkDbOf(docsWith({ splits: { XLI: SPLIT(NIGHT) }, more: { ...wakesAfter(p, [{ night: NIGHT, move: fact }]), ...factDocs(fact) } }));
    const out = await readCheckPrices(db, { ...ASK, shared: { ...(await readCheckShared(db, NIGHT)), marketFacts: new Map() } });
    const night = out.sessions.find((s) => s.date === NIGHT);
    expect([night.unusual, night.fund.move, typeof night.fundWhy]).toEqual([true, null, 'string']);
  });
  it('a one-day move keeps the sides of the funds that did not split that very day', () => {
    const m = { kind: 'move', id: 'move:2027-02-11', day: N, move: 0.02, fundSymbol: 'XLI', fundMove: 0.01, marketSymbol: 'SPY', marketMove: 0.001 };
    expect(withoutSplitFund(m, [{ symbol: 'XLI', date: '2027-02-10', kind: 'exact' }])).toEqual(m);
    expect(withoutSplitFund(m, undefined)).toEqual(m);
    expect(withoutSplitFund(m, [{ symbol: 'SPY', date: N, kind: 'unknown' }])).toEqual({ ...m, marketMove: null });
  });
});

describe('4. the record says why, with a code of its own, and no line does', () => {
  it('named once for each fund, with the stretch; never the result, never brought forward; and it changes no line', async () => {
    const plain = await runCheck(inputs());
    const out = await runCheck(inputs({ fundSplits: XLI_SPLIT }));
    expect(out.record.gaps).toEqual([{ code: 'fund_own_split', symbol: 'XLI', from: '2027-02-10', to: N, result: false, forward: false, standing: true, run: null }]);
    expect(out.update.moves).toMatchObject({ from: '2027-02-10', to: N, fund: { symbol: 'XLI', move: null, reason: 'fund_own_split' } });
    expect(out.update.moves.stock.move).toBeCloseTo(519.28 / 509.1 - 1, 10);
    // nothing else moves: the result, the line, the next check, the closes the next check measures from
    expect([out.result, out.reason, out.line, out.nextCheck, out.carry.closes]).toEqual([plain.result, plain.reason, plain.line, plain.nextCheck, plain.carry.closes]);
    expect(plain.record.gaps).toEqual([]);
    const both = await runCheck(inputs({ fundSplits: [...XLI_SPLIT, { symbol: 'SPY', date: N, kind: 'unknown' }] }));
    expect(both.record.gaps.map((g) => [g.code, g.symbol])).toEqual([['fund_own_split', 'XLI'], ['fund_split_unknown', 'SPY']]);
    for (const code of FUND_SPLIT_REASONS) expect(GAPS[code]).toEqual({ result: false, forward: false, line: null });
  });
  it('a one-day move on a day before that stretch: its fund\'s side is withheld and named too, with its own day (review S4D-1)', async () => {
    // the last reading failed, so the moves are read from an earlier day than the closes the three moves are measured from
    const early = { date: '2027-02-09', close: 505, move: 0.03, unusual: true, fund: { symbol: 'XLI', close: 70.4, move: -0.5 }, market: { symbol: 'SPY', close: 702, move: 0.001 } };
    const usual = (date) => ({ date, close: 509.1, move: 0, unusual: false, fund: { symbol: 'XLI', close: 70.65, move: 0 }, market: { symbol: 'SPY', close: 702.1, move: 0 } });
    const held = inputs({ fundSplits: [{ symbol: 'XLI', date: '2027-02-09', kind: 'exact' }], sessions: [early, usual('2027-02-10'), usual(N)], paidStep: async () => ({ ok: true, output: { flagged: [] }, model: 'row-model', costUsd: 0.01, elapsedMs: 5 }) });
    held.last = { ...held.last, movesSince: '2027-02-08', closes: { ...held.last.closes, fund: { symbol: 'XLI', close: 70.65 } } };
    const out = await runCheck(held);
    expect(out.items).toMatchObject([{ kind: 'move', day: '2027-02-09', move: 0.03, fundMove: null }]);
    expect(out.record.gaps).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'fund_own_split', symbol: 'XLI', day: '2027-02-09' })]));
    // the stretch the three moves are measured over has no split in it: the fund's side stands there
    expect(out.update.moves.fund.move).toBeCloseTo(0, 10);
    // and it is named when a newer move is the one the line states
    held.readings.prices.sessions = [early, usual('2027-02-10'), { ...usual(N), move: 0.04, unusual: true }];
    const two = await runCheck(held);
    expect(two.items.map((i) => i.day)).toEqual([N]);
    expect(two.record.gaps.filter((g) => g.code === 'fund_own_split')).toMatchObject([{ symbol: 'XLI', day: '2027-02-09' }]);
  });
  it('the wake\'s own move, when the last check left no close of the fund: the side still names the split (review S4D-2)', async () => {
    const move = { day: N, from: '2027-02-10', move: 0.0201, priorClose: 509.1, close: 519.33, fundSymbol: 'XLI', fundMove: -0.5, fundPriorClose: 141.3, fundClose: 70.65, marketSymbol: 'SPY', marketMove: 0.001, marketPriorClose: 702.1, marketClose: 702.8 };
    const run = async (fundSplits) => { const o = inputs({ fundSplits, wakes: [{ wakeId: 'wake-1', reason: 'unusual_move', move }], paidStep: async () => ({ ok: true, output: { flagged: [] }, model: 'row-model', costUsd: 0.01, elapsedMs: 5 }) }); o.last = { ...o.last, closes: { ...o.last.closes, fund: null } }; return runCheck(o); };
    const out = await run(XLI_SPLIT);
    expect(out.update.moves).toMatchObject({ ofRecord: true, fund: { symbol: 'XLI', move: null, reason: 'fund_own_split' } });
    expect(out.record.gaps.filter((g) => g.code === 'fund_own_split')).toMatchObject([{ symbol: 'XLI', day: N }]);
    // the same when the wake carries no move and the night's own is the one stated
    const own = inputs({ fundSplits: XLI_SPLIT, wakes: [{ wakeId: 'wake-1', reason: 'unusual_move' }] });
    own.last = { ...own.last, closes: { ...own.last.closes, fund: null } };
    expect((await runCheck(own)).record.gaps.filter((g) => g.code === 'fund_own_split')).toMatchObject([{ symbol: 'XLI', day: N }]);
    // and without a split nothing says there was one
    expect((await run(undefined)).record.gaps.map((g) => g.code)).not.toContain('fund_own_split');
  });
  it('the splits are among the record\'s inputs, so a second reader works out the same moves (rule 10); a check without one says nothing of it', async () => {
    expect((await runCheck(inputs({ fundSplits: XLI_SPLIT }))).record.inputs.prices.fundSplits).toEqual(XLI_SPLIT);
    for (const none of [undefined, []]) expect(Object.hasOwn((await runCheck(inputs({ fundSplits: none }))).record.inputs.prices, 'fundSplits')).toBe(false);
  });
  it('the next check measures the fund from after its split, and its side is known again', async () => {
    const first = await runCheck(inputs({ fundSplits: XLI_SPLIT }));
    const next = { ...inputs({ fundSplits: undefined }), night: '2027-02-12', nightCloseIso: '2027-02-12T21:00:00.000Z', nowIso: '2027-02-13T12:00:00.000Z', wakes: [{ wakeId: 'wake-2', reason: 'check_date' }] };
    next.last = { ...next.last, night: N, checkId: 'check-1', closes: first.carry.closes, priceTestedTo: N };
    next.readings.prices = { state: 'read', source: 'row', splits: [], fundSplits: XLI_SPLIT, sessions: [{ date: '2027-02-12', close: 519.28, move: 0, unusual: false, fund: { symbol: 'XLI', close: 71.3565, move: 0.01 }, market: { symbol: 'SPY', close: 702.8, move: 0 } }] };
    const out = await runCheck(next);
    expect(out.update.moves.from).toBe(N);
    expect(out.update.moves.fund.move).toBeCloseTo(0.01, 10);
    expect(out.record.gaps).toEqual([]);
  });
});
