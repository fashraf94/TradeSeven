// api/_utils/archetypeSentence/model.js
//
// Beta task 6.1, session 1 — THE ARCHETYPE'S OWN SENTENCE ON A FOLLOWED PLAN: its versions and its closed lists.
//
// Code has already judged the stock for the player's archetype (the archetype's read, task 6.5) and shows its own fixed
// line. This task adds ONE sentence by a model, beside that line, in the archetype's character, about the same facts. Session 1 is
// the pure core: the packet of facts the model is shown, the words it is asked with, the shape of its answer, and the
// checks that decide whether its sentence may be shown. No store, no network, no switch, and nothing calls it.
//
// EVERY LIST HERE IS CLOSED. A family, a line's code, a reading, a why, a reason a sentence is refused: one that is not
// written in this file gets no packet, no words and no sentence.

import { ANSWERS } from './source.js';

/** The two families' ids, as the read registers them (a test holds that it registers both). */
export const TF1_FAMILY = 'tf1';
export const DV1_FAMILY = 'dv1';

/**
 * The packet's shape. A change of any field, name or format is a new version, with an exam sitting of its own.
 *   /2 (the plan thread and the exam's owner, 28 Dec 2026): a gap of `closeAgainst` is a percent of the READING the close is
 *      set against. In /1 it was a percent of the close, and a close far under a reading read "333 percent under" it. No
 *      field, no name, no reading and no order changed.
 */
export const PACKET_VERSION = 'archetype-sentence-packet/2';
/**
 * The checks on the model's answer. A change of any rule or list below is a new version.
 *   /2 (session 2, the plan thread's page of 27 Dec 2026): code's own names are refused, under a reason of their own
 *      (`code_name`); a weekday on its own is refused (`date_not_in_packet/weekday_alone`); three likelihood words more
 *      (unlikely, probable, probability) and two words more that only a clock can place (now, currently).
 *   /3 (the go for the exam's runner, the plan thread, 27 Dec 2026): two likelihood words more (likelihood, improbable).
 *      A list change, and no rule's.
 *   /4 (the plan thread, 28 Dec 2026): a sentence that calls the player's plans or the stock's sector the archetype's own
 *      is refused, under a reason of its own (`not_its_own`). In practice round 1 all five sentences on a covered sector
 *      did.
 *   /5 (the plan thread, 29 Dec 2026): a path the answer adds to its not-known list is refused only where the packet holds
 *      a value there; and a sentence that calls one of the stock's numbers the archetype's own ("my close") is refused,
 *      under a category of its own (`not_its_own/numbers`). In practice round 2, 8 of 44 answers were refused for naming
 *      levels that the packet holds as null, and 7 of the 35 sentences shown called a number of the stock's "my".
 *   /6 (the plan thread, 30 Dec 2026): a sentence that draws a conclusion of the model's own is refused, under a reason of its
 *      own (`own_conclusion`), FOR THE TREND FOLLOWER ALONE. In practice round 3, 2 of its 21 sentences ended in one. No other
 *      family's sentence is read for it: what the checks do with a Diversifier's answer is what /5 did.
 */
export const CHECKS_VERSION = 'archetype-sentence-checks/6';

/**
 * THE EXAMINED FAMILIES, a closed list of its own (the plan thread, 27 Dec 2026): NOT "every family the read registers".
 * A family the read registers and this list does not hold has had no exam: it gets no packet and can reach no call.
 */
export const EXAMINED_FAMILIES = Object.freeze([TF1_FAMILY, DV1_FAMILY]);

/** The three answers of the read that a sentence may stand beside. "Not judged" and "not computed yet" get none. */
export const SENTENCE_ANSWERS = Object.freeze([ANSWERS.found, ANSWERS.waiting, ANSWERS.nothingYet]);

const code = (answer, reason, sectorCovered = null) => Object.freeze({ answer, reason, sectorCovered });
/**
 * Each examined family's lines by code, with the answer and the reason code each one carries: the read's own table,
 * written out, so that a line the read gains later gets no sentence until it is written here (a test holds the two alike).
 *
 * `sectorCovered` is what the read's join with the player's other followed plans said, on the lines where the read made
 * that join (a Diversifier's setup night): true on the one line that says the sector is covered, false on the lines
 * that say it is not. Null where the read made no join: the packet then holds no `cover` at all.
 */
