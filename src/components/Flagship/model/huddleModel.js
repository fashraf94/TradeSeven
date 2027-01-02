// src/components/Flagship/model/huddleModel.js
//
// THE HUDDLE, NOW: what the team is about at this moment. One headline, the
// stock it is about between the two figures, what each of them says, and what
// the player can do. The week decides which moment it is (momentOf); everything
// said comes from the facts of that moment.

import { STARS } from '../../../flagship/rules.js';
import { coachOf } from '../../../flagship/coaches.js';
import { BOMBS, BUSTS, dayName, listOf, marketTime, percent, placeName, score, shortTime, signed as points, usualDay, wayOf, whenNext } from '../words';
import { decidedVoices, decisionOn, splitWords, tieModel } from './checkModel';
import { faceOf } from './faceModel';
import { canJoin, gapQuestion, lately, roomFor } from './freeModel';
import { foundBy, needOf } from './huddleLine';
import { starsSay } from './lineupModel';
import { noteBeside, openNote } from './notesModel';
import { drawPlan, raisedAt } from './planModel';
import { teamLog } from './teamLog';
import { NO_ANSWER, coachOn, voicesOf } from './voicesModel';

const NAMES = Object.freeze({ shadow: 'Shadow', coach: 'Coach' });
const other = (who) => (who === 'shadow' ? 'coach' : 'shadow');
const say = (verdict, line) => ({ verdict, line });
/** A Star's day that is worth a word of praise, in points. */
const GOOD_DAY = 40;
/** The ring around the stock is full at the last bomb. */
const FULL_RING = BOMBS[BOMBS.length - 1].at;
/** How much of the ring is full, 0 to 1, for a stock so many normal days up. */
export const fillOf = (days) => Math.max(0, Math.min(1, days / FULL_RING));

/** The moment the team is in: 'tie', 'sign', 'over', 'called', 'study', 'after', 'before' or 'quiet'. */
export function momentOf(facts) {
  const { phase, day, over, state } = facts, need = needOf(facts);
  if (need === 'tie' || need === 'sign') return need;
  if (over) return 'over';
  if (phase === 'open' && state.calls[day]) return 'called';
  return need || (phase === 'open' ? 'quiet' : phase);
}

/** The moment the week itself is in. A new stock that waits for its night is no part of that: the day goes on all the same. */
export function weekMoment(facts) {
  const moment = momentOf(facts);
  return moment !== 'study' ? moment : facts.phase === 'open' ? 'quiet' : facts.phase;
}

/** What the day's call turned out to be worth, as a sentence. A plan that went on because one of them had no answer was nobody's call. */
function worthLine(facts, what) {
  const call = facts.callWorth(facts.day);
  return call && call.by !== 'plan' ? ` ${what} ${call.worth > 0 ? `was worth ${call.worth}` : call.worth < 0 ? `cost ${-call.worth}` : 'made no difference'}.` : '';
}
const scoreLine = ({ mine, theirs }) => `${score(mine)} to ${score(theirs)}.`;

/** What was decided about a plan, short enough for a headline. */
const DECIDED = Object.freeze({ bank: (s) => `bank ${s}`, out: () => 'get out', raise: () => 'raise it', run: () => 'let it run', keep: () => 'keep the plan', left: () => 'leave it banked' });

/** Our plans that still run: none before the bell, and none once the closing bell has rung. */
const running = ({ day, step, started, closeStep, lineup, stockDay }) => (!started || step >= closeStep ? [] : lineup(day).filter((symbol, place) => !stockDay(symbol, day, step, place).end));

