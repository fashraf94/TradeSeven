// src/config/commandCenterPortfolioFlags.js
//
// The portfolio hub's switch (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md, ruling PH-20; Phase 0
// docs/audits/20261125_PHASE0_COMMAND_CENTER_PORTFOLIO_HUB.md §2.4).
//
// A FLAG-SOURCE MODULE OF ITS OWN, NOT A LINE IN featureFlags.js. The hub chunk reads it as a literal at each of its sites,
// so with it false Rollup folds every read away and the hub's modules build as they did before it existed; a zero-import
// module of its own keeps that fold possible and keeps the flag out of the entry chunk. No imports.

/**
 * COMMAND_CENTER_PORTFOLIO_HUB_ENABLED — for a player with an idea book, the Command Center becomes the portfolio (spec §0).
 *
 * ON (the flip PR, after the cumulative review, the fix round before the flip and Amendment F). The hub's connected shell
 * reads the idea book once and decides the layout from that read (hub/hubLayout.js): a player whose read is ready and holds
 * a book gets the book layout (the band, the split bar and the Overview, Ideas, Setups and Partnership tabs); every other
 * player, and every other state of the read, gets today's hub, as before.
 *
 * It needs four switches on: AGENT_FORM_ARMORY_ENABLED, PER_GAME_LOADOUT_ENABLED and AGENT_FORM_HUB_ENABLED
 * (agentFormFlags.js, perGameLoadoutFlags.js), and PRACTICE_FIELD_SCREEN_ENABLED (practiceFieldScreenFlags.js). With one of
 * the first three off the book layout draws dead or broken parts; with the screen switch off the read never starts, so no
 * player gets the book layout (cumulative review, answer D). Turning one of them off means turning this switch off in the
 * same commit; commandCenterPortfolioFlags.test.js fails until both move together.
 *
 * SHARED_RESEARCH_MODE and EXPLORE_MODE only add or remove doors in the book layout ("Work an idea", "Being worked",
 * "Worth exploring", "Explore"); either can move on its own.
 *
 * Rollback, either way: revert the flip PR (everything as before it, the DARK_BY_DESIGN entry in flagPinGuard.test.js
 * included); or set this literal and its value row in commandCenterPortfolioFlags.test.js back to false in one commit (the
 * entry then stays out: a kill switch). Every read of the switch is a literal the build folds, so with it false every
 * player gets today's hub and the entry card exactly as before.
 */
// Pinned by: commandCenterPortfolioFlags.test.js (flagPinGuard: this value and the pin move together — BUILD_RULES §2).
export const COMMAND_CENTER_PORTFOLIO_HUB_ENABLED = true;
