// api/_utils/planWakes/rules.js
//
// THE DECISION FOR ONE NIGHT (beta task 3.1, session 1; the founder's rulings R-1 to R-14 of 21 Dec 2026). Pure: no
// clock, no store, no network. The caller (session 2's job) hands in the night, the time of the run, the plans it read,
// each owner's admission, the night's earnings answer (earnings.js), the request records, the peer map as it stands
// tonight (peers.js peerMapOf) and the stored wakes it read; the decision answers, for each plan, a wake or "not woken"
// with the reason and the next date it could be, and the writes that make it so. It changes no plan and writes no event
// entry (rule 5): its writes are wake documents and request records only, and a plan is never one of them.
//
// THE RULES, by reason (each wake carries its key, its facts as read and the rule version, rule 6):
//   check_date     due on the night of its date's session (a closed day: the next session). Created `open`; a past date
//                  is woken once, `late`, saying when it fell due (`dueSession`) and when it was woken (`opened.night`).
//                  Unanswered for nights, it stays one open wake (rule 8). A date whose wake task 3.2 closed but did not
//                  move is not woken again: the plan is not judged, `check_date_not_moved` (R-6).
//   earnings_own   a report of the chosen stock, or of a counted peer (peers.js), read for the symbol on this night.
//   earnings_peer  Inside the next HEADS_UP_SESSIONS sessions it is recorded once as a free heads-up (`scheduled`); on
//                  the night of the report's session it opens: the paid check runs after the report (R-7). A report up
//                  to EARNINGS_BACK_SESSIONS sessions back with no check since is opened `late`. A check since is a stored
//                  wake of the plan opened on an earlier night, on or after the report's session, or one asked for before it
//                  whose check RAN on such a night (the fresh review, F-1). Late or on its night, a
//                  report with no stored wake is woken only when its session is on or after the session the plan was made
//                  (the founder's ruling D-10 of 21 Dec 2026, and the answer of 22 Dec: the form has just researched the
//                  stock, so a paid check for a report from before the plan existed buys nothing). A plan whose `createdAt`
//                  cannot be read gets none either, under its own code. A heads-up whose date
//                  moved or vanished is withdrawn with a trace (`date_moved` naming the new wake's id, or `date_gone`);
//                  an OPEN wake is never withdrawn for its date: the check it asks for is owed, and it answers the
//                  report wherever the date went. A failed read wakes nothing by earnings and withdraws nothing for its
//                  date (a heads-up whose date fell out of the read's window is withdrawn by the calendar,
//                  `past_catch_up`, whatever the read). R-4: a moved date is woken again at most once per symbol and
//                  fiscal period, and only when the first check ran before the new date (the night it RAN, never the night it
//                  was asked for; while it is owed, it is still to come); with no period, at most one
//                  re-wake per plan and symbol in any REWAKE_NO_PERIOD_SESSIONS sessions. The test (rewakeTest) runs
//                  whenever an earnings wake would be made, opened or reinstated, on the plan's wakes as they stand
//                  after tonight's earlier writes. A re-wake names the wake it repeats (`rewakeOf`) and the night that
//                  one's check ran (`rewakeOfNight`; the founder's answer of 22 Dec 2026).
//                  THE DATES READ (the founder's answer of 22 Dec 2026): every earnings wake keeps `datesRead`, one entry
//                  `{ night, dates }` for each night its symbol was read: the dates the schedule showed that night inside
//                  the read's window, [] when it showed none. It is written every such night, from the night the wake is made
//                  until its check closes it or its own date is out of the window (at most nine sessions), whether anything
//                  else of it changed or not, and while it lies withdrawn too, since its date can come back: so "on night N the
//                  schedule said date D" has an answer for every one of them, a night the plan could not be judged included. A night with
//                  no entry was not read for this plan (the read failed, its player was not admitted, or its peers could not be
//                  read), never "no report". A night read twice with two answers has two entries. Entries are only ever added.
//   request        an open request whose session is on or before the night (requests.js). On a night the plan wakes
//                  anyway it joins that wake: one check answers it. A plan that ended with a request open: the request
//                  is closed `plan_ended` and no wake is opened (R-9).
//   unusual_move   rule version 2 (the founder's rulings of 22 Dec 2026 and the go of 23 Dec), behind its own switch: the
//                  caller hands in `moves` only while PLAN_WAKE_MOVES_ENABLED is on. The plan's own stock and no other
//                  symbol: on a night its stored fact says the move was beyond the line, up or down (moves.js, from the
//                  nightly prices' stored facts; nothing is worked out here), one wake is made `open`, keyed by the stock
//                  and the night, the move recorded as facts on it (`facts.move`). On a night the plan wakes anyway it is
//                  one more reason of the same wake: one check answers them all. Not known is no wake, counted by its
//                  reason in the night's `moves`. Nights in a row are each their own wake; the session after the plan's
//                  own report wakes too, and is counted (`afterOwnReport`). A plan made on a later session than the
//                  night is not woken by that night's move (D-10's rule, for a move), nor is one whose `createdAt`
//                  cannot be read. The session a plan was made is its Eastern day's: one made on the night's own day,
//                  after the close included, IS woken; one made after midnight Eastern, or on a closed day after the
//                  night, is not. It is never a heads-up, never late, and withdrawn only with its plan (`plan_ended`).
//                  A run whose read of the stored facts failed knows no stock's move, and still counts the wake an
//                  earlier run of the night stored (the plan's own, open or closed by its check). A move beyond the line
//                  whose wake's own place holds a stored document that cannot be used makes no wake over it, and is
//                  counted as not known (`wake_unusable`). Without `moves` nothing of it is asked, and every night is
//                  decided exactly as rule version 1 decided it.
// Not woken, and nothing written: `not_due` (with the next date it could be), `not_admitted` (rule 9, its owner is no
// longer admitted to the research form: nothing at all is written for the plan, ended or not). Not judged (R-10's
// addition): written once as a `not_judged` document, never opened, never paid; that night it gets no other write but the
// dates its stored earnings wakes read.
//
// WHAT THE CALLER MUST HAND IN (the read contract; wakeIdsToReadOf names the ids):
//   plans     every followed plan, and every plan an open or scheduled wake or an open request names, each once (read
//             by id: an ended plan's wakes are withdrawn, `plan_ended`; a plan not handed in is left alone and counted);
//             through the field mask PLAN_FIELDS_READ. A plan handed in twice is decided once (its highest `rev`); one
//             with no id is counted as unreadable.
//   requests  every request record with an open request (the decision reads only `open` and the owner); a record whose
//             open request has no id or no session is counted as unreadable and not used.
//   peerMap   `{ linkIds, dueLinkIds }`: every link id on the peer map's live record, and the ids of
//             peerMapLinksDueOf(night). Without it the night is refused (`peer_map_unreadable`).
//   wakes     (1) every id wakeIdsToReadOf names, read whole; (2) every wake `scheduled` or `open`; (3) every wake,
//             whatever its reason, opened or withdrawn within the last WAKE_HISTORY_SESSIONS sessions (a quarter): a check
//             asked for weeks ago can have run last night. Parts 2 and 3 may
//             be read through the field mask WAKE_FIELDS_READ; a wake in part 1 is taken whole. The decision reads
//             nothing else, so a fuller store decides the same.
//   moves     only while the price-move wake's switch is on, else nothing: `{ read: true, facts, market }`, the stored
//             fact document for the night of each followed plan's own stock (`facts[SYMBOL]`; null where there is none)
//             and of the market's fund (`market`), each through the field mask moves.js MOVE_FACT_FIELDS_READ; or
//             `{ read: false }` when that read failed: then no move is known (`facts_not_read`).
// HOW THE CALLER APPLIES THE WRITES: in their order (a request's wake is created before its record is closed). Each
// write names the plan and the `rev` it was decided on (`planId`, `planRev`): a plan whose rev changed since the read
// (the player stopped it, or task 3.2 moved its date) gets none of its writes that run, and the next run decides it
// again. Each update names the state it read (`from`): one that finds another state is a race, refused.
// THE SUMMARY: counts only, no id. Everything but `changes` is the night as this run decided it (a later run of the
// same night replaces it); `changes` is this run's own writes (a later run adds its own).

