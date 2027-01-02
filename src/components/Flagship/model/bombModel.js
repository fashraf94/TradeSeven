// src/components/Flagship/model/bombModel.js
//
// THE BAGGERBOMB VIEW: one day of a stock against the bombs, on one upright
// scale counted in its normal days, with the prices of the plan that plays that
// day. A plan for another day is not drawn on it: its prices are other ones.

import { BOMBS, BUSTS, dayName, marketTime, money, normalOf, percent, sentences, signed as points, whenNext } from '../words';
import { endedAs, ownPlan } from './planModel';

const EPS = 1e-9;
/** How tall the plot is, in px: the price of the moment has to find a place between the others. */
export const PLOT = 386;
/** The scale runs a little past the last bomb and the last bust, and further when the stock did, up to MOST: with more on it the bombs' own numbers would lie on each other. What goes beyond that leaves the plot, and its bead waits at the edge. */
const TOP = 2.24, BOTTOM = -2.22, AIR = 0.2, MOST = 4.2;
/** The scale lying down ends here on both sides. */
const LYING = 2.2;
const LEVELS = [...BOMBS.slice().reverse().map((b) => ({ ...b, up: true })), ...BUSTS.map((b) => ({ ...b, at: -b.at, up: false }))];

/** The day on the page, half hour by half hour from what it counts from, and the plan that plays it. `played` is null as long as the stock has no price of the day, or nobody knows its normal day: the scale is counted in those. */
function dayOf(facts, { symbol, mine, place, today, plan, wait, planDay, start }) {
  const { started, day, step } = facts, normal = normalOf(facts.stock(symbol));
  const drawn = (p) => (p && !p.unpriced ? p : null); // without a price there is nothing to mark
  if (!started) return { base: wait ? facts.price(symbol) : start, track: [], xs: [], played: null, plan: !wait && planDay === day ? drawn(plan) : null };
  const base = today?.start ?? facts.closeBefore(symbol, day), track = normal ? facts.track(symbol).map((t) => ({ ...t, pct: (t.price / base - 1) * 100 })) : [], xs = track.map((t) => t.pct / normal);
  const played = !xs.length ? null : { hi: Math.max(0, ...xs), lo: Math.min(0, ...xs), ...(today || { x: facts.moveOn(symbol, day, step) / normal, end: null }) };
  return { base, track, xs, played, plan: mine && today ? drawn(ownPlan(facts, { symbol, place, day, live: today })) : null };
}

/** Where the line of the day stops counting: a whole number of half hours, or the moment between two at which it crossed the plan's price. A call, and a plan that left with SPY, took the price of the moment. */
function endsAt({ xs, played }, { openMs }) {
  const last = xs.length - 1, { end } = played;
  if (!end) return last;
  const at = Math.min(last, (end.seen - openMs) / 1_800_000);
  if (end.why === 'call' || end.why === 'watch' || at === 0) return at;
  const from = xs[at - 1], to = xs[at], part = to === from ? 1 : (played.x - from) / (to - from);
  return at - 1 + Math.max(0, Math.min(1, part));
}

/** The line of the day in two parts: as long as the plan was open, and what the stock did after that. */
function pathsOf(xs, stop, last, y) {
  if (!xs.length) return { played: '', after: '' };
  const spot = (k) => { const a = Math.floor(k), b = Math.min(xs.length - 1, a + 1); return `${((k / last) * 100).toFixed(2)} ${y(xs[a] + (xs[b] - xs[a]) * (k - a)).toFixed(2)}`; };
  const path = (from, to) => { const between = []; for (let k = Math.floor(from) + 1; k < to; k += 1) between.push(k); return `M${[from, ...between, to].map(spot).join('L')}`; };
  return { played: path(0, stop), after: stop < xs.length - 1 ? path(stop, xs.length - 1) : '' };
}

/** The marks between the levels, on the upright scale and on the one lying down. */
function ticksOf(y, lying) {
  const at = Array.from({ length: 2 * 11 + 1 }, (_, n) => (n - 11) / 6).filter((v) => v !== 0), rows = (list) => list.map((v) => `M0 ${y(v).toFixed(2)}H100`).join('');
  return { up: rows(at.filter((v) => v > 0)), down: rows(at.filter((v) => v < 0)), lying: at.map((v) => `M${lying(v).toFixed(2)} 0V100`).join('') };
}

/** Is there room under each level's points for its price: 17 px for the one and 12 for the other, on half a normal day. */
const hasPrices = (y) => ((y(1.5) - y(2)) * PLOT) / 100 >= 29;

/**
 * Where the price of the moment is written, in px from the top: beside its bead, or in the nearest room between the numbers of the levels. Between two
 * bombs it takes the place of the price it covers (`hides`). Within one normal day it stays there, so it never stands over a bomb that is still to come.
 */
