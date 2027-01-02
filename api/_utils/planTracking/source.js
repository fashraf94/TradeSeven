// api/_utils/planTracking/source.js
//
// "Feel alive", part B, page 1 (the tracked numbers of a followed plan) — THE ONE DOOR TO WHAT THIS FOLDER USES from
// outside it, so each other task's import guard names this one file for the tracked numbers. All of it is called as it is:
// nothing is copied and nothing there is changed.
//
// WHO TAKES WHAT. The folder's pure files (calendar.js, defaults.js, model.js, inputs.js) take only constants and pure
// functions from here. The functions that take a database are for reader.js alone, and every one of them reads: nothing
// here can write. The folder's own guard, planTrackingImportGuard.test.js, holds each file's names, name by name.

// ── the calendar of record ───────────────────────────────────────────────────
// a market day's open and close as exact times. Pure: no clock is read. The file is pinned by a hash and is not edited
export { getSessionForDate } from '../../../src/utils/marketCalendar.js';

// ── the update panel's door (task 3.3): the nightly prices and the days ──────
// a symbol's stored bars and splits; a history as the facts read it; a night's split answer for a symbol; the nights'
// answers; the latest night a job has decided; the Eastern day of a moment; and whether the check on a followed plan
// runs at all (while it does not, no plan has a health by night)
export { etDateOf, historyOf, latestNightOf, planCheckFlagOn, readBars, readNightAnswers, splitAnswerAt } from '../planUpdates/source.js';

// ── the plan page's picture (pilot build S3) ─────────────────────────────────
// the corporate actions no reader may take on trust, and the stored exact splits between two days, as its door passes them
export { exactSplitsIn, notTrustedIn } from '../planPicture/source.js';
// what the pattern scan keeps of one stock in one family, handed on as the scan's read door answers it
export { readKeptCases } from '../planPicture/reader.js';

// ── the plan's row (plans from a direction) ──────────────────────────────────
// a calendar day some months later, and the three months of a "Follow until" day with no date of its own. Imported, not
// edited: row.js is pinned by a hash
export { SPAN_MEDIUM_MONTHS, monthsAfter } from '../directionPlans/row.js';
