// api/forge/shared-research.namedCompanies.route.test.js
//
// A DIRECTION THAT ENDS WITH NO PLAN NAMES THE COMPANIES ITS RESEARCH FOUND, AT THE ROUTE (the build page and the go of 29 Dec
// 2026). Each row is run as the founder and as an invited player, because a new field reaches an invited player only when
// their list names it (invitedPlayers/playerView.js) and is dropped without a word when it does not.
//   the names  the same in the answer of the advance that ended the run, in the light read of a run, and in the tab, on any device
//   the store  symbol and name on the run, written once, by the write that closes it, and only when there is one
//   the close  never waits on them: with the record missing, another player's, broken or slow, the run closes as it did before
//   the tap    what a button writes, given as the next direction, is read as that one company
//   the log    how many, never which
// Which companies those are is held rule by rule in directionPlans/named.test.js, every ending in runEnding.test.js.
//
// The route's own handler, on the race double (raceFirestore.js) with its masked reads, as in
// shared-research.guideGroundwork.route.test.js, on the wider list as it ships. The first look here is the form's own work on
// the answers below. The model, the search and the market reads are fakes: no model call, no vendor call. Every sentence is made up.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeRaceFirestore } from '../_utils/directionPlans/__fixtures__/raceFirestore.js';
import { makeMaskedDb } from '../_utils/directionPlans/__fixtures__/maskedFirestore.js';

const FOUNDER = 'u1';
const INVITED = 'u2';

const state = vi.hoisted(() => ({ offers: false, user: { uid: 'u1' }, db: null, answer: null, items: [], readRecord: null, lines: [] }));
vi.mock('../../src/config/directionPlansFlags.js', () => ({ DIRECTION_PLANS_JOB_ENABLED: false }));
vi.mock('../../src/config/sharedResearchFlags.js', async (importOriginal) => ({
  ...(await importOriginal()), SHARED_RESEARCH_MODE: 'allowlist', SHARED_RESEARCH_BUILDER_MODE: 'on', SHARED_RESEARCH_QUESTIONS_MODE: 'on', SHARED_RESEARCH_UNIVERSE_MODE: 'on', SHARED_RESEARCH_FORM_MODE: 'allowlist',
}));
vi.mock('../_utils/offeredDirections/mode.js', async (importOriginal) => ({ ...(await importOriginal()), offeredDirectionsIsOn: () => state.offers }));
vi.mock('../_utils/callRecords/mode.js', () => ({ isCockpitOwnerAllowlisted: (uid) => uid === 'u1' }));
vi.mock('../_utils/hypothesisRecords/gate.js', () => ({ hypothesisRecordsOnFor: () => true }));
vi.mock('../_utils/firebaseAdmin.js', () => ({ getFirebaseAdmin: () => state.db }));
vi.mock('../_utils/security.js', () => ({ applySecurityMiddleware: () => false }));
vi.mock('../_utils/authMiddleware.js', () => ({ requireAuth: async () => state.user }));
vi.mock('../_utils/shadowLogger.js', () => ({ logConversation: async () => true }));
vi.mock('@vercel/functions', () => ({ waitUntil: (p) => p }));
vi.mock('../_utils/invitedPlayers/noticeContact.js', () => ({ NOTICE_CONTACT_PLACEHOLDER: "[the founder's contact]", NOTICE_CONTACT: 'removals@example.test' }));
vi.mock('../_utils/sharedResearch/modelTurn.js', async (importOriginal) => ({ ...(await importOriginal()), runTurn: async (args) => state.answer(args) }));
vi.mock('../_utils/sharedResearch/retrieval.js', async (importOriginal) => ({
  ...(await importOriginal()),
  retrieve: async () => ({ items: state.items, costDollars: 0.005, elapsedMs: 300, readAt: new Date().toISOString() }),
}));
vi.mock('../_utils/sharedResearch/formMarket.js', () => ({ readLastClose: async () => ({ ok: true, close: 400, date: '2026-12-16' }), readEarningsDates: async () => ({ ok: true, dates: {} }) }));

