// src/components/Flagship/model/freeModel.js
//
// FREE AGENTS: the player asks, the team answers. Each agent names one stock
// and its plan stands open on a card; the rest of the market follows in the
// order that fits the question. With a big gap in the score two of our own are
// part of the answer, played bolder or safer.

import { chartWords, dayName, inPoints, money, nameOf, percent, placeName, score, sentences, shortDay, wayOf } from '../words';
import { noPrice } from './faceModel';
import { canStudy, foundBy } from './huddleLine';
import { patternName, restsOn } from './patternModel';
import { drawPlan, endsLabel, ownPlan } from './planModel';
import { coachOn, likedBy, voicesOf } from './voicesModel';

const QUESTIONS = Object.freeze([
  { id: 'up', big: true, lead: 'How can we', text: 'catch up?' }, { id: 'safe', big: true, lead: 'How can we', text: 'protect our lead?' },
  { id: 'beat', text: 'Who beats ours?' }, { id: 'fit', text: 'Who fits us?' }, { id: 'move', text: 'Who is moving?' },
]);
/** The question the score asks for, in full: 'How can we catch up?' Null while the gap is small. */
export function gapQuestion({ behind, ahead }) {
  const q = QUESTIONS.find(({ id }) => id === (behind ? 'up' : ahead ? 'safe' : null));
  return q ? { id: q.id, text: `${q.lead} ${q.text}` } : null;
}
/** Can a free agent join right now in the place of `drop`: somebody wrote its plan, and the plan does not wait for anything. */
export const canJoin = (facts, symbol, drop) => facts.canSign && facts.hasPlan(symbol) && !facts.waits(symbol, drop);
/** The questions whose list ends with the stocks nobody has written a plan for. */
const PLANS_FIRST = ['up', 'safe', 'move'];

/** What a waiting plan waits for, in a few words. */
const waitWords = (wait) => (wait.price === null ? `Waits for ${wait.why} to leave` : `Starts ${wait.above ? 'above' : 'below'} ${money(wait.price)}`);

/** Nothing has moved yet: it is before the week's first bell. */
const isQuiet = (facts) => facts.closed === 0 && !facts.started;
/** Over which days facts.moved counts: the last two that have closed, and today while it is on. */
const spanOf = ({ closed, live }) => (closed === 0 ? 'today' : closed === 1 ? 'so far' : live ? 'in three days' : 'in two days');
/** What a stock did lately: its move with the days it counts. Before the week it has none (`moved` false), only a chart, and a stock nobody has a price for has none at all. */
export function lately(facts, symbol) {
  if (isQuiet(facts)) return { text: chartWords(facts, symbol), span: '', way: 0, moved: false };
  const move = facts.moved(symbol);
  return Number.isFinite(move) ? { text: percent(move), span: spanOf(facts), way: wayOf(move), moved: true } : { text: noPrice(facts), span: '', way: 0, moved: false };
}

/** The plan a free agent comes with: in the place it would start in for `drop`, from the price it waits for or from the price of the moment. */
const planFor = (facts, symbol, wait, drop) => drawPlan(facts, { symbol, style: facts.styleFor(symbol), place: facts.joinPlace(symbol, drop), day: facts.joinDay, start: wait?.price ?? facts.price(symbol) });

/** Who leaves for somebody new: the player's pick, else the first one the team would let go. A stock that waits for one of ours to leave has that one among them. */
export function roomFor(facts, ui, symbol) {
  const { shadow, coach, choices } = facts.makesRoom(symbol), drop = choices.includes(ui.drop) ? ui.drop : choices[0];
  const by = (s) => (s === shadow && s === coach ? { who: 'both', text: 'Both say this one' } : s === shadow ? { who: 'shadow', text: "Shadow's choice" } : s === coach ? { who: 'coach', text: "Coach's choice" } : { who: null, text: 'Another option' });
  return { drop, choices: choices.map((symbol) => ({ symbol, on: symbol === drop, by: by(symbol) })) };
}

