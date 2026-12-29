// api/_utils/plainLines/view.js
//
// Plain plan ideas, Part B: WHAT IS SHOWN of a plan's plain lines (the build prompt's B6 and B7; the go of 27 Dec 2026,
// sections 1 and 4; the build page of 29 Dec 2026, sections 5 and 8b). The stored record's shape by name, the hashes of the stored lines, the three cases of the row and
// the guide's sheet, what a screen is sent, and what a followed plan keeps. Pure, and LIGHT on purpose: it imports the
// number rules and nothing else, so the tab's read, the plan's page, the plan's builder and the player's copy can read
// it without loading the checks, the company lists or the prompt.
//
// A SCREEN IS SENT A PLAIN LINE ONLY WHILE THE HASH IT WAS WRITTEN FROM IS THE STORED LINE'S NOW (plainViewOf, and the
// followed copy the same). A refused or missing line, no record at all (an older plan), a stored line that changed
// since: nothing is sent for that line, and the screen keeps today's words. The record itself is never sent.
//
// THE THREE CASES OF THE ROW AND THE GUIDE'S SHEET (the go's section 1, and the founder's yes of 29 Dec 2026 to the second),
// named ROW_CASES:
//   keeps_all        the plain clause keeps every number, every day and every part of a whole of the stored test (or the test
//                    holds none): it is shown after "Wrong if";
//   leaves_one_out   the plain clause leaves one out: the row shows it after "What could go wrong:", and the guide's sheet as
//                    a sentence, with the exact test in small text under it;
//   no_plain_line    no plain line (refused, missing, the switch at 'off' or at 'question', an older plan): today's line.
// The card "What could go wrong" shows the plain clause in the first two cases, with the exact test in small text under it.
// "Keeps each one" compares values, not spelling (numbers.js keepsEach).
// THE CASE IS WORKED OUT ONCE, when the line is stored (lines.js plainLinesOf, by rowCaseOf here), because that is where
// the company's own name is known: a figure in the name is no number of the test. It is kept beside the line as `keeps`
// (true or false), on the record and on a plan's followed copy, and it holds for as long as the line's hash does: the
// hash is of the stored test the case was worked out from. A line that does not say `keeps: true` is "leaves one out".
//
// THE SWITCH IS THE CALLER'S TO READ (gate.js): nothing here reads it. `tests` says whether plain tests are on, and anything
// but true sends and copies NO plain test, also one that was stored while both lines were on.

import { createHash } from 'node:crypto';
import { keepsEach, storedHoldingsOf, withoutNames } from './numbers.js';

/** The stored record's shape, by name: a later change of shape names a new one. */
export const PLAIN_LINES_SCHEMA = 'plain-lines/1';
export const ROW_CASES = Object.freeze({ KEEPS_ALL: 'keeps_all', LEAVES_ONE_OUT: 'leaves_one_out', NO_PLAIN_LINE: 'no_plain_line' });

const hasText = (v) => typeof v === 'string' && v.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// ── the hashes ───────────────────────────────────────────────────────────────

/** A value with its keys in order, all the way down: two stored copies of one line read alike however they were written. */
function inKeyOrder(v) {
  if (Array.isArray(v)) return v.map(inKeyOrder);
  if (!isObject(v)) return v;
  return Object.fromEntries(Object.keys(v).sort().map((k) => [k, inKeyOrder(v[k])]));
}
const hashOf = (v) => createHash('sha256').update(JSON.stringify(inKeyOrder(v)), 'utf8').digest('hex');

/** The hash of a stored test: its kind, its text and its value (the figure, the day, or the price's facts). */
export const testHashOf = (wrongIf) => hashOf({ check: wrongIf?.check ?? null, text: wrongIf?.text ?? null, value: isObject(wrongIf?.value) ? wrongIf.value : null });
/** The hash of a stored question: its text. */
export const questionHashOf = (question) => hashOf({ text: question?.text ?? null });

// ── the record, by its shape ─────────────────────────────────────────────────

/** Is this a stored record of the plain lines, by its shape? */
export const isPlainLines = (v) => isObject(v) && v.schema === PLAIN_LINES_SCHEMA && isObject(v.test) && isObject(v.question);

/**
 * Were the plain lines already written from the stored test and question as they are now? Then they are never written again.
 * That holds for a plan made with the question alone too: it keeps today's test after both lines are turned on.
 */
export function writtenFor(plainLines, form) {
  return isPlainLines(plainLines)
    && plainLines.test.hash === testHashOf(form?.fields?.wrongIf)
    && plainLines.question.hash === questionHashOf(form?.fields?.question);
}

