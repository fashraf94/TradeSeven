// api/_utils/planTracking/model.js
//
// "Feel alive", part B, page 1 — THE TRACKED NUMBERS OF ONE FOLLOWED PLAN, pure: what a pretend 100 did as a starter, as
// additions and as sales, beside two lines that bought everything at once. From the follow moment, what the plan kept at
// the follow, the prices, the pattern's cases, the endings and the plan's health, it gives one result. No database, no
// clock of its own, no rounding inside. TRACKED, NEVER TRADED: no money, no book, no paper position, nothing stored.
//
// THE RULES ARE ASTRA'S TWELVE (31 Dec 2026), as written, with the four defaults of defaults.js:
//   the starter    25 of 100 at the first official open strictly after the follow. No stop of its own, never topped up.
//                  A plan that began from a setup has none
//   an addition    every case of the plan's stock and the family kept at the follow that the scan marked as counting and
//                  as followed, whose signal day is the follow's New York day or later, whose night was finished before
//                  the entry's open, and whose entry open is strictly later than the follow. It puts in the cash that is
//                  there, never more. One at a time
//   its sale       at the open after a close strictly under the pattern's stop, or at the open after its tenth session.
//                  THE SALE DAY IS THE STORED CASE'S OWN (its ending, on its schedule) and is never counted again here.
//                  Only the added shares are sold; the starter stays
//   the end        the earliest of the player's stop, an ending by code and the end of the "Follow until" day cuts off
//                  new entries, and everything left is sold once at the first official open strictly after it. What a
//                  case does after that is ignored
//   two lines      all 100 into the same stock, and all 100 into the sector fund kept at the follow, from the same first
//                  open to the same last open
//   the prices     each day's raw official open and close. Idle cash earns nothing. No dividend on any line
//   the numbers    for each line its result, and its deepest fall from its running peak: the peak starts at the 100
//                  itself, and the line is looked at on each close and at the last sale. For the plan: the share of its
//                  closes at a full position, the share invested, whether it ever reached a full position, and the split
//                  of its result into the starter's part (the starter's share of the stock's result) and the rest
//   a break        a split, a price that is not trusted or a price that is not there leaves the line it touches without a
//                  result, with the reason and the day. A gap in the fund alone leaves the stock's two lines whole
//   late data      is a state and never a result
//
// HOW FAR EACH LINE IS SEEN. The two whole lines are seen through `through`, the last market day whose nightly prices are
// in. The plan's line also needs the cases: it is seen through the earlier of `through` and `casesNight`, the night the
// cases stand as of (a fill check or an ending of a later night is not in them yet). Its last sale needs only the cases
// through the day before. Each line says the day it stands as of.
//
// RESULTS ARE IN THE PRETEND AMOUNT'S OWN UNITS: a line that ends at 94.5 has the result -5.5. A deepest fall is a percent
// of the peak it fell from (0 when the line never fell).

import { closeMsOf, etDayOfMs, firstOpenAfter, firstOpenAfterDay, holdsDay, isDay, openMsOf, sessionsBetween } from './calendar.js';
import { ENDS, EVENTS, LINE_WHY, NOT_TRACKED_WHY, NO_ADD, PRETEND, SALE_REASONS, STARTER, STATES, TRACKING_VERSION } from './constants.js';
import { COSTS, costOf, followUntilOf, isTracked, mayAddAt, strainedSince } from './defaults.js';

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const textOrNull = (s) => (hasText(s) ? s : null);
const priceOf = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);

/** The starter of a plan: none for one that began from a setup (research-led plans only). */
export const starterOf = (plan) => (plan?.setup === null || plan?.setup === undefined ? STARTER : 0);

/**
 * The plan's days: the follow, the first open, the "Follow until" day, what cut it off (if anything has) and the last open.
 * @param {object} a
 * @param {object} a.plan     `{ symbol, followedAt, atFollow, ended }` (see trackedOf)
 * @param {number} a.asOfMs   the moment the read was made
 * @returns {{ tracked: false, why: string } | { tracked: true, followMs: number, followDay: string,
 *   first: { day: string, openMs: number }, until: { day: string, from: string },
 *   cut: { by: string, at: string|null, atMs: number|null, day: string|null, closeDay: string|null }|null,
 *   last: { day: string, openMs: number }|null }}  `cut` is null while nothing has cut the plan off; `last` is then the
 *   open the "Follow until" day leads to, or null when the calendar does not reach it yet
 */
