// api/_utils/directionPlans/tab.tracking.test.js
//
// THE TRACKED NUMBERS ON THE FOLLOWED ROWS, IN THE PLANS TAB'S ONE READ ("Feel alive", part B, page 1; the plan thread's
// page of 1 Jan 2027). Each row quotes the line of that page it holds:
//   4.5  "The read: beside the Plans tab's own reads, all plans together, with one deadline of its own, as `rowPatterns.js`
//        does it. A plan whose numbers are late or threw is sent as it is today. Never rejects, never slows the tab."
//   4.6  "Off, nothing runs and nothing is sent."
//   4.7  "Sent on each followed row of the Plans tab's answer, as one piece of numbers, ids and days."
//   6    "with the switch off, every answer of the route is byte for byte today's"
// The rule is a made-up one here (the tab holds none of it): planTracking/reader.test.js holds the real read, and
// rowTracking.test.js the waiting. The rows of tab.test.js stand unchanged beside these.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLAN_FIELDS, PLAN_FIELDS_PLAIN, PLAN_FIELDS_TRACKING, readPlansTab } from './tab.js';
import { PLAN_PATTERN_DEADLINE_MS } from './rowPatterns.js';
import { PLAN_TRACKING_DEADLINE_MS, PLAN_TRACKING_ROWS_MAX } from './rowTracking.js';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from './__fixtures__/maskedFirestore.js';

// THE PLAIN LINES' SWITCH, read when it is asked: the file's own value in every row but the one that reads the tab with
// plain tests on (what the tracked numbers' rule is then handed).
const sw = vi.hoisted(() => ({ plain: 'shipped' }));
vi.mock('../../../src/config/plainLinesFlags.js', async (original) => {
  const shipped = await original();
  return { ...shipped, get PLAIN_LINES_MODE() { return sw.plain === 'shipped' ? shipped.PLAIN_LINES_MODE : sw.plain; } };
});

const NOW_MS = Date.parse('2026-12-23T15:00:00.000Z'); // Wednesday 23 Dec 2026, ten in the morning in New York
const at = '2026-12-22T15:00:00.000Z';
const STOCKS = ['ETN', 'DE', 'CAT', 'GE', 'HON', 'MMM', 'EMR', 'ITW', 'PH', 'ROK', 'DOV', 'XYL', 'AME'];
const KEPT = { family: 'tf1', sectorFund: { fund: 'XLI', listVersion: 'sector-funds/1' }, until: { day: '2027-02-10', from: 'next_report' } };
const sessionOf = (id, symbol) => ({ sessionId: id, userId: 'u1', status: 'completed', shape: 'form', planRow: { schema: 'plan-row/v1', lead: 'research', day: '2026-12-22', at, symbol } });
const planOf = (id, symbol, over = {}) => ({
  schema: 'fantasytrades.plan/1', planId: id, userId: 'u1', rev: 1, status: 'following', ended: null, choice: { symbol, name: symbol, at },
  health: { state: 'not_checked', at, reason: null, strainedChecks: 0, calmChecks: 0 }, story: [], nextCheck: { date: '2026-12-30', rule: 'interval' }, lastCheck: null,
  createdAt: at, updatedAt: at, research: { fields: { heavy: 'x'.repeat(50) } },
  atFollow: KEPT, archetype: 'momentum_chaser', setup: null, ...over,
});
const endedOf = (id, symbol, day, over = {}) => planOf(id, symbol, { status: 'ended', ended: { at: `${day}T15:00:00.000Z`, by: 'player', reason: 'stopped', day }, ...over });
/** A store with `n` followed plans (p0 the oldest), and whatever else is handed. */
const storeOf = (n, more = {}) => makeMaskedDb(makeSrFirestore({
  ...Object.fromEntries(STOCKS.slice(0, n).flatMap((symbol, i) => [
    [`sharedResearchSessions/p${i}`, sessionOf(`p${i}`, symbol)],
    [`ideaPlans/p${i}`, planOf(`p${i}`, symbol, { createdAt: `2026-12-1${i}T15:00:00.000Z` })],
  ])),
  ...more,
}).db);
const numbersOf = (plan) => ({ version: 'plan-tracking/1', archetype: plan.archetype ?? null, family: plan.atFollow?.family ?? null, costs: 'before_costs', state: { id: 'starter_only' }, plan: plan.planId });
const tabOf = (masked, trackedOf, more = {}) => readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS, trackedOf, ...more });
const without = (rows, field = 'trackedNumbers') => rows.map((row) => { const { [field]: _gone, ...rest } = row; return rest; });
const numbers = (out) => Object.fromEntries(out.rows.filter((r) => Object.hasOwn(r, 'trackedNumbers')).map((r) => [r.planId, r.trackedNumbers.plan]));
const plansAsk = (masked) => masked.costs.find((c) => c.path === 'ideaPlans').fields;
/** A read the test answers by hand. */
const held = () => { let answer; let fail; const promise = new Promise((resolve, reject) => { answer = resolve; fail = reject; }); return { promise, answer, fail }; };
/** Every promise that can go on without the clock has gone on. */
const turn = async () => { for (let i = 0; i < 5; i += 1) await new Promise((resolve) => { setImmediate(resolve); }); };

