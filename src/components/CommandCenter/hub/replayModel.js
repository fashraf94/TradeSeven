// src/components/CommandCenter/hub/replayModel.js
//
// Monitoring in tabs, the replay — WHAT ITS THREE VIEWS SAY, AND WHAT PLAYS WHEN, from the replay as the server sent it
// (the plan page's picture folder, replay.js). The first night's picture, the days since, tonight's numbers and the levels against tonight's close are the
// server's, with their distances and their text. What this file works out itself is only what the go allows (ruling 7 of the prompt's 5.3, and
// ruling 5 of Dec 27, 2026):
//   - which day a target was first reached or a stop first broken, and the best close since the follow, from the closes that were sent, by the
//     server's own comparison: only a close counts; at or over the target is reached, under the stop is broken, on the stop is not;
//   - whether one sent number is over another: the marks beside "then" and "now", and an uptrend, which is all three of them.
// No average, stop or target is ever worked out here. No archetype is named: what a pattern is about is read off its own code and its steps'.
// Pure: no React, clock, storage or read.

import { formatHubMarketDate } from './activityDates';
import { PLANS_HUB_COPY as PLANS } from './hubCopy';
import { MONITOR_COPY as M } from './monitorCopy';
import { shortDay } from './monitorModel';

const say = (text, lead = null) => ({ lead, text });
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const FAST = 20;
const SLOW = 50;

// ── two small functions over what was sent ──────────────────────────────────

/** Each mark a pattern's trend is read by: `{ id, holds }`, `holds` null when one of its two numbers is not there. By the pattern's code. */
export function marksOf(pattern, { close, fast, slow, slowBefore }) {
  const over = (a, b) => (isNumber(a) && isNumber(b) ? a > b : null);
  if (pattern === 'pullback_resume' || pattern === 'breakout') return [{ id: 'aboveFast', holds: over(close, fast) }, { id: 'fastOver', holds: over(fast, slow) }, { id: 'rising', holds: over(slow, slowBefore) }];
  return pattern === 'first_close_above_average' ? [{ id: 'aboveSlow', holds: over(close, slow) }] : [];
}
/** An uptrend is all three marks of a pattern that has three. */
export const isUptrend = (marks) => marks.length === 3 && marks.every((mark) => mark.holds === true);

/** The day of the first close that `fits`, or null. */
export const firstDayOf = (closes, fits) => closes.find((day) => fits(day.close))?.date ?? null;
/** The best close, or null for none; the first of two that are the same. */
export const bestCloseOf = (closes) => closes.reduce((best, day) => (best === null || day.close > best.close ? day : best), null);

/**
 * How far a level is from a close, as a percent of the close, by the server's own rule (its sizeText; the examples' own test holds the two together): one decimal,
 * rounded half up; two when one would read 0.0; null at the close itself, and for a distance two decimals cannot say.
 */
export function awayOf(level, close) {
  const units = (v) => BigInt(Math.round(v * 1e8));
  const [part, whole] = [units(Math.abs(level - close)), units(close)];
  if (part <= 0n || whole <= 0n) return null;
  const at = (places) => (part * 10n ** BigInt(2 + places) * 2n + whole) / (whole * 2n);
  if (at(1) > 0n) return `${at(1) / 10n}.${at(1) % 10n}%`;
  return at(2) > 0n ? `0.${String(at(2)).padStart(2, '0')}%` : null;
}
/** A distance worth a sentence: one that reads 0.0% is left out with the sentence it stands in. */
const far = (away) => (away && away !== '0.0%' ? away : null);

// ── the days, joined ────────────────────────────────────────────────────────

/** The archetype's name out of a title the server wrote ("Trend Follower, Pullback and Resume"), or null. */
export const archetypeNameOf = (title) => title?.split(',')[0].trim() || null;

