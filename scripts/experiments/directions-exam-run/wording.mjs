// scripts/experiments/directions-exam-run/wording.mjs
//
// The directions-3 exam's run — THE PLAIN WORDING, IN ONE FILE. The app writes a form's test and question once more in
// plain words, in a second model call made inside the request that finishes the form (the plan thread's go of
// 27 Dec 2026, section 2). Everything this harness knows of it is here, and nowhere else.
//
// THE NAMES ARE THE APP'S OWN: the switch's name and its "on" value, the fields a form's session stores, the fields the
// call must answer, and the row's three cases, which come from the app's code. That code is the plain lines' view alone
// (api/_utils/plainLines/view.js): it loads the number rules and nothing else, never the switch's file, which this
// harness stands in for (mocks.mjs), so nothing here leads back to it.
//
// THE STATES, NEVER ONE FOR ANOTHER:
//   held on              the switch's file is there, its name is the one known here, and this process holds it on: THE
//                        ONLY STATE A REAL RUN STARTS IN (the go, section 5), and a case is sat once
//   not held             the switch is there, and it is not on in this process
//   not recognised       the switch's file is there and this file does not know its name. A real run refuses to start: it
//                        would otherwise sit the exam with the wording off, or print "not on this build" of a build that
//                        has it
//   not on this build    a checkout with no such file. The pages say so, and never "nothing was written"

import { ROW_CASES, isPlainLines } from '../../../api/_utils/plainLines/view.js';

/** Where the switch is, and its name with its "on" value, as the app has them. */
export const WORDING_FLAGS_FILE = 'src/config/plainLinesFlags.js';
/**
 * The switch has three settings: 'off', 'question' (the plain question alone) and 'both'. This exam reads both lines, so it is held at 'both',
 * and 'question' is a switch that is not held on: a real run does not start with it.
 */
export const NAMES = Object.freeze({ mode: 'PLAIN_LINES_MODE', on: 'both' });
export const NOT_ON_THIS_BUILD = 'not on this build';

/** The switch's file as this process holds it: its switch on when its name is known, else as committed. */
export const holdWordingOn = (real, names = NAMES) => (names && Object.hasOwn(real, names.mode) ? { ...real, [names.mode]: names.on } : { ...real });

/**
 * Which of the states this process is in. `fileExists`: the switch's file is in this checkout; `flags`: that file as the
 * app got it in this process (null when there is none, or when the app never asked for it).
 * @returns {{ state: 'not_on_this_build'|'held_on'|'not_held'|'not_recognised', mayRunForReal: boolean, line: string }}
 */
export function wordingStateOf({ fileExists, flags = null, names = NAMES }) {
  if (!fileExists) return { state: 'not_on_this_build', mayRunForReal: false, line: `the plain wording: ${NOT_ON_THIS_BUILD}` };
  if (!names || !flags || !Object.hasOwn(flags, names.mode)) {
    return { state: 'not_recognised', mayRunForReal: false, line: `the plain wording: its switch is on this build and the harness does not know its name (wording.mjs)` };
  }
  return flags[names.mode] === names.on
    ? { state: 'held_on', mayRunForReal: true, line: 'the plain wording: its switch is held on for this process' }
    : { state: 'not_held', mayRunForReal: false, line: 'the plain wording: its switch is not held on' };
}

const text = (v) => (typeof v === 'string' && v.trim() !== '' ? v : null);
const code = (v) => (typeof v === 'string' && /^[a-z0-9_]{1,40}$/i.test(v) ? v : null);
const codeOrNone = (v) => v === null || code(v) !== null;
const textOrNone = (v) => v === null || typeof v === 'string';

/**
 * One line of the two, as the app stores it: who wrote it, as written, the category of the tail that was trimmed, the
 * refusal (null, or its reason with a category), what was shown. Null: a shape this file does not know. Nothing of such a
 * line is guessed at: a refusal read as "none" would be printed as a line that was never refused.
 */
const partOf = (p) => {
  const known = (p.by === 'code' || p.by === 'model') && textOrNone(p.written) && codeOrNone(p.trimmed) && textOrNone(p.shown)
    && (p.refused === null || (typeof p.refused === 'object' && code(p.refused.reason) !== null && codeOrNone(p.refused.category)));
  return known ? { by: p.by, written: text(p.written), trimmed: p.trimmed, refused: p.refused && { reason: p.refused.reason, category: p.refused.category }, shown: text(p.shown) } : null;
};
const NO_LINE = Object.freeze({ by: null, written: null, trimmed: null, refused: null, shown: null });

/**
 * What a form's session stores of the plain wording, in one fixed shape. `known: false` when this build has none, or when
 * the session holds a block this file cannot read: the pages say which, and never "nothing was written". `card.is`: the
 * Plans tab row's case as the app stored it (`test.keeps`), in the app's own word for it; it is not worked out here.
 */
export function plainLinesOf(session, { state }) {
  const p = session?.plainLines;
  if (state === 'not_on_this_build') return { known: false, why: p === undefined ? 'not_on_this_build' : 'not_recognised' };
  if (state !== 'held_on') return { known: false, why: 'not_recognised' };
  if (p === null || p === undefined) return { known: true, stored: false, call: { made: false, why: 'no_block' }, wordsVersion: null, route: null, test: NO_LINE, question: NO_LINE, card: null };
  const [test, question] = isPlainLines(p) ? [partOf(p.test), partOf(p.question)] : [null, null];
  if (!test || !question || typeof p.call?.made !== 'boolean' || (test.shown !== null && typeof p.test.keeps !== 'boolean')) return { known: false, why: 'not_recognised' };
  return {
    known: true, stored: true, call: { made: p.call.made, why: code(p.call.why) }, wordsVersion: Number.isInteger(p.wordsVersion) ? p.wordsVersion : null, route: code(p.route),
    test, question, card: { is: test.shown === null ? ROW_CASES.NO_PLAIN_LINE : p.test.keeps ? ROW_CASES.KEEPS_ALL : ROW_CASES.LEAVES_ONE_OUT },
  };
}

/** What the wording's call must answer: the two lines (the question alone when code writes the test's line), and the closed field `end`, last. */
const ANSWERS = Object.freeze(['plainTest', 'plainQuestion', 'end']);
const askedOf = (body) => Object.keys(body?.output_config?.format?.schema?.properties ?? {});
/** Is this request the plain wording's call? By what it must answer and by its room, never by its place. */
export function isWordingCall(body) {
  const asked = askedOf(body);
  return asked.includes('end') && asked.every((k) => ANSWERS.includes(k)) && Number.isSafeInteger(body?.max_tokens) && body.max_tokens <= 200;
}
/** The made-up model's answer to it, in the app's own shape. The two lines are made up, name no company, and pass the app's checks. */
const MADE_UP = Object.freeze({ plainTest: 'the made-up sales figure is lower at the next report', plainQuestion: 'Do the made-up sales keep growing?', end: 'done' });
export const madeUpWordingOf = (body) => Object.fromEntries(ANSWERS.filter((k) => askedOf(body).includes(k)).map((k) => [k, MADE_UP[k]]));
