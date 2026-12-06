// scripts/bench/nightly-save/night.mjs
//
// The bench's nightly save (build prompt of 4 Dec 2026): THE NIGHT ITSELF. No network, no clock and no file: every
// instant is the caller's. It holds the first settings (one block, below), the stock list, a stock's row from bars dated
// on or before the night only, the picks, the search plan, and the shapes of the two files with their hash.
//
// Called, never copied: the calendar of record (getSessionForDate, etWallClockToMs, nextSessionDateOf), the setup
// evaluator's completed-session rule (expectedCompletedSession), the product's bar reading (mapDailyRows with
// attachAdjustedClose: raw and adjusted closes kept apart), the Ideas candidate base (CANDIDATE_UNIVERSE kept to the
// house universe by isUniverseStock: 131 names), the Practice Field funds, the Exa trial's company names (companyOf),
// and the one canonical hash (canonicalContentHash).

import { getSessionForDate } from '../../../api/_utils/marketSchedule.js';
import { etWallClockToMs } from '../../../src/utils/marketCalendar.js';
import { nextSessionDateOf } from '../../../api/_utils/huddle/records.js';
import { mapDailyRows, toEtParts } from '../../../api/_utils/marketDataCache.js';
import { attachAdjustedClose, expectedCompletedSession } from '../../../api/_utils/setupEvaluator/dailyBarsAdapter.js';
import { CANDIDATE_UNIVERSE } from '../../../api/_utils/mandateCandidateUniverse.js';
import { isUniverseStock } from '../../../api/_utils/practiceField/symbols.js';
import { PRACTICE_FIELD_FUNDS, PRACTICE_FIELD_BROAD_MARKET, PRACTICE_FIELD_BENCHMARK_SYMBOL } from '../../../src/data/practiceFieldFunds.js';
import { companyOf } from '../../experiments/exa-decisions-trial/trial.mjs';
import { canonicalContentHash } from '../../../api/_utils/canonicalHash.js';

export const SCRIPT_VERSION = '1.0.0';
export const NIGHT_SCHEMA = 'ft.bench-night.v1';
export const OUTCOME_SCHEMA = 'ft.bench-outcome.v1';

/** THE FIRST SETTINGS (Phase 0 report, accepted with the founder's four changes of 5 Dec 2026). */
export const SETTINGS = Object.freeze({
  lookbackMoves: 250, // a move's and a volume's rank: among the stock's last 250, today included
  topMoves: 5, // picked when today's move ranks 5 or better by size
  volumeMultiple: 3, // or when today's volume is at least 3 times the 20-session average (today left out)
  volumeAvgSessions: 20,
  maxPicks: 15,
  capSearches: 30, // per night saved
  capUsd: 0.5, // per night saved
  capPriceRequests: 200, // per run (one series per symbol covers every night of the run)
  catchUpSessions: 5, // missed nights looked for, never before the first saved night
  outcomeSessions: 10,
  settleMinutes: 120, // not before the night's close plus this
  historyDays: 400, // calendar days of bars before the earliest night (about 275 sessions)
  numResults: 10,
  textChars: 1000,
  searchTimeoutMs: 60_000,
});

export const SPY = PRACTICE_FIELD_BENCHMARK_SYMBOL;
export const SECTOR_FUNDS = Object.freeze(Object.keys(PRACTICE_FIELD_FUNDS)
  .filter((s) => PRACTICE_FIELD_FUNDS[s].represents !== PRACTICE_FIELD_BROAD_MARKET)
  .map((symbol) => Object.freeze({ symbol, sector: PRACTICE_FIELD_FUNDS[symbol].represents })));
export const STOCKS = Object.freeze(CANDIDATE_UNIVERSE.filter(isUniverseStock));
export const MARKET = Object.freeze([SPY, ...SECTOR_FUNDS.map((f) => f.symbol)]);
export const ALL_SYMBOLS = Object.freeze([...MARKET, ...STOCKS.filter((s) => !MARKET.includes(s))]);
export const STOCK_LIST_SOURCE = 'The Ideas candidate base from code at git HEAD: the Mandate\'s curated list (mandateCandidateUniverse.js CANDIDATE_UNIVERSE) kept to the house universe (practiceField/symbols.js isUniverseStock). No production read: the close snapshot\'s pricing filter and the book\'s held names are not applied.';