/** The night's own number for a step the chart rings: which of the candle's prices the step is about, by the step's check. */
const RING = { pullback_touch: 'low', pullback_close: 'close', prior_close_at_or_under_average: 'close', close_above_average: 'close' };
/** How much of the first stretch is on the chart when a step lights that is about the whole of it, and not about one day. */
const PACE = { regime_stack: 0.5, slow_rising: 0.68 };

/** Why the first night has no picture, in the approved words or the drafts. Every reason without a line of its own says the same. */
const noThenLineOf = (why) => ({ row_not_kept: M.replay.notKept, split_since: M.replay.split, too_long_ago: M.replay.tooFar, night_not_finished: M.replay.thenNotReady }[why] ?? M.replay.thenNotShown);

/**
 * The replay, made ready once for as long as it is the same one.
 * @param {object} p.replay        what the server sent (services/directionPlansService.js readPatternReplay)
 * @param {object|null} p.price    the panel's price: how the stock moved since the follow
 * @param {object|null} p.pattern  the panel's `pattern.now`: how far the pattern holds tonight, and the first step that does not
 * @param {string|null} p.followed the day the player followed the plan, or null when the calendar was not read
 * @param {string} p.stock         the stock's short name
 */
export function replayOf({ replay, price, pattern, followed, stock }) {
  const { then, since, now } = replay;
  const { picture } = then;
  const before = picture?.candles.days ?? [];
  // The days since start with the follow's own night, which the first night's picture holds already.
  const after = (since.days ?? []).filter((day) => !picture || day.date > then.night);
  const days = [...before, ...after];
  const follow = picture ? before.length - 1 : after.length > 0 ? 0 : -1;
  // What a close since the follow did: the follow's own night is not one of them.
  const closes = (since.days ?? []).filter((day) => day.date > then.night);
  const steps = (picture?.steps ?? []).map((step) => ({
    number: step.number, check: step.check, heading: step.heading, holds: step.holds, line: step.line, at: days.findIndex((day) => day.date === step.day), ring: RING[step.check] ?? null, pace: PACE[step.check] ?? null,
  }));
  const isTrend = marksOf(picture?.pattern, {}).length === 3;
  const marksThen = picture ? marksOf(picture.pattern, { close: picture.latest.close.value, fast: picture.latest.sma20.value, slow: picture.latest.sma50.value, slowBefore: picture.averages.at(-6)?.sma50 }) : [];
  const marksNow = marksOf(picture?.pattern, { close: now.close.value, fast: now.sma20.value, slow: now.sma50.value, slowBefore: now.sma50_5ago.value });
  // The replay is by the archetype the plan was followed with, whose name stands only in that night's title: tonight's may be another.
  const name = archetypeNameOf(picture?.title);
  const best = bestCloseOf(closes);
  const model = {
    stock, name, title: name === null ? M.replay.open : M.replay.title(name), labels: replay.labels,
    night: then.night, tonight: now.night, days, follow, averages: picture?.averages ?? [], steps, through: picture ? picture.through ?? steps.length : 0,
    hasThen: Boolean(picture), isTrend, marksThen, marksNow, now, picture, price, pattern,
    why: picture ? null : noThenLineOf(then.why),
    // Without tonight's numbers: the split that keeps them from being read against each other, or that they could not be read.
    noNumbers: isNumber(now.close.value) ? null : then.why === 'split_since' ? M.replay.split : M.replay.tonightNotRead,
    // The chart's mark where the price line starts: the follow, or the first close when that is another day, or the follow's day is not known.
    start: followed === then.night ? { word: M.replay.followed, day: shortDay(then.night) } : { word: M.replay.firstClose(shortDay(then.night)), day: null },
    // A close no better than tonight's is not news beside tonight's distance.
    best: best && isNumber(now.close.value) && best.close > now.close.value ? best : null,
    reachedOn: isNumber(now.target.value) ? firstDayOf(closes, (close) => close >= now.target.value) : null,
    brokenOn: isNumber(now.stop.value) ? firstDayOf(closes, (close) => close < now.stop.value) : null,
    levels: [],
  };
  const levels = levelsOf(model, replay);
  return { ...model, levels, first: levels.find((level) => level.number === 1)?.code ?? levels[0]?.code ?? null };
}

