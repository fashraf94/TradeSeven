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
//   4  the drawn numbers worked out a second time by this file's own plain arithmetic on the raw bars, its own restating of
//      a split included: both averages of every drawn day, the prior high and low and their days, the closes under the
//      50-day, the three-session low and its day, the fund's closes and both moves
//   5  every number in every step's sentence, read off the sentence, against the row; whether every judged step holds,
//      against this file's own comparison of the row's numbers; and the stop and target drawn, against the row's
//   6  the split answers: the one stored check against all 109 nights' own answers, for every stock and fund, the reasons too
//   7  the join (the Diversifier), made by the archetype read's own coverOf from made-up plans: no other plan, one on another
//      stock of its sector, one on the same stock, one whose stock has no row. Each is asked as a followed plan and as a form
//      not followed yet, and each answer is held to what this file says it must be. (The database reads round the join are
//      not made here: steps.test.js holds them.)
//   8  sameness: made twice, and with the bars and every list in the opposite order, byte for byte
//   Controls: a wrong number planted in each comparison must be found.
// It ends with exit code 1 when 3, 4, 5, 6, 7, 8 or a control does not hold.

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { performance } from 'node:perf_hooks';
import { FAMILIES } from '../../../api/_utils/archetypeRead/families.js';
import { coverOf, coverStocksOf, planReadOf } from '../../../api/_utils/archetypeRead/read.js';
import { PLAN_SCHEMA_ID } from '../../../api/_utils/ideaPlans/model.js';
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
  tf1: (p) => ({ 'tf1/close': p.candles.days.at(-1).close, 'tf1/volume': p.candles.days.at(-1).volume, 'tf1/sma20': p.averages.at(-1).sma20, 'tf1/sma50': p.averages.at(-1).sma50, 'tf1/sma50_5ago': p.averages.at(-6).sma50, 'tf1/high20_prior': p.levels.high20.value, 'tf1/low20_prior': p.levels.low20.value, 'tf1/extension_guard': p.levels.extensionLimit.value, 'tf1/low3_min': p.counts.low3.value }),
  dv1: (p) => ({ 'dv1/close': p.candles.days.at(-1).close, 'dv1/sma50': p.averages.at(-1).sma50, 'dv1/close_prior': p.candles.days.at(-2).close, 'dv1/sma50_prior': p.averages.at(-2).sma50, 'dv1/high20_prior': p.levels.high20.value, 'dv1/move20': p.fund.moves.stock?.value ?? null, 'dv1/fund_move20': p.fund.moves.fund?.value ?? null, 'dv1/close_20ago': p.candles.days.at(-21).close, 'dv1/fund_close': p.fund.closes.at(-1)?.close ?? null, 'dv1/fund_close_20ago': p.fund.base?.close ?? null }),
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

const marksFrom = marksSourceOf({ plan: {} });
const doorOf = (symbol) => ({ state: 'computed', night: NIGHT, row: rows.get(symbol) ?? null });
/** What the reader hands the archetype's read: a followed plan, or a finished form not followed yet (planPicture/reader.js). */
const ASKED = 'practice';
const PLAN_ASKED = (symbol) => ({ schema: PLAN_SCHEMA_ID, planId: ASKED, userId: 'player', status: 'following', choice: { symbol }, research: null });
const FORM_ASKED = (symbol) => ({ ...PLAN_ASKED(symbol), status: null });
const following = (planId, symbol) => ({ planId, symbol, status: 'following' });
/** One stock's picture, from the same things the reader gathers. `others`: the player's other followed plans. `turned`: every list handed in the opposite order. */
function pictureFor(symbol, { others = [], form = false, turned = false } = {}) {
  const door = doorOf(symbol);
  const plan = form ? FORM_ASKED(symbol) : PLAN_ASKED(symbol);
  const plans = form ? others : [following(ASKED, symbol), ...others]; // a followed plan is among the player's plans; a form is not
  const cover = FAMILIES[family].needsCover ? coverOf({ plan, plans, doors: new Map(coverStocksOf({ plan, plans }).map((s) => [s, doorOf(s)])) }) : null;
  const read = planReadOf({ archetype, plan, doors: new Map([[symbol, door]]), cover });
  const fundSymbol = read.stocks[0].sectorFund;
  const handed = (s) => { const h = histories.get(s); return turned ? historyOf({ symbol: s, bars: [...h.byDate.values()].reverse(), splits: [...h.exact.values()].reverse() }) : h; };
  return pictureOf({
    read: turned ? { ...read, stocks: [{ ...read.stocks[0], checks: [...read.stocks[0].checks].reverse() }] } : read, door, marksFrom,
    stock: { history: handed(symbol), facts: factsOf.get(symbol) ?? null },
    fund: { symbol: fundSymbol, history: fundSymbol === null ? null : handed(fundSymbol), facts: fundSymbol === null ? null : factsOf.get(fundSymbol) ?? null },
    cases: { night: NIGHT, open: [], notFollowed: [], finished: [] },
  });
}

