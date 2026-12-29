// src/components/CommandCenter/hub/monitorNotesModel.js
//
// Monitoring in tabs — THE AGENT'S NOTES: one page a week, put together by code from what the server sent for that week: what mattered most in it,
// how many checks ran, what the player did and when the next check is. Every word is hub/monitorCopy.js's. No model writes here.
//   - A note is one or two sentences: what mattered most, by the week's own code, and the most telling fact beside it.
//   - How many checks ran is said only when all of them are known. A day without a mark says nothing: a strained plan's quiet check leaves none.
//   - Of a past week without a check, "No check was due" is said only when none was, and "No check ran" when one should have. A week that comes with no
//     code has neither: whether a check ran in it is not known.
//   - What the player did: null could not be read and is left out, an empty list is nothing. A week whose answers were not all read says so.
//   - A code this build has no words for (a newer server's) is left out, and what is left is never said to be all: not "nothing", not "none was due".
//   - "My next check" stands on the current week alone, and so does how far the stock's report is.
// Pure: no React, clock, storage or read; `today` is handed in.

import { calendarDaysBetween, formatHubMarketDate, formatHubWeekday, marketDateAfter } from './activityDates';
import { MONITOR_COPY as M } from './monitorCopy';
import { openPartsLineOf, say, shortDay } from './monitorModel';
import { stockOf } from './planBoardModel';

/** How many weeks from the one that begins on `week` a day is: 0 in that week, below 0 before it. */
const weeksFrom = (week, day) => Math.floor(calendarDaysBetween(week, day) / 7);

/** The weeks as slides, the oldest first; the tab opens on the newest. On a wide row a name is its Monday alone. null when they could not be read. */
export function notesSlidesOf({ notes }, { isPhone }) {
  if (!notes?.weeks.length) return null;
  const slides = notes.weeks.map(({ week }) => ({ id: week, name: M.notes.week(shortDay(week)), shown: isPhone ? M.notes.week(shortDay(week)) : shortDay(week) }));
  return { slides, home: slides.at(-1).id };
}

// ── the note ────────────────────────────────────────────────────────────────

/** A day's mark by its code. A check is one whatever it found, and one that ended the plan is the plan's end, as in the calendar. A code this build has no word for has none. */
const markOf = (code) => ({ followed: 'followed', closed: 'closed', ended: 'ended', check_wrong_if: 'ended' }[code] ?? (code?.startsWith('check_') ? 'check' : null));

/** The most market days from a check, or from the follow, to the next check (api/_utils/planWakes/intervals.js; a test holds the two equal). */
export const CHECK_EVERY = 5;
/**
 * Was a check due in a week that had none? One is due on the day of a report, on the next market day after one that left the plan strained or could
 * not read everything, and else by the fifth. A follow on a weekend stands on no day of its week. A day without a mark is a market day without a check.
 */
function wasDue({ notes, calendar }, at) {
  if (calendar?.days.some((d) => d.code === 'report' && weeksFrom(notes.weeks[at].week, d.day) === 0)) return true;
  const days = notes.weeks.slice(0, at + 1)
    .flatMap(({ code, days: five }) => (code === 'picked' && !five.includes('followed') ? [{ mark: 'followed' }] : five.map((day) => ({ mark: markOf(day), isSoon: code === 'strained' || day === 'check_data_gap' }))))
    .filter(({ mark }) => mark !== 'closed');
  const last = days.findLastIndex(({ mark }) => mark !== null);
  return days.length - 1 - last >= (days[last]?.isSoon ? 1 : CHECK_EVERY);
}

/** What mattered most in the week, by its code; null for a week of which nothing is known. */
function mainLineOf(code, { panel, at, stock, isNow }) {
  if (code === 'no_check') return isNow ? M.notes.noCheckYet : wasDue(panel, at) ? M.notes.noCheckRan : M.notes.noCheckDue;
  return { ended: M.notes.ended, strained: M.notes.against, touched: M.notes.news, picked: M.notes.picked(stock), gap: M.notes.gap, quiet: M.built.untouched }[code] ?? null;
}

/**
 * The one or two sentences of a week's note, in the order they are read. A report in the calendar week after this one is "next week", however many
 * days that is; any later one is so many weeks away to the nearest one, and only from seven days on.
 */
