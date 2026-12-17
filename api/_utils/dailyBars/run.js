// api/_utils/dailyBars/run.js
//
// Beta task 5.1 — THE NIGHTLY RUN (session 1: bars only; the risk facts and the morning count's facts half come in
// session 2). The cron (api/cron/daily-bars.js) is auth, the switch and the wiring; every rule is here.
//
// THE CALENDAR DECIDES (src/utils/marketCalendar.js, through api/_utils/marketSchedule.js). The target is the latest
// session whose close is at least FILE_FINAL_AFTER_MS behind the clock; a weekend or holiday is never a session, a
// half day is one. Outside the calendar's maintained years the run answers `calendar_missing` and makes no request:
// it never guesses a session.
//
// ONE NIGHT AT A TIME, OLDEST FIRST. The run looks at the target and the sessions before it, LOOKBACK_SESSIONS in all
// (never before FIRST_SESSION), and works each one whose night is not `complete`:
//   - its file document is there (an earlier run downloaded it): the bars come from it, with no download;
//   - otherwise ONE download, by the session's date. The file is frozen only when it passes the ready check
//     (constants.js: every fund dated, MIN_SHARE_DATED of the stocks dated, at most MAX_SHARE_STALE still on another
//     day); then the file document is created once, and the bars always come from that document, so the stored runs
//     hold exactly what was recorded as fetched.
// After the lookback's nights, up to RESUME_OLDER_LIMIT `partial` nights older than the lookback are finished from
// their stored files, with no download.
// Then each symbol's run is extended (store.js extendRuns: never over a bar already held) and the night is written:
// `complete`, or `partial` (the budget ran out, or a write failed: a later run resumes from the file document), or
// `failed` (no readable or ready file: nothing frozen; a later run asks again). At most MAX_DOWNLOADS_PER_RUN
// downloads a run; a new download starts only with DOWNLOAD_RESERVE_MS of the budget left.
//
// A complete night is never touched again: a second run of the same night makes no request and no write. A symbol the
// file does not hold is counted with its reason, never invented.
//
// THE LOG. Every run writes ONE line, `[dailyBars] run {...}`: the target, the downloads, and each night worked with
// its outcome and reason (Phase 0: "a failed night is seen in the night's status, in a one-line log, and in the
// morning count"). A run the store stops with a throw still writes it, with status `threw` and the nights worked
// before the throw (the cron then answers 500). A stock-write failure also writes its own line. Neither carries the
// key, a URL or a vendor body.

import { getSessionForDate, getPreviousSessionDate } from '../marketSchedule.js';
import { toEtParts } from '../marketDataCache.js';
import {
  SOURCE, FIRST_SESSION, RUN_BUDGET_MS, DOWNLOAD_RESERVE_MS, LOOKBACK_SESSIONS, MAX_DOWNLOADS_PER_RUN,
  FILE_FINAL_AFTER_MS, MIN_SHARE_DATED, MAX_SHARE_STALE, LATEST_SEARCH_DAYS, RESUME_OLDER_LIMIT, LACK_REASONS, LOG_PREFIX,
} from './constants.js';
import { downloadSessionFile } from './fetch.js';
import { keepOurRows, barsOfNight, countDated, countStale, lackCounts } from './file.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS, listRecord } from './list.js';
import { readNights, readPartialNights, readDayFile, dayFileOf, rowsOfDayFile, createDayFile, extendRuns, recordNight } from './store.js';

const FUNDS = Object.freeze([...SECTOR_FUNDS, ...MARKET_FUNDS]);

/** The latest session whose file is final at `at`: `{ ok: true, session }`, or `{ ok: false, reason: 'calendar_missing' }`. */
export function latestFetchableSession(at) {
  let day = toEtParts(at).dateStr;
  for (let i = 0; i < LATEST_SEARCH_DAYS; i += 1) {
    const s = getSessionForDate(day);
    if (!s) return { ok: false, reason: 'calendar_missing', day };
    if (s.isTradingDay && at.getTime() >= s.closeMs + FILE_FINAL_AFTER_MS) return { ok: true, session: day };
    const prev = getPreviousSessionDate(day);
    if (!prev) return { ok: false, reason: 'calendar_missing', day };
    day = prev;
  }
  return { ok: false, reason: 'calendar_missing', day };
}

