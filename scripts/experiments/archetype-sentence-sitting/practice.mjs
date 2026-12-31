// scripts/experiments/archetype-sentence-sitting/practice.mjs
//
// Beta task 6.1, session 2: PRACTICE ROWS, MADE AND TAKEN BY RULE. Practice exists to get refusals low before a pack is
// spent. It never sees a pack and never opens a stored rows file.
//
// THE WALL, in code:
//   1  practice takes ONE night and no argument changes it: the saved prices' last night, the scan's own constant
//   2  it refuses unless that night is after the exam window's last night
//   3  the saved prices are pinned by SHA-256 (pins.mjs SNAPSHOT): any other file is refused before a line of it is parsed
//   4  the file's own reader refuses a file not read through that night, and one that holds anything dated later
//      (scripts/experiments/setup-scan-2026/offline.mjs)
//   5  practice refuses a file named `cases.*`
//
// THE ROWS ARE MADE, NOT READ: for each listed stock the night's row is made by the scan's own plan of a night, for each
// family, as the read's practice run made them (scripts/experiments/archetype-read-practice/practice.mjs).
//
// TAKEN BY RULE, never by hand: every stock's packet is built, the packets are grouped by code's line code, each group is
// put in the order of a hash of the family, the night and the stock, and three are taken (or the round's own count, below).
// The next round takes the ones after them, so no round tunes on the last round's rows. The plan's two dates are set by the
// same hash. `D3` is reached as the read's practice reached it: a found row read with its own sector covered; its group has
// an order of its own.
//
// NO STOCK TWICE (the plan thread, 28 Dec 2026): within a family no stock is taken a second time, over all rounds and all
// line codes. A found row stands in two groups, its own and `D3`'s, so the groups' order alone does not hold that. The
// rounds are DEALT from round 1 on, and each passes over every stock the rounds before it took (dealtOf below). How many
// rounds the pin table holds is not asked anywhere in this file, so a longer table changes no round that has run.
//
// A ROUND MAY ASK FOR COUNTS OF ITS OWN (the plan thread, 30 Dec 2026): round 4 takes the Trend Follower's rows alone, and of
// each line code the number pins.mjs PRACTICE_ROWS names. The rule of the deal is the same one: the rounds before it are dealt
// first, each with its own counts, and no stock of theirs comes back. A group that cannot give its count is said to be short,
// and the runner then refuses the round. A round that is not in that table takes three a line code, as before.
//
// `T9` and `D8` have no row on the practice night. Each round of both families also calls the two made-up fixture packets for
// them (session 1's own made-up rows), counted apart from the round's rates.

import { createHash } from 'node:crypto';
import { CODES, EXAMINED_FAMILIES, ISO_DAY, REFUSALS, isObject } from '../../../api/_utils/archetypeSentence/model.js';
import { packetOf } from '../../../api/_utils/archetypeSentence/packet.js';
import { MADE_UP_ROWS, inputFor } from '../../../api/_utils/archetypeSentence/__fixtures__/rows.js';
import { EXAM_LAST_NIGHT, PRACTICE_ROWS } from './pins.mjs';

/** How many rows a line code gets in one round, unless the round has counts of its own (rowsAskedOf). */
export const ROWS_A_CODE = 3;
/** How many rows one round asks of each line code of a family: its own counts where the pin table has them, and there a code or a family it does not name gives none; else three. */
export function rowsAskedOf(family, round) {
  const own = Object.hasOwn(PRACTICE_ROWS, round) ? PRACTICE_ROWS[round] : null;
  return Object.fromEntries(Object.keys(CODES[family]).map((code) => [code, own === null ? ROWS_A_CODE : own[family]?.[code] ?? 0]));
}
/**
 * ROUND 1 AS IT RAN (28 Dec 2026). The table held two rounds that day, and the covered group left out every stock that
 * either of the two would take under its own line code: the first six of each group. That is a fact of a round that has
 * run, so it is written here as a number of its own and never worked out from the table.
 */
export const LEFT_OUT_OF_ROUND_1 = 6;
/** The line codes no row of the practice night reaches: called on a made-up fixture packet instead. */
export const FIXTURE_CODES = Object.freeze({ tf1: 'T9', dv1: 'D8' });
/** The code a found Diversifier's row reads as when its own sector is covered. */
export const COVERED_CODE = 'D3';
/** A row with no night or no stock has no dates to hash and no packet: counted under this, never thrown on. */
export const ROW_WITHOUT_A_NIGHT = 'row_without_a_night';
/** A row's stamp, fixed so two runs make the same rows; no read uses it. */
const COMPUTED_AT = '2026-12-27T00:00:00.000Z';

