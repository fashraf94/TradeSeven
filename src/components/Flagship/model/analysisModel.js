// src/components/Flagship/model/analysisModel.js
//
// THE ANALYSIS VIEW: the plan first, with its three prices and what both ends
// pay, then the player's say, then its two authors. Shadow says why now, what
// could break it and what it watches; the coach writes the trade. The player's
// own words and the proof behind it all come last.

import { STYLES } from '../../../flagship/rules.js';
import { BOMBS, DAYS, SHORT, marketTime, money, percent, signed as points } from '../words';
import { decidedVoices } from './checkModel';
import { noteBeside } from './notesModel';
import { STYLE_IDS, planPicture } from './planModel';
import { sayOn } from './sheetModel';
import { voicesOf } from './voicesModel';

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

/** What the two ends of a plan say: its points if it fails and if it works. The one it can no longer reach is dimmed. */
function endsOf(facts, plan, live) {
  const end = live?.end, time = end && marketTime(end.seen), closed = facts.step >= facts.closeStep;
  const lose = { points: plan.lose, line: end?.why === 'out' ? `out at ${time}` : 'if it fails', off: !!end && end.why !== 'out' };
  if (live && plan.bank === null) { // raised past the last bomb: it makes what the stock makes
    return { lose, win: end ? { points: '\u2013', line: 'to the close', off: true } : { points: points(live.points), line: closed ? 'at the close' : 'and counting', off: false } };
  }
  return { lose, win: { points: plan.win, line: end?.why === 'bank' ? `banked at ${time}` : 'if it works', off: !!end && end.why !== 'bank' } };
}

/** Is a plan bolder or safer than the coach starts it, by the player's own word. A stock that came with its plan was not changed. */
function changedByYou({ state, signed, startStyle, styleAt }, { symbol, mine, board }) {
  const words = state.styles[symbol] || [];
  return (mine || board) && words.length > 0 && !(signed?.symbol === symbol && words.length === 1) && styleAt(symbol) !== startStyle;
}

/** The plan as the page draws it: whose day, how bold, the three prices, the points at both ends and where it stands. */
function planPart(facts, page) {
  const { plan, live, wait, planDay, nextWeek } = page, end = live?.end, closed = facts.step >= facts.closeStep, changed = changedByYou(facts, page);
  return {
    ...plan, title: `${nextWeek ? "Next week's" : `${DAYS[planDay]}'s`} plan`,
    meta: changed ? { text: 'Changed by you', ink: 'you' } : wait ? { text: 'Waiting', ink: 'gold' } : { text: nextWeek ? 'New each morning' : 'New prices every morning', ink: null },
    startWord: !wait ? 'Start' : wait.price === null ? 'Starts later' : wait.above ? 'Starts above' : 'Starts below', waits: !!wait, startAt: clamp(plan.zero, 33, 67), bankShown: plan.bank ?? 'The close',
    // a plan that ended at one of its own prices says so there; otherwise the points stand under the bar
    now: live && (!end || end.why === 'call') ? { text: `${points(live.points)} ${end ? 'banked' : closed ? 'at the close' : 'now'}`, at: clamp(plan.bead, 24, 76) } : null,
    ends: endsOf(facts, plan, live),
  };
}

const STYLE_LINES = { safe: 'Banks at the first bomb. A small win or a small loss.', balanced: 'Banks at the second bomb, the Double Bagger.', bold: 'Waits for the third bomb. A big win or a big loss.' };

/** The player's say: the same plan safer or bolder, what each pays and costs, and which one each agent would play. */
function sayPart(facts, page) {
  const { symbol, has, free, live, planDay, planPlace, start } = page;
  if (!has) return null;
  const { picked: own, canChange, from } = sayOn(facts, symbol, live?.end), picked = free ? facts.styleFor(symbol) : own, votes = facts.stylesOf(symbol), name = (id) => STYLES[id].label;
  if (!canChange) return null;
  return {
    hint: votes.shadow === votes.coach ? `Both say ${name(votes.shadow)}` : `Shadow says ${name(votes.shadow)}, Coach says ${name(votes.coach)}`,
    cards: STYLE_IDS.map((id) => { const { win, lose } = planPicture(facts, { symbol, style: id, place: planPlace, day: planDay, start }); return { id, name: name(id), win, lose, on: id === picked, shadow: votes.shadow === id, coach: votes.coach === id }; }),
    line: from || STYLE_LINES[picked], undo: changedByYou(facts, page) ? facts.startStyle : null,
  };
}

/** What a rival's stock can do to the player: what each bomb would pay them. Their plan stays theirs. */
function theirsPart(facts, { symbol, side, place }) {
  if (['mine', 'free', 'board'].includes(side)) return null;
  const rival = side === 'rival', pays = (at) => points(facts.planOf(symbol, { style: 'balanced', place: Math.max(0, place), start: facts.startOn(symbol, facts.day), raiseTo: at }).works);
  return {
    title: rival ? `${facts.rival.manager}'s plan` : 'Their plan', line: rival ? 'We cannot see their plan. This is what it can do to us.' : 'We cannot see their plan.',
    costs: rival ? BOMBS.map((b) => ({ name: b.name, points: pays(b.at) })) : [],
  };
}

