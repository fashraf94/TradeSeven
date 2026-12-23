// api/_utils/setupScan/summary.js
//
// Beta task 5.2, session 3 — A NIGHT'S SUMMARY, counts only, pure: no stock is named, and no setup is judged here. What the
// job stores beside a night's rows and cases, and what the founder's count line prints.
//
// IT COUNTS THE NIGHT, NOT THE RUN: a night one run left half written and the next completed is counted whole, so its
// summary is the one a single run would have stored, but for the times, the second writes refused, and one thing no
// later run can see: a fill check or an ending of an EARLIER session (its case was refused on that night) that the run cut
// off had added.

import { ANSWERS } from './constants.js';
import { stateOf } from './case.js';
import { SERIES_SCHEMA_VERSION, reconstructionOf } from './series.js';

/** A case whose entry price is no further above its stop than this share of the stop is counted (ruling 12). */
export const ENTRY_NEAR_STOP = 0.005;
/** Far below a cent on any price: a price exactly on that line is counted however its division rounds. */
const ROUNDING = 1e-9;

/** value → how many, the values in order, so the same night always gives the same text. */
const countBy = (list, of) => {
  const out = {};
  for (const key of list.map(of).sort()) out[key] = (out[key] ?? 0) + 1;
  return out;
};

/** The session an ending came in on: its sale's, or the one it broke on. */
export const endedOn = (ending) => ending.sale?.session ?? ending.session;

/** Does the entry price sit on the stop, or almost? */
export const entryNearStop = (kase) => (kase.fillCheck.price - kase.levels.stop) / kase.levels.stop <= ENTRY_NEAR_STOP + ROUNDING;

/** What the plan of a waiting night waits for, by kind (night.js names the nights; this says what each lacks), or null. */
export function waitsOf({ waitingFor, waitingForFacts }, nights) {
  if (waitingFor.length === 0 && !waitingForFacts) return null;
  const complete = (d) => nights.get(d)?.status === 'complete';
  return { nightsNotComplete: waitingFor.filter((d) => !complete(d)), splitAnswersMissing: waitingFor.filter(complete), facts: waitingForFacts };
}

const headOf = ({ family, night, status, versions, at }) => ({ schemaVersion: SERIES_SCHEMA_VERSION, family, night, status, versions, at });

/** The summary of a night that waits: nothing was written for it but this. */
export function waitingSummaryOf({ family, night, versions, at, waits, waiting }) {
  return { ...headOf({ family, night, status: 'waiting', versions, at }), waitingFor: { ...waits, since: waiting.since, mornings: waiting.mornings } };
}

/**
 * The summary of a finished night.
 * @param {object} a
 * @param {{ rows: Map<string, object>, cases: Map<string, object> }} a.held the night's rows and the stocks' cases, all as now held
 * @param {{ refused: object[], fillChecks: object[], endings: object[], notHanded: string[] }} a.plan the run's plan of the night
 * @param {ReadonlySet<string>} a.listed the stocks of the list, every one of them handed to the plan
 * @param {{ rows: number, cases: number, fillChecks: number, endings: number }} a.alreadyHeld second writes that were refused
 * @param {{ readMs: number, planMs: number, writeMs: number }} a.took the time of the run that finished the night
 */
export function summaryOf({ family, night, versions, at, held, plan, listed, alreadyHeld, took }) {
  const rows = [...held.rows.values()];
  const cases = [...held.cases.values()];
  const now = { fillChecks: new Set(plan.fillChecks.map((f) => f.id)), endings: new Set(plan.endings.map((e) => e.id)) };
  const checked = cases.filter((c) => c.fillCheck !== null && (now.fillChecks.has(c.id) || c.fillCheck.session === night));
  const ended = cases.filter((c) => c.ending !== null && (now.endings.has(c.id) || endedOn(c.ending) === night));
  const passed = checked.filter((c) => c.followed);
  // the stocks that left the list and were handed in: something of theirs was unfinished when the night began
  const missed = new Set(plan.notHanded.map((id) => (held.cases.get(id) ?? held.rows.get(id)).symbol));
  const touched = [...checked, ...ended, ...cases.filter((c) => c.signalSession === night || ['awaiting_fill_check', 'open'].includes(stateOf(c)))];
  const left = new Set(touched.map((c) => c.symbol).filter((s) => !listed.has(s) && !missed.has(s))).size;
  const answered = (answer) => rows.filter((r) => r.answer === answer);
  return {
    ...headOf({ family, night, status: 'finished', versions, at }),
    waitingFor: null,
    // finished on a later morning than its first: any part of it may then be late, and each row and case says so of itself
    reconstruction: reconstructionOf(night, at),
    stocks: { handed: listed.size + left, listed: listed.size, leftTheList: left },
    rows: { total: rows.length, ...Object.fromEntries(Object.values(ANSWERS).map((a) => [a, answered(a).length])) },
    setupsByPattern: countBy(answered(ANSWERS.setup), (r) => r.pattern),
    notJudgedByReason: countBy(answered(ANSWERS.notJudged), (r) => r.why),
    casesMade: cases.filter((c) => c.signalSession === night).length,
    fillChecks: { total: checked.length, ...countBy(checked, (c) => c.fillCheck.result) },
    entriesNearStop: passed.filter(entryNearStop).length,
    endings: { total: ended.length, ...countBy(ended, (c) => c.ending.kind) },
    refusedByReason: countBy(plan.refused, (r) => r.why),
    notHanded: plan.notHanded.length,
    alreadyHeld: { ...alreadyHeld },
    took: { ...took },
  };
}
