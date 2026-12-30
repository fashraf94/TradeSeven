// src/components/CommandCenter/hub/guideModel.test.js
//
// The guide's part model against the table of its Phase 0 report (section 2), row by row and in that order; Meet's locks; what a run's plans,
// the pointers and the first Follow take from the tab. That each offered archetype has a pattern the plan page's reader finds is held beside
// that reader (guideExamples.test.js under api/), and the short name of every company the server can name in the test of the server's own list:
// nothing out here may read either.

import { describe, expect, it, vi } from 'vitest';

// The service that reads the tab's answer builds its client on the app's sign-in, which this file never asks for anything.
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { plansViewOf } from '../../../services/directionPlansService';
import { GUIDE_COPY } from './guideCopy';
import {
  GUIDE_ARCHETYPES, GUIDE_LINES as LINE, GUIDE_PARTS as PART, MEET_STATES, archetypeNowOf, broughtOf, canStartOf, companyOf, draftOf, guideAtOf, hasFollowed, hasPattern, lockRefusalOf, meetOf, namesAreButtons, otherPlanOf, pointName, pointsOf, stockOf, takenOf, toChooseOf, typedInto, typedOf, walkOf,
} from './guideModel';

const NOTICE = { version: 2, title: 'T', paragraphs: ['P'], button: 'Start', ready: true, accepted: true };
const choose = (id, more = {}) => ({ kind: 'choose', sessionId: id, symbol: 'PWR', name: 'Quanta', idea: 'It builds power lines.', ...more });
const followed = (id, more = {}) => ({ kind: 'followed', planId: id, rev: 1, symbol: 'PWR', name: 'Quanta', ...more });
const runIs = (state, more = {}) => ({ runId: 'r1', direction: 'power', state, forms: [], leftOut: [], finished: 0, message: null, ...more });
/** The tab's answer as the service hands it on. */
const viewIs = ({ rows = [], run = null, toChoose = rows.filter((r) => r.kind === 'choose').length, following = 0, notice = NOTICE, pilot = true, usedToday = 0, blocked = null } = {}) => plansViewOf({
  plansTab: true, pilot, notice, runs: { usedToday, perDay: 2 }, directionMax: 500, offers: [], run, rows, counts: { toChoose, following, max: 5 }, blocked,
});
const TF = 'momentum_chaser';
const at = (view, more = {}) => guideAtOf({ view, archetype: TF, ...more });
const finishedForm = { sessionId: 's1', symbol: 'PWR', name: 'Quanta', state: 'finished', parts: [] };

