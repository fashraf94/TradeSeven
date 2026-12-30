// src/config/sharedResearchFlags.js
//
// Shared Research "Work an idea" — the flag (spec of record
// docs/specs/20261109_SHARED_RESEARCH_B1_B2_BUILD_SPEC_V1_2.md §6.1, §6.2, §11).
// A flag-source module of its own, and NOT a line in featureFlags.js on purpose:
// App.jsx dynamically imports featureFlags (`await import('./config/featureFlags')`),
// so Rollup keeps that module's whole namespace in the entry chunk and any new
// export there changes the entry's bytes (the agentFormFlags.js /
// researchModalFlags.js precedent). It holds no `*_ENABLED` boolean, so the flag
// pin guard has nothing in it to scan; SHARED_RESEARCH_MODE is noted by name in
// the guard's DARK_BY_DESIGN block instead (the RESEARCH_MODAL_SHEET_MODE
// precedent).
//
// IMPORTS NOTHING: the server (api/_utils/sharedResearch/gate.js) imports this
// module under the BUILD_RULES §4 import rule, so it must stay Node-clean.

/** The walked states of SHARED_RESEARCH_MODE, in runway order. */
export const SHARED_RESEARCH_MODES = Object.freeze(['off', 'allowlist', 'on']);

/**
 * SHARED_RESEARCH_MODE — the Shared Research route (`/api/forge/shared-research`)
 * and, from B2, the sheet the hub opens.
 *
 * A STRING TRI-STATE ('off' | 'allowlist' | 'on'), resolved at CALL time by
 * sharedResearchMode() (api/_utils/sharedResearch/gate.js), which maps any value
 * outside SHARED_RESEARCH_MODES to 'off'. Never read at module scope.
 *
 *   'off'        every action and read answers 404 { error: 'disabled' } before
 *                auth and before any read; nothing is written, no model is called.
 *   'allowlist'  on only for an owner the cockpit's server-side allowlist admits
 *                (isCockpitOwnerAllowlisted, COCKPIT_ALLOWLIST_UIDS, read at call
 *                time) AND idea-record admission (hypothesisRecordsOnFor), since
 *                adoption writes idea records (spec D-4). Anyone else: the same 404.
 *   'on'         every verified uid idea-record admission admits.
 *
 * RUNWAY: 'off' shipped with B1 (dark). 'allowlist' (the founder and FT_QA) is
 * LIVE as of this PR (claude/shared-research-allowlist), its own one-line founder
 * PR after B1 (#1048), B2 (#1059) and the hub door (#1064) merged and the rules
 * and indexes were deployed to production (2026-11-15, from origin/main
 * 0b720acc); 'on' is another, after one clean allowlist week and the framework's
 * idea-record admission change (spec §11.3). Never a build PR; each step moves
 * the first row of sharedResearchFlags.test.js in the same commit (BUILD_RULES §2).
 * ROLLBACK: a kill switch: roll back one step at a time ('on' → 'allowlist' → 'off') by moving the literal and its pin together; every mode-off arm stays in the code until the cleanup PR, after 'on' has run in production.
 *
 * NOTHING THE AGENT SEES OR TRADES changes at any value: the route never writes
 * to an agent, a battle or a loadout; adoption writes a list and its first idea
 * version, and "Use it in my next game" is the existing ready and equip routes.
 */
// Pinned by: sharedResearchFlags.test.js (the pin and this value move together — BUILD_RULES §2).
export const SHARED_RESEARCH_MODE = 'allowlist';

/** The walked states of SHARED_RESEARCH_BUILDER_MODE. */
export const SHARED_RESEARCH_BUILDER_MODES = Object.freeze(['off', 'on']);

