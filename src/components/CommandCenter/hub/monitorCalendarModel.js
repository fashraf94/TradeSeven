// src/components/CommandCenter/hub/monitorCalendarModel.js
//
// Monitoring in tabs — WHAT THE CALENDAR SAYS, FROM THE DAYS THAT WERE SENT. One month a slide, a mark for each thing on a day, and what the chosen
// day says beside it. Every word is hub/monitorCopy.js's; which days are closed, which report is expected and after which one a check is set are
// the server's, and none is worked out here.
//   - A day the calendar does not reach is not a quiet one, and a report nobody has read is not one with no date: the line at the foot says which.
//   - A past check says its own headline. A quiet one on a plan that may have been strained that day says only that nothing touched the idea.
//   - "Its answer today" is said on that day alone; on any other the test's day says when.
//   - A day of a kind this build has no words for (a newer server's) is left out, and its month is not said to be quiet.
// A paragraph is `{ lead, text }`, as in hub/monitorModel.js. Pure: no React, clock, storage or read; `today` is handed in.

import { calendarDaysBetween, formatHubMarketDate, formatHubMonth } from './activityDates';
import { HUB_COPY } from './hubCopy';
import { MONITOR_COPY as M } from './monitorCopy';
import { dayKeyOf, endLineOf, followedDayOf, hasFirstCheck, isBefore, isStrained, noDayOf, resultLineOf, say, said, shortDay } from './monitorModel';
import { stockOf } from './planBoardModel';

/** The four kinds a player can switch, in the order of their buttons. A day without a market is always there. */
export const KINDS = /* @__PURE__ */ Object.freeze(['company', 'around', 'economy', 'plan']);
/** On one day: the least of them first, so the one that matters most stands last in its box and first beside it. */
const ORDER = /* @__PURE__ */ Object.freeze(['closed', 'economy', 'around', 'plan', 'company']);

// ── the months ──────────────────────────────────────────────────────────────

export const monthOf = (day) => day.slice(0, 7);
const dayIn = (month, n) => `${month}-${String(n).padStart(2, '0')}`;
function monthAfter(month) {
  const [year, at] = month.split('-').map(Number);
  return at === 12 ? `${year + 1}-01` : `${year}-${String(at + 1).padStart(2, '0')}`;
}
const daysIn = (month) => calendarDaysBetween(dayIn(month, 1), dayIn(monthAfter(month), 1));
/** Sunday is 0: 3 January 2027 was one. */
const weekdayOf = (day) => ((calendarDaysBetween('2027-01-03', day) % 7) + 7) % 7;

/** Every month from the first day that was sent to the last. */
function monthsOf({ from, to }) {
  const months = [];
  for (let month = monthOf(from); month <= monthOf(to); month = monthAfter(month)) months.push(month);
  return months;
}

/** So few days of a month are left that the next one is the month to open on. */
const NEARLY_OVER = 7;
/** The month the calendar opens on: today's, or the next one in its last days. */
function homeOf(months, today) {
  const own = monthOf(today);
  const isNearlyOver = calendarDaysBetween(today, dayIn(own, daysIn(own))) < NEARLY_OVER;
  return [isNearlyOver ? monthAfter(own) : own, own].find((month) => months.includes(month)) ?? months.at(-1);
}

// ── what stands on a day ────────────────────────────────────────────────────

/** What the newest check read, in one line, or null when its update does not say. */
function readLineOf({ headlines, headlinesCut, priceNights, reportCalendar }) {
  const news = headlinesCut ? M.calendar.moreHeadlines(headlines) : headlines === 0 ? M.calendar.noHeadlines : M.mind.headlines(headlines);
  return [news, priceNights > 0 ? M.calendar.nights(priceNights) : null, reportCalendar ? M.calendar.reportCalendar : null].filter(Boolean).join(HUB_COPY.sep);
}

/**
 * A past check's headline. The head's lines are about the plan as it stands, so for an older check, or one that cannot be told, a line that
 * calms ("Nothing is going wrong.") is not said once a check before it had something against the idea.
 */
