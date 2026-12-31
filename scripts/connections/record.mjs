// scripts/connections/record.mjs
//
// Connections, first build: THE RECORD (the plan thread's page of 30 Dec 2026, section 7). `record.json` holds every
// living row with its quote, and each place's companies in their order. This file makes it from the runs' folders, the
// two readers' score and the design thread's answer, and holds it to its rules. `build.mjs` makes the screens' file from
// it. No clock and no network.
//
//   node scripts/connections/record.mjs --check                                   is record.json what its rules allow?
//   node scripts/connections/record.mjs --write <run folder> [<run folder> ...]   make it from the runs, the first run first
//                                       [--decisions <file>]                      (a pair stays as the first run read it)
//
// WHAT LIVES. A pair's row lives when code's checks passed it in a run, both readers said yes to it, and the design
// thread did not take it out. It stands on each of the pair's maps whose group fits what the source shows, less any map
// a reader or the design thread took out. A sentence the design thread changed goes through code's checks again here,
// and is taken only with one fresh reader's yes to questions 2 and 4. Nothing is repaired: a changed sentence that
// fails a check is refused, and so is the whole record.
//
// THE DESIGN THREAD'S ANSWER IS WRITTEN TO ONE RUN'S SHEET. What it takes out of run 1's sheet, takes off one map or
// rewords is a row of run 1, and every pair it names must have a living row in that run. A new source that run 2 finds
// for the same pair is read and judged on its own, never thrown out by the old answer and never given the old row's
// reworded sentence.
//
// ONE SOURCE, ONE VERDICT, WHICHEVER RUN. A pair's source is its link and its quote (the quote's words in their order:
// its marks and its capitals do not count). When two runs find the same source for a pair, a "no" to it in either run,
// a reader's or the design thread's, takes it out of both, whichever run came first, and a map taken off it in one run
// is off it in both.
//
// A PAIR IS IN THE FILE AS ONE RUN READ IT, WHOLE: the first run, in the order the runs are given, whose row for the
// pair is left once every "no" is counted. Its fact, its quote, its maps and its sentence (or the one the design thread
// wrote for it under that run) go together, and are never mixed with another run's. A later run's row for the same
// pair, from the same source or from another, is a SPARE. It stands on that run's sheet among its rows, so the design
// thread has read it, and it goes into the file only when the earlier row is taken out. A sentence the design thread
// changed for a spare, or for a row that is out, is not used, and the command says so, also where the same answer
// leaves the pair's place out. (A sentence changed for the row that comes first goes out with its place when the same
// answer leaves that place out, and nothing more is said of it. It is checked like every other all the same.)
//
// THE ANSWER'S FILE:
//   { "rows": { "<run's name>": { "dropPairs": [...], "dropMaps": {...}, "say": {...} } }, "dropCompanies": {...}, "dropPlaces": [...] }
//
// THE COMPANIES. The companies that are left in a place (code's checks, both readers, the design thread) are put in
// order by market value here, from the runs' folders. THE MARKET VALUES AND THE VENDOR'S TEXT STAY THERE: the record
// keeps the order, each company's short name and, for the smaller ones, the line. A company the design thread took out
// of a place stays out of it, whichever run reads it again, and so does a company a reader said "no" to in that place:
// a later run's readers do not put it back.
//
// THE READERS' OWN CHECK. A run's rows are taken only when its readers passed the planted rows: all twelve stood in
// both packs, each reader refused ten or more, none passed both.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DOES_MAX, QUOTE_WORDS, evenShown, factFailsAgainstSource, factFailsOf, isDay, noWordsIn, orderByValue, piecesOf, realWordsOf, sayFailsOf, sourceFailsOf,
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

/** The parts of the design thread's answer. */
export const DECISION_KEYS = Object.freeze(['rows', 'dropCompanies', 'dropPlaces']);
/** The parts of its answer to ONE run's sheet: the rows of that run it takes out, takes off one map, or rewords. */
export const ROW_DECISION_KEYS = Object.freeze(['dropPairs', 'dropMaps', 'say']);
/** Why a run left a company out when it could not read it at all: the vendor gave no answer, the call was not sent, the model's turn failed or passed it over. */
export const NOT_READ = Object.freeze(['read_failed', 'not_sent', 'model_failed', 'not_answered', 'answered_twice']);

