// api/_utils/playerRemoval/model.test.js
//
// The by-hand removal's list and checks (model.js): the stores and their order, the uid gate, the owner proof, the
// pilot refusals, the activity window, and that the module is pure.

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  STORES, FIND, ANOMALY, ACCOUNT_ID_SHAPE, PILOT_ORIGIN, BATCH_MAX, LEDGER_COLLECTION,
  uidProblemOf, isPlayerDay, isProvenOwned, readingOf, activityWindowOf, inPool, chunksOf, errorLineOf, ERROR_LINE_MAX,
} from './model.js';
import { IDEA_EVENTS_COLLECTION } from '../ideaEvents/model.js';
import { GLOBAL_QUOTA_ID } from '../sharedResearch/session.js';
import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';
import { stripComments } from '../filmRoom/__fixtures__/jsSource.js';

const storeOf = (key) => STORES.find((s) => s.key === key);
const A = 'Xq3PlayerAaaaaaaaaaaaaaaaaa1';
const B = 'Yz9PlayerBbbbbbbbbbbbbbbbbb2';

describe('the stores: Q10\'s list, found by the uid, in the order they are deleted', () => {
  it('every store on the list, once, by its collection, in delete order', () => {
    expect(STORES.map((s) => [s.key, s.label, s.find, s.owner])).toEqual([
      ['notice', 'playerNotices', FIND.BY_ID, 'userId'],
      ['refusals', 'playerSpendRefusals', FIND.BY_OWNER, 'uid'],
      ['ops', 'playerSpend/{uid}/ops', FIND.UNDER_LEDGER, 'uid'],
      ['ledger', 'playerSpend', FIND.BY_ID, 'uid'],
      ['quota', 'sharedResearchQuota', FIND.BY_ID, null],
      ['wakes', 'ideaWakes', FIND.BY_OWNER, 'userId'],
      ['checkRequests', 'ideaCheckRequests', FIND.BY_OWNER, 'userId'],
      ['checks', 'ideaChecks', FIND.BY_OWNER, 'userId'],
      ['updates', 'ideaUpdates', FIND.BY_OWNER, 'userId'],
      ['plans', 'ideaPlans', FIND.BY_OWNER, 'userId'],
      ['planIndex', 'ideaPlanIndex', FIND.BY_ID, 'userId'],
      ['records', 'researchWork', FIND.BY_OWNER, 'userId'],
      ['events', IDEA_EVENTS_COLLECTION, FIND.BY_OWNER, 'userId'],
      ['sessions', 'sharedResearchSessions', FIND.BY_OWNER, 'userId'],
    ]);
    expect(LEDGER_COLLECTION).toBe('playerSpend');
    expect(storeOf('ops').collection).toBe('ops');
  });
  it('a parent after its children: the ops before the ledger, the wakes and the requests before the plans they name, the plans before their index; the sessions and the events (which date the shadow log) last', () => {
    const at = (k) => STORES.findIndex((s) => s.key === k);
    expect(at('ops')).toBeLessThan(at('ledger'));
    expect(at('wakes')).toBeLessThan(at('plans'));
    expect(at('checkRequests')).toBeLessThan(at('plans'));
    // beta task 3.2: a check's record and a player's update name their plan, so they go before it
    expect(at('checks')).toBeLessThan(at('plans'));
    expect(at('updates')).toBeLessThan(at('plans'));
    expect(at('plans')).toBeLessThan(at('planIndex'));
    expect(STORES.slice(-2).map((s) => s.key)).toEqual(['events', 'sessions']);
  });
  it('only owner, pilot and date fields are read: never a field a player wrote', () => {
    const ALLOWED = new Set(['userId', 'uid', 'origin', 'at', 'shape', 'createdAt', 'updatedAt', 'etDate', 'investigationsOpened', 'steps', 'framings']);
    for (const s of STORES) {
      for (const f of s.fields) expect(ALLOWED.has(f), `${s.key}.${f}`).toBe(true);
      if (s.owner !== null) expect(s.fields, s.key).toContain(s.owner);
    }
    expect(storeOf('records').fields).toContain('origin');
    expect(storeOf('sessions').fields).toEqual(expect.arrayContaining(['shape', 'createdAt', 'updatedAt']));
    expect(storeOf('events').fields).toContain('at');
  });
  it('the only subcollection known is the ledger\'s ops', () => {
    expect(STORES.filter((s) => s.subcollections.length).map((s) => [s.key, [...s.subcollections]])).toEqual([['ledger', ['ops']]]);
  });
  it('the list cannot be changed at run time', () => {
    expect(Object.isFrozen(STORES)).toBe(true);
    for (const s of STORES) {
      expect(Object.isFrozen(s)).toBe(true);
      expect(Object.isFrozen(s.fields)).toBe(true);
    }
    expect(() => { STORES[0].owner = 'x'; }).toThrow();
  });
  it('the constants: a pilot origin, a batch under Firestore\'s 500', () => {
    expect(PILOT_ORIGIN).toBe('shared_research');
    expect(BATCH_MAX).toBeGreaterThan(0);
    expect(BATCH_MAX).toBeLessThanOrEqual(500);
  });
});

