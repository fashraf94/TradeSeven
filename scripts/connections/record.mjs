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
// letter for letter: the chat opens that page itself, and the record's checks are run on the new link. (Since the page
// of 1 Jan 2027 "letter for letter" is read after the tool's own way of storing quote marks and apostrophes, and with
// no other difference.)
// A SOURCE'S SHORT NAME may be changed in the answer file (`source`; the page of 1 Jan 2027): the name a player reads
// under a fact. Only the name changes: the fact, the quote, the link and the sentence stay. The new name is taken only
// when the run's own check of a source's name passes it (checks.mjs sourceFailsOf: with the row's title, the link the
// row has in the record, and the extracts of the same result). Where that check refuses it the old name stays, and the
// record's command and the sheet say which.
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
// A ROW READ A SECOND TIME (the plan thread's page of 31 Dec 2026, 4:41 PM). A row that code let through and its run's
// readers took out may be read once more, by two fresh readers, each alone, with the list's sentence of today and every
// extract, all five questions. The answer file brings both readers' answers under the run (`again`), reader A's first,
// with the sentence that was read and how many of them the row needs (`needs`: 1, reader A's yes to everything; 2, both
// readers' yes to everything). EVERYTHING means every question and every map line the run put the row on: one "no", to
// one map line too, and the row stays out as its run's readers left it. A row that lives so is that run's row: with its
// fact, its quote and its source as the run found them, and the list's sentence. Its source is not held out by the
// "no" its run's readers said, since the second reading is the reading that counts for it; a "no" to the same source in
// ANOTHER run holds it out all the same, and so does the design thread's. What a run's own readers passed is not read
// again: an answer that brings a second reading for such a row is refused.
//
// THE ANSWER'S FILE:
//   { "rows": { "<run's name>": { "dropPairs": [...], "dropMaps": {...}, "say": {...}, "maps": {...}, "link": {...}, "source": {...}, "again": {...} } },
//     "dropCompanies": {...}, "dropPlaces": [...], "companiesAgain": { "<run's name>": { "<place>": { "<ticker>": {...} } } },
//     "companyLines": { "<run's name>": { "<place>": { "<ticker>": {...} } } },
//     "againChecks": { "<run's name>": { "rows": {...}, "companies": {...}, "lines": {...} } } }
//
// THE COMPANIES. A place's companies are the list's, each on the side the list has it on and with the list's own line.
// The ones that are left (code's checks, the readers, the design thread) are put in order by market value here, from
// the runs' folders. THE MARKET VALUES AND THE VENDOR'S TEXT STAY THERE: the record keeps the order, each company's
// short name and, for the smaller ones, the line. A READER'S "NO" TO A COMPANY COUNTS FOR THE RUN IT WAS SAID IN: the
// last run that read the company for that place decides, with that run's readers. A company a run read with another
// line than the list's of today is not taken from that run. A company the design thread took out of a place stays out
// of it, whichever run reads it again.
//
// A YES FROM BOTH READERS IN ANY RUN KEEPS A COMPANY (the page of 31 Dec 2026, 4:41 PM). A company that both readers of
// an earlier run passed for a place stays in it when the readers of a later run say "no": this stands in place of "the
// last run decides" for such a company. It is on the list's side, in the later run's order. Its line is the list's
// where one fresh reader says the list's line is true to the description, and the earlier run's own line where not
// (the record names that run beside the line: `lineFrom`). IT REACHES A COMPANY A LATER RUN'S CODE LEFT OUT TOO (the
// plan thread's ruling of 1 Jan 2027): one the later run's model said does not belong, or whose words a check of that
// run refused, stays on both readers' yes of the earlier run, with the earlier run's line unless a fresh reader passed
// the list's. It stands in the later run's order where that run read a market value for it.
//
// A LINE THE LIST GOT AFTER THE RUN (the page of 1 Jan 2027). A company a run read with another line than the list's
// of today is taken from that run on ONE FRESH READER'S YES to the list's line of today, read against the whole
// description as that run read it. The answer file brings it with the line that was read (`companyLines`), and a yes
// counts only for the list's line of today. A line the reader REFUSED is brought too, so that the answer tells every
// line that was read: it changes nothing, and the list does not get it. CODE'S OWN CHECKS OF A LINE ARE NOT LOOSENED
// for such a line: its length, its words, and that it is not the vendor's own text, against the description that run
// read (lineFailsOf). A line code refuses counts as a "no", whatever its reader said, and is told. With a yes the
// company is read as the run and its readers left it, but for
// the line: one that the run's readers passed stays with the new line; one that they took out and no earlier run's
// readers both passed comes back on the yes of the second reading's reader to the place's question and this yes to the
// line; one that an earlier run's two readers passed shows the list's line in place of the earlier run's.
//
// A BIG COMPANY SHOWS NO LINE (the plan thread's ruling of 1 Jan 2027). A company on the big side that a run's readers
// took out comes back on the fresh reader's yes to the place's question alone: its answer about the line keeps no big
// company out.
//
// A COMPANY READ A SECOND TIME. A company a run's readers took out may be read once more by one fresh reader who is
// shown the whole description as that run read it, with the list's own question for the place and the list's line.
// For a company no earlier run's readers both passed, a yes to both puts it back, as that run read it. For one they
// did pass, which stays whatever the fresh reader says, its answer about the line alone counts: it decides whose line
// the company keeps. The answer file brings the reader's two answers with the line that was read (`companiesAgain`),
// and a yes counts only for the list's line of today.
//
// THE READERS' OWN CHECK. A run's rows are taken only when its readers passed the planted rows: all twelve stood in
// both packs, each reader refused ten or more, none passed both. A SECOND READING HAS A CHECK OF ITS OWN, and the answer
// file brings its counts (`againChecks`): the two fresh readers of the rows are held to the same twelve planted rows
// and the same numbers, and the one fresh reader of the companies to four planted companies that do not belong, of
// which it may pass one at most. A SECOND READING WHOSE CHECK IS MISSING OR NOT PASSED IS REFUSED WHOLE (livingOver): a
// reader that does not pass does not count, so neither the record nor a sheet is made from it. THE BUILDER'S READING:
// the page names one number for the rows' readers (ten of the twelve) and one for the companies' (one passed at most);
// the rest is the readers' tool's standing check (none of the planted rows passed both) and, for the companies, that a
// planted company the reader did not answer is no refusal. (The plan thread let this stricter check stand on 1 Jan
// 2027.) THE ONE FRESH READER OF LINES the list got after a run has a check of its own too (`againChecks`, `lines`):
// four planted lines that are not true to their description, of which it must refuse three or more with a "no" of its
// own. Lines whose reader's check is missing or not passed are refused whole, like any second reading.

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DOES_MAX, DOES_SHARED_MAX, MONTHS_BACK, QUOTE_WORDS, evenShown, factFailsAgainstSource, factFailsOf, hostOf, isDay, longestSharedRun, monthsBefore, noWordsIn, piecesOf,
  realWordsOf, sayFailsOf, siteKindOfLink, sourceFailsOf,
} from './checks.mjs';
import { BIG_MAX, GROUPS, GROUP_MAX, SMALLER_MAX, fitsGroup, orderBySide, pairIdOf, pairsOf, readList, runOrderOf, sideOf } from './list.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const RECORD_FILE = path.join(HERE, 'record.json');
export const PLACES_MAX = 28;

