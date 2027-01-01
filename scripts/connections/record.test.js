// scripts/connections/record.test.js
//
// Connections, first build: the record. It holds every living row with its quote and each place's companies in their
// order; it is made from real runs whose readers passed their own check; the sentence, who uses whom, the map lines,
// each company's side and its line are the list's, and a row of a run made under an earlier list is taken only as far
// as it was read under today's; the market values and the price vendor's text never enter it; and it is held to the
// rules of sections 5 and 7.

import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { DOES_MAX, DOES_SHARED_MAX, MONTHS_BACK, evenShown, longestSharedRun, monthsBefore } from './checks.mjs';
import { GROUPS, GROUP_MAX, LIST_FILE, pairsOf, readList } from './list.mjs';
import { companyItemsOf, itemsOf, packOf, plantedOf, scoreOf } from './readers.mjs';
import {
  DECISION_KEYS, HOLD_OUT_QUESTIONS, NOT_READ, PLACES_MAX, RECORD_FILE, ROW_DECISION_KEYS, cutLineOf, linkKeyOf, livingOf, livingOver, loadRunOver, main, notReadLineOf, orderOf,
  isTrialFolder, readRecord, readersOutOf, recordFailsOf, recordOf, recordTextOf, refusedLinksOf, seenOf, sourceRefusedBy, unusedSayLineOf,
} from './record.mjs';
import { TEST_TODAY, TEST_VENDOR_WORDS, answersOf, dryRunForTests, idOfCompany, idOfPair, idOfPlant } from './testing.mjs';
import { AGAIN_COMPANIES_MAX_PASSED, AGAIN_COMPANIES_PLANTED, AGAIN_NEEDS, AGAIN_ROWS_MIN_REFUSED, AGAIN_ROWS_PLANTED, companiesAgainCheckOk, rowsAgainCheckOk } from './record.mjs';
import { RECORD_KEYS, lineFailsOf, lineRefusedByCodeLineOf } from './record.mjs';
import { COMPANY_PLANTS, COMPANY_PLANT_MAX_PASSED, PLANT_EACH, PLANT_KINDS, PLANT_MIN_REFUSED } from './readers.mjs';
import { AGAIN_LINES_MIN_REFUSED, AGAIN_LINES_PLANTED, linesAgainCheckOk, sourceNotTakenLineOf, unusedSourceLineOf } from './record.mjs';
import { LINE_PLANTS, LINE_PLANT_MIN_REFUSED } from './readers.mjs';

// The rows that run a whole dry run take about a second alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const onLists = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
const list = readList();
let world;
let items;
let companies;
let planted;
const made = [];
beforeAll(async () => {
  world = await dryRunForTests();
  made.push(world.parent);
  items = itemsOf(world.run.pairRecords);
  companies = companyItemsOf(world.run.placeRecords);
  const withBuyer = items.filter((i) => i.buys !== 'together');
  const rest = items.filter((i) => !withBuyer.slice(0, 3).includes(i));
  planted = plantedOf(items, [
    ...rest.slice(0, 3).map((i, n) => ({ kind: 'other_quote', base: i.pair, from: rest[n + 6].pair })),
    ...withBuyer.slice(0, 3).map((i) => ({ kind: 'switched', base: i.pair })),
    ...rest.slice(3, 6).map((i) => ({ kind: 'plan_as_done', base: i.pair, title: 'Made Up Co plans a made-up deal | Made Up Times', text: 'In this made-up extract, Made Up Co plans to buy sample parts from Sample Corp once a made-up plant is built.', quote: 'Made Up Co plans to buy sample parts from Sample Corp' })),
    ...rest.slice(6, 9).map((i) => ({ kind: 'one_as_all', base: i.pair, fact: 'Made Up Co and its whole trade buy sample parts from Sample Corp.' })),
  ]);
});
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

/** A score in which both readers refuse every planted row (or only the first `refused` of them), and say "no" where named. */
function scoreWith({ no1 = () => ({}), no2 = () => ({}), refused = 12 } = {}) {
  const [one, two] = [1, 2].map((reader) => packOf({ items, planted, companies, reader, seed: 'dry-1', list }));
  const refuse = (key) => Object.fromEntries([...Array(refused).keys()].map((plant) => [idOfPlant(key, plant), ['q1']]));
  return scoreOf({ keys: [one.key, two.key], answers: [answersOf(one.key, { ...refuse(one.key), ...no1(one.key) }), answersOf(two.key, { ...refuse(two.key), ...no2(two.key) })] });
}
const runWith = (score = scoreWith()) => ({ name: 'dry-1', pairRecords: world.run.pairRecords, placeRecords: world.run.placeRecords, score });
/** The design thread's answer to the one run's sheet, as its file writes it: the rows' parts under the run's name. */
const answerFor = ({ dropCompanies, dropPlaces, ...rows } = {}) => ({
  ...(Object.keys(rows).length > 0 ? { rows: { 'dry-1': rows } } : {}),
  ...(dropCompanies === undefined ? {} : { dropCompanies }),
  ...(dropPlaces === undefined ? {} : { dropPlaces }),
});
const make = (answer = {}, score = undefined) => recordOf({ readOn: TEST_TODAY, list, runs: [runWith(score)], decisions: answerFor(answer) });
/** The same with the answer handed over as it stands, whatever its form. */
const makeWith = (decisions, runs = [runWith()]) => recordOf({ readOn: TEST_TODAY, list, runs, decisions });
const failsOf = (record) => recordFailsOf(record, { list, onLists: (s) => onLists(s) || s === 'XTRA' });
const idOf = (c) => `${c.first}__${c.second}`;
const placeOfList = (id) => list.places.find((p) => p.id === id);
const pairOfList = (id) => pairsOf(list.places).find((p) => p.id === id);
/** One fresh reader's answers for a pair's sentence, as an answer carries them: with the very sentence that was read, the list's. */
const freshSay = (pairId, reader) => ({ say: pairOfList(pairId).say, reader });
/** A sentence as a run made under an earlier list has it: another than the list's of today. */
const EARLIER_SAY = 'An earlier made-up line stands here.';
/** A run with one pair's row as a run under an earlier list read it: with that list's sentence. */
const earlierSay = (run, pair) => ({ ...run, pairRecords: run.pairRecords.map((r) => (r.id !== pair ? r : { ...r, row: { ...r.row, say: EARLIER_SAY } })) });
/** A run with one pair's row fitting its first map alone: the other line of the list was not read for it. */
const onOneMap = (run, pair, b) => ({ ...run, pairRecords: run.pairRecords.map((r) => (r.id !== pair ? r : { ...r, maps: r.maps.map((m) => (m.place === b.place && m.group === b.group ? { ...m, fits: false } : m)) })) });

describe('what lives of a run', () => {
  it('before the readers: every row code let through, on every map that fits', () => {
    const living = livingOf({ pairRecords: world.run.pairRecords });
    expect(living.map((l) => l.pair)).toEqual(items.map((i) => i.pair));
    expect(living.map((l) => l.claims)).toEqual(items.map((i) => i.claims));
    // a row code refused, or the model's own no, never lives
    const [first, second, ...others] = world.run.pairRecords;
    expect(livingOf({ pairRecords: [{ ...first, outcome: 'refused', row: null }, { ...second, outcome: 'not_shown' }, ...others] })).toHaveLength(14);
  });

  it('after the readers: a row with a "no" is gone, and a map a reader refused is gone from a row that stays', () => {
    const two = items.find((i) => i.claims.length === 2);
    const out = items.find((i) => i.pair !== two.pair);
    const score = scoreWith({ no1: (key) => ({ [idOfPair(key, out.pair)]: ['q1'] }), no2: (key) => ({ [idOfPair(key, two.pair)]: ['q3b'] }) });
    const living = livingOf({ pairRecords: world.run.pairRecords, score });
    expect(living).toHaveLength(15);
    expect(living.some((l) => l.pair === out.pair)).toBe(false);
    expect(living.find((l) => l.pair === two.pair).claims).toEqual([two.claims[0]]);
  });

  it('a row the score does not name does not live', () => {
    const score = scoreWith();
    expect(livingOf({ pairRecords: world.run.pairRecords, score: { ...score, rows: score.rows.slice(1) } })).toHaveLength(15);
  });

  it('orders the companies that are left by market value, each on the side the list has it on, again once one is taken out', () => {
    const crews = world.run.placeRecords.find((p) => p.id === 'building-crews');
    const place = placeOfList('building-crews');
    const all = orderOf(crews);
    expect([...all.smaller].sort()).toEqual([...place.smaller].sort());
    expect([...all.big].sort()).toEqual([...place.big].sort());
    expect([all.smaller.length, all.big.length, all.spare, all.tooBig, all.moved]).toEqual([3, 4, [], [], []]);
    const valueOf = (symbol) => crews.companies.find((c) => c.symbol === symbol).value;
    expect(all.smaller.map(valueOf)).toEqual([...all.smaller.map(valueOf)].sort((a, b) => a - b)); // the smallest first
    expect(all.big.map(valueOf)).toEqual([...all.big.map(valueOf)].sort((a, b) => b - a)); // the biggest first
    // one taken out: the others stay where they are, and no big one comes down to fill the smaller side
    const less = orderOf(crews, [all.smaller[0]]);
    expect(less.smaller).toEqual(all.smaller.slice(1));
    expect(less.big).toEqual(all.big);
    expect(less.left).toHaveLength(6);
    const score = scoreWith({ no1: (key) => ({ [idOfCompany(key, 'building-crews', all.big[0])]: ['c2'] }) });
    expect(readersOutOf(score, 'building-crews')).toEqual([all.big[0]]);
    expect(readersOutOf(score, 'water')).toEqual([]);
    expect(readersOutOf(null, 'water')).toEqual([]);
  });
});

