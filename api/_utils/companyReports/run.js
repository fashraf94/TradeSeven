// api/_utils/companyReports/run.js
//
// THE CALENDAR'S OWN READ OF THE REPORT DATES (monitoring in tabs, the server half, Part A). The nightly wake job calls it
// once, after its own run has answered (api/cron/plan-wake.js). The wake's read reaches 15 market days ahead and its rules
// rest on that window, so it is left as it is; this is a second, separate read, 63 market days ahead, and nothing of it
// reaches a rule, a wake or the night's document. In order:
//   1. the followed plans of admitted players, and of no other (the plan thread's ruling 2 of 25 Dec 2026; the wake run's own
//      condition), through the wakes' read and field mask: each plan's own stock and the related companies it kept
//      (`research.fields.peers.items`). The peer map's live record is not read
//   2. what is stored for those stocks. One already read for this night, or a later one, is not asked for again: the second
//      run of a morning asks only for what the first could not read
//   3. the vendor's calendar, in the wake's batches, through formMarket.js readEarningsDates as it is
//   4. one document for each stock the vendor answered for (store.js); model.js says what a new read replaces
//
// A STOCK WHOSE READ FAILED IS NOT WRITTEN: it keeps its dates, their night and their time. So is one whose batch came back
// with no report at all while two or more of its stocks hold dates that answer would wipe (`empty_answer`); and so is every
// stock of a night on which no batch held one, when the night together would wipe two or more.
//
// IT NEVER HOLDS THE JOB. It has the time the wake's run left, up to REPORTS_BUDGET_MS from the handler's start: after that no
// read, request or write begins and none is waited for, so the job answers inside its 300 seconds. What it did not reach, the
// next run reads. It answers counts only: no player, no plan and no stock is named, in the answer or in the log.

import { earningsBatchesOf, earningsBySymbolOf, earningsUnknownReasonOf } from '../planWakes/earnings.js';
import { sessionAheadOf, sessionBefore } from '../planWakes/model.js';
import { readFollowedPlans } from '../planWakes/store.js';
import { readEarningsDates } from '../sharedResearch/formMarket.js';
import { EMPTY_WIPES_AT, REPORTS_AHEAD_SESSIONS, REPORTS_BACK_SESSIONS, isReportSymbol, losesDates, recordAfterRead, reportsInWindow } from './model.js';
import { readReportDates } from './reader.js';
import { writeReportDates } from './store.js';

/** One vendor request's time limit, and how many run at once: the wake run's own numbers. */
export const VENDOR_TIMEOUT_MS = 15_000;
export const VENDOR_AT_ONCE = 4;
/** How many of a batch's documents are written at once. */
export const WRITE_AT_ONCE = 8;
/** When, from the handler's start, this read stops: 20 seconds after the wake run's last write may begin, and 20 before the job's limit. */
export const REPORTS_BUDGET_MS = 280_000;

const countUp = (obj, key, by = 1) => { obj[key] = (obj[key] ?? 0) + by; };

async function eachAtOnce(items, n, fn) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const item = items[next]; next += 1; await fn(item); }
  }));
}

/** A plan's own stock and the related companies it kept, as its document writes them. */
const symbolsOf = (plan) => {
  const kept = plan?.research?.fields?.peers?.items;
  return [plan?.choice?.symbol, ...(Array.isArray(kept) ? kept.map((p) => p?.symbol) : [])].filter((s) => typeof s === 'string' && s.trim().length > 0);
};