/** The stock on the card: the one just signed, the one the player put there as long as it is free, else the one the team puts forward. Null when nobody named one. */
const onTheCard = (facts, { card }) => facts.signed?.symbol ?? (card && facts.sideOf(card) === 'free' ? card : foundBy(facts).symbol);

/** The free agent the team puts before the player, while one can be signed and nobody is looking. */
export const freeHero = (facts, ui) => (facts.canSign && !facts.state.looking ? onTheCard(facts, ui) : null);

/** What a night with a stock is good for, once the player asked for one. */
export function nightLine(facts, symbol) {
  const from = facts.study[symbol];
  return from == null ? '' : from <= facts.day ? 'Shadow studied it. It can be a Star.' : `Shadow studies it tonight. It can be a Star ${from < facts.days.length ? `from ${dayName(facts, from)}` : 'next week'}.`;
}

function cardModel(facts, symbol, room) {
  const { signed, canSign, state, day, step, started, phase } = facts, { shadow, coach } = facts.answer(), { drop } = signed || room;
  // the card's plan is for the day somebody new would join; a newcomer that plays already has today's, as on its own page
  const plays = !!signed && signed.from <= day && started && phase !== 'after', on = plays ? day : facts.joinDay;
  const making = state.writing[symbol] || null, has = !making && facts.hasPlan(symbol), wait = has && !signed ? facts.waits(symbol, room.drop) : null;
  const place = signed ? Math.max(0, facts.lineup(on).indexOf(symbol)) : facts.joinPlace(symbol, drop), says = voicesOf(facts, { symbol, side: 'free', drop }), quiet = ({ line }) => ({ line });
  const plan = !has ? null : signed ? ownPlan(facts, { symbol, place, day: on, live: plays ? facts.stockDay(symbol, day, step, place) : null }) : planFor(facts, symbol, wait, drop);
  const goldCard = canSign && symbol === coach && symbol !== shadow, named = canSign && (symbol === shadow || symbol === coach), joins = signed && (signed.from > day || (signed.from === day && !started));
  const made = signed && !joins ? facts.made(symbol) : null;
  return {
    symbol, name: nameOf(facts.stock(symbol)), inDirection: facts.fitsDirection(symbol), lately: lately(facts, symbol), tint: goldCard ? 'coach' : 'shadow',
    head: named ? null : signed ? { text: 'Your new signing', who: 'shadow' } : canSign || symbol !== shadow ? { text: 'You are looking at', who: null } : { text: "First on Shadow's list", who: 'shadow' },
    making: making && (making === 'coach' ? 'Coach is writing the trade...' : 'Shadow is checking the reason...'), plan,
    rests: plan && restsOn(facts, symbol, plan.style, on), planTitle: plan && `${plan.label} plan`, planLine: wait ? waitWords(wait) : `as ${signed ? 'your' : 'a'} ${placeName(place)}`, waits: !!wait,
    // a verdict on signing it makes no sense once there is no signing left
    shadow: canSign ? says.shadow : quiet(says.shadow), coach: canSign ? says.coach : quiet(says.coach),
    can: making ? 'wait' : !has ? 'write' : signed ? 'signed' : !canSign ? 'see' : wait ? 'watch' : 'sign',
    sign: `Sign ${symbol}, drop ${room.drop}`, watching: !!state.watching[symbol],
    joined: signed && {
      line: joins ? `Joins ${signed.from === day ? 'today' : dayName(facts, signed.from)}. ${signed.drop} leaves at the bell.` : sentences(`On your team. ${signed.drop} left.`, made !== null && `It made you ${inPoints(made)}.`),
      study: canStudy(facts, symbol),
      studied: nightLine(facts, symbol),
    },
  };
}

