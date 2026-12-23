// api/_utils/planWakes/replay.moves.test.js
//
// THE NUMBER OF RECORD (the price-move wake's build, the founder's go of 23 Dec 2026): "the build repeats the replay with
// the real rule and pins it". Phase 0's question 4 asked what the move wake costs in paid checks, and answered it with a
// stand-in for a rule that was not built: 4.56 checks per plan per 21 sessions with no peers, 4.66 with three. Here the
// same replay is walked by the REAL rule (rules.js decideNight, handed the stored facts as the job hands them), and the
// answer is pinned. If it were more than 0.05 from Phase 0's two figures, the first row below would be red.
//
// THE REPLAY. Task 3.1's own quarter (__fixtures__/replayNights.js: 63 sessions, plan-r3 with three peers and plan-r0
// with none, each symbol reporting once), and on it the real stocks' move nights (__fixtures__/movePatterns.js: every
// stock of the list, two windows of the half year the count judged, 4,938 stock-windows in 1,554 distinct patterns). Each
// pattern is a copy of the plan with a stock of its own, whose stored fact says "beyond the line" on the pattern's nights
// and "quiet" on the others. A stand-in for task 3.2 answers each woken plan that night: one check closes all its open
// wakes and moves its check date through intervals.js nextCheckAfterCheck, as replay.test.js does it.
//
// A paid check is a woken plan on a night: a move on a night that already wakes the plan joins that check (ruling 4).
// No request leaves this file; the earnings calendar is the quarter fixture's own.

import { describe, it, expect, beforeAll, vi } from 'vitest';

// The calendar's answer for a day never changes, and working it out is most of the time a night's decision takes (a
// profile of this replay: 86%). Here each day is worked out once and kept; the calendar itself is the real one, untouched.
vi.mock('../../../src/utils/marketCalendar.js', async (importOriginal) => {
  const real = await importOriginal();
  const once = (fn) => {
    const kept = new Map();
    return (day) => {
      if (typeof day !== 'string') return fn(day);
      if (!kept.has(day)) { const answer = fn(day); kept.set(day, answer && typeof answer === 'object' ? Object.freeze(answer) : answer); }
      return kept.get(day);
    };
  };
  return { ...real, getSessionForDate: once(real.getSessionForDate), getPreviousSessionDate: once(real.getPreviousSessionDate) };
});

import { decideNight } from './rules.js';
import { earningsBatchesOf, earningsBySymbolOf, earningsWindowOf } from './earnings.js';
import { countedSymbolsOf } from './peers.js';
import { nextCheckAfterCheck } from './intervals.js';
import { readEarningsDates } from '../sharedResearch/formMarket.js';
import * as F from './__fixtures__/replayNights.js';
import { stockDoc, downDoc, quietDoc, marketDoc } from './__fixtures__/moveFacts.js';
import { MOVE_PATTERNS, MOVE_PATTERN_NIGHTS, MOVE_PATTERN_STOCK_WINDOWS, MOVE_PATTERN_WINDOWS } from './__fixtures__/movePatterns.js';

/** Phase 0's two figures (the stand-in rule), and how far the real rule's may be from them before it is said first. */
const PHASE_0 = Object.freeze({ 'plan-r0': 4.56, 'plan-r3': 4.66 });
const TOLERANCE = 0.05;

const NIGHTS = F.QUARTER_SESSIONS;
const N = NIGHTS.length;
const PEER_MAP = Object.freeze({ linkIds: [], dueLinkIds: [] });
const nextDay = (d) => new Date(Date.parse(`${d}T12:00:00.000Z`) + 86_400_000).toISOString().slice(0, 10);
const runTimeOf = (night) => `${nextDay(night)}T11:45:00.000Z`;
const per21 = (checks) => (checks * 21) / N;
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
/** A copy's own stock: ZQ and three letters, a name no symbol of the quarter has. */
const symbolOf = (k) => `ZQ${[Math.floor(k / 676) % 26, Math.floor(k / 26) % 26, k % 26].map((c) => String.fromCharCode(65 + c)).join('')}`;
const nightsOf = (pattern) => (pattern === '' ? [] : pattern.split(',').map(Number));