/** The target and the sessions before it, `n` in all, oldest first, never before FIRST_SESSION. */
export function lookbackSessions(target, n = LOOKBACK_SESSIONS) {
  const out = [target];
  while (out.length < n) {
    const prev = getPreviousSessionDate(out[out.length - 1]);
    if (!prev || prev < FIRST_SESSION) break;
    out.push(prev);
  }
  return out.reverse();
}

/**
 * The ready check (constants.js): is this file the session's, finished? Pure.
 *
 * @returns {{ ready: boolean, fundsDated: number, funds: number, datedStocks: number, staleStocks: number, stocks: number }}
 */
export function readinessOf(rows, session) {
  const fundsDated = countDated(rows, session, FUNDS);
  const datedStocks = countDated(rows, session, LIST_STOCKS);
  const staleStocks = countStale(rows, session, LIST_STOCKS);
  const n = LIST_STOCKS.length;
  const ready = fundsDated === FUNDS.length && datedStocks >= MIN_SHARE_DATED * n && staleStocks <= MAX_SHARE_STALE * n;
  return { ready, fundsDated, funds: FUNDS.length, datedStocks, staleStocks, stocks: n };
}

/** The night's record (pure). */
export function nightOf({ status, reason = null, dayFile = null, lacked = null, extended = null, at }) {
  const withBar = (symbols) => (lacked ? symbols.filter((s) => !Object.hasOwn(lacked, s)).length : null);
  return {
    status,
    reason,
    source: SOURCE,
    request: dayFile?.request ?? null,
    file: dayFile ? { fetchedAt: dayFile.fetchedAt, rowCount: dayFile.file.rowCount, bytes: dayFile.file.bytes, sha256: dayFile.file.sha256, rowsKept: dayFile.rowsKept } : null,
    list: listRecord(),
    count: lacked
      ? {
        stocks: { size: LIST_STOCKS.length, withBar: withBar(LIST_STOCKS), lacking: lackCounts(lacked, LIST_STOCKS, LACK_REASONS) },
        funds: { size: FUNDS.length, withBar: withBar(FUNDS), lacking: lackCounts(lacked, FUNDS, LACK_REASONS) },
      }
      : null,
    lacked: lacked ?? null,
    differences: extended
      ? { raw: extended.differences.raw.length, adjustedOnly: extended.differences.adjustedOnly.length, rawSymbols: extended.differences.raw, adjustedOnlySymbols: extended.differences.adjustedOnly }
      : null,
    writes: extended ? { created: extended.created, written: extended.written, unchanged: extended.unchanged, notReached: extended.notReached.length } : null,
    lastRunAt: at,
    completedAt: status === 'complete' ? at : null,
  };
}

/** What a refused download was: its time, size and hash, and the whole file's row count. Never the key or the body. */
const refusedOf = (download, rowCount) => ({ fetchedAt: download.fetchedAt, rowCount, bytes: download.bytes, sha256: download.sha256 });

/** The run's one log line. Only sessions, outcomes, reasons and counts: never the key, a URL or a vendor body. */
function logRun(summary) {
  const nights = summary.nights.map((n) => ({ session: n.session, outcome: n.outcome, reason: n.reason ?? null, bars: n.bars ?? null, lacked: n.lacked ?? null }));
  console.log(`${LOG_PREFIX} run ${JSON.stringify({ status: summary.status, target: summary.target, downloads: summary.downloads, nights })}`);
}

/**
 * One run.
 *
 * @param {{ db: object, apiKey: string, now?: () => Date, handlerStartMs?: number, clockMs?: () => number,
 *   fetchImpl?: Function, budgetMs?: number }} args
 */
export async function runDailyBars(args) {
  // what the run has done so far, so a throw still leaves its line
  const progress = { status: 'threw', target: null, downloads: 0, nights: [] };
  let summary = null;
  try {
    summary = await runNights(args, progress);
    return summary;
  } finally {
    logRun(summary ?? progress);
  }
}