/**
 * SHARED_RESEARCH_BUILDER_MODE — the thesis builder (Amendment B,
 * docs/specs/20261116_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_B_THESIS_BUILDER.md §B2).
 * It decides only whether a NEW investigation opens as a thesis builder; who may
 * use Shared Research at all is still SHARED_RESEARCH_MODE above.
 *
 * A STRING ('off' | 'on'), resolved at CALL time by sharedResearchBuilderMode()
 * (api/_utils/sharedResearch/gate.js), which maps any other value — or a read
 * that throws — to 'off'. Never read at module scope.
 *
 *   'off'  every investigation opens as today's ledger: no stamp, the same
 *          intents, answers and work view (§B10 S-B2).
 *   'on'   an investigation opened now is stamped `shape: 'builder'` and takes
 *          only the builder's intents and actions (§B4). The stamp never changes.
 *
 * RUNWAY: 'off' ships with B3 (the server, dark) and stays 'off' through B4 (the
 * client, dark); then one founder PR flips it to 'on' with its pin, after B4
 * merges (§B9). Never a build PR.
 * 'on' from 2026-11-18 (this PR), after B3 #1083, B4 #1086 and B5 #1089. Rollback: back to 'off' with its pin.
 * ROLLBACK: move the literal back to 'off' with its pin: new investigations open as ledgers; open builder sessions keep working.
 */
// Pinned by: sharedResearchFlags.test.js (the pin and this value move together — BUILD_RULES §2).
export const SHARED_RESEARCH_BUILDER_MODE = 'on';

/** The walked states of SHARED_RESEARCH_UNIVERSE_MODE, in runway order. */
export const SHARED_RESEARCH_UNIVERSE_MODES = Object.freeze(['off', 'founder', 'on']);

/**
 * SHARED_RESEARCH_UNIVERSE_MODE — Work an idea accepts research companies (research universe Build 3b; founder
 * rulings RU-17 to RU-22 of Nov 27, 2026). It decides only which list a NEW investigation is stamped with at open:
 * the game's 228 (no stamp, today's behaviour) or the research list (the 228 plus the directory). Who may use Shared
 * Research at all is still SHARED_RESEARCH_MODE above.
 *
 * A STRING ('off' | 'founder' | 'on'), resolved at CALL time by universeModeNow()
 * (api/_utils/sharedResearch/sessionUniverse.js), which maps any other value — or a read that throws — to 'off'.
 * Never read at module scope.
 *
 *   'off'      every investigation opens on the game list, exactly as before: no stamp, the same prompts, answers and
 *              stored records.
 *   'founder'  only a uid on the founder list (MANDATE_FOUNDER_UIDS, read at call time by readPracticeFieldFounderList,
 *              api/_utils/practiceField/playerList.js) opens on the research list (RU-22).
 *   'on'       every investigation opened now opens on the research list.
 * The stamp is read once, at open, and never changes: an investigation opened on the game list stays on it.
 *
 * NOTHING A BATTLE AGENT TRADES changes at any value: a research company is never ranked, never eligible, and a saved
 * idea holding one is refused by the equip route (research_only_list, RU-18).
 *
 * RUNWAY: 'off' shipped with Build 3b (PR B, dark). 'founder' went live in PR C (its own one-line founder PR after B):
 * only the founder list opened on the research list (RU-22). 'on' is LIVE as of this PR (beta task 1.3, its own
 * one-line founder PR): every admitted player's new investigations open on the research list. Never a build PR.
 * Before SHARED_RESEARCH_MODE moves to 'on', this switch is looked at again, because from then "every investigation"
 * means every player.
 * ROLLBACK: move the literal back one step with its pin: new investigations open on the game list; open research
 * investigations keep their stamp.
 */
// Pinned by: sharedResearchFlags.test.js (the pin and this value move together — BUILD_RULES §2).
export const SHARED_RESEARCH_UNIVERSE_MODE = 'on';

/** The walked states of SHARED_RESEARCH_QUESTIONS_MODE. */
export const SHARED_RESEARCH_QUESTIONS_MODES = Object.freeze(['off', 'on']);