/** A fake EODHD calendar: the rows of the asked symbols inside [from, to], as the vendor's rows carry them. */
const vendorFetch = (table) => async (url) => {
  const u = new URL(url);
  const symbols = u.searchParams.get('symbols').split(',').map((c) => c.replace(/\.US$/, ''));
  const rows = [];
  for (const s of symbols) {
    for (const r of table[s] ?? []) {
      if (r.date >= u.searchParams.get('from') && r.date <= u.searchParams.get('to')) rows.push({ code: `${s}.US`, report_date: r.date, date: r.period, before_after_market: r.timing, currency: 'USD', actual: null, estimate: null, difference: null, percent: null });
    }
  }
  return { ok: true, status: 200, json: async () => ({ type: 'Earnings', earnings: rows }) };
};

/** The quarter's earnings read for one base plan, night by night, through the real reader: made once, used by every copy. */
async function earningsOf(base) {
  const symbols = countedSymbolsOf(base, { peerMap: PEER_MAP }).counted.map((c) => c.symbol);
  const out = [];
  for (let i = 0; i < N; i += 1) {
    const window = earningsWindowOf(NIGHTS[i]);
    const batches = [];
    for (const b of earningsBatchesOf(symbols)) batches.push({ symbols: b, answer: await readEarningsDates({ symbols: b, from: window.from, to: window.to, apiKey: 'test-key', fetchImpl: vendorFetch(F.quarterVendorOn(i)), withReports: true }) });
    out.push(earningsBySymbolOf({ symbols, batches }));
  }
  return { stock: symbols[0], peers: symbols.slice(1), nights: out };
}

/**
 * Walk the quarter over one copy of `base` for each of `patterns` (each a list of the nights its stock moves), all in one
 * decision a night. `moves`: 'real' hands the rules each copy's stored fact (hard on its move nights, quiet otherwise);
 * 'off' hands them nothing of a move (the switch off). Each copy's result, in the order of `patterns`.
 */
