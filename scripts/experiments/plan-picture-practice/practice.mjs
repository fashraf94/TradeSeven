#!/usr/bin/env node
// scripts/experiments/plan-picture-practice/practice.mjs
//
// Pilot build S3 — THE PRACTICE RUN, OFFLINE. For every listed stock on the last night of the saved prices it makes the
// setup scan's row and the nightly prices' split check with their own pure functions, reads the row as the archetype does,
// and draws the plan page's picture (api/_utils/planPicture). It opens one file, the read-only one task 5.2's measurement
// saved on the founder's PC, and nothing else: no database, no network, no vendor, no model. Prices only: the plan is a
// made-up one on each stock and no case is known. It writes only where `--out` says, never beside the saved file.
//
//   node --max-old-space-size=4096 scripts/experiments/plan-picture-practice/practice.mjs --file <snapshot.ndjson> --out <folder> --family tf1|dv1
//
// What it counts, prints and writes as summary-<family>.json and examples-<family>.md:
//   1  how many stocks got each state, and how many have no picture and why
//   2  how many steps held, for each pattern that played, and how far it played against the first step that does not hold
//   3  any drawn line whose last value is not the stored row's number: a defect. Compared here by this file's own table,
//      as well as by the picture itself
//   4  the drawn numbers worked out a second time by this file's own plain arithmetic on the raw bars: both averages of
//      every drawn day, the prior high and low and their days, the closes under the 50-day, the three-session low and its
//      day, the fund's closes and both moves
//   5  every number in every step's sentence: read off the sentence, against the row
//   6  the split answers: the one stored check against all 109 nights' own answers, for every stock and fund
//   7  the join (the Diversifier): nothing covered, its own sector covered, another plan's sector not known, not followed
//   8  sameness: made twice, and with the bars and every list in the opposite order, byte for byte
//   Controls: a wrong number planted in each comparison must be found.
// It ends with exit code 1 when 3, 4, 5, 6, 7, 8 or a control does not hold.

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { FAMILIES } from '../../../api/_utils/archetypeRead/families.js';
import { planReadOf } from '../../../api/_utils/archetypeRead/read.js';
import { pictureOf } from '../../../api/_utils/planPicture/picture.js';
import { marksSourceOf } from '../../../api/_utils/planPicture/plan.js';
import { historyOf, notTrustedIn, sessionsBack, windowOf } from '../../../api/_utils/planPicture/source.js';
import { STOCK_UNIVERSE } from '../../../api/_utils/rankingConfig.js';
import { loadFile, offlineDb } from '../setup-scan-2026/offline.mjs';
import { FUNDS, MEASUREMENT_LAST_NIGHT, SESSIONS, STOCKS, computeNightFacts, planOfFamily, readHistories, readNightAnswers, sectorFundOf } from '../setup-scan-2026/source.mjs';

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); if (i === -1 || !process.argv[i + 1]) throw new Error(`plan-picture-practice: --${name} is needed`); return process.argv[i + 1]; };
const file = resolve(arg('file'));
const out = resolve(arg('out'));
const family = arg('family');
if (!Object.hasOwn(FAMILIES, family)) throw new Error(`plan-picture-practice: ${family} is no family`);
if (out === dirname(file) || out.startsWith(dirname(file) + sep)) throw new Error('plan-picture-practice: nothing is written beside the saved file');
mkdirSync(out, { recursive: true });

const NIGHT = MEASUREMENT_LAST_NIGHT;
const COMPUTED_AT = '2026-12-23T00:00:00.000Z'; // a row's stamp, fixed so two runs make the same rows
const { archetype } = FAMILIES[family];
const DAYS = 60;
const BACK = 109;

