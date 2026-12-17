// scripts/experiments/agent-evals/e2-research-exam/fetchMarketSnapshot.mjs
//
// The research form's exam — THE MARKET SNAPSHOT, FETCHED ONCE before the first form sitting (beta task 1.2; the
// founder's ruling R4: "one saved earnings snapshot, hashed, used by both sittings. Fetch it once before the sitting,
// read-only. If that needs a production credential, stop and ask"). It does: the EODHD key. So this file is only RUN
// after the founder's word, with the key he names in the process's environment (EODHD_API_KEY); nothing here reads a
// key file.
//
// Two read-only requests to EODHD, nothing written anywhere but the snapshot file:
//   1. the last close of every US stock on the closing day before the sitting (`eod-bulk-last-day/US`), kept for the
//      symbols of the game list and the research list;
//   2. every US earnings date from the sitting's first day to 31 days later (`calendar/earnings`), the window the
//      route's next-check read asks for (shared-research.js FORM_EARNINGS_WINDOW_DAYS), kept for the same symbols.
// The snapshot is written to scripts/output/agent-evals/e2-research-exam/sittings/form-market-snapshot.json, refused
// when it is already there (once only), and its SHA-256 printed; each form sitting pins that hash in its modes.json.
//
//   EODHD_API_KEY=<the founder's> node scripts/experiments/agent-evals/e2-research-exam/fetchMarketSnapshot.mjs 2026-12-11

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_TICKERS } from '../../../../api/_utils/rankingConfig.js';
import { RESEARCH_DIRECTORY } from '../../../../api/_utils/researchDirectory.js';
import { getSessionForDate } from '../../../../src/utils/marketCalendar.js';
import { OUTPUT_ROOT } from './definitions.mjs';
import { SNAPSHOT_SCHEMA, checkSnapshot, snapshotSha256 } from './formSeams.mjs';
import { ownSnapshotFileOf, isDirectionsSitting, DIRECTIONS_A_RULES } from './formDefinitions.mjs';

/**
 * Review C5: E2_SNAPSHOT_SITTING names a sitting whose rules say it takes its own snapshot (directions-a), or nothing (the
 * form sittings' shared one): anything else is refused before the fetch, so a typo costs no call and writes nothing.
 */
export function checkSnapshotSitting(sitting) {
  if (sitting === null) return null;
  if (isDirectionsSitting(sitting) && DIRECTIONS_A_RULES.marketSnapshot === 'own') return sitting;
  throw new Error(`e2: E2_SNAPSHOT_SITTING names no sitting with its own market snapshot (${JSON.stringify(sitting)}); nothing fetched or written`);
}

const EODHD = 'https://eodhd.com/api';
const DAY_MS = 86_400_000;
const WINDOW_DAYS = 31;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const dayAfter = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** The symbols kept: the game list and the research list (both write a class share with a dash, BRK-B, as EODHD does). */
export const snapshotSymbols = () => new Set([...ALL_TICKERS, ...Object.keys(RESEARCH_DIRECTORY)]);
const ourSymbolOf = (code) => String(code ?? '').replace(/\.US$/i, '').replace(/\./g, '-').toUpperCase();

/** The closing day before `firstDay` on the calendar of record (null when the calendar does not cover it). */
export function closeDayBefore(firstDay, getSession = getSessionForDate) {
  for (let i = 1; i <= 10; i += 1) {
    const d = dayAfter(firstDay, -i);
    try { if (getSession(d)?.isTradingDay === true) return d; } catch { return null; }
  }
  return null;
}

/**
 * Build the snapshot. `firstDay`: the sitting's first day (YYYY-MM-DD); `closeDate`: the closing day before it;
 * `fetchImpl`: fetch (a test passes its own). Throws on any failed or unreadable answer: a snapshot is whole or not saved.
 */