function walk({ base, earnings, patterns, moves = 'real' }) {
  const copies = patterns.map((nights, k) => ({
    plan: { ...structuredClone(base), planId: `${base.planId}-${k}`, userId: `u-${base.planId}-${k}`, choice: { ...base.choice, symbol: symbolOf(k) } },
    moveNights: new Set(nights), checks: 0, raw: 0, joined: 0, own: 0, words: {},
  }));
  const byPlan = new Map(copies.map((c) => [c.plan.planId, c]));
  const admission = Object.fromEntries(copies.map((c) => [c.plan.userId, 'owner']));
  const wakes = new Map();
  const open = new Set();
  const made = { unusual_move: 0, other: 0 };
  for (let i = 0; i < N; i += 1) {
    const night = NIGHTS[i];
    const read = earnings.nights[i];
    // each copy's own stock reports exactly as the base plan's stock does
    const bySymbol = Object.fromEntries([...earnings.peers.map((s) => [s, read.bySymbol[s]]), ...copies.map((c) => [c.plan.choice.symbol, read.bySymbol[earnings.stock]])]);
    const templates = { quiet: quietDoc({ night, symbol: 'X' }), up: stockDoc({ night, symbol: 'X' }), down: downDoc({ night, symbol: 'X' }) };
    const handed = moves === 'off' ? null : {
      read: true, market: marketDoc({ night }),
      facts: Object.fromEntries(copies.map((c, k) => [c.plan.choice.symbol, { ...(c.moveNights.has(i) ? ((i + k) % 2 ? templates.down : templates.up) : templates.quiet), symbol: c.plan.choice.symbol }])),
    };
    const result = decideNight({
      night, nowIso: runTimeOf(night), plans: copies.map((c) => c.plan), admission, earnings: { bySymbol, state: read.state, counts: read.counts },
      requests: [], peerMap: PEER_MAP, wakes: [...wakes.values()], moves: handed,
    });
    if (!result.ok) throw new Error(`night ${i}: ${result.code}`);
    for (const w of result.writes) {
      if (w.op === 'create') {
        if (wakes.has(w.wakeId)) throw new Error(`night ${i}: a wake made over one that is there`);
        wakes.set(w.wakeId, w.doc);
        made[w.doc.reason === 'unusual_move' ? 'unusual_move' : 'other'] += 1;
        if (w.doc.reason === 'unusual_move' && !byPlan.get(w.planId).moveNights.has(i)) throw new Error(`night ${i}: a move wake on a night with no move`);
      } else if (w.op === 'update') {
        const held = wakes.get(w.wakeId);
        if (!held || held.state !== w.from) throw new Error(`night ${i}: a change from ${w.from} on ${held?.state}`);
        wakes.set(w.wakeId, { ...held, ...w.patch });
      } else throw new Error(`night ${i}: an unexpected write ${w.op}`);
      const now = wakes.get(w.wakeId);
      if (now.state === 'open') open.add(w.wakeId); else open.delete(w.wakeId);
    }
    const openOf = new Map();
    for (const id of open) { const w = wakes.get(id); (openOf.get(w.planId) ?? openOf.set(w.planId, []).get(w.planId)).push(w); }
    for (const a of result.plans) {
      const c = byPlan.get(a.planId);
      if (c.moveNights.has(i)) c.raw += 1;
      if (a.outcome !== 'woken') { if (a.outcome !== 'not_woken') throw new Error(`night ${i}: a plan answered ${a.outcome}`); continue; }
      c.words[i] = [...a.reasons];
      if (a.reasons.includes('unusual_move')) c[a.reasons.length > 1 ? 'joined' : 'own'] += 1;
      // task 3.2's part: ONE check answers all the plan's open wakes, then the plan's check date moves
      c.checks += 1;
      for (const w of openOf.get(a.planId) ?? []) { wakes.set(w.wakeId, { ...w, state: 'closed', closed: { night, checkId: `check:${a.planId}:${night}`, at: result.nightCloseIso } }); open.delete(w.wakeId); }
      const symbols = countedSymbolsOf(c.plan, { peerMap: PEER_MAP }).counted.map((x) => x.symbol);
      const next = nextCheckAfterCheck({ night, option: c.plan.choice.option, healthState: c.plan.health.state, symbols, earnings: { bySymbol } });
      if (!next.ok) throw new Error(`night ${i}: the next check ${next.code}`);
      c.plan = { ...c.plan, rev: c.plan.rev + 1, health: { state: c.plan.health.state, at: null, reason: null }, nextCheck: { ...c.plan.nextCheck, date: next.date, rule: next.rule, earningsSymbol: next.earningsSymbol } };
    }
    if (open.size > 0) throw new Error(`night ${i}: a wake was left open`);
  }
  return { copies, made, wakes };
}

/** The weighted figures of one base plan over the patterns of record. */
function figuresOf(copies) {
  let windows = 0; let checks = 0; let raw = 0; let joined = 0; let own = 0; let withAdded = 0;
  const each = [];
  copies.forEach((c, k) => {
    const weight = MOVE_PATTERNS[k][1];
    windows += weight; checks += c.checks * weight; raw += c.raw * weight; joined += c.joined * weight; own += c.own * weight;
    if (c.checks > 13) withAdded += weight;
    each.push([c.checks, weight]);
  });
  each.sort((a, b) => a[0] - b[0]);
  const at = (p) => { let seen = 0; for (const [v, w] of each) { seen += w; if (seen >= (p / 100) * windows) return v; } return each.at(-1)[0]; };
  return {
    stockWindows: windows,
    checksPer21: round(per21(checks / windows)),
    moveWakesPer21: round(per21(raw / windows)), joinedACheckAlreadyDuePer21: round(per21(joined / windows)), askedForACheckOfTheirOwnPer21: round(per21(own / windows)),
    netAddedPer21: round(per21(checks / windows) - per21(13)),
    shareOfWindowsWithAnAddedCheck: round(withAdded / windows),
    checksInTheQuarter: { p5: at(5), middle: at(50), p95: at(95), highest: each.at(-1)[0] },
  };
}

