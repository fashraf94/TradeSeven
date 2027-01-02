// src/flagship/sample/opinions.js
//
// WHAT THE TWO AGENTS THINK of the sample week's stocks (../solo/opinions.js).

import { opinionsOf } from '../solo/opinions.js';
import { chartOf, monthPrices } from './market.js';
import { SLATE, stockOf } from './slate.js';

export { BIG_LEAD, reasonsAtCheck, viewsAtCheck } from '../solo/opinions.js';
export const {
  boardFor, coachChecks, coachLine, coachMood, coachReads, coachScore, fitsDirection, isStudied, shadowReads, shadowScore, studyLine, stylesFor, waitFor,
} = opinionsOf({ SLATE, stockOf, chartOf, monthPrices });
