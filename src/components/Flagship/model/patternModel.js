// src/components/Flagship/model/patternModel.js
//
// THE PATTERNS IN WORDS: what each one saw on a stock's chart, why it makes a
// plan safe, balanced or bold, and every check of it in a heading and a
// sentence. Whether a check holds, and on which numbers, is the rules' own
// answer (src/flagship/patterns.js); nothing here decides it again.

import { PATTERNS, PATTERN_IDS, checksOf } from '../../../flagship/patterns.js';
import { STYLES } from '../../../flagship/rules.js';
import { chartDay, money, percent } from '../words';

const STYLE_IDS = Object.keys(STYLES);
/** With one digit, rounded down: what falls short of a limit has to read as less than it. */
const some = (n) => (Math.floor(n * 10 + 1e-9) / 10).toFixed(1);

/** What a pattern saw, in one sentence. `n` are the numbers of its checks by name, and `on` puts a date in words. */
const SAW = {
  pullback: () => 'It was climbing, dipped to its 20-day average and turned back up.',
  reclaim: () => 'It climbed back over its 50-day average, and it beats its sector.',
  climb: () => 'It is climbing, and its lows keep rising.',
  dip: (n) => `It fell under its old low (${money(n.brokeFloor.b)}) and closed back above it.`,
  newHigh: (n, on) => `It closed over its old high (${money(n.brokeOut.b)}) on ${on(n.brokeOut.day)}.`,
  bounce: (n) => `It fell ${some(n.fell.b)} normal days, found a low and turned up.`,
  knock: (n) => `It stands right under its old high (${money(n.justUnder.b)}).`,
  threeUp: () => 'The stock, its sector and SPY are all above their 20-day averages.',
};
/** Why a plan that rests on it is as bold as it is. */
const WHY = Object.freeze({
  pullback: 'the trend helps it, and the dip shows where it is wrong', reclaim: 'it is ahead of its sector already', climb: 'it follows a trend that is there already',
  dip: 'a stock that just broke down can break down again', newHigh: 'a new high can fall back to the old one before it runs on', bounce: 'a falling stock can fall again', knock: 'this high has turned it away before',
  threeUp: 'three things help it at once',
});

/** The checks: a heading, and a sentence for one that holds and for one that does not. */
const holdsOr = (yes, no) => (c, on) => (c.holds ? yes : no)(c, on), over = (what, c) => `closed at ${money(c.a)}, ${c.holds ? 'above' : 'not above'} ${what} (${money(c.b)}).`;
const UNKNOWN = { beatsSector: "Nobody has the prices of its sector's fund, so this cannot be checked.", busy: 'Nobody knows how many shares changed hands, so this cannot be checked.', spyUp: 'Nobody has the prices of SPY, so this cannot be checked.' };
UNKNOWN.sectorUp = UNKNOWN.beatsSector; UNKNOWN.busier = UNKNOWN.busy;
const STEPS = {
  trend: ['The trend is up', (c) => `Its 20-day average (${money(c.a)}) is ${c.holds ? '' : 'not '}above its 50-day average (${money(c.b)}).`],
  rising: ['The 50-day is rising', holdsOr((c) => `The 50-day average is ${money(c.a)}, up from ${money(c.b)} five sessions ago.`, (c) => `The 50-day average is ${money(c.a)}. Five sessions ago it was ${money(c.b)}.`)],
  dipped: ['It dipped to its 20-day average', holdsOr((c, on) => `On ${on(c.day)} its low was ${money(c.a)}, at or under the average (${money(c.b)}).`, (c) => `Its lowest price of the last three days (${money(c.a)}) stayed above the average (${money(c.b)}).`)],
  resumed: ['It closed above that average', (c) => `It ${over('its 20-day average', c)}`],
  notStretched: ['It is not stretched', holdsOr((c) => `The close (${money(c.a)}) is at or under the limit of ${money(c.b)}.`, (c) => `The close (${money(c.a)}) is over the limit of ${money(c.b)}, so it has run too far already.`)],
  wasUnder: ['It was under its 50-day average', (c, on) => `On ${on(c.day)} it closed at ${money(c.a)}, ${c.holds ? 'at or under' : 'already above'} the average (${money(c.b)}).`],
  closedOver: ['It closed back above', (c) => `It ${over('the average', c)}`],
  beatsSector: ['It beats its sector', (c) => `Over 20 sessions it moved ${percent(c.a * 100)}. Its sector's fund (${c.helper}) moved ${percent(c.b * 100)}.`],
  higherLows: ['Its lows are rising', (c) => `Its lowest price of the last five days (${money(c.a)}) is ${c.holds ? '' : 'not '}above the lowest of the five before (${money(c.b)}).`],
  brokeFloor: ['It fell under its old low', holdsOr((c) => `It fell to ${money(c.a)}, under its lowest price of the 20 days before (${money(c.b)}).`, (c) => `It has not fallen under its old low (${money(c.b)}). Its low was ${money(c.a)}.`)],
  closedOverFloor: ['It took that price back', (c) => `It ${over('the old low', c)}`],
  busy: ['A lot was traded', (c) => `${c.holds ? '' : 'Only '}${some(c.a)} times as many shares as usual changed hands. It takes ${some(c.b)}.`],
  oldHigh: ['It had an old high', holdsOr((c, on) => `On ${on(c.day)} it reached ${money(c.a)} and turned back.`, (c, on) => `It has not closed over its old high (${money(c.a)}, ${on(c.day)}) in the last three days.`)],
  brokeOut: ['It broke through', (c, on) => `On ${on(c.day)} it closed at ${money(c.a)}, above that high (${money(c.b)}).`],
  busier: ['More was traded than usual', (c) => `${c.holds ? '' : 'Only '}${some(c.a)} times as many shares as usual changed hands that day.`],
  stillAbove: ['It is still above it', holdsOr((c) => `It closed at ${money(c.a)}, at or above the old high (${money(c.b)}).`, (c) => `It closed at ${money(c.a)}, back under the old high (${money(c.b)}).`)],
  fell: ['It fell hard', holdsOr((c) => `From ${money(c.a)} it fell ${some(c.b)} normal days.`, (c) => `From ${money(c.a)} it fell ${some(c.b)} normal days. It takes ${c.needs}.`)],
  foundLow: ['It found a low', holdsOr((c, on) => `On ${on(c.day)} it fell to ${money(c.a)}, its lowest price in 20 days.`, (c) => `Its lowest price of the last three days (${money(c.a)}) is not the lowest of the last 20 (${money(c.b)}).`)],
  turnedUp: ['It turned up', (c) => `It closed at ${money(c.a)}, ${some((c.a / c.b - 1) * 100)}% above that low.${c.holds ? '' : ' That is not a real turn yet.'}`],
  highToBeat: ['It has a high to beat', holdsOr((c, on) => `On ${on(c.day)} it reached ${money(c.a)}, its highest price of the 20 days before.`, (c, on) => `Its highest price of the 20 days before (${money(c.a)}) is too new. It is from ${on(c.day)}.`)],
  justUnder: ['It is right under it', holdsOr((c) => `It closed at ${money(c.a)}, just under that high (${money(c.b)}).`, (c) => `It closed at ${money(c.a)}. ${c.a < c.b ? `That high (${money(c.b)}) is still too far up.` : `It is not under that high (${money(c.b)}) any more.`}`)],
  stockUp: ['The stock points up', (c) => `It ${over('its 20-day average', c)}`],
  sectorUp: ['Its sector points up', (c) => `Its sector's fund (${c.helper}) ${over('its own 20-day average', c)}`],
  spyUp: ['SPY points up', (c) => `SPY ${over('its own 20-day average', c)}`],
};
/** The same check reads another way in one pattern: a climb has had no dip to come back from. */
const HEADINGS = { climb: { resumed: 'It is above its 20-day average' } };

