// src/flagship/rules.js
//
// THE FLAGSHIP GAME'S NUMBERS, in one place. docs/FLAGSHIP_GAME_RULES.md says
// the same rules in plain words; a number changes in both, in one commit.
//
// What a stock scores is NOT here. Points, bombs and the 2x / 1.5x / 1x of a
// role are the app's own: calculateAssetScoreV3 (src/utils/baggerBombUtils.js)
// and src/constants/baggerBombScoring.js. This folder calls them (BUILD_RULES
// §4) and never copies them.
//
// Node-clean on purpose: no React, no clock, no network, no store. The server
// may import every module of this folder.

const MINUTE = 60_000;

/** The seven places of a lineup, best first. The names are the app's own tiers. */
export const PLACES = Object.freeze(['star', 'star', 'core', 'core', 'support', 'support', 'support']);

/** How many of those places are Stars. A Star has to be a stock the team has studied. */
export const STARS = PLACES.filter((p) => p === 'star').length;

/**
 * How bold a plan is, in the stock's normal days. `bank` and `out` are its usual two distances. The stock's own chart
 * can move both (lines.js): it banks at `near`, the bomb before that one, when something is in the way, and it gets out
 * under a line of the chart that lies between `from` and `to`. A balanced plan is out before a Bust (1 down), a bold
 * one before a Crash (1.5 down).
 */
export const STYLES = Object.freeze({
  safe: Object.freeze({ label: 'Safe', bank: 1, near: 1, out: 0.5, from: 0.3, to: 0.65 }),
  balanced: Object.freeze({ label: 'Balanced', bank: 1.5, near: 1, out: 0.9, from: 0.65, to: 0.95 }),
  bold: Object.freeze({ label: 'Bold', bank: 2, near: 1.5, out: 1.4, from: 1.05, to: 1.45 }),
});

/** A safe plan also leaves when SPY, or the fund of the stock's sector, is down this much of its own normal day at the end of a bar. */
export const TURN = 0.7;

/** A stock whose plan nobody has touched. */
export const DEFAULT_STYLE = 'balanced';

/** A coach's push, in the app's own words (api/_utils/tempoDialBands.js), sets the style its plans start with. */
export const STYLE_BY_PUSH = Object.freeze({ measured: 'safe', standard: 'balanced', aggressive: 'bold' });

/**
 * The plan check, on the first and the last trading day of the week: 2:00 PM
 * ET on a normal day. It is counted back from the close, so a day that closes
 * at 1:00 PM is checked at 11:00 AM.
 */
export const CHECK = Object.freeze({
  beforeCloseMs: 120 * MINUTE,
  reachedWithinMs: 30 * MINUTE, // a plan that reached its bank price this recently can still be raised
  answerWithinMs: 15 * MINUTE,
});

/** The draft: four teams, seven rounds, and the clock on a player's own pick. */
export const DRAFT = Object.freeze({ teams: 4, rounds: PLACES.length, pickMs: 45_000 });

export const SIGNINGS_PER_WEEK = 1;

/** A group: four teams, three weeks, everybody meets everybody, the top two go to the cup. */
export const GROUP = Object.freeze({ teams: 4, weeks: 3, advance: 2 });

/** The cup: eight teams from four groups, one week a round. */
export const CUP = Object.freeze({ groups: 4, rounds: Object.freeze(['quarterfinal', 'semifinal', 'final']) });
