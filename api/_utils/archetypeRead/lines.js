// api/_utils/archetypeRead/lines.js
//
// Beta task 6.5 — EVERY LINE THE ARCHETYPE SAYS ABOUT A STOCK, and nothing else (the build prompt of 22 Dec 2026, rule 5).
// The words are the founder's lines file, "The archetype's read in the pilot: fixed lines for the Trend Follower and the
// Diversifier, v1" (22 Dec 2026; Part 2 the same evening; sections 12 to 14 through 23 Dec), letter for letter. Its copy
// in docs/ is the copy of record. This file is data: it imports nothing, decides nothing and names no rule, so a wording
// change is one edit here and one there, together, and touches no rule and no rule version.
//
//   PART 1   the read's lines, by code (READ_LINES), with the answers' words, the labels and the placeholders' formats.
//            families.js picks a code from a stored row; read.js fills the placeholders from the row's own numbers.
//   PART 2   the step lines of "Play the pattern" (PLAY_THE_PATTERN), sections 7 to 12 and 14 to 16 of the lines file. The
//            plan page's read (api/_utils/planPicture/) builds the steps and is the only user of these texts. A test holds that.
//
// VERSION 2 (approved by the founder as written, 23 Dec 2026): T9, D8 and the words N3's {why} takes are in the lines file;
// D4 and D5 say "at or under", which is the rule; two lines for the plan's page are added. NOT_APPROVED_YET is empty.
// VERSION 3 (approved by the founder the same evening; section 15): a line says the day it speaks of, "Mon Dec 21", and no
// longer "today", "yesterday" or "tonight"; the two steps that waited for words have them; the second pattern is a sentence
// of its own on the plan's page; and the four lines of the stop's and the target's tiles (TILE_LINES). Only day words change
// in the read's lines.
// VERSION 4 (approved by the founder as written, 27 Dec 2026; section 16): the Contrarian's lines and steps, in the same dated
// form, and two titles and one label in new words. All of them are in VERSION_4 below and nowhere else here.
// VERSION 5 (approved by the founder as written, 27 Dec 2026; section 17): B1 says how far the close is above the floor, and R1, R2
// and R9 say the trend the stock is in. All of them are in VERSION_5 below and nowhere else here.

/** The lines' version. A wording change raises it; no rule version moves with it. */
export const LINES_VERSION = 'archetype-read-lines/5';

// ── Version 4's words ───────────────────────────────────────────────────────

/**
 * VERSION 4'S WORDS, together in this one place (the build prompt of 27 Dec 2026, rule 2). The founder approved them as written
 * the same day, on the build's local page. The rest of this file takes each from here and writes none again, so a changed word
 * is one edit here and one in section 16 of the copy of record (the label stands in its section 1 and Part 2's rules too), and
 * no other line a player reads. Three tests' pins move with it: lines.test.js spells the block, linesFile.test.js holds the
 * copy's bytes, and the plan page's example answers are written again (planPicture/planPageAnswers.test.js says how).
 * They come from "Lines for Flash: the Contrarian's pattern on a plan" (27 Dec 2026), letter for letter; the label is the
 * archetype thread's.
 */
