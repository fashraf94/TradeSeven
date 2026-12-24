// api/_utils/planPicture/planPageAnswers.test.js
//
// The plan page, session 1 (the go of 23 Dec 2026, answer 3) — THE SCREENS' EXAMPLES ARE THIS FOLDER'S OWN ANSWERS. The plan page's
// tests and its local page draw from one file, src/components/CommandCenter/__fixtures__/planPageAnswers.json. This row makes every
// answer in it again, with the folder's own pure functions, and compares: an example is never written by hand, and a change of the
// picture's shape is red here before a screen is wrong.
//   Write the file again after a change that is meant:  WRITE_PLAN_PAGE_ANSWERS=1 npx vitest run api/_utils/planPicture/planPageAnswers.test.js
//
// It sits inside the folder because nothing outside may import it (planPictureImportGuard.test.js). It imports nothing of the screens'.
//
// THREE NATURAL-LOOKING STOCKS. The folder's worlds are prices a reader can check by hand: the same step every day, no candle with a
// body. They hold the rules, and nobody can judge a chart by them. `NATURAL` is three made-up price paths, from whole-number arithmetic
// with no clock and no chance in it, one for each pattern on main. Each is run as a stock of the technology fund (the row needs a listed
// one), and its answer names no stock: the page gives it a made-up name.

import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marksSourceOf } from './plan.js';
import { NO_PICTURE } from './model.js';
import { pictureOf } from './picture.js';
import {
  MADE_OF, S, caseFoundOn, dateWrongIf, docsOf, historyFrom, keptBars, makeScanDb, otherPlan, otherRow, planOn, priceWrongIf, readOfWorld, rowPathOf, sectorFundOf, worldOf,
} from './__fixtures__/worlds.js';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'src', 'components', 'CommandCenter', '__fixtures__', 'planPageAnswers.json');

// ── the three made-up stocks ────────────────────────────────────────────────

const cents = (v) => Number(v.toFixed(2));
/** A fixed run of numbers from −0.5 to 0.5: the same ones every time. */
function wobble(seed) {
  let x = seed;
  return () => { x = (x * 16807) % 2147483647; return x / 2147483647 - 0.5; };
}
/** Daily bars along `path` (`[day, close]`, straight between two of them), each day off it by up to half of `swing`. */
function naturalBars({ seed, path, swing, wick, volume, last = {} }) {
  const next = wobble(seed);
  const n = path[path.length - 1][0] + 1;
  const along = (i) => {
    const k = path.findIndex(([day]) => day >= i);
    if (k === 0) return path[0][1];
    const [[from, a], [to, b]] = [path[k - 1], path[k]];
    return a + ((b - a) * (i - from)) / (to - from);
  };
  const days = [];
  let before = path[0][1];
  for (let i = 0; i < n; i += 1) {
    const close = cents(along(i) + (path.some(([day]) => day === i) ? 0 : next() * swing));
    const open = cents(before + next() * swing * 0.35);
    const high = cents(Math.max(open, close) + (0.15 + Math.abs(next()) * 2) * wick);
    const low = cents(Math.min(open, close) - (0.15 + Math.abs(next()) * 2) * wick);
    const busy = 1 + (Math.abs(close - before) / swing) * 0.5;
    days.push({ open, high, low, close, adjustedClose: close, volume: Math.round(volume * (0.97 + next() * 0.5) * busy) });
    before = close;
  }
  Object.assign(days[n - 1], last);
  return keptBars(S, { n, patch: (bars) => bars.forEach((bar, i) => Object.assign(bar, days[n - 1 - i])) });
}
const RISING_FUND = { seed: 7, swing: 0.7, wick: 0.3, volume: 9_000_000, path: [[0, 205], [60, 214], [100, 221], [129, 226]] };
const FALLING_FUND = { seed: 9, swing: 0.8, wick: 0.3, volume: 9_000_000, path: [[0, 212], [60, 221], [105, 231], [118, 217], [129, 214]] };
const report = (date, symbol) => ({ state: 'filled', reason: null, date, rule: 'earnings', what: 'Whether orders are still rising.', earningsSymbol: symbol, earningsWithin15: [{ date, symbol }] });

