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
// thread did not take it out. Nothing is repaired: a row that fails a check of the record is refused, and so is the
// whole record.
//
// THE LIST OF TODAY DECIDES WHAT A ROW SAYS AND WHERE IT STANDS (the plan thread's page of 31 Dec 2026, 12:03 PM). A
// pair's sentence, who uses whom, and its row on each of its two places' maps are the list's. A row of a run made
// under an earlier list is taken only as far as it was READ under today's:
//   - ITS SENTENCE. Where the list's sentence is the one the run's readers read, nothing more is asked. Where the list
//     changed it, the row needs ONE FRESH READER'S YES to questions 2 and 4 for the list's sentence, given in the answer
//     file (`say`). Without it, or with a "no", the row is out.
//   - ITS MAP LINES. A line of the list that the run's readers read and passed, in that very group, stands. A line that
//     is new, or whose group the list changed, needs one fresh reader's yes to question 3, given in the answer file
//     (`maps`). A "no" leaves that line off, and the row keeps its other line. What did not change is not asked again:
//     an answer that brings a fresh reader's word for a sentence or a line the run's own readers read is refused.
//   - WHO USES WHOM. A row whose run read another buyer than the list names is out.
//   - A pair the list no longer holds is in no file.
// A link may be changed in the answer file (`link`) to the page the first one is a copy of, when the quote stands there
// letter for letter: the chat opens that page itself, and the record's checks are run on the new link.
//
// THE DESIGN THREAD'S ANSWER IS WRITTEN TO ONE RUN'S SHEET. What it takes out of run 1's sheet or takes off one map is
// a row of run 1, and every pair it names must have a living row in that run. A new source that run 2 finds for the
// same pair is read and judged on its own, never thrown out by the old answer.
//
// ONE SOURCE, ONE VERDICT, WHERE THE VERDICT IS ABOUT THE SOURCE. A pair's source is its link and its quote (the
// quote's words in their order: its marks and its capitals do not count). A source is held out of every run when a
// reader refused it on question 1 (the quote does not say the fact) or question 5 (the source is not good enough), or
// when the design thread took its row out. A source a reader refused on another question alone (the sentence, a map
// line) COUNTS AFRESH in a later run: the fault may have been the sentence, and the list has a new one. A map the
// design thread took off a source in one run is off it in every run; a map line a reader refused is off it in that run.
//
// A PAIR IS IN THE FILE AS ONE RUN READ IT, WHOLE: the first run, in the order the runs are given, whose row for the
// pair is left once every "no" is counted. Its fact, its quote and its source go together, and are never mixed with
// another run's. A later run's row for the same pair is a SPARE. It stands on that run's sheet among its rows, so the
// design thread has read it, and it goes into the file only when the earlier row is taken out.
//
// A GROUP HOLDS GROUP_MAX ROWS. The list may name more places for a group. The file takes the first GROUP_MAX of them
// that live, in the list's own order, and a pair cut from one map stays on the other.
//
// THE ANSWER'S FILE:
//   { "rows": { "<run's name>": { "dropPairs": [...], "dropMaps": {...}, "say": {...}, "maps": {...}, "link": {...} } },
//     "dropCompanies": {...}, "dropPlaces": [...] }
//
// THE COMPANIES. A place's companies are the list's, each on the side the list has it on and with the list's own line.
// The ones that are left (code's checks, the readers, the design thread) are put in order by market value here, from
// the runs' folders. THE MARKET VALUES AND THE VENDOR'S TEXT STAY THERE: the record keeps the order, each company's
// short name and, for the smaller ones, the line. A READER'S "NO" TO A COMPANY COUNTS FOR THE RUN IT WAS SAID IN: the
// last run that read the company for that place decides, with that run's readers. A company a run read with another
// line than the list's of today is not taken from that run. A company the design thread took out of a place stays out
// of it, whichever run reads it again.
//
// THE READERS' OWN CHECK. A run's rows are taken only when its readers passed the planted rows: all twelve stood in
// both packs, each reader refused ten or more, none passed both.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DOES_MAX, QUOTE_WORDS, evenShown, factFailsAgainstSource, factFailsOf, hostOf, isDay, noWordsIn, piecesOf, realWordsOf, sayFailsOf, siteKindOfLink, sourceFailsOf,
} from './checks.mjs';
import { BIG_MAX, GROUPS, GROUP_MAX, SMALLER_MAX, fitsGroup, orderBySide, pairIdOf, pairsOf, readList, runOrderOf, sideOf } from './list.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const RECORD_FILE = path.join(HERE, 'record.json');
export const PLACES_MAX = 28;