/** From when a word on the plan of one of ours counts: the day, its place then, and how that day goes. Today while its plan runs, else the next day it plays. */
export function changesOn(facts, symbol) {
  const { day, step, started, live, closeStep } = facts, place = facts.lineup(day).indexOf(symbol), today = live && place >= 0 && step < closeStep ? facts.stockDay(symbol, day, step, place) : null;
  if (today && !today.end) return { day, place, live: today };
  const next = started ? day + 1 : day;
  return { day: next, place: facts.lineup(next).indexOf(symbol), live: null };
}

/** The other half of the answer: two of ours with a bolder or a safer plan, and what that changes. What counts from a later day says which. */
export function oursModel(facts, question) {
  return facts.ours(question).map(({ symbol, by, style }) => {
    const { day, place, live } = changesOn(facts, symbol), own = facts.styleAt(symbol), on = own === style, before = facts.styleBefore(symbol);
    const as = (s) => (s === own ? ownPlan(facts, { symbol, place, day, live }) : drawPlan(facts, { symbol, style: s, place, day, live })), now = as(style), was = as(on ? before : own);
    return {
      symbol, by, on, role: `${placeName(place)}${day > facts.day ? `, ${shortDay(facts, day)}` : ''}`, pattern: patternName(facts, symbol, style, day), win: now.win, lose: now.lose, winWas: was.win, loseWas: was.lose, ends: endsLabel(now), endsWas: endsLabel(was),
      text: on ? 'Undo' : `Make it ${now.label.toLowerCase()}`, to: on ? before : style,
    };
  });
}

/** What both agents together make of one of ours, next to the rest of the team: what a free agent is ranked against. */
const rateOurs = (facts, symbol) => { const { shadow, coach } = facts.rate(symbol, facts.roster(facts.joinDay).filter((s) => s !== symbol)); return shadow + coach; };

function rowsOf(facts, hero, drop) {
  const { asks, pool } = facts.answer(), { joinDay, closed } = facts, moving = asks === 'move' && closed > 0, rated = new Map(facts.free().map((f) => [f.symbol, f.shadow + f.coach]));
  // who moves is ordered by the days that have closed, so those are the ones a row shows
  const when = closed === 1 ? `on ${dayName(facts, 0)}` : `${shortDay(facts, closed - 2)} and ${shortDay(facts, closed - 1)}`;
  const rows = pool.filter((symbol) => symbol !== hero).map((symbol) => {
    const has = facts.hasPlan(symbol), wait = has ? facts.waits(symbol, drop) : null, ran = moving ? facts.ran(symbol) : null, plan = has ? planFor(facts, symbol, wait, drop) : null;
    return {
      symbol, sum: rated.get(symbol), win: plan?.win ?? null, lose: plan?.lose ?? null, ends: plan && endsLabel(plan), has, likes: likedBy(facts, symbol, drop),
      read: moving ? (Number.isFinite(ran) ? `${percent(ran)} ${when}` : noPrice(facts)) : wait ? waitWords(wait) : (plan && patternName(facts, symbol, plan.style, joinDay)) || chartWords(facts, symbol), ink: moving ? { 1: 'up', [-1]: 'down' }[wayOf(ran)] ?? null : wait ? 'wait' : null,
    };
  });
  if (asks === 'beat') { // the one of ours that would go stands where it would, so everything above it beats ours
    const sum = rateOurs(facts, drop), at = rows.findIndex((r) => r.sum <= sum), plan = ownPlan(facts, { symbol: drop, place: Math.max(0, facts.lineup(joinDay).indexOf(drop)), day: joinDay });
    rows.splice(at < 0 ? rows.length : at, 0, { symbol: drop, ours: true, has: true, win: plan.win, lose: plan.lose, ends: endsLabel(plan), read: 'Ours. First to go.' });
  }
  const bare = PLANS_FIRST.includes(asks) ? rows.findIndex((r) => !r.has) : -1;
  return rows.map((row, k) => ({ ...row, first: k === bare }));
}

