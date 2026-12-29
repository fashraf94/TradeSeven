// api/_utils/archetypeSentence/packet.js
//
// Beta task 6.1, session 1 — THE FACT PACKET, built by one pure function from plain values: no clock, no store, no
// network. The same values give the same packet, so an exam case and a night of production are built alike.
//
// PACKET /2 HOLDS THE READ AND THE PLAN'S OWN DATES, AND NOTHING ELSE (the plan thread, 27 Dec 2026):
//   the read      code's answer for the player's archetype, its reason, its fixed line and the row's stored checks
//   readings      the night's numbers, each with the page's own name for it
//   closeAgainst  where the close stands against a reading, as a percent of that reading
//   levels        the stop and the target of a found setup, and each one's size as a percent of the close
//   cover         the Diversifier's: whether the player's other followed plans already sit in the stock's sector
//   plan          the day the plan was followed and its next check, from the plan's own document
// NOTHING OF THE FACT SHEET: not the plan's health, not a move against the sector fund or the market fund from it, not
// the next report date, not the close on the day it was followed, not an owed check. They are left out, not marked "not
// known": no sentence speaks of them. The builder takes no sheet, and a key it does not know is refused.
//
// THE PACKET NAMES NO STOCK, NO COMPANY, NO SECTOR AND NO FUND. Every number is a text in the form the page writes it,
// so a sentence can copy it. Every date comes twice: `date` for code and `text` for the sentence.
//
// NOTHING IS JUDGED HERE. The answer is the read's, each number is read off the stored row by the read's own rules, and
// each size is made by the page's own function.

import {
  CHECK_IDS, CLOSE_AGAINST, CODES, COVER_KEYS, EXAMINED_FAMILIES, INPUT_KEYS, ISO_DAY, ITS_SECTOR, NOT_KNOWN_PATHS, PACKET_VERSION, PLAN_KEYS, READINGS, REFUSALS,
  SENTENCE_ANSWERS, SIDES, WHY, frozen, hasText, isObject,
} from './model.js';
import {
  READ_FAMILIES, READ_LINES, VOLUME_FLOOR, dayText, filled, getSessionForDate, percentText, priceText, ratioOf, readOf, reading, sizeText, unitsOf, valueOf,
  volumeMultiple,
} from './source.js';

const refuse = (refused) => Object.freeze({ ok: false, refused });
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
/** A day both ways, or null when it is no day of the calendar. */
const dayOf = (date) => { const text = hasText(date) && ISO_DAY.test(date) ? dayText(date) : null; return text === null ? null : { date, text }; };

/** The row's stored check that the volume's multiple is held to (the read's own rule: what is written never says otherwise). */
const VOLUME_CHECK = 'breakout_volume';

/** One reading: its number and its text, by the read's own rules, or null when the row does not hold it. */
function readOne(key, spec, { row, said }) {
  if (spec.format === 'price') return valueOf(row, key, reading(spec.from));
  if (spec.from === 'multiple') {
    const holds = said.checks.find((c) => c.id === VOLUME_CHECK)?.holds;
    return typeof holds === 'boolean' ? valueOf(row, key, volumeMultiple(holds)) : null;
  }
  if (spec.from === 'floor') return valueOf(row, key, VOLUME_FLOOR);
  // a move over 20 sessions: the row's own fraction, written as the page's steps write it
  const stored = row.readings?.[spec.from];
  const text = isObject(stored) && isNumber(stored.value) && !Object.hasOwn(stored, 'why') ? percentText(stored.value) : null;
  return text === null ? null : { value: stored.value, text };
}

/**
 * Where the close stands against one reading, and how far, as a percent OF THAT READING: the plan page's own size
 * function (sizeText, through source.js). Exactly at it is `0.0`. Null for a distance the page's function cannot say: that
 * gap is then left out.
 *
 * A stop's and a target's size are distances from the close, and stay percents of it (levelsOf). So where the target is the
 * 20-session high the packet holds two percents for one gap, one of the close and one of the high, and both are true.
 */
function againstOf(close, value) {
  const [c, v] = [unitsOf(close, 8), unitsOf(value, 8)];
  if (c === null || v === null) return null;
  if (c === v) return { side: SIDES.at, percent: '0.0' };
  const percent = sizeText(Math.abs(value - close), value);
  return percent === null ? null : { side: c > v ? SIDES.above : SIDES.under, percent };
}