// ── when the player followed ────────────────────────────────────────────────

/** The first view's sentence: the lit step with the server's own line, or, before the first one, what the chart is of. */
export function thenLinesOf(model, step) {
  const one = model.steps[step] ?? null;
  if (one) return [say(one.line, `${one.heading}.`)];
  return model.name === null ? [] : [say(M.replay.asOf(model.name, formatHubMarketDate(model.night)))];
}

// ── next hurdles ────────────────────────────────────────────────────────────

/** A level's name in the list of the third view; the short one stands on a phone. */
export function levelNameOf(code, stock, isShort) {
  const names = {
    target: [PLANS.chart.target], stop: [PLANS.chart.stop], high20: [PLANS.chart.high(FAST), M.replay.short.high], report: [M.mind.report(stock), M.replay.short.report],
    sma20: [PLANS.chart.average(FAST), M.replay.short.average(FAST)], sma50: [PLANS.chart.average(SLOW), M.replay.short.average(SLOW)],
  }[code];
  return names[isShort ? names.length - 1 : 0];
}

/** At most this many levels stand beside the price and the report. */
const MOST = 4;

/** What a level ahead of the price says. `at` is its place among them. */
function aheadLinesOf(level, at, { isTrend, marksNow, best, reachedOn, now }) {
  const away = far(level.away);
  if (level.code === 'sma20' || level.code === 'sma50') {
    const length = level.code === 'sma20' ? FAST : SLOW;
    const line = at === 0 ? M.replay.level.firstBack : M.replay.level.thenBack;
    // The close over its fast average is an uptrend again only when the fast one is over the slow one, and the slow one rises.
    const [, fastOver, rising] = marksNow;
    const then = isTrend && level.code === 'sma20' && fastOver?.holds === true && rising.holds !== null ? (rising.holds ? M.replay.uptrendAgain : M.replay.mustRise(SLOW)) : null;
    return [say(away && M.replay.above(away), line(length, level.text)), say(then)];
  }
  const distance = away && M.replay.aboveClose(away);
  if (level.code === 'high20') return [say(distance, M.replay.level.high(FAST, level.text))];
  const within = best && reachedOn === null ? awayOf(now.target.value, best.close) : null;
  return [say(distance, M.replay.level.target(level.text)), say(within && M.replay.cameWithin(within, formatHubMarketDate(best.date)))];
}
/** What a level under the price says: what the price stands on. */
function underLinesOf(level, { isTrend }) {
  const away = far(level.away);
  if (level.code === 'stop') return [say(away && M.replay.belowClose(away), M.replay.level.stop(level.text)), say(M.replay.closeUnder)];
  const isDip = isTrend && level.code === 'sma20';
  return [say(away && (isDip ? M.replay.below : M.replay.belowClose)(away), M.replay.level.average(level.code === 'sma20' ? FAST : SLOW, level.text)), say(isDip ? M.replay.aDip : null)];
}
/** What a level says that the price has passed: a target or a high at or under the close, a stop over it. */
function passedLinesOf(level) {
  const away = far(level.away);
  const { level: named, reached, passed, broken } = M.replay;
  if (level.code === 'stop') return [say(broken, named.stop(level.text)), say(away && M.replay.nowAbove(away)), say(M.replay.didBreak)];
  return [level.code === 'target' ? say(reached, named.target(level.text)) : say(passed, named.high(FAST, level.text)), say(away && M.replay.nowBelow(away))];
}

/**
 * The levels of the third view, the highest first, then the report: each with its place among the hurdles ahead (`number`, null for one that is
 * no hurdle), whether the price passed it, and what it says.
 */