export function daysOf({ plan, asOfMs }) {
  if (!isTracked(plan)) return { tracked: false, why: NOT_TRACKED_WHY.noFollowFacts };
  const followMs = Date.parse(plan.followedAt);
  if (!Number.isFinite(followMs) || !Number.isFinite(asOfMs)) return { tracked: false, why: NOT_TRACKED_WHY.noFollowMoment };
  if (!hasText(plan.symbol)) return { tracked: false, why: NOT_TRACKED_WHY.noStock };
  const followDay = etDayOfMs(followMs);
  const today = etDayOfMs(asOfMs);
  const first = firstOpenAfter(followMs);
  // the read's own day too: on a day the calendar does not hold, the latest night cannot be named, so nothing is said
  if (followDay === null || today === null || first === null || !holdsDay(today)) return { tracked: false, why: NOT_TRACKED_WHY.calendarMissing };
  const until = followUntilOf({ atFollow: plan.atFollow, followDay });

  // the earliest of the three ends. A stop or an ending on the "Follow until" day itself comes before that day's end
  const endedMs = Date.parse(plan.ended?.at);
  const endedDay = Number.isFinite(endedMs) ? etDayOfMs(endedMs) : null;
  let cut = null;
  let last;
  if (endedDay !== null && endedDay <= until.day) {
    const byCode = plan.ended.by !== ENDS.player;
    cut = { by: byCode ? ENDS.code : ENDS.player, at: plan.ended.at, atMs: endedMs, day: null, closeDay: byCode && isDay(plan.ended.day) ? plan.ended.day : null };
    last = firstOpenAfter(endedMs);
  } else {
    last = firstOpenAfterDay(until.day);
    if (endedDay !== null || today > until.day) cut = { by: ENDS.until, at: null, atMs: null, day: until.day, closeDay: null };
  }
  if (cut !== null && last === null) return { tracked: false, why: NOT_TRACKED_WHY.calendarMissing };
  return { tracked: true, followMs, followDay, first, until, cut, last };
}

// ── the two whole lines ──────────────────────────────────────────────────────

const noLine = (why, on = null, detail = null) => ({ result: null, final: false, asOf: null, deepestFall: null, why, on, detail });

/** The running peak and the deepest fall from it. The peak starts at the pretend amount itself. */
function fallMeter() {
  let peak = PRETEND;
  let fall = 0;
  return {
    see(value) {
      if (value > peak) peak = value;
      const f = (peak - value) / peak;
      if (f > fall) fall = f;
    },
    deepest: () => fall * 100,
  };
}

/**
 * All of the pretend amount into one symbol at the first day's open, held, and sold at the last day's open.
 * @param {object} a
 * @param {string[]} a.span           the market days seen, from the first open's day, oldest first
 * @param {string|null} a.lastDay     the last open's day, when something has cut the plan off
 * @param {Object<string, { open: number, close: number }>} a.prices
 * @param {Object<string, string>} a.breaks  day → why its raw price cannot be compared with the day before
 */
function wholeLineOf({ span, lastDay, prices, breaks }) {
  const meter = fallMeter();
  let units = null;
  let value = PRETEND;
  let asOf = null;
  for (const [i, day] of span.entries()) {
    if (breaks?.[day]) return noLine(breaks[day], day);
    const open = priceOf(prices?.[day]?.open);
    const close = priceOf(prices?.[day]?.close);
    if (day === lastDay) {
      if (open === null) return noLine(LINE_WHY.noPrice, day);
      value = units * open - costOf();
      meter.see(value);
      return { result: value - PRETEND, final: true, asOf: day, deepestFall: meter.deepest(), why: null, on: null, detail: null };
    }
    if (i === 0) {
      if (open === null) return noLine(LINE_WHY.noPrice, day);
      units = (PRETEND - costOf()) / open;
    }
    if (close === null) return noLine(LINE_WHY.noPrice, day);
    value = units * close;
    meter.see(value);
    asOf = day;
  }
  return { result: value - PRETEND, final: false, asOf, deepestFall: meter.deepest(), why: null, on: null, detail: null };
}

// ── the patterns found since the follow ──────────────────────────────────────

