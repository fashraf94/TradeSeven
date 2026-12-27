// api/_utils/planPicture/answer.js
//
// The plan page, session 2 (the go of 23 Dec 2026, 3.1) — THE PICTURE'S READ, AS THE ROUTE ANSWERS IT:
// `GET /api/forge/shared-research?picture=<id>`. The route hands in the signed-in player's id, the one id asked for, and its
// own two readers of a stored plan and of a stored form; this decides which of the two the id names, asks for its picture and
// says the answer as the screen reads it. It draws nothing and reads no price itself.
//
//   { picture, code }   a picture and no code, or no picture and why (model.js REFUSALS). Both are a 200: a refusal is an answer
//
// OFF FIRST. While the picture is off, or for a caller the Plans tab is off for, the answer is `off` and nothing is read: not
// the plan, not the form, not the id's own shape. The screen keeps that answer until it is loaded again.
//
// THE PLAN BEFORE THE FORM. A plan carries the id of the form it was made from (ideaPlans/store.js), so one id may name both.
// The plan is looked for first, and a form a plan was made from is asked about as the plan, an ended one too.
//
// NOT YOURS IS NOT THERE. A missing id, another player's plan and another player's form are answered alike. Only that is
// turned into an answer: a reader's own refusal of any other kind, and a database failure, are thrown on for the route to say.
//
// THE PATTERN'S REPLAY (monitoring in tabs, the server half, Part E): `&replay=1` asks the same read for a followed plan's replay in
// place of its picture, on the same terms. The answer is then `{ patternReplay, code }` and names no picture. It is of a plan
// alone: no form is looked for. The night the plan came in is the price line's first day, whose rule is the update panel's
// (planUpdates/since.js startDayOf), so the route hands that function in with the day it is.

import { planPictureIsOn } from './mode.js';
import { REFUSALS } from './model.js';
import { readPatternReplay, readPlanPicture } from './reader.js';

/** What a reader answers, or null when it says the document is not there for this player: the route's 404, and no other refusal. */
async function heldOrNull(read, id) {
  try {
    return await read(id);
  } catch (err) {
    if (err?.sharedResearch === true && err.status === 404) return null;
    throw err;
  }
}

/** The reader's own two names for another player's document, said as the route says a missing one. */
const NOT_THEIRS = Object.freeze([REFUSALS.planNotThePlayers, REFUSALS.formNotThePlayers]);

/**
 * @param {() => object} getDb   hands over the admin database: passed on, and called by the reader alone
 * @param {object} a
 * @param {string} a.uid         the signed-in player's id, from the verified token
 * @param {string} a.id          the one id asked for: a plan's, or a form session's
 * @param {boolean} a.admitted   is the Plans tab on for this caller? False is answered as off
 * @param {(id: string) => Promise<object>} a.readPlan  the caller's own stored plan; throws a 404 when it is not theirs or not there
 * @param {(id: string) => Promise<object>} a.readForm  the caller's own stored form session, the same way
 * @param {{ startDayOf: (plan: object) => string|null, todayEt: string }|null} [a.replay]  ask for the replay of the plan's pattern: the
 *   night a plan came in, by the price line's rule, and the Eastern day of the read
 * @returns {Promise<{ picture: object|null, code: string|null } | { patternReplay: object|null, code: string|null }>}
 */
export async function pictureAnswerOf(getDb, { uid, id, admitted, readPlan, readForm, replay = null }) {
  const said = (value, code) => (replay === null ? { picture: value, code } : { patternReplay: value, code });
  if (admitted !== true || !planPictureIsOn()) return said(null, REFUSALS.off);
  const plan = await heldOrNull(readPlan, id);
  const session = plan === null && replay === null ? await heldOrNull(readForm, id) : null;
  if (plan === null && session === null) return said(null, REFUSALS.notFound);
  const answer = replay === null
    ? await readPlanPicture(getDb, { uid, plan, session })
    : await readPatternReplay(getDb, { uid, plan, startDay: replay.startDayOf(plan), todayEt: replay.todayEt });
  if (answer.ok) return said(replay === null ? answer.picture : answer.patternReplay, null);
  return said(null, NOT_THEIRS.includes(answer.code) ? REFUSALS.notFound : answer.code);
}
