// api/_utils/playerSpend/ledger.js
//
// THE PLAYER'S MONTHLY LEDGER, ITS PURE PLANS (beta task 2.3, session 1; the founder's "go" and rulings of 17 Dec 2026).
// Nothing here reads a clock, a store or the network: every plan takes what its transaction read and returns what to
// write. store.js runs the plans inside Firestore transactions.
//
// THE RULES IT HOLDS
//   - The limit holds at the charge, never at an estimate. A reservation sets aside the MOST its call can cost: every
//     model attempt at its priced ceilings (spend.js maxCallChargeMicros, rounded UP to the micro-dollar), plus
//     SEARCH_SET_ASIDE_USD for each search the step may make. A call states its cache use and its server tools, as
//     spend.js's calls do; what the price table cannot price (a 1-hour cache write, a server tool) is refused as
//     pricing_unsupported, never reserved too low. A refusal writes nothing.
//   - A cost we cannot know is charged at its maximum, never at zero: an attempt with unreadable usage, a search that
//     reports no cost, and a reservation never settled (the player's next reservation settles it once it is
//     STALE_AFTER_MS old). Room is released only by a recorded real charge, or by a release, which a caller may make
//     only where no model call and no search was made (it must say so: modelCalls 0 and searches 0).
//   - A charge above the set-aside is recorded as it is and flagged (CHARGE_ABOVE_RESERVATION), never clamped. So is
//     a settlement that arrives after the sweep charged its reservation in full: what it cost above that maximum is
//     added to the operation and to its month, flagged, once.
//   - Money is whole nano-dollars (spend.js's arithmetic, through money.js). A charge is never rounded down. This module
//     calls no rounding function of its own.
//   - The limit a reservation is held to is the set in force (limits.js PLAYER_SPEND_LIMITS), passed in and defaulting
//     to it: never a figure the ledger stored. A lowered set applies from the next reservation; a month already above
//     it is refused until the month rolls over; nothing already settled is rewritten. Each reservation writes the set's
//     figures onto its month, so the month's own record of a line's limit is the set in force at its last reservation:
//     a settlement reads that record only to split its charge between the line and the reserve, and never admits.
//   - Borrowing: a reservation draws on its own line's room first, then on the reserve's, never on another line's. The
//     month's total is checked on its own. A settlement charges its line first (what the reservation took from the
//     line, then any room the line has left by then), and the reserve only with the rest: the reserve is not drawn
//     on while the line still has room.
//   - The month is the Eastern calendar month. A clock behind the stored month refuses a reservation; a settlement always
//     settles against its operation's own month (the current one, last month, or, if older, the operation alone).
//   - Order of a reservation's checks: the master switch, then a replay, then the money. A stopped switch refuses even
//     the replay of an open reservation, so a stop can never be stepped round by sending the same id again.
//   - No result carries a dollar figure. Only the reader (monthViewOf) shows money, and it is for us, never a player.
//
// FOR THE CALLER (session 2 wired the research form, the one caller: sharedResearch/store.js calls store.js with what
// formSpend.js works out)
//   - The codes are the ledger's own; the form maps them to what the player is told (formSpend.js formSpendRefusalOf).
//     paid_calls_stopped: the approved research_paused line. month_limit: the approved month_limit line. open_full:
//     the existing step_in_flight answer ("A step is already running for this investigation."), never admitted. The
//     rest (op_id_conflict, op_already_closed, model_unpriced, pricing_unsupported, clock_behind_spend_month,
//     spend_state_invalid) are faults on our side, not the player's: the form shows the research_paused line for them,
//     with no dollar figure.
//   - A failed read of the master switch is not an answer: it throws, the caller's transaction fails, and no call is
//     made. The form shows the research_paused line for it (session 2, the go's item 3).
//   - Usage is { inputTokens, outputTokens, cacheReadTokens?, cacheWriteTokens? }, exactly those keys. Any other shape
//     (the model adapter's own { input, output }, for one) is unreadable and charged at the attempt's maximum, so the
//     caller maps it.
//   - A settlement should arrive within STALE_AFTER_MS of its reservation, or the player's next reservation charges it
//     in full first (a later settlement then adds only what it cost above that).
//
// THE STORE (store.js writes exactly these shapes)
//   playerSpend/{uid}              { v, uid, current, lastMonth, open, updatedAt }
//     current / lastMonth          a month: { month, limitSet: { name, version }, limitSetsSeen, limitUsd,
//                                  reserveLimitUsd, reservedUsd, settledUsd, lines, flags }; reservedUsd is the open
//                                  reservations' maxima, settledUsd what the settled calls cost
//     lines.<line>                 { limitUsd, reservations, reservedUsd, settledUsd, reservedFromReserveUsd,
//                                  settledFromReserveUsd }: all of the line's reservations and charges, wherever their
//                                  money came from, and the part of it the reserve carried
//     open                         { <opId>: { line, month, maxUsd, fromReserveUsd, reservedAt } }, at most OPEN_MAX
//   playerSpend/{uid}/ops/{opId}   one reservation, created once: who, what, the most it could cost and how that was
//                                  split, then how it closed (settled, released, or charged in full when stale, and
//                                  then what a late settlement cost above that, if anything)

import {
  nanosOf, usdOf, incurredChargeNanos, maxCallChargeMicros, spendMonthOf, isInstant, OP_ID, NANOS_PER_MICRO, PRICED_CACHE_TTLS,
} from './money.js';
import { priceUsage, MODEL_PRICE_TABLE_VERSION } from '../modelPriceTable.js';
import {
  PLAYER_SPEND_LIMITS, RESERVE_LINE, SEARCH_SET_ASIDE_USD, STALE_AFTER_MS, OPEN_MAX,
} from './limits.js';

export const PLAYER_SPEND_VERSION = 1;
export const PLAYER_SPEND_COLLECTION = 'playerSpend';
export const PLAYER_SPEND_OPS_COLLECTION = 'ops';
/**
 * The flag a settlement carries when a part of a call cost more than was set aside for it: an attempt above its own
 * maximum, a search above its own set-aside, or an attempt or search beyond those reserved (nothing was set aside for
 * it), each judged on its own, even when the step's whole charge stays under its maximum.
 */
export const CHARGE_ABOVE_RESERVATION = 'charge_above_reservation';
export const OP_STATES = Object.freeze(['reserved', 'settled', 'released']);
/** How an operation closed: by its caller's settlement, by its caller's release, or in full by a later sweep. */
export const CLOSED_BY = Object.freeze(['settle', 'release', 'stale_sweep']);
/** The reasons a reservation is refused (nothing is written for any of them). */
export const RESERVE_REFUSALS = Object.freeze([
  'paid_calls_stopped', 'op_id_conflict', 'op_already_closed', 'model_unpriced', 'pricing_unsupported',
  'clock_behind_spend_month', 'spend_state_invalid', 'open_full', 'month_limit',
]);

