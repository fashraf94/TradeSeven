// scripts/connections/record.test.js
//
// Connections, first build: the record. It holds every living row with its quote and each place's companies in their
// order; it is made from real runs whose readers passed their own check; a changed sentence goes through code's checks
// again; the market values and the price vendor's text never enter it; and it is held to the rules of sections 5 and 7.

import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { GROUP_MAX, pairsOf, readList } from './list.mjs';
import { companyItemsOf, itemsOf, packOf, plantedOf, scoreOf } from './readers.mjs';
import { DECISION_KEYS, NOT_READ, PLACES_MAX, RECORD_FILE, ROW_DECISION_KEYS, livingOf, livingOver, main, orderOf, readRecord, readersOutOf, recordFailsOf, recordOf, recordTextOf, unusedSayLineOf } from './record.mjs';
import { TEST_TODAY, TEST_VENDOR_WORDS, answersOf, dryRunForTests, idOfCompany, idOfPair, idOfPlant } from './testing.mjs';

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

  it('orders the companies that are left by market value, again once one is taken out', () => {
    const crews = world.run.placeRecords.find((p) => p.id === 'building-crews');
    const all = orderOf(crews);
    expect(all.smaller).toHaveLength(3);
    expect(all.big).toHaveLength(4);
    expect(all.spare).toHaveLength(1);
    const valueOf = (symbol) => crews.companies.find((c) => c.symbol === symbol).value;
    const less = orderOf(crews, [all.smaller[0]]);
    expect(less.smaller).toEqual([...all.smaller.slice(1), all.spare[0]].sort((a, b) => valueOf(a) - valueOf(b)));
    expect(less.spare).toEqual([]);
    expect(less.left).toHaveLength(7);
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
    }
    // in the list's own order of pairs
    const order = pairsOf(list.places).map((p) => p.id);
    expect(record.connections.map(idOf)).toEqual(order.filter((id) => byId.has(id)));
    expect(record.companies.map((c) => c.place)).toEqual(['chips', 'building-crews', 'water']);
    const crews = record.companies.find((c) => c.place === 'building-crews');
    const order8 = orderOf(world.run.placeRecords.find((p) => p.id === 'building-crews'));
    expect(crews.smaller.map((c) => c.symbol)).toEqual(order8.smaller);
    expect(crews.big.map((c) => c.symbol)).toEqual(order8.big);
    expect(crews.smaller.every((c) => Object.keys(c).join() === 'symbol,name,does' && c.does === 'Made-up power lines')).toBe(true);
    expect(crews.big.every((c) => Object.keys(c).join() === 'symbol,name')).toBe(true);
    expect([...crews.smaller, ...crews.big].map((c) => c.symbol)).not.toContain(order8.spare[0]); // a spare is not in the record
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
    expect([...water.smaller, ...water.big].map((c) => c.symbol).sort()).toEqual(['FLS', 'XYL']);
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

  it('a sentence the design thread changed goes through code\'s checks again, and needs a fresh reader\'s yes to questions 2 and 4', () => {
    const item = items[0];
    const yes = { q2: 'yes', q4: 'yes' };
    const record = make({ say: { [item.pair]: { say: '  A changed made-up line stands here.  ', reader: yes } } });
    expect(record.connections.find((c) => idOf(c) === item.pair).say).toBe('A changed made-up line stands here.');
    expect(failsOf(record)).toEqual([]);
    const withSay = (say, reader = yes) => () => make({ say: { [item.pair]: { say, reader } } });
    expect(withSay('This made-up line will stand here.')).toThrow(/fails say_word:will/);
    expect(withSay('Every made-up line stands here.')).toThrow(/fails say_word:every/);
    expect(withSay('Nvidia chips stand in this made-up line.')).toThrow(/fails say_names_company:NVDA/);
    expect(withSay('A made-up line with 12 parts.')).toThrow(/fails say_holds_a_digit/);
    expect(withSay('A changed made-up line stands here')).toThrow(/fails say_not_one_sentence/);
    expect(withSay('A changed made-up line stands here.', { q2: 'yes', q4: 'no' })).toThrow(/no fresh reader's yes to questions 2 and 4/);
    expect(withSay('A changed made-up line stands here.', { q2: 'yes' })).toThrow(/no fresh reader's yes/);
    expect(withSay('A changed made-up line stands here.', undefined)).not.toThrow();
    expect(() => make({ say: { [item.pair]: { say: 'A changed made-up line stands here.' } } })).toThrow(/no fresh reader's yes/);
    expect(() => make({ dropPairs: [item.pair], say: { [item.pair]: { say: 'A changed made-up line stands here.', reader: yes } } })).toThrow(/has no living row/);
    expect(() => make({ say: { [item.pair]: { reader: yes } } })).toThrow(/fails say_/);
  });

  it('a pair stays as the first run read it, a later run\'s row for it is a spare, and a company is read as the last run read it', () => {
    const first = runWith();
    const pair = items[0].pair;
    const later = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    later.row.say = 'A later made-up line stands here.';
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
    expect(after.connections.find((c) => idOf(c) === pair)).toMatchObject({ say: 'A later made-up line stands here.', url: 'https://made-up-times.example/deals/later' });
    const entry = record.companies.find((c) => c.place === 'building-crews');
    expect(entry.smaller[0]).toEqual({ symbol: 'XTRA', name: 'Extra Co', does: 'Made-up extra lines' }); // the smallest first
    expect([...entry.smaller, ...entry.big].map((c) => c.symbol)).not.toContain(dropped);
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
    ['a buyer it cannot read', { buys: 'both' }, 'buys'],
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
    expect(failsOf(withEntry({ big: [...entry.big, { symbol: 'XTRA', name: 'Extra Co' }] }))).toEqual(['big_over_4:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ symbol: 'NOSUCHTICKER', name: 'No Such', does: 'Made-up lines' }] }))).toEqual(['ticker_not_on_our_lists:NOSUCHTICKER:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...entry.big[0], does: 'Made-up lines' }] }))).toEqual(['company_twice:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...extra, name: ' ' }] }))).toEqual(['company_no_name:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ symbol: 'XTRA', name: 'Extra Co' }] }))).toEqual(['does_missing:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...extra, does: 'A made-up line that is far longer than forty letters' }] }))).toEqual(['does_too_long:XTRA:building-crews']);
    expect(failsOf(withEntry({ smaller: [{ ...extra, does: 'The best made-up lines' }] }))).toEqual(['does_word:best:XTRA:building-crews']);
    expect(failsOf(withEntry({ big: [{ ...entry.big[0], does: 'Made-up lines' }] }))).toEqual([`big_company_with_a_line:${entry.big[0].symbol}:building-crews`]);
    expect(failsOf({ ...record, companies: [...record.companies, entry] })).toContain('companies_twice:building-crews');
    expect(failsOf({ ...record, companies: [{ ...entry, place: 'nowhere' }] })).toEqual(['companies_of_a_place_not_in_the_file:nowhere']);
    expect(failsOf(withEntry({ smaller: 'none' }))).toEqual(['companies_shape:building-crews']);
  });
});

