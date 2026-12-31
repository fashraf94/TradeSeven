// scripts/experiments/directions-exam-run/market.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE MARKET SNAPSHOT. A filled form reads two things from the app's market vendor: the
// chosen stock's last close (for a price test) and the report dates ahead (for the next check). The paid run may reach
// the model and the search only, so both are fetched ONCE, just before the sitting, by a command of its own
// (marketSnapshot.run.mjs) under the founder's own typed "go", and saved with a hash (the plan thread's ruling D1 of
// 27 Dec 2026). The run then answers the app's two reads from that file.
//
// THE KEY. The command reads one name, EODHD_API_KEY, and hands its value to the two requests and to nothing else: it is
// never printed, logged or written, and no message here carries an address. The paid run never holds that key and may not
// reach that host.
//
// ONE DAY. A snapshot is the New York day it was taken on. The run refuses to start with none, or with one of another
// day; and it refuses to start after 10:00 PM Central, so that it does not run into the next New York day.
//
// WHAT THE RUN ANSWERS. A company is in the snapshot when its close is. One that is not: "not in the snapshot", for its
// close and for its report dates (counted, and printed for each company chosen). A read for days outside the snapshot's
// own: refused as such, never answered as "no date". A company it holds with no report date ahead: no date, as the vendor would answer.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { gameUniverse } from '../../../api/_utils/sharedResearch/companies.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../../api/_utils/sharedResearch/sessionUniverse.js';
import { getPreviousSessionDate } from '../../../src/utils/marketCalendar.js';
import { envFileOf, loadKeys } from '../offered-directions-run/runtime.mjs';

/** The sitting's folder, outside the repository: the snapshot is a plain file here, and the runs' folders are under `runs`. */
export const SITTING_DIR = 'C:/Users/fashr/pd-measurements/leave-out-1';
export const RUNS_PARENT = `${SITTING_DIR}/runs`;
/** Dry runs are kept apart: a dry run stopped half made must not stand in a real run's way. */
export const DRY_RUNS_PARENT = `${SITTING_DIR}/dry-runs`;
export const MARKET_KEY_NAME = 'EODHD_API_KEY';
export const MARKET_SCHEMA = 'directions-exam-market-1';
export const MARKET_WINDOW_DAYS = 31; // the route's own window for report dates (shared-research.js; a dry run's rows hold it)
/** A snapshot with closes for fewer companies than this is not a whole one: three quarters of the wider list's 2,469. */
export const MARKET_LEAST_COMPANIES = 1850;
export const LAST_START_HOUR_CT = 22;

const EODHD = 'https://eodhd.com/api';
const DAY_MS = 86_400_000;
const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
const dayAfter = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);
const partsIn = (zone, ms) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
/** The New York day at a moment. */
export const nyDayOf = (ms) => { const p = partsIn('America/New_York', ms); return `${p.year}-${p.month}-${p.day}`; };
/** May a run start now? Not after 10:00 PM Central. */
export const mayStartAt = (ms) => Number(partsIn('America/Chicago', ms).hour) < LAST_START_HOUR_CT;

const ourSymbolOf = (code) => String(code ?? '').replace(/\.US$/i, '').replace(/\./g, '-').toUpperCase();
/** May a form of this sitting choose it? The app's own answer: the wider list, or the game's. */
export const mayBeChosen = (symbol) => RESEARCH_SESSION_UNIVERSE.has(symbol) || gameUniverse.has(symbol);
export const snapshotFileOf = (day, dir = SITTING_DIR) => path.join(dir, `market-snapshot.${day}.json`);
const sha256Of = (text) => createHash('sha256').update(text).digest('hex');
const bad = (why) => new Error(`directions exam: the market snapshot ${why}`);

/** A snapshot's shape, or a refusal that names the check. */
export function checkSnapshot(s) {
  const whole = s !== null && typeof s === 'object' && s.schema === MARKET_SCHEMA && isDay(s.day) && isDay(s.closeDate) && s.closeDate < s.day
    && s.closes !== null && typeof s.closes === 'object' && Object.keys(s.closes).length > 0 && s.earnings !== null && typeof s.earnings === 'object'
    && s.earnings.from === s.day && s.earnings.to === dayAfter(s.day, MARKET_WINDOW_DAYS) && s.earnings.dates !== null && typeof s.earnings.dates === 'object';
  if (!whole) throw bad('does not have the shape expected');
  if (Object.values(s.closes).some((c) => !Number.isFinite(c) || c <= 0)) throw bad('holds a close that is not a price');
  if (Object.values(s.earnings.dates).some((l) => !Array.isArray(l) || l.some((d) => !isDay(d)))) throw bad('holds a report date that is not a day');
  return s;
}

