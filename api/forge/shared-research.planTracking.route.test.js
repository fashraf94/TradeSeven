// api/forge/shared-research.planTracking.route.test.js
//
// THE TRACKED NUMBERS OF A FOLLOWED PLAN, AT THE ROUTE ("Feel alive", part B, page 1; the plan thread's page of 1 Jan 2027):
// the Plans tab's one read, `GET ?list=plans`, with that switch off and on. Held here:
//   - "Where the build joins `api/forge/shared-research.js`: with the switch off, every answer of the route is byte for
//     byte today's." The same request on the same store, off and on: off, the bill holds not one read of the prices or of
//     the scan, a plan is asked for not one field more and no row holds the piece; on, the bill is the same reads AND the
//     tracked numbers', and but for the piece the answer is the same, key for key.
//   - "Sent on each followed row of the Plans tab's answer, as one piece of numbers, ids and days."
//   - "A plan whose numbers are late or threw is sent as it is today. Never rejects, never slows the tab."
//   - while the check on a followed plan runs, no numbers are sent (the plan's health by night is not read yet).
//   - an invited (pilot) player: the invited players' view does not name the piece, so it is not sent to one. That waits
//     for the plan thread's word (the page names no line of that view).
// The read's own answers and its counted documents are in planTracking/reader.test.js; the model's rules in
// planTracking/model.test.js; the deadline's in directionPlans/rowTracking.test.js and tab.tracking.test.js.
//
// Harness: shared-research.planPattern.route.test.js's (the flags, the cockpit list, the idea records' admission, auth),
// over the research form's in-memory store with the Plans tab's masked reads. The stored documents are written here by
// hand: a plan's light fields and what it kept at its follow, its form's stored row, the nightly prices and the scan's.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';
import { STATES, TRACKING_VERSION } from '../_utils/planTracking/constants.js';

