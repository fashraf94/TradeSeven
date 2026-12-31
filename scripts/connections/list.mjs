// scripts/connections/list.mjs
//
// Connections, first build: THE LIST. Two files beside this one make it:
//
//   list.json    the design thread's list of 31 Dec 2026, copied byte for byte (the plan thread's page of that day,
//                12:03 PM): the pairs, each with its id, its sentence (`say`), which side buys, uses or runs on the
//                other (`uses`), its row on both places' maps (`maps`) and the search's question for it (`ask`); the
//                pairs that are left out; and for each place its three map groups, the question asked about a company
//                (`belongs`), its companies and each company's line (`does`). Nothing in it says that a connection is
//                true: a pair without a source stays out of the file.
//   places.json  the plan thread's list of 30 Dec 2026, as the founder approved it. Since 31 Dec ONLY each place's
//                name, picture, direction and offered id are read from it. Its groups and its companies are the first
//                runs', and nothing reads them any more.
//
// This file reads the two and answers what the run needs to know. No network, no clock, no model.
//
// A PAIR'S ID COMES FROM THE LIST, and so do its two places' order. They are never worked out from the groups: the ids
// are run 1b's, and a row of that run keeps its name. `pairsOf` gives the list's own pairs, and it refuses a list of
// places that `readList` or `makeList` did not make.
//
// A ROW IS WHAT TO LOOK FOR, NOT A CLAIM. A place's map has three groups: `needs` (this place buys or uses the other),
// `boughtBy` (the other buys or uses this place) and `goesWith` (the two are used, bought, sold or built together, or
// one of them uses the other). A pair has ONE row on each of its two places' maps, and ONE reading: `uses` says who buys
// from whom ("first", "second", or "together"), in the words `first` and `second` of the pair.
//
// A PAIR THAT HAS A QUESTION IS LOOKED UP; one without (`ask` is null) lives after run 1b and is not looked up again.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const LIST_FILE = path.join(HERE, 'list.json');
export const PLACES_FILE = path.join(HERE, 'places.json');

/** The three groups of a place's map, in the order the file writes them. */
export const GROUPS = Object.freeze(['needs', 'boughtBy', 'goesWith']);
/**
 * The most rows of a group in the file. The list may name more for a group: the file takes the first GROUP_MAX that
 * live, in the list's order, and a pair cut from one map stays on the other. The most companies on each side of a place.
 */
export const GROUP_MAX = 4;
export const SMALLER_MAX = 3;
export const BIG_MAX = 4;
/** How many pairs a whole run starts with, each from places no other of them uses. */
export const FIRST_LOOKUPS = 10;
/** Who buys, uses or runs on the other. */
export const BUYS = Object.freeze(['first', 'second', 'together']);
/** The parts of a place that places.json gives (the founder's yes of 30 Dec), and the parts list.json gives. */
export const PLACE_WORDS = Object.freeze(['name', 'picture', 'direction', 'offeredId']);
export const PLACE_LISTS = Object.freeze([...GROUPS, 'smaller', 'big']);

const isId = (v) => typeof v === 'string' && /^[a-z][a-z-]*[a-z]$/.test(v);
const isSymbol = (v) => typeof v === 'string' && /^[A-Z][A-Z0-9.-]{0,9}$/.test(v);
const isText = (v) => typeof v === 'string' && v.trim() === v && v.length > 0;

/** A pair's id: its two places in the pair's own order. */
export const pairIdOf = (first, second) => `${first}__${second}`;

/** The place that buys, uses or runs on the other, or null when the two stand together. */
export const buyerOf = (pair, buys) => (buys === 'first' ? pair.first : buys === 'second' ? pair.second : null);

/**
 * Does a map row's group fit who uses whom (section 5, check 5)? `needs`: this place buys or uses the other.
 * `boughtBy`: the other way round. `goesWith`: any of the three.
 */
export function fitsGroup(row, pair, buys) {
  if (!BUYS.includes(buys)) return false;
  if (row.group === 'goesWith') return true;
  const buyer = buyerOf(pair, buys);
  return row.group === 'needs' ? buyer === row.place : row.group === 'boughtBy' ? buyer === row.to : false;
}

/** By a list's places, the pairs that list holds (pairsOf). */
const PAIRS = new WeakMap();

/**
 * A list, held to its shape. Anything else stops the run: a broken list is never read around.
 *   places   every place with an id, a name, a picture, a direction, its three groups, the question for a company
 *            (`belongs`), its companies on their two sides and a line for each (`does`); every row to another place of
 *            the list, and never the same place in two groups
 *   pairs    every pair with the id its two places make, in that order; who uses whom; one row on each of its two
 *            places' maps, each in a group that fits who uses whom and that the place's own group names; a sentence;
 *            and a question for the search, or null for a pair that is not looked up. Every row of every place's
 *            groups belongs to one pair, and no two pairs join the same two places
 *   leftOut  ids of pairs that are not looked up and not in the file; none of them is a pair of the list
 *   names    a short name for every company
 * @returns {{ places: object[], names: Record<string, string>, pairs: object[], leftOut: string[] }}
 */
