// scripts/experiments/stop-room/run.mjs
//
// Beta task 5.4, room below the stop: THE MEASUREMENT, over what the two December replays saved. It reads local files and
// writes local files. No request, no key, no store, no clock in any number.
//
//   node scripts/experiments/stop-room/run.mjs --late <run-20261204> --early <run-20261205-retry> [--out <folder>]
//
//   late    the ten-session replay of 4 Dec 2026 (nights 15 Jun to 1 Dec): THE FIRST TABLE, every number the founder reads
//   early   the earlier-stretch run of 5 Dec 2026 (nights 2 Jan to 27 May): A SECOND, SEPARATE TABLE of its stops, and past
//           5-minute prices for the late run's g. The two sets of stops are never added together (Astra, answer 3).
//
// BEFORE ANY NUMBER, both folders must be the ones the records describe, or the run stops:
//   late    the five files' SHA-256 (nights.json and production.json are printed in the 4 Dec record; the other three were
//           taken in Phase 0) and one digest over all 269 files.
//   early   its record prints no hash. It points to the run's own list of 5 Dec, `battery/retry/recount-proofs/
//           first-attempt.sha256` (297 files of the first attempt). EVERY file of it read here is on that list, byte for
//           byte. The retry folder's own trades.json is not (it filled in fund returns), so the trades are read from the
//           first attempt's listed file, and the retry's must match it in all but the fund return and the results date.
// THEN the known totals must come back (MUST below), or the run stops. Astra's own figures (ASTRA below) are printed beside
// what this code gets and are never bent: a difference is shown, not thrown.
//
// THE 12 JUNE CUT. The early run's bars are cut at its own edge (stretch.mjs dataEdgeOf, cutDaily, cutCandles) as its own
// run cut them; its 5-minute files run past it and nothing after it is used. Of every day only the bars that start
// between 13:30 and 14:55 UTC are kept: the opening hour, which holds the first window in summer and in winter time.
//
// WHAT IT WRITES, under scripts/output/stop-room/ (ignored by git): summary.json (no stock is named; the committed copy is
// docs/audits/20261222_STOP_ROOM_SUMMARY.json), tables.md (the report's tables), and one file of stop paths per run, which
// name stocks and carry vendor prices and so stay outside git.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dataEdgeOf, cutDaily, cutCandles } from '../base-cards-v0-2-candidates/stretch.mjs';
import { PLANNED_LOSS_VERSION } from '../../../api/_utils/practiceField/plannedLoss.js';
import { rowsOf, stopPathOf } from './stops.mjs';
import * as V from './views.mjs';
import { rulesOf, coveredBy, roomInRangesOf, sizeOfEntry, positionsOf, lossesOf, BUDGETS, WIDEST_COST } from './sizes.mjs';
import { bandTableOf, sliceOf, setOf, sideOf, SWING_CUTS } from './band.mjs';
import { renderTables } from './render.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..', '..', 'output', 'stop-room');
/** The first day of the stretch kept for one later check (rule 8a). */
export const RESERVED_FROM = '2026-09-25';

/** What each folder must be. The digests were taken on 21 Dec 2026, after the checks above passed. */
const LATE_RUN = Object.freeze({
  id: '4 Dec run', files: 269, digest: '508ecc61aad16153578dc9aab7d3e1b3e0a3e6b88e7cf2f709afc29f1479bed4',
  sha: Object.freeze({
    'inputs/nights.json': '000ec546c5c7c5a3bebb4b885d0e8ca6fd35dbbaa05f505d099f11ee09123cbb',
    'inputs/production.json': '6712a9fc95724642847ac599e15c098170c7a34e3d66687c4bf75015bd2be6a8',
    'trades.json': '752d4281a648b5a81e31cc5b73e7084d437cc0ec873516f9cb8c9b2a75f1984f',
    'counts.json': 'ed51cc5381097510041b527d99f56a9b8ce29f4aefb47d79beecfa605bf8dcf3',
    'stage2.json': '468442b53a7bfbe7558e9ae94eba4c2c9543483b294e16bb79d710476ebd6b77',
  }),
  fetchedAt: '2026-12-04T23:30:00.000Z',
});
const EARLY_RUN = Object.freeze({ id: '5 Dec run', files: 305, digest: 'b3f84581ce8c81aa91d06a27b7794500b194834d56dd5671c6f1c6389f1ba0a2', fetchedAt: '2026-12-06T00:17:43.937Z', list: 'battery/retry/recount-proofs/first-attempt.sha256', listed: 297 });

