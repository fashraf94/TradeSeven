// api/_utils/planPicture/picture.test.js
//
// Pilot build S3 — THE PICTURE, pure: every state and every reason, what each holds and nothing more, the drawn numbers
// against numbers worked out here by hand, and the same answer for the same inputs in any order.

import { describe, it, expect, vi } from 'vitest';
import {
  MADE_OF, OLD_DAY, PLAYER, S, SPLITS, caseDoc, docsOf, historyFrom, indicatedFor, keptBars, keptBefore, nightsTo, otherPlan, otherRow, planOn, priceWrongIf, readOfWorld, rowPathOf, sectorFundOf, sessionsAfter, unusualMoveOf, worldOf,
} from './__fixtures__/worlds.js';
import { marksSourceOf } from './plan.js';
import { differencesOf, pictureOf } from './picture.js';
import { continuousWindowOf, drawnOf, fundOf, WINDOW_SESSIONS } from './window.js';
import { CANDLE_DAYS, FUND_DAYS, NO_PICTURE, WHY } from './model.js';
import { LABELS, PLAY_THE_PATTERN } from './source.js';

// Some rows draw every world: near the default 5 seconds on a busy machine.
vi.setConfig({ testTimeout: 20_000 });

/** pictureOf's inputs for a world, as reader.js gathers them; `over` replaces some. */
async function inputsOf(name, over = {}, more = {}) {
  const w = worldOf(name, more);
  const { symbol, bars, splits, fund, fundSplits } = w.made;
  const fundSymbol = sectorFundOf(symbol);
  const read = await readOfWorld(w);
  return {
    read, door: { state: 'computed', night: S, row: w.docs[rowPathOf(w.docs)] }, marksFrom: marksSourceOf({ plan: w.plan }),
    stock: { history: historyFrom(symbol, bars, splits), facts: w.docs[`dailyRiskFacts/${S}_${symbol}`] },
    fund: { symbol: fundSymbol, history: historyFrom(fundSymbol, fund, fundSplits), facts: w.docs[`dailyRiskFacts/${S}_${fundSymbol}`] },
    cases: { night: S, open: [], notFollowed: [], finished: [] },
    ...over,
  };
}
const drawn = async (name, over, more) => pictureOf(await inputsOf(name, over, more));

/** A family's labels. The second's words, and the titles below, are drafts: spelled in one test (the constants file's own). */
const labelsOf = (family) => (family === 'tf1' ? ['Look only'] : ['Look only', LABELS.results]);
const titleOf = (pattern) => PLAY_THE_PATTERN.patterns[pattern].title;
/** The world each family's rows below are asked of. */
const FOUND = { tf1: 'T1', dv1: 'D1', ct1: 'R1' };

/** Every field path of an answer, a list's items folded into one. */
function pathsOf(v, at = '') {
  if (Array.isArray(v)) return v.length === 0 ? [`${at}[]`] : [...new Set(v.flatMap((x) => pathsOf(x, `${at}[]`)))];
  if (v !== null && typeof v === 'object') return Object.keys(v).length === 0 ? [`${at}{}`] : Object.entries(v).flatMap(([k, x]) => pathsOf(x, at ? `${at}.${k}` : k));
  return [at];
}
/** Every text of an answer, at any depth. */
const textsOf = (v) => (typeof v === 'string' ? [v] : v !== null && typeof v === 'object' ? Object.values(v).flatMap(textsOf) : []);
const PRICE = (at, ...more) => ['value', 'text', ...more].map((k) => `${at}.${k}`);
const FIELDS = [
  'state', 'reason', 'night', 'family', 'answerWord', 'pattern', 'title', 'through', 'sameDayBreakout', 'line',
  'candles.restated', 'candles.splits[]', 'candles.splits[].date', 'candles.splits[].ratio', 'candles.splits[].text', ...['date', 'open', 'high', 'low', 'close', 'volume'].map((k) => `candles.days[].${k}`),
  'averages[].date', 'averages[].sma20', 'averages[].sma50', ...PRICE('latest.close'), ...PRICE('latest.sma20'), ...PRICE('latest.sma50'),
  ...PRICE('levels.high20', 'day'), ...PRICE('levels.low20', 'day'), ...PRICE('levels.extensionLimit', 'why'), ...PRICE('levels.stop', 'why'), ...PRICE('levels.target', 'why'), 'tiles.stop', 'tiles.target', 'tiles.ratio',
  'counts.closesUnderSma50.count', 'counts.closesUnderSma50.of', ...PRICE('counts.low3', 'day', 'why'),
  'fund.symbol', 'fund.closes[]', 'fund.closes[].date', 'fund.closes[].close', 'fund.base', 'fund.base.date', 'fund.base.close', 'fund.restated', 'fund.why',
  'fund.moves.from', 'fund.moves.to', 'fund.moves.stock', ...PRICE('fund.moves.stock'), 'fund.moves.fund', ...PRICE('fund.moves.fund'), 'fund.moves.why',
  'steps[]', ...['number', 'check', 'heading', 'holds', 'why', 'day', 'line'].map((k) => `steps[].${k}`), 'steps[].numbers{}',
  'plan.wrongIf.level', 'plan.wrongIf.text', 'plan.wrongIf.direction', 'plan.wrongIf.setOn', 'plan.wrongIf.why', 'plan.wrongIfDate.date', 'plan.wrongIfDate.why',
  'plan.nextCheck.date', 'plan.nextCheck.why', 'plan.nextReport.date', 'plan.nextReport.symbol', 'plan.nextReport.why',
  'usualRange.low', 'usualRange.high', 'usualRange.why',
  ...['support', 'resistance'].flatMap((side) => ['', '.low', '.high', '.lowText', '.highText'].map((k) => `bands.${side}[]${k}`)), 'bands.why',
  'case', 'case.foundOn', 'case.filled', 'case.daysRun', 'labels[]',
  ...['picture', 'read', 'lines', 'scan', 'setup', 'levelsRule', 'notTrusted'].map((k) => `versions.${k}`),
];
const ALLOWED = (p) => FIELDS.includes(p) || /^steps\[\]\.numbers\.\w+\.(value|text|from)$/.test(p);

