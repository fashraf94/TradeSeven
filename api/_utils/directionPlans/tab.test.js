// api/_utils/directionPlans/tab.test.js
//
// THE PLANS TAB'S READ, ITS OWN RULES (plans from a direction, session 2): the day's two with a run given back, why no
// start is possible now, the days a row can still be on the tab, and the nightly prices' one door (source.js). The
// read as a whole, on a store with real runs, forms and plans, is held at the route
// (api/forge/shared-research.run.route.test.js and shared-research.invitedPlayers.route.test.js).
//
// The founder's rulings of 22 Dec 2026: answer 7, "The tab's `usedToday` leaves out a run that was given back."; section
// 4, "The tab's `blocked` says it before the tap."; section 7, "Risk: the word by thirds of the rank and the usual daily
// move from the last stored night."

import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TAB_DAYS, RUN_DAYS, RUN_SHOWN_MS, ROW_FIELDS, RUN_FIELDS, PLAN_FIELDS, daysBack, dayStandingOf, blockedOf, readTabDay, readPlansTab, runShownAt } from './tab.js';
import { riskNightsOf, readRiskNight, RISK_READ_DEADLINE_MS } from './source.js';
import { ROW_KEEP_MS } from './row.js';
import { etDateOf } from '../sharedResearch/session.js';
import { RUN_DAY_USED, RUN_MONTH_START, TAB_PAUSED, TAB_PAUSED_TODAY } from './lines.js';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from './__fixtures__/maskedFirestore.js';
import { FORM_PER_DAY, FORM_GIVE_BACK_MAX, FORM_STEP_CALLS_PER_DAY, GLOBAL_STEP_CALLS_FACTOR } from '../../../src/constants/sharedResearch.js';

const NOW_MS = Date.parse('2026-12-23T15:00:00.000Z');
const TODAY = '2026-12-23';

describe('the days a row or a run can still be on the tab', () => {
  it('today and the eight Eastern days before it, newest first', () => {
    expect(TAB_DAYS).toBe(9);
    expect(daysBack(TODAY, TAB_DAYS)).toEqual(['2026-12-23', '2026-12-22', '2026-12-21', '2026-12-20', '2026-12-19', '2026-12-18', '2026-12-17', '2026-12-16', '2026-12-15']);
  });
  it('across a month, a year and the day the clocks change', () => {
    expect(daysBack('2027-01-02', 4)).toEqual(['2027-01-02', '2027-01-01', '2026-12-31', '2026-12-30']);
    expect(daysBack('2027-03-15', 3)).toEqual(['2027-03-15', '2027-03-14', '2027-03-13']);
    expect(daysBack('2026-11-02', 3)).toEqual(['2026-11-02', '2026-11-01', '2026-10-31']);
  });
  // A row is kept seven times 24 hours. In the week the clocks go forward (Sunday, March 14, 2027) that is seven calendar
  // days and one hour: a row finished at 11:30 PM on Saturday the 13th is still on the board at 12:29 AM on Sunday the
  // 21st, EIGHT calendar days after its finish day. Seven days back would not ask the store for it.
  it('a row is inside the days asked for until the moment it leaves, also across the night the clocks go forward', () => {
    const at = '2027-03-14T04:30:00.000Z'; // 11:30 PM Eastern, Sat Mar 13
    expect(etDateOf(at)).toBe('2027-03-13');
    const lastMoment = Date.parse(at) + ROW_KEEP_MS - 1;
    const today = etDateOf(new Date(lastMoment).toISOString());
    expect(today).toBe('2027-03-21');
    expect(daysBack(today, TAB_DAYS)).toContain('2027-03-13');
    expect(daysBack(today, TAB_DAYS - 1)).not.toContain('2027-03-13');
    // and across the night they go back (Sunday, November 1, 2026: seven calendar days less an hour)
    const fall = '2026-10-31T05:30:00.000Z'; // 1:30 AM Eastern, Sat Oct 31
    expect(daysBack(etDateOf(new Date(Date.parse(fall) + ROW_KEEP_MS - 1).toISOString()), TAB_DAYS)).toContain(etDateOf(fall));
  });
  it('the read itself: that row is on the board at its last moment, and gone at the next', async () => {
    const at = '2027-03-14T04:30:00.000Z';
    const masked = makeMaskedDb(makeSrFirestore({
      'sharedResearchSessions/s1': { sessionId: 's1', userId: 'u1', status: 'completed', shape: 'form', planRow: { schema: 'plan-row/v1', lead: 'research', day: '2027-03-13', at, symbol: 'ETN' } },
    }).db);
    const rowsAt = async (ms) => (await readPlansTab(masked.db, { uid: 'u1', nowMs: ms })).rows.map((r) => [r.kind, r.sessionId, r.leaves]);
    expect(await rowsAt(Date.parse(at) + ROW_KEEP_MS - 1)).toEqual([['choose', 's1', 'Mar 21']]);
    expect(await rowsAt(Date.parse(at) + ROW_KEEP_MS)).toEqual([]);
  });
});