export function makeList({ places, pairs, names, leftOut = [] }) {
  if (!Array.isArray(places) || !Array.isArray(pairs) || !Array.isArray(leftOut) || !names || typeof names !== 'object') throw new Error('connections list: no places, no pairs or no names');
  const byId = new Map();
  for (const p of places) {
    if (!isId(p?.id) || byId.has(p.id)) throw new Error(`connections list: a place has no id of its own (${String(p?.id)})`);
    byId.set(p.id, p);
    for (const key of ['name', 'picture', 'direction', 'belongs']) if (!isText(p[key])) throw new Error(`connections list: ${p.id} has no ${key}`);
    if (p.offeredId !== null && !isId(p.offeredId)) throw new Error(`connections list: ${p.id} has an offeredId that is no id`);
    for (const key of PLACE_LISTS) if (!Array.isArray(p[key])) throw new Error(`connections list: ${p.id} has no ${key} list`);
    if (!p.does || typeof p.does !== 'object' || Array.isArray(p.does)) throw new Error(`connections list: ${p.id} has no lines for its companies`);
  }
  for (const p of places) {
    const seen = new Set();
    for (const group of GROUPS) {
      for (const to of p[group]) {
        if (!byId.has(to) || to === p.id) throw new Error(`connections list: ${p.id}.${group} points to ${String(to)}, which is no other place of the list`);
        if (seen.has(to)) throw new Error(`connections list: ${p.id} names ${to} twice on its map`);
        seen.add(to);
      }
    }
    const companies = [...p.smaller, ...p.big];
    for (const symbol of companies) {
      if (!isSymbol(symbol)) throw new Error(`connections list: ${p.id} lists ${String(symbol)}, which is no ticker`);
      if (!isText(names[symbol])) throw new Error(`connections list: ${symbol} has no name`);
      if (!isText(p.does[symbol])) throw new Error(`connections list: ${symbol} has no line in ${p.id}`);
    }
    if (new Set(companies).size !== companies.length) throw new Error(`connections list: ${p.id} lists a company twice`);
    for (const symbol of Object.keys(p.does)) if (!companies.includes(symbol)) throw new Error(`connections list: ${p.id} has a line for ${symbol}, which is no company of it`);
  }
  const ids = new Set();
  const joined = new Set();
  const rowsHeld = new Set();
  const held = pairs.map((p) => {
    if (!isId(p?.first) || !isId(p?.second) || !byId.has(p.first) || !byId.has(p.second) || p.first === p.second) throw new Error(`connections list: the pair ${String(p?.id)} does not join two places of the list`);
    if (p.id !== pairIdOf(p.first, p.second)) throw new Error(`connections list: the pair ${String(p.id)} is not named by its two places (${pairIdOf(p.first, p.second)})`);
    const key = [p.first, p.second].sort().join(' ');
    if (ids.has(p.id) || joined.has(key)) throw new Error(`connections list: the pair ${p.id} is there twice`);
    ids.add(p.id);
    joined.add(key);
    if (!BUYS.includes(p.uses)) throw new Error(`connections list: the pair ${p.id} does not say who uses whom (${BUYS.join(', ')})`);
    if (!Array.isArray(p.maps) || p.maps.length !== 2 || new Set(p.maps.map((m) => m?.place)).size !== 2) throw new Error(`connections list: the pair ${p.id} has no row on each of its two places' maps`);
    const rows = p.maps.map((m) => {
      const other = m.place === p.first ? p.second : m.place === p.second ? p.first : null;
      if (other === null || m.to !== other || !GROUPS.includes(m.group)) throw new Error(`connections list: the pair ${p.id} has a row that is on neither of its places' maps, or in no group`);
      if (!byId.get(m.place)[m.group].includes(m.to)) throw new Error(`connections list: ${m.place}.${m.group} does not name ${m.to}, and the pair ${p.id} says it does`);
      const row = Object.freeze({ place: m.place, group: m.group, to: m.to });
      if (!fitsGroup(row, p, p.uses)) throw new Error(`connections list: the pair ${p.id} is on ${m.place}.${m.group}, which does not fit who uses whom (${p.uses})`);
      rowsHeld.add(`${m.place} ${m.group} ${m.to}`);
      return row;
    });
    if (!isText(p.say)) throw new Error(`connections list: the pair ${p.id} has no sentence`);
    if (p.ask !== null && !isText(p.ask)) throw new Error(`connections list: the pair ${p.id} has a question that is no text`);
    if (!isText(p.state)) throw new Error(`connections list: the pair ${p.id} has no state`);
    return Object.freeze({ id: p.id, first: p.first, second: p.second, uses: p.uses, rows: Object.freeze(rows), say: p.say, ask: p.ask, state: p.state });
  });
  for (const p of places) for (const group of GROUPS) for (const to of p[group]) {
    if (!rowsHeld.has(`${p.id} ${group} ${to}`)) throw new Error(`connections list: ${p.id}.${group} names ${to}, and no pair of the list holds that row`);
  }
  for (const id of leftOut) {
    if (typeof id !== 'string' || !/^[a-z-]+__[a-z-]+$/.test(id)) throw new Error(`connections list: a pair left out has no id (${String(id)})`);
    if (ids.has(id) || joined.has(id.split('__').sort().join(' '))) throw new Error(`connections list: ${id} is left out, and it is a pair of the list too`);
  }
  if (new Set(leftOut).size !== leftOut.length) throw new Error('connections list: a pair is left out twice');
  PAIRS.set(places, Object.freeze(held));
  return { places, names, pairs: PAIRS.get(places), leftOut: [...leftOut] };
}