describe('the part, from the first row that fits', () => {
  it('a plan followed, by this visit\'s first Follow too, is today\'s tab: part 5 is Monitoring\'s, over the plan\'s row', () => {
    const view = viewIs({ rows: [followed('s1')], following: 1 });
    expect(at(view, { over: true })).toBeNull();
    expect(at(view)).toBeNull();
    expect(Object.values(LINE)).not.toContain('end');
  });

  it('the "over" mark is today\'s tab in every other state', () => {
    for (const view of [viewIs(), viewIs({ notice: { ...NOTICE, accepted: false } }), viewIs({ run: runIs('filling') }), viewIs({ rows: [choose('s1')] })]) {
      expect(at(view)).not.toBeNull();
      expect(at(view, { over: true })).toBeNull();
    }
  });

  it('nothing is drawn on no answer, on a notice that is not ready, or when none is asked for', () => {
    expect(at(null)).toBeNull();
    expect(at(plansViewOf({}))).toBeNull();
    expect(at(viewIs({ notice: { ...NOTICE, ready: false, accepted: false } }))).toBeNull();
    expect(at(viewIs({ notice: null }))).toBeNull();
    expect(at(viewIs({ notice: null, pilot: false }))).toBeNull();
  });

  it('the notice is due: Meet', () => {
    expect(at(viewIs({ notice: { ...NOTICE, accepted: false } }))).toEqual({ part: PART.MEET, line: null });
  });

  it('accepted, and the answer still holds none of the player\'s plans: no guide yet', () => {
    expect(at(plansViewOf({ plansTab: true, pilot: true, notice: NOTICE, runs: { usedToday: 0, perDay: 2 } }))).toBeNull();
  });

  it('a player who followed a plan before never sees it: one followed, or one stopped since', () => {
    for (const view of [viewIs({ rows: [followed('s1'), choose('s2')], following: 1 }), viewIs({ rows: [followed('s1', { ended: 'You stopped following it.' })], following: 0 }), viewIs({ following: 1 })]) {
      expect(at(view)).toBeNull();
      expect(hasFollowed(view)).toBe(true);
    }
    expect(hasFollowed(viewIs({ rows: [choose('s2')] }))).toBe(false);
  });

  it('a run that is going wins over plans to choose from', () => {
    const view = viewIs({ rows: [choose('s0')], run: runIs('filling') });
    expect(at(view, { moves: true })).toEqual({ part: PART.WORK, line: LINE.WAIT });
  });

  it('G5 only while the agents are at work, and only for an archetype with a pattern', () => {
    const view = viewIs({ run: runIs('finding') });
    expect(at(view, { moves: true }).line).toBe(LINE.WAIT);
    expect(at(view, { moves: false })).toEqual({ part: PART.WORK, line: null });
    expect(at(view, { moves: true, archetype: 'degen' }).line).toBeNull();
    expect(at(view, { moves: true, archetype: null }).line).toBeNull();
  });

  it('a run that ended and is still drawn stays part 3, with no word about the wait', () => {
    const view = viewIs({ rows: [choose('s1')], run: runIs('done', { forms: [finishedForm], finished: 1, ending: 'all_finished' }) });
    expect(at(view, { held: true })).toEqual({ part: PART.WORK, line: null });
    expect(at(view)).toEqual({ part: PART.READ, line: LINE.READ_ONE });
  });

  it('plans to choose from: part 4, "one" or "it" by the server\'s count', () => {
    expect(at(viewIs({ rows: [choose('s1')] }))).toEqual({ part: PART.READ, line: LINE.READ_ONE });
    expect(at(viewIs({ rows: [choose('s1'), choose('s2')] }))).toEqual({ part: PART.READ, line: LINE.READ_SEVERAL });
  });

  it('a run that finished a plan whose row is not here yet is part 4, never "nothing this time", and that plan is counted', () => {
    const second = { ...finishedForm, sessionId: 's2' };
    const over = (...forms) => runIs('done', { forms: [...forms, { ...finishedForm, sessionId: 's9', state: 'not_finished' }], finished: forms.length, ending: 'some_finished' });
    expect(at(viewIs({ run: over(finishedForm) }))).toEqual({ part: PART.READ, line: LINE.READ_ONE });
    expect(at(viewIs({ run: over(finishedForm, second) }))).toEqual({ part: PART.READ, line: LINE.READ_SEVERAL });
    // One of the two is on the board; one from another day and one that is still to come; and with its row here a plan is counted once.
    expect(toChooseOf(viewIs({ rows: [choose('s1')], run: over(finishedForm, second) }))).toBe(2);
    expect(at(viewIs({ rows: [choose('s0')], run: over(finishedForm) })).line).toBe(LINE.READ_SEVERAL);
    expect(at(viewIs({ rows: [choose('s1')], run: over(finishedForm) })).line).toBe(LINE.READ_ONE);
    // What a run that goes has finished so far is on its own panel.
    expect(toChooseOf(viewIs({ run: runIs('filling', { forms: [finishedForm], finished: 1 }) }))).toBe(0);
  });

  it('a plan that a read made after the run\'s end does not hold has left the board: nothing is on its way, so nothing says to open it', () => {
    // A run that stood still for seven days is stopped, and a plan leaves the board seven days after it was finished.
    const stopped = viewIs({ run: runIs('stopped', { forms: [finishedForm, { ...finishedForm, sessionId: 's2', state: 'not_finished' }], finished: 1, ending: 'week', message: 'It stood still.' }) });
    expect(at(stopped, { endOf: 'r1' })).toEqual({ part: PART.THOUGHT, line: null });
    const two = viewIs({ rows: [choose('s2')], run: runIs('done', { forms: [finishedForm, { ...finishedForm, sessionId: 's2' }], finished: 2, ending: 'all_finished' }) });
    expect(at(two, { endOf: 'r1' })).toEqual({ part: PART.READ, line: LINE.READ_ONE });
    // That the read knew of another run's end says nothing of this one's.
    expect(at(two, { endOf: 'r0' })).toEqual({ part: PART.READ, line: LINE.READ_SEVERAL });
  });

  it('nothing yet: the thought, and G4 only when a start is possible', () => {
    expect(at(viewIs())).toEqual({ part: PART.THOUGHT, line: LINE.START });
    for (const code of ['research_paused', 'month_limit', 'budget_paused', 'step_limit', 'daily_limit']) {
      const view = viewIs({ blocked: { code, message: 'Closed.' } });
      expect(at(view), code).toEqual({ part: PART.THOUGHT, line: null });
      expect(canStartOf(view), code).toBe(false);
    }
    expect(at(viewIs({ usedToday: 2 })).line).toBeNull();
  });
});

