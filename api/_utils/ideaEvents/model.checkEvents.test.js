// api/_utils/ideaEvents/model.checkEvents.test.js
//
// The nightly check's entries (model.js checkEventsOf; beta task 3.2, session 2; the plan thread's ruling 17 of
// 22 Dec 2026): `check_ran`, then `known_entry_added` when the check added an entry to "what we know", both made by
// `monitor`. model.test.js already holds the two kinds, their detail shapes and what a player may read of any entry.
// These rows hold what it does not: each entry whole, which entries a check makes, that a check run twice builds the
// same entry ids, that the lines are the ones handed in, and what is refused. The plan is a real one, made by the plan
// file's own builder from a finished form. Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { checkEventsOf, eventIdOf, playerViewOf } from './model.js';
import { planOf } from '../ideaPlans/model.js';
import { formDocs, sessionIdOf } from '../ideaPlans/__fixtures__/planForms.js';

const UID = 'player-1';
const SID = sessionIdOf(1);
const RWID = `sr_${SID}`;
const SAVE = '2026-12-16T19:00:00.000Z';
const CLOSE = '2026-12-17T21:00:00.000Z'; // the night's close: Thursday 17 Dec, 4:00 PM Eastern
const AT = '2026-12-18T12:00:04.250Z'; // the check's own time, the next morning
const CHECK_ID = 'c'.repeat(64);
const RAN_LINE = 'A check ran.';
const ADDED_LINE = 'A new item was added to what we know.';
const LINES = { checkRan: RAN_LINE, knownEntryAdded: ADDED_LINE };

const docs = formDocs({ sessionId: SID, userId: UID });
const plan = planOf({ session: docs[`sharedResearchSessions/${SID}`], record: docs[`researchWork/${RWID}`], userId: UID, nowIso: SAVE }).plan;
const input = (o = {}) => ({ userId: UID, plan, at: AT, checkId: CHECK_ID, nightCloseIso: CLOSE, woke: 'check_date+unusual_move', outcome: 'quiet', lines: LINES, ...o });
const RAN_ID = eventIdOf({ sessionId: SID, kind: 'check_ran', stepId: CHECK_ID, attempt: CLOSE });
const ADDED_ID = eventIdOf({ sessionId: SID, kind: 'known_entry_added', stepId: CHECK_ID, attempt: CLOSE });
const SEQ = Date.parse(AT) * 10;

describe('checkEventsOf: the entries one check makes', () => {
  it('the fixture is a followed plan of the player\'s, on DE, with its research record', () => {
    expect([plan.planId, plan.userId, plan.status, plan.choice.symbol, plan.source.researchWorkId]).toEqual([SID, UID, 'following', 'DE', RWID]);
  });

  it('a check that added nothing to what we know: one entry, `check_ran`, whole', () => {
    expect(checkEventsOf(input())).toEqual([{
      schema: 'fantasytrades.event/1', entryId: RAN_ID, userId: UID, at: AT, seq: SEQ,
      sessionId: SID, researchWorkId: RWID, stepId: CHECK_ID,
      kind: 'check_ran', by: 'monitor', detail: { woke: 'check_date+unusual_move', outcome: 'quiet', checkId: CHECK_ID }, summary: RAN_LINE,
      run: null, removed: null, work: null,
    }]);
    // `knownAdded` not given at all is the same as null
    expect(checkEventsOf(input({ knownAdded: null }))).toEqual(checkEventsOf(input()));
  });

  it('a check that added an entry: `check_ran` first, then `known_entry_added`, whole, one place later in the order', () => {
    const [ran, added, ...more] = checkEventsOf(input({ outcome: 'read_through', knownAdded: { symbol: 'DE', kind: 'fact' } }));
    expect(more).toEqual([]);
    expect([ran.kind, ran.detail, ran.seq]).toEqual(['check_ran', { woke: 'check_date+unusual_move', outcome: 'read_through', checkId: CHECK_ID }, SEQ]);
    expect(added).toEqual({
      schema: 'fantasytrades.event/1', entryId: ADDED_ID, userId: UID, at: AT, seq: SEQ + 1,
      sessionId: SID, researchWorkId: RWID, stepId: CHECK_ID,
      kind: 'known_entry_added', by: 'monitor', detail: { symbol: 'DE', known: 'fact' }, summary: ADDED_LINE,
      run: null, removed: null, work: null,
    });
  });

  it('both are made by `monitor`, on the plan\'s own id, under the check\'s id as their step', () => {
    const entries = checkEventsOf(input({ knownAdded: { symbol: 'CNH', kind: 'peer' } }));
    expect(entries.map((e) => [e.kind, e.by, e.sessionId, e.stepId])).toEqual([['check_ran', 'monitor', SID, CHECK_ID], ['known_entry_added', 'monitor', SID, CHECK_ID]]);
    expect(entries[1].detail).toEqual({ symbol: 'CNH', known: 'peer' });
  });

  it.each([['quiet'], ['read_through'], ['strained'], ['wrong_if'], ['data_gap']])('the result %s is written as the entry\'s outcome', (outcome) => {
    expect(checkEventsOf(input({ outcome }))[0].detail.outcome).toBe(outcome);
  });

  it('what woke the check is written as handed: one reason, or several joined', () => {
    for (const woke of ['check_date', 'unusual_move', 'earnings_own+check_date+unusual_move']) expect(checkEventsOf(input({ woke }))[0].detail.woke).toBe(woke);
  });

  it('a plan with no research record id on it gets entries with none', () => {
    const bare = { ...plan, source: undefined };
    expect(checkEventsOf(input({ plan: bare })).map((e) => e.researchWorkId)).toEqual([null]);
  });

  it('nothing handed in is changed, and the same inputs give the same entries', () => {
    const given = input({ knownAdded: { symbol: 'DE', kind: 'fact' } });
    const before = structuredClone(given);
    const a = checkEventsOf(given);
    expect(given).toEqual(before);
    expect(checkEventsOf(given)).toEqual(a);
  });
});

