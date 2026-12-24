// scripts/experiments/setup-lab/parity.mjs
//
// The offline setup lab, THE PARITY CHECKS (the prompt's acceptance 1, 2 and 3): the lab's answers set beside the scan's
// kept rows and beside Astra's own card count, on the same saved prices. Nothing here judges a card: it only counts where
// two programs agree.
//
//   node scripts/experiments/setup-lab/parity.mjs scan  --input <snapshot.ndjson> --rows <rows.ndjson> --out <folder>
//   node scripts/experiments/setup-lab/parity.mjs astra --input <snapshot.ndjson> --out <folder> [--part k/n]
//   node scripts/experiments/setup-lab/parity.mjs astra-merge --out <folder>
//
// scan (acceptance 1 and 3). The measurement's row file is read line by line, for reading only. For every row:
//   the two Trend Follower cards   a card fires exactly where the row says `setup` with that pattern among those satisfied
//   the 17 readings                where the row and the lab both hold a value, the two are the same number and the same window
//   the independence mark          the Pullback and Resume card's mark against the scan's own, made again from the rows by
//                                  the scan's own caseOf (the measurement's case file holds endings and is never opened)
// astra (acceptance 2). Astra's evaluateCards is run, unchanged, on the same histories (card-coverage-count, its own
// readers, funds and ranks), and each card the form can express is set beside it for every stock and night. `--part k/n`
// takes every n-th stock, so the count can be split over several terminals; astra-merge adds the parts up.
//
// WHERE THE TWO PART, IT IS SAID BY NAME, never dropped: every difference is listed with both answers and its class.
//   lab_withholds_across_split   the lab could not judge because the card's window crosses a stored split (rules 4 and 5:
//                                raw prices, and a reading across a split is not known); Astra's reader restates the bars
//                                across it and judges. The split's date and ratio are given
//   float_tie                    two ranges equal as decimals that floating-point subtraction calls unequal: the lab
//                                compares exactly (rule 3), calculateNR7 subtracts in floating point. Both ranges are given
//   unexplained                  anything else