describe('the number of record: paid checks per plan per 21 sessions with the price-move wake, by the real rule', { timeout: 300_000 }, () => {
  const bases = Object.fromEntries(F.QUARTER_PLANS.map((p) => [p.planId, p]));
  const patterns = MOVE_PATTERNS.map(([p]) => nightsOf(p));
  const runs = {};
  beforeAll(async () => {
    for (const [planId, base] of Object.entries(bases)) {
      const earnings = await earningsOf(base);
      const started = performance.now();
      const real = walk({ base, earnings, patterns });
      runs[planId] = { earnings, real, figures: figuresOf(real.copies), ms: Math.round(performance.now() - started) };
    }
    console.log(`[replay, the real rule] paid checks per plan per 21 sessions with the price-move wake, a quarter of ${N} sessions, ${MOVE_PATTERN_STOCK_WINDOWS} stock-windows: ${JSON.stringify(Object.fromEntries(Object.entries(runs).map(([id, r]) => [id, r.figures])))} (${Object.values(runs).map((r) => r.ms).join(' + ')} ms)`);
  }, 300_000);

  it('THE NUMBER: within 0.05 of Phase 0\'s 4.56 (no peers) and 4.66 (three peers), and pinned', () => {
    for (const [planId, phase0] of Object.entries(PHASE_0)) {
      const got = runs[planId].figures.checksPer21;
      expect(Math.abs(got - phase0), `${planId}: ${got} against Phase 0's ${phase0}`).toBeLessThanOrEqual(TOLERANCE);
    }
    expect(runs['plan-r0'].figures.checksPer21).toBe(4.564);
    expect(runs['plan-r3'].figures.checksPer21).toBe(4.657);
  });
  it('the whole of it: the move wakes, how many joined a check already due, how many asked for one of their own, and the spread', () => {
    expect(runs['plan-r0'].figures).toEqual({
      stockWindows: 4938, checksPer21: 4.564, moveWakesPer21: 0.496, joinedACheckAlreadyDuePer21: 0.074, askedForACheckOfTheirOwnPer21: 0.422,
      netAddedPer21: 0.231, shareOfWindowsWithAnAddedCheck: 0.545, checksInTheQuarter: { p5: 13, middle: 14, p95: 15, highest: 18 },
    });
    expect(runs['plan-r3'].figures).toEqual({
      stockWindows: 4938, checksPer21: 4.657, moveWakesPer21: 0.496, joinedACheckAlreadyDuePer21: 0.081, askedForACheckOfTheirOwnPer21: 0.415,
      netAddedPer21: 0.324, shareOfWindowsWithAnAddedCheck: 0.636, checksInTheQuarter: { p5: 13, middle: 14, p95: 16, highest: 19 },
    });
  });
  it('the patterns of record are the fixture\'s: 1,554 patterns, 4,938 stock-windows, two windows of 63 nights, 7,343 move nights', () => {
    expect([MOVE_PATTERNS.length, MOVE_PATTERN_STOCK_WINDOWS, MOVE_PATTERN_NIGHTS, [...MOVE_PATTERN_WINDOWS]]).toEqual([1554, 4938, 63, [0, 59]]);
    expect(MOVE_PATTERNS.reduce((a, [, n]) => a + n, 0)).toBe(MOVE_PATTERN_STOCK_WINDOWS);
    expect(MOVE_PATTERNS.reduce((a, [p, n]) => a + nightsOf(p).length * n, 0)).toBe(7343);
    expect(new Set(MOVE_PATTERNS.map(([p]) => p)).size).toBe(MOVE_PATTERNS.length);
    expect(MOVE_PATTERNS[0]).toEqual(['', 1173]);
    for (const [p, n] of MOVE_PATTERNS) {
      const nights = nightsOf(p);
      expect(Number.isInteger(n) && n > 0, p).toBe(true);
      expect(nights.every((x, i) => Number.isInteger(x) && x >= 0 && x < N && (i === 0 || x > nights[i - 1])), p).toBe(true);
      expect(nights.join(','), p).toBe(p);
    }
    // 7,343 move nights over 4,938 windows of 63 sessions is the count's own rate: about one night in forty
    expect(round(7343 / (4938 * 63), 4)).toBe(0.0236);
  });
  it('every move night made exactly one move wake, opened that night and answered by that night\'s one check; none on any other night', () => {
    for (const [planId, r] of Object.entries(runs)) {
      const moveNights = patterns.reduce((a, p) => a + p.length, 0);
      expect([planId, r.real.made.unusual_move]).toEqual([planId, moveNights]);
      const moveWakes = [...r.real.wakes.values()].filter((w) => w.reason === 'unusual_move');
      expect(moveWakes).toHaveLength(moveNights);
      expect(moveWakes.every((w) => w.state === 'closed' && w.opened.night === w.key.date && w.closed.night === w.key.date && w.facts.move.night === w.key.date)).toBe(true);
      // rule 6, the "second reader": why each was made can be told from the stored document alone
      const rebuilt = (w) => w.facts.move.measure.beyond === true && w.facts.move.night === w.key.date && w.key.date === w.dueSession && w.dueSession === w.createdNight
        && w.facts.move.symbol === w.key.symbol && w.facts.symbols.counted[0].symbol === w.key.symbol && w.facts.plan.madeSession <= w.createdNight
        && w.facts.move.source.stock.id === `${w.key.date}_${w.key.symbol}` && w.facts.move.stock.move === w.facts.move.stock.close / w.facts.move.stock.priorClose - 1
        && Math.sign(w.facts.move.stock.move) === Math.sign(w.facts.move.measure.tonight) && w.ruleVersion === 'plan-wake/2';
      expect(moveWakes.filter((w) => !rebuilt(w))).toEqual([]);
      expect(new Set(moveWakes.map((w) => Math.sign(w.facts.move.stock.move)))).toEqual(new Set([1, -1])); // both directions
      // each copy: as many move wakes as its pattern has nights, and each is among that night's reasons
      r.real.copies.forEach((c, k) => {
        expect(c.raw).toBe(patterns[k].length);
        expect(c.joined + c.own).toBe(patterns[k].length);
        for (const i of patterns[k]) expect(c.words[i]).toContain('unusual_move');
      });
    }
  });
  it('ruling 4, counted: a move on a night that already wakes the plan adds its reason and no check', () => {
    for (const r of Object.values(runs)) {
      r.real.copies.forEach((c) => {
        // a check a night at most, and never more checks than the 13 of the quarter plus the moves that asked for their own
        expect(c.checks).toBe(Object.keys(c.words).length);
        expect(c.checks).toBeLessThanOrEqual(13 + c.own);
      });
      const joined = r.real.copies.filter((c) => c.joined > 0);
      expect(joined.length).toBeGreaterThan(100);
      for (const c of joined) expect(Object.values(c.words).some((reasons) => reasons.includes('unusual_move') && reasons.length > 1)).toBe(true);
    }
  });
  it('the control: with no move, and with the switch off, each plan\'s quarter is the one the fixture wrote by hand (13 checks, 4.33)', () => {
    for (const [planId, base] of Object.entries(bases)) {
      const { earnings, real } = runs[planId];
      // the pattern with no move night is the fixture's first
      expect(real.copies[0].words).toEqual(F.QUARTER_EXPECTED[planId]);
      expect(real.copies[0].checks).toBe(13);
      const off = walk({ base, earnings, patterns: [[], [5, 22]], moves: 'off' });
      expect(off.copies.map((c) => c.words)).toEqual([F.QUARTER_EXPECTED[planId], F.QUARTER_EXPECTED[planId]]);
      expect(off.made.unusual_move).toBe(0);
      expect(round(per21(13), 2)).toBe(4.33);
    }
  });
  it('what one move costs, by the night it falls on: it joins a check already due, or adds one check, and moves the check date after it', () => {
    const cost = {};
    for (const [planId, base] of Object.entries(bases)) {
      const one = walk({ base, earnings: runs[planId].earnings, patterns: NIGHTS.map((_, k) => [k]) });
      const added = one.copies.map((c) => c.checks - 13);
      const hist = {};
      for (const a of added) hist[a] = (hist[a] ?? 0) + 1;
      cost[planId] = { joined: one.copies.filter((c) => c.joined === 1).length, added: hist, meanAdded: round(added.reduce((x, y) => x + y, 0) / N) };
    }
    expect(cost).toEqual({
      'plan-r3': { joined: 13, added: { 0: 26, 1: 37 }, meanAdded: 0.587 },
      'plan-r0': { joined: 13, added: { 0: 40, 1: 23 }, meanAdded: 0.365 },
    });
  });
});
