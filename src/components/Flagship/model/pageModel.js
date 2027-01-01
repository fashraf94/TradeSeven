// src/components/Flagship/model/pageModel.js
//
// A STOCK'S OWN PAGE, the part its three views share: whose the stock is, which
// plan counts for it, how its day goes, and the one or two things the player
// can do about it.

import { DAYS, marketTime, money, percent, placeName, placeTimes, signed as points } from '../words';
import { tieModel } from './checkModel';
import { turnOf, whoTook } from './draftModel';
import { lately, roomFor } from './freeModel';
import { planPicture } from './planModel';

const LAST_PLACE = 6;

/**
 * Where a stock stands. `today` is how its day goes for whoever has it; `live` is the same when that is the day the plan
 * on the page is for: once a day has closed, the page shows the next day's plan.
 */
export function standing(facts, symbol) {
  const { phase, day, step, started, signed, state } = facts, lastDay = day === DAYS.length - 1, side = facts.sideOf(symbol), mine = side === 'mine', free = side === 'free', board = side === 'board', after = phase === 'after';
  const place = (mine ? facts.lineup(day) : side === 'rival' ? facts.rivalLineup(day) : []).indexOf(symbol), joins = mine && place < 0;
  const today = started && place >= 0 ? (mine ? facts.stockDay : facts.rivalDay)(symbol, day, step, place) : null, live = mine && !after ? today : null;
  const making = state.writing?.symbol === symbol ? state.writing.by : null, has = !making && (mine || free || board) && facts.hasPlan(symbol), wait = has && free ? facts.waits(symbol) : null;
  const planDay = joins ? signed.from : after ? day + 1 : free ? facts.joinDay : day, planPlace = mine ? Math.max(0, facts.lineup(planDay).indexOf(symbol)) : board ? 0 : LAST_PLACE;
  const start = wait?.price ?? (free ? facts.price(symbol) : facts.startOn(symbol, planDay)), style = live ? live.style : facts.styleFor(symbol), tie = tieModel(facts);
  return {
    symbol, side, mine, free, board, drafted: board && facts.draftBoard().team.includes(symbol), place, joins, today, live, making, has, wait, planDay, planPlace, start, style,
    nextWeek: free && started && lastDay, // too late for this week: nobody new plays after Friday's bell
    plan: has ? planPicture(facts, { symbol, style, place: planPlace, day: planDay, start, live: live && { x: live.x, hi: live.hi }, raiseTo: live?.aims.bank }) : null,
    tie: tie?.symbol === symbol ? tie : null, otherTie: tie && tie.symbol !== symbol ? tie : null,
  };
}

const TIMES = { '2x': 'twice', '1.5x': '1.5 times', '1x': 'once' };
const ENDED = { bank: 'The plan banked it at', out: 'The plan got out at' };