/**
 * Fetch the snapshot: two read-only requests. Throws on any answer that failed or cannot be read: a snapshot is whole or
 * not saved. No error carries an address (it would hold the key).
 */
export async function buildSnapshot({ apiKey, day, fetchImpl, onList = mayBeChosen, least = MARKET_LEAST_COMPANIES, nowIso, timeoutMs = 60_000 }) {
  if (typeof apiKey !== 'string' || apiKey === '') throw bad(`needs the key named ${MARKET_KEY_NAME}; nothing was fetched`);
  const closeDate = isDay(day) ? getPreviousSessionDate(day) : null;
  if (closeDate === null) throw bad('needs a day the market calendar covers; nothing was fetched');
  const key = encodeURIComponent(apiKey);
  const read = async (what, address) => {
    let res;
    try {
      res = await fetchImpl(address, { signal: AbortSignal.timeout(timeoutMs), redirect: 'error' });
    } catch (err) {
      // the reason's own code word only: an error's words could carry the address, and the key in it
      const why = [err?.cause?.code, err?.code, err?.name].find((c) => typeof c === 'string' && /^[A-Za-z][A-Za-z0-9_]{2,60}$/.test(c)) ?? 'no reason given';
      throw bad(`was not saved: the ${what} request got no answer (${why})`);
    }
    if (!res?.ok) throw bad(`was not saved: the ${what} request was answered ${Number.isInteger(res?.status) ? res.status : 'with nothing'}`);
    try {
      return await res.json();
    } catch {
      throw bad(`was not saved: the ${what} answer cannot be read`);
    }
  };
  const bulk = await read('closes', `${EODHD}/eod-bulk-last-day/US?date=${closeDate}&api_token=${key}&fmt=json`);
  if (!Array.isArray(bulk)) throw bad('was not saved: the closes answer cannot be read');
  const closes = {};
  for (const row of bulk) {
    const s = ourSymbolOf(row?.code);
    const close = Number(row?.close);
    if (row?.date === closeDate && Number.isFinite(close) && close > 0 && onList(s)) closes[s] = close;
  }
  if (Object.keys(closes).length < least) throw bad(`was not saved: it holds closes for ${Object.keys(closes).length} companies, and a whole one holds ${least} or more`);
  const to = dayAfter(day, MARKET_WINDOW_DAYS);
  const cal = await read('report dates', `${EODHD}/calendar/earnings?from=${day}&to=${to}&api_token=${key}&fmt=json`);
  const rows = Array.isArray(cal) ? cal : Array.isArray(cal?.earnings) ? cal.earnings : null;
  if (!rows) throw bad('was not saved: the report dates answer cannot be read');
  const dates = {};
  for (const row of rows) {
    const s = ourSymbolOf(row?.code);
    const d = row?.report_date;
    if (Object.hasOwn(closes, s) && isDay(d) && d >= day && d <= to) dates[s] = [...new Set([...(dates[s] ?? []), d])].sort();
  }
  if (Object.keys(dates).length === 0) throw bad('was not saved: it holds no report date at all');
  return checkSnapshot({ schema: MARKET_SCHEMA, day, fetchedAt: nowIso, closeDate, closes, earnings: { from: day, to, dates } });
}

/** Save it once: refused when that day's file is there. Returns the file and its SHA-256. */
export function saveSnapshot(snapshot, { dir = SITTING_DIR } = {}) {
  const file = snapshotFileOf(snapshot.day, dir);
  if (existsSync(file)) throw bad('of that day is saved already; it is fetched once');
  mkdirSync(dir, { recursive: true });
  const text = `${JSON.stringify(snapshot)}\n`;
  writeFileSync(file, text, { flag: 'wx' });
  return { file, sha256: sha256Of(text) };
}