/** The keys a reservation's model states: its ceilings, its attempts, and its cache use and server tools (spend.js's). */
const MODEL_KEYS = Object.freeze(['id', 'maxInputTokens', 'maxOutputTokens', 'attempts', 'cacheTtl', 'serverTools']);
const CACHE_TTLS = Object.freeze(['none', '5m', '1h']);
/** The keys of a usage this ledger can price: any other is a shape it does not know. */
const USAGE_KEYS = Object.freeze(['inputTokens', 'outputTokens', 'cacheReadTokens', 'cacheWriteTokens']);
const ATTEMPTS_MAX = 3;
const SEARCHES_MAX = 10;
const PARTS_MAX = 20;
const LIMIT_SETS_SEEN_MAX = 10;
const NAME = /^[a-z][a-z0-9_]{0,39}$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** A USD figure the ledger can hold exactly: finite, not negative, a whole number of nano-dollars. */
const isWholeUsd = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && usdOf(nanosOf(v)) === v;
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
/** A player's id as a document id: never empty, never a path, never a name Firestore reserves. */
export const isUid = (v) => typeof v === 'string' && v.length >= 1 && v.length <= 128 && !v.includes('/')
  && v !== '.' && v !== '..' && !/^__.*__$/.test(v);
const minNanos = (x, y) => (x < y ? x : y);
const maxNanos = (x, y) => (x > y ? x : y);

// ── the limit set ────────────────────────────────────────────────────────────────────────────────────────────────

/** What is wrong with a limit set, or null. */
export function limitSetProblem(set) {
  if (!isPlainObject(set)) return 'not an object';
  if (typeof set.name !== 'string' || !NAME.test(set.name)) return 'name';
  if (!Number.isSafeInteger(set.version) || set.version < 1) return 'version';
  if (!isWholeUsd(set.totalUsd)) return 'totalUsd';
  if (!isPlainObject(set.lines)) return 'lines';
  if (!Object.hasOwn(set.lines, RESERVE_LINE)) return 'the reserve line';
  for (const [line, usd] of Object.entries(set.lines)) {
    if (!NAME.test(line)) return `line name ${line}`;
    if (!isWholeUsd(usd)) return `line ${line}`;
  }
  return null;
}

function checkedSet(set) {
  const problem = limitSetProblem(set);
  if (problem) throw new Error(`playerSpend: the limit set is malformed (${problem})`);
  return set;
}

export const limitSetKeyOf = (set) => `${set.name}@${set.version}`;
/** The lines calls are made on: every line of the set but the reserve. */
export const callLinesOf = (set) => Object.keys(set.lines).filter((line) => line !== RESERVE_LINE);

// ── a month ──────────────────────────────────────────────────────────────────────────────────────────────────────

const emptyLineOf = (limitUsd) => ({
  limitUsd, reservations: 0, reservedUsd: 0, settledUsd: 0, reservedFromReserveUsd: 0, settledFromReserveUsd: 0,
});

/** An empty month under a limit set. */
export function emptyMonthOf(month, set) {
  return {
    month,
    limitSet: { name: set.name, version: set.version },
    limitSetsSeen: [limitSetKeyOf(set)],
    limitUsd: set.totalUsd,
    reserveLimitUsd: set.lines[RESERVE_LINE],
    reservedUsd: 0,
    settledUsd: 0,
    lines: Object.fromEntries(callLinesOf(set).map((line) => [line, emptyLineOf(set.lines[line])])),
    flags: { chargeAboveReservation: 0, staleAtMaximum: 0, unknownParts: 0 },
  };
}

/**
 * The month as the set in force sees it: the set's name and figures written over the month's (a line the set no longer
 * has keeps its record at a limit of 0). The money already reserved and settled is not touched.
 */
function underSet(rec, set) {
  const key = limitSetKeyOf(set);
  const lines = {};
  for (const [line, rows] of Object.entries(rec.lines)) {
    lines[line] = { ...rows, limitUsd: line !== RESERVE_LINE && Object.hasOwn(set.lines, line) ? set.lines[line] : 0 };
  }
  for (const line of callLinesOf(set)) if (!Object.hasOwn(lines, line)) lines[line] = emptyLineOf(set.lines[line]);
  const seen = rec.limitSetsSeen.includes(key) ? rec.limitSetsSeen : [...rec.limitSetsSeen, key].slice(-LIMIT_SETS_SEEN_MAX);
  return {
    ...rec,
    limitSet: { name: set.name, version: set.version },
    limitSetsSeen: seen,
    limitUsd: set.totalUsd,
    reserveLimitUsd: set.lines[RESERVE_LINE],
    lines,
  };
}

const LINE_AMOUNTS = Object.freeze(['limitUsd', 'reservedUsd', 'settledUsd', 'reservedFromReserveUsd', 'settledFromReserveUsd']);

/** What is wrong with a stored month, or null. Every figure must be exact, and the lines must add up to the totals. */
function monthProblem(rec) {
  if (!isPlainObject(rec)) return 'not an object';
  if (typeof rec.month !== 'string' || !MONTH.test(rec.month)) return 'month';
  if (!isPlainObject(rec.limitSet) || !Array.isArray(rec.limitSetsSeen)) return 'limitSet';
  for (const f of ['limitUsd', 'reserveLimitUsd', 'reservedUsd', 'settledUsd']) if (!isWholeUsd(rec[f])) return f;
  if (!isPlainObject(rec.lines)) return 'lines';
  if (!isPlainObject(rec.flags) || !['chargeAboveReservation', 'staleAtMaximum', 'unknownParts'].every((f) => isCount(rec.flags[f]))) return 'flags';
  let reserved = 0;
  let settled = 0;
  for (const [line, rows] of Object.entries(rec.lines)) {
    if (!NAME.test(line) || line === RESERVE_LINE || !isPlainObject(rows)) return `line ${line}`;
    for (const f of LINE_AMOUNTS) if (!isWholeUsd(rows[f])) return `${line}.${f}`;
    if (!isCount(rows.reservations)) return `${line}.reservations`;
    if (nanosOf(rows.reservedFromReserveUsd) > nanosOf(rows.reservedUsd)) return `${line}.reservedFromReserveUsd`;
    if (nanosOf(rows.settledFromReserveUsd) > nanosOf(rows.settledUsd)) return `${line}.settledFromReserveUsd`;
    reserved += nanosOf(rows.reservedUsd);
    settled += nanosOf(rows.settledUsd);
  }
  if (reserved !== nanosOf(rec.reservedUsd) || settled !== nanosOf(rec.settledUsd)) return 'the lines do not add up to the totals';
  return null;
}

/** What is wrong with a stored ledger, or null. */
export function ledgerProblem(doc, uid) {
  if (!isPlainObject(doc)) return 'not an object';
  if (doc.v !== PLAYER_SPEND_VERSION) return 'v';
  if (doc.uid !== uid) return 'uid';
  const current = monthProblem(doc.current);
  if (current) return `current ${current}`;
  if (doc.lastMonth !== null) {
    const last = monthProblem(doc.lastMonth);
    if (last) return `lastMonth ${last}`;
    if (doc.lastMonth.month >= doc.current.month) return 'lastMonth is not before current';
  }
  if (!isPlainObject(doc.open)) return 'open';
  for (const [opId, e] of Object.entries(doc.open)) {
    if (!OP_ID.test(opId) || !isPlainObject(e)) return `open ${opId}`;
    if (typeof e.line !== 'string' || !NAME.test(e.line) || typeof e.month !== 'string' || !MONTH.test(e.month)) return `open ${opId}`;
    if (!isWholeUsd(e.maxUsd) || !isWholeUsd(e.fromReserveUsd) || nanosOf(e.fromReserveUsd) > nanosOf(e.maxUsd)) return `open ${opId}`;
    if (!isInstant(e.reservedAt)) return `open ${opId}`;
  }
  return null;
}

