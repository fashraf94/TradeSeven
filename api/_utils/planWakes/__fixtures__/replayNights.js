// api/_utils/planWakes/__fixtures__/replayNights.js
//
// THE REPLAY'S MADE-UP WORLD (beta task 3.1, session 1, the build prompt's section 3.2 and the go's additions). Made-up
// plans, a made-up earnings table and a made-up peer map, walked night by night over 32 sessions from Mon 16 Nov to Thu
// 31 Dec 2026: two holidays (Thanksgiving 26 Nov, Christmas 25 Dec), two half days (27 Nov, 24 Dec) and every weekend
// between. EVERY EXPECTED WAKE BELOW IS WRITTEN BY HAND, never computed by the code under test. The replay plays task
// 3.2's part after each night (it answers the woken plans and moves their check date through nextCheckAfterCheck, the
// one function 3.2 will call), so the expected nights follow the five-session interval of ruling R-8 by hand:
// a check on session i moves the next check to session i+5, or to an earlier report date of a counted symbol.
//
// Session numbers, as the expectations use them (counted by hand from the calendar; the replay asserts the list):
//    0 Mon 16 Nov   1 Tue 17   2 Wed 18   3 Thu 19   4 Fri 20
//    5 Mon 23 Nov   6 Tue 24   7 Wed 25   (Thu 26 Thanksgiving)   8 Fri 27 (half day)
//    9 Mon 30 Nov  10 Tue 1 Dec  11 Wed 2  12 Thu 3   13 Fri 4
//   14 Mon 7 Dec   15 Tue 8   16 Wed 9   17 Thu 10   18 Fri 11
//   19 Mon 14 Dec  20 Tue 15  21 Wed 16  22 Thu 17   23 Fri 18
//   24 Mon 21 Dec  25 Tue 22  26 Wed 23  27 Thu 24 (half day)   (Fri 25 Christmas)
//   28 Mon 28 Dec  29 Tue 29  30 Wed 30  31 Thu 31   (Fri 1 Jan 2027 New Year's Day)
//   then 32 Mon 4 Jan 2027, 33 Tue 5, 34 Wed 6, 35 Thu 7, 36 Fri 8 ...

export const SESSIONS = Object.freeze([
  '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20',
  '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-27',
  '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04',
  '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
  '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18',
  '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24',
  '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31',
]);

/** A whole quarter of sessions for the cost measure (63, Mon 16 Nov 2026 to Wed 17 Feb 2027), by hand: MLK Day 18 Jan and Presidents' Day 15 Feb are closed. */
export const QUARTER_SESSIONS = Object.freeze([
  ...SESSIONS,
  '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08',
  '2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15',
  '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22',
  '2027-01-25', '2027-01-26', '2027-01-27', '2027-01-28', '2027-01-29',
  '2027-02-01', '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05',
  '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12',
  '2027-02-16', '2027-02-17',
]);

export const HOLIDAYS_CROSSED = Object.freeze(['2026-11-26', '2026-12-25']);
export const HALF_DAYS_CROSSED = Object.freeze(['2026-11-27', '2026-12-24']);

// ── the plans (made up; the fields the rules read, as ideaPlans/model.js stores them) ──────────────────────────────────

const research = (items) => ({ fields: { peers: { items, dropped: [] } } });
const mapItem = (symbol, linkId, otherLinkIds = []) => ({ symbol, from: 'map', linkId, otherLinkIds, research: null });
const researchItem = (symbol) => ({ symbol, from: 'research', findingId: `f_${symbol}` });
const mapKnown = (symbol, linkId) => ({ kind: 'peer', symbol, source: { from: 'map', linkId } });
// made on Fri 13 Nov 2026, the session before night 0, unless a plan says otherwise (the D-10 ruling reads it)
const plan = ({ planId, userId, symbol, date, rule = 'first_check', items = [], known = [], peers, createdAt = '2026-11-13T15:00:00.000Z' }) => ({
  planId, userId, rev: 1, createdAt, status: 'following', choice: { symbol, option: 'follow' },
  nextCheck: { date, rule, what: 'made up', earningsSymbol: rule === 'earnings' ? symbol : null },
  health: { state: 'not_checked', at: null, reason: null }, known,
  research: peers === undefined ? research(items) : peers,
});

