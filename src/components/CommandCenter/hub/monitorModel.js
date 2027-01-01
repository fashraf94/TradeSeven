// src/components/CommandCenter/hub/monitorModel.js
//
// Monitoring in tabs — WHAT EACH SCREEN SAYS, FROM THE FACTS THAT WERE SENT. The row's one line, the head, the words around the agent, and the
// sentences of the Plan tab's slides. Every word is hub/monitorCopy.js's, the plan's own page's, or the server's as it came.
//   - A null is a part that could not be read, and is said as that ("Not known this time") or not at all, never as "none". Two nulls mean
//     something else, and the server says so: within `parts` a null is a part the plan does not have, and an ended plan has no price and no scan.
//   - `update` is the newest update a check stored, which is not always the last check's (`update.current`). An older one is never said to be the
//     last check's answer.
//   - No archetype is named here: its word, its line and its labels are drawn as they came. The one exception is the row's pattern line, which
//     names the archetype its read was made by, from the id the server sent with it.
//   - A code this build has no words for (a newer server's) is said not at all or as not known, never as one of those it has.
// A paragraph is `{ lead, text }`: `lead` stands in front of it in bold, or is null. Pure: no React, clock, storage or read; `today` is handed in.

import { calendarDaysBetween, formatHubMarketDate, formatHubWeekday, weekdaysBetween } from './activityDates';
import { archetypeLines } from './archetypeLines';
import { ideaOf } from './followedIdea';
import { HUB_COPY, PLANS_HUB_COPY as PLANS } from './hubCopy';
import { MONITOR_COPY as M } from './monitorCopy';
import { picturesOf } from './monitorPictures';
import { stockOf } from './planBoardModel';

export const say = (text, lead = null) => ({ lead, text });
/** Only what there is to say. */
export const said = (...lines) => lines.filter((line) => line !== null && line.text !== null);
/** "Dec 22" for a market date, as a mark on a picture says it. */
export const shortDay = (day) => formatHubMarketDate(day).slice(4);
/** Tenths of a percent as the server writes a move (api/_utils/planUpdates/since.js tenthsText): "+1.8", "-0.4", "0.0". */
export const tenthsText = (tenths) => `${tenths > 0 ? '+' : ''}${(tenths / 10).toFixed(1)}`;

// ── where the plan stands ───────────────────────────────────────────────────

/** Has a check run yet? A check that cannot be read did run. A plan that ended without one never will. */
export const isBefore = (panel) => panel.check !== null && panel.check.day === null && ['not_checked', 'ended'].includes(panel.check.code);
/** The plan's own days on its calendar: the day it was followed, each check's night, its end. */
const planDays = (panel) => (panel.calendar === null ? null : panel.calendar.days.filter((d) => d.kind === 'plan'));
/** The day the player followed the plan, or null: the calendar was not read, or it begins after that day (it holds the last months only). */
export const followedDayOf = (panel) => planDays(panel)?.find((d) => d.code === 'followed')?.day ?? null;
/** Is the oldest check on the calendar the first there was? Only when no older update was left out, and the calendar reaches back to the follow. */
export const hasFirstCheck = (panel) => panel.earlier?.more === false && followedDayOf(panel) !== null;
/** The stock's next report that is not behind today, or the first one around it. */
const reportAhead = (panel, kind, today) => panel.calendar?.days.find((d) => d.kind === kind && d.code === 'report' && d.day >= today) ?? null;
/** One day of the calendar by its name, for a word that leads to it. */
export const dayKeyOf = (d) => `${d.day} ${d.code} ${d.symbol ?? ''}`;
/** Of a panel, or of a row of the tab: both hold the last check. */
export const isStrained = (plan) => plan.check?.code === 'strained';

// ── the row ─────────────────────────────────────────────────────────────────

/** The state the row's dot shows, by the last check's code. */
const DOT = { quiet: 'holds', read_through: 'holds', strained: 'strained', gap: 'unsure', not_checked: 'waits' };

/** What a check that has not run yet says in the row. Its day wins over "due": a check that is due today still says its day. */
function firstCheckLineOf(next) {
  if (next?.words) return M.rows.firstCheck(next.words);
  return next?.due ? M.rows.firstCheckDue : M.rows.notChecked;
}

/**
 * The row's last cell, from its own check, or from its open panel's: `{ line, dot }`, the line null when there is nothing to say.
 * @param {object} row          a followed plan's row
 * @param {object|null} panel   its panel, once that was read
 */
