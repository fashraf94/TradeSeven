#!/usr/bin/env node
// scripts/daily-bars-probe.mjs
//
// Beta task 5.1 — RUN STOP 1's PROBE (founder ruling Q-3 of 16 Dec 2026). Read-only: it writes nothing to the
// database or to disk. It makes three vendor downloads and reads the usage counter before and after:
//   1. the whole-market file for the latest completed session, by its date;
//   2. the same file for 2 Jan 2026, by its date (does a dated file come back re-adjusted?);
//   3. the splits file for the latest completed session (does it exist?);
// and prints, for the founder's report: the fields of a real row; how share classes are spelled (every code in the
// whole file that looks like one of our 17, mapped or not); how many of the 2,469 the file held and which it lacked,
// with reasons; the ready check's counts; the whole file's size and hash; what the downloads cost by the usage counter
// (with two reads, the total only; with --each, each download's); for EACH whole-market file, how many of our rows'
// adjusted closes differ from their closes (the latest file: Phase 0's premise that they are equal; 2 Jan: whether a
// dated file comes back re-adjusted); the splits file's answer. Times are printed in UTC and in US Central.
//
// THE KEY (rule 10; ruling Q-12): read from the environment (the project's .env.local through scripts/loadLocalEnv.js,
// loaded only with --go and only after the arguments are checked) and handed to api/_utils/dailyBars/fetch.js, which
// alone puts it into an address. Every printed line is also checked for it, as written and as a URL or JSON string
// would carry it. A refused argument is never echoed (a key pasted by mistake stays unprinted). The usage counter's account name and email
// are never read out of its answer (fetch.js readUsageCounter keeps counts only), so never printed, logged or saved.
//
// Usage:
//   node scripts/daily-bars-probe.mjs                     print the calls it would make; no request, no key read
//   node scripts/daily-bars-probe.mjs --go                make them (only after the founder's go at run stop 1)
//   node scripts/daily-bars-probe.mjs --go --each         also read the usage counter between downloads (ASSUMED to
//                                                          cost 0 each), so each download's cost is measured
//   --session=YYYY-MM-DD                                   the session for calls 1 and 3 (default: the latest completed);
//                                                          refused unless the calendar names it a session after 2 Jan 2026
//                                                          whose file is final
// Exit codes: 0 done; 2 bad arguments; 4 no key; 1 a failure the probe could not report.

import process from 'node:process';
import path from 'node:path';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { downloadSessionFile, readUsageCounter, requestOf } from '../api/_utils/dailyBars/fetch.js';
import { keepOurRows, barOfRow, barsOfNight, countDated, lackCounts } from '../api/_utils/dailyBars/file.js';
import { dayFileOf } from '../api/_utils/dailyBars/store.js';
import { latestFetchableSession, readinessOf } from '../api/_utils/dailyBars/run.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS, listRecord } from '../api/_utils/dailyBars/list.js';
import { ourSymbolOfCode } from '../api/_utils/dailyBars/symbols.js';
import { LACK_REASONS, FIRST_SESSION, FILE_FINAL_AFTER_MS } from '../api/_utils/dailyBars/constants.js';
import { getSessionForDate } from '../api/_utils/marketSchedule.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_KEY: 4 });
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FUNDS = [...SECTOR_FUNDS, ...MARKET_FUNDS];
const SHARE_CLASSES = LIST_STOCKS.filter((s) => s.includes('-'));
/** The cost of one download is not recorded anywhere in the repo: ASSUMED, and measured by this probe. */
const ASSUMED_COST_PER_DOWNLOAD = 100;

/** Known arguments only; anything else is refused before the key is looked up, and never echoed (only its place). */
export function parseArgs(argv) {
  const out = { go: false, each: false, session: null };
  for (const [i, a] of argv.entries()) {
    if (a === '--go') out.go = true;
    else if (a === '--each') out.each = true;
    else if (typeof a === 'string' && a.startsWith('--session=') && DATE_RE.test(a.slice(10))) out.session = a.slice(10);
    else return { ok: false, error: `unknown or malformed argument (argument ${i + 1}; not shown)` };
  }
  return { ok: true, ...out };
}

