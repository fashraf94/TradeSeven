// api/_utils/planChecks/night.js
//
// Beta task 3.2, session 2 (the go of 23 Dec 2026, section 5) — ONE NIGHT'S CHECKS, COUNTED. Pure: the night's stored
// checks and the plans still woken are handed in; counts and codes come out. scripts/plan-check-night.mjs prints the
// whole of it and scripts/plan-wake-night.mjs prints one line of it.
//
// NOTHING OF A PLAYER LEAVES THIS FILE: no player, no plan, no stock, no line a player reads, no headline, no model's
// words, no removed text. A count, a code the code itself wrote, a dollar amount, a share. The rows of night.test.js hold
// that with a check whose every text field is planted.

import { latestNightOf } from '../planWakes/model.js';
import { CHECK_NOT_APPLIED_CODES, CHECK_RESULTS, CHECK_RUN_SCHEMA_ID, CHECK_STEPS, CLAIM_STALE_MS, UNREAD_MAX, checkIdOf, hasText, isIsoDay, isObject } from './model.js';

/** The job's schedule (vercel.json), UTC: every five minutes of the 13:00 hour, Tuesday to Saturday. */
export const CHECK_RUN_SCHEDULE = Object.freeze({ everyMinutes: 5, hour: 13, days: Object.freeze([2, 3, 4, 5, 6]), runs: 12 });

/**
 * Is a run of the job still to come that would check this night? The next scheduled run after `nowMs` decides: it checks
 * the latest completed night at its own time, which is this night or a later one.
 */
export function checkRunLeftFor(night, nowMs) {
  const day0 = Date.UTC(new Date(nowMs).getUTCFullYear(), new Date(nowMs).getUTCMonth(), new Date(nowMs).getUTCDate());
  for (let d = 0; d < 8; d += 1) {
    const day = day0 + d * 86_400_000;
    if (!CHECK_RUN_SCHEDULE.days.includes(new Date(day).getUTCDay())) continue;
    for (let r = 0; r < CHECK_RUN_SCHEDULE.runs; r += 1) {
      const at = day + CHECK_RUN_SCHEDULE.hour * 3_600_000 + r * CHECK_RUN_SCHEDULE.everyMinutes * 60_000;
      if (at <= nowMs) continue;
      const latest = latestNightOf(at);
      return latest.ok === true && latest.night === night;
    }
  }
  return false;
}

const bump = (o, k, by = 1) => { o[k] = (o[k] ?? 0) + by; };
const listOf = (v) => (Array.isArray(v) ? v : []);
/** A code the code wrote: letters, digits and a few marks. Anything else is counted as `other`, never printed. */
const codeOf = (v) => (typeof v === 'string' && /^[a-z0-9_:./-]{1,60}$/i.test(v) ? v : 'other');

/**
 * @param {object} p
 *   night    the session (YYYY-MM-DD)
 *   checks   the night's stored checks (store.js readNightChecks), whole
 *   woken    planWakes/reader.js readWokenPlans' answer for the night, read now: the plans whose wakes are still open
 *            (a finished check closed its plan's), or null when it was not read
 *   nowMs    the clock, for a claim's age
 * @returns {object} the night's counts (see the fields below)
 */