// The founder's ruling of 23 Dec 2026, question 10: "the run in flight always; an ended run until a newer run starts or
// 24 hours after it ended, whichever comes first."
describe('how long the tab sends a run that ended', () => {
  it('a run in flight is always sent; a run that is over, while 24 hours have not passed since it ended, to the millisecond', () => {
    expect(RUN_SHOWN_MS).toBe(24 * 60 * 60 * 1000);
    const NOW = new Date(NOW_MS).toISOString();
    for (const state of ['reading', 'finding', 'filling']) {
      for (const endedAt of [null, NOW]) expect(runShownAt({ state, endedAt }, NOW_MS + 30 * RUN_SHOWN_MS), state).toBe(true);
    }
    for (const state of ['done', 'stopped']) {
      expect(runShownAt({ state, endedAt: NOW }, NOW_MS), state).toBe(true);
      expect(runShownAt({ state, endedAt: NOW }, NOW_MS + RUN_SHOWN_MS - 1), state).toBe(true);
      expect(runShownAt({ state, endedAt: NOW }, NOW_MS + RUN_SHOWN_MS), state).toBe(false);
      expect(runShownAt({ state, endedAt: NOW }, NOW_MS + 9 * RUN_SHOWN_MS), state).toBe(false);
      // a run that is over with no end time that can be read is not sent
      for (const endedAt of [null, undefined, 'not a time']) expect(runShownAt({ state, endedAt }, NOW_MS), `${state} ${endedAt}`).toBe(false);
    }
  });

  // 24 hours back from ten past midnight on Monday, March 15, 2027, the day after the clocks went forward (a Sunday of
  // 23 hours), is ten past eleven at night on Saturday the 13th: TWO calendar days earlier. Today and yesterday alone
  // would not ask the store for a run that ended then.
  it('an ended run is inside the days asked for until 24 hours after it ended, at every ten minutes of the days the clocks change', () => {
    expect(RUN_DAYS).toBe(3);
    const dayOf = (ms) => etDateOf(new Date(ms).toISOString());
    for (const from of ['2027-03-12T05:00:00.000Z', '2026-10-30T04:00:00.000Z', '2026-12-30T05:00:00.000Z']) {
      for (let minutes = 0; minutes < 4 * 24 * 60; minutes += 10) {
        const ended = Date.parse(from) + minutes * 60_000;
        for (const at of [ended, ended + RUN_SHOWN_MS - 1]) expect(daysBack(dayOf(at), RUN_DAYS), new Date(ended).toISOString()).toContain(dayOf(ended));
      }
    }
    const ended = Date.parse('2027-03-14T04:30:00.000Z'); // 11:30 PM Eastern, Sat Mar 13
    expect([dayOf(ended), dayOf(ended + RUN_SHOWN_MS - 1)]).toEqual(['2027-03-13', '2027-03-15']);
    expect(daysBack(dayOf(ended + RUN_SHOWN_MS - 1), RUN_DAYS - 1)).not.toContain(dayOf(ended));
  });

  it('the read itself: a run that ended at 11:30 at night before the clocks went forward is the tab\'s run at its last moment, and gone at the next', async () => {
    const endedAt = '2027-03-14T04:30:00.000Z';
    const run = {
      schema: 'direction-run/v1', id: 'r1', index: 0, open: false, day: '2027-03-13', startedAt: '2027-03-14T04:00:00.000Z', movedAt: endedAt, movedBy: 'screen',
      idleTries: 0, tries: {}, endedAt, forms: null, found: null, leftOut: [], stop: null, wait: null, finished: 0, passOne: null,
    };
    const masked = makeMaskedDb(makeSrFirestore({
      'sharedResearchSessions/r1': { sessionId: 'r1', userId: 'u1', status: 'completed', shape: 'form', entry: { kind: 'observation', observation: 'A direction.' }, createdAt: run.startedAt, updatedAt: endedAt, run },
    }).db);
    const runAt = async (ms) => { const r = (await readPlansTab(masked.db, { uid: 'u1', nowMs: ms })).run; return r ? [r.runId, r.state, r.endedAt] : null; };
    expect(await runAt(Date.parse(endedAt) + 1)).toEqual(['r1', 'done', endedAt]);
    expect(await runAt(Date.parse(endedAt) + RUN_SHOWN_MS - 1)).toEqual(['r1', 'done', endedAt]);
    expect(await runAt(Date.parse(endedAt) + RUN_SHOWN_MS)).toBeNull();
    // what the three lookups on sessions return, as documents (the rows by day, the open run, the runs by the day they ended)
    const lookupsAt = async (ms) => {
      const from = masked.costs.length;
      await readPlansTab(masked.db, { uid: 'u1', nowMs: ms });
      return masked.costs.slice(from).filter((c) => c.kind === 'query' && c.path.split('/')[0] === 'sharedResearchSessions').map((c) => c.docs).sort();
    };
    // on Monday afternoon the run's day is still the second day back: the store returns it, and it is not sent
    expect(await lookupsAt(Date.parse('2027-03-15T19:00:00.000Z'))).toEqual([0, 0, 1]);
    // on Tuesday it is the third day back: the store is not asked for that day, and returns nothing
    expect(await lookupsAt(Date.parse('2027-03-16T19:00:00.000Z'))).toEqual([0, 0, 0]);
  });
});

