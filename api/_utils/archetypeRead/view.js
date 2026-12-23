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

const stockViewOf = (s) => Object.freeze({
  symbol: s.symbol,
  as: s.as,
  answer: s.answer,
  word: s.word,
  line: s.line,
  labels: Object.freeze([...s.labels]),
  night: s.night,
  levels: s.levels === null ? null : Object.freeze({ stop: s.levels.stop, target: s.levels.target }),
  pattern: s.pattern,
  lastStep: s.lastStep,
});

/**
 * The player's view of a plan's read (read.js planReadOf).
 * @param {object} read
 */
export function playerViewOf(read) {
  // anything that is not a read is sent as no read: nothing of it is passed on
  if (read?.state !== STATES.read) return Object.freeze({ version: READ_VERSION, state: STATES.noFamily, labels: Object.freeze([]), stocks: Object.freeze([]) });
  return Object.freeze({ version: READ_VERSION, state: STATES.read, labels: Object.freeze([...read.labels]), stocks: Object.freeze(read.stocks.map(stockViewOf)) });
}