export function nightChecksOf({ night, checks, woken = null, nowMs }) {
  if (!isIsoDay(night)) throw new TypeError('nightChecksOf needs the night');
  const s = {
    night, stored: 0, unreadable: 0, running: 0, runningStale: 0, done: 0, applied: 0,
    notApplied: {}, results: Object.fromEntries(CHECK_RESULTS.map((r) => [r, 0])), wokenBy: {},
    paidNothing: 0, paidSteps: 0, stepsCalled: { one: 0, two: 0 }, searches: 0, items: 0,
    costUsd: 0, costUnknownSteps: 0, lostCalls: 0, settleRefused: {}, reservationsRefused: {}, stepsFailed: {},
    gapReasons: {}, gaps: {}, updates: 0, updatesNotSent: {}, noLineWithItems: 0,
    unreadFull: 0, unreadDropped: 0, headlinesStored: 0, headlinesNoPublication: 0, itemsShownNoPublication: 0, newsCut: 0,
    lateWakes: {}, lateMoveWakes: 0, takenOver: 0, plansEnded: 0, dateNotMoved: 0, eventGaps: 0, sheetNotStored: {},
    countedFromStockAlone: 0, pricesNotRead: 0, wakesRefused: 0, movesOfRecord: 0,
    woken: null,
  };
  const byId = new Map();
  for (const doc of listOf(checks)) {
    s.stored += 1;
    if (!isObject(doc) || doc.schema !== CHECK_RUN_SCHEMA_ID || doc.night !== night || !hasText(doc.checkId)) { s.unreadable += 1; continue; }
    byId.set(doc.checkId, doc);
    s.takenOver += Number.isSafeInteger(doc.takenOver) ? doc.takenOver : 0;
    for (const w of listOf(doc.lateWakes)) {
      bump(s.lateWakes, codeOf(w?.reason));
      if (w?.reason === 'unusual_move') s.lateMoveWakes += 1;
    }
    // the money of a step is the document's own, whether or not the check was applied
    for (const step of CHECK_STEPS) {
      const st = doc.steps?.[step];
      if (!isObject(st)) continue;
      if (st.lost === true) s.lostCalls += 1;
      if (st.costUnknown === true) s.costUnknownSteps += 1;
      if (st.state === 'settled' && st.ledger !== 'ok') bump(s.settleRefused, codeOf(st.ledger));
    }
    if (doc.state === 'running') {
      s.running += 1;
      const claimed = Date.parse(doc.claim?.at);
      if (!Number.isFinite(claimed) || nowMs - claimed >= CLAIM_STALE_MS) s.runningStale += 1;
      continue;
    }
    if (doc.state !== 'done') { s.unreadable += 1; continue; }
    s.done += 1;
    if (doc.applied !== true) { bump(s.notApplied, CHECK_NOT_APPLIED_CODES.includes(doc.notApplied) ? doc.notApplied : 'other'); continue; }
    s.applied += 1;
    const record = isObject(doc.record) ? doc.record : {};
    if (CHECK_RESULTS.includes(doc.result)) s.results[doc.result] += 1; else bump(s.results, 'other');
    for (const reason of listOf(record.wokenBy)) bump(s.wokenBy, codeOf(reason));
    const paidSteps = Number.isSafeInteger(doc.paidSteps) ? doc.paidSteps : 0;
    s.paidSteps += paidSteps;
    if (paidSteps === 0) s.paidNothing += 1;
    s.costUsd += Number.isFinite(doc.costUsd) ? doc.costUsd : 0;
    s.items += listOf(record.items).length;
    for (const p of listOf(record.paid)) {
      if (p?.called === true && CHECK_STEPS.includes(p.step)) s.stepsCalled[p.step] += 1;
      if (p?.searched === true && p.called === true) s.searches += 1;
      if (hasText(p?.refusedReservation)) bump(s.reservationsRefused, codeOf(p.refusedReservation));
      if (hasText(p?.failed)) bump(s.stepsFailed, codeOf(p.failed));
    }
    if (doc.result === 'data_gap') bump(s.gapReasons, codeOf(doc.reason));
    for (const g of listOf(record.gaps)) bump(s.gaps, hasText(g?.why) ? `${codeOf(g.code)}:${codeOf(g.why)}` : codeOf(g?.code));
    if (hasText(doc.updateId)) s.updates += 1; else bump(s.updatesNotSent, codeOf(doc.updateNotSent));
    if (doc.updateNotSent === 'no_line_with_items') s.noLineWithItems += 1;
    if (Object.keys(isObject(record.carry?.unread) ? record.carry.unread : {}).length >= UNREAD_MAX) s.unreadFull += 1;
    if (listOf(record.decisions).some((d) => d?.step === 'unread' && d.code === 'oldest_dropped')) s.unreadDropped += 1;
    const headlines = listOf(record.inputs?.news?.items);
    s.headlinesStored += headlines.length;
    s.headlinesNoPublication += headlines.filter((i) => !hasText(i?.source)).length;
    s.itemsShownNoPublication += listOf(record.items).filter((i) => i?.kind !== 'report' && i?.kind !== 'move' && !hasText(i?.publication)).length;
    if (record.inputs?.news?.cut === true) s.newsCut += 1;
    if (doc.planEnded === true) s.plansEnded += 1;
    else if (doc.nextCheckMoved === false) s.dateNotMoved += 1;
    if (doc.eventGap === true) s.eventGaps += 1;
    if (doc.sheet?.ok !== true) bump(s.sheetNotStored, codeOf(doc.sheet?.code ?? 'not_stored'));
    if (doc.counted?.from === 'stock_alone') s.countedFromStockAlone += 1;
    if (record.inputs?.prices?.state !== 'read') s.pricesNotRead += 1;
    s.wakesRefused += listOf(doc.wakesRefused).length;
    s.movesOfRecord += listOf(record.wokenMoves).length;
  }
  if (isObject(woken) && woken.ok === true) {
    // a plan whose wakes are still open: by what its check of the night is, if it has one
    const left = { plans: 0, notStarted: 0, running: 0, notApplied: 0, appliedSince: 0, late: 0, wakesUnreadable: listOf(woken.unreadable).length };
    for (const p of listOf(woken.plans)) {
      left.plans += 1;
      if (p.late === true) left.late += 1;
      const doc = byId.get(checkIdOf({ planId: p.planId, night }));
      if (doc === undefined) left.notStarted += 1;
      else if (doc.state === 'running') left.running += 1;
      else if (doc.applied === true) left.appliedSince += 1;
      else left.notApplied += 1;
    }
    s.woken = left;
  }
  return s;
}

