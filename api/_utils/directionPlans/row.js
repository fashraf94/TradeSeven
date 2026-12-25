// api/_utils/directionPlans/row.js
//
// A ROW OF THE BOARD, AS A RULE (plans from a direction, session 2; the rulings of 22 Dec 2026, section 7, and the
// screens' contract v1.1, section 3). Two halves, both pure: no clock of its own, no store, no network.
//
//   planRowOf     THE STORED ROW. Worked out once, when a research form finishes complete, from the form, its research
//                 record's findings and the last stored night's facts, and stored on the form's session (`planRow`) in
//                 the same transaction as the finishing step. It is never written again: a followed row reads it by id,
//                 also after seven days. It holds facts and codes, never a ready line, so a reworded line reaches every
//                 row at its next read.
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
/** Risk's word by thirds of the list rank (0 to 100): up to a third calm, up to two thirds average, above jumpy. */
export const RISK_THIRDS = Object.freeze(['calm', 'average', 'jumpy']);
const THIRD = 100 / 3;

const hasText = (v) => typeof v === 'string' && v.length > 0;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(`${d}T12:00:00Z`));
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
/** The chosen stock's own next report after `day` (never a peer's, never the next check's date), or null. */
const ownReportOf = (form, day) => (isDay(day) ? ownReportsOf(form).find((d) => d > day) ?? null : null);

/**
 * The span (rulings answer 12): to the date in the test, else to the chosen stock's own next report when it is known,
 * else there is none. A plan does not end at its next check, so the check gives no span. `day`: the Eastern day the
 * form finished.
 */
export function spanOf(form, day) {
  const test = testDateOf(form, day);
  const end = test ?? ownReportOf(form, day);
  if (end === null) return { end: null, from: null, days: null, group: 'none' };
  return { end, from: test ? 'wrong_if_date' : 'next_report', days: daysBetween(day, end), group: end <= monthsAfter(day, SPAN_MEDIUM_MONTHS) ? 'medium' : 'longer' };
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
 * section 8 worked it out): yes when one is listed from the day the form finished (that day included: a report that
 * very day is inside the span, though it is no end date) to the span's end; no when the span ends inside the
 * sessions the form read ahead and none is listed; otherwise not known, with why: the plan has no end date
 * (`no_end_date`), the report dates could not be read (`read_failed`), or the span runs past what was read
 * (`past_what_was_read`). For code: no line of this build says it.
 * @returns {{ inSpan: boolean|null, why: string|null }}
 */
export function reportInSpanOf(form, span, day) {
  if (!isDay(span?.end) || !isDay(day)) return { inSpan: null, why: 'no_end_date' };
  if (ownReportsOf(form).some((d) => d >= day && d <= span.end)) return { inSpan: true, why: null };
  if (form?.fields?.nextCheck?.earningsRead !== 'ok') return { inSpan: null, why: 'read_failed' };
  const readTo = sessionAfter(day, FORM_EARNINGS_LOOKAHEAD_SESSIONS);
  return readTo !== null && span.end <= readTo ? { inSpan: false, why: null } : { inSpan: null, why: 'past_what_was_read' };
}