/** The stored sale of a followed case: its day and why, read off its ending; null while it has none (or it broke). */
function saleOf(kase) {
  const e = kase.ending;
  if (e?.kind === 'stop') return { day: e.sale?.session ?? null, reason: SALE_REASONS.stop, closeDay: e.stopCloseOn ?? e.session ?? null };
  if (e?.kind === 'time_limit') return { day: e.sale?.session ?? kase.saleSessionIfDue ?? null, reason: SALE_REASONS.tenSessions, closeDay: e.session ?? null };
  return null;
}

/**
 * Every pattern found for the plan since its follow, oldest first: does it add, is its entry check still to come, or why
 * it added nothing. What the scan decided is read off the stored case and never worked out again.
 * @returns {Array<{ caseId: string, ruleVersion: *, signalDay: string, entryDay: string|null, adds: boolean, pending: boolean,
 *   why: string|null, failed: string[]|null, caseWhy: string|null, coveredBy: string|null, scheduledSale: string|null,
 *   sale: object|null, brokenOn: string|null, brokenWhy: string|null }>}
 */
function foundOf({ cases, days, nights, health }) {
  const { followMs, followDay, until, cut } = days;
  const out = [];
  const inOrder = [...(Array.isArray(cases) ? cases : [])].filter((c) => isDay(c?.signalSession)).sort((a, b) => (a.signalSession < b.signalSession ? -1 : a.signalSession > b.signalSession ? 1 : 0));
  // the end cuts off new entries: the end of the "Follow until" day, whether or not that day has ended yet, or the moment
  // of a stop or of an ending by code
  const entersAfterTheEnd = (entryDay, entryOpenMs) => !((cut === null || cut.by === ENDS.until) ? entryDay <= until.day : entryOpenMs < cut.atMs);
  for (const c of inOrder) {
    // a signal before the follow's New York day is not the plan's: a Friday signal never adds to a Monday follow. It is
    // not listed: the row's own pattern line names its night, which is earlier than the day this piece says it was followed
    if (c.signalSession < followDay) continue;
    // a pattern found after the end is ignored
    if (cut !== null) {
      const found = cut.by === ENDS.until ? c.signalSession <= cut.day : (closeMsOf(c.signalSession) ?? Infinity) <= cut.atMs;
      if (!found) continue;
    }
    const item = {
      caseId: c.id, ruleVersion: c.scan ?? null, signalDay: c.signalSession, entryDay: isDay(c.entrySession) ? c.entrySession : null,
      adds: false, pending: false, why: null, failed: null, caseWhy: null, coveredBy: null,
      scheduledSale: isDay(c.saleSessionIfDue) ? c.saleSessionIfDue : null, sale: null, brokenOn: null, brokenWhy: null,
    };
    const counts = c.independence?.counts === true;
    if (!counts && hasText(c.independence?.first)) {
      item.why = NO_ADD.covered;
      item.coveredBy = c.independence.first;
    } else if (c.followed === false) {
      const atTheOpen = c.notFollowedWhy === 'fill_check' || c.notFollowedWhy === 'fill_check_not_judged';
      const entryOpenMs = openMsOf(item.entryDay);
      if (atTheOpen && entryOpenMs !== null && entersAfterTheEnd(item.entryDay, entryOpenMs)) {
        // what a case does after the end is ignored, and its entry check at an open after the end is one such thing: the
        // reason is the plan's end, whatever that check said later
        item.why = NO_ADD.afterTheEnd;
      } else if (c.notFollowedWhy === 'fill_check') {
        item.why = NO_ADD.entryCheckNotPassed;
        item.failed = Array.isArray(c.fillCheck?.failed) ? [...c.fillCheck.failed] : [];
      } else if (c.notFollowedWhy === 'fill_check_not_judged') {
        item.why = NO_ADD.notJudged;
        item.caseWhy = textOrNull(c.fillCheck?.why);
      } else {
        item.why = NO_ADD.neverFollowed;
        item.caseWhy = textOrNull(c.notFollowedWhy);
      }
    } else if (!counts) {
      item.why = NO_ADD.covered;
    } else {
      const entryOpenMs = openMsOf(item.entryDay);
      // the entry's open is strictly later than the follow
      if (entryOpenMs === null || !(entryOpenMs > followMs)) continue;
      const night = nights?.[c.signalSession];
      if (entersAfterTheEnd(item.entryDay, entryOpenMs)) item.why = NO_ADD.afterTheEnd;
      else if (!(night?.status === 'finished' && Date.parse(night.at) < entryOpenMs)) item.why = NO_ADD.nightLate;
      else if (!mayAddAt({ health, entryOpenMs })) item.why = NO_ADD.strained;
      else if (c.followed === true) {
        item.adds = true;
        item.sale = saleOf(c);
        if (c.ending !== null && c.ending !== undefined && item.sale === null) {
          item.brokenOn = isDay(c.ending.session) ? c.ending.session : item.entryDay;
          item.brokenWhy = textOrNull(c.ending.why);
        }
      } else {
        item.pending = true;
        item.why = NO_ADD.pending;
      }
    }
    out.push(item);
  }
  return out;
}

