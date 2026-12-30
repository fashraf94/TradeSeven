// scripts/connections/record.mjs
//
// Connections, first build: THE RECORD (the plan thread's page of 30 Dec 2026, section 7). `record.json` holds every
// living row with its quote, and each place's companies in their order. This file makes it from the runs' folders, the
// two readers' score and the design thread's answer, and holds it to its rules. `build.mjs` makes the screens' file from
// it. No clock and no network.
//
//   node scripts/connections/record.mjs --check                                   is record.json what its rules allow?
//   node scripts/connections/record.mjs --write <run folder> [<run folder> ...]   make it from the runs (the last run named counts first)
//                                       [--decisions <file>]
//
// WHAT LIVES. A pair's row lives when code's checks passed it in a run, both readers said yes to it, and the design
// thread did not take it out. It stands on each of the pair's maps whose group fits what the source shows, less any map
// a reader or the design thread took out. A sentence the design thread changed goes through code's checks again here,
// and is taken only with one fresh reader's yes to questions 2 and 4. Nothing is repaired: a changed sentence that
// fails a check is refused, and so is the whole record.
//
// THE COMPANIES. The companies that are left in a place (code's checks, both readers, the design thread) are put in
// order by market value here, from the runs' folders. THE MARKET VALUES AND THE VENDOR'S TEXT STAY THERE: the record
// keeps the order, each company's short name and, for the smaller ones, the line.
//
// THE READERS' OWN CHECK. A run's rows are taken only when its readers passed the planted rows: all twelve stood in
// both packs, each reader refused ten or more, none passed both.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DOES_MAX, QUOTE_WORDS, evenOut, factFailsAgainstSource, factFailsOf, isDay, noWordsIn, orderByValue, sayFailsOf, sourceFailsOf, wordsOf,
} from './checks.mjs';
import { BIG_MAX, BUYS, GROUPS, GROUP_MAX, SMALLER_MAX, fitsGroup, pairIdOf, pairsOf, readList } from './list.mjs';
import { loadRun } from './readers.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const RECORD_FILE = path.join(HERE, 'record.json');
export const PLACES_MAX = 28;

const isHttps = (url) => { try { return new URL(String(url)).protocol === 'https:'; } catch { return false; } };
const same = (a, b) => a.place === b.place && a.group === b.group;

// ── what lives of one run ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The rows of one run that live: passed by code, and by both readers when there is a score. Each with the maps it
 * stands on. With no score (a dry run, or before the readers) every row code let through is given, on every map that fits.
 * @returns {Array<{ pair: string, row: object, claims: Array<{ place: string, group: string, to: string }> }>}
 */
export function livingOf({ pairRecords, score = null }) {
  const scored = new Map((score?.rows ?? []).map((r) => [r.pair, r]));
  return pairRecords.filter((r) => r.outcome === 'row').flatMap((record) => {
    const verdict = scored.get(record.id);
    if (score && (!verdict || verdict.out)) return [];
    const claims = record.maps.filter((m) => m.fits && !(verdict?.claimsOut ?? []).some((c) => same(c, m))).map(({ place, group, to }) => ({ place, group, to }));
    return claims.length ? [{ pair: record.id, row: record.row, claims }] : [];
  });
}

/**
 * The companies of one place that are left, in order by market value: the smallest under `smaller`, the biggest under
 * `big`, any in between a spare. `out`: tickers a reader or the design thread took out.
 */
export function orderOf(placeRecord, out = []) {
  const left = placeRecord.companies.filter((c) => c.outcome === 'belongs' && !out.includes(c.symbol));
  return { ...orderByValue(left.map((c) => ({ symbol: c.symbol, value: c.value, side: c.side })), { smallerMax: SMALLER_MAX, bigMax: BIG_MAX }), left };
}

/** The tickers the readers took out of a place. */
export const readersOutOf = (score, place) => (score?.companies ?? []).filter((c) => c.place === place && c.out).map((c) => c.symbol);

