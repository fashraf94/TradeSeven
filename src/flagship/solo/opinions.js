// src/flagship/solo/opinions.js
//
// WHAT THE TWO AGENTS THINK in a week against the computer. In the live game
// Shadow and the coach form their opinions from research and from the
// archetype's rules, on the server; that is a later build. Here a few lines of
// arithmetic stand in for them, so that the screens have two real opinions to
// show: they agree and split, and they change with the loadout. No model is
// called. The computer's own teams choose with the same lines.
//
// A loadout is { coach, push, habits, direction } (../coaches.js, people.js).
// `study` is what Shadow has been asked to read up on this week: a stock's
// symbol and the first day it knows it.

import { PUSHES, coachOf } from '../coaches.js';
import { writePlan } from '../patterns.js';
import { GROUPS } from './companies.js';

const score = (v) => Math.max(1, Math.min(99, Math.round(v)));
/** The push as a number: -1 for a measured coach, 0 for a standard one, 1 for an aggressive one. */
const pushOf = (loadout) => PUSHES.findIndex((p) => p.id === loadout.push) - 1;

/** What each coach looks for. `k` is its push, `has(i)` whether it carries its i-th habit, `held` how many of the stock's group the team has. */
const WANTS = {
  momentum_chaser: (s, k, has) => ({ up: 80, breakout: 74, turning: 60, sideways: 34, falling: 10 })[s.setup] + (s.chart - 76) * 0.75
    + k * ((s.normalDayPct - 2.6) * 4 + (s.setup === 'breakout' ? 5 : 0))
    + (has(1) ? { up: 2, breakout: -4, turning: -4, sideways: 0, falling: 0 }[s.setup] : 0)
    + (has(2) && s.setup === 'breakout' ? 12 : 0) + (has(3) && s.groups.includes('power') ? 7 : 0),
  contrarian: (s, k, has) => ({ falling: 82, turning: 68, sideways: 55, up: 24, breakout: 16 })[s.setup] + (s.quality - 70) * 0.2
    + k * ((s.setup === 'falling' ? 5 : -2) + (s.normalDayPct - 2.4) * 3)
    + (has(1) ? { turning: 9, falling: -3 }[s.setup] || 0 : 0) + (has(2) && s.setup === 'falling' ? 9 : 0) + (has(3) ? (s.quality - 70) * 0.35 : 0),
  diversifier: (s, k, has, held) => 70 + (s.quality - 78) * 0.45 + { up: 9, turning: 5, breakout: 4, sideways: 1, falling: -9 }[s.setup]
    - held * (has(1) ? 26 : 19) - k * held * 5 + (has(0) && !held ? 5 : 0) + (has(3) && s.setup === 'up' ? 4 : 0),
  degen: (s, k, has) => 18 + s.normalDayPct * 15 + { up: 5, breakout: 11, turning: 1, sideways: -7, falling: -3 }[s.setup]
    + k * (s.normalDayPct - 3) * 5 + (has(1) ? { breakout: 8, up: 5 }[s.setup] || -4 : 0) + (has(2) && s.normalDayPct > 4.4 ? -12 : 0),
  analyst: (s, k, has) => s.quality * 0.98 + { up: 3, turning: 6, sideways: 1, breakout: -3, falling: -9 }[s.setup]
    + (has(0) ? (s.quality - 84) * 0.4 : 0) + (has(2) ? { up: 5, turning: 4, breakout: 0, sideways: -3, falling: -8 }[s.setup] : 0) + k * (s.normalDayPct - 2) * 2,
  guardian: (s, k, has) => 99 - s.normalDayPct * 13 + { up: 7, turning: 2, sideways: 5, breakout: -9, falling: -15 }[s.setup] + (s.quality - 80) * 0.25
    + k * (s.normalDayPct - 1.6) * 6 - (has(0) ? Math.max(0, s.normalDayPct - 1.6) * 5 : 0) + (has(1) ? (s.quality - 86) * 0.4 : 0),
};

const ORDER = ['safe', 'balanced', 'bold'];
/** The score at which both agents change how bold they want to be, in the sample. */
export const BIG_LEAD = 60;

/** The coaches that let a winner run. */
const LETS_RUN = ['momentum_chaser', 'degen', 'analyst'];

