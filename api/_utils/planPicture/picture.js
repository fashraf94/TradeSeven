// api/_utils/planPicture/picture.js
//
// Pilot build S3 — THE PLAN PAGE'S PICTURE, pure (the build prompt of 22 Dec 2026 and its addition of 23 Dec): everything
// "Play the pattern" draws, for one plan's stock on one finished night. The screen counts nothing: every candle, line,
// day, comparison and sentence is here. The same inputs give the same answer, in any order; no clock is read.
//
// ONE SHAPE A STATE, each field named (rule 9): what this returns is what the player may be sent.
//   the archetype read's five answers    found, waiting, nothing_yet, not_judged: the whole picture
//                                        not_computed_yet: the one line for it, its night when one is finished, nothing drawn
//   not_available                        the state, the reason, the night and the labels, and nothing else
//
// WHAT IS TAKEN FROM THE ARCHETYPE'S READ (rule 2). The state, the night, the pattern, how far and the sentence come
// through its own cut for a player (playerViewOf); the checks, the join and the sector fund, which that cut leaves out,
// from the read itself. The sentence is handed on only when that read plays no pattern (the lines file, section 8: "T7
// and T8 play nothing and show their quiet line"): when it plays one, the steps speak.
//
// ONE NIGHT (the addition's ruling 7). The row, the stored split checks and the cases must be of the very night and row the
// archetype's answer rests on. Two nights are never drawn as one.
//
// EQUAL TO THE ROW, CHECKED EVERY TIME (rule 3). The last value of each drawn line is compared with the stored row's own
// number. A difference means the stored prices or splits changed after the row was made: there is then no picture, by name,
// never a chart that says one thing over a step that says another.
//
// EVERY NUMBER A PLAYER READS IS WRITTEN HERE, as text (the go for the plan page's session 2, 3.3): the screen prints it as it
// was sent and works out none. How far the stop and the target are from the close comes from the row's stored levels alone,
// and is said only when the last step hands the two on.

import { NOT_AVAILABLE, NO_PICTURE, PICTURE_VERSION, WHY } from './model.js';
import { ANSWERS, CT1_FAMILY, DV1_FAMILY, LABELS, LINES_VERSION, PLAY_THE_PATTERN, ROW_NOT_UNDERSTOOD, STATES, TF1_FAMILY, TILE_LINES, filled, playerViewOf, priceText, scheduleOf } from './source.js';
import { ratioOf, sizeText } from './format.js';
import { WINDOW_SESSIONS, continuousWindowOf, drawnOf, fundOf } from './window.js';
import { playsOf, sameDayBreakoutOf, stepsOf } from './steps.js';
import { marksOf } from './plan.js';

/** Frozen all the way down, in the order this file writes. */
function frozen(v) {
  if (v !== null && typeof v === 'object' && !Object.isFrozen(v)) { for (const k of Object.keys(v)) frozen(v[k]); Object.freeze(v); }
  return v;
}
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const textOr = (v) => (hasText(v) ? v : null);

/** The labels of a read, and "Look only" whatever the read is (rule 7). */
const labelsOf = (view) => (view.labels.length > 0 ? [...view.labels] : [LABELS.lookOnly]);

const notAvailable = (view, reason, night = null) => frozen({ state: NOT_AVAILABLE, reason, night, labels: labelsOf(view) });

/** What the answer rests on, by name: this read's version, the archetype read's two, and the scan's. */
const versionsOf = (read, row) => ({
  picture: PICTURE_VERSION, read: read.version, lines: LINES_VERSION,
  scan: textOr(row?.scan?.version), setup: textOr(row?.scan?.ruleSet?.setupVersion), levelsRule: textOr(row?.scan?.levelsRule), notTrusted: textOr(row?.scan?.notTrustedVersion),
});

