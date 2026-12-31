// src/flagship/sample/facts.js
//
// EVERYTHING THE SCREENS CAN ASK ABOUT THE SAMPLE WEEK, at one moment of it.
//
// factsOf(state) turns the sample's state (sampleGame.js) into questions with
// answers: who plays today, what a stock has made, what the two agents would
// do. The screens read a game only through these, so a live game can stand in
// this one's place by answering the same questions from the server.
//
// Points, plan prices, lineups, signings and the 2:00 PM check are the rules'
// own (../plan.js, ../lineup.js, ../week.js); nothing here works out a point.

import { PLACES, STYLE_BY_PUSH } from '../rules.js';
import { planAtCheck, planPrices, planWorth, playDay } from '../plan.js';
import { PICKS, byPlayer, ideaOf, rosterOf, seatOf, teamPick } from '../draft.js';
import { fellHard, lineupAfterSigning, teamLineup } from '../lineup.js';
import { coachOf } from '../coaches.js';
import { SLATE, stockOf } from './slate.js';
import { CHECK, CLOSE, WEEK, barsOf, closeBefore, lastDays, pathOf, priceAt, timeOf } from './market.js';
import { HOUSE, RIVAL, TEAMS, YOU } from './people.js';
import { boardFor, coachReads, coachScore, fitsDirection, isStudied, shadowReads, shadowScore, viewsAtCheck, waitFor } from './opinions.js';

export const SEATS = Object.freeze({ you: YOU, rival: RIVAL, house: HOUSE });

// ── The draft, from the picks alone ─────────────────────────────────────────

/** The player's picks so far, each with whose idea it was. */
export function draftHistory(picks, loadout) {
  const mine = [];
  picks.forEach((symbol, pick) => {
    if (seatOf(pick) !== YOU) return;
    const { shadow, coach } = boardFor(loadout, picks.slice(0, pick), mine.map((m) => m.symbol));
    mine.push({ symbol, pick, idea: ideaOf(symbol, { shadow: shadow[0], coach: coach[0] }) });
  });
  return mine;
}

/** What the player's two agents would draft next, and whose idea it is. */
export function teamChoice(picks, loadout) {
  const mine = draftHistory(picks, loadout);
  return teamPick({ ...boardFor(loadout, picks, mine.map((m) => m.symbol)), taken: picks, ideas: mine.map((m) => m.idea) });
}

/** The next pick, whoever makes it. A rival takes the first stock left on its own list. */
export function nextPick(picks, loadout) {
  const seat = seatOf(picks.length);
  if (seat === YOU) return teamChoice(picks, loadout).symbol;
  const open = (symbol) => !picks.includes(symbol);
  return TEAMS[seat].wants.find(open) ?? SLATE.find((s) => open(s.symbol) && !fitsDirection(s.symbol, loadout)).symbol;
}

/** The whole draft: the picks still to come are filled in the way the teams would make them. */
export function finishDraft(picks, loadout) {
  let all = picks;
  while (all.length < PICKS) all = [...all, nextPick(all, loadout)];
  return all;
}

export const onTheClock = (picks) => picks.length < PICKS && seatOf(picks.length) === YOU && byPlayer(picks.length);
export const teamsTurn = (picks) => picks.length < PICKS && seatOf(picks.length) === YOU && !byPlayer(picks.length);

// ── One moment of the week ──────────────────────────────────────────────────

const sum = (list) => list.reduce((a, b) => a + b, 0);
/** Highest first. Two that come out even go by name, so a rounding error in the last digit never decides a place. */
const bestFirst = (list, of) => list.slice().sort((a, b) => Math.round((of(b) - of(a)) * 1e6) || a.localeCompare(b));
/** Each answer is worked out once per moment. */
const remember = (fn) => { const seen = new Map(); return (...args) => { const key = args.join('|'); if (!seen.has(key)) seen.set(key, fn(...args)); return seen.get(key); }; };