export const PLANS = Object.freeze([
  // A: a first check date; no peers, no report
  plan({ planId: 'plan-a', userId: 'u-a', symbol: 'AAA', date: '2026-11-18' }),
  // B: a report date that set the check date (the form's own `earnings` rule)
  plan({ planId: 'plan-b', userId: 'u-b', symbol: 'BBB', date: '2026-12-03', rule: 'earnings' }),
  // C: a peer's report; and a peer on the provisional unknown list (GEF-B: its rows never wake)
  plan({ planId: 'plan-c', userId: 'u-c', symbol: 'CCC', date: '2026-12-01', items: [researchItem('CPX'), researchItem('GEF-B')] }),
  // D: report dates that move earlier (DDD), later (DPA), and disappear (DPB)
  plan({ planId: 'plan-d', userId: 'u-d', symbol: 'DDD', date: '2026-12-04', items: [researchItem('DPA'), researchItem('DPB')] }),
  // E1: a report on the night the read fails (20, 15 Dec): woken late the next night; its date appears on night 18
  plan({ planId: 'plan-e1', userId: 'u-e1', symbol: 'EEE', date: '2026-12-03' }),
  // E2: a check date on the failed night: still woken
  plan({ planId: 'plan-e2', userId: 'u-e2', symbol: 'EEF', date: '2026-12-15' }),
  // F: a check date left unanswered for three nights (4, 5, 6): one open wake that says since when
  plan({ planId: 'plan-f', userId: 'u-f', symbol: 'FFF', date: '2026-11-20' }),
  // G: requests: on a quiet night, on a night already woken, too close together (an invited player's plan)
  plan({ planId: 'plan-g', userId: 'u-g', symbol: 'GGG', date: '2026-11-30' }),
  // H: a plan that ends mid-run, with a heads-up scheduled
  plan({ planId: 'plan-h', userId: 'u-h', symbol: 'HHH', date: '2026-11-19', items: [researchItem('HPX')] }),
  // I: an owner who is no longer admitted from night 10
  plan({ planId: 'plan-i', userId: 'u-i', symbol: 'III', date: '2026-11-23' }),
  // J: a strained plan: checked at the next completed session, across Thanksgiving
  plan({ planId: 'plan-j', userId: 'u-j', symbol: 'JJJ', date: '2026-11-25' }),
  // K: a map peer whose only link expires mid-run (L-K1, 9 Dec): left out from 10 Dec
  plan({ planId: 'plan-k', userId: 'u-k', symbol: 'KKK', date: '2026-12-07', items: [mapItem('KMP', 'L-K1')], known: [mapKnown('KMP', 'L-K1')] }),
  // K2: a map peer kept by a live other link (L-K2 expires, L-K3 lives); a known map peer whose link is gone (KGN)
  plan({ planId: 'plan-k2', userId: 'u-k2', symbol: 'KKL', date: '2026-12-09', items: [mapItem('KMQ', 'L-K2', ['L-K3'])], known: [mapKnown('KMQ', 'L-K2'), mapKnown('KGN', 'L-GONE')] }),
  // L: a report date moved after its wake fired, with a fiscal period: one re-wake, then no more
  plan({ planId: 'plan-l', userId: 'u-l', symbol: 'LLL', date: '2026-12-01' }),
  // M: the same with no fiscal period: one re-wake in any ten sessions
  plan({ planId: 'plan-m', userId: 'u-m', symbol: 'MMM', date: '2026-11-18' }),
  // N: a request open when the plan ends
  plan({ planId: 'plan-n', userId: 'u-n', symbol: 'NNN', date: '2026-12-15' }),
  // P1 to P4: plans the job cannot judge
  plan({ planId: 'plan-p1', userId: 'u-p1', symbol: 'PPA', date: 'soon' }),
  plan({ planId: 'plan-p2', userId: 'u-p2', symbol: 'PPB', date: '2028-03-01' }),
  plan({ planId: 'plan-p3', userId: 'u-p3', symbol: 'PPC', date: '2026-11-17' }),
  plan({ planId: 'plan-p4', userId: 'u-p4', symbol: 'PPD', date: '2026-11-20', peers: { fields: {} } }),
]);

