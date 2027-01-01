// src/components/Flagship/model/recordModel.js
//
// THE RECORD: how much of the week's points each of the three brought in, how
// the plans ended, and who was right when the two agents split. Every point in
// it is one the stocks made; the four parts always add up to the score.

import { STARS } from '../../../flagship/rules.js';
import { SHORT, listOf, score, signed as points } from '../words';
import { canStudy } from './huddleLine';

/** The bars are drawn against this many points at least, so a small lead does not look like a big one. */
const FULL_BAR = 60;
const NAMES = Object.freeze({ shadow: 'Shadow', coach: 'Coach' });

/** The days that have points, each with the moment they count up to. */
const daysIn = ({ day, started, step, closeStep }) => Array.from({ length: day + (started ? 1 : 0) }, (_, d) => ({ d, now: d === day ? step : closeStep }));
/** The plan checks that are settled, newest first. */
export const settledCalls = (facts) => Object.keys(facts.state.calls).map((d) => facts.callWorth(Number(d))).filter(Boolean).reverse();
/** Was a call the player's: made at 2:00 PM, or ahead of it with a standing order. */
const isYours = ({ by }) => by === 'you' || by === 'order';

/**
 * Whose points they are. A Star belongs to who named it: each agent for its own, the player for one they put there. What a
 * call of the player's changed moves from that Star to the player. Shadow also gets the other places of a stock it found.
 */
function shares(facts, calls) {
  const made = { shadow: 0, coach: 0, you: 0 }, { signed } = facts, starOf = (symbol, d) => { const [one, two] = facts.planned(d); return symbol === one ? 'shadow' : symbol === two ? 'coach' : 'you'; };
  for (const { d, now } of daysIn(facts)) {
    facts.lineup(d).forEach((symbol, place) => {
      const who = place < STARS ? starOf(symbol, d) : symbol === signed?.symbol ? 'shadow' : null;
      if (who) made[who] += facts.stockDay(symbol, d, now, place).points;
    });
  }
  for (const call of calls.filter(isYours)) {
    const from = call.place < STARS ? starOf(call.symbol, call.day) : call.symbol === signed?.symbol ? 'shadow' : null;
    if (from) made[from] -= call.worth;
    made.you += call.worth;
  }
  return made;
}

const DID = Object.freeze({ bank: 'banked', raise: 'raised the price on', keep: 'kept the plan on' });
/** What the player did at 2:00 PM, in one line: 'You kept the plan on GEV and NRG'. */
function yourPart(facts, calls) {
  const own = calls.filter(isYours).reverse(), today = facts.state.calls[facts.day], open = today && isYours(today) && !own.some((c) => c.day === facts.day);
  if (!own.length) return open ? `Your call on ${today.symbol} counts at the close` : calls.some((c) => c.by === 'away') ? 'You were away for the ties' : 'No ties to break yet';
  return `You ${listOf([...new Set(own.map((c) => c.how))].map((how) => `${DID[how]} ${listOf(own.filter((c) => c.how === how).map((c) => c.symbol))}`))}`;
}

/** How the plans ended so far, and what that was worth. One that is still running does not count yet. */
function plansDid(facts) {
  const did = { bank: [0, 0], out: [0, 0], close: [0, 0] };
  for (const { d, now } of daysIn(facts)) {
    facts.lineup(d).forEach((symbol, place) => {
      const { end, points: made } = facts.stockDay(symbol, d, now, place), how = end ? (end.why === 'out' ? 'out' : 'bank') : now >= facts.closeStep ? 'close' : null;
      if (how) { did[how][0] += 1; did[how][1] += made; }
    });
  }
  const box = (id, name, ink) => ({ id, name, ink, count: did[id][0], points: did[id][0] ? points(did[id][1]) : '\u00b7', lost: did[id][1] < 0 });
  return Object.values(did).some(([count]) => count) ? [box('bank', 'Banked', 'bank'), box('out', 'Got out', 'out'), box('close', 'Ran to the close', 'ink2')] : null;
}

/** 'You sided with Coach: keep the plan on GEV' */
function callText({ symbol, how, by, with: side, reached }) {
  const who = by === 'you' ? `You sided with ${NAMES[side]}` : by === 'away' ? `You were away, so ${NAMES[side]}` : by === 'order' ? 'You called ahead' : 'They agreed';
  return `${who}: ${how === 'bank' ? `bank ${symbol}` : how === 'raise' ? `raise ${symbol}` : reached ? `leave ${symbol} banked` : `keep ${symbol}'s plan`}`;
}

/** Who was right when they split: last week's three splits and this week's. */
function splits(facts, calls) {
  const past = facts.pastSplits, split = calls.filter((c) => c.right), own = calls.filter(isYours);
  const agent = (who) => ({ who, name: NAMES[who], right: past.filter((p) => p.right === who).length + split.filter((c) => c.right === who).length, of: past.length + split.length });
  const row = (symbol, when, text, worth) => ({ symbol, when, text, worth: points(worth), way: worth >= 0 ? 1 : -1 });
  return {
    counts: [agent('shadow'), agent('coach'), { who: 'you', name: 'You', right: past.filter((p) => p.worth >= 0).length + own.filter((c) => c.worth >= 0).length, of: past.length + own.length }],
    rows: [...calls.map((c) => row(c.symbol, SHORT[c.day], callText(c), c.worth)), ...past.map((p) => row(p.symbol, p.week.replace('week', 'Wk'), p.did, p.worth))],
  };
}

export function recordModel(facts) {
  const { signed, week, direction } = facts, calls = settledCalls(facts), made = shares(facts, calls), rest = week.mine - made.shadow - made.coach - made.you;
  const parts = [
    { who: 'shadow', text: signed && facts.made(signed.symbol) !== null ? `Its Stars, and finding ${signed.symbol}` : 'The Star it named', made: made.shadow },
    { who: 'coach', text: 'The Star it named', made: made.coach }, { who: 'you', text: yourPart(facts, calls), made: made.you }, { who: 'rest', text: 'Everyone else in the lineup', made: rest },
  ];
  const full = Math.max(FULL_BAR, ...parts.map((p) => Math.abs(p.made)));
  const unread = facts.roster(facts.day).filter((s) => canStudy(facts, s)).map((symbol) => ({ symbol, made: facts.made(symbol) ?? 0 })).sort((a, b) => b.made - a.made)[0];
  return {
    parts: parts.map((p) => ({ ...p, points: points(p.made), lost: p.made < 0, share: Math.max(2, (Math.abs(p.made) / full) * 100) })),
    plans: plansDid(facts), splits: splits(facts, calls),
    /** The stock that made the most for the player while nobody knows why. */
    study: unread?.made > 0 ? { symbol: unread.symbol, text: `${unread.symbol} has scored ${score(unread.made)} for you, and nobody has studied it.` } : null,
    direction: { id: direction.id, name: direction.name, text: signed && facts.fitsDirection(signed.symbol) ? `${signed.symbol} joined this direction. Your plans can use it too.` : 'What it learns here goes back to your plans.' },
  };
}
