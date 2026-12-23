// api/_utils/planWakes/run.test.js
//
// THE NIGHTLY RUN, END TO END ON THE STORE (beta task 3.1, session 2). Session 1's made-up world, whose expected nights are
// written by hand (__fixtures__/replayNights.js), walked again: but here the job reads the plans, wakes and requests from
// the store, asks a fake vendor, and writes; the requests go through requestStore.js; and task 3.2's part is played by the
// two functions it will use, reader.js readWokenPlans and store.js closeWakesIn. Then one night at a time: a read that
// failed, the second run, a race, a budget, a refusal, and what the run may never do. No request leaves this file.

import { describe, it, expect, beforeAll, vi } from 'vitest';

vi.mock('../../../src/config/planWakeFlags.js', () => ({ PLAN_WAKE_ENABLED: true }));

import { runPlanWake, pendingOf, heldBatchOf, VENDOR_BUDGET_MS, APPLY_BUDGET_MS, VENDOR_AT_ONCE } from './run.js';
import { requestCheck } from './requestStore.js';
import { readWokenPlans, readWokenPlansOf, readWake } from './reader.js';
import { closeWakesIn, NOT_APPLIED_CODES } from './store.js';
import { decideNight } from './rules.js';
import { nextCheckAfterCheck } from './intervals.js';
import { countedSymbolsOf } from './peers.js';
import { wakeIdOf, nightCloseIsoOf, WAKE_STATES } from './model.js';
import { peerMapLinksDueOf } from '../sharedResearch/peerMap.js';
import { makeWakeDb } from './__fixtures__/wakeDb.js';
import * as F from './__fixtures__/replayNights.js';

const KEY = 'planted-vendor-key-7781';
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10);
const FIRST = (night) => Date.parse(`${nextDay(night)}T11:45:00.000Z`);
const SECOND = (night) => FIRST(night) + 3_600_000;
const quiet = () => ({ log: vi.fn(), error: vi.fn(), warn: vi.fn() });
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);

/** A fake EODHD calendar over `table`; `fail(symbols)` answers what a request does instead. `asked` keeps each request's symbols. */
function vendorOf(table, { fail = () => null } = {}) {
  const asked = [];
  const fetchImpl = vi.fn(async (url, opts) => {
    const u = new URL(url);
    const symbols = u.searchParams.get('symbols').split(',').map((c) => c.replace(/\.US$/, ''));
    asked.push(symbols);
    expect(u.searchParams.get('api_token')).toBe(KEY);
    expect(opts.signal).toBeInstanceOf(AbortSignal);
    const failed = fail(symbols);
    if (failed) return failed(url);
    const rows = symbols.flatMap((s) => (table[s] ?? []).filter((r) => r.date >= u.searchParams.get('from') && r.date <= u.searchParams.get('to'))
      .map((r) => ({ code: `${s}.US`, report_date: r.date, date: r.period, before_after_market: r.timing })));
    return { ok: true, status: 200, json: async () => ({ earnings: rows }) };
  });
  return { asked, fetchImpl };
}
const http503 = () => ({ ok: false, status: 503, json: async () => ({}) });

/** The run as the job file wires it, on the made-up world; `extra` replaces any part. */
const runOn = (db, night, extra = {}) => {
  const at = extra.at ?? FIRST(night);
  const vendor = extra.vendor ?? vendorOf({});
  return runPlanWake({
    db, now: () => at, handlerStartMs: at, apiKey: KEY, fetchImpl: vendor.fetchImpl, admissionOf: () => 'owner',
    peerMapOn: () => ({ linkIds: [], dueLinkIds: [] }), log: quiet(), ...extra.deps,
  });
};

const plan = (patch = {}) => ({
  schema: 'fantasytrades.plan/1', planId: 'plan-1', userId: 'u-1', rev: 1, createdAt: '2026-11-13T15:00:00.000Z', updatedAt: '2026-11-13T15:00:00.000Z',
  status: 'following', choice: { symbol: 'AAA', option: 'follow' }, nextCheck: { date: '2026-12-15', rule: 'first_check' },
  health: { state: 'not_checked', at: null, reason: null }, known: [], research: { fields: { peers: { items: [], dropped: [] } } }, words: 'what the player wrote', ...patch,
});
const seedOf = (...plans) => Object.fromEntries(plans.map((p) => [`ideaPlans/${p.planId}`, p]));
const NIGHT = '2026-12-15';

// ── the replay, through the store ───────────────────────────────────────────────────────────────────────────────────