/** The saved snapshot of `day`, checked. None, or one of another day: refused. */
export function openSnapshot({ day, dir = SITTING_DIR }) {
  const file = snapshotFileOf(day, dir);
  if (!existsSync(file)) throw bad(`of today (${day}, New York) is not in the sitting's folder; take it first, and nothing was sent`);
  const text = readFileSync(file, 'utf8');
  let snapshot;
  try { snapshot = JSON.parse(text); } catch { throw bad('cannot be read; nothing was sent'); }
  checkSnapshot(snapshot);
  if (snapshot.day !== day) throw bad(`is of another day than today (${day}, New York); nothing was sent`);
  return { snapshot, sha256: sha256Of(text), file };
}

/**
 * The command, whole (marketSnapshot.run.mjs only calls it): the go, the day, the key by name (the process's own, else
 * the main checkout's env file), the two requests, the file, its hash. `readEnvFile`, `fetchImpl` and `dir` are a test's.
 */
export async function snapshotCommand({ env, nowMs = Date.now(), readEnvFile = () => readFileSync(envFileOf(), 'utf8'), fetchImpl = globalThis.fetch, dir = SITTING_DIR, onList = mayBeChosen, least = MARKET_LEAST_COMPANIES, log = console.log }) {
  if (env.D3_FOUNDER_SAID_GO !== 'yes') throw bad('is fetched only after the founder\'s own typed "go" (D3_FOUNDER_SAID_GO=yes); nothing was fetched');
  const day = nyDayOf(nowMs);
  if (existsSync(snapshotFileOf(day, dir))) throw bad('of today is saved already; it is fetched once');
  const held = {};
  if (typeof env[MARKET_KEY_NAME] === 'string' && env[MARKET_KEY_NAME] !== '') held[MARKET_KEY_NAME] = env[MARKET_KEY_NAME];
  else loadKeys(readEnvFile(), held, [MARKET_KEY_NAME]);
  log(`[directions exam] key (name only): ${MARKET_KEY_NAME} ${held[MARKET_KEY_NAME] ? 'present' : 'missing'}`);
  const snapshot = await buildSnapshot({ apiKey: held[MARKET_KEY_NAME], day, fetchImpl, onList, least, nowIso: new Date(nowMs).toISOString() });
  const { file, sha256 } = saveSnapshot(snapshot, { dir });
  log(`[directions exam] the market snapshot of ${day}: the closes of ${snapshot.closeDate} for ${Object.keys(snapshot.closes).length} companies of the wider list; report dates to ${snapshot.earnings.to} for ${Object.keys(snapshot.earnings.dates).length}`);
  log(`[directions exam] saved to ${file}`);
  log(`[directions exam] SHA-256 ${sha256}`);
  return { file, sha256, day };
}

/**
 * The app's two market reads, answered from a snapshot. `note(what)` is called for each read: what was asked and how it
 * was answered.
 */
export function marketReaderOf(snapshot, note = () => {}) {
  const holds = (s) => Object.hasOwn(snapshot.closes, s); // a company is in the snapshot when it holds its close
  return {
    readLastClose: async ({ symbol, onOrBefore } = {}) => {
      const s = ourSymbolOf(symbol);
      const reason = !isDay(onOrBefore) || snapshot.closeDate > onOrBefore ? 'outside_the_snapshot' : holds(s) ? null : 'not_in_the_snapshot';
      note({ what: 'close', symbols: [s], missing: reason === 'not_in_the_snapshot' ? [s] : [], answer: reason ?? 'ok' });
      return reason ? { ok: false, reason } : { ok: true, close: snapshot.closes[s], date: snapshot.closeDate };
    },
    readEarningsDates: async ({ symbols = [], from, to } = {}) => {
      const list = [...new Set(symbols)];
      const missing = list.map(ourSymbolOf).filter((s) => !holds(s));
      const outside = !isDay(from) || !isDay(to) || from < snapshot.earnings.from || to > snapshot.earnings.to;
      const reason = outside ? 'outside_the_snapshot' : list.length > 0 && missing.length === list.length ? 'not_in_the_snapshot' : null;
      note({ what: 'report_dates', symbols: list.map(ourSymbolOf), missing: outside ? [] : missing, answer: reason ?? 'ok' });
      if (reason) return { ok: false, reason };
      const dates = {};
      for (const symbol of list) {
        const s = ourSymbolOf(symbol);
        const found = (Object.hasOwn(snapshot.earnings.dates, s) ? snapshot.earnings.dates[s] : []).filter((d) => d >= from && d <= to);
        if (found.length > 0) dates[symbol] = found;
      }
      return { ok: true, dates };
    },
  };
}