// ── the record made ─────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The record, from the runs and the design thread's answer.
 * @param {object} p
 * @param {string|null} p.readOn   the day of the last run (null only for a record with no row and no company)
 * @param {object} p.list          the list (list.mjs readList)
 * @param {object[]} p.runs        `{ pairRecords, placeRecords, score }` of each real run, the first run first. A pair's
 *                                 row is taken from the last run in which it lives; a company from the last run that read it
 * @param {object} [p.decisions]   the design thread's answer:
 *   dropPairs      pair ids taken out
 *   dropMaps       `{ place, group }` of a pair's one map taken out, by pair id: { 'a__b': [{ place, group }] }
 *   say            changed sentences by pair id: { 'a__b': { say, reader: { q2: 'yes', q4: 'yes' } } }
 *   dropCompanies  tickers taken out, by place: { 'place-id': ['SYM'] }
 *   dropPlaces     place ids left out of the file; every row to or from one goes with it
 */
export function recordOf({ readOn, list, runs, decisions = {} }) {
  const { places, names } = list;
  const { dropPairs = [], dropMaps = {}, say = {}, dropCompanies = {}, dropPlaces = [] } = decisions;
  for (const run of runs) if (run.score?.planted?.ok !== true) throw new Error('connections record: a run\'s readers have not passed their own check on the planted rows; its rows are not taken');
  const kept = places.map((p) => p.id).filter((id) => !dropPlaces.includes(id));
  for (const id of dropPlaces) if (!places.some((p) => p.id === id)) throw new Error(`connections record: the answer leaves out ${id}, which is no place of the list`);
  const pairById = new Map(pairsOf(places).map((p) => [p.id, p]));
  for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(say)]) if (!pairById.has(id)) throw new Error(`connections record: the answer names ${id}, which is no pair of the list`);

  const living = new Map();
  for (const run of runs) for (const item of livingOf(run)) living.set(item.pair, item); // a later run's row counts first
  const connections = [];
  for (const pair of pairById.values()) {
    const item = living.get(pair.id);
    if (!item || dropPairs.includes(pair.id) || !kept.includes(pair.first) || !kept.includes(pair.second)) continue;
    const on = item.claims.filter((c) => !(dropMaps[pair.id] ?? []).some((d) => same(d, c))).map(({ place, group }) => ({ place, group }));
    if (on.length === 0) continue;
    const { row } = item;
    let sentence = row.say;
    const changed = say[pair.id];
    if (changed !== undefined) {
      if (changed?.reader?.q2 !== 'yes' || changed?.reader?.q4 !== 'yes') throw new Error(`connections record: the changed sentence of ${pair.id} has no fresh reader's yes to questions 2 and 4`);
      const fails = sayFailsOf(changed.say, names);
      if (fails.length > 0) throw new Error(`connections record: the changed sentence of ${pair.id} fails ${fails.join(', ')}`);
      sentence = evenOut(changed.say);
    }
    connections.push({ first: pair.first, second: pair.second, buys: row.buys, say: sentence, fact: row.fact, quote: row.quote, source: row.source, title: row.title, day: row.day, url: row.url, on });
  }
  for (const id of Object.keys(say)) if (!connections.some((c) => pairIdOf(c.first, c.second) === id)) throw new Error(`connections record: the answer changes the sentence of ${id}, which has no living row`);

  const companies = [];
  for (const place of places) {
    if (!kept.includes(place.id)) continue;
    // every company a run read for this place, the last run's reading counting
    const read = new Map();
    for (const run of runs) {
      const record = run.placeRecords.find((r) => r.id === place.id);
      if (!record) continue;
      const out = readersOutOf(run.score, place.id);
      for (const c of record.companies) read.set(c.symbol, out.includes(c.symbol) ? { ...c, outcome: 'left_out' } : c);
    }
    if (read.size === 0) continue;
    const order = orderOf({ companies: [...read.values()] }, dropCompanies[place.id] ?? []);
    const bySymbol = new Map(order.left.map((c) => [c.symbol, c]));
    if (order.smaller.length + order.big.length === 0) continue;
    companies.push({
      place: place.id,
      smaller: order.smaller.map((symbol) => ({ symbol, name: bySymbol.get(symbol).name, does: bySymbol.get(symbol).does })),
      big: order.big.map((symbol) => ({ symbol, name: bySymbol.get(symbol).name })),
    });
  }
  return { readOn: connections.length + companies.length === 0 ? null : readOn, places: kept, connections, companies };
}

