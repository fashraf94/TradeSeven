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

import { GROUP as GROUP_RULE, PLACES, STYLE_BY_PUSH } from '../rules.js';
import { planAtCheck, planPrices, planWorth, playDay, raisedFrom, turnPrice, turnedBy } from '../plan.js';
import { leansOn } from '../lines.js';
import { patternFor, writePlan } from '../patterns.js';
import { PICKS, byPlayer, ideaOf, rosterOf, seatOf, teamPick } from '../draft.js';
import { fellHard, lineupAfterSigning, teamLineup, withHomework } from '../lineup.js';
import { GROUP_MATCHES, firstRound, standings } from '../cup.js';
import { coachOf } from '../coaches.js';
import { GROUPS, MARKET, SLATE, fundOf, stockOf } from './slate.js';
import { CHECK, CLOSE, HALF_HOUR, WEEK, barsOf, candlesOf, closeBefore, lastDays, pathOf, priceAt, timeOf, weekly } from './market.js';
import { chartAt, watchOn } from './charts.js';
import { CUP_NAME, DIRECTIONS, GROUP, HOUSE, IN_IDEAS, LAST_WEEK, NEXT_DIRECTION, OTHER_GROUPS, RIVAL, TEAMS, YOU, directionOf } from './people.js';
import { BIG_LEAD, boardFor, coachChecks, coachLine, coachMood, coachReads, coachScore, fitsDirection, isStudied, reasonsAtCheck, shadowReads, shadowScore, studyLine, stylesFor, viewsAtCheck, waitFor } from './opinions.js';
import { bestFirst, playOurs, scout, styleAsked } from './scouting.js';

const SEATS = Object.freeze({ you: YOU, rival: RIVAL, house: HOUSE });

// ── The draft, from the picks alone ─────────────────────────────────────────