/** Where each number of a step is stored on a row, and where each drawn line's last value is: this run's own table. */
const ON_ROW = Object.freeze({
  tf1: Object.freeze({ close: 'tf1/close', sma20: 'tf1/sma20', sma50: 'tf1/sma50', sma50_5ago: 'tf1/sma50_5ago', low3: 'tf1/low3_min', high20: 'tf1/high20_prior', extension_limit: 'tf1/extension_guard' }),
  dv1: Object.freeze({ close: 'dv1/close', sma50: 'dv1/sma50', close_prev: 'dv1/close_prior', sma50_prev: 'dv1/sma50_prior', high20: 'dv1/high20_prior', stock_move_20: 'dv1/move20', sector_move_20: 'dv1/fund_move20' }),
});
const DRAWN = Object.freeze({
  tf1: (p) => ({ 'tf1/close': p.candles.days.at(-1).close, 'tf1/sma20': p.averages.at(-1).sma20, 'tf1/sma50': p.averages.at(-1).sma50, 'tf1/sma50_5ago': p.averages.at(-6).sma50, 'tf1/high20_prior': p.levels.high20.value, 'tf1/low20_prior': p.levels.low20.value, 'tf1/extension_guard': p.levels.extensionLimit.value, 'tf1/low3_min': p.counts.low3.value }),
  dv1: (p) => ({ 'dv1/close': p.candles.days.at(-1).close, 'dv1/sma50': p.averages.at(-1).sma50, 'dv1/close_prior': p.candles.days.at(-2).close, 'dv1/sma50_prior': p.averages.at(-2).sma50, 'dv1/high20_prior': p.levels.high20.value, 'dv1/move20': p.fund.moves.stock?.value ?? null, 'dv1/fund_move20': p.fund.moves.fund?.value ?? null }),
});

const digestOf = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
/** An average, against one worked out here: the evaluator writes its averages to four decimals, on the row and in the picture alike. */
const nearAverage = (a, b) => typeof a === 'number' && Math.abs(a - b) <= 0.00005 + 1e-9 * Math.max(1, Math.abs(b));
const count = (map, key) => { map[key] = (map[key] ?? 0) + 1; };

const started = performance.now();
const db = offlineDb(loadFile(file, { lastNight: NIGHT }));
const nights = await readNightAnswers(db, SESSIONS);
const histories = await readHistories(db, [...STOCKS, ...FUNDS], SESSIONS);
const factsOf = new Map((await computeNightFacts(db, NIGHT, { nights })).results.map((r) => [r.symbol, { session: NIGHT, symbol: r.symbol, facts: r.facts }]));
const rows = new Map(planOfFamily(family)({
  session: NIGHT, lastFinished: null, factsSource: 'computed', nights, held: { rows: new Map(), cases: new Map() }, outcomes: false, computedAt: COMPUTED_AT, reconstruction: true,
  stocks: STOCKS.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: null })),
}).rows.map((r) => [r.symbol, r]));
if (rows.size !== STOCKS.length) throw new Error(`plan-picture-practice: ${rows.size} rows for ${STOCKS.length} stocks`);
const loadedMs = Math.round(performance.now() - started);

const NOTHING_COVERED = Object.freeze({ funds: Object.freeze([]), plans: 0, unknown: Object.freeze([]) });
const marksFrom = marksSourceOf({ plan: {} });
/** One stock's picture, from the same things the reader gathers. `turned`: every list handed in the opposite order. */
function pictureFor(symbol, { cover = NOTHING_COVERED, follows = true, turned = false } = {}) {
  const row = rows.get(symbol);
  const door = { state: 'computed', night: NIGHT, row };
  const read = planReadOf({ archetype, plan: { planId: 'practice', choice: { symbol } }, doors: new Map([[symbol, door]]), cover: FAMILIES[family].needsCover ? cover : null });
  const fundSymbol = read.stocks[0].sectorFund;
  const handed = (s) => { const h = histories.get(s); return turned ? historyOf({ symbol: s, bars: [...h.byDate.values()].reverse(), splits: [...h.exact.values()].reverse() }) : h; };
  return pictureOf({
    read: turned ? { ...read, stocks: [{ ...read.stocks[0], checks: [...read.stocks[0].checks].reverse() }] } : read, door, follows, marksFrom,
    stock: { history: handed(symbol), facts: factsOf.get(symbol) ?? null },
    fund: { symbol: fundSymbol, history: fundSymbol === null ? null : handed(fundSymbol), facts: fundSymbol === null ? null : factsOf.get(fundSymbol) ?? null },
    cases: { night: NIGHT, open: [], notFollowed: [], finished: [] },
  });
}