/**
 * The signal nights whose stored record decides whether a case adds: the night of every case that reaches that rule, and
 * of no other. The reader asks for these once it has seen the cases.
 * @param {{ plan: object, asOfMs: number, cases: object[] }} a
 * @returns {string[]}
 */
export function nightsAskedOf({ plan, asOfMs, cases }) {
  const days = daysOf({ plan, asOfMs });
  if (!days.tracked) return [];
  // with no night's record handed, every case that reaches the night's rule stops at it
  return foundOf({ cases, days, nights: {}, health: [] }).filter((f) => f.why === NO_ADD.nightLate).map((f) => f.signalDay);
}

// ── the plan's own line ──────────────────────────────────────────────────────

/**
 * The plan's line, walked day by day: the starter at the first open, each addition at its entry's open with the cash that
 * is there, each addition's sale at its stored sale day's open, and everything left at the last open.
 * @returns {{ line: object, events: object[], held: object|null, lastSale: object|null, reached: string|null, bought: Set<string>,
 *   exposure: object|null, split: object|null }}  `reached`: the last day the line could be walked to (the earlier of
 *   the prices' day and the cases' night), wherever it stopped; `bought`: the cases it added at
 */
function planLineOf({ span, lastDay, prices, breaks, starter, found, family, casesNight }) {
  const events = [];
  const bought = new Set();
  let reached = null;
  const stopped = (line, held = null, lastSale = null) => ({ line, events, held, lastSale, reached, bought, exposure: null, split: null });

  // how far the cases reach: a day's close needs the cases of that night; the last sale needs them through the day before
  let walk = span;
  if (family !== null) {
    if (!isDay(casesNight)) return stopped(noLine(LINE_WHY.casesNotIn));
    walk = span.filter((d, i) => d <= casesNight || (d === lastDay && i > 0 && span[i - 1] <= casesNight));
    if (walk.length === 0) return stopped(noLine(LINE_WHY.casesNotIn));
  }
  reached = walk[walk.length - 1];

  const entries = new Map(found.filter((f) => f.adds || f.pending).map((f) => [f.entryDay, f]));
  const meter = fallMeter();
  let cash = PRETEND;
  let starterUnits = 0;
  let addUnits = 0;
  let held = null;
  let lastSale = null;
  let value = PRETEND;
  let asOf = null;
  let price = null;
  let closes = 0;
  let closesAtFull = 0;
  let investedShares = 0;
  let reachedFull = false;
  let final = false;

  for (const [i, day] of walk.entries()) {
    // a held addition whose own sale day has come, on a night the cases are in, and whose stored ending has not: the
    // ending is late, or the scan left the case. Either way its sale day is not known, and it is never counted here.
    // Late data is a state and never a result: the line says nothing from that day on
    if (held !== null && held.sale === null && held.brokenOn === null && held.scheduledSale !== null && held.scheduledSale <= day && day <= casesNight) {
      return stopped(noLine(LINE_WHY.additionEndingNotIn, held.scheduledSale), held, lastSale);
    }
    if (breaks?.[day]) return stopped(noLine(breaks[day], day), held, lastSale);
    const open = priceOf(prices?.[day]?.open);
    const close = priceOf(prices?.[day]?.close);
    const noPrice = () => stopped(noLine(LINE_WHY.noPrice, day), held, lastSale);

    if (day === lastDay) {
      if (open === null) return noPrice();
      const back = (starterUnits + addUnits) * open - costOf();
      value = cash + back;
      meter.see(value);
      events.push({ kind: EVENTS.lastSale, day, price: open, amount: back });
      held = null;
      asOf = day;
      price = open;
      final = true;
      break;
    }
    if (i === 0 && starter > 0) {
      if (open === null) return noPrice();
      starterUnits = (starter - costOf()) / open;
      cash -= starter;
      events.push({ kind: EVENTS.starterBuy, day, price: open, amount: starter });
    }
    // an addition's own sale: only the added shares. The starter stays
    if (held !== null && held.sale?.day === day) {
      if (open === null) return noPrice();
      const back = addUnits * open - costOf();
      cash += back;
      addUnits = 0;
      lastSale = { day, reason: held.sale.reason, closeDay: held.sale.closeDay, caseId: held.caseId };
      events.push({ kind: EVENTS.additionSale, day, price: open, amount: back, reason: held.sale.reason, closeDay: held.sale.closeDay, caseId: held.caseId, ruleVersion: held.ruleVersion });
      held = null;
    }
    const entry = entries.get(day);
    if (entry !== undefined) {
      if (held !== null) {
        // one at a time: while an addition is held this one adds nothing, whatever its entry check says or will say
        entry.adds = false;
        entry.pending = false;
        entry.why = NO_ADD.held;
      } else if (entry.pending) {
        // its entry check is not in yet: whether the plan added at this open is not known, so the line says nothing from here
        return stopped(noLine(LINE_WHY.entryCheckPending, day), held, lastSale);
      } else {
        if (open === null) return noPrice();
        // the cash that is there, never more: after a sale, only what came back
        const put = cash;
        addUnits = (put - costOf()) / open;
        cash -= put;
        held = entry;
        bought.add(entry.caseId);
        reachedFull = true;
        events.push({ kind: EVENTS.additionBuy, day, price: open, amount: put, caseId: entry.caseId, ruleVersion: entry.ruleVersion });
      }
    }
    // the scan could not follow the held case across this day: it has no sale day, so the plan's line has no result
    if (held !== null && held.brokenOn !== null && held.brokenOn <= day) return stopped(noLine(LINE_WHY.additionBroken, held.brokenOn, held.brokenWhy), held, lastSale);
    if (close === null) return noPrice();
    const shares = (starterUnits + addUnits) * close;
    value = cash + shares;
    meter.see(value);
    closes += 1;
    if (held !== null) closesAtFull += 1;
    investedShares += shares / value;
    asOf = day;
    price = close;
  }

  const result = value - PRETEND;
  // the starter's part is its share of the whole stock line's result at the same moment; the rest is the added shares'
  const starterPart = starterUnits * price - (starterUnits > 0 ? starter : 0);
  return {
    line: { result, final, asOf, deepestFall: meter.deepest(), why: null, on: null, detail: null },
    events,
    held,
    lastSale,
    reached,
    bought,
    exposure: { atFull: closes > 0 ? closesAtFull / closes : null, invested: closes > 0 ? investedShares / closes : null, reachedFull },
    split: { starter: starterPart, added: result - starterPart },
  };
}