export const VERSION_4 = Object.freeze({
  /** The second label of the Diversifier's and the Contrarian's reads. Before it: "No finished cases yet". */
  label: 'No results shown yet',
  /** Two patterns' titles, which carried our own card numbers. */
  titles: Object.freeze({
    first_close_above_average: 'Diversifier, Back Above Its Average',
    failed_breakdown_reclaim: 'Contrarian, Dip and Reclaim',
  }),
  /** The Contrarian's read: R its found lines, B its lines for nothing yet. */
  lines: Object.freeze({
    R1: 'Setup on {day}. It dipped under its 20-session floor ({floor}) to {low} and closed back above at {close}, on {volume_multiple} times its usual volume. The stop would sit at {stop} and the target at {target}.',
    R2: 'Setup on {day}. It dipped under its 20-session floor ({floor}) and closed back above at {close}, on {volume_multiple} times its usual volume. It already closed at or above its 20-day average ({average_20}), so there is no target.',
    // the setup is found and the row holds no levels at all
    R9: 'Setup on {day}. It dipped under its 20-session floor ({floor}) and closed back above at {close}, on {volume_multiple} times its usual volume. The numbers of {day} give no stop and target.',
    B1: 'Nothing yet. It closed at {close} on {day} and never dipped under its {floor} floor. I am looking for a dip under that floor that closes back above it on active volume.',
    B2: 'Nothing yet. It broke under its {floor} floor and closed at or under it at {close}. I do not act on a floor that is still broken.',
    B3: 'Nothing yet. It dipped under {floor} and closed back above, but on {volume_multiple} times its usual volume. My rule needs at least {volume_floor}.',
  }),
  /** The Contrarian's four steps of "Play the pattern". */
  steps: Object.freeze([
    Object.freeze({
      heading: 'It dipped under its floor',
      holds: 'On {day} its low was {low}, under its 20-session floor ({floor}).',
      not: 'Not on {day}. Its low was {low}, at or above its 20-session floor ({floor}).',
      from: '`undercut`',
    }),
    Object.freeze({
      heading: 'It closed back above',
      holds: 'It closed at {close}, above the floor ({floor}).',
      not: 'Not on {day}. It closed at {close}, at or under the floor ({floor}).',
      from: '`reclaim`',
    }),
    Object.freeze({
      heading: 'On active volume',
      holds: 'Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}.',
      not: 'Not on {day}. Volume was {volume_multiple} times its usual. My rule needs at least {volume_floor}.',
      from: '`volume_floor`',
    }),
    Object.freeze({
      heading: 'That sets the stop and the target',
      holds: 'Stop {stop}: just under that day\'s low. Target {target}: the 20-day average.',
      not: 'Not set.',
      from: 'levels',
    }),
  ]),
  /** Its last step with no target. */
  noTarget: 'Stop {stop}: just under that day\'s low. No target: it already closed at or above its 20-day average ({average_20}).',
});

// ── Version 5's words ───────────────────────────────────────────────────────

/**
 * VERSION 5'S WORDS, together in this one place (the plan thread's round of 27 Dec 2026, section 2). The founder approved them as
 * written the same day, on the build's local page. The rest of this file takes each from here and writes none again; section 17 of
 * the copy of record holds the same words. A changed word is one edit in each, and the tests' pins VERSION_4 names above move with
 * it. The words are the archetype thread's.
 *
 * They say what a stored row already holds: how near the floor a night with no dip closed, and the trend a setup was found in. A
 * line states the trend and concludes nothing from it. VERSION_4's B1 is the approved line this B1 stands in place of.
 */
export const VERSION_5 = Object.freeze({
  B1: 'Nothing yet. It closed at {close} on {day}, {gap}% above its {floor} floor, and never dipped under it. I am looking for a dip under that floor that closes back above it on active volume.',
  /** Two nights B1 says in other words, in place of a part of it: a close exactly at the floor, and one above it by less than a tenth of a percent. */
  gap: Object.freeze({
    inPlaceOf: '{gap}% above its {floor} floor',
    atTheFloor: 'at its {floor} floor',
    underATenth: 'less than 0.1% above its {floor} floor',
  }),
  /** How R1, R2 and R9 open, by the row's own word for the trend. With no such word they open as version 4 has them. */
  trend: Object.freeze({
    inPlaceOf: 'It dipped under',
    words: Object.freeze({
      uptrend: 'It is in an uptrend, dipped under',
      downtrend: 'It is in a downtrend, dipped under',
      no_trend: 'It is in no clear trend, dipped under',
    }),
  }),
});

// ── Part 1: the read ────────────────────────────────────────────────────────

/** The answers' own words (the lines file, section 1). "Not computed yet" has no word; its line is PLAY_THE_PATTERN.shared.noReadYet. */
export const ANSWER_WORDS = Object.freeze({
  found: 'Found',
  waiting: 'Waiting',
  nothing_yet: 'Nothing yet',
  not_judged: 'Not judged',
});

/** The labels (section 1): every read carries the first; the Diversifier's and the Contrarian's the second too (its words are section 16's). */
export const LABELS = Object.freeze({
  lookOnly: 'Look only',
  results: VERSION_4.label,
});

/**
 * The read's lines by code: T the Trend Follower's (section 2), D the Diversifier's (section 3), R and B the Contrarian's
 * (section 16, and section 17 for B1), N not judged (section 4).
 */