// Plans made mid-run (the founder's ruling D-10 of 21 Dec 2026, asked on time as well as late since the answer of 22 Dec:
// a report's session must be on or after the session the plan was made). Each joins before the night named; its first
// check date is five sessions after the session it was made, by hand.
export const NEW_PLANS = Object.freeze([
  // Q1: made Mon 7 Dec (session 14, 9 AM Central). Its stock reported Thu 3 Dec (12) and its peer Tue 1 Dec (10), both
  // before the plan existed: no late check. Under session 1's rule it was woken on its first night (14) for them.
  { beforeNight: 14, plan: plan({ planId: 'plan-q1', userId: 'u-q1', symbol: 'QQA', date: '2026-12-14', items: [researchItem('QPA')], createdAt: '2026-12-07T15:00:00.000Z' }) },
  // Q2: made on a Saturday (12 Dec, noon Central), after that morning's run: the session it was made is Mon 14 Dec (19).
  // Its stock reported Fri 11 Dec (18). Under session 1's rule it was woken on its first night (19).
  { beforeNight: 19, plan: plan({ planId: 'plan-q2', userId: 'u-q2', symbol: 'QQB', date: '2026-12-18', createdAt: '2026-12-12T18:00:00.000Z' }) },
  // Q3: made Tue 15 Dec (session 20) at 8 PM Central, already 16 Dec by the UTC clock. Its stock reported that same day,
  // on the night the read fails: the report's session is the session the plan was made, so night 21 wakes it late.
  { beforeNight: 20, plan: plan({ planId: 'plan-q3', userId: 'u-q3', symbol: 'QQC', date: '2026-12-22', createdAt: '2026-12-16T02:00:00.000Z' }) },
  // Q4: made Wed 9 Dec at 3 AM Central, before that morning's run for Tue 8 Dec's night (15): the session it was made is
  // Wed 9 Dec (16). Its stock reported Tue 8 Dec, on that very night. Before the answer of 22 Dec it was woken on time.
  { beforeNight: 15, plan: plan({ planId: 'plan-q4', userId: 'u-q4', symbol: 'QQD', date: '2026-12-16', createdAt: '2026-12-09T09:00:00.000Z' }) },
]);

/** The peer map's live record, made up: only the fields its reader's due list reads. */
export const LINKS = Object.freeze([
  { linkId: 'L-K1', expiresOn: '2026-12-09' },
  { linkId: 'L-K2', expiresOn: '2026-12-09' },
  { linkId: 'L-K3', expiresOn: '2027-06-30' },
]);

// ── the vendor's earnings calendar, as it stands on each night (made up) ─────────────────────────────────────────────

const rep = (date, timing = 'AfterMarket', period = '2026-10-31') => ({ date, timing, period });
/** Each symbol's reports as the vendor lists them on night `i` (before any window: the fake vendor applies it). */
export function vendorOn(i) {
  return {
    BBB: [rep('2026-12-03')],
    CPX: [rep('2026-11-19', 'BeforeMarket', '2026-09-30')],
    'GEF-B': [rep('2026-11-27', null, null)],
    DDD: [i < 15 ? rep('2026-12-10') : rep('2026-12-09')],
    DPA: [i < 19 ? rep('2026-12-16', 'BeforeMarket') : rep('2026-12-22', 'BeforeMarket')],
    DPB: i < 27 ? [rep('2026-12-29', 'AfterMarket', '2026-11-30')] : [],
    EEE: i < 18 ? [] : [rep('2026-12-15')],
    HPX: [rep('2026-12-03')],
    KMP: [rep('2026-12-14')],
    KMQ: [rep('2026-12-16')],
    KGN: [rep('2026-12-02')],
    LLL: [i < 16 ? rep('2026-12-08') : i < 18 ? rep('2026-12-10') : rep('2026-12-14')],
    MMM: [i < 5 ? rep('2026-11-20', null, null) : i < 7 ? rep('2026-11-24', null, null) : rep('2026-11-30', null, null)],
    QQA: [rep('2026-12-03')],
    QPA: [rep('2026-12-01', 'BeforeMarket')],
    QQB: [rep('2026-12-11')],
    QQC: [rep('2026-12-15')],
    QQD: [rep('2026-12-08')],
  };
}
/** The night the whole earnings read fails (every batch answers HTTP 503). */
export const FAILED_READ_NIGHTS = Object.freeze([20]);