/** The totals that must come back before anything is measured. */
const MUST = Object.freeze({ late: { followed: 491, finished: 426, stops: 237, beyondPlan: 171 }, early: { followed: 377, finished: 377, stops: 208 } });
/** Astra's figures of 21 Dec 2026, from the ruling and the build prompt, and two of the prompt's own (68 sale days, 216 by the one-per-stock rule), shown beside what this code gets. */
const ASTRA = Object.freeze({
  late: { stops: 237, onePerStock: 127, independent: 121, sixtyMornings: 214, coveredFirstWindow: 212, standInOnTheSame: 213, finishedIndependent: 205, openUnderstated: 53, openBelowTheClose: 36, openAboveTheClose: 16, openLevel: 1, beforeReserved: 167, beforeReservedIndependent: 84, backBySale: 66, backBySaleIndependent: 40, stockDays: 162, saleDays: 68, finishedOnePerStock: 216, tooClose: 351, inside: 131, tooFar: 9, floorInside: 192, letIn: 82, takenOut: 21 },
  early: { stops: 208, onePerStock: 94, independent: 91, sixtyMornings: 54, coveredFirstWindow: 52 },
});

const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const say = (line) => process.stdout.write(`${line}\n`);
const fail = (why) => { throw new Error(`stop-room: ${why}`); };

function filesUnder(dir, rel = '') {
  return readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap((e) => {
    const child = rel ? `${rel}/${e.name}` : e.name;
    return e.isDirectory() ? filesUnder(dir, child) : [child];
  }).sort();
}
/** One digest over a folder: the SHA-256 of its sorted `hash  path` lines. */
export function folderOf(dir) {
  const hashes = Object.fromEntries(filesUnder(dir).map((f) => [f, sha(readFileSync(path.join(dir, f)))]));
  const lines = Object.entries(hashes).map(([f, h]) => `${h}  ${f}\n`).join('');
  return { hashes, files: Object.keys(hashes).length, digest: sha(lines) };
}

/** The 4 Dec folder is the recorded one, or the run stops. `LATE`: what it must be (the tests hand in a small one). */
export function checkLate(dir, LATE = LATE_RUN) {
  const got = folderOf(dir);
  if (got.files !== LATE.files) fail(`the ${LATE.id} holds ${got.files} files, not ${LATE.files}`);
  for (const [f, want] of Object.entries(LATE.sha)) if (got.hashes[f] !== want) fail(`the ${LATE.id}'s ${f} is not the recorded file`);
  if (got.digest !== LATE.digest) fail(`the ${LATE.id}'s folder digest differs: ${got.digest}`);
  return got;
}

/** Everything of a trade but what the retry could change: the fund return and the results date inside the hold. */
const withoutRetried = ({ extra, ...trade }) => { const { fundReturn: _f, hold: _h, ...rest } = extra; return JSON.stringify({ trade, rest }); };

/** The 5 Dec folder is the one its hash list and first attempt describe, or the run stops. */
export function checkEarly(dir, EARLY = EARLY_RUN) {
  const got = folderOf(dir);
  if (got.files !== EARLY.files) fail(`the ${EARLY.id} holds ${got.files} files, not ${EARLY.files}`);
  if (got.digest !== EARLY.digest) fail(`the ${EARLY.id}'s folder digest differs: ${got.digest}`);
  const root = path.dirname(dir);
  const list = new Map(readFileSync(path.join(root, EARLY.list), 'utf8').trim().split(/\r?\n/).map((l) => { const [, h, f] = l.match(/^([0-9a-f]{64})\s+\*?(?:\.\/)?(.+)$/); return [f, h]; }));
  if (list.size !== EARLY.listed) fail(`the ${EARLY.id}'s hash list names ${list.size} files, not ${EARLY.listed}`);
  const first = path.join(root, 'run-20261205');
  if (sha(readFileSync(path.join(first, 'trades.json'))) !== list.get('trades.json')) fail(`the ${EARLY.id}'s first attempt is not the listed one`);
  const a = readJson(path.join(first, 'trades.json'));
  const b = readJson(path.join(dir, 'trades.json'));
  if (Object.keys(a).sort().join() !== Object.keys(b).sort().join()) fail(`the ${EARLY.id}'s trades are not the first attempt's`);
  for (const k of Object.keys(b)) if (withoutRetried(a[k]) !== withoutRetried(b[k])) fail(`the ${EARLY.id}'s trade ${k} differs from the listed first attempt`);
  return { ...got, trades: a, tradesSha: list.get('trades.json'), isListed: (f) => list.get(f) === got.hashes[f] };
}

