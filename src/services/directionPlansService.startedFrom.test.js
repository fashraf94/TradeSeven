// src/services/directionPlansService.startedFrom.test.js
//
// The Plans tab's client, for the three things the server began to say on 24 Dec 2026 (the plan thread's go, Part 4): where a direction
// started, a board row's check day, and how a run ended. The reader takes each field by its own name, so one it does not name is dropped
// without a word. What is read here is made by the server's own functions (run.js runViewOf, row.js), never written out by hand, and the
// closed lists are walked from the server's, so the two sides cannot drift. The network is fetchWithAuth's stand-in.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ calls: [], body: null }));
vi.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: async (url, init) => { net.calls.push({ url, ...init }); return { ok: true, status: 200, headers: { get: () => null }, json: async () => net.body }; },
}));

import { advancePlansRun, plansViewOf, startPlansRun } from './directionPlansService';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';
import { RUN_ENDINGS, newRunOf, runViewOf } from '../../api/_utils/directionPlans/run.js';
import { PLAN_ROW_SCHEMA, chooseRowOf, followedRowOf } from '../../api/_utils/directionPlans/row.js';
import { STARTED_FROM_MAX, STARTED_FROM_PLACES } from '../../api/_utils/directionPlans/startedFrom.js';
import { awaitingReadOf, openingFormOf } from '../../api/_utils/sharedResearch/form.js';
import { FORM_SHAPE } from '../constants/sharedResearch.js';

const NOW = '2026-12-17T15:00:00.000Z';
const FROM = { place: 'x', thought: 'The grid is full' };
const RUN_ID = '9a8b7c6d-5e4f-4a3b-8c2d-000000000001';
/** A run at its read, as the server sends it. */
const runSent = (startedFrom) => runViewOf({
  origin: {
    sessionId: RUN_ID, userId: 'u1', shape: FORM_SHAPE, status: 'open', updatedAt: NOW, stepsUsed: 0, stepBudget: 6, lastStep: null, entry: { observation: 'Power for data centers' },
    form: awaitingReadOf(openingFormOf({ text: 'Power for data centers', input: { read: 'sentence' }, nowIso: NOW })), run: newRunOf({ id: RUN_ID, nowIso: NOW }), ...(startedFrom ? { startedFrom } : {}),
  },
  siblings: [], nowMs: Date.parse(NOW),
});
const storedRow = (over = {}) => ({ schema: PLAN_ROW_SCHEMA, lead: 'research', day: '2026-12-17', at: NOW, symbol: 'ETN', name: 'Eaton', idea: 'It sells switchgear.', direction: 'Power for data centers', nextCheck: '2026-12-24', startedFrom: FROM, ...over });
const TODAY = { nowMs: Date.parse(NOW), todayEt: '2026-12-17' };
const rowsRead = (...rows) => plansViewOf({ ...PLANS_ANSWERS.empty, rows, counts: { toChoose: rows.length, following: 0, max: 5 } }).rows;
const runRead = (run) => plansViewOf({ ...PLANS_ANSWERS.empty, run }).run;
beforeEach(() => { net.calls = []; net.body = { run: runSent(FROM) }; });
const sent = () => net.calls.map((c) => JSON.parse(c.body));

it('the two closed lists are the server\'s own, no more and no less: the reader keeps no code or place that the server never sends', () => {
  const source = readFileSync(fileURLToPath(new URL('./directionPlansService.js', import.meta.url)), 'utf8');
  // read as the list it is, in whatever quotes: anything in it but a plain word throws
  const listOf = (name) => JSON.parse(source.match(new RegExp(`^const ${name} = (\\[[^\\]]*\\]);`, 'm'))[1].replaceAll("'", '"'));
  expect([listOf('RUN_ENDINGS'), listOf('STARTED_FROM_PLACES')]).toEqual([[...RUN_ENDINGS], [...STARTED_FROM_PLACES]]);
});

describe('a start', () => {
  it('sends where the thought came from beside the words, or beside an offer\'s id; without one, the request is what it always was', async () => {
    await startPlansRun({ requestId: 'req-1', text: 'Power for data centers', startedFrom: FROM });
    await startPlansRun({ requestId: 'req-2', text: 'Power', offerId: 'offer-grid', startedFrom: FROM });
    await startPlansRun({ requestId: 'req-3', text: 'Power for data centers' });
    await startPlansRun({ requestId: 'req-4', text: 'Power for data centers', startedFrom: null });
    expect(sent()).toEqual([
      { action: 'run', op: 'start', requestId: 'req-1', text: 'Power for data centers', startedFrom: FROM },
      { action: 'run', op: 'start', requestId: 'req-2', offerId: 'offer-grid', startedFrom: FROM },
      { action: 'run', op: 'start', requestId: 'req-3', text: 'Power for data centers' },
      { action: 'run', op: 'start', requestId: 'req-4', text: 'Power for data centers' },
    ]);
  });
});