// ── who is admitted, the requests, the stops, and how the stand-in for task 3.2 answers ─────────────────────────────

/** Each owner's admission on night `i`: the founder's path for all but G's (invited); I's owner is no longer admitted from night 10. */
export function admissionOn(i) {
  const out = {};
  for (const p of [...PLANS, ...NEW_PLANS.map((n) => n.plan)]) out[p.userId] = 'owner';
  out['u-g'] = 'invited';
  if (i >= 10) out['u-i'] = null;
  return out;
}

/** "Check now" requests, each made before night `beforeNight`'s run, with the answer written by hand. */
export const REQUEST_EVENTS = Object.freeze([
  { beforeNight: 2, planId: 'plan-g', uid: 'u-g', requestId: 'req-g1', nowIso: '2026-11-18T15:00:00.000Z', want: { ok: true, session: '2026-11-18' } },
  { beforeNight: 2, planId: 'plan-g', uid: 'u-g', requestId: 'req-g1b', nowIso: '2026-11-18T16:00:00.000Z', want: { ok: false, code: 'check_request_open' } },
  { beforeNight: 2, planId: 'plan-g', uid: 'u-g', requestId: 'req-g1', nowIso: '2026-11-18T17:00:00.000Z', want: { ok: true, replay: true, session: '2026-11-18' } },
  { beforeNight: 2, planId: 'plan-g', uid: 'u-x', requestId: 'req-x', nowIso: '2026-11-18T17:30:00.000Z', want: { ok: false, code: 'check_plan_not_found' } },
  { beforeNight: 2, planId: 'plan-g', uid: 'u-g', requestId: 'bad id!', nowIso: '2026-11-18T17:40:00.000Z', want: { ok: false, code: 'check_request_invalid' } },
  { beforeNight: 4, planId: 'plan-g', uid: 'u-g', requestId: 'req-g2', nowIso: '2026-11-20T15:00:00.000Z', want: { ok: false, code: 'check_request_too_soon', allowedFrom: '2026-11-25' } },
  { beforeNight: 5, planId: 'plan-p3', uid: 'u-p3', requestId: 'req-p3', nowIso: '2026-11-23T15:00:00.000Z', want: { ok: true, session: '2026-11-23' } },
  { beforeNight: 7, planId: 'plan-g', uid: 'u-g', requestId: 'req-g3', nowIso: '2026-11-25T15:00:00.000Z', want: { ok: true, session: '2026-11-25' } },
  { beforeNight: 8, planId: 'plan-g', uid: 'u-g', requestId: 'req-g4', nowIso: '2026-11-26T15:00:00.000Z', want: { ok: false, code: 'check_request_too_soon', allowedFrom: '2026-12-03' } },
  { beforeNight: 15, planId: 'plan-n', uid: 'u-n', requestId: 'req-n1', nowIso: '2026-12-08T20:00:00.000Z', want: { ok: true, session: '2026-12-08' } },
]);

/** A player stops following, before night `beforeNight`'s run. */
export const STOP_EVENTS = Object.freeze([
  { beforeNight: 10, planId: 'plan-h', nowIso: '2026-12-01T16:00:00.000Z' },
  { beforeNight: 15, planId: 'plan-n', nowIso: '2026-12-08T21:00:00.000Z' },
]);

/** The stand-in for task 3.2: plans it leaves unanswered on a night; health it records; a date it fails to move. */
export const MONITOR = Object.freeze({
  unanswered: Object.freeze({ 'plan-f': [4, 5] }),
  healthAfter: Object.freeze({ 'plan-j': { 7: 'strained', 8: 'quiet' } }),
  leavesDate: Object.freeze({ 'plan-p3': [1] }),
});

// ── THE EXPECTED NIGHTS, BY HAND ─────────────────────────────────────────────────────────────────────────────────────
// For each plan: night → the reasons it is woken with (sorted), or 'ended', 'not_admitted', or 'not_judged:<code>'.
// Every night not listed is 'not_due'. A plan absent after 'ended' is not handed in (no wake or request names it).

const cd = ['check_date'];
const range = (from, to, v) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, k) => [from + k, v]));