describe('no rule handed (the switch off): nothing runs and nothing is sent', () => {
  // "Off, nothing runs and nothing is sent." Off, the route hands null (shared-research.js readTabOp).
  it('not one read more, not one field more asked of a plan, no timer set, and the answer is byte for byte the one without the option', async () => {
    const masked = storeOf(5, { 'sharedResearchSessions/over': sessionOf('over', 'GE'), 'ideaPlans/over': endedOf('over', 'GE', '2026-12-22') });
    const timers = vi.spyOn(globalThis, 'setTimeout');
    const made = vi.spyOn(globalThis, 'AbortController');
    try {
      const before = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
      const reads = masked.costs.splice(0);
      expect(before.rows.filter((r) => r.kind === 'followed')).toHaveLength(6);
      expect(reads.find((c) => c.path === 'ideaPlans').fields).toEqual([...PLAN_FIELDS]);
      for (const trackedOf of [null, undefined, false, 'on', {}, true]) {
        const out = await tabOf(masked, trackedOf);
        expect(JSON.stringify(out)).toBe(JSON.stringify(before));
        expect(masked.costs.splice(0)).toEqual(reads);
      }
      expect(JSON.stringify(before)).not.toMatch(/trackedNumbers|atFollow|plan-tracking/);
      expect(timers).not.toHaveBeenCalled();
      expect(made).not.toHaveBeenCalled();
    } finally {
      timers.mockRestore();
      made.mockRestore();
    }
  });
});

