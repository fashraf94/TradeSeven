// src/components/Flagship/model/bombModel.js
//
// THE BAGGERBOMB VIEW: one day of a stock against the bombs, on one upright
// scale counted in its normal days, with the prices of the plan that plays that
// day. A plan for another day is not drawn on it: its prices are other ones.

import { BOMBS, BUSTS, DAYS, marketTime, money, percent, signed as points } from '../words';
import { drawPlan } from './planModel';

const EPS = 1e-9;
/** How tall the plot is, in px: the price of the moment has to find a place between the others. */
export const PLOT = 386;
/** The scale runs a little past the last bomb and the last bust, and further when the stock did. */
const TOP = 2.24, BOTTOM = -2.22, AIR = 0.2;
/** The scale lying down ends here on both sides. */
const LYING = 2.2;
const LEVELS = [...BOMBS.slice().reverse().map((b) => ({ ...b, up: true })), ...BUSTS.map((b) => ({ ...b, at: -b.at, up: false }))];

/** The day on the page, and the plan that plays it. */
function dayOf(facts, { symbol, side, mine, place, today, plan, wait, planDay, start }) {
  const { started, day, step } = facts, { normalDayPct } = facts.stock(symbol);
  if (!started) return { base: wait ? facts.price(symbol) : start, xs: [], played: null, plan: !wait && planDay === day ? plan : null };
  const base = facts.closeBefore(symbol, day), played = today || { x: facts.moveOn(symbol, day, step) / normalDayPct, end: null };
  const xs = facts.track(symbol).map((t) => t.pct / normalDayPct), own = mine && today;
  return { base, xs, played: { hi: Math.max(0, ...xs), lo: Math.min(0, ...xs), ...played }, plan: own ? drawPlan(facts, { symbol, style: today.style, place, day, start: base, raiseTo: today.aims.bank }) : null, side };
}

