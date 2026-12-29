// api/_utils/offeredDirections/chooser.test.js
//
// Pilot build S2 — RULE 1, CODE CHOOSES: the three slots, the ties, the floor, the night before and the rotation, on
// plain numbers. Nothing is read: the chooser is handed the facts.

import { describe, it, expect } from 'vitest';
import { ON_OFFER, ROTATION_ORDER, isHeld, offeredEntryOf } from './catalogue.js';
import { chooseOffered, hashOf, rotationLaneOf, rotationOnlyIds, rotationPlaceOf, shownEarlyIds } from './chooser.js';
import { CATALOGUE } from './lines.js';
import { HELD_IDS, OFFERED_COUNT, ROTATION_LANES, ROTATION_SPREAD, UNUSUAL_FLOOR } from './model.js';
import { sessionsBack } from './source.js';

const NIGHT = '2026-12-22';
const LISTED = { XLK: 372, XLV: 364, XLF: 398, XLE: 154, XLY: 264, XLP: 112, XLI: 343, XLB: 143, XLU: 81, XLRE: 129, XLC: 109 };
const SECTORS = Object.keys(LISTED);
const moves = (market, sectors) => ({ ok: true, marketTenths: market, sectors: Object.entries(sectors).map(([sectorId, tenths]) => ({ sectorId, tenths })) });
const marks = (bySector) => ({ ok: true, bySector: { ...Object.fromEntries(SECTORS.map((s) => [s, 0])), ...bySector } });
const choose = (over = {}) => chooseOffered({ night: NIGHT, listed: LISTED, ...over });
const sectorOf = (id) => offeredEntryOf(id).sectors[0];
const inSector = (sectorId) => CATALOGUE.filter((e) => e.sectors.includes(sectorId)).map((e) => e.id);
const lowestHash = (night, names) => [...names].sort((a, b) => (hashOf(night, a) < hashOf(night, b) ? -1 : 1))[0];

