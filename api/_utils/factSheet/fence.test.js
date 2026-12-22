// api/_utils/factSheet/fence.test.js
//
// Beta task 5.3 — RULES 3, 4 AND 5: nothing after the night, the same sheet from the same documents, and nothing written.

import { describe, it, expect } from 'vitest';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { stoppedPlanOf } from '../ideaPlans/model.js';
import { factsOf } from './model.js';
import { buildSheet } from './build.js';
import { readFactSheet } from './reader.js';
import { LATER, NIGHT, followedPlan, inOtherOrder, nightDocOf, priceDocs, riskFactsDoc, wakeDocsAfter } from './__fixtures__/stored.js';

const plan = followedPlan({ form: { earningsWithin15: [{ symbol: 'DE', date: '2026-12-29' }] } });
/** Everything a full sheet reads: prices, risk facts, and two nights of the wake job. */
async function stored() {
  const docs = priceDocs();
  docs['dailyBars/DE_2026'].splits = { '2026-04-06': { date: '2026-04-06', ratio: 1.5, split: '3/2' } };
  docs[`dailyRiskFacts/${NIGHT}_DE`] = await riskFactsDoc(docs, 'DE');
  return wakeDocsAfter(plan, [{ night: '2026-12-17', dates: { DE: ['2026-12-22'] } }, { night: NIGHT, dates: { DE: ['2026-12-22'] } }], docs);
}
const textOf = async (docs, over = {}) => {
  const r = await readFactSheet(makeWakeDb(docs), { symbol: 'DE', night: NIGHT, plan, ...over });
  expect(r.ok, r.code).toBe(true);
  return JSON.stringify(r.sheet);
};

describe('nothing after the night (rule 3)', () => {
  const PLANTS = {
    'a later bar, on the stock, its fund and SPY': (docs) => {
      for (const s of ['DE', 'XLI', 'SPY']) docs[`dailyBars/${s}_2026`].bars[LATER] = { open: 1, high: 9_999, low: 0.01, close: 9_999, volume: 5, adjustedClose: 9_999, fetchedAt: `${LATER}T22:00:00.000Z` };
    },
    'a later split, stored on the stock': (docs) => { docs['dailyBars/DE_2026'].splits[LATER] = { date: LATER, ratio: 4, split: '4/1' }; },
    'a later night with its split answer': (docs) => { docs[`dailyBarNights/${LATER}`] = nightDocOf(LATER, { splits: { held: true, splits: [{ symbol: 'DE', date: LATER }], rejected: ['DE'] } }); },
    'the later night\'s risk facts': (docs) => {
      const doc = structuredClone(docs[`dailyRiskFacts/${NIGHT}_DE`]);
      doc.session = LATER;
      doc.facts.swing.value = 0.9;
      docs[`dailyRiskFacts/${LATER}_DE`] = doc;
    },
    'a later night of the wake job, with a new date read and a new wake': (docs) => { Object.assign(docs, wakeDocsAfter(plan, [{ night: LATER, dates: { DE: ['2026-12-23'] } }, { night: '2026-12-22', dates: { DE: ['2026-12-22', '2026-12-30'] } }], docs)); },
    'the owed check closed by a later night\'s check': (docs) => {
      docs[`ideaWakeNights/${LATER}`] = { night: LATER, state: 'complete' };
      for (const [k, v] of Object.entries(docs)) if (k.startsWith('ideaWakes/') && v.state === 'open') docs[k] = { ...v, state: 'closed', closed: { night: LATER, checkId: 'c1' } };
    },
  };
  it.each(Object.keys(PLANTS))('%s: the same bytes', async (name) => {
    const docs = await stored();
    const before = await textOf(docs);
    const planted = structuredClone(docs);
    PLANTS[name](planted);
    expect(planted).not.toEqual(docs);
    expect(await textOf(planted)).toBe(before);
  });
  it('all of it at once, and the player\'s stop the next day', async () => {
    const docs = await stored();
    const planted = structuredClone(docs);
    for (const plant of Object.values(PLANTS)) plant(planted);
    expect(await textOf(planted, { plan: stoppedPlanOf(plan, { nowIso: `${LATER}T15:00:00.000Z` }) })).toBe(await textOf(docs));
  });
  it('the plants are real: on the later night itself each one shows', async () => {
    const docs = await stored();
    for (const plant of Object.values(PLANTS).slice(0, 4)) plant(docs);
    const { stock } = JSON.parse(await textOf(docs, { night: LATER, plan: null }));
    expect([stock.price.close.value, stock.risk.swing.value, stock.notTrusted.splits.value.at(-1), stock.moves.lastSession.spy.value > 10]).toEqual([9_999, 0.9, { date: LATER, ratio: 4 }, true]);
  });
  it('the only dates after the night are the two that are about the future: the next check and the next report', async () => {
    const sheet = JSON.parse(await textOf(await stored(), { plan: { ...plan, nextCheck: { ...plan.nextCheck, date: '2026-12-28' } } }));
    const late = factsOf(sheet).filter(([, f]) => (JSON.stringify(f).match(/\d{4}-\d{2}-\d{2}/g) ?? []).some((d) => d > NIGHT)).map(([p]) => p);
    expect(late).toEqual(['plan.nextCheck.date', 'plan.report.nextDate']);
    expect(JSON.stringify(sheet.read)).not.toMatch(/\d{4}-\d{2}-\d{2}T/);
  });
  it('a risk facts document of another night or another stock is not this one\'s', async () => {
    const docs = await stored();
    for (const over of [{ session: LATER }, { symbol: 'CAT' }]) {
      const sheet = JSON.parse(await textOf({ ...docs, [`dailyRiskFacts/${NIGHT}_DE`]: { ...docs[`dailyRiskFacts/${NIGHT}_DE`], ...over } }));
      expect([sheet.stock.risk.swing, sheet.read.stock.riskFacts]).toEqual([{ value: null, why: 'risk_facts_not_stored' }, null]);
    }
  });
});

