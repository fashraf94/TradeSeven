// src/components/Flagship/model/huddleModel.js
//
// THE HUDDLE, NOW: what the team is about at this moment. One headline, the
// stock it is about between the two figures, what each of them says, and what
// the player can do. The week decides which moment it is (momentOf); everything
// said comes from the facts of that moment.

import { STARS } from '../../../flagship/rules.js';
import { coachOf } from '../../../flagship/coaches.js';
import { BOMBS, BUSTS, DAYS, listOf, marketTime, percent, score, shortTime, signed as points } from '../words';
import { decidedVoices, tieModel } from './checkModel';
import { faceOf } from './faceModel';
import { canJoin, gapQuestion, roomFor } from './freeModel';
import { needOf } from './huddleLine';
import { starsSay } from './lineupModel';
import { noteBeside, openNote } from './notesModel';
import { teamLog } from './teamLog';
import { voicesOf } from './voicesModel';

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

/** What the day's call turned out to be worth, as a sentence. */
function worthLine(facts, what) {
  const call = facts.callWorth(facts.day);
  return call ? ` ${what} ${call.worth >= 0 ? `was worth ${call.worth}` : `cost ${-call.worth}`}.` : '';
}
const scoreLine = ({ mine, theirs }) => `${score(mine)} to ${score(theirs)}.`;

function headOf(facts, moment, { tie, found }) {
  const { day, lead, behind, ahead, signed, state, today, week, rival: { manager } } = facts;
  switch (moment) {
    case 'tie': return [`They split on ${tie.symbol}`, `You break the tie. ${tie.left}.`];
    case 'called': {
      const { symbol, how, by, with: side } = state.calls[day], did = { bank: `bank ${symbol}`, raise: 'raise it', keep: 'keep the plan' }[how];
      if (by === 'you') return [`You and ${NAMES[side]}: ${did}`, `${NAMES[other(side)]} is in. One team.`];
      if (by === 'away') return [`${NAMES[side]} decided: ${did}`, `You were away, so ties go to ${NAMES[side]}.`];
      return by === 'order' ? [`You called it ahead: ${did}`, 'Your standing order did this.'] : [`The team: ${did}`, 'There was no tie to break.'];
    }
    case 'sign': return behind ? [`We trail by ${-lead}`, 'Ask them how to catch up.'] : ahead ? [`We lead by ${lead}`, 'Ask them how to protect it.'] : [`Shadow found ${found}`, 'Nobody drafted it. One signing a week.'];
    case 'study': return [`One night with ${signed.symbol}`, 'Only a studied stock can be a Star.'];
    case 'before': return [`Ready for ${DAYS[day]}`, `Seven stocks, seven plans. The bell is at ${shortTime(facts.bellOf(day))}.`];
    case 'after': return [today.mine === today.theirs ? `${DAYS[day]} is a tie` : today.mine > today.theirs ? `${DAYS[day]} is yours` : `${DAYS[day]} goes to ${manager}`, `${scoreLine(today)}${worthLine(facts, `The call on ${state.calls[day]?.symbol}`)}`];
    case 'over': return [lead === 0 ? 'The week is a tie' : lead > 0 ? 'You win the week' : `${manager} takes the week`, `${scoreLine(week)}${worthLine(facts, 'The last call')}`];
    default: return ['Nothing needs you', facts.checkOf(day) ? (facts.step < facts.checkStep ? `They check the plans at ${marketTime(facts.checkOf(day))}.` : 'The plans run to the close.') : 'The plans are doing the work.'];
  }
}