const isHttps = (url) => { try { return new URL(String(url)).protocol === 'https:'; } catch { return false; } };
// a link as the file writes it: the text itself is an https address, with no blank and no control character in it, so
// that the link that is checked is the very link that is written
const isPlainHttps = (url) => typeof url === 'string' && /^https:\/\/[^\s\p{Cc}]+$/u.test(url) && isHttps(url);
const dayAfter = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10); };
const same = (a, b) => a.place === b.place && a.group === b.group;
/**
 * Code's own checks of a company's line, as a run makes them of the model's line (checks.mjs checkCompany): its
 * length, its words, and that it is not the vendor's own text (it shares at most DOES_SHARED_MAX words in a row with
 * the description). The checks of the words the model quotes are the run's, and are not a line's.
 * @param {string} does          the line, evened out as it is shown
 * @param {string} description   the vendor's description as the run read it
 * @returns {string[]} the checks that refuse the line, or none
 */
export const lineFailsOf = (does, description) => [
  ...([...does].length > DOES_MAX ? ['does_too_long'] : []),
  ...noWordsIn(does).map((w) => `does_word:${w}`),
  ...(longestSharedRun(does, description) > DOES_SHARED_MAX ? ['does_is_the_vendors_text'] : []),
];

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

/**
 * The parts of the design thread's answer. `companiesAgain`: by the run's name, the companies of that run read a
 * second time. `companyLines`: by the run's name, the lines the list got after that run, each read by one fresh reader.
 * `againChecks`: by the run's name, how the fresh readers of a second reading did on what was planted.
 */
export const DECISION_KEYS = Object.freeze(['rows', 'dropCompanies', 'dropPlaces', 'companiesAgain', 'companyLines', 'againChecks']);
/**
 * The parts of its answer to ONE run's sheet: the rows of that run it takes out or takes off one map; for a row the
 * list of today changed, one fresh reader's answers (`say`: questions 2 and 4 for the list's sentence; `maps`:
 * question 3 for a map line that is new or whose group changed), a changed link (`link`) and a changed short name of
 * the source (`source`); and, for a row that run's readers took out, the second reading of it by two fresh readers
 * (`again`).
 */
export const ROW_DECISION_KEYS = Object.freeze(['dropPairs', 'dropMaps', 'say', 'maps', 'link', 'source', 'again']);
/** How many fresh readers' yes a row read a second time needs: 1, reader A's; 2, both readers'. */
export const AGAIN_NEEDS = Object.freeze([1, 2]);
/** The questions of a second reading that are asked once a row; question 3 is asked once for each map line. */
const AGAIN_QUESTIONS = Object.freeze(['q1', 'q2', 'q4', 'q5']);
const isYesNo = (v) => v === 'yes' || v === 'no';
/** Does an object hold these keys and no other? */
const onlyKeys = (object, keys) => Object.keys(object).every((k) => keys.includes(k));
/**
 * One fresh reader's answers to a row read a second time, as the questions answered "no", named as a reader's pack
 * names them: q1, q2, q4, q5, then q3 for the row's first map line and q3b for its second (`lines`, in the run's order).
 */
const noOf = (reader, lines) => [
  ...AGAIN_QUESTIONS.filter((q) => reader[q] !== 'yes'),
  ...lines.flatMap((line, n) => (reader.maps.find((m) => m.place === line.place && m.group === line.group)?.q3 === 'yes' ? [] : [n === 0 ? 'q3' : 'q3b'])),
];
const isCount = (v) => Number.isInteger(v) && v >= 0;
/**
 * The numbers a second reading's fresh readers are held to. The rows': the readers' tool's own (readers.mjs: twelve
 * planted rows, ten or more refused by each reader); the companies': four planted, one passed at most. They are written
 * here and not taken from that file, so that the run's script loads no more than before; a test holds the two alike.
 */
export const AGAIN_ROWS_PLANTED = 12;
export const AGAIN_ROWS_MIN_REFUSED = 10;
export const AGAIN_COMPANIES_PLANTED = 4;
export const AGAIN_COMPANIES_MAX_PASSED = 1;
/**
 * Did the two fresh readers of the rows pass their own check? `check`: `{ planted, refused: [reader A's, reader B's],
 * passedBoth }`. The same numbers as a run's own readers: all twelve planted rows, each reader refused ten or more
 * with a "no" of its own, none passed both.
 */
export const rowsAgainCheckOk = (check) => check?.planted === AGAIN_ROWS_PLANTED && check.refused.every((n) => n >= AGAIN_ROWS_MIN_REFUSED) && check.passedBoth === 0;
/**
 * Did the one fresh reader of the companies pass its own check? `check`: `{ planted, refused, passed }`. All four
 * planted companies stood in the pack, it passed one at most, and it refused the others with a "no" of its own.
 */
export const companiesAgainCheckOk = (check) => check?.planted === AGAIN_COMPANIES_PLANTED && check.passed <= AGAIN_COMPANIES_MAX_PASSED && check.refused >= AGAIN_COMPANIES_PLANTED - AGAIN_COMPANIES_MAX_PASSED;
/**
 * The numbers the one fresh reader of lines the list got after a run is held to (the page of 1 Jan 2027): four planted
 * lines that are not true to their description, of which it must refuse three or more. Written here and not taken from
 * readers.mjs, like the numbers above; a test holds the two alike.
 */
export const AGAIN_LINES_PLANTED = 4;
export const AGAIN_LINES_MIN_REFUSED = 3;
/**
 * Did the one fresh reader of the lines pass its own check? `check`: `{ planted, refused, passed }`. All four planted
 * lines stood in the pack, and it refused three or more of them with a "no" of its own.
 */
export const linesAgainCheckOk = (check) => check?.planted === AGAIN_LINES_PLANTED && check.refused >= AGAIN_LINES_MIN_REFUSED;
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
/** The extracts of the result a row was made from, as the run's page keeps them. */
const extractsOfRow = (record) => (record.results ?? []).find((r) => r.n === record.row.item)?.extracts ?? [];