/** Each drawn line's last value beside the row's own reading of it. */
const DRAWN_BESIDE = Object.freeze({
  [TF1_FAMILY]: ({ tonight, volume, extensionLimit, low3 }) => ({
    'tf1/close': tonight.facts.C, 'tf1/volume': volume, 'tf1/sma20': tonight.facts.SMA_fast, 'tf1/sma50': tonight.facts.SMA_slow, 'tf1/sma50_5ago': tonight.facts.SMA_slow_5ago,
    'tf1/high20_prior': tonight.facts.swingHigh, 'tf1/low20_prior': tonight.facts.swingLow, 'tf1/extension_guard': extensionLimit, 'tf1/low3_min': low3,
  }),
  [DV1_FAMILY]: ({ tonight, yesterday, moves, fundClose, fundBase }) => ({
    'dv1/close': tonight.facts.C, 'dv1/sma50': tonight.facts.SMA_slow, 'dv1/high20_prior': tonight.facts.swingHigh,
    'dv1/close_prior': yesterday.facts.C, 'dv1/sma50_prior': yesterday.facts.SMA_slow, 'dv1/move20': moves?.stock ?? null, 'dv1/fund_move20': moves?.fund ?? null,
    'dv1/fund_close': fundClose, 'dv1/fund_close_20ago': fundBase,
  }),
  // its floor is the drawn low of the 20 sessions before; its low is the last candle's own
  [CT1_FAMILY]: ({ tonight, volume, low }) => ({
    'ct1/close': tonight.facts.C, 'ct1/low': low, 'ct1/low20_prior': tonight.facts.swingLow, 'ct1/volume': volume, 'ct1/sma20': tonight.facts.SMA_fast,
  }),
});

/**
 * The names of the row's readings a drawn number is not equal to. A reading the row withholds, or a number withheld here,
 * is no difference: there is then nothing to compare.
 */
export function differencesOf({ family, row, drawn, fund }) {
  const last = drawn.candles.days.at(-1);
  const beside = DRAWN_BESIDE[family]({
    tonight: drawn.tonight, yesterday: drawn.yesterday, volume: last.volume, low: last.low, extensionLimit: drawn.extensionLimit.value, low3: drawn.counts.low3.value,
    fundClose: fund.closes.at(-1)?.close ?? null, fundBase: fund.base?.close ?? null,
    moves: fund.moves.why === null ? { stock: fund.moves.stock.value, fund: fund.moves.fund.value } : null,
  });
  return Object.entries(beside).filter(([name, value]) => {
    const stored = row.readings?.[name]?.value ?? null;
    return stored !== null && value !== null && stored !== value;
  }).map(([name]) => name);
}

/**
 * The setup the scan is following on this stock. A stock found on three nights running has three cases open at once: the
 * one that has run longest is shown, so a filled one before any whose fill is not checked yet, and of those the first
 * found. Null when none is open on the night.
 */
function caseOf(cases, night) {
  const isFilled = (c) => c.followed === true;
  const following = cases.open.filter((c) => hasText(c.signalSession) && c.signalSession <= night)
    .sort((a, b) => (isFilled(a) !== isFilled(b) ? (isFilled(a) ? -1 : 1) : a.signalSession < b.signalSession ? -1 : 1))[0];
  if (following === undefined) return null;
  const filled = isFilled(following) ? true : null; // null: its fill is not checked yet
  const held = filled === true ? scheduleOf(following.signalSession)?.holding.filter((d) => d <= night).length ?? null : 0;
  return { foundOn: following.signalSession, filled, daysRun: held };
}

const priceOr = (value, why) => (value === null ? { value: null, text: null, why } : { value, text: priceText(value), why: null });

/** The levels drawn: the two dated ones and the limit from the window, the stop and the target from the last step. */
function levelsOf({ drawn, family, judged, last }) {
  const limitWhy = family !== TF1_FAMILY ? WHY.notThisFamilys : judged ? null : WHY.notJudged;
  return {
    high20: drawn.high20,
    low20: drawn.low20,
    extensionLimit: limitWhy === null ? { ...drawn.extensionLimit, why: null } : { value: null, text: null, why: limitWhy },
    stop: priceOr(last?.stop ?? null, last?.stopWhy ?? WHY.nothingPlays),
    target: priceOr(last?.target ?? null, last?.targetWhy ?? WHY.nothingPlays),
  };
}

const NO_TILES = Object.freeze({ stop: null, target: null, ratio: null });

/**
 * The lines beside the stop and the target (the lines file, section 15): each one's distance from the night's close, and the
 * one against the other. The numbers are the row's own (`levels.risk`, `reward`, `ratio` and `close`): no reach is counted
 * here and no other price is read. With no target there is no line for it and none for the two together. One the row does not
 * hold is left out, and nothing with it.
 * @param {{ stop: number|null, target: number|null }|null} last  what the last step hands on
 */