describe('the replayed nights, through the job, the store, the request and the reader', () => {
  const nights = [];
  let db;
  beforeAll(async () => {
    db = makeWakeDb(seedOf(...F.PLANS));
    for (const [i, night] of F.SESSIONS.entries()) {
      for (const n of F.NEW_PLANS.filter((x) => x.beforeNight === i)) db.put(`ideaPlans/${n.plan.planId}`, n.plan);
      const requested = [];
      for (const ev of F.REQUEST_EVENTS.filter((e) => e.beforeNight === i)) requested.push({ want: ev.want, got: await requestCheck(db, ev) });
      for (const ev of F.STOP_EVENTS.filter((e) => e.beforeNight === i)) {
        const p = db.peek(`ideaPlans/${ev.planId}`);
        db.put(`ideaPlans/${ev.planId}`, { ...p, status: 'ended', ended: { at: ev.nowIso, by: 'player', reason: 'player_stopped' }, rev: p.rev + 1 });
      }
      const admission = F.admissionOn(i);
      const peerMapOn = (n) => ({ linkIds: F.LINKS.map((l) => l.linkId), dueLinkIds: peerMapLinksDueOf(n, { links: F.LINKS }).map((l) => l.linkId) });
      const admissionOf = vi.fn((uid) => admission[uid] ?? null);
      const failed = F.FAILED_READ_NIGHTS.includes(i);
      const vendor = vendorOf(F.vendorOn(i), { fail: () => (failed ? http503 : null) });
      const before = db.everything();
      const commitsBefore = db.log.commits.length;
      const deps = { admissionOf, peerMapOn };
      const first = await runOn(db, night, { vendor, deps });
      const after = db.everything();
      const askedFirst = vendor.asked.length;
      const second = await runOn(db, night, { vendor, deps, at: SECOND(night) });
      const afterSecond = db.everything();
      const woken = await readWokenPlans(db, { night });

      // the whole store, decided by the rules alone: what the job stored must be exactly this
      const plansBefore = Object.values(before).filter((d) => d.schema === undefined && d.planId && d.choice);
      const wakesBefore = Object.entries(before).filter(([p]) => p.startsWith('ideaWakes/')).map(([, d]) => d);
      const requestsBefore = Object.entries(before).filter(([p]) => p.startsWith('ideaCheckRequests/')).map(([, d]) => d);
      nights.push({ i, night, requested, before, after, afterSecond, first, second, askedFirst, askedAll: vendor.asked.length, asked: vendor.asked, woken, admissionOf, commits: db.log.commits.slice(commitsBefore), plansBefore, wakesBefore, requestsBefore, admission, peerMap: peerMapOn(night), failed });

      // task 3.2's part: one check answers all a plan's open wakes, then the plan's check date moves
      for (const p of woken.plans) {
        if ((F.MONITOR.unanswered[p.planId] ?? []).includes(i)) continue;
        const own = db.peek(`ideaPlans/${p.planId}`);
        const doc = (await readWake(db, p.wakeIds[0])).wake;
        const facts = doc.opened.facts ?? doc.facts;
        const closed = await db.runTransaction(async (tx) => {
          const c = await closeWakesIn(tx, db, { planId: p.planId, wakeIds: p.wakeIds, checkId: `check-${p.planId}-${night}`, night, nowIso: new Date(SECOND(night) + 60_000).toISOString() });
          if (c.ok) c.write();
          return c;
        });
        expect(closed).toMatchObject({ ok: true, closing: p.wakeIds, already: [] });
        if ((F.MONITOR.leavesDate[p.planId] ?? []).includes(i)) continue;
        const healthState = F.MONITOR.healthAfter[p.planId]?.[i] ?? own.health.state;
        const symbols = countedSymbolsOf(own, { peerMap: peerMapOn(night) }).counted.map((c) => c.symbol);
        // a wake open since an earlier night holds that night's facts: the replay's own table is asked for tonight's
        const bySymbol = facts.night === night ? facts.earnings.bySymbol : Object.fromEntries(symbols.map((s) => [s, { state: 'read', reports: [] }]));
        const next = nextCheckAfterCheck({ night, option: own.choice.option, healthState, symbols, earnings: { bySymbol } });
        db.put(`ideaPlans/${p.planId}`, { ...own, rev: own.rev + 1, health: { state: healthState, at: null, reason: null }, nextCheck: { ...own.nextCheck, date: next.date, rule: next.rule } });
      }
    }
  }, 120_000);

  it('the woken plans the reader answers are the hand-written nights, every plan and every night', () => {
    expect(nights).toHaveLength(32);
    for (const { i, night, woken } of nights) {
      const want = Object.entries(F.EXPECTED_NIGHTS).filter(([, byNight]) => Array.isArray(byNight[i])).map(([id, byNight]) => [id, byNight[i]]).sort(([a], [b]) => (a < b ? -1 : 1));
      expect([i, woken.plans.map((p) => [p.planId, p.reasons])]).toEqual([i, want]);
      expect(woken).toMatchObject({ ok: true, night, nightCloseIso: nightCloseIsoOf(night), unreadable: [] });
    }
    expect(nights.reduce((n, x) => n + x.woken.plans.length, 0)).toBeGreaterThan(70);
  });
  it('late and since, as the reader answers them, are the hand-written ones', () => {
    const late = nights.flatMap((n) => n.woken.plans.filter((p) => p.late).map((p) => [p.planId, n.i, ...p.reasons]));
    expect(late.sort()).toEqual([...F.EXPECTED_LATE].sort());
    const since = nights.flatMap((n) => n.woken.plans.filter((p) => p.since !== n.night).map((p) => [p.planId, n.i, p.since]));
    expect(since).toEqual([...F.EXPECTED_SINCE]);
  });
  it('every date each earnings wake read is on the stored wake with its night, as written by hand (the founder\'s answer of 22 Dec 2026)', () => {
    const got = Object.values(db.all('ideaWakes')).filter((w) => w.reason.startsWith('earnings_'))
      .map((w) => [w.planId, w.key.symbol, w.key.date, w.datesRead.map((e) => [F.SESSIONS.indexOf(e.night), e.dates])])
      .sort((a, b) => (a.slice(0, 3).join() < b.slice(0, 3).join() ? -1 : 1));
    expect(got).toEqual([...F.EXPECTED_DATES_READ]);
  });
  it('what the job stored is what the rules decide on the whole store: the job\'s own reads leave out nothing the rules use', () => {
    for (const n of nights) {
      const nowIso = new Date(FIRST(n.night)).toISOString();
      const wakesNow = Object.fromEntries(Object.entries(n.after).filter(([p]) => p.startsWith('ideaWakes/')));
      const requestsNow = Object.fromEntries(Object.entries(n.after).filter(([p]) => p.startsWith('ideaCheckRequests/')));
      // the night's earnings, from any wake's own facts or the vendor's table: the same reader the job used
      const bySymbol = {};
      for (const batch of n.asked.slice(0, n.askedFirst)) for (const s of batch) bySymbol[s] = n.failed ? { state: 'failed', reason: 'http_503' } : { state: 'read', reports: (F.vendorOn(n.i)[s] ?? []).map((r) => ({ ...r })) };
      bySymbol['GEF-B'] = { state: 'unknown', reason: 'vendor_code_unknown' };
      const named = new Set([...n.wakesBefore.filter((w) => w.state === 'scheduled' || w.state === 'open').map((w) => w.planId), ...n.requestsBefore.filter((r) => r.open).map((r) => r.planId)]);
      const plans = n.plansBefore.filter((p) => p.status === 'following' || named.has(p.planId));
      const whole = decideNight({ night: n.night, nowIso, plans, admission: n.admission, earnings: { bySymbol, state: 'any' }, requests: n.requestsBefore, peerMap: n.peerMap, wakes: n.wakesBefore });
      expect(whole.ok).toBe(true);
      const want = Object.fromEntries(n.wakesBefore.map((w) => [`ideaWakes/${w.wakeId}`, w]));
      const wantRequests = Object.fromEntries(n.requestsBefore.map((r) => [`ideaCheckRequests/${r.planId}`, r]));
      for (const w of whole.writes) {
        if (w.op === 'create') want[`ideaWakes/${w.wakeId}`] = w.doc;
        else if (w.op === 'update') want[`ideaWakes/${w.wakeId}`] = { ...want[`ideaWakes/${w.wakeId}`], ...w.patch };
        else wantRequests[`ideaCheckRequests/${w.planId}`] = w.record;
      }
      expect(sorted(requestsNow)).toEqual(sorted(wantRequests));
      // the vendor's window is the reader's: a report outside it is in the table and never in a stored fact
      const inWindow = (doc) => JSON.parse(JSON.stringify(doc), (k, v) => (k === 'reports' && Array.isArray(v) ? v.filter((r) => r.date >= whole.window.from && r.date <= whole.window.to) : v));
      const fresh = (docs) => Object.fromEntries(Object.entries(docs).map(([p, d]) => [p, sorted(inWindow(d))]));
      expect(fresh(wakesNow)).toEqual(fresh(want));
    }
  });
  it('a second run of a complete night answers so, asks the vendor nothing and changes no document; the failed night\'s second run asks again', () => {
    for (const n of nights) {
      if (n.failed) {
        expect(n.first).toMatchObject({ ok: true, state: 'partial', partialWhy: ['earnings_not_read'] });
        expect(n.second).toMatchObject({ ok: true, state: 'partial', runs: 2 });
        expect(n.askedAll).toBe(2 * n.askedFirst);
        expect(n.second.changes.writes).toBe(0);
      } else {
        expect([n.i, n.first.state, n.first.partialWhy]).toEqual([n.i, 'complete', []]);
        expect(n.second).toEqual({ ok: true, night: n.night, already: 'complete' });
        expect(n.askedAll).toBe(n.askedFirst);
        expect(n.afterSecond).toEqual(n.after);
      }
      expect(n.askedFirst).toBeGreaterThan(0);
    }
  });
  it('no plan is changed and nothing but wakes, requests and the night is written, on any night (rule 5)', () => {
    for (const n of nights) {
      const plansOf = (docs) => Object.fromEntries(Object.entries(docs).filter(([p]) => p.startsWith('ideaPlans/')));
      expect(plansOf(n.afterSecond)).toEqual(plansOf(n.before));
      expect(new Set(n.commits.flat().map((w) => w.path.split('/')[0])).size).toBeGreaterThan(0);
      for (const w of n.commits.flat()) expect(['ideaWakes', 'ideaCheckRequests', 'ideaWakeNights']).toContain(w.path.split('/')[0]);
    }
  });
  it('each request answers as the hand-written events say, and is stored once', () => {
    const all = nights.flatMap((n) => n.requested);
    expect(all).toHaveLength(F.REQUEST_EVENTS.length);
    for (const { want, got } of all) {
      expect(got.ok).toBe(want.ok);
      if (want.ok) expect([got.replay, got.request.session]).toEqual([want.replay ?? false, want.session]);
      else expect([got.code, got.allowedFrom]).toEqual([want.code, want.allowedFrom]);
    }
  });
  it('each owner\'s admission is asked once a run', () => {
    for (const n of nights) {
      const uids = n.admissionOf.mock.calls.map(([uid]) => uid);
      // both runs share the double; a complete night's second run asks nobody
      const per = n.failed ? 2 : 1;
      for (const uid of new Set(uids)) expect(uids.filter((u) => u === uid).length).toBe(per);
    }
  });
  it('the vendor is never asked for a plan of an owner no longer admitted, nor for an ended plan', () => {
    for (const n of nights) {
      const asked = n.asked.flat();
      expect(asked.includes('III')).toBe(n.i < 10);
      if (n.i >= 10) expect(asked).not.toContain('HHH');
      if (n.i >= 15) expect(asked).not.toContain('NNN');
    }
  });
  it('the nights\' documents hold counts and codes only: no player, no plan, no wake, no request and no symbol is named', () => {
    const stored = Object.values(db.all('ideaWakeNights'));
    expect(stored).toHaveLength(32);
    const symbols = new Set(Object.keys(F.vendorOn(0)).concat([...F.PLANS, ...F.NEW_PLANS.map((x) => x.plan)].map((p) => p.choice.symbol)));
    const ids = [...F.PLANS, ...F.NEW_PLANS.map((x) => x.plan)].flatMap((p) => [p.planId, p.userId]);
    for (const night of stored) {
      const strings = [];
      const walk = (v, k) => { if (k !== undefined) strings.push(k); if (typeof v === 'string') strings.push(v); else if (v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) walk(x, Array.isArray(v) ? undefined : kk); };
      walk(night);
      const text = strings.join('\n');
      for (const id of ids) expect(text).not.toContain(id);
      for (const s of symbols) expect(strings.some((x) => new RegExp(`(?<![A-Z-])${s}(?![A-Z-])`).test(x)), s).toBe(false);
      // no wake id either; and the morning's last run leaves no answer behind
      expect(text).not.toMatch(/\b[0-9a-f]{64}\b|req-|u-/);
      expect(text).not.toContain(KEY);
    }
  });
  it('the counts add up to what the reader and the store say', () => {
    for (const n of nights) {
      const doc = n.after[`ideaWakeNights/${n.night}`];
      expect(doc.plans.woken).toBe(n.woken.plans.length);
      expect(doc.openWakes).toBe(n.woken.plans.flatMap((p) => p.wakeIds).length);
      expect(doc).toMatchObject({ schema: 'fantasytrades.planWakeNight/1', night: n.night, ruleVersion: 'plan-wake/2', nightCloseIso: nightCloseIsoOf(n.night), runs: 1, missed: { count: 0, nights: [] }, notApplied: {}, wakesUnreadable: {} });
      const made = Object.keys(n.after).filter((p) => p.startsWith('ideaWakes/') && !(p in n.before)).length;
      expect(Object.values(doc.changes.created).reduce((a, b) => a + b, 0)).toBe(made);
      // a wake that only had its night's dates added is counted apart, never as opened
      const updates = n.commits.flat().filter((w) => w.op === 'update').map((w) => w.data);
      expect([doc.changes.noted, doc.changes.opened]).toEqual([updates.filter((d) => Object.keys(d).join() === 'datesRead').length, updates.filter((d) => d.state === 'open' && !d.reinstated).length]);
      expect(doc.pending === null).toBe(!n.failed);
    }
  });
});

