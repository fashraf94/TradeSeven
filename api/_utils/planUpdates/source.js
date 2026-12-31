// api/_utils/planUpdates/source.js
//
// Beta task 3.3, the update panel — THE ONE DOOR TO WHAT THIS FOLDER USES from outside it, so each other task's import
// guard names this one file for the panel. All of it is called as it is: nothing is copied and nothing there is changed.
//
// WHO TAKES WHAT. The folder's pure files (model.js, lines.js, since.js, panel.js) take only constants and pure functions
// from here. The functions that take a database are for reader.js (it reads) and store.js (it writes) alone. The
// folder's own guard, planUpdatesImportGuard.test.js, holds each file's names, name by name.
//
// ONE THING DOES NOT PASS THROUGH: the plan store's stop. The event record's census reads every call of a plan writer as
// a plain call beside its import, so store.js imports that one function itself (and says so there).

// ── the check (task 3.2) ─────────────────────────────────────────────────────
// whether checks run at all; the player's own updates (updates.js loads no wake, no check's record and no writer); and
// the check's own approved lines, for the standing line of a price test that cannot run
export { planCheckFlagOn } from '../planChecks/gate.js';
export { ownUpdateOf, playerUpdateRefOf, readPlayerUpdates, updateReadOf } from '../planChecks/updates.js';
export { codeLineOf as checkLineOf, percentWordsOf } from '../planChecks/lines.js';

// ── the wakes (task 3.1) ─────────────────────────────────────────────────────
// whether a player may ask for another check; the request's one write (its own limits stand); and the calendar of record:
// the latest night a job has decided, a night's close as an exact time (null for a day the market is closed), and the
// market day a number of them ahead
export { planWakeFlagOn } from '../planWakes/gate.js';
export { CHECK_REQUEST_OFF, requestCheck } from '../planWakes/requestStore.js';
export { latestNightOf, nightCloseIsoOf, sessionAheadOf } from '../planWakes/model.js';

// ── the nightly prices (task 5.1) ────────────────────────────────────────────
// a symbol's stored bars and splits; a history as the facts read it; the sessions back from a night; a night's split
// answer for a symbol, by the check's own rule; the stock's sector fund; and the nights' split answers
export { readBars } from '../dailyBars/reader.js';
export { historyOf, sectorFundFactOf, sessionsBack, splitAnswerAt } from '../dailyBars/facts.js';
export { readNightAnswers } from '../dailyBars/factsRun.js';
// the version of the list a stock's sector fund is looked up in: a plan keeps it beside the fund from the moment it is
// followed (the plan thread's page of 31 Dec 2026, part 2). It comes as the setup scan's own door to the nightly prices
// passes it on, the same constant and no copy: the research list's boundary test names every file that names the list's
// module, and this door is not one of them (ruling 2 of that day, its second way).
export { LIST_VERSION } from '../setupScan/source.js';

// ── the archetype's read of a plan's stock (task 6.5), and the picture's switch ──
// the read, its cut for a player, its answers and the two reasons a player has no pattern; "Play the pattern" has a
// way in only while the plan page's picture is on
export { readArchetypeRead as readScanOf } from '../archetypeRead/reader.js';
export { playerViewOf as scanViewOf } from '../archetypeRead/view.js';
export { ANSWERS as SCAN_ANSWERS, NO_FAMILY_WHY, STATES as SCAN_READ_STATES } from '../archetypeRead/model.js';
// the pattern family of an archetype, or none: a plan keeps the family of the archetype it was followed with (the same
// page, part 2; ruling 3: as it is exported today, through this door)
export { familyOfArchetype } from '../archetypeRead/families.js';
export { planPictureIsOn as pictureIsOn } from '../planPicture/mode.js';
// how many of the pattern's steps hold on the night of that read, and whether its replay has an answer (Part E of monitoring
// in tabs): pure, and it draws nothing
export { stepsHeldOf } from '../planPicture/held.js';

// ── the plan's calendar (monitoring in tabs, the server half, Part B) ────────
// the companies' report dates as the nightly job keeps them, and the big days of the economy
export { readReportDates } from '../companyReports/reader.js';
export { getMacroEventsInWindow } from '../macroCalendar.js';

// ── the sources, the level and the company (monitoring in tabs, the server half, Part C) ──
// each finding's day comes from the searches the plan's research ran; a stock's industry from the game's own list, or from
// the wider research list, in the screener's own words
export { searchedUrlsOf as resultDaysOf } from '../sharedResearch/form.js';
export { STOCK_INDUSTRIES } from '../rankingConfig.js';
export { researchIndustryOf as listIndustryOf } from '../researchUniverse.js';

// ── the plan (task 2.1), its two parts and the board's day words ─────────────
export { isOwnedPlan, planRefOf, readPlan } from '../ideaPlans/store.js';
export { countedSourcesOf, linkOf, premiseOf } from '../directionPlans/evidence.js';
export { ROW } from '../directionPlans/lines.js';
// a check day that has passed is never sent (the onboarding guide's groundwork, 24 Dec 2026): the board row's own rule
// for a day to come (today is still said), and a plan answered whole as its page is sent it, cut on a copy
export { ahead as dayAheadOf } from '../directionPlans/row.js';
export { pagePlanOf } from '../directionPlans/pageCheckDay.js';

// ── the event record (task 2.2) ──────────────────────────────────────────────
// an entry's id, the three builders the panel's answers use, and the record's one write inside a transaction
export { eventIdOf, planStoppedEventOf, updateAnsweredEventOf, updateMarkedEventOf } from '../ideaEvents/model.js';
export { appendEventsIn, eventGapPatchOf, eventRefOf } from '../ideaEvents/store.js';

// ── the research route's own: a refusal, the Eastern day, a host id, a form session ──
export { etDateOf, isOwnedSession, refuse } from '../sharedResearch/session.js';
export { readInvestigation, sessionRefOf } from '../sharedResearch/store.js';
export { isHostId } from '../researchRecords/model.js';