function levelsOf(model, { hurdles, below, passed, reportDay }) {
  const { stock } = model;
  // The 20-session high is a hurdle only when no target is ahead: the plan has none, or it was reached.
  const isTargetAhead = hurdles.some((level) => level.code === 'target');
  const isHigh = (level) => level.code !== 'high20' || !isTargetAhead;
  // Too many for the ladder: the slow average under the price goes first. One that is still ahead is a hurdle and stays, and the high goes, which only
  // stands in for a target.
  const isTooMany = [...hurdles, ...below, ...passed].filter(isHigh).length > MOST;
  const least = hurdles.some((level) => level.code === 'sma50') ? 'high20' : 'sma50';
  const stands = (level) => isHigh(level) && !(isTooMany && level.code === least);
  const ahead = hurdles.filter(stands).map((level, at) => ({ ...level, number: at + 1, isPassed: false, lines: aheadLinesOf(level, at, model) }));
  const under = below.filter(stands).map((level) => ({ ...level, number: null, isPassed: false, lines: underLinesOf(level, model) }));
  const done = passed.filter(stands).map((level) => ({ ...level, number: null, isPassed: true, lines: passedLinesOf(level) }));
  const levels = [...ahead, ...under, ...done].sort((a, b) => b.value - a.value).map((level) => ({ ...level, lines: level.lines.filter((line) => line.text !== null || line.lead !== null) }));
  if (reportDay) levels.push({ code: 'report', value: null, text: shortDay(reportDay), away: null, number: ahead.length + 1, isPassed: false, lines: [say(M.replay.aboutIdea, M.replay.report(stock, formatHubMarketDate(reportDay)))] });
  return levels;
}

/** The third view's sentence, for the level that is chosen. Without tonight's numbers there is no level to name, and it says so. */
export const nextLinesOf = (model, code) => [
  ...(model.levels.find((level) => level.code === code)?.lines ?? []),
  ...(model.noNumbers ? [say(model.noNumbers)] : []),
];

// ── where it is now ─────────────────────────────────────────────────────────

/** Does the first step that fails tonight, and on the first night, say that the price has not dipped to its average yet? */
function hasNoDipYet({ picture, steps, through, pattern }) {
  const dip = steps.find((step) => step.check === 'pullback_touch');
  return dip?.holds === false && through === dip.number && pattern?.title === picture.title && pattern.step?.number === dip.number;
}

/** The second view's sentence, from the first row that fits. */
export function nowLinesOf(model) {
  const { picture, price, now, isTrend, marksThen, marksNow, best } = model;
  const move = price?.state === 'shown' ? price.stock : null;
  const size = move?.text.replace(/^[+-]/, '') ?? null;
  const isMoved = size !== null && size !== '0.0';
  const opens = isMoved ? M.replay.since(move.percent > 0, `${size}%`) : null;
  const opened = (text) => [say(text, opens)].filter((line) => line.text !== null || line.lead !== null);

  if (!picture) return opened(model.why);
  if (model.noNumbers) return opened(model.noNumbers);
  if (model.brokenOn) return opened(M.replay.underStop(formatHubMarketDate(model.brokenOn)));
  if (model.reachedOn) return opened(M.replay.atTarget(formatHubMarketDate(model.reachedOn)));
  const level = (list, code) => list.find((one) => one.code === code) ?? null;
  const [target, stop] = [level(model.levels, 'target'), level(model.levels, 'stop')];
  // "Still" is about both nights.
  const isStill = isTrend && isUptrend(marksThen) && isUptrend(marksNow);
  if (isStill && target && !target.isPassed && far(target.away)) return opened(M.replay.uptrendUnder(target.away));
  if (now.stop.value === null && now.target.value === null) {
    if (isStill && hasNoDipYet(model)) return opened(M.replay.uptrendNoDip(FAST));
    return opened(model.through < model.steps.length ? M.replay.notWhole : M.replay.noLevels);
  }
  // The stop is not broken by any close since; without its line, or right on it, there is only how the price moved.
  if (!stop || stop.isPassed || !far(stop.away)) return opened(null);
  const was = best && target ? far(awayOf(now.target.value, best.close)) : null;
  const itWas = was && M.replay.itWas(formatHubMarketDate(best.date), was);
  return [isMoved ? say(itWas, M.replay.sinceAndStop(move.percent > 0, `${size}%`, stop.away)) : say(itWas, `${M.replay.level.stop(stop.text)} ${M.replay.belowClose(stop.away)}`)];
}

