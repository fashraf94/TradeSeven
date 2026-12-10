// scripts/experiments/agent-evals/e2-research-exam/script.mjs
//
// E2 — THE SCRIPTED PLAYER, the same for every case (prompt §3). Pure.
//
//   The sentence is the player's own words (an own-words `open`, as the live client sends them with the builder on); the
//   partner's one proposed question is accepted unchanged (the client's `question` propose, then no edit); then up to
//   three steps:
//     step 1  the first goal the card offers;
//     step 2  `find_names` if offered and not yet taken, else the first offered goal not yet taken;
//     step 3  the first offered goal not yet taken.
//   No direction text is typed, so `direction` (which needs typed text) is never taken. A goal is "taken" once its step
//   was sent, whatever its outcome; a goal is keyed with its part (`pick:segment` and `pick:names` are two goals).
//
//   Mode `follow` adds, after each step, the partner's own picks confirmed as the card offers them: the segment pick, then
//   the names pick (FOLLOW_CONFIRM_PARTS). Free taps: no model call, no search; the value sent is the card's own.

import { FOLLOW_CONFIRM_PARTS, STEPS_MAX } from './definitions.mjs';

export const goalKeyOf = (g) => `${g.goal}${g.part ? `:${g.part}` : ''}`;

/** The research choices the scripted player can take: every offered goal but `direction` (it needs typed text). */
export const takeableOf = (offered) => (Array.isArray(offered) ? offered : []).filter((g) => g && typeof g.goal === 'string' && g.goal !== 'direction');

/**
 * The goal the player takes at step `stepNumber` (1-based) from the card's offer, or null when nothing it may take is
 * offered (the investigation then stops early: 'no_goal_offered').
 */
export function chooseGoal({ offered, taken, stepNumber }) {
  if (!Number.isInteger(stepNumber) || stepNumber < 1 || stepNumber > STEPS_MAX) return null;
  const takeable = takeableOf(offered);
  if (stepNumber === 1) return takeable[0] ? { goal: takeable[0].goal, part: takeable[0].part ?? null } : null;
  const fresh = takeable.filter((g) => !taken.has(goalKeyOf(g)));
  if (stepNumber === 2) {
    const names = fresh.find((g) => g.goal === 'find_names');
    if (names) return { goal: names.goal, part: null };
  }
  return fresh[0] ? { goal: fresh[0].goal, part: fresh[0].part ?? null } : null;
}

/**
 * Mode `follow`: the confirm the card offers now for the first of FOLLOW_CONFIRM_PARTS that has one, or null. Called again
 * after each tap with the card that tap answered, so a segment confirm is followed by a names confirm when one is offered.
 */
export function nextFollowTap(thesis, done = new Set()) {
  const free = Array.isArray(thesis?.choices?.free) ? thesis.choices.free : [];
  for (const part of FOLLOW_CONFIRM_PARTS) {
    if (done.has(part)) continue;
    const c = free.find((x) => x?.op === 'confirm' && x.part === part);
    if (c) return { op: 'confirm', part, ...(c.value !== undefined ? { value: c.value } : {}) };
  }
  return null;
}