/**
 * The opinions on one week's stocks.
 * @param {Object} week
 * @param {Array} week.SLATE                              the stocks in play
 * @param {(symbol: string) => Object} week.stockOf       one of them, or a fund
 * @param {(symbol: string, closed: number) => Object} week.chartOf   what its chart says once that many days have closed
 * @param {(symbol: string) => number[]} week.monthPrices the closes of the four weeks before, oldest first
 * @param {number} [week.bigLead]                         the score at which both change how bold they want to be
 */
export function opinionsOf({ SLATE, stockOf, chartOf, monthPrices, bigLead = BIG_LEAD }) {
  const groupOf = (symbol) => stockOf(symbol).groups[0];
  /** The team's other stocks in the same group. */
  const mates = (symbol, team) => (team || []).filter((s) => s !== symbol && groupOf(s) === groupOf(symbol));

  const fitsDirection = (symbol, loadout) => stockOf(symbol).groups.includes(loadout.direction);
  /** Does the team know this stock on a day: read up on before the week, or by then. */
  const isStudied = (symbol, day, study) => stockOf(symbol).studied > 0 || (study?.[symbol] != null && study[symbol] <= day);

  /** How much Shadow wants a stock: the player's direction first, then its own homework. */
  function shadowScore(symbol, loadout, study) {
    const s = stockOf(symbol), notes = Math.min(3, s.studied + (study?.[symbol] != null ? 1 : 0));
    return score(38 + (fitsDirection(symbol, loadout) ? 30 : 0) + notes * 8 + (s.quality - 70) * 0.3 + { up: 3, turning: 2, breakout: 3, sideways: 0, falling: -3 }[s.setup]);
  }

  /** How much the coach wants a stock: its own style, its push and its two habits. */
  function coachScore(symbol, loadout, team) {
    const { habits } = coachOf(loadout.coach), held = (team || []).filter((s) => groupOf(s) === groupOf(symbol)).length;
    return score(WANTS[loadout.coach](stockOf(symbol), pushOf(loadout), (i) => loadout.habits.includes(habits[i].id), held));
  }

  const best = (rows, by) => rows.slice().sort((a, b) => by(b) - by(a) || stockOf(b.symbol).chart - stockOf(a.symbol).chart || a.symbol.localeCompare(b.symbol));
  /** What is left, best first by both agents together, with each agent's own order beside it. */
  function boardFor(loadout, taken, team) {
    const rows = SLATE.filter((s) => !taken.includes(s.symbol)).map(({ symbol }) => ({ symbol, shadow: shadowScore(symbol, loadout), coach: coachScore(symbol, loadout, team) }));
    const names = (list) => list.map((r) => r.symbol);
    return {
      board: names(rows.slice().sort((a, b) => b.shadow + b.coach - a.shadow - a.coach || a.symbol.localeCompare(b.symbol))),
      shadow: names(best(rows, (r) => r.shadow)),
      coach: names(best(rows, (r) => r.coach)),
    };
  }

  /** How each agent rates a stock the team has, for a day: its own score, and `run`, what the stock did over the last two days in its normal days. */
  const shadowReads = (symbol, day, run, loadout, study) => shadowScore(symbol, loadout, study) + run * 6 + (study?.[symbol] <= day ? 26 : 0);

  const coachReads = (symbol, run, loadout) => coachScore(symbol, loadout) + (loadout.coach === 'contrarian' ? -1 : 1) * run * 7;
  /** 1 when the coach likes a stock, 0 when it is neither here nor there, -1 when it does not. */
  function coachMood(symbol, loadout, team) {
    const { setup, normalDayPct, quality } = stockOf(symbol), held = mates(symbol, team).length;
    return {
      momentum_chaser: () => ({ up: 1, breakout: 1, turning: 1, sideways: -1, falling: -1 })[setup],
      contrarian: () => ({ falling: 1, turning: 1, sideways: 0, up: -1, breakout: -1 })[setup],
      degen: () => (normalDayPct >= 3 ? 1 : normalDayPct >= 2 ? 0 : -1),
      analyst: () => (quality >= 84 ? 1 : quality >= 74 ? 0 : -1),
      diversifier: () => (held === 0 ? 1 : held === 1 ? 0 : -1),
      guardian: () => (normalDayPct < 2.5 ? 1 : normalDayPct < 3.5 ? 0 : -1),
    }[loadout.coach]();
  }

  /** What the coach says about a stock, in one line. `up` says that it rose over the last days that closed, so nobody calls it "still falling" then. */
  function coachLine(symbol, loadout, team, up = false) {
    const { setup, normalDayPct: usual, quality } = stockOf(symbol), group = GROUPS[groupOf(symbol)], held = mates(symbol, team).length;
    return {
      momentum_chaser: () => ({ up: 'Climbing for weeks. My kind of stock.', breakout: 'It just broke out. I want in early.', turning: 'It dipped and is turning back up.', sideways: 'Going nowhere right now.', falling: up ? 'Up lately, but its trend still points down.' : 'Still falling. I stay away.' })[setup],
      contrarian: () => ({ falling: 'Everyone gave up on it. I like that.', turning: 'It dipped. A fair place to start.', sideways: 'Quiet and ignored. It could work.', up: 'Everyone already loves it.', breakout: 'Too late to chase this one.' })[setup],
      degen: () => `Moves ${usual.toFixed(1)}% a day. ${usual >= 4.4 ? 'That is what I want.' : usual >= 3 ? 'Big enough for me.' : usual >= 2 ? 'A bit slow for me.' : 'It will not win us a week.'}`,
      analyst: () => (quality >= 90 ? 'One of the best businesses here.' : quality >= 84 ? 'A strong business. I can hold it.' : quality >= 74 ? 'A decent business, not my favorite.' : 'The business is not there yet.'),
      diversifier: () => (held === 0 ? `Our only one in ${group}. It fills a gap.` : held === 1 ? `Our second in ${group}. That is plenty.` : `We already hold ${held} in ${group}.`),
      guardian: () => (usual < 1.6 ? 'Barely moves. It protects a lead.' : usual < 2.5 ? 'Calm enough for me.' : usual < 3.5 ? 'It swings. Keep it small.' : 'Too jumpy. It can sink a day.'),
    }[loadout.coach]();
  }

  /** What the coach looks at before it says yes, in its own style. What it reads off the chart (moments.js standOf) is true of the candles up to the last close, so the texts say "closed": the price of the moment may be somewhere else. */
  function coachChecks(symbol, loadout, team, closed = 0) {
    const { normalDayPct: usual, quality } = stockOf(symbol), held = mates(symbol, team).length, chart = chartOf(symbol, closed), look = (text, ok) => ({ text, ok });
    return {
      momentum_chaser: () => [look('Closed above its average', chart.above), look('Closed higher than four weeks ago', chart.higher), look('Closed near its high', chart.near)],
      contrarian: () => [look('It had a real dip', chart.dropped), look('Closed below its average', !chart.above), look('Starting to turn', chart.turned)],
      diversifier: () => [look('A group we are short of', held === 0), look('No more than two alike', held <= 1), look('A sound business', quality >= 74)],
      degen: () => [look('Moves 3% or more a day', usual >= 3), look('One big day can win a week', usual >= 2), look('Up over the last five days', chart.climbs)],
      analyst: () => [look('A top business', quality >= 84), look('A sound business', quality >= 74), look('Closed not far below its high', !chart.far)],
      guardian: () => [look('Moves less than 2.5% a day', usual < 2.5), look('Dips stay shallow', usual < 3.5), look('A sound business', quality >= 74)],
    }[loadout.coach]();
  }

  /** How much Shadow knows about a stock, in one line. */
  function studyLine(symbol, day, study) {
    const asked = study?.[symbol], times = stockOf(symbol).studied;
    if (asked != null) return asked <= day ? 'I studied it this week.' : 'I am studying it tonight.';
    return times > 2 ? `I studied it ${times} times.` : ['I have not studied it yet.', 'I studied it once.', 'I studied it twice.'][times];
  }

  /**
   * What a coach waits for when a stock does not fit its style yet: the price it
   * has to close beyond, in whole cents, and why that price. Null when it can
   * start now. A diversifier waits for no price (null) but for its only other
   * stock of the group to leave; where two or more would stay, no single one
   * makes room, so nothing is worth waiting for.
   * @param {number} price the close the week started from
   */
  function waitFor(symbol, loadout, team, price) {
    if (coachMood(symbol, loadout, team) > 0 || (loadout.coach === 'diversifier' && mates(symbol, team).length > 1)) return null;
    const { setup, normalDayPct } = stockOf(symbol), month = monthPrices(symbol), days = (k) => price * (1 + (k * normalDayPct) / 100);
    const average = month.reduce((a, b) => a + b, 0) / month.length, high = Math.max(...month.slice(0, -3)), low = Math.min(...month);
    const above = (at, why) => ({ above: true, price: Math.ceil(at * 100 - 1e-6) / 100, why }), below = (at, why) => ({ above: false, price: Math.floor(at * 100 + 1e-6) / 100, why });
    // a level of the last four weeks, when it lies far enough away; else a step from that close, and then it says so
    const over = (level, name, step, far) => (level >= step ? above(level, name) : above(step, far)), under = (level, name, step, far) => (level <= step ? below(level, name) : below(step, far));
    return {
      momentum_chaser: () => (setup === 'falling' ? over(average, 'its four week average', days(1), 'a normal day up from last week') : over(high, 'its old high', days(0.6), 'a clear step up from last week')),
      contrarian: () => (setup === 'sideways' ? under(low, 'its four week low', days(-0.8), 'one more drop from last week') : under(average, 'its four week average', days(-1.2), 'a good dip from last week')),
      degen: () => above(days(1.2), 'a move worth chasing'),
      analyst: () => below(days(-2), 'a fairer price'),
      guardian: () => below(days(-1.5), 'a calmer place to start'),
      diversifier: () => ({ above: true, price: null, why: mates(symbol, team)[0] || '' }),
    }[loadout.coach]();
  }

  /**
   * How bold each agent would play a stock now, both with an eye on the score: Shadow by what it knows, the coach by the
   * patterns on its chart (`there`), pushing a step harder when the team is far behind and a step less when it is far ahead.
   */
  function stylesFor(symbol, loadout, { there, known, lead }) {
    const behind = lead <= -bigLead, ahead = lead >= bigLead, push = PUSHES.findIndex((p) => p.id === loadout.push) + (behind ? 1 : 0) - (ahead ? 1 : 0);
    const shadow = ahead || !known ? 0 : behind && stockOf(symbol).studied > 1 ? 2 : 1;
    return { shadow: ORDER[shadow], coach: writePlan({ there, push: ORDER[Math.max(0, Math.min(2, push))], own: coachOf(loadout.coach).patterns }).style };
  }

  return { fitsDirection, isStudied, shadowScore, coachScore, boardFor, shadowReads, coachReads, coachMood, coachLine, coachChecks, studyLine, waitFor, stylesFor };
}

