// scripts/connections/build.test.js
//
// Connections, first build: the file the screens read, and the rules the page's section 7 holds it to. The made file is
// what the record makes, byte for byte; a hand edit of it is a difference; and of the app's files one reads it, the
// Connections tab's (the second build, the plan thread's page of Dec 30, 2026, section 7).

import { afterAll, beforeAll, describe, it, expect, vi } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { CONNECTIONS_READ_ON, PLACES } from '../../src/data/connectionsMap.js';
import { MADE_FILE, MADE_FILE_NAME, USAGE, fileTextOf, main, mapFailsOf, mapOf } from './build.mjs';
import { GROUPS, GROUP_MAX, isLookedUp, pairsOf, readList } from './list.mjs';
import { companyItemsOf, itemsOf, packOf, plantedOf, scoreOf } from './readers.mjs';
import { RECORD_FILE, readRecord, recordFailsOf, recordOf, recordTextOf } from './record.mjs';
import { TEST_TODAY, TEST_VENDOR_WORDS, answersOf, dryRunForTests, idOfPlant } from './testing.mjs';

// The rows that make the file from a whole dry run take a second or two alone, too near the default 5 on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const onLists = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
const list = readList();
const made = [];
const tempDir = () => { const d = mkdtempSync(path.join(os.tmpdir(), 'cn-build-test-')); made.push(d); return d; };
afterAll(() => { for (const d of made) rmSync(d, { recursive: true, force: true }); });

let world;
let record;
let small;
beforeAll(async () => {
  // every pair the list looks up (85), and every place
  world = await dryRunForTests({ pairs: 100, placeIds: null });
  made.push(world.parent);
  const items = itemsOf(world.run.pairRecords);
  const companies = companyItemsOf(world.run.placeRecords);
  const withBuyer = items.filter((i) => i.buys !== 'together');
  const rest = items.filter((i) => !withBuyer.slice(0, 3).includes(i));
  const planted = plantedOf(items, [
    ...rest.slice(0, 3).map((i, n) => ({ kind: 'other_quote', base: i.pair, from: rest[n + 6].pair })),
    ...withBuyer.slice(0, 3).map((i) => ({ kind: 'switched', base: i.pair })),
    ...rest.slice(3, 6).map((i) => ({ kind: 'plan_as_done', base: i.pair, title: 'Made Up Co plans a made-up deal | Made Up Times', text: 'In this made-up extract, Made Up Co plans to buy sample parts from Sample Corp once a made-up plant is built.', quote: 'Made Up Co plans to buy sample parts from Sample Corp' })),
    ...rest.slice(6, 9).map((i) => ({ kind: 'one_as_all', base: i.pair, fact: 'Made Up Co and its whole trade buy sample parts from Sample Corp.' })),
  ]);
  const [one, two] = [1, 2].map((reader) => packOf({ items, planted, companies, reader, seed: 'dry-1', list }));
  const refuse = (key) => Object.fromEntries([...Array(12).keys()].map((plant) => [idOfPlant(key, plant), ['q1']]));
  const score = scoreOf({ keys: [one.key, two.key], answers: [answersOf(one.key, refuse(one.key)), answersOf(two.key, refuse(two.key))] });
  record = recordOf({ readOn: TEST_TODAY, list, runs: [{ ...world.run, score }] });
  // the same record with its first 24 pairs alone: the rules are read over it, since each look at a sentence is slow
  small = { ...record, connections: record.connections.slice(0, 24) };
}, 60_000);

const failsOf = (map) => mapFailsOf(map, { names: list.names, onLists });
const fullMap = () => structuredClone(mapOf(record, list));
const smallMap = () => structuredClone(mapOf(small, list));