import {
  PLAN_WAKE_RULE_VERSION, PLAN_WAKE_SCHEMA_ID, EARNINGS_REASONS, NOT_JUDGED_REASON,
  wakeIdOf, isIsoDay, dueSessionOf, sessionBefore, nightRefusalOf, nightCloseIsoOf,
} from './model.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { countedSymbolsOf, peerMapOf } from './peers.js';
import { earningsWindowOf, HEADS_UP_SESSIONS } from './earnings.js';
import { openRequestDueOn, requestClosedRecordOf, requestSessionOf } from './requests.js';
import { MOVE_REASON, moveAnswerOf, marketMoveOf } from './moves.js';

/**
 * How far back the stored history of wakes is read and used (opened or withdrawn in it), in sessions: a fiscal
 * quarter, so R-4's "at most once per symbol and fiscal period" holds for a report date that moves up to a quarter
 * after its first check. A date that moves further is woken as new (the build record says so).
 */
export const WAKE_HISTORY_SESSIONS = 63;
/** With no fiscal period, at most one earnings re-wake per plan and symbol in any this many sessions (R-4). */
export const REWAKE_NO_PERIOD_SESSIONS = 10;
/**
 * Why an earnings wake that would be made, opened or reinstated is not (R-4); a heads-up refused on its night is withdrawn
 * with the code. `earnings_already_checked` is said as well of a late report a check asked for before it ran after (R-7); its
 * heads-up is withdrawn `checked_since`.
 */
export const SUPPRESSED_CODES = Object.freeze(['earnings_already_checked', 'earnings_rewake_spent']);
/**
 * Why an earnings wake is not made, late or on its night (D-10): the report's session is before the session the plan was
 * made (`earnings_before_plan`), or when the plan was made cannot be read (`plan_made_unreadable`: said, never guessed).
 * Counted in the night's `suppressed` beside R-4's codes; nothing is stored for the plan, and no stored wake is withdrawn by
 * them.
 */
export const BEFORE_PLAN_CODES = Object.freeze(['earnings_before_plan', 'plan_made_unreadable']);
/**
 * Why a move that is known and beyond the line makes no wake for a plan (D-10's rule, for a move): the night is before
 * the session the plan was made (`move_before_plan`: the plan was made on a later Eastern day than the night, so after
 * midnight Eastern or on a closed day after it; a plan made on the night's own day, after the close included, is woken),
 * or when the plan was made cannot be read (`plan_made_unreadable`). Counted in the night's `moves.plans.beforePlan`;
 * nothing is stored. The founder's pages for the price-move wake do not rule this: it is asked of them in the build record.
 */
export const MOVE_BEFORE_PLAN_CODES = Object.freeze(['move_before_plan', 'plan_made_unreadable']);

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const minOf = (list) => list.filter((x) => typeof x === 'string').sort()[0] ?? null;
const countUp = (obj, key, n = 1) => { obj[key] = (obj[key] ?? 0) + n; };
const byId = (a, b) => (a.wakeId < b.wakeId ? -1 : a.wakeId > b.wakeId ? 1 : 0);

/** Does a wake's `datesRead` hold this night with these very dates? */
export const holdsDatesRead = (list, { night, dates }) => Array.isArray(list)
  && list.some((e) => e?.night === night && Array.isArray(e.dates) && e.dates.join() === dates.join());

/** The fields the rules read of a plan, as stored: what session 2's field mask keeps. */
export const PLAN_FIELDS_READ = Object.freeze(['planId', 'userId', 'rev', 'createdAt', 'status', 'choice', 'nextCheck', 'health', 'known', 'research.fields.peers']);
/** The fields the rules read of a stored wake: the field mask for the read contract's parts 2 and 3. */
export const WAKE_FIELDS_READ = Object.freeze([
  'wakeId', 'planId', 'reason', 'key', 'state', 'dueSession', 'report.period', 'rewakeOf',
  'opened.night', 'opened.late', 'closed.night', 'withdrawn.night', 'withdrawn.why', 'withdrawn.checkedBy',
  'datesRead', // whole: the next night's entry is added to it
]);

/** One report date of a symbol, its rows as read, and the timing and period they agree on (else null). */
function reportOf(date, rows) {
  const agree = (k) => { const v = rows.map((r) => r[k]); return v.every((x) => x !== null && x === v[0]) ? v[0] : null; };
  return { date, timing: agree('timing'), period: agree('period'), rows: rows.map((r) => ({ date: r.date, timing: r.timing, period: r.period })) };
}