const isMap = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** A run's name: the one its summary carries. */
export const nameOfRun = (run, n = 0) => String(run?.name ?? run?.summary?.name ?? `run ${n + 1}`);
/**
 * One source of a pair, as it is told apart from another: the pair, the link, and the quote's words in their order,
 * whatever their capitals (piecesOf: a cut mark or a period at the quote's end, a quote mark or a possessive do not
 * make it another source; nor do the capitals of a title against the same words in an extract).
 */
const sourceKeyOf = (pairId, row) => [pairId, row.url, piecesOf(row.quote).join(' ').toLowerCase()].join('\n');

// ── the design thread's answer, and what lives over the runs ────────────────────────────────────────────────────────────

/**
 * The design thread's answer, held to its form:
 *   rows           by the run's name, its answer to that run's sheet, and nothing else in it (ROW_DECISION_KEYS):
 *     dropPairs      pair ids taken out
 *     dropMaps       `{ place, group }` of a pair's one map taken out, by pair id: { 'a__b': [{ place, group }] }; the
 *                    place is the place's id and the group is needs, boughtBy or goesWith, as the list writes them
 *     say            changed sentences by pair id: { 'a__b': { say, reader: { q2: 'yes', q4: 'yes' } } }
 *   dropCompanies  tickers taken out, by place id: { 'place-id': ['SYM'] }
 *   dropPlaces     place ids left out of the file; every row to or from one goes with it
 * An answer that names something that is not there (a part that is no part of an answer, a run that is none of the
 * runs, a pair or a place the list does not hold, a map the pair does not stand on) is refused whole: a misspelt name
 * must not leave a row in.
 */
function answerOf(decisions, { runs, places, pairById }) {
  if (!isMap(decisions)) throw new Error('connections record: the answer is no object');
  for (const key of Object.keys(decisions)) if (!DECISION_KEYS.includes(key)) throw new Error(`connections record: the answer holds "${key}", which is no part of an answer (${DECISION_KEYS.join(', ')})`);
  const { rows = {}, dropCompanies = {}, dropPlaces = [] } = decisions;
  if (!isMap(rows) || !isMap(dropCompanies) || !Array.isArray(dropPlaces)) throw new Error('connections record: the answer\'s parts have the wrong form: rows is by the run\'s name, dropCompanies by the place\'s id, dropPlaces is a list');
  const names = runs.map(nameOfRun);
  if (new Set(names).size !== names.length) throw new Error(`connections record: two of the runs have one name (${names.join(', ')})`);
  for (const [name, answer] of Object.entries(rows)) {
    if (!names.includes(name)) throw new Error(`connections record: the answer names the run "${name}", which is none of the runs given (${names.join(', ') || 'none'})`);
    if (!isMap(answer)) throw new Error(`connections record: the answer for the run "${name}" is no object`);
    for (const key of Object.keys(answer)) if (!ROW_DECISION_KEYS.includes(key)) throw new Error(`connections record: the answer for the run "${name}" holds "${key}", which is no part of it (${ROW_DECISION_KEYS.join(', ')})`);
    const { dropPairs = [], dropMaps = {}, say = {} } = answer;
    if (!Array.isArray(dropPairs) || !isMap(dropMaps) || !isMap(say)) throw new Error(`connections record: the answer for the run "${name}" has parts of the wrong form: dropPairs is a list, dropMaps and say are by the pair's id`);
    for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(say)]) if (!pairById.has(id)) throw new Error(`connections record: the answer names ${String(id)}, which is no pair of the list`);
    for (const [id, maps] of Object.entries(dropMaps)) {
      for (const d of Array.isArray(maps) && maps.length > 0 ? maps : [null]) {
        if (!pairById.get(id).rows.some((r) => isMap(d) && same(r, d))) throw new Error(`connections record: the answer takes ${id} off the map ${String(d?.place)}.${String(d?.group)}, which is no map that pair stands on (the place by its id; the group is needs, boughtBy or goesWith)`);
      }
    }
  }
  for (const id of dropPlaces) if (!places.some((p) => p.id === id)) throw new Error(`connections record: the answer leaves out ${String(id)}, which is no place of the list`);
  for (const [placeId, symbols] of Object.entries(dropCompanies)) {
    if (!places.some((p) => p.id === placeId)) throw new Error(`connections record: the answer takes companies out of ${placeId}, which is no place of the list (a place by its id)`);
    if (!Array.isArray(symbols)) throw new Error(`connections record: the companies the answer takes out of ${placeId} are no list of tickers`);
  }
  const rowsOf = (name) => { const { dropPairs = [], dropMaps = {}, say = {} } = rows[name] ?? {}; return { dropPairs, dropMaps, say }; };
  return { names, rowsOf, dropCompanies, dropPlaces };
}

