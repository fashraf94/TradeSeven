// api/_utils/plainLines/copies.test.js
//
// Plain plan ideas, Part B: WHERE A PLAIN LINE TRAVELS, with the switch ON and with it OFF (the switch is a double
// here, so every row runs in both states whatever the shipped value is; plainLines.dark.test.js holds the shipped one):
//   - the Plans tab's read (directionPlans/tab.js): a row is handed its plain test only with the switch on, only while
//     the line was written from the stored test as it is now, with its case; with the switch off the store is asked
//     for exactly the fields it has always been asked for, and the rows are byte for byte;
//   - a followed plan (ideaPlans/model.js planOf): the two shown lines are copied with their hashes; the research copy
//     is the same with and without;
//   - the plan's page (directionPlans/pageCheckDay.js pagePlanOf): the stored copy is never sent; `plain` is;
//   - THE PLAN CHECK READS WHAT IT READS TODAY (the build prompt's rule 4): what the nightly check is told of a plan is
//     the same with the plain lines stored and without, and no file of the check names them.
// Made-up forms; the lines are filler about kettles and lanterns.

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const flag = vi.hoisted(() => ({ on: false }));
vi.mock('../../../src/config/plainLinesFlags.js', () => ({ get PLAIN_LINES_ENABLED() { return flag.on; } }));

import { plainLinesFlagOn } from './gate.js';
import { PLAIN_LINES_SCHEMA, ROW_CASES, plainInputOf, plainLinesOf, followedCopyOf, testHashOf, questionHashOf } from './lines.js';
import { STORED_QUESTION, STORED_TESTS, formOf } from './__fixtures__/forms.js';
import { ROW_FIELDS, PLAN_FIELDS, ROW_FIELDS_PLAIN, PLAN_FIELDS_PLAIN, readPlansTab } from '../directionPlans/tab.js';
import { pagePlanOf } from '../directionPlans/pageCheckDay.js';
import { planOf } from '../ideaPlans/model.js';
import { formOf as realFormOf } from '../ideaPlans/__fixtures__/planForms.js';
import { planBlockOf } from '../planChecks/paid.js';
import { dateTestOf } from '../planChecks/free.js';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../directionPlans/__fixtures__/maskedFirestore.js';
import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const NOW_MS = Date.parse('2026-12-23T15:00:00.000Z');
const TODAY = '2026-12-23';
const AT = '2026-12-22T15:00:00.000Z';
const UID = 'u1';
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const shown = (line) => ({ written: line, trimmed: null, refused: null, shown: line });
const refused = (line, reason = 'number') => ({ written: line, trimmed: null, refused: { reason, category: 'digit' }, shown: null });
const CALL = { made: true, why: null, failed: null, timedOut: false, model: 'a-made-up-model', inputTokens: 1234, outputTokens: 56, costUsd: 0.003028, elapsedMs: 1500, budgetMs: 6000 };
/** The stored record of a made-up form's plain lines, built by the build's own function. */
const recordOf = (form, { test = shown(LINE), question = shown(ASKED) } = {}) => plainLinesOf({
  form, input: plainInputOf(form), test, testBy: form.fields.wrongIf.check === 'price' ? 'code' : 'model', question, call: CALL, wordsVersion: 1, startedAt: AT, at: AT,
});

beforeEach(() => { flag.on = false; });

describe('the switch\'s double: the gate reads it at call time', () => {
  it('off, on, off again, with no module reloaded', () => {
    expect(plainLinesFlagOn()).toBe(false);
    flag.on = true;
    expect(plainLinesFlagOn()).toBe(true);
    flag.on = 'true';
    expect(plainLinesFlagOn()).toBe(false);
    flag.on = false;
    expect(plainLinesFlagOn()).toBe(false);
  });
});