import { createReadStream, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { evaluateCards, idsFor } from '../card-coverage-count/cards.mjs';
import { checkedWindow, fundAt, ranksAt, readerAt } from '../card-coverage-count/windows.mjs';
import { LabError, ON, ON_PREFIX, RESULT, SPY, WHY } from './constants.mjs';
import { loadInput } from './input.mjs';
import { readingOf, SCAN_READINGS } from './readings.mjs';
import { OWN_PACKS, outsideInput, outsideRepository, readPacks } from './run.mjs';
import { CODE, runCards } from './runner.mjs';
import { ANSWERS, calculateNR7, caseOf, compareDecimal, MIN_COMPLETED_BARS, sectorFundOf, subtractDecimal, toDecimal } from './source.mjs';

const NAMES = Object.freeze(['no', 'fire', 'not_judged']);
const bump = (tally, key, by = 1) => { tally[key] = (tally[key] ?? 0) + by; };
const square = () => NAMES.map(() => NAMES.map(() => 0));
const named = (grid, rows, columns) => Object.fromEntries(NAMES.map((a, x) => [`${rows}_${a}`, Object.fromEntries(NAMES.map((b, y) => [`${columns}_${b}`, grid[x][y]]))]));

/** The pattern of the scan each Trend Follower card is set beside. */
export const TF_PATTERNS = Object.freeze({ 'tf1-breakout': 'breakout', 'tf1-pullback-resume': 'pullback_resume' });

/** What each card of Astra's count the form cannot express lacks: the one thing, in plain words. */
export const NOT_EXPRESSIBLE = Object.freeze({
  '9v': 'a swing rank among the game\'s own stocks only: the input has prices, not who is in the game',
  '12q': 'the quality score: the input has prices only',
  '12vq': 'the quality score: the input has prices only',
  '13q': 'the quality score: the input has prices only',
  '13vq': 'the quality score: the input has prices only',
  '15q': 'the quality score: the input has prices only',
  '15vq': 'the quality score: the input has prices only',
});

// ---------------------------------------------------------------- the scan's rows

/**
 * The lab's 17 readings for every stock and night, and why the card's own window could not be used, kept small: a number, the
 * two ends of its window and the index of its reason (0: it is known). A label is kept as its index among the labels met.
 */
function readingsOfLab(input, window) {
  const readings = SCAN_READINGS.map((id) => readingOf(id, id));
  const N = input.sessions.length;
  const size = input.stocks.length * N;
  const whys = [null];
  const whyAt = (why) => { if (!whys.includes(why)) whys.push(why); return whys.indexOf(why); };
  const kept = readings.map(() => ({ v: new Float64Array(size), lo: new Int16Array(size), hi: new Int16Array(size), why: new Uint8Array(size), labels: [] }));
  const refused = new Uint8Array(size);
  input.stocks.forEach((symbol, at) => {
    const stock = input.reader(symbol);
    for (let i = 0; i < N; i += 1) {
      const k = at * N + i;
      const why = stock.trust(i - window + 1, i);
      if (why) refused[k] = whyAt(why);
      readings.forEach((r, n) => {
        const cell = r.cell(input, stock, i);
        const t = kept[n];
        if (cell.why) { t.why[k] = whyAt(cell.why); return; }
        if (r.label && !t.labels.includes(cell.v)) t.labels.push(cell.v);
        t.v[k] = r.label ? t.labels.indexOf(cell.v) : cell.v;
        t.lo[k] = cell.lo;
        t.hi[k] = cell.hi;
      });
    }
    input.release(symbol);
  });
  if (whys.length > 255) throw new Error('setup-lab parity: more reasons than a byte holds');
  return { kept, refused, whys, labelled: readings.map((r) => r.label) };
}

/**
 * The scan's rows against the lab (see the header).
 * @param {{ input: object, rows: AsyncIterable<object>|Iterable<object>, packs?: string[], keep?: number }} a `rows`: the
 *   scan's rows, any order within a night, nights oldest first; `keep`: how many differences of a kind are listed in full
 */
export async function scanParity({ input, rows, packs = [OWN_PACKS[0]], keep = 200 }) {
  const { sessions, stocks } = input;
  const N = sessions.length;
  const cards = readPacks(packs).filter((c) => Object.hasOwn(TF_PATTERNS, c.id));
  const run = runCards(input, cards, { grid: true });
  const window = cards[0].sessions;
  const lab = readingsOfLab(input, window);
  const stockAt = new Map(stocks.map((s, n) => [s, n]));
  const nightAt = input.index;

  const patterns = cards.map((c) => ({ card: c.ref, pattern: TF_PATTERNS[c.id], table: square(), apart: {}, differences: [], count: 0 }));
  const readingTable = SCAN_READINGS.map((id) => ({ id, both: 0, equal: 0, sameWindow: 0, neither: 0, scanOnly: 0, labOnly: 0, scanOnlyRestated: 0, scanOnlyByLabWhy: {}, labOnlyByScanWhy: {}, different: [], differentCount: 0, windowDifferent: [], windowDifferentCount: 0 }));
  const judged = { rows: 0, unknownStock: 0, unknownNight: 0, scanNotJudged: {}, labWindow: {}, agree: 0, onlyScanRefuses: [], onlyLabRefuses: [] };
  const marks = { card: null, compared: 0, same: 0, differ: 0, scanCounts: 0, labCounts: 0, differences: [] };
  const priors = new Map();
  const pullback = cards.find((c) => TF_PATTERNS[c.id] === 'pullback_resume') ?? null;
  const labMarks = new Map();
  if (pullback) {
    marks.card = pullback.ref;
    for (const f of run.fires) if (f.card === pullback.id) labMarks.set(`${f.symbol}|${f.night}`, f.independence);
  }
  const seen = new Uint8Array(stocks.length * N);

  for await (const row of rows) {
    judged.rows += 1;
    const at = stockAt.get(row.symbol);
    const i = nightAt.get(row.session);
    if (at === undefined) { judged.unknownStock += 1; continue; }
    if (i === undefined) { judged.unknownNight += 1; continue; }
    const cellAt = at * N + i;
    seen[cellAt] = 1;

    // acceptance 1: the two patterns
    const setup = row.answer === ANSWERS.setup;
    cards.forEach((card, c) => {
      const p = patterns[c];
      const scan = row.answer === ANSWERS.notJudged ? 2 : setup && row.patternsSatisfied.includes(p.pattern) ? 1 : 0;
      const mine = run.grids[c][cellAt];
      p.table[mine][scan] += 1;
      // where the two answers part without either being a fire, both reasons are kept: "could not be judged" is never a "no"
      if (mine !== scan) {
        const answer = mine === CODE[RESULT.notJudged] ? card.judge(input, input.reader(row.symbol), i) : null;
        bump(p.apart, `lab ${NAMES[mine]}${answer ? ` (${answer.by}: ${answer.why})` : ''}; scan ${NAMES[scan]} (${row.answer}${row.why ? `, ${row.whyBy}: ${row.why}` : ''})`);
      }
      if ((mine === CODE[RESULT.fire]) !== (scan === 1)) {
        p.count += 1;
        if (p.differences.length < keep) p.differences.push({ symbol: row.symbol, night: row.session, lab: NAMES[mine], scan: NAMES[scan], scanAnswer: row.answer, scanWhy: row.why, scanPatterns: row.patternsSatisfied });
      }
    });

    // the window itself: where the scan could not judge, and where the lab's own window could not
    const labWhy = lab.whys[lab.refused[cellAt]];
    const scanRefuses = row.answer === ANSWERS.notJudged && row.whyBy !== 'evaluator';
    if (scanRefuses) bump(judged.scanNotJudged, `${row.whyBy}:${row.why}`);
    if (labWhy) bump(judged.labWindow, labWhy);
    if (scanRefuses === Boolean(labWhy)) judged.agree += 1;
    else if (scanRefuses && judged.onlyScanRefuses.length < keep) judged.onlyScanRefuses.push({ symbol: row.symbol, night: row.session, scanWhy: `${row.whyBy}:${row.why}` });
    else if (!scanRefuses && judged.onlyLabRefuses.length < keep) judged.onlyLabRefuses.push({ symbol: row.symbol, night: row.session, labWhy, scanAnswer: row.answer });

    // acceptance 3: the 17 readings
    SCAN_READINGS.forEach((id, n) => {
      const t = readingTable[n];
      const scan = row.readings[id];
      const mine = lab.kept[n];
      const scanHas = scan.value !== null;
      const labHas = mine.why[cellAt] === 0;
      if (scanHas && labHas) {
        const value = lab.labelled[n] ? mine.labels[mine.v[cellAt]] : mine.v[cellAt];
        const [from, to] = [sessions[mine.lo[cellAt]], sessions[mine.hi[cellAt]]];
        t.both += 1;
        if (scan.value === value) t.equal += 1;
        else { t.differentCount += 1; if (t.different.length < keep) t.different.push({ symbol: row.symbol, night: row.session, scan: scan.value, lab: value }); }
        if (scan.from === from && scan.to === to) t.sameWindow += 1;
        else { t.windowDifferentCount += 1; if (t.windowDifferent.length < keep) t.windowDifferent.push({ symbol: row.symbol, night: row.session, scan: [scan.from, scan.to], lab: [from, to] }); }
      } else if (scanHas) {
        t.scanOnly += 1;
        if (Array.isArray(scan.restated) && scan.restated.length > 0) t.scanOnlyRestated += 1;
        bump(t.scanOnlyByLabWhy, lab.whys[mine.why[cellAt]]);
      } else if (labHas) {
        t.labOnly += 1;
        bump(t.labOnlyByScanWhy, scan.why ?? 'none_given');
      } else t.neither += 1;
    });

    // the independence mark, by the scan's own caseOf on its own row
    if (pullback && setup) {
      const kase = caseOf({ row, prior: priors.get(row.symbol) ?? null });
      if (kase.independence.counts) priors.set(row.symbol, kase);
      if (row.patternsSatisfied.includes(TF_PATTERNS[pullback.id])) {
        const mark = labMarks.get(`${row.symbol}|${row.session}`) ?? null;
        marks.compared += 1;
        if (kase.independence.counts) marks.scanCounts += 1;
        if (mark?.counts) marks.labCounts += 1;
        if (mark && mark.counts === kase.independence.counts && mark.eligible === kase.independence.eligible) marks.same += 1;
        else { marks.differ += 1; if (marks.differences.length < keep) marks.differences.push({ symbol: row.symbol, night: row.session, scan: kase.independence, lab: mark }); }
      }
    }
  }

  let missing = 0;
  for (let k = 0; k < seen.length; k += 1) if (!seen[k]) missing += 1;
  return {
    lab: run.meta.lab,
    inputSha256: input.source?.sha256 ?? null,
    stockNights: stocks.length * N,
    rows: judged.rows,
    rowsOfAnUnknownStock: judged.unknownStock,
    rowsOfAnUnknownNight: judged.unknownNight,
    stockNightsWithNoRow: missing,
    patterns: patterns.map((p) => ({ card: p.card, pattern: p.pattern, differences: p.count, labFires: p.table[1].reduce((a, b) => a + b, 0), scanFires: p.table.reduce((a, r) => a + r[1], 0), table: named(p.table, 'lab', 'scan'), apartWithoutAFire: p.apart, listed: p.differences })),
    window: { sessions: window, agree: judged.agree, scanCouldNotJudge: judged.scanNotJudged, labWindowRefused: judged.labWindow, onlyScanRefuses: judged.onlyScanRefuses, onlyLabRefuses: judged.onlyLabRefuses },
    readings: readingTable,
    independence: marks,
  };
}

/** The rows of a row file, one at a time: the file is opened for reading and never held whole. */
export async function* rowsOfFile(file) {
  const lines = createInterface({ input: createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of lines) if (line !== '') yield JSON.parse(line);
}

// ---------------------------------------------------------------- Astra's count

/** Astra's own shape for the same histories (card-coverage-count/run.mjs builds it from the store; here from the input). */
export function astraDataOf(input) {
  return {
    sessions: input.sessions,
    stocks: input.stocks,
    game: [],
    sector: Object.fromEntries(input.stocks.map((s) => [s, sectorFundOf(s)])),
    funds: [...input.sectorFunds, ...(input.has(SPY) ? [SPY] : [])],
    nights: input.nights,
    history: Object.fromEntries(input.histories),
  };
}

const codeOf = (o) => (o.missing !== undefined ? 2 : o.fire ? 1 : 0);
const [NO, FIRE, NOT_JUDGED] = [0, 1, 2];
/** Whose prices a split refusal is about, by the reason the lab gave. */
const SPLIT_WHYS = Object.freeze({ [WHY.split]: ON.stock, [`${ON_PREFIX[ON.sectorFund]}${WHY.split}`]: ON.sectorFund, [`${ON_PREFIX[ON.spy]}${WHY.split}`]: ON.spy });
/** Astra's cards that ask for the narrowest range of seven sessions, ended the session before the night. */
const TIGHT_DAY_CARDS = Object.freeze(['3', '3v']);

/**
 * The tight-day test of Astra's cards 3 and 3v on the seven sessions ended the session before the night, both ways: by
 * the app's own function, which subtracts in floating point (the one Astra's count calls), and in exact decimals (the lab's
 * way). Null when the seven are not all held or the two ways agree; else both verdicts and the first pair of ranges the
 * two ways order differently.
 */
export function floatTieOf(stock, i) {
  for (let k = 1; k <= 7; k += 1) if (!stock.has(i - k)) return null;
  const bars = Array.from({ length: 7 }, (_, k) => stock.bar[i - 1 - k]);
  const float = calculateNR7(bars.map((b) => b.high), bars.map((b) => b.low)).nr7;
  const ranges = bars.map((b) => subtractDecimal(toDecimal(b.high), toDecimal(b.low)));
  const exact = ranges.slice(1).every((r) => compareDecimal(ranges[0], r) <= 0);
  if (float === exact) return null;
  const at = ranges.findIndex((r, k) => k > 0 && (bars[0].high - bars[0].low <= bars[k].high - bars[k].low) !== (compareDecimal(ranges[0], r) <= 0));
  return {
    exactSaysNarrowest: exact,
    floatSaysNarrowest: float,
    yesterday: [bars[0].high, bars[0].low],
    sessionsBefore: at + 1,
    other: [bars[at].high, bars[at].low],
    float: [bars[0].high - bars[0].low, bars[at].high - bars[at].low],
    exactlyEqual: compareDecimal(ranges[0], ranges[at]) === 0,
  };
}

/**
 * Why the lab and Astra's count differ on a card, a stock and a night, when the lab can show it to the digit; else
 * "unexplained". Two classes, each with what proves it:
 *   lab_withholds_across_split   the lab could not judge because a stored split sits inside a window (rules 4 and 5), Astra's
 *                                count fires, and Astra's own reader of that same symbol's window did restate a split: its
 *                                date and ratio are given. A split refusal with nothing restated stays unexplained.
 *   float_tie                    a tight-day card, one side fires and the other says no, and the tight-day test itself says
 *                                the same two things: narrowest in exact decimals and not by the app's floating-point
 *                                function where the lab fires, the other way round where Astra's count does.
 * @param {{ key: string, lab: number, astra: number, why: string|null, restated: Array<{date, ratio}>|null, astraWindow: string|null, whose: string|null, tie: object|null }} a
 */
export function classOf({ key, lab, astra, why, whose = null, restated = null, astraWindow = null, tie = null }) {
  if (lab === NOT_JUDGED && astra === FIRE && Object.hasOwn(SPLIT_WHYS, why ?? '')) {
    const detail = { whose, restated, astraWindow };
    return restated !== null && restated.length > 0 ? { kind: 'lab_withholds_across_split', detail } : { kind: 'unexplained', detail };
  }
  if (TIGHT_DAY_CARDS.includes(key) && tie !== null) {
    const labFiresAlone = lab === FIRE && astra === NO && tie.exactSaysNarrowest && !tie.floatSaysNarrowest;
    const astraFiresAlone = lab === NO && astra === FIRE && !tie.exactSaysNarrowest && tie.floatSaysNarrowest;
    if (labFiresAlone || astraFiresAlone) return { kind: 'float_tie', detail: tie };
  }
  return { kind: 'unexplained', detail: null };
}

/**
 * Astra's count against the lab's cards, for a part of the stocks.
 * @param {{ input: object, cards: object[], part?: [number, number], keep?: number }} a `cards`: lab cards that say which
 *   of Astra's cards they are (`source.key`); `part`: [k, n], every n-th stock starting at the k-th (1-based)
 */
export function astraParity({ input, cards, part = [1, 1], keep = 400 }) {
  const { sessions } = input;
  const N = sessions.length;
  const [k, n] = part;
  const stocks = input.stocks.filter((_, at) => at % n === k - 1);
  const mine = cards.filter((c) => typeof c.doc.source?.key === 'string');
  const run = runCards(input, mine, { rows: false, grid: true, stocks });
  const data = astraDataOf(input);
  const tables = mine.map((c) => ({ card: c.ref, key: c.doc.source.key, table: square(), byClass: {}, differences: 0, listed: [] }));
  const sizeOf = (card, age) => (card.used.some((u) => ['rsi', 'macd_hist'].includes(u.reading.id)) ? Math.max(card.sessions, age) : card.sessions);

  for (let i = 0; i < N; i += 1) {
    const day = sessions[i];
    const funds = {};
    for (const symbol of data.funds) {
      const ctx = readerAt(data, symbol, i);
      ctx.read(MIN_COMPLETED_BARS);
      funds[symbol] = fundAt(ctx);
    }
    const { bySymbol } = ranksAt(data, day, null);
    stocks.forEach((symbol, at) => {
      const ctx = readerAt(data, symbol, i);
      const { out } = evaluateCards(ctx, { spy: funds[SPY], fund: funds[data.sector[symbol]], rank: bySymbol[symbol], inGame: false });
      mine.forEach((card, c) => {
        const t = tables[c];
        const theirs = out[t.key];
        if (theirs === undefined) throw new Error(`setup-lab parity: Astra's count has no card ${t.key}`);
        const astra = codeOf(theirs);
        const lab = run.grids[c][at * N + i];
        t.table[lab][astra] += 1;
        if ((lab === 1) === (astra === 1)) return;
        t.differences += 1;
        const stock = input.reader(symbol);
        const answer = card.judge(input, stock, i);
        const why = answer.why ?? null;
        const seen = { whose: null, restated: null, astraWindow: null };
        if (answer.result === RESULT.notJudged && Object.hasOwn(SPLIT_WHYS, why ?? '')) {
          // Astra's own reader of the window the refusal is about: the stock's, or its sector fund's or SPY's (read 55 sessions deep)
          const on = SPLIT_WHYS[why];
          seen.whose = on === ON.stock ? symbol : on === ON.spy ? SPY : data.sector[symbol];
          const w = checkedWindow(data.history[seen.whose], day, on === ON.stock ? sizeOf(card, ctx.age) : MIN_COMPLETED_BARS, data.nights);
          seen.restated = w.ok ? w.restated.map(({ date, ratio }) => ({ date, ratio })) : null;
          seen.astraWindow = w.ok ? (w.restated.length > 0 ? 'restated' : 'nothing_restated') : w.reason;
        }
        const { kind, detail } = classOf({ key: t.key, lab, astra, why, ...seen, tie: TIGHT_DAY_CARDS.includes(t.key) ? floatTieOf(stock, i) : null });
        bump(t.byClass, kind);
        if (t.listed.length < keep || kind === 'unexplained') t.listed.push({ symbol, night: day, lab: NAMES[lab], labWhy: answer.why ?? null, labBy: answer.by ?? null, astra: NAMES[astra], astraMissing: theirs.missing ?? null, class: kind, detail });
      });
    });
  }
  return {
    lab: run.meta.lab,
    inputSha256: input.source?.sha256 ?? null,
    part: `${k}/${n}`,
    stocks: stocks.length,
    stockNights: stocks.length * N,
    cards: tables.map((t) => ({ ...t, labFires: t.table[1].reduce((a, b) => a + b, 0), astraFires: t.table.reduce((a, r) => a + r[1], 0) })),
  };
}

/** The parts of one count, added up. */
export function mergeAstra(parts) {
  const first = parts[0];
  // the parts are one count cut k/n: every k from 1 to n, once each
  const [, n] = first.part.split('/').map(Number);
  const got = parts.map((p) => p.part).sort();
  const want = Array.from({ length: n }, (_, k) => `${k + 1}/${n}`).sort();
  if (got.length !== want.length || got.some((p, k) => p !== want[k])) throw new LabError(`the parts are ${got.join(', ')}: a count cut in ${n} needs each of 1/${n} to ${n}/${n} once`);
  const cards = first.cards.map((c) => ({ card: c.card, key: c.key, table: square(), byClass: {}, differences: 0, listed: [], labFires: 0, astraFires: 0 }));
  for (const p of parts) {
    if (p.inputSha256 !== first.inputSha256 || p.lab !== first.lab) throw new LabError('the parts are of different inputs or lab versions');
    p.cards.forEach((c, n) => {
      const t = cards[n];
      if (t.card !== c.card) throw new LabError('the parts are of different cards');
      c.table.forEach((r, x) => r.forEach((v, y) => { t.table[x][y] += v; }));
      for (const [kind, v] of Object.entries(c.byClass)) bump(t.byClass, kind, v);
      t.differences += c.differences;
      t.labFires += c.labFires;
      t.astraFires += c.astraFires;
      t.listed.push(...c.listed);
    });
  }
  const keys = new Set(cards.map((c) => c.key));
  return {
    lab: first.lab,
    inputSha256: first.inputSha256,
    parts: parts.map((p) => p.part).sort(),
    stocks: parts.reduce((a, p) => a + p.stocks, 0),
    stockNights: parts.reduce((a, p) => a + p.stockNights, 0),
    expressed: cards.length,
    // where neither side fires and the two still say different things: counted, so nothing sits unseen in the tables
    apartWithoutAFire: {
      labCouldNotJudgeAstraSaysNo: cards.reduce((a, c) => a + c.table[NOT_JUDGED][NO], 0),
      labSaysNoAstraCouldNotJudge: cards.reduce((a, c) => a + c.table[NO][NOT_JUDGED], 0),
    },
    notExpressed: idsFor(true).filter((id) => !keys.has(id)).map((id) => ({ key: id, lacks: NOT_EXPRESSIBLE[id] ?? 'not said' })),
    cards: cards.map((c) => ({ ...c, table: named(c.table, 'lab', 'astra'), listed: c.listed.sort((a, b) => (a.night < b.night ? -1 : a.night > b.night ? 1 : a.symbol < b.symbol ? -1 : 1)) })),
  };
}

// ---------------------------------------------------------------- from a terminal

function optionsOf(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || argv[i + 1] === undefined) throw new LabError(`"${argv[i]}" needs to be an option with a value: --input, --rows, --out, --part`);
    o[argv[i].slice(2)] = argv[i + 1];
  }
  return o;
}

