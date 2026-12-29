// api/_utils/offeredDirections/chooser.js
//
// Pilot build S2 — CODE CHOOSES (rule 1). No model, no clock, no database: the three are a pure function of the night,
// the catalogue and the stored facts handed in. The same night and the same facts always give the same three.
//
//   slot one    the sector whose fund moved furthest from the market fund over the last 20 market days, up or down, on
//               the numbers as they are shown. Its line states the two moves. A sector fund whose move is not known
//               is not in the choice, and `missing` says some were not known.
//   slot two    the sector with the highest SHARE of its listed stocks marked for an unusually large move that night,
//               among sectors with at least UNUSUAL_FLOOR marked, never slot one's sector. Its line states the count.
//   slot three  the calendar rotation. No line.
// A slot whose facts are not in, or that no sector qualifies for, takes its own place in the rotation and has no line;
// `missing` says why. No entry is offered twice in a night; none that was offered the market night before, unless fewer
// than three others are left; and the three are from different sectors where that is possible. A tie between sectors, and
// the entry taken inside a sector, go by a hash of the rule's version, the night and the name (whole strings compared:
// no remainder is taken of it).
//
// A SLOT OF THE ROTATION STEPS ALONG THE NIGHT'S LANE (model.js, THE LANES): from its own place, every ROTATION_LANES-th
// place on, to the first entry that fits. Only when no entry of the lane fits does it go through the whole order, place
// by place. With this catalogue and what one night can bar, the lane always has one: a test tries every case.
//
// A HELD ENTRY IS OFFERED BY NO SLOT (model.js HELD_IDS). The chooser takes from the entries ON OFFER, so slots one and two
// never see one; the rotation's order stays the whole catalogue's, and a slot whose place is a held entry's steps on along
// its lane, as it steps past a barred one.
//
// WHAT A NIGHT SHOWS BEFORE ITS FACTS ARE IN (shownEarlyIds) is its three rotation places, stepped past what the market
// night before STORED and past nothing else. So it can be worked out again on any later day from that one stored night.

import { createHash } from 'node:crypto';
import { ON_OFFER, ROTATION_ORDER } from './catalogue.js';
import { MISSING, OFFERED_COUNT, OFFERED_DIRECTIONS_VERSION, ROTATION_LANES, ROTATION_SPREAD, UNUSUAL_FLOOR, WHY_CODES } from './model.js';
import { dayPartsOf } from './words.js';

/** The hash a tie is settled by. */
export const hashOf = (night, name) => createHash('sha256').update(`${OFFERED_DIRECTIONS_VERSION}|${night}|${name}`, 'utf8').digest('hex');
const byHash = (night, nameOf) => (a, b) => {
  const [x, y] = [hashOf(night, nameOf(a)), hashOf(night, nameOf(b))];
  return x < y ? -1 : x > y ? 1 : 0;
};

/**
 * The night's place in the rotation: the weekdays from Monday 5 Jan 1970 up to it (a market night is a weekday; a
 * weekend day would stand at its Friday). Null when it is not a day. No holiday is counted out: a holiday has no night,
 * so its place is simply never used.
 */
export function rotationPlaceOf(night) {
  const p = dayPartsOf(night);
  if (!p) return null;
  const sinceMonday = p.days - 4; // 1 Jan 1970 was a Thursday
  return Math.floor(sinceMonday / 7) * 5 + Math.min(((sinceMonday % 7) + 7) % 7, 4);
}

/** The night's lane in the rotation (model.js, THE LANES): 0 to ROTATION_LANES - 1, or null when it is not a day. */
export function rotationLaneOf(night) {
  const place = rotationPlaceOf(night);
  return place === null ? null : ((place % ROTATION_LANES) + ROTATION_LANES) % ROTATION_LANES;
}

const at = (order, i) => order[((i % order.length) + order.length) % order.length];

/**
 * The three PLACES a night with no facts starts from, as ids: slot one's, slot two's and slot three's. A place can be a
 * held entry's, or one the night before offered: what the night then shows is shownEarlyIds'.
 */
export function rotationOnlyIds(night, order = ROTATION_ORDER) {
  const place = rotationPlaceOf(night);
  if (place === null || order.length === 0) return [];
  return [at(order, place + ROTATION_SPREAD), at(order, place + 2 * ROTATION_SPREAD), at(order, place)];
}

/**
 * The night's three.
 *   sectorMoves  basis.js sectorMovesOf's answer, or null when the night's facts are not in
 *   marks        basis.js marksOf's answer, or null when the night's facts are not in
 *   listed       how many listed stocks each sector has
 *   before       the ids offered the market night before
 *   catalogue    the entries to take from: those on offer
 *   order        the rotation's order: the whole catalogue's, a held entry's place in it kept
 * `{ offered: [{ slot, id, whyCode, blanks }], missing: [code] }`, slot one first.
 */