/** The first Star's day so far, in a few words. */
function starToday(facts) {
  const [star] = facts.lineup(facts.day), { state, hits, falls, stands } = faceOf(facts, { symbol: star, place: 0 });
  return say(`Watching ${star}`, state === 'banked' ? 'Its points are banked.' : state === 'out' ? 'Its plan got out for today.' : hits ? `It has its ${BOMBS[hits - 1].name}.` : falls ? `It had a ${BUSTS[falls - 1].name}. The plan still holds.` : `It is ${Math.max(0, stands.away).toFixed(1)}% from a ${stands.name}.`);
}
function plansLeft(facts) {
  const { day, step } = facts, open = facts.lineup(day).filter((symbol, place) => !facts.stockDay(symbol, day, step, place).end).length;
  return open ? say(`${open} plan${open === 1 ? ' is' : 's are'} open`, 'I bank or get out at the price we set.') : say('All seven are done', 'New prices tomorrow at 8:00.');
}

/** Monday evening: how each agent's own Star did. */
function starsAfter(facts) {
  const { day, step } = facts, seven = facts.lineup(day), [one, two] = facts.planned(day), next = facts.planned(day + 1)[1];
  const of = (symbol, more = '') => {
    const place = seven.indexOf(symbol), made = facts.stockDay(symbol, day, step, place).points;
    return say(`${symbol} ${points(made)}`, place >= STARS ? 'You moved my Star. I follow your lineup.' : more || (made >= GOOD_DAY ? 'My Star did the work today.' : made > 0 ? 'My Star was quiet today.' : 'My Star cost us today.'));
  };
  return { shadow: of(one), coach: of(two, next === two ? 'I keep it as my Star tomorrow.' : `${next} is my Star tomorrow.`) };
}

/** Friday evening: what Shadow found or missed, and how the week was won or lost. */
function weekAfter(facts) {
  const { day, lead, signed, state } = facts, won = Object.keys(state.calls).map((d) => facts.callWorth(Number(d))).filter((c) => c && c.by !== 'away').reduce((sum, c) => sum + c.worth, 0);
  const made = signed ? facts.made(signed.symbol) ?? 0 : 0, missed = signed ? null : facts.free().map(({ symbol }) => ({ symbol, move: facts.moveOn(symbol, day) })).sort((a, b) => b.move - a.move)[0];
  return {
    shadow: signed ? say(`${signed.symbol} ${points(made)}`, made > 0 ? 'Nobody drafted it. We found it.' : 'I found it, and it did not work out.') : say('One we missed', `${missed.symbol} moved ${percent(missed.move)} today without us.`),
    coach: lead > 0 ? say('Good week', won > 0 ? 'We made our own points on the close calls.' : 'We won it with the lineup.') : say('Next week', lead < 0 ? 'The record shows where we lost it.' : 'One close call decides a week like this.'),
  };
}

/** The free agent each of them would sign, when the score asks for it, or both on the one Shadow found. */
function signVoices(facts, found) {
  if (facts.state.looking) return { shadow: say('Give me a second', 'I am looking at every free agent.'), coach: say('Me too', 'I only bring you one I would play.') };
  if (!gapQuestion(facts)) return voicesOf(facts, { symbol: found, side: 'free' });
  const { shadow, coach } = facts.answer();
  return { shadow: say(`I found ${shadow}`, facts.stock(shadow).fact), coach: say(shadow === coach ? 'I want it too' : `I found ${coach}`, facts.coachLine(coach)) };
}

function voicesAt(facts, moment, { tie, found }) {
  switch (moment) {
    case 'tie': return tie;
    case 'called': return decidedVoices(facts, facts.state.calls[facts.day].symbol) || { shadow: starToday(facts), coach: plansLeft(facts) };
    case 'sign': return signVoices(facts, found);
    case 'study': return { shadow: say('Give me a night', `I read up on it. By ${DAYS[facts.day + 1]} it can be a Star.`), coach: say('Fine by me', 'It plays Support until then.') };
    case 'before': return starsSay(facts, facts.day);
    case 'after': return starsAfter(facts);
    case 'over': return weekAfter(facts);
    default: return { shadow: starToday(facts), coach: plansLeft(facts) };
  }
}

