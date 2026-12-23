// api/_utils/planWakes/model.test.js
//
// Beta task 3.1, session 1: the wakes' ids, codes and sessions (model.js), and the boundaries every module of
// planWakes/ keeps (no clock, no store, no network, no event record, no gate, no form constants in the interval table).

import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importSpecifiersOf, opaqueImportsOf, stripComments } from '../filmRoom/__fixtures__/jsSource.js';
import {
  wakeIdOf, isIsoDay, isSessionDay, dueSessionOf, sessionBefore, sessionAheadOf, nightRefusalOf, nightCloseIsoOf,
  PLAN_WAKE_RULE_VERSION, PLAN_WAKE_SCHEMA_ID, WAKE_REASONS, RESERVED_WAKE_REASONS, NOT_JUDGED_CODES, WAKE_STATES,
  NOT_WOKEN_CODES, WITHDRAWN_CODES, NIGHT_REFUSAL_CODES, latestNightOf, runLeftFor, RUN_SCHEDULE,
} from './model.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sha = (parts) => createHash('sha256').update(JSON.stringify(parts), 'utf8').digest('hex');

describe('the names (the go\'s accepted names, R-10, R-12)', () => {
  it('the rule version, the schema, the reasons, the states', () => {
    expect(PLAN_WAKE_RULE_VERSION).toBe('plan-wake/2');
    expect(PLAN_WAKE_SCHEMA_ID).toBe('fantasytrades.planWake/1');
    expect(WAKE_REASONS).toEqual(['check_date', 'earnings_own', 'earnings_peer', 'request', 'unusual_move']);
    // rule version 2 lifted `unusual_move`: nothing is reserved any more
    expect(RESERVED_WAKE_REASONS).toEqual([]);
    expect(WAKE_STATES).toEqual(['scheduled', 'open', 'closed', 'withdrawn', 'not_judged']);
    expect(NOT_JUDGED_CODES).toEqual(['check_date_unreadable', 'check_date_outside_calendar', 'check_date_not_moved', 'peers_unreadable', 'plan_status_unreadable']);
    expect(NOT_WOKEN_CODES).toEqual(['not_due', 'not_admitted']);
    expect(WITHDRAWN_CODES).toEqual(['date_moved', 'date_gone', 'peer_left_out', 'checked_since', 'past_catch_up', 'plan_ended', 'earnings_already_checked', 'earnings_rewake_spent']);
    expect(NIGHT_REFUSAL_CODES).toEqual(['night_unreadable', 'calendar_missing', 'night_not_a_session', 'peer_map_unreadable']);
  });
});

