// api/_utils/planWakes/rules.js
//
// THE DECISION FOR ONE NIGHT (beta task 3.1, session 1; the founder's rulings R-1 to R-14 of 21 Dec 2026). Pure: no
// clock, no store, no network. The caller (session 2's job) hands in the night, the time of the run, the plans it read,
// each owner's admission, the night's earnings answer (earnings.js), the request records, the peer map's live record and
// the stored wakes it read; the decision answers, for each plan, a wake or "not woken" with the reason and the next date
// it could be, and the writes that make it so. It changes no plan and writes no event entry (rule 5): its writes are
// wake documents and request records only, and a plan is never one of them.
//
// THE RULES, by reason (each wake carries its key, its facts as read and the rule version, rule 6):
//   check_date     due on the night of its date's session (a closed day: the next session). Created `open`; a past date
//                  is woken once, `late`, saying when it fell due (`dueSession`) and when it was woken (`opened.night`).
//                  Unanswered for nights, it stays one open wake (rule 8). A date whose wake task 3.2 closed but did not
//                  move is not woken again: the plan is not judged, `check_date_not_moved` (R-6).
//   earnings_own   a report of the chosen stock, or of a counted peer (peers.js), read for the symbol on this night.
//   earnings_peer  Inside the next HEADS_UP_SESSIONS sessions it is recorded once as a free heads-up (`scheduled`); on
//                  the night of the report's session it opens: the paid check runs after the report (R-7). A report up
//                  to EARNINGS_BACK_SESSIONS sessions back with no check since is opened `late`. A date that moved or
//                  vanished withdraws its wake with a trace (`date_moved` naming the new wake, or `date_gone`). A failed
//                  read wakes nothing by earnings and withdraws nothing. A moved date after the wake was answered is
//                  woken again at most once per symbol and fiscal period, only when that first check ran before the new
//                  date; with no period, at most once per plan and symbol in any REWAKE_NO_PERIOD_SESSIONS sessions (R-4).
//   request        an open request whose session is on or before the night (requests.js). On a night the plan wakes
//                  anyway it joins that wake: one check answers it. A plan that ended with a request open: the request
//                  is closed `plan_ended` and no wake is opened (R-9).
//   unusual_move   reserved and refused (R-12): wakeIdOf throws for it, and nothing here makes one.
// Not woken, and nothing written: `not_due` (with the next date it could be), `not_admitted` (rule 9, its owner is no
// longer admitted to the research form). Not judged (R-10's addition): written once as a `not_judged` document, never
// opened, never paid; that night it gets no other write and no withdrawal.
//
// WHAT THE CALLER MUST HAND IN (the read contract; wakeIdsToReadOf names the ids):
//   plans   every followed plan, and every plan an open or scheduled wake or an open request names (read by id: an
//           ended plan's wakes are withdrawn, `plan_ended`; a plan not handed in is left alone and counted);
//   wakes   (1) every id wakeIdsToReadOf names, (2) every wake `scheduled` or `open`, (3) every wake opened within the
//           last WAKE_HISTORY_SESSIONS sessions (a quarter). The decision reads nothing else, so a fuller store decides
//           the same.

import {
  PLAN_WAKE_RULE_VERSION, PLAN_WAKE_SCHEMA_ID, EARNINGS_REASONS, NOT_JUDGED_REASON,
  wakeIdOf, isIsoDay, dueSessionOf, sessionBefore, nightRefusalOf, nightCloseIsoOf,
} from './model.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { countedSymbolsOf } from './peers.js';
import { earningsWindowOf, HEADS_UP_SESSIONS } from './earnings.js';
import { openRequestDueOn, requestClosedRecordOf } from './requests.js';
import { PEER_MAP_LINKS } from '../sharedResearch/peerMapData.js';

/**
 * How far back the stored history is read and used (wakes opened in it), in sessions: a fiscal quarter, so R-4's "at
 * most once per symbol and fiscal period" holds for a report date that moves up to a quarter after its first check. A
 * date that moves further is woken as new (the build record says so).
 */
