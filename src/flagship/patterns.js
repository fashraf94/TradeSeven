// src/flagship/patterns.js
//
// WHAT A STOCK'S CHART SAYS IN THE MORNING: the patterns on it, and the lines a
// plan can lean on.
//
// A pattern is a short list of checks, made one after the other on the days that
// have closed. It is there when every check holds; the first one that does not
// hold ends it, and then nothing after it is judged. Each pattern belongs to one
// kind of plan: a bold one goes against something or runs ahead of it, a balanced
// one goes along with a trend, and a safe one has help from the stock's sector
// and from SPY.
//
// Three of them are the app's own, with the numbers it uses for a plan in Ideas
// (api/_utils/setupEvaluator and setupScan): Pullback and Resume, Back Above Its
// Average, Dip and Reclaim. They are rare on any one morning, so five simpler
// ones stand beside them, under names of their own.
//
// A pattern is a reason, never a promise. Nothing here says that it works.

/** Every pattern with the kind of plan it belongs to, in the order they are looked at: the rare and exact ones first. */
export const PATTERNS = Object.freeze({
  pullback: Object.freeze({ name: 'Pullback and Resume', style: 'balanced' }),
  reclaim: Object.freeze({ name: 'Back Above Its Average', style: 'balanced' }),
  climb: Object.freeze({ name: 'Steady Climb', style: 'balanced' }),
  dip: Object.freeze({ name: 'Dip and Reclaim', style: 'bold' }),
  newHigh: Object.freeze({ name: 'New High', style: 'bold' }),
  bounce: Object.freeze({ name: 'Bounce', style: 'bold' }),
  knock: Object.freeze({ name: 'Knocking at Its High', style: 'bold' }),
  threeUp: Object.freeze({ name: 'All Three Up', style: 'safe' }),
});
export const PATTERN_IDS = Object.freeze(Object.keys(PATTERNS));

/** The windows, in trading days. The first four are the app's own. */
const FAST = 20, SLOW = 50, RISING = 5, RANGE = 14, REACH = 20, DIP = 3, WEEK = 5;
/** How many closed days it takes to judge every pattern. */
export const DAYS_NEEDED = SLOW + RISING;
/** How far from its average a pullback may be, in 14 day ranges; and how much more than usual has to trade when it takes back a low. Both are the app's own. */
const STRETCHED = 2, BUSY = 1.2;
/** In normal days: a hard fall, a real turn up from a low, and right under a high. */
const HARD_FALL = 3, TURN = 0.5, CLOSE_TO = 0.5;
/** A high has to have stood this many days before going through it means something, and it stays news for as many closes. */
const OLD_ENOUGH = 3, FRESH = 3;

const isPrice = (n) => Number.isFinite(n) && n > 0;
const whole = (d) => !!d && [d.open, d.high, d.low, d.close].every(isPrice);
/** To a hundredth of a cent, as the app rounds its averages: a price that is even with one has to read as even. */
const exact = (n) => Math.round(n * 1e4) / 1e4;
const average = (list, of) => exact(list.reduce((sum, d) => sum + of(d), 0) / list.length);
const close = (d) => d.close;
/** The day with the highest high, or the lowest low. Of two that are even the later one counts. */
const highest = (days) => days.reduce((best, d) => (d.high >= best.high ? d : best));
const lowest = (days) => days.reduce((best, d) => (d.low <= best.low ? d : best));
const lineAt = (day, side) => ({ price: day[side], date: day.date });
/** How many times its usual number of shares changed hands on the day at `at`; null when that is not known. */
const tradedOn = (list, at) => { const before = list.slice(at - REACH, at); return [...before, list[at]].every((d) => d.volume > 0) ? list[at].volume / average(before, (d) => d.volume) : null; };
/**
 * The newest first close over an old high, among the last closes: the day, its close, that high with its age, and how much
 * was traded. It has to be the highest price of the 20 days before too, so a stock that only comes back is none. Null when
 * there was none.
 */
function breakOf(list) {
  for (let at = list.length - 1; at >= list.length - FRESH; at -= 1) {
    const top = highest(list.slice(at - REACH, at - OLD_ENOUGH)), { date, close: c } = list[at];
    if (c >= highest(list.slice(at - REACH, at)).high && list[at - 1].close < top.high) return { date, close: c, high: lineAt(top, 'high'), age: at - list.indexOf(top), traded: tradedOn(list, at) };
  }
  return null;
}

/**
 * The numbers of a chart, from its closed days, oldest first: { date, open, high, low, close, volume }. Null when there
 * are too few of them, or when one of them lacks a price.
 */
