// api/_utils/planPicture/held.js
//
// Monitoring in tabs, the server half, Part E — HOW FAR THE PATTERN HOLDS TONIGHT, from the stored row alone, and WHETHER
// THE REPLAY HAS AN ANSWER. Pure, and no price is read: the update panel takes both each time it is opened.
//
// THE STEPS ARE THE PICTURE'S OWN (steps.js): its rules, its order and its approved lines. Two things the picture counts
// from the bars are not at hand here, and neither can reach what is sent (held.test.js holds the two alike over every
// stored world):
//   the day of the lowest of the last three lows   its step names it only when it holds, and the line of a step that
//                                                  holds is never sent. The night stands in for it
//   a split across those lows, or across the       the scan judges no row with a split in its window, so a read that
//   20 sessions both moves are counted over        plays steps has none
//
// ONE RULE FOR THE REPLAY, ASKED TWICE: the panel asks it before it offers the way in, the replay (replay.js) before it
// reads anything more. So the way in is there exactly when there is an answer.

import { REFUSALS } from './model.js';
import { ANSWERS, DV1_FAMILY, ROW_NOT_UNDERSTOOD, STATES, TF1_FAMILY, sessionsBack } from './source.js';
import { playsOf, stepsOf, titleOf } from './steps.js';

/**
 * The families a replay is built for. The Contrarian's is left out (the plan thread's ruling 1 of 27 Dec 2026): its setup is
 * one session's, and what its replay would show then and now has no approved words.
 */
const REPLAYED = Object.freeze([TF1_FAMILY, DV1_FAMILY]);

/**
 * Why the replay has no answer for a read of the plan's stock, or null when it has one: no pattern for the archetype, no
 * replay for its family (whatever the night says), no row this build can use for the night, or a row it does not understand.
 * A read that plays no steps tonight has one: the night the plan came in and tonight's numbers are there all the same.
 * @param {object} read  the archetype's read of the plan's own stock
 */
export function replayCodeOf(read) {
  if (read.state !== STATES.read) return read.why;
  if (!REPLAYED.includes(read.family)) return REFUSALS.noReplay;
  const [said] = read.stocks;
  if (said.answer === ANSWERS.notComputedYet) return said.answer;
  return said.reason === ROW_NOT_UNDERSTOOD ? said.reason : null;
}

/** The pattern that plays tonight: its title, how many of its steps hold, and the first that does not. Null when none plays. */
function nowOf({ read, doors }) {
  const said = read.state === STATES.read ? read.stocks[0] : null;
  const pattern = said === null ? null : playsOf(said).pattern;
  if (pattern === null) return null;
  const { night } = said;
  const { ok, steps } = stepsOf({
    pattern, said, row: doors.get(said.symbol).row, family: read.family, cover: read.cover,
    low3: { day: night, why: null }, moves: { why: null }, days: { tonight: night, yesterday: sessionsBack(night, 2)[1] },
  });
  if (!ok) return null;
  const next = steps.find((s) => s.holds !== true) ?? null;
  return {
    night, title: titleOf(pattern), held: steps.filter((s) => s.holds === true).length, of: steps.length,
    // `why`: the step's own, as the picture has it. Null for one that does not hold, except a last step whose numbers give no
    // stop and target (`no_levels`); any other says why the step is not judged (a breakout's last step sets none)
    step: next === null ? null : { number: next.number, heading: next.heading, why: next.why, line: next.line },
  };
}

/**
 * @param {{ read: object, doors: Map<string, object> }} a  the archetype's read of the plan's own stock and the rows it rests on, as its reader answers them
 * @returns {{ now: { night: string, title: string, held: number, of: number, step: object|null }|null, replay: boolean }}
 */
export const stepsHeldOf = ({ read, doors }) => ({ now: nowOf({ read, doors }), replay: replayCodeOf(read) === null });