/** The month the ledger holds as current, rolled to `month` when the stored one is older. */
function stateAt(doc, month, set) {
  if (!doc) return { current: emptyMonthOf(month, set), lastMonth: null, open: {} };
  if (doc.current.month === month) return { current: underSet(doc.current, set), lastMonth: doc.lastMonth, open: { ...doc.open } };
  return { current: emptyMonthOf(month, set), lastMonth: doc.current, open: { ...doc.open } };
}

/** What a line's own amount carries this month, in nano-dollars: its reservations and charges, less the reserve's part. */
const lineOwnUsedOf = (rows) => (nanosOf(rows.reservedUsd) - nanosOf(rows.reservedFromReserveUsd))
  + (nanosOf(rows.settledUsd) - nanosOf(rows.settledFromReserveUsd));

/** The room left, in nano-dollars: in the month's total, in the line's own amount, and in the reserve. */
function roomOf(rec, set, line) {
  const rows = rec.lines[line];
  const lineOwnUsed = lineOwnUsedOf(rows);
  let reserveUsed = 0;
  for (const r of Object.values(rec.lines)) reserveUsed += nanosOf(r.reservedFromReserveUsd) + nanosOf(r.settledFromReserveUsd);
  return {
    total: nanosOf(set.totalUsd) - nanosOf(rec.reservedUsd) - nanosOf(rec.settledUsd),
    line: nanosOf(set.lines[line]) - lineOwnUsed,
    reserve: nanosOf(set.lines[RESERVE_LINE]) - reserveUsed,
  };
}

// ── an operation ─────────────────────────────────────────────────────────────────────────────────────────────────

/** What is wrong with a stored operation, or null. */
function opProblem(op, uid, opId) {
  if (!isPlainObject(op)) return 'not an object';
  if (op.v !== PLAYER_SPEND_VERSION || op.uid !== uid || op.opId !== opId) return 'identity';
  if (typeof op.line !== 'string' || !NAME.test(op.line) || typeof op.month !== 'string' || !MONTH.test(op.month)) return 'line or month';
  if (!OP_STATES.includes(op.state)) return 'state';
  if (!isWholeUsd(op.maxUsd) || !isWholeUsd(op.fromReserveUsd) || nanosOf(op.fromReserveUsd) > nanosOf(op.maxUsd)) return 'maximum';
  const m = op.model;
  if (!isPlainObject(m) || typeof m.id !== 'string' || !Number.isSafeInteger(m.attempts) || m.attempts < 1 || !isWholeUsd(m.attemptMaxUsd)) return 'model';
  if (!PRICED_CACHE_TTLS.includes(m.cacheTtl) || !Array.isArray(m.serverTools) || m.serverTools.length !== 0) return 'model';
  const s = op.searches;
  if (!isPlainObject(s) || !isCount(s.count) || !isWholeUsd(s.setAsideUsd)) return 'searches';
  if (m.attempts * nanosOf(m.attemptMaxUsd) + s.count * nanosOf(s.setAsideUsd) !== nanosOf(op.maxUsd)) return 'the parts do not add up to the maximum';
  if (!isInstant(op.reservedAt)) return 'reservedAt';
  return null;
}

/** Does the ledger's open entry describe this operation? */
const matchesOpen = (op, e) => isPlainObject(e) && e.line === op.line && e.month === op.month
  && nanosOf(e.maxUsd) === nanosOf(op.maxUsd) && nanosOf(e.fromReserveUsd) === nanosOf(op.fromReserveUsd);

/** The same reservation asked again: same session, line, purpose, model, ceilings, attempts, cache use, server tools and searches. */
const sameReservation = (op, a) => op.sessionId === a.sessionId && op.line === a.line && op.purpose === a.purpose
  && op.model.id === a.model.id && op.model.maxInputTokens === a.model.maxInputTokens
  && op.model.maxOutputTokens === a.model.maxOutputTokens && op.model.attempts === a.model.attempts
  && op.model.cacheTtl === a.model.cacheTtl && JSON.stringify(op.model.serverTools) === JSON.stringify(a.model.serverTools)
  && op.searches.count === a.searches;

/**
 * A charge split as a settlement takes it: its line first (what the reservation took from the line, then any room the
 * line has left by then, against the month's own record of the line's limit), and the reserve only with the rest.
 * `rows` is the line's record in the operation's month, its reservation still in it; null (a month the ledger no
 * longer holds) leaves no further room.
 */
function splitOf(op, chargeNanos, rows) {
  const fromLine = nanosOf(op.maxUsd) - nanosOf(op.fromReserveUsd);
  const lineRoom = rows ? maxNanos(0, nanosOf(rows.limitUsd) - lineOwnUsedOf(rows)) : 0;
  const linePart = minNanos(chargeNanos, fromLine + lineRoom);
  return { linePart, reservePart: chargeNanos - linePart };
}

/**
 * A month with one operation's reservation turned into its charge, with the reserve's part of that charge; null if a
 * figure would go below zero.
 */
function chargedInto(rec, op, chargeNanos, marks) {
  const max = nanosOf(op.maxUsd);
  const fromReserve = nanosOf(op.fromReserveUsd);
  const rows = rec.lines[op.line];
  if (!rows) return null;
  const { reservePart } = splitOf(op, chargeNanos, rows);
  const reserved = nanosOf(rows.reservedUsd) - max;
  const reservedFromReserve = nanosOf(rows.reservedFromReserveUsd) - fromReserve;
  const monthReserved = nanosOf(rec.reservedUsd) - max;
  if (reserved < 0 || reservedFromReserve < 0 || monthReserved < 0) return null;
  const charged = {
    ...rec,
    reservedUsd: usdOf(monthReserved),
    settledUsd: usdOf(nanosOf(rec.settledUsd) + chargeNanos),
    lines: {
      ...rec.lines,
      [op.line]: {
        ...rows,
        reservedUsd: usdOf(reserved),
        reservedFromReserveUsd: usdOf(reservedFromReserve),
        settledUsd: usdOf(nanosOf(rows.settledUsd) + chargeNanos),
        settledFromReserveUsd: usdOf(nanosOf(rows.settledFromReserveUsd) + reservePart),
      },
    },
    flags: {
      chargeAboveReservation: rec.flags.chargeAboveReservation + (marks.above ? 1 : 0),
      staleAtMaximum: rec.flags.staleAtMaximum + (marks.stale ? 1 : 0),
      unknownParts: rec.flags.unknownParts + marks.unknownParts,
    },
  };
  return { rec: charged, reservePart };
}

/**
 * The ledger with one open operation closed at `chargeNanos`, against its OWN month: the current one, last month, or
 * (older) the operation alone, its entry leaving `open`. Null when the month's figures would go below zero.
 */
