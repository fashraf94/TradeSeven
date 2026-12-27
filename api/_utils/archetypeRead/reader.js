// api/_utils/archetypeRead/reader.js
//
// Beta task 6.5 — THE ONE FILE OF THIS FOLDER THAT TAKES A DATABASE. It gathers what read.js needs and decides nothing:
//   the player's archetype   from their own ranked agent (`agents/{id}.archetype`), read here and never taken from the
//                            caller, so a player gets their own archetype's read only (rule 7)
//   the rows                 for the plan's stock, research's other candidates and the peers, each through the setup
//                            scan's read door (setupScan/reader.js readRow), for the player's own family and no other
//   the join                 the player's other followed plans, read only for a family that takes it; the sector fund of
//                            each is read from the scan's own row of its stock, through the same read door (rule 9)
//
// IT WRITES NOTHING (rule 2): every call on the database here is a read. No model, no search, no vendor call. The read is
// computed when asked, from frozen nightly rows and the player's own plans. Server only: nothing in the app imports this
// folder yet; the task that wires it to the plan's page adds itself to the import guard.
//
// TWO READS ARE MADE HERE AND NOT THROUGH THEIR STORES. The plans' store and the form's store (ideaPlans/store.js
// listPlans, sharedResearch/store.js readRankedAgent) load the form's model turn, and no model call may be reachable from
// this folder (rule 1). So the same two queries are written here, as the plan wakes read plans (planWakes/store.js), and
// reader.test.js holds each to its store's own answer:
//   the ranked agent   of the player's agents, the first that is neither a training nor a casual clone
//   a followed plan    the player's own, of the plan's schema, with the state `following`
//
// THE ARCHETYPE A PLAN WAS FOLLOWED WITH (monitoring in tabs, the server half; the plan thread's ruling 8 of 25 Dec 2026). A plan
// made since then keeps the archetype its research was opened with, stamped by the server from the player's own agent
// (ideaPlans/model.js). `asFollowed` asks for the read by that one; a plan that keeps none is read by today's, as every
// other caller's is. The plan is the stored one, so what decides is still never the caller's to say.
//
// THE ROWS GO WITH THE READ. `doors` holds what the scan's read door answered for each of the plan's stocks, for a caller
// that needs a number the answer does not carry; the player's view of a read (view.js) never sees them.
//
// EACH ANSWER NAMES ITS NIGHT. The door reads the family's latest finished night once for each stock, so if the nightly job
// finishes a night between two of those reads, two stocks of one plan can rest on two nights, each saying which.

import { IDEA_PLANS_COLLECTION, PLAN_SCHEMA_ID } from '../ideaPlans/model.js';
import { readRow } from '../setupScan/reader.js';
import { FAMILIES, familyOfArchetype } from './families.js';
import { coverOf, coverStocksOf, planReadOf, stocksOfPlan } from './read.js';

const AGENTS_COLLECTION = 'agents';
const FOLLOWING = 'following';
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;

/** The archetype on the player's ranked agent, or null when they have no ranked agent or it names none. */
export async function readArchetypeOf(db, uid) {
  const snap = await db.collection(AGENTS_COLLECTION).where('ownerId', '==', uid).get();
  const ranked = snap.docs.map((d) => d.data()).find((a) => a.isTrainingClone !== true && a.isCasualClone !== true);
  return hasText(ranked?.archetype) ? ranked.archetype : null;
}

/** The player's followed plans, each as `{ planId, symbol, status }`. */
export async function readFollowedPlans(db, uid) {
  const snap = await db.collection(IDEA_PLANS_COLLECTION).where('userId', '==', uid).get();
  return snap.docs.map((d) => d.data())
    .filter((p) => p !== null && typeof p === 'object' && p.userId === uid && p.schema === PLAN_SCHEMA_ID && p.status === FOLLOWING)
    .map((p) => ({ planId: p.planId, symbol: p.choice?.symbol ?? null, status: p.status }));
}

/**
 * The archetype's read for one of the player's plans.
 * @param {object} db   the admin database
 * @param {object} a
 * @param {string} a.uid   the signed-in player's id, from the verified token, never from a request body
 * @param {object} a.plan  the stored plan (ideaPlans/{planId}), the player's own
 * @param {boolean} [a.asFollowed]  by the archetype the plan keeps, when it keeps one, and not by today's
 * @returns {Promise<{ ok: true, read: object, doors: Map<string, object> } | { ok: false, code: 'plan_unreadable'|'plan_not_the_players' }>}
 *   `read` is read.js planReadOf's; cut it with view.js playerViewOf before it is sent to a player. `doors`: the scan's read
 *   door's answer for each of the plan's stocks, by symbol; empty for an archetype with no family
 */
export async function readArchetypeRead(db, { uid, plan, asFollowed = false }) {
  if (!hasText(uid)) throw new TypeError('readArchetypeRead needs the signed-in player\'s id');
  const stocks = stocksOfPlan(plan);
  if (!hasText(plan?.planId) || !hasText(plan?.userId) || plan.schema !== PLAN_SCHEMA_ID || stocks === null) return { ok: false, code: 'plan_unreadable' };
  if (plan.userId !== uid) return { ok: false, code: 'plan_not_the_players' };

  const archetype = asFollowed === true && hasText(plan.archetype) ? plan.archetype : await readArchetypeOf(db, uid);
  const family = familyOfArchetype(archetype);
  if (family === null) return { ok: true, read: planReadOf({ archetype, plan }), doors: new Map() };

  const [answers, followed] = await Promise.all([
    Promise.all(stocks.map(({ symbol }) => readRow(db, family, symbol))),
    FAMILIES[family].needsCover ? readFollowedPlans(db, uid) : null,
  ]);
  const doors = new Map(stocks.map(({ symbol }, i) => [symbol, answers[i]]));
  if (followed === null) return { ok: true, read: planReadOf({ archetype, plan, doors }), doors };

  // the join: the row of each other followed plan's stock, for its sector fund; one already read for this plan is not read twice
  const others = coverStocksOf({ plan, plans: followed }).filter((symbol) => !doors.has(symbol));
  const more = await Promise.all(others.map((symbol) => readRow(db, family, symbol)));
  const cover = coverOf({ plan, plans: followed, doors: new Map([...doors, ...others.map((symbol, i) => [symbol, more[i]])]) });
  return { ok: true, read: planReadOf({ archetype, plan, doors, cover }), doors };
}