/** `n` weekdays running, from Monday 5 Jan 2026. */
function weekdays(n) {
  const out = [];
  for (let t = Date.UTC(2026, 0, 5); out.length < n; t += 86_400_000) {
    const d = new Date(t);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

describe('slot one: the sector whose fund moved furthest from the market fund', () => {
  it('up or down: the one furthest apart leads, and its blanks are the two moves as shown', () => {
    const { offered, missing } = choose({ sectorMoves: moves(11, { XLE: 64, XLU: -50, XLK: 22 }) });
    expect(offered[0]).toEqual({ slot: 1, id: expect.any(String), whyCode: 'sector_move', blanks: { sectorId: 'XLU', sectorTenths: -50, marketTenths: 11 } });
    expect(sectorOf(offered[0].id)).toBe('XLU');
    expect(missing).toEqual([]);
  });
  it('the furthest above leads when it is the furthest', () => {
    expect(choose({ sectorMoves: moves(11, { XLE: 64, XLU: -41, XLK: 22 }) }).offered[0].blanks).toEqual({ sectorId: 'XLE', sectorTenths: 64, marketTenths: 11 });
  });
  it('a tie as shown goes by the hash of the night and the sector, the same whichever is listed first', () => {
    const a = choose({ sectorMoves: moves(10, { XLE: 30, XLV: -10 }) });
    const b = choose({ sectorMoves: moves(10, { XLV: -10, XLE: 30 }) });
    expect(a).toEqual(b);
    expect(a.offered[0].blanks.sectorId).toBe(lowestHash(NIGHT, ['XLE', 'XLV']));
    // and on some other night the other one wins: the hash is the night's
    const nights = weekdays(40).map((night) => chooseOffered({ night, listed: LISTED, sectorMoves: moves(10, { XLE: 30, XLV: -10 }) }).offered[0].blanks.sectorId);
    expect(new Set(nights)).toEqual(new Set(['XLE', 'XLV']));
  });
  it('inside the sector the entry goes by the hash too, and over many nights every entry of it is taken', () => {
    const picked = weekdays(120).map((night) => chooseOffered({ night, listed: LISTED, sectorMoves: moves(0, { XLK: 50 }) }).offered[0].id);
    const counts = Object.fromEntries(inSector('XLK').map((id) => [id, picked.filter((p) => p === id).length]));
    expect(Object.keys(counts)).toHaveLength(4);
    // each of four about a quarter of the time: a hash whose low bit is no coin would leave some at zero
    for (const n of Object.values(counts)) expect(n).toBeGreaterThan(12);
    expect(choose({ sectorMoves: moves(0, { XLK: 50 }) }).offered[0].id).toBe(lowestHash(NIGHT, inSector('XLK')));
  });
  it('every sector moved exactly with the market, as shown: no sector is apart, and the answer says so', () => {
    const { offered, missing } = choose({ sectorMoves: moves(11, { XLE: 11, XLU: 11 }) });
    expect(missing).toEqual(['no_sector_apart']);
    expect(offered.map((o) => o.whyCode)).toEqual([null, null, null]);
  });
  it('what was missing is passed on by its own name, and the slot has no line', () => {
    for (const code of ['market_move', 'sector_moves']) {
      const { offered, missing } = choose({ sectorMoves: { ok: false, missing: code } });
      expect([missing, offered[0].whyCode, offered[0].blanks]).toEqual([[code], null, null]);
    }
  });
  it('a sector fund whose move is not known is not in the choice, and the answer says some were not known', () => {
    const known = moves(11, { XLE: 64, XLK: 22 });
    const some = choose({ sectorMoves: { ...known, notKnown: ['XLU', 'XLB'] } });
    expect(some.missing).toEqual(['sector_moves_some_not_known']);
    expect(some.offered[0]).toMatchObject({ whyCode: 'sector_move', blanks: { sectorId: 'XLE' } });
    expect(choose({ sectorMoves: { ...known, notKnown: [] } }).missing).toEqual([]);
  });
  it('the leading sector\'s entries were all offered the night before: the next furthest leads', () => {
    const { offered } = choose({ sectorMoves: moves(0, { XLE: 90, XLU: 40 }), before: inSector('XLE') });
    expect(offered[0].blanks).toEqual({ sectorId: 'XLU', sectorTenths: 40, marketTenths: 0 });
  });
});

describe('slot two: the highest share of a sector\'s listed stocks marked that night', () => {
  it('by share, not by count: a small sector with a higher share beats a large one with more stocks', () => {
    // Financials 10 of 398 is 2.5%; Utilities 5 of 81 is 6.2%
    const { offered } = choose({ marks: marks({ XLF: 10, XLU: 5 }) });
    expect(offered[1]).toEqual({ slot: 2, id: expect.any(String), whyCode: 'unusual_moves', blanks: { sectorId: 'XLU', count: 5, listed: 81 } });
    expect(sectorOf(offered[1].id)).toBe('XLU');
  });
  it(`the floor: a sector with fewer than ${UNUSUAL_FLOOR} marked cannot take the slot, whatever its share`, () => {
    // Utilities 4 of 81 is 4.9%, above Financials' 2.5%, and below the floor
    expect(choose({ marks: marks({ XLF: 10, XLU: 4 }) }).offered[1].blanks).toEqual({ sectorId: 'XLF', count: 10, listed: 398 });
    expect(choose({ marks: marks({ XLU: UNUSUAL_FLOOR }) }).offered[1].blanks.sectorId).toBe('XLU');
  });
  it('no sector at the floor: the slot takes its place in the rotation, has no line, and the answer says why', () => {
    const { offered, missing } = choose({ marks: marks({ XLF: 4, XLU: 4, XLK: 3 }) });
    expect(missing).toEqual(['unusual_moves_below_floor']);
    expect([offered[1].whyCode, offered[1].blanks]).toEqual([null, null]);
  });
  it('never slot one\'s sector: the next highest share takes it', () => {
    const { offered } = choose({ sectorMoves: moves(0, { XLE: 80 }), marks: marks({ XLE: 60, XLF: 9 }) });
    expect(offered.map((o) => o.blanks?.sectorId ?? null)).toEqual(['XLE', 'XLF', null]);
  });
  it('only slot one\'s sector is at the floor: no line, and the answer says that', () => {
    const { offered, missing } = choose({ sectorMoves: moves(0, { XLE: 80 }), marks: marks({ XLE: 60, XLF: 4 }) });
    expect(missing).toEqual(['unusual_moves_only_slot_one']);
    expect(offered.map((o) => o.whyCode)).toEqual(['sector_move', null, null]);
  });
  it('equal shares are equal exactly (5 of 80 and 10 of 160), and go by the hash', () => {
    const listed = { ...LISTED, XLU: 80, XLB: 160 };
    const a = chooseOffered({ night: NIGHT, listed, marks: marks({ XLU: 5, XLB: 10 }) });
    expect(a.offered[1].blanks.sectorId).toBe(lowestHash(NIGHT, ['XLU', 'XLB']));
    const nights = weekdays(40).map((night) => chooseOffered({ night, listed, marks: marks({ XLU: 5, XLB: 10 }) }).offered[1].blanks.sectorId);
    expect(new Set(nights)).toEqual(new Set(['XLU', 'XLB']));
    // one more stock tips it, with no rounding in between
    expect(chooseOffered({ night: NIGHT, listed, marks: marks({ XLU: 5, XLB: 11 }) }).offered[1].blanks.sectorId).toBe('XLB');
  });
  it('a sector whose count of listed stocks is not known, or is below its marks, is not taken', () => {
    expect(chooseOffered({ night: NIGHT, listed: { XLF: 398 }, marks: marks({ XLU: 30, XLF: 6 }) }).offered[1].blanks.sectorId).toBe('XLF');
    expect(chooseOffered({ night: NIGHT, listed: { XLU: 20, XLF: 398 }, marks: marks({ XLU: 30, XLF: 6 }) }).offered[1].blanks.sectorId).toBe('XLF');
  });
  it('a count that is not known is passed on by its own name', () => {
    const { offered, missing } = choose({ marks: { ok: false, missing: 'unusual_moves_unreadable' } });
    expect([missing, offered[1].whyCode]).toEqual([['unusual_moves_unreadable'], null]);
  });
});

describe('the three together', () => {
  it('slot one first, then slot two, then slot three with no line; no entry twice; three sectors', () => {
    const { offered } = choose({ sectorMoves: moves(11, { XLE: 64 }), marks: marks({ XLF: 9 }) });
    expect(offered.map((o) => [o.slot, o.whyCode])).toEqual([[1, 'sector_move'], [2, 'unusual_moves'], [3, null]]);
    expect(new Set(offered.map((o) => o.id)).size).toBe(3);
    expect(new Set(offered.map((o) => sectorOf(o.id))).size).toBe(3);
  });
  it('whatever the facts, over a year of nights: three entries, never one twice, three different sectors, none from the night before', () => {
    let before = [];
    let n = 0;
    for (const night of weekdays(260)) {
      n += 1;
      const facts = {
        sectorMoves: n % 5 === 0 ? { ok: false, missing: 'market_move' } : moves(n % 7, { [SECTORS[n % 11]]: 40 + (n % 9), [SECTORS[(n + 3) % 11]]: -(30 + (n % 13)) }),
        marks: n % 4 === 0 ? marks({}) : marks({ [SECTORS[(n * 3) % 11]]: 5 + (n % 6), [SECTORS[(n + 5) % 11]]: 7 }),
      };
      const { offered } = chooseOffered({ night, listed: LISTED, before, ...facts });
      const ids = offered.map((o) => o.id);
      expect(ids, night).toHaveLength(3);
      expect(new Set(ids).size, night).toBe(3);
      expect(new Set(ids.map(sectorOf)).size, night).toBe(3);
      expect(ids.filter((id) => before.includes(id)), night).toEqual([]);
      before = ids;
    }
  });
  it('the same night and the same facts give the same three, in whatever order the facts are listed', () => {
    const a = choose({ sectorMoves: moves(11, { XLE: 64, XLU: -50, XLK: 22 }), marks: marks({ XLF: 9, XLV: 8, XLC: 6 }), before: ['card-payments'] });
    const b = choose({ sectorMoves: moves(11, { XLK: 22, XLU: -50, XLE: 64 }), marks: { ok: true, bySector: { XLC: 6, XLV: 8, XLF: 9 } }, before: ['card-payments'] });
    expect(b).toEqual(a);
  });
});

describe('the night before', () => {
  it('none of last night\'s is offered, in any slot', () => {
    const plain = choose({ sectorMoves: moves(11, { XLE: 64 }), marks: marks({ XLF: 9 }) });
    const next = choose({ sectorMoves: moves(11, { XLE: 64 }), marks: marks({ XLF: 9 }), before: plain.offered.map((o) => o.id) });
    expect(next.offered.map((o) => o.id).filter((id) => plain.offered.some((o) => o.id === id))).toEqual([]);
    expect(next.offered.map((o) => o.blanks?.sectorId ?? null)).toEqual(['XLE', 'XLF', null]);
  });
  it('unless fewer than three others are left: then last night\'s may be offered again', () => {
    const small = CATALOGUE.filter((e) => ['XLK', 'XLV'].includes(e.sectors[0])).slice(0, 5);
    const order = small.map((e) => e.id);
    const three = order.slice(0, 3);
    // five entries, three offered last night: two others are left, fewer than three
    const few = chooseOffered({ night: NIGHT, listed: LISTED, before: three, catalogue: small, order });
    expect(few.offered).toHaveLength(3);
    expect(few.offered.some((o) => three.includes(o.id))).toBe(true);
    // six entries, three offered last night: exactly three others, and they are the three
    const six = CATALOGUE.filter((e) => ['XLK', 'XLV'].includes(e.sectors[0])).slice(0, 6);
    const enough = chooseOffered({ night: NIGHT, listed: LISTED, before: three, catalogue: six, order: six.map((e) => e.id) });
    expect(enough.offered.map((o) => o.id).sort()).toEqual(six.map((e) => e.id).filter((id) => !three.includes(id)).sort());
  });
  it('with fewer than three others left, the leading sector\'s entry may lead again with its line, though all of its entries were offered last night', () => {
    const xlk = inSector('XLK').slice(0, 3);
    const small = CATALOGUE.filter((e) => xlk.includes(e.id) || inSector('XLV').slice(0, 2).includes(e.id));
    // five entries, the three of the leading sector offered last night: two others are left, so nothing is barred
    const few = chooseOffered({ night: NIGHT, listed: LISTED, sectorMoves: moves(0, { XLK: 50 }), before: xlk, catalogue: small, order: small.map((e) => e.id) });
    expect(few.missing).toEqual([]);
    expect(few.offered[0]).toMatchObject({ whyCode: 'sector_move', blanks: { sectorId: 'XLK' } });
    expect(few.offered[0].id).toBe(lowestHash(NIGHT, xlk));
  });
  it('an id the catalogue does not hold bars nothing', () => {
    expect(choose({ before: ['not-in-the-catalogue', 'nor-this'] })).toEqual(choose({}));
  });
  it('nor does it count toward "fewer than three others left": the ids the catalogue does hold stay barred', () => {
    const six = CATALOGUE.filter((e) => [...inSector('XLK').slice(0, 3), ...inSector('XLV').slice(0, 3)].includes(e.id));
    const xlk = six.filter((e) => e.sectors.includes('XLK')).map((e) => e.id);
    // the entry that would lead tonight was offered last night, with one other and two ids no longer in the catalogue:
    // four others are left, so the two that are in the catalogue stay barred
    const led = lowestHash(NIGHT, xlk);
    const before = [led, inSector('XLV')[0], 'gone-from-the-catalogue', 'gone-too'];
    const { offered } = chooseOffered({ night: NIGHT, listed: LISTED, sectorMoves: moves(0, { XLK: 50 }), before, catalogue: six, order: six.map((e) => e.id) });
    expect(offered[0]).toMatchObject({ whyCode: 'sector_move', blanks: { sectorId: 'XLK' } });
    expect(offered.map((o) => o.id).filter((id) => before.includes(id))).toEqual([]);
  });
});

describe('the calendar rotation', () => {
  it('a night\'s place is the count of weekdays: Friday to Monday is one step, and a weekend day stands at its Friday', () => {
    expect(rotationPlaceOf('1970-01-05')).toBe(0);
    expect(rotationPlaceOf('2026-12-21') - rotationPlaceOf('2026-12-18')).toBe(1);
    expect([rotationPlaceOf('2026-12-19'), rotationPlaceOf('2026-12-20')]).toEqual([rotationPlaceOf('2026-12-18'), rotationPlaceOf('2026-12-18')]);
    const places = weekdays(300).map(rotationPlaceOf);
    expect(places.every((p, i) => i === 0 || p === places[i - 1] + 1)).toBe(true);
    expect([rotationPlaceOf('2026-02-30'), rotationPlaceOf('22 Dec'), rotationPlaceOf(null)]).toEqual([null, null, null]);
  });
  it('with no facts a night takes its place, twelve on and twenty-four on: slot three is its place', () => {
    const place = rotationPlaceOf(NIGHT);
    const at = (k) => ROTATION_ORDER[(place + k) % ROTATION_ORDER.length];
    expect(rotationOnlyIds(NIGHT)).toEqual([at(ROTATION_SPREAD), at(2 * ROTATION_SPREAD), at(0)]);
    const { offered, missing } = choose({});
    expect(offered.map((o) => [o.slot, o.id, o.whyCode, o.blanks])).toEqual(rotationOnlyIds(NIGHT).map((id, i) => [i + 1, id, null, null]));
    expect(missing).toEqual([]);
  });
  it('two nights running share no entry, nor do two nights with a holiday between them', () => {
    const days = weekdays(80).map((night) => rotationOnlyIds(night));
    for (let i = 0; i + 2 < days.length; i += 1) {
      expect(days[i].filter((id) => days[i + 1].includes(id))).toEqual([]);
      expect(days[i].filter((id) => days[i + 2].includes(id))).toEqual([]);
    }
  });
  it('over 36 weekdays every entry stands in slot three once, and every night\'s three are from three sectors', () => {
    const days = weekdays(36).map((night) => rotationOnlyIds(night));
    expect(days.map((d) => d[2]).sort()).toEqual(CATALOGUE.map((e) => e.id).sort());
    for (const d of days) expect(new Set(d.map(sectorOf)).size).toBe(3);
  });
  it('a slot with no facts takes its own place, and steps past an entry the night before offered', () => {
    const place = rotationPlaceOf(NIGHT);
    const at = (k) => ROTATION_ORDER[(place + k) % ROTATION_ORDER.length];
    const stepped = choose({ before: [at(0)] }).offered;
    expect(stepped.slice(0, 2).map((o) => o.id)).toEqual([at(ROTATION_SPREAD), at(2 * ROTATION_SPREAD)]);
    expect(stepped[2].id).not.toBe(at(0));
    expect(new Set(stepped.map((o) => sectorOf(o.id))).size).toBe(3);
  });
  it('a night that is no day offers nothing and says so', () => {
    expect(chooseOffered({ night: 'tonight', listed: LISTED })).toEqual({ offered: [], missing: ['calendar'] });
  });
});

// The offered directions' mount (the build prompt of 28 Dec 2026, ruling 4): "A held entry is never offered on any night ... When the
// rotation lands on it, the slot steps on along its lane the way it already steps past a barred entry, so every night still shows three."
describe('a held entry is offered by no slot', () => {
  const [HELD] = HELD_IDS;
  const SECTOR = sectorOf(HELD);
  const SAME_SECTOR = inSector(SECTOR).filter((id) => id !== HELD);
  /** The nights whose raw places in the rotation hold the held entry. */
  const landing = weekdays(180).filter((night) => rotationOnlyIds(night).includes(HELD));

  it('slot one: its sector leads on every night, and only the sector\'s other entries lead it', () => {
    const led = weekdays(120).map((night) => chooseOffered({ night, listed: LISTED, sectorMoves: moves(0, { [SECTOR]: 50 }) }).offered[0]);
    expect(led.every((o) => o.slot === 1 && o.whyCode === 'sector_move' && o.blanks.sectorId === SECTOR)).toBe(true);
    expect([...new Set(led.map((o) => o.id))].sort()).toEqual([...SAME_SECTOR].sort());
    // the control: with the whole catalogue handed over, the held entry leads some of those nights
    expect(weekdays(120).some((night) => chooseOffered({ night, listed: LISTED, sectorMoves: moves(0, { [SECTOR]: 50 }), catalogue: CATALOGUE }).offered[0].id === HELD)).toBe(true);
  });
  it('slot one: the sector\'s other two were offered the night before, so the next sector leads', () => {
    const { offered } = choose({ sectorMoves: moves(0, { [SECTOR]: 90, XLE: 60 }), before: SAME_SECTOR });
    expect([offered[0].blanks.sectorId, offered.some((o) => sectorOf(o.id) === SECTOR)]).toEqual(['XLE', false]);
  });
  it('slot two: its sector has the highest share on every night, and only the sector\'s other entries take the slot', () => {
    const taken = weekdays(120).map((night) => chooseOffered({ night, listed: LISTED, marks: marks({ [SECTOR]: 40 }) }).offered.find((o) => o.slot === 2));
    expect(taken.every((o) => o.whyCode === 'unusual_moves' && o.blanks.sectorId === SECTOR)).toBe(true);
    expect([...new Set(taken.map((o) => o.id))].sort()).toEqual([...SAME_SECTOR].sort());
    expect(weekdays(120).some((night) => chooseOffered({ night, listed: LISTED, marks: marks({ [SECTOR]: 40 }), catalogue: CATALOGUE }).offered.some((o) => o.id === HELD))).toBe(true);
  });
  it('the rotation: whichever slot lands on it takes the next entry of the lane, four places on, and the other two stay', () => {
    // over 36 weekdays each entry stands once in each slot: the held one's three nights, five times over
    expect(landing).toHaveLength(15);
    expect(new Set(landing.map((night) => rotationOnlyIds(night).indexOf(HELD)))).toEqual(new Set([0, 1, 2]));
    const nextInLane = ROTATION_ORDER[(ROTATION_ORDER.indexOf(HELD) + ROTATION_LANES) % ROTATION_ORDER.length];
    for (const night of landing) {
      const shown = chooseOffered({ night, listed: LISTED }).offered.map((o) => o.id);
      expect(shown, night).toEqual(rotationOnlyIds(night).map((id) => (id === HELD ? nextInLane : id)));
      expect(shownEarlyIds(night), night).toEqual(shown);
      expect(new Set(shown.map(sectorOf)).size, night).toBe(3);
    }
  });
  it('named among the night before\'s, it bars nothing: it is not one of the entries that could be left', () => {
    expect(choose({ before: [HELD] })).toEqual(choose({}));
    // three of the 35 left once 32 are barred: they are still barred, whatever the held one adds
    const before = ON_OFFER.slice(0, 32).map((e) => e.id);
    expect(choose({ before: [...before, HELD] }).offered.map((o) => o.id).sort()).toEqual(ON_OFFER.slice(32).map((e) => e.id).sort());
  });

  /** A number from 0 up to 1 (not included), the same for the same words: made-up facts that are the same on every run. */
  const chance = (...words) => parseInt(hashOf('walk', words.join('|')).slice(0, 8), 16) / 2 ** 32;
  const factsOf = (night, seed) => ({
    sectorMoves: chance(night, seed, 'no moves') < 0.15 ? { ok: false, missing: 'market_move' } : moves(Math.floor(chance(night, seed, 'market') * 120) - 60, Object.fromEntries(SECTORS.map((s) => [s, Math.floor(chance(night, seed, s) * 240) - 120]))),
    marks: chance(night, seed, 'no marks') < 0.15 ? { ok: false, missing: 'unusual_moves_unreadable' } : marks(Object.fromEntries(SECTORS.filter((s) => chance(night, seed, s, 'marked') < 0.5).map((s) => [s, 1 + Math.floor(chance(night, seed, s, 'count') * 20)]))),
  });
  /** What is wrong with a night's three: `barred` is what the night before showed. */
  const wrongOf = (ids, barred, held) => [
    ids.length !== 3 && 'short', new Set(ids).size !== ids.length && 'twice', ids.some(held) && 'held',
    new Set(ids.map(sectorOf)).size !== ids.length && 'sector', ids.some((id) => barred.includes(id)) && 'repeated',
  ].filter(Boolean);
  /** The nights one after the other, as the reader asks: what is shown early, and what is chosen once the facts are in. */
  function walk(days, factsIn, seed, { catalogue = ON_OFFER, bars = (ids) => ids } = {}) {
    const wrong = [];
    const early = (night, stored) => chooseOffered({ night, before: bars(stored), catalogue }).offered.map((o) => o.id);
    let [last, storedLast, storedBeforeThat, earlyLast, chosen] = [null, [], [], [], 0];
    for (const night of days) {
      const shown = early(night, storedLast);
      wrong.push(...wrongOf(shown, [...storedLast, ...earlyLast], isHeld).map((w) => `${night} early ${w}`));
      let stored = [];
      if (chance(night, seed, 'in') < factsIn) {
        const before = last === null ? [] : [...storedLast, ...early(last, storedBeforeThat)];
        stored = chooseOffered({ night, listed: LISTED, before: bars(before), catalogue, ...factsOf(night, seed) }).offered.map((o) => o.id);
        chosen += 1;
        wrong.push(...wrongOf(stored, before, isHeld).map((w) => `${night} chosen ${w}`));
      }
      [storedBeforeThat, storedLast, earlyLast, last] = [storedLast, stored, shown, night];
    }
    return { wrong, chosen };
  }
  const marketDays = sessionsBack('2027-12-31', 100_000).reverse();
  it.each([['always', 1], ['on four nights of five', 0.8], ['never', 0]])('a long walk, the facts in %s: every market night of 2026 and 2027, and five years of weekdays: three, from three sectors, none held, none from the night before', (_what, factsIn) => {
    expect([marketDays.length, marketDays[0]]).toEqual([502, '2026-01-02']);
    for (const days of [marketDays, weekdays(1300)]) {
      expect(days.filter((night) => rotationOnlyIds(night).includes(HELD)).length).toBeGreaterThan(40);
      const { wrong, chosen } = walk(days, factsIn, 'a');
      expect(wrong).toEqual([]);
      expect(chosen > 0).toBe(factsIn > 0);
    }
  });
  it('the walk\'s controls: the whole catalogue shows the held entry, a night before not handed over is repeated, two entries are too few', () => {
    const said = (out, word) => out.wrong.some((w) => w.endsWith(word));
    expect(said(walk(marketDays, 0.8, 'a', { catalogue: CATALOGUE }), 'held')).toBe(true);
    expect(said(walk(marketDays, 0.8, 'a', { bars: () => [] }), 'repeated')).toBe(true);
    expect(said(walk(marketDays, 0, 'a', { catalogue: ON_OFFER.slice(0, 2) }), 'short')).toBe(true);
  });
});

describe('the lanes: a slot that steps stays in the night\'s own lane', () => {
  const laneOfId = (id) => ROTATION_ORDER.indexOf(id) % ROTATION_LANES;
  const inLane = (lane) => ROTATION_ORDER.filter((_id, i) => i % ROTATION_LANES === lane);
  /** Every choice of `most` items or fewer. */
  const choicesUpTo = (items, most) => items.reduce((sets, item) => [...sets, ...sets.filter((s) => s.length < most).map((s) => [...s, item])], [[]]);

  it('a night\'s three places are in one lane (the spread is a whole number of lanes), and the next weekday is in another', () => {
    expect(ROTATION_SPREAD % ROTATION_LANES).toBe(0);
    const days = weekdays(40);
    for (const night of days) expect(rotationOnlyIds(night).map(laneOfId), night).toEqual(Array(3).fill(rotationLaneOf(night)));
    expect(days.slice(0, 5).map(rotationLaneOf)).toEqual([0, 1, 2, 3, 0].map((k) => (rotationLaneOf(days[0]) + k) % ROTATION_LANES));
    // a holiday between two nights, or the market shut two days running: still another lane. Three days running: the same
    for (let i = 0; i + 4 < days.length; i += 1) {
      const lane = rotationLaneOf(days[i]);
      expect([1, 2, 3, 4].map((k) => rotationLaneOf(days[i + k]) === lane)).toEqual([false, false, false, true]);
    }
    expect([rotationLaneOf('tonight'), rotationLaneOf(null)]).toEqual([null, null]);
  });

  it('whatever the night before stored, the early three are three of the night\'s lane, from three sectors, and none of what was stored: every night of the rotation, every three entries of its lane or fewer', () => {
    const wrong = [];
    let tried = 0;
    for (const night of weekdays(ROTATION_ORDER.length)) {
      const lane = rotationLaneOf(night);
      for (const stored of choicesUpTo(inLane(lane), OFFERED_COUNT)) {
        tried += 1;
        const early = shownEarlyIds(night, stored);
        const fine = early.length === 3 && new Set(early).size === 3 && early.every((id) => laneOfId(id) === lane && !stored.includes(id)) && new Set(early.map(sectorOf)).size === 3;
        if (!fine) wrong.push([night, stored, early]);
      }
    }
    expect(tried).toBe(36 * (1 + 9 + 36 + 84));
    expect(wrong).toEqual([]);
  });

  it('an entry the night before stored in another lane moves nothing, and each slot steps to the next entry of its lane: four places on', () => {
    const place = rotationPlaceOf(NIGHT);
    const at = (k) => ROTATION_ORDER[(place + k) % ROTATION_ORDER.length];
    const plain = rotationOnlyIds(NIGHT);
    expect(shownEarlyIds(NIGHT)).toEqual(plain);
    expect(shownEarlyIds(NIGHT, [at(1), at(2), at(3)])).toEqual(plain);
    expect(shownEarlyIds(NIGHT, [at(0)])).toEqual([plain[0], plain[1], at(ROTATION_LANES)]);
    expect(shownEarlyIds(NIGHT, [at(ROTATION_SPREAD)])).toEqual([at(ROTATION_SPREAD + ROTATION_LANES), plain[1], plain[2]]);
    // two entries running of the lane were stored: the slot steps past both
    expect(shownEarlyIds(NIGHT, [at(0), at(ROTATION_LANES)])).toEqual([plain[0], plain[1], at(2 * ROTATION_LANES)]);
  });

  it('the worked case: the night before last stored the entry at last night\'s own place, last night stepped past it, and tonight\'s early three still share nothing with last night\'s', () => {
    const [twoBack, lastNight, tonight] = weekdays(3);
    const storedTwoBack = [rotationOnlyIds(lastNight)[2], ...rotationOnlyIds(twoBack).slice(0, 2)];
    const lastNightShown = shownEarlyIds(lastNight, storedTwoBack);
    expect(lastNightShown).not.toContain(storedTwoBack[0]);
    // last night stored nothing, so tonight's early three step past nothing: they are tonight's own places
    const tonightShown = shownEarlyIds(tonight, []);
    expect(tonightShown).toEqual(rotationOnlyIds(tonight));
    expect(tonightShown.filter((id) => lastNightShown.includes(id))).toEqual([]);
    // a step of one place, and not of a lane, would have put last night on tonight's own place
    const onePlaceOn = ROTATION_ORDER[(ROTATION_ORDER.indexOf(storedTwoBack[0]) + 1) % ROTATION_ORDER.length];
    expect(tonightShown).toContain(onePlaceOn);
  });

  it.each([
    ['every weekday', () => true, 0],
    ['a holiday now and then', (i) => i % 9 !== 4, 1],
    // a cycle of 18 weekdays: one shut alone, two shut running, and never three
    ['holidays, and the market shut two days running', (i) => i % 18 !== 4 && i % 18 !== 11 && i % 18 !== 12, 2],
  ])('over a year of nights (%s), asked early or not, stored or not: nothing a night showed, early or stored, had been shown by the night before', (_what, open, longestShut) => {
    const all = weekdays(260);
    const days = all.filter((_d, i) => open(i));
    // the calendar is the one the row's name says: the longest run of weekdays shut (three running is the lanes' limit)
    const shutRuns = all.map((_d, i) => (open(i) ? '.' : 'x')).join('').split('.').map((run) => run.length);
    expect(Math.max(...shutRuns)).toBe(longestShut);
    const stored = new Map();
    const early = new Map();
    const clash = [];
    const offLane = [];
    for (let i = 0; i < days.length; i += 1) {
      const night = days[i];
      const storedBefore = stored.get(i - 1) ?? [];
      // what the screen shows before the facts are in: asked for on two nights of three
      if (i % 3 !== 0) early.set(i, shownEarlyIds(night, storedBefore));
      // the facts come in and somebody asks, on three nights of four: barred is what the night before stored, and what
      // it showed early as two stored nights tell it (the reader's own two lines)
      if (i % 4 !== 1) {
        const before = i === 0 ? [] : [...new Set([...storedBefore, ...shownEarlyIds(days[i - 1], stored.get(i - 2) ?? [])])];
        const facts = {
          sectorMoves: i % 5 === 0 ? { ok: false, missing: 'market_move' } : moves(i % 7, { [SECTORS[i % 11]]: 40 + (i % 9), [SECTORS[(i + 3) % 11]]: -(30 + (i % 13)) }),
          marks: i % 6 === 0 ? marks({}) : marks({ [SECTORS[(i * 3) % 11]]: 5 + (i % 6), [SECTORS[(i + 5) % 11]]: 7 }),
        };
        const { offered } = chooseOffered({ night, listed: LISTED, before, ...facts });
        stored.set(i, offered.map((o) => o.id));
        for (const o of offered) if (o.whyCode === null && laneOfId(o.id) !== rotationLaneOf(night)) offLane.push([night, o.id]);
      }
      const now = [...(early.get(i) ?? []), ...(stored.get(i) ?? [])];
      const last = [...(early.get(i - 1) ?? []), ...(stored.get(i - 1) ?? [])];
      if (now.some((id) => last.includes(id))) clash.push([night, now, last]);
    }
    expect(clash).toEqual([]);
    // and every entry the rotation gave, on a night with its facts in too, was of the night's lane
    expect(offLane).toEqual([]);
    expect([stored.size > 120, early.size > 120]).toEqual([true, true]);
  });
});