export const READ_LINES = Object.freeze({
  T1: 'Setup on {day}. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed back above at {close}. The stop would sit at {stop} and the target at {target}.',
  T2: 'Setup on {day}. It is in an uptrend and dipped to its 20-day average ({sma20}) in the last three sessions. It already closed at or above its 20-session high ({high20}), so there is no target.',
  T3: 'Setup on {day}: a breakout. It closed at {close}, at or above its 20-session high ({high20}), on {volume_multiple} times its usual volume. This pattern has no stop and target rule yet.',
  T4: 'Waiting. It is in an uptrend but has not come back to its 20-day average ({sma20}) in the last three sessions. I am looking for a dip to that average that closes back above it, or a close at or above {high20} on at least {volume_floor} times its usual volume.',
  T5: 'Waiting. It closed at {close}, at or above its 20-session high ({high20}), but on {volume_multiple} times its usual volume. A breakout needs at least {volume_floor}.',
  T6: 'Waiting. The pattern is there but the price is stretched: it closed at {close}, above my limit of {extension_limit}. I do not chase. I am waiting for it to come back under that.',
  T7: 'Nothing yet. It is not in an uptrend, and I only join one: price above its 20-day average ({sma20}), that above its 50-day ({sma50}), and the 50-day rising.',
  T8: 'Nothing yet. It is in a downtrend, and I only join strength.',
  // Pullback and Resume is found and the row holds no levels at all
  T9: 'Setup on {day}. It is in an uptrend, dipped to its 20-day average ({sma20}) in the last three sessions and closed back above at {close}. The numbers of {day} give no stop and target.',

  D1: 'Setup on {day}. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. The stop would sit at {stop} and the target at {target}.',
  D2: 'Setup on {day}. It closed back above its 50-day average ({sma50}) for the first time and has beaten its sector fund, but it already closed at or above its 20-session high ({high20}), so there is no target.',
  D3: 'The price setup was there on {day}, but your plans already cover {sector}. I add what is missing, so this one is not for me.',
  D4: 'Waiting. It closed at {close}, at or under its 50-day average ({sma50}), and it has beaten its sector fund over the last 20 sessions. I am looking for the first close back above that average.',
  D5: 'Nothing yet. It is at or under its 50-day average ({sma50}) and has lagged its sector fund over the last 20 sessions.',
  D6: 'Nothing yet. It is already above its 50-day average ({sma50}). My setup is the first close back above it, and that day has passed.',
  D7: 'Nothing yet. It closed back above its 50-day average ({sma50}) on {day}, but it has lagged its sector fund over the last 20 sessions.',
  // the setup is found, the sector is not covered, and the row holds no levels
  D8: 'Setup on {day}. It closed at {close}, back above its 50-day average ({sma50}) for the first time, and it has beaten its sector fund over the last 20 sessions. It would add {sector}, which your plans do not cover. The numbers of {day} give no stop and target.',

  ...VERSION_4.lines,
  B1: VERSION_5.B1,

  N1: 'Not judged. It has too little price history for this read.',
  N2: 'Not judged. A stock split falls inside the price window, so the numbers of {day} cannot be trusted.',
  N3: 'Not judged on {day}. A reading is missing: {why}.',
});

/** Section 2's last line: when both trend patterns hold on one night, this is added after these opening words of T1, T2 or T9. */
export const SAME_DAY_BREAKOUT = Object.freeze({ after: 'Setup on {day}', add: ' and a breakout on the same day' });

/** What stands in B1 in place of its gap, on the two nights the gap would print as nothing (section 17). */
export const FLOOR_GAP = VERSION_5.gap;
/** How R1, R2 and R9 open when the row knows the trend, by the evaluator's own word for it (section 17). */
export const TREND_OPENING = VERSION_5.trend;

/**
 * What N3's {why} says, by a fixed name: "a short plain reason from a fixed list" (section 5, which holds the list since
 * version 2), in the file's order.
 */
export const NOT_JUDGED_WHY = Object.freeze({
  a_session_price: 'a session\'s price',
  a_price_or_volume: 'a price or a volume inside the window',
  a_split_ratio: 'the ratio of a possible stock split',
  a_split_check: 'the split check for a session',
  the_sector_fund: 'its sector fund\'s prices',
  the_price_window: 'the price window',
  // the Diversifier's join could not read the sector of another followed plan (model.js COVER_NOT_KNOWN)
  another_plans_sector: 'the sector of another plan you follow',
});

/** What is here and not in the lines file, by code or name. Empty since version 2. */
export const NOT_APPROVED_YET = Object.freeze({ lines: Object.freeze([]), why: Object.freeze([]) });