function closedState(state, op, chargeNanos, marks) {
  const open = { ...state.open };
  delete open[op.opId];
  if (op.month === state.current.month) {
    const c = chargedInto(state.current, op, chargeNanos, marks);
    return c ? { state: { ...state, current: c.rec, open }, where: 'current', reservePart: c.reservePart } : null;
  }
  if (state.lastMonth && op.month === state.lastMonth.month) {
    const c = chargedInto(state.lastMonth, op, chargeNanos, marks);
    return c ? { state: { ...state, lastMonth: c.rec, open }, where: 'last', reservePart: c.reservePart } : null;
  }
  return { state: { ...state, open }, where: 'retired', reservePart: splitOf(op, chargeNanos, null).reservePart };
}

// ── what a call cost ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Usage the ledger can price: exactly USAGE_KEYS (a key it does not know may be a cost it would miss), whole token
 * counts, and at least one input token (a call always reads its prompt).
 */
const isReadableUsage = (u) => isPlainObject(u) && Object.keys(u).every((k) => USAGE_KEYS.includes(k))
  && Number.isSafeInteger(u.inputTokens) && u.inputTokens >= 1
  && isCount(u.outputTokens) && [u.cacheReadTokens, u.cacheWriteTokens].every((x) => x === undefined || isCount(x));

/**
 * One model attempt's charge: its usage priced by the table, or (unreadable, unpriced, or a charge too large to hold
 * exactly as whole nano-dollars) the attempt's maximum.
 */
function attemptChargeOf(op, usage) {
  const max = nanosOf(op.model.attemptMaxUsd);
  if (!isReadableUsage(usage)) return { nanos: max, unknown: true };
  const priced = priceUsage(op.model.id, {
    input_tokens: usage.inputTokens,
    output_tokens: usage.outputTokens,
    cache_read_input_tokens: usage.cacheReadTokens ?? 0,
    cache_creation_input_tokens: usage.cacheWriteTokens ?? 0,
  });
  if (priced.priced !== true || typeof priced.estUsd !== 'number' || !Number.isFinite(priced.estUsd) || priced.estUsd <= 0) return { nanos: max, unknown: true };
  const nanos = incurredChargeNanos(priced.estUsd);
  return Number.isSafeInteger(nanos) ? { nanos, unknown: false } : { nanos: max, unknown: true };
}

/**
 * One search's charge: what it reported, or (no report, a report of nothing, or one too large to hold exactly as whole
 * nano-dollars, which no search costs) the set-aside. A figure that cannot be held is never stored: it would leave the
 * ledger unreadable and the player refused for good.
 */
function searchChargeOf(op, usd) {
  if (typeof usd === 'number' && Number.isFinite(usd) && usd > 0) {
    const nanos = incurredChargeNanos(usd);
    if (Number.isSafeInteger(nanos)) return { nanos, unknown: false };
  }
  return { nanos: nanosOf(op.searches.setAsideUsd), unknown: true };
}

/** What a settlement charges, part by part, and whether a part cost more than was set aside for it. */
function chargeOfParts(op, attempts, searches) {
  const attemptMax = nanosOf(op.model.attemptMaxUsd);
  const setAside = nanosOf(op.searches.setAsideUsd);
  let modelNanos = 0;
  let searchNanos = 0;
  let unknownParts = 0;
  // What each part cost above what was set aside for it; a part beyond those reserved had nothing set aside.
  let modelOver = 0;
  let searchOver = 0;
  attempts.forEach((usage, i) => {
    const c = attemptChargeOf(op, usage);
    modelNanos += c.nanos;
    if (c.unknown) unknownParts += 1;
    modelOver += i < op.model.attempts ? maxNanos(0, c.nanos - attemptMax) : c.nanos;
  });
  searches.forEach((usd, i) => {
    const c = searchChargeOf(op, usd);
    searchNanos += c.nanos;
    if (c.unknown) unknownParts += 1;
    searchOver += i < op.searches.count ? maxNanos(0, c.nanos - setAside) : c.nanos;
  });
  return {
    nanos: modelNanos + searchNanos,
    modelNanos,
    searchNanos,
    attemptsMade: attempts.length,
    searchesMade: searches.length,
    unknownParts,
    above: modelOver > 0 || searchOver > 0 ? { modelOverUsd: usdOf(modelOver), searchOverUsd: usdOf(searchOver) } : null,
  };
}

const RELEASE_CHARGE = Object.freeze({ nanos: 0, modelNanos: 0, searchNanos: 0, attemptsMade: 0, searchesMade: 0, unknownParts: 0, above: null });

/** A stale reservation's charge: every part at its maximum. */
const staleChargeOf = (op) => ({
  nanos: nanosOf(op.maxUsd),
  modelNanos: op.model.attempts * nanosOf(op.model.attemptMaxUsd),
  searchNanos: op.searches.count * nanosOf(op.searches.setAsideUsd),
  attemptsMade: null,
  searchesMade: null,
  unknownParts: op.model.attempts + op.searches.count,
  above: null,
});

/** The operation's record once closed; `reservePart` is the reserve's part of the charge, as its month took it. */
function closedOpPatchOf(op, charge, closedBy, nowIso, reservePart) {
  return {
    state: closedBy === 'release' ? 'released' : 'settled',
    closedBy,
    closedAt: nowIso,
    chargeUsd: usdOf(charge.nanos),
    modelChargeUsd: usdOf(charge.modelNanos),
    searchChargeUsd: usdOf(charge.searchNanos),
    chargeFromReserveUsd: usdOf(reservePart),
    releasedUsd: usdOf(maxNanos(0, nanosOf(op.maxUsd) - charge.nanos)),
    attemptsMade: charge.attemptsMade,
    searchesMade: charge.searchesMade,
    unknownParts: charge.unknownParts,
    chargeAboveReservation: charge.above,
  };
}

/** Does a closed operation's record say exactly this charge? (A replay of the same settlement.) */
const sameCharge = (op, charge) => nanosOf(op.chargeUsd) === charge.nanos && nanosOf(op.modelChargeUsd) === charge.modelNanos
  && nanosOf(op.searchChargeUsd) === charge.searchNanos && op.attemptsMade === charge.attemptsMade
  && op.searchesMade === charge.searchesMade && op.unknownParts === charge.unknownParts;

// ── the arguments ────────────────────────────────────────────────────────────────────────────────────────────────

function checkedIds(fn, { uid, opId, nowIso }) {
  if (!isUid(uid)) throw new Error(`${fn}: uid must be a player's id (1 to 128 characters, no slash); the caller takes it from the signed-in request`);
  if (typeof opId !== 'string' || !OP_ID.test(opId)) throw new Error(`${fn}: opId must be a safe document id`);
  if (!isInstant(nowIso)) throw new Error(`${fn}: nowIso must be an ISO instant with its offset`);
}