/** Where the line of the day stops counting: a whole number of half hours, or the moment between two at which it crossed the plan's price. */
function endsAt({ xs, played }, { openMs }) {
  const last = xs.length - 1, { end } = played;
  if (!end) return last;
  const at = Math.min(last, (end.seen - openMs) / 1_800_000);
  if (end.why === 'call' || at === 0) return at;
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

/** Where the price of the moment is written, in px from the top: beside its bead, or in the nearest gap between the bombs' own prices, with the one it covers left out. */
function spotFor(x, y) {
  const px = (v) => y(v) * PLOT / 100, beside = px(x) - 14;
  if (Math.abs(x) < 1) return { at: Math.max(px(1) + 24, Math.min(px(-1) - 39, beside)), hides: null };
  const gaps = [[2, 1.5], [1.5, 1], [-1, -1.5], [-1.5, -2]].map(([a, b]) => ({ at: (px(a) + 8 + px(b) - 9) / 2 - 13, hides: a }));
  if (px(2) >= 37) gaps.push({ at: px(2) - 38, hides: null });
  if (PLOT - px(-2) >= 52) gaps.push({ at: px(-2) + 23, hides: null });
  return gaps.reduce((a, b) => (Math.abs(b.at - beside) < Math.abs(a.at - beside) ? b : a));
}

/** What has to happen for the plan, or what did, in one or two sentences. */
function storyOf(facts, page, { played, plan }) {
  const { symbol, side, has, wait, planDay, nextWeek } = page, { day, started, step, closeStep, state } = facts, usual = `A normal day for ${symbol} is ${facts.stock(symbol).normalDayPct.toFixed(1)}%.`;
  if (side === 'rival') return `${usual} Each bomb pays them on top of the move.`;
  if (!has) return `${usual}${side === 'free' || side === 'board' ? ' There is no plan for it yet.' : ''}`;
  if (!plan) return `${usual} Its plan ${nextWeek ? 'is for next week' : !wait ? `starts on ${DAYS[planDay]}` : wait.price === null ? `waits until ${wait.why || 'another one'} leaves` : `starts ${wait.above ? 'above' : 'below'} ${money(wait.price)}`}.`;
  const end = played?.end, next = day < DAYS.length - 1 ? ' New prices tomorrow at 8:00 AM.' : '';
  if (end) {
    const did = { bank: `It reached ${money(end.price)}, so the plan banked ${points(played.points)}.`, out: `It fell to ${money(end.price)}, so the plan got out.`, call: `${state.calls[day]?.by === 'you' ? 'You banked it' : 'It was banked'} before the plan did.` }[end.why];
    return `${did}${next}`;
  }
  if (started && step >= closeStep) return `It ran to the close and made ${points(played.points)}.${next}`;
  return `${plan.bank === null ? 'It runs to the close.' : `Needs ${plan.bank} for the plan to bank ${plan.win}.`} It gets out at ${plan.out}.`;
}

export function bombModel(facts, page) {
  const { symbol, side } = page, { started, day, step, signed, closeStep } = facts, track = facts.track(symbol), { normalDayPct } = facts.stock(symbol), now = dayOf(facts, page), { base, xs, played, plan } = now;
  const top = Math.max(TOP, ...xs.map((x) => x + AIR)), bottom = Math.min(BOTTOM, ...xs.map((x) => x - AIR)), y = (v) => ((top - v) / (top - bottom)) * 100, lying = (v) => ((Math.max(-LYING, Math.min(LYING, v)) + LYING) / (2 * LYING)) * 100;
  const live = played ? played.x : 0, { hi, lo } = played || { hi: 0, lo: 0 }, end = played?.end || null, open = started && !end && step < closeStep, price = (v) => money(v === 0 ? base : facts.levelAt(symbol, base, v)), move = (v) => percent(v * normalDayPct);
  const reached = (at) => started && (at > 0 ? hi >= at - EPS : lo <= at + EPS), up = open ? BOMBS.find((b) => !reached(b.at)) : null, down = open ? BUSTS.find((b) => !reached(-b.at)) : null;
  const spot = started ? spotFor(live, y) : null, stop = started ? endsAt(now, facts.session) : 0, bank = plan && plan.bank !== null ? plan.prices.bank : null, at = (p) => ((p / base - 1) * 100) / normalDayPct;
  const levels = LEVELS.map((level) => {
    const hit = reached(level.at), next = level.at === up?.at || level.at === -down?.at, banks = bank !== null && level.name === plan.bankName;
    return { ...level, y: y(level.at), lying: lying(level.at), price: price(level.at), move: move(level.at), text: points(level.points), hit, next, faint: started && !hit && !next, hidden: spot?.hides === level.at, tag: banks ? 'the plan banks here' : hit ? (level.up ? 'got it' : 'hit') : next ? 'next' : '', good: banks || (hit && level.up) };
  });
  const firstDay = signed?.symbol === symbol && signed.from === day;
  return {
    title: `${DAYS[day]} \u00b7 30-minute closes`, ticks: ticksOf(y, lying), started, rival: side === 'rival', levels, zero: y(0), lyingZero: lying(0), start: money(base),
    // the day as a line, half hour by half hour, `last` being the one of the close: how far along the day and where on the scale, both in percent of the plot
    last: closeStep,
    line: track.map((point, k) => ({ ...point, left: (k / closeStep) * 100, y: y(xs[k]) })), ...pathsOf(xs, stop, closeStep, y),
    check: started && facts.session.checkMs && step >= facts.checkStep ? { left: (facts.checkStep / closeStep) * 100, y: y(xs[facts.checkStep]), time: marketTime(facts.session.checkMs).replace(/ .*/, '') } : null,
    bead: started ? { y: y(live), lying: lying(live), down: live < 0, price: money(end ? end.price : facts.price(symbol)), spot: (spot.at / PLOT) * 100, move: move(live), text: end ? { bank: 'Banked', out: 'Got out', call: 'Banked' }[end.why] : `${move(live)} \u00b7 ${open ? 'now' : 'close'}`, ended: end?.why || null } : null,
    plan: plan && { bank: bank === null ? null : { y: y(at(bank)), lying: lying(at(bank)), text: `Plan banks ${plan.win}` }, out: { y: y(at(plan.prices.out)), lying: lying(at(plan.prices.out)), price: plan.out, move: plan.outMove, points: plan.lose, text: `Plan gets out ${plan.lose}` } },
    from: `${started ? 'Start' : 'From'} ${money(base)} \u00b7 ${firstDay ? 'the opening price' : 'the last close'}`,
    toGo: open ? { up: up ? `\u2191 ${Math.max(0, up.at * normalDayPct - live * normalDayPct).toFixed(1)}% to ${points(up.points)}` : '\u2191 every bomb is in', down: down ? `\u2193 ${Math.max(0, down.at * normalDayPct + live * normalDayPct).toFixed(1)}% to ${down.name} ${points(down.points)}` : '' } : null,
    story: storyOf(facts, page, now),
  };
}

/** Every level from the top down in one list, with the start, the plan's way out and the price of the moment in their places. */
export function levelList(model) {
  const rows = [
    ...model.levels.map((l) => ({ kind: 'level', y: l.y, ...l })), { kind: 'start', y: model.zero, text: model.from },
    ...(model.plan ? [{ kind: 'out', ...model.plan.out }] : []),
    ...(model.bead ? [{ kind: 'now', y: model.bead.y, text: `${model.bead.ended ? 'Done at' : 'Now'} ${model.bead.price} \u00b7 ${model.bead.move}` }] : []),
  ];
  return rows.sort((a, b) => a.y - b.y || (a.kind === 'now' ? -1 : 1));
}