describe('G7, the comfort after a run with no plan', () => {
  const ended = (ending, { run, ...more } = {}) => viewIs({ usedToday: 1, run: runIs('done', { ending, message: 'The server\'s own line.', ...run }), ...more });

  it('after the two endings it is true for, with a direction left', () => {
    for (const ending of ['no_company', 'nothing_verified']) expect(at(ended(ending)), ending).toEqual({ part: PART.THOUGHT, line: LINE.NOTHING });
  });

  it('with both of today\'s used it says tomorrow, by the server\'s refusal or by its numbers', () => {
    expect(at(ended('no_company', { usedToday: 2 })).line).toBe(LINE.NOTHING_BOTH_USED);
    expect(at(ended('nothing_verified', { usedToday: 2, blocked: { code: 'daily_limit', message: 'Used.' } })).line).toBe(LINE.NOTHING_BOTH_USED);
  });

  it('after any other ending there is none: a first look that failed, plans that failed, words too wide, the month, a code nobody knows', () => {
    for (const ending of ['first_look_failed', 'none_finished', 'not_researchable', 'closed', 'no_plan', 'month', 'week', 'something_new', undefined]) {
      expect(at(ended(ending)), String(ending)).toEqual({ part: PART.THOUGHT, line: null });
    }
  });

  it('none when no start is possible for another reason; a company that was left out takes nothing from it', () => {
    expect(at(ended('no_company', { blocked: { code: 'month_limit', message: 'Closed.' } })).line).toBeNull();
    const leftOut = [{ symbol: 'ETN', name: 'Eaton', line: 'Left out.' }];
    expect(at(ended('nothing_verified', { run: { leftOut } })).line).toBe(LINE.NOTHING);
    expect(at(ended('nothing_verified', { run: { leftOut }, blocked: { code: 'month_limit', message: 'Closed.' } })).line).toBeNull();
  });
});

// The go of 29 Dec 2026: "its sentence with 'Try a company the research found' stands only while the names are buttons. Where they are plain text,
// the strip says one of its other two lines."
describe('G7 when the run found companies all the same', () => {
  const named = [{ symbol: 'DAL', name: 'Delta Air Lines Inc', write: 'Delta Air Lines Inc' }];
  const startedFrom = { place: 'x', thought: 'Planes are full' };
  const found = ({ run, ...more } = {}) => viewIs({ usedToday: 1, run: runIs('done', { ending: 'no_company', message: 'The server\'s own line.', named, startedFrom, ...run }), ...more });
  const month = { code: 'month_limit', message: 'Closed.' };
  it.each([
    ['a start is possible, and the run began with a thought: buttons', {}, true, 'NOTHING_NAMED'],
    ['the run began without one: plain text', { run: { startedFrom: null } }, false, 'NOTHING'],
    ['both of today\'s used: plain text', { usedToday: 2 }, false, 'NOTHING_BOTH_USED'],
    ['the server says both are used: plain text', { usedToday: 2, blocked: { code: 'daily_limit', message: 'Used.' } }, false, 'NOTHING_BOTH_USED'],
    ['no start for another reason: plain text, and no word', { blocked: month }, false, null],
    ['the run named none', { run: { named: [] } }, false, 'NOTHING'],
    ['a first look that was not trusted: buttons, and no word of it, as today', { run: { ending: 'first_look_failed' } }, true, null],
  ])('%s', (_what, over, buttons, line) => {
    const view = found(over);
    expect([namesAreButtons(view), at(view)]).toEqual([buttons, { part: PART.THOUGHT, line: line === null ? null : LINE[line] }]);
  });
  it('no run, one that is going, and an answer of before the names: none are buttons', () => {
    for (const run of [runIs('finding', { named, startedFrom }), runIs('done', { ending: 'no_company', startedFrom }), null]) expect(namesAreButtons(viewIs({ usedToday: 1, run }))).toBe(false);
  });
});