// ── what is shown ────────────────────────────────────────────────────────────

/**
 * A stored line that is shown, while its hash is still the stored line's: its words, else null. A line marked refused is never shown,
 * whatever else it holds: the checks leave a refused line no shown words, and this does not lean on that (a plan's followed copy holds
 * no such mark: only a shown line is copied to it).
 */
const shownOf = (line, hash) => (isObject(line) && (line.refused ?? null) === null && hasText(line.shown) && typeof line.hash === 'string' && line.hash === hash ? line.shown : null);

/** The numbers and days of a stored test, for the row's rule, read without the company's own name. */
function testHoldingsOf(wrongIf, names) {
  const v = isObject(wrongIf?.value) ? wrongIf.value : {};
  const read = (text) => withoutNames(text, names);
  if (wrongIf?.check === 'price') {
    // a price test's own facts are its percent and the day of the close it counts from; the close and the level are
    // worked out from them, and today's line holds neither unless its words do
    return storedHoldingsOf({ texts: [read(wrongIf.text)], day: v.closeDate ?? null, percent: v.percent ?? null });
  }
  return storedHoldingsOf({ texts: [read(wrongIf?.text), read(v.figure)], day: wrongIf?.check === 'date' ? v.date ?? null : null });
}

/**
 * Which of the three cases a plan's row is in. `clause`: the plain clause shown, or null. `names`: the ways the
 * company's own name is written (checks.js companyOf(...).written): it is taken out of the clause and of the stored
 * test before their numbers are read.
 */
export function rowCaseOf(clause, wrongIf, names = []) {
  if (!hasText(clause)) return ROW_CASES.NO_PLAIN_LINE;
  return keepsEach(withoutNames(clause, names), testHoldingsOf(wrongIf, names)) ? ROW_CASES.KEEPS_ALL : ROW_CASES.LEAVES_ONE_OUT;
}

/** The case a stored test line says it is in: "keeps all" only when it says so itself. */
const caseOf = (line) => (line.keeps === true ? ROW_CASES.KEEPS_ALL : ROW_CASES.LEAVES_ONE_OUT);

/**
 * What a screen is sent of a plan's plain lines, or null when there is nothing to send. `plainLines`: the session's
 * record, or a plan's followed copy (the same two lines), OF THE SHAPE THIS BUILD WRITES: a record of another shape
 * sends nothing. `wrongIf` and `question`: the stored test and the stored question AS THEY ARE NOW (the form's, or the
 * plan's copy of its research). `tests`: are plain tests on (gate.js plainTestsOn)? Anything but true sends none.
 * @returns {null | { test: null|{ clause: string, case: 'keeps_all'|'leaves_one_out' }, question: null|{ line: string } }}
 */
export function plainViewOf({ plainLines, wrongIf, question, tests }) {
  if (!isPlainLines(plainLines)) return null;
  const filled = (f) => isObject(f) && f.state === 'filled' && hasText(f.text);
  const clause = tests === true && filled(wrongIf) ? shownOf(plainLines.test, testHashOf(wrongIf)) : null;
  const asked = filled(question) ? shownOf(plainLines.question, questionHashOf(question)) : null;
  if (clause === null && asked === null) return null;
  return {
    test: clause === null ? null : { clause, case: caseOf(plainLines.test) },
    question: asked === null ? null : { line: asked },
  };
}

/**
 * What a plan keeps of the plain lines when it is followed: the two shown lines with their hashes, whether the test's
 * line keeps every number, day and part of a whole, and the words version; null when neither line is shown. The lines as
 * written, the reasons and the cost stay on the session. `tests`: are plain tests on (gate.js plainTestsOn)? Anything but
 * true copies the question alone.
 */
export function followedCopyOf(plainLines, form, { tests } = {}) {
  if (!isPlainLines(plainLines)) return null;
  const test = tests === true ? shownOf(plainLines.test, testHashOf(form?.fields?.wrongIf)) : null;
  const question = shownOf(plainLines.question, questionHashOf(form?.fields?.question));
  if (test === null && question === null) return null;
  return {
    schema: PLAIN_LINES_SCHEMA,
    wordsVersion: plainLines.wordsVersion ?? null,
    test: { shown: test, hash: test === null ? null : plainLines.test.hash, keeps: test === null ? null : plainLines.test.keeps === true },
    question: { shown: question, hash: question === null ? null : plainLines.question.hash },
  };
}