describe('the committed record, and the command', () => {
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
    expect(lines[0]).toBe(`connections record: the record breaks 1 rule: say_word:will:${idOf(bad.connections[0])}`);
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
  /** A second run that found a row of its own for one pair of the first run: another page, another sentence. */
  const laterRun = (pair) => {
    const later = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    later.row.say = 'A later made-up line stands here.';
    later.row.url = 'https://made-up-times.example/deals/later';
    return { name: 'dry-2', pairRecords: [later], placeRecords: [], score: okScore([pair]) };
  };
  const rowOf = (record, pair) => record.connections.find((c) => idOf(c) === pair);

  it('PLANTED (review F-3): an answer that names something that is not there is refused whole, so a misspelt name leaves no row in', () => {
    expect(DECISION_KEYS).toEqual(['rows', 'dropCompanies', 'dropPlaces']);
    expect(ROW_DECISION_KEYS).toEqual(['dropPairs', 'dropMaps', 'say']);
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
    expect(forRun({ dropPairs: ['no__such'] })).toThrow(/is no pair of the list/);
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
    expect(forRun({ say: { [notRun]: { say: 'A reworded made-up line stands here.', reader: yes } } })).toThrow(/has no living row in that run/);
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
    expect(rowOf(dropped, pair)).toMatchObject({ say: 'A later made-up line stands here.', url: 'https://made-up-times.example/deals/later' });
    expect(dropped.connections).toHaveLength(16);
    // with no second source, the pair is gone
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [first]), pair)).toBe(undefined);
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] } } }, [first, { ...second, pairRecords: [], score: okScore([]) }]), pair)).toBe(undefined);
    // a sentence reworded for the first run's row stays with that row, which the file keeps; it never stands over the second run's source
    const reworded = { rows: { 'dry-1': { say: { [pair]: { say: 'A reworded made-up line stands here.', reader: yes } } } } };
    expect(rowOf(makeWith(reworded, [first]), pair)).toMatchObject({ say: 'A reworded made-up line stands here.', url: old.url });
    expect(rowOf(makeWith(reworded, [first, second]), pair)).toMatchObject({ say: 'A reworded made-up line stands here.', url: old.url });
    // where a third run's reader says no to the first run's source, the second run's row stands, with its own sentence
    const refusing = { name: 'dry-3', pairRecords: [structuredClone(world.run.pairRecords.find((r) => r.id === pair))], placeRecords: [], score: { planted: { ok: true }, rows: [{ pair, out: true, claimsOut: [] }], companies: [] } };
    expect(rowOf(makeWith(reworded, [first, second, refusing]), pair)).toMatchObject({ say: 'A later made-up line stands here.', url: 'https://made-up-times.example/deals/later' });
    expect(livingOver({ runs: [first, second, refusing], decisions: reworded, list }).unusedSay).toEqual([{ run: 'dry-1', pair, held: null }]);
    // the second run's own answer takes its own row out: what the first run left of the pair stays
    expect(rowOf(makeWith({ rows: { 'dry-2': { dropPairs: [pair] } } }, [first, second]), pair)).toMatchObject({ say: old.say, url: old.url });
    expect(rowOf(makeWith({ rows: { 'dry-1': { dropPairs: [pair] }, 'dry-2': { dropPairs: [pair] } } }, [first, second]), pair)).toBe(undefined);
    // an answer written under the wrong run names a pair with no row in that run, and is refused: it must not leave the row in
    const other = items[1].pair;
    expect(() => makeWith({ rows: { 'dry-2': { dropPairs: [other] } } }, [first, second])).toThrow(/for the run "dry-2" names .* which has no living row in that run/);
    expect(() => makeWith({ rows: { 'dry-2': { say: { [other]: { say: 'A reworded made-up line stands here.', reader: yes } } } } }, [first, second])).toThrow(/has no living row in that run/);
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
    // the control: a later run that DID read a company, and left it out, takes it out
    const crews = structuredClone(world.run.placeRecords.find((p) => p.id === 'building-crews'));
    const gone = crews.companies[0].symbol;
    crews.companies[0] = { ...crews.companies[0], outcome: 'left_out', why: 'not_belonging', does: null };
    const after = makeWith({}, [runWith(), { name: 'dry-2', pairRecords: [], placeRecords: [crews], score: okScore([]) }]).companies.find((c) => c.place === 'building-crews');
    expect([...after.smaller, ...after.big].map((c) => c.symbol)).not.toContain(gone);
    expect([...before.smaller, ...before.big].map((c) => c.symbol)).toContain(gone);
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
    const file = path.join(real.parent, 'record.json');
    const answerFile = path.join(real.parent, 'answer.json');
    const out = items[0].pair;
    const lines = [];
    const log = (l) => lines.push(l);
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { dropPairs: [out], say: { [items[1].pair]: { say: 'A reworded made-up line stands here.', reader: yes } } } }, dropCompanies: { 'building-crews': ['PWR'] } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(0);
    const written = readRecord(file);
    expect(written.readOn).toBe(TEST_TODAY);
    expect(written.connections).toHaveLength(15);
    expect(rowOf(written, out)).toBe(undefined);
    expect(rowOf(written, items[1].pair).say).toBe('A reworded made-up line stands here.');
    expect(written.companies.find((c) => c.place === 'building-crews').big.map((c) => c.symbol)).not.toContain('PWR');
    expect(lines).toEqual(['connections record: 15 living rows on ' + written.connections.reduce((n, c) => n + c.on.length, 0) + ' map rows, companies in 3 places, 28 places; written']);
    // the same with no answer keeps all sixteen, the flag's place in the command making no difference
    expect(await main(['--write', '--decisions', answerFile, real.out.dir], { log, file, onLists })).toBe(0);
    expect(readRecord(file).connections).toHaveLength(15);
    expect(await main(['--write', real.out.dir], { log, file, onLists })).toBe(0);
    expect(readRecord(file).connections).toHaveLength(16);
    // a misspelt answer is refused, and the record on disk stays as it was
    const before = readFileSync(file, 'utf8');
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { dropPair: [out] } } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/holds "dropPair", which is no part of it/);
    writeFileSync(answerFile, JSON.stringify({ rows: { 'run-1': { dropPairs: [out] } } }));
    expect(await main(['--write', real.out.dir, '--decisions', answerFile], { log, file, onLists })).toBe(1);
    expect(lines.at(-1)).toMatch(/names the run "run-1", which is none of the runs given \(dry-1\)/);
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

  it('PLANTED (review NC-6): a reader\'s "no" to the same source in a later run takes the earlier row out too', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const first = runWith();
    // found again and passed again: the row stands
    expect(rowOf(makeWith({}, [first, againRun(pair)]), pair)).toMatchObject({ url: two.url, quote: two.quote });
    // found again, and a reader says no to the whole row: one "no" takes the row out, whichever run it was read in
    const out = makeWith({}, [first, againRun(pair, { score: refusedBy(pair) })]);
    expect(rowOf(out, pair)).toBe(undefined);
    expect(out.connections).toHaveLength(15);
    // a row the readers were never shown is not passed by them either
    expect(rowOf(makeWith({}, [first, againRun(pair, { score: okScore([]) })]), pair)).toBe(undefined);
    // a "no" to one of its two maps leaves the other, as before
    const oneMap = makeWith({}, [first, againRun(pair, { score: okScore([pair], { [pair]: { claimsOut: [two.claims[1]] } }) })]);
    expect(rowOf(oneMap, pair).on).toEqual([{ place: two.claims[0].place, group: two.claims[0].group }]);
    // the same link and quote under other sentences: the "no" is to that source, and the earlier row goes too
    expect(rowOf(makeWith({}, [first, againRun(pair, { change: { say: 'A later made-up line stands here.' }, score: refusedBy(pair) })]), pair)).toBe(undefined);
    // another source that a reader takes out leaves the earlier row as it was
    for (const change of [{ url: 'https://made-up-times.example/deals/later' }, { quote: 'Made Up Co buys other sample parts from Sample Corp' }]) {
      const kept = makeWith({}, [first, againRun(pair, { change, score: refusedBy(pair) })]);
      expect(rowOf(kept, pair)).toMatchObject({ url: two.url, quote: two.quote });
      expect(kept.connections).toHaveLength(16);
    }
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
  const yes = { q2: 'yes', q4: 'yes' };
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

  it('PLANTED (review PC-2): a map taken off a source in one run is off it in every run, and a changed sentence stays with the row it was written for', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const [a, b] = two.claims.map(({ place, group }) => ({ place, group }));
    // a reader of the first run said no to the second map; the second run's readers pass both
    const mapRefused = runWith(scoreWith({ no2: (key) => ({ [idOfPair(key, pair)]: ['q3b'] }) }));
    expect(rowOf(makeWith({}, [mapRefused]), pair).on).toEqual([a]);
    expect(rowOf(makeWith({}, [mapRefused, runOf('dry-2', pair)]), pair).on).toEqual([a]);
    expect(rowOf(makeWith({}, [runOf('dry-2', pair), mapRefused]), pair).on).toEqual([a]);
    // the design thread took the first map off it in its answer to the first run's sheet
    const firstOff = { rows: { 'dry-1': { dropMaps: { [pair]: [a] } } } };
    expect(rowOf(makeWith(firstOff, [runWith(), runOf('dry-2', pair)]), pair).on).toEqual([b]);
    // each run took one map off: nothing is left of it
    expect(rowOf(makeWith(firstOff, [runWith(), runOf('dry-2', pair, { score: okScore([pair], { [pair]: { claimsOut: [two.claims[1]] } }) })]), pair)).toBe(undefined);
    // what a row lost to a "no" said in another run is named, for the sheet
    const over = livingOver({ runs: [mapRefused, runOf('dry-2', pair)], decisions: {}, list });
    expect(over.outElsewhere).toEqual([{ run: 'dry-2', pair, whole: false, maps: [two.claims[1]] }]);
    // what is left of it there is a spare: the file keeps the pair as the first run read it, on the map that is left
    expect(over.spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    expect(over.pairs.get(pair)).toMatchObject({ run: 'dry-1', on: [a] });
    expect(livingOver({ runs: [runWith(), runOf('dry-2', pair)], decisions: {}, list }).outElsewhere).toEqual([]);
    // a sentence the design thread changed for the first run's row stands when the second run finds the same source again
    const reworded = { rows: { 'dry-1': { say: { [pair]: { say: 'A reworded made-up line stands here.', reader: yes } } } } };
    expect(rowOf(makeWith(reworded, [runWith(), runOf('dry-2', pair, { change: { say: 'A later made-up line stands here.' } })]), pair).say).toBe('A reworded made-up line stands here.');
    // a sentence changed under the run that found the source again is not used, and nothing is refused: the row that stands is the first run's
    const twice = { rows: { ...reworded.rows, 'dry-2': { say: { [pair]: { say: 'A second reworded made-up line.', reader: yes } } } } };
    expect(rowOf(makeWith(twice, [runWith(), runOf('dry-2', pair)]), pair).say).toBe('A reworded made-up line stands here.');
    expect(livingOver({ runs: [runWith(), runOf('dry-2', pair)], decisions: twice, list }).unusedSay).toEqual([{ run: 'dry-2', pair, held: 'dry-1' }]);
    // and it never stands over another source: once a "no" in a third run takes the first run's source out, the second run's row stands with its own sentence
    const laterOther = runOf('dry-2', pair, { change: { ...other, say: 'A later made-up line stands here.' } });
    expect(rowOf(makeWith(reworded, [runWith(), laterOther]), pair).say).toBe('A reworded made-up line stands here.');
    expect(rowOf(makeWith(reworded, [runWith(), laterOther, runOf('dry-3', pair, { score: refusedBy(pair) })]), pair)).toMatchObject({ ...other, say: 'A later made-up line stands here.' });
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
  const yes = { q2: 'yes', q4: 'yes' };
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

  it('PLANTED (review QC-2): the same source found again is a spare: the first run\'s row stands whole, with its own sentence and its own fact', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const later = { say: 'A later made-up line stands here.', fact: 'Sample Corp sells sample parts to Made Up Co.' };
    const runs = [runWith(), runOf('dry-2', pair, { change: later })];
    expect(rowOf(makeWith({}, runs), pair)).toMatchObject({ say: two.say, fact: two.fact, quote: two.quote, url: two.url });
    const over = livingOver({ runs, decisions: {}, list });
    expect(over.pairs.get(pair).run).toBe('dry-1');
    expect(over.spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    expect(over.outElsewhere).toEqual([]);
    // the sentence the design thread wrote for the first run's row stays beside that row's own fact, never the later run's
    const reworded = { rows: { 'dry-1': { say: { [pair]: { say: 'A reworded made-up line stands here.', reader: yes } } } } };
    expect(rowOf(makeWith(reworded, runs), pair)).toMatchObject({ say: 'A reworded made-up line stands here.', fact: two.fact });
    // a "no" to it in the later run still takes it out of both: a reader's, or the design thread's
    expect(rowOf(makeWith(reworded, [runWith(), runOf('dry-2', pair, { change: later, score: refusedBy(pair) })]), pair)).toBe(undefined);
    expect(rowOf(makeWith({ rows: { ...reworded.rows, 'dry-2': { dropPairs: [pair] } } }, runs), pair)).toBe(undefined);
    // given the other way round, the row of the run given first stands
    expect(rowOf(makeWith({}, [runOf('dry-2', pair, { change: later }), runWith()]), pair)).toMatchObject(later);
    // the first run's source, another source in the second run, the first one found again in the third: the first run's row stands, and both later rows are spares
    const three = [runWith(), runOf('dry-2', pair, { change: other }), runOf('dry-3', pair, { change: later })];
    expect(rowOf(makeWith({}, three), pair)).toMatchObject({ url: two.url, say: two.say, fact: two.fact });
    expect(livingOver({ runs: three, decisions: {}, list }).spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }, { run: 'dry-3', pair, from: 'dry-1' }]);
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

  it('PLANTED (review QC-5): a reader\'s "no" to a company in a place holds in every run, whichever run came first', () => {
    const place = 'building-crews';
    const crews = world.run.placeRecords.find((p) => p.id === place);
    const { symbol } = crews.companies.find((c) => c.outcome === 'belongs');
    const symbolsOf = (record) => { const entry = record.companies.find((c) => c.place === place); return [...entry.smaller, ...entry.big].map((c) => c.symbol); };
    const refusedFirst = runWith(scoreWith({ no1: (key) => ({ [idOfCompany(key, place, symbol)]: ['c2'] }) }));
    expect(symbolsOf(makeWith({}, [runWith()]))).toContain(symbol);
    expect(symbolsOf(makeWith({}, [refusedFirst]))).not.toContain(symbol);
    // a later run reads the place again, and its readers pass the company
    const again = { name: 'dry-2', pairRecords: [], placeRecords: [structuredClone(crews)], score: { planted: { ok: true }, rows: [], companies: [] } };
    expect(symbolsOf(makeWith({}, [refusedFirst, again]))).not.toContain(symbol);
    expect(symbolsOf(makeWith({}, [again, refusedFirst]))).not.toContain(symbol);
    // with no "no" in either run the company stays
    expect(symbolsOf(makeWith({}, [runWith(), again]))).toContain(symbol);
    expect(failsOf(makeWith({}, [refusedFirst, again]))).toEqual([]);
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

  it('PLANTED (builder, round 4): a changed sentence and a company\'s line keep their long dash in the record', () => {
    const dash = String.fromCodePoint(0x2014);
    const { pair } = items[0];
    const say = `A reworded made-up line${dash}day and night${dash}stands here.`;
    const reworded = makeWith({ rows: { 'dry-1': { say: { [pair]: { say, reader: yes } } } } }, [runWith()]);
    expect(rowOf(reworded, pair).say).toBe(say);
    expect(failsOf(reworded)).toEqual([]);
    // a company's line
    const withLine = structuredClone(makeWith({}, [runWith()]));
    const firm = withLine.companies.find((c) => c.smaller.length > 0).smaller[0];
    firm.does = `Made-up lines${dash}and more`;
    expect(failsOf(withLine)).toEqual([]);
    firm.does = `Made-up lines${String.fromCodePoint(0x2015)}and more`;
    expect(failsOf(withLine)).toEqual([expect.stringMatching(/^does_missing:/)]);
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
  /** The first run, with one pair's row fitting its first map alone (code's own check 5 left the other out). */
  const firstOnOneMap = (pair, b) => ({ ...runWith(), pairRecords: world.run.pairRecords.map((r) => (r.id !== pair ? r : { ...r, maps: r.maps.map((m) => (m.place === b.place && m.group === b.group ? { ...m, fits: false } : m)) })) });

  it('PLANTED (review RC-1): the file takes a pair from one run, whole: a later run\'s row comes in only when the earlier one has no map left', () => {
    const two = items.find((i) => i.claims.length === 2);
    const { pair } = two;
    const [a, b] = two.claims.map(({ place, group }) => ({ place, group }));
    const later = { say: 'A later made-up line stands here.', fact: 'Sample Corp sells sample parts to Made Up Co.' };
    const first = firstOnOneMap(pair, b);
    const second = runOf('dry-2', pair, { change: later });
    // with no "no" the first run's row stands on its one map, and the later row, on both maps, is a spare
    expect(rowOf(makeWith({}, [first, second]), pair)).toMatchObject({ say: two.say, fact: two.fact, on: [a] });
    expect(livingOver({ runs: [first, second], decisions: {}, list }).spares).toEqual([{ run: 'dry-2', pair, from: 'dry-1' }]);
    // the design thread takes that map off the source in its answer to the later sheet: the first run's row has no map
    // left, and the later run's row stands on the other map, whole: its own sentence beside its own fact
    const offA = { rows: { 'dry-2': { dropMaps: { [pair]: [a] } } } };
    expect(rowOf(makeWith(offA, [first, second]), pair)).toMatchObject({ ...later, on: [b] });
    const over = livingOver({ runs: [first, second], decisions: offA, list });
    expect(over.pairs.get(pair).run).toBe('dry-2');
    expect(over.outElsewhere).toEqual([{ run: 'dry-1', pair, whole: true, maps: [two.claims[0]] }]);
    expect(over.spares).toEqual([]);
    // the same when a reader of a third run says no to that map
    const third = runOf('dry-3', pair, { score: okScore([pair], { [pair]: { claimsOut: [two.claims[0]] } }) });
    const three = livingOver({ runs: [first, second, third], decisions: {}, list });
    expect(three.pairs.get(pair)).toMatchObject({ run: 'dry-2', say: later.say, on: [b] });
    expect(three.spares).toEqual([{ run: 'dry-3', pair, from: 'dry-2' }]);
    // never one run's sentence beside another run's fact
    for (const record of [makeWith({}, [first, second]), makeWith(offA, [first, second]), makeWith({}, [first, second, third])]) {
      const row = rowOf(record, pair);
      expect([[two.say, two.fact], [later.say, later.fact]]).toContainEqual([row.say, row.fact]);
    }
  });

  it('PLANTED (reviews RC-3, RC-4, RC-5): a changed sentence whose row is not the one the file has is not used, is named, and refuses nothing', () => {
    const { pair } = items[0];
    const say = (text) => ({ say: { [pair]: { say: text, reader: yes } } });
    const again = runOf('dry-2', pair);
    const elsewhere = runOf('dry-2', pair, { change: other });
    // under the run that found the same source again
    const under2 = { rows: { 'dry-2': say('A reworded made-up line stands here.') } };
    expect(rowOf(makeWith(under2, [runWith(), again]), pair).say).toBe(items[0].say);
    expect(livingOver({ runs: [runWith(), again], decisions: under2, list }).unusedSay).toEqual([{ run: 'dry-2', pair, held: 'dry-1' }]);
    // under a run whose row is a spare from another source
    expect(rowOf(makeWith(under2, [runWith(), elsewhere]), pair)).toMatchObject({ say: items[0].say, url: items[0].url });
    expect(livingOver({ runs: [runWith(), elsewhere], decisions: under2, list }).unusedSay).toEqual([{ run: 'dry-2', pair, held: 'dry-1' }]);
    // under a run whose row a "no" in another run took out
    const under1 = { rows: { 'dry-1': say('A reworded made-up line stands here.') } };
    const refused = [runWith(), elsewhere, runOf('dry-3', pair, { score: refusedBy(pair) })];
    expect(livingOver({ runs: refused, decisions: under1, list }).unusedSay).toEqual([{ run: 'dry-1', pair, held: null }]);
    expect(rowOf(makeWith(under1, refused), pair)).toMatchObject({ ...other, say: items[0].say });
    // it comes into use the moment its row is the one the file has
    const nowFirstOut = { rows: { ...under2.rows, 'dry-1': { dropPairs: [pair] } } };
    expect(rowOf(makeWith(nowFirstOut, [runWith(), elsewhere]), pair)).toMatchObject({ ...other, say: 'A reworded made-up line stands here.' });
    expect(livingOver({ runs: [runWith(), elsewhere], decisions: nowFirstOut, list }).unusedSay).toEqual([]);
    // the words the command and the sheet print for it
    expect(unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })).toBe(`the sentence the answer changes under the run "dry-2" for ${pair} is not used: the row of the run "dry-1" comes first for that pair`);
    expect(unusedSayLineOf({ run: 'dry-1', pair, held: null })).toBe(`the sentence the answer changes under the run "dry-1" for ${pair} is not used: that row is out`);
    const notes = [];
    recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), again], decisions: under2, onNote: (line) => notes.push(line) });
    expect(notes).toEqual([unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })]);
    // an answer that changes a sentence under one run and takes a map off under another is taken (review RC-5)
    const two = items.find((i) => i.claims.length === 2);
    const mixed = { rows: {
      'dry-2': { say: { [two.pair]: { say: 'A reworded made-up line stands here.', reader: yes } } },
      'dry-3': { dropMaps: { [two.pair]: [{ place: two.claims[0].place, group: two.claims[0].group }] } },
    } };
    const mixedRecord = makeWith(mixed, [runWith(), runOf('dry-2', two.pair), runOf('dry-3', two.pair)]);
    expect(rowOf(mixedRecord, two.pair)).toMatchObject({ say: two.say, on: [{ place: two.claims[1].place, group: two.claims[1].group }] });
  });

  it('PLANTED (review SB-4): a sentence changed for a row that is out is told as out, also where an earlier run has the pair, and every unused sentence is told', () => {
    const [one, two] = items;
    const changed = (pair, text) => ({ [pair]: { say: text, reader: yes } });
    // the first run has the pair; the second finds it at another link, and a reader of the third says no to that link
    const runs = [runWith(), runOf('dry-2', one.pair, { change: other }), runOf('dry-3', one.pair, { change: other, score: refusedBy(one.pair) })];
    const decisions = { rows: { 'dry-2': { say: changed(one.pair, 'A reworded made-up line stands here.') } } };
    const over = livingOver({ runs, decisions, list });
    expect(over.pairs.get(one.pair).run).toBe('dry-1');
    expect(over.unusedSay).toEqual([{ run: 'dry-2', pair: one.pair, held: null }]);
    expect(rowOf(makeWith(decisions, runs), one.pair)).toMatchObject({ say: one.say, url: one.url });
    // two sentences that are not used are two lines
    const both = { rows: { 'dry-2': { say: { ...changed(one.pair, 'A reworded made-up line stands here.'), ...changed(two.pair, 'Another reworded made-up line stands here.') } } } };
    const notes = [];
    recordOf({ readOn: TEST_TODAY, list, runs: [runWith(), { ...runWith(), name: 'dry-2' }], decisions: both, onNote: (line) => notes.push(line) });
    expect(notes).toHaveLength(2);
    expect([...notes].sort()).toEqual([one.pair, two.pair].map((pair) => unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })).sort());
    // the line's words say which run's row comes first, and nothing of what the file keeps
    expect(notes[0]).toContain(': the row of the run "dry-1" comes first for that pair');
    expect(notes[0]).not.toContain('the file keeps');
  });

  it('PLANTED (reviews RC-3, RC-4): the command says which changed sentence is not used, and writes the record all the same', async () => {
    const folders = [];
    const later = '2026-12-31';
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
    const file = path.join(folders[0].parent, 'record.json');
    const answerFile = path.join(folders[0].parent, 'answer.json');
    const { pair } = items[1];
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-2': { say: { [pair]: { say: 'A reworded made-up line stands here.', reader: yes } } } } }));
    const lines = [];
    expect(await main(['--write', folders[0].out.dir, folders[1].out.dir, '--decisions', answerFile], { log: (l) => lines.push(l), file, onLists })).toBe(0);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(`connections record: ${unusedSayLineOf({ run: 'dry-2', pair, held: 'dry-1' })}`);
    expect(lines[1]).toMatch(/^connections record: 16 living rows on \d+ map rows, companies in 3 places, 28 places; written$/);
    expect(rowOf(readRecord(file), pair).say).toBe(items[1].say);
    // the record's day is the last run's (lens X-25)
    expect(later).not.toBe(TEST_TODAY);
    expect(readRecord(file).readOn).toBe(later);
    // with the sentence changed under the run whose row the file has, nothing is said, and the sentence is in the file
    writeFileSync(answerFile, JSON.stringify({ rows: { 'dry-1': { say: { [pair]: { say: 'A reworded made-up line stands here.', reader: yes } } } } }));
    lines.length = 0;
    expect(await main(['--write', folders[0].out.dir, folders[1].out.dir, '--decisions', answerFile], { log: (l) => lines.push(l), file, onLists })).toBe(0);
    expect(lines).toHaveLength(1);
    expect(rowOf(readRecord(file), pair).say).toBe('A reworded made-up line stands here.');
  });
});

describe('held after the lens that plants faults: the record', () => {
  it('PLANTED (lens X-23): the record refuses a fifth row in a group, and lets a fourth be', () => {
    // the list has no group of five, so such a record is made by hand here: the rule is a second lock behind the list's
    const record = structuredClone(make());
    const [{ place, group }] = record.connections[0].on;
    const crowd = (n) => ({ ...record, connections: record.connections.slice(0, n).map((c) => ({ ...c, on: [{ place, group }] })) });
    expect(record.connections.length).toBeGreaterThan(GROUP_MAX);
    expect(failsOf(crowd(GROUP_MAX + 1))).toContain(`group_over_${GROUP_MAX}:${place}.${group}`);
    expect(failsOf(crowd(GROUP_MAX)).filter((f) => f.startsWith('group_over_'))).toEqual([]);
  });
});
