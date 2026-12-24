// api/_utils/factSheet/forReader.test.js
//
// Beta task 5.3 — RULE 8: who may read what. The marks are written here a second time, by hand, from the build prompt's
// section 2 and the rulings of 22 Dec 2026, so a change of the constant needs a change here: a ruling, never a slip.

import { describe, it, expect } from 'vitest';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { EMPTY_SLOTS, FACT_READERS, READERS, REASONS, canonicalOf, factsOf, notKnown } from './model.js';
import { forReader } from './forReader.js';
import { readFactSheet } from './reader.js';
import { NIGHT, followedPlan, priceDocs, riskFactsDoc, wakeDocsAfter } from './__fixtures__/stored.js';

/**
 * The liquidity tier is for code, on the whole sheet: a printed label has become a model's decision before. So is what
 * research found at the plan's last check (task 3.2 filled the slot; its readers are not ruled yet, so it reaches none).
 */
const CODE_ONLY = ['stock.risk.liquidityTier', 'plan.later.researchSinceCheck'];
const RESEARCH_AND_PLAYER_ONLY = ['plan.nextCheck.date', 'plan.nextCheck.rule', 'plan.nextCheck.waitsOn'];
// the next check waits on a PEER's report, so nothing else on the sheet may give its date, its rule or its name away
const plan = followedPlan({ form: { date: '2026-12-22', rule: 'earnings', earningsSymbol: 'CAT', earningsWithin15: [{ symbol: 'CAT', date: '2026-12-22' }] } });
/** A sheet with every group on it: the prices, the night's risk facts (their tier as given) and the plan. */
async function sheetOf(tier = 'deep') {
  const docs = priceDocs();
  const risk = await riskFactsDoc(docs, 'DE');
  risk.facts.liquidityTier.tier = tier;
  docs[`dailyRiskFacts/${NIGHT}_DE`] = risk;
  return (await readFactSheet(makeWakeDb(wakeDocsAfter(plan, [{ night: NIGHT }], docs)), { symbol: 'DE', night: NIGHT, plan })).sheet;
}
const pathsOf = (sheet) => factsOf(sheet).map(([p]) => p);
/** What a reader marked for everything sees: the whole sheet, but for the tier with its limits, and the empty slots. */
function withoutTheRuledOut({ read, stock, plan: planPart, ...head }) {
  const { liquidityTiers, ...cutoffs } = read.stock.riskFacts.cutoffs;
  const { liquidityTier, ...risk } = stock.risk;
  const { later, ...stockLeft } = stock;
  const { later: planLater, ...planLeft } = planPart;
  expect([liquidityTiers.length, liquidityTier.value, Object.keys(later).length, Object.keys(planLater).length]).toEqual([4, 'deep', 7, 1]);
  return { ...head, read: { ...read, stock: { ...read.stock, riskFacts: { ...read.stock.riskFacts, cutoffs } } }, stock: { ...stockLeft, risk }, plan: planLeft };
}

