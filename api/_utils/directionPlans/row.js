// api/_utils/directionPlans/row.js
//
// A ROW OF THE BOARD, AS A RULE (plans from a direction, session 2; the rulings of 22 Dec 2026, section 7, and the
// screens' contract v1.1, section 3). Two halves, both pure: no clock of its own, no store, no network.
//
//   planRowOf     THE STORED ROW. Worked out once, when a research form finishes complete, from the form, its research
//                 record's findings, the last stored night's facts and the report days the finishing step knows of, and
//                 stored on the form's session (`planRow`) in the same transaction as the finishing step. It is never
//                 written again: a followed row reads it by id, also after seven days. It holds facts and codes, never a
//                 ready line, so a reworded line reaches every row at its next read.
//   rowViewOf     THE ROW AS THE SCREEN READS IT. The stored row's facts in the words of lines.js (ROW), at the moment
//                 of the read. chooseRowOf and followedRowOf add what their kind has.
//
// The row is not the form: it names row fields, so a later build can add rows from another source (`lead`).
// Liquidity is kept on the stored row for code and named nowhere in a player's view (rulings answer 8).

import { evidenceOf, EVIDENCE_LEVELS } from './evidence.js';
import { etDateOf } from '../sharedResearch/session.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { FORM_EARNINGS_LOOKAHEAD_SESSIONS } from '../../../src/constants/sharedResearch.js';
import { startedFromOf } from './startedFrom.js';
import { runOffersOf } from './run.js';
import { ROW } from './lines.js';

export const PLAN_ROW_SCHEMA = 'plan-row/v1';
/** Who leads the plan: research on every row of this build (the archetype's rows arrive with a later one). */
export const ROW_LEAD = 'research';
/** A row leaves the board seven days after its form finished; an ended plan seven days after it ended. */
export const ROW_KEEP_DAYS = 7;
export const ROW_KEEP_MS = ROW_KEEP_DAYS * 24 * 60 * 60 * 1000;
/** A row is new for a day after its form finished. */
export const ROW_NEW_MS = 24 * 60 * 60 * 1000;
/** `medium`: the end date is no more than this many months away; past it, `longer`. */
export const SPAN_MEDIUM_MONTHS = 3;
export const SPAN_GROUPS = Object.freeze(['short', 'medium', 'longer', 'none']);
/**
 * Where a plan's end comes from (how long to follow a plan, the build page and the go of 30 Dec 2026): the day in its
 * test, the chosen company's own next report, or three months after the day the form finished. Every row stored from
 * that build on has one of the three. A row stored before it may have no end (`end` null, the group `none`): it is
 * read as the third kind, from its own day, and is never written again.
 */
export const SPAN_FROMS = Object.freeze(['wrong_if_date', 'next_report', 'three_months']);
/**
 * How many days ahead the finishing step asks for the chosen company's report days when it knows of none: right after a
 * report the next one is 91 to 98 days off, so a read cut at three months would miss it.
 */
export const SPAN_REPORT_READ_DAYS = 98;
/** Risk's word by thirds of the list rank (0 to 100): up to a third calm, up to two thirds average, above jumpy. */
export const RISK_THIRDS = Object.freeze(['calm', 'average', 'jumpy']);
const THIRD = 100 / 3;