describe('the uid gate: checked before anything is read', () => {
  it.each([
    ['nothing', undefined, undefined, 'uid_missing'],
    ['one of the two', A, undefined, 'uid_missing'],
    ['an empty pair', '', '', 'uid_missing'],
    ['two different ids', A, B, 'uid_mismatch'],
    ['a trailing space', A, `${A} `, 'uid_mismatch'],
    ['another case', A, A.toLowerCase(), 'uid_mismatch'],
    ['a path', 'a/b', 'a/b', 'uid_shape'],
    ['a dot', 'a.b', 'a.b', 'uid_shape'],
    ['a space inside', 'a b', 'a b', 'uid_shape'],
    ['129 characters', 'a'.repeat(129), 'a'.repeat(129), 'uid_shape'],
    ['a letter outside ASCII', 'aé', 'aé', 'uid_shape'],
    ['the app-wide counter\'s id', GLOBAL_QUOTA_ID, GLOBAL_QUOTA_ID, 'uid_reserved'],
    ['a name the database keeps', '__x__', '__x__', 'uid_reserved'],
    ['a number', 42, 42, 'uid_missing'],
  ])('%s is refused', (_, uid, confirm, code) => {
    expect(uidProblemOf(uid, confirm)).toBe(code);
  });
  it('an account id, typed twice the same, passes (128 characters included)', () => {
    expect(uidProblemOf(A, A)).toBeNull();
    expect(uidProblemOf('a'.repeat(128), 'a'.repeat(128))).toBeNull();
    expect(uidProblemOf('_a-b_', '_a-b_')).toBeNull();
    expect(ACCOUNT_ID_SHAPE.test(A)).toBe(true);
  });
  it('the app-wide counter\'s id has an account id\'s shape: only the reserved check keeps it out', () => {
    expect(ACCOUNT_ID_SHAPE.test(GLOBAL_QUOTA_ID)).toBe(true);
  });
});