// ── The calendar ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The last completed session at an instant, or { ok: false, reason }. */
export function nightAt(nowMs) {
  const now = new Date(nowMs);
  const today = toEtParts(now).dateStr;
  const r = expectedCompletedSession({ asOf: today, now });
  if (r.ok) return { ok: true, night: r.expected, today };
  if (r.reason === 'asOf_not_a_session') {
    const prev = getSessionForDate(today)?.previousEtDate ?? null;
    return prev ? { ok: true, night: prev, today } : { ok: false, reason: 'calendar_missing', today };
  }
  return { ok: false, reason: r.reason, today };
}

export const priorSession = (night) => getSessionForDate(night)?.previousEtDate ?? null;

/** The `n` sessions after `night` on the calendar of record, or null when the calendar runs out. */
export function sessionsAfter(night, n) {
  const out = [];
  let d = night;
  while (out.length < n) { d = nextSessionDateOf(d); if (!d) return null; out.push(d); }
  return out;
}

/** The `n` sessions before `night`, newest first, stopping where the calendar runs out. */
export function sessionsBefore(night, n) {
  const out = [];
  let d = night;
  while (out.length < n) { d = priorSession(d); if (!d) break; out.push(d); }
  return out;
}

/** Has the night's close plus settleMinutes passed at `nowMs`? */
export const settled = (night, nowMs) => {
  const s = getSessionForDate(night);
  return Boolean(s?.isTradingDay) && nowMs >= s.closeMs + SETTINGS.settleMinutes * 60_000;
};

export function captureOf(night, nowMs) {
  const etDate = toEtParts(new Date(nowMs)).dateStr;
  const daysLate = Math.round((Date.parse(`${etDate}T12:00:00Z`) - Date.parse(`${night}T12:00:00Z`)) / 86_400_000);
  return { capturedAt: new Date(nowMs).toISOString(), captureEtDate: etDate, capture: daysLate === 0 ? 'same_night' : 'late', daysLate };
}

export const shiftDays = (date, days) => new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

// ── A stock's row ───────────────────────────────────────────────────────────────────────────────────────────────────

/** A raw /eod/ payload as rows, oldest first, one per date: { date, close (adjusted, raw fallback), adjustedClose, rawClose, volume }. */
export function seriesOf(payload) {
  const raw = Array.isArray(payload) ? payload : [];
  const { rows, dropped } = mapDailyRows(raw);
  const seen = {};
  const out = [];
  for (const r of attachAdjustedClose(rows, raw)) {
    if (typeof r.date !== 'string' || seen[r.date]) continue;
    seen[r.date] = true;
    out.push({ date: r.date, close: r.close, adjustedClose: r.adjustedClose, rawClose: r.rawClose, volume: r.volume });
  }
  out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return { rows: out, dropped };
}

const rankOf = (value, values) => 1 + values.filter((v) => v > value).length;

/**
 * One symbol's row for the night, from its bars dated ON OR BEFORE the night only. `spyDates` (the benchmark's own
 * dates up to the night) names the sessions a stock is missing inside its window.
 */
