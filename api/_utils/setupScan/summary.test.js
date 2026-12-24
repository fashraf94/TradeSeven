// api/_utils/setupScan/summary.test.js
//
// Beta task 5.2, session 3 — THE COUNTS, THE SERIES' RULES AND THE LIST OF FAMILIES, pure. A summary counts the night and
// not the run, names no stock, and its numbers are the ones a reader counts by hand from the rows and cases.

import { describe, it, expect } from 'vitest';
import { FAMILY } from './constants.js';
import { CT1 } from './ct1.js';
import { DV1 } from './dv1.js';
import { CT1_FIRST_NIGHT, DV1_FIRST_NIGHT, FAMILIES, casesFrom, TF1_FIRST_NIGHT } from './families.js';
import { planNight } from './night.js';
import { ROW_FACTS, scanVersions } from './row.js';
import { lookbackFrom } from './rows.js';
import { scheduleOf } from './schedule.js';
import { familyOf, morningOf, nightIdOf, reconstructionOf, rowIdOf, STUCK_MORNINGS, waitingAfter } from './series.js';
import { sessionOf, sessionsBack } from './source.js';
import { ENTRY_NEAR_STOP, entryNearStop, summaryOf, waitingSummaryOf, waitsOf } from './summary.js';
import { notStorable } from './__fixtures__/scanBars.js';
import { run, worldTo } from './__fixtures__/scanRun.js';
import { morningAfter, NIGHTS, S, STOCKS } from './__fixtures__/scanWorld.js';

const byId = (list) => new Map(list.map((x) => [x.id, x]));
const row = (id, answer, more = {}) => ({ id, answer, pattern: null, why: null, reconstruction: false, ...more });
const kase = (id, signalSession, more = {}) => ({ id, symbol: 'AAPL', signalSession, followed: null, notFollowedWhy: null, fillCheck: null, ending: null, levels: { stop: 96.75 }, ...more });
const checked = (session, result, price = 100) => ({ followed: result === 'passed', fillCheck: { session, result, price } });
const MORNING = '2026-12-22T11:35:00.000Z';
const nothing = { refused: [], fillChecks: [], endings: [], notHanded: [] };
const of = (held, plan = nothing, over = {}) => summaryOf({ family: 'tf1', night: S, versions: { v: 1 }, at: MORNING, held, plan, listed: new Set(['AAPL', 'MSFT']), alreadyHeld: { rows: 0, cases: 0, fillChecks: 0, endings: 0 }, took: { readMs: 3, planMs: 5, writeMs: 7 }, ...over });