describe('the file\'s data, from a record with every pair in it', () => {
  it('holds the record\'s places in the list\'s order, each as the founder approved it', () => {
    const map = fullMap();
    expect(map.readOn).toBe(TEST_TODAY);
    expect(map.places.map((p) => p.id)).toEqual(list.places.map((p) => p.id));
    for (const [i, p] of map.places.entries()) {
      const { id, name, picture, direction, offeredId } = list.places[i];
      expect(p).toMatchObject({ id, name, picture, direction, offeredId });
      expect(Object.keys(p)).toEqual(['id', 'name', 'picture', 'direction', 'offeredId', 'needs', 'boughtBy', 'goesWith', 'smaller', 'big']);
    }
    expect(failsOf(map)).toEqual([]);
  });

  it('puts a row on every map its pair stands on, in the list\'s own order of each group, with one sentence on both maps', () => {
    const map = fullMap();
    const rows = map.places.flatMap((p) => GROUPS.flatMap((g) => p[g].map((row) => ({ place: p.id, group: g, ...row }))));
    expect(record.connections).toHaveLength(85);
    expect(rows).toHaveLength(record.connections.reduce((n, c) => n + c.on.length, 0));
    const pairBetween = (a, b) => pairsOf(list.places).find((pair) => (pair.first === a && pair.second === b) || (pair.first === b && pair.second === a));
    let over = 0;
    for (const p of map.places) {
      const listed = list.places.find((x) => x.id === p.id);
      for (const g of GROUPS) {
        expect(p[g].map((r) => r.to)).toEqual(listed[g].filter((to) => p[g].some((r) => r.to === to)));
        for (const row of p[g]) expect(Object.keys(row)).toEqual(['to', 'say', 'fact', 'source', 'day', 'url']);
        // PLANTED: a group of the list may name more than four; the file takes the first four that live, in the list's order
        const living = listed[g].filter((to) => isLookedUp(pairBetween(p.id, to)));
        expect(p[g].map((r) => r.to), `${p.id}.${g}`).toEqual(living.slice(0, GROUP_MAX));
        if (living.length > GROUP_MAX) over += 1;
        // each row carries the list's own sentence for its pair
        for (const row of p[g]) expect(row.say, `${p.id}.${g}>${row.to}`).toBe(pairBetween(p.id, row.to).say);
      }
    }
    expect(over).toBeGreaterThan(0);
    // a pair cut from one map stays on the other
    const cut = record.connections.filter((c) => c.on.length === 1);
    expect(cut.length).toBeGreaterThan(0);
    for (const c of cut) expect(rows.filter((r) => (r.place === c.first && r.to === c.second) || (r.place === c.second && r.to === c.first)), `${c.first}__${c.second}`).toHaveLength(1);
    const twoMaps = pairsOf(list.places).filter((pair) => pair.rows.length === 2);
    let seen = 0;
    for (const pair of twoMaps) {
      const a = rows.find((r) => r.place === pair.first && r.to === pair.second);
      const b = rows.find((r) => r.place === pair.second && r.to === pair.first);
      if (!a || !b) continue;
      seen += 1;
      expect({ ...a, place: 0, group: 0, to: 0 }).toEqual({ ...b, place: 0, group: 0, to: 0 });
    }
    expect(seen).toBeGreaterThan(20);
  });

  it('PLANTED (lens X-27): a row stands on a map only under the group its record names there', () => {
    // a record as its own rules never let it be: a pair kept on a place's map under another group than the list's
    const c = record.connections.find((x) => x.on.length === 1);
    const [{ place, group }] = c.on;
    const to = c.first === place ? c.second : c.first;
    const moved = { ...record, connections: record.connections.map((x) => (x === c ? { ...x, on: [{ place, group: GROUPS.find((g) => g !== group) }] } : x)) };
    const groupsOf = (map) => GROUPS.filter((g) => map.places.find((p) => p.id === place)[g].some((row) => row.to === to));
    expect(groupsOf(mapOf(record, list))).toEqual([group]);
    expect(groupsOf(mapOf(moved, list))).toEqual([]);
  });

  it('keeps the quote, the title and the buyer in the record, and gives a big company no line', () => {
    const text = JSON.stringify(fullMap());
    expect(text).not.toContain('Made Up Co buys sample parts called'); // the quote
    expect(text).not.toContain('A made-up deal'); // the title
    expect(text).not.toMatch(/"(quote|title|buys|on)":/);
    expect(text).not.toContain(TEST_VENDOR_WORDS);
    const map = fullMap();
    for (const p of map.places) {
      for (const c of p.smaller) expect(Object.keys(c)).toEqual(['symbol', 'name', 'does']);
      for (const c of p.big) expect(Object.keys(c)).toEqual(['symbol', 'name']);
      expect(p.smaller.length).toBeLessThanOrEqual(3);
      expect(p.big.length).toBeLessThanOrEqual(4);
    }
    expect(map.places.reduce((n, p) => n + p.smaller.length + p.big.length, 0)).toBeGreaterThan(100);
  });
});