export function readDays(days) {
  const list = (days || []).slice(-DAYS_NEEDED);
  if (list.length < DAYS_NEEDED || !list.every(whole)) return null;
  const n = list.length, last = list[n - 1], back = (from, to = 0) => list.slice(n - from, n - to), before = back(REACH + 1, 1);
  const ranges = back(RANGE).map((d, k) => { const was = list[n - RANGE + k - 1].close; return Math.max(d.high - d.low, Math.abs(d.high - was), Math.abs(d.low - was)); });
  const ceiling = highest(before), bottom = lowest(back(DIP));
  return {
    last: last.date, close: last.close, before: list[n - 2].close, dayBefore: list[n - 2].date,
    fast: average(back(FAST), close), slow: average(back(SLOW), close), slowThen: average(back(SLOW + RISING, RISING), close), slowBefore: average(back(SLOW + 1, 1), close),
    range: average(ranges, (r) => r),
    /** Its highest and lowest price of the 20 days before the last one, and how many days ago that high was made. */
    ceiling: lineAt(ceiling, 'high'), floor: lineAt(lowest(before), 'low'), ceilingAge: n - 1 - list.indexOf(ceiling),
    /** The same with the last day in it, and the lows of the last day, the last three and the last five. */
    high: lineAt(highest(back(REACH)), 'high'), low: lineAt(lowest(back(REACH)), 'low'),
    low1: lineAt(last, 'low'), low3: lineAt(bottom, 'low'), low5: lineAt(lowest(back(WEEK)), 'low'), low5Before: lineAt(lowest(back(2 * WEEK, WEEK)), 'low'),
    /** The highest price of the 20 days that ended with the low of the last three: what it fell from. */
    peak: lineAt(highest(list.slice(0, list.indexOf(bottom) + 1).slice(-REACH)), 'high'),
    /** How much was traded on the last day against a usual one, and the break of an old high, if there was one in the last days. */
    traded: tradedOn(list, n - 1), broke: breakOf(list),
    /** How far it went up and down from the last close on each of the last 20 days, in percent: what a plan's prices are held against. */
    swings: back(REACH).map((d, k) => { const was = list[n - REACH + k - 1].close; return { up: (d.high / was - 1) * 100, down: (d.low / was - 1) * 100 }; }),
    /** The closes of the last day and of 20 days before it, by date. */
    then: { date: list[n - 1 - REACH].date, close: list[n - 1 - REACH].close },
  };
}

/** What a helper (SPY, or the fund of the stock's sector) did on the stock's last 20 days: where it closed, its average, and its move. Null when it lacks one of them. */
function readHelper(helper, { last, then }) {
  const days = helper?.days || [], at = (date) => days.findIndex((d) => d.date === date), start = at(then.date), list = days.slice(start, at(last) + 1), end = list[list.length - 1];
  if (start < 0 || list.length <= REACH || !list.every(whole)) return null;
  return { symbol: helper.symbol, close: end.close, fast: average(list.slice(-FAST), close), move: end.close / list[0].close - 1 };
}

/** What a check found: whether it holds (null = not known), the day it is about, and the numbers it compared. */
const found = (holds, day, numbers) => ({ holds, day, ...numbers });
const above = (a, b, day, more) => found(a > b, day, { a, b, ...more });

/** The checks of each pattern by name, in order. `f` is readDays' answer, `usual` a normal day in dollars, `fund` and `spy` the two helpers. */
const CHECKS = {
  pullback: {
    trend: (f) => above(f.fast, f.slow, f.last),
    rising: (f) => above(f.slow, f.slowThen, f.last),
    dipped: (f) => found(f.low3.price <= f.fast, f.low3.date, { a: f.low3.price, b: f.fast }),
    resumed: (f) => above(f.close, f.fast, f.last),
    notStretched: (f) => { const limit = exact(f.fast + STRETCHED * f.range); return found(f.close <= limit, f.last, { a: f.close, b: limit }); },
  },
  reclaim: {
    wasUnder: (f) => found(f.before <= f.slowBefore, f.dayBefore, { a: f.before, b: f.slowBefore }),
    closedOver: (f) => above(f.close, f.slow, f.last),
    beatsSector: (f, { fund }) => { const move = f.close / f.then.close - 1; return found(fund ? move > fund.move : null, f.last, { a: move, b: fund?.move ?? null, helper: fund?.symbol ?? null, since: f.then.date }); },
  },
  climb: {
    trend: (f) => above(f.fast, f.slow, f.last),
    resumed: (f) => above(f.close, f.fast, f.last),
    higherLows: (f) => above(f.low5.price, f.low5Before.price, f.low5.date),
  },
  dip: {
    brokeFloor: (f) => found(f.low1.price < f.floor.price, f.last, { a: f.low1.price, b: f.floor.price, since: f.floor.date }),
    closedOverFloor: (f) => above(f.close, f.floor.price, f.last),
    busy: (f) => found(f.traded === null ? null : f.traded >= BUSY, f.last, { a: f.traded, b: BUSY }),
  },
  newHigh: {
    oldHigh: (f) => found(!!f.broke, f.broke?.high.date ?? f.ceiling.date, { a: f.broke?.high.price ?? f.ceiling.price, b: f.broke?.age ?? f.ceilingAge }),
    brokeOut: (f) => found(true, f.broke.date, { a: f.broke.close, b: f.broke.high.price }),
    busier: (f) => found(f.broke.traded === null ? null : f.broke.traded >= 1, f.broke.date, { a: f.broke.traded, b: 1 }),
    stillAbove: (f) => found(f.close >= f.broke.high.price, f.last, { a: f.close, b: f.broke.high.price }),
  },
  bounce: {
    fell: (f, { usual }) => found(f.peak.price - f.low3.price >= HARD_FALL * usual, f.peak.date, { a: f.peak.price, b: (f.peak.price - f.low3.price) / usual, needs: HARD_FALL }),
    foundLow: (f) => found(f.low3.price <= f.low.price, f.low3.date, { a: f.low3.price, b: f.low.price }),
    turnedUp: (f, { usual }) => found(f.close - f.low3.price >= TURN * usual && f.close > f.before, f.last, { a: f.close, b: f.low3.price }),
  },
  knock: {
    highToBeat: (f) => found(f.ceilingAge > OLD_ENOUGH, f.ceiling.date, { a: f.ceiling.price, b: f.ceilingAge }),
    justUnder: (f, { usual }) => found(f.close < f.ceiling.price && f.ceiling.price - f.close <= CLOSE_TO * usual, f.last, { a: f.close, b: f.ceiling.price }),
    higherLows: (f) => above(f.low5.price, f.low5Before.price, f.low5.date),
  },
  threeUp: {
    stockUp: (f) => above(f.close, f.fast, f.last),
    sectorUp: (f, { fund }) => found(fund ? fund.close > fund.fast : null, f.last, { a: fund?.close ?? null, b: fund?.fast ?? null, helper: fund?.symbol ?? null }),
    spyUp: (f, { spy }) => found(spy ? spy.close > spy.fast : null, f.last, { a: spy?.close ?? null, b: spy?.fast ?? null, helper: spy?.symbol ?? null }),
  },
};
/** The names of a pattern's checks, in order. */
export const checksOf = (id) => Object.keys(CHECKS[id]);