const isHttps = (url) => { try { return new URL(String(url)).protocol === 'https:'; } catch { return false; } };
const same = (a, b) => a.place === b.place && a.group === b.group;

// ── a run's folder, read under the list of today ────────────────────────────────────────────────────────────────────────

/**
 * A run's pages read back: its summary, and the record of every pair and place it ran THAT THE LIST OF TODAY HOLDS, by
 * the list's own ids. A run made under an earlier list has pages of pairs the list no longer holds: they are named
 * (`gonePairs`) and not read. The folder must hold as many pages as its summary counts.
 */
export function loadRunOver(dir, list = readList()) {
  const read = (file) => JSON.parse(readFileSync(path.join(dir, file), 'utf8'));
  const summary = read('summary.json');
  const pagesIn = (folder) => (existsSync(path.join(dir, folder)) ? readdirSync(path.join(dir, folder)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -'.json'.length)) : []);
  const pairPages = pagesIn('pairs');
  const placePages = pagesIn('places');
  if (pairPages.length !== summary.pairs.run || placePages.length !== summary.places.run) throw new Error('connections record: the run\'s folder does not hold the pages its summary counts');
  const pairs = runOrderOf(pairsOf(list.places));
  const held = new Set(pairs.map((p) => p.id));
  const pairRecords = pairs.filter((p) => pairPages.includes(p.id)).map((p) => read(`pairs/${p.id}.json`));
  const placeRecords = list.places.filter((p) => placePages.includes(p.id)).map((p) => read(`places/${p.id}.json`));
  return { dir, summary, pairRecords, placeRecords, gonePairs: pairPages.filter((id) => !held.has(id)).sort() };
}

// ── a source a reader refused ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * The questions a reader's "no" to which is a "no" to the SOURCE, and holds it out of every later run: question 1 (the
 * quote does not say the fact) and question 5 (the source is not good enough). A "no" to another question alone (the
 * sentence, a map line) is about what was made of the source, and the source counts afresh.
 */
export const HOLD_OUT_QUESTIONS = Object.freeze(['q1', 'q5']);
/**
 * Did a reader refuse this row's source? `verdict`: the row's entry in the readers' score. A row the score does not
 * name was not passed, and its source is held out; so is one that is out with no question named (the stricter reading
 * of a score that does not say why).
 */
export function sourceRefusedBy(verdict) {
  if (!verdict) return true;
  const no = (verdict.readers ?? []).flatMap((x) => x?.no ?? []);
  return no.length === 0 ? verdict.out === true : HOLD_OUT_QUESTIONS.some((q) => no.includes(q));
}

/**
 * A link as the links of two runs are compared: its site and its path. A leading "www.", a slash at its end and
 * anything after "?" or "#" are left aside. Null for a link that cannot be read.
 */
export function linkKeyOf(url) {
  const host = hostOf(url);
  if (!host) return null;
  return `${host}${new URL(String(url)).pathname.replace(/\/+$/, '')}`;
}

/** The trial run's folder: its rows are used by nothing, and it is never read. */
const TRIAL_FOLDER = 'run-1';
/**
 * Is this folder's name the trial run's, however it is spelt? Windows opens "Run-1", "RUN-1", "run-1." and "run-1 " as
 * that one folder, so capitals, and dots or spaces at the end, make no other folder of it.
 */
export const isTrialFolder = (name) => String(name ?? '').replace(/[. ]+$/, '').toLowerCase() === TRIAL_FOLDER;

/**
 * By pair id, the links a later run does not show the model again: the link of every row of this run that a reader
 * refused on question 1 or 5 (sourceRefusedBy), as linkKeyOf writes it. Read from the run's folder: its pages and its
 * readers' score. Only pairs of the list of today are read.
 */
