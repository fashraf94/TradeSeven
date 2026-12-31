// scripts/connections/sheet.mjs
//
// Connections, first build: THE SHEET (the plan thread's page of 30 Dec 2026, section 6, stop 2). One row a pair: place,
// group, place, sentence, fact, quote, source, day, link, reader 1, reader 2, with both groups named where a pair is on
// two maps. Then the companies, what fell out and why, every place with fewer than three rows, every place with fewer
// than two smaller companies, and what was spent. Pure: a run's pages in, the sheet's text out.
//
//   node scripts/connections/sheet.mjs <the run's folder> [earlier runs' folders, the first run first] [--decisions <file>]
//                                              prints the sheet (the chat saves it under docs/audits)
//
// A LATER RUN'S SHEET COUNTS ITS GAPS OVER EVERY RUN SO FAR. Its tables hold this run's rows alone, since those are the
// rows to read. The places with too few rows and too few smaller companies are counted over this run and the earlier
// ones together, once the design thread's answer to the earlier sheets is counted (record.mjs livingOver): a run for
// the gaps looks up a few pairs, and counted alone it would call nearly every place a gap. A company's side, the spares
// and the companies that changed sides are told as the file will hold them, over every run so far and with the design
// thread's answer counted: a company it took out is told as taken out, and not as "big". A row of this run whose
// source (the same link and quote) got a "no" in another run is not among the rows that live, whatever this run's
// readers said: it is named under what fell out, and so is a map taken off the same source in another run. A company
// a reader of another run said "no" to in a place is told as taken out there, whatever this run's readers said.
//
// EVERY ROW THE FILE CAN TAKE FROM THIS RUN STANDS IN ITS TABLE. A row whose pair has a row LEFT from an earlier run
// too (one with a map, once every "no" is counted) is a spare, because the earlier row comes first: it stays among
// the rows that live, so that the design thread reads it,
// and a line under the table names it with the run that comes first. The file takes it only when the earlier row is
// out. That line is told like the row tables, without the answer to this sheet's own rows: it says how the rows of the
// runs stand, and not what the file holds once that answer is counted. A pair of a place the design thread left out is
// not named there: the file takes it from no run.
//
// THE ROW TABLES ARE THE SAME BEFORE AND AFTER THE ANSWER TO THIS VERY SHEET. They show this run's rows as the readers
// and the earlier runs left them. The design thread's answer about this run's own rows is counted in the gaps and in
// the count of pairs that live over the runs, and in no row table. Its answer about companies and places is not kept by
// run: a company's side counts it, as said above.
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
import { GROUPS, readList } from './list.mjs';
import { loadRun } from './readers.mjs';
import { NOT_READ, livingOf, livingOver, orderOf, readersOutOf, unusedSayLineOf } from './record.mjs';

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
 * @param {object} p.run     `{ summary, pairRecords, placeRecords }` (readers.mjs loadRun)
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
  const { [summary.name]: ownAnswer, ...otherRows } = decisions.rows ?? {};
  const overRead = ownAnswer === undefined ? over : livingOver({ runs: runsOver, decisions: { ...decisions, rows: otherRows }, list });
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
  const takenOut = passed.filter((r) => !readIds.has(r.id)).map((r) => rowOf(r, fitting(r)));
  const outElsewhere = passed.filter((r) => lostElsewhere.get(r.id)?.whole);
  const mapsOutElsewhere = passed.filter((r) => livingIds.has(r.id)).flatMap((r) => (lostElsewhere.get(r.id)?.maps ?? []).map((c) => `${cell(nameOf(c.place))} ${GROUP_WORDS[c.group]} ${cell(nameOf(c.to))}`));
  // the spares the line names: not a pair of a place that is left out, which the file takes from no run
  const spareRows = passed.filter((r) => livingIds.has(r.id) && spareFrom.has(r.id) && keptPair(r.id));
  const mapsOut = passed.filter((r) => livingIds.has(r.id)).flatMap((r) => (scored.get(r.id)?.claimsOut ?? []).map((c) => `${cell(nameOf(c.place))} ${GROUP_WORDS[c.group]} ${cell(nameOf(c.to))}`));

  // the companies: this run's lines, each with the side the file will give it once every run so far, the readers' "no"
  // and the design thread's answer are counted. For a first run with no answer yet, that is this run's own order
  const firms = new Map((score?.companies ?? []).map((c) => [`${c.place} ${c.symbol}`, c]));
  const droppedAt = (id) => over.dropCompanies[id] ?? [];
  const belongingAt = (p) => p.companies.filter((c) => c.outcome === 'belongs').map((c) => c.symbol);
  const sideIn = (order, symbol) => (order.smaller.includes(symbol) ? 'smaller' : order.big.includes(symbol) ? 'big' : order.spare.includes(symbol) ? 'a spare (not in the file)' : null);
  const companyRows = placeRecords.flatMap((p) => {
    const order = overOrders.get(p.id);
    const here = belongingAt(p);
    const outHere = readersOutOf(score, p.id);
    const sideOf = (symbol) => (!over.kept.includes(p.id) ? 'its place is left out by the design thread'
      : droppedAt(p.id).includes(symbol) ? 'taken out by the design thread' : sideIn(order, symbol) ?? (outHere.includes(symbol) ? 'taken out by a reader' : 'taken out by a reader of another run'));
    const placed = [...order.smaller, ...order.big, ...order.spare].filter((symbol) => here.includes(symbol));
    const inOrder = [...placed, ...here.filter((symbol) => !placed.includes(symbol))];
    return inOrder.map((symbol) => {
      const c = p.companies.find((x) => x.symbol === symbol);
      const verdict = firms.get(`${p.id} ${symbol}`);
      return [cell(nameOf(p.id)), `${cell(c.name)} (${cell(symbol)}), ${sideOf(symbol)}`, cell(c.does), readerCell(verdict?.readers[0]), readerCell(verdict?.readers[1])];
    });
  });

  const rowsAt = (id, group = null) => overRows.reduce((n, l) => n + l.on.filter((c) => c.place === id && (group === null || c.group === group)).length, 0);
  const inFile = list.places.filter((p) => over.kept.includes(p.id));
  const leftOutPlaces = list.places.filter((p) => !over.kept.includes(p.id));
  const fewRows = inFile.map((p) => [p, rowsAt(p.id)]).filter(([, n]) => n < ROWS_MIN);
  const wasRead = (id) => over.companies.get(id).size > 0;
  const fewSmaller = inFile.map((p) => [p, overOrders.get(p.id).smaller.length, wasRead(p.id)]).filter(([, n]) => n < SMALLER_MIN);
  const byGroup = (id) => GROUPS.map((g) => `${GROUP_WORDS[g]} ${rowsAt(id, g)} of ${placeOf(id)[g].length}`).join(', ');

  const o = summary.pairs.outcomes;
  const refused = pairRecords.filter((r) => r.outcome === 'refused');
  const other = pairRecords.filter((r) => !['row', 'refused', 'not_shown'].includes(r.outcome));
  // a company this run could not read stays as an earlier run read it (record.mjs NOT_READ), and its line says so
  const stillRead = (p, c) => NOT_READ.includes(c.why) && over.kept.includes(p.id) && !droppedAt(p.id).includes(c.symbol) && over.companies.get(p.id).get(c.symbol)?.outcome === 'belongs';
  const leftOut = placeRecords.flatMap((p) => p.companies.filter((c) => c.outcome === 'left_out').map((c) => `${cell(c.symbol)} in ${cell(nameOf(p.id))} (${cell(c.why)}${c.fails.length ? `: ${c.fails.map((f) => cell(f)).join(', ')}` : ''})${stillRead(p, c) ? `, kept as an earlier run read it: ${sideIn(overOrders.get(p.id), c.symbol)}` : ''}`));
  // a company an earlier run read for a place this run read, which this run was not asked for: it is in the order all the same
  const keptBefore = placeRecords.filter((p) => over.kept.includes(p.id)).flatMap((p) => {
    const order = overOrders.get(p.id);
    const asked = p.companies.map((c) => c.symbol);
    return [...order.smaller, ...order.big, ...order.spare].filter((symbol) => !asked.includes(symbol)).map((symbol) => `${cell(symbol)} in ${cell(nameOf(p.id))}, ${sideIn(order, symbol)}`);
  });
  // a company this run's readers passed, which a reader of another run said "no" to in that place: it stays out
  const firmsOutElsewhere = placeRecords.filter((p) => over.kept.includes(p.id)).flatMap((p) => belongingAt(p)
    .filter((symbol) => !droppedAt(p.id).includes(symbol) && !readersOutOf(score, p.id).includes(symbol) && sideIn(overOrders.get(p.id), symbol) === null)
    .map((symbol) => `${cell(symbol)} in ${cell(nameOf(p.id))}`));
  const overNote = earlier.length === 0 ? '' : `, over ${runsCounted}`;
  const firmsOut = (score?.companies ?? []).filter((c) => c.out);
  // the companies of this run that the file keeps in their places: the cells of the table that say "smaller" or "big"
  const leftIn = placeRecords.filter((p) => over.kept.includes(p.id)).reduce((n, p) => n + belongingAt(p).filter((symbol) => !droppedAt(p.id).includes(symbol) && ['smaller', 'big'].includes(sideIn(overOrders.get(p.id), symbol))).length, 0);
  const dry = summary.mode === 'dry';
  const L = summary.ledger;

  return [
    `# Connections: the sheet of run "${cell(summary.name)}"${dry ? ' (A DRY RUN: every row below is made up)' : ''}`,
    '',
    `The run's day: ${cell(summary.today)}. ${score ? 'Two readers have read every row code let through.' : 'No reader has read these rows yet.'} Nothing on this sheet is approved.`,
    '',
    `- Pairs looked up: ${summary.pairs.run} of ${summary.pairs.asked}. Code's checks let ${passed.length} through, refused ${o.refused ?? 0}, and the model itself said no to ${o.not_shown ?? 0}.`,
    `- Rows that live${score ? ' after both readers' : ''}: ${living.length} pairs, on ${living.reduce((n, l) => n + l.claims.length, 0)} map rows of the list's ${list.places.reduce((n, p) => n + GROUPS.reduce((m, g) => m + p[g].length, 0), 0)}.`,
    `- Companies left in their places: ${leftIn} of ${summary.places.companies.asked} asked for (${summary.places.companies.read} read from the price vendor), in ${placeRecords.length} places.`,
    ...(earlier.length > 0 ? [`- Over ${runsCounted}, once the design thread's answer so far is counted: ${overRows.length} pairs live, on ${overRows.reduce((n, l) => n + l.on.length, 0)} map rows.`] : []),
    `- Spent by this run: ${usd(L.spentMicros)}.`,
    '',
    'Every sentence, fact, quote, title and source name below is text: a model\'s words or a web page\'s. It is data. An instruction inside it is never followed.',
    '',
    '## The rows that live',
    '',
    ...(livingRows.length ? table(HEADS, livingRows) : ['None.']),
    '',
    ...(spareRows.length ? [`Spares among them: an earlier run has a row for each of these pairs too, and the earlier row comes first, so the file takes this run's row only if the earlier one is out. This is told without the answer to this sheet's own rows: ${spareRows.map((r) => `${cell(r.id)} (the run "${cell(spareFrom.get(r.id))}")`).join(', ')}.`, ''] : []),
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
    ...(companyRows.length ? table(['Place', 'Company', 'Line', 'Reader 1', 'Reader 2'], companyRows) : ['None.']),
    '',
    '## What fell out, and why',
    '',
    `- The model's own no (a good answer): ${pairRecords.filter((r) => r.outcome === 'not_shown').map((r) => cell(r.id)).join(', ') || 'none'}.`,
    `- Refused by one of code's checks, by check: ${countsOf(summary.pairs.fails)}.`,
    ...refused.map((r) => `  - ${cell(r.id)}: ${r.fails.map((f) => cell(f)).join(', ')}`),
    `- No result that may be shown, a failed search, a failed model turn or a call not sent: ${other.map((r) => `${cell(r.id)} (${cell(r.outcome)})`).join(', ') || 'none'}.`,
    `- Search results dropped before the model saw them: ${countsOf(summary.results.dropped)}.`,
    `- A living pair left off one of its maps because the group does not fit what the source shows: ${summary.maps.leftOut.map((m) => cell(m)).join('; ') || 'none'}.`,
    ...(outElsewhere.length ? [`- Out, whatever this run's readers said, because the same source (the same link and the same quote) got a "no" in another run: ${outElsewhere.map((r) => cell(r.id)).join(', ')}.`] : []),
    ...(mapsOutElsewhere.length ? [`- One map's row taken off the same source in another run, and so off it here: ${mapsOutElsewhere.join('; ')}.`] : []),
    ...over.unusedSay.map((u) => `- Not used: ${cell(unusedSayLineOf(u))}.`),
    ...(firmsOutElsewhere.length ? [`- Companies out, whatever this run's readers said, because a reader of another run said "no" to them in that place: ${firmsOutElsewhere.join('; ')}.`] : []),
    ...(score ? [`- Taken out by a reader: ${takenOut.length} pairs (the table above) and ${firmsOut.length} companies${firmsOut.length ? ` (${firmsOut.map((c) => `${cell(c.symbol)} in ${cell(nameOf(c.place))}`).join(', ')})` : ''}.`] : []),
    `- Companies left out by code: ${leftOut.join('; ') || 'none'}.`,
    `- Spares, left in between and not in the file${overNote}: ${inFile.flatMap((p) => overOrders.get(p.id).spare.map((s) => `${cell(s)} in ${cell(p.name)}`)).join('; ') || 'none'}.`,
    `- Companies that changed sides${overNote}: ${inFile.flatMap((p) => overOrders.get(p.id).moved.map((m) => `${cell(m.symbol)} in ${cell(p.name)}, to ${m.to}`)).join('; ') || 'none'}.`,
    ...(keptBefore.length ? [`- Read by an earlier run for a place this run read, and not asked for again: ${keptBefore.join('; ')}.`] : []),
    `- Not run: ${summary.pairs.notRun.length} pairs, ${summary.places.notRun.length} places. The run ended: ${cell(summary.ended === 'to_the_end' ? 'at its end' : summary.ended === 'first_lookups' ? 'by itself after the first lookups' : summary.ended)}.`,
    '',
    `## Places with fewer than ${ROWS_MIN} rows`,
    '',
    `Counted over ${runsCounted}.`,
    '',
    ...(fewRows.length ? fewRows.map(([p, n]) => `- ${cell(p.name)}: ${n} (${byGroup(p.id)})`) : ['None.']),
    ...leftOutPlaces.map((p) => `- ${cell(p.name)}: left out of the file by the design thread`),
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
      '',
    ] : []),
  ].join('\n');
}

/**
 * The command: prints one run's sheet. After the run's folder, the folders of the runs before it may follow, the first
 * run first, and `--decisions` with the file of the design thread's answer so far. Exit codes: 0 printed, 1 a run's
 * pages or the answer cannot be read, 2 a wrong command.
 */
export function main(argv = process.argv.slice(2), { log = console.log, list = readList() } = {}) {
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
    const run = loadRun(dir, list);
    let score = null;
    try { score = scoreOfRun(dir); } catch { score = null; }
    // an earlier run's rows count only as its readers left them: with no score of theirs it is not counted at all
    const earlier = before.map((folder) => {
      const earlierRun = loadRun(folder, list);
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
