// src/components/Flagship/model/analysisModel.js
//
// THE ANALYSIS VIEW: the plan first, with its three prices and what both ends
// pay, then the player's say, then its two authors. Shadow says why now, what
// could break it and what it watches; the coach writes the trade. The player's
// own words and the proof behind it all come last.

import { STYLES } from '../../../flagship/rules.js';
import { BOMBS, dayName, marketTime, money, nameOf, percent, sentences, shortDay, signed as points, wayOf, whose } from '../words';
import { decidedVoices } from './checkModel';
import { changesOn } from './freeModel';
import { noteBeside } from './notesModel';
import { nameOfPattern } from './patternModel';
import { STYLE_IDS, drawPlan, endedAs, endsLabel, raisedTo } from './planModel';
import { reasonsOf } from './reasonModel';
import { replayOf } from './replayModel';
import { sayOn } from './sheetModel';
import { NO_ANSWER, swingOf, voicesOf } from './voicesModel';

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

const GONE = Object.freeze({ points: '\u2013', line: 'can no longer come', off: true });
/** What the two ends of a plan say: its points if it fails and if it works, and once it is over what it was paid at the one it reached. The other one is dimmed, also when one of them comes right away. */
function endsOf(plan, live) {
  const { off, done, atOnce, soon } = plan, comes = (side) => (atOnce === side ? { points: side === 'bank' ? plan.win : plan.lose, line: soon, off: false } : GONE);
  if (atOnce) return { lose: comes('out'), win: comes('bank') };
  const end = live?.end, say = (side, text, then) => (!done ? then : off[side] ? 'not reached' : `${text} at ${marketTime(end.seen)}`);
  const lose = { points: plan.lose, line: say('lose', 'out', 'if it fails'), off: off.lose };
  if (live && plan.bank === null) { // raised past the last bomb: it makes what the stock makes
    return { lose, win: end ? { points: '\u2013', line: 'to the close', off: true } : { points: points(live.points), line: done ? 'at the close' : 'and counting', off: false } };
  }
  return { lose, win: { points: plan.win, line: say('win', 'banked', 'if it works'), off: off.win } };
}

/** Is a plan bolder or safer than it came, by the player's own word. */
const changedByYou = ({ styleAt, cameAs }, { symbol, mine, board }) => (mine || board) && styleAt(symbol) !== cameAs(symbol);

/** The plan as the page draws it: whose day, how bold, the three prices, the points at both ends and where it stands. */
function planPart(facts, page) {
  const { symbol, plan, live, wait, planDay, nextWeek } = page, end = live?.end, atBell = !wait && !!facts.startsAtBell?.(symbol, planDay), changed = changedByYou(facts, page), how = live && ({ bank: 'banked', out: 'got out' }[endedAs(live)] || (plan.done ? 'at the close' : 'now'));
  return {
    ...plan, title: `${nextWeek ? "Next week's" : `${dayName(facts, planDay)}'s`} plan`,
    meta: changed ? { text: 'Changed by you', ink: 'you' } : wait ? { text: 'Waiting', ink: 'gold' } : { text: atBell ? 'Set at the bell' : 'New each morning', ink: null },
    // in a real week a stock's first day starts at a price that nobody knows before the bell
    startWord: !wait ? (atBell ? 'Starts near' : 'Start') : wait.price === null ? 'Starts later' : wait.above ? 'Starts above' : 'Starts below', waits: !!wait, startAt: clamp(plan.zero, 33, 67), bankShown: plan.bank ?? 'The close',
    // a plan that came to one of its ends says so there; otherwise the points stand under the bar
    now: plan.bead !== null && (!end || (plan.off.win && plan.off.lose)) ? { text: `${points(live.points)} ${how}`, at: clamp(plan.bead, 24, 76) } : null,
    ends: endsOf(plan, live),
  };
}

/** How bold each of them would play it. One that has no answer yet is left out. */
function votesText({ shadow, coach }) {
  if (shadow && shadow === coach) return `Both say ${STYLES[shadow].label}`;
  return [shadow && `Shadow says ${STYLES[shadow].label}`, coach && `Coach says ${STYLES[coach].label}`].filter(Boolean).join(', ');
}

/** What each of the three rests on. */
const STYLE_LINES = { safe: 'Safe needs its sector and SPY to hold.', balanced: 'Balanced follows a steady pattern.', bold: 'Bold takes a riskier pattern.' };

