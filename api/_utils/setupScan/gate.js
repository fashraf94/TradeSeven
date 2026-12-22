// api/_utils/setupScan/gate.js
//
// Beta task 5.2, session 1 — WHAT ONE STOCK'S NIGHT SAYS (ruling R-1), pure. The adapter and the evaluator have already
// run and their record is kept as it is (`entry`); here the row's answer is derived from it, in the ruled order, the first
// that holds:
//   1. an adapter refusal, unchanged: the same answer the 228's path gives, so a gap reads as a gap;
//   2. the window touches a "not trusted" span of the stock (corporateActionsNotTrusted.js);
//   3. any split answer other than `none` inside the window: exact of any size, indicated with no ratio, or unknown. The
//      window's oldest session needs no answer: a split dated there restates nothing inside the window. An exact split
//      counts by its stored date, a day with no session included;
//   4. the evaluator's verdict.
//
// WHY STEP 3 EXISTS. With one flagged session that has no ratio, the adapter's own split check answers "not available" for
// the WHOLE window and lets it through, even across an exact split elsewhere in it, and a small exact split passes the
// check by its 10% line. So the adapter's pass is never taken here as "no split".
//
// "Could not be judged" and "judged, nothing yet" are two answers, never one (rule 8): a stock this file cannot judge
// never says which check failed, and a judged one never says why it could not be.

import { PATTERN_CHECKS, PATTERN_ORDER } from '../setupEvaluator/tfSetupV1.js';
import { notTrustedIn } from '../corporateActionsNotTrusted.js';
import { ANSWERS, UPTREND_CHECKS } from './constants.js';
import { exactSplitsIn } from './rows.js';

/** A fresh answer: every field present, the ones that do not apply null or empty. */
const answerOf = (fields) => ({ pattern: null, patternsSatisfied: [], failed: null, failedChecks: [], why: null, whyBy: null, whyDetail: null, missing: [], ...fields });
const notJudged = (why, whyBy, whyDetail = null, missing = []) => answerOf({ answer: ANSWERS.notJudged, why, whyBy, whyDetail, missing });

/** The split answers other than `none` in the window's sessions but its oldest, or null when there are none. */
function splitsIn(bars, answers, history) {
  const exact = exactSplitsIn(history, bars[bars.length - 1].date, bars[0].date);
  const indicated = [];
  const unknown = [];
  for (let i = 0; i + 1 < bars.length; i += 1) {
    const a = answers.get(bars[i].date);
    if (a?.kind === 'none' || a?.kind === 'exact') continue;
    if (a?.kind === 'indicated') indicated.push({ date: a.date, by: a.by });
    else unknown.push(bars[i].date);
  }
  if (exact.length + indicated.length + unknown.length === 0) return null;
  const why = exact.length > 0 ? 'split_in_window' : indicated.length > 0 ? 'split_unverified' : 'splits_unknown';
  return { why, detail: { exact, indicated, unknown } };
}

/** The checks that failed, for the evaluator's own reason, each with the pattern it belongs to (null for the regime and extension). */
function failedChecksOf(entry) {
  const failing = (ids, pattern) => ids.filter((id) => entry.checks.find((c) => c.id === id)?.result === false).map((id) => ({ id, pattern }));
  if (entry.reason === 'regime') return failing(UPTREND_CHECKS, null);
  if (entry.reason === 'no_setup') return PATTERN_ORDER.flatMap((p) => failing(PATTERN_CHECKS[p], p));
  if (entry.reason === 'extended') return failing(['extension'], null);
  throw new Error(`setupScan gate: the evaluator gave a reason this scan does not know: ${entry.reason}`);
}

/**
 * The row's answer (see the header).
 * @param {{ symbol: string, history: object, evidence: object, entry: object, answers: Map<string, object> }} a the stock's
 *   history and rows.js evidenceFor's result
 * @returns {{ answer: 'setup'|'nothing_yet'|'not_judged', pattern: string|null, patternsSatisfied: string[],
 *   failed: string|null, failedChecks: Array<{ id: string, pattern: string|null }>, why: string|null,
 *   whyBy: 'adapter'|'not_trusted'|'splits'|'evaluator'|null, whyDetail: object|null, missing: string[] }}
 */
export function gateOf({ symbol, history, evidence, entry, answers }) {
  if (!evidence.ok) return notJudged(evidence.reason, 'adapter');
  const bars = evidence.bars;
  const listed = notTrustedIn(symbol, bars[bars.length - 1].date, bars[0].date);
  if (listed) return notJudged('not_trusted', 'not_trusted', { kind: listed.kind, from: listed.from, to: listed.to });
  const splits = splitsIn(bars, answers, history);
  if (splits) return notJudged(splits.why, 'splits', splits.detail);
  if (entry.verdict === 'unknown') return notJudged(entry.reason, 'evaluator', null, [...entry.missing]);
  if (entry.verdict === 'valid') return answerOf({ answer: ANSWERS.setup, pattern: entry.pattern, patternsSatisfied: [...entry.patternsSatisfied] });
  if (entry.verdict === 'invalid') {
    return answerOf({ answer: ANSWERS.nothingYet, failed: entry.reason, failedChecks: failedChecksOf(entry), patternsSatisfied: [...entry.patternsSatisfied] });
  }
  throw new Error(`setupScan gate: the evaluator gave a verdict this scan does not know: ${entry.verdict}`);
}
