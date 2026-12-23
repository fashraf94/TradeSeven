// api/_utils/planWakes/replay.test.js
//
// THE REPLAY (beta task 3.1, session 1, the build prompt's section 3.2): "the right plans are flagged on replayed nights".
// The made-up world of __fixtures__/replayNights.js is walked night by night over 32 sessions that cross two holidays,
// two half days and every weekend between; each night's wakes are held to the expected wakes written there by hand.
// The earnings read goes through the real reader (formMarket.js readEarningsDates, `withReports: true`) against a fake
// vendor, in batches (earnings.js), so no request leaves this file. After each night a stand-in for task 3.2 answers the
// woken plans, closes their wakes and moves their check date through nextCheckAfterCheck, as 3.2 will.
//
// Each night is also held to: a second run writes nothing new (rule 8); the read contract decides the same as the whole
// store (rules.js); every input is deep-frozen, so the decision cannot change a plan or anything else it is handed
// (rule 5); every wake made can be rebuilt from its stored facts alone (rule 6). The last rows print the number the report
// leads with: paid checks per plan per 21 sessions, by reason, over the 32 nights and over a whole quarter.

import { createHash } from 'node:crypto';
import { describe, it, expect, beforeAll } from 'vitest';
import { decideNight, wakeIdsToReadOf, WAKE_HISTORY_SESSIONS, WAKE_FIELDS_READ, PLAN_FIELDS_READ } from './rules.js';
import { earningsBatchesOf, earningsBySymbolOf, earningsWindowOf, HEADS_UP_SESSIONS } from './earnings.js';
import { countedSymbolsOf } from './peers.js';
import { nextCheckAfterCheck } from './intervals.js';
import { checkRequestOf, requestSessionOf } from './requests.js';
import { dueSessionOf, sessionBefore, wakeIdOf, EARNINGS_REASONS } from './model.js';
import { readEarningsDates } from '../sharedResearch/formMarket.js';
// the job will read the map and hand the rules its answer; a test may call the reader (the map's census names shipped code)
import { peerMapLinksDueOf } from '../sharedResearch/peerMap.js';
import { sessionAfter } from '../sharedResearch/formSchedule.js';
import { getSessionForDate } from '../../../src/utils/marketCalendar.js';
import * as F from './__fixtures__/replayNights.js';
import { REPLAY_V1_DIGESTS } from './__fixtures__/replayV1Digests.js';

const deepFreeze = (v) => {
  if (v && typeof v === 'object' && !Object.isFrozen(v)) { Object.freeze(v); for (const k of Object.keys(v)) deepFreeze(v[k]); }
  return v;
};
const frozenCopy = (v) => deepFreeze(structuredClone(v));
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10);
const runTimeOf = (night) => `${nextDay(night)}T11:45:00.000Z`;
/** The peer map as the job hands it in on `night`: every link id on the record, and the ids peerMapLinksDueOf answers. */
const peerMapOn = (night, links) => ({ linkIds: links.map((l) => l.linkId), dueLinkIds: peerMapLinksDueOf(night, { links }).map((l) => l.linkId) });
/** A plan as the field mask PLAN_FIELDS_READ reads it: only the named paths, however deep. */
function maskedPlan(p) {
  const out = {};
  for (const path of PLAN_FIELDS_READ) {
    const parts = path.split('.');
    let src = p;
    let dst = out;
    for (let i = 0; i < parts.length; i += 1) {
      if (src === null || typeof src !== 'object' || !Object.hasOwn(src, parts[i])) break;
      if (i === parts.length - 1) dst[parts[i]] = structuredClone(src[parts[i]]);
      else { dst[parts[i]] = dst[parts[i]] ?? {}; dst = dst[parts[i]]; src = src[parts[i]]; }
    }
  }
  return out;
}
/** A stored wake as the field mask WAKE_FIELDS_READ reads it (the read contract's parts 2 and 3). */
function maskedWake(w) {
  const out = {};
  for (const path of WAKE_FIELDS_READ) {
    const [head, tail] = path.split('.');
    if (!Object.hasOwn(w, head)) continue;
    if (!tail) out[head] = structuredClone(w[head]);
    else if (w[head] && typeof w[head] === 'object' && Object.hasOwn(w[head], tail)) out[head] = { ...(out[head] ?? {}), [tail]: structuredClone(w[head][tail]) };
    else if (w[head] === null) out[head] = null;
  }
  return out;
}

/** A fake EODHD calendar: the rows of the asked symbols inside [from, to], as the vendor's rows carry them. */
const vendorFetch = (table, failed, counter) => async (url) => {
  counter.calls += 1;
  if (failed) return { ok: false, status: 503, json: async () => ({}) };
  const u = new URL(url);
  const symbols = u.searchParams.get('symbols').split(',').map((c) => c.replace(/\.US$/, ''));
  const from = u.searchParams.get('from');
  const to = u.searchParams.get('to');
  const rows = [];
  for (const s of symbols) {
    for (const r of table[s] ?? []) {
      if (r.date >= from && r.date <= to) rows.push({ code: `${s}.US`, report_date: r.date, date: r.period, before_after_market: r.timing, currency: 'USD', actual: null, estimate: null, difference: null, percent: null });
    }
  }
  return { ok: true, status: 200, json: async () => ({ type: 'Earnings', earnings: rows }) };
};

