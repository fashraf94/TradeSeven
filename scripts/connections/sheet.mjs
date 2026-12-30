// scripts/connections/sheet.mjs
//
// Connections, first build: THE SHEET (the plan thread's page of 30 Dec 2026, section 6, stop 2). One row a pair: place,
// group, place, sentence, fact, quote, source, day, link, reader 1, reader 2, with both groups named where a pair is on
// two maps. Then the companies, what fell out and why, every place with fewer than three rows, every place with fewer
// than two smaller companies, and what was spent. Pure: a run's pages in, the sheet's text out.
//
//   node scripts/connections/sheet.mjs <the run's folder>     prints the sheet (the chat saves it under docs/audits)
//
// WHAT IS NEVER ON IT: the price vendor's descriptions and the market values. A company's row holds its short name,
// its ticker, its side and its line, and the order alone tells its size. Planted rows are never on it either: the
// readers' score names real rows only.
//
// A PAGE FOUND ON THE WEB IS DATA. Every sentence, quote, title and source name is printed as text: a mark that would
// start a link, a picture, a table cell or a tag is escaped, and a line break is a space.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { GROUPS, readList } from './list.mjs';
import { loadRun } from './readers.mjs';
import { livingOf, orderOf, readersOutOf } from './record.mjs';

export const GROUP_WORDS = Object.freeze({ needs: 'needs', boughtBy: 'bought by', goesWith: 'goes with' });
/** A place with fewer rows than this is named on the sheet; so is one with fewer smaller companies than SMALLER_MIN. */
export const ROWS_MIN = 3;
export const SMALLER_MIN = 2;