/**
 * The player's say: the same plan safer or bolder, what each pays and costs from here, and which one each agent would play.
 * What a style pays once today's plan is over is about the next day. An agent whose word on the plan was just taken or
 * overruled does not say another one about it.
 */
function sayPart(facts, page) {
  const { symbol, has, mine, free, live, plan, planDay, planPlace, start } = page;
  if (!has) return null;
  const { picked: own, canChange, from } = sayOn(facts, symbol, live?.end), picked = free ? facts.styleFor(symbol) : own, votes = decidedVoices(facts, symbol) ? null : facts.stylesOf(symbol);
  if (!canChange) return null;
  const { live: on, ...when } = mine ? changesOn(facts, symbol) : { place: planPlace, day: planDay, start, live: null }, raised = raisedTo(on), read = facts.chartOn(symbol, when.day);
  return {
    hint: votes ? votesText(votes) : '',
    cards: STYLE_IDS.map((id) => {
      const as = on && id === picked ? plan : drawPlan(facts, { symbol, style: id, live: on, ...when }), { win, lose, atOnce } = as, pattern = facts.patternOn(symbol, id, when.day);
      return { id, name: STYLES[id].label, pattern: pattern ? nameOfPattern(pattern) : read ? 'No pattern today' : '', found: !!pattern, win, lose, atOnce, ends: endsLabel(as), on: id === picked, shadow: votes?.shadow === id, coach: votes?.coach === id };
    }),
    line: from || (raised === undefined ? STYLE_LINES[picked] : raised === null ? 'Raised: it runs to the close.' : `Raised: it banks at the ${raised.name}.`), undo: changedByYou(facts, page) ? facts.cameAs(symbol) : null,
  };
}

/** What a rival's stock can do to the player: what each bomb would pay them. Their plan stays theirs. */
function theirsPart(facts, { symbol, side, place }) {
  if (['mine', 'free', 'board'].includes(side)) return null;
  const rival = side === 'rival', start = facts.startOn(symbol, facts.day), known = rival && place >= 0 && Number.isFinite(start), pays = (at) => points(facts.planOf(symbol, { style: 'balanced', place, start, raiseTo: at }).works);
  return {
    title: rival ? `${whose(facts.rival.manager)} plan` : 'Their plan', line: known ? 'We cannot see their plan. This is what it can do to us.' : 'We cannot see their plan.',
    costs: known ? BOMBS.map((b) => ({ name: b.name, points: pays(b.at) })) : [],
  };
}

/** What the plan says in one breath, in the coach's voice. */
function tradeLine({ style, live, plan }, why) {
  const raised = raisedTo(live);
  if (raised !== undefined) return raised === null ? 'I let it run to the close.' : `We raised it. I bank at the ${raised.name} now.`;
  if (!why) return '';
  return style === 'safe' ? `I bank at the ${plan.bankName}, and I leave early if SPY or its sector turns.` : `I ${style === 'bold' ? 'go for' : 'bank at'} the ${plan.bankName} and get out ${why.out.short}.`;
}
const waitLine = (facts, symbol, wait) => (wait.price === null ? `It waits until ${wait.why || 'another one'} leaves. We hold enough in ${facts.groupName(symbol)}.` : `It has to close ${wait.above ? 'above' : 'below'} ${money(wait.price)} first. That is ${wait.why}.`);
const lastDay = (facts) => dayName(facts, facts.days.length - 1);

function authors(facts, page, why) {
  const { symbol, side, mine, free, has, drop, wait, tie, leaves, planDay } = page, { day, over, study } = facts, stock = facts.stock(symbol), asked = study[symbol] ?? null, known = facts.studied(symbol, day);
  const own = tie || decidedVoices(facts, symbol), says = own || voicesOf(facts, { symbol, side, day: mine && !leaves ? planDay : day, drop }), reading = !known && asked !== null, nights = stock.studied + (known && asked !== null ? 1 : 0);
  return {
    shadow: {
      verdict: side === 'rival' ? swingOf(stock) : says.shadow.verdict, words: own ? says.shadow.line : known ? stock.drives : stock.fact,
      from: known ? `${nights} ${nights === 1 ? 'night' : 'nights'} of study` : reading ? 'reading it tonight' : 'not studied yet',
      risk: known ? stock.slows : 'Not known yet. One night would tell us.', watching: known ? stock.watch : null, canStudy: !known && !reading && !over && !leaves && (mine || free),
    },
    // the coach writes the trade, so it follows what it says about the stock, unless it has no answer yet
    coach: { verdict: says.coach.verdict, words: wait ? waitLine(facts, symbol, wait) : sentences(says.coach.line, has && !own && says.coach.line !== NO_ANSWER.line && tradeLine(page, why)), from: facts.coach.name },
  };
}