async function runNights({ db, apiKey, now = () => new Date(), handlerStartMs = Date.now(), clockMs = () => Date.now(), fetchImpl, budgetMs = RUN_BUDGET_MS }, progress) {
  const deadlineMs = handlerStartMs + budgetMs;
  const target = latestFetchableSession(now());
  if (!target.ok) return { status: 'calendar_missing', target: null, sessions: [], downloads: 0, nights: [] };
  progress.target = target.session;
  const sessions = lookbackSessions(target.session);
  const held = await readNights(db, sessions);
  const older = (await readPartialNights(db, RESUME_OLDER_LIMIT)).filter((s) => s < sessions[0]);
  const pending = [...sessions.filter((s) => held.get(s)?.status !== 'complete'), ...older];
  const nights = progress.nights;
  let downloads = 0;
  // recordNight declines to write over a night already complete (another run finished it): the outcome says so.
  const record = async (session, night, entry) => {
    const rec = await recordNight(db, session, night);
    nights.push(rec.written ? entry : { ...entry, outcome: 'complete', reason: 'already_complete' });
  };
  for (const session of pending) {
    let dayFile = await readDayFile(db, session);
    if (!dayFile) {
      if (session < sessions[0]) { nights.push({ session, outcome: 'deferred', reason: 'no_file_outside_lookback' }); continue; }
      if (downloads >= MAX_DOWNLOADS_PER_RUN) { nights.push({ session, outcome: 'deferred', reason: 'download_cap' }); continue; }
      if (clockMs() > deadlineMs - DOWNLOAD_RESERVE_MS) { nights.push({ session, outcome: 'deferred', reason: 'deadline' }); continue; }
      downloads += 1;
      progress.downloads = downloads;
      let download;
      try {
        download = await downloadSessionFile({ session, apiKey, fetchImpl, now });
      } catch (err) {
        const reason = typeof err?.reason === 'string' ? err.reason : 'request_failed';
        await record(session, nightOf({ status: 'failed', reason, at: now().toISOString() }), { session, outcome: 'failed', reason });
        continue;
      }
      const ours = keepOurRows(download);
      if (!ours.ok) {
        await record(session, { ...nightOf({ status: 'failed', reason: ours.reason, at: now().toISOString() }), refused: refusedOf(download, ours.rowCount) }, { session, outcome: 'failed', reason: ours.reason });
        continue;
      }
      const readiness = readinessOf(ours.rows, session);
      if (!readiness.ready) {
        const night = { ...nightOf({ status: 'failed', reason: 'file_not_ready', at: now().toISOString() }), readiness, refused: refusedOf(download, ours.rowCount) };
        await record(session, night, { session, outcome: 'failed', reason: 'file_not_ready', readiness });
        continue;
      }
      const made = dayFileOf({ session, download, rowTexts: ours.rowTexts, rowCount: ours.rowCount, list: listRecord() });
      if (!made.ok) {
        await record(session, { ...nightOf({ status: 'failed', reason: made.reason, at: now().toISOString() }), refused: refusedOf(download, ours.rowCount) }, { session, outcome: 'failed', reason: made.reason });
        continue;
      }
      dayFile = (await createDayFile(db, session, made.doc)).doc;
    }
    const { bars, lacked } = barsOfNight({ rows: rowsOfDayFile(dayFile), session, fetchedAt: dayFile.fetchedAt });
    let extended;
    let writeFailed = false;
    try {
      extended = await extendRuns(db, { session, bars, writtenAt: now().toISOString(), deadlineMs, clockMs });
    } catch (err) {
      writeFailed = true;
      extended = null;
      console.error(`${LOG_PREFIX} stock writes failed`, JSON.stringify({ session, name: String(err?.name ?? 'Error').slice(0, 40) }));
    }
    const status = !writeFailed && extended.done ? 'complete' : 'partial';
    const reason = writeFailed ? 'write_failed' : extended.done ? null : 'deadline';
    await record(session, nightOf({ status, reason, dayFile, lacked, extended, at: now().toISOString() }), {
      session,
      outcome: status,
      reason,
      bars: Object.keys(bars).length,
      lacked: Object.keys(lacked).length,
      differences: extended ? { raw: extended.differences.raw.length, adjustedOnly: extended.differences.adjustedOnly.length } : null,
    });
  }
  return { status: 'ran', target: target.session, sessions, resumed: older, downloads, nights };
}
