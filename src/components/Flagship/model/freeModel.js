// src/components/Flagship/model/freeModel.js
//
// FREE AGENTS: the player asks, the team answers. Each agent names one stock
// and its plan stands open on a card; the rest of the market follows in the
// order that fits the question. With a big gap in the score two of our own are
// part of the answer, played bolder or safer.

import { DAYS, SETUPS, money, percent, placeName } from '../words';
import { tappedNow } from '../uiState';
import { canStudy } from './huddleLine';
import { drawPlan } from './planModel';
import { likedBy, voicesOf } from './voicesModel';

const QUESTIONS = Object.freeze([
  { id: 'up', big: true, lead: 'How can we', text: 'catch up?' }, { id: 'safe', big: true, lead: 'How can we', text: 'protect our lead?' },
  { id: 'beat', text: 'Who beats ours?' }, { id: 'fit', text: 'Who fits us?' }, { id: 'move', text: 'Who is moving?' },
]);
/** The question the score asks for, in full: 'How can we catch up?' Null while the gap is small. */
export function gapQuestion({ behind, ahead }) {
  const q = QUESTIONS.find(({ id }) => id === (behind ? 'up' : ahead ? 'safe' : null));
  return q ? { id: q.id, text: `${q.lead} ${q.text}` } : null;
}
/** Can a free agent join right now: somebody wrote its plan, and the plan does not wait for a price. */
export const canJoin = (facts, symbol) => facts.canSign && facts.hasPlan(symbol) && !facts.waits(symbol);
/** Somebody new starts in the last place of the lineup, a Support. */
const LAST_PLACE = 6;
/** The questions whose list ends with the stocks nobody has written a plan for. */
const PLANS_FIRST = ['up', 'safe', 'move'];

/** What a waiting plan waits for, in a few words. */
export const waitWords = (wait) => (wait.price === null ? `Waits for ${wait.why} to leave` : `Starts ${wait.above ? 'above' : 'below'} ${money(wait.price)}`);

/** Nothing has moved yet: it is before the week's first bell. */
const isQuiet = (facts) => facts.closed === 0 && !facts.started;
/** Over which days facts.moved counts. */
const spanOf = (facts) => (facts.closed === 0 ? (facts.started ? 'today' : 'last week') : facts.closed === 1 ? 'so far' : 'in two days');
/** What a stock did lately: its move with the days it counts, and before the week what its chart looks like. */
export function lately(facts, symbol) {
  if (isQuiet(facts)) return { text: SETUPS[facts.stock(symbol).setup].line, span: '', way: 0 };
  const move = facts.moved(symbol);
  return { text: percent(move), span: spanOf(facts), way: move >= 0 ? 1 : -1 };
}

/** The plan a free agent comes with: as a Support, from the price it waits for or from the price of the moment. */
const planFor = (facts, symbol, wait) => drawPlan(facts, { symbol, style: facts.styleFor(symbol), place: LAST_PLACE, day: facts.joinDay, start: wait?.price ?? facts.price(symbol) });

/** Who leaves for somebody new: the player's pick, else the first one the team would let go. */
export function roomFor(facts, ui) {
  const { shadow, coach, choices } = facts.makesRoom(), drop = choices.includes(ui.drop) ? ui.drop : choices[0];
  const by = (s) => (s === shadow && s === coach ? { who: 'both', text: 'Both say this one' } : s === shadow ? { who: 'shadow', text: "Shadow's choice" } : s === coach ? { who: 'coach', text: "Coach's choice" } : { who: null, text: 'Another option' });
  return { drop, choices: choices.map((symbol) => ({ symbol, on: symbol === drop, by: by(symbol) })) };
}

/** The stock on the card: the one just signed, the one the player tapped, else Shadow's pick. */
function onTheCard(facts, ui) {
  const tapped = tappedNow(ui, facts);
  return facts.signed?.symbol ?? (tapped?.side === 'free' && facts.sideOf(tapped.symbol) === 'free' ? tapped.symbol : facts.answer().shadow);
}