export function rowStateOf(row, panel = null) {
  // How it ended is ready text in the row, and stands as it was sent, with its panel open too. The day alone is in the panel, for a row read before.
  if (panel ? panel.ended : row.ended) {
    const isBroken = panel ? panel.ended.reason === 'wrong_if' : row.health?.state === 'broken';
    return { line: row.ended ?? (panel.ended.words ? M.rows.ended(panel.ended.words) : null), dot: isBroken ? 'broken' : 'over' };
  }
  const check = panel ? panel.check : row.check;
  // A check that cannot be read draws nothing, never a guess (api/_utils/planUpdates/panel.js checkStateOf).
  if (!check?.code) return { line: null, dot: 'unsure' };
  const dot = DOT[check.code] ?? 'unsure';
  if (check.code === 'not_checked') return { line: firstCheckLineOf(check.next), dot };
  if (check.code === 'strained') return { line: M.rows.strained, dot };
  const line = { quiet: M.rows.quiet, read_through: M.rows.readThrough, gap: M.rows.gap }[check.code];
  return { line: line && check.words ? line(check.words) : null, dot };
}

// ── the row's pattern line ──────────────────────────────────────────────────
//
// What the archetype's pattern is doing on the stock of a followed plan (the plan thread's page of Dec 31, 2026, part 1). The server sends one piece
// with a followed row, only while the switch is on: the id of the archetype the read was made by (the player's of today), the read's answer, the
// night it is for in words, and why there is no answer (api/_utils/planUpdates/panel.js rowPatternOf). Every word drawn is from that piece.
//
// THE SWITCH IS NOT READ HERE. The hub reaches only the modules its guard lists, and the switch's module is not one of them. The screen's gate
// stands where the hub takes the tab's answer (src/hooks/useHubPlans.js patternGated): with the switch off a row reaches the hub with no piece,
// so nothing below has anything to draw.

const NO_READ = 'no_read';
const NO_PATTERN = 'no_pattern';
const hasText = (value) => typeof value === 'string' && value !== '';
/**
 * A row's piece, only one that says which archetype its read was made by, by an id the hub has a name for. A player whose agent has no archetype
 * has none: nothing is drawn for them. Nor for an id the hub's table does not hold, which would be named by the id itself ("Someone new").
 */
const pieceOf = (row) => {
  const piece = row?.pattern ?? null;
  return piece !== null && typeof piece === 'object' && hasText(piece.archetype) && archetypeLines(piece.archetype).approach !== null ? piece : null;
};
/** Does the piece say the archetype has a pattern? One with an answer, or with no read for this stock. */
const hasPattern = (piece) => piece.why === NO_READ || ((piece.why ?? null) === null && hasText(piece.answer));
/**
 * Has the row's plan ended? By its open panel once that was read, as the row's last cell decides it (rowStateOf): a row that was read before its
 * plan ended still holds the piece it was sent, until the tab is read again. An ended plan has no pattern line.
 */
const hasEnded = (row, panel) => Boolean(panel ? panel.ended : row?.ended);

/**
 * The row's one line of the pattern (lines A1, A2, A3 and A6, by the answer; A5 for a stock with no read), or null: nothing is drawn.
 * Null for a row that holds no piece (the switch is off, the plan ended, the read was late); for a plan that has ended, by the row's own word or
 * its open panel's; for a player whose agent has no archetype; for an archetype with no pattern, which the pilot's Overview says once under its
 * heading; and for an answer this build has no line for.
 * @param {object} row          a followed plan's row
 * @param {object|null} panel   its panel, once that was read
 */
export function patternLineOf(row, panel = null) {
  if (hasEnded(row, panel)) return null;
  const piece = pieceOf(row);
  if (piece === null || !hasPattern(piece)) return null;
  const { name } = archetypeLines(piece.archetype);
  if (piece.why === NO_READ) return M.pattern.noRead(name);
  const line = Object.hasOwn(M.pattern.answers, piece.answer) ? M.pattern.answers[piece.answer] : null;
  return line !== null && hasText(piece.nightWords) ? line(name, piece.nightWords) : null;
}

/**
 * The line under the pilot Overview's heading, after its own lead: `{ kind, text }`, or null for none.
 *   'looks'  line A7: the archetype has a pattern and at least one plan is followed (a row draws its pattern line);
 *   'none'   line A4, in A7's place: the archetype has no pattern. The rows then draw no pattern line.
 * Null while no row holds a piece (the switch is off, no plan is followed, no read came in time), and for a player whose agent has no archetype.
 * A plan that has ended is not one that is followed: its row counts for neither line.
 * @param {object[]} rows  the followed plans' rows
 * @param {{ id: string, panel: object|null }|null} monitor  the one open plan and its panel, as the rows are handed them
 */