/** How a placeholder's value is written (section 5, and section 11 for Part 2's). */
export const FORMATS = Object.freeze({
  price: 'a dollar sign and two decimals',
  times: 'a bare number with one decimal; the sentence supplies "times"',
  percent: 'a percent with a sign',
  day: 'a session\'s date as the page writes it, "Mon Dec 21"',
  size: 'a bare number with one decimal, or two when one would read 0.0; the line supplies the percent sign',
  cut_percent: 'a bare number with one decimal, cut and never rounded up; the line supplies the percent sign',
  name: 'the sector\'s display name',
  reason: 'a short plain reason from a fixed list',
});

/** Every placeholder of the lines file, and its format. */
export const PLACEHOLDER_FORMATS = Object.freeze({
  // Part 1 (section 5)
  close: 'price', sma20: 'price', sma50: 'price', high20: 'price', stop: 'price', target: 'price', extension_limit: 'price',
  volume_multiple: 'times', volume_floor: 'times',
  sector: 'name',
  why: 'reason',
  day: 'day', // the night the line speaks of
  gap: 'cut_percent', // section 17: how far the close is above the floor
  // Part 2 (section 11), and the Contrarian's three of section 16
  sma50_5ago: 'price', low3: 'price', low3_day: 'day', close_prev: 'price', sma50_prev: 'price',
  stock_move_20: 'percent', sector_move_20: 'percent',
  low: 'price', floor: 'price', average_20: 'price',
  prev_day: 'day', // the session before the night
  // the tiles' two (section 15)
  percent: 'size', number: 'times',
});

// ── the plan page's two tiles (section 15) ──

/**
 * Under the Target and the Stop tiles, and the one line beside them: how far each is from the night's close, and the one against
 * the other. Every number is the row's own stored level (api/_utils/planPicture/picture.js fills them, and is their only user).
 */
export const TILE_LINES = Object.freeze({
  target: '{percent}% above the close',
  stop: '{percent}% below the close',
  ratio: 'The target is {number} times as far as the stop.',
  // when the stored ratio is under 1
  closer: 'The target is closer than the stop.',
});

// ── Part 2: "Play the pattern", a fixed line for each step. ──

const TREND_IS_UP = Object.freeze({
  heading: 'The trend is up',
  holds: 'Its 20-day average ({sma20}) is above its 50-day average ({sma50}).',
  not: 'Not now. Its 20-day average ({sma20}) is at or under its 50-day ({sma50}).',
  from: '`regime_stack`, second pair',
});
const FIFTY_DAY_RISING = Object.freeze({
  heading: 'The 50-day is rising',
  holds: 'The 50-day average is {sma50}, up from {sma50_5ago} five sessions ago.',
  not: 'Not now. The 50-day average is {sma50}, against {sma50_5ago} five sessions ago.',
  from: '`slow_rising`',
});
const NOT_STRETCHED = Object.freeze({
  heading: 'It is not stretched',
  holds: 'The close ({close}) is at or under my limit of {extension_limit}.',
  not: 'Not yet. The close ({close}) is above my limit of {extension_limit}. I do not chase.',
  from: '`extension`',
});