const { default: handler } = await import('./shared-research.js');
const { NOTICE_VERSION } = await import('../_utils/invitedPlayers/notice.js');
const { resetUidRateLimits } = await import('../_utils/sharedResearch/gate.js');
const { FORM_SCHEMAS, FORM_READ_SCHEMA, FORM_AREA_SCHEMA } = await import('../_utils/sharedResearch/formSchema.js');
const { FORM_NO_AREA_SELLER } = await import('../_utils/sharedResearch/formWords.js');
const { runOfferOf, runOffersOf } = await import('../_utils/directionPlans/run.js');
const { areaFoundIn } = await import('../_utils/directionPlans/named.js');
const { NAMES_DEADLINE_MS } = await import('../_utils/directionPlans/store.js');
const L = await import('../_utils/directionPlans/lines.js');

const NOW_MS = Date.parse('2026-12-17T15:00:00.000Z');
const DIRECTION = 'Airlines';
const SEVERAL = 'The research found companies in this direction, but did not make a plan for any of them.';
const ONE = 'The research found a company in this direction, but did not make a plan for it.';
const itemsOf = (...titles) => [1, 2, 3].map((index) => ({
  index, url: `https://news${index}.example.com/story-${index}`, title: titles[index - 1] ?? `Story ${index}`, host: `news${index}.example.com`, publishedDate: '2026-12-01T00:00:00.000Z', highlights: [`Highlight ${index}`],
}));

// ── what the model answers ───────────────────────────────────────────────────

const turnOk = (output) => ({ ok: true, output, usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 1, elapsedMs: 900, costUsd: 0.03, stopReason: 'end_turn' });
const turnFailed = () => ({ ok: false, reason: 'invalid_json', usage: { input: 8000, output: 900 }, model: 'claude-sonnet-5-5', attempts: 2, elapsedMs: 900, costUsd: 0.03 });
const NAME = { UAL: 'United Airlines', DAL: 'Delta Air Lines', LUV: 'Southwest Airlines', KO: 'Coca-Cola', IAG: 'IAG' };
const said = (symbol) => ({ name: NAME[symbol] ?? symbol, symbol });
/** The first look's answer: the companies it names as the area's own, what it found of each, and the ones it proposes. */
const areaOf = (symbols, { facts = symbols.map((s) => `${NAME[s]} fills more of its seats than last year.`), candidates = [] } = {}) => turnOk({
  findings: facts.map((fact, i) => ({ tempId: `t${i + 1}`, kind: 'coverage', fact, symbol: symbols[i] ?? null, company: symbols[i] ? NAME[symbols[i]] : null, item: Math.min(i + 1, 3), date: null })),
  sellers: symbols.map(said), candidates, context: [], plain: 'These companies fly people.',
});
/** A first look that found none of the area's companies on the list. */
const NONE_LISTED = turnOk({ findings: [], sellers: [{ name: 'Emirates', symbol: null }], candidates: [], context: [], plain: 'None is on the list.' });
const proposed = (symbol, more = {}) => ({ ...said(symbol), role: 'Product owner', sells: `${NAME[symbol]} sells seats that travellers pay for.`, ifRight: 'gains', link: null, ...more });
const answers = ({ area = areaOf(['UAL', 'DAL', 'KO']), link = null } = {}) => ({ schema }) => {
  if (schema === FORM_READ_SCHEMA) return turnOk({ reading: 'direction', area: 'airlines', company: null, noneKind: null, plain: 'How I read the words.' });
  if (schema === FORM_AREA_SCHEMA) return area;
  if (schema === FORM_SCHEMAS.link && link) return link;
  throw new Error('test: no model answer for this step');
};
/** What a screen is sent for the first look above, and what the run keeps of it. */
const UNITED = { symbol: 'UAL', name: 'United Airlines Holdings Inc' };
const DELTA = { symbol: 'DAL', name: 'Delta Air Lines Inc' };
const COKE = { symbol: 'KO', name: 'The Coca-Cola Company' };
const KEPT = [UNITED, DELTA, COKE];
const SENT = [{ ...UNITED, write: UNITED.name }, { ...DELTA, write: DELTA.name }, { ...COKE, write: 'KO' }];