export const OPENING = (c) => { const t = String(c?.datetime ?? '').slice(11); return t >= '13:30:00' && t <= '14:55:00'; };

/** A run's files as rowsOf reads them, each stock's bars once. `edge` cuts both series; `allowed` guards every read. */
export function readerOf(dir, { edge = null, allowed = () => true } = {}) {
  const memo = new Map();
  const get = (rel, map) => {
    if (!memo.has(rel)) {
      const file = path.join(dir, rel);
      if (existsSync(file) && !allowed(rel)) fail(`${rel} is not on the run's own hash list`);
      memo.set(rel, existsSync(file) ? map(readJson(file).payload) : null);
    }
    return memo.get(rel);
  };
  return {
    dailyOf: (s) => get(`daily/bars/${s}.json`, (p) => (edge ? cutDaily(p, edge) : p)) ?? fail(`no daily bars for ${s}`),
    candlesOf: (s) => get(`intraday/bars/${s}.json`, (p) => { const opening = (p || []).filter(OPENING); return edge ? cutCandles(opening, edge) : opening; }),
  };
}

/** Kept whole: a measured room cut short no longer covers the stop it was read from. */
const WHOLE = new Set(['room', 'ranges']);
/** Seven significant figures for a fraction, enough to check by hand. A whole number (a count, a size, the seed) and a measured room stay as they are. */
export const tidy = (x) => (typeof x === 'number' ? (Number.isInteger(x) ? x : Number(x.toPrecision(7))) : Array.isArray(x) ? x.map(tidy) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, WHOLE.has(k) && typeof v === 'number' ? v : tidy(v)])) : x);

/** Which past mornings the stops lack: up to five are named by date; more are counted, with the newest one missing. */
function missingMorningsOf(stops) {
  const lists = stops.filter((r) => r.past.firstWindow.reason === 'price_missing').map((r) => [...r.past.firstWindow.dates].sort());
  const few = lists.filter((d) => d.length <= 5);
  const many = lists.filter((d) => d.length > 5);
  return {
    byDate: few.reduce((o, d) => { const k = d.join(' and '); return { ...o, [k]: (o[k] ?? 0) + 1 }; }, {}),
    many: many.length === 0 ? null : { stops: many.length, fewest: Math.min(...many.map((d) => d.length)), most: Math.max(...many.map((d) => d.length)), newest: many.map((d) => d[d.length - 1]).sort().pop() },
  };
}

/** Everything measured on one run's stops. The rooms a run is judged on are handed in, so the late run's never mix in. */
function measureStops(rows, rules) {
  const stops = V.stopsOf(rows);
  const cases = V.independentOf(rows);
  const independent = cases.filter((r) => r.stop?.usable === true);
  const withMornings = (r) => r.past.firstWindow.ok;
  const coverage = (list, own) => Object.fromEntries(rules.map((rule) => {
    const rooms = list.map((r) => roomInRangesOf(rule, r)).filter((x) => x !== null);
    return [rule.id, { ...V.coverageOf(list, own, coveredBy(rule)), medianRoom: V.median(rooms) }];
  }));
  const why = (f) => stops.filter((r) => !r.past[f].ok).reduce((o, r) => ({ ...o, [r.past[f].reason]: (o[r.past[f].reason] ?? 0) + 1 }), {});
  const fall = (list, f) => V.median(list.filter((r) => r.past[f].ok).map((r) => r.past[f].value));
  const mornings = stops.filter(withMornings);
  return {
    counts: {
      followed: rows.length, finished: rows.filter((r) => r.status === 'finished').length, running: rows.filter((r) => r.status === 'running').length,
      stops: stops.length, setApart: V.setApart(rows), beyondPlan: stops.filter((r) => r.stop.whole > 0).length, backBySale: V.recoveredBySale(stops),
      medianTimesPlan: V.median(stops.map((r) => -r.trade.r)), saleDays: new Set(stops.map(V.dayOf)).size, stockDays: new Set(stops.map(V.stockDayOf)).size,
      finishedIndependent: cases.length, independent: independent.length, independentSaleDays: new Set(independent.map(V.dayOf)).size,
      independentBeyondPlan: independent.filter((r) => r.stop.whole > 0).length, backBySaleIndependent: V.recoveredBySale(independent),
      onePerStock: V.onePerStockOf(rows).filter((r) => r.stop?.usable === true).length, finishedOnePerStock: V.onePerStockOf(rows).filter((r) => r.status === 'finished').length,
      firstSale: stops.map(V.dayOf).sort()[0] ?? null, lastSale: stops.map(V.dayOf).sort().pop() ?? null,
    },
    parts: V.partsOf(stops, independent), room: V.measuredRoomOf(stops, independent),
    coverage: coverage(stops, independent), onTheSameMornings: coverage(mornings, independent.filter(withMornings)),
    past: {
      missing: { firstWindow: why('firstWindow'), closeToLow: why('closeToLow'), storedOpen: why('storedOpen') },
      missingMornings: missingMorningsOf(stops),
      medianFall: { firstWindow: fall(mornings, 'firstWindow'), closeToLow: fall(mornings, 'closeToLow'), storedOpen: fall(mornings, 'storedOpen'), closeToLowAll: fall(stops, 'closeToLow') },
      standInAtOrAboveFirstWindow: mornings.filter((r) => r.past.closeToLow.value >= r.past.firstWindow.value).length,
      offRange: rows.filter((r) => r.past).reduce((n, r) => n + r.past.offRange, 0),
      averageRangeGap: Math.max(0, ...rows.filter((r) => r.past?.swing.ok).map((r) => Math.abs(r.past.swing.atr / r.atr - 1))),
    },
  };
}

