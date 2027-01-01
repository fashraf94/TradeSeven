// scripts/connections/list.test.js
//
// Connections, first build: the list. Since 31 Dec 2026 it is two files: `list.json`, the design thread's list of that
// day, copied byte for byte (the plan thread's page of 31 Dec 2026, 12:03 PM), and `places.json`, the plan thread's
// list of 30 Dec 2026 (section 10), of which only each place's name, picture, direction and offered id are still read.
// Both are held to their bytes and to their counts here, and how the run reads them.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import {
  BIG_MAX, BUYS, GROUPS, GROUP_MAX, LIST_FILE, PLACES_FILE, SMALLER_MAX, companiesOf, firstLookupsOf, fitsGroup, isLookedUp, lookUpsOf, makeList, orderBySide,
  pairIdOf, pairsOf, readList, runOrderOf, sideOf,
} from './list.mjs';

const list = readList();
const { places, names } = list;
const pairs = pairsOf(places);
const rowsOf = (p) => GROUPS.flatMap((group) => p[group].map((to) => ({ place: p.id, group, to })));
const sha = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const lf = (file) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
/** The 14 pairs that live after run 1b: the list has no question for them, and no run looks them up again. */
const LIVING = [
  'chip-factories__chips', 'chips__design-software', 'chips__materials-and-gases', 'chips__chip-making-machines', 'chip-making-machines__chip-factories',
  'testing-and-packaging__copper', 'machine-parts__materials-and-gases', 'factory-robots__chip-factories', 'power-plants__nuclear-fuel',
  'power-plants__grid-equipment', 'power-plants__building-crews', 'grid-equipment__power-lines', 'heavy-machines__copper', 'materials-and-gases__hospitals',
];