/** Why practice may not run on a night, or null: the night must be a day after the exam window. */
export function nightRefusalOf(night, lastExamNight = EXAM_LAST_NIGHT) {
  if (typeof night !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(night)) return 'practice has no night';
  return night > lastExamNight ? null : `practice is refused on ${night}: a night on or before ${lastExamNight} is the exam's`;
}

const hashOf = (...parts) => createHash('sha256').update(parts.join('|'), 'utf8').digest('hex');
const two = (n) => String(n).padStart(2, '0');
/** A calendar day `days` after `date`, in whole numbers: no clock of the machine's is asked. */
function dayAfter(date, days) {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${String(t.getUTCFullYear()).padStart(4, '0')}-${two(t.getUTCMonth() + 1)}-${two(t.getUTCDate())}`;
}
/** How far after the night a practice plan's next check is, in days: five choices, and none. Taken by the hash. */
export const NEXT_CHECK_DAYS = Object.freeze([3, 4, 11, 18, 26, null]);
/** How far before the night a practice plan was followed, in days: 1 to 28. Taken by the hash. */
export const FOLLOWED_DAYS_MAX = 28;

/** A practice plan's two dates for one stock, by the hash of the family, the night and the stock. */
export function planDatesOf(family, night, symbol) {
  const h = hashOf('dates', family, night, symbol);
  const next = NEXT_CHECK_DAYS[parseInt(h.slice(0, 8), 16) % NEXT_CHECK_DAYS.length];
  return { followedDay: dayAfter(night, -(1 + (parseInt(h.slice(8, 16), 16) % FOLLOWED_DAYS_MAX))), nextCheckDate: next === null ? null : dayAfter(night, next) };
}

const NOTHING_COVERED = () => ({ funds: [], unknown: [] });
/**
 * Every row of one family as a case-to-be, grouped by the line code its packet reads as. A row that takes no sentence
 * (the read does not judge it) is counted and left out; any other refusal is counted by its code.
 * @returns {{ groups: Record<string, object[]>, noSentence: number, refused: Record<string, number> }}
 *   each entry of a group: `{ family, row, cover, plan, code, order }`
 */
export function groupsOf(family, rows) {
  const groups = Object.fromEntries(Object.keys(CODES[family]).map((code) => [code, []]));
  const refused = {};
  let noSentence = 0;
  for (const row of rows) {
    if (!isObject(row) || typeof row.session !== 'string' || !ISO_DAY.test(row.session) || typeof row.symbol !== 'string' || row.symbol === '') { refused[ROW_WITHOUT_A_NIGHT] = (refused[ROW_WITHOUT_A_NIGHT] ?? 0) + 1; continue; }
    const plan = planDatesOf(family, row.session, row.symbol);
    const cover = family === 'dv1' ? NOTHING_COVERED() : null;
    const built = packetOf({ family, row, cover, plan });
    if (!built.ok) {
      if (built.refused === REFUSALS.noSentence) noSentence += 1; else refused[built.refused] = (refused[built.refused] ?? 0) + 1;
      continue;
    }
    const code = built.packet.read.code;
    groups[code].push({ family, row, cover, plan, code, order: hashOf(family, row.session, row.symbol) });
    // a found Diversifier's row, read again with its own sector covered
    if (family === 'dv1' && built.packet.read.answer === 'found' && typeof row.sectorFund === 'string' && row.sectorFund.length > 0) {
      const covered = { funds: [row.sectorFund], unknown: [] };
      const again = packetOf({ family, row, cover: covered, plan });
      if (again.ok && again.packet.read.code === COVERED_CODE) groups[COVERED_CODE].push({ family, row, cover: covered, plan, code: COVERED_CODE, order: hashOf('covered', family, row.session, row.symbol) });
    }
  }
  const inOrder = (list) => list.sort((a, b) => (a.order < b.order ? -1 : a.order > b.order ? 1 : 0));
  for (const list of Object.values(groups)) inOrder(list);
  return { groups, noSentence, refused };
}

/**
 * What one round takes of one family, by line code. The rounds before it are dealt first, so a stock that any of them took
 * is passed over, under whichever line code it comes up again. Within a round the own line codes take first, each its next
 * three in the hash's order, then the covered group its next three in its own order: three, or the count the round asks of
 * that code (rowsAskedOf).
 * @returns {Record<string, object[]>}  the entries of groupsOf that the round takes
 */
function dealtOf(family, groups, round) {
  const codes = Object.keys(CODES[family]);
  const ownCodes = codes.filter((code) => code !== COVERED_CODE);
  const takenStocks = new Set();
  let taken = {};
  for (let n = 1; n <= round; n += 1) {
    // round 1's covered group passed over more than the stocks round 1 took: LEFT_OUT_OF_ROUND_1
    const leftOut = new Set(n === 1 ? ownCodes.flatMap((code) => groups[code].slice(0, LEFT_OUT_OF_ROUND_1).map((entry) => entry.row.symbol)) : []);
    taken = Object.fromEntries(codes.map((code) => [code, []]));
    const asked = rowsAskedOf(family, n);
    for (const code of [...ownCodes, ...codes.filter((c) => c === COVERED_CODE)]) {
      for (const entry of groups[code]) {
        if (taken[code].length === asked[code]) break;
        const { symbol } = entry.row;
        if (takenStocks.has(symbol) || (code === COVERED_CODE && leftOut.has(symbol))) continue;
        takenStocks.add(symbol);
        taken[code].push(entry);
      }
    }
  }
  return taken;
}

/**
 * One round's cases of one family, in the pack's own case shape and in the line codes' own order: what the round takes of
 * each group. `rows` is how many rows of the night read as the code, taken by an earlier round or not. `short` is for a round
 * with counts of its own: each group that could not give its count. (Any other round takes what there is, and is never short.)
 * @returns {{ cases: object[], byCode: Record<string, { rows: number, taken: number }>, short: { code: string, asked: number, gives: number, rows: number }[] }}
 */
export function roundCasesOf(family, groups, round, letter) {
  const dealt = dealtOf(family, groups, round);
  const asked = rowsAskedOf(family, round);
  const cases = [];
  const byCode = {};
  const short = [];
  for (const code of Object.keys(CODES[family])) {
    byCode[code] = { rows: groups[code].length, taken: dealt[code].length };
    if (Object.hasOwn(PRACTICE_ROWS, round) && dealt[code].length < asked[code]) short.push({ code, asked: asked[code], gives: dealt[code].length, rows: groups[code].length });
    for (const t of dealt[code]) cases.push({ caseId: `${letter}${String(cases.length + 1).padStart(3, '0')}`, times: 1, family: t.family, row: t.row, cover: t.cover, plan: t.plan });
  }
  return { cases, byCode, short };
}

/** The two made-up fixture cases of a round of both families, one a family: the line code no practice row reaches. */
export function fixtureCasesOf() {
  return EXAMINED_FAMILIES.map((family, k) => {
    const name = FIXTURE_CODES[family];
    if (!Object.hasOwn(MADE_UP_ROWS, name)) throw new Error(`archetype-sentence-sitting: no made-up row for ${name}`);
    const input = inputFor(name);
    return { caseId: `f${String(k + 1).padStart(3, '0')}`, times: 1, family: input.family, row: input.row, cover: input.cover, plan: { ...input.plan } };
  });
}

/**
 * THE NIGHT'S ROWS, MADE FROM THE SAVED PRICES. The one function of this folder that reads the snapshot: it loads the
 * prices and makes each family's rows with the scan's own plan of a night. Heavy: about two and a half thousand stocks.
 * Its modules are loaded here, so nothing of the scan is loaded by a sitting.
 * @returns {Promise<{ night: string, rows: Record<string, object[]> }>}
 */
export async function rowsFromSnapshotOf(file) {
  const { loadFile, offlineDb } = await import('../setup-scan-2026/offline.mjs');
  const { FUNDS, MEASUREMENT_LAST_NIGHT, SESSIONS, STOCKS, planOfFamily, readHistories, readNightAnswers, sectorFundOf } = await import('../setup-scan-2026/source.mjs');
  const night = MEASUREMENT_LAST_NIGHT;
  const wrong = nightRefusalOf(night);
  if (wrong !== null) throw new Error(`archetype-sentence-sitting: ${wrong}`);
  const db = offlineDb(loadFile(file, { lastNight: night }));
  const nights = await readNightAnswers(db, SESSIONS);
  const histories = await readHistories(db, [...STOCKS, ...FUNDS], SESSIONS);
  const rows = {};
  for (const family of EXAMINED_FAMILIES) {
    const plan = planOfFamily(family)({
      session: night, lastFinished: null, factsSource: 'computed', nights, held: { rows: new Map(), cases: new Map() }, outcomes: false, computedAt: COMPUTED_AT, reconstruction: true,
      stocks: STOCKS.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: null })),
    });
    const left = [plan.waitingFor, plan.refused, plan.notHanded].map((l) => (Array.isArray(l) ? l.length : 0));
    if (plan.waitingForFacts || plan.rows.length !== STOCKS.length || left.some((n) => n > 0)) throw new Error(`archetype-sentence-sitting: ${night} was not planned whole for ${family}`);
    rows[family] = plan.rows;
  }
  return { night, rows };
}

/** The saved prices' last night: the scan's own constant, read without loading a price. */
export async function practiceNightOf() {
  const { MEASUREMENT_LAST_NIGHT } = await import('../setup-scan-2026/source.mjs');
  return MEASUREMENT_LAST_NIGHT;
}