/** A day of a chart in words, next to its newest one. */
export const dayOn = (chart) => (date) => chartDay(date, chart.facts.last);
export const styleOf = (id) => PATTERNS[id].style;
export const nameOfPattern = (id) => PATTERNS[id].name;
/** The pattern that a plan of a style rests on that morning, by name. Empty when the chart has none of that kind, and when nobody can read it. */
export const patternName = (facts, symbol, style, day) => { const id = facts.patternOn(symbol, style, day); return id ? nameOfPattern(id) : ''; };

/** Every check of a pattern in order, up to the one that ended it with its sentence, the rest by name only. `holds` is null for one that was not judged. */
export function stepsOf(chart, id) {
  const { checks } = chart.patterns[id], on = dayOn(chart);
  return checksOf(id).map((check, at) => {
    const made = checks[at] ?? null, [heading, line] = STEPS[check];
    return { check, heading: HEADINGS[id]?.[check] ?? heading, made, holds: made?.holds ?? null, line: !made ? '' : made.holds === null ? UNKNOWN[check] : line(made, on) };
  });
}

/** What a pattern saw on a chart it is on, and why a plan on it is that bold. */
export function sawOn(chart, id) {
  const numbers = Object.fromEntries(chart.patterns[id].checks.map((c) => [c.id, c])), { label } = STYLES[styleOf(id)];
  return { saw: SAW[id](numbers, dayOn(chart)), why: `${label}, because ${WHY[id]}.` };
}

/** What a plan rests on that morning: the pattern by name with what it saw, or that the chart has none of its kind. Null while nobody can read the chart. */
export function restsOn(facts, symbol, style, day) {
  const chart = facts.chartOn(symbol, day), id = facts.patternOn(symbol, style, day);
  return !chart ? null : id ? { name: nameOfPattern(id), line: sawOn(chart, id).saw } : { name: `No ${STYLES[style].label.toLowerCase()} pattern today`, line: '' };
}

/** How bold a pattern is: 0 for a safe one, 2 for a bold one. */
export const boldOf = (id) => STYLE_IDS.indexOf(styleOf(id));
/**
 * The card beside the chart: every pattern the game knows, the ones on this chart first, each with what it saw, or with the
 * check that ended it. `rests` marks the one the stock's plan rests on. Null while nobody can read the chart.
 */
export function patternsModel(facts, { symbol, plan, planDay }) {
  const chart = facts.chartOn(symbol, planDay);
  if (!chart) return { found: 'not read yet', on: null, off: null, line: 'It takes eleven weeks of prices to read a chart. This one has fewer.' };
  const rests = plan ? facts.patternOn(symbol, plan.style, planDay) : null, { there } = chart;
  const row = (id) => {
    const on = there.includes(id), failed = on ? null : stepsOf(chart, id).find((s) => s.made && s.holds !== true), made = chart.patterns[id].checks.length, all = checksOf(id).length;
    return { id, name: nameOfPattern(id), style: STYLES[styleOf(id)].label, bold: boldOf(id), there: on, rests: id === rests, line: on ? sawOn(chart, id).saw : failed.line, steps: on ? `${all} of ${all}` : `${made - 1} of ${all}` };
  };
  const inOrder = (list) => list.slice().sort((a, b) => (b === rests) - (a === rests) || boldOf(a) - boldOf(b)).map(row); // the plan's own first, then from careful to daring
  return { found: there.length ? `${there.length} today` : 'none today', on: inOrder(there), off: inOrder(PATTERN_IDS.filter((id) => !there.includes(id))), line: there.length ? '' : 'None of the eight is on its chart today. Play one to see how far it got.' };
}