/** The line on top of the page: what is going on with this stock right now, and the few numbers behind it. */
function statusOf(facts, s) {
  const { symbol, side, mine, free, board, drafted, place, joins, today, making, has, wait, tie } = s, { day, started, over, signed, rival, state } = facts, fact = (text, ink = null) => ({ text, ink });
  const usual = fact(`${facts.stock(symbol).normalDayPct.toFixed(1)}% on a normal day`), did = lately(facts, symbol), ran = fact(`${did.text} ${did.span}`.trim(), { 1: 'up', [-1]: 'down' }[did.way]);
  const move = started && fact(percent(mine && today ? today.pct : facts.dayMove(symbol)), (mine && today ? today.pct : facts.dayMove(symbol)) >= 0 ? 'up' : 'down'), role = place >= 0 && fact(`your ${placeName(place)}`);
  const say = (text, ink, ...list) => ({ text, ink, facts: list });
  if (making) return say('They are writing a plan', 'teal', usual);
  if (board) return say(drafted ? 'On your team' : has ? 'On the board, with a plan' : 'On the board, no plan yet', has ? 'teal' : null, usual, fact('as your Star'));
  if (side === 'gone') return say(`${whoTook(facts, symbol)} took it`, null, usual);
  if (tie) return say('They split on this plan', 'gold', move, role, fact(tie.reached ? 'at its bank price' : tie.left));
  if (joins) return say(`Yours from ${DAYS[signed.from]}`, 'teal', fact(`takes the place of ${signed.drop}`));
  if (mine) {
    const end = today?.end, called = state.calls[day]?.by === 'you' ? 'You banked it at' : 'Banked at', closed = started && facts.step >= facts.closeStep;
    if (!started) return say('Starts at the open', null, role, fact(`points count ${TIMES[placeTimes(place)]}`));
    return say(end ? `${ENDED[end.why] || called} ${marketTime(end.seen)}` : closed ? 'It ran to the close' : 'In play', end ? (end.why === 'out' ? 'down' : 'up') : closed ? null : 'teal', move, role, fact(`${points(today.points)} points`, 'ink'));
  }
  if (side === 'rival') return say(`${rival.manager}'s ${placeName(Math.max(0, place))}`, 'rival', ...(started ? [move, fact(`${points(today.points)} points for them`, 'ink')] : [usual]));
  if (!free) return say('On another team', null, started || day > 0 ? ran : usual);
  if (over) return say('Nobody has it', null, ran);
  return say(!has ? 'A free agent, no plan yet' : wait ? 'The plan is waiting' : 'A free agent with a plan', !has ? null : wait ? 'gold' : 'teal', ran, usual);
}

/** What the player can do from here: one button, or two. `off` only says why there is none. */
function actionsOf(facts, s, ui) {
  const { symbol, mine, free, board, drafted, making, has, wait, tie, otherTie } = s, { canSign, over, signed, openDay, state } = facts;
  const act = (id, text, kind = 'primary') => ({ id, text, kind }), off = (text) => [act('off', text, 'off')], watch = act('watch', state.watching[symbol] ? 'Watching it' : 'Tell me when it starts', state.watching[symbol] ? 'watching' : 'primary');
  if (board) { // the clock runs on while they write, so the pick never waits for the plan
    if (drafted) return [];
    const pick = turnOf(facts).mine ? [act('draft', `Draft ${symbol}${has ? ' with this plan' : ''}`, 'you')] : off(making ? 'Writing the plan...' : 'Wait for your pick');
    return has || making ? pick : [act('write', 'Make a plan', 'ghost'), ...pick];
  }
  if (making) return off('Writing the plan...');
  if (tie) return [act('shadow', tie.shadow.verdict), act('coach', tie.coach.verdict, 'gold')];
  if (free && !has) return [act('write', 'Make a plan', 'you')];
  if (free && canSign) return wait ? [act('sign', 'Sign it now', 'ghost'), watch] : [act('sign', `Sign ${symbol}, drop ${roomFor(facts, ui).drop}`)];
  if (free && wait && !over) return [watch];
  if (free) return off(signed && !over ? 'Your one signing is used' : 'Signing opens again next week');
  if (mine && openDay !== null && !otherTie && facts.roster(openDay).includes(symbol)) return [act('move', `Move it in ${DAYS[openDay]}'s lineup`, 'ghost')];
  return [];
}

/** The page's frame: its header, the line on top, the buttons at the foot. */
export function pageModel(facts, symbol, ui) {
  const s = standing(facts, symbol), { name } = facts.stock(symbol), move = facts.dayMove(symbol), turn = s.board ? turnOf(facts) : null;
  return {
    ...s, name: name === symbol ? '' : name, inDirection: facts.fitsDirection(symbol), price: money(facts.price(symbol)),
    change: move === null ? null : { text: percent(Math.abs(move)).replace('+', ''), up: move >= 0 },
    /** The seconds left on the player's own pick, while it is theirs. */
    clock: turn?.mine ? turn.seconds : null,
    status: statusOf(facts, s), actions: actionsOf(facts, s, ui),
    alert: s.otherTie && { symbol: s.otherTie.symbol, text: `They split on ${s.otherTie.symbol}. You decide.` },
  };
}
