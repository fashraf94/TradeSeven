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
  // a frozen set of lines by code (RUN_NONE_LINES) is read line by line; a board row's words (ROW) are labels and
  // dates, not sentences, and have their own row below
  const lines = Object.entries(RUN_LINES).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v]]
    : k === 'runRefusalLineOf' || k === 'runFailureLineOf' || k === 'ROW' ? []
      : typeof v === 'function' ? ARGS.map((a) => [k, v(a)])
        : Object.entries(v).map(([kk, s]) => [`${k}.${kk}`, s])));
  const ROW_ARGS = { sources: 4, within30: 2, peers: 1, nextCheck: 'Dec 30', percent: '1.8', day: 'Wed Dec 30' };
  const rowWords = Object.entries(RUN_LINES.ROW).flatMap(([k, v]) => (typeof v === 'function'
    ? [[`ROW.${k}`, /^(day|weekday)Of$/.test(k) ? v('2026-12-30', '2026-12-23') : v(ROW_ARGS)]]
    : typeof v === 'string' ? [[`ROW.${k}`, v]]
      // a set by code. How long to follow a plan (30 Dec 2026) is a set of lines made from a day, and the sentence the page adds behind one is
      // null where a code adds none: a made line is read as made, and the one null that is meant is passed over (a test's day adds no
      // sentence: followWhy.wrong_if_date). Any other member that is not text is still named by the row below (the review of 30 Dec 2026, D-2)
      : Object.entries(v).filter(([kk, s]) => !(k === 'followWhy' && kk === 'wrong_if_date' && s === null)).map(([kk, s]) => [`ROW.${k}.${kk}`, typeof s === 'function' ? s(ROW_ARGS) : s])))
    // the passed line has a second sentence on a plan the player follows: both are read
    .concat([['ROW.followPassedLineOf, followed', RUN_LINES.ROW.followPassedLineOf({ ...ROW_ARGS, followed: true })]]);
  it('there are lines to read, each a sentence', () => {
    expect(lines.length).toBeGreaterThan(30);
    for (const [k, s] of lines) expect(typeof s === 'string' && s.length > 10, k).toBe(true);
  });
  it('no line matches a banned claim', () => {
    const hits = lines.flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
    expect(hits).toEqual([]);
  });
  // session 2: the words on a row of the Plans tab's board, under the same banned list (so the usual daily move spells
  // "percent" out, and no word calls the evidence level a confidence or the liquidity a tier)
  it('a board row\'s words: each is text, and none matches a banned claim', () => {
    expect(rowWords.length).toBeGreaterThan(20);
    for (const [k, s] of rowWords) expect(typeof s === 'string' && s.length > 2, k).toBe(true);
    const hits = rowWords.flatMap(([k, s]) => BANNED.filter((re) => re.test(s)).map((re) => `${k}: ${re.source}`));
    expect(hits).toEqual([]);
  });
});
