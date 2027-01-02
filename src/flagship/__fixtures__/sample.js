// src/flagship/__fixtures__/sample.js
//
// THE GAME'S QUESTIONS, ASKED OF THE SAMPLE WEEK, for the tests.

import * as engine from '../solo/facts.js';
import { SAMPLE } from '../sample/sampleGame.js';

export const factsOf = (state) => engine.factsOf(state, SAMPLE);
export const teamChoice = (picks, loadout) => engine.teamChoice(picks, loadout, SAMPLE);
export const nextPick = (picks, loadout) => engine.nextPick(picks, loadout, SAMPLE);
export const onTheClock = (picks) => engine.onTheClock(picks, SAMPLE);