function checkedReserveArgs(args, set) {
  const a = args ?? {};
  checkedIds('reservePlayerSpend', a);
  if (typeof a.line !== 'string' || a.line === RESERVE_LINE || !callLinesOf(set).includes(a.line)) throw new Error('reservePlayerSpend: line must be one of the limit set\'s call lines');
  if (typeof a.purpose !== 'string' || !NAME.test(a.purpose)) throw new Error('reservePlayerSpend: purpose is required');
  if (a.sessionId !== null && (typeof a.sessionId !== 'string' || !OP_ID.test(a.sessionId))) throw new Error('reservePlayerSpend: sessionId must be a safe id, or null');
  const m = a.model;
  if (!isPlainObject(m) || typeof m.id !== 'string' || m.id.length === 0) throw new Error('reservePlayerSpend: model.id is required');
  const unknownKeys = Object.keys(m).filter((k) => !MODEL_KEYS.includes(k));
  if (unknownKeys.length > 0) throw new Error(`reservePlayerSpend: model states keys this ledger does not know: ${unknownKeys.join(', ')}`);
  if (!CACHE_TTLS.includes(m.cacheTtl)) throw new Error("reservePlayerSpend: model.cacheTtl must be stated: 'none', '5m' or '1h'");
  if (!Array.isArray(m.serverTools) || !m.serverTools.every((t) => typeof t === 'string' && t.length > 0)) throw new Error('reservePlayerSpend: model.serverTools must be stated: an array of tool names, [] for none');
  if (![m.maxInputTokens, m.maxOutputTokens].every((t) => Number.isSafeInteger(t) && t >= 1)) throw new Error('reservePlayerSpend: model.maxInputTokens and model.maxOutputTokens must be whole numbers of tokens, at least one');
  if (!Number.isSafeInteger(m.attempts) || m.attempts < 1 || m.attempts > ATTEMPTS_MAX) throw new Error(`reservePlayerSpend: model.attempts must be 1 to ${ATTEMPTS_MAX}`);
  if (!Number.isSafeInteger(a.searches) || a.searches < 0 || a.searches > SEARCHES_MAX) throw new Error(`reservePlayerSpend: searches must be 0 to ${SEARCHES_MAX}`);
  return a;
}

function checkedSettleArgs(args) {
  const a = args ?? {};
  checkedIds('settlePlayerSpend', a);
  if (!Array.isArray(a.attempts) || !Array.isArray(a.searches)) throw new Error('settlePlayerSpend: attempts and searches must be stated, [] for none');
  if (a.attempts.length + a.searches.length === 0) throw new Error('settlePlayerSpend: nothing was made; a step that made no model call and no search is released (releasePlayerSpend)');
  if (a.attempts.length > PARTS_MAX || a.searches.length > PARTS_MAX) throw new Error(`settlePlayerSpend: at most ${PARTS_MAX} attempts and ${PARTS_MAX} searches`);
  return a;
}

function checkedReleaseArgs(args) {
  const a = args ?? {};
  checkedIds('releasePlayerSpend', a);
  if (a.modelCalls !== 0 || a.searches !== 0) throw new Error('releasePlayerSpend: a release is only for a step that made no model call and no search (modelCalls: 0, searches: 0)');
  return a;
}

// ── the plans ────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The most one reservation can cost: every attempt at the model's ceilings, every search at its set-aside. A model the
 * price table does not price, or a use it cannot price (a 1-hour cache write, a server tool, as in spend.js), is refused,
 * never reserved. The one arithmetic planReserve reserves by and planRoom answers by.
 */
function maxChargeOf(a) {
  const attemptMicros = maxCallChargeMicros({ modelId: a.model.id, maxInputTokens: a.model.maxInputTokens, maxOutputTokens: a.model.maxOutputTokens });
  if (attemptMicros === null) return { ok: false, code: 'model_unpriced', extra: { modelId: a.model.id, priceTableVersion: MODEL_PRICE_TABLE_VERSION } };
  // What the price table cannot price is not reserved, as in spend.js: a 1-hour cache write, a server tool.
  const unsupported = [...(PRICED_CACHE_TTLS.includes(a.model.cacheTtl) ? [] : ['cache_write_1h']), ...(a.model.serverTools.length > 0 ? ['server_tools'] : [])];
  if (unsupported.length > 0) return { ok: false, code: 'pricing_unsupported', extra: { unsupported, modelId: a.model.id, priceTableVersion: MODEL_PRICE_TABLE_VERSION } };
  const attemptNanos = attemptMicros * NANOS_PER_MICRO;
  const setAsideNanos = nanosOf(SEARCH_SET_ASIDE_USD);
  return { ok: true, attemptNanos, setAsideNanos, maxCharge: a.model.attempts * attemptNanos + a.searches * setAsideNanos };
}

/**
 * The ledger as a call at `nowIso` finds it: refused when the stored ledger is not as written, or holds a month ahead
 * of the clock; else its month, and its state rolled to that month (stateAt).
 */
function ledgerAt(ledger, a, set) {
  const month = spendMonthOf(a.nowIso);
  if (ledger !== null && ledger !== undefined) {
    const problem = ledgerProblem(ledger, a.uid);
    if (problem) return { ok: false, code: 'spend_state_invalid', extra: { why: problem } };
    if (month < ledger.current.month) return { ok: false, code: 'clock_behind_spend_month', extra: { month, storedMonth: ledger.current.month } };
  }
  return { ok: true, month, state: stateAt(ledger ?? null, month, set) };
}

/**
 * Does the month admit one more reservation of `maxCharge` nano-dollars, on a line with this room (roomOf)? The line's
 * own amount pays first, then the reserve, never past the month's total. The one rule planReserve admits by and planRoom
 * answers by.
 */
function admissionOf(room, maxCharge) {
  if (room.total < maxCharge) return { ok: false, why: 'total' };
  const fromLine = minNanos(maxCharge, maxNanos(0, room.line));
  const fromReserve = maxCharge - fromLine;
  if (fromReserve > maxNanos(0, room.reserve)) return { ok: false, why: 'line' };
  return { ok: true, fromLine, fromReserve };
}

/** The most amounts one room read may ask about, and the most reservations one amount may count. */
export const ROOM_ASKS_MAX = 6;
export const ROOM_TIMES_MAX = 10;

function checkedRoomArgs(args, set) {
  const a = args ?? {};
  if (!Array.isArray(a.asks) || a.asks.length < 1 || a.asks.length > ROOM_ASKS_MAX) throw new Error(`readPlayerSpendRoom: asks must be 1 to ${ROOM_ASKS_MAX} amounts`);
  const asks = a.asks.map((ask) => {
    const k = ask ?? {};
    // each amount's reservation is checked exactly as one that is made (the player, the line, the model, the searches)
    const r = checkedReserveArgs({ uid: a.uid, opId: 'room', line: a.line, purpose: 'room', sessionId: null, model: k.model, searches: k.searches, nowIso: a.nowIso }, set);
    if (!Number.isSafeInteger(k.times) || k.times < 1 || k.times > ROOM_TIMES_MAX) throw new Error(`readPlayerSpendRoom: times must be 1 to ${ROOM_TIMES_MAX}`);
    if (!isWholeUsd(k.plusUsd)) throw new Error('readPlayerSpendRoom: plusUsd must be a USD figure of whole nano-dollars, 0 for none');
    return { model: r.model, searches: r.searches, times: k.times, plus: nanosOf(k.plusUsd) };
  });
  return { uid: a.uid, line: a.line, nowIso: a.nowIso, asks };
}

