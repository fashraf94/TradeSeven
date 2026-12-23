#!/usr/bin/env node
// scripts/experiments/archetype-read-practice/practice.mjs
//
// Beta task 6.5 — THE PRACTICE RUN, OFFLINE. For every listed stock on the last night of the saved prices it makes the
// setup scan's row with the scan's own pure functions, for each family, and reads it with api/_utils/archetypeRead. It
// opens one file, the read-only one task 5.2's measurement saved on the founder's PC, and nothing else: no database, no
// network, no vendor, no model. Prices only: no risk fact is handed to a row. It writes only where `--out` says, which
// must not be the saved file's folder.
//
//   node --max-old-space-size=4096 scripts/experiments/archetype-read-practice/practice.mjs --file <snapshot.ndjson> --out <folder>
//
// What it counts, prints, and writes as summary.json and examples.md:
//   1  how many rows reach each line code, by family, and by the reason beside the code
//   2  any row that reaches no code: a defect, named with what was not understood
//   3  three example sentences for each code, with the row's numbers beside them
//   4  every number in every sentence against the row it was read from (the same comparison read.test.js makes on the fixtures)
//   5  where two prices a line sets against each other print the same to the cent
//   6  the Diversifier's rows twice: with nothing covered (a player with one plan), and with each found row's own sector covered
//   7  sameness: the rows made a second time with the stocks in the opposite order, and read again with every map's keys
//      in the opposite order, must give the same answers and sentences, byte for byte
// It ends with exit code 1 when 2, 4 or 7 does not hold.

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { FAMILIES } from '../../../api/_utils/archetypeRead/families.js';
import { priceText } from '../../../api/_utils/archetypeRead/format.js';
import { READ_LINES } from '../../../api/_utils/archetypeRead/lines.js';
import { readOf } from '../../../api/_utils/archetypeRead/read.js';
import { loadFile, offlineDb } from '../setup-scan-2026/offline.mjs';
import { FUNDS, MEASUREMENT_LAST_NIGHT, SESSIONS, STOCKS, planOfFamily, readHistories, readNightAnswers, sectorFundOf } from '../setup-scan-2026/source.mjs';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); if (i === -1 || !process.argv[i + 1]) throw new Error(`archetype-read-practice: --${name} is needed`); return resolve(process.argv[i + 1]); };
const file = arg('file');
const out = arg('out');
if (out === dirname(file) || out.startsWith(dirname(file) + sep)) throw new Error('archetype-read-practice: nothing is written beside the saved file');
mkdirSync(out, { recursive: true });

const NIGHT = MEASUREMENT_LAST_NIGHT;
const COMPUTED_AT = '2026-12-23T00:00:00.000Z'; // a row's stamp, fixed so two runs make the same rows; no read uses it
const NOTHING_COVERED = Object.freeze({ funds: Object.freeze([]) });
/** The two prices a line sets against each other, by code: printed the same, the sentence reads oddly. */
const SET_AGAINST = Object.freeze({ T1: ['close', 'sma20'], T9: ['close', 'sma20'], T6: ['close', 'extension_limit'], D1: ['close', 'sma50'], D8: ['close', 'sma50'], D4: ['close', 'sma50'] });

const digestOf = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
/** A copy with every map's keys in the opposite order (lists keep theirs: a list's order is data). */
const reversed = (v) => (Array.isArray(v) ? v.map(reversed) : v !== null && typeof v === 'object' ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reversed(x)])) : v);
const bySymbol = (a, b) => (a.symbol < b.symbol ? -1 : a.symbol > b.symbol ? 1 : 0);

const started = performance.now();
const db = offlineDb(loadFile(file, { lastNight: NIGHT }));
const nights = await readNightAnswers(db, SESSIONS);
const histories = await readHistories(db, [...STOCKS, ...FUNDS], SESSIONS);
const loadedMs = Math.round(performance.now() - started);

/** The night's rows of one family for `stocks`, in the order handed in, made by the scan's own plan of a night. */
function rowsOf(family, stocks) {
  const plan = planOfFamily(family)({
    session: NIGHT, lastFinished: null, factsSource: 'computed', nights, held: { rows: new Map(), cases: new Map() }, outcomes: false, computedAt: COMPUTED_AT, reconstruction: true,
    stocks: stocks.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: null })),
  });
  const left = { waitingFor: plan.waitingFor, refused: plan.refused, notHanded: plan.notHanded };
  if (plan.waitingForFacts || plan.rows.length !== stocks.length || Object.values(left).some((l) => l.length > 0)) throw new Error(`archetype-read-practice: ${NIGHT} was not planned whole for ${family}: ${JSON.stringify(left).slice(0, 400)}`);
  return plan.rows;
}
const readRowOf = (family, row, cover) => readOf({ family, symbol: row.symbol, door: { state: 'computed', night: NIGHT, row }, cover: FAMILIES[family].needsCover ? cover : null });

