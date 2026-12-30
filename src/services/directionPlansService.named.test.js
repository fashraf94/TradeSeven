// src/services/directionPlansService.named.test.js
//
// The Plans tab's client, for the companies a direction's research found when no plan came of it (the go of 29 Dec 2026). The reader takes
// each field by its own name, so one it does not name is dropped without a word. What is read here is made by the server's own function
// (run.js runViewOf), never written out by hand. The network is fetchWithAuth's stand-in.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ body: null }));
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => net.body }) }));

import { advancePlansRun, plansViewOf, startPlansRun } from './directionPlansService';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';
import { RUN_FOUND_SEVERAL, RUN_NOTHING_FOUND } from '../../api/_utils/directionPlans/lines.js';
import { newRunOf, runViewOf } from '../../api/_utils/directionPlans/run.js';
import { displayNameOf, openingFormOf } from '../../api/_utils/sharedResearch/form.js';
import { FORM_SHAPE } from '../constants/sharedResearch.js';

const NOW = '2026-12-17T15:00:00.000Z';
const RUN_ID = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
/** A direction whose first look came to its choice with no company, and what the write that closed it kept, as the server sends it. */
const sent = (...symbols) => runViewOf({
  origin: {
    sessionId: RUN_ID, userId: 'u1', shape: FORM_SHAPE, status: 'open', updatedAt: NOW, stepsUsed: 2, stepBudget: 6, lastStep: null, entry: { observation: 'Airlines' },
    form: {
      ...openingFormOf({ text: 'Airlines', input: { read: 'sentence' }, nowIso: NOW }), route: { state: 'read', kind: 'direction' }, next: 'choose', candidates: [], areaSellers: [],
      steps: [{ kind: 'area', pass: 1, searched: true }],
    },
    run: { ...newRunOf({ id: RUN_ID, nowIso: NOW }), open: false, endedAt: NOW, ...(symbols.length > 0 ? { named: symbols.map((symbol) => ({ symbol, name: displayNameOf(symbol) })) } : {}) },
  },
  siblings: [], nowMs: Date.parse(NOW),
});
const read = (run) => plansViewOf({ ...PLANS_ANSWERS.empty, run }).run;
beforeEach(() => { net.body = { run: sent('DAL', 'KO') }; });

describe('the companies a run found', () => {
  it('as the server sends them, in its order, in every answer that holds a run', async () => {
    const run = sent('DAL', 'KO', 'LUV');
    expect([run.message, run.named.map((c) => c.write)]).toEqual([RUN_FOUND_SEVERAL, ['Delta Air Lines Inc', 'KO', 'Southwest Airlines Company']]);
    expect(read(run).named).toEqual(run.named);
    for (const ask of [() => advancePlansRun({ runId: RUN_ID }), () => startPlansRun({ requestId: 'r', text: 'Airlines' })]) expect((await ask()).run.named).toEqual(net.body.run.named);
  });
  it('a run that names none has no such field here, whatever stands in its place', () => {
    expect([sent().message, Object.hasOwn(read(sent()), 'named')]).toEqual([RUN_NOTHING_FOUND, false]);
    for (const named of [undefined, null, [], {}, 'DAL', 7, [null], ['DAL']]) expect(Object.hasOwn(read({ ...sent(), named }), 'named'), JSON.stringify(named)).toBe(false);
  });
  it('one that comes without its ticker, its name or what a tap writes is not taken, and the others stand; nothing more of one is kept', () => {
    const [delta, coke] = sent('DAL', 'KO').named;
    for (const key of ['symbol', 'name', 'write']) for (const none of [null, '', '  ', 7]) expect(read({ ...sent(), named: [{ ...delta, [key]: none }, coke] }).named, `${key} ${none}`).toEqual([coke]);
    expect(read({ ...sent(), named: [{ ...delta, reason: 'area_not_proposed' }] }).named).toEqual([delta]);
  });
});