export function rowOf(rows, night, spyDates = []) {
  const bars = rows.filter((r) => r.date <= night); // the one place later bars are cut away
  const last = bars.at(-1);
  if (!last || last.date !== night) return { status: 'no_bar_tonight', lastBar: last?.date ?? null };
  const win = bars.slice(-(SETTINGS.lookbackMoves + 1));
  const moves = [];
  for (let i = 1; i < win.length; i += 1) moves.push(win[i].close / win[i - 1].close - 1);
  const move = moves.at(-1) ?? null;
  const vols = win.slice(-SETTINGS.lookbackMoves).map((r) => r.volume).filter(Number.isFinite);
  const before = bars.slice(-(SETTINGS.volumeAvgSessions + 1), -1).map((r) => r.volume);
  const avg = before.length === SETTINGS.volumeAvgSessions && before.every(Number.isFinite) ? before.reduce((a, b) => a + b, 0) / before.length : null;
  const inWindow = spyDates.filter((d) => d >= win[0].date && d <= night);
  const have = {};
  for (const r of win) have[r.date] = true;
  return {
    status: 'ok', date: night,
    close: last.close, adjustedClose: last.adjustedClose, rawClose: last.rawClose, prevClose: win.at(-2)?.close ?? null,
    movePct: move === null ? null : move * 100,
    moveRank: move === null ? null : rankOf(Math.abs(move), moves.map(Math.abs)),
    movesCounted: moves.length,
    volume: Number.isFinite(last.volume) ? last.volume : null,
    avgVolume20: avg,
    volumeRatio: avg && Number.isFinite(last.volume) ? last.volume / avg : null,
    volumeRank: Number.isFinite(last.volume) ? rankOf(last.volume, vols) : null,
    volumesCounted: vols.length,
    missingSessions: inWindow.filter((d) => !have[d]),
  };
}

// ── Results timing and the picks ────────────────────────────────────────────────────────────────────────────────────

export const RESULT_WHEN = Object.freeze({ AFTER_PRIOR_CLOSE: 'after_prior_close', BEFORE_OPEN: 'before_open', AFTER_CLOSE: 'after_close', UNTIMED: 'untimed' });

/** The listed companies' calendar rows for the night, each with when it falls. Untimed rows are kept and never pick. */
export function resultsOf(rows, night, prior) {
  const out = [];
  for (const r of rows ?? []) {
    if (!STOCKS.includes(r.symbol)) continue;
    let when = null;
    if (r.reportDate === prior && r.timing === 'amc') when = RESULT_WHEN.AFTER_PRIOR_CLOSE;
    else if (r.reportDate === night && r.timing === 'bmo') when = RESULT_WHEN.BEFORE_OPEN;
    else if (r.reportDate === night && r.timing === 'amc') when = RESULT_WHEN.AFTER_CLOSE;
    else if (r.timing === null && (r.reportDate === night || r.reportDate === prior)) when = RESULT_WHEN.UNTIMED;
    if (when) out.push({ symbol: r.symbol, when, reportDate: r.reportDate, timing: r.timing, period: r.period, epsActual: r.epsActual, epsEstimate: r.epsEstimate });
  }
  return out;
}

/** The picked names, most unusual move first, at most maxPicks; and the names past the limit. */
export function picksOf(rows, results) {
  const all = [];
  for (const symbol of STOCKS) {
    const row = rows[symbol];
    if (row?.status !== 'ok') continue;
    const reasons = [];
    if (row.moveRank !== null && row.moveRank <= SETTINGS.topMoves) reasons.push('move');
    if (row.volumeRatio !== null && row.volumeRatio >= SETTINGS.volumeMultiple) reasons.push('volume');
    const mine = results.filter((r) => r.symbol === symbol && r.when !== RESULT_WHEN.UNTIMED);
    for (const r of mine) if (!reasons.includes(`results_${r.when}`)) reasons.push(`results_${r.when}`);
    if (reasons.length === 0) continue;
    all.push({ symbol, company: companyOf(symbol), reasons, movePct: row.movePct, moveRank: row.moveRank, volumeRatio: row.volumeRatio, volumeRank: row.volumeRank, results: mine });
  }
  const rankKey = (p) => p.moveRank ?? Number.MAX_SAFE_INTEGER;
  all.sort((a, b) => (rankKey(a) - rankKey(b)) || (Math.abs(b.movePct ?? 0) - Math.abs(a.movePct ?? 0)) || (a.symbol < b.symbol ? -1 : 1));
  return { picks: all.slice(0, SETTINGS.maxPicks).map((p, i) => ({ n: i + 1, ...p })), overLimit: all.slice(SETTINGS.maxPicks).map((p) => p.symbol) };
}

// ── The searches ────────────────────────────────────────────────────────────────────────────────────────────────────