describe('THE PLANS TAB\'S READ: a row\'s plain test', () => {
  const row = (symbol) => ({ schema: 'plan-row/v1', lead: 'research', day: '2026-12-22', at: AT, symbol });
  const session = (id, form, more = {}) => ({ sessionId: id, userId: UID, status: 'completed', shape: 'form', planRow: row('ZNTB'), form, exchanges: ['heavy'], ...more });
  const news = formOf({ kind: 'news' });
  const figure = formOf({ kind: 'figure' });
  const price = formOf({ kind: 'price' });
  const followedForm = formOf({ kind: 'news' });
  const planDoc = (id, more = {}) => ({
    schema: 'fantasytrades.plan/1', planId: id, userId: UID, rev: 2, status: 'following', ended: null, choice: { symbol: 'ZNTB', name: 'Zentrobe Sheds, Inc.' },
    health: { state: 'holding', at: AT, reason: 'nothing_new', strainedChecks: 0, calmChecks: 1 }, story: [],
    nextCheck: { date: '2026-12-30', rule: 'interval' }, lastCheck: { night: '2026-12-22', checkId: 'check-1', at: AT, result: 'quiet' },
    createdAt: AT, updatedAt: AT, known: { items: ['heavy'] }, ...more,
  });
  const PRICE_CLAUSE = 'Zentrobe Sheds\'s stock falls 20% from its Dec 21 close';
  const docs = () => ({
    // rows to choose
    'sharedResearchSessions/s-keeps': session('s-keeps', news, { plainLines: recordOf(news) }),
    'sharedResearchSessions/s-leaves': session('s-leaves', figure, { plainLines: recordOf(figure) }),
    'sharedResearchSessions/s-price': session('s-price', price, { plainLines: recordOf(price, { test: { written: null, trimmed: null, refused: null, shown: PRICE_CLAUSE } }) }),
    'sharedResearchSessions/s-refused': session('s-refused', news, { plainLines: recordOf(news, { test: refused('the kettle boils 40 times a day') }) }),
    'sharedResearchSessions/s-older': session('s-older', news),
    'sharedResearchSessions/s-stale': session('s-stale', news, { plainLines: recordOf(figure) }),
    'sharedResearchSessions/s-odd': session('s-odd', news, { plainLines: 'not a record' }),
    'sharedResearchSessions/s-unfilled': session('s-unfilled', { ...news, fields: { ...news.fields, wrongIf: { ...news.fields.wrongIf, state: 'not_verified' } } }, { plainLines: recordOf(news) }),
    // another player's, with lines of its own: never read as this player's
    'sharedResearchSessions/s-theirs': session('s-theirs', news, { userId: 'u9', plainLines: recordOf(news) }),
    // followed plans: the plan's own copy of the two lines and of the stored test
    'sharedResearchSessions/s-followed': session('s-followed', followedForm, { plainLines: recordOf(followedForm) }),
    'ideaPlans/s-followed': planDoc('s-followed', { plainLines: followedCopyOf(recordOf(followedForm), followedForm), research: { fields: { wrongIf: followedForm.fields.wrongIf, heavy: 'x'.repeat(50) } } }),
    'sharedResearchSessions/s-followed-old': session('s-followed-old', followedForm, { plainLines: recordOf(followedForm) }),
    'ideaPlans/s-followed-old': planDoc('s-followed-old', { createdAt: '2026-12-21T15:00:00.000Z', research: { fields: { wrongIf: followedForm.fields.wrongIf } } }),
  });
  const read = async ({ checkOf = null } = {}) => {
    const masked = makeMaskedDb(makeSrFirestore(docs()).db);
    const out = await readPlansTab(masked.db, { uid: UID, nowMs: NOW_MS, ...(checkOf ? { checkOf } : {}) });
    return { out, masked, byId: Object.fromEntries(out.rows.map((r) => [r.sessionId ?? r.planId, r])) };
  };
  const asked = (masked, collection) => masked.costs.filter((c) => c.path === collection && Array.isArray(c.fields)).map((c) => c.fields);

  it('the two lists of what is asked for MORE are short and hold nothing heavy', () => {
    expect(ROW_FIELDS_PLAIN).toEqual(['plainLines', 'form.fields.wrongIf']);
    expect(PLAN_FIELDS_PLAIN).toEqual(['plainLines', 'research.fields.wrongIf']);
    expect(Object.isFrozen(ROW_FIELDS_PLAIN) && Object.isFrozen(PLAN_FIELDS_PLAIN)).toBe(true);
  });
  it('SWITCH OFF: no row holds a plain test, though the store holds the lines; the store is asked for exactly the fields it has always been asked for', async () => {
    const { out, masked } = await read();
    expect(out.rows.length).toBe(10);
    expect(out.rows.filter((r) => Object.hasOwn(r, 'plainTest'))).toEqual([]);
    expect(JSON.stringify(out)).not.toContain('kettle');
    const rowsAsked = asked(masked, 'sharedResearchSessions').filter((f) => f.includes('planRow'));
    expect(rowsAsked.length).toBeGreaterThan(0);
    for (const f of rowsAsked) expect(f).toEqual([...ROW_FIELDS]);
    expect(asked(masked, 'ideaPlans')).toEqual([[...PLAN_FIELDS]]);
    expect(masked.costs.flatMap((c) => c.fields ?? []).filter((f) => /plain|research|form\.fields/.test(f))).toEqual([]);
  });
  it('SWITCH ON: the store is asked for the lines and the stored test beside the same fields, and for nothing else', async () => {
    flag.on = true;
    const { masked } = await read();
    expect(asked(masked, 'sharedResearchSessions').filter((f) => f.includes('planRow') && f.includes('plainLines'))).toEqual([[...ROW_FIELDS, 'plainLines', 'form.fields.wrongIf']]);
    expect(asked(masked, 'ideaPlans')).toEqual([[...PLAN_FIELDS, 'plainLines', 'research.fields.wrongIf']]);
    // never the searches, the findings, the whole form or the plan's whole research
    for (const c of masked.costs) for (const heavy of ['exchanges', 'research', 'known', 'findings', 'form.fields']) if (Array.isArray(c.fields) && c.fields.includes('planRow')) expect(c.fields).not.toContain(heavy);
  });
  it('SWITCH ON: each row is handed its plain test with its case, or nothing', async () => {
    flag.on = true;
    const { byId } = await read();
    expect(byId['s-keeps'].plainTest).toEqual({ clause: LINE, case: ROW_CASES.KEEPS_ALL });
    // the stored figure test holds a number and a day; the clause holds neither
    expect(byId['s-leaves'].plainTest).toEqual({ clause: LINE, case: ROW_CASES.LEAVES_ONE_OUT });
    // code's line for a price test keeps the percent and the day of the close
    expect(byId['s-price'].plainTest).toEqual({ clause: PRICE_CLAUSE, case: ROW_CASES.KEEPS_ALL });
    for (const none of ['s-refused', 's-older', 's-stale', 's-odd', 's-unfilled']) expect(Object.hasOwn(byId[none], 'plainTest'), none).toBe(false);
    expect(byId['s-theirs']).toBeUndefined();
    // a followed plan's row reads the plan's own copy
    expect(byId['s-followed']).toMatchObject({ kind: 'followed', plainTest: { clause: LINE, case: ROW_CASES.KEEPS_ALL } });
    // a plan followed before this build holds no copy: no plain test, even with lines on its session
    expect(Object.hasOwn(byId['s-followed-old'], 'plainTest')).toBe(false);
  });
  it('SWITCH ON: a row holds a clause and a case and nothing else of the record: no line as written, no reason, no hash, no cost', async () => {
    flag.on = true;
    const { out } = await read();
    for (const r of out.rows.filter((x) => x.plainTest)) expect(Object.keys(r.plainTest)).toEqual(['clause', 'case']);
    const text = JSON.stringify(out);
    // (the names as keys: a made-up session's id here holds the word "refused")
    for (const never of ['"written"', '"refused"', '"hash"', 'costUsd', 'a-made-up-model', 'wordsVersion', testHashOf(STORED_TESTS.news), '40 times']) expect(text).not.toContain(never);
  });
  it('ON and OFF: take the plain test away and every row, and the whole answer, is the same', async () => {
    const off = (await read()).out;
    flag.on = true;
    const on = (await read()).out;
    const bare = on.rows.map((r) => { const { plainTest: _plainTest, ...rest } = r; return rest; });
    expect(bare).toEqual(off.rows);
    expect(JSON.stringify({ ...on, rows: bare })).toBe(JSON.stringify(off));
  });
  it('ON and OFF: the rule the route hands in is given the plan as the light read has always given it', async () => {
    const seen = { off: [], on: [] };
    await read({ checkOf: (plan, o) => { seen.off.push([plan, o]); return { code: 'quiet' }; } });
    flag.on = true;
    await read({ checkOf: (plan, o) => { seen.on.push([plan, o]); return { code: 'quiet' }; } });
    expect(seen.on).toEqual(seen.off);
    expect(seen.on.length).toBe(2);
    for (const [plan] of seen.on) for (const never of ['plainLines', 'research', 'known']) expect(Object.hasOwn(plan, never), never).toBe(false);
  });
  it('the stored question is no part of a row: the tab asks for no question and sends none', async () => {
    flag.on = true;
    const { out } = await read();
    expect(JSON.stringify(out)).not.toContain('lantern');
    expect(JSON.stringify(out)).not.toContain(STORED_QUESTION.text);
  });
});