export function factsOf(state) {
  const { phase, day, step, loadout, study, orders, signed, calls } = state;
  const coach = coachOf(loadout.coach), started = phase !== 'before', over = phase === 'over', live = phase === 'open' || phase === 'check';
  const seen = started ? step : 0;

  // the teams
  const everyPick = remember(() => finishDraft(state.picks, loadout));
  const drafted = remember((seat) => rosterOf(everyPick(), seat));
  const roster = remember((d) => (signed && d >= signed.from ? drafted(YOU).map((s) => (s === signed.drop ? signed.symbol : s)) : drafted(YOU)));
  const studied = (symbol, d) => isStudied(symbol, d, study);
  const known = (d) => roster(d).filter((s) => studied(s, d));

  // the lineups
  const planned = remember((d) => teamLineup({
    roster: roster(d), studied: known(d),
    shadow: bestFirst(roster(d), (s) => shadowReads(s, d, loadout, study)),
    coach: bestFirst(roster(d), (s) => coachReads(s, d, loadout)),
    fell: orders.fell === 'support' && d > 0 ? roster(d).filter((s) => fellHard(stockOf(s).week[d - 1], stockOf(s).normalDayPct)) : [],
  }));
  const lineup = remember((d) => {
    const own = state.lineups[d];
    if (!own) return planned(d);
    return signed && own.includes(signed.drop) && d >= signed.from ? lineupAfterSigning({ lineup: own, add: signed.symbol, drop: signed.drop, studied: known(d) }) : own;
  });
  /** A rival's seven: its own coach's order, moved a little by the last two days. */
  const rivalLineup = remember((d, seat = RIVAL) => {
    const { wants } = TEAMS[seat], rank = (s) => (wants.includes(s) ? wants.indexOf(s) : SLATE.length), turn = seat === RIVAL ? 1.2 : -1.2;
    return bestFirst(drafted(seat), (s) => -rank(s) - turn * lastDays(s, d));
  });
  /** The day whose lineup can still change: today before the bell, else tomorrow. */
  const openDay = over ? null : !started ? day : day < WEEK.length - 1 ? day + 1 : null;

  // the plans
  const startStyle = STYLE_BY_PUSH[loadout.push];
  /** How bold a stock's plan is at a moment: the last word on it, else the coach's push. With no moment: right now. */
  const styleAt = (symbol, d = Infinity, at = CLOSE) => {
    const words = (state.styles[symbol] || []).filter((c) => c.day < d || (c.day === d && c.step <= at));
    return words.length ? words[words.length - 1].style : startStyle;
  };
  const stylesOn = (symbol, d) => [
    { at: WEEK[d].openMs, style: styleAt(symbol, d - 1) },
    ...(state.styles[symbol] || []).filter((c) => c.day === d).map((c) => ({ at: timeOf(d, c.step), style: c.style })),
  ];
  const inputOf = (symbol, d, upTo, place) => ({
    symbol, role: PLACES[place], normalDayPct: stockOf(symbol).normalDayPct, lastClose: closeBefore(symbol, d), session: WEEK[d],
    bars: barsOf(symbol, d, upTo), close: upTo === CLOSE ? priceAt(symbol, d, CLOSE) : null,
  });
  /** What was decided about a stock at the check. While the two are still arguing, a plan that has reached its price stays open. */
  const callFor = (symbol, d, upTo) => {
    if (upTo < CHECK) return null;
    if (calls[d]) return calls[d].symbol === symbol ? calls[d] : null;
    const open = d === day && phase === 'check' ? check(d) : null;
    return open?.symbol === symbol && open.reached ? { how: 'raise', at: WEEK[d].checkMs, reached: true, raiseTo: open.raiseTo } : null;
  };
  /** One of the player's stocks on a day, up to a moment, in a place of the lineup. `call` asks how it would go with another decision. */
  const stockDay = (symbol, d, upTo, place, call) => playDay({ ...inputOf(symbol, d, upTo, place), styles: stylesOn(symbol, d), call: call === undefined ? callFor(symbol, d, upTo) : call });
  /** A rival's stock. Everyone else plays Balanced plans all week. */
  const rivalDay = (symbol, d, upTo, place) => playDay(inputOf(symbol, d, upTo, place));

  /** What a plan's prices and its two ends are worth, for any stock, style and place. */
  const planOf = (symbol, { style, place, start }) => {
    const { normalDayPct } = stockOf(symbol), plan = { start, normalDayPct, style };
    return { style, ...planPrices(plan), ...planWorth({ symbol, role: PLACES[place], ...plan }) };
  };

  // the 2:00 PM check
  const check = remember((d) => {
    const { checkMs } = WEEK[d];
    if (!checkMs) return null;
    const found = planAtCheck(lineup(d).map((s, place) => ({ ...inputOf(s, d, CHECK, place), styles: stylesOn(s, d) })), checkMs);
    return found && { ...found, checkMs, style: styleAt(found.symbol, d, CHECK), views: viewsAtCheck(found, d, loadout) };
  });
  /** What a decision was worth: how the day ended with it, against how it would have ended without. Null until the day has closed. */
  const callWorth = (d) => {
    const call = calls[d];
    if (!call || d > day || (d === day && seen < CLOSE)) return null;
    const place = lineup(d).indexOf(call.symbol), ends = (how) => stockDay(call.symbol, d, CLOSE, place, { ...call, how, at: WEEK[d].checkMs }).points;
    const banked = ends('bank'), left = ends(call.reached ? 'raise' : 'keep');
    return { ...call, day: d, place, worth: call.how === 'bank' ? banked - left : left - banked };
  };

  // the points
  const myPoints = remember((d, upTo) => sum(lineup(d).map((s, k) => stockDay(s, d, upTo, k).points)));
  const seatPoints = remember((d, upTo, seat = RIVAL) => sum(rivalLineup(d, seat).map((s, k) => rivalDay(s, d, upTo, k).points)));
  const before = Array.from({ length: day }, (_, d) => d);
  const today = { mine: started ? myPoints(day, step) : 0, theirs: started ? seatPoints(day, step) : 0 };
  const week = { mine: sum(before.map((d) => myPoints(d, CLOSE))) + today.mine, theirs: sum(before.map((d) => seatPoints(d, CLOSE))) + today.theirs };
  /** A team's week so far, by seat. */
  const seatWeek = (seat) => (seat === YOU ? week.mine : sum(before.map((d) => seatPoints(d, CLOSE, seat))) + (started ? seatPoints(day, step, seat) : 0));

  // the free agents
  const closed = phase === 'after' || over ? day + 1 : day; // the days that have closed
  /** What a stock did over the last two closed days and today, in percent. */
  const moved = (symbol) => sum(stockOf(symbol).week.slice(Math.max(0, closed - 2), closed)) + (live ? pathOf(symbol, day)[step] : 0);
  const rate = (symbol, team) => {
    const run = moved(symbol) / stockOf(symbol).normalDayPct;
    return { symbol, shadow: shadowScore(symbol, loadout, study) + run * 16 + (stockOf(symbol).setup === 'breakout' ? 8 : 0), coach: coachScore(symbol, loadout, team) + run * 6 * (loadout.coach === 'contrarian' ? -1 : 1) };
  };
  const free = remember(() => [...SLATE.map((s) => s.symbol).filter((s) => !everyPick().includes(s) && s !== signed?.symbol), ...(signed ? [signed.drop] : [])].map((s) => rate(s, roster(day))));
  const price = (symbol) => (started ? priceAt(symbol, day, step) : closeBefore(symbol, day));
  const waits = (symbol) => waitFor(symbol, loadout, roster(day), price(symbol));

  return {
    state, loadout, coach, study, orders, signed, phase, day, step: seen, started, over, live,
    stock: stockOf, everyPick, drafted, roster, studied, planned, lineup, rivalLineup, openDay,
    startStyle, styleAt, stockDay, rivalDay, planOf,
    myPoints, seatPoints, today, week, lead: week.mine - week.theirs, seatWeek,
    check, callWorth, closed, moved, rate, free, price, waits,
    canSign: !signed && !over && (phase === 'before' || day < WEEK.length - 1),
    /** The next opening bell that has not rung, as a day of the week. */
    nextBell: started ? day + 1 : day,
  };
}
