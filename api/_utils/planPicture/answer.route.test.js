// api/_utils/planPicture/answer.route.test.js
//
// The plan page, session 2 (the go of 23 Dec 2026, 3.1) — THE PICTURE'S READ AT THE ROUTE: `GET ?picture=<id>` through the route's own
// handler, its own gate and the two stores' own readers, over the scan's in-memory database, which counts every read. Held here: off
// is a 200 that reads nothing; whose id it is and in what order it is looked for; what a refusal says and what it does not; what an
// invited player is sent; that a failure of the database is the route's to say; and that nothing is written, whatever is asked.
//
// It sits in this folder and not beside the route's other tests because the folder's guard names every file outside it that says its name.
// The switch's own shipped value is read by the first rows (mode.js, as it is on disk).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PLAYER, S, docsOf, makeScanDb, MADE_OF, otherPlan, planOn, sessionOn, worldOf } from './__fixtures__/worlds.js';

const state = vi.hoisted(() => ({ picture: false, form: 'allowlist', mode: 'on', owners: [], invited: [], user: null, db: null, limits: [] }));

vi.mock('./mode.js', () => ({ planPictureIsOn: () => state.picture }));
vi.mock('../../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  get SHARED_RESEARCH_MODE() { return state.mode; },
  SHARED_RESEARCH_BUILDER_MODE: 'off', SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'off', SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off', SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
vi.mock('../callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => state.owners.includes(uid) }));
vi.mock('../invitedPlayers/list.js', () => ({ isInvitedPlayer: (uid) => state.invited.includes(uid) }));
vi.mock('../hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: (uid) => state.owners.includes(uid) || state.idea === uid }));
vi.mock('../firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../security.js', () => ({ applySecurityMiddleware: (_req, _res, options) => { state.limits.push(options); return false; } }));
vi.mock('../authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.setConfig({ testTimeout: 20_000 });

const { default: handler } = await import('../../forge/shared-research.js');
const { ADDRESS_COUNTS, RATE_LIMITS, resetUidRateLimits } = await import('../sharedResearch/gate.js');
const { NOTICE_VERSION } = await import('../invitedPlayers/notice.js');
const { RUN_RATE_LIMITED, RUN_SERVER_ERROR } = await import('../directionPlans/lines.js');
const { playerAnswerOf } = await import('../invitedPlayers/playerView.js');
const { pictureAnswerOf } = await import('./answer.js');
const { WHY } = await import('./model.js');

const [ID, PLAN, SESSION] = ['plan-1', 'ideaPlans/plan-1', 'sharedResearchSessions/plan-1'];
const OFF = { picture: null, code: 'off' };
const NOT_FOUND = { picture: null, code: 'not_found' };
const res = () => { const r = { statusCode: null, body: null, headers: {} }; r.status = (c) => { r.statusCode = c; return r; }; r.json = (b) => { r.body = JSON.parse(JSON.stringify(b)); return r; }; r.setHeader = (k, v) => { r.headers[k] = v; return r; }; return r; };
async function get(query, { fresh = true } = {}) {
  if (fresh) resetUidRateLimits();
  const r = res();
  await handler({ method: 'GET', headers: {}, query, body: undefined }, r);
  return r;
}
const ask = (id = ID, more = {}) => get({ picture: id, ...more });
const NOTICE = { [`playerNotices/${PLAYER}`]: { userId: PLAYER, version: NOTICE_VERSION, acceptedAt: '2026-12-20T15:00:00.000Z' } };
const T1 = docsOf(MADE_OF.T1);
/** The database of the T1 world, and what else is in it. */
const holding = (docs = {}) => { state.db = makeScanDb({ ...T1, ...docs }); return state.db.log; };
const plan = (over = {}) => ({ [PLAN]: { ...planOn('AAPL'), ...over } });
const asOwner = () => { state.owners = [PLAYER]; state.invited = []; };
const asInvited = () => { state.owners = []; state.invited = [PLAYER]; };

beforeEach(() => {
  Object.assign(state, { picture: true, form: 'allowlist', mode: 'on', idea: null, user: { uid: PLAYER }, limits: [] });
  asOwner();
  holding(plan());
});
afterEach(() => { vi.restoreAllMocks(); });

describe('off, as it ships', () => {
  beforeEach(async () => { state.picture = (await vi.importActual('./mode.js')).planPictureIsOn(); });
  it('the founder\'s account: a 200 with the code "off", and nothing is read, whatever the id', async () => {
    const log = holding({ ...plan(), [SESSION]: sessionOn('AAPL') });
    for (const id of [ID, 'someone-else', '', '__x__', 'a/b', 'x'.repeat(4000)]) {
      const r = await ask(id);
      expect([r.statusCode, r.body], id).toEqual([200, OFF]);
    }
    expect(log.order).toEqual([]);
  });
  it('an invited player: the notice, and nothing else', async () => {
    asInvited();
    const log = holding({ ...plan(), ...NOTICE });
    const r = await ask();
    expect([r.statusCode, r.body, log.order]).toEqual([200, OFF, [`read playerNotices/${PLAYER}`]]);
  });
});

describe('a caller the Plans tab is off for', () => {
  it('the form\'s switch off: the same "off", with the picture on, and nothing read', async () => {
    state.form = 'off';
    const log = holding(plan());
    const r = await ask();
    expect([r.statusCode, r.body, log.order]).toEqual([200, OFF, []]);
  });
  it('admitted to the research and not to the form: the same', async () => {
    Object.assign(state, { owners: [], idea: PLAYER });
    const log = holding(plan());
    expect([(await ask()).body, log.order]).toEqual([OFF, []]);
  });
  it('the whole feature off, or no signed-in player: the gate\'s own answer, as for every request', async () => {
    const log = holding(plan());
    state.mode = 'off';
    const shut = await ask();
    expect([shut.statusCode, shut.body]).toEqual([404, { error: 'disabled' }]);
    Object.assign(state, { mode: 'on', user: null });
    expect((await ask()).statusCode).toBeNull(); // requireAuth has answered
    expect(log.order).toEqual([]);
  });
});

describe('on: one id, the plan before the form', () => {
  it('a followed plan: its picture and no code', async () => {
    const log = holding(plan());
    const r = await ask();
    expect([r.statusCode, r.body.code, r.body.picture.state, r.body.picture.night, r.body.picture.tiles.stop]).toEqual([200, null, 'found', S, '3.6% below the close']);
    expect(Object.keys(r.body)).toEqual(['picture', 'code']);
    // the plan once, by the route's own reader; no form, and not the day's counts
    expect(log.order.filter((o) => /ideaPlans|sharedResearch/.test(o))).toEqual([`read ${PLAN}`]);
    expect([log.reads, log.writes]).toEqual([9, 0]);
  });
  it('a finished form of theirs that was not followed: the same picture', async () => {
    const asPlan = (await ask()).body.picture;
    const log = holding({ [SESSION]: sessionOn('AAPL') });
    const r = await ask();
    expect([r.statusCode, r.body]).toEqual([200, { picture: asPlan, code: null }]);
    expect([log.order[0], log.order[1], log.writes]).toEqual([`read ${PLAN}`, `read ${SESSION}`, 0]);
  });
  it('a plan made from a form is the plan: the form is not looked at, and an ended plan does not fall back to it', async () => {
    let log = holding({ ...plan(), [SESSION]: sessionOn('MSFT') });
    expect((await ask()).body.picture.state).toBe('found');
    expect(log.order).not.toContain(`read ${SESSION}`);
    log = holding({ ...plan({ status: 'ended' }), [SESSION]: sessionOn('AAPL') });
    const r = await ask();
    expect([r.statusCode, r.body, log.order]).toEqual([200, { picture: null, code: 'plan_not_followed' }, [`read ${PLAN}`]]);
  });
  it.each([
    ['another player\'s plan', () => ({ [PLAN]: planOn('AAPL', { userId: 'player-2' }) })],
    ['another player\'s form', () => ({ [SESSION]: sessionOn('AAPL', { userId: 'player-2' }) })],
    ['both of another player\'s', () => ({ [PLAN]: planOn('AAPL', { userId: 'player-2' }), [SESSION]: sessionOn('AAPL', { userId: 'player-2' }) })],
    ['neither', () => ({})],
  ])('%s: one answer for all, with nothing of it said', async (_what, docs) => {
    const log = holding(docs());
    const r = await ask();
    expect([r.statusCode, r.body]).toEqual([200, NOT_FOUND]);
    expect(log.order).toEqual([`read ${PLAN}`, `read ${SESSION}`]);
  });
  it('the player is the signed-in one: an id, a stock or a night sent beside it is not read', async () => {
    const log = holding({ ...plan(), ...otherPlan('plan-9', 'MSFT', { userId: 'player-2' }) });
    const plain = (await ask()).body;
    const r = await ask(ID, { uid: 'player-2', userId: 'player-2', symbol: 'MSFT', night: '2026-12-18' });
    expect(r.body).toEqual(plain);
    expect(log.order.filter((o) => /MSFT|player-2|12-18/.test(o))).toEqual([]);
    expect((await ask('plan-9')).body).toEqual(NOT_FOUND);
  });
  it('a form that is not finished, and one that is no form: a 200 with the reason\'s code', async () => {
    holding({ [SESSION]: sessionOn('DE', { kind: 'incomplete' }) });
    expect((await ask()).body).toEqual({ picture: null, code: 'form_not_finished' });
    holding({ [SESSION]: { ...sessionOn('AAPL'), shape: undefined } });
    expect((await ask()).body).toEqual({ picture: null, code: 'form_unreadable' });
  });
  it('no picture can be drawn: the picture says why itself, and the code is null', async () => {
    const w = worldOf('gap');
    state.db = makeScanDb({ ...w.docs, [PLAN]: w.plan });
    expect((await ask()).body).toEqual({ picture: { state: 'not_available', reason: 'missing_bar', night: S, labels: ['Look only'] }, code: null });
  });
});

describe('an invited player', () => {
  beforeEach(asInvited);
  it('before the notice is accepted: the notice\'s refusal, on and off alike, and no plan, form or price is read', async () => {
    for (const on of [true, false]) {
      state.picture = on;
      const log = holding(plan());
      const r = await ask();
      expect([r.statusCode, r.body.error, log.order]).toEqual([403, 'notice_needed', [`read playerNotices/${PLAYER}`]]);
    }
  });
  it('after it: the picture, cut to what is named for a player', async () => {
    asOwner();
    const whole = (await ask()).body;
    asInvited();
    const log = holding({ ...plan(), ...NOTICE });
    const r = await ask();
    expect([r.statusCode, r.body]).toEqual([200, playerAnswerOf(whole)]);
    expect([r.body.picture.state, r.body.picture.candles.days.length, r.body.picture.tiles, r.body.code]).toEqual(['found', 60, whole.picture.tiles, null]);
    for (const part of ['versions', 'family', 'usualRange']) expect([part, part in whole.picture, part in r.body.picture]).toEqual([part, true, false]);
    expect([Object.keys(whole.picture.steps[0]).includes('numbers'), Object.keys(r.body.picture.steps[0]).includes('numbers')]).toEqual([true, false]);
    expect(log.writes).toBe(0);
  });
  it('a refusal\'s code reaches them, and an id that was never minted is read as a missing one', async () => {
    holding({ ...plan({ status: 'ended' }), ...NOTICE });
    expect((await ask()).body).toEqual({ picture: null, code: 'plan_not_followed' });
    for (const id of ['', '__x__', 'a/b', 'x'.repeat(4000)]) expect([id, (await ask(id)).body]).toEqual([id, NOT_FOUND]);
  });
});

// The plan thread's go of 24 Dec 2026 (the groundwork of the onboarding guide), item 5: "A passed check day is never printed." The picture
// measures from its own night, which is stored the next morning or later; the page prints the report's day (directionPlans/pageCheckDay.js).
describe('a day it marks that has passed by now', () => {
  const DAY = '2026-12-22'; // the session after the picture's night
  const waits = { state: 'filled', reason: null, date: DAY, rule: 'earnings', what: 'Whether orders are still rising.', earningsSymbol: 'AAPL', earningsWithin15: [{ symbol: 'AAPL', date: DAY }] };
  const fields = { nextCheck: waits };
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); });
  afterEach(() => { vi.useRealTimers(); });
  const at = async (iso) => { vi.setSystemTime(Date.parse(iso)); return (await ask()).body.picture; };
  it.each([
    ['the founder, a followed plan', asOwner, () => ({ [PLAN]: planOn('AAPL', { fields }) })],
    ['the founder, a plan to choose', asOwner, () => ({ [SESSION]: sessionOn('AAPL', { fields }) })],
    ['an invited player, a followed plan', asInvited, () => ({ [PLAN]: planOn('AAPL', { fields }), ...NOTICE })],
    ['an invited player, a plan to choose', asInvited, () => ({ [SESSION]: sessionOn('AAPL', { fields }), ...NOTICE })],
  ])('%s: both marks until the end of that Eastern day, then neither, each with the picture\'s own reason for none', async (_who, as, docs) => {
    as();
    const log = holding(docs());
    const before = await at('2026-12-23T04:59:00.000Z');
    expect([before.night, before.plan.nextCheck, before.plan.nextReport]).toEqual([S, { date: DAY, why: null }, { date: DAY, symbol: 'AAPL', why: null }]);
    const after = await at('2026-12-23T05:00:00.000Z');
    expect([after.plan.nextCheck, after.plan.nextReport]).toEqual([{ date: null, why: WHY.notStored }, { date: null, symbol: null, why: WHY.noReportStored }]);
    // nothing else of the picture is changed, and nothing is written
    expect({ ...after, plan: { ...after.plan, nextCheck: before.plan.nextCheck, nextReport: before.plan.nextReport } }).toEqual(before);
    expect(log.writes).toBe(0);
  });
});

describe('a failure is the route\'s to say', () => {
  const failing = (path) => {
    const real = makeScanDb({ ...T1, ...plan() });
    return { ...real, collection: (name) => ({ ...real.collection(name), doc: (id) => (`${name}/${id}`.startsWith(path) ? { get: async () => { throw Object.assign(new Error('14 UNAVAILABLE'), { code: 14 }); } } : real.collection(name).doc(id)) }) };
  };
  it.each(['ideaPlans/', 'agents/', 'setupScanRows/', 'dailyBars/', 'dailyRiskFacts/'])('the database down at %s: a 500 with the tab\'s own line, and no picture and no code', async (path) => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    state.db = failing(path);
    // the player's agent is found by a query
    if (path === 'agents/') { const inner = state.db.collection; state.db = { ...state.db, collection: (name) => (name === 'agents' ? { where: () => ({ get: async () => { throw new Error('14 UNAVAILABLE'); } }) } : inner(name)) }; }
    const r = await ask();
    expect([r.statusCode, r.body]).toEqual([500, { error: 'server_error', message: RUN_SERVER_ERROR }]);
    expect(logged).toHaveBeenCalledTimes(1);
  });
  it('the form\'s own read down, after no plan was found: the same, and not "not found"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const real = makeScanDb(T1);
    state.db = { ...real, collection: (name) => (name === 'sharedResearchSessions' ? { doc: () => ({ get: async () => { throw new Error('down'); } }) } : real.collection(name)) };
    expect((await ask()).statusCode).toBe(500);
  });
  it('an id no document can have, from the founder\'s account: a 400, as the plan\'s own read answers it', async () => {
    const log = holding(plan());
    for (const id of ['', 'a/b']) { const r = await ask(id); expect([id, r.statusCode, r.body.error]).toEqual([id, 400, 'invalid_request']); }
    expect(log.order).toEqual([]);
  });
});