describe('where a direction started, as it is read', () => {
  it.each(STARTED_FROM_PLACES)('%s, on the run and on a row of either kind, from the server\'s own answers', async (place) => {
    const startedFrom = { place, thought: `A thought from ${place}`.padEnd(STARTED_FROM_MAX, '.') };
    net.body = { run: runSent(startedFrom) };
    expect(net.body.run.startedFrom).toEqual(startedFrom);
    expect((await advancePlansRun({ runId: RUN_ID })).run.startedFrom).toEqual(startedFrom);
    const row = storedRow({ startedFrom });
    const plan = { planId: 'p-1', rev: 1, status: 'following', choice: { symbol: 'ETN', name: 'Eaton' }, nextCheck: { date: '2026-12-24' }, health: { state: 'not_checked' }, story: [], createdAt: NOW };
    expect(rowsRead(chooseRowOf({ sessionId: 's-1', row, ...TODAY }), followedRowOf({ plan, row, ...TODAY })).map((x) => [x.kind, x.startedFrom, x.direction])).toEqual([['choose', startedFrom, 'Power for data centers'], ['followed', startedFrom, 'Power for data centers']]);
  });

  it('none, or one the screen has no words for: none, and never the direction in its place', () => {
    expect([runRead(runSent(null)).startedFrom, rowsRead(chooseRowOf({ sessionId: 's-1', row: storedRow({ startedFrom: undefined }), ...TODAY }))[0].startedFrom]).toEqual([null, null]);
    for (const odd of [{ place: 'facebook', thought: 'A thought' }, { place: 'toString', thought: 'A thought' }, { place: 'x' }, { place: 'x', thought: '' }, { place: 'x', thought: 7 }, 'A thought', ['x', 'A thought'], 1]) {
      expect(runRead({ ...runSent(FROM), startedFrom: odd }), JSON.stringify(odd)).toMatchObject({ startedFrom: null, direction: 'Power for data centers' });
      expect(rowsRead({ ...chooseRowOf({ sessionId: 's-1', row: storedRow(), ...TODAY }), startedFrom: odd })[0], JSON.stringify(odd)).toMatchObject({ startedFrom: null, direction: 'Power for data centers' });
    }
  });
});

describe('a row\'s check day, as it is read', () => {
  it('the day the server sent, as a day; the server leaves out one that has passed, and the screen compares nothing', () => {
    const at = (todayEt) => rowsRead(chooseRowOf({ sessionId: 's-1', row: storedRow(), nowMs: Date.parse(NOW), todayEt }))[0].checkDay;
    expect([at('2026-12-17'), at('2026-12-24'), at('2026-12-25')]).toEqual(['2026-12-24', '2026-12-24', null]);
    // a day long gone, if a server sent it, is read as it is
    expect(rowsRead({ ...chooseRowOf({ sessionId: 's-1', row: storedRow(), ...TODAY }), checkDay: '2020-01-02' })[0].checkDay).toBe('2020-01-02');
  });
  it('anything that is not a day is none', () => {
    for (const odd of [undefined, null, '', 'Dec 24', 20261224, { day: '2026-12-24' }, ['2026-12-24']]) expect(rowsRead({ ...chooseRowOf({ sessionId: 's-1', row: storedRow(), ...TODAY }), checkDay: odd })[0].checkDay, String(odd)).toBeNull();
  });
});

describe('how a run ended, as it is read', () => {
  it.each(RUN_ENDINGS)('%s, every code of the server\'s list', (ending) => {
    expect(runRead({ ...runSent(FROM), state: 'done', ending }).ending).toBe(ending);
  });
  it('none while it goes on, and none for a code this build does not know', () => {
    expect([runSent(FROM).ending, runRead(runSent(FROM)).ending]).toEqual([null, null]);
    for (const odd of ['finished', 'toString', '', 1, ['closed'], { code: 'closed' }]) expect(runRead({ ...runSent(FROM), state: 'done', ending: odd }).ending, JSON.stringify(odd)).toBeNull();
  });
});
