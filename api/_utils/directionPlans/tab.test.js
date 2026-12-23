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
import { TAB_DAYS, ROW_FIELDS, RUN_FIELDS, PLAN_FIELDS, daysBack, dayStandingOf, blockedOf, readTabDay, readPlansTab } from './tab.js';
import { riskNightsOf, readRiskNight } from './source.js';
import { RUN_DAY_USED, RUN_MONTH_START, TAB_PAUSED, TAB_PAUSED_TODAY } from './lines.js';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from './__fixtures__/maskedFirestore.js';
import { FORM_PER_DAY, FORM_GIVE_BACK_MAX, FORM_STEP_CALLS_PER_DAY, GLOBAL_STEP_CALLS_FACTOR } from '../../../src/constants/sharedResearch.js';

const NOW_MS = Date.parse('2026-12-23T15:00:00.000Z');
const TODAY = '2026-12-23';

describe('the days a row or a run can still be on the tab', () => {
  it('today and the seven Eastern days before it, newest first', () => {
    expect(TAB_DAYS).toBe(8);
    expect(daysBack(TODAY, TAB_DAYS)).toEqual(['2026-12-23', '2026-12-22', '2026-12-21', '2026-12-20', '2026-12-19', '2026-12-18', '2026-12-17', '2026-12-16']);
  });
  it('across a month, a year and the day the clocks change', () => {
    expect(daysBack('2027-01-02', 4)).toEqual(['2027-01-02', '2027-01-01', '2026-12-31', '2026-12-30']);
    expect(daysBack('2027-03-15', 3)).toEqual(['2027-03-15', '2027-03-14', '2027-03-13']);
    expect(daysBack('2026-11-02', 3)).toEqual(['2026-11-02', '2026-11-01', '2026-10-31']);
  });
  it('a row finished at any moment of the eighth day back is still inside the window the store is asked for', () => {
    // a row is kept for seven times 24 hours, so it can leave no earlier than the same clock time seven days later:
    // its Eastern finish day is at most seven days before today's
    const days = daysBack(TODAY, TAB_DAYS);
    expect(days.at(-1)).toBe('2026-12-16');
    expect(days).toHaveLength(8);
  });
});

describe('what the tab asks the store for', () => {
  it('a row\'s own fields, a run\'s, a plan\'s light ones: never the searches, the findings or the plan\'s copy of its research', () => {
    expect(ROW_FIELDS).toEqual(['sessionId', 'userId', 'status', 'shape', 'planRow']);
    expect(RUN_FIELDS).toEqual(['sessionId', 'userId', 'status', 'shape', 'entry', 'form', 'run', 'lastStep', 'createdAt', 'updatedAt']);
    expect(PLAN_FIELDS).toEqual(['schema', 'planId', 'userId', 'rev', 'status', 'ended', 'choice', 'health', 'story', 'createdAt', 'updatedAt']);
    for (const list of [ROW_FIELDS, RUN_FIELDS, PLAN_FIELDS]) for (const heavy of ['exchanges', 'research', 'known', 'findings']) expect(list).not.toContain(heavy);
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
  it('a query the store refuses for any reason but a missing index is not swallowed', async () => {
    const { masked } = seedOf();
    const boom = Object.assign(new Error('test: denied'), { code: 7 });
    const db = { ...masked.db, collection: (name) => { if (name === 'sharedResearchSessions') throw boom; return masked.db.collection(name); } };
    await expect(readPlansTab(db, { uid: 'u1', nowMs: NOW_MS })).rejects.toBe(boom);
  });
  it('the month that cannot be read is a pause, never an error: the tab still answers', async () => {
    const { masked } = seedOf();
    const db = { ...masked.db, collection: (name) => { if (name.startsWith('playerSpend')) throw new Error('test: the ledger is down'); return masked.db.collection(name); } };
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const out = await readPlansTab(db, { uid: 'u1', nowMs: NOW_MS });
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
  });
  it('a store that throws: no night, `read_failed`, one line in the log; it never throws', async () => {
    const warned = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const out = await readRiskNight({ collection: () => { throw new Error('test: down'); } }, { symbol: 'ETN', todayEt: TODAY });
    const calls = warned.mock.calls.length;
    warned.mockRestore();
    expect(out).toEqual({ night: null, reason: 'read_failed' });
    expect(calls).toBe(1);
  });
  it('it only reads: the door names no write', () => {
    const src = readFileSync(fileURLToPath(new URL('./source.js', import.meta.url)), 'utf8');
    const code = src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    expect(code).not.toMatch(/\.set\(|\.update\(|\.create\(|\.delete\(|runTransaction|batch\(/);
    expect([...code.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['../dailyBars/factsReader.js', '../marketSchedule.js']);
  });
});
