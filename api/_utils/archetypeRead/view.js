// api/_utils/archetypeRead/view.js
//
// Beta task 6.5 — THE READ AS A PLAYER MAY BE SENT IT, pure: a cut-down view of read.js's answer, named field by named
// field. What is not named here is not sent: no reason code, no reading's name, no row id, no rule version, no family
// name, and nothing a later field of the answer may come to hold.
//
//   { version, state, labels, stocks }
//     state    'read', or 'no_family': the plan page then leaves the archetype's part out, and nothing else is sent
//     stocks   one for each stock of the plan: { symbol, as, answer, word, line, labels, night, levels, pattern, lastStep }
//                answer, word   the answer and its word ("Found", "Waiting", "Nothing yet", "Not judged"; null when not computed yet)
//                line           the sentence, or null where there is none
//                night          the finished night the answer rests on: a screen must show which night it is
//                levels         { stop, target } for a found setup with levels: the two numbers the chart draws
//                pattern, lastStep   what "Play the pattern" walks, and how far

import { READ_VERSION, STATES } from './model.js';

// A named field is sent as the plain value it is, a text or a number, or as null: never an object by reference (G4).
const text = (v) => (typeof v === 'string' ? v : null);
const number = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const texts = (list) => Object.freeze((Array.isArray(list) ? list : []).filter((v) => typeof v === 'string'));

const stockViewOf = (s) => Object.freeze({
  symbol: text(s.symbol),
  as: text(s.as),
  answer: text(s.answer),
  word: text(s.word),
  line: text(s.line),
  labels: texts(s.labels),
  night: text(s.night),
  levels: s.levels !== null && typeof s.levels === 'object' ? Object.freeze({ stop: number(s.levels.stop), target: number(s.levels.target) }) : null,
  pattern: text(s.pattern),
  lastStep: number(s.lastStep),
});

/**
 * The player's view of a plan's read (read.js planReadOf).
 * @param {object} read
 */
export function playerViewOf(read) {
  // anything that is not a read is sent as no read: nothing of it is passed on
  if (read?.state !== STATES.read) return Object.freeze({ version: READ_VERSION, state: STATES.noFamily, labels: Object.freeze([]), stocks: Object.freeze([]) });
  return Object.freeze({ version: READ_VERSION, state: STATES.read, labels: texts(read.labels), stocks: Object.freeze((Array.isArray(read.stocks) ? read.stocks : []).filter((s) => s !== null && typeof s === 'object').map(stockViewOf)) });
}
