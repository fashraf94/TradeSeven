// api/_utils/planUpdates/calendar.js
//
// Monitoring in tabs, the server half, Part B — THE PLAN'S CALENDAR, pure: no store, no clock. What happened on the plan
// and what is set to come, one row a thing and a day, as codes, days and names; reader.js hands in what it read. NO
// SENTENCE IS SENT: the words are the screens'.
//
// THE DAYS SHOWN run from the first day of a month to the same day three months ahead. That month is the one the plan was
// followed in, or the third before this one for a plan followed earlier. Never past the last year the market calendar
// holds (holidays.js): with no day left to show there is no calendar.
//
// THE REPORT DATES are never asked of the vendor here. A company's are in its stored document, which the nightly job keeps
// (companyReports/). Until that job has read a company as late as the plan's own research did, the research has the word for
// the 15 market days after it, and an older document, where there is one, for every other day. `reports` says which of the
// two were used, of what day the oldest is, and the last day every one of them reaches.
//
// A COMPANY NOBODY HAS READ IS NOT ONE WITH NO DATE. `noDate` holds the companies with no report on any day shown, each
// with why: none is listed, its dates were not read (or the read no longer reaches today), or it cannot be asked for.
// Two things the plan does not keep, so "none is listed" can say too much until the nightly job has read the company:
//   the day of the research itself     its list begins the day after it
//   a failed read of the map's peers   the research asks for a company only the peer map knows in a request of its own, and
//                                      leaves no mark when that one fails (sharedResearch/form.js earningsWithMapOf)
//
// `expected`    a company's report later than the 15th market day after today. The vendor does not say whether a date is
//               confirmed, so a far one is never sent as if it were.
// `afterCheck`  a check is set to follow this report (the plan thread's rulings of 25 and 27 Dec 2026): today's or one a day
//               ahead, on a followed plan, while both jobs run, for the plan's own stock or a company its research found. The
//               run that checks a report comes on the first morning that follows a market day, that day's own included. A
//               company known only from the peer map is never marked: a player's route may not read which links are still
//               live. Whose player the nightly job reads for is the route's own gate, so whoever is answered here is one of
//               them.

import { CLOSED_DAYS, YEARS_HELD } from './holidays.js';
import { CALENDAR_KINDS, CALENDAR_MONTHS, CALENDAR_PLAN_CODES, CHECK_RESULTS, ECONOMY_CODES, EXPECTED_AFTER_SESSIONS, NOT_COVERED_SYMBOLS, RESEARCH_AHEAD_SESSIONS } from './model.js';
import { etDateOf, getMacroEventsInWindow, nightCloseIsoOf, sessionAheadOf } from './source.js';

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const text = (v) => (hasText(v) ? v : null);
const listOf = (v) => (Array.isArray(v) ? v : []);
const noon = (day) => Date.parse(`${day}T12:00:00.000Z`);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(noon(d)) && new Date(noon(d)).toISOString().slice(0, 10) === d;
// a time as the nightly job reads one (planWakes/rules.js)
const isInstant = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(t) && Number.isFinite(Date.parse(t));
const dayOf = (iso) => (typeof iso === 'string' ? etDateOf(iso) : null);
const earliest = (days) => [...days].sort()[0] ?? null;

// ── the days shown ──────────────────────────────────────────────────────────