export function refusedLinksOf(dir, list = readList()) {
  if (isTrialFolder(path.basename(path.resolve(dir)))) throw new Error(`connections record: the folder ${TRIAL_FOLDER} is the trial run's and is never read`);
  const run = loadRunOver(dir, list);
  const score = JSON.parse(readFileSync(path.join(dir, 'readers', 'score.json'), 'utf8'));
  const scored = new Map((score.rows ?? []).map((r) => [r.pair, r]));
  const out = {};
  for (const record of run.pairRecords) {
    if (record.outcome !== 'row' || !sourceRefusedBy(scored.get(record.id))) continue;
    const key = linkKeyOf(record.row.url);
    if (key !== null && !(out[record.id] ?? []).includes(key)) out[record.id] = [...(out[record.id] ?? []), key];
  }
  return out;
}

// ── what lives of one run ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The rows of one run that live, AS THAT RUN'S OWN READERS LEFT THEM: passed by code, and by both readers when there is
 * a score. Each with the maps its run put it on. With no score (a dry run, or before the readers) every row code let
 * through is given, on every map that fits.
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
 * The companies of one place that are left, in order by market value, each on the side it stands on (`side`: the
 * list's): the list's smaller ones, the smallest first; its big ones, the biggest first; a smaller one that is bigger
 * than the smallest big one under `tooBig`; any beyond the limits a spare. `out`: tickers the design thread took out.
 */
export function orderOf(placeRecord, out = []) {
  const left = placeRecord.companies.filter((c) => c.outcome === 'belongs' && !out.includes(c.symbol));
  return { ...orderBySide(left.map((c) => ({ symbol: c.symbol, value: c.value, side: c.side })), { smallerMax: SMALLER_MAX, bigMax: BIG_MAX }), left };
}

/** The tickers the readers of one run took out of a place. */
export const readersOutOf = (score, place) => (score?.companies ?? []).filter((c) => c.place === place && c.out).map((c) => c.symbol);

/** The parts of the design thread's answer. */
export const DECISION_KEYS = Object.freeze(['rows', 'dropCompanies', 'dropPlaces']);
/**
 * The parts of its answer to ONE run's sheet: the rows of that run it takes out or takes off one map; and, for a row
 * the list of today changed, one fresh reader's answers (`say`: questions 2 and 4 for the list's sentence; `maps`:
 * question 3 for a map line that is new or whose group changed) and a changed link (`link`).
 */
export const ROW_DECISION_KEYS = Object.freeze(['dropPairs', 'dropMaps', 'say', 'maps', 'link']);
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

/**
 * The names of a row's fact and of its source's short name that stand in an extract of the same result and neither in
 * the quote, the title nor the site's name (checks.mjs: a name may stand in any extract of that result). The record
 * keeps these few words, because it does not keep the extracts: its own check holds the fact and the source's name to
 * the quote, the title, the site's name and these. Read from the run's page, with the very checks the run used.
 * @param {object} record  a pair's page of a run, with its row and the results the model was shown
 */
export function seenOf(record) {
  const { row } = record;
  const extracts = (record.results ?? []).find((r) => r.n === row.item)?.extracts ?? [];
  const namesIn = (fails) => fails.filter((f) => f.startsWith('fact_name_not_in_source:') || f.startsWith('source_word_nowhere:')).map((f) => f.slice(f.indexOf(':') + 1));
  const failsWith = (given) => [...factFailsAgainstSource(row.fact, { quote: row.quote, title: row.title, url: row.url, extracts: given }), ...sourceFailsOf(row.source, { title: row.title, url: row.url, extracts: given })];
  const stillMissing = new Set(namesIn(failsWith(extracts)));
  return [...new Set(namesIn(failsWith([])))].filter((name) => !stillMissing.has(name));
}

// ── the design thread's answer, and what lives over the runs ────────────────────────────────────────────────────────────

/**
 * The design thread's answer, held to its form:
 *   rows           by the run's name, its answer to that run's sheet, and nothing else in it (ROW_DECISION_KEYS):
 *     dropPairs      pair ids taken out
 *     dropMaps       `{ place, group }` of a pair's one map taken out, by pair id: { 'a__b': [{ place, group }] }; the
 *                    place is the place's id and the group is needs, boughtBy or goesWith, as the list writes them
 *     say            one fresh reader's answers for the list's sentence, by pair id, for a row whose sentence the list
 *                    changed, WITH THE SENTENCE THAT WAS READ: { 'a__b': { say: '...', reader: { q2: 'yes', q4: 'yes' } } }.
 *                    The `say` text must be there and must be the list's sentence of today: a yes counts only for the
 *                    very sentence it was said to, so a sentence the list changes later needs a reader again. The list
 *                    holds each pair's sentence, and an answer writes none of its own
 *     maps           one fresh reader's answer to question 3 for a map line of the list that the run's readers did not
 *                    read (a new line, or one whose group changed), by pair id:
 *                    { 'a__b': [{ place, group, reader: { q3: 'yes' } }] }
 *     link           a changed link, by pair id: { 'a__b': 'https://...' }; never to a site of a kind that is never a
 *                    source (checks.mjs siteKindOfLink: the sites a run's results are dropped for)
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
    const { dropPairs = [], dropMaps = {}, say = {}, maps = {}, link = {} } = answer;
    if (!Array.isArray(dropPairs) || !isMap(dropMaps) || !isMap(say) || !isMap(maps) || !isMap(link)) throw new Error(`connections record: the answer for the run "${name}" has parts of the wrong form: dropPairs is a list, dropMaps, say, maps and link are by the pair's id`);
    for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(say), ...Object.keys(maps), ...Object.keys(link)]) if (!pairById.has(id)) throw new Error(`connections record: the answer names ${String(id)}, which is no pair of the list`);
    for (const [id, lines] of [...Object.entries(dropMaps), ...Object.entries(maps)]) {
      for (const d of Array.isArray(lines) && lines.length > 0 ? lines : [null]) {
        if (!pairById.get(id).rows.some((r) => isMap(d) && same(r, d))) throw new Error(`connections record: the answer names the map ${String(d?.place)}.${String(d?.group)} for ${id}, which is no map that pair stands on (the place by its id; the group is needs, boughtBy or goesWith)`);
      }
    }
    for (const [id, url] of Object.entries(link)) {
      if (typeof url !== 'string' || !isHttps(url)) throw new Error(`connections record: the link the answer gives ${id} is no https link`);
      const kind = siteKindOfLink(url);
      if (kind) throw new Error(`connections record: the link the answer gives ${id} is from a site that is never a source (${kind})`);
    }
  }
  for (const id of dropPlaces) if (!places.some((p) => p.id === id)) throw new Error(`connections record: the answer leaves out ${String(id)}, which is no place of the list`);
  for (const [placeId, symbols] of Object.entries(dropCompanies)) {
    if (!places.some((p) => p.id === placeId)) throw new Error(`connections record: the answer takes companies out of ${placeId}, which is no place of the list (a place by its id)`);
    if (!Array.isArray(symbols)) throw new Error(`connections record: the companies the answer takes out of ${placeId} are no list of tickers`);
  }
  const rowsOf = (name) => { const { dropPairs = [], dropMaps = {}, say = {}, maps = {}, link = {} } = rows[name] ?? {}; return { dropPairs, dropMaps, say, maps, link }; };
  return { names, rowsOf, dropCompanies, dropPlaces };
}

/**
 * What lives over the runs, the first run first, once each run's readers, the list of today and the design thread's
 * answer are counted (this file's first lines say the rules).
 *   A PAIR'S ROW lives in a run when code and both readers passed it there, it is read under the list of today (its
 *     sentence, its buyer), and the design thread's answer TO THAT RUN'S SHEET did not take it out. Every pair that
 *     answer names must have a living row in that run (an answer written under the wrong run must not leave a row in).
 *   A PAIR IS GIVEN AS ONE RUN READ IT: the first run, in the order given, whose row for the pair has a map left once
 *     every "no" is counted. A later run's row for the same pair that is left too is a spare (`spares`). A fresh
 *     reader's answers for a sentence whose row is not the one given are not used (`unusedSay`).
 *   A COMPANY is read as the last run that read it read it, with that run's readers' verdict; a run that could not read
 *     it (NOT_READ) read nothing, so what an earlier run read of it stays. Only a company the list names for the place
 *     counts (or one a run added to it), on the list's side, and only as read with the list's own line.
 * It does not ask whether a run's readers passed their own check: the record does (recordOf), a sheet need not.
 * @param {object} p
 * @param {object[]} p.runs        `{ name, pairRecords, placeRecords, score }` of each run, the first run first
 * @param {object} [p.decisions]   the design thread's answer (answerOf)
 * @param {object} p.list          the list
 * @returns {{
 *   pairs: Map<string, { item: object, record: object, on: Array<{ place: string, group: string }>, say: string, url: string, run: string }>,
 *   outElsewhere: Array<{ run: string, pair: string, whole: boolean, maps: object[] }>,   what a row that lives in its
 *                                                   own run lost to a "no" said in another: all of it, or these maps
 *   spares: Array<{ run: string, pair: string, from: string }>,   a row of `run` that is left, and is not given because
 *                                                   the run `from` came first with a row for the pair
 *   unusedSay: Array<{ run: string, pair: string, held: string|null }>,   a fresh reader's answers under `run` for a
 *                                                   sentence whose row is not the one given: the run `held` has the
 *                                                   pair, or (null) that row is out
 *   notRead: Array<{ run: string, pair: string, why: string }>,   a row its own run's readers passed that is not read
 *                                                   under the list of today: its sentence, or who uses whom
 *   linesNotRead: Array<{ run: string, pair: string, place: string, group: string }>,   a map line of the list for a
 *                                                   row that lives, which nobody read for that row, or a fresh reader refused
 *   cut: Array<{ pair: string, place: string, group: string }>,   a living row cut from a group that holds GROUP_MAX already
 *   companies: Map<string, Map<string, object>>,   by place id, every company a run read for it, by ticker
 *   kept: string[],                                 the places that are not left out
 *   dropCompanies: object,
 * }}
 */
export function livingOver({ runs, decisions = {}, list }) {
  const { places } = list;
  const allPairs = pairsOf(places);
  const pairById = new Map(allPairs.map((p) => [p.id, p]));
  const answer = answerOf(decisions, { runs, places, pairById });
  const kept = places.map((p) => p.id).filter((id) => !answer.dropPlaces.includes(id));
  const readings = []; // each run's rows that live in that run and are read under the list of today, the first run first
  const noTo = new Set(); // the sources that are held out of every run
  const mapsOff = new Map(); // by source, the maps the design thread took off it in any run
  const notRead = [];
  const linesNotRead = [];
  runs.forEach((run, n) => {
    const name = answer.names[n];
    const { dropPairs, dropMaps, say, maps: reread, link } = answer.rowsOf(name);
    const scored = new Map((run.score?.rows ?? []).map((r) => [r.pair, r]));
    const here = new Map(livingOf(run).map((item) => [item.pair, item]));
    for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(say), ...Object.keys(reread), ...Object.keys(link)]) {
      if (!here.has(id)) throw new Error(`connections record: the answer for the run "${name}" names ${id}, which has no living row in that run`);
    }
    for (const record of run.pairRecords) {
      if (record.outcome !== 'row') continue;
      const pair = pairById.get(record.id);
      if (!pair) continue; // a pair the list no longer holds: its row is in no file
      const key = sourceKeyOf(record.id, record.row);
      const item = here.get(record.id);
      if (!item) {
        // taken out by a reader of this run: the source is held out only where the "no" was to the source itself
        if (sourceRefusedBy(scored.get(record.id))) noTo.add(key);
        continue;
      }
      // the sentence: the list's. Read by the run's own readers, or by one fresh reader (questions 2 and 4)
      const listSay = evenShown(pair.say);
      const fresh = say[pair.id];
      const readHere = record.row.say === listSay;
      if (fresh !== undefined) {
        // a yes counts only for the very sentence it was said to: the answer carries the sentence that was read, and it is the list's of today
        if (typeof fresh?.say !== 'string') throw new Error(`connections record: the fresh reader's answers for the sentence of ${pair.id} do not carry the sentence that was read (say); a yes counts only for the very sentence it was said to`);
        if (evenShown(fresh.say) !== listSay) throw new Error(`connections record: the fresh reader's answers for ${pair.id} were said to a sentence that is not the list's sentence of today; a yes counts only for the very sentence it was said to, and an answer writes none of its own`);
        if (readHere) throw new Error(`connections record: the answer brings a fresh reader's answers for the sentence of ${pair.id}, which the run's own readers read; what did not change is not asked again`);
      }
      // the map lines: the list's. Each read and passed by the run's own readers in that very group, or by one fresh reader (question 3)
      const freshLines = reread[pair.id] ?? [];
      for (const f of freshLines) {
        if (record.maps.some((m) => m.fits && same(m, f))) throw new Error(`connections record: the answer brings a fresh reader's answer for the map ${f.place}.${f.group} of ${pair.id}, which the run's own readers read; what did not change is not asked again`);
      }
      const lines = pair.rows.filter((r) => item.claims.some((c) => same(c, r)) || freshLines.some((f) => same(f, r) && f?.reader?.q3 === 'yes')).map(({ place, group, to }) => ({ place, group, to }));
      const dropped = dropMaps[pair.id] ?? [];
      if (dropped.length > 0) mapsOff.set(key, [...(mapsOff.get(key) ?? []), ...dropped]);
      const on = dropPairs.includes(pair.id) ? [] : lines.filter((c) => !dropped.some((d) => same(d, c)));
      if (dropPairs.includes(pair.id) || (lines.length > 0 && on.length === 0)) {
        if (fresh !== undefined) throw new Error(`connections record: the answer brings a fresh reader's answers for the sentence of ${pair.id}, which has no living row`);
        noTo.add(key); // taken out by the design thread
        continue;
      }
      // a row whose run read another buyer than the list names is not taken. This stands BELOW the design thread's
      // take-outs, so that a source it took out of such a row is held out of every run all the same
      if (record.row.buys !== pair.uses) { notRead.push({ run: name, pair: pair.id, why: 'its run read another buyer than the list names' }); continue; }
      for (const r of pair.rows) if (!lines.some((c) => same(c, r))) linesNotRead.push({ run: name, pair: pair.id, place: r.place, group: r.group });
      const sentenceRead = readHere || (fresh?.reader?.q2 === 'yes' && fresh?.reader?.q4 === 'yes');
      if (!sentenceRead) { notRead.push({ run: name, pair: pair.id, why: fresh === undefined ? 'the list changed its sentence, and no fresh reader has read the new one' : 'the fresh reader did not say yes to questions 2 and 4 for the list\'s sentence' }); continue; }
      if (on.length === 0) { notRead.push({ run: name, pair: pair.id, why: 'none of the list\'s map lines was read for it' }); continue; }
      readings.push({ run: name, key, item, record, pair, on, fresh: fresh !== undefined, url: link[pair.id] ?? record.row.url });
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
      if (reading.fresh) unusedSay.push({ run: reading.run, pair: item.pair, held: on.length > 0 ? held.run : null });
      continue;
    }
    pairs.set(item.pair, { item, record: reading.record, on: on.map(({ place, group }) => ({ place, group })), say: evenShown(reading.pair.say), url: reading.url, run: reading.run });
  }
  // a group holds GROUP_MAX rows: the first that live, in the list's own order. A pair of a place that is left out
  // takes no room: it is in no file. A pair cut from one map stays on the other
  const cut = [];
  const pairOfPlaces = new Map(allPairs.flatMap((p) => [[`${p.first} ${p.second}`, p], [`${p.second} ${p.first}`, p]]));
  for (const place of places) {
    for (const group of GROUPS) {
      let n = 0;
      for (const to of place[group]) {
        const pair = pairOfPlaces.get(`${place.id} ${to}`);
        const living = pair && pairs.get(pair.id);
        if (!living || !kept.includes(pair.first) || !kept.includes(pair.second) || !living.on.some((o) => same(o, { place: place.id, group }))) continue;
        n += 1;
        if (n <= GROUP_MAX) continue;
        living.on = living.on.filter((o) => !same(o, { place: place.id, group }));
        cut.push({ pair: pair.id, place: place.id, group });
      }
    }
  }
  for (const [id, living] of [...pairs]) if (living.on.length === 0) pairs.delete(id); // cut from both its maps
  const companies = new Map(places.map((place) => {
    const read = new Map();
    for (const run of runs) {
      const record = run.placeRecords.find((r) => r.id === place.id);
      if (!record) continue;
      const refused = readersOutOf(run.score, place.id); // a reader's "no" counts for the run it was said in
      for (const c of record.companies) {
        const listed = sideOf(place, c.symbol);
        if (listed === null && c.extra !== true) continue; // the list no longer names it in this place
        // a run that could not read a company read nothing: what an earlier run read of it stays
        if (c.outcome !== 'belongs' && NOT_READ.includes(c.why) && read.has(c.symbol)) continue;
        const line = listed === null ? c.does : evenShown(place.does[c.symbol]);
        const entry = { ...c, side: listed ?? 'smaller' };
        if (c.outcome !== 'belongs') read.set(c.symbol, entry);
        else if (c.does !== line) read.set(c.symbol, { ...entry, outcome: 'left_out', why: 'read_with_another_line' });
        else if (refused.includes(c.symbol)) read.set(c.symbol, { ...entry, outcome: 'left_out', why: 'a_reader_said_no' });
        else read.set(c.symbol, entry);
      }
    }
    for (const symbol of answer.dropCompanies[place.id] ?? []) if (!read.has(symbol)) throw new Error(`connections record: the answer takes ${String(symbol)} out of ${place.id}, and no run read that company for that place (a company by its ticker)`);
    return [place.id, read];
  }));
  return { pairs, outElsewhere, spares, unusedSay, notRead, linesNotRead, cut, companies, kept, dropCompanies: answer.dropCompanies };
}

