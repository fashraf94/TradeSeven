// api/_utils/planTracking/constants.js
//
// "Feel alive", part B, page 1 — THE TRACKED NUMBERS OF A FOLLOWED PLAN: the ids and the two amounts. Everything here
// is a code of ours; no word a player reads is written in this folder (the screens are page 2).
//
// TRACKED, NEVER TRADED. A pretend 100 is followed on paper: no money, no book, no paper position, nothing stored.

/** The version of the rules below, sent with every result. Any change to a rule of model.js or defaults.js moves it. */
export const TRACKING_VERSION = 'plan-tracking/1';

/** The pretend amount every line begins with, and the starter's part of it (Astra's rule 1: 25 of 100). */
export const PRETEND = 100;
export const STARTER = 25;

/** Where a followed plan's tracked numbers stand. Ids, each sent with its days (model.js runningStateOf and endedStateOf). */
export const STATES = Object.freeze({
  waitingFirstOpen: 'waiting_first_open',
  starterOnly: 'starter_only',
  starterOnlyNoFamily: 'starter_only_no_family',
  entryCheckPending: 'entry_check_pending',
  entryCheckNotPassed: 'entry_check_not_passed',
  fullPosition: 'full_position',
  backAfterStop: 'back_to_starter_after_stop',
  backAfterTen: 'back_after_ten_sessions',
  waitingLastOpen: 'waiting_last_open',
  endedByPlayer: 'ended_by_player',
  endedByCode: 'ended_by_code',
  endedOnFollowUntil: 'ended_on_follow_until',
  endedBeforeAnyOpen: 'ended_before_any_open',
  notTracked: 'not_tracked',
  notAddingWhileStrained: 'not_adding_while_strained',
});

/**
 * Why a pattern that was found added nothing. The first four are read off the stored case and never worked out again;
 * the rest are this model's own rules about the plan (the night, the plan's health, its end, one at a time, a line that
 * had already stopped) and the case whose entry check is not in yet.
 *
 * WHERE TWO REASONS ARE TRUE, ONE ID IS SENT, in this order: covered by an earlier case; never followed on its own
 * night; an entry after the plan's end (what the entry check said at an open after the end is ignored); what the scan
 * decided at the entry's open (the check not passed, the price not judged); then the plan's own rules: the night
 * finished late, the plan strained; then the check still out; and last, at the entry's open, an addition still held or
 * a line that had stopped.
 */
export const NO_ADD = Object.freeze({
  entryCheckNotPassed: 'entry_check_not_passed',
  neverFollowed: 'never_followed',
  covered: 'covered_by_earlier_case',
  notJudged: 'entry_not_judged',
  nightLate: 'night_finished_late',
  strained: 'plan_strained',
  afterTheEnd: 'after_the_end',
  held: 'addition_held',
  pending: 'entry_check_pending',
  lineStopped: 'plan_line_stopped',
});

/** What happened, in order. */
export const EVENTS = Object.freeze({
  starterBuy: 'starter_buy',
  additionBuy: 'addition_buy',
  additionSale: 'addition_sale',
  scheduledSale: 'scheduled_sale',
  lastSale: 'last_sale',
});

/** Why an addition was sold: a close strictly under the pattern's stop, or its tenth session. */
export const SALE_REASONS = Object.freeze({ stop: 'pattern_stop', tenSessions: 'ten_sessions' });

/** What ended the tracking: the player's stop, an ending by code, or the end of the "Follow until" day. */
export const ENDS = Object.freeze({ player: 'player', code: 'code', until: 'follow_until' });

/**
 * Why a line has no result. The first five are the prices' (a day's raw price cannot be compared with the day before, or
 * is not there); the rest are the line's own. Three of them are late data, which the next night may bring: the cases not
 * in, an entry check not in, and a held addition's ending not in though its own sale day has come.
 */
export const LINE_WHY = Object.freeze({
  noPrice: 'no_price',
  notTrusted: 'not_trusted',
  split: 'split',
  splitUnverified: 'split_unverified',
  splitsUnknown: 'splits_unknown',
  fundNotKept: 'no_fund_kept',
  casesNotIn: 'cases_not_in',
  entryCheckPending: 'entry_check_pending',
  additionBroken: 'addition_broken',
  additionEndingNotIn: 'addition_ending_not_in',
});

/** Why a plan is not tracked at all. */
export const NOT_TRACKED_WHY = Object.freeze({
  noFollowFacts: 'no_follow_facts',
  noFollowMoment: 'no_follow_moment',
  noStock: 'no_stock',
  calendarMissing: 'calendar_missing',
});