/**
 * The names of a row's fact and of its source's short name that stand in an extract of the same result and neither in
 * the quote, the title nor the site's name (checks.mjs: a name may stand in any extract of that result). The record
 * keeps these few words, because it does not keep the extracts: its own check holds the fact and the source's name to
 * the quote, the title, the site's name and these. Read from the run's page, with the very checks the run used.
 * @param {object} record  a pair's page of a run, with its row and the results the model was shown
 * @param {object} [as]    the source's short name and the link AS THE RECORD HOLDS THEM, where the answer changed
 *                         either: the record's own check reads these two, so the names are looked for with them
 */
export function seenOf(record, { source = record.row.source, url = record.row.url } = {}) {
  const { row } = record;
  const extracts = extractsOfRow(record);
  const namesIn = (fails) => fails.filter((f) => f.startsWith('fact_name_not_in_source:') || f.startsWith('source_word_nowhere:')).map((f) => f.slice(f.indexOf(':') + 1));
  const failsWith = (given) => [...factFailsAgainstSource(row.fact, { quote: row.quote, title: row.title, url, extracts: given }), ...sourceFailsOf(source, { title: row.title, url, extracts: given })];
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
 *     source         a changed short name of the source, by pair id: { 'a__b': 'The Name' }, a text as a row keeps it
 *                    (evened out, not empty). It is taken only when the run's own check of a source's name passes it
 *     again          the second reading of a row that run's readers took out, by pair id, WITH THE SENTENCE THAT WAS
 *                    READ, how many fresh readers' yes the row needs, and both readers' answers, reader A's first:
 *                    { 'a__b': { say: '...', needs: 1, readers: [{ q1, q2, q4, q5, maps: [{ place, group, q3 }] }, {...}] } }.
 *                    Every answer is "yes" or "no", written out; question 3 is answered for each map line
 *   dropCompanies  tickers taken out, by place id: { 'place-id': ['SYM'] }
 *   dropPlaces     place ids left out of the file; every row to or from one goes with it
 *   companiesAgain by the run's name and the place's id, the companies that run's readers took out and one fresh
 *                  reader read once more, each WITH THE LINE THAT WAS READ and the reader's two answers:
 *                  { 'run': { 'place-id': { 'SYM': { does: '...', reader: { c1: 'yes', c2: 'no' } } } } }
 *   companyLines   by the run's name and the place's id, a line the list got after that run, read by one fresh reader
 *                  against the whole description as that run read it, WITH THE LINE THAT WAS READ and the reader's one
 *                  answer: { 'run': { 'place-id': { 'SYM': { does: '...', reader: { c2: 'yes' } } } } }. A "no" is
 *                  brought the same way, with the line that was refused, and changes nothing
 *   againChecks    by the run's name, the fresh readers' own check of a second reading, and of the lines:
 *                  { 'run': { rows: { planted: 12, refused: [12, 11], passedBoth: 0 }, companies: { planted: 4, refused: 4, passed: 0 },
 *                             lines: { planted: 4, refused: 4, passed: 0 } } }
 * An answer that names something that is not there (a part that is no part of an answer, a run that is none of the
 * runs, a pair or a place the list does not hold, a map the pair does not stand on) is refused whole: a misspelt name
 * must not leave a row in.
 */
function answerOf(decisions, { runs, places, pairById }) {
  if (!isMap(decisions)) throw new Error('connections record: the answer is no object');
  for (const key of Object.keys(decisions)) if (!DECISION_KEYS.includes(key)) throw new Error(`connections record: the answer holds "${key}", which is no part of an answer (${DECISION_KEYS.join(', ')})`);
  const { rows = {}, dropCompanies = {}, dropPlaces = [], companiesAgain = {}, companyLines = {}, againChecks = {} } = decisions;
  if (!isMap(rows) || !isMap(dropCompanies) || !Array.isArray(dropPlaces) || !isMap(companiesAgain) || !isMap(companyLines) || !isMap(againChecks)) throw new Error('connections record: the answer\'s parts have the wrong form: rows is by the run\'s name, dropCompanies by the place\'s id, dropPlaces is a list, companiesAgain, companyLines and againChecks are by the run\'s name');
  const names = runs.map(nameOfRun);
  if (new Set(names).size !== names.length) throw new Error(`connections record: two of the runs have one name (${names.join(', ')})`);
  for (const [name, answer] of Object.entries(rows)) {
    if (!names.includes(name)) throw new Error(`connections record: the answer names the run "${name}", which is none of the runs given (${names.join(', ') || 'none'})`);
    if (!isMap(answer)) throw new Error(`connections record: the answer for the run "${name}" is no object`);
    for (const key of Object.keys(answer)) if (!ROW_DECISION_KEYS.includes(key)) throw new Error(`connections record: the answer for the run "${name}" holds "${key}", which is no part of it (${ROW_DECISION_KEYS.join(', ')})`);
    const { dropPairs = [], dropMaps = {}, say = {}, maps = {}, link = {}, source = {}, again = {} } = answer;
    if (!Array.isArray(dropPairs) || !isMap(dropMaps) || !isMap(say) || !isMap(maps) || !isMap(link) || !isMap(source) || !isMap(again)) throw new Error(`connections record: the answer for the run "${name}" has parts of the wrong form: dropPairs is a list, dropMaps, say, maps, link, source and again are by the pair's id`);
    for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(say), ...Object.keys(maps), ...Object.keys(link), ...Object.keys(source), ...Object.keys(again)]) if (!pairById.has(id)) throw new Error(`connections record: the answer names ${String(id)}, which is no pair of the list`);
    for (const [id, shortName] of Object.entries(source)) {
      if (typeof shortName !== 'string' || shortName === '' || evenShown(shortName) !== shortName) throw new Error(`connections record: the short name the answer gives the source of ${id} is no text as a row keeps it (evened out, and not empty)`);
    }
    for (const [id, second] of Object.entries(again)) {
      const bad = (what) => new Error(`connections record: the second reading the answer brings for ${id} ${what}`);
      if (!isMap(second) || Object.keys(second).some((k) => !['say', 'needs', 'readers'].includes(k))) throw bad('is no object of say, needs and readers alone');
      if (typeof second.say !== 'string') throw bad('does not carry the sentence that was read (say); a yes counts only for the very sentence it was said to');
      if (!AGAIN_NEEDS.includes(second.needs)) throw bad(`does not say how many fresh readers' yes the row needs (needs: ${AGAIN_NEEDS.join(' or ')})`);
      if (!Array.isArray(second.readers) || second.readers.length !== 2) throw bad('does not bring two readers\' answers, reader A\'s first');
      for (const reader of second.readers) {
        // nothing else may stand in a reader's answers: a "q3" beside `maps` would be an answer that is not counted
        if (!isMap(reader) || !onlyKeys(reader, [...AGAIN_QUESTIONS, 'maps']) || AGAIN_QUESTIONS.some((q) => !isYesNo(reader[q])) || !Array.isArray(reader.maps) || reader.maps.some((m) => !isMap(m) || !onlyKeys(m, ['place', 'group', 'q3']) || !isYesNo(m.q3))) {
          throw bad('has a reader without a written "yes" or "no" to questions 1, 2, 4 and 5, and to question 3 for each map line, or with something else in its answers ({ q1, q2, q4, q5, maps: [{ place, group, q3 }] } and nothing more)');
        }
        for (const [i, m] of reader.maps.entries()) {
          if (!pairById.get(id).rows.some((r) => same(r, m))) throw bad(`names the map ${String(m.place)}.${String(m.group)}, which is no map that pair stands on (the place by its id; the group is needs, boughtBy or goesWith)`);
          if (reader.maps.findIndex((x) => same(x, m)) !== i) throw bad(`names the map ${m.place}.${m.group} twice for one reader`);
        }
      }
    }
    for (const [id, lines] of [...Object.entries(dropMaps), ...Object.entries(maps)]) {
      for (const d of Array.isArray(lines) && lines.length > 0 ? lines : [null]) {
        if (!pairById.get(id).rows.some((r) => isMap(d) && same(r, d))) throw new Error(`connections record: the answer names the map ${String(d?.place)}.${String(d?.group)} for ${id}, which is no map that pair stands on (the place by its id; the group is needs, boughtBy or goesWith)`);
      }
    }
    for (const [id, url] of Object.entries(link)) {
      if (!isPlainHttps(url)) throw new Error(`connections record: the link the answer gives ${id} is no https link`);
      const kind = siteKindOfLink(url);
      if (kind) throw new Error(`connections record: the link the answer gives ${id} is from a site that is never a source (${kind})`);
    }
  }
  for (const id of dropPlaces) if (!places.some((p) => p.id === id)) throw new Error(`connections record: the answer leaves out ${String(id)}, which is no place of the list`);
  for (const [placeId, symbols] of Object.entries(dropCompanies)) {
    if (!places.some((p) => p.id === placeId)) throw new Error(`connections record: the answer takes companies out of ${placeId}, which is no place of the list (a place by its id)`);
    if (!Array.isArray(symbols)) throw new Error(`connections record: the companies the answer takes out of ${placeId} are no list of tickers`);
  }
  for (const [name, byPlace] of Object.entries(companiesAgain)) {
    if (!names.includes(name)) throw new Error(`connections record: the answer names the run "${name}", which is none of the runs given (${names.join(', ') || 'none'})`);
    if (!isMap(byPlace)) throw new Error(`connections record: the companies read a second time under the run "${name}" are not given by the place's id`);
    for (const [placeId, firms] of Object.entries(byPlace)) {
      if (!places.some((p) => p.id === placeId)) throw new Error(`connections record: the answer brings a second reading of companies of ${placeId}, which is no place of the list (a place by its id)`);
      if (!isMap(firms)) throw new Error(`connections record: the companies of ${placeId} read a second time are not given by their tickers`);
      for (const [symbol, second] of Object.entries(firms)) {
        if (!isMap(second) || !onlyKeys(second, ['does', 'reader']) || typeof second.does !== 'string' || !isMap(second.reader) || !onlyKeys(second.reader, ['c1', 'c2']) || !isYesNo(second.reader.c1) || !isYesNo(second.reader.c2)) {
          throw new Error(`connections record: the second reading the answer brings for ${symbol} in ${placeId} does not carry the line that was read (does) and one fresh reader's written "yes" or "no" to both questions (reader: c1, c2), and nothing more`);
        }
      }
    }
  }
  for (const [name, byPlace] of Object.entries(companyLines)) {
    if (!names.includes(name)) throw new Error(`connections record: the answer names the run "${name}", which is none of the runs given (${names.join(', ') || 'none'})`);
    if (!isMap(byPlace)) throw new Error(`connections record: the lines read under the run "${name}" are not given by the place's id`);
    for (const [placeId, firms] of Object.entries(byPlace)) {
      if (!places.some((p) => p.id === placeId)) throw new Error(`connections record: the answer brings lines for companies of ${placeId}, which is no place of the list (a place by its id)`);
      if (!isMap(firms)) throw new Error(`connections record: the lines read for ${placeId} are not given by the companies' tickers`);
      for (const [symbol, fresh] of Object.entries(firms)) {
        if (!isMap(fresh) || !onlyKeys(fresh, ['does', 'reader']) || typeof fresh.does !== 'string' || !isMap(fresh.reader) || !onlyKeys(fresh.reader, ['c2']) || !isYesNo(fresh.reader.c2)) {
          throw new Error(`connections record: the line the answer brings for ${symbol} in ${placeId} does not carry the line that was read (does) and one fresh reader's written "yes" or "no" to the line's question (reader: c2), and nothing more`);
        }
      }
    }
  }
  for (const [name, check] of Object.entries(againChecks)) {
    if (!names.includes(name)) throw new Error(`connections record: the answer names the run "${name}", which is none of the runs given (${names.join(', ') || 'none'})`);
    // counts that can stand together: a planted row or company that passed is one that was not refused, so nobody
    // refuses and passes more than were planted
    const rowsOk = (c) => isMap(c) && onlyKeys(c, ['planted', 'refused', 'passedBoth']) && isCount(c.planted) && Array.isArray(c.refused) && c.refused.length === 2 && c.refused.every(isCount) && isCount(c.passedBoth)
      && c.refused.every((n) => n + c.passedBoth <= c.planted);
    const firmsOk = (c) => isMap(c) && onlyKeys(c, ['planted', 'refused', 'passed']) && isCount(c.planted) && isCount(c.refused) && isCount(c.passed) && c.refused + c.passed <= c.planted;
    if (!isMap(check) || Object.keys(check).some((k) => !['rows', 'companies', 'lines'].includes(k)) || (check.rows !== undefined && !rowsOk(check.rows)) || (check.companies !== undefined && !firmsOk(check.companies)) || (check.lines !== undefined && !firmsOk(check.lines))) {
      throw new Error(`connections record: the fresh readers' own check the answer brings for the run "${name}" has the wrong form: rows is { planted, refused: [reader A's, reader B's], passedBoth }, companies and lines are { planted, refused, passed }, each a count and nothing more, with no more refused and passed than were planted`);
    }
  }
  const rowsOf = (name) => { const { dropPairs = [], dropMaps = {}, say = {}, maps = {}, link = {}, source = {}, again = {} } = rows[name] ?? {}; return { dropPairs, dropMaps, say, maps, link, source, again }; };
  return { names, rowsOf, dropCompanies, dropPlaces, companiesAgainOf: (name) => companiesAgain[name] ?? {}, companyLinesOf: (name) => companyLines[name] ?? {}, checksOf: (name) => againChecks[name] ?? {} };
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
 *   A ROW READ A SECOND TIME (the answer's `again` under its run) lives in that run on the fresh readers' yes to
 *     everything: reader A's, or both readers', as the answer says the row needs. It is then that run's row like any
 *     other: the design thread may take it out or change its link, another run's "no" to its source holds it out, and
 *     an earlier run's row for the pair comes first.
 *   A COMPANY is read as the last run that read it read it, with that run's readers' verdict; a run that could not read
 *     it (NOT_READ) read nothing, so what an earlier run read of it stays. Only a company the list names for the place
 *     counts (or one a run added to it), on the list's side, and only as read with the list's own line. A company both
 *     readers of an earlier run passed for the place stays when a later run's readers say "no" (`keptBy`, and
 *     `lineFrom` where it keeps the earlier run's line); any other that a run's readers took out comes back on one
 *     fresh reader's yes to both questions (`readAgain`).
 * It does not ask whether a run's OWN readers passed their check: the record does (recordOf), a sheet need not. A
 * SECOND reading is another matter: one whose fresh readers' check is missing or not passed is refused here, whole, so
 * that neither the record nor a sheet takes anything from readers that do not count.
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
 *   linesRefusedByCode: Array<{ run: string, place: string, symbol: string, fails: string[], reader: 'yes'|'no' }>,   a
 *                                                   line the list got after `run` that code's own check of a company's
 *                                                   line refuses: it counts as a "no", whatever its reader said
 *   notRead: Array<{ run: string, pair: string, why: string }>,   a row its own run's readers passed that is not read
 *                                                   under the list of today: its sentence, or who uses whom
 *   linesNotRead: Array<{ run: string, pair: string, place: string, group: string }>,   a map line of the list for a
 *                                                   row that lives, which nobody read for that row, or a fresh reader refused
 *   cut: Array<{ pair: string, place: string, group: string }>,   a living row cut from a group that holds GROUP_MAX already
 *   companies: Map<string, Map<string, object>>,   by place id, every company a run read for it, by ticker
 *   kept: string[],                                 the places that are not left out
 *   dropCompanies: object,
 *   again: Array<{ run: string, pair: string, needs: number, no: string[][], lives: boolean }>,   every row read a
 *                                                   second time: each fresh reader's "no" (reader A's first), and
 *                                                   whether the row lives in its run on that reading
 *   secondChecks: Array<{ run: string, rowsRead: number, companiesRead: number, rows: object|null, companies: object|null }>,
 *                                                   by run with a second reading, how many rows and companies were
 *                                                   read a second time, and the fresh readers' own check as the answer
 *                                                   brings it (passed, for whatever was read: see above)
 * }}
 */