function headlineOf(panel, check, { isNewest, wasStrained }) {
  const day = formatHubMarketDate(check.day);
  // A plan that ended says no more how its last check left it.
  const isNow = isNewest && panel.ended === null && panel.check?.day === check.day;
  if (isNow && isStrained(panel)) return { check_quiet: M.head.stillStrained(day), check_read_through: M.head.strained }[check.code] ?? resultLineOf(check.code);
  if (check.code === 'check_quiet') return !isNow && wasStrained ? M.built.untouched : M.head.quiet;
  if (check.code === 'check_read_through' && !isNow && wasStrained) return M.rows.readThrough(shortDay(check.day));
  return resultLineOf(check.code);
}

/** A day of the plan's own test: that its answer is there on the day itself, before it when it will be, and after it when it was due. */
function testLineOf(day, today) {
  if (day === today) return M.calendar.testToday;
  return day > today ? M.wrong.answerBy(formatHubMarketDate(day)) : M.wrong.wasDue(formatHubMarketDate(day));
}

/** One of the plan's own days: its word, its title and what it says. */
function planDayOf(d, { panel, stock, agent, today, checks }) {
  if (d.code === 'followed') return { word: M.calendar.words.followed, title: M.calendar.followed, lines: said(say(panel.price?.from === d.day ? M.calendar.lineStarts : null)) };
  if (d.code === 'test_day') return { word: M.mind.test, title: M.mind.test, lines: [say(testLineOf(d.day, today))] };
  if (d.code === 'next_check') {
    return isBefore(panel)
      ? { word: M.slides.firstCheck, title: M.calendar.firstCheck(agent), lines: [say(M.calendar.willRead)] }
      : { word: M.calendar.words.check, title: M.calendar.checks(agent), lines: [say(M.calendar.willRead)] };
  }
  const read = panel.update?.night === d.day && panel.update.read ? say(readLineOf(panel.update.read), M.calendar.read) : null;
  // How the plan ended is a whole line of its own; the check that ended it says the same, and what it read.
  if (d.code === 'ended' || d.code === 'check_wrong_if') return { word: M.calendar.words.ended, title: panel.ended ? endLineOf(panel, stock) : resultLineOf(d.code), lines: [], read };
  const at = checks.indexOf(d);
  const isFirst = at === 0 && hasFirstCheck(panel);
  // On a plan older than the calendar a check that is not on it may have had something against the idea.
  const headline = headlineOf(panel, d, { isNewest: at === checks.length - 1, wasStrained: followedDayOf(panel) === null || checks.slice(0, at).some((one) => one.code === 'check_strained') });
  return { word: isFirst ? M.slides.firstCheck : M.calendar.words.check, title: isFirst ? M.calendar.firstCheck(agent) : M.calendar.checked(agent, stock), lines: said(say(headline)), read };
}

/** A company's report: whose it is, with its time of day when that is known, and for a company around the stock what to listen for. */
function reportOf(d, { stock, agent }) {
  const who = d.kind === 'company' ? stock : stockOf(d);
  const title = { before: M.calendar.beforeOpen(who), after: M.calendar.afterClose(who) }[d.timing] ?? M.wrong.reports(who);
  if (d.kind === 'company') return { word: M.calendar.words.report, title, lines: said(say(d.afterCheck ? M.calendar.afterReport(agent) : null)) };
  const link = M.calendar.around[d.relation] ?? null;
  return { word: who, short: d.symbol, title, lines: link ? [say(link.is(stock)), say(link.hear, M.calendar.listen)] : [] };
}

function wordsOf(d, facts) {
  if (d.kind === 'plan') return planDayOf(d, facts);
  if (d.code === 'report') return reportOf(d, facts);
  if (d.kind === 'closed') return { word: M.calendar.words.closed, title: M.calendar.closed, lines: said(say(M.calendar.holidays[d.code] ?? null)) };
  const day = M.calendar.economy[d.code];
  return { word: M.calendar.words[d.code], title: day.title, lines: [say(day.what)] };
}

/** Has a day words here? */
function isKnown({ kind, code }) {
  if (kind === 'plan') return ['followed', 'test_day', 'next_check', 'ended'].includes(code) || code.startsWith('check_');
  if (kind === 'economy') return M.calendar.economy[code] !== undefined;
  return kind === 'closed' || ((kind === 'company' || kind === 'around') && code === 'report');
}

/**
 * Every thing on the calendar, by its day; on one day the least of them first: `{ key, day, kind, word, short, title, lines, read, isExpected,
 * isNamed }`. `word` stands in the day's box (`short` where a company's name has no room); `title`, `lines` and, for the newest check, `read` beside
 * it. `isNamed`: with its word said, the title says nothing more.
 */