/** The player's picks so far, each with whose idea it was. */
function draftHistory(picks, loadout) {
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

/** How far down its own list an agent still says it wants a stock, and has written a plan for it. */
const SHORTLIST = 5;
/** The three stocks a draft opens with for a loadout: the top of both lists together, before anybody has picked. */
const opensWith = (loadout) => boardFor(loadout, [], []).board.slice(0, 3);
/** The stocks Shadow has studied before the week, in one direction or in all of them. */
const studiedIn = (direction) => SLATE.filter((s) => s.studied > 0 && (!direction || s.groups.includes(direction))).map((s) => s.symbol);

export const onTheClock = (picks) => picks.length < PICKS && seatOf(picks.length) === YOU && byPlayer(picks.length);
export const teamsTurn = (picks) => picks.length < PICKS && seatOf(picks.length) === YOU && !byPlayer(picks.length);

// ── One moment of the week ──────────────────────────────────────────────────

const LAST = WEEK.length - 1, LAST_PLACE = PLACES.length - 1;
/** How far apart two teams usually end a day, in points. */
const DAY_SWING = 105;
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** Each answer is worked out once per moment. */
const remember = (fn) => { const seen = new Map(); return (...args) => { const key = args.join('|'); if (!seen.has(key)) seen.set(key, fn(...args)); return seen.get(key); }; };

export function factsOf(state) {
  const { stage, phase, day, step, loadout, study, orders, signed, calls } = state, drafting = stage === 'draft';
  const coach = coachOf(loadout.coach), started = phase !== 'before', over = phase === 'over', live = phase === 'open' || phase === 'check';
  const seen = started ? step : 0;
  /** How many days have closed. Whoever plans a later day goes by these: nobody knows yet how today will end. */
  const closed = phase === 'after' || over ? day + 1 : day;
  /** What a stock did on a day, in percent, up to a moment. */
  const moveOn = (symbol, d, upTo = CLOSE) => pathOf(symbol, d)[upTo];
  /** What it did over the last two closed days before a day, in its normal days. */
  const recent = (symbol, d) => lastDays(symbol, Math.min(d, closed)) / stockOf(symbol).normalDayPct;

  // the draft
  /** The draft right now: the player's picks so far with who made each, and what is left, best first, by both agents together and by each. */
  const draftBoard = remember(() => {
    const mine = draftHistory(state.picks, loadout).map((m) => ({ ...m, byYou: state.chosen.includes(m.pick) })), team = mine.map((m) => m.symbol);
    return { mine, team, ...boardFor(loadout, state.picks, team) };
  });
  /** Which agents have a stock on the short list they draft from, and whose first choice it is. */
  const wantedBy = (symbol) => {
    const { shadow, coach: gold } = draftBoard(), at = (list) => list.indexOf(symbol), near = (n) => n >= 0 && n < SHORTLIST;
    return { shadow: near(at(shadow)), coach: near(at(gold)), first: { shadow: at(shadow) === 0, coach: at(gold) === 0 } };
  };
  /** What both agents would want next if the player drafted this stock now. */
  const wantsAfter = (symbol) => { const { shadow, coach: gold } = boardFor(loadout, [...state.picks, symbol], [...draftBoard().team, symbol]); return { shadow: shadow[0], coach: gold[0] }; };

  // the teams
  const everyPick = remember(() => finishDraft(state.picks, loadout));
  const drafted = remember((seat) => rosterOf(everyPick(), seat));
  const roster = remember((d) => (signed && d >= signed.from ? drafted(YOU).map((s) => (s === signed.drop ? signed.symbol : s)) : drafted(YOU)));
  /** The stocks the agents weigh a new one against: the team on a day, without the one that would leave for it, and in the draft the picks made so far. */
  const beside = (d, without) => (drafting ? draftBoard().team : roster(d)).filter((s) => s !== without);
  const studied = (symbol, d) => isStudied(symbol, d, study);
  const known = (d) => roster(d).filter((s) => studied(s, d));

  // the lineups
  /** How each agent rates one of the team's stocks for a day, and its own order of some of them, best first. */
  const reads = { shadow: (d) => (s) => shadowReads(s, d, recent(s, d), loadout, study), coach: (d) => (s) => coachReads(s, recent(s, d), loadout) };
  const ordersOf = (stocks, d) => ({ shadow: bestFirst(stocks, reads.shadow(d)), coach: bestFirst(stocks, reads.coach(d)) });
  /** The stocks that go to Support because they fell hard the day before, when the player's standing order says so. */
  const fell = (stocks, d) => (orders.fell === 'support' && d > 0 && d <= closed ? stocks.filter((s) => fellHard(moveOn(s, d - 1), stockOf(s).normalDayPct)) : []);
  // a day that has started keeps what its team settled at the bell (sampleGame.js lockDays)
  const { locked } = state, fellOn = (d) => locked[d]?.fell ?? fell(roster(d), d);
  /** What the agents had named when the player set a day's lineup: their word on it stays what it was, whatever a close brings. Not once a signing has changed the seven. */
  const namedFor = (d) => { const named = state.lineups[d] && state.named[d]; return named && roster(d).every((s) => named.includes(s)) ? named : null; };
  const planned = remember((d) => locked[d]?.planned ?? namedFor(d) ?? teamLineup({ roster: roster(d), studied: known(d), ...ordersOf(roster(d), d), fell: fell(roster(d), d) }));
  /** The place each agent would give one of the team's stocks on a day, 0 to 6. It knows the rules too: no Star without homework. */
  const placeFor = (symbol, d) => {
    const stocks = roster(d).includes(symbol) ? roster(d) : [...roster(d), symbol], low = fell(stocks, d), { shadow, coach: gold } = ordersOf(stocks, d);
    const at = (order) => Math.min(LAST_PLACE, teamLineup({ roster: stocks, shadow: order, coach: order, studied: stocks.filter((s) => studied(s, d)), fell: low }).indexOf(symbol));
    return { shadow: at(shadow), coach: at(gold) };
  };
  const lineup = remember((d) => {
    const own = state.lineups[d];
    if (!own) return planned(d);
    return signed && d >= signed.from ? lineupAfterSigning({ lineup: own, add: signed.symbol, drop: signed.drop, studied: known(d) }) : withHomework({ lineup: own, studied: known(d) });
  });
  /** A rival's seven: its own coach's order, moved a little by the last two days. */
  const rivalLineup = remember((d, seat = RIVAL) => {
    const { wants } = TEAMS[seat], rank = (s) => (wants.includes(s) ? wants.indexOf(s) : SLATE.length), turn = seat === RIVAL ? 1.2 : -1.2;
    return bestFirst(drafted(seat), (s) => -rank(s) - turn * recent(s, d));
  });
  /** The day whose lineup can still change: today before the bell, else tomorrow. */
  const openDay = over ? null : !started ? day : day < LAST ? day + 1 : null;

  // the charts
  /** A stock's chart on the morning of a day: the patterns on it and the lines a plan can lean on. A day still to come goes by the days that have closed so far. */
  const chartOn = (symbol, d = closed) => chartAt(symbol, Math.min(d, closed));
  const linesOn = (symbol, d) => chartOn(symbol, d)?.lines ?? null;

  // the plans
  /** How bold the coach's push is, and the plan it writes for a stock on a morning: its style, and the pattern it rests on (../patterns.js). */
  const startStyle = STYLE_BY_PUSH[loadout.push];
  const wrote = remember((symbol, d = closed) => writePlan({ there: chartOn(symbol, d)?.there ?? [], push: startStyle, own: coach.patterns }));
  /** Was a stock banked by a decision before a word on its plan: then that word is about its next day. */
  const isBanked = (symbol, { day: d, step: at, after }) => calls[d]?.symbol === symbol && calls[d].how === 'bank' && (after || at > CHECK);
  const wordsOn = (symbol) => (state.styles[symbol] || []).map((c) => (isBanked(symbol, c) ? { ...c, day: c.day + 1, step: 0, after: false } : c));
  /** The last word on a stock's plan up to a moment. Nothing when nobody said one, or when the last one gave the plan back to the coach. */
  const lastWord = (symbol, d, at = CLOSE) => wordsOn(symbol).filter((c) => c.day < d || (c.day === d && c.step <= at)).pop()?.style ?? null;
  /** How bold a stock's plan is at a moment: the last word on it, else what the coach wrote that morning. With no moment: right now. */
  const styleAt = (symbol, d = Infinity, at = CLOSE) => lastWord(symbol, d, at) ?? wrote(symbol, Math.min(d, closed)).style;
  /** How bold a stock's plan is without the player: as the coach writes it that morning. A stock that was signed came with its plan. */
  const cameAs = (symbol, d = closed) => (signed?.symbol === symbol ? wordsOn(symbol)[0].style : wrote(symbol, Math.min(d, closed)).style);
  /** How bold it was before the last word on it. */
  const styleBefore = (symbol) => wordsOn(symbol).slice(-2, -1)[0]?.style ?? wrote(symbol).style;
  /** The pattern a plan of a style rests on that morning; null when the chart has none of that kind. */
  const patternOn = (symbol, style, d = day) => patternFor(style, { there: chartOn(symbol, d)?.there ?? [], own: coach.patterns });
  // the last word of a moment is the one that counts, also when an earlier one was said for a later day
  const stylesOn = (symbol, d) => [
    { at: WEEK[d].openMs, style: lastWord(symbol, d - 1) ?? wrote(symbol, Math.min(d, closed)).style },
    ...wordsOn(symbol).filter((c) => c.day === d).map((c) => ({ at: timeOf(d, c.step), style: styleAt(symbol, d, c.step), after: c.after })),
  ];
  /** Is it a stock's first day on the team: then it counts from the opening price. */
  const isFirst = (symbol, d) => d === 0 || (signed?.symbol === symbol && signed.from === d);
  /** A stock's day as the rules read it. On a day that has not opened neither the stock nor what a safe plan watches has a bar yet. */
  const inputOf = (symbol, d, upTo, place) => {
    const shut = d === day && !started;
    return {
      symbol, role: PLACES[place], normalDayPct: stockOf(symbol).normalDayPct, lastClose: closeBefore(symbol, d), firstDay: isFirst(symbol, d), session: WEEK[d], lines: linesOn(symbol, d),
      bars: shut ? [] : barsOf(symbol, d, upTo), watch: shut ? [] : watchOn(symbol, d, upTo), close: upTo === CLOSE ? priceAt(symbol, d, CLOSE) : null,
    };
  };
  /** What was decided about a stock at the check. While the two are still arguing, a plan that has reached its price stays open. */
  const callFor = (symbol, d, upTo) => {
    if (upTo < CHECK) return null;
    if (calls[d]) return calls[d].symbol === symbol ? calls[d] : null;
    const open = d === day && phase === 'check' ? check(d) : null;
    return open?.symbol === symbol && open.reached ? { how: 'raise', at: WEEK[d].checkMs, reached: true, raiseTo: open.raiseTo } : null;
  };
  /** What a plan of a style leans on for a day, from its start: how far its two prices are, in normal days, and the line of the chart behind each (../lines.js). */
  const leans = (symbol, { style, start, day: d = day }) => leansOn({ start, normalDayPct: stockOf(symbol).normalDayPct, style, lines: linesOn(symbol, d) });
  /** Where a plan banks and gets out at a moment, in normal days. A raised plan aims at the next bomb, or at none (null: it runs to the close), while it is as bold as it was when it was raised. */
  const aimsOf = (symbol, d, upTo, start) => {
    const style = styleAt(symbol, d, upTo), { bank, out } = leans(symbol, { style, start, day: d }), call = upTo >= CHECK && calls[d]?.symbol === symbol ? calls[d] : null;
    const raised = call?.how === 'raise' && raisedFrom(stylesOn(symbol, d), call.at) === style;
    return { bank: raised ? call.raiseTo : bank.days, out: out.days, raised };
  };
  /** When a plan was seen to end. A bar carries the time it starts and the player hears of it once it is over; a call, a fund that turned and the close count at their own moment. */
  const seenAt = ({ why, at }, d) => (why === 'call' || why === 'watch' || at === WEEK[d].closeMs ? at : at + HALF_HOUR);
  /**
   * One of the player's stocks on a day, up to a moment, in a place of the lineup. `call` asks how it would go with another decision.
   * It also says how bold the plan was and what it aimed at: right then, or when it ended.
   */
  const stockDay = (symbol, d, upTo, place, call) => {
    const played = playDay({ ...inputOf(symbol, d, upTo, place), styles: stylesOn(symbol, d), call: call === undefined ? callFor(symbol, d, upTo) : call }), { end } = played;
    const until = end ? Math.min(upTo, Math.floor((end.at - WEEK[d].openMs) / HALF_HOUR)) : upTo;
    return { ...played, end: end && { ...end, seen: seenAt(end, d) }, style: styleAt(symbol, d, until), aims: aimsOf(symbol, d, until, played.start ?? closeBefore(symbol, d)) };
  };
  /** A rival's stock. Everyone else plays Balanced plans all week. */
  const rivalDay = (symbol, d, upTo, place) => {
    const played = playDay(inputOf(symbol, d, upTo, place)), { end } = played;
    return { ...played, end: end && { ...end, seen: seenAt(end, d) } };
  };

  /** Which fund a safe plan would leave for right now, because it has turned down (../plan.js); null while none has, and on a day that is not on. */
  const turned = (symbol, d = day) => (live && d === day && step < CLOSE ? turnedBy(watchOn(symbol, d, step), timeOf(d, step), WEEK[d])?.symbol ?? null : null);
  /**
   * What a safe plan watches on a day: SPY and the fund of the stock's sector, each with the close it is counted from and
   * the price at which it has turned down (both null for a day after the next one, as nobody knows that close yet), and
   * once the day has opened what it has done on it, in percent.
   */
  const watched = (symbol, d = day) => [MARKET, fundOf(symbol)].map((fund) => {
    const { name, normalDayPct } = stockOf(fund), known = d <= closed, lastClose = known ? closeBefore(fund, d) : null;
    return { symbol: fund, name, lastClose, turnsAt: known ? turnPrice({ lastClose, normalDayPct }) : null, pct: d < day || (d === day && started) ? moveOn(fund, d, d === day ? step : CLOSE) : null };
  });
  /** What a plan's prices and its two ends are worth, for any stock, style, place and day. `hi`, `lo` and `now` say where the stock has been and is while the plan runs. */
  const planOf = (symbol, { style, place, start, raiseTo, hi, lo, now = null, day: d = day }) => {
    const { normalDayPct } = stockOf(symbol), plan = { start, normalDayPct, style, raiseTo, lines: linesOn(symbol, d) };
    return { style, ...planPrices(plan), ...planWorth({ symbol, role: PLACES[place], hi, lo, now, turned: now !== null && style === 'safe' ? turned(symbol, d) : null, ...plan }) };
  };

  /** The price some normal days above or below a start, in whole cents and never short of the bomb it stands for, like a plan's own prices. */
  const levelAt = (symbol, start, days) => (days > 0 ? planPrices({ start, normalDayPct: stockOf(symbol).normalDayPct, raiseTo: days }).bank : Math.floor(start * (100 + days * stockOf(symbol).normalDayPct) + 1e-6) / 100);

  // the 2:00 PM check
  const check = remember((d) => {
    const { checkMs } = WEEK[d];
    if (!checkMs) return null;
    const found = planAtCheck(lineup(d).map((s, place) => ({ ...inputOf(s, d, CHECK, place), styles: stylesOn(s, d) })), checkMs);
    if (!found) return null;
    const views = viewsAtCheck(found, d, loadout);
    return { ...found, checkMs, style: styleAt(found.symbol, d, CHECK), views, why: reasonsAtCheck(found, views, d, loadout, studied(found.symbol, d)) };
  });
  /**
   * What a decision was worth: how the day ended with it, against how it would have ended with the other choice at the same
   * moment, and which of the two agents had it right; null when they did not split. Null until the day has closed.
   */
  const callWorth = remember((d) => {
    const call = calls[d];
    if (!call || d > day || (d === day && seen < CLOSE)) return null;
    const place = lineup(d).indexOf(call.symbol), ends = (how) => stockDay(call.symbol, d, CLOSE, place, { ...call, how }).points;
    const goOn = call.reached ? 'raise' : 'keep', { shadow, coach: gold } = check(d).views, split = !!shadow && !!gold && shadow !== gold, gap = split ? ends(shadow) - ends(gold) : 0;
    return { ...call, day: d, place, points: ends(call.how), worth: ends(call.how) - ends(call.how === goOn ? 'bank' : goOn), right: !split ? null : gap > 0 ? 'shadow' : gap < 0 ? 'coach' : call.with };
  });

  // the points
  const myPoints = remember((d, upTo) => sum(lineup(d).map((s, k) => stockDay(s, d, upTo, k).points)));
  const seatPoints = remember((d, upTo, seat = RIVAL) => sum(rivalLineup(d, seat).map((s, k) => rivalDay(s, d, upTo, k).points)));
  const before = Array.from({ length: day }, (_, d) => d);
  /** What a stock has made for the player this week; null when it has not played for them yet. */
  const made = (symbol) => {
    const days = [...before, ...(started ? [day] : [])].filter((d) => lineup(d).includes(symbol));
    return days.length ? sum(days.map((d) => stockDay(symbol, d, d === day ? step : CLOSE, lineup(d).indexOf(symbol)).points)) : null;
  };
  const today = { mine: started ? myPoints(day, step) : 0, theirs: started ? seatPoints(day, step) : 0 };
  const week = { mine: sum(before.map((d) => myPoints(d, CLOSE))) + today.mine, theirs: sum(before.map((d) => seatPoints(d, CLOSE))) + today.theirs };
  const lead = week.mine - week.theirs;
  /** How likely the player is to win the week, in percent: a rough estimate from the lead and the days left. */
  const daysLeft = LAST - day + (started ? 1 - step / CLOSE : 1);
  const chance = over ? (lead >= 0 ? 100 : 0) : Math.max(3, Math.min(97, Math.round(100 / (1 + Math.exp((-1.7 * (lead + 8)) / (DAY_SWING * Math.sqrt(Math.max(0.12, daysLeft))))))));
  /** A team's week so far, by seat. */
  const seatWeek = (seat) => (seat === YOU ? week.mine : sum(before.map((d) => seatPoints(d, CLOSE, seat))) + (started ? seatPoints(day, step, seat) : 0));

  // the group and the cup
  const SEATS_OF = TEAMS.map((_, seat) => seat);
  /** This week's matches as they stand. They count as won and lost once the week is over. */
  const matches = remember(() => GROUP_MATCHES[GROUP.week - 1].map(([a, b]) => ({ a, b, aPoints: seatWeek(a), bPoints: seatWeek(b), live: !over })));
  /** The group's table right now, best first (../cup.js). `team` is a seat. */
  const table = remember(() => standings(SEATS_OF, [...GROUP.played, ...matches()]));
  /** The cup as it would start today: the four groups' tables by team name, and who would meet whom. */
  const cup = remember(() => {
    const named = (names, rows) => rows.map((row) => ({ ...row, team: names[row.team] }));
    const groups = [{ short: GROUP.short, table: named(TEAMS.map((t) => t.name), table()) }, ...OTHER_GROUPS.map((g) => ({ short: g.short, table: named(g.teams, standings(g.teams.map((_, k) => k), g.played)) }))];
    return { name: CUP_NAME, week: GROUP_RULE.weeks + 1, groups, matches: firstRound(groups.map((g) => g.table)) };
  });

  // the free agents
  /** The day somebody signed now would join: the next bell, and Friday once there is none. */
  const joinDay = Math.min(LAST, started ? day + 1 : day);
  /** What a stock did over the last two closed days and today, in percent. */
  const moved = (symbol) => lastDays(symbol, closed) + (live ? moveOn(symbol, day, step) : 0);
  /** How each agent rates a stock for a team that does not have it. It goes by the days that have closed, so what the two say holds while a day is on. */
  const rate = (symbol, team) => {
    const run = lastDays(symbol, closed) / stockOf(symbol).normalDayPct;
    return { symbol, shadow: shadowScore(symbol, loadout, study) + run * 16 + (stockOf(symbol).setup === 'breakout' ? 8 : 0), coach: coachScore(symbol, loadout, team) + run * 6 * (loadout.coach === 'contrarian' ? -1 : 1) };
  };
  const free = remember(() => [...SLATE.map((s) => s.symbol).filter((s) => !everyPick().includes(s) && s !== signed?.symbol), ...(signed ? [signed.drop] : [])].map((s) => rate(s, roster(day))));
  /** Every free agent in each agent's own order, best first. */
  const freeOrder = remember(() => ({ shadow: bestFirst(free().map((f) => f.symbol), (s) => rate(s, roster(day)).shadow), coach: bestFirst(free().map((f) => f.symbol), (s) => rate(s, roster(day)).coach) }));
  const price = (symbol) => (started ? priceAt(symbol, day, step) : closeBefore(symbol, day));
  /** What a stock did today; before the bell, on the day before; null before the week's first. */
  const dayMove = (symbol) => (started ? moveOn(symbol, day, step) : day > 0 ? moveOn(symbol, day - 1) : null);
  /** What a day's plan starts from, as far as anyone knows now: the last close before that day, else the price of the moment. (No stock of the sample opens away from its last close, so a first day starts there too.) */
  const startOn = (symbol, d) => (d <= closed ? closeBefore(symbol, d) : price(symbol));
  /** What the coach wants to see before a plan starts. A price is worked out once, from the close before the week: one that moved along with the stock would never be reached. */
  const wants = (symbol, team) => waitFor(symbol, loadout, team, closeBefore(symbol, 0));
  /** The day a stock closed beyond the price its plan was waiting for, and that price; null while it has not, or when it never waited for one. */
  const cameTo = remember((symbol) => {
    const wait = wants(symbol, []);
    if (!wait?.price) return null;
    const d = WEEK.slice(0, closed).findIndex((_, k) => { const last = Math.round(closeBefore(symbol, k + 1) * 100) / 100; return wait.above ? last >= wait.price : last <= wait.price; });
    return d < 0 ? null : { day: d, at: WEEK[d].closeMs, price: wait.price, above: wait.above };
  });
  /** What a stock's plan still waits for: a price, or (price null) room among the team's own. `without` is the stock that would leave for it. Null when the plan can start. */
  const waits = (symbol, without) => { const wait = wants(symbol, roster(day).filter((s) => s !== without)); return wait?.price && cameTo(symbol) ? null : wait; };
  const likes = (symbol) => coachMood(symbol, loadout, roster(day)) > 0;

  // the team's answer
  const behind = lead <= -BIG_LEAD, ahead = lead >= BIG_LEAD, canSign = !signed && !over && (!started || day < LAST);
  /** The lead at the last close. What the score asks of the free agents goes by it, so that the answer, and the stock on the card, hold while a day is on. */
  const stood = live ? lead - today.mine + today.theirs : lead, stoodAhead = stood >= BIG_LEAD;
  /** What the team is asked about the free agents: the player's own question, else the one the score asks for. */
  const question = state.question ?? (stood <= -BIG_LEAD ? 'up' : stoodAhead ? 'safe' : 'beat');
  /** How fast a stock moves, by the days that have closed. Before the first one has, its chart has to say it. */
  const pace = (symbol) => (closed === 0 ? { breakout: 3, up: 2, turning: 1, sideways: 0, falling: -1 }[stockOf(symbol).setup] : Math.round(lastDays(symbol, closed) * 10) / 10);
  /** Has a stock's chart a pattern for a plan of a style, by the days that have closed. */
  const shows = (symbol, style) => patternOn(symbol, style, closed) !== null;
  const answer = remember(() => scout({ question: canSign ? question : null, free: free(), likes, fits: (s) => fitsDirection(s, loadout), pace, shows }));
  /** Can a plan of the day somebody new would join still change: not while the two argue about it, and on Friday not once it has ended or the last bell has rung. */
  const runs = (symbol, place) => !(phase === 'check' && check(day)?.symbol === symbol) && (joinDay > day || !started || (step < CLOSE && !stockDay(symbol, day, step, place).end));
  /** What the score asks of our own plans right now. */
  const gap = behind ? 'up' : ahead ? 'safe' : null;
  /** Does the question on the free agents' table ask for the opposite of that. Then nobody offers to change a plan of ours: the two would be saying both at once. */
  const crossed = () => { const asked = styleAsked(canSign ? answer().asks : null); return !!gap && asked !== null && asked !== styleAsked(gap); };
  /** Up to two of our own that would play bolder or safer (scouting.js playOurs), among those that did not come that way. */
  const ours = remember((asked) => (over || crossed() ? [] : playOurs({
    question: asked, lineup: lineup(joinDay), studied: (s) => studied(s, joinDay), likes, runs: (symbol, place) => runs(symbol, place) && cameAs(symbol) !== styleAsked(asked), shows,
    worth: (symbol, place, style = cameAs(symbol)) => planOf(symbol, { style, place, start: startOn(symbol, joinDay), day: joinDay }),
  })));
  /** Who would leave for somebody new: the stock each agent rates lowest, and up to three to choose from. The one `symbol` waits for is among them. */
  const makesRoom = remember((symbol) => {
    const team = roster(joinDay), read = { shadow: reads.shadow(joinDay), coach: reads.coach(joinDay) }, wait = symbol ? wants(symbol, team) : null;
    const weakest = (of) => bestFirst(team, (s) => -of(s)), [shadow] = weakest(read.shadow), [gold] = weakest(read.coach), held = wait && !wait.price ? [wait.why] : [];
    return { shadow, coach: gold, choices: [...new Set([shadow, gold, ...held, ...weakest((s) => read.shadow(s) + read.coach(s))])].slice(0, 3) };
  });

  /** The place in which somebody new would start, in exchange for one of ours: worked out the way the day's lineup itself is. */
  const joinPlace = remember((symbol, drop) => {
    const stocks = roster(joinDay).map((s) => (s === drop ? symbol : s)), ready = stocks.filter((s) => studied(s, joinDay)), own = state.lineups[joinDay];
    return (own ? lineupAfterSigning({ lineup: own, add: symbol, drop, studied: ready }) : teamLineup({ roster: stocks, studied: ready, ...ordersOf(stocks, joinDay), fell: fell(stocks, joinDay) })).indexOf(symbol);
  });

  /** Whose a stock is right now. In the draft: gone to another team, or on the board with ours. */
  const sideOf = (symbol) => (drafting ? (state.picks.includes(symbol) && !draftBoard().team.includes(symbol) ? 'gone' : 'board') : roster(day).includes(symbol) || signed?.symbol === symbol ? 'mine' : drafted(RIVAL).includes(symbol) ? 'rival' : free().some((f) => f.symbol === symbol) ? 'free' : 'taken');

  // a stock's plan, whoever has it
  /** How bold it is: the player's last word on it, else what the question on the table asks for, else what the coach wrote. */
  const styleFor = (symbol) => (state.styles[symbol]?.length || sideOf(symbol) !== 'free' ? styleAt(symbol) : styleAsked(answer().asks) ?? wrote(symbol).style);
  /** Has somebody written it: all of ours have one, and so do the stocks the agents would draft or sign first. The others get one when the player asks. */
  const hasPlan = (symbol) => {
    const side = sideOf(symbol), wanted = side === 'board' ? wantedBy(symbol) : null;
    return !!state.written[symbol] || !!state.styles[symbol]?.length || side === 'mine' || (side === 'free' && answer().ready.includes(symbol)) || (!!wanted && (wanted.shadow || wanted.coach || draftBoard().team.includes(symbol)));
  };
  /** How bold each agent would play it now. The one who named it, for the question on the table or for the one the score asks, plays it the way that question asks. */
  const stylesOf = (symbol) => {
    const views = stylesFor(symbol, loadout, { there: chartOn(symbol)?.there ?? [], known: studied(symbol, day), lead });
    if (drafting) return views;
    const { asks, ...named } = answer(), asked = styleAsked(asks), own = [canSign ? asks : gap, gap].map((q) => ours(q).find((o) => o.symbol === symbol)).find(Boolean);
    if (own) return { ...views, [own.by]: own.style };
    return { shadow: asked && named.shadow === symbol ? asked : views.shadow, coach: asked && named.coach === symbol ? asked : views.coach };
  };

  return {
    state, stage, loadout, coach, direction: directionOf(loadout.direction), study, orders, signed, phase, day, step: seen, started, over, live,
    /** What the player can equip: their directions from Ideas, the one still being studied, the stocks Shadow knows, and the board a loadout opens. */
    directions: DIRECTIONS, nextDirection: NEXT_DIRECTION, studiedIn, opensWith,
    /** The draft: see draftBoard, wantedBy and wantsAfter above. */
    draftBoard, wantedBy, wantsAfter,
    /** The four teams of the group by seat, the player's own and this week's rival. */
    teams: TEAMS, seats: SEATS, me: TEAMS[YOU], rival: TEAMS[RIVAL], group: GROUP,
    /** A team's wins and losses before this week, by seat. */
    recordOf: (seat) => standings(SEATS_OF, GROUP.played).find((row) => row.team === seat),
    table, matches, cup,
    /** What time it is, in epoch ms. Before the bell the player looks in on Monday at 9:10 AM ET, on other days at 8:30. A tie that nobody broke is settled a little after 2:00 PM. */
    now: started ? Math.max(timeOf(day, step), calls[day]?.at ?? 0) : WEEK[day].openMs - (day === 0 ? 20 : 60) * 60_000,
    stock: stockOf, closeBefore, drafted, roster, studied, planned, placeFor, lineup, rivalLineup, openDay, sideOf,
    styleAt, cameAs, styleBefore, isFirst, stockDay, rivalDay, planOf, levelAt,
    /** The charts behind the plans: what is on one that morning, the pattern a plan of a style rests on, what its two prices lean on, and what a safe plan watches. */
    chartOn, patternOn, leans, watched, turned,
    today, week, lead, chance,
    /** Is the gap big enough for both agents to change how bold they play; and was the lead that big at the last close. */
    behind, ahead, stoodAhead,
    /** Each day's points for both sides; null for a day that has not opened. */
    days: WEEK.map((_, d) => (d < day ? { mine: myPoints(d, CLOSE), theirs: seatPoints(d, CLOSE) } : d === day && started ? today : null)),
    /** What the two agents say about a stock, and whether the coach likes it (1, 0 or -1), next to the team the player has on a day; `without` is the stock that would leave for it. */
    coachLine: (symbol, d = day, without) => coachLine(symbol, loadout, beside(d, without), lastDays(symbol, closed) > 0), studyLine: (symbol) => studyLine(symbol, day, study), coachMood: (symbol, d = day, without) => coachMood(symbol, loadout, beside(d, without)),
    /** What a stock's chart looks like (slate.js `setup`): one that was falling and is up over the last days that closed is bouncing. */
    looks: (symbol) => { const { setup } = stockOf(symbol); return setup === 'falling' && lastDays(symbol, closed) > 0 ? 'bounce' : setup; },
    fitsDirection: (symbol) => fitsDirection(symbol, loadout),
    /** The group a stock belongs to, in words: 'power', 'chips'. */
    groupName: (symbol) => GROUPS[stockOf(symbol).groups[0]],
    /** What its coach reads off a stock for the team of a day; the chart as it stood at the last close. */
    coachChecks: (symbol, d = day, without) => coachChecks(symbol, loadout, beside(d, without), closed),
    /** What is on file about a stock from the weeks before, newest first. */
    notebook: (symbol) => (LAST_WEEK[symbol] ? [LAST_WEEK[symbol]] : []),
    /** The times the two agents split in the weeks before, newest first. */
    pastSplits: Object.entries(LAST_WEEK).map(([symbol, split]) => ({ symbol, ...split })).reverse(),
    inIdeas: (symbol) => IN_IDEAS.includes(symbol),
    /** Today half hour by half hour, up to now: a stock's price and its move from the last close. */
    track: (symbol) => (started ? pathOf(symbol, day).slice(0, step + 1).map((pct, k) => ({ at: timeOf(day, k), price: priceAt(symbol, day, k), pct })) : []),
    /** Daily candles up to now, oldest first, or five days in one. */
    candles: (symbol, byWeek = false) => { const days = candlesOf(symbol, started ? { day, step } : day > 0 ? { day: day - 1, step: CLOSE } : null); return byWeek ? weekly(days) : days; },
    session: WEEK[day], checkStep: CHECK, closeStep: CLOSE, made,
    /** What a stock did over the last two days that closed, in percent: the order of "who is moving" goes by it. */
    ran: (symbol) => lastDays(symbol, closed),
    check, callWorth, closed, moved, moveOn, dayMove, rate, free, freeOrder, price, startOn, waits, cameTo,
    canSign, joinDay, joinPlace, question, answer, crossed, ours, makesRoom, styleFor, hasPlan, stylesOf,
    /** When a day opens and when its plan check is, in epoch ms; null for a day without one. */
    bellOf: (d) => WEEK[d].openMs, checkOf: (d) => WEEK[d]?.checkMs ?? null,
    /** The stocks that start a day in Support because they fell hard the day before. */
    fellOn,
    /** A day of the week as a date: 2027-02-01. Null after the last one. */
    dateOf: (d) => WEEK[d]?.date ?? null,
  };
}