export function livingOver({ runs, decisions = {}, list }) {
  const { places } = list;
  const allPairs = pairsOf(places);
  const pairById = new Map(allPairs.map((p) => [p.id, p]));
  const answer = answerOf(decisions, { runs, places, pairById });
  const kept = places.map((p) => p.id).filter((id) => !answer.dropPlaces.includes(id));
  // a second reading counts only with its fresh readers' own check passed: a reader that does not pass does not count,
  // so nothing of that reading is taken, by the record or by a sheet
  for (const name of answer.names) {
    const check = answer.checksOf(name);
    const rowsRead = Object.keys(answer.rowsOf(name).again).length;
    const companiesRead = Object.values(answer.companiesAgainOf(name)).reduce((sum, firms) => sum + Object.keys(firms).length, 0);
    const linesRead = Object.values(answer.companyLinesOf(name)).reduce((sum, firms) => sum + Object.keys(firms).length, 0);
    if ((rowsRead > 0 && !rowsAgainCheckOk(check.rows)) || (companiesRead > 0 && !companiesAgainCheckOk(check.companies)) || (linesRead > 0 && !linesAgainCheckOk(check.lines))) {
      throw new Error(`connections record: the fresh readers of the second reading under the run "${name}" have not passed their own check on what was planted, or the answer does not bring it (againChecks); a reader that does not pass does not count, and nothing of that reading is taken`);
    }
  }
  const readings = []; // each run's rows that live in that run and are read under the list of today, the first run first
  const noTo = new Set(); // the sources that are held out of every run
  const mapsOff = new Map(); // by source, the maps the design thread took off it in any run
  const notRead = [];
  const linesNotRead = [];
  const againRead = [];
  const sourcesNotTaken = [];
  const linesRefusedByCode = [];
  runs.forEach((run, n) => {
    const name = answer.names[n];
    const { dropPairs, dropMaps, say, maps: reread, link, source: renamed, again } = answer.rowsOf(name);
    const scored = new Map((run.score?.rows ?? []).map((r) => [r.pair, r]));
    const here = new Map(livingOf(run).map((item) => [item.pair, item]));
    // the rows read a second time: one that code let through and this run's readers took out, read with the list's
    // sentence of today. It lives on the yes to everything of the fresh readers it needs: every question, every map line
    const back = new Map(); // by pair, the row that lives on its second reading
    const secondNo = new Map(); // by pair, the "no" of the fresh readers whose answer counts, for a row that stays out
    for (const [id, second] of Object.entries(again)) {
      const record = run.pairRecords.find((r) => r.id === id && r.outcome === 'row');
      if (!record) throw new Error(`connections record: the answer for the run "${name}" brings a second reading of ${id}, and code let no row of that pair through in that run`);
      if (here.has(id)) throw new Error(`connections record: the answer for the run "${name}" brings a second reading of ${id}, which that run's own readers passed; what they passed is not read again`);
      if (evenShown(second.say) !== evenShown(pairById.get(id).say)) throw new Error(`connections record: the second reading of ${id} was of a sentence that is not the list's sentence of today; a yes counts only for the very sentence it was said to, and an answer writes none of its own`);
      const lines = record.maps.filter((m) => m.fits).map(({ place, group, to }) => ({ place, group, to }));
      for (const [r, reader] of second.readers.entries()) {
        if (reader.maps.length !== lines.length || !lines.every((line) => reader.maps.some((m) => same(m, line)))) throw new Error(`connections record: reader ${r === 0 ? 'A' : 'B'} of the second reading of ${id} did not answer question 3 for each map line the run put that row on, once`);
      }
      const no = second.readers.map((reader) => noOf(reader, lines));
      const counting = no.slice(0, second.needs);
      const lives = lines.length > 0 && counting.every((x) => x.length === 0);
      if (lives) back.set(id, { pair: id, row: record.row, claims: lines });
      else secondNo.set(id, counting.flat());
      againRead.push({ run: name, pair: id, needs: second.needs, no, lives });
    }
    for (const id of [...dropPairs, ...Object.keys(dropMaps), ...Object.keys(link), ...Object.keys(renamed)]) {
      if (!here.has(id) && !back.has(id)) throw new Error(`connections record: the answer for the run "${name}" names ${id}, which has no living row in that run`);
    }
    for (const id of [...Object.keys(say), ...Object.keys(reread)]) {
      // a row read a second time was read whole, sentence and map lines, by the fresh readers of that reading
      if (back.has(id) || secondNo.has(id)) throw new Error(`connections record: the answer for the run "${name}" brings one fresh reader's answers for ${id} beside a second reading of the whole row; the second reading is the one that counts`);
      if (!here.has(id)) throw new Error(`connections record: the answer for the run "${name}" names ${id}, which has no living row in that run`);
    }
    for (const record of run.pairRecords) {
      if (record.outcome !== 'row') continue;
      const pair = pairById.get(record.id);
      if (!pair) continue; // a pair the list no longer holds: its row is in no file
      const key = sourceKeyOf(record.id, record.row);
      const second = back.has(record.id);
      const item = here.get(record.id) ?? back.get(record.id);
      if (!item) {
        // taken out by a reader of this run: the source is held out only where the "no" was to the source itself. A
        // second reading that leaves the row out counts like the run's own: a "no" to the source holds it out
        if (sourceRefusedBy(scored.get(record.id)) || HOLD_OUT_QUESTIONS.some((q) => (secondNo.get(record.id) ?? []).includes(q))) noTo.add(key);
        continue;
      }
      // the sentence: the list's. Read by the run's own readers, by one fresh reader (questions 2 and 4), or, for a row
      // read a second time, by the fresh readers of that reading (checked above: it was the list's sentence of today)
      const listSay = evenShown(pair.say);
      const fresh = say[pair.id];
      const readHere = second || record.row.say === listSay;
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
      const url = link[pair.id] ?? record.row.url;
      // a changed short name of the source: taken only when the run's own check of a source's name passes it, with the
      // row's title, the link the row has in the record and the extracts of the same result. Refused, the old name stays
      let source = record.row.source;
      const shortName = renamed[pair.id];
      if (shortName !== undefined && shortName !== record.row.source) {
        const fails = sourceFailsOf(shortName, { title: record.row.title, url, extracts: extractsOfRow(record) });
        if (fails.length === 0) source = shortName;
        else sourcesNotTaken.push({ run: name, pair: pair.id, fails });
      }
      readings.push({ run: name, key, item, record, pair, on, fresh: fresh !== undefined, again: second, url, source });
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
    pairs.set(item.pair, { item, record: reading.record, on: on.map(({ place, group }) => ({ place, group })), say: evenShown(reading.pair.say), url: reading.url, source: reading.source, run: reading.run, ...(reading.again ? { again: true } : {}) });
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
  // a changed short name counts for the row it was written to: where the file takes the pair from another run, or from
  // none, the name is not used, and that is told. One the run's own check refused is told only for a row the file takes
  const unusedSource = answer.names.flatMap((name) => Object.keys(answer.rowsOf(name).source).filter((id) => pairs.get(id)?.run !== name).map((id) => ({ run: name, pair: id, held: pairs.get(id)?.run ?? null })));
  const namesRefused = sourcesNotTaken.filter((s) => pairs.get(s.pair)?.run === s.run);
  const companies = new Map(places.map((place) => {
    const read = new Map();
    const passedBefore = new Map(); // by ticker, the last run so far whose two readers both passed it for this place, with the line they read and its market value there
    runs.forEach((run, n) => {
      const name = answer.names[n];
      const secondHere = answer.companiesAgainOf(name)[place.id] ?? {};
      const linesHere = answer.companyLinesOf(name)[place.id] ?? {};
      const used = new Set();
      const usedLines = new Set();
      const record = run.placeRecords.find((r) => r.id === place.id);
      const refused = readersOutOf(run.score, place.id); // a reader's "no" counts for the run it was said in
      const verdicts = new Map((run.score?.companies ?? []).filter((c) => c.place === place.id).map((c) => [c.symbol, c]));
      for (const c of record?.companies ?? []) {
        const listed = sideOf(place, c.symbol);
        if (listed === null && c.extra !== true) continue; // the list no longer names it in this place
        // a run that could not read a company read nothing: what an earlier run read of it stays
        if (c.outcome !== 'belongs' && NOT_READ.includes(c.why) && read.has(c.symbol)) continue;
        const line = listed === null ? c.does : evenShown(place.does[c.symbol]);
        const entry = { ...c, side: listed ?? 'smaller' };
        const before = passedBefore.get(c.symbol);
        // a line the list got after this run: one fresh reader's answer for it, read against the whole description as
        // this run read it. A yes counts only for the list's line of today; a "no" is to whatever line was read, and
        // changes nothing
        const fresh = linesHere[c.symbol];
        let lineYes = false;
        if (fresh !== undefined) {
          const bad = (what) => new Error(`connections record: the line the answer brings for ${c.symbol} in ${place.id} under the run "${name}" ${what}`);
          if (listed === null) throw bad('is for a company the list does not name in that place');
          if (typeof c.shown !== 'string' || c.shown.trim() === '') throw bad('was read against no description: that run keeps none of that company');
          // code's own checks of a line are not loosened for a line the list got later (the page of 1 Jan 2027): a line
          // a run's code would refuse of the model counts as a "no", whatever its reader said, and is told
          const fails = lineFailsOf(evenShown(fresh.does), c.shown);
          const readerYes = fresh.reader.c2 === 'yes';
          lineYes = readerYes && fails.length === 0;
          if (lineYes && evenShown(fresh.does) !== line) throw bad('is not the list\'s line of today; a yes counts only for the very line it was said to');
          if (evenShown(fresh.does) === c.does) throw bad('is the line that run read the company with; what a run read is read again as a second reading (companiesAgain)');
          usedLines.add(c.symbol);
          if (fails.length > 0) linesRefusedByCode.push({ run: name, place: place.id, symbol: c.symbol, fails, reader: readerYes ? 'yes' : 'no' });
        }
        const lineRead = lineYes ? { lineRead: true } : {};
        // the line a company kept on an earlier run's two readers' yes stands with: the list's, where those readers read
        // that very line or a fresh reader passed it; the earlier run's own where not, with that run named beside it
        const keptLine = (withList) => ({ keptBy: before.run, does: withList ? line : before.does, ...(withList ? {} : { lineFrom: before.run }) });
        if (c.outcome !== 'belongs') {
          // this run's code left it out. A yes from both readers of an earlier run keeps it all the same, in this run's
          // order where this run read a market value for it
          const value = Number.isFinite(c.value) ? c.value : before?.value;
          if (before && Number.isFinite(value)) read.set(c.symbol, { ...entry, value, outcome: 'belongs', codeLeftOut: true, ...keptLine(before.does === line || lineYes), ...lineRead });
          else read.set(c.symbol, entry);
        } else if (c.does !== line && !lineYes) read.set(c.symbol, { ...entry, outcome: 'left_out', why: 'read_with_another_line' });
        else if (refused.includes(c.symbol)) {
          // this run's readers took it out. One fresh reader may have read it once more, with the line this run read
          const second = secondHere[c.symbol];
          if (second !== undefined) {
            if (evenShown(second.does) !== c.does) throw new Error(`connections record: the second reading of ${c.symbol} in ${place.id} was of a line that is not ${c.does === line ? 'the list\'s line of today' : 'the line that run read the company with'}; a yes counts only for the very line it was said to`);
            used.add(c.symbol);
          }
          const saidNo = second === undefined ? null : ['c1', 'c2'].filter((q) => second.reader[q] !== 'yes');
          const told = saidNo === null ? {} : { secondNo: saidNo };
          // has a fresh reader said yes to the list's line of today: the second reading's, where it read that very
          // line, or the one reader's of a line the list got later
          const lineOk = lineYes || (c.does === line && second?.reader?.c2 === 'yes');
          if (before) {
            // a yes from both readers of an earlier run keeps it. Its line is the list's on one fresh reader's yes to
            // the line, and the earlier run's own where not
            read.set(c.symbol, { ...entry, ...told, ...keptLine(before.does === line || lineOk), ...lineRead });
          } else if (second?.reader?.c1 === 'yes' && (lineOk || entry.side === 'big')) {
            // back on one fresh reader's yes: to the place's question and to the line; a big company shows no line,
            // so its yes to the place's question alone puts it back
            read.set(c.symbol, { ...entry, ...told, does: line, readAgain: true, ...lineRead });
          } else read.set(c.symbol, { ...entry, ...told, outcome: 'left_out', why: 'a_reader_said_no' });
        } else read.set(c.symbol, { ...entry, does: line, ...lineRead });
        // both readers of this run passed it for this place: a later run's readers, and a later run's code, do not take it out again
        if (c.outcome === 'belongs' && verdicts.get(c.symbol)?.out === false) passedBefore.set(c.symbol, { run: name, does: c.does, value: c.value });
      }
      for (const symbol of Object.keys(secondHere)) {
        if (!used.has(symbol)) throw new Error(`connections record: the answer brings a second reading of ${symbol} in ${place.id} under the run "${name}", and that run's readers did not take that company out of that place as read with the list's line`);
      }
      for (const symbol of Object.keys(linesHere)) {
        if (!usedLines.has(symbol)) throw new Error(`connections record: the answer brings a line for ${symbol} in ${place.id} under the run "${name}", and that run did not read that company for that place`);
      }
    });
    for (const symbol of answer.dropCompanies[place.id] ?? []) if (!read.has(symbol)) throw new Error(`connections record: the answer takes ${String(symbol)} out of ${place.id}, and no run read that company for that place (a company by its ticker)`);
    return [place.id, read];
  }));
  // the fresh readers' own check, by run with a second reading, as the answer brings it (passed: see the top)
  const secondChecks = answer.names.map((name) => {
    const rowsRead = againRead.filter((a) => a.run === name).length;
    const companiesRead = Object.values(answer.companiesAgainOf(name)).reduce((sum, firms) => sum + Object.keys(firms).length, 0);
    const linesOf = Object.values(answer.companyLinesOf(name)).flatMap((firms) => Object.values(firms));
    const linesRead = linesOf.length;
    // passed: the reader's yes, and no check of code's against it
    const linesPassed = linesOf.filter((l) => l.reader.c2 === 'yes').length - linesRefusedByCode.filter((l) => l.run === name && l.reader === 'yes').length;
    const check = answer.checksOf(name);
    return { run: name, rowsRead, companiesRead, linesRead, linesPassed, rows: check.rows ?? null, companies: check.companies ?? null, lines: check.lines ?? null };
  }).filter((c) => c.rowsRead > 0 || c.companiesRead > 0 || c.linesRead > 0);
  return { pairs, outElsewhere, spares, unusedSay, unusedSource, sourcesNotTaken: namesRefused, linesRefusedByCode, notRead, linesNotRead, cut, companies, kept, dropCompanies: answer.dropCompanies, again: againRead, secondChecks };
}

// ── the record made ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** A fresh reader's answers that are not used, in words: the row is out, or another run's row comes first for the pair. */
export const unusedSayLineOf = ({ run, pair, held }) => `the fresh reader's answers the answer brings under the run "${run}" for the sentence of ${pair} are not used: ${held === null ? 'that row is out' : `the row of the run "${held}" comes first for that pair`}`;
/** A changed short name of a source that is not used, in words: the file takes that pair from another run, or from none. */
export const unusedSourceLineOf = ({ run, pair, held }) => `the short name the answer brings under the run "${run}" for the source of ${pair} is not used: ${held === null ? 'the file takes no row of that pair' : `the file takes that pair from the run "${held}"`}`;
/** A changed short name the run's own check of a source's name refused, in words: the old name stays. */
export const sourceNotTakenLineOf = ({ run, pair, fails }) => `the short name the answer brings under the run "${run}" for the source of ${pair} is not taken, and the old name stays: the check of a source's name refuses it (${fails.join(', ')})`;
/** A line the list got after a run that code's own check of a company's line refuses, in words: it counts as a "no". */
export const lineRefusedByCodeLineOf = ({ run, place, symbol, fails, reader }) => `the line the answer brings under the run "${run}" for ${symbol} in ${place} counts as a "no"${reader === 'yes' ? ', though its reader said yes' : ''}: code's own check of a company's line refuses it (${fails.join(', ')})`;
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
  for (const unused of over.unusedSource) onNote(unusedSourceLineOf(unused));
  for (const refused of over.sourcesNotTaken) onNote(sourceNotTakenLineOf(refused));
  for (const refused of over.linesRefusedByCode) onNote(lineRefusedByCodeLineOf(refused));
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
    // the source's short name and the link as the record holds them: the names the run saw in an extract are looked for with these
    const seen = seenOf(living.record, { source: living.source, url: living.url });
    connections.push({ first: pair.first, second: pair.second, buys: pair.uses, say: living.say, fact: row.fact, quote: row.quote, source: living.source, title: row.title, day: row.day, url: living.url, on: living.on, ...(seen.length > 0 ? { seen } : {}) });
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
      // a company kept on an earlier run's two readers' yes stands with that run's line where no fresh reader passed the list's: the run is named beside it
      smaller: order.smaller.map((symbol) => ({ symbol, name: bySymbol.get(symbol).name, does: bySymbol.get(symbol).does, ...(bySymbol.get(symbol).lineFrom ? { lineFrom: bySymbol.get(symbol).lineFrom } : {}) })),
      big: order.big.map((symbol) => ({ symbol, name: bySymbol.get(symbol).name })),
    });
  }
  return { readOn: connections.length + companies.length === 0 ? null : readOn, places: kept, connections, companies };
}

