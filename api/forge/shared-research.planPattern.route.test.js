// api/forge/shared-research.planPattern.route.test.js
//
// THE PATTERN'S STATE ON A FOLLOWED PLAN'S SHORT ROW, AT THE ROUTE (the plan thread's page of 31 Dec 2026, part 1, and
// its answer of that day): the Plans tab's one read, `GET ?list=plans`, with that switch off and on. Held here:
//   - "Switch off, nothing happens. With `PLAN_PATTERN_STATE_ENABLED = false` no pattern read begins, no timer is set,
//     and the tab's answer is byte for byte what it is today." The same request, on the same store, with the switch off
//     and on: off, the bill holds not one read of the agent or of the scan and no row holds the piece; on, the bill is
//     the same reads AND the pattern's, and but for the piece the answer is the same, key for key.
//   - "The tab can never fail because of the piece." A scan that is down, and a read that never answers.
//   - an invited (pilot) player is sent the piece whole, and nothing of it before the notice is accepted.
// The whole of the tab's answer with the switch as it ships is pinned field by field, with its counted documents, in
// shared-research.run.route.test.js ("the Plans tab's one read"), whose store holds an agent with an archetype in every
// row: those rows stand unchanged. The read's own answers on the scan's stored worlds, and its counted reads for each
// archetype, are in planUpdates/reader.test.js; the deadline's rules in directionPlans/rowPatterns.test.js and tab.test.js.
//
// Harness: shared-research.panel.route.test.js's mocks (the flags, the cockpit list, the idea records' admission, auth),
// over the research form's in-memory store with the Plans tab's masked reads; INVITED_PLAYER_UIDS is read for real. The
// stored documents are written here by hand, as tab.test.js writes them: a plan's light fields, its form's stored row,
// the player's agent, and the scan's state of a family with no row for these stocks.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeSrFirestore } from '../_utils/sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const state = vi.hoisted(() => ({ form: 'allowlist', cockpit: [], hyp: [], user: null, db: null, pattern: false }));
// THE SWITCH, read when it is asked: 'shipped' is the file's own value, whatever it is
vi.mock('../../src/config/planPatternStateFlags.js', async (original) => {
  const shipped = await original();
  return { get PLAN_PATTERN_STATE_ENABLED() { return state.pattern === 'shipped' ? shipped.PLAN_PATTERN_STATE_ENABLED : state.pattern; } };
});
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
const { PLAN_PATTERN_DEADLINE_MS } = await import('../_utils/directionPlans/rowPatterns.js');

const INVITED_ENV = 'INVITED_PLAYER_UIDS';
const OWNER = 'u-owner'; // on the cockpit list and admitted to the idea records: the founder's path
const GUEST = 'u-invited'; // on the invited list only: a pilot player
const NOW = Date.parse('2026-12-23T15:00:00.000Z'); // Wednesday 23 Dec, 10 AM in New York
const AT = '2026-12-22T15:00:00.000Z';
const STOCKS = ['ETN', 'DE', 'CAT'];
const NIGHT = '2026-12-22';

