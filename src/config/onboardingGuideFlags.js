// src/config/onboardingGuideFlags.js
//
// The onboarding guide's own switch ("a guided first plan"; the go of Dec 24, 2026): five steps over the Plans tab, from the player's two
// agents to the first plan they follow. A module of its own so that what the guide draws, reads and keeps folds out of the build while it
// is off: every place that reaches the guide asks this one literal.
//
// OFF BY DESIGN, and THE LAST SWITCH TO GO ON. The guide's lines are true only once these are on, in this order:
//   1. the notice with a real contact address (api/_utils/invitedPlayers/noticeContact.js);
//   2. the Plans tab (SHARED_RESEARCH_FORM_MODE, src/config/sharedResearchFlags.js);
//   3. the night's wake and check (PLAN_WAKE_ENABLED, PLAN_CHECK_ENABLED), with the update panel that shows a check;
//   4. the chart (the picture's mode, on the server).
// With the switch on and the Plans tab off nobody sees anything: the guide is drawn only on that tab, and only for a player who is asked
// for the notice.

/** Pinned by: src/config/onboardingGuideFlags.test.js (off), src/config/flagPinGuard.test.js (off by design). */
export const ONBOARDING_GUIDE_ENABLED = false;