const n = (x) => (typeof x === 'number' && Number.isFinite(x) ? x.toLocaleString('en-US') : '?');
const usd = (x) => `$${(Number.isFinite(x) ? x : 0).toFixed(4)}`;
const sum = (o) => Object.values(o ?? {}).reduce((a, b) => a + (typeof b === 'number' ? b : 0), 0);
const parts = (o) => {
  const list = Object.entries(o ?? {}).filter(([, v]) => v > 0).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k} ${n(v)}`);
  return list.length > 0 ? list.join(', ') : 'none';
};
const share = (a, b) => (b > 0 ? `${Math.round((a / b) * 100)}%` : 'no check yet');
const per = (a, b) => (b > 0 ? (a / b).toFixed(2) : '?');

/** What a person should look at, from the counts. `runLeft`: a run of the job is still to come this morning. */
export function checkLooksOf(s, { runLeft = false } = {}) {
  const later = runLeft ? 'the next run, five minutes later, takes them up' : 'the next morning\'s run takes them up; none is paid twice';
  const w = s.woken;
  return [
    ...(s.unreadable > 0 ? [`stored checks that cannot be read: ${n(s.unreadable)}`] : []),
    ...(s.runningStale > 0 ? [`checks a run left unfinished: ${n(s.runningStale)} (${later}; a paid call that was lost is not made again)`] : []),
    ...(w !== null && w.notStarted > 0 ? [`woken plans no check was started for: ${n(w.notStarted)} (not reached in the run's time, or the player is no longer admitted; their wakes stay open: ${later})`] : []),
    ...(w !== null && w.notApplied > 0 ? [`woken plans whose check of the night was not applied: ${n(w.notApplied)} (their wakes stay open for the next night's check)`] : []),
    ...(w === null ? ['the plans still woken were not read, so "not reached" is not known for this night'] : []),
    ...(w !== null && w.wakesUnreadable > 0 ? [`stored wakes that cannot be used: ${n(w.wakesUnreadable)}`] : []),
    ...(sum(s.notApplied) > 0 ? [`checks not applied: ${parts(s.notApplied)}`] : []),
    ...(s.lostCalls > 0 ? [`paid calls lost in a crash: ${n(s.lostCalls)} (each settled at the amount set aside; none was made again)`] : []),
    ...(s.costUnknownSteps - s.lostCalls > 0 ? [`paid steps whose cost was not reported: ${n(s.costUnknownSteps - s.lostCalls)} (charged at the amount set aside)`] : []),
    ...(sum(s.settleRefused) > 0 ? [`settlements the ledger refused: ${parts(s.settleRefused)}`] : []),
    ...(s.noLineWithItems > 0 ? [`checks that had items and no line (no update sent): ${n(s.noLineWithItems)}`] : []),
    ...(s.unreadFull > 0 || s.unreadDropped > 0 ? [`full "unread" lists (${UNREAD_MAX} things): ${n(s.unreadFull)}; lists that dropped their oldest: ${n(s.unreadDropped)}`] : []),
    ...(s.lateMoveWakes > 0 ? [`move wakes closed without a check of their own (made after the night's check ran): ${n(s.lateMoveWakes)}`] : []),
    ...(s.dateNotMoved > 0 ? [`checks that could not move the next check date (the calendar ran out): ${n(s.dateNotMoved)}`] : []),
    ...(s.eventGaps > 0 ? [`checks whose event entry was not written (counted as a gap on the form): ${n(s.eventGaps)}`] : []),
    ...(s.takenOver > 0 ? [`checks taken over from an earlier run: ${n(s.takenOver)}`] : []),
    ...(s.pricesNotRead > 0 ? [`checks whose stored prices were not read: ${n(s.pricesNotRead)}`] : []),
  ];
}