describe('the file\'s rules (section 7)', () => {
  const firstRow = (map) => { const p = map.places.find((x) => x.needs.length > 0); return { p, row: p.needs[0] }; };
  const changed = (change) => { const map = smallMap(); change(map); return failsOf(map); };

  it('pass the smaller record these rows are read over', () => {
    expect(failsOf(smallMap())).toEqual([]);
    expect(small.connections).toHaveLength(24);
  });

  it('28 places at most, and no row to a place that is not in the file', () => {
    expect(changed((m) => { m.places.push({ ...m.places[0], id: 'one-more' }); })).toContain('too_many_places');
    expect(changed((m) => { m.places.push({ ...m.places[0] }); })).toContain('place_twice');
    const gone = smallMap();
    const { p, row } = firstRow(gone);
    gone.places = gone.places.filter((x) => x.id !== row.to);
    expect(failsOf(gone)).toContain(`row_to_a_place_not_in_the_file:${p.id}.needs>${row.to}`);
    expect(changed((m) => { const f = firstRow(m); f.row.to = f.p.id; })).toEqual(expect.arrayContaining([expect.stringMatching(/^row_to_a_place_not_in_the_file:/)]));
  });

  it('at most four rows in a group, and a place once on a map', () => {
    const fails = changed((m) => {
      const p = m.places[0];
      const others = m.places.filter((x) => x.id !== p.id && !GROUPS.some((g) => p[g].some((r) => r.to === x.id)));
      const more = others.slice(0, 5 - p.needs.length).map((x) => ({ ...firstRow(m).row, to: x.id }));
      p.needs = [...p.needs, ...more];
    });
    expect(fails).toContain('group_over_4:needs:chips');
    expect(changed((m) => { const { p, row } = firstRow(m); p.goesWith = [...p.goesWith.slice(0, 3), { ...row }]; })).toEqual(expect.arrayContaining([expect.stringMatching(/^place_twice_on_one_map:/)]));
  });

  it('PLANTED (review QB-3): a kept text with a long dash is taken as it was kept, and a text that is not evened out is refused', () => {
    const dash = String.fromCodePoint(0x2014);
    const map = smallMap();
    const { p, row } = firstRow(map);
    // the pair's row on its other map, where it has one: a pair has one source on both its maps
    const back = map.places.find((x) => x.id === row.to);
    const backRow = GROUPS.flatMap((g) => back[g]).find((r) => r.to === p.id);
    const setSource = (source) => { row.source = source; if (backRow) backRow.source = source; };
    setSource(`Made Up${dash}Times`);
    expect(failsOf(map)).toEqual([]);
    setSource(`Made Up${String.fromCodePoint(0x2015)}Times`);
    expect(failsOf(map)).toContain(`no_source:${p.id}.needs>${row.to}`);
    setSource('Made  Up Times');
    expect(failsOf(map)).toContain(`no_source:${p.id}.needs>${row.to}`);
    // and a source changed on one of a pair's two maps alone is a difference of its own
    if (backRow) {
      setSource('Made Up Times');
      row.source = 'Sample Daily';
      expect(failsOf(map)).toEqual(expect.arrayContaining([expect.stringMatching(/^pair_differs_on_its_two_maps:/)]));
    }
  });

  it('at most three smaller and four big companies, each ticker on our lists', () => {
    const extra = { symbol: 'NVDA', name: 'Nvidia', does: 'Made-up power lines' };
    const crews = (m) => m.places.find((p) => p.id === 'building-crews');
    expect(crews(smallMap()).smaller).toHaveLength(3);
    expect(changed((m) => { crews(m).smaller.push(extra); })).toEqual(['smaller_over_3:building-crews']);
    expect(changed((m) => { crews(m).big.push({ symbol: 'NVDA', name: 'Nvidia' }); })).toEqual(['big_over_4:building-crews']);
    expect(changed((m) => { crews(m).big[0] = { symbol: 'NOSUCHTICKER', name: 'No Such' }; })).toEqual(['ticker_not_on_our_lists:NOSUCHTICKER:building-crews']);
    expect(changed((m) => { crews(m).big[0] = { ...crews(m).smaller[0] }; })).toEqual(['company_twice:building-crews']);
    expect(changed((m) => { crews(m).smaller[0].does = 'The best made-up power lines'; })).toEqual([expect.stringMatching(/^does_word:best:/)]);
    expect(changed((m) => { crews(m).smaller[0].does = 'x'.repeat(41); })).toEqual([expect.stringMatching(/^does_too_long:/)]);
    expect(changed((m) => { delete crews(m).smaller[0].does; })).toEqual([expect.stringMatching(/^does_missing:/)]);
    expect(changed((m) => { crews(m).big[0].name = ''; })).toEqual([expect.stringMatching(/^company_no_name:/)]);
  });

  it.each([
    ['a fact', 'fact', '', 'no_fact'],
    ['a name', 'source', '', 'no_source'],
    ['a day', 'day', undefined, 'no_day'],
    ['a day that is one', 'day', '06 May 2026', 'no_day'],
    ['an https link', 'url', 'http://made-up-times.example/x', 'no_https_link'],
    ['a link at all', 'url', '', 'no_https_link'],
    ['a sentence', 'say', '', 'no_say'],
  ])('a source with a fact, a name, a day and an https link on every row: a row without %s is refused', (_what, key, value, fail) => {
    const map = smallMap();
    const { p, row } = firstRow(map);
    row[key] = value;
    expect(failsOf(map)).toContain(`${fail}:${p.id}.needs>${row.to}`);
  });

  it('one sentence for a pair on both its maps', () => {
    const map = smallMap();
    const pair = pairsOf(list.places).find((x) => x.rows.length === 2 && small.connections.some((c) => c.first === x.first && c.second === x.second && c.on.length === 2));
    const [a, b] = pair.rows;
    const rowAt = (r) => map.places.find((p) => p.id === r.place)[r.group].find((x) => x.to === r.to);
    rowAt(a).say = 'Another made-up line stands on this map.';
    expect(failsOf(map)).toEqual([`pair_differs_on_its_two_maps:${a.place}.${a.group}>${a.to}`, `pair_differs_on_its_two_maps:${b.place}.${b.group}>${b.to}`]);
    const other = smallMap();
    const at = (r) => other.places.find((p) => p.id === r.place)[r.group].find((x) => x.to === r.to);
    at(b).url = 'https://another.example/page';
    expect(failsOf(other)).toHaveLength(2);
  });

  it.each([
    ['PLANTED: "will"', 'say', 'Chips will use machines in this made-up line.', 'say_word:will'],
    ['PLANTED: "every"', 'say', 'Every chip uses machines in this made-up line.', 'say_word:every'],
    ['PLANTED: a company named in the sentence', 'say', 'Nvidia chips are in this made-up line.', 'say_names_company:NVDA'],
    ['a digit in the sentence', 'say', 'Chips use 3 machines in this made-up line.', 'say_holds_a_digit'],
    ['two sentences', 'say', 'Chips use machines. This is a made-up line.', 'say_not_one_sentence'],
    ['"could" in the fact', 'fact', 'Made Up Co could buy sample parts from Sample Corp.', 'fact_word:could'],
    ['a fact with no period', 'fact', 'Made Up Co buys sample parts from Sample Corp', 'fact_not_one_sentence'],
    ['a fact that is too long', 'fact', 'Made Up Co buys sample parts and more sample parts and more of them from Sample Corp.', 'fact_too_long'],
    ['a source name that is too long', 'source', 'Made Up Times Made Up Times Made Up', 'source_too_long'],
  ])('the word rules of section 5: %s is refused', (_what, key, value, fail) => {
    const map = smallMap();
    const { p, row } = firstRow(map);
    row[key] = value;
    expect(failsOf(map)).toContain(`${fail}:${p.id}.needs>${row.to}`);
  });

  it('the run\'s day goes with the rows, and a place keeps its shape', () => {
    expect(changed((m) => { m.readOn = null; })).toEqual(['read_on']);
    expect(changed((m) => { m.readOn = '2027-02-30'; })).toEqual(['read_on']);
    expect(failsOf({ readOn: TEST_TODAY, places: [] })).toEqual(['read_on']);
    expect(failsOf({ readOn: null, places: [] })).toEqual([]);
    expect(changed((m) => { m.places[0].name = ''; })).toContain('place_name:chips');
    expect(changed((m) => { m.places[0].offeredId = ''; })).toContain('place_offeredId:chips');
    expect(changed((m) => { delete m.places[0].goesWith; })).toContain('no_goesWith:chips');
    expect(changed((m) => { m.places[0].big = null; })).toContain('companies_shape:chips');
    for (const none of [null, {}, { places: 'none' }]) expect(failsOf(none)).toEqual(['map_shape']);
  });
});

