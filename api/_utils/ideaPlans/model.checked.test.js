// api/_utils/ideaPlans/model.checked.test.js
//
// The plan after one nightly check (model.js checkedPlanOf; beta task 3.2, session 2). The plan is a real one: made by
// the plan file's own builder (planOf) from a finished form (the fixture's formDocs), never by hand. These rows hold:
//   - every check raises the revision by one (the go of 23 Dec 2026, section 4 point 6)
//   - the health is stored with the night's close, the last check is written, the next check carries the night it was
//     set for and keeps the form's own line; a check that moved no date leaves the old one as it is
//   - only code ends a plan, and a plan is broken exactly when code ends it; the day of the close that ended it is kept
//     when the check hands over one, and nothing else of what it hands over (ruling 5 of 25 Dec 2026)
//   - "what we know": one entry added, the oldest of the check's own entries dropped
//   - a plan that is not being followed is returned as it is
//   - a check leaves a plan not checked only when it was not checked before; it never puts one back
// Every expected value is written by hand.

import { describe, it, expect } from 'vitest';
import { checkedPlanOf, planOf, PLAN_HEALTH_STATES, PLAN_STORY_MAX } from './model.js';
import { formDocs, sessionIdOf } from './__fixtures__/planForms.js';

const UID = 'player-1';
const SID = sessionIdOf(1);
const SAVE = '2026-12-16T19:00:00.000Z'; // followed on Wednesday 16 Dec
const NIGHT = '2026-12-17'; // the night checked: Thursday 17 Dec
const CLOSE = '2026-12-17T21:00:00.000Z'; // its close, 4:00 PM Eastern
const NOW = '2026-12-18T12:00:00.000Z'; // the check's own time: Friday morning
const ENDED_LINE = 'Ended by its wrong-if on Thursday, December 17.';

const docs = formDocs({ sessionId: SID, userId: UID });
/** A followed plan as the plan file makes it: revision 1, never checked. */
const followed = (patch = {}) => {
  const made = planOf({ session: docs[`sharedResearchSessions/${SID}`], record: docs[`researchWork/sr_${SID}`], userId: UID, nowIso: SAVE });
  if (!made.ok) throw new Error(`row: the fixture's form made no plan (${made.code})`);
  return { ...made.plan, ...patch };
};
const HOLDING = { state: 'holding', reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 };
const STRAINED = { state: 'strained', reason: 'model_strained', strainedChecks: 1, calmChecks: 0 };
const BROKEN = { state: 'broken', reason: 'price_hit', strainedChecks: 0, calmChecks: 0 };
const ENDS = { by: 'code', reason: 'wrong_if_price', storyLine: ENDED_LINE };
const args = (o = {}) => ({ nowIso: NOW, night: NIGHT, nightCloseIso: CLOSE, checkId: 'check-1', result: 'quiet', health: HOLDING, ...o });
/** A night later than the last, with its close and its check's time. */
const nightArgs = (night, o = {}) => args({ night, nightCloseIso: `${night}T21:00:00.000Z`, nowIso: new Date(Date.parse(`${night}T12:00:00.000Z`) + 86_400_000).toISOString(), checkId: `check-${night}`, ...o });
const monitorEntry = (n, addedAt) => ({
  kind: 'fact', symbol: 'DE', text: `Deere dealers said orders changed, part ${n}.`, quote: `orders changed, part ${n}`,
  source: { from: 'monitor', url: `https://finance.example.com/made-up/${n}`, publishedDate: '2026-12-17', newsId: `news-${n}`, checkId: `check-${n}` }, addedAt,
});

describe('the fixture', () => {
  it('is a followed plan at revision 1 that no check has touched', () => {
    const plan = followed();
    expect([plan.status, plan.rev, plan.health, plan.lastCheck, plan.ended]).toEqual(['following', 1, { state: 'not_checked', at: null, reason: null }, undefined, null]);
    expect(plan.nextCheck.what).toBe('Whether the next report shows orders still rising.');
    expect(plan.story).toHaveLength(1);
  });
});