export const CODES = Object.freeze({
  [TF1_FAMILY]: Object.freeze({
    T1: code(ANSWERS.found, 'pullback_resume'),
    T2: code(ANSWERS.found, 'pullback_resume_no_target'),
    T3: code(ANSWERS.found, 'breakout'),
    T4: code(ANSWERS.waiting, 'no_dip_to_the_average'),
    T5: code(ANSWERS.waiting, 'breakout_volume_short'),
    T6: code(ANSWERS.waiting, 'extended'),
    T7: code(ANSWERS.nothingYet, 'no_trend'),
    T8: code(ANSWERS.nothingYet, 'downtrend'),
    T9: code(ANSWERS.found, 'pullback_resume_no_levels'),
  }),
  [DV1_FAMILY]: Object.freeze({
    D1: code(ANSWERS.found, 'first_close_above_average', false),
    D2: code(ANSWERS.found, 'first_close_above_average_no_target', false),
    D3: code(ANSWERS.nothingYet, 'sector_covered', true),
    D4: code(ANSWERS.waiting, 'below_average'),
    D5: code(ANSWERS.nothingYet, 'below_average_lagging'),
    D6: code(ANSWERS.nothingYet, 'already_above'),
    D7: code(ANSWERS.nothingYet, 'lagging_sector'),
    D8: code(ANSWERS.found, 'first_close_above_average_no_levels', false),
  }),
});
/**
 * The checks the scan stores on a row of each family, by their ids, in the packet's order: a closed list. A row whose
 * checks are not exactly these gets no packet: the packet's shape is the one the exam read.
 */
export const CHECK_IDS = Object.freeze({
  [TF1_FAMILY]: Object.freeze(['regime_stack', 'slow_rising', 'regime_stack_down', 'slow_falling', 'breakout_close', 'breakout_volume', 'pullback_touch', 'pullback_close', 'extension']),
  [DV1_FAMILY]: Object.freeze(['close_above_average', 'prior_close_at_or_under_average', 'ahead_of_sector_fund']),
});
/** A family's reason codes, in its codes' order: the closed list the model's answer picks its reason from. */
export const reasonsOf = (family) => (Object.hasOwn(CODES, family) ? Object.values(CODES[family]).map((c) => c.reason) : []);

/** The words that stand for the sector's name in code's line as the model is shown it (ruling 3): the packet names no sector. */
export const ITS_SECTOR = 'its sector';

// ── the readings ────────────────────────────────────────────────────────────
// Each is one number of the stored row, under the lines file's own placeholder name, with:
//   name     how the page names it, as a value the model is handed (the exam's change of 27 Dec 2026): a phrase of the
//            lines file, or put together from its words, so a sentence may name the 50-day average on a night whose
//            line does not, and never "SMA"
//   from     where it stands on the row; `multiple` and `floor` are read by the read's own two rules for volume
//   format   how it is written: the lines file's format for that placeholder

const price = (name, from) => Object.freeze({ name, from, format: 'price' });
const move = (name, from) => Object.freeze({ name, from, format: 'percent' });
export const READINGS = Object.freeze({
  [TF1_FAMILY]: Object.freeze({
    close: price('close', 'tf1/close'),
    sma20: price('20-day average', 'tf1/sma20'),
    sma50: price('50-day average', 'tf1/sma50'),
    sma50_5ago: price('50-day average five sessions ago', 'tf1/sma50_5ago'),
    high20: price('20-session high', 'tf1/high20_prior'),
    low3: price('lowest low of the last three sessions', 'tf1/low3_min'),
    extension_limit: price('my limit', 'tf1/extension_guard'),
    volume_multiple: Object.freeze({ name: 'volume, times its usual', from: 'multiple', format: 'times' }),
    volume_floor: Object.freeze({ name: 'a breakout needs at least, times its usual', from: 'floor', format: 'times' }),
  }),
  [DV1_FAMILY]: Object.freeze({
    close: price('close', 'dv1/close'),
    close_prev: price('close one session before', 'dv1/close_prior'),
    sma50: price('50-day average', 'dv1/sma50'),
    sma50_prev: price('50-day average one session before', 'dv1/sma50_prior'),
    high20: price('20-session high', 'dv1/high20_prior'),
    stock_move_20: move('it moved, over 20 sessions', 'dv1/move20'),
    sector_move_20: move('its sector fund moved, over 20 sessions', 'dv1/fund_move20'),
  }),
});