const TRADES = { safe: 'I bank at the BaggerBomb and get out early if it turns.', balanced: 'I bank at the Double Bagger and get out before a Bust.', bold: 'I go for the TenBagger. A Bust does not scare me out.' };
/** What the plan says in one breath, in the coach's voice. */
function tradeLine({ style, live }) {
  const bank = live ? live.aims.bank : STYLES[style].bank;
  if (bank === null) return 'I let it run to the close.';
  return bank === STYLES[style].bank ? TRADES[style] : `We raised it. I bank at the ${BOMBS.find((b) => b.at === bank).name} now.`;
}
const waitLine = (facts, symbol, wait) => (wait.price === null ? `It waits until ${wait.why || 'another one'} leaves. We hold enough in ${facts.groupName(symbol)}.` : `It has to close ${wait.above ? 'above' : 'below'} ${money(wait.price)} first. That is ${wait.why}.`);
/** How much a stock swings on a normal day, for one that only the other side has. */
const swing = (usual) => (usual >= 3.4 ? 'It can swing' : usual >= 2.2 ? 'It can move' : 'It moves slowly');

function authors(facts, page) {
  const { symbol, side, mine, free, has, wait, tie, planDay } = page, { day, over, study } = facts, stock = facts.stock(symbol), asked = study[symbol] ?? null, known = facts.studied(symbol, day);
  const own = tie || decidedVoices(facts, symbol), says = own || voicesOf(facts, { symbol, side, day: mine ? planDay : day }), reading = !known && asked !== null, nights = stock.studied + (known && asked !== null ? 1 : 0);
  return {
    shadow: {
      verdict: side === 'rival' ? swing(stock.normalDayPct) : says.shadow.verdict, words: own ? says.shadow.line : known ? stock.drives : stock.fact,
      from: known ? `${nights} ${nights === 1 ? 'night' : 'nights'} of study` : reading ? 'reading it tonight' : 'not studied yet',
      risk: known ? stock.slows : 'Not known yet. One night would tell us.', watching: known ? stock.watch : null, canStudy: !known && !reading && !over && (mine || free),
    },
    coach: { verdict: says.coach.verdict, words: wait ? waitLine(facts, symbol, wait) : `${says.coach.line}${has && !own ? ` ${tradeLine(page)}` : ''}`, from: facts.coach.name },
  };
}

/** The proof behind the plan, one question at a time. */
function askPart(facts, { symbol, side, mine, planDay }) {
  const { day, started, step, state, closeStep } = facts, stock = facts.stock(symbol), known = facts.studied(symbol, day), checks = facts.coachChecks(symbol, mine ? planDay : day), found = checks.filter((c) => c.ok).length;
  const lineupOn = side === 'rival' ? facts.rivalLineup : mine ? facts.lineup : () => [], dayOf = mine ? facts.stockDay : facts.rivalDay;
  const week = DAYS.map((_, d) => {
    const today = d === day, seen = d < day || (today && started), upTo = today ? step : closeStep, place = seen ? lineupOn(d).indexOf(symbol) : -1, as = (text, way, how = '') => ({ name: SHORT[d], today, text, way, how });
    if (!seen) return as('\u00b7', null);
    if (place < 0) { const move = facts.moveOn(symbol, d, upTo); return as(percent(move), move < 0 ? 'down' : 'quiet'); }
    const played = dayOf(symbol, d, upTo, place), { end } = played, called = state.calls[d]?.by === 'you' ? 'your call' : 'banked';
    return as(points(played.points), played.points < 0 ? 'down' : 'ink', end ? { bank: 'banked', out: 'got out', call: called }[end.why] : upTo < closeStep ? 'open' : 'close');
  });
  return [
    { id: 'size', question: `How big is this for ${stock.name}?`, side: known ? '' : 'one night away', answer: known ? stock.size : 'Shadow has not studied it yet.' },
    { id: 'check', question: 'What does Coach check?', side: `${found} of ${checks.length}`, checks },
    ...(started || day > 0 ? [{ id: 'week', question: side === 'rival' ? `What did it do for ${facts.rival.manager} this week?` : mine ? 'How did we play it this week?' : 'What did it do this week?', side: '', week }] : []),
  ];
}

/** Where the same plan goes on once the week is over. On the draft board it only says that the player follows the stock there already. */
function ideaPart(facts, { symbol, mine, free, board }) {
  const linked = facts.inIdeas(symbol);
  if (!mine && !free && !(board && linked)) return null;
  const carried = !!facts.state.carried[symbol];
  return { linked, on: linked || carried, text: linked ? `You follow ${symbol} in Ideas too` : carried ? 'It goes on in Ideas after Friday' : 'Carry this plan on in Ideas', line: carried && !linked ? 'Shadow keeps watching the reason' : 'Same reason, longer clock' };
}

const WRITING = { coach: ['Coach is writing the trade', 'Where to start, where to bank and where to get out.'], shadow: ['Shadow is checking the reason', 'What could break it before Friday, and what to watch.'] };
const NOT_WRITTEN = ['Nobody has written one yet', 'Ask for it. Coach writes the trade: where to start, where to bank and where to get out. Shadow checks the reason and what could break it.'];

/** @param {Object} page pageModel's answer */
export function analysisModel(facts, page) {
  const { symbol, has, making, tie } = page, theirs = theirsPart(facts, page), [title, line] = WRITING[making] || NOT_WRITTEN;
  return {
    plan: has ? planPart(facts, page) : null, theirs, empty: has || theirs ? null : { working: !!making, title, line },
    say: sayPart(facts, page), ...authors(facts, page), note: noteBeside(facts, symbol, !!tie), asks: askPart(facts, page), idea: ideaPart(facts, page),
  };
}