const longDate = (d) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${d}T12:00:00Z`));

export function whyQuery(p, night) {
  const size = Math.abs(p.movePct).toFixed(1);
  if (size === '0.0') return `Why did ${p.company} (${p.symbol}) stock stay flat on ${longDate(night)}`;
  return `Why did ${p.company} (${p.symbol}) stock ${p.movePct < 0 ? 'fall' : 'rise'} ${size}% on ${longDate(night)}`;
}
export const resultsQuery = (p, night) => `${p.company} (${p.symbol}) earnings results ${longDate(night)}`;
export const newsQuery = (p) => `${p.company} (${p.symbol}) news`;

/** Founder's change 1: a name picked ONLY for a report after tonight's close has not moved on it yet. */
export const onlyAfterClose = (p) => p.reasons.length === 1 && p.reasons[0] === `results_${RESULT_WHEN.AFTER_CLOSE}`;

/** From 00:00 Eastern on the prior session's date to 23:59:59.999 Eastern on the night, never the capture time. */
export function windowOf(prior, night) {
  return { startPublishedDate: new Date(etWallClockToMs(prior, 0, 0)).toISOString(), endPublishedDate: new Date(etWallClockToMs(night, 23, 59) + 59_999).toISOString() };
}

export function bodyOf(query, window, text) {
  return {
    query, type: 'auto', numResults: SETTINGS.numResults, ...window,
    contents: text ? { text: { maxCharacters: SETTINGS.textChars }, highlights: true } : { highlights: true },
  };
}

/** Two searches per picked name, in pick order: A (why it moved, or its results) then B (its news). */
export function searchPlanOf(picks, night) {
  const out = [];
  for (const p of picks) {
    const n = String(p.n).padStart(2, '0');
    const results = onlyAfterClose(p) || p.movePct === null; // no move to ask about: ask about its results
    out.push({ label: `S${n}-A`, symbol: p.symbol, kind: results ? 'results' : 'why', query: results ? resultsQuery(p, night) : whyQuery(p, night) });
    out.push({ label: `S${n}-B`, symbol: p.symbol, kind: 'news', query: newsQuery(p) });
  }
  return out;
}

/**
 * Founder's change 2, the fitting rule. The first search's cost (with text) is projected over the plan; past the cap,
 * text is dropped for the night (decided here, measured on the second search); still past it, the least unusual names
 * lose both their searches. Returns how many names keep their searches.
 */
export function namesThatFit({ names, firstUsd, plainUsd, capUsd = SETTINGS.capUsd }) {
  if (plainUsd === undefined) return firstUsd * names * 2 <= capUsd + 1e-12 ? names : null;
  let keep = names;
  while (keep > 1 && firstUsd + plainUsd * (keep * 2 - 1) > capUsd + 1e-12) keep -= 1;
  return keep;
}

// ── The files ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** The file's content hash: the canonical hash of the file with `run.contentSha256` left out. */
export function hashOf(file) {
  const { contentSha256: _drop, ...run } = file.run ?? {};
  return canonicalContentHash({ ...file, run });
}
export const sealed = (file) => ({ ...file, run: { ...file.run, contentSha256: hashOf(file) } });
export const hashHolds = (file) => typeof file?.run?.contentSha256 === 'string' && file.run.contentSha256 === hashOf(file);

/** The outcome: the night's close and the next ten sessions', from ONE fetch, for every stock and fund. */
export function outcomeOf({ night, sessions, series, capture, runInfo }) {
  const closes = {};
  const missing = {};
  for (const symbol of ALL_SYMBOLS) {
    const byDate = {};
    for (const r of series[symbol] ?? []) byDate[r.date] = r;
    closes[symbol] = [night, ...sessions].map((date) => (byDate[date] ? { date, close: byDate[date].close, adjustedClose: byDate[date].adjustedClose, rawClose: byDate[date].rawClose } : { date, close: null, adjustedClose: null, rawClose: null }));
    const gaps = closes[symbol].filter((c) => c.close === null).map((c) => c.date);
    if (gaps.length) missing[symbol] = gaps;
  }
  return sealed({ schema: OUTCOME_SCHEMA, night, sessions, ...capture, closes, missing, run: runInfo });
}