// ── where it stands ──────────────────────────────────────────────────────────

/**
 * The stored sale day of a held addition, while it is still ahead: the stored case has no ending, and the day is later than
 * the last day the plan's line could be walked to. A day that has come is never "ahead".
 * THE STATE SENDS THIS DAY AS THE CASE STORED IT, also when the plan's own last open comes first: the page asks for the
 * "full position with its scheduled sale day", and that day "comes from the stored case's own schedule and ending, and is
 * never counted again here". `days.lastOpen` is then the earlier of the two, and page 2 compares them ("unless it ends
 * sooner").
 * @param {{ held: object|null, reached: string|null }} walked
 */
const storedSaleAheadOf = ({ held, reached }) => (held !== null && held.sale === null && held.brokenOn === null && held.scheduledSale !== null
  && reached !== null && held.scheduledSale > reached ? held.scheduledSale : null);

/**
 * The scheduled sale as an EVENT still ahead: the stored day, where it comes before the plan's own last open. An addition
 * whose day is the last open or later is sold with everything else in the one last sale: "Later case events are ignored",
 * so its own day is no sale of this plan's and is not listed as one.
 * @param {{ held: object|null, reached: string|null }} walked
 * @param {{ day: string }|null} last  the plan's last open, or null where the calendar does not reach it yet
 */
const saleEventAheadOf = (walked, last) => {
  const day = storedSaleAheadOf(walked);
  return day !== null && (last === null || day < last.day) ? day : null;
};

/**
 * The state while nothing has cut the plan off, from what the plan's line saw. WHERE THE LINE HAS NO RESULT (its `why` and
 * `on` say so) THE STATE IS THE LAST ONE THE LINE KNEW, the day before it stopped.
 */