describe('checkedPlanOf: every check raises the revision by one', () => {
  it('one check: 1 becomes 2; three checks in a row: 2, 3, 4', () => {
    const one = checkedPlanOf(followed(), args());
    expect(one.rev).toBe(2);
    const two = checkedPlanOf(one, nightArgs('2026-12-18', { result: 'strained', health: STRAINED }));
    const three = checkedPlanOf(two, nightArgs('2026-12-21', { result: 'quiet', health: { ...STRAINED, strainedChecks: 2, calmChecks: 1 } }));
    expect([two.rev, three.rev]).toEqual([3, 4]);
  });

  it.each([
    ['a quiet check that changes nothing else', { result: 'quiet', health: HOLDING }],
    ['a check whose result is a gap, on a plan never checked before', { result: 'data_gap', health: { state: 'not_checked', reason: 'news_not_read', strainedChecks: 0, calmChecks: 0 } }],
    ['a strained result', { result: 'strained', health: STRAINED }],
    ['a check that moves the date', { nextCheck: { date: '2026-12-24', rule: 'interval', earningsSymbol: null } }],
    ['a check that adds to what we know', { result: 'read_through', known: { add: monitorEntry(1, NOW), drop: null } }],
    ['the check that ends the plan', { result: 'wrong_if', health: BROKEN, ends: ENDS }],
  ])('%s raises it', (_title, patch) => {
    const plan = followed({ rev: 7 });
    expect(checkedPlanOf(plan, args(patch)).rev).toBe(8);
  });
});

describe('checkedPlanOf: what a check writes on the plan', () => {
  it('the health with the night\'s close as its time (not the check\'s own, the next morning), its reason and its two counts', () => {
    const after = checkedPlanOf(followed(), args({ result: 'strained', health: { state: 'strained', reason: 'model_strained', strainedChecks: 3, calmChecks: 2 } }));
    expect(after.health).toEqual({ state: 'strained', at: CLOSE, reason: 'model_strained', strainedChecks: 3, calmChecks: 2 });
    expect(after.health.at).not.toBe(NOW);
  });

  it('a count that is not a whole number above zero is stored as 0; a reason that is not text as null', () => {
    for (const bad of [-1, 2.5, '3', null, undefined, Number.NaN]) {
      const after = checkedPlanOf(followed(), args({ health: { state: 'holding', reason: 7, strainedChecks: bad, calmChecks: bad } }));
      expect(after.health, String(bad)).toEqual({ state: 'holding', at: CLOSE, reason: null, strainedChecks: 0, calmChecks: 0 });
    }
  });

  it('the last check: its night, its id, its own time and its result; and the plan\'s own time of change', () => {
    const after = checkedPlanOf(followed(), args({ checkId: 'check-abc', result: 'read_through' }));
    expect(after.lastCheck).toEqual({ night: NIGHT, checkId: 'check-abc', at: NOW, result: 'read_through' });
    expect(after.updatedAt).toBe(NOW);
  });

  it('the whole record: nothing but the revision, the time, the health, what we know and the last check changes on a check that moved no date', () => {
    const plan = followed();
    const after = checkedPlanOf(plan, args());
    expect(after).toEqual({
      ...plan, rev: 2, updatedAt: NOW,
      health: { state: 'holding', at: CLOSE, reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 },
      lastCheck: { night: NIGHT, checkId: 'check-1', at: NOW, result: 'quiet' },
    });
    expect([after.status, after.ended, after.story]).toEqual(['following', null, plan.story]);
  });

  it('it is pure: the plan handed in is not changed, and the same inputs give the same plan', () => {
    const plan = followed({ known: [monitorEntry(1, '2026-12-16T12:00:00.000Z')] });
    const before = structuredClone(plan);
    const input = args({ result: 'wrong_if', health: BROKEN, ends: ENDS, known: { add: monitorEntry(2, NOW), drop: monitorEntry(1, '2026-12-16T12:00:00.000Z') } });
    const inputBefore = structuredClone(input);
    const a = checkedPlanOf(plan, input);
    const b = checkedPlanOf(plan, input);
    expect(plan).toEqual(before);
    expect(input).toEqual(inputBefore);
    expect(b).toEqual(a);
    expect(a).not.toBe(plan);
  });
});