// ── the record made ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** A fresh reader's answers that are not used, in words: the row is out, or another run's row comes first for the pair. */
export const unusedSayLineOf = ({ run, pair, held }) => `the fresh reader's answers the answer brings under the run "${run}" for the sentence of ${pair} are not used: ${held === null ? 'that row is out' : `the row of the run "${held}" comes first for that pair`}`;
/** A row its run's readers passed that is not read under the list of today, in words. */
export const notReadLineOf = ({ run, pair, why }) => `the row of the run "${run}" for ${pair} is not taken: ${why}`;
/** A row cut from a full group, in words. */
export const cutLineOf = ({ pair, place, group }) => `${pair} is cut from the map ${place}.${group}: the group holds ${GROUP_MAX} living rows that the list names before it`;

/**
 * The record, from the runs and the design thread's answer.
 * @param {object} p
 * @param {string|null} p.readOn   the day of the last run (null only for a record with no row and no company)
 * @param {object} p.list          the list (list.mjs readList)
 * @param {object[]} p.runs        `{ name, pairRecords, placeRecords, score }` of each real run, the first run first
 * @param {object} [p.decisions]   the design thread's answer (answerOf above says its form)
 * @param {(line: string) => void} [p.onNote]  told each thing that is not used, not taken or cut
 */