function headOf(facts, moment, { tie, who, found }) {
  const { day, step, lead, behind, ahead, signed, state, today, week, rival: { manager } } = facts, name = dayName(facts, day);
  switch (moment) {
    case 'tie': return [splitWords(tie), `${tie.late ? 'One of them is still thinking' : 'You break the tie'}. ${tie.left}.`];
    case 'called': {
      const { symbol, by, with: side } = state.calls[day], word = decisionOn(facts, day), did = DECIDED[word](symbol);
      if (by === 'you') return [`You and ${NAMES[side]}: ${did}`, `${NAMES[other(side)]} is in. One team.`];
      if (by === 'away') return [`${NAMES[side]} decided: ${did}`, `You were away, so ties go to ${NAMES[side]}.`];
      if (by === 'order') return [`You called it ahead: ${did}`, 'Your standing order did this.'];
      return by === 'both' ? [`They agreed: ${did}`, 'There was no tie to break.'] : [word === 'left' ? 'It stays banked' : 'The plan goes on', 'They did not both answer, so nothing changes.'];
    }
    case 'sign': return behind ? [`We trail by ${score(-lead)}`, 'Ask them how to catch up.'] : ahead ? [`We lead by ${score(lead)}`, 'Ask them how to protect it.'] : [`${NAMES[who]} found ${found}`, 'Nobody drafted it. One signing a week.'];
    case 'study': return [`One night with ${signed.symbol}`, 'Only a studied stock can be a Star.'];
    case 'before': return [`Ready for ${name}`, `Seven stocks, seven plans. The bell is at ${shortTime(facts.bellOf(day))}.`];
    case 'after': return [today.mine === today.theirs ? `${name} is a tie` : today.mine > today.theirs ? `${name} is yours` : `${name} goes to ${manager}`, `${scoreLine(today)}${worthLine(facts, `The call on ${state.calls[day]?.symbol}`)}`];
    case 'over': return [lead === 0 ? 'The week is a tie' : lead > 0 ? 'You win the week' : `${manager} takes the week`, `${scoreLine(week)}${worthLine(facts, 'The last call')}`];
    default: return ['Nothing needs you', step >= facts.closeStep ? 'That was the closing bell.' : !running(facts).length ? 'Every plan has ended for today.'
      : !facts.checkOf(day) ? 'The plans are doing the work.' : step < facts.checkStep ? `They check the plans at ${marketTime(facts.checkOf(day))}.` : 'The plans run to the close.'];
  }
}

/** Where the week stands, as a headline and a line. */
export function weekHead(facts) {
  const { who, symbol: found } = foundBy(facts), [title, line] = headOf(facts, weekMoment(facts), { tie: tieModel(facts), who, found });
  return { title, line };
}

/** The first Star's day so far, in a few words. */
function starToday(facts) {
  const [star] = facts.lineup(facts.day), { state, hits, falls, stands } = faceOf(facts, { symbol: star, place: 0 });
  const line = state === 'waiting' ? (facts.step >= facts.closeStep ? 'It did not trade today.' : 'It has no price yet.') : state === 'banked' ? 'Its points are banked.' : state === 'out' ? 'Its plan got out for today.'
    : hits ? `It has its ${BOMBS[hits - 1].name}${falls ? `, and it had a ${BUSTS[falls - 1].name}` : ''}.` : falls ? `It had a ${BUSTS[falls - 1].name}. The plan still holds.` : stands.is === 'closed' ? 'It ran to the close.' : `It is ${Math.max(0, stands.away).toFixed(1)}% from a ${stands.name}.`;
  return say(`Watching ${star}`, line);
}
function plansLeft(facts) {
  const open = running(facts).length, next = whenNext(facts, facts.day);
  return open ? say(`${open} plan${open === 1 ? ' is' : 's are'} open`, 'I bank or get out at the price we set.') : say('All seven are done', next ? `New prices ${next} at 8:00.` : 'Our points are in for the week.');
}