/** The night's read, as session 2's job will make it: batches of the counted symbols through readEarningsDates. */
async function readNight(night, symbols, table, failed) {
  const window = earningsWindowOf(night);
  const counter = { calls: 0 };
  const batches = [];
  for (const b of earningsBatchesOf(symbols)) {
    batches.push({ symbols: b, answer: await readEarningsDates({ symbols: b, from: window.from, to: window.to, apiKey: 'test-key', fetchImpl: vendorFetch(table, failed, counter), withReports: true }) });
  }
  return { ...earningsBySymbolOf({ symbols, batches }), calls: counter.calls };
}

/** The rule-6 "second reader": the reason a created wake was made, from the stored document alone. */
function rebuiltFromStored(doc) {
  const f = doc.facts;
  const night = doc.createdNight;
  if (doc.reason === 'check_date') {
    return f.checkDate.date === doc.key.date && dueSessionOf(doc.key.date) === doc.dueSession && doc.dueSession <= night && doc.state === 'open';
  }
  if (EARNINGS_REASONS.includes(doc.reason)) {
    const answer = f.earnings.bySymbol[doc.key.symbol];
    const listed = answer?.state === 'read' && answer.reports.some((r) => r.date === doc.key.date);
    const own = doc.reason === 'earnings_own' ? f.symbols.counted[0].symbol === doc.key.symbol : f.symbols.counted.slice(1).some((c) => c.symbol === doc.key.symbol);
    const due = dueSessionOf(doc.key.date) === doc.dueSession;
    const when = doc.state === 'scheduled' ? doc.dueSession > night && doc.dueSession <= sessionAfter(night, HEADS_UP_SESSIONS) : doc.dueSession <= night;
    // D-10: the report is from the session the plan was made or later, read from the wake's own facts
    const made = f.plan.madeSession === requestSessionOf(f.plan.createdAt) && doc.dueSession >= f.plan.madeSession;
    // and its first entry of the dates read is this night's, its own date among them
    const noted = doc.datesRead?.length === 1 && doc.datesRead[0].night === night && doc.datesRead[0].dates.includes(doc.key.date);
    return listed && own && due && when && made && noted;
  }
  if (doc.reason === 'request') return f.request?.requestId === doc.key.requestId && f.request.session === doc.key.session && f.request.session <= night && doc.state === 'open';
  return false;
}

