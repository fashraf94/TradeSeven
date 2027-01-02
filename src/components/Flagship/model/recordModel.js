// src/components/Flagship/model/recordModel.js
//
// THE RECORD: how much of the week's points each of the three brought in, how
// the plans ended, how each chart pattern did, and who was right when the two
// agents split. Every point in it is one the stocks made; the four parts always
// add up to the score.

import { STARS, STYLES } from '../../../flagship/rules.js';
import { dayName, listOf, money, nameOf, score, shortDay, signed as points } from '../words';
import { DID, TO_DO, decisionOn, wentOn } from './checkModel';
import { canStudy } from './huddleLine';
import { boldOf, nameOfPattern } from './patternModel';
import { endedAs } from './planModel';

/** The bars are drawn against this many points at least, so a small lead does not look like a big one. */
const FULL_BAR = 60;
const NAMES = Object.freeze({ shadow: 'Shadow', coach: 'Coach' });

/** The days that have points, each with the moment they count up to. */
const daysIn = ({ day, started, step, closeStep }) => Array.from({ length: day + (started ? 1 : 0) }, (_, d) => ({ d, now: d === day ? step : closeStep }));
/** The plan checks that are settled, newest first. */
const settledCalls = (facts) => Object.keys(facts.state.calls).map((d) => facts.callWorth(Number(d))).filter(Boolean).reverse();
/** Was a call the player's: made at 2:00 PM, or ahead of it with a standing order. */
const isYours = ({ by }) => by === 'you' || by === 'order';

/**
 * Whose points they are. A Star belongs to who named it: each agent for its own, the player for one they put there. What a
 * call of the player's changed moves from that Star to the player. Shadow also gets the other places of a stock it found.
 */
const starOf = (facts, symbol, d) => { const [one, two] = facts.planned(d); return symbol === one ? 'shadow' : symbol === two ? 'coach' : 'you'; };
function shares(facts, calls) {
  const made = { shadow: 0, coach: 0, you: 0 }, { signed } = facts;
  for (const { d, now } of daysIn(facts)) {
    facts.lineup(d).forEach((symbol, place) => {
      const who = place < STARS ? starOf(facts, symbol, d) : symbol === signed?.symbol ? 'shadow' : null;
      if (who) made[who] += facts.stockDay(symbol, d, now, place).points;
    });
  }
  for (const call of calls.filter(isYours)) {
    const from = call.place < STARS ? starOf(facts, call.symbol, call.day) : call.symbol === signed?.symbol ? 'shadow' : null;
    if (from) made[from] -= call.worth;
    made.you += call.worth;
  }
  return made;
}

const once = (list) => [...new Set(list)];
/** What was done to some stocks, each named once: 'banked GEV and NRG', 'banked GEV twice'. */
function didTo(did, symbols) {
  const names = once(symbols), times = symbols.length;
  return `${DID[did](listOf(names))}${names.length > 1 || times < 2 ? '' : times === 2 ? ' twice' : ` ${times} times`}`;
}
/** What the player's points come from, in one line: the plans they decided on at 2:00 PM and the Stars they named. 'You kept the plan on GEV and NRG'. */
function yourPart(facts, calls) {
  const own = calls.filter(isYours).reverse().map((c) => ({ ...c, did: decisionOn(facts, c.day) })), today = facts.state.calls[facts.day], open = today && isYours(today) && !own.some((c) => c.day === facts.day);
  const stars = once(daysIn(facts).flatMap(({ d }) => facts.lineup(d).slice(0, STARS).filter((symbol) => starOf(facts, symbol, d) === 'you')));
  const parts = [...once(own.map((c) => c.did)).map((did) => didTo(did, own.filter((c) => c.did === did).map((c) => c.symbol))), ...(stars.length ? [`made ${listOf(stars)} ${stars.length > 1 ? 'Stars' : 'a Star'}`] : [])];
  if (parts.length) return `You ${listOf(parts)}`;
  return open ? `Your call on ${today.symbol} counts at the close` : calls.some((c) => c.by === 'away') ? 'You were away for the ties' : 'No ties to break yet';
}

/** Every plan of the week that has ended, oldest first: one that is still running does not count yet. `pattern` is what it rested on that morning. */
const endedPlans = (facts) => daysIn(facts).flatMap(({ d, now }) => facts.lineup(d).flatMap((symbol, place) => {
  const played = facts.stockDay(symbol, d, now, place), how = played.status === 'no_data' ? null : endedAs(played) ?? (now >= facts.closeStep ? 'close' : null);
  return how ? [{ d, symbol, how, end: played.end, made: played.points, start: played.start, style: played.style, pattern: facts.patternOn(symbol, played.style, d) }] : [];
}));
const sum = (plans) => plans.reduce((all, { made }) => all + made, 0);

/** How the plans ended so far, and what that was worth. */
function plansDid(ended) {
  const box = (id, name, ink) => { const plans = ended.filter(({ how }) => how === id), made = sum(plans); return { id, name, ink, count: plans.length, points: plans.length ? points(made) : '\u00b7', lost: made < 0 }; };
  return ended.length ? [box('bank', 'Banked', 'bank'), box('out', 'Got out', 'out'), box('close', 'Ran to the close', 'ink2')] : null;
}

