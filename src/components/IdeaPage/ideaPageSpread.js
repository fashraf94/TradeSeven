// src/components/IdeaPage/ideaPageSpread.js
//
// THE IDEA'S PAGE — the pins, spread along the idea's line (spec V1.1, Amendment C, ID-4; the design's r9Spread, beside
// R9Chart in docs/design/20261202_FILM_ROOM_SECTION_MOCKUP.html). Pure and Node-clean, as the model is: no React, no
// browser API, and one import, the model.
//
// WHY. The model puts each pin at the middle of its two sessions (pinGeometry), so pins on neighbouring sessions overlap.
// The design spreads them: from the latest pin back, each earlier pin slides back along the idea's line, a quarter of a
// session at a time, until it stands a set distance from the pins after it.
//
// HOW, in the model's units (the chart's box, CHART_BOX), with a distance of 30 units (Amendment C, ID-4):
//   - the latest pin stays where the model puts it, and so does a pin already clear of every pin after it;
//   - any other pin slides back a quarter of a session at a time until it stands 30 units, measured straight across the
//     box, from every later pin;
//   - it slides along one path that has a place at every session (Amendment D, IE-7; ID-34): the idea's drawn line, and,
//     through each run of closes that are not final, a level at the last final close's height. That level is where the
//     model puts a pin whose session is not final, so each step's place is the model's own place for a pin on that one
//     session (pinGeometry). Before the first final close the path is the zero level, as the model's is. So a pin the
//     model sets on a close that is not final slides back along the level, and onto the line before the gap if it must;
//     a gap no longer spends steps that place nothing (AD-1, which this replaces). Where the line resumes after a gap,
//     the path steps from the level to the line's first close there: a pin sliding back past that close drops onto the
//     level at once;
//   - a pin never goes before the entry's close, and it takes at most 80 steps, as the design's does. Where none of them
//     leaves it clear, it stays at the last place the path gave it.
// A pin starts where the model puts it. That is on the path, except where the middle of a pin's two sessions falls in a
// gap and a close after the middle, by its second session, is final: the model then sets it at that close's height,
// where the path's level is the height of the close before the gap. Shakes span two final closes, so only a planted
// view does this. Once a pin moves, it stands on the path.
// The design measures a pin against the next pin alone. This file measures it against every later pin, because the
// line can turn back: in sample 10, measured against the next alone, the first and third pins stand 24 units apart,
// and their marks meet at 320 px (the build report, "After Amendment C").
// So every pin keeps its place in the list and its kind; only where it is drawn moves. The page's buttons, their marks
// and the chosen pin's guide take these places. Which pin is chosen, and the keyboard's order, do not change.
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import { chartGeometry, pinGeometry } from './ideaPageModel.js';

/** How far apart two pins stand, at the least, in the box's units (Amendment C, ID-4). */
export const PIN_SPACE = 30;
/** How far a pin slides back in one step: a quarter of a session (the design's). */
export const PIN_STEP = 0.25;
/** The most steps one pin takes (the design's). */
export const PIN_STEPS = 80;

/**
 * EACH PIN'S PLACE ON THE CHART, spread: [{ x, y }] in the box's units, in the pins' order. Pass the reader's page.pins
 * and page.chart, as for pinGeometry. Where there are fewer than two pins, these are the model's own places.
 */
export function spreadPins(pins, chart) {
  const places = pinGeometry(pins, chart).map((p) => ({ x: p.x, y: p.y }));
  const g = chartGeometry(chart);
  if (places.length < 2 || g === null) return places;
  // The path's place at session `s`: the model's place for a pin whose two sessions are both `s` (Amendment D, IE-7).
  const pathAt = (s) => {
    const [place] = pinGeometry([{ from: s, to: s }], chart);
    return { x: place.x, y: place.y };
  };
  const at = pins.map((p) => p.from / 2 + p.to / 2);
  const clear = (k) => {
    for (let j = k + 1; j < places.length; j += 1) {
      if (Math.hypot(places[j].x - places[k].x, places[j].y - places[k].y) < PIN_SPACE) return false;
    }
    return true;
  };
  for (let k = places.length - 2; k >= 0; k -= 1) {
    let back = at[k];
    for (let step = 0; step < PIN_STEPS && back > 0 && !clear(k); step += 1) {
      back -= PIN_STEP;
      places[k] = pathAt(back);
    }
  }
  return places;
}