/** Once a day has closed: how each agent's own Star did, and whom the coach names for the next day, unless the player has moved that one. */
function starsAfter(facts) {
  const { day, step } = facts, seven = facts.lineup(day), stars = facts.planned(day), next = facts.planned(day + 1)[1], plays = facts.lineup(day + 1).indexOf(next), when = whenNext(facts, day);
  const of = (symbol, more = '') => {
    const place = seven.indexOf(symbol);
    if (place < 0) return say('No Star from me', 'I had not named one today.');
    const { points: made, status } = facts.stockDay(symbol, day, step, place), halted = status === 'no_data';
    return say(halted ? `${symbol} did not trade` : `${symbol} ${points(made)}`, place >= STARS ? 'You moved my Star. I follow your lineup.'
      : more || (halted ? 'My Star had no price today.' : made >= GOOD_DAY ? 'My Star did the work today.' : made > 0 ? 'My Star was quiet today.' : made < 0 ? 'My Star cost us today.' : 'My Star did nothing today.'));
  };
  return { shadow: of(stars[0]), coach: of(stars[1], plays < 0 || plays >= STARS ? '' : next === stars[1] ? `I keep it as my Star ${when}.` : `${next} is my Star ${when}.`) };
}

/** Friday evening: what Shadow found or missed, and how the week was won or lost. */
function weekAfter(facts) {
  const { day, lead, signed, state } = facts, won = Object.keys(state.calls).map((d) => facts.callWorth(Number(d))).filter((c) => c && c.by !== 'away' && c.by !== 'plan').reduce((sum, c) => sum + c.worth, 0);
  const made = signed ? facts.made(signed.symbol) ?? 0 : 0, missed = signed ? null : facts.free().map(({ symbol }) => ({ symbol, move: facts.moveOn(symbol, day) })).sort((a, b) => b.move - a.move)[0];
  return {
    shadow: signed ? say(`${signed.symbol} ${points(made)}`, made > 0 ? 'Nobody drafted it. We found it.' : 'I found it, and it did not work out.')
      : wayOf(missed?.move) > 0 ? say('One we missed', `${missed.symbol} moved ${percent(missed.move)} today without us.`) : say('We missed nothing', 'No free agent went up today.'),
    coach: lead > 0 ? say('Good week', won > 0 ? 'We made our own points on the close calls.' : 'We won it with the lineup.') : say('Next week', lead < 0 ? 'The record shows where we lost it.' : 'One close call decides a week like this.'),
  };
}

const LOOKING = Object.freeze(say('Still looking', 'I have not found one yet.'));
/** The free agent each of them would sign, when the score asks for it, or both on the one that was found. A coach that found none of its kind says so. */
function signVoices(facts, ui, { found, drop }) {
  if (facts.state.looking) return { shadow: say('Give me a second', 'I am looking at every free agent.'), coach: say('Me too', 'I look for one I would play.') };
  if (!gapQuestion(facts)) return voicesOf(facts, { symbol: found, side: 'free', drop });
  const { shadow, coach } = facts.answer(), same = coach === shadow, { wants, line } = coach ? coachOn(facts, coach, roomFor(facts, ui, coach).drop) : {};
  return {
    shadow: shadow ? say(`I found ${shadow}`, facts.stock(shadow).fact) : LOOKING,
    coach: !coach ? LOOKING : say(wants ? (same ? 'I want it too' : `I found ${coach}`) : same ? 'If we must' : `If we must, ${coach}`, line),
  };
}

/** What both say about a stock that just joined, before anybody has studied it. */
function studyVoices(facts) {
  const { day, signed: { symbol, from } } = facts, place = facts.lineup(Math.max(day, from)).indexOf(symbol);
  return { shadow: say('Give me a night', `I read up on it. By ${dayName(facts, day + 1)} it can be a Star.`), coach: say('Fine by me', `It plays ${placeName(place)} until then.`) };
}

function voicesAt(facts, ui, moment, { tie, ...one }) {
  switch (moment) {
    case 'tie': return tie;
    case 'called': return decidedVoices(facts, facts.state.calls[facts.day].symbol) || { shadow: starToday(facts), coach: plansLeft(facts) };
    case 'sign': return signVoices(facts, ui, one);
    case 'study': return studyVoices(facts);
    case 'before': return starsSay(facts, facts.day);
    case 'after': return starsAfter(facts);
    case 'over': return weekAfter(facts);
    default: return { shadow: starToday(facts), coach: plansLeft(facts) };
  }
}