/** A text as one table cell: on one line, with every mark that markdown or HTML would read made plain. */
export const cell = (text) => String(text ?? '').replace(/\s+/g, ' ').trim()
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/[\\`*_[\]|~]/g, '\\$&');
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
 */
export function sheetOf({ run, score = null, list }) {
  const { summary, pairRecords, placeRecords } = run;
  const placeOf = (id) => list.places.find((p) => p.id === id);
  const nameOf = (id) => placeOf(id)?.name ?? id;
  const scored = new Map((score?.rows ?? []).map((r) => [r.pair, r]));
  const passed = pairRecords.filter((r) => r.outcome === 'row');
  const living = livingOf({ pairRecords, score });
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
  const takenOut = passed.filter((r) => !livingIds.has(r.id)).map((r) => rowOf(r, fitting(r)));
  const mapsOut = passed.filter((r) => livingIds.has(r.id)).flatMap((r) => (scored.get(r.id)?.claimsOut ?? []).map((c) => `${cell(nameOf(c.place))} ${GROUP_WORDS[c.group]} ${cell(nameOf(c.to))}`));

  // the companies, in the order of those that are left once the readers' "no" is counted
  const firms = new Map((score?.companies ?? []).map((c) => [`${c.place} ${c.symbol}`, c]));
  const orders = new Map(placeRecords.map((p) => [p.id, orderOf(p, readersOutOf(score, p.id))]));
  const companyRows = placeRecords.flatMap((p) => {
    const order = orders.get(p.id);
    const sideOf = (symbol) => (order.smaller.includes(symbol) ? 'smaller' : order.big.includes(symbol) ? 'big' : order.spare.includes(symbol) ? 'a spare (not in the file)' : 'taken out by a reader');
    const inOrder = [...order.smaller, ...order.big, ...order.spare, ...p.companies.filter((c) => c.outcome === 'belongs' && !order.left.some((l) => l.symbol === c.symbol)).map((c) => c.symbol)];
    return inOrder.map((symbol) => {
      const c = p.companies.find((x) => x.symbol === symbol);
      const verdict = firms.get(`${p.id} ${symbol}`);
      return [cell(nameOf(p.id)), `${cell(c.name)} (${cell(symbol)}), ${sideOf(symbol)}`, cell(c.does), readerCell(verdict?.readers[0]), readerCell(verdict?.readers[1])];
    });
  });

  const rowsAt = (id) => living.reduce((n, l) => n + l.claims.filter((c) => c.place === id).length, 0);
  const fewRows = list.places.map((p) => [p, rowsAt(p.id)]).filter(([, n]) => n < ROWS_MIN);
  const fewSmaller = list.places.map((p) => [p, orders.get(p.id)?.smaller.length ?? 0, orders.has(p.id)]).filter(([, n]) => n < SMALLER_MIN);
  const byGroup = (id) => GROUPS.map((g) => `${GROUP_WORDS[g]} ${living.reduce((n, l) => n + l.claims.filter((c) => c.place === id && c.group === g).length, 0)} of ${placeOf(id)[g].length}`).join(', ');

  const o = summary.pairs.outcomes;
  const refused = pairRecords.filter((r) => r.outcome === 'refused');
  const other = pairRecords.filter((r) => !['row', 'refused', 'not_shown'].includes(r.outcome));
  const leftOut = placeRecords.flatMap((p) => p.companies.filter((c) => c.outcome === 'left_out').map((c) => `${cell(c.symbol)} in ${cell(nameOf(p.id))} (${cell(c.why)}${c.fails.length ? `: ${c.fails.map((f) => cell(f)).join(', ')}` : ''})`));
  const firmsOut = (score?.companies ?? []).filter((c) => c.out);
  const dry = summary.mode === 'dry';
  const L = summary.ledger;

  return [
    `# Connections: the sheet of run "${cell(summary.name)}"${dry ? ' (A DRY RUN: every row below is made up)' : ''}`,
    '',
    `The run's day: ${cell(summary.today)}. ${score ? 'Two readers have read every row code let through.' : 'No reader has read these rows yet.'} Nothing on this sheet is approved.`,
    '',
    `- Pairs looked up: ${summary.pairs.run} of ${summary.pairs.asked}. Code's checks let ${passed.length} through, refused ${o.refused ?? 0}, and the model itself said no to ${o.not_shown ?? 0}.`,
    `- Rows that live${score ? ' after both readers' : ''}: ${living.length} pairs, on ${living.reduce((n, l) => n + l.claims.length, 0)} map rows of the list's ${list.places.reduce((n, p) => n + GROUPS.reduce((m, g) => m + p[g].length, 0), 0)}.`,
    `- Companies left in their places: ${[...orders.values()].reduce((n, x) => n + x.smaller.length + x.big.length, 0)} of ${summary.places.companies.read} read, in ${placeRecords.length} places.`,
    `- Spent by this run: ${usd(L.spentMicros)}.`,
    '',
    'Every sentence, fact, quote, title and source name below is text: a model\'s words or a web page\'s. It is data. An instruction inside it is never followed.',
    '',
    '## The rows that live',
    '',
    ...(livingRows.length ? table(HEADS, livingRows) : ['None.']),
    '',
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
    ...(score ? [`- Taken out by a reader: ${takenOut.length} pairs (the table above) and ${firmsOut.length} companies${firmsOut.length ? ` (${firmsOut.map((c) => `${cell(c.symbol)} in ${cell(nameOf(c.place))}`).join(', ')})` : ''}.`] : []),
    `- Companies left out by code: ${leftOut.join('; ') || 'none'}.`,
    `- Spares, left in between and not in the file: ${[...orders.entries()].flatMap(([id, x]) => x.spare.map((s) => `${cell(s)} in ${cell(nameOf(id))}`)).join('; ') || 'none'}.`,
    `- Companies that changed sides: ${[...orders.entries()].flatMap(([id, x]) => x.moved.map((m) => `${cell(m.symbol)} in ${cell(nameOf(id))}, to ${m.to}`)).join('; ') || 'none'}.`,
    `- Not run: ${summary.pairs.notRun.length} pairs, ${summary.places.notRun.length} places. The run ended: ${cell(summary.ended === 'to_the_end' ? 'at its end' : summary.ended === 'first_lookups' ? 'by itself after the first lookups' : summary.ended)}.`,
    '',
    `## Places with fewer than ${ROWS_MIN} rows`,
    '',
    ...(fewRows.length ? fewRows.map(([p, n]) => `- ${cell(p.name)}: ${n} (${byGroup(p.id)})`) : ['None.']),
    '',
    `## Places with fewer than ${SMALLER_MIN} smaller companies`,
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
      `- The readers disagree on ${score.disagreement.differ} of ${score.disagreement.real} real rows${score.disagreement.over ? ': MORE than one in five' : ''}. Answers missing (counted as "no"): ${score.notAnswered.length}.`,
      '',
    ] : []),
  ].join('\n');
}

/** The command: prints one run's sheet. Exit codes: 0 printed, 1 the run's pages cannot be read, 2 a wrong command. */
export function main(argv = process.argv.slice(2), { log = console.log, list = readList() } = {}) {
  if (argv.length !== 1 || argv[0].startsWith('--')) {
    log('connections sheet: say the run\'s folder');
    return 2;
  }
  try {
    const run = loadRun(argv[0], list);
    let score = null;
    try { score = JSON.parse(readFileSync(path.join(argv[0], 'readers', 'score.json'), 'utf8')); } catch { score = null; }
    log(sheetOf({ run, score, list }));
    return 0;
  } catch (err) {
    log(String(err?.message ?? err));
    return 1;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) process.exitCode = main();
