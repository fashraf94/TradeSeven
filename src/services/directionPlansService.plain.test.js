// src/services/directionPlansService.plain.test.js
//
// The Plans tab's client, for the plain lines a plan began to carry with plain plan ideas, Part B (the plan thread's go of 27 Dec 2026): a
// row's `plainTest`, and a plan's `plain` (its test and its question). The server sends them only with its own switch on and only lines it
// checked; this client reads no switch. It takes each field by its own name, so one it does not name is dropped without a word: this file
// holds that each is named, on every read that brings a plan. What is read here is made by the server's own functions (plainLines/view.js),
// never written out by hand, and the closed list of cases is walked from the server's, so the two sides cannot drift.
// Every form, company and line is made up. The lines are filler: they say nothing of any plan.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({ calls: [], next: null }));
vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async (url, init) => { net.calls.push({ url, ...init }); return net.next(); } }));

import { followPlan, plansViewOf, readFollowedPlan, readPlanToChoose, stopFollowingPlan } from './directionPlansService';
import { PLANS_ANSWERS, PLANS_PAGES } from '../components/CommandCenter/__fixtures__/plansFixtures';
import { ROW_CASES, plainViewOf } from '../../api/_utils/plainLines/view.js';
import { plainInputOf, plainLinesOf } from '../../api/_utils/plainLines/lines.js';
import { formOf } from '../../api/_utils/plainLines/__fixtures__/forms.js';

const AT = '2026-12-22T15:00:00.000Z';
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const shown = (line) => ({ written: line, trimmed: null, refused: null, shown: line });
const refused = (line) => ({ written: line, trimmed: null, refused: { reason: 'number', category: null }, shown: null });
/** What the server sends for a made-up form of one kind, by its own view. */
const sentFor = (kind, { test = shown(LINE), question = shown(ASKED) } = {}) => {
  const form = formOf({ kind });
  const plainLines = plainLinesOf({
    form, input: plainInputOf(form), test, testBy: 'model', question,
    call: { made: true, why: null, failed: null, timedOut: false, model: 'a-made-up-model', inputTokens: 1, outputTokens: 1, costUsd: 0.000012, elapsedMs: 1, budgetMs: 6000 },
    wordsVersion: 1, startedAt: AT, at: AT,
  });
  return plainViewOf({ plainLines, wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true });
};
const [NORTHLINE] = PLANS_ANSWERS.boardChoose.rows;
const rowsRead = (...rows) => plansViewOf({ ...PLANS_ANSWERS.empty, rows, counts: { toChoose: rows.length, following: 0, max: 5 } }).rows;
const answer = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => body });
beforeEach(() => { net.calls = []; });

it('the closed list of cases is the server\'s own two that carry a clause, no more and no less', () => {
  const source = readFileSync(fileURLToPath(new URL('./directionPlansService.js', import.meta.url)), 'utf8');
  const mine = JSON.parse(source.match(/^const PLAIN_TEST_CASES = (\[[^\]]*\]);/m)[1].replaceAll("'", '"'));
  expect(mine).toEqual([ROW_CASES.KEEPS_ALL, ROW_CASES.LEAVES_ONE_OUT]);
  expect(Object.values(ROW_CASES).filter((c) => !mine.includes(c))).toEqual([ROW_CASES.NO_PLAIN_LINE]);
});