describe('what was typed about each place, and what today\'s box has of it', () => {
  const typed = [['x', { text: ' Data centers ' }], ['x', { words: 'power' }], ['news', { text: 'The grid is old' }], ['news', { words: 'power lines' }], ['reddit', { text: 'My bill doubled' }]];
  const thoughts = typed.reduce((all, [place, part]) => typedInto(all, place, part), {});
  const x = { text: ' Data centers ', words: 'power' };
  const news = { text: 'The grid is old', words: 'power lines' };

  it('each keeps its own: a part typed anew leaves the other one, and every other place, as they are; nothing typed is an empty one', () => {
    expect(thoughts).toEqual({ x, news, reddit: { text: 'My bill doubled', words: '' } });
    expect(typedInto(thoughts, 'x', { text: 'T' })).toEqual({ ...thoughts, x: { ...x, text: 'T' } });
    expect([typedOf(thoughts, 'news'), typedOf(thoughts, 'tiktok')]).toEqual([news, { text: '', words: '' }]);
  });

  it('the direction typed last, with its thought as it reads now; a thought alone is none', () => {
    expect(draftOf({ thoughts, sent: null })).toEqual({ text: 'power lines', offer: null, from: { place: 'news', thought: 'The grid is old' } });
    expect(draftOf({ thoughts: typedInto(thoughts, 'x', { words: 'power plants' }), sent: null })).toEqual({ text: 'power plants', offer: null, from: { place: 'x', thought: 'Data centers' } });
    // The thought typed anew is not the direction typed anew.
    expect(draftOf({ thoughts: typedInto(thoughts, 'x', { text: 'T' }), sent: null }).text).toBe('power lines');
    expect(draftOf({ thoughts: typedInto(thoughts, 'news', { text: '' }), sent: null })).toEqual({ text: 'power lines', offer: null, from: null });
    expect(draftOf({ thoughts: typedInto(typedInto(thoughts, 'news', { text: '' }), 'news', { text: 'The grid is old' }), sent: null }).from).toEqual({ place: 'news', thought: 'The grid is old' });
    expect(draftOf({ thoughts: typedInto(thoughts, 'news', { words: ' ' }), sent: null }).text).toBe('power');
    for (const none of [{}, { reddit: { text: 'My bill doubled', words: '' } }]) expect(draftOf({ thoughts: none, sent: null })).toEqual({ text: '', offer: null, from: null });
  });

  it('until a start is settled it is the direction that was sent, whatever was typed since; one the server has is done with, and its screen', () => {
    const sent = { place: 'x', thought: 'Data centers' };
    // With what is in the box once the server has that one: the one that was typed last of what is left, or nothing.
    const next = { text: 'power lines', offer: null, from: { place: 'news', thought: 'The grid is old' } };
    expect(draftOf({ thoughts, sent })).toEqual({ text: 'power', offer: null, from: { place: 'x', thought: 'Data centers' }, next });
    expect(draftOf({ thoughts: { x }, sent }).next).toEqual({ text: '', offer: null, from: null });
    const left = { news, reddit: thoughts.reddit };
    expect(takenOf({ thoughts, open: { place: 'x', step: 'shape' }, sent })).toEqual({ thoughts: left, open: null, sent: null });
    expect(takenOf({ thoughts, open: { place: 'news', step: 'say' }, sent })).toEqual({ thoughts: left, open: { place: 'news', step: 'say' }, sent: null });
    expect(takenOf({ thoughts, open: null, sent })).toEqual({ thoughts: left, open: null, sent: null });
    // The same direction for another thought, typed since, is not the one the server has.
    const other = typedInto(thoughts, 'x', { text: 'T' });
    expect(takenOf({ thoughts: other, open: { place: 'x', step: 'say' }, sent })).toEqual({ thoughts: other, open: { place: 'x', step: 'say' }, sent: null });
    // From today's box, or from before the hub was left: nothing of the guide's was sent.
    expect(takenOf({ thoughts, open: { place: 'news', step: 'say' }, sent: null })).toEqual({ thoughts, open: { place: 'news', step: 'say' }, sent: null });
    expect(draftOf(takenOf({ thoughts, open: null, sent }))).toEqual(next);
  });
});

describe('the archetypes that are offered', () => {
  it('are the two of the founder\'s card, and each has a line and an example\'s line', () => {
    expect(GUIDE_ARCHETYPES).toEqual(['momentum_chaser', 'diversifier']);
    for (const code of GUIDE_ARCHETYPES) {
      expect(GUIDE_COPY.meet.one[code], code).toEqual(expect.any(String));
      expect(GUIDE_COPY.example.lead[code], code).toEqual(expect.any(Function));
    }
    expect(Object.keys(GUIDE_COPY.meet.one)).toEqual([...GUIDE_ARCHETYPES]);
    for (const code of ['degen', 'contrarian', 'analyst', null, undefined]) expect(hasPattern(code), String(code)).toBe(false);
  });
});