export function freeModel(facts, ui) {
  const { canSign, question, behind, ahead, lead, state, direction } = facts, team = facts.answer(), { asks } = team, hero = onTheCard(facts, ui), room = roomFor(facts, ui, hero);
  const gap = behind ? 'up' : ahead ? 'safe' : null, asked = canSign ? asks : gap, ours = oursModel(facts, asked), card = hero && cardModel(facts, hero, room);
  const big = QUESTIONS.filter((q) => q.big), lit = (q) => ({ ...q, on: question === q.id });
  const pick = (symbol) => ({ symbol: symbol ?? null, on: !!symbol && hero === symbol });
  const looks = { title: `Looking at ${facts.free().length} free agents`, line: question === 'safe' ? 'Only calm ones, with a safe plan.' : 'Only big movers, with a bold plan.' };
  return {
    // the question the score asks for stands first; like the answer it goes by the last close, so the two do not trade places while a day is on
    open: canSign, big: (facts.stoodAhead ? big.reverse() : big).map(lit), small: QUESTIONS.filter((q) => !q.big && (direction || q.id !== 'fit')).map(lit), // without a direction of the player's own there is nothing to fit
    looking: canSign && state.looking ? looks : !card ? { title: 'Nobody named one yet', line: 'They are still looking.' } : null,
    say: {
      up: behind ? `We trail by ${score(-lead)}. A bold plan can win ${card?.plan?.works >= -lead ? '' : 'some of '}that back.` : 'Bold plans. They win more and lose more.',
      safe: ahead ? `We lead by ${score(lead)}. A safe plan keeps it.` : 'Safe plans. They win less and lose less.',
      beat: card && !facts.free().some((f) => f.shadow + f.coach > rateOurs(facts, room.drop)) ? `Nobody free beats ${room.drop} right now. These come closest.` : '',
      none: `Nothing free fits ${direction?.name}. These come closest.`,
    }[asks] || '',
    // what each agent brought back; one that has no answer yet has no stock
    picks: !canSign || !card ? null : team.shadow === team.coach ? { both: pick(team.shadow) } : { shadow: pick(team.shadow), coach: pick(team.coach) },
    card, room,
    left: canSign ? 'One signing a week' : facts.signed ? 'Your one signing is used' : 'Opens again next week',
    ours, oursTitle: !ours.length ? null : canSign ? { up: 'Or play one of ours bolder', safe: 'Or play one of ours safer' }[asked] : behind ? `We trail by ${score(-lead)}. Play one of ours bolder` : `We lead by ${score(lead)}. Play one of ours safer`,
    title: { up: 'More bold plans', safe: 'More safe plans', beat: `Ranked against ${room.drop}`, fit: `Fits ${direction?.name}`, move: facts.closed === 0 ? 'Moving into the week' : 'Moving the most', none: 'Everyone else', all: 'Everyone else' }[asks],
    rows: card ? rowsOf(facts, hero, room.drop) : [],
  };
}

/** What the team says on this tab, in the Huddle's button. A coach that named a stock which is not its kind says so, and one that has no answer yet is not spoken for. */
export function freeLine(facts, ui) {
  const { signed, canSign, state } = facts, { shadow, coach } = facts.answer(), say = (who, text) => ({ who, text });
  if (signed) return say('shadow', canStudy(facts, signed.symbol) ? `Give me one night with ${signed.symbol}.` : `${signed.symbol} is ours now. I am watching it.`);
  if (!canSign) return say('shadow', 'Signings open again next week.');
  if (state.looking) return say('both', 'We are looking at every one of them.');
  const wants = !!coach && coachOn(facts, coach, roomFor(facts, ui, coach).drop).wants, first = shadow && coach ? ' first' : '';
  if (!shadow && !coach) return say('both', 'We are still looking.');
  if (shadow === coach && wants) return say('both', `We both want ${shadow}.`);
  if (!coach || shadow === coach) return say('shadow', `I would take ${shadow}.`);
  return shadow && onTheCard(facts, ui) === coach ? say('shadow', `I would take ${shadow} first.`) : say('coach', wants ? `I would take ${coach}${first}.` : `If we must sign one, ${coach}.`);
}