describe('a finished night\'s summary', () => {
  it('every count by hand: the rows by answer, pattern and reason; the cases made; the checks and endings of the night only', () => {
    const rows = byId([row('1', 'setup', { pattern: 'breakout' }), row('2', 'setup', { pattern: 'pullback_resume' }), row('3', 'setup', { pattern: 'pullback_resume' }), row('4', 'nothing_yet'), row('5', 'not_judged', { why: 'missing_bar' }), row('6', 'not_judged', { why: 'not_trusted' })]);
    const cases = byId([
      kase('a', S), kase('b', S), kase('c', '2026-12-18', checked(S, 'passed')), kase('d', '2026-12-18', checked(S, 'failed')), kase('e', '2026-12-18', checked(S, 'not_judged')),
      kase('f', '2026-12-10', { ...checked('2026-12-11', 'passed'), ending: { kind: 'stop', session: '2026-12-18', sale: { session: S } } }),
      kase('g', '2026-12-10', { ...checked('2026-12-11', 'passed'), ending: { kind: 'broken', session: S, sale: null } }),
      kase('h', '2026-12-10', { ...checked('2026-12-11', 'passed'), ending: { kind: 'stop', session: '2026-12-17', sale: { session: '2026-12-18' } } }), // another night's
      kase('i', '2026-11-02', { ...checked('2026-11-03', 'passed'), ending: { kind: 'time_limit', session: '2026-11-17', sale: { session: '2026-11-18' } } }), // late, added by this run
    ]);
    const plan = { ...nothing, endings: [{ id: 'i' }], refused: [{ id: 'x', why: 'fund_not_handed' }, { id: 'y', why: 'dates_not_its_schedule' }, { id: 'z', why: 'fund_not_handed' }], notHanded: ['a'] };
    expect(of({ rows, cases }, plan)).toEqual({
      schemaVersion: 1, family: 'tf1', night: S, status: 'finished', versions: { v: 1 }, at: MORNING, waitingFor: null, reconstruction: false,
      stocks: { handed: 2, listed: 2, leftTheList: 0 },
      rows: { total: 6, setup: 3, nothing_yet: 1, not_judged: 2 }, setupsByPattern: { breakout: 1, pullback_resume: 2 }, notJudgedByReason: { missing_bar: 1, not_trusted: 1 },
      casesMade: 2, fillChecks: { total: 3, failed: 1, not_judged: 1, passed: 1 }, entriesNearStop: 0, endings: { total: 3, broken: 1, stop: 1, time_limit: 1 },
      refusedByReason: { dates_not_its_schedule: 1, fund_not_handed: 2 }, notHanded: 1, alreadyHeld: { rows: 0, cases: 0, fillChecks: 0, endings: 0 }, took: { readMs: 3, planMs: 5, writeMs: 7 },
    });
  });
  it('the stocks that left the list: each with something unfinished when the night began, once, whether or not the night ended it', () => {
    const gone = (id, symbol, more) => kase(id, '2026-12-10', { symbol, ...checked('2026-12-11', 'passed'), ...more });
    const list = [
      gone('open', 'ZZ1'), gone('and another of it', 'ZZ1'),
      gone('ended tonight', 'ZZ2', { ending: { kind: 'stop', session: '2026-12-18', sale: { session: S } } }),
      kase('its entry failed tonight', '2026-12-18', { symbol: 'ZZ3', ...checked(S, 'failed') }),
      kase('made tonight from a row kept before', S, { symbol: 'ZZ4' }),
      gone('ended before', 'ZZ5', { ending: { kind: 'stop', session: '2026-12-17', sale: { session: '2026-12-18' } } }),
      kase('never followed', '2026-12-10', { symbol: 'ZZ6', followed: false }),
      gone('open, but not handed in', 'ZZ7'), gone('listed', 'MSFT'),
    ];
    const rows = byId([row('its row only', 'setup', { symbol: 'ZZ8' })]);
    expect(of({ rows, cases: byId(list) }, { ...nothing, notHanded: ['open, but not handed in', 'its row only'] }).stocks).toEqual({ handed: 6, listed: 2, leftTheList: 4 });
  });
  it('a night is late by the morning it was finished on, whatever its rows say of themselves', () => {
    const held = { rows: byId([row('1', 'nothing_yet')]), cases: new Map() };
    expect(['2026-12-22T23:59:00.000Z', '2026-12-23T11:35:00.000Z'].map((at) => of(held, nothing, { at }).reconstruction)).toEqual([false, true]);
  });
  it('an entry almost on its stop (ruling 12): counted within half a percent of the stop, only when the entry passed', () => {
    const at = (price, stop = 200) => ({ levels: { stop }, fillCheck: { price } });
    expect(ENTRY_NEAR_STOP).toBe(0.005);
    expect([at(200.01), at(201), at(201.01), at(210)].map(entryNearStop)).toEqual([true, true, false, false]);
    expect(entryNearStop(at(68.62, 68.61))).toBe(true); // a hundredth of a cent and a cent above are the same to it
    // exactly on the line, in cents, at any price: counted, though most of these divide to a hair above it; a cent more is not
    const stops = Array.from({ length: 5000 }, (_, i) => 200 * (i + 1));
    expect(stops.filter((c) => !entryNearStop(at((c + c / 200) / 100, c / 100)))).toEqual([]);
    expect(stops.filter((c) => entryNearStop(at((c + c / 200 + 1) / 100, c / 100)))).toEqual([]);
    const cases = byId([kase('a', '2026-12-18', { ...checked(S, 'passed', 96.9) }), kase('b', '2026-12-18', { ...checked(S, 'failed', 96.7) }), kase('c', '2026-12-18', checked(S, 'passed', 100))]);
    expect(of({ rows: new Map(), cases })).toMatchObject({ entriesNearStop: 1, fillChecks: { total: 3, passed: 2, failed: 1 } });
  });
  it('counts only: no stock is named anywhere in what a night, or a waiting one, stores', async () => {
    const db = worldTo(NIGHTS[3]);
    await run(db, morningAfter(NIGHTS[4])); // four nights finished, the fifth waiting
    const all = [...Object.values(db.all('setupScanNights')), ...Object.values(db.all('setupScanState'))];
    expect(all.map((d) => d.status)).toEqual(['finished', 'finished', 'finished', 'finished', 'waiting', undefined]);
    expect(STOCKS.filter((s) => new RegExp(`\\b${s}\\b`).test(JSON.stringify(all)))).toEqual([]);
    expect(notStorable(all)).toEqual([]);
  });
});