/**
 * SHARED_RESEARCH_QUESTIONS_MODE — the five questions (Amendment C,
 * docs/specs/20261129_SHARED_RESEARCH_SPEC_V1_2_AMENDMENT_C_FIVE_QUESTIONS.md, N-1). It frames the thesis builder
 * around five questions: the questions view of the card, the claim check on own words, the `find_against` step, the
 * investigation's question and the report on each step. Who may use Shared Research at all is still
 * SHARED_RESEARCH_MODE above; which shape a new investigation opens as is still SHARED_RESEARCH_BUILDER_MODE.
 *
 * A STRING ('off' | 'on'), resolved at CALL time by sharedResearchQuestionsMode()
 * (api/_utils/sharedResearch/gate.js), which maps any other value — or a read that throws — to 'off'. Read once per
 * request by the route, never at module scope.
 *
 *   'off'  nothing changes (N-2): every answer, offer, prompt and stored document of a session is today's; a `question`
 *          request answers as an unknown action does, and a `find_against` step as an unknown goal does. A frame field
 *          already stored (a session's question, a step's report) is still shown wherever it is stored.
 *   'on'   the frame applies to every builder session, whenever it was opened (N-3: no stamp); a ledger session never
 *          changes.
 *
 * RUNWAY: 'off' ships with B7a (the server, dark) and stays 'off' through B7b (the screen, dark); then the founder's
 * own one-line PR flips it to 'on' with its pin, after B7b merges and the founder's phone walk (Amendment C §C6).
 * Never a build PR.
 * 'on' from 2026-11-30 (this PR), after B7a #1133 and B7b #1136. Rollback: back to 'off' with its pin.
 * ROLLBACK: move the literal back to 'off' with its pin: builder sessions answer as before; a stored question or report stays and is still shown.
 */
// Pinned by: sharedResearchFlags.test.js (the pin and this value move together — BUILD_RULES §2).
export const SHARED_RESEARCH_QUESTIONS_MODE = 'on';

/** The walked states of SHARED_RESEARCH_FORM_MODE. */
export const SHARED_RESEARCH_FORM_MODES = Object.freeze(['off', 'allowlist']);

/**
 * SHARED_RESEARCH_FORM_MODE — the research form, slice A (beta task 1.2): the form's server path beside the builder.
 * The agent fills a fixed form (candidates in pass 1; the question, one dated fact, the wrong-if, peers and the next
 * check date in pass 2) through one new action, `form`, on the research route. Who may use Shared Research at all is
 * still SHARED_RESEARCH_MODE above; the builder and its card are untouched at every value.
 *
 * A STRING ('off' | 'allowlist'), resolved at CALL time by sharedResearchFormMode()
 * (api/_utils/sharedResearch/gate.js), which maps any other value — or a read that throws — to 'off'. Read once per
 * request by the route, never at module scope.
 *
 *   'off'        nothing changes: the `form` action answers as an unknown action does, and every other answer, stored
 *                record and test is today's.
 *   'allowlist'  a uid the cockpit's SERVER-SIDE allowlist admits (isCockpitOwnerAllowlisted, read at call time) may
 *                open and run a form session (stamped `shape: 'form'` at open; the stamp never changes); and an
 *                invited player may come in (see INVITED PLAYERS below).
 *
 * INVITED PLAYERS (beta task 2.4, ruling R1 of 17 Dec 2026): this switch is also the invited players' door. At
 * 'allowlist', while SHARED_RESEARCH_MODE is 'allowlist' (as it is today), a uid that INVITED_PLAYER_UIDS names and the
 * cockpit's list does not is admitted to the form, the plan and the notice only (invitedPlayerOnFor in gate.js; at
 * SHARED_RESEARCH_MODE 'on', a uid the idea records admit takes the owner's path instead); at 'off', and after a
 * rollback to 'off', an invited player gets the 404 a player on no list gets, on every request.
 *
 * RUNWAY: 'off' shipped with slice A (the server and its exam, dark) and stayed 'off' through slice B (the screen, dark).
 * 'allowlist' from 2026-12-29 (this PR, claude/directions-switch-founder), its own PR on the founder's yes, for the
 * founder's accounts first: the cockpit's server-side allowlist. Never a build PR.
 * BEFORE THE FIRST INVITED PLAYER (the first uid in INVITED_PLAYER_UIDS; unset, it admits nobody) three things have to be
 * true: the notice's contact is a real one (api/_utils/invitedPlayers/noticeContact.js holds the placeholder today), the
 * Firestore rules are deployed, and the fix that names the companies found is live.
 * ROLLBACK: move the literal back to 'off' with its pin: the form action answers as an unknown action; a stored form stays on its session.
 */
// Pinned by: sharedResearchFlags.test.js (the pin and this value move together — BUILD_RULES §2).
export const SHARED_RESEARCH_FORM_MODE = 'allowlist';