/**
 * The readings the close is set against (the exam's change of 27 Dec 2026), where the family has them: the gap is made
 * by the page's own size function, so the model never works one out.
 */
export const CLOSE_AGAINST = Object.freeze({
  [TF1_FAMILY]: Object.freeze(['sma20', 'sma50', 'high20', 'extension_limit']),
  [DV1_FAMILY]: Object.freeze(['sma50', 'high20']),
});
/** Where the close stands against a reading. */
export const SIDES = Object.freeze({ above: 'above', under: 'under', at: 'at' });

// ── not known ───────────────────────────────────────────────────────────────

/**
 * THE PACKET PATHS THAT MAY BE MARKED NOT KNOWN, a closed list, and the only values the model's `notKnown` may hold: the
 * read's own two (no levels, no target) and the plan's next check when the plan has none. A mark stands in place of the
 * value, as `{ notKnown: <why> }`, at one level only.
 */
export const NOT_KNOWN_PATHS = Object.freeze({ levels: 'levels', target: 'levels.target', nextCheck: 'plan.nextCheck' });
/**
 * Why a marked path is not known, a closed list: the three words the read hands on from the scan (written out here; a
 * test holds them against the read's own answers), and one of this task's.
 */
export const WHY = Object.freeze({
  noLevelsRule: 'no_levels_rule_for_breakout',
  noLevels: 'no_levels',
  noTarget: 'prior_high_not_above_close',
  noNextCheck: 'plan_has_no_next_check',
});

// ── what the builder takes, and why it hands back no packet ─────────────────

/** The builder's own keys, and the plan's: a closed list. Anything else handed in is refused, a fact sheet first of all. */
export const INPUT_KEYS = Object.freeze(['family', 'row', 'cover', 'plan']);
export const PLAN_KEYS = Object.freeze(['followedDay', 'nextCheckDate']);
export const COVER_KEYS = Object.freeze(['funds', 'unknown']);

/** Why no packet is built, a closed list. No packet, no call. */
export const REFUSALS = Object.freeze({
  // the family has had no exam (EXAMINED_FAMILIES)
  notExamined: 'family_not_examined',
  // a key that is not on the lists above (a fact sheet, a text of the plan), or a value of the wrong kind
  input: 'input_not_understood',
  // the read says "not judged" or "not computed yet": code's line stands alone
  noSentence: 'answer_takes_no_sentence',
  // the read answered with a code, a reason or a why that is not written in this file
  read: 'read_not_listed',
  // a reading of READINGS is not on the row as a number its format can write
  reading: 'reading_not_on_the_row',
  // the plan's next check is on the night or before it. Which day to hand in is the gatherer's to decide (session 3,
  // by the plan page's own rule): the builder never hands the model a day that has passed
  nextCheck: 'next_check_not_after_the_night',
});

// ── the model's answer ──────────────────────────────────────────────────────

/** The sentence's limits, as the checks hold them (accepted as the first look wrote them). */
export const SENTENCE_MAX_WORDS = 30;
export const SENTENCE_MAX_CHARS = 240;
/**
 * HOW MANY WORDS THE MODEL IS ASKED FOR, lower than the check holds (the plan thread, 28 Dec 2026): in practice round 1 it
 * was asked for at most 30, and 29 of its 46 answers were refused for more than 30 words and for nothing else. The fixed
 * words and the answer's shape ask for this many, and neither names the number the check holds.
 */
export const SENTENCE_ASK_WORDS = 22;
/**
 * THE LAST FIELD OF THE ANSWER, closed to one value (the plan thread, 27 Dec 2026). In the plan check's rerun the model
 * wrote the ending of its own answer inside the last text field 18 times of 25. So the sentence is not the last field:
 * this one is, and it can hold nothing but its one word.
 */
export const END_FIELD = 'end';
export const END_VALUE = 'end_of_answer';
/** The answer's keys, in the order the model writes them: all required, no other allowed. */
export const ANSWER_KEYS = Object.freeze(['answer', 'reason', 'notKnown', 'sentence', END_FIELD]);

// ── code's own names ────────────────────────────────────────────────────────