export const PLAY_THE_PATTERN = Object.freeze({
  /** The lines every pattern shares (the three rules, section 12's two more), section 14's one and section 15's three. */
  shared: Object.freeze({
    afterAStepThatFails: 'Comes after the step before it.',
    notSet: 'Not set.',
    // for a sector step with no join behind it. The plan page's picture no longer says it (the plan thread, 23 Dec 2026):
    // the read makes the join for a finished form too, so the step is judged there as on a followed plan
    notKnownUntilFollowed: 'Not known until you follow this plan.',
    splitInWindow: 'Not available: a stock split falls inside the price window.',
    // section 14: a stock with no read yet
    noReadYet: 'No read yet for this stock.',
    // section 15: the last step of a found setup whose row holds no levels (T9, D8, R9); a sector step whose join could not read
    // another plan's sector; and a last step whose row was made by a levels rule these words were not written for
    notSetNoLevels: 'Not set. The numbers of {day} give no stop and target.',
    coverNotKnown: 'Not known for {day}. The sector of another plan you follow could not be read.',
    levelsRuleNotKnown: 'Not set. The stop and target cannot be shown for {day}.',
  }),
  /** Section 8: a found night with both trend patterns plays Pullback and Resume, with this sentence beside its steps. */
  sameDayBreakout: 'It also broke out on the same day.',
  /** The patterns, by the scan's own names for them, each step in the order it is shown. */
  patterns: Object.freeze({
    // section 7
    pullback_resume: Object.freeze({
      title: 'Trend Follower, Pullback and Resume',
      steps: Object.freeze([
        TREND_IS_UP,
        FIFTY_DAY_RISING,
        Object.freeze({
          heading: 'It dipped to its 20-day average',
          holds: 'On {low3_day} its low was {low3}, at or under the average ({sma20}).',
          not: 'Not yet. Its lowest low of the last three sessions is {low3}, above the average ({sma20}).',
          from: '`pullback_touch`',
        }),
        Object.freeze({
          heading: 'It closed back above',
          holds: 'It closed at {close}, above the average ({sma20}).',
          not: 'Not yet. It closed at {close}, at or under the average ({sma20}).',
          from: '`pullback_close`',
        }),
        NOT_STRETCHED,
        Object.freeze({
          heading: 'That sets the stop and the target',
          holds: 'Stop {stop}: just under the dip\'s low. Target {target}: the 20-session high.',
          not: 'Not set.',
          from: 'levels',
        }),
      ]),
      noTarget: 'Stop {stop}: just under the dip\'s low. No target: it already closed at or above its 20-session high ({high20}).',
    }),
    // section 8
    breakout: Object.freeze({
      title: 'Trend Follower, Breakout',
      steps: Object.freeze([
        TREND_IS_UP,
        FIFTY_DAY_RISING,
        Object.freeze({
          heading: 'It closed at a 20-session high',
          holds: 'It closed at {close}, at or above its 20-session high ({high20}).',
          not: 'Not yet. It closed at {close}, under its 20-session high ({high20}).',
          from: '`breakout_close`',
        }),
        Object.freeze({
          heading: 'On active volume',
          holds: 'Volume was {volume_multiple} times its usual. A breakout needs at least {volume_floor}.',
          not: 'Not yet. Volume was {volume_multiple} times its usual. A breakout needs at least {volume_floor}.',
          from: '`breakout_volume`',
        }),
        NOT_STRETCHED,
        Object.freeze({
          heading: 'Stop and target',
          holds: 'This pattern has no stop and target rule yet.',
          not: 'Not set.',
          from: 'none',
        }),
      ]),
      noTarget: null,
    }),
    // section 9; its title is section 16's
    first_close_above_average: Object.freeze({
      title: VERSION_4.titles.first_close_above_average,
      steps: Object.freeze([
        Object.freeze({
          heading: 'It was under its 50-day average',
          holds: 'On {prev_day} it closed at {close_prev}, at or under the average ({sma50_prev}).',
          not: 'Not now. On {prev_day} it closed at {close_prev}, already above the average ({sma50_prev}).',
          from: 'yesterday\'s close against yesterday\'s average',
        }),
        Object.freeze({
          heading: 'It beats its sector',
          holds: 'Over 20 sessions it moved {stock_move_20}. Its sector fund moved {sector_move_20}.',
          not: 'Not yet. Over 20 sessions it moved {stock_move_20}. Its sector fund moved {sector_move_20}.',
          from: 'strength against the sector fund',
        }),
        Object.freeze({
          heading: 'It closed back above',
          holds: 'On {day} it closed at {close}, above the average ({sma50}).',
          not: 'Not yet. On {day} it closed at {close}, at or under the average ({sma50}).',
          from: 'today\'s close against today\'s average',
        }),
        Object.freeze({
          heading: 'It adds a sector you do not cover',
          holds: 'Your plans do not cover {sector}.',
          not: 'Your plans already cover {sector}.',
          from: 'the join in task 6.5',
        }),
        Object.freeze({
          heading: 'That sets the stop and the target',
          holds: 'Stop {stop}: the average less one usual day\'s range. Target {target}: the 20-session high.',
          not: 'Not set.',
          from: 'levels',
        }),
      ]),
      noTarget: 'Stop {stop}: the average less one usual day\'s range. No target: it already closed at or above its 20-session high ({high20}).',
    }),
    // section 10: the Contrarian's. Every word of it is section 16's
    failed_breakdown_reclaim: Object.freeze({ title: VERSION_4.titles.failed_breakdown_reclaim, steps: VERSION_4.steps, noTarget: VERSION_4.noTarget }),
  }),
});