const state = vi.hoisted(() => ({ form: 'allowlist', cockpit: [], hyp: [], user: null, db: null, tracked: false, pattern: false, checks: false }));
// THE SWITCH, read when it is asked: 'shipped' is the file's own value, whatever it is
vi.mock('../../src/config/planTrackedNumbersFlags.js', async (original) => {
  const shipped = await original();
  return { get PLAN_TRACKED_NUMBERS_ENABLED() { return state.tracked === 'shipped' ? shipped.PLAN_TRACKED_NUMBERS_ENABLED : state.tracked; } };
});
// the pattern's state on a row, and the check on a followed plan: each off, but for the rows that say otherwise
vi.mock('../../src/config/planPatternStateFlags.js', () => ({ get PLAN_PATTERN_STATE_ENABLED() { return state.pattern; } }));
vi.mock('../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return state.checks; } }));
vi.mock('../../src/config/sharedResearchFlags.js', () => ({
  SHARED_RESEARCH_MODES: Object.freeze(['off', 'allowlist', 'on']),
  SHARED_RESEARCH_MODE: 'allowlist',
  SHARED_RESEARCH_BUILDER_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_BUILDER_MODE: 'on',
  SHARED_RESEARCH_QUESTIONS_MODES: Object.freeze(['off', 'on']),
  SHARED_RESEARCH_QUESTIONS_MODE: 'on',
  SHARED_RESEARCH_UNIVERSE_MODES: Object.freeze(['off', 'founder', 'on']),
  SHARED_RESEARCH_UNIVERSE_MODE: 'off',
  SHARED_RESEARCH_FORM_MODES: Object.freeze(['off', 'allowlist']),
  get SHARED_RESEARCH_FORM_MODE() { return state.form; },
}));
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
const { PLAN_TRACKING_DEADLINE_MS } = await import('../_utils/directionPlans/rowTracking.js');

const INVITED_ENV = 'INVITED_PLAYER_UIDS';
const OWNER = 'u-owner'; // on the cockpit list and admitted to the idea records: the founder's path
const GUEST = 'u-invited'; // on the invited list only: a pilot player
const NOW = Date.parse('2026-12-23T15:00:00.000Z'); // Wednesday 23 Dec 2026, ten in the morning in New York: the latest night in is Tuesday's
const AT = '2026-12-22T15:00:00.000Z';
const NIGHT = '2026-12-22';
const KEPT = { family: 'tf1', sectorFund: { fund: 'XLI', listVersion: 'sector-funds/1' }, until: { day: '2027-02-10', from: 'next_report' } };

const sessionOf = (uid, id, symbol) => ({ sessionId: id, userId: uid, status: 'completed', shape: 'form', planRow: { schema: 'plan-row/v1', lead: 'research', day: NIGHT, at: AT, symbol } });
const planOf = (uid, id, symbol, followedAt, over = {}) => ({
  schema: 'fantasytrades.plan/1', planId: id, userId: uid, rev: 1, status: 'following', ended: null, choice: { symbol, name: symbol, at: followedAt },
  health: { state: 'not_checked', at: AT, reason: null, strainedChecks: 0, calmChecks: 0 }, story: [], nextCheck: { date: '2026-12-30', rule: 'interval' }, lastCheck: null,
  createdAt: followedAt, updatedAt: AT, atFollow: KEPT, archetype: 'momentum_chaser', setup: null, ...over,
});
/**
 * A player's plans: ETN followed on Thursday 17 Dec (first open the 18th, and a pattern added on the 21st); DE followed on
 * Monday the 21st (first open the 22nd); CAT followed this morning before the open (its first price is not in); HON, a plan
 * from before a follow kept its facts; and GE, followed on the 15th and stopped yesterday (its last open was this morning).
 */
const playerDocs = (uid) => {
  const { atFollow: _atFollow, archetype: _archetype, setup: _setup, ...old } = planOf(uid, `${uid}-hon`, 'HON', '2026-12-10T15:00:00.000Z');
  const plans = [
    planOf(uid, `${uid}-etn`, 'ETN', '2026-12-17T15:00:00.000Z'),
    planOf(uid, `${uid}-de`, 'DE', '2026-12-21T15:00:00.000Z'),
    planOf(uid, `${uid}-cat`, 'CAT', '2026-12-23T14:00:00.000Z'),
    old,
    planOf(uid, `${uid}-ge`, 'GE', '2026-12-15T15:00:00.000Z', { status: 'ended', ended: { at: AT, by: 'player', reason: 'player_stopped' } }), // as the plans' own code stores a player's stop
  ];
  return Object.fromEntries(plans.flatMap((p) => [[`sharedResearchSessions/${p.planId}`, sessionOf(uid, p.planId, p.choice.symbol)], [`ideaPlans/${p.planId}`, p]]));
};
const barOf = ([open, close]) => ({ open, high: Math.max(open, close) + 0.4, low: Math.min(open, close) - 0.4, close, volume: 1_234_567 });
const barDoc = (symbol, byDay) => ({ [`dailyBars/${symbol}_2026`]: { symbol, bars: Object.fromEntries(Object.entries(byDay).map(([d, oc]) => [d, barOf(oc)])), splits: {} } });
const SESSIONS = ['2026-12-16', '2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22'];
const flat = (price) => Object.fromEntries(SESSIONS.map((d) => [d, [price, price]]));
const ETN_CASE = {
  id: '2026-12-18_ETN_tf1', symbol: 'ETN', signalSession: '2026-12-18', entrySession: '2026-12-21', dueSession: '2027-01-06', saleSessionIfDue: '2027-01-07',
  scan: { family: 'tf1', gate: 'tf-setup-v1', levels: 'levels-v1' }, levels: { stop: 322.1, target: 351.8, close: 333.4 },
  independence: { counts: true, eligible: true, first: null, through: '2027-01-07' }, followed: true, notFollowedWhy: null,
  fillCheck: { session: '2026-12-21', price: 334.1, source: 'daily_open', failed: [], why: null, tie: null, result: 'passed' }, ending: null,
};
/** The nightly prices and the scan: five market days in, a finished night, one case on ETN whose night was finished in time. */
const MARKET = {
  ...barDoc('ETN', { '2026-12-18': [331.2, 333.4], '2026-12-21': [334.1, 336.9], '2026-12-22': [337.3, 335.2] }),
  ...barDoc('DE', { '2026-12-22': [412.6, 415.1] }),
  ...barDoc('GE', flat(30.4)),
  ...barDoc('XLI', { ...flat(141.7), '2026-12-22': [142.3, 143.1] }),
  ...Object.fromEntries(SESSIONS.map((d) => [`dailyBarNights/${d}`, { status: 'complete', splits: { held: true, rejected: [], splits: [] } }])),
  'setupScanState/tf1': { family: 'tf1', floor: '2026-12-01', lastFinished: NIGHT, lastFinishedAt: '2026-12-23T11:36:00.000Z' },
  [`setupScanCases/${ETN_CASE.id}`]: ETN_CASE,
  'setupScanNights/2026-12-18_tf1': { family: 'tf1', night: '2026-12-18', status: 'finished', at: '2026-12-19T08:00:00.000Z' },
};

let masked;
function useStore(more = {}) {
  masked = makeMaskedDb(makeSrFirestore({ ...playerDocs(OWNER), ...playerDocs(GUEST), ...MARKET, ...more }).db);
  state.db = masked.db;
  return masked;
}
async function tab(uid) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.setHeader = () => r;
  await handler({ method: 'GET', headers: {}, query: { list: 'plans' }, body: undefined }, r);
  return { status: r.statusCode, body: r.body };
}
/** One read of the tab, with the reads it made: each by its kind and its collection, sorted; and the fields it asked of a plan. */
async function billed(uid) {
  const from = masked.costs.length;
  const r = await tab(uid);
  const costs = masked.costs.slice(from);
  const reads = costs.map((c) => `${c.kind} ${c.path.split(',')[0].split('/')[0]}`).sort();
  return { ...r, reads, planFields: costs.find((c) => c.kind === 'query' && c.path === 'ideaPlans')?.fields ?? null };
}
const TRACKING_READS = /^(?:getAll dailyBars|getAll dailyBarNights|getAll dailySplitFiles|get setupScanState|query setupScanCases|get setupScanNights)$/;
const followed = (body) => body.rows.filter((row) => row.kind === 'followed');
const piecesOf = (body) => Object.fromEntries(followed(body).map((row) => [row.symbol, Object.hasOwn(row, 'trackedNumbers') ? row.trackedNumbers : 'none']));
const statesOf = (body) => Object.fromEntries(Object.entries(piecesOf(body)).map(([symbol, piece]) => [symbol, piece === 'none' ? 'none' : piece.state.id]));
const withoutPieces = (body) => ({ ...body, rows: body.rows.map((row) => { const { trackedNumbers: _gone, ...rest } = row; return rest; }) });
const trackingLines = () => console.warn.mock.calls.map((c) => c.join(' ')).filter((l) => l.includes('tracked numbers'));
let makeDoc;
const accept = (uid) => makeDoc(`playerNotices/${uid}`, { userId: uid, version: NOTICE_VERSION, acceptedAt: '2026-12-20T15:00:00.000Z' });