function noteLinesOf({ panel, at, stock, isNow, today }) {
  const { code, numbers, week } = panel.notes.weeks[at];
  const reports = (panel.calendar?.days ?? []).filter((d) => d.kind === 'company' && d.code === 'report').map((d) => d.day);
  const next = isNow ? reports.find((day) => day >= today) ?? null : null;
  const away = calendarDaysBetween(today, next);
  const main = mainLineOf(code, { panel, at, stock, isNow });
  const count = numbers.every && numbers.checks > 0 ? M.notes.checked(numbers.checks) : null;
  const beside = [
    reports.some((day) => weeksFrom(week, day) === 0) ? M.notes.reportsNow(stock) : null,
    numbers.gaps > 0 && code !== 'gap' ? M.notes.gap : null,
    code === 'picked' ? openPartsLineOf(panel.parts) : null,
    count,
    next && weeksFrom(week, next) === 1 ? M.notes.reportsNext(stock) : away >= 7 ? M.notes.reportsIn(stock, Math.round(away / 7)) : null,
  ].find(Boolean) ?? null;
  // The follow comes first and the end last, as they came; a count stands before what the checks found.
  const isLast = code === 'ended' || (beside === count && code !== 'picked');
  return (isLast ? [beside, main] : [main, beside]).filter(Boolean);
}

// ── the days, and what the player did ───────────────────────────────────────

/** The week's five market days, each with its short name; `label` is read aloud, the calendar's word for the mark, and a day with nothing on it has none. */
const daysOf = ({ week, days }) => days.map((code, i) => {
  const [mark, date] = [markOf(code), formatHubMarketDate(marketDateAfter(week, i))];
  return { name: date.slice(0, 3), mark, label: mark && `${date}: ${M.calendar.words[mark]}` };
});

/** The answers to this many of the newest updates are read (api/_utils/planUpdates/model.js ANSWERS_READ; a test holds the two equal). */
export const ANSWERS_READ = 12;
/**
 * The place of the newest week whose answers may not all have been read, or -1. An update is answered before the next one comes, so an answer that was
 * left out is from the week of the last update that was read, or from an earlier one.
 */
function notAllReadUntil({ weeks, older }) {
  if (!older) return -1;
  const upTo = weeks.map((_, i) => weeks.slice(i).reduce((sum, { numbers }) => sum + numbers.checks, 0));
  return upTo.findLastIndex((checks) => checks >= ANSWERS_READ);
}

const didLineOf = ({ code, day }) => ({
  followed: M.notes.followed(formatHubWeekday(day)), keep: M.act.kept, check_again: M.notes.again, useful: M.notes.useful, not_useful: M.notes.notUseful, stop: M.notes.stopped,
})[code] ?? null;

/** What the player did in the week, each thing once, or that it was nothing; null when it could not be read, or has no words here. */
function didOf({ did }, isAllRead) {
  if (did === null) return null;
  const lines = [...new Set(did.map(didLineOf).filter(Boolean))];
  if (!isAllRead) return [...lines, M.notes.older];
  if (did.length === 0) return [M.notes.nothing];
  return lines.length > 0 ? lines : null;
}

// ── the page ────────────────────────────────────────────────────────────────

/**
 * One week's page, or null for one that was not sent.
 * @param {string} a.week    its Monday, `YYYY-MM-DD`
 * @param {object} a.agent   what the research agent is called (hub/monitorCopy.js agentOf)
 * @param {string} a.today   the market date in New York
 * @returns {{ title: string, lines: string[], sign: string, days: Array<{ name: string, mark: string|null, label: string|null }>, did: string[]|null, next: string|null, foot: object }|null}
 */
export function noteOf({ row, panel, agent, today, week }) {
  const { notes } = panel;
  const at = notes?.weeks.findIndex((one) => one.week === week) ?? -1;
  if (at < 0) return null;
  const one = notes.weeks[at];
  const isNow = !panel.ended && weeksFrom(week, today) === 0;
  return {
    title: M.notes.week(shortDay(week)),
    lines: noteLinesOf({ panel, at, stock: stockOf(row), isNow, today }),
    sign: isNow ? M.notes.writing(agent) : agent.first,
    days: daysOf(one),
    did: didOf(one, at > notAllReadUntil(notes)),
    next: one.next ? M.notes.nextCheck(formatHubMarketDate(one.next)) : null,
    foot: say('', M.notes.saved),
  };
}
