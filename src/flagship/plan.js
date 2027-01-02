// src/flagship/plan.js
//
// ONE STOCK, ONE DAY, PLAYED BY ITS PLAN.
//
// A plan starts at a price, banks its points at a higher one and gets out at a
// lower one. It lasts one day. Everything counts from the plan's start: the
// last close for a stock the team already had, the opening price on a stock's
// first day on the team. (So nobody can sign a stock that jumped overnight and
// be paid for the jump.)
//
// The day comes in as price bars, { at, open, high, low, close }, `at` being
// the moment a bar starts in epoch ms. Only the bars between the opening bell
// and the close count: a price feed that also holds the hours before and after
// changes nothing. A bar does not say which of its prices came first, so where
// it matters the rule takes the careful side: a bar that touches both of a
// plan's prices got out, and one that touches a bust and the bank price had the
// bust first.
//
// Where the two prices are comes from the plan's style and from the stock's own
// chart of that morning (lines.js). A safe plan also watches SPY and the fund
// of the stock's sector, and leaves when one of them turns down.

import { calculateAssetScoreV3 } from '../utils/baggerBombUtils.js';
import { BAGGER_TIERS } from '../constants/baggerBombScoring.js';
import { leansOn } from './lines.js';
import { CHECK, DEFAULT_STYLE, TURN } from './rules.js';

const BOMBS = BAGGER_TIERS.map((tier) => tier.multiplier);

const isPrice = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;
const isBar = (b) => !!b && Number.isFinite(b.at) && [b.open, b.high, b.low, b.close].every(isPrice)
  && b.high >= Math.max(b.open, b.close) && b.low <= Math.min(b.open, b.close);

// A move is kept to a millionth of a percent and a distance to a billionth of a
// normal day, so a price that touches a level counts as touching it.
const moveOf = (price, start) => Math.round((price / start - 1) * 1e8) / 1e6;
const daysOf = (pct, normalDayPct) => Math.round((pct / normalDayPct) * 1e9) / 1e9;
/** A price as the player reads it. A plan's prices are whole cents, and so is whatever is held against them. */
const cents = (price) => Math.round(price * 100) / 100;

/** What a price does to a plan that is running: it banks at its bank price or better, gets out at its get-out price or worse, or neither (null). */
const endsAt = (price, { bank, out }) => (bank !== null && cents(price) >= bank ? { why: 'bank', price: Math.max(price, bank) } : cents(price) <= out ? { why: 'out', price: Math.min(price, out) } : null);

/** The app's own score for a stock that counts at `pct` and was as high as `hi` and as low as `lo`, in normal days. */
function score({ symbol, role, normalDayPct }, pct, hi, lo) {
  const s = calculateAssetScoreV3({ symbol, tier: role, baseATR: normalDayPct }, pct, { maxMultiplier: hi, minMultiplier: lo });
  return { ...s, totalPoints: s.totalPoints || 0 }; // a hair below the start comes out as -0, and no points are just no points
}

/**
 * A plan's prices, in whole cents: what the player reads is what decides. The
 * bank price rounds up and the get-out price down, so a plan that reaches the
 * price on the screen has always reached the bomb it was aimed at.
 * @param {number|null} [raiseTo] the bomb a raised plan now aims at; null = none left, it runs to the close
 * @param {Array|null} [lines]    the lines of the stock's chart that morning (lines.js); without them the style's usual distances stand
 */
export function planPrices({ start, normalDayPct, style = DEFAULT_STYLE, raiseTo, lines = null }) {
  const { bank, out } = leansOn({ start, normalDayPct, style, lines }), to = raiseTo === undefined ? bank.days : raiseTo;
  const at = (days) => start * (1 + (days * normalDayPct) / 100) * 100;
  return {
    start,
    bank: to === null ? null : Math.ceil(at(to) - 1e-6) / 100,
    out: Math.floor(at(-out.days) + 1e-6) / 100,
  };
}

/**
 * What a plan is worth in a role, at the very prices it shows: its points if it works (null when it runs to the close),
 * and if it fails. While its day is on, say how far the stock has been (`hi` and `lo`, in normal days, as playDay gives
 * them) and where it is (`now`, a price): a bomb or a bust that was reached stays, and a plan that already has one of its
 * prices behind it ends at the price of the moment, so then both are the same. So does a safe one when something it
 * watches has turned (`turned`, the answer of turnedBy).
 */
export function planWorth({ symbol, role, normalDayPct, hi = 0, lo = 0, now = null, turned = null, ...plan }) {
  const { start, bank, out } = planPrices({ normalDayPct, ...plan });
  const at = (price) => {
    const pct = moveOf(price, start), x = daysOf(pct, normalDayPct);
    return score({ symbol, role, normalDayPct }, pct, Math.max(hi, x), Math.min(lo, x)).totalPoints;
  };
  const ends = now === null ? null : endsAt(now, { bank, out })?.price ?? (turned ? now : null);
  return { works: bank === null ? null : at(ends ?? bank), fails: at(ends ?? out) };
}