/** The Stars that can still make points for us, each with its day so far: today's while their plans run, else the next day's. None once the week has no plan left for them. */
function starsToCome(facts) {
  const { day, phase, started, days } = facts, open = running(facts), stars = (d, live) => facts.lineup(d).slice(0, STARS).map((symbol, place) => ({ symbol, place, day: d, live: live ? facts.stockDay(symbol, d, facts.step, place) : null }));
  const now = phase === 'after' ? [] : stars(day, started).filter(({ symbol }) => !started || open.includes(symbol));
  return now.length || day === days.length - 1 ? now : stars(day + 1);
}
/** Could one of them make up what we trail by, with a bold plan from where it stands. A plan that runs to the close has no top. */
function oneStarPays(facts, stars) {
  return stars.some(({ symbol, place, day, live }) => {
    const { works } = drawPlan(facts, { symbol, style: 'bold', place, day, live, raiseTo: raisedAt(live) === null ? null : undefined });
    return works === null || works - (live?.points ?? 0) >= -facts.lead;
  });
}
/** The newcomer that can turn the week: the one we signed, unless it cost us points or has no plan left, else the one the team puts forward while one can be signed. */
function helperOf(facts) {
  const { signed, canSign, started, day, days } = facts, symbol = signed?.symbol ?? (canSign ? foundBy(facts).symbol : null);
  return symbol && !(facts.made(symbol) < 0) && (!signed || !started || day < days.length - 1 || running(facts).includes(symbol)) ? symbol : null;
}

/** The questions the player can ask when nothing needs them, and both answers. */
const ASKS = Object.freeze({
  worry: {
    text: () => 'Who worries you?',
    // the stock each of them rates lowest: why, and for one it knows or likes all the same, only that
    answer: (facts) => {
      const { shadow, coach } = facts.makesRoom();
      return {
        shadow: !shadow ? NO_ANSWER : say(shadow, facts.studied(shadow, facts.day) ? 'I studied it. It is still last on my list.' : facts.studyLine(shadow)),
        coach: !coach ? NO_ANSWER : say(coach, facts.coachMood(coach) > 0 ? 'It is my kind, but last on my list.' : facts.coachLine(coach)),
      };
    },
  },
  win: {
    text: () => 'Can we win?',
    answer: (facts) => {
      const { lead, chance, day, openDay } = facts, stars = starsToCome(facts), [star] = stars, yes = chance >= 50 ? 'Yes' : 'It is possible', helper = lead < 0 ? helperOf(facts) : null;
      const stays = openDay !== null && facts.planned(openDay)[1] === facts.planned(day)[1] ? ' I keep the Stars where they are.' : '';
      return {
        shadow: say(yes, helper ? `${helper} is how we catch up.` : !star ? 'Our Stars are done for today.' : lead < 0 ? `${star.symbol} has to carry us now.` : `${star.symbol} carries us if it ${wayOf(star.live?.pct) < 0 ? 'turns' : 'keeps moving'}.`),
        coach: say(yes, lead > 0 ? `We lead by ${score(lead)}.${stays}` : lead < 0 ? `We trail by ${score(-lead)}. ${oneStarPays(facts, stars) ? 'One big Star day covers that.' : 'One Star alone does not cover that.'}` : `It is even.${stays}`),
      };
    },
  },
  rival: {
    text: ({ rival }) => `And ${rival.manager}?`,
    answer: (facts) => {
      const two = facts.rivalLineup(facts.day).slice(0, STARS), { coach } = facts.rival, style = coach && coachOf(coach);
      return {
        shadow: two.length ? say(listOf(two), `${two.length > 1 ? 'Their two Stars' : 'Their Star'}. ${two.length > 1 && two.every((s) => facts.stock(s).setup === 'falling') ? 'Both had been falling.' : two.length > 1 ? 'Watch them.' : 'Watch it.'}`) : say('No Stars yet', 'I cannot see whom they start.'),
        coach: style ? say(style.name, style.line) : say('No coach', 'I cannot say how they play.'),
      };
    },
  },
});