describe('what a waiting night says', () => {
  const nights = new Map([['2026-12-17', { status: 'complete' }], ['2026-12-18', { status: 'partial' }], [S, null]]);
  it('each night by what it lacks, and the facts apart; nothing when it waits for nothing', () => {
    expect(waitsOf({ waitingFor: ['2026-12-17', '2026-12-18', S], waitingForFacts: true }, nights)).toEqual({ nightsNotComplete: ['2026-12-18', S], splitAnswersMissing: ['2026-12-17'], facts: true });
    expect(waitsOf({ waitingFor: [], waitingForFacts: true }, nights)).toEqual({ nightsNotComplete: [], splitAnswersMissing: [], facts: true });
    expect(waitsOf({ waitingFor: [], waitingForFacts: false }, nights)).toBe(null);
  });
  it('its summary carries since when and on how many mornings', () => {
    const waiting = { night: S, since: 'A', mornings: 4, lastMorning: 'B' };
    expect(waitingSummaryOf({ family: 'tf1', night: S, versions: 1, at: 'T', waits: { facts: true }, waiting })).toEqual({ schemaVersion: 1, family: 'tf1', night: S, status: 'waiting', versions: 1, at: 'T', waitingFor: { facts: true, since: 'A', mornings: 4 } });
  });
});

describe('the series\' rules', () => {
  it('late is any day after the first scheduled morning, which is the next calendar day', () => {
    const of1 = (night, at) => reconstructionOf(night, at);
    expect([of1(S, '2026-12-22T11:35:00Z'), of1(S, '2026-12-22T23:59:59Z'), of1(S, '2026-12-23T00:00:00Z')]).toEqual([false, false, true]);
    expect([of1('2026-12-31', '2027-01-01T12:35:00Z'), of1('2027-01-08', '2027-01-09T11:35:00Z'), of1('2027-01-08', '2027-01-12T11:35:00Z')]).toEqual([false, false, true]);
  });
  it('mornings are counted by the day, two runs of one morning once; another night starts again', () => {
    const go = (before, night, at) => waitingAfter(before, { night, at });
    let w = go(null, S, '2026-12-22T11:35:00.000Z');
    expect(w).toEqual({ night: S, since: '2026-12-22T11:35:00.000Z', mornings: 1, lastMorning: '2026-12-22' });
    w = go(w, S, '2026-12-22T12:35:00.000Z');
    expect(w.mornings).toBe(1);
    w = go(w, S, '2026-12-26T11:35:00.000Z');
    expect(w).toEqual({ night: S, since: '2026-12-22T11:35:00.000Z', mornings: 2, lastMorning: '2026-12-26' });
    expect(go(w, NIGHTS[1], '2026-12-29T11:35:00.000Z')).toMatchObject({ night: NIGHTS[1], since: '2026-12-29T11:35:00.000Z', mornings: 1 });
    expect([STUCK_MORNINGS, morningOf('2026-12-22T23:59:59.999Z')]).toEqual([3, '2026-12-22']);
  });
  it('an id says its family by its last part, whatever the symbol holds', () => {
    for (const symbol of ['AAPL', 'BRK-B', 'BF.B', 'A_B']) expect(familyOf(rowIdOf(S, symbol, 'tf1'))).toBe('tf1');
    expect(familyOf(nightIdOf(S, 'tf1'))).toBe('tf1');
  });
});