// ── one night at a time ─────────────────────────────────────────────────────────────────────────────────────────────

describe('a read that failed is stored as failed, never as "nobody reports" (rule 7)', () => {
  const two = () => seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2', choice: { symbol: 'BBB', option: 'follow' }, nextCheck: { date: '2026-12-22', rule: 'first_check' } }));
  it.each([
    ['the vendor answers 503', http503, 'http_503'],
    ['the request fails, with the key in the error', (url) => { throw new Error(`could not fetch ${url}`); }, 'network'],
    ['the request times out', () => { throw Object.assign(new Error('late'), { name: 'TimeoutError' }); }, 'timeout'],
    ['the answer is not the calendar', () => ({ ok: true, status: 200, json: async () => ({ hello: 1 }) }), 'unreadable'],
  ])('%s: the check date is still woken, the report is not guessed, the night is partial', async (_, answer, reason) => {
    const db = makeWakeDb(two());
    const log = quiet();
    const out = await runOn(db, NIGHT, { vendor: vendorOf({ BBB: [{ date: NIGHT, timing: null, period: null }] }, { fail: () => answer }), deps: { log } });
    expect(out).toMatchObject({ ok: true, state: 'partial', partialWhy: ['earnings_not_read'], earnings: { state: 'failed', counts: { read: 0, failed: 2 } } });
    const woken = await readWokenPlans(db, { night: NIGHT });
    expect(woken.nightState).toBe('partial');
    expect(woken.plans.map((p) => [p.planId, p.reasons])).toEqual([['plan-1', ['check_date']]]);
    const wake = Object.values(db.all('ideaWakes'))[0];
    expect(wake.facts.earnings.bySymbol).toEqual({ AAA: { state: 'failed', reason } });
    expect(JSON.stringify([db.everything(), out, log.error.mock.calls, log.log.mock.calls])).not.toContain(KEY);
  });
  it('no vendor key: no request is made, check dates are still woken, the night is partial with the reason', async () => {
    const db = makeWakeDb(two());
    const vendor = vendorOf({});
    const out = await runOn(db, NIGHT, { vendor, deps: { apiKey: undefined } });
    expect(vendor.fetchImpl).not.toHaveBeenCalled();
    expect(out).toMatchObject({ state: 'partial', earnings: { state: 'failed', requests: 0 } });
    expect(Object.values(db.all('ideaWakes')).map((w) => [w.reason, w.facts.earnings.bySymbol.AAA])).toEqual([['check_date', { state: 'failed', reason: 'no_key' }]]);
  });
  it('the read\'s time budget: a batch not begun in time is failed, `out_of_time`, and is not asked', async () => {
    const many = Array.from({ length: 150 }, (_, k) => plan({ planId: `plan-${k}`, userId: `u-${k}`, choice: { symbol: `S${String(k).padStart(3, '0')}`, option: 'follow' }, nextCheck: { date: '2027-01-20', rule: 'first_check' } }));
    const db = makeWakeDb(seedOf(...many));
    const vendor = vendorOf({});
    let t = FIRST(NIGHT);
    const slow = vi.fn(async (...a) => { t += VENDOR_BUDGET_MS; return vendor.fetchImpl(...a); });
    const out = await runOn(db, NIGHT, { deps: { now: () => t, fetchImpl: slow } });
    expect(slow.mock.calls.length).toBeLessThanOrEqual(VENDOR_AT_ONCE);
    expect(slow.mock.calls.length).toBeGreaterThan(0);
    expect(out.earnings.counts.failed).toBe(150 - 30 * slow.mock.calls.length);
    expect(out.partialWhy).toEqual(['earnings_not_read']);
  });
});