// ── the route ────────────────────────────────────────────────────────────────

let env;
let costs;
const freshEnv = () => {
  env = makeRaceFirestore({
    'agents/agent-1': { ownerId: FOUNDER, name: 'Atlas', archetype: 'contrarian' },
    'agents/agent-2': { ownerId: INVITED, name: 'Orion', archetype: 'contrarian' },
    [`playerNotices/${INVITED}`]: { userId: INVITED, version: NOTICE_VERSION, acceptedAt: new Date(NOW_MS).toISOString() },
  });
  const masked = makeMaskedDb(env.db);
  costs = masked.costs;
  // `state.readRecord` stands in for a read of a research record that goes past the transaction, once a row sets it
  state.db = {
    ...masked.db,
    collection: (name) => {
      const col = masked.db.collection(name);
      return name === 'researchWork' ? { ...col, doc: (id) => { const ref = col.doc(id); return { ...ref, get: () => (state.readRecord ? state.readRecord(ref) : ref.get()) }; } } : col;
    },
  };
};
async function send(uid, method, payload) {
  resetUidRateLimits();
  state.user = { uid };
  const r = { statusCode: null, body: null, setHeader: () => r, status: (c) => { r.statusCode = c; return r; }, json: (b) => { r.body = b; return r; } };
  await handler(method === 'POST' ? { method, headers: {}, query: {}, body: payload } : { method, headers: {}, query: payload, body: undefined }, r);
  return { status: r.statusCode, body: r.body };
}
const good = (r) => { expect(r.status, JSON.stringify(r.body)).toBe(200); return r.body; };
const start = (uid, { text = DIRECTION, requestId = 'req-1', ...more } = {}) => send(uid, 'POST', { action: 'run', op: 'start', requestId, ...(more.offerId ? {} : { text }), ...more });
const advance = async (uid, runId) => good(await send(uid, 'POST', { action: 'run', op: 'advance', runId })).run;
const lightRead = async (uid, runId) => good(await send(uid, 'GET', { runId })).run;
const tabOf = async (uid) => good(await send(uid, 'GET', { list: 'plans' }));
const sessionDoc = (id) => env.doc(`sharedResearchSessions/${id}`);
const over = (run) => ['done', 'stopped'].includes(run.state);
/** Start a run and advance it until it is over: every answer, in order. `beforeTheEnd` is called with the run's id before each advance. */
async function drive(uid, more, beforeEachAdvance = () => {}) {
  const seen = [good(await start(uid, more)).run];
  while (!over(seen.at(-1)) && seen.length < 12) {
    await beforeEachAdvance(seen[0].runId);
    seen.push(await advance(uid, seen[0].runId));
  }
  expect(over(seen.at(-1))).toBe(true);
  return seen;
}
const recordPathOf = (runId) => `researchWork/${sessionDoc(runId).researchWorkId}`;
const logged = () => state.lines.filter((l) => l.startsWith('[direction-plans] ')).map((l) => l.slice('[direction-plans] '.length));
const runLines = () => state.lines.map((l) => /^\[direction-plans[^{]*(\{.*\})$/.exec(l)?.[1]).filter(Boolean).map((l) => JSON.parse(l));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW_MS);
  vi.stubEnv('INVITED_PLAYER_UIDS', INVITED);
  Object.assign(state, { offers: false, items: itemsOf(), readRecord: null, lines: [], answer: answers() });
  for (const m of ['log', 'info', 'warn', 'error', 'debug']) vi.spyOn(console, m).mockImplementation((...args) => { state.lines.push(args.map(String).join(' ')); });
  freshEnv();
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.useRealTimers(); });

