// src/screens/hubBandTimingVerdict.test.js
//
// The band timing page's reading and PH-15's verdict (Amendment H PH-89), from given frame samples, on each side of each threshold:
// live at 55 fps or better with the 95th-percentile frame time at 8 ms or under; otherwise half rate at a steady 30 fps with 5 % or fewer
// gaps late (over 50 ms); otherwise still; and no verdict for a run that measured less than 57 of its 60 seconds.

import { describe, expect, it } from 'vitest';
import {
  BOTH_MIN_SHARE, BOTH_VIEWS, HALF_LATE_GAP_MS, HALF_MAX_LATE_SHARE, HALF_MIN_FPS, LIVE_MAX_P95_MS, LIVE_MIN_FPS, RUN_MIN_MS, TIMING_RUN_MS, TIMING_VERDICTS,
  timingReading, timingVerdict,
} from './hubBandTimingVerdict';

/**
 * A run's samples: `frames` frame gaps summing to exactly `ms` (whole-ms gaps, the remainder spread one ms at a time, so the frames per
 * second are exact), `late` of them `lateGap` ms long, every frame costing `cost(i)` ms.
 */
function samplesOf({ frames, ms = TIMING_RUN_MS, late = 0, lateGap = 60, cost = () => 4 }) {
  const rest = ms - late * lateGap;
  const n = frames - late;
  const base = Math.floor(rest / n);
  let extra = rest - base * n;
  const gaps = [];
  for (let i = 0; i < n; i += 1) { gaps.push(base + (extra > 0 ? 1 : 0)); extra -= 1; }
  for (let i = 0; i < late; i += 1) gaps.splice(Math.floor(((i + 1) * gaps.length) / (late + 1)), 0, lateGap);
  const out = [{ t: 1000, cost: cost(0) }];
  for (let i = 0; i < gaps.length; i += 1) out.push({ t: out[i].t + gaps[i], cost: cost(i + 1) });
  return out;
}
/** A cost list whose 95th percentile (the lab's index, floor(n × 0.95)) is exactly `p95`, everything under it 3 ms. */
const costsWithP95 = (count, p95) => (i) => (i >= Math.floor(count * 0.95) ? p95 : 3);

describe('the rule\'s numbers (PH-15)', () => {
  it('are the spec\'s and the record\'s', () => {
    expect([TIMING_RUN_MS, RUN_MIN_MS, LIVE_MIN_FPS, LIVE_MAX_P95_MS, HALF_MIN_FPS, HALF_MAX_LATE_SHARE, HALF_LATE_GAP_MS]).toEqual([60000, 57000, 55, 8, 30, 0.05, 50]);
    expect(TIMING_VERDICTS).toEqual({ LIVE: 'live', HALF: 'half', STILL: 'still' });
  });
});

describe('the reading of a run: frames a second, the 95th-percentile frame time, late gaps', () => {
  it('counts frames over the time they span, the cost\'s 95th percentile, and late gaps', () => {
    const r = timingReading(samplesOf({ frames: 3600, cost: costsWithP95(3601, 6.5) }));
    expect(r.frames).toBe(3600);
    expect(r.measuredMs).toBe(60000);
    expect(r.fps).toBe(60);
    expect(r.p95Ms).toBe(6.5);
    expect(r.lateShare).toBe(0);
    expect(r.verdict).toBe('live');
  });

  it('a hidden page\'s gap (a resumed frame) is no frame and no time', () => {
    const s = samplesOf({ frames: 3600 });
    const shifted = [...s.slice(0, 1801), ...s.slice(1801).map((x, i) => ({ ...x, t: x.t + 30000, resumed: i === 0 }))];
    const r = timingReading(shifted);
    expect(r.frames).toBe(3599);
    expect(r.measuredMs).toBe(60000 - (s[1801].t - s[1800].t));
    expect(r.lateShare).toBe(0);
  });

  it('nothing measured: no numbers and no verdict', () => {
    for (const none of [[], [{ t: 1, cost: 2 }], null, undefined, [{ t: NaN, cost: 1 }, { t: 5, cost: 1 }]]) {
      expect(timingReading(none), JSON.stringify(none)).toEqual({ frames: 0, measuredMs: 0, fps: null, avgMs: null, p95Ms: null, lateShare: null, bothShare: null, verdict: null });
    }
  });
});