/** What a stock does on a normal day, where there is no move to show. */
export const usualMove = (facts, symbol) => { const usual = usualDay(facts.stock(symbol)); return { text: usual && `${usual} a day`, way: 0 }; };
const NO_PRICE = { text: 'No price', way: 0 };
/** The stock between the two figures: its move, and how far it is on the way to the last bomb. */
function sceneOf(facts, moment, symbol) {
  const { day, started, signed, state } = facts, place = facts.lineup(day).indexOf(symbol), made = moment === 'called' ? state.calls[day] : null, call = made?.by === 'plan' ? null : made, newcomer = moment === 'sign' || moment === 'study';
  const face = started && place >= 0 ? faceOf(facts, { symbol, place }) : null, did = newcomer ? lately(facts, symbol) : null;
  return {
    symbol, move: did?.moved ? { text: did.text, way: did.way } : !face || newcomer ? usualMove(facts, symbol) : face.state === 'waiting' ? NO_PRICE : { text: percent(face.pct), way: wayOf(face.pct) },
    fill: face && !newcomer ? fillOf(face.x) : 0, tint: moment === 'tie' ? 'gold' : call ? 'you' : 'teal',
    /** Whose way it went, 'both' when they agreed, and whether it was the player who took that side. */
    side: call?.by === 'both' ? 'both' : call?.with ?? null, byYou: call?.by === 'you', calls: moment === 'tie' || moment === 'sign',
    // in the evening a page is about the next day, and a stock that leaves at its bell has no plan for that one; nor is there one while they still write it
    ...(((moment === 'after' && signed?.drop === symbol && signed.from > day) || state.writing[symbol] || !facts.hasPlan(symbol)) && { see: 'Look closer at' }),
  };
}

/** @param {number} [most] how many lines of what the team did */
export function huddleModel(facts, ui, most) {
  const moment = momentOf(facts), tie = moment === 'tie' ? tieModel(facts) : null, gap = gapQuestion(facts), { who, symbol: found } = foundBy(facts), drop = found && roomFor(facts, ui, found).drop;
  const symbol = { tie: tie?.symbol, called: facts.state.calls[facts.day]?.symbol, sign: found, study: facts.signed?.symbol }[moment] ?? facts.lineup(facts.day)[0];
  const [title, line] = headOf(facts, moment, { tie, who, found }), calm = !['tie', 'sign', 'study', 'over'].includes(moment), asked = calm ? ASKS[ui.question] : null;
  const says = asked ? asked.answer(facts) : voicesAt(facts, ui, moment, { tie, found, drop });
  return {
    moment, title, line, shadow: says.shadow, coach: says.coach, scene: sceneOf(facts, moment, symbol), log: teamLog(facts, most),
    note: moment === 'tie' ? noteBeside(facts, tie.symbol, true) : asked ? null : openNote(facts),
    away: tie && (tie.late ? 'Say nothing and the plan goes on' : `Say nothing and ${NAMES[facts.orders.away]} decides`),
    sign: moment !== 'sign' ? null : gap ? { ask: gap.id, text: gap.text } : canJoin(facts, found, drop) ? { symbol: found, drop, text: `Sign ${found}, drop ${drop}` } : { ask: null, text: `Look at ${found}` },
    asks: calm ? [...(gap ? [{ id: gap.id, gap: true, text: gap.text }] : []), ...Object.entries(ASKS).slice(gap ? 1 : 0).map(([id, { text }]) => ({ id, text: text(facts), on: ui.question === id }))] : null,
  };
}