/** One list of stops seen without those sold in the reserved stretch. */
export function beforeReserved(rows) {
  const early = (r) => r.stop.saleSession < RESERVED_FROM;
  const stops = V.stopsOf(rows).filter(early);
  const independent = V.independentOf(rows).filter((r) => r.stop?.usable === true && early(r));
  return { stops: stops.length, independent: independent.length, parts: V.partsOf(stops, independent), room: V.measuredRoomOf(stops, independent) };
}

/** How the official open compares with the real sale, by stock and sale day (Astra's 53 of 162). */
export function openAgainstSale(stops) {
  const days = V.worstOf(stops, V.stockDayOf, V.inRanges.whole);
  const understated = days.filter((r) => r.stop.sale < r.stop.breakClose && r.stop.saleOpen > r.stop.sale);
  const against = (sign) => understated.filter((r) => Math.sign(r.stop.saleOpen - r.stop.breakClose) === sign).length;
  // A day with no saved open cannot answer: it is counted, never read as "the open hid nothing".
  return { stockDays: days.length, openUnknown: days.filter((r) => !(r.stop.saleOpen > 0)).length, understated: understated.length, openBelowTheClose: against(-1), openAboveTheClose: against(1), openLevel: against(0) };
}

/**
 * Everything the report says, from the two runs' rows. PURE. The measured rooms come from the LATE run alone; the early
 * run's stops are measured on their own and never enter a late number, a size or a band.
 */