const NATURAL = {
  // it rose, came back to its 20-day average the session before, and closed back above it
  naturalPullback: {
    family: 'tf1', symbol: 'AAPL', fund: RISING_FUND,
    stock: { seed: 11, swing: 1.5, wick: 0.62, volume: 2_100_000, path: [[0, 58], [28, 63], [45, 61], [70, 70.5], [82, 68], [100, 77], [112, 83.4], [117, 86.4], [119, 89.6], [122, 87.6], [126, 84.8], [127, 84.2], [128, 85.6], [129, 86.8]] },
    plan: { wrongIf: priceWrongIf({ level: 73.78, close: 86.8, percent: 15, closeDate: '2026-12-18' }), nextCheck: report('2027-02-18', 'NRTL') },
  },
  // it closed over its 20-session high on twice its usual volume
  naturalBreakout: {
    family: 'tf1', symbol: 'AAPL', fund: RISING_FUND,
    stock: { seed: 23, swing: 1.1, wick: 0.5, volume: 1_300_000, path: [[0, 33], [40, 37], [60, 36.2], [90, 41.5], [104, 44.4], [112, 43.9], [120, 45.6], [126, 45.9], [127, 46.1], [128, 46.2], [129, 47.2]], last: { volume: 3_050_000 } },
    plan: { wrongIf: dateWrongIf('2027-01-14') },
  },
  // it fell under its 50-day average and closed back above it, ahead of its sector. The next report is a related company's
  naturalTurn: {
    family: 'dv1', symbol: 'CSCO', fund: FALLING_FUND,
    stock: { seed: 5, swing: 1.9, wick: 0.9, volume: 1_700_000, path: [[0, 96], [40, 104], [70, 108], [92, 117], [103, 124], [109, 121], [115, 113.4], [120, 109.8], [125, 110.6], [128, 111.9], [129, 116.8]] },
    plan: { wrongIf: priceWrongIf({ level: 102.95, close: 111.9, percent: 8, closeDate: '2026-12-18' }), nextCheck: report('2027-01-28', 'CPVL') },
  },
};

// ── every answer of the page's state table ──────────────────────────────────

/** The answer for one stock's documents and plan, asked as the folder's reader asks: `over` replaces what is handed in. */
async function answerOf(made, { docs = {}, plan = {}, over = {}, ...more } = {}) {
  const { symbol, bars, splits, fund, fundSplits } = made;
  const held = { ...docsOf(made, more), ...docs };
  const followed = planOn(symbol, { fields: plan });
  const beside = sectorFundOf(symbol);
  return pictureOf({
    read: await readOfWorld({ db: makeScanDb(held), plan: followed }),
    door: { state: 'computed', night: S, row: held[rowPathOf(held)] },
    marksFrom: marksSourceOf({ plan: followed }),
    stock: { history: historyFrom(symbol, bars, splits), facts: held[`dailyRiskFacts/${S}_${symbol}`] },
    fund: { symbol: beside, history: historyFrom(beside, fund, fundSplits), facts: held[`dailyRiskFacts/${S}_${beside}`] },
    cases: { night: S, open: [], notFollowed: [], finished: [] },
    ...over,
  });
}
const world = (name, more) => () => answerOf(MADE_OF[name], more);
const T1 = worldOf('T1');
const T1_ROW = T1.docs[rowPathOf(T1.docs)];
/** T1 with its stored row changed by `change`. */
const onRow = (change) => () => {
  const row = structuredClone(T1_ROW);
  change(row);
  return answerOf(MADE_OF.T1, { over: { door: { state: 'computed', night: S, row } } });
};
const openCase = (stage) => ({ over: { cases: { night: S, open: Object.values(caseFoundOn('2026-12-14', stage)), notFollowed: [], finished: [] } } });
const stockOver = (over) => ({ over: { stock: { history: historyFrom('AAPL', MADE_OF.T1.bars), facts: T1.docs[`dailyRiskFacts/${S}_AAPL`], ...over } } });

/** Why there is no picture: a maker for each of the folder's own reasons. */
const NONE = {
  no_archetype: world('T1', { docs: { 'agents/agent-1': { ownerId: 'player-9', archetype: 'momentum_chaser' } } }),
  archetype_has_no_family: world('T1', { archetype: 'contrarian' }),
  two_nights: world('T1', { over: { door: { state: 'computed', night: '2026-12-22', row: T1_ROW } } }),
  no_bar_tonight: world('T1', stockOver({ history: historyFrom('AAPL', MADE_OF.T1.bars.filter((bar) => bar.date !== S)) })),
  too_little_history: world('short'),
  split_check_too_short: world('splitCheckShort'),
  missing_bar: world('gap'),
  price_unusable: world('zero'),
  not_trusted: world('listed'),
  split_no_exact_ratio: world('unverified'),
  splits_unknown: world('unknown'),
  split_check_not_held: world('T1', stockOver({ facts: null })),
  differs_from_the_row: onRow((row) => { row.readings['tf1/close'].value += 0.0001; }),
  row_not_understood: onRow((row) => { row.readings['tf1/sma50_5ago'] = { value: null, why: 'made up' }; }),
};