/**
 * The levels as the read shows them. Null where the read draws none (no setup that night). Not known, marked in place,
 * where the read itself says so: the whole of them, or the target alone. The sizes are the row's own stored distances
 * over its own close, as the page's two tiles write them; a size the page's function cannot say is left out.
 * @returns {object|null|undefined} undefined when the read's not-known is not on this folder's list
 */
function levelsOf({ row, said }) {
  const why = (what) => said.notKnown.find((n) => n.what === what)?.why ?? null;
  if (said.levels === null) {
    const none = why('levels');
    if (none === null) return null;
    return [WHY.noLevelsRule, WHY.noLevels].includes(none) ? { notKnown: none } : undefined;
  }
  const stop = priceText(said.levels.stop);
  const target = said.levels.target === null ? null : priceText(said.levels.target);
  if (stop === null || !isObject(row.levels) || (said.levels.target === null && why('target') !== WHY.noTarget)) return undefined;
  const { close, risk, reward, ratio } = row.levels;
  const out = { stop, target: target ?? { notKnown: WHY.noTarget } };
  const stopSize = sizeText(risk, close);
  if (stopSize !== null) out.stopSize = stopSize;
  if (target !== null) {
    const targetSize = sizeText(reward, close);
    if (targetSize !== null) out.targetSize = targetSize;
    const both = ratioOf(ratio);
    if (both !== null) Object.assign(out, { targetOverStop: both.text, targetCloser: both.closer });
  }
  return out;
}

