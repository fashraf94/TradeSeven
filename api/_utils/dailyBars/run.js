// api/_utils/dailyBars/run.js
//
// Beta task 5.1 — THE NIGHTLY RUN: the bars (session 1), the night's splits and the night's risk facts (session 2, the
// founder's go of 17 Dec 2026). The cron (api/cron/daily-bars.js) is auth, the switch and the wiring; every rule is here.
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
// their stored prices files, with no prices download (the night's splits file is still asked for if it is not held,
// within the run's download limits, as below), oldest first among the first RESUME_OLDER_SCAN partial nights; one
// whose splits download was made OLDER_SPLITS_TRIES times without being kept is not asked again (said in the line).
// Then each symbol's run is extended (store.js extendRuns: never over a bar already held).
// THE NIGHT'S SPLITS (ruling 2). Once the night's prices file is held, the night's splits file is asked for (the same
// download in its splits form: 100 calls, so a night is 200) unless it is held already; it is created once, our rows as
// fetched, and each split it states with an exact ratio is kept on the stock's yearly document (store.js
// recordSplits). A splits download that fails leaves the night partial, said by its reason, and a later run asks again.
// The night is written: `complete` (bars and splits both held), or `partial` (the budget ran out, a write failed, or
// the splits are not held: a later run resumes from the stored files), or `failed` (no readable or ready prices file:
// nothing frozen; a later run asks again). Each run that works a night adds a line to its `attempts`. At most
// MAX_DOWNLOADS_PER_RUN downloads a run, of either kind; a new download starts only with DOWNLOAD_RESERVE_MS of the
// budget left.
//
// THE NIGHT'S FACTS (ruling 5). After the nights, each lookback night that is complete and has no facts count yet gets
// its facts (factsRun.js), once every night its longest window rests on is complete (and scanned, where kept with no
// splits file), budget permitting: computed on the kept bars, each symbol's document created once, the night's count
// added once. A night kept by the backfill is marked a later reconstruction (Q-6). Then, oldest first, each night the
// nightly run kept within the longest window before the target that is complete with no facts yet (its facts waited
// for a night that was finished after it left the lookback); a night kept by the backfill is left to the backfill,
// which stores facts for its last BACKFILL_FACT_NIGHTS nights only (Q-6). No facts work makes a request.
//
// A complete night is never touched again: a second run of the same night makes no request and no write. A symbol the
// file does not hold is counted with its reason, never invented.
//
// THE LOG. Every run writes ONE line, `[dailyBars] run {...}`: the target, the downloads, each night worked with
// its outcome and reason, and each night's facts outcome (Phase 0: "a failed night is seen in the night's status, in a one-line log, and in the
// morning count"). A run the store stops with a throw still writes it, with status `threw` and the nights worked
// before the throw (the cron then answers 500). A stock-write failure also writes its own line. Neither carries the
// key, a URL or a vendor body.

import { getSessionForDate, getPreviousSessionDate } from '../marketSchedule.js';
import { toEtParts } from '../marketDataCache.js';
import {
  SOURCE, SPLITS_SOURCE, FIRST_SESSION, RUN_BUDGET_MS, DOWNLOAD_RESERVE_MS, LOOKBACK_SESSIONS, MAX_DOWNLOADS_PER_RUN,
  FILE_FINAL_AFTER_MS, MIN_SHARE_DATED, MAX_SHARE_STALE, LATEST_SEARCH_DAYS, RESUME_OLDER_LIMIT, LACK_REASONS, LOG_PREFIX,
  RESUME_OLDER_SCAN, OLDER_SPLITS_TRIES,
} from './constants.js';
import { downloadSessionFile } from './fetch.js';
import { keepOurRows, barsOfNight, countDated, countStale, lackCounts } from './file.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS, listRecord } from './list.js';
import {
  readNights, readPartialNights, readDayFile, dayFileOf, rowsOfDayFile, createDayFile, extendRuns, recordNight,
  readSplitFile, createSplitFile, splitFileOf, recordSplits,
} from './store.js';
import { splitsOfFileRows } from './splits.js';
import { readNightAnswers, factsReadinessOf, computeNightFacts, storeNightFacts, LONGEST_WINDOW } from './factsRun.js';
import { sessionsBack } from './facts.js';

/** A night's facts start only with this much of the budget left (a whole list's read and its writes). */
export const FACTS_RESERVE_MS = 60_000;

const FUNDS = Object.freeze([...SECTOR_FUNDS, ...MARKET_FUNDS]);

/**
 * How many of a night's runs made its splits download and did not keep it (each a call spent): every run reason
 * `splits_…` but a refusal by a run's own limits (the nightly run's deadline or download cap, the backfill's straddle
 * cap: no call) and a failed write (the file is held).
 */
export function splitsCallsSpent(night) {
  const free = new Set(['splits_deadline', 'splits_download_cap', 'splits_straddle_cap', 'splits_write_failed']);
  return (Array.isArray(night?.attempts) ? night.attempts : []).filter((a) => typeof a?.reason === 'string' && a.reason.startsWith('splits_') && !free.has(a.reason)).length;
}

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