const hasText = (v) => typeof v === 'string' && v.length > 0;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`));
// A day of the calendar, which the row's own words can write (lines.js dayOf). `isDay` is looser and stays as it is for
// the dates the form keeps: it lets "2027-02-30" through, where Date.parse rolls on to March. A plan's END is said in a
// line, so it is held to this: a day on no calendar is no report day to count to, and is never said as "expected null".
const onCalendar = (d) => isDay(d) && ROW.dayOf(d, d) !== null;
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const pad = (n) => String(n).padStart(2, '0');

/** A calendar day `months` later: the same date, or the month's last when it has no such date. */
export function monthsAfter(day, months) {
  const [y, m, d] = day.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1, 12));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0, 12)).getUTCDate();
  return `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(d, last))}`;
}

// ── the stored row ──────────────────────────────────────────────────────────

// A date is an end only when it is still ahead on the day the form finishes (`day`, Eastern). A form can finish days
// after its test was written (a step retried later): a date that has passed by then is no date to count to, so the
// span and the line under the test go on to the next thing they would read.
/** The date in the plan's test (a date wrong-if's own) when it is after `day`, or null: a price, a figure or a news test has none. */
const testDateOf = (form, day) => {
  const w = form?.fields?.wrongIf;
  return w?.check === 'date' && isDay(w.value?.date) && isDay(day) && w.value.date > day ? w.value.date : null;
};
/** The chosen stock's own report days among the dates the form read (never a peer's), the earliest first. */
const ownReportsOf = (form) => (Array.isArray(form?.fields?.nextCheck?.earningsWithin15) ? form.fields.nextCheck.earningsWithin15 : [])
  .filter((e) => e?.symbol === form?.choice?.symbol && isDay(e.date)).map((e) => e.date).sort();
/** The chosen stock's own next report after `day` among those dates (never a peer's, never the next check's date), or null. */
const ownReportOf = (form, day) => (isDay(day) ? ownReportsOf(form).find((d) => d > day) ?? null : null);

/**
 * THE CHOSEN COMPANY'S OWN REPORT DAYS in answers of readEarningsDates (formMarket.js), the earliest first. `reads`: each
 * answer with the symbols its request asked for. An answer counts only when its read worked and asked for `symbol`: a
 * read that failed, or one that asked for other companies alone, holds none (the go of 30 Dec 2026, ruling 1). Only the
 * rows under `symbol` itself are taken, so a related company's report is never the company's own.
 * @param {{ symbols: string[]|null, answer: object|null }[]} reads
 * @returns {string[]}
 */
export function ownReportDaysOf(reads, symbol) {
  const days = new Set();
  if (!hasText(symbol)) return [];
  for (const read of Array.isArray(reads) ? reads : []) {
    if (read?.answer?.ok !== true || !Array.isArray(read.symbols) || !read.symbols.includes(symbol)) continue;
    const dates = read.answer.dates;
    const listed = dates !== null && typeof dates === 'object' && Object.hasOwn(dates, symbol) && Array.isArray(dates[symbol]) ? dates[symbol] : [];
    for (const d of listed) if (isDay(d)) days.add(d);
  }
  return [...days].sort();
}

// WHAT THE FINISHING STEP KNOWS OF THE COMPANY'S REPORT DAYS beyond the dates the form keeps (`reports`, handed by the
// route; the form keeps only reports inside its 15 market days, formSchedule.js earningsWithinOf):
//   held    the company's own report days in the answers the step already held: the form's own two reads, 31 days ahead
//           (ownReportDaysOf)
//   longer  the longer read's answer (readEarningsDates for the chosen company alone, SPAN_REPORT_READ_DAYS ahead), or
//           null when it was not asked
// Without it (null) only the dates the form keeps are read.
const heldDaysOf = (reports) => (Array.isArray(reports?.held) ? reports.held.filter(isDay) : []);
const longerDaysOf = (form, reports) => ownReportDaysOf([{ symbols: [form?.choice?.symbol], answer: reports?.longer ?? null }], form?.choice?.symbol);
/**
 * The chosen company's own next report after `day`, in everything the step knows: the earliest such day, or null. A report
 * on `day` itself is not one to count to. Nor is a day on no calendar (onCalendar), nor a day more than
 * SPAN_REPORT_READ_DAYS off: the step asks no further than that, so a day the source lists past it is not taken, wherever
 * it was listed (the review of 30 Dec 2026, B-1: the page is silent on such a day; the other readers of that call cut
 * the answer for themselves too). The plan then has its three months.
 */
const nextReportOf = (form, day, reports) => (isDay(day)
  ? [...ownReportsOf(form), ...heldDaysOf(reports), ...longerDaysOf(form, reports)].filter(onCalendar).sort()
    .find((d) => d > day && daysBetween(day, d) <= SPAN_REPORT_READ_DAYS) ?? null
  : null);

/**
 * Does the finishing step ask the longer read? Only for a form that finished complete, whose test holds no day to count
 * to, and whose company has no report after `day` in the dates the form keeps or in `held`. The route asks by this and
 * spanOf reads the same days by the same rule, so the two cannot disagree.
 */
export function longerReadNeededOf(form, day, held) {
  if (form?.state !== 'complete' || !hasText(form.choice?.symbol) || !isDay(day)) return false;
  return testDateOf(form, day) === null && nextReportOf(form, day, { held, longer: null }) === null;
}

/**
 * The span: how long to follow the plan (rulings answer 12, and the build page of 30 Dec 2026). To the date in the test;
 * else to the chosen stock's own next report, when one is known; else three months from the day the form finished. Every
 * plan has an end, with where it comes from (SPAN_FROMS). A plan does not end at its next check, so the check gives no
 * span. `day`: the Eastern day the form finished. `reports`: what the finishing step knows beyond the form's own dates.
 * `medium`: an end no more than three months away; `longer`: past that. Three months are 89 to 92 days by the month, so
 * a report 90 to 98 days off can be `longer`: one 91 days off is when the three months are 89 or 90 days (a plan made on
 * 23 Dec 2026), and is `medium` when they are 91 or 92 (a plan made on 1 Dec 2027, before a leap February).
 */
export function spanOf(form, day, reports = null) {
  if (!isDay(day)) return { end: null, from: null, days: null, group: 'none' };
  const test = testDateOf(form, day);
  const report = test ? null : nextReportOf(form, day, reports);
  const latest = monthsAfter(day, SPAN_MEDIUM_MONTHS);
  const end = test ?? report ?? latest;
  return { end, from: test ? 'wrong_if_date' : report ? 'next_report' : 'three_months', days: daysBetween(day, end), group: end <= latest ? 'medium' : 'longer' };
}

/** What the line under the test counts to: the test's own date, else this company's next report, else the next check. */
export function answerByOf(form, day) {
  const test = testDateOf(form, day);
  if (test) return { kind: 'test', date: test };
  const report = ownReportOf(form, day);
  if (report) return { kind: 'report', date: report };
  const check = form?.fields?.nextCheck?.date;
  return isDay(check) ? { kind: 'check', date: check } : null;
}

/**
 * Whether a report of the chosen stock falls inside the span (the build prompt's ruling 9, as the Phase 0 report's
 * section 8 worked it out). For code: no line says it.
 *   A span to the test's day, as before: yes when one is listed among the dates the form keeps, from the day the form
 *   finished (that day included: a report that very day is inside the span, though it is no end date) to the span's end;
 *   no when the span ends inside the sessions the form read ahead and none is listed; otherwise not known, with why: the
 *   report dates could not be read (`read_failed`), or the span runs past what was read (`past_what_was_read`).
 *   A span to the company's next report: yes, the end is itself a report day, wherever the step found it.
 *   A span of three months (no day known; the go of 30 Dec 2026, ruling 2): not known, whatever the form keeps. The
 *   longer read answered and listed no day to count to (`none_listed`), or it failed or none was handed (`read_failed`).
 *   Not "no": a calendar often lists no day three months out, and the row is never written again. A REPORT ON THE VERY
 *   DAY the plan was made is not counted here either (the review of 30 Dec 2026, A-1): it is no day to count to, the
 *   longer read lists it because its days begin that day, and the form itself never keeps it (formSchedule.js
 *   earningsWithinOf), so a plan made on its company's report day stores `none_listed` like any other with no day.
 * `no_end_date` is what a row stored before every plan had an end keeps, and what a span with no end still gets.
 * @returns {{ inSpan: boolean|null, why: string|null }}
 */
export function reportInSpanOf(form, span, day, reports = null) {
  if (!isDay(span?.end) || !isDay(day)) return { inSpan: null, why: 'no_end_date' };
  if (span.from === 'next_report') return { inSpan: true, why: null };
  if (span.from === 'three_months') return { inSpan: null, why: reports?.longer?.ok === true ? 'none_listed' : 'read_failed' };
  if (ownReportsOf(form).some((d) => d >= day && d <= span.end)) return { inSpan: true, why: null };
  if (form?.fields?.nextCheck?.earningsRead !== 'ok') return { inSpan: null, why: 'read_failed' };
  const readTo = sessionAfter(day, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
  return readTo !== null && span.end <= readTo ? { inSpan: false, why: null } : { inSpan: null, why: 'past_what_was_read' };
}

/** What the chosen company sells and who buys it: the chosen candidate's own `sells` line, or null when the form holds none. */
export function sellsOf(form) {
  const chosen = (Array.isArray(form?.candidates) ? form.candidates : []).find((c) => c?.symbol === form?.choice?.symbol);
  return hasText(chosen?.sells) ? chosen.sells : null;
}

/** One sentence on what the company sells and who buys it: the chosen candidate's `sells` line, else the form's question. */
export function ideaOf(form) {
  const sells = sellsOf(form);
  if (sells !== null) return sells;
  return hasText(form?.fields?.question?.text) ? form.fields.question.text : null;
}

/**
 * WHERE A PLAN CAME FROM, as a code (plain plan ideas, Part A; the plan thread's go of 27 Dec 2026). The screen picks the
 * sentence a plan opens with by it; no sentence is made or kept here, and none reaches a prompt, a search or a log.
 *   offered   an offered direction started the run: `offerId` is the id the route kept (only one the catalogue holds)
 *   thought   the player typed words and the read step routed them as an idea
 *   area      the player typed words and the read step routed them as an area (a sentence form with no route reads so too)
 *   company   only a company or a ticker: typed as a ticker, or words the read step routed to one company. And a plan whose
 *             company the research did not put forward, whatever its run began with (review PS-4): the sentence says the
 *             company gains, and only a candidate is a company the research found to gain (form.js: "only a company that
 *             gains if the idea is right is a candidate"). A run follows its candidates, so this is a pick the player made
 *             themselves, through the form's own step.
 */
export const CAME_FROM_KINDS = Object.freeze(['offered', 'thought', 'area', 'company']);
const NOT_OFFERED = (kind) => ({ kind, offerId: null });
/** An offer's id as a row keeps it: a short plain string. Anything else is no id. */
const offerIdOf = (v) => (hasText(v) && v.length <= 80 ? v : null);
/** Is the plan's company one of the form's candidates? */
const putForward = (form) => hasText(form?.choice?.symbol) && (Array.isArray(form.candidates) ? form.candidates : []).some((c) => c?.symbol === form.choice.symbol);

export function cameFromOf(form, offerId = null) {
  if (!putForward(form)) return NOT_OFFERED('company');
  const id = offerIdOf(offerId);
  if (id !== null) return { kind: 'offered', offerId: id };
  if (form?.input?.read !== 'sentence' || !hasText(form.input.text)) return NOT_OFFERED('company');
  const route = form.route?.kind;
  if (route === 'idea') return NOT_OFFERED('thought');
  return NOT_OFFERED(route === 'one_company' ? 'company' : 'area');
}

/**
 * Risk from one night's stored facts (dailyRiskFacts, read through source.js): the usual daily move (the 14-session
 * average true range over the close) and its rank among the list's stocks that night, with the word's third. A fact that
 * is missing gives no word: `{ night, reason }`, the reason the fact itself gives. No night stored: `{ night: null }`.
 */
export function riskOf({ night = null, facts = null, reason = null } = {}) {
  if (!isDay(night)) return { night: null, swing: null, rank: null, of: null, third: null, reason: hasText(reason) ? reason : 'not_stored' };
  const swing = facts?.swing;
  const rank = facts?.swingRank;
  const value = swing?.ok === true && Number.isFinite(swing.value) && swing.value >= 0 ? swing.value : null;
  if (value === null) return { night, swing: null, rank: null, of: null, third: null, reason: hasText(swing?.reason) ? swing.reason : 'no_swing' };
  const place = rank?.ok === true && Number.isFinite(rank.value) && rank.value >= 0 && rank.value <= 100 ? rank.value : null;
  if (place === null) return { night, swing: value, rank: null, of: null, third: null, reason: hasText(rank?.reason) ? rank.reason : 'no_rank' };
  return { night, swing: value, rank: place, of: Number.isInteger(rank.of) ? rank.of : null, third: place <= THIRD ? 'calm' : place <= 2 * THIRD ? 'average' : 'jumpy', reason: null };
}

/** The liquidity tier of that night, for code only (rulings answer 8), or null. */
const liquidityTierOf = (facts) => (facts?.liquidityTier?.ok === true && hasText(facts.liquidityTier.tier) ? facts.liquidityTier.tier : null);

/**
 * The row a finished form stores, or null when the form did not finish complete with a chosen stock. `findings`: its
 * research record's findings, this step's included; `urls`: the searches the form ran (form.js searchedUrlsOf); `night`:
 * what source.js read of the last stored night (`{ night, facts }`, or `{ night: null, reason }`); `nowIso`: when it finished.
 * `reports`: what the finishing step knows of the company's report days beyond the form's own dates (`{ held, longer }`,
 * above), or none. The row keeps the end's day and where it comes from, never the dates it was picked from.
 * `startedFrom`: where the run's direction started, as its session keeps it (startedFrom.js); a row without one has no such field.
 * `offerId`: the offered direction's id, as the run's session keeps it (store.js runStartOf), or none for typed words.
 * The row keeps two facts for the sentence a plan opens with: `cameFrom` (cameFromOf) and `sells`, the chosen company's
 * own "sells" line or null. `idea` stays what it was: that line, else the form's question.
 */
export function planRowOf({ form, findings, urls, night = null, nowIso, startedFrom = null, offerId = null, reports = null }) {
  if (form?.state !== 'complete' || !hasText(form.choice?.symbol)) return null;
  const day = typeof nowIso === 'string' ? etDateOf(nowIso) : null;
  if (!isDay(day)) return null;
  const w = form.fields?.wrongIf ?? {};
  const span = spanOf(form, day, reports);
  const started = startedFromOf(startedFrom);
  return {
    schema: PLAN_ROW_SCHEMA,
    lead: ROW_LEAD,
    day,
    at: nowIso,
    symbol: form.choice.symbol,
    name: hasText(form.choice.name) ? form.choice.name : null,
    idea: ideaOf(form),
    // the player's own words, only when they typed a sentence (a ticker has no direction to show)
    direction: form.input?.read === 'sentence' && hasText(form.input.text) ? form.input.text : null,
    ...(started ? { startedFrom: started } : {}),
    cameFrom: cameFromOf(form, offerId),
    sells: sellsOf(form),
    evidence: evidenceOf({ form, findings, urls, finishedDay: day }),
    span,
    test: { line: hasText(w.text) ? w.text : null, check: hasText(w.check) ? w.check : null, percent: w.check === 'price' && Number.isFinite(w.value?.percent) ? w.value.percent : null },
    answerBy: answerByOf(form, day),
    nextCheck: isDay(form.fields?.nextCheck?.date) ? form.fields.nextCheck.date : null,
    // the usual daily move and its rank, and whether a report falls inside the span (ruling 9 keeps the three together)
    risk: { ...riskOf(night ?? {}), report: reportInSpanOf(form, span, day, reports) },
    liquidityTier: liquidityTierOf(night?.facts),
    archetype: null,
  };
}

/** Is this a stored row this build can read? */
export const isPlanRow = (row) => row !== null && typeof row === 'object' && !Array.isArray(row) && row.schema === PLAN_ROW_SCHEMA
  && hasText(row.symbol) && isDay(row.day) && typeof row.at === 'string' && Number.isFinite(Date.parse(row.at));

// ── the row as the screen reads it ──────────────────────────────────────────

/** The evidence block: the level's code, its word and its counts. A level never shows without its counts. */
function evidenceViewOf(e) {
  if (!EVIDENCE_LEVELS.includes(e?.level)) return null;
  const n = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);
  return { level: e.level, words: ROW.evidence[e.level], counts: ROW.countsLineOf({ sources: n(e.sources), within30: n(e.within30), peers: n(e.peers) }) };
}

// A day is drawn as "next" only while it is today or ahead (`todayEt`, the Eastern day of the read): a next check or a
// next report that has passed is not said. `check`: the next check's day, the plan's own once the row is followed.
// Exported for the plan's own page, which leaves a passed check day out by this same rule (pageCheckDay.js).
export const ahead = (day, todayEt) => (isDay(day) && isDay(todayEt) && day >= todayEt ? day : null);

/**
 * A stored row's end, where it comes from and its group. A row stored before every plan had an end keeps none: it is read
 * as the third kind, three months from its own day, and nothing is written for it. `short` is the archetype's group; no
 * row of this build has it.
 */
function spanEndOf(row) {
  const s = row.span;
  const latest = monthsAfter(row.day, SPAN_MEDIUM_MONTHS);
  if (!onCalendar(s?.end) || !SPAN_FROMS.includes(s.from)) return { end: latest, from: 'three_months', group: 'medium' };
  return { end: s.end, from: s.from, group: s.group === 'short' ? 'short' : s.end <= latest ? 'medium' : 'longer' };
}

/**
 * How long to follow the plan, as the screen reads it: `words` is the line the card and the page both show, `why` the
 * sentence the page alone adds behind it (null where the line needs none), `group` the lane. The end day stands as it
 * was stored: a company that moves its report later is not read again here (the build's written limit).
 * ONCE THE END DAY HAS PASSED, from the day after it (on the day itself the follow line stands): the passed line, with
 * its second sentence only on a plan the player follows. An ended plan has no span at all (followedRowOf).
 */
function spanViewOf(row, todayEt, followed) {
  const { end, from, group } = spanEndOf(row);
  const day = ROW.dayOf(end, todayEt);
  if (isDay(todayEt) && todayEt > end) return { group, words: ROW.followPassedLineOf({ day, followed }), why: null };
  return { group, words: ROW.followLineOf[from]({ day }), why: ROW.followWhy[from] };
}

/** "Next check Wed Jan 6": the next check's day, said once on the card and the top of the page. Null once it has passed, and for a plan with none. */
function checkLineOf(check, todayEt) {
  const day = ROW.weekdayOf(ahead(check, todayEt), todayEt);
  return day ? ROW.nextCheckLineOf({ day }) : null;
}

/** The usual daily move as a figure with one decimal, as text ("1.8"). */
export const usualMovePercentOf = (swing) => (Math.round(swing * 1000) / 10).toFixed(1);

/**
 * Risk's word and the usual daily move. A stock with no nightly prices reads "Not known yet", with no move; one whose
 * night holds its move and no rank reads "Not known yet" beside the move it has.
 */
function riskViewOf(risk) {
  const moves = Number.isFinite(risk?.swing) && risk.swing >= 0;
  return {
    word: moves && RISK_THIRDS.includes(risk.third) ? ROW.risk[risk.third] : ROW.riskNotKnown,
    usualMove: moves ? ROW.usualMoveLineOf({ percent: usualMovePercentOf(risk.swing) }) : null,
  };
}

/**
 * The line under the test, which the note under a plan's chart reads: the test's own date; else this company's next
 * report while it is ahead; else the next check while it is ahead. It reads the dates the form kept, as before.
 */
function answerByViewOf(answerBy, todayEt, check) {
  const kind = answerBy?.kind;
  if (kind === 'test') {
    const day = ROW.weekdayOf(answerBy.date, todayEt);
    return day ? ROW.answerByLineOf({ day }) : null;
  }
  if (kind !== 'report' && kind !== 'check') return null;
  const report = kind === 'report' ? ROW.weekdayOf(ahead(answerBy.date, todayEt), todayEt) : null;
  if (report) return ROW.nextReportLineOf({ day: report });
  const next = ROW.weekdayOf(ahead(check, todayEt), todayEt);
  return next ? ROW.nextCheckLineOf({ day: next }) : null;
}

/**
 * Where the plan came from, as the screen reads it: the row's own `cameFrom` when it keeps one. AN OLDER ROW keeps none
 * (it was stored before plain plan ideas, Part A), and is read by the plan thread's ruling of 27 Dec 2026: words that are
 * exactly an offered direction's text are that offer; any other typed words read as an area; no typed words, a company.
 * The offers are the whole catalogue (run.js runOffersOf), an entry held since then too: the opening of each is approved,
 * and nothing is offered by it. While the offered directions' switch is off the list is empty, and no older row matches.
 */
function cameFromViewOf(row) {
  const kept = row.cameFrom;
  const typed = hasText(row.direction);
  if (CAME_FROM_KINDS.includes(kept?.kind)) {
    if (kept.kind !== 'offered') return NOT_OFFERED(kept.kind);
    const id = offerIdOf(kept.offerId);
    return id !== null ? { kind: 'offered', offerId: id } : NOT_OFFERED(typed ? 'area' : 'company');
  }
  if (!typed) return NOT_OFFERED('company');
  const offer = runOffersOf().find((o) => o.text === row.direction);
  return offer ? { kind: 'offered', offerId: offer.id } : NOT_OFFERED('area');
}

/**
 * The fields a row of either kind takes from its stored row, in the screen's words. `todayEt`: the Eastern day of the
 * read. `check`: the next check's day when the row's own is not the one to say (a followed plan's). `checkDay` is that
 * day itself (YYYY-MM-DD), or null once it has passed: the screen says it in words of its own and compares no dates.
 * `cameFrom` and `sells` are the two facts the screen makes a plan's opening sentence from (plain plan ideas, Part A):
 * codes and the company's own line, never the sentence. An older row has no `sells`: its `idea` may be the form's question.
 * `followed`: the player follows the plan (the passed line then has its second sentence). `ended`: the plan has ended,
 * so it has no time span. `checkLine`: the next check in words, or null once that day has passed.
 */
export function rowViewOf(row, { todayEt, check = row.nextCheck, followed = false, ended = false }) {
  return {
    lead: ROW_LEAD,
    symbol: row.symbol,
    name: hasText(row.name) ? row.name : null,
    idea: hasText(row.idea) ? row.idea : null,
    direction: hasText(row.direction) ? row.direction : null,
    startedFrom: startedFromOf(row.startedFrom),
    cameFrom: cameFromViewOf(row),
    sells: hasText(row.sells) ? row.sells : null,
    evidence: evidenceViewOf(row.evidence),
    span: ended ? null : spanViewOf(row, todayEt, followed),
    risk: riskViewOf(row.risk),
    test: hasText(row.test?.line) ? { line: row.test.line, percent: Number.isFinite(row.test.percent) ? row.test.percent : null } : null,
    answerBy: answerByViewOf(row.answerBy, todayEt, check),
    checkDay: ahead(check, todayEt),
    checkLine: checkLineOf(check, todayEt),
    archetype: null,
  };
}

/** When a finished form's row leaves the board. */
export const rowLeavesMsOf = (row) => Date.parse(row.at) + ROW_KEEP_MS;

/**
 * A finished form nobody followed yet: a row to choose from, until seven days after it finished.
 * `plainTest` (plain plan ideas, Part B, dark): the plan's plain test as the tab's read worked it out
 * (plainLines/view.js plainViewOf: `{ clause, case }`), or null. Null (the switch off, no plain line, an older plan):
 * the row holds no such field and is exactly as before.
 */
export function chooseRowOf({ sessionId, row, nowMs, todayEt, plainTest = null }) {
  return {
    kind: 'choose', sessionId, ...rowViewOf(row, { todayEt }),
    leaves: ROW.dayOf(etDateOf(new Date(rowLeavesMsOf(row)).toISOString()), todayEt),
    isNew: nowMs - Date.parse(row.at) < ROW_NEW_MS,
    ended: null,
    ...(plainTest ? { plainTest } : {}),
  };
}

/** When an ended plan leaves the board: seven days after it ended. Null while it is followed. */
export const planLeavesMsOf = (plan) => (plan?.status === 'ended' && Number.isFinite(Date.parse(plan.ended?.at)) ? Date.parse(plan.ended.at) + ROW_KEEP_MS : null);

/**
 * The day an ended plan ended: the day of the close that ended it where the plan keeps one (its own price test's), else the
 * Eastern day it was ended on. Null while it is followed. The panel says the same day (planUpdates/panel.js endedDayOf).
 */
const endedDayOf = (plan) => (plan.status !== 'ended' ? null : isDay(plan.ended?.day) ? plan.ended.day : typeof plan.ended?.at === 'string' ? etDateOf(plan.ended.at) : null);

/**
 * A followed plan's row: the plan's own id, revision, health and newest story line, and from its form's stored row the
 * same evidence, span, risk, idea and direction it had before it was followed, where that direction started and where the
 * plan came from. `row` null (a plan followed before rows were stored): those fields are null, and its risk reads "Not known yet";
 * it says no time span and does say its next check. The next
 * check it names is the plan's own (`plan.nextCheck.date`), which moves as the plan is checked; the stored row's is the
 * day the form set. An ended plan is checked no more, so its row names no next check and has no check day, and it has no
 * time span: its own line says when it ended. Its test's own date and the company's own report still stand.
 * `checkOf` (beta task 3.3, the update panel): the panel's own rule for the row's "last check" state, handed by the
 * route through the tab's read; the row then holds `check`, and without it holds no such field.
 * `plainTest` (plain plan ideas, Part B, dark): as chooseRowOf's, from the plan's own copy of its plain lines.
 */
export function followedRowOf({ plan, row, nowMs, todayEt, checkOf = null, plainTest = null }) {
  const last = Array.isArray(plan.story) && plan.story.length > 0 ? plan.story.at(-1) : null;
  const state = hasText(plan.health?.state) && Object.hasOwn(ROW.health, plan.health.state) ? plan.health.state : null;
  const leavesMs = planLeavesMsOf(plan);
  const endedDay = ROW.dayOf(endedDayOf(plan), todayEt);
  const over = plan.status === 'ended';
  const check = over ? null : isDay(plan.nextCheck?.date) ? plan.nextCheck.date : row?.nextCheck ?? null;
  const stored = row ? rowViewOf(row, { todayEt, check, followed: true, ended: over }) : {
    lead: ROW_LEAD, symbol: plan.choice?.symbol ?? null, name: hasText(plan.choice?.name) ? plan.choice.name : null,
    idea: null, direction: null, startedFrom: null, cameFrom: null, sells: null, evidence: null, span: null, risk: riskViewOf(null), test: null, answerBy: null,
    checkDay: ahead(check, todayEt), checkLine: checkLineOf(check, todayEt), archetype: null,
  };
  return {
    kind: 'followed', planId: plan.planId, rev: plan.rev, ...stored,
    leaves: leavesMs === null ? null : ROW.dayOf(etDateOf(new Date(leavesMs).toISOString()), todayEt),
    isNew: row ? nowMs - Date.parse(row.at) < ROW_NEW_MS : false,
    health: state ? { state, words: ROW.health[state] } : null,
    lastLine: hasText(last?.text) ? { day: ROW.dayOf(last.day, todayEt), text: last.text } : null,
    ended: endedDay === null ? null : plan.ended.by === 'player' ? ROW.stoppedLineOf({ day: endedDay }) : ROW.endedLineOf({ day: endedDay }),
    ...(typeof checkOf === 'function' ? { check: checkOf(plan, { todayEt }) } : {}),
    ...(plainTest ? { plainTest } : {}),
  };
}
