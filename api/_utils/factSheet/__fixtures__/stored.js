// api/_utils/factSheet/__fixtures__/stored.js
//
// TEST SUPPORT for the fact sheet (beta task 5.3): stored documents by path, as tasks 5.1, 2.1 and 3.1 keep them. Never
// imported by a production path.
//   - prices: a bar for every session from 2 Jan 2026 through a night, from a fixed rule; the closes the rows read are
//     set by hand in `CLOSES`
//   - risk facts: task 5.1's own functions over those bars (a rank set by hand: it needs the whole list)
//   - the plan: the research form's and the plan model's own functions
//   - wakes: the wake job's own decision (decideNight), applied the way its store applies it

import { SCHEMA_VERSION } from '../../dailyBars/constants.js';
import { factsDocOf, sessionsBack } from '../../dailyBars/facts.js';
import { factsOfStore } from '../../dailyBars/factsReader.js';
import { formDocs } from '../../ideaPlans/__fixtures__/planForms.js';
import { planOf } from '../../ideaPlans/model.js';
import { makeWakeDb } from '../../planWakes/__fixtures__/wakeDb.js';
import { decideNight } from '../../planWakes/rules.js';
import { listRecord } from '../source.js';

/** A Friday. Its prior session is the 17th; 5 sessions back is the 11th, 20 back is 19 Nov. */
export const NIGHT = '2026-12-18';
/** The next session, a Monday. */
export const LATER = '2026-12-21';
/** Followed on Friday the 11th at 3 PM in New York. */
export const FOLLOWED_AT = '2026-12-11T20:00:00.000Z';

/** The closes set by hand; every other session's comes from the rule below. DE's 2026 high and low are among them. */
export const CLOSES = Object.freeze({
  DE: { '2026-11-19': 471.13, '2026-12-11': 477.7, '2026-12-17': 486.31, '2026-12-18': 490.02, '2026-03-04': 512.4, '2026-08-20': 401.9 },
  XLI: { '2026-11-19': 161.36, '2026-12-11': 163.51, '2026-12-17': 163.64, '2026-12-18': 165.98 },
  SPY: { '2026-11-19': 715.87, '2026-12-11': 705.29, '2026-12-17': 719.14, '2026-12-18': 727.39 },
});
const OPENS = Object.freeze({ DE: { '2026-12-18': 484.9 }, XLI: { '2026-12-18': 163.93 }, SPY: { '2026-12-18': 716.97 } });
const BASE = Object.freeze({ DE: 470.3, XLI: 160.7, SPY: 700.9 });
const round = (v) => Math.round(v * 100) / 100;

/** Every session through `night`, oldest first. */
export const sessionsThrough = (night) => sessionsBack(night, Infinity).reverse();

/** The kept bars of a symbol through a night: date → bar. */
export function barsOf(symbol, night = NIGHT) {
  const base = BASE[symbol] ?? 50.3;
  return Object.fromEntries(sessionsThrough(night).map((d, i) => {
    const close = CLOSES[symbol]?.[d] ?? round(base + (((i * 37) % 23) - 11) * base * 0.0013);
    const open = OPENS[symbol]?.[d] ?? round(close * (1 + (((i * 13) % 7) - 3) * 0.0011));
    return [d, { open, high: round(Math.max(open, close) * 1.004), low: round(Math.min(open, close) * 0.995), close, volume: 1_000_000 + i * 1_037, adjustedClose: close, fetchedAt: `${d}T22:00:00.000Z` }];
  }));
}

/** A complete night whose splits file is held and names none. */
export const nightDocOf = (session, over = {}) => ({ schemaVersion: SCHEMA_VERSION, session, status: 'complete', list: listRecord(), lacked: {}, splits: { held: true, splits: [], rejected: [] }, ...over });