describe('with the rule: one piece on each followed row', () => {
  it('the three fields more are these, and they are asked of a plan only while the rule is handed', async () => {
    expect(PLAN_FIELDS_TRACKING).toEqual(['atFollow', 'archetype', 'setup']);
    expect(Object.isFrozen(PLAN_FIELDS_TRACKING)).toBe(true);
    const masked = storeOf(2);
    await tabOf(masked, numbersOf);
    expect(plansAsk(masked)).toEqual([...PLAN_FIELDS, 'atFollow', 'archetype', 'setup']);
    // and never the plan's copy of its research, its findings or what it knew
    for (const heavy of ['exchanges', 'research', 'known', 'findings']) expect(plansAsk(masked)).not.toContain(heavy);
  });

  // "Sent on each followed row of the Plans tab's answer"
  it('asked once for each followed row, a plan that ended in the last seven days too; never for a row to choose, a plan that has left the tab or another player\'s plan', async () => {
    const masked = storeOf(2, {
      'sharedResearchSessions/over': sessionOf('over', 'GE'),
      'ideaPlans/over': endedOf('over', 'GE', '2026-12-22'),
      // ended nine days ago: no longer a row
      'sharedResearchSessions/left': sessionOf('left', 'ROK'),
      'ideaPlans/left': endedOf('left', 'ROK', '2026-12-14'),
      'sharedResearchSessions/open': sessionOf('open', 'HON'),
      'ideaPlans/theirs': planOf('theirs', 'MMM', { userId: 'u9' }),
    });
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const seen = [];
    const out = await tabOf(masked, (plan, ...rest) => { seen.push([plan, rest]); return numbersOf(plan); });
    expect(out.rows.map((r) => [r.kind, r.symbol, Object.hasOwn(r, 'trackedNumbers')])).toEqual([['choose', 'HON', false], ['followed', 'DE', true], ['followed', 'ETN', true], ['followed', 'GE', true]]);
    expect(numbers(out)).toEqual({ p0: 'p0', p1: 'p1', over: 'over' });
    expect(seen.map(([plan]) => plan.planId)).toEqual(['p1', 'p0', 'over']);
    // the plan is handed with its light fields and the three more, and never its copy of the research; nothing else is handed
    const { research: _research, ...handed } = planOf('p1', 'DE', { createdAt: '2026-12-11T15:00:00.000Z' });
    expect(seen[0]).toEqual([handed, []]);
    expect(Object.keys(seen[0][0]).sort()).toEqual([...PLAN_FIELDS, ...PLAN_FIELDS_TRACKING].sort());
    // and but for the piece the answer is the one without the rule, byte for byte
    expect(JSON.stringify({ ...out, rows: without(out.rows) })).toBe(JSON.stringify(bare));
    expect(out.counts).toEqual({ toChoose: 1, following: 2, max: 5 });
  });

  it('the piece is the row\'s last field, as the rule answered it', async () => {
    const masked = storeOf(1);
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const out = await tabOf(masked, numbersOf);
    const row = out.rows.find((r) => r.planId === 'p0');
    expect(Object.keys(row)).toEqual([...Object.keys(bare.rows.find((r) => r.planId === 'p0')), 'trackedNumbers']);
    expect(row.trackedNumbers).toEqual({ version: 'plan-tracking/1', archetype: 'momentum_chaser', family: 'tf1', costs: 'before_costs', state: { id: 'starter_only' }, plan: 'p0' });
  });

  it('a plan stored before the follow kept its facts is handed as it is stored: the field is not there, and nothing is filled in', async () => {
    const { atFollow: _a, archetype: _b, setup: _c, ...old } = planOf('p0', 'ETN', { createdAt: '2026-12-10T15:00:00.000Z' });
    const masked = storeOf(1, { 'ideaPlans/p0': old });
    const seen = [];
    await tabOf(masked, (plan) => { seen.push(plan); return numbersOf(plan); });
    expect(seen).toHaveLength(1);
    for (const field of PLAN_FIELDS_TRACKING) expect(Object.hasOwn(seen[0], field), field).toBe(false);
  });

  it('every other rule is handed the plan as the light read has always given it: the three fields reach the tracked numbers\' rule alone', async () => {
    const masked = storeOf(2);
    const seen = { check: [], pattern: [], tracked: [] };
    const out = await tabOf(masked, (plan) => { seen.tracked.push(plan); return numbersOf(plan); }, {
      checkOf: (plan) => { seen.check.push(plan); return { code: 'quiet', day: null }; },
      patternOf: (plan) => { seen.pattern.push(plan); return { archetype: 'momentum_chaser', answer: null, night: null, nightWords: null, why: 'no_read' }; },
    });
    expect([seen.check.length, seen.pattern.length, seen.tracked.length]).toEqual([2, 2, 2]);
    for (const plan of [...seen.check, ...seen.pattern]) expect(Object.keys(plan).sort()).toEqual([...PLAN_FIELDS].sort());
    for (const plan of seen.tracked) expect(Object.keys(plan).sort()).toEqual([...PLAN_FIELDS, ...PLAN_FIELDS_TRACKING].sort());
    // both pieces on the row: the pattern's state, then the tracked numbers, last
    expect(Object.keys(out.rows.find((r) => r.planId === 'p0')).slice(-2)).toEqual(['pattern', 'trackedNumbers']);
    // and the row itself holds none of the three fields: nothing of what the plan kept is sent outside the piece
    const sent = JSON.stringify({ ...out, rows: without(out.rows) });
    expect(sent).not.toMatch(/atFollow|sector-funds|"setup"/);
  });

  it('with the plain lines\' tests on, the rule is handed no plain lines and nothing of the plan\'s research', async () => {
    const heavy = (i, symbol) => planOf(`p${i}`, symbol, {
      createdAt: `2026-12-1${i}T15:00:00.000Z`, plainLines: { version: 'x', lines: { test: 'a line' } },
      research: { candidates: [{ symbol: 'KO' }], fields: { wrongIf: { state: 'filled', value: 'a stored test' }, heavy: 'x'.repeat(50) } },
    });
    const seen = [];
    let asked;
    try {
      sw.plain = 'both';
      const masked = storeOf(2, { 'ideaPlans/p0': heavy(0, 'ETN'), 'ideaPlans/p1': heavy(1, 'DE') });
      const out = await tabOf(masked, (plan) => { seen.push(plan); return numbersOf(plan); });
      expect(numbers(out)).toEqual({ p0: 'p0', p1: 'p1' });
      asked = plansAsk(masked);
    } finally {
      sw.plain = 'shipped';
    }
    // THE CONTROL: the store was asked for the plain test's two fields too
    expect(asked).toEqual([...PLAN_FIELDS, ...PLAN_FIELDS_PLAIN, ...PLAN_FIELDS_TRACKING]);
    for (const plan of seen) {
      expect(Object.keys(plan).sort()).toEqual([...PLAN_FIELDS, ...PLAN_FIELDS_TRACKING].sort());
      for (const never of ['plainLines', 'research', 'known']) expect(Object.hasOwn(plan, never), never).toBe(false);
    }
  });

  // "No more reads than PLAN_TRACKING_ROWS_MAX ever begin" (rowTracking.js)
  it('five followed plans and eight that ended this week: ten reads in the tab\'s own order, and the rows past the count are sent as they are today', async () => {
    const endedDocs = Object.fromEntries(STOCKS.slice(5, 13).flatMap((symbol, i) => [
      [`sharedResearchSessions/e${i}`, sessionOf(`e${i}`, symbol)],
      [`ideaPlans/e${i}`, endedOf(`e${i}`, symbol, '2026-12-21', { createdAt: `2026-12-0${i + 1}T15:00:00.000Z` })],
    ]));
    const masked = storeOf(5, endedDocs);
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const asked = [];
    const out = await tabOf(masked, (plan) => { asked.push(plan.planId); return numbersOf(plan); });
    const rows = out.rows.filter((r) => r.kind === 'followed').map((r) => r.planId);
    expect(rows).toHaveLength(13);
    expect(asked).toHaveLength(PLAN_TRACKING_ROWS_MAX);
    // the first ten rows of the tab, in its order
    expect(asked).toEqual(rows.slice(0, 10));
    expect(out.rows.filter((r) => r.kind === 'followed').map((r) => Object.hasOwn(r, 'trackedNumbers'))).toEqual([...Array(10).fill(true), false, false, false]);
    for (const id of rows.slice(10)) expect(out.rows.find((r) => r.planId === id)).toEqual(bare.rows.find((r) => r.planId === id));
  });

  it('a stored plan that is no plan of the player\'s by the store\'s own rule is never read', async () => {
    const masked = storeOf(2, { 'ideaPlans/odd': planOf('odd', 'MMM', { schema: 'some.other/1', createdAt: '2026-12-20T15:00:00.000Z' }) });
    const asked = [];
    const out = await tabOf(masked, (plan) => { asked.push(plan.planId); return numbersOf(plan); });
    expect(masked.costs.find((c) => c.path === 'ideaPlans').docs).toBe(3);
    expect(asked).toEqual(['p1', 'p0']);
    expect(out.rows.map((r) => r.planId)).not.toContain('odd');
  });
});