describe('wakeIdOf (rule 8: derived, never minted)', () => {
  it('a SHA-256 of the schema, the plan, the reason and the key\'s parts, in a fixed order', () => {
    expect(wakeIdOf({ planId: 'p1', reason: 'check_date', key: { date: '2026-12-15' } })).toBe(sha([PLAN_WAKE_SCHEMA_ID, 'p1', 'check_date', '2026-12-15']));
    expect(wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { date: '2026-12-17', symbol: 'BBB' } })).toBe(sha([PLAN_WAKE_SCHEMA_ID, 'p1', 'earnings_peer', 'BBB', '2026-12-17']));
    expect(wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r-1', session: '2026-12-15' } })).toBe(sha([PLAN_WAKE_SCHEMA_ID, 'p1', 'request', 'r-1', '2026-12-15']));
    // the request's session is part of its key (C-9): the same id on another session is another wake; no session, refused
    expect(wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r-1', session: '2026-12-16' } })).not.toBe(wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r-1', session: '2026-12-15' } }));
    expect(() => wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r-1' } })).toThrow();
    expect(() => wakeIdOf({ planId: 'p1', reason: 'request', key: { requestId: 'r-1', session: 'today' } })).toThrow();
    expect(wakeIdOf({ planId: 'p1', reason: 'not_judged', key: { code: 'peers_unreadable' } })).toBe(sha([PLAN_WAKE_SCHEMA_ID, 'p1', 'not_judged', 'peers_unreadable']));
  });
  it('one key, one id: the same input gives the same id; another plan, reason or key, another id', () => {
    const ids = [
      wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' } }),
      wakeIdOf({ planId: 'p1', reason: 'earnings_peer', key: { symbol: 'AAA', date: '2026-12-17' } }),
      wakeIdOf({ planId: 'p2', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' } }),
      wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-18' } }),
      wakeIdOf({ planId: 'p1', reason: 'check_date', key: { date: '2026-12-17' } }),
    ];
    expect(new Set(ids).size).toBe(ids.length);
    expect(wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-17' } })).toBe(ids[0]);
  });
  it('a move\'s wake (rule version 2): keyed by the stock and the night, one id a plan a night, none of an earnings wake\'s', () => {
    const id = wakeIdOf({ planId: 'p1', reason: 'unusual_move', key: { symbol: 'AAA', date: '2026-12-15' } });
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    expect(wakeIdOf({ planId: 'p1', reason: 'unusual_move', key: { date: '2026-12-15', symbol: 'AAA' } })).toBe(id);
    const others = [
      wakeIdOf({ planId: 'p1', reason: 'unusual_move', key: { symbol: 'AAA', date: '2026-12-16' } }),
      wakeIdOf({ planId: 'p2', reason: 'unusual_move', key: { symbol: 'AAA', date: '2026-12-15' } }),
      wakeIdOf({ planId: 'p1', reason: 'unusual_move', key: { symbol: 'BBB', date: '2026-12-15' } }),
      wakeIdOf({ planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA', date: '2026-12-15' } }),
    ];
    expect(new Set([id, ...others]).size).toBe(5);
    for (const key of [{ date: '2026-12-15' }, { symbol: 'AAA' }, { symbol: '', date: '2026-12-15' }, { symbol: 'AAA', date: 'today' }, { symbol: 'AAA', date: '2026-12-15', extra: 1 }]) {
      expect(() => wakeIdOf({ planId: 'p1', reason: 'unusual_move', key }), JSON.stringify(key)).toThrow(/does not fit/);
    }
  });
  it('refuses an unknown reason, a missing plan, and a key that does not fit its reason', () => {
    for (const bad of [
      { planId: 'p1', reason: 'bogus', key: { date: '2026-12-15' } },
      { planId: '', reason: 'check_date', key: { date: '2026-12-15' } },
      { planId: 'p1', reason: 'check_date', key: { date: '2026-12-15', extra: 1 } },
      { planId: 'p1', reason: 'check_date', key: { date: '2026-02-30' } },
      { planId: 'p1', reason: 'earnings_own', key: { symbol: 'AAA' } },
      { planId: 'p1', reason: 'earnings_own', key: { symbol: ' ', date: '2026-12-15' } },
      { planId: 'p1', reason: 'request', key: {} },
      { planId: 'p1', reason: 'not_judged', key: { code: 'not_due' } },
      { planId: 'p1', reason: 'check_date', key: ['2026-12-15'] },
    ]) expect(() => wakeIdOf(bad), JSON.stringify(bad)).toThrow(TypeError);
  });
});

describe('the sessions (the calendar of record)', () => {
  it('isIsoDay: real calendar days only', () => {
    expect(isIsoDay('2026-12-15')).toBe(true);
    for (const d of ['2026-02-30', '2026-13-01', '12/15/2026', '', null, 20261215]) expect(isIsoDay(d)).toBe(false);
  });
  it('a date falls due on its own session, else the next one; null off the calendar', () => {
    expect(isSessionDay('2026-12-15')).toBe(true);
    expect(isSessionDay('2026-12-25')).toBe(false);
    expect(isSessionDay('2028-03-01')).toBe(null);
    expect(dueSessionOf('2026-12-15')).toBe('2026-12-15');
    expect(dueSessionOf('2026-11-26')).toBe('2026-11-27'); // Thanksgiving: the half day after
    expect(dueSessionOf('2026-12-26')).toBe('2026-12-28'); // a Saturday after Christmas
    expect(dueSessionOf('2028-03-01')).toBe(null);
  });
  it('sessionBefore walks back over holidays (counted by hand); null off the calendar', () => {
    expect(sessionBefore('2026-11-30', 2)).toBe('2026-11-25');
    expect(sessionBefore('2026-12-15', 63)).toBe('2026-09-16');
    expect(sessionBefore('2026-12-15', 64)).toBe('2026-09-15');
    expect(sessionBefore('2026-01-05', 3)).toBe(null);
    expect(sessionBefore('2026-12-15', 0)).toBe(null);
  });
  it('sessionAheadOf says how many sessions the calendar still holds', () => {
    expect(sessionAheadOf('2026-12-23', 3)).toEqual({ date: '2026-12-29', sessions: 3 });
    expect(sessionAheadOf('2027-12-28', 5)).toEqual({ date: '2027-12-31', sessions: 3 });
    expect(sessionAheadOf('2027-12-31', 5)).toEqual({ date: null, sessions: 0 });
  });
  it('a night must be a session the calendar holds (rule 7)', () => {
    expect(nightRefusalOf('2026-12-24')).toBe(null);
    expect(nightRefusalOf('2026-12-25')).toBe('night_not_a_session');
    expect(nightRefusalOf('2026-12-26')).toBe('night_not_a_session');
    expect(nightRefusalOf('2028-01-03')).toBe('calendar_missing');
    expect(nightRefusalOf('tonight')).toBe('night_unreadable');
  });
  it('the night\'s close as an exact time (R-14): 4 PM ET, 1 PM on a half day, in either season', () => {
    expect(nightCloseIsoOf('2026-12-15')).toBe('2026-12-15T21:00:00.000Z');
    expect(nightCloseIsoOf('2026-12-24')).toBe('2026-12-24T18:00:00.000Z');
    expect(nightCloseIsoOf('2026-07-15')).toBe('2026-07-15T20:00:00.000Z');
    expect(nightCloseIsoOf('2026-12-25')).toBe(null);
  });
});

describe('runLeftFor: will a scheduled run still decide this night (the refuter, V-2)', () => {
  const left = (night, iso) => runLeftFor(night, Date.parse(iso));
  it('an ordinary morning: after the first run yes, from the second on no', () => {
    expect(left('2026-12-15', '2026-12-16T11:45:03.000Z')).toBe(true);
    expect(left('2026-12-15', '2026-12-16T12:44:59.999Z')).toBe(true);
    expect(left('2026-12-15', '2026-12-16T12:45:00.000Z')).toBe(false);
    expect(left('2026-12-18', '2026-12-19T12:45:03.000Z')).toBe(false); // Friday's night, Saturday's last run: Tuesday decides Monday
  });
  it('a night before a holiday has a second morning: Christmas Eve, and the Friday before a Monday holiday', () => {
    expect(left('2026-12-24', '2026-12-25T12:45:03.000Z')).toBe(true);
    expect(left('2026-12-24', '2026-12-26T11:45:03.000Z')).toBe(true);
    expect(left('2026-12-24', '2026-12-26T12:45:03.000Z')).toBe(false);
    expect(left('2027-01-15', '2027-01-16T12:45:03.000Z')).toBe(true);
    expect(left('2027-01-15', '2027-01-19T12:45:03.000Z')).toBe(false);
  });
  it('every scheduled run of 2026-12-16 to 2027-12-15 answers what a list of all the runs says', () => {
    const runs = [];
    for (let t = Date.parse('2026-12-16T00:00:00.000Z'); t < Date.parse('2027-12-18T00:00:00.000Z'); t += 86_400_000) {
      if (new Date(t).getUTCDay() >= 2) for (const h of [11, 12]) runs.push({ at: t + h * 3_600_000 + 45 * 60_000 });
    }
    for (const r of runs) r.night = latestNightOf(r.at).night;
    const judged = runs.filter((r) => r.at < Date.parse('2027-12-15T00:00:00.000Z'));
    for (const r of judged) expect(runLeftFor(r.night, r.at + 3_000), new Date(r.at).toISOString()).toBe(runs.some((x) => x.at > r.at + 3_000 && x.night === r.night));
    expect(judged.length).toBeGreaterThan(500);
  });
  it('a night that is not the coming runs\', or no time: no', () => {
    expect(left('2026-12-14', '2026-12-16T11:45:03.000Z')).toBe(false);
    expect(runLeftFor('2026-12-15', NaN)).toBe(false);
    expect(Object.isFrozen(RUN_SCHEDULE) && Object.isFrozen(RUN_SCHEDULE.hours) && Object.isFrozen(RUN_SCHEDULE.days)).toBe(true);
  });
});

describe('the boundaries every planWakes module keeps', () => {
  // the pure ones; the server's modules (the store, the run, the reader, the request's write and the switch's gate) keep
  // their own row's terms, in planWakes.census.test.js
  const SERVER = ['gate.js', 'reader.js', 'requestStore.js', 'run.js', 'store.js'];
  const all = readdirSync(HERE).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js')).sort();
  const sources = all.filter((f) => !SERVER.includes(f));
  it('the seven pure modules (moves.js since rule version 2), the five server modules, and no other', () => {
    expect(sources).toEqual(['earnings.js', 'intervals.js', 'model.js', 'moves.js', 'peers.js', 'requests.js', 'rules.js']);
    expect(all.filter((f) => SERVER.includes(f))).toEqual(SERVER);
  });
  it.each(sources)('%s: no clock, no store, no network, no environment; imports only the calendar, the shared research helpers and its own modules', (file) => {
    // the house parser (filmRoom/__fixtures__/jsSource.js): an import or a word inside a comment or a string is not code
    const text = readFileSync(path.join(HERE, file), 'utf8');
    const code = stripComments(text, file);
    expect(opaqueImportsOf(text, file)).toEqual([]);
    expect(code).not.toMatch(/Date\.now\s*\(|new Date\(\s*\)|Math\.random|process\.env|fetch\s*\(|firebase|firestore|ideaEvents|setTimeout/i);
    const allowed = new Set([
      'node:crypto', '../../../src/utils/marketCalendar.js', '../sharedResearch/formSchedule.js',
      '../sharedResearch/session.js', '../idValidation.js',
      './model.js', './peers.js', './earnings.js', './requests.js',
      // rule version 2: the rules ask moves.js, and moves.js reads the "not trusted" list (data and one lookup, no imports)
      './moves.js', '../corporateActionsNotTrusted.js',
    ]);
    for (const spec of importSpecifiersOf(text, file)) expect(allowed.has(spec), `${file} imports ${spec}`).toBe(true);
  });
  it('the peer map is handed in, never read here: no module names the map, its record or its reader (the map\'s census, sharedResearch/peerMap.test.js)', () => {
    for (const file of all) {
      const code = stripComments(readFileSync(path.join(HERE, file), 'utf8'), file);
      expect(code, file).not.toMatch(/peerMap\.js|peerMapData\.js|peer-map\.json|PEER_MAP_LINKS|peerMapLinksDueOf\s*\(/);
    }
  });
  it('the interval table is its own (R-8): intervals.js names neither of the form\'s intervals', () => {
    const code = stripComments(readFileSync(path.join(HERE, 'intervals.js'), 'utf8'), 'intervals.js');
    expect(code).not.toMatch(/FORM_REVIEW_SESSIONS|FORM_FIRST_CHECK_SESSIONS|constants\/sharedResearch/);
  });
});
