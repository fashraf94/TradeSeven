// src/components/CommandCenter/hub/guideModel.test.js
//
// The guide's part model against the table of its Phase 0 report (section 2), row by row and in that order; Meet's locks; what a run's plans,
// the pointers and the first Follow take from the tab. The pattern half is held to the server's own list of what the plan page can read.

import { describe, expect, it, vi } from 'vitest';

// The service that reads the tab's answer builds its client on the app's sign-in, which this file never asks for anything.
vi.mock('../../../utils/fetchWithAuth', () => ({ fetchWithAuth: vi.fn() }));

import { FAMILIES } from '../../../../api/_utils/archetypeRead/families.js';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { plansViewOf } from '../../../services/directionPlansService';
import { GUIDE_COPY } from './guideCopy';
import {
  GUIDE_ARCHETYPES, GUIDE_LINES as LINE, GUIDE_PARTS as PART, MEET_STATES, archetypeNowOf, broughtOf, canStartOf, companyOf, guideAtOf, hasFollowed, hasPattern, lockRefusalOf, meetOf, otherPlanOf, pointsOf, stockOf, toChooseOf, walkOf,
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
  it('this visit\'s first Follow shows part 5, also with the "over" mark that same Follow wrote', () => {
    const view = viewIs({ rows: [followed('s1')], following: 1 });
    expect(at(view, { over: true, after: { id: 's1' } })).toEqual({ part: PART.FOLLOW, line: LINE.END });
    expect(at(view, { over: true })).toBeNull();
    expect(at(view)).toBeNull();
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

describe('the archetypes that are offered', () => {
  it('are the two of the founder\'s card, and each has a pattern the plan page reads, a line and an example\'s line', () => {
    expect(GUIDE_ARCHETYPES).toEqual(['momentum_chaser', 'diversifier']);
    const read = Object.values(FAMILIES).map((family) => family.archetype);
    for (const code of GUIDE_ARCHETYPES) {
      expect(read, code).toContain(code);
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
    expect(meetOf({ scope: scope({ lock: null }), has, leagueHidden: true }).state).toBe(MEET_STATES.OPEN);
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
    expect(seen({ state: 'nothing_yet', pattern: null, line: 'Nothing yet.' })).toMatchObject({ is: 'none' });
    expect(seen({ state: 'not_judged', pattern: null, line: 'Not judged.' })).toBeUndefined();
  });

  const walk = (point, seen, ...at) => {
    const { now, next, place } = walkOf(at.map((name) => ({ at: name })), { point, seen });
    return [now?.at ?? null, next?.at ?? null, place];
  };
  it('the one that stands is the one the player is at, or the next with a place; then the one after it, and how many are behind them', () => {
    expect(walk(null, [], 'idea', 'wrong', 'follow')).toEqual(['idea', 'wrong', 0]);
    expect(walk(null, [], 'wrong', 'follow')).toEqual(['wrong', 'follow', 0]);
    expect(walk('pattern', ['idea', 'wrong'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['pattern', 'follow', 2]);
    expect(walk('pattern', ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual(['follow', null, 2]);
    expect(walk('follow', ['idea', 'wrong', 'pattern'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['follow', null, 3]);
    expect(walk(null, [])).toEqual([null, null, 0]);
  });

  it('one that comes after the player went past its place takes nothing from under them, and is the next all the same: none is lost', () => {
    expect(walk('follow', ['idea', 'wrong'], 'idea', 'wrong', 'follow')).toEqual(['follow', null, 2]);
    expect(walk('follow', ['idea', 'wrong'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['follow', 'pattern', 2]);
    expect(walk('pattern', ['idea', 'wrong', 'follow'], 'idea', 'wrong', 'pattern', 'follow')).toEqual(['pattern', null, 3]);
  });

  it('the Evidence tab is named only when it has a source to show', () => {
    const sources = (list) => pointsOf({ page: { ...page, facts: { ...facts, sources: list } }, row, chart: null, archetype: TF })[0].sources;
    expect(sources([{ text: 'a' }])).toBe(true);
    expect(sources([])).toBe(false);
  });

  it('the other plan is never the one just followed, whose row can still be on the list', () => {
    expect(otherPlanOf([choose('s1'), choose('s2')], 's1').sessionId).toBe('s2');
    expect(otherPlanOf([choose('s1'), followed('s3')], 's1')).toBeNull();
  });

  it('a stock is said by its short name: no article, no legal form, no kind of share; its company by the whole one', () => {
    const said = { 'The Boeing Company': 'Boeing', 'The Home Depot Inc': 'Home Depot', 'Eli Lilly and Company': 'Eli Lilly', 'JPMorgan Chase & Co': 'JPMorgan Chase', 'Amazon.com, Inc.': 'Amazon', 'Linde plc Ordinary Shares': 'Linde', 'GE Vernova LLC': 'GE Vernova', 'Quanta Services': 'Quanta Services', 'Ingersoll Rand': 'Ingersoll Rand', 'Theravance': 'Theravance' };
    for (const [name, short] of Object.entries(said)) expect([stockOf({ name, symbol: 'S' }), companyOf({ name, symbol: 'S' })], name).toEqual([short, name]);
    expect([stockOf({ name: null, symbol: 'PWR' }), companyOf({ name: null, symbol: 'PWR' })]).toEqual(['PWR', 'PWR']);
    // A name of which nothing would be left stays as it is.
    expect(stockOf({ name: '.com', symbol: 'DOT' })).toBe('.com');
  });

  it('and so for each of the game\'s companies: a part of its name, as it is written there, that reads on in a sentence', () => {
    for (const [symbol, name] of Object.entries(GAME_COMPANY_NAMES)) {
      const short = stockOf({ name, symbol });
      expect(name, symbol).toContain(short);
      expect(short, name).not.toBe('');
      expect(short, name).not.toMatch(/^the\s|[\s,](?:inc|corp|corporation|co|company|ltd|limited|plc|llc|n\.?v|s\.?a|a\/s|stock|shares?)\.?$|[\s,&]$/i);
    }
  });
});