describe('when the reads go: at the plans query, beside the tab\'s own reads, awaited last', () => {
  it('the reads begin when the plans query has answered, before the tab\'s first reads are all back; the tab goes on with its own reads while they are out', async () => {
    const masked = storeOf(3);
    // the run's first lookup is held: the tab's first reads are not all back until the test lets it go
    const gate = held();
    masked.before.set('run.open', () => gate.promise);
    const reads = { p0: held(), p1: held(), p2: held() };
    const asked = [];
    let answered = false;
    const pending = tabOf(masked, (plan) => { asked.push(plan.planId); return reads[plan.planId].promise; }).then((out) => { answered = true; return out; });
    await turn();
    expect(asked).toEqual(['p2', 'p1', 'p0']);
    expect(masked.costs.some((c) => c.path === 'ideaPlans')).toBe(true);
    expect(masked.costs.filter((c) => c.path === 'sharedResearchSessions' && c.fields?.includes('run'))).toHaveLength(0);
    gate.answer();
    await turn();
    // the tab has made its remaining reads while the tracked numbers' reads are still out, and has not answered
    expect(masked.costs.filter((c) => c.path === 'sharedResearchSessions' && c.fields?.includes('run'))).toHaveLength(2);
    expect(answered).toBe(false);
    for (const [id, read] of Object.entries(reads)) read.answer(numbersOf({ planId: id }));
    expect(numbers(await pending)).toEqual({ p0: 'p0', p1: 'p1', p2: 'p2' });
  });

  // a static hold: the tab begins the reads at the plans query and nowhere else, and takes the deadline from the helper's file
  it('tab.js hands the plans query to the tracked numbers\' reads once, and awaits them after its own last read; it names no deadline of theirs', () => {
    const src = readFileSync(fileURLToPath(new URL('./tab.js', import.meta.url)), 'utf8').replace(/\r\n/g, '\n');
    const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code.match(/beginRowTracking\(/g)).toHaveLength(1);
    expect(code).not.toMatch(/PLAN_TRACKING_DEADLINE_MS|PLAN_TRACKING_ROWS_MAX/);
    // begun inside the one place the plans query is handed on, and awaited after the tab's own last read and before the answer
    const begun = code.indexOf('beginRowTracking(');
    expect(begun).toBeGreaterThan(code.indexOf('const withPatterns = (plansAsked) => {'));
    // (the plans query is handed on once, in the tab's first reads, with the fields the tab asks of a plan)
    const handedOn = code.indexOf("withPatterns(db.collection(IDEA_PLANS_COLLECTION).where('userId', '==', uid).select(...planFields).get()),");
    expect(handedOn).toBeGreaterThan(begun);
    expect(code.match(/withPatterns\(/g)).toHaveLength(1);
    const awaited = code.indexOf('await tracking');
    expect(code.match(/await tracking/g)).toHaveLength(1);
    expect(awaited).toBeGreaterThan(code.indexOf('const day = dayStandingOf('));
    expect(awaited).toBeLessThan(code.indexOf('await patterns'));
    expect(code.slice(code.indexOf('await patterns') + 'await patterns'.length)).not.toMatch(/\bawait\b/);
    // the field's name is written once, where the piece is put on the row
    expect(code.match(/trackedNumbers/g)).toHaveLength(1);
  });
});

describe('the deadline, on the tab\'s own clock', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });
  const settledNow = async (promise) => { let state = 'pending'; promise.then(() => { state = 'answered'; }, () => { state = 'rejected'; }); await vi.advanceTimersByTimeAsync(0); return state; };
  const lines = () => console.warn.mock.calls.map((c) => c.join(' '));

  // "A plan whose numbers are late ... is sent as it is today."
  it('a read that never answers: the tab answers at the deadline, that row exactly as without the rule, the other rows with their pieces, one line in the log', async () => {
    const masked = storeOf(3);
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const pending = tabOf(masked, (plan) => (plan.planId === 'p1' ? new Promise(() => {}) : numbersOf(plan)));
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS - 1);
    expect(await settledNow(pending)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(await settledNow(pending)).toBe('answered');
    const out = await pending;
    expect(numbers(out)).toEqual({ p0: 'p0', p2: 'p2' });
    expect(out.rows.find((r) => r.planId === 'p1')).toEqual(bare.rows.find((r) => r.planId === 'p1'));
    expect(JSON.stringify({ ...out, rows: without(out.rows) })).toBe(JSON.stringify(bare));
    expect(lines()).toEqual(['[direction-plans] the tracked numbers\' piece of 1 of 3 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it']);
    expect(vi.getTimerCount()).toBe(0);
  });

  // "... or threw is sent as it is today."
  it('a read that throws: the tab does not wait for the deadline, that row has no piece and the other rows keep theirs', async () => {
    const masked = storeOf(3);
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const pending = tabOf(masked, (plan) => (plan.planId === 'p1' ? Promise.reject(new Error('planted: the store is down')) : numbersOf(plan)));
    expect(await settledNow(pending)).toBe('answered');
    const out = await pending;
    expect(numbers(out)).toEqual({ p0: 'p0', p2: 'p2' });
    expect(out.rows.find((r) => r.planId === 'p1')).toEqual(bare.rows.find((r) => r.planId === 'p1'));
    expect(lines()).toEqual(['[direction-plans] the tracked numbers\' piece of 0 of 3 followed rows was not read within 1500 ms, and 1 could not be read: those rows are sent without it']);
    expect(lines().join(' ')).not.toMatch(/store is down|u1/);
  });

  // "Never rejects"
  it('whatever the rule does, the tab answers: every read throwing as it is called, and a rule that answers what is no piece', async () => {
    const masked = storeOf(2);
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    for (const rule of [() => { throw new TypeError('planted'); }, () => 7, () => null, () => 'found', () => []]) {
      const pending = tabOf(masked, rule);
      expect(await settledNow(pending)).toBe('answered');
      expect(JSON.stringify(await pending)).toBe(JSON.stringify(bare));
    }
  });

  it('all back early: the tab does not wait for the deadline, and no timer is left', async () => {
    const masked = storeOf(3);
    const pending = tabOf(masked, numbersOf);
    expect(await settledNow(pending)).toBe('answered');
    expect(numbers(await pending)).toEqual({ p0: 'p0', p1: 'p1', p2: 'p2' });
    expect(vi.getTimerCount()).toBe(0);
    expect(lines()).toEqual([]);
  });

  it('a read that answers after the deadline, while the tab is still reading its own parts: its answer is thrown away', async () => {
    const masked = storeOf(2);
    masked.before.set('run.open', () => new Promise((resolve) => { setTimeout(resolve, 3000); }));
    const lateRead = held();
    const pending = tabOf(masked, (plan) => (plan.planId === 'p1' ? lateRead.promise : numbersOf(plan)));
    await vi.advanceTimersByTimeAsync(2000);
    lateRead.answer(numbersOf({ planId: 'p1' }));
    expect(await settledNow(pending)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1000);
    expect(numbers(await pending)).toEqual({ p0: 'p0' });
  });

  // "Never slows the tab": the two sets began at the same moment, so the tab waits for the later deadline and never their sum
  it('the pattern\'s reads and the tracked numbers\' both never answer: the tab answers at the one deadline they share today, not at twice it, and each set has its own line', async () => {
    expect(PLAN_TRACKING_DEADLINE_MS).toBe(PLAN_PATTERN_DEADLINE_MS);
    const masked = storeOf(2);
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const pending = tabOf(masked, () => new Promise(() => {}), { patternOf: () => new Promise(() => {}) });
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS - 1);
    expect(await settledNow(pending)).toBe('pending');
    await vi.advanceTimersByTimeAsync(1);
    expect(await settledNow(pending)).toBe('answered');
    expect(JSON.stringify(await pending)).toBe(JSON.stringify(bare));
    expect(lines().sort()).toEqual([
      '[direction-plans] the pattern\'s state of 2 of 2 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it',
      '[direction-plans] the tracked numbers\' piece of 2 of 2 followed rows was not read within 1500 ms, and 0 could not be read: those rows are sent without it',
    ]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('each set stands on its own: the pattern\'s reads late and the tracked numbers back, and the other way round', async () => {
    const masked = storeOf(2);
    const pattern = { archetype: 'momentum_chaser', answer: null, night: null, nightWords: null, why: 'no_read' };
    const lateThenBack = tabOf(masked, numbersOf, { patternOf: () => new Promise(() => {}) });
    await vi.advanceTimersByTimeAsync(PLAN_PATTERN_DEADLINE_MS);
    const a = await lateThenBack;
    expect(a.rows.map((r) => [Object.hasOwn(r, 'pattern'), Object.hasOwn(r, 'trackedNumbers')])).toEqual([[false, true], [false, true]]);
    const backThenLate = tabOf(masked, () => new Promise(() => {}), { patternOf: () => pattern });
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS);
    const b = await backThenLate;
    expect(b.rows.map((r) => [Object.hasOwn(r, 'pattern'), Object.hasOwn(r, 'trackedNumbers')])).toEqual([[true, false], [true, false]]);
  });

  // the tracked numbers' rule walks the calendar before its reads go out. The pattern's reads begin first, as they do
  // without this build, so that work is never taken off the pattern's deadline (and the tab answers no later for it)
  it('the pattern\'s reads begin first: its deadline is already set when the tracked numbers\' rule is first called', async () => {
    const masked = storeOf(2);
    const pattern = { archetype: 'momentum_chaser', answer: null, night: null, nightWords: null, why: 'no_read' };
    const seen = [];
    const out = await tabOf(masked, (plan) => { seen.push(['tracked', vi.getTimerCount()]); return numbersOf(plan); }, {
      patternOf: () => { seen.push(['pattern', vi.getTimerCount()]); return pattern; },
    });
    // one timer when the pattern's rule is called (its own deadline), two when the tracked numbers' is (both)
    expect(seen).toEqual([['pattern', 1], ['pattern', 1], ['tracked', 2], ['tracked', 2]]);
    expect(out.rows.map((r) => [Object.hasOwn(r, 'pattern'), Object.hasOwn(r, 'trackedNumbers')])).toEqual([[true, true], [true, true]]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('the tab itself fails while the reads are out: it fails as it always did, the reads are closed at once, and no timer and no line is left', async () => {
    const masked = storeOf(2);
    const gate = held();
    masked.before.set('run.open', () => gate.promise);
    const reads = { p0: held(), p1: held() };
    const pending = tabOf(masked, (plan) => reads[plan.planId].promise);
    pending.catch(() => {});
    for (let i = 0; i < 5; i += 1) await vi.advanceTimersByTimeAsync(0);
    // the deadline's timer is the one timer there is
    expect(vi.getTimerCount()).toBe(1);
    const down = new Error('test: the sessions are down');
    const unhandled = [];
    const onUnhandled = (err) => unhandled.push(err);
    process.on('unhandledRejection', onUnhandled);
    try {
      gate.fail(down);
      await expect(pending).rejects.toBe(down);
      expect(vi.getTimerCount()).toBe(0);
      reads.p0.answer(numbersOf({ planId: 'p0' }));
      reads.p1.fail(new Error('test: late, and failing'));
      await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS * 2);
      expect(lines()).toEqual([]);
      expect(vi.getTimerCount()).toBe(0);
      vi.useRealTimers();
      await turn();
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('the tab has failed before the plans query answers: when it does, no read is begun, no timer is set and no line is written', async () => {
    const masked = storeOf(3);
    const gate = held();
    masked.before.set('userId', () => gate.promise);
    const down = new Error('test: the sessions are down');
    masked.fails.set('sharedResearchSessions', down);
    const rule = vi.fn(numbersOf);
    await expect(tabOf(masked, rule)).rejects.toBe(down);
    expect(masked.costs.some((c) => c.path === 'ideaPlans')).toBe(false);
    gate.answer();
    for (let i = 0; i < 5; i += 1) await vi.advanceTimersByTimeAsync(0);
    expect(masked.costs.some((c) => c.path === 'ideaPlans')).toBe(true);
    expect(rule).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(PLAN_TRACKING_DEADLINE_MS * 2);
    expect(lines()).toEqual([]);
  });

  it('the plans query itself fails: the tab fails as it always did, with the store\'s own error and nothing unhandled', async () => {
    const masked = storeOf(2);
    const down = new Error('test: the plans are down');
    masked.fails.set('ideaPlans', down);
    const unhandled = [];
    const onUnhandled = (err) => unhandled.push(err);
    process.on('unhandledRejection', onUnhandled);
    try {
      const rule = vi.fn(numbersOf);
      await expect(tabOf(masked, rule)).rejects.toBe(down);
      await expect(readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS })).rejects.toBe(down);
      expect(rule).not.toHaveBeenCalled();
      vi.useRealTimers();
      await turn();
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });
});