export function chooseOffered({ night, sectorMoves = null, marks = null, listed = {}, before = [], catalogue = ON_OFFER, order = ROTATION_ORDER }) {
  const place = rotationPlaceOf(night);
  if (place === null) return { offered: [], missing: [MISSING.calendar] };
  const byId = new Map(catalogue.map((e) => [e.id, e]));
  const were = new Set(before.filter((id) => byId.has(id)));
  const barred = catalogue.length - were.size >= OFFERED_COUNT ? were : new Set();
  const taken = new Map();
  const missing = [];
  const used = (e) => [...taken.values()].some((t) => t.entry.id === e.id);
  const shown = (e) => [...taken.values()].some((t) => t.entry.sectors.some((s) => e.sectors.includes(s)));
  /** The first of `sectors` (already in order) that has an entry left, with that entry: the lowest hash inside the sector. */
  const firstWithEntry = (sectors) => {
    for (const sector of sectors) {
      const [entry] = catalogue.filter((e) => e.sectors.includes(sector.sectorId) && !barred.has(e.id) && !used(e)).sort(byHash(night, (e) => e.id));
      if (entry) return { sector, entry };
    }
    return null;
  };

  // slot one: furthest from the market, on the numbers as shown; a sector that moved exactly with it is not "apart"
  if (sectorMoves?.ok === true) {
    if (Array.isArray(sectorMoves.notKnown) && sectorMoves.notKnown.length > 0) missing.push(MISSING.sectorMovesSomeNotKnown);
    const apart = sectorMoves.sectors
      .map((s) => ({ ...s, apart: Math.abs(s.tenths - sectorMoves.marketTenths) }))
      .filter((s) => s.apart > 0)
      .sort((a, b) => b.apart - a.apart || byHash(night, (s) => s.sectorId)(a, b));
    const hit = firstWithEntry(apart);
    if (hit) taken.set(1, { entry: hit.entry, whyCode: WHY_CODES.sectorMove, blanks: { sectorId: hit.sector.sectorId, sectorTenths: hit.sector.tenths, marketTenths: sectorMoves.marketTenths } });
    else missing.push(apart.length === 0 ? MISSING.noSectorApart : MISSING.sectorMoveNoEntry);
  } else if (sectorMoves?.missing) missing.push(sectorMoves.missing);

  // slot two: the highest share among sectors at the floor, never slot one's sector; shares compared as whole numbers
  if (marks?.ok === true) {
    const atFloor = Object.entries(marks.bySector)
      .map(([sectorId, count]) => ({ sectorId, count, listed: Object.hasOwn(listed, sectorId) ? listed[sectorId] : null }))
      .filter((s) => Number.isInteger(s.count) && s.count >= UNUSUAL_FLOOR && Number.isInteger(s.listed) && s.listed >= s.count);
    const slotOne = taken.get(1)?.blanks.sectorId ?? null;
    const others = atFloor.filter((s) => s.sectorId !== slotOne).sort((a, b) => (b.count * a.listed - a.count * b.listed) || byHash(night, (s) => s.sectorId)(a, b));
    const hit = firstWithEntry(others);
    if (hit) taken.set(2, { entry: hit.entry, whyCode: WHY_CODES.unusualMoves, blanks: { sectorId: hit.sector.sectorId, count: hit.sector.count, listed: hit.sector.listed } });
    else missing.push(atFloor.length === 0 ? MISSING.unusualMovesBelowFloor : others.length === 0 ? MISSING.unusualMovesOnlySlotOne : MISSING.unusualMovesNoEntry);
  } else if (marks?.missing) missing.push(marks.missing);

  // the rotation: slot three always, and any slot above that is still empty, each from its own place. A slot steps along
  // the night's lane first; the whole order, place by place, is for a catalogue or a night-before list the lane cannot serve
  const starts = { 1: place + ROTATION_SPREAD, 2: place + 2 * ROTATION_SPREAD, 3: place };
  const fresh = (e) => !used(e) && !barred.has(e.id);
  const apart = (e) => fresh(e) && !shown(e);
  const walks = [[ROTATION_LANES, apart], [1, apart], [1, fresh], [1, (e) => !used(e)]];
  for (const slot of [1, 2, 3]) {
    if (taken.has(slot)) continue;
    let entry = null;
    for (const [stride, fits] of walks) {
      for (let k = 0; k * stride < order.length && !entry; k += 1) {
        const e = byId.get(at(order, starts[slot] + k * stride));
        if (e && fits(e)) entry = e;
      }
      if (entry) break;
    }
    if (entry) taken.set(slot, { entry, whyCode: null, blanks: null });
  }

  return { offered: [1, 2, 3].filter((slot) => taken.has(slot)).map((slot) => ({ slot, id: taken.get(slot).entry.id, whyCode: taken.get(slot).whyCode, blanks: taken.get(slot).blanks })), missing };
}

/**
 * The three ids a night shows BEFORE ITS FACTS ARE IN: its rotation places, each stepped along the night's lane past an
 * entry the market night before stored (`storedBefore`: that night's stored ids, or none). Nothing else moves them.
 */
export const shownEarlyIds = (night, storedBefore = []) => chooseOffered({ night, before: storedBefore }).offered.map((o) => o.id);