const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;
/**
 * The session a plan was made (D-10): the US Eastern day of its `createdAt` when that is a session, else the next one, the
 * way a request's session is read (requests.js). Null when `createdAt` is not an exact time the calendar holds.
 */
export const planMadeSessionOf = (plan) => (typeof plan?.createdAt === 'string' && ISO_INSTANT.test(plan.createdAt) ? requestSessionOf(plan.createdAt) : null);

/**
 * What a list of writes changes, by kind: the summary's `changes`. The decision counts its own writes with it, and the
 * caller counts the writes it really applied (a plan whose `rev` moved gets none of its writes). `noted`: wakes that only
 * had the night's dates added.
 */
export function changesOf(writes) {
  const changes = {
    created: { scheduled: 0, open: 0, not_judged: 0 }, opened: 0, reinstated: 0, withdrawn: {}, noted: 0,
    requests: { woken: 0, closedPlanEnded: 0 }, writes: 0,
  };
  for (const w of writes) {
    changes.writes += 1;
    if (w.op === 'create') countUp(changes.created, w.doc.state);
    else if (w.op === 'request') changes.requests[w.record.recent[0].outcome === 'woken' ? 'woken' : 'closedPlanEnded'] += 1;
    else if (w.patch.state === 'withdrawn') countUp(changes.withdrawn, w.patch.withdrawn.why);
    else if (w.patch.reinstated) changes.reinstated += 1;
    else if (w.patch.state === 'open') changes.opened += 1;
    else changes.noted += 1;
  }
  return changes;
}

/** A symbol's answer as the rules take it: a read whose every report is a real day, or not read (never "no report"). */
function answerOf(a) {
  if (a?.state === 'read' && Array.isArray(a.reports)) {
    return a.reports.every((r) => isObject(r) && isIsoDay(r.date)) ? a : { state: 'failed', reason: 'unreadable' };
  }
  if (a?.state === 'failed' || a?.state === 'unknown') return a;
  return { state: 'failed', reason: 'not_read' };
}

/** The plans handed in, each once (its highest rev, then the first handed in), in planId order; how many were dropped as twice handed in; how many had no id. */
function plansOnceOf(plans) {
  const keep = new Map();
  let duplicates = 0;
  let unreadable = 0;
  for (const p of Array.isArray(plans) ? plans : []) {
    if (!isObject(p) || !hasText(p.planId)) { unreadable += 1; continue; }
    const held = keep.get(p.planId);
    if (held) duplicates += 1;
    if (!held || (Number.isFinite(p.rev) && !(p.rev <= held.rev))) keep.set(p.planId, p);
  }
  const ordered = [...keep.values()].sort((a, b) => (a.planId < b.planId ? -1 : a.planId > b.planId ? 1 : 0));
  return { ordered, duplicates, unreadable };
}

/** A request record the decision can use: its open request, if any, has an id and a session. */
const requestRecordFits = (r) => isObject(r) && hasText(r.planId)
  && (r.open === null || r.open === undefined || (isObject(r.open) && hasText(r.open.requestId) && isIsoDay(r.open.session)));

/**
 * Decide one night. Answers `{ ok: false, code }` for a night the calendar does not cover or a peer map it cannot read
 * (rule 7), else `{ ok: true, night, ruleVersion, nightCloseIso, window, plans, writes, summary, consulted }`:
 *   plans      one answer per plan handed in, in planId order: { planId, userId, outcome: 'woken'|'not_woken'|
 *              'not_judged'|'ended', … }; a woken plan's answer carries tonight's close (`nightCloseIso`), the time of
 *              the check that answers its open wakes (`wakeIds`), whenever each of them opened
 *   writes     { op: 'create', planId, planRev, wakeId, doc } | { op: 'update', planId, planRev, wakeId, from, patch } |
 *              { op: 'request', planId, planRev, from, record }: the wake documents and request records to write
 *   summary    the night's counts (no player id, no plan id); `changes` holds this run's own writes. With `moves` handed
 *              in (the price-move wake's switch on) it also holds `wokenBy.unusual_move` and `moves`: was the read made;
 *              the followed plans (`plans.followed`) and those of them a move was asked for (`plans.of`: their owner
 *              admitted, and able to be judged);
 *              how many it woke (`woken`, `up`, `down`), how many were quiet, not known by reason (`notKnown`;
 *              `withheld`: those of them the stored fact says were beyond the line) and not woken for when the plan
 *              was made (`beforePlan`); move wakes on the session after the plan's own report (`afterOwnReport`); the
 *              stocks asked for, with and without a stored document (`stocks`); and the market's move, known or why
 *              not (`market`). Without `moves` it holds no `moves`, and `wokenBy` names a move only for a plan still
 *              owed the check of a move wake stored while the switch was on.
 *   consulted  every wake id the decision looked up (the read contract's first part)
 */