describe('the record made from a run', () => {
  it('holds every living row with its quote, the maps it stands on, and each place\'s companies in their order', () => {
    const record = make();
    expect(record.readOn).toBe(TEST_TODAY);
    expect(record.places).toEqual(list.places.map((p) => p.id));
    expect(record.connections).toHaveLength(16);
    const byId = new Map(items.map((i) => [i.pair, i]));
    for (const c of record.connections) {
      const item = byId.get(idOf(c));
      expect(c).toEqual({ first: item.first, second: item.second, buys: item.buys, say: item.say, fact: item.fact, quote: item.quote, source: item.source, title: item.title, day: item.day, url: item.url, on: item.claims.map(({ place, group }) => ({ place, group })) });
      // the sentence, who uses whom and the maps are the list's own for the pair
      const pair = pairOfList(idOf(c));
      expect([c.say, c.buys, c.on]).toEqual([evenShown(pair.say), pair.uses, pair.rows.map(({ place, group }) => ({ place, group }))]);
    }
    // in the list's own order of pairs
    const order = pairsOf(list.places).map((p) => p.id);
    expect(record.connections.map(idOf)).toEqual(order.filter((id) => byId.has(id)));
    expect(record.companies.map((c) => c.place)).toEqual(['chips', 'building-crews', 'water']);
    const crews = record.companies.find((c) => c.place === 'building-crews');
    const order7 = orderOf(world.run.placeRecords.find((p) => p.id === 'building-crews'));
    expect(crews.smaller.map((c) => c.symbol)).toEqual(order7.smaller);
    expect(crews.big.map((c) => c.symbol)).toEqual(order7.big);
    // each smaller company with the list's own line, and each company on the side the list has it on
    const place = placeOfList('building-crews');
    expect(crews.smaller.every((c) => Object.keys(c).join() === 'symbol,name,does' && c.does === evenShown(place.does[c.symbol]))).toBe(true);
    expect(crews.big.every((c) => Object.keys(c).join() === 'symbol,name')).toBe(true);
    expect([crews.smaller.map((c) => c.symbol).sort(), crews.big.map((c) => c.symbol).sort()]).toEqual([[...place.smaller].sort(), [...place.big].sort()]);
    expect(failsOf(record)).toEqual([]);
  });

  it('NEVER holds a market value or the price vendor\'s text', () => {
    const text = recordTextOf(make());
    const records = world.run.placeRecords.flatMap((p) => p.companies);
    expect(records.every((c) => c.shown.includes(TEST_VENDOR_WORDS) && c.value > 1e9)).toBe(true); // the control
    expect(text).not.toContain(TEST_VENDOR_WORDS);
    expect(text).not.toContain('made-up company');
    for (const c of records) expect(text).not.toContain(String(c.value));
    expect(text).not.toMatch(/"(value|shown|words|answer|description)"/);
    expect(text.endsWith('}\n')).toBe(true);
  });

  it('takes no row of a run whose readers did not pass their own check', () => {
    expect(() => make({}, scoreWith({ refused: 9 }))).toThrow(/readers have not passed their own check on the planted rows/);
    expect(() => recordOf({ readOn: TEST_TODAY, list, runs: [runWith(null)] })).toThrow(/readers have not passed their own check/);
    const noPlanted = (() => {
      const [one, two] = [1, 2].map((reader) => packOf({ items, planted: [], companies, reader, seed: 'dry-1', list }));
      return scoreOf({ keys: [one.key, two.key], answers: [answersOf(one.key), answersOf(two.key)] });
    })();
    expect(() => make({}, noPlanted)).toThrow(/readers have not passed their own check/);
  });

  it('leaves out what a reader took out: a row, one map of a row, a company', () => {
    const two = items.find((i) => i.claims.length === 2);
    const out = items.find((i) => i.pair !== two.pair);
    const record = make({}, scoreWith({
      no1: (key) => ({ [idOfPair(key, out.pair)]: ['q4'], [idOfCompany(key, 'water', 'ECL')]: ['c1'] }),
      no2: (key) => ({ [idOfPair(key, two.pair)]: ['q3'] }),
    }));
    expect(record.connections).toHaveLength(15);
    expect(record.connections.some((c) => idOf(c) === out.pair)).toBe(false);
    expect(record.connections.find((c) => idOf(c) === two.pair).on).toEqual([{ place: two.claims[1].place, group: two.claims[1].group }]);
    const water = record.companies.find((c) => c.place === 'water');
    expect([...water.smaller, ...water.big].map((c) => c.symbol).sort()).toEqual(['AWR', 'BMI', 'MWA', 'XYL']);
    expect(failsOf(record)).toEqual([]);
  });

  it('takes the design thread\'s answer: a pair out, one map out, a company out, a place out with every row to or from it', () => {
    const two = items.find((i) => i.claims.length === 2);
    const out = items.find((i) => i.pair !== two.pair && !i.pair.includes('water'));
    const record = make({
      dropPairs: [out.pair],
      dropMaps: { [two.pair]: [{ place: two.claims[0].place, group: two.claims[0].group }] },
      dropCompanies: { 'building-crews': ['PWR'] },
      dropPlaces: ['water'],
    });
    expect(record.places).not.toContain('water');
    expect(record.places).toHaveLength(27);
    expect(record.connections.some((c) => idOf(c) === out.pair)).toBe(false);
    expect(record.connections.some((c) => c.first === 'water' || c.second === 'water')).toBe(false);
    expect(items.some((i) => i.first === 'water' || i.second === 'water')).toBe(true); // the control: the run had one
    expect(record.connections.find((c) => idOf(c) === two.pair).on).toEqual([{ place: two.claims[1].place, group: two.claims[1].group }]);
    expect(record.companies.map((c) => c.place)).toEqual(['chips', 'building-crews']);
    expect(record.companies[1].big.map((c) => c.symbol)).not.toContain('PWR');
    expect(failsOf(record)).toEqual([]);
    expect(() => make({ dropPlaces: ['nowhere'] })).toThrow(/is no place of the list/);
    expect(() => make({ dropPairs: ['no__such'] })).toThrow(/is no pair of the list/);
  });

  it('PLANTED: a sentence the list changed needs one fresh reader\'s yes to questions 2 and 4; an answer writes no sentence', () => {
    const item = items[0];
    const yes = { q2: 'yes', q4: 'yes' };
    const listSay = evenShown(pairOfList(item.pair).say);
    // the run as a run under an earlier list read the pair: with that list's sentence
    const earlier = earlierSay(runWith(), item.pair);
    const answerWith = (say) => (say === undefined ? {} : { rows: { 'dry-1': { say: { [item.pair]: say } } } });
    const madeWith = (say, runs = [earlier]) => makeWith(answerWith(say), runs);
    const rowIn = (record) => record.connections.find((c) => idOf(c) === item.pair);
    // with no fresh reader the row is not taken, and it is said why
    expect(rowIn(madeWith(undefined))).toBe(undefined);
    expect(madeWith(undefined).connections).toHaveLength(15);
    expect(livingOver({ runs: [earlier], decisions: {}, list }).notRead).toEqual([{ run: 'dry-1', pair: item.pair, why: 'the list changed its sentence, and no fresh reader has read the new one' }]);
    // with one fresh reader's yes to both questions it stands, with the list's sentence and never the run's
    const record = madeWith(freshSay(item.pair, yes));
    expect(rowIn(record).say).toBe(listSay);
    expect(listSay).not.toBe(EARLIER_SAY);
    expect(record.connections).toHaveLength(16);
    expect(failsOf(record)).toEqual([]);
    expect(livingOver({ runs: [earlier], decisions: answerWith(freshSay(item.pair, yes)), list }).notRead).toEqual([]);
    // a "no" to either question, or an answer to one alone, leaves it out
    for (const reader of [{ q2: 'yes', q4: 'no' }, { q2: 'no', q4: 'yes' }, { q2: 'yes' }, { q4: 'yes' }, {}, undefined, { q2: 'Yes', q4: 'yes' }, { q2: true, q4: true }]) {
      expect(rowIn(madeWith(freshSay(item.pair, reader))), JSON.stringify(reader)).toBe(undefined);
      expect(livingOver({ runs: [earlier], decisions: answerWith(freshSay(item.pair, reader)), list }).notRead, JSON.stringify(reader)).toEqual([{ run: 'dry-1', pair: item.pair, why: 'the fresh reader did not say yes to questions 2 and 4 for the list\'s sentence' }]);
    }
    // PLANTED (the one reader's look of 31 Dec 2026, LA-1): a yes counts only for the very sentence it was said to. The
    // answer carries the sentence that was read: without it the yes is refused, and so is a yes to any other sentence
    expect(rowIn(madeWith({ say: pairOfList(item.pair).say, reader: yes })).say).toBe(listSay);
    expect(() => madeWith({ reader: yes })).toThrow(/do not carry the sentence that was read \(say\); a yes counts only for the very sentence it was said to/);
    expect(() => madeWith({ say: 7, reader: yes })).toThrow(/do not carry the sentence that was read/);
    expect(() => madeWith({ say: 'A changed made-up line stands here.', reader: yes })).toThrow(/were said to a sentence that is not the list's sentence of today; a yes counts only for the very sentence it was said to, and an answer writes none of its own/);
    expect(() => madeWith({ say: EARLIER_SAY, reader: yes })).toThrow(/were said to a sentence that is not the list's sentence of today/);
    // the review's own case: the list changes the pair's sentence AFTER the fresh reader said yes. The very answer that
    // was taken is refused under the changed list, and the unread sentence reaches no record
    const json = JSON.parse(readFileSync(LIST_FILE, 'utf8'));
    json.pairs.find((p) => p.id === item.pair).say = 'Power plants buy made-up fuel rods here.';
    const changedList = readList(JSON.stringify(json));
    const taken = answerWith(freshSay(item.pair, yes));
    expect(recordOf({ readOn: TEST_TODAY, list, runs: [earlier], decisions: taken }).connections).toHaveLength(16);
    expect(() => recordOf({ readOn: TEST_TODAY, list: changedList, runs: [earlier], decisions: taken })).toThrow(/were said to a sentence that is not the list's sentence of today/);
    // and with no answer at all the changed list takes no row for the pair: nobody has read its sentence
    expect(recordOf({ readOn: TEST_TODAY, list: changedList, runs: [earlier], decisions: {} }).connections.some((c) => idOf(c) === item.pair)).toBe(false);
    // what did not change is not asked again: a fresh reader's answers for a sentence the run's own readers read are refused
    expect(() => madeWith(freshSay(item.pair, yes), [runWith()])).toThrow(/for the sentence of .+, which the run's own readers read; what did not change is not asked again/);
    // and none for a row the same answer takes out
    expect(() => makeWith({ rows: { 'dry-1': { dropPairs: [item.pair], say: { [item.pair]: freshSay(item.pair, yes) } } } }, [earlier])).toThrow(/has no living row/);
    // the words the command and the sheet print
    expect(notReadLineOf({ run: 'dry-1', pair: item.pair, why: 'the list changed its sentence, and no fresh reader has read the new one' })).toBe(`the row of the run "dry-1" for ${item.pair} is not taken: the list changed its sentence, and no fresh reader has read the new one`);
    const notes = [];
    recordOf({ readOn: TEST_TODAY, list, runs: [earlier], onNote: (line) => notes.push(line) });
    expect(notes).toEqual([`the row of the run "dry-1" for ${item.pair} is not taken: the list changed its sentence, and no fresh reader has read the new one`]);
  });

  it('a pair stays as the first run read it, a later run\'s row for it is a spare, and a company is read as the last run read it', () => {
    const first = runWith();
    const pair = items[0].pair;
    const later = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    later.row.url = 'https://made-up-times.example/deals/later'; // another source: the same source found again would add nothing
    const crews = structuredClone(world.run.placeRecords.find((p) => p.id === 'building-crews'));
    const dropped = crews.companies[0].symbol;
    crews.companies[0] = { ...crews.companies[0], outcome: 'left_out', why: 'not_belonging', does: null };
    crews.companies.push({ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', extra: true, read: 'ok', shown: `XTRA ${TEST_VENDOR_WORDS}.`, value: 5, outcome: 'belongs', why: null, answer: { symbol: 'XTRA', belongs: true, does: 'Made-up extra lines', words: TEST_VENDOR_WORDS }, fails: [], does: 'Made-up extra lines' });
    const second = {
      name: 'dry-2',
      pairRecords: [later],
      placeRecords: [crews],
      score: { planted: { ok: true }, rows: [{ pair, out: false, claimsOut: [] }], companies: [] },
    };
    const record = recordOf({ readOn: '2027-01-02', list, runs: [first, second] });
    expect(record.readOn).toBe('2027-01-02');
    expect(record.connections).toHaveLength(16);
    // the pair stays as the first run read it; the later run's row, from another link, is a spare
    const kept = record.connections.find((c) => idOf(c) === pair);
    expect(kept.say).toBe(items[0].say);
    expect(kept.url).toBe(items[0].url);
    expect(livingOver({ runs: [first, second], decisions: {}, list }).spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    // the spare takes the pair's place once the first run's row is taken out
    const after = recordOf({ readOn: '2027-01-02', list, runs: [first, second], decisions: { rows: { 'dry-1': { dropPairs: [pair] } } } });
    expect(after.connections.find((c) => idOf(c) === pair)).toMatchObject({ say: items[0].say, url: 'https://made-up-times.example/deals/later' });
    const entry = record.companies.find((c) => c.place === 'building-crews');
    expect(entry.smaller[0]).toEqual({ symbol: 'XTRA', name: 'Extra Co', does: 'Made-up extra lines' }); // the smallest first
    // the later run's code left out a company that both readers of the first run passed: it stays (the plan thread's ruling of 1 Jan 2027)
    expect([...entry.smaller, ...entry.big].map((c) => c.symbol)).toContain(dropped);
    // one the first run's readers did not both pass is read as the last run read it: out
    const unscored = { ...first, score: { ...first.score, companies: first.score.companies.filter((c) => !(c.place === 'building-crews' && c.symbol === dropped)) } };
    expect(unscored.score.companies.length).toBe(first.score.companies.length - 1);
    const lastDecides = recordOf({ readOn: '2027-01-02', list, runs: [unscored, second] }).companies.find((c) => c.place === 'building-crews');
    expect([...lastDecides.smaller, ...lastDecides.big].map((c) => c.symbol)).not.toContain(dropped);
    expect(lastDecides.smaller[0].symbol).toBe('XTRA');
    expect(record.companies.map((c) => c.place)).toEqual(['chips', 'building-crews', 'water']); // the first run's other places stay
    expect(failsOf(record)).toEqual([]);
  });

  it('a record with no row and no company has no day', () => {
    const empty = recordOf({ readOn: TEST_TODAY, list, runs: [] });
    expect(empty).toEqual({ readOn: null, places: list.places.map((p) => p.id), connections: [], companies: [] });
    expect(failsOf(empty)).toEqual([]);
  });
});

describe('the record\'s rules', () => {
  const good = () => structuredClone(make());
  const withRow = (change) => { const r = good(); Object.assign(r.connections[0], typeof change === 'function' ? change(r.connections[0]) : change); return r; };
  const firstId = () => idOf(good().connections[0]);

  it('pass a record as the runs make it', () => {
    expect(failsOf(good())).toEqual([]);
    expect(PLACES_MAX).toBe(28);
  });

  it.each([
    ['PLANTED: "will" in the sentence', { say: 'Chips will use machines in this made-up line.' }, 'say_word:will'],
    ['PLANTED: "every" in the sentence', { say: 'Every chip uses machines in this made-up line.' }, 'say_word:every'],
    ['PLANTED: a company named in the sentence', { say: 'Nvidia chips are in this made-up line.' }, 'say_names_company:NVDA'],
    ['a digit in the sentence', { say: 'Chips use 3 machines in this made-up line.' }, 'say_holds_a_digit'],
    ['a sentence that is too long', { say: 'Chips use many machines of many kinds in this long and made-up line here.' }, 'say_too_long'],
    ['"soon" in the fact', { fact: 'Made Up Co soon buys sample parts from Sample Corp.' }, 'fact_word:soon'],
    ['a name in the fact that the source does not hold', { fact: 'Other Corp buys sample parts from Sample Corp.' }, 'fact_name_not_in_source:Other'],
    ['a number in the fact that the source does not hold', { fact: 'Made Up Co buys 40 sample parts from Sample Corp.' }, 'fact_number_not_in_source:40'],
    ['PLANTED: a source name that stands nowhere', { source: 'Daily Planet' }, 'source_word_nowhere:Daily'],
    ['a source name that is too long', { source: 'Made Up Times Made Up Times Made Up Times' }, 'source_too_long'],
    ['a quote that is too short', { quote: 'Made Up Co buys' }, 'quote_length'],
    ['no day', { day: null }, 'day'],
    ['a day that is no day', { day: '2026-13-40' }, 'day'],
    ['a link that is not https', { url: 'http://made-up-times.example/deals/x' }, 'no_https_link'],
    ['a text that was not evened out', { fact: 'Made Up Co buys  sample parts from Sample Corp.' }, 'fact_not_evened_text'],
    ['no sentence', { say: '' }, 'say_not_evened_text'],
    ['a buyer it cannot read', { buys: 'both' }, 'buys_is_not_the_list_s'],
    ['PLANTED: a sentence that is not the list\'s own for its pair', { say: 'Chips use machines in this made-up line.' }, 'say_is_not_the_list_s'],
    ['no map', { on: [] }, 'on_no_map'],
  ])('refuse %s', (_what, change, fail) => {
    expect(failsOf(withRow(change))).toContain(`${fail}:${firstId()}`);
  });

  it('PLANTED: refuse a group the source does not fit, a map the list does not hold, and a map named twice', () => {
    const record = good();
    const c = record.connections.find((x) => x.buys !== 'together');
    const id = idOf(c);
    const turned = structuredClone(record);
    turned.connections.find((x) => idOf(x) === id).buys = c.buys === 'first' ? 'second' : 'first';
    expect(failsOf(turned)).toContain(`group_does_not_fit:${id}`);
    // PLANTED: who uses whom is the list's: a row that names the other side as the buyer is refused for that too
    expect(failsOf(turned)).toContain(`buys_is_not_the_list_s:${id}`);
    const elsewhere = structuredClone(record);
    elsewhere.connections.find((x) => idOf(x) === id).on = [{ place: c.first, group: 'goesWith' }];
    expect(failsOf(elsewhere)).toContain(`map_not_on_the_list:${id}`);
    const twice = structuredClone(record);
    const on = twice.connections.find((x) => idOf(x) === id).on;
    on.push({ ...on[0] });
    expect(failsOf(twice)).toContain(`map_twice:${id}`);
  });

  it('refuse a pair the list does not hold, a pair twice, and a row to a place that is not in the file', () => {
    const record = good();
    const [c] = record.connections;
    expect(failsOf({ ...record, connections: [{ ...c, first: c.second, second: c.first }] })).toEqual([`no_pair:${c.second}__${c.first}`]);
    expect(failsOf({ ...record, connections: [c, structuredClone(c)] })).toContain(`pair_twice:${idOf(c)}`);
    expect(failsOf({ ...record, places: record.places.filter((id) => id !== c.second), companies: [] })).toContain(`row_to_a_place_not_in_the_file:${idOf(c)}`);
  });

  it('refuse places the list does not hold, a place twice, places out of order, and a day that does not go with the rows', () => {
    const record = good();
    expect(failsOf({ ...record, places: [...record.places, 'nowhere'] })).toEqual(expect.arrayContaining(['too_many_places', 'place_not_on_the_list:nowhere']));
    expect(failsOf({ ...record, places: [...record.places.slice(0, 27), record.places[0]] })).toContain('place_twice');
    expect(failsOf({ ...record, places: [record.places[1], record.places[0], ...record.places.slice(2)] })).toContain('places_out_of_the_list_s_order');
    expect(failsOf({ ...record, readOn: null })).toContain('read_on');
    expect(failsOf({ ...record, readOn: 'tomorrow' })).toContain('read_on');
    expect(failsOf({ readOn: TEST_TODAY, places: record.places, connections: [], companies: [] })).toContain('read_on');
    for (const none of [null, 'text', {}, { places: [], connections: [] }]) expect(failsOf(none)).toEqual(['record_shape']);
  });

  it('refuse more than three smaller or four big companies, a ticker that is not on our lists, a company twice, and a line that breaks its rules', () => {
    const record = good();
    const at = record.companies.findIndex((c) => c.place === 'building-crews');
    const entry = record.companies[at];
    const withEntry = (change) => ({ ...record, companies: record.companies.map((c, i) => (i === at ? { ...entry, ...change } : c)) });
    const extra = { symbol: 'XTRA', name: 'Extra Co', does: 'Made-up extra lines' };
    expect(failsOf(withEntry({ smaller: [...entry.smaller, extra] }))).toEqual(['smaller_over_3:building-crews']);
    expect(failsOf(withEntry({ big: [...entry.big, { symbol: 'XTRA', name: 'Extra Co' }] }))).toEqual(['big_over_4:building-crews', 'company_on_the_other_side:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ symbol: 'NOSUCHTICKER', name: 'No Such', does: 'Made-up lines' }] }))).toEqual(['ticker_not_on_our_lists:NOSUCHTICKER:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...entry.big[0], does: 'Made-up lines' }] }))).toEqual(['company_twice:building-crews', `company_on_the_other_side:${entry.big[0].symbol}:building-crews`]);
    expect(failsOf(withEntry({ smaller: [{ ...extra, name: ' ' }] }))).toEqual(['company_no_name:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ symbol: 'XTRA', name: 'Extra Co' }] }))).toEqual(['does_missing:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...extra, does: 'A made-up line that is far longer than forty letters' }] }))).toEqual(['does_too_long:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...extra, does: 'The best made-up lines' }] }))).toEqual(['does_word:best:XTRA:building-crews']);
    expect(failsOf(withEntry({ big: [{ ...entry.big[0], does: 'Made-up lines' }] }))).toEqual([`big_company_with_a_line:${entry.big[0].symbol}:building-crews`]);
    expect(failsOf({ ...record, companies: [...record.companies, entry] })).toContain('companies_twice:building-crews');
    expect(failsOf({ ...record, companies: [{ ...entry, place: 'nowhere' }] })).toEqual(['companies_of_a_place_not_in_the_file:nowhere']);
    expect(failsOf(withEntry({ smaller: 'none' }))).toEqual(['companies_shape:building-crews']);
  });

  it('PLANTED: refuse a company on the other side than the list has it on, and a smaller company\'s line that is not the list\'s', () => {
    const record = good();
    const at = record.companies.findIndex((c) => c.place === 'building-crews');
    const entry = record.companies[at];
    const withEntry = (change) => ({ ...record, companies: record.companies.map((c, i) => (i === at ? { ...entry, ...change } : c)) });
    const [small] = entry.smaller;
    const [large] = entry.big;
    // what happened in run 1b: a smaller company of the list among the big ones
    expect(failsOf(withEntry({ smaller: entry.smaller.slice(1), big: [...entry.big.slice(0, 3), { symbol: small.symbol, name: small.name }] }))).toEqual([`company_on_the_other_side:${small.symbol}:building-crews`]);
    // a big one of the list among the smaller ones
    expect(failsOf(withEntry({ smaller: [...entry.smaller.slice(0, 2), { ...large, does: 'Made-up lines' }], big: entry.big.slice(1) }))).toEqual([`company_on_the_other_side:${large.symbol}:building-crews`]);
    // a line that is not the list's own for that company
    expect(failsOf(withEntry({ smaller: [{ ...small, does: 'Made-up other lines' }, ...entry.smaller.slice(1)] }))).toEqual([`does_is_not_the_list_s:${small.symbol}:building-crews`]);
    // a company a run added to the place, which the list does not name, stands on the smaller side with a line of its own
    expect(failsOf(withEntry({ smaller: [...entry.smaller.slice(0, 2), { symbol: 'XTRA', name: 'Extra Co', does: 'Made-up extra lines' }] }))).toEqual([]);
    // the control
    expect(failsOf(withEntry({}))).toEqual([]);
  });
});

describe('the committed record, and the command', () => {
  it('PLANTED (review K-2): refuse a key the record does not write: in the record itself, a row, a row\'s map line, a place\'s companies, a company', () => {
    const record = make();
    expect(failsOf(record)).toEqual([]);
    const row = record.connections[0];
    const entry = record.companies.find((c) => c.smaller.length > 0 && c.big.length > 0);
    const withRow = (change) => ({ ...record, connections: [change(row), ...record.connections.slice(1)] });
    const withFirms = (change) => ({ ...record, companies: record.companies.map((c) => (c === entry ? change(c) : c)) });
    expect(failsOf({ ...record, shown: {} })).toEqual(['unknown_key:shown']);
    expect(failsOf(withRow((r) => ({ ...r, extracts: ['made-up text'] })))).toEqual([`unknown_key:extracts:${idOf(row)}`]);
    expect(failsOf(withRow((r) => ({ ...r, on: r.on.map((o, i) => (i === 0 ? { ...o, note: 'x' } : o)) })))).toEqual([`unknown_key:on.note:${idOf(row)}`]);
    expect(failsOf(withFirms((c) => ({ ...c, spare: [] })))).toEqual([`unknown_key:spare:${entry.place}`]);
    // a market value or a description beside a company: the vendor's, and never the record's
    for (const key of ['value', 'shown']) {
      expect(failsOf(withFirms((c) => ({ ...c, smaller: c.smaller.map((f, i) => (i === 0 ? { ...f, [key]: 7 } : f)) }))), key).toEqual([`unknown_key:${key}:${entry.smaller[0].symbol}:${entry.place}`]);
      expect(failsOf(withFirms((c) => ({ ...c, big: c.big.map((f, i) => (i === 0 ? { ...f, [key]: 7 } : f)) }))), key).toEqual([`unknown_key:${key}:${entry.big[0].symbol}:${entry.place}`]);
    }
    // the keys are the ones recordOf writes, and the record in the repository holds no other
    expect(Object.keys(record)).toEqual(RECORD_KEYS.top);
    for (const r of [...record.connections, ...readRecord().connections]) expect(Object.keys(r).filter((k) => !RECORD_KEYS.row.includes(k))).toEqual([]);
    for (const c of [...record.companies, ...readRecord().companies]) {
      expect(Object.keys(c)).toEqual(RECORD_KEYS.entry);
      for (const f of [...c.smaller, ...c.big]) expect(Object.keys(f).filter((k) => !RECORD_KEYS.company.includes(k))).toEqual([]);
    }
  });

  it('PLANTED (reviews C-2, S-4): refuse a link that is not the very https address it is written as, a link to a site that is never a source, and a day outside the run\'s months', () => {
    const record = make();
    const row = record.connections[0];
    const id = idOf(row);
    const withRow = (change) => failsOf({ ...record, connections: [{ ...row, ...change }, ...record.connections.slice(1)] });
    expect(withRow({})).toEqual([]);
    // what a URL parser mends is not what the file would write
    for (const url of [`https:${row.url.slice('https://'.length)}`, ` ${row.url}`, `${row.url}\n`, row.url.replace('https://', 'https://\t'), row.url.replace(/^https/, 'HTTPS'), row.url.replace(/^https/, 'http')]) expect(withRow({ url }), JSON.stringify(url)).toContain(`no_https_link:${id}`);
    // a site that is never a source, as a run drops a result from it and the answer's door refuses a link to it
    expect(withRow({ url: `${new URL(row.url).origin}/forum/a-made-up-thread` })).toEqual([`link_site_forum:${id}`]);
    expect(withRow({ url: 'https://www.linkedin.com/posts/a-made-up-post' }).filter((f) => f.startsWith('link_site_'))).toEqual([`link_site_social:${id}`]);
    // the day: not older than the run's months (one month more, for a row of an earlier run), and not from the days to come
    const shift = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
    const dayFails = (day) => withRow({ day }).filter((f) => f.startsWith('day'));
    const oldest = monthsBefore(TEST_TODAY, MONTHS_BACK + 1);
    expect(dayFails(oldest)).toEqual([]);
    expect(dayFails(shift(oldest, -1))).toEqual([`day_too_old:${id}`]);
    expect(dayFails(shift(TEST_TODAY, 1))).toEqual([]);
    expect(dayFails(shift(TEST_TODAY, 2))).toEqual([`day_ahead:${id}`]);
    expect(dayFails('2026-02-30')).toEqual([`day:${id}`]);
  });

  it('PLANTED (review C-3): refuse a company that stands with another name than the list\'s', () => {
    const record = make();
    const entry = record.companies.find((c) => c.smaller.length > 0 && c.big.length > 0);
    const renamed = (side) => failsOf({ ...record, companies: record.companies.map((c) => (c === entry ? { ...c, [side]: c[side].map((f, i) => (i === 0 ? { ...f, name: 'Another Firm' } : f)) } : c)) });
    expect(renamed('smaller')).toEqual([`name_is_not_the_list_s:${entry.smaller[0].symbol}:${entry.place}`]);
    expect(renamed('big')).toEqual([`name_is_not_the_list_s:${entry.big[0].symbol}:${entry.place}`]);
    // every company of the record in the repository stands with the list's name
    for (const c of readRecord().companies) for (const f of [...c.smaller, ...c.big]) expect(f.name, f.symbol).toBe(list.names[f.symbol]);
  });

  it('the record in the repository keeps its rules', async () => {
    const record = readRecord();
    expect(recordFailsOf(record, { list, onLists })).toEqual([]);
    expect(readFileSync(RECORD_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(recordTextOf(record));
    const lines = [];
    expect(await main(['--check'], { log: (l) => lines.push(l) })).toBe(0);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^connections record: \d+ living rows on \d+ map rows, companies in \d+ places, \d+ places; it keeps its rules$/);
  });

  it('says so, and writes nothing, when a record breaks a rule', async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'cn-record-test-'));
    made.push(dir);
    const file = path.join(dir, 'record.json');
    const bad = structuredClone(make());
    bad.connections[0].say = 'This made-up line will stand here.';
    writeFileSync(file, recordTextOf(bad));
    const lines = [];
    expect(await main(['--check'], { log: (l) => lines.push(l), file, onLists })).toBe(1);
    expect(lines[0]).toBe(`connections record: the record breaks 2 rules: say_is_not_the_list_s:${idOf(bad.connections[0])}; say_word:will:${idOf(bad.connections[0])}`);
  });

  it('is made from real runs alone: a dry run\'s rows are refused, and nothing is written', async () => {
    mkdirSync(path.join(world.out.dir, 'readers'), { recursive: true });
    writeFileSync(path.join(world.out.dir, 'readers', 'score.json'), JSON.stringify(scoreWith()));
    const file = path.join(world.parent, 'record.json');
    const lines = [];
    expect(await main(['--write', world.out.dir], { log: (l) => lines.push(l), file, onLists })).toBe(1);
    expect(lines).toEqual(['connections record: dry-1 is a dry run; the record is made from real runs alone']);
    expect(() => readFileSync(file)).toThrow();
  });

  it('answers a wrong command with how to say it', async () => {
    const lines = [];
    const log = (l) => lines.push(l);
    expect(await main([], { log, onLists })).toBe(2);
    expect(await main(['--check', 'more'], { log, onLists })).toBe(2);
    expect(await main(['--make'], { log, onLists })).toBe(2);
    expect(await main(['--write'], { log, onLists })).toBe(2);
    expect(await main(['--write', 'a-run', '--force'], { log, onLists })).toBe(2);
    expect(await main(['--write', '--decisions', 'file.json'], { log, onLists })).toBe(2);
  });
});