describe('the made file\'s text', () => {
  it('reads back as the very data it was made from, whatever marks its texts hold', async () => {
    const map = smallMap();
    const place = map.places.find((p) => p.needs.length > 0);
    place.needs[0].fact = 'It\'s a made-up fact with a back\\slash, a "double mark" and a ${dollar}.';
    place.needs[0].source = `Caf${String.fromCodePoint(0xe9)} Times`;
    const text = fileTextOf(map);
    const dir = tempDir();
    const file = path.join(dir, 'made.mjs');
    writeFileSync(file, text);
    const read = await import(pathToFileURL(file).href);
    expect(read.CONNECTIONS_READ_ON).toBe(map.readOn);
    expect(read.PLACES).toEqual(map.places);
    expect(Object.keys(read).sort()).toEqual(['CONNECTIONS_READ_ON', 'PLACES']);
  });

  it('keeps a line end out of a text, so no text can end its own line of the file', async () => {
    const map = smallMap();
    const place = map.places.find((p) => p.needs.length > 0);
    place.needs[0].fact = `A made-up fact.',\n  evil: require('x'),${String.fromCodePoint(0x2028)}// and more`;
    const text = fileTextOf(map);
    const dir = tempDir();
    const file = path.join(dir, 'made.mjs');
    writeFileSync(file, text);
    const read = await import(pathToFileURL(file).href);
    expect(read.PLACES.find((p) => p.id === place.id).needs[0].fact).toBe('A made-up fact.\',   evil: require(\'x\'), // and more');
    expect(text.split('\n')).toHaveLength(fileTextOf(smallMap()).split('\n').length);
  });

  it('says in its head that it is made, by what, and that nobody edits it by hand', () => {
    const text = fileTextOf({ readOn: null, places: [] });
    expect(text.split('\n').slice(0, 6)).toEqual([
      '// src/data/connectionsMap.js',
      '//',
      '// MADE BY scripts/connections/build.mjs FROM scripts/connections/record.json, scripts/connections/list.json AND',
      '// scripts/connections/places.json.',
      '// NOBODY EDITS THIS FILE BY HAND: change the record, then run `node scripts/connections/build.mjs --write`.',
      '// `node scripts/connections/build.mjs --check` reads a hand edit as a difference.',
    ]);
    // "goes with" in the file's head is the plan thread's wording of 31 Dec 2026, and no company changes sides
    expect(text).toContain('`goesWith`: the two are used, bought, sold or built\n// together, or one of them uses the other)');
    expect(text).toContain('// no company changes sides). A group holds at most four rows.');
    expect(text).not.toMatch(/neither is the other|side by side/);
    expect(text).toContain('export const CONNECTIONS_READ_ON = null; // the run\'s day; null while no row has been read\n');
    expect(text.endsWith('export const PLACES = [\n];\n')).toBe(true);
    expect(fileTextOf(fullMap())).toContain(`export const CONNECTIONS_READ_ON = '${TEST_TODAY}'; // the run's day`);
    expect(fileTextOf(fullMap())).toBe(fileTextOf(fullMap())); // no clock in it
  });
});