/** Every number of an answer against its row: what differs, as text. The read's own `from` says where each was read. */
function numbersApart(row, said) {
  const apart = [];
  for (const [name, fact] of Object.entries(said.facts)) {
    if (!said.line.includes(fact.text)) apart.push(`${name}: "${fact.text}" is not in the sentence`);
    const [first] = fact.from;
    if (fact.from.length === 1 && first.startsWith('readings.')) {
      const stored = row.readings[first.slice('readings.'.length)]?.value;
      if (fact.value !== stored || fact.text !== priceText(stored)) apart.push(`${name}: ${fact.text} against the row's ${stored}`);
    } else if (first.startsWith('levels.')) {
      const stored = row.levels?.[first.slice('levels.'.length)];
      if (fact.value !== stored || fact.text !== priceText(stored)) apart.push(`${name}: ${fact.text} against the row's level ${stored}`);
    } else if (name === 'volume_multiple') {
      // cut to one decimal, in whole numbers: tenths <= 10 * volume / usual < tenths + 1, unless held to the row's own check
      const [volume, usual] = [row.readings['tf1/volume'].value, row.readings['tf1/volume_avg20_prior'].value];
      const tenths = Math.round(Number(fact.text) * 10);
      const cut = tenths * usual <= 10 * volume && 10 * volume < (tenths + 1) * usual;
      if (!(cut || fact.how === 'held_to_the_rows_check')) apart.push(`${name}: ${fact.text} against ${volume} over ${usual}`);
    } else if (name === 'volume_floor') {
      // the multiple shown, times the row's usual volume, is the row's stored floor. In floating point the product can
      // miss the stored number by its last digit (14 rows of this night do), so the two are held to one part in a billion:
      // another multiple, 1.4 or 1.6, is seven parts in a hundred away.
      const [usual, floor] = [row.readings['tf1/volume_avg20_prior'].value, row.readings['tf1/volume_floor'].value];
      if (!(Math.abs(Number(fact.text) * usual - floor) <= floor * 1e-9)) apart.push(`${name}: ${fact.text} is not the row's floor over its usual volume`);
    } else if (name !== 'sector' && name !== 'why') apart.push(`${name}: read from ${fact.from.join(', ')}, which this run does not know how to compare`);
  }
  if (said.levels !== null && (said.levels.stop !== row.levels?.stop || said.levels.target !== row.levels?.target || said.levels.rule !== row.levels?.rule)) apart.push('the levels are not the row\'s own');
  return apart;
}

const spreadOf = (list) => (list.length <= 3 ? list : [list[0], list[Math.floor(list.length / 2)], list.at(-1)]);
const exampleOf = (row, said) => ({
  symbol: row.symbol, line: said.line,
  numbers: Object.fromEntries(Object.entries(said.facts).map(([name, f]) => [name, { shown: f.text, stored: f.value, from: f.from, ...(f.how ? { how: f.how } : {}) }])),
  levels: row.levels, levelsWhy: row.levelsWhy ?? null,
  row: { answer: row.answer, pattern: row.pattern ?? null, patternsSatisfied: row.patternsSatisfied ?? null, failed: row.failed ?? null, failedChecks: (row.failedChecks ?? []).map((c) => c.id), why: row.why ?? null, sectorId: row.sectorId ?? null },
});

const summary = { night: NIGHT, stocks: STOCKS.length, file: { documents: null }, loadedMs, families: {}, holds: { everyRowReachesACode: true, everyNumberIsTheRows: true, sameness: true } };
const examples = [];
let failed = false;