/**
 * Then and now, side by side: a row a fact, `{ id, name, short, then, now }`. A cell is `{ text }`, `{ holds }`, or null for nothing. The first
 * night's two distances are the server's ready text, and stand without tonight's numbers too; a number of tonight that is not there says so
 * (`isMissing`).
 */
export function thenAndNowOf(model) {
  const { picture, now, marksThen, marksNow } = model;
  const { table } = M.replay;
  const names = {
    aboveFast: [table.above(FAST), table.short.above(FAST)], fastOver: [table.over(FAST, SLOW), table.short.over(FAST, SLOW)], rising: [table.rising(SLOW), table.short.rising(SLOW)], aboveSlow: [table.above(SLOW), table.short.above(SLOW)],
  };
  // With no number of tonight at all the sentence says so once, and no cell does.
  const isKnown = now.close.value !== null;
  const tonight = (mark) => (!isKnown ? null : mark.holds === null ? { text: M.replay.notKnownTonight, isMissing: true } : { holds: mark.holds });
  const price = { id: 'price', name: table.price, short: table.price, then: picture ? { text: picture.latest.close.text } : null, now: isKnown ? { text: now.close.text } : null };
  const marks = marksThen.map((mark, i) => ({ id: mark.id, name: names[mark.id][0], short: names[mark.id][1], then: mark.holds === null ? null : { holds: mark.holds }, now: tonight(marksNow[i]) }));
  const level = (code) => model.levels.find((one) => one.code === code) ?? null;
  const distance = (code, name, passed) => {
    const [first, one] = [picture?.tiles[code] ?? null, level(code)];
    if (first === null || (one === null && isKnown)) return null;
    return { id: code, name, short: null, then: { text: first }, now: one && { text: one.isPassed ? passed : one.away } };
  };
  return [price, ...marks, distance('stop', table.toStop, table.broken), distance('target', table.toTarget, table.reached)].filter(Boolean);
}

/** What stands under the chart at a moment of the play, or at a view the player picked; and all it can say, which holds the room for it. */
export const linesAt = (model, { view, step, level }) => (view === VIEW.THEN ? thenLinesOf(model, step) : view === VIEW.NOW ? nowLinesOf(model) : nextLinesOf(model, level));
export const allLinesOf = (model) => [
  ...(model.hasThen ? [-1, ...model.steps.keys()].map((step) => thenLinesOf(model, step)) : []),
  nowLinesOf(model), ...(model.levels.length > 0 ? model.levels.map((level) => nextLinesOf(model, level.code)) : [nextLinesOf(model, null)]),
];

// ── the play ────────────────────────────────────────────────────────────────

/** How long each thing has the screen, in milliseconds (the approved drawing's own). */
const MS = { opens: 150, candle: 52, candlesLeast: 420, step: 2000, lastStep: 2600, brokenStep: 3000, turns: 350, day: 105, daysLeast: 700, holds: 4200, level: 2600 };

export const VIEW = { THEN: 'then', NOW: 'now', NEXT: 'next' };
/** The views there are something to show in: without the first night's picture there is no first one. */
export const viewsOf = (model) => (model.hasThen ? [VIEW.THEN, VIEW.NOW, VIEW.NEXT] : [VIEW.NOW, VIEW.NEXT]);