describe('the list of families', () => {
  it('holds `tf1` first, whole: its floor is the first live night, its outcomes are followed, and its plan is night.js\'s', () => {
    const { calendarReaches: _c, ...tf1 } = FAMILIES[0];
    expect(tf1).toEqual({ family: 'tf1', firstNight: '2026-12-21', outcomes: true, facts: ROW_FACTS, barsFrom: lookbackFrom, casesFrom, plan: planNight, versions: scanVersions });
    expect([FAMILY, TF1_FIRST_NIGHT, sessionOf(TF1_FIRST_NIGHT).isTradingDay]).toEqual(['tf1', S, true]);
  });
  it('and `dv1` second (session 4), from the same first night, followed the same way: the same entry but for its name, its plan and its versions', () => {
    expect(FAMILIES.map((f) => f.family)).toEqual(['tf1', 'dv1', 'ct1']);
    const { family, plan, calendarReaches: _c, versions, ...rest } = FAMILIES[1];
    expect([family, rest]).toEqual(['dv1', { firstNight: DV1_FIRST_NIGHT, outcomes: true, facts: ROW_FACTS, barsFrom: lookbackFrom, casesFrom }]);
    expect([DV1_FIRST_NIGHT, versions(), typeof plan]).toEqual([S, DV1.versions(), 'function']);
  });
  it('and `ct1` third (session 5), the same again: the same entry but for its name, its plan and its versions', () => {
    const { family, plan, calendarReaches: _c, versions, ...rest } = FAMILIES[2];
    expect([family, rest]).toEqual(['ct1', { firstNight: CT1_FIRST_NIGHT, outcomes: true, facts: ROW_FACTS, barsFrom: lookbackFrom, casesFrom }]);
    expect([CT1_FIRST_NIGHT, versions(), typeof plan]).toEqual([S, CT1.versions(), 'function']);
    // each family's rows and cases are made by its own versions: no two share a rule set or a levels rule
    const made = FAMILIES.map((f) => f.versions());
    expect([new Set(made.map((v) => v.ruleSet.setupVersion)).size, new Set(made.map((v) => v.levelsRule)).size]).toEqual([3, 3]);
  });
  it('each is frozen, and none plans a night the calendar cannot follow a setup from', () => {
    expect([Object.isFrozen(FAMILIES), FAMILIES.every((f) => Object.isFrozen(f))]).toEqual([true, true]);
    for (const f of FAMILIES) expect([f.calendarReaches('2027-12-14'), f.calendarReaches('2027-12-15')]).toEqual([true, false]);
  });
  it('no family\'s name holds an underscore, and each is there once (a name is the id\'s last part)', () => {
    expect(FAMILIES.filter((f) => !/^[a-z0-9]+$/.test(f.family))).toEqual([]);
    expect(new Set(FAMILIES.map((f) => f.family)).size).toBe(FAMILIES.length);
  });
  it('the cases read by date reach the one whose sale is due tonight, and no further: twelve sessions', () => {
    for (const night of [S, '2027-01-11', '2026-11-30']) {
      const from = casesFrom(night);
      expect([from, scheduleOf(from).saleSessionIfDue]).toEqual([sessionsBack(night, 13).at(-1), night]);
    }
    expect(() => casesFrom('2027-12-15')).not.toThrow(); // past the calendar's reach: the night is not planned, and this does not break first
  });
});
