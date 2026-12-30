// scripts/connections/list.test.js
//
// Connections, first build: the list as the plan thread's page of 30 Dec 2026 gave it (section 10), held to its counts,
// and how the run reads it.

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { RESEARCH_SESSION_UNIVERSE } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { BIG_MAX, GROUPS, GROUP_MAX, LIST_FILE, SMALLER_MAX, companiesOf, firstLookupsOf, fitsGroup, pairsOf, questionCompaniesOf, readList, runOrderOf } from './list.mjs';

const { places, names } = readList();
const pairs = pairsOf(places);
const rowsOf = (p) => GROUPS.flatMap((group) => p[group].map((to) => ({ place: p.id, group, to })));

describe('the list, as the page gave it', () => {
  it('holds 28 places, 151 rows on their maps, 100 pairs and 130 companies', () => {
    expect(places).toHaveLength(28);
    expect(places.flatMap(rowsOf)).toHaveLength(151);
    expect(pairs).toHaveLength(100);
    expect(new Set(places.flatMap((p) => [...p.smaller, ...p.big])).size).toBe(130);
    expect(Object.keys(names)).toHaveLength(130);
  });

  it('points every row to one of the 28, and every place is pointed to, so no stop is a dead end', () => {
    const ids = new Set(places.map((p) => p.id));
    const pointed = new Set(places.flatMap(rowsOf).map((r) => r.to));
    for (const r of places.flatMap(rowsOf)) expect(ids.has(r.to), `${r.place}.${r.group} > ${r.to}`).toBe(true);
    expect([...ids].filter((id) => !pointed.has(id))).toEqual([]);
  });

  it('keeps every group to four rows, and has four big companies at most in a place', () => {
    for (const p of places) {
      for (const group of GROUPS) expect(p[group].length, `${p.id}.${group}`).toBeLessThanOrEqual(GROUP_MAX);
      expect(p.big.length, p.id).toBeLessThanOrEqual(BIG_MAX);
    }
    // one place lists four smaller companies: the order by market value keeps three (checks.mjs orderByValue)
    expect(places.filter((p) => p.smaller.length > SMALLER_MAX).map((p) => p.id)).toEqual(['building-crews']);
  });

  it('starts five places with no smaller company or one', () => {
    expect(places.filter((p) => p.smaller.length < 2).map((p) => p.id)).toEqual(['design-software', 'power-plants', 'cars', 'water', 'home-internet']);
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

  it('has every ticker on our lists', () => {
    const off = Object.keys(names).filter((s) => !RESEARCH_SESSION_UNIVERSE.has(s) || RESEARCH_SESSION_UNIVERSE.retired(s));
    expect(off).toEqual([]);
  });

  it('is the file as it was copied: one place a line, no byte of it reformatted', () => {
    const text = readFileSync(LIST_FILE, 'utf8').replace(/\r\n/g, '\n');
    const lines = text.split('\n');
    expect(lines[0]).toBe('{"places":[');
    expect(lines.slice(1, 29).every((line, i) => line.startsWith(`{"id":"${places[i].id}","name":"${places[i].name}","picture":"${places[i].picture}","direction":"${places[i].direction}"`))).toBe(true);
    expect(lines[29]).toBe('],');
    expect(lines[30].startsWith('"names":{"AAON":"AAON","AAPL":"Apple"')).toBe(true);
    expect(lines[30].endsWith('"XYL":"Xylem"}}')).toBe(true);
  });
});

describe('reading the list', () => {
  it('refuses a list with a row to no place, a row to itself, a company with no name, or a place named twice', () => {
    const copy = () => JSON.parse(readFileSync(LIST_FILE, 'utf8'));
    const broken = (change) => { const json = copy(); change(json); return () => readList(JSON.stringify(json)); };
    expect(broken((j) => { j.places[0].needs.push('nowhere'); })).toThrow(/points to nowhere/);
    expect(broken((j) => { j.places[0].goesWith.push('chips'); })).toThrow(/points to chips/);
    expect(broken((j) => { delete j.names.NVDA; })).toThrow(/NVDA has no name/);
    expect(broken((j) => { j.places[1].id = 'chips'; })).toThrow(/no id of its own/);
    expect(broken((j) => { j.places[0].goesWith.push('chip-making-machines'); })).toThrow(/in two groups/);
    expect(broken((j) => { j.places[0].big.push('ALGM'); })).toThrow(/lists a company twice/);
  });

  it('makes one pair of two places however many maps name it, the first place the one whose map names it first', () => {
    expect(pairs.find((p) => p.id === 'chips__data-centers')).toEqual({ id: 'chips__data-centers', first: 'chips', second: 'data-centers', rows: [
      { place: 'chips', group: 'boughtBy', to: 'data-centers' },
      { place: 'data-centers', group: 'needs', to: 'chips' },
    ] });
    // a pair only one map names
    expect(pairs.find((p) => p.id === 'chips__chip-making-machines').rows).toEqual([{ place: 'chips', group: 'needs', to: 'chip-making-machines' }]);
    expect(pairs.find((p) => p.id === 'data-centers__chips')).toBe(undefined);
    expect(pairs.filter((p) => p.rows.length === 1)).toHaveLength(49);
    expect(pairs.filter((p) => p.rows.length === 2)).toHaveLength(51);
    expect(pairs.reduce((n, p) => n + p.rows.length, 0)).toBe(151);
    expect(new Set(pairs.map((p) => p.id)).size).toBe(100);
  });

  it('starts a whole run with ten pairs from twenty different places, then every other pair once', () => {
    const first = firstLookupsOf(pairs);
    expect(first).toHaveLength(10);
    expect(new Set(first.flatMap((p) => [p.first, p.second])).size).toBe(20);
    const order = runOrderOf(pairs);
    expect(order.slice(0, 10)).toEqual(first);
    expect(order).toHaveLength(100);
    expect(new Set(order.map((p) => p.id)).size).toBe(100);
  });

  it('names a place\'s companies with the list\'s short names, and two or three big ones for the question', () => {
    const chips = places.find((p) => p.id === 'chips');
    expect(companiesOf(chips, names).map((c) => `${c.symbol}:${c.name}:${c.side}`)).toEqual(['ALGM:Allegro:smaller', 'RMBS:Rambus:smaller', 'SMTC:Semtech:smaller', 'NVDA:Nvidia:big', 'AVGO:Broadcom:big', 'AMD:AMD:big']);
    expect(questionCompaniesOf(chips, names)).toEqual(['Nvidia', 'Broadcom', 'AMD']);
    expect(questionCompaniesOf(places.find((p) => p.id === 'building-crews'), names)).toEqual(['Quanta', 'MasTec', 'EMCOR']);
    // a place with fewer than two big companies is asked about with its smaller ones too, up to two names
    expect(questionCompaniesOf(places.find((p) => p.id === 'machine-parts'), names)).toEqual(['Ultra Clean', 'Advanced Energy']);
    expect(questionCompaniesOf(places.find((p) => p.id === 'factory-robots'), names)).toEqual(['Rockwell', 'Cognex']);
    // every place is asked about with two or three of its companies
    for (const p of places) {
      const asked = questionCompaniesOf(p, names);
      expect(asked.length, p.id).toBeGreaterThanOrEqual(2);
      expect(asked.length, p.id).toBeLessThanOrEqual(3);
      expect(asked.every((name) => typeof name === 'string' && name.length > 0), p.id).toBe(true);
    }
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

describe('mended after the first review: the list', () => {
  it('PLANTED (review T-8): the founder\'s words are held to the page: the file is the text that was copied, to the letter', () => {
    // the hash of the file as it was compared with the page's section 10, letter for letter, on 30 Dec 2026 (line ends
    // read as one kind). A change to any name, direction or company is a change to this number, and is the founder's to make.
    const text = readFileSync(LIST_FILE, 'utf8').replace(/\r\n/g, '\n');
    expect(text.length).toBe(10993);
    expect(createHash('sha256').update(text, 'utf8').digest('hex')).toBe('36ec90c57cc29a27e6b5555a59b1cb3a43556c0a5e2c30dd7b67e627a797736b');
  });
});