describe('what the tab asks the store for', () => {
  it('a row\'s own fields, a run\'s, a plan\'s light ones: never the searches, the findings or the plan\'s copy of its research', () => {
    expect(ROW_FIELDS).toEqual(['sessionId', 'userId', 'status', 'shape', 'planRow']);
    expect(RUN_FIELDS).toEqual(['sessionId', 'userId', 'status', 'shape', 'entry', 'form', 'run', 'startedFrom', 'lastStep', 'createdAt', 'updatedAt']);
    // (`lastCheck`, beta task 3.3, the update panel: the night and the result of the plan's last check, four short fields)
    expect(PLAN_FIELDS).toEqual(['schema', 'planId', 'userId', 'rev', 'status', 'ended', 'choice', 'health', 'story', 'nextCheck', 'lastCheck', 'createdAt', 'updatedAt']);
    for (const list of [ROW_FIELDS, RUN_FIELDS, PLAN_FIELDS]) for (const heavy of ['exchanges', 'research', 'known', 'findings']) expect(list).not.toContain(heavy);
  });
  // Beta task 3.3 (the update panel): a followed row's "last check" state is a rule the route hands in. The tab holds
  // none of the rule: it hands each FOLLOWED plan, as its light read gave it, and the day of the read. The plan it hands
  // holds what the rule reads (the last check, the health, the next check, how it ended) and never the plan's research.
  it('a followed row\'s "last check" state: the handed rule is asked once for each followed plan, with the plan\'s light fields, and for no row to choose', async () => {
    const at = '2026-12-22T15:00:00.000Z';
    const row = (symbol) => ({ schema: 'plan-row/v1', lead: 'research', day: '2026-12-22', at, symbol });
    const stored = {
      schema: 'fantasytrades.plan/1', planId: 's1', userId: 'u1', rev: 2, status: 'following', ended: null, choice: { symbol: 'ETN', name: 'Eaton' },
      health: { state: 'holding', at, reason: 'nothing_new', strainedChecks: 0, calmChecks: 1 }, story: [],
      nextCheck: { date: '2026-12-30', rule: 'interval' }, lastCheck: { night: '2026-12-22', checkId: 'check-1', at, result: 'quiet' },
      createdAt: at, updatedAt: at, research: { fields: { heavy: 'x'.repeat(50) } }, known: { items: ['heavy'] },
    };
    const masked = makeMaskedDb(makeSrFirestore({
      'sharedResearchSessions/s1': { sessionId: 's1', userId: 'u1', status: 'completed', shape: 'form', planRow: row('ETN') },
      'sharedResearchSessions/s2': { sessionId: 's2', userId: 'u1', status: 'completed', shape: 'form', planRow: row('DE') },
      'ideaPlans/s1': stored,
      // another player's plan is never handed to the rule
      'ideaPlans/s9': { ...stored, planId: 's9', userId: 'u9' },
    }).db);
    const seen = [];
    const checkOf = (plan, o) => { seen.push([plan, o]); return { code: 'quiet', day: plan.lastCheck?.night ?? null }; };
    const out = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS, checkOf });
    expect(out.rows.map((r) => [r.kind, r.symbol, r.check])).toEqual([['choose', 'DE', undefined], ['followed', 'ETN', { code: 'quiet', day: '2026-12-22' }]]);
    expect(Object.hasOwn(out.rows[0], 'check')).toBe(false);
    expect(seen).toHaveLength(1);
    const { research: _research, known: _known, ...light } = stored;
    expect(seen[0]).toEqual([light, { todayEt: TODAY }]);
    // with no rule handed (every caller before the panel), no row has the field
    const bare = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    expect(bare.rows.map((r) => Object.hasOwn(r, 'check'))).toEqual([false, false]);
    expect(out.rows.map((r) => ({ ...r, check: undefined }))).toEqual(bare.rows.map((r) => ({ ...r, check: undefined })));
  });
  // a static hold, scoped to this one file: every read of a session or a plan in tab.js names its fields
  it('tab.js reads no session and no plan whole: every query ends in `select`, every read by id is a masked `getAll`', () => {
    const src = readFileSync(fileURLToPath(new URL('./tab.js', import.meta.url)), 'utf8');
    const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    // the only `.get()` calls: the day's counts (three places), the reader handed to the month's own read, and three
    // queries that each name their fields (the sessions' by day, its fallback by owner, the plans')
    const gets = [...code.matchAll(/([^\n;]*)\.get\(\)/g)].map((m) => m[1].trim());
    expect(gets).toHaveLength(7);
    expect(gets.filter((g) => /\.select\(\.\.\./.test(g))).toHaveLength(3);
    expect(gets.filter((g) => /quotaRefOf\(db, /.test(g))).toHaveLength(3);
    expect(gets.filter((g) => /\(ref\) => ref$/.test(g))).toHaveLength(1);
    expect([...code.matchAll(/db\.getAll\(/g)]).toHaveLength(1);
    expect(code).toMatch(/db\.getAll\(\.\.\.ids\.map\(\(id\) => sessionRefOf\(db, id\)\), \{ fieldMask: \[\.\.\.fields\] \}\)/);
    expect(code).not.toMatch(/sessionRefOf\([^)]*\)\.get\(/);
    // it never writes: no transaction, no batch, no write; the only `.set(` are two in-memory maps'
    expect(code).not.toMatch(/runTransaction|batch\(|\.update\(|\.create\(|\.delete\(/);
    expect([...code.matchAll(/(\w+)\.set\(/g)].map((m) => m[1])).toEqual(['stored', 'withForms']);
    expect(code).toMatch(/const withForms = new Map\(\)/);
    expect(code).toMatch(/const stored = new Map\(/);
  });
});

describe('the day\'s two, with a run given back (answer 7)', () => {
  it.each([
    [0, 0, 0, false], [1, 0, 1, false], [2, 0, 2, true], [3, 0, 2, true],
    // a run that ended with no finished plan is given back: it is left out of the used count
    [1, 1, 0, false], [2, 1, 1, false], [3, 1, 2, true],
    // the day gives back one, whatever more ended empty
    [2, 2, 1, false], [3, 2, 2, true], [3, 3, 2, true],
    // never below zero
    [0, 1, 0, false],
  ])('%i opened, %i ended with nothing: %i used, full %s', (opened, empty, usedToday, full) => {
    expect(dayStandingOf({ opened, empty })).toEqual({ usedToday, perDay: FORM_PER_DAY, full });
  });
  it('the figures are the form\'s own: two a day, one given back', () => {
    expect([FORM_PER_DAY, FORM_GIVE_BACK_MAX]).toEqual([2, 1]);
  });
});

describe('why no start is possible now (said before the tap)', () => {
  const free = { room: { ok: true, covers: [true] }, day: { full: false }, appDay: { steps: 0, stepCalls: 0 }, playerDay: { stepCalls: 0 }, ceiling: 100 };
  const at = (over) => blockedOf({ ...free, ...over });
  it('nothing in the way: null', () => {
    expect(at({})).toBeNull();
  });
  it.each([
    ['paid research is switched off', { room: { ok: false, code: 'paid_calls_stopped' } }, { code: 'research_paused', message: TAB_PAUSED }],
    ['the month could not be read', { room: { ok: false, code: 'read_failed' } }, { code: 'research_paused', message: TAB_PAUSED }],
    ['the month has no answer at all', { room: null }, { code: 'research_paused', message: TAB_PAUSED }],
    ['the month cannot cover one plan and a first look', { room: { ok: true, covers: [false] } }, { code: 'month_limit', message: RUN_MONTH_START }],
    ['today\'s two are used', { day: { full: true } }, { code: 'daily_limit', message: RUN_DAY_USED }],
    ['the app\'s daily ceiling of steps is reached', { appDay: { steps: 100, stepCalls: 0 } }, { code: 'budget_paused', message: TAB_PAUSED_TODAY }],
    ['the app\'s daily ceiling of calls is reached', { appDay: { steps: 0, stepCalls: 100 * GLOBAL_STEP_CALLS_FACTOR } }, { code: 'budget_paused', message: TAB_PAUSED_TODAY }],
    ['the ceiling set to zero', { ceiling: 0 }, { code: 'budget_paused', message: TAB_PAUSED_TODAY }],
    ['the player\'s own day of steps is used', { playerDay: { stepCalls: FORM_STEP_CALLS_PER_DAY } }, { code: 'step_limit', message: TAB_PAUSED_TODAY }],
  ])('%s', (_n, over, want) => {
    expect(at(over)).toEqual(want);
  });
  it('one short of each ceiling is no block', () => {
    expect(at({ appDay: { steps: 99, stepCalls: 100 * GLOBAL_STEP_CALLS_FACTOR - 1 } })).toBeNull();
    expect(at({ playerDay: { stepCalls: FORM_STEP_CALLS_PER_DAY - 1 } })).toBeNull();
  });
  it('the order a start would meet them in: the pause, the month, the day, the app\'s ceiling, the player\'s steps', () => {
    const all = { room: { ok: false }, day: { full: true }, appDay: { steps: 100, stepCalls: 0 }, playerDay: { stepCalls: FORM_STEP_CALLS_PER_DAY } };
    expect(at(all).code).toBe('research_paused');
    expect(at({ ...all, room: { ok: true, covers: [false] } }).code).toBe('month_limit');
    expect(at({ ...all, room: free.room }).code).toBe('daily_limit');
    expect(at({ ...all, room: free.room, day: free.day }).code).toBe('budget_paused');
    expect(at({ ...all, room: free.room, day: free.day, appDay: free.appDay }).code).toBe('step_limit');
  });
  it('a block is a code and a line, nothing else', () => {
    expect(Object.keys(at({ day: { full: true } }))).toEqual(['code', 'message']);
  });
});

describe('the tab on a bare store', () => {
  const seedOf = (docs = {}) => { const env = makeSrFirestore(docs); const masked = makeMaskedDb(env.db); return { env, masked }; };
  it('before the notice: the day\'s count alone, one document read, capped at the day\'s two', async () => {
    const { masked } = seedOf({ 'sharedResearchQuota/u2': { etDate: TODAY, investigationsOpened: 3, framingsRun: 0, stepCalls: 4 } });
    expect(await readTabDay(masked.db, { uid: 'u2', nowMs: NOW_MS })).toEqual({ usedToday: 2, perDay: 2 });
    expect(masked.costs.map((c) => [c.kind, c.path])).toEqual([['get', 'sharedResearchQuota/u2']]);
    // yesterday's count is not today's
    const old = seedOf({ 'sharedResearchQuota/u2': { etDate: '2026-12-22', investigationsOpened: 2 } });
    expect(await readTabDay(old.masked.db, { uid: 'u2', nowMs: NOW_MS })).toEqual({ usedToday: 0, perDay: 2 });
    expect(await readTabDay(seedOf().masked.db, { uid: 'u2', nowMs: NOW_MS })).toEqual({ usedToday: 0, perDay: 2 });
  });
  // The store answers when a read is SENT. Only "this query needs an index" (code 9) is read around; any other refusal
  // of a query is the tab's failure, and no fallback read is made for it.
  it.each([[7], [14], [undefined]])('a query the store refuses with code %s (denied, unavailable, or no code at all) is not swallowed, and no fallback read follows', async (code) => {
    const { masked } = seedOf();
    const boom = Object.assign(new Error('test: refused'), code === undefined ? {} : { code });
    masked.fails.set('sharedResearchSessions', boom);
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS })).rejects.toBe(boom);
    const lines = said.mock.calls.length;
    said.mockRestore();
    expect(lines).toBe(0);
    expect(masked.costs.filter((c) => c.path === 'sharedResearchSessions')).toEqual([]);
  });
  it('a store with no index for a query: each of the three is read by owner alone, with its fields, and says so once', async () => {
    const { masked } = seedOf();
    for (const field of ['planRow.day', 'run.day', 'run.open']) masked.needsIndex.add(field);
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const out = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const lines = said.mock.calls.map((c) => c.join(' '));
    said.mockRestore();
    expect([out.rows, out.run, out.blocked]).toEqual([[], null, null]);
    expect(lines.map((l) => l.match(/an index on ([\w.]+)/)?.[1]).sort()).toEqual(['planRow.day', 'run.day', 'run.open']);
    const sessions = masked.costs.filter((c) => c.path === 'sharedResearchSessions');
    expect(sessions).toHaveLength(3);
    for (const c of sessions) expect(c.fields).not.toBeNull();
  });
  it('the month that cannot be read is a pause, never an error: the tab still answers, and nothing is left unhandled', async () => {
    const { masked } = seedOf();
    // the ledger is down the way a store is: its reads fail when they are sent
    const down = new Error('test: the ledger is down');
    masked.fails.set('playerSpend', down);
    masked.fails.set('playerSpendConfig', down);
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const out = await readPlansTab(masked.db, { uid: 'u1', nowMs: NOW_MS });
    const lines = warned.mock.calls.map((c) => c.join(' '));
    warned.mockRestore();
    expect(out.blocked).toEqual({ code: 'research_paused', message: TAB_PAUSED });
    expect(out.rows).toEqual([]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain('u1');
  });
});

describe('the nightly prices\' one door (source.js)', () => {
  const factsOf = (session, symbol, swing = 0.02) => ({ session, symbol, facts: { swing: { ok: true, value: swing }, swingRank: { ok: true, value: 40, of: 498 } } });
  it.each([
    ['2026-12-23', ['2026-12-22', '2026-12-21'], 'a Wednesday: Tuesday, then Monday'],
    ['2026-12-21', ['2026-12-18', '2026-12-17'], 'a Monday: Friday, then Thursday'],
    ['2026-12-20', ['2026-12-18', '2026-12-17'], 'a Sunday: Friday, then Thursday'],
    ['2026-12-28', ['2026-12-24', '2026-12-23'], 'the Monday after Christmas: Thursday, then Wednesday (Friday the 25th is closed)'],
  ])('on %s the last stored night is one of %j (%s)', (today, nights) => {
    expect(riskNightsOf(today)).toEqual(nights);
  });
  it('the newer night when it is stored; else the one before it; two reads at most', async () => {
    const both = makeMaskedDb(makeSrFirestore({ 'dailyRiskFacts/2026-12-22_ETN': factsOf('2026-12-22', 'ETN', 0.03), 'dailyRiskFacts/2026-12-21_ETN': factsOf('2026-12-21', 'ETN', 0.01) }).db);
    expect(await readRiskNight(both.db, { symbol: 'ETN', todayEt: TODAY })).toEqual({ night: '2026-12-22', facts: factsOf('2026-12-22', 'ETN', 0.03).facts });
    expect(both.costs.map((c) => c.path)).toEqual(['dailyRiskFacts/2026-12-22_ETN']);
    const older = makeMaskedDb(makeSrFirestore({ 'dailyRiskFacts/2026-12-21_ETN': factsOf('2026-12-21', 'ETN', 0.01) }).db);
    expect(await readRiskNight(older.db, { symbol: 'ETN', todayEt: TODAY })).toMatchObject({ night: '2026-12-21' });
    expect(older.costs.map((c) => c.path)).toEqual(['dailyRiskFacts/2026-12-22_ETN', 'dailyRiskFacts/2026-12-21_ETN']);
  });
  it('a stock the nightly job keeps no prices for: no night, `not_stored`, after two reads', async () => {
    const none = makeMaskedDb(makeSrFirestore({ 'dailyRiskFacts/2026-12-22_GEV': factsOf('2026-12-22', 'GEV'), 'dailyRiskFacts/2026-12-18_ETN': factsOf('2026-12-18', 'ETN') }).db);
    expect(await readRiskNight(none.db, { symbol: 'ETN', todayEt: TODAY })).toEqual({ night: null, reason: 'not_stored' });
    expect(none.costs).toHaveLength(2);
  });
  it('a document that is not that night\'s facts for that stock is passed over', async () => {
    const wrong = makeMaskedDb(makeSrFirestore({
      'dailyRiskFacts/2026-12-22_ETN': factsOf('2026-12-22', 'GEV'), 'dailyRiskFacts/2026-12-21_ETN': { session: '2026-12-21', symbol: 'ETN', facts: null },
    }).db);
    expect(await readRiskNight(wrong.db, { symbol: 'ETN', todayEt: TODAY })).toEqual({ night: null, reason: 'not_stored' });
    // the right stock under another night's name: its facts are another night's, so it is passed over too
    const otherNight = makeMaskedDb(makeSrFirestore({ 'dailyRiskFacts/2026-12-22_ETN': factsOf('2026-12-18', 'ETN'), 'dailyRiskFacts/2026-12-21_ETN': factsOf('2026-12-21', 'ETN', 0.01) }).db);
    expect(await readRiskNight(otherNight.db, { symbol: 'ETN', todayEt: TODAY })).toEqual({ night: '2026-12-21', facts: factsOf('2026-12-21', 'ETN', 0.01).facts });
  });
  it('a store that throws: no night, `read_failed`, one line in the log with the error\'s code and never its message; it never throws', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const coded = Object.assign(new Error('test: down at dailyRiskFacts/2026-12-22_ETN'), { code: 14 });
    const out = await readRiskNight({ collection: () => { throw coded; } }, { symbol: 'ETN', todayEt: TODAY });
    const named = await readRiskNight({ collection: () => { throw new TypeError('test: no such path dailyRiskFacts/2026-12-22_ETN'); } }, { symbol: 'ETN', todayEt: TODAY });
    const bare = await readRiskNight({ collection: () => { throw 'test: a string ETN'; } }, { symbol: 'ETN', todayEt: TODAY });
    const lines = warned.mock.calls.map((c) => c.join(' '));
    warned.mockRestore();
    expect([out, named, bare]).toEqual([{ night: null, reason: 'read_failed' }, { night: null, reason: 'read_failed' }, { night: null, reason: 'read_failed' }]);
    expect(lines).toHaveLength(3);
    expect(lines.map((l) => l.match(/\(([^)]*)\)$/)?.[1])).toEqual(['code 14', 'TypeError', 'unknown']);
    // a store's message can carry the path, which names the stock: none of it is in the log
    for (const l of lines) { expect(l).not.toContain('ETN'); expect(l).not.toContain('dailyRiskFacts'); expect(l).not.toContain('test:'); }
  });
  // It is read between the form's last paid turn and the save of that step: a read that hangs must not hold the save.
  it('a read that does not answer within the deadline: no night, `read_slow`, one line in the log; the step goes on', async () => {
    expect(RISK_READ_DEADLINE_MS).toBe(1500);
    vi.useFakeTimers();
    try {
      const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const hung = { collection: () => ({ doc: () => ({ get: () => new Promise(() => {}) }) }) };
      const pending = readRiskNight(hung, { symbol: 'ETN', todayEt: TODAY });
      let settled = null;
      pending.then((v) => { settled = v; });
      await vi.advanceTimersByTimeAsync(RISK_READ_DEADLINE_MS - 1);
      expect(settled).toBeNull();
      await vi.advanceTimersByTimeAsync(1);
      const lines = warned.mock.calls.map((c) => c.join(' '));
      warned.mockRestore();
      expect(await pending).toEqual({ night: null, reason: 'read_slow' });
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain('1500 ms');
      expect(lines[0]).not.toContain('ETN');
    } finally {
      vi.useRealTimers();
    }
  });
  it('a read that answers in time leaves no timer behind', async () => {
    vi.useFakeTimers();
    try {
      const db = makeMaskedDb(makeSrFirestore({ 'dailyRiskFacts/2026-12-22_ETN': factsOf('2026-12-22', 'ETN') }).db).db;
      expect(await readRiskNight(db, { symbol: 'ETN', todayEt: TODAY })).toMatchObject({ night: '2026-12-22' });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
  it('it only reads: the door names no write', () => {
    const src = readFileSync(fileURLToPath(new URL('./source.js', import.meta.url)), 'utf8');
    const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code).not.toMatch(/\.set\(|\.update\(|\.create\(|\.delete\(|runTransaction|batch\(/);
    expect([...code.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['../dailyBars/factsReader.js', '../marketSchedule.js']);
  });
});