function spotFor(x, y) {
  const px = (v) => (y(v) * PLOT) / 100, beside = px(x) - 14, under = hasPrices(y) ? 24 : 12, within = { from: px(1) + under, to: px(-1) - 39 };
  const between = [[2, 1.5], [1.5, 1], [-1, -1.5], [-1.5, -2]].map(([a, b]) => ({ from: px(a) + 8, to: px(b) - 35, hides: a }));
  const rooms = Math.abs(x) < 1 ? [within] : [...between, { from: 0, to: px(2) - 38 }, { from: px(-2) + under, to: PLOT - 29 }, within];
  // two lines of text have a little air of their own, so a room may be 4 px too low for them
  const spots = rooms.filter(({ from, to }) => to > from - 4).map(({ from, to, hides = null }) => ({ at: to < from ? (from + to) / 2 : Math.max(from, Math.min(to, beside)), hides }));
  return spots.reduce((a, b) => (Math.abs(b.at - beside) < Math.abs(a.at - beside) ? b : a));
}

/** Is it one of ours that leaves for the signing: then no day of its own follows. */
const isLeaving = ({ signed }, symbol) => signed?.drop === symbol;

/** What the story is about, for the words over it. */
const ABOUT = Object.freeze({ usual: 'Its normal day', next: 'What has to happen', past: 'What happened' });
/** What has to happen for the plan, or what did, in one or two sentences; for a stock without a plan on this day, what it usually does. */
function storyOf(facts, page, { base, played, plan }) {
  const { symbol, side, has, wait, planDay, nextWeek } = page, { day, step, closeStep, started, state } = facts, normal = normalOf(facts.stock(symbol));
  const usual = (text) => ({ about: ABOUT.usual, text: sentences(`A normal day for ${symbol} is ${normal.toFixed(1)}%.`, text) }), past = (text) => ({ about: ABOUT.past, text }), next = (text) => ({ about: ABOUT.next, text });
  if (!normal) return { about: ABOUT.usual, text: `Nobody has worked out a normal day for ${symbol} yet, so nobody can say where its bombs are.` };
  if (started && !played && step >= closeStep) return usual('It did not trade today.');
  if (!Number.isFinite(base)) return usual('It has no price yet.');
  if (side === 'rival') return usual('Each bomb pays them on top of the move.');
  if (!plan && !has) return usual((side === 'free' || side === 'board') && 'There is no plan for it yet.');
  if (!plan) return usual(`Its plan ${nextWeek ? 'is for next week' : !wait ? `starts on ${dayName(facts, planDay)}` : wait.price === null ? `waits until ${wait.why || 'another one'} leaves` : `starts ${wait.above ? 'above' : 'below'} ${money(wait.price)}`}.`);
  const end = played?.end, when = whenNext(facts, day), after = when && !isLeaving(facts, symbol) ? ` New prices ${when} at 8:00 AM.` : '', { bank, out, win, lose, atOnce, soon, turned } = plan;
  if (end) {
    const at = money(end.price), { by, reached } = state.calls[day] || {}, who = by === 'you' ? 'You' : 'We';
    const called = endedAs(played) === 'out' ? `${who} got out at ${at}, before the plan did.` : reached ? `It had reached its price. ${who} banked it at ${at}.` : `${who} banked it at ${at}, before the plan did.`;
    return past(`${{ bank: `It reached ${at}, so the plan banked ${points(played.points)}.`, out: `It fell to ${at}, so the plan got out.`, watch: `${end.by} turned down, so the plan left at ${at} with ${points(played.points)}.`, call: called }[end.why]}${after}`);
  }
  if (played && step >= closeStep) return past(`It ran to the close and made ${points(played.points)}.${after}`);
  if (turned) return next(`${turned} has turned down, so the plan leaves at the next price.`);
  if (atOnce) return next(soon === 'your call' ? `It reached ${bank}, its bank price. What happens next is your call.` : atOnce === 'bank' ? `It has passed ${bank} already, so the plan banks ${win} right away.` : `It has fallen past ${out} already, so the plan gets out at ${lose} right away.`);
  return next(`${bank === null ? 'It runs to the close.' : `Needs ${bank} for the plan to bank ${win}.`} It gets out at ${out}${plan.style === 'safe' ? ', or as soon as SPY or its sector turns' : ''}.`);
}

/** What a stock still has to go to the next bomb up and the next bust down. */
function toGoOf(live, normal, up, down) {
  const away = (days) => `${Math.max(0, days * normal).toFixed(1)}%`;
  return { up: up ? `${away(up.at - live)} to ${points(up.points)}` : 'every bomb is in', down: down ? `${away(down.at + live)} to ${down.name} ${points(down.points)}` : '' };
}

/** The plan's two prices on the scale. What they pay stands beside them while it runs; once it is over, or comes to one of them right away, only that one still says so. */
function marksOf(plan, why, at) {
  const { prices, win, lose, done, atOnce, soon } = plan, now = soon ? `, ${soon}` : '', noBank = done || atOnce === 'out', noOut = done || atOnce === 'bank';
  return {
    bank: prices.bank === null ? null : { ...at(prices.bank), text: why === 'bank' ? `Plan banked ${win}` : noBank ? 'Bank price' : `Plan banks ${win}${now}` },
    out: {
      ...at(prices.out), price: plan.out, move: plan.outMove, points: noOut && why !== 'out' ? '' : lose,
      text: why === 'out' ? `Plan got out ${lose}` : noOut ? 'Get-out price' : `Plan gets out ${lose}${now}`, name: why === 'out' ? 'The plan got out' : noOut ? 'Its get-out price' : 'The plan gets out',
    },
  };
}

