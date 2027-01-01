// src/components/Flagship/model/sevenModel.js
//
// THE HUDDLE'S PLANS: the seven plans of a day side by side with what they pay
// and cost together, one dial for all of them, and what the player told the
// team to do while they are away.

import { coachOf } from '../../../flagship/coaches.js';
import { DAYS, SHORT, placeTimes, shortTime, signed as points } from '../words';
import { faceOf } from './faceModel';
import { oursModel } from './freeModel';
import { SIGNING_DAY } from './huddleLine';
import { loadoutFor } from './loadoutModel';
import { planPicture } from './planModel';

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** The seven of the day, or of the next one once the day has closed. */
function rowsOf(facts) {
  const { phase, started, over } = facts, day = phase === 'after' ? facts.day + 1 : facts.day, live = started && phase !== 'after';
  return facts.lineup(day).map((symbol, place) => {
    const face = live ? faceOf(facts, { symbol, place }) : null, plan = planPicture(facts, { symbol, style: face ? face.style : facts.styleAt(symbol), place, day, live: face && { x: face.x, hi: face.hi }, raiseTo: face?.aims.bank });
    const done = !!face && (!!face.end || over), made = face?.points ?? 0;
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

/** Said once, followed all week. */
const ORDERS = Object.freeze([
  { id: 'check', text: 'If they want to change a plan at 2:00', options: [{ id: 'ask', label: 'Ask me' }, { id: 'keep', label: 'Keep the plan' }, { id: 'bank', label: 'Bank early' }] },
  { id: 'fell', text: 'The day after a hard fall', options: [{ id: 'support', label: 'Move it to Support' }, { id: 'leave', label: 'Leave it' }] },
  { id: 'away', text: 'If they split and I am away', options: [{ id: 'shadow', label: 'Shadow decides', who: 'shadow' }, { id: 'coach', label: 'Coach decides', who: 'coach' }] },
]);

/** When the team needs the player this week, and what is behind them already. */
function needs(facts) {
  const { day, started, phase, over, signed, state, orders } = facts, who = orders.check === 'ask' ? 'You, if they split' : 'Called ahead';
  const check = (d) => ({ id: `check${d}`, when: `${SHORT[d]} ${shortTime(facts.checkOf(d))}`, text: 'Plan check', who, done: day > d || (day === d && (d in state.calls || phase === 'after' || over)) });
  const list = DAYS.map((_, d) => d).filter((d) => facts.checkOf(d)).map(check);
  const signing = { id: 'signing', when: `${SHORT[SIGNING_DAY]} ${shortTime(facts.bellOf(SIGNING_DAY) - 60 * 60_000)}`, text: 'One free agent', who: signed ? `${signed.symbol} signed` : state.passed ? 'You kept your seven' : 'You', done: !!signed || state.passed || day > SIGNING_DAY || (day === SIGNING_DAY && started) };
  return [list[0], signing, ...list.slice(1)];
}

export function sevenModel(facts) {
  const { phase, over, lead, behind, ahead, orders, directions } = facts, day = phase === 'after' ? facts.day + 1 : facts.day, rows = rowsOf(facts), styles = [...new Set(rows.map((r) => facts.styleAt(r.symbol)))], gap = behind ? 'up' : ahead ? 'safe' : null;
  const next = loadoutFor(facts, 'next'), argued = phase === 'check' ? facts.check(facts.day).symbol : null;
  return {
    title: over ? `How ${DAYS[day]}'s plans ended` : `${DAYS[day]}'s seven plans`, totals: together(rows), rows,
    /** One style for all seven, when they share one. Nobody changes a plan while the two argue about one of them. */
    dial: over || argued ? null : { value: styles.length === 1 ? styles[0] : null, line: rows.every((r) => r.done) ? `Today is done. This counts from ${DAYS[day + 1]}.` : null },
    argued, hint: gap && !over ? { text: gap === 'up' ? `We trail by ${-lead}. They would go bolder on two.` : `We lead by ${lead}. They would play two safer.`, ours: oursModel(facts, gap) } : null,
    orders: ORDERS.map((o) => ({ ...o, value: orders[o.id] })), needs: needs(facts),
    next: { coach: { id: next.coach, name: coachOf(next.coach).name }, direction: directions.find((d) => d.id === next.direction) },
  };
}