describe('the second run of a partial night', () => {
  const symbols = Array.from({ length: 70 }, (_, k) => `S${String(k).padStart(3, '0')}`);
  const plans = () => symbols.map((s, k) => plan({ planId: `plan-${s}`, userId: `u-${k % 7}`, choice: { symbol: s, option: 'follow' }, nextCheck: { date: '2027-01-20', rule: 'first_check' } }));
  // a report tonight in each of the three batches
  const table = { S005: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }], S035: [{ date: NIGHT, timing: null, period: null }], S065: [{ date: '2026-12-16', timing: 'BeforeMarket', period: null }] };
  const failMiddle = { fail: (s) => (s.includes('S035') ? http503 : null) };
  const strip = (docs) => sorted(Object.fromEntries(Object.entries(docs).map(([p, d]) => [p, { ...d, createdAt: null, updatedAt: null }])));

  it('asks only for the symbols the first did not read, and leaves the same plans woken and the same counts as one run that read them all', async () => {
    const db = makeWakeDb(seedOf(...plans()));
    const first = await runOn(db, NIGHT, { vendor: vendorOf(table, failMiddle) });
    expect(first).toMatchObject({ state: 'partial', earnings: { state: 'partial', counts: { read: 40, failed: 30 }, requests: 3 } });
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((p) => p.planId)).toEqual(['plan-S005']);
    const again = vendorOf(table);
    const second = await runOn(db, NIGHT, { vendor: again, at: SECOND(NIGHT) });
    expect(again.asked).toEqual([symbols.slice(30, 60)]);
    expect(second).toMatchObject({ state: 'complete', runs: 2, partialWhy: [], earnings: { state: 'complete', counts: { read: 70, failed: 0 }, requests: 1 } });
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((p) => p.planId)).toEqual(['plan-S005', 'plan-S035']);
    const one = makeWakeDb(seedOf(...plans()));
    await runOn(one, NIGHT, { vendor: vendorOf(table) });
    // the wakes are the same but for the times they were made; the night but for its runs and requests
    expect(strip(db.all('ideaWakes'))).toEqual(strip(one.all('ideaWakes')));
    const a = db.all('ideaWakeNights')[NIGHT];
    const b = one.all('ideaWakeNights')[NIGHT];
    expect({ ...a, runs: 0, vendorRequests: 0, createdAt: null, updatedAt: null }).toEqual({ ...b, runs: 0, vendorRequests: 0, createdAt: null, updatedAt: null });
    expect([a.runs, a.vendorRequests, b.runs, b.vendorRequests]).toEqual([2, 4, 1, 3]);
    expect([a.createdAt, a.updatedAt]).toEqual([new Date(FIRST(NIGHT)).toISOString(), new Date(SECOND(NIGHT)).toISOString()]);
  });
  it('a plan followed between the two runs, and one stopped: only the new symbol is asked for beside the ones not read (review A-2)', async () => {
    const db = makeWakeDb(seedOf(...plans()));
    await runOn(db, NIGHT, { vendor: vendorOf(table, failMiddle) });
    db.put('ideaPlans/plan-new', plan({ planId: 'plan-new', choice: { symbol: 'S0005', option: 'follow' }, nextCheck: { date: '2027-01-20', rule: 'first_check' }, createdAt: '2026-12-16T12:00:00.000Z' }));
    db.put('ideaPlans/plan-S001', { ...db.peek('ideaPlans/plan-S001'), status: 'ended', rev: 2 });
    const again = vendorOf(table);
    const second = await runOn(db, NIGHT, { vendor: again, at: SECOND(NIGHT) });
    expect(again.asked.flat().sort()).toEqual([...symbols.slice(30, 60), 'S0005'].sort());
    expect(second.state).toBe('complete');
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((p) => p.planId)).toEqual(['plan-S005', 'plan-S035']);
  });
  it('what a partial night keeps for the next run names no symbol, and is cleared when the night completes', async () => {
    const db = makeWakeDb(seedOf(...plans()));
    await runOn(db, NIGHT, { vendor: vendorOf(table, failMiddle) });
    const { pending } = db.all('ideaWakeNights')[NIGHT];
    expect(Object.keys(pending)).toEqual(['answers']);
    expect(JSON.stringify(pending)).not.toMatch(/S0\d\d/);
    await runOn(db, NIGHT, { vendor: vendorOf(table), at: SECOND(NIGHT) });
    expect(db.all('ideaWakeNights')[NIGHT].pending).toBe(null);
  });
  it('the morning\'s last run keeps no answer, even when it leaves the night partial: after it the record is counts only (review A-1)', async () => {
    const db = makeWakeDb(seedOf(...plans()));
    await runOn(db, NIGHT, { vendor: vendorOf(table, failMiddle) });
    expect(db.all('ideaWakeNights')[NIGHT].pending).not.toBe(null);
    await runOn(db, NIGHT, { vendor: vendorOf(table, failMiddle), at: SECOND(NIGHT) });
    expect(db.all('ideaWakeNights')[NIGHT]).toMatchObject({ state: 'partial', runs: 2, pending: null });
    // the same when the first run never came: the second is the night's first, and the last
    const late = makeWakeDb(seedOf(...plans()));
    await runOn(late, NIGHT, { vendor: vendorOf(table, failMiddle), at: SECOND(NIGHT) });
    expect(late.all('ideaWakeNights')[NIGHT]).toMatchObject({ state: 'partial', runs: 1, pending: null });
  });
  it('a night before a holiday has a second morning: the first keeps its answers for it, and only the last run keeps none (the refuter, V-2)', async () => {
    // Thursday 24 Dec 2026: decided by the runs of Friday the 25th, a holiday, and of Saturday the 26th
    const db = makeWakeDb(seedOf(...plans()));
    const failLast = { fail: (s) => (s.includes('S065') ? http503 : null) };
    await runOn(db, '2026-12-24', { vendor: vendorOf({}, failMiddle) });
    expect(await runOn(db, '2026-12-24', { vendor: vendorOf({}, failMiddle), at: SECOND('2026-12-24') })).toMatchObject({ state: 'partial', runs: 2 });
    expect(db.all('ideaWakeNights')['2026-12-24'].pending).not.toBe(null);
    const saturday = vendorOf({}, failLast);
    expect(await runOn(db, '2026-12-24', { vendor: saturday, at: Date.parse('2026-12-26T11:45:00.000Z') })).toMatchObject({ night: '2026-12-24', state: 'complete', runs: 3 });
    expect(saturday.asked).toEqual([symbols.slice(30, 60)]);
    const last = makeWakeDb(seedOf(...plans()));
    await runOn(last, '2026-12-24', { vendor: vendorOf({}, failMiddle), at: Date.parse('2026-12-26T12:45:00.000Z') });
    expect(last.all('ideaWakeNights')['2026-12-24']).toMatchObject({ state: 'partial', pending: null });
  });
  it('a plan that ended weeks ago, its wake withdrawn then, is not counted as ended again tonight (the refuter, V-6)', async () => {
    const id = wakeIdOf({ planId: 'plan-9', reason: 'check_date', key: { date: '2026-12-01' } });
    const old = { schema: 'fantasytrades.planWake/1', wakeId: id, userId: 'u-9', planId: 'plan-9', planRev: 2, reason: 'check_date', key: { date: '2026-12-01' }, dueSession: '2026-12-01', state: 'withdrawn', opened: { night: '2026-12-01', late: false }, withdrawn: { night: '2026-12-02', why: 'plan_ended' }, closed: null };
    const db = makeWakeDb({ ...seedOf(plan(), plan({ planId: 'plan-9', userId: 'u-9', status: 'ended', rev: 2 })), [`ideaWakes/${id}`]: old });
    expect((await runOn(db, NIGHT)).plans).toMatchObject({ read: 1, ended: 0 });
  });
  it('an ended plan the first run withdrew the wakes of is still counted by the second (review A-3)', async () => {
    const id = wakeIdOf({ planId: 'plan-1', reason: 'check_date', key: { date: '2026-12-14' } });
    const open = { schema: 'fantasytrades.planWake/1', wakeId: id, userId: 'u-1', planId: 'plan-1', planRev: 1, reason: 'check_date', key: { date: '2026-12-14' }, dueSession: '2026-12-14', state: 'open', opened: { night: '2026-12-14', late: false }, withdrawn: null, closed: null };
    const seed = { ...seedOf(plan({ status: 'ended', rev: 2 }), plan({ planId: 'plan-2', userId: 'u-2', choice: { symbol: 'BBB', option: 'follow' }, nextCheck: { date: '2027-01-20', rule: 'first_check' } })), [`ideaWakes/${id}`]: open };
    const two = makeWakeDb(seed);
    await runOn(two, NIGHT, { vendor: vendorOf({}, { fail: () => http503 }) });
    await runOn(two, NIGHT, { at: SECOND(NIGHT) });
    const one = makeWakeDb(seed);
    await runOn(one, NIGHT);
    const [a, b] = [two, one].map((x) => x.all('ideaWakeNights')[NIGHT]);
    expect(b.plans).toMatchObject({ read: 2, ended: 1 });
    expect([a.state, a.plans, a.changes]).toEqual([b.state, b.plans, b.changes]);
  });
  it('pendingOf and heldBatchOf: by the night\'s key for each symbol, never its name; another night\'s, or a spoilt answer, holds nothing', () => {
    const bySymbol = { A: { state: 'read', reports: [{ date: NIGHT, timing: 'AfterMarket', period: null }] }, B: { state: 'failed', reason: 'http_503' }, C: { state: 'read', reports: [] }, D: { state: 'unknown', reason: 'vendor_code_unknown' } };
    const pending = pendingOf(NIGHT, ['A', 'B', 'C', 'D'], bySymbol);
    expect(Object.values(JSON.parse(pending.answers))).toEqual([[[NIGHT, 'AfterMarket', null]], []]);
    expect(Object.keys(JSON.parse(pending.answers)).every((k) => /^[0-9a-f]{24}$/.test(k))).toBe(true);
    expect(heldBatchOf(pending, NIGHT, ['A', 'B', 'C', 'D'])).toEqual({ symbols: ['A', 'C'], answer: { ok: true, reports: { A: [{ date: NIGHT, timing: 'AfterMarket', period: null }], C: [] } } });
    expect(heldBatchOf(pending, NIGHT, ['C', 'E'])).toEqual({ symbols: ['C'], answer: { ok: true, reports: { C: [] } } });
    expect(heldBatchOf(pending, NIGHT, ['B', 'D', 'E'])).toBe(null);
    expect(heldBatchOf(pending, '2026-12-14', ['A', 'C'])).toBe(null);
    for (const answers of ['[', '[null]', 'null', '{}', undefined, pending.answers.replace('[]', 'null').replace('[[', '[').replace(']]', ']')]) expect(heldBatchOf({ answers }, NIGHT, ['A', 'C'])).toBe(null);
    expect(heldBatchOf(null, NIGHT, ['A'])).toBe(null);
  });
});