/** The same day `n` months on (or back), or that month's last day when it has no such day. */
export function monthsFrom(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  const months = y * 12 + (m - 1) + n;
  const year = Math.floor(months / 12);
  const month = months - year * 12 + 1;
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${year}-${String(month).padStart(2, '0')}-${String(d < last ? d : last).padStart(2, '0')}`;
}
const monthStart = (day) => `${day.slice(0, 8)}01`;

/** The first and the last day shown, or null when the market calendar holds none of them. */
export function daysShownOf({ followedDay, todayEt }) {
  const back = monthStart(monthsFrom(todayEt, -CALENDAR_MONTHS));
  const from = followedDay === null || followedDay < back ? back : monthStart(followedDay);
  const ahead = monthsFrom(todayEt, CALENDAR_MONTHS);
  const end = `${YEARS_HELD.last}-12-31`;
  const to = ahead < end ? ahead : end;
  return from <= to ? { from, to } : null;
}

// ── the companies and what was read of their report dates ───────────────────

/** Can the vendor's calendar be asked for this stock at all? The nightly job's own rule (planWakes/earnings.js); calendar.test.js holds the two equal. */
export const isCovered = (symbol) => !NOT_COVERED_SYMBOLS.includes(symbol) && !symbol.includes('.');

/** The plan's own stock, then each related company it kept, once each, in the plan's order. */
export function companiesOf(plan) {
  const own = plan.choice?.symbol;
  const out = hasText(own) ? [{ symbol: own, name: text(plan.choice.name), relation: null, kind: 'company' }] : [];
  for (const p of listOf(plan.research?.fields?.peers?.items)) {
    if (isObject(p) && hasText(p.symbol) && !out.some((c) => c.symbol === p.symbol)) out.push({ symbol: p.symbol, name: text(p.name), relation: text(p.relation), kind: 'around' });
  }
  return out;
}

/** What the plan's own research read of the report calendar on the day it was finished, or null when that read failed. */
function researchReadOf(plan) {
  const nc = plan.research?.fields?.nextCheck;
  const readOn = dayOf(plan.research?.updatedAt);
  if (!isObject(nc) || nc.earningsRead !== 'ok' || readOn === null) return null;
  const full = sessionAheadOf(readOn, RESEARCH_AHEAD_SESSIONS);
  // where the market calendar ends sooner, the form's list stops at its first check day (sharedResearch/formSchedule.js)
  const through = full.sessions === RESEARCH_AHEAD_SESSIONS ? full.date : Number.isSafeInteger(nc.firstCheckSessions) ? sessionAheadOf(readOn, nc.firstCheckSessions).date : null;
  if (through === null) return null;
  return { readOn, through, dates: listOf(nc.earningsWithin15).filter((e) => isObject(e) && hasText(e.symbol) && isDay(e.date)) };
}

/**
 * What is known of a company's dates, or null when nobody has read them. The stored document alone, once it is as new as the
 * research. Before that the two together: the research for the days it covers, also when they have passed, and an older
 * document for the days on both sides of them, and for the time of day of a report both of them have.
 */
function readOf(symbol, { stored, research }) {
  const doc = stored.get(symbol) ?? null;
  if (doc !== null && (research === null || doc.night >= research.readOn)) return { by: ['nightly'], readOn: doc.night, through: doc.through, reports: doc.reports };
  if (research === null) return null;
  const { readOn, through, dates } = research;
  const found = dates.filter((e) => e.symbol === symbol).map((e) => e.date);
  const kept = (doc === null ? [] : doc.reports).filter((r) => r.date <= readOn || r.date > through || found.includes(r.date));
  const reports = [...kept, ...found.filter((date) => !kept.some((r) => r.date === date)).map((date) => ({ date, timing: null }))];
  return doc === null ? { by: ['research'], readOn, through, reports } : { by: ['nightly', 'research'], readOn: doc.night, through: doc.through > through ? doc.through : through, reports };
}

// ── when a check is set to follow a report ──────────────────────────────────

/** Does a check date fall due on a day the market calendar holds? */
const fallsDue = (day) => Number(day.slice(0, 4)) >= YEARS_HELD.first && (nightCloseIsoOf(day) !== null || sessionAheadOf(day, 1).sessions === 1);

/**
 * The companies whose report the nightly job answers with a check, as the plan stands: its own stock and each related
 * company its research found. None for a plan the job could not judge tonight. A COPY of the job's own rules
 * (planWakes/rules.js, which plans it does not judge; planWakes/peers.js countedSymbolsOf), because no player's route may
 * load the job; calendar.test.js holds the two equal through the real decision, over a grid of plans.
 */
export function checkedCompaniesOf(plan) {
  const none = new Set();
  const own = plan.choice?.symbol;
  const date = plan.nextCheck?.date;
  const last = plan.lastCheck ?? null;
  if (plan.status !== 'following' || !hasText(own) || !isInstant(plan.createdAt) || !fallsDue(dayOf(plan.createdAt)) || !isDay(date) || !fallsDue(date)) return none;
  // the check date was answered and could not be moved on (the market calendar ran out): the job no longer judges the plan
  if (last !== null && !(isDay(last.night) && last.night < date)) return none;
  const items = plan.research?.fields?.peers?.items;
  const known = plan.known ?? [];
  if (!Array.isArray(items) || !Array.isArray(known)) return none;
  const counted = [own];
  for (const p of items) {
    if (!isObject(p) || !hasText(p.symbol)) return none;
    const found = p.from !== 'map' || isObject(p.research);
    if (!found && !hasText(p.linkId) && !listOf(p.otherLinkIds).some(hasText)) return none;
    if (found) counted.push(p.symbol);
  }
  for (const k of known.filter((e) => isObject(e) && e.kind === 'peer')) {
    if (!hasText(k.symbol)) return none;
    if (k.source?.from !== 'map') counted.push(k.symbol);
    else if (!hasText(k.source.linkId)) return none;
  }
  return new Set(counted.filter(isCovered));
}

// ── the rows ────────────────────────────────────────────────────────────────

const rowOf = (row) => ({ day: null, kind: null, code: null, symbol: null, name: null, relation: null, timing: null, expected: false, afterCheck: false, ...row });
const TIMINGS = new Map([['BeforeMarket', 'before'], ['AfterMarket', 'after']]);

/** One company's reports, one row a day. Two on one day are one row, and its time of day is said only when they agree. */
function reportRowsOf(company, reports, { expectedAfter, isChecked, todayEt }) {
  return [...new Set(reports.map((r) => r.date))].map((day) => {
    const times = reports.filter((r) => r.date === day).map((r) => TIMINGS.get(r.timing) ?? null);
    return rowOf({
      ...company, day, code: 'report', timing: times.every((t) => t === times[0]) ? times[0] : null,
      expected: expectedAfter !== null && day > expectedAfter, afterCheck: isChecked && day >= todayEt,
    });
  });
}

/** The plan's own days: followed, each stored check's night with its result, its test's day, the next check, its end. */
function planRowsOf({ followedDay, updates, lastCheck, testDay, nextDay, endedDay }) {
  // a check that stored no update is known from the plan alone, and only while it is the last one
  const checks = [...updates, lastCheck].filter((c) => isDay(c?.night) && CHECK_RESULTS.includes(c.result));
  const nights = checks.filter((c, i) => checks.findIndex((x) => x.night === c.night) === i);
  const rows = [
    [followedDay, 'followed'], ...nights.map((c) => [c.night, `check_${c.result}`]),
    // a plan that ended before its test's day has no such day any more
    [endedDay !== null && testDay !== null && testDay > endedDay ? null : testDay, 'test_day'], [nextDay, 'next_check'], [endedDay, 'ended'],
  ];
  return rows.filter(([day]) => day !== null).map(([day, code]) => rowOf({ day, kind: 'plan', code }));
}

const rank = (r) => [r.day, CALENDAR_KINDS.indexOf(r.kind), CALENDAR_PLAN_CODES.indexOf(r.code), r.code, r.symbol ?? ''];
function inOrder(a, b) {
  const [x, y] = [rank(a), rank(b)];
  const at = x.findIndex((v, i) => v !== y[i]);
  return at < 0 ? 0 : x[at] < y[at] ? -1 : 1;
}

/**
 * One plan's calendar, or null when there is no day to show.
 * @param {object} a
 * @param {object} a.plan           the stored plan
 * @param {object[]} a.updates      the plan's stored updates, the newest first
 * @param {{ night: string, result: string }|null} a.lastCheck  the plan's own last check, when it can be read
 * @param {string|null} a.testDay   the day of the plan's own test, for a test with a date
 * @param {string|null} a.nextDay   the next check's day as the panel says it: null while checks are off and once it has passed
 * @param {string|null} a.endedDay  the day the plan ended
 * @param {Map<string, object|null>} a.stored  each company's stored report dates (companyReports/reader.js)
 * @param {string} a.todayEt        the Eastern day of the read
 * @param {boolean} a.jobsOn        whether both nightly jobs run (the panel's `requestsOn`)
 */
export function calendarOf({ plan, updates, lastCheck, testDay, nextDay, endedDay, stored, todayEt, jobsOn }) {
  const followedDay = dayOf(plan.createdAt);
  const shown = daysShownOf({ followedDay, todayEt });
  if (shown === null) return null;
  const isShown = (day) => day >= shown.from && day <= shown.to;

  const research = researchReadOf(plan);
  const far = sessionAheadOf(todayEt, EXPECTED_AFTER_SESSIONS);
  const checked = jobsOn === true ? checkedCompaniesOf(plan) : new Set();
  const companies = companiesOf(plan).map((company) => {
    const read = isCovered(company.symbol) ? readOf(company.symbol, { stored, research }) : null;
    const rows = read === null ? [] : reportRowsOf(company, read.reports.filter((r) => isShown(r.date)), {
      // fewer market days than that are left on the calendar: none of them is far
      expectedAfter: far.sessions === EXPECTED_AFTER_SESSIONS ? far.date : null, isChecked: checked.has(company.symbol), todayEt,
    });
    return { company, read, rows };
  });
  const reads = companies.map((c) => c.read).filter((r) => r !== null);
  const by = [...new Set(reads.flatMap((r) => r.by))];

  const days = [
    ...planRowsOf({ followedDay, updates, lastCheck, testDay, nextDay, endedDay }),
    ...companies.flatMap((c) => c.rows),
    ...getMacroEventsInWindow({ fromDate: shown.from, toDate: shown.to }).filter((e) => Object.hasOwn(ECONOMY_CODES, e.category)).map((e) => rowOf({ day: e.date, kind: 'economy', code: ECONOMY_CODES[e.category] })),
    // the market calendar judges what is closed; the table only names the holiday
    ...Object.keys(CLOSED_DAYS).filter((day) => isShown(day) && nightCloseIsoOf(day) === null).map((day) => rowOf({ day, kind: 'closed', code: CLOSED_DAYS[day] })),
  ].filter((r) => isShown(r.day)).sort(inOrder);

  return {
    ...shown,
    reports: { by: by.length > 1 ? 'both' : by[0] ?? null, readOn: earliest(reads.map((r) => r.readOn)), through: earliest(reads.map((r) => r.through)) },
    days,
    noDate: companies.filter((c) => c.rows.length === 0).map(({ company: { symbol, name, relation }, read }) => ({
      symbol, name, relation, why: !isCovered(symbol) ? 'not_covered' : read === null || read.through < todayEt ? 'not_read' : 'none',
    })),
  };
}
