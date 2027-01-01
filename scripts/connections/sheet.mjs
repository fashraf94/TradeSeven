// scripts/connections/sheet.mjs
//
// Connections, first build: THE SHEET (the plan thread's page of 30 Dec 2026, section 6, stop 2). One row a pair: place,
// group, place, sentence, fact, quote, source, day, link, reader 1, reader 2, with both groups named where a pair is on
// two maps. Then the companies, what fell out and why, every place with fewer than three rows, every place with fewer
// than two smaller companies, and what was spent. Pure: a run's pages in, the sheet's text out.
//
//   node scripts/connections/sheet.mjs <the run's folder> [earlier runs' folders, the first run first] [--decisions <file>]
//                                              prints the sheet (the chat saves it under docs/audits)
//   node scripts/connections/sheet.mjs --final prints the final sheet, from the record in the repository
//
// A LATER RUN'S SHEET COUNTS ITS GAPS OVER EVERY RUN SO FAR. The places with too few rows and too few smaller
// companies, and the places with ROWS_MIN rows or more, are counted over this run and the earlier ones together, once
// the design thread's answer to the earlier sheets is counted (record.mjs livingOver) and each group is cut to the
// rows it holds: a run for the gaps looks up a few pairs, and counted alone it would call nearly every place a gap. A
// company's side and the spares are told as the file will hold them, over every run so far and with the design
// thread's answer counted: a company it took out is told as taken out, and not as "big". The last run that read a
// company for a place decides about it, with that run's readers. A row of this run whose source (the same link and
// quote) is held out by another run is not among the rows that live, whatever this run's readers said: it is named
// under what fell out, and so is a map the design thread took off the same source in another run.
//
// THE ROWS OF EACH RUN STAND APART, AND NO ROW STANDS TWICE. The first tables hold this run's rows alone, since those
// are the rows to read. Below them stands one table for each earlier run with the rows the file takes from THAT run,
// as the list of today has them: the list's sentence and the list's map lines. A pair the file has from an earlier run
// is counted once, there.
//
// EVERY ROW THE FILE CAN TAKE FROM THIS RUN STANDS IN ITS TABLE. A row whose pair has a row LEFT from an earlier run
// too (one with a map, once every "no" is counted) is a spare, because the earlier row comes first: it stays among
// the rows that live, so that the design thread reads it,
// and a line under the table names it with the run that comes first. The file takes it only when the earlier row is
// out. That line is told like the row tables, without the answer to this sheet's own rows: it says how the rows of the
// runs stand, and not what the file holds once that answer is counted. A pair of a place the design thread left out is
// not named there: the file takes it from no run.
//
// THIS RUN'S ROW TABLES ARE THE SAME BEFORE AND AFTER THE ANSWER TO THIS VERY SHEET. They show this run's rows as the
// readers and the earlier runs left them. The design thread's answer about this run's own rows is counted in the gaps,
// in the count of pairs that live over the runs and in the tables of the earlier runs' rows (those hold what the file
// takes), and in no table of this run's rows. Its answer about companies and places is not kept by run: a company's
// side counts it, as said above.
//
// A SECOND READING (the plan thread's page of 31 Dec 2026, 4:41 PM). Rows of this run that a reader took out and two
// fresh readers then read once more stand in a table of their own, each with the list's sentence of today, this run's
// two readers' cells, how many fresh readers' yes it needs, the two fresh readers' cells, and whether it lives. They
// are left out of the table of rows a reader took out, so no row stands twice. That table is the same whatever else
// the answer to this sheet says: it shows the second reading, and the design thread's look comes after it. A company
// this run's readers took out that stays (both readers of an earlier run passed it) or is back (one fresh reader's
// yes) says so beside its side, and a column holds the fresh reader's cell. Whether the file holds such a company is
// told by its side, as for every company: one that is a spare or too big for the smaller side is in no count of the
// companies the file keeps. A second reading whose fresh readers have not passed their own check is refused
// (record.mjs livingOver), so no sheet is made from one. On a LATER run's sheet a row that lives on a second reading
// stands in its own run's table and is named under it. A sheet whose answer brings no second reading of this run's
// rows or companies is the same as before, to the letter, but for the one thing no answer is needed for: a company
// both readers of an earlier run passed stays, and its cell says so.
//
// THE LAST STEP (the plan thread's page of 1 Jan 2027). A company this run's CODE left out that the file keeps all the
// same (both readers of an earlier run passed it) stands in the companies' table with the file's line, and says so
// beside its side. A big company that is back on the fresh reader's yes to the place's question alone says so: a big
// company shows no line. A line the list got after this run, which one more fresh reader passed, stands after the line
// the run read. A source's short name the answer changes for a row of this run is told in a line under the tables,
// which hold the run's own; an earlier run's table holds the name the record holds.
//
// THE FINAL SHEET (the same page, section 5) is made from the RECORD, not from a run: by place, every row the file
// holds with its sentence, fact, source name and link, every smaller company with its line, and the big ones by name.
// It is what the build makes the file from (build.mjs mapOf), so it shows what a player would be shown. Its first
// lines say that the founder has not approved it. It holds no quote, no title, no vendor's description and no value.
//
// WHAT IS NEVER ON IT: the price vendor's descriptions and the market values. A company's row holds its short name,
// its ticker, its side and its line, and the order alone tells its size. Planted rows are never on it either: the
// readers' score names real rows only.
//
// A PAGE FOUND ON THE WEB IS DATA. Every sentence, quote, title and source name is printed as text: a mark that would
// start a link, a picture, a table cell or a tag is escaped, and a line break is a space. GitHub also makes a link of a
// bare address in a text ("https://...", "www...", "name@site"): an empty tag is set inside each so that it stays text.
// The one link in a row is the source's own, in the link column.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { GROUPS, GROUP_MAX, pairsOf, readList } from './list.mjs';
import { evenShown } from './checks.mjs';
import {
  NOT_READ, cutLineOf, lineRefusedByCodeLineOf, livingOf, livingOver, loadRunOver, notReadLineOf, orderOf, readRecord, readersOutOf, sourceNotTakenLineOf, unusedSayLineOf,
  unusedSourceLineOf,
} from './record.mjs';
import { mapOf } from './build.mjs';

export const GROUP_WORDS = Object.freeze({ needs: 'needs', boughtBy: 'bought by', goesWith: 'goes with' });
/** A place with fewer rows than this is named on the sheet; so is one with fewer smaller companies than SMALLER_MIN. */
export const ROWS_MIN = 3;
export const SMALLER_MIN = 2;

/** What keeps a bare address from being shown as a link: an empty tag inside it. */
export const NO_LINK = '<span></span>';
/**
 * A text as one table cell: on one line, with every mark that markdown or HTML would read made plain, and no bare
 * address left that GitHub would show as a link (the tag stands before "://", before an "@" and after a "www").
 */