function tilesOf({ row, last }) {
  if (last === null || last.stop === null) return NO_TILES;
  const { close, risk, reward, ratio } = row.levels;
  const away = (line, part) => { const text = sizeText(part, close); return text === null ? null : filled(line, { percent: { text } }); };
  const both = last.target === null ? null : ratioOf(ratio);
  return {
    stop: away(TILE_LINES.stop, risk),
    target: last.target === null ? null : away(TILE_LINES.target, reward),
    ratio: both === null ? null : both.closer ? TILE_LINES.closer : filled(TILE_LINES.ratio, { number: both }),
  };
}

/**
 * The picture.
 * @param {object} a
 * @param {object} a.read       archetypeRead/reader.js readArchetypeRead's `read`, for this plan
 * @param {object|null} a.door  the scan's read door's answer for the plan's stock (setupScan/reader.js readRow)
 * @param {object} a.marksFrom  plan.js marksSourceOf's
 * @param {{ history: object, facts: object|null }|null} a.stock  its stored bars and splits, and its stored facts of the night
 * @param {{ symbol: string|null, history: object|null, facts: object|null }|null} a.fund  its symbol null when it has none
 * @param {{ night: string|null, open: object[] }|null} a.cases   setupScan/reader.js readCases's
 *   Without a computed answer (no family, not computed yet) nothing is read of the last four, and each may be left out.
 * @returns {object} frozen
 */
export function pictureOf({ read, door = null, marksFrom, stock = null, fund = null, cases = null }) {
  const view = playerViewOf(read);
  if (read.state !== STATES.read) return notAvailable(view, read.why);
  const [said, shown] = [read.stocks[0], view.stocks[0]];
  const { night } = shown;
  if (said.answer === ANSWERS.notComputedYet) {
    return frozen({ state: shown.answer, reason: null, night, family: read.family, line: PLAY_THE_PATTERN.shared.noReadYet, labels: labelsOf(shown), versions: versionsOf(read, null) });
  }
  // a defect of the row itself: the archetype's read says nothing of it, and neither does the picture
  if (said.reason === ROW_NOT_UNDERSTOOD) return notAvailable(shown, NO_PICTURE.rowNotUnderstood, night);
  const row = door?.row ?? null;
  if (row === null || door.night !== night || row.id !== said.rowId || cases === null || cases.night !== night) return notAvailable(shown, NO_PICTURE.twoNights, night);

  const w = continuousWindowOf({ symbol: said.symbol, history: stock.history, facts: stock.facts, night, size: WINDOW_SESSIONS });
  if (!w.ok) return notAvailable(shown, w.reason, night);
  const drawn = drawnOf(w);
  const beside = fundOf({ ...fund, night, stock: w });
  if (differencesOf({ family: read.family, row, drawn, fund: beside }).length > 0) return notAvailable(shown, NO_PICTURE.differsFromTheRow, night);

  const { pattern, through } = playsOf(said);
  const played = pattern === null ? null : stepsOf({
    pattern, said, row, family: read.family, cover: read.cover, low3: drawn.counts.low3, moves: beside.moves, days: { tonight: night, yesterday: drawn.yesterdaysDate },
  });
  if (played !== null && !played.ok) return notAvailable(shown, NO_PICTURE.rowNotUnderstood, night);

  return frozen({
    state: shown.answer, reason: null, night, family: read.family, answerWord: shown.word, pattern, title: pattern === null ? null : PLAY_THE_PATTERN.patterns[pattern].title, through,
    sameDayBreakout: sameDayBreakoutOf({ said, row }),
    line: shown.pattern === null ? shown.line : null,
    candles: drawn.candles,
    averages: drawn.averages,
    latest: drawn.latest,
    levels: levelsOf({ drawn, family: read.family, judged: said.answer !== ANSWERS.notJudged, last: played?.levels ?? null }),
    tiles: tilesOf({ row, last: played?.levels ?? null }),
    counts: drawn.counts,
    fund: beside,
    steps: played?.steps ?? [],
    plan: marksOf(marksFrom, { history: stock.history, night }),
    usualRange: { low: null, high: null, why: WHY.ruleNotSet },
    bands: drawn.bands,
    case: caseOf(cases, night),
    labels: labelsOf(shown),
    versions: versionsOf(read, row),
  });
}

