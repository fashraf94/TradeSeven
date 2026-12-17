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
//   - otherwise ONE download, by the session's date. The file is kept only when at least MIN_SHARE_DATED of the list
//     has a row dated the session; then the file document is created once, and the bars always come from that
//     document, so the stored runs hold exactly what was recorded as fetched.
// Then each symbol's run is extended (store.js extendRuns: never over a bar already held) and the night is written:
// `complete`, or `partial` (the budget ran out, or a write failed: the next run resumes from the file document), or
// `failed` (no readable or finished file: nothing frozen; the next run asks again). At most MAX_DOWNLOADS_PER_RUN
// downloads a run; a new download starts only with DOWNLOAD_RESERVE_MS of the budget left.
//
// A complete night is never touched again: a second run of the same night makes no request and no write. A symbol the
// file does not hold is counted with its reason, never invented.

import { getSessionForDate, getPreviousSessionDate } from '../marketSchedule.js';
import { toEtParts } from '../marketDataCache.js';
import {
  SOURCE, FIRST_SESSION, RUN_BUDGET_MS, DOWNLOAD_RESERVE_MS, LOOKBACK_SESSIONS, MAX_DOWNLOADS_PER_RUN,
  FILE_FINAL_AFTER_MS, MIN_SHARE_DATED, LACK_REASONS,
} from './constants.js';
import { downloadSessionFile } from './fetch.js';
import { keepOurRows, barsOfNight, countDated, lackCounts } from './file.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS, listRecord } from './list.js';
import { readNights, readDayFile, dayFileOf, rowsOfDayFile, createDayFile, extendRuns, recordNight } from './store.js';

const FUNDS = Object.freeze([...SECTOR_FUNDS, ...MARKET_FUNDS]);

/** The latest session whose file is final at `at`: `{ ok: true, session }`, or `{ ok: false, reason: 'calendar_missing' }`. */
export function latestFetchableSession(at) {
  let day = toEtParts(at).dateStr;
  for (let i = 0; i < 15; i += 1) {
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

/**
 * One run.
 *
 * @param {{ db: object, apiKey: string, now?: () => Date, handlerStartMs?: number, clockMs?: () => number,
 *   fetchImpl?: Function, budgetMs?: number }} args
 */
export async function runDailyBars({ db, apiKey, now = () => new Date(), handlerStartMs = Date.now(), clockMs = () => Date.now(), fetchImpl, budgetMs = RUN_BUDGET_MS }) {
  const deadlineMs = handlerStartMs + budgetMs;
  const target = latestFetchableSession(now());
  if (!target.ok) return { status: 'calendar_missing', target: null, downloads: 0, nights: [] };
  const sessions = lookbackSessions(target.session);
  const held = await readNights(db, sessions);
  const pending = sessions.filter((s) => held.get(s)?.status !== 'complete');
  const nights = [];
  let downloads = 0;
  for (const session of pending) {
    let dayFile = await readDayFile(db, session);
    if (!dayFile) {
      if (downloads >= MAX_DOWNLOADS_PER_RUN) { nights.push({ session, outcome: 'deferred', reason: 'download_cap' }); continue; }
      if (clockMs() > deadlineMs - DOWNLOAD_RESERVE_MS) { nights.push({ session, outcome: 'deferred', reason: 'deadline' }); continue; }
      downloads += 1;
      let download;
      try {
        download = await downloadSessionFile({ session, apiKey, fetchImpl, now });
      } catch (err) {
        const reason = typeof err?.reason === 'string' ? err.reason : 'request_failed';
        await recordNight(db, session, nightOf({ status: 'failed', reason, at: now().toISOString() }));
        nights.push({ session, outcome: 'failed', reason });
        continue;
      }
      const ours = keepOurRows(download.payload);
      if (!ours.ok) {
        await recordNight(db, session, nightOf({ status: 'failed', reason: ours.reason, at: now().toISOString() }));
        nights.push({ session, outcome: 'failed', reason: ours.reason });
        continue;
      }
      const dated = countDated(ours.rows, session, LIST_STOCKS);
      if (dated < MIN_SHARE_DATED * LIST_STOCKS.length) {
        await recordNight(db, session, { ...nightOf({ status: 'failed', reason: 'file_not_ready', at: now().toISOString() }), datedStocks: dated });
        nights.push({ session, outcome: 'failed', reason: 'file_not_ready', datedStocks: dated });
        continue;
      }
      const made = dayFileOf({ session, download, rows: ours.rows, rowCount: ours.rowCount, list: listRecord() });
      if (!made.ok) {
        await recordNight(db, session, nightOf({ status: 'failed', reason: made.reason, at: now().toISOString() }));
        nights.push({ session, outcome: 'failed', reason: made.reason });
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
      console.error('[dailyBars] stock writes failed', JSON.stringify({ session, name: String(err?.name ?? 'Error').slice(0, 40) }));
    }
    const status = !writeFailed && extended.done ? 'complete' : 'partial';
    const reason = writeFailed ? 'write_failed' : extended.done ? null : 'deadline';
    await recordNight(db, session, nightOf({ status, reason, dayFile, lacked, extended, at: now().toISOString() }));
    nights.push({
      session,
      outcome: status,
      reason,
      bars: Object.keys(bars).length,
      lacked: Object.keys(lacked).length,
      differences: extended ? { raw: extended.differences.raw.length, adjustedOnly: extended.differences.adjustedOnly.length } : null,
    });
  }
  return { status: 'ran', target: target.session, sessions, downloads, nights };
}