export function patternLeadOf(rows, monitor = null) {
  const panelOf = (row) => (typeof monitor?.id === 'string' && monitor.id === row?.planId ? monitor.panel ?? null : null);
  const followed = rows.filter((row) => !hasEnded(row, panelOf(row)));
  if (followed.some((row) => patternLineOf(row) !== null)) return { kind: 'looks', text: M.pattern.lead };
  if (followed.some((row) => pieceOf(row)?.why === NO_PATTERN)) return { kind: 'none', text: PLANS.chart.none.archetype_has_no_family };
  return null;
}

/** "Following 3 of 5", over the plans followed; without the most there can be, how many there are. */
export const followingLineOf = ({ following, max }) => (max === null ? PLANS.pilot.following(following) : M.rows.count(following, max));

/** The row's "Next check": the day, that it is due, or nothing for a plan that ended and while checks are off. */
export function nextCheckOf(check) {
  const next = check?.next ?? null;
  if (next?.day) return formatHubMarketDate(next.day);
  return next?.due ? M.act.due : null;
}

// ── the head ────────────────────────────────────────────────────────────────

/** "One part of the idea still has no source.", or that neither has one; nothing when no part is open, or the parts were not read. */
export function openPartsLineOf(parts) {
  if (!(parts?.open > 0)) return null;
  return parts.open > 1 ? M.head.noSource : M.head.oneOpen;
}

/** How a plan ended: by its own test, or by the player; for any other reason, its day. */
export function endLineOf({ ended }, stock) {
  if (ended.reason === 'wrong_if') return M.head.wrongIf;
  if (ended.reason === 'player_stopped') return M.act.stopped(stock);
  return ended.words ? M.rows.ended(ended.words) : null;
}

/** The head's one line: by the server's code for the panel, and, for a plan that is still strained, by that. */
function nowLineOf(panel, stock) {
  const { head, check, ended } = panel;
  const day = check?.day ? formatHubMarketDate(check.day) : null;
  if (ended) return endLineOf(panel, stock);
  if (head === 'not_checked') return check?.next?.day ? M.head.notChecked(formatHubMarketDate(check.next.day)) : firstCheckLineOf(check?.next);
  const code = head?.replace(/_open$/, '') ?? null;
  // A strained plan stays the player's call: a check after it that found nothing new says so, and news that touches the idea does not calm it.
  if (isStrained(panel) && (code === 'quiet' || code === 'silent')) return day && M.head.stillStrained(day);
  if (isStrained(panel) && code === 'read_through') return M.head.strained;
  // The last check found nothing new and stored nothing: that it ran is all there is to say.
  if (code === 'silent') return day && M.head.checked(day);
  if (code === 'quiet') return [M.head.quiet, openPartsLineOf(panel.parts)].filter(Boolean).join(' ');
  return { read_through: M.head.readThrough, strained: M.head.strained, data_gap: M.head.gap }[code] ?? null;
}

/**
 * The panel's head: `{ now, days, next, dot }`. `now` is the one line. `days` is the two days under it on a wide screen, and `next` the one a
 * phone shows; a day that the line itself says already is not said again.
 */
export function headOf(panel, row, stock) {
  const { dot } = rowStateOf(row, panel);
  const now = nowLineOf(panel, stock);
  const { check, ended } = panel;
  if (ended) {
    const over = ended.words ? M.rows.ended(ended.words) : null;
    return { now, days: over === now ? null : over, next: null, dot };
  }
  // Before the first check the line itself names the only day there is.
  if (isBefore(panel)) return { now, days: null, next: null, dot };
  const checked = check?.day ? formatHubMarketDate(check.day) : null;
  const next = check?.next?.day ? formatHubMarketDate(check.next.day) : null;
  const isSaid = checked === null || now === M.head.stillStrained(checked) || now === M.head.checked(checked);
  const both = isSaid ? next && M.head.next(next) : next ? M.head.days(checked, next) : M.head.checked(checked);
  return { now, days: both, next: next && M.head.next(next), dot };
}

// ── the idea's two parts ────────────────────────────────────────────────────

/** A part by its name in the approved words, and what its source says of it. */
const partOf = (id, part, stock) => (part === null || part === undefined ? null : {
  id, open: part.open, name: id === 'premise' ? PLANS.page.whatIsTrue : M.answers.reaches(stock), state: M.answers.states[part.state] ?? null,
});
/** The parts the plan has, first what has to be true, then how it reaches the stock. null when they could not be read; [] for a plan with none. */
export const partsOf = (panel, stock) => (panel.parts === null ? null : [partOf('premise', panel.parts.premise, stock), partOf('link', panel.parts.link, stock)].filter(Boolean));

/**
 * What a part says when it is asked: its name and its state. An open first part says the player's own words instead, in quotes (`quote`,
 * followedIdea.js); the plan's stored line for it is about the source, not about the part, and is never used. Neither is the panel's copy of what
 * the company sells for the second part: that line is the company's own.
 */
