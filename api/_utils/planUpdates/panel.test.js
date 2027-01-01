// api/_utils/planUpdates/panel.test.js
//
// What one plan's panel says, from stored documents handed in: the row's "last check" state (part C), the head's code,
// the newest update as stored (parts D and F), the idea's two parts, the test, the price line's words (part E), the
// scan's read (the third question) and which answers are open (part B). And that every field it sends is named in the
// invited players' allowlist, and none is named that it never sends.

import { describe, it, expect } from 'vitest';
import { ahead as rowAhead } from '../directionPlans/row.js';
import { PLAYER_ANSWER, playerAnswerOf } from '../invitedPlayers/playerView.js';
import { planOfNight } from '../planChecks/__fixtures__/checkNight.js';
import { PRICE_TEST_STOPS, gapLineCodeOf, priceStopCauseOf } from '../planChecks/free.js';
import { codeLineOf } from '../planChecks/lines.js';
import { updateReadBlockOf } from '../planChecks/updates.js';
import { calendarOf } from './calendar.js';
import { notesOf } from './notes.js';
import { ANSWERS, CHECK_RESULTS, CHECK_STATES, EARLIER_MAX, HEAD_CODES, KEEP_FIRST_STATES, PANEL_VERSION, WAKE_REASONS } from './model.js';
import { PRICE_TEST_LINE_OF, actionsOf, checkStateOf, headCodeOf, isAnswerable, panelOf, partsOf, rowPatternOf, testOf } from './panel.js';

const TODAY = '2026-12-22';
const UID = 'player-one';
const ON = { checksOn: true, requestsOn: true, pictureOn: true };

const lastCheckOf = (result, night = '2026-12-18', checkId = 'check-1') => ({ night, checkId, at: '2026-12-19T13:00:00.000Z', result });
const planOf = (over = {}) => ({ ...planOfNight(), ...over });
const checkedPlan = (result = 'quiet', over = {}) => planOf({
  lastCheck: lastCheckOf(result), rev: 2, nextCheck: { date: '2026-12-28', rule: 'interval', what: 'What the next report shows.' },
  health: { state: result === 'strained' ? 'strained' : 'holding', at: '2026-12-18T21:00:00.000Z', reason: 'nothing_new', strainedChecks: 0, calmChecks: 0 }, ...over,
});
const endedPlan = (by = 'player', over = {}) => checkedPlan('quiet', { status: 'ended', ended: { at: '2026-12-21T15:00:00.000Z', by, reason: by === 'player' ? 'player_stopped' : 'wrong_if_hit' }, ...over });
const updateOf = (over = {}) => ({
  schema: 'fantasytrades.update/1', updateId: 'update-1', checkId: 'check-1', planId: 'plan-1', userId: UID, symbol: 'DE', night: '2026-12-18', at: '2026-12-19T13:00:00.000Z',
  result: 'quiet', health: { before: 'not_checked', after: 'holding' }, wokenBy: ['check_date'],
  line: { text: 'Nothing new on DE since you followed it.', by: 'code', code: 'quiet_first' }, items: [],
  moves: { from: '2026-12-10', to: '2026-12-18', stock: { symbol: 'DE', fromClose: 472.75, toClose: 490.02, move: 0.0365 } },
  figures: null, priceTest: null, knownAdded: false, planEnded: false, nextCheckDate: '2026-12-28', wordsVersion: 3, ...over,
});
const REPORT = { kind: 'report', id: 'item-id-report', symbol: 'DE', date: '2026-12-17', period: '2026-10-31', epsActual: 4.77, epsEstimate: 4.4, figures: 'earnings_per_share_only' };
const MOVE = { kind: 'move', id: 'item-id-move', symbol: 'DE', day: '2026-12-16', move: -0.094, fundSymbol: 'XLI', fundMove: 0.003, marketSymbol: 'SPY', marketMove: -0.011 };
const HEADLINE = { kind: 'headline', id: 'item-id-headline', title: 'Deere raises its outlook', url: 'https://www.reuters.com/markets/deere-1', source: 'eodhd_news', publication: 'reuters.com', publishedDate: '2026-12-17', quote: 'Orders rose again this quarter.' };
const LINE = [{ day: '2026-12-10', stock: 0, fund: 0 }, { day: '2026-12-11', stock: null, fund: -4 }, { day: '2026-12-18', stock: 37, fund: 27 }];
const SHOWN = { state: 'shown', from: '2026-12-10', through: '2026-12-18', stock: { tenths: 37 }, fund: { symbol: 'XLI', tenths: 27 }, fundLeftOut: null, series: LINE };
const READ_T1 = { symbol: 'DE', as: 'momentum_chaser', answer: 'found', word: 'Setup found', line: 'DE is in a pullback inside an uptrend.', labels: ['Look only', 'No finished cases yet'], night: '2026-12-21', levels: null, pattern: 'pullback', lastStep: null };
const scanOf = (stock = READ_T1) => ({ ok: true, read: { state: 'read', archetype: 'momentum_chaser', family: 'tf1', stocks: [stock] } });

const panel = (over = {}) => panelOf({ plan: checkedPlan(), updates: { updates: [updateOf()], more: false }, answered: null, price: SHOWN, scan: null, todayEt: TODAY, ...ON, ...over });