/**
 * Every key a packet holds, at any depth, but for the readings' own keys (READINGS above, which `readings` and
 * `closeAgainst` are keyed by): a closed list. A test holds it against every packet the made-up rows can build, marks
 * and all. The packet's shape is unchanged: these are its keys, written down.
 */
export const PACKET_KEYS = Object.freeze([
  'packet', 'family', 'night', 'date', 'text', 'read', 'answer', 'code', 'reason', 'line', 'checks', 'id', 'holds', 'readings', 'name', 'closeAgainst', 'side', 'percent',
  'levels', 'stop', 'target', 'stopSize', 'targetSize', 'targetOverStop', 'targetCloser', 'cover', 'sectorCovered', 'plan', 'followed', 'nextCheck', 'sessions', 'notKnown',
]);

/** Every name code gives a thing in a packet or in the answer: the families, the keys, the stored checks, the reasons, the whys, the answer words. */
const NAMES_OF_CODE = [
  ...EXAMINED_FAMILIES, ...PACKET_KEYS, ...ANSWER_KEYS,
  ...Object.values(READINGS).flatMap((readings) => Object.keys(readings)),
  ...Object.values(CHECK_IDS).flat(),
  ...Object.values(CODES).flatMap((lines) => Object.values(lines).map((line) => line.reason)),
  ...SENTENCE_ANSWERS, ...Object.values(SIDES), ...Object.values(WHY), END_VALUE,
];
/**
 * CODE'S NAMES THAT ARE NO WORDS (the plan thread, 27 Dec 2026, session 2): a sentence never writes one. DERIVED from the
 * lists of this file, never written by hand:
 *   lineCodes    every line's code of an examined family: T1 to T9, D1 to D8
 *   keysAndIds   every name of code's that holds a figure or a capital and no underscore: sma20, high20, low3,
 *                closeAgainst, stopSize, nextCheck, tf1, dv1 and the like
 * A name with an underscore is on neither list: any underscore at all is refused. A name that is an ordinary word is on
 * neither list, and passes: close, levels, target, stop, plan, cover, read, night, line, name, side, percent.
 */
export const CODE_NAMES = Object.freeze({
  lineCodes: Object.freeze(Object.values(CODES).flatMap((lines) => Object.keys(lines))),
  keysAndIds: Object.freeze([...new Set(NAMES_OF_CODE)].filter((name) => !name.includes('_') && /[\p{N}\p{Lu}]/u.test(name))),
});

// ── what is not the archetype's own ─────────────────────────────────────────

/**
 * THE FORMS THAT CALL THE PLAYER'S PLANS, THE STOCK'S SECTOR OR ONE OF THE STOCK'S NUMBERS THE ARCHETYPE'S OWN, closed lists
 * (the plan thread, 28 and 29 Dec 2026). In any case:
 *   plans, sector   one word of `owner`, then none or some of `between` and no other word, then one word of `plans` or of
 *                   `sector`
 *   numbers         one word of `owner`, then none or some of `numbersBetween` or any figure ("20", "$97.55") and no other
 *                   word, then one word of `numbers`. IT PASSES when one word of `itsOwn`, the archetype's own, comes right
 *                   after that: "my price target", "my volume floor"
 * What is said without "my" or "our" is on no list and passes: that is left to the exam.
 */
export const NOT_ITS_OWN = Object.freeze({
  owner: Object.freeze(['my', 'our']),
  between: Object.freeze(['own', 'other', 'followed', 'existing', 'current']),
  plans: Object.freeze(['plan', 'plans', 'plan\'s', 'plans\'']),
  sector: Object.freeze(['sector', 'sectors', 'sector\'s']),
  numbersBetween: Object.freeze([
    'own', 'other', 'followed', 'existing', 'current', 'last', 'latest', 'previous', 'prior', 'recent', 'closing', 'moving', 'simple', 'rising', 'falling', 'flat', 'lowest', 'highest',
    'short', 'long', 'shorter', 'longer', 'slow', 'fast', 'daily', 'nightly', 'usual', 'breakout', 'day', 'days', 'session', 'sessions', 'three', 'five', 'ten', 'twenty', 'fifty',
  ]),
  numbers: Object.freeze([
    'close', 'closes', 'close\'s', 'price', 'prices', 'price\'s', 'average', 'averages', 'average\'s', 'high', 'highs', 'high\'s', 'low', 'lows', 'low\'s',
    'volume', 'volumes', 'volume\'s', 'move', 'moves', 'move\'s',
  ]),
  itsOwn: Object.freeze(['limit', 'rule', 'floor', 'bar', 'stop', 'target', 'setup', 'check', 'minimum', 'need', 'needs', 'test']),
});