export function recordOf({ readOn, list, runs, decisions = {}, onNote = () => {} }) {
  const { places } = list;
  const over = livingOver({ runs, decisions, list });
  for (const unused of over.unusedSay) onNote(unusedSayLineOf(unused));
  for (const row of over.notRead) onNote(notReadLineOf(row));
  for (const row of over.cut) onNote(cutLineOf(row));
  for (const run of runs) if (run.score?.planted?.ok !== true) throw new Error('connections record: a run\'s readers have not passed their own check on the planted rows; its rows are not taken');
  const { kept } = over;
  const connections = [];
  for (const pair of pairsOf(places)) {
    const living = over.pairs.get(pair.id);
    // a row to or from a place that is left out goes with the place
    if (!living || !kept.includes(pair.first) || !kept.includes(pair.second)) continue;
    const { row } = living.record;
    const seen = seenOf(living.record);
    connections.push({ first: pair.first, second: pair.second, buys: pair.uses, say: living.say, fact: row.fact, quote: row.quote, source: row.source, title: row.title, day: row.day, url: living.url, on: living.on, ...(seen.length > 0 ? { seen } : {}) });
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
 * sentence, the fact against its quote, its title, its site and the names the run saw in the result's extracts, the
 * source's name, the quote's length), each row against the list (its sentence, who uses whom, its maps), the companies
 * against the list (the side, the line), and the limits of section 7.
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
    if (c.buys !== pair.uses) fails.push(at('buys_is_not_the_list_s'));
    if (!Array.isArray(c.on) || c.on.length === 0) { fails.push(at('on_no_map')); continue; }
    for (const [i, o] of c.on.entries()) {
      const row = pair.rows.find((r) => same(r, o));
      if (!row) fails.push(at('map_not_on_the_list'));
      else if (!fitsGroup(row, pair, c.buys)) fails.push(at('group_does_not_fit'));
      if (c.on.findIndex((x) => same(x, o)) !== i) fails.push(at('map_twice'));
    }
    for (const key of ['say', 'fact', 'quote', 'source', 'title']) if (typeof c[key] !== 'string' || evenShown(c[key]) !== c[key] || (key !== 'title' && !c[key])) fails.push(at(`${key}_not_evened_text`));
    if (fails.some((f) => f.endsWith(`_not_evened_text:${id}`))) continue;
    if (c.say !== evenShown(pair.say)) fails.push(at('say_is_not_the_list_s'));
    // the names the run saw in an extract of the same result: each one word, and a word of the fact or of the source's name
    const also = c.seen === undefined ? [] : c.seen;
    const rowWords = new Set([...piecesOf(c.fact), ...piecesOf(c.source)].map((p) => p.toLowerCase()));
    if (!Array.isArray(also) || (c.seen !== undefined && also.length === 0) || also.some((w) => typeof w !== 'string' || piecesOf(w).length !== 1 || piecesOf(w)[0] !== w || !rowWords.has(w.toLowerCase()))) { fails.push(at('seen_is_no_list_of_the_row_s_own_names')); continue; }
    const extracts = also.length > 0 ? [also.join(' ')] : [];
    fails.push(...sayFailsOf(c.say, names).map(at));
    fails.push(...factFailsOf(c.fact).map(at));
    fails.push(...factFailsAgainstSource(c.fact, { quote: c.quote, title: c.title, url: c.url, extracts }).map(at));
    fails.push(...sourceFailsOf(c.source, { title: c.title, url: c.url, extracts }).map(at));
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
    const place = places.find((p) => p.id === entry.place);
    for (const c of entry.smaller) {
      if (typeof c?.does !== 'string' || !c.does || evenShown(c.does) !== c.does) { fails.push(at(`does_missing:${String(c?.symbol)}`)); continue; }
      if ([...c.does].length > DOES_MAX) fails.push(at(`does_too_long:${c.symbol}`));
      for (const w of noWordsIn(c.does)) fails.push(at(`does_word:${w}:${c.symbol}`));
      // a company the list names stands on the list's side, with the list's line; one a run added stands on the smaller side
      if (sideOf(place, c.symbol) === 'big') fails.push(at(`company_on_the_other_side:${c.symbol}`));
      else if (sideOf(place, c.symbol) === 'smaller' && c.does !== evenShown(place.does[c.symbol])) fails.push(at(`does_is_not_the_list_s:${c.symbol}`));
    }
    for (const c of entry.big) {
      if (c && Object.hasOwn(c, 'does')) fails.push(at(`big_company_with_a_line:${String(c.symbol)}`));
      if (sideOf(place, c?.symbol) !== 'big') fails.push(at(`company_on_the_other_side:${String(c?.symbol)}`));
    }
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
        if (isTrialFolder(path.basename(path.resolve(dir)))) throw new Error(`connections record: the folder ${TRIAL_FOLDER} is the trial run's; the record is made from no row of it`);
        const run = loadRunOver(dir, list);
        if (run.summary.mode !== 'real') throw new Error(`connections record: ${run.summary.name} is a dry run; the record is made from real runs alone`);
        if (run.gonePairs.length > 0) log(`connections record: ${run.summary.name} holds pages of ${run.gonePairs.length} pairs the list no longer has; they are not read`);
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