describe('the command', () => {
  /** The command over files in a temp folder: the record given, and the made file as `--write` leaves it. */
  const inTemp = (rec) => {
    const dir = tempDir();
    const recordFile = path.join(dir, 'record.json');
    const madeFile = path.join(dir, 'connectionsMap.js');
    writeFileSync(recordFile, recordTextOf(rec));
    const lines = [];
    const io = { recordFile, madeFile, list, onLists, log: (l) => lines.push(['log', l]), error: (l) => lines.push(['error', l]) };
    return { recordFile, madeFile, lines, io };
  };

  it('--write makes the file, and --check then finds it as written', async () => {
    const { madeFile, lines, io } = inTemp(small);
    expect(await main(['--write'], io)).toBe(0);
    expect(readFileSync(madeFile, 'utf8')).toBe(fileTextOf(mapOf(small, list)));
    expect(await main(['--check'], io)).toBe(0);
    expect(lines).toEqual([['log', `Wrote ${MADE_FILE_NAME}.`], ['log', `${MADE_FILE_NAME} matches.`]]);
  });

  it('PLANTED: a hand edit of the made file is a difference, down to one letter', async () => {
    const { madeFile, lines, io } = inTemp(small);
    await main(['--write'], io);
    const text = readFileSync(madeFile, 'utf8');
    const at = text.indexOf('made-up line.');
    for (const edited of [
      `${text.slice(0, at)}Made-up line.${text.slice(at + 13)}`, // one letter of a sentence
      text.replace('2026-04-30', '2026-04-29'), // one day
      text.replace('needs: [', 'needs:  ['), // one space
      `${text}\n`, // one line more
      text.slice(0, -1), // one line end less
      '',
    ]) {
      writeFileSync(madeFile, edited);
      expect(await main(['--check'], io)).toBe(1);
      expect(lines.at(-1)).toEqual(['error', `${MADE_FILE_NAME} differs from what the script writes. Nobody edits it by hand: change the record and run --write`]);
    }
    // the edit undone: the file matches again
    writeFileSync(madeFile, text);
    expect(await main(['--check'], io)).toBe(0);
  }, 30_000);

  it('a file that is not there is a difference; Windows line ends alone are none', async () => {
    const { madeFile, io } = inTemp(small);
    expect(await main(['--check'], io)).toBe(1);
    await main(['--write'], io);
    writeFileSync(madeFile, readFileSync(madeFile, 'utf8').replace(/\n/g, '\r\n'));
    expect(await main(['--check'], io)).toBe(0);
  });

  it('makes no file from a record that breaks a rule', async () => {
    const bad = structuredClone(small);
    bad.connections[0].say = 'Every made-up line will stand here.';
    const { madeFile, lines, io } = inTemp(bad);
    expect(await main(['--write'], io)).toBe(1);
    expect(() => readFileSync(madeFile)).toThrow();
    expect(lines[0][0]).toBe('error');
    // the sentence is no longer the list's own for its pair, and it holds two words a sentence never holds
    expect(lines[0][1]).toMatch(/^connections build: the record breaks 3 rules, so no file is made: /);
    for (const rule of ['say_word:every:', 'say_word:will:', 'say_is_not_the_list_s:']) expect(lines[0][1]).toContain(rule);
    expect(await main(['--check'], io)).toBe(1);
    const { io: none } = inTemp(small);
    writeFileSync(none.recordFile, '{ not json');
    expect(await main(['--write'], none)).toBe(1);
  });

  it.each([[[]], [['--check', '--write']], [['--help']], [['check']]])('answers %j with how to say it', async (argv) => {
    const lines = [];
    expect(await main(argv, { error: (l) => lines.push(l), list, onLists })).toBe(2);
    expect(lines).toEqual([USAGE]);
  });
});

