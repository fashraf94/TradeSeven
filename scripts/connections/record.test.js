// scripts/connections/record.test.js
//
// Connections, first build: the record. It holds every living row with its quote and each place's companies in their
// order; it is made from real runs whose readers passed their own check; a changed sentence goes through code's checks
// again; the market values and the price vendor's text never enter it; and it is held to the rules of sections 5 and 7.

import { afterAll, beforeAll, describe, it, expect } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { pairsOf, readList } from './list.mjs';
import { companyItemsOf, itemsOf, packOf, plantedOf, scoreOf } from './readers.mjs';
import { PLACES_MAX, RECORD_FILE, livingOf, main, orderOf, readRecord, readersOutOf, recordFailsOf, recordOf, recordTextOf } from './record.mjs';
import { TEST_TODAY, TEST_VENDOR_WORDS, answersOf, dryRunForTests, idOfCompany, idOfPair, idOfPlant } from './testing.mjs';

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
    ...rest.slice(3, 6).map((i) => ({ kind: 'plan_as_done', base: i.pair, text: 'In this made-up extract, Made Up Co plans to buy sample parts from Sample Corp once a made-up plant is built.', quote: 'Made Up Co plans to buy sample parts from Sample Corp' })),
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
const runWith = (score = scoreWith()) => ({ pairRecords: world.run.pairRecords, placeRecords: world.run.placeRecords, score });
const make = (decisions = {}, score = undefined) => recordOf({ readOn: TEST_TODAY, list, runs: [runWith(score)], decisions });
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
  });

  it('a later run\'s row counts first, a pair only the first run found stays, and a company is read as the last run read it', () => {
    const first = runWith();
    const pair = items[0].pair;
    const later = structuredClone(world.run.pairRecords.find((r) => r.id === pair));
    later.row.say = 'A later made-up line stands here.';
    const crews = structuredClone(world.run.placeRecords.find((p) => p.id === 'building-crews'));
    const dropped = crews.companies[0].symbol;
    crews.companies[0] = { ...crews.companies[0], outcome: 'left_out', why: 'not_belonging', does: null };
    crews.companies.push({ symbol: 'XTRA', name: 'Extra Co', side: 'smaller', extra: true, read: 'ok', shown: `XTRA ${TEST_VENDOR_WORDS}.`, value: 5, outcome: 'belongs', why: null, answer: { symbol: 'XTRA', belongs: true, does: 'Made-up extra lines', words: TEST_VENDOR_WORDS }, fails: [], does: 'Made-up extra lines' });
    const second = {
      pairRecords: [later],
      placeRecords: [crews],
      score: { planted: { ok: true }, rows: [{ pair, out: false, claimsOut: [] }], companies: [] },
    };
    const record = recordOf({ readOn: '2027-01-02', list, runs: [first, second] });
    expect(record.readOn).toBe('2027-01-02');
    expect(record.connections).toHaveLength(16);
    expect(record.connections.find((c) => idOf(c) === pair).say).toBe('A later made-up line stands here.');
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