/** How bold a plan can be, from careful to daring. */
const DIAL = ['safe', 'balanced', 'bold'];
const levelOf = (id) => DIAL.indexOf(PATTERNS[id].style);
/** A coach's own patterns first, in the order it likes them, then the others. */
const likes = (own) => (id) => (own.includes(id) ? own.indexOf(id) : own.length + PATTERN_IDS.indexOf(id));
/**
 * The plan a coach writes for a stock in the morning: how bold, and the pattern it rests on. Its push says which of the
 * patterns on the chart it goes for: a careful one takes the safest, a hard one the boldest, and neither goes further
 * than one step from itself. In the middle it takes the one it likes best, and is bold only for a pattern of its own.
 * Where nothing is there for it the push alone decides, and the pattern is null.
 * @param {Object} o
 * @param {string[]} o.there  the patterns on the stock's chart (readChart)
 * @param {'safe'|'balanced'|'bold'} o.push  the style of the coach's push (rules.js STYLE_BY_PUSH)
 * @param {readonly string[]} o.own  the patterns this coach looks for, the one it likes best first (coaches.js)
 */
export function writePlan({ there, push, own }) {
  const middle = push === 'balanced', most = push === 'bold' ? -1 : 1, liked = likes(own);
  const open = there.filter((id) => (middle ? levelOf(id) < 2 || own.includes(id) : Math.abs(levelOf(id) - DIAL.indexOf(push)) < 2));
  const [pattern] = open.sort((a, b) => (middle ? 0 : (levelOf(a) - levelOf(b)) * most) || liked(a) - liked(b));
  return pattern ? { style: PATTERNS[pattern].style, pattern } : { style: push, pattern: null };
}
/** The pattern a plan of a style can rest on: of those of its kind on the chart the one the coach likes best. Null when there is none. */
export const patternFor = (style, { there, own = [] }) => there.filter((id) => PATTERNS[id].style === style).sort((a, b) => likes(own)(a) - likes(own)(b))[0] ?? null;

/** One pattern on a chart: every check up to the first that does not hold. It is there when all of them do. */
function judge(id, facts, helpers) {
  const made = [];
  for (const [name, look] of Object.entries(CHECKS[id])) { made.push({ id: name, ...look(facts, helpers) }); if (made[made.length - 1].holds !== true) return { id, ...PATTERNS[id], there: false, checks: made }; }
  return { id, ...PATTERNS[id], there: true, checks: made };
}

/**
 * A chart in the morning, read from the days that have closed.
 * @param {Object} o
 * @param {Array} o.days           the stock's daily candles, oldest first
 * @param {number} o.normalDayPct  how far it moves on a normal day, in percent
 * @param {{ symbol: string, days: Array }|null} [o.fund]  the fund of its sector
 * @param {{ symbol: string, days: Array }|null} [o.spy]   the market
 * @returns {{ facts: Object, patterns: Object<string, Object>, there: string[] }|null} null = too few days to say anything
 */
export function readChart({ days, normalDayPct, fund = null, spy = null }) {
  const facts = readDays(days);
  if (!facts || !isPrice(normalDayPct)) return null;
  const helpers = { usual: (facts.close * normalDayPct) / 100, fund: readHelper(fund, facts), spy: readHelper(spy, facts) };
  const patterns = Object.fromEntries(PATTERN_IDS.map((id) => [id, judge(id, facts, helpers)]));
  return { facts, patterns, there: PATTERN_IDS.filter((id) => patterns[id].there) };
}
