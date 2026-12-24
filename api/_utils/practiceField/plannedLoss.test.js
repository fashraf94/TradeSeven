// api/_utils/practiceField/plannedLoss.test.js
//
// Beta task 5.4: the planned loss of one share (plannedLoss.js), on figures worked by hand, and the row that holds that
// nothing the app runs imports it until task 6.2.

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf } from '../filmRoom/__fixtures__/jsSource.js';
import { plannedLossOf, worstFallOf, FALL_SESSIONS, FALL_BASES, PLANNED_LOSS_VERSION } from './plannedLoss.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');

/** 61 bars, newest first, dated by plain counting (the module reads order, not a calendar). Every close is 100. */
const day = (i) => new Date(Date.UTC(2026, 9, 30) - i * 86_400_000).toISOString().slice(0, 10);
const bars = (change = {}, n = 61) => Array.from({ length: n }, (_, i) => ({ date: day(i), close: 100, low: 100, firstWindow: 100, ...(change[i] ?? {}) }));
const KNOWN = { ok: true, basis: 'close_to_low', value: 0.03 };
const PLAN = { entry: 100, stop: 96, atr14: 2, fall: KNOWN, costFraction: 0.002 };

describe('the planned loss a share: (entry less stop) + ATR14 + entry × g + cost', () => {
  it('worked by hand: 4 to the stop, 2 for the average range, 3 for the worst fall, 0.20 to sell: 9.20 a share', () => {
    const p = plannedLossOf(PLAN);
    expect(p).toMatchObject({ ok: true, version: PLANNED_LOSS_VERSION, basis: 'close_to_low' });
    expect(p.perShare).toBeCloseTo(9.2, 10);
    expect(p.parts.toStop).toBe(4);
    expect(p.parts.atr14).toBe(2);
    expect(p.parts.overnight).toBeCloseTo(3, 10);
    expect(p.parts.cost).toBeCloseTo(0.2, 10);
  });
  it('g and the cost are shares of the ENTRY price, not of the stop or the average range', () => {
    const p = plannedLossOf({ ...PLAN, entry: 50, stop: 48 });
    expect(p.parts.overnight).toBeCloseTo(1.5, 10);
    expect(p.parts.cost).toBeCloseTo(0.1, 10);
    expect(p.perShare).toBeCloseTo(2 + 2 + 1.5 + 0.1, 10);
  });
  it('a known zero is a number: no fall in 60 sessions, or no cost, still gives a plan', () => {
    const p = plannedLossOf({ ...PLAN, fall: { ...KNOWN, value: 0 }, costFraction: 0 });
    expect(p.ok).toBe(true);
    expect(p.perShare).toBe(6);
  });
  it('nothing is rounded: a third of a cent stays', () => {
    expect(plannedLossOf({ ...PLAN, atr14: 2.003333, costFraction: 0 }).perShare).toBeCloseTo(9.003333, 10);
  });
  it.each([
    ['the entry', { entry: null }, 'entry_missing'], ['an entry of zero', { entry: 0 }, 'entry_missing'], ['the stop', { stop: undefined }, 'stop_missing'],
    ['a stop at the entry', { stop: 100 }, 'stop_not_below_entry'], ['a stop above it', { stop: 101 }, 'stop_not_below_entry'],
    ['the average range', { atr14: null }, 'atr14_missing'], ['an average range of zero', { atr14: 0 }, 'atr14_missing'], ['a text figure', { atr14: '2' }, 'atr14_missing'],
    ['the fall', { fall: null }, 'fall_missing'], ['a fall with no value', { fall: { ok: true, basis: 'close_to_low' } }, 'fall_unusable'],
    ['the stored worst open, which is not one of the rule\'s bases', { fall: { ok: true, basis: 'stored_open', value: 0.03 } }, 'fall_unusable'], ['a fall with no basis', { fall: { ok: true, value: 0.03 } }, 'fall_unusable'],
    ['a fall below zero', { fall: { ...KNOWN, value: -0.01 } }, 'fall_unusable'],
    ['the cost', { costFraction: null }, 'cost_missing'], ['a cost below zero', { costFraction: -0.001 }, 'cost_missing'], ['a cost that is not a number', { costFraction: NaN }, 'cost_missing'],
  ])('%s missing or unusable: said with its reason, never a number', (_name, change, reason) => {
    const p = plannedLossOf({ ...PLAN, ...change });
    expect(p).toMatchObject({ ok: false, reason, version: PLANNED_LOSS_VERSION });
    expect(p.perShare).toBeUndefined();
  });
  it('a missing fall hands on its own reason; no input at all is missing, not a throw', () => {
    expect(plannedLossOf({ ...PLAN, fall: worstFallOf({ basis: 'first_window', bars: bars({}, 40) }) })).toMatchObject({ ok: false, reason: 'fall_missing', because: 'too_few_sessions' });
    expect(plannedLossOf()).toMatchObject({ ok: false, reason: 'entry_missing' });
  });
});

