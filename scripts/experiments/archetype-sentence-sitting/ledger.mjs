// scripts/experiments/archetype-sentence-sitting/ledger.mjs
//
// Beta task 6.1, session 2: THE LEDGER. Two files in the print's folder, each ADDED TO AND NEVER REWRITTEN:
//
//   calls.jsonl   the sentence calls        judge.jsonl   the judge's calls
//
// Before a request leaves, one line says the call was ASKED. When anything comes back, a second line holds it whole.
// So "never asked again" is a fact of the file: whoever finishes a stopped sitting reads the ledger first and skips
// every call that has any line. A call that was asked and has no answer (the machine stopped in between) is not asked
// again either: an answer may exist at the vendor. It is counted `asked_no_answer`.
//
// A line that is not whole (a write cut part way) is counted and set aside. An `asked` line is written before its
// request, so a torn one means the request never left.
//
// Pure: texts in, records out. main.mjs does the file work.

import { UNSEEN_CHARACTER } from '../../../api/_utils/archetypeSentence/sentenceEnd.js';

export const LEDGER_FILES = Object.freeze({ calls: 'calls.jsonl', judge: 'judge.jsonl' });

const UNSEEN_ALL = new RegExp(UNSEEN_CHARACTER.source, UNSEEN_CHARACTER.flags.includes('g') ? UNSEEN_CHARACTER.flags : `${UNSEEN_CHARACTER.flags}g`);
/**
 * A text as a person can read it: every character nobody can see (the sentence's own rule, sentenceEnd.js) is written
 * as its code, `\u{200B}`. The text the model wrote is kept beside it, untouched.
 */
export const seenOf = (text) => String(text).replace(UNSEEN_ALL, (ch) => `\\u{${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}}`);

/** A judge call's key in its ledger: the sentence call's id and the judge's row. */
export const judgeKeyOf = (call, judge) => `${call}|${judge}`;

export const askedLineOf = (key, { at, ceilingMicro }) => JSON.stringify({ k: 'asked', key, at, ceilingMicro });
export const answerLineOf = (key, { at, record }) => JSON.stringify({ k: 'answer', key, at, record });

/**
 * A ledger's text, read: which calls were asked, what came back for each, and what the gaps reserve.
 * @returns {{ asked: Map<string, { at: string, ceilingMicro: number }>, answers: Map<string, object>, torn: number, gaps: string[], spentMicro: number, callsMade: number }}
 *   `gaps`        the calls asked with no answer, in the file's order
 *   `spentMicro`  every answer's cost, and every gap at the most it could cost
 */
export function readLedgerOf(text) {
  const asked = new Map();
  const answers = new Map();
  let torn = 0;
  for (const line of String(text ?? '').split('\n')) {
    if (line.trim() === '') continue;
    let row = null;
    try { row = JSON.parse(line); } catch { row = null; }
    if (row === null || typeof row !== 'object' || typeof row.key !== 'string' || (row.k !== 'asked' && row.k !== 'answer')) { torn += 1; continue; }
    if (row.k === 'asked') { if (!asked.has(row.key)) asked.set(row.key, { at: row.at, ceilingMicro: Number.isFinite(row.ceilingMicro) ? row.ceilingMicro : 0 }); } else if (!answers.has(row.key)) answers.set(row.key, row.record);
  }
  const gaps = [...asked.keys()].filter((key) => !answers.has(key));
  const spentMicro = [...answers.values()].reduce((s, r) => s + (Number.isFinite(r?.costMicro) ? r.costMicro : 0), 0) + gaps.reduce((s, key) => s + asked.get(key).ceilingMicro, 0);
  return { asked, answers, torn, gaps, spentMicro, callsMade: asked.size };
}

/** Has this call any line at all? Then it is never asked again, whatever it was. */
export const hasAnyLine = (ledger, key) => ledger.asked.has(key) || ledger.answers.has(key);
