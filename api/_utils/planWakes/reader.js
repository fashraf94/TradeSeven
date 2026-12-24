// api/_utils/planWakes/reader.js
//
// WHAT TASK 3.2 READS (beta task 3.1, session 2; Phase 0 Q10): tonight's woken plans, each with its open wakes' ids and the
// night's close; one player's; one wake by its id. Read only, server only: no player-facing route may load this file
// (planWakes.census.test.js), and a wake holds no line a player reads.
//
// A plan's wake on a night is all its open documents together: ONE check answers them all, and closes them together
// (store.js closeWakesIn). A wake can have been open since an earlier night (a check that was refused or never ran), so
// these read the state, not the night it opened.

import { IDEA_WAKES_COLLECTION, nightCloseIsoOf, nightRefusalOf } from './model.js';
import { wakeProblemOf, wakeNightRefOf, wakeRefOf } from './store.js';

/** What a woken plan's row is read from. */
const FIELDS = ['wakeId', 'planId', 'userId', 'reason', 'key', 'state', 'opened.night', 'opened.late', 'opened.nightCloseIso'];

const openWakes = (db) => db.collection(IDEA_WAKES_COLLECTION).where('state', '==', 'open');

async function answerOf(db, night, query) {
  const code = nightRefusalOf(night);
  if (code !== null) return { ok: false, code };
  const [own, snap] = await Promise.all([wakeNightRefOf(db, night).get(), query.select(...FIELDS).get()]);
  const byPlan = new Map();
  const unreadable = [];
  for (const d of snap.docs) {
    const w = d.data();
    const why = wakeProblemOf(w, d.id) ?? (typeof w.userId === 'string' && w.userId ? null : 'owner_missing');
    if (why !== null) { unreadable.push({ wakeId: d.id, why }); continue; }
    if (w.opened.night > night) continue; // a later night's
    (byPlan.get(w.planId) ?? byPlan.set(w.planId, []).get(w.planId)).push(w);
  }
  const plans = [...byPlan.keys()].sort().map((planId) => {
    const wakes = byPlan.get(planId).sort((a, b) => (a.wakeId < b.wakeId ? -1 : 1));
    return {
      planId,
      userId: wakes[0].userId,
      wakeIds: wakes.map((w) => w.wakeId),
      reasons: [...new Set(wakes.map((w) => w.reason))].sort(),
      since: wakes.map((w) => w.opened.night).sort()[0],
      late: wakes.some((w) => w.opened.late === true),
    };
  });
  return { ok: true, night, nightCloseIso: nightCloseIsoOf(night), nightState: own.exists ? own.data().state : null, plans, unreadable };
}

