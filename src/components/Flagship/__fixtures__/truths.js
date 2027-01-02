// src/components/Flagship/__fixtures__/truths.js
//
// WHAT THE SCREENS SAY, HELD AGAINST THE FACTS, for the tests. Each line of the
// table was wrong somewhere once: a plan that said two numbers, an agent that
// passed on the stock it had just named, a move that counted three days and
// said two. The dice play some weeks, and at every stop what the game says
// about all forty stocks is looked at with every line of the table.

import { vi } from 'vitest';
import { PATTERNS, PATTERN_IDS } from '../../../flagship/patterns.js';
import { CHECK, STARS, STYLES, TURN } from '../../../flagship/rules.js';
import { factsOf } from '../../../flagship/__fixtures__/sample.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { MARKET, SLATE, fundOf } from '../../../flagship/sample/slate.js';
import { dice, playAtRandom } from '../../../flagship/__fixtures__/weeks.js';
import { START, TABS, uiReducer } from '../uiState';
import { BOMBS, BUSTS, dayName, money, percent, placeName, signed } from '../words';
import { aboutModel } from '../model/aboutModel';
import { analysisModel } from '../model/analysisModel';
import { bombModel, levelList } from '../model/bombModel';
import { levelsModel } from '../model/chartModel';
import { draftModel } from '../model/draftModel';
import { draftTalk } from '../model/draftTalkModel';
import { faceLabel, noPrice, underFuse } from '../model/faceModel';
import { freeLine, freeModel, lately } from '../model/freeModel';
import { groupLine, groupModel } from '../model/groupModel';
import { canStudy, huddleLine } from '../model/huddleLine';
import { huddleModel } from '../model/huddleModel';
import { lineupModel } from '../model/lineupModel';
import { matchModel } from '../model/matchModel';
import { notesOn } from '../model/notesModel';
import { pageModel } from '../model/pageModel';
import { patternsModel } from '../model/patternModel';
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
    symbol, side, page, analysis: analysisModel(facts, page), bombs, list: levelList(bombs), levels: levelsModel(facts, page), patterns: patternsModel(facts, page), notes: notesOn(facts, symbol),
    sheet: side === 'free' ? null : sheetModel(facts, { symbol, side, how: 'look' }, facts.day), denied: side === 'mine' ? sheetModel(facts, { symbol, side, how: 'denied' }, facts.day) : null,
    about: aboutModel(facts, ui(['go', 'free']), { symbol, side, how: 'look' }),
  };
}

/** The last trading day: Friday, and the week's fifth unless one is missing. */
const isLast = ({ day, days }) => day === days.length - 1;
/** What a stock did over the last two days that closed, in percent. */
const ran = ({ closed, closeStep, moveOn }, symbol) => sum([1, 2].filter((k) => closed >= k).map((k) => moveOn(symbol, closed - k, closeStep)));
/** How the score would play one of ours, and how the player's own question about the free agents would: 'bold', 'safe', or nothing. */
const gapStyle = ({ behind, ahead }) => (behind ? 'bold' : ahead ? 'safe' : undefined), askedStyle = (facts) => ({ up: 'bold', safe: 'safe' })[facts.canSign ? facts.answer().asks : ''];
/** Up to two of ours that would play bolder or safer, on Free agents and in the Huddle, without the ones that do already. */
const offersOf = ({ free, seven }) => [...free.ours, ...(seven.hint?.ours ?? [])].filter((o) => !o.on);
/** The day's plan of one of our Stars, as long as it runs. */
const starRuns = (facts, symbol) => { const { day, step, closeStep, started, lineup, stockDay } = facts, place = lineup(day).indexOf(symbol); return place >= 0 && place < STARS && (!started || (step < closeStep && !stockDay(symbol, day, step, place).end)); };
const inDraft = (run) => ({ facts, draft }, wrong) => (draft ? run(facts, draft, wrong) : 0);
const inWeek = (run) => (stop, wrong) => (stop.tabs ? run(stop, wrong) : 0);
/** The same for every stock on one of the sides. */
const forStocks = (sides, run) => inWeek((stop, wrong) => sum(stop.stocks.filter((s) => sides.includes(s.side)).map((s) => Number(run(s, stop, (what) => wrong(`${s.symbol}: ${what}`)) ?? 1))));