/** Walk `nights` over `plans`, as the job and task 3.2 would. Returns every night's record and the paid checks. */
async function walk({ nights, plans, newPlans = [], vendorOn, failedNights = [], admissionOn, requestEvents = [], stopEvents = [], monitor = {}, links = [] }) {
  const world = { plans: new Map(plans.map((p) => [p.planId, structuredClone(p)])), wakes: new Map(), requests: new Map() };
  const records = [];
  const checks = [];
  const requestAnswers = [];
  for (let i = 0; i < nights.length; i += 1) {
    const night = nights[i];
    for (const n of newPlans.filter((x) => x.beforeNight === i)) world.plans.set(n.plan.planId, structuredClone(n.plan));
    for (const ev of requestEvents.filter((e) => e.beforeNight === i)) {
      const got = checkRequestOf({ uid: ev.uid, planId: ev.planId, requestId: ev.requestId, nowIso: ev.nowIso, plan: world.plans.get(ev.planId) ?? null, record: world.requests.get(ev.planId) ?? null });
      requestAnswers.push({ ev, got });
      if (got.ok && !got.replay) world.requests.set(ev.planId, got.record);
    }
    for (const ev of stopEvents.filter((e) => e.beforeNight === i)) {
      const p = world.plans.get(ev.planId);
      world.plans.set(ev.planId, { ...p, status: 'ended', ended: { at: ev.nowIso, by: 'player', reason: 'player_stopped' }, rev: p.rev + 1 });
    }
    // the plans the job reads: every followed plan, and every plan an open or scheduled wake or an open request names
    const named = new Set([...world.wakes.values()].filter((w) => w.state === 'scheduled' || w.state === 'open').map((w) => w.planId));
    for (const r of world.requests.values()) if (r.open) named.add(r.planId);
    const handed = [...world.plans.values()].filter((p) => p.status === 'following' || named.has(p.planId));
    const admission = admissionOn(i);
    const peerMap = peerMapOn(night, links);
    const symbols = [...new Set(handed.filter((p) => p.status === 'following' && admission[p.userId])
      .flatMap((p) => { const c = countedSymbolsOf(p, { peerMap }); return c.ok ? c.counted.map((x) => x.symbol) : []; }))];
    const earnings = await readNight(night, symbols, vendorOn(i), failedNights.includes(i));
    const base = { night, nowIso: runTimeOf(night), plans: handed, admission, earnings: { bySymbol: earnings.bySymbol, state: earnings.state, counts: earnings.counts }, requests: [...world.requests.values()], peerMap };
    const input = frozenCopy({ ...base, wakes: [...world.wakes.values()] });
    const inputJson = JSON.stringify(input);
    const result = decideNight(input);
    // the read contract: (1) the ids wakeIdsToReadOf names, whole; (2) every scheduled or open wake; (3) every earnings
    // wake opened or withdrawn in the last 63 sessions, every other wake opened since the read's window began. Parts 2
    // and 3 through the field mask WAKE_FIELDS_READ.
    const probeIds = new Set(wakeIdsToReadOf(frozenCopy(base)));
    const historyFrom = sessionBefore(night, WAKE_HISTORY_SESSIONS);
    const windowFrom = earningsWindowOf(night).from;
    const inHistory = (d) => typeof d === 'string' && d >= historyFrom;
    const contractWakes = [...world.wakes.values()].filter((w) => probeIds.has(w.wakeId) || w.state === 'scheduled' || w.state === 'open'
      || (EARNINGS_REASONS.includes(w.reason) ? inHistory(w.opened?.night) || inHistory(w.withdrawn?.night) : typeof w.opened?.night === 'string' && w.opened.night >= windowFrom));
    const contractRead = contractWakes.map((w) => (probeIds.has(w.wakeId) ? w : maskedWake(w)));
    const masked = contractRead.filter((w, k) => w !== contractWakes[k]).length;
    // the plans too, through PLAN_FIELDS_READ: the decision reads nothing of a plan the mask leaves out
    const contract = decideNight(frozenCopy({ ...base, plans: base.plans.map(maskedPlan), wakes: contractRead }));
    // apply the writes, as the store will
    const applyErrors = [];
    for (const w of result.writes) {
      if (w.op === 'create') { if (world.wakes.has(w.wakeId)) applyErrors.push(`create over ${w.wakeId}`); world.wakes.set(w.wakeId, structuredClone(w.doc)); }
      else if (w.op === 'update') { const cur = world.wakes.get(w.wakeId); if (!cur || cur.state !== w.from) applyErrors.push(`update from ${w.from} on ${cur?.state}`); world.wakes.set(w.wakeId, { ...cur, ...structuredClone(w.patch) }); }
      else if (w.op === 'request') { const cur = world.requests.get(w.planId); if (cur?.open?.requestId !== w.from) applyErrors.push(`request from ${w.from}`); world.requests.set(w.planId, structuredClone(w.record)); }
      else applyErrors.push(`unknown op ${w.op}`);
    }
    const rerun = decideNight(frozenCopy({ ...base, nowIso: `${nextDay(night)}T12:45:00.000Z`, requests: [...world.requests.values()], wakes: [...world.wakes.values()] }));
    // the same night again under a newer rule version: a past night's decision is never changed
    const rerunV2 = decideNight(frozenCopy({ ...base, nowIso: `${nextDay(night)}T13:45:00.000Z`, requests: [...world.requests.values()], wakes: [...world.wakes.values()], ruleVersion: 'plan-wake/3' }));
    // the stand-in for task 3.2: answer each woken plan (all its open wakes, one check), then move its check date
    const failedRead = earnings.state === 'failed';
    for (const a of result.plans) {
      if (a.outcome !== 'woken' || (monitor.unanswered?.[a.planId] ?? []).includes(i)) continue;
      for (const w of world.wakes.values()) {
        if (w.planId === a.planId && w.state === 'open') world.wakes.set(w.wakeId, { ...w, state: 'closed', closed: { night, checkId: `check:${a.planId}:${night}`, at: result.nightCloseIso } });
      }
      checks.push({ planId: a.planId, i, night, reasons: a.reasons });
      if ((monitor.leavesDate?.[a.planId] ?? []).includes(i)) continue;
      const p = world.plans.get(a.planId);
      const health = monitor.healthAfter?.[a.planId]?.[i];
      const healthState = health ?? p.health.state;
      const counted = countedSymbolsOf(p, { peerMap });
      // the night's answer per symbol, as the wake stores it: a symbol not read is never "no report" (intervals.js)
      const next = nextCheckAfterCheck({ night, option: p.choice.option, healthState, symbols: counted.counted.map((c) => c.symbol), earnings: { bySymbol: earnings.bySymbol } });
      if (failedRead && next.earningsRead !== 'failed') throw new Error(`night ${i}: a failed read must give a failed next check`);
      world.plans.set(a.planId, { ...p, rev: p.rev + 1, health: { state: healthState, at: null, reason: null }, nextCheck: { ...p.nextCheck, date: next.date, rule: next.rule, earningsSymbol: next.earningsSymbol } });
    }
    const inContract = new Set(contractWakes.map((w) => w.wakeId));
    const leftOut = input.wakes.filter((w) => !inContract.has(w.wakeId));
    const leftOutByHistory = leftOut.filter((w) => typeof w.opened?.night === 'string').length;
    records.push({ i, night, input, inputJson, result, contract, rerun, rerunV2, probeIds, masked, contractSize: contractWakes.length, storeSize: input.wakes.length, leftOutByHistory, leftOutNeverOpened: leftOut.length - leftOutByHistory, calls: earnings.calls, applyErrors });
  }
  return { records, checks, requestAnswers, world };
}

/** A plan's answer on a night, in the fixture's words. */
const wordOf = (a) => (a.outcome === 'woken' ? a.reasons : a.outcome === 'not_judged' ? `not_judged:${a.code}` : a.outcome === 'ended' ? 'ended' : a.code);

let main;
let quarter;
let half;
/** Half a year of sessions from the quarter's first, walked on the calendar (no hand-written nights: the properties only). */
const HALF_YEAR = (() => { const out = [F.QUARTER_SESSIONS[0]]; while (out.length < 126) out.push(sessionAfter(out.at(-1), 1)); return out; })();
beforeAll(async () => {
  main = await walk({
    nights: F.SESSIONS, plans: F.PLANS, newPlans: F.NEW_PLANS, vendorOn: F.vendorOn, failedNights: F.FAILED_READ_NIGHTS, admissionOn: F.admissionOn,
    requestEvents: F.REQUEST_EVENTS, stopEvents: F.STOP_EVENTS, monitor: F.MONITOR, links: F.LINKS,
  });
  quarter = await walk({
    nights: F.QUARTER_SESSIONS, plans: F.QUARTER_PLANS, vendorOn: F.quarterVendorOn,
    admissionOn: () => Object.fromEntries(F.QUARTER_PLANS.map((p) => [p.userId, 'owner'])),
  });
  half = await walk({
    nights: HALF_YEAR, plans: F.QUARTER_PLANS, vendorOn: F.quarterVendorOn,
    admissionOn: () => Object.fromEntries(F.QUARTER_PLANS.map((p) => [p.userId, 'owner'])),
  });
  // 221 nights, each decided six times: a ceiling well above its time on a loaded machine (the default hook ceiling is 10 s)
}, 120_000);
const allRecords = () => [...main.records, ...quarter.records, ...half.records];