beforeEach(() => {
  Object.assign(state, { form: 'allowlist', cockpit: [OWNER], hyp: [OWNER], tracked: false, pattern: false, checks: false });
  process.env[INVITED_ENV] = GUEST;
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  for (const m of ['warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
  makeDoc = (path, data) => state.db.collection(path.split('/')[0]).doc(path.split('/')[1]).set(data);
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); delete process.env[INVITED_ENV]; });

describe('the switch as it ships', () => {
  // THE DARK ROW A FLIP MOVES (BUILD_RULES §2), with its pin in src/config/planTrackedNumbersFlags.test.js
  it('is off: the tab holds no piece, asks a plan for no field more and reads nothing of the prices or the scan', async () => {
    useStore();
    state.tracked = 'shipped';
    const { status, body, reads, planFields } = await billed(OWNER);
    expect(status, JSON.stringify(body)).toBe(200);
    expect(followed(body)).toHaveLength(5);
    expect(statesOf(body)).toEqual({ ETN: 'none', DE: 'none', CAT: 'none', HON: 'none', GE: 'none' });
    expect(reads.filter((r) => TRACKING_READS.test(r))).toEqual([]);
    expect(planFields).not.toEqual(expect.arrayContaining(['atFollow']));
    expect(JSON.stringify(body)).not.toMatch(/trackedNumbers|plan-tracking|atFollow|sector-funds/);
  });
});

describe('the switch off: not one read more, and the answer is the same byte for byte', () => {
  it('off and on, the same request on the same store: off makes none of the tracked numbers\' reads and sends no piece; but for the piece, on sends the same answer', async () => {
    useStore();
    const off = await billed(OWNER);
    state.tracked = true;
    const on = await billed(OWNER);
    state.tracked = false;
    const again = await billed(OWNER);
    for (const r of [off, on, again]) expect(r.status, JSON.stringify(r.body)).toBe(200);

    // OFF: no row holds the field, the store was asked nothing of the prices or the scan, and a plan was asked for its usual fields
    expect(JSON.stringify(off.body)).not.toMatch(/trackedNumbers|plan-tracking/);
    expect(off.reads.filter((r) => TRACKING_READS.test(r))).toEqual([]);
    for (const field of ['atFollow', 'archetype', 'setup']) expect(off.planFields, field).not.toContain(field);
    // THE CONTROL: ON, the same request does read them. Three plans need a read (ETN, DE and GE): a stock's year each and
    // their one fund's, once; the nights' two reads, once for all; and for each the scan's state and the stock's cases,
    // with the night of ETN's one case
    expect(on.reads.filter((r) => TRACKING_READS.test(r))).toEqual([
      'get setupScanNights', ...Array(3).fill('get setupScanState'), 'getAll dailyBarNights', ...Array(4).fill('getAll dailyBars'), 'getAll dailySplitFiles', ...Array(3).fill('query setupScanCases'),
    ]);
    // and every other read is the same read: ON's bill is OFF's bill and those thirteen
    expect(on.reads.filter((r) => !TRACKING_READS.test(r))).toEqual(off.reads);
    expect(on.reads).toHaveLength(off.reads.length + 13);
    // a plan is asked for three fields more, at the end of the same list
    expect(on.planFields).toEqual([...off.planFields, 'atFollow', 'archetype', 'setup']);
    // the answer: ON without its pieces is OFF's, key for key and in the same order; OFF read twice is the same text
    expect(JSON.stringify(withoutPieces(on.body))).toBe(JSON.stringify(off.body));
    expect(JSON.stringify(again.body)).toBe(JSON.stringify(off.body));
    expect(again.reads).toEqual(off.reads);
    expect(again.planFields).toEqual(off.planFields);
  });
  it('anything but a literal true is off: a truthy value that is not `true` hands the tab no rule', async () => {
    useStore();
    const off = await billed(OWNER);
    for (const value of ['true', 1, {}, null, undefined]) {
      state.tracked = value;
      const { body, reads, planFields } = await billed(OWNER);
      expect(JSON.stringify(body), String(value)).toBe(JSON.stringify(off.body));
      expect(reads, String(value)).toEqual(off.reads);
      expect(planFields, String(value)).toEqual(off.planFields);
    }
  });
  // (that the route asks the switch in one place, the tab's read, is held by src/config/planTrackedNumbersFlags.test.js)
  it('beside the pattern\'s state: off, the pattern\'s rows stand as they do without this build; on, the piece is the row\'s last field', async () => {
    // the pattern's state on, the tracked numbers off: the pattern's rows stand as they do with this build absent
    useStore({ 'agents/agent-1': { ownerId: OWNER, archetype: 'momentum_chaser', name: 'Ace' } });
    state.pattern = true;
    const off = await billed(OWNER);
    expect(off.status).toBe(200);
    expect(followed(off.body).filter((row) => Object.hasOwn(row, 'pattern'))).toHaveLength(4);
    expect(JSON.stringify(off.body)).not.toMatch(/trackedNumbers/);
    state.tracked = true;
    const on = await billed(OWNER);
    expect(JSON.stringify(withoutPieces(on.body))).toBe(JSON.stringify(off.body));
    // both pieces on a followed row: the pattern's state, then the tracked numbers, the row's last field
    expect(Object.keys(followed(on.body)[0]).slice(-2)).toEqual(['pattern', 'trackedNumbers']);
  });
});

describe('the switch on: one piece on each followed row', () => {
  beforeEach(() => { state.tracked = true; });

  it('each row says where its plan stands, as an id: a full position, the starter only, waiting for the first open, not tracked, waiting for the last open', async () => {
    useStore();
    const { status, body } = await billed(OWNER);
    expect(status).toBe(200);
    expect(statesOf(body)).toEqual({ ETN: STATES.fullPosition, DE: STATES.starterOnly, CAT: STATES.waitingFirstOpen, HON: STATES.notTracked, GE: STATES.waitingLastOpen });
    for (const piece of Object.values(piecesOf(body))) expect([piece.version, piece.costs]).toEqual([TRACKING_VERSION, 'before_costs']);
    // the field is the row's last: every key the row had stands before it, in its order
    expect(Object.keys(followed(body)[0]).at(-1)).toBe('trackedNumbers');
  });
  it('ETN, whole: the starter at the first open, the pattern\'s addition at its entry with its id and its rule version, the three lines at last night\'s close', async () => {
    useStore();
    const { ETN } = piecesOf((await billed(OWNER)).body);
    const units = 25 / 331.2 + 75 / 334.1;
    // Monday's close was 336.9 and Tuesday's 335.2: both lines that hold the stock fell that far from their peak
    const fell = expect.closeTo((1 - 335.2 / 336.9) * 100, 9);
    expect(ETN).toEqual({
      version: 'plan-tracking/1', archetype: 'momentum_chaser', family: 'tf1', costs: 'before_costs', starter: 25,
      // the last open is the one the "Follow until" day sets, while nothing has ended the plan
      days: { followed: '2026-12-17', firstOpen: '2026-12-18', until: { day: '2027-02-10', from: 'next_report' }, lastOpen: '2027-02-11', end: null },
      state: { id: 'full_position', since: '2026-12-21', scheduledSale: '2027-01-07', caseId: '2026-12-18_ETN_tf1' },
      asOf: '2026-12-22',
      lines: {
        plan: { result: units * 335.2 - 100, final: false, asOf: '2026-12-22', deepestFall: fell, why: null, on: null, detail: null },
        stock: { result: (100 / 331.2) * 335.2 - 100, final: false, asOf: '2026-12-22', deepestFall: fell, why: null, on: null, detail: null },
        fund: { symbol: 'XLI', listVersion: 'sector-funds/1', result: (100 / 141.7) * 143.1 - 100, final: false, asOf: '2026-12-22', deepestFall: 0, why: null, on: null, detail: null },
      },
      exposure: { atFull: 2 / 3, invested: ETN.exposure.invested, reachedFull: true },
      split: { starter: (25 / 331.2) * 335.2 - 25, added: ETN.split.added },
      events: [
        { kind: 'starter_buy', day: '2026-12-18', price: 331.2, amount: 25 },
        { kind: 'addition_buy', day: '2026-12-21', price: 334.1, amount: 75, caseId: '2026-12-18_ETN_tf1', ruleVersion: { family: 'tf1', gate: 'tf-setup-v1', levels: 'levels-v1' } },
        { kind: 'scheduled_sale', day: '2027-01-07', caseId: '2026-12-18_ETN_tf1', ruleVersion: { family: 'tf1', gate: 'tf-setup-v1', levels: 'levels-v1' } },
      ],
      patterns: [],
    });
    // the split adds up to the plan's result, and the share invested is the three closes' mean (a quarter, then all of it twice)
    expect(ETN.split.starter + ETN.split.added).toBeCloseTo(ETN.lines.plan.result, 9);
    expect(ETN.exposure.invested).toBeCloseTo(((25 / 331.2) * 333.4 / (75 + (25 / 331.2) * 333.4) + 1 + 1) / 3, 9);
    // no daily series is sent, and no word a player reads: the piece is short
    expect(JSON.stringify(ETN).length).toBeLessThan(1600);
  });
  it('a plan that ended yesterday keeps its piece while it is a row: waiting for the open that ends its three lines', async () => {
    useStore();
    const { GE } = piecesOf((await billed(OWNER)).body);
    expect(GE.state).toEqual({ id: 'waiting_last_open', by: 'player', lastOpen: '2026-12-23', opened: true });
    expect(GE.days.end).toEqual({ by: 'player', at: AT, day: null, closeDay: null });
    expect([GE.lines.plan.final, GE.lines.plan.asOf, GE.lines.plan.result]).toEqual([false, '2026-12-22', 0]);
  });
  it('a plan from before a follow kept its facts says so, and nothing is filled in from today', async () => {
    useStore();
    expect(piecesOf((await billed(OWNER)).body).HON).toEqual({ version: 'plan-tracking/1', archetype: null, family: null, costs: 'before_costs', state: { id: 'not_tracked', why: 'no_follow_facts' } });
  });
  it('each player is read by their own plans: two players on one store, and nothing of one reaches the other', async () => {
    const { [`ideaPlans/${GUEST}-etn`]: _gone, [`sharedResearchSessions/${GUEST}-etn`]: _gone2, ...rest } = playerDocs(GUEST);
    masked = makeMaskedDb(makeSrFirestore({ ...playerDocs(OWNER), ...rest, ...MARKET }).db);
    state.db = masked.db;
    state.cockpit = [OWNER, GUEST];
    state.hyp = [OWNER, GUEST];
    process.env[INVITED_ENV] = '';
    const owner = await billed(OWNER);
    const guest = await billed(GUEST);
    expect(Object.keys(statesOf(owner.body)).sort()).toEqual(['CAT', 'DE', 'ETN', 'GE', 'HON']);
    expect(Object.keys(statesOf(guest.body)).sort()).toEqual(['CAT', 'DE', 'GE', 'HON']);
    expect(JSON.stringify(guest.body)).not.toContain(OWNER);
    expect(JSON.stringify(owner.body)).not.toContain(GUEST);
  });

  it('the scan\'s store is down: the tab answers 200, the rows that needed it are sent as with the switch off, and one line in the log says how many', async () => {
    useStore();
    state.tracked = false;
    const off = await tab(OWNER);
    state.tracked = true;
    masked.fails.set('setupScanState', Object.assign(new Error('test: the scan\'s store is down'), { code: 14 }));
    const { status, body } = await billed(OWNER);
    expect(status).toBe(200);
    // the two rows that need no read keep their piece; the three that kept a family, and so read the scan, have none
    expect(statesOf(body)).toEqual({ ETN: 'none', DE: 'none', CAT: STATES.waitingFirstOpen, HON: STATES.notTracked, GE: 'none' });
    expect(JSON.stringify(withoutPieces(body))).toBe(JSON.stringify(off.body));
    expect(trackingLines()).toEqual(['[direction-plans] the tracked numbers\' piece of 0 of 5 followed rows was not read within 1500 ms, and 3 could not be read: those rows are sent without it']);
    expect(trackingLines().join(' ')).not.toContain(OWNER);
  });

  it('the scan\'s read never answers: the tab still answers 200, at the deadline and not before, and the rows that waited for it have no piece', async () => {
    useStore();
    state.tracked = false;
    const off = await tab(OWNER);
    state.tracked = true;
    vi.useRealTimers();
    vi.useFakeTimers({ now: NOW });
    // every query for a stock's cases hangs for good
    masked.before.set('symbol', () => new Promise(() => {}));
    let answered = null;
    const pending = tab(OWNER).then((r) => { answered = r; return r; });
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS - 1);
    expect(answered).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(answered.status).toBe(200);
    expect(statesOf(answered.body)).toEqual({ ETN: 'none', DE: 'none', CAT: STATES.waitingFirstOpen, HON: STATES.notTracked, GE: 'none' });
    expect(JSON.stringify(withoutPieces(answered.body))).toBe(JSON.stringify(off.body));
    expect(trackingLines()).toEqual(['[direction-plans] the tracked numbers\' piece of 3 of 5 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it']);
  });

  it('the tab itself fails while the reads are out: the same answer as with the switch off, no timer more is left, and no line about the piece follows', async () => {
    useStore();
    vi.useRealTimers();
    vi.useFakeTimers({ now: NOW });
    masked.fails.set('sharedResearchSessions', new Error('test: the sessions are down'));
    masked.before.set('symbol', () => new Promise(() => {}));
    state.tracked = false;
    const off = await tab(OWNER);
    const timersOff = vi.getTimerCount();
    state.tracked = true;
    const on = await tab(OWNER);
    expect(off.status).toBeGreaterThanOrEqual(500);
    expect([on.status, JSON.stringify(on.body)]).toEqual([off.status, JSON.stringify(off.body)]);
    expect(vi.getTimerCount()).toBe(timersOff);
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS * 2);
    expect(trackingLines()).toEqual([]);
  });

  // The plan's health by night is not read yet (planTracking/reader.js): while the check runs, no numbers at all are sent,
  // so a strained plan is never shown adding.
  it('while the check on a followed plan runs, no row holds the piece and nothing of the prices or the scan is read: the tab answers as with the switch off', async () => {
    useStore();
    state.checks = true;
    state.tracked = false;
    const off = await billed(OWNER);
    state.tracked = true;
    const on = await billed(OWNER);
    expect(on.status).toBe(200);
    expect(statesOf(on.body)).toEqual({ ETN: 'none', DE: 'none', CAT: 'none', HON: 'none', GE: 'none' });
    expect(JSON.stringify(on.body)).toBe(JSON.stringify(off.body));
    expect(on.reads.filter((r) => TRACKING_READS.test(r))).toEqual([]);
    expect(trackingLines()).toEqual(['[direction-plans] the tracked numbers\' piece of 0 of 5 followed rows was not read within 1500 ms, and 5 could not be read: those rows are sent without it']);
  });

  // WAITS FOR THE PLAN THREAD: the invited players' view (invitedPlayers/playerView.js) names every field a pilot player is
  // sent, and the page of 1 Jan 2027 names no line of it. Until it does, a pilot player's rows are sent as they are today,
  // and the route hands the tab no rule for them: nothing is read to be thrown away. THE PAGE THAT NAMES THE PIECE IN THAT
  // VIEW must also take `invited !== true` out of the route's line, or this row keeps the piece from every pilot player.
  it('a pilot player: before the notice is accepted nothing of it is read or sent; after, the rows are sent without the piece and not one document is read for it', async () => {
    useStore();
    const before = await billed(GUEST);
    expect(before.status).toBe(200);
    expect(before.body).toMatchObject({ plansTab: true, pilot: true, notice: { accepted: false } });
    expect(Object.hasOwn(before.body, 'rows')).toBe(false);
    expect(before.reads.filter((r) => TRACKING_READS.test(r))).toEqual([]);
    await accept(GUEST);
    state.tracked = false;
    const off = await billed(GUEST);
    state.tracked = true;
    const { status, body, reads, planFields } = await billed(GUEST);
    expect(status).toBe(200);
    expect(body.pilot).toBe(true);
    expect(statesOf(body)).toEqual({ ETN: 'none', DE: 'none', CAT: 'none', HON: 'none', GE: 'none' });
    expect(JSON.stringify(body)).toBe(JSON.stringify(off.body));
    // the same reads as with the switch off, the same fields asked of a plan, and no line in the log about the piece
    expect(reads).toEqual(off.reads);
    expect(planFields).toEqual(off.planFields);
    expect(trackingLines()).toEqual([]);
    // the control: the founder's own account, the same store, the same moment, is read for and is sent the piece
    const own = await billed(OWNER);
    expect(own.reads.filter((r) => TRACKING_READS.test(r)).length).toBeGreaterThan(0);
    expect(Object.values(statesOf(own.body)).every((id) => id !== 'none')).toBe(true);
  });
});