export function measureAll({ lateRows, earlyRows }) {
  const lateStops = V.stopsOf(lateRows);
  const cases = V.independentOf(lateRows);
  const lateRoom = V.measuredRoomOf(lateStops, cases.filter((r) => r.stop?.usable === true));
  const rules = rulesOf({ measuredTrade: lateRoom.trade.room, measuredDay: lateRoom.day.room });
  const L = measureStops(lateRows, rules);
  const E = measureStops(earlyRows, rules);
  const finished = lateRows.filter((r) => r.status === 'finished');
  const own = new Set(cases);
  const lateOwnStops = cases.filter((r) => r.stop?.usable === true);
  const each = (f) => Object.fromEntries(rules.map((rule) => [rule.id, f(rule)]));
  const sizes = {
    entries: finished.length,
    standard: each((rule) => positionsOf({ rows: finished, own, rule, budget: BUDGETS.standard })), low: each((rule) => positionsOf({ rows: finished, own, rule, budget: BUDGETS.low })),
    standardWithoutSlotLimit: each((rule) => positionsOf({ rows: finished, own, rule, budget: BUDGETS.standard, slotCap: false })),
    standardWidestCost: each((rule) => positionsOf({ rows: finished, own, rule, budget: BUDGETS.standard, costFraction: WIDEST_COST })),
    lossesStandard: each((rule) => lossesOf({ stops: lateStops, independent: lateOwnStops, rule, budget: BUDGETS.standard, ranges: true })), lossesLow: each((rule) => lossesOf({ stops: lateStops, independent: lateOwnStops, rule, budget: BUDGETS.low })),
    insideTheBand: Object.fromEntries(['today', 'one_range'].map((b) => [b, each((rule) => { const p = positionsOf({ rows: finished.filter((r) => sideOf(r, b) === 'in'), rule, budget: BUDGETS.standard }); return { entries: p.entries, sized: p.sized, median: p.median }; })])),
  };
  // At zero cost a stop lost more dollars than planned exactly when the room did not cover it, however it is counted.
  // Both sides are asked of the same stops: one that could not be sized (an unknown volume, say) is unknown to both.
  for (const rule of rules) {
    const room = coveredBy(rule);
    const c = V.coverageOf(lateStops, lateOwnStops, (r) => (sizeOfEntry({ row: r, rule, budget: BUDGETS.standard }).follow === null ? room(r) : null));
    for (const [view, l] of Object.entries(sizes.lossesStandard[rule.id])) if (l.planOf !== c[view].of || l.beyondPlan !== c[view].of - c[view].covered) fail(`${rule.id}, ${view}: the dollars and the coverage disagree`);
  }

  const bands = {
    all: bandTableOf(lateRows, own),
    independent: Object.fromEntries(['today', 'one_range'].map((b) => [b, setOf(cases.filter((r) => sideOf(r, b) === 'in'), own)])),
    menu: Object.fromEntries(['today', 'one_range'].map((b) => { const offered = lateRows.filter((r) => sideOf(r, b) === 'in').length; return [b, { offered, follow: lateRows.length - offered, unknown: lateRows.filter((r) => sideOf(r, b) === 'unknown').length }]; })),
    bySwing: SWING_CUTS.map((c) => ({ id: c.id, label: c.label, ...sliceOf(lateRows.filter((r) => typeof r.swing === 'number' && r.swing >= c.from && r.swing < c.to), own) })),
    swingUnknown: lateRows.filter((r) => typeof r.swing !== 'number').length,
    byGroup: [['trend', 'Trend Follower'], ['cash', 'Diversifier, all-cash start'], ['books', 'Diversifier, real book-nights'], ['field', 'The field']].map(([id, label]) => ({ id, label, ...sliceOf(lateRows.filter((r) => r.groups.includes(id)), own) })),
    middleDistance: { share: V.median(lateRows.map((r) => (r.fill - r.S) / r.fill)), ranges: V.median(lateRows.map((r) => (r.fill - r.S) / r.atr)) },
  };
  const reserved = beforeReserved(lateRows);
  const open = openAgainstSale(lateStops);

  const got = {
    late: { ...L.counts, sixtyMornings: L.onTheSameMornings.written_window.known, coveredFirstWindow: L.onTheSameMornings.written_window.trade.covered, standInOnTheSame: L.onTheSameMornings.written_low.trade.covered, openUnderstated: open.understated, openBelowTheClose: open.openBelowTheClose, openAboveTheClose: open.openAboveTheClose, openLevel: open.openLevel, beforeReserved: reserved.stops, beforeReservedIndependent: reserved.independent, tooClose: bands.all.today.close.setups, inside: bands.all.today.in.setups, tooFar: bands.all.today.far.setups, floorInside: bands.all.one_range.in.setups, letIn: bands.all.letIn.setups, takenOut: bands.all.takenOut.setups },
    early: { ...E.counts, sixtyMornings: E.onTheSameMornings.written_window.known, coveredFirstWindow: E.onTheSameMornings.written_window.trade.covered },
  };
  const controls = Object.entries(ASTRA).flatMap(([run, list]) => Object.entries(list).map(([measure, astra]) => ({ run, measure, astra, here: got[run][measure], agrees: got[run][measure] === astra })));
  return { controls, rules: rules.map(({ id, label, ranges = null }) => ({ id, label, ranges })), late: { ...L, beforeReserved: reserved, openAgainstSale: open }, early: E, sizes, bands };
}

/** The known totals, or the run stops. */
export function mustMatch({ late, early }, must = MUST) {
  for (const [run, got] of [['late', late], ['early', early]]) for (const [k, want] of Object.entries(must[run])) if (got.counts[k] !== want) fail(`${run} ${k}: ${got.counts[k]}, not the known ${want}`);
}