describe('the list, as the design thread gave it on 31 Dec 2026', () => {
  it('PLANTED: is the file as it was copied, byte for byte: its length and its hash are the page\'s', () => {
    // the list the plan thread's page of 31 Dec 2026, 12:03 PM names (73,972 bytes, hash 9bac1729...), with the eighteen
    // sentences of the design thread's file of that day, 4:41 PM, set in letter for letter and no other byte changed:
    // seventeen cut to what their source shows, and the sentence of heavy-machines__copper as run 1b's readers read it
    // (line ends read as one kind). Since 1 Jan 2027 it also holds the 11 company lines of the design thread's file of
    // that day that one fresh reader passed, set in letter for letter and no other byte changed (the plan thread's page
    // of 1 Jan 2027, section 3). A change to any id, sentence, question, group, company or line is a change to this
    // number, and is the design thread's to make
    const text = lf(LIST_FILE);
    expect(Buffer.byteLength(text, 'utf8')).toBe(74011);
    expect(sha(text)).toBe('30e4f410f90202f04113ef2ee5a20167250ab0400ad360d94ab57d7f70efc644');
  });

  it('PLANTED: the eighteen sentences of the design thread\'s file of 31 Dec 2026, 4:41 PM stand under their own pairs, letter for letter', () => {
    // the seventeen pairs that file marks as changed, in its order, and the one that got back the sentence of run 1b.
    // The hash was taken from THE DESIGN THREAD'S FILE (each id with its sentence, as JSON), not from this list: a
    // sentence under another pair, or with one letter changed, makes another hash, which the hash of the whole file
    // above (taken from the list itself) could not tell
    const SET_IN = [
      'materials-and-gases__chip-factories', 'chip-factories__water', 'power-plants__chip-factories', 'chip-factories__building-crews', 'cooling__copper',
      'grid-equipment__copper', 'data-centers__building-crews', 'copper__water', 'natural-gas__pipelines', 'materials-and-gases__nuclear-fuel', 'hospitals__water',
      'phones__home-internet', 'chips__cars', 'memory__data-centers', 'data-centers__grid-equipment', 'building-crews__copper', 'homes__building-crews', 'heavy-machines__copper',
    ];
    expect(new Set(SET_IN).size).toBe(18);
    const sayOf = new Map(pairs.map((p) => [p.id, p.say]));
    expect(sha(JSON.stringify(SET_IN.map((id) => [id, sayOf.get(id)])))).toBe('7773ad9405550b713dbb651a29cae48cd2e650d9dcb34de0881959b1387f8a0b');
  });

  it('PLANTED: the company lines of the design thread\'s file of 1 Jan 2027 that one fresh reader passed stand under their own place and ticker, letter for letter; one it did not pass is not set in', () => {
    // the 11 of that file's twelve new lines that the reader said yes to, in the file's order. The hash was taken from
    // THE DESIGN THREAD'S FILE (each place and ticker with its line, as JSON), not from this list: a line under another
    // company, or with one letter changed, makes another hash
    const SET_IN = [
      ['chips', 'RMBS'],
      ['natural-gas', 'RRC'],
      ['natural-gas', 'AR'],
      ['materials-and-gases', 'AXTI'],
      ['heavy-machines', 'OSK'],
      ['memory', 'RMBS'],
      ['cooling', 'SPXC'],
      ['factory-robots', 'SYM'],
      ['design-software', 'PDFS'],
      ['fast-links', 'MTSI'],
      ['home-internet', 'TDS'],
    ];
    expect(SET_IN).toHaveLength(11);
    const doesOf = (place, symbol) => places.find((p) => p.id === place).does[symbol];
    expect(sha(JSON.stringify(SET_IN.map(([place, symbol]) => [place, symbol, doesOf(place, symbol)])))).toBe('9d247cc9f44179a05de666dc6d997ab28abdc6d346b00e55ab76e9a3f6f4df0a');
    // the reader said no to the others: each keeps the line the list had
    const NOT_SET_IN = [
      ['fast-links', 'CRDO', 'Fast cables and the chips inside them'],
    ];
    expect(SET_IN.length + NOT_SET_IN.length).toBe(12);
    for (const [place, symbol, line] of NOT_SET_IN) expect(doesOf(place, symbol), `${place} ${symbol}`).toBe(line);
  });

  it('holds 28 places, 99 pairs with a row on both their places\' maps, 7 pairs left out and 148 companies', () => {
    expect(places).toHaveLength(28);
    expect(pairs).toHaveLength(99);
    expect(places.flatMap(rowsOf)).toHaveLength(198);
    expect(list.leftOut).toHaveLength(7);
    expect(new Set(places.flatMap((p) => [...p.smaller, ...p.big])).size).toBe(148);
    expect(places.reduce((n, p) => n + p.smaller.length + p.big.length, 0)).toBe(152);
    expect(Object.keys(names)).toHaveLength(148);
  });

  it('PLANTED: a pair\'s id is the list\'s own, never worked out from the groups: every id, in the list\'s order, is held by one hash', () => {
    const json = JSON.parse(lf(LIST_FILE));
    // the ids as the file writes them, and as the run reads them: the same, in the same order
    expect(pairs.map((p) => p.id)).toEqual(json.pairs.map((p) => p.id));
    expect(pairs.map((p) => [p.first, p.second])).toEqual(json.pairs.map((p) => [p.first, p.second]));
    for (const p of pairs) expect(p.id).toBe(pairIdOf(p.first, p.second));
    expect(sha(pairs.map((p) => p.id).join('\n'))).toBe('37a9d3c800f394a57c0a4c0cf5c6dab5865001176d181c2c8344e95b39eaccf4');
    // run 1b's rows keep their names: the 14 pairs that live after it are in the list under the ids that run gave them
    expect(pairs.filter((p) => !isLookedUp(p)).map((p) => p.id)).toEqual(LIVING);
    // a list of places that was not read has no pairs: nothing works an id out from the groups
    expect(() => pairsOf([...places])).toThrow(/never from the groups/);
    expect(() => pairsOf(places.map((p) => ({ ...p })))).toThrow(/never from the groups/);
  });

  it('looks up 85 pairs: 79 the first runs had and 6 new ones; 14 live after run 1b and have no question', () => {
    const count = (state) => pairs.filter((p) => p.state === state).length;
    expect([count('look up'), count('look up, new pair'), count('lives after run-1b')]).toEqual([79, 6, 14]);
    expect(lookUpsOf(pairs)).toHaveLength(85);
    for (const p of pairs) {
      expect(isLookedUp(p), p.id).toBe(p.state !== 'lives after run-1b');
      expect(p.ask === null, p.id).toBe(p.state === 'lives after run-1b');
    }
    expect(pairs.filter((p) => p.state === 'look up, new pair').map((p) => p.id)).toEqual([
      'phones__chip-factories', 'data-centers__nuclear-fuel', 'nuclear-fuel__water', 'materials-and-gases__nuclear-fuel', 'building-crews__business-software', 'business-software__home-internet',
    ]);
  });

  it('leaves seven pairs out: none of them is a pair of the list, in either order of its two places', () => {
    expect(list.leftOut).toEqual([
      'chips__power-plants', 'chip-making-machines__water', 'design-software__business-software', 'fast-links__cooling', 'machine-parts__copper', 'nuclear-fuel__heavy-machines',
      'nuclear-fuel__grid-equipment',
    ]);
    const joined = new Set(pairs.map((p) => [p.first, p.second].sort().join(' ')));
    for (const id of list.leftOut) expect(joined.has(id.split('__').sort().join(' ')), id).toBe(false);
  });

  it('gives every pair one reading and one row on each of its two places\' maps, in a group that fits the reading', () => {
    for (const p of pairs) {
      expect(BUYS, p.id).toContain(p.uses);
      expect(p.rows.map((r) => r.place).sort(), p.id).toEqual([p.first, p.second].sort());
      for (const r of p.rows) {
        expect(r.to, p.id).toBe(r.place === p.first ? p.second : p.first);
        expect(fitsGroup(r, p, p.uses), `${p.id} on ${r.place}.${r.group}`).toBe(true);
        expect(places.find((x) => x.id === r.place)[r.group], `${p.id} on ${r.place}.${r.group}`).toContain(r.to);
      }
    }
    expect(pairs.find((p) => p.id === 'chips__data-centers')).toMatchObject({ id: 'chips__data-centers', first: 'chips', second: 'data-centers', uses: 'second', state: 'look up', rows: [
      { place: 'chips', group: 'boughtBy', to: 'data-centers' },
      { place: 'data-centers', group: 'needs', to: 'chips' },
    ] });
    // every row of every place's groups is some pair's row, and no row is two pairs'
    const held = pairs.flatMap((p) => p.rows.map((r) => `${r.place} ${r.group} ${r.to}`));
    expect(new Set(held).size).toBe(198);
    expect(places.flatMap(rowsOf).map((r) => `${r.place} ${r.group} ${r.to}`).sort()).toEqual([...held].sort());
    expect(pairs.find((p) => p.id === 'data-centers__chips')).toBe(undefined);
  });

  it('points every row to one of the 28, and every place is pointed to, so no stop is a dead end', () => {
    const ids = new Set(places.map((p) => p.id));
    const pointed = new Set(places.flatMap(rowsOf).map((r) => r.to));
    for (const r of places.flatMap(rowsOf)) expect(ids.has(r.to), `${r.place}.${r.group} > ${r.to}`).toBe(true);
    expect([...ids].filter((id) => !pointed.has(id))).toEqual([]);
  });

  it('names more than four places for seven groups: the file takes the first four that live (record.mjs)', () => {
    expect(GROUP_MAX).toBe(4);
    expect(places.flatMap((p) => GROUPS.filter((g) => p[g].length > GROUP_MAX).map((g) => `${p.id}.${g} ${p[g].length}`))).toEqual([
      'chips.needs 5', 'chips.boughtBy 6', 'materials-and-gases.boughtBy 7', 'power-plants.boughtBy 6', 'building-crews.boughtBy 7', 'copper.boughtBy 8', 'water.boughtBy 7',
    ]);
  });

  it('has at most three smaller and four big companies in a place, each with a line of its own', () => {
    for (const p of places) {
      expect(p.smaller.length, p.id).toBeLessThanOrEqual(SMALLER_MAX);
      expect(p.big.length, p.id).toBeLessThanOrEqual(BIG_MAX);
      expect(Object.keys(p.does).sort(), p.id).toEqual([...p.smaller, ...p.big].sort());
      expect(typeof p.belongs === 'string' && p.belongs.length > 0, p.id).toBe(true);
    }
    expect(places.filter((p) => p.smaller.length < 2).map((p) => p.id)).toEqual(['design-software']);
    expect(places.filter((p) => p.big.length === 0).map((p) => p.id)).toEqual(['machine-parts']);
    // the company that changed sides by itself in run 1b stands on the big side now, by the list's own word
    expect(sideOf(places.find((p) => p.id === 'building-crews'), 'STRL')).toBe('big');
  });

  it('has every ticker on our lists', () => {
    const off = Object.keys(names).filter((s) => !RESEARCH_SESSION_UNIVERSE.has(s) || RESEARCH_SESSION_UNIVERSE.retired(s));
    expect(off).toEqual([]);
  });
});