describe('mended after the first review: the record', () => {
  const yes = { q2: 'yes', q4: 'yes' };
  const okScore = (pairs) => ({ planted: { ok: true }, rows: pairs.map((pair) => ({ pair, out: false, claimsOut: [] })), companies: [] });
  /** A second run that found a row of its own for one pair of the first run: another page. */
  const LATER = 'https://made-up-times.example/deals/later';
  const laterRun = (pair) => {
    const later = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    later.row.url = LATER;
    return { name: 'dry-2', pairRecords: [later], placeRecords: [], score: okScore([pair]) };
  };
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);

  it('PLANTED (review F-3): an answer that names something that is not there is refused whole, so a misspelt name leaves no row in', () => {
    expect(DECISION_KEYS).toEqual(['rows', 'dropCompanies', 'dropPlaces', 'companiesAgain', 'companyLines', 'againChecks']);
    expect(ROW_DECISION_KEYS).toEqual(['dropPairs', 'dropMaps', 'say', 'maps', 'link', 'source', 'again']);
    const two = items.find((i) => i.claims.length === 2);
    const map = { place: two.claims[0].place, group: two.claims[0].group };
    const forRun = (answer) => () => makeWith({ rows: { 'dry-1': answer } });
    for (const none of [null, [], 'out', 7]) expect(() => makeWith(none)).toThrow(/the answer is no object/);
    expect(() => makeWith({ dropPair: [two.pair] })).toThrow(/holds "dropPair", which is no part of an answer/);
    expect(() => makeWith({ dropPairs: [two.pair] })).toThrow(/holds "dropPairs", which is no part of an answer/); // a row's part outside its run
    expect(() => makeWith({ rows: [] })).toThrow(/parts have the wrong form/);
    expect(() => makeWith({ dropPlaces: 'water' })).toThrow(/parts have the wrong form/);
    expect(() => makeWith({ dropCompanies: ['PWR'] })).toThrow(/parts have the wrong form/);
    expect(() => makeWith({ rows: { 'dry-9': { dropPairs: [two.pair] } } })).toThrow(/names the run "dry-9", which is none of the runs given \(dry-1\)/);
    expect(() => makeWith({ rows: { 'dry-1': [two.pair] } })).toThrow(/the answer for the run "dry-1" is no object/);
    expect(forRun({ dropPair: [two.pair] })).toThrow(/for the run "dry-1" holds "dropPair", which is no part of it/);
    expect(forRun({ dropPlaces: ['water'] })).toThrow(/for the run "dry-1" holds "dropPlaces", which is no part of it/);
    expect(forRun({ dropPairs: two.pair })).toThrow(/parts of the wrong form/);
    expect(forRun({ dropMaps: [map] })).toThrow(/parts of the wrong form/);
    expect(forRun({ say: [] })).toThrow(/parts of the wrong form/);
    expect(forRun({ maps: [map] })).toThrow(/parts of the wrong form/);
    expect(forRun({ link: [] })).toThrow(/parts of the wrong form/);
    expect(forRun({ dropPairs: ['no__such'] })).toThrow(/is no pair of the list/);
    expect(forRun({ say: { no__such: { reader: yes } } })).toThrow(/is no pair of the list/);
    expect(forRun({ maps: { no__such: [map] } })).toThrow(/is no pair of the list/);
    expect(forRun({ link: { no__such: 'https://made-up-times.example/a' } })).toThrow(/is no pair of the list/);
    expect(forRun({ maps: { [two.pair]: [{ place: 'Water', group: map.group, reader: { q3: 'yes' } }] } })).toThrow(/is no map that pair stands on/);
    expect(forRun({ maps: { [two.pair]: [] } })).toThrow(/is no map that pair stands on/);
    expect(forRun({ maps: { [two.pair]: { ...map, reader: { q3: 'yes' } } } })).toThrow(/is no map that pair stands on/); // one line, not in a list
    // (review S-4) and what a URL parser would mend is no link either: the text itself is written, not the parsed one
    for (const link of ['http://made-up-times.example/a', 'made-up-times.example/a', '', null, 7, ['https://made-up-times.example/a'], 'https:made-up-times.example/a', ' https://made-up-times.example/a', 'https://made-up-times.example/a\n', 'https://made-up-\ttimes.example/a']) expect(forRun({ link: { [two.pair]: link } }), String(link)).toThrow(/the link the answer gives .+ is no https link/);
    expect(forRun({ dropMaps: { [two.pair]: [{ place: 'Water', group: map.group }] } })).toThrow(/is no map that pair stands on/);
    expect(forRun({ dropMaps: { [two.pair]: [{ place: map.place, group: 'Needs' }] } })).toThrow(/is no map that pair stands on/);
    expect(forRun({ dropMaps: { [two.pair]: map } })).toThrow(/is no map that pair stands on/); // one map, not in a list
    expect(forRun({ dropMaps: { [two.pair]: [] } })).toThrow(/is no map that pair stands on/);
    expect(forRun({ dropMaps: { [two.pair]: ['needs'] } })).toThrow(/is no map that pair stands on/);
    expect(() => makeWith({ dropPlaces: ['Water'] })).toThrow(/is no place of the list/);
    expect(() => makeWith({ dropCompanies: { 'Building crews': ['PWR'] } })).toThrow(/is no place of the list/);
    expect(() => makeWith({ dropCompanies: { 'building-crews': 'PWR' } })).toThrow(/are no list of tickers/);
    expect(() => makeWith({ dropCompanies: { 'building-crews': ['NOPE'] } })).toThrow(/no run read that company for that place/);
    expect(() => makeWith({ dropCompanies: { 'power-plants': ['PWR'] } })).toThrow(/no run read that company for that place/); // read for another place
    // a pair the run did not let through has no row there to take out, to take off a map or to reword
    const notRun = pairsOf(list.places).find((p) => !items.some((i) => i.pair === p.id)).id;
    expect(forRun({ dropPairs: [notRun] })).toThrow(/has no living row in that run/);
    const { place: notRunPlace, group: notRunGroup } = pairsOf(list.places).find((p) => p.id === notRun).rows[0];
    expect(forRun({ dropMaps: { [notRun]: [{ place: notRunPlace, group: notRunGroup }] } })).toThrow(/has no living row in that run/);
    expect(forRun({ say: { [notRun]: freshSay(notRun, yes) } })).toThrow(/has no living row in that run/);
    expect(forRun({ maps: { [notRun]: [{ place: notRunPlace, group: notRunGroup, reader: { q3: 'yes' } }] } })).toThrow(/has no living row in that run/);
    expect(forRun({ link: { [notRun]: 'https://made-up-times.example/a' } })).toThrow(/has no living row in that run/);
    // the control: the same parts, spelt right, are taken
    expect(makeWith({ rows: { 'dry-1': { dropPairs: [two.pair] } }, dropCompanies: { 'building-crews': ['PWR'] }, dropPlaces: ['water'] }).connections.some((c) => idOf(c) === two.pair)).toBe(false);
  });

  it('PLANTED (review F-4): the answer to one run\'s sheet touches that run\'s rows alone', () => {
    const pair = items[0].pair;
    const first = runWith();
    const second = laterRun(pair);
    const old = world.run.pairRecords.find((r) => r.id === pair).row;
    // the row taken out of the first run's sheet stays out, and the new source the second run found is judged on its own
    const dropped = makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [first, second]);
    expect(rowOf(dropped, pair)).toMatchObject({ url: LATER });
    expect(dropped.connections).toHaveLength(16);
    // with no second source, the pair is gone
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [first]), pair)).toBe(undefined);
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [first, { ...second, pairRecords: [], score: okScore([]) }]), pair)).toBe(undefined);
    // a fresh reader's answers for the first run's row (read under an earlier list's sentence) stay with that row, which the file keeps
    const earlier = earlierSay(first, pair);
    const fresh = { rows: { 'dry-1': { say: { [pair]: freshSay(pair, yes) } } } };
    expect(rowOf(makeWith(fresh, [earlier]), pair)).toMatchObject({ say: items[0].say, url: old.url });
    expect(rowOf(makeWith(fresh, [earlier, second]), pair)).toMatchObject({ say: items[0].say, url: old.url });
    // where a third run's reader says no to the first run's source, the second run's row stands
    const refusing = { name: 'dry-3', pairRecords: [structuredClone(world.run.pairRecords.find((r) => r.id === pair))], placeRecords: [], score: { planted: { ok: true }, rows: [{ pair, out: true, claimsOut: [] }], companies: [] } };
    expect(rowOf(makeWith(fresh, [earlier, second, refusing]), pair)).toMatchObject({ say: items[0].say, url: LATER });
    expect(livingOver({ runs: [earlier, second, refusing], decisions: fresh, list }).unusedSay).toEqual([{ run: 'dry-1', pair, held: null }]);
    // the second run's own answer takes its own row out: what the first run left of the pair stays
    expect(rowOf(makeWith({ rows: { 'dry-2': { dropPairs: [pair] } } }, [first, second]), pair)).toMatchObject({ say: old.say, url: old.url });
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] }, 'dry-2': { dropPairs: [pair] } } }, [first, second]), pair)).toBe(undefined);
    // an answer written under the wrong run names a pair with no row in that run, and is refused: it must not leave the row in
    const other = items[1].pair;
    expect(() => makeWith({ rows: { 'dry-2': { dropPairs: [other] } } }, [first, second])).toThrow(/for the run "dry-2" names .* which has no living row in that run/);
    expect(() => makeWith({ rows: { 'dry-2': { say: { [other]: freshSay(other, yes) } } } }, [first, second])).toThrow(/has no living row in that run/);
    // two runs with one name cannot be told apart
    expect(() => makeWith({}, [first, { ...second, name: 'dry-1' }])).toThrow(/two of the runs have one name/);
    // and what lives over the runs says which run each row is from
    const over = livingOver({ runs: [first, second], decisions: {}, list });
    expect(over.pairs.get(pair).run).toBe('dry-1');
    expect(over.spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    expect(over.pairs.get(other).run).toBe('dry-1');
  });

  it('PLANTED (review F-7): a later run that could not read a company leaves what the earlier run read of it', () => {
    const before = make().companies.find((c) => c.place === 'building-crews');
    for (const why of NOT_READ) {
      const crews = structuredClone(world.run.placeRecords.find((p) => p.id === 'building-crews'));
      crews.companies = crews.companies.map((c) => ({ ...c, outcome: 'left_out', why, answer: null, fails: [], does: null, value: null, read: why === 'read_failed' ? 'read_failed' : c.read }));
      const second = { name: 'dry-2', pairRecords: [], placeRecords: [crews], score: okScore([]) };
      expect(makeWith({}, [runWith(), second]).companies.find((c) => c.place === 'building-crews'), why).toEqual(before);
    }
    expect(NOT_READ).toEqual(['read_failed', 'not_sent', 'model_failed', 'not_answered', 'answered_twice']);
    // the control: a later run that DID read a company, and left it out, takes it out, where the earlier run's two
    // readers had not both passed it (here: its score has no word on that company)
    const crews = structuredClone(world.run.placeRecords.find((p) => p.id === 'building-crews'));
    const gone = crews.companies[0].symbol;
    crews.companies[0] = { ...crews.companies[0], outcome: 'left_out', why: 'not_belonging', does: null };
    const laterRun = { name: 'dry-2', pairRecords: [], placeRecords: [crews], score: okScore([]) };
    const unscored = runWith({ ...scoreWith(), companies: scoreWith().companies.filter((c) => !(c.place === 'building-crews' && c.symbol === gone)) });
    const after = makeWith({}, [unscored, laterRun]).companies.find((c) => c.place === 'building-crews');
    expect([...after.smaller, ...after.big].map((c) => c.symbol)).not.toContain(gone);
    expect([...before.smaller, ...before.big].map((c) => c.symbol)).toContain(gone);
    // where both readers of the earlier run did pass it, the later run's code does not take it out (the plan thread's ruling of 1 Jan 2027)
    expect(makeWith({}, [runWith(), laterRun]).companies.find((c) => c.place === 'building-crews')).toEqual(before);
    // a run that could not read a company no run read before leaves it out, as before
    const only = makeWith({}, [{ ...runWith(), placeRecords: [{ ...crews, companies: crews.companies.map((c) => ({ ...c, outcome: 'left_out', why: 'read_failed', does: null })) }] }]);
    expect(only.companies.some((c) => c.place === 'building-crews')).toBe(false);
  });

  it('PLANTED (review T-4): the command makes the record from a real run\'s folder with the design thread\'s answer, and refuses a misspelt one', async () => {
    const real = await dryRunForTests();
    made.push(real.parent);
    // a double of a real run: the dry run's own pages, with its summary saying "real"
    const summaryFile = path.join(real.out.dir, 'summary.json');
    writeFileSync(summaryFile, JSON.stringify({ ...JSON.parse(readFileSync(summaryFile, 'utf8')), mode: 'real' }));
    mkdirSync(path.join(real.out.dir, 'readers'), { recursive: true });
    writeFileSync(path.join(real.out.dir, 'readers', 'score.json'), JSON.stringify(scoreWith()));
    // one of its rows as a run under an earlier list read it: another sentence than the list's of today
    const reread = items[1].pair;
    const pageFile = path.join(real.out.dir, 'pairs', `${reread}.json`);
    const page = JSON.parse(readFileSync(pageFile, 'utf8'));
    writeFileSync(pageFile, JSON.stringify({ ...page, row: { ...page.row, say: EARLIER_SAY } }));
    const file = path.join(real.parent, 'record.json');
    const answerFile = path.join(real.parent, 'answer.json');
    const out = items[0].pair;
    const filing = 'https://made-up-times.example/filings/the-page-itself.htm';
    const lines = [];
    const log = (l) => lines.push(l);
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { dropPairs: [out], say: { [reread]: freshSay(reread, yes) }, link: { [items[2].pair]: filing } } }, dropCompanies: { 'building-crews': ['PWR'] } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(0);
    const written = readRecord(file);
    expect(written.readOn).toBe(TEST_TODAY);
    expect(written.connections).toHaveLength(15);
    expect(rowOf(written, out)).toBe(undefined);
    expect(rowOf(written, reread).say).toBe(items[1].say);
    expect(rowOf(written, items[2].pair).url).toBe(filing);
    expect(written.companies.find((c) => c.place === 'building-crews').big.map((c) => c.symbol)).not.toContain('PWR');
    expect(lines).toEqual(['connections record: 15 living rows on ' + written.connections.reduce((n, c) => n + c.on.length, 0) + ' map rows, companies in 3 places, 28 places; written']);
    // the flag's place in the command makes no difference
    expect(await main(['--write', '--decisions', answerFile, real.out.dir], { log, file, onLists })).toBe(0);
    expect(readRecord(file).connections).toHaveLength(15);
    // with no answer, the row whose sentence the list changed is not taken, and the command says which and why
    lines.length = 0;
    expect(await main(['--write', real.out.dir], { log, file, onLists })).toBe(0);
    expect(readRecord(file).connections).toHaveLength(15);
    expect(rowOf(readRecord(file), reread)).toBe(undefined);
    expect(rowOf(readRecord(file), out)).toBeTruthy();
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(`connections record: ${notReadLineOf({ run: 'dry-1', pair: reread, why: 'the list changed its sentence, and no fresh reader has read the new one' })}`);
    // a misspelt answer is refused, and the record on disk stays as it was
    const before = readFileSync(file, 'utf8');
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { dropPair: [out] } } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/holds "dropPair", which is no part of it/);
    writeFileSync(answerFile, JSON.stringify({ rows: { 'run-1': { dropPairs: [out] } } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/names the run "run-1", which is none of the runs given \(dry-1\)/);
    // so is one that writes a sentence of its own, and one that asks again what did not change
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { say: { [reread]: { say: 'A reworded made-up line stands here.', reader: yes } } } } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/were said to a sentence that is not the list's sentence of today; a yes counts only for the very sentence it was said to, and an answer writes none of its own/);
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { say: { [out]: freshSay(out, yes) } } } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/what did not change is not asked again/);
    expect(readFileSync(file, 'utf8')).toBe(before);
    // a run whose readers did not pass their own check gives no record
    writeFileSync(path.join(real.out.dir, 'readers', 'score.json'), JSON.stringify(scoreWith({ refused: 9 })));
    expect(await main(['--write', real.out.dir], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/have not passed their own check/);
    expect(readFileSync(file, 'utf8')).toBe(before);
  });
});

describe('mended after the second review: the record', () => {
  const okScore = (pairs, verdicts = {}) => ({ planted: { ok: true }, rows: pairs.map((pair) => ({ pair, out: verdicts[pair]?.out === true, claimsOut: verdicts[pair]?.claimsOut ?? [] })), companies: [] });
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);
  /** A second run that found one pair's row again: the same page and the same quote, unless `change` gives it another. */
  const againRun = (pair, { change = {}, score } = {}) => {
    const again = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    Object.assign(again.row, change);
    return { name: 'dry-2', pairRecords: [again], placeRecords: [], score: score ?? okScore([pair]) };
  };
  const refusedBy = (pair) => okScore([pair], { [pair]: { out: true } });
  /** A score in which the readers took one pair's row out, each with a "no" to the questions named. */
  const refusedOn = (pair, no1, no2 = []) => ({ planted: { ok: true }, rows: [{ pair, readers: [{ no: no1, claims: [] }, { no: no2, claims: [] }], out: true, claimsOut: [], disagree: true }], companies: [] });

  it('PLANTED (review NC-6; the plan thread, 31 Dec 2026, change B): a reader\'s "no" to the same SOURCE in a later run takes the earlier row out too; a "no" to what was made of it does not', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const first = runWith();
    const [a, b] = two.claims.map(({ place, group }) => ({ place, group }));
    // found again and passed again: the row stands
    expect(rowOf(makeWith({}, [first, againRun(pair)]), pair)).toMatchObject({ url: two.url, quote: two.quote });
    // found again, and the readers took the whole row out with no question named: read strictly, a "no" to the source
    const out = makeWith({}, [first, againRun(pair, { score: refusedBy(pair) })]);
    expect(rowOf(out, pair)).toBe(undefined);
    expect(out.connections).toHaveLength(15);
    // a row the readers were never shown is not passed by them either
    expect(rowOf(makeWith({}, [first, againRun(pair, { score: okScore([]) })]), pair)).toBe(undefined);
    // question 1 (the quote does not say the fact) and question 5 (the source is not good enough) are about the source
    for (const no of [['q1'], ['q5'], ['q1', 'q2'], ['q3', 'q5'], ['q2', 'q4', 'q5'], ['q1', 'q5']]) {
      expect(rowOf(makeWith({}, [first, againRun(pair, { score: refusedOn(pair, no) })]), pair), no.join()).toBe(undefined);
      expect(rowOf(makeWith({}, [first, againRun(pair, { score: refusedOn(pair, [], no) })]), pair), no.join()).toBe(undefined);
    }
    // questions 2, 3 and 4 are about what was made of it (the sentence, a map line): the earlier row stands, whole
    for (const no of [['q2'], ['q4'], ['q2', 'q4'], ['q3', 'q3b'], ['q2', 'q3', 'q3b', 'q4']]) {
      const kept = makeWith({}, [first, againRun(pair, { score: refusedOn(pair, no) })]);
      expect(rowOf(kept, pair), no.join()).toMatchObject({ url: two.url, quote: two.quote, on: [a, b] });
      expect(kept.connections).toHaveLength(16);
    }
    // the two readers' answers are read together: one says no to question 2 and the other to question 5
    expect(rowOf(makeWith({}, [first, againRun(pair, { score: refusedOn(pair, ['q2'], ['q5']) })]), pair)).toBe(undefined);
    expect(rowOf(makeWith({}, [first, againRun(pair, { score: refusedOn(pair, ['q2'], ['q4']) })]), pair)).toBeTruthy();
    // a "no" to one of its two maps in the later run takes that map off in the later run alone: the earlier row keeps both
    const oneMap = makeWith({}, [first, againRun(pair, { score: okScore([pair], { [pair]: { claimsOut: [two.claims[1]] } }) })]);
    expect(rowOf(oneMap, pair).on).toEqual([a, b]);
    // the same link and quote under another fact: the "no" is to that source, and the earlier row goes too
    expect(rowOf(makeWith({}, [first, againRun(pair, { change: { fact: 'Sample Corp sells sample parts to Made Up Co.' }, score: refusedBy(pair) })]), pair)).toBe(undefined);
    // another source that a reader takes out leaves the earlier row as it was
    for (const change of [{ url: 'https://made-up-times.example/deals/later' }, { quote: 'Made Up Co buys other sample parts from Sample Corp' }]) {
      const kept = makeWith({}, [first, againRun(pair, { change, score: refusedBy(pair) })]);
      expect(rowOf(kept, pair)).toMatchObject({ url: two.url, quote: two.quote });
      expect(kept.connections).toHaveLength(16);
    }
  });

  it('PLANTED (the plan thread, 31 Dec 2026, change B): a source a reader of an EARLIER run refused on question 2, 3 or 4 alone counts afresh in a later run; one refused on question 1 or 5 does not', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const refusedFirst = (no) => runWith(scoreWith({ no1: (key) => ({ [idOfPair(key, pair)]: no }) }));
    expect(HOLD_OUT_QUESTIONS).toEqual(['q1', 'q5']);
    for (const [no, livesAgain] of [[['q1'], false], [['q5'], false], [['q1', 'q4'], false], [['q2'], true], [['q4'], true], [['q2', 'q4'], true], [['q3', 'q3b'], true]]) {
      const first = refusedFirst(no);
      // in the run it was said in, the "no" takes the row out, whatever the question
      expect(rowOf(makeWith({}, [first]), pair), no.join()).toBe(undefined);
      // the later run finds the same link and the same quote, and its readers pass it
      const record = makeWith({}, [first, againRun(pair)]);
      expect(rowOf(record, pair) !== undefined, no.join()).toBe(livesAgain);
      if (livesAgain) expect(livingOver({ runs: [first, againRun(pair)], decisions: {}, list }).pairs.get(pair).run).toBe('dry-2');
      // whichever run is given first
      expect(rowOf(makeWith({}, [againRun(pair), first]), pair) !== undefined, no.join()).toBe(livesAgain);
    }
    // a source the design thread took out is held out of every run, as before
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [runWith(), againRun(pair)]), pair)).toBe(undefined);
    // how a row's entry in the readers' score is read
    expect(sourceRefusedBy(undefined)).toBe(true); // a row the score does not name was not passed
    expect(sourceRefusedBy({ out: true })).toBe(true); // out, and no question named
    expect(sourceRefusedBy({ out: true, readers: [{ no: [] }, { no: [] }] })).toBe(true);
    expect(sourceRefusedBy({ out: false, readers: [{ no: [] }, { no: [] }] })).toBe(false);
    expect(sourceRefusedBy({ out: true, readers: [{ no: ['q2'] }, { no: [] }] })).toBe(false);
    expect(sourceRefusedBy({ out: true, readers: [{ no: ['q3', 'q3b'] }, { no: ['q4'] }] })).toBe(false);
    expect(sourceRefusedBy({ out: true, readers: [{ no: ['q2'] }, { no: ['q5'] }] })).toBe(true);
    expect(sourceRefusedBy({ out: true, readers: [{ no: ['q1'] }, { no: [] }] })).toBe(true);
    // a map line alone refused leaves the row in, and its source is not refused
    expect(sourceRefusedBy({ out: false, readers: [{ no: ['q3'] }, { no: [] }] })).toBe(false);
  });

  it('PLANTED (review NC-6): the design thread taking the same source out of a later run\'s sheet takes the earlier row out too', () => {
    const { pair } = items[0];
    const first = runWith();
    const old = world.run.pairRecords.find((r) => r.id === pair).row;
    const answer = { rows: { 'dry-2': { dropPairs: [pair] } } };
    expect(rowOf(makeWith(answer, [first, againRun(pair)]), pair)).toBe(undefined);
    // another source taken out of the second run's sheet leaves the first run's row
    expect(rowOf(makeWith(answer, [first, againRun(pair, { change: { url: 'https://made-up-times.example/deals/later' } })]), pair)).toMatchObject({ url: old.url });
    // and what lives over the runs, which a later sheet counts by, says the same
    expect(livingOver({ runs: [first, againRun(pair)], decisions: answer, list }).pairs.has(pair)).toBe(false);
    // found again and passed again: the row the first run made of it stands
    expect(livingOver({ runs: [first, againRun(pair)], decisions: {}, list }).pairs.get(pair).run).toBe('dry-1');
  });

  it('PLANTED (review NC-5): the command takes one answer file; a second --decisions is refused, never passed over', async () => {
    const lines = [];
    const log = (l) => lines.push(l);
    const file = path.join(world.parent, 'record-nc5.json');
    expect(await main(['--write', world.out.dir, '--decisions', 'a.json', '--decisions', 'b.json'], { log, file, onLists })).toBe(2);
    expect(await main(['--write', '--write', world.out.dir], { log, file, onLists })).toBe(2);
    expect(lines).toEqual(Array(2).fill('connections record: say --check, or --write and the runs\' folders, the first run first (and --decisions with one file: the design thread\'s whole answer)'));
    expect(existsSync(file)).toBe(false);
  });
});

describe('mended after the third review: the record', () => {
  const okScore = (pairs, verdicts = {}) => ({ planted: { ok: true }, rows: pairs.map((pair) => ({ pair, out: verdicts[pair]?.out === true, claimsOut: verdicts[pair]?.claimsOut ?? [] })), companies: [] });
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);
  /** A run that found one pair's row: the first run's own page and quote, unless `change` gives it another. */
  const runOf = (name, pair, { change = {}, score } = {}) => {
    const again = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    Object.assign(again.row, change);
    return { name, pairRecords: [again], placeRecords: [], score: score ?? okScore([pair]) };
  };
  const refusedBy = (pair) => okScore([pair], { [pair]: { out: true } });
  const other = { url: 'https://made-up-times.example/deals/later' };

  it('PLANTED (review PC-2): a "no" said first holds: the same source found again by a later run does not live, whoever passes it there', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    // a reader of the first run said no; the second run finds the same link and quote, and its readers pass it
    const refusedFirst = runWith(scoreWith({ no1: (key) => ({ [idOfPair(key, pair)]: ['q1'] }) }));
    expect(rowOf(makeWith({}, [refusedFirst]), pair)).toBe(undefined);
    expect(rowOf(makeWith({}, [refusedFirst, runOf('dry-2', pair)]), pair)).toBe(undefined);
    expect(makeWith({}, [refusedFirst, runOf('dry-2', pair)]).connections).toHaveLength(15);
    // the design thread took it out of the first run's sheet
    const dropped = { rows: { 'dry-1': { dropPairs: [pair] } } };
    expect(rowOf(makeWith(dropped, [runWith(), runOf('dry-2', pair)]), pair)).toBe(undefined);
    // ... or took its last map off it there
    const noMaps = { rows: { 'dry-1': { dropMaps: { [pair]: two.claims.map(({ place, group }) => ({ place, group })) } } } };
    expect(rowOf(makeWith(noMaps, [runWith(), runOf('dry-2', pair)]), pair)).toBe(undefined);
    // the same link and quote under another sentence and another fact is the same source
    expect(rowOf(makeWith(dropped, [runWith(), runOf('dry-2', pair, { change: { say: 'A later made-up line stands here.' } })]), pair)).toBe(undefined);
    // the order the runs are given in changes nothing about a "no"
    expect(rowOf(makeWith({}, [runOf('dry-2', pair, { score: refusedBy(pair) }), runWith()]), pair)).toBe(undefined);
    expect(rowOf(makeWith({}, [runOf('dry-2', pair), refusedFirst]), pair)).toBe(undefined);
    // another source the later run finds for the pair is judged on its own, as before
    expect(rowOf(makeWith({}, [refusedFirst, runOf('dry-2', pair, { change: other })]), pair)).toMatchObject(other);
    expect(rowOf(makeWith(dropped, [runWith(), runOf('dry-2', pair, { change: other })]), pair)).toMatchObject(other);
    // with no "no" anywhere the row stands, as the first run read it
    expect(livingOver({ runs: [runWith(), runOf('dry-2', pair)], decisions: {}, list }).pairs.get(pair).run).toBe('dry-1');
  });

  it('PLANTED (review PC-2; the plan thread, 31 Dec 2026): a map the design thread took off a source is off it in every run; a map a reader refused is off it in that run alone', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const [a, b] = two.claims.map(({ place, group }) => ({ place, group }));
    // a reader of the first run said no to the second map; the second run's readers pass both
    const mapRefused = runWith(scoreWith({ no2: (key) => ({ [idOfPair(key, pair)]: ['q3b'] }) }));
    expect(rowOf(makeWith({}, [mapRefused]), pair).on).toEqual([a]);
    // the first run's row comes first for the pair, on the one map its readers left it
    expect(rowOf(makeWith({}, [mapRefused, runOf('dry-2', pair)]), pair).on).toEqual([a]);
    // given the other way round, the run given first has the pair, on both the maps its own readers passed
    expect(rowOf(makeWith({}, [runOf('dry-2', pair), mapRefused]), pair).on).toEqual([a, b]);
    // the reader's "no" to a map takes nothing from the other run's row
    const over = livingOver({ runs: [mapRefused, runOf('dry-2', pair)], decisions: {}, list });
    expect(over.outElsewhere).toEqual([]);
    expect(over.spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    expect(over.pairs.get(pair)).toMatchObject({ run: 'dry-1', on: [a] });
    // the design thread took the first map off it in its answer to the first run's sheet: it is off it in every run
    const firstOff = { rows: { 'dry-1': { dropMaps: { [pair]: [a] } } } };
    expect(rowOf(makeWith(firstOff, [runWith(), runOf('dry-2', pair)]), pair).on).toEqual([b]);
    // what a row lost to a "no" said in another run is named, for the sheet
    expect(livingOver({ runs: [runWith(), runOf('dry-2', pair)], decisions: firstOff, list }).outElsewhere).toEqual([{ run: 'dry-2', pair, whole: false, maps: [two.claims[0]] }]);
    // taken off under the later run's sheet, it is off the first run's row too
    const laterOff = { rows: { 'dry-2': { dropMaps: { [pair]: [a] } } } };
    expect(rowOf(makeWith(laterOff, [runWith(), runOf('dry-2', pair)]), pair).on).toEqual([b]);
    expect(livingOver({ runs: [runWith(), runOf('dry-2', pair)], decisions: laterOff, list }).outElsewhere).toEqual([{ run: 'dry-1', pair, whole: false, maps: [two.claims[0]] }]);
    // the design thread took one map off, and a reader of the later run refused the other there: the first run's row keeps that other
    expect(rowOf(makeWith(firstOff, [runWith(), runOf('dry-2', pair, { score: okScore([pair], { [pair]: { claimsOut: [two.claims[1]] } }) })]), pair).on).toEqual([b]);
    // the design thread took one map off under each sheet: nothing is left of it
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropMaps: { [pair]: [a] } }, 'dry-2': { dropMaps: { [pair]: [b] } } } }, [runWith(), runOf('dry-2', pair)]), pair)).toBe(undefined);
    expect(livingOver({ runs: [runWith(), runOf('dry-2', pair)], decisions: {}, list }).outElsewhere).toEqual([]);
    // another source of the pair is not touched by a map taken off this one
    expect(rowOf(makeWith(laterOff, [runWith(), runOf('dry-2', pair, { change: other })]), pair).on).toEqual([a, b]);
  });

  it('PLANTED (review PC-3): the same quote with a cut mark or a period at its end is the same source', () => {
    const { pair } = items[0];
    const { quote } = world.run.pairRecords.find((r) => r.id === pair).row;
    const dropped = { rows: { 'dry-1': { dropPairs: [pair] } } };
    for (const again of [`${quote}...`, `...${quote}`, `${quote}.`, `${quote} [...]`, `${quote}${String.fromCodePoint(0x2026)}`, `"${quote}"`]) {
      expect(rowOf(makeWith({}, [runWith(), runOf('dry-2', pair, { change: { quote: again }, score: refusedBy(pair) })]), pair), again).toBe(undefined);
      expect(rowOf(makeWith(dropped, [runWith(), runOf('dry-2', pair, { change: { quote: again } })]), pair), again).toBe(undefined);
    }
    // other words are another source
    expect(rowOf(makeWith({}, [runWith(), runOf('dry-2', pair, { change: { quote: `${quote} again` }, score: refusedBy(pair) })]), pair)).toMatchObject({ quote });
    expect(rowOf(makeWith(dropped, [runWith(), runOf('dry-2', pair, { change: { quote: `${quote} again` } })]), pair)).toMatchObject({ quote: `${quote} again` });
  });

  it('PLANTED (review PC-4): a "no" to a later source leaves the pair\'s earlier living source, however many runs there are', () => {
    const { pair } = items[0];
    const old = world.run.pairRecords.find((r) => r.id === pair).row;
    const runs = [runWith(), runOf('dry-2', pair, { change: other }), runOf('dry-3', pair, { change: other, score: refusedBy(pair) })];
    expect(rowOf(makeWith({}, runs.slice(0, 2)), pair)).toMatchObject({ url: old.url, quote: old.quote }); // the later source is a spare
    expect(rowOf(makeWith({}, runs), pair)).toMatchObject({ url: old.url, quote: old.quote });
    const over = livingOver({ runs, decisions: {}, list });
    expect(over.pairs.get(pair).run).toBe('dry-1');
    expect(over.outElsewhere).toEqual([{ run: 'dry-2', pair, whole: true, maps: items[0].claims }]);
    expect(makeWith({}, runs).connections).toHaveLength(16);
    // and a "no" to the earlier source leaves the later one: the spare takes the pair's place
    const earlierRefused = [runWith(), runOf('dry-2', pair, { change: other }), runOf('dry-3', pair, { score: refusedBy(pair) })];
    expect(rowOf(makeWith({}, earlierRefused), pair)).toMatchObject(other);
    expect(livingOver({ runs: earlierRefused, decisions: {}, list }).pairs.get(pair).run).toBe('dry-2');
  });
});