describe('the same documents, the same sheet (rule 4)', () => {
  it('built twice: the same bytes, and the version is on it', async () => {
    const docs = await stored();
    const text = await textOf(docs);
    expect(await textOf(docs)).toBe(text);
    expect(JSON.parse(text)).toMatchObject({ version: 'fact-sheet/1', symbol: 'DE', night: NIGHT, read: { stock: { prices: 1, notTrusted: 'not-trusted/1' }, plan: { schema: 'fantasytrades.plan/1', wakeRule: 'plan-wake/1' } } });
  });
  it('the documents, and every map inside them and inside the plan, in the opposite order: the same bytes', async () => {
    const docs = await stored();
    const flipped = inOtherOrder(docs);
    expect(JSON.stringify(flipped)).not.toBe(JSON.stringify(docs));
    expect(await textOf(flipped, { plan: inOtherOrder(plan) })).toBe(await textOf(docs));
  });
  it('the sheet is frozen, and nothing handed in is changed', async () => {
    const docs = await stored();
    const db = makeWakeDb(docs);
    const kept = structuredClone(plan);
    const { sheet } = await readFactSheet(db, { symbol: 'DE', night: NIGHT, plan });
    expect([Object.isFrozen(sheet), Object.isFrozen(sheet.stock.risk.swing.stored.window), plan]).toEqual([true, true, kept]);
    expect(db.everything()).toEqual(Object.fromEntries(Object.entries(docs).sort(([a], [b]) => (a < b ? -1 : 1))));
    expect(db.log.commits).toEqual([]);
  });
  it('a stored value no sheet can say exactly is an error, never a changed value', () => {
    const nights = new Map([[NIGHT, nightDocOf(NIGHT)]]);
    const history = (bar) => ({ symbol: 'SPY', byDate: new Map(bar ? [[NIGHT, bar]] : []), first: bar ? NIGHT : null, heldBefore: false, exact: new Map(), steps: new Map() });
    const bar = { open: 1.1, high: 1.3, low: 1.05, close: 1.2, volume: 10 };
    const build = (b) => buildSheet({ symbol: 'SPY', night: NIGHT, nights, histories: new Map([['SPY', history(b)]]) });
    expect(build(bar).ok).toBe(true);
    expect(() => build({ ...bar, high: NaN })).toThrow('not finite');
    expect(() => build({ ...bar, high: undefined })).toThrow('no value');
    expect(() => buildSheet({ symbol: 'DE', night: NIGHT, nights, histories: new Map([['SPY', history(bar)]]) })).toThrow('no history was handed in for DE');
  });
});
