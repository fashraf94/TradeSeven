// src/components/CommandCenter/hub/planChartModel.js
//
// The plan page, session 1 — THE ONE DRAWING FILE (the go of 23 Dec 2026, answer 4). It turns the picture's prices and days into places on
// a chart, and it is the only file of the page that does arithmetic on them. Three bounds, each held by a test (planChartModel.test.js):
//   (a) it returns positions, sizes and colours (as the names of tokens) and nothing else: no words, and nothing it works out is ever
//       printed, spoken or put in a label;
//   (b) it never decides a fact: whether a step holds is the step's `holds`, and the day a step marks is the step's `day`;
//   (c) every number a player reads is a `text` or a sentence of the answer's, drawn by sections/PlanChart.jsx as it was sent.
// Across, the chart is WIDE units whatever its width on screen, so nothing has to be measured; down, one unit is one pixel.
// Pure: no React, clock, storage or read.

export const WIDE = 1000;

/** What a chart takes on each layout, in pixels: its height, the room for the price tags, a tag's height (and one of two lines'), the volume's strip. */
const ROOM = /* @__PURE__ */ Object.freeze({
  wide: /* @__PURE__ */ Object.freeze({ height: 392, gutter: 162, tag: 22, two: 34, volume: 42, ahead: 13, over: 26 }),
  phone: /* @__PURE__ */ Object.freeze({ height: 300, gutter: 104, tag: 19, two: 30, volume: 30, ahead: 9, over: 22 }),
});
/** Room over the prices: for a day's tag, and without one. And under them for the months. */
const OVER = 34;
const BARE = 14;
const UNDER = 24;

/** A price of more letters than these takes the tags' column this much wider for each one. */
const LETTERS = 7;
const LETTER = 7;

const round = (v) => Math.round(v * 100) / 100;

/** What each step this screen knows adds to its ring: the averages it is about, the stretch of days it covers, the way to the target. */
const DRAWN_FOR = /* @__PURE__ */ Object.freeze({
  regime_stack: { sma20: true, sma50: true },
  slow_rising: { sma50: true },
  pullback_touch: { sma20: true },
  pullback_close: { sma20: true },
  prior_close_at_or_under_average: { sma50: true },
  close_above_average: { sma50: true },
  ahead_of_sector_fund: { span: true, beside: true },
  levels: { levels: true },
});
/** A step it has never heard of gets the ring on its day and nothing else. */
export const drawnFor = (check) => (Object.hasOwn(DRAWN_FOR, check) ? DRAWN_FOR[check] : {});

/** A line through the first `count` of `points`; a day without a value leaves a gap. */
export function lineOf(points, count = points.length) {
  let pen = 'M';
  let path = '';
  for (const point of points.slice(0, count)) {
    if (point === null) pen = 'M';
    else { path += `${pen}${point[0]} ${point[1]}`; pen = 'L'; }
  }
  return path;
}

/** The place on the chart of the day a date names, or -1. */
export const placeOf = (days, date) => (date ? days.findIndex((day) => day.date === date) : -1);

/**
 * The picture's chart as places. At rest: the closes, the levels and the plan's own line. In the play: the candles and their volume. In the
 * Technical tab: the candles, and every level there is. The scale is set once from everything the chart will hold, so nothing already
 * drawn moves as the days go on or as a group of levels is switched.
 */