it('this client reads no switch: it names none, and loads no file of the switches', () => {
  const source = readFileSync(fileURLToPath(new URL('./directionPlansService.js', import.meta.url)), 'utf8');
  expect(source).not.toMatch(/plainLinesFlags|PLAIN_LINES_|plainQuestionsOn|plainTestsOn|plainLinesFlagOn/);
  expect([...source.matchAll(/from\s+'([^']+)'/g)].map((m) => m[1]).filter((from) => /config\//.test(from))).toEqual([]);
});

describe('a row\'s plain test, as it is read', () => {
  it('the server\'s own answer for a test that holds no number: the clause, and that it keeps all', () => {
    const sent = sentFor('news');
    expect(sent.test).toEqual({ clause: LINE, case: ROW_CASES.KEEPS_ALL });
    const [row] = rowsRead({ ...NORTHLINE, plainTest: sent.test });
    expect(row.plainTest).toEqual({ clause: LINE, case: 'keeps_all' });
    // the stored line is read beside it, as before
    expect(row.test).toEqual(rowsRead(NORTHLINE)[0].test);
  });

  it('the server\'s own answer for a test that holds a number the clause leaves out: the clause, and that it leaves one out', () => {
    const sent = sentFor('figure');
    expect(sent.test).toEqual({ clause: LINE, case: ROW_CASES.LEAVES_ONE_OUT });
    expect(rowsRead({ ...NORTHLINE, plainTest: sent.test })[0].plainTest).toEqual({ clause: LINE, case: 'leaves_one_out' });
  });

  it('a row that was sent none is today\'s row, key for key: no key is added to it', () => {
    const [bare] = rowsRead(NORTHLINE);
    expect(Object.hasOwn(bare, 'plainTest')).toBe(false);
    const [withOne] = rowsRead({ ...NORTHLINE, plainTest: sentFor('news').test });
    const { plainTest: _plainTest, ...rest } = withOne;
    expect(rest).toEqual(bare);
    expect(Object.keys(rest)).toEqual(Object.keys(bare));
  });

  it.each([
    ['null', null], ['a line alone, not a record', LINE], ['a list', [LINE]], ['a record with no clause', { case: 'keeps_all' }],
    ['an empty clause', { clause: '', case: 'keeps_all' }], ['a clause that is no text', { clause: 7, case: 'keeps_all' }],
    ['no case', { clause: LINE }], ['a case this client does not know', { clause: LINE, case: 'keeps_most' }],
    ['the third case, which carries no clause', { clause: LINE, case: ROW_CASES.NO_PLAIN_LINE }],
  ])('%s: no plain test, and the row is today\'s', (_what, plainTest) => {
    expect(rowsRead({ ...NORTHLINE, plainTest })).toEqual(rowsRead(NORTHLINE));
  });

  it('only the clause and the case are kept: anything else on it is dropped', () => {
    const [row] = rowsRead({ ...NORTHLINE, plainTest: { clause: LINE, case: 'keeps_all', written: 'as the model wrote it', refused: { reason: 'number' }, hash: 'abc', costUsd: 0.01 } });
    expect(row.plainTest).toEqual({ clause: LINE, case: 'keeps_all' });
  });

  it('a followed plan\'s row reads it the same way', () => {
    const [followed] = PLANS_ANSWERS.boardFollowing.rows;
    const [row] = rowsRead({ ...followed, plainTest: sentFor('news').test });
    expect([row.kind, row.plainTest]).toEqual(['followed', { clause: LINE, case: 'keeps_all' }]);
  });
});

describe('a plan\'s two plain lines, on every read that brings a plan', () => {
  const SESSION = PLANS_PAGES.free;
  const PLAN = PLANS_PAGES.followed.plan;
  const reads = [
    ['a plan to choose (the session\'s read)', (plain) => { net.next = answer(200, { ...SESSION, ...(plain === undefined ? {} : { plain }) }); return readPlanToChoose({ sessionId: 'form-northline' }); }],
    ['a followed plan (its own read)', (plain) => { net.next = answer(200, { plan: { ...PLAN, ...(plain === undefined ? {} : { plain }) } }); return readFollowedPlan({ planId: 'form-northline' }); }],
    ['the Follow\'s answer', (plain) => { net.next = answer(200, { plan: { ...PLAN, ...(plain === undefined ? {} : { plain }) } }); return followPlan({ sessionId: 'form-northline' }); }],
    ['the Stop\'s answer', (plain) => { net.next = answer(200, { plan: { ...PLAN, ...(plain === undefined ? {} : { plain }) } }); return stopFollowingPlan({ planId: 'form-northline', rev: 1 }); }],
  ];

  it('the fixtures are the ones every other test of the page reads', () => {
    expect([typeof SESSION?.form, typeof PLAN?.planId]).toEqual(['object', 'string']);
  });

  describe.each(reads)('%s', (_name, read) => {
    it('both lines, as the server\'s own view sends them', async () => {
      const out = await read(sentFor('news'));
      expect(out.ok).toBe(true);
      expect(out.page.plain).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
    });

    it('the test refused, the question shown: the question alone', async () => {
      const sent = sentFor('news', { test: refused(LINE) });
      expect(sent).toEqual({ test: null, question: { line: ASKED } });
      expect((await read(sent)).page.plain).toEqual({ test: null, question: { line: ASKED } });
    });

    it('the question refused, the test shown: the test alone', async () => {
      const sent = sentFor('figure', { question: refused(ASKED) });
      expect((await read(sent)).page.plain).toEqual({ test: { clause: LINE, case: 'leaves_one_out' }, question: null });
    });

    it('none sent (the switch off, an older plan, both refused): the page is today\'s, key for key', async () => {
      const bare = (await read(undefined)).page;
      expect(Object.hasOwn(bare, 'plain')).toBe(false);
      expect(sentFor('news', { test: refused(LINE), question: refused(ASKED) })).toBeNull();
      for (const none of [null, {}, [], LINE, { test: null, question: null }, { test: { clause: '', case: 'keeps_all' }, question: { line: '' } }, { test: { clause: LINE }, question: { line: 7 } }]) {
        const page = (await read(none)).page;
        expect(page, JSON.stringify(none)).toEqual(bare);
        expect(Object.keys(page)).toEqual(Object.keys(bare));
      }
    });

    it('the saved facts beside them are read as before: the stored test and the stored question stay where they were', async () => {
      const bare = (await read(undefined)).page;
      const { plain: _plain, ...rest } = (await read(sentFor('news'))).page;
      expect(rest).toEqual(bare);
      expect([typeof bare.saved.wrongIf, typeof bare.saved.question]).toEqual(['string', 'string']);
    });

    it('nothing of how a line was written is kept, should it ever be sent', async () => {
      const page = (await read({ test: { clause: LINE, case: 'keeps_all', written: 'x', hash: 'h' }, question: { line: ASKED, refused: null, hash: 'h' }, call: { costUsd: 0.01 }, route: 'idea', wordsVersion: 1 })).page;
      expect(page.plain).toEqual({ test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED } });
    });
  });
});