export const WAKE_HISTORY_SESSIONS = 63;
/** With no fiscal period, at most one earnings re-wake per plan and symbol in any this many sessions (R-4). */
export const REWAKE_NO_PERIOD_SESSIONS = 10;
/** Why an earnings wake that would be new is not made (counted, nothing written). */
export const SUPPRESSED_CODES = Object.freeze(['earnings_already_checked', 'earnings_rewake_spent']);

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const minOf = (list) => list.filter((x) => typeof x === 'string').sort()[0] ?? null;
const countUp = (obj, key, n = 1) => { obj[key] = (obj[key] ?? 0) + n; };

/** The fields the rules read of a plan, as stored: what session 2's field mask keeps. */
export const PLAN_FIELDS_READ = Object.freeze(['planId', 'userId', 'rev', 'status', 'choice', 'nextCheck', 'health', 'known', 'research.fields.peers']);

/** One report date of a symbol, its rows as read, and the timing and period they agree on (else null). */
function reportOf(date, rows) {
  const agree = (k) => { const v = rows.map((r) => r[k]); return v.every((x) => x !== null && x === v[0]) ? v[0] : null; };
  return { date, timing: agree('timing'), period: agree('period'), rows: rows.map((r) => ({ date: r.date, timing: r.timing, period: r.period })) };
}

/**
 * Decide one night. Answers `{ ok: false, code }` for a night the calendar does not cover (rule 7), else
 * `{ ok: true, night, ruleVersion, nightCloseIso, window, plans, writes, summary, consulted }`:
 *   plans      one answer per plan handed in, in planId order: { planId, userId, outcome: 'woken'|'not_woken'|
 *              'not_judged'|'ended', … }
 *   writes     { op: 'create', wakeId, doc } | { op: 'update', wakeId, from, patch } | { op: 'request', planId, from,
 *              record }: the wake documents and request records to write, each update naming the state it read
 *   summary    the night's counts (no player id, no plan id)
 *   consulted  every wake id the decision looked up (the read contract's first part)
 */