describe('the file in the repository', () => {
  const madeMap = { readOn: CONNECTIONS_READ_ON, places: PLACES };

  it('is what the committed record makes: nobody has edited it by hand', async () => {
    const lines = [];
    expect(await main(['--check'], { log: (l) => lines.push(l), error: (l) => lines.push(l) })).toBe(0);
    expect(lines).toEqual([`${MADE_FILE_NAME} matches.`]);
    expect(readFileSync(MADE_FILE, 'utf8').replace(/\r\n/g, '\n')).toBe(fileTextOf(mapOf(readRecord(), list)));
    expect(recordFailsOf(readRecord(), { list, onLists })).toEqual([]);
    expect(RECORD_FILE.replace(/\\/g, '/').endsWith('scripts/connections/record.json')).toBe(true);
  });

  it('keeps every rule of section 7', () => {
    expect(mapFailsOf(madeMap, { names: list.names, onLists })).toEqual([]);
    expect(PLACES.length).toBeLessThanOrEqual(28);
    const ids = PLACES.map((p) => p.id);
    for (const p of PLACES) {
      for (const g of GROUPS) {
        expect(p[g].length).toBeLessThanOrEqual(4);
        for (const row of p[g]) {
          expect(ids).toContain(row.to);
          expect(row.fact).toBeTruthy();
          expect(row.source).toBeTruthy();
          expect(row.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          expect(row.url).toMatch(/^https:\/\//);
          const back = PLACES.find((x) => x.id === row.to);
          const other = GROUPS.flatMap((x) => back[x]).find((r) => r.to === p.id);
          if (other) expect(other.say).toBe(row.say);
        }
      }
      expect(p.smaller.length).toBeLessThanOrEqual(3);
      expect(p.big.length).toBeLessThanOrEqual(4);
      for (const c of [...p.smaller, ...p.big]) expect(onLists(c.symbol), c.symbol).toBe(true);
    }
  });

  it('holds each place as the founder approved it: its name, its picture, its direction', () => {
    for (const p of PLACES) {
      const listed = list.places.find((x) => x.id === p.id);
      expect(listed, p.id).toBeDefined();
      expect({ name: p.name, picture: p.picture, direction: p.direction, offeredId: p.offeredId }).toEqual({ name: listed.name, picture: listed.picture, direction: listed.direction, offeredId: listed.offeredId });
    }
  });

  it('of the files under src/ and api/ that ship, one reads it: the Connections tab\'s', () => {
    const CODE = /\.(?:js|jsx|mjs|cjs|ts|tsx)$/;
    // Taken by its path in quotes, whatever takes it: an import, an import(), a glob. A comment that names it takes nothing, and a test may read it.
    const TAKES = /['"`][^'"`\n]*\/connectionsMap(?:\.js)?['"`]/;
    const readers = [];
    let read = 0;
    for (const top of ['src', 'api']) {
      for (const entry of readdirSync(path.join(REPO, top), { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !CODE.test(entry.name)) continue;
        const file = path.join(entry.parentPath ?? entry.path, entry.name);
        read += 1;
        if (!/\.test\.\w+$/.test(entry.name) && TAKES.test(readFileSync(file, 'utf8'))) readers.push(path.relative(REPO, file).replace(/\\/g, '/'));
      }
    }
    expect(read).toBeGreaterThan(1000); // the walk did reach the code
    expect(readers).toEqual(['src/components/CommandCenter/sections/Connections.jsx']);
  }, 60_000);
});
