// api/_utils/playerSpend/switch.test.js
//
// The master switch for paid calls (beta task 2.3, ruling 3): one document, one meaning for every state of it, read
// through the caller's transaction and never remembered. store.test.js runs it inside real reservations (a stop on the
// very next call, a stop between a transaction's reads and its commit, a failed read).

import { describe, it, expect } from 'vitest';
import { paidCallsStateOf, readPaidCallsSwitch, switchRefOf, PLAYER_SPEND_CONFIG_COLLECTION, PAID_CALLS_SWITCH_ID } from './switch.js';

const snap = (data) => ({ exists: data !== undefined, data: () => data });

describe('every state of the switch\'s document has one meaning', () => {
  it('missing: running (go-live needs no document)', () => {
    expect(paidCallsStateOf(snap(undefined))).toEqual({ running: true, state: 'missing' });
  });
  it('paidCalls running: running, whatever else the document notes', () => {
    expect(paidCallsStateOf(snap({ paidCalls: 'running' }))).toEqual({ running: true, state: 'running' });
    expect(paidCallsStateOf(snap({ paidCalls: 'running', by: 'founder', at: '2026-12-17T15:00:00.000Z' }))).toEqual({ running: true, state: 'running' });
  });
  it('paidCalls stopped: stopped', () => {
    expect(paidCallsStateOf(snap({ paidCalls: 'stopped' }))).toEqual({ running: false, state: 'stopped' });
    expect(paidCallsStateOf(snap({ paidCalls: 'stopped', reason: 'a test' }))).toEqual({ running: false, state: 'stopped' });
  });
  it('anything else is malformed, and refuses: a typo never means running', () => {
    for (const data of [null, 'running', ['running'], 1, true, {}, { paidCalls: 'Running' }, { paidCalls: 'run' }, { paidCalls: true },
      { paidCalls: 1 }, { paidCalls: null }, { paidcalls: 'running' }, { paidCalls: ' running' }]) {
      expect(paidCallsStateOf(snap(data)), JSON.stringify(data)).toEqual({ running: false, state: 'malformed' });
    }
  });
  it('a snapshot that is not one refuses', () => {
    for (const s of [null, undefined, {}, { exists: 'yes' }, 'snap']) expect(paidCallsStateOf(s)).toEqual({ running: false, state: 'malformed' });
  });
});

describe('it is read through the caller\'s transaction, every time', () => {
  const dbOf = () => ({ collection: (c) => ({ doc: (id) => ({ path: `${c}/${id}` }) }) });
  it('reads playerSpendConfig/switch with tx.get, once per call, and nothing else', async () => {
    const reads = [];
    let state = { paidCalls: 'running' };
    const tx = { get: async (ref) => { reads.push(ref.path); return snap(state); } };
    const db = dbOf();
    expect(switchRefOf(db).path).toBe(`${PLAYER_SPEND_CONFIG_COLLECTION}/${PAID_CALLS_SWITCH_ID}`);
    expect(await readPaidCallsSwitch(tx, db)).toEqual({ running: true, state: 'running' });
    state = { paidCalls: 'stopped' };
    expect(await readPaidCallsSwitch(tx, db)).toEqual({ running: false, state: 'stopped' });
    state = undefined;
    expect(await readPaidCallsSwitch(tx, db)).toEqual({ running: true, state: 'missing' });
    expect(reads).toEqual(['playerSpendConfig/switch', 'playerSpendConfig/switch', 'playerSpendConfig/switch']);
  });
  it('a failed read throws, so the caller\'s transaction fails and nothing is written', async () => {
    const tx = { get: async () => { throw new Error('UNAVAILABLE'); } };
    await expect(readPaidCallsSwitch(tx, dbOf())).rejects.toThrow('UNAVAILABLE');
  });
});