describe('mended after the fourth review: the record', () => {
  const okScore = (pairs, verdicts = {}) => ({ planted: { ok: true }, rows: pairs.map((pair) => ({ pair, out: verdicts[pair]?.out === true, claimsOut: verdicts[pair]?.claimsOut ?? [] })), companies: [] });
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);
  /** A run that found one pair's row: the first run's own page and quote, unless `change` gives it another. */
  const runOf = (name, pair, { change = {}, score } = {}) => {
    const again = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    Object.assign(again.row, change);
    return { name, pairRecords: [again], placeRecords: [], score: score ?? okScore([pair]) };
  };
  const refusedBy = (pair) => okScore([pair], { [pair]: { out: true } });
  const other = { url: 'https://made-up-times.example/deals/later' };

  it('PLANTED (review QC-1a): the same words in other capitals are the same source: a "no" to them holds', () => {
    const { pair } = items[0];
    const { quote } = world.run.pairRecords.find((r) => r.id === pair).row;
    const refusedFirst = runWith(scoreWith({ no1: (key) => ({ [idOfPair(key, pair)]: ['q1'] }) }));
    const titled = quote.replace(/(^| )([a-z])/g, (_, space, letter) => `${space}${letter.toUpperCase()}`);
    for (const again of [quote.toUpperCase(), quote.toLowerCase(), titled]) {
      expect(again).not.toBe(quote);
      expect(rowOf(makeWith({}, [refusedFirst, runOf('dry-2', pair, { change: { quote: again } })]), pair), again).toBe(undefined);
      expect(rowOf(makeWith({}, [runOf('dry-2', pair, { change: { quote: again } }), refusedFirst]), pair), again).toBe(undefined);
    }
  });

  it('PLANTED (review QC-2): the same source found again is a spare: the first run\'s row stands whole, with its own fact', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const later = { fact: 'Sample Corp sells sample parts to Made Up Co.' };
    const runs = [runWith(), runOf('dry-2', pair, { change: later })];
    expect(rowOf(makeWith({}, runs), pair)).toMatchObject({ say: two.say, fact: two.fact, quote: two.quote, url: two.url });
    const over = livingOver({ runs, decisions: {}, list });
    expect(over.pairs.get(pair).run).toBe('dry-1');
    expect(over.spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    expect(over.outElsewhere).toEqual([]);
    // a "no" to it in the later run still takes it out of both: a reader's to the source, or the design thread's
    expect(rowOf(makeWith({}, [runWith(), runOf('dry-2', pair, { change: later, score: refusedBy(pair) })]), pair)).toBe(undefined);
    expect(rowOf(makeWith({ rows: { 'dry-2': { dropPairs: [pair] } } }, runs), pair)).toBe(undefined);
    // given the other way round, the row of the run given first stands
    expect(rowOf(makeWith({}, [runOf('dry-2', pair, { change: later }), runWith()]), pair)).toMatchObject(later);
    // the first run's source, another source in the second run, the first one found again in the third: the first run's row stands, and both later rows are spares
    const three = [runWith(), runOf('dry-2', pair, { change: other }), runOf('dry-3', pair, { change: later })];
    expect(rowOf(makeWith({}, three), pair)).toMatchObject({ url: two.url, say: two.say, fact: two.fact });
    expect(livingOver({ runs: three, decisions: {}, list }).spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }, { run: 'dry-3', pair, from: 'dry-1' }]);
    // a row of an earlier run that is not read under the list of today does not stand in a later run's way
    const notRead = [earlierSay(runWith(), pair), runOf('dry-2', pair, { change: later })];
    expect(rowOf(makeWith({}, notRead), pair)).toMatchObject({ ...later, say: two.say });
    expect(livingOver({ runs: notRead, decisions: {}, list }).pairs.get(pair).run).toBe('dry-2');
  });

  it('PLANTED (review QC-4): one page quoted for two pairs is two sources: a "no" for one pair leaves the other', () => {
    const [a, b] = items;
    const rowA = world.run.pairRecords.find((r) => r.id === a.pair).row;
    // the second run finds, for the pair b, the very link and quote the first run has for the pair a, and a reader says no to it
    const record = makeWith({}, [runWith(), runOf('dry-2', b.pair, { change: { url: rowA.url, quote: rowA.quote }, score: refusedBy(b.pair) })]);
    expect(rowOf(record, a.pair)).toMatchObject({ url: rowA.url, quote: rowA.quote });
    expect(rowOf(record, b.pair)).toBeTruthy();
    expect(record.connections).toHaveLength(16);
  });

  it('PLANTED (the plan thread, 31 Dec 2026, change C, and its page of 4:41 PM): a reader\'s "no" to a company counts for the run it was said in: the last run that read the company for that place decides, unless both readers of an earlier run passed it', () => {
    const place = 'building-crews';
    const crews = world.run.placeRecords.find((p) => p.id === place);
    const { symbol } = crews.companies.find((c) => c.outcome === 'belongs');
    const symbolsOf = (record) => { const entry = record.companies.find((c) => c.place === place); return [...entry.smaller, ...entry.big].map((c) => c.symbol); };
    const passed = { planted: { ok: true }, rows: [], companies: [] };
    const refusedFirst = runWith(scoreWith({ no1: (key) => ({ [idOfCompany(key, place, symbol)]: ['c2'] }) }));
    expect(symbolsOf(makeWith({}, [runWith()]))).toContain(symbol);
    expect(symbolsOf(makeWith({}, [refusedFirst]))).not.toContain(symbol);
    expect(livingOver({ runs: [refusedFirst], decisions: {}, list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'left_out', why: 'a_reader_said_no' });
    // a later run reads the place again, and its readers pass the company: the later run decides, and the company is in
    const again = { name: 'dry-2', pairRecords: [], placeRecords: [structuredClone(crews)], score: passed };
    expect(symbolsOf(makeWith({}, [refusedFirst, again]))).toContain(symbol);
    expect(failsOf(makeWith({}, [refusedFirst, again]))).toEqual([]);
    // the other way round, the run whose reader said no is the last that read it: the company is out
    expect(symbolsOf(makeWith({}, [again, refusedFirst]))).not.toContain(symbol);
    // a later run that did not read the place leaves the earlier "no" standing
    const elsewhere = { name: 'dry-2', pairRecords: [], placeRecords: [structuredClone(world.run.placeRecords.find((p) => p.id === 'water'))], score: passed };
    expect(symbolsOf(makeWith({}, [refusedFirst, elsewhere]))).not.toContain(symbol);
    // so does a later run that could not read the company at all: it read nothing, and what the earlier run read stays
    for (const why of NOT_READ) {
      const unread = structuredClone(crews);
      unread.companies = unread.companies.map((c) => (c.symbol === symbol ? { ...c, outcome: 'left_out', why, does: null, value: null } : c));
      expect(symbolsOf(makeWith({}, [refusedFirst, { ...again, placeRecords: [unread] }])), why).not.toContain(symbol);
      expect(symbolsOf(makeWith({}, [runWith(), { ...again, placeRecords: [unread] }])), why).toContain(symbol);
    }
    // (the page of 4:41 PM) a yes from both readers of an earlier run keeps a company: a later run whose own readers
    // say no does not take it out, and it stands with the list's line, which the earlier run read too
    const refusedLater = { ...refusedFirst, name: 'dry-2' };
    expect(symbolsOf(makeWith({}, [runWith(), refusedLater]))).toContain(symbol);
    expect(failsOf(makeWith({}, [runWith(), refusedLater]))).toEqual([]);
    const keptEntry = livingOver({ runs: [runWith(), refusedLater], decisions: {}, list }).companies.get(place).get(symbol);
    expect(keptEntry).toMatchObject({ outcome: 'belongs', keptBy: 'dry-1' });
    expect(keptEntry).not.toHaveProperty('lineFrom');
    // where NOT both readers of the earlier run passed it, the last run decides as before: a "no" there takes it out
    expect(symbolsOf(makeWith({}, [refusedFirst, refusedLater]))).not.toContain(symbol);
    // and a run whose score does not name the company has not passed it: a later "no" takes it out ([again, refusedFirst] above)
    // a company the design thread takes out stays out, whichever run reads it again and whoever passes it there
    const dropped = { dropCompanies: { [place]: [symbol] } };
    expect(symbolsOf(makeWith(dropped, [refusedFirst, again]))).not.toContain(symbol);
    expect(symbolsOf(makeWith(dropped, [runWith(), again]))).not.toContain(symbol);
    expect(symbolsOf(makeWith(dropped, [again, runWith()]))).not.toContain(symbol);
    // with no "no" in either run the company stays
    expect(symbolsOf(makeWith({}, [runWith(), again]))).toContain(symbol);
  });

  it('PLANTED: a company a run read with another line than the list\'s is not taken from that run, and a company the list no longer names is in no file', () => {
    const place = 'building-crews';
    const crews = world.run.placeRecords.find((p) => p.id === place);
    const { symbol } = crews.companies.find((c) => c.outcome === 'belongs' && c.side === 'smaller');
    const entryOf = (record) => record.companies.find((c) => c.place === place);
    const symbolsOf = (record) => [...entryOf(record).smaller, ...entryOf(record).big].map((c) => c.symbol);
    const withCrews = (change) => ({ ...runWith(), placeRecords: world.run.placeRecords.map((p) => (p.id !== place ? p : change(structuredClone(p)))) });
    // the place as a run under an earlier list read it: with the model's own line for one company
    const earlierLine = withCrews((p) => ({ ...p, companies: p.companies.map((c) => (c.symbol === symbol ? { ...c, does: 'An earlier made-up line' } : c)) }));
    expect(symbolsOf(makeWith({}, [earlierLine]))).not.toContain(symbol);
    expect(livingOver({ runs: [earlierLine], decisions: {}, list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'left_out', why: 'read_with_another_line' });
    // a later run reads it with the list's line: it is in, with that line
    const again = { name: 'dry-2', pairRecords: [], placeRecords: [structuredClone(crews)], score: { planted: { ok: true }, rows: [], companies: [] } };
    const record = makeWith({}, [earlierLine, again]);
    expect(symbolsOf(record)).toContain(symbol);
    expect(entryOf(record).smaller.find((c) => c.symbol === symbol).does).toBe(evenShown(placeOfList(place).does[symbol]));
    expect(failsOf(record)).toEqual([]);
    // a company an earlier list named for the place, and today's does not, is read by nobody: it is in no file, whatever the run read
    const gone = { symbol: 'XTRA', name: 'Extra Co', side: 'big', read: 'ok', shown: `XTRA ${TEST_VENDOR_WORDS}.`, value: 9e15, outcome: 'belongs', why: null, answer: { symbol: 'XTRA', belongs: true, words: TEST_VENDOR_WORDS }, fails: [], does: 'Made-up extra lines' };
    const withGone = withCrews((p) => ({ ...p, companies: [...p.companies, gone] }));
    expect(symbolsOf(makeWith({}, [withGone]))).not.toContain('XTRA');
    expect(livingOver({ runs: [withGone], decisions: {}, list }).companies.get(place).has('XTRA')).toBe(false);
    expect(() => makeWith({ dropCompanies: { [place]: ['XTRA'] } }, [withGone])).toThrow(/no run read that company for that place/);
    // the control: the same company as one a run added to the place by its own setting is read, on the smaller side
    const added = withCrews((p) => ({ ...p, companies: [...p.companies, { ...gone, side: 'smaller', value: 5, extra: true }] }));
    expect(entryOf(makeWith({}, [added])).smaller[0]).toEqual({ symbol: 'XTRA', name: 'Extra Co', does: 'Made-up extra lines' });
    // a company the list moved to the other side is read on the list's side, whatever side the run wrote
    const big = crews.companies.find((c) => c.side === 'big').symbol;
    const wrongSide = withCrews((p) => ({ ...p, companies: p.companies.map((c) => (c.symbol === big ? { ...c, side: 'smaller' } : c)) }));
    expect(entryOf(makeWith({}, [wrongSide])).big.map((c) => c.symbol)).toContain(big);
    expect(failsOf(makeWith({}, [wrongSide]))).toEqual([]);
  });

  it('PLANTED (review QB-3): the record holds a kept text with its long dash, and reads it as the run read it', () => {
    const dash = String.fromCodePoint(0x2014);
    const record = makeWith({}, [runWith()]);
    expect(failsOf(record)).toEqual([]);
    const id = idOf(record.connections[0]);
    // "twenty" and "five" with a long dash between them are two numbers, in the record as in the run
    const dashed = structuredClone(record);
    Object.assign(dashed.connections[0], { quote: `Made Up Co buys twenty${dash}five of them are sample parts from Sample Corp`, fact: 'Made Up Co buys 5 sample parts from Sample Corp.' });
    expect(failsOf(dashed)).toEqual([]);
    // with a hyphen there they are the one number 25, and the fact's 5 stands nowhere
    const hyphened = structuredClone(dashed);
    hyphened.connections[0].quote = dashed.connections[0].quote.replace(dash, '-');
    expect(failsOf(hyphened)).toEqual([`fact_number_not_in_source:5:${id}`]);
    // a text that is not evened out is refused, as before: two spaces, and the long dash that is not the one a reader is shown
    const loose = structuredClone(record);
    loose.connections[0].say = record.connections[0].say.replace(' ', '  ');
    expect(failsOf(loose)).toContain(`say_not_evened_text:${id}`);
    const horizontal = structuredClone(dashed);
    horizontal.connections[0].quote = dashed.connections[0].quote.replace(dash, String.fromCodePoint(0x2015));
    expect(failsOf(horizontal)).toContain(`quote_not_evened_text:${id}`);
  });

  it('PLANTED (builder, round 4): a company\'s line keeps its long dash in the record, and every sentence is the list\'s own as a reader is shown it', () => {
    const dash = String.fromCodePoint(0x2014);
    // a company a run added to a place has a line of its own (a company the list names has the list's line, and no other)
    const withLine = structuredClone(makeWith({}, [runWith()]));
    const entry = withLine.companies.find((c) => c.smaller.length > 0);
    entry.smaller[0] = { symbol: 'XTRA', name: 'Extra Co', does: `Made-up lines${dash}and more` };
    expect(failsOf(withLine)).toEqual([]);
    entry.smaller[0].does = `Made-up lines${String.fromCodePoint(0x2015)}and more`;
    expect(failsOf(withLine)).toEqual([expect.stringMatching(/^does_missing:/)]);
    const record = makeWith({}, [runWith()]);
    for (const c of record.connections) expect(c.say, idOf(c)).toBe(evenShown(pairOfList(idOf(c)).say));
    // a sentence that is the list's but for a space is refused: the record holds each text as it is evened out
    const loose = structuredClone(record);
    loose.connections[0].say = loose.connections[0].say.replace(' ', '  ');
    expect(failsOf(loose)).toEqual([`say_not_evened_text:${idOf(loose.connections[0])}`]);
  });
});

describe('mended after the fifth review: the record', () => {
  const okScore = (pairs, verdicts = {}) => ({ planted: { ok: true }, rows: pairs.map((pair) => ({ pair, out: verdicts[pair]?.out === true, claimsOut: verdicts[pair]?.claimsOut ?? [] })), companies: [] });
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);
  const yes = { q2: 'yes', q4: 'yes' };
  /** A run that found one pair's row: the first run's own page and quote, unless `change` gives it another. */
  const runOf = (name, pair, { change = {}, score } = {}) => {
    const again = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    Object.assign(again.row, change);
    return { name, pairRecords: [again], placeRecords: [], score: score ?? okScore([pair]) };
  };
  const refusedBy = (pair) => okScore([pair], { [pair]: { out: true } });
  const other = { url: 'https://made-up-times.example/deals/later' };
  /** The first run, with one pair's row fitting its first map alone (the other line of the list was not read for it). */
  const firstOnOneMap = (pair, b) => onOneMap(runWith(), pair, b);

  it('PLANTED (review RC-1): the file takes a pair from one run, whole: a later run\'s row comes in only when the earlier one has no map left', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const [a, b] = two.claims.map(({ place, group }) => ({ place, group }));
    const later = { fact: 'Sample Corp sells sample parts to Made Up Co.' };
    const first = firstOnOneMap(pair, b);
    const second = runOf('dry-2', pair, { change: later });
    // with no "no" the first run's row stands on its one map, and the later row, on both maps, is a spare
    expect(rowOf(makeWith({}, [first, second]), pair)).toMatchObject({ say: two.say, fact: two.fact, on: [a] });
    expect(livingOver({ runs: [first, second], decisions: {}, list }).spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    // the design thread takes that map off the source in its answer to the later sheet: the first run's row has no map
    // left, and the later run's row stands on the other map, whole: with its own fact
    const offA = { rows: { 'dry-2': { dropMaps: { [pair]: [a] } } } };
    expect(rowOf(makeWith(offA, [first, second]), pair)).toMatchObject({ ...later, on: [b] });
    const over = livingOver({ runs: [first, second], decisions: offA, list });
    expect(over.pairs.get(pair).run).toBe('dry-2');
    expect(over.outElsewhere).toEqual([{ run: 'dry-1', pair, whole: true, maps: [two.claims[0]] }]);
    expect(over.spares).toEqual([]);
    // a reader of a third run who says no to that map takes it off in that run alone: the first run's row stands
    const third = runOf('dry-3', pair, { score: okScore([pair], { [pair]: { claimsOut: [two.claims[0]] } }) });
    const three = livingOver({ runs: [first, second, third], decisions: {}, list });
    expect(three.pairs.get(pair)).toMatchObject({ run: 'dry-1', on: [a] });
    expect(three.spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }, { run: 'dry-3', pair, from: 'dry-1' }]);
    // never one run's fact on the maps of another run's row
    expect(rowOf(makeWith({}, [first, second]), pair)).toMatchObject({ fact: two.fact, on: [a] });
    expect(rowOf(makeWith(offA, [first, second]), pair)).toMatchObject({ fact: later.fact, on: [b] });
    expect(rowOf(makeWith({}, [first, second, third]), pair)).toMatchObject({ fact: two.fact, on: [a] });
  });

  it('PLANTED (reviews RC-3, RC-4, RC-5): a fresh reader\'s answers for a sentence whose row is not the one the file has are not used, are named, and refuse nothing', () => {
    const { pair } = items[0];
    const fresh = { say: { [pair]: freshSay(pair, yes) } };
    // each of these rows was read under an earlier list's sentence, so each needs the fresh reader
    const again = runOf('dry-2', pair, { change: { say: EARLIER_SAY } });
    const elsewhere = runOf('dry-2', pair, { change: { ...other, say: EARLIER_SAY } });
    // under the run that found the same source again
    const under2 = { rows: { 'dry-2': fresh } };
    expect(rowOf(makeWith(under2, [runWith(), again]), pair).say).toBe(items[0].say);
    expect(livingOver({ runs: [runWith(), again], decisions: under2, list }).unusedSay).toEqual([{ run: 'dry-2', pair, held: 'dry-1' }]);
    // under a run whose row is a spare from another source
    expect(rowOf(makeWith(under2, [runWith(), elsewhere]), pair)).toMatchObject({ say: items[0].say, url: items[0].url });
    expect(livingOver({ runs: [runWith(), elsewhere], decisions: under2, list }).unusedSay).toEqual([{ run: 'dry-2', pair, held: 'dry-1' }]);
    // under a run whose row a "no" in another run took out
    const under1 = { rows: { 'dry-1': fresh } };
    const refused = [earlierSay(runWith(), pair), runOf('dry-2', pair, { change: other }), runOf('dry-3', pair, { score: refusedBy(pair) })];
    expect(livingOver({ runs: refused, decisions: under1, list }).unusedSay).toEqual([{ run: 'dry-1', pair, held: null }]);
    expect(rowOf(makeWith(under1, refused), pair)).toMatchObject({ ...other, say: items[0].say });
    // they come into use the moment their row is the one the file has
    const nowFirstOut = { rows: { ...under2.rows, 'dry-1': { dropPairs: [pair] } } };
    expect(rowOf(makeWith(nowFirstOut, [runWith(), elsewhere]), pair)).toMatchObject({ ...other, say: items[0].say });
    expect(livingOver({ runs: [runWith(), elsewhere], decisions: nowFirstOut, list }).unusedSay).toEqual([]);
    // the control: without them that row is not taken, and the pair is gone
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [runWith(), elsewhere]), pair)).toBe(undefined);
    // the words the command and the sheet print for it
    expect(unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })).toBe(`the fresh reader's answers the answer brings under the run "dry-2" for the sentence of ${pair} are not used: the row of the run "dry-1" comes first for that pair`);
    expect(unusedSayLineOf({ run: 'dry-1', pair, held: null })).toBe(`the fresh reader's answers the answer brings under the run "dry-1" for the sentence of ${pair} are not used: that row is out`);
    const notes = [];
    recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), again], decisions: under2, onNote: (line) => notes.push(line) });
    expect(notes).toEqual([unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })]);
    // an answer that brings a fresh reader under one run and takes a map off under another is taken (review RC-5)
    const two = items.find((i) => i.claims.length === 2);
    const mixed = { rows: {
      'dry-2': { say: { [two.pair]: freshSay(two.pair, yes) } },
      'dry-3': { dropMaps: { [two.pair]: [{ place: two.claims[0].place, group: two.claims[0].group }] } },
    } };
    const mixedRecord = makeWith(mixed, [runWith(), runOf('dry-2', two.pair, { change: { say: EARLIER_SAY } }), runOf('dry-3', two.pair)]);
    expect(rowOf(mixedRecord, two.pair)).toMatchObject({ say: two.say, on: [{ place: two.claims[1].place, group: two.claims[1].group }] });
  });

  it('PLANTED (review SB-4): a fresh reader\'s answers for a row that is out are told as out, also where an earlier run has the pair, and every unused one is told', () => {
    const [one, two] = items;
    const fresh = (pair) => ({ [pair]: freshSay(pair, yes) });
    // the first run has the pair; the second finds it at another link, read under an earlier list's sentence, and a
    // reader of the third says no to that link
    const runs = [runWith(), runOf('dry-2', one.pair, { change: { ...other, say: EARLIER_SAY } }), runOf('dry-3', one.pair, { change: other, score: refusedBy(one.pair) })];
    const decisions = { rows: { 'dry-2': { say: fresh(one.pair) } } };
    const over = livingOver({ runs, decisions, list });
    expect(over.pairs.get(one.pair).run).toBe('dry-1');
    expect(over.unusedSay).toEqual([{ run: 'dry-2', pair: one.pair, held: null }]);
    expect(rowOf(makeWith(decisions, runs), one.pair)).toMatchObject({ say: one.say, url: one.url });
    // two that are not used are two lines
    const second = { ...runWith(), name: 'dry-2', pairRecords: world.run.pairRecords.map((r) => ([one.pair, two.pair].includes(r.id) ? { ...r, row: { ...r.row, say: EARLIER_SAY } } : r)) };
    const both = { rows: { 'dry-2': { say: { ...fresh(one.pair), ...fresh(two.pair) } } } };
    const notes = [];
    recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), second], decisions: both, onNote: (line) => notes.push(line) });
    expect(notes).toHaveLength(2);
    expect([...notes].sort()).toEqual([one.pair, two.pair].map((pair) => unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })).sort());
    // the line's words say which run's row comes first, and nothing of what the file keeps
    expect(notes[0]).toContain(': the row of the run "dry-1" comes first for that pair');
    expect(notes[0]).not.toContain('the file keeps');
  });

  it('PLANTED (reviews RC-3, RC-4): the command says which fresh reader\'s answers are not used, and writes the record all the same', async () => {
    const folders = [];
    const later = '2026-12-31';
    const { pair } = items[1];
    for (const name of ['dry-1', 'dry-2']) {
      const real = await dryRunForTests({ name });
      made.push(real.parent);
      // a double of a real run: the dry run's own pages, with its summary saying "real"; the second run was a day later
      const summaryFile = path.join(real.out.dir, 'summary.json');
      writeFileSync(summaryFile, JSON.stringify({ ...JSON.parse(readFileSync(summaryFile, 'utf8')), mode: 'real', ...(name === 'dry-2' ? { today: later } : {}) }));
      mkdirSync(path.join(real.out.dir, 'readers'), { recursive: true });
      writeFileSync(path.join(real.out.dir, 'readers', 'score.json'), JSON.stringify(scoreWith()));
      folders.push(real);
    }
    // the second run read one pair under an earlier list's sentence
    const pageFile = path.join(folders[1].out.dir, 'pairs', `${pair}.json`);
    const page = JSON.parse(readFileSync(pageFile, 'utf8'));
    writeFileSync(pageFile, JSON.stringify({ ...page, row: { ...page.row, say: EARLIER_SAY } }));
    const file = path.join(folders[0].parent, 'record.json');
    const answerFile = path.join(folders[0].parent, 'answer.json');
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-2': { say: { [pair]: freshSay(pair, yes) } } } }));
    const lines = [];
    expect(await main(['--write', folders[0].out.dir, folders[1].out.dir, '--decisions', answerFile], { log: (l) => lines.push(l), file, onLists })).toBe(0);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(`connections record: ${unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })}`);
    expect(lines[1]).toMatch(/^connections record: 16 living rows on \d+ map rows, companies in 3 places, 28 places; written$/);
    expect(rowOf(readRecord(file), pair).say).toBe(items[1].say);
    // the record's day is the last run's (lens X-25)
    expect(later).not.toBe(TEST_TODAY);
    expect(readRecord(file).readOn).toBe(later);
    // with no answer the second run's row is not taken, the command says so, and the first run's row is in the file all the same
    lines.length = 0;
    expect(await main(['--write', folders[0].out.dir, folders[1].out.dir], { log: (l) => lines.push(l), file, onLists })).toBe(0);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(`connections record: ${notReadLineOf({ run: 'dry-2', pair, why: 'the list changed its sentence, and no fresh reader has read the new one' })}`);
    expect(rowOf(readRecord(file), pair).say).toBe(items[1].say);
    expect(readRecord(file).connections).toHaveLength(16);
  });
});

