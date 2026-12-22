// api/_utils/setupScan/summary.js
//
// Beta task 5.2, session 3 — A NIGHT'S SUMMARY, counts only, pure: no stock is named, and no setup is judged here. What the
// job stores beside a night's rows and cases, and what the founder's count line prints.
//
// IT COUNTS THE NIGHT, NOT THE RUN: a night one run left half written and the next completed is counted whole, so its
// summary is the one a single run would have stored, but for the times.

import { ANSWERS } from './constants.js';
import { SERIES_SCHEMA_VERSION } from './series.js';

/** A case whose entry price is no further above its stop than this share of the stop is counted (ruling 12). */
export const ENTRY_NEAR_STOP = 0.005;

/** value → how many, the values in order, so the same night always gives the same text. */
const countBy = (list, of) => {
  const out = {};
  for (const key of list.map(of).sort()) out[key] = (out[key] ?? 0) + 1;
  return out;
};

/** The session an ending came in on: its sale's, or the one it broke on. */
const endedOn = (ending) => ending.sale?.session ?? ending.session;

/** Does the entry price sit on the stop, or almost? */
export const entryNearStop = (kase) => (kase.fillCheck.price - kase.levels.stop) <= ENTRY_NEAR_STOP * kase.levels.stop;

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
 * @param {{ handed: number, listed: number }} a.stocks how many were handed to the plan, and how many of them are on the list
 * @param {{ rows: number, cases: number, fillChecks: number, endings: number }} a.alreadyHeld second writes that were refused
 * @param {{ planMs: number, writeMs: number }} a.took
 */
export function summaryOf({ family, night, versions, at, held, plan, stocks, alreadyHeld, took }) {
  const rows = [...held.rows.values()];
  const cases = [...held.cases.values()];
  const now = { fillChecks: new Set(plan.fillChecks.map((f) => f.id)), endings: new Set(plan.endings.map((e) => e.id)) };
  const checked = cases.filter((c) => c.fillCheck !== null && (now.fillChecks.has(c.id) || c.fillCheck.session === night));
  const ended = cases.filter((c) => c.ending !== null && (now.endings.has(c.id) || endedOn(c.ending) === night));
  const passed = checked.filter((c) => c.followed);
  const answered = (answer) => rows.filter((r) => r.answer === answer);
  return {
    ...headOf({ family, night, status: 'finished', versions, at }),
    waitingFor: null,
    // some rows of a night finished on a later morning than it began were on time and some not: one late row marks the night
    reconstruction: rows.some((r) => r.reconstruction),
    stocks: { handed: stocks.handed, listed: stocks.listed, leftTheList: stocks.handed - stocks.listed },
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