export function partLineOf(part, quote = null) {
  if (part.id === 'premise' && part.open && quote) return say(M.idea.noSourceYet(quote));
  // A state that has no words here (a newer server's) is one that is not known.
  return say(part.state ? `${part.state}.` : M.answers.notKnown, `${part.name}.`);
}

/** A plan whose parts were read and are none: it came from a company or a ticker alone. Parts that could not be read are not none. */
const hasNoPart = (parts) => parts !== null && parts.length === 0;

/**
 * The idea's slide: the heading with what stands above it, the evidence level, its pictures, the parts with what each says, what the company says when
 * it is asked (what it sells, or null), and `alone`: what is said for a plan with neither, its own test, or null.
 * `first` is what is said before a press: an open part, because what has no source is the first thing to read; else what the company sells, which
 * is the player's next question under the heading; else the first part. null with none of them.
 */
export function ideaSlideOf({ row, panel }) {
  const stock = stockOf(row);
  const { heading, above, quote, sells } = ideaOf(row);
  const read = partsOf(panel, stock);
  const parts = (read ?? []).map((part) => ({ ...part, badge: part.open ? M.idea.open : M.idea.hasSource, line: partLineOf(part, quote) }));
  return {
    heading: heading ?? M.slides.idea, above, level: panel.level, levelWord: M.idea.levels[panel.level] ?? null,
    pictures: picturesOf({ row, panel, parts: read, stock }), parts, first: parts.find((part) => part.open)?.id ?? (sells ? 'company' : parts[0]?.id ?? null), sells: sells && say(sells),
    alone: hasNoPart(read) && !sells && panel.test ? say(panel.test.line, M.wrong.test) : null,
    door: M.idea.openPlan(stock),
  };
}

// ── the last check, in three answers ────────────────────────────────────────

/** A day of the last week by its weekday, as the approved line has it; an older one by its date, because its weekday alone would be read as the latest one. */
const weekdayOrDate = (day, today) => (calendarDaysBetween(day, today) < 7 ? formatHubWeekday(day) : formatHubMarketDate(day));

/** Why a check ran before its day: the stock's own unusual move, the newest one that was sent. */
function whyNowOf(panel, stock, today) {
  const { update } = panel;
  const moves = (update?.early && update.why ? update.why : []).filter((move) => move.symbol === panel.symbol && move.moveText && move.day);
  const move = moves.reduce((newest, one) => (newest === null || one.day > newest.day ? one : newest), null);
  if (move === null) return null;
  const line = move.moveText.startsWith('-') ? M.answers.whyFell : M.answers.whyRose;
  return line(stock, move.moveText.replace(/^[+-]/, ''), weekdayOrDate(move.day, today));
}

/** What the last check answered: its own stored result, or, when it stored no update, what the plan's check says. */
const CHECK_RESULT = { quiet: 'quiet', read_through: 'read_through', gap: 'data_gap' };
function resultOf(panel) {
  if (panel.update?.current) return panel.update.result;
  if (panel.ended?.reason === 'wrong_if') return 'wrong_if';
  // A strained plan's own check says "strained" whatever its last check found, so it is no result.
  return CHECK_RESULT[panel.check?.code] ?? null;
}

/** "Is anything going wrong?" */
function wrongAnswerOf(panel, stock, before, today) {
  const { update, ended } = panel;
  const { state = null, words = null } = panel.health ?? {};
  // A plan whose first check could not read everything is still "Not checked yet" by its health; under a check's own answer that would read as untrue.
  const health = { state, words: !before && state === 'not_checked' ? null : words, was: update?.current && update.was ? M.answers.was(update.was.words) : null };
  const shared = { id: 'wrong', ask: M.answers.wrong, health };
  if (before) {
    // With no day known the answer's own word is the health's, and it is not said twice.
    const own = beforeWordOf(panel);
    return { ...shared, health: { ...health, words: health.words === own ? null : health.words }, say: own, mood: 'waits', lines: ended ? [] : [say(M.answers.willRead)] };
  }
  const result = resultOf(panel);
  const line = update?.current && update.line ? say(update.line.text) : null;
  const priceTest = update?.priceTest?.line ? say(update.priceTest.line) : null;
  const why = update?.current ? say(whyNowOf(panel, stock, today)) : null;
  if (result === 'wrong_if') return { ...shared, say: M.answers.ended, mood: 'broken', lines: said(line, priceTest) };
  // Its stored line says that a check will come again, which is not so once the plan has ended.
  if (result === 'data_gap') return { ...shared, say: M.answers.notKnown, mood: 'unknown', lines: said(ended ? null : line, priceTest) };
  if (result === 'strained' || isStrained(panel)) return { ...shared, say: M.answers.closer, mood: 'strained', lines: said(why, line, say(M.answers.oneArticle), priceTest) };
  if (result === 'quiet') return { ...shared, say: M.answers.no, mood: 'holds', lines: said(say(M.answers.nothingTouches), why, line, priceTest) };
  if (result === 'read_through') return { ...shared, say: M.answers.no, mood: 'holds', lines: said(why, line, priceTest) };
  return { ...shared, say: M.answers.notKnown, mood: 'unknown', lines: [] };
}

