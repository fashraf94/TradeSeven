// api/_utils/planUpdates/lines.js
//
// Beta task 3.3, the update panel — THE LINES THIS FOLDER WRITES, in one file. There are five, and they are the event
// record's: the one-sentence summary each of the panel's entries carries (ideaEvents/model.js `player_marked` and
// `update_answered`; an entry needs a summary, and a player may be shown it one day, through the record's own reader).
// Every other word of the panel is the screens' (the hub's copy, session 3). Pure; nothing here decides anything.
//
// APPROVED, all five as written, by the founder on December 28, 2026. No route shows an event's summary to a player
// today, and no entry of these kinds can be written while the plan check is off (there is no update to answer). The
// folder's guard (planUpdatesImportGuard.test.js) holds LINES_STATUS beside the check's switch: the check cannot be on
// while this says 'draft'. A line that changes is a draft again until the founder approves it: set LINES_STATUS back to
// 'draft' in the same edit.

/** 'approved' for the five lines as they stand below, 'draft' while one of them waits for the founder (model.js LINES_STATUSES). */
export const LINES_STATUS = 'approved';

/** The mark's line, by the mark. */
export const MARK_LINES = Object.freeze({
  useful: 'You marked this update useful.',
  not_useful: 'You marked this update not useful.',
});

/** The answer's line, by the answer. "At the next check", never "now" or "tonight" (the plan thread's answer 7). */
export const ANSWER_LINES = Object.freeze({
  keep: 'You chose to keep following.',
  check_again: 'You asked for another look at the next check.',
  stop: 'You stopped following after this update.',
});