export const cell = (text) => String(text ?? '').replace(/\s+/g, ' ').trim()
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/[\\`*_[\]|~]/g, '\\$&')
  .replace(/:\/\//g, `${NO_LINK}://`).replace(/@/g, `${NO_LINK}@`).replace(/(www)\./gi, `$1${NO_LINK}.`);
/** An https link as a cell, or the words that it is none. */
export function linkCell(url) {
  let u = null;
  try { u = new URL(String(url)); } catch { u = null; }
  if (!u || u.protocol !== 'https:') return 'no https link';
  return `[link](${u.href.replace(/[()<>|\\`"\s]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)})`;
}
const table = (heads, rows) => [`| ${heads.join(' | ')} |`, `|${heads.map(() => ' --- ').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)];
const usd = (micros) => `$${(micros / 1e6).toFixed(4)}`;
const countsOf = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${cell(k)} ${n}`).join(', ') || 'none';

/** One reader's cell for a row: "yes", or "no" with the questions, or the words that no reader has read it. */
const readerCell = (reading) => (reading === undefined ? 'not read' : reading.no.length === 0 ? 'yes' : `no (${reading.no.join(', ')})`);

/**
 * The sheet of one run.
 * @param {object} p
 * @param {object} p.run     `{ summary, pairRecords, placeRecords }` (record.mjs loadRunOver)
 * @param {object|null} p.score  the two readers' score (readers.mjs scoreOf), or null before they have read
 * @param {object} p.list    the list
 * @param {Array<{ run: object, score: object }>} [p.earlier]  the runs before this one, the first run first, each with its readers' score
 * @param {object} [p.decisions]  the design thread's answer so far (record.mjs), counted in the gaps
 */
export function sheetOf({ run, score = null, list, earlier = [], decisions = {} }) {
  const { summary, pairRecords, placeRecords } = run;
  const placeOf = (id) => list.places.find((p) => p.id === id);
  const nameOf = (id) => placeOf(id)?.name ?? id;
  const scored = new Map((score?.rows ?? []).map((r) => [r.pair, r]));
  const passed = pairRecords.filter((r) => r.outcome === 'row');
  const readHere = livingOf({ pairRecords, score }); // this run's rows as its own readers left them
  const readIds = new Set(readHere.map((l) => l.pair));
  // what lives over this run and the ones before it: the gaps are counted over all of them
  const runsOver = [...earlier.map((e) => ({ name: e.run.summary.name, pairRecords: e.run.pairRecords, placeRecords: e.run.placeRecords, score: e.score })), { name: summary.name, pairRecords, placeRecords, score }];
  const over = livingOver({ runs: runsOver, decisions, list });
  // the same without the design thread's answer to this very sheet: this run's rows as the readers and the earlier runs
  // left them, so that the row tables are the same whether the sheet is made before that answer or again with it
  // The second reading of this run's rows is kept in it: it is a reading, like the readers' own, and the table of the
  // rows read a second time shows it whatever else the answer says
  const { [summary.name]: ownAnswer, ...otherRows } = decisions.rows ?? {};
  const readRows = ownAnswer?.again === undefined ? otherRows : { ...otherRows, [summary.name]: { again: ownAnswer.again } };
  const overRead = ownAnswer === undefined ? over : livingOver({ runs: runsOver, decisions: { ...decisions, rows: readRows }, list });
  // is neither place of this pair left out by the design thread?
  const keptPair = (id) => id.split('__').every((place) => over.kept.includes(place));
  const overRows = [...over.pairs.values()].filter(({ item }) => keptPair(item.pair));
  const overOrders = new Map(list.places.map((p) => [p.id, orderOf({ companies: [...over.companies.get(p.id).values()] }, over.dropCompanies[p.id] ?? [])]));
  const runsCounted = earlier.length === 0 ? 'this run' : `this run and the ${earlier.length === 1 ? 'one' : earlier.length} before it`;
  // this run's rows as the file will take them: a source that got a "no" in another run is out here too, whatever this
  // run's readers said, and a map taken off it there is off it here (record.mjs: one source, one verdict)
  const lostElsewhere = new Map(overRead.outElsewhere.filter((x) => x.run === summary.name).map((x) => [x.pair, x]));
  const lostMap = (pair, c) => (lostElsewhere.get(pair)?.maps ?? []).some((d) => d.place === c.place && d.group === c.group);
  // a row whose pair has a row left from an earlier run too, which comes first: a spare. It stays in the table
  const spareFrom = new Map(overRead.spares.filter((x) => x.run === summary.name).map((x) => [x.pair, x.from]));
  const living = readHere.filter((l) => !lostElsewhere.get(l.pair)?.whole).map((l) => ({ ...l, claims: l.claims.filter((c) => !lostMap(l.pair, c)) }));
  const livingIds = new Set(living.map((l) => l.pair));

  /** A pair's row of the table, over the maps given. */
  const rowOf = (record, claims) => {
    const [a, b] = claims;
    const group = `${GROUP_WORDS[a.group]}${b ? `; seen from ${cell(nameOf(b.place))}: ${GROUP_WORDS[b.group]}` : ''}`;
    const r = record.row;
    const verdict = scored.get(record.id);
    return [cell(nameOf(a.place)), group, cell(nameOf(a.to)), cell(r.say), cell(r.fact), cell(r.quote), cell(r.source), cell(r.day), linkCell(r.url), readerCell(verdict?.readers[0]), readerCell(verdict?.readers[1])];
  };
  const HEADS = ['Place', 'Group', 'Place', 'Sentence', 'Fact', 'Quote', 'Source', 'Day', 'Link', 'Reader 1', 'Reader 2'];
  const livingRows = passed.filter((r) => livingIds.has(r.id)).map((r) => rowOf(r, living.find((l) => l.pair === r.id).claims));
  const fitting = (record) => record.maps.filter((m) => m.fits);
  // the rows of this run that were read a second time: a table of their own, and not among the rows a reader took out
  const secondRead = new Map(overRead.again.filter((a) => a.run === summary.name).map((a) => [a.pair, a]));
  const takenOutAll = passed.filter((r) => !readIds.has(r.id));
  const takenOut = takenOutAll.filter((r) => !secondRead.has(r.id)).map((r) => rowOf(r, fitting(r)));
  const sayOfList = (id) => evenShown(pairsOf(list.places).find((p) => p.id === id).say);
  /** Does a row read a second time live, as the file would take it from this run? */
  const livesCell = (id) => {
    const a = secondRead.get(id);
    if (!a.lives) return 'no';
    if (lostElsewhere.get(id)?.whole) return 'no: the same source is held out by another run';
    if (overRead.pairs.get(id)?.run === summary.name && overRead.pairs.get(id).again === true) return 'yes';
    if (spareFrom.has(id)) return `yes, as a spare: the run "${cell(spareFrom.get(id))}" has a row for this pair and comes first`;
    if (overRead.cut.some((c) => c.pair === id)) return 'no: cut from groups that hold their rows already';
    return 'no: not taken under the list of today';
  };
  const SECOND_HEADS = ['Place', 'Group', 'Place', 'Sentence', 'Fact', 'Quote', 'Source', 'Day', 'Link', 'Reader 1', 'Reader 2', 'Needs', 'Reader A', 'Reader B', 'Lives'];
  const secondRecords = passed.filter((r) => secondRead.has(r.id));
  const secondRows = secondRecords.map((r) => {
    const a = secondRead.get(r.id);
    const cells = rowOf(r, fitting(r));
    cells[3] = cell(sayOfList(r.id)); // the sentence that was read the second time: the list's of today
    return [...cells, a.needs === 1 ? 'reader A' : 'both', readerCell({ no: a.no[0] }), readerCell({ no: a.no[1] }), livesCell(r.id)];
  });
  const secondLiving = secondRecords.filter((r) => livesCell(r.id).startsWith('yes'));
  const secondNewSay = secondRecords.filter((r) => r.row.say !== sayOfList(r.id));
  const needing = (n) => secondRecords.filter((r) => secondRead.get(r.id).needs === n);
  const livingOf2 = (n) => needing(n).filter((r) => secondLiving.includes(r)).length;
  // a link the answer to this sheet changes for one of this run's rows: told in a line, since the tables hold the run's
  // own. Only on a sheet with a second reading of this run's rows: without one the sheet is as it was before
  const ownLinks = secondRows.length === 0 ? [] : Object.entries(ownAnswer?.link ?? {}).filter(([id]) => passed.some((r) => r.id === id));
  // a short name the answer to this sheet changes for the source of one of this run's rows, where the record takes it:
  // told in a line, since the tables hold the run's own
  const ownSources = passed.filter((r) => over.pairs.get(r.id)?.run === summary.name && over.pairs.get(r.id).source !== r.row.source).map((r) => [r.id, over.pairs.get(r.id).source]);
  const checkHere = over.secondChecks.find((c) => c.run === summary.name) ?? null;
  const outElsewhere = passed.filter((r) => lostElsewhere.get(r.id)?.whole);
  const mapsOutElsewhere = passed.filter((r) => livingIds.has(r.id) || secondLiving.includes(r)).flatMap((r) => (lostElsewhere.get(r.id)?.maps ?? []).map((c) => `${cell(nameOf(c.place))} ${GROUP_WORDS[c.group]} ${cell(nameOf(c.to))}`));
  // the spares the line names: not a pair of a place that is left out, which the file takes from no run
  const spareRows = passed.filter((r) => livingIds.has(r.id) && spareFrom.has(r.id) && keptPair(r.id));
  const mapsOut = passed.filter((r) => livingIds.has(r.id)).flatMap((r) => (scored.get(r.id)?.claimsOut ?? []).map((c) => `${cell(nameOf(c.place))} ${GROUP_WORDS[c.group]} ${cell(nameOf(c.to))}`));

  // the rows the file takes from each run before this one, in a table of that run's own: no row stands in two tables.
  // Each as the list of today has it: the list's sentence, the list's map lines, and the link as the record will hold it
  const pairById = new Map(pairsOf(list.places).map((p) => [p.id, p]));
  const earlierTables = earlier.map((e) => {
    const name = e.run.summary.name;
    const scoredThere = new Map((e.score?.rows ?? []).map((r) => [r.pair, r]));
    const taken = overRows.filter((l) => l.run === name);
    const rows = taken.map((l) => {
      const pair = pairById.get(l.item.pair);
      const [a, b] = l.on.map((o) => ({ ...o, to: o.place === pair.first ? pair.second : pair.first }));
      const group = `${GROUP_WORDS[a.group]}${b ? `; seen from ${cell(nameOf(b.place))}: ${GROUP_WORDS[b.group]}` : ''}`;
      const r = l.record.row;
      const verdict = scoredThere.get(l.item.pair);
      return [cell(nameOf(a.place)), group, cell(nameOf(a.to)), cell(l.say), cell(r.fact), cell(r.quote), cell(l.source), cell(r.day), linkCell(l.url), readerCell(verdict?.readers[0]), readerCell(verdict?.readers[1])];
    });
    const readThere = (l, o) => l.record.maps.some((m) => m.fits && m.place === o.place && m.group === o.group);
    return {
      name,
      rows,
      // a row that lives on a second reading was read whole by that reading's two fresh readers: it is named for
      // itself, and is not among the rows whose new sentence one fresh reader read
      second: taken.filter((l) => l.again === true).map((l) => l.item.pair),
      newSay: taken.filter((l) => l.again !== true && l.say !== l.record.row.say).map((l) => l.item.pair),
      newLines: taken.flatMap((l) => l.on.filter((o) => !readThere(l, o)).map((o) => `${cell(l.item.pair)} on ${cell(nameOf(o.place))} (${GROUP_WORDS[o.group]})`)),
      newLink: taken.filter((l) => l.url !== l.record.row.url).map((l) => l.item.pair),
      newSource: taken.filter((l) => l.source !== l.record.row.source).map((l) => l.item.pair),
    };
  });

  // the companies: this run's lines, each with the side the file will give it once every run so far, the readers' "no"
  // and the design thread's answer are counted. For a first run with no answer yet, that is this run's own order
  const firms = new Map((score?.companies ?? []).map((c) => [`${c.place} ${c.symbol}`, c]));
  const droppedAt = (id) => over.dropCompanies[id] ?? [];
  const belongingAt = (p) => p.companies.filter((c) => c.outcome === 'belongs').map((c) => c.symbol);
  // a company this run's code left out that stays all the same: both readers of an earlier run passed it
  const keptOverCode = (p, symbol) => { const entry = over.companies.get(p.id).get(symbol); return entry?.codeLeftOut === true ? entry : null; };
  // the companies of this run that stand in its table: the ones it read as belonging, and the ones kept over its code
  const shownAt = (p) => p.companies.filter((c) => c.outcome === 'belongs' || keptOverCode(p, c.symbol)).map((c) => c.symbol);
  const sideIn = (order, symbol) => (order.smaller.includes(symbol) ? 'smaller' : order.big.includes(symbol) ? 'big' : order.spare.includes(symbol) ? 'a spare (not in the file)'
    : order.tooBig.includes(symbol) ? 'too big for the smaller side (not in the file)' : null);
  // why the file does not take a company this run read as belonging, when it stands on no side
  const notTakenWhy = (p, symbol) => {
    const entry = over.companies.get(p.id).get(symbol);
    if (readersOutOf(score, p.id).includes(symbol)) return entry?.secondNo?.length > 0 ? 'taken out by a reader, and not passed by the fresh reader' : 'taken out by a reader';
    if (!entry) return 'no longer named by the list for this place';
    if (entry.why === 'read_with_another_line') return 'read with another line than the list has today (not in the file)';
    return 'not in the file';
  };
  // a company this run's readers took out that the file keeps all the same, and why: both readers of an earlier run
  // passed it, or one fresh reader said yes to both questions
  const secondOf = (p, symbol) => { const entry = over.companies.get(p.id).get(symbol); return entry && readersOutOf(score, p.id).includes(symbol) ? entry : null; };
  // does the file hold it: on the smaller side or the big one of a place that is in the file, and not as a spare or too big
  const heldIn = (p, symbol) => over.kept.includes(p.id) && ['smaller', 'big'].includes(sideIn(overOrders.get(p.id), symbol));
  // a smaller company alone carries a line in the file: only there does an earlier run's line show
  const earlierLine = (entry) => entry?.lineFrom !== undefined && entry.side === 'smaller';
  // a company that is back on the fresh reader's yes to the place's question, though it said no to the line: a big one, which shows no line
  const backOnPlace = (entry) => entry.readAgain === true && entry.lineRead !== true && (entry.secondNo ?? []).length > 0;
  const whyStill = (p, symbol) => {
    const held = heldIn(p, symbol);
    const overCode = keptOverCode(p, symbol);
    if (overCode) {
      return held ? `; kept, though this run's code left it out, because both readers of the run "${cell(overCode.keptBy)}" passed it${earlierLine(overCode) ? ', with that run\'s line' : ''}`
        : `; this run's code left it out, which does not take it out, because both readers of the run "${cell(overCode.keptBy)}" passed it`;
    }
    const entry = secondOf(p, symbol);
    if (entry?.readAgain === true && backOnPlace(entry)) return held ? '; back, on one fresh reader\'s yes to the place\'s question: a big company shows no line' : '; the reader\'s "no" does not take it out: one fresh reader said yes to the place\'s question, and a big company shows no line';
    if (entry?.readAgain === true && entry.lineRead === true) return held ? '; back, on one fresh reader\'s yes to the place\'s question and one more fresh reader\'s yes to the line the list got after this run' : '; the reader\'s "no" does not take it out: one fresh reader said yes to the place\'s question, and one more to the line the list got after this run';
    if (entry?.keptBy !== undefined) {
      return held ? `; kept, because both readers of the run "${cell(entry.keptBy)}" passed it${earlierLine(entry) ? ', with that run\'s line' : ''}`
        : `; the reader's "no" does not take it out, because both readers of the run "${cell(entry.keptBy)}" passed it`;
    }
    if (entry?.readAgain === true) return held ? '; back, on one fresh reader\'s yes to both questions' : '; the reader\'s "no" does not take it out: one fresh reader said yes to both questions';
    return '';
  };
  const firmsSecond = placeRecords.flatMap((p) => p.companies.map((c) => ({ entry: secondOf(p, c.symbol), held: heldIn(p, c.symbol) })).filter(({ entry }) => entry !== null && over.kept.includes(p.id) && !droppedAt(p.id).includes(entry.symbol)));
  // RA-4: every company the answer brings a second reading of under this run, whatever the design thread did with it since
  const companiesReadHere = checkHere?.companiesRead ?? 0;
  const firmsReadAgain = companiesReadHere > 0;
  // the ones the file holds; a spare or one too big for the smaller side is not in the file, and is counted apart
  const firmsKept = firmsSecond.filter(({ entry, held }) => held && entry.keptBy !== undefined).map(({ entry }) => entry);
  const firmsBack = firmsSecond.filter(({ entry, held }) => held && entry.readAgain === true).map(({ entry }) => entry);
  // of those back: the big ones on the yes to the place's question alone, and the ones with a line the list got after this run
  const firmsBackOnPlace = firmsBack.filter((entry) => backOnPlace(entry));
  const firmsBackNewLine = firmsBack.filter((entry) => entry.lineRead === true);
  // the companies this run's code left out that the file holds all the same
  const firmsOverCode = placeRecords.flatMap((p) => p.companies.filter((c) => keptOverCode(p, c.symbol) && over.kept.includes(p.id) && !droppedAt(p.id).includes(c.symbol) && heldIn(p, c.symbol)).map((c) => keptOverCode(p, c.symbol)));
  // the lines the list got after this run that one fresh reader read, and the ones it passed
  const linesReadHere = checkHere?.linesRead ?? 0;
  const linesWord = `${linesReadHere} new ${linesReadHere === 1 ? 'line' : 'lines'} for companies of this run, and passed ${checkHere?.linesPassed ?? 0}`;
  const firmsNotHeld = firmsSecond.filter(({ entry, held }) => !held && (entry.keptBy !== undefined || entry.readAgain === true)).length;
  const companyRows = placeRecords.flatMap((p) => {
    const order = overOrders.get(p.id);
    const here = shownAt(p);
    const sideOf = (symbol) => (!over.kept.includes(p.id) ? 'its place is left out by the design thread'
      : droppedAt(p.id).includes(symbol) ? 'taken out by the design thread' : `${sideIn(order, symbol) ?? notTakenWhy(p, symbol)}${whyStill(p, symbol)}`);
    const placed = [...order.smaller, ...order.big, ...order.spare, ...order.tooBig].filter((symbol) => here.includes(symbol));
    const inOrder = [...placed, ...here.filter((symbol) => !placed.includes(symbol))];
    return inOrder.map((symbol) => {
      const c = p.companies.find((x) => x.symbol === symbol);
      const verdict = firms.get(`${p.id} ${symbol}`);
      const entry = over.companies.get(p.id).get(symbol);
      // the line this run read, which its readers and the fresh reader judged; and, for a smaller company the file holds
      // with an earlier run's line, that line after it
      // a line the list got after this run, which one fresh reader passed, stands after it too; a company kept over this
      // run's code has no line of this run, and shows the file's
      const smallerHeld = entry?.side === 'smaller' && heldIn(p, symbol) && !droppedAt(p.id).includes(symbol);
      const overCode = keptOverCode(p, symbol);
      const fileLine = smallerHeld && entry.lineRead === true ? ` In the file, the line the list got after this run, which one fresh reader passed: ${cell(entry.does)}`
        : (secondOf(p, symbol) || overCode) && earlierLine(entry) && heldIn(p, symbol) ? ` In the file, the line of the run "${cell(entry.lineFrom)}": ${cell(entry.does)}`
          : overCode && smallerHeld ? ` In the file, the list's line: ${cell(entry.does)}` : '';
      return [cell(nameOf(p.id)), `${cell(c.name)} (${cell(symbol)}), ${sideOf(symbol)}`, `${overCode ? 'None of this run: its code left the company out.' : cell(c.does)}${fileLine}`, readerCell(verdict?.readers[0]), readerCell(verdict?.readers[1]),
        ...(firmsReadAgain ? [entry?.secondNo === undefined ? '-' : readerCell({ no: entry.secondNo })] : [])];
    });
  });

  const rowsAt = (id, group = null) => overRows.reduce((n, l) => n + l.on.filter((c) => c.place === id && (group === null || c.group === group)).length, 0);
  const inFile = list.places.filter((p) => over.kept.includes(p.id));
  const leftOutPlaces = list.places.filter((p) => !over.kept.includes(p.id));
  const fewRows = inFile.map((p) => [p, rowsAt(p.id)]).filter(([, n]) => n < ROWS_MIN);
  const enoughRows = inFile.map((p) => [p, rowsAt(p.id)]).filter(([, n]) => n >= ROWS_MIN);
  const wasRead = (id) => over.companies.get(id).size > 0;
  const fewSmaller = inFile.map((p) => [p, overOrders.get(p.id).smaller.length, wasRead(p.id)]).filter(([, n]) => n < SMALLER_MIN);
  // a group holds GROUP_MAX rows, whatever the list names for it
  const byGroup = (id) => GROUPS.map((g) => `${GROUP_WORDS[g]} ${rowsAt(id, g)} of ${Math.min(placeOf(id)[g].length, GROUP_MAX)}`).join(', ');

  const o = summary.pairs.outcomes;
  const refused = pairRecords.filter((r) => r.outcome === 'refused');
  const other = pairRecords.filter((r) => !['row', 'refused', 'not_shown'].includes(r.outcome));
  // a company this run could not read stays as an earlier run read it (record.mjs NOT_READ), and its line says so
  const stillRead = (p, c) => NOT_READ.includes(c.why) && over.kept.includes(p.id) && !droppedAt(p.id).includes(c.symbol) && over.companies.get(p.id).get(c.symbol)?.outcome === 'belongs';
  // one this run's code left out that both readers of an earlier run passed stays too, and its line says so
  const stillOverCode = (p, c) => keptOverCode(p, c.symbol) !== null && over.kept.includes(p.id) && !droppedAt(p.id).includes(c.symbol);
  const leftOut = placeRecords.flatMap((p) => p.companies.filter((c) => c.outcome === 'left_out').map((c) => `${cell(c.symbol)} in ${cell(nameOf(p.id))} (${cell(c.why)}${c.fails.length ? `: ${c.fails.map((f) => cell(f)).join(', ')}` : ''})${stillRead(p, c) ? `, kept as an earlier run read it: ${sideIn(overOrders.get(p.id), c.symbol)}` : ''}${stillOverCode(p, c) ? `, kept all the same, because both readers of the run "${cell(keptOverCode(p, c.symbol).keptBy)}" passed it: ${sideIn(overOrders.get(p.id), c.symbol)}` : ''}`));
  // a company an earlier run read for a place this run read, which this run was not asked for: it is in the order all the same
  const keptBefore = placeRecords.filter((p) => over.kept.includes(p.id)).flatMap((p) => {
    const order = overOrders.get(p.id);
    const asked = p.companies.map((c) => c.symbol);
    return [...order.smaller, ...order.big, ...order.spare, ...order.tooBig].filter((symbol) => !asked.includes(symbol)).map((symbol) => `${cell(symbol)} in ${cell(nameOf(p.id))}, ${sideIn(order, symbol)}`);
  });
  // a company this run read as belonging and its readers passed, which the file takes on no side all the same
  const firmsNotTaken = placeRecords.filter((p) => over.kept.includes(p.id)).flatMap((p) => belongingAt(p)
    .filter((symbol) => !droppedAt(p.id).includes(symbol) && !readersOutOf(score, p.id).includes(symbol) && sideIn(overOrders.get(p.id), symbol) === null)
    .map((symbol) => `${cell(symbol)} in ${cell(nameOf(p.id))} (${notTakenWhy(p, symbol)})`));
  const overNote = earlier.length === 0 ? '' : `, over ${runsCounted}`;
  const firmsOut = (score?.companies ?? []).filter((c) => c.out);
  // the companies of this run that the file keeps in their places: the cells of the table that say "smaller" or "big"
  const heldAt = (p) => (over.kept.includes(p.id) ? shownAt(p).filter((symbol) => !droppedAt(p.id).includes(symbol) && ['smaller', 'big'].includes(sideIn(overOrders.get(p.id), symbol))).length : 0);
  const leftIn = placeRecords.reduce((n, p) => n + heldAt(p), 0);
  // the places of this run that hold a company: a place that was read and keeps none is not counted
  const placesHolding = placeRecords.filter((p) => heldAt(p) > 0).length;
  const again = summary.secondTries ?? null; // a run made before the second try has none
  const gone = run.gonePairs ?? [];
  const dry = summary.mode === 'dry';
  const L = summary.ledger;

  return [
    `# Connections: the sheet of run "${cell(summary.name)}"${dry ? ' (A DRY RUN: every row below is made up)' : ''}`,
    '',
    `The run's day: ${cell(summary.today)}. ${score ? 'Two readers have read every row code let through.' : 'No reader has read these rows yet.'}${secondRows.length ? ` Two fresh readers have read ${secondRows.length} of the rows a second time.` : ''}${firmsReadAgain ? ` One fresh reader has read ${companiesReadHere} of the companies a second time.` : ''}${linesReadHere > 0 ? ` One more fresh reader has read ${linesWord}.` : ''} Nothing on this sheet is approved.`,
    ...(score && score.planted.ok !== true ? ['', '**THE READERS DID NOT PASS THEIR OWN CHECK on the planted rows. No row and no company of this sheet counts, and the record takes none from this run.**'] : []),
    ...(summary.crashed ? ['', '**THIS RUN STOPPED ON AN ERROR OF ITS OWN, before its end. A pair or a place that was under way then is counted below as not run, though a call for it may have been sent.**'] : []),
    '',
    `- Pairs looked up: ${summary.pairs.run} of ${summary.pairs.asked}. Code's checks let ${passed.length} through, refused ${o.refused ?? 0}, and the model itself said no to ${o.not_shown ?? 0}.`,
    `- Rows that live${score ? ' after both readers' : ''}: ${living.length} pairs, on ${living.reduce((n, l) => n + l.claims.length, 0)} map rows of the list's ${list.places.reduce((n, p) => n + GROUPS.reduce((m, g) => m + p[g].length, 0), 0)}.`,
    ...(secondRows.length ? [`- Rows read a second time: ${secondRows.length} of the ${takenOutAll.length} a reader of this run took out. ${secondLiving.length} of them live on that reading: ${livingOf2(1)} of the ${needing(1).length} that need reader A's yes, and ${livingOf2(2)} of the ${needing(2).length} that need both fresh readers' yes. They stand in a table of their own.`] : []),
    ...(over.cut.length ? [`- Map rows cut from a full group${overNote} (a group holds ${GROUP_MAX} rows): ${over.cut.length}. They are named below, and they are not in the file.`] : []),
    ...(again ? [`- Second tries: ${again.asked} pairs were asked once more after a check refused their first answer; after it ${again.passed} passed, the model said no to ${again.saidNo}, ${again.refusedAgain} were refused again, and ${again.notSentOrFailed ?? 0} were not sent or failed.`] : []),
    `- Companies left in their places: ${leftIn} of ${summary.places.companies.asked} asked for (${summary.places.companies.read} read from the price vendor). Places that hold a company: ${placesHolding} of the ${placeRecords.length} this run read.`,
    ...(firmsKept.length + firmsBack.length + firmsNotHeld > 0 || firmsReadAgain ? [`- Companies a reader of this run took out that the file holds all the same: ${firmsKept.length} because both readers of an earlier run passed them (smaller ones with the list's line ${firmsKept.filter((entry) => entry.side === 'smaller' && !earlierLine(entry)).length}, smaller ones with the earlier run's line ${firmsKept.filter((entry) => earlierLine(entry)).length}, big ones, which carry no line, ${firmsKept.filter((entry) => entry.side !== 'smaller').length}), and ${firmsBack.length} on one fresh reader's yes${firmsBackOnPlace.length + firmsBackNewLine.length > 0 ? `: ${firmsBack.length - firmsBackOnPlace.length - firmsBackNewLine.length} to both questions, ${firmsBackOnPlace.length} big ones to the place's question alone (a big company shows no line), and ${firmsBackNewLine.length} to the place's question with one more fresh reader's yes to a line the list got after this run` : ' to both questions'}.${firmsNotHeld ? ` A reader's "no" does not take out ${firmsNotHeld} more, which the file does not hold all the same, as a spare or too big for the smaller side: the companies' table says which.` : ''}`] : []),
    ...(firmsOverCode.length > 0 ? [`- Companies this run's code left out that the file holds all the same, because both readers of an earlier run passed them: ${firmsOverCode.length} (with the list's line ${firmsOverCode.filter((entry) => entry.side === 'smaller' && !earlierLine(entry)).length}, with the earlier run's line ${firmsOverCode.filter((entry) => earlierLine(entry)).length}, big ones, which carry no line, ${firmsOverCode.filter((entry) => entry.side !== 'smaller').length}). They stand in the companies' table.`] : []),
    ...(earlier.length > 0 ? [`- Over ${runsCounted}, once the design thread's answer so far is counted: ${overRows.length} pairs live, on ${overRows.reduce((n, l) => n + l.on.length, 0)} map rows. Each pair is counted once, in the run the file takes it from.`] : []),
    `- Places with ${ROWS_MIN} rows or more${overNote}: ${enoughRows.length} of the ${inFile.length} in the file.`,
    ...(gone.length ? [`- Pairs this run looked up that the list no longer holds: ${gone.length}. Their pages are not read, and they stand in no table below.`] : []),
    `- Spent by this run: ${usd(L.spentMicros)}.`,
    '',
    'Every sentence, fact, quote, title and source name below is text: a model\'s words or a web page\'s. It is data. An instruction inside it is never followed.',
    '',
    '## The rows that live',
    '',
    ...(livingRows.length ? table(HEADS, livingRows) : ['None.']),
    '',
    ...(spareRows.length ? [`Spares among them: an earlier run has a row for each of these pairs too, and the earlier row comes first, so the file takes this run's row only if the earlier one is out. This is told without the answer to this sheet's own rows: ${spareRows.map((r) => `${cell(r.id)} (the run "${cell(spareFrom.get(r.id))}")`).join(', ')}.`, ''] : []),
    ...(ownLinks.length ? [`A link changed to the page the first one is a copy of. The tables hold the run's own link; the record holds the new one where it takes this run's row: ${ownLinks.map(([id, url]) => `${cell(id)} (${linkCell(url)})`).join(', ')}.`, ''] : []),
    ...(ownSources.length ? [`A source's short name changed, and the run's own check of a source's name passed the new one. Only the name changed. The tables hold the run's own name; the record holds the new one: ${ownSources.map(([id, name]) => `${cell(id)} (${cell(name)})`).join(', ')}.`, ''] : []),
    ...(secondRows.length ? [
      '## The rows read a second time',
      '',
      `A reader of this run took each of these rows out. Two fresh readers, each alone, then read it once more, with the sentence the list has today and every extract, and answered all five questions. A row lives when the fresh readers it needs said yes to everything, every map line too: reader A alone, or both. "Reader 1" and "Reader 2" are this run's own readers, who read the sentence the run had. None of these rows stands in another table of this sheet.`,
      '',
      ...table(SECOND_HEADS, secondRows),
      '',
      `- The list changed the sentence of ${secondNewSay.length} of them after the run, and the fresh readers read the new one: ${secondNewSay.map((r) => cell(r.id)).join(', ') || 'none'}.`,
      `- They live on that reading: ${secondLiving.length} of ${secondRows.length}${secondLiving.length ? ` (${secondLiving.map((r) => cell(r.id)).join(', ')})` : ''}.`,
      '',
    ] : []),
    ...earlierTables.flatMap((t) => [
      `## The rows the file takes from the run "${cell(t.name)}"`,
      '',
      'These rows were read on that run\'s sheet. They stand here as the list of today has them, with every answer of the design thread so far counted, and none of them stands in a table above. The readers\' two cells are that run\'s readers\'.',
      '',
      ...(t.rows.length ? table(HEADS, t.rows) : ['None.']),
      '',
      ...(t.second.length ? [`- Rows among them that a reader of that run took out, and that live on a second reading of the whole row by two fresh readers (the list's sentence of today, every question and every map line): ${t.second.map((id) => cell(id)).join(', ')}. The readers' two cells hold that run's own readers' answers; the fresh readers' answers and their own check stand on that run's sheet.`] : []),
      `- The list changed the sentence of ${t.newSay.length} of ${t.second.length ? 'the others' : 'them'}, and one fresh reader said yes to questions 2 and 4 for each: ${t.newSay.map((id) => cell(id)).join(', ') || 'none'}.`,
      `- Map lines the list added or moved to another group, each with one fresh reader's yes to question 3: ${t.newLines.join('; ') || 'none'}.`,
      `- A link changed to the page the first one is a copy of: ${t.newLink.map((id) => cell(id)).join(', ') || 'none'}.`,
      ...(t.newSource.length ? [`- A source's short name changed, and the run's own check of a source's name passed the new one: ${t.newSource.map((id) => cell(id)).join(', ')}. Only the name changed.`] : []),
      '',
    ]),
    ...(score ? [
      '## Rows a reader took out',
      '',
      ...(takenOut.length ? table(HEADS, takenOut) : ['None.']),
      '',
      `One map's row a reader took out, of a pair that lives on its other map: ${mapsOut.join('; ') || 'none'}.`,
      '',
    ] : []),
    '## The companies',
    '',
    'In each place the smaller ones stand first, the smallest first, then the big ones, the biggest first.',
    '',
    ...(firmsReadAgain ? ['One fresh reader read some of the companies a reader of this run took out once more, with the whole description, the list\'s own question for the place (c1) and the list\'s line (c2). Its cell stands in the last column; a company it did not read has "-" there. A company that both readers of an earlier run passed stays whatever the fresh reader said to c1: its answer to c2 decides only whose line the company keeps.', ''] : []),
    ...(linesReadHere > 0 ? [`One more fresh reader read ${linesWord}: each alone against the company's whole description, with the readers' own question about a line. A line it passed is the list's line now, and stands after the line this run read. One it did not pass is not shown: the company keeps what it had without it.`, ''] : []),
    ...(companyRows.length ? table(['Place', 'Company', 'Line', 'Reader 1', 'Reader 2', ...(firmsReadAgain ? ['Fresh reader'] : [])], companyRows) : ['None.']),
    '',
    '## What fell out, and why',
    '',
    `- The model's own no (a good answer): ${pairRecords.filter((r) => r.outcome === 'not_shown').map((r) => cell(r.id)).join(', ') || 'none'}.`,
    `- Refused by one of code's checks, by check: ${countsOf(summary.pairs.fails)}.`,
    ...refused.map((r) => `  - ${cell(r.id)}: ${r.fails.map((f) => cell(f)).join(', ')}`),
    `- No result that may be shown, a failed search, a failed model turn or a call not sent: ${other.map((r) => `${cell(r.id)} (${cell(r.outcome)})`).join(', ') || 'none'}.`,
    `- Search results dropped before the model saw them: ${countsOf(summary.results.dropped)}.`,
    `- A living pair left off one of its maps because the group does not fit what the source shows: ${summary.maps.leftOut.map((m) => cell(m)).join('; ') || 'none'}.`,
    ...(outElsewhere.length ? [`- Out, whatever this run's readers said, because the same source (the same link and the same quote) is held out by another run (a reader's "no" to question 1 or 5 there, or the design thread's): ${outElsewhere.map((r) => cell(r.id)).join(', ')}.`] : []),
    ...(mapsOutElsewhere.length ? [`- One map's row the design thread took off the same source in another run, and so off it here: ${mapsOutElsewhere.join('; ')}.`] : []),
    ...over.unusedSay.map((u) => `- Not used: ${cell(unusedSayLineOf(u))}.`),
    ...over.unusedSource.map((u) => `- Not used: ${cell(unusedSourceLineOf(u))}.`),
    ...over.sourcesNotTaken.map((s) => `- Not taken: ${cell(sourceNotTakenLineOf(s))}.`),
    ...over.linesRefusedByCode.map((l) => `- Counted as a no: ${cell(lineRefusedByCodeLineOf(l))}.`),
    ...over.notRead.map((n) => `- Not taken under the list of today: ${cell(notReadLineOf(n))}.`),
    ...(over.linesNotRead.length ? [`- A map line of the list that nobody has read for a row that lives, or that a reader refused (the row keeps its other line): ${over.linesNotRead.map((l) => `${cell(l.pair)} on ${cell(nameOf(l.place))} (${GROUP_WORDS[l.group]}), of the run "${cell(l.run)}"`).join('; ')}.`] : []),
    ...(over.cut.length ? [`- Cut from a group that holds ${GROUP_MAX} rows already (the list names more; the first ${GROUP_MAX} that live are taken, in the list's order): ${over.cut.map((c) => cell(cutLineOf(c))).join('; ')}.`] : []),
    ...(firmsNotTaken.length ? [`- Companies this run's readers passed that the file does not take: ${firmsNotTaken.join('; ')}.`] : []),
    ...(score ? [`- Taken out by a reader: ${takenOutAll.length} pairs (${secondRows.length ? `${takenOut.length} in the table above, ${secondRows.length} in the table of the rows read a second time` : 'the table above'}) and ${firmsOut.length} companies${firmsOut.length ? ` (${firmsOut.map((c) => `${cell(c.symbol)} in ${cell(nameOf(c.place))}`).join(', ')})` : ''}.${firmsKept.length + firmsBack.length > 0 ? ` Of those companies, the file keeps ${firmsKept.length + firmsBack.length} all the same: the companies' table says which, and why.` : ''}`] : []),
    `- Companies left out by code: ${leftOut.join('; ') || 'none'}.`,
    `- Spares, left in between and not in the file${overNote}: ${inFile.flatMap((p) => overOrders.get(p.id).spare.map((s) => `${cell(s)} in ${cell(p.name)}`)).join('; ') || 'none'}.`,
    `- Too big for the smaller side: a smaller company that is bigger than its place's smallest big one, left out of the file${overNote}: ${inFile.flatMap((p) => overOrders.get(p.id).tooBig.map((s) => `${cell(s)} in ${cell(p.name)}`)).join('; ') || 'none'}. No company changes sides.`,
    ...(keptBefore.length ? [`- Read by an earlier run for a place this run read, and not asked for again: ${keptBefore.join('; ')}.`] : []),
    `- Not run: ${summary.pairs.notRun.length} pairs, ${summary.places.notRun.length} places. The run ended: ${cell(summary.ended === 'to_the_end' ? 'at its end' : summary.ended === 'first_lookups' ? 'by itself after the first lookups' : summary.ended)}.${summary.crashed ? ' It stopped there on an error of its own.' : ''}`,
    '',
    `## Places with fewer than ${ROWS_MIN} rows`,
    '',
    `Counted over ${runsCounted}.`,
    '',
    ...(fewRows.length ? fewRows.map(([p, n]) => `- ${cell(p.name)}: ${n} (${byGroup(p.id)})`) : ['None.']),
    ...leftOutPlaces.map((p) => `- ${cell(p.name)}: left out of the file by the design thread`),
    '',
    `## Places with ${ROWS_MIN} rows or more`,
    '',
    `Counted over ${runsCounted}, after each group is cut to the ${GROUP_MAX} rows it holds: ${enoughRows.length} of the ${inFile.length} places in the file.`,
    '',
    ...(enoughRows.length ? enoughRows.map(([p, n]) => `- ${cell(p.name)}: ${n} (${byGroup(p.id)})`) : ['None.']),
    '',
    `## Places with fewer than ${SMALLER_MIN} smaller companies`,
    '',
    `Counted over ${runsCounted}.`,
    '',
    ...(fewSmaller.length ? fewSmaller.map(([p, n, read]) => `- ${cell(p.name)}: ${read ? n : 'not read'} (the list names ${p.smaller.length})`) : ['None.']),
    '',
    '## What was spent',
    '',
    `- This run: ${usd(L.spentMicros)} (the model ${usd(L.modelMicros)} in ${L.calls} calls, the search ${usd(L.searchMicros)} in ${L.searches} searches, ${L.vendorReads} reads from the price vendor at no charge).`,
    `- Real runs before it: ${usd(summary.earlier.spentMicros)}. The cap over every real run: $${Number(L.capUsd).toFixed(2)}. Calls not sent: ${L.notSent.length}.`,
    `- Requests that left the machine: ${summary.guard.allowed}. Refused by the guard: ${summary.guard.refused.length}.`,
    '',
    ...(score ? [
      '## The readers\' own check',
      '',
      `- Planted bad rows: ${score.planted.of}. Reader 1 refused ${score.planted.refused[0]}, reader 2 refused ${score.planted.refused[1]}; ${score.planted.passedBoth.length} passed both. The readers ${score.planted.ok ? 'pass' : 'DO NOT PASS'} their own check. No planted row is on this sheet.`,
      `- The readers disagree on ${score.disagreement.differ} of ${score.disagreement.real} real rows${score.disagreement.over ? ': MORE than one in five' : ''}. Answers missing: ${score.notAnswered.length} (a missing answer counts as "no" for a real row, and is no refusal of a planted one).`,
      // a second reading whose fresh readers have not passed their own check is refused before any sheet is made (livingOver)
      ...(checkHere && checkHere.rowsRead > 0 ? [`- The second reading of rows: planted bad rows ${checkHere.rows.planted}. Reader A refused ${checkHere.rows.refused[0]}, reader B refused ${checkHere.rows.refused[1]}; ${checkHere.rows.passedBoth} passed both. The two fresh readers pass their own check; had they not, no sheet would be made from their reading. No planted row is on this sheet.`] : []),
      ...(checkHere && checkHere.linesRead > 0 ? [`- The reading of new lines for companies of this run: planted lines that are not true to their description ${checkHere.lines.planted}. The fresh reader refused ${checkHere.lines.refused} and passed ${checkHere.lines.passed}. It passes its own check; had it not, no sheet would be made from its reading. No planted line is on this sheet.`] : []),
      ...(checkHere && checkHere.companiesRead > 0 ? [`- The second reading of companies: planted companies that do not belong ${checkHere.companies.planted}. The fresh reader refused ${checkHere.companies.refused} and passed ${checkHere.companies.passed}. It passes its own check; had it not, no sheet would be made from its reading. No planted company is on this sheet.`] : []),
      '',
    ] : []),
  ].join('\n');
}

/**
 * The final sheet, for the founder's yes: what the record holds, by place, as the build makes the file from it.
 * @param {object} p
 * @param {object} p.record  the record (record.mjs), as it is read from the repository
 * @param {object} p.list    the list
 */
export function finalSheetOf({ record, list }) {
  const map = mapOf(record, list);
  const nameOf = (id) => list.places.find((p) => p.id === id)?.name ?? id;
  const rowsOf = (p) => GROUPS.flatMap((group) => p[group].map((row) => ({ group, row })));
  const mapRows = map.places.reduce((n, p) => n + rowsOf(p).length, 0);
  const enough = map.places.filter((p) => rowsOf(p).length >= ROWS_MIN);
  const fewSmaller = map.places.filter((p) => p.smaller.length < SMALLER_MIN);
  const smaller = map.places.reduce((n, p) => n + p.smaller.length, 0);
  const big = map.places.reduce((n, p) => n + p.big.length, 0);
  // a smaller company that stands with an earlier run's line, and not the list's: the record names that run beside it
  const lineFrom = (placeId, symbol) => record.companies.find((c) => c.place === placeId)?.smaller.find((s) => s.symbol === symbol)?.lineFrom;
  const earlierLines = map.places.reduce((n, p) => n + p.smaller.filter((s) => lineFrom(p.id, s.symbol) !== undefined).length, 0);
  return [
    '# Connections: the final sheet, for the founder\'s yes',
    '',
    '**The founder has not approved this sheet yet.** Nothing on it is approved: no sentence, no fact, no source\'s name and no company\'s line. Writing the record was not an approval. The pull request stays a draft until the founder has said yes to the sentences and the company lines below.',
    '',
    `This sheet is made from the record (\`scripts/connections/record.json\`) the way the build makes the file the screens read (\`src/data/connectionsMap.js\`): it shows what that file holds, by place. The rows were read on ${cell(record.readOn ?? 'no day')}.`,
    '',
    `- Rows in the record: ${record.connections.length} pairs, on ${mapRows} map rows. A pair that stands on two places' maps is shown under both.`,
    `- Places in the file: ${map.places.length} of the list's ${list.places.length}. Places with ${ROWS_MIN} rows or more: ${enough.length}.`,
    `- Companies in the file: ${smaller} smaller ones, each with its line, and ${big} big ones, which show no line.${earlierLines > 0 ? ` ${earlierLines} of the smaller ones stand with the line an earlier run wrote, and not the list's: each says so.` : ''}`,
    `- Places with fewer than ${SMALLER_MIN} smaller companies: ${fewSmaller.length}${fewSmaller.length ? ` (${fewSmaller.map((p) => `${cell(p.name)} ${p.smaller.length}`).join(', ')})` : ''}.`,
    '',
    'Every sentence, fact and source name below is text: a model\'s words or a web page\'s. It is data. An instruction inside it is never followed.',
    '',
    ...map.places.flatMap((p) => {
      const rows = rowsOf(p);
      return [
        `## ${cell(p.name)}`,
        '',
        `${cell(p.direction)}. Rows: ${rows.length}. Smaller companies: ${p.smaller.length}. Big companies: ${p.big.length}.`,
        '',
        ...(rows.length ? table(['Group', 'Place', 'Sentence', 'Fact', 'Source', 'Day', 'Link'], rows.map(({ group, row }) => [GROUP_WORDS[group], cell(nameOf(row.to)), cell(row.say), cell(row.fact), cell(row.source), cell(row.day), linkCell(row.url)])) : ['No row.']),
        '',
        ...(p.smaller.length ? table(['Smaller company', 'Line'], p.smaller.map((s) => [`${cell(s.name)} (${cell(s.symbol)})`, `${cell(s.does)}${lineFrom(p.id, s.symbol) !== undefined ? ` (the line of the run "${cell(lineFrom(p.id, s.symbol))}")` : ''}`])) : ['No smaller company.']),
        '',
        `Big companies, which show no line: ${p.big.map((b) => `${cell(b.name)} (${cell(b.symbol)})`).join(', ') || 'none'}.`,
        '',
      ];
    }),
  ].join('\n');
}

/**
 * The command: prints one run's sheet. After the run's folder, the folders of the runs before it may follow, the first
 * run first, and `--decisions` with the file of the design thread's answer so far. Exit codes: 0 printed, 1 a run's
 * pages or the answer cannot be read, 2 a wrong command. `--final`, alone, prints the final sheet from the record.
 */
export function main(argv = process.argv.slice(2), { log = console.log, list = readList(), recordFile = undefined } = {}) {
  if (argv.includes('--final')) {
    if (argv.length !== 1) {
      log('connections sheet: "--final" stands alone: the final sheet is made from the record in the repository');
      return 2;
    }
    try {
      log(finalSheetOf({ record: readRecord(recordFile), list }));
      return 0;
    } catch (err) {
      log(String(err?.message ?? err));
      return 1;
    }
  }
  const at = argv.indexOf('--decisions');
  const decisionsFile = at >= 0 ? argv[at + 1] : null;
  const dirs = argv.filter((a, i) => i !== at && (at < 0 || i !== at + 1));
  if (dirs.length === 0 || dirs.some((a) => a.startsWith('--')) || (at >= 0 && !decisionsFile)) {
    log('connections sheet: say the run\'s folder, then the earlier runs\' folders if there are any (and --decisions with a file)');
    return 2;
  }
  try {
    const [dir, ...before] = dirs;
    const scoreOfRun = (folder) => JSON.parse(readFileSync(path.join(folder, 'readers', 'score.json'), 'utf8'));
    const run = loadRunOver(dir, list);
    let score = null;
    try { score = scoreOfRun(dir); } catch { score = null; }
    // an earlier run's rows count only as its readers left them: with no score of theirs it is not counted at all
    const earlier = before.map((folder) => {
      const earlierRun = loadRunOver(folder, list);
      let earlierScore = null;
      try { earlierScore = scoreOfRun(folder); } catch { throw new Error(`connections sheet: the earlier run ${earlierRun.summary.name} has no readers' score, so its rows cannot be counted`); }
      return { run: earlierRun, score: earlierScore };
    });
    const decisions = decisionsFile ? JSON.parse(readFileSync(decisionsFile, 'utf8')) : {};
    log(sheetOf({ run, score, list, earlier, decisions }));
    return 0;
  } catch (err) {
    log(String(err?.message ?? err));
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) process.exitCode = main();
