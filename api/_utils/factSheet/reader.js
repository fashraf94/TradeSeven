// api/_utils/factSheet/reader.js
//
// THE FACT SHEET, READ (beta task 5.3). The only file of this folder that takes a database. It gathers the stored
// documents for a stock and a night through the readers tasks 5.1 and 3.1 already have, and hands them to build.js. It
// writes nothing (rule 5), makes no vendor call, and reads one player's data only: the plan handed in, that player's open
// wakes, and that plan's own wakes and check requests by their ids.
//
//   readNightShared(db, night)                       what every sheet of a night shares: the nights' split answers, SPY's and the
//                                                    sector funds' prices. Read it once and pass it to each readFactSheet
//   readFactSheet(db, { symbol, night, plan, shared })   one sheet. Without `shared` it reads that first
//
// SERVER ONLY. It loads the wakes' reader, which no player-facing route may load (planWakes.census.test.js).

import { readFacts } from '../dailyBars/factsReader.js';
import { readHistories, readNightAnswers } from '../dailyBars/factsRun.js';
import { readWokenPlansOf } from '../planWakes/reader.js';
import { checkRequestRefOf, readNight, readWakesByIds } from '../planWakes/store.js';
import { SECTOR_FUNDS, sessionsBack } from './source.js';
import { MARKET_FUND, askRefusalOf, buildSheet, nightIsComplete, planGoneOn, requestsAreCut, sectorFundOn, wakeIdsOf } from './build.js';

/**
 * @returns {Promise<{ ok: true, night: string, sessions: string[], nights: Map, funds: Map } | { ok: false, code: string }>}
 */
export async function readNightShared(db, night) {
  const code = askRefusalOf({ symbol: MARKET_FUND, night });
  if (code !== null) return { ok: false, code };
  const sessions = sessionsBack(night, Infinity);
  const nights = await readNightAnswers(db, sessions);
  if (!nightIsComplete(nights, night)) return { ok: false, code: 'night_not_complete' };
  const funds = await readHistories(db, [MARKET_FUND, ...SECTOR_FUNDS], sessions);
  return { ok: true, night, sessions, nights, funds };
}

/**
 * What the wake job holds for this plan (build.js `wakes`): the night's document, and every wake of the plan a run through
 * the night can have made, by id. The same are looked for whatever has happened since, so a night's sheet stays what it was.
 * The player's open wakes are asked for too: one that no id here names is still seen while it is open.
 */
async function readWakesOf(db, { plan, night }) {
  const [woken, { stored, newest }, asked] = await Promise.all([
    readWokenPlansOf(db, { uid: plan.userId, night }), readNight(db, night), checkRequestRefOf(db, plan.planId).get(),
  ]);
  if (!woken.ok) throw new Error(`factSheet: the wakes could not be read (${woken.code})`);
  const requests = asked.exists ? asked.data() : null;
  const ids = [
    ...(woken.plans.find((p) => p.planId === plan.planId)?.wakeIds ?? []),
    ...woken.unreadable.map((u) => u.wakeId),
    // a job that has never finished a night has made no wake to look for
    ...(newest === null ? [] : wakeIdsOf({ plan, night, requests })),
  ];
  return { night: stored, requestsCut: requestsAreCut(requests, night), mine: await readWakesByIds(db, [...new Set(ids)].sort()) };
}

/**
 * One stock's fact sheet for one completed night, from the stored documents alone.
 * @param {object} db      Firestore (or anything with its reads)
 * @param {object} p
 * @param {string} p.symbol
 * @param {string} p.night     YYYY-MM-DD
 * @param {object|null} [p.plan]   the one followed plan, as stored, for the plan part
 * @param {object|null} [p.shared] readNightShared's answer for this very night
 * @returns {Promise<{ ok: true, sheet: object } | { ok: false, code: string }>}  `code`: one of model.js REFUSALS
 */
export async function readFactSheet(db, { symbol, night, plan = null, shared = null }) {
  const code = askRefusalOf({ symbol, night, plan });
  if (code !== null) return { ok: false, code };
  const s = shared ?? await readNightShared(db, night);
  if (!s.ok) return { ok: false, code: s.code };
  if (s.night !== night) throw new TypeError(`factSheet: what was shared is for ${s.night}, not ${night}`);
  const [riskFacts, own, wakes] = await Promise.all([
    readFacts(db, night, symbol),
    readHistories(db, [symbol], s.sessions),
    plan === null || planGoneOn(plan, night) !== null ? undefined : readWakesOf(db, { plan, night }),
  ]);
  const fund = sectorFundOn({ symbol, night, nights: s.nights, riskFacts });
  const histories = new Map([...own, [MARKET_FUND, s.funds.get(MARKET_FUND)], ...(fund === null ? [] : [[fund, s.funds.get(fund)]])]);
  return buildSheet({ symbol, night, nights: s.nights, histories, riskFacts, plan, wakes });
}