function runningStateOf({ walked, found, family, health, asOfMs, seenTo }) {
  const { held, lastSale } = walked;
  if (held !== null) return { id: STATES.fullPosition, since: held.entryDay, scheduledSale: storedSaleAheadOf(walked), caseId: held.caseId };
  const pending = found.find((f) => f.pending);
  if (pending) return { id: STATES.entryCheckPending, signalDay: pending.signalDay, entryDay: pending.entryDay, caseId: pending.caseId };
  // a plan with no pattern family never adds, strained or not: it says so first
  const since = family === null ? null : strainedSince({ health, asOfMs });
  if (since !== null) return { id: STATES.notAddingWhileStrained, since };
  // the latest thing that happened: an addition's sale, or an entry check that did not pass
  const failed = found.filter((f) => f.why === NO_ADD.entryCheckNotPassed && f.entryDay !== null && f.entryDay <= seenTo).pop() ?? null;
  if (lastSale !== null && (failed === null || lastSale.day >= failed.entryDay)) {
    return { id: lastSale.reason === SALE_REASONS.stop ? STATES.backAfterStop : STATES.backAfterTen, day: lastSale.day, closeDay: lastSale.closeDay, caseId: lastSale.caseId };
  }
  if (failed !== null) return { id: STATES.entryCheckNotPassed, day: failed.entryDay, failed: failed.failed, caseId: failed.caseId };
  return { id: family === null ? STATES.starterOnlyNoFamily : STATES.starterOnly };
}

const ENDED_STATES = Object.freeze({ [ENDS.player]: STATES.endedByPlayer, [ENDS.code]: STATES.endedByCode, [ENDS.until]: STATES.endedOnFollowUntil });

/**
 * The state once something has cut the plan off. Late data is a state and never a result: the plan is called ended only
 * when its own line has reached the last open, or cannot (a gap, with its reason on the line).
 */
function endedStateOf({ cut, last, walked, found, seenTo, asOfMs }) {
  const waiting = (opened) => ({ id: STATES.waitingLastOpen, by: cut.by, lastOpen: last.day, opened });
  // the last open's price is not in yet
  if (seenTo !== last.day) return waiting(asOfMs >= last.openMs);
  const { line } = walked;
  // an entry check that is not in yet: whether the plan added at that open is not known, so its last sale is not either
  if (line.why === LINE_WHY.entryCheckPending) {
    const pending = found.find((f) => f.pending && f.entryDay === line.on) ?? null;
    return { id: STATES.entryCheckPending, signalDay: pending?.signalDay ?? null, entryDay: line.on, caseId: pending?.caseId ?? null };
  }
  // the last price is in and the cases of the plan's last days are not, or a held addition's ending is not: its own line
  // has not reached the last open yet
  if (!line.final && (line.why === null || line.why === LINE_WHY.casesNotIn || line.why === LINE_WHY.additionEndingNotIn)) return waiting(true);
  return { id: ENDED_STATES[cut.by], ...(cut.by === ENDS.until ? { day: cut.day } : { at: cut.at, closeDay: cut.closeDay }), lastOpen: last.day };
}

/**
 * One followed plan's tracked numbers.
 * @param {object} a
 * @param {object} a.plan  what the model reads of the plan, and nothing else of it:
 *   `symbol`      its stock
 *   `followedAt`  the follow moment, an ISO time
 *   `atFollow`    what it kept at the follow: `{ family, sectorFund: { fund, listVersion }|null, until: { day, from }|null }`.
 *                 A plan without it is not tracked
 *   `archetype`   the archetype kept with the plan, named in the result
 *   `setup`       null for a research-led plan; a plan that began from a setup has no starter
 *   `ended`       null, or `{ at, by: 'player'|'code', day }`: the recorded end time, and for an ending by code the close
 *                 that set it off
 * @param {number} a.asOfMs            the moment the read was made. The model reads no clock
 * @param {string|null} a.through      the last market day whose nightly prices are in, or null
 * @param {{ stock: object, fund: object|null }} a.prices   each: day → `{ open, close }`, raw
 * @param {{ stock: object, fund: object|null }} a.breaks   each: day → why that day's raw price cannot be compared with
 *                                     the day before (or, on the first day, cannot be taken on trust)
 * @param {object[]|null} a.cases      the stored cases of the plan's stock in the family kept at the follow
 * @param {string|null} a.casesNight   the night those cases stand as of
 * @param {Object<string, { status: string, at: string }|null>} a.nights  a signal night → its stored record
 * @param {{ at: string, state: string }[]} a.health  the plan's health by night, as it was recorded (a history, never
 *                                     today's state alone)
 */