/** What stands in the first two answers' places before the first check: its day, or that nothing was checked yet. */
const beforeWordOf = (panel) => (!panel.ended && panel.check.next?.day ? formatHubMarketDate(panel.check.next.day) : M.rows.notChecked);

/**
 * "Is the idea more true or less true?" The parts do not change after the research, so a check's answer is always "No change".
 * A plan with no part has its open question in their place, before the first check and after it: the picture of one open part, and the question.
 */
function truerAnswerOf({ row, panel }, stock, before) {
  const parts = partsOf(panel, stock);
  const isAsked = hasNoPart(parts);
  const two = parts?.length === 2;
  const sourced = parts?.filter((part) => !part.open).length ?? 0;
  const shared = { id: 'truer', ask: M.answers.truer, parts: isAsked ? [{ id: 'question', open: true }] : parts ?? [], count: two ? M.answers.parts(sourced, parts.length) : null };
  const question = isAsked ? said(say(row.idea || null, `${M.dig.question}:`)) : null;
  if (before) return { ...shared, say: beforeWordOf(panel), mood: 'waits', lines: question ?? (panel.ended ? [] : [say(M.answers.willShow)]) };
  if (parts === null) return { ...shared, say: M.answers.notKnown, mood: 'unknown', lines: [] };
  if (isAsked) return { ...shared, say: M.answers.noChange, mood: 'holds', lines: question };
  const lines = two
    ? [say({ 0: M.head.noSource, 1: M.answers.onePartOpen, 2: M.answers.everyPart }[sourced])]
    : parts.map((part) => partLineOf(part));
  return { ...shared, say: M.answers.noChange, mood: 'holds', lines: said(...lines) };
}

/** "Is there something worth a new plan?" The archetype's own word, its line and every label, as they were sent. An ended plan is sent none: no answer. */
function worthAnswerOf(panel, archetype, before) {
  const { scan } = panel;
  if (panel.ended) return null;
  const shared = { id: 'worth', ask: M.answers.worth, labels: scan?.labels ?? [], replay: panel.pattern?.replay === true };
  if (scan?.state === 'no_pattern') {
    const line = { no_archetype: PLANS.chart.none.no_archetype, no_family: PLANS.chart.none.archetype_has_no_family }[scan.why] ?? null;
    return { ...shared, say: null, mood: 'unknown', isFound: false, lines: said(say(line)) };
  }
  const isRead = scan?.state === 'read' && Boolean(scan.answerWord);
  return {
    ...shared, say: isRead ? scan.answerWord : M.answers.notKnown, mood: isRead ? 'reads' : 'unknown', isFound: scan?.answer === 'found',
    lines: said(before ? say(M.answers.willLook(archetype)) : null, isRead ? say(scan.line) : null),
  };
}

/**
 * The check's slide: its heading and its answers, each with its question, its word, what it says and what its small picture draws. There are
 * three, and two for an ended plan, whose heading is then the slide's own name.
 * @param {string} p.archetype   the archetype as a sentence names it: its name, or main's "Your archetype"
 * @param {string} p.today       the market date in New York
 */
export function checkSlideOf({ row, panel, archetype, today }) {
  const [stock, before] = [stockOf(row), isBefore(panel)];
  const answers = [wrongAnswerOf(panel, stock, before, today), truerAnswerOf({ row, panel }, stock, before), worthAnswerOf(panel, archetype, before)].filter(Boolean);
  const isWhole = answers.length === 3;
  const name = before ? M.slides.firstCheck : M.slides.lastCheck;
  return {
    before, title: !isWhole ? name : before ? M.answers.threeQuestions : M.answers.title, answers,
    // The mark is the shown update's, so it is asked for only under the last check's own. One that has no word here is neither said nor asked for again.
    mark: panel.actions.mark && panel.update?.current && [null, 'useful', 'not_useful'].includes(panel.update.mark ?? null) ? { given: panel.update.mark ?? null } : null,
  };
}

// ── what the player can do ──────────────────────────────────────────────────