describe('checkedPlanOf: the next check', () => {
  it('a moved date is stored with the night it was set for, its rule and its earnings symbol; the form\'s own line is kept', () => {
    const plan = followed();
    const after = checkedPlanOf(plan, args({ nextCheck: { date: '2027-01-08', rule: 'earnings', earningsSymbol: 'DE' } }));
    expect(after.nextCheck).toEqual({ date: '2027-01-08', rule: 'earnings', what: 'Whether the next report shows orders still rising.', earningsSymbol: 'DE', setOn: NIGHT });
    // planted: a later night sets its own night
    const later = checkedPlanOf(after, nightArgs('2026-12-18', { nextCheck: { date: '2026-12-28', rule: 'interval', earningsSymbol: null } }));
    expect(later.nextCheck).toEqual({ date: '2026-12-28', rule: 'interval', what: 'Whether the next report shows orders still rising.', earningsSymbol: null, setOn: '2026-12-18' });
  });

  it('a rule or a symbol that is not given is stored as null; a plan with no line of its own keeps null', () => {
    const after = checkedPlanOf(followed({ nextCheck: { date: '2026-12-23', rule: 'interval' } }), args({ nextCheck: { date: '2026-12-24' } }));
    expect(after.nextCheck).toEqual({ date: '2026-12-24', rule: null, what: null, earningsSymbol: null, setOn: NIGHT });
  });

  it('no moved date (null): the old next check stays exactly as it is, with no night added', () => {
    const plan = followed();
    const old = structuredClone(plan.nextCheck);
    const after = checkedPlanOf(plan, args({ nextCheck: null }));
    expect(after.nextCheck).toEqual(old);
    expect(after.nextCheck).not.toHaveProperty('setOn');
    // and one an earlier check set keeps that earlier night
    const set = checkedPlanOf(plan, args({ nextCheck: { date: '2026-12-24', rule: 'interval', earningsSymbol: null } }));
    const kept = checkedPlanOf(set, nightArgs('2026-12-18'));
    expect(kept.nextCheck).toEqual({ date: '2026-12-24', rule: 'interval', what: 'Whether the next report shows orders still rising.', earningsSymbol: null, setOn: NIGHT });
    expect(kept.rev).toBe(3);
  });

  it.each([['soon'], ['2026-02-30'], [null], [undefined], [20261224]])('a moved date of %j is not a calendar day: it throws', (date) => {
    expect(() => checkedPlanOf(followed(), args({ nextCheck: { date, rule: 'interval' } }))).toThrow(/a moved check date is a calendar day/);
  });
});