/**
 * What the month has room for NOW on one line: an answer only, nothing is planned to be written. Pure.
 * Each ask is an amount: `times` reservations of `{ model, searches }`, each with `plusUsd` more beside it (an allowance
 * the caller names, in USD). An amount is covered when planReserve would admit ONE reservation of the whole of it: the
 * same month and state (ledgerAt), the same room (roomOf), the same maximum (maxChargeOf) and the same rule
 * (admissionOf), so a reservation and this answer can never disagree. An open reservation old enough for the sweep
 * already holds its maximum, which is what the sweep charges, so the sweep a reservation makes first changes no room.
 * A full open list (OPEN_MAX) is not money and is not answered here.
 * @param {{ ledger: object|null, switchState: { running: boolean, state: string } }} read
 * @param {{ uid, line, nowIso, asks: Array<{ model, searches, times, plusUsd }> }} args
 * @returns {{ ok: true, month: string, covers: boolean[] } | { ok: false, code: string }}  no dollar figure either way
 */
export function planRoom({ ledger, switchState }, args, set = PLAYER_SPEND_LIMITS) {
  checkedSet(set);
  const a = checkedRoomArgs(args, set);
  if (!switchState || switchState.running !== true) return { ok: false, code: 'paid_calls_stopped', switch: switchState?.state ?? 'malformed' };
  const found = ledgerAt(ledger, a, set);
  if (!found.ok) return { ok: false, code: found.code, ...found.extra };
  const room = roomOf(found.state.current, set, a.line);
  const covers = [];
  for (const ask of a.asks) {
    const priced = maxChargeOf(ask);
    if (!priced.ok) return { ok: false, code: priced.code, ...priced.extra };
    covers.push(admissionOf(room, ask.times * (priced.maxCharge + ask.plus)).ok);
  }
  return { ok: true, month: found.month, covers };
}

/** The open reservations old enough to be settled in full by this reservation: the operations it must read first. */
export function staleOpenIdsOf(ledger, nowIso) {
  if (!isPlainObject(ledger) || !isPlainObject(ledger.open) || !isInstant(nowIso)) return [];
  const nowMs = Date.parse(nowIso);
  return Object.entries(ledger.open)
    .filter(([opId, e]) => OP_ID.test(opId) && isPlainObject(e) && isInstant(e.reservedAt) && nowMs - Date.parse(e.reservedAt) >= STALE_AFTER_MS)
    .map(([opId]) => opId);
}

/**
 * Plan a reservation. Pure.
 * @param {{ ledger: object|null, op: object|null, staleOps?: object, switchState: { running: boolean, state: string } }} read
 *   what the transaction read: the ledger, this operation, every stale open operation (by id), the master switch
 * @param {{ uid, opId, line, purpose, sessionId, model: { id, maxInputTokens, maxOutputTokens, attempts, cacheTtl, serverTools }, searches, nowIso }} args
 * @param {object} [set] the limit set (default: the set in force)
 * @returns {{ result: object, ledger: object|null, opDoc: object|null, stalePatches: object }}
 */
export function planReserve({ ledger, op, staleOps = {}, switchState }, args, set = PLAYER_SPEND_LIMITS) {
  checkedSet(set);
  const a = checkedReserveArgs(args, set);
  const refuse = (code, extra = {}) => ({ result: { ok: false, code, ...extra }, ledger: null, opDoc: null, stalePatches: {} });
  if (!switchState || switchState.running !== true) return refuse('paid_calls_stopped', { switch: switchState?.state ?? 'malformed' });
  if (op) {
    if (opProblem(op, a.uid, a.opId)) return refuse('spend_state_invalid', { why: 'op' });
    if (!sameReservation(op, a)) return refuse('op_id_conflict');
    if (op.state !== 'reserved') return refuse('op_already_closed');
    return { result: { ok: true, idempotentReplay: true, opId: a.opId, month: op.month, line: op.line }, ledger: null, opDoc: null, stalePatches: {} };
  }
  const priced = maxChargeOf(a);
  if (!priced.ok) return refuse(priced.code, priced.extra);
  const { attemptNanos, setAsideNanos, maxCharge } = priced;
  const found = ledgerAt(ledger, a, set);
  if (!found.ok) return refuse(found.code, found.extra);
  const { month } = found;
  let { state } = found;

  // A settlement that never came: each open reservation STALE_AFTER_MS old is settled at its maximum first.
  const stalePatches = {};
  for (const opId of staleOpenIdsOf(ledger ?? null, a.nowIso)) {
    if (!Object.hasOwn(staleOps, opId)) throw new Error(`reservePlayerSpend: the stale reservation ${opId} was not read`);
    const stale = staleOps[opId];
    if (!stale || opProblem(stale, a.uid, opId) || stale.state !== 'reserved' || !matchesOpen(stale, state.open[opId])) {
      return refuse('spend_state_invalid', { why: `stale ${opId}` });
    }
    const charge = staleChargeOf(stale);
    const closed = closedState(state, stale, charge.nanos, { above: false, stale: true, unknownParts: charge.unknownParts });
    if (!closed) return refuse('spend_state_invalid', { why: `stale ${opId}` });
    state = closed.state;
    stalePatches[opId] = closedOpPatchOf(stale, charge, 'stale_sweep', a.nowIso, closed.reservePart);
  }

  // Still full after the sweep: refused, never admitted.
  if (Object.keys(state.open).length >= OPEN_MAX) return refuse('open_full');

  const admitted = admissionOf(roomOf(state.current, set, a.line), maxCharge);
  if (!admitted.ok) return refuse('month_limit', { why: admitted.why });
  const { fromLine, fromReserve } = admitted;

  const rows = state.current.lines[a.line];
  const current = {
    ...state.current,
    reservedUsd: usdOf(nanosOf(state.current.reservedUsd) + maxCharge),
    lines: {
      ...state.current.lines,
      [a.line]: {
        ...rows,
        reservations: rows.reservations + 1,
        reservedUsd: usdOf(nanosOf(rows.reservedUsd) + maxCharge),
        reservedFromReserveUsd: usdOf(nanosOf(rows.reservedFromReserveUsd) + fromReserve),
      },
    },
  };
  const open = {
    ...state.open,
    [a.opId]: { line: a.line, month, maxUsd: usdOf(maxCharge), fromReserveUsd: usdOf(fromReserve), reservedAt: a.nowIso },
  };
  const opDoc = {
    v: PLAYER_SPEND_VERSION,
    uid: a.uid,
    opId: a.opId,
    sessionId: a.sessionId,
    line: a.line,
    purpose: a.purpose,
    month,
    limitSet: { name: set.name, version: set.version, totalUsd: set.totalUsd },
    model: { id: a.model.id, maxInputTokens: a.model.maxInputTokens, maxOutputTokens: a.model.maxOutputTokens, attempts: a.model.attempts, cacheTtl: a.model.cacheTtl, serverTools: [...a.model.serverTools], attemptMaxUsd: usdOf(attemptNanos) },
    searches: { count: a.searches, setAsideUsd: usdOf(setAsideNanos) },
    priceTableVersion: MODEL_PRICE_TABLE_VERSION,
    maxUsd: usdOf(maxCharge),
    fromLineUsd: usdOf(fromLine),
    fromReserveUsd: usdOf(fromReserve),
    state: 'reserved',
    reservedAt: a.nowIso,
    closedBy: null,
    closedAt: null,
    chargeUsd: null,
    modelChargeUsd: null,
    searchChargeUsd: null,
    chargeFromReserveUsd: null,
    releasedUsd: null,
    attemptsMade: null,
    searchesMade: null,
    unknownParts: null,
    chargeAboveReservation: null,
    lateSettledAt: null,
  };
  return {
    result: { ok: true, idempotentReplay: false, opId: a.opId, month, line: a.line, fromReserve: fromReserve > 0, staleSettled: Object.keys(stalePatches).length },
    ledger: { v: PLAYER_SPEND_VERSION, uid: a.uid, current, lastMonth: state.lastMonth, open, updatedAt: a.nowIso },
    opDoc,
    stalePatches,
  };
}