/** The free agent the team puts before the player, while one can be signed and nobody is looking. */
export const freeHero = (facts, ui) => (facts.canSign && !facts.state.looking ? onTheCard(facts, ui) : null);

function cardModel(facts, symbol, room) {
  const { signed, canSign, state, joinDay, day, started, study } = facts, { shadow, coach } = facts.answer(), { name } = facts.stock(symbol);
  const making = state.writing?.symbol === symbol ? state.writing.by : null, has = !making && facts.hasPlan(symbol), wait = has && !signed ? facts.waits(symbol) : null;
  const place = signed ? Math.max(0, facts.lineup(joinDay).indexOf(symbol)) : LAST_PLACE, says = voicesOf(facts, { symbol, side: 'free' }), quiet = ({ line }) => ({ line });
  const plan = !has ? null : signed ? drawPlan(facts, { symbol, style: facts.styleFor(symbol), place, day: joinDay }) : planFor(facts, symbol, wait);
  const goldCard = canSign && symbol === coach && symbol !== shadow, named = canSign && (symbol === shadow || symbol === coach);
  return {
    symbol, name: name === symbol ? '' : name, inDirection: facts.fitsDirection(symbol), lately: lately(facts, symbol), tint: goldCard ? 'coach' : 'shadow',
    head: named ? null : signed ? { text: 'Your new signing', who: 'shadow' } : canSign ? { text: 'You are looking at', who: null } : { text: 'The one we left', who: 'shadow' },
    making: making && (making === 'coach' ? 'Coach is writing the trade...' : 'Shadow is checking the reason...'), plan,
    planTitle: plan && `${plan.label} plan`, planLine: wait ? waitWords(wait) : signed ? `as your ${placeName(place)}` : 'as a Support', waits: !!wait,
    // a verdict on signing it makes no sense once there is no signing left
    shadow: canSign ? says.shadow : quiet(says.shadow), coach: canSign ? says.coach : quiet(says.coach),
    can: making ? 'wait' : !has ? 'write' : signed ? 'signed' : !canSign ? 'see' : wait ? 'watch' : 'sign',
    sign: `Sign ${symbol}, drop ${room.drop}`, watching: !!state.watching[symbol],
    joined: signed && {
      line: `${signed.from > day || (signed.from === day && !started) ? `Joins ${signed.from === day ? 'today' : DAYS[signed.from]}` : 'On your team'}. ${signed.drop} left.`,
      study: canStudy(facts, symbol),
      studied: study[symbol] == null ? '' : study[symbol] <= day ? 'Shadow studied it. It can be a Star.' : `Shadow studies it tonight. It can be a Star ${study[symbol] < DAYS.length ? `from ${DAYS[study[symbol]]}` : 'next week'}.`,
    },
  };
}

/** The other half of the answer: two of ours with a bolder or a safer plan, and what that changes. */
export function oursModel(facts, question) {
  return facts.ours(question).map(({ symbol, by, style }) => {
    const { joinDay, startStyle } = facts, place = facts.lineup(joinDay).indexOf(symbol), own = facts.styleAt(symbol), on = own === style, picture = (s) => drawPlan(facts, { symbol, style: s, place, day: joinDay });
    const now = picture(style), was = picture(on ? startStyle : own);
    return { symbol, by, on, role: placeName(place), win: now.win, lose: now.lose, winWas: was.win, loseWas: was.lose, text: on ? 'Undo' : `Make it ${now.label.toLowerCase()}`, to: on ? startStyle : style };
  });
}