describe('held after the lens that plants faults: the record', () => {
  it('PLANTED (lens X-23): the record refuses a fifth row in a group, and lets a fourth be', () => {
    // a record with five rows in a group is made by hand here: the rule is a second lock behind the cap the record's
    // own making keeps (the first four that live, in the list's order)
    const record = structuredClone(make());
    const [{ place, group }] = record.connections[0].on;
    const crowd = (n) => ({ ...record, connections: record.connections.slice(0, n).map((c) => ({ ...c, on: [{ place, group }] })) });
    expect(record.connections.length).toBeGreaterThan(GROUP_MAX);
    expect(failsOf(crowd(GROUP_MAX + 1))).toContain(`group_over_${GROUP_MAX}:${place}.${group}`);
    expect(failsOf(crowd(GROUP_MAX)).filter((f) => f.startsWith('group_over_'))).toEqual([]);
  });
});


describe('the list of 31 Dec 2026: a row is taken only as far as it was read under the list of today', () => {
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);
  const linesOf = (item) => item.claims.map(({ place, group }) => ({ place, group }));
  const withMaps = (pair, maps, runs) => makeWith(maps === undefined ? {} : { rows: { 'dry-1': { maps: { [pair]: maps } } } }, runs);

  it('PLANTED: a map line of the list that the run\'s readers did not read needs one fresh reader\'s yes to question 3; a "no" leaves that line off, and the row keeps its other line', () => {
    const item = items[0];
    const { pair } = item;
    const [a, b] = linesOf(item);
    const first = onOneMap(runWith(), pair, b);
    const notRead = (maps) => livingOver({ runs: [first], decisions: maps === undefined ? {} : { rows: { 'dry-1': { maps: { [pair]: maps } } } }, list }).linesNotRead;
    // nobody read the second line for this row: it stands on the first alone, and the line is named
    expect(rowOf(withMaps(pair, undefined, [first]), pair).on).toEqual([a]);
    expect(notRead(undefined)).toEqual([{ run: 'dry-1', pair, place: b.place, group: b.group }]);
    // one fresh reader's yes to question 3 puts the row on that line too, in the list's order of the pair's lines
    const record = withMaps(pair, [{ ...b, reader: { q3: 'yes' } }], [first]);
    expect(rowOf(record, pair).on).toEqual([a, b]);
    expect(notRead([{ ...b, reader: { q3: 'yes' } }])).toEqual([]);
    expect(failsOf(record)).toEqual([]);
    // a "no", no answer, or an answer in another form leaves the line off; the row keeps its other line
    for (const reader of [{ q3: 'no' }, {}, undefined, { q3: 'Yes' }, { q3: true }, { q3b: 'yes' }]) {
      expect(rowOf(withMaps(pair, [{ ...b, reader }], [first]), pair).on, JSON.stringify(reader)).toEqual([a]);
      expect(notRead([{ ...b, reader }]), JSON.stringify(reader)).toEqual([{ run: 'dry-1', pair, place: b.place, group: b.group }]);
    }
    // what did not change is not asked again: a fresh reader's answer for a line the run's own readers read is refused
    expect(() => withMaps(pair, [{ ...a, reader: { q3: 'yes' } }], [first])).toThrow(/a fresh reader's answer for the map .+ which the run's own readers read; what did not change is not asked again/);
    // a line a reader of the run refused stays refused: no fresh reader is asked over the run's own
    const refusedLine = runWith(scoreWith({ no1: (key) => ({ [idOfPair(key, pair)]: ['q3b'] }) }));
    expect(rowOf(makeWith({}, [refusedLine]), pair).on).toEqual([a]);
    expect(() => withMaps(pair, [{ ...b, reader: { q3: 'yes' } }], [refusedLine])).toThrow(/what did not change is not asked again/);
    // a line the pair does not stand on is no line of the answer
    const otherGroup = GROUPS.find((g) => g !== b.group && !(a.place === b.place && g === a.group));
    expect(() => withMaps(pair, [{ place: b.place, group: otherGroup, reader: { q3: 'yes' } }], [first])).toThrow(/is no map that pair stands on/);
  });

  it('PLANTED: a line whose group the list changed was read in another group: it is not taken until a fresh reader says yes to it in the list\'s group', () => {
    const item = items[0];
    const { pair } = item;
    const [a, b] = linesOf(item);
    const old = GROUPS.find((g) => g !== b.group);
    // the run as a run under an earlier list read the pair: its second place's map under another group
    const inOldGroup = (run, lines) => ({ ...run, pairRecords: run.pairRecords.map((r) => (r.id !== pair ? r : { ...r, maps: r.maps.map((m) => (lines.some((l) => l.place === m.place && l.group === m.group) ? { ...m, group: old === m.group ? GROUPS.find((g) => g !== old) : old } : m)) })) });
    const one = inOldGroup(runWith(), [b]);
    expect(rowOf(makeWith({}, [one]), pair).on).toEqual([a]);
    expect(livingOver({ runs: [one], decisions: {}, list }).linesNotRead).toEqual([{ run: 'dry-1', pair, place: b.place, group: b.group }]);
    expect(rowOf(withMaps(pair, [{ ...b, reader: { q3: 'yes' } }], [one]), pair).on).toEqual([a, b]);
    // the old group is no line of the list: an answer cannot bring it back
    expect(() => withMaps(pair, [{ place: b.place, group: old, reader: { q3: 'yes' } }], [one])).toThrow(/is no map that pair stands on/);
    // both lines read in other groups: the row is not taken, and it is said why; a fresh reader's yes to both takes it
    const both = inOldGroup(runWith(), [a, b]);
    expect(rowOf(makeWith({}, [both]), pair)).toBe(undefined);
    expect(livingOver({ runs: [both], decisions: {}, list }).notRead).toEqual([{ run: 'dry-1', pair, why: 'none of the list\'s map lines was read for it' }]);
    expect(rowOf(withMaps(pair, [{ ...a, reader: { q3: 'yes' } }, { ...b, reader: { q3: 'yes' } }], [both]), pair).on).toEqual([a, b]);
    expect(rowOf(withMaps(pair, [{ ...a, reader: { q3: 'no' } }, { ...b, reader: { q3: 'yes' } }], [both]), pair).on).toEqual([b]);
    expect(rowOf(withMaps(pair, [{ ...a, reader: { q3: 'no' } }, { ...b, reader: { q3: 'no' } }], [both]), pair)).toBe(undefined);
    // a row that is not taken is not a "no" to its source: a later run that finds the same source has the pair
    const later = { name: 'dry-2', pairRecords: [structuredClone(world.run.pairRecords.find((r) => r.id === pair))], placeRecords: [], score: { planted: { ok: true }, rows: [{ pair, out: false, claimsOut: [] }], companies: [] } };
    expect(livingOver({ runs: [both, later], decisions: {}, list }).pairs.get(pair)).toMatchObject({ run: 'dry-2', on: [a, b] });
  });

  it('PLANTED: a row whose run read another buyer than the list names is not taken', () => {
    const item = items.find((i) => i.buys !== 'together');
    const turned = { ...runWith(), pairRecords: world.run.pairRecords.map((r) => (r.id !== item.pair ? r : { ...r, row: { ...r.row, buys: r.row.buys === 'first' ? 'second' : 'first' } })) };
    expect(rowOf(makeWith({}, [turned]), item.pair)).toBe(undefined);
    expect(makeWith({}, [turned]).connections).toHaveLength(15);
    expect(livingOver({ runs: [turned], decisions: {}, list }).notRead).toEqual([{ run: 'dry-1', pair: item.pair, why: 'its run read another buyer than the list names' }]);
    // every row of the record names the buyer the list names
    for (const c of makeWith({}, [runWith()]).connections) expect(c.buys, idOf(c)).toBe(pairOfList(idOf(c)).uses);
  });

  it('PLANTED (the one reader\'s look of 31 Dec 2026, LA-4): what the design thread took out of a row with another buyer is held out of every later run', () => {
    const item = items.find((i) => i.buys !== 'together' && i.claims.length === 2);
    const { pair } = item;
    const [a, b] = linesOf(item);
    const turned = { ...runWith(), pairRecords: world.run.pairRecords.map((r) => (r.id !== pair ? r : { ...r, row: { ...r.row, buys: r.row.buys === 'first' ? 'second' : 'first' } })) };
    // a later run finds the very same source for the pair (the same link and quote) and reads the list's own buyer
    const again = { name: 'dry-2', pairRecords: [structuredClone(world.run.pairRecords.find((r) => r.id === pair))], placeRecords: [], score: { planted: { ok: true }, rows: [{ pair, out: false, claimsOut: [] }], companies: [] } };
    // the control: with no answer the first run's row is not taken, and the later run's is, on both its maps
    expect(rowOf(makeWith({}, [turned, again]), pair)).toMatchObject({ url: item.url, fact: item.fact, on: [a, b] });
    expect(makeWith({}, [turned, again]).connections).toHaveLength(16);
    // the design thread takes the pair out under the first run: the source is held out, so the later run's row of it is out too
    const out = makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [turned, again]);
    expect(rowOf(out, pair)).toBe(undefined);
    expect(out.connections).toHaveLength(15);
    // a map it takes off that source under the first run stays off in the later run
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropMaps: { [pair]: [a] } } } }, [turned, again]), pair).on).toEqual([b]);
    // both its maps taken off is the pair taken out
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropMaps: { [pair]: [a, b] } } } }, [turned, again]), pair)).toBe(undefined);
    // and the first run's own row is still told as not taken for its buyer where the design thread took nothing out
    expect(livingOver({ runs: [turned, again], decisions: {}, list }).notRead).toEqual([{ run: 'dry-1', pair, why: 'its run read another buyer than the list names' }]);
  });

  it('PLANTED: a link changed in the answer is the row\'s link in the record, and the record\'s checks are run on it', () => {
    const { pair } = items[0];
    const old = world.run.pairRecords.find((r) => r.id === pair).row.url;
    const filing = 'https://made-up-times.example/filings/the-page-itself.htm';
    const answer = { rows: { 'dry-1': { link: { [pair]: filing } } } };
    const record = makeWith(answer);
    expect(rowOf(record, pair).url).toBe(filing);
    expect(filing).not.toBe(old);
    expect(record.connections.filter((c) => c.url === filing)).toHaveLength(1);
    expect(rowOf(record, items[1].pair).url).toBe(items[1].url);
    expect(livingOver({ runs: [runWith()], decisions: answer, list }).pairs.get(pair).url).toBe(filing);
    expect(failsOf(record)).toEqual([]);
    // the source's short name is held to the title and the NEW link's site: a name that stood on the old site alone is refused there
    const named = structuredClone(record);
    Object.assign(rowOf(named, pair), { source: 'Made Up Times', title: 'A made-up deal', url: 'https://sample-filings.example/a.htm' });
    expect(failsOf(named)).toEqual(expect.arrayContaining([expect.stringMatching(/^source_word_nowhere:/)]));
    // a changed link under a run whose row is a spare changes nothing in the file
    const again = { name: 'dry-2', pairRecords: [structuredClone(world.run.pairRecords.find((r) => r.id === pair))], placeRecords: [], score: { planted: { ok: true }, rows: [{ pair, out: false, claimsOut: [] }], companies: [] } };
    expect(rowOf(makeWith({ rows: { 'dry-2': { link: { [pair]: filing } } } }, [runWith(), again]), pair).url).toBe(old);
    // PLANTED (the one reader's look of 31 Dec 2026, LA-6): a changed link to a site that is never a source is refused,
    // as a result from that site is dropped: a tip page, a site the design thread left out, a social site, a forum's folder
    for (const never of ['https://seekingalpha.com/article/1-a-made-up-page', 'https://d1a2b3c4made.cloudfront.net/a-made-up-page.pdf', 'https://www.reddit.com/r/made-up/comments/1', 'https://made-up-times.example/forum/thread-9']) {
      expect(() => makeWith({ rows: { 'dry-1': { link: { [pair]: never } } } }), never).toThrow(/the link the answer gives .+ is from a site that is never a source \(/);
    }
    expect(() => makeWith({ rows: { 'dry-1': { link: { [pair]: 'http://made-up-times.example/filings/the-page-itself.htm' } } } })).toThrow(/is no https link/);
  });

  it('PLANTED: the record keeps the names a row\'s fact took from another extract of the same result, and holds the fact to them', () => {
    const { pair } = items[0];
    const second = 'A second made-up extract says that the sample parts are shipped from a made-up plant.';
    const withOther = { ...runWith(), pairRecords: world.run.pairRecords.map((r) => {
      if (r.id !== pair) return r;
      const page = structuredClone(r);
      page.results[0].extracts.push(second);
      page.row.fact = 'Made Up Co buys sample parts shipped from a Plant.';
      return page;
    }) };
    expect(seenOf(withOther.pairRecords.find((r) => r.id === pair))).toEqual(['Plant']);
    expect(seenOf(world.run.pairRecords.find((r) => r.id === pair))).toEqual([]);
    const record = makeWith({}, [withOther]);
    expect(rowOf(record, pair).seen).toEqual(['Plant']);
    expect(record.connections.filter((c) => Object.hasOwn(c, 'seen'))).toHaveLength(1);
    expect(failsOf(record)).toEqual([]);
    // without that word the record's own check refuses the fact: the record keeps no extract to read the name in
    const without = structuredClone(record);
    delete rowOf(without, pair).seen;
    expect(failsOf(without)).toEqual([`fact_name_not_in_source:Plant:${pair}`]);
    // the list is the row's own names alone: no word the fact and the source's name do not hold, no text, nothing empty
    for (const seen of [['Elsewhere'], ['Plant', 'Elsewhere'], ['a made-up plant'], [], 'Plant', [7], [null]]) {
      const bad = structuredClone(record);
      rowOf(bad, pair).seen = seen;
      expect(failsOf(bad), JSON.stringify(seen)).toEqual([`seen_is_no_list_of_the_row_s_own_names:${pair}`]);
    }
    // the record holds the one word, and not the extract it stood in
    expect(recordTextOf(record)).not.toContain('second made-up extract');
    expect(recordTextOf(record)).not.toContain('shipped from a made-up plant');
  });

  it('PLANTED: a group holds four rows: the first four that live, in the list\'s order; a pair cut from one map stays on the other', async () => {
    const copper = placeOfList('copper');
    const between = (a, b) => pairsOf(list.places).find((p) => (p.first === a && p.second === b) || (p.first === b && p.second === a));
    const lookedUp = copper.boughtBy.map((to) => between('copper', to)).filter((p) => p.ask);
    expect(copper.boughtBy.length).toBeGreaterThan(GROUP_MAX);
    expect(lookedUp.length).toBeGreaterThan(GROUP_MAX);
    const crowd = await dryRunForTests({ pairIds: lookedUp.map((p) => p.id), placeIds: ['copper'] });
    made.push(crowd.parent);
    const run = { name: 'dry-1', pairRecords: crowd.run.pairRecords, placeRecords: crowd.run.placeRecords, score: { planted: { ok: true }, rows: lookedUp.map((p) => ({ pair: p.id, readers: [{ no: [], claims: [] }, { no: [], claims: [] }], out: false, claimsOut: [], disagree: false })), companies: [] } };
    const onCopper = (record) => record.connections.filter((c) => c.on.some((o) => o.place === 'copper' && o.group === 'boughtBy')).map(idOf).sort();
    const idsOf = (pairs) => pairs.map((p) => p.id).sort();
    const record = recordOf({ readOn: TEST_TODAY, list, runs: [run] });
    expect(onCopper(record)).toEqual(idsOf(lookedUp.slice(0, GROUP_MAX)));
    // every pair is still in the record: the ones cut from copper's map stand on the other place's
    expect(record.connections).toHaveLength(lookedUp.length);
    for (const p of lookedUp.slice(GROUP_MAX)) {
      expect(rowOf(record, p.id).on).toHaveLength(1);
      expect(rowOf(record, p.id).on[0].place).not.toBe('copper');
    }
    for (const p of lookedUp.slice(0, GROUP_MAX)) expect(rowOf(record, p.id).on).toHaveLength(2);
    expect(failsOf(record)).toEqual([]);
    // each cut is named, for the command and the sheet
    const over = livingOver({ runs: [run], decisions: {}, list });
    expect(over.cut).toEqual(lookedUp.slice(GROUP_MAX).map((p) => ({ pair: p.id, place: 'copper', group: 'boughtBy' })));
    expect(cutLineOf(over.cut[0])).toBe(`${lookedUp[GROUP_MAX].id} is cut from the map copper.boughtBy: the group holds 4 living rows that the list names before it`);
    const notes = [];
    recordOf({ readOn: TEST_TODAY, list, runs: [run], onNote: (line) => notes.push(line) });
    expect(notes).toEqual(over.cut.map(cutLineOf));
    // the first of them taken out by the design thread: the fifth comes in
    const [firstPair] = lookedUp;
    const without = recordOf({ readOn: TEST_TODAY, list, runs: [run], decisions: { rows: { 'dry-1': { dropPairs: [firstPair.id] } } } });
    expect(onCopper(without)).toEqual(idsOf(lookedUp.slice(1, GROUP_MAX + 1)));
    // taken off copper's map alone, it takes no room there, and stays on its other map
    const offMap = recordOf({ readOn: TEST_TODAY, list, runs: [run], decisions: { rows: { 'dry-1': { dropMaps: { [firstPair.id]: [{ place: 'copper', group: 'boughtBy' }] } } } } });
    expect(onCopper(offMap)).toEqual(idsOf(lookedUp.slice(1, GROUP_MAX + 1)));
    expect(rowOf(offMap, firstPair.id).on).toHaveLength(1);
    // a pair to a place that is left out is in no file, and takes no room
    const otherPlace = firstPair.first === 'copper' ? firstPair.second : firstPair.first;
    const placeOut = recordOf({ readOn: TEST_TODAY, list, runs: [run], decisions: { dropPlaces: [otherPlace] } });
    expect(onCopper(placeOut)).toEqual(idsOf(lookedUp.slice(1, GROUP_MAX + 1)));
    expect(failsOf(placeOut)).toEqual([]);
    // a reader took the second one out: the fifth comes in, in its place
    const refused = { ...run, score: { ...run.score, rows: run.score.rows.map((r) => (r.pair === lookedUp[1].id ? { ...r, readers: [{ no: ['q2'], claims: [] }, { no: [], claims: [] }], out: true } : r)) } };
    expect(onCopper(recordOf({ readOn: TEST_TODAY, list, runs: [refused] }))).toEqual(idsOf([lookedUp[0], ...lookedUp.slice(2, GROUP_MAX + 1)]));
  });
});