/** The price at which SPY or a sector fund has turned down: a part of its own normal day under its last close, in whole cents. */
export const turnPrice = ({ lastClose, normalDayPct }) => Math.floor(lastClose * (100 - TURN * normalDayPct) + 1e-6) / 100;
/**
 * Which of the funds a safe plan watches has turned down by a moment: its last whole bar closed at that price or under it.
 * Null while none has. (Their bars and the stock's start at the same times, so a bar is whole once the next one starts.)
 * @param {Array<{ symbol: string, lastClose: number, normalDayPct: number, bars: Array }>} watch
 */
export function turnedBy(watch, at, session) {
  const last = ({ bars }) => (bars || []).filter((b) => isBar(b) && b.at >= session.openMs && b.at < at).reduce((late, b) => (!late || b.at > late.at ? b : late), null);
  return (watch || []).find((fund) => isPrice(fund.lastClose) && isPrice(fund.normalDayPct) && last(fund) && cents(last(fund).close) <= turnPrice(fund)) ?? null;
}
/** The only plans that watch them. */
const WATCHES = 'safe';

/** The last word on a plan's style at a moment. `styles` is [{ at, style }] in order; the first one stands from the bell. */
const styleAt = (styles, at) => styles.reduce((now, s) => (s.at <= at ? s : now), { at: -Infinity, style: DEFAULT_STYLE }).style;
/** How bold a plan was when it was raised at `at`. The raised price belongs to that style: another one goes by its own price, and back on this one the raised price is back. */
export const raisedFrom = (styles, at) => styleAt(styles.filter((s) => s.at < at || !s.after), at);

/**
 * Play one stock through (part of) a day.
 *
 * @param {Object} day
 * @param {string} day.symbol
 * @param {string} day.role          star, core or support: its place in the lineup
 * @param {number} day.normalDayPct  how far the stock moves on a normal day, in percent
 * @param {number} day.lastClose     the last close, adjusted for a split
 * @param {boolean} [day.firstDay]   the stock's first day on the team: it counts from the opening price
 * @param {Array}  [day.styles]      [{ at, style, after }]: a change counts from the first bar that starts after it;
 *                                   `after` says it came after a decision of the very same moment
 * @param {Object} day.session       the trading day, { openMs, closeMs } (weekSessions)
 * @param {Array}  day.bars          the day so far
 * @param {number|null} [day.close]  the official close, once there is one: the day's last price
 * @param {Object|null} [day.call]   what was decided about THIS stock at the check (settleCheck's answer);
 *                                   null when replaying a moment before it
 * @param {Array|null} [day.lines]   the lines of its chart that morning (lines.js)
 * @param {Array|null} [day.watch]   SPY and the fund of its sector, for as long as its plan is safe (turnedBy)
 */
export function playDay({ symbol, role, normalDayPct, lastClose, firstDay = false, styles = [], session, bars, close = null, call = null, lines = null, watch = null }) {
  const day = (bars || []).filter((b) => isBar(b) && b.at >= session.openMs && b.at < session.closeMs).sort((a, b) => a.at - b.at);
  if (isPrice(close)) day.push({ at: session.closeMs, open: close, high: close, low: close, close });
  const start = firstDay ? day[0]?.open : lastClose;
  if (!day.length || !isPrice(start) || !isPrice(normalDayPct)) {
    return { symbol, role, status: 'no_data', start: isPrice(start) ? start : null, end: null, price: null, pct: 0, x: 0, now: null, hi: 0, lo: 0, points: 0, bonus: 0, badges: [] };
  }
  const x = (price) => daysOf(moveOf(price, start), normalDayPct);
  let hi = 0, lo = 0, end = null, raised = null, waiting = call;
  const see = (price) => { hi = Math.max(hi, x(price)); lo = Math.min(lo, x(price)); };
  const finish = (why, at, price, by) => { see(price); end = { why, at, price, ...(by && { by }) }; };

  /** The decision takes effect at the first price there is after it. A plan that ended by itself before that stays ended. */
  const decide = (price) => {
    const { how, at, by, reached, raiseTo } = waiting;
    waiting = null;
    const held = reached && end?.why === 'bank'; // it had reached its price before the check: still ours to bank or raise
    if (how === 'raise' && held) { end = null; raised = { to: raiseTo, from: raisedFrom(styles, at) }; }
    if (how === 'bank' && by === 'order' && price <= start) return; // a standing order only ever banks a gain
    if (how === 'bank' && (!end || (held && price > end.price))) finish('call', at, price);
  };

  for (const bar of day) {
    if (waiting && bar.at >= waiting.at) decide(bar.open);
    if (end) continue;
    const style = styleAt(styles, bar.at), plan = planPrices({ start, normalDayPct, style, lines, raiseTo: raised?.from === style ? raised.to : undefined });
    const opens = endsAt(bar.open, plan), turned = !opens && style === WATCHES && bar.at < session.closeMs ? turnedBy(watch, bar.at, session) : null;
    if (opens) finish(opens.why, bar.at, opens.price);
    else if (turned) finish('watch', bar.at, bar.open, turned.symbol);
    else if (endsAt(bar.low, plan)?.why === 'out') { see(bar.open); finish('out', bar.at, plan.out); }
    else if (endsAt(bar.high, plan)?.why === 'bank') { see(bar.open); see(bar.low); finish('bank', bar.at, plan.bank); }
    else { see(bar.high); see(bar.low); }
  }
  const last = day[day.length - 1].close;
  if (waiting) decide(last); // no new price since the decision
  if (!end) see(last);

  const price = end ? end.price : last, pct = moveOf(price, start), s = score({ symbol, role, normalDayPct }, pct, hi, lo);
  return { // x, hi and lo are distances from the start, in normal days
    symbol, role, status: end ? 'ended' : 'open',
    style: styleAt(styles, day[day.length - 1].at),
    start, end, // how the plan ended, or null: { why: 'bank' | 'out' | 'call' | 'watch', at, price }, and for a watch `by`, the fund that turned
    price, pct, x: x(price), // what counts for the player
    now: { price: last, x: x(last) }, // where the stock itself is
    hi, lo, points: s.totalPoints, bonus: s.bonusPoints, badges: s.badges,
  };
}

