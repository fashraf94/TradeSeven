// api/_utils/directionPlans/startedFrom.js
//
// WHERE A DIRECTION STARTED (the groundwork of the onboarding guide, 24 Dec 2026): the place a player's thought came from,
// and the thought in their own words. A run's start may send it beside the direction, and the plan's page then says
// "Started from X: ..." (its words are the screen's, hub/hubCopy.js). Pure: no clock, no store, no network.
//
//   { place, thought }   `place`: one of STARTED_FROM_PLACES. `thought`: the player's words, cleaned like every typed word
//                        (session.js cleanPlayerText) and cut at STARTED_FROM_MAX characters
//
// WHAT IS NOT VALID IS DROPPED, AND THE RUN STILL STARTS. No start is ever refused, or fails, because of this field.
//
// WHERE IT IS KEPT. At the top of the run's first session, beside `run` and never inside it: opening the forms copies
// every top-level field to a direction's other forms and gives each a `run` block of its own (fanOut.js), so every plan
// of the run has it. When a form finishes it goes onto the plan's stored row (row.js planRowOf), which a followed plan
// reads too. Every read of it goes through this function once more, so nothing else that is stored is ever sent.
//
// WHAT NEVER SEES IT: a prompt, a search, a log line and the event record. Each of those is built by name from other
// fields (the direction is `entry.observation`). The direction is never handed on as the thought, nor the thought as the
// direction; a run that was started without one has none, and no line says anything in its place.

import { cleanPlayerText } from '../sharedResearch/session.js';

/** Where a thought can come from: X, the news, YouTube, Reddit, TikTok, or the player's own words. */
export const STARTED_FROM_PLACES = Object.freeze(['x', 'news', 'youtube', 'reddit', 'tiktok', 'own_words']);
/** The most characters of the thought that are kept. */
export const STARTED_FROM_MAX = 160;

/** Half of a two-part character (an emoji cut in two): no text of its own, and the store refuses a string that holds one. */
const isHalf = (c) => c.length === 1 && c.charCodeAt(0) >= 0xd800 && c.charCodeAt(0) <= 0xdfff;

/** What was sent, or stored, as it is kept: `{ place, thought }`, or null for anything that is not one. It never throws. */
export function startedFromOf(sent) {
  if (sent === null || typeof sent !== 'object' || Array.isArray(sent) || !STARTED_FROM_PLACES.includes(sent.place)) return null;
  // cleaned with no limit first: the cleaner refuses words that are too long, and these are cut instead, by whole
  // characters (each is at most two units of the string)
  const words = cleanPlayerText(sent.thought, Infinity) ?? '';
  const thought = Array.from(words.slice(0, 2 * STARTED_FROM_MAX)).filter((c) => !isHalf(c)).slice(0, STARTED_FROM_MAX).join('').trim();
  return thought === '' ? null : { place: sent.place, thought };
}