describe('the answer\'s own second lock', () => {
  it('a caller that handed over another player\'s plan or form would still be answered "not found", as for a missing one', async () => {
    state.picture = true;
    const log = holding();
    const nothing = async () => { throw Object.assign(new Error('x'), { sharedResearch: true, status: 404 }); };
    const theirs = { userId: 'player-9' };
    const askedWith = (readers) => pictureAnswerOf(() => state.db, { uid: PLAYER, id: ID, admitted: true, readPlan: nothing, readForm: nothing, ...readers });
    expect(await askedWith({ readPlan: async () => ({ ...planOn('AAPL'), ...theirs }) })).toEqual(NOT_FOUND);
    expect(await askedWith({ readForm: async () => ({ ...sessionOn('AAPL'), ...theirs }) })).toEqual(NOT_FOUND);
    expect(await askedWith({})).toEqual(NOT_FOUND);
    expect(log.order).toEqual([]);
    // "Not there" is a reader's own word: a failure that carries the number 404 is still a failure, and so is a reader's other refusal.
    for (const failure of [Object.assign(new Error('the database'), { status: 404 }), Object.assign(new Error('refused'), { sharedResearch: true, status: 400 })]) {
      for (const which of ['readPlan', 'readForm']) await expect(askedWith({ [which]: async () => { throw failure; } })).rejects.toBe(failure);
    }
  });
});