/**
 * A settlement that arrives after a later reservation's sweep charged its reservation in full. At or below that
 * maximum it is answered and nothing is written: nothing is charged twice. Above it, the difference is added to the
 * operation and to its own month (its line first, as far as the line has room, then the reserve) and flagged, once;
 * the same late settlement again is a replay, a different one a conflict. A release is answered and writes nothing.
 * A late settlement at or below the maximum leaves no mark, so a later, different one is judged on its own: it can
 * only add to what the operation was charged, never take from it.
 */
function planLateExcess(ledger, op, a, closedBy, charge, none) {
  const answered = { ok: true, idempotentReplay: false, closedEarlier: 'stale_sweep', opId: a.opId, month: op.month };
  if (typeof op.lateSettledAt === 'string') {
    const same = closedBy === 'settle' && sameCharge(op, charge);
    return none(same ? { ...answered, idempotentReplay: true } : { ok: false, code: 'op_id_conflict', opId: a.opId });
  }
  const excess = charge.nanos - nanosOf(op.chargeUsd);
  if (closedBy !== 'settle' || excess <= 0) return none(answered);
  if (ledger === null || ledger === undefined) return none({ ok: false, code: 'spend_state_invalid', why: 'no ledger', opId: a.opId });
  const problem = ledgerProblem(ledger, a.uid);
  if (problem) return none({ ok: false, code: 'spend_state_invalid', why: problem, opId: a.opId });
  const where = op.month === ledger.current.month ? 'current' : (ledger.lastMonth?.month === op.month ? 'last' : 'retired');
  const rec = where === 'current' ? ledger.current : (where === 'last' ? ledger.lastMonth : null);
  const rows = rec ? rec.lines[op.line] : null;
  if (rec && !rows) return none({ ok: false, code: 'spend_state_invalid', why: 'line', opId: a.opId });
  const lineRoom = rows ? maxNanos(0, nanosOf(rows.limitUsd) - lineOwnUsedOf(rows)) : 0;
  const reservePart = excess - minNanos(excess, lineRoom);
  // The sweep counted every part as charged at its maximum; the settlement now says which were.
  const unknownNow = rec ? rec.flags.unknownParts - (isCount(op.unknownParts) ? op.unknownParts : 0) + charge.unknownParts : 0;
  if (unknownNow < 0) return none({ ok: false, code: 'spend_state_invalid', why: 'flags', opId: a.opId });
  const marked = rec ? {
    ...rec,
    settledUsd: usdOf(nanosOf(rec.settledUsd) + excess),
    lines: {
      ...rec.lines,
      [op.line]: { ...rows, settledUsd: usdOf(nanosOf(rows.settledUsd) + excess), settledFromReserveUsd: usdOf(nanosOf(rows.settledFromReserveUsd) + reservePart) },
    },
    flags: { ...rec.flags, chargeAboveReservation: rec.flags.chargeAboveReservation + 1, unknownParts: unknownNow },
  } : null;
  const months = where === 'current' ? { current: marked } : (where === 'last' ? { lastMonth: marked } : {});
  return {
    result: { ...answered, where, flags: [CHARGE_ABOVE_RESERVATION] },
    ledger: { ...ledger, ...months, updatedAt: a.nowIso },
    opPatch: {
      chargeUsd: usdOf(charge.nanos),
      modelChargeUsd: usdOf(charge.modelNanos),
      searchChargeUsd: usdOf(charge.searchNanos),
      chargeFromReserveUsd: usdOf(nanosOf(op.chargeFromReserveUsd) + reservePart),
      attemptsMade: charge.attemptsMade,
      searchesMade: charge.searchesMade,
      unknownParts: charge.unknownParts,
      chargeAboveReservation: charge.above,
      lateSettledAt: a.nowIso,
    },
    above: charge.above,
  };
}

/** Close an open operation at a charge: the shared body of a settlement and a release. Pure. */
function planClose({ ledger, op }, a, closedBy, chargeOf) {
  const none = (result) => ({ result, ledger: null, opPatch: null, above: null });
  if (op === null || op === undefined) return none({ ok: false, code: 'reservation_not_found', opId: a.opId });
  if (opProblem(op, a.uid, a.opId)) return none({ ok: false, code: 'spend_state_invalid', why: 'op', opId: a.opId });
  const charge = chargeOf(op);
  if (op.state !== 'reserved') {
    // Charged in full by a later reservation's sweep: the late settlement is answered, nothing is charged twice, and
    // only what it cost ABOVE that maximum is recorded, flagged, once.
    if (op.closedBy === 'stale_sweep') return planLateExcess(ledger, op, a, closedBy, charge, none);
    const same = op.closedBy === closedBy && sameCharge(op, charge);
    return none(same ? { ok: true, idempotentReplay: true, opId: a.opId, month: op.month } : { ok: false, code: 'op_id_conflict', opId: a.opId });
  }
  if (ledger === null || ledger === undefined) return none({ ok: false, code: 'spend_state_invalid', why: 'no ledger', opId: a.opId });
  const problem = ledgerProblem(ledger, a.uid);
  if (problem) return none({ ok: false, code: 'spend_state_invalid', why: problem, opId: a.opId });
  if (!matchesOpen(op, ledger.open[a.opId])) return none({ ok: false, code: 'spend_state_invalid', why: 'open', opId: a.opId });
  const closed = closedState({ current: ledger.current, lastMonth: ledger.lastMonth, open: ledger.open }, op, charge.nanos,
    { above: charge.above !== null, stale: false, unknownParts: charge.unknownParts });
  if (!closed) return none({ ok: false, code: 'spend_state_invalid', why: 'below zero', opId: a.opId });
  return {
    result: {
      ok: true, idempotentReplay: false, opId: a.opId, month: op.month, where: closed.where, unknownParts: charge.unknownParts,
      ...(charge.above ? { flags: [CHARGE_ABOVE_RESERVATION] } : {}),
    },
    ledger: { ...ledger, ...closed.state, updatedAt: a.nowIso },
    opPatch: closedOpPatchOf(op, charge, closedBy, a.nowIso, closed.reservePart),
    above: charge.above,
  };
}

