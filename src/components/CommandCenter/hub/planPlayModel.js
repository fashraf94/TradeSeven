// src/components/CommandCenter/hub/planPlayModel.js
//
// The plan page, session 1 — "PLAY THE PATTERN" AS A PURE FUNCTION OF ONE MOMENT. Given the picture and a moment, it says how many of the
// picture's days are on the chart, which step is lit and how far the bar is filled; the chart, the steps and the bar all read that one answer.
//   - The steps light in the picture's own order, 1 to `through`, and none before the candle of its own `day` is on the chart. A step with no
//     day, or with a day the chart does not hold, waits for the last candle. A day already passed is not gone back to: the step points at it.
//   - It counts days and milliseconds and nothing else. It never reads a price, and it never says a step holds.
//   - Nothing is eased: a candle is on the chart or it is not.
// Pure: no React, clock, storage or read. The clock is hub/usePlanPlay.js.

/** How long one candle, and one step, has the chart. */
export const CANDLE_MS = 45;
export const STEP_MS = 3000;

/** The whole play, or null when no pattern plays. */
export function playOf(picture) {
  if (!picture?.pattern || !(picture.steps?.length > 0) || !(picture.through > 0)) return null;
  const { steps, through, candles: { days } } = picture;
  let [t, shown] = [0, 0];
  const legs = [];
  const drawTo = (count) => {
    if (count <= shown) return;
    legs.push({ from: shown, to: count, start: t, end: t + (count - shown) * CANDLE_MS });
    t = legs[legs.length - 1].end;
    shown = count;
  };
  const lights = steps.slice(0, through).map((step) => {
    const at = step.day ? days.findIndex((day) => day.date === step.day) : -1;
    drawTo(at < 0 ? days.length : at + 1);
    const start = t;
    t += STEP_MS;
    return { number: step.number, start };
  });
  drawTo(days.length);
  return { days: days.length, count: steps.length, legs, lights, end: t };
}

/** The play at the moment `t`. `lit` is the place in the picture's order of the step that is lit, or -1. */
export function frameAt(play, t) {
  const now = Math.max(0, Math.min(t, play.end));
  let shown = 0;
  for (const leg of play.legs) if (now >= leg.start) shown = Math.min(leg.to, leg.from + Math.floor((now - leg.start) / CANDLE_MS));
  const lit = play.lights.reduce((found, light, at) => (now >= light.start ? at : found), -1);
  // The bar: half a place to the first step, a whole one between two, and on to its end only when every step played.
  const place = (at) => (at < 0 ? 0 : (at + 0.5) / play.count);
  const next = lit + 1 < play.lights.length ? lit + 1 : null;
  const all = play.lights.length === play.count;
  const [start, end] = [lit < 0 ? 0 : play.lights[lit].start, next === null ? play.end : play.lights[next].start];
  const goal = next !== null ? place(next) : all ? 1 : place(lit);
  const fill = place(lit) + (goal - place(lit)) * (end > start ? (now - start) / (end - start) : 1);
  return { shown, lit, fill, ended: now >= play.end };
}

/** The moment the step in place `at` lights. */
export const momentOf = (play, at) => play.lights[at]?.start ?? play.end;