/** The stored prices of these symbols through a night, by document path. */
export function priceDocs({ symbols = ['DE', 'XLI', 'SPY'], night = NIGHT } = {}) {
  const docs = {};
  for (const s of symbols) for (const [day, bar] of Object.entries(barsOf(s, night))) {
    const year = Number(day.slice(0, 4));
    (docs[`dailyBars/${s}_${year}`] ??= { schemaVersion: SCHEMA_VERSION, symbol: s, year, bars: {}, splits: {} }).bars[day] = bar;
  }
  for (const d of sessionsThrough(night)) docs[`dailyBarNights/${d}`] = nightDocOf(d);
  return docs;
}

/** Task 5.1's stored facts for a symbol and a night over these documents, computed by its own functions. */
export async function riskFactsDoc(docs, symbol, night = NIGHT) {
  const result = await factsOfStore(makeWakeDb(docs), symbol, night);
  const { swing } = result.facts;
  if (result.facts.swingRank && swing.ok) result.facts.swingRank = { ok: true, value: 61, of: 2_451, swing: swing.value, ties: 'highest_position', window: swing.window, restated: [] };
  return factsDocOf({ session: night, result, computedAt: '2026-12-19T09:20:00.000Z', reconstruction: false });
}

/** The plan a player gets by following DE's form, `form` laid over its next-check field. */
export function followedPlan({ createdAt = FOLLOWED_AT, form = {}, sessionId = 'plan-1', userId = 'player-one' } = {}) {
  const docs = formDocs({ sessionId, userId });
  const session = docs[`sharedResearchSessions/${sessionId}`];
  session.form = { ...session.form, fields: { ...session.form.fields, nextCheck: { ...session.form.fields.nextCheck, ...form } } };
  const made = planOf({ session, record: docs[`researchWork/sr_${sessionId}`], userId, nowIso: createdAt });
  if (!made.ok) throw new Error(`stored.js: no plan (${made.code})`);
  return made.plan;
}

/** A schedule read as the wake job hands it to its rules: symbol → its report dates. */
const readOf = (dates) => ({ state: 'read', reports: dates.map((date) => ({ date, timing: 'AfterMarket', period: '2026-10-31' })) });

/**
 * The wake documents after the job ran these nights over one plan, each night with what the schedule said that night.
 * @param {object} plan
 * @param {{ night: string, dates?: object }[]} nights  `dates`: symbol → report dates (a symbol left out: none listed)
 * @param {object} [docs]   what is stored before
 */
export function wakeDocsAfter(plan, nights, docs = {}) {
  const out = structuredClone(docs);
  const symbols = [plan.choice.symbol, ...plan.research.fields.peers.items.map((p) => p.symbol), ...plan.known.filter((k) => k.kind === 'peer').map((k) => k.symbol)];
  for (const { night, dates = {} } of nights) {
    const wakes = Object.entries(out).filter(([k]) => k.startsWith('ideaWakes/')).map(([, v]) => v);
    const r = decideNight({
      night, nowIso: `${night}T23:59:00.000Z`, plans: [plan], admission: { [plan.userId]: 'owner' },
      earnings: { state: 'complete', bySymbol: Object.fromEntries(symbols.map((s) => [s, readOf(dates[s] ?? [])])) },
      requests: [], peerMap: { linkIds: [], dueLinkIds: [] }, wakes,
    });
    if (!r.ok) throw new Error(`stored.js: ${night} was refused (${r.code})`);
    for (const w of r.writes) {
      const key = `ideaWakes/${w.wakeId}`;
      if (w.op === 'create') out[key] = structuredClone(w.doc);
      if (w.op === 'update') out[key] = { ...out[key], ...structuredClone(w.patch) };
    }
    out[`ideaWakeNights/${night}`] = { schema: 'fantasytrades.planWakeNight/1', night, state: 'complete', ruleVersion: r.ruleVersion };
  }
  return out;
}

/** The same documents with every map's keys in the opposite order, and the documents too. */
export function inOtherOrder(v) {
  if (Array.isArray(v)) return v.map(inOtherOrder);
  if (v === null || typeof v !== 'object') return v;
  return Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, inOtherOrder(x)]));
}
