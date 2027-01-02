// src/components/Flagship/model/sevenModel.js
//
// THE HUDDLE'S PLANS: the seven plans of a day side by side with what they pay
// and cost together, one dial for all of them, and what the player told the
// team to do while they are away.

import { coachOf } from '../../../flagship/coaches.js';
import { STYLES } from '../../../flagship/rules.js';
import { dayName, listOf, placeTimes, score, sentences, shortDay, shortTime, signed as points } from '../words';
import { splitWords, tieModel } from './checkModel';
import { faceOf, noPrice } from './faceModel';
import { oursModel } from './freeModel';
import { SIGNING_DAY } from './huddleLine';
import { NO_DIRECTION, loadoutFor } from './loadoutModel';
import { patternName } from './patternModel';
import { STYLE_IDS, ownPlan } from './planModel';

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** The seven of the day, or of the next one once the day has closed. */
function rowsOf(facts) {
  const { phase, started } = facts, day = phase === 'after' ? facts.day + 1 : facts.day, live = started && phase !== 'after';
  return facts.lineup(day).map((symbol, place) => {
    const face = live ? faceOf(facts, { symbol, place }) : null, plan = ownPlan(facts, { symbol, place, day, live: face?.played }), halted = face?.state === 'waiting' && facts.step >= facts.closeStep, done = plan.done || halted, made = face?.points ?? 0;
    return { symbol, place, times: placeTimes(place), plan, pattern: patternName(facts, symbol, plan.style, day) || (facts.chartOn(symbol, day) ? `No ${plan.label.toLowerCase()} pattern` : ''), done, made, out: face?.state === 'out', text: !done ? '' : halted ? noPrice(facts) : `${face.end ? face.word : 'At the close'} ${points(made)}` };
  });
}

/** What all seven make together: what is in already, and both ends of the plans still running. */
function together(rows) {
  const open = rows.filter((r) => !r.done), some = open.length < rows.length, paid = sum(rows.filter((r) => r.done).map((r) => r.made));
  if (!open.length) return [{ id: 'all', label: 'All seven together', points: points(paid), way: Math.sign(paid) }];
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
  const { day, started, phase, over, signed, state, orders } = facts, past = (d) => day > d || (day === d && (d in state.calls || phase === 'after' || over));
  // what the player ordered counts for the checks still to come; a settled one goes by how it was settled, and the open one waits for the player
  const ahead = (d) => (past(d) || (phase === 'check' && day === d) ? state.calls[d]?.by === 'order' : orders.check !== 'ask');
  const check = (d) => ({ id: `check${d}`, when: `${shortDay(facts, d)} ${shortTime(facts.checkOf(d))}`, text: 'Plan check', who: ahead(d) ? 'Called ahead' : 'You, if they split', done: past(d), at: facts.checkOf(d) });
  const before = facts.bellOf(SIGNING_DAY) - 60 * 60_000, signing = { id: 'signing', when: `${shortDay(facts, SIGNING_DAY)} ${shortTime(before)}`, text: 'One free agent', who: signed ? `${signed.symbol} signed` : state.passed ? 'You kept your seven' : 'You', done: !!signed || state.passed || day > SIGNING_DAY || (day === SIGNING_DAY && started), at: before };
  return [...checkDays(facts).map(check), signing].sort((a, b) => a.at - b.at);
}

const COUNT = { 1: 'one', 2: 'two' };
/** How a gap is played: the style it asks for, and the words for who would play some of ours that way, and for none that they would though its chart has the pattern. */
const GAP = Object.freeze({
  up: { style: 'bold', some: (who, many) => `${who} would go bolder on ${many}.`, none: 'They would not go bolder on any of ours.' },
  safe: { style: 'safe', some: (who, many) => `${who} would play ${many} safer.`, none: 'They would not play any of ours safer.' },
});
const WHO = { shadow: 'Shadow', coach: 'Coach' };
/**
 * The same question the free agents answer, asked about our own seven, and why nobody would change a thing when that is the
 * answer. Null while the score asks for nothing, and while the player asks the free agents for the opposite.
 */
function hintOf(facts, rows) {
  const { behind, ahead, over, lead, day, days } = facts, gap = behind ? 'up' : ahead ? 'safe' : null;
  if (!gap || over || facts.crossed()) return null;
  const { style, some, none } = GAP[gap], ours = oursModel(facts, gap), last = day === days.length - 1, open = rows.filter((r) => !r.done).map((r) => r.symbol), left = open.length || last ? open : facts.lineup(day + 1);
  const others = left.filter((symbol) => facts.styleAt(symbol) !== style), found = others.some((symbol) => facts.patternOn(symbol, style, facts.joinDay));
  const answer = ours.length ? some(ours.length > 1 ? 'They' : WHO[ours[0].by], COUNT[ours.length]) : !left.length ? 'Our plans are done for the week.' : !others.length ? `Every plan still on plays ${style} already.` : found ? none : `None of ${others.length < left.length ? 'the others' : 'ours'} has a ${style} pattern today.`;
  return { text: `${behind ? `We trail by ${score(-lead)}` : `We lead by ${score(lead)}`}. ${answer}`, ours };
}

/** How many of each style the seven plans are, in words: '1 safe, 3 balanced and 3 bold'. Nothing when they are all alike. */
function mixOf(facts, symbols) {
  const counts = STYLE_IDS.map((id) => [symbols.filter((s) => facts.styleAt(s) === id).length, STYLES[id].label.toLowerCase()]).filter(([n]) => n);
  return counts.length < 2 ? '' : listOf(counts.map(([n, label]) => `${n} ${label}`));
}

export function sevenModel(facts) {
  const { phase, over, directions } = facts, day = phase === 'after' ? facts.day + 1 : facts.day, rows = rowsOf(facts), symbols = rows.map((r) => r.symbol), styles = [...new Set(symbols.map((s) => facts.styleAt(s)))], mix = mixOf(facts, symbols);
  const next = loadoutFor(facts, 'next'), argued = tieModel(facts), done = rows.every((r) => r.done), then = dayName(facts, day + 1);
  return {
    title: over ? `How ${dayName(facts, day)}'s plans ended` : `${dayName(facts, day)}'s seven plans`, totals: together(rows), rows,
    /** One style for all seven, when they share one. Nobody changes a plan while the two argue about one of them, or once the week's last seven are done. */
    dial: over || argued || (done && !then) ? null : {
      value: styles.length === 1 ? styles[0] : null, line: sentences(done && `Today is done. This counts from ${then}.`, mix && `Now ${mix}.`),
      /** Is one of them another kind of plan than the coach wrote: then all of them can go back. */
      back: symbols.some((s) => facts.styleAt(s) !== facts.cameAs(s)) ? 'Back to what Coach wrote' : null,
    },
    argued: argued && { text: `${splitWords(argued)}. ${argued.late ? 'Once that is settled you can change the plans.' : 'Answer that first, then you can change the plans.'}`, button: argued.late ? 'Hear what they say' : 'Break the tie' },
    hint: argued ? null : hintOf(facts, rows), orders: ordersOf(facts), needs: needs(facts),
    next: { coach: { id: next.coach, name: coachOf(next.coach).name }, direction: directions.find((d) => d.id === next.direction) ?? NO_DIRECTION },
  };
}