describe('who may read what (rule 8)', () => {
  it('every fact is marked for all three readers, but the plan\'s next check (research and the player), and the liquidity tier and the last check\'s result (code alone)', () => {
    expect(READERS).toEqual(['research', 'archetype', 'player']);
    const markOf = (path) => (CODE_ONLY.includes(path) ? [] : RESEARCH_AND_PLAYER_ONLY.includes(path) ? ['research', 'player'] : READERS);
    for (const [path, readers] of Object.entries(FACT_READERS)) expect(readers, path).toEqual(markOf(path));
    expect([...CODE_ONLY, ...RESEARCH_AND_PLAYER_ONLY].every((p) => Object.hasOwn(FACT_READERS, p))).toBe(true);
    // the prompt's section 2, written out by hand
    const WINDOWS = ['lastSession', 'overnight', 'fiveSessions', 'twentySessions'];
    const three = (g) => [`${g}.stock`, `${g}.sectorFund`, `${g}.spy`];
    const in_ = (g, names) => names.split(' ').map((n) => `${g}.${n}`);
    expect(Object.keys(FACT_READERS).sort()).toEqual([
      ...in_('stock.who', 'symbol name sector sectorFund inGame'), ...in_('stock.price', 'close open high low volume priorClose'), ...WINDOWS.flatMap((w) => three(`stock.moves.${w}`)),
      ...in_('stock.range', 'highestClose lowestClose historyStart'), ...in_('stock.risk', 'swing swingRank move moveOverSwing unusualMove overnightDrops dollarVolume liquidityTier sectorFund'),
      ...in_('stock.notTrusted', 'splits splitAnswersUnknown datesNotTrusted sessionsMissing'),
      ...in_('plan.followed', 'day session close'), ...three('plan.moves'), 'plan.health.state', ...in_('plan.nextCheck', 'date rule waitsOn'), 'plan.check.owed', 'plan.report.nextDate',
      'plan.later.researchSinceCheck',
    ].sort());
  });
  it('the marks and the empty slots are exactly the facts of a sheet with a plan, and no slot is marked', async () => {
    expect(pathsOf(await sheetOf())).toEqual([...Object.keys(FACT_READERS), ...Object.keys(EMPTY_SLOTS)].sort());
    expect(Object.keys(EMPTY_SLOTS).filter((p) => Object.hasOwn(FACT_READERS, p))).toEqual([]);
  });
  it('research and the player see every fact but the liquidity tier and the empty slots, unchanged', async () => {
    const sheet = await sheetOf();
    for (const reader of ['research', 'player']) expect(forReader(sheet, reader)).toEqual({ ...withoutTheRuledOut(sheet), reader });
  });
  it('the archetype sees the same but the next check, whose very name is gone', async () => {
    const sheet = await sheetOf();
    const cut = forReader(sheet, 'archetype');
    expect(pathsOf(cut)).toEqual(Object.keys(FACT_READERS).filter((p) => ![...CODE_ONLY, ...RESEARCH_AND_PLAYER_ONLY].includes(p)).sort());
    const left = withoutTheRuledOut(sheet);
    const { nextCheck, ...rest } = left.plan;
    expect(cut).toEqual({ ...left, reader: 'archetype', plan: rest });
    expect(nextCheck.date.value).toBe('2026-12-22');
    expect(JSON.stringify(cut)).not.toMatch(/nextCheck|2026-12-22|CAT|"earnings"/);
  });
  it('a sheet with no plan has none for any reader', async () => {
    const { sheet } = await readFactSheet(makeWakeDb(priceDocs()), { symbol: 'DE', night: NIGHT });
    const { later: _later, risk: { liquidityTier: _tier, ...risk }, ...stock } = sheet.stock;
    // with no risk facts read, or none of their limits kept, `read` has nothing to leave out
    const bare = { ...sheet.read, stock: { ...sheet.read.stock, riskFacts: { schemaVersion: 1, cutoffs: null } } };
    for (const reader of READERS) {
      expect(forReader(sheet, reader), reader).toEqual({ ...sheet, reader, plan: null, stock: { ...stock, risk } });
      expect(forReader({ ...sheet, read: bare }, reader).read, reader).toEqual(bare);
    }
  });
  it('an unknown reader is an error: nothing is shown by default', async () => {
    const sheet = await sheetOf();
    for (const reader of ['desk', '', undefined, 'Archetype']) expect(() => forReader(sheet, reader)).toThrow('is not a reader');
  });
  it('each empty slot is on the sheet, null, and names the task that fills it', async () => {
    const facts = new Map(factsOf(await sheetOf()));
    expect(Object.keys(EMPTY_SLOTS).sort()).toEqual([
      'stock.later.character', 'stock.later.marketStamp', 'stock.later.reportDates', 'stock.later.sectorStamp', 'stock.later.setupCases', 'stock.later.setupLevels', 'stock.later.setupRead',
    ]);
    for (const path of Object.keys(EMPTY_SLOTS)) expect(facts.get(path), path).toEqual({ value: null, why: 'not_built_yet' });
    // the plan's one slot is filled (task 3.2): on a plan no check has answered it is an answer, "the plan holds none"
    expect(facts.get('plan.later.researchSinceCheck')).toEqual({ value: null, why: 'not_on_the_plan' });
  });
});

