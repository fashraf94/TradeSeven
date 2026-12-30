// scripts/connections/list.mjs
//
// Connections, first build: THE LIST. places.json beside this file is the plan thread's list of 30 Dec 2026, copied letter
// for letter: 28 places, the rows on each place's three maps, the companies of each place and their short names. This
// file reads it and answers what the run needs to know about it. No network, no clock, no model.
//
// A ROW IS WHAT TO LOOK FOR, NOT A CLAIM. A place's map has three groups: `needs` (this place buys or uses the other),
// `boughtBy` (the other buys or uses this place) and `goesWith`. Two places that name each other on their maps are ONE
// PAIR, looked up once. A pair's `first` is the place whose map names it first, walking the list in its own order, and
// `second` is the other: the model answers who buys from whom in those two words.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIST_FILE = path.join(HERE, 'places.json');

/** The three groups of a place's map, in the order the file writes them. */
export const GROUPS = Object.freeze(['needs', 'boughtBy', 'goesWith']);
/** The most rows a group holds, and the most companies on each side of a place. */
export const GROUP_MAX = 4;
export const SMALLER_MAX = 3;
export const BIG_MAX = 4;
/** How many pairs a whole run starts with, each from places no other of them uses. */
export const FIRST_LOOKUPS = 10;
/** Who buys, uses or runs on the other, by what the source says. */
export const BUYS = Object.freeze(['first', 'second', 'together']);

const isId = (v) => typeof v === 'string' && /^[a-z][a-z-]*[a-z]$/.test(v);
const isSymbol = (v) => typeof v === 'string' && /^[A-Z][A-Z0-9.-]{0,9}$/.test(v);
const isText = (v) => typeof v === 'string' && v.trim() === v && v.length > 0;

/**
 * The list, read and held to its shape: every place with an id, a name, a picture, a direction and its five lists; every
 * row to a place of the list and never to itself; every company with a short name. Anything else stops the run: a
 * broken list is never read around.
 * @returns {{ places: object[], names: Record<string, string> }}
 */
export function readList(text = readFileSync(LIST_FILE, 'utf8')) {
  const json = JSON.parse(text);
  const places = json?.places;
  const names = json?.names;
  if (!Array.isArray(places) || !names || typeof names !== 'object') throw new Error('connections list: no places or no names');
  const ids = new Set();
  for (const p of places) {
    if (!isId(p?.id) || ids.has(p.id)) throw new Error(`connections list: a place has no id of its own (${String(p?.id)})`);
    ids.add(p.id);
    for (const key of ['name', 'picture', 'direction']) if (!isText(p[key])) throw new Error(`connections list: ${p.id} has no ${key}`);
    if (p.offeredId !== null && !isId(p.offeredId)) throw new Error(`connections list: ${p.id} has an offeredId that is no id`);
    for (const key of [...GROUPS, 'smaller', 'big']) if (!Array.isArray(p[key])) throw new Error(`connections list: ${p.id} has no ${key} list`);
  }
  for (const p of places) {
    const seen = new Set();
    for (const group of GROUPS) {
      for (const to of p[group]) {
        if (!ids.has(to) || to === p.id) throw new Error(`connections list: ${p.id}.${group} points to ${String(to)}, which is no other place of the list`);
        if (seen.has(to)) throw new Error(`connections list: ${p.id} names ${to} in two groups`);
        seen.add(to);
      }
    }
    for (const symbol of [...p.smaller, ...p.big]) {
      if (!isSymbol(symbol)) throw new Error(`connections list: ${p.id} lists ${String(symbol)}, which is no ticker`);
      if (!isText(names[symbol])) throw new Error(`connections list: ${symbol} has no name`);
    }
    if (new Set([...p.smaller, ...p.big]).size !== p.smaller.length + p.big.length) throw new Error(`connections list: ${p.id} lists a company twice`);
  }
  return { places, names };
}

/** A pair's id: its two places in the pair's own order. */
export const pairIdOf = (first, second) => `${first}__${second}`;

/**
 * The pairs of places, each once, in the order the list first names them. `rows`: every map row that names the pair,
 * as `{ place, group, to }` (one or two: a pair stands on one map or on both).
 * @returns {Array<{ id: string, first: string, second: string, rows: Array<{ place: string, group: string, to: string }> }>}
 */
export function pairsOf(places) {
  const byKey = new Map();
  for (const p of places) {
    for (const group of GROUPS) {
      for (const to of p[group]) {
        const key = [p.id, to].sort().join(' ');
        if (!byKey.has(key)) byKey.set(key, { id: pairIdOf(p.id, to), first: p.id, second: to, rows: [] });
        byKey.get(key).rows.push({ place: p.id, group, to });
      }
    }
  }
  return [...byKey.values()];
}

/** The place that buys, uses or runs on the other, or null when the source shows the two together. */
export const buyerOf = (pair, buys) => (buys === 'first' ? pair.first : buys === 'second' ? pair.second : null);

/**
 * Does a map row's group fit what the source shows (section 5, check 5)? `needs`: the source shows this place buying or
 * using the other. `boughtBy`: the other way round. `goesWith`: any of the three.
 */
export function fitsGroup(row, pair, buys) {
  if (!BUYS.includes(buys)) return false;
  if (row.group === 'goesWith') return true;
  const buyer = buyerOf(pair, buys);
  return row.group === 'needs' ? buyer === row.place : row.group === 'boughtBy' ? buyer === row.to : false;
}

/**
 * The pairs a whole run starts with: walking the pairs in order, each pair neither of whose places an earlier chosen
 * pair uses, until there are FIRST_LOOKUPS. So the first lookups are spread over twice that many places.
 */
export function firstLookupsOf(pairs, count = FIRST_LOOKUPS) {
  const used = new Set();
  const out = [];
  for (const pair of pairs) {
    if (out.length >= count) break;
    if (used.has(pair.first) || used.has(pair.second)) continue;
    used.add(pair.first);
    used.add(pair.second);
    out.push(pair);
  }
  return out;
}

/** A whole run's order: the first lookups, then every other pair in the list's order. */
export function runOrderOf(pairs, count = FIRST_LOOKUPS) {
  const first = firstLookupsOf(pairs, count);
  const ids = new Set(first.map((p) => p.id));
  return [...first, ...pairs.filter((p) => !ids.has(p.id))];
}

/** A place's companies as the list has them: `{ symbol, name, side }`, the smaller ones first. */
export function companiesOf(place, names) {
  return [
    ...place.smaller.map((symbol) => ({ symbol, name: names[symbol], side: 'smaller' })),
    ...place.big.map((symbol) => ({ symbol, name: names[symbol], side: 'big' })),
  ];
}

/**
 * Two or three of a place's big companies, by name, for the search's question: its big ones, three at most. Where it
 * has fewer than two big ones, its smaller ones fill up to two.
 */
export function questionCompaniesOf(place, names, most = 3, least = 2) {
  const big = place.big.slice(0, most);
  const fill = place.smaller.slice(0, Math.max(0, least - big.length));
  return [...big, ...fill].map((symbol) => names[symbol]);
}