describe('the list of 31 Dec 2026: a run\'s folder read under the list of today, and the links a later run leaves out', () => {
  it('reads the pages of the pairs and places the list holds, names the pages of pairs it no longer has, and refuses a folder that does not hold what its summary counts', async () => {
    const own = await dryRunForTests({ pairs: 4, placeIds: ['water'] });
    made.push(own.parent);
    const run = loadRunOver(own.out.dir, list);
    expect(run.pairRecords).toHaveLength(4);
    expect(run.placeRecords.map((p) => p.id)).toEqual(['water']);
    expect(run.gonePairs).toEqual([]);
    expect(run.summary.name).toBe('dry-1');
    // a run made under an earlier list: a page of a pair the list left out, counted by its summary
    const [gone] = list.leftOut;
    const summaryFile = path.join(own.out.dir, 'summary.json');
    const summary = JSON.parse(readFileSync(summaryFile, 'utf8'));
    writeFileSync(path.join(own.out.dir, 'pairs', `${gone}.json`), JSON.stringify({ ...run.pairRecords[0], id: gone }));
    expect(() => loadRunOver(own.out.dir, list)).toThrow(/does not hold the pages its summary counts/);
    writeFileSync(summaryFile, JSON.stringify({ ...summary, pairs: { ...summary.pairs, run: 5 } }));
    const earlier = loadRunOver(own.out.dir, list);
    expect(earlier.gonePairs).toEqual([gone]);
    expect(earlier.pairRecords).toHaveLength(4);
    expect(earlier.pairRecords.some((r) => r.id === gone)).toBe(false);
    // the record made from it holds no row of that pair, and the command says how many pages it did not read
    mkdirSync(path.join(own.out.dir, 'readers'), { recursive: true });
    writeFileSync(summaryFile, JSON.stringify({ ...summary, mode: 'real', pairs: { ...summary.pairs, run: 5 } }));
    writeFileSync(path.join(own.out.dir, 'readers', 'score.json'), JSON.stringify({ planted: { ok: true }, rows: [...earlier.pairRecords.map((r) => r.id), gone].map((pair) => ({ pair, readers: [{ no: [], claims: [] }, { no: [], claims: [] }], out: false, claimsOut: [], disagree: false })), companies: [] }));
    const file = path.join(own.parent, 'record.json');
    const lines = [];
    expect(await main(['--write', own.out.dir], { log: (l) => lines.push(l), file, onLists })).toBe(0);
    expect(lines[0]).toBe('connections record: dry-1 holds pages of 1 pairs the list no longer has; they are not read');
    expect(readRecord(file).connections).toHaveLength(4);
    expect(readRecord(file).connections.some((c) => idOf(c) === gone)).toBe(false);
  });

  it('PLANTED: writes a link as its site and its path, so that the same page under another spelling of its address is the same page', () => {
    expect(linkKeyOf('https://www.Made-Up-Times.example/deals/abc/?utm=1#part')).toBe('made-up-times.example/deals/abc');
    expect(linkKeyOf('https://made-up-times.example/deals/abc')).toBe('made-up-times.example/deals/abc');
    expect(linkKeyOf('http://made-up-times.example/deals/abc///')).toBe('made-up-times.example/deals/abc');
    expect(linkKeyOf('https://made-up-times.example/')).toBe('made-up-times.example');
    expect(linkKeyOf('https://made-up-times.example/deals/abcd')).not.toBe(linkKeyOf('https://made-up-times.example/deals/abc'));
    expect(linkKeyOf('https://other.example/deals/abc')).not.toBe(linkKeyOf('https://made-up-times.example/deals/abc'));
    for (const none of ['', 'no link', null, undefined, 7]) expect(linkKeyOf(none), String(none)).toBe(null);
  });

  it('PLANTED: names, by pair, the link of every row a reader refused on question 1 or 5, and of no other row', async () => {
    const own = await dryRunForTests({ pairs: 6, placeIds: ['water'] });
    made.push(own.parent);
    const ids = own.run.pairRecords.map((r) => r.id);
    const urlOf = (id) => own.run.pairRecords.find((r) => r.id === id).row.url;
    const verdicts = { [ids[0]]: ['q1'], [ids[1]]: ['q5'], [ids[2]]: ['q2'], [ids[3]]: ['q3', 'q3b'], [ids[4]]: ['q4'] };
    mkdirSync(path.join(own.out.dir, 'readers'), { recursive: true });
    const scoreFile = path.join(own.out.dir, 'readers', 'score.json');
    const rows = ids.map((pair) => ({ pair, readers: [{ no: verdicts[pair] ?? [], claims: [] }, { no: [], claims: [] }], out: Boolean(verdicts[pair]), claimsOut: [], disagree: Boolean(verdicts[pair]) }));
    writeFileSync(scoreFile, JSON.stringify({ planted: { ok: true }, rows, companies: [] }));
    expect(refusedLinksOf(own.out.dir, list)).toEqual({ [ids[0]]: [linkKeyOf(urlOf(ids[0]))], [ids[1]]: [linkKeyOf(urlOf(ids[1]))] });
    // a row the score does not name was not passed: its link is held out too (the stricter reading)
    writeFileSync(scoreFile, JSON.stringify({ planted: { ok: true }, rows: rows.slice(1), companies: [] }));
    expect(Object.keys(refusedLinksOf(own.out.dir, list)).sort()).toEqual([ids[0], ids[1]].sort());
    writeFileSync(scoreFile, JSON.stringify({ planted: { ok: true }, rows: rows.slice(2), companies: [] }));
    expect(Object.keys(refusedLinksOf(own.out.dir, list)).sort()).toEqual([ids[0], ids[1]].sort());
    // with no score the folder gives no answer: the run stops, and never goes on as if nothing had been refused
    rmSync(scoreFile);
    expect(() => refusedLinksOf(own.out.dir, list)).toThrow();
  });

  it('PLANTED: never reads the folder run-1: neither for the links a run leaves out, nor for the record', async () => {
    const parent = mkdtempSync(path.join(os.tmpdir(), 'cn-record-test-'));
    made.push(parent);
    const trial = path.join(parent, 'run-1');
    expect(() => refusedLinksOf(trial, list)).toThrow(/the folder run-1 is the trial run's and is never read/);
    expect(() => refusedLinksOf(`${trial}${path.sep}`, list)).toThrow(/the folder run-1 is the trial run's and is never read/);
    const file = path.join(parent, 'record.json');
    const lines = [];
    expect(await main(['--write', trial], { log: (l) => lines.push(l), file, onLists })).toBe(1);
    expect(lines).toEqual(['connections record: the folder run-1 is the trial run\'s; the record is made from no row of it']);
    expect(await main(['--write', path.join(parent, 'run-1b'), trial], { log: (l) => lines.push(l), file, onLists })).toBe(1);
    expect(existsSync(file)).toBe(false);
    // however the folder is spelt (the one reader's look of 31 Dec 2026, LA-2): Windows opens each of these as run-1
    for (const spelt of ['Run-1', 'RUN-1', 'run-1.', 'run-1..', 'rUn-1. ']) {
      expect(() => refusedLinksOf(path.join(parent, spelt), list), spelt).toThrow(/the folder run-1 is the trial run's and is never read/);
      const told = [];
      expect(await main(['--write', path.join(parent, spelt)], { log: (l) => told.push(l), file, onLists }), spelt).toBe(1);
      expect(told, spelt).toEqual(['connections record: the folder run-1 is the trial run\'s; the record is made from no row of it']);
    }
    expect([isTrialFolder('run-1'), isTrialFolder('run-1b'), isTrialFolder('run-10'), isTrialFolder('xrun-1'), isTrialFolder('run-1-b')]).toEqual([true, false, false, false, false]);
    // the control: a folder of another name is not refused as the trial run's (it is not there, and that is said in other words)
    let other = '';
    try { refusedLinksOf(path.join(parent, 'run-1b'), list); } catch (err) { other = String(err?.message ?? err); }
    expect(other).not.toBe('');
    expect(other).not.toMatch(/trial run/);
    // the folder was never made: nothing was read in it, and nothing written
    expect(existsSync(trial)).toBe(false);
  });
});

describe('a second reading (the plan thread\'s page of 31 Dec 2026, 4:41 PM): rows', () => {
  const ALL = ['q1', 'q2', 'q3', 'q3b', 'q4', 'q5'];
  let one; // a row the record holds on both its maps when nobody says no
  let id;
  let outByQ2; // the run with reader 2's "no" to question 2 for that pair: its readers took the row out, and not its source
  let outByQ1; // the same with a "no" to question 1: a "no" to the source
  beforeAll(() => {
    one = make().connections.find((c) => c.on.length === 2);
    id = idOf(one);
    outByQ2 = runWith(scoreWith({ no2: (key) => ({ [idOfPair(key, id)]: ['q2'] }) }));
    outByQ1 = runWith(scoreWith({ no2: (key) => ({ [idOfPair(key, id)]: ['q1'] }) }));
  });
  const idsOf = (record) => record.connections.map(idOf);
  /** One fresh reader's answers to a row read a second time: yes to everything, or "no" where named (q3: the run's first map line; q3b: its second). */
  const freshRow = (pairId, no = []) => {
    const lines = world.run.pairRecords.find((r) => r.id === pairId).maps.filter((m) => m.fits);
    return { ...Object.fromEntries(['q1', 'q2', 'q4', 'q5'].map((q) => [q, no.includes(q) ? 'no' : 'yes'])), maps: lines.map((m, n) => ({ place: m.place, group: m.group, q3: no.includes(n === 0 ? 'q3' : 'q3b') ? 'no' : 'yes' })) };
  };
  const secondOf = (pairId, { needs = 1, a = [], b = [], say = pairOfList(pairId).say } = {}) => ({ say, needs, readers: [freshRow(pairId, a), freshRow(pairId, b)] });
  const CHECK = { rows: { planted: 12, refused: [12, 10], passedBoth: 0 } };
  const withSecond = (again, more = {}, check = CHECK) => ({ rows: { 'dry-1': { again, ...more } }, ...(check ? { againChecks: { 'dry-1': check } } : {}) });
  const lives = (second, run = outByQ2) => idsOf(makeWith(withSecond({ [id]: second }), [run])).includes(id);

  it('PLANTED: a row the run\'s readers took out lives on the fresh readers\' yes to everything: reader A\'s where it needs one, both readers\' where it needs two', () => {
    expect(idsOf(makeWith({}, [outByQ2]))).not.toContain(id);
    expect(lives(secondOf(id))).toBe(true);
    // it needs reader A alone: reader B's "no" to everything does not count
    expect(lives(secondOf(id, { b: ALL }))).toBe(true);
    // one "no" from reader A, to any question or to one map line alone, and the row stays out
    for (const q of ALL) expect(lives(secondOf(id, { a: [q] })), q).toBe(false);
    // it needs both: one "no" from either reader leaves it out
    expect(lives(secondOf(id, { needs: 2 }))).toBe(true);
    for (const q of ALL) {
      expect(lives(secondOf(id, { needs: 2, a: [q] })), `A ${q}`).toBe(false);
      expect(lives(secondOf(id, { needs: 2, b: [q] })), `B ${q}`).toBe(false);
    }
    // the row is the run's own, whole: the list's sentence, the run's fact, quote, source and link, on both its maps
    const record = makeWith(withSecond({ [id]: secondOf(id) }), [outByQ2]);
    expect(record.connections.find((c) => idOf(c) === id)).toEqual(one);
    expect(failsOf(record)).toEqual([]);
    // and every other row is as it was
    expect(record.connections.filter((c) => idOf(c) !== id)).toEqual(makeWith({}, [outByQ2]).connections);
    // what the reading was is told, each reader's "no" by its question
    const told = livingOver({ runs: [outByQ2], decisions: withSecond({ [id]: secondOf(id, { needs: 2, a: ['q3b'], b: ['q1', 'q5'] }) }), list }).again;
    expect(told).toEqual([{ run: 'dry-1', pair: id, needs: 2, no: [['q3b'], ['q1', 'q5']], lives: false }]);
  });

  it('PLANTED: the run\'s readers\' "no" to the source does not hold out a row that lives on its second reading; a second reading that leaves it out counts like the run\'s own', () => {
    const later = (run) => ({ ...run, name: 'dry-2' });
    // reader 2 of the run said no to question 1 (the source). The second reading passes the row: it lives
    expect(lives(secondOf(id), outByQ1)).toBe(true);
    // without a second reading that "no" holds the source out of a later run that finds it again and passes it
    expect(idsOf(makeWith({}, [outByQ1, later(runWith())]))).not.toContain(id);
    // the run's readers refused the sentence alone, so the source counts afresh in a later run ...
    expect(idsOf(makeWith({}, [outByQ2, later(runWith())]))).toContain(id);
    // ... until the fresh reader whose answer counts says no to the source itself (question 1 or 5)
    for (const q of HOLD_OUT_QUESTIONS) expect(idsOf(makeWith(withSecond({ [id]: secondOf(id, { a: [q] }) }), [outByQ2, later(runWith())])), q).not.toContain(id);
    // a "no" to the sentence or to a map line is no "no" to the source
    for (const q of ['q2', 'q3', 'q4']) expect(idsOf(makeWith(withSecond({ [id]: secondOf(id, { a: [q] }) }), [outByQ2, later(runWith())])), q).toContain(id);
    // nor is the "no" of reader B, where the row needs reader A alone
    expect(idsOf(makeWith(withSecond({ [id]: secondOf(id, { a: ['q2'], b: ['q1'] }) }), [outByQ2, later(runWith())]))).toContain(id);
    expect(idsOf(makeWith(withSecond({ [id]: secondOf(id, { needs: 2, a: ['q2'], b: ['q1'] }) }), [outByQ2, later(runWith())]))).not.toContain(id);
    // a "no" to the same source in ANOTHER run holds out a row that lives on its second reading
    const refusedLater = { ...outByQ1, name: 'dry-2' };
    expect(idsOf(makeWith(withSecond({ [id]: secondOf(id) }), [outByQ2, refusedLater]))).not.toContain(id);
  });

  it('PLANTED: a row that lives on its second reading is that run\'s row: the design thread can take it out, take it off one map or change its link, and an earlier run\'s row comes first', () => {
    const again = { [id]: secondOf(id) };
    expect(idsOf(makeWith(withSecond(again, { dropPairs: [id] }), [outByQ2]))).not.toContain(id);
    const offOne = makeWith(withSecond(again, { dropMaps: { [id]: [one.on[0]] } }), [outByQ2]).connections.find((c) => idOf(c) === id);
    expect(offOne.on).toEqual([one.on[1]]);
    const link = 'https://made-up-filings.example/the-page-itself';
    expect(makeWith(withSecond(again, { link: { [id]: link } }), [outByQ2]).connections.find((c) => idOf(c) === id).url).toBe(link);
    // taken out by the design thread, its source is held out of a later run too
    expect(idsOf(makeWith(withSecond(again, { dropPairs: [id] }), [outByQ2, { ...runWith(), name: 'dry-2' }]))).not.toContain(id);
    // an earlier run's living row for the pair comes first: the row read a second time is a spare
    const over = livingOver({ runs: [{ ...runWith(), name: 'dry-0' }, outByQ2], decisions: withSecond(again), list });
    expect(over.pairs.get(id).run).toBe('dry-0');
    expect(over.pairs.get(id)).not.toHaveProperty('again');
    expect(over.spares).toContainEqual({ run: 'dry-1', pair: id, from: 'dry-0' });
    // alone, it is marked as a row read a second time
    expect(livingOver({ runs: [outByQ2], decisions: withSecond(again), list }).pairs.get(id)).toMatchObject({ run: 'dry-1', again: true });
    // a row that stays out after its second reading has no living row: the design thread cannot name it
    expect(() => makeWith(withSecond({ [id]: secondOf(id, { a: ['q2'] }) }, { dropPairs: [id] }), [outByQ2])).toThrow(/has no living row in that run/);
  });

  it('PLANTED: an answer brings a second reading only for a row the run\'s readers took out, of the list\'s sentence of today, whole', () => {
    const bad = (again, more = {}, run = outByQ2) => () => makeWith(withSecond(again, more), [run]);
    // a row the run's own readers passed is not read again
    expect(bad({ [id]: secondOf(id) }, {}, runWith())).toThrow(/which that run's own readers passed; what they passed is not read again/);
    // nor a pair code let no row through for, nor one the list does not hold
    const unrun = pairsOf(list.places).find((p) => !world.run.pairRecords.some((r) => r.id === p.id));
    expect(() => makeWith(withSecond({ [unrun.id]: { say: unrun.say, needs: 1, readers: [freshRow(id), freshRow(id)].map((r) => ({ ...r, maps: unrun.rows.map(({ place, group }) => ({ place, group, q3: 'yes' })) })) } }), [outByQ2])).toThrow(/code let no row of that pair through in that run/);
    expect(bad({ 'no-such__pair': secondOf(id) })).toThrow(/which is no pair of the list/);
    // the sentence that was read is carried, and it is the list's of today
    expect(bad({ [id]: secondOf(id, { say: EARLIER_SAY }) })).toThrow(/was of a sentence that is not the list's sentence of today/);
    expect(bad({ [id]: { ...secondOf(id), say: undefined } })).toThrow(/does not carry the sentence that was read/);
    // how many readers it needs, and two readers' answers, each written out
    for (const needs of [0, 3, '1', undefined]) expect(bad({ [id]: { ...secondOf(id), needs } }), String(needs)).toThrow(/does not say how many fresh readers' yes the row needs/);
    expect(bad({ [id]: { ...secondOf(id), readers: [freshRow(id)] } })).toThrow(/does not bring two readers' answers/);
    for (const q of ['q1', 'q2', 'q4', 'q5']) {
      const rest = Object.fromEntries(Object.entries(freshRow(id)).filter(([k]) => k !== q));
      expect(bad({ [id]: { ...secondOf(id), readers: [rest, freshRow(id)] } }), q).toThrow(/without a written "yes" or "no"/);
      expect(bad({ [id]: { ...secondOf(id), readers: [freshRow(id), { ...freshRow(id), [q]: 'maybe' }] } }), q).toThrow(/without a written "yes" or "no"/);
    }
    // question 3 once for each map line the run put the row on: not one line alone, not a line twice, not a map of another pair
    const oneLine = { ...freshRow(id), maps: freshRow(id).maps.slice(0, 1) };
    expect(bad({ [id]: { ...secondOf(id), readers: [oneLine, freshRow(id)] } })).toThrow(/reader A of the second reading of .* did not answer question 3 for each map line/);
    expect(bad({ [id]: { ...secondOf(id), readers: [freshRow(id), oneLine] } })).toThrow(/reader B of the second reading of .* did not answer question 3 for each map line/);
    const twice = { ...freshRow(id), maps: [freshRow(id).maps[0], freshRow(id).maps[0]] };
    expect(bad({ [id]: { ...secondOf(id), readers: [twice, freshRow(id)] } })).toThrow(/twice for one reader/);
    const other = { ...freshRow(id), maps: [{ place: 'no-such-place', group: 'needs', q3: 'yes' }, freshRow(id).maps[1]] };
    expect(bad({ [id]: { ...secondOf(id), readers: [other, freshRow(id)] } })).toThrow(/which is no map that pair stands on/);
    expect(bad({ [id]: { ...secondOf(id), extra: true } })).toThrow(/is no object of say, needs and readers alone/);
    // nothing else stands in a reader's answers: the pack's own "q3" beside the map lines would be an answer nobody counts
    for (const extra of [{ q3: 'no' }, { q3b: 'no' }, { note: 'x' }]) {
      expect(bad({ [id]: { ...secondOf(id), readers: [{ ...freshRow(id), ...extra }, freshRow(id)] } }), JSON.stringify(extra)).toThrow(/or with something else in its answers/);
      expect(bad({ [id]: { ...secondOf(id), readers: [freshRow(id), { ...freshRow(id), ...extra }] } }), JSON.stringify(extra)).toThrow(/or with something else in its answers/);
    }
    const lineWithMore = { ...freshRow(id), maps: freshRow(id).maps.map((m, n) => (n === 0 ? { ...m, q3b: 'no' } : m)) };
    expect(bad({ [id]: { ...secondOf(id), readers: [lineWithMore, freshRow(id)] } })).toThrow(/or with something else in its answers/);
    // one fresh reader's answers for the sentence or a map line do not stand beside a second reading of the whole row
    expect(bad({ [id]: secondOf(id) }, { say: { [id]: freshSay(id, { q2: 'yes', q4: 'yes' }) } })).toThrow(/beside a second reading of the whole row/);
    expect(bad({ [id]: secondOf(id, { a: ['q2'] }) }, { maps: { [id]: [{ ...one.on[0], reader: { q3: 'yes' } }] } })).toThrow(/beside a second reading of the whole row/);
    expect(() => makeWith({ rows: { 'dry-1': { again: [] } } }, [outByQ2])).toThrow(/parts of the wrong form/);
  });

  it('PLANTED: the record takes no second reading whose fresh readers did not pass their own check, or whose check the answer does not bring', () => {
    const again = { [id]: secondOf(id) };
    expect(idsOf(makeWith(withSecond(again), [outByQ2]))).toContain(id);
    expect(() => makeWith(withSecond(again, {}, null), [outByQ2])).toThrow(/have not passed their own check on what was planted, or the answer does not bring it/);
    for (const rows of [{ planted: 12, refused: [9, 12], passedBoth: 0 }, { planted: 12, refused: [12, 9], passedBoth: 0 }, { planted: 12, refused: [11, 11], passedBoth: 1 }, { planted: 11, refused: [11, 11], passedBoth: 0 }]) {
      expect(rowsAgainCheckOk(rows)).toBe(false);
      expect(() => makeWith(withSecond(again, {}, { rows }), [outByQ2]), JSON.stringify(rows)).toThrow(/have not passed their own check/);
      // nothing at all is made from readers that do not count: not what lives over the runs either, which a sheet is made from
      expect(() => livingOver({ runs: [outByQ2], decisions: withSecond(again, {}, { rows }), list }), JSON.stringify(rows)).toThrow(/a reader that does not pass does not count, and nothing of that reading is taken/);
    }
    expect(() => livingOver({ runs: [outByQ2], decisions: withSecond(again, {}, null), list })).toThrow(/or the answer does not bring it/);
    // the check of the companies' reader does not stand in for the rows' readers'
    expect(() => livingOver({ runs: [outByQ2], decisions: withSecond(again, {}, { companies: { planted: 4, refused: 4, passed: 0 } }), list })).toThrow(/have not passed their own check/);
    expect(rowsAgainCheckOk({ planted: 12, refused: [10, 10], passedBoth: 0 })).toBe(true);
    // a check that is passed is told as the answer brings it; one for a run of which nothing was read a second time is told nowhere
    expect(livingOver({ runs: [outByQ2], decisions: withSecond(again), list }).secondChecks).toEqual([{ run: 'dry-1', rowsRead: 1, companiesRead: 0, linesRead: 0, linesPassed: 0, rows: CHECK.rows, companies: null, lines: null }]);
    expect(livingOver({ runs: [outByQ2], decisions: { againChecks: { 'dry-1': CHECK } }, list }).secondChecks).toEqual([]);
    // counts that cannot stand together, or with something else beside them, are no check
    for (const rows of [{ planted: 12, refused: [99, 99], passedBoth: 0 }, { planted: 12, refused: [12, 12], passedBoth: 1 }, { planted: 12, refused: [12, 10], passedBoth: 3 }, { planted: 12, refused: [12, 10], passedBoth: 0, more: 1 }]) {
      expect(() => makeWith(withSecond(again, {}, { rows }), [outByQ2]), JSON.stringify(rows)).toThrow(/has the wrong form/);
    }
    // a check of the wrong form, or for a run that is none of the runs, is refused whole
    expect(() => makeWith(withSecond(again, {}, { rows: { planted: 12, refused: [12], passedBoth: 0 } }), [outByQ2])).toThrow(/own check the answer brings for the run "dry-1" has the wrong form/);
    expect(() => makeWith(withSecond(again, {}, { rows: CHECK.rows, more: 1 }), [outByQ2])).toThrow(/has the wrong form/);
    expect(() => makeWith({ ...withSecond(again), againChecks: { 'dry-9': CHECK } }, [outByQ2])).toThrow(/names the run "dry-9", which is none of the runs given/);
    // the numbers are the readers' tool's own, and the companies' are the pack's
    expect(AGAIN_NEEDS).toEqual([1, 2]);
    expect(AGAIN_ROWS_PLANTED).toBe(PLANT_KINDS.length * PLANT_EACH);
    expect(AGAIN_ROWS_MIN_REFUSED).toBe(PLANT_MIN_REFUSED);
    expect(AGAIN_COMPANIES_PLANTED).toBe(COMPANY_PLANTS);
    expect(AGAIN_COMPANIES_MAX_PASSED).toBe(COMPANY_PLANT_MAX_PASSED);
  });
});

describe('a second reading (the plan thread\'s page of 31 Dec 2026, 4:41 PM): companies', () => {
  const place = 'building-crews';
  const EARLIER_LINE = 'Builds made-up lines the earlier way.';
  const CHECK = { companies: { planted: 4, refused: 3, passed: 1 } };
  let symbol; // a smaller company of the place that the record holds when nobody says no
  let line; // the list's line for it
  let refusedHere; // the run with reader 1's "no" to it
  let earlier; // an earlier run that read it with another line, and whose two readers passed it
  beforeAll(() => {
    symbol = make().companies.find((c) => c.place === place).smaller[0].symbol;
    line = evenShown(placeOfList(place).does[symbol]);
    refusedHere = runWith(scoreWith({ no1: (key) => ({ [idOfCompany(key, place, symbol)]: ['c1'] }) }));
    const run = runWith();
    earlier = { ...run, name: 'dry-0', placeRecords: run.placeRecords.map((p) => (p.id !== place ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== symbol ? c : { ...c, does: EARLIER_LINE })) })) };
  });
  const entryOf = (record) => record.companies.find((c) => c.place === place).smaller.find((c) => c.symbol === symbol);
  const second = (reader, does = line) => ({ companiesAgain: { 'dry-1': { [place]: { [symbol]: { does, reader } } } }, againChecks: { 'dry-1': CHECK } });
  const YES = { c1: 'yes', c2: 'yes' };

  it('PLANTED: a company both readers of an earlier run passed stays when a later run\'s readers say no, with the list\'s line on one fresh reader\'s yes to it, and the earlier run\'s line where not', () => {
    // read by the earlier run with another line, the later run takes it with the list's: alone, the later run's "no" would take it out
    expect(entryOf(makeWith({}, [refusedHere]))).toBeUndefined();
    // kept, with the earlier run's line and that run's name beside it: no fresh reader has passed the list's line
    const kept = makeWith({}, [earlier, refusedHere]);
    expect(entryOf(kept)).toEqual({ symbol, name: expect.any(String), does: EARLIER_LINE, lineFrom: 'dry-0' });
    expect(failsOf(kept)).toEqual([]);
    expect(livingOver({ runs: [earlier, refusedHere], decisions: {}, list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'belongs', keptBy: 'dry-0', lineFrom: 'dry-0', does: EARLIER_LINE });
    // one fresh reader says the list's line is true to the description: the list's line, whatever it said to the place's question
    for (const c1 of ['yes', 'no']) {
      const withList = makeWith(second({ c1, c2: 'yes' }), [earlier, refusedHere]);
      expect(entryOf(withList), c1).toEqual({ symbol, name: expect.any(String), does: line });
      expect(failsOf(withList)).toEqual([]);
    }
    // it says no to the line: the company stays in, with the earlier run's line
    for (const c1 of ['yes', 'no']) expect(entryOf(makeWith(second({ c1, c2: 'no' }), [earlier, refusedHere])), c1).toEqual({ symbol, name: expect.any(String), does: EARLIER_LINE, lineFrom: 'dry-0' });
    // every other company and every row is as without it
    const others = (record) => record.companies.map((c) => ({ ...c, smaller: c.smaller.filter((x) => x.symbol !== symbol) }));
    expect(others(kept)).toEqual(others(makeWith({}, [earlier, runWith()])));
    expect(kept.connections).toEqual(makeWith({}, [earlier, runWith()]).connections);
    // a company a later run's CODE left out stays too, on both readers' yes of the earlier run, with that run's line
    // (the plan thread's ruling of 1 Jan 2027; the other rows stand under "the last step" below)
    const leftOut = { ...refusedHere, placeRecords: refusedHere.placeRecords.map((p) => (p.id !== place ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== symbol ? c : { ...c, outcome: 'left_out', why: 'not_belonging', does: null })) })) };
    expect(entryOf(makeWith({}, [earlier, leftOut]))).toEqual({ symbol, name: expect.any(String), does: EARLIER_LINE, lineFrom: 'dry-0' });
    // nor has an earlier run whose own CODE left the company out passed it, even where its readers' score names it as passed
    const codeLeftOutBefore = { ...earlier, placeRecords: earlier.placeRecords.map((p) => (p.id !== place ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== symbol ? c : { ...c, outcome: 'left_out', why: 'not_belonging' })) })) };
    expect(codeLeftOutBefore.score.companies.find((c) => c.place === place && c.symbol === symbol)).toMatchObject({ out: false });
    expect(entryOf(makeWith({}, [codeLeftOutBefore, refusedHere]))).toBeUndefined();
    // the design thread's "no" takes a kept company out all the same
    expect(entryOf(makeWith({ dropCompanies: { [place]: [symbol] } }, [earlier, refusedHere]))).toBeUndefined();
  });

  it('PLANTED: a company no earlier run\'s readers both passed comes back on one fresh reader\'s yes to both questions, and stays out on one "no"', () => {
    const back = makeWith(second(YES), [refusedHere]);
    expect(entryOf(back)).toEqual({ symbol, name: expect.any(String), does: line });
    expect(failsOf(back)).toEqual([]);
    expect(livingOver({ runs: [refusedHere], decisions: second(YES), list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'belongs', readAgain: true, secondNo: [] });
    for (const reader of [{ c1: 'no', c2: 'yes' }, { c1: 'yes', c2: 'no' }, { c1: 'no', c2: 'no' }]) {
      expect(entryOf(makeWith(second(reader), [refusedHere])), JSON.stringify(reader)).toBeUndefined();
      expect(livingOver({ runs: [refusedHere], decisions: second(reader), list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'left_out', why: 'a_reader_said_no', secondNo: ['c1', 'c2'].filter((q) => reader[q] === 'no') });
    }
    // an earlier run in which a reader said no too has not passed it: the fresh reader's yes is what brings it back
    const refusedBefore = { ...refusedHere, name: 'dry-0' };
    expect(entryOf(makeWith({}, [refusedBefore, refusedHere]))).toBeUndefined();
    expect(entryOf(makeWith(second(YES), [refusedBefore, refusedHere]))).toEqual({ symbol, name: expect.any(String), does: line });
  });

  it('PLANTED: an answer brings a second reading only of a company that run\'s readers took out, of the list\'s line of today, with its own check passed', () => {
    // the run's readers passed it: nothing to read again
    expect(() => makeWith(second(YES), [runWith()])).toThrow(/that run's readers did not take that company out of that place/);
    // a line that is not the list's of today
    expect(() => makeWith(second(YES, EARLIER_LINE), [refusedHere])).toThrow(/was of a line that is not the list's line of today/);
    // a form that does not carry the line and both answers, written out
    for (const entry of [{ reader: YES }, { does: line }, { does: line, reader: { c1: 'yes' } }, { does: line, reader: { c1: 'yes', c2: 'maybe' } }, { does: line, reader: YES, more: 1 }, { does: line, reader: { ...YES, c3: 'no' } }]) {
      expect(() => makeWith({ companiesAgain: { 'dry-1': { [place]: { [symbol]: entry } } }, againChecks: { 'dry-1': CHECK } }, [refusedHere]), JSON.stringify(entry)).toThrow(/does not carry the line that was read \(does\) and one fresh reader's written "yes" or "no" to both questions/);
    }
    expect(() => makeWith({ companiesAgain: { 'dry-9': {} } }, [refusedHere])).toThrow(/names the run "dry-9", which is none of the runs given/);
    expect(() => makeWith({ companiesAgain: { 'dry-1': { 'no-such-place': {} } } }, [refusedHere])).toThrow(/which is no place of the list/);
    expect(() => makeWith({ companiesAgain: [] }, [refusedHere])).toThrow(/parts have the wrong form/);
    // its own check: four planted companies, one passed at most, the others refused with a "no" the reader wrote
    expect(() => makeWith({ ...second(YES), againChecks: {} }, [refusedHere])).toThrow(/have not passed their own check on what was planted, or the answer does not bring it/);
    for (const companies of [{ planted: 4, refused: 2, passed: 2 }, { planted: 4, refused: 2, passed: 1 }, { planted: 3, refused: 3, passed: 0 }]) {
      expect(companiesAgainCheckOk(companies)).toBe(false);
      expect(() => makeWith({ ...second(YES), againChecks: { 'dry-1': { companies } } }, [refusedHere]), JSON.stringify(companies)).toThrow(/have not passed their own check/);
      // nothing at all is made from a reader that does not count: not what lives over the runs either, which a sheet is made from
      expect(() => livingOver({ runs: [refusedHere], decisions: { ...second(YES), againChecks: { 'dry-1': { companies } } }, list }), JSON.stringify(companies)).toThrow(/a reader that does not pass does not count, and nothing of that reading is taken/);
    }
    expect(() => livingOver({ runs: [refusedHere], decisions: { ...second(YES), againChecks: {} }, list })).toThrow(/or the answer does not bring it/);
    // the check of the rows' readers does not stand in for the companies' reader's
    expect(() => livingOver({ runs: [refusedHere], decisions: { ...second(YES), againChecks: { 'dry-1': { rows: { planted: 12, refused: [12, 12], passedBoth: 0 } } } }, list })).toThrow(/have not passed their own check/);
    // more refused and passed than were planted, or something else beside the counts, is no check
    expect(companiesAgainCheckOk({ planted: 4, refused: 3, passed: 2 })).toBe(false);
    for (const companies of [{ planted: 4, refused: 3, passed: 2 }, { planted: 4, refused: 4, passed: 1 }, { planted: 4, refused: 4, passed: 0, more: 1 }]) {
      expect(() => makeWith({ ...second(YES), againChecks: { 'dry-1': { companies } } }, [refusedHere]), JSON.stringify(companies)).toThrow(/has the wrong form/);
    }
    for (const companies of [{ planted: 4, refused: 4, passed: 0 }, { planted: 4, refused: 3, passed: 1 }]) expect(companiesAgainCheckOk(companies)).toBe(true);
    expect(() => makeWith({ ...second(YES), againChecks: { 'dry-1': { companies: { planted: 4, refused: '4', passed: 0 } } } }, [refusedHere])).toThrow(/has the wrong form/);
  });

  it('PLANTED: both readers\' yes keeps a company in the place it was said for, and in no other place that names the same ticker', async () => {
    // a made-up run of its own, over two places of the list that name the same tickers
    const own = await dryRunForTests({ pairs: 2, placeIds: ['chips', 'fast-links'] });
    made.push(own.parent);
    /** Both readers pass every row and every company, but for a reader's "no" to the companies named. */
    const scoreOfOwn = (no = []) => ({
      planted: { ok: true },
      rows: own.run.pairRecords.map((r) => ({ pair: r.id, readers: [{ no: [], claims: [] }, { no: [], claims: [] }], out: false, claimsOut: [], disagree: false })),
      companies: own.run.placeRecords.flatMap((p) => p.companies.filter((c) => c.outcome === 'belongs').map((c) => {
        const said = no.some((x) => x.place === p.id && x.symbol === c.symbol);
        return { place: p.id, symbol: c.symbol, readers: [{ no: said ? ['c1'] : [] }, { no: [] }], out: said };
      })),
    });
    const runOf = (name, no) => ({ name, pairRecords: own.run.pairRecords, placeRecords: own.run.placeRecords, score: scoreOfOwn(no) });
    const recordOver = (runs) => recordOf({ readOn: TEST_TODAY, list, runs });
    const holds = (record, placeId, sym) => { const c = record.companies.find((x) => x.place === placeId); return Boolean(c && [...c.smaller, ...c.big].some((x) => x.symbol === sym)); };
    // a ticker the record holds in both places
    const held = recordOver([runOf('dry-1')]).companies.flatMap((c) => [...c.smaller, ...c.big].map((x) => ({ place: c.place, symbol: x.symbol })));
    const found = held.find((a) => held.some((b) => b.symbol === a.symbol && b.place !== a.place));
    expect(found).toBeDefined();
    const [first, other] = held.filter((x) => x.symbol === found.symbol).map((x) => x.place);
    expect([first, other].sort()).toEqual(['chips', 'fast-links']);
    // a reader of each run says no to it in the one place; both readers of both runs pass it in the other
    for (const [stays, goes] of [[first, other], [other, first]]) {
      const no = [{ place: goes, symbol: found.symbol }];
      const record = recordOver([runOf('dry-0', no), runOf('dry-1', no)]);
      expect(holds(record, stays, found.symbol), stays).toBe(true);
      expect(holds(record, goes, found.symbol), goes).toBe(false);
      // where both readers of the earlier run did pass it in that place, it stays there
      expect(holds(recordOver([runOf('dry-0'), runOf('dry-1', no)]), goes, found.symbol), goes).toBe(true);
    }
  });

  it('PLANTED: the record\'s rules let a smaller company stand with another line than the list\'s only beside the name of the run it is kept from', () => {
    const kept = makeWith({}, [earlier, refusedHere]);
    const change = (to) => ({ ...kept, companies: kept.companies.map((c) => (c.place !== place ? c : { ...c, smaller: c.smaller.map((x) => (x.symbol !== symbol ? x : to(x))) })) });
    expect(failsOf(kept)).toEqual([]);
    // the earlier line with no run named beside it
    expect(failsOf(change((x) => Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'lineFrom'))))).toEqual([`does_is_not_the_list_s:${symbol}:${place}`]);
    // a run's name beside the list's own line
    expect(failsOf(change((x) => ({ ...x, does: line })))).toEqual([`line_from_beside_the_list_s_line:${symbol}:${place}`]);
    // a name that is none
    for (const lineFrom of ['', 3, null, ' dry-0']) expect(failsOf(change((x) => ({ ...x, lineFrom }))), String(lineFrom)).toEqual([`line_from_names_no_run:${symbol}:${place}`, `does_is_not_the_list_s:${symbol}:${place}`]);
    // the line of a kept company keeps the rules of every line
    expect(failsOf(change((x) => ({ ...x, does: 'A very long made-up line. '.repeat(8).trim() })))).toContain(`does_too_long:${symbol}:${place}`);
    // a big company has no line, and no run named for one
    const big = { ...kept, companies: kept.companies.map((c) => (c.place !== place ? c : { ...c, big: c.big.map((x, n) => (n === 0 ? { ...x, lineFrom: 'dry-0' } : x)) })) };
    expect(failsOf(big)).toEqual([`big_company_with_a_line:${kept.companies.find((c) => c.place === place).big[0].symbol}:${place}`]);
  });
});

describe('the last step (the plan thread\'s page of 1 Jan 2027): a source\'s short name', () => {
  const okScore = (pairs) => ({ planted: { ok: true }, rows: pairs.map((pair) => ({ pair, out: false, claimsOut: [] })), companies: [] });
  const named = (source, more = {}) => ({ rows: { 'dry-1': { source, ...more } } });
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);

  it('PLANTED: a changed short name is taken when the run\'s own check of a source\'s name passes it, and only the name changes', () => {
    const pair = items[0].pair;
    const before = rowOf(make(), pair);
    expect(before.source).toBe('Made Up Times');
    // "Made Up" stands in the page's title: the check passes it
    const after = makeWith(named({ [pair]: 'Made Up' }));
    expect(rowOf(after, pair)).toEqual({ ...before, source: 'Made Up' });
    expect(failsOf(after)).toEqual([]);
    // every other row and every company is as without it
    expect(after.connections.filter((c) => idOf(c) !== pair)).toEqual(make().connections.filter((c) => idOf(c) !== pair));
    expect(after.companies).toEqual(make().companies);
    // what lives over the runs holds the name the record will hold
    expect(livingOver({ runs: [runWith()], decisions: named({ [pair]: 'Made Up' }), list }).pairs.get(pair).source).toBe('Made Up');
    expect(livingOver({ runs: [runWith()], decisions: {}, list }).pairs.get(pair).source).toBe('Made Up Times');
    // the name the row has already is no change, and nothing is told
    const notes = [];
    expect(recordOf({ readOn: TEST_TODAY, list, runs: [runWith()], decisions: named({ [pair]: 'Made Up Times' }), onNote: (line) => notes.push(line) })).toEqual(make());
    expect(notes).toEqual([]);
  });

  it('PLANTED: a name that stands in an extract alone is taken, and the record keeps that word so that its own check passes', () => {
    const pair = items[0].pair;
    // "Sample Corp" stands in the page's extract, and neither in its title nor in the site's name
    const after = makeWith(named({ [pair]: 'Sample Corp' }));
    expect(rowOf(after, pair).source).toBe('Sample Corp');
    expect(rowOf(after, pair).seen).toEqual(expect.arrayContaining(['Sample', 'Corp']));
    expect(failsOf(after)).toEqual([]);
    // without the words the run saw, the record's own check would refuse the name
    const bare = { ...after, connections: after.connections.map((c) => (idOf(c) !== pair ? c : Object.fromEntries(Object.entries(c).filter(([k]) => k !== 'seen')))) };
    expect(failsOf(bare)).toEqual(expect.arrayContaining([`source_word_nowhere:Sample:${pair}`]));
    // the names are looked for with the name and the link the record holds
    const record = runWith().pairRecords.find((r) => r.id === pair);
    expect(seenOf(record, { source: 'Sample Corp' })).toEqual(expect.arrayContaining(['Sample', 'Corp']));
    expect(seenOf(record)).not.toEqual(expect.arrayContaining(['Corp']));
  });

  it('PLANTED: a name the check refuses is not taken: the old name stays, and it is told which', () => {
    const pair = items[0].pair;
    const notes = [];
    for (const [name, fail] of [['Nowhere News', 'source_word_nowhere:Nowhere'], ['made up', 'source_has_no_name'], ['Made Up Times And Many More Words Of It', 'source_too_long']]) {
      notes.length = 0;
      const record = recordOf({ readOn: TEST_TODAY, list, runs: [runWith()], decisions: named({ [pair]: name }), onNote: (line) => notes.push(line) });
      expect(record, name).toEqual(make());
      const over = livingOver({ runs: [runWith()], decisions: named({ [pair]: name }), list });
      expect(over.sourcesNotTaken, name).toEqual([{ run: 'dry-1', pair, fails: expect.arrayContaining([fail]) }]);
      expect(notes, name).toEqual([sourceNotTakenLineOf(over.sourcesNotTaken[0])]);
      expect(notes[0]).toContain(`the short name the answer brings under the run "dry-1" for the source of ${pair} is not taken, and the old name stays`);
    }
    // one taken and one refused in the same answer: each for itself
    const other = items[1].pair;
    const both = makeWith(named({ [pair]: 'Made Up', [other]: 'Nowhere News' }));
    expect(rowOf(both, pair).source).toBe('Made Up');
    expect(rowOf(both, other).source).toBe('Made Up Times');
  });

  it('PLANTED: the check reads the link the row has in the record: a name that stood in the old site\'s address alone is refused once the link changes', () => {
    const pair = items[0].pair;
    // the site's own name, which stands in the run's link: taken with that link
    const record = runWith().pairRecords.find((r) => r.id === pair);
    const inHostOnly = structuredClone(record);
    inHostOnly.row.title = 'A page with another title';
    const run = { ...runWith(), pairRecords: runWith().pairRecords.map((r) => (r.id === pair ? inHostOnly : r)) };
    // "Times" now stands in the site's address alone ("made-up-times.example"): taken with the run's link
    expect(rowOf(makeWith({}, [run]), pair).source).toBe('Made Up Times');
    expect(rowOf(makeWith(named({ [pair]: 'Times' }), [run]), pair).source).toBe('Times');
    // with the link changed to another site, the new name stands nowhere: it is not taken
    const moved = named({ [pair]: 'Times' }, { link: { [pair]: 'https://filings.example/the-page' } });
    const over = livingOver({ runs: [run], decisions: moved, list });
    expect(over.sourcesNotTaken).toEqual([{ run: 'dry-1', pair, fails: ['source_word_nowhere:Times'] }]);
    expect(over.pairs.get(pair)).toMatchObject({ source: 'Made Up Times', url: 'https://filings.example/the-page' });
  });

  it('PLANTED: a name is written to one run\'s row: a pair with no living row there, a name that is no text, and a pair the list does not hold are refused; a spare\'s name is told as not used', () => {
    const pair = items[0].pair;
    const out = runWith(scoreWith({ no1: (key) => ({ [idOfPair(key, pair)]: ['q1'] }) }));
    expect(() => makeWith(named({ [pair]: 'Made Up' }), [out])).toThrow(/has no living row in that run/);
    for (const name of ['', ' Made Up', 'Made  Up', 3, null, ['Made Up']]) expect(() => makeWith(named({ [pair]: name })), JSON.stringify(name)).toThrow(/is no text as a row keeps it/);
    expect(() => makeWith(named({ 'no-such__pair': 'Made Up' }))).toThrow(/is no pair of the list/);
    expect(() => makeWith({ rows: { 'dry-1': { source: ['Made Up'] } } })).toThrow(/parts of the wrong form/);
    // the same pair in a later run, from another link: a spare. A name written to the spare is not used, and that is told
    const later = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    later.row.url = 'https://made-up-times.example/deals/later';
    const second = { name: 'dry-2', pairRecords: [later], placeRecords: [], score: okScore([pair]) };
    const notes = [];
    const record = recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), second], decisions: { rows: { 'dry-2': { source: { [pair]: 'Made Up' } } } }, onNote: (line) => notes.push(line) });
    expect(rowOf(record, pair).source).toBe('Made Up Times');
    expect(notes).toEqual([unusedSourceLineOf({ run: 'dry-2', pair, held: 'dry-1' })]);
    expect(notes[0]).toContain('is not used: the file takes that pair from the run "dry-1"');
    // a name the check would refuse, written to the spare: told once, as not used, and not as refused as well
    const refusedToo = { rows: { 'dry-2': { source: { [pair]: 'Nowhere News' } } } };
    notes.length = 0;
    expect(recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), second], decisions: refusedToo, onNote: (line) => notes.push(line) })).toEqual(record);
    expect(notes).toEqual([unusedSourceLineOf({ run: 'dry-2', pair, held: 'dry-1' })]);
    const overBoth = livingOver({ runs: [runWith(), second], decisions: refusedToo, list });
    expect(overBoth.sourcesNotTaken).toEqual([]);
    expect(overBoth.unusedSource).toEqual([{ run: 'dry-2', pair, held: 'dry-1' }]);
    // once the first run's row is out, the spare is the row, and its name is taken
    const after = recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), second], decisions: { rows: { 'dry-1': { dropPairs: [pair] }, 'dry-2': { source: { [pair]: 'Made Up' } } } } });
    expect(rowOf(after, pair)).toMatchObject({ source: 'Made Up', url: 'https://made-up-times.example/deals/later' });
  });
});

