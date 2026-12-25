// api/_utils/planUpdates/store.test.js
//
// The player's four answers to an update: Keep, the mark, Check again and Stop. The update each answers is the one the
// REAL nightly job stored. Held here: each answer is recorded once; only Stop ends a plan, and never twice; a Stop's two
// entries are created in the plan store's one transaction; a request is made only while requests are open, by the
// wakes' own rule; only the player's own plan and update are answered; a builder that throws never blocks the player
// and is counted.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IDEA_EVENTS_COLLECTION as EVENTS, eventIdOf } from '../ideaEvents/model.js';
import { PLAN_ID, UID, checkDbOf, runAt, seedOf } from '../planChecks/__fixtures__/checkNight.js';
import { askAgain, keepUpdate, markUpdate, stopFromPanel } from './store.js';

// the two switches a request needs, each read when it is asked; and the panel's lines, which a row can take away to
// make an entry's builder throw (an entry with no summary is refused by the record's own builder)
const state = vi.hoisted(() => ({ checks: false, wakes: false, noLines: false }));
vi.mock('../../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return state.checks; } }));
vi.mock('../../../src/config/planWakeFlags.js', async (original) => ({ ...(await original()), get PLAN_WAKE_ENABLED() { return state.wakes; } }));
vi.mock('./lines.js', async (original) => {
  const real = await original();
  return { ...real, get ANSWER_LINES() { return state.noLines ? {} : real.ANSWER_LINES; }, get MARK_LINES() { return state.noLines ? {} : real.MARK_LINES; } };
});

const NOW = '2026-12-21T15:00:00.000Z'; // Monday 21 Dec, 10 AM in New York: a market day
const SESSION = `sharedResearchSessions/${PLAN_ID}`;
const PLAN = `ideaPlans/${PLAN_ID}`;
const REQUEST = `ideaCheckRequests/${PLAN_ID}`;

/** The check's fixture night after the real job ran it, with the plan's form session. Requests are open unless said. */
async function world({ session = true, open = true } = {}) {
  const db = checkDbOf(seedOf({ more: session ? { [SESSION]: { userId: UID, status: 'completed', sessionId: PLAN_ID } } : {} }));
  const out = await runAt(db);
  if (out.updatesWritten !== 1) throw new Error('store.test.js: the job stored no update');
  const update = Object.values(db.all('ideaUpdates'))[0];
  Object.assign(state, { checks: open, wakes: open });
  const idOf = (kind, variant = null) => eventIdOf({ sessionId: PLAN_ID, kind, stepId: update.updateId, attempt: update.at, variant });
  const mine = () => Object.values(db.all(EVENTS)).filter((e) => e.by === 'player');
  return { db, update, idOf, mine, base: { uid: UID, planId: PLAN_ID, updateId: update.updateId, nowIso: NOW } };
}
/** What a call committed: each transaction's writes as `op path`. */
const commitsSince = (db, n) => db.log.commits.slice(n).map((c) => c.map((w) => `${w.op} ${w.path}`));
const endedByCode = (plan) => ({ ...plan, status: 'ended', rev: plan.rev + 1, ended: { at: '2026-12-21T14:00:00.000Z', by: 'code', reason: 'wrong_if_hit' } });

beforeEach(() => { Object.assign(state, { checks: false, wakes: false, noLines: false }); vi.restoreAllMocks(); });

describe('Keep following', () => {
  it('one transaction, one entry, and nothing on the plan or the update changes', async () => {
    const { db, update, idOf, base } = await world();
    const before = db.everything();
    const n = db.log.commits.length;
    expect(await keepUpdate(db, base)).toEqual({ saved: true, replay: false, ended: false, mark: null });
    const id = idOf('update_answered', 'keep');
    expect(commitsSince(db, n)).toEqual([[`create ideaEvents/${id}`]]);
    const { [`ideaEvents/${id}`]: entry, ...rest } = db.everything();
    expect(rest).toEqual(before);
    expect(entry).toMatchObject({
      entryId: id, kind: 'update_answered', by: 'player', userId: UID, sessionId: PLAN_ID, stepId: update.updateId, at: NOW,
      detail: { updateId: update.updateId, answer: 'keep', outcome: 'quiet', woke: 'check_date' }, summary: 'You chose to keep following.',
    });
  });
  it('the same answer again writes nothing: it is already there', async () => {
    const { db, base, mine } = await world();
    await keepUpdate(db, base);
    const n = db.log.commits.length;
    expect(await keepUpdate(db, { ...base, nowIso: '2026-12-22T15:00:00.000Z' })).toEqual({ saved: true, replay: true, ended: false, mark: null });
    expect(commitsSince(db, n)).toEqual([]);
    expect(mine()).toHaveLength(1);
    expect(mine()[0].at).toBe(NOW);
  });
  it('two at once write one entry: the second finds the first when it retries', async () => {
    const { db, base, idOf, mine } = await world();
    const id = idOf('update_answered', 'keep');
    let rival = null;
    db.beforeNextCommit(() => { rival = keepUpdate(db, base); return rival; });
    const first = await keepUpdate(db, base);
    expect([first.replay, (await rival).replay].sort()).toEqual([false, true]);
    expect(mine().map((e) => e.entryId)).toEqual([id]);
  });
  it('on a plan that has ended nothing is written, and the answer says so', async () => {
    const { db, base } = await world();
    db.put(PLAN, endedByCode(db.peek(PLAN)));
    const before = db.everything();
    expect(await keepUpdate(db, base)).toEqual({ saved: false, replay: false, ended: true, mark: null });
    expect(db.everything()).toEqual(before);
    // and when it ends between the read and the write
    const again = await world();
    again.db.beforeNextCommit(() => again.db.put(PLAN, endedByCode(again.db.peek(PLAN))));
    expect(await keepUpdate(again.db, again.base)).toMatchObject({ saved: false, ended: true });
    expect(again.mine()).toEqual([]);
  });
  it('the same Keep again after the plan has ended is still the Keep that was recorded: a replay, and nothing is written (review UP2-1)', async () => {
    const { db, base, mine } = await world();
    await keepUpdate(db, base);
    db.put(PLAN, endedByCode(db.peek(PLAN)));
    const before = db.everything();
    expect(await keepUpdate(db, { ...base, nowIso: '2026-12-22T15:00:00.000Z' })).toEqual({ saved: true, replay: true, ended: false, mark: null });
    expect(db.everything()).toEqual(before);
    expect(mine()).toHaveLength(1);
  });
});

describe('only the player\'s own plan and update', () => {
  const calls = (w) => [
    ['keep', (over) => keepUpdate(w.db, { ...w.base, ...over })],
    ['mark', (over) => markUpdate(w.db, { ...w.base, mark: 'useful', ...over })],
    ['again', (over) => askAgain(w.db, { ...w.base, requestId: 'press-1', ...over })],
    ['stop', (over) => stopFromPanel(w.db, { ...w.base, rev: 2, ...over })],
  ];
  it('another player\'s plan is not found, whatever the answer, and nothing is written', async () => {
    const w = await world();
    const before = w.db.everything();
    for (const [name, call] of calls(w)) await expect(call({ uid: 'someone-else' }), name).rejects.toMatchObject({ status: 404 });
    for (const [name, call] of calls(w)) await expect(call({ planId: 'no-such-plan' }), name).rejects.toMatchObject({ status: 404 });
    expect(w.db.everything()).toEqual(before);
  });
  it('an update that is another player\'s, another plan\'s, missing, or stored under another id is not found; nothing is written, and no request is made', async () => {
    const w = await world();
    w.db.put('ideaUpdates/strangers', { ...w.update, updateId: 'strangers', userId: 'someone-else' });
    w.db.put('ideaUpdates/other-plans', { ...w.update, updateId: 'other-plans', planId: 'plan-2' });
    w.db.put('ideaUpdates/renamed', { ...w.update });
    w.db.put('ideaUpdates/no-time', { ...w.update, updateId: 'no-time', at: null });
    const before = w.db.everything();
    for (const updateId of ['strangers', 'other-plans', 'renamed', 'no-time', 'not-there']) {
      for (const [name, call] of calls(w)) await expect(call({ updateId }), `${name} ${updateId}`).rejects.toMatchObject({ status: 404, code: 'update_not_found' });
    }
    expect(w.db.everything()).toEqual(before);
    expect(w.db.peek(REQUEST)).toBeUndefined();
    expect(w.db.peek(PLAN).status).toBe('following');
  });
  it('the plan\'s owner is checked for itself: an update stored under a stranger\'s id that names the plan opens nothing of it', async () => {
    // no job writes such an update (a check stores its update under the plan's own player); if one were there, the
    // update's own test would pass for the stranger, and only the plan's owner check stands between them and the plan
    const w = await world();
    w.db.put('ideaUpdates/forged', { ...w.update, updateId: 'forged', userId: 'someone-else' });
    w.db.put(SESSION, { ...w.db.peek(SESSION) });
    const before = w.db.everything();
    for (const [name, call] of calls(w)) await expect(call({ uid: 'someone-else', updateId: 'forged' }), name).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
    expect(w.db.everything()).toEqual(before);
  });
  it('an id that is none never reaches a document path, and a call with no signed-in player is a bug, said so', async () => {
    const w = await world();
    for (const bad of ['', 'a/b', '..', 7, {}, 'x'.repeat(200)]) {
      for (const [name, call] of calls(w)) {
        await expect(call({ planId: bad }), `${name} plan ${String(bad).slice(0, 8)}`).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
        await expect(call({ updateId: bad }), `${name} update ${String(bad).slice(0, 8)}`).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
      }
    }
    for (const uid of ['', null, undefined, 7]) for (const [name, call] of calls(w)) await expect(call({ uid }), name).rejects.toThrow(/signed-in player/);
  });
});

describe('the mark: useful or not useful, once for an update', () => {
  it('one entry, with the mark and the update\'s own result', async () => {
    const { db, update, idOf, base } = await world();
    const n = db.log.commits.length;
    expect(await markUpdate(db, { ...base, mark: 'not_useful' })).toEqual({ saved: true, replay: false, ended: false, mark: 'not_useful' });
    const id = idOf('player_marked');
    expect(commitsSince(db, n)).toEqual([[`create ideaEvents/${id}`]]);
    expect(db.peek(`ideaEvents/${id}`)).toMatchObject({
      kind: 'player_marked', by: 'player', userId: UID, sessionId: PLAN_ID, stepId: update.updateId, at: NOW,
      detail: { updateId: update.updateId, mark: 'not_useful', outcome: 'quiet', woke: 'check_date' }, summary: 'You marked this update not useful.',
    });
  });
  it('a second mark, the same or the other, writes nothing and answers the first', async () => {
    const { db, base, idOf } = await world();
    await markUpdate(db, { ...base, mark: 'useful' });
    const stored = db.peek(`ideaEvents/${idOf('player_marked')}`);
    const n = db.log.commits.length;
    expect(await markUpdate(db, { ...base, mark: 'not_useful' })).toEqual({ saved: true, replay: true, ended: false, mark: 'useful' });
    expect(await markUpdate(db, { ...base, mark: 'useful' })).toEqual({ saved: true, replay: true, ended: false, mark: 'useful' });
    expect(commitsSince(db, n)).toEqual([]);
    expect(db.peek(`ideaEvents/${idOf('player_marked')}`)).toEqual(stored);
  });
  it('a mark that is neither is refused before anything is read', async () => {
    const { db, base } = await world();
    const closed = { collection: () => { throw new Error('read'); }, runTransaction: () => { throw new Error('transaction'); } };
    for (const mark of ['', 'fine', 'USEFUL', null, undefined, true, ['useful']]) {
      expect(() => markUpdate(closed, { ...base, mark }), String(mark)).toThrow(expect.objectContaining({ status: 400, code: 'invalid_request' }));
    }
    expect(Object.values(db.all(EVENTS)).filter((e) => e.kind === 'player_marked')).toEqual([]);
  });
  it('a mark may be given on a plan that has ended; and a mark and a Keep are two entries', async () => {
    const { db, base, mine } = await world();
    await keepUpdate(db, base);
    db.put(PLAN, endedByCode(db.peek(PLAN)));
    expect(await markUpdate(db, { ...base, mark: 'useful' })).toMatchObject({ saved: true, replay: false, ended: false, mark: 'useful' });
    expect(mine().map((e) => e.kind).sort()).toEqual(['player_marked', 'update_answered']);
    expect(db.peek(PLAN)).toMatchObject({ status: 'ended', ended: { by: 'code' } });
  });
});

describe('Check again: the wakes\' own request, then the answer\'s entry', () => {
  it('while requests are closed nothing is read and nothing is kept, whichever switch is off', async () => {
    const closed = { collection: () => { throw new Error('read'); }, runTransaction: () => { throw new Error('transaction'); }, getAll: () => { throw new Error('read'); } };
    for (const [checks, wakes] of [[false, false], [true, false], [false, true]]) {
      const w = await world({ open: false });
      Object.assign(state, { checks, wakes });
      const before = w.db.everything();
      expect(await askAgain(closed, { ...w.base, requestId: 'press-1' }), `${checks} ${wakes}`).toEqual({ state: 'off', allowedFrom: null, replay: false, saved: false });
      expect(await askAgain(w.db, { ...w.base, requestId: 'press-1' })).toMatchObject({ state: 'off', saved: false });
      expect(w.db.everything()).toEqual(before);
    }
  });
  it('sent: the request stands for the next nightly run, and the answer is recorded, in two transactions', async () => {
    const { db, update, idOf, base } = await world();
    const n = db.log.commits.length;
    const plan = db.peek(PLAN);
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'sent', allowedFrom: null, replay: false, saved: true });
    const id = idOf('update_answered', 'check_again');
    expect(commitsSince(db, n)).toEqual([[`set ${REQUEST}`], [`create ideaEvents/${id}`]]);
    expect(db.peek(REQUEST)).toMatchObject({ planId: PLAN_ID, userId: UID, open: { requestId: 'press-1', at: NOW, session: '2026-12-21' }, recent: [] });
    expect(db.peek(`ideaEvents/${id}`)).toMatchObject({ kind: 'update_answered', by: 'player', detail: { updateId: update.updateId, answer: 'check_again', outcome: 'quiet', woke: 'check_date' }, summary: 'You asked for another look at the next check.' });
    // the plan is only read: no check is run, no result changes, nothing is spent
    expect(db.peek(PLAN)).toEqual(plan);
    expect(db.all('ideaChecks')).toEqual((await world()).db.all('ideaChecks'));
  });
  it('the same press again is the same request: nothing more is written', async () => {
    const { db, base } = await world();
    await askAgain(db, { ...base, requestId: 'press-1' });
    const before = db.everything();
    expect(await askAgain(db, { ...base, requestId: 'press-1', nowIso: '2026-12-21T16:00:00.000Z' })).toEqual({ state: 'sent', allowedFrom: null, replay: true, saved: true });
    expect(db.everything()).toEqual(before);
  });
  it('another press while one waits: "open", and never said to be sent', async () => {
    const { db, base } = await world();
    await askAgain(db, { ...base, requestId: 'press-1' });
    const before = db.everything();
    expect(await askAgain(db, { ...base, requestId: 'press-2' })).toEqual({ state: 'open', allowedFrom: null, replay: false, saved: false });
    expect(db.everything()).toEqual(before);
  });
  it('too soon after the last one: the first market day another may be asked, and nothing is written', async () => {
    const { db, base } = await world();
    db.put(REQUEST, {
      schema: 'fantasytrades.checkRequest/1', planId: PLAN_ID, userId: UID, open: null, updatedAt: '2026-12-19T13:00:00.000Z',
      recent: [{ requestId: 'press-0', at: '2026-12-18T15:00:00.000Z', session: '2026-12-18', outcome: 'woken', wakeId: 'wake-0', night: '2026-12-18', ruleVersion: 'plan-wake/2' }],
    });
    const before = db.everything();
    // five market days after Friday the 18th; the 25th is a holiday
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'too_soon', allowedFrom: '2026-12-28', replay: false, saved: false });
    expect(db.everything()).toEqual(before);
    // on that day it is taken
    expect(await askAgain(db, { ...base, requestId: 'press-1', nowIso: '2026-12-28T15:00:00.000Z' })).toMatchObject({ state: 'sent', saved: true });
  });
  it('a plan that has ended takes no request and no answer', async () => {
    const { db, base } = await world();
    db.put(PLAN, endedByCode(db.peek(PLAN)));
    const before = db.everything();
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'ended', allowedFrom: null, replay: false, saved: false });
    expect(db.everything()).toEqual(before);
  });
  it('with no update named (the panel of a plan not checked yet) the request is made and no entry is written', async () => {
    const { db, base, mine } = await world();
    expect(await askAgain(db, { uid: base.uid, planId: base.planId, requestId: 'press-1', nowIso: NOW })).toEqual({ state: 'sent', allowedFrom: null, replay: false, saved: false });
    expect(db.peek(REQUEST).open.requestId).toBe('press-1');
    expect(mine()).toEqual([]);
  });
  it('a press id that is none is refused by the wakes\' own rule, and nothing is written', async () => {
    const { db, base } = await world();
    const before = db.everything();
    for (const requestId of ['', 'a/b', null, undefined, 7]) await expect(askAgain(db, { ...base, requestId }), String(requestId)).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
    expect(db.everything()).toEqual(before);
  });
  it('the two are not one transaction: if the entry cannot be written the request still stands, it is logged once, and the same press writes the entry later', async () => {
    const { db, base, idOf, mine } = await world();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    db.hooks.failCommitOf = (path) => path.startsWith('ideaEvents/');
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'sent', allowedFrom: null, replay: false, saved: false });
    expect(db.peek(REQUEST).open.requestId).toBe('press-1');
    expect(mine()).toEqual([]);
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0][0]).toMatch(/^\[plan-updates\] a check was asked for and its answer was not recorded: plan plan-1, update [0-9a-f]+: /);
    db.hooks.failCommitOf = null;
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'sent', allowedFrom: null, replay: true, saved: true });
    expect(mine().map((e) => e.entryId)).toEqual([idOf('update_answered', 'check_again')]);
  });
  it('the same press again after the plan has ended: the request and its recorded answer are answered as they stand, and nothing is said or written (review UP2-1)', async () => {
    const { db, base } = await world();
    await askAgain(db, { ...base, requestId: 'press-1' });
    db.put(PLAN, endedByCode(db.peek(PLAN)));
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const before = db.everything();
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'sent', allowedFrom: null, replay: true, saved: true });
    expect(db.everything()).toEqual(before);
    expect(said).not.toHaveBeenCalled();
  });
  it('the plan ends between the request and its entry: the request was made, no entry is written, and it is said once (review UP2-2)', async () => {
    const { db, base, mine } = await world();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    // the first commit is the request's: it arms the second, the entry's, where the plan ends before the entry lands
    db.beforeNextCommit(() => { db.beforeNextCommit(() => db.put(PLAN, endedByCode(db.peek(PLAN)))); });
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'sent', allowedFrom: null, replay: false, saved: false });
    expect(db.peek(REQUEST).open.requestId).toBe('press-1');
    expect(db.peek(PLAN).status).toBe('ended');
    expect(mine()).toEqual([]);
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0][0]).toMatch(/^\[plan-updates\] a check was asked for and its answer was not recorded: plan plan-1, update [0-9a-f]+: the plan ended meanwhile$/);
  });
  describe('a press id of a request the night\'s run has already answered (review UP2-3)', () => {
    /** The request made on the job's update, then answered by the night's run (the wakes' own closed shape), then a later check's update. */
    async function answered() {
      const w = await world();
      await askAgain(w.db, { ...w.base, requestId: 'press-1' });
      const asked = w.db.peek(REQUEST);
      w.db.put(REQUEST, { ...asked, open: null, recent: [{ ...asked.open, outcome: 'woken', wakeId: 'wake-1', night: '2026-12-21', ruleVersion: 'plan-wake/2' }], updatedAt: '2026-12-22T02:00:00.000Z' });
      w.db.put('ideaUpdates/later', { ...w.update, updateId: 'later', at: '2026-12-22T02:00:00.000Z' });
      return { ...w, later: { ...w.base, updateId: 'later', requestId: 'press-1', nowIso: '2026-12-22T15:00:00.000Z' } };
    }
    it('writes no entry on another update: no request stands, and nothing was asked about it', async () => {
      const { db, later, update, mine } = await answered();
      const before = db.everything();
      expect(await askAgain(db, later)).toEqual({ state: 'sent', allowedFrom: null, replay: true, saved: false });
      expect(db.everything()).toEqual(before);
      expect(mine().map((e) => e.detail.updateId)).toEqual([update.updateId]);
    });
    it('control: the later update can be answered, so the row above is refused for the request and not for the update', async () => {
      const { db, later, mine } = await answered();
      expect(await keepUpdate(db, { uid: later.uid, planId: later.planId, updateId: 'later', nowIso: later.nowIso })).toMatchObject({ saved: true, replay: false });
      expect(mine().map((e) => `${e.detail.answer} ${e.detail.updateId}`).sort()).toContain('keep later');
    });
    it('on its own update the recorded answer is still answered as there, and nothing more is written', async () => {
      const { db, base } = await answered();
      const before = db.everything();
      expect(await askAgain(db, { ...base, requestId: 'press-1', nowIso: '2026-12-22T15:00:00.000Z' })).toEqual({ state: 'sent', allowedFrom: null, replay: true, saved: true });
      expect(db.everything()).toEqual(before);
    });
    it('an entry that failed while the request was open is not written once the request is answered: said the first time, and not owed after', async () => {
      const w = await world();
      const said = vi.spyOn(console, 'error').mockImplementation(() => {});
      w.db.hooks.failCommitOf = (path) => path.startsWith('ideaEvents/');
      await askAgain(w.db, { ...w.base, requestId: 'press-1' });
      w.db.hooks.failCommitOf = null;
      expect(said).toHaveBeenCalledTimes(1);
      const asked = w.db.peek(REQUEST);
      w.db.put(REQUEST, { ...asked, open: null, recent: [{ ...asked.open, outcome: 'woken', wakeId: 'wake-1', night: '2026-12-21', ruleVersion: 'plan-wake/2' }], updatedAt: '2026-12-22T02:00:00.000Z' });
      const before = w.db.everything();
      expect(await askAgain(w.db, { ...w.base, requestId: 'press-1', nowIso: '2026-12-22T15:00:00.000Z' })).toEqual({ state: 'sent', allowedFrom: null, replay: true, saved: false });
      expect(w.db.everything()).toEqual(before);
      expect(w.mine()).toEqual([]);
      expect(said).toHaveBeenCalledTimes(1);
    });
  });
});