describe('the places\' names, pictures and directions, as the founder approved them on 30 Dec 2026', () => {
  it('PLANTED (review T-8): the founder\'s words are held to the page: the file is the text that was copied, to the letter', () => {
    // the hash of the file as it was compared with the page's section 10, letter for letter, on 30 Dec 2026 (line ends
    // read as one kind). A change to any name, direction or picture is a change to this number, and is the founder's to make.
    const text = lf(PLACES_FILE);
    expect(text.length).toBe(10993);
    expect(sha(text)).toBe('36ec90c57cc29a27e6b5555a59b1cb3a43556c0a5e2c30dd7b67e627a797736b');
  });

  it('gives each place its name, picture, direction and offered id, and nothing else is read from that file', () => {
    const words = JSON.parse(lf(PLACES_FILE)).places;
    expect(places.map((p) => [p.id, p.name, p.picture, p.direction, p.offeredId])).toEqual(words.map((p) => [p.id, p.name, p.picture, p.direction, p.offeredId]));
    // the groups and the companies are list.json's: a change to the first runs' groups in places.json changes nothing
    const other = JSON.parse(lf(PLACES_FILE));
    other.places[0].needs = [];
    other.places[0].smaller = ['ZZZZ'];
    const again = readList(lf(LIST_FILE), JSON.stringify(other));
    expect(again.places[0].needs).toEqual(places[0].needs);
    expect(again.places[0].smaller).toEqual(places[0].smaller);
  });

  it('names an offered direction for 14 places, the one its picture is named after, and none for the other 14', () => {
    // That each of the 14 is the offered direction with the same text was checked against the catalogue when the list
    // was copied (the build's record has the count). This file does not import the catalogue: the guard of the offered
    // directions' folder lists by name every file that may
    const withOne = places.filter((p) => p.offeredId !== null);
    expect(withOne).toHaveLength(14);
    for (const p of withOne) expect(p.offeredId, p.id).toBe(p.picture);
    expect(places.filter((p) => p.offeredId === null)).toHaveLength(14);
    for (const p of places) expect(p.offeredId === null || /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.offeredId), p.id).toBe(true);
  });
});