/** The night's splits as its record says them (pure): held, with what the file stated, or not held, with why. */
export function nightSplitsOf(part) {
  if (!part) return null;
  if (!part.held) return { held: false, by: 'file', reason: part.reason, ...(part.refused ? { refused: part.refused } : {}) };
  const { doc, recorded } = part;
  return {
    held: true,
    by: 'file',
    request: doc.request,
    fetchedAt: doc.fetchedAt,
    file: doc.file,
    rowsKept: doc.rowsKept,
    splits: doc.splits,
    rejected: doc.rejected.map((r) => r.symbol),
    kept: recorded.kept,
    already: recorded.already,
    differences: recorded.differences.length,
  };
}

/** The night's record (pure). */
export function nightOf({ status, reason = null, dayFile = null, lacked = null, extended = null, splits = null, keptBy = 'cron', at }) {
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
    splits,
    keptBy,
    lastRunAt: at,
    completedAt: status === 'complete' ? at : null,
  };
}

/** What a refused download was: its time, size and hash, and the whole file's row count. Never the key or the body. */
const refusedOf = (download, rowCount) => ({ fetchedAt: download.fetchedAt, rowCount, bytes: download.bytes, sha256: download.sha256 });

/** The run's one log line. Only sessions, outcomes, reasons and counts: never the key, a URL or a vendor body. */
function logRun(summary) {
  const nights = summary.nights.map((n) => ({ session: n.session, outcome: n.outcome, reason: n.reason ?? null, bars: n.bars ?? null, lacked: n.lacked ?? null }));
  const facts = (summary.facts ?? []).map((n) => ({ session: n.session, outcome: n.outcome, reason: n.reason ?? null }));
  console.log(`${LOG_PREFIX} run ${JSON.stringify({ status: summary.status, target: summary.target, downloads: summary.downloads, nights, facts })}`);
}

/**
 * One run.
 *
 * @param {{ db: object, apiKey: string, now?: () => Date, handlerStartMs?: number, clockMs?: () => number,
 *   fetchImpl?: Function, budgetMs?: number }} args
 */
