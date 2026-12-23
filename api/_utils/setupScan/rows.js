// api/_utils/setupScan/rows.js
//
// Beta task 5.2, session 1 — ONE STOCK'S EVIDENCE FOR ONE NIGHT, from the kept nightly prices, pure. The adapter's rows,
// the adapter and the evaluator, each called as it is (rule 5): the verdict is evaluateTfEntry's on buildDailyEvidence's
// answer, with nothing decided in between. What the answer means for the row is gate.js's.
//
// THE RAW BASIS (FD-P3-2): the rows' prices and volume are the kept raw ones. The adjusted close beside them is derived
// from the stored splits by 5.1's own code and feeds the adapter's split check only.
//
// NOTHING AFTER THE NIGHT IS READ: only bars dated to the session, and the split answers of those sessions, are handed on.

import { buildDailyEvidence } from '../setupEvaluator/dailyBarsAdapter.js';
import { evaluateTfEntry } from '../setupEvaluator/tfSetupV1.js';
import { MIN_COMPLETED_BARS } from '../setupEvaluator/thresholds.js';
import { asAdapterRows, basisOf, sessionOf, splitAnswerAt } from './source.js';
import { LOOKBACK_CALENDAR_DAYS } from './constants.js';

const DAY_MS = 86_400_000;

/** The first calendar date of the bars handed to the adapter for `session`. */
export function lookbackFrom(session) {
  return new Date(Date.parse(`${session}T12:00:00Z`) - LOOKBACK_CALENDAR_DAYS * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The adapter's rows for one stock's history from `from` to `to`, newest first, with the split-derived adjusted close and
 * each session's split answer: what 5.1's row reader hands back for the same stock and dates.
 * `nights`: session → the night's document, with its `splits` (or null: every answer is then unknown).
 */
export function adapterRowsOf({ history, nights, from, to }) {
  const bars = [...history.byDate.values()].filter((b) => b.date >= from && b.date <= to);
  const answers = new Map(bars.map((b) => [b.date, splitAnswerAt(history, b.date, nights)]));
  const { rows, dropped, adjustedCloseFrom } = asAdapterRows(bars, { splitAnswers: answers });
  return { rows, dropped, adjustedCloseFrom, answers };
}

/**
 * The stored exact splits dated after `after` and through `through`, oldest first. Read by date and not by session: the
 * vendor's date is kept as it was given, and one on a day with no session would never be asked for by its session.
 */
export function exactSplitsIn(history, after, through) {
  return [...history.exact.values()].filter((s) => s.date > after && s.date <= through).map((s) => ({ date: s.date, ratio: s.ratio })).sort((a, b) => (a.date < b.date ? -1 : 1));
}

/**
 * The adapter's evidence for one symbol, a stock or a fund, and one completed session: a window of `minBars` sessions.
 * The adapter's clock is the session's own close, so the session is complete and nothing depends on when this runs. The
 * bars' class is the 228's own rule: contemporaneous when tonight's bar was fetched while the session was still the last
 * completed one.
 *
 * @returns {{ evidence: object, answers: Map<string, object> }}
 */
export function windowEvidenceFor({ symbol, session, history, nights, minBars }) {
  const calendar = sessionOf(session);
  if (!calendar || !calendar.isTradingDay) throw new TypeError(`setupScan: ${session} is not a session of the calendar`);
  const from = lookbackFrom(session);
  const { rows, adjustedCloseFrom, answers } = adapterRowsOf({ history, nights, from, to: session });
  const tonight = rows.length > 0 && rows[0].date === session ? rows[0] : null;
  const evidence = buildDailyEvidence({
    rows,
    asOf: session,
    now: new Date(calendar.closeMs),
    minBars,
    source: tonight?.source ?? null,
    sourceMeta: { fetchedAt: tonight?.fetchedAt ?? null, from, to: session, adjustedCloseFrom },
    barsClass: tonight && basisOf(tonight.fetchedAt) === session ? 'contemporaneous' : 'later_reconstruction',
    symbol,
  });
  return { evidence, answers };
}

/**
 * The evidence and the evaluator's record for one stock and one completed session.
 * @returns {{ evidence: object, entry: object, answers: Map<string, object> }}
 */
export function evidenceFor({ symbol, session, history, nights }) {
  const { evidence, answers } = windowEvidenceFor({ symbol, session, history, nights, minBars: MIN_COMPLETED_BARS });
  return { evidence, entry: evaluateTfEntry(evidence), answers };
}