for (const family of Object.keys(FAMILIES)) {
  const t0 = performance.now();
  const rows = rowsOf(family, STOCKS);
  const madeMs = Math.round(performance.now() - t0);
  const t1 = performance.now();
  const reads = rows.map((row) => readRowOf(family, row, NOTHING_COVERED));
  const readMs = performance.now() - t1;

  const byCode = {};
  const byAnswer = {};
  const noCode = [];
  const apart = [];
  const ties = {};
  const sameDay = {};
  const exact = { D4_close_at_the_average: 0, D5_close_at_the_average: 0 };
  const heldToCheck = [];
  let numbers = 0;
  rows.forEach((row, i) => {
    const said = reads[i];
    const code = said.code ?? '(no code)';
    (byCode[code] ??= { rows: 0, reasons: {}, symbols: [] }).rows += 1;
    byCode[code].reasons[said.reason] = (byCode[code].reasons[said.reason] ?? 0) + 1;
    byCode[code].symbols.push(i);
    byAnswer[said.answer] = (byAnswer[said.answer] ?? 0) + 1;
    if (said.code === null) noCode.push({ symbol: row.symbol, answer: said.answer, reason: said.reason, notKnown: said.notKnown, rowAnswer: row.answer, failed: row.failed ?? null, pattern: row.pattern ?? null });
    numbers += Object.keys(said.facts).length;
    for (const a of numbersApart(row, said)) apart.push(`${row.symbol} ${code}: ${a}`);
    const pair = SET_AGAINST[code];
    if (pair && said.facts[pair[0]].text === said.facts[pair[1]].text) (ties[code] ??= []).push(`${row.symbol} ${said.facts[pair[0]].text}`);
    if (said.line?.startsWith('Setup today and a breakout on the same day.')) sameDay[code] = (sameDay[code] ?? 0) + 1;
    // the two lines that say "under" where the row means "at or under": how many closed exactly at the average
    if ((code === 'D4' || code === 'D5') && row.readings['dv1/close'].value === row.readings['dv1/sma50'].value) exact[`${code}_close_at_the_average`] += 1;
    if (said.facts.volume_multiple?.how === 'held_to_the_rows_check') heldToCheck.push(`${row.symbol} ${code} ${said.facts.volume_multiple.text}`);
  });

  // every code the family has, in the lines file's order, then "not judged"; a code no row reached is shown with 0
  const order = [...FAMILIES[family].codes, 'N1', 'N2', 'N3', '(no code)'];
  const counts = Object.fromEntries(order.filter((c) => c !== '(no code)' || byCode[c]).map((c) => [c, { rows: byCode[c]?.rows ?? 0, reasons: byCode[c]?.reasons ?? {} }]));
  for (const code of order) for (const i of spreadOf(byCode[code]?.symbols ?? [])) if (code !== '(no code)') examples.push({ family, code, ...exampleOf(rows[i], reads[i]) });

  // 6: the join. With each found row's own sector covered, that row and no other changes, and it changes to D3.
  let covered = null;
  if (FAMILIES[family].needsCover) {
    covered = { found: 0, becameD3: 0, othersChanged: 0, bySector: {} };
    const d3 = [];
    rows.forEach((row, i) => {
      const own = readRowOf(family, row, { funds: [row.sectorFund ?? 'none'] });
      if (reads[i].answer === 'found') {
        covered.found += 1;
        covered.bySector[row.sectorId] = (covered.bySector[row.sectorId] ?? 0) + 1;
        if (own.code === 'D3' && own.answer === 'nothing_yet') { covered.becameD3 += 1; d3.push(i); numbers += Object.keys(own.facts).length; for (const a of numbersApart(row, own)) apart.push(`${row.symbol} D3: ${a}`); }
      } else if (JSON.stringify(own) !== JSON.stringify(reads[i])) covered.othersChanged += 1;
    });
    counts.D3 = { rows: covered.becameD3, reasons: covered.becameD3 ? { sector_covered: covered.becameD3 } : {}, note: 'only with the row\'s own sector covered; with nothing covered these rows are the found ones above' };
    for (const i of spreadOf(d3)) examples.push({ family, code: 'D3', ...exampleOf(rows[i], readRowOf(family, rows[i], { funds: [rows[i].sectorFund] })) });
    if (covered.becameD3 !== covered.found || covered.othersChanged !== 0) { failed = true; summary.holds.sameness = false; }
  }

  // 7: sameness. The rows made again with the stocks in the opposite order; then read with every map's keys reversed.
  const again = rowsOf(family, [...STOCKS].reverse());
  const rowsDigest = digestOf(rows);
  const againDigest = digestOf([...again].sort(bySymbol).map((r) => r));
  const sortedRowsDigest = digestOf([...rows].sort(bySymbol));
  const readsDigest = digestOf([...reads].sort(bySymbol));
  const secondDigest = digestOf(rows.map((row) => readRowOf(family, row, NOTHING_COVERED)).sort(bySymbol));
  const turnedDigest = digestOf(again.map((row) => readRowOf(family, reversed(row), NOTHING_COVERED)).sort(bySymbol));
  const same = { rowsMadeTwice: sortedRowsDigest === againDigest, readTwice: readsDigest === secondDigest, readInAnotherOrder: readsDigest === turnedDigest };
  // a control: the comparison can tell two reads apart (one row's answer swapped for another's)
  const swapped = [...reads].sort(bySymbol);
  if (swapped.length > 1) [swapped[0], swapped[1]] = [{ ...swapped[1], symbol: swapped[0].symbol }, swapped[0]];
  same.controlTellsApart = digestOf(swapped) !== readsDigest;

  if (noCode.length > 0) { failed = true; summary.holds.everyRowReachesACode = false; }
  if (apart.length > 0) { failed = true; summary.holds.everyNumberIsTheRows = false; }
  if (!Object.values(same).every(Boolean)) { failed = true; summary.holds.sameness = false; }

  summary.families[family] = {
    archetype: FAMILIES[family].archetype, rows: rows.length, answers: byAnswer, codes: counts, noCode, numbersCompared: numbers, numbersApart: apart,
    printTheSame: Object.fromEntries(Object.entries(ties).map(([code, list]) => [code, { rows: list.length, which: list }])), sameDayBreakout: sameDay, exactTies: family === 'dv1' ? exact : undefined, volumeMultipleHeldToTheRowsCheck: heldToCheck,
    covered, sameness: same, digests: { rows: sortedRowsDigest, rowsInOrder: rowsDigest, reads: readsDigest }, madeMs, readMicrosecondsEach: Math.round((readMs * 1000) / rows.length),
  };
}

