// api/_utils/offeredDirections/words.js
//
// Pilot build S2 — FILLS A LINE'S BLANKS. Pure: the lines themselves, and every word in them, are lines.js's. A line
// with a blank it cannot fill is no line at all (null), never a line with a hole.

import { DAY_LINE, MONTH_NAMES, PERCENT_LINE, SECTOR_NAMES, SIGNS, WEEKDAY_NAMES, WHY_LINES } from './lines.js';

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const BLANK = /\{(\w+)\}/g;
const DAY_MS = 86_400_000;

/**
 * `line` with each `{blank}` filled from `blanks`, or null when one is not there, is not text, or is empty (but for a
 * blank named in `mayBeEmpty`: a move of zero has no sign).
 */
export function fill(line, blanks, mayBeEmpty = []) {
  let whole = true;
  const out = line.replace(BLANK, (_all, name) => {
    const value = Object.hasOwn(blanks, name) ? blanks[name] : null;
    if (typeof value !== 'string' || (value === '' && !mayBeEmpty.includes(name))) {
      whole = false;
      return '';
    }
    return value;
  });
  return whole ? out : null;
}

/** A day written YYYY-MM-DD as numbers (its weekday, 0 for Sunday; its count of days since 1 Jan 1970), or null. */
export function dayPartsOf(night) {
  const m = typeof night === 'string' ? ISO_DAY.exec(night) : null;
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const at = new Date(Date.UTC(year, month - 1, day));
  if (at.getUTCFullYear() !== year || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return null;
  return { year, month, day, weekday: at.getUTCDay(), days: Math.round(at.getTime() / DAY_MS) };
}

/** A market night in words, or null when it is not a day. */
export function dayText(night) {
  const p = dayPartsOf(night);
  return p ? fill(DAY_LINE, { weekday: WEEKDAY_NAMES[p.weekday], month: MONTH_NAMES[p.month - 1], day: String(p.day) }) : null;
}

/** A move given in whole tenths of a percent, as it is shown: signed, to one decimal. Null for anything else. */
export function percentText(tenths) {
  if (!Number.isInteger(tenths)) return null;
  const size = Math.abs(tenths);
  const sign = tenths > 0 ? SIGNS.up : tenths < 0 ? SIGNS.down : SIGNS.none;
  return fill(PERCENT_LINE, { sign, whole: String(Math.trunc(size / 10)), tenth: String(size % 10) }, ['sign']);
}

/**
 * A slot's reason line from its stored blanks, or null when the code is not a line's or a blank is not there.
 *   sector_move    { sectorId, sectorTenths, marketTenths, night }
 *   unusual_moves  { sectorId, count, listed, night }
 */
export function whyLineOf(code, blanks) {
  if (typeof code !== 'string' || !Object.hasOwn(WHY_LINES, code) || blanks === null || typeof blanks !== 'object') return null;
  const sector = typeof blanks.sectorId === 'string' && Object.hasOwn(SECTOR_NAMES, blanks.sectorId) ? SECTOR_NAMES[blanks.sectorId] : null;
  const day = dayText(blanks.night);
  if (sector === null || day === null) return null;
  if (code === 'sector_move') {
    const sectorMove = percentText(blanks.sectorTenths);
    const marketMove = percentText(blanks.marketTenths);
    return sectorMove === null || marketMove === null ? null : fill(WHY_LINES.sector_move, { sector, sectorMove, marketMove, day });
  }
  const { count, listed } = blanks;
  if (!Number.isInteger(count) || !Number.isInteger(listed) || count < 1 || listed < count) return null;
  return fill(WHY_LINES.unusual_moves, { sector, count: String(count), listed: String(listed), day });
}
