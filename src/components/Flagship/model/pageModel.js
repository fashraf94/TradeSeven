// src/components/Flagship/model/pageModel.js
//
// A STOCK'S OWN PAGE, the part its three views share: whose the stock is, which
// plan counts for it, how its day goes, and the one or two things the player
// can do about it.

import { dayName, inPoints, marketTime, money, nameOf, percent, placeName, placeTimes, usualDay, wayOf } from '../words';
import { splitLine, tieModel } from './checkModel';
import { turnOf, whoTook } from './draftModel';
import { lately, roomFor } from './freeModel';
import { drawPlan, endedAs, raisedAt } from './planModel';
import { theirPlace } from './voicesModel';

/**
 * Where a stock stands. `today` is how its day goes for whoever has it; `live` is the same when that is the day the plan
 * on the page is for: once a day has closed, the page shows the next day's plan. A stock that leaves before that day has
 * none, and `leaves` says so in words.
 */
export function standing(facts, symbol, ui) {
  const { phase, day, step, started, signed, state } = facts, lastDay = day === facts.days.length - 1, side = facts.sideOf(symbol), mine = side === 'mine', free = side === 'free', board = side === 'board', after = phase === 'after';
  const place = (mine ? facts.lineup(day) : side === 'rival' ? facts.rivalLineup(day) : []).indexOf(symbol), joins = mine && place < 0;
  const today = started && place >= 0 ? (mine ? facts.stockDay : facts.rivalDay)(symbol, day, step, place) : null, live = mine && !after ? today : null;
  const planDay = joins ? signed.from : after ? day + 1 : free ? facts.joinDay : day, leaves = mine && signed?.drop === symbol && planDay >= signed.from ? { title: `No plan for ${dayName(facts, planDay)}`, line: `${signed.symbol} takes its place at the bell.` } : null;
  const making = state.writing[symbol] || null, has = !making && !leaves && (mine || free || board) && facts.hasPlan(symbol), drop = free ? roomFor(facts, ui, symbol).drop : null, wait = has && free ? facts.waits(symbol, drop) : null;
  const planPlace = mine ? Math.max(0, facts.lineup(planDay).indexOf(symbol)) : free ? facts.joinPlace(symbol, drop) : 0, tie = tieModel(facts);
  const start = live?.start ?? wait?.price ?? (free ? facts.price(symbol) : facts.startOn(symbol, planDay)), style = live ? live.style : facts.styleFor(symbol);
  return {
    symbol, side, mine, free, board, drafted: board && facts.draftBoard().team.includes(symbol), place, joins, leaves, today, live, making, has, drop, wait, planDay, planPlace, start, style,
    nextWeek: free && started && lastDay, // too late for this week: nobody new plays after Friday's bell
    plan: has ? drawPlan(facts, { symbol, style, place: planPlace, day: planDay, start, live, raiseTo: raisedAt(live) }) : null,
    tie: tie?.symbol === symbol ? tie : null, otherTie: tie && tie.symbol !== symbol ? tie : null,
  };
}

const TIMES = { '2x': 'twice', '1.5x': '1.5 times', '1x': 'once' };
/** What ended a stock's day and when: the plan itself, what a safe plan watches, or a decision, and then whose it was. */
function endedText(facts, today) {
  const { end } = today, as = endedAs(today), did = as === 'out' ? 'got out' : 'banked it';
  if (end.why === 'watch') return `The plan left at ${marketTime(end.seen)}, when ${end.by} turned`;
  return `${end.why !== 'call' ? `The plan ${did}` : facts.state.calls[facts.day]?.by === 'you' ? `You ${did}` : as === 'out' ? 'Got out' : 'Banked'} at ${marketTime(end.seen)}`;
}