describe('g: the worst fall from a close to the next session\'s price, over 60 sessions', () => {
  it('each basis reads its own price: a 2% fall to a first window, a 4% fall to a low', () => {
    const b = bars({ 10: { firstWindow: 98, low: 97 }, 20: { low: 96 } });
    expect(worstFallOf({ basis: 'first_window', bars: b })).toMatchObject({ ok: true, basis: 'first_window', date: day(10), sessions: 60 });
    expect(worstFallOf({ basis: 'first_window', bars: b }).value).toBeCloseTo(0.02, 10);
    expect(worstFallOf({ basis: 'close_to_low', bars: b })).toMatchObject({ date: day(20) });
    expect(worstFallOf({ basis: 'close_to_low', bars: b }).value).toBeCloseTo(0.04, 10);
  });
  it('the fall is measured from the session BEFORE, as a share of that close', () => {
    // the close before it is 200, so 190 is a fall of 5%, though 190 is far above every other close
    expect(worstFallOf({ basis: 'first_window', bars: bars({ 5: { firstWindow: 190 }, 6: { close: 200 } }) }).value).toBeCloseTo(0.05, 10);
  });
  it('never below zero: sixty rises give zero and no date', () => {
    const up = Array.from({ length: 61 }, (_, i) => ({ date: day(i), close: 200 - i, low: 200 - i, firstWindow: 200 - i }));
    expect(worstFallOf({ basis: 'first_window', bars: up })).toMatchObject({ ok: true, value: 0, date: null });
  });
  it('exactly sixty falls: the sixtieth counts, a sixty-first does not, and the oldest bar\'s own price is not read', () => {
    expect(FALL_SESSIONS).toBe(60);
    expect(worstFallOf({ basis: 'first_window', bars: bars({ 59: { firstWindow: 93 } }) })).toMatchObject({ date: day(59) });
    expect(worstFallOf({ basis: 'first_window', bars: bars({ 60: { firstWindow: 50 } }, 70) }).value).toBe(0);
    expect(worstFallOf({ basis: 'first_window', bars: bars({ 60: { firstWindow: null } }) }).ok).toBe(true);
  });
  it('a missing price is missing, with its date: never skipped, never read as no fall', () => {
    expect(worstFallOf({ basis: 'first_window', bars: bars({ 7: { firstWindow: null }, 3: { firstWindow: 95 } }) })).toMatchObject({ ok: false, reason: 'price_missing', dates: [day(7)] });
    expect(worstFallOf({ basis: 'close_to_low', bars: bars({ 0: { low: undefined } }) })).toMatchObject({ ok: false, reason: 'price_missing', dates: [day(0)] });
    expect(worstFallOf({ basis: 'close_to_low', bars: bars({ 60: { close: 0 } }) })).toMatchObject({ ok: false, reason: 'close_missing', dates: [day(60)] });
  });
  it('sixty bars are too few (they hold 59 falls); bars out of order and a basis nobody named are refused', () => {
    expect(worstFallOf({ basis: 'first_window', bars: bars({}, 60) })).toMatchObject({ ok: false, reason: 'too_few_sessions', required: 61, available: 60 });
    expect(worstFallOf({ basis: 'first_window', bars: bars().reverse() })).toMatchObject({ ok: false, reason: 'bars_out_of_order' });
    for (const basis of ['close_to_open', 'toString', undefined]) expect(worstFallOf({ basis, bars: bars() })).toMatchObject({ ok: false, reason: 'unknown_basis' });
    expect(worstFallOf()).toMatchObject({ ok: false, reason: 'unknown_basis' });
    expect(Object.keys(FALL_BASES)).toEqual(['first_window', 'close_to_low']);
  });
});