// ── a conclusion of the model's own ─────────────────────────────────────────

/**
 * THE FAMILIES WHOSE SENTENCES ARE READ FOR A CONCLUSION OF THE MODEL'S OWN (check 13), a closed list of its own (the plan
 * thread, 30 Dec 2026): the Trend Follower alone. For any other family the check is not run at all. The words it looks for are
 * words.js CONCLUSION_WORDS.
 */
export const CONCLUSION_FAMILIES = Object.freeze([TF1_FAMILY]);

// ── why a sentence is not shown ─────────────────────────────────────────────

/**
 * The reasons a sentence is refused and, for each, its categories: closed lists, counted by category. They are the first
 * look's section I, with `stray_tail` beside them: what stands after a sentence's end and is not the answer's own ending.
 * Session 2 (the plan thread, 27 Dec 2026) added `weekday_alone` to the date reason, and the reason `code_name`. The
 * change of 28 Dec 2026 added the reason `not_its_own`, and the change of 29 Dec 2026 its category `numbers`. The change of
 * 30 Dec 2026 added the reason `own_conclusion`: `follows`, a word that says what the facts lead to, what they say or what
 * they come from, and `judges`, a word that says how much a number is or how the archetype finds it.
 */
export const REFUSED = Object.freeze({
  no_answer: Object.freeze(['deadline', 'model_error', 'model_refusal', 'output_cut_off', 'unparseable_output']),
  answer_differs: Object.freeze(['other']),
  reason_differs: Object.freeze(['other']),
  not_known_differs: Object.freeze(['missed', 'added', 'both']),
  no_sentence: Object.freeze(['other']),
  invisible_character: Object.freeze(['line_break', 'tab', 'other']),
  stray_tail: Object.freeze(['other']),
  more_than_one_sentence: Object.freeze(['after_abbreviation', 'other']),
  too_long: Object.freeze(['words', 'characters', 'both']),
  banned_word: Object.freeze(['action', 'likelihood', 'holding']),
  number_not_in_packet: Object.freeze(['rounded', 'in_words', 'other']),
  date_not_in_packet: Object.freeze(['relative_word', 'wrong_weekday', 'weekday_alone', 'other']),
  code_name: Object.freeze(['underscore', 'backtick', 'line_code', 'key_or_id']),
  not_its_own: Object.freeze(['plans', 'sector', 'numbers']),
  own_conclusion: Object.freeze(['follows', 'judges']),
});
/**
 * What is noted and NOT refused: the answer's own ending stood after the sentence and was dropped before any check
 * (the plan thread, 27 Dec 2026). Counted under its own reason, by what was dropped:
 *   closers                   closing marks, with or without spaces between them
 *   backticks                 the same with a backtick among them
 *   line_break_then_closers   a line break first, then marks
 *   white_space               a tab or a line break after the sentence's end, and no mark at all
 */
export const TAIL_DROPPED = 'tail_dropped';
export const DROPPED = Object.freeze(['closers', 'backticks', 'line_break_then_closers', 'white_space']);

/** One refusal: its reason and one category of that reason's list. Anything else is a fault of this folder's own code. */
export function refusedOf(reason, category) {
  if (!Object.hasOwn(REFUSED, reason) || !REFUSED[reason].includes(category)) throw new Error(`archetypeSentence: ${String(reason)}/${String(category)} is no reason on the list`);
  return Object.freeze({ code: reason, category });
}

export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const hasText = (v) => typeof v === 'string' && v.length > 0;
/** A calendar day written YYYY-MM-DD. Whether it is a day of the calendar is the day format's to say. */
export const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A copy frozen all the way down: a packet is data, and nothing changes one. */
export function frozen(v) {
  if (Array.isArray(v)) return Object.freeze(v.map(frozen));
  if (isObject(v)) return Object.freeze(Object.fromEntries(Object.entries(v).map(([k, x]) => [k, frozen(x)])));
  return v;
}
