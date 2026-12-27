// api/_utils/planPicture/replay.js
//
// Monitoring in tabs, the server half, Part E (the plan thread's rulings 6 to 9 of 25 Dec 2026) — THE PATTERN'S REPLAY, pure: the
// plan page's picture of the night the plan came in, the days since, and where the stock stands tonight against its next
// levels. The player asks for it with one press (answer.js); reader.js gathers what is drawn from. The screen counts nothing.
//
//   then      { night, picture, why }   the night the plan came in, which is the price line's first day (planUpdates/since.js
//             startDayOf), and the plan page's own picture of it (picture.js): THAT night's stored row, stored split checks
//             and stored prices, under the picture's own rule that each drawn line ends on the row's number. A past night's row
//             is never made again from prices: with none kept, or a split since, there is no picture, and `why` says so
//   since     { from, through, restated, splits, days, why }   the bars from that night to tonight's, both included, by the
//             picture's own window and split rule (window.js)
//   now       { night, close, sma20, sma50, sma50_5ago, high20, stop, target }   tonight's stored readings, and the stop and
//             the target `then`'s last step handed on. Each { value, text, why }
//   hurdles   the levels above tonight's close, the nearest first
//   below     the stop and the averages at or under it; no rank: they are nothing to clear
//   passed    a target or a 20-session high at or under it, and a stop above it: neither ahead nor under. Each level is
//             { code, value, text, away }, `away` how far it is as a percent of tonight's close
//   reportDay the company's next report day that has not passed, from the stored dates (companyReports), or null
//
// NO JUDGMENT AND NO SENTENCE. Codes, days and numbers: whether a level is likely, near or at risk is said nowhere.
//
// TWO NIGHTS, EACH ON ITS OWN PRICES. `then` is drawn as that night's prices stood, and `now` as tonight's do. A split in
// between puts the two on different prices, so `then` is withheld across one, and also when it is not known whether there was
// one. The days since are restated by a stored ratio, as the picture's are.
//
// WHAT `then` LEAVES OUT. The picture says which setup the scan was following on its night (`case`); the scan keeps a case as
// it stands today and not as it stood on a past night, so none is handed in and `case` is null.

import { NOT_AVAILABLE, NO_PICTURE, REPLAY_VERSION, REPLAY_WHY, WHY } from './model.js';
import { ANSWERS, TF1_FAMILY, compareDecimal, playerViewOf, sessionsBack, tenthsText, toDecimal, valueOf } from './source.js';
import { sizeText } from './format.js';
import { pictureOf } from './picture.js';
import { READINGS } from './steps.js';
import { candlesOf, continuousWindowOf } from './window.js';

const FOLLOWING = 'following';
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const no = (why) => ({ value: null, text: null, why });

// ── the night the plan came in ──────────────────────────────────────────────

/**
 * The player's plans that were being followed at the moment this one was: begun before it and not ended by then. The join
 * of a Diversifier's read that night, from the stored plans' own times, in the shape the join takes a plan.
 * @param {object[]} plans  the player's stored plans, whatever their state now
 * @param {object} plan     the plan the replay is of
 */
export const followedThen = (plans, plan) => plans
  .filter((p) => isObject(p) && p.userId === plan.userId && p.schema === plan.schema && p.createdAt < plan.createdAt && !(hasText(p.ended?.at) && p.ended.at <= plan.createdAt))
  .map((p) => ({ planId: p.planId, symbol: p.choice?.symbol ?? null, status: FOLLOWING }));

/** Can a picture be asked for from this night's read? One is stored, and by the rules this build reads. */
export const canBeDrawn = (came) => came !== null && came.read.stocks[0].answer !== ANSWERS.notComputedYet;

/**
 * The days from the one the plan came in on to tonight's, on tonight's prices.
 *
 * The stored split check names how many sessions it asked about. The picture's window is always inside them; this one
 * grows with the plan's age, and past them nothing was asked: that is said, and never read as "no split".
 */
function sinceOf({ symbol, from, night, stock }) {
  const none = (why) => ({ from, through: night, restated: false, splits: [], days: [], why });
  if (from === null) return none(REPLAY_WHY.startNotKnown);
  if (from > night) return none(REPLAY_WHY.nightNotFinished);
  const { history, facts } = stock;
  const asked = facts?.facts?.unusualMove?.window?.sessions;
  const back = Number.isInteger(asked) ? sessionsBack(night, asked).indexOf(from) : null;
  if (back === -1) return none(REPLAY_WHY.tooLongAgo);
  const w = continuousWindowOf({ symbol, history, facts, night, size: (back ?? 0) + 1 });
  if (!w.ok) return none(w.reason);
  return back === null ? none(NO_PICTURE.splitCheckNotHeld) : { from, through: night, ...candlesOf(w), why: null };
}

/** Why there can be no picture of the night the plan came in, or null when one is to be drawn. */
function noThenOf({ from, night, came, since }) {
  if (from === null) return REPLAY_WHY.startNotKnown;
  if (from > night) return REPLAY_WHY.nightNotFinished;
  if (came === null) return REPLAY_WHY.rowNotKept;
  if (!canBeDrawn(came)) return REPLAY_WHY.rowOfOtherRules;
  if (from === night) return null; // no day in between, so no split: what is wrong with the night itself is the picture's to say
  if (since.why === REPLAY_WHY.tooLongAgo) return since.why;
  if (since.splits.length > 0 || since.why === NO_PICTURE.splitNoRatio) return REPLAY_WHY.splitSince;
  return since.why === null ? null : REPLAY_WHY.splitNotKnown;
}