export async function runDailyBars(args) {
  // what the run has done so far, so a throw still leaves its line
  const progress = { status: 'threw', target: null, downloads: 0, nights: [], facts: [] };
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
  if (!target.ok) return { status: 'calendar_missing', target: null, sessions: [], downloads: 0, nights: [], facts: [] };
  progress.target = target.session;
  const sessions = lookbackSessions(target.session);
  const held = await readNights(db, sessions);
  const partials = (await readPartialNights(db, RESUME_OLDER_SCAN)).filter((s) => s < sessions[0]);
  const partialNights = await readNights(db, partials, ['attempts']);
  const spent = partials.filter((s) => splitsCallsSpent(partialNights.get(s)) >= OLDER_SPLITS_TRIES);
  const older = partials.filter((s) => !spent.includes(s)).slice(0, RESUME_OLDER_LIMIT);
  const pending = [...sessions.filter((s) => held.get(s)?.status !== 'complete'), ...older];
  const nights = progress.nights;
  if (spent.length > 0) nights.push({ session: spent[0], outcome: 'deferred', reason: 'older_splits_tries_spent', nights: spent.length });
  let downloads = 0;
  // recordNight declines to write over a night already complete (another run finished it): the outcome says so.
  const record = async (session, night, entry) => {
    const rec = await recordNight(db, session, night);
    nights.push(rec.written ? entry : { ...entry, outcome: 'complete', reason: 'already_complete' });
  };
  // a new download may start: under the cap, with the reserve left (null), or why not
  const downloadRefused = () => (downloads >= MAX_DOWNLOADS_PER_RUN ? 'download_cap' : clockMs() > deadlineMs - DOWNLOAD_RESERVE_MS ? 'deadline' : null);
  const countDownload = () => { downloads += 1; progress.downloads = downloads; };
  for (const session of pending) {
    let dayFile = await readDayFile(db, session);
    if (!dayFile) {
      if (session < sessions[0]) { nights.push({ session, outcome: 'deferred', reason: 'no_file_outside_lookback' }); continue; }
      const refused = downloadRefused();
      if (refused) { nights.push({ session, outcome: 'deferred', reason: refused }); continue; }
      countDownload();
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
    const splitsPart = await keepNightSplits(db, { session, apiKey, fetchImpl, now, downloadRefused, countDownload });
    const barsDone = !writeFailed && extended.done;
    const status = barsDone && splitsPart.held ? 'complete' : 'partial';
    const reason = writeFailed ? 'write_failed' : !extended.done ? 'deadline' : splitsPart.held ? null : splitsPart.reason;
    await record(session, nightOf({ status, reason, dayFile, lacked, extended, splits: nightSplitsOf(splitsPart), at: now().toISOString() }), {
      session,
      outcome: status,
      reason,
      bars: Object.keys(bars).length,
      lacked: Object.keys(lacked).length,
      differences: extended ? { raw: extended.differences.raw.length, adjustedOnly: extended.differences.adjustedOnly.length } : null,
    });
  }
  await runFacts({ db, target: target.session, sessions, now, clockMs, deadlineMs }, progress.facts);
  return { status: 'ran', target: target.session, sessions, resumed: older, downloads, nights, facts: progress.facts };
}

/**
 * The night's splits file: the one held, or one download (when the run's limits allow), kept once; then every exact
 * split it states kept on the stocks' documents. `{ held: true, doc, read, recorded }`, or `{ held: false, reason }`.
 */
async function keepNightSplits(db, { session, apiKey, fetchImpl, now, downloadRefused, countDownload }) {
  let doc = await readSplitFile(db, session);
  if (!doc) {
    const refused = downloadRefused();
    if (refused) return { held: false, reason: `splits_${refused}` };
    countDownload();
    let download;
    try {
      download = await downloadSessionFile({ session, kind: 'splits', apiKey, fetchImpl, now });
    } catch (err) {
      return { held: false, reason: `splits_${typeof err?.reason === 'string' ? err.reason : 'request_failed'}` };
    }
    const ours = keepOurRows(download);
    if (!ours.ok) return { held: false, reason: `splits_${ours.reason}`, refused: refusedOf(download, ours.rowCount) };
    const read = splitsOfFileRows(ours.rows, { source: SPLITS_SOURCE, fileId: session, fetchedAt: download.fetchedAt });
    const made = splitFileOf({ kind: 'night', session, source: SPLITS_SOURCE, download, rowTexts: ours.rowTexts, rowCount: ours.rowCount, list: listRecord(), read });
    if (!made.ok) return { held: false, reason: `splits_${made.reason}`, refused: refusedOf(download, ours.rowCount) };
    doc = (await createSplitFile(db, session, made.doc)).doc;
  }
  // the splits always come from the stored document, as the bars do
  const read = splitsOfFileRows(rowsOfDayFile(doc), { source: doc.source, fileId: session, fetchedAt: doc.fetchedAt });
  let recorded;
  try {
    recorded = await recordSplits(db, { splits: read.splits, writtenAt: now().toISOString() });
  } catch (err) {
    console.error(`${LOG_PREFIX} split writes failed`, JSON.stringify({ session, name: String(err?.name ?? 'Error').slice(0, 40) }));
    return { held: false, reason: 'splits_write_failed' };
  }
  return { held: true, doc, read, recorded };
}

/** The lookback nights' facts (see the header). Appends one entry a night worked to `out`. */
async function runFacts({ db, target, sessions, now, clockMs, deadlineMs }, out) {
  // the lookback's nights, then the nightly run's own older nights within the longest window (oldest first)
  const recent = sessionsBack(target, LONGEST_WINDOW).reverse();
  const held = await readNights(db, recent, ['status', 'facts.status', 'keptBy']);
  const lookback = new Set(sessions);
  const todo = (s) => held.get(s)?.status === 'complete' && held.get(s)?.facts?.status !== 'complete';
  const older = recent.filter((s) => !lookback.has(s) && todo(s) && held.get(s)?.keptBy !== 'backfill');
  const order = [...sessions.filter(todo), ...older];
  if (order.length === 0) return;
  // every window these nights rest on, read once (the nights and their splits files): the oldest one's window and the
  // sessions from it to the target
  const oldest = order.reduce((a, b) => (b < a ? b : a));
  const answers = await readNightAnswers(db, [...new Set([...recent.filter((s) => s >= oldest), ...sessionsBack(oldest, LONGEST_WINDOW)])]);
  // an older night still waiting is summed in one entry, so the run's one line stays short
  const olderWaiting = [];
  for (const [i, session] of order.entries()) {
    const night = held.get(session);
    const isOlder = !lookback.has(session);
    if (clockMs() > deadlineMs - FACTS_RESERVE_MS) {
      if (isOlder) { out.push({ session, outcome: 'deferred', reason: 'deadline', olderLeft: order.length - i }); break; }
      out.push({ session, outcome: 'deferred', reason: 'deadline' });
      continue;
    }
    const ready = factsReadinessOf(session, answers);
    if (ready.waiting.length > 0) {
      if (isOlder) { olderWaiting.push(session); continue; }
      out.push({ session, outcome: 'waiting', reason: ready.notComplete.length ? 'nights_not_complete' : 'nights_not_scanned', nights: ready.notComplete.length, unscanned: ready.unscanned.length });
      continue;
    }
    const computed = await computeNightFacts(db, session, { nights: ready.nights, deadlineMs, clockMs });
    if (!computed.done) { out.push({ session, outcome: 'deferred', reason: 'deadline' }); continue; }
    const stored = await storeNightFacts(db, session, { results: computed.results, count: computed.count, computedAt: now().toISOString(), reconstruction: night.keptBy === 'backfill' });
    out.push({ session, outcome: 'complete', reason: null, complete: computed.count.stocks.complete, short: computed.count.stocks.short, created: stored.created, kept: stored.kept });
  }
  if (olderWaiting.length > 0) out.push({ session: olderWaiting[0], outcome: 'waiting', reason: 'older_nights_waiting', nights: olderWaiting.length, last: olderWaiting[olderWaiting.length - 1] });
}