describe.each([['the founder', FOUNDER], ['an invited player', INVITED]])('%s', (_who, uid) => {
  it('the answer that ends the run, the light read of it and the tab name the same companies, in the first look\'s order; none before the end', async () => {
    const seen = await drive(uid);
    expect(seen.slice(0, -1).map((r) => [r.ending, Object.hasOwn(r, 'named')])).toEqual(seen.slice(0, -1).map(() => [null, false]));
    const last = seen.at(-1);
    expect([last.state, last.ending, last.message, last.named]).toEqual(['done', 'no_company', SEVERAL, SENT]);
    const { runId } = seen[0];
    const light = await lightRead(uid, runId);
    const { run } = await tabOf(uid);
    for (const r of [light, run]) expect([r.ending, r.message, r.named]).toEqual([last.ending, last.message, last.named]);
    // and again after it: another advance of a closed run, and another read of the tab
    expect((await advance(uid, runId)).named).toEqual(SENT);
    expect((await tabOf(uid)).run).toEqual(run);
  });

  it('kept on the run as symbol and name, by the write that closes it, once: what comes into the record later changes nothing', async () => {
    let before = null;
    const seen = await drive(uid, {}, (runId) => { before = sessionDoc(runId).run; });
    const { runId } = seen[0];
    expect([before.open, Object.hasOwn(before, 'named')]).toEqual([true, false]);
    const kept = sessionDoc(runId).run;
    expect([kept.open, kept.named]).toEqual([false, KEPT]);
    // the record is emptied: the names stay
    env.store.set(recordPathOf(runId), { ...env.doc(recordPathOf(runId)), findings: [] });
    await advance(uid, runId);
    expect([sessionDoc(runId).run, (await tabOf(uid)).run.named]).toEqual([kept, SENT]);
  });

  it('the tab reads no more for them than for a run that names none: never the research record', async () => {
    const readsOf = async () => { costs.length = 0; await tabOf(uid); return costs.map((c) => [c.kind, c.path.split('/')[0], c.docs]); };
    await drive(uid);
    const withNames = await readsOf();
    freshEnv();
    state.answer = answers({ area: areaOf(['IAG'], { facts: ['The owner of British Airways, IAG, ordered fifty jets.'] }) });
    expect((await drive(uid)).at(-1).message).toBe(L.RUN_NOTHING_FOUND);
    expect(await readsOf()).toEqual(withNames);
    expect(withNames.length).toBeGreaterThan(0);
    expect(withNames.filter(([, name]) => name === 'researchWork')).toEqual([]);
  });

  it('one company: the line for one', async () => {
    state.answer = answers({ area: areaOf(['DAL']) });
    const last = (await drive(uid)).at(-1);
    expect([last.message, last.named]).toEqual([ONE, SENT.slice(1, 2)]);
  });
  it('found only by its ticker, which a source wrote for another company: the line as it was, and nothing kept', async () => {
    state.answer = answers({ area: areaOf(['IAG'], { facts: ['The owner of British Airways, IAG, ordered fifty jets.'] }) });
    const last = (await drive(uid)).at(-1);
    expect([last.ending, last.message, Object.hasOwn(last, 'named')]).toEqual(['no_company', L.RUN_NOTHING_FOUND, false]);
    expect(Object.hasOwn(sessionDoc(last.runId).run, 'named')).toBe(false);
  });
  it('found in the title of the page it came from', async () => {
    state.items = itemsOf('Delta adds more flights to Europe');
    state.answer = answers({ area: areaOf(['DAL'], { facts: ['The airline adds forty flights in spring.'] }) });
    expect((await drive(uid)).at(-1).named).toEqual(SENT.slice(1, 2));
  });

  // the first look's own second step: each company it proposed with no link waits for one more search
  it('proposed, and the link did not hold up: named; marked as losing on the way: never', async () => {
    const facts = ['United Airlines, Delta Air Lines and Southwest Airlines fly more people.'];
    const area = areaOf(['UAL', 'DAL', 'LUV'], { facts, candidates: ['UAL', 'DAL', 'LUV'].map((s) => proposed(s)) });
    const link = turnOk({
      findings: [{ tempId: 't1', kind: 'coverage', fact: 'Travellers paid more for a seat this year.', symbol: null, company: null, item: 1, date: null }],
      links: ['UAL', 'DAL', 'LUV'].map((s) => proposed(s, { link: 't1', ifRight: s === 'DAL' ? 'loses' : 'gains' })).map(({ role: _role, ...l }) => l),
      plain: 'No link holds up.',
    });
    state.answer = answers({ area, link });
    const last = (await drive(uid)).at(-1);
    const reasons = Object.fromEntries(sessionDoc(last.runId).form.context.map((c) => [c.symbol, c.reason]));
    expect(reasons).toEqual({ UAL: 'unsupported', DAL: 'loses', LUV: 'unsupported' });
    expect([last.message, last.named.map((c) => c.symbol)]).toEqual([SEVERAL, ['UAL', 'LUV']]);
  });

  it('an offered direction ends the same way', async () => {
    state.offers = true;
    const { id, text } = runOffersOf().find((offer) => runOfferOf(offer.id) !== null);
    const last = (await drive(uid, { offerId: id })).at(-1);
    expect([last.direction, last.message, last.named]).toEqual([text, SEVERAL, SENT]);
    state.offers = false;
    expect((await tabOf(uid)).run.named).toEqual(SENT);
  });

  // the page's section 3, point 1: "In every other ending the lines stay as they are, letter for letter."
  it.each([
    ['none of the area\'s companies is on the list', NONE_LISTED, 'no_company', FORM_NO_AREA_SELLER],
    ['the first look could not be finished', turnFailed(), 'first_look_failed', L.RUN_FIRST_LOOK_FAILED],
  ])('%s: the line as it was, and no names', async (_what, area, ending, message) => {
    state.answer = answers({ area });
    const last = (await drive(uid)).at(-1);
    expect([last.ending, last.message, Object.hasOwn(last, 'named'), Object.hasOwn(sessionDoc(last.runId).run, 'named')]).toEqual([ending, message, false, false]);
  });

  describe('closing the run never waits on the names', () => {
    const atItsChoice = (runId) => sessionDoc(runId).form.next === 'choose';
    /** Drive a run whose record is read as `reads` says, by the write that closes it alone: the steps before it read it as it is. */
    const closeWith = async (reads) => {
      let id = null;
      let asked = 0;
      state.readRecord = async (ref) => {
        if (id === null || !atItsChoice(id)) return ref.get();
        asked += 1;
        return reads(ref, id);
      };
      const seen = await drive(uid, {}, (runId) => { id = runId; });
      expect(asked, 'the closing write read the record').toBeGreaterThan(0);
      return seen;
    };
    const missing = { exists: false, id: 'x', data: () => undefined };
    it.each([
      ['is missing', async () => missing, null],
      ['is another player\'s', async (ref) => { const snap = await ref.get(); return { ...snap, data: () => ({ ...snap.data(), userId: 'someone-else' }) }; }, null],
      ['cannot be read', async () => { throw Object.assign(new Error('DEADLINE_EXCEEDED: researchWork/secret'), { code: 4 }); }, 'Error 4'],
      ['holds findings the rule cannot read', async (ref) => { const snap = await ref.get(); return { ...snap, data: () => ({ ...snap.data(), findings: [{ get status() { throw new TypeError('no'); } }] }) }; }, 'TypeError'],
      ['never comes', () => new Promise(() => {}), 'Error read_slow'],
    ])('the research record %s: it closes as it does today, with today\'s line and no names', async (_what, reads, error) => {
      // the most a close can be held up by them
      expect(NAMES_DEADLINE_MS).toBe(1500);
      const seen = await closeWith(reads);
      const last = seen.at(-1);
      expect(seen).toHaveLength(3);
      expect([last.state, last.ending, last.message, Object.hasOwn(last, 'named')]).toEqual(['done', 'no_company', L.RUN_NOTHING_FOUND, false]);
      const kept = sessionDoc(last.runId).run;
      expect([kept.open, kept.endedAt !== null, Object.hasOwn(kept, 'named')]).toEqual([false, true, false]);
      // one line in the server's log when it broke, with the run's id and the kind of error, and nothing of what was read
      expect(logged().filter((l) => l.includes('could not be named'))).toEqual(error === null ? [] : [`the companies run ${last.runId} found could not be named: ${error}`]);
      // the day gives the run back, as before
      expect((await tabOf(uid)).runs).toEqual({ usedToday: 0, perDay: 2 });
    });
    it('a record that comes in time leaves no wait running', async () => {
      const [set, cleared] = [vi.spyOn(globalThis, 'setTimeout'), vi.spyOn(globalThis, 'clearTimeout')];
      expect((await closeWith((ref) => ref.get())).at(-1).named).toEqual(SENT);
      const waits = set.mock.results.filter((_made, i) => set.mock.calls[i][1] === NAMES_DEADLINE_MS).map((made) => made.value);
      expect(waits).toHaveLength(1);
      expect(cleared.mock.calls.map(([timer]) => timer)).toContain(waits[0]);
    });
    it('the store can run the closing write again: the record is asked for once, and what it gave stands', async () => {
      let times = 0;
      const last = (await closeWith(async (ref, runId) => {
        times += 1;
        if (times > 1) return missing;
        // another request writes the session while this one is about to close it
        env.store.set(`sharedResearchSessions/${runId}`, { ...sessionDoc(runId), touched: true });
        return ref.get();
      })).at(-1);
      expect(env.log.filter(({ wrote }) => wrote.includes(`sharedResearchSessions/${last.runId}`)).at(-1).attempts).toBe(2);
      expect([times, last.message, last.named, sessionDoc(last.runId).touched]).toEqual([1, SEVERAL, SENT, true]);
    });

    // `mayBe`: the companies its first look found, of which the names would be read in the record
    it.each([
      ['two of the area\'s companies, no plan', areaOf(['UAL', 'DAL']), SEVERAL, ['UAL', 'DAL'], 1],
      ['its one company proposed as a competitor', areaOf(['DAL'], { candidates: [proposed('DAL', { role: 'Competitor' })] }), L.RUN_NOTHING_FOUND, [], 0],
      ['its one company marked as losing', areaOf(['DAL'], { candidates: [proposed('DAL', { ifRight: 'loses' })] }), FORM_NO_AREA_SELLER, [], 0],
      ['none of them on the list', NONE_LISTED, FORM_NO_AREA_SELLER, [], 0],
      ['closed by the player at its choice, with one more company found', areaOf(['UAL', 'DAL'], { candidates: [proposed('DAL', { link: 't2' })] }), L.RUN_CLOSED, ['UAL'], 0],
    ])('the record is asked for only when there may be a company to name, and then once: %s', async (_what, area, message, mayBe, times) => {
      let id = null;
      let asked = 0;
      state.answer = answers({ area });
      state.readRecord = (ref) => { if (id !== null && ['choose', 'done'].includes(sessionDoc(id).form.next)) asked += 1; return ref.get(); };
      const last = (await drive(uid, {}, async (runId) => {
        id = runId;
        // it is over at its choice when nothing was proposed; here a plan would open next, and the older screen's close came first
        if (atItsChoice(runId)) env.store.set(`sharedResearchSessions/${runId}`, { ...sessionDoc(runId), status: 'completed' });
        asked = 0;
      })).at(-1);
      expect([last.message, areaFoundIn(sessionDoc(id)), asked, Object.hasOwn(last, 'named')]).toEqual([message, mayBe, times, times === 1]);
    });
  });

  it('what a button writes, given as the next direction, is read as that one company: by its listed name, and by its ticker where that is not read back', async () => {
    const { named } = (await drive(uid)).at(-1);
    expect(named).toHaveLength(3);
    // each on a day of its own: a day has two directions
    for (const { symbol, write } of named) {
      freshEnv();
      const { run } = good(await start(uid, { text: write }));
      expect([run.direction, sessionDoc(run.runId).form.input.read, sessionDoc(run.runId).form.input.symbol]).toEqual([write, 'ticker', symbol]);
    }
  });

  it('the server\'s log says how many, on the lines of a run that names some, and never which', async () => {
    const seen = await drive(uid);
    await advance(uid, seen[0].runId);
    expect(runLines().map((l) => [l.op, l.closed, l.named])).toEqual([['start', false, undefined], ['advance', false, undefined], ['advance', true, 3], ['advance', true, 3]]);
    const all = state.lines.join('\n');
    for (const { symbol, name } of KEPT) for (const word of [name, NAME[symbol], `"${symbol}"`]) expect(all).not.toContain(word);
  });
});