function eventsOf({ row, panel, agent, today }) {
  const { days } = panel.calendar;
  const checks = days.filter((d) => d.kind === 'plan' && d.code.startsWith('check_'));
  const facts = { panel, agent, today, checks, stock: stockOf(row) };
  // A check that ended the plan says so itself, on the same day.
  const isSaid = (d) => d.kind === 'plan' && d.code === 'ended' && checks.some((c) => c.code === 'check_wrong_if' && c.day === d.day);
  return days.filter((d) => isKnown(d) && !isSaid(d))
    .map((d) => {
      const one = { short: null, read: null, ...wordsOf(d, facts) };
      return { ...one, key: dayKeyOf(d), day: d.day, kind: d.kind, isExpected: d.expected === true, isNamed: one.lines.length > 0 && d.timing === null };
    })
    .sort((a, b) => (a.day === b.day ? ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) : a.day < b.day ? -1 : 1));
}

// ── the calendar ────────────────────────────────────────────────────────────

/**
 * The whole calendar, once for a panel: its months, the one it opens on, and what stands on its days. null when it could not be read.
 * @param {object} a.agent   what the research agent is called (hub/monitorCopy.js agentOf)
 * @param {string} a.today   the market date in New York
 */
export function calendarOf({ row, panel, agent, today }) {
  if (panel.calendar === null) return null;
  const { calendar } = panel;
  const months = monthsOf(calendar);
  return {
    months, home: homeOf(months, today), today, to: calendar.to, stock: stockOf(row), symbol: row.symbol, events: eventsOf({ row, panel, agent, today }), reports: calendar.reports, noDate: calendar.noDate,
    // The months of the days about the stock that were left out.
    unsaid: calendar.days.filter((d) => d.kind !== 'economy' && !isKnown(d)).map((d) => monthOf(d.day)),
  };
}

/** The months as slides: a whole name, and on a phone the short one. */
export const calendarSlidesOf = ({ months }, { isPhone }) => months.map((month) => ({ id: month, name: formatHubMonth(month), shown: isPhone ? shortDay(dayIn(month, 1)).split(' ')[0] : formatHubMonth(month) }));

/** What is shown at first: no kind switched off, no day chosen, and of a day with more than one thing the one that matters most. */
export const SHOWN = /* @__PURE__ */ Object.freeze({ off: Object.freeze([]), days: Object.freeze({}), events: Object.freeze({}) });
/** A day a word leads to: every kind is there again, so it cannot be hidden, and the day and its report are chosen. */
export const shownAt = (shown, { day, key }) => ({ off: [], days: { ...shown.days, [monthOf(day)]: day }, events: { ...shown.events, [day]: key } });
export const switched = (shown, kind) => ({ ...shown, off: shown.off.includes(kind) ? shown.off.filter((one) => one !== kind) : [...shown.off, kind] });
export const chosenDay = (shown, day) => ({ ...shown, days: { ...shown.days, [monthOf(day)]: day } });
export const chosenEvent = (shown, { day, key }) => ({ ...shown, events: { ...shown.events, [day]: key } });

/** The day a month opens on: the stock's report to come, else the next thing to come, else the last that was; a closed day only when there is no other. */
function firstDayOf(events, today) {
  const open = events.filter((e) => e.kind !== 'closed');
  const ahead = open.filter((e) => e.day >= today);
  return (ahead.find((e) => e.kind === 'company') ?? ahead[0] ?? open.at(-1) ?? events[0])?.day ?? null;
}

/** "today", "in 3 days", "3 days ago". */
function whenOf(day, today) {
  const n = calendarDaysBetween(today, day);
  if (n === 0) return M.wrong.today;
  return n > 0 ? M.calendar.inDays(n) : M.calendar.daysAgo(-n);
}

/**
 * What stands at the foot of the day's box, from this month on, whichever day is chosen: the companies whose next report has no day, and why.
 * `isSeveral`: it begins with the names of more than one company.
 */