const sessionOf = (uid, id, symbol) => ({ sessionId: id, userId: uid, status: 'completed', shape: 'form', planRow: { schema: 'plan-row/v1', lead: 'research', day: NIGHT, at: AT, symbol } });
const planOf = (uid, id, symbol, over = {}) => ({
  schema: 'fantasytrades.plan/1', planId: id, userId: uid, rev: 1, status: 'following', ended: null, choice: { symbol, name: symbol },
  health: { state: 'not_checked', at: AT, reason: null, strainedChecks: 0, calmChecks: 0 }, story: [], nextCheck: { date: '2026-12-30', rule: 'interval' }, lastCheck: null,
  createdAt: AT, updatedAt: AT, ...over,
});
/** A player's three followed plans (p0 the oldest), one more that ended yesterday, and their agent. */
const playerDocs = (uid, archetype) => ({
  ...Object.fromEntries(STOCKS.flatMap((symbol, i) => [
    [`sharedResearchSessions/${uid}-p${i}`, sessionOf(uid, `${uid}-p${i}`, symbol)],
    [`ideaPlans/${uid}-p${i}`, planOf(uid, `${uid}-p${i}`, symbol, { createdAt: `2026-12-1${i}T15:00:00.000Z` })],
  ])),
  [`sharedResearchSessions/${uid}-over`]: sessionOf(uid, `${uid}-over`, 'GE'),
  [`ideaPlans/${uid}-over`]: planOf(uid, `${uid}-over`, 'GE', { status: 'ended', ended: { at: AT, reason: 'stopped', day: NIGHT }, createdAt: '2026-12-09T15:00:00.000Z' }),
  ...(archetype === null ? {} : { [`agents/agent-of-${uid}`]: { ownerId: uid, archetype, name: 'Ace' } }),
});
/** The scan's state of each family: a finished night, and no row for any of these stocks. */
const SCAN = Object.fromEntries(['tf1', 'dv1', 'ct1'].map((family) => [`setupScanState/${family}`, { family, floor: '2026-12-01', lastFinished: NIGHT, lastFinishedAt: '2026-12-23T11:36:00.000Z' }]));

let masked;
function useStore({ owner = 'momentum_chaser', guest = 'momentum_chaser', more = {} } = {}) {
  masked = makeMaskedDb(makeSrFirestore({ ...playerDocs(OWNER, owner), ...playerDocs(GUEST, guest), ...SCAN, ...more }).db);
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
/** One read of the tab, with the reads it made: each by its kind and its collection, sorted. */
async function billed(uid) {
  const from = masked.costs.length;
  const r = await tab(uid);
  const reads = masked.costs.slice(from).map((c) => `${c.kind} ${c.kind === 'getAll' ? 'sharedResearchSessions' : c.path.split('/')[0]}`).sort();
  return { ...r, reads };
}
const PATTERN_READS = /^(?:query agents|get setupScanState|get setupScanRows|query setupScan\w+|get agents)$/;
const followed = (body) => body.rows.filter((row) => row.kind === 'followed');
const piecesOf = (body) => Object.fromEntries(followed(body).map((row) => [row.symbol, Object.hasOwn(row, 'pattern') ? row.pattern : 'none']));
const withoutPieces = (body) => ({ ...body, rows: body.rows.map((row) => { const { pattern: _pattern, ...rest } = row; return rest; }) });
const accept = (uid) => makeDoc(`playerNotices/${uid}`, { userId: uid, version: NOTICE_VERSION, acceptedAt: '2026-12-20T15:00:00.000Z' });
let makeDoc;

beforeEach(() => {
  Object.assign(state, { form: 'allowlist', cockpit: [OWNER], hyp: [OWNER], pattern: false });
  process.env[INVITED_ENV] = GUEST;
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  for (const m of ['warn', 'error']) vi.spyOn(console, m).mockImplementation(() => {});
  makeDoc = (path, data) => state.db.collection(path.split('/')[0]).doc(path.split('/')[1]).set(data);
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); delete process.env[INVITED_ENV]; });

describe('the switch as it ships', () => {
  // THE DARK ROW A FLIP MOVES (BUILD_RULES §2), with its pin in src/config/planPatternStateFlags.test.js
  it('is off: the tab holds no piece and reads nothing of the agent or the scan', async () => {
    useStore();
    state.pattern = 'shipped';
    const { status, body, reads } = await billed(OWNER);
    expect(status, JSON.stringify(body)).toBe(200);
    expect(followed(body)).toHaveLength(4);
    expect(piecesOf(body)).toEqual({ ETN: 'none', DE: 'none', CAT: 'none', GE: 'none' });
    expect(reads.filter((r) => PATTERN_READS.test(r))).toEqual([]);
  });
});

