// api/_utils/plainLines/gate.js
//
// Plain plan ideas, Part B: THE SWITCH'S GATE (the build prompt's rule 6; the build page of 29 Dec 2026, section 5).
// PLAIN_LINES_MODE (src/config/plainLinesFlags.js), read at CALL time, never cached. The planChecks/gate.js pattern. Never
// throws. It answers two questions, and every reader of the switch on the server asks one of them here: the step that
// makes the call, and the answers that would carry a plain line.
//
//   plainQuestionsOn   at 'question' and at 'both'. Nothing of the plain lines runs or is sent without it.
//   plainTestsOn       at 'both' alone. Without it no plain test is written, by the model or by code, and none is sent or
//                      copied, also one stored at a time both were on.
//
// ANYTHING BUT THE TWO WORDS IS OFF: another word, another case of one, true.

import { PLAIN_LINES_MODE } from '../../../src/config/plainLinesFlags.js';

const modeNow = () => {
  try {
    return PLAIN_LINES_MODE;
  } catch {
    return 'off';
  }
};

/** Are plain questions on? */
export function plainQuestionsOn() {
  const mode = modeNow();
  return mode === 'question' || mode === 'both';
}

/** Are plain tests on? Only together with plain questions. */
export function plainTestsOn() {
  return modeNow() === 'both';
}