/** The proof behind the plan, one question at a time. */
function askPart(facts, { symbol, side, mine, leaves, planDay, drop }) {
  const { day, started, step, state, closeStep } = facts, stock = facts.stock(symbol), known = facts.studied(symbol, day), checks = facts.coachChecks(symbol, mine && !leaves ? planDay : day, drop), found = checks.filter((c) => c.ok).length;
  const lineupOn = side === 'rival' ? facts.rivalLineup : mine ? facts.lineup : () => [], dayOf = mine ? facts.stockDay : facts.rivalDay;
  const week = facts.days.map((_, d) => {
    const today = d === day, seen = d < day || (today && started), upTo = today ? step : closeStep, place = seen ? lineupOn(d).indexOf(symbol) : -1, as = (text, way, how = '') => ({ name: shortDay(facts, d), today, text, way, how });
    if (!seen) return as('\u00b7', null);
    if (place < 0) { const move = facts.moveOn(symbol, d, upTo); return as(percent(move), wayOf(move) < 0 ? 'down' : 'quiet'); }
    const played = dayOf(symbol, d, upTo, place);
    if (played.status === 'no_data') return as('\u00b7', null, upTo < closeStep ? 'no price' : 'no trade');
    const how = mine && played.end?.why === 'call' && state.calls[d]?.by === 'you' ? 'your call' : { bank: 'banked', out: 'got out' }[endedAs(played)];
    return as(points(played.points), played.points < 0 ? 'down' : 'ink', how || (upTo < closeStep ? 'open' : 'close'));
  });
  return [
    { id: 'size', question: `How big is this for ${nameOf(stock) || symbol}?`, side: known ? '' : 'one night away', answer: known ? stock.size : 'Shadow has not studied it yet.' },
    { id: 'check', question: 'What does Coach check?', side: `${found} of ${checks.length}`, checks },
    ...(started || day > 0 ? [{ id: 'week', question: side === 'rival' ? `What did it do for ${facts.rival.manager} this week?` : mine ? 'How did we play it this week?' : 'What did it do this week?', side: '', week }] : []),
  ];
}

/** Where the same plan goes on once the week is over. On the draft board, and for a stock without a plan, it only says that the player follows the stock there already. */
function ideaPart(facts, { symbol, mine, free, board, has }) {
  const linked = facts.inIdeas(symbol), carried = !!facts.state.carried[symbol];
  if (!(mine || free || board) || !(linked || carried || (has && !board))) return null;
  return { linked, on: linked || carried, text: linked ? `You follow ${symbol} in Ideas too` : carried ? `It goes on in Ideas after ${lastDay(facts)}` : 'Carry this plan on in Ideas', line: carried && !linked ? 'Shadow keeps watching the reason' : 'Same reason, longer clock' };
}

const WRITING = { coach: () => ['Coach is writing the trade', 'Where to start, where to bank and where to get out.'], shadow: (facts) => ['Shadow is checking the reason', `What could break it before ${lastDay(facts)}, and what to watch.`] };
const NOT_WRITTEN = ['Nobody has written one yet', 'Ask for it. Coach writes the trade: where to start, where to bank and where to get out. Shadow checks the reason and what could break it.'];

/** What stands in the place of a plan: who is writing it, that nobody has, or who takes the place of a stock that leaves. */
const emptyPart = (facts, { leaves, making }) => (leaves ? [leaves.title, leaves.line] : WRITING[making]?.(facts) || NOT_WRITTEN);

/** @param {Object} page pageModel's answer */
export function analysisModel(facts, page) {
  const { symbol, has, making, tie, planDay, start } = page, theirs = theirsPart(facts, page), [title, line] = emptyPart(facts, page), why = reasonsOf(facts, page, changedByYou(facts, page));
  return {
    plan: has ? planPart(facts, page) : null, theirs, empty: has || theirs ? null : { working: !!making, title, line },
    /** What the plan rests on, with the reason for each price, and its pattern as something to play (replayModel.js). */
    why, replay: why?.pattern ? replayOf(facts, { symbol, pattern: why.pattern.id, planDay, start }) : null,
    say: sayPart(facts, page), ...authors(facts, page, why), note: noteBeside(facts, symbol, !!tie), asks: askPart(facts, page), idea: ideaPart(facts, page),
  };
}