// ── the record's rules ──────────────────────────────────────────────────────────────────────────────────────────────────

/** The keys the record holds (recordOf writes them), and no other: the record itself, a row, a row's map line, a place's companies, a company. */
export const RECORD_KEYS = Object.freeze({
  top: Object.freeze(['readOn', 'places', 'connections', 'companies']),
  row: Object.freeze(['first', 'second', 'buys', 'say', 'fact', 'quote', 'source', 'title', 'day', 'url', 'on', 'seen']),
  on: Object.freeze(['place', 'group']),
  entry: Object.freeze(['place', 'smaller', 'big']),
  company: Object.freeze(['symbol', 'name', 'does', 'lineFrom']),
});

/**
 * What is wrong with a record, or nothing. Every check of the page's section 5 that the record's own texts allow (the
 * sentence, the fact against its quote, its title, its site and the names the run saw in the result's extracts, the
 * source's name, the quote's length, the link's site and the day's months), each row against the list (its sentence,
 * who uses whom, its maps), the companies against the list (the side, the line, the name), the limits of section 7,
 * and that it holds no key the record does not write.
 * @param {object} record
 * @param {object} p
 * @param {object} p.list                          the list
 * @param {(symbol: string) => boolean} p.onLists  is this ticker on our lists?
 */
export function recordFailsOf(record, { list, onLists }) {
  const fails = [];
  const { places, names } = list;
  // the record holds what recordOf writes and nothing beside it: a key no rule reads (a market value, a description)
  // would stand in a committed file unseen
  const otherKeys = (thing, keys) => (thing !== null && typeof thing === 'object' && !Array.isArray(thing) ? Object.keys(thing).filter((k) => !keys.includes(k)) : []);
  if (record === null || typeof record !== 'object' || !Array.isArray(record.places) || !Array.isArray(record.connections) || !Array.isArray(record.companies)) return ['record_shape'];
  const ids = places.map((p) => p.id);
  for (const k of otherKeys(record, RECORD_KEYS.top)) fails.push(`unknown_key:${k}`);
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
    for (const k of otherKeys(c, RECORD_KEYS.row)) fails.push(at(`unknown_key:${k}`));
    for (const o of Array.isArray(c.on) ? c.on : []) for (const k of otherKeys(o, RECORD_KEYS.on)) fails.push(at(`unknown_key:on.${k}`));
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
    // the day, as a run holds a result's: not older than MONTHS_BACK months, and not from the days to come. The record
    // holds the day of its last run alone, and a row of an earlier run was measured from that run's day: one month
    // more is allowed at the old end
    if (!isDay(c.day)) fails.push(at('day'));
    else if (isDay(record.readOn) && c.day < monthsBefore(record.readOn, MONTHS_BACK + 1)) fails.push(at('day_too_old'));
    else if (isDay(record.readOn) && c.day > dayAfter(record.readOn)) fails.push(at('day_ahead'));
    // the link, as a run holds a result's and the answer's door holds a changed one: https, and no site that is never a source
    if (!isPlainHttps(c.url)) fails.push(at('no_https_link'));
    else if (siteKindOfLink(c.url)) fails.push(at(`link_site_${siteKindOfLink(c.url)}`));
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
    for (const k of otherKeys(entry, RECORD_KEYS.entry)) fails.push(at(`unknown_key:${k}`));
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
      // a company the list names stands with the list's name
      else if (Object.hasOwn(names, c.symbol) && c.name !== names[c.symbol]) fails.push(at(`name_is_not_the_list_s:${c.symbol}`));
      // a big company with a line has its own words below
      for (const k of otherKeys(c, RECORD_KEYS.company)) fails.push(at(`unknown_key:${k}:${String(c?.symbol)}`));
    }
    const place = places.find((p) => p.id === entry.place);
    for (const c of entry.smaller) {
      if (typeof c?.does !== 'string' || !c.does || evenShown(c.does) !== c.does) { fails.push(at(`does_missing:${String(c?.symbol)}`)); continue; }
      if ([...c.does].length > DOES_MAX) fails.push(at(`does_too_long:${c.symbol}`));
      for (const w of noWordsIn(c.does)) fails.push(at(`does_word:${w}:${c.symbol}`));
      // a company the list names stands on the list's side, with the list's line; one a run added stands on the smaller
      // side. The one line that is not the list's: the line of an earlier run whose two readers both passed the company,
      // kept where no fresh reader passed the list's line. The record names that run beside it (lineFrom), and never
      // beside the list's own line
      const hasFrom = Object.hasOwn(c, 'lineFrom');
      const named = hasFrom && typeof c.lineFrom === 'string' && c.lineFrom !== '' && evenShown(c.lineFrom) === c.lineFrom;
      if (hasFrom && !named) fails.push(at(`line_from_names_no_run:${c.symbol}`));
      if (sideOf(place, c.symbol) === 'big') fails.push(at(`company_on_the_other_side:${c.symbol}`));
      else if (sideOf(place, c.symbol) === 'smaller' && c.does !== evenShown(place.does[c.symbol]) && !named) fails.push(at(`does_is_not_the_list_s:${c.symbol}`));
      else if (hasFrom && (sideOf(place, c.symbol) !== 'smaller' || c.does === evenShown(place.does[c.symbol]))) fails.push(at(`line_from_beside_the_list_s_line:${c.symbol}`));
    }
    for (const c of entry.big) {
      if (c && (Object.hasOwn(c, 'does') || Object.hasOwn(c, 'lineFrom'))) fails.push(at(`big_company_with_a_line:${String(c.symbol)}`));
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