describe('Meet: what holds an archetype', () => {
  const agent = { id: 'a1', archetype: TF, activeBattleId: null };
  const has = { codeId: TF, name: 'Trend Follower' };
  const scope = (more = {}) => ({ agent, lock: { locked: false, endsAtMs: null }, lockFailed: false, ...more });
  const ENDS = Date.UTC(2026, 11, 30, 21);

  it('open: with a pattern the guide knows, or without one', () => {
    expect(meetOf({ scope: scope(), has })).toEqual({ pattern: true, lock: null, state: MEET_STATES.OPEN });
    expect(meetOf({ scope: scope(), has: { codeId: 'degen', name: 'Speculator' } })).toEqual({ pattern: false, lock: null, state: MEET_STATES.OPEN });
    expect(meetOf({ scope: scope(), has: null }).pattern).toBe(false);
  });

  it('only "no answer yet" waits: a read that failed, or a League that is hidden, holds nobody', () => {
    expect(meetOf({ scope: scope({ lock: null }), has }).state).toBe(MEET_STATES.CHECKING);
    expect(meetOf({ scope: scope({ lock: null, lockFailed: true }), has }).state).toBe(MEET_STATES.OPEN);
    expect(meetOf({ scope: scope({ lock: null, leagueHidden: true }), has }).state).toBe(MEET_STATES.OPEN);
  });

  it('a League week, with its day; without one when the calendar cannot say', () => {
    expect(meetOf({ scope: scope({ lock: { locked: true, endsAtMs: ENDS } }), has })).toMatchObject({ lock: { kind: 'week', day: 'Wed Dec 30' }, state: MEET_STATES.LOCKED });
    expect(meetOf({ scope: scope({ lock: { locked: true, endsAtMs: null } }), has }).lock).toEqual({ kind: 'week', day: null });
  });

  it('a game on the ranked agent; the week comes first when both hold, as on the server', () => {
    const playing = { ...agent, activeBattleId: 'b1' };
    expect(meetOf({ scope: scope({ agent: playing }), has })).toMatchObject({ lock: { kind: 'game', day: null }, state: MEET_STATES.LOCKED });
    expect(meetOf({ scope: scope({ agent: playing, lock: null }), has }).state).toBe(MEET_STATES.LOCKED);
    expect(meetOf({ scope: scope({ agent: playing, lock: { locked: true, endsAtMs: ENDS } }), has }).lock.kind).toBe('week');
  });

  it('a lock the server named when it refused a pick holds it too, with the day of its answer', () => {
    const now = scope({ lock: null, lockFailed: true });
    const week = lockRefusalOf({ status: 409, code: 'league_locked', payload: { lock: { endsAt: '2026-12-30T21:00:00.000Z' } } }, now);
    expect(meetOf({ scope: now, has, refused: week })).toEqual({ pattern: true, lock: { kind: 'week', day: 'Wed Dec 30' }, state: MEET_STATES.LOCKED });
    expect(lockRefusalOf({ status: 409, code: 'league_locked', payload: {} }, now)).toMatchObject({ kind: 'week', day: null });
    expect(lockRefusalOf({ status: 409, code: 'battle_active' }, now)).toMatchObject({ kind: 'game', day: null });
    for (const other of [{ status: 409, code: 'epoch_closed' }, { status: 429, code: 'rate_limited' }, { status: 500, code: 'battle_active' }, new Error('cut'), null]) expect(lockRefusalOf(other, now)).toBeNull();
  });

  it('and holds it only until the hub\'s own next read of that lock, which knows it, and knows when it is over', () => {
    const now = scope();
    const [week, game] = [{ status: 409, code: 'league_locked', payload: {} }, { status: 409, code: 'battle_active' }].map((error) => lockRefusalOf(error, now));
    const lockOf = (more, refused) => meetOf({ scope: scope({ agent: now.agent, lock: now.lock, ...more }), has, refused }).lock?.kind ?? null;
    const [record, lock] = [{ ...agent }, { ...now.lock }];
    expect([lockOf({}, week), lockOf({ agent: record }, week), lockOf({ lock }, week)]).toEqual(['week', 'week', null]);
    expect([lockOf({}, game), lockOf({ lock }, game), lockOf({ agent: record }, game)]).toEqual(['game', 'game', null]);
    expect(lockOf({ agent: { ...agent, activeBattleId: 'b1' } }, game)).toBe('game');
  });

  it('a pick this visit saved is the archetype they have, beside the record it was made on; the next record is asked alone, whatever it says', () => {
    const record = { ...agent, archetype: 'degen' };
    const saved = { to: 'diversifier', after: record };
    expect(archetypeNowOf(record, saved)).toEqual({ codeId: 'diversifier', name: 'Diversifier' });
    for (const archetype of ['diversifier', 'analyst', 'degen']) expect(archetypeNowOf({ ...record, archetype }, saved), archetype).toMatchObject({ codeId: archetype });
    expect(archetypeNowOf(agent)).toEqual(has);
    for (const none of [null, {}, { archetype: null }, { archetype: 'nothing_known' }]) expect(archetypeNowOf(none)).toBeNull();
  });
});