/**
 * Plan a settlement: what the call really cost, part by part. Pure.
 * @param {{ uid, opId, nowIso, attempts: Array<{ inputTokens, outputTokens, cacheReadTokens?, cacheWriteTokens? }|null>,
 *   searches: Array<number|null> }} args  each attempt made (its usage, or null when unreadable) and each search made
 *   (its reported USD, or null when it reported none). An unknown part is charged at its maximum.
 */
export function planSettle(read, args) {
  const a = checkedSettleArgs(args);
  return planClose(read, a, 'settle', (op) => chargeOfParts(op, a.attempts, a.searches));
}

/** Plan a release: only for a step that made no model call and no search (`modelCalls: 0, searches: 0`). Pure. */
export function planRelease(read, args) {
  const a = checkedReleaseArgs(args);
  return planClose(read, a, 'release', () => RELEASE_CHARGE);
}

// ── the reader ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One player's month, by line, rebuilt from the month's operations and checked against the ledger's own record of
 * that month when it still holds one (the current month or last month). Pure. For us, never for a player.
 *   reservations     every reservation made in the month; of them settledSteps (settled by their caller),
 *                    releasedSteps (released: no paid call made), staleAtMaximum (charged in full by a later sweep)
 *                    and openSteps (still open)
 *   attemptsMade, searchesMade  the model calls and the searches the settlements reported; a stale reservation's are
 *                    not known (it is counted in staleAtMaximum, at its maximum)
 *   forms            the forms (sessions) with a reservation in the month that was not released
 *   limitUsd         the month's limit as its own record holds it (the set in force at its last reservation);
 *                    limitUsdInForce the set passed in (default: the set in force), so a set changed since shows
 *   unusedUsd        that limit less what the month settled and holds reserved, never below zero; overUsd what it
 *                    went above it (a charge above its set-aside)
 *   ledgerAgrees     the ledger's record of the month matches its operations: the totals, and by line the reservations,
 *                    the money reserved and settled, and the reserve's part of each
 * Refusals are not in the operations: a refusal writes nothing in its transaction (rule 3). store.js readPlayerSpendMonth
 * adds the separate counts (refusals.js), and every refusal is logged.
 */
export function monthViewOf({ uid, month, ledger, ops, set = PLAYER_SPEND_LIMITS }) {
  const rec = ledger?.current?.month === month ? ledger.current : (ledger?.lastMonth?.month === month ? ledger.lastMonth : null);
  const newRow = () => ({
    reservations: 0, settledSteps: 0, releasedSteps: 0, staleAtMaximum: 0, openSteps: 0, attemptsMade: 0, searchesMade: 0,
    reserved: 0, settled: 0, reservedFromReserve: 0, settledFromReserve: 0, unknownParts: 0, chargeAboveReservation: 0, forms: new Set(),
  });
  const lines = {};
  for (const line of Object.keys(rec?.lines ?? {})) lines[line] = newRow();
  const total = newRow();
  const open = [];
  let latestSet = null;
  let latestAt = '';
  for (const op of ops) {
    if (!isPlainObject(op) || op.month !== month || op.uid !== uid) continue;
    const row = lines[op.line] ?? (lines[op.line] = newRow());
    const add = (k, v) => { row[k] += v; total[k] += v; };
    add('reservations', 1);
    if (op.state === 'reserved') {
      add('openSteps', 1);
      add('reserved', nanosOf(op.maxUsd));
      add('reservedFromReserve', nanosOf(op.fromReserveUsd));
      open.push({ opId: op.opId, line: op.line, reservedAt: op.reservedAt });
    } else {
      add(op.state === 'released' ? 'releasedSteps' : (op.closedBy === 'stale_sweep' ? 'staleAtMaximum' : 'settledSteps'), 1);
      add('settled', nanosOf(op.chargeUsd));
      add('settledFromReserve', nanosOf(op.chargeFromReserveUsd));
      add('attemptsMade', isCount(op.attemptsMade) ? op.attemptsMade : 0);
      add('searchesMade', isCount(op.searchesMade) ? op.searchesMade : 0);
      add('unknownParts', isCount(op.unknownParts) ? op.unknownParts : 0);
      if (op.chargeAboveReservation) add('chargeAboveReservation', 1);
    }
    if (typeof op.sessionId === 'string' && op.state !== 'released') { row.forms.add(op.sessionId); total.forms.add(op.sessionId); }
    if (typeof op.reservedAt === 'string' && op.reservedAt > latestAt) { latestAt = op.reservedAt; latestSet = op.limitSet ?? null; }
  }
  const viewOf = (r) => ({
    reservations: r.reservations, settledSteps: r.settledSteps, releasedSteps: r.releasedSteps, staleAtMaximum: r.staleAtMaximum,
    openSteps: r.openSteps, attemptsMade: r.attemptsMade, searchesMade: r.searchesMade, forms: r.forms.size,
    reservedUsd: usdOf(r.reserved), settledUsd: usdOf(r.settled), fromReserveUsd: usdOf(r.reservedFromReserve + r.settledFromReserve),
    unknownParts: r.unknownParts, chargeAboveReservation: r.chargeAboveReservation,
  });
  const byLine = Object.fromEntries(Object.entries(lines).map(([line, r]) => [line, { ...viewOf(r), limitUsd: rec?.lines?.[line]?.limitUsd ?? null }]));
  const lineAgrees = (stored, r) => isPlainObject(stored) && stored.reservations === r.reservations
    && nanosOf(stored.reservedUsd) === r.reserved && nanosOf(stored.settledUsd) === r.settled
    && nanosOf(stored.reservedFromReserveUsd) === r.reservedFromReserve && nanosOf(stored.settledFromReserveUsd) === r.settledFromReserve;
  const ledgerAgrees = rec
    ? nanosOf(rec.reservedUsd) === total.reserved && nanosOf(rec.settledUsd) === total.settled
      && Object.keys(lines).every((line) => lineAgrees(rec.lines[line], lines[line]))
    : null;
  const limitUsd = rec ? rec.limitUsd : (isWholeUsd(latestSet?.totalUsd) ? latestSet.totalUsd : null);
  const used = total.settled + total.reserved;
  return {
    uid,
    month,
    limitSet: rec ? rec.limitSet : latestSet,
    limitSetsSeen: rec ? rec.limitSetsSeen : null,
    limitUsd,
    limitUsdInForce: limitSetProblem(set) ? null : set.totalUsd,
    reserveLimitUsd: rec ? rec.reserveLimitUsd : null,
    totals: viewOf(total),
    lines: byLine,
    open: open.sort((x, y) => (x.reservedAt < y.reservedAt ? -1 : 1)),
    unusedUsd: limitUsd === null ? null : usdOf(maxNanos(0, nanosOf(limitUsd) - used)),
    overUsd: limitUsd === null ? null : usdOf(maxNanos(0, used - nanosOf(limitUsd))),
    ledgerAgrees,
    refusals: null,
    refusalsNote: 'not in this view: a refusal writes nothing in its transaction (rule 3); readPlayerSpendMonth adds the counts (refusals.js)',
  };
}