/**
 * What lives over the runs, the first run first, once each run's readers and the design thread's answer are counted.
 *   A PAIR'S ROW lives in a run when code and both readers passed it there and the design thread's answer TO THAT RUN'S
 *     SHEET did not take it out. Every pair that answer names must have a living row in that run (an answer written
 *     under the wrong run must not leave a row in).
 *   ONE SOURCE, ONE VERDICT. A row's source is its pair, its link and its quote (sourceKeyOf). A "no" to a source in
 *     any run takes it out of every run that found it, whichever run came first and in whatever order the runs are
 *     given: a reader's "no" (a row the readers' score does not name is not passed either), and the design thread
 *     taking the row, or its last map, out. A map taken off a source in one run, by a reader or by the design thread,
 *     is off it in every run. Another source for the same pair is judged on its own: a "no" to it leaves this one as
 *     it was, and it is never given this one's reworded sentence.
 *   A PAIR IS GIVEN AS ONE RUN READ IT: the first run, in the order given, whose row for the pair has a map left once
 *     every "no" is counted. The row is that run's, whole: its fact, its quote, its own maps less what was taken off,
 *     and its sentence, or the one the design thread wrote for it under that run. A later run's row for the same pair
 *     that is left too, from the same source or from another, is a spare (`spares`): it stands among the rows of its
 *     own run's sheet, and it takes the pair's place only when the earlier row goes. A changed sentence whose row is
 *     not the one given is not used (`unusedSay`). Nothing here throws for what the rows of another run given hold: a
 *     throw is about two runs given under one name, about the answer's own form, about the one run a part of it names,
 *     or about a run or a company the answer names that is not among the runs given (so a sheet is made with every
 *     run its answer names).
 *   A COMPANY is read as the last run that read it read it; a run that could not read it (NOT_READ) read nothing, so
 *     what an earlier run read of it stays. A company the design thread took out of a place stays out of it, and so
 *     does a company a reader said "no" to in that place, in whichever run and whatever a later run's readers say.
 * It does not ask whether a run's readers passed their own check: the record does (recordOf), a sheet need not.
 * @param {object} p
 * @param {object[]} p.runs        `{ name, pairRecords, placeRecords, score }` of each run, the first run first
 * @param {object} [p.decisions]   the design thread's answer (answerOf)
 * @param {object} p.list          the list
 * @returns {{
 *   pairs: Map<string, { item: object, on: Array<{ place: string, group: string }>, say: string, run: string }>,
 *   outElsewhere: Array<{ run: string, pair: string, whole: boolean, maps: object[] }>,   what a row that lives in its
 *                                                   own run lost to a "no" said in another: all of it, or these maps
 *   spares: Array<{ run: string, pair: string, from: string }>,   a row of `run` that is left, and is not given because
 *                                                   the run `from` came first with a row for the pair
 *   unusedSay: Array<{ run: string, pair: string, held: string|null }>,   a sentence the answer changed under `run`
 *                                                   whose row is not the one given: the run `held` has the pair, or
 *                                                   (null) that row is out
 *   companies: Map<string, Map<string, object>>,   by place id, every company a run read for it, by ticker
 *   kept: string[],                                 the places that are not left out
 *   dropCompanies: object,
 * }}
 */