/**
 * The one plan the team talks about at the check: the stock furthest along
 * whose plan is still open, or reached its bank price in the half hour before
 * and is still at it or above. Null when there is none. A safe plan that is
 * about to leave, because a fund it watches has just turned, is none to talk about.
 *
 * @param {Array} seven the seven days as playDay takes them, in lineup order
 * @returns {{ symbol, place, x, reached, raiseTo, choices }|null}
 */
export function planAtCheck(seven, checkMs) {
  const found = seven.map((day, place) => {
    const p = playDay({ ...day, call: null, close: null, bars: (day.bars || []).filter((b) => b?.at < checkMs) });
    if (p.status === 'no_data') return null;
    const reached = p.end?.why === 'bank' && p.end.at >= checkMs - CHECK.reachedWithinMs && cents(p.now.price) >= cents(p.end.price);
    if ((p.end && !reached) || (p.style === WATCHES && turnedBy(day.watch, checkMs, day.session))) return null;
    return {
      symbol: day.symbol, place, x: p.now.x, reached,
      raiseTo: reached ? BOMBS.find((k) => k > Math.max(p.now.x, p.x)) ?? null : null,
      choices: reached ? ['raise', 'bank'] : ['keep', 'bank'],
    };
  }).filter(Boolean);
  return found.sort((a, b) => b.x - a.x || a.place - b.place)[0] || null;
}

/**
 * What is decided about that plan. When the two agents say the same they act;
 * when they split the player breaks the tie, and after fifteen minutes the one
 * the player named for that decides. A standing order set ahead comes first,
 * and "Bank early" only ever banks a gain. An agent that says nothing (its call
 * failed) changes nothing: the plan goes on as it is written.
 *
 * @param {Object} o
 * @param {Object} o.check    planAtCheck's answer
 * @param {number} o.checkMs
 * @param {number} o.now      the moment this is asked
 * @param {{ shadow: string|null, coach: string|null }} o.views  each one of check.choices, or null
 * @param {'ask'|'keep'|'bank'} [o.order]   "If they want to change a plan at 2:00"
 * @param {'shadow'|'coach'} [o.away]       "If they split and I am away"
 * @param {{ how: string, at: number }|null} [o.answer]
 * @returns {{ symbol, how, at, by, reached, raiseTo }|null} null while the player still has time
 */
export function settleCheck({ check, checkMs, now, views, order = 'ask', away = 'coach', answer = null }) {
  const as = (how, by, at) => ({ symbol: check.symbol, how, at, by, reached: check.reached, raiseTo: check.raiseTo });
  const until = checkMs + CHECK.answerWithinMs;
  if (order !== 'ask') return as(order === 'bank' && check.x > 0 ? 'bank' : 'keep', 'order', checkMs);
  if (![views?.shadow, views?.coach].every((v) => check.choices.includes(v))) return as('keep', 'plan', checkMs);
  if (views.shadow === views.coach) return as(views.shadow, 'both', checkMs);
  if (answer && check.choices.includes(answer.how) && answer.at >= checkMs && answer.at < until) return as(answer.how, 'you', answer.at);
  return now < until ? null : as(views[away], 'away', until);
}
