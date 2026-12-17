#!/usr/bin/env node
// scripts/daily-bars-probe.mjs
//
// Beta task 5.1 — RUN STOP 1's PROBE (founder ruling Q-3 of 16 Dec 2026). Read-only: it writes nothing to the
// database or to disk. It makes three vendor downloads and reads the usage counter before and after:
//   1. the whole-market file for the latest completed session, by its date;
//   2. the same file for 2 Jan 2026, by its date (does a dated file come back re-adjusted?);
//   3. the splits file for the latest completed session (does it exist?);
// and prints, for the founder's report: the fields of a real row; how share classes are spelled; how many of the 2,469
// the file held and which it lacked, with reasons; the whole file's size and hash; what the downloads cost by the
// usage counter; whether the 2 Jan file's adjusted closes differ from its closes; the splits file's answer.
//
// THE KEY (rule 10; ruling Q-12): read from the environment (the project's .env.local through scripts/loadLocalEnv.js,
// loaded only with --go and only after the arguments are checked) and handed to api/_utils/dailyBars/fetch.js, which
// alone puts it into an address. Every printed line is also checked for it. The usage counter's account name and email
// are never read out of its answer (fetch.js readUsageCounter keeps counts only), so never printed, logged or saved.
//
// Usage:
//   node scripts/daily-bars-probe.mjs                     print the calls it would make; no request, no key read
//   node scripts/daily-bars-probe.mjs --go                make them (only after the founder's go at run stop 1)
//   node scripts/daily-bars-probe.mjs --go --each         also read the usage counter between downloads (each costs 0)
//   --session=YYYY-MM-DD                                   the session for calls 1 and 3 (default: the latest completed)
// Exit codes: 0 done; 2 bad arguments; 4 no key; 1 a failure the probe could not report.

import process from 'node:process';
import path from 'node:path';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { downloadSessionFile, readUsageCounter, requestOf } from '../api/_utils/dailyBars/fetch.js';
import { keepOurRows, barsOfNight, countDated, lackCounts } from '../api/_utils/dailyBars/file.js';
import { dayFileOf } from '../api/_utils/dailyBars/store.js';
import { latestFetchableSession } from '../api/_utils/dailyBars/run.js';
import { LIST_STOCKS, SECTOR_FUNDS, MARKET_FUNDS, listRecord } from '../api/_utils/dailyBars/list.js';
import { ourSymbolOfCode } from '../api/_utils/dailyBars/symbols.js';
import { LACK_REASONS, FIRST_SESSION } from '../api/_utils/dailyBars/constants.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_KEY: 4 });
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const FUNDS = [...SECTOR_FUNDS, ...MARKET_FUNDS];
const SHARE_CLASSES = LIST_STOCKS.filter((s) => s.includes('-'));
/** The cost of one download is not recorded anywhere in the repo: ASSUMED, and measured by this probe. */
const ASSUMED_COST_PER_DOWNLOAD = 100;

/** Known arguments only; anything else is refused before the key is looked up. */
export function parseArgs(argv) {
  const out = { go: false, each: false, session: null };
  for (const a of argv) {
    if (a === '--go') out.go = true;
    else if (a === '--each') out.each = true;
    else if (a.startsWith('--session=') && DATE_RE.test(a.slice(10))) out.session = a.slice(10);
    else return { ok: false, error: `unknown or malformed argument: ${a.slice(0, 40)}` };
  }
  return { ok: true, ...out };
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

/** A whole-market file, summarised for the report. */
export function summarizeEod(download, session) {
  const payload = download.payload;
  const ours = keepOurRows(payload);
  if (!ours.ok) return { request: download.request, bytes: download.bytes, sha256: download.sha256, ok: false, reason: ours.reason };
  const { bars, lacked } = barsOfNight({ rows: ours.rows, session, fetchedAt: download.fetchedAt });
  const dates = {};
  for (const r of payload) dates[r?.date] = (dates[r?.date] ?? 0) + 1;
  const codesOf = (sym) => ours.rows.filter((r) => ourSymbolOfCode(r?.code) === sym).map((r) => r.code);
  const sampleRow = ours.rows.find((r) => ourSymbolOfCode(r?.code) === 'AAPL') ?? ours.rows[0] ?? null;
  const fit = dayFileOf({ session, download, rows: ours.rows, rowCount: ours.rowCount, list: listRecord() });
  return {
    request: download.request,
    fetchedAt: download.fetchedAt,
    readMs: download.readMs,
    file: { rowCount: ours.rowCount, bytes: download.bytes, sha256: download.sha256 },
    fields: fieldsOf(payload),
    datesInFile: Object.fromEntries(Object.entries(dates).sort((a, b) => b[1] - a[1]).slice(0, 5)),
    sampleRow,
    shareClassCodes: Object.fromEntries(SHARE_CLASSES.map((s) => [s, codesOf(s)])),
    rowsKept: ours.rows.length,
    keptRowsBytes: fit.rowsBytes,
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

/** Do our rows' adjusted closes differ from their closes (a file re-adjusted since its day)? */
export function adjustedCheck(payload) {
  const ours = keepOurRows(payload);
  const out = { rows: ours.rows.length, equal: 0, differ: 0, missing: 0, largest: [] };
  const diffs = [];
  for (const r of ours.rows) {
    const c = r?.close;
    const a = r?.adjusted_close;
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
  const ours = keepOurRows(payload);
  return {
    request: download.request,
    bytes: download.bytes,
    sha256: download.sha256,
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
  const safe = (line) => String(line).split(apiKey).join('[key]');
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
      if (c.session === FIRST_SESSION) out(`${i}. ${c.label}: adjusted close against close, our rows`, adjustedCheck(download.payload));
    }
  }
  const first = usage[0]?.apiRequests;
  const last = usage[usage.length - 1]?.apiRequests;
  out('usage, in order', usage);
  out('cost of the run by the usage counter', {
    before: first ?? null,
    after: last ?? null,
    spent: typeof first === 'number' && typeof last === 'number' ? last - first : null,
    note: 'a counter that resets at the vendor\'s midnight between the two reads makes `spent` wrong; apiRequestsDate shows it',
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
