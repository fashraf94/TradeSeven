// src/screens/hubBandTimingVerdict.js
//
// The band timing page's reading (Amendment H PH-89; spec PH-15): from the AgentForm engine's frame samples over one run, the average
// frames per second, the 95th-percentile frame time and PH-15's verdict. Pure: samples in, numbers and a word out. No import.
//
// THE SAMPLES are the engine's own (src/components/AgentForm/engine/engine.js onFrame, the lab's source: src/screens/AgentFormLab.jsx):
// one per frame the engine draws, `{ t, cost, resumed }` — `t` the frame's time, `cost` the ms the engine spent on that frame (every
// render and every copy, both figures), `resumed` true for the first frame after a hidden page or a stopped loop, whose gap is not a frame.
//   frames per second   the frames over the time they span, hidden-page gaps left out (the lab's readoutLine);
//   frame time          a frame's cost, the work the phone did for it; the 95th percentile is the cost 95 % of frames stay at or under
//                       (the lab's p95, and the rule's "slowest 5 % of frames at 8 ms or under" — a frame INTERVAL never reads 8 ms at
//                       60 Hz, so the rule can only mean the cost);
//   late                a gap between two frames longer than HALF_LATE_GAP_MS — the half rate's own late (the lab's, at half rate).
// THE VERDICT, PH-15's rule as written (the spec, 26 Nov): "live at 55 frames a second or better over 60 seconds with the slowest 5 % of
// frames at 8 ms or under; otherwise half rate; otherwise still". Half rate's own condition is the rule's record (the agent form S0
// report §8, Phase 0 §5): "a steady 30 fps with late ≤ 5 %", read here from the same run (drawing every other frame needs the phone to
// hold at least 30 frames a second without long gaps). A run that measured less than RUN_MIN_MS of frames — the page hidden, the loop
// stopped — or that drew fewer than two figures in more than 5 % of its frames gives no verdict: it is run again.

/** The run: 60 seconds (PH-89). */
export const TIMING_RUN_MS = 60000;
/** The least the run must have measured (frames over time, hidden gaps left out) for a verdict: 95 % of the run. */
export const RUN_MIN_MS = 57000;
/** PH-15: live at this many frames a second or better... */
export const LIVE_MIN_FPS = 55;
/** ...with the 95th-percentile frame time at this many ms or under. */
export const LIVE_MAX_P95_MS = 8;
/** The half rate's record: a steady 30 frames a second... */
export const HALF_MIN_FPS = 30;
/** ...with at most this share of gaps late, a late gap being longer than HALF_LATE_GAP_MS (1.5 frames at the half rate's 33 ms). */
export const HALF_MAX_LATE_SHARE = 0.05;
export const HALF_LATE_GAP_MS = 50;

/**
 * The run times TWO figures: a frame sample's `views` is how many views the engine drew in it. A run in which fewer than this share of
 * frames drew both band figures (one failed to load, its WebGL view was lost) gives no verdict.
 */
export const BOTH_MIN_SHARE = 0.95;
export const BOTH_VIEWS = 2;

/** The three verdicts — the values of src/components/CommandCenter/hub/hubFlags.js BAND_ARCHETYPE_PHONE. */
export const TIMING_VERDICTS = Object.freeze({ LIVE: 'live', HALF: 'half', STILL: 'still' });

/**
 * One run's reading: `{ frames, measuredMs, fps, avgMs, p95Ms, lateShare, verdict }` — `verdict` null when the run measured too little.
 * `samples` in the engine's order.
 */
export function timingReading(samples) {
  const list = Array.isArray(samples) ? samples.filter((s) => s && Number.isFinite(s.t) && Number.isFinite(s.cost)) : [];
  let frames = 0;
  let measuredMs = 0;
  let late = 0;
  for (let i = 1; i < list.length; i += 1) {
    if (list[i].resumed) continue;
    const gap = list[i].t - list[i - 1].t;
    if (!(gap > 0)) continue;
    frames += 1;
    measuredMs += gap;
    if (gap > HALF_LATE_GAP_MS) late += 1;
  }
  if (frames < 1 || measuredMs <= 0) return { frames: 0, measuredMs: 0, fps: null, avgMs: null, p95Ms: null, lateShare: null, bothShare: null, verdict: null };
  const costs = list.map((s) => s.cost).sort((a, b) => a - b);
  const n = costs.length;
  const avgMs = costs.reduce((a, b) => a + b, 0) / n;
  const p95Ms = costs[Math.min(n - 1, Math.floor(n * 0.95))];
  const fps = frames / (measuredMs / 1000);
  const lateShare = late / frames;
  // A sample with no `views` (an engine that does not say) is not held against the run.
  const bothShare = list.filter((s) => !Number.isFinite(s.views) || s.views >= BOTH_VIEWS).length / list.length;
  const enough = measuredMs >= RUN_MIN_MS && bothShare >= BOTH_MIN_SHARE;
  return { frames, measuredMs, fps, avgMs, p95Ms, lateShare, bothShare, verdict: enough ? timingVerdict({ fps, p95Ms, lateShare }) : null };
}

/** PH-15's rule over a reading's numbers. */
export function timingVerdict({ fps, p95Ms, lateShare }) {
  if (fps >= LIVE_MIN_FPS && p95Ms <= LIVE_MAX_P95_MS) return TIMING_VERDICTS.LIVE;
  if (fps >= HALF_MIN_FPS && lateShare <= HALF_MAX_LATE_SHARE) return TIMING_VERDICTS.HALF;
  return TIMING_VERDICTS.STILL;
}