/** A --session the probe will spend downloads on: a session of the calendar, after 2 Jan 2026, whose file is final. */
export function sessionAllowed(session, at) {
  if (!(session > FIRST_SESSION)) return false;
  const s = getSessionForDate(session);
  return Boolean(s?.isTradingDay) && at.getTime() >= s.closeMs + FILE_FINAL_AFTER_MS;
}

/** A time in US Central, for the founder's report (rule 12). */
export function centralOf(iso) {
  if (typeof iso !== 'string') return null;
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', timeZoneName: 'short' }).format(new Date(iso));
}

/** The calls, in order. */
export function planOf({ session, each }) {
  const calls = [{ kind: 'usage', label: 'usage counter, before' }];
  const downloads = [
    { kind: 'eod', session, label: `whole-market file, ${session}` },
    { kind: 'eod', session: FIRST_SESSION, label: `whole-market file, ${FIRST_SESSION}` },
    { kind: 'splits', session, label: `splits file, ${session}` },
  ];
  downloads.forEach((d, i) => {
    calls.push(d);
    if (each && i < downloads.length - 1) calls.push({ kind: 'usage', label: `usage counter, after download ${i + 1}` });
  });
  calls.push({ kind: 'usage', label: 'usage counter, after' });
  return calls;
}

/** Field name → how many rows carry it. */
function fieldsOf(rows) {
  const counts = {};
  for (const r of rows) for (const k of Object.keys(r ?? {})) counts[k] = (counts[k] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort());
}

/**
 * Every code in the whole file that could spell one of our share classes: the class's root and letter with any one
 * separator or none (BRK-B, BRK.B, BRK/B, BRKB), with or without `.US`; mapped by symbols.js or not, so a spelling the
 * map cannot read shows here instead of reading as "not traded".
 */
export function shareClassSpellings(payload) {
  const out = {};
  for (const s of SHARE_CLASSES) {
    const [root, letter] = s.split('-');
    const re = new RegExp(`^${root}[^A-Z0-9]?${letter}(\\.US)?$`, 'i');
    out[s] = (Array.isArray(payload) ? payload : []).map((r) => r?.code).filter((c) => typeof c === 'string' && re.test(c));
  }
  return out;
}

/** A whole-market file, summarised for the report. */
export function summarizeEod(download, session) {
  const payload = download.payload;
  const ours = keepOurRows(download);
  if (!ours.ok) return { request: download.request, bytes: download.bytes, sha256: download.sha256, ok: false, reason: ours.reason };
  const { bars, lacked } = barsOfNight({ rows: ours.rows, session, fetchedAt: download.fetchedAt });
  const dates = {};
  for (const r of payload) dates[r?.date] = (dates[r?.date] ?? 0) + 1;
  const codesOf = (sym) => ours.rows.filter((r) => ourSymbolOfCode(r?.code) === sym).map((r) => r.code);
  const sampleIndex = Math.max(0, ours.rows.findIndex((r) => ourSymbolOfCode(r?.code) === 'AAPL'));
  const fit = dayFileOf({ session, download, rowTexts: ours.rowTexts, rowCount: ours.rowCount, list: listRecord() });
  return {
    request: download.request,
    fetchedAt: download.fetchedAt,
    fetchedAtCentral: centralOf(download.fetchedAt),
    readMs: download.readMs,
    file: { rowCount: ours.rowCount, bytes: download.bytes, sha256: download.sha256 },
    fields: fieldsOf(payload),
    datesInFile: Object.fromEntries(Object.entries(dates).sort((a, b) => b[1] - a[1]).slice(0, 5)),
    sampleRow: ours.rows[sampleIndex] ?? null,
    sampleRowText: ours.rowTexts[sampleIndex] ?? null,
    shareClassCodes: Object.fromEntries(SHARE_CLASSES.map((s) => [s, codesOf(s)])),
    shareClassSpellingsInFile: shareClassSpellings(payload),
    readiness: readinessOf(ours.rows, session),
    rowsKept: ours.rows.length,
    // session 2, ruling 9: a fitting file's size is on its document (run stop 1 printed this empty)
    keptRowsBytes: fit.ok ? fit.doc.rowsBytes : fit.rowsBytes,
    keptRowsFitOneDocument: fit.ok,
    stocks: {
      size: LIST_STOCKS.length,
      dated: countDated(ours.rows, session, LIST_STOCKS),
      withBar: LIST_STOCKS.filter((s) => Object.hasOwn(bars, s)).length,
      lacking: lackCounts(lacked, LIST_STOCKS, LACK_REASONS),
      lacked: LIST_STOCKS.filter((s) => Object.hasOwn(lacked, s)).map((s) => [s, lacked[s]]),
    },
    funds: {
      size: FUNDS.length,
      withBar: FUNDS.filter((s) => Object.hasOwn(bars, s)).length,
      lacked: FUNDS.filter((s) => Object.hasOwn(lacked, s)).map((s) => [s, lacked[s]]),
    },
  };
}