describe('A FOLLOWED PLAN keeps the two shown lines, with the hashes of the stored lines they were written from', () => {
  const SESSION_ID = '5d0c3a52-1f7e-4d55-9a37-1c2b3d4e5f60';
  const SAVE = '2026-12-16T19:00:00.000Z';
  const made = realFormOf('complete');
  const sessionOf = (more = {}) => ({ sessionId: SESSION_ID, userId: UID, researchWorkId: `sr_${SESSION_ID}`, shape: FORM_SHAPE, status: 'open', exchanges: [], form: made.form, ...more });
  const record = { researchWorkId: `sr_${SESSION_ID}`, userId: UID, findings: made.findings };
  const build = (session) => planOf({ session, record, userId: UID, nowIso: SAVE });
  const lines = (o) => recordOf(made.form, o);

  it('the made-up finished form is one the plain lines are written for', () => {
    expect(build(sessionOf()).ok).toBe(true);
    expect(plainInputOf(made.form)).not.toBeNull();
  });
  it('SWITCH OFF: the plan holds no such field, and is the plan of a session with no plain lines', () => {
    const plain = build(sessionOf({ plainLines: lines() }));
    expect(Object.hasOwn(plain.plan, 'plainLines')).toBe(false);
    expect(plain).toEqual(build(sessionOf()));
    expect(JSON.stringify(plain)).not.toContain('kettle');
  });
  it('SWITCH ON: the two shown lines and their hashes, the shape\'s name and the words version; nothing else of the record', () => {
    flag.on = true;
    const { plan } = build(sessionOf({ plainLines: lines() }));
    expect(plan.plainLines).toEqual({
      schema: PLAIN_LINES_SCHEMA, wordsVersion: 1,
      test: { shown: LINE, hash: testHashOf(made.form.fields.wrongIf), keeps: false }, question: { shown: ASKED, hash: questionHashOf(made.form.fields.question) },
    });
    for (const never of ['written', 'refused', 'costUsd', 'a-made-up-model', 'route', 'trimmed']) expect(JSON.stringify(plan.plainLines)).not.toContain(never);
  });
  it('SWITCH ON: everything else of the plan, its copy of the research first, is byte for byte the plan without the lines', () => {
    const off = build(sessionOf()).plan;
    flag.on = true;
    const { plainLines: _plainLines, ...rest } = build(sessionOf({ plainLines: lines() })).plan;
    expect(JSON.stringify(rest)).toBe(JSON.stringify(off));
    expect(rest.research).toEqual(off.research);
  });
  it.each([
    ['a session with no plain lines', undefined],
    ['both lines refused', lines({ test: refused('the kettle boils 40 times a day'), question: refused('Is it 40?') })],
    ['lines written from another stored test and question', recordOf(formOf({ kind: 'news' }))],
    ['a field that is no record', 'lines'],
    ['a record of another shape', { schema: 'plain-lines/0', test: { shown: LINE, hash: 'x' }, question: { shown: ASKED, hash: 'y' } }],
  ])('SWITCH ON, %s: the plan holds no such field', (_name, plainLines) => {
    flag.on = true;
    const { plan } = build(sessionOf(plainLines === undefined ? {} : { plainLines }));
    expect(Object.hasOwn(plan, 'plainLines')).toBe(false);
    expect(plan).toEqual(build(sessionOf()).plan);
  });
  it('SWITCH ON: one line shown and the other refused: the shown one is kept, the other is null with no hash', () => {
    flag.on = true;
    const { plan } = build(sessionOf({ plainLines: lines({ question: refused('Is it 40?') }) }));
    expect(plan.plainLines.test).toEqual({ shown: LINE, hash: testHashOf(made.form.fields.wrongIf), keeps: false });
    expect(plan.plainLines.question).toEqual({ shown: null, hash: null });
  });

  describe('THE PLAN\'S PAGE (pagePlanOf): the stored copy is never sent; `plain` is, with the switch on', () => {
    const followed = () => { flag.on = true; const { plan } = build(sessionOf({ plainLines: lines() })); flag.on = false; return plan; };
    it('the hashes survive the plan\'s own copy of the research: a plan followed with lines shows both on its page', () => {
      const plan = followed();
      flag.on = true;
      const page = pagePlanOf(plan, '2026-12-17');
      expect(page.plain).toEqual({ test: { clause: LINE, case: ROW_CASES.LEAVES_ONE_OUT }, question: { line: ASKED } });
      expect(Object.hasOwn(page, 'plainLines')).toBe(false);
      expect(Object.hasOwn(page, 'archetype')).toBe(false);
    });
    it('SWITCH OFF: neither the stored copy nor `plain` is sent; the rest of the page is the page of the plan without the lines', () => {
      const plan = followed();
      const page = pagePlanOf(plan, '2026-12-17');
      expect(Object.hasOwn(page, 'plainLines')).toBe(false);
      expect(Object.hasOwn(page, 'plain')).toBe(false);
      expect(page).toEqual(pagePlanOf(build(sessionOf()).plan, '2026-12-17'));
      expect(JSON.stringify(page)).not.toContain('kettle');
    });
    it('SWITCH ON: take `plain` away and the page is the page with the switch off', () => {
      const plan = followed();
      const off = pagePlanOf(plan, '2026-12-17');
      flag.on = true;
      const { plain: _plain, ...rest } = pagePlanOf(plan, '2026-12-17');
      expect(JSON.stringify(rest)).toBe(JSON.stringify(off));
    });
    it('a plan with no copy and nothing else to leave out (an older plan): the same object, switch on or off', () => {
      const plan = { planId: 'p', research: { fields: { wrongIf: STORED_TESTS.news, question: STORED_QUESTION } }, nextCheck: null };
      expect(pagePlanOf(plan, TODAY)).toBe(plan);
      flag.on = true;
      expect(pagePlanOf(plan, TODAY)).toBe(plan);
      for (const none of [null, undefined]) expect(pagePlanOf(none, TODAY)).toBe(none);
    });
    it.each([
      ['the stored test changed since', (p) => ({ ...p, research: { ...p.research, fields: { ...p.research.fields, wrongIf: { ...p.research.fields.wrongIf, text: 'Another made-up test.' } } } }), { test: null, question: { line: ASKED } }],
      ['the stored question changed since', (p) => ({ ...p, research: { ...p.research, fields: { ...p.research.fields, question: { ...p.research.fields.question, text: 'Another made-up question?' } } } }), { test: { clause: LINE, case: ROW_CASES.LEAVES_ONE_OUT }, question: null }],
      ['both changed since', (p) => ({ ...p, research: { ...p.research, fields: { ...p.research.fields, wrongIf: STORED_TESTS.news, question: STORED_QUESTION } } }), undefined],
      ['the copy holds no shown line', (p) => ({ ...p, plainLines: { ...p.plainLines, test: { shown: null, hash: null }, question: { shown: null, hash: null } } }), undefined],
      ['the copy is no record', (p) => ({ ...p, plainLines: 'lines' }), undefined],
      ['the plan holds no research', (p) => { const { research: _research, ...rest } = p; return rest; }, undefined],
    ])('SWITCH ON, %s: a line is sent only while its hash is the stored line\'s', (_name, change, plain) => {
      const plan = change(followed());
      flag.on = true;
      const page = pagePlanOf(plan, '2026-12-17');
      expect(page.plain).toEqual(plain);
      expect(Object.hasOwn(page, 'plain')).toBe(plain !== undefined);
      expect(Object.hasOwn(page, 'plainLines')).toBe(false);
    });
  });
});