/** The questions the player can ask when nothing needs them, and both answers. */
const ASKS = Object.freeze({
  worry: {
    text: () => 'Who worries you?',
    answer: (facts) => { const { shadow, coach } = facts.makesRoom(); return { shadow: say(shadow, facts.studyLine(shadow)), coach: say(coach, facts.coachLine(coach)) }; },
  },
  win: {
    text: () => 'Can we win?',
    answer: (facts) => {
      const { lead, chance, signed } = facts, [star] = facts.lineup(facts.day), yes = chance >= 50 ? 'Yes' : 'It is possible', found = signed?.symbol ?? facts.freeOrder().shadow[0];
      return { shadow: say(yes, lead >= 0 ? `${star} carries us if it keeps moving.` : `${found} is how we catch up.`), coach: say(yes, lead > 0 ? `We lead by ${lead}. I keep the Stars where they are.` : lead < 0 ? `We trail by ${-lead}. One big Star day covers that.` : 'It is even. I keep the Stars where they are.') };
    },
  },
  rival: {
    text: ({ rival }) => `And ${rival.manager}?`,
    answer: (facts) => {
      const two = facts.rivalLineup(facts.day).slice(0, STARS), { name, line } = coachOf(facts.rival.coach);
      return { shadow: say(listOf(two), `Their two Stars. ${two.every((s) => facts.stock(s).setup === 'falling') ? 'Both had been falling.' : 'Watch them.'}`), coach: say(name, line) };
    },
  },
});

/** The stock between the two figures: its move, and how far it is on the way to the last bomb. */
function sceneOf(facts, moment, symbol) {
  const { day, started, state } = facts, place = facts.lineup(day).indexOf(symbol), call = moment === 'called' ? state.calls[day] : null, newcomer = moment === 'sign' || moment === 'study';
  const face = started && place >= 0 ? faceOf(facts, { symbol, place }) : null, move = newcomer ? facts.moved(symbol) : face?.pct;
  return {
    symbol, move: move === undefined ? { text: `${facts.stock(symbol).normalDayPct.toFixed(1)}% a day`, way: 0 } : { text: percent(move), way: move >= 0 ? 1 : -1 },
    fill: face && !newcomer ? fillOf(face.x) : 0, tint: moment === 'tie' ? 'gold' : call ? 'you' : 'teal',
    /** Whose side the player took, and whether it was them who did. */
    side: call?.with ?? null, byYou: call?.by === 'you', calls: moment === 'tie' || moment === 'sign',
  };
}

/** @param {number} [most] how many lines of what the team did */
export function huddleModel(facts, ui, most) {
  const moment = momentOf(facts), tie = moment === 'tie' ? tieModel(facts) : null, gap = gapQuestion(facts), found = gap ? facts.answer().shadow : facts.freeOrder().shadow[0];
  const symbol = { tie: tie?.symbol, called: facts.state.calls[facts.day]?.symbol, sign: found, study: facts.signed?.symbol }[moment] ?? facts.lineup(facts.day)[0];
  const [title, line] = headOf(facts, moment, { tie, found }), calm = !['tie', 'sign', 'study', 'over'].includes(moment), asked = calm ? ASKS[ui.question] : null, { drop } = roomFor(facts, ui);
  const says = asked ? asked.answer(facts) : voicesAt(facts, moment, { tie, found });
  return {
    moment, title, line, shadow: says.shadow, coach: says.coach, scene: sceneOf(facts, moment, symbol), log: teamLog(facts, most),
    note: moment === 'tie' ? noteBeside(facts, tie.symbol, true) : asked ? null : openNote(facts),
    away: tie && `Say nothing and ${NAMES[facts.orders.away]} decides`,
    sign: moment !== 'sign' ? null : gap ? { ask: gap.id, text: gap.text } : canJoin(facts, found) ? { symbol: found, drop, text: `Sign ${found}, drop ${drop}` } : { ask: null, text: `Look at ${found}` },
    asks: calm ? [...(gap ? [{ id: gap.id, gap: true, text: gap.text }] : []), ...Object.entries(ASKS).slice(gap ? 1 : 0).map(([id, { text }]) => ({ id, text: text(facts), on: ui.question === id }))] : null,
  };
}
