// api/forge/shared-research.panel.route.test.js
//
// Beta task 3.3, the update panel, AT THE ROUTE: the read `GET ?panel=<planId>` and the action `{ action: 'panel' }`,
// behind the research form's own gate (no switch of the panel's own: the plan thread's ruling of 24 Dec 2026, answer 9).
// Held here: who reaches them (a player the form's switch admits; an invited player once the notice is accepted; for
// anyone else each answers exactly as it did before the panel existed); the player's id is the gate's, never a field of
// the request; an invited player's answer is cut by the invited players' view and loses nothing; nothing is written
// by the read. The update each row reads is one the REAL nightly job stored.
//
// Harness: shared-research.planAdmission.route.test.js's mocks (the flags, the cockpit list, the idea records'
// admission, auth), over the wake store's in-memory database; INVITED_PLAYER_UIDS is read for real. The form's market
// reads are NOT mocked here: the nightly job that stores this file's updates reads earnings dates through them, from
// the fixture's own vendor, and no row of this file reaches a form's step.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { checkDbOf, planOfNight, runAt, seedOf } from '../_utils/planChecks/__fixtures__/checkNight.js';

const state = vi.hoisted(() => ({ mode: 'allowlist', form: 'allowlist', cockpit: [], hyp: [], user: null, db: null, checks: false, wakes: false }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
vi.mock('../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return state.checks; } }));
vi.mock('../../src/config/planWakeFlags.js', async (original) => ({ ...(await original()), get PLAN_WAKE_ENABLED() { return state.wakes; } }));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.cockpit.includes(uid) }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => state.hyp.includes(uid) }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({ NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]", NOTICE_CONTACT: 'removals@example.test' }));

const { default: handler } = await import('./shared-research.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { NOTICE_VERSION } = await import('../_utils/invitedPlayers/notice.js');
const { panelAnswerOf } = await import('../_utils/planUpdates/answer.js');
const { playerAnswerOf } = await import('../_utils/invitedPlayers/playerView.js');
const { PLAN_STALE_LINE } = await import('../_utils/ideaPlans/words.js');

const INVITED_ENV = 'INVITED_PLAYER_UIDS';
const OWNER = 'u-owner'; // on the cockpit list and admitted to the idea records: the founder's path
const GUEST = 'u-invited'; // on the invited list only
// admitted to the idea records, not on the cockpit list. While the research route's mode is 'allowlist' (this file's
// default) the SHARED gate refuses them, before the panel is asked anything; with the mode 'on' they reach the route,
// and only the form's own switch, asked about this caller, stands between them and the panel (review UP3-1)
const IDEAS = 'u-ideas-only';
const STRANGER = 'u-nobody';
const NOW = Date.parse('2026-12-21T15:00:00.000Z'); // Monday 21 Dec, 10 AM in New York
const PLAN = { [OWNER]: 'plan-owner', [GUEST]: 'plan-guest' };

async function call(uid, { method = 'GET', query = {}, body = undefined } = {}) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = () => r;
  await handler({ method, headers: {}, query, body }, r);
  return { status: r.statusCode, body: r.body };
}
const read = (uid, query) => call(uid, { query });
const act = (uid, body) => call(uid, { method: 'POST', body: { action: 'panel', ...body } });
const accept = (uid) => state.db.put(`playerNotices/${uid}`, { userId: uid, version: NOTICE_VERSION, acceptedAt: '2026-12-20T15:00:00.000Z' });
const updateOf = (uid) => Object.values(state.db.all('ideaUpdates')).find((u) => u.userId === uid);
const playersEntries = () => Object.values(state.db.everything()).filter((d) => d?.by === 'player' && typeof d.entryId === 'string');

beforeEach(async () => {
  // both players' plans, checked by the real job in one night
  const plans = [OWNER, GUEST].map((uid) => planOfNight({ planId: PLAN[uid], userId: uid }));
  const db = checkDbOf({ ...seedOf({ plan: plans[0] }), ...seedOf({ plan: plans[1] }) });
  const out = await runAt(db);
  if (out.updatesWritten !== 2 || out.results?.quiet !== 2) throw new Error(`panel.route.test.js: the job did not store two quiet updates: ${JSON.stringify(out.results)}`);
  Object.assign(state, { mode: 'allowlist', form: 'allowlist', db, cockpit: [OWNER], hyp: [OWNER, IDEAS], checks: false, wakes: false });
  process.env[INVITED_ENV] = GUEST;
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  for (const m of ['warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); delete process.env[INVITED_ENV]; });

describe('GET ?panel=<planId>: one plan\'s panel', () => {
  it('a player the form\'s switch admits reads { panel }, the panel\'s own answer, and nothing is written', async () => {
    const before = state.db.everything();
    const r = await read(OWNER, { panel: PLAN[OWNER] });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(Object.keys(r.body)).toEqual(['panel']);
    expect(r.body).toEqual(await panelAnswerOf(state.db, { uid: OWNER, planId: PLAN[OWNER], nowMs: NOW }));
    expect(r.body.panel).toMatchObject({ planId: PLAN[OWNER], symbol: 'DE', following: true, check: { code: 'quiet', on: false, next: null }, head: { code: 'quiet' }, update: { result: 'quiet', line: { by: 'code' } } });
    expect(state.db.everything()).toEqual(before);
  });
  it('an invited player reads it only once the notice is accepted; then whole: the invited players\' view cuts nothing of it', async () => {
    const before = state.db.everything();
    const refused = await read(GUEST, { panel: PLAN[GUEST] });
    expect(refused).toMatchObject({ status: 403, body: { error: 'notice_needed', notice: { version: NOTICE_VERSION, accepted: false } } });
    expect(JSON.stringify(refused.body)).not.toContain('panel');
    expect(state.db.everything()).toEqual(before);
    accept(GUEST);
    const r = await read(GUEST, { panel: PLAN[GUEST] });
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const raw = await panelAnswerOf(state.db, { uid: GUEST, planId: PLAN[GUEST], nowMs: NOW });
    expect(r.body).toEqual(raw);
    expect(r.body).toEqual(playerAnswerOf(raw));
    expect(r.body.panel.update.updateId).toBe(updateOf(GUEST).updateId);
  });
  it('another player\'s plan, and a plan that is not there, answer alike, on both paths', async () => {
    accept(GUEST);
    const answers = [
      await read(OWNER, { panel: PLAN[GUEST] }), await read(OWNER, { panel: 'no-such-plan' }),
      await read(GUEST, { panel: PLAN[OWNER] }), await read(GUEST, { panel: 'no-such-plan' }),
    ];
    for (const a of answers) expect(a).toMatchObject({ status: 404, body: { error: 'plan_not_found' } });
    expect(new Set(answers.map((a) => JSON.stringify(a.body))).size).toBe(1);
    // the line is the Plans tab's kind: the screen puts its own "Try again" beside it, so the line does not end with one
    expect(answers[0].body.message).not.toMatch(/try again\.?$/i);
  });
  it('an id that is none: refused for the founder\'s path; read as a missing plan for an invited player (the invited players\' ruling R3)', async () => {
    accept(GUEST);
    for (const panel of ['', 'a/b', 'a b', 'x'.repeat(200)]) {
      expect(await read(OWNER, { panel }), panel.slice(0, 8)).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
      expect(await read(GUEST, { panel }), panel.slice(0, 8)).toMatchObject({ status: 404, body: { error: 'plan_not_found' } });
    }
    expect(await read(GUEST, { panel: '__name__' })).toMatchObject({ status: 404, body: { error: 'plan_not_found' } });
  });
  it('for a caller the form\'s switch does not admit, the request goes on exactly as a GET without it does', async () => {
    for (const uid of [IDEAS, STRANGER]) {
      const bare = await read(uid, {});
      expect(await read(uid, { panel: PLAN[OWNER] }), uid).toEqual(bare);
      expect(JSON.stringify(bare.body)).not.toContain('panel');
    }
    // the form's switch off: the founder's path too
    state.form = 'off';
    expect(await read(OWNER, { panel: PLAN[OWNER] })).toEqual(await read(OWNER, {}));
    // the research route off: nobody
    state.mode = 'off';
    for (const uid of [OWNER, GUEST]) expect(await read(uid, { panel: PLAN[uid] })).toMatchObject({ status: 404, body: { error: 'disabled' } });
  });
  it('a caller the route admits and the form does not: the form\'s switch is asked about THIS caller, and no panel is read (review UP3-1)', async () => {
    state.mode = 'on';
    const bare = await read(IDEAS, {});
    // the control: this caller is past the shared gate (one it refuses answers 404 `disabled`, and the row would hold nothing)
    expect(bare).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
    for (const panel of [PLAN[OWNER], 'no-such-plan']) expect(await read(IDEAS, { panel }), panel).toEqual(bare);
    expect(JSON.stringify(bare.body)).not.toContain('panel');
    // and under the same mode the founder's path still reads its own
    expect(await read(OWNER, { panel: PLAN[OWNER] })).toMatchObject({ status: 200, body: { panel: { planId: PLAN[OWNER] } } });
  });
  it('beside a list, a run, a session or a picture, the other read answers and no panel is read', async () => {
    for (const other of [{ list: 'plans' }, { list: 'open' }, { runId: 'run-1' }, { sessionId: 'session-1' }, { picture: PLAN[OWNER] }]) {
      const withPanel = await read(OWNER, { panel: PLAN[OWNER], ...other });
      expect(withPanel, JSON.stringify(other)).toEqual(await read(OWNER, other));
      expect(Object.keys(withPanel.body ?? {})).not.toContain('panel');
    }
    // a panel named more than once is no plan's id
    expect(await read(OWNER, { panel: [PLAN[OWNER], PLAN[OWNER]] })).toEqual(await read(OWNER, {}));
    // ANOTHER parameter named more than once is no string either, and no earlier read takes the request: it is refused
    // as the same request without `panel` is, and no panel is read in its place (review UP8-4)
    for (const other of [{ picture: ['q', 'r'] }, { runId: ['r', 's'] }, { sessionId: ['a', 'b'] }, { list: ['plans', 'open'] }]) {
      const withPanel = await read(OWNER, { panel: PLAN[OWNER], ...other });
      expect(withPanel, JSON.stringify(other)).toEqual(await read(OWNER, other));
      expect(withPanel, JSON.stringify(other)).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
      expect(Object.keys(withPanel.body ?? {})).not.toContain('panel');
    }
  });
});

describe('POST { action: \'panel\' }: the player\'s answers', () => {
  it('keep, then the mark, then stop: each answers { panel, done } with the panel as it is afterwards', async () => {
    const updateId = updateOf(OWNER).updateId;
    const kept = await act(OWNER, { op: 'keep', planId: PLAN[OWNER], updateId });
    expect(kept.status, JSON.stringify(kept.body)).toBe(200);
    expect(Object.keys(kept.body)).toEqual(['panel', 'done']);
    expect(kept.body.done).toEqual({ op: 'keep', saved: true, replay: false, request: null, allowedFrom: null, allowedFromWords: null });
    expect(kept.body.panel.update).toMatchObject({ answers: ['keep'], mark: null });
    const marked = await act(OWNER, { op: 'mark', planId: PLAN[OWNER], updateId, mark: 'useful' });
    expect(marked.body).toMatchObject({ done: { op: 'mark', saved: true, replay: false }, panel: { update: { answers: ['keep'], mark: 'useful' } } });
    const stopped = await act(OWNER, { op: 'stop', planId: PLAN[OWNER], updateId, rev: 2 });
    expect(stopped.body).toMatchObject({ done: { op: 'stop', saved: true, replay: false }, panel: { following: false, ended: { by: 'player' }, update: { answers: ['keep', 'stop'] }, actions: { stop: false, newIdea: true } } });
    // every entry is the signed-in player's, at the server's time; the other player's plan is untouched
    expect(playersEntries().map((e) => [e.kind, e.userId, e.sessionId, e.at]).sort()).toEqual([
      ['plan_stopped', OWNER, PLAN[OWNER], '2026-12-21T15:00:00.000Z'], ['player_marked', OWNER, PLAN[OWNER], '2026-12-21T15:00:00.000Z'],
      ['update_answered', OWNER, PLAN[OWNER], '2026-12-21T15:00:00.000Z'], ['update_answered', OWNER, PLAN[OWNER], '2026-12-21T15:00:00.000Z'],
    ]);
    expect(state.db.peek(`ideaPlans/${PLAN[GUEST]}`).status).toBe('following');
  });
  it('"Check again": closed while either switch is off (an answer, nothing kept); open, the request stands for the next nightly run', async () => {
    const updateId = updateOf(OWNER).updateId;
    const before = state.db.everything();
    const closed = await act(OWNER, { op: 'again', planId: PLAN[OWNER], updateId, requestId: 'press-1' });
    expect(closed).toMatchObject({ status: 200, body: { done: { op: 'again', saved: false, request: 'off' }, panel: { actions: { again: false } } } });
    expect(state.db.everything()).toEqual(before);
    Object.assign(state, { checks: true, wakes: true });
    const sent = await act(OWNER, { op: 'again', planId: PLAN[OWNER], updateId, requestId: 'press-1' });
    expect(sent).toMatchObject({ status: 200, body: { done: { op: 'again', saved: true, replay: false, request: 'sent' }, panel: { actions: { again: true }, update: { answers: ['check_again'] } } } });
    expect(state.db.peek(`ideaCheckRequests/${PLAN[OWNER]}`)).toMatchObject({ userId: OWNER, open: { requestId: 'press-1', session: '2026-12-21' } });
    // no check ran and nothing was spent: the checks' own records are as the nightly job left them
    expect(state.db.all('ideaChecks')).toEqual(Object.fromEntries(Object.entries(before).filter(([p]) => p.startsWith('ideaChecks/')).map(([p, d]) => [p.split('/')[1], d])));
  });
  it('an invited player answers only once the notice is accepted, and the answer is cut by the same view and loses nothing', async () => {
    const updateId = updateOf(GUEST).updateId;
    const before = state.db.everything();
    expect(await act(GUEST, { op: 'keep', planId: PLAN[GUEST], updateId })).toMatchObject({ status: 403, body: { error: 'notice_needed' } });
    expect(state.db.everything()).toEqual(before);
    accept(GUEST);
    const kept = await act(GUEST, { op: 'keep', planId: PLAN[GUEST], updateId });
    expect(kept.status, JSON.stringify(kept.body)).toBe(200);
    // held against the answer as it is BEFORE the view, built here: an answer already cut can only equal itself cut
    // again, and would show no loss (review UP8-5)
    const raw = { ...(await panelAnswerOf(state.db, { uid: GUEST, planId: PLAN[GUEST], nowMs: NOW })), done: { op: 'keep', saved: true, replay: false, request: null, allowedFrom: null, allowedFromWords: null } };
    expect(kept.body).toEqual(raw);
    expect(kept.body).toEqual(playerAnswerOf(raw));
    expect(kept.body).toMatchObject({ done: { op: 'keep', saved: true }, panel: { update: { updateId, answers: ['keep'] } } });
    // an id that is none is read as a missing one (ruling R3): the update's, and the plan's
    expect(await act(GUEST, { op: 'keep', planId: PLAN[GUEST], updateId: 'a/b' })).toMatchObject({ status: 404, body: { error: 'update_not_found' } });
    expect(await act(GUEST, { op: 'keep', planId: '__name__', updateId })).toMatchObject({ status: 404, body: { error: 'plan_not_found' } });
  });
  it('the player\'s id is the gate\'s: a body that names another player answers nothing of theirs and writes nothing', async () => {
    accept(GUEST);
    const theirs = updateOf(OWNER).updateId;
    const before = state.db.everything();
    const forged = { uid: OWNER, userId: OWNER, ownerId: OWNER };
    // requests closed, then open: the same refusal for every operation, and no word of the other player's plan
    for (const open of [false, true]) {
      Object.assign(state, { checks: open, wakes: open });
      for (const op of ['keep', 'mark', 'again', 'stop']) {
        const r = await act(GUEST, { op, planId: PLAN[OWNER], updateId: theirs, mark: 'useful', rev: 2, requestId: 'press-1', ...forged });
        expect(r, `${op} ${open}`).toMatchObject({ status: 404 });
        expect(Object.keys(r.body).sort(), `${op} ${open}`).toEqual(['error', 'message']);
      }
    }
    // the player's own plan with the other player's update
    for (const op of ['keep', 'mark', 'again', 'stop']) {
      expect(await act(GUEST, { op, planId: PLAN[GUEST], updateId: theirs, mark: 'useful', rev: 2, requestId: 'press-2' }), op).toMatchObject({ status: 404, body: { error: 'update_not_found' } });
    }
    expect(state.db.everything()).toEqual(before);
  });
  it('for a caller the form\'s switch does not admit, `panel` is an unknown action, as before', async () => {
    const updateId = updateOf(OWNER).updateId;
    const before = state.db.everything();
    for (const uid of [IDEAS, STRANGER]) {
      const unknown = await call(uid, { method: 'POST', body: { action: 'no-such-action' } });
      expect(await act(uid, { op: 'keep', planId: PLAN[OWNER], updateId }), uid).toEqual(unknown);
    }
    state.form = 'off';
    expect(await act(OWNER, { op: 'keep', planId: PLAN[OWNER], updateId })).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
    expect(state.db.everything()).toEqual(before);
  });
  it('a caller the route admits and the form does not: `panel` is an unknown action for THIS caller, and nothing is written (review UP3-1)', async () => {
    state.mode = 'on';
    const updateId = updateOf(OWNER).updateId;
    const before = state.db.everything();
    const unknown = await call(IDEAS, { method: 'POST', body: { action: 'no-such-action' } });
    // the control: this caller is past the shared gate, and is told the action is none (not 404 `disabled`)
    expect(unknown).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
    for (const op of ['keep', 'mark', 'again', 'stop']) expect(await act(IDEAS, { op, planId: PLAN[OWNER], updateId, mark: 'useful', rev: 2, requestId: 'press-1' }), op).toEqual(unknown);
    expect(state.db.everything()).toEqual(before);
    // and under the same mode the founder's path still answers
    expect(await act(OWNER, { op: 'keep', planId: PLAN[OWNER], updateId })).toMatchObject({ status: 200, body: { done: { op: 'keep', saved: true } } });
  });
  it('a stale revision answers with the plan store\'s refusal; an operation that is none is refused', async () => {
    const updateId = updateOf(OWNER).updateId;
    expect(await act(OWNER, { op: 'stop', planId: PLAN[OWNER], updateId, rev: 1 })).toMatchObject({ status: 409, body: { error: 'plan_stale' } });
    for (const op of [undefined, 'delete', 'Keep', ['keep']]) expect(await act(OWNER, { op, planId: PLAN[OWNER], updateId }), String(op)).toMatchObject({ status: 400, body: { error: 'invalid_request' } });
    expect(state.db.peek(`ideaPlans/${PLAN[OWNER]}`).status).toBe('following');
  });
  it('a refused Stop reads the plan\'s own line for a plan that moved, as the plan page\'s Stop does, on both paths: nothing went wrong (review UP4-2)', async () => {
    accept(GUEST);
    for (const uid of [OWNER, GUEST]) {
      const body = { op: 'stop', planId: PLAN[uid], updateId: updateOf(uid).updateId, rev: 1 };
      const fromPanel = await act(uid, body);
      const fromPlanPage = await call(uid, { method: 'POST', body: { action: 'plan', op: 'stop', planId: PLAN[uid], rev: 1 } });
      expect(fromPlanPage, uid).toMatchObject({ status: 409, body: { error: 'plan_stale', message: PLAN_STALE_LINE } });
      expect(fromPanel, uid).toMatchObject({ status: 409, body: { error: 'plan_stale', message: PLAN_STALE_LINE } });
      // the panel's other failures still read the Plans tab's lines: none ends with "Try again"
      for (const bad of [{ ...body, op: 'none' }, { ...body, planId: 'no-such-plan' }, { op: 'keep', planId: PLAN[uid], updateId: 'no-such-update' }]) {
        const r = await act(uid, bad);
        expect(r.status, JSON.stringify(bad)).toBeGreaterThanOrEqual(400);
        expect(r.body.message, JSON.stringify(bad)).not.toMatch(/try again\.?$/i);
      }
    }
  });
  // Main's rule since the onboarding guide's groundwork: wherever a plan is answered whole, a check day that has passed is
  // left out (directionPlans/pageCheckDay.js). The panel's refused Stop is one more such answer.
  it('a refused Stop never prints a passed check day: the plan it hands back holds the day while it is today or ahead and not after, on both paths; the stored plan keeps it', async () => {
    accept(GUEST);
    for (const uid of [OWNER, GUEST]) {
      const path = `ideaPlans/${PLAN[uid]}`;
      const stored = state.db.peek(path);
      expect(stored.nextCheck.date, uid).toBe('2026-12-28');
      const refused = () => act(uid, { op: 'stop', planId: PLAN[uid], updateId: updateOf(uid).updateId, rev: 1 });
      vi.setSystemTime(Date.parse('2026-12-28T15:00:00.000Z'));
      const onTheDay = await refused();
      expect(onTheDay, uid).toMatchObject({ status: 409, body: { error: 'plan_stale', plan: { planId: PLAN[uid], rev: stored.rev, nextCheck: { date: '2026-12-28' } } } });
      vi.setSystemTime(Date.parse('2026-12-29T15:00:00.000Z'));
      const after = await refused();
      expect(after, uid).toMatchObject({ status: 409, body: { error: 'plan_stale', plan: { planId: PLAN[uid], rev: stored.rev, nextCheck: { date: null } } } });
      // only the day goes: the rest of the plan is the one sent the day before
      expect({ ...after.body.plan, nextCheck: onTheDay.body.plan.nextCheck }).toEqual(onTheDay.body.plan);
      // no day anywhere in the answer is behind the day of the request
      const days = JSON.stringify(after.body.plan.nextCheck) + JSON.stringify(after.body.plan.research?.fields?.nextCheck ?? null);
      expect(days).not.toContain('2026-12-28');
      expect(state.db.peek(path)).toEqual(stored);
      vi.setSystemTime(NOW);
    }
  });
});
