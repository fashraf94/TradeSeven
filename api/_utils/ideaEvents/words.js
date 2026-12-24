// api/_utils/ideaEvents/words.js
//
// THE EVENT RECORD'S FIXED LINES (beta task 2.2, session 1; the founder approved them in the Phase 0 rulings of 16 Dec
// 2026, ruling Q-H: twenty as written, the "first candidate" line reworded; session 2 adds the failed read's line, which
// the founder approved word for word in the rulings of 17 Dec 2026, ruling 1). Each entry's one-line `summary` is one of
// these, or one of the three lines the form and the plan file already write, which model.js calls and never copies:
// form.js NOT_RESEARCHED, ideaPlans/words.js startedLineOf and stoppedLineOf.
//
// Code fills only `{label}`: a stock's label as the form shows it (form.js labelOf, "Deere & Company (DE)"). A line that
// would run past SUMMARY_MAX with its label takes the stock's symbol instead (model.js summaryWithLabelOf). No line holds
// a number, a cost, a score, a price or a promise, or says the research is right. Each line's own words pass the form's
// honesty rules (form.js wordsFailOf), its relative-date rule (formWords.js FORM_RELATIVE_DATE) and the server copy's
// banned list (copy.guard.test.js) — words.test.js reads each of them from its own source, with two labels filled in.
// The label is the stock's own name, which the form already shows, and is not checked here: a few research-list names
// trip those patterns themselves (a company named for a weekday; two whose names hold a banned word stem), so a line
// with such a label would too (review EVR-D6). The game list's labels trip none.
//
// The kinds a later stage writes (model.js RESERVED_EVENT_KINDS) have NO line here: their words are written by that
// stage (ruling Q-H). The Phase 0 drafts for them are kept in the build record only, so no draft can reach a player.
// The nightly check's two kinds (`check_ran`, `known_entry_added`, opened by beta task 3.2) have theirs in the check's
// own lines file, planChecks/lines.js (CHECK_RAN_LINE, KNOWN_ENTRY_ADDED_LINE), approved 22 Dec 2026: none is here.
// The update panel's two kinds (`player_marked`, `update_answered`, beta task 3.3) have theirs in the panel's own lines
// file, planUpdates/lines.js: none is here.
//
// Pure: no clock, no store, no network.

/** The longest summary an entry holds (build prompt section 3). */
export const SUMMARY_MAX = 160;

/** form_opened */
export const OPENED_WORDS_LINE = 'You opened research on an idea in your own words.';
export const openedTickerLineOf = ({ label }) => `You opened research on ${label}.`;

/** read_ran, by the route the read decided (the `none` route's line is form.js NOT_RESEARCHED, called by model.js) */
export const READ_IDEA_LINE = 'Your words were read as an idea, so the research looks for who gets paid.';
export const READ_DIRECTION_LINE = 'Your words were read as an area, so the research looks for companies selling into it.';
export const readOneCompanyLineOf = ({ label }) => `Your words were read as one company, ${label}, so the research is on it.`;
/** read_ran, a read that failed or made no call (session 2, ruling 1): written by code, in place of the route's line */
export const READ_FAILED_LINE = 'The read of your words did not finish, so the research treats them as an idea.';

/** step_ran, by the step's kind; a failed step has its own line, whatever its kind */
export const STEP_FIND_LINE = 'The research looked for the companies paid in this idea.';
export const STEP_AREA_LINE = 'The research looked for companies selling into this area.';
export const STEP_LINK_LINE = 'The research looked for sources that link the companies to this idea.';
export const stepFillLineOf = ({ label }) => `The research looked for sources on ${label} to fill in its parts.`;
export const stepRetryLineOf = ({ label }) => `The research tried once more, with no search, to fill the parts still open on ${label}.`;
export const STEP_FAILED_LINE = 'A research step did not finish, so nothing it found was kept.';

/** stock_chosen, by how the form's choice was made (its `by`, and `fromContext` for a player's pick) */
export const chosenByPlayerLineOf = ({ label }) => `You chose ${label}.`;
export const chosenFromContextLineOf = ({ label }) => `You chose ${label} from the other names the research found.`;
/** The player asked for the research's first candidate (chooseIn, `choice.agent === true`): the player chooses (Q-H). */
export const chosenFirstCandidateLineOf = ({ label }) => `You went with the research's first candidate, ${label}.`;
export const chosenByTickerLineOf = ({ label }) => `You chose ${label} by its ticker.`;
export const chosenBySentenceLineOf = ({ label }) => `Your words named ${label}, so it is the chosen stock.`;

/** form_ended, by how the form ended (ruling Q-A: "stopped" is the two early ends after failed steps) */
export const endedCompleteLineOf = ({ label }) => `The research on ${label} is complete.`;
export const endedIncompleteLineOf = ({ label }) => `The research on ${label} ended with one of its parts missing.`;
export const ENDED_NOTHING_RESEARCHED_LINE = 'The research ended with nothing researched.';
export const ENDED_STEPS_FAILED_LINE = 'The research ended early because its steps failed.';
export const ENDED_SEARCHES_SPENT_LINE = 'The research ended early because failed steps used up its searches.';