/** One sentence on what the company sells and who buys it: the chosen candidate's `sells` line, else the form's question. */
export function ideaOf(form) {
  const chosen = (Array.isArray(form?.candidates) ? form.candidates : []).find((c) => c?.symbol === form?.choice?.symbol);
  if (hasText(chosen?.sells)) return chosen.sells;
  return hasText(form?.fields?.question?.text) ? form.fields.question.text : null;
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
 * `startedFrom`: where the run's direction started, as its session keeps it (startedFrom.js); a row without one has no such field.
 */
export function planRowOf({ form, findings, urls, night = null, nowIso, startedFrom = null }) {
  if (form?.state !== 'complete' || !hasText(form.choice?.symbol)) return null;
  const day = typeof nowIso === 'string' ? etDateOf(nowIso) : null;
  if (!isDay(day)) return null;
  const w = form.fields?.wrongIf ?? {};
  const span = spanOf(form, day);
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
    evidence: evidenceOf({ form, findings, urls, finishedDay: day }),
    span,
    test: { line: hasText(w.text) ? w.text : null, check: hasText(w.check) ? w.check : null, percent: w.check === 'price' && Number.isFinite(w.value?.percent) ? w.value.percent : null },
    answerBy: answerByOf(form, day),
    nextCheck: isDay(form.fields?.nextCheck?.date) ? form.fields.nextCheck.date : null,
    // the usual daily move and its rank, and whether a report falls inside the span (ruling 9 keeps the three together)
    risk: { ...riskOf(night ?? {}), report: reportInSpanOf(form, span, day) },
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

function spanViewOf(row, todayEt, check) {
  const group = SPAN_GROUPS.includes(row.span?.group) ? row.span.group : 'none';
  if (group === 'none') return { group, words: ROW.spanNoneLineOf({ nextCheck: ROW.dayOf(ahead(check, todayEt), todayEt) }) };
  return { group, words: ROW.span[group] };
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

/** The line under the test: the test's own date; else this company's next report while it is ahead; else the next check while it is ahead. */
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
 * The fields a row of either kind takes from its stored row, in the screen's words. `todayEt`: the Eastern day of the
 * read. `check`: the next check's day when the row's own is not the one to say (a followed plan's). `checkDay` is that
 * day itself (YYYY-MM-DD), or null once it has passed: the screen says it in words of its own and compares no dates.
 */
export function rowViewOf(row, { todayEt, check = row.nextCheck }) {
  return {
    lead: ROW_LEAD,
    symbol: row.symbol,
    name: hasText(row.name) ? row.name : null,
    idea: hasText(row.idea) ? row.idea : null,
    direction: hasText(row.direction) ? row.direction : null,
    startedFrom: startedFromOf(row.startedFrom),
    evidence: evidenceViewOf(row.evidence),
    span: spanViewOf(row, todayEt, check),
    risk: riskViewOf(row.risk),
    test: hasText(row.test?.line) ? { line: row.test.line, percent: Number.isFinite(row.test.percent) ? row.test.percent : null } : null,
    answerBy: answerByViewOf(row.answerBy, todayEt, check),
    checkDay: ahead(check, todayEt),
    archetype: null,
  };
}

/** When a finished form's row leaves the board. */
export const rowLeavesMsOf = (row) => Date.parse(row.at) + ROW_KEEP_MS;

/** A finished form nobody followed yet: a row to choose from, until seven days after it finished. */
export function chooseRowOf({ sessionId, row, nowMs, todayEt }) {
  return {
    kind: 'choose', sessionId, ...rowViewOf(row, { todayEt }),
    leaves: ROW.dayOf(etDateOf(new Date(rowLeavesMsOf(row)).toISOString()), todayEt),
    isNew: nowMs - Date.parse(row.at) < ROW_NEW_MS,
    ended: null,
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
 * same evidence, span, risk, idea and direction it had before it was followed, and where that direction started. `row`
 * null (a plan followed before rows were stored): those fields are null, and its risk reads "Not known yet". The next
 * check it names is the plan's own (`plan.nextCheck.date`), which moves as the plan is checked; the stored row's is the
 * day the form set. An ended plan is checked no more, so its row names no next check and has no check day; its test's own
 * date and the company's own report still stand.
 * `checkOf` (beta task 3.3, the update panel): the panel's own rule for the row's "last check" state, handed by the
 * route through the tab's read; the row then holds `check`, and without it holds no such field.
 */
export function followedRowOf({ plan, row, nowMs, todayEt, checkOf = null }) {
  const last = Array.isArray(plan.story) && plan.story.length > 0 ? plan.story.at(-1) : null;
  const state = hasText(plan.health?.state) && Object.hasOwn(ROW.health, plan.health.state) ? plan.health.state : null;
  const leavesMs = planLeavesMsOf(plan);
  const endedDay = ROW.dayOf(endedDayOf(plan), todayEt);
  const check = plan.status === 'ended' ? null : isDay(plan.nextCheck?.date) ? plan.nextCheck.date : row?.nextCheck ?? null;
  const stored = row ? rowViewOf(row, { todayEt, check }) : {
    lead: ROW_LEAD, symbol: plan.choice?.symbol ?? null, name: hasText(plan.choice?.name) ? plan.choice.name : null,
    idea: null, direction: null, startedFrom: null, evidence: null, span: null, risk: riskViewOf(null), test: null, answerBy: null,
    checkDay: ahead(check, todayEt), archetype: null,
  };
  return {
    kind: 'followed', planId: plan.planId, rev: plan.rev, ...stored,
    leaves: leavesMs === null ? null : ROW.dayOf(etDateOf(new Date(leavesMs).toISOString()), todayEt),
    isNew: row ? nowMs - Date.parse(row.at) < ROW_NEW_MS : false,
    health: state ? { state, words: ROW.health[state] } : null,
    lastLine: hasText(last?.text) ? { day: ROW.dayOf(last.day, todayEt), text: last.text } : null,
    ended: endedDay === null ? null : plan.ended.by === 'player' ? ROW.stoppedLineOf({ day: endedDay }) : ROW.endedLineOf({ day: endedDay }),
    ...(typeof checkOf === 'function' ? { check: checkOf(plan, { todayEt }) } : {}),
  };
}
