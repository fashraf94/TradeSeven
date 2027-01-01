// api/_utils/stockNotebook/__fixtures__/deereRecords.js
//
// TEST SUPPORT for the notebook's reader: one made-up player's records on Deere, as the app keeps them. Never imported by a production path.
// Nothing here is written by hand where the app has a function that writes it: the plans are the plan model's own (ideaPlans), the nightly check is the
// real job on its in-memory store, with made-up news and a made-up model (planChecks/__fixtures__/checkNight.js), and the player's answer is the event
// record's own entry, as a player may read it.
//
//   Dec 11  a first plan is followed, at 3 PM in New York: the last close it had seen is the one of Dec 10
//   Dec 18  the nightly check finds a story that may relate to its reason
//   Dec 19  the player keeps it
//   Dec 23  and stops it, at 11:30 AM: the last close they had seen is the one of Dec 22
//   Jan 20  a second plan is followed, from the player's own words. Its research found the first one's story again
//   Jan 27  today. The last close is yesterday's

import { playerViewOf, updateAnsweredEventOf } from '../../ideaEvents/model.js';
import { planOf, stoppedPlanOf } from '../../ideaPlans/model.js';
import { formDocs, sessionIdOf } from '../../ideaPlans/__fixtures__/planForms.js';
import { PRICE_WRONG_IF, UID, checkDbOf, headlineOf, modelOf, planOfNight, runAt, seedOf, vendorOf } from '../../planChecks/__fixtures__/checkNight.js';

export { UID };
export const TODAY = '2027-01-27';
export const WORDS_OF_THE_PLAYER = 'Farm equipment orders look like they are turning up again.';
/** What the made-up model said of the story, and the words of the story it rests on. */
export const FOUND = Object.freeze({ line: 'Deere said orders for large farm equipment rose again.', quote: 'orders for large farm equipment rose again this quarter' });

/** Deere's closes through a night: made up, and the same ones the check's own night is stored with (checkNight.js). */
export function pricesThrough(night) {
  const bars = Object.values(seedOf({ through: night })).filter((doc) => doc.symbol === 'DE' && doc.bars).sort((a, b) => a.year - b.year).flatMap((doc) => Object.entries(doc.bars));
  return { dates: bars.map(([day]) => day), closes: bars.map(([, bar]) => bar.close) };
}
const CLOSES = pricesThrough('2027-01-26');

/**
 * Stand-ins for the app's own rules for a plan's days and prices (planUpdates/since.js and panel.js): that folder's guard lets no other test load it.
 * On every day and price in these records they say what the real ones say. They know no half day. The step that reads real records hands in the real ones.
 */
export const RULES = Object.freeze({
  startDayOf: ({ createdAt }) => CLOSES.dates.findLast((day) => `${day}T21:00:00.000Z` <= createdAt) ?? null,
  endedDayOf: ({ status, ended }) => (status === 'following' ? null : ended?.day ?? ended?.at?.slice(0, 10) ?? null),
  tenthsOf: (from, to) => Math.round(1000 * (to / from - 1)),
});

const storedIn = (db, collection) => Object.entries(db.everything()).filter(([path]) => path.startsWith(`${collection}/`)).map(([, doc]) => doc);

/** One followed plan after the nightly job ran on it: the plan and its update, as the job stored them. */
async function checkedNight({ plan = planOfNight(), headlines = [], answers = {} } = {}) {
  const db = checkDbOf(seedOf({ plan }));
  await runAt(db, { vendor: vendorOf({ headlines }), model: modelOf(answers) });
  return { plan: storedIn(db, 'ideaPlans')[0], updates: storedIn(db, 'ideaUpdates') };
}

/** The second plan, from the player's own words. The form is the app's own; its words are put in. */
function secondPlan(nowIso) {
  const docs = formDocs({ sessionId: sessionIdOf(2), userId: UID });
  const session = docs[`sharedResearchSessions/${sessionIdOf(2)}`];
  session.form = { ...session.form, input: { text: WORDS_OF_THE_PLAYER, read: 'sentence', symbol: null }, updatedAt: nowIso };
  return planOf({ session, record: docs[`researchWork/sr_${sessionIdOf(2)}`], userId: UID, nowIso }).plan;
}

/** Everything the reader is handed for that player on that stock. `over` is laid on top. */
export async function deereRecords(over = {}) {
  const { plan, updates } = await checkedNight({ headlines: [headlineOf()], answers: { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, ...FOUND } } });
  const kept = updateAnsweredEventOf({ userId: UID, plan, at: '2026-12-19T18:00:00.000Z', update: updates[0], answer: 'keep', summary: 'You chose to keep following.' });
  return {
    userId: UID, symbol: 'DE', name: 'Deere & Company', today: TODAY, agents: { research: 'Shadow', archetype: 'Trend Follower' },
    prices: structuredClone(CLOSES),
    plans: [stoppedPlanOf(plan, { nowIso: '2026-12-23T16:30:00.000Z' }), secondPlan('2027-01-20T15:00:00.000Z')],
    updates, events: [playerViewOf(kept)], rules: RULES, ...over,
  };
}

/** The same player's first plan where a close crossed its price: the nightly job ended it. */
export async function endedByItsPrice(over = {}) {
  const { plan, updates } = await checkedNight({ plan: planOfNight({ wrongIf: PRICE_WRONG_IF }) });
  return deereRecords({ plans: [plan], updates, events: [], ...over });
}
