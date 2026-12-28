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
import { PLAYER, S, docsOf, laterWorld, makeScanDb, MADE_OF, otherPlan, planOn, reportDates, sessionOn, worldOf } from './__fixtures__/worlds.js';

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

// Monitoring in tabs, the server half, Part E (the plan thread's rulings 6 to 8 of 25 Dec 2026): the replay of a followed plan's pattern is
// a second answer of this read. The replay's own rules are in replay.test.js; here, what is the route's.
describe('the pattern\'s replay: `&replay=1`', () => {
  const NO_REPLAY = (code) => ({ patternReplay: null, code });
  const LATER = [[100, 101.2], [101, 99.1], [99, 98.3]]; // 22, 23 and 24 Dec 2026
  const replay = (id = ID, more = {}) => ask(id, { replay: '1', ...more });
  const panel = async (id = ID) => (await get({ panel: id })).body.panel;
  /** A world of two nights, followed at `createdAt` (the evening of S when it is left out), in the route's own database. */
  const world = (name = 'T1', { docs = {}, plan: over = {}, ...more } = {}) => {
    const w = laterWorld(name, { later: LATER, plan: over, ...more });
    state.db = makeScanDb({ ...w.docs, [PLAN]: w.plan, [SESSION]: w.session, ...docs });
    return { ...w, log: state.db.log };
  };
  beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(Date.parse('2026-12-26T15:00:00.000Z')); });
  afterEach(() => { vi.useRealTimers(); });

  it('off, as it ships: "off" and nothing read; an invited player\'s notice, and nothing else', async () => {
    state.picture = (await vi.importActual('./mode.js')).planPictureIsOn();
    const { log } = world();
    expect([(await replay()).body, log.order]).toEqual([NO_REPLAY('off'), []]);
    asInvited();
    const theirs = world('T1', { docs: NOTICE });
    expect([(await replay()).body, theirs.log.order]).toEqual([NO_REPLAY('off'), [`read playerNotices/${PLAYER}`]]);
  });
  it('a followed plan: its replay and no code, eleven documents, each once, no form and nothing written', async () => {
    const { log } = world('T1', { docs: reportDates('AAPL', ['2027-01-28']) });
    const r = await replay();
    expect([r.statusCode, Object.keys(r.body), r.body.code]).toEqual([200, ['patternReplay', 'code'], null]);
    const { then, since, now, reportDay } = r.body.patternReplay;
    expect([then.night, then.picture.state, since.days.length, now.night, now.close.text, reportDay]).toEqual([S, 'found', 4, '2026-12-24', '$98.30', '2027-01-28']);
    expect([log.reads, new Set(log.order).size, log.writes, log.order[0]]).toEqual([11, 11, 0, `read ${PLAN}`]);
    expect(log.order.filter((o) => o.includes('sharedResearch'))).toEqual([]);
  });
  it('asked for with any other value, or as a list, it is the picture\'s request, answered as it was', async () => {
    world();
    const plain = await ask();
    expect(Object.keys(plain.body)).toEqual(['picture', 'code']);
    for (const value of ['0', '', 'true', '11', ' 1', ['1'], { a: '1' }, undefined]) expect(JSON.stringify((await ask(ID, { replay: value })).body), JSON.stringify(value)).toBe(JSON.stringify(plain.body));
  });
  it('the night the plan came in is the price line\'s first day, whenever it was followed', async () => {
    const days = {};
    for (const at of [
      '2026-12-18T20:59:59.000Z', '2026-12-18T21:30:00.000Z', '2026-12-20T15:00:00.000Z', '2026-12-21T14:00:00.000Z', '2026-12-21T20:59:59.000Z',
      '2026-12-21T21:00:00.000Z', '2026-12-22T15:00:00.000Z', '2026-12-23T22:00:00.000Z', '2026-12-24T17:59:00.000Z',
    ]) {
      world('T1', { plan: { createdAt: at } });
      const [shown, { body }] = [await panel(), await replay()];
      expect([at, body.patternReplay.then.night]).toEqual([at, shown.price.from]);
      // and the days since are the price line's days, one for one
      expect([at, body.patternReplay.since.days.map((d) => d.date)]).toEqual([at, shown.price.series.map((d) => d.day)]);
      days[at] = shown.price.from;
    }
    // before the close it is the session before; from the close on, that day's
    expect(Object.values(days)).toEqual(['2026-12-17', '2026-12-18', '2026-12-18', '2026-12-18', '2026-12-18', S, S, '2026-12-23', '2026-12-23']);
    // the day before Christmas closes at one: followed a minute later, the price line has no second day yet and names none
    world('T1', { plan: { createdAt: '2026-12-24T18:01:00.000Z' } });
    const [shown, { body }] = [await panel(), await replay()];
    expect([shown.price.state === 'shown', shown.price.from, body.patternReplay.then.night, body.patternReplay.since.days.map((d) => d.date)]).toEqual([false, undefined, '2026-12-24', ['2026-12-24']]);
  });
  it('it comes back for the plans the panel says it does for, and for no other', async () => {
    const seen = { yes: 0, no: [] };
    const check = async (what) => {
      const [shown, { body }] = [await panel(), await replay()];
      expect([what, shown.pattern?.replay ?? false]).toEqual([what, body.patternReplay !== null]);
      if (body.patternReplay === null) seen.no.push(body.code); else seen.yes += 1;
    };
    for (const name of Object.keys(MADE_OF)) { world(name); await check(name); }
    world('T1', { archetype: 'degen' }); await check('an archetype with no pattern of its own');
    world('T1', { archetype: 'degen', plan: { archetype: 'momentum_chaser' } }); await check('a plan that keeps the archetype it was followed with');
    world('T1', { archetype: 'momentum_chaser', plan: { archetype: 'degen' } }); await check('a plan followed with an archetype that has none');
    world('T1', { archetype: 'contrarian', plan: { archetype: 'momentum_chaser' } }); await check('a plan followed as a Trend Follower, by a Contrarian today');
    world('T1', { archetype: 'momentum_chaser', plan: { archetype: 'contrarian' } }); await check('a plan followed as a Contrarian, by a Trend Follower today');
    const w = world('T1'); const { [`setupScanRows/${w.night}_AAPL_tf1`]: _row, ...rest } = w.docs;
    state.db = makeScanDb({ ...rest, [PLAN]: w.plan }); await check('no row tonight');
    world('T1', { plan: { status: 'ended', ended: { at: '2026-12-23T15:00:00.000Z', by: 'player', reason: 'player_stopped' } } }); await check('a plan that has ended');
    state.picture = false; world('T1'); await check('the picture off');
    // every world but the Contrarian's, which have no replay by a code of their own, and the two plans that keep a Trend Follower's
    const ct = Object.keys(MADE_OF).filter((name) => MADE_OF[name].family === 'ct1');
    expect([seen.yes, seen.no.sort()]).toEqual([Object.keys(MADE_OF).length - ct.length + 2, ['archetype_has_no_family', 'archetype_has_no_family', ...[...ct, 'and the plan'].map(() => 'no_replay_for_this_family'), 'not_computed_yet', 'off', 'plan_not_followed']]);
  });
  it('a plan alone: another player\'s, a missing one and a finished form nobody follows are all "not found", and no form is looked for', async () => {
    for (const docs of [{ [PLAN]: planOn('AAPL', { userId: 'player-2' }) }, {}, { [SESSION]: sessionOn('AAPL') }]) {
      const log = holding(docs);
      expect([(await replay()).body, log.order]).toEqual([NO_REPLAY('not_found'), [`read ${PLAN}`]]);
    }
    // the answer's second lock, for a caller that handed over another player's plan
    const taken = () => { throw new Error('the database was taken'); };
    const asked = { uid: PLAYER, id: ID, admitted: true, readForm: taken, replay: { startDayOf: () => S, todayEt: '2026-12-26' } };
    expect(await pictureAnswerOf(taken, { ...asked, readPlan: async () => planOn('AAPL', { userId: 'player-9' }) })).toEqual(NO_REPLAY('not_found'));
  });
  it('the player is the signed-in one, and no day, night or stock sent beside it is read', async () => {
    world();
    const plain = (await replay()).body;
    const { log } = world('T1', { docs: otherPlan('plan-9', 'MSFT', { userId: 'player-2' }) });
    expect((await replay(ID, { uid: 'player-2', userId: 'player-2', symbol: 'MSFT', night: '2026-12-18', startDay: '2026-12-18', todayEt: '2030-01-01' })).body).toEqual(plain);
    expect(log.order.filter((o) => /MSFT|player-2|12-18/.test(o))).toEqual([]);
    expect((await replay('plan-9')).body).toEqual(NO_REPLAY('not_found'));
  });
  describe('an invited player', () => {
    beforeEach(asInvited);
    it('before the notice is accepted: the notice\'s refusal, and no plan, row or price is read', async () => {
      const { log } = world();
      const r = await replay();
      expect([r.statusCode, r.body.error, log.order]).toEqual([403, 'notice_needed', [`read playerNotices/${PLAYER}`]]);
    });
    it('after it: every part of the replay, and its picture cut as the page\'s own is', async () => {
      for (const name of ['T1', 'T4', 'D1', 'D6', 'gap']) {
        asOwner();
        const docs = { ...NOTICE, ...reportDates(MADE_OF[name].symbol, ['2027-01-28']) };
        world(name, { docs });
        const whole = (await replay()).body;
        asInvited();
        world(name, { docs });
        const cut = (await replay()).body;
        expect(cut, name).toEqual(playerAnswerOf(whole));
        const { then, ...rest } = whole.patternReplay;
        const { then: theirs, ...kept } = cut.patternReplay;
        expect(kept, name).toEqual(rest);
        expect(theirs, name).toEqual({ ...then, picture: then.picture === null ? null : playerAnswerOf({ picture: then.picture }).picture });
        if (then.picture !== null) for (const part of ['versions', 'family', 'usualRange']) expect([name, part, part in then.picture, part in theirs.picture]).toEqual([name, part, true, false]);
      }
    });
    it('a refusal\'s code reaches them, and an id that was never minted is read as a missing one', async () => {
      world('T1', { docs: NOTICE, archetype: 'degen' });
      expect((await replay()).body).toEqual(NO_REPLAY('archetype_has_no_family'));
      world('R1', { docs: NOTICE });
      expect((await replay()).body).toEqual(NO_REPLAY('no_replay_for_this_family'));
      world('T1', { docs: NOTICE });
      for (const id of ['', '__x__', 'a/b', 'x'.repeat(4000)]) expect([id, (await replay(id)).body]).toEqual([id, NO_REPLAY('not_found')]);
    });
  });
  it('a check day it marks that has passed by now is left out of it, as it is of the picture', async () => {
    const DAY = '2026-12-28';
    const waits = { state: 'filled', reason: null, date: DAY, rule: 'earnings', what: 'Whether orders are still rising.', earningsSymbol: 'AAPL', earningsWithin15: [{ symbol: 'AAPL', date: DAY }] };
    const at = async (iso) => { vi.setSystemTime(Date.parse(iso)); const { createdAt } = laterWorld('T1', { later: [] }).plan; world('T1', { plan: { ...planOn('AAPL', { fields: { nextCheck: waits } }), createdAt } }); return (await replay()).body.patternReplay; };
    const [before, after] = [await at('2026-12-29T04:59:00.000Z'), await at('2026-12-29T05:00:00.000Z')];
    expect([before.then.picture.plan.nextCheck, before.then.picture.plan.nextReport]).toEqual([{ date: DAY, why: null }, { date: DAY, symbol: 'AAPL', why: null }]);
    expect([after.then.picture.plan.nextCheck, after.then.picture.plan.nextReport]).toEqual([{ date: null, why: WHY.notStored }, { date: null, symbol: null, why: WHY.noReportStored }]);
    expect({ ...after, then: { ...after.then, picture: { ...after.then.picture, plan: before.then.picture.plan } } }).toEqual(before);
  });
  it('the database down at any step of it is a 500, and never a replay with a part missing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    for (const path of ['setupScanRows/2026-12-21_', 'dailyBars/XLK', 'dailyRiskFacts/2026-12-24_', 'dailyRiskFacts/2026-12-21_XLK', 'companyReportDates/']) {
      const real = (world(), state.db);
      const down = (name, id) => `${name}/${id}`.startsWith(path);
      const failed = async () => { throw Object.assign(new Error('14 UNAVAILABLE'), { code: 14 }); };
      state.db = { ...real, getAll: async (...refs) => (refs.some((ref) => ref.path?.startsWith(path)) ? failed() : real.getAll(...refs)), collection: (name) => ({ ...real.collection(name), doc: (id) => (down(name, id) ? { path: `${name}/${id}`, get: failed } : real.collection(name).doc(id)) }) };
      const r = await replay();
      expect([path, r.statusCode, r.body]).toEqual([path, 500, { error: 'server_error', message: RUN_SERVER_ERROR }]);
    }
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