/** The price that a sentence about a line of the chart names. */
const priceIn = (text) => Number(text.match(/\$([\d,]+\.\d\d)/)?.[1].replace(/,/g, ''));
const CENT = 0.0101; // what rounding to whole cents can add
/** The patterns on a stock's chart that belong to one kind of plan, or all of them. */
const onChart = (chart, style) => chart.there.filter((id) => !style || PATTERNS[id].style === style);
/** The prices of a chart's lines that lie between two prices: those that can hold a price up, or those that can stop one. */
const linesIn = ({ lines }, can, from, to) => lines.filter(({ id, price }) => (id.startsWith('average') || (can === 'hold') === !id.startsWith('high')) && price >= from && price < to).map(({ price }) => price);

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
      if (day.status === 'no_data' || (!day.end && facts.step < facts.closeStep)) return 0;
      const plans = { page: page.plan, analysis: analysis.plan, sheet: sheet.plan, huddle: tabs.seven.rows[place].plan, lineup: tabs.lineup.cards[place].plan }, { win, lose } = analysis.plan.ends, { bank, out } = bombs.plan;
      const reached = why === 'call' && facts.state.calls[facts.day].reached, won = why === 'bank' || reached, lost = why === 'out'; // a call can only take a price at or above the plan's own once the plan has been there
      for (const [where, plan] of Object.entries(plans)) if (!plan.done || plan.off.win === won || plan.off.lose === lost || (won && plan.win !== paid) || (lost && plan.lose !== paid)) wrong(`${symbol} on the ${where}: ${JSON.stringify([why, paid, plan])}`);
      if (won ? !/^banked at \d/.test(win.line) || win.points !== paid : win.line !== 'not reached') wrong(`${symbol}, ${why}: ${win.points} ${win.line}`);
      if (lost ? !/^out at \d/.test(lose.line) || lose.points !== paid : lose.line !== 'not reached') wrong(`${symbol}, ${why}: ${lose.points} ${lose.line}`);
      if ((analysis.plan.now?.text.split(' ')[0] ?? null) !== (won || lost ? null : paid)) wrong(`${symbol}, ${why}: ${analysis.plan.now?.text}`);
      if (bank && bank.text !== (why === 'bank' ? `Plan banked ${paid}` : 'Bank price')) wrong(`${symbol}: ${bank.text}`);
      if (out.text !== (why === 'out' ? `Plan got out ${paid}` : 'Get-out price') || out.points !== (why === 'out' ? paid : '')) wrong(`${symbol}: ${out.text} ${out.points}`);
      if (bombs.levels.some((l) => l.tag.startsWith('the plan') && l.tag !== (why === 'bank' ? 'the plan banked here' : 0))) wrong(`${symbol}: ${bombs.levels.map((l) => l.tag)}`);
      if (!bombs.story.includes({ bank: `so the plan banked ${paid}.`, out: 'so the plan got out.', watch: `${day.end?.by} turned down, so the plan left at ${money(day.end?.price)} with ${paid}.`, call: reached ? 'It had reached its price.' : 'before the plan did.' }[why] ?? `It ran to the close and made ${paid}.`)) wrong(`${symbol}: ${bombs.story}`);
      if (!tabs.seven.rows[place].text.endsWith(paid) || !tabs.lineup.cards[place].note.startsWith(paid)) wrong(`${symbol}: ${tabs.seven.rows[place].text}, ${tabs.lineup.cards[place].note}`);
      return 1;
    }));
  })],
  'a stock has no plan for a day it will not play, on any of its views': [4, forStocks(['mine'], ({ symbol, page, analysis, levels }, { facts, tabs }, wrong) => {
    const next = facts.phase === 'after' ? facts.day + 1 : facts.day;
    if (facts.signed?.drop !== symbol || next < facts.signed.from) return 0;
    const title = `No plan for ${dayName(facts, next)}`, line = `${facts.signed.symbol} takes its place at the bell.`;
    const shown = [page.plan, analysis.plan, analysis.say, analysis.empty.title, analysis.empty.line, levels.levels, levels.note, levels.empty], says = [null, null, null, title, line, null, 'it leaves', { title, line }];
    if (JSON.stringify(shown) !== JSON.stringify(says) || page.actions.length || analysis.shadow.canStudy || tabs.record.study?.symbol === symbol) wrong(JSON.stringify([shown, page.actions, analysis.shadow.canStudy, tabs.record.study]));
  })],
  'an offer is about a plan that still runs and rests on a pattern of its chart, and the stock\'s own page says the same about it: who would, and what it then pays': [150, inWeek(({ facts, tabs, stocks }, wrong) => {
    const offers = offersOf(tabs);
    for (const { symbol, by, to, ...offer } of offers) {
      const { page, analysis } = stocks.find((s) => s.symbol === symbol), today = facts.joinDay === facts.day && facts.started ? page.today : null, cards = analysis.say?.cards ?? [], then = cards.find((c) => c.id === to), now = cards.find((c) => c.on);
      if (today?.end) wrong(`${symbol} can play ${to}, and it has ended`);
      if (facts.phase === 'check' && facts.check(facts.day).symbol === symbol) wrong(`${symbol} can play ${to} while they argue about it`);
      if (analysis.say?.hint && !then[by]) wrong(`${by} would play ${symbol} ${to}: ${analysis.say.hint}`);
      if (!offer.pattern || then?.pattern !== offer.pattern || !facts.chartOn(symbol, facts.joinDay).there.some((id) => PATTERNS[id].name === offer.pattern && PATTERNS[id].style === to)) wrong(`${symbol} ${to} on ${offer.pattern || 'nothing'}, and its page says ${then?.pattern}`);
      const numbers = [offer.winWas, offer.loseWas, offer.win, offer.lose].join(' '), shown = [now?.win, now?.lose, then?.win, then?.lose].join(' ');
      if (numbers !== shown) wrong(`${symbol} ${to}: ${numbers}, and its page ${shown}`);
    }
    return offers.length;
  })],
  'what they would change is as many as the Huddle then offers, and it says who would, or why nobody would': [150, inWeek(({ facts, tabs: { seven: { hint, rows } } }, wrong) => {
    if (!hint) return 0;
    const style = gapStyle(facts), { ours, text } = hint, running = rows.filter((r) => !r.done).map((r) => r.symbol), left = running.length || isLast(facts) ? running : facts.lineup(facts.day + 1), others = left.filter((s) => facts.styleAt(s) !== style), shown = others.filter((s) => facts.patternOn(s, style, facts.joinDay));
    const who = ours.length === 1 ? { shadow: 'Shadow', coach: 'Coach' }[ours[0].by] : 'They', many = ['', 'one', 'two'][ours.length], none = !left.length ? 'Our plans are done for the week.' : !others.length ? `Every plan still on plays ${style} already.` : shown.length ? (style === 'bold' ? 'They would not go bolder on any of ours.' : 'They would not play any of ours safer.') : `None of ${others.length < left.length ? 'the others' : 'ours'} has a ${style} pattern today.`;
    if (!text.endsWith(`. ${!many ? none : style === 'bold' ? `${who} would go bolder on ${many}.` : `${who} would play ${many} safer.`}`)) wrong(`${text} ${ours.map((o) => o.symbol)}`);
    return 1;
  })],
  'nobody offers to play ours one way while the player asks the free agents for the other': [5, inWeek(({ facts, tabs }, wrong) => {
    const gap = gapStyle(facts), asked = askedStyle(facts), offers = offersOf(tabs);
    if (!gap || !asked || gap === asked) return 0;
    if (offers.length) wrong(offers.map((o) => `${o.symbol} ${o.to}`).join(', '));
    return 1;
  })],
  'the question the score asks has an answer, also once there is no signing left': [100, inWeek(({ facts, tabs: { huddle, seven } }, wrong) => {
    if (facts.canSign || !huddle.asks?.some((a) => a.gap)) return 0;
    if (!seven.hint?.text) wrong(huddle.title);
    return 1;
  })],
  'a plan that ends with the next price says which of its ends comes, and promises no other': [25, forStocks(['mine'], ({ symbol, page: { live, planPlace: place }, analysis: { say } }, { facts }, wrong) => {
    if (!say || !live || live.end || live.status === 'no_data' || facts.step >= facts.closeStep) return 0;
    const price = Math.round(facts.price(symbol) * 100) / 100;
    return sum(say.cards.filter((c) => !c.on).map(({ id, win, lose }) => {
      const { bank, out } = facts.planOf(symbol, { style: id, place, start: live.start }), comes = price >= bank ? 'bank' : price <= out ? 'out' : null, says = win === 'ends now' ? 'out' : lose === 'ends now' ? 'bank' : null;
      if (says !== comes) wrong(`${id} at ${price}, ${out} to ${bank}: ${win}, ${lose}`);
      return comes ? 1 : 0;
    }));
  })],
  'nobody changes a plan while they argue about it': [20, inWeek(({ facts, tabs, stocks }, wrong) => {
    if (facts.phase !== 'check') return 0;
    const { symbol } = facts.check(facts.day), { analysis, sheet } = stocks.find((s) => s.symbol === symbol);
    if (tabs.seven.dial || tabs.seven.hint || analysis.say || sheet.plan.canChange) wrong(`${symbol}: ${JSON.stringify([tabs.seven.dial, tabs.seven.hint, analysis.say, sheet.plan.canChange])}`);
    return 1;
  })],
  'a plan goes back to what it was when it came': [1000, forStocks(['mine'], ({ symbol, analysis: { plan, say } }, { facts }, wrong) => {
    const came = facts.cameAs(symbol), now = facts.styleAt(symbol);
    if (!say) return 0;
    if (say.undo !== (now === came ? null : came)) wrong(`it came ${came}, is ${now}, and goes back to ${say.undo}`);
    if ((plan.meta.text === 'Changed by you') !== (now !== came)) wrong(`${came}, ${now}: ${plan.meta.text}`);
    return now !== came;
  })],
  'an undo in the Huddle and on Free agents goes back one step': [95, inWeek(({ facts, tabs }, wrong) => {
    const done = tabs.free.ours.filter((o) => o.on);
    for (const { symbol, to, text } of done) if (text !== 'Undo' || to !== facts.styleBefore(symbol)) wrong(`${symbol}: ${text} ${to}, it was ${facts.styleBefore(symbol)}`);
    return done.length;
  })],

  // why a plan is the way it is
  'a plan rests on a pattern of its own kind that is on the chart of its morning, or says that there is none': [4000, forStocks(['mine', 'free'], ({ symbol, page, analysis: { why, replay } }, { facts }, wrong) => {
    const chart = facts.chartOn(symbol, page.planDay);
    if (!why) return 0;
    if (!chart) { if (why.pattern || replay || why.none.title !== 'Nobody has read its chart yet' || why.none.others || why.also) wrong(`a chart nobody can read: ${JSON.stringify([why.pattern, why.none, why.also])}`); return 0; }
    const own = onChart(chart, page.plan.style), names = onChart(chart).map((id) => PATTERNS[id].name), { pattern, none, also } = why, others = names.filter((name) => name !== pattern?.name), told = pattern ? also : none.others;
    if (pattern ? !own.includes(pattern.id) || none || replay?.state !== 'found' : own.length || !none || replay) wrong(`${page.plan.style}, ${onChart(chart)}: ${JSON.stringify([pattern, none, replay?.state])}`);
    if (!others.every((name) => told.includes(name)) || (!others.length && told)) wrong(`${others}: ${told}`);
    return !!pattern;
  })],
  'a plan gets out where its reason says: just under a line, or at its usual distance because that line is too far or too close': [5000, forStocks(['mine', 'free'], ({ symbol, page: { plan, planDay }, analysis: { why } }, { facts }, wrong) => {
    if (!why) return 0;
    const { start, out } = plan.prices, { style } = plan, day = (start * facts.stock(symbol).normalDayPct) / 100, usual = start - STYLES[style].out * day, chart = facts.chartOn(symbol, planDay), { line } = why.out, at = priceIn(line);
    const holds = !chart ? line === 'It gets its usual room.' && Math.abs(out - usual) < CENT : /^Just under /.test(line) ? at >= out - CENT && at - out <= 0.1 * day + 2 * CENT && start - out >= STYLES[style].from * day - CENT && start - out <= Math.max(STYLES[style].to, STYLES[style].out) * day + CENT
      : /is too far down/.test(line) ? at < out + CENT && Math.abs(out - usual) < CENT
        : /is (?:so|too) close/.test(line) ? at > out && at < start && Math.abs(out - usual) < CENT && !linesIn(chart, 'hold', 0, out).length
          : /^No line/.test(line) && !linesIn(chart, 'hold', 0, start).length;
    if (!holds) wrong(`${style} from ${start}, out at ${out}: ${line}`);
  })],
  'and banks where its reason says: before a line in its way, past one, or with nothing in its way': [5000, forStocks(['mine', 'free'], ({ symbol, page: { plan, planDay, live }, analysis: { why } }, { facts }, wrong) => {
    if (!why) return 0;
    const { start, bank } = plan.prices, { style } = plan, day = (start * facts.stock(symbol).normalDayPct) / 100, usual = start + STYLES[style].bank * day, chart = facts.chartOn(symbol, planDay), { line } = why.bank, at = priceIn(line), raised = !!live?.aims.raised;
    const holds = /^We raised it/.test(line) ? raised : !chart ? /^It goes for [^.]*\.$/.test(line) && Math.abs(bank - usual) < CENT
      : /^Nothing is in its way/.test(line) ? Math.abs(bank - usual) < CENT && !linesIn(chart, 'stop', start + 0.25 * day, usual).length
        : /is in its way, so it banks before that/.test(line) ? at >= bank - CENT && at < usual && Math.abs(bank - start - STYLES[style].near * day) < CENT
          : /First it has to get past /.test(line) && at > start && at < bank && Math.abs(bank - usual) < CENT;
    if (!holds || raised !== /^We raised it/.test(line)) wrong(`${style} from ${start}, banks at ${bank}: ${line}`);
  })],
  'how often a stock went as far lately is counted on its own last twenty days': [5000, forStocks(['mine', 'free'], ({ symbol, page: { plan, planDay }, analysis: { why } }, { facts }, wrong) => {
    const chart = facts.chartOn(symbol, planDay);
    if (!why) return 0;
    if (!chart) { if (why.out.seen || why.bank.seen) wrong(`${why.out.seen} ${why.bank.seen}`); return 0; }
    const { start, bank, out } = plan.prices, { days } = chart, last = days.slice(-20).map((d, k) => ({ ...d, was: days[days.length - 21 + k].close })), near = CENT / start;
    const between = (text, far) => { const said = Number((text.match(/on (\d+|none) of its last 20 days\.$/)?.[1] ?? 'x').replace('none', '0')), [least, most] = [near, -near].map((more) => last.filter((d) => far(d, more)).length); return said >= least && said <= most; };
    if (!between(why.out.seen, (d, more) => 1 - d.low / d.was >= 1 - out / start + more)) wrong(`out at ${out}: ${why.out.seen}`);
    if (bank === null ? why.bank.seen : !between(why.bank.seen, (d, more) => d.high / d.was - 1 >= bank / start - 1 + more)) wrong(`bank at ${bank}: ${why.bank.seen}`);
  })],
  'only a safe plan watches SPY and the fund of its sector, and it says which of them it left for': [1500, forStocks(['mine', 'free'], ({ symbol, page: { plan, planDay, live }, analysis: { why } }, { facts }, wrong) => {
    if (!why) return 0;
    if (!why.watch || plan.style !== 'safe') { if (why.watch || plan.style === 'safe') wrong(`${plan.style}: ${JSON.stringify(why.watch)}`); return 0; }
    const { line, funds } = why.watch, left = live?.end?.why === 'watch' ? live.end.by : null, known = planDay <= facts.closed;
    if (String(funds.map((f) => f.symbol)) !== String([MARKET, fundOf(symbol)])) wrong(`${funds.map((f) => f.symbol)}`);
    if (left ? !line.startsWith(`${left} turned down, so the plan left at `) : line !== `It leaves as soon as one of them falls ${TURN} of a normal day.`) wrong(`${left}: ${line}`);
    for (const { symbol: fund, leaves, turned } of funds) {
      const close = facts.startOn(fund, planDay), at = priceIn(leaves);
      if (known ? !(at < close && at > close * 0.97) : leaves) wrong(`${fund} closed at ${close}, ${leaves}`);
      if (turned !== (left === fund || facts.turned(symbol, planDay) === fund) || (known && leaves.startsWith('left') !== turned)) wrong(`${fund} ${turned}: ${leaves}, it left for ${left}`);
    }
  })],
  'what a plan rests on reads the same wherever it stands': [450, inWeek(({ facts, tabs: { seven, free, match }, stocks }, wrong) => {
    const nameOn = (symbol) => stocks.find((s) => s.symbol === symbol).analysis.why?.pattern?.name ?? null, planned = facts.phase === 'after' ? facts.day + 1 : facts.day, none = (symbol, words) => (facts.chartOn(symbol, planned) ? words : ''); // a chart nobody can read has no words
    for (const { symbol, plan, pattern } of seven.rows) if (pattern !== (nameOn(symbol) ?? none(symbol, `No ${plan.label.toLowerCase()} pattern`)) && !(facts.signed?.drop === symbol)) wrong(`${symbol} on ${planned}, the seven: ${pattern}, its page: ${nameOn(symbol)}`);
    if (free.card?.rests && free.card.rests.name !== (nameOn(free.card.symbol) ?? none(free.card.symbol, `No ${free.card.plan.label.toLowerCase()} pattern today`))) wrong(`${free.card.symbol} on its card: ${free.card.rests.name}, its page: ${nameOn(free.card.symbol)}`);
    if (!facts.started) for (const { mine } of match.rows) if (nameOn(mine.symbol) && underFuse(facts, mine).text !== nameOn(mine.symbol)) wrong(`${mine.symbol} in the match: ${underFuse(facts, mine).text}, its page: ${nameOn(mine.symbol)}`);
    for (const { symbol, page: { plan, planDay }, analysis: { say, why } } of stocks) {
      for (const card of say?.cards ?? []) if (card.on && plan.style === card.id && why && planDay === (say.day ?? planDay) && card.pattern !== (why.pattern?.name ?? none(symbol, 'No pattern today'))) wrong(`${symbol}, its card ${card.id}: ${card.pattern}, and ${why.pattern?.name}`);
    }
    return 1;
  })],
  'the eight patterns stand beside the chart once each, the ones on it first and the plan\'s own before them': [15000, forStocks(['mine', 'free', 'rival', 'taken'], ({ symbol, page: { plan, planDay }, patterns: { on, off, found }, analysis: { why } }, { facts }, wrong) => {
    const chart = facts.chartOn(symbol, planDay);
    if (!chart) { if (on || off || found !== 'not read yet') wrong(`${found}, and nobody can read its chart`); return 0; }
    const ids = [...on, ...off].map((row) => row.id);
    if (String(on.map((row) => row.id).sort()) !== String(onChart(chart).sort()) || String(ids.slice().sort()) !== String(PATTERN_IDS.slice().sort())) wrong(`${onChart(chart)}: ${on.map((r) => r.id)} and ${off.map((r) => r.id)}`);
    if (found !== (on.length ? `${on.length} today` : 'none today') || [...on, ...off].some((row) => row.there !== on.includes(row) || row.there !== /^(\d) of \1$/.test(row.steps))) wrong(`${found}: ${[...on, ...off].map((r) => r.steps)}`);
    const rests = [...on, ...off].filter((row) => row.rests).map((row) => row.name);
    if (why && (String(rests) !== String(why.pattern ? [why.pattern.name] : []) || (rests.length && on[0].name !== rests[0]))) wrong(`${plan?.style} on ${why.pattern?.name}: ${rests}`);
  })],
  'a chart knows no day that has not closed, and the replay of a plan ends on the plan\'s own prices': [4000, forStocks(['mine', 'free', 'rival', 'taken'], ({ symbol, page: { plan, planDay, live }, analysis: { replay } }, { facts }, wrong) => {
    const chart = facts.chartOn(symbol, planDay);
    if (!chart) { if (replay) wrong('a replay, and nobody can read its chart'); return 0; }
    const { days, spy, fund } = chart, closes = facts.startOn(symbol, Math.min(planDay, facts.closed)), ends = [days, spy.days, fund.days].map((list) => list[list.length - 1].date);
    if (Math.abs(days[days.length - 1].close - closes) > 0.006 || new Set(ends).size > 1) wrong(`${days[days.length - 1].close} on ${ends}, and it closed at ${closes}`);
    if (!replay) return 0;
    const { target, stop } = replay.levels;
    if (replay.candles.days.length !== 60 || replay.candles.days[59].date !== ends[0] || stop.text !== plan.out || (!live?.aims.raised && target.text !== plan.bank)) wrong(`${target.text} and ${stop.text}, the plan ${plan.bank} and ${plan.out}`);
  })],
  'the Record by pattern counts every plan that is over once, with the points it made': [300, inWeek(({ facts, tabs: { record: { plans, patterns } } }, wrong) => {
    if (!plans) { if (patterns.length) wrong(`${patterns.length} patterns and no plans`); return 0; }
    const all = patterns.flatMap((p) => p.plans), made = sum(patterns.map((p) => p.made)), count = sum(plans.map((p) => p.count));
    if (all.length !== count || new Set(all.map((p) => p.key)).size !== count || made !== sum(all.map(({ symbol, planDay }) => facts.stockDay(symbol, planDay, planDay === facts.day ? facts.step : facts.closeStep, facts.lineup(planDay).indexOf(symbol)).points))) wrong(`${count} plans and ${all.length}, ${made} points`);
    for (const { id, name, line, plans: rows, points } of patterns) {
      if (sum(line.split(', ').map((text) => Number(text.split(' ')[0]))) !== rows.length || points !== signed(sum(rows.map((r) => Number(r.points.replace('\u2212', '-')))))) wrong(`${name}: ${line}, ${points}, ${rows.map((r) => r.points)}`);
      for (const { symbol, planDay, pattern } of rows) if (id === 'none' ? pattern !== null : !facts.chartOn(symbol, planDay).patterns[id].there) wrong(`${symbol} on day ${planDay} as ${name}`);
    }
    return 1;
  })],

  // the days
  'after the last bell nobody talks about a tomorrow': [100, inWeek(({ facts, texts }, wrong) => {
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
  'after the close nothing is still on its way': [70, inWeek(({ facts, tabs, stocks }, wrong) => {
    if (!facts.started || facts.step < facts.closeStep) return 0;
    const far = new RegExp(`% (?:to|from a) (?:${[...BOMBS, ...BUSTS].map((b) => b.name).join('|')})`), { texts } = within([tabs.match, tabs.lineup, tabs.line, tabs.huddle.title, tabs.huddle.line, tabs.huddle.shadow, tabs.huddle.coach, stocks.map((s) => [s.about.line, s.bombs.toGo])]);
    texts.filter((t) => far.test(t) || /The plans are not|plans? (?:is|are) open/.test(t)).forEach(wrong);
    return 1;
  })],

  'in the evening the coach names a Star for the next day that plays as one, and says nothing else when it is asked': [15, inWeek(({ facts, tabs: { huddle, asked: [, win] } }, wrong) => {
    if (huddle.moment !== 'after') return 0;
    const { verdict, line } = huddle.coach, keeps = /^I keep it as my Star /.test(line), [, other] = line.match(/^(\w+) is my Star /) ?? [], stars = facts.lineup(facts.day + 1).slice(0, STARS);
    if ((keeps && !stars.includes(verdict.split(' ')[0])) || (other && (!stars.includes(other) || /I keep the Stars/.test(win.coach.line)))) wrong(`${stars}: ${verdict}, ${line} ${win.coach.line}`);
    return keeps || !!other;
  })],
  'the words over the story of a day say what it is about': [15000, forStocks(['mine', 'rival', 'taken', 'free'], ({ bombs: { about, story } }, _, wrong) => {
    const is = /^(?:A|Nobody has worked out a) normal day for /.test(story) ? 'Its normal day' : /^(?:Needs |It runs to |It has passed |It has fallen |\w+ has turned down, so the plan leaves |It reached \$[\d.,]+, its bank price)/.test(story) ? 'What has to happen' : 'What happened';
    if (about !== is) wrong(`${about}: ${story}`);
  })],

  // the two agents
  'an agent stands by the stock it names, and says "Sign it" about no other': [300, forStocks(['free'], ({ symbol, page, analysis, about }, { facts }, wrong) => {
    const named = facts.answer();
    for (const who of ['shadow', 'coach']) {
      const names = facts.canSign && named[who] === symbol, says = [analysis[who].verdict, about[who].verdict], kind = who === 'shadow' || facts.coachMood(symbol, facts.day, page.drop) > 0 || !!facts.cameTo(symbol); // one that closed beyond the price the coach asked for is as good as its kind
      if (says.some((v) => (names ? v !== (kind ? 'Sign it' : 'If we must') : ['Sign it', 'If we must'].includes(v)))) wrong(`${who} ${names ? 'names it' : 'does not'}: ${says}`);
    }
    return facts.canSign && [named.shadow, named.coach].includes(symbol);
  })],
  'signing somebody always says who leaves': [900, forStocks(['free'], ({ symbol, page }, { facts, tabs }, wrong) => {
    const buttons = [...page.actions.filter((a) => a.id === 'sign').map((a) => a.text), ...(tabs.free.card?.symbol === symbol && tabs.free.card.can === 'sign' ? [tabs.free.card.sign] : [])];
    for (const text of buttons) if (!facts.roster(facts.joinDay).includes(text.match(/, drop (\w+)$/)?.[1])) wrong(text);
    return buttons.length;
  })],
  'a free agent\'s card shows the place it then plays in, and what the coach then says of it': [35, inWeek(({ facts, tabs: { free: { card, room } } }, wrong) => {
    if (!facts.canSign || !card?.plan || card.waits) return 0;
    const { symbol, planLine, coach } = card, { joinDay: from, now: at } = facts, then = factsOf({ ...facts.state, signed: { symbol, drop: room.drop, from, at } }), place = then.lineup(from).indexOf(symbol);
    if (planLine !== `as a ${placeName(place)}`) wrong(`${symbol} for ${room.drop} ${planLine}, and it plays ${placeName(place)}`);
    if (!facts.cameTo(symbol) && facts.coachLine(symbol) !== null && coach.line !== then.coachLine(symbol, from)) wrong(`${symbol} for ${room.drop}: ${coach.line} ${then.coachLine(symbol, from)}`);
    return place < 4;
  })],
  'the card of a newcomer shows the same plan as its own page': [60, inWeek(({ facts, tabs: { free: { card } }, stocks }, wrong) => {
    if (!facts.signed || !card?.plan) return 0;
    const { symbol, page: { plan, planDay } } = stocks.find((s) => s.symbol === facts.signed.symbol), look = (p) => p && JSON.stringify([p.style, p.start, p.bank, p.out, p.win, p.lose, p.done, p.off]);
    if (card.symbol !== symbol || look(card.plan) !== look(plan)) wrong(`${symbol}, ${dayName(facts, planDay)}: ${look(card.plan)} ${look(plan)}`);
    return 1;
  })],
  'who is moving stands in the order of its own numbers': [7, inWeek(({ facts, tabs: { free } }, wrong) => {
    if (!facts.canSign || facts.answer().asks !== 'move' || facts.closed === 0) return 0;
    const moves = free.rows.filter((r) => r.read !== noPrice(facts)).map((r) => Number(r.read.split('%')[0].replace('\u2212', '-')));
    if (!moves.every((v, k) => k === 0 || v <= moves[k - 1])) wrong(free.rows.map((r) => r.read).join(', '));
    return 1;
  })],
  'the list of who beats ours agrees with what stands above it': [30, inWeek(({ facts, tabs: { free } }, wrong) => {
    if (!facts.canSign || !free.card || facts.answer().asks !== 'beat') return 0;
    const { drop } = free.room, both = ({ shadow, coach }) => shadow + coach, nobody = Math.max(...facts.free().map(both)) <= both(facts.rate(drop, facts.roster(facts.joinDay).filter((s) => s !== drop)));
    if (free.say !== (nobody ? `Nobody free beats ${drop} right now. These come closest.` : '') || (nobody && !free.rows[0].ours)) wrong(`${nobody}: ${free.say}`);
    return nobody;
  })],
  'a plan never waits for the stock that makes room for it': [300, forStocks(['free'], ({ symbol, page }, { facts, tabs }, wrong) => {
    const row = tabs.free.rows.find((r) => r.symbol === symbol);
    if (page.wait?.why === page.drop || row?.read === `Waits for ${tabs.free.room.drop} to leave`) wrong(`${JSON.stringify(page.wait)}, and ${page.drop} leaves`);
    return facts.waits(symbol)?.price === null;
  })],
  'who just joined is said to play where it stands': [20, inWeek(({ facts, tabs: { huddle } }, wrong) => {
    if (huddle.moment !== 'study') return 0;
    const { symbol, from } = facts.signed, place = placeName(facts.lineup(Math.max(facts.day, from)).indexOf(symbol));
    if (huddle.coach.line !== `It plays ${place} until then.`) wrong(`${symbol}, ${place}: ${huddle.coach.line}`);
    return 1;
  })],
  'the coach goes by what a stock of somebody else did today': [1500, forStocks(['rival', 'taken'], ({ symbol, side, analysis, sheet, about }, { facts }, wrong) => {
    const move = facts.started ? percent(facts.dayMove(symbol)) : '0.0%', words = [analysis.coach.words, sheet.coach.line, about.coach.line].join(' ');
    if ((/Still falling/.test(words) && move[0] === '+') || (/up today/.test(words) && move[0] !== '+') || (/(?:down today)/.test(words) && move[0] !== '\u2212') || (/is bouncing/.test(words) && move[0] === '\u2212')) wrong(`${move}: ${words}`);
    if (side === 'taken' && /us\.|them/.test(words)) wrong(`we do not meet them: ${words}`);
    return /today|falling/.test(words);
  })],
  'the stock an agent worries about is not praised': [60, inWeek(({ facts, tabs: { asked: [worry] } }, wrong) => {
    if (worry.moment === 'tie' || !worry.asks) return 0;
    const { shadow, coach } = facts.makesRoom(), known = !!shadow && facts.studied(shadow, facts.day), kind = !!coach && facts.coachMood(coach) > 0;
    if (worry.shadow.verdict !== (shadow ?? 'Still thinking') || worry.coach.verdict !== (coach ?? 'Still thinking')) wrong(`${worry.shadow.verdict}, ${worry.coach.verdict}`);
    if (known && worry.shadow.line === facts.studyLine(shadow)) wrong(`${shadow}: ${worry.shadow.line}`);
    if (kind && worry.coach.line === facts.coachLine(coach)) wrong(`${coach}: ${worry.coach.line}`);
    return known || kind;
  })],
  'nobody says "still falling" of a stock that is up over the last days': [1500, forStocks(['mine', 'rival', 'taken', 'free'], ({ symbol, analysis, sheet, about }, { facts, tabs }, wrong) => {
    if (facts.stock(symbol).setup !== 'falling' || ran(facts, symbol) <= 0) return 0;
    within([analysis, sheet, about, tabs.lineup.cards.filter((c) => c.symbol === symbol), tabs.free.rows.filter((r) => r.symbol === symbol)]).texts.filter((t) => /still falling/i.test(t)).forEach(wrong);
    return 1;
  })],
  'a coach that wants a stock as a Star says what it likes about it, or why it plays it all the same': [200, forStocks(['mine'], ({ symbol, page, analysis, sheet }, { facts, tabs }, wrong) => {
    const why = (day) => (facts.coachMood(symbol, day) > 0 ? facts.coachLine(symbol, day) ?? '' : !facts.studied(symbol, day) ? 'Nobody else is studied, so it stands in.' : facts.studied(symbol, facts.day) ? 'We have studied it, and a Star needs that.' : 'Shadow reads it tonight, and a Star needs that.');
    const on = page.leaves || page.joins ? facts.day : page.planDay, says = [[analysis.coach.verdict, analysis.coach.words, on], [sheet.coach.verdict, sheet.coach.line, on], [tabs.lineup.says.coach.verdict, tabs.lineup.says.coach.line, facts.day]].filter(([verdict]) => [`${symbol} is my Star`, 'Star for me'].includes(verdict));
    for (const [verdict, line, day] of says) if (line !== 'You moved my Star. I follow your lineup.' && !(line ?? '').startsWith(why(day))) wrong(`${verdict}: ${line}`);
    return says.length > 0 && facts.coachMood(symbol, on) <= 0;
  })],
  'nobody has studied what Shadow only reads tonight': [70, forStocks(['mine', 'free'], ({ symbol, page, analysis, sheet, about }, { facts, tabs }, wrong) => {
    if (facts.study[symbol] == null || facts.studied(symbol, facts.day)) return 0;
    const stars = Object.values(tabs.lineup.says).filter(({ verdict }) => verdict === `${symbol} is my Star`);
    within([page, analysis, sheet, about, stars, tabs.free.card?.symbol === symbol && tabs.free.card]).texts.filter((t) => /I studied it|We have studied it/.test(t)).forEach(wrong);
    return 1;
  })],
  'a stock\'s page and its sheet give it the same place': [2500, forStocks(['mine'], ({ page, analysis, sheet }, _, wrong) => {
    if (page.joins) return 0; // it has no sheet before it plays
    for (const who of ['shadow', 'coach']) if (/ for me$/.test(analysis[who].verdict) && analysis[who].verdict !== sheet[who].verdict) wrong(`${who}: ${analysis[who].verdict}, ${sheet[who].verdict}`);
    return 1;
  })],
  'the chart\'s card and the coach\'s verdict agree': [7000, forStocks(['free', 'mine'], ({ symbol, side, page, analysis, levels: { checkLine } }, { facts }, wrong) => {
    const free = side === 'free', likes = facts.coachMood(symbol, free || page.leaves ? facts.day : page.planDay, page.drop) > 0 || (free && !!facts.cameTo(symbol));
    if (/Coach (?:likes it|can work with that|gives it time)\.$/.test(checkLine) !== likes || (likes && ['Pass', 'Not now'].includes(analysis.coach.verdict))) wrong(`${checkLine} ${analysis.coach.verdict}`);
    return 1;
  })],
  'nobody counts on a Star whose plan is over, or on a day that no Star can have': [200, inWeek(({ facts, tabs: { huddle, asked: [, win] } }, wrong) => {
    if (!huddle.asks) return 0;
    const { day, step, started, lead, lineup } = facts, now = lineup(day).filter((s) => starRuns(facts, s)), stars = now.length || isLast(facts) ? now : lineup(day + 1).slice(0, STARS), [, named] = win.shadow.line.match(/^(\w+) (?:carries us|has to carry us)/) ?? [];
    if (named && !stars.includes(named)) wrong(`${stars}: ${win.shadow.line}`);
    const more = (symbol) => { // what a bold plan can still add to what the stock has
      const on = now.length && started ? facts.stockDay(symbol, day, step, lineup(day).indexOf(symbol)) : null, d = now.length ? day : day + 1, place = lineup(d).indexOf(symbol);
      const { works } = facts.planOf(symbol, { style: 'bold', place, start: on?.start ?? facts.startOn(symbol, d), raiseTo: on?.aims.bank === null ? null : undefined, ...(on?.now && { hi: on.hi, lo: on.lo, now: on.now.price }) });
      return works === null ? Infinity : works - (on?.points ?? 0);
    };
    if (lead < 0 && /One big Star day covers that/.test(win.coach.line) !== stars.some((s) => more(s) >= -lead)) wrong(`${lead}, ${stars.map(more)}: ${win.coach.line}`);
    return lead < 0 || !now.length;
  })],
  'it is "quiet so far" only while no plan of ours has ended': [65, inWeek(({ facts, tabs: { line } }, wrong) => {
    if (facts.phase !== 'open' || !line.some((l) => /^Quiet so far/.test(l.text))) return 0;
    const ended = facts.lineup(facts.day).filter((s, place) => facts.stockDay(s, facts.day, facts.step, place).end);
    if (ended.length) wrong(ended.join(', '));
    return 1;
  })],
  'one night is offered only for a stock that nobody reads yet': [85, forStocks(['mine'], ({ symbol, denied }, { facts }, wrong) => {
    const open = canStudy(facts, symbol);
    if (!!denied.act !== open || /Give me one night/.test(denied.shadow.line) !== (facts.study[symbol] == null)) wrong(`${facts.study[symbol]}: ${denied.act?.text}, ${denied.shadow.line}`);
    return !open && facts.study[symbol] != null;
  })],
  'a bold plan is said to win back no more than it can': [8, inWeek(({ facts, tabs: { free } }, wrong) => {
    if (!free.card || !/win .*that back/.test(free.say)) return 0;
    const most = free.card.plan?.works ?? 0, short = most < -facts.lead;
    if (/some of that back/.test(free.say) !== short) wrong(`${facts.lead}, ${most}: ${free.say}`);
    return short;
  })],

  // what was decided, and the record of it
  'a note about a call fits what the call was worth': [250, forStocks(['mine'], ({ notes }, { facts }, wrong) => {
    const calls = notes.filter((n) => /^\w+:\d$/.test(n.key) && n.call && !facts.state.notes[n.key]);
    for (const { key, text, worth } of calls) {
      const call = facts.state.calls[key.split(':')[1]], left = call.how === 'keep' && call.reached;
      if ((worth === 0) !== /made no difference/.test(text)) wrong(`${worth}: ${text}`);
      if (left !== /left it banked/.test(text)) wrong(`${JSON.stringify(call)}: ${text}`);
    }
    return calls.length;
  })],
  'the record says there was nothing to decide only while the player has no points of their own': [30, inWeek(({ facts, tabs: { record: { parts } } }, wrong) => {
    const you = parts.find((p) => p.who === 'you'), decided = Object.values(facts.state.calls).some((c) => c?.by === 'you' || c?.by === 'order');
    if (/No ties to break yet|You were away/.test(you.text) && you.made !== 0) wrong(`${you.points}: ${you.text}`);
    return you.made !== 0 && !decided; // points from a Star they named, before any call of theirs
  })],
  'the plans page says who settles a check the way the log does': [50, inWeek(({ facts, tabs: { seven } }, wrong) => {
    const { calls } = facts.state, checks = seven.needs.filter((n) => n.id !== 'signing').map((n) => ({ ...n, d: Number(n.id.replace('check', '')) }));
    for (const { d, when, who, done } of checks) {
      const ahead = calls[d] ? calls[d].by === 'order' : !done && !(facts.phase === 'check' && d === facts.day) && facts.orders.check !== 'ask';
      if (who !== (ahead ? 'Called ahead' : 'You, if they split')) wrong(`${when} ${who}: ${JSON.stringify(calls[d] ?? facts.orders.check)}`);
    }
    return facts.orders.check !== 'ask' && checks.some(({ d }) => calls[d] && calls[d].by !== 'order');
  })],
  'the log tells of a price the player waited for, at the close that came beyond it': [40, inWeek(({ facts }, wrong) => {
    const log = teamLog(facts, 99), asked = Object.keys(facts.state.watching).filter((s) => facts.state.watching[s]);
    const told = asked.map((symbol) => ({ symbol, came: facts.cameTo(symbol), line: log.find((x) => x.text.startsWith(`${symbol} closed `)) }));
    for (const { symbol, came, line } of told) if ((came?.at ?? null) !== (line?.at ?? null)) wrong(`${symbol}: ${line?.text}`);
    return told.some(({ came }) => came);
  })],
  'the team\'s log has everything at the moment it happened': [2000, inWeek(({ facts }, wrong) => {
    const log = teamLog(facts, 99), { calls, setAt } = facts.state, when = (key) => log.find((x) => x.key.startsWith(key))?.at;
    for (const { key, at, text } of log) if (at > facts.now && !/ are your Stars$/.test(text)) wrong(`${key} has not happened yet`);
    for (const [d, { at, by }] of Object.entries(calls)) if (by === 'away' ? at !== facts.checkOf(d) + CHECK.answerWithinMs : !log.some((x) => x.key.startsWith(`${d}:`) && x.at === at)) wrong(`the call of day ${d}, ${by}`);
    for (const [d, at] of Object.entries(setAt)) if (facts.state.lineups[d] && !log.some((x) => x.at === at && /lineup$/.test(x.text))) wrong(`the lineup of day ${d}`);
    if (facts.signed && when(`${facts.signed.from}:${facts.signed.symbol} joined`) < facts.signed.at) wrong('it joined before it was signed');
    return log.length;
  })],

  // numbers, in every text
  'no text has a hole in it': [450, ({ texts }, wrong) => {
    texts.filter((t) => /undefined|NaN|\bnull\b|Infinity|\[object|\$0\.00|-\d+ minute| {2}|\b([A-Z]{2,5}) and \1\b/.test(t)).forEach(wrong);
    return 1;
  }],
  'a bomb pays the same wherever it stands': [250, inWeek(({ facts, tabs: { match }, stocks }, wrong) => sum(match.rows.flatMap((r) => [r.mine, r.theirs].filter(Boolean)).map(({ symbol, stands }) => {
    if (!['bomb', 'bust'].includes(stands.is)) return 0;
    const level = stocks.find((s) => s.symbol === symbol).bombs.levels.find((l) => l.name === stands.name);
    if (facts.started && (level.points !== stands.points || !level.hit)) wrong(`${symbol} ${stands.name}: ${stands.points}, ${level.points}`);
    return 1;
  })))],
  'a move that reads 0.0% goes nowhere, and any other goes its own way': [950, inWeek(({ tabs, stocks }, wrong) => {
    const all = [], note = (text, way) => { if (/^[+\u2212]?\d+\.\d%/.test(text)) all.push([text, way]); };
    within([tabs, stocks.map((s) => [s.about, s.analysis, s.page.change && { ...s.page.change, text: `${{ 1: '+', [-1]: '\u2212' }[s.page.change.way] ?? ''}${s.page.change.text}` }])]).objects.forEach((o) => { if (typeof o.text === 'string' && typeof o.way === 'number') note(o.text, o.way); });
    stocks.forEach((s) => s.page.status.facts.forEach((f) => { if (!/normal day/.test(f.text)) note(f.text, { up: 1, down: -1 }[f.ink] ?? 0); }));
    for (const [text, way] of all) if (way !== ({ '+': 1, '\u2212': -1 }[text[0]] ?? 0)) wrong(`${text}, ${way}`);
    return all.filter(([text]) => text.startsWith('0.0%')).length;
  })],
  'one point is one point, an arrow is drawn and never written, and nothing says that it was saved': [450, ({ texts }, wrong) => {
    texts.filter((t) => /(?:^|[^\d,.])1 points|[\u2190-\u21ff]|\bsaved\b/.test(t)).forEach(wrong);
    return 1;
  }],
  'a row of the match reads out everything it shows': [5000, inWeek(({ facts, tabs: { match } }, wrong) => sum(match.rows.flatMap((r) => [r.mine, r.theirs].filter(Boolean)).map((face) => {
    const label = faceLabel(facts, face, 'your Star'), waits = face.state === 'waiting', shows = [face.symbol, 'your Star', ...(waits ? [] : [signed(face.points), percent(face.pct)])];
    if (shows.some((text) => !label.includes(text)) || (face.state === 'banked' && !label.endsWith('Banked')) || (facts.started && waits ? !label.endsWith(facts.step < facts.closeStep ? 'No price yet' : 'Did not trade') : /No price|Did not trade/.test(label))) wrong(`${shows}: ${label}`);
    return 1;
  })))],
  'a button that says "See the plan" opens a page with a plan': [10000, forStocks(['mine', 'rival', 'taken', 'free'], ({ symbol, page, about, sheet }, { tabs: { huddle: { scene } } }, wrong) => {
    const has = page.plan !== null, sees = [about.see, sheet?.see].filter(Boolean).map((text) => text === 'See the plan');
    if (sees.some((plan) => (plan ? !has : has && !page.joins)) || ('see' in about.scene) === sees[0]) wrong(`${has ? 'a plan' : 'no plan'}: ${about.see}, ${sheet?.see}, ${about.scene.see}`); // what only joins tomorrow does not play on the day they look at
    if (scene.symbol === symbol && ('see' in scene) === has) wrong(`${has ? 'a plan' : 'no plan'}: ${scene.see}, in the Huddle`);
    return !has;
  })],

  // the draft
  'an agent whose turn it is not promises no later pick: whose that will be comes out only then': [20, inDraft((facts, { wants }, wrong) => {
    const waits = wants ? ['shadow', 'coach'].filter((who) => wants[who].state === 'waits') : [];
    for (const who of waits) if (wants[who].text !== 'Fine with me') wrong(`pick ${facts.state.picks.length}, ${facts.state.draft.talk.by}: ${wants[who].text}`);
    return waits.length;
  })],
  'the coach\'s dot on the board stands only beside a stock of its kind': [25, inDraft((facts, { rows }, wrong) => {
    const near = rows.filter(({ symbol }) => facts.wantedBy(symbol).coach && facts.coachMood(symbol) <= 0);
    for (const { symbol, likes, label } of near) if (likes.coach || /Coach likes it|both like it/.test(label)) wrong(`${symbol}: ${label}`);
    return near.length;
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
 * @param {(facts: Object) => Object} [change] what the screens are told instead of the sample's facts
 * @returns {Object<string, { lies: string[], met: number }>} by the truth's name: what was not true, and how often its case came up
 */
export function holdUp(weeks, change = (facts) => facts) {
  const found = Object.fromEntries(Object.keys(TRUTHS).map((name) => [name, { lies: new Set(), met: 0 }]));
  vi.useFakeTimers();
  for (const seed of weeks) {
    const random = dice(seed), game = createSampleGame(), leave = game.subscribe(() => {});
    playAtRandom({
      game, random, wait: (ms) => vi.advanceTimersByTime(ms),
      look: (facts, when) => {
        const stop = stopAt(change(facts)), at = `week ${seed}, ${when}, day ${facts.day} step ${facts.step}`;
        for (const [name, [, check]] of Object.entries(TRUTHS)) found[name].met += Number(check(stop, (what) => found[name].lies.add(`${at}: ${what}`)));
      },
    });
    leave();
  }
  vi.useRealTimers();
  return Object.fromEntries(Object.entries(found).map(([name, { lies, met }]) => [name, { lies: [...lies].slice(0, 8), met }]));
}
