// src/components/Flagship/__fixtures__/truths.js
//
// WHAT THE SCREENS SAY, HELD AGAINST THE FACTS, for the tests. Each line of the
// table was wrong somewhere once: a plan that said two numbers, an agent that
// passed on the stock it had just named, a move that counted three days and
// said two. The dice play some weeks, and at every stop what the game says
// about all forty stocks is looked at with every line of the table.

import { vi } from 'vitest';
import { PICKS, byPlayer, seatOf } from '../../../flagship/draft.js';
import { CHECK } from '../../../flagship/rules.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { SLATE } from '../../../flagship/sample/slate.js';
import { dice, playAtRandom } from '../../../flagship/__fixtures__/weeks.js';
import { START, TABS, uiReducer } from '../uiState';
import { BOMBS, BUSTS, dayName, percent, placeName, signed } from '../words';
import { aboutModel } from '../model/aboutModel';
import { analysisModel } from '../model/analysisModel';
import { bombModel, levelList } from '../model/bombModel';
import { levelsModel } from '../model/chartModel';
import { draftModel } from '../model/draftModel';
import { draftTalk } from '../model/draftTalkModel';
import { faceLabel } from '../model/faceModel';
import { freeLine, freeModel, lately } from '../model/freeModel';
import { groupLine, groupModel } from '../model/groupModel';
import { canStudy, huddleLine } from '../model/huddleLine';
import { huddleModel } from '../model/huddleModel';
import { lineupModel } from '../model/lineupModel';
import { matchModel } from '../model/matchModel';
import { notesOn } from '../model/notesModel';
import { pageModel } from '../model/pageModel';
import { recordModel } from '../model/recordModel';
import { sevenModel } from '../model/sevenModel';
import { sheetModel } from '../model/sheetModel';
import { stageModel } from '../model/stageModel';
import { teamLog } from '../model/teamLog';

const ui = (...moves) => moves.reduce(uiReducer, START);
const sum = (list) => list.reduce((a, b) => a + b, 0);
/** Every object somewhere in a value, and every text. */
function within(value, objects = [], texts = []) {
  if (typeof value === 'string') texts.push(value);
  else if (value && typeof value === 'object') { objects.push(value); Object.values(value).forEach((v) => within(v, objects, texts)); }
  return { objects, texts };
}

// ── What the game says at one stop ──────────────────────────────────────────

/** The tabs and the Huddle. */
function tabsOf(facts) {
  const free = freeModel(facts, START), asked = ['worry', 'win', 'rival'].map((id) => huddleModel(facts, ui(['askHuddle', id]), 1));
  return {
    stage: stageModel(facts, true), match: matchModel(facts), lineup: lineupModel(facts, START), free, freeLine: freeLine(facts, START), group: groupModel(facts), record: recordModel(facts), seven: sevenModel(facts),
    huddle: huddleModel(facts, START, 99), asked, line: TABS.map((t) => huddleLine(facts, t.id, { free: freeLine(facts, START), group: groupLine(facts) })),
  };
}
/** One stock: its own page, the sheet that a tap opens, and the Huddle beside the screen. */
function stockOn(facts, symbol) {
  const side = facts.sideOf(symbol), page = pageModel(facts, symbol, ui(['see', symbol])), bombs = bombModel(facts, page);
  return {
    symbol, side, page, analysis: analysisModel(facts, page), bombs, list: levelList(bombs), levels: levelsModel(facts, page), notes: notesOn(facts, symbol),
    sheet: side === 'free' ? null : sheetModel(facts, { symbol, side, how: 'look' }, facts.day), denied: side === 'mine' ? sheetModel(facts, { symbol, side, how: 'denied' }, facts.day) : null,
    about: aboutModel(facts, ui(['go', 'free']), { symbol, side, how: 'look' }),
  };
}

/** The last trading day: Friday, and the week's fifth unless one is missing. */
const isLast = ({ day, days }) => day === days.length - 1;
const inDraft = (run) => ({ facts, draft }, wrong) => (draft ? run(facts, draft, wrong) : 0);
const inWeek = (run) => (stop, wrong) => (stop.tabs ? run(stop, wrong) : 0);
/** The same for every stock on one of the sides. */
const forStocks = (sides, run) => inWeek((stop, wrong) => sum(stop.stocks.filter((s) => sides.includes(s.side)).map((s) => Number(run(s, stop, (what) => wrong(`${s.symbol}: ${what}`)) ?? 1))));