export async function main([command, ...rest], say = console.log) {
  const o = optionsOf(rest);
  if (!o.out) throw new LabError('give --out <a folder for the parity files>');
  for (const near of [o.input, o.rows]) if (near && !outsideInput(o.out, near)) throw new LabError(`--out ${o.out} is beside the measurement's files: choose a folder of the lab's own`);
  if (!outsideRepository(o.out)) throw new LabError(`--out ${o.out} is inside the repository: the parity files are written outside it`);
  mkdirSync(o.out, { recursive: true });
  const write = (name, value) => writeFileSync(path.join(o.out, name), `${JSON.stringify(value, null, 1)}\n`);
  if (command === 'scan') {
    if (!o.input || !o.rows) throw new LabError('scan needs --input <the saved prices> and --rows <the scan\'s row file>');
    const result = await scanParity({ input: await loadInput(o.input), rows: rowsOfFile(o.rows) });
    write('scan-parity.json', result);
    say(`${result.rows} rows for ${result.stockNights} stock-nights; ${result.stockNightsWithNoRow} stock-nights have no row. Pattern differences: ${result.patterns.map((p) => `${p.pattern} ${p.differences}`).join(', ')}. Readings that differ: ${result.readings.reduce((a, r) => a + r.differentCount, 0)}.`);
  } else if (command === 'astra') {
    if (!o.input) throw new LabError('astra needs --input <the saved prices>');
    const part = (o.part ?? '1/1').split('/').map(Number);
    if (part.length !== 2 || !part.every(Number.isInteger) || part[0] < 1 || part[0] > part[1]) throw new LabError(`--part is ${o.part}: write k/n, like 2/6`);
    const result = astraParity({ input: await loadInput(o.input), cards: readPacks([OWN_PACKS[1]]), part });
    write(`astra-part-${part[0]}-of-${part[1]}.json`, result);
    say(`Part ${result.part}: ${result.stocks} stocks. Fire differences: ${result.cards.reduce((a, c) => a + c.differences, 0)}.`);
  } else if (command === 'astra-merge') {
    const parts = readdirSync(o.out).filter((f) => /^astra-part-\d+-of-\d+\.json$/.test(f)).sort().map((f) => JSON.parse(readFileSync(path.join(o.out, f), 'utf8')));
    if (parts.length === 0) throw new LabError(`no astra-part-…json in ${o.out}`);
    const result = mergeAstra(parts);
    write('astra-parity.json', result);
    say(`${parts.length} parts, ${result.stocks} stocks. Fire differences: ${result.cards.reduce((a, c) => a + c.differences, 0)}, by class: ${JSON.stringify(result.cards.reduce((a, c) => { for (const [kind, v] of Object.entries(c.byClass)) bump(a, kind, v); return a; }, {}))}. Neither fires, and they differ: ${JSON.stringify(result.apartWithoutAFire)}.`);
  } else throw new LabError(`"${command}" is not a parity check: scan, astra, astra-merge`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((e) => {
    console.error(e instanceof LabError ? e.message : e);
    process.exitCode = 1;
  });
}
