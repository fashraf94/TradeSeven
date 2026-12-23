// api/_utils/sharedResearch/copy.guard.test.js
//
// Shared Research B1 — the server's player-facing lines, guarded like hub copy
// (spec §6.1): the hub's banned list (hubCopy.guard.test.js) plus "Shadow",
// "confidence" and "%"; the pause line is the spec's own (§6.12 control 4).

import { describe, it, expect } from 'vitest';
import { SR_SERVER_COPY, SR_FORM_STEP_COPY, copyFor, formStepCopyFor } from './copy.js';
import * as RUN_LINES from '../directionPlans/lines.js';

const BANNED = [
  /\blearn/i, /\bimprov/i, /\bintelligen/i, /\bsmart(er)?\b/i, /\bearned\b/i, /\btier\b/i, /getting better/i,
  /\bevolv/i, /\bgrow(s|th|ing)?\b/i, /since your last visit/i, /\blevel(s|led)? up\b/i, /\bunlock/i,
  /\bsources?\s*·\s*\d/i, /\bremembers?\b/i, /\bTester\b/, /\bsimulat/i, /\bprototype\b/i, /\billustrative\b/i,
  /\bShadow\b/, /confiden/i, /%/,
];

describe('the server copy', () => {
  it('no line matches a banned claim', () => {
    const hits = Object.entries(SR_SERVER_COPY).flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
    expect(hits).toEqual([]);
  });
  it('the pause line is the spec\'s, word for word', () => {
    expect(SR_SERVER_COPY.budget_paused).toBe('Research steps are paused for today — the daily research budget is used. Your investigation is kept; reading, saving an idea and closing still work.');
  });
  it('an unknown code reads the generic line', () => {
    expect(copyFor('nope')).toBe(SR_SERVER_COPY.server_error);
    expect(copyFor('toString')).toBe(SR_SERVER_COPY.server_error);
  });
});

// beta task 2.4 (the go of 18 Dec 2026, item 6): the research form's own three lines, word for word, under the same
// banned list; the older steps' three lines kept byte for byte; and the notice's refusal line (written by the build)
describe('the form\'s step lines (beta task 2.4)', () => {
  it('no line matches a banned claim', () => {
    const hits = Object.entries(SR_FORM_STEP_COPY).flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
    expect(hits).toEqual([]);
  });
  it('the form\'s three lines, word for word as the go gives them, and no other', () => {
    expect(SR_FORM_STEP_COPY).toEqual({
      step_limit: "You have used today's research steps. You can take another tomorrow; your form is kept as it is, and you can still open it or close it.",
      budget_paused: 'Research steps are paused for today because the daily research budget is used. Your form is kept as it is, and you can still open it or close it.',
      budget_spent: 'This form has used all of its steps. You can still open it or close it.',
    });
    for (const s of Object.values(SR_FORM_STEP_COPY)) expect(s).not.toMatch(/saving an idea/);
  });
  it('the older steps keep their three lines byte for byte', () => {
    expect(SR_SERVER_COPY.step_limit).toBe("You have used today's research steps. You can take another tomorrow; reading, saving an idea and closing still work.");
    expect(SR_SERVER_COPY.budget_paused).toBe('Research steps are paused for today — the daily research budget is used. Your investigation is kept; reading, saving an idea and closing still work.');
    expect(SR_SERVER_COPY.budget_spent).toBe('This investigation has used all of its steps. Reading, saving an idea and closing still work.');
  });
  it('the form\'s line for the three codes; any other code its usual line', () => {
    for (const code of Object.keys(SR_FORM_STEP_COPY)) expect(formStepCopyFor(code)).toBe(SR_FORM_STEP_COPY[code]);
    for (const code of ['month_limit', 'form_step_too_large', 'nope', 'toString']) expect(formStepCopyFor(code)).toBe(copyFor(code));
  });
  it('the notice\'s refusal line', () => {
    expect(SR_SERVER_COPY.notice_needed).toBe('Before you start, read the note on what we keep and choose "I understand".');
  });
});

// Plans from a direction (session 1, 23 Dec 2026): the run's lines live in directionPlans/lines.js, one file the founder
// can reword. They are a player's to read as the server copy is, so the same banned list holds them. A line that takes a
// count or a label is read with made-up ones.
describe('the run\'s lines (plans from a direction)', () => {
  const ARGS = [
    { found: 3, opened: 2, leftOut: 1, finished: 2, of: 3, label: 'Nvidia (NVDA)', word: 'ZZZZ' },
    { found: 2, opened: 1, leftOut: 1, finished: 1, of: 2, label: 'Deere (DE)', word: 'ZZZZ' },
    { found: 3, opened: 3, leftOut: 0, finished: 1, of: 3, label: 'Eaton (ETN)', word: 'ZZZZ' },
  ];
  const lines = Object.entries(RUN_LINES).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]]
    : k === 'runRefusalLineOf' ? [] : ARGS.map((a) => [k, v(a)])));
  it('there are lines to read, each a sentence', () => {
    expect(lines.length).toBeGreaterThan(30);
    for (const [k, s] of lines) expect(typeof s === 'string' && s.length > 10, k).toBe(true);
  });
  it('no line matches a banned claim', () => {
    const hits = lines.flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
    expect(hits).toEqual([]);
  });
});