/**
 * The list, read from its two files and held to its shape (makeList). The places stand in places.json's order, which
 * list.json must keep: a place the two files do not both hold, or hold in another order, stops the run.
 * @param {string} [text]        list.json's text
 * @param {string} [placesText]  places.json's text
 */
export function readList(text = readFileSync(LIST_FILE, 'utf8'), placesText = readFileSync(PLACES_FILE, 'utf8')) {
  const json = JSON.parse(text);
  const words = JSON.parse(placesText)?.places;
  if (!Array.isArray(json?.places) || !Array.isArray(words)) throw new Error('connections list: no places');
  if (json.places.map((p) => p?.id).join(' ') !== words.map((p) => p?.id).join(' ')) throw new Error('connections list: list.json and places.json do not hold the same places in the same order');
  const places = json.places.map((p, i) => ({
    id: p.id,
    ...Object.fromEntries(PLACE_WORDS.map((key) => [key, words[i][key]])),
    ...Object.fromEntries(PLACE_LISTS.map((key) => [key, p[key]])),
    belongs: p.belongs,
    does: p.does,
  }));
  return makeList({ places, pairs: json.pairs, names: json.names, leftOut: json.leftOut });
}

/**
 * The pairs of a list, each once, in the list's own order: `{ id, first, second, uses, rows, say, ask, state }`, with
 * `rows` the pair's row on each of its two places' maps as `{ place, group, to }`. Given the places of a list that
 * readList or makeList made; any other places are refused, because a pair's id is never worked out from the groups.
 */
export function pairsOf(places) {
  const pairs = PAIRS.get(places);
  if (!pairs) throw new Error('connections list: these places are of no list that was read (a pair\'s id comes from the list, never from the groups)');
  return pairs;
}

/** Is this pair looked up? One with no question lives after an earlier run, and is not looked up again. */
export const isLookedUp = (pair) => pair.ask !== null;
/** The pairs a whole run looks up, in the list's order. */
export const lookUpsOf = (pairs) => pairs.filter(isLookedUp);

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

/** The side the list has a company on in a place: 'smaller', 'big', or null when the list does not name it there. */
export const sideOf = (place, symbol) => (place.smaller.includes(symbol) ? 'smaller' : place.big.includes(symbol) ? 'big' : null);

/** A place's companies as the list has them: `{ symbol, name, side, does }`, the smaller ones first. */
export function companiesOf(place, names) {
  return [...place.smaller, ...place.big].map((symbol) => ({ symbol, name: names[symbol], side: sideOf(place, symbol), does: place.does[symbol] }));
}

/**
 * A place's companies put in order, EACH ON THE SIDE THE LIST HAS IT ON. `left`: the companies that are left in the
 * place, each `{ symbol, value, side }` with its market value. No company changes sides by itself.
 *   big      the list's big ones, the biggest first, at most `bigMax`
 *   smaller  the list's smaller ones, the smallest first, at most `smallerMax`
 *   tooBig   a smaller one that is bigger than the place's smallest big one: left out, and named
 *   spare    any beyond the two limits: named, and not in the file
 *   moved    none, ever: kept so that a page of an earlier run and a page of this one read alike
 * Two companies of one value keep the list's order.
 */
export function orderBySide(left, { smallerMax = SMALLER_MAX, bigMax = BIG_MAX } = {}) {
  const numbered = left.map((c, i) => ({ ...c, i }));
  if (numbered.some((c) => c.side !== 'smaller' && c.side !== 'big')) throw new Error('connections list: a company is on neither side of its place');
  const bigs = numbered.filter((c) => c.side === 'big').sort((a, b) => b.value - a.value || a.i - b.i);
  const big = bigs.slice(0, bigMax);
  const smallestBig = big.length > 0 ? big.at(-1).value : null;
  const smallers = numbered.filter((c) => c.side === 'smaller').sort((a, b) => a.value - b.value || a.i - b.i);
  const tooBig = smallers.filter((c) => smallestBig !== null && c.value > smallestBig);
  const fit = smallers.filter((c) => !tooBig.includes(c));
  const symbols = (list) => list.map((c) => c.symbol);
  return { smaller: symbols(fit.slice(0, smallerMax)), big: symbols(big), spare: symbols([...fit.slice(smallerMax), ...bigs.slice(bigMax)]), tooBig: symbols(tooBig), moved: [] };
}
