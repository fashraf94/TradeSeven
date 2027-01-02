// src/components/Flagship/model/reasonModel.js
//
// WHY A PLAN IS THE WAY IT IS: the pattern it rests on, why it banks and gets
// out where it does, on how many of the last days the stock went that far, and
// what a safe plan watches beside it. The lines of the chart behind the two
// prices are the rules' (src/flagship/lines.js); this says them in words.

import { STYLES, TURN } from '../../../flagship/rules.js';
import { PUSHES } from '../../../flagship/coaches.js';
import { listOf, marketTime, money, percent, wayOf } from '../words';
import { dayOn, nameOfPattern, sawOn } from './patternModel';
import { raisedTo } from './planModel';

/** The lines of a chart by name. The last day's low goes by its weekday instead. */
const LINES = Object.freeze({
  low3: 'the low of the last three days', low5: 'the low of the last five days', low20: 'its lowest price in 20 days', oldLow: 'the old low it took back', oldHigh: 'the old high it broke through',
  average20: 'its 20-day average', average50: 'its 50-day average', high20: 'its 20-day high',
});
const capital = (text) => `${text[0].toUpperCase()}${text.slice(1)}`;
const THE_DIP = 'the low of the dip';
/** Is a low the one that a pullback turned up from? */
const isDip = ({ id, date }, chart, pattern) => pattern === 'pullback' && id.startsWith('low') && date === chart.facts.low3.date;
/** A line with its price, and with its day where a day made it: 'Friday's low ($183.20)', 'its 20-day high ($201.15, Jan 14)'. */
function lineName(line, chart, pattern) {
  const { id, price, date } = line, on = dayOn(chart), dip = isDip(line, chart, pattern), name = dip ? THE_DIP : id === 'low1' ? `${on(date)}'s low` : LINES[id];
  return `${name} (${money(price)}${date && (dip || id !== 'low1') ? `, ${on(date)}` : ''})`;
}

