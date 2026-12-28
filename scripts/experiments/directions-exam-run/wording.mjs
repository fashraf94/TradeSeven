// scripts/experiments/directions-exam-run/wording.mjs
//
// The directions-3 exam's run — THE PLAIN WORDING, IN ONE FILE. Another build writes a form's test and question once more
// in plain words, in a second model call made inside the request that finishes the form (the plan thread's go of
// 27 Dec 2026, section 2). It is not on main yet. Everything this harness knows of it is here, and nowhere else.
//
// THREE STATES, NEVER TWO:
//   not on this build    main has no such file. The pages say so, and never "nothing was written". A REAL RUN REFUSES TO
//                        START: the sitting waits for the plain wording's call (the go, section 5), and a case is sat once
//   held on              the switch's file is there, its name is known here, and this process holds it on
//   not recognised       the switch's file is there and this file does not know its names yet. A real run refuses to
//                        start: it would otherwise sit the exam with the wording off, or print "not on this build" of
//                        a build that has it
//
// WHEN THAT BUILD HAS MERGED: read the switch's real name into NAMES, set the stored fields' real names in `partOf` and
// `plainLinesOf`, take the three cases from the app's own code in place of `cardCaseOf`, and run the harness's rows.
// Until then the stored shape below is the EXPECTED one, as the go describes it, and is used by the harness's rows and
// by the dry run's made-up model only.

/** Where the switch is planned (the go, section 2). */
export const WORDING_FLAGS_FILE = 'src/config/plainLinesFlags.js';
/** The switch's name and its "on" value, read from main. Null: not known yet. */
export const NAMES = null;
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

/** One line of the two (the expected shape): who wrote it, as written, the tail trimmed, the refusal's reason, what was shown. */
const partOf = (p) => (p && typeof p === 'object' ? {
  by: p.by === 'code' ? 'code' : p.by === 'model' ? 'model' : null, written: text(p.written), trimmed: code(p.trimmed), refused: code(p.refused), shown: text(p.shown),
} : { by: null, written: null, trimmed: null, refused: null, shown: null });

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'; // with its capital: "sales may fall" names no month
/** The numbers and days a text holds, each written one way: 1,200 and 1200 are one; a month's name counts as said. */
const heldBy = (t) => new Set([
  ...(String(t ?? '').match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => String(Number(n.replace(/,/g, '')))),
  ...(String(t ?? '').match(new RegExp(`\\b(?:${MONTHS})\\b`, 'g')) ?? []),
]);
/**
 * The Plans tab row's three cases (the go, section 2). The screen decides which holds, so this answer is always marked
 * as worked out here.
 */
export function cardCaseOf(storedTest, clause) {
  if (!text(clause)) return 'no_plain_line';
  const said = heldBy(clause);
  return [...heldBy(storedTest)].every((n) => said.has(n)) ? 'keeps_every_number_and_day' : 'leaves_one_out';
}

/**
 * What a form's session stores of the plain wording, in one fixed shape. `known: false` when this build has none, or when
 * the session holds a block this file cannot read: the pages say which, and never "nothing was written".
 */
export function plainLinesOf(session, { state }) {
  const p = session?.plainLines;
  if (state === 'not_on_this_build') return { known: false, why: p === undefined ? 'not_on_this_build' : 'not_recognised' };
  if (state !== 'held_on') return { known: false, why: 'not_recognised' };
  if (p === null || p === undefined) return { known: true, stored: false, call: { made: false, why: 'no_block' }, wordsVersion: null, route: null, test: partOf(null), question: partOf(null), card: null };
  if (typeof p !== 'object' || !p.call || typeof p.call.made !== 'boolean' || !p.test || !p.question) return { known: false, why: 'not_recognised' };
  const test = partOf(p.test);
  return {
    known: true, stored: true, call: { made: p.call.made, why: code(p.call.why) }, wordsVersion: Number.isInteger(p.wordsVersion) ? p.wordsVersion : null, route: code(p.route),
    test, question: partOf(p.question), card: { is: cardCaseOf(session?.form?.fields?.wrongIf?.text, test.shown), workedOut: true },
  };
}

/** Is this request the plain wording's call? By what it must answer (the expected shape), never by its place. */
export function isWordingCall(body) {
  const props = body?.output_config?.format?.schema?.properties ?? {};
  const keys = Object.keys(props);
  return keys.length > 0 && keys.every((k) => k === 'test' || k === 'question') && Number.isSafeInteger(body?.max_tokens) && body.max_tokens <= 200;
}
/** The made-up model's answer to it, in the expected shape. */
export const madeUpWordingOf = (body) => {
  const props = body?.output_config?.format?.schema?.properties ?? {};
  return { ...(props.test ? { test: 'the made-up sales figure is lower at the next report' } : {}), ...(props.question ? { question: 'Do the made-up sales keep growing?' } : {}) };
};