describe('the fixture\'s calendar, counted by hand', () => {
  it('32 sessions, then a quarter of 63, each the session after the one before; the holidays and half days it crosses', () => {
    expect(F.SESSIONS).toHaveLength(32);
    expect(F.QUARTER_SESSIONS).toHaveLength(63);
    for (let i = 1; i < F.QUARTER_SESSIONS.length; i += 1) expect(sessionAfter(F.QUARTER_SESSIONS[i - 1], 1)).toBe(F.QUARTER_SESSIONS[i]);
    for (const d of F.HOLIDAYS_CROSSED) expect(getSessionForDate(d).isTradingDay).toBe(false);
    for (const d of F.HALF_DAYS_CROSSED) expect(getSessionForDate(d).isEarlyClose).toBe(true);
    // a weekend inside: Fri 20 Nov to Mon 23 Nov
    expect(F.SESSIONS[4]).toBe('2026-11-20');
    expect(F.SESSIONS[5]).toBe('2026-11-23');
  });
});

describe('the replay: 32 nights, the right plans flagged', () => {
  it('every plan, every night, as written by hand', () => {
    const wrong = [];
    for (const r of main.records) {
      for (const [planId, byNight] of Object.entries(F.EXPECTED_NIGHTS)) {
        const a = r.result.plans.find((x) => x.planId === planId);
        const last = F.LAST_NIGHT_HANDED_IN[planId];
        if (r.i < (F.FIRST_NIGHT_HANDED_IN[planId] ?? 0)) { if (a) wrong.push(`${planId} night ${r.i}: handed in before it was made`); continue; }
        if (last !== undefined && r.i > last) { if (a) wrong.push(`${planId} night ${r.i}: handed in after its end`); continue; }
        const want = byNight[r.i] ?? 'not_due';
        if (!a) { wrong.push(`${planId} night ${r.i}: no answer, want ${JSON.stringify(want)}`); continue; }
        if (JSON.stringify(wordOf(a)) !== JSON.stringify(want)) wrong.push(`${planId} night ${r.i} (${r.night}): got ${JSON.stringify(wordOf(a))}, want ${JSON.stringify(want)}`);
      }
    }
    expect(wrong).toEqual([]);
  });
  it('every night is decided (none refused), and no plan has two answers on one night: one wake per plan per night', () => {
    for (const r of main.records) {
      expect(r.result.ok).toBe(true);
      const ids = r.result.plans.map((a) => a.planId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
  it('the free heads-ups: each `scheduled` wake made on the night written by hand, and no other', () => {
    const made = main.records.flatMap((r) => r.result.writes.filter((w) => w.op === 'create' && w.doc.state === 'scheduled').map((w) => [w.doc.planId, r.i, w.doc.key.symbol, w.doc.key.date]));
    expect(made).toEqual([...F.EXPECTED_SCHEDULED]);
  });
  it('withdrawn wakes, each with its trace: a date moved (naming the new wake), gone, a peer left out, a plan ended', () => {
    const got = main.records.flatMap((r) => r.result.writes.filter((w) => w.op === 'update' && w.patch.state === 'withdrawn').map((w) => {
      const doc = main.world.wakes.get(w.wakeId);
      return [doc.planId, r.i, doc.key.symbol, doc.key.date, w.patch.withdrawn.why, w.patch.withdrawn.replacedBy];
    }));
    const want = F.EXPECTED_WITHDRAWN.map(([planId, i, symbol, date, why, newDate]) => [planId, i, symbol, date, why,
      newDate ? wakeIdOf({ planId, reason: symbol === main.world.plans.get(planId).choice.symbol ? 'earnings_own' : 'earnings_peer', key: { symbol, date: newDate } }) : null]);
    expect(got).toEqual(want);
  });
  it('a moved date after its wake fired: one re-wake naming the wake it repeats and the night that one was checked, then no more (with and with no fiscal period)', () => {
    const got = main.records.flatMap((r) => r.result.writes.filter((w) => w.op === 'create' && w.doc.rewakeOf).map((w) => [w.doc.planId, r.i, w.doc.key.symbol, w.doc.key.date, w.doc.rewakeOf, w.doc.rewakeOfNight]));
    const want = F.EXPECTED_REWAKES.map(([planId, i, symbol, date, firstDate, checked]) => [planId, i, symbol, date, wakeIdOf({ planId, reason: 'earnings_own', key: { symbol, date: firstDate } }), F.SESSIONS[checked]]);
    expect(got).toEqual(want);
    for (const [planId, nights, code] of F.EXPECTED_SUPPRESSED) {
      const on = main.records.filter((r) => r.result.plans.find((a) => a.planId === planId)?.suppressed?.some((s) => s.code === code)).map((r) => r.i);
      expect(on, planId).toEqual(nights);
    }
  });
  it('the failed read (night 20): every symbol stored as failed; no plan woken by earnings; nothing withdrawn; the check date still woken', () => {
    const r = main.records[20];
    expect(r.result.summary.earnings.state).toBe('failed');
    expect(Object.values(r.input.earnings.bySymbol).every((v) => v.state === 'failed' || v.state === 'unknown')).toBe(true);
    expect(r.result.plans.filter((a) => a.outcome === 'woken').map((a) => [a.planId, a.reasons])).toEqual([['plan-e2', ['check_date']]]);
    expect(r.result.writes.filter((w) => w.op === 'update' && w.patch.state === 'withdrawn')).toEqual([]);
    // the heads-up due that night stays scheduled, and opens late the next night (EXPECTED_LATE)
    const e1 = main.records[21].result.plans.find((a) => a.planId === 'plan-e1');
    expect(e1.late).toBe(true);
    // every wake opened late on any night, made late (`create`) or a heads-up opened late (`update`), and no other
    const lateOf = (w) => (w.op === 'create' ? w.doc.opened?.late === true : w.op === 'update' && w.patch.state === 'open' && w.patch.opened.late === true);
    const late = main.records.flatMap((x) => x.result.writes.filter(lateOf).map((w) => [w.planId, x.i, main.world.wakes.get(w.wakeId).reason]));
    expect(late).toEqual([...F.EXPECTED_LATE]);
  });
  it('every date each earnings wake read, with the night it was read, as written by hand: a withdrawn one goes on reading, a failed night has no entry', () => {
    const got = [...main.world.wakes.values()].filter((w) => EARNINGS_REASONS.includes(w.reason))
      .map((w) => [w.planId, w.key.symbol, w.key.date, w.datesRead.map((e) => [F.SESSIONS.indexOf(e.night), e.dates])])
      .sort((a, b) => (a.slice(0, 3).join() < b.slice(0, 3).join() ? -1 : 1));
    expect(got).toEqual([...F.EXPECTED_DATES_READ]);
    // a wake that reads no schedule has none
    for (const w of main.world.wakes.values()) if (!EARNINGS_REASONS.includes(w.reason)) expect(w.datesRead, w.reason).toBe(null);
    // three sessions ahead, its own, and five after it: never more than nine nights
    for (const walked of [main, quarter, half]) for (const w of walked.world.wakes.values()) expect(w.datesRead?.length ?? 0).toBeLessThanOrEqual(9);
  });
  it('a check date unanswered for three nights is one open wake that says since when', () => {
    for (const [planId, i, since] of F.EXPECTED_SINCE) expect(main.records[i].result.plans.find((a) => a.planId === planId).since).toBe(since);
    const fWakes = [...main.world.wakes.values()].filter((w) => w.planId === 'plan-f' && w.key.date === '2026-11-20');
    expect(fWakes).toHaveLength(1);
    expect(fWakes[0].closed.night).toBe('2026-11-24');
  });
  it('peers left out, named with their link ids and why, on every night they are out', () => {
    for (const [planId, first, last, symbol, why] of F.EXPECTED_LEFT) {
      for (const r of main.records) {
        const a = r.result.plans.find((x) => x.planId === planId);
        const left = (a.left ?? []).find((l) => l.symbol === symbol);
        if (r.i >= first && r.i <= last) expect(left, `${planId} ${r.i}`).toMatchObject({ symbol, why });
        else expect(left, `${planId} ${r.i}`).toBeUndefined();
      }
    }
    // K2's peer is kept by its live other link, and says which link keeps it
    const k2 = main.world.wakes.get(wakeIdOf({ planId: 'plan-k2', reason: 'earnings_peer', key: { symbol: 'KMQ', date: '2026-12-16' } }));
    expect(k2.opened.facts.symbols.counted.find((c) => c.symbol === 'KMQ')).toMatchObject({ linkIds: ['L-K2', 'L-K3'], liveLinkIds: ['L-K3'] });
  });
  it('the requests: answered by hand (open, too soon, a replay, another player\'s, malformed), joined, closed when the plan ends, left open on a plan not judged', () => {
    for (const { ev, got } of main.requestAnswers) {
      if (ev.want.ok) expect(got, ev.requestId).toMatchObject({ ok: true, replay: ev.want.replay === true, request: { requestId: ev.requestId, session: ev.want.session } });
      else expect(got, ev.requestId).toEqual({ ok: false, code: ev.want.code, ...(ev.want.allowedFrom ? { allowedFrom: ev.want.allowedFrom } : {}) });
    }
    for (const [planId, requestId, i, outcome] of F.EXPECTED_REQUESTS_CLOSED) {
      const rec = main.world.requests.get(planId);
      expect(rec.recent.find((x) => x.requestId === requestId), requestId).toMatchObject({ outcome, night: F.SESSIONS[i] });
    }
    for (const [planId, requestId] of F.EXPECTED_REQUESTS_WAITING) expect(main.world.requests.get(planId).open.requestId).toBe(requestId);
    // N's plan ended with its request open: no wake was opened for it
    expect([...main.world.wakes.values()].filter((w) => w.planId === 'plan-n')).toEqual([]);
  });
  it('a plan not judged is written once, as `not_judged`, and never opened', () => {
    const nj = [...main.world.wakes.values()].filter((w) => w.state === 'not_judged').map((w) => [w.planId, w.key.code, w.createdNight]).sort();
    expect(nj).toEqual([
      ['plan-p1', 'check_date_unreadable', '2026-11-16'],
      ['plan-p2', 'check_date_outside_calendar', '2026-11-16'],
      ['plan-p3', 'check_date_not_moved', '2026-11-18'],
      ['plan-p4', 'peers_unreadable', '2026-11-16'],
    ]);
    expect([...main.world.wakes.values()].filter((w) => w.planId === 'plan-p3' && w.state === 'open')).toEqual([]);
  });
});

describe('the replay: what holds every night', () => {
  it('rule 8: a second run of the same night writes nothing new, and answers every plan the same, under this rule version or a newer one', () => {
    for (const r of allRecords()) {
      expect(r.rerun.writes, r.night).toEqual([]);
      expect(r.rerunV2.writes, `${r.night} under plan-wake/3`).toEqual([]);
      expect(r.rerunV2.plans, `${r.night} under plan-wake/3`).toEqual(r.rerun.plans);
      // every field of every answer, not only its outcome: since when, late, left out, suppressed, the night's close
      expect(r.rerun.plans, r.night).toEqual(r.result.plans);
    }
  });
  it('the summary agrees with the night\'s answers, count by count (rule 9 and R-10: "counted in the summary")', () => {
    const by = (list) => list.reduce((o, k) => { o[k] = (o[k] ?? 0) + 1; return o; }, {});
    for (const r of allRecords()) {
      const s = r.result.summary;
      const a = r.result.plans;
      const count = (f) => a.filter(f).length;
      const woken = a.filter((x) => x.outcome === 'woken');
      expect(s.plans.read, r.night).toBe(a.length);
      expect(s.plans.woken, r.night).toBe(woken.length);
      expect(s.plans.ended, r.night).toBe(count((x) => x.outcome === 'ended'));
      expect(s.plans.notWoken, r.night).toEqual({ not_due: count((x) => x.code === 'not_due'), not_admitted: count((x) => x.code === 'not_admitted') });
      expect(s.plans.notJudged, r.night).toEqual(by(a.filter((x) => x.outcome === 'not_judged').map((x) => x.code)));
      expect(s.plans.considered, r.night).toBe(a.length - s.plans.ended - s.plans.notWoken.not_admitted);
      expect(s.wokenBy, r.night).toEqual({ check_date: 0, earnings_own: 0, earnings_peer: 0, request: 0, ...by(woken.flatMap((x) => x.reasons)) });
      expect(s.openWakes, r.night).toBe(woken.reduce((n, x) => n + x.wakeIds.length, 0));
      expect(s.peersLeftOut, r.night).toEqual({ link_gone: 0, link_due: 0, ...by(a.flatMap((x) => (x.left ?? []).map((l) => l.why))) });
      expect(s.earnings.suppressed, r.night).toEqual(by(a.flatMap((x) => (x.suppressed ?? []).map((q) => q.code))));
      const openOf = new Set(r.input.requests.filter((q) => q.open).map((q) => q.planId));
      expect(s.requestsWaiting, r.night).toBe(count((x) => (x.code === 'not_admitted' || x.outcome === 'not_judged') && openOf.has(x.planId)));
      const handed = new Set(a.map((x) => x.planId));
      expect(s.plans.wakesOfPlansNotRead, r.night).toBe(new Set(r.input.wakes.filter((w) => (w.state === 'open' || w.state === 'scheduled') && !handed.has(w.planId)).map((w) => w.planId)).size);
      expect(s.changes.writes, r.night).toBe(r.result.writes.length);
    }
    // not vacuous: each count is reached somewhere in the walks
    const sum = (f) => allRecords().reduce((n, r) => n + f(r.result.summary), 0);
    for (const [name, f] of Object.entries({
      notAdmitted: (s) => s.plans.notWoken.not_admitted, notJudged: (s) => Object.values(s.plans.notJudged).reduce((n, v) => n + v, 0),
      ended: (s) => s.plans.ended, request: (s) => s.wokenBy.request, peer: (s) => s.wokenBy.earnings_peer, leftOut: (s) => s.peersLeftOut.link_gone + s.peersLeftOut.link_due,
      suppressed: (s) => Object.values(s.earnings.suppressed).reduce((n, v) => n + v, 0), waiting: (s) => s.requestsWaiting,
    })) expect(sum(f), name).toBeGreaterThan(0);
  });
  it('the writes apply cleanly: each create is new, each update finds the state it read, each request record the request it closes', () => {
    for (const r of allRecords()) expect(r.applyErrors, r.night).toEqual([]);
  });
  it('the read contract: the ids wakeIdsToReadOf names, every open or scheduled wake and a quarter (63 sessions) of history decide exactly as the whole store', () => {
    let smaller = 0;
    let leftOut = 0;
    for (const r of allRecords()) {
      expect({ plans: r.contract.plans, writes: r.contract.writes, summary: r.contract.summary }, r.night).toEqual({ plans: r.result.plans, writes: r.result.writes, summary: r.result.summary });
      for (const id of r.result.consulted) expect(r.probeIds.has(id), `${r.night} ${id}`).toBe(true);
      if (r.contractSize < r.storeSize) smaller += 1;
      leftOut += r.storeSize - r.contractSize;
    }
    const by = (rs) => rs.filter((r) => r.contractSize < r.storeSize).map((r) => `${r.i}:${r.storeSize - r.contractSize}`).join(' ');
    const sum = (k) => allRecords().reduce((n, r) => n + r[k], 0);
    console.log(`[replay] read contract, nights reading fewer (night:left out): 32 nights ${by(main.records)} | quarter ${by(quarter.records)} | half year ${by(half.records)}`);
    console.log(`[replay] read contract: ${smaller} of ${allRecords().length} nights read fewer wakes than the store held; ${leftOut} wake-reads left out in all (${sum('leftOutNeverOpened')} never opened, ${sum('leftOutByHistory')} opened before the history), with the same decision`);
    // not vacuous: the history's cut is reached (a wake opened before it), and the field mask is applied (C-6: the
    // decision reads only WAKE_FIELDS_READ of parts 2 and 3). A never-opened wake is now read while it was withdrawn in
    // the history (63 sessions), so no fixture here is old enough to leave one out: the count is printed, not held.
    expect(sum('leftOutByHistory')).toBeGreaterThan(0);
    console.log(`[replay] read contract: ${sum('masked')} wake-reads through the field mask, with the same decision`);
    expect(sum('masked')).toBeGreaterThan(100);
  });
  it('rule 5: the decision writes only wake documents and request records, never a plan or an event entry, and changes nothing it is handed (all frozen)', () => {
    for (const r of main.records) {
      for (const w of r.result.writes) expect(['create', 'update', 'request']).toContain(w.op);
      // the input is frozen (a write to it throws), and is the same after the decision as before it
      expect(JSON.stringify(r.input), r.night).toBe(r.inputJson);
    }
  });
  it('rule 6: every wake made can be rebuilt from its stored facts alone; each carries the plan\'s id and revision, the night and the rule version', () => {
    let n = 0;
    for (const r of main.records) {
      for (const w of r.result.writes.filter((x) => x.op === 'create' && x.doc.state !== 'not_judged')) {
        n += 1;
        expect(rebuiltFromStored(w.doc), `${r.night} ${w.doc.reason} ${JSON.stringify(w.doc.key)}`).toBe(true);
        expect(w.doc).toMatchObject({ planId: expect.any(String), planRev: expect.any(Number), createdNight: r.night, ruleVersion: 'plan-wake/2' });
        expect(w.doc.facts.plan).toMatchObject({ planId: w.doc.planId, rev: w.doc.planRev });
      }
    }
    expect(n).toBeGreaterThan(60);
  });
});

describe('THE DARK TEST (ruling 7): with the price-move wake\'s switch off, every night decides exactly as rule version 1 did', () => {
  // __fixtures__/replayV1Digests.js: made once by rule version 1's own code, before rule version 2 was written
  const textOf = (r) => JSON.stringify({ result: r.result, rerun: r.rerun });
  const digestOf = (r) => createHash('sha256').update(textOf(r).replaceAll(/plan-wake\/\d+/g, 'plan-wake/N'), 'utf8').digest('hex').slice(0, 16);
  it('all 221 nights of the three walks: each night\'s whole decision and its second run, but for the version\'s stamp', () => {
    expect([main.records.length, quarter.records.length, half.records.length]).toEqual([32, 63, 126]);
    for (const [name, walked] of [['main', main], ['quarter', quarter], ['half', half]]) {
      const got = walked.records.map(digestOf);
      const differ = got.map((d, i) => (d === REPLAY_V1_DIGESTS[name][i] ? null : `${name} night ${i} (${walked.records[i].night})`)).filter(Boolean);
      expect(differ).toEqual([]);
      expect(got).toEqual(REPLAY_V1_DIGESTS[name]);
    }
  });
  it('the stamp is the one thing that moved: every stamp in the 221 decisions is plan-wake/2, and every night carries one', () => {
    const stamps = new Set();
    for (const r of allRecords()) {
      const found = textOf(r).match(/plan-wake\/\d+/g) ?? [];
      expect(found.length, r.night).toBeGreaterThan(0);
      for (const s of found) stamps.add(s);
    }
    expect([...stamps]).toEqual(['plan-wake/2']);
  });
  it('with the switch off nothing of a move is in a night: no `moves` in the summary, no `unusual_move` counted, made or answered', () => {
    for (const r of allRecords()) {
      expect(Object.hasOwn(r.result.summary, 'moves'), r.night).toBe(false);
      expect(Object.keys(r.result.summary.wokenBy), r.night).toEqual(['check_date', 'earnings_own', 'earnings_peer', 'request']);
      expect(textOf(r).includes('unusual_move'), r.night).toBe(false);
    }
  });
  it('planted: the digest sees one changed answer, one changed write and one changed count; the version\'s stamp alone it does not', () => {
    const r = main.records.find((x) => x.result.writes.length > 0 && x.result.plans.length > 0);
    const base = digestOf(r);
    const changed = (edit) => { const copy = structuredClone({ result: r.result, rerun: r.rerun }); edit(copy); return digestOf(copy); };
    expect(changed((c) => { c.result.plans[0].outcome = 'x'; })).not.toBe(base);
    expect(changed((c) => { c.result.writes[0].planRev += 1; })).not.toBe(base);
    expect(changed((c) => { c.result.summary.plans.woken += 1; })).not.toBe(base);
    expect(changed((c) => { c.rerun.plans.pop(); })).not.toBe(base);
    expect(changed((c) => { c.result.summary.moves = { read: true }; })).not.toBe(base);
    expect(changed((c) => { c.result.ruleVersion = 'plan-wake/1'; c.result.summary.ruleVersion = 'plan-wake/1'; })).toBe(base);
  });
});

/** Paid checks per plan per 21 sessions, by reason (a check counts once for each reason it carried). */
function per21(checks, planIds, sessions) {
  const out = {};
  for (const planId of planIds) {
    const mine = checks.filter((c) => c.planId === planId);
    const byReason = {};
    for (const c of mine) for (const reason of c.reasons) byReason[reason] = (byReason[reason] ?? 0) + 1;
    out[planId] = {
      checks: mine.length,
      per21: Math.round((mine.length * 21 / sessions) * 100) / 100,
      byReasonPer21: Object.fromEntries(Object.entries(byReason).sort().map(([k, v]) => [k, Math.round((v * 21 / sessions) * 100) / 100])),
    };
  }
  return out;
}

describe('the number the report leads with: paid checks per plan per 21 sessions, by reason', () => {
  it('a whole quarter (63 sessions), three peers and none, each symbol reporting once: as written by hand', () => {
    const wrong = [];
    for (const r of quarter.records) {
      for (const [planId, byNight] of Object.entries(F.QUARTER_EXPECTED)) {
        const a = r.result.plans.find((x) => x.planId === planId);
        const want = byNight[r.i] ?? 'not_due';
        if (JSON.stringify(wordOf(a)) !== JSON.stringify(want)) wrong.push(`${planId} ${r.i} got ${JSON.stringify(wordOf(a))} want ${JSON.stringify(want)}`);
      }
    }
    expect(wrong).toEqual([]);
    const n = per21(quarter.checks, ['plan-r3', 'plan-r0'], F.QUARTER_SESSIONS.length);
    console.log(`[replay] paid checks per plan per 21 sessions, a quarter of ${F.QUARTER_SESSIONS.length} sessions: ${JSON.stringify(n)}`);
    expect(n['plan-r3']).toEqual({ checks: 13, per21: 4.33, byReasonPer21: { check_date: 4.33, earnings_own: 0.33, earnings_peer: 1 } });
    expect(n['plan-r0']).toEqual({ checks: 13, per21: 4.33, byReasonPer21: { check_date: 4.33, earnings_own: 0.33 } });
    const calls = quarter.records.map((r) => r.calls);
    console.log(`[replay] vendor requests a night, the quarter: ${Math.min(...calls)} to ${Math.max(...calls)}`);
  });
  it('D-10, a new plan\'s first night: a report from before the plan existed no longer wakes it, late or on its own night; one of the session it was made still does', () => {
    const wokenOn = (planId, k, createdAt) => {
      const night = F.QUARTER_SESSIONS[k];
      const base = F.QUARTER_PLANS.find((p) => p.planId === planId);
      const window = earningsWindowOf(night);
      const symbols = [base.choice.symbol, ...base.research.fields.peers.items.map((x) => x.symbol)];
      const bySymbol = Object.fromEntries(symbols.map((s) => [s, { state: 'read', reports: F.quarterVendorOn()[s].filter((r) => r.date >= window.from && r.date <= window.to) }]));
      const plan = { ...base, createdAt, nextCheck: { ...base.nextCheck, date: sessionAfter(night, 5) } };
      const a = decideNight(frozenCopy({ night, nowIso: runTimeOf(night), plans: [plan], admission: { [base.userId]: 'owner' }, earnings: { state: 'complete', bySymbol }, requests: [], peerMap: { linkIds: [], dueLinkIds: [] }, wakes: [] })).plans[0];
      return a.outcome === 'woken' ? (a.late ? 'late' : 'on time') : 'no';
    };
    const ks = F.QUARTER_SESSIONS.map((_, k) => k);
    for (const planId of ['plan-r3', 'plan-r0']) {
      const made = (k) => `${F.QUARTER_SESSIONS[k]}T18:00:00.000Z`; // 1 PM Eastern on the session itself
      const now = ks.filter((k) => wokenOn(planId, k, made(k)) === 'late');
      // the same plan as if made in October: what session 1's rule did, whenever the plan was made
      const before = ks.filter((k) => wokenOn(planId, k, '2026-10-05T18:00:00.000Z') === 'late');
      expect(now, planId).toEqual([]);
      expect(before, planId).toEqual([...F.FIRST_NIGHT_LATE_BEFORE_D10[planId]]);
      expect(ks.filter((k) => wokenOn(planId, k, made(k)) === 'on time'), planId).toEqual([...F.FIRST_NIGHT_SAME_SESSION[planId]]);
      // made after midnight, 4 AM Eastern on the next calendar day, and decided by that morning's run for the night before
      const early = (k) => `${nextDay(F.QUARTER_SESSIONS[k])}T09:00:00.000Z`;
      expect(ks.filter((k) => wokenOn(planId, k, early(k)) !== 'no'), planId).toEqual([]);
      expect(ks.filter((k) => wokenOn(planId, k, '2026-10-05T18:00:00.000Z') === 'on time'), planId).toEqual([...F.FIRST_NIGHT_SAME_SESSION[planId]]);
      console.log(`[replay] D-10, ${planId}: of ${ks.length} new plans, one a session, ${before.length} (${Math.round((before.length / ks.length) * 1000) / 10}%) no longer get a first-night check`);
    }
  }, 60_000); // 630 decisions: a ceiling for a loaded machine
  it('the 32 replayed nights, every plan (printed for the report)', () => {
    const ids = Object.keys(F.EXPECTED_NIGHTS);
    const n = per21(main.checks, ids, F.SESSIONS.length);
    console.log(`[replay] paid checks per plan per 21 sessions, 32 nights: ${JSON.stringify(n)}`);
    const calls = main.records.map((r) => r.calls);
    console.log(`[replay] vendor requests a night, 32 nights: ${Math.min(...calls)} to ${Math.max(...calls)}`);
    expect(n['plan-a'].checks).toBe(6);
  });
});