/** Why it gets out there: under a line, or at its usual distance because the next line is too far down or too close. Without a chart nobody knows any line. */
const TOO_FAR = { safe: 'is too far down for a safe plan, so it gets out after half a normal day', balanced: 'is too far down, so it gets out just before a Bust', bold: 'is too far down, so it gets out just before a Crash' };
const TOO_CLOSE = { safe: 'is so close that a normal wiggle would hit it, so it gets half a normal day', balanced: 'is so close that a normal wiggle would hit it, so it gets its usual room, just short of a Bust', bold: 'is too close for a bold plan, so it gets more room, almost down to a Crash' };
/** The same as the coach says it in the middle of a sentence. */
const SHORT = Object.freeze({ low3: 'its three-day low', low5: 'its five-day low', low20: 'its 20-day low', oldLow: 'the old low', oldHigh: 'the old high', average20: 'its 20-day average', average50: 'its 50-day average' });
const ROOM = Object.freeze({ safe: 'after half a normal day', balanced: 'before a Bust', bold: 'before a Crash' });
const outShort = ({ why }, style, chart, pattern) => (why?.is !== 'line' ? ROOM[style] : `just under ${isDip(why.line, chart, pattern) ? THE_DIP : SHORT[why.line.id] ?? `${dayOn(chart)(why.line.date)}'s low`}`);
const outWhy = ({ why }, style, name) => (!why ? 'It gets its usual room.' : why.is === 'usual' ? 'No line of its chart is near, so it gets its usual room.' : why.is === 'line' ? `Just under ${name(why.line)}.` : `${capital(name(why.line))} ${(why.is === 'far' ? TOO_FAR : TOO_CLOSE)[style]}.`);

/** Why it banks there: how far it may go, and the line that is in its way. */
const GOES_FOR = { safe: 'the first bomb, which is enough for a safe plan', balanced: 'the second bomb, the Double Bagger', bold: 'the biggest bomb, the TenBagger' };
const bankWhy = ({ why }, style, name, bankName) => (!why ? `It goes for ${GOES_FOR[style]}.` : why.is === 'clear' ? `Nothing is in its way, so it goes for ${GOES_FOR[style]}.` : why.is === 'before' ? `${capital(name(why.line))} is in its way, so it banks before that, at the ${bankName}.` : `It goes for ${GOES_FOR[style]}. First it has to get past ${name(why.line)}.`);

/** Much nearer to the start, or much further from it, than a plan of its style usually is. */
const MUCH = 0.1;
const widthOf = (days, usual) => (days < usual - MUCH ? 'closer than usual' : days > usual + MUCH ? 'wider than usual' : '');

/** On how many of its last days a stock went as far as a price is away from the plan's start. */
const DAYS_SEEN = 20;
const seenOn = (n, way) => `It ${way} this far on ${n || 'none'} of its last ${DAYS_SEEN} days.`;
function timesSeen(facts, chart, symbol, days, side) {
  const far = days * facts.stock(symbol).normalDayPct, went = chart.facts.swings.filter((s) => (side === 'up' ? s.up >= far - 1e-9 : s.down <= -far + 1e-9)).length;
  return seenOn(went, side === 'up' ? 'rose' : 'fell');
}

/** Who made the plan as bold as it is: the player by their own word, by what they asked the free agents, or when they signed it; else the coach. */
function chosenBy(facts, { symbol, free, plan }, changed) {
  if (changed) return 'you';
  if (free && !facts.state.styles[symbol]?.length && facts.cameAs(symbol) !== plan.style) return 'asked';
  return facts.signed?.symbol === symbol ? 'signed' : 'coach';
}
const PICKED = Object.freeze({ you: 'your pick', asked: 'for your question', signed: 'as you signed it', coach: "Coach's pick" });
/** Why it is that bold all the same when its chart has no pattern of that kind. */
const ANYWAY = { you: () => 'because you said so', asked: () => 'because you asked for that', signed: () => 'because you signed it that way', coach: ({ loadout }) => `because Coach's push is ${PUSHES.find((p) => p.id === loadout.push).name}` };

const CLOSES = 20;
/** The way a fund has come as a line in a box of 100 by 100, with the price at which a safe plan leaves. Null without its closes. */
function wayLine(closes, at) {
  if (closes.length < 2) return null;
  const all = at === null ? closes : [...closes, at], top = Math.max(...all), low = Math.min(...all), y = (v) => Math.round(((top - v) / (top - low || 1)) * 1000) / 10;
  return { path: closes.map((v, k) => `${k ? 'L' : 'M'}${Math.round((k / (closes.length - 1)) * 1000) / 10} ${y(v)}`).join(''), at: at === null ? null : y(at) };
}
/** What a safe plan watches beside the stock: SPY and its sector's fund, with the price at which it would leave and the way each has come. */
function watchPart(facts, chart, { symbol, style, planDay, live }) {
  if (style !== 'safe') return null;
  const day = (fund) => (chart && [chart.spy, chart.fund].find((f) => f?.symbol === fund)?.days.slice(-CLOSES).map((d) => d.close)) || [], left = live?.end?.why === 'watch' ? live.end : null;
  return {
    line: left ? `${left.by} turned down, so the plan left at ${marketTime(left.seen)}.` : `It leaves as soon as one of them falls ${TURN} of a normal day.`,
    funds: facts.watched(symbol, planDay).map(({ symbol: fund, name, lastClose, turnsAt, pct }) => {
      const turned = left?.by === fund || facts.turned(symbol, planDay) === fund, closes = day(fund);
      return { symbol: fund, name, leaves: turnsAt === null ? '' : `${turned ? 'left' : 'leaves'} at ${money(turnsAt)}`, now: pct === null ? '' : percent(pct), way: wayOf(pct), turned, line: wayLine(pct === null ? closes : [...closes, lastClose * (1 + pct / 100)], turnsAt) };
    }),
  };
}

/**
 * @param {Object} page     where the stock stands (pageModel.js standing), with a plan that has a price
 * @param {boolean} changed is the plan bolder or safer than the coach wrote it, by the player's own word
 * @returns {Object|null} `pattern` is null when the chart has none of the plan's kind; then `none` says why it is that bold all the same, and which others are there
 */
export function reasonsOf(facts, page, changed) {
  const { symbol, plan, planDay, live, start } = page;
  if (!plan || plan.unpriced) return null;
  const { style, label } = plan, chart = facts.chartOn(symbol, planDay), id = chart ? facts.patternOn(symbol, style, planDay) : null, name = (line) => lineName(line, chart, id), { bank, out } = facts.leans(symbol, { style, start, day: planDay });
  const raised = raisedTo(live), { there } = chart ?? { there: [] }, bankDays = raised ? raised.at : bank.days, by = chosenBy(facts, page, changed);
  return {
    pattern: id && { id, name: nameOfPattern(id), by: PICKED[by], ...sawOn(chart, id) },
    none: id ? null : { title: chart ? `No ${label.toLowerCase()} pattern on its chart today` : 'Nobody has read its chart yet', line: `It plays ${label} ${ANYWAY[by](facts)}.`, others: there.length ? `Its chart does show ${listOf(there.map(nameOfPattern))}.` : '' },
    /** The other patterns on the same chart, for the way to all of them. */
    also: id && there.length > 1 ? `Its chart also shows ${listOf(there.filter((p) => p !== id).map(nameOfPattern))}.` : '',
    out: { price: plan.out, line: outWhy(out, style, name), short: outShort(out, style, chart, id), width: widthOf(out.days, STYLES[style].out), seen: chart && timesSeen(facts, chart, symbol, out.days, 'down') },
    bank: {
      price: plan.bank, line: raised === undefined ? bankWhy(bank, style, name, plan.bankName) : raised === null ? 'We raised it, so it runs to the close.' : `We raised it, so it goes on to the ${raised.name}.`,
      width: raised === undefined && bank.why?.is === 'before' ? 'sooner than usual' : '', seen: chart && raised !== null ? timesSeen(facts, chart, symbol, bankDays, 'up') : null,
    },
    watch: watchPart(facts, chart, { symbol, style, planDay, live }),
  };
}
