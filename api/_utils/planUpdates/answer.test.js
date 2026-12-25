// api/_utils/planUpdates/answer.test.js
//
// What the route calls: the panel's read, and its one action with four operations. Each operation answers with what it
// came to (`done`) and the panel as it is afterwards, read again. Held here: the body's fields are read by name and none
// is read as a player's id; a state of the plan's requests is an answer, never an error and never "sent"; and the whole
// answer passes the invited players' view unchanged.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IDEA_EVENTS_COLLECTION as EVENTS } from '../ideaEvents/model.js';
import { playerAnswerOf } from '../invitedPlayers/playerView.js';
import { PLAN_ID, UID, checkDbOf, runAt, seedOf } from '../planChecks/__fixtures__/checkNight.js';
import { panelActionOf, panelAnswerOf, rowCheckOf } from './answer.js';
import { PANEL_OPS } from './model.js';
import { rowCheckOf as readersRowCheckOf } from './reader.js';

const state = vi.hoisted(() => ({ checks: false, wakes: false }));
vi.mock('../../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return state.checks; } }));
vi.mock('../../../src/config/planWakeFlags.js', async (original) => ({ ...(await original()), get PLAN_WAKE_ENABLED() { return state.wakes; } }));

const NOW = Date.parse('2026-12-21T15:00:00.000Z'); // Monday 21 Dec, 10 AM in New York
const NONE = { saved: false, replay: false, request: null, allowedFrom: null, allowedFromWords: null };

async function world({ open = true } = {}) {
  const db = checkDbOf(seedOf({ more: { [`sharedResearchSessions/${PLAN_ID}`]: { userId: UID, status: 'completed' } } }));
  await runAt(db);
  const update = Object.values(db.all('ideaUpdates'))[0];
  Object.assign(state, { checks: open, wakes: open });
  const act = (body, over = {}) => panelActionOf(db, { uid: UID, nowMs: NOW, body: { planId: PLAN_ID, updateId: update.updateId, ...body }, ...over });
  return { db, update, act };
}

beforeEach(() => { Object.assign(state, { checks: false, wakes: false }); vi.restoreAllMocks(); });

describe('the read', () => {
  it('answers { panel }, the reader\'s own; and hands the Plans tab the reader\'s row rule', async () => {
    const { db, update } = await world();
    const got = await panelAnswerOf(db, { uid: UID, planId: PLAN_ID, nowMs: NOW });
    expect(Object.keys(got)).toEqual(['panel']);
    expect(got.panel).toMatchObject({ planId: PLAN_ID, update: { updateId: update.updateId, answers: [], mark: null } });
    expect(rowCheckOf).toBe(readersRowCheckOf);
    await expect(panelAnswerOf(db, { uid: 'someone-else', planId: PLAN_ID, nowMs: NOW })).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
  });
});

describe('the action\'s four operations', () => {
  it('the operations are the model\'s four, and anything else is refused before a read', async () => {
    expect(PANEL_OPS).toEqual(['keep', 'again', 'mark', 'stop']);
    const closed = { collection: () => { throw new Error('read'); }, runTransaction: () => { throw new Error('transaction'); }, getAll: () => { throw new Error('read'); } };
    for (const op of [undefined, null, '', 'Keep', 'delete', 'check', 'panel', 7, ['keep']]) {
      await expect(panelActionOf(closed, { uid: UID, nowMs: NOW, body: { op, planId: PLAN_ID } }), String(op)).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
    }
    for (const body of [undefined, null, 'keep', []]) await expect(panelActionOf(closed, { uid: UID, nowMs: NOW, body })).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
    // Keep and the mark answer an update: with none named, refused before a read
    for (const op of ['keep', 'mark']) for (const updateId of [undefined, null]) {
      await expect(panelActionOf(closed, { uid: UID, nowMs: NOW, body: { op, planId: PLAN_ID, updateId, mark: 'useful' } }), op).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
    }
  });
  it('keep: saved, and the panel read again shows the choice', async () => {
    const { act } = await world();
    const got = await act({ op: 'keep' });
    expect(got.done).toEqual({ op: 'keep', ...NONE, saved: true });
    expect(got.panel.update).toMatchObject({ answers: ['keep'], mark: null });
    expect((await act({ op: 'keep' })).done).toEqual({ op: 'keep', ...NONE, saved: true, replay: true });
  });
  it('mark: once; a second mark answers as a replay, and the panel shows the first', async () => {
    const { act } = await world();
    const got = await act({ op: 'mark', mark: 'not_useful' });
    expect(got.done).toEqual({ op: 'mark', ...NONE, saved: true });
    expect(got.panel.update.mark).toBe('not_useful');
    const second = await act({ op: 'mark', mark: 'useful' });
    expect(second.done).toEqual({ op: 'mark', ...NONE, saved: true, replay: true });
    expect(second.panel.update.mark).toBe('not_useful');
    await expect(act({ op: 'mark', mark: 'fine' })).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
    await expect(act({ op: 'mark' })).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
  });
  it('again: sent; then a second press finds one waiting, which is an answer and is not "saved"', async () => {
    const { act } = await world();
    const got = await act({ op: 'again', requestId: 'press-1' });
    expect(got.done).toEqual({ op: 'again', ...NONE, saved: true, request: 'sent' });
    expect(got.panel.update.answers).toEqual(['check_again']);
    expect((await act({ op: 'again', requestId: 'press-1' })).done).toEqual({ op: 'again', ...NONE, saved: true, replay: true, request: 'sent' });
    expect((await act({ op: 'again', requestId: 'press-2' })).done).toEqual({ op: 'again', ...NONE, request: 'open' });
  });
  it('again, too soon: the first day another may be asked, as a day and in words', async () => {
    const { db, act } = await world();
    db.put(`ideaCheckRequests/${PLAN_ID}`, {
      schema: 'fantasytrades.checkRequest/1', planId: PLAN_ID, userId: UID, open: null, updatedAt: '2026-12-19T13:00:00.000Z',
      recent: [{ requestId: 'press-0', at: '2026-12-18T15:00:00.000Z', session: '2026-12-18', outcome: 'woken', wakeId: 'wake-0', night: '2026-12-18', ruleVersion: 'plan-wake/2' }],
    });
    const got = await act({ op: 'again', requestId: 'press-1' });
    expect(got.done).toEqual({ op: 'again', ...NONE, request: 'too_soon', allowedFrom: '2026-12-28', allowedFromWords: 'Mon Dec 28' });
    expect(got.panel.update.answers).toEqual([]);
  });
  it('the day another check may be asked for is sent only while it is ahead: on each day of ten, it is after the day of the request or it is not sent', async () => {
    const seen = { ahead: 0, none: 0 };
    const { db, act } = await world(); // one world: each day starts from the same request record, put back below
    for (let d = 21; d <= 30; d += 1) {
      const day = `2026-12-${d}`;
      db.put(`ideaCheckRequests/${PLAN_ID}`, {
        schema: 'fantasytrades.checkRequest/1', planId: PLAN_ID, userId: UID, open: null, updatedAt: '2026-12-19T13:00:00.000Z',
        recent: [{ requestId: 'press-0', at: '2026-12-18T15:00:00.000Z', session: '2026-12-18', outcome: 'woken', wakeId: 'wake-0', night: '2026-12-18', ruleVersion: 'plan-wake/2' }],
      });
      const { done } = await act({ op: 'again', requestId: `press-${d}` }, { nowMs: Date.parse(`${day}T15:00:00.000Z`) });
      if (done.request === 'too_soon') {
        expect(done.allowedFrom > day, `${done.allowedFrom} said on ${day}`).toBe(true);
        expect(done.allowedFromWords, day).toEqual(expect.any(String));
        seen.ahead += 1;
      } else {
        expect([done.request, done.allowedFrom, done.allowedFromWords], day).toEqual(['sent', null, null]);
        seen.none += 1;
      }
    }
    // both were walked: days it was too soon, and days the request was taken
    expect(seen.ahead).toBeGreaterThan(2);
    expect(seen.none).toBeGreaterThan(2);
  });
  it('again while requests are closed: "off", nothing kept, and the panel offers no button', async () => {
    const { db, act } = await world({ open: false });
    const before = db.everything();
    const got = await act({ op: 'again', requestId: 'press-1' });
    expect(got.done).toEqual({ op: 'again', ...NONE, request: 'off' });
    expect(got.panel.actions.again).toBe(false);
    expect(db.everything()).toEqual(before);
  });
  it('again and stop work with no update named: the panel of a plan not checked yet', async () => {
    const { db, act } = await world();
    expect((await act({ op: 'again', requestId: 'press-1', updateId: undefined })).done).toMatchObject({ saved: true, request: 'sent' });
    expect((await act({ op: 'stop', rev: 2, updateId: null })).done).toEqual({ op: 'stop', ...NONE, saved: true });
    expect(Object.values(db.all(EVENTS)).filter((e) => e.by === 'player').map((e) => e.kind)).toEqual(['plan_stopped']);
  });
  it('stop: the plan has ended, the panel says by whom and offers a new idea; again, it is a replay', async () => {
    const { act } = await world();
    const got = await act({ op: 'stop', rev: 2 });
    expect(got.done).toEqual({ op: 'stop', ...NONE, saved: true });
    expect(got.panel).toMatchObject({
      following: false, ended: { by: 'player', day: '2026-12-21', words: 'Dec 21' }, head: { code: 'ended' }, check: { code: 'ended', next: null }, price: null, scan: null,
      update: { answers: ['stop'] }, actions: { first: null, keep: false, again: false, stop: false, mark: true, newIdea: true },
    });
    expect((await act({ op: 'stop', rev: 2 })).done).toEqual({ op: 'stop', ...NONE, saved: true, replay: true });
    // every other answer on the ended plan: a Keep is not saved, a request is refused as a state, the mark is still taken
    expect((await act({ op: 'keep' })).done).toEqual({ op: 'keep', ...NONE });
    expect((await act({ op: 'again', requestId: 'press-9' })).done).toEqual({ op: 'again', ...NONE, request: 'ended' });
    expect((await act({ op: 'mark', mark: 'useful' })).done).toEqual({ op: 'mark', ...NONE, saved: true });
  });
  it('stop with a revision that moved is the plan store\'s refusal, with the plan', async () => {
    const { act } = await world();
    await expect(act({ op: 'stop', rev: 1 })).rejects.toMatchObject({ status: 409, code: 'plan_stale' });
    await expect(act({ op: 'stop' })).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
  });
  // The refused Stop answers the plan whole. Main's rule for a plan answered whole (the onboarding guide's groundwork,
  // directionPlans/pageCheckDay.js): a check day that has passed is left out, on a copy. Two days are in a plan: its own
  // next check, and the one in its copy of the research.
  it('a refused Stop hands back the plan with no check day that has passed: the plan\'s own and its research\'s, each by the day of the request; the stored plan keeps both', async () => {
    const { db, act } = await world();
    const path = `ideaPlans/${PLAN_ID}`;
    const first = db.peek(path);
    db.put(path, { ...first, research: { ...first.research, fields: { ...first.research?.fields, nextCheck: { date: '2026-12-24', looksAt: 'the next report' } } } });
    const stored = db.peek(path);
    expect([stored.rev, stored.nextCheck.date, stored.research.fields.nextCheck.date]).toEqual([2, '2026-12-28', '2026-12-24']);
    const refusedOn = async (day) => {
      const err = await act({ op: 'stop', rev: 1 }, { nowMs: Date.parse(`${day}T15:00:00.000Z`) }).then(() => null, (e) => e);
      expect(err, day).toMatchObject({ status: 409, code: 'plan_stale' });
      return err.extra.plan;
    };
    const daysOf = (plan) => [plan.nextCheck.date, plan.research.fields.nextCheck.date];
    // both ahead, and each still said on its own day: the plan as stored, less the archetype it keeps for the server alone
    const { archetype: _archetype, ...sent } = stored;
    expect(Object.hasOwn(stored, 'archetype')).toBe(true);
    expect(await refusedOn('2026-12-21')).toEqual(sent);
    expect(daysOf(await refusedOn('2026-12-24'))).toEqual(['2026-12-28', '2026-12-24']);
    // the research's day has passed and the plan's has not: one is cut, the other stands
    expect(daysOf(await refusedOn('2026-12-25'))).toEqual(['2026-12-28', null]);
    expect(daysOf(await refusedOn('2026-12-28'))).toEqual(['2026-12-28', null]);
    // both passed: neither is sent, and only the day goes (the rest of each stands)
    const late = await refusedOn('2026-12-29');
    expect(late).toEqual({ ...sent, nextCheck: { ...stored.nextCheck, date: null }, research: { ...stored.research, fields: { ...stored.research.fields, nextCheck: { date: null, looksAt: 'the next report' } } } });
    // cut on a copy: the stored plan keeps its days (the nightly wake reads them), and nothing was stopped
    expect(db.peek(path)).toEqual(stored);
    expect(db.peek(path).status).toBe('following');
  });
  it('any other refusal of a Stop passes as it is: a plan that is not the player\'s, and an update that is not', async () => {
    const { act } = await world();
    await expect(act({ op: 'stop', rev: 2, planId: 'no-such-plan', updateId: null })).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
    await expect(act({ op: 'stop', rev: 2, updateId: 'no-such-update' })).rejects.toMatchObject({ status: 404, code: 'update_not_found' });
  });
});

describe('only the signed-in player, from the route', () => {
  it('nothing in the body is read as a player\'s id', async () => {
    const { db, act, update } = await world();
    const forged = { uid: 'someone-else', userId: 'someone-else', ownerId: 'someone-else', playerId: 'someone-else' };
    // the signed-in player's own plan, whatever the body claims
    expect((await act({ op: 'keep', ...forged })).done.saved).toBe(true);
    expect(Object.values(db.all(EVENTS)).filter((e) => e.by === 'player').map((e) => e.userId)).toEqual([UID]);
    // a stranger signed in, claiming the owner's id in the body
    for (const op of PANEL_OPS) {
      await expect(panelActionOf(db, { uid: 'someone-else', nowMs: NOW, body: { op, planId: PLAN_ID, updateId: update.updateId, mark: 'useful', rev: 2, requestId: 'press-1', uid: UID, userId: UID } }), op).rejects.toMatchObject({ status: 404 });
    }
    expect(db.peek(`ideaPlans/${PLAN_ID}`).status).toBe('following');
  });
  it('the time is the server\'s: an entry\'s time is the route\'s clock, never a field of the body', async () => {
    const { db, act } = await world();
    await act({ op: 'keep', at: '2020-01-01T00:00:00.000Z', nowIso: '2020-01-01T00:00:00.000Z', nowMs: 0 });
    expect(Object.values(db.all(EVENTS)).filter((e) => e.by === 'player').map((e) => e.at)).toEqual(['2026-12-21T15:00:00.000Z']);
  });
});

describe('an invited player\'s answer', () => {
  it('every operation\'s whole answer passes the invited players\' view unchanged', async () => {
    const { act } = await world();
    for (const body of [{ op: 'mark', mark: 'useful' }, { op: 'keep' }, { op: 'again', requestId: 'press-1' }, { op: 'again', requestId: 'press-2' }, { op: 'stop', rev: 2 }]) {
      const got = await act(body);
      expect(playerAnswerOf(got), body.op).toEqual(got);
    }
  });
});