/**
 * Every truth by its name: how often its case has to come up at least, and what looks for it. It calls wrong() for a
 * lie, and returns how often its case came up.
 */
export const TRUTHS = {
  // the plans
  'a plan that is over says what it was paid, on every screen': [400, inWeek(({ facts, tabs, stocks }, wrong) => {
    if (!facts.started || facts.phase === 'after') return 0;
    return sum(facts.lineup(facts.day).map((symbol, place) => {
      const day = facts.stockDay(symbol, facts.day, facts.step, place), why = day.end?.why, paid = signed(day.points), { page, analysis, bombs, sheet } = stocks.find((s) => s.symbol === symbol);
      if (!day.end && facts.step < facts.closeStep) return 0;
      const plans = { page: page.plan, analysis: analysis.plan, sheet: sheet.plan, huddle: tabs.seven.rows[place].plan, lineup: tabs.lineup.cards[place].plan }, { win, lose } = analysis.plan.ends, { bank, out } = bombs.plan;
      const reached = why === 'call' && facts.state.calls[facts.day].reached, won = why === 'bank' || reached, lost = why === 'out'; // a call can only take a price at or above the plan's own once the plan has been there
      for (const [where, plan] of Object.entries(plans)) if (!plan.done || plan.off.win === won || plan.off.lose === lost || (won && plan.win !== paid) || (lost && plan.lose !== paid)) wrong(`${symbol} on the ${where}: ${JSON.stringify([why, paid, plan])}`);
      if (won ? !/^banked at \d/.test(win.line) || win.points !== paid : win.line !== 'not reached') wrong(`${symbol}, ${why}: ${win.points} ${win.line}`);
      if (lost ? !/^out at \d/.test(lose.line) || lose.points !== paid : lose.line !== 'not reached') wrong(`${symbol}, ${why}: ${lose.points} ${lose.line}`);
      if ((analysis.plan.now?.text.split(' ')[0] ?? null) !== (won || lost ? null : paid)) wrong(`${symbol}, ${why}: ${analysis.plan.now?.text}`);
      if (bank && bank.text !== (why === 'bank' ? `Plan banked ${paid}` : 'Bank price')) wrong(`${symbol}: ${bank.text}`);
      if (out.text !== (why === 'out' ? `Plan got out ${paid}` : 'Get-out price') || out.points !== (why === 'out' ? paid : '')) wrong(`${symbol}: ${out.text} ${out.points}`);
      if (bombs.levels.some((l) => l.tag.startsWith('the plan') && l.tag !== (why === 'bank' ? 'the plan banked here' : 0))) wrong(`${symbol}: ${bombs.levels.map((l) => l.tag)}`);
      if (!bombs.story.includes({ bank: `so the plan banked ${paid}.`, out: 'so the plan got out.', call: reached ? 'It had reached its price.' : 'before the plan did.' }[why] ?? `It ran to the close and made ${paid}.`)) wrong(`${symbol}: ${bombs.story}`);
      if (!tabs.seven.rows[place].text.endsWith(paid) || !tabs.lineup.cards[place].note.startsWith(paid)) wrong(`${symbol}: ${tabs.seven.rows[place].text}, ${tabs.lineup.cards[place].note}`);
      return 1;
    }));
  })],
  'a stock has no plan for a day it will not play': [8, forStocks(['mine'], ({ symbol, page, analysis }, { facts }, wrong) => {
    const next = facts.phase === 'after' ? facts.day + 1 : facts.day;
    if (facts.signed?.drop !== symbol || next < facts.signed.from) return 0;
    const shown = [page.plan, analysis.plan, analysis.say, analysis.empty.title, analysis.empty.line], says = [null, null, null, `No plan for ${dayName(facts, next)}`, `${facts.signed.symbol} takes its place at the bell.`];
    if (JSON.stringify(shown) !== JSON.stringify(says) || page.actions.length) wrong(JSON.stringify([shown, page.actions]));
  })],
  'an offer is about a plan that still runs, and its agent says the same on the stock\'s own page': [400, inWeek(({ facts, tabs, stocks }, wrong) => {
    const offers = [...tabs.free.ours, ...(tabs.seven.hint?.ours ?? [])].filter((o) => !o.on);
    for (const { symbol, by, to } of offers) {
      const { page, analysis } = stocks.find((s) => s.symbol === symbol), today = facts.joinDay === facts.day && facts.started ? page.today : null;
      if (today?.end) wrong(`${symbol} can play ${to}, and it has ended`);
      if (facts.phase === 'check' && facts.check(facts.day).symbol === symbol) wrong(`${symbol} can play ${to} while they argue about it`);
      if (analysis.say?.hint && !analysis.say.cards.find((c) => c.id === to)[by]) wrong(`${by} would play ${symbol} ${to}: ${analysis.say.hint}`);
    }
    return offers.length;
  })],
  'what they would change is as many as the Huddle then offers': [130, inWeek(({ tabs: { seven: { hint } } }, wrong) => {
    if (!hint) return 0;
    if (hint.ours.length !== { one: 1, two: 2 }[hint.text.match(/(one|two)(?: safer)?\.$/)?.[1]]) wrong(`${hint.text} ${hint.ours.length}`);
    return 1;
  })],
  'nobody changes a plan while they argue about it': [20, inWeek(({ facts, tabs, stocks }, wrong) => {
    if (facts.phase !== 'check') return 0;
    const { symbol } = facts.check(facts.day), { analysis, sheet } = stocks.find((s) => s.symbol === symbol);
    if (tabs.seven.dial || tabs.seven.hint || analysis.say || sheet.plan.canChange) wrong(`${symbol}: ${JSON.stringify([tabs.seven.dial, tabs.seven.hint, analysis.say, sheet.plan.canChange])}`);
    return 1;
  })],
  'a plan goes back to what it was when it came': [700, forStocks(['mine'], ({ symbol, analysis: { plan, say } }, { facts }, wrong) => {
    const came = facts.cameAs(symbol), now = facts.styleAt(symbol);
    if (!say) return 0;
    if (say.undo !== (now === came ? null : came)) wrong(`it came ${came}, is ${now}, and goes back to ${say.undo}`);
    if ((plan.meta.text === 'Changed by you') !== (now !== came)) wrong(`${came}, ${now}: ${plan.meta.text}`);
    return now !== came;
  })],
  'an undo in the Huddle and on Free agents goes back one step': [50, inWeek(({ facts, tabs }, wrong) => {
    const done = tabs.free.ours.filter((o) => o.on);
    for (const { symbol, to, text } of done) if (text !== 'Undo' || to !== facts.styleBefore(symbol)) wrong(`${symbol}: ${text} ${to}, it was ${facts.styleBefore(symbol)}`);
    return done.length;
  })],

  // the days
  'after the last bell nobody talks about a tomorrow': [90, inWeek(({ facts, texts }, wrong) => {
    if (!isLast(facts) || !facts.started) return 0;
    texts.filter((t) => /tomorrow|New prices|\bfrom (?:\.|$)|\bon (?:\.|$)/.test(t)).forEach(wrong);
    return 1;
  })],
  'a move counts the days it names': [10000, inWeek(({ facts }, wrong) => sum(SLATE.map(({ symbol }) => {
    const { text, span, moved } = lately(facts, symbol), { closed, live, day, step, closeStep } = facts, days = closed + (live ? 1 : 0);
    if (!moved) return 0;
    const count = { today: 1, 'so far': days, 'in two days': 2, 'in three days': 3 }[span], newest = days - 1;
    const real = percent(sum(Array.from({ length: count }, (_, k) => facts.moveOn(symbol, newest - k, k === 0 && live && newest === day ? step : closeStep))));
    if (text !== real) wrong(`${symbol}: ${text} ${span}, and those days made ${real}`);
    return 1;
  })))],
  'after the close nothing is still on its way': [60, inWeek(({ facts, tabs, stocks }, wrong) => {
    if (!facts.started || facts.step < facts.closeStep) return 0;
    const far = new RegExp(`% (?:to|from a) (?:${[...BOMBS, ...BUSTS].map((b) => b.name).join('|')})`), { texts } = within([tabs.match, tabs.lineup, tabs.huddle.title, tabs.huddle.line, tabs.huddle.shadow, tabs.huddle.coach, stocks.map((s) => [s.about.line, s.bombs.toGo])]);
    texts.filter((t) => far.test(t) || /The plans are not|plans? (?:is|are) open/.test(t)).forEach(wrong);
    return 1;
  })],

  // the two agents
  'an agent stands by the stock it names, and says "Sign it" about no other': [150, forStocks(['free'], ({ symbol, analysis, about }, { facts }, wrong) => {
    const named = facts.answer();
    for (const who of ['shadow', 'coach']) {
      const names = facts.canSign && named[who] === symbol, says = [analysis[who].verdict, about[who].verdict], kind = who === 'shadow' || facts.coachMood(symbol) > 0;
      if (says.some((v) => (names ? v !== (kind ? 'Sign it' : 'If we must') : ['Sign it', 'If we must'].includes(v)))) wrong(`${who} ${names ? 'names it' : 'does not'}: ${says}`);
    }
    return facts.canSign && [named.shadow, named.coach].includes(symbol);
  })],
  'signing somebody always says who leaves': [400, forStocks(['free'], ({ symbol, page }, { facts, tabs }, wrong) => {
    const buttons = [...page.actions.filter((a) => a.id === 'sign').map((a) => a.text), ...(tabs.free.card?.symbol === symbol && tabs.free.card.can === 'sign' ? [tabs.free.card.sign] : [])];
    for (const text of buttons) if (!facts.roster(facts.joinDay).includes(text.match(/, drop (\w+)$/)?.[1])) wrong(text);
    return buttons.length;
  })],
  'a plan never waits for the stock that makes room for it': [300, forStocks(['free'], ({ symbol, page }, { facts, tabs }, wrong) => {
    const row = tabs.free.rows.find((r) => r.symbol === symbol);
    if (page.wait?.why === page.drop || row?.read === `Waits for ${tabs.free.room.drop} to leave`) wrong(`${JSON.stringify(page.wait)}, and ${page.drop} leaves`);
    return facts.waits(symbol)?.price === null;
  })],
  'who just joined is said to play where it stands': [40, inWeek(({ facts, tabs: { huddle } }, wrong) => {
    if (huddle.moment !== 'study') return 0;
    const { symbol, from } = facts.signed, place = placeName(facts.lineup(Math.max(facts.day, from)).indexOf(symbol));
    if (huddle.coach.line !== `It plays ${place} until then.`) wrong(`${symbol}, ${place}: ${huddle.coach.line}`);
    return 1;
  })],
  'the coach goes by what a stock of somebody else did today': [2000, forStocks(['rival', 'taken'], ({ symbol, side, analysis, sheet, about }, { facts }, wrong) => {
    const move = facts.started ? percent(facts.dayMove(symbol)) : '0.0%', words = [analysis.coach.words, sheet.coach.line, about.coach.line].join(' ');
    if ((/Still falling/.test(words) && move[0] === '+') || (/up today/.test(words) && move[0] !== '+') || (/down today/.test(words) && move[0] !== '\u2212')) wrong(`${move}: ${words}`);
    if (side === 'taken' && /us\.|them/.test(words)) wrong(`we do not meet them: ${words}`);
    return /today|falling/.test(words);
  })],
  'the stock an agent worries about is not praised': [30, inWeek(({ facts, tabs: { asked: [worry] } }, wrong) => {
    if (worry.moment === 'tie' || !worry.asks) return 0;
    const { shadow, coach } = facts.makesRoom(), known = facts.studied(shadow, facts.day), kind = facts.coachMood(coach) > 0;
    if (worry.shadow.verdict !== shadow || worry.coach.verdict !== coach) wrong(`${worry.shadow.verdict}, ${worry.coach.verdict}`);
    if (known && worry.shadow.line === facts.studyLine(shadow)) wrong(`${shadow}: ${worry.shadow.line}`);
    if (kind && worry.coach.line === facts.coachLine(coach)) wrong(`${coach}: ${worry.coach.line}`);
    return known || kind;
  })],
  'a coach praises its Star only when it is its kind': [140, inWeek(({ facts, tabs: { lineup } }, wrong) => {
    const star = facts.planned(facts.day)[1], { verdict, line } = lineup.says.coach, moved = facts.lineup(facts.day).indexOf(star) > 1;
    if (moved || facts.coachMood(star, facts.day) > 0) return 0;
    if (verdict !== `${star} is my Star` || line !== 'The closest to my kind that we have studied.') wrong(`${verdict}: ${line}`);
    return 1;
  })],
  'the chart\'s card and the coach\'s verdict agree': [1500, forStocks(['free', 'mine'], ({ symbol, side, page, analysis, levels }, { facts }, wrong) => {
    const likes = facts.coachMood(symbol, side === 'mine' ? page.planDay : facts.day) > 0;
    if (!/^Two of three/.test(levels.checkLine)) return 0;
    if (/can work with that/.test(levels.checkLine) !== likes) wrong(levels.checkLine);
    if (likes && ['Pass', 'Not now'].includes(analysis.coach.verdict)) wrong(`${levels.checkLine} ${analysis.coach.verdict}`);
    return 1;
  })],
  'one night is offered only for a stock that nobody reads yet': [50, forStocks(['mine'], ({ symbol, denied }, { facts }, wrong) => {
    const open = canStudy(facts, symbol);
    if (!!denied.act !== open || /Give me one night/.test(denied.shadow.line) !== (facts.study[symbol] == null)) wrong(`${facts.study[symbol]}: ${denied.act?.text}, ${denied.shadow.line}`);
    return !open && facts.study[symbol] != null;
  })],
  'a bold plan is said to win back no more than it can': [10, inWeek(({ facts, tabs: { free } }, wrong) => {
    if (!/win .*that back/.test(free.say)) return 0;
    const most = free.card.plan?.works ?? 0, short = most < -facts.lead;
    if (/some of that back/.test(free.say) !== short) wrong(`${facts.lead}, ${most}: ${free.say}`);
    return short;
  })],

  // what was decided, and the record of it
  'a note about a call fits what the call was worth': [170, forStocks(['mine'], ({ notes }, { facts }, wrong) => {
    const calls = notes.filter((n) => /^\w+:\d$/.test(n.key) && n.call && !facts.state.notes[n.key]);
    for (const { key, text, worth } of calls) {
      const call = facts.state.calls[key.split(':')[1]], left = call.how === 'keep' && call.reached;
      if ((worth === 0) !== /made no difference/.test(text)) wrong(`${worth}: ${text}`);
      if (left !== /left it banked/.test(text)) wrong(`${JSON.stringify(call)}: ${text}`);
    }
    return calls.length;
  })],
  'the record says there was nothing to decide only while the player has no points of their own': [20, inWeek(({ facts, tabs: { record: { parts } } }, wrong) => {
    const you = parts.find((p) => p.who === 'you'), decided = Object.values(facts.state.calls).some((c) => c?.by === 'you' || c?.by === 'order');
    if (/No ties to break yet|You were away/.test(you.text) && you.made !== 0) wrong(`${you.points}: ${you.text}`);
    return you.made !== 0 && !decided; // points from a Star they named, before any call of theirs
  })],
  'the team\'s log has everything at the moment it happened': [1500, inWeek(({ facts }, wrong) => {
    const log = teamLog(facts, 99), { calls, setAt } = facts.state, when = (key) => log.find((x) => x.key.startsWith(key))?.at;
    for (const { key, at, text } of log) if (at > facts.now && !/ are your Stars$/.test(text)) wrong(`${key} has not happened yet`);
    for (const [d, { at, by }] of Object.entries(calls)) if (by === 'away' ? at !== facts.checkOf(d) + CHECK.answerWithinMs : !log.some((x) => x.key.startsWith(`${d}:`) && x.at === at)) wrong(`the call of day ${d}, ${by}`);
    for (const [d, at] of Object.entries(setAt)) if (facts.state.lineups[d] && !log.some((x) => x.at === at && /lineup$/.test(x.text))) wrong(`the lineup of day ${d}`);
    if (facts.signed && when(`${facts.signed.from}:${facts.signed.symbol} joined`) < facts.signed.at) wrong('it joined before it was signed');
    return log.length;
  })],

  // numbers, in every text
  'no text has a hole in it': [300, ({ texts }, wrong) => {
    texts.filter((t) => /undefined|NaN|\bnull\b|Infinity|\[object|\$0\.00/.test(t)).forEach(wrong);
    return 1;
  }],
  'a bomb pays the same wherever it stands': [170, inWeek(({ facts, tabs: { match }, stocks }, wrong) => sum(match.rows.flatMap((r) => [r.mine, r.theirs]).map(({ symbol, stands }) => {
    if (!['bomb', 'bust'].includes(stands.is)) return 0;
    const level = stocks.find((s) => s.symbol === symbol).bombs.levels.find((l) => l.name === stands.name);
    if (facts.started && (level.points !== stands.points || !level.hit)) wrong(`${symbol} ${stands.name}: ${stands.points}, ${level.points}`);
    return 1;
  })))],
  'a move that reads 0.0% goes nowhere, and any other goes its own way': [100, inWeek(({ tabs, stocks }, wrong) => {
    const all = [], note = (text, way) => { if (/^[+\u2212]?\d+\.\d%/.test(text)) all.push([text, way]); };
    within([tabs, stocks.map((s) => [s.about, s.analysis, s.page.change && { ...s.page.change, text: `${{ 1: '+', [-1]: '\u2212' }[s.page.change.way] ?? ''}${s.page.change.text}` }])]).objects.forEach((o) => { if (typeof o.text === 'string' && typeof o.way === 'number') note(o.text, o.way); });
    stocks.forEach((s) => s.page.status.facts.forEach((f) => { if (!/normal day/.test(f.text)) note(f.text, { up: 1, down: -1 }[f.ink] ?? 0); }));
    for (const [text, way] of all) if (way !== ({ '+': 1, '\u2212': -1 }[text[0]] ?? 0)) wrong(`${text}, ${way}`);
    return all.filter(([text]) => text.startsWith('0.0%')).length;
  })],
  'one point is one point, an arrow is drawn and never written, and nothing says that it was saved': [300, ({ texts }, wrong) => {
    texts.filter((t) => /(?:^|[^\d,.])1 points|[\u2190-\u21ff]|\bsaved\b/.test(t)).forEach(wrong);
    return 1;
  }],
  'a row of the match reads out everything it shows': [4000, inWeek(({ facts, tabs: { match } }, wrong) => sum(match.rows.flatMap((r) => [r.mine, r.theirs]).map((face) => {
    const label = faceLabel(facts, face, 'your Star'), waits = face.state === 'waiting', shows = [face.symbol, 'your Star', ...(waits ? [] : [signed(face.points), percent(face.pct)])];
    if (shows.some((text) => !label.includes(text)) || (face.state === 'banked' && !label.endsWith('Banked')) || (facts.started && waits) !== label.endsWith('No price yet')) wrong(`${shows}: ${label}`);
    return 1;
  })))],
  'a button that says "See the plan" opens a page with a plan': [7000, forStocks(['mine', 'rival', 'taken', 'free'], ({ page, about, sheet }, _, wrong) => {
    const has = page.plan !== null, sees = [about.see, sheet?.see].filter(Boolean).map((text) => text === 'See the plan');
    if (sees.some((plan) => (plan ? !has : has && !page.joins)) || ('see' in about.scene) === sees[0]) wrong(`${has ? 'a plan' : 'no plan'}: ${about.see}, ${sheet?.see}, ${about.scene.see}`); // what only joins tomorrow does not play on the day they look at
    return !has;
  })],

  // the draft
  'an agent that waits for its turn in the draft gets one': [4, inDraft((facts, { wants }, wrong) => {
    const { picks, draft } = facts.state, waits = wants ? ['shadow', 'coach'].filter((who) => wants[who].state === 'waits') : [], ours = (pick) => seatOf(pick) === facts.seats.you && !byPlayer(pick);
    const more = Array.from({ length: PICKS }, (_, pick) => pick).some((pick) => pick > picks.length && ours(pick));
    for (const who of waits) if (wants[who].text !== (more ? 'Next one is mine' : 'Fine with me')) wrong(`pick ${picks.length}, ${draft.talk.by}: ${wants[who].text}`);
    return waits.length && !more;
  })],
};

// ── The weeks ───────────────────────────────────────────────────────────────

/** Everything the game says at one stop. */
function stopAt(facts) {
  const stop = facts.stage === 'draft' ? { facts, draft: draftModel(facts, START), talk: draftTalk(facts, START) } : facts.stage === 'week' ? { facts, tabs: tabsOf(facts), stocks: SLATE.map((s) => stockOn(facts, s.symbol)) } : { facts };
  return { ...stop, texts: within({ ...stop, facts: null }).texts };
}

/**
 * Some weeks of dice, held against the table at every stop.
 * @param {number[]} weeks the throws
 * @param {(facts: Object) => void} [look] called at every stop as well
 * @returns {Object<string, { lies: string[], met: number }>} by the truth's name: what was not true, and how often its case came up
 */
export function holdUp(weeks, look = () => {}) {
  const found = Object.fromEntries(Object.keys(TRUTHS).map((name) => [name, { lies: new Set(), met: 0 }]));
  vi.useFakeTimers();
  for (const seed of weeks) {
    const random = dice(seed), game = createSampleGame(), leave = game.subscribe(() => {});
    playAtRandom({
      game, random, wait: (ms) => vi.advanceTimersByTime(ms),
      look: (facts, when) => {
        const stop = stopAt(facts), at = `week ${seed}, ${when}, day ${facts.day} step ${facts.step}`;
        for (const [name, [, check]] of Object.entries(TRUTHS)) found[name].met += Number(check(stop, (what) => found[name].lies.add(`${at}: ${what}`)));
        look(facts);
      },
    });
    leave();
  }
  vi.useRealTimers();
  return Object.fromEntries(Object.entries(found).map(([name, { lies, met }]) => [name, { lies: [...lies].slice(0, 8), met }]));
}
