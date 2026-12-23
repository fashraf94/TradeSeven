// api/_utils/planPicture/mode.test.js
//
// Pilot build S3 — DARK: the switch as it ships, with nothing mocked. While it is off the read answers "off" before it
// takes a database handle, and before it looks at what it was handed.

import { describe, it, expect } from 'vitest';
import { PLAN_PICTURE_MODE, isOn, planPictureIsOn } from './mode.js';
import { readPlanPicture } from './reader.js';
import { planOn, sessionOn } from './__fixtures__/worlds.js';

/** Any touch of it is counted, and refused. */
function untouchable() {
  const touched = [];
  const thing = new Proxy(function f() {}, {
    get: (_t, k) => { touched.push(String(k)); throw new Error(`touched: ${String(k)}`); },
    apply: () => { touched.push('called'); throw new Error('called'); },
  });
  return { thing, touched };
}

describe('the picture ships off', () => {
  // The change that turns it on edits this row and says so: it is the one row that reads the shipped value.
  it('the switch is off', () => {
    expect([PLAN_PICTURE_MODE, planPictureIsOn()]).toEqual(['off', false]);
  });
  it('only "on" is on', () => {
    expect(['on', 'off', 'On', 'ON', ' on', 'true', '', true, 1, null, undefined].filter(isOn)).toEqual(['on']);
  });
  it('off: "off", with no database taken, whatever is asked', async () => {
    const { thing, touched } = untouchable();
    const plan = planOn('AAPL');
    for (const a of [{ uid: 'player-1', plan }, { uid: 'player-1', session: sessionOn('AAPL') }, { uid: 'player-2', plan }, { uid: '', plan: null }, {}, { uid: 'player-1', plan: thing }]) {
      expect(await readPlanPicture(thing, a)).toEqual({ ok: false, code: 'off' });
    }
    expect(touched).toEqual([]);
  });
  it('the control: the same handle, once asked, is refused and counted', () => {
    const { thing, touched } = untouchable();
    expect(() => thing()).toThrow('called');
    expect(() => thing.collection).toThrow('touched');
    expect(touched).toEqual(['called', 'collection']);
  });
});