/** The buttons, in their order: `{ id, word, primary }`. A plan that ended has two of its own. */
export function buttonsOf({ actions }) {
  if (actions.newIdea) return [{ id: 'why', word: M.act.seeWhy, primary: false }, { id: 'newIdea', word: M.act.newIdea, primary: false }];
  const words = { keep: PLANS.page.keep, again: M.act.again, stop: PLANS.page.stop };
  return ['keep', 'again', 'stop'].filter((id) => actions[id]).map((id) => ({ id, word: words[id], primary: id === actions.first }));
}

/** Whether an answer was kept: its line then stands in the buttons' place. A check that was not asked for takes no button away. */
export const isKept = (done) => done !== null && (done.op !== 'again' || done.request === 'sent');

/** What an answer did, in a line, or null. The mark says its own where it was asked. */
export function doneLineOf(done, { panel, stock, agent }) {
  const next = panel.check?.next?.day ? formatHubMarketDate(panel.check.next.day) : null;
  if (done?.op === 'keep') return next ? `${M.act.kept} ${M.act.next(next)}` : M.act.kept;
  if (done?.op === 'stop') return M.act.stopped(stock);
  if (done?.op !== 'again') return null;
  if (done.request === 'too_soon') return done.allowedFrom ? M.act.askFrom(done.allowedFrom) : null;
  return { sent: M.act.asked(agent), open: M.act.already, off: M.act.checksOff }[done.request] ?? null;
}

/** What stands beside the buttons and the head does not say: a check that is due and has no day, and a strained plan's nightly look. */
export function besideOf(panel, agent) {
  const { check, ended } = panel;
  if (ended || !check?.on) return [];
  return [check.next?.due && !check.next.day ? M.act.due : null, isStrained(panel) ? M.act.whileStrained(agent) : null].filter(Boolean);
}

// ── the words around the agent ──────────────────────────────────────────────

/**
 * What the archetype's word says beside the agent. The scan's whole line is up to 250 letters and stands in the third answer, where the word
 * leads; here stands a shorter line the server sent with it: the step it waits for, or the name of the pattern it found. Without either, the whole line.
 */
const scanLineOf = ({ scan, pattern }) => (pattern?.now?.step?.line ?? (scan.answer === 'found' ? pattern?.now?.title : null) ?? scan.line);

/**
 * The words around the agent, each only when its fact was sent: `{ id, word, short, line, labels, tone, to }`. `short` is the same word with the
 * symbol, for where a company's name has no room, and null for a word without a name. `labels` go with the archetype's word, as they were sent.
 * `to` is the slide it leads to, with the answer or the day to stand on.
 */
export function mindOf({ row, panel, today }) {
  const stock = stockOf(row);
  const { quote } = ideaOf(row);
  const open = (partsOf(panel, stock) ?? []).find((part) => part.open) ?? null;
  const [own, around] = [reportAhead(panel, 'company', today), reportAhead(panel, 'around', today)];
  const read = panel.update?.current ? panel.update.read ?? null : null;
  const { scan } = panel;
  return [
    open && { id: 'open', word: M.idea.open, line: partLineOf(open, quote), tone: 'open', to: { tab: 'dig' } },
    own && { id: 'report', word: M.mind.report(stock), short: M.mind.report(row.symbol), line: say(M.mind.expected(formatHubMarketDate(own.day))), tone: 'company', to: { tab: 'calendar', day: own.day, key: dayKeyOf(own) } },
    panel.test && { id: 'test', word: M.mind.test, line: say(panel.test.line), tone: 'check', to: { tab: 'plan', slide: 'wrong' } },
    around && { id: 'around', word: stockOf(around), short: around.symbol, line: say((around.expected === true ? M.mind.reportExpected : M.mind.reports)(formatHubMarketDate(around.day))), tone: 'around', to: { tab: 'calendar', day: around.day, key: dayKeyOf(around) } },
    // "All read" is not true of a list that was cut, and a count of none is no word to lead anywhere.
    read?.headlines > 0 && !read.headlinesCut && { id: 'headlines', word: M.mind.headlines(read.headlines), line: say(M.mind.allRead), tone: 'check', to: { tab: 'plan', slide: 'check', answer: 'wrong' } },
    scan?.state === 'read' && scan.answerWord && { id: 'scan', word: scan.answerWord, line: say(scanLineOf(panel)), labels: scan.labels, tone: 'pattern', to: { tab: 'plan', slide: 'check', answer: 'worth' } },
  ].filter(Boolean).map((word) => ({ short: null, labels: [], ...word }));
}

// ── what proves it wrong ────────────────────────────────────────────────────

/**
 * Why a company's next report has no day, by what was found and by who read the calendar: 'open' when none is published yet, 'unread' while only the
 * next weeks were read, 'unlisted' for a company no calendar has; null for what has no words here. "Yet" is said only of a calendar the nightly read
 * made, which reaches as far as the months do. The research looks only as far as its own few weeks, so it would claim more than was read.
 */