function thenOf({ from, night, came, since, marksFrom, stock, fund }) {
  const none = (why) => ({ night: from, picture: null, why });
  const why = noThenOf({ from, night, came, since });
  if (why !== null) return none(why);
  const picture = pictureOf({ read: came.read, door: came.door, marksFrom, stock: { history: stock.history, facts: stock.factsThen }, fund, cases: { night: from, open: [] } });
  return picture.state === NOT_AVAILABLE ? none(picture.reason) : { night: from, picture, why: null };
}

// ── tonight ─────────────────────────────────────────────────────────────────

/** Tonight's readings, by the names the steps' own lines have for them. */
const NOW = Object.freeze(['close', 'sma20', 'sma50', 'sma50_5ago', 'high20']);
/** The numbers a family's row and the momentum row of the same night both hold. */
const BOTH = Object.freeze(['close', 'sma50']);

/** One number of a stored row, as its lines write it; or the row's own reason for withholding it. */
function readingOf(row, family, name) {
  const source = READINGS[family][name];
  const v = valueOf(row, name, source);
  if (v !== null) return { value: v.value, text: v.text, why: null };
  const why = row.readings?.[source.name]?.why;
  return no(hasText(why) ? why : WHY.notStored);
}

/**
 * A number the family's own row does not hold (the Diversifier's: the 20-day average, and the 50-day five sessions back), read
 * off the momentum scan's row of the same stock and night. Only when the two rows were made by one scan and agree on every
 * number both hold: two rows that differ are never read as one.
 */
function besideOf(name, { row, family, beside }) {
  if (beside === null) return no(REPLAY_WHY.rowNotKept);
  if (beside.scan?.version !== row.scan?.version) return no(REPLAY_WHY.rowOfOtherRules);
  for (const both of BOTH) {
    const [own, theirs] = [readingOf(row, family, both), readingOf(beside, TF1_FAMILY, both)];
    if (own.value === null || theirs.value !== own.value) return no(own.why ?? theirs.why ?? NO_PICTURE.differsFromTheRow);
  }
  return readingOf(beside, TF1_FAMILY, name);
}

/** The plan's stop or target as the last step of `then` handed it on, or why there is none. */
const handedOn = (then, which) => (then.picture === null ? no(then.why) : { ...then.picture.levels[which] });

// ── the levels, against tonight's close ─────────────────────────────────────

const LEVELS = Object.freeze(['sma20', 'sma50', 'high20', 'target', 'stop']);
/** Under the close, an average and the stop are what the price stands on; a target or a high there has been reached. */
const STANDS_ON = Object.freeze(['sma20', 'sma50', 'stop']);
const compare = (a, b) => compareDecimal(toDecimal(a), toDecimal(b));

/**
 * How far a level is from the close, as a percent of it: the picture's own size (format.js sizeText), which reads both numbers to
 * a hundred-millionth, so nothing a subtraction leaves behind can turn a digit. Exactly at the close it is `0.0%`; null for a
 * distance two decimals cannot say.
 */
function awayOf(value, close) {
  const size = compare(value, close) === 0 ? tenthsText(0n) : sizeText(Math.abs(value - close), close);
  return size === null ? null : `${size}%`;
}

function listsOf(now) {
  const out = { hurdles: [], below: [], passed: [] };
  const close = now.close.value;
  if (close === null) return out;
  for (const code of LEVELS) {
    const { value, text } = now[code];
    if (value === null) continue;
    const above = compare(value, close) > 0;
    const list = above ? (code === 'stop' ? out.passed : out.hurdles) : STANDS_ON.includes(code) ? out.below : out.passed;
    list.push({ code, value, text, away: awayOf(value, close) });
  }
  out.hurdles.sort((a, b) => compare(a.value, b.value));
  for (const list of [out.below, out.passed]) list.sort((a, b) => compare(b.value, a.value));
  return out;
}

/** The first stored report day after the night that has not passed by now. */
const reportDayOf = (dates, { night, todayEt }) => dates?.reports.map((r) => r.date).find((d) => d > night && d >= todayEt) ?? null;

/**
 * The replay.
 * @param {object} a
 * @param {object} a.read     the archetype's read of the plan's own stock tonight; one the replay has an answer for (held.js replayCodeOf)
 * @param {object} a.row      the stored row that read rests on
 * @param {object|null} a.beside  the momentum scan's row of the same stock and night, for a family whose own row lacks an average
 * @param {string|null} a.from    the night the plan came in, or null when its time cannot be read
 * @param {{ read: object, door: object }|null} a.came  the archetype's read of that night and the row it rests on; null when none is kept
 * @param {object} a.marksFrom    plan.js marksSourceOf's, from the form as it was followed
 * @param {{ history: object|null, facts: object|null, factsThen: object|null }} a.stock  its stored bars and splits, and its stored facts of tonight and of that night
 * @param {{ symbol: string|null, history: object|null, facts: object|null }} a.fund  the sector fund of that night's row, for `then`
 * @param {{ reports: Array<{ date: string }> }|null} a.dates  the company's stored report dates
 * @param {string} a.todayEt      the Eastern day of the read
 */
export function patternReplayOf({ read, row, beside, from, came, marksFrom, stock, fund, dates, todayEt }) {
  const { family } = read;
  const { symbol, night } = read.stocks[0];
  const since = sinceOf({ symbol, from, night, stock });
  const then = thenOf({ from, night, came, since, marksFrom, stock, fund });
  const now = {
    night,
    ...Object.fromEntries(NOW.map((name) => [name, Object.hasOwn(READINGS[family], name) ? readingOf(row, family, name) : besideOf(name, { row, family, beside })])),
    stop: handedOn(then, 'stop'), target: handedOn(then, 'target'),
  };
  return { version: REPLAY_VERSION, then, since, now, ...listsOf(now), reportDay: reportDayOf(dates, { night, todayEt }), labels: [...playerViewOf(read).labels] };
}