describe('the last step (the plan thread\'s page of 1 Jan 2027): the companies', () => {
  const place = 'building-crews';
  const OTHER_LINE = 'Builds made-up lines the earlier way.';
  const LINES_CHECK = { lines: { planted: 4, refused: 3, passed: 1 } };
  const FIRMS_CHECK = { companies: { planted: 4, refused: 4, passed: 0 } };
  let symbol; // a smaller company of the place that the record holds when nobody says no
  let big; // a big company of the place that the record holds
  let line; // the list's line for the smaller one
  beforeAll(() => {
    const entry = make().companies.find((c) => c.place === place);
    symbol = entry.smaller[0].symbol;
    big = entry.big[0].symbol;
    line = evenShown(placeOfList(place).does[symbol]);
  });
  const withCompany = (run, sym, change) => ({ ...run, placeRecords: run.placeRecords.map((p) => (p.id !== place ? p : { ...p, companies: p.companies.map((c) => (c.symbol !== sym ? c : change(c))) })) });
  const entryOf = (record, sym = symbol) => { const c = record.companies.find((x) => x.place === place); return [...c.smaller, ...c.big].find((x) => x.symbol === sym); };
  const noTo = (sym, questions) => scoreWith({ no1: (key) => ({ [idOfCompany(key, place, sym)]: questions }) });
  const lines = (reader, does = line, name = 'dry-1', check = LINES_CHECK) => ({ companyLines: { [name]: { [place]: { [symbol]: { does, reader } } } }, againChecks: { [name]: check } });

  it('holds the numbers of the line reader\'s check like the readers\' tool', () => {
    expect(AGAIN_LINES_PLANTED).toBe(LINE_PLANTS);
    expect(AGAIN_LINES_MIN_REFUSED).toBe(LINE_PLANT_MIN_REFUSED);
    expect([AGAIN_LINES_PLANTED, AGAIN_LINES_MIN_REFUSED]).toEqual([4, 3]);
    for (const check of [{ planted: 4, refused: 4, passed: 0 }, { planted: 4, refused: 3, passed: 1 }, { planted: 4, refused: 3, passed: 0 }]) expect(linesAgainCheckOk(check), JSON.stringify(check)).toBe(true);
    for (const check of [{ planted: 4, refused: 2, passed: 2 }, { planted: 4, refused: 2, passed: 0 }, { planted: 3, refused: 3, passed: 0 }, { planted: 5, refused: 5, passed: 0 }, undefined, null]) expect(linesAgainCheckOk(check), JSON.stringify(check)).toBe(false);
  });

  it('PLANTED: a company a run read with another line than the list\'s is taken on one fresh reader\'s yes to the list\'s line, and on nothing less', () => {
    // the run read the company with another line than the list has today: alone, it is not taken
    const run = withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE }));
    expect(entryOf(makeWith({}, [run]))).toBeUndefined();
    // one fresh reader's yes to the list's line: taken, with the list's line
    const taken = makeWith(lines({ c2: 'yes' }), [run]);
    expect(entryOf(taken)).toEqual({ symbol, name: expect.any(String), does: line });
    expect(failsOf(taken)).toEqual([]);
    expect(livingOver({ runs: [run], decisions: lines({ c2: 'yes' }), list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'belongs', does: line, lineRead: true });
    // every other company and every row is as without it
    const others = (record) => record.companies.map((c) => ({ ...c, smaller: c.smaller.filter((x) => x.symbol !== symbol) }));
    expect(others(taken)).toEqual(others(makeWith({}, [run])));
    expect(taken.connections).toEqual(make().connections);
    // its "no": not taken
    expect(entryOf(makeWith(lines({ c2: 'no' }), [run]))).toBeUndefined();
    expect(livingOver({ runs: [run], decisions: lines({ c2: 'no' }), list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'left_out', why: 'read_with_another_line' });
    // the count of lines read, and the reader's own check, are told
    expect(livingOver({ runs: [run], decisions: lines({ c2: 'yes' }), list }).secondChecks).toEqual([{ run: 'dry-1', rowsRead: 0, companiesRead: 0, linesRead: 1, linesPassed: 1, rows: null, companies: null, lines: LINES_CHECK.lines }]);
    expect(livingOver({ runs: [run], decisions: lines({ c2: 'no' }), list }).secondChecks).toEqual([{ run: 'dry-1', rowsRead: 0, companiesRead: 0, linesRead: 1, linesPassed: 0, rows: null, companies: null, lines: LINES_CHECK.lines }]);
    // a line the reader REFUSED is brought with the line that was read, which the list did not get: it changes nothing
    const REFUSED_LINE = 'Builds made-up lines a new way.';
    expect(makeWith(lines({ c2: 'no' }, REFUSED_LINE), [run])).toEqual(makeWith({}, [run]));
    expect(makeWith(lines({ c2: 'no' }, REFUSED_LINE), [runWith()])).toEqual(make());
    expect(livingOver({ runs: [runWith()], decisions: lines({ c2: 'no' }, REFUSED_LINE), list }).secondChecks).toEqual([{ run: 'dry-1', rowsRead: 0, companiesRead: 0, linesRead: 1, linesPassed: 0, rows: null, companies: null, lines: LINES_CHECK.lines }]);
    // its check is asked for all the same: a reader that does not count has read nothing
    expect(() => makeWith({ ...lines({ c2: 'no' }, REFUSED_LINE), againChecks: {} }, [runWith()])).toThrow(/have not passed their own check on what was planted, or the answer does not bring it/);
  });

  it('PLANTED: a company the run\'s readers took out comes back with a new line on the yes of the second reading to the place\'s question and the line reader\'s yes to the line', () => {
    // the run read it with the line of its day; a reader said no; the second reading was of that line
    const run = withCompany(runWith(noTo(symbol, ['c2'])), symbol, (c) => ({ ...c, does: OTHER_LINE }));
    const second = (reader) => ({ companiesAgain: { 'dry-1': { [place]: { [symbol]: { does: OTHER_LINE, reader } } } } });
    const both = (reader, lineReader) => ({ ...second(reader), ...lines(lineReader, line, 'dry-1', { ...FIRMS_CHECK, ...LINES_CHECK }) });
    const back = makeWith(both({ c1: 'yes', c2: 'no' }, { c2: 'yes' }), [run]);
    expect(entryOf(back)).toEqual({ symbol, name: expect.any(String), does: line });
    expect(failsOf(back)).toEqual([]);
    expect(livingOver({ runs: [run], decisions: both({ c1: 'yes', c2: 'no' }, { c2: 'yes' }), list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'belongs', readAgain: true, lineRead: true, secondNo: ['c2'], does: line });
    // the second reading's "no" to the place's question keeps it out, whatever the line's reader said
    expect(entryOf(makeWith(both({ c1: 'no', c2: 'no' }, { c2: 'yes' }), [run]))).toBeUndefined();
    expect(entryOf(makeWith(both({ c1: 'no', c2: 'yes' }, { c2: 'yes' }), [run]))).toBeUndefined();
    // no second reading at all: the readers' "no" stands, whatever the line's reader said
    expect(entryOf(makeWith(lines({ c2: 'yes' }), [run]))).toBeUndefined();
    // the second reading's yes to the OLD line is no yes to the list's: without the line's reader the run's line is another line
    expect(() => makeWith({ ...second({ c1: 'yes', c2: 'yes' }), againChecks: { 'dry-1': FIRMS_CHECK } }, [run])).toThrow(/that run's readers did not take that company out of that place as read with the list's line/);
    // and with the line reader's "no", the second reading's yes to the old line does not bring it back
    expect(() => makeWith(both({ c1: 'yes', c2: 'yes' }, { c2: 'no' }), [run])).toThrow(/that run's readers did not take that company out of that place as read with the list's line/);
    // a second reading of another line than the run read is refused
    expect(() => makeWith({ ...both({ c1: 'yes', c2: 'no' }, { c2: 'yes' }), companiesAgain: { 'dry-1': { [place]: { [symbol]: { does: line, reader: { c1: 'yes', c2: 'no' } } } } } }, [run])).toThrow(/was of a line that is not the line that run read the company with/);
  });

  it('PLANTED: a company kept on an earlier run\'s two readers\' yes shows the list\'s new line on the line reader\'s yes, and the earlier run\'s line where not', () => {
    const earlier = { ...withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE })), name: 'dry-0' };
    // the later run read it with a third line, and a reader said no
    const THIRD = 'Builds made-up lines a third way.';
    const later = withCompany(runWith(noTo(symbol, ['c2'])), symbol, (c) => ({ ...c, does: THIRD }));
    // with no line reader the later run read another line than the list's: as before, the company is not taken from it
    expect(entryOf(makeWith({}, [earlier, later]))).toBeUndefined();
    const yes = makeWith(lines({ c2: 'yes' }), [earlier, later]);
    expect(entryOf(yes)).toEqual({ symbol, name: expect.any(String), does: line });
    expect(failsOf(yes)).toEqual([]);
    expect(livingOver({ runs: [earlier, later], decisions: lines({ c2: 'yes' }), list }).companies.get(place).get(symbol)).toMatchObject({ keptBy: 'dry-0', lineRead: true, does: line });
    expect(livingOver({ runs: [earlier, later], decisions: lines({ c2: 'yes' }), list }).companies.get(place).get(symbol).lineFrom).toBeUndefined();
  });

  it('PLANTED (review X-1): code\'s own checks of a line are not loosened for a line the list got after a run: a line code refuses counts as a "no", whatever its reader said, and is told', () => {
    // the vendor's description, as the run read it, holds the list's line word for word: the line is the vendor's own text
    const COPIED = `This made-up company ${line} And more beside.`;
    expect(longestSharedRun(line, COPIED)).toBeGreaterThan(DOES_SHARED_MAX);
    const copied = withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE, shown: COPIED }));
    const clean = withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE }));
    expect(lineFailsOf(line, COPIED)).toEqual(['does_is_the_vendors_text']);
    // the border, as the run's own check has it: five words in a row with the description are the vendor's text, four are not
    expect(DOES_SHARED_MAX).toBe(4);
    expect(lineFailsOf('one two three four five', 'Zero one two three four five six.')).toEqual(['does_is_the_vendors_text']);
    expect(lineFailsOf('one two three four nine', 'Zero one two three four five six.')).toEqual([]);
    expect(lineFailsOf(line, clean.placeRecords.find((p) => p.id === place).companies.find((c) => c.symbol === symbol).shown)).toEqual([]);
    // the reader's yes does not take it: the record is the one with no answer at all
    const decisions = lines({ c2: 'yes' });
    const notes = [];
    const made = recordOf({ readOn: TEST_TODAY, list, runs: [copied], decisions, onNote: (l) => notes.push(l) });
    expect(made).toEqual(makeWith({}, [copied]));
    expect(entryOf(made)).toBeUndefined();
    const over = livingOver({ runs: [copied], decisions, list });
    expect(over.companies.get(place).get(symbol)).toMatchObject({ outcome: 'left_out', why: 'read_with_another_line' });
    expect(over.linesRefusedByCode).toEqual([{ run: 'dry-1', place, symbol, fails: ['does_is_the_vendors_text'], reader: 'yes' }]);
    // it is not counted as passed, and it is told, with no word of the description
    expect(over.secondChecks).toEqual([{ run: 'dry-1', rowsRead: 0, companiesRead: 0, linesRead: 1, linesPassed: 0, rows: null, companies: null, lines: LINES_CHECK.lines }]);
    expect(notes).toEqual([`the line the answer brings under the run "dry-1" for ${symbol} in ${place} counts as a "no", though its reader said yes: code's own check of a company's line refuses it (does_is_the_vendors_text)`]);
    expect(notes).toEqual(over.linesRefusedByCode.map(lineRefusedByCodeLineOf));
    // the same line against the description the run really read: taken, and nothing is told
    expect(livingOver({ runs: [clean], decisions, list }).linesRefusedByCode).toEqual([]);
    expect(entryOf(makeWith(decisions, [clean]))).toEqual({ symbol, name: expect.any(String), does: line });
    // a reader's "no" to a line code refuses too: told without the reader's yes
    expect(livingOver({ runs: [copied], decisions: lines({ c2: 'no' }), list }).linesRefusedByCode).toEqual([{ run: 'dry-1', place, symbol, fails: ['does_is_the_vendors_text'], reader: 'no' }]);
    // a company kept on an earlier run's two readers' yes keeps that run's line, as with a reader's "no"
    const earlier = { ...withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE })), name: 'dry-0' };
    const later = withCompany(runWith(), symbol, (c) => ({ ...c, outcome: 'left_out', why: 'not_belonging', does: null, shown: COPIED }));
    expect(entryOf(makeWith(lines({ c2: 'yes' }), [earlier, later]))).toEqual({ symbol, name: expect.any(String), does: OTHER_LINE, lineFrom: 'dry-0' });
    // a line that is too long, or holds a word that may not stand: a "no" as well, and it need not be the list's line
    const LONG = 'Builds made-up lines for made-up places in made-up towns.';
    expect([...LONG].length).toBeGreaterThan(DOES_MAX);
    for (const [bad, fail] of [[LONG, 'does_too_long'], ['The best made-up lines', 'does_word:best']]) {
      const brought = lines({ c2: 'yes' }, bad);
      expect(makeWith(brought, [clean]), fail).toEqual(makeWith({}, [clean]));
      expect(livingOver({ runs: [clean], decisions: brought, list }).linesRefusedByCode, fail).toEqual([{ run: 'dry-1', place, symbol, fails: [fail], reader: 'yes' }]);
    }
  });

  it('PLANTED: a company a later run\'s CODE left out stays on both readers\' yes of an earlier run, in the later run\'s order, with the earlier run\'s line unless a fresh reader passed the list\'s', () => {
    const earlier = { ...withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE })), name: 'dry-0' };
    for (const why of ['not_belonging', 'refused']) {
      const later = withCompany(runWith(), symbol, (c) => ({ ...c, outcome: 'left_out', why, fails: why === 'refused' ? ['words_not_in_description'] : [], does: null }));
      // alone, the later run leaves it out
      expect(entryOf(makeWith({}, [later])), why).toBeUndefined();
      const kept = makeWith({}, [earlier, later]);
      expect(entryOf(kept), why).toEqual({ symbol, name: expect.any(String), does: OTHER_LINE, lineFrom: 'dry-0' });
      expect(failsOf(kept)).toEqual([]);
      expect(livingOver({ runs: [earlier, later], decisions: {}, list }).companies.get(place).get(symbol)).toMatchObject({ outcome: 'belongs', codeLeftOut: true, keptBy: 'dry-0', lineFrom: 'dry-0', does: OTHER_LINE });
      // one fresh reader's yes to the list's line, read against the description the later run keeps: the list's line
      const withList = makeWith(lines({ c2: 'yes' }), [earlier, later]);
      expect(entryOf(withList), why).toEqual({ symbol, name: expect.any(String), does: line });
      expect(failsOf(withList)).toEqual([]);
      // its "no": the earlier run's line
      expect(entryOf(makeWith(lines({ c2: 'no' }), [earlier, later])), why).toEqual({ symbol, name: expect.any(String), does: OTHER_LINE, lineFrom: 'dry-0' });
      // the design thread's "no" takes it out all the same
      expect(entryOf(makeWith({ dropCompanies: { [place]: [symbol] } }, [earlier, later])), why).toBeUndefined();
    }
    // where the earlier run's readers read the list's own line, the company stays with it, and no run is named beside it
    const sameLine = { ...runWith(), name: 'dry-0' };
    const later = withCompany(runWith(), symbol, (c) => ({ ...c, outcome: 'left_out', why: 'not_belonging', does: null }));
    expect(entryOf(makeWith({}, [sameLine, later]))).toEqual({ symbol, name: expect.any(String), does: line });
    // an earlier run in which a reader said no has not passed it: the later run's code decides
    const refusedBefore = { ...withCompany(runWith(noTo(symbol, ['c1'])), symbol, (c) => c), name: 'dry-0' };
    expect(entryOf(makeWith({}, [refusedBefore, later]))).toBeUndefined();
  });

  it('PLANTED: a company kept over a later run\'s code stands in that run\'s order where it read a market value, in the earlier run\'s where not, and is left out with no value at all', () => {
    const earlier = { ...runWith(), name: 'dry-0' };
    const orderOfPlace = (record) => record.companies.find((c) => c.place === place).smaller.map((c) => c.symbol);
    const before = orderOfPlace(make());
    expect(before[0]).toBe(symbol); // the smallest of its side
    expect(before.length).toBeGreaterThan(1);
    const leftOutWith = (value) => withCompany(runWith(), symbol, (c) => ({ ...c, outcome: 'left_out', why: 'not_belonging', does: null, value }));
    // the later run read a bigger value for it: it stands later on its side (or beyond it), by the later run's value
    const huge = world.run.placeRecords.find((p) => p.id === place).companies.filter((c) => before.includes(c.symbol)).reduce((max, c) => Math.max(max, c.value), 0) + 1;
    const moved = orderOfPlace(makeWith({}, [earlier, leftOutWith(huge)]));
    expect(moved[0]).not.toBe(symbol);
    // the later run read no value: the earlier run's value orders it, as before
    expect(orderOfPlace(makeWith({}, [earlier, leftOutWith(null)]))).toEqual(before);
    // no value in either run: it cannot be put in order, and stays out as the later run left it
    const noValueBefore = { ...withCompany(runWith(), symbol, (c) => ({ ...c, value: null })), name: 'dry-0' };
    const over = livingOver({ runs: [noValueBefore, leftOutWith(null)], decisions: {}, list }).companies.get(place).get(symbol);
    expect(over).toMatchObject({ outcome: 'left_out', why: 'not_belonging' });
    expect(over.keptBy).toBeUndefined();
  });

  it('PLANTED: a big company shows no line: it comes back on the fresh reader\'s yes to the place\'s question alone; a smaller one needs the yes to its line too', () => {
    const second = (sym, reader) => ({ companiesAgain: { 'dry-1': { [place]: { [sym]: { does: evenShown(placeOfList(place).does[sym]), reader } } } }, againChecks: { 'dry-1': FIRMS_CHECK } });
    const bigOut = runWith(noTo(big, ['c2']));
    expect(entryOf(makeWith({}, [bigOut]), big)).toBeUndefined();
    const back = makeWith(second(big, { c1: 'yes', c2: 'no' }), [bigOut]);
    expect(entryOf(back, big)).toEqual({ symbol: big, name: expect.any(String) });
    expect(failsOf(back)).toEqual([]);
    expect(back.companies).toEqual(make().companies);
    expect(livingOver({ runs: [bigOut], decisions: second(big, { c1: 'yes', c2: 'no' }), list }).companies.get(place).get(big)).toMatchObject({ outcome: 'belongs', readAgain: true, secondNo: ['c2'], side: 'big' });
    // its "no" to the place's question keeps a big company out
    for (const reader of [{ c1: 'no', c2: 'yes' }, { c1: 'no', c2: 'no' }]) expect(entryOf(makeWith(second(big, reader), [bigOut]), big), JSON.stringify(reader)).toBeUndefined();
    // a smaller company with the same two answers stays out: it shows its line
    const smallOut = runWith(noTo(symbol, ['c2']));
    expect(entryOf(makeWith(second(symbol, { c1: 'yes', c2: 'no' }), [smallOut]))).toBeUndefined();
    expect(entryOf(makeWith(second(symbol, { c1: 'yes', c2: 'yes' }), [smallOut]))).toEqual({ symbol, name: expect.any(String), does: line });
  });

  it('PLANTED: an answer brings a line only for a company that run read with another line and keeps a description of, as the list\'s line of today, with the reader\'s own check passed', () => {
    const run = withCompany(runWith(), symbol, (c) => ({ ...c, does: OTHER_LINE }));
    // a yes to a line that is not the list's of today
    expect(() => makeWith(lines({ c2: 'yes' }, 'Builds made-up lines a new way.'), [run])).toThrow(/is not the list's line of today; a yes counts only for the very line it was said to/);
    // the run read that very line: it is read again as a second reading, not here, whatever the answer
    for (const c2 of ['yes', 'no']) expect(() => makeWith(lines({ c2 }), [runWith()]), c2).toThrow(/is the line that run read the company with/);
    // the run read another line than the list's, and the answer brings that very line: a "no" to it is refused as the
    // run's own line, and a yes as not the list's
    expect(() => makeWith(lines({ c2: 'no' }, OTHER_LINE), [run])).toThrow(/is the line that run read the company with/);
    expect(() => makeWith(lines({ c2: 'yes' }, OTHER_LINE), [run])).toThrow(/is not the list's line of today/);
    // the run keeps no description of the company
    for (const shown of [undefined, '', '   ', 3]) expect(() => makeWith(lines({ c2: 'yes' }), [withCompany(run, symbol, (c) => ({ ...c, shown }))]), String(shown)).toThrow(/was read against no description/);
    // a company that run did not read for that place, or could not read
    expect(() => makeWith({ companyLines: { 'dry-1': { [place]: { ZZZZ: { does: line, reader: { c2: 'yes' } } } } }, againChecks: { 'dry-1': LINES_CHECK } }, [run])).toThrow(/that run did not read that company for that place/);
    const earlier = { ...runWith(), name: 'dry-0' };
    const notRead = withCompany(runWith(), symbol, (c) => ({ ...c, outcome: 'left_out', why: 'read_failed', does: null }));
    expect(() => makeWith(lines({ c2: 'yes' }), [earlier, notRead])).toThrow(/that run did not read that company for that place/);
    // a form that does not carry the line and the one answer, written out
    for (const entry of [{ reader: { c2: 'yes' } }, { does: line }, { does: line, reader: {} }, { does: line, reader: { c2: 'maybe' } }, { does: line, reader: { c1: 'yes', c2: 'yes' } }, { does: line, reader: { c2: 'yes' }, more: 1 }, { does: 3, reader: { c2: 'yes' } }]) {
      expect(() => makeWith({ companyLines: { 'dry-1': { [place]: { [symbol]: entry } } }, againChecks: { 'dry-1': LINES_CHECK } }, [run]), JSON.stringify(entry)).toThrow(/does not carry the line that was read \(does\) and one fresh reader's written "yes" or "no" to the line's question/);
    }
    expect(() => makeWith({ companyLines: { 'dry-9': {} } }, [run])).toThrow(/names the run "dry-9", which is none of the runs given/);
    expect(() => makeWith({ companyLines: { 'dry-1': { 'no-such-place': {} } } }, [run])).toThrow(/which is no place of the list/);
    expect(() => makeWith({ companyLines: { 'dry-1': [] } }, [run])).toThrow(/are not given by the place's id/);
    expect(() => makeWith({ companyLines: { 'dry-1': { [place]: [] } } }, [run])).toThrow(/are not given by the companies' tickers/);
    expect(() => makeWith({ companyLines: [] }, [run])).toThrow(/parts have the wrong form/);
    // the reader's own check: four planted lines, three or more refused with a "no" it wrote
    expect(() => makeWith({ ...lines({ c2: 'yes' }), againChecks: {} }, [run])).toThrow(/have not passed their own check on what was planted, or the answer does not bring it/);
    for (const check of [{ planted: 4, refused: 2, passed: 2 }, { planted: 4, refused: 2, passed: 0 }, { planted: 3, refused: 3, passed: 0 }]) {
      expect(() => makeWith(lines({ c2: 'yes' }, line, 'dry-1', { lines: check }), [run]), JSON.stringify(check)).toThrow(/have not passed their own check/);
      expect(() => livingOver({ runs: [run], decisions: lines({ c2: 'yes' }, line, 'dry-1', { lines: check }), list }), JSON.stringify(check)).toThrow(/a reader that does not pass does not count, and nothing of that reading is taken/);
    }
    // the check of the companies' reader does not stand in for the line reader's
    expect(() => makeWith(lines({ c2: 'yes' }, line, 'dry-1', FIRMS_CHECK), [run])).toThrow(/have not passed their own check/);
    // counts that cannot stand together, or with something else beside them, are no check
    for (const check of [{ planted: 4, refused: 4, passed: 1 }, { planted: 4, refused: 4, passed: 0, more: 1 }, { planted: 4, refused: '4', passed: 0 }]) {
      expect(() => makeWith(lines({ c2: 'yes' }, line, 'dry-1', { lines: check }), [run]), JSON.stringify(check)).toThrow(/has the wrong form/);
    }
    expect(() => makeWith({ ...lines({ c2: 'yes' }), againChecks: { 'dry-1': { ...LINES_CHECK, more: {} } } }, [run])).toThrow(/has the wrong form/);
  });
});