/**
 * Do our rows' adjusted closes differ from their closes (a file re-adjusted since its day)? Each row is read as the
 * nightly job reads it (file.js barOfRow, the existing mapper), so a price sent as text counts as the job would count it.
 */
export function adjustedCheck(download) {
  const ours = keepOurRows(download);
  const out = { rows: ours.rows.length, equal: 0, differ: 0, missing: 0, largest: [] };
  const diffs = [];
  for (const r of ours.rows) {
    const bar = barOfRow(r, null);
    const c = bar?.close;
    const a = bar?.adjustedClose;
    if (typeof c !== 'number' || typeof a !== 'number' || !(c > 0) || !(a > 0)) { out.missing += 1; continue; }
    if (c === a) { out.equal += 1; continue; }
    out.differ += 1;
    diffs.push({ code: r.code, close: c, adjusted_close: a, ratio: Number((a / c).toFixed(6)) });
  }
  out.largest = diffs.sort((x, y) => Math.abs(y.ratio - 1) - Math.abs(x.ratio - 1)).slice(0, 8);
  return out;
}

/** The splits file: what came back, and the rows for our symbols. */
export function summarizeSplits(download) {
  const payload = download.payload;
  if (!Array.isArray(payload)) return { request: download.request, bytes: download.bytes, isArray: false, payloadType: typeof payload, keys: payload && typeof payload === 'object' ? Object.keys(payload).slice(0, 10) : null };
  const ours = keepOurRows(download);
  return {
    request: download.request,
    bytes: download.bytes,
    sha256: download.sha256,
    fetchedAtCentral: centralOf(download.fetchedAt),
    rowCount: payload.length,
    fields: fieldsOf(payload),
    firstRows: payload.slice(0, 5),
    ourRows: ours.rows,
  };
}

/**
 * The probe. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import.
 *
 * @param {{ argv: string[], env: object, fetchImpl: Function, loadEnv: () => Promise<void>, print: (line: string) => void, now: () => Date }} deps
 */
