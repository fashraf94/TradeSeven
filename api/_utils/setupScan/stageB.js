// api/_utils/setupScan/stageB.js
//
// Beta task 5.2, session 1 — THE MEASUREMENT'S OUTCOME STAGE (question 9; the fence is fence.js's), pure. Session 2 reads
// the kept prices once and computes in two stages: the counts, which may cover every stored night, and this one, which is
// handed only what fence.js stageBInputOf built: setups through 20 Aug 2026 and nothing dated after 8 Sep.
//
// Every setup it is given settles by 8 Sep, so each followed one ends here. One that does not means the schedule and the
// fence disagree, and that throws (case.js withEnding): an unsettled setup is never quietly left out. Nor is one passed on
// that came with an outcome of its own: this stage is where the measurement's outcomes are made.

import { OUTCOME_LAST_BAR } from './fence.js';
import { endingOf, fillCheckOf } from './ending.js';
import { dailyPricesOf } from './priceSources.js';
import { stateOf, withEnding, withFillCheck } from './case.js';
import { scheduleOf } from './schedule.js';

/**
 * The cases with their fill checks and endings.
 * @param {{ cases: object[], histories: Map<string, object>, nights: Map<string, object> }} input stageBInputOf's result
 * @param {{ computedAt: string, priceSource?: Function }} options `priceSource({ history, fundHistory, sessions })` gives the
 *   labelled price tables (priceSources.js); it is handed the cut histories only
 */
export function stageB({ cases, histories, nights }, { computedAt, priceSource = dailyPricesOf }) {
  return cases.map((kase) => {
    if (stateOf(kase) === 'not_followed' && kase.fillCheck === null) return kase;
    if (stateOf(kase) !== 'awaiting_fill_check') throw new Error(`setupScan stage B: ${kase.id} was handed in with an outcome`);
    const history = histories.get(kase.symbol);
    const fundHistory = histories.get(kase.sectorFund) ?? null;
    const sessions = [...scheduleOf(kase.signalSession).holding, kase.saleSessionIfDue];
    const args = { history, fundHistory, nights, prices: priceSource({ history, fundHistory, sessions }), readThrough: OUTCOME_LAST_BAR, computedAt };
    const checked = withFillCheck(kase, fillCheckOf({ kase, ...args }));
    if (stateOf(checked) !== 'open') return checked;
    return withEnding(checked, endingOf({ kase: checked, ...args }).ending);
  });
}