/**
 * What the two say about a plan at 2:00 PM. In the sample they always split,
 * so the player always has a tie to break: on Monday a coach that lets winners
 * run wants to go on, and on Friday every coach wants the points.
 * @param {{ reached: boolean }} check  what the plan's check found (../plan.js planAtCheck)
 */
export function viewsAtCheck({ reached }, day, loadout) {
  const go = reached ? 'raise' : 'keep', coach = day === 0 && LETS_RUN.includes(loadout.coach) ? go : 'bank';
  return { shadow: coach === 'bank' ? go : 'bank', coach };
}

/**
 * Why each of the two wants what it wants at 2:00 PM, in one line.
 * @param {{ x: number }} check  how far the stock has moved by then, in its normal days
 */
export function reasonsAtCheck({ x }, views, day, loadout, known) {
  const banks = (who) => views[who] === 'bank', { coach } = loadout;
  if (x < 0) {
    const slow = (who) => (banks(who) ? 'Get out here and keep the loss small.' : 'One slow day changes nothing. The plan holds.');
    return { shadow: slow('shadow'), coach: slow('coach') };
  }
  const shadow = known ? (banks('shadow') ? `My notes do not explain ${x < 1 ? 'a move like this' : 'a jump this fast'}. Take the points.` : 'My notes say the reason is still there.')
    : banks('shadow') ? 'Nobody has studied it, so I cannot say why it is up. Take the points.' : 'I have no notes against it.';
  const goesOn = { momentum_chaser: 'The trend is strong. I let winners run.', degen: 'It is moving. Let it move.', analyst: 'The business earned this. Hold it.' }[coach] || 'Let it run.';
  // the coaches that let winners run only bank on Friday: the week ends with the bell
  const takes = x < 1 && coach !== 'guardian' ? (LETS_RUN.includes(coach) ? 'The week ends today. I take what it gave us.' : 'A small gain is still a gain. Take it.') : {
    momentum_chaser: x < 1.05 ? 'It ran its whole normal day. That is a lot.' : `It ran ${x.toFixed(1)} times its normal day. That is a lot.`, degen: 'Even I take some off the table here.', analyst: 'The price got ahead of the business today.',
    contrarian: 'The crowd is excited now. That is when I sell.', diversifier: 'One stock should not carry us. Take it.', guardian: 'Points in hand beat a maybe.',
  }[coach];
  return { shadow, coach: banks('coach') ? takes : goesOn };
}