describe('checkedPlanOf: only code ends a plan', () => {
  it('ended by code: the status, who ended it and why, the story line handed in, the broken health, the revision; the date is not moved', () => {
    const plan = followed();
    const after = checkedPlanOf(plan, args({ result: 'wrong_if', health: BROKEN, ends: ENDS }));
    expect(after.status).toBe('ended');
    expect(after.ended).toEqual({ at: NOW, by: 'code', reason: 'wrong_if_price' });
    expect(after.story).toEqual([...plan.story, { at: NOW, day: '2026-12-18', code: 'ended_by_code', text: ENDED_LINE }]);
    expect(after.health).toEqual({ state: 'broken', at: CLOSE, reason: 'price_hit', strainedChecks: 0, calmChecks: 0 });
    expect(after.lastCheck).toEqual({ night: NIGHT, checkId: 'check-1', at: NOW, result: 'wrong_if' });
    expect([after.rev, after.nextCheck]).toEqual([2, plan.nextCheck]);
  });

  it('the story line is the one handed in, word for word: this function writes no words of its own', () => {
    const after = checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: { ...ENDS, storyLine: 'Ended by its wrong-if on Monday, January 4, 2027.' } }));
    expect(after.story.at(-1).text).toBe('Ended by its wrong-if on Monday, January 4, 2027.');
  });

  it('what the check itself hands over (with the day, the close and the level beside) ends the plan the same way: the day of the close is kept, and none of the rest', () => {
    const whole = { ...ENDS, at: NOW, day: NIGHT, close: 431.2, level: 435.54, side: 'below' };
    const after = checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: whole }));
    expect(after.ended).toEqual({ at: NOW, by: 'code', reason: 'wrong_if_price', day: NIGHT });
    // a close older than the night checked (nights a run missed) keeps its own day
    expect(checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: { ...whole, day: '2026-12-15' } })).ended.day).toBe('2026-12-15');
  });

  it.each([[undefined], [null], [''], ['soon'], ['2026-02-30'], [20261217], [{ day: NIGHT }]])('a day of %j is no calendar day: the plan still ends, with no day', (day) => {
    const after = checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: { ...ENDS, day } }));
    expect([after.status, after.ended]).toEqual(['ended', { at: NOW, by: 'code', reason: 'wrong_if_price' }]);
  });

  it.each([['player'], ['model'], ['monitor'], ['Code'], [''], [null], [undefined]])('ended by %j throws: nothing but code ends a plan here', (by) => {
    expect(() => checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: { ...ENDS, by } }))).toThrow(/only code ends a plan/);
  });

  it('an end with no reason, or with no story line, throws', () => {
    for (const ends of [{ by: 'code', storyLine: ENDED_LINE }, { by: 'code', reason: ' ', storyLine: ENDED_LINE }, { by: 'code', reason: 'wrong_if_price' }, { by: 'code', reason: 'wrong_if_price', storyLine: '' }, {}, 'code', true]) {
      expect(() => checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends })), JSON.stringify(ends)).toThrow(/only code ends a plan/);
    }
  });

  it.each([['holding', HOLDING], ['strained', STRAINED], ['not_checked', { state: 'not_checked', reason: 'news_not_read' }]])('an end beside a health of %s throws: a plan code ends is broken', (_word, health) => {
    expect(() => checkedPlanOf(followed(), args({ result: 'wrong_if', health, ends: ENDS }))).toThrow(/a plan is broken when code ends it, and only then/);
  });

  it('a broken health with no end throws: a plan is never left broken and still followed', () => {
    expect(() => checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: null }))).toThrow(/a plan is broken when code ends it, and only then/);
    expect(() => checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN }))).toThrow(/a plan is broken when code ends it, and only then/);
  });

  it('a story that is already full keeps its first line and the newest, the ended line last', () => {
    const story = Array.from({ length: PLAN_STORY_MAX }, (_, k) => ({ at: SAVE, day: '2026-12-16', code: 'started', text: `line ${k + 1}` }));
    const after = checkedPlanOf(followed({ story }), args({ result: 'wrong_if', health: BROKEN, ends: ENDS }));
    expect(after.story).toHaveLength(PLAN_STORY_MAX);
    expect([after.story[0].text, after.story[1].text, after.story.at(-1).text]).toEqual(['line 1', 'line 3', ENDED_LINE]);
  });
});

describe('checkedPlanOf: what we know', () => {
  const formEntry = { kind: 'fact', symbol: 'DE', text: 'The company reported higher orders.', source: { from: 'form', url: 'https://finance.example.com/made-up/1', publishedDate: '2026-12-01', findingId: 'f-1' }, addedAt: SAVE };
  const m1 = monitorEntry(1, '2026-12-10T12:00:00.000Z');
  const m2 = monitorEntry(2, '2026-12-11T12:00:00.000Z');
  const m3 = monitorEntry(3, NOW);

  it('an entry to add goes on the end; with none, the list is as it was', () => {
    const plan = followed({ known: [formEntry, m1] });
    expect(checkedPlanOf(plan, args({ known: { add: m3, drop: null } })).known).toEqual([formEntry, m1, m3]);
    expect(checkedPlanOf(plan, args({ known: { add: null, drop: null } })).known).toEqual([formEntry, m1]);
    expect(checkedPlanOf(plan, args({ known: null })).known).toEqual([formEntry, m1]);
    expect(checkedPlanOf(plan, args()).known).toEqual([formEntry, m1]);
  });

  it('an entry to drop leaves, and the new one is added after it has left', () => {
    const plan = followed({ known: [formEntry, m1, m2] });
    expect(checkedPlanOf(plan, args({ known: { add: m3, drop: m1 } })).known).toEqual([formEntry, m2, m3]);
    expect(checkedPlanOf(plan, args({ known: { add: null, drop: m2 } })).known).toEqual([formEntry, m1]);
  });

  it('only one of the check\'s own entries can be dropped: a form\'s entry with the same link and time stays', () => {
    // the form's entry shares m1's link here; the drop names that link and the form entry's own time
    const plan = followed({ known: [formEntry, m1] });
    const after = checkedPlanOf(plan, args({ known: { add: null, drop: { source: { from: 'monitor', url: formEntry.source.url }, addedAt: formEntry.addedAt } } }));
    expect(after.known).toEqual([formEntry, m1]);
  });

  it('a drop that matches nothing (another link, or another time) changes nothing; one entry at most leaves', () => {
    const plan = followed({ known: [formEntry, m1, m2] });
    expect(checkedPlanOf(plan, args({ known: { add: null, drop: monitorEntry(9, m1.addedAt) } })).known).toEqual([formEntry, m1, m2]);
    expect(checkedPlanOf(plan, args({ known: { add: null, drop: { ...m1, addedAt: '2026-12-10T12:00:00.001Z' } } })).known).toEqual([formEntry, m1, m2]);
    const twice = followed({ known: [m1, m1, m2] });
    expect(checkedPlanOf(twice, args({ known: { add: null, drop: m1 } })).known).toEqual([m1, m2]);
  });

  it('a plan whose list is missing gets a list', () => {
    expect(checkedPlanOf(followed({ known: undefined }), args()).known).toEqual([]);
    expect(checkedPlanOf(followed({ known: null }), args({ known: { add: m3, drop: null } })).known).toEqual([m3]);
  });
});

