// api/_utils/factSheet/forReader.test.js
//
// Beta task 5.3 — RULE 8: who may read what. The marks are written here a second time, by hand, from the build prompt's
// section 2, so a change of the constant needs a change here: a ruling, never a slip.

import { describe, it, expect } from 'vitest';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { EMPTY_SLOTS, FACT_READERS, READERS, REASONS, canonicalOf, factsOf, notKnown } from './model.js';
import { forReader } from './forReader.js';
import { readFactSheet } from './reader.js';
import { NIGHT, followedPlan, priceDocs, wakeDocsAfter } from './__fixtures__/stored.js';

const RESEARCH_AND_PLAYER_ONLY = ['plan.nextCheck.date', 'plan.nextCheck.rule', 'plan.nextCheck.waitsOn'];
// the next check waits on a PEER's report, so nothing else on the sheet may give its date, its rule or its name away
const plan = followedPlan({ form: { date: '2026-12-22', rule: 'earnings', earningsSymbol: 'CAT', earningsWithin15: [{ symbol: 'CAT', date: '2026-12-22' }] } });
const sheetOf = async () => (await readFactSheet(makeWakeDb(wakeDocsAfter(plan, [{ night: NIGHT }], priceDocs())), { symbol: 'DE', night: NIGHT, plan })).sheet;
const pathsOf = (sheet) => factsOf(sheet).map(([p]) => p);

describe('who may read what (rule 8)', () => {
  it('every fact is marked for all three readers but the plan\'s next check, which is research\'s and the player\'s', () => {
    expect(READERS).toEqual(['research', 'archetype', 'player']);
    for (const [path, readers] of Object.entries(FACT_READERS)) expect(readers, path).toEqual(RESEARCH_AND_PLAYER_ONLY.includes(path) ? ['research', 'player'] : READERS);
    expect(RESEARCH_AND_PLAYER_ONLY.every((p) => Object.hasOwn(FACT_READERS, p))).toBe(true);
    // the prompt's section 2, written out by hand
    const WINDOWS = ['lastSession', 'overnight', 'fiveSessions', 'twentySessions'];
    const three = (g) => [`${g}.stock`, `${g}.sectorFund`, `${g}.spy`];
    const in_ = (g, names) => names.split(' ').map((n) => `${g}.${n}`);
    expect(Object.keys(FACT_READERS).sort()).toEqual([
      ...in_('stock.who', 'symbol name sector sectorFund inGame'), ...in_('stock.price', 'close open high low volume priorClose'), ...WINDOWS.flatMap((w) => three(`stock.moves.${w}`)),
      ...in_('stock.range', 'highestClose lowestClose historyStart'), ...in_('stock.risk', 'swing swingRank move moveOverSwing unusualMove overnightDrops dollarVolume liquidityTier sectorFund'),
      ...in_('stock.notTrusted', 'splits splitAnswersUnknown datesNotTrusted sessionsMissing'),
      ...in_('stock.later', 'setupRead setupLevels setupCases marketStamp sectorStamp character reportDates'),
      ...in_('plan.followed', 'day session close'), ...three('plan.moves'), 'plan.health.state', ...in_('plan.nextCheck', 'date rule waitsOn'), 'plan.check.owed', 'plan.report.nextDate', 'plan.later.researchSinceCheck',
    ].sort());
  });
  it('the marks are exactly the facts of a sheet with a plan', async () => {
    expect(pathsOf(await sheetOf())).toEqual(Object.keys(FACT_READERS).sort());
  });
  it('research and the player see every fact, unchanged', async () => {
    const sheet = await sheetOf();
    for (const reader of ['research', 'player']) expect(forReader(sheet, reader)).toEqual({ ...sheet, reader });
  });
  it('the archetype sees all but the next check, whose very name is gone', async () => {
    const sheet = await sheetOf();
    const cut = forReader(sheet, 'archetype');
    expect(pathsOf(cut)).toEqual(Object.keys(FACT_READERS).filter((p) => !RESEARCH_AND_PLAYER_ONLY.includes(p)).sort());
    const { nextCheck, ...rest } = sheet.plan;
    expect(cut).toEqual({ ...sheet, reader: 'archetype', plan: rest });
    expect(nextCheck.date.value).toBe('2026-12-22');
    expect(JSON.stringify(cut)).not.toMatch(/nextCheck|2026-12-22|CAT|"earnings"/);
  });
  it('a sheet with no plan has none for any reader', async () => {
    const { sheet } = await readFactSheet(makeWakeDb(priceDocs()), { symbol: 'DE', night: NIGHT });
    for (const reader of READERS) expect([forReader(sheet, reader).plan, forReader(sheet, reader).stock]).toEqual([null, sheet.stock]);
  });
  it('an unknown reader, and a fact nobody marked, throw: nothing is shown by default', async () => {
    const sheet = await sheetOf();
    for (const reader of ['desk', '', undefined, 'Archetype']) expect(() => forReader(sheet, reader)).toThrow('is not a reader');
    expect(() => forReader({ ...sheet, stock: { ...sheet.stock, extra: { mood: { value: 1, asOf: NIGHT, from: ['x'] } } } }, 'player')).toThrow('stock.extra.mood is marked for no reader');
  });
  it('each empty slot is on the sheet, null, and names the task that fills it', async () => {
    const facts = new Map(factsOf(await sheetOf()));
    expect(Object.keys(EMPTY_SLOTS).sort()).toEqual([
      'plan.later.researchSinceCheck', 'stock.later.character', 'stock.later.marketStamp', 'stock.later.reportDates', 'stock.later.sectorStamp', 'stock.later.setupCases', 'stock.later.setupLevels', 'stock.later.setupRead',
    ]);
    for (const path of Object.keys(EMPTY_SLOTS)) expect(facts.get(path), path).toEqual({ value: null, why: 'not_built_yet' });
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