describe('the writes are applied only to the plan that was decided on', () => {
  it('a plan stopped between the read and the write gets none of its writes; the night is partial; the next run decides it again', async () => {
    const db = makeWakeDb(seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2' })));
    // the vendor's answer is the moment between the plans' read and the writes
    const vendor = vendorOf({});
    const stopping = async (...a) => { const p = db.peek('ideaPlans/plan-1'); if (p.rev === 1) db.put('ideaPlans/plan-1', { ...p, rev: 2, status: 'ended', ended: { at: 'x', by: 'player', reason: 'player_stopped' } }); return vendor.fetchImpl(...a); };
    const first = await runOn(db, NIGHT, { deps: { fetchImpl: stopping } });
    expect(first).toMatchObject({ state: 'partial', partialWhy: ['writes_not_applied'], notApplied: { rev_moved: 1 }, changes: { writes: 1 } });
    expect(Object.values(db.all('ideaWakes')).map((w) => w.planId)).toEqual(['plan-2']);
    const second = await runOn(db, NIGHT, { vendor: vendorOf({}), at: SECOND(NIGHT) });
    expect(second).toMatchObject({ state: 'complete', runs: 2, notApplied: {}, changes: { writes: 0 } });
    expect(Object.values(db.all('ideaWakes')).map((w) => w.planId)).toEqual(['plan-2']);
    // the first run's one write and the second's none, added
    expect(db.all('ideaWakeNights')[NIGHT].changes).toMatchObject({ writes: 1, created: { open: 1 } });
  });
  it('one plan\'s write fails: the others are stored, the failure is counted and named by its error\'s name only, and the next run writes it', async () => {
    const db = makeWakeDb(seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2' })));
    const bad = wakeIdOf({ planId: 'plan-2', reason: 'check_date', key: { date: NIGHT } });
    db.hooks.failCommitOf = (path) => path === `ideaWakes/${bad}`;
    const log = quiet();
    const first = await runOn(db, NIGHT, { deps: { log } });
    expect(first).toMatchObject({ state: 'partial', notApplied: { write_failed: 1 } });
    expect(log.error.mock.calls).toEqual([['[planWake] one plan\'s writes failed', JSON.stringify({ night: NIGHT, name: 'Error', code: 13 })]]);
    db.hooks.failCommitOf = null;
    const again = vendorOf({});
    expect(await runOn(db, NIGHT, { vendor: again, at: SECOND(NIGHT) })).toMatchObject({ state: 'complete', changes: { writes: 1 } });
    expect(again.asked).toEqual([]); // every symbol was read by the first run
    expect(Object.values(db.all('ideaWakes')).map((w) => w.planId).sort()).toEqual(['plan-1', 'plan-2']);
  });
  it('a transaction still being retried when the time is up: its plan is counted as not reached and the night is recorded without it (review B-3)', async () => {
    const db = makeWakeDb(seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2' })));
    const stuck = wakeIdOf({ planId: 'plan-2', reason: 'check_date', key: { date: NIGHT } });
    let release;
    const slow = { ...db, runTransaction: (fn) => db.runTransaction(async (tx) => {
      const spied = { ...tx, create: (ref, data) => { if (ref.path === `ideaWakes/${stuck}`) spied.held = true; tx.create(ref, data); } };
      const out = await fn(spied);
      if (spied.held) await new Promise((done) => { release = done; });
      return out;
    }) };
    const out = await runOn(slow, NIGHT, { deps: { handlerStartMs: FIRST(NIGHT) - APPLY_BUDGET_MS + 80 } });
    expect(out).toMatchObject({ state: 'partial', notApplied: { not_reached: 1 }, changes: { writes: 1 } });
    // it lands after the night's document: the counts stand, and the next run finds the wake there
    release();
    await vi.waitFor(() => expect(Object.keys(db.all('ideaWakes'))).toHaveLength(2));
    expect(out.changes.writes).toBe(1);
    expect(await runOn(db, NIGHT, { at: SECOND(NIGHT) })).toMatchObject({ state: 'complete', notApplied: {}, plans: { woken: 2 }, changes: { writes: 0 } });
  });
  it('one check a night, kept by the caller wake by wake: the late wake is closed under the first check and its night, and the next night\'s own wake still gets its check (reader.js, the refuter, X-2)', async () => {
    const db = makeWakeDb(seedOf(plan()));
    const [open] = (await runOn(db, NIGHT, { vendor: vendorOf({}, { fail: () => http503 }) }), await readWokenPlans(db, { night: NIGHT })).plans;
    const close = (wakeIds, night) => db.runTransaction(async (tx) => { const c = await closeWakesIn(tx, db, { planId: 'plan-1', wakeIds, checkId: 'check-1', night, nowIso: '2026-12-16T12:00:00.000Z' }); if (c.ok) c.write(); return c; });
    expect((await close(open.wakeIds, NIGHT)).ok).toBe(true);
    db.put('ideaPlans/plan-1', { ...db.peek('ideaPlans/plan-1'), rev: 2, nextCheck: { date: '2027-01-20', rule: 'first_check' } });
    // the second run reads what the first could not: the same plan is woken again for the night already checked
    await runOn(db, NIGHT, { vendor: vendorOf({ AAA: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] }), at: SECOND(NIGHT) });
    expect((await requestCheck(db, { uid: 'u-1', planId: 'plan-1', requestId: 'r-1', nowIso: '2026-12-16T15:00:00.000Z' })).ok).toBe(true);
    await runOn(db, '2026-12-16', { vendor: vendorOf({ AAA: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] }) });
    const [both] = (await readWokenPlans(db, { night: '2026-12-16' })).plans;
    expect(both).toMatchObject({ since: NIGHT, reasons: ['earnings_own', 'request'] });
    // all of them under the first check: refused whole, the request is not used up
    expect(await close(both.wakeIds, NIGHT)).toMatchObject({ ok: false, code: 'wake_not_open' });
    const nights = await Promise.all(both.wakeIds.map(async (id) => [id, (await readWake(db, id)).wake.opened.night]));
    expect((await close(nights.filter(([, n]) => n === NIGHT).map(([id]) => id), NIGHT)).ok).toBe(true);
    expect((await readWokenPlans(db, { night: '2026-12-16' })).plans).toMatchObject([{ planId: 'plan-1', since: '2026-12-16', reasons: ['request'] }]);
  });
  it('a transaction that fails after the time is up: the night\'s counts stand as written, and the failure is only logged', async () => {
    const db = makeWakeDb(seedOf(plan()));
    let fail;
    const slow = { ...db, runTransaction: (fn) => (Object.keys(db.all('ideaWakeNights')).length > 0 || fail ? db.runTransaction(fn) : new Promise((_, reject) => { fail = () => reject(Object.assign(new Error('late'), { code: 4 })); })) };
    const log = quiet();
    const out = await runOn(slow, NIGHT, { deps: { log, handlerStartMs: FIRST(NIGHT) - APPLY_BUDGET_MS + 80 } });
    expect(out).toMatchObject({ state: 'partial', notApplied: { not_reached: 1 }, changes: { writes: 0 } });
    fail();
    await vi.waitFor(() => expect(log.error).toHaveBeenCalledTimes(1));
    await new Promise((done) => { setTimeout(done, 0); });
    expect(out.notApplied).toEqual({ not_reached: 1 });
    expect(db.all('ideaWakeNights')[NIGHT].notApplied).toEqual({ not_reached: 1 });
  });
  it('the run\'s time budget: a plan not reached is counted, and the night is still recorded', async () => {
    const db = makeWakeDb(seedOf(plan()));
    const out = await runOn(db, NIGHT, { deps: { handlerStartMs: FIRST(NIGHT) - APPLY_BUDGET_MS } });
    expect(out).toMatchObject({ state: 'partial', notApplied: { not_reached: 1 } });
    expect(db.all('ideaWakes')).toEqual({});
    expect(db.all('ideaWakeNights')[NIGHT].plans.woken).toBe(1); // as decided; `changes` says nothing was written
    expect(db.all('ideaWakeNights')[NIGHT].changes.writes).toBe(0);
  });
  it('a run cut off before the night\'s document leaves a night the next run finishes, each wake once', async () => {
    const db = makeWakeDb(seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2' })));
    db.hooks.failCommitOf = (path) => path.startsWith('ideaWakeNights/');
    await expect(runOn(db, NIGHT)).rejects.toThrow('planted');
    expect(Object.keys(db.all('ideaWakes'))).toHaveLength(2);
    db.hooks.failCommitOf = null;
    const before = db.all('ideaWakes');
    expect(await runOn(db, NIGHT, { at: SECOND(NIGHT) })).toMatchObject({ state: 'complete', runs: 1, changes: { writes: 0 } });
    expect(db.all('ideaWakes')).toEqual(before);
  });
  it('every reason a plan\'s writes can be refused for is on the list the night counts by', () => {
    expect([...NOT_APPLIED_CODES]).toEqual(['plan_gone', 'rev_moved', 'wake_exists', 'wake_moved', 'request_moved', 'write_failed', 'not_reached']);
  });
});

describe('which night a run decides', () => {
  it('a holiday and a weekend decide the session before; when that night is complete, nothing is read of the plans, asked or written', async () => {
    for (const [at, night] of [['2026-11-27T11:45:00.000Z', '2026-11-25'], ['2026-12-26T11:45:00.000Z', '2026-12-24'], ['2026-12-20T15:00:00.000Z', '2026-12-18']]) {
      const db = makeWakeDb(seedOf(plan()));
      const first = await runOn(db, night, { at: Date.parse(at) });
      expect([at, first.night, first.state]).toEqual([at, night, 'complete']);
      const vendor = vendorOf({});
      const queries = db.log.queries.length;
      const commits = db.log.commits.length;
      expect(await runOn(db, night, { vendor, at: Date.parse(at) + 3_600_000 })).toEqual({ ok: true, night, already: 'complete' });
      expect(vendor.fetchImpl).not.toHaveBeenCalled();
      expect(db.log.queries.slice(queries).map((q) => q.collection)).toEqual(['ideaWakeNights']);
      expect(db.log.commits.length).toBe(commits);
    }
  });
  it('a half day is a session: its night is decided, with its own close', async () => {
    const db = makeWakeDb(seedOf(plan({ nextCheck: { date: '2026-12-24', rule: 'first_check' } })));
    expect(await runOn(db, '2026-12-24', { at: Date.parse('2026-12-25T11:45:00.000Z') })).toMatchObject({ night: '2026-12-24', state: 'complete' });
    expect(await readWokenPlans(db, { night: '2026-12-24' })).toMatchObject({ nightCloseIso: '2026-12-24T18:00:00.000Z', plans: [{ planId: 'plan-1' }] });
  });
  it('a night older than the newest on record is never written, whole or partial (R-5)', async () => {
    const db = makeWakeDb(seedOf(plan()));
    db.put('ideaWakeNights/2026-12-16', { night: '2026-12-16', state: 'complete' });
    const before = db.everything();
    const vendor = vendorOf({});
    expect(await runOn(db, NIGHT, { vendor })).toEqual({ ok: true, night: NIGHT, already: 'past' });
    expect(vendor.fetchImpl).not.toHaveBeenCalled();
    expect(db.everything()).toEqual(before);
  });
  it('missed nights are named on the next night, not written', async () => {
    const db = makeWakeDb(seedOf(plan({ nextCheck: { date: '2026-12-11', rule: 'first_check' } })));
    await runOn(db, '2026-12-09');
    await runOn(db, NIGHT);
    expect(Object.keys(db.all('ideaWakeNights'))).toEqual(['2026-12-09', NIGHT]);
    expect(db.all('ideaWakeNights')[NIGHT].missed).toEqual({ count: 3, nights: ['2026-12-10', '2026-12-11', '2026-12-14'] });
    // the date fell due on a missed night: woken once, late, saying both
    expect(Object.values(db.all('ideaWakes')).map((w) => [w.dueSession, w.opened.night, w.opened.late])).toEqual([['2026-12-11', NIGHT, true]]);
  });
  it.each([['a time that is not one', NaN, RangeError], ['a time past the calendar', Date.parse('2031-05-05T12:00:00.000Z'), null]])('%s: refused, and nothing is read or written', async (_, at, throws) => {
    const db = makeWakeDb(seedOf(plan()));
    const vendor = vendorOf({});
    const go = runOn(db, NIGHT, { vendor, at });
    if (throws) await expect(go).rejects.toThrow(throws);
    else expect(await go).toEqual({ ok: false, code: 'calendar_missing' });
    expect(db.log).toMatchObject({ queries: [], commits: [] });
    expect(vendor.fetchImpl).not.toHaveBeenCalled();
  });
  it('a peer map that cannot be read refuses the night: nothing is written, not even the night', async () => {
    const db = makeWakeDb(seedOf(plan({ research: { fields: { peers: { items: [{ symbol: 'PPP', from: 'map', linkId: 'L-1', otherLinkIds: [], research: null }], dropped: [] } } } })));
    const before = db.everything();
    expect(await runOn(db, NIGHT, { deps: { peerMapOn: () => null } })).toEqual({ ok: false, night: NIGHT, code: 'peer_map_unreadable' });
    expect(db.everything()).toEqual(before);
  });
});

describe('the right players only, and what is said rather than skipped', () => {
  it('an owner no longer admitted: not asked for, not woken, nothing written for the plan; with nobody admitted no request is made', async () => {
    const db = makeWakeDb(seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2', choice: { symbol: 'BBB', option: 'follow' } })));
    const vendor = vendorOf({});
    const out = await runOn(db, NIGHT, { vendor, deps: { admissionOf: (uid) => (uid === 'u-1' ? 'invited' : null) } });
    expect(vendor.asked).toEqual([['AAA']]);
    expect(out.plans).toMatchObject({ woken: 1, notWoken: { not_admitted: 1 } });
    expect(Object.values(db.all('ideaWakes')).map((w) => [w.planId, w.facts.admission])).toEqual([['plan-1', 'invited']]);
    const none = makeWakeDb(seedOf(plan()));
    const silent = vendorOf({});
    expect(await runOn(none, NIGHT, { vendor: silent, deps: { admissionOf: () => null } })).toMatchObject({ state: 'complete', plans: { woken: 0, notWoken: { not_admitted: 1 } } });
    expect(silent.fetchImpl).not.toHaveBeenCalled();
    expect(none.all('ideaWakes')).toEqual({});
  });
  it('a stored wake in a state the rules do not know is counted, named in the log, and no second wake is made over it (review N-3)', async () => {
    const id = wakeIdOf({ planId: 'plan-1', reason: 'check_date', key: { date: NIGHT } });
    const odd = { schema: 'fantasytrades.planWake/1', wakeId: id, userId: 'u-1', planId: 'plan-1', planRev: 1, reason: 'check_date', key: { date: NIGHT }, state: 'opne', opened: null };
    const db = makeWakeDb({ ...seedOf(plan()), [`ideaWakes/${id}`]: odd });
    const log = quiet();
    const out = await runOn(db, NIGHT, { deps: { log } });
    expect(out.wakesUnreadable).toEqual({ state_unknown: 1 });
    // handed to the rules, so no second one is even tried: the night completes with nothing refused
    expect(out).toMatchObject({ state: 'complete', notApplied: {} });
    expect(db.all('ideaWakeNights')[NIGHT].wakesUnreadable).toEqual({ state_unknown: 1 });
    expect(log.error.mock.calls).toEqual([['[planWake] stored wakes that cannot be used', JSON.stringify({ night: NIGHT, count: 1, wakes: [{ id, why: 'state_unknown', state: 'opne' }] })]]);
    expect(db.all('ideaWakes')).toEqual({ [id]: odd });
    expect(WAKE_STATES).not.toContain('opne');
  });
  it('an unknown state is found even when no plan and no history leads to it', async () => {
    const id = 'a'.repeat(64);
    const db = makeWakeDb({ ...seedOf(plan()), [`ideaWakes/${id}`]: { wakeId: id, planId: 'plan-gone', state: 'paused', opened: { night: '2025-01-02' } } });
    expect((await runOn(db, NIGHT)).wakesUnreadable).toEqual({ state_unknown: 1 });
  });
  it('an open request with no id whose plan is gone is counted once, as unreadable (the refuter, V-5)', async () => {
    const db = makeWakeDb({ ...seedOf(plan()), 'ideaCheckRequests/plan-gone': { planId: 'plan-gone', userId: 'u-1', open: { at: 'x', session: NIGHT }, recent: [] } });
    expect((await runOn(db, NIGHT)).requestsUnused).toEqual({});
    expect(db.all('ideaWakeNights')[NIGHT].requestsUnreadable).toBe(1);
  });
  it('an open request whose plan is gone, or is another player\'s, is counted and said (review A-8)', async () => {
    const open = { requestId: 'r', at: 'x', session: NIGHT };
    const db = makeWakeDb({ ...seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2' })), 'ideaCheckRequests/plan-gone': { planId: 'plan-gone', userId: 'u-1', open, recent: [] }, 'ideaCheckRequests/plan-2': { planId: 'plan-2', userId: 'u-9', open, recent: [] } });
    const out = await runOn(db, NIGHT);
    expect(out.requestsUnused).toEqual({ plan_missing: 1, other_owner: 1 });
    expect(db.all('ideaWakeNights')[NIGHT].requestsUnused).toEqual({ plan_missing: 1, other_owner: 1 });
    expect(out.wokenBy.request).toBe(0);
  });
  it('an open wake older than the history, on a plan the player ended, is found and withdrawn', async () => {
    const id = wakeIdOf({ planId: 'plan-1', reason: 'check_date', key: { date: '2026-08-03' } });
    const old = { schema: 'fantasytrades.planWake/1', wakeId: id, userId: 'u-1', planId: 'plan-1', planRev: 1, reason: 'check_date', key: { date: '2026-08-03' }, dueSession: '2026-08-03', state: 'open', opened: { night: '2026-08-03', late: false }, withdrawn: null, closed: null };
    const db = makeWakeDb({ ...seedOf(plan({ status: 'ended', rev: 2 })), [`ideaWakes/${id}`]: old });
    expect(await runOn(db, NIGHT)).toMatchObject({ state: 'complete', changes: { withdrawn: { plan_ended: 1 } } });
    expect(db.all('ideaWakes')[id]).toMatchObject({ state: 'withdrawn', withdrawn: { night: NIGHT, why: 'plan_ended' } });
  });
  it('a heads-up a check answered, withdrawn last week, still counts as the report\'s first check: the moved date is its one re-wake (R-4)', async () => {
    const key = { symbol: 'AAA', date: '2026-12-08' };
    const id = wakeIdOf({ planId: 'plan-1', reason: 'earnings_own', key });
    const answered = {
      schema: 'fantasytrades.planWake/1', wakeId: id, userId: 'u-1', planId: 'plan-1', planRev: 1, reason: 'earnings_own', key, dueSession: '2026-12-08', report: { date: '2026-12-08', timing: 'AfterMarket', period: '2026-10-31' },
      state: 'withdrawn', opened: null, closed: null, rewakeOf: null, withdrawn: { night: '2026-12-10', why: 'checked_since', checkedBy: { wakeId: 'x', night: '2026-12-09', closedNight: '2026-12-09' } },
    };
    const db = makeWakeDb({ ...seedOf(plan({ nextCheck: { date: '2027-01-20', rule: 'first_check' } })), [`ideaWakes/${id}`]: answered });
    await runOn(db, NIGHT, { vendor: vendorOf({ AAA: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] }) });
    const made = Object.values(db.all('ideaWakes')).filter((w) => w.wakeId !== id);
    expect(made.map((w) => [w.reason, w.key.date, w.state, w.rewakeOf, w.rewakeOfNight])).toEqual([['earnings_own', NIGHT, 'open', id, '2026-12-09']]);
  });
  it('a wake kept under another wake\'s id is counted and never used', async () => {
    const id = 'b'.repeat(64);
    const db = makeWakeDb({ ...seedOf(plan()), [`ideaWakes/${id}`]: { wakeId: 'c'.repeat(64), planId: 'plan-1', reason: 'check_date', key: { date: '2026-12-10' }, state: 'open', opened: { night: '2026-12-10', late: false } } });
    const out = await runOn(db, NIGHT);
    expect(out.wakesUnreadable).toEqual({ id_mismatch: 1 });
    expect(db.all('ideaWakeNights')[NIGHT].openWakes).toBe(1);
  });
  it.each([['no wake id', { wakeId: undefined }], ['another wake\'s id', { wakeId: 'c'.repeat(64) }], ['no plan', { planId: undefined }]])('a damaged document in the place of the plan\'s check-date wake (%s): counted, and the plan\'s other wakes are still made (review B-5)', async (_, patch) => {
    const id = wakeIdOf({ planId: 'plan-1', reason: 'check_date', key: { date: NIGHT } });
    const damaged = JSON.parse(JSON.stringify({ wakeId: id, planId: 'plan-1', userId: 'u-1', reason: 'check_date', key: { date: NIGHT }, state: 'open', opened: { night: NIGHT, late: false }, ...patch }));
    const db = makeWakeDb({ ...seedOf(plan()), [`ideaWakes/${id}`]: damaged });
    const out = await runOn(db, NIGHT, { vendor: vendorOf({ AAA: [{ date: NIGHT, timing: 'AfterMarket', period: '2026-10-31' }] }) });
    expect(out).toMatchObject({ state: 'complete', notApplied: {}, wokenBy: { earnings_own: 1 } });
    expect(Object.values(out.wakesUnreadable)).toEqual([1]);
    expect(db.all('ideaWakes')[id]).toEqual(damaged);
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((p) => p.reasons)).toEqual([['earnings_own']]);
  });
  it('a damaged check-date wake and no other reason: the plan is not woken, nothing is made in its place, and it is counted (the refuter, W-7)', async () => {
    const id = wakeIdOf({ planId: 'plan-1', reason: 'check_date', key: { date: NIGHT } });
    const db = makeWakeDb({ ...seedOf(plan()), [`ideaWakes/${id}`]: { wakeId: id, state: 'open' } });
    const out = await runOn(db, NIGHT);
    expect(out).toMatchObject({ state: 'complete', wakesUnreadable: { plan_missing: 1 }, changes: { writes: 0 } });
    expect(out.plans.woken).toBe(0);
    expect((await readWokenPlans(db, { night: NIGHT })).plans).toEqual([]);
  });
  it.each([['no plan', { planId: undefined }, 'plan_missing'], ['an unknown state', { state: 'opne' }, 'state_unknown']])('a damaged document in the place of a request\'s own wake (%s): the request stays open and is counted, never closed as answered (the refuter, W-3)', async (_, patch, why) => {
    const db = makeWakeDb(seedOf(plan({ nextCheck: { date: '2027-01-20', rule: 'first_check' } })));
    expect(await requestCheck(db, { uid: 'u-1', planId: 'plan-1', requestId: 'r-1', nowIso: '2026-12-15T15:00:00.000Z' })).toMatchObject({ ok: true });
    const { session } = db.peek('ideaCheckRequests/plan-1').open;
    const id = wakeIdOf({ planId: 'plan-1', reason: 'request', key: { requestId: 'r-1', session } });
    db.put(`ideaWakes/${id}`, JSON.parse(JSON.stringify({ wakeId: id, planId: 'plan-1', reason: 'request', key: { requestId: 'r-1', session }, state: 'open', opened: { night: NIGHT }, ...patch })));
    const before = db.peek('ideaCheckRequests/plan-1');
    const out = await runOn(db, NIGHT);
    expect(out).toMatchObject({ state: 'complete', requestsUnused: { wake_unreadable: 1 }, wakesUnreadable: { [why]: 1 }, changes: { writes: 0 } });
    expect(db.peek('ideaCheckRequests/plan-1')).toEqual(before);
  });
  it('a wake or a request whose plan id cannot be a document\'s: counted, and every other plan is still decided (the refuter, W-5)', async () => {
    const id = 'd'.repeat(64);
    const open = { requestId: 'r', at: 'x', session: NIGHT };
    const db = makeWakeDb({ ...seedOf(plan()), [`ideaWakes/${id}`]: { wakeId: id, planId: 'plan/1', state: 'open', opened: { night: NIGHT } }, 'ideaCheckRequests/plan-odd': { planId: 'a/b', userId: 'u-1', open, recent: [] } });
    const out = await runOn(db, NIGHT);
    expect(out).toMatchObject({ state: 'complete', plans: { woken: 1 }, wakesUnreadable: { plan_missing: 1 } });
    expect(db.all('ideaWakeNights')[NIGHT].requestsUnreadable).toBe(1);
    expect((await readWokenPlans(db, { night: NIGHT })).plans.map((p) => p.planId)).toEqual(['plan-1']);
  });
  it('a plan and a request each kept under another\'s id, together: both counted, and every other plan is still decided (the refuter, X-1)', async () => {
    const open = { requestId: 'r', at: 'x', session: NIGHT };
    const db = makeWakeDb({ ...seedOf(plan()), 'ideaPlans/plan-x': plan({ planId: 'other' }), 'ideaCheckRequests/plan-y': { planId: 'other-y', userId: 'u-1', open, recent: [] } });
    const out = await runOn(db, NIGHT);
    expect(out).toMatchObject({ state: 'complete', plans: { woken: 1, unreadable: 1 } });
    expect(db.all('ideaWakeNights')[NIGHT].requestsUnreadable).toBe(1);
  });
  it('a plan kept under another plan\'s id is counted as unreadable and never woken', async () => {
    const db = makeWakeDb({ 'ideaPlans/plan-x': plan(), 'ideaPlans/plan-1': plan() });
    const out = await runOn(db, NIGHT);
    expect(out.plans).toMatchObject({ read: 1, unreadable: 1, woken: 1 });
    expect(Object.values(db.all('ideaWakes')).map((w) => w.planId)).toEqual(['plan-1']);
  });
  it('the plans are read through the mask: a player\'s own words are never read or stored by the job', async () => {
    const db = makeWakeDb(seedOf(plan()));
    await runOn(db, NIGHT);
    const read = db.log.queries.find((q) => q.collection === 'ideaPlans');
    expect(read.select).not.toContain('words');
    expect(JSON.stringify([db.all('ideaWakes'), db.all('ideaWakeNights')])).not.toContain('what the player wrote');
  });
  it('one player\'s woken plans are theirs alone', async () => {
    const db = makeWakeDb(seedOf(plan(), plan({ planId: 'plan-2', userId: 'u-2' })));
    await runOn(db, NIGHT);
    expect((await readWokenPlansOf(db, { uid: 'u-2', night: NIGHT })).plans.map((p) => p.planId)).toEqual(['plan-2']);
  });
});