export function decideNight({ night, nowIso, plans, admission, earnings, requests, links = PEER_MAP_LINKS, wakes, ruleVersion = PLAN_WAKE_RULE_VERSION }) {
  const refused = nightRefusalOf(night);
  if (refused) return { ok: false, code: refused, ruleVersion };
  const window = earningsWindowOf(night);
  if (!window.ok) return { ok: false, code: window.code, ruleVersion };
  const nightCloseIso = nightCloseIsoOf(night);
  const ahead = sessionAfter(night, HEADS_UP_SESSIONS);
  const historyFrom = sessionBefore(night, WAKE_HISTORY_SESSIONS) ?? '0000-00-00';
  const bySymbol = isObject(earnings?.bySymbol) ? earnings.bySymbol : {};

  // the stored wakes, read three ways and no other (the read contract)
  const stored = new Map((Array.isArray(wakes) ? wakes : []).filter((w) => isObject(w) && typeof w.wakeId === 'string').map((w) => [w.wakeId, w]));
  const consulted = new Set();
  const lookup = (id) => { consulted.add(id); return stored.get(id) ?? null; };
  const activeOf = new Map();
  const recentOf = new Map();
  for (const w of stored.values()) {
    if (w.state === 'scheduled' || w.state === 'open') (activeOf.get(w.planId) ?? activeOf.set(w.planId, []).get(w.planId)).push(w);
    const o = w.opened?.night;
    if (typeof o === 'string' && o >= historyFrom && o <= night) (recentOf.get(w.planId) ?? recentOf.set(w.planId, []).get(w.planId)).push(w);
  }
  const requestOf = new Map((Array.isArray(requests) ? requests : []).filter((r) => isObject(r) && typeof r.planId === 'string').map((r) => [r.planId, r]));

  const writes = [];
  const answers = [];
  const summary = {
    night, ruleVersion,
    plans: { read: 0, considered: 0, ended: 0, woken: 0, notWoken: { not_due: 0, not_admitted: 0 }, notJudged: {} },
    wokenBy: { check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0 },
    wakes: { created: { scheduled: 0, open: 0, not_judged: 0 }, opened: 0, reinstated: 0, stillOpen: 0, withdrawn: {} },
    earnings: { state: typeof earnings?.state === 'string' ? earnings.state : 'failed', ...(isObject(earnings?.counts) ? { counts: { ...earnings.counts } } : {}), suppressed: {} },
    peersLeftOut: { link_gone: 0, link_due: 0 },
    requests: { woken: 0, closedPlanEnded: 0, waiting: 0 },
    window: { from: window.from, to: window.to, aheadSessions: window.aheadSessions },
  };

  const docOf = ({ plan, reason, key, state, dueSession, facts, report = null, rewakeOf = null, late = false, detail = null }) => {
    const wakeId = wakeIdOf({ planId: plan.planId, reason, key });
    return {
      wakeId,
      doc: {
        schema: PLAN_WAKE_SCHEMA_ID, wakeId, userId: plan.userId, planId: plan.planId, planRev: plan.rev ?? null,
        reason, key: { ...key }, state, dueSession, report, rewakeOf, detail, facts,
        createdNight: night, createdAt: nowIso ?? null, ruleVersion,
        // a wake opened on the night it is made acts on its own facts; one opened later carries that night's in `opened`
        opened: state === 'open' ? { night, nightCloseIso, late, ruleVersion } : null,
        withdrawn: null, reinstated: null, closed: null,
      },
    };
  };
  const withdraw = (w, why, replacedBy = null) => {
    writes.push({ op: 'update', wakeId: w.wakeId, from: w.state, patch: { state: 'withdrawn', withdrawn: { night, why, replacedBy, ruleVersion } } });
    countUp(summary.wakes.withdrawn, why);
  };

  const ordered = (Array.isArray(plans) ? plans : []).filter((p) => isObject(p) && typeof p.planId === 'string').sort((a, b) => (a.planId < b.planId ? -1 : a.planId > b.planId ? 1 : 0));
  const handedIn = new Set(ordered.map((p) => p.planId));
  for (const plan of ordered) {
    summary.plans.read += 1;
    const active = activeOf.get(plan.planId) ?? [];
    const record = requestOf.get(plan.planId) ?? null;
    const ownRecord = record && record.userId === plan.userId ? record : null;

    // an ended plan: its open and scheduled wakes are withdrawn, its open request closed (R-9); no wake is opened
    if (plan.status !== 'following') {
      summary.plans.ended += 1;
      for (const w of active) withdraw(w, 'plan_ended');
      if (ownRecord?.open) {
        writes.push({ op: 'request', planId: plan.planId, from: ownRecord.open.requestId, record: requestClosedRecordOf(ownRecord, { night, outcome: 'plan_ended', nowIso: nowIso ?? null }) });
        summary.requests.closedPlanEnded += 1;
      }
      answers.push({ planId: plan.planId, userId: plan.userId, outcome: 'ended', withdrawn: active.map((w) => w.wakeId).sort() });
      continue;
    }
    summary.plans.considered += 1;
    const dueRequest = ownRecord ? openRequestDueOn(ownRecord, night) : null;

    // the check date as read
    const date = plan.nextCheck?.date;
    const checkReadable = isIsoDay(date);
    const dueS = checkReadable ? dueSessionOf(date) : null;

    // rule 9: only while the owner is admitted (no write for a plan that is not)
    const admitted = isObject(admission) ? admission[plan.userId] : null;
    if (admitted !== 'owner' && admitted !== 'invited') {
      summary.plans.notWoken.not_admitted += 1;
      if (dueRequest) summary.requests.waiting += 1;
      answers.push({ planId: plan.planId, userId: plan.userId, outcome: 'not_woken', code: 'not_admitted', nextPossible: dueS !== null && dueS > night ? dueS : dueS !== null ? night : null });
      continue;
    }

    // what cannot be judged (R-10's addition): written once, never opened, no other write that night
    const symbols = countedSymbolsOf(plan, { night, links });
    let notJudged = !checkReadable ? 'check_date_unreadable' : dueS === null ? 'check_date_outside_calendar' : !symbols.ok ? 'peers_unreadable' : null;
    const checkId = !notJudged && dueS <= night ? wakeIdOf({ planId: plan.planId, reason: 'check_date', key: { date } }) : null;
    const checkWake = checkId ? lookup(checkId) : null;
    const notMovedId = checkId ? wakeIdOf({ planId: plan.planId, reason: NOT_JUDGED_REASON, key: { code: 'check_date_not_moved' } }) : null;
    const notMovedWake = notMovedId ? lookup(notMovedId) : null;
    if (!notJudged && checkWake && checkWake.state !== 'open' && checkWake.state !== 'scheduled') notJudged = 'check_date_not_moved';
    if (notJudged) {
      countUp(summary.plans.notJudged, notJudged);
      if (dueRequest) summary.requests.waiting += 1;
      const njId = notJudged === 'check_date_not_moved' ? notMovedId : wakeIdOf({ planId: plan.planId, reason: NOT_JUDGED_REASON, key: { code: notJudged } });
      const exists = notJudged === 'check_date_not_moved' ? notMovedWake : lookup(njId);
      if (!exists) {
        const detail = { checkDate: date === undefined ? null : date, dueSession: dueS, ...(symbols.ok ? {} : { peers: symbols.detail }), closedWakeId: notJudged === 'check_date_not_moved' ? checkId : null };
        const facts = { night, plan: { planId: plan.planId, rev: plan.rev ?? null, status: plan.status }, admission: admitted };
        const { wakeId, doc } = docOf({ plan, reason: NOT_JUDGED_REASON, key: { code: notJudged }, state: 'not_judged', dueSession: null, facts, detail });
        writes.push({ op: 'create', wakeId, doc });
        summary.wakes.created.not_judged += 1;
      }
      answers.push({ planId: plan.planId, userId: plan.userId, outcome: 'not_judged', code: notJudged, nextPossible: null });
      continue;
    }

    // the facts this night's wakes are decided on (rule 6)
    for (const l of symbols.left) countUp(summary.peersLeftOut, l.why);
    const countedSet = new Set(symbols.counted.map((c) => c.symbol));
    const facts = {
      night,
      nightCloseIso,
      plan: { planId: plan.planId, rev: plan.rev ?? null, status: plan.status, option: plan.choice?.option ?? null, healthState: plan.health?.state ?? null },
      admission: admitted,
      checkDate: { date, rule: plan.nextCheck?.rule ?? null, dueSession: dueS },
      symbols: { counted: symbols.counted, left: symbols.left },
      earnings: {
        window: { from: window.from, to: window.to, aheadSessions: window.aheadSessions },
        bySymbol: Object.fromEntries(symbols.counted.map((c) => [c.symbol, bySymbol[c.symbol] ?? { state: 'failed', reason: 'not_read' }])),
      },
      request: dueRequest ? { requestId: dueRequest.requestId, at: dueRequest.at ?? null, session: dueRequest.session } : null,
      ruleVersion,
    };

    const final = new Map(active.map((w) => [w.wakeId, { state: w.state, reason: w.reason, since: w.opened?.night ?? null, late: w.opened?.late === true }]));
    const create = (args) => {
      const made = docOf({ plan, facts, ...args });
      writes.push({ op: 'create', ...made });
      countUp(summary.wakes.created, args.state);
      final.set(made.wakeId, { state: args.state, reason: args.reason, since: args.state === 'open' ? night : null, late: args.late === true });
      return made.wakeId;
    };
    const openExisting = (w, late) => {
      writes.push({ op: 'update', wakeId: w.wakeId, from: w.state, patch: { state: 'open', opened: { night, nightCloseIso, late, ruleVersion, facts } } });
      summary.wakes.opened += 1;
      final.set(w.wakeId, { state: 'open', reason: w.reason, since: night, late });
    };
    const reinstate = (w, state, late) => {
      writes.push({
        op: 'update', wakeId: w.wakeId, from: w.state,
        patch: { state, withdrawn: null, reinstated: { night, ruleVersion, after: w.withdrawn ?? null }, ...(state === 'open' ? { opened: { night, nightCloseIso, late, ruleVersion, facts } } : {}) },
      });
      summary.wakes.reinstated += 1;
      final.set(w.wakeId, { state, reason: w.reason, since: state === 'open' ? night : null, late });
    };
    const suppressed = [];

    // (1) the check date
    if (checkId) {
      if (!checkWake) create({ reason: 'check_date', key: { date }, state: 'open', dueSession: dueS, late: dueS < night });
    }

    // (2) earnings, per counted symbol read tonight
    const recent = recentOf.get(plan.planId) ?? [];
    const allKnown = [...new Map([...active, ...recent].map((w) => [w.wakeId, w])).values()];
    const checkedSince = (dueSession, exceptId) => recent.some((w) => w.wakeId !== exceptId && typeof w.opened?.night === 'string' && w.opened.night >= dueSession);
    /** R-4: may a new earnings wake for (symbol, report) be made? null, or the suppressed code; and the wake it repeats. */
    const rewakeOf = (symbol, report, dueSession, id) => {
      const fired = recent.filter((w) => EARNINGS_REASONS.includes(w.reason) && w.key?.symbol === symbol && w.state === 'closed' && w.wakeId !== id && typeof w.closed?.night === 'string');
      const q = report.period;
      const samePeriod = q === null ? [] : fired.filter((w) => w.report?.period === q);
      let repeats;
      let spentSince;
      if (samePeriod.length > 0) {
        repeats = samePeriod;
        spentSince = (w) => w.report?.period === q;
      } else {
        const lo = sessionBefore(dueSession, REWAKE_NO_PERIOD_SESSIONS) ?? '0000-00-00';
        const hi = sessionAfter(dueSession, REWAKE_NO_PERIOD_SESSIONS) ?? '9999-99-99';
        repeats = fired.filter((w) => !(q !== null && w.report?.period != null && w.report.period !== q) && typeof w.dueSession === 'string' && w.dueSession >= lo && w.dueSession <= hi);
        const since = sessionBefore(night, REWAKE_NO_PERIOD_SESSIONS) ?? '0000-00-00';
        spentSince = (w) => typeof w.createdNight === 'string' && w.createdNight >= since;
      }
      if (repeats.length === 0) return { code: null, of: null };
      const first = [...repeats].sort((a, b) => (a.closed.night < b.closed.night ? -1 : a.closed.night > b.closed.night ? 1 : 0))[0];
      if (!(first.closed.night < dueSession)) return { code: 'earnings_already_checked', of: first.wakeId };
      const spent = allKnown.some((w) => w.wakeId !== id && EARNINGS_REASONS.includes(w.reason) && w.key?.symbol === symbol && typeof w.rewakeOf === 'string' && w.state !== 'withdrawn' && spentSince(w));
      return spent ? { code: 'earnings_rewake_spent', of: first.wakeId } : { code: null, of: first.wakeId };
    };
    const listed = new Map(); // symbol → Map(date → report)
    for (const c of symbols.counted) {
      const answer = facts.earnings.bySymbol[c.symbol];
      if (answer?.state !== 'read') continue;
      const reason = c.as === 'stock' ? 'earnings_own' : 'earnings_peer';
      const byDate = new Map();
      for (const r of answer.reports) if (r.date >= window.from && r.date <= window.to) (byDate.get(r.date) ?? byDate.set(r.date, []).get(r.date)).push(r);
      const reports = new Map([...byDate.keys()].sort().map((d) => [d, reportOf(d, byDate.get(d))]));
      listed.set(c.symbol, reports);
      for (const [d, report] of reports) {
        const dueD = dueSessionOf(d);
        if (dueD === null || (ahead !== null && dueD > ahead)) continue;
        const key = { symbol: c.symbol, date: d };
        const id = wakeIdOf({ planId: plan.planId, reason, key });
        const ex = lookup(id);
        const make = (state, late) => {
          const rw = rewakeOf(c.symbol, report, dueD, id);
          if (rw.code) { suppressed.push({ symbol: c.symbol, date: d, code: rw.code }); countUp(summary.earnings.suppressed, rw.code); return; }
          create({ reason, key, state, dueSession: dueD, report, rewakeOf: rw.of, late });
        };
        if (dueD > night) {
          if (!ex) make('scheduled', false);
          else if (ex.state === 'withdrawn') reinstate(ex, 'scheduled', false);
        } else if (dueD === night) {
          if (!ex) make('open', false);
          else if (ex.state === 'scheduled') openExisting(ex, false);
          else if (ex.state === 'withdrawn') reinstate(ex, 'open', false);
        } else {
          const since = checkedSince(dueD, id);
          if (!ex) { if (!since) make('open', true); }
          else if (ex.state === 'scheduled') { if (since) withdraw(ex, 'checked_since'); else openExisting(ex, true); }
          else if (ex.state === 'withdrawn') { if (!since) reinstate(ex, 'open', true); }
        }
      }
    }
    // a date that moved, vanished, left the read, or whose peer is left out: the old wake is withdrawn with a trace
    for (const w of active) {
      if (!EARNINGS_REASONS.includes(w.reason) || final.get(w.wakeId)?.state === 'withdrawn') continue;
      const symbol = w.key?.symbol;
      const d = w.key?.date;
      if (!countedSet.has(symbol)) { if (w.state === 'scheduled') { withdraw(w, 'peer_left_out'); final.set(w.wakeId, { ...final.get(w.wakeId), state: 'withdrawn' }); } continue; }
      if (facts.earnings.bySymbol[symbol]?.state !== 'read') continue;
      if (d < window.from) { if (w.state === 'scheduled') { withdraw(w, 'past_catch_up'); final.set(w.wakeId, { ...final.get(w.wakeId), state: 'withdrawn' }); } continue; }
      if (d > window.to) continue;
      const reports = listed.get(symbol) ?? new Map();
      if (reports.has(d)) continue;
      const others = [...reports.values()];
      const samePeriod = others.filter((r) => r.period !== null && r.period === w.report?.period);
      const pick = (samePeriod.length > 0 ? samePeriod : others)
        .map((r) => ({ r, gap: Math.abs(Date.parse(`${r.date}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) }))
        .sort((a, b) => a.gap - b.gap || (a.r.date < b.r.date ? -1 : 1))[0]?.r ?? null;
      const replacedBy = pick ? wakeIdOf({ planId: plan.planId, reason: w.reason, key: { symbol, date: pick.date } }) : null;
      withdraw(w, pick ? 'date_moved' : 'date_gone', replacedBy);
      final.set(w.wakeId, { ...final.get(w.wakeId), state: 'withdrawn' });
    }

    // (3) the player's request: it joins tonight's wake, or is tonight's wake
    if (dueRequest) {
      const key = { requestId: dueRequest.requestId };
      const id = wakeIdOf({ planId: plan.planId, reason: 'request', key });
      const ex = lookup(id);
      if (!ex) create({ reason: 'request', key, state: 'open', dueSession: dueRequest.session, late: dueRequest.session < night });
      writes.push({ op: 'request', planId: plan.planId, from: dueRequest.requestId, record: requestClosedRecordOf(ownRecord, { night, outcome: 'woken', wakeId: id, nowIso: nowIso ?? null }) });
      summary.requests.woken += 1;
    }

    // the plan's answer: one wake a night, every reason that applies (its open documents together)
    const open = [...final.entries()].filter(([, v]) => v.state === 'open');
    for (const [id] of open) if (active.some((w) => w.wakeId === id && w.state === 'open')) summary.wakes.stillOpen += 1;
    if (open.length > 0) {
      const reasons = [...new Set(open.map(([, v]) => v.reason))].sort();
      summary.plans.woken += 1;
      for (const r of reasons) countUp(summary.wokenBy, r);
      answers.push({
        planId: plan.planId, userId: plan.userId, outcome: 'woken', reasons, wakeIds: open.map(([id]) => id).sort(),
        since: minOf(open.map(([, v]) => v.since)), late: open.some(([, v]) => v.late), left: symbols.left, suppressed,
      });
      continue;
    }
    summary.plans.notWoken.not_due += 1;
    const ahead2 = [...listed.values()].flatMap((m) => [...m.keys()]).map(dueSessionOf).filter((d) => typeof d === 'string' && d > night);
    // a heads-up still scheduled for tonight or before (its read failed) can open, late, on the next session
    const scheduledDue = [...final.entries()].filter(([, v]) => v.state === 'scheduled')
      .map(([id]) => active.find((w) => w.wakeId === id)?.dueSession ?? writes.find((x) => x.op === 'create' && x.wakeId === id)?.doc.dueSession)
      .map((d) => (typeof d === 'string' && d > night ? d : sessionAfter(night, 1)));
    answers.push({
      planId: plan.planId, userId: plan.userId, outcome: 'not_woken', code: 'not_due',
      nextPossible: minOf([dueS > night ? dueS : null, ...ahead2, ...scheduledDue]), left: symbols.left, suppressed,
    });
  }

  // open and scheduled wakes of plans not handed in: left as they are, counted
  summary.plans.wakesOfPlansNotRead = [...activeOf.keys()].filter((id) => !handedIn.has(id)).length;
  summary.writes = writes.length;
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