describe('checkedPlanOf: a plan that is not being followed is returned as it is', () => {
  it('an ended plan, by the player or by code: the same object, nothing raised, nothing written', () => {
    const byPlayer = followed({ status: 'ended', ended: { at: SAVE, by: 'player', reason: 'player_stopped' }, rev: 2 });
    const byCode = checkedPlanOf(followed(), args({ result: 'wrong_if', health: BROKEN, ends: ENDS }));
    for (const plan of [byPlayer, byCode]) {
      const before = structuredClone(plan);
      const out = checkedPlanOf(plan, nightArgs('2026-12-18', { result: 'strained', health: STRAINED }));
      expect(out).toBe(plan);
      expect(out).toEqual(before);
    }
  });

  it('any status but "following" too, and no plan at all; even with nothing else handed in', () => {
    for (const status of ['paused', '', null, undefined, 'Following']) {
      const plan = followed({ status });
      expect(checkedPlanOf(plan, {})).toBe(plan);
    }
    expect(checkedPlanOf(null, {})).toBe(null);
    expect(checkedPlanOf(undefined, {})).toBe(undefined);
  });

  it('planted: the same call on a followed plan does change it', () => {
    const plan = followed();
    const out = checkedPlanOf(plan, nightArgs('2026-12-18', { result: 'strained', health: STRAINED }));
    expect(out).not.toBe(plan);
    expect([out.rev, out.health.state]).toEqual([2, 'strained']);
  });
});

