// api/_utils/plainLines/plainLines.dark.test.js
//
// Plain plan ideas, Part B: THE SWITCH AS IT SHIPS, OFF, ON THE REAL MODULES (the build prompt's rule 6: "With it off
// no call is made and every screen shows today's words"). Nothing is mocked: PLAIN_LINES_MODE is the shipped value,
// and the gate, the Plans tab's read, the plan's builder and the plan's page are the real modules. The store below
// HOLDS plain lines (as it would if the switch had been on and was turned off again), and none of them is asked for,
// copied or sent. The flip turns this file round, in the flip's own commit.
//
// The same rows with the switch a double, in both states, are in copies.test.js; the route itself, in both states, is
// in api/forge/shared-research.plainLines.route.test.js; the route's two gated lines are held by name in
// plainLines.guards.test.js.

import { describe, it, expect } from 'vitest';
import { PLAIN_LINES_MODE } from '../../../src/config/plainLinesFlags.js';
import { plainQuestionsOn, plainTestsOn } from './gate.js';
import { plainInputOf, plainLinesOf, followedCopyOf, plainViewOf } from './lines.js';
import { formOf } from './__fixtures__/forms.js';
import { ROW_FIELDS, PLAN_FIELDS, readPlansTab } from '../directionPlans/tab.js';
import { pagePlanOf } from '../directionPlans/pageCheckDay.js';
import { planOf } from '../ideaPlans/model.js';
import { formOf as realFormOf } from '../ideaPlans/__fixtures__/planForms.js';
import { makeSrFirestore } from '../sharedResearch/__fixtures__/srFirestore.js';
import { makeMaskedDb } from '../directionPlans/__fixtures__/maskedFirestore.js';
import { FORM_SHAPE } from '../../../src/constants/sharedResearch.js';

const UID = 'u1';
const AT = '2026-12-22T15:00:00.000Z';
const NOW_MS = Date.parse('2026-12-23T15:00:00.000Z');
const LINE = 'the kettle boils more slowly than before';
const ASKED = 'Does the lantern still burn through the night?';
const shown = (line) => ({ written: line, trimmed: null, refused: null, shown: line });
const recordOf = (form) => plainLinesOf({
  form, input: plainInputOf(form), test: shown(LINE), testBy: 'model', question: shown(ASKED),
  call: { made: true, why: null, failed: null, timedOut: false, model: 'a-made-up-model', inputTokens: 1234, outputTokens: 56, costUsd: 0.003028, elapsedMs: 1500, budgetMs: 6000 },
  wordsVersion: 1, startedAt: AT, at: AT,
});

describe('the switch off, unmocked', () => {
  it('ships OFF, and the gate says so to both its questions', () => {
    // THE ROW A FLIP MOVES, with plainLinesFlags.test.js's, in the flip commit itself.
    expect(PLAIN_LINES_MODE).toBe('off');
    expect([plainQuestionsOn(), plainTestsOn()]).toEqual([false, false]);
  });

  it('the lines in the store below are real ones: a view of them would show both', () => {
    const form = formOf({ kind: 'news' });
    expect(plainViewOf({ plainLines: recordOf(form), wrongIf: form.fields.wrongIf, question: form.fields.question, tests: true })).toEqual({
      test: { clause: LINE, case: 'keeps_all' }, question: { line: ASKED },
    });
  });

  it('THE PLANS TAB: the store is asked for the fields it has always been asked for, and no row holds a plain test', async () => {
    const form = formOf({ kind: 'news' });
    const row = { schema: 'plan-row/v1', lead: 'research', day: '2026-12-22', at: AT, symbol: 'ZNTB' };
    const session = (id) => ({ sessionId: id, userId: UID, status: 'completed', shape: 'form', planRow: row, form, plainLines: recordOf(form) });
    const masked = makeMaskedDb(makeSrFirestore({
      'sharedResearchSessions/s-choose': session('s-choose'),
      'sharedResearchSessions/s-followed': session('s-followed'),
      'ideaPlans/s-followed': {
        schema: 'fantasytrades.plan/1', planId: 's-followed', userId: UID, rev: 2, status: 'following', ended: null, choice: { symbol: 'ZNTB', name: 'Zentrobe Sheds, Inc.' },
        health: { state: 'holding', at: AT, reason: 'nothing_new', strainedChecks: 0, calmChecks: 1 }, story: [], nextCheck: { date: '2026-12-30', rule: 'interval' },
        lastCheck: { night: '2026-12-22', checkId: 'check-1', at: AT, result: 'quiet' }, createdAt: AT, updatedAt: AT,
        research: { fields: { wrongIf: form.fields.wrongIf } }, plainLines: followedCopyOf(recordOf(form), form, { tests: true }),
      },
    }).db);
    const out = await readPlansTab(masked.db, { uid: UID, nowMs: NOW_MS });
    expect(out.rows.map((r) => [r.kind, Object.hasOwn(r, 'plainTest')])).toEqual([['choose', false], ['followed', false]]);
    expect(JSON.stringify(out)).not.toMatch(/kettle|lantern|plainLines|plainTest/);
    const named = masked.costs.filter((c) => Array.isArray(c.fields));
    expect(named.filter((c) => c.path === 'ideaPlans').map((c) => c.fields)).toEqual([[...PLAN_FIELDS]]);
    for (const c of named.filter((x) => x.fields.includes('planRow'))) expect(c.fields).toEqual([...ROW_FIELDS]);
    expect(named.flatMap((c) => c.fields).filter((f) => /plain|research|form\.fields/.test(f))).toEqual([]);
  });

  it('A FOLLOWED PLAN: nothing of the lines is copied to it; its page sends neither the copy nor a plain line', () => {
    const SESSION_ID = '5d0c3a52-1f7e-4d55-9a37-1c2b3d4e5f60';
    const made = realFormOf('complete');
    const session = { sessionId: SESSION_ID, userId: UID, researchWorkId: `sr_${SESSION_ID}`, shape: FORM_SHAPE, status: 'open', exchanges: [], form: made.form };
    const record = { researchWorkId: `sr_${SESSION_ID}`, userId: UID, findings: made.findings };
    const lines = recordOf(made.form);
    const bare = planOf({ session, record, userId: UID, nowIso: '2026-12-16T19:00:00.000Z' });
    const withLines = planOf({ session: { ...session, plainLines: lines }, record, userId: UID, nowIso: '2026-12-16T19:00:00.000Z' });
    expect(bare.ok).toBe(true);
    expect(withLines).toEqual(bare);
    expect(Object.hasOwn(withLines.plan, 'plainLines')).toBe(false);
    // a plan that holds a copy all the same (followed while the switch was on): the page leaves it out and adds nothing
    const stored = { ...bare.plan, plainLines: followedCopyOf(lines, made.form, { tests: true }) };
    expect(stored.plainLines.test.shown).toBe(LINE);
    const page = pagePlanOf(stored, '2026-12-17');
    expect(Object.hasOwn(page, 'plainLines')).toBe(false);
    expect(Object.hasOwn(page, 'plain')).toBe(false);
    expect(page).toEqual(pagePlanOf(bare.plan, '2026-12-17'));
    expect(JSON.stringify(page)).not.toMatch(/kettle|lantern/);
  });
});
