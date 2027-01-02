// src/flagship/sample/sampleGame.js
//
// THE SAMPLE GAME: the made-up week, played by ../solo/game.js. It is also the
// example of what a week has to bring.

import { createGame } from '../solo/game.js';
import { scoutingOf } from '../solo/scouting.js';
import * as charts from './charts.js';
import * as market from './market.js';
import * as opinions from './opinions.js';
import * as people from './people.js';
import * as slate from './slate.js';

/**
 * A week to play:
 *   its days and prices       WEEK, CHECK, CLOSE, HALF_HOUR, timeOf, pathOf, priceAt, barsOf, closeBefore, lastDays, candlesOf, weekly, DAY_SWING (market.js)
 *   its stocks                SLATE, stockOf (slate.js), with who they are from ../solo/companies.js
 *   what their charts say     chartAt, watchOn (../solo/charts.js)
 *   who plays                 TEAMS, YOU, RIVAL, HOUSE, FIRST_PICKS, GROUP, CUP_NAME, OTHER_GROUPS (people.js)
 *   what the player brings    LOADOUT, DIRECTIONS, directionOf, NEXT_DIRECTION, IN_IDEAS, LAST_WEEK (people.js)
 *   what the two agents think everything of ../solo/opinions.js and ../solo/scouting.js
 */
export const SAMPLE = Object.freeze({ ...slate, ...market, ...charts, ...people, ...opinions, ...scoutingOf(slate) });

export { STARTS } from '../solo/game.js';
/** @param {{ startAt?: string, calm?: boolean }} [o] */
export const createSampleGame = (o = {}) => createGame({ ...o, world: SAMPLE });