export function chartOf(picture, { phone = false, playing = false, technical = false } = {}) {
  const { days } = picture.candles;
  const room = phone ? ROOM.phone : ROOM.wide;
  const averages = picture.averages ?? [];
  const level = (one) => picture.levels?.[one]?.value ?? null;
  const [stop, target] = [level('stop'), level('target')];
  const wrong = playing ? null : picture.plan?.wrongIf?.level ?? null;
  // The plan's date has a place on the chart only while it lies ahead of the last day: a day that has come is not drawn as one to come.
  const candles = playing || technical;
  const test = candles ? null : picture.plan?.wrongIfDate?.date ?? null;
  const due = test !== null && test > days[days.length - 1].date ? test : null;
  const beside = technical ? ['stop', 'target', 'high20', 'low20'] : ['stop', 'target'];
  const texts = [...beside.map((one) => picture.levels?.[one]), ...Object.values(picture.latest ?? {})].map((one) => one?.text?.length ?? 0);
  const letters = Math.max(LETTERS, ...texts);

  const scaled = [
    ...days.flatMap((day) => (candles ? [day.high, day.low] : [day.close])),
    ...averages.flatMap((day) => (candles ? [day.sma20, day.sma50] : [day.sma50])),
    stop, target, wrong,
  ].filter((v) => typeof v === 'number');
  const [high, low] = [Math.max(...scaled), Math.min(...scaled)];
  const spare = (high - low) * 0.05 || 1;
  const top = candles || due !== null ? OVER : BARE;
  const floor = room.height - UNDER - (candles ? room.volume + 6 : room.over);
  const y = (v) => round(top + ((high + spare - v) / (high - low + 2 * spare)) * (floor - top));

  const step = WIDE / (days.length + (stop !== null || target !== null || due !== null ? room.ahead : 1));
  const x = (at) => round((at + 0.5) * step);
  // A stored day may have no volume: then it has no bar.
  const busiest = Math.max(...days.map((day) => day.volume ?? 0), 1);
  const last = days.length - 1;
  const [from, to] = [placeOf(days, picture.fund?.moves?.from), placeOf(days, picture.fund?.moves?.to)];
  const peak = placeOf(days, picture.levels?.high20?.day);
  /** The highest or the lowest of the last sessions, from the day it was set. Its price is one of the candles', so the scale holds it. */
  const reach = (one) => {
    const at = placeOf(days, picture.levels?.[one]?.day);
    return at >= 0 && level(one) !== null ? { x: x(at), y: y(level(one)) } : null;
  };

  return {
    height: room.height,
    gutter: room.gutter + (letters - LETTERS) * LETTER,
    tag: room.tag,
    two: room.two,
    top,
    floor,
    foot: room.height - UNDER,
    step: round(step),
    body: round(step * 0.64),
    candles: days.map((day, at) => {
      const [upper, lower] = [y(Math.max(day.open, day.close)), y(Math.min(day.open, day.close))];
      const tall = round(((day.volume ?? 0) / busiest) * room.volume);
      return {
        x: x(at), high: y(day.high), low: y(day.low), top: upper, tall: round(Math.max(1.5, lower - upper)), tone: day.close >= day.open ? 'pos' : 'neg',
        volume: { top: round(room.height - UNDER - tall), tall },
      };
    }),
    closes: days.map((day, at) => [x(at), y(day.close)]),
    sma20: averages.map((day, at) => (typeof day.sma20 === 'number' ? [x(at), y(day.sma20)] : null)),
    sma50: averages.map((day, at) => (typeof day.sma50 === 'number' ? [x(at), y(day.sma50)] : null)),
    /** The first day of each month on the chart after the first. */
    months: days.flatMap((day, at) => (at > 0 && day.date.slice(0, 7) !== days[at - 1].date.slice(0, 7) ? [{ at, x: round(x(at) - step / 2) }] : [])),
    close: { x: x(last), y: y(days[last].close) },
    stop: stop === null ? null : y(stop),
    target: target === null ? null : y(target),
    wrong: wrong === null ? null : y(wrong),
    due: due === null ? null : WIDE - 2,
    span: from >= 0 && to >= 0 ? { from: x(from), to: x(to), y: floor } : null,
    // The way to the target starts at the 20-session high only when the target is that high: a Contrarian's is its 20-day average.
    peak: peak >= 0 && target !== null && target === level('high20') ? { x: x(peak), y: y(target) } : null,
    ...(technical ? { high20: reach('high20'), low20: reach('low20') } : null),
  };
}