export async function buildMarketSnapshot({ apiKey, firstDay, closeDate, fetchImpl = globalThis.fetch, symbols = snapshotSymbols(), nowIso = new Date().toISOString() }) {
  if (!apiKey) throw new Error('e2: no EODHD key in the environment (EODHD_API_KEY); nothing fetched');
  if (!isDay(firstDay) || !isDay(closeDate) || closeDate >= firstDay) throw new Error('e2: the snapshot needs the sitting\'s first day and the closing day before it');
  const key = encodeURIComponent(apiKey);
  const read = async (url, what) => {
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(60_000) });
    if (!res?.ok) throw new Error(`e2: EODHD ${what} answered ${res?.status ?? 'nothing'}; nothing saved`);
    return res.json();
  };
  const bulk = await read(`${EODHD}/eod-bulk-last-day/US?date=${closeDate}&api_token=${key}&fmt=json`, 'closes');
  if (!Array.isArray(bulk)) throw new Error('e2: EODHD closes unreadable; nothing saved');
  const closes = {};
  for (const row of bulk) {
    const s = ourSymbolOf(row?.code);
    const close = Number(row?.close);
    if (symbols.has(s) && row?.date === closeDate && Number.isFinite(close) && close > 0) closes[s] = close;
  }
  const to = dayAfter(firstDay, WINDOW_DAYS);
  const cal = await read(`${EODHD}/calendar/earnings?from=${firstDay}&to=${to}&api_token=${key}&fmt=json`, 'earnings');
  const rows = Array.isArray(cal) ? cal : Array.isArray(cal?.earnings) ? cal.earnings : null;
  if (!rows) throw new Error('e2: EODHD earnings unreadable; nothing saved');
  const dates = {};
  for (const row of rows) {
    const s = ourSymbolOf(row?.code);
    const d = row?.report_date;
    if (symbols.has(s) && isDay(d) && d >= firstDay && d <= to) dates[s] = [...new Set([...(dates[s] ?? []), d])].sort();
  }
  return checkSnapshot({
    schema: SNAPSHOT_SCHEMA, source: 'EODHD eod-bulk-last-day/US and calendar/earnings, read once', fetchedAt: nowIso,
    closeDate, closes, earnings: { from: firstDay, to, dates },
  });
}

/**
 * Save it once: refused when the file is there. Returns the file and its SHA-256. Beta task 1.5, session 2: a sitting
 * with its own snapshot (directions-a, formDefinitions.mjs `marketSnapshot: 'own'`) keeps it in its own folder,
 * apart from the one the form sittings share (`sitting`).
 */
export function saveMarketSnapshot(snapshot, { outRoot = OUTPUT_ROOT, sitting = null } = {}) {
  const file = checkSnapshotSitting(sitting) ? ownSnapshotFileOf(outRoot, sitting) : path.join(outRoot, 'sittings', 'form-market-snapshot.json');
  if (existsSync(file)) throw new Error(`e2: ${file} is already saved (the snapshot is fetched once); nothing written`);
  mkdirSync(path.dirname(file), { recursive: true });
  const text = `${JSON.stringify(snapshot, null, 2)}\n`;
  writeFileSync(file, text, { flag: 'wx' });
  return { file, sha256: snapshotSha256(text) };
}

// run as a script (never on import)
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const firstDay = process.argv[2];
  const closeDate = process.argv[3] ?? closeDayBefore(firstDay);
  // E2_SNAPSHOT_SITTING names a sitting with its own snapshot (directions-a); unset, the form sittings' shared one.
  // Checked before the fetch (review C5)
  const sitting = checkSnapshotSitting(process.env.E2_SNAPSHOT_SITTING || null);
  const snapshot = await buildMarketSnapshot({ apiKey: process.env.EODHD_API_KEY, firstDay, closeDate });
  const { file, sha256 } = saveMarketSnapshot(snapshot, { sitting });
  console.log(`[e2] market snapshot: ${Object.keys(snapshot.closes).length} closes on ${closeDate}, earnings dates for ${Object.keys(snapshot.earnings.dates).length} symbols ${firstDay} to ${snapshot.earnings.to}`);
  console.log(`[e2] written to ${file}; SHA-256 ${sha256}`);
}