describe('the owner proof: the document\'s own field, never its id', () => {
  it('a document is the player\'s only when its owner field holds the uid exactly', () => {
    const plans = storeOf('plans');
    expect(isProvenOwned(plans, { userId: A }, A)).toBe(true);
    expect(isProvenOwned(plans, { userId: B }, A)).toBe(false);
    expect(isProvenOwned(plans, {}, A)).toBe(false);
    expect(isProvenOwned(plans, { userId: null }, A)).toBe(false);
    expect(isProvenOwned(plans, { userId: [A] }, A)).toBe(false);
    expect(isProvenOwned(plans, { userId: ` ${A}` }, A)).toBe(false);
    expect(isProvenOwned(plans, null, A)).toBe(false);
    expect(isProvenOwned(plans, { userId: '' }, '')).toBe(false);
    expect(isProvenOwned(storeOf('ledger'), { uid: A }, A)).toBe(true);
    expect(isProvenOwned(storeOf('ledger'), { userId: A }, A)).toBe(false); // the ledger's owner field is `uid`
  });
  it('the day counter, which has no owner field: a player\'s day\'s shape, never the app-wide counter\'s', () => {
    const quota = storeOf('quota');
    expect(isPlayerDay({ etDate: '2026-12-20', investigationsOpened: 1 })).toBe(true);
    expect(isPlayerDay({ etDate: '2026-12-20', investigationsOpened: 0, steps: 4 })).toBe(false);
    expect(isPlayerDay({ etDate: '2026-12-20', investigationsOpened: 0, framings: 1 })).toBe(false);
    expect(isPlayerDay({ investigationsOpened: 1 })).toBe(false);
    expect(isPlayerDay({ etDate: '2026-12-20' })).toBe(false);
    expect(isPlayerDay([])).toBe(false);
    expect(isProvenOwned(quota, { etDate: '2026-12-20', investigationsOpened: 1 }, A)).toBe(true);
    expect(isProvenOwned(quota, { etDate: '2026-12-20', investigationsOpened: 1 }, '')).toBe(false);
  });
  it('the reading: not the player\'s is never owned; the pilot\'s refusals are read only for the player\'s own', () => {
    expect(readingOf(storeOf('notice'), { userId: B }, A)).toEqual({ owned: false, anomaly: ANOMALY.OWNER });
    expect(readingOf(storeOf('quota'), { etDate: 'x', steps: 1 }, A)).toEqual({ owned: false, anomaly: ANOMALY.NOT_A_DAY });
    expect(readingOf(storeOf('sessions'), { userId: A, shape: FORM_SHAPE }, A)).toEqual({ owned: true, anomaly: null });
    expect(readingOf(storeOf('sessions'), { userId: A, shape: 'builder' }, A)).toEqual({ owned: true, anomaly: ANOMALY.NOT_A_FORM });
    expect(readingOf(storeOf('sessions'), { userId: A }, A)).toEqual({ owned: true, anomaly: ANOMALY.NOT_A_FORM });
    expect(readingOf(storeOf('records'), { userId: A, origin: PILOT_ORIGIN }, A)).toEqual({ owned: true, anomaly: null });
    expect(readingOf(storeOf('records'), { userId: A, origin: 'dialogue' }, A)).toEqual({ owned: true, anomaly: ANOMALY.NOT_PILOT });
    expect(readingOf(storeOf('records'), { userId: B, origin: 'dialogue' }, A)).toEqual({ owned: false, anomaly: ANOMALY.OWNER });
    expect(readingOf(storeOf('plans'), { userId: A, shape: 'builder', origin: 'dialogue' }, A)).toEqual({ owned: true, anomaly: null });
  });
});

describe('the activity window: the first and last dates the sessions and the events carry', () => {
  it('the earliest and the latest, across createdAt, updatedAt and at', () => {
    expect(activityWindowOf([
      { createdAt: '2026-12-19T10:00:00.000Z', updatedAt: '2026-12-19T11:00:00.000Z' },
      { at: '2026-12-18T23:30:00.000Z' },
      { createdAt: '2026-12-20T01:00:00.000Z', updatedAt: '2026-12-21T02:00:00.000Z' },
    ])).toEqual({ first: '2026-12-18T23:30:00.000Z', last: '2026-12-21T02:00:00.000Z' });
  });
  it('what is not a date is passed over; none is null', () => {
    expect(activityWindowOf([{ createdAt: 'soon', at: 7 }, { updatedAt: null }])).toBeNull();
    expect(activityWindowOf([])).toBeNull();
    expect(activityWindowOf(undefined)).toBeNull();
    expect(activityWindowOf([{ at: 'x' }, { at: '2026-12-01T00:00:00.000Z' }])).toEqual({ first: '2026-12-01T00:00:00.000Z', last: '2026-12-01T00:00:00.000Z' });
  });
});