/** The read itself. `late()` says when to begin nothing more; `counts` is filled as it goes. */
async function readAndKeep({ db, now, night, apiKey, fetchImpl, admissionOf, log }, { late, counts }) {
  const window = { from: sessionBefore(night, REPORTS_BACK_SESSIONS), through: sessionAheadOf(night, REPORTS_AHEAD_SESSIONS).date };
  if (window.from === null || window.through === null) return { ok: false, night, code: 'calendar_missing' };

  const plans = await readFollowedPlans(db);
  if (late()) return { ok: false, night, code: 'out_of_time', ...counts };
  const admitted = new Set([...new Set(plans.map((p) => p.userId))].filter((uid) => typeof uid === 'string' && admissionOf(uid)));
  const symbols = [...new Set(plans.filter((p) => admitted.has(p.userId)).flatMap(symbolsOf))].sort();
  const known = symbols.filter((s) => isReportSymbol(s) && earningsUnknownReasonOf(s) === null);
  counts.stocks = symbols.length;
  counts.unknown = symbols.length - known.length;

  const held = await readReportDates(db, known);
  const asked = known.filter((s) => !(held.get(s)?.night >= night));
  counts.already = known.length - asked.length;

  const limited = (url, opts) => { counts.requests += 1; return fetchImpl(url, { ...opts, signal: AbortSignal.timeout(VENDOR_TIMEOUT_MS) }); };
  let said = false;
  const keep = async ({ symbol, reports }) => {
    if (late()) { countUp(counts.failed, 'out_of_time'); return; }
    try {
      await writeReportDates(db, { symbol, record: recordAfterRead({ symbol, night, readAt: new Date(now()).toISOString(), window, reports, held: held.get(symbol) ?? null }) });
      counts.written += 1;
    } catch (err) {
      countUp(counts.failed, 'write_failed');
      if (!said) log.error('[companyReports] a write failed', JSON.stringify({ night, name: String(err?.name ?? 'Error').slice(0, 40), code: Number.isInteger(err?.code) ? err.code : null }));
      said = true;
    }
  };

  // A batch's answer with no report at all is held until every batch has answered: a vendor that has a bad night says nothing
  // of anybody, and a last batch of one stock alone would never show it.
  const silent = [];
  let heard = false;
  await eachAtOnce(earningsBatchesOf(asked), VENDOR_AT_ONCE, async (batch) => {
    if (late()) { countUp(counts.failed, 'out_of_time', batch.length); return; }
    const answer = await readEarningsDates({ symbols: batch, from: window.from, to: window.through, apiKey, fetchImpl: limited, withReports: true });
    const { bySymbol } = earningsBySymbolOf({ symbols: batch, batches: [{ symbols: batch, answer }] });
    const read = batch.filter((s) => bySymbol[s].state === 'read').map((symbol) => ({ symbol, reports: bySymbol[symbol].reports }));
    for (const s of batch) if (bySymbol[s].state !== 'read') countUp(counts.failed, bySymbol[s].reason);
    if (read.every((r) => reportsInWindow(r.reports, window).length === 0)) { silent.push(read); return; }
    heard = true;
    await eachAtOnce(read, WRITE_AT_ONCE, keep);
  });
  const wipes = (read) => read.filter((r) => losesDates(held.get(r.symbol), window)).length >= EMPTY_WIPES_AT;
  const silentNight = !heard && wipes(silent.flat());
  for (const read of silent) {
    if (silentNight || wipes(read)) countUp(counts.failed, 'empty_answer', read.length);
    else await eachAtOnce(read, WRITE_AT_ONCE, keep);
  }
  return { ok: true, night, ...counts };
}

/**
 * Read and keep the report dates for `night`, the night the wake run answered. `now()` answers the time in ms;
 * `admissionOf(uid)` answers 'owner', 'invited' or null. Resolves counts of stocks only:
 *   { ok: true, night, stocks, unknown, already, requests, written, failed: { reason: stocks } }
 *   { ok: false, night, code: 'calendar_missing' | 'out_of_time', … }
 * It throws when the plans or the stored dates cannot be read; the job file catches that, and its own answer stands.
 */
export async function runReportDates({ db, now, handlerStartMs, night, apiKey, fetchImpl, admissionOf, log = console }) {
  const counts = { stocks: 0, unknown: 0, already: 0, requests: 0, written: 0, failed: {} };
  const left = () => REPORTS_BUDGET_MS - (now() - handlerStartMs);
  const outOfTime = () => ({ ok: false, night, code: 'out_of_time', ...structuredClone(counts) });
  if (left() <= 0) return outOfTime();
  let over = false;
  let timer;
  const cut = new Promise((done) => { timer = setTimeout(() => { over = true; done(outOfTime()); }, left()); });
  try {
    return await Promise.race([readAndKeep({ db, now, night, apiKey, fetchImpl, admissionOf, log }, { late: () => over || left() <= 0, counts }), cut]);
  } finally {
    over = true;
    clearTimeout(timer);
  }
}
