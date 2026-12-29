// api/forge/shared-research.offeredDirections.route.test.js
//
// THE OFFERED DIRECTIONS ON THE PLANS TAB, THROUGH THE ROUTE (the mount; the build prompt and the go of 28 Dec 2026), for the founder and for
// an invited player:
//   ruling 1   the switch off: "no offers sent, an offer's id refused, nothing read, nothing written"
//   ruling 2   the switch on: the tab's read "sends tonight's three ... in its order"
//   ruling 3   "a start by an offer's id finds its words", also "an id offered on an earlier night"
//   ruling 4   the held entry: never offered, and "a start by its id is refused as unknown"
//   ruling 6   "The tab never fails because of the offers."
//   the go, 4.1   nothing is read "before an invited player has accepted the notice"
// The switch is turned by a mock: off as shipped, on where a row says so. Two doubles stand side by side: the plans' store, and the offered
// directions' own made-up stored nights, whose every read is counted. No model, no search and no market read is asked: a start opens a run
// and goes no further here.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeRaceFirestore } from '../_utils/directionPlans/__fixtures__/raceFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';
import { MORNING_AFTER, NIGHT, NIGHT_BEFORE, nightPath, worldOf } from '../_utils/offeredDirections/__fixtures__/world.js';
import { offeredTextOf } from '../_utils/offeredDirections/catalogue.js';
import { rotationOnlyIds } from '../_utils/offeredDirections/chooser.js';
import { CATALOGUE, UNUSUAL_MOVE_FOOTNOTE } from '../_utils/offeredDirections/lines.js';
import { HELD_IDS, OFFERED_DIRECTIONS_VERSION } from '../_utils/offeredDirections/model.js';

const FOUNDER = 'u1';
const INVITED = 'u2';