export const EXPECTED_NIGHTS = Object.freeze({
  'plan-a': { 2: cd, 7: cd, 12: cd, 17: cd, 22: cd, 27: cd },
  'plan-b': { 12: ['check_date', 'earnings_own'], 17: cd, 22: cd, 27: cd },
  'plan-c': { 3: ['earnings_peer'], 8: cd, 13: cd, 18: cd, 23: cd, 28: cd },
  'plan-d': { 13: cd, 16: ['earnings_own'], 21: cd, 25: ['check_date', 'earnings_peer'], 29: cd },
  'plan-e1': { 12: cd, 17: cd, 21: ['earnings_own'], 26: cd, 31: cd },
  'plan-e2': { 20: cd, 25: cd, 30: cd },
  'plan-f': { 4: cd, 5: cd, 6: cd, 11: cd, 16: cd, 21: cd, 26: cd, 31: cd },
  'plan-g': { 2: ['request'], 7: ['check_date', 'request'], 12: cd, 17: cd, 22: cd, 27: cd },
  'plan-h': { 3: cd, 8: cd, 10: 'ended' },
  'plan-i': { 5: cd, ...range(10, 31, 'not_admitted') },
  'plan-j': { 7: cd, 8: cd, 13: cd, 18: cd, 23: cd, 28: cd },
  'plan-k': { 14: cd, 19: cd, 24: cd, 29: cd },
  'plan-k2': { 16: cd, 21: ['check_date', 'earnings_peer'], 26: cd, 31: cd },
  'plan-l': { 10: cd, 15: ['check_date', 'earnings_own'], 17: ['earnings_own'], 22: cd, 27: cd },
  'plan-m': { 2: cd, 4: ['check_date', 'earnings_own'], 6: ['earnings_own'], 11: cd, 16: cd, 21: cd, 26: cd, 31: cd },
  'plan-n': { 15: 'ended' },
  'plan-q1': { 19: cd, 24: cd, 29: cd },
  'plan-q2': { 23: cd, 28: cd },
  'plan-q3': { 21: ['earnings_own'], 26: cd, 31: cd },
  'plan-q4': { 21: cd, 26: cd, 31: cd },
  'plan-p1': range(0, 31, 'not_judged:check_date_unreadable'),
  'plan-p2': range(0, 31, 'not_judged:check_date_outside_calendar'),
  'plan-p3': { 1: cd, ...range(2, 31, 'not_judged:check_date_not_moved') },
  'plan-p4': range(0, 31, 'not_judged:peers_unreadable'),
});

/** The first night each plan made mid-run is handed in. */
export const FIRST_NIGHT_HANDED_IN = Object.freeze({ 'plan-q1': 14, 'plan-q2': 19, 'plan-q3': 20, 'plan-q4': 15 });

/** The last night each plan that ends is handed in. */
export const LAST_NIGHT_HANDED_IN = Object.freeze({ 'plan-h': 10, 'plan-n': 15 });

/** Free heads-ups: an earnings wake created `scheduled` on a night (plan, night, symbol, report date). */
export const EXPECTED_SCHEDULED = Object.freeze([
  ['plan-c', 0, 'CPX', '2026-11-19'],
  ['plan-m', 1, 'MMM', '2026-11-20'],
  ['plan-m', 5, 'MMM', '2026-11-24'],
  ['plan-b', 9, 'BBB', '2026-12-03'],
  ['plan-h', 9, 'HPX', '2026-12-03'],
  ['plan-l', 12, 'LLL', '2026-12-08'],
  ['plan-d', 14, 'DDD', '2026-12-10'],
  ['plan-d', 15, 'DDD', '2026-12-09'],
  ['plan-k', 16, 'KMP', '2026-12-14'],
  ['plan-l', 16, 'LLL', '2026-12-10'],
  ['plan-d', 18, 'DPA', '2026-12-16'],
  ['plan-e1', 18, 'EEE', '2026-12-15'],
  ['plan-k2', 18, 'KMQ', '2026-12-16'],
  ['plan-d', 22, 'DPA', '2026-12-22'],
  ['plan-d', 26, 'DPB', '2026-12-29'],
]);

/** Withdrawn wakes, with their trace (plan, night, reason key's symbol and date, why, the symbol and date that replace it). */
export const EXPECTED_WITHDRAWN = Object.freeze([
  ['plan-h', 10, 'HPX', '2026-12-03', 'plan_ended', null],
  ['plan-d', 15, 'DDD', '2026-12-10', 'date_moved', '2026-12-09'],
  ['plan-k', 17, 'KMP', '2026-12-14', 'peer_left_out', null],
  ['plan-d', 19, 'DPA', '2026-12-16', 'date_moved', '2026-12-22'],
  ['plan-d', 27, 'DPB', '2026-12-29', 'date_gone', null],
]);