describe('what is on no cut sheet (the rulings of 22 Dec 2026)', () => {
  it('the liquidity tier: its word is on the whole sheet, and on no cut one, not by its fact, its name or the limits that spell it; the dollar volume stays', async () => {
    for (const tier of ['deep', 'liquid', 'thin', 'very_thin']) {
      const sheet = await sheetOf(tier);
      expect([sheet.stock.risk.liquidityTier.value, sheet.read.stock.riskFacts.cutoffs.liquidityTiers.map((t) => t.tier)]).toEqual([tier, ['deep', 'liquid', 'thin', 'very_thin']]);
      for (const reader of READERS) {
        const cut = forReader(sheet, reader);
        expect(JSON.stringify(cut), `${reader} ${tier}`).not.toMatch(/deep|liquid|thin|tier/i);
        expect(cut.stock.risk.dollarVolume, reader).toEqual(sheet.stock.risk.dollarVolume);
        expect(cut.read.stock.riskFacts.cutoffs, reader).toEqual({ atrPeriod: 14, overnightWorst: 3, unusualLineRank: 3 });
      }
    }
  });
  it('the same for every sheet: with a plan and without, a fund\'s, risk facts that fall short or give no tier, and one read back from a store', async () => {
    const changes = {
      complete: () => {},
      short: (bars) => { delete bars['2026-08-03']; }, // outside the dollar volume's twenty days: the tier is known
      'no tier': (bars) => { bars[NIGHT].volume = 0; },
    };
    const frozen = (v) => v === null || typeof v !== 'object' || (Object.isFrozen(v) && Object.values(v).every(frozen));
    for (const [symbol, of] of [['DE', plan], ['DE', null], ['XLI', null], ['SPY', null]]) for (const [state, change] of Object.entries(changes)) {
      const docs = priceDocs();
      change(docs[`dailyBars/${symbol}_2026`].bars);
      docs[`dailyRiskFacts/${NIGHT}_${symbol}`] = await riskFactsDoc(docs, symbol);
      const { sheet } = await readFactSheet(makeWakeDb(of === null ? docs : wakeDocsAfter(of, [{ night: NIGHT }], docs)), { symbol, night: NIGHT, plan: of });
      const name = `${symbol} ${state}${of === null ? '' : ' with a plan'}`;
      const { riskFacts } = sheet.read.stock;
      expect([riskFacts.complete, sheet.stock.risk.liquidityTier.value !== null, riskFacts.cutoffs.liquidityTiers.length], name).toEqual([state === 'complete', state !== 'no tier', 4]);
      const text = JSON.stringify(sheet);
      const back = JSON.parse(text);
      for (const reader of READERS) {
        const cut = forReader(sheet, reader);
        expect(JSON.stringify(cut), `${name} ${reader}`).not.toMatch(/deep|liquid|thin|tier|"later"|not_built_yet/i);
        expect(cut.stock.risk.dollarVolume, `${name} ${reader}`).toEqual(sheet.stock.risk.dollarVolume);
        expect(frozen(cut), `${name} ${reader}`).toBe(true);
        expect(forReader(back, reader), `${name} ${reader}`).toEqual(cut);
      }
      expect(JSON.stringify(back), name).toBe(text); // the stored sheet is left as it was
    }
  });
  it('an empty slot: not its name, its reason or its group', async () => {
    const sheet = await sheetOf();
    for (const reader of READERS) {
      const cut = forReader(sheet, reader);
      expect(pathsOf(cut).filter((p) => Object.hasOwn(EMPTY_SLOTS, p)), reader).toEqual([]);
      expect(JSON.stringify(cut), reader).not.toMatch(/not_built_yet|"later"|setupRead|setupLevels|setupCases|marketStamp|sectorStamp|character|reportDates|researchSinceCheck/);
    }
  });
  it('a fact with no ruling on its readers reaches no reader: a slot filled before its ruling, and a fact nobody named', async () => {
    const sheet = await sheetOf();
    const filled = { value: 'unruled', asOf: NIGHT, from: ['x'] };
    const all = (group) => Object.fromEntries(Object.keys(group).map((k) => [k, filled]));
    const more = { ...sheet, stock: { ...sheet.stock, later: all(sheet.stock.later), extra: { mood: filled } }, plan: { ...sheet.plan, later: all(sheet.plan.later), mood: filled } };
    expect(JSON.stringify(more).match(/unruled/g)).toHaveLength(10);
    for (const reader of READERS) expect(forReader(more, reader), reader).toEqual(forReader(sheet, reader));
  });
  it('a sheet stored while a slot was empty, cut after its ruling: still no "not built yet"', async () => {
    const sheet = await sheetOf();
    // two marked facts stand in for the slots that have their ruling by then, one of the stock and one of the plan
    const { close, ...price } = sheet.stock.price;
    const { close: planClose, ...followed } = sheet.plan.followed;
    const old = { ...sheet, stock: { ...sheet.stock, price: { ...price, close: notKnown('not_built_yet') } }, plan: { ...sheet.plan, followed: { ...followed, close: notKnown('not_built_yet') } } };
    for (const reader of READERS) expect([forReader(old, reader).stock.price, forReader(old, reader).plan.followed], reader).toEqual([price, followed]);
    // any other "not known" is an answer, and is shown
    const unknown = { ...sheet, stock: { ...sheet.stock, price: { ...price, close: notKnown('no_bar_tonight') } } };
    for (const reader of READERS) expect(forReader(unknown, reader).stock.price.close, reader).toEqual({ value: null, why: 'no_bar_tonight' });
    expect([close.value > 0, planClose.value > 0]).toEqual([true, true]);
  });
});

describe('the model\'s own checks', () => {
  it('a reason off the list is an error', () => {
    for (const why of ['unknown', '', undefined, 'toString']) expect(() => notKnown(why)).toThrow('is not a reason on the list');
    expect(notKnown('not_kept_yet')).toEqual({ value: null, why: 'not_kept_yet' });
    expect(Object.isFrozen(REASONS)).toBe(true);
  });
  it('one value, one spelling: keys in order at every depth, lists as they are', () => {
    expect(JSON.stringify(canonicalOf({ b: [{ d: 1, c: 2 }, 'x'], a: null }))).toBe('{"a":null,"b":[{"c":2,"d":1},"x"]}');
    expect(Object.is(canonicalOf(-0), 0)).toBe(true);
    for (const bad of [undefined, NaN, Infinity, () => 1, new Date(0), new Map(), { a: undefined }]) expect(() => canonicalOf(bad)).toThrow('factSheet:');
  });
});
