// api/_utils/planUpdates/reader.test.js
//
// The panel's read, over stored documents: the update is the one the REAL nightly job stored (the check's own fixture
// night), the scan's read is over the plan page's own stored worlds. Held here: only that player's documents are read
// into a panel, nothing is written, a part that cannot be read does not take the panel with it, and the three switches
// change what the panel says and never whether it answers.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { nightDocOf, sessionsThrough } from '../factSheet/__fixtures__/stored.js';
import { planRowOf } from '../directionPlans/row.js';
import { IDEA_EVENTS_COLLECTION as EVENTS, eventIdOf } from '../ideaEvents/model.js';
import { FORM_DONE_AT, formDocs } from '../ideaPlans/__fixtures__/planForms.js';
import { MORNING, NIGHT, PLAN_ID, UID, checkDbOf, planOfNight, runAt, seedOf } from '../planChecks/__fixtures__/checkNight.js';
import { MADE_OF, PLAYER, S, otherPlan, otherRow, rowPathOf, tf1Row, worldOf } from '../planPicture/__fixtures__/worlds.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { panelSwitches, readPanel, readRowPattern, rowCheckOf } from './reader.js';
import { askAgain, keepUpdate, markUpdate, stopFromPanel } from './store.js';

// the three switches, each read when it is asked (never a value copied at load)
const flags = vi.hoisted(() => ({ checks: false, wakes: false, picture: false, broken: null }));
vi.mock('../../../src/config/planCheckFlags.js', async (original) => ({ ...(await original()), get PLAN_CHECK_ENABLED() { return flags.checks; } }));
vi.mock('../../../src/config/planWakeFlags.js', async (original) => ({ ...(await original()), get PLAN_WAKE_ENABLED() { return flags.wakes; } }));
vi.mock('../planPicture/mode.js', async (original) => ({ ...(await original()), planPictureIsOn: () => flags.picture }));
// a newer part whose own code fails: the part named in `flags.broken` throws while it is built
vi.mock('./calendar.js', async (original) => { const real = await original(); return { ...real, calendarOf: (a) => { if (flags.broken === 'calendar') throw new Error('planted: the calendar broke'); return real.calendarOf(a); } }; });
vi.mock('./notes.js', async (original) => { const real = await original(); return { ...real, notesOf: (a) => { if (flags.broken === 'notes') throw new Error('planted: the notes broke'); return real.notesOf(a); } }; });
vi.mock('./sources.js', async (original) => { const real = await original(); return { ...real, sourcesOf: (a) => { if (flags.broken === 'sources') throw new Error('planted: the sources broke'); return real.sourcesOf(a); } }; });
vi.mock('./pattern.js', async (original) => { const real = await original(); return { ...real, patternOf: (a) => { if (flags.broken === 'pattern') throw new Error('planted: the pattern broke'); return real.patternOf(a); } }; });

// the stored report dates' own names, as companyReports/model.js holds them (that folder's guard lists who may load it)
const REPORT_DATES = 'companyReportDates';
const REPORT_DATES_SCHEMA_ID = 'fantasytrades.companyReportDates/1';
const NOW = MORNING + 3_600_000; // an hour after the job's run: Saturday 19 Dec, 9 AM in New York
const ask = (db, over = {}) => readPanel(db, { uid: UID, planId: PLAN_ID, nowMs: NOW, ...over });
// every collection one panel's read asks a document of BY ITS ID
const BY_ID = [REPORT_DATES, 'dailyBarNights', 'dailyBars', 'dailySplitFiles', EVENTS, 'ideaPlans', 'researchWork', 'sharedResearchSessions'];

/** The plan's own research as its last step stored it: the session, with its board row, and the research record. */
function researchDocs() {
  const docs = formDocs({ sessionId: PLAN_ID, userId: UID });
  const session = docs[`sharedResearchSessions/${PLAN_ID}`];
  session.planRow = planRowOf({ form: session.form, findings: docs[`researchWork/sr_${PLAN_ID}`].findings, urls: new Map(), nowIso: FORM_DONE_AT });
  return docs;
}
/** The check's fixture night after the real job ran it: the plan checked once, and its update stored. */
async function checkedWorld({ plan = planOfNight(), more = {} } = {}) {
  const db = checkDbOf(seedOf({ plan, more: { ...researchDocs(), ...more } }));
  const out = await runAt(db);
  if (out.updatesWritten !== 1) throw new Error('reader.test.js: the job stored no update');
  return db;
}
const updateOfWorld = (db) => Object.values(db.all('ideaUpdates'))[0];

beforeEach(() => { Object.assign(flags, { checks: false, wakes: false, picture: false, broken: null }); vi.restoreAllMocks(); });