/**
 * The whole play as a list of moments, made once: the days that come on (`legs`), and the stops a player can stand on (`stops`): each step, the
 * days since, and each level of the third view. The passed levels come first, then the hurdles in their order; it ends on the first hurdle.
 * @param {number} from  the place in `days` of the first candle that is on the chart
 */
export function playOfReplay(model, from) {
  const [legs, stops] = [[], []];
  let [t, shown] = [MS.opens, model.hasThen ? from : Math.max(0, model.follow)];
  const drawTo = (count, each, least) => {
    if (count <= shown) return;
    const lasts = Math.max(least, (count - shown) * each);
    legs.push({ from: shown, to: count, start: t, end: t + lasts });
    [t, shown] = [t + lasts, count];
  };
  const stop = (frame, lasts) => { stops.push({ ...frame, start: t }); t += lasts; };
  const first = model.follow + 1;
  model.steps.slice(0, model.through).forEach((step, i) => {
    const isLast = i === model.through - 1;
    const upTo = step.holds === false || isLast ? first : step.pace !== null ? from + Math.round((first - from) * step.pace) : step.at >= 0 ? step.at + 1 : first;
    drawTo(Math.min(upTo, first), MS.candle, MS.candlesLeast);
    stop({ view: VIEW.THEN, step: i, level: null }, step.holds === false ? MS.brokenStep : i === model.steps.length - 1 ? MS.lastStep : MS.step);
  });
  drawTo(first, MS.candle, MS.candlesLeast);
  const turned = t;
  t += MS.turns;
  drawTo(model.days.length, MS.day, MS.daysLeast);
  const step = model.through - 1;
  stop({ view: VIEW.NOW, step, level: null }, MS.holds);
  const numbered = model.levels.filter((level) => level.number !== null).sort((a, b) => a.number - b.number);
  for (const level of [...model.levels.filter((one) => one.isPassed), ...numbered]) stop({ view: VIEW.NEXT, step, level: level.code }, MS.level);
  return { from, days: model.days.length, first: model.first, legs, stops, turned, start: model.hasThen ? from : Math.max(0, model.follow), last: step, hasThen: model.hasThen, end: t };
}

/** The play at the moment `t`: the view, the days that are on, the step that is lit, the level that is chosen, and the stop it stands on (`lit`). */
export function replayFrameAt(play, t) {
  const now = Math.max(0, Math.min(t, play.end));
  const isOver = now >= play.end;
  let { start: shown } = play;
  for (const leg of play.legs) if (now >= leg.start) shown = leg.from + Math.floor((leg.to - leg.from) * Math.min(1, (now - leg.start) / (leg.end - leg.start)));
  const lit = play.stops.reduce((found, stop, at) => (now >= stop.start ? at : found), -1);
  const at = play.stops[lit] ?? null;
  const isTurned = now >= play.turned;
  const view = at && at.view === VIEW.NEXT ? VIEW.NEXT : isTurned || !play.hasThen ? VIEW.NOW : VIEW.THEN;
  // It ends where the player goes on from: on the first hurdle.
  return { view, shown, step: isTurned ? play.last : at?.step ?? -1, level: isOver && view === VIEW.NEXT ? play.first : at?.level ?? play.first, lit, ended: isOver };
}
/** The moment the stop in place `at` begins. */
export const replayMomentOf = (play, at) => play.stops[at]?.start ?? play.end;

/** A view as it stands when it is over, with the step or the level the player picked. */
export function restingFrameOf(play, { view, step = play.last, level = play.first }) {
  // The first view is over with every day up to the follow on the chart, and none of the days since.
  const upToTheFollow = play.legs.reduce((shown, leg) => (leg.start < play.turned ? leg.to : shown), play.start);
  return { view, shown: view === VIEW.THEN ? upToTheFollow : play.days, step, level, lit: -1, ended: true };
}