export function decideNight({ night, nowIso, plans, admission, earnings, requests, peerMap, wakes, moves = null, ruleVersion = PLAN_WAKE_RULE_VERSION }) {
  const refused = nightRefusalOf(night);
  if (refused) return { ok: false, code: refused, ruleVersion };
  const window = earningsWindowOf(night);
  if (!window.ok) return { ok: false, code: window.code, ruleVersion };
  const map = peerMapOf(peerMap);
  if (!map) return { ok: false, code: 'peer_map_unreadable', ruleVersion };
  const nightCloseIso = nightCloseIsoOf(night);
  const ahead = sessionAfter(night, HEADS_UP_SESSIONS);
  const historyFrom = sessionBefore(night, WAKE_HISTORY_SESSIONS) ?? '0000-00-00';
  const bySymbol = isObject(earnings?.bySymbol) ? earnings.bySymbol : {};

  // the stored wakes, read three ways and no other (the read contract), in wakeId order so ties never follow the read
  const stored = new Map((Array.isArray(wakes) ? wakes : []).filter((w) => isObject(w) && hasText(w.wakeId) && hasText(w.planId)).map((w) => [w.wakeId, w]));
  const consulted = new Set();
  const lookup = (id) => { consulted.add(id); return stored.get(id) ?? null; };
  const activeOf = new Map();
  const recentOf = new Map();
  const inHistory = (d) => typeof d === 'string' && d >= historyFrom && d <= night;
  for (const w of [...stored.values()].sort(byId)) {
    if (w.state === 'scheduled' || w.state === 'open') (activeOf.get(w.planId) ?? activeOf.set(w.planId, []).get(w.planId)).push(w);
    if (inHistory(w.opened?.night) || inHistory(w.withdrawn?.night)) (recentOf.get(w.planId) ?? recentOf.set(w.planId, []).get(w.planId)).push(w);
  }
  const requestList = Array.isArray(requests) ? requests : [];
  const requestOf = new Map(requestList.filter(requestRecordFits).map((r) => [r.planId, r]));

  // the price-move wake (rule version 2): `moves` is handed in only while its switch is on. Without it nothing below is
  // asked, and the night is decided as rule version 1 decided it. Each stock is asked once, whatever plans follow it.
  const movesOn = isObject(moves);
  const movesRead = movesOn && moves.read === true && isObject(moves.facts);
  const marketDoc = movesRead ? moves.market ?? null : null;
  const marketMove = movesRead ? marketMoveOf({ night, doc: marketDoc }) : { ok: false, reason: 'facts_not_read' };
  const moveAnswers = new Map();
  const moveOf = (symbol) => {
    if (!moveAnswers.has(symbol)) {
      moveAnswers.set(symbol, movesRead
        ? moveAnswerOf({ night, symbol, doc: Object.hasOwn(moves.facts, symbol) ? moves.facts[symbol] : null, market: marketDoc })
        : { known: false, reason: 'facts_not_read', beyond: null, tonight: null });
    }
    return moveAnswers.get(symbol);
  };
  const sessionBeforeNight = movesOn ? sessionBefore(night, 1) : null;

  const writes = [];
  const answers = [];
  const { ordered, duplicates, unreadable } = plansOnceOf(plans);
  const summary = {
    night, ruleVersion,
    plans: { read: ordered.length, duplicates, unreadable, considered: 0, ended: 0, woken: 0, notWoken: { not_due: 0, not_admitted: 0 }, notJudged: {} },
    wokenBy: { check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0, ...(movesOn ? { [MOVE_REASON]: 0 } : {}) },
    openWakes: 0,
    ...(movesOn ? {
      moves: {
        read: movesRead,
        plans: { followed: 0, of: 0, woken: 0, up: 0, down: 0, quiet: 0, notKnown: {}, withheld: {}, beforePlan: {} },
        afterOwnReport: 0,
        stocks: { asked: 0, stored: 0, notStored: 0 },
        market: marketMove.ok ? { known: true } : { known: false, reason: marketMove.reason },
      },
    } : {}),
    earnings: { state: typeof earnings?.state === 'string' ? earnings.state : 'failed', ...(isObject(earnings?.counts) ? { counts: { ...earnings.counts } } : {}), suppressed: {} },
    peersLeftOut: { link_gone: 0, link_due: 0 },
    requestsWaiting: 0,
    requestsUnreadable: requestList.length - requestList.filter(requestRecordFits).length,
    window: { from: window.from, to: window.to, aheadSessions: window.aheadSessions },
    changes: changesOf([]),
  };

  const handedIn = new Set(ordered.map((p) => p.planId));
  for (const plan of ordered) {
    const active = activeOf.get(plan.planId) ?? [];
    const record = requestOf.get(plan.planId) ?? null;
    const ownRecord = record && record.userId === plan.userId ? record : null;
    const planRev = plan.rev ?? null;
    const mine = new Map([...active, ...(recentOf.get(plan.planId) ?? [])].map((w) => [w.wakeId, w]));

    const listed = new Map(); // symbol → Map(date → report): each counted symbol read tonight, its reports inside the read's window
    /** An earnings wake's `datesRead` with tonight's entry, or null: its symbol was not read tonight, or the entry is there. */
    const datesReadWith = (w) => {
      const reports = EARNINGS_REASONS.includes(w.reason) ? listed.get(w.key?.symbol) : undefined;
      const entry = reports ? { night, dates: [...reports.keys()] } : null;
      if (!entry || holdsDatesRead(w.datesRead, entry)) return null;
      return [...(Array.isArray(w.datesRead) ? w.datesRead : []), entry];
    };
    /** The wake a re-wake repeats, and the night that one's check ran (rewakeTest's answer); null for a first check. */
    const rewakeFields = (rw) => ({ rewakeOf: rw?.of ?? null, rewakeOfNight: rw?.ranOn ?? null });
    const docOf = ({ reason, key, state, dueSession, facts, report = null, rewake = null, late = false, detail = null }) => {
      const wakeId = wakeIdOf({ planId: plan.planId, reason, key });
      return {
        wakeId,
        doc: {
          schema: PLAN_WAKE_SCHEMA_ID, wakeId, userId: plan.userId, planId: plan.planId, planRev,
          reason, key: { ...key }, state, dueSession, report, ...rewakeFields(rewake), datesRead: datesReadWith({ reason, key }), detail, facts,
          createdNight: night, createdAt: nowIso ?? null, ruleVersion,
          // a wake opened on the night it is made acts on its own facts; one opened later carries that night's in `opened`
          opened: state === 'open' ? { night, nightCloseIso, late, ruleVersion } : null,
          withdrawn: null, reinstated: null, closed: null,
        },
      };
    };
    const create = (args) => {
      const made = docOf(args);
      writes.push({ op: 'create', planId: plan.planId, planRev, ...made });
      mine.set(made.wakeId, made.doc);
      return made.wakeId;
    };
    /** Change a wake; on a night its symbol was read, tonight's dates are added in the same write (a wake is written once a night). */
    const update = (w, change) => {
      const datesRead = datesReadWith(w);
      const patch = datesRead ? { ...change, datesRead } : change;
      writes.push({ op: 'update', planId: plan.planId, planRev, wakeId: w.wakeId, from: w.state, patch });
      mine.set(w.wakeId, { ...w, ...patch });
    };
    /** Every earnings wake not written tonight and not closed, its own date still inside the read's window: tonight's dates, nothing else. */
    const keepDates = () => {
      for (const w of [...mine.values()].sort(byId)) {
        if (w.planId === plan.planId && ['scheduled', 'open', 'withdrawn'].includes(w.state) && w.key?.date >= window.from && datesReadWith(w)) update(w, {});
      }
    };
    /** Withdraw with its trace: why, the wake that replaces it, the check that answered it, and what was read (rule 6). */
    const withdraw = (w, why, { replacedBy = null, checkedBy = null, detail = null } = {}) => {
      update(w, { state: 'withdrawn', withdrawn: { night, why, replacedBy, checkedBy, detail, ruleVersion } });
    };

    // rule 9: only while the owner is admitted; nothing is written for a plan whose owner is not, ended or not
    const admitted = isObject(admission) ? admission[plan.userId] : null;
    const date = plan.nextCheck?.date;
    const checkReadable = isIsoDay(date);
    const dueS = checkReadable ? dueSessionOf(date) : null;
    // the go's decision E: the night says how many plans are followed, whoever owns them and whether or not they can be judged
    // (a plan that cannot be read at all has no status to go by: it is counted `plans.unreadable`, and is not among them)
    if (movesOn && plan.status === 'following') summary.moves.plans.followed += 1;
    if (admitted !== 'owner' && admitted !== 'invited') {
      summary.plans.notWoken.not_admitted += 1;
      if (ownRecord?.open) summary.requestsWaiting += 1;
      answers.push({ planId: plan.planId, userId: plan.userId, outcome: 'not_woken', code: 'not_admitted', nextPossible: plan.status === 'following' && dueS !== null ? (dueS > night ? dueS : night) : null });
      continue;
    }

    // an ended plan (the plan model's one other status): its open and scheduled wakes withdrawn, its open request
    // closed (R-9); no wake is opened
    if (plan.status === 'ended') {
      summary.plans.ended += 1;
      for (const w of active) withdraw(w, 'plan_ended', { detail: { plan: { rev: planRev, status: plan.status } } });
      if (ownRecord?.open) {
        writes.push({ op: 'request', planId: plan.planId, planRev, from: ownRecord.open.requestId, record: requestClosedRecordOf(ownRecord, { night, outcome: 'plan_ended', nowIso: nowIso ?? null, ruleVersion }) });
      }
      // the answer is the night's, the same on every run of it: what this run withdrew is in its writes and `changes`
      answers.push({ planId: plan.planId, userId: plan.userId, outcome: 'ended' });
      continue;
    }
    summary.plans.considered += 1;
    const dueRequest = ownRecord ? openRequestDueOn(ownRecord, night) : null;

    // what the schedule said tonight of each counted symbol that was read
    const symbols = countedSymbolsOf(plan, { peerMap: map });
    for (const c of symbols.ok ? symbols.counted : []) {
      const answer = answerOf(bySymbol[c.symbol]);
      if (answer.state !== 'read') continue;
      const byDate = new Map();
      for (const r of answer.reports) if (r.date >= window.from && r.date <= window.to) (byDate.get(r.date) ?? byDate.set(r.date, []).get(r.date)).push(r);
      listed.set(c.symbol, new Map([...byDate.keys()].sort().map((d) => [d, reportOf(d, byDate.get(d))])));
    }

    // what cannot be judged (R-10's addition): written once, never opened, and no other write that night but the dates its
    // earnings wakes read. A status that is neither of the plan model's two is never guessed to be either (rule 7).
    let notJudged = plan.status !== 'following' ? 'plan_status_unreadable'
      : !checkReadable ? 'check_date_unreadable' : dueS === null ? 'check_date_outside_calendar' : !symbols.ok ? 'peers_unreadable' : null;
    const checkId = !notJudged && dueS <= night ? wakeIdOf({ planId: plan.planId, reason: 'check_date', key: { date } }) : null;
    const checkWake = checkId ? lookup(checkId) : null;
    const notMovedId = checkId ? wakeIdOf({ planId: plan.planId, reason: NOT_JUDGED_REASON, key: { code: 'check_date_not_moved' } }) : null;
    const notMovedWake = notMovedId ? lookup(notMovedId) : null;
    // only a wake task 3.2 CLOSED says the date was checked and not moved
    if (!notJudged && checkWake?.state === 'closed') notJudged = 'check_date_not_moved';
    if (notJudged) {
      countUp(summary.plans.notJudged, notJudged);
      if (ownRecord?.open) summary.requestsWaiting += 1;
      const njId = notJudged === 'check_date_not_moved' ? notMovedId : wakeIdOf({ planId: plan.planId, reason: NOT_JUDGED_REASON, key: { code: notJudged } });
      const exists = notJudged === 'check_date_not_moved' ? notMovedWake : lookup(njId);
      if (!exists) {
        const detail = {
          checkDate: date === undefined ? null : date, dueSession: dueS, ...(symbols.ok ? {} : { peers: symbols.detail }),
          closedWakeId: notJudged === 'check_date_not_moved' ? checkId : null,
          ...(notJudged === 'plan_status_unreadable' ? { status: plan.status === undefined ? null : plan.status } : {}),
        };
        const facts = { night, plan: { planId: plan.planId, rev: planRev, status: plan.status === undefined ? null : plan.status }, admission: admitted };
        create({ reason: NOT_JUDGED_REASON, key: { code: notJudged }, state: 'not_judged', dueSession: null, facts, detail });
      }
      keepDates();
      answers.push({ planId: plan.planId, userId: plan.userId, outcome: 'not_judged', code: notJudged, nextPossible: null });
      continue;
    }

    // the facts this night's wakes are decided on (rule 6)
    for (const l of symbols.left) countUp(summary.peersLeftOut, l.why);
    const countedSet = new Set(symbols.counted.map((c) => c.symbol));
    const madeSession = planMadeSessionOf(plan);
    const answersBySymbol = Object.fromEntries(symbols.counted.map((c) => [c.symbol, answerOf(bySymbol[c.symbol])]));
    const facts = {
      night,
      nightCloseIso,
      plan: { planId: plan.planId, rev: planRev, createdAt: plan.createdAt ?? null, madeSession, status: plan.status, option: plan.choice?.option ?? null, healthState: plan.health?.state ?? null },
      admission: admitted,
      checkDate: { date, rule: plan.nextCheck?.rule ?? null, dueSession: dueS },
      symbols: { counted: symbols.counted, left: symbols.left },
      earnings: { window: { from: window.from, to: window.to, aheadSessions: window.aheadSessions }, bySymbol: answersBySymbol },
      request: dueRequest ? { requestId: dueRequest.requestId, at: dueRequest.at ?? null, session: dueRequest.session } : null,
      ruleVersion,
    };
    const createWake = (args) => create({ ...args, facts });
    const openExisting = (w, late, rewake) => {
      update(w, { state: 'open', ...rewakeFields(rewake), opened: { night, nightCloseIso, late, ruleVersion, facts } });
    };
    const reinstate = (w, state, late, rewake) => {
      update(w, {
        state, ...rewakeFields(rewake), withdrawn: null,
        reinstated: { night, ruleVersion, after: { night: w.withdrawn?.night ?? null, why: w.withdrawn?.why ?? null }, facts },
        ...(state === 'open' ? { opened: { night, nightCloseIso, late, ruleVersion, facts } } : {}),
      });
    };
    const suppressed = [];
    const suppress = (symbol, d, code) => { suppressed.push({ symbol, date: d, code }); countUp(summary.earnings.suppressed, code); };

    // (1) the check date: made open; one a past run left withdrawn is reinstated, one left scheduled is opened
    if (checkId && !checkWake) createWake({ reason: 'check_date', key: { date }, state: 'open', dueSession: dueS, late: dueS < night });
    else if (checkWake?.state === 'withdrawn') reinstate(checkWake, 'open', dueS < night, null);
    else if (checkWake?.state === 'scheduled') openExisting(checkWake, dueS < night, null);

    // (2) earnings: each counted symbol read tonight (`listed`)
    // (2a) a heads-up whose peer is left out, whose date fell out of the read's window, or whose date moved or vanished:
    // withdrawn with a trace. Only a heads-up (`scheduled`): an open wake's check is owed whatever its date did.
    for (const w of active) {
      if (!EARNINGS_REASONS.includes(w.reason) || w.state !== 'scheduled') continue;
      const symbol = w.key?.symbol;
      const d = w.key?.date;
      if (!countedSet.has(symbol)) {
        withdraw(w, 'peer_left_out', { detail: { left: symbols.left.find((l) => l.symbol === symbol) ?? { symbol, linkIds: [], why: 'not_counted' } } });
        continue;
      }
      const answer = answersBySymbol[symbol];
      const read = { symbol, answer, window: { from: window.from, to: window.to } };
      // R-7: a failed read withdraws nothing. Read, a heads-up whose date fell out of the window is withdrawn; not read,
      // it stays as it is (it can no longer be woken late, so it is no longer a possible night: see `scheduledDue`)
      if (answer.state !== 'read') continue;
      if (typeof d === 'string' && d < window.from) { withdraw(w, 'past_catch_up', { detail: read }); continue; }
      if (d > window.to) continue;
      const reports = listed.get(symbol);
      if (reports.has(d)) continue;
      const others = [...reports.values()];
      const samePeriod = others.filter((r) => r.period !== null && r.period === w.report?.period);
      const pick = (samePeriod.length > 0 ? samePeriod : others)
        .map((r) => ({ r, gap: Math.abs(Date.parse(`${r.date}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) }))
        .sort((a, b) => a.gap - b.gap || (a.r.date < b.r.date ? -1 : 1))[0]?.r ?? null;
      const replacedBy = pick ? wakeIdOf({ planId: plan.planId, reason: w.reason, key: { symbol, date: pick.date } }) : null;
      withdraw(w, pick ? 'date_moved' : 'date_gone', { replacedBy, detail: read });
    }

    // (2b) each listed report: made, opened or reinstated, under R-7's windows and R-4's test
    const stillStored = [...active, ...(recentOf.get(plan.planId) ?? [])];
    // R-7's late rule, a check since `dueSession`: the plan's first other stored wake opened since then on an EARLIER night (its
    // check came, or will come, after the report), or the first whose check RAN since then on an earlier night, asked for before
    // the report or not (the fresh review, F-1). Tonight's own do not count, so a second run of the night decides as the first.
    const firstSince = (nightOf) => (dueSession, exceptId) => stillStored
      .filter((w) => w.wakeId !== exceptId && typeof nightOf(w) === 'string' && nightOf(w) >= dueSession && nightOf(w) < night)
      .sort((a, b) => (nightOf(a) < nightOf(b) ? -1 : nightOf(a) > nightOf(b) ? 1 : byId(a, b)))[0] ?? null;
    const openedSince = firstSince((w) => (w.state === 'open' || w.state === 'closed' ? w.opened?.night : null));
    const ranSince = firstSince((w) => (w.state === 'closed' ? w.closed?.night : null));
    /**
     * The night a first wake's check ran, or null while it is owed or when it is not known: its own; or, for a heads-up
     * another check answered, that check's, kept at the withdrawal, else read from that check's own wake.
     */
    const ranOnOf = (w) => {
      if (w.state === 'closed') return w.closed?.night ?? null;
      const by = w.state === 'withdrawn' ? w.withdrawn?.checkedBy : null;
      return by ? by.closedNight ?? mine.get(by.wakeId)?.closed?.night ?? null : null;
    };
    /**
     * The night R-4 counts a first wake's check by: the night it ran (the fresh review, F-2); null while it is owed, its own or
     * the one that answered it. When the answering check's wake is no longer read, the night that one opened: it ran no earlier.
     */
    const checkNightOf = (w) => {
      const ran = ranOnOf(w);
      const by = ran === null && w.state === 'withdrawn' ? w.withdrawn?.checkedBy : null;
      return by && mine.get(by.wakeId)?.state !== 'open' ? by.night ?? null : ran;
    };
    const answered = (w) => ((w.state === 'open' || w.state === 'closed') && typeof w.opened?.night === 'string') || (w.state === 'withdrawn' && w.withdrawn?.why === 'checked_since');
    /**
     * R-4 for an earnings wake of (symbol, report) due on `dueSession`, about to be made (`opening` false: a heads-up)
     * or opened: `{ code: null | a SUPPRESSED_CODES code, of: the first wake's id | null, ranOn }` (`ranOn`, only beside a
     * null code: the night its check ran, null while that is owed or not known). "The same report" is the
     * symbol's wakes of the same fiscal period; with no period (or none of its period known), those with no period due
     * within REWAKE_NO_PERIOD_SESSIONS sessions of it. Its first check is the earliest of them answered (opened, or a
     * heads-up a check since answered); a re-wake is one that names the wake it repeats (`rewakeOf`) and is not withdrawn.
     * Checks are counted by the night they ran (one check a plan a night answers all its open wakes), and every wake
     * still owed its check counts as the one check to come: two wakes one check answered are one check, not two.
     * A re-wake belongs to the report it repeats, whatever its own period: one whose `rewakeOf` names a wake of the
     * report joins it (the period read, lost and read again is still one report). The first check answering this report
     * (owed while this one opens, or run on or after its session) is judged before the re-wake budget, so the code does
     * not hang on the order of tonight's decisions: a re-run of the night, which sees tonight's re-wake, says the same.
     */
    const rewakeTest = (symbol, report, dueSession, id, opening) => {
      const others = [...mine.values()].filter((w) => w.wakeId !== id && EARNINGS_REASONS.includes(w.reason) && w.key?.symbol === symbol);
      const q = report.period;
      const lo = sessionBefore(dueSession, REWAKE_NO_PERIOD_SESSIONS) ?? '0000-00-00';
      const hi = sessionAfter(dueSession, REWAKE_NO_PERIOD_SESSIONS) ?? '9999-99-99';
      const samePeriod = q === null ? [] : others.filter((w) => w.report?.period === q);
      const byPeriod = samePeriod.length > 0;
      const pool = byPeriod ? samePeriod : others.filter((w) => q === null || w.report?.period == null);
      const near = (w, inclusive) => typeof w.dueSession === 'string' && (inclusive ? w.dueSession >= lo && w.dueSession <= hi : w.dueSession > lo && w.dueSession < hi);
      const own = byPeriod ? pool : pool.filter((w) => near(w, true));
      const ids = new Set(own.map((w) => w.wakeId));
      const joined = [];
      for (let grew = true; grew;) {
        grew = false;
        for (const w of others) {
          if (!ids.has(w.wakeId) && typeof w.rewakeOf === 'string' && ids.has(w.rewakeOf)) { ids.add(w.wakeId); joined.push(w); grew = true; }
        }
      }
      const same = [...own, ...joined];
      const firsts = same.filter(answered).sort((a, b) => {
        const x = checkNightOf(a) ?? a.opened?.night ?? a.withdrawn?.checkedBy?.night ?? '9999-99-99';
        const y = checkNightOf(b) ?? b.opened?.night ?? b.withdrawn?.checkedBy?.night ?? '9999-99-99';
        return x < y ? -1 : x > y ? 1 : byId(a, b);
      });
      // with a period, any other re-wake of it; with none, a re-wake fewer than ten sessions away (both in some ten)
      const rewakes = [
        ...pool.filter((w) => typeof w.rewakeOf === 'string' && w.state !== 'withdrawn' && (byPeriod || near(w, false))),
        ...joined.filter((w) => w.state !== 'withdrawn'),
      ];
      if (firsts.length === 0 && rewakes.length === 0) return { code: null, of: null };
      const first = firsts[0] ?? null;
      const ran = first ? checkNightOf(first) : null;
      // the first check answers this report: still owed while this one opens, or run on or after this report's session
      if (first && (ran === null ? opening : ran >= dueSession)) return { code: 'earnings_already_checked', of: first.wakeId };
      const checks = new Set(firsts.map((w) => checkNightOf(w) ?? 'owed'));
      if (rewakes.length > 0 || checks.size >= 2) return { code: 'earnings_rewake_spent', of: (first ?? rewakes[0]).wakeId };
      // the first check ran before this report (the one re-wake), or is owed and this is a heads-up that may wait for it
      return { code: null, of: first.wakeId, ranOn: ranOnOf(first) };
    };
    for (const c of symbols.counted) {
      const reports = listed.get(c.symbol);
      if (!reports) continue;
      const reason = c.as === 'stock' ? 'earnings_own' : 'earnings_peer';
      for (const [d, report] of reports) {
        const dueD = dueSessionOf(d);
        if (dueD === null || (ahead !== null && dueD > ahead)) continue;
        const key = { symbol: c.symbol, date: d };
        const id = wakeIdOf({ planId: plan.planId, reason, key });
        const ex = lookup(id);
        if (ex && !mine.has(id)) mine.set(id, ex);
        const now = ex ? mine.get(id) : null;
        /** R-4's answer; where it allows a wake, a check that `ran` since the report still refuses it (R-7). */
        const testOf = (state, ran) => {
          const rw = rewakeTest(c.symbol, report, dueD, id, state === 'open');
          return rw.code === null && ran ? { code: 'earnings_already_checked', of: null, ran } : rw;
        };
        // `night`: when that check's wake opened; `closedNight`: when it ran, null while it is owed
        const answeredBy = (w) => withdraw(now, 'checked_since', { checkedBy: { wakeId: w.wakeId, night: w.opened?.night ?? null, closedNight: w.closed?.night ?? null } });
        const make = (state, late, ran = null) => {
          const rw = testOf(state, ran);
          if (rw.code) { suppress(c.symbol, d, rw.code); return; }
          createWake({ reason, key, state, dueSession: dueD, report, rewake: rw, late });
        };
        const back = (state, late, ran = null) => {
          const rw = testOf(state, ran);
          if (rw.code) { suppress(c.symbol, d, rw.code); return; }
          reinstate(now, state, late, rw);
        };
        const open = (late, ran = null) => {
          const rw = testOf('open', ran);
          if (!rw.code) { openExisting(now, late, rw); return; }
          suppress(c.symbol, d, rw.code);
          if (rw.ran) answeredBy(rw.ran);
          else withdraw(now, rw.code, { detail: { of: rw.of } });
        };
        // D-10, late or on its night (the founder's answer of 22 Dec 2026). Asked only where no wake of this report is stored:
        // a stored one was made while its session was still ahead, so the plan was there before the report, and its check is owed.
        const beforePlan = madeSession === null ? 'plan_made_unreadable' : dueD < madeSession ? 'earnings_before_plan' : null;
        const makeOpen = (late, ran) => { if (beforePlan) suppress(c.symbol, d, beforePlan); else make('open', late, ran); };
        if (dueD > night) {
          if (!now) make('scheduled', false);
          else if (now.state === 'withdrawn') back('scheduled', false);
        } else if (dueD === night) {
          if (!now) makeOpen(false);
          else if (now.state === 'scheduled') open(false);
          else if (now.state === 'withdrawn') back('open', false);
        } else {
          const since = openedSince(dueD, id);
          const ran = since ? null : ranSince(dueD, id);
          if (!now) { if (!since) makeOpen(true, ran); }
          else if (now.state === 'scheduled') { if (since) answeredBy(since); else open(true, ran); }
          else if (now.state === 'withdrawn') { if (!since) back('open', true, ran); }
        }
      }
    }

    // (3) the player's request: it joins tonight's wake, or is tonight's wake
    if (dueRequest) {
      const key = { requestId: dueRequest.requestId, session: dueRequest.session };
      const id = wakeIdOf({ planId: plan.planId, reason: 'request', key });
      const ex = lookup(id);
      if (!ex) createWake({ reason: 'request', key, state: 'open', dueSession: dueRequest.session, late: dueRequest.session < night });
      writes.push({ op: 'request', planId: plan.planId, planRev, from: dueRequest.requestId, record: requestClosedRecordOf(ownRecord, { night, outcome: 'woken', wakeId: id, nowIso: nowIso ?? null, ruleVersion }) });
    }

    // (4) the stock's own unusual move (rule version 2, behind its own switch): the stored fact's answer (moves.js), never
    // a number worked out here. Made open on the night of the move, once: a later run of the night finds it stored. On a
    // night the plan wakes anyway it is one more reason of the same wake, and no second check.
    if (movesOn) {
      const stock = symbols.counted[0].symbol;
      const answer = moveOf(stock);
      const counts = summary.moves.plans;
      counts.of += 1;
      const key = { symbol: stock, date: night };
      const storedMove = () => lookup(wakeIdOf({ planId: plan.planId, reason: MOVE_REASON, key }));
      /** What is stored at the move wake's id is this plan's move wake, and it stands: open, or closed by its check. */
      const stands = (w) => w !== null && w.planId === plan.planId && (w.state === 'open' || w.state === 'closed');
      /** The plan is woken by the night's move: by the wake this run makes, or the one a run of the night already stored. */
      const woken = (move) => {
        counts.woken += 1;
        if (move > 0) counts.up += 1;
        else if (move < 0) counts.down += 1;
        // the echo after a report (the go's decision D): the stock's own report fell due on the session before the night
        const reportedBefore = sessionBeforeNight !== null && ([...(listed.get(stock)?.keys() ?? [])].some((d) => dueSessionOf(d) === sessionBeforeNight)
          || [...mine.values()].some((w) => w.reason === 'earnings_own' && w.key?.symbol === stock && w.dueSession === sessionBeforeNight && w.state !== 'withdrawn'));
        if (reportedBefore) summary.moves.afterOwnReport += 1;
      };
      // D-10's rule, for a move: a plan made on a later session than the night is not woken by the night's move
      const beforePlan = madeSession === null ? 'plan_made_unreadable' : night < madeSession ? 'move_before_plan' : null;
      // a run whose read of the stored facts failed knows no stock's move; the wake an earlier run of the night stored
      // stands, and the night's count says so (the review of this build, MV-6). A document there that is not the plan's
      // standing wake counts for nothing: one the run could not use is handed in as a place that is taken (MV-12).
      const earlier = !answer.known && answer.reason === 'facts_not_read' ? storedMove() : null;
      if (earlier !== null && stands(earlier)) woken(earlier.facts?.move?.stock?.move);
      else if (!answer.known) {
        countUp(counts.notKnown, answer.reason);
        if (answer.beyond === true) countUp(counts.withheld, answer.reason);
      } else if (!answer.beyond) counts.quiet += 1;
      else if (beforePlan) countUp(counts.beforePlan, beforePlan);
      else {
        const there = storedMove();
        if (there === null) create({ reason: MOVE_REASON, key, state: 'open', dueSession: night, facts: { ...facts, move: answer.move } });
        if (there === null || stands(there)) woken(answer.tonight);
        else {
          // the wake's own place holds a document that cannot be used: nothing is made over it, and the plan is not woken
          // by the move. Counted as not known, and as a move beyond the line that made no wake.
          countUp(counts.notKnown, 'wake_unusable');
          countUp(counts.withheld, 'wake_unusable');
        }
      }
    }

    // (5) the dates read, on every earnings wake the steps above left as it was
    keepDates();

    // the plan's answer: one wake a night, every reason that applies (its open documents together)
    const open = [...mine.values()].filter((w) => w.planId === plan.planId && w.state === 'open').sort(byId);
    if (open.length > 0) {
      const reasons = [...new Set(open.map((w) => w.reason))].sort();
      summary.plans.woken += 1;
      summary.openWakes += open.length;
      for (const r of reasons) countUp(summary.wokenBy, r);
      answers.push({
        planId: plan.planId, userId: plan.userId, outcome: 'woken', reasons, wakeIds: open.map((w) => w.wakeId), nightCloseIso,
        since: minOf(open.map((w) => w.opened?.night)), late: open.some((w) => w.opened?.late === true), left: symbols.left, suppressed,
      });
      continue;
    }
    summary.plans.notWoken.not_due += 1;
    const comingReports = [...listed.values()].flatMap((m) => [...m.keys()]).map(dueSessionOf).filter((d) => typeof d === 'string' && d > night);
    // a heads-up still scheduled for tonight or before (its read failed) can open, late, on the next session; one whose
    // date fell out of the read's window cannot (R-7: it stays, unread, until a read withdraws it)
    const scheduledDue = [...mine.values()]
      .filter((w) => w.planId === plan.planId && w.state === 'scheduled' && !(typeof w.key?.date === 'string' && w.key.date < window.from))
      .map((w) => (typeof w.dueSession === 'string' && w.dueSession > night ? w.dueSession : sessionAfter(night, 1)));
    const requestDue = ownRecord?.open && ownRecord.open.session > night ? ownRecord.open.session : null;
    answers.push({
      planId: plan.planId, userId: plan.userId, outcome: 'not_woken', code: 'not_due',
      nextPossible: minOf([dueS > night ? dueS : null, ...comingReports, ...scheduledDue, requestDue]), left: symbols.left, suppressed,
    });
  }

  // open and scheduled wakes of plans not handed in: left as they are, counted
  summary.plans.wakesOfPlansNotRead = [...activeOf.keys()].filter((id) => !handedIn.has(id)).length;
  if (movesOn) {
    const asked = [...moveAnswers.values()];
    const notStored = asked.filter((a) => !a.known && a.reason === 'facts_not_stored').length;
    summary.moves.stocks = { asked: asked.length, stored: movesRead ? asked.length - notStored : 0, notStored };
  }
  summary.changes = changesOf(writes);
  return { ok: true, night, ruleVersion, nightCloseIso, window: summary.window, plans: answers, writes, summary, consulted: [...consulted].sort() };
}

/**
 * The wake ids session 2's job reads by id before deciding (the read contract's first part): the decision run on the
 * same input with no stored wake looks up every id a fuller store could make it look up.
 */
export function wakeIdsToReadOf(input) {
  const probe = decideNight({ ...input, wakes: [] });
  return probe.ok ? probe.consulted : [];
}