/** Which levels there are, from the highest place on the chart to the lowest: their names in the answer, and no number. */
export function levelsInOrder(picture) {
  const { levels, latest, plan } = picture;
  const found = [
    ['target', levels?.target?.value], ['stop', levels?.stop?.value], ['close', latest?.close?.value], ['sma20', latest?.sma20?.value], ['sma50', latest?.sma50?.value],
    ['high20', levels?.high20?.value], ['low20', levels?.low20?.value], ['wrong', plan?.wrongIf?.level],
  ].filter(([, value]) => typeof value === 'number');
  return found.sort((a, b) => b[1] - a[1]).map(([one]) => one);
}

/** The ring a step puts on the chart, from its own `day` and `holds`: none without a day on the chart. */
export function markOf(chart, days, step) {
  const at = placeOf(days, step?.day);
  if (at < 0) return null;
  const candle = chart.candles[at];
  const over = candle.high - 44 >= chart.top - 14;
  return {
    at, x: candle.x, top: round(candle.high - 6), tall: round(candle.low - candle.high + 12),
    badge: round(over ? candle.high - 24 : candle.low + 24),
    ...(step.holds === true ? { tone: 'gold', full: true } : { tone: step.holds === false ? 'neg' : 'ink2', full: false }),
  };
}

/** The price tags beside the chart, in the chart's own order and never one over another. `tags`: `{ key, y, two }`, `two` for one of two lines. */
export function tagsOf(chart, tags) {
  const tallOf = (tag) => (tag.two ? chart.two : chart.tag);
  const placed = tags.filter((tag) => tag.y !== null).sort((a, b) => a.y - b.y).map((tag) => ({ ...tag, tall: tallOf(tag), top: tag.y - tallOf(tag) / 2 }));
  for (let i = 1; i < placed.length; i += 1) placed[i].top = Math.max(placed[i].top, placed[i - 1].top + placed[i - 1].tall + 3);
  let under = chart.foot + UNDER / 2;
  for (let i = placed.length - 1; i >= 0; i -= 1) { placed[i].top = round(Math.min(placed[i].top, under - placed[i].tall)); under = placed[i].top - 3; }
  return placed;
}

const BESIDE = /* @__PURE__ */ Object.freeze({ height: 58, edge: 7 });
/** The stock beside its sector fund over the step's own days, both from one starting point; null without the fund's closes or its first day. */
export function besideOf(picture) {
  const { fund, candles: { days } } = picture;
  if (!fund?.base || !(fund.closes?.length > 0)) return null;
  const closeOn = (date) => days[placeOf(days, date)]?.close;
  const first = closeOn(fund.base.date);
  const stock = [0, ...fund.closes.map((day) => closeOn(day.date) / first - 1)];
  const other = [0, ...fund.closes.map((day) => day.close / fund.base.close - 1)];
  if ([...stock, ...other].some((v) => !Number.isFinite(v))) return null;
  const [high, low] = [Math.max(...stock, ...other), Math.min(...stock, ...other)];
  const y = (v) => round(BESIDE.edge + ((high - v) / (high - low || 1)) * (BESIDE.height - 2 * BESIDE.edge));
  const across = (values) => values.map((v, at) => [round((at / (values.length - 1)) * WIDE), y(v)]);
  const [a, b] = [y(stock[stock.length - 1]), y(other[other.length - 1])];
  // The two names never sit on each other: the lower one moves down, or the upper one up at the foot.
  const middle = (a + b) / 2;
  const apart = Math.abs(a - b) >= 14 ? [a, b] : [a <= b ? middle - 7 : middle + 7, a <= b ? middle + 7 : middle - 7];
  return { height: BESIDE.height, start: y(0), stock: lineOf(across(stock)), fund: lineOf(across(other)), names: { stock: round(apart[0]), fund: round(apart[1]) } };
}