/** Re-wakes (R-4): the new wake, the report date of the answered wake it repeats, and the night that wake was checked. */
export const EXPECTED_REWAKES = Object.freeze([
  ['plan-m', 5, 'MMM', '2026-11-24', '2026-11-20', 4],
  ['plan-l', 16, 'LLL', '2026-12-10', '2026-12-08', 15],
]);

/**
 * Earnings wakes not made, and why (plan, nights, code): counted, nothing written. Night 20's read failed, so L, Q2 and Q4
 * are not judged on earnings then. Q1, Q2 and Q4 (D-10): on every night their old reports are inside the five-session
 * catch-up (3 Dec, session 12, to night 17; 1 Dec, session 10, to night 15; 11 Dec, session 18, to night 23; 8 Dec,
 * session 15, from its own night 15 to night 20).
 */
export const EXPECTED_SUPPRESSED = Object.freeze([
  ['plan-m', [7, 8, 9, 10, 11], 'earnings_rewake_spent'],
  ['plan-l', [18, 19, 21, 22], 'earnings_rewake_spent'],
  ['plan-q1', [14, 15, 16, 17], 'earnings_before_plan'],
  ['plan-q2', [19, 21, 22, 23], 'earnings_before_plan'],
  ['plan-q4', [15, 16, 17, 18, 19], 'earnings_before_plan'],
]);

/** Every wake opened late, and no other: (plan, night, reason). */
export const EXPECTED_LATE = Object.freeze([['plan-e1', 21, 'earnings_own'], ['plan-q3', 21, 'earnings_own']]);

/**
 * Every date each earnings wake read, by night (the founder's answer of 22 Dec): (plan, symbol, the wake's own date,
 * [[night, the dates its symbol's schedule showed that night]]). A wake reads every night its symbol was read, from the
 * night it was made until its check closes it or its own date is more than five sessions past; a withdrawn one too, as its
 * date can still come back. No night 20: that read failed. An empty list is a schedule read with no date in its window
 * (five sessions back to fifteen ahead).
 */
const read = (nights, ...dates) => nights.map((i) => [i, dates]);
export const EXPECTED_DATES_READ = Object.freeze([
  ['plan-b', 'BBB', '2026-12-03', read([9, 10, 11, 12], '2026-12-03')],
  ['plan-c', 'CPX', '2026-11-19', read([0, 1, 2, 3], '2026-11-19')],
  ['plan-d', 'DDD', '2026-12-09', read([15, 16], '2026-12-09')],
  // withdrawn on 15 for the 9th; on 22 the 9th (16) is more than five sessions back, so the schedule shows nothing
  ['plan-d', 'DDD', '2026-12-10', [...read([14], '2026-12-10'), ...read([15, 16, 17, 18, 19, 21], '2026-12-09'), ...read([22])]],
  ['plan-d', 'DPA', '2026-12-16', [...read([18], '2026-12-16'), ...read([19, 21, 22, 23, 24, 25, 26], '2026-12-22')]],
  ['plan-d', 'DPA', '2026-12-22', read([22, 23, 24, 25], '2026-12-22')],
  ['plan-d', 'DPB', '2026-12-29', [...read([26], '2026-12-29'), ...read([27, 28, 29, 30, 31])]],
  ['plan-e1', 'EEE', '2026-12-15', read([18, 19, 21], '2026-12-15')],
  // its plan ended before night 10's run
  ['plan-h', 'HPX', '2026-12-03', read([9], '2026-12-03')],
  // its peer is left out from night 17: not read again
  ['plan-k', 'KMP', '2026-12-14', read([16], '2026-12-14')],
  ['plan-k2', 'KMQ', '2026-12-16', read([18, 19, 21], '2026-12-16')],
  ['plan-l', 'LLL', '2026-12-08', read([12, 13, 14, 15], '2026-12-08')],
  ['plan-l', 'LLL', '2026-12-10', read([16, 17], '2026-12-10')],
  ['plan-m', 'MMM', '2026-11-20', read([1, 2, 3, 4], '2026-11-20')],
  ['plan-m', 'MMM', '2026-11-24', read([5, 6], '2026-11-24')],
  ['plan-q3', 'QQC', '2026-12-15', read([21], '2026-12-15')],
]);