describe('what a run\'s plans, the pointers and the first Follow take', () => {
  const from = { place: 'x', thought: 'Data centers need power' };
  const done = (more = {}) => runIs('done', { forms: [finishedForm, { ...finishedForm, sessionId: 's2' }, { ...finishedForm, sessionId: 's3', state: 'not_finished' }], finished: 2, ending: 'some_finished', startedFrom: from, ...more });

  it('the thought and the run\'s first plan on the board, and how many of its plans are there', () => {
    const view = viewIs({ rows: [choose('s2', { name: 'Eaton' }), choose('s1'), choose('s9')], run: done() });
    expect(broughtOf(view)).toMatchObject({ runId: 'r1', from, plan: { sessionId: 's1' }, count: 2 });
  });

  it('none with no thought of the player\'s, none while the run goes, and none with no plan of it on the board', () => {
    expect(broughtOf(viewIs({ rows: [choose('s1')], run: done({ startedFrom: undefined }) }))).toBeNull();
    expect(broughtOf(viewIs({ rows: [choose('s1')], run: done({ state: 'filling' }) }))).toBeNull();
    expect(broughtOf(viewIs({ rows: [choose('s9')], run: done() }))).toBeNull();
    expect(broughtOf(viewIs())).toBeNull();
  });

  const facts = { sources: [{ text: 'a' }], saved: { wrongIf: 'orders fall' } };
  const page = { kind: 'choose', status: 'ready', facts };
  const row = choose('s1');
  const picture = (more) => ({ status: 'ready', picture: { state: 'found', candles: { days: [{}] }, pattern: 'pullback', steps: [{}], through: 1, levels: { stop: { value: 1 }, target: { value: 2 } }, line: null, ...more } });
  const names = (p) => pointsOf({ page, row, chart: picture(), archetype: TF, ...p }).map((point) => point.at);

  it('four pointers in their order; a place that is not on the page is skipped, and the last is always there', () => {
    expect(names({})).toEqual(['idea', 'wrong', 'pattern', 'follow']);
    expect(names({ row: { ...row, idea: null } })).toEqual(['wrong', 'pattern', 'follow']);
    expect(names({ page: { ...page, facts: { ...facts, saved: { wrongIf: null } } } })).toEqual(['idea', 'pattern', 'follow']);
    for (const chart of [null, { status: 'loading' }, { status: 'error' }, { status: 'refused', code: 'no_bar_tonight' }, picture({ candles: null })]) expect(names({ chart })).toEqual(['idea', 'wrong', 'follow']);
    expect(names({ archetype: 'degen' })).toEqual(['idea', 'wrong', 'follow']);
  });

  it('none before the plan\'s facts are there, nor on a plan that is followed', () => {
    expect(names({ page: { ...page, status: 'loading', facts: null } })).toEqual([]);
    expect(names({ page: { ...page, kind: 'followed' } })).toEqual([]);
  });

  it('what the chart shows: found with a stop and a target or without, a part, nothing; and nothing said of one that was not judged', () => {
    const seen = (more) => pointsOf({ page, row, chart: picture(more), archetype: TF }).find((point) => point.at === 'pattern');
    expect(seen({})).toMatchObject({ is: 'found', levels: true });
    expect(seen({ levels: { stop: { value: 1 }, target: { value: null } } })).toMatchObject({ is: 'found', levels: false });
    expect(seen({ state: 'nothing_yet', through: 1 })).toMatchObject({ is: 'part' });
    // Not one of its steps holds: there is nothing to play, and the page has no Play for it.
    expect(seen({ state: 'nothing_yet', through: 0, line: 'Nothing yet.' })).toMatchObject({ is: 'none' });
    expect(seen({ state: 'nothing_yet', pattern: null, line: 'Nothing yet.' })).toMatchObject({ is: 'none' });
    expect(seen({ state: 'not_judged', pattern: null, line: 'Not judged.' })).toBeUndefined();
  });

  const pointsBy = (list) => list.map((name) => (name === 'none' ? { at: 'pattern', is: 'none' } : { at: name }));
  const walk = (from, seen, ...list) => {
    const { now, next, place } = walkOf(pointsBy(list), { at: from, seen });
    return [now?.at ?? null, next?.at ?? null, place];
  };
  it('the one that stands is the one the player is at, or the next with a place; then the one after it, and how many are behind them', () => {
    expect(walk(null, [], 'idea', 'wrong', 'follow')).toEqual(['idea', 'wrong', 0]);
    expect(walk(null, [], 'wrong', 'follow')).toEqual(['wrong', 'follow', 0]);
    expect(walk('pattern', ['idea', 'wrong'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['pattern', 'follow', 2]);
    expect(walk('pattern', ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual(['follow', null, 2]);
    expect(walk('follow', ['idea', 'wrong', 'pattern'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['follow', null, 3]);
    // The one after it goes before one that is left behind it.
    expect(walk('wrong', [], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['wrong', 'pattern', 0]);
    expect(walk(null, [])).toEqual([null, null, 0]);
  });

  it('one that comes after the player went past its place takes nothing from under them, and is the next all the same: none is lost', () => {
    expect(walk('follow', ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual(['follow', null, 2]);
    expect(walk('follow', ['idea', 'wrong'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['follow', 'pattern', 2]);
    expect(walk('pattern', ['idea', 'wrong', 'follow'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['pattern', null, 3]);
    // Also with the last one behind them: nothing is left after it, and the one that came stands.
    expect(walk('follow', ['idea', 'wrong', 'follow'], 'idea', 'wrong', 'follow')).toEqual([null, null, 3]);
    expect(walk('follow', ['idea', 'wrong', 'follow'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['pattern', null, 3]);
  });

  it('while the chart is on its way the Follow is not asked for before it, unless the player went on to that; every other one stands', () => {
    const waiting = (at, seen, ...list) => { const { now, place } = walkOf(pointsBy(list), { at, seen, waits: true }); return [now?.at ?? null, place]; };
    expect(waiting(null, ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual([null, 2]);
    expect(waiting('wrong', ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual([null, 2]);
    expect(waiting('follow', ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual(['follow', 2]);
    expect(waiting(null, [], 'idea', 'wrong', 'follow')).toEqual(['idea', 0]);
    expect(waiting(null, ['idea'], 'idea', 'wrong', 'follow')).toEqual(['wrong', 1]);
  });

  it('never one twice: one that was answered by a press on Play is behind them as well, and when all are, none stands', () => {
    expect(walk('pattern', ['idea', 'wrong', 'pattern'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['follow', null, 3]);
    expect(walk(null, ['pattern'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['idea', 'wrong', 1]);
    expect(walk('pattern', ['idea', 'wrong', 'follow', 'pattern'], 'idea', 'wrong', 'pattern', 'follow')).toEqual([null, null, 4]);
  });

  it('that a plan has no pattern is another thing to say than that one was found: each is said once', () => {
    expect(walk(null, ['idea', 'wrong', 'pattern'], 'idea', 'wrong', 'none', 'follow')).toEqual(['pattern', 'follow', 2]);
    expect(walk(null, ['idea', 'wrong', 'none'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['pattern', 'follow', 2]);
    expect(walk(null, ['idea', 'wrong', 'none'], 'idea', 'wrong', 'none', 'follow')).toEqual(['follow', null, 3]);
    expect([{ at: 'pattern', is: 'none' }, { at: 'pattern', is: 'part' }, { at: 'pattern', is: 'found' }, { at: 'idea' }].map(pointName)).toEqual(['none', 'pattern', 'pattern', 'idea']);
  });

  it('the Evidence tab is named only when it has a source to show', () => {
    const sources = (list) => pointsOf({ page: { ...page, facts: { ...facts, sources: list } }, row, chart: null, archetype: TF })[0].sources;
    expect(sources([{ text: 'a' }])).toBe(true);
    expect(sources([])).toBe(false);
  });

  // Plain plan ideas, Part A (the plan thread's go of 27 Dec 2026, D3): "The guide's pointer: with an opening AND a sells line, the approved new
  // line whole. With an opening and NO sells line, only that line's first sentence ... Today's guide line stays only for a plan with no opening
  // (a company or ticker alone)."
  it('the first pointer says which of its three lines is true of the plan: an opening over the line on what the company sells, an opening alone, or neither', () => {
    const first = (more) => pointsOf({ page, row: { ...row, ...more }, chart: null, archetype: TF })[0];
    const thought = { direction: 'The grid is full', cameFrom: { kind: 'thought', offerId: null } };
    expect(first({ ...thought, sells: 'It builds power lines.' })).toMatchObject({ at: 'idea', opens: 'sells' });
    expect(first({ ...thought, sells: null })).toMatchObject({ at: 'idea', opens: 'alone' });
    // an opening stands where no line of today's would: the pointer has its place all the same
    expect(first({ ...thought, sells: null, idea: null })).toMatchObject({ at: 'idea', opens: 'alone' });
    for (const cameFrom of [{ kind: 'area', offerId: null }, { kind: 'offered', offerId: 'nuclear-power' }, { kind: 'offered', offerId: 'an-id-with-no-sentence' }]) {
      expect(first({ direction: 'Nuclear power', cameFrom, sells: 'It builds power lines.' }).opens, JSON.stringify(cameFrom)).toBe('sells');
    }
    // a company or a ticker alone, and a row that does not say where it came from: today's line, as before
    expect(first({ direction: null, cameFrom: { kind: 'company', offerId: null }, sells: 'It builds power lines.' })).toMatchObject({ at: 'idea', opens: null });
    expect(first({})).toMatchObject({ at: 'idea', opens: null });
    expect(names({ row: { ...row, idea: null, cameFrom: { kind: 'company', offerId: null } } })).toEqual(['wrong', 'pattern', 'follow']);
    // which line it is never moves the Evidence tab's half of today's line
    expect(first({ ...thought, sells: 'It builds power lines.' }).sources).toBe(true);
  });

  it('the other plan is never the one just followed, whose row can still be on the list', () => {
    expect(otherPlanOf([choose('s1'), choose('s2')], 's1').sessionId).toBe('s2');
    expect(otherPlanOf([choose('s1'), followed('s3')], 's1')).toBeNull();
  });

  it('a stock is said by its short name: no article, no legal form, no kind of share; its company by the whole one', () => {
    const said = { 'The Boeing Company': 'Boeing', 'The Home Depot Inc': 'Home Depot', 'Eli Lilly and Company': 'Eli Lilly', 'JPMorgan Chase & Co': 'JPMorgan Chase', 'Linde plc Ordinary Shares': 'Linde', 'GE Vernova LLC': 'GE Vernova', 'Energy Transfer LP': 'Energy Transfer', 'Toyota Motor Corporation ADR': 'Toyota Motor', 'Arm Holdings plc American Depositary Shares': 'Arm Holdings', 'Central Garden & Pet Company A': 'Central Garden & Pet', 'Quanta Services': 'Quanta Services', 'Ingersoll Rand': 'Ingersoll Rand', 'Theravance': 'Theravance', 'British American Tobacco p.l.c.': 'British American Tobacco', 'LuxExperience B.V.': 'LuxExperience', 'Bending Spoons S.p.A.': 'Bending Spoons', 'Eni SpA ADR': 'Eni', 'Equinor ASA ADR': 'Equinor', 'Genmab AS': 'Genmab', 'Banco Bradesco S/A ADR': 'Banco Bradesco', 'Fomento Economico Mexicano S.A.B. de C.V.': 'Fomento Economico Mexicano', 'Grupo Televisa SAB ADR': 'Grupo Televisa', 'Vericel Corp Ord': 'Vericel', 'Hesai Group Sponsored ADR': 'Hesai Group', 'Colliers International Group Inc Bats': 'Colliers International Group', 'Anthropic, PBC Class A Common Stock': 'Anthropic', 'Telkom Indonesia (Persero) Tbk PT ADR Rep 100 B': 'Telkom Indonesia', 'ZTO Express (Cayman) Inc': 'ZTO Express', 'Flagstar Bank, National Association': 'Flagstar Bank', 'Smith & Nephew SNATS Inc': 'Smith & Nephew', 'Liberty Media Corporation Series A Liberty Formula One Common Stock': 'Liberty Media', 'Liberty Live Holdings, Inc. Series C Liberty Live Group Common Stock': 'Liberty Live Holdings' };
    for (const [name, short] of Object.entries(said)) expect([stockOf({ name, symbol: 'S' }), companyOf({ name, symbol: 'S' })], name).toEqual([short, name]);
    expect([stockOf({ name: null, symbol: 'PWR' }), companyOf({ name: null, symbol: 'PWR' })]).toEqual(['PWR', 'PWR']);
    // A name of which nothing would be left stays as it is.
    expect(stockOf({ name: '& Co.', symbol: 'AND' })).toBe('& Co.');
  });

  it('a word that belongs to the name people say stays in it: without it the rest is another word', () => {
    const said = { 'Southern Company': 'Southern Company', 'The Southern Co.': 'Southern Co.', 'News Corp B': 'News Corp', 'News Corporation Class A': 'News Corporation', 'People Incorporated': 'People Incorporated', 'Pool Corporation': 'Pool Corporation', 'TMC the metals company Inc': 'TMC the metals company', 'Match Group Inc': 'Match Group', 'Simon Property Group Inc': 'Simon Property Group', 'On Holding Ltd': 'On Holding', 'City Holding Company': 'City Holding', 'Vertiv Holdings Co': 'Vertiv Holdings', 'Amazon.com, Inc.': 'Amazon.com', 'Alarm.com Holdings Inc': 'Alarm.com Holdings' };
    for (const [name, short] of Object.entries(said)) expect(stockOf({ name, symbol: 'S' }), name).toBe(short);
  });
});