const money = (text) => Number(text.replace(/[$,]/g, ''));
/** Every number of a step against the row, read off the sentence itself. */
function numbersApart(p, row) {
  const apart = [];
  for (const s of p.steps) {
    let rest = s.line ?? '';
    const names = Object.keys(s.numbers);
    for (const name of names) {
      const { text, value } = s.numbers[name];
      if (!rest.includes(text)) { apart.push(`step ${s.number}: ${name} ${text} is not in its sentence`); continue; }
      rest = rest.replace(text, '');
      if (name === 'sector') { if (text !== STOCK_UNIVERSE[row.sectorId]?.name) apart.push(`${name}: ${text}`); continue; }
      if (name === 'low3_day') { if (value !== p.counts.low3.day) apart.push(`${name}: ${value}`); continue; }
      if (name === 'volume_floor') { if (text !== '1.5') apart.push(`${name}: ${text}`); continue; }
      if (name === 'volume_multiple') {
        const held = row.entry.checks.find((c) => c.id === 'breakout_volume').result;
        const exact = row.readings['tf1/volume'].value / row.readings['tf1/volume_avg20_prior'].value;
        if (!/^\d+\.\d$/.test(text) || (Number(text) >= 1.5) !== held || Math.abs(Number(text) + 0.05 - exact) > 0.0500001 + 0.1) apart.push(`${name}: ${text} for ${exact}`);
        continue;
      }
      const stored = name === 'stop' || name === 'target' ? row.levels?.[name] : row.readings[ON_ROW[family][name]]?.value;
      if (value !== stored) { apart.push(`${name}: ${value} against the row's ${stored}`); continue; }
      const move = name.endsWith('move_20');
      if (move ? !/^(?:[+-]\d+\.\d\d%|0\.00%)$/.test(text) || Math.abs(Number(text.slice(0, -1)) / 100 - stored) > 0.00005 + 1e-9 : !/^\$[\d,]+\.\d\d$/.test(text) || Math.abs(money(text) - stored) > 0.005 + 1e-9) apart.push(`${name}: ${text} for ${stored}`);
    }
    if (/\{|\$|%|undefined|null|NaN/.test(rest)) apart.push(`step ${s.number}: left over in its sentence: ${rest}`);
  }
  return apart;
}

/** The drawn numbers again, by plain arithmetic on the raw bars. Only for a stock with no split in the window: there is nothing to restate. */
function drawnApart(p, symbol) {
  const { byDate } = histories.get(symbol);
  const days = sessionsBack(NIGHT, BACK);
  const bars = days.map((d) => byDate.get(d)); // newest first
  const mean = (i, n) => { let s = 0; for (let k = i; k < i + n; k += 1) s += bars[k].close; return s / n; };
  const apart = [];
  const say = (what, a, b) => { if (!near(a, b)) apart.push(`${what}: ${a} against ${b}`); };
  if (p.candles.days.length !== DAYS || p.averages.length !== DAYS) apart.push('not 60 days');
  p.candles.days.forEach((c, j) => { const i = DAYS - 1 - j; if (c.date !== days[i] || ['open', 'high', 'low', 'close', 'volume'].some((k) => c[k] !== bars[i][k])) apart.push(`candle ${c.date}`); });
  p.averages.forEach((a, j) => { const i = DAYS - 1 - j; if (a.date !== days[i]) apart.push(`average's day ${a.date}`); for (const n of [20, 50]) if (!nearAverage(a[`sma${n}`], mean(i, n))) apart.push(`sma${n} ${a.date}: ${a[`sma${n}`]} against ${mean(i, n)}`); });
  const prior = bars.slice(1, 21).map((b, k) => ({ ...b, date: days[k + 1] }));
  const [high, low] = [Math.max(...prior.map((b) => b.high)), Math.min(...prior.map((b) => b.low))];
  if (p.levels.high20.value !== high || !prior.some((b) => b.date === p.levels.high20.day && b.high === high)) apart.push('the prior high');
  if (p.levels.low20.value !== low || !prior.some((b) => b.date === p.levels.low20.day && b.low === low)) apart.push('the prior low');
  // a close within the average's last written decimal may fall either side by plain arithmetic: such a day counts as either
  const all = Array.from({ length: DAYS }, (_, i) => [bars[i].close, mean(i, 50)]);
  const at = all.filter(([c, m]) => nearAverage(c, m)).length;
  const under = all.filter(([c, m]) => c < m && !nearAverage(c, m)).length;
  const shown = p.counts.closesUnderSma50.count;
  if (shown < under || shown > under + at) apart.push(`closes under the 50-day: ${shown} against ${under}`);
  const l3 = Math.min(bars[0].low, bars[1].low, bars[2].low);
  if (p.counts.low3.value !== l3 || p.counts.low3.day !== days[[0, 1, 2].find((i) => bars[i].low === l3)]) apart.push('the three-session low');
  if (p.fund.why === null && !p.fund.restated) {
    const f = histories.get(p.fund.symbol).byDate;
    p.fund.closes.forEach((c, j) => { if (c.date !== days[19 - j] || c.close !== f.get(c.date).close) apart.push(`the fund's close ${c.date}`); });
    say('the stock\'s move', p.fund.moves.stock.value, bars[0].close / bars[20].close - 1);
    say('the fund\'s move', p.fund.moves.fund.value, f.get(days[0]).close / f.get(days[20]).close - 1);
  }
  return apart;
}
const rowApart = (p, row) => Object.entries(DRAWN[family](p)).filter(([name, v]) => { const stored = row.readings[name]?.value ?? null; return stored !== null && v !== null && v !== stored; }).map(([name, v]) => `${name}: ${v} against ${row.readings[name].value}`);

const t1 = performance.now();
const pictures = new Map(STOCKS.map((s) => [s, pictureFor(s)]));
const drawMs = performance.now() - t1;

const states = {};
const noPicture = {};
const patterns = {};
const apart = { row: [], drawn: [], numbers: [], through: [] };
const restated = [];
const compared = { row: 0, drawn: 0, numbers: 0, steps: 0 };
const same = { movesPrintAlike: 0, fundNotDrawn: {}, sameDayBreakout: 0, noBands: 0, d4WithAnEarlierStepNotHolding: 0 };
const bigMoves = []; // a day's move of more than half with no split stored: real, or a split the vendor never sent
for (const [symbol, p] of pictures) {
  const row = rows.get(symbol);
  count(states, p.state);
  if (p.state === 'not_available') { (noPicture[p.reason] ??= []).push(symbol); continue; }
  for (const a of rowApart(p, row)) apart.row.push(`${symbol} ${a}`);
  compared.row += Object.values(DRAWN[family](p)).filter((v) => v !== null).length;
  if (p.candles.restated) restated.push({ symbol, splits: p.candles.splits, state: p.state });
  else { compared.drawn += 1; for (const a of drawnApart(p, symbol)) apart.drawn.push(`${symbol} ${a}`); }
  for (const a of numbersApart(p, row)) apart.numbers.push(`${symbol} ${a}`);
  compared.steps += p.steps.length;
  compared.numbers += p.steps.reduce((n, s) => n + Object.keys(s.numbers).length, 0);
  if (p.fund.why !== null) count(same.fundNotDrawn, p.fund.why);
  if (p.fund.moves.why === null && p.fund.moves.stock.text === p.fund.moves.fund.text) same.movesPrintAlike += 1;
  if (p.sameDayBreakout !== null) same.sameDayBreakout += 1;
  if (p.bands.why !== null) same.noBands += 1;
  for (let i = 1; i < DAYS; i += 1) { const m = Math.abs(p.candles.days[i].close / p.candles.days[i - 1].close - 1); if (m > 0.5) bigMoves.push(`${symbol} ${p.candles.days[i].date} ${(100 * (p.candles.days[i].close / p.candles.days[i - 1].close - 1)).toFixed(0)}%`); }
  if (p.pattern !== null) {
    const held = p.steps.filter((s) => s.holds === true).length;
    const t = patterns[p.pattern] ??= { stocks: 0, stepsHeld: 0, of: p.steps.length, byHeld: {}, byState: {} };
    t.stocks += 1; t.stepsHeld += held; count(t.byHeld, held); count(t.byState, p.state);
    const first = p.steps.find((s) => s.holds !== true)?.number ?? p.steps.length;
    // a waiting stock stops at the archetype's last step; the Diversifier's "waiting" may have an earlier one not holding
    if (first !== p.through) { if (family === 'dv1' && p.state === 'waiting' && first < p.through) same.d4WithAnEarlierStepNotHolding += 1; else apart.through.push(`${symbol}: ${p.pattern} plays to ${p.through}, and step ${first} is the first that does not hold`); }
  }
}
for (const t of Object.values(patterns)) t.averageHeld = Number((t.stepsHeld / t.stocks).toFixed(2));

// 6: the one stored check against the 109 nights' own answers (the stocks with too little for the check are the picture's own reason)
const splitCheck = { agree: 0, onlyTheCheckIsShort: [], differ: [] };
for (const s of [...STOCKS, ...FUNDS]) {
  const w = windowOf(histories.get(s), NIGHT, BACK, nights);
  const f = factsOf.get(s).facts.unusualMove;
  if (w.ok === f.ok || (!w.ok && !f.ok)) { if (!w.ok || JSON.stringify(w.restated) === JSON.stringify(f.restated.filter((r) => r.date > w.sessions.at(-1)))) splitCheck.agree += 1; else splitCheck.differ.push(s); }
  else if (w.ok && f.reason === 'too_few_sessions') splitCheck.onlyTheCheckIsShort.push(`${s} (${f.available})`);
  else splitCheck.differ.push(s);
}
const listed = STOCKS.filter((s) => notTrustedIn(s, sessionsBack(NIGHT, BACK).at(-1), NIGHT));

// 7: the join
let join7 = null;
if (FAMILIES[family].needsCover) {
  join7 = { found: 0, ownSectorCovered: 0, sectorNotKnown: 0, notFollowed: 0, others: 0 };
  const lastTwo = (p) => p.steps.slice(-2).map((s) => [s.holds, s.line]);
  const NOT_SET = [null, 'Not set.'];
  for (const [symbol, p] of pictures) {
    if (p.state !== 'found') continue;
    join7.found += 1;
    const fund = p.fund.symbol;
    const name = STOCK_UNIVERSE[rows.get(symbol).sectorId].name;
    const [a, b, c] = [pictureFor(symbol, { cover: { funds: [fund], plans: 1, unknown: [] } }), pictureFor(symbol, { cover: { funds: [], plans: 1, unknown: ['NOROW'] } }), pictureFor(symbol, { follows: false })];
    const first3 = JSON.stringify(p.steps.slice(0, 3));
    if (![a, b, c].every((x) => JSON.stringify(x.steps.slice(0, 3)) === first3 && x.levels.stop.value === null && x.levels.target.value === null)) join7.others += 1;
    if (a.state === 'nothing_yet' && a.through === 4 && JSON.stringify(lastTwo(a)) === JSON.stringify([[false, `Your plans already cover ${name}.`], NOT_SET])) join7.ownSectorCovered += 1;
    if (b.state === 'not_judged' && b.through === 4 && JSON.stringify(lastTwo(b)) === JSON.stringify([[null, null], NOT_SET])) join7.sectorNotKnown += 1;
    if (JSON.stringify(lastTwo(c)) === JSON.stringify([[null, 'Not known until you follow this plan.'], NOT_SET])) join7.notFollowed += 1;
  }
}

// 8: sameness, on every stock
const digest = digestOf([...pictures]);
const again = digestOf(STOCKS.map((s) => [s, pictureFor(s)]));
const turned = digestOf(STOCKS.map((s) => [s, pictureFor(s, { turned: true })]));
const swapped = [...pictures].map(([s, p], i, all) => [s, i === 0 ? all[1][1] : p]);

// controls: one wrong number planted in each comparison
const [withSteps, sp] = [...pictures].find(([, p]) => p.state === 'found' && p.steps.at(-1).holds === true) ?? [...pictures].find(([, p]) => p.pattern !== null);
const plain = structuredClone(sp);
const planted = (change) => { const p = structuredClone(plain); change(p); return p; };
const target = rows.get(withSteps);
const firstNumber = (p) => p.steps[0].numbers[Object.keys(p.steps[0].numbers)[0]];
const controls = {
  aDrawnLineMoved: rowApart(planted((p) => { p.averages.at(-1).sma50 += 0.0001; }), target).length === 1 && rowApart(plain, target).length === 0,
  anAverageMoved: drawnApart(planted((p) => { p.averages[3].sma50 += 0.0002; }), withSteps).length === 1 && drawnApart(plain, withSteps).length === 0,
  aCandleMoved: drawnApart(planted((p) => { p.candles.days[7].high += 0.01; }), withSteps).length === 1,
  aCountOff: drawnApart(planted((p) => { p.counts.closesUnderSma50.count += 1; }), withSteps).length === 1,
  aDayOff: drawnApart(planted((p) => { p.levels.high20.day = NIGHT; }), withSteps).length === 1,
  aStepsNumberMoved: numbersApart(planted((p) => { firstNumber(p).value += 0.02; }), target).length > 0 && numbersApart(plain, target).length === 0,
  aStepsTextChanged: numbersApart(planted((p) => { p.steps[0].line = p.steps[0].line.replace(firstNumber(p).text, '$1.23'); }), target).length > 0,
  samenessTellsApart: digestOf(swapped) !== digest,
};

const holds = {
  noDrawnLineDiffersFromTheRow: apart.row.length === 0 && !noPicture.differs_from_the_row, noRowIsNotUnderstood: !noPicture.row_not_understood, theDrawnNumbersWorkOutAgain: apart.drawn.length === 0,
  everyNumberIsTheRows: apart.numbers.length === 0, thePatternPlaysToItsFirstStepNotHolding: apart.through.length === 0, theSplitCheckAgrees: splitCheck.differ.length === 0,
  theJoin: join7 === null || (join7.others === 0 && [join7.ownSectorCovered, join7.sectorNotKnown, join7.notFollowed].every((n) => n === join7.found)),
  sameness: again === digest && turned === digest, controls: Object.values(controls).every(Boolean),
};
const summary = {
  night: NIGHT, family, archetype, stocks: STOCKS.length, states, noPicture: Object.fromEntries(Object.entries(noPicture).map(([k, v]) => [k, { stocks: v.length, which: v }])), patterns, compared, apart, restated,
  ...same, bigMoves, splitCheck, listed, join: join7, controls, holds, digest, loadedMs, microsecondsEach: Math.round((drawMs * 1000) / STOCKS.length), bytesOfOne: Buffer.byteLength(JSON.stringify(plain)),
};
writeFileSync(join(out, `summary-${family}.json`), `${JSON.stringify(summary, null, 2)}\n`);

const md = [`# The plan page's picture: examples from the practice run (${family})`, '', `Night ${NIGHT}, prices only. Each pattern's steps as the screen receives them.`, ''];
const seen = new Map();
for (const [symbol, p] of pictures) {
  const key = `${p.state} · ${p.pattern ?? 'nothing plays'} · ${p.reason ?? `plays to ${p.through}`} · ${p.steps?.at(-1)?.line ? p.steps.at(-1).holds : ''}`;
  if (seen.has(key) || seen.size > 24) continue;
  seen.set(key, symbol);
  md.push(`## ${symbol}: ${key}`, '');
  if (p.line) md.push(`> ${p.line}`, '');
  for (const s of p.steps ?? []) md.push(`${s.number}. **${s.heading}** (${s.holds === null ? 'not judged' : s.holds ? 'holds' : 'does not hold'}${s.day ? `, ${s.day}` : ''}) ${s.line ?? `(no line: ${s.why})`}`);
  if (p.levels) md.push('', `- levels: ${JSON.stringify(p.levels)}`, `- counts: ${JSON.stringify(p.counts)}`, `- fund: ${p.fund.symbol} ${JSON.stringify(p.fund.moves)}`, `- bands: ${JSON.stringify(p.bands)}`, '');
}
writeFileSync(join(out, `examples-${family}.md`), `${md.join('\n')}\n`);

console.log(`${family} (${archetype}), night ${NIGHT}: ${STOCKS.length} stocks; loaded in ${loadedMs} ms, drawn in about ${summary.microsecondsEach} microseconds each, ${summary.bytesOfOne} bytes for one`);
console.log(`  states: ${JSON.stringify(states)}`);
console.log(`  no picture: ${JSON.stringify(Object.fromEntries(Object.entries(noPicture).map(([k, v]) => [k, v.length])))}`);
for (const [name, t] of Object.entries(patterns)) console.log(`  ${name}: ${t.stocks} stocks, ${t.averageHeld} of ${t.of} steps hold on average; by steps held ${JSON.stringify(t.byHeld)}; ${JSON.stringify(t.byState)}`);
console.log(`  restated across a split: ${restated.length} ${JSON.stringify(restated.map((r) => `${r.symbol} ${r.splits.map((s) => `${s.date} x${s.ratio}`).join('+')} ${r.state}`))}`);
console.log(`  compared: ${JSON.stringify(compared)}; apart: ${JSON.stringify(Object.fromEntries(Object.entries(apart).map(([k, v]) => [k, v.length])))}`);
for (const list of Object.values(apart)) for (const a of list.slice(0, 8)) console.log(`    ${a}`);
console.log(`  ${JSON.stringify({ ...same, bigMoves })}`);
console.log(`  the split check: ${splitCheck.agree} agree, ${splitCheck.differ.length} differ, too short for the check alone: ${splitCheck.onlyTheCheckIsShort.join(', ')}; on the "not trusted" list: ${listed.join(', ') || 'none'}`);
if (join7) console.log(`  the join: ${JSON.stringify(join7)}`);
console.log(`  controls: ${JSON.stringify(controls)}`);
console.log(`  holds: ${JSON.stringify(holds)}`);
process.exit(Object.values(holds).every(Boolean) ? 0 : 1);