/** Plans woken on a night with a wake open since an earlier night: (plan, night, since). */
export const EXPECTED_SINCE = Object.freeze([['plan-f', 5, '2026-11-20'], ['plan-f', 6, '2026-11-20']]);

/** Peers left out, by night range: (plan, first night, last night, symbol, why). */
export const EXPECTED_LEFT = Object.freeze([
  ['plan-k', 17, 31, 'KMP', 'link_due'],
  ['plan-k2', 0, 31, 'KGN', 'link_gone'],
]);

/** How each request leaves `open` (plan, requestId, night, outcome); P3's stays open: its plan is never judged. */
export const EXPECTED_REQUESTS_CLOSED = Object.freeze([
  ['plan-g', 'req-g1', 2, 'woken'],
  ['plan-g', 'req-g3', 7, 'woken'],
  ['plan-n', 'req-n1', 15, 'plan_ended'],
]);
export const EXPECTED_REQUESTS_WAITING = Object.freeze([['plan-p3', 'req-p3']]);

// ── the quarter, for the one number the report leads with ────────────────────────────────────────────────────────────
// Two plans, each symbol reporting once in the quarter (the earnings density assumed: one report per symbol per 63
// sessions): R3 has three research peers, R0 none. Woken nights by hand (quarter session numbers; 32 is 4 Jan 2027).

export const QUARTER_PLANS = Object.freeze([
  plan({ planId: 'plan-r3', userId: 'u-r3', symbol: 'R3S', date: '2026-11-19', items: [researchItem('R3A'), researchItem('R3B'), researchItem('R3C')] }),
  plan({ planId: 'plan-r0', userId: 'u-r0', symbol: 'R0S', date: '2026-11-19' }),
]);
export const quarterVendorOn = () => ({
  R3S: [rep('2026-12-08')],
  R3A: [rep('2026-12-21', 'BeforeMarket')],
  R3B: [rep('2027-01-20', 'AfterMarket', '2026-12-31')],
  R3C: [rep('2027-02-03', 'AfterMarket', '2026-12-31')],
  R0S: [rep('2026-12-08')],
});
export const QUARTER_EXPECTED = Object.freeze({
  'plan-r3': { 3: cd, 8: cd, 13: cd, 15: ['check_date', 'earnings_own'], 20: cd, 24: ['check_date', 'earnings_peer'], 29: cd, 34: cd, 39: cd, 43: ['check_date', 'earnings_peer'], 48: cd, 53: ['check_date', 'earnings_peer'], 58: cd },
  'plan-r0': { 3: cd, 8: cd, 13: cd, 15: ['check_date', 'earnings_own'], 20: cd, 25: cd, 30: cd, 35: cd, 40: cd, 45: cd, 50: cd, 55: cd, 60: cd },
});

// ── the first night of a new plan (the D-10 ruling): what it saves ───────────────────────────────────────────────────
// One plan made on each session of the quarter (0 to 62), decided on that session's night, its first. A report on
// session s falls in the late catch-up of a plan made on s+1 to s+5. R3's symbols report on sessions 15, 24, 43 and 53;
// R0's on 15. By hand, the sessions whose new plan session 1's rule woke late on its first night, and D-10 does not:
export const FIRST_NIGHT_LATE_BEFORE_D10 = Object.freeze({
  'plan-r3': Object.freeze([16, 17, 18, 19, 20, 25, 26, 27, 28, 29, 44, 45, 46, 47, 48, 54, 55, 56, 57, 58]),
  'plan-r0': Object.freeze([16, 17, 18, 19, 20]),
});
/**
 * …and those woken on their first night for a report of that very session, under both rules (on time, never late). The
 * same sessions, for a plan made after midnight Eastern before that night's run (its own session is the next one): woken on
 * time until the answer of 22 Dec, and not since.
 */
export const FIRST_NIGHT_SAME_SESSION = Object.freeze({ 'plan-r3': Object.freeze([15, 24, 43, 53]), 'plan-r0': Object.freeze([15]) });