export function livingOver({ runs, decisions = {}, list }) {
  const { places, names } = list;
  const pairById = new Map(pairsOf(places).map((p) => [p.id, p]));
  const answer = answerOf(decisions, { runs, places, pairById });
  const readings = []; // each run's rows that live in that run, the first run first
  const noTo = new Set(); // the sources that got a "no" in any run
  const mapsOff = new Map(); // by source, the maps taken off it in any run
  runs.forEach((run, n) => {
    const name = answer.names[n];
    const { dropPairs, dropMaps, say } = answer.rowsOf(name);
    const here = new Map(livingOf(run).map((item) => [item.pair, item]));
    for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(say)]) {
      if (!here.has(id)) throw new Error(`connections record: the answer for the run "${name}" names ${id}, which has no living row in that run`);
    }
    for (const record of run.pairRecords) {
      if (record.outcome !== 'row') continue;
      const key = sourceKeyOf(record.id, record.row);
      const item = here.get(record.id);
      if (!item) { noTo.add(key); continue; } // taken out by a reader of this run
      const dropped = dropMaps[item.pair] ?? [];
      // the maps taken off this source in this run: by a reader (they fit, and the readers left them out), by the design thread
      const off = [...record.maps.filter((m) => m.fits && !item.claims.some((c) => same(c, m))), ...dropped];
      if (off.length > 0) mapsOff.set(key, [...(mapsOff.get(key) ?? []), ...off]);
      const on = dropPairs.includes(item.pair) ? [] : item.claims.filter((c) => !dropped.some((d) => same(d, c)));
      const changed = say[item.pair];
      if (on.length === 0) {
        if (changed !== undefined) throw new Error(`connections record: the answer changes the sentence of ${item.pair}, which has no living row`);
        noTo.add(key); // taken out by the design thread
        continue;
      }
      let sentence = null;
      if (changed !== undefined) {
        if (changed?.reader?.q2 !== 'yes' || changed?.reader?.q4 !== 'yes') throw new Error(`connections record: the changed sentence of ${item.pair} has no fresh reader's yes to questions 2 and 4`);
        const fails = sayFailsOf(changed.say, names);
        if (fails.length > 0) throw new Error(`connections record: the changed sentence of ${item.pair} fails ${fails.join(', ')}`);
        sentence = evenShown(changed.say);
      }
      readings.push({ run: name, key, item, on, sentence });
    }
  });
  const pairs = new Map();
  const outElsewhere = [];
  const spares = [];
  const unusedSay = [];
  for (const reading of readings) { // the first run first: the first row of a pair that is left has it
    const { key, item } = reading;
    const off = mapsOff.get(key) ?? [];
    const on = noTo.has(key) ? [] : reading.on.filter((c) => !off.some((d) => same(d, c)));
    // what this row lost to a "no" said in another run (its own run's are counted in `reading.on` already)
    const lost = reading.on.filter((c) => !on.includes(c));
    if (lost.length > 0) outElsewhere.push({ run: reading.run, pair: item.pair, whole: on.length === 0, maps: lost });
    const held = pairs.get(item.pair);
    if (on.length === 0 || held) {
      // out, or a spare: what an earlier run left of this pair stays as it is, whole
      if (on.length > 0) spares.push({ run: reading.run, pair: item.pair, from: held.run });
      if (reading.sentence !== null) unusedSay.push({ run: reading.run, pair: item.pair, held: on.length > 0 ? held.run : null });
      continue;
    }
    pairs.set(item.pair, { item, on: on.map(({ place, group }) => ({ place, group })), say: reading.sentence ?? item.row.say, run: reading.run });
  }
  const companies = new Map(places.map((place) => {
    const read = new Map();
    // a reader's "no" to a company in this place, in whichever run: it holds in every run
    const refused = new Set(runs.flatMap((run) => readersOutOf(run.score, place.id)));
    for (const run of runs) {
      const record = run.placeRecords.find((r) => r.id === place.id);
      if (!record) continue;
      for (const c of record.companies) {
        // a run that could not read a company read nothing: what an earlier run read of it stays
        if (c.outcome !== 'belongs' && NOT_READ.includes(c.why) && read.has(c.symbol)) continue;
        read.set(c.symbol, refused.has(c.symbol) ? { ...c, outcome: 'left_out' } : c);
      }
    }
    for (const symbol of answer.dropCompanies[place.id] ?? []) if (!read.has(symbol)) throw new Error(`connections record: the answer takes ${String(symbol)} out of ${place.id}, and no run read that company for that place (a company by its ticker)`);
    return [place.id, read];
  }));
  return { pairs, outElsewhere, spares, unusedSay, companies, kept: places.map((p) => p.id).filter((id) => !answer.dropPlaces.includes(id)), dropCompanies: answer.dropCompanies };
}