// ── the record's rules ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * What is wrong with a record, or nothing. Every check of the page's section 5 that the record's own texts allow (the
 * sentence, the fact against its quote, its title and its site, the source's name, the quote's length), each row's
 * maps against the list and against its buyer, and the limits of section 7.
 * @param {object} record
 * @param {object} p
 * @param {object} p.list                          the list
 * @param {(symbol: string) => boolean} p.onLists  is this ticker on our lists?
 */
export function recordFailsOf(record, { list, onLists }) {
  const fails = [];
  const { places, names } = list;
  if (record === null || typeof record !== 'object' || !Array.isArray(record.places) || !Array.isArray(record.connections) || !Array.isArray(record.companies)) return ['record_shape'];
  const ids = places.map((p) => p.id);
  if (record.places.length > PLACES_MAX) fails.push('too_many_places');
  if (new Set(record.places).size !== record.places.length) fails.push('place_twice');
  for (const id of record.places) if (!ids.includes(id)) fails.push(`place_not_on_the_list:${id}`);
  if (record.places.join() !== ids.filter((id) => record.places.includes(id)).join()) fails.push('places_out_of_the_list_s_order');
  const empty = record.connections.length + record.companies.length === 0;
  // the run's day goes with its rows: a record with no row and no company has none, any other has one
  if (empty ? record.readOn !== null : !isDay(record.readOn)) fails.push('read_on');

  const pairById = new Map(pairsOf(places).map((p) => [p.id, p]));
  const seen = new Set();
  for (const c of record.connections) {
    const id = pairIdOf(c?.first, c?.second);
    const pair = pairById.get(id);
    if (!pair) { fails.push(`no_pair:${id}`); continue; }
    if (seen.has(id)) fails.push(`pair_twice:${id}`);
    seen.add(id);
    const at = (what) => `${what}:${id}`;
    if (!record.places.includes(c.first) || !record.places.includes(c.second)) fails.push(at('row_to_a_place_not_in_the_file'));
    if (!BUYS.includes(c.buys)) fails.push(at('buys'));
    if (!Array.isArray(c.on) || c.on.length === 0) { fails.push(at('on_no_map')); continue; }
    for (const [i, o] of c.on.entries()) {
      const row = pair.rows.find((r) => same(r, o));
      if (!row) fails.push(at('map_not_on_the_list'));
      else if (!fitsGroup(row, pair, c.buys)) fails.push(at('group_does_not_fit'));
      if (c.on.findIndex((x) => same(x, o)) !== i) fails.push(at('map_twice'));
    }
    for (const key of ['say', 'fact', 'quote', 'source', 'title']) if (typeof c[key] !== 'string' || evenOut(c[key]) !== c[key] || (key !== 'title' && !c[key])) fails.push(at(`${key}_not_evened_text`));
    if (fails.some((f) => f.endsWith(`_not_evened_text:${id}`))) continue;
    fails.push(...sayFailsOf(c.say, names).map(at));
    fails.push(...factFailsOf(c.fact).map(at));
    fails.push(...factFailsAgainstSource(c.fact, { quote: c.quote, title: c.title, url: c.url }).map(at));
    fails.push(...sourceFailsOf(c.source, { title: c.title, url: c.url }).map(at));
    const quoteWords = wordsOf(c.quote).length;
    if (quoteWords < QUOTE_WORDS.min || quoteWords > QUOTE_WORDS.max) fails.push(at('quote_length'));
    if (!isDay(c.day)) fails.push(at('day'));
    if (!isHttps(c.url)) fails.push(at('no_https_link'));
  }
  for (const place of places) {
    for (const group of GROUPS) {
      const n = record.connections.filter((c) => Array.isArray(c?.on) && c.on.some((o) => same(o, { place: place.id, group }))).length;
      if (n > GROUP_MAX) fails.push(`group_over_${GROUP_MAX}:${place.id}.${group}`);
    }
  }

  const placed = new Set();
  for (const entry of record.companies) {
    const at = (what) => `${what}:${entry?.place}`;
    if (!record.places.includes(entry?.place)) { fails.push(at('companies_of_a_place_not_in_the_file')); continue; }
    if (placed.has(entry.place)) fails.push(at('companies_twice'));
    placed.add(entry.place);
    if (!Array.isArray(entry.smaller) || !Array.isArray(entry.big)) { fails.push(at('companies_shape')); continue; }
    if (entry.smaller.length > SMALLER_MAX) fails.push(at(`smaller_over_${SMALLER_MAX}`));
    if (entry.big.length > BIG_MAX) fails.push(at(`big_over_${BIG_MAX}`));
    const all = [...entry.smaller, ...entry.big];
    if (new Set(all.map((c) => c?.symbol)).size !== all.length) fails.push(at('company_twice'));
    for (const c of all) {
      if (typeof c?.symbol !== 'string' || !onLists(c.symbol)) fails.push(at(`ticker_not_on_our_lists:${String(c?.symbol)}`));
      if (typeof c?.name !== 'string' || !c.name.trim()) fails.push(at(`company_no_name:${String(c?.symbol)}`));
    }
    for (const c of entry.smaller) {
      if (typeof c?.does !== 'string' || !c.does || evenOut(c.does) !== c.does) { fails.push(at(`does_missing:${String(c?.symbol)}`)); continue; }
      if ([...c.does].length > DOES_MAX) fails.push(at(`does_too_long:${c.symbol}`));
      for (const w of noWordsIn(c.does)) fails.push(at(`does_word:${w}:${c.symbol}`));
    }
    for (const c of entry.big) if (c && Object.hasOwn(c, 'does')) fails.push(at(`big_company_with_a_line:${String(c.symbol)}`));
  }
  return fails;
}