// every line code is either reached by a row tonight or said not to be
summary.codesNoRowReached = Object.keys(READ_LINES).filter((code) => !Object.values(summary.families).some((f) => (f.codes[code]?.rows ?? 0) > 0));

const md = ['# The archetype\'s read: three examples for each line code', '', `Night ${NIGHT}, ${STOCKS.length} listed stocks, prices only. Each sentence with the numbers of the row it was read from.`, ''];
for (const e of examples) {
  md.push(`## ${e.code} · ${e.symbol} (${e.family})`, '', `> ${e.line}`, '');
  for (const [name, n] of Object.entries(e.numbers)) md.push(`- \`${name}\` shown ${JSON.stringify(n.shown)}, stored ${JSON.stringify(n.stored)}, from ${n.from.map((f) => `\`${f}\``).join(' and ')}${n.how ? ` (${n.how})` : ''}`);
  md.push(`- the row: ${JSON.stringify(e.row)}`, `- its levels: ${JSON.stringify(e.levels)}${e.levelsWhy ? ` (${e.levelsWhy})` : ''}`, '');
}
writeFileSync(join(out, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
writeFileSync(join(out, 'examples.md'), `${md.join('\n')}\n`);
writeFileSync(join(out, 'examples.json'), `${JSON.stringify(examples, null, 2)}\n`);

for (const [family, f] of Object.entries(summary.families)) {
  console.log(`\n${family} (${f.archetype}): ${f.rows} rows, made in ${f.madeMs} ms, read in about ${f.readMicrosecondsEach} microseconds each`);
  console.log(`  answers: ${JSON.stringify(f.answers)}`);
  for (const [code, c] of Object.entries(f.codes)) console.log(`  ${code.padEnd(9)} ${String(c.rows).padStart(5)}  ${JSON.stringify(c.reasons)}${c.note ? `  (${c.note})` : ''}`);
  console.log(`  rows reaching no code: ${f.noCode.length}`);
  for (const n of f.noCode.slice(0, 20)) console.log(`    ${JSON.stringify(n)}`);
  console.log(`  numbers compared with their rows: ${f.numbersCompared}; apart: ${f.numbersApart.length}`);
  for (const a of f.numbersApart.slice(0, 20)) console.log(`    ${a}`);
  console.log(`  two prices printing the same: ${JSON.stringify(Object.fromEntries(Object.entries(f.printTheSame).map(([k, v]) => [k, v.rows])))}; same-day breakout words: ${JSON.stringify(f.sameDayBreakout)}; volume multiple held to the row's check: ${f.volumeMultipleHeldToTheRowsCheck.length}${f.exactTies ? `; closed exactly at the average: ${JSON.stringify(f.exactTies)}` : ''}`);
  if (f.covered) console.log(`  the join: ${f.covered.found} found with nothing covered; with its own sector covered ${f.covered.becameD3} read D3; other rows changed: ${f.covered.othersChanged}; by sector ${JSON.stringify(f.covered.bySector)}`);
  console.log(`  sameness: ${JSON.stringify(f.sameness)}; reads ${f.digests.reads.slice(0, 16)}`);
}
console.log(`\ncodes no row reached tonight: ${summary.codesNoRowReached.join(', ') || 'none'}`);
console.log(`holds: ${JSON.stringify(summary.holds)}`);
console.log(`written: ${join(out, 'summary.json')}, examples.md, examples.json`);
process.exit(failed ? 1 : 0);