describe('what an answer holds: named fields and nothing else', () => {
  it.each(Object.keys(MADE_OF))('%s', async (name) => {
    const p = await drawn(name);
    expect(pathsOf(p).filter((x) => !ALLOWED(x))).toEqual([]);
    if (p.state === 'not_available') expect(Object.keys(p)).toEqual(['state', 'reason', 'night', 'labels']);
    // nothing in it is anything JSON cannot carry
    expect(JSON.parse(JSON.stringify(p))).toEqual(p);
    // and no text of it holds a place nothing was put in: "{day}", "{percent}"
    expect(textsOf(p).filter((text) => /[{}]/.test(text))).toEqual([]);
  });
  it('a player\'s read names no odds, score, money, size or word of strength, and carries the labels', async () => {
    for (const name of Object.keys(MADE_OF)) {
      const p = await drawn(name);
      // the archetype's own approved sentence aside ("I only join strength")
      expect(JSON.stringify({ ...p, line: null })).not.toMatch(/\b(strong|weak|odds|score|confidence|chance|probab|shares|position|confluence|strength|explanation)/i);
      expect(p.labels).toEqual(labelsOf(MADE_OF[name].family));
    }
  });
});

describe('the states', () => {
  const found = { T1: 'found', T2: 'found', T3: 'found', T9: 'found', D1: 'found', D8: 'found', T4: 'waiting', T5: 'waiting', T6: 'waiting', D4: 'waiting', T7: 'nothing_yet', T8: 'nothing_yet', D5: 'nothing_yet', D6: 'nothing_yet', D7: 'nothing_yet', splitInside: 'not_judged', D1fundSplit: 'not_judged', R1: 'found', R2: 'found', R9: 'found', B1: 'nothing_yet', B2: 'nothing_yet', B3: 'nothing_yet', R1volume: 'not_judged' };
  it.each(Object.entries(found))('%s is %s, on its night', async (name, state) => {
    const p = await drawn(name);
    expect([p.state, p.night, p.reason, p.family]).toEqual([state, S, null, MADE_OF[name].family]);
  });
  it('the versions it rests on, each by name, and another rule\'s is said as it is', async () => {
    const all = (over) => ({ picture: 'plan-picture/1', read: 'archetype-read/1', lines: 'archetype-read-lines/4', scan: 'setup-scan/v1', notTrusted: 'not-trusted/1', ...over });
    expect((await drawn('T1')).versions).toEqual(all({ setup: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.1' }));
    expect((await drawn('D1')).versions).toEqual(all({ setup: 'dv-setup-v1', levelsRule: 'first-close-above-levels/v0.1' }));
    expect((await drawn('R1')).versions).toEqual(all({ setup: 'ct-setup-v1', levelsRule: 'failed-breakdown-levels/v0.1' }));
    const base = await inputsOf('T1');
    const row = { ...base.door.row, scan: { ...base.door.row.scan, levelsRule: 'pullback-resume-levels/v0.2' } };
    expect(pictureOf({ ...base, door: { ...base.door, row } }).versions).toEqual(all({ setup: 'tf-setup-v1', levelsRule: 'pullback-resume-levels/v0.2' }));
  });
  it.each([
    ['T7', /^Nothing yet\. It is not in an uptrend/], ['T8', /^Nothing yet\. It is in a downtrend/], ['D5', /^Nothing yet\. It is at or under its 50-day average/], ['D6', /^Nothing yet\. It is already above/], ['D7', /^Nothing yet\. It closed back above/],
    ['splitInside', /^Not judged\. A stock split falls inside/], ['B1', /^Nothing yet\. .*\$50\.10 on Mon Dec 21.*\$49\.80/], ['R1volume', /^Not judged on Mon Dec 21\. A reading is missing: a price or a volume inside the window\.$/],
  ])('%s plays no pattern: no steps, the archetype\'s own sentence, and the chart still drawn', async (name, line) => {
    const p = await drawn(name);
    expect([p.pattern, p.through, p.steps, p.candles.days.length]).toEqual([null, null, [], CANDLE_DAYS]);
    expect(p.line).toMatch(line);
    expect([p.levels.stop, p.levels.target]).toEqual([{ value: null, text: null, why: WHY.nothingPlays }, { value: null, text: null, why: WHY.nothingPlays }]);
  });

  it('not computed yet, each of the three ways: the one approved line, its night when one is finished, and nothing drawn', async () => {
    const at = async (docs) => pictureOf({ read: await readOfWorld(worldOf('T1', { docs })), marksFrom: marksSourceOf({ plan: planOn('AAPL') }) });
    const docs = docsOf(MADE_OF.T1);
    const row = docs[rowPathOf(docs)];
    const state = { family: 'tf1', floor: S, lastFinished: null, lastFinishedAt: null };
    const otherRules = { ...structuredClone(row), scan: { ...row.scan, ruleSet: { ...row.scan.ruleSet, setupVersion: 'tf-setup/99' } } };
    const answers = [await at({ 'setupScanState/tf1': state }), await at({ 'setupScanState/tf1': { ...state, lastFinished: '2026-12-22' } }), await at({ [rowPathOf(docs)]: otherRules })];
    expect(answers.map((p) => [p.state, p.night, p.line, p.reason])).toEqual([
      ['not_computed_yet', null, 'No read yet for this stock.', null], ['not_computed_yet', '2026-12-22', 'No read yet for this stock.', null], ['not_computed_yet', S, 'No read yet for this stock.', null],
    ]);
    for (const p of answers) {
      expect(Object.keys(p)).toEqual(['state', 'reason', 'night', 'family', 'line', 'labels', 'versions']);
      expect([p.labels, p.versions.picture]).toEqual([['Look only'], 'plan-picture/1']);
      expect(JSON.stringify(p)).not.toMatch(/nothing/i);
    }
  });

  it.each([
    ['short', NO_PICTURE.tooLittleHistory], ['splitCheckShort', NO_PICTURE.splitCheckTooShort], ['gap', NO_PICTURE.missingBar], ['oldGap', NO_PICTURE.missingBar], ['listed', NO_PICTURE.notTrusted],
    ['unverified', NO_PICTURE.splitNoRatio], ['oldUnverified', NO_PICTURE.splitNoRatio], ['unknown', NO_PICTURE.splitsUnknown], ['zero', NO_PICTURE.badPrice],
  ])('%s: no picture, %s, and nothing but the state, the reason, the night and the labels', async (name, reason) => {
    expect(await drawn(name)).toEqual({ state: 'not_available', reason, night: S, labels: ['Look only'] });
  });
  it('an archetype with no pattern of its own on main: no picture, its reason, no night, and still "Look only"', async () => {
    const read = await readOfWorld(worldOf('T1', { archetype: 'degen' }));
    expect(pictureOf({ read, marksFrom: marksSourceOf({}) })).toEqual({ state: 'not_available', reason: NO_PICTURE.noFamily, night: null, labels: ['Look only'] });
    const none = await readOfWorld(worldOf('T1', { docs: { 'agents/agent-1': { ownerId: 'player-9', archetype: 'momentum_chaser' } } }));
    expect(pictureOf({ read: none, marksFrom: marksSourceOf({}) }).reason).toBe(NO_PICTURE.noArchetype);
  });
  it('a "not trusted" day that is older than the drawn days and inside the averages\': no picture; one older than both is no matter', () => {
    // SPGI is on the list for 1 Jul 2026: 60 sessions before 30 Oct begin in August, and 109 in May
    const night = '2026-10-30';
    const at = (symbol, on = night) => {
      const history = historyFrom(symbol, keptBars(on, { n: 130 }));
      return continuousWindowOf({ symbol, history, facts: { session: on, symbol, facts: { unusualMove: unusualMoveOf(history, on, nightsTo(on)) } }, night: on, size: WINDOW_SESSIONS });
    };
    const w = at('SPGI');
    expect(w).toEqual({ ok: false, reason: NO_PICTURE.notTrusted });
    const control = at('AAPL');
    expect([control.ok, control.bars[59].date > '2026-07-01', control.bars.at(-1).date < '2026-07-01']).toEqual([true, true, true]);
    expect(at('SPGI', S).ok).toBe(true);
  });
  it('a stored split check that is not there, is another night\'s or another stock\'s: no picture', async () => {
    const { stock } = await inputsOf('T1');
    for (const facts of [null, {}, { ...stock.facts, session: '2026-12-18' }, { ...stock.facts, symbol: 'MSFT' }, { ...stock.facts, facts: {} }, { ...stock.facts, facts: { unusualMove: { ok: true } } }]) {
      expect((await drawn('T1', { stock: { ...stock, facts } })).reason).toBe(NO_PICTURE.splitCheckNotHeld);
    }
  });
  it('what the stored check stopped on is older than the window: that is the reason, and not a missing bar or a split of the picture\'s own', async () => {
    const { bars } = MADE_OF.T1;
    const reasonFor = async (at, what) => {
      const dates = [at].flat().map((i) => bars[i].date);
      const [kept, nights] = [what === 'gap' ? bars.filter((b) => !dates.includes(b.date)) : bars, nightsTo(S, what === 'gap' ? {} : Object.fromEntries(dates.map((d) => [d, what === 'indicated' ? indicatedFor('AAPL') : null])))];
      const facts = { session: S, symbol: 'AAPL', facts: { unusualMove: unusualMoveOf(historyFrom('AAPL', kept), S, nights) } };
      return (await drawn('T1', { stock: { history: historyFrom('AAPL', kept), facts } })).reason;
    };
    // the window's oldest session is bars[108]: a bar is needed there, and a split dated there restates nothing in it
    expect([await reasonFor(108, 'gap'), await reasonFor(109, 'gap'), await reasonFor(121, 'gap'), await reasonFor(122, 'gap')]).toEqual([NO_PICTURE.missingBar, NO_PICTURE.splitCheckTooShort, NO_PICTURE.splitCheckTooShort, null]);
    expect([await reasonFor(107, 'indicated'), await reasonFor(108, 'indicated'), await reasonFor(115, 'indicated')]).toEqual([NO_PICTURE.splitNoRatio, NO_PICTURE.splitCheckTooShort, NO_PICTURE.splitCheckTooShort]);
    expect([await reasonFor(107, 'unknown'), await reasonFor(108, 'unknown')]).toEqual([NO_PICTURE.splitsUnknown, NO_PICTURE.splitCheckTooShort]);
    // one inside it and one older: the picture's own is named
    expect([await reasonFor([50, 115], 'gap'), await reasonFor([50, 115], 'indicated')]).toEqual([NO_PICTURE.missingBar, NO_PICTURE.splitNoRatio]);
  });
  it('a row this read cannot understand: no picture, by name', async () => {
    const base = await inputsOf('T1');
    const row = structuredClone(base.door.row);
    row.readings['tf1/sma50_5ago'] = { value: null, why: 'x' };
    expect(pictureOf({ ...base, door: { ...base.door, row } })).toEqual({ state: 'not_available', reason: NO_PICTURE.rowNotUnderstood, night: S, labels: ['Look only'] });
    const read = structuredClone(base.read);
    Object.assign(read.stocks[0], { answer: 'not_judged', reason: 'row_not_understood', pattern: null, line: null });
    expect(pictureOf({ ...base, read }).reason).toBe(NO_PICTURE.rowNotUnderstood);
  });
});

describe('one night', () => {
  it('the row, or the cases, of another night than the archetype\'s answer: no picture', async () => {
    const base = await inputsOf('T1');
    const { row } = base.door;
    const two = { state: 'not_available', reason: NO_PICTURE.twoNights, night: S, labels: ['Look only'] };
    expect(pictureOf({ ...base, door: { ...base.door, night: '2026-12-22' } })).toEqual(two);
    expect(pictureOf({ ...base, door: { ...base.door, row: { ...row, id: '2026-12-18_AAPL_tf1' } } })).toEqual(two);
    expect(pictureOf({ ...base, door: { state: 'not_computed_yet', night: S, row: null } })).toEqual(two);
    expect(pictureOf({ ...base, door: null })).toEqual(two);
    expect(pictureOf({ ...base, cases: { ...base.cases, night: '2026-12-22' } })).toEqual(two);
    expect(pictureOf({ ...base, cases: null })).toEqual(two);
  });
  it('bars and splits stored after the night change nothing', async () => {
    const base = await inputsOf('T1');
    const { bars, splits } = MADE_OF.T1;
    const [d1, d2] = sessionsAfter(S, 2);
    const later = [{ ...bars[0], date: d2, close: 500, high: 600, low: 1 }, { ...bars[0], date: d1, close: 400, high: 700, low: 2 }];
    const history = historyFrom('AAPL', [...later, ...bars], [...(splits ?? []), { date: d1, ratio: 4, split: '4.000000/1.000000' }]);
    expect(pictureOf({ ...base, stock: { ...base.stock, history } })).toEqual(pictureOf(base));
  });
});

describe('the drawn numbers', () => {
  it('sixty days, oldest first, ending on the night, each the stored bar', async () => {
    const p = await drawn('T1');
    expect(p.candles.days).toHaveLength(CANDLE_DAYS);
    expect(p.candles.days.at(-1)).toEqual({ date: S, open: 100.4, high: 101.9, low: 98.9, close: 100.4, volume: 1_000_000 });
    expect(p.candles.days[0]).toEqual({ date: MADE_OF.T1.bars[59].date, open: 82.7, high: 84.2, low: 81.2, close: 82.7, volume: 1_000_000 });
    expect(p.candles.days.map((d) => d.date)).toEqual([...p.candles.days.map((d) => d.date)].sort());
    expect([p.candles.restated, p.candles.splits]).toEqual([false, []]);
  });
  it('both averages for each of those days: the slope of 0.3 a session puts them 2.85 and 7.35 under the close', async () => {
    const p = await drawn('T1');
    expect(p.averages.map((a) => a.date)).toEqual(p.candles.days.map((d) => d.date));
    for (const [i, a] of p.averages.entries()) {
      expect(a.sma20).toBeCloseTo(p.candles.days[i].close - 2.85, 8);
      expect(a.sma50).toBeCloseTo(p.candles.days[i].close - 7.35, 8);
    }
  });
  it('the prior high and low with the day each was made, and the limit', async () => {
    const { levels } = await drawn('T1');
    expect(levels.high20).toEqual({ value: 108.4, text: '$108.40', day: '2026-11-30' });
    expect(levels.low20).toEqual({ value: 92.9, text: '$92.90', day: '2026-11-20' });
    expect(levels.extensionLimit).toMatchObject({ text: '$103.66', why: null });
    expect((await drawn('D1')).levels.extensionLimit).toEqual({ value: null, text: null, why: WHY.notThisFamilys });
    expect((await drawn('splitInside')).levels.extensionLimit).toEqual({ value: null, text: null, why: WHY.notJudged });
    // a Contrarian's floor is the drawn low of the 20 sessions before, made on the last of them; it has no limit of its own
    const ct = (await drawn('R1')).levels;
    expect([ct.low20, ct.extensionLimit]).toEqual([{ value: 49.8, text: '$49.80', day: '2026-12-18' }, { value: null, text: null, why: WHY.notThisFamilys }]);
  });
  it('the two counts: closes strictly under the 50-day average of their own day, and the day of the three-session low', async () => {
    expect((await drawn('T1')).counts).toEqual({ closesUnderSma50: { count: 0, of: 60 }, low3: { value: 97.51, text: '$97.51', day: '2026-12-17', why: null } });
    expect((await drawn('T8')).counts.closesUnderSma50).toEqual({ count: 60, of: 60 });
    expect((await drawn('D1')).counts.closesUnderSma50).toEqual({ count: 59, of: 60 });
    // flat: every close is at its average, and at is not under. Three equal lows: the latest day
    expect((await drawn('T7')).counts).toEqual({ closesUnderSma50: { count: 0, of: 60 }, low3: { value: 98.5, text: '$98.50', day: S, why: null } });
  });
  it('a close between its two averages is not under the 50-day; one under both is', () => {
    const countWith = (less) => {
      const bars = keptBars(S, { n: 130, patch: (b) => { const close = b[30].close - less; Object.assign(b[30], { close, low: close - 0.5 }); } });
      const d = drawnOf(continuousWindowOf({ symbol: 'AAPL', history: historyFrom('AAPL', bars), facts: docsOf({ ...MADE_OF.T4, bars })[`dailyRiskFacts/${S}_AAPL`], night: S, size: WINDOW_SESSIONS }));
      const [day, average] = [d.candles.days.at(-31), d.averages.at(-31)];
      return [day.close < average.sma20, day.close < average.sma50, d.counts.closesUnderSma50.count];
    };
    expect([countWith(0), countWith(5), countWith(9)]).toEqual([[false, false, 0], [true, false, 0], [true, true, 1]]);
  });
  it('the sector fund: its last twenty closes, the close before them, and both moves from there', async () => {
    const { fund } = await drawn('D1');
    expect([fund.symbol, fund.closes.length, fund.closes.at(-1), fund.base, fund.why]).toEqual(['XLK', FUND_DAYS, { date: S, close: 50.1 }, { date: '2026-11-20', close: 50 }, null]);
    expect(fund.closes[0].date > fund.base.date).toBe(true);
    expect(fund.moves).toMatchObject({ from: '2026-11-20', to: S, stock: { text: '+3.51%' }, fund: { text: '+0.20%' }, why: null });
    expect(fund.moves.stock.value).toBeCloseTo(97.3 / 94 - 1, 12);
  });
  it('the usual range is an empty slot with its reason', async () => {
    expect((await drawn('T1')).usualRange).toEqual({ low: null, high: null, why: WHY.ruleNotSet });
  });
  it('the bands are pairs of prices, support under the close and resistance over it, and none is said by name', async () => {
    const { bands } = await drawn('D1');
    expect(bands.support.length + bands.resistance.length).toBeGreaterThan(0);
    for (const b of [...bands.support, ...bands.resistance]) { expect(Object.keys(b)).toEqual(['low', 'high', 'lowText', 'highText']); expect(b.low).toBeLessThan(b.high); }
    // worked by hand from the drawn band: 91.48875… and 92.40824…
    expect([bands.support[0].lowText, bands.support[0].highText]).toEqual(['$91.49', '$92.41']);
    expect(bands.why).toBeNull();
    expect((await drawn('T9')).bands).toEqual({ support: [], resistance: [], why: WHY.noBand });
  });
});

describe('what a player reads, written here (the plan page, session 2)', () => {
  /** The tiles of a world whose row has other stored levels: `over` replaces some, and the read is made of that row. */
  const tilesWith = async (over, name = 'T1') => {
    const base = await inputsOf(name);
    const row = structuredClone(base.door.row);
    Object.assign(row.levels, over);
    return pictureOf({ ...base, door: { ...base.door, row } }).tiles;
  };
  const NONE = { stop: null, target: null, ratio: null };
  it('how far the stop and the target are, from the row\'s stored levels: 3.6541 and 8 of a close of 100.40; 5.654 and 6.70 of 97.30; 2.125 and 3.705 of 50.10', async () => {
    expect((await drawn('R1')).tiles).toEqual({ stop: '4.2% below the close', target: '7.4% above the close', ratio: 'The target is 1.7 times as far as the stop.' });
    expect((await drawn('T1')).tiles).toEqual({ stop: '3.6% below the close', target: '8.0% above the close', ratio: 'The target is 2.1 times as far as the stop.' });
    expect((await drawn('D1')).tiles).toEqual({ stop: '5.8% below the close', target: '6.9% above the close', ratio: 'The target is 1.1 times as far as the stop.' });
  });
  it.each(['T2', 'T2b', 'D2', 'R2'])('%s has no target: a line for the stop, none for the target and none for the two together', async (name) => {
    // R2: 2.525 of a close of 49.50 is 5.101 in a hundred
    expect((await drawn(name)).tiles).toEqual({ stop: name === 'D2' ? '5.8% below the close' : '5.1% below the close', target: null, ratio: null });
  });
  it('the numbers are the stored ones and no others: each line follows its own field, and nothing is counted from the stop, the target or tonight\'s bar', async () => {
    expect(await tilesWith({ risk: 10.04 })).toEqual({ stop: '10.0% below the close', target: '8.0% above the close', ratio: 'The target is 2.1 times as far as the stop.' });
    expect(await tilesWith({ reward: 20.08 })).toEqual({ stop: '3.6% below the close', target: '20.0% above the close', ratio: 'The target is 2.1 times as far as the stop.' });
    expect((await tilesWith({ ratio: 3.99 })).ratio).toBe('The target is 3.9 times as far as the stop.');
    expect(await tilesWith({ close: 200 })).toEqual({ stop: '1.8% below the close', target: '4.0% above the close', ratio: 'The target is 2.1 times as far as the stop.' });
  });
  it('a stored ratio under 1 has its own line, with no number; at 1 it does not', async () => {
    expect((await tilesWith({ ratio: 0.99 })).ratio).toBe('The target is closer than the stop.');
    expect((await tilesWith({ ratio: 1 })).ratio).toBe('The target is 1.0 times as far as the stop.');
  });
  it('a number the row does not hold leaves its own line out and no other, and nothing is worked out in its place', async () => {
    expect(await tilesWith({ risk: null })).toEqual({ stop: null, target: '8.0% above the close', ratio: 'The target is 2.1 times as far as the stop.' });
    expect(await tilesWith({ reward: null })).toEqual({ stop: '3.6% below the close', target: null, ratio: 'The target is 2.1 times as far as the stop.' });
    expect((await tilesWith({ ratio: null })).ratio).toBeNull();
    // With no target handed on there is no line for it and none for the two, whatever else the row's levels hold.
    expect(await tilesWith({ reward: 8, ratio: 2.19 }, 'T2')).toEqual({ stop: '5.1% below the close', target: null, ratio: null });
    expect(await tilesWith({ close: null })).toEqual({ stop: null, target: null, ratio: 'The target is 2.1 times as far as the stop.' });
  });
  it('no line where the last step hands on no stop: a breakout, one waiting, one under the cost line, nothing yet, not judged', async () => {
    for (const name of ['T3', 'T4', 'T5', 'T6', 'T6b', 'T7', 'T8', 'T9', 'D4', 'D5', 'D6', 'D7', 'D8', 'splitInside', 'R9', 'B1', 'B2', 'B3', 'R1volume']) expect([name, (await drawn(name)).tiles]).toEqual([name, NONE]);
  });
  it('a Diversifier\'s stock whose sector the player already follows: the row holds both levels, and neither they nor their distances are said', async () => {
    const read = await readOfWorld(worldOf('D1', { docs: { ...otherPlan('plan-2', 'MSFT'), ...otherRow('MSFT') } }));
    const base = await inputsOf('D1');
    const p = pictureOf({ ...base, read });
    expect([base.door.row.levels.stop, base.door.row.levels.target, p.state, p.tiles, p.levels.stop.value, p.levels.target.value]).toEqual([91.646, 104, 'nothing_yet', NONE, null, null]);
    expect(JSON.stringify(p)).not.toMatch(/91\.646|\$91\.65|% (?:above|below) the close/);
  });
  it('tonight\'s close and both averages, each with its text, in every state that is drawn', async () => {
    expect((await drawn('T1')).latest).toEqual({ close: { value: 100.4, text: '$100.40' }, sma20: { value: expect.closeTo(97.55, 9), text: '$97.55' }, sma50: { value: expect.closeTo(93.05, 9), text: '$93.05' } });
    for (const name of ['T1', 'T7', 'D1', 'D4', 'splitInside', 'T1split']) {
      const p = await drawn(name);
      expect([p.latest.close.value, p.latest.sma20.value, p.latest.sma50.value]).toEqual([p.candles.days.at(-1).close, p.averages.at(-1).sma20, p.averages.at(-1).sma50]);
    }
  });
  it('the answer\'s word is the archetype\'s own, and the title the pattern\'s, only when one plays', async () => {
    const said = {};
    for (const name of ['T1', 'T3', 'T4', 'T7', 'D1', 'D5', 'splitInside', 'R1', 'R9', 'B1', 'B2', 'B3', 'R1volume']) { const p = await drawn(name); said[name] = [p.answerWord, p.title]; }
    expect(said).toEqual({
      T1: ['Found', 'Trend Follower, Pullback and Resume'], T3: ['Found', 'Trend Follower, Breakout'], T4: ['Waiting', 'Trend Follower, Pullback and Resume'], T7: ['Nothing yet', null],
      D1: ['Found', titleOf('first_close_above_average')], D5: ['Nothing yet', null], splitInside: ['Not judged', null],
      R1: ['Found', titleOf('failed_breakdown_reclaim')], R9: ['Found', titleOf('failed_breakdown_reclaim')], B1: ['Nothing yet', null], B2: ['Nothing yet', titleOf('failed_breakdown_reclaim')], B3: ['Nothing yet', titleOf('failed_breakdown_reclaim')],
      R1volume: ['Not judged', null],
    });
  });
});

describe('a split is never drawn as a move', () => {
  it('an exact split older than the pattern\'s window: the candles are continuous, said to be restated, and equal to the same stock with no split', async () => {
    for (const [split, plain] of [['T1split', 'T1'], ['D1split', 'D1'], ['R1split', 'R1']]) {
      const [a, b] = [await drawn(split), await drawn(plain)];
      expect([a.candles.restated, a.candles.splits]).toEqual([true, [{ date: OLD_DAY, ratio: 2, text: '2' }]]);
      const near = (x, y) => { for (const k of ['open', 'high', 'low', 'close', 'volume']) expect(x[k]).toBeCloseTo(y[k], 6); };
      a.candles.days.forEach((d, i) => near(d, b.candles.days[i]));
      a.averages.forEach((d, i) => expect(d.sma50).toBeCloseTo(b.averages[i].sma50, 6));
      expect([a.steps, a.levels, a.state]).toEqual([b.steps, b.levels, b.state]);
      // the planted control: undo the restating and the day of the split halves the price
      const raw = MADE_OF[split].bars.find((x) => x.date < OLD_DAY).close / MADE_OF[split].bars.find((x) => x.date === OLD_DAY).close;
      expect(raw).toBeGreaterThan(1.9);
    }
  });
  it('a split inside the scan\'s own window: not judged, drawn restated, and both moves over it withheld', async () => {
    const p = await drawn('splitInside');
    expect([p.candles.restated, p.fund.moves, p.fund.closes.length]).toEqual([true, { from: null, to: null, stock: null, fund: null, why: WHY.splitInWindow }, FUND_DAYS]);
    const closes = p.candles.days.map((d) => d.close);
    expect(Math.max(...closes.slice(1).map((c, i) => Math.abs(c / closes[i] - 1)))).toBeLessThan(0.01);
    expect(p.counts.low3.why).toBeNull();
  });
  it('a split across the last three lows: their lowest and its day are withheld', async () => {
    expect((await drawn('splitInLows')).counts.low3).toEqual({ value: null, text: null, day: null, why: WHY.splitInWindow });
    // the day of the split itself opens the three: nothing before it is in the count
    const on = '2026-12-17';
    const { stock } = await inputsOf('splitInLows');
    const w = continuousWindowOf({ symbol: 'AAPL', history: historyFrom('AAPL', MADE_OF.T1.bars, []), facts: stock.facts && worldOf('T1').docs[`dailyRiskFacts/${S}_AAPL`], night: S, size: WINDOW_SESSIONS });
    expect(drawnOf({ ...w, splits: [{ date: on, ratio: 2 }] }).counts.low3.why).toBeNull();
    expect(drawnOf({ ...w, splits: [{ date: '2026-12-18', ratio: 2 }] }).counts.low3.why).toBe(WHY.splitInWindow);
  });
  it('a split of the fund alone withholds the two moves and nothing else; its closes are continuous', async () => {
    const [a, b] = [await drawn('fundSplit'), await drawn('T1')];
    expect(a.fund).toMatchObject({ restated: true, why: null, moves: { stock: null, fund: null, why: WHY.splitInWindow } });
    a.fund.closes.forEach((c, i) => expect(c.close).toBeCloseTo(b.fund.closes[i].close, 6));
    expect({ ...a, fund: null }).toEqual({ ...b, fund: null });
  });
  it('a stock\'s split on the day both moves start from is not across them: that close is already after it. The next session\'s is', async () => {
    const { stock, fund } = await inputsOf('D1');
    const w = continuousWindowOf({ symbol: 'CSCO', history: stock.history, facts: stock.facts, night: S, size: WINDOW_SESSIONS });
    const movesWith = (date) => fundOf({ ...fund, night: S, stock: { ...w, splits: [{ date, ratio: 2 }] } }).moves;
    expect(w.bars[FUND_DAYS].date).toBe('2026-11-20');
    expect([movesWith('2026-11-20').why, movesWith('2026-11-20').stock.text]).toEqual([null, '+3.51%']);
    expect(movesWith('2026-11-23')).toEqual({ from: null, to: null, stock: null, fund: null, why: WHY.splitInWindow });
  });
  it('and a fund\'s split on that day is not across them either: its first close is already after it, and nothing drawn is restated', async () => {
    const { stock, fund } = await inputsOf('T1');
    const w = continuousWindowOf({ symbol: 'AAPL', history: stock.history, facts: stock.facts, night: S, size: WINDOW_SESSIONS });
    const fundWith = (date) => {
      const split = SPLITS.twoForOne(date);
      const made = { ...MADE_OF.T1, fund: keptBefore(MADE_OF.T1.fund, split), fundSplits: [split] };
      return fundOf({ symbol: 'XLK', history: historyFrom('XLK', made.fund, made.fundSplits), facts: docsOf(made)[`dailyRiskFacts/${S}_XLK`], night: S, stock: w });
    };
    const on = fundWith('2026-11-20');
    expect([on.why, on.restated, on.moves.why, on]).toEqual([null, false, null, fundOf({ ...fund, night: S, stock: w })]);
    const next = fundWith('2026-11-23');
    expect([next.why, next.restated, next.moves.why]).toEqual([null, true, WHY.splitInWindow]);
  });
  it('a split of a Diversifier\'s sector fund inside its 20 sessions stays "Not judged" (the addition\'s ruling 5), with the chart drawn', async () => {
    const p = await drawn('D1fundSplit');
    expect([p.state, p.pattern, p.steps, p.candles.days.length, p.candles.restated, p.fund.restated, p.fund.moves.why]).toEqual(['not_judged', null, [], CANDLE_DAYS, false, true, WHY.splitInWindow]);
    expect(p.line).toMatch(/^Not judged/);
  });
  it('a fund that cannot be drawn is left out by name and takes nothing with it', async () => {
    const [a, b] = [await drawn('fundGap'), await drawn('T1')];
    expect(a.fund).toEqual({ symbol: 'XLK', closes: [], base: null, restated: false, moves: { from: null, to: null, stock: null, fund: null, why: NO_PICTURE.missingBar }, why: NO_PICTURE.missingBar });
    expect({ ...a, fund: null }).toEqual({ ...b, fund: null });
    expect((await drawn('T1', { fund: { symbol: null, history: null, facts: null } })).fund.why).toBe(WHY.noSectorFund);
  });
  it('a split stored after the nightly check found none, or one the check found and the prices no longer hold: no picture is guessed', async () => {
    const base = await inputsOf('T1split');
    const gone = historyFrom('AAPL', MADE_OF.T1split.bars, []);
    expect(pictureOf({ ...base, stock: { ...base.stock, history: gone } }).reason).toBe(NO_PICTURE.splitsUnknown);
    const other = historyFrom('AAPL', MADE_OF.T1split.bars, [{ ...MADE_OF.T1split.splits[0], ratio: 3 }]);
    expect(pictureOf({ ...base, stock: { ...base.stock, history: other } }).reason).toBe(NO_PICTURE.splitsUnknown);
  });
  it.each([['two for one', 2, '2.000000/1.000000', '2'], ['21 for 20', 1.05, '21.000000/20.000000', '1.05'], ['one for two', 0.5, '1.000000/2.000000', '0.5']])('a split dated on a day with no session is restated like any other: %s', async (_what, ratio, text, said) => {
    const saturday = '2026-08-15';
    const split = { date: saturday, ratio, split: text };
    const base = await inputsOf('T1');
    const kept = MADE_OF.T1.bars.map((b) => (b.date < saturday ? { ...b, open: b.open * ratio, high: b.high * ratio, low: b.low * ratio, close: b.close * ratio, volume: b.volume / ratio } : b));
    const p = pictureOf({ ...base, stock: { ...base.stock, history: historyFrom('AAPL', kept, [split]) } });
    expect([p.candles.restated, p.candles.splits]).toEqual([true, [{ date: saturday, ratio, text: said }]]);
    const plain = pictureOf(base);
    p.averages.forEach((a, i) => expect(a.sma50).toBeCloseTo(plain.averages[i].sma50, 8));
  });
});

describe('equal to the stored row', () => {
  const FAMILY_READINGS = {
    tf1: ['tf1/close', 'tf1/volume', 'tf1/sma20', 'tf1/sma50', 'tf1/sma50_5ago', 'tf1/high20_prior', 'tf1/low20_prior', 'tf1/extension_guard', 'tf1/low3_min'],
    dv1: ['dv1/close', 'dv1/sma50', 'dv1/high20_prior', 'dv1/close_prior', 'dv1/sma50_prior', 'dv1/move20', 'dv1/fund_move20', 'dv1/fund_close', 'dv1/fund_close_20ago'],
    ct1: ['ct1/close', 'ct1/low', 'ct1/low20_prior', 'ct1/volume', 'ct1/sma20'],
  };
  it.each(['T1', 'T4', 'T8', 'T9', 'T1split', 'D1', 'D5', 'D8', 'D1split'])('%s: the last value of each drawn line is the row\'s number, exactly', async (name) => {
    const { door: { row } } = await inputsOf(name);
    const p = await drawn(name);
    const v = (n) => row.readings[`${p.family}/${n}`].value;
    expect([p.candles.days.at(-1).close, p.averages.at(-1).sma50, p.levels.high20.value]).toEqual([v('close'), v('sma50'), v('high20_prior')]);
    if (p.family === 'tf1') expect([p.candles.days.at(-1).volume, p.averages.at(-1).sma20, p.averages.at(-6).sma50, p.levels.low20.value, p.levels.extensionLimit.value, p.counts.low3.value]).toEqual([v('volume'), v('sma20'), v('sma50_5ago'), v('low20_prior'), v('extension_guard'), v('low3_min')]);
    else expect([p.fund.closes.at(-1).close, p.fund.base.close, p.candles.days.at(-2).close, p.averages.at(-2).sma50, p.fund.moves.stock.value, p.fund.moves.fund.value]).toEqual([v('fund_close'), v('fund_close_20ago'), v('close_prior'), v('sma50_prior'), v('move20'), v('fund_move20')]);
  });
  it.each(['R1', 'R2', 'R9', 'B1', 'B2', 'B3', 'R1split'])('%s: the last candle, the drawn low of the 20 sessions before and the 20-day average are the row\'s numbers, exactly', async (name) => {
    const { door: { row } } = await inputsOf(name);
    const p = await drawn(name);
    const [v, last] = [(n) => row.readings[`ct1/${n}`].value, p.candles.days.at(-1)];
    expect([last.close, last.low, last.volume, p.levels.low20.value, p.averages.at(-1).sma20]).toEqual([v('close'), v('low'), v('volume'), v('low20_prior'), v('sma20')]);
  });
  it('every reading of a Contrarian\'s row that a line of its own says is held to the drawn numbers', () => {
    const { steps, noTarget } = PLAY_THE_PATTERN.patterns.failed_breakdown_reclaim;
    const names = [...new Set([...JSON.stringify([steps, noTarget]).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))];
    // each place of the lines, by the reading it is from. The day is the night's own; the two levels and the rule's multiple are the
    // scan's alone, and so is the usual volume under the multiple said: the picture draws none of them
    const from = { low: 'ct1/low', floor: 'ct1/low20_prior', close: 'ct1/close', average_20: 'ct1/sma20', volume_multiple: 'ct1/volume' };
    expect(names.filter((n) => !Object.hasOwn(from, n)).sort()).toEqual(['day', 'stop', 'target', 'volume_floor']);
    expect(Object.values(from).sort()).toEqual([...FAMILY_READINGS.ct1].sort());
  });
  it.each(Object.entries(FAMILY_READINGS).flatMap(([f, names]) => names.map((n) => [f, n])))('%s: a row whose %s is not what the bars give has no picture, by name', async (family, reading) => {
    const base = await inputsOf(FOUND[family]);
    const row = structuredClone(base.door.row);
    row.readings[reading].value += 0.0001;
    expect(pictureOf({ ...base, door: { ...base.door, row } })).toEqual({ state: 'not_available', reason: NO_PICTURE.differsFromTheRow, night: S, labels: labelsOf(family) });
  });
  it('the comparison names each reading that differs, and one the row withholds is no difference', async () => {
    const { door: { row }, stock, fund } = await inputsOf('D1');
    const w = continuousWindowOf({ symbol: 'CSCO', history: stock.history, facts: stock.facts, night: S, size: WINDOW_SESSIONS });
    const at = (r) => differencesOf({ family: 'dv1', row: r, drawn: drawnOf(w), fund: fundOf({ ...fund, night: S, stock: w }) });
    const changed = structuredClone(row);
    for (const n of FAMILY_READINGS.dv1) changed.readings[n].value += 0.0001;
    expect([at(row), at(changed).sort()]).toEqual([[], [...FAMILY_READINGS.dv1].sort()]);
    for (const n of FAMILY_READINGS.dv1) changed.readings[n] = { value: null, why: 'x' };
    expect(at(changed)).toEqual([]);
  });
});

describe('the same inputs, the same answer', () => {
  const shuffled = (list) => list.map((x, i) => [(i * 7919) % 131, x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  it.each(['T1', 'T3', 'T1split', 'D1', 'R1', 'R1split', 'splitInside', 'unknown'])('%s: twice, and with every list the other way round or mixed', async (name) => {
    const base = await inputsOf(name);
    const first = pictureOf(base);
    expect(pictureOf(await inputsOf(name))).toEqual(first);
    const { symbol, bars, splits = [], fund, fundSplits = [] } = MADE_OF[name];
    for (const order of [(l) => [...l].reverse(), shuffled]) {
      const read = structuredClone(base.read);
      read.stocks[0].checks = order(read.stocks[0].checks);
      const mixed = {
        ...base, read, stock: { ...base.stock, history: historyFrom(symbol, order(bars), order(splits)) }, fund: { ...base.fund, history: historyFrom(base.fund.symbol, order(fund), order(fundSplits)) },
      };
      expect(JSON.stringify(pictureOf(mixed))).toBe(JSON.stringify(first));
    }
  });
  it('it changes nothing it is handed, and what it answers cannot be changed', async () => {
    const base = await inputsOf('T1');
    const before = JSON.stringify([base.read, base.door, base.stock.facts, base.cases]);
    const p = pictureOf(base);
    expect(JSON.stringify([base.read, base.door, base.stock.facts, base.cases])).toBe(before);
    const open = (v) => (v !== null && typeof v === 'object' ? [...(Object.isFrozen(v) ? [] : [v]), ...Object.values(v).flatMap(open)] : []);
    expect(open(p)).toEqual([]);
  });
});

describe('a setup the scan is following on this stock', () => {
  const at = async (open) => (await drawn('T1', { cases: { night: S, open, notFollowed: [], finished: [] } })).case;
  const moved = (kase, signalSession, over = {}) => ({ ...kase, signalSession, ...over });
  it('none: null. Found tonight, its fill not checked yet: no session run', async () => {
    expect(await at([])).toBeNull();
    expect(await at([caseDoc('T1')])).toEqual({ foundOn: S, filled: null, daysRun: 0 });
  });
  it('filled: the sessions it has been held, its entry day the first', async () => {
    const filled = caseDoc('T1', { stage: 'filled' });
    expect(await at([moved(filled, '2026-12-18')])).toEqual({ foundOn: '2026-12-18', filled: true, daysRun: 1 });
    expect(await at([moved(filled, '2026-12-14')])).toEqual({ foundOn: '2026-12-14', filled: true, daysRun: 5 });
  });
  it('more than one open at once: the one that has run longest, in any order', async () => {
    const [first, second, tonight] = [moved(caseDoc('T1', { stage: 'filled' }), '2026-12-14'), moved(caseDoc('T1', { stage: 'filled' }), '2026-12-16'), moved(caseDoc('T1'), S)];
    for (const open of [[first, second, tonight], [tonight, second, first], [second, tonight, first]]) expect(await at(open)).toEqual({ foundOn: '2026-12-14', filled: true, daysRun: 5 });
    // a filled one is running; an older one whose fill is still not checked is not
    const stuck = moved(caseDoc('T1'), '2026-12-10');
    for (const open of [[stuck, second], [second, stuck]]) expect(await at(open)).toEqual({ foundOn: '2026-12-16', filled: true, daysRun: 3 });
    for (const open of [[stuck, tonight], [tonight, stuck]]) expect((await at(open)).foundOn).toBe('2026-12-10');
  });
  it('one that has ended, or was not followed, is not being followed', async () => {
    const [ended, not] = [moved(caseDoc('T1', { stage: 'ended' }), '2026-12-14'), { ...moved(caseDoc('T1'), '2026-12-14'), followed: false, notFollowedWhy: 'gap_open' }];
    expect((await drawn('T1', { cases: { night: S, open: [], notFollowed: [not], finished: [ended] } })).case).toBeNull();
  });
  it('one found after the night is not there', async () => {
    expect(await at([moved(caseDoc('T1'), '2026-12-22')])).toBeNull();
  });
});

describe('the plan\'s marks go with it', () => {
  it('a price wrong-if, from the plan it was handed', async () => {
    const marksFrom = marksSourceOf({ plan: planOn('AAPL', { fields: { wrongIf: priceWrongIf() } }) });
    expect((await drawn('T1', { marksFrom })).plan.wrongIf).toEqual({ level: 92.37, text: '$92.37', direction: 'falls', setOn: '2026-12-11', why: null });
    expect(PLAYER).toBe('player-1');
  });
});