describe('the verdict from given samples, on each side of each threshold', () => {
  it('live: 55 fps exactly with the 95th percentile at 8 ms exactly; one side of each misses it', () => {
    const at = (frames, p95) => timingReading(samplesOf({ frames, cost: costsWithP95(frames + 1, p95) }));
    expect(at(3300, 8)).toMatchObject({ fps: 55, p95Ms: 8, verdict: 'live' });
    // 54.95 fps: not live (half rate holds: 30 fps and no late gaps).
    expect(at(3297, 8)).toMatchObject({ fps: 54.95, verdict: 'half' });
    // 8.01 ms: not live.
    expect(at(3300, 8.01)).toMatchObject({ fps: 55, p95Ms: 8.01, verdict: 'half' });
    expect(at(3600, 8.01).verdict).toBe('half');
    expect(at(3600, 7.99).verdict).toBe('live');
  });

  it('half rate: 30 fps exactly with 5 % of gaps late exactly; one side of each is still', () => {
    // 30 fps, no gap late.
    expect(timingReading(samplesOf({ frames: 1800, cost: () => 20 }))).toMatchObject({ fps: 30, lateShare: 0, verdict: 'half' });
    // 29.9 fps: still.
    expect(timingReading(samplesOf({ frames: 1794, cost: () => 20 }))).toMatchObject({ fps: 29.9, verdict: 'still' });
    // 2,000 frames with 100 of them late (5 %): half; with 101 (5.05 %): still.
    expect(timingReading(samplesOf({ frames: 2000, late: 100, cost: () => 20 }))).toMatchObject({ lateShare: 0.05, verdict: 'half' });
    expect(timingReading(samplesOf({ frames: 2000, late: 101, cost: () => 20 }))).toMatchObject({ lateShare: 0.0505, verdict: 'still' });
    // A gap of exactly 50 ms is not late; 51 is.
    expect(timingReading(samplesOf({ frames: 2000, late: 200, lateGap: 50, cost: () => 20 })).lateShare).toBe(0);
    expect(timingReading(samplesOf({ frames: 2000, late: 200, lateGap: 51, cost: () => 20 })).lateShare).toBe(0.1);
  });

  it('a fast run with a slow 95th percentile is half rate, not live; a fast run with late gaps is still under live\'s bar only by its cost', () => {
    expect(timingReading(samplesOf({ frames: 3600, cost: costsWithP95(3601, 12) })).verdict).toBe('half');
    expect(timingVerdict({ fps: 60, p95Ms: 8, lateShare: 0.2 })).toBe('live');
    expect(timingVerdict({ fps: 60, p95Ms: 9, lateShare: 0.2 })).toBe('still');
  });

  // The review's B3: the page times TWO figures; a run whose frames drew fewer (a figure failed to load, a view was lost) says nothing.
  it('a run that drew both figures in under 95 % of its frames gives no verdict; 95 % exactly gives one', () => {
    expect([BOTH_MIN_SHARE, BOTH_VIEWS]).toEqual([0.95, 2]);
    /** 2,000 samples (1,999 frames over the 60 s), the first `ones` of them drawing one view. */
    const withOnes = (ones) => samplesOf({ frames: 1999 }).map((s, i) => ({ ...s, views: i < ones ? 1 : 2 }));
    expect(timingReading(withOnes(0))).toMatchObject({ bothShare: 1, verdict: 'half' });
    // 100 of 2,000 with one view: 95 % exactly drew both — a verdict.
    expect(timingReading(withOnes(100))).toMatchObject({ bothShare: 0.95, verdict: 'half' });
    // 101: 94.95 % — none.
    expect(timingReading(withOnes(101))).toMatchObject({ bothShare: 0.9495, verdict: null });
    // One figure throughout: none, however fast.
    expect(timingReading(samplesOf({ frames: 3600 }).map((s) => ({ ...s, views: 1 }))).verdict).toBeNull();
  });

  it('a run that measured less than 57 of its 60 seconds gives no verdict; 57 exactly gives one', () => {
    expect(timingReading(samplesOf({ frames: 3300, ms: 56999 })).verdict).toBeNull();
    expect(timingReading(samplesOf({ frames: 3300, ms: 57000 })).verdict).toBe('live');
  });
});