describe('the switch off: not one read more, and the answer is the same byte for byte', () => {
  it('off and on, the same request on the same store: off makes none of the pattern\'s reads and sends no piece; but for the piece, on sends the same answer', async () => {
    useStore();
    const off = await billed(OWNER);
    state.pattern = true;
    const on = await billed(OWNER);
    state.pattern = false;
    const again = await billed(OWNER);
    for (const r of [off, on, again]) expect(r.status, JSON.stringify(r.body)).toBe(200);

    // OFF: no row holds the field, and the store was asked nothing of the agent or the scan
    expect(JSON.stringify(off.body)).not.toContain('pattern');
    expect(off.reads.filter((r) => PATTERN_READS.test(r))).toEqual([]);
    // the control: ON, the same request does read them, three for each of the three followed plans (a Trend Follower's)
    expect(on.reads.filter((r) => PATTERN_READS.test(r))).toEqual([...Array(3).fill('get setupScanRows'), ...Array(3).fill('get setupScanState'), ...Array(3).fill('query agents')]);
    // and every other read is the same read: ON's bill is OFF's bill and those nine
    expect(on.reads.filter((r) => !PATTERN_READS.test(r))).toEqual(off.reads);
    expect(on.reads).toHaveLength(off.reads.length + 9);
    // the answer: ON without its pieces is OFF's, key for key and in the same order; OFF read twice is the same text
    expect(JSON.stringify(withoutPieces(on.body))).toBe(JSON.stringify(off.body));
    expect(JSON.stringify(again.body)).toBe(JSON.stringify(off.body));
    expect(again.reads).toEqual(off.reads);
  });
  it('anything but a literal true is off: a truthy value that is not `true` hands the tab no rule', async () => {
    useStore();
    for (const value of ['true', 1, {}, null, undefined]) {
      state.pattern = value;
      const { body, reads } = await billed(OWNER);
      expect(JSON.stringify(body), String(value)).not.toContain('pattern');
      expect(reads.filter((r) => PATTERN_READS.test(r)), String(value)).toEqual([]);
    }
  });
});