const HOW = Object.freeze({ bank: 'banked', out: 'got out', close: 'ran to the close' });
/** How one plan ended: 'Banked at $612.40', 'Left when SPY turned', 'Ran to the close'. */
const endWords = ({ how, end }) => (how === 'close' ? 'Ran to the close' : end.why === 'watch' ? `Left when ${end.by} turned` : `${how === 'bank' ? 'Banked' : 'Got out'} at ${money(end.price)}`);

/**
 * How each pattern did: the one with the most plans first, and the plans without a pattern at the end. Every plan says how
 * it ended, and one with a pattern can be played again on the chart of its morning (replayModel.js) from `planDay` and `start`.
 */
function patternsDid(facts, ended) {
  const group = (id) => {
    const plans = ended.filter(({ pattern }) => pattern === id), made = sum(plans);
    return {
      id: id ?? 'none', name: id ? nameOfPattern(id) : 'No pattern', style: id ? STYLES[plans[0].style].label : '', bold: id ? boldOf(id) : null, made, points: points(made), way: Math.sign(made),
      line: Object.keys(HOW).map((how) => [plans.filter((p) => p.how === how).length, HOW[how]]).filter(([count]) => count).map(([count, did]) => `${count} ${did}`).join(', '),
      plans: plans.reverse().map((p) => ({ key: `${p.d}:${p.symbol}`, symbol: p.symbol, name: nameOf(facts.stock(p.symbol)), when: shortDay(facts, p.d), day: dayName(facts, p.d), planDay: p.d, start: p.start, pattern: id, text: id ? endWords(p) : `${STYLES[p.style].label}. ${endWords(p)}`, points: points(p.made), way: Math.sign(p.made) })),
    };
  };
  return once(ended.map(({ pattern }) => pattern)).map(group).sort((a, b) => (a.id === 'none') - (b.id === 'none') || b.plans.length - a.plans.length || b.made - a.made);
}

/** 'You sided with Coach: keep GEV's plan'. Without an answer from both nobody decided anything, and the plan went on. */
function callText(facts, { symbol, day, by, with: side }) {
  const did = decisionOn(facts, day), who = { you: `You sided with ${NAMES[side]}`, away: `You were away, so ${NAMES[side]}`, order: 'You called ahead', both: 'They agreed' }[by];
  return who ? `${who}: ${TO_DO[did](symbol)}` : `They did not both answer, so ${wentOn(did, symbol)}`;
}

/** Who was right when they split: last week's three splits and this week's. */
function splits(facts, calls) {
  const past = facts.pastSplits, split = calls.filter((c) => c.right), own = calls.filter(isYours);
  const agent = (who) => ({ who, name: NAMES[who], right: past.filter((p) => p.right === who).length + split.filter((c) => c.right === who).length, of: past.length + split.length });
  const row = (key, symbol, when, text, worth) => ({ key, symbol, when, text, worth: points(worth), way: Math.sign(worth) });
  return {
    counts: [agent('shadow'), agent('coach'), { who: 'you', name: 'You', right: past.filter((p) => p.worth >= 0).length + own.filter((c) => c.worth >= 0).length, of: past.length + own.length }],
    rows: [...calls.map((c) => row(`${c.day}`, c.symbol, shortDay(facts, c.day), callText(facts, c), c.worth)), ...past.map((p) => row(`${p.week} ${p.day}`, p.symbol, p.week.replace('week', 'Wk'), p.did, p.worth))],
  };
}

export function recordModel(facts) {
  const { signed, week, direction } = facts, calls = settledCalls(facts), ended = endedPlans(facts), made = shares(facts, calls), rest = week.mine - made.shadow - made.coach - made.you;
  const parts = [
    { who: 'shadow', text: signed && facts.made(signed.symbol) !== null ? `Its Stars, and finding ${signed.symbol}` : 'The Star it named', made: made.shadow },
    { who: 'coach', text: 'The Star it named', made: made.coach }, { who: 'you', text: yourPart(facts, calls), made: made.you }, { who: 'rest', text: 'Everyone else in the lineup', made: rest },
  ];
  const full = Math.max(FULL_BAR, ...parts.map((p) => Math.abs(p.made)));
  const unread = facts.roster(facts.day).filter((s) => s !== signed?.drop && canStudy(facts, s)).map((symbol) => ({ symbol, made: facts.made(symbol) ?? 0 })).sort((a, b) => b.made - a.made)[0];
  return {
    parts: parts.map((p) => ({ ...p, points: points(p.made), lost: p.made < 0, share: Math.max(2, (Math.abs(p.made) / full) * 100) })),
    plans: plansDid(ended), patterns: patternsDid(facts, ended), splits: splits(facts, calls),
    /** The stock that made the most for the player while nobody knows why. */
    study: unread?.made > 0 ? { symbol: unread.symbol, text: `${unread.symbol} has scored ${score(unread.made)} for you, and nobody has studied it.` } : null,
    direction: direction && { id: direction.id, name: direction.name, text: signed && facts.fitsDirection(signed.symbol) ? `${signed.symbol} joined this direction. Your plans can use it too.` : 'What it learns here goes back to your plans.' },
  };
}