/** The night's checks as printed lines (pure). */
export function checkLinesOf(s, { runLeft = false } = {}) {
  const w = s.woken;
  const look = checkLooksOf(s, { runLeft });
  return [
    `the check on a followed plan: the night of ${s.night}`,
    `checks      stored ${n(s.stored)}: applied ${n(s.applied)}, not applied ${n(sum(s.notApplied))}, still running ${n(s.running)}`,
    `results     ${CHECK_RESULTS.map((r) => `${r} ${n(s.results[r])}`).join(', ')}${s.results.other > 0 ? `, other ${n(s.results.other)}` : ''}; plans ended by code ${n(s.plansEnded)}`,
    `woken by    ${parts(s.wokenBy)} (a check with two reasons counts under each); moves of record ${n(s.movesOfRecord)}`,
    `paid        nothing ${n(s.paidNothing)} of ${n(s.applied)} (${share(s.paidNothing, s.applied)}); paid steps ${n(s.paidSteps)} (first ${n(s.stepsCalled.one)}, second ${n(s.stepsCalled.two)}, searches ${n(s.searches)}), ${per(s.paidSteps, s.applied)} a check; cost known ${usd(s.costUsd)}; refused by the ledger: ${parts(s.reservationsRefused)}; steps that failed: ${parts(s.stepsFailed)}`,
    `gaps        results that are a gap, by reason: ${parts(s.gapReasons)}; every gap met: ${parts(s.gaps)}`,
    `updates     written ${n(s.updates)}, not sent: ${parts(s.updatesNotSent)}; items ${n(s.items)}, ${per(s.items, s.applied)} a check`,
    `headlines   stored ${n(s.headlinesStored)}, with no publication ${n(s.headlinesNoPublication)}; shown with no publication ${n(s.itemsShownNoPublication)}; news reads cut at the vendor's limit ${n(s.newsCut)}`,
    `wakes       closed without a check of their own: ${parts(s.lateWakes)}; closed or withdrawn while a check ran ${n(s.wakesRefused)}`,
    `left woken  ${w === null ? 'not read' : `${n(w.plans)} plans: no check started ${n(w.notStarted)}, check still running ${n(w.running)}, check not applied ${n(w.notApplied)}, woken again since their check ${n(w.appliedSince)}`}`,
    `other       fact sheet not stored: ${parts(s.sheetNotStored)}; counted the stock alone ${n(s.countedFromStockAlone)}`,
    ...(look.length > 0 ? look.map((l) => `LOOK AT     ${l}`) : ['LOOK AT     nothing']),
  ];
}

/** The one line the wake job's night script prints of the night's checks. */
export function wakeScriptLineOf(s) {
  if (s.stored === 0) return `checks      none stored for the night (the check's own summary: node scripts/plan-check-night.mjs ${s.night})`;
  return `checks      stored ${n(s.stored)}: applied ${n(s.applied)} (${CHECK_RESULTS.filter((r) => s.results[r] > 0).map((r) => `${r} ${n(s.results[r])}`).join(', ') || 'none'}), not applied ${n(sum(s.notApplied))}, still running ${n(s.running)}; paid nothing ${n(s.paidNothing)} of ${n(s.applied)}; more: node scripts/plan-check-night.mjs ${s.night}`;
}