describe('the switch on: the piece on each followed row', () => {
  beforeEach(() => { state.pattern = true; });

  it('a Trend Follower, stocks the scan holds no row of: every followed row says there is no read, with the archetype\'s id; the plan that ended has no piece', async () => {
    useStore();
    const { status, body } = await billed(OWNER);
    expect(status).toBe(200);
    const noRead = { archetype: 'momentum_chaser', answer: null, night: null, nightWords: null, why: 'no_read' };
    expect(piecesOf(body)).toEqual({ ETN: noRead, DE: noRead, CAT: noRead, GE: 'none' });
    // the field is the row's last: every key the row had stands before it, in its order
    const row = followed(body)[0];
    expect(Object.keys(row).at(-1)).toBe('pattern');
    expect(Object.keys(row.pattern)).toEqual(['archetype', 'answer', 'night', 'nightWords', 'why']);
  });
  it.each([
    ['an archetype with no pattern', 'degen', { archetype: 'degen', answer: null, night: null, nightWords: null, why: 'no_pattern' }, 3],
    ['a player whose agent has no archetype', null, { archetype: null, answer: null, night: null, nightWords: null, why: 'no_archetype' }, 3],
  ])('%s: the piece says which, and the pattern\'s reads are one for each followed plan (the agent), none of the scan', async (_what, archetype, piece, agentReads) => {
    useStore({ owner: archetype });
    const { body, reads } = await billed(OWNER);
    expect(piecesOf(body)).toEqual({ ETN: piece, DE: piece, CAT: piece, GE: 'none' });
    expect(reads.filter((r) => PATTERN_READS.test(r))).toEqual(Array(agentReads).fill('query agents'));
  });
  it('each player is read by their own agent: two players on one store, one a Contrarian and one with no pattern', async () => {
    useStore({ owner: 'contrarian', guest: 'degen' });
    await accept(GUEST);
    expect(new Set(Object.values(piecesOf((await tab(OWNER)).body)).filter((p) => p !== 'none').map((p) => `${p.archetype} ${p.why}`))).toEqual(new Set(['contrarian no_read']));
    expect(new Set(Object.values(piecesOf((await tab(GUEST)).body)).filter((p) => p !== 'none').map((p) => `${p.archetype} ${p.why}`))).toEqual(new Set(['degen no_pattern']));
  });

  it('a pilot player is sent the piece whole (the invited players\' view names it), and before the notice is accepted nothing of it is read or sent', async () => {
    useStore({ guest: 'diversifier' });
    const before = await billed(GUEST);
    expect(before.status).toBe(200);
    expect(before.body).toMatchObject({ plansTab: true, pilot: true, notice: { accepted: false } });
    expect(Object.hasOwn(before.body, 'rows')).toBe(false);
    expect(before.reads.filter((r) => PATTERN_READS.test(r))).toEqual([]);
    await accept(GUEST);
    const { status, body } = await billed(GUEST);
    expect(status).toBe(200);
    expect(body.pilot).toBe(true);
    const noRead = { archetype: 'diversifier', answer: null, night: null, nightWords: null, why: 'no_read' };
    expect(piecesOf(body)).toEqual({ ETN: noRead, DE: noRead, CAT: noRead, GE: 'none' });
  });

  it('the scan\'s store is down: the tab answers 200 as it would with the switch off, no row holds a piece, and one line in the log says how many', async () => {
    useStore();
    state.pattern = false;
    const off = await tab(OWNER);
    state.pattern = true;
    masked.fails.set('setupScanState', Object.assign(new Error('test: the scan\'s store is down'), { code: 14 }));
    const { status, body } = await billed(OWNER);
    expect(status).toBe(200);
    expect(JSON.stringify(body)).toBe(JSON.stringify(off.body));
    const lines = console.warn.mock.calls.map((c) => c.join(' ')).filter((l) => l.includes('pattern'));
    expect(lines).toEqual(['[direction-plans] the pattern\'s state of 0 of 3 followed rows was not read within 1500 ms, and 3 could not be read: those rows are sent without it']);
    expect(lines.join(' ')).not.toContain(OWNER);
  });

  it('the agent\'s read never answers: the tab still answers 200, at the deadline and not before, with no piece', async () => {
    useStore();
    state.pattern = false;
    const off = await tab(OWNER);
    state.pattern = true;
    vi.useRealTimers();
    vi.useFakeTimers({ now: NOW });
    // every query by an agent's owner hangs for good: the pattern's first read of each followed plan
    masked.before.set('ownerId', () => new Promise(() => {}));
    let answered = null;
    const pending = tab(OWNER).then((r) => { answered = r; return r; });
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS - 1);
    expect(answered).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(answered.status).toBe(200);
    expect(JSON.stringify(answered.body)).toBe(JSON.stringify(off.body));
    expect(console.warn.mock.calls.map((c) => c.join(' ')).filter((l) => l.includes('pattern'))).toEqual(['[direction-plans] the pattern\'s state of 3 of 3 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it']);
  });

  // The review's one round of mends (findings PC-1 and PA-1): a tab that fails on its own account sends no row, so nothing is written of rows
  // "sent without it", and no timer of the pattern's outlives the answer.
  it('the tab itself fails while the pattern reads are out: the same answer as with the switch off, no timer more is left, and no line about the pattern follows', async () => {
    useStore();
    vi.useRealTimers();
    vi.useFakeTimers({ now: NOW });
    masked.fails.set('sharedResearchSessions', new Error('test: the sessions are down'));
    // every query by an agent's owner hangs for good: the pattern's first read of each followed plan
    masked.before.set('ownerId', () => new Promise(() => {}));
    state.pattern = false;
    const off = await tab(OWNER);
    const timersOff = vi.getTimerCount();
    state.pattern = true;
    const on = await tab(OWNER);
    expect(off.status).toBeGreaterThanOrEqual(500);
    expect([on.status, JSON.stringify(on.body)]).toEqual([off.status, JSON.stringify(off.body)]);
    expect(vi.getTimerCount()).toBe(timersOff);
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS * 2);
    expect(console.warn.mock.calls.map((c) => c.join(' ')).filter((l) => l.includes('pattern'))).toEqual([]);
  });
});