function footOf({ symbol, noDate, reports, today }, month, off) {
  if (month < monthOf(today)) return [];
  const missing = noDate.map((one) => ({ ...one, why: noDayOf(one, reports.by), kind: one.symbol === symbol ? 'company' : 'around' })).filter(({ kind }) => !off.includes(kind));
  const names = (list) => list.map(stockOf).join(', ');
  const [open, unread, unlisted] = ['open', 'unread', 'unlisted'].map((id) => missing.filter(({ why }) => why === id));
  const kindOf = (list) => (list.some((one) => one.kind === 'around') ? 'around' : 'company');
  return [
    open.length > 0 && { id: 'open', kind: kindOf(open), isSeveral: open.length > 1, ...say(M.calendar.noDate, names(open)) },
    unread.length > 0 && { id: 'unread', kind: kindOf(unread), ...say(M.wrong.notReadAhead) },
    unlisted.length > 0 && { id: 'unlisted', kind: kindOf(unlisted), ...say(M.wrong.notCovered(names(unlisted))) },
  ].filter(Boolean);
}

/** A title as a list says it: without the point at its end. */
const inList = (title) => title.replace(/\.$/, '');

/** The kinds to draw for the things of a day: one a thing up to two, and then one a kind. */
const marksOf = (things) => (things.length > 2 ? [...new Set(things.map((e) => e.kind))] : things.map((e) => e.kind));

/**
 * One month: its days in weeks that begin on a Sunday, and what the chosen one says.
 * @param {object} calendar  calendarOf(...)'s
 * @param {string} month     `YYYY-MM`
 * @param {object} shown     which kinds are off, and the day and the thing chosen in it (SHOWN and what is made of it)
 * `days[].marks` are the kinds to draw, and `days[].most` how many those are with no kind switched off; `days[].only` is the one thing on a day, whose
 * word has room there.
 * `told` is the chosen day's, or null: `{ day, date, when, events, at }`. `room` is all the box can say of this month, switched off or not: its things
 * as `told` (each once, with the others of its day), and its foot. `empty` is said of a month with nothing on it, and only when the reports of all
 * its days were read, no kind hides any and none was left out.
 */
export function monthSlideOf(calendar, month, shown) {
  const { events, today, to, stock, reports, unsaid } = calendar;
  const every = events.filter((e) => monthOf(e.day) === month);
  const inView = every.filter((e) => !shown.off.includes(e.kind));
  const count = daysIn(month);
  const lead = weekdayOf(dayIn(month, 1));
  const days = Array.from({ length: count }, (_, i) => {
    const day = dayIn(month, i + 1);
    const own = inView.filter((e) => e.day === day);
    const weekday = (lead + i) % 7;
    return {
      day, n: i + 1, events: own, only: own.length === 1 ? own[0] : null, marks: marksOf(own), most: marksOf(every.filter((e) => e.day === day)).length,
      isWeekend: weekday === 0 || weekday === 6, isToday: day === today, isPast: day < today, isOut: day > to,
      isReport: own.some((e) => e.kind === 'company'), label: own.length > 0 ? `${formatHubMarketDate(day)}: ${[...own].reverse().map((e) => inList(e.title)).join(', ')}` : null,
    };
  });
  const asked = shown.days[month] ?? null;
  const day = days.some((d) => d.day === asked && d.events.length > 0) ? asked : firstDayOf(inView, today);
  const toldOf = (d, list, at) => ({ day: d, date: formatHubMarketDate(d), when: whenOf(d, today), events: list, at });
  const own = inView.filter((e) => e.day === day).reverse();
  const end = dayIn(month, count);
  const isQuiet = !every.some((e) => e.kind !== 'economy') && !unsaid.includes(month) && reports.through !== null && reports.through >= (end < to ? end : to);
  return {
    month, title: `${formatHubMonth(month)} ${month.slice(0, 4)}`, name: formatHubMonth(month), lead, rows: Math.ceil((lead + count) / 7), days,
    weekdays: Array.from({ length: 7 }, (_, i) => formatHubMarketDate(dayIn(month, 1 + ((i - lead + 7) % 7))).slice(0, 3)),
    told: day === null ? null : toldOf(day, own, Math.max(0, own.findIndex((e) => e.key === shown.events[day]))),
    empty: day === null && isQuiet ? M.calendar.empty(stock) : null,
    foot: footOf(calendar, month, shown.off),
    room: { told: every.map((e) => { const list = every.filter((one) => one.day === e.day).reverse(); return toldOf(e.day, list, list.indexOf(e)); }), foot: footOf(calendar, month, []) },
  };
}
