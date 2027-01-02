// api/_utils/planTracking/defaults.js
//
// "Feel alive", part B, page 1 — THE FOUR DEFAULTS, each in one named place, so a later ruling changes one constant or one
// small function and nothing else (the plan thread's page of 1 Jan 2027, section 5; Astra's follow-up of that day). Each
// has its own rows in defaults.test.js. Pure: no database, no clock, no rounding.
//
//   1  COSTS          every line is before costs: nothing is charged, and nothing is counted across plans
//   2  STRAINED       while a plan is strained no new addition starts. One already held keeps its stop and its ten
//                     sessions, the starter stays, and nothing is sold because of strained alone. The health that counts
//                     is the one recorded before the entry; a plan never checked may add; a missed pattern is never
//                     caught up on later
//   3  NO "FOLLOW UNTIL" DAY   three calendar months from the New York day the plan was followed, that last day included
//   4  NO FACTS KEPT AT THE FOLLOW   the plan is not tracked. Nothing is filled in from today's facts, and the rule rests
//                     on the missing facts, never on a date

import { SPAN_MEDIUM_MONTHS, monthsAfter } from './source.js';

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);

// ── 1. costs ─────────────────────────────────────────────────────────────────

/** How the three lines stand to costs, as an id, sent with every result. */
export const COSTS = 'before_costs';

/** What one buy or one sale costs, in the pretend amount's own units. Every trade of model.js asks it. */
export const costOf = () => 0;

// ── 2. strained ──────────────────────────────────────────────────────────────

/** The one health that stops a new addition (the plan's own id for it). */
export const STRAINED = 'strained';

/** The plan's health records in the order they were recorded, the unreadable ones left out. */
const inOrder = (health) => (Array.isArray(health) ? health : [])
  .map((h) => ({ at: h?.at, ms: Date.parse(h?.at), state: h?.state }))
  .filter((h) => Number.isFinite(h.ms))
  .sort((a, b) => a.ms - b.ms);

/**
 * May a new addition start at this entry? The health recorded strictly before the entry's open decides, and only
 * `strained` stops it. No record before it: the plan was never checked, and it may add.
 * @param {{ health: { at: string, state: string }[], entryOpenMs: number }} a  `health`: the plan's health by night
 */
export function mayAddAt({ health, entryOpenMs }) {
  const before = inOrder(health).filter((h) => h.ms < entryOpenMs);
  return before.length === 0 || before[before.length - 1].state !== STRAINED;
}

/**
 * Since when the plan has been strained, as of a moment: the time of the first record of the strained run that still
 * stands then, or null when the latest record by then is not `strained` (or there is none).
 */
export function strainedSince({ health, asOfMs }) {
  const by = inOrder(health).filter((h) => h.ms <= asOfMs);
  if (by.length === 0 || by[by.length - 1].state !== STRAINED) return null;
  let i = by.length - 1;
  while (i > 0 && by[i - 1].state === STRAINED) i -= 1;
  return by[i].at;
}

// ── 3. no "Follow until" day ─────────────────────────────────────────────────

/** Where a "Follow until" day comes from when the plan kept none. */
export const FOLLOW_UNTIL_DEFAULT = 'three_months_from_follow';

/**
 * The plan's "Follow until" day, that day included: the one kept at the follow, or three calendar months from the New York
 * day it was followed.
 * @param {{ atFollow: object, followDay: string }} a  `followDay`: the New York day of the follow
 * @returns {{ day: string, from: string }}
 */
export function followUntilOf({ atFollow, followDay }) {
  const kept = atFollow?.until;
  if (isDay(kept?.day) && hasText(kept?.from)) return { day: kept.day, from: kept.from };
  return { day: monthsAfter(followDay, SPAN_MEDIUM_MONTHS), from: FOLLOW_UNTIL_DEFAULT };
}

// ── 4. no facts kept at the follow ───────────────────────────────────────────

/** Does the plan keep its facts from the follow? A plan followed before they were kept has none, and is not tracked. */
export const isTracked = (plan) => isObject(plan?.atFollow);