export function trackedOf({ plan, asOfMs, through = null, prices = {}, breaks = {}, cases = null, casesNight = null, nights = {}, health = [] }) {
  const head = { version: TRACKING_VERSION, archetype: textOrNull(plan?.archetype), family: textOrNull(plan?.atFollow?.family), costs: COSTS };
  const days = daysOf({ plan, asOfMs });
  if (!days.tracked) return { ...head, state: { id: STATES.notTracked, why: days.why } };
  const { first, until, cut, last } = days;
  const starter = starterOf(plan);
  const end = cut === null ? null : { by: cut.by, at: cut.at, day: cut.day, closeDay: cut.closeDay };
  const base = { ...head, starter, days: { followed: days.followDay, firstOpen: first.day, until, lastOpen: last?.day ?? null, end } };
  const nothingYet = (state) => ({ ...base, state, asOf: null, lines: null, exposure: null, split: null, events: [], patterns: [] });

  // the end comes before any open: no line ever begins. (Before that evening's midnight nothing has cut the plan off yet,
  // so its days name no end: a stop by the player may still come first)
  if (last !== null && last.day <= first.day) return nothingYet({ id: STATES.endedBeforeAnyOpen, by: cut?.by ?? ENDS.until });
  // the first open's price is not in yet
  const seenTo = isDay(through) && through >= first.day ? (cut !== null && last.day < through ? last.day : through) : null;
  if (seenTo === null) {
    return nothingYet(cut !== null
      ? { id: STATES.waitingLastOpen, by: cut.by, lastOpen: last.day, opened: asOfMs >= last.openMs }
      : { id: STATES.waitingFirstOpen, firstOpen: first.day, opened: asOfMs >= first.openMs });
  }
  const span = sessionsBetween(first.day, seenTo);
  if (span === null) return { ...head, state: { id: STATES.notTracked, why: NOT_TRACKED_WHY.calendarMissing } };
  const lastDay = cut === null ? null : last.day;

  const stock = wholeLineOf({ span, lastDay, prices: prices.stock, breaks: breaks.stock });
  const kept = plan.atFollow.sectorFund;
  const fund = hasText(kept?.fund)
    ? { symbol: kept.fund, listVersion: kept.listVersion ?? null, ...wholeLineOf({ span, lastDay, prices: prices.fund, breaks: breaks.fund }) }
    : { symbol: null, listVersion: null, ...noLine(LINE_WHY.fundNotKept) };

  const family = head.family;
  const found = family === null ? [] : foundOf({ cases, days, nights, health });
  const walked = planLineOf({ span, lastDay, prices: prices.stock, breaks: breaks.stock, starter, found, family, casesNight });

  const state = cut === null
    ? runningStateOf({ walked, found, family, health, asOfMs, seenTo: walked.line.asOf ?? seenTo })
    : endedStateOf({ cut, last, walked, found, seenTo, asOfMs });

  const events = [...walked.events];
  // an addition still held, whose own sale day is still ahead and comes before the plan's last open: the sale the
  // schedule still holds
  const ahead = saleEventAheadOf(walked, last);
  if (ahead !== null) {
    events.push({ kind: EVENTS.scheduledSale, day: ahead, caseId: walked.held.caseId, ruleVersion: walked.held.ruleVersion });
  }
  // the line stopped before it came to a case that would have added: nothing was added, and the pattern says why
  if (walked.line.result === null) {
    for (const f of found) {
      if (f.adds && !walked.bought.has(f.caseId)) {
        f.adds = false;
        f.why = NO_ADD.lineStopped;
      }
    }
  }
  // (no rule stamp here: the page asks it of each addition, and the events carry it. A pattern that added nothing is named by its case)
  const patterns = found.filter((f) => !f.adds).map((f) => ({ caseId: f.caseId, signalDay: f.signalDay, entryDay: f.entryDay, why: f.why, failed: f.failed, caseWhy: f.caseWhy, coveredBy: f.coveredBy }));

  return { ...base, state, asOf: walked.line.asOf, lines: { plan: walked.line, stock, fund }, exposure: walked.exposure, split: walked.split, events, patterns };
}
