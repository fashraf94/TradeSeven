// api/_utils/planWakes/earnings.js
//
// THE NIGHT'S EARNINGS READ, as the wake rules take it (beta task 3.1; the founder's rulings R-3, R-4 and R-7 of 21 Dec
// 2026). Pure: the reads themselves are the job's (session 2), through formMarket.js readEarningsDates with
// `withReports: true`, one request per batch. This module says which symbols go in which batch, over which window, and
// turns the batches' answers into one answer per symbol:
//   { state: 'read', reports: [{ date, timing, period }] }   the vendor answered for this symbol's batch
//   { state: 'failed', reason }                              its batch failed, or was never read (a partial night)
//   { state: 'unknown', reason }                             on the named list below, or written with a dot: never
//                                                            read as "no report"
// Missing is said, never guessed (rule 7): a failed symbol wakes nothing by earnings and withdraws nothing (R-7).
//
// A LIMIT OF THE VENDOR'S CALENDAR (R-3): a symbol the vendor does not know answers no rows, exactly like a symbol with
// no report in the window. The two cannot be told apart. The named list holds the symbols already known to be written
// differently at the vendor.

import { sessionAheadOf, sessionBefore, isIsoDay } from './model.js';

/** Symbols in one request (R-3; the repo's batching precedent, api/cron/compute-estimates.js CHUNK_SIZE). */
export const EARNINGS_BATCH_SIZE = 30;
/** The read's window: from this many sessions back (the catch-up, R-7) to this many ahead (R-3). */
export const EARNINGS_BACK_SESSIONS = 5;
export const EARNINGS_AHEAD_SESSIONS = 15;
/** The look-ahead of the free heads-up (R-7: "the three sessions are the look-ahead"). */
export const HEADS_UP_SESSIONS = 3;
/**
 * PROVISIONAL until task 5.2 rules the share-class codes (R-3): symbols whose earnings read as unknown. They are written
 * differently in the vendor's price file (the nightly prices' run stop 2, the founder's ruling item 5,
 * docs/audits/20261217_BUILD_NIGHTLY_BARS_SESSION2.md), so their calendar rows cannot be trusted to be theirs.
 */
export const EARNINGS_UNKNOWN_SYMBOLS = Object.freeze(['GEF-B', 'MKC-V', 'HEI-A']);

/**
 * Why a symbol's earnings read as unknown, or null: on the named list (`vendor_code_unknown`), or written with a dot
 * (`symbol_with_dot`): readEarningsDates asks the vendor for "BRK.B" as "BRK-B.US" and then matches the rows back to
 * "BRK-B", never to "BRK.B", so a dotted symbol always reads as "no report". The reader is left as it is (R-4's first
 * condition); the plans write symbols as the universe does ("BRK-B"), so this is a guard, said, not a guess.
 */
export function earningsUnknownReasonOf(symbol) {
  if (EARNINGS_UNKNOWN_SYMBOLS.includes(symbol)) return 'vendor_code_unknown';
  if (typeof symbol === 'string' && symbol.includes('.')) return 'symbol_with_dot';
  return null;
}

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;

/**
 * The read's window for `night`: `{ ok: true, from, to, aheadSessions }`, or `{ ok: false, code: 'calendar_missing' }`
 * when the calendar does not hold the sessions before it. Near the calendar's end the window ahead is shorter, and
 * `aheadSessions` says by how much (said, never silent, as the form says it).
 */
export function earningsWindowOf(night) {
  const from = sessionBefore(night, EARNINGS_BACK_SESSIONS);
  const ahead = sessionAheadOf(night, EARNINGS_AHEAD_SESSIONS);
  if (from === null || ahead.date === null) return { ok: false, code: 'calendar_missing' };
  return { ok: true, from, to: ahead.date, aheadSessions: ahead.sessions };
}

/** The symbols to read, each once, sorted, without the unknown ones (earningsUnknownReasonOf), in batches of EARNINGS_BATCH_SIZE. */
export function earningsBatchesOf(symbols) {
  const list = [...new Set((Array.isArray(symbols) ? symbols : []).filter(hasText))]
    .filter((s) => earningsUnknownReasonOf(s) === null).sort();
  const batches = [];
  for (let i = 0; i < list.length; i += EARNINGS_BATCH_SIZE) batches.push(list.slice(i, i + EARNINGS_BATCH_SIZE));
  return batches;
}

// a real calendar day (isIsoDay), not only its pattern: a vendor date like 2026-12-32 makes the symbol unreadable
const reportFits = (r) => r && typeof r === 'object' && isIsoDay(r.date)
  && (r.timing === null || hasText(r.timing)) && (r.period === null || isIsoDay(r.period));

/**
 * One answer per symbol from the batches' answers. `batches`: [{ symbols, answer }], each `answer` readEarningsDates's
 * own (asked with `withReports: true`). A batch whose answer is not `ok`, or carries no readable `reports`, makes each of
 * its symbols `failed` (its reason kept); a symbol in no batch is `failed` with `not_read`; an unknown symbol
 * (earningsUnknownReasonOf) is `unknown`, whatever a batch says.
 * @returns {{ bySymbol: Object<string, object>, state: 'complete'|'partial'|'failed', counts: { read: number, failed: number, unknown: number } }}
 */
export function earningsBySymbolOf({ symbols, batches }) {
  const answered = new Map();
  for (const b of Array.isArray(batches) ? batches : []) {
    const ok = b?.answer?.ok === true && b.answer.reports && typeof b.answer.reports === 'object' && !Array.isArray(b.answer.reports);
    for (const s of Array.isArray(b?.symbols) ? b.symbols : []) {
      // a symbol read in any batch is read (the first read kept): a failed batch before its retry never hides the retry
      if (!hasText(s) || answered.get(s)?.state === 'read') continue;
      if (!ok) { if (!answered.has(s)) answered.set(s, { state: 'failed', reason: b?.answer?.ok === true ? 'unreadable' : (hasText(b?.answer?.reason) ? b.answer.reason : 'unreadable') }); continue; }
      const list = b.answer.reports[s];
      if (list !== undefined && (!Array.isArray(list) || !list.every(reportFits))) { if (!answered.has(s)) answered.set(s, { state: 'failed', reason: 'unreadable' }); continue; }
      answered.set(s, { state: 'read', reports: (list ?? []).map((r) => ({ date: r.date, timing: r.timing, period: r.period })) });
    }
  }
  const bySymbol = {};
  const counts = { read: 0, failed: 0, unknown: 0 };
  for (const s of [...new Set((Array.isArray(symbols) ? symbols : []).filter(hasText))].sort()) {
    const unknown = earningsUnknownReasonOf(s);
    const one = unknown ? { state: 'unknown', reason: unknown } : (answered.get(s) ?? { state: 'failed', reason: 'not_read' });
    bySymbol[s] = one;
    counts[one.state] += 1;
  }
  const readable = counts.read + counts.unknown;
  const state = counts.failed === 0 ? 'complete' : readable === 0 || counts.read === 0 ? 'failed' : 'partial';
  return { bySymbol, state, counts };
}