/** The record as its file's text. */
export const recordTextOf = (record) => `${JSON.stringify(record, null, 2)}\n`;
/** The record read from its file. */
export const readRecord = (file = RECORD_FILE) => JSON.parse(readFileSync(file, 'utf8'));

/** The command. Exit codes: 0 fine or written, 1 the record breaks a rule, 2 a wrong command. */
export async function main(argv = process.argv.slice(2), { log = console.log, list = readList(), file = RECORD_FILE, onLists = null } = {}) {
  const flags = argv.filter((a) => a.startsWith('--'));
  const check = argv.length === 1 && argv[0] === '--check';
  const write = argv[0] === '--write' && flags.every((f) => f === '--write' || f === '--decisions');
  if (!check && !write) {
    log('connections record: say --check, or --write and the runs\' folders (and --decisions with a file)');
    return 2;
  }
  let listed = onLists;
  if (!listed) {
    const { RESEARCH_SESSION_UNIVERSE } = await import('../../api/_utils/sharedResearch/sessionUniverse.js');
    listed = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) && !RESEARCH_SESSION_UNIVERSE.retired(symbol);
  }
  try {
    let record;
    if (check) {
      record = readRecord(file);
    } else {
      const at = argv.indexOf('--decisions');
      const decisionsFile = at >= 0 ? argv[at + 1] : null;
      const dirs = argv.slice(1).filter((a, i) => !a.startsWith('--') && argv[i] !== '--decisions');
      if (dirs.length === 0 || (at >= 0 && !decisionsFile)) { log('connections record: --write needs at least one run\'s folder'); return 2; }
      const runs = dirs.map((dir) => {
        const run = loadRun(dir, list);
        if (run.summary.mode !== 'real') throw new Error(`connections record: ${run.summary.name} is a dry run; the record is made from real runs alone`);
        return { ...run, score: JSON.parse(readFileSync(path.join(dir, 'readers', 'score.json'), 'utf8')) };
      });
      record = recordOf({ readOn: runs.at(-1).summary.today, list, runs, decisions: decisionsFile ? JSON.parse(readFileSync(decisionsFile, 'utf8')) : {} });
    }
    const fails = recordFailsOf(record, { list, onLists: listed });
    if (fails.length > 0) {
      log(`connections record: the record breaks ${fails.length} rule${fails.length === 1 ? '' : 's'}: ${fails.join('; ')}`);
      return 1;
    }
    if (write) writeFileSync(file, recordTextOf(record));
    log(`connections record: ${record.connections.length} living rows on ${record.connections.reduce((n, c) => n + c.on.length, 0)} map rows, companies in ${record.companies.length} places, ${record.places.length} places${write ? '; written' : '; it keeps its rules'}`);
    return 0;
  } catch (err) {
    log(String(err?.message ?? err));
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main().then((code) => { process.exitCode = code; });
