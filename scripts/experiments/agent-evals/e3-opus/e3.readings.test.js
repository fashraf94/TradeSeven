// scripts/experiments/agent-evals/e3-opus/e3.readings.test.js
//
// Part D's readings 3, 4 and 5 (partD.mjs partDReadings) on synthetic records. E1's groupCounts is replaced by a
// double that hands back each side's counts as given, so these rows pin E3's own arithmetic: the pooled Jaccard per
// night and desk, the 10-point and 20-point lines, and reading 5 pooled over both desks.

import { describe, it, expect, vi } from 'vitest';

vi.mock('../e1-desk-audit/counts.mjs', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, groupCounts: (recs, tables, { deskKey }) => tables[recs[0]?.side ?? 'none'][deskKey] };
});

const { partDReadings } = await import('./partD.mjs');
const { jaccard } = await import('../e1-desk-audit/counts.mjs');

const NIGHTS = ['2026-01-02', '2026-02-02'];
const DESKS = ['TF', 'DV'];
const rec = (side, night, deskKey, names, accepted = true) => ({ side, night, deskKey, arm: 'B', accepted, drafts: accepted ? [{ counted: true, names }] : [] });
const countsOf = ({ tf = 1, dv = 1, inside = [0, 0], names = [10, 10] } = {}) => ({
  TF: { identity: { model: { uptrend: { share: tf } } }, spread: { model: { share: null } }, copying: { nonEmpty: { inside: inside[0], names: names[0], share: names[0] ? inside[0] / names[0] : null } } },
  DV: { identity: { model: { uptrend: { share: null } } }, spread: { model: { share: dv } }, copying: { nonEmpty: { inside: inside[1], names: names[1], share: names[1] ? inside[1] / names[1] : null } } },
});
const opts = { nights: NIGHTS, desks: DESKS };

describe('E3 reading 3: the pooled Jaccard of drafted names', () => {
  it('pools every draw per night and desk, means over the pairs, and reads below 0.5 as true', () => {
    const s = [rec('s', NIGHTS[0], 'TF', ['A', 'B']), rec('s', NIGHTS[0], 'TF', ['C']), rec('s', NIGHTS[0], 'DV', ['X']), rec('s', NIGHTS[1], 'TF', ['A']), rec('s', NIGHTS[1], 'DV', ['Y', 'Z'])];
    const o = [rec('o', NIGHTS[0], 'TF', ['A']), rec('o', NIGHTS[0], 'TF', ['B', 'C']), rec('o', NIGHTS[0], 'DV', ['W']), rec('o', NIGHTS[1], 'TF', ['A', 'Q']), rec('o', NIGHTS[1], 'DV', ['Y'])];
    const { r3 } = partDReadings(s, o, { s: countsOf(), o: countsOf() }, opts);
    expect(r3.pairs.map((p) => p.jaccard)).toEqual([1, 0, 0.5, 0.5]); // {A,B,C} both; {X} vs {W}; {A} vs {A,Q}; {Y,Z} vs {Y}
    expect(r3.meanJaccard).toBeCloseTo(0.5, 12);
    expect(r3.answer).toBe('not true'); // 0.5 is not below 0.5
    expect(jaccard(['A'], ['A', 'Q'])).toBe(0.5);
  });
  it('leaves out a pair whose side drafted nothing accepted, and says too few with none left', () => {
    const s = [rec('s', NIGHTS[0], 'TF', ['A']), rec('s', NIGHTS[0], 'DV', ['B'], false)];
    const o = [rec('o', NIGHTS[0], 'TF', ['Z']), rec('o', NIGHTS[0], 'DV', ['B'])];
    const { r3 } = partDReadings(s, o, { s: countsOf(), o: countsOf() }, opts);
    expect(r3.counted).toBe(1);
    expect(r3.meanJaccard).toBe(0);
    expect(r3.answer).toBe('true');
    const none = partDReadings([rec('s', NIGHTS[0], 'TF', ['A'], false)], [rec('o', NIGHTS[0], 'TF', ['A'])], { s: countsOf(), o: countsOf() }, opts);
    expect(none.r3.answer).toBe('too few to tell');
  });
});

describe('E3 readings 4 and 5: the lines', () => {
  const s = [rec('s', NIGHTS[0], 'TF', ['A'])];
  const o = [rec('o', NIGHTS[0], 'TF', ['A'])];
  it('reading 4 holds at 10 points on either desk and not at 9.9', () => {
    expect(partDReadings(s, o, { s: countsOf({ tf: 0.8, dv: 0.9 }), o: countsOf({ tf: 0.9, dv: 0.9 }) }, opts).r4.answer).toBe('true');
    expect(partDReadings(s, o, { s: countsOf({ tf: 0.8, dv: 0.5 }), o: countsOf({ tf: 0.8, dv: 0.6 }) }, opts).r4.answer).toBe('true');
    expect(partDReadings(s, o, { s: countsOf({ tf: 0.8, dv: 0.5 }), o: countsOf({ tf: 0.899, dv: 0.599 }) }, opts).r4.answer).toBe('not true');
    expect(partDReadings(s, o, { s: countsOf({ tf: 1, dv: 1 }), o: countsOf({ tf: 1, dv: 1 }) }, opts).r4.tf.room).toBe(0);
  });
  it('reading 5 pools inside names over drafted names across both desks, and holds at 20 points below', () => {
    const r = partDReadings(s, o, { s: countsOf({ inside: [3, 7], names: [10, 10] }), o: countsOf({ inside: [0, 0], names: [10, 10] }) }, opts).r5;
    expect(r.sonnet).toEqual({ inside: 10, names: 20, share: 0.5 });
    expect(r.opus.share).toBe(0);
    expect(r.gapPts).toBeCloseTo(50, 9);
    expect(r.answer).toBe('true');
    expect(r.byDesk.TF.sonnet).toBeCloseTo(0.3, 12);
    // pooled, not the mean of the desks: 1/20 + 9/10 → 10/30, not (0.05 + 0.9) / 2
    const p = partDReadings(s, o, { s: countsOf({ inside: [1, 9], names: [20, 10] }), o: countsOf({ inside: [0, 4], names: [20, 10] }) }, opts).r5;
    expect(p.sonnet.share).toBeCloseTo(10 / 30, 12);
    expect(p.gapPts).toBeCloseTo((10 / 30 - 4 / 30) * 100, 9);
    expect(p.answer).toBe('true'); // 20 points exactly
    const q = partDReadings(s, o, { s: countsOf({ inside: [1, 9], names: [20, 10] }), o: countsOf({ inside: [1, 4], names: [20, 10] }) }, opts).r5;
    expect(q.answer).toBe('not true');
  });
});