export function bombModel(facts, page) {
  const { symbol, side, place } = page, { day, step, closeStep, session } = facts, normal = normalOf(facts.stock(symbol)), now = dayOf(facts, page), { base, track, xs, played, plan } = now, started = !!played;
  const top = Math.min(MOST, Math.max(TOP, ...xs.map((x) => x + AIR))), bottom = Math.max(-MOST, Math.min(BOTTOM, ...xs.map((x) => x - AIR))), on = (v) => Math.max(bottom + AIR, Math.min(top - AIR, v)), y = (v) => ((top - v) / (top - bottom)) * 100, lying = (v) => ((Math.max(-LYING, Math.min(LYING, v)) + LYING) / (2 * LYING)) * 100;
  const live = played ? played.x : 0, { hi, lo } = played || { hi: 0, lo: 0 }, end = played?.end || null, ended = started ? endedAs(played) : null, open = started && !end && step < closeStep;
  const priced = Number.isFinite(base), price = (v) => money(priced && normal ? facts.levelAt(symbol, base, v) : NaN), move = (v) => percent(v * normal), atPrice = (p) => { const v = ((p / base - 1) * 100) / normal; return { y: y(v), lying: lying(v) }; };
  const reached = (at) => started && (at > 0 ? hi >= at - EPS : lo <= at + EPS), up = open ? BOMBS.find((b) => !reached(b.at)) : null, down = open ? BUSTS.find((b) => !reached(-b.at)) : null;
  const spot = started ? spotFor(on(live), y) : null, stop = started ? endsAt(now, session) : 0, banked = end?.why === 'bank';
  const levels = LEVELS.map((level) => {
    const hit = reached(level.at), next = level.at === up?.at || level.at === -down?.at, banks = !!plan && level.name === plan.bankName && (banked || (!plan.done && plan.atOnce !== 'out'));
    return {
      ...level, y: y(level.at), lying: lying(level.at), price: price(level.at), move: move(level.at), text: points(level.points), hit, next, faint: started && !hit && !next, hidden: !hasPrices(y) || spot?.hides === level.at,
      tag: banks ? `the plan ${banked ? 'banked' : 'banks'} here` : hit ? (level.up ? 'got it' : 'hit') : next ? 'next' : '', good: banks || (hit && level.up),
    };
  });
  const firstDay = started && place >= 0 && facts.isFirst(symbol, day), { about, text: story } = storyOf(facts, page, now), checked = started && session.checkMs && step >= facts.checkStep && xs.length > facts.checkStep;
  return {
    title: `${dayName(facts, day)} \u00b7 30-minute closes`, ticks: ticksOf(y, lying), started, rival: side === 'rival', levels, zero: y(0), lyingZero: lying(0), start: money(base),
    // the day as a line, half hour by half hour, `last` being the one of the close: how far along the day and where on the scale, both in percent of the plot
    last: closeStep,
    line: track.map((point, k) => ({ ...point, left: (k / closeStep) * 100, y: y(on(xs[k])) })), ...pathsOf(xs, stop, closeStep, y),
    check: checked ? { left: (facts.checkStep / closeStep) * 100, y: y(on(xs[facts.checkStep])), time: marketTime(session.checkMs).replace(/ .*/, '') } : null,
    bead: started ? { y: y(on(live)), lying: lying(live), down: live < 0, price: money(end ? end.price : facts.price(symbol)), spot: (spot.at / PLOT) * 100, move: move(live), text: { bank: 'Banked', out: 'Got out' }[ended] || `${move(live)} \u00b7 ${open ? 'now' : 'close'}`, ended, when: ended ? 'Done at' : open ? 'Now' : 'Closed at' } : null,
    plan: plan && marksOf(plan, end?.why, atPrice),
    from: priced ? `${started ? 'Start' : 'From'} ${money(base)} \u00b7 ${firstDay ? 'the opening price' : 'the last close'}` : 'No price yet',
    toGo: open ? toGoOf(live, normal, up, down) : null,
    about, story,
  };
}

/** Every level from the top down in one list, with the start, the plan's way out and the price of the moment in their places. */
export function levelList(model) {
  const rows = [
    ...model.levels.map((l) => ({ kind: 'level', y: l.y, ...l })), { kind: 'start', y: model.zero, text: model.from },
    ...(model.plan ? [{ kind: 'out', ...model.plan.out }] : []),
    ...(model.bead ? [{ kind: 'now', y: model.bead.y, text: `${model.bead.when} ${model.bead.price} \u00b7 ${model.bead.move}` }] : []),
  ];
  return rows.sort((a, b) => a.y - b.y || (a.kind === 'now' ? -1 : 1));
}
