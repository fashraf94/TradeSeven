// src/flagship/sample/charts.js
//
// THE SAMPLE WEEK'S CHARTS, as the game reads them (../solo/charts.js).

import { chartsOf } from '../solo/charts.js';
import { barsOf, closeBefore, closedCandles } from './market.js';
import { stockOf } from './slate.js';

export const { chartAt, watchOn } = chartsOf({ stockOf, barsOf, closeBefore, closedCandles });