describe('Stop following, from the panel', () => {
  it('ONE transaction: the plan ends, its counter lets go of it, and both entries are created with it', async () => {
    const { db, update, idOf, base } = await world();
    const n = db.log.commits.length;
    const out = await stopFromPanel(db, { ...base, rev: 2 });
    expect(out).toMatchObject({ replay: false, plan: { planId: PLAN_ID, status: 'ended', ended: { by: 'player', at: NOW } } });
    const stopped = eventIdOf({ sessionId: PLAN_ID, kind: 'plan_stopped', stepId: null, attempt: null });
    const answered = idOf('update_answered', 'stop');
    expect(commitsSince(db, n)).toEqual([[`update ${PLAN}`, `set ideaPlanIndex/${UID}`, `create ideaEvents/${stopped}`, `create ideaEvents/${answered}`]]);
    expect(db.peek(PLAN)).toMatchObject({ status: 'ended', ended: { by: 'player' } });
    expect(db.peek(`ideaPlanIndex/${UID}`).following).toEqual([]);
    expect(db.peek(`ideaEvents/${stopped}`)).toMatchObject({ kind: 'plan_stopped', by: 'player', at: NOW });
    expect(db.peek(`ideaEvents/${answered}`)).toMatchObject({
      kind: 'update_answered', by: 'player', at: NOW, stepId: update.updateId,
      detail: { updateId: update.updateId, answer: 'stop', outcome: 'quiet', woke: 'check_date' }, summary: 'You stopped following after this update.',
    });
    // in the record's order the stop comes first, then the answer that asked for it
    expect(db.peek(`ideaEvents/${stopped}`).seq < db.peek(`ideaEvents/${answered}`).seq).toBe(true);
  });
  it('planted: if the entries cannot be created the plan is not stopped either', async () => {
    const { db, base } = await world();
    const before = db.everything();
    db.hooks.failCommitOf = (path) => path.startsWith('ideaEvents/');
    await expect(stopFromPanel(db, { ...base, rev: 2 })).rejects.toThrow(/planted: the commit failed/);
    expect(db.everything()).toEqual(before);
  });
  it('a plan that already ended is not stopped twice: nothing is written, and how it ended stands', async () => {
    const { db, base } = await world();
    await stopFromPanel(db, { ...base, rev: 2 });
    const before = db.everything();
    for (const rev of [2, 3, 99]) expect(await stopFromPanel(db, { ...base, rev, nowIso: '2026-12-22T15:00:00.000Z' })).toMatchObject({ replay: true, plan: { status: 'ended', ended: { by: 'player', at: NOW } } });
    expect(db.everything()).toEqual(before);
  });
  it('a plan the check ended meanwhile is not stopped by the player: no entry says they did', async () => {
    // ended before the press
    const a = await world();
    a.db.put(PLAN, endedByCode(a.db.peek(PLAN)));
    const before = a.db.everything();
    expect(await stopFromPanel(a.db, { ...a.base, rev: 2 })).toMatchObject({ replay: true, plan: { status: 'ended', ended: { by: 'code', reason: 'wrong_if_hit' } } });
    expect(a.db.everything()).toEqual(before);
    // ended between the stop's read and its write: the plan is read again, and nothing is written
    const b = await world();
    b.db.beforeNextCommit(() => b.db.put(PLAN, endedByCode(b.db.peek(PLAN))));
    expect(await stopFromPanel(b.db, { ...b.base, rev: 2 })).toMatchObject({ replay: true, plan: { ended: { by: 'code' } } });
    expect(b.mine()).toEqual([]);
    expect(b.db.peek(PLAN)).toMatchObject({ status: 'ended', ended: { by: 'code' } });
    expect(b.db.peek(`ideaPlanIndex/${UID}`).following).toEqual([PLAN_ID]);
  });
  it('a revision that moved is refused with the plan as it is now, and nothing is written', async () => {
    const { db, base } = await world();
    const before = db.everything();
    await expect(stopFromPanel(db, { ...base, rev: 1 })).rejects.toMatchObject({ status: 409, code: 'plan_stale' });
    expect(db.everything()).toEqual(before);
    for (const rev of [0, -1, 1.5, '2', null, undefined]) await expect(stopFromPanel(db, { ...base, rev }), String(rev)).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
  });
  it('with no update named, the stop writes what the plan page\'s Stop writes: `plan_stopped` alone', async () => {
    const { db, base, mine } = await world();
    expect(await stopFromPanel(db, { uid: base.uid, planId: base.planId, rev: 2, nowIso: NOW })).toMatchObject({ replay: false });
    expect(mine().map((e) => e.kind)).toEqual(['plan_stopped']);
  });
});