describe('checkedPlanOf: a check leaves a plan not checked only when it was not checked before', () => {
  const GAP = { state: 'not_checked', reason: 'news_not_read', strainedChecks: 0, calmChecks: 0 };

  it('the health words are the four the plan file knows', () => {
    expect(PLAN_HEALTH_STATES).toEqual(['not_checked', 'holding', 'strained', 'broken']);
  });

  it('a first check whose result is a gap, on a plan never checked: it stays not checked, with the night\'s close, the gap\'s reason, the last check and the revision', () => {
    const plan = followed();
    expect(plan.health.state).toBe('not_checked');
    const after = checkedPlanOf(plan, args({ result: 'data_gap', health: GAP, nextCheck: { date: '2026-12-18', rule: 'interval', earningsSymbol: null } }));
    expect(after.health).toEqual({ state: 'not_checked', at: CLOSE, reason: 'news_not_read', strainedChecks: 0, calmChecks: 0 });
    expect(after.lastCheck).toEqual({ night: NIGHT, checkId: 'check-1', at: NOW, result: 'data_gap' });
    expect([after.rev, after.status, after.nextCheck.setOn]).toEqual([2, 'following', NIGHT]);
  });

  it('a second gap on the same never-read plan: still not checked, the newer night\'s close', () => {
    const one = checkedPlanOf(followed(), args({ result: 'data_gap', health: GAP }));
    const two = checkedPlanOf(one, nightArgs('2026-12-18', { result: 'data_gap', health: { ...GAP, reason: 'reading_not_finished' } }));
    expect(two.health).toEqual({ state: 'not_checked', at: '2026-12-18T21:00:00.000Z', reason: 'reading_not_finished', strainedChecks: 0, calmChecks: 0 });
    expect(two.rev).toBe(3);
  });

  it('a plan with no health at all counts as never checked', () => {
    const after = checkedPlanOf(followed({ health: undefined }), args({ result: 'data_gap', health: GAP }));
    expect(after.health.state).toBe('not_checked');
  });

  it.each([
    ['holding', { state: 'holding', at: CLOSE, reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 }],
    ['strained', { state: 'strained', at: CLOSE, reason: 'model_strained', strainedChecks: 1, calmChecks: 0 }],
  ])('a plan that was %s is never put back to not checked: it throws', (_word, health) => {
    const plan = followed({ health, rev: 3 });
    expect(() => checkedPlanOf(plan, nightArgs('2026-12-18', { result: 'data_gap', health: GAP }))).toThrow(TypeError);
    expect(() => checkedPlanOf(plan, nightArgs('2026-12-18', { result: 'data_gap', health: GAP }))).toThrow(/a check never puts a plan back to not checked/);
    // planted: the same gap check that leaves the health as it was is taken
    const kept = checkedPlanOf(plan, nightArgs('2026-12-18', { result: 'data_gap', health: { state: health.state, reason: health.reason, strainedChecks: health.strainedChecks, calmChecks: health.calmChecks } }));
    expect([kept.health.state, kept.rev]).toEqual([health.state, 4]);
  });

  it('once a check has left a never-checked plan holding, a later one cannot put it back', () => {
    const held = checkedPlanOf(followed(), args());
    expect(() => checkedPlanOf(held, nightArgs('2026-12-18', { result: 'data_gap', health: GAP }))).toThrow(/a check never puts a plan back to not checked/);
  });

  it.each([['checked'], ['Holding'], ['ended'], [''], [null], [undefined]])('a health word of %j is not one the plan file knows: it throws, whatever the plan was', (state) => {
    for (const plan of [followed(), followed({ health: { state: 'holding', at: CLOSE, reason: null, strainedChecks: 0, calmChecks: 0 } })]) {
      expect(() => checkedPlanOf(plan, args({ health: { state, reason: 'x' } }))).toThrow(/a check leaves a plan holding, strained or broken, or as it was/);
    }
    expect(() => checkedPlanOf(followed(), args({ health: null }))).toThrow(TypeError);
  });
});

describe('checkedPlanOf: what it must be handed', () => {
  it.each([
    ['a time that is not one', { nowIso: 'this morning' }, /needs the check's time/],
    ['no time', { nowIso: undefined }, /needs the check's time/],
    ['a night that is not a calendar day', { night: 'last night' }, /needs the night and its close/],
    ['a night that is no day of the calendar', { night: '2026-02-30' }, /needs the night and its close/],
    ['a close that is another night\'s', { nightCloseIso: '2026-12-18T21:00:00.000Z' }, /needs the night and its close/],
    ['no close', { nightCloseIso: undefined }, /needs the night and its close/],
    ['no check id', { checkId: '' }, /needs the check's id and its result/],
    ['no result', { result: undefined }, /needs the check's id and its result/],
  ])('%s: it throws', (_title, patch, message) => {
    expect(() => checkedPlanOf(followed(), args(patch))).toThrow(TypeError);
    expect(() => checkedPlanOf(followed(), args(patch))).toThrow(message);
  });

  it('a short day\'s close (1:00 PM Eastern) is that night\'s close', () => {
    const after = checkedPlanOf(followed(), args({ night: '2026-12-24', nightCloseIso: '2026-12-24T18:00:00.000Z', nowIso: '2026-12-25T12:00:00.000Z' }));
    expect([after.health.at, after.lastCheck.night]).toEqual(['2026-12-24T18:00:00.000Z', '2026-12-24']);
  });
});
