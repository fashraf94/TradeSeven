// api/_utils/companyReports/model.js
//
// THE REPORT DATES OF THE COMPANIES PLANS FOLLOW (monitoring in tabs, the server half, Part A; the build prompt and the plan
// thread's rulings of 25 Dec 2026). One document a stock, written by the nightly wake job after its own run (run.js) and
// read by the update panel's calendar and the pattern's replay (reader.js). It names no player, no plan and no count.
//
//   companyReportDates/{symbol}
//     { schema, symbol, night, readAt, from, through, reports: [{ date, timing, period }] }
//
//   night            the night its dates were last read for; `readAt` says when
//   from, through    the window that read asked for: 5 market days before the night to 63 after it (fewer near the end of
//                    the market calendar)
//   reports          every report the vendor listed in that window, as formMarket.js readEarningsDates states one (its
//                    timing word for word or null, its fiscal period or null), and the older ones kept from earlier reads
//
// WHAT A NEW READ REPLACES: everything from its window's first day on. A report dated before it stays, up to
// REPORTS_KEPT_DAYS calendar days behind the night, so a past report day stays on the calendar. A read that failed writes
// nothing: the document keeps its dates, its night and its time.
//
// AN ANSWER WITH NO REPORT AT ALL (the plan thread's ruling 2). The vendor answers a stock it does not know, a calendar
// with nothing in it and a bad moment alike: with an empty list. An empty answer that would take the stored dates of
// EMPTY_WIPES_AT or more stocks away is counted as a failed read; for one stock it is taken as the calendar's word. The same is
// asked of a whole night whose answers are all empty (run.js).
//
// Pure: no clock, no store, no network.

export const REPORT_DATES_COLLECTION = 'companyReportDates';
export const REPORT_DATES_SCHEMA_ID = 'fantasytrades.companyReportDates/1';

/** The read's window, in market days before and after the night. */
export const REPORTS_BACK_SESSIONS = 5;
export const REPORTS_AHEAD_SESSIONS = 63;
/** How long a past report is kept, in calendar days behind the night: more than the four months the panel's calendar can reach back. */
export const REPORTS_KEPT_DAYS = 130;
/** From how many stocks on an empty answer counts as failed. */
export const EMPTY_WIPES_AT = 2;

const DAY_MS = 86_400_000;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const noon = (day) => Date.parse(`${day}T12:00:00.000Z`);
const isDay = (d) => typeof d === 'string' && ISO_DAY.test(d) && !Number.isNaN(noon(d)) && new Date(noon(d)).toISOString().slice(0, 10) === d;
const isTime = (t) => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(t) && !Number.isNaN(Date.parse(t));
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;

/** Can this symbol name a document? As the stock lists write one ("BRK-B"). */
export const isReportSymbol = (s) => typeof s === 'string' && /^[A-Z0-9][A-Z0-9.-]{0,14}$/.test(s);

const reportFits = (r) => r !== null && typeof r === 'object' && isDay(r.date) && (r.timing === null || hasText(r.timing)) && (r.period === null || isDay(r.period));
const reportOf = ({ date, timing, period }) => ({ date, timing, period });
const keyOf = (r) => JSON.stringify([r.date, r.period ?? '', r.timing ?? '']);

/** These reports, each once, the oldest first. */
function inOrder(reports) {
  const byKey = new Map(reports.map((r) => [keyOf(r), reportOf(r)]));
  return [...byKey.keys()].sort().map((k) => byKey.get(k));
}

/** The reports of a read that lie in the window it asked for: the vendor's answer is never taken past it. */
export const reportsInWindow = (reports, { from, through }) => inOrder((Array.isArray(reports) ? reports : []).filter((r) => reportFits(r) && r.date >= from && r.date <= through));

/** A stored document as its readers take it, or null when it is not one this file wrote for that stock. */
export function reportDatesOf(data, symbol) {
  if (data === null || typeof data !== 'object' || data.schema !== REPORT_DATES_SCHEMA_ID || data.symbol !== symbol) return null;
  if (![data.night, data.from, data.through].every(isDay) || !isTime(data.readAt)) return null;
  if (!Array.isArray(data.reports) || !data.reports.every(reportFits)) return null;
  return { symbol, night: data.night, readAt: data.readAt, from: data.from, through: data.through, reports: inOrder(data.reports) };
}

/** Would a read with no report for this stock take a stored date away? `held`: reportDatesOf's answer, or null. */
export const losesDates = (held, { from }) => held !== null && held !== undefined && held.reports.some((r) => r.date >= from);

/**
 * The document a read makes. `reports`: the read's own; `held`: what was stored before it (reportDatesOf's answer), or null.
 * @param {{ symbol: string, night: string, readAt: string, window: { from: string, through: string }, reports: object[], held: object|null }} p
 */
export function recordAfterRead({ symbol, night, readAt, window, reports, held }) {
  const oldest = new Date(noon(night) - REPORTS_KEPT_DAYS * DAY_MS).toISOString().slice(0, 10);
  const past = (held?.reports ?? []).filter((r) => r.date < window.from && r.date >= oldest);
  return {
    schema: REPORT_DATES_SCHEMA_ID, symbol, night, readAt, from: window.from, through: window.through,
    reports: inOrder([...past, ...reportsInWindow(reports, window)]),
  };
}
