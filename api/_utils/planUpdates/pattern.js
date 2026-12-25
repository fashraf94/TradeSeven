// api/_utils/planUpdates/pattern.js
//
// Monitoring in tabs, the server half, Part E — THE PATTERN'S PART OF THE PANEL, pure: how many of its steps hold tonight and
// the first that does not, in the plan page's own approved line, and whether the replay behind it has an answer.
//
// `now` IS BY TODAY'S ARCHETYPE, as the panel's third answer beside it is. THE REPLAY IS BY THE ONE THE PLAN WAS FOLLOWED WITH,
// where the plan keeps it (the plan thread's ruling 8 of 25 Dec 2026): a player who has changed theirs since is offered the
// replay of the pattern they followed by. reader.js hands in both reads, one and the same when nothing changed.
//
// An ended plan has neither. The panel makes no picture: this is counted from the row its read already rests on.

import { stepsHeldOf } from './source.js';

/**
 * @param {object} a
 * @param {{ read: object, doors: Map }|null} a.scan   the read by today's archetype; null for a plan that has ended
 * @param {{ read: object, doors: Map }|null} a.asFollowed  the read by the plan's own
 * @param {boolean} a.pictureOn  whether the plan page's picture is on: while it is off there is no replay
 * @returns {{ now: { night: string, title: string, held: number, of: number, step: { number: number, heading: string, why: string|null, line: string }|null }|null, replay: boolean }}
 */
export function patternOf({ scan, asFollowed, pictureOn }) {
  if (scan === null) return { now: null, replay: false };
  return { now: stepsHeldOf(scan).now, replay: pictureOn === true && stepsHeldOf(asFollowed).replay };
}