/** The day a step's sentence names, by its placeholder, and that day as the page writes one: "Mon Dec 21". */
const DAY_OF = Object.freeze({ low3_day: (p) => p.counts.low3.day, day: (p) => p.night, prev_day: (p) => p.candles.days.at(-2).date });
const weekday = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).replace(',', '');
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
      if (Object.hasOwn(DAY_OF, name)) { if (value !== DAY_OF[name](p) || text !== weekday(value)) apart.push(`${name}: ${value} ${text}`); continue; }
      if (name === 'volume_floor') { if (text !== '1.5') apart.push(`${name}: ${text}`); continue; }
      if (name === 'volume_multiple') {
        // cut to one decimal: tenths <= 10 * volume / usual < tenths + 1
        const [volume, usual] = [row.readings['tf1/volume'].value, row.readings['tf1/volume_avg20_prior'].value];
        const tenths = Math.round(Number(text) * 10);
        if (!/^\d+\.\d$/.test(text) || !(tenths * usual <= 10 * volume && 10 * volume < (tenths + 1) * usual)) apart.push(`${name}: ${text} for ${volume / usual}`);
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

/** Whether each stored check holds, by this run's own comparison of the row's numbers (the lines file's words for each). */
const TRUTH = Object.freeze({
  regime_stack: (r) => r('tf1/sma20') > r('tf1/sma50'), slow_rising: (r) => r('tf1/sma50') > r('tf1/sma50_5ago'), pullback_touch: (r) => r('tf1/low3_min') <= r('tf1/sma20'),
  pullback_close: (r) => r('tf1/close') > r('tf1/sma20'), breakout_close: (r) => r('tf1/close') >= r('tf1/high20_prior'), breakout_volume: (r) => r('tf1/volume') >= r('tf1/volume_floor'),
  extension: (r) => r('tf1/close') <= r('tf1/extension_guard'),
  prior_close_at_or_under_average: (r) => r('dv1/close_prior') <= r('dv1/sma50_prior'), ahead_of_sector_fund: (r) => r('dv1/move20') > r('dv1/fund_move20'), close_above_average: (r) => r('dv1/close') > r('dv1/sma50'),
});
/** Each step's verdict, what follows one that does not hold, and the stop and target drawn. */
function verdictsApart(p, row) {
  const apart = [];
  let before = true;
  for (const s of p.steps.slice(0, -1)) {
    if (!before) { if (s.holds !== null || s.line !== 'Comes after the step before it.') apart.push(`step ${s.number} is judged after one that does not hold`); continue; }
    // the sector step has no check on the row: with no other plan it holds
    const holds = s.check === 'cover' ? true : Object.hasOwn(TRUTH, s.check) ? TRUTH[s.check]((name) => row.readings[name].value) : undefined;
    if (s.holds !== holds) apart.push(`step ${s.number} (${s.check}) says ${s.holds}, the row's numbers ${holds}`);
    before = s.holds === true;
  }
  const set = before && p.pattern !== null && p.pattern !== 'breakout' ? row.levels : null;
  if (p.levels.stop.value !== (set?.stop ?? null) || p.levels.target.value !== (set?.target ?? null)) apart.push(`stop ${p.levels.stop.value} and target ${p.levels.target.value} against ${JSON.stringify(set)}`);
  if (p.pattern !== null && (p.steps.at(-1).holds === true) !== (set !== null)) apart.push('the last step');
  return apart;
}

/** One stored bar as this run restates it: over the ratio of every stored split dated after it. */
function barOn(symbol, date) {
  const { byDate, exact } = histories.get(symbol);
  const by = [...exact.values()].filter((s) => s.date > date && s.date <= NIGHT).reduce((x, s) => x * s.ratio, 1);
  const b = byDate.get(date);
  return { open: b.open / by, high: b.high / by, low: b.low / by, close: b.close / by, volume: b.volume * by };
}
/** The drawn numbers again, by plain arithmetic on the raw bars. */
function drawnApart(p, symbol) {
  const days = sessionsBack(NIGHT, BACK);
  const bars = days.map((d) => barOn(symbol, d)); // newest first
  const mean = (i, n) => { let s = 0; for (let k = i; k < i + n; k += 1) s += bars[k].close; return s / n; };
  const apart = [];
  const say = (what, a, b) => { if (!near(a, b)) apart.push(`${what}: ${a} against ${b}`); };
  if (p.candles.days.length !== DAYS || p.averages.length !== DAYS) apart.push('not 60 days');
  p.candles.days.forEach((c, j) => { const i = DAYS - 1 - j; if (c.date !== days[i] || ['open', 'high', 'low', 'close', 'volume'].some((k) => !near(c[k], bars[i][k]))) apart.push(`candle ${c.date}`); });
  p.averages.forEach((a, j) => { const i = DAYS - 1 - j; if (a.date !== days[i]) apart.push(`average's day ${a.date}`); for (const n of [20, 50]) if (!nearAverage(a[`sma${n}`], mean(i, n))) apart.push(`sma${n} ${a.date}: ${a[`sma${n}`]} against ${mean(i, n)}`); });
  const prior = bars.slice(1, 21).map((b, k) => ({ ...b, date: days[k + 1] }));
  const [high, low] = [Math.max(...prior.map((b) => b.high)), Math.min(...prior.map((b) => b.low))];
  if (!near(p.levels.high20.value, high) || !prior.some((b) => b.date === p.levels.high20.day && near(b.high, high))) apart.push('the prior high');
  if (!near(p.levels.low20.value, low) || !prior.some((b) => b.date === p.levels.low20.day && near(b.low, low))) apart.push('the prior low');
  // a close within the average's last written decimal may fall either side by plain arithmetic: such a day counts as either
  const all = Array.from({ length: DAYS }, (_, i) => [bars[i].close, mean(i, 50)]);
  const at = all.filter(([c, m]) => nearAverage(c, m)).length;
  const under = all.filter(([c, m]) => c < m && !nearAverage(c, m)).length;
  const shown = p.counts.closesUnderSma50.count;
  if (shown < under || shown > under + at) apart.push(`closes under the 50-day: ${shown} against ${under}`);
  const l3 = Math.min(bars[0].low, bars[1].low, bars[2].low);
  const splitAfter = (s, date) => [...histories.get(s).exact.values()].some((x) => x.date > date && x.date <= NIGHT);
  if (splitAfter(symbol, days[2])) { if (p.counts.low3.value !== null || p.counts.low3.day !== null) apart.push('the three-session low is said across a split'); }
  else if (!near(p.counts.low3.value, l3) || p.counts.low3.day !== days[[0, 1, 2].find((i) => near(bars[i].low, l3))]) apart.push('the three-session low');
  if (p.candles.restated !== splitAfter(symbol, days.at(-1))) apart.push(`said to be restated: ${p.candles.restated}`);
  if (p.fund.why === null) {
    p.fund.closes.forEach((c, j) => { if (c.date !== days[19 - j] || !near(c.close, barOn(p.fund.symbol, c.date).close)) apart.push(`the fund's close ${c.date}`); });
    if (splitAfter(symbol, days[20]) || splitAfter(p.fund.symbol, days[20])) { if (p.fund.moves.stock !== null || p.fund.moves.fund !== null) apart.push('the moves are said across a split'); }
    else {
      say('the stock\'s move', p.fund.moves.stock.value, bars[0].close / bars[20].close - 1);
      say('the fund\'s move', p.fund.moves.fund.value, barOn(p.fund.symbol, days[0]).close / barOn(p.fund.symbol, days[20]).close - 1);
    }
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
const apart = { row: [], drawn: [], numbers: [], verdicts: [], through: [] };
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
  compared.drawn += 1;
  for (const a of drawnApart(p, symbol)) apart.drawn.push(`${symbol} ${a}`);
  for (const a of numbersApart(p, row)) apart.numbers.push(`${symbol} ${a}`);
  for (const a of verdictsApart(p, row)) apart.verdicts.push(`${symbol} ${a}`);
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
const SAME = (w, f) => w.reason === f.reason && JSON.stringify((w.dates ?? []).filter((d) => d > w.window?.from)) === JSON.stringify((f.dates ?? []).filter((d) => d > w.window?.from));
const splitCheck = { agree: 0, onlyTheCheckIsShort: [], differ: [] };
for (const s of [...STOCKS, ...FUNDS]) {
  const w = windowOf(histories.get(s), NIGHT, BACK, nights);
  const f = factsOf.get(s).facts.unusualMove;
  if (w.ok === f.ok) { if (w.ok ? JSON.stringify(w.restated) === JSON.stringify(f.restated.filter((r) => r.date > w.sessions.at(-1))) : SAME(w, f)) splitCheck.agree += 1; else splitCheck.differ.push(s); }
  else if (w.ok && f.reason === 'too_few_sessions') splitCheck.onlyTheCheckIsShort.push(`${s} (${f.available})`);
  else splitCheck.differ.push(s);
}
const listed = STOCKS.filter((s) => notTrustedIn(s, sessionsBack(NIGHT, BACK).at(-1), NIGHT));

// 7: the join
let join7 = null;
if (FAMILIES[family].needsCover) {
  const NOT_SET = [null, 'Not set.'];
  const NOT_KNOWN = [null, `Not known for ${weekday(NIGHT)}. The sector of another plan you follow could not be read.`];
  const alike = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  /** What the last two steps and the state must be, by this file's own words. */
  const must = {
    notCovered: (x, name, row) => x.state === 'found' && x.through === 5 && x.steps[3].holds === true && x.steps[3].line === `Your plans do not cover ${name}.` && x.steps[4].holds === (row.levels !== null) && numbersApart(x, row).length === 0 && verdictsApart(x, row).length === 0,
    covered: (x, name) => x.state === 'nothing_yet' && x.through === 4 && alike(lastTwo(x), [[false, `Your plans already cover ${name}.`], NOT_SET]),
    notKnown: (x) => x.state === 'not_judged' && x.through === 4 && x.steps[3].why === 'cover_not_known' && alike(lastTwo(x), [NOT_KNOWN, NOT_SET]),
  };
  const lastTwo = (x) => x.steps.slice(-2).map((s) => [s.holds, s.line]);
  const ways = { noOtherPlan: 'notCovered', anotherStockOfItsSector: 'covered', theSameStock: 'covered', aStockWithNoRow: 'notKnown' };
  const oldLine = (x) => { const y = structuredClone(x); y.steps[3].line = 'Not known until you follow this plan.'; return y; };
  join7 = { found: 0, asAPlan: Object.fromEntries(Object.keys(ways).map((w) => [w, 0])), asAForm: Object.fromEntries(Object.keys(ways).map((w) => [w, 0])), others: 0, theJoinLeftOutIsTold: 0, anotherLineIsTold: 0 };
  for (const [symbol, p] of pictures) {
    if (p.state !== 'found') continue;
    join7.found += 1;
    const row = rows.get(symbol);
    const name = STOCK_UNIVERSE[row.sectorId].name;
    const sameSector = STOCKS.find((s) => s !== symbol && rows.get(s).sectorFund === row.sectorFund);
    const others = { noOtherPlan: [], anotherStockOfItsSector: [following('other', sameSector)], theSameStock: [following('other', symbol)], aStockWithNoRow: [following('other', 'NOROW')] };
    for (const [as, form] of [['asAPlan', false], ['asAForm', true]]) {
      for (const [way, want] of Object.entries(ways)) {
        const x = pictureFor(symbol, { others: others[way], form });
        if (must[want](x, name, row)) join7[as][way] += 1;
        if (!alike(x.steps.slice(0, 3), p.steps.slice(0, 3)) || (want !== 'notCovered' && (x.levels.stop.value !== null || x.levels.target.value !== null))) join7.others += 1;
      }
    }
    // the controls: a form whose join was left out is not taken for one that is covered, or for one not known; nor is a
    // sector step with the old sentence taken for any of the three
    const without = pictureFor(symbol, { form: true });
    if (!must.covered(without, name) && !must.notKnown(without)) join7.theJoinLeftOutIsTold += 1;
    if (Object.entries(ways).every(([way, want]) => !must[want](oldLine(pictureFor(symbol, { others: others[way], form: true })), name, row))) join7.anotherLineIsTold += 1;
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
  aVerdictTurned: verdictsApart(planted((p) => { p.steps[0].holds = !p.steps[0].holds; }), target).length > 0 && verdictsApart(plain, target).length === 0,
  theStopMoved: verdictsApart(planted((p) => { p.levels.stop.value = 1; }), target).length > 0,
  aRestatedCandleLeftRaw: restated.length > 0 && drawnApart((() => { const q = structuredClone(pictures.get(restated[0].symbol)); q.candles.days[0].close *= restated[0].splits[0].ratio; return q; })(), restated[0].symbol).length === 1,
  aSplitReasonTold: !SAME({ reason: 'gap_in_window' }, { reason: 'split_in_window' }) && SAME({ reason: 'gap_in_window' }, { reason: 'gap_in_window' }),
  samenessTellsApart: digestOf(swapped) !== digest,
};

const holds = {
  noDrawnLineDiffersFromTheRow: apart.row.length === 0 && !noPicture.differs_from_the_row, noRowIsNotUnderstood: !noPicture.row_not_understood, theDrawnNumbersWorkOutAgain: apart.drawn.length === 0,
  everyNumberIsTheRows: apart.numbers.length === 0, everyVerdictIsTheRowsNumbers: apart.verdicts.length === 0, thePatternPlaysToItsFirstStepNotHolding: apart.through.length === 0, theSplitCheckAgrees: splitCheck.differ.length === 0,
  theJoin: join7 === null || (join7.found > 0 && join7.others === 0 && [...Object.values(join7.asAPlan), ...Object.values(join7.asAForm), join7.theJoinLeftOutIsTold, join7.anotherLineIsTold].every((n) => n === join7.found)),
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