const MAKERS = {
  ...Object.fromEntries(Object.entries(NATURAL).map(([name, { family, symbol, fund, stock, plan }]) => [name, () => answerOf({ family, symbol, bars: naturalBars(stock), fund: naturalBars(fund) }, { plan })])),
  ...Object.fromEntries([
    'T1', 'T2', 'T2b', 'T3', 'T4', 'T5', 'T6', 'T6p', 'T7', 'T8', 'T9', 'D1', 'D2', 'D4', 'D4a', 'D5', 'D6', 'D7', 'D8',
    'T1split', 'D1split', 'splitInside', 'D1fundSplit', 'fundSplit', 'fundGap',
  ].map((name) => [name, world(name)])),
  covered: world('D1', { docs: { ...otherPlan('plan-2', 'AAPL'), ...otherRow('AAPL') } }),
  coverNotKnown: world('D1', { docs: otherPlan('plan-2', 'AAPL') }),
  levelsRuleNotKnown: onRow((row) => { row.scan.levelsRule = 'made-up-levels/v9'; }),
  notComputedYet: world('T1', { docs: { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: null, lastFinishedAt: null } } }),
  wrongIfPrice: world('T1', { plan: { wrongIf: priceWrongIf() } }),
  wrongIfRises: world('T1', { plan: { wrongIf: priceWrongIf({ level: 112.4, direction: 'rises' }) } }),
  wrongIfDate: world('T1', { plan: { wrongIf: dateWrongIf() } }),
  wrongIfWithheld: world('T1split', { plan: { wrongIf: priceWrongIf({ closeDate: '2026-08-10' }) } }),
  caseWaiting: world('T1', openCase('waiting')),
  caseFilled: world('T1', openCase('filled')),
  ...Object.fromEntries(Object.entries(NONE).map(([reason, make]) => [`none_${reason}`, make])),
};

const made = {};
for (const [name, make] of Object.entries(MAKERS)) made[name] = await make();
/** One example a line, so a change shows which ones it moved. */
const written = `{\n${Object.entries(made).map(([name, answer]) => `${JSON.stringify(name)}: ${JSON.stringify(answer)}`).join(',\n')}\n}\n`;
if (process.env.WRITE_PLAN_PAGE_ANSWERS === '1') writeFileSync(FILE, written);

describe('the plan page\'s examples', () => {
  const kept = JSON.parse(readFileSync(FILE, 'utf8'));
  it('are the ones named here, and no other', () => {
    expect(Object.keys(kept)).toEqual(Object.keys(MAKERS));
  });
  it.each(Object.keys(MAKERS))('%s: the file holds what the folder\'s own functions answer', (name) => {
    expect(kept[name]).toEqual(JSON.parse(JSON.stringify(made[name])));
  });
  it('hold each reason there can be no picture for, by its name', () => {
    expect(Object.keys(NONE).sort()).toEqual(Object.values(NO_PICTURE).sort());
    for (const reason of Object.keys(NONE)) expect([made[`none_${reason}`].state, made[`none_${reason}`].reason]).toEqual(['not_available', reason]);
  });
  it('the three made-up stocks: each pattern found, with days that rose and days that fell, and a volume of its own each day', () => {
    const { naturalPullback: up, naturalBreakout: out, naturalTurn: turn } = made;
    expect([up, out, turn].map((p) => [p.state, p.pattern, p.through])).toEqual([['found', 'pullback_resume', 6], ['found', 'breakout', 6], ['found', 'first_close_above_average', 5]]);
    expect([up, out, turn].map((p) => [p.levels.stop.value !== null, p.levels.target.value !== null])).toEqual([[true, true], [false, false], [true, true]]);
    // the dip is the session before, so the third step points behind the last candle
    expect(up.steps.map((s) => s.day)).toEqual(['2026-12-21', '2026-12-21', '2026-12-18', '2026-12-21', '2026-12-21', '2026-12-21']);
    for (const { candles: { days } } of [up, out, turn]) {
      expect(days).toHaveLength(60);
      expect(days.filter((d) => d.close > d.open).length).toBeGreaterThan(20);
      expect(days.filter((d) => d.close < d.open).length).toBeGreaterThan(15);
      expect(new Set(days.map((d) => d.volume)).size).toBeGreaterThan(55);
    }
  });
  it('name no stock of the list: the sector funds and the made-up companies are the only symbols', () => {
    const symbols = Object.values(made).flatMap((p) => [p.fund?.symbol, p.plan?.nextReport.symbol]).filter(Boolean);
    expect([...new Set(symbols)].sort()).toEqual(['CPVL', 'NRTL', 'XLF', 'XLK']);
    expect(written).not.toMatch(/\b(?:AAPL|CSCO|MSFT|BAC|GS|CBSH|CAT)\b/);
  });
});