describe('how the request is told from the others, and counted', () => {
  it('beside a list, a run\'s id or a session\'s, it is that request and no picture is asked for', async () => {
    // an invited player who has not accepted the notice: the tab's read answers them, and the picture's would refuse
    asInvited();
    let log = holding(plan());
    const list = await ask(ID, { list: 'plans' });
    expect([list.statusCode, list.body.plansTab, 'picture' in list.body]).toEqual([200, true, false]);
    expect(log.order).not.toContain(`read ${PLAN}`);
    asOwner();
    log = holding(plan());
    const run = await ask(ID, { runId: 'r-1' });
    expect([run.statusCode, run.body.error]).toEqual([404, 'run_not_found']);
    expect(log.order).not.toContain(`read ${PLAN}`);
    const session = await ask(ID, { sessionId: 's-1' });
    expect([session.statusCode, session.body.error]).toEqual([404, 'session_not_found']);
    expect(log.order).not.toContain(`read ${PLAN}`);
    // Every other list, and a run's id that is none, are read as they were before there was a picture.
    // (The scan's database makes no query, so the list of open sessions is a failure here, and still no picture.)
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect('picture' in (await ask(ID, { list: 'open' })).body).toBe(false);
    for (const more of [{ list: 'made-up' }, { runId: ['r-1'] }]) { const r = await ask(ID, more); expect([r.statusCode, r.body.error]).toEqual([400, 'invalid_request']); }
    expect(log.order).not.toContain(`read ${PLAN}`);
  });
  it('sent as a list or an object it is no picture\'s request: a session\'s read with no session, as before', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const picture of [['plan-1'], { a: 'plan-1' }]) { const r = await get({ picture }); expect([r.statusCode, r.body.error]).toEqual([400, 'invalid_request']); }
  });
  it('it is counted with the reads and never with the writes, thirty a minute, and the line past it is the tab\'s own', async () => {
    for (let i = 0; i < RATE_LIMITS.GET.limit; i += 1) expect((await get({ picture: 'none-1' }, { fresh: i === 0 })).statusCode).toBe(200);
    const over = await get({ picture: 'none-1' }, { fresh: false });
    expect([over.statusCode, over.body]).toEqual([429, { error: 'rate_limited', message: RUN_RATE_LIMITED }]);
    expect(state.limits.map((o) => o.rateLimit.bucket)).toEqual(Array.from({ length: 31 }, () => ADDRESS_COUNTS.GET));
  });
  it('whatever is asked, nothing is written', async () => {
    const log = holding({ ...plan(), [SESSION]: sessionOn('AAPL'), ...NOTICE });
    for (const who of [asOwner, asInvited]) { who(); for (const id of [ID, 'none-1', 'plan-2']) await ask(id); }
    expect([log.writes, log.order.filter((o) => !/^(?:read|query) /.test(o))]).toEqual([0, []]);
  });
});