describe('the row\'s "last check" state (part C)', () => {
  const state = (plan, more = {}) => checkStateOf({ plan, todayEt: TODAY, checksOn: true, ...more });
  it('not checked yet, with the day the first check is due', () => {
    expect(state(planOf({ nextCheck: { date: '2026-12-28' } }))).toEqual({ code: 'not_checked', day: null, words: null, next: { day: '2026-12-28', words: 'Dec 28', due: false }, on: true });
  });
  it('while checks do not run, a row reads "not checked yet" with no day (answer 9)', () => {
    expect(state(planOf({ nextCheck: { date: '2026-12-28' } }), { checksOn: false })).toEqual({ code: 'not_checked', day: null, words: null, next: null, on: false });
    // and a checked plan names no next day either: no job would keep it
    expect(state(checkedPlan(), { checksOn: false }).next).toBeNull();
    for (const notOn of [undefined, null, 'true', 1]) expect(state(checkedPlan(), { checksOn: notOn })).toMatchObject({ next: null, on: false });
  });
  it.each([['quiet', 'quiet'], ['read_through', 'read_through'], ['data_gap', 'gap'], ['strained', 'strained']])('a last check that was %s reads %s, with its night', (result, code) => {
    expect(state(checkedPlan(result))).toEqual({ code, day: '2026-12-18', words: 'Dec 18', next: { day: '2026-12-28', words: 'Dec 28', due: false }, on: true });
    expect(CHECK_STATES).toContain(code);
  });
  it('a strained plan reads strained whatever its last check was: it is the player\'s call until it calms', () => {
    for (const result of ['quiet', 'read_through', 'data_gap']) expect(state(checkedPlan(result, { health: { state: 'strained', at: 'x', reason: 'y', strainedChecks: 1, calmChecks: 1 } })).code).toBe('strained');
  });
  it('a first check that could not read leaves the plan not checked in health, and the row says the check ran with a gap', () => {
    expect(state(checkedPlan('data_gap', { health: { state: 'not_checked', at: 'x', reason: null, strainedChecks: 0, calmChecks: 0 } })).code).toBe('gap');
  });
  it('a next check day that has come or passed is "due"; one that has passed is not sent at all, and today\'s still is', () => {
    const at = (date) => state(checkedPlan('quiet', { nextCheck: { date } })).next;
    expect(at('2026-12-23')).toEqual({ day: '2026-12-23', words: 'Dec 23', due: false });
    expect(at(TODAY)).toEqual({ day: TODAY, words: 'Dec 22', due: true });
    // passed: the screen is told it is due and is sent no day to print (it compares no dates)
    expect(at('2026-12-21')).toEqual({ day: null, words: null, due: true });
    expect(at('2026-11-02')).toEqual({ day: null, words: null, due: true });
    // a day that is none names nothing
    for (const bad of [null, undefined, '', 'soon', '2026-13-40', 20261228]) expect(at(bad)).toBeNull();
    // with no day of the read to compare to, nothing is said to be ahead and no day is sent
    expect(checkStateOf({ plan: checkedPlan(), todayEt: null, checksOn: true }).next).toEqual({ day: null, words: null, due: true });
  });
  it('the day sent is the board row\'s own rule for a day to come, over a grid of days around the read: never a day behind it', () => {
    const days = (from, n) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${from}T12:00:00.000Z`) + i * 86_400_000).toISOString().slice(0, 10));
    let sent = 0;
    let withheld = 0;
    const plan = checkedPlan('quiet'); // made once: the grid moves only its next check
    for (const todayEt of days('2026-12-28', 9)) { // across the year's end
      for (const date of days('2026-12-20', 24)) {
        const next = checkStateOf({ plan: { ...plan, nextCheck: { ...plan.nextCheck, date } }, todayEt, checksOn: true }).next;
        expect(next.day, `${date} read on ${todayEt}`).toBe(rowAhead(date, todayEt));
        expect(next.day === null || next.day >= todayEt, `${date} read on ${todayEt}`).toBe(true);
        expect(next.words === null, `${date} read on ${todayEt}`).toBe(next.day === null);
        expect(next.due).toBe(date <= todayEt);
        if (next.day === null) withheld += 1; else sent += 1;
      }
    }
    // both arms were walked
    expect(sent).toBeGreaterThan(50);
    expect(withheld).toBeGreaterThan(50);
  });
  it('an ended plan reads ended and names no next check, though its stored day stands', () => {
    expect(state(endedPlan())).toEqual({ code: 'ended', day: '2026-12-18', words: 'Dec 18', next: null, on: true });
    expect(state(endedPlan('code', { lastCheck: undefined }))).toMatchObject({ code: 'ended', day: null, next: null });
  });
  it('a stored check this build cannot read says nothing: never a guess', () => {
    for (const lastCheck of [{}, { night: '2026-12-18' }, { night: 'Dec 18', result: 'quiet' }, { night: '2026-12-18', result: 'fine' }, 'quiet', ['quiet'], 7]) {
      expect(state(planOf({ lastCheck })), JSON.stringify(lastCheck)).toMatchObject({ code: null, day: null, words: null });
    }
    // the result that ends a plan, on a plan still followed: the two do not agree
    expect(state(checkedPlan('wrong_if')).code).toBeNull();
  });
});

describe('the head\'s code: the check\'s result and whether a part of the idea has no source', () => {
  const OPEN = { premise: { claim: 'Farm orders are rising.', state: 'not_shown', line: 'No source shows it yet.' } };
  const withResearch = (plan, more) => ({ ...plan, research: { ...plan.research, ...more } });
  it.each(CHECK_RESULTS.filter((r) => r !== 'wrong_if'))('%s: its own code, and with an open part the code that says so', (result) => {
    const plan = checkedPlan(result);
    const updates = { updates: [updateOf({ result })], more: false };
    expect(panel({ plan, updates }).head).toEqual({ code: result });
    expect(panel({ plan: withResearch(plan, OPEN), updates }).head).toEqual({ code: `${result}_open` });
    expect(HEAD_CODES).toEqual(expect.arrayContaining([result, `${result}_open`]));
  });
  it('not checked yet; and a check that stored no update is "silent": there is nothing new to read', () => {
    expect(panel({ plan: planOf(), updates: { updates: [], more: false } }).head).toEqual({ code: 'not_checked' });
    expect(panel({ updates: { updates: [], more: false } }).head).toEqual({ code: 'silent' });
    // the newest update is of an earlier check: the last check stored none
    expect(panel({ updates: { updates: [updateOf({ checkId: 'check-0', updateId: 'update-0', night: '2026-12-11' })], more: false } }).head).toEqual({ code: 'silent' });
    // a plan whose last check holds no id cannot be matched to an update
    expect(panel({ plan: checkedPlan('quiet', { lastCheck: { night: '2026-12-18', result: 'quiet' } }) }).head).toEqual({ code: 'silent' });
  });
  it('an ended plan: why it ended. The check\'s own result when the check ended it, else "ended"', () => {
    expect(panel({ plan: endedPlan('player') }).head).toEqual({ code: 'ended' });
    expect(panel({ plan: endedPlan('code'), updates: { updates: [updateOf({ result: 'wrong_if', planEnded: true })], more: false } }).head).toEqual({ code: 'wrong_if' });
    expect(panel({ plan: endedPlan('code'), updates: { updates: [], more: false } }).head).toEqual({ code: 'ended' });
  });
  it('what cannot be read is said to be so', () => {
    expect(panel({ plan: planOf({ lastCheck: { night: 'x' } }) }).head).toEqual({ code: 'unreadable' });
    expect(panel({ updates: { updates: [updateOf({ result: 'fine' })], more: false } }).head).toEqual({ code: 'unreadable' });
    expect(headCodeOf({ state: { code: 'quiet' }, shown: { result: 'wrong_if' }, open: 0 })).toBe('unreadable');
    for (const code of ['not_checked', 'silent', 'ended', 'wrong_if', 'unreadable']) expect(HEAD_CODES).toContain(code);
  });
});

describe('the newest update, as the check stored it', () => {
  it('its line leaves byte for byte, whoever wrote it', () => {
    for (const [text, by] of [
      ['Nothing new on DE since you followed it.', 'code'],
      ['  Deere\u2019s  orders \u2014 \u201cstill rising\u201d \u2014 per its report.\n(2 sources) ', 'model'],
      ['<b>not markup</b> & 100% as written', 'model'],
    ]) {
      const got = panel({ updates: { updates: [updateOf({ line: { text, by, code: by === 'code' ? 'quiet_first' : null } })], more: false } }).update.line;
      expect(got).toEqual({ text, by });
      expect(got.text).toBe(text);
    }
    // an update with no line has none: nothing is made up for it
    for (const line of [null, undefined, {}, { text: '' }, { text: 7 }, 'a line']) expect(panel({ updates: { updates: [updateOf({ line })], more: false } }).update.line).toBeNull();
  });
  it('its items, field by field: a report, a move with its percents as the lines write them, a headline with its quote', () => {
    const got = panel({ updates: { updates: [updateOf({ result: 'read_through', items: [REPORT, MOVE, HEADLINE], figures: 'earnings_per_share_only' })], more: false } }).update;
    expect(got.items).toEqual([
      { kind: 'report', symbol: 'DE', date: '2026-12-17', words: 'Dec 17', period: '2026-10-31', epsActual: 4.77, epsEstimate: 4.4 },
      {
        kind: 'move', symbol: 'DE', day: '2026-12-16', words: 'Wed Dec 16', move: -0.094, moveText: '-9.4', fundSymbol: 'XLI', fundMove: 0.003, fundMoveText: '+0.3',
        marketSymbol: 'SPY', marketMove: -0.011, marketMoveText: '-1.1',
      },
      { kind: 'headline', title: 'Deere raises its outlook', url: 'https://www.reuters.com/markets/deere-1', publication: 'reuters.com', publishedDate: '2026-12-17', words: 'Dec 17', quote: 'Orders rose again this quarter.' },
    ]);
    expect(got.figures).toBe('earnings_per_share_only');
    // a move whose fund's or market's move is not stored says so with nothing, never a zero
    const bare = panel({ updates: { updates: [updateOf({ items: [{ kind: 'move', id: 'm', symbol: 'DE', day: '2026-12-16', move: 0.05, fundSymbol: null, fundMove: null, marketSymbol: 'SPY', marketMove: null }] })], more: false } }).update.items[0];
    expect(bare).toMatchObject({ move: 0.05, moveText: '+5.0', fundSymbol: null, fundMove: null, fundMoveText: null, marketMove: null, marketMoveText: null });
    // what is no item is left out
    expect(panel({ updates: { updates: [updateOf({ items: [null, 'x', {}, { id: 'i' }, HEADLINE] })], more: false } }).update.items).toHaveLength(1);
  });
  it('no id of a check or of an item, no player id and no reason code leaves with it', () => {
    const stored = updateOf({ result: 'read_through', checkId: 'check-1', items: [REPORT, MOVE, HEADLINE], wokenBy: ['unusual_move'], wokenMoves: [MOVE] });
    const text = JSON.stringify(panel({ updates: { updates: [stored, updateOf({ updateId: 'update-0', checkId: 'check-0-secret', night: '2026-12-11' })], more: false } }));
    for (const never of ['item-id-report', 'item-id-move', 'item-id-headline', 'check-1', 'check-0-secret', UID, 'quiet_first', 'eodhd_news', 'wordsVersion', 'unusual_move', 'nothing_new', 'fantasytrades.update']) expect(text, never).not.toContain(never);
    // the one id it holds is the update's own, which an answer sends back
    expect(text).toContain('"updateId":"update-1"');
    expect(text).not.toContain('update-0');
  });
  it('"why now" is said only when the stored update says a price move woke its check, and names the moves (part F)', () => {
    const why = (over) => panel({ updates: { updates: [updateOf(over)], more: false } }).update.why;
    expect(why({ wokenBy: ['unusual_move'], wokenMoves: [MOVE] })).toEqual([{
      kind: 'move', symbol: 'DE', day: '2026-12-16', words: 'Wed Dec 16', move: -0.094, moveText: '-9.4', fundSymbol: 'XLI', fundMove: 0.003, fundMoveText: '+0.3', marketSymbol: 'SPY', marketMove: -0.011, marketMoveText: '-1.1',
    }]);
    expect(why({ wokenBy: ['check_date', 'unusual_move'], wokenMoves: [MOVE, MOVE] })).toHaveLength(2);
    // moves kept on an update that no move woke: not said
    expect(why({ wokenBy: ['check_date'], wokenMoves: [MOVE] })).toBeNull();
    expect(why({ wokenBy: ['request'], wokenMoves: [MOVE] })).toBeNull();
    // woken by a move, with no move kept (an update from before the moves were kept): not said
    expect(why({ wokenBy: ['unusual_move'] })).toBeNull();
    expect(why({ wokenBy: ['unusual_move'], wokenMoves: [] })).toBeNull();
    expect(why({ wokenBy: ['unusual_move'], wokenMoves: [HEADLINE, null] })).toBeNull();
    expect(why({ wokenBy: 'unusual_move', wokenMoves: [MOVE] })).toBeNull();
  });
  it('"early": woken, and not on its own date. A check that was due that night came on time, whatever joined it (review UP7-1)', () => {
    const early = (wokenBy) => panel({ updates: { updates: [updateOf({ wokenBy })], more: false } }).update.early;
    expect(early(['check_date'])).toBe(false);
    for (const reason of WAKE_REASONS.filter((r) => r !== 'check_date')) {
      expect(early([reason]), reason).toBe(true);
      // the report set for the plan's own check day, a price move on a due night: the check was due, in either order
      expect(early(['check_date', reason]), reason).toBe(false);
      expect(early([reason, 'check_date']), reason).toBe(false);
    }
    // a reason this build does not know is not read as one; and no reason at all is not "early"
    expect(early(['check_date', 'something_new'])).toBe(false);
    expect(early(['something_new'])).toBe(false);
    expect(early([])).toBe(false);
    expect(early(undefined)).toBe(false);
  });
  it('"why now" does not wait on "early": a price move that woke a check on its due night is still shown (part F)', () => {
    const u = panel({ updates: { updates: [updateOf({ wokenBy: ['check_date', 'unusual_move'], wokenMoves: [MOVE] })], more: false } }).update;
    expect(u.early).toBe(false);
    expect(u.why).toHaveLength(1);
  });
  it('what the check read is drawn only when the update holds the block, and only as its four counts (part D)', () => {
    const read = (over) => panel({ updates: { updates: [updateOf(over)], more: false } }).update;
    expect(Object.hasOwn(read({}), 'read')).toBe(false);
    const block = updateReadBlockOf({ headlines: 12, headlinesCut: true, priceNights: 6, reportCalendar: false });
    expect(read({ read: block }).read).toEqual({ headlines: 12, headlinesCut: true, priceNights: 6, reportCalendar: false });
    expect(read({ read: { headlines: 0, headlinesCut: false, priceNights: 0, reportCalendar: true } }).read).toEqual({ headlines: 0, headlinesCut: false, priceNights: 0, reportCalendar: true });
    // a block with a field more (a count of calls), one less, or one of another kind is not a block: nothing is drawn
    for (const bad of [{ ...block, calls: 3 }, { ...block, searches: 2 }, { headlines: 12, headlinesCut: true, priceNights: 6 }, { ...block, headlines: '12' }, { ...block, priceNights: -1 }, { ...block, reportCalendar: 1 }, null, 'read', []]) {
      expect(Object.hasOwn(read({ read: bad }), 'read'), JSON.stringify(bad)).toBe(false);
    }
  });
  it('the health before it, only when the check changed it', () => {
    const was = (health) => panel({ updates: { updates: [updateOf({ health })], more: false } }).update.was;
    expect(was({ before: 'not_checked', after: 'holding' })).toEqual({ state: 'not_checked', words: 'Not checked yet' });
    expect(was({ before: 'holding', after: 'strained' })).toEqual({ state: 'holding', words: 'Holding' });
    expect(was({ before: 'holding', after: 'holding' })).toBeNull();
    for (const bad of [null, {}, { before: 'holding' }, { before: 'fine', after: 'holding' }]) expect(was(bad)).toBeNull();
  });
  it('what the player answered on it: their mark, and which of the three answers', () => {
    const got = (answered) => { const u = panel({ answered }).update; return { mark: u.mark, answers: u.answers }; };
    expect(got(null)).toEqual({ mark: null, answers: [] });
    expect(got({ mark: 'useful', answers: [ANSWERS.keep] })).toEqual({ mark: 'useful', answers: ['keep'] });
    expect(got({ mark: 'not_useful', answers: ['stop', 'keep', 'check_again'] })).toEqual({ mark: 'not_useful', answers: ['keep', 'check_again', 'stop'] });
    expect(got({ mark: 'fine', answers: ['later', 'keep'] })).toEqual({ mark: null, answers: ['keep'] });
  });
  it('the earlier checks: the short list, their day and stored line, and whether there are more (answer 13)', () => {
    const older = (n) => updateOf({ updateId: `update-${n}`, checkId: `check-${n}`, night: `2026-11-${String(30 - n).padStart(2, '0')}`, result: n % 2 ? 'read_through' : 'quiet', line: { text: `Line ${n}.`, by: n % 2 ? 'model' : 'code', code: null } });
    const list = [updateOf(), ...[1, 2, 3, 4, 5, 6].map(older)];
    const got = panel({ updates: { updates: list, more: false } }).earlier;
    expect(got.items).toHaveLength(EARLIER_MAX);
    expect(got.items[0]).toEqual({ night: '2026-11-29', words: 'Nov 29', result: 'read_through', line: { text: 'Line 1.', by: 'model' } });
    expect(got.items.map((i) => i.line.text)).toEqual(['Line 1.', 'Line 2.', 'Line 3.', 'Line 4.', 'Line 5.']);
    expect(got.more).toBe(true);
    expect(panel({ updates: { updates: list.slice(0, 6), more: false } }).earlier).toMatchObject({ more: false });
    expect(panel({ updates: { updates: list.slice(0, 6), more: true } }).earlier.more).toBe(true);
    expect(panel().earlier).toEqual({ items: [], more: false });
    expect(panel({ updates: { updates: [], more: false } })).toMatchObject({ update: null, earlier: { items: [], more: false } });
  });
});

describe('the price test\'s standing line, by its cause: the check\'s own approved line', () => {
  it('the copy of the check\'s rule is the check\'s rule, for every cause a price test can stop with', () => {
    const causes = [...PRICE_TEST_STOPS.map((code) => ({ code })), { code: 'price_not_trusted', kind: 'list_not_read' }];
    expect(causes).toHaveLength(6);
    for (const g of causes) expect(PRICE_TEST_LINE_OF[priceStopCauseOf(g)], priceStopCauseOf(g)).toBe(gapLineCodeOf(g));
    expect(Object.keys(PRICE_TEST_LINE_OF).sort()).toEqual(causes.map(priceStopCauseOf).sort());
    // both lines are among them: a copy that named one line for every cause would pass no row below
    expect(new Set(Object.values(PRICE_TEST_LINE_OF))).toEqual(new Set(['price_test_not_run', 'price_test_stopped']));
  });
  const test = (priceTest, more = {}) => panel({ updates: { updates: [updateOf({ priceTest, ...more })], more: false } }).update.priceTest;
  it('no price test: nothing. Running: so, and no line', () => {
    for (const none of [null, undefined, 'running', [], { running: 'yes' }, {}]) expect(test(none)).toBeNull();
    expect(test({ running: true, why: null, since: null })).toEqual({ running: true, since: null, sinceWords: null, line: null });
  });
  it.each(Object.entries(PRICE_TEST_LINE_OF))('stopped by %s: the check\'s line %s, with the night it stopped', (why, code) => {
    expect(test({ running: false, why, since: '2026-12-15' })).toEqual({ running: false, since: '2026-12-15', sinceWords: 'Dec 15', line: codeLineOf(code, { symbol: 'DE' }).text });
  });
  it('the check that met the cause says the line as its own result: it is not said twice', () => {
    const said = { text: codeLineOf('price_test_stopped', { symbol: 'DE' }).text, by: 'code', code: 'price_test_stopped' };
    expect(test({ running: false, why: 'price_split_no_ratio', since: '2026-12-18' }, { result: 'data_gap', line: said })).toEqual({ running: false, since: '2026-12-18', sinceWords: 'Dec 18', line: null });
    // a later check, whose own line is another: the standing line is there
    expect(test({ running: false, why: 'price_split_no_ratio', since: '2026-12-15' }).line).toBe(said.text);
    // the other line as the result's does not hide this one
    expect(test({ running: false, why: 'price_split_no_ratio', since: '2026-12-15' }, { line: { text: 'x', by: 'code', code: 'price_test_not_run' } }).line).toBe(said.text);
  });
  it('a cause this build does not know has no line: none is guessed', () => {
    expect(test({ running: false, why: 'price_something_new', since: '2026-12-15' })).toEqual({ running: false, since: '2026-12-15', sinceWords: 'Dec 15', line: null });
    expect(test({ running: false, why: null, since: 'x' })).toEqual({ running: false, since: null, sinceWords: null, line: null });
    expect(test({ running: false, why: 'toString', since: null }).line).toBeNull();
  });
});

describe('the idea\'s two parts, and its test (the second question)', () => {
  const candidates = [
    { symbol: 'DE', name: 'Deere', role: 'maker', sells: 'Tractors and combines.', ifRight: 'More orders for large equipment.', linkFindingId: 'f-1' },
    { symbol: 'CNH', name: 'CNH', role: 'maker', sells: 'Other tractors.', ifRight: 'Other orders.', linkFindingId: null },
  ];
  const form = (premise, choice, more = {}) => ({ premise, choice, candidates, ...more });
  it.each([
    ['shown', false], ['stale', false], ['not_shown', true], ['unconfirmed', true],
  ])('a premise that is %s: open %s, with its claim and its line', (state, open) => {
    const got = partsOf(form({ claim: 'Farm orders are rising.', state, line: 'A line about its source.' }, { symbol: 'DE', by: 'agent' }));
    expect(got.premise).toEqual({ state, open, claim: 'Farm orders are rising.', line: 'A line about its source.' });
    expect(got.open).toBe(open ? 1 : 0);
  });
  it('the link to the stock: supported by a finding, or not; with what the chosen company sells', () => {
    expect(partsOf(form(null, { symbol: 'DE', by: 'agent' })).link).toEqual({ state: 'supported', open: false, sells: 'Tractors and combines.', ifRight: 'More orders for large equipment.' });
    expect(partsOf(form(null, { symbol: 'CNH', by: 'player', fromContext: false })).link).toEqual({ state: 'not_supported', open: true, sells: 'Other tractors.', ifRight: 'Other orders.' });
    // a name the player took from the context: no link was looked for, and no candidate's sentences are another's
    expect(partsOf(form(null, { symbol: 'AGCO', by: 'player', fromContext: true })).link).toEqual({ state: 'not_supported', open: true, sells: null, ifRight: null });
  });
  it('a part that does not apply is not drawn; both open count two', () => {
    expect(partsOf(form(null, { symbol: 'DE', by: 'ticker' }))).toEqual({ premise: null, link: null, open: 0 });
    expect(partsOf(null)).toEqual({ premise: null, link: null, open: 0 });
    expect(partsOf(form({ claim: 'c', state: 'not_shown', line: 'l' }, { symbol: 'CNH', by: 'agent' })).open).toBe(2);
    expect(partsOf(planOfNight().research)).toEqual({ premise: null, link: null, open: 0 });
  });
  it('the plan\'s own test, as stored; a dated test\'s day, and whether it has passed', () => {
    const dated = (date) => ({ fields: { wrongIf: { state: 'filled', text: 'No order is named by then.', check: 'date', value: { date } } } });
    expect(testOf(dated('2027-01-15'), TODAY)).toEqual({ line: 'No order is named by then.', check: 'date', answerBy: { day: '2027-01-15', words: 'Fri Jan 15', passed: false } });
    // a day far from the read is written with its year, as the board writes one
    expect(testOf(dated('2028-03-10'), TODAY).answerBy).toEqual({ day: '2028-03-10', words: 'Fri Mar 10, 2028', passed: false });
    expect(testOf(dated(TODAY), TODAY).answerBy).toEqual({ day: TODAY, words: 'Tue Dec 22', passed: false });
    expect(testOf(dated('2026-12-21'), TODAY).answerBy).toEqual({ day: '2026-12-21', words: 'Mon Dec 21', passed: true });
    // a test with no day of its own has none
    expect(testOf({ fields: { wrongIf: { text: 'Deere closes below 488.', check: 'price', value: { level: 488, date: '2027-01-15' } } } }, TODAY)).toEqual({ line: 'Deere closes below 488.', check: 'price', answerBy: null });
    expect(testOf(dated('next month'), TODAY).answerBy).toBeNull();
    expect(testOf(planOfNight().research, TODAY)).toMatchObject({ line: 'Orders fall in the next report.', check: 'figure', answerBy: null });
    for (const none of [null, {}, { fields: {} }, { fields: { wrongIf: { text: '' } } }, { fields: { wrongIf: 'x' } }]) expect(testOf(none, TODAY)).toBeNull();
  });
});

describe('the price since following, in words (part E), and the scan\'s read (the third question)', () => {
  it('shown: the two days in words and each percent as a figure and as text', () => {
    expect(panel().price).toEqual({
      state: 'shown', from: '2026-12-10', fromWords: 'Dec 10', through: '2026-12-18', throughWords: 'Dec 18',
      stock: { symbol: 'DE', percent: 3.7, text: '+3.7' }, fund: { symbol: 'XLI', percent: 2.7, text: '+2.7' }, fundLeftOut: null, series: LINE,
    });
    expect(panel({ price: { ...SHOWN, stock: { tenths: -94 }, fund: null, fundLeftOut: 'no_fund' } }).price).toMatchObject({ stock: { symbol: 'DE', percent: -9.4, text: '-9.4' }, fund: null, fundLeftOut: 'no_fund' });
    expect(panel({ price: { ...SHOWN, stock: { tenths: 0 }, fund: null, fundLeftOut: 'no_price' } }).price).toMatchObject({ stock: { percent: 0, text: '0.0' }, fundLeftOut: 'no_price' });
  });
  it('withheld: why, and nothing else; an ended plan has no price line', () => {
    for (const why of ['split_since', 'split_not_known', 'no_price', 'starts_later', 'not_read']) expect(panel({ price: { state: 'withheld', why } }).price).toEqual({ state: 'withheld', why });
    for (const odd of [undefined, {}, { state: 'withheld', why: 'because' }, { state: 'gone' }]) expect(panel({ price: odd }).price).toEqual({ state: 'withheld', why: 'not_read' });
    expect(panel({ plan: endedPlan(), price: null }).price).toBeNull();
  });
  it('the scan\'s read of the plan\'s own stock: its own word and line, the night, and the way into "Play the pattern" only for a found setup while the picture is on', () => {
    expect(panel({ scan: scanOf() }).scan).toEqual({ state: 'read', answer: 'found', answerWord: 'Setup found', line: 'DE is in a pullback inside an uptrend.', labels: ['Look only', 'No finished cases yet'], night: '2026-12-21', nightWords: 'Dec 21', play: true });
    expect(panel({ scan: scanOf(), pictureOn: false }).scan.play).toBe(false);
    for (const answer of ['waiting', 'nothing_yet', 'not_judged', 'not_computed_yet']) expect(panel({ scan: scanOf({ ...READ_T1, answer }) }).scan, answer).toMatchObject({ state: 'read', answer, play: false });
    // a read of another stock is not this plan's
    expect(panel({ scan: scanOf({ ...READ_T1, symbol: 'CNH' }) }).scan).toEqual({ state: 'not_read' });
  });
  it('the read\'s labels go with its line, to an invited player too; a read that carries none is not sent (review UP4-1)', () => {
    // the stock's own labels, for every answer: a line is never sent without them
    for (const answer of ['found', 'waiting', 'nothing_yet', 'not_judged', 'not_computed_yet']) {
      const sent = playerAnswerOf({ panel: panel({ scan: scanOf({ ...READ_T1, answer }) }) }).panel.scan;
      expect(sent.labels, answer).toEqual(['Look only', 'No finished cases yet']);
    }
    expect(panel({ scan: scanOf({ ...READ_T1, labels: ['Look only'] }) }).scan.labels).toEqual(['Look only']);
    // a stock with none of its own takes the read's
    const readWide = { ok: true, read: { state: 'read', archetype: 'momentum_chaser', family: 'tf1', labels: ['Look only'], stocks: [{ ...READ_T1, labels: [] }] } };
    expect(panel({ scan: readWide }).scan).toMatchObject({ state: 'read', line: READ_T1.line, labels: ['Look only'] });
    // none anywhere: the line, with whatever stop and target it names, does not go out
    for (const labels of [[], undefined, null, [''], [7]]) expect(panel({ scan: scanOf({ ...READ_T1, labels }) }).scan, JSON.stringify(labels)).toEqual({ state: 'not_read' });
  });
  it('a player with no archetype, or one whose archetype has no pattern, is told which; a read that failed is "not read"; an ended plan has none', () => {
    expect(panel({ scan: { ok: true, read: { state: 'no_family', why: 'no_archetype' } } }).scan).toEqual({ state: 'no_pattern', why: 'no_archetype' });
    expect(panel({ scan: { ok: true, read: { state: 'no_family', why: 'archetype_has_no_family' } } }).scan).toEqual({ state: 'no_pattern', why: 'no_family' });
    for (const failed of [{ ok: false, code: 'plan_unreadable' }, { ok: false, code: 'not_read' }, undefined, {}, { ok: true, read: null }, { ok: true, read: { state: 'other' } }]) expect(panel({ scan: failed }).scan).toEqual({ state: 'not_read' });
    expect(panel({ plan: endedPlan(), scan: null }).scan).toBeNull();
  });
});

describe('which answers are open, and which one code puts first (part B)', () => {
  const acts = (over) => panel(over).actions;
  it.each([['quiet', 'keep'], ['read_through', 'keep'], ['data_gap', 'keep'], ['strained', null]])('after a check that was %s, first is %s', (result, first) => {
    expect(acts({ plan: checkedPlan(result), updates: { updates: [updateOf({ result })], more: false } })).toEqual({ first, keep: true, again: true, stop: true, mark: true, newIdea: false });
  });
  it('Keep first is exactly the three states the model names, and a strained plan with a quiet check has none first', () => {
    expect(KEEP_FIRST_STATES).toEqual(['quiet', 'read_through', 'gap']);
    expect(acts({ plan: checkedPlan('quiet', { health: { state: 'strained', at: 'x', reason: 'y', strainedChecks: 1, calmChecks: 1 } }) }).first).toBeNull();
  });
  it('Keep answers an update: with none of the last check\'s to answer, there is no Keep and nothing first', () => {
    expect(acts({ plan: planOf(), updates: { updates: [], more: false } })).toEqual({ first: null, keep: false, again: true, stop: true, mark: false, newIdea: false });
    // a silent check: the older update can still be marked, and is not kept
    expect(acts({ updates: { updates: [updateOf({ checkId: 'check-0' })], more: false } })).toEqual({ first: null, keep: false, again: true, stop: true, mark: true, newIdea: false });
    // an update that cannot be answered (its time, its result or its reasons are missing)
    for (const over of [{ at: 'Dec 19' }, { wokenBy: [] }, { wokenBy: null }, { updateId: '' }, { planId: null }]) {
      expect(isAnswerable(updateOf(over)), JSON.stringify(over)).toBe(false);
      expect(acts({ updates: { updates: [updateOf(over)], more: false } })).toMatchObject({ first: null, keep: false, mark: false });
    }
    expect(isAnswerable(updateOf())).toBe(true);
  });
  it('"Check again" is there only while requests are open: closed, there is no button (answer 6)', () => {
    expect(acts({ requestsOn: false })).toEqual({ first: 'keep', keep: true, again: false, stop: true, mark: true, newIdea: false });
    for (const notOn of [undefined, null, 'true', 1]) expect(acts({ requestsOn: notOn }).again).toBe(false);
  });
  it('a plan that ended: no Keep, no request and no Stop; it can still be marked, and a new idea is offered', () => {
    expect(acts({ plan: endedPlan('player') })).toEqual({ first: null, keep: false, again: false, stop: false, mark: true, newIdea: true });
    expect(acts({ plan: endedPlan('code'), updates: { updates: [updateOf({ result: 'wrong_if', planEnded: true })], more: false } })).toEqual({ first: null, keep: false, again: false, stop: false, mark: true, newIdea: true });
    expect(actionsOf({ following: true, state: { code: 'quiet' }, shown: null, newest: null, requestsOn: true })).toEqual({ first: null, keep: false, again: true, stop: true, mark: false, newIdea: false });
  });
  it('Stop is never first', () => {
    for (const result of CHECK_RESULTS) for (const plan of [checkedPlan(result), endedPlan()]) expect(acts({ plan, updates: { updates: [updateOf({ result })], more: false } }).first).not.toBe('stop');
  });
});

describe('the panel whole', () => {
  it('its head: the version, the plan\'s id and revision, the stock, whether it is followed, how it ended', () => {
    expect(panel()).toMatchObject({ version: PANEL_VERSION, planId: 'plan-1', rev: 2, symbol: 'DE', name: 'Deere & Company', following: true, ended: null, health: { state: 'holding', words: 'Holding' } });
    expect(panel({ plan: endedPlan('player') })).toMatchObject({ following: false, ended: { by: 'player', reason: 'player_stopped', day: '2026-12-21', words: 'Dec 21' } });
    // ended by its own price test: the day of the close that ended it, which the plan keeps, not the morning after
    expect(panel({ plan: endedPlan('code', { ended: { at: '2026-12-22T12:30:00.000Z', by: 'code', reason: 'wrong_if_price', day: '2026-12-21' } }) }).ended).toEqual({ by: 'code', reason: 'wrong_if_price', day: '2026-12-21', words: 'Dec 21' });
    expect(panel({ plan: endedPlan('code', { ended: { at: '2026-12-22T12:30:00.000Z', by: 'code', reason: 'wrong_if_price', day: 'Monday' } }) }).ended).toMatchObject({ day: '2026-12-22' });
    // 11 PM in New York is the next day in UTC: the day said is the Eastern one
    expect(panel({ plan: endedPlan('player', { ended: { at: '2026-12-22T03:30:00.000Z', by: 'player', reason: 'player_stopped' } }) }).ended).toMatchObject({ day: '2026-12-21', words: 'Dec 21' });
    expect(panel({ plan: checkedPlan('quiet', { health: { state: 'fine' } }) }).health).toBeNull();
  });

  it('the company: its name as the plan holds it, its industry, and which stock list that came from (Part C)', () => {
    const of = (symbol, name = 'A name') => panel({ plan: checkedPlan('quiet', { choice: { symbol, name } }) }).companyInfo;
    expect(panel().companyInfo).toEqual({ name: 'Deere & Company', industry: 'Machinery', list: 'game' });
    // on the wider research list only: that list's own words
    expect(of('AGCO', 'AGCO Corporation')).toEqual({ name: 'AGCO Corporation', industry: 'Farm & Heavy Construction Machinery', list: 'research' });
    // on neither, no stock at all, and a name no list has a stock for: no guess
    for (const none of ['ZZZZ', null, '', 'constructor', '__proto__']) expect(of(none), String(none)).toEqual({ name: 'A name', industry: null, list: null });
    expect(of('DE', '')).toMatchObject({ name: null, industry: 'Machinery' });
  });

  // Every field the panel sends is named in the invited players' allowlist, at every depth; and the allowlist names no
  // field of the panel that no panel sends (a name there is a promise the screens read).
  // the calendar by its own function: a report of the plan's stock and one of a company around it, and one with no date
  const around = (symbol, relation) => ({ symbol, name: symbol, relation });
  const CALENDAR = calendarOf({
    plan: { ...planOfNight(), research: { ...planOfNight().research, fields: { ...planOfNight().research.fields, peers: { items: [around('NUE', 'supplier'), around('CAT', 'competitor')] } } } },
    updates: [updateOf()], lastCheck: null, testDay: null, nextDay: '2026-12-28', endedDay: null, todayEt: TODAY, jobsOn: true,
    stored: new Map([['DE', { night: '2026-12-21', through: '2027-03-23', reports: [{ date: '2027-02-18', timing: 'BeforeMarket' }] }], ['NUE', { night: '2026-12-21', through: '2027-03-23', reports: [{ date: '2027-01-26', timing: null }] }], ['CAT', null]]),
  });
  const SOURCES = [{ site: 'news1.example.com', url: 'https://news1.example.com/story-1', day: '2026-12-01', parts: ['fact', 'wrong_if'] }];
  const PATTERN = { now: { night: '2026-12-18', title: 'A title', held: 2, of: 6, step: { number: 3, heading: 'A heading', why: null, line: 'A line.' } }, replay: true };
  // the notes by their own function too: a page with what the player did, and pages whose answers could not be read
  const notesWith = (acts) => notesOf({ plan: checkedPlan('quiet'), updates: [updateOf()], lastCheck: undefined, endedDay: null, nextDay: '2026-12-28', acts, older: false, todayEt: TODAY });
  const NOTES = notesWith([{ at: '2026-12-22T15:00:00.000Z', code: 'keep' }]);
  const FULL = [
    panel({
      plan: { ...checkedPlan('read_through'), research: { ...planOfNight().research, premise: { claim: 'c', state: 'not_shown', line: 'l' }, choice: { symbol: 'DE', by: 'agent' }, candidates: [{ symbol: 'DE', sells: 's', ifRight: 'i', linkFindingId: 'f' }], fields: { wrongIf: { text: 't', check: 'date', value: { date: '2027-01-15' } } } } },
      updates: {
        updates: [
          updateOf({ result: 'read_through', items: [REPORT, MOVE, HEADLINE], figures: 'earnings_per_share_only', wokenBy: ['unusual_move'], wokenMoves: [MOVE], priceTest: { running: false, why: 'calendar_short', since: '2026-12-15' }, read: { headlines: 3, headlinesCut: false, priceNights: 6, reportCalendar: true } }),
          updateOf({ updateId: 'update-0', checkId: 'check-0', night: '2026-12-11' }),
        ],
        more: false,
      },
      answered: { mark: 'useful', answers: ['keep'] }, scan: scanOf(), calendar: CALENDAR, sources: SOURCES, level: 'well', pattern: PATTERN, notes: NOTES,
    }),
    panel({ plan: endedPlan('player'), price: null, scan: null, notes: notesWith(null) }),
    panel({ price: { state: 'withheld', why: 'split_since' }, scan: { ok: true, read: { state: 'no_family', why: 'no_archetype' } } }),
  ];
  it('the parts made elsewhere stand in it as they were made, and one that could not be is null', () => {
    expect(CALENDAR.days.filter((d) => d.code === 'report')).toHaveLength(2);
    expect(FULL[0]).toMatchObject({ calendar: CALENDAR, sources: SOURCES, level: 'well', pattern: PATTERN, notes: NOTES });
    expect([NOTES.weeks.at(-1).did.at(-1), FULL[1].notes.weeks.at(-1).did]).toEqual([{ day: '2026-12-22', code: 'keep' }, null]);
    expect(panel()).toMatchObject({ calendar: null, sources: null, level: null, pattern: null, notes: null });
  });
  it('passes through the invited players\' view whole: every field it sends is named there', () => {
    for (const p of FULL) expect(playerAnswerOf({ panel: p })).toEqual({ panel: p });
    const done = { op: 'again', saved: false, replay: false, request: 'too_soon', allowedFrom: '2026-12-28', allowedFromWords: 'Mon Dec 28' };
    expect(playerAnswerOf({ panel: FULL[0], done })).toEqual({ panel: FULL[0], done });
  });
  it('and the view names no field of the panel that no panel sends', () => {
    const keysAt = (v) => (Array.isArray(v) ? [...new Set(v.flatMap(keysAt))] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysAt(x).map((y) => `${k}.${y}`)]) : []);
    const shapeAt = (s) => (s === true ? [] : Array.isArray(s) ? shapeAt(s[0]) : Object.entries(s).flatMap(([k, x]) => [k, ...shapeAt(x).map((y) => `${k}.${y}`)]));
    expect([...new Set(FULL.flatMap(keysAt))].sort()).toEqual(shapeAt(PLAYER_ANSWER.panel).sort());
  });
  it('planted: a field the view does not name is cut from an invited player\'s answer', () => {
    const planted = { ...FULL[0], costUsd: 0.02, update: { ...FULL[0].update, checkId: 'check-1', wokenBy: ['request'], read: { ...FULL[0].update.read, calls: 4, searches: 2 } } };
    const out = playerAnswerOf({ panel: planted }).panel;
    expect(out).toEqual(FULL[0]);
    expect(JSON.stringify(out)).not.toMatch(/costUsd|checkId|wokenBy|calls|searches/);
  });
});

// ── the pattern's state on a followed plan's short row: the rule's own rows ──
// The review's one round of mends (finding PD-6). What the rule makes of each answer of the scan's door is held through
// the door in reader.test.js. These are the answers the door does not give today: the rule says nothing of them.
describe('rowPatternOf: what is no read of the scan at all is no piece', () => {
  const TODAY = '2026-12-22';
  const carried = { state: 'no_family', why: 'no_archetype', archetype: null };
  const of = (got) => rowPatternOf({ got, symbol: 'AAPL', todayEt: TODAY });

  it('THE CONTROL: the door\'s own answer for a player whose agent has no archetype is a piece that says so', () => {
    expect(of({ ok: true, read: carried })).toEqual({ archetype: null, answer: null, night: null, nightWords: null, why: 'no_archetype' });
  });
  it('an answer that does not say it is good is never read, whatever it carries', () => {
    for (const got of [{ ok: false, read: carried }, { ok: 'true', read: carried }, { ok: 1, read: carried }, { read: carried }, { ok: false }, {}, null, undefined]) expect(of(got), JSON.stringify(got)).toBeNull();
  });
  it('a state the rule does not know is no piece: it is never said as "no read for this stock"', () => {
    for (const state of ['reading', 'READ', 'not_read', '', null, undefined]) expect(of({ ok: true, read: { state, archetype: 'momentum_chaser', why: null } }), String(state)).toBeNull();
  });
});