describe('the helpers', () => {
  it('chunksOf splits in order, and refuses a size that is not a whole number of 1 or more', () => {
    expect(chunksOf([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunksOf([], 2)).toEqual([]);
    expect(chunksOf(Array.from({ length: BATCH_MAX + 1 }, (_, i) => i)).map((c) => c.length)).toEqual([BATCH_MAX, 1]);
    for (const bad of [0, -1, 1.5, NaN, '2']) expect(() => chunksOf([1], bad)).toThrow();
  });
  it('inPool keeps the order and never runs more than n at once', async () => {
    let live = 0;
    let most = 0;
    const out = await inPool([5, 1, 4, 2, 3], 2, async (x) => {
      live += 1;
      most = Math.max(most, live);
      await new Promise((r) => setTimeout(r, x));
      live -= 1;
      return x * 10;
    });
    expect(out).toEqual([50, 10, 40, 20, 30]);
    expect(most).toBe(2);
    expect(await inPool([], 4, async () => 1)).toEqual([]);
  });
});

describe('the failure line: a class from a fixed list and a cleaned message (review P-1)', () => {
  const err = (message, name = 'Error') => Object.assign(new Error(message), { name });
  it('an address, a key block, a path and an id-like token are taken out; plain words stay', () => {
    const line = errorLineOf(err('svc-reader@zzproj-census.iam.gserviceaccount.com does not have storage.objects.delete access to fantasytrades/shadow/conversations/x. -----BEGIN PRIVATE KEY-----\nMIIzzkey\n-----END PRIVATE KEY----- uid Xq3PlayerAaaaaaaaaaaaaaaaaa1', 'ApiError'));
    expect(line).toBe('ApiError: [address] does not have storage.objects.delete access to [path] [key] uid [id]');
  });
  it('a Windows path, with a drive or a share, and with a space in a folder\'s name, is taken out whole (refuter K)', () => {
    expect(errorLineOf(err("ENOTDIR: not a directory, scandir 'C:\\Users\\zzowner\\AppData\\Local\\Temp\\a-file'"))).toBe('Error: ENOTDIR: not a directory, scandir [path]');
    expect(errorLineOf(err('EACCES: permission denied, open \\\\zzhost\\share\\out\\x.json'))).toBe('Error: EACCES: permission denied, open [path]');
    expect(errorLineOf(err('EPERM: operation not permitted, rename C:\\Users\\Zz Owner\\repo\\x.json.tmp'))).toBe('Error: EPERM: operation not permitted, rename [path] [path]');
    expect(errorLineOf(err('ENOENT: no such file, open C:/Users/zzowner/repo/x.json'))).toBe('Error: ENOENT: no such file, open [path]');
  });
  it('a key block cut off before its end is taken out to the end', () => {
    expect(errorLineOf(err('bad key -----BEGIN PRIVATE KEY-----\nMIIzz'))).toBe('Error: bad key [key]');
  });
  it('a class name off the list prints as Error, whatever it holds', () => {
    for (const name of ['Xq3PlayerAaaaaaaaaaaaaaaaaa1', 'MyError', 'svc@x.iam.gserviceaccount.com', '']) expect(errorLineOf(err('boom', name))).toBe('Error: boom');
    for (const name of ['TypeError', 'ApiError', 'GoogleError', 'FirebaseError', 'FirebaseAppError']) expect(errorLineOf(err('boom', name))).toBe(`${name}: boom`);
  });
  it('bounded: a long message is cut to the limit, with a mark', () => {
    const line = errorLineOf(err('word '.repeat(200)));
    expect(line.length).toBe(ERROR_LINE_MAX);
    expect(line.endsWith('...')).toBe(true);
  });
  it('any thrown value: a string, a number, nothing, an object, an error whose message throws', () => {
    expect(errorLineOf('quota exceeded')).toBe('Error: quota exceeded');
    expect(errorLineOf(7)).toBe('Error: 7');
    expect(errorLineOf(undefined)).toBe('Error');
    expect(errorLineOf(null)).toBe('Error');
    expect(errorLineOf({ message: 'code 7 at projects/p/databases/d' })).toBe('Error: code 7 at [path]');
    const hostile = { get name() { throw new Error('x'); }, get message() { throw new Error('y'); } };
    expect(errorLineOf(hostile)).toBe('Error');
  });
  it('whitespace and line breaks fold to one line', () => {
    expect(errorLineOf(err('a\n\n  b\tc'))).toBe('Error: a b c');
  });
  it('an id with no digit (mixed case, 12 or more), and a long number, are ids; a plain word is not (review T-6)', () => {
    expect(errorLineOf(err('player XqPlayerAaaaaaaaaaaaaaaaaab gone'))).toBe('Error: player [id] gone');
    expect(errorLineOf(err('project 123456789012 gone'))).toBe('Error: project [id] gone');
    expect(errorLineOf(err('a precondition failed, deadline exceeded'))).toBe('Error: a precondition failed, deadline exceeded');
  });
});

describe('the module is pure', () => {
  it('reads no clock, no environment, no network and no store', () => {
    const src = stripComments(readFileSync(new URL('./model.js', import.meta.url), 'utf8'), 'model.js');
    expect(src).not.toMatch(/Date\.now|new Date\(\)|process\.env|fetch\(|firebase|getFirestore|\.collection\(|@google-cloud/);
    expect(src).not.toMatch(/invitedPlayers\/list/); // no module but the gate names the list
  });
});