export function noDayOf({ why }, by) {
  if (why === 'none') return { nightly: 'open', research: 'unread', both: 'unread' }[by] ?? null;
  return { not_read: 'unread', not_covered: 'unlisted' }[why] ?? null;
}

/** What is said of the stock's own next report when it has no day; null when the calendar was not read. */
function noReportLineOf(panel, stock) {
  const own = panel.calendar?.noDate.find((one) => one.symbol === panel.symbol) ?? null;
  const why = own && noDayOf(own, panel.calendar.reports?.by);
  return { open: M.wrong.noReport(stock), unread: M.wrong.notReadAhead, unlisted: M.wrong.notCovered(stock) }[why] ?? null;
}

/**
 * The slide of the plan's own test: the days from the follow to the test's day, or to the next report when the test has none.
 * `end` is `{ kind, day, label, under }`; `count` the days still to go, with what they lead to; `closed` the days without a market among them.
 * "Answer by" is never said of a day that has passed: its date stands there alone, and the sentence says that the answer was due.
 */
export function wrongSlideOf({ row, panel, today }) {
  const stock = stockOf(row);
  const { test, ended, calendar } = panel;
  const start = followedDayOf(panel);
  const answerBy = test?.answerBy ?? null;
  // By today as well: a panel that stays open over midnight still calls the day one ahead.
  const isPassed = answerBy !== null && (answerBy.passed || answerBy.day < today);
  const report = answerBy === null && !ended ? reportAhead(panel, 'company', today) : null;
  const end = ended?.day ? { kind: 'ended', day: ended.day, label: ended.words && M.rows.ended(ended.words), under: null }
    : answerBy ? { kind: 'answer', day: answerBy.day, label: isPassed ? null : M.wrong.answerBy(formatHubMarketDate(answerBy.day)), under: isPassed ? formatHubMarketDate(answerBy.day) : null }
      : report ? { kind: 'report', day: report.day, label: M.wrong.reports(stock), under: report.expected ? M.wrong.expected(shortDay(report.day)) : formatHubMarketDate(report.day) }
        : null;
  const left = end && end.kind !== 'ended' ? calendarDaysBetween(today, end.day) : null;
  const noDay = [M.wrong.noSetDay, panel.check?.on ? M.wrong.looks : null].filter(Boolean).join(' ');
  return {
    title: M.wrong.title, start, today, end,
    count: left > 0 ? { days: M.wrong.days(left), unit: end.kind === 'answer' ? M.wrong.untilAnswer : M.wrong.untilReport } : null,
    closed: calendar?.days.filter((d) => d.kind === 'closed').map((d) => d.day) ?? [],
    lines: said(
      test ? say([test.line, !ended && answerBy === null ? noDay : null, isPassed ? M.wrong.wasDue(formatHubMarketDate(answerBy.day)) : null].filter(Boolean).join(' '), M.wrong.test) : null,
      !ended && answerBy === null && report === null ? say(noReportLineOf(panel, stock)) : null,
    ),
  };
}

/** The market days between two of the slide's marks, both left out: weekdays, less the closed days that were sent. */
export const marketDaysOn = ({ start, end, closed }) => (start && end ? weekdaysBetween(start, end.day).filter((day) => !closed.includes(day)) : []);

// ── the price since the follow ──────────────────────────────────────────────

const WHY_NO_PRICE = { no_price: (stock) => M.price.none(stock), starts_later: () => M.price.later, split_since: (stock) => M.price.splitSince(stock) };

/** One day's two moves, as the approved line says them. The last day's are the server's own text. */
function priceLineOf({ price, stock }, at) {
  const day = price.series[at];
  const isLast = at === price.series.length - 1;
  const [own, fund] = [isLast ? price.stock.text : day.stock === null ? null : tenthsText(day.stock), price.fund && (isLast ? price.fund.text : day.fund === null ? null : tenthsText(day.fund))];
  return [own && M.price.stockSince(stock, `${own}%`), fund && M.price.fundSince(price.fund.symbol, `${fund}%`), M.price.through(formatHubMarketDate(day.day))].filter(Boolean).join(HUB_COPY.sep);
}