function rowsOf(facts, hero, drop) {
  const { asks, pool } = facts.answer(), { joinDay } = facts, quiet = isQuiet(facts), rated = new Map(facts.free().map((f) => [f.symbol, f.shadow + f.coach]));
  const rows = pool.filter((symbol) => symbol !== hero).map((symbol) => {
    const has = facts.hasPlan(symbol), wait = has ? facts.waits(symbol) : null, moving = asks === 'move' && !quiet, did = moving && lately(facts, symbol), plan = has ? planFor(facts, symbol, wait) : null;
    return {
      symbol, sum: rated.get(symbol), win: plan?.win, lose: plan?.lose, has, likes: likedBy(facts, symbol),
      read: moving ? `${did.text} ${did.span}` : wait ? waitWords(wait) : SETUPS[facts.stock(symbol).setup].line, ink: moving ? (did.way > 0 ? 'up' : 'down') : wait ? 'wait' : null,
    };
  });
  if (asks === 'beat') { // the one of ours that would go stands where it would, so everything above it beats ours
    const team = facts.roster(joinDay), own = facts.rate(drop, team.filter((s) => s !== drop)), sum = own.shadow + own.coach, at = rows.findIndex((r) => r.sum < sum);
    const { win, lose } = drawPlan(facts, { symbol: drop, style: facts.styleFor(drop), place: Math.max(0, facts.lineup(joinDay).indexOf(drop)), day: joinDay });
    rows.splice(at < 0 ? rows.length : at, 0, { symbol: drop, ours: true, has: true, win, lose, read: 'Ours. First to go.' });
  }
  const bare = PLANS_FIRST.includes(asks) ? rows.findIndex((r) => !r.has) : -1;
  return rows.map((row, k) => ({ ...row, first: k === bare }));
}

export function freeModel(facts, ui) {
  const { canSign, question, behind, ahead, lead, state } = facts, team = facts.answer(), { asks } = team, hero = onTheCard(facts, ui), room = roomFor(facts, ui);
  const gap = behind ? 'up' : ahead ? 'safe' : null, asked = canSign ? asks : gap, ours = oursModel(facts, asked);
  const big = QUESTIONS.filter((q) => q.big), lit = (q) => ({ ...q, on: question === q.id });
  return {
    open: canSign, big: (ahead ? big.reverse() : big).map(lit), small: QUESTIONS.filter((q) => !q.big).map(lit),
    looking: canSign && state.looking ? { title: `Looking at ${facts.free().length} free agents`, line: question === 'safe' ? 'Only calm ones, with a safe plan.' : 'Only big movers, with a bold plan.' } : null,
    say: { up: behind ? `We trail by ${-lead}. A bold plan can win that back.` : 'Bold plans. They win more and lose more.', safe: ahead ? `We lead by ${lead}. A safe plan keeps it.` : 'Safe plans. They win less and lose less.' }[asks] || '',
    // what each agent brought back
    picks: !canSign ? null : team.shadow === team.coach ? { both: { symbol: team.shadow, on: hero === team.shadow } } : { shadow: { symbol: team.shadow, on: hero === team.shadow }, coach: { symbol: team.coach, on: hero === team.coach } },
    card: cardModel(facts, hero, room), room,
    left: canSign ? 'One signing a week' : facts.signed ? 'Your one signing is used' : 'Opens again next week',
    ours, oursTitle: !ours.length ? null : canSign ? { up: 'Or play one of ours bolder', safe: 'Or play one of ours safer' }[asked] : behind ? `We trail by ${-lead}. Play one of ours bolder` : `We lead by ${lead}. Play one of ours safer`,
    title: { up: 'More bold plans', safe: 'More safe plans', beat: `Ranked against ${room.drop}`, fit: `Fits ${facts.direction.name}`, move: isQuiet(facts) ? 'Moving into the week' : 'Moving the most', none: 'Nothing free fits it', all: 'Everyone else' }[asks],
    rows: rowsOf(facts, hero, room.drop),
  };
}

/** What the team says on this tab, in the Huddle's button. */
export function freeLine(facts, ui) {
  const { signed, canSign, state } = facts, { shadow, coach } = facts.answer(), say = (who, text) => ({ who, text });
  if (signed) return say('shadow', canStudy(facts, signed.symbol) ? `Give me one night with ${signed.symbol}.` : `${signed.symbol} is ours now. I am watching it.`);
  if (!canSign) return say('shadow', 'Signings open again next week.');
  if (state.looking) return say('both', 'We are looking at every one of them.');
  if (shadow === coach) return say('both', `We both want ${shadow}.`);
  return onTheCard(facts, ui) === coach ? say('shadow', `I would take ${shadow} first.`) : say('coach', `I would take ${coach} first.`);
}