describe('reading the list', () => {
  const copy = () => JSON.parse(lf(LIST_FILE));
  const broken = (change) => { const json = copy(); change(json); return () => readList(JSON.stringify(json)); };
  const pairAt = (j, id) => j.pairs.find((p) => p.id === id);

  it('refuses a list with a row to no place, a row to itself, a place twice on one map, or a place the two files do not both hold', () => {
    expect(broken((j) => { j.places[0].needs.push('nowhere'); })).toThrow(/points to nowhere/);
    expect(broken((j) => { j.places[0].goesWith.push('chips'); })).toThrow(/points to chips/);
    expect(broken((j) => { j.places[0].goesWith.push('chip-making-machines'); })).toThrow(/names chip-making-machines twice on its map/);
    expect(broken((j) => { j.places[1].id = 'chips'; })).toThrow(/do not hold the same places in the same order/);
    expect(broken((j) => { j.places.reverse(); })).toThrow(/do not hold the same places in the same order/);
    expect(broken((j) => { j.places.pop(); })).toThrow(/do not hold the same places in the same order/);
  });

  it('refuses a company with no name, no line or two sides, and a line for a company the place does not hold', () => {
    expect(broken((j) => { delete j.names.NVDA; })).toThrow(/NVDA has no name/);
    expect(broken((j) => { delete j.places[0].does.NVDA; })).toThrow(/NVDA has no line in chips/);
    expect(broken((j) => { j.places[0].big.push(j.places[0].smaller[0]); })).toThrow(/lists a company twice/);
    expect(broken((j) => { j.places[0].does.ZZZZ = 'A line for nobody'; })).toThrow(/has a line for ZZZZ/);
    expect(broken((j) => { delete j.places[0].belongs; })).toThrow(/chips has no belongs/);
  });

  it('PLANTED: refuses a pair whose id is not the one its two places make, a pair twice, and the same two places the other way round', () => {
    expect(broken((j) => { j.pairs[0].id = 'chips__somewhere-else'; })).toThrow(/is not named by its two places/);
    expect(broken((j) => { const p = j.pairs[0]; [p.first, p.second] = [p.second, p.first]; })).toThrow(/is not named by its two places/);
    expect(broken((j) => { j.pairs.push({ ...j.pairs[0] }); })).toThrow(/is there twice/);
    expect(broken((j) => { const p = j.pairs[0]; j.pairs.push({ ...p, id: `${p.second}__${p.first}`, first: p.second, second: p.first }); })).toThrow(/is there twice/);
  });

  it('refuses a pair with no reading, a row in a group that does not fit it, a row its place does not name, or no sentence', () => {
    expect(broken((j) => { pairAt(j, 'chips__data-centers').uses = 'both'; })).toThrow(/does not say who uses whom/);
    // data centers use chips: turned round, "bought by" on the chips' map no longer fits
    expect(broken((j) => { pairAt(j, 'chips__data-centers').uses = 'first'; })).toThrow(/does not fit who uses whom/);
    expect(broken((j) => { pairAt(j, 'chips__data-centers').maps[0].group = 'needs'; })).toThrow(/chips\.needs does not name data-centers/);
    expect(broken((j) => { pairAt(j, 'chips__data-centers').maps.pop(); })).toThrow(/no row on each of its two places' maps/);
    expect(broken((j) => { pairAt(j, 'chips__data-centers').say = ''; })).toThrow(/has no sentence/);
    expect(broken((j) => { pairAt(j, 'chips__data-centers').ask = 7; })).toThrow(/a question that is no text/);
  });

  it('refuses a row no pair holds, and a pair that is both in the list and left out', () => {
    expect(broken((j) => { j.pairs = j.pairs.filter((p) => p.id !== 'chips__data-centers'); })).toThrow(/chips\.boughtBy names data-centers, and no pair of the list holds that row/);
    expect(broken((j) => { j.leftOut.push('chips__data-centers'); })).toThrow(/is left out, and it is a pair of the list too/);
    expect(broken((j) => { j.leftOut.push('data-centers__chips'); })).toThrow(/is left out, and it is a pair of the list too/);
    expect(broken((j) => { j.leftOut.push(j.leftOut[0]); })).toThrow(/left out twice/);
  });

  it('starts a whole run with ten pairs from twenty different places, then every other pair it looks up, each once', () => {
    const lookUps = lookUpsOf(pairs);
    const first = firstLookupsOf(lookUps);
    expect(first).toHaveLength(10);
    expect(new Set(first.flatMap((p) => [p.first, p.second])).size).toBe(20);
    const order = runOrderOf(lookUps);
    expect(order.slice(0, 10)).toEqual(first);
    expect(order).toHaveLength(85);
    expect(new Set(order.map((p) => p.id)).size).toBe(85);
    // none of the 14 that live is among them
    expect(order.filter((p) => LIVING.includes(p.id))).toEqual([]);
  });

  it('names a place\'s companies with the list\'s short names, sides and lines', () => {
    const chips = places.find((p) => p.id === 'chips');
    expect(companiesOf(chips, names).map((c) => `${c.symbol}:${c.name}:${c.side}`)).toEqual(['RMBS:Rambus:smaller', 'SMTC:Semtech:smaller', 'MXL:MaxLinear:smaller', 'NVDA:Nvidia:big', 'AVGO:Broadcom:big', 'AMD:AMD:big']);
    for (const p of places) for (const c of companiesOf(p, names)) expect(c.does, `${c.symbol} in ${p.id}`).toBe(p.does[c.symbol]);
    expect([sideOf(chips, 'RMBS'), sideOf(chips, 'NVDA'), sideOf(chips, 'ZZZZ')]).toEqual(['smaller', 'big', null]);
  });

  it('makes a list from parts of its own, for the tests that build a small one', () => {
    const made = makeList({
      places: [
        { id: 'aa', name: 'A', picture: 'a', direction: 'a things', offeredId: null, belongs: 'makes a things', needs: ['bb'], boughtBy: [], goesWith: [], smaller: ['AAA'], big: [], does: { AAA: 'Makes a things' } },
        { id: 'bb', name: 'B', picture: 'b', direction: 'b things', offeredId: null, belongs: 'makes b things', needs: [], boughtBy: ['aa'], goesWith: [], smaller: [], big: [], does: {} },
      ],
      pairs: [{ id: 'aa__bb', first: 'aa', second: 'bb', uses: 'first', maps: [{ place: 'aa', group: 'needs', to: 'bb' }, { place: 'bb', group: 'boughtBy', to: 'aa' }], state: 'look up', say: 'A things run on b things.', ask: 'which a things use b things' }],
      names: { AAA: 'Aaa' },
    });
    expect(pairsOf(made.places)).toBe(made.pairs);
    expect(made.pairs[0].rows).toEqual([{ place: 'aa', group: 'needs', to: 'bb' }, { place: 'bb', group: 'boughtBy', to: 'aa' }]);
    expect(made.leftOut).toEqual([]);
  });
});

describe('a place\'s companies in their order, each on the side the list has it on', () => {
  const co = (symbol, value, side) => ({ symbol, value, side });

  it('puts the list\'s smaller ones first, the smallest first, and its big ones after, the biggest first', () => {
    expect(orderBySide([co('B1', 900, 'big'), co('S1', 30, 'smaller'), co('B2', 5000, 'big'), co('S2', 10, 'smaller'), co('S3', 20, 'smaller')])).toEqual({
      smaller: ['S2', 'S3', 'S1'], big: ['B2', 'B1'], spare: [], tooBig: [], moved: [],
    });
  });

  it('PLANTED (STRL in run 1b): a fourth smaller company never goes to the big side, however much room the big side has', () => {
    // run 1b: the list named four smaller companies for a place whose smaller side holds three. All four belonged, the
    // three smallest stayed, and the old order put the fourth with the big ones, where one had fallen out. Not any more
    const out = orderBySide([co('S1', 10, 'smaller'), co('S2', 20, 'smaller'), co('S3', 30, 'smaller'), co('S4', 40, 'smaller'), co('B1', 900, 'big'), co('B2', 800, 'big'), co('B3', 700, 'big')]);
    expect(out).toEqual({ smaller: ['S1', 'S2', 'S3'], big: ['B1', 'B2', 'B3'], spare: ['S4'], tooBig: [], moved: [] });
    // and a big one never goes to the smaller side, however small it is and however empty that side
    expect(orderBySide([co('B1', 5, 'big'), co('B2', 900, 'big')])).toEqual({ smaller: [], big: ['B2', 'B1'], spare: [], tooBig: [], moved: [] });
    // over every mix of sides and values of five companies, no company is given the side the list does not have it on
    for (let mask = 0; mask < 32; mask += 1) {
      const left = [3, 1, 4, 1.5, 9].map((value, i) => co(`C${i}`, value * 100, (mask >> i) & 1 ? 'big' : 'smaller'));
      const order = orderBySide(left);
      for (const c of left) {
        expect(order.smaller.includes(c.symbol) && c.side !== 'smaller', `${mask} ${c.symbol}`).toBe(false);
        expect(order.big.includes(c.symbol) && c.side !== 'big', `${mask} ${c.symbol}`).toBe(false);
      }
      expect([...order.smaller, ...order.big, ...order.spare, ...order.tooBig].sort()).toEqual(left.map((c) => c.symbol).sort());
      expect(order.moved).toEqual([]);
    }
  });

  it('PLANTED: leaves out, and names, a smaller company that is bigger than the place\'s smallest big one', () => {
    expect(orderBySide([co('S1', 10, 'smaller'), co('S2', 750, 'smaller'), co('B1', 900, 'big'), co('B2', 700, 'big')])).toEqual({ smaller: ['S1'], big: ['B1', 'B2'], spare: [], tooBig: ['S2'], moved: [] });
    // as big as the smallest big one is not bigger than it
    expect(orderBySide([co('S1', 700, 'smaller'), co('B1', 700, 'big')]).tooBig).toEqual([]);
    expect(orderBySide([co('S1', 700.01, 'smaller'), co('B1', 700, 'big')]).tooBig).toEqual(['S1']);
    // a place with no big company left has nothing a smaller one could be bigger than
    expect(orderBySide([co('S1', 9e12, 'smaller'), co('S2', 5, 'smaller')])).toEqual({ smaller: ['S2', 'S1'], big: [], spare: [], tooBig: [], moved: [] });
    // one that is too big takes no room on the smaller side: the three after it are the place's smaller ones
    expect(orderBySide([co('S0', 800, 'smaller'), co('S1', 10, 'smaller'), co('S2', 20, 'smaller'), co('S3', 30, 'smaller'), co('B1', 700, 'big')])).toMatchObject({ smaller: ['S1', 'S2', 'S3'], tooBig: ['S0'], spare: [] });
  });

  it('keeps at most three smaller and four big ones; the rest are spares, named and not in the file; equal values keep the list\'s order', () => {
    const out = orderBySide([co('B1', 100, 'big'), co('B2', 200, 'big'), co('B3', 300, 'big'), co('B4', 400, 'big'), co('B5', 500, 'big'), co('S1', 1, 'smaller'), co('S2', 1, 'smaller')]);
    expect(out).toEqual({ smaller: ['S1', 'S2'], big: ['B5', 'B4', 'B3', 'B2'], spare: ['B1'], tooBig: [], moved: [] });
    expect(orderBySide([co('S1', 1, 'smaller'), co('S2', 1, 'smaller'), co('S3', 1, 'smaller'), co('S4', 1, 'smaller')], { smallerMax: 2, bigMax: 1 })).toMatchObject({ smaller: ['S1', 'S2'], spare: ['S3', 'S4'] });
  });

  it('refuses a company that is on neither side', () => {
    expect(() => orderBySide([co('X', 1, 'middle')])).toThrow(/neither side/);
    expect(() => orderBySide([co('X', 1, undefined)])).toThrow(/neither side/);
  });
});

describe('the group fits the source (check 5)', () => {
  const pair = { id: 'a__b', first: 'a', second: 'b', rows: [] };
  const row = (place, group) => ({ place, group, to: place === 'a' ? 'b' : 'a' });

  it.each([
    // the group, seen from which place, what the source shows, does it fit
    ['needs', 'a', 'first', true], // a buys from b: a needs b
    ['needs', 'a', 'second', false],
    ['needs', 'a', 'together', false],
    ['needs', 'b', 'second', true],
    ['needs', 'b', 'first', false],
    ['boughtBy', 'a', 'second', true], // b buys from a: a is bought by b
    ['boughtBy', 'a', 'first', false],
    ['boughtBy', 'a', 'together', false],
    ['boughtBy', 'b', 'first', true],
    ['boughtBy', 'b', 'second', false],
    ['goesWith', 'a', 'first', true],
    ['goesWith', 'a', 'second', true],
    ['goesWith', 'b', 'together', true],
  ])('%s on the map of %s, the source shows %s: %s', (group, place, buys, fits) => {
    expect(fitsGroup(row(place, group), pair, buys)).toBe(fits);
  });

  it('fits nothing when the answer names no buyer the form knows', () => {
    for (const group of GROUPS) expect(fitsGroup(row('a', group), pair, 'neither')).toBe(false);
  });
});