/**
 * Tonight's woken plans, every player's: `{ ok: true, night, nightCloseIso, nightState, plans, unreadable }`, or
 * `{ ok: false, code }` for a night that is not a session the calendar holds.
 *   nightCloseIso  this night's close: the time of the check that answers the wakes, whenever each of them opened (R-14)
 *   nightState     'complete'; 'partial' (a symbol was not read, or a plan's writes were not applied: the night's next run
 *                  may wake more plans, or the same plan again for a reason not read before: an hour later, or the next
 *                  morning before a holiday; see ONE CHECK A NIGHT below). null when no run of this night has
 *                  finished, though one cut off may have opened wakes
 *   plans          { planId, userId, wakeIds, reasons, since, late }, in planId order. A wake stays open until a check
 *                  closes it, so a plan can be here for an earlier night's reason. The caller reads the plan itself and
 *                  checks again, before it pays, that the owner is still admitted, and the plan still followed and still
 *                  one that can be judged; and it makes its own earnings read: a wake's facts are what was read on the
 *                  run that made it, a failed read included
 *   unreadable     open wakes that cannot be used, by id and why: said, never skipped
 *
 * ONE CHECK A NIGHT (R-10) is the caller's to keep; the rules do not see to it. A wake opened on a night whose check the
 * caller's own record already holds came after that check. The caller goes wake by wake (readWake, `opened.night`; a
 * plan's `since` is only its earliest): it closes those wakes, and only those, under THAT check's id and THAT night
 * (store.js closeWakesIn), and pays for nothing. Any wake left over gets tonight's one check. A wake that is only passed
 * over is listed again every night.
 *
 * WHAT ELSE A WAKE TELLS THE CHECK (readWake, the whole document; the founder's answers of 22 Dec 2026):
 *   rewakeOf, rewakeOfNight  this is the second check of a report whose date moved: the first wake's id, and the night that
 *                  wake's check ran (so "what changed since" starts there). Both null for a first check. `rewakeOfNight`
 *                  null beside a `rewakeOf`: another check answered the first wake and its night was not known; the first
 *                  wake's `withdrawn.checkedBy.wakeId` names that check's own wake
 *   datesRead      [{ night, dates }]: what the earnings schedule said, night by night, up to the wake's check: "on night N
 *                  the schedule said date D". [] on a night it listed no date from five sessions back to fifteen ahead. A
 *                  night with no entry was not read for this plan (the read failed, its player was not admitted that night, or
 *                  its peers could not be read): never "no report". Null on a wake that reads no schedule (a check
 *                  date, a request). closeWakesIn leaves it as it is
 *   facts.move     on a wake whose reason is `unusual_move` (rule version plan-wake/2) and on no other: the move of record,
 *                  from the nightly prices' stored fact (moves.js). `night` (the session of the move); `stock`, `sectorFund`
 *                  and `market`, each `{ symbol, move, close, priorClose }` over the same two closes (`closes`), the fund's
 *                  and the market's `known: false` with a `reason` and `move: null` when not stored; and `measure`, the
 *                  stored fact's own numbers. Numbers only: it says that the stock moved, never why. The check a move woke
 *                  must be able to answer "no public cause found". Such a wake first made by the night's last run, after
 *                  the night's check, is closed under that check like any other (ONE CHECK A NIGHT above)
 */
export const readWokenPlans = (db, { night }) => answerOf(db, night, openWakes(db));

/** The same, for one player. Two equalities: answered from the single-field indexes. */
export const readWokenPlansOf = (db, { uid, night }) => {
  if (typeof uid !== 'string' || !uid) throw new TypeError('readWokenPlansOf needs a player\'s id');
  return answerOf(db, night, openWakes(db).where('userId', '==', uid));
};

/**
 * ONE PLAN'S OPEN WAKES, WHOLE, IN ONE QUERY (beta task 3.2's job session; the fact sheet's ruling 6 of 22 Dec 2026): two
 * equalities, answered from the single-field indexes, never a read of every wake. The check goes wake by wake (ONE CHECK
 * A NIGHT, above), so it reads each wake's `opened.night` and, on a move wake, its `facts.move`.
 * `{ wakes, unreadable }`: the documents in id order; and the open wakes that cannot be used, by id and why, said and
 * never skipped.
 */
export async function readOpenWakesOfPlan(db, { planId }) {
  if (typeof planId !== 'string' || !planId) throw new TypeError('readOpenWakesOfPlan needs a plan\'s id');
  const snap = await openWakes(db).where('planId', '==', planId).get();
  const wakes = [];
  const unreadable = [];
  for (const d of snap.docs) {
    const w = d.data();
    const why = wakeProblemOf(w, d.id) ?? (typeof w.userId === 'string' && w.userId ? null : 'owner_missing');
    if (why === null) wakes.push(w);
    else unreadable.push({ wakeId: d.id, why });
  }
  wakes.sort((a, b) => (a.wakeId < b.wakeId ? -1 : 1));
  return { wakes, unreadable };
}

/** One wake, whole, by its id: `{ wake, problem }` (`problem`: a WAKE_PROBLEM_CODES code, or null), or null when there is none. */
export async function readWake(db, wakeId) {
  if (typeof wakeId !== 'string' || !/^[0-9a-f]{64}$/.test(wakeId)) return null;
  const snap = await wakeRefOf(db, wakeId).get();
  return snap.exists ? { wake: snap.data(), problem: wakeProblemOf(snap.data(), wakeId) } : null;
}