describe('THE PLAN CHECK READS WHAT IT READS TODAY (rule 4: stored fields are untouched; the plain lines are new fields beside them)', () => {
  const plan = (wrongIf, more = {}) => ({
    choice: { symbol: 'ZNTB', name: 'Zentrobe Sheds, Inc.' },
    research: { fields: { question: { ...STORED_QUESTION }, fact: { text: 'A made-up finding.' }, wrongIf } },
    ...more,
  });
  const told = (p) => planBlockOf({ plan: p, counted: [{ symbol: 'ZNTB', as: 'stock' }], wokenBy: ['check_date'], sinceDay: '2027-02-08', first: false, moves: null });
  it.each(Object.keys(STORED_TESTS))('a %s test: what the check is told of the plan is the same with the plain lines on the plan and without', (kind) => {
    const form = formOf({ kind });
    const copy = followedCopyOf(recordOf(form), form);
    expect(copy).not.toBeNull();
    const without = told(plan(STORED_TESTS[kind]));
    expect(told(plan(STORED_TESTS[kind], { plainLines: copy }))).toBe(without);
    expect(told(plan(STORED_TESTS[kind], { plainLines: copy, plain: { test: { clause: LINE }, question: { line: ASKED } } }))).toBe(without);
    // it is told the stored test and the stored question, never a plain line
    expect(without).toContain(STORED_TESTS[kind].text);
    expect(without).toContain(STORED_QUESTION.text);
    expect(without).not.toContain('kettle');
  });
  it('the check never reads the field: a plan whose plain lines throw when read is told all the same', () => {
    const trap = Object.defineProperties(plan(STORED_TESTS.figure), {
      plainLines: { enumerable: true, get() { throw new Error('the check read the plain lines'); } },
      plain: { enumerable: true, get() { throw new Error('the check read the plain view'); } },
    });
    expect(told(trap)).toBe(told(plan(STORED_TESTS.figure)));
  });
  it('the day test reads the stored test alone', () => {
    const a = dateTestOf({ wrongIf: STORED_TESTS.date, night: '2027-07-01' });
    const b = dateTestOf({ wrongIf: structuredClone(STORED_TESTS.date), night: '2027-07-01' });
    expect(a).toEqual(b);
  });
  it('no file of the check, and no file of the nightly wake, names the plain lines', () => {
    const folders = ['../planChecks', '../planWakes'];
    let read = 0;
    for (const folder of folders) {
      const dir = path.join(HERE, folder);
      for (const name of readdirSync(dir).filter((n) => /\.js$/.test(n) && !/\.test\.js$/.test(n))) {
        read += 1;
        expect(readFileSync(path.join(dir, name), 'utf8'), `${folder}/${name}`).not.toMatch(/plainLines|plainView|plainTest|plain-lines/);
      }
    }
    expect(read).toBeGreaterThan(8);
  });
});
