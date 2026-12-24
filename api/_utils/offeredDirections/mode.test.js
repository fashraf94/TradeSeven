// api/_utils/offeredDirections/mode.test.js
//
// Pilot build S2 — DARK (rule 6): the switch as it ships, with nothing mocked. While it is off the one function answers
// "off" with an empty list before it looks at what it was handed: no database is taken, nothing is read, nothing is
// written.

import { describe, it, expect } from 'vitest';
import { OFFERED_DIRECTIONS_MODE, isOn, offeredDirectionsIsOn } from './mode.js';
import { OFFERED_DIRECTIONS_VERSION } from './model.js';
import { offeredDirectionsFor } from './reader.js';
import { MORNING_AFTER, NIGHT, worldOf } from './__fixtures__/world.js';

/** Any touch of it is counted, and refused. */
function untouchable() {
  const touched = [];
  const thing = new Proxy(function f() {}, {
    get: (_t, k) => { touched.push(String(k)); throw new Error(`touched: ${String(k)}`); },
    apply: () => { touched.push('called'); throw new Error('called'); },
  });
  return { thing, touched };
}

describe('offered directions ship off', () => {
  // The change that turns it on edits this row and says so: it is the one row that reads the shipped value.
  it('the switch is off', () => {
    expect([OFFERED_DIRECTIONS_MODE, offeredDirectionsIsOn()]).toEqual(['off', false]);
  });
  it('only "on" is on', () => {
    expect(['on', 'off', 'On', 'ON', ' on', 'true', '', true, 1, null, undefined].filter(isOn)).toEqual(['on']);
  });
  it('off: "off" and an empty list, with no database taken, whatever is asked', async () => {
    const { thing, touched } = untouchable();
    const off = { night: null, state: 'off', offered: [], areas: [], missing: [], version: OFFERED_DIRECTIONS_VERSION };
    for (const asked of [{ db: thing, now: MORNING_AFTER }, { db: thing, now: MORNING_AFTER, night: NIGHT }, { db: thing }, { db: thing, now: thing, night: thing }, {}, undefined, null, thing]) {
      expect(await offeredDirectionsFor(asked)).toEqual(off);
    }
    expect(touched).toEqual([]);
  });
  it('off: a stored world is neither read nor written', async () => {
    const w = worldOf({ market: 1.1, moves: { XLE: 6.4 }, marks: { XLF: 9 } });
    expect((await offeredDirectionsFor({ db: w.db, now: MORNING_AFTER })).state).toBe('off');
    expect([w.fake.readTotal(), w.fake.writes]).toEqual([0, []]);
  });
  it('the control: the same handle, once asked, is refused and counted', () => {
    const { thing, touched } = untouchable();
    expect(() => thing()).toThrow('called');
    expect(() => thing.collection).toThrow('touched');
    expect(touched).toEqual(['called', 'collection']);
  });
});