describe('a builder that throws never blocks the player, and is counted', () => {
  it('Keep and the mark: nothing is recorded, the answer says so, and the gap is counted on the plan\'s form session in the same transaction', async () => {
    const { db, base, mine } = await world();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.noLines = true;
    const n = db.log.commits.length;
    expect(await keepUpdate(db, base)).toEqual({ saved: false, replay: false, ended: false, mark: null });
    expect(await markUpdate(db, { ...base, mark: 'useful' })).toEqual({ saved: false, replay: false, ended: false, mark: null });
    expect(commitsSince(db, n)).toEqual([[`update ${SESSION}`], [`update ${SESSION}`]]);
    expect(db.peek(SESSION)).toMatchObject({ eventGaps: 2, userId: UID, status: 'completed' });
    expect(mine()).toEqual([]);
    expect(said).toHaveBeenCalledTimes(2);
    for (const [line] of said.mock.calls) expect(line).toMatch(/^\[idea-events\] an entry was not built, so this idea's record has a gap: session plan-1, step [0-9a-f]+, kind (update_answered|player_marked): /);
    // with its lines back, the same answer is recorded
    state.noLines = false;
    expect(await keepUpdate(db, base)).toMatchObject({ saved: true, replay: false });
  });
  it('with no form session of the player\'s to count it on, it is said and nothing is written', async () => {
    for (const session of [null, { userId: 'someone-else', status: 'completed' }]) {
      const { db, base } = await world({ session: false });
      if (session) db.put(SESSION, session);
      const said = vi.spyOn(console, 'error').mockImplementation(() => {});
      state.noLines = true;
      const before = db.everything();
      expect(await keepUpdate(db, base)).toMatchObject({ saved: false });
      expect(db.everything()).toEqual(before);
      expect(said.mock.calls.map(([line]) => line.slice(0, 44))).toEqual([
        '[idea-events] an entry was not built, so thi',
        '[idea-events] the gap could not be counted: ',
      ]);
      said.mockRestore();
      state.noLines = false;
    }
  });
  it('Stop: the plan still ends, the gap is counted with it, and no entry is half written', async () => {
    const { db, base, mine } = await world();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    state.noLines = true;
    const n = db.log.commits.length;
    expect(await stopFromPanel(db, { ...base, rev: 2 })).toMatchObject({ replay: false, plan: { status: 'ended' } });
    expect(commitsSince(db, n)).toEqual([[`update ${PLAN}`, `set ideaPlanIndex/${UID}`, `update ${SESSION}`]]);
    expect(db.peek(SESSION).eventGaps).toBe(1);
    expect(mine()).toEqual([]);
  });
  it('Check again: the request stands and the answer says its entry was not saved', async () => {
    const { db, base, mine } = await world();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    state.noLines = true;
    expect(await askAgain(db, { ...base, requestId: 'press-1' })).toEqual({ state: 'sent', allowedFrom: null, replay: false, saved: false });
    expect(db.peek(REQUEST).open.requestId).toBe('press-1');
    expect(db.peek(SESSION).eventGaps).toBe(1);
    expect(mine()).toEqual([]);
  });
});