/** The line on top of the page: what is going on with this stock right now, and the few numbers behind it. */
function statusOf(facts, s) {
  const { symbol, side, mine, free, board, drafted, place, joins, leaves, today, making, has, wait, tie } = s, { day, started, over, signed } = facts, fact = (text, ink = null) => ({ text, ink }), moved = (n, text) => fact(text, { 1: 'up', [-1]: 'down' }[wayOf(n)]);
  const normal = usualDay(facts.stock(symbol)), usual = normal && fact(`${normal} on a normal day`), did = lately(facts, symbol), ran = fact(`${did.text} ${did.span}`.trim(), { 1: 'up', [-1]: 'down' }[did.way]);
  // a stock's first day counts from its opening price, and the price on top of the page is measured from the last close
  const pct = today ? today.pct : facts.dayMove(symbol), move = started && moved(pct, `${percent(pct)}${today && facts.fromOpen?.(symbol, day) ? ' since the open' : ''}`), role = place >= 0 && fact(`your ${placeName(place)}`), closed = facts.step >= facts.closeStep;
  const say = (text, ink, ...list) => ({ text, ink, facts: list.filter((f) => f?.text) }); // what nobody knows leaves no gap
  if (making) return say('They are writing a plan', 'teal', usual);
  if (board) return say(drafted ? 'On your team' : has ? 'On the board, with a plan' : 'On the board, no plan yet', has ? 'teal' : null, usual, fact('as your Star'));
  if (side === 'gone') return say(`${whoTook(facts, symbol)} took it`, null, usual);
  if (tie) return say(tie.late ? 'They talk about this plan' : 'They split on this plan', 'gold', move, role, fact(tie.reached ? 'at its bank price' : tie.left));
  if (joins) return say(`Yours from ${dayName(facts, signed.from)}`, 'teal', fact(`takes the place of ${signed.drop}`));
  if (leaves) return say(`It leaves at ${dayName(facts, signed.from)}'s bell`, null, ...(today ? [move, fact(`${inPoints(today.points)} today`, 'ink')] : [role]));
  if (mine) {
    if (!started) return say('Starts at the open', null, role, fact(`points count ${TIMES[placeTimes(place)]}`));
    if (today.status === 'no_data') return say(closed ? 'It did not trade today' : 'No price yet', null, role);
    const as = endedAs(today);
    return say(as ? endedText(facts, today) : closed ? 'It ran to the close' : 'In play', as ? { bank: 'up', out: 'down' }[as] : closed ? null : 'teal', move, role, fact(inPoints(today.points), 'ink'));
  }
  if (side === 'rival') {
    const whose = theirPlace(facts, place);
    if (!started) return say(whose, 'rival', usual);
    if (!today) return say(whose, 'rival', move);
    if (today.status === 'no_data') return say(whose, 'rival', fact(closed ? 'it did not trade today' : 'no price yet'));
    // the price on top of the page goes on after their plan ended, so the move they are paid for says that it did
    return say(whose, 'rival', today.end ? moved(pct, `${endedAs(today) === 'out' ? 'got out' : 'banked'} at ${percent(pct)}`) : move, fact(`${inPoints(today.points)} for them`, 'ink'));
  }
  if (!free) return say('On another team', null, started || day > 0 ? ran : usual);
  if (over) return say('Nobody has it', null, ran);
  return say(!has ? 'A free agent, no plan yet' : wait ? 'The plan is waiting' : 'A free agent with a plan', !has ? null : wait ? 'gold' : 'teal', ran, usual);
}

/** What the player can do from here: one button, or two. `off` only says why there is none. */
function actionsOf(facts, s) {
  const { symbol, mine, free, board, drafted, making, has, drop, wait, tie, otherTie } = s, { canSign, over, signed, openDay, state } = facts;
  const act = (id, text, kind = 'primary') => ({ id, text, kind }), off = (text) => [act('off', text, 'off')], watch = act('watch', state.watching[symbol] ? 'Watching it' : 'Tell me when it starts', state.watching[symbol] ? 'watching' : 'primary');
  if (board) { // the clock runs on while they write, so the pick never waits for the plan
    if (drafted) return [];
    const pick = turnOf(facts).mine ? act('draft', `Draft ${symbol}${has ? ' with this plan' : ''}`, 'you') : act('wait', 'Wait for your pick', 'off');
    // while they write, their button says so in the same place: the other one must not grow under the finger
    return has ? [pick] : [making ? act('writing', 'Writing the plan...', 'off') : act('write', 'Make a plan', 'ghost'), pick];
  }
  if (making) return off('Writing the plan...');
  if (tie) return [act('shadow', tie.shadow.verdict), act('coach', tie.coach.verdict, 'gold')].filter(({ id }) => tie[id].how); // nobody sides with an agent that has no answer yet
  if (free && !has) return [act('write', 'Make a plan', 'you')];
  // a signing always says who leaves for it
  if (free && canSign) return wait ? [act('sign', `Sign now, drop ${drop}`, 'ghost'), watch] : [act('sign', `Sign ${symbol}, drop ${drop}`)];
  if (free && wait && !over) return [watch];
  if (free) return off(signed && !over ? 'Your one signing is used' : 'Signing opens again next week');
  if (mine && openDay !== null && !otherTie && facts.roster(openDay).includes(symbol)) return [act('move', `Move it in ${dayName(facts, openDay)}'s lineup`, 'ghost')];
  return [];
}

/** The page's frame: its header, the line on top, the buttons at the foot. */
export function pageModel(facts, symbol, ui) {
  const s = standing(facts, symbol, ui), move = facts.dayMove(symbol), turn = facts.stage === 'draft' ? turnOf(facts) : null;
  return {
    ...s, name: nameOf(facts.stock(symbol)), inDirection: facts.fitsDirection(symbol), price: money(facts.price(symbol)),
    /** What it did today, with an arrow beside it instead of a sign. */
    change: Number.isFinite(move) ? { text: percent(Math.abs(move)).replace('+', ''), way: wayOf(move) } : null,
    /** The seconds left on the player's own pick, while it is theirs. */
    clock: turn?.mine ? turn.seconds : null,
    status: statusOf(facts, s), actions: actionsOf(facts, s),
    alert: s.otherTie && { symbol: s.otherTie.symbol, text: splitLine(s.otherTie) },
  };
}