describe('one plan\'s panel, from what the real job stored', () => {
  it('the whole answer after a first quiet check, with every switch off', async () => {
    const db = await checkedWorld();
    const update = updateOfWorld(db);
    expect(await ask(db)).toEqual({
      version: 'update-panel/2', planId: PLAN_ID, rev: 2, symbol: 'DE', name: 'Deere & Company', following: true, ended: null,
      // checks do not run: the row says what the plan holds, and names no next day
      check: { code: 'quiet', day: NIGHT, words: 'Dec 18', next: null, on: false },
      health: { state: 'holding', words: 'Holding' },
      head: { code: 'quiet' },
      update: {
        updateId: update.updateId, night: NIGHT, words: 'Dec 18', result: 'quiet', current: true, early: false,
        line: { text: 'Nothing new on DE since you followed it.', by: 'code' }, items: [], figures: null, priceTest: null,
        was: { state: 'not_checked', words: 'Not checked yet' }, planEnded: false, why: null, answerable: true, mark: null, answers: [],
        read: { headlines: 0, headlinesCut: false, priceNights: 7, reportCalendar: true },
      },
      earlier: { items: [], more: false },
      parts: { premise: null, link: null, open: 0 },
      test: { line: 'Orders fall in the next report.', check: 'figure', answerBy: null },
      // followed Friday the 11th an hour before the close: the last close it had seen is the 10th's, as the check counts
      price: {
        state: 'shown', from: '2026-12-10', fromWords: 'Dec 10', through: NIGHT, throughWords: 'Dec 18',
        stock: { symbol: 'DE', percent: 3.7, text: '+3.7' }, fund: { symbol: 'XLI', percent: 2.7, text: '+2.7' }, fundLeftOut: null,
        series: expect.any(Array),
      },
      scan: { state: 'no_pattern', why: 'no_archetype' },
      actions: { first: 'keep', keep: true, again: false, stop: true, mark: true, newIdea: false },
      // its own rows are below ("the plan's calendar")
      calendar: expect.objectContaining({ from: '2026-12-01', to: '2027-03-19' }),
      sources: [{ site: 'news1.example.com', url: 'https://news1.example.com/story-1', day: '2026-12-01', parts: ['fact', 'wrong_if'] }],
      level: 'thin',
      companyInfo: { name: 'Deere & Company', industry: 'Machinery', list: 'game' },
      // a player with no agent has no pattern (its own rows are below)
      pattern: { now: null, replay: false },
      // the week it was followed in, on its Friday, and the week of the one check (their own rows are below)
      notes: {
        weeks: [
          { week: '2026-12-07', days: [null, null, null, null, 'followed'], code: 'picked', numbers: { checks: 0, found: 0, gaps: 0, every: true }, did: [{ day: '2026-12-11', code: 'followed' }], next: null },
          { week: '2026-12-14', days: [null, null, null, null, 'check_quiet'], code: 'quiet', numbers: { checks: 1, found: 0, gaps: 0, every: true }, did: [], next: null },
        ],
        older: false,
      },
    });
    // the line day by day: every market day from the day it counts from, and its last entry is the two figures
    const { series } = (await ask(db)).price;
    expect(series.map((d) => d.day)).toEqual(['2026-12-10', '2026-12-11', '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
    expect([series[0], series.at(-1)]).toEqual([{ day: '2026-12-10', stock: 0, fund: 0 }, { day: NIGHT, stock: 37, fund: 27 }]);
    expect(series.every((d) => Number.isInteger(d.stock) && Number.isInteger(d.fund))).toBe(true);
    // the percents are the update's own moves, rounded once: one day counted from, one rule
    expect(update.moves).toMatchObject({ from: '2026-12-10', to: NIGHT, stock: { fromClose: 472.75, toClose: 490.02 }, fund: { symbol: 'XLI', fromClose: 161.54, toClose: 165.98 } });
  });
  it('it writes nothing, and reads no check\'s record and no wake', async () => {
    const db = await checkedWorld();
    const before = db.everything();
    const commits = db.log.commits.length;
    const queries = db.log.queries.length;
    const gets = db.log.getAlls.length;
    await ask(db);
    expect(db.everything()).toEqual(before);
    expect(db.log.commits).toHaveLength(commits);
    const read = [...db.log.queries.slice(queries).map((q) => q.collection), ...db.log.getAlls.slice(gets).flatMap((g) => g.paths.map((p) => p.split('/')[0]))];
    expect([...new Set(read)].sort()).toEqual(['agents', REPORT_DATES, 'dailyBarNights', 'dailyBars', 'dailySplitFiles', EVENTS, 'ideaUpdates']);
    // the one query on updates is by the player's id alone: no composite index
    expect(db.log.queries.slice(queries).filter((q) => q.collection === 'ideaUpdates')).toEqual([{ collection: 'ideaUpdates', where: [['userId', '==', UID]], orderBy: null, limit: null, select: null }]);
  });
  // The fake database's log keeps queries and getAlls: a document asked for BY ITS ID leaves no line there, so the row
  // above cannot see one. This row watches those (review UP8-3).
  it('by document id it asks only for what the row above names and the plan: no check\'s record, no wake, no request', async () => {
    const db = await checkedWorld();
    const asked = [];
    const watched = { ...db, collection: (name) => { const col = db.collection(name); return { ...col, doc: (id) => { asked.push(name); return col.doc(id); } }; } };
    expect(await readPanel(watched, { uid: UID, planId: PLAN_ID, nowMs: NOW })).toEqual(await ask(db));
    expect([...new Set(asked)].sort()).toEqual(BY_ID);
    for (const never of ['ideaChecks', 'ideaWakes', 'ideaWakeNights', 'ideaCheckRequests']) expect(asked, never).not.toContain(never);
    // the control: the watch does see a document asked for by its id
    await watched.collection('ideaChecks').doc('any').get();
    expect(asked).toContain('ideaChecks');
  });
  it('the switches change what it says: the next check\'s day, "Check again", the way into the pattern', async () => {
    const db = await checkedWorld();
    flags.checks = true;
    expect((await ask(db)).check).toEqual({ code: 'quiet', day: NIGHT, words: 'Dec 18', next: { day: '2026-12-28', words: 'Dec 28', due: false }, on: true });
    // a request needs the wake job AND the check: either one off, there is no button
    expect((await ask(db)).actions.again).toBe(false);
    flags.wakes = true;
    expect((await ask(db)).actions.again).toBe(true);
    flags.checks = false;
    expect((await ask(db)).actions.again).toBe(false);
    expect(panelSwitches()).toEqual({ checksOn: false, requestsOn: false, pictureOn: false });
    Object.assign(flags, { checks: true, wakes: true, picture: true });
    expect(panelSwitches()).toEqual({ checksOn: true, requestsOn: true, pictureOn: true });
  });
  it('a next check day that has come reads "due"; once it has passed it is not sent, in the panel and on the tab\'s row', async () => {
    const db = await checkedWorld();
    flags.checks = true;
    expect((await ask(db, { nowMs: Date.parse('2026-12-28T15:00:00.000Z') })).check.next).toEqual({ day: '2026-12-28', words: 'Dec 28', due: true });
    expect((await ask(db, { nowMs: Date.parse('2026-12-27T15:00:00.000Z') })).check.next).toMatchObject({ due: false });
    // 11 PM in New York on the 27th is the 28th in UTC: the day compared is the Eastern one
    expect((await ask(db, { nowMs: Date.parse('2026-12-28T04:00:00.000Z') })).check.next).toMatchObject({ day: '2026-12-28', due: false });
    // the day after: the server says "due" and sends no day (the stored plan keeps it: the nightly wake reads it)
    expect((await ask(db, { nowMs: Date.parse('2026-12-29T15:00:00.000Z') })).check.next).toEqual({ day: null, words: null, due: true });
    // 11 PM in New York on the 28th is the 29th in UTC: the 28th is still today, and still said
    expect((await ask(db, { nowMs: Date.parse('2026-12-29T04:00:00.000Z') })).check.next).toEqual({ day: '2026-12-28', words: 'Dec 28', due: true });
    const plan = db.peek(`ideaPlans/${PLAN_ID}`);
    expect(plan.nextCheck.date).toBe('2026-12-28');
    expect(rowCheckOf(plan, { todayEt: '2026-12-29' }).next).toEqual({ day: null, words: null, due: true });
    expect(rowCheckOf(plan, { todayEt: '2026-12-28' }).next).toEqual({ day: '2026-12-28', words: 'Dec 28', due: true });
  });
  it('the row\'s state on the Plans tab is the same rule, from the plan alone', async () => {
    const db = await checkedWorld();
    const plan = db.peek(`ideaPlans/${PLAN_ID}`);
    flags.checks = true;
    expect(rowCheckOf(plan, { todayEt: '2026-12-19' })).toEqual((await ask(db)).check);
    flags.checks = false;
    expect(rowCheckOf(planOfNight(), { todayEt: '2026-12-19' })).toEqual({ code: 'not_checked', day: null, words: null, next: null, on: false });
  });
});

describe('only that player', () => {
  it('another player\'s plan, a plan that is not there and a malformed id are refused as the plan store refuses them', async () => {
    const db = await checkedWorld();
    await expect(ask(db, { uid: 'someone-else' })).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
    await expect(ask(db, { planId: 'no-such-plan' })).rejects.toMatchObject({ status: 404, code: 'plan_not_found' });
    for (const planId of ['', 'a/b', 'a b', '..', null, undefined, 7, 'x'.repeat(200)]) await expect(ask(db, { planId })).rejects.toMatchObject({ status: 400, code: 'invalid_request' });
    for (const uid of ['', null, undefined, 7]) await expect(ask(db, { uid })).rejects.toThrow(/signed-in player/);
  });
  it('an update stored under another player\'s id is not shown, though it names this plan', async () => {
    const db = await checkedWorld();
    const mine = updateOfWorld(db);
    db.put('ideaUpdates/forged', { ...mine, updateId: 'forged', userId: 'someone-else', night: '2026-12-21', at: '2026-12-22T13:00:00.000Z', line: { text: 'Not yours.', by: 'model', code: null } });
    db.put('ideaUpdates/other-plan', { ...mine, updateId: 'other-plan', planId: 'plan-2', night: '2026-12-21', at: '2026-12-22T13:00:00.000Z', line: { text: 'Another plan\'s.', by: 'code', code: null } });
    const got = await ask(db);
    expect(got.update.updateId).toBe(mine.updateId);
    expect(got.earlier.items).toEqual([]);
    expect(JSON.stringify(got)).not.toMatch(/Not yours|Another plan/);
  });
  it('an answer kept under another player\'s id, or for another update, is not counted as this player\'s', async () => {
    const db = await checkedWorld();
    const update = updateOfWorld(db);
    const idOf = (kind, variant = null) => eventIdOf({ sessionId: PLAN_ID, kind, stepId: update.updateId, attempt: update.at, variant });
    const entry = (kind, detail, over = {}) => ({ entryId: idOf(kind, detail.answer ?? null), userId: UID, sessionId: PLAN_ID, kind, detail: { updateId: update.updateId, ...detail }, ...over });
    db.put(`ideaEvents/${idOf('player_marked')}`, entry('player_marked', { mark: 'useful' }, { userId: 'someone-else' }));
    db.put(`ideaEvents/${idOf('update_answered', 'keep')}`, entry('update_answered', { answer: 'keep' }, { detail: { updateId: 'another-update', answer: 'keep' } }));
    db.put(`ideaEvents/${idOf('update_answered', 'stop')}`, entry('update_answered', { answer: 'stop' }, { sessionId: 'plan-2' }));
    expect(await ask(db)).toMatchObject({ update: { mark: null, answers: [] } });
    // the player's own are counted
    db.put(`ideaEvents/${idOf('player_marked')}`, entry('player_marked', { mark: 'not_useful' }));
    db.put(`ideaEvents/${idOf('update_answered', 'check_again')}`, entry('update_answered', { answer: 'check_again' }));
    expect(await ask(db)).toMatchObject({ update: { mark: 'not_useful', answers: ['check_again'] } });
  });
});

describe('a part that cannot be read does not take the panel with it', () => {
  const failing = (db, when) => ({
    ...db,
    collection: (name) => { if (when({ collection: name })) throw new Error('planted: the store is down'); return db.collection(name); },
    getAll: async (...refs) => { if (refs.some((r) => r?.path && when({ path: r.path }))) throw new Error('planted: the store is down'); return db.getAll(...refs); },
  });
  it('the prices: the line says it was not read, and the rest stands', async () => {
    const db = await checkedWorld();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const got = await ask(failing(db, ({ path }) => path?.startsWith('dailyBars/')));
    expect(got.price).toEqual({ state: 'withheld', why: 'not_read' });
    expect(got).toMatchObject({ head: { code: 'quiet' }, update: { result: 'quiet' }, actions: { keep: true } });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toMatch(/price since following/);
  });
  it('the scan\'s read, and the player\'s answers', async () => {
    const db = await checkedWorld();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // the pattern rests on that same read: null with it, and the log says it once
    expect(await ask(failing(db, ({ collection }) => collection === 'agents'))).toMatchObject({ scan: { state: 'not_read' }, pattern: null });
    expect(warn).toHaveBeenCalledTimes(1);
    const got = await ask(failing(db, ({ path }) => path?.startsWith('ideaEvents/')));
    expect(got).toMatchObject({ update: { mark: null, answers: [] }, price: { state: 'shown' } });
    // the notes stand, and say of every week that what the player did is not known: null, not "nothing"
    expect(got.notes.weeks.map((w) => [w.code, w.did])).toEqual([['picked', null], ['quiet', null]]);
    expect(warn).toHaveBeenCalledTimes(2);
  });
  it('the notes: null when their own code fails; the rest is as it was, and the log says so once', async () => {
    const db = await checkedWorld();
    const whole = await ask(db);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    flags.broken = 'notes';
    expect(await ask(db)).toEqual({ ...whole, notes: null });
    expect(warn.mock.calls).toEqual([[expect.stringMatching(/the notes was not read/), 'planted: the notes broke']]);
  });
  it('the calendar: null when the report dates cannot be read, and when its own code fails; the rest is as it was, and the log says so once', async () => {
    const db = await checkedWorld();
    const whole = await ask(db);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await ask(failing(db, ({ path }) => path?.startsWith(`${REPORT_DATES}/`)))).toEqual({ ...whole, calendar: null });
    expect(warn.mock.calls).toEqual([[expect.stringMatching(/the report dates was not read/), 'planted: the store is down']]);
    flags.broken = 'calendar';
    expect(await ask(db)).toEqual({ ...whole, calendar: null });
    expect(warn.mock.calls.slice(1)).toEqual([[expect.stringMatching(/the calendar was not read/), 'planted: the calendar broke']]);
  });
  it('the pattern: null when its own code fails; the scan\'s word and line stand, and the log says so once', async () => {
    const db = await checkedWorld();
    const whole = await ask(db);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    flags.broken = 'pattern';
    expect(await ask(db)).toEqual({ ...whole, pattern: null });
    expect(warn.mock.calls).toEqual([[expect.stringMatching(/the pattern was not read/), 'planted: the pattern broke']]);
  });
  it('the sources: null when their own code fails; the level and the rest are as they were, and the log says so once', async () => {
    const db = await checkedWorld();
    const whole = await ask(db);
    expect([whole.sources.length, whole.level]).toEqual([1, 'thin']);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    flags.broken = 'sources';
    expect(await ask(db)).toEqual({ ...whole, sources: null });
    expect(warn.mock.calls).toEqual([[expect.stringMatching(/the sources was not read/), 'planted: the sources broke']]);
  });
  it('the sources and the level: null when the plan\'s research cannot be read; the sources alone when only its record cannot', async () => {
    const db = await checkedWorld();
    const whole = await ask(db);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(await ask(failing(db, ({ collection }) => collection === 'sharedResearchSessions'))).toEqual({ ...whole, sources: null, level: null });
    expect(warn.mock.calls).toEqual([[expect.stringMatching(/the plan's research was not read/), 'planted: the store is down']]);
    // a record that is not there, or another player's: no sources can be told, and the level stored on the session stands
    const record = db.peek(`researchWork/sr_${PLAN_ID}`);
    for (const bad of [{ ...record, userId: 'someone-else' }, { ...record, findings: null }]) {
      db.put(`researchWork/sr_${PLAN_ID}`, bad);
      expect(await ask(db)).toEqual({ ...whole, sources: null });
    }
    // the session of another player under this plan's id is refused by the research store's own read
    db.put(`researchWork/sr_${PLAN_ID}`, record);
    db.put(`sharedResearchSessions/${PLAN_ID}`, { ...db.peek(`sharedResearchSessions/${PLAN_ID}`), userId: 'someone-else' });
    expect(await ask(db)).toEqual({ ...whole, sources: null, level: null });
    expect(warn).toHaveBeenCalledTimes(2);
  });
  it('the plan and the updates are the panel itself: their failure is the request\'s', async () => {
    const db = await checkedWorld();
    await expect(ask(failing(db, ({ collection }) => collection === 'ideaUpdates'))).rejects.toThrow(/planted/);
    await expect(ask(failing(db, ({ collection }) => collection === 'ideaPlans'))).rejects.toThrow(/planted/);
  });
});

describe('the price since following, from the stored bars', () => {
  const splitOn = (symbol, date) => ({ [`dailyBars/${symbol}_2026`]: { splits: { [date]: { ratio: 2, split: '2.000000/1.000000' } } } });
  /** The night's stored documents with one changed: a document's own fields are laid over the seeded ones. */
  async function worldWith(change) {
    const seed = seedOf();
    const docs = structuredClone(seed);
    for (const [path, over] of Object.entries(change)) docs[path] = over === null ? undefined : { ...docs[path], ...over };
    for (const path of Object.keys(docs)) if (docs[path] === undefined) delete docs[path];
    return checkDbOf(docs);
  }
  it('withheld across a split of the stock since the day it counts from, and across one of its sector fund', async () => {
    expect((await ask(await worldWith(splitOn('DE', '2026-12-15')))).price).toEqual({ state: 'withheld', why: 'split_since' });
    expect((await ask(await worldWith(splitOn('XLI', '2026-12-16')))).price).toEqual({ state: 'withheld', why: 'split_since' });
    // a split before the day it counts from, or of the market's fund, is not across the line
    expect((await ask(await worldWith(splitOn('DE', '2026-12-10')))).price.state).toBe('shown');
    expect((await ask(await worldWith(splitOn('DE', '2026-11-02')))).price.state).toBe('shown');
    expect((await ask(await worldWith(splitOn('SPY', '2026-12-15')))).price.state).toBe('shown');
  });
  it('withheld when a night since then has no record of its splits: "no split" cannot be said of it', async () => {
    expect((await ask(await worldWith({ 'dailyBarNights/2026-12-16': null }))).price).toEqual({ state: 'withheld', why: 'split_not_known' });
    expect((await ask(await worldWith({ 'dailyBarNights/2026-12-10': null }))).price.state).toBe('shown');
  });
  it('a plan followed after the latest decided night has nothing to show yet; one with no stock none at all', async () => {
    const late = planOfNight();
    late.createdAt = '2026-12-19T13:30:00.000Z';
    expect((await ask(checkDbOf(seedOf({ plan: late })))).price).toEqual({ state: 'withheld', why: 'starts_later' });
    const bare = planOfNight();
    bare.choice = { ...bare.choice, symbol: null };
    expect((await ask(checkDbOf(seedOf({ plan: bare })))).price).toEqual({ state: 'withheld', why: 'no_price' });
  });
  it('the fund is left out, and the stock\'s percent stands, when the fund has no bar on the day it counts from', async () => {
    const seed = seedOf();
    const fund = structuredClone(seed['dailyBars/XLI_2026']);
    delete fund.bars['2026-12-10'];
    const got = (await ask(checkDbOf({ ...seed, 'dailyBars/XLI_2026': fund }))).price;
    expect(got).toMatchObject({ state: 'shown', stock: { symbol: 'DE', percent: 3.7, text: '+3.7' }, fund: null, fundLeftOut: 'no_price' });
  });
  it('an ended plan has no price line and no scan read, and none is read for it', async () => {
    const db = await checkedWorld();
    const plan = db.peek(`ideaPlans/${PLAN_ID}`);
    db.put(`ideaPlans/${PLAN_ID}`, { ...plan, status: 'ended', ended: { at: '2026-12-19T13:30:00.000Z', by: 'player', reason: 'player_stopped' } });
    const queries = db.log.queries.length;
    const gets = db.log.getAlls.length;
    flags.picture = true;
    const got = await ask(db);
    expect(got.pattern).toEqual({ now: null, replay: false });
    expect(got).toMatchObject({ following: false, price: null, scan: null, check: { code: 'ended', next: null }, head: { code: 'ended' }, actions: { first: null, keep: false, again: false, stop: false, mark: true, newIdea: true } });
    expect(got.ended).toEqual({ by: 'player', reason: 'player_stopped', day: '2026-12-19', words: 'Dec 19' });
    const read = [...db.log.queries.slice(queries).map((q) => q.collection), ...db.log.getAlls.slice(gets).flatMap((g) => g.paths.map((p) => p.split('/')[0]))];
    expect([...new Set(read)].sort()).toEqual([REPORT_DATES, EVENTS, 'ideaUpdates']);
  });
});

describe('the plan\'s calendar (monitoring in tabs, the server half, Part B)', () => {
  const datesOf = (symbol, reports, { night = NIGHT, from = '2026-12-11', through = '2027-03-23' } = {}) => ({ [`${REPORT_DATES}/${symbol}`]: { schema: REPORT_DATES_SCHEMA_ID, symbol, night, readAt: '2026-12-19T12:00:00.000Z', from, through, reports } });
  const withPeers = () => {
    const plan = planOfNight();
    plan.research.fields.peers = { ...plan.research.fields.peers, items: [{ symbol: 'NUE', name: 'Nucor', relation: 'supplier' }, { symbol: 'CAT', name: 'Caterpillar', relation: 'competitor' }] };
    return plan;
  };
  const own = (c) => c.days.filter((d) => ['plan', 'company', 'around'].includes(d.kind)).map((d) => [d.day, d.kind, d.code, d.symbol, d.timing, d.expected, d.afterCheck]);
  it('from stored documents: what the job stored of the check, and each company\'s report dates', async () => {
    const more = { ...datesOf('DE', [{ date: '2027-02-18', timing: 'BeforeMarket', period: '2027-01-31' }]), ...datesOf('NUE', [{ date: '2026-12-22', timing: 'AfterMarket', period: '2026-11-30' }], { night: '2026-12-17', through: '2027-03-22' }) };
    const db = await checkedWorld({ plan: withPeers(), more });
    const got = (await ask(db)).calendar;
    // the third company was read by nobody but the plan's own research, a week before
    expect(got.reports).toEqual({ by: 'both', readOn: '2026-12-11', through: '2027-01-05' });
    expect(own(got)).toEqual([
      ['2026-12-11', 'plan', 'followed', null, null, false, false], ['2026-12-18', 'plan', 'check_quiet', null, null, false, false],
      ['2026-12-22', 'around', 'report', 'NUE', 'after', false, false], ['2027-02-18', 'company', 'report', 'DE', 'before', true, false],
    ]);
    expect(got.noDate).toEqual([{ symbol: 'CAT', name: 'Caterpillar', relation: 'competitor', why: 'none' }]);
    expect(got.days.filter((d) => d.kind === 'closed').map((d) => [d.day, d.code])).toEqual([['2026-12-25', 'christmas'], ['2027-01-01', 'new_year'], ['2027-01-18', 'mlk_day'], ['2027-02-15', 'presidents_day']]);
  });
  it('the next check and "a check follows" come with the switches: the check\'s for the day, both for the report', async () => {
    const db = await checkedWorld({ more: datesOf('DE', [{ date: '2027-02-18', timing: null, period: null }]) });
    const said = async (checks, wakes) => { Object.assign(flags, { checks, wakes }); const c = (await ask(db)).calendar; return [c.days.filter((d) => d.code === 'next_check').map((d) => d.day), c.days.filter((d) => d.code === 'report').map((d) => d.afterCheck)]; };
    expect(await said(false, false)).toEqual([[], [false]]);
    expect(await said(true, false)).toEqual([['2026-12-28'], [false]]);
    expect(await said(false, true)).toEqual([[], [false]]);
    expect(await said(true, true)).toEqual([['2026-12-28'], [true]]);
  });
  it('one document is asked for each of the plan\'s own companies, by its id, and no other', async () => {
    const db = await checkedWorld({ plan: withPeers(), more: { ...datesOf('DE', []), ...datesOf('TSCO', []) } });
    const gets = db.log.getAlls.length;
    await ask(db);
    expect(db.log.getAlls.slice(gets).filter((g) => g.paths.some((p) => p.startsWith(REPORT_DATES))).map((g) => g.paths)).toEqual([['DE', 'NUE', 'CAT'].map((s) => `${REPORT_DATES}/${s}`)]);
    expect(db.log.queries.filter((q) => q.collection === REPORT_DATES)).toEqual([]);
  });
  it('every check of a long plan is on it, though the panel shows the newest few: one query, as before', async () => {
    const db = await checkedWorld();
    const mine = updateOfWorld(db);
    const nights = sessionsThrough('2027-01-29').slice(-28);
    nights.forEach((night, i) => db.put(`ideaUpdates/more-${i}`, { ...mine, updateId: `more-${i}`, checkId: `check-more-${i}`, night, at: `${night}T23:00:00.000Z` }));
    const queries = db.log.queries.length;
    const got = await ask(db, { nowMs: Date.parse('2027-01-30T15:00:00.000Z') });
    expect(got.calendar.days.filter((d) => d.code === 'check_quiet').map((d) => d.day)).toEqual([...new Set([NIGHT, ...nights])].sort());
    expect(got.earlier).toMatchObject({ more: true });
    expect(got.earlier.items).toHaveLength(5);
    expect(db.log.queries.slice(queries).filter((q) => q.collection === 'ideaUpdates')).toHaveLength(1);
  });
  it('an ended plan keeps its calendar, with the day it ended and no check to come', async () => {
    const db = await checkedWorld({ more: datesOf('DE', [{ date: '2027-02-18', timing: null, period: null }]) });
    Object.assign(flags, { checks: true, wakes: true });
    db.put(`ideaPlans/${PLAN_ID}`, { ...db.peek(`ideaPlans/${PLAN_ID}`), status: 'ended', ended: { at: '2026-12-19T13:30:00.000Z', by: 'player', reason: 'player_stopped' } });
    expect(own((await ask(db)).calendar)).toEqual([
      ['2026-12-11', 'plan', 'followed', null, null, false, false], ['2026-12-18', 'plan', 'check_quiet', null, null, false, false], ['2026-12-19', 'plan', 'ended', null, null, false, false],
      ['2027-02-18', 'company', 'report', 'DE', null, true, false],
    ]);
  });
});

describe('the agent\'s notes, one page a week (monitoring in tabs, the server half, Part D)', () => {
  /** The plan as the job left it, checked on each of the `n` sessions up to Friday 29 Jan 2027 as well: `more-0` is the oldest of those. */
  async function longWorld(n) {
    const db = await checkedWorld();
    const mine = updateOfWorld(db);
    const nights = sessionsThrough('2027-01-29').slice(-n);
    nights.forEach((night, i) => db.put(`ideaUpdates/more-${i}`, { ...mine, updateId: `more-${i}`, checkId: `check-more-${i}`, night, at: `${night}T23:00:00.000Z` }));
    const plan = db.peek(`ideaPlans/${PLAN_ID}`);
    db.put(`ideaPlans/${PLAN_ID}`, { ...plan, rev: plan.rev + n, lastCheck: { ...plan.lastCheck, night: nights.at(-1), checkId: `check-more-${n - 1}` } });
    return db;
  }
  const LATER = { nowMs: Date.parse('2027-01-30T15:00:00.000Z') }; // that Saturday, 10 AM in New York
  const say = (db, op, updateId, nowIso, more = {}) => op(db, { uid: UID, planId: PLAN_ID, updateId, nowIso, ...more });
  const did = (panel) => panel.notes.weeks.flatMap((w) => w.did.map((d) => [w.week, d.day, d.code]));
  /** What one panel asked of the event record: a list of ids for each read. */
  const askedOfRecord = async (db, over) => { const n = db.log.getAlls.length; const panel = await ask(db, over); return { panel, reads: db.log.getAlls.slice(n).map((g) => g.paths.filter((p) => p.startsWith(`${EVENTS}/`))).filter((p) => p.length > 0) }; };

  it('what the player answered, as the answers\' own code stored it: in the week it was given, for the newest twelve updates; the newest one\'s own part is as it was', async () => {
    const db = await longWorld(13); // fourteen in all: more-12 is the newest, more-1 the twelfth, and more-0 the thirteenth
    Object.assign(flags, { checks: true, wakes: true });
    await say(db, markUpdate, 'more-0', '2027-01-12T15:00:00.000Z', { mark: 'useful' });
    await say(db, markUpdate, 'more-1', '2027-01-13T15:00:00.000Z', { mark: 'not_useful' });
    await say(db, askAgain, 'more-9', '2027-01-27T15:00:00.000Z', { requestId: 'press-1' });
    await say(db, keepUpdate, 'more-9', '2027-01-27T16:00:00.000Z');
    await say(db, keepUpdate, 'more-12', '2027-01-30T14:00:00.000Z');
    const got = await ask(db, LATER);
    expect(did(got)).toEqual([
      ['2026-12-07', '2026-12-11', 'followed'], ['2027-01-11', '2027-01-13', 'not_useful'],
      ['2027-01-25', '2027-01-27', 'check_again'], ['2027-01-25', '2027-01-27', 'keep'], ['2027-01-25', '2027-01-30', 'keep'],
    ]);
    expect(got.notes.older).toBe(true);
    expect(got.update).toMatchObject({ updateId: 'more-12', mark: null, answers: ['keep'] });
    // every check of it is known, so every number is all of them
    expect(got.notes.weeks.map((w) => [w.week, w.code, w.numbers.checks, w.numbers.every])).toEqual([
      ['2026-12-07', 'picked', 0, true], ['2026-12-14', 'quiet', 1, true], ['2026-12-21', 'no_check', 0, true], ['2026-12-28', 'no_check', 0, true], ['2027-01-04', 'no_check', 0, true],
      ['2027-01-11', 'quiet', 4, true], ['2027-01-18', 'quiet', 4, true], ['2027-01-25', 'quiet', 5, true],
    ]);
  });
  it('the answers are one read, by id: four for the newest update and three for each of the eleven before it, however many there are', async () => {
    const none = await askedOfRecord(checkDbOf(seedOf({ plan: planOfNight(), more: researchDocs() })));
    expect([none.reads, none.panel.notes.weeks.map((w) => w.code), none.panel.notes.older]).toEqual([[], ['picked', 'no_check'], false]);
    for (const [n, documents, older] of [[1, 7, false], [11, 37, false], [12, 37, true], [30, 37, true]]) {
      const { panel, reads } = await askedOfRecord(await longWorld(n), LATER);
      expect([reads.length, reads[0].length, new Set(reads[0]).size, panel.notes.older], String(n)).toEqual([1, documents, documents, older]);
    }
  });
  it('an answer kept under another player\'s id, for another plan or for another update is in no week, whichever update it is', async () => {
    const db = await longWorld(2);
    await say(db, keepUpdate, 'more-0', '2027-01-29T15:00:00.000Z');
    const [path, entry] = Object.entries(db.everything()).find(([p, e]) => p.startsWith(`${EVENTS}/`) && e.kind === 'update_answered');
    expect(did(await ask(db, LATER))).toHaveLength(2);
    for (const forged of [{ userId: 'someone-else' }, { sessionId: 'plan-2' }, { kind: 'player_marked' }, { detail: { ...entry.detail, updateId: 'more-1' } }, { detail: { ...entry.detail, answer: 'check_again' } }]) {
      db.put(path, { ...entry, ...forged });
      expect(did(await ask(db, LATER)), JSON.stringify(forged)).toEqual([['2026-12-07', '2026-12-11', 'followed']]);
    }
  });
  it('a Stop from the panel is one act, on the last page, though the record holds two entries of it', async () => {
    const db = await checkedWorld();
    const { updateId } = updateOfWorld(db);
    await say(db, stopFromPanel, updateId, '2026-12-22T15:00:00.000Z', { rev: 2 });
    expect(Object.values(db.all(EVENTS)).map((e) => e.kind).sort()).toEqual(expect.arrayContaining(['plan_stopped', 'update_answered']));
    const got = await ask(db, LATER);
    expect(did(got)).toEqual([['2026-12-07', '2026-12-11', 'followed'], ['2026-12-21', '2026-12-22', 'stop']]);
    expect(got.notes.weeks.at(-1)).toMatchObject({ days: [null, 'ended', null, null, 'closed'], code: 'ended', next: null });
    expect(got.update.answers).toEqual(['stop']);
  });
  it('the next check on this week\'s page is the panel\'s own, and is there only while checks run', async () => {
    const db = await checkedWorld();
    expect((await ask(db)).notes.weeks.map((w) => w.next)).toEqual([null, null]);
    flags.checks = true;
    const got = await ask(db);
    expect([got.check.next.day, got.notes.weeks.map((w) => w.next)]).toEqual(['2026-12-28', [null, '2026-12-28']]);
  });
});

describe('the scan\'s read of the plan\'s own stock, for the player\'s archetype (the third question)', () => {
  const AT = Date.parse('2026-12-22T15:00:00.000Z'); // the morning after the scan's night
  /** One of the plan page's stored worlds, with the nights' records the price line asks for. */
  function scanWorld(name, more = {}) {
    const world = worldOf(name);
    const nights = Object.fromEntries(sessionsThrough(S).slice(-12).map((d) => [`dailyBarNights/${d}`, nightDocOf(d)]));
    return { world, db: makeWakeDb({ ...world.docs, ...nights, [`ideaPlans/${world.plan.planId}`]: world.plan, ...more }, { nested: true }) };
  }
  const read = async (name, more) => { const { world, db } = scanWorld(name, more); return readPanel(db, { uid: PLAYER, planId: world.plan.planId, nowMs: AT }); };
  it('a found setup: the scan\'s own word and line, its night, and the way in only while the picture is on (answer 10)', async () => {
    const got = await read('T1');
    expect(got.scan).toMatchObject({ state: 'read', answer: 'found', answerWord: 'Found', night: S, nightWords: 'Dec 21', play: false });
    expect(got.scan.line).toMatch(/^Setup on Mon Dec 21\. It is in an uptrend/);
    flags.picture = true;
    expect((await read('T1')).scan.play).toBe(true);
    // the Diversifier's own pattern, for a player whose agent is one
    expect((await read('D1')).scan).toMatchObject({ state: 'read', answer: 'found', play: true });
  });
  it('a setup that is not there yet is read and has no way in, picture on or off', async () => {
    flags.picture = true;
    const got = await read('T4');
    expect(got.scan).toMatchObject({ state: 'read', answer: 'waiting', answerWord: 'Waiting', play: false });
    expect(got.scan.line).toMatch(/^Waiting\./);
  });
  it('a player with no agent has no archetype: the panel says so, and the rest stands', async () => {
    const got = await read('T1', { 'agents/agent-1': { ownerId: 'someone-else', archetype: 'momentum_chaser', name: 'Ace' } });
    expect(got.scan).toEqual({ state: 'no_pattern', why: 'no_archetype' });
    expect(got.price).toMatchObject({ state: 'shown', from: '2026-12-11', through: S, stock: { symbol: 'AAPL', text: '+1.8' }, fund: { symbol: 'XLK', text: '-1.2' } });
    // not checked yet, and no update: nothing to keep or to mark; Stop is there
    expect(got).toMatchObject({ head: { code: 'not_checked' }, update: null, actions: { first: null, keep: false, again: false, stop: true, mark: false, newIdea: false } });
  });
  it('the pattern (Part E): how many of its steps hold tonight and the first that does not, in the picture\'s own line, whether the picture is on or not; its replay only while it is on', async () => {
    const off = await read('T4');
    expect(off.pattern).toEqual({
      now: { night: S, title: 'Trend Follower, Pullback and Resume', held: 2, of: 6, step: { number: 3, heading: 'It dipped to its 20-day average', why: null, line: expect.stringMatching(/^Not yet\. Its lowest low of the last three sessions is \$/) } },
      replay: false,
    });
    expect((await read('T1')).pattern).toEqual({ now: { night: S, title: 'Trend Follower, Pullback and Resume', held: 6, of: 6, step: null }, replay: false });
    flags.picture = true;
    expect((await read('T4')).pattern).toEqual({ ...off.pattern, replay: true });
    // no steps play tonight, or the stock was not judged: the night the plan came in can still be replayed
    for (const name of ['T7', 'D6', 'splitInside']) expect((await read(name)).pattern, name).toEqual({ now: null, replay: true });
    // no pattern for the archetype, no agent, and no row for the night: neither
    const agent = (over) => ({ 'agents/agent-1': { ownerId: PLAYER, archetype: 'momentum_chaser', name: 'Ace', ...over } });
    const night = { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: '2026-12-22', lastFinishedAt: 'x' } };
    for (const more of [agent({ archetype: 'degen' }), agent({ ownerId: 'someone-else' }), night]) expect((await read('T1', more)).pattern).toEqual({ now: null, replay: false });
  });
  it('a Contrarian\'s, each of its codes: the read\'s own sentence with both labels, how many of its four steps hold, and never a replay, the picture on or off', async () => {
    const said = {};
    for (const on of [false, true]) {
      flags.picture = on;
      for (const name of ['R1', 'R2', 'R9', 'B1', 'B2', 'B3', 'R1volume']) {
        const { scan, pattern } = await read(name);
        // the sentence is the archetype's read of that stored row, whole (its words are held in its own folder), with its night
        expect([scan.state, scan.night, scan.labels.length, /[{}]|\btoday\b|\btonight\b/i.test(scan.line)], name).toEqual(['read', S, 2, false]);
        expect(scan.labels[0]).toBe('Look only');
        // the way into the pattern is there for a found setup alone, and only while the picture is on
        expect(scan.play, name).toBe(on && scan.answer === 'found');
        said[name] = [scan.answer, scan.answerWord, scan.line.split('. ')[0], pattern.now && [pattern.now.held, pattern.now.of, pattern.now.step?.number ?? null, pattern.now.step?.why ?? null], pattern.replay];
      }
      expect(said).toEqual({
        R1: ['found', 'Found', 'Setup on Mon Dec 21', [4, 4, null, null], false], R2: ['found', 'Found', 'Setup on Mon Dec 21', [4, 4, null, null], false],
        R9: ['found', 'Found', 'Setup on Mon Dec 21', [3, 4, 4, 'no_levels'], false], B1: ['nothing_yet', 'Nothing yet', 'Nothing yet', null, false],
        B2: ['nothing_yet', 'Nothing yet', 'Nothing yet', [1, 4, 2, null], false], B3: ['nothing_yet', 'Nothing yet', 'Nothing yet', [2, 4, 3, null], false],
        R1volume: ['not_judged', 'Not judged', 'Not judged on Mon Dec 21', null, false],
      });
    }
  });
  it('a player who has changed archetype since: `now` is by today\'s, as the scan\'s line beside it, and the replay by the one the plan was followed with; the second read is made only then, and only while the picture is on', async () => {
    /** One read of a world, T1 (the Trend Follower's) unless it is named, by this agent, of a plan that keeps this archetype: its answer, and which scan states and agents it asked for. */
    const by = async (today, kept, name = 'T1', more = {}) => {
      const { world, db } = scanWorld(name, { 'agents/agent-1': { ownerId: PLAYER, archetype: today, name: 'Ace' }, ...more });
      const { archetype: _none, ...plan } = world.plan;
      db.put(`ideaPlans/${plan.planId}`, kept === undefined ? plan : { ...plan, archetype: kept });
      const states = [];
      const watched = { ...db, collection: (name) => { const col = db.collection(name); return name === 'setupScanState' ? { ...col, doc: (id) => { states.push(id); return col.doc(id); } } : col; } };
      const { pattern, scan } = await readPanel(watched, { uid: PLAYER, planId: world.plan.planId, nowMs: AT });
      return { held: pattern.now?.held ?? null, replay: pattern.replay, scan: scan.state, states, agents: db.log.queries.filter((q) => q.collection === 'agents').length };
    };
    flags.picture = true;
    // today's has no pattern, the plan's own has one: the replay stands. The other way round it does not
    expect(await by('degen', 'momentum_chaser')).toEqual({ held: null, replay: true, scan: 'no_pattern', states: ['tf1'], agents: 1 });
    expect(await by('momentum_chaser', 'degen')).toEqual({ held: 6, replay: false, scan: 'read', states: ['tf1'], agents: 1 });
    // a Contrarian today who followed as a Trend Follower: the Contrarian's steps, and the Trend Follower's replay. The other way
    // round: the Trend Follower's steps (none that night: it is in a downtrend), and no replay
    const row = tf1Row('CSCO', MADE_OF.R1.bars);
    const beside = { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: S, lastFinishedAt: 'x' }, [`setupScanRows/${row.id}`]: row };
    expect(await by('contrarian', 'momentum_chaser', 'R1', beside)).toEqual({ held: 4, replay: true, scan: 'read', states: ['ct1', 'tf1'], agents: 1 });
    expect(await by('momentum_chaser', 'contrarian', 'R1', beside)).toEqual({ held: null, replay: false, scan: 'read', states: ['tf1', 'ct1'], agents: 1 });
    expect(await by('contrarian', 'contrarian', 'R1')).toEqual({ held: 4, replay: false, scan: 'read', states: ['ct1'], agents: 1 });
    // the plan's own family has no night yet
    expect(await by('momentum_chaser', 'diversifier')).toEqual({ held: 6, replay: false, scan: 'read', states: ['tf1', 'dv1'], agents: 1 });
    // nothing changed, or the plan keeps none: one read
    for (const kept of ['momentum_chaser', null, undefined]) expect(await by('momentum_chaser', kept), String(kept)).toEqual({ held: 6, replay: true, scan: 'read', states: ['tf1'], agents: 1 });
    flags.picture = false;
    expect(await by('degen', 'momentum_chaser')).toEqual({ held: null, replay: false, scan: 'no_pattern', states: [], agents: 1 });
  });
  it('only the plan\'s own stock is read: no scan row of a candidate or a peer of its research is opened', async () => {
    const world = worldOf('T1');
    const plan = { ...world.plan, research: { ...world.plan.research, candidates: [{ symbol: 'AAPL' }, { symbol: 'CSCO' }], fields: { ...world.plan.research?.fields, peers: { items: [{ symbol: 'MSFT' }] } } } };
    const { db } = scanWorld('T1', { [`ideaPlans/${plan.planId}`]: plan });
    // every document opened by its id, as the scan's reader opens its rows
    const opened = [];
    const watched = {
      ...db,
      collection: (name) => new Proxy(db.collection(name), {
        get: (col, key) => (key === 'doc' ? (id) => { opened.push(`${name}/${id}`); return col.doc(id); } : typeof col[key] === 'function' ? col[key].bind(col) : col[key]),
      }),
    };
    const got = await readPanel(watched, { uid: PLAYER, planId: plan.planId, nowMs: AT });
    expect(got.scan).toMatchObject({ state: 'read', answer: 'found' });
    const rows = opened.filter((p) => p.startsWith('setupScanRows/'));
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((p) => !p.includes('_AAPL_'))).toEqual([]);
    // of the others, the report dates of the company its research kept, for the calendar, and nothing else
    expect(opened.filter((p) => /CSCO|MSFT/.test(p))).toEqual([`${REPORT_DATES}/MSFT`]);
  });
});

// THE PATTERN'S STATE ON A FOLLOWED PLAN'S SHORT ROW (the plan thread's page of 31 Dec 2026, part 1; its answer of that
// day, sections 4 to 7). The read behind the piece the Plans tab puts on each followed row, on the scan's own stored
// worlds, and HOW MANY READS IT MAKES: the page asks for the count of each kind by a test, and for one of a player with
// five followed plans. Each row quotes the page's line it holds.
describe('the pattern\'s state on a followed plan\'s short row: the read by the player\'s archetype of today, and the reads it makes', () => {
  const TODAY = '2026-12-22'; // the morning after the scan's night, S (Monday 21 Dec 2026)
  /** What the Plans tab asks of a plan (directionPlans/tab.js PLAN_FIELDS): the plan as the row's rule is handed it. */
  const LIGHT = ['schema', 'planId', 'userId', 'rev', 'status', 'ended', 'choice', 'health', 'story', 'nextCheck', 'lastCheck', 'createdAt', 'updatedAt'];
  const lightOf = (plan) => Object.fromEntries(LIGHT.filter((f) => plan[f] !== undefined).map((f) => [f, plan[f]]));
  const agentOf = (archetype, ownerId = PLAYER) => ({ 'agents/agent-1': { ownerId, archetype, name: 'Ace' } });
  /** A stored world's database, with the plan of it as the tab holds it. */
  function rowWorld(name, more = {}) {
    const world = worldOf(name);
    return { world, plan: lightOf(world.plan), db: makeWakeDb({ ...world.docs, [`ideaPlans/${world.plan.planId}`]: world.plan, ...more }, { nested: true }) };
  }
  /**
   * The same database, noting every read it is asked for: a query by its collection, a read by id by its collection.
   * `inARow`: the longest chain of reads where each waited for the one before it (reads sent side by side are one link).
   */
  function counted(db) {
    const reads = [];
    let wave = 0;
    const note = async (what, send) => {
      const mine = wave;
      reads.push({ what, wave: mine });
      const out = await send();
      // every read takes one turn of the clock, so a read sent after another answered is told from one sent beside it
      await new Promise((resolve) => { setTimeout(resolve, 0); });
      wave = Math.max(wave, mine + 1);
      return out;
    };
    const queryOf = (q, col) => ({ ...q, where: (...a) => queryOf(q.where(...a), col), select: (...a) => queryOf(q.select(...a), col), orderBy: (...a) => queryOf(q.orderBy(...a), col), limit: (n) => queryOf(q.limit(n), col), get: () => note(`query ${col}`, () => q.get()) });
    const opened = [];
    const docOf = (ref) => ({ ...ref, get: () => { opened.push(ref.path); return note(`get ${ref.path.split('/')[0]}`, () => ref.get()); } });
    return {
      db: { ...db, collection: (name) => { const col = db.collection(name); return { ...queryOf(col, name), doc: (id) => docOf(col.doc(id)) }; } },
      reads,
      opened,
      said: () => reads.map((r) => r.what).sort(),
      inARow: () => (reads.length === 0 ? 0 : Math.max(...reads.map((r) => r.wave)) + 1),
    };
  }
  const read = (db, plan, todayEt = TODAY) => readRowPattern(db, { uid: PLAYER, plan, todayEt });
  const NONE = { answer: null, night: null, nightWords: null };

  // "the read's answer (`found`, `waiting`, `nothing_yet`, `not_judged`), the night it is for"
  it.each([
    ['T1', 'momentum_chaser', 'found'],
    ['T4', 'momentum_chaser', 'waiting'],
    ['D1', 'diversifier', 'found'],
    ['D4', 'diversifier', 'waiting'],
    ['R1', 'contrarian', 'found'],
    ['B1', 'contrarian', 'nothing_yet'],
    ['R1volume', 'contrarian', 'not_judged'],
  ])('world %s, a %s: the read says %s, for the read\'s own night', async (name, archetype, answer) => {
    const { db, plan } = rowWorld(name);
    expect(await read(db, plan)).toEqual({ archetype, answer, night: S, nightWords: 'Mon Dec 21', why: null });
  });

  // The page's own planted fault: "yesterday's night shown as tonight's". The night is the read's, whatever today is.
  it('the night is the read\'s own, never the day of the tab\'s read: the same answer read one, two and thirty days later says the same night', async () => {
    const { db, plan } = rowWorld('T4');
    for (const today of ['2026-12-21', '2026-12-22', '2026-12-23', '2027-01-20']) {
      expect(await read(db, plan, today), today).toEqual({ archetype: 'momentum_chaser', answer: 'waiting', night: S, nightWords: 'Mon Dec 21', why: null });
    }
    // read far enough away, the night is written with its year (the board's own rule for a day), and it is the same night
    expect(await read(db, plan, '2027-12-22')).toMatchObject({ night: S, nightWords: 'Mon Dec 21, 2026' });
  });

  // "A stock that is not on the scan's list lands on the 'no read' line, never on 'Nothing yet': show that with a row."
  it('a stock with no read is `no_read`, with no answer and no night, never `nothing_yet`: no row that night (not a stock of the scan\'s list), and a scan with no finished night', async () => {
    const world = worldOf('B1');
    const { [rowPathOf(world.docs)]: _row, ...noRow } = world.docs;
    const plan = lightOf(world.plan);
    // with its row, this world's answer IS `nothing_yet`: the same stock without a row must not read the same
    expect((await read(makeWakeDb(world.docs, { nested: true }), plan)).answer).toBe('nothing_yet');
    expect(await read(makeWakeDb(noRow, { nested: true }), plan)).toEqual({ archetype: 'contrarian', ...NONE, why: 'no_read' });
    const { 'setupScanState/ct1': _state, ...noNight } = noRow;
    expect(await read(makeWakeDb(noNight, { nested: true }), plan)).toEqual({ archetype: 'contrarian', ...NONE, why: 'no_read' });
    // (the picture's own world of a stock outside the list holds a row made by hand for it: a row that is there is said as
    // the row says it, here "not judged". The scan itself writes no row for such a stock, which is the case above.)
    const listed = rowWorld('listed');
    expect(await read(listed.db, listed.plan)).toEqual({ archetype: 'momentum_chaser', answer: 'not_judged', night: S, nightWords: 'Mon Dec 21', why: null });
  });

  // "where there is no answer, why (no archetype, an archetype with no pattern, no read for this stock)"
  it('an archetype with no pattern, and a player whose agent has no archetype: which of the two, the archetype\'s id only where there is one', async () => {
    const noPattern = rowWorld('T1', agentOf('degen'));
    expect(await read(noPattern.db, noPattern.plan)).toEqual({ archetype: 'degen', ...NONE, why: 'no_pattern' });
    const noAgent = rowWorld('T1', agentOf('momentum_chaser', 'someone-else'));
    expect(await read(noAgent.db, noAgent.plan)).toEqual({ archetype: null, ...NONE, why: 'no_archetype' });
    const noArchetype = rowWorld('T1', { 'agents/agent-1': { ownerId: PLAYER, name: 'Ace' } });
    expect(await read(noArchetype.db, noArchetype.plan)).toEqual({ archetype: null, ...NONE, why: 'no_archetype' });
  });

  // "It comes from the archetype's read as it is stored, by the player's archetype of today". The page's own planted
  // fault: "the plan's old archetype used for Part 1".
  it('by the archetype of TODAY, also for a plan that keeps another: the kept one is never read by', async () => {
    const row = tf1Row('CSCO', MADE_OF.R1.bars);
    const beside = { 'setupScanState/tf1': { family: 'tf1', floor: S, lastFinished: S, lastFinishedAt: 'x' }, [`setupScanRows/${row.id}`]: row };
    /** World R1 (a Contrarian's found setup on CSCO, with the Trend Follower's row of the same stock beside it), read for an agent of today, of a plan that keeps `kept`. */
    const by = async (today, kept) => {
      const { world, db } = rowWorld('R1', { ...beside, ...agentOf(today) });
      const watch = counted(db);
      // the plan WHOLE, as the store holds it, with the archetype it was followed with: more than the tab ever hands
      const piece = await read(watch.db, { ...world.plan, archetype: kept });
      return [piece.archetype, piece.answer, piece.why, watch.said()];
    };
    const ASKED = ['get setupScanRows', 'get setupScanState', 'query agents'];
    expect(await by('contrarian', 'momentum_chaser')).toEqual(['contrarian', 'found', null, ASKED]);
    expect(await by('contrarian', 'contrarian')).toEqual(['contrarian', 'found', null, ASKED]);
    // a Trend Follower today, who followed as a Contrarian: the Trend Follower's answer on that stock, not the Contrarian's `found`
    const [archetype, answer] = await by('momentum_chaser', 'contrarian');
    expect([archetype, answer === 'found']).toEqual(['momentum_chaser', false]);
    // today's has no pattern, the kept one has: nothing of the kept one is read
    expect(await by('degen', 'contrarian')).toEqual(['degen', null, 'no_pattern', ['query agents']]);
  });

  // "An ended plan has none."
  it('a plan that has ended, and a plan that names no status: no piece and not one read', async () => {
    const { db, plan } = rowWorld('T1');
    for (const over of [{ status: 'ended' }, { status: undefined }, { status: 'FOLLOWING' }]) {
      const watch = counted(db);
      expect(await read(watch.db, { ...plan, ...over })).toBeNull();
      expect(watch.reads).toEqual([]);
    }
    expect(await readRowPattern(db, { uid: PLAYER, plan: null, todayEt: TODAY })).toBeNull();
  });
  // The review's one round of mends (finding PD-4). The tab hands the plan without its research. Were a plan handed whole, the
  // read is still of its own stock alone (ownStock): the candidates and the peer its research names cost not one read.
  it.each([['T1', 'momentum_chaser'], ['R1', 'contrarian'], ['D1', 'diversifier']])('world %s, a %s: a plan handed WITH its research is read as the plan without it: its own stock\'s row, and no row of a candidate or a peer', async (name, archetype) => {
    const { world, db, plan } = rowWorld(name);
    const own = world.plan.choice.symbol;
    const others = ['AAPL', 'CSCO', 'NVDA', 'KO', 'MSFT'].filter((symbol) => symbol !== own);
    const whole = { ...world.plan, research: { ...world.plan.research, candidates: [{ symbol: own }, ...others.slice(0, 3).map((symbol) => ({ symbol }))], fields: { ...world.plan.research?.fields, peers: { items: [{ symbol: others[3] }] } } } };
    const light = counted(db);
    const heavy = counted(db);
    const asLight = await read(light.db, plan);
    const asWhole = await read(heavy.db, whole);
    expect(asLight).toMatchObject({ archetype, night: S, why: null });
    expect(asWhole).toEqual(asLight);
    // the very reads, one for one
    expect(heavy.opened).toEqual(light.opened);
    expect(heavy.reads.map((r) => r.what)).toEqual(light.reads.map((r) => r.what));
    const rows = heavy.opened.filter((path) => path.startsWith('setupScanRows/'));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain(`_${own}_`);
    expect(heavy.opened.filter((path) => others.some((symbol) => path.includes(symbol)))).toEqual([]);
  });
  it('a plan the read cannot be made for (another player\'s, one that names no stock) has no piece, and the store is not asked', async () => {
    const { db, plan } = rowWorld('T1');
    for (const broken of [{ ...plan, userId: 'someone-else' }, { ...plan, choice: { name: 'No symbol' } }, { ...plan, schema: 'another/1' }]) {
      const watch = counted(db);
      expect(await read(watch.db, broken)).toBeNull();
      expect(watch.reads).toEqual([]);
    }
  });

  // The page's answer, section 4.5: "A late read is left alone and its answer is thrown away. First check that the read
  // through the panel's door writes nothing."
  it('it writes nothing, for every kind of answer: the store is the same document for document, and no transaction ran', async () => {
    for (const [name, more] of [['T1', {}], ['D1', {}], ['R1volume', {}], ['T1', agentOf('degen')], ['T1', agentOf('momentum_chaser', 'someone-else')]]) {
      const { db, plan } = rowWorld(name, more);
      const before = db.everything();
      const writes = [];
      // every way the store's double can be written through is closed: a write would throw here
      const closed = {
        ...db,
        runTransaction: () => { writes.push('runTransaction'); throw new Error('planted: the read ran a transaction'); },
        collection: (col) => {
          const inner = db.collection(col);
          return { ...inner, doc: (id) => ({ ...inner.doc(id), set: () => { writes.push(`set ${col}`); throw new Error('planted: the read wrote'); } }) };
        },
      };
      await read(closed, plan);
      expect(writes, name).toEqual([]);
      expect(db.everything(), name).toEqual(before);
      expect(db.log.commits, name).toEqual([]);
    }
  });

  it('it does not catch: a store that is down is the caller\'s to hear of (the tab takes it as a row with no piece)', async () => {
    const { db, plan } = rowWorld('T1');
    const down = { ...db, collection: (name) => { if (name === 'setupScanRows') throw new Error('planted: the store is down'); return db.collection(name); } };
    await expect(read(down, plan)).rejects.toThrow('planted: the store is down');
  });

  describe('the reads counted (the answer\'s section 7): for each kind, in all and in a row', () => {
    /** A Diversifier's world with `n` other followed plans of the player's, each on a stock of its own with the scan's row. */
    function diversifierWorld(n) {
      const others = ['BAC', 'MSFT', 'GS', 'IBM'].slice(0, n);
      const more = Object.assign({}, ...others.map((symbol, i) => ({ ...otherPlan(`plan-${i + 2}`, symbol), ...otherRow(symbol) })));
      const made = rowWorld('D1', more);
      return { ...made, plans: [made.plan, ...others.map((_symbol, i) => lightOf(more[`ideaPlans/plan-${i + 2}`]))] };
    }
    const countOf = async (db, plans) => {
      const watch = counted(db);
      const pieces = await Promise.all(plans.map((plan) => read(watch.db, plan)));
      return { watch, pieces };
    };

    it('a Trend Follower, and a Contrarian: three reads, each after the one before it (the agent, the scan\'s last night, the stock\'s row)', async () => {
      for (const name of ['T1', 'R1']) {
        const { db, plan } = rowWorld(name);
        const { watch } = await countOf(db, [plan]);
        expect(watch.reads.map((r) => r.what), name).toEqual(['query agents', 'get setupScanState', 'get setupScanRows']);
        expect([watch.reads.length, watch.inARow()], name).toEqual([3, 3]);
      }
    });
    it('a Diversifier with no other followed plan: four reads, three in a row (the player\'s plans are read beside the stock\'s row)', async () => {
      const { db, plans } = diversifierWorld(0);
      const { watch, pieces } = await countOf(db, plans);
      expect(watch.said()).toEqual(['get setupScanRows', 'get setupScanState', 'query agents', 'query ideaPlans']);
      expect([watch.reads.length, watch.inARow()]).toEqual([4, 3]);
      expect(pieces[0]).toMatchObject({ archetype: 'diversifier', answer: 'found' });
    });
    it.each([[1, 6], [2, 8], [4, 12]])('a Diversifier with %i other followed stocks: %i reads, five in a row (two more for each other stock, after the plans were read)', async (others, inAll) => {
      const { db, plan } = diversifierWorld(others);
      const { watch } = await countOf(db, [plan]);
      expect([watch.reads.length, watch.inARow()]).toEqual([inAll, 5]);
      expect(watch.reads.filter((r) => r.what === 'query agents')).toHaveLength(1);
      expect(watch.reads.filter((r) => r.what === 'query ideaPlans')).toHaveLength(1);
      expect(watch.reads.filter((r) => r.what.startsWith('get setupScan'))).toHaveLength(2 + 2 * others);
    });
    it('an archetype with no pattern, and no archetype: one read, the agent', async () => {
      for (const more of [agentOf('degen'), agentOf('momentum_chaser', 'someone-else')]) {
        const { db, plan } = rowWorld('T1', more);
        const { watch } = await countOf(db, [plan]);
        expect(watch.reads.map((r) => r.what)).toEqual(['query agents']);
        expect(watch.inARow()).toBe(1);
      }
    });
    it('a scan with no finished night: two reads (the agent, the scan\'s state), and no row is asked for', async () => {
      const world = worldOf('T1');
      const { 'setupScanState/tf1': _state, ...docs } = world.docs;
      const { watch, pieces } = await countOf(makeWakeDb(docs, { nested: true }), [lightOf(world.plan)]);
      expect(watch.reads.map((r) => r.what)).toEqual(['query agents', 'get setupScanState']);
      expect(pieces[0].why).toBe('no_read');
    });

    // "And one count for a player with five followed plans." / "If the door reads the player's archetype once for each
    // plan, leave it so and count it."
    it('FIVE FOLLOWED PLANS, asked together as the tab asks them: a Trend Follower 15 reads, three in a row, the agent read five times', async () => {
      const world = worldOf('T1');
      const stocks = ['AAPL', 'CSCO', 'MSFT', 'GS', 'IBM'];
      const rows = Object.assign({}, ...stocks.slice(1).map((symbol) => { const row = tf1Row(symbol, MADE_OF.T1.bars); return { [`setupScanRows/${row.id}`]: row }; }));
      const more = Object.assign({}, ...stocks.slice(1).map((symbol, i) => otherPlan(`plan-${i + 2}`, symbol)));
      const db = makeWakeDb({ ...world.docs, ...rows, ...more, [`ideaPlans/${world.plan.planId}`]: world.plan }, { nested: true });
      const plans = [lightOf(world.plan), ...stocks.slice(1).map((_symbol, i) => lightOf(more[`ideaPlans/plan-${i + 2}`]))];
      const { watch, pieces } = await countOf(db, plans);
      expect(pieces.map((p) => [p.archetype, p.answer, p.night])).toEqual(stocks.map(() => ['momentum_chaser', 'found', S]));
      expect([watch.reads.length, watch.inARow()]).toEqual([15, 3]);
      expect(watch.said()).toEqual([...Array(5).fill('get setupScanRows'), ...Array(5).fill('get setupScanState'), ...Array(5).fill('query agents')]);
    });
    it('FIVE FOLLOWED PLANS of a Diversifier: 60 reads, five in a row. Each plan reads the agent, its own stock, the player\'s plans, and every other followed stock', async () => {
      const { db, plans } = diversifierWorld(4);
      const { watch, pieces } = await countOf(db, plans);
      expect(pieces.every((p) => p.archetype === 'diversifier' && p.why === null)).toBe(true);
      expect([watch.reads.length, watch.inARow()]).toEqual([60, 5]);
      const by = (what) => watch.reads.filter((r) => r.what === what).length;
      expect([by('query agents'), by('query ideaPlans'), by('get setupScanState'), by('get setupScanRows')]).toEqual([5, 5, 25, 25]);
    });
    it('five followed plans with no pattern, and with no archetype: five reads, one for each plan', async () => {
      for (const agent of [agentOf('degen'), agentOf('momentum_chaser', 'someone-else')]) {
        const made = diversifierWorld(4);
        const db = makeWakeDb({ ...made.db.everything(), ...agent }, { nested: true });
        const { watch } = await countOf(db, made.plans);
        expect(watch.said()).toEqual(Array(5).fill('query agents'));
        expect(watch.inARow()).toBe(1);
      }
    });
  });
});
