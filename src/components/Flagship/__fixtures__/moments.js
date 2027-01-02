// src/components/Flagship/__fixtures__/moments.js
//
// MOMENTS OF THE SAMPLE WEEK, for the tests of the models: a week in jumps up
// to a moment, a moment of a day while it runs, and a stock's own page then.

import { coachOf } from '../../../flagship/coaches.js';
import { factsOf } from '../../../flagship/__fixtures__/sample.js';
import { createSampleGame } from '../../../flagship/sample/sampleGame.js';
import { START, uiReducer } from '../uiState';
import { analysisModel } from '../model/analysisModel';
import { bombModel, levelList } from '../model/bombModel';
import { levelsModel } from '../model/chartModel';
import { pageModel } from '../model/pageModel';

/** Where the player is after some moves. */
export const ui = (...moves) => moves.reduce(uiReducer, START);
/** The sample week in jumps, up to a moment. */
export const week = (startAt, ...moves) => { const game = createSampleGame({ startAt, calm: true }); moves.forEach((move) => move(game.act)); return game.snapshot(); };
export const answer = (who) => (act) => act.answer(who), play = (act) => act.play();
/** On Monday morning with another loadout, its draft left to that team. */
export const weekAs = (coach, push, direction, ...moves) => week('loadout', (act) => { act.setLoadout({ coach, push, direction, habits: coachOf(coach).starts }); act.enterDraft(); act.leaveDraftToTeam(); act.toWeek(); }, ...moves);
/** A stock's own page, with its views. */
export const pageOf = (facts, symbol) => { const page = pageModel(facts, symbol, ui(['see', symbol])), bombs = bombModel(facts, page); return { page, analysis: analysisModel(facts, page), bombs, list: levelList(bombs), levels: levelsModel(facts, page) }; };
/** The same day at another moment of it, while the plans still run. */
export const during = ({ state }, step, more) => factsOf({ ...state, phase: 'open', step, ...more });