const isLeap = (year) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
const daysIn = (year, month) => (month === 2 ? (isLeap(year) ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31);
const two = (n) => String(n).padStart(2, '0');
/** The calendar day after `date`, in whole numbers: no clock and no calendar of the machine's is asked. */
function nextDay(date) {
  const [year, month, day] = date.split('-').map(Number);
  if (day < daysIn(year, month)) return `${date.slice(0, 8)}${two(day + 1)}`;
  return month < 12 ? `${date.slice(0, 5)}${two(month + 1)}-01` : `${String(year + 1).padStart(4, '0')}-01-01`;
}
/** The furthest ahead a count of sessions is made: about three years of days. Past it the date is handed with no count. */
const COUNT_DAYS_MAX = 1100;
/**
 * How many market sessions lie from the night to `date`, the night not counted and `date` counted: the session after
 * the night is 1. Null when `date` is no session, or the calendar of record does not reach it: then no count is handed.
 */
function sessionsTo(night, date) {
  if (getSessionForDate(date)?.isTradingDay !== true) return null;
  let count = 0;
  let d = night;
  for (let i = 0; i < COUNT_DAYS_MAX && d < date; i += 1) {
    d = nextDay(d);
    const s = getSessionForDate(d);
    if (s === null) return null;
    if (s.isTradingDay === true) count += 1;
  }
  return d === date ? count : null;
}
/** The plan's next check as the packet holds it: both ways, with the count of sessions where there is one; or not known. */
function nextCheckOf(night, nextCheck) {
  if (nextCheck === null) return { notKnown: WHY.noNextCheck };
  const sessions = sessionsTo(night.date, nextCheck.date);
  return sessions === null ? nextCheck : { ...nextCheck, sessions };
}

/**
 * The packet for one stock on one night.
 * @param {object} input  these keys and no other:
 *   family   the scan family of the player's archetype: one of EXAMINED_FAMILIES
 *   row      the stored scan row of the stock for that family and night, as the scan wrote it
 *   cover    for a family whose read takes it: `{ funds, unknown }`, the sector funds the player's other followed plans
 *            sit in, and those that could not be read. Null for the others
 *   plan     `{ followedDay, nextCheckDate }` from the plan's own document: the day it was followed, and its next
 *            check's date or null. A check day that has passed is not handed in (the gatherer's rule, session 3)
 * @returns {{ ok: true, packet: object, versions: object } | { ok: false, refused: string }}
 */
export function packetOf(input) {
  if (!isObject(input)) return refuse(REFUSALS.input);
  const { family, row, cover = null, plan } = input;
  // first of all: a family that has had no exam reaches nothing below, whatever else was handed in
  if (!EXAMINED_FAMILIES.includes(family) || !Object.hasOwn(READ_FAMILIES, family) || !Object.hasOwn(CODES, family)) return refuse(REFUSALS.notExamined);
  if (!onlyKeys(input, INPUT_KEYS)) return refuse(REFUSALS.input);
  if (!isObject(row) || !hasText(row.symbol) || !hasText(row.session)) return refuse(REFUSALS.input);
  const needsCover = READ_FAMILIES[family].needsCover === true;
  const coverOk = needsCover
    ? isObject(cover) && onlyKeys(cover, COVER_KEYS) && Array.isArray(cover.funds) && cover.funds.every(hasText) && (cover.unknown === undefined || Array.isArray(cover.unknown))
    : cover === null;
  if (!coverOk) return refuse(REFUSALS.input);
  if (!isObject(plan) || !onlyKeys(plan, PLAN_KEYS)) return refuse(REFUSALS.input);
  const night = dayOf(row.session);
  const followed = dayOf(plan.followedDay);
  const nextCheckDate = plan.nextCheckDate ?? null;
  const nextCheck = nextCheckDate === null ? null : dayOf(nextCheckDate);
  if (night === null || followed === null || (nextCheckDate !== null && nextCheck === null)) return refuse(REFUSALS.input);
  if (nextCheck !== null && !(nextCheck.date > night.date)) return refuse(REFUSALS.nextCheck);

  // code's answer: the read's, made from the stored row alone
  const said = readOf({ family, symbol: row.symbol, door: { state: 'computed', night: row.session, row }, cover: needsCover ? cover : null });
  if (!SENTENCE_ANSWERS.includes(said.answer)) return refuse(REFUSALS.noSentence);
  const listed = Object.hasOwn(CODES[family], said.code) ? CODES[family][said.code] : null;
  if (listed === null || listed.answer !== said.answer || listed.reason !== said.reason || !hasText(said.line)) return refuse(REFUSALS.read);

  // code's line as the player reads it, with the sector's name written as "its sector" (ruling 3)
  let line = said.line;
  if (Object.hasOwn(said.facts, 'sector')) {
    if (filled(READ_LINES[said.code], said.facts) !== said.line) return refuse(REFUSALS.read);
    line = filled(READ_LINES[said.code], { ...said.facts, sector: { text: ITS_SECTOR } });
  }

  // the row's own stored checks, each holding or not: carried by their ids, never judged again. Their two sides are left
  // out: they are the rule's inner numbers, in mixed units
  const checks = CHECK_IDS[family].map((id) => ({ id, holds: said.checks.find((c) => c.id === id)?.holds }));
  if (said.checks.length !== checks.length || checks.some((c) => typeof c.holds !== 'boolean')) return refuse(REFUSALS.read);

  const readings = {};
  const numbers = {};
  for (const [key, spec] of Object.entries(READINGS[family])) {
    const v = readOne(key, spec, { row, said });
    if (v === null || !hasText(v.text)) return refuse(REFUSALS.reading);
    readings[key] = { name: spec.name, text: v.text };
    numbers[key] = v.value;
  }
  const closeAgainst = {};
  for (const key of CLOSE_AGAINST[family]) {
    const gap = againstOf(numbers.close, numbers[key]);
    if (gap !== null) closeAgainst[key] = gap;
  }
  const levels = levelsOf({ row, said });
  if (levels === undefined) return refuse(REFUSALS.read);

  const packet = {
    packet: PACKET_VERSION,
    family,
    night,
    read: { answer: said.answer, code: said.code, reason: said.reason, line, checks },
    readings,
    closeAgainst,
    levels,
    ...(listed.sectorCovered === null ? {} : { cover: { sectorCovered: listed.sectorCovered } }),
    plan: { followed, nextCheck: nextCheckOf(night, nextCheck) },
  };
  return Object.freeze({ ok: true, packet: frozen(packet), versions: frozen({ packet: PACKET_VERSION, ...said.versions }) });
}

const isMarked = (v) => isObject(v) && Object.hasOwn(v, 'notKnown');
/** The paths of a packet that are marked not known, in the list's own order: what the model's `notKnown` must equal. */
export function notKnownOf(packet) {
  return [
    isMarked(packet.levels) ? NOT_KNOWN_PATHS.levels : null,
    isObject(packet.levels) && isMarked(packet.levels.target) ? NOT_KNOWN_PATHS.target : null,
    isMarked(packet.plan?.nextCheck) ? NOT_KNOWN_PATHS.nextCheck : null,
  ].filter((p) => p !== null);
}