export async function runProbe({ argv, env, fetchImpl, loadEnv, print, now }) {
  const args = parseArgs(argv);
  if (!args.ok) {
    print(`daily-bars-probe: ${args.error}`);
    print('usage: node scripts/daily-bars-probe.mjs [--go] [--each] [--session=YYYY-MM-DD]');
    return EXIT.BAD_ARGS;
  }
  if (args.session && !sessionAllowed(args.session, now())) {
    print('daily-bars-probe: --session must be a session of the calendar after 2026-01-02 whose file is final (no request made)');
    return EXIT.BAD_ARGS;
  }
  const target = args.session ? { ok: true, session: args.session } : latestFetchableSession(now());
  if (!target.ok) {
    print('daily-bars-probe: the calendar names no completed session for today; give --session=YYYY-MM-DD');
    return EXIT.BAD_ARGS;
  }
  const calls = planOf({ session: target.session, each: args.each });
  const downloads = calls.filter((c) => c.kind !== 'usage').length;
  print(`daily-bars-probe: ${downloads} downloads (ASSUMED ${ASSUMED_COST_PER_DOWNLOAD} calls each, about ${downloads * ASSUMED_COST_PER_DOWNLOAD}) and ${calls.length - downloads} usage reads (ASSUMED 0 each). Writes nothing.`);
  calls.forEach((c, i) => print(`  ${i + 1}. ${c.label}${c.kind === 'usage' ? '' : `  ${requestOf(c.session, c.kind)}`}`));
  if (!args.go) {
    print('daily-bars-probe: no request made. Run again with --go only after the founder\'s go at run stop 1.');
    return EXIT.OK;
  }

  await loadEnv();
  const apiKey = env.EODHD_API_KEY;
  if (typeof apiKey !== 'string' || apiKey.length === 0) {
    print('daily-bars-probe: EODHD_API_KEY is not set (no request made)');
    return EXIT.NO_KEY;
  }
  const forms = [...new Set([apiKey, encodeURIComponent(apiKey), JSON.stringify(apiKey).slice(1, -1)])].sort((a, b) => b.length - a.length);
  const safe = (line) => forms.reduce((text, form) => text.split(form).join('[key]'), String(line));
  const out = (label, value) => print(safe(`${label}\n${JSON.stringify(value, null, 2)}`));

  const usage = [];
  let i = 0;
  for (const c of calls) {
    i += 1;
    if (c.kind === 'usage') {
      try {
        const u = await readUsageCounter({ apiKey, fetchImpl });
        usage.push({ label: c.label, ...u });
        out(`${i}. ${c.label}`, u);
      } catch (e) {
        usage.push({ label: c.label, failed: e?.reason ?? 'request_failed', status: e?.status ?? null });
        out(`${i}. ${c.label}: FAILED`, { reason: e?.reason ?? 'request_failed', status: e?.status ?? null });
      }
      continue;
    }
    let download;
    try {
      download = await downloadSessionFile({ session: c.session, kind: c.kind, apiKey, fetchImpl, now });
    } catch (e) {
      out(`${i}. ${c.label}: FAILED`, { request: requestOf(c.session, c.kind), reason: e?.reason ?? 'request_failed', status: e?.status ?? null });
      continue;
    }
    if (c.kind === 'splits') out(`${i}. ${c.label}`, summarizeSplits(download));
    else {
      out(`${i}. ${c.label}`, summarizeEod(download, c.session));
      out(`${i}. ${c.label}: adjusted close against close, our rows`, adjustedCheck(download));
    }
  }
  const first = usage[0]?.apiRequests;
  const last = usage[usage.length - 1]?.apiRequests;
  out('usage, in order', usage);
  const steps = [];
  for (let k = 1; k < usage.length; k += 1) {
    const a = usage[k - 1]?.apiRequests;
    const b = usage[k]?.apiRequests;
    steps.push({ between: `${usage[k - 1].label} -> ${usage[k].label}`, spent: typeof a === 'number' && typeof b === 'number' ? b - a : null });
  }
  out('cost of the run by the usage counter', {
    before: first ?? null,
    after: last ?? null,
    spent: typeof first === 'number' && typeof last === 'number' ? last - first : null,
    eachStep: args.each ? steps : 'not measured: two reads give the total only (run with --each to measure each download)',
    note: 'a counter that resets at the vendor\'s midnight between two reads makes a step wrong; apiRequestsDate shows it',
  });
  return EXIT.OK;
}

/** Is this module the entry point? (A three-line check; the scripts that export one carry unrelated graphs.) */
const realOr = (p) => { try { return realpathSync(p); } catch { return path.resolve(p); } };
export const isDirectRun = (moduleUrl, argv1) => typeof argv1 === 'string' && argv1.length > 0 && realOr(fileURLToPath(moduleUrl)) === realOr(argv1);

if (isDirectRun(import.meta.url, process.argv[1])) {
  runProbe({
    argv: process.argv.slice(2),
    env: process.env,
    fetchImpl: globalThis.fetch,
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('daily-bars-probe: failed\n'); process.exitCode = EXIT.FAILED; });
}
