// api/_utils/sharedResearch/copy.js
//
// Shared Research — THE SERVER'S PLAYER-FACING LINES (spec §6.1, §6.12 control 4).
// Every message the route answers a refusal or a failure with. Guarded like hub
// copy (copy.guard.test.js: the hub's banned list, plus "Shadow", "confidence"
// and "%"). The pause line is the spec's own, word for word. Data only, with one import: the plan file's five refusal
// lines (beta task 2.1) are read from ideaPlans/model.js PLAN_REFUSAL_LINES, so that no line is written twice. That
// import brings model.js's own graph with it (form.js and, through it, the server's flag modules); every one of those
// was already loaded by the shared-research route, this module's one production importer (through gate.js), and none
// reaches a client bundle.

import { PLAN_REFUSAL_LINES } from '../ideaPlans/model.js';

export const SR_SERVER_COPY = Object.freeze({
  disabled: 'Shared Research is not available yet.',
  invalid_entry: 'That starting point could not be read. Pick a story or type your own words.',
  item_kind_unsupported: 'That kind of starting point is not supported.',
  item_not_found: 'That story or drop is no longer available.',
  invalid_question: 'A question is 1 to 500 characters.',
  invalid_observation: 'Your words are 1 to 500 characters.',
  invalid_direction: 'A direction is 1 to 500 characters.',
  invalid_request: 'That request could not be read. Try again.',
  session_not_found: 'That investigation could not be found.',
  session_not_open: 'That investigation is no longer open.',
  step_in_flight: 'A step is already running for this investigation.',
  budget_spent: 'This investigation has used all of its steps. Reading, saving an idea and closing still work.',
  daily_limit: 'You have opened today\'s investigations. You can open another tomorrow.',
  framing_limit: 'You have framed today\'s questions. You can frame another tomorrow, or start from a story.',
  budget_paused: 'Research steps are paused for today — the daily research budget is used. Your investigation is kept; reading, saving an idea and closing still work.',
  step_limit: "You have used today's research steps. You can take another tomorrow; reading, saving an idea and closing still work.",
  findings_full: 'This investigation holds all the findings it can. Save what it found as an idea, or close it.',
  prompt_too_large: 'This investigation holds more than one step can read. Close it, or save what it found as an idea.',
  invalid_target: 'That connection is not one this investigation holds now.',
  invalid_adoption: 'That idea could not be saved. Nothing was created.',
  unsupported_assertion: 'The idea states a number none of its evidence holds. Edit it to match the evidence.',
  names_not_supported: 'The idea must name exactly the companies you picked.',
  preview_stale: 'The investigation changed since you opened the preview. Check the new draft and save again.',
  no_valid_tickers: 'None of the picked companies can be saved to a list.',
  rate_limited: 'Too many requests in the last minute. Wait a moment and try again.',
  attribution_unavailable: 'Your agent could not be found, so nothing was started. Try again.',
  step_failed: 'That step did not complete, and nothing was added. Try again.',
  frame_failed: 'That question could not be framed. Try again, or edit your words.',
  server_error: 'Something went wrong with the research. Try again.',
  // the thesis builder (Amendment B §B4)
  invalid_intent: 'That choice is not open for this investigation right now.',
  card_stale: 'The thesis changed since you last saw it. Check the card and choose again.',
  not_ready: 'The thesis is not ready to save yet. Set the names, the why, what would prove it wrong and the time frame.',
  invalid_card: 'That change could not be made to the thesis. Nothing was changed.',
  // the five questions (Amendment C N-11): the player's edit of the investigation's question
  invalid_working_question: 'A question is 1 to 140 characters.',
  // the plan file (beta task 2.1): plan_no_choice, plan_not_finished, plan_limit, plan_stale, plan_not_found
  ...PLAN_REFUSAL_LINES,
  // the player's monthly ledger (beta task 2.3, the founder's ruling 6 on Phase 0; quoted in session 2's go, item 3; then
  // replaced, word for word, by the founder's answer 2 of 17 Dec 2026: saving an idea is refused on every form these
  // lines can reach). Neither carries a figure. month_limit: no room in the month for the step's maximum;
  // research_paused: the master switch is stopped (or unreadable), or the ledger refused for a fault on our side
  // (formSpend.js formSpendRefusalOf)
  month_limit: "This month's research steps are used. I can take the next step from the first day of next month; your form is kept as it is, and you can still open it or close it.",
  research_paused: "I can't take research steps right now. Your form is kept as it is, and you can still open it or close it.",
  // the research form's own ceiling (beta task 2.3, session 2; the founder's answer 1 of 17 Dec 2026, word for word):
  // thrown only by the form's step whose request is over its ceiling. prompt_too_large above stays the older steps' line
  form_step_too_large: 'This step had more to read than a step can take, so it stopped before giving an answer. You can close this form.',
  // invited players (beta task 2.4, ruling R6): a form or plan request before the player accepted the notice's current
  // version (invitedPlayers/notice.js). Written by the build, not by the founder: listed in the build record for a check
  notice_needed: 'Before you start, read the note on what we keep and choose "I understand".',
});

/** The line for a code; the generic line for one not listed. */
export const copyFor = (code) => (Object.hasOwn(SR_SERVER_COPY, code) ? SR_SERVER_COPY[code] : SR_SERVER_COPY.server_error);

/**
 * The research FORM's own lines for three refusals of its step (beta task 2.4; the go of 18 Dec 2026, item 6, word for
 * word). The older lines above say "saving an idea" still works, which is false on a form, so when a form's step is
 * refused with one of these codes, for every player, the answer keeps the code and its status and gives this line. The
 * older steps (ledger, builder) keep the lines above byte for byte. Each code reaches a form's step: step_limit and
 * budget_paused are beginStep's day limits (store.js), and budget_spent is its admission once a form has taken all of
 * its steps (session.js stepAdmissionOf, before the form's own `form_done`).
 */
export const SR_FORM_STEP_COPY = Object.freeze({
  step_limit: 'You have used today\'s research steps. You can take another tomorrow; your form is kept as it is, and you can still open it or close it.',
  budget_paused: 'Research steps are paused for today because the daily research budget is used. Your form is kept as it is, and you can still open it or close it.',
  budget_spent: 'This form has used all of its steps. You can still open it or close it.',
});

/** The line for a refusal of the form's step: the form's own line for the three codes above, else copyFor's. */
export const formStepCopyFor = (code) => (Object.hasOwn(SR_FORM_STEP_COPY, code) ? SR_FORM_STEP_COPY[code] : copyFor(code));