const state = vi.hoisted(() => ({ on: false, user: null, db: null, kept: [], lines: [], waitUntil: null, asked: null }));
vi.mock('../_utils/offeredDirections/mode.js', async (importOriginal) => ({ ...(await importOriginal()), offeredDirectionsIsOn: () => state.on }));
vi.mock('../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));
vi.mock('../../src/config/sharedResearchFlags.js', async (importOriginal) => ({ ...(await importOriginal()), SHARED_RESEARCH_MODE: 'allowlist', SHARED_RESEARCH_FORM_MODE: 'allowlist' }));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => uid === 'u1' }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => { state.waitUntil?.(); state.kept.push(p); } }));
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({ NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]", NOTICE_CONTACT: 'removals@example.test' }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({ ...(await importOriginal()), runTurn: async () => { throw new Error('test: a model was asked'); } }));

const { default: handler } = await import('./shared-research.js');
const { NOTICE_VERSION } = await import('../_utils/invitedPlayers/notice.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');

const NIGHTS = new Set(['offeredDirectionNights', 'dailyBarNights', 'dailyBars', 'dailySplitFiles', 'dailyRiskFacts']);
const CONTEXT = Symbol.for('@vercel/request-context');
/** One database of two: the nights' collections from the offered directions' own double, every other from the plans'. */
const joined = (plans, nights) => ({
  ...plans,
  collection: (name) => { state.asked?.(name); return NIGHTS.has(name) ? nights.collection(name) : plans.collection(name); },
  getAll: (...args) => (NIGHTS.has(args[0].path.split('/')[0]) ? nights.getAll(...args) : plans.getAll(...args)),
});

let env;
let world;
/** The offered directions' database as the route is handed it: the made-up world, unless a row stands another in its place. */
let nightsDb;
const fresh = () => {
  env = makeRaceFirestore({
    'agents/agent-1': { ownerId: FOUNDER, name: 'Atlas', archetype: 'contrarian' },
    'agents/agent-2': { ownerId: INVITED, name: 'Orion', archetype: 'contrarian' },
    [`playerNotices/${INVITED}`]: { userId: INVITED, version: NOTICE_VERSION, acceptedAt: MORNING_AFTER.toISOString() },
  });
  world = worldOf({ market: 1.1, moves: { XLE: 6.4, XLK: 2.2, XLU: -1.3 }, marks: { XLF: 9, XLV: 6 } });
  nightsDb = world.db;
  state.db = joined(makeMaskedDb(env.db).db, { collection: (name) => nightsDb.collection(name), getAll: (...args) => nightsDb.getAll(...args) });
};
async function send(uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null, setHeader: () => r, status: (c) => { r.statusCode = c; return r; }, json: (b) => { r.body = b; return r; } };
  await handler(method === 'POST' ? { method, headers: {}, query: {}, body: payload } : { method, headers: {}, query: payload, body: undefined }, r);
  return { status: r.statusCode, body: r.body };
}
/** The night's own document is slow to come (it waits for `gate`), and everything after it waits with it. */
function slowNight(gate) {
  const real = world.db;
  nightsDb = { collection: (name) => ({ where: (...a) => real.collection(name).where(...a), doc: (id) => { const ref = real.collection(name).doc(id); return { path: ref.path, id, get: () => gate.then(() => ref.get()), create: (d) => ref.create(d) }; } }), getAll: (...a) => real.getAll(...a) };
}
const good = (r) => { expect(r.status, JSON.stringify(r.body)).toBe(200); return r.body; };
const tabOf = async (uid) => good(await send(uid, 'GET', { list: 'plans' }));
const start = (uid, more) => send(uid, 'POST', { action: 'run', op: 'start', requestId: 'req-1', ...more });
const sessions = () => [...env.store.keys()].filter((p) => p.startsWith('sharedResearchSessions/')).map((p) => env.doc(p));
/** The whole store of the plans, as text: a row that says "nothing was written" compares it. */
const stored = () => JSON.stringify([...env.store.keys()].sort().map((p) => [p, env.doc(p)]));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(MORNING_AFTER);
  vi.stubEnv('INVITED_PLAYER_UIDS', INVITED);
  Object.assign(state, { on: true, kept: [], lines: [], waitUntil: null, asked: null });
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) vi.spyOn(console, m).mockImplementation((...args) => { state.lines.push(args.join(' ')); });
  fresh();
});
afterEach(() => {
  delete globalThis[CONTEXT];
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe.each([['the founder', FOUNDER], ['an invited player', INVITED]])('%s', (_who, uid) => {
  describe('the switch off', () => {
    beforeEach(() => { state.on = false; });
    it('the tab sends no offers, and of the nights nothing is read and nothing written', async () => {
      expect((await tabOf(uid)).offers).toEqual([]);
      expect([world.fake.readTotal(), world.fake.writes, state.kept, state.lines]).toEqual([0, [], [], []]);
    });
    it('every id of the catalogue is refused as unknown, with words beside it too; nothing is opened', async () => {
      const before = stored();
      for (const { id, text } of CATALOGUE) {
        const r = await start(uid, { offerId: id, text });
        expect([r.status, r.body.error, r.body.message], id).toEqual([400, 'invalid_request', 'That is not possible right now. Reload the page.']);
      }
      expect(stored()).toBe(before);
    });
  });

  describe('the switch on', () => {
    it('the tab sends tonight\'s three, in their order, with the footnote on the one whose reason is the "unusually large move" line; the night is stored once', async () => {
      const { offers } = await tabOf(uid);
      const night = world.fake.get(nightPath(NIGHT));
      expect(night.offered.map((o) => o.whyCode)).toEqual(['sector_move', 'unusual_moves', null]);
      expect(offers).toEqual(night.offered.map((o, i) => ({
        id: o.id, text: offeredTextOf(o.id),
        why: [expect.stringMatching(/^The Energy sector fund moved /), expect.stringMatching(/ made an unusually large move on Tuesday, December 22\.$/), null][i],
        ...(i === 1 ? { footnote: UNUSUAL_MOVE_FOOTNOTE } : {}),
      })));
      expect(world.fake.writes.map((w) => w.path)).toEqual([nightPath(NIGHT)]);
      // the next read of the tab costs one document of the nights, and says the same
      const before = world.fake.readTotal();
      expect((await tabOf(uid)).offers).toEqual(offers);
      expect([world.fake.readTotal() - before, world.fake.writes.length]).toEqual([1, 1]);
      // nothing of a player's is in the night
      expect(JSON.stringify(night)).not.toMatch(/"u[12]"|agent-|userId/);
    });
    it('with the offers taken out, the answer is the same as with the switch off, field by field and in the same order', async () => {
      const on = await tabOf(uid);
      state.on = false;
      const off = await tabOf(uid);
      expect(on.offers).toHaveLength(3);
      expect(JSON.stringify({ ...on, offers: [] })).toBe(JSON.stringify(off));
    });
    it('a start by tonight\'s id, and by one offered on an earlier night, is given the catalogue\'s words; the id is kept beside the run', async () => {
      const [tonight] = (await tabOf(uid)).offers;
      const earlier = rotationOnlyIds(NIGHT_BEFORE).find((id) => !HELD_IDS.includes(id));
      expect((await tabOf(uid)).offers.map((o) => o.id)).not.toContain(earlier);
      for (const id of [tonight.id, earlier]) {
        fresh();
        // words sent beside the id are not read: the screen sends none, and a request that does cannot change an offer's words
        const { run } = good(await start(uid, { offerId: id, text: 'Something the screen made up' }));
        expect(run.direction).toBe(offeredTextOf(id));
        const [one, ...more] = sessions();
        expect([more, one.offerId, one.entry.observation, one.form.input.text]).toEqual([[], id, offeredTextOf(id), offeredTextOf(id)]);
        expect(JSON.stringify(one)).not.toContain('made up');
      }
    });
    it('a start by an offer\'s id counts as one of the day\'s two', async () => {
      const [{ id }] = (await tabOf(uid)).offers;
      good(await start(uid, { offerId: id }));
      expect((await tabOf(uid)).runs).toEqual({ usedToday: 1, perDay: 2 });
    });
    it('a start by the held entry\'s id, or by one the catalogue does not hold, is refused as unknown, and nothing is opened', async () => {
      const before = stored();
      for (const id of [...HELD_IDS, 'streaming-music', '', null, 7]) {
        const r = await start(uid, { offerId: id, text: 'Streaming video' });
        expect([r.status, r.body.error, r.body.message], String(id)).toEqual([400, 'invalid_request', 'That is not possible right now. Reload the page.']);
      }
      expect(stored()).toBe(before);
    });
    it('a night stored with the held entry in it is not shown it: three others, with no reason', async () => {
      const [a, b] = rotationOnlyIds(NIGHT_BEFORE);
      world.fake.put(nightPath(NIGHT), {
        schemaVersion: 1, version: OFFERED_DIRECTIONS_VERSION, night: NIGHT, createdAt: MORNING_AFTER.toISOString(), missing: [],
        offered: [a, HELD_IDS[0], b].map((id, i) => ({ slot: i + 1, id, whyCode: null, blanks: null })),
      });
      const { offers } = await tabOf(uid);
      expect(offers.map((o) => [HELD_IDS.includes(o.id), o.why])).toEqual(Array(3).fill([false, null]));
    });

    it.each([
      ['the store refuses every read of the nights', () => { nightsDb = { collection: () => { throw Object.assign(new Error('UNAVAILABLE'), { code: 14 }); }, getAll: async () => { throw new Error('x'); } }; }],
      ['the night cannot be stored', () => { world.fake.failCreate = Object.assign(new Error('ABORTED'), { code: 10 }); }],
    ])('the offers cannot be read (%s): the tab answers all the same, with none', async (_what, breaks) => {
      state.on = false;
      const today = JSON.stringify(await tabOf(uid));
      state.on = true;
      breaks();
      expect(JSON.stringify(await tabOf(uid))).toBe(today);
      expect(state.lines.filter((l) => l.includes('the offered directions were not read, so the tab has none'))).toHaveLength(1);
    });

    it.each([['on the platform the late read is handed to waitUntil', true], ['off it nothing waits for the late read', false]])('the offers are slow: the tab answers after the deadline, with none, and %s', async (_what, platform) => {
      state.on = false;
      const today = JSON.stringify(await tabOf(uid));
      state.on = true;
      if (platform) globalThis[CONTEXT] = { get: () => ({ waitUntil: () => undefined }) };
      let open;
      const gate = new Promise((resolve) => { open = resolve; });
      slowNight(gate);
      const said = () => state.lines.filter((l) => l.includes('offered directions'));
      // beside the tab's own reads, not before them: each of those is asked for while the offers are still awaited
      const early = new Set();
      const late = new Set();
      state.asked = (name) => { if (!NIGHTS.has(name)) (said().length === 0 ? early : late).add(name); };
      const began = performance.now();
      expect(JSON.stringify(await tabOf(uid))).toBe(today);
      const took = performance.now() - began;
      expect(took).toBeGreaterThan(1450);
      expect(took).toBeLessThan(6000);
      expect([[...early].filter((name) => ['sharedResearchQuota', 'sharedResearchSessions', 'ideaPlans'].includes(name)).sort(), [...late]]).toEqual([['ideaPlans', 'sharedResearchQuota', 'sharedResearchSessions'], []]);
      expect(said()).toEqual(['[direction-plans] the offered directions were not read within 1500 ms, so the tab has none']);
      expect([state.kept.length, world.fake.writes]).toEqual([platform ? 1 : 0, []]);
      // the answer is out; the read goes on, and ends in the night's one write
      open();
      await vi.waitFor(() => expect(said()).toHaveLength(2));
      expect(said()[1]).toMatch(/^\[direction-plans\] the late read of the offered directions: it ended as chosen, after \d+ ms$/);
      expect(world.fake.writes.map((w) => w.path)).toEqual([nightPath(NIGHT)]);
      await Promise.all(state.kept);
    });
    it('the offers are slow and the platform refuses to keep the late read: the tab answers all the same, and one line says so, without the refusal\'s own words', async () => {
      state.on = false;
      const today = JSON.stringify(await tabOf(uid));
      state.on = true;
      globalThis[CONTEXT] = { get: () => ({ waitUntil: () => undefined }) };
      state.waitUntil = () => { throw new TypeError('no context for u1'); };
      let open;
      slowNight(new Promise((resolve) => { open = resolve; }));
      expect(JSON.stringify(await tabOf(uid))).toBe(today);
      expect([state.kept, state.lines.filter((l) => l.includes('waitUntil'))]).toEqual([[], ['[shared-research] waitUntil unusable for a late read: TypeError']]);
      open();
      await vi.waitFor(() => expect(world.fake.writes).toHaveLength(1));
    });
  });
});

it('before an invited player has accepted the notice nothing of the nights is read, and no offer is sent', async () => {
  env.store.delete(`playerNotices/${INVITED}`);
  const tab = await tabOf(INVITED);
  expect(tab.notice).toMatchObject({ accepted: false, ready: true });
  expect(Object.keys(tab).sort()).toEqual(['notice', 'pilot', 'plansTab', 'runs']);
  expect([world.fake.readTotal(), world.fake.writes]).toEqual([0, []]);
  // and a start by an offer's id is refused for the notice, before the id is looked at
  const r = await start(INVITED, { offerId: 'cybersecurity-software' });
  expect([r.status, r.body.error]).toEqual([403, 'notice_needed']);
});