describe('nothing the app runs reads it yet (task 6.2\'s sizing rule does, and nothing the app runs reads that rule)', () => {
  const SKIP = new Set(['node_modules', 'dist', 'coverage', 'docs']);
  const walk = (rel, out) => {
    for (const e of readdirSync(path.join(ROOT, rel), { withFileTypes: true })) {
      if (e.name.startsWith('.') || SKIP.has(e.name)) continue;
      const child = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(child, out);
      else if (/\.(?:[cm]?js|jsx|ts|tsx)$/.test(e.name)) out.push(child);
    }
    return out;
  };
  const importers = (files) => files.filter((f) => /plannedLoss/i.test(f.text) && importSpecifiersOf(f.text, f.path).some((s) => /(?:^|\/)plannedLoss(?:\.js)?(?:[?#].*)?$/i.test(s))).map((f) => f.path).sort();
  // read once, outside a row's five seconds, as the daily-bars import guard does
  const files = ['api', 'src', 'scripts', 'test'].flatMap((top) => walk(top, [])).map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') }));
  it('its only importers are this test, the sizing rule that takes the loss of a share from it (task 6.2) and the measurement that produced its figures', () => {
    expect(files.length).toBeGreaterThan(1000);
    expect(importers(files)).toEqual([
      'api/_utils/practiceField/plannedLoss.test.js', 'api/_utils/practiceField/tradeSizing.js',
      'scripts/experiments/stop-room/run.mjs', 'scripts/experiments/stop-room/sizes.mjs', 'scripts/experiments/stop-room/stops.mjs',
    ]);
  });
  it('the scan sees each way in: a plain import, a re-export and a dynamic import; a comment is not one', () => {
    const f = (text) => importers([{ path: 'api/x.js', text }]);
    expect(f("import { plannedLossOf } from './_utils/practiceField/plannedLoss.js';")).toHaveLength(1);
    expect(f("export * from './plannedLoss.js';")).toHaveLength(1);
    expect(f("const m = await import('./plannedLoss.js');")).toHaveLength(1);
    expect(f('// see plannedLoss.js\nexport const a = 1;')).toHaveLength(0);
  });
  it('it imports nothing itself, and its code names no clock, chance, process or network', () => {
    const text = readFileSync(path.join(HERE, 'plannedLoss.js'), 'utf8');
    expect(importSpecifiersOf(text, 'plannedLoss.js')).toEqual([]);
    const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    const REACH = /\b(?:Date|random|performance|process|globalThis|fetch|console|setTimeout|require)\b/;
    expect(code(text)).not.toMatch(REACH);
    expect(code(text.replace("  if (!isPrice(entry))", "  if (Date.now() < 0) return null;\n  if (!isPrice(entry))"))).toMatch(REACH); // planted
  });
});

describe('g and the rule at their edges', () => {
  it('the newest session\'s own fall counts, though that session\'s close is not needed', () => {
    const g = worstFallOf({ basis: 'first_window', bars: bars({ 0: { firstWindow: 95, close: null } }) });
    expect(g).toMatchObject({ ok: true, version: PLANNED_LOSS_VERSION, date: day(0) });
    expect(g.value).toBeCloseTo(0.05, 10);
  });
  it('on a tie the newest session is named; a flat window falls on no date', () => {
    expect(worstFallOf({ basis: 'close_to_low', bars: bars({ 10: { low: 96 }, 20: { low: 96 } }) }).date).toBe(day(10));
    expect(worstFallOf({ basis: 'close_to_low', bars: bars() })).toMatchObject({ ok: true, value: 0, date: null });
  });
  it('one date twice, or two swapped in the middle, is out of order', () => {
    expect(worstFallOf({ basis: 'close_to_low', bars: bars({ 31: { date: day(30) } }) })).toMatchObject({ ok: false, reason: 'bars_out_of_order' });
    expect(worstFallOf({ basis: 'close_to_low', bars: bars({ 30: { date: day(31) }, 31: { date: day(30) } }) })).toMatchObject({ ok: false, reason: 'bars_out_of_order' });
  });
  it('a fall or a cost of the whole price is unusable; the version is the one named', () => {
    expect(plannedLossOf({ ...PLAN, fall: { ...KNOWN, value: 1 } })).toMatchObject({ ok: false, reason: 'fall_unusable' });
    expect(plannedLossOf({ ...PLAN, costFraction: 1 })).toMatchObject({ ok: false, reason: 'cost_missing' });
    expect(PLANNED_LOSS_VERSION).toBe('planned-loss/v0.1-provisional');
  });
});