/** The slide of the price: two lines in tenths of a percent since the first close, or the one line that says why there are none. */
export function priceSlideOf({ row, panel }) {
  const { price } = panel;
  const stock = stockOf(row);
  if (price?.state !== 'shown') return { title: M.price.title, isShown: false, line: (WHY_NO_PRICE[price?.why] ?? (() => M.answers.notKnown))(stock) };
  const checks = (planDays(panel) ?? []).filter((d) => d.code.startsWith('check_')).map((d) => d.day);
  const hasFirst = hasFirstCheck(panel);
  return {
    title: M.price.title, isShown: true, stock, symbol: row.symbol, fund: price.fund?.symbol ?? null, fundName: M.price.fundName, series: price.series, checks,
    /** What the reading box says of the day in place `at`. */
    lineAt: (at) => said(
      say(priceLineOf({ price, stock }, at)),
      checks.includes(price.series[at].day) ? say(hasFirst && price.series[at].day === checks[0] ? M.built.first : M.built.checked) : null,
      say(M.price.never),
    ),
  };
}

// ── what has built up ───────────────────────────────────────────────────────

/** What a check's own result says, in the head's approved words. */
export const resultLineOf = (code) => ({ check_quiet: M.built.untouched, check_read_through: M.head.readThrough, check_strained: M.head.strained, check_data_gap: M.head.gap, check_wrong_if: M.head.wrongIf }[code] ?? null);

/** One mark's sentence: the follow, a check with what it found, or the plan's end. */
function markLinesOf(panel, stock, mark, { isFirst, isNewest }) {
  if (mark.code === 'followed') return [say(M.built.followed)];
  if (mark.code === 'ended') return said(say(panel.ended && endLineOf(panel, stock)));
  const early = isNewest && panel.update?.current && panel.update.early;
  const kept = panel.earlier?.items.find((one) => one.night === mark.day)?.line?.text ?? null;
  return said(
    say(early ? M.built.early : isFirst ? M.built.first : M.built.checked),
    // Only the newest check's result is the plan's state now, which is what the head's lines are about; a quiet one says the same on any day.
    say(isNewest || mark.code === 'check_quiet' ? resultLineOf(mark.code) : null),
    // The newest check's stored line stands in the first answer; an older one's has no other place.
    isNewest ? null : say(kept),
  );
}

/**
 * The slide of what built up: the evidence level, and a mark for the follow, each check and the end, the oldest first; `label` is read aloud, the
 * calendar's words for the day. A plan older than the calendar, with no check on it, has no mark: its slide has its heading and nothing under it
 * (`line` null).
 */
export function builtSlideOf({ row, panel }) {
  const days = planDays(panel);
  const shared = { title: M.built.title, level: panel.level };
  if (days === null || panel.level === null) return { ...shared, isShown: false, line: M.answers.notKnown, marks: [] };
  // A check that ended the plan says so itself, on the same day.
  const endedBy = days.find((d) => d.code === 'check_wrong_if')?.day ?? null;
  const own = days.filter((d) => d.code === 'followed' || (d.code === 'ended' && d.day !== endedBy) || d.code.startsWith('check_'));
  if (own.length === 0) return { ...shared, isShown: false, line: null, marks: [] };
  const checks = own.filter((d) => d.code.startsWith('check_'));
  return {
    ...shared, isShown: true,
    marks: own.map((d) => ({
      day: d.day, words: shortDay(d.day), kind: d.code.startsWith('check_') ? 'check' : d.code,
      label: `${formatHubMarketDate(d.day)}: ${M.calendar.words[{ followed: 'followed', ended: 'ended', check_wrong_if: 'ended' }[d.code] ?? 'check']}`,
      lines: markLinesOf(panel, stockOf(row), d, { isFirst: d === checks[0] && hasFirstCheck(panel), isNewest: d === checks.at(-1) }).map((line, i) => (i === 0 ? { ...line, lead: `${formatHubMarketDate(d.day)}:` } : line)),
    })),
  };
}

// ── the tabs and their slides ───────────────────────────────────────────────

/** The Plan tab's slides. An ended plan has no price, so it has no slide for one. */
export const planSlidesOf = (panel) => [
  { id: 'idea', name: M.slides.idea },
  { id: 'check', name: isBefore(panel) ? M.slides.firstCheck : M.slides.lastCheck },
  { id: 'wrong', name: M.slides.wrong },
  ...(panel.price === null ? [] : [{ id: 'price', name: M.slides.price }]),
  { id: 'built', name: M.slides.built },
];

/**
 * The four tabs: `{ id, name, slides, home }`, `home` the slide a tab opens on. What the other three hold comes from their own models (`more`, by the
 * tab); one whose part of the answer could not be read has one slide, by the tab's own name, which says so.
 */
export function tabsOf(panel, more) {
  const tab = (id, held) => { const { slides, home = slides[0].id } = held ?? { slides: [{ id, name: M.tabs[id] }] }; return { id, name: M.tabs[id], slides, home }; };
  return [tab('plan', { slides: planSlidesOf(panel) }), ...['calendar', 'dig', 'notes'].map((id) => tab(id, more[id]))];
}
