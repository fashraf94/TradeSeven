// src/components/Flagship/model/sevenModel.js
//
// THE HUDDLE'S PLANS: the seven plans of a day side by side with what they pay
// and cost together, one dial for all of them, and what the player told the
// team to do while they are away.

import { coachOf } from '../../../flagship/coaches.js';
import { dayName, placeTimes, shortDay, shortTime, signed as points } from '../words';
import { faceOf } from './faceModel';
import { oursModel } from './freeModel';
import { SIGNING_DAY } from './huddleLine';
import { loadoutFor } from './loadoutModel';
import { ownPlan } from './planModel';

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** The seven of the day, or of the next one once the day has closed. */
function rowsOf(facts) {
  const { phase, started } = facts, day = phase === 'after' ? facts.day + 1 : facts.day, live = started && phase !== 'after';
  return facts.lineup(day).map((symbol, place) => {
    const face = live ? faceOf(facts, { symbol, place }) : null, plan = ownPlan(facts, { symbol, place, day, live: face?.played }), { done } = plan, made = face?.points ?? 0;
    return { symbol, place, times: placeTimes(place), plan, done, made, out: face?.state === 'out', text: done ? `${face.end ? face.word : 'At the close'} ${points(made)}` : '' };
  });
}

/** What all seven make together: what is in already, and both ends of the plans still running. */
function together(rows) {
  const open = rows.filter((r) => !r.done), some = open.length < rows.length, paid = sum(rows.filter((r) => r.done).map((r) => r.made));
  if (!open.length) return [{ id: 'all', label: 'All seven together', points: points(paid), way: paid < 0 ? -1 : 1 }];
  // a plan raised past the last bomb has no top: it counts with what it has made so far
  const best = paid + sum(open.map((r) => r.plan.works ?? r.made)), worst = paid + sum(open.map((r) => r.plan.fails)), endless = open.some((r) => r.plan.works === null);
  return [{ id: 'best', label: `If ${some ? 'the rest' : 'all seven'} work${endless ? ', at least' : ''}`, points: points(best), way: 1 }, { id: 'worst', label: `If ${some ? 'the rest' : 'all seven'} fail`, points: points(worst), way: -1 }];
}

/** The days of the week that have a plan check. */
const checkDays = (facts) => facts.days.map((_, d) => d).filter((d) => facts.checkOf(d));

/** Said once, followed all week. `at` is the hour of the checks, while they all have the same one. */
const ORDERS = Object.freeze([
  { id: 'check', text: (at) => `If they want to change a plan at ${at || 'the check'}`, options: [{ id: 'ask', label: 'Ask me' }, { id: 'keep', label: 'Keep the plan' }, { id: 'bank', label: 'Bank early' }] },
  { id: 'fell', text: () => 'The day after a hard fall', options: [{ id: 'support', label: 'Move it to Support' }, { id: 'leave', label: 'Leave it' }] },
  { id: 'away', text: () => 'If they split and I am away', options: [{ id: 'shadow', label: 'Shadow decides', who: 'shadow' }, { id: 'coach', label: 'Coach decides', who: 'coach' }] },
]);
function ordersOf(facts) {
  const hours = [...new Set(checkDays(facts).map((d) => shortTime(facts.checkOf(d))))];
  return ORDERS.map(({ id, text, options }) => ({ id, text: text(hours.length === 1 ? hours[0] : ''), options, value: facts.orders[id] }));
}

/** When the team needs the player this week, and what is behind them already. */
function needs(facts) {
  const { day, started, phase, over, signed, state, orders } = facts, who = orders.check === 'ask' ? 'You, if they split' : 'Called ahead';
  const check = (d) => ({ id: `check${d}`, when: `${shortDay(facts, d)} ${shortTime(facts.checkOf(d))}`, text: 'Plan check', who, done: day > d || (day === d && (d in state.calls || phase === 'after' || over)), at: facts.checkOf(d) });
  const before = facts.bellOf(SIGNING_DAY) - 60 * 60_000, signing = { id: 'signing', when: `${shortDay(facts, SIGNING_DAY)} ${shortTime(before)}`, text: 'One free agent', who: signed ? `${signed.symbol} signed` : state.passed ? 'You kept your seven' : 'You', done: !!signed || state.passed || day > SIGNING_DAY || (day === SIGNING_DAY && started), at: before };
  return [...checkDays(facts).map(check), signing].sort((a, b) => a.at - b.at);
}

const COUNT = { 1: 'one', 2: 'two' };
/** The same question the free agents answer, asked about our own seven. Null while nobody would change a thing. */
function hintOf(facts) {
  const { behind, ahead, over, lead } = facts, gap = behind ? 'up' : ahead ? 'safe' : null, ours = gap && !over ? oursModel(facts, gap) : [], many = COUNT[ours.length];
  return many ? { text: behind ? `We trail by ${-lead}. They would go bolder on ${many}.` : `We lead by ${lead}. They would play ${many} safer.`, ours } : null;
}

export function sevenModel(facts) {
  const { phase, over, directions } = facts, day = phase === 'after' ? facts.day + 1 : facts.day, rows = rowsOf(facts), styles = [...new Set(rows.map((r) => facts.styleAt(r.symbol)))];
  const next = loadoutFor(facts, 'next'), argued = phase === 'check' ? facts.check(facts.day).symbol : null, done = rows.every((r) => r.done), then = dayName(facts, day + 1);
  return {
    title: over ? `How ${dayName(facts, day)}'s plans ended` : `${dayName(facts, day)}'s seven plans`, totals: together(rows), rows,
    /** One style for all seven, when they share one. Nobody changes a plan while the two argue about one of them, or once the week's last seven are done. */
    dial: over || argued || (done && !then) ? null : { value: styles.length === 1 ? styles[0] : null, line: done ? `Today is done. This counts from ${then}.` : null },
    argued, hint: argued ? null : hintOf(facts), orders: ordersOf(facts), needs: needs(facts),
    next: { coach: { id: next.coach, name: coachOf(next.coach).name }, direction: directions.find((d) => d.id === next.direction) },
  };
}