/** The stocks named in a text, as whole words (a ticker inside a longer word is not one). */
export function namesIn(symbols, text) {
  const words = new Set(text.split(/[^A-Za-z0-9.-]+/).map((w) => w.replace(/^[.-]+|[.-]+$/g, '')));
  return [...symbols].filter((s) => words.has(s));
}

/** The whole run. `known`: what the folders and the totals must be (the tests hand in small ones). */
export function main(argv, { late: LATE = LATE_RUN, early: EARLY = EARLY_RUN, must = MUST } = {}) {
  const arg = (name, fallback = null) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : fallback; };
  const lateDir = arg('late') ?? fail('give --late, the folder of the 4 Dec run');
  const earlyDir = arg('early') ?? fail('give --early, the folder of the 5 Dec run');
  const outDir = path.resolve(arg('out', OUT));

  const late = checkLate(lateDir, LATE);
  const early = checkEarly(earlyDir, EARLY);
  say(`inputs: ${LATE.id} ${late.files} files, digest ${late.digest}; ${EARLY.id} ${early.files} files, digest ${early.digest}; its trades match the listed first attempt`);

  const edge = dataEdgeOf();
  const lateFiles = readerOf(lateDir);
  const earlyFiles = readerOf(earlyDir, { edge, allowed: early.isListed });
  if (!early.isListed('stage1/nights.json')) fail('the early nights are not on the list');
  const lateRows = rowsOf({ trades: readJson(path.join(lateDir, 'trades.json')), records: readJson(path.join(lateDir, 'inputs/nights.json')), dailyOf: lateFiles.dailyOf, candlesOf: lateFiles.candlesOf, pastCandlesOf: earlyFiles.candlesOf, fetchedAt: LATE.fetchedAt });
  say(`${LATE.id}: ${lateRows.length} trades read`);
  const earlyRows = rowsOf({ trades: early.trades, records: readJson(path.join(earlyDir, 'stage1/nights.json')), dailyOf: earlyFiles.dailyOf, candlesOf: earlyFiles.candlesOf, fetchedAt: EARLY.fetchedAt });
  say(`${EARLY.id}: ${earlyRows.length} trades read, cut at ${edge}`);

  const measured = measureAll({ lateRows, earlyRows });
  mustMatch(measured, must);
  for (const [run, got] of [['late', measured.late], ['early', measured.early]]) say(`${run}: stops counted apart ${JSON.stringify(got.counts.setApart)}`);
  for (const c of measured.controls) say(`control ${c.run} ${c.measure}: Astra ${c.astra}, here ${c.here}${c.agrees ? '' : '  <-- DIFFERS'}`);

  mkdirSync(outDir, { recursive: true });
  const write = (name, text) => { writeFileSync(path.join(outDir, name), text); return { file: name, bytes: Buffer.byteLength(text), sha256: sha(text) }; };
  const pathsFile = (rows, name) => { const own = new Set(V.independentOf(rows)); const list = rows.filter((r) => r.stop).map((r) => stopPathOf(r, own.has(r))); return { rows: list.length, ...write(name, `${JSON.stringify(list, null, 1)}\n`) }; };
  const stopPaths = { late: pathsFile(lateRows, 'stops-20261204.json'), early: pathsFile(earlyRows, 'stops-20261205.json') };

  const summary = tidy({
    what: 'Beta task 5.4, room below the stop: counts over two saved replays. No stock is named. A measurement on trades already read in December 2026; it confirms nothing.',
    plannedLossVersion: PLANNED_LOSS_VERSION, reservedFrom: RESERVED_FROM, draws: V.DRAWS, seed: V.SEED,
    inputs: { late: { files: late.files, digest: late.digest, trades: late.hashes['trades.json'], nights: late.hashes['inputs/nights.json'] }, early: { files: early.files, digest: early.digest, trades: early.tradesSha, nights: early.hashes['stage1/nights.json'], cutAt: edge } },
    stopPaths, ...measured,
  });
  const text = `${JSON.stringify(summary, null, 1)}\n`;
  const symbols = new Set([...lateRows, ...earlyRows].map((r) => r.symbol));
  const tables = renderTables(summary);
  const named = namesIn(symbols, `${text}\n${tables}`);
  if (named.length > 0) fail(`a stock's name reached the summary: ${named.join(', ')}`);
  for (const f of [write('summary.json', text), write('tables.md', tables), stopPaths.late, stopPaths.early]) say(`${f.file}: ${f.bytes} bytes, ${f.sha256}`);
  return summary;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