// ── the record made ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** One sentence of the answer that is not used, in words: its row is out, or another run's row comes first for the pair. */
export const unusedSayLineOf = ({ run, pair, held }) => `the sentence the answer changes under the run "${run}" for ${pair} is not used: ${held === null ? 'that row is out' : `the row of the run "${held}" comes first for that pair`}`;

/**
 * The record, from the runs and the design thread's answer.
 * @param {object} p
 * @param {string|null} p.readOn   the day of the last run (null only for a record with no row and no company)
 * @param {object} p.list          the list (list.mjs readList)
 * @param {object[]} p.runs        `{ name, pairRecords, placeRecords, score }` of each real run, the first run first
 * @param {object} [p.decisions]   the design thread's answer (answerOf above says its form)
 * @param {(line: string) => void} [p.onNote]  told each thing of the answer that is not used (unusedSayLineOf)
 */
export function recordOf({ readOn, list, runs, decisions = {}, onNote = () => {} }) {
  const { places } = list;
  const over = livingOver({ runs, decisions, list });
  for (const unused of over.unusedSay) onNote(unusedSayLineOf(unused));
  for (const run of runs) if (run.score?.planted?.ok !== true) throw new Error('connections record: a run\'s readers have not passed their own check on the planted rows; its rows are not taken');
  const { kept } = over;
  const connections = [];
  for (const pair of pairsOf(places)) {
    const living = over.pairs.get(pair.id);
    // a row to or from a place that is left out goes with the place
    if (!living || !kept.includes(pair.first) || !kept.includes(pair.second)) continue;
    const { row } = living.item;
    connections.push({ first: pair.first, second: pair.second, buys: row.buys, say: living.say, fact: row.fact, quote: row.quote, source: row.source, title: row.title, day: row.day, url: row.url, on: living.on });
  }
  const companies = [];
  for (const place of places) {
    if (!kept.includes(place.id)) continue;
    const read = over.companies.get(place.id);
    if (read.size === 0) continue;
    const order = orderOf({ companies: [...read.values()] }, over.dropCompanies[place.id] ?? []);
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
    for (const key of ['say', 'fact', 'quote', 'source', 'title']) if (typeof c[key] !== 'string' || evenShown(c[key]) !== c[key] || (key !== 'title' && !c[key])) fails.push(at(`${key}_not_evened_text`));
    if (fails.some((f) => f.endsWith(`_not_evened_text:${id}`))) continue;
    fails.push(...sayFailsOf(c.say, names).map(at));
    fails.push(...factFailsOf(c.fact).map(at));
    fails.push(...factFailsAgainstSource(c.fact, { quote: c.quote, title: c.title, url: c.url }).map(at));
    fails.push(...sourceFailsOf(c.source, { title: c.title, url: c.url }).map(at));
    const quoteWords = realWordsOf(c.quote).length;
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
      if (typeof c?.does !== 'string' || !c.does || evenShown(c.does) !== c.does) { fails.push(at(`does_missing:${String(c?.symbol)}`)); continue; }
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
  // one answer file and no more: a second --decisions would be passed over without a word, and a row it takes out would stay
  const once = (flag) => flags.filter((f) => f === flag).length <= 1;
  const write = argv[0] === '--write' && flags.every((f) => f === '--write' || f === '--decisions') && once('--write') && once('--decisions');
  if (!check && !write) {
    log('connections record: say --check, or --write and the runs\' folders, the first run first (and --decisions with one file: the design thread\'s whole answer)');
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
        return { ...run, name: run.summary.name, score: JSON.parse(readFileSync(path.join(dir, 'readers', 'score.json'), 'utf8')) };
      });
      record = recordOf({ readOn: runs.at(-1).summary.today, list, runs, decisions: decisionsFile ? JSON.parse(readFileSync(decisionsFile, 'utf8')) : {}, onNote: (line) => log(`connections record: ${line}`) });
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
