// src/config/connectionsFlags.js
//
// The Connections tab in the Command Center's hub (the plan thread's pages of Dec 30, 2026 and Jan 1, 2027): WHO HAS IT. A flag-source module of its
// own, and NOT a line in featureFlags.js, for the reason setupEvidenceSweepFlags.js gives: App.jsx dynamically imports featureFlags, so Rollup keeps
// that module's whole namespace in the entry chunk and any new export there changes the entry's bytes. Read by the hub's screens alone
// (hub/plansTabs.js says who has the tab; BookLayout.jsx draws it): no server file knows it. No imports, and no other export.
//
// A WORD OF THREE, NOT A TRUE OR FALSE, so flagPinGuard.test.js cannot see it (that guard reads true/false constants named *_ENABLED): its pin is
// below, and that guard's list carries a note of it.

/**
 * CONNECTIONS_MODE: 'off', 'listed' or 'everyone'. Anything else reads as off.
 *
 *   'off'       nobody has the tab, and it is not in the build: not the tab, its words, its data or the places' eight pictures
 *               (portfolioHub.flagOffBundle.test.js holds that). THE WAY BACK.
 *   'listed'    a player with the Plans tab whose answer says that they were not invited (`plans.read.view.pilot === false`): the founder's own two
 *               accounts. NOT the scope's `plans.pilot`: that one says that the player has no idea book, which is so for the founder's test account too.
 *   'everyone'  every player with the Plans tab.
 *
 * IT MERGES AT 'listed'. 'everyone' is the founder's own pull request, and waits for two things:
 *   1. the founder's yes to the sentences of the data file (src/data/connectionsMap.js), read on the finished tab;
 *   2. the 14 new texts for the direction box, each tried once with the model.
 * In ONE commit (BUILD_RULES section 2) that pull request sets this word with this paragraph, and moves connectionsFlags.test.js and the note in
 * flagPinGuard.test.js. Rollback, the same way: to 'listed', or to 'off'.
 */
// Pinned by: connectionsFlags.test.js (this value and the pin move together, BUILD_RULES section 2).
export const CONNECTIONS_MODE = 'listed';