describe('checkEventsOf: a check run twice builds the same entry ids', () => {
  it('the same check at a later time: the same two ids, so the read before the create writes each once', () => {
    const first = checkEventsOf(input({ knownAdded: { symbol: 'DE', kind: 'fact' } }));
    const again = checkEventsOf(input({ at: '2026-12-18T13:41:09.000Z', knownAdded: { symbol: 'DE', kind: 'fact' } }));
    expect(again.map((e) => e.entryId)).toEqual(first.map((e) => e.entryId));
    expect(first.map((e) => e.entryId)).toEqual([RAN_ID, ADDED_ID]);
    // the time of the second run is its own: only the ids are the same
    expect(again.map((e) => e.at)).toEqual(['2026-12-18T13:41:09.000Z', '2026-12-18T13:41:09.000Z']);
  });

  it('the two entries of one check have ids of their own; each is 64 hex characters', () => {
    expect(RAN_ID).not.toBe(ADDED_ID);
    for (const id of [RAN_ID, ADDED_ID]) expect(id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('planted: another night\'s check (its own id, its own close), or the same check on another plan, builds other ids', () => {
    const base = checkEventsOf(input())[0].entryId;
    const otherNight = checkEventsOf(input({ checkId: 'd'.repeat(64), nightCloseIso: '2026-12-18T21:00:00.000Z' }))[0].entryId;
    const otherId = checkEventsOf(input({ checkId: 'd'.repeat(64) }))[0].entryId;
    const otherClose = checkEventsOf(input({ nightCloseIso: '2026-12-18T21:00:00.000Z' }))[0].entryId;
    const otherPlan = checkEventsOf(input({ plan: { ...plan, planId: sessionIdOf(2) } }))[0].entryId;
    expect(new Set([base, otherNight, otherId, otherClose, otherPlan]).size).toBe(5);
  });

  it('the result, what woke it and what it added are not in the id: a second run that decided otherwise still meets the first run\'s entry', () => {
    const a = checkEventsOf(input({ outcome: 'quiet', woke: 'check_date' }))[0].entryId;
    const b = checkEventsOf(input({ outcome: 'strained', woke: 'unusual_move' }))[0].entryId;
    expect(b).toBe(a);
  });
});

describe('checkEventsOf: the lines are the ones handed in', () => {
  it('each summary is the handed line, word for word: this function writes no words of its own', () => {
    const lines = { checkRan: 'A made-up line for the check.', knownEntryAdded: 'A made-up line for the new item.' };
    expect(checkEventsOf(input({ lines, knownAdded: { symbol: 'DE', kind: 'fact' } })).map((e) => e.summary)).toEqual(['A made-up line for the check.', 'A made-up line for the new item.']);
  });

  it('no lines, or no line for the check, throws: an entry is never written without its summary', () => {
    for (const lines of [undefined, null, {}, { knownEntryAdded: ADDED_LINE }, { checkRan: '' }]) expect(() => checkEventsOf(input({ lines })), JSON.stringify(lines)).toThrow(/a summary is 1 to/);
  });

  it('an entry added with no line for it throws; with none added, that line is not needed', () => {
    expect(() => checkEventsOf(input({ lines: { checkRan: RAN_LINE }, knownAdded: { symbol: 'DE', kind: 'fact' } }))).toThrow(/a summary is 1 to/);
    expect(checkEventsOf(input({ lines: { checkRan: RAN_LINE } }))).toHaveLength(1);
  });

  it('a line too long for a summary throws', () => {
    expect(() => checkEventsOf(input({ lines: { ...LINES, checkRan: 'x'.repeat(161) } }))).toThrow(/a summary is 1 to/);
    expect(checkEventsOf(input({ lines: { ...LINES, checkRan: 'x'.repeat(160) } }))[0].summary).toHaveLength(160);
  });
});

describe('checkEventsOf: what is refused', () => {
  it('a plan that is not the player\'s own, or no player: it throws', () => {
    expect(() => checkEventsOf(input({ userId: 'player-2' }))).toThrow(/the signed-in player's own/);
    expect(() => checkEventsOf(input({ plan: { ...plan, userId: 'player-2' } }))).toThrow(/the signed-in player's own/);
    for (const userId of ['', null, undefined]) expect(() => checkEventsOf(input({ userId }))).toThrow(/the signed-in player's own/);
    expect(() => checkEventsOf(input({ plan: null }))).toThrow(TypeError);
  });

  it('a plan with no id, or one that could not be a document\'s id: it throws', () => {
    for (const planId of [undefined, null, '', 'a/b']) expect(() => checkEventsOf(input({ plan: { ...plan, planId } })), String(planId)).toThrow(/needs the plan's id/);
  });

  it.each([['ended'], ['not_run'], ['Quiet'], [''], [null], [undefined]])('a result of %j is not one of the five: it throws', (outcome) => {
    expect(() => checkEventsOf(input({ outcome }))).toThrow(/the detail does not fit check_ran/);
  });

  it('no word of what woke the check, or a check id that could not be a document\'s id: it throws', () => {
    for (const woke of ['', null, undefined, 7]) expect(() => checkEventsOf(input({ woke })), String(woke)).toThrow(/the detail does not fit check_ran/);
    expect(() => checkEventsOf(input({ checkId: 'a/b' }))).toThrow(/the detail does not fit check_ran/);
    for (const checkId of ['', null, undefined]) expect(() => checkEventsOf(input({ checkId })), String(checkId)).toThrow(TypeError);
  });

  it('no close of the night, or one that is not a time: it throws (the step id comes with its attempt)', () => {
    for (const nightCloseIso of [undefined, null]) expect(() => checkEventsOf(input({ nightCloseIso })), String(nightCloseIso)).toThrow(/a step id comes with its attempt/);
    for (const nightCloseIso of ['2026-12-17', 'the close', '2026-12-17T21:00:00Z']) expect(() => checkEventsOf(input({ nightCloseIso })), nightCloseIso).toThrow(/an attempt is the step's start time/);
  });

  it('no time of the check, or one that is not a time: it throws', () => {
    for (const at of [undefined, 'this morning', '2026-12-18']) expect(() => checkEventsOf(input({ at })), String(at)).toThrow(/needs the entry's time/);
  });

  it.each([
    ['a kind that is neither a fact nor a peer', { symbol: 'DE', kind: 'rumor' }],
    ['no kind', { symbol: 'DE' }],
    ['no stock', { kind: 'fact' }],
    ['an empty stock', { symbol: '', kind: 'fact' }],
  ])('an added entry with %s throws, and no entry is returned at all', (_title, knownAdded) => {
    expect(() => checkEventsOf(input({ knownAdded }))).toThrow(/the detail does not fit known_entry_added/);
  });
});

describe('checkEventsOf: what a player may read of the check\'s entries', () => {
  it('the kind, the maker, the time, the line and the detail; no entry id, no player id, no plan id outside the detail', () => {
    const [ran, added] = checkEventsOf(input({ knownAdded: { symbol: 'DE', kind: 'fact' } })).map(playerViewOf);
    expect(ran).toEqual({ kind: 'check_ran', by: 'monitor', at: AT, summary: RAN_LINE, detail: { woke: 'check_date+unusual_move', outcome: 'quiet', checkId: CHECK_ID }, removed: null });
    expect(added).toEqual({ kind: 'known_entry_added', by: 'monitor', at: AT, summary: ADDED_LINE, detail: { symbol: 'DE', known: 'fact' }, removed: null });
    const text = JSON.stringify([ran, added]);
    for (const hidden of [RAN_ID, ADDED_ID, UID, SID, RWID]) expect(text).not.toContain(hidden);
  });
});
