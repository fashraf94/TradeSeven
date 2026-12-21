// api/_utils/dailyBars/fetch.js
//
// Beta task 5.1 — THE ONE DOWNLOAD: the vendor's whole-market file for ONE session, asked for by its date
// (`/eod-bulk-last-day/US?date=YYYY-MM-DD`, the form the research exam's snapshot used on 10 Dec,
// scripts/experiments/agent-evals/e2-research-exam/fetchMarketSnapshot.mjs:71). `kind: 'splits'` asks the same
// endpoint for the session's splits (`type=splits`): run stop 1 (17 Dec 2026) found it, at 100 calls like the prices
// file, and the founder's ruling 2 of that day makes it the night's second download.
//
// downloadSymbolSplits asks for ONE STOCK's own splits list (`/splits/{CODE}.US?from=&to=`, the endpoint the mandate
// snapshot already calls, mandateUniverseSnapshot.js:443). The backfill asks it only for a stock its ratio scan flags
// (the founder's go of 17 Dec 2026, §2); its cost is ASSUMED 1 call (constants.js CALLS).
//
// The key (rule 10) is the caller's argument, read from the environment by the process that needs it. It is put
// into the request address here and nowhere else: the stored and returned `request` is built WITHOUT it, and no
// error message is built from the address, the response or the error it replaces, because a fetch failure can carry
// the address and the address carries the key.
//
// The body is read as bytes, hashed and measured, then decoded as UTF-8 and parsed. The decoded text is returned
// beside the parsed value, so our rows can be kept as the vendor wrote them (file.js keepOurRows; ruling Q-13).
// Nothing is cached and nothing is written. The size and the hash are of the body as received by the process: after
// any transfer compression is undone.

import { createHash } from 'node:crypto';
import { VENDOR_BASE, DOWNLOAD_TIMEOUT_MS } from './constants.js';
import { vendorCodeOf } from './symbols.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = Object.freeze(['eod', 'splits']);

/** A download that did not give a readable file. `reason` is one of the words below; the message never holds the address. */
export class DailyBarsDownloadError extends Error {
  constructor(reason, status = null) {
    super(`daily bars download: ${reason}${status === null ? '' : ` ${status}`}`);
    this.name = 'DailyBarsDownloadError';
    this.reason = reason;
    this.status = status;
  }
}
export const DOWNLOAD_FAILURES = Object.freeze(['request_failed', 'http_status', 'body_unreadable', 'not_json']);

/** The request as it may be stored and printed: the path and its query, never the key. */
export function requestOf(session, kind = 'eod') {
  return `/api/eod-bulk-last-day/US?${kind === 'splits' ? 'type=splits&' : ''}date=${session}&fmt=json`;
}

/**
 * Download one session's file.
 *
 * @param {{ session: string, kind?: 'eod'|'splits', apiKey: string, fetchImpl?: Function, timeoutMs?: number, now?: () => Date }} args
 * @returns {Promise<{ payload: *, text: string, bytes: number, sha256: string, fetchedAt: string, request: string, readMs: number }>}
 */
export async function downloadSessionFile({ session, kind = 'eod', apiKey, fetchImpl = globalThis.fetch, timeoutMs = DOWNLOAD_TIMEOUT_MS, now = () => new Date() } = {}) {
  if (typeof session !== 'string' || !DATE_RE.test(session)) throw new TypeError('downloadSessionFile: `session` must be YYYY-MM-DD');
  if (!KINDS.includes(kind)) throw new TypeError("downloadSessionFile: `kind` must be 'eod' or 'splits'");
  if (typeof apiKey !== 'string' || apiKey.length === 0) throw new TypeError('downloadSessionFile: no vendor key');
  const request = requestOf(session, kind);
  const url = `${VENDOR_BASE}/eod-bulk-last-day/US?${kind === 'splits' ? 'type=splits&' : ''}date=${session}&api_token=${encodeURIComponent(apiKey)}&fmt=json`;
  return readBody({ url, request, fetchImpl, timeoutMs, now });
}

/** The request for one stock's splits list as it may be stored and printed: never the key. */
export function symbolSplitsRequestOf(symbol, from, to) {
  return `/api/splits/${vendorCodeOf(symbol)}?from=${from}&to=${to}&fmt=json`;
}

/**
 * Download one stock's own splits list, `from` to `to` (session dates). The same body rules as a session file.
 *
 * @returns {Promise<{ payload: *, text: string, bytes: number, sha256: string, fetchedAt: string, request: string, readMs: number }>}
 */
export async function downloadSymbolSplits({ symbol, from, to, apiKey, fetchImpl = globalThis.fetch, timeoutMs = DOWNLOAD_TIMEOUT_MS, now = () => new Date() } = {}) {
  if (typeof symbol !== 'string' || !/^[A-Z0-9][A-Z0-9-]*$/.test(symbol)) throw new TypeError('downloadSymbolSplits: `symbol` must be one of our spellings');
  if (typeof from !== 'string' || !DATE_RE.test(from) || typeof to !== 'string' || !DATE_RE.test(to)) throw new TypeError('downloadSymbolSplits: `from` and `to` must be YYYY-MM-DD');
  if (typeof apiKey !== 'string' || apiKey.length === 0) throw new TypeError('downloadSymbolSplits: no vendor key');
  const request = symbolSplitsRequestOf(symbol, from, to);
  const url = `${VENDOR_BASE}/splits/${vendorCodeOf(symbol)}?from=${from}&to=${to}&api_token=${encodeURIComponent(apiKey)}&fmt=json`;
  return readBody({ url, request, fetchImpl, timeoutMs, now });
}

/** The one body reader: a timer to the end of the body, bytes hashed and measured, strict UTF-8, JSON. */
async function readBody({ url, request, fetchImpl, timeoutMs, now }) {
  const started = Date.now();
  // The intraday poller's timer (intraday/intradayFetch.js): a plain setTimeout and AbortController, so fake timers
  // drive it. It runs from the request to the END OF THE BODY.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let buffer;
  try {
    let response;
    try {
      response = await fetchImpl(url, { signal: controller.signal });
    } catch {
      throw new DailyBarsDownloadError('request_failed');
    }
    if (!response?.ok) throw new DailyBarsDownloadError('http_status', Number.isInteger(response?.status) ? response.status : null);
    try {
      buffer = Buffer.from(await response.arrayBuffer());
    } catch {
      throw new DailyBarsDownloadError('body_unreadable');
    }
  } finally {
    clearTimeout(timer);
  }
  const fetchedAt = now().toISOString();
  const readMs = Date.now() - started;
  const sha256 = createHash('sha256').update(buffer).digest('hex');
  let payload;
  let text;
  try {
    // Strict UTF-8: a byte that is not UTF-8 refuses the body (JSON text is UTF-8), rather than becoming U+FFFD and
    // being kept as if fetched. A leading byte-order mark is kept, so JSON.parse refuses it as before.
    text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
    payload = JSON.parse(text);
  } catch {
    throw new DailyBarsDownloadError('not_json');
  }
  return { payload, text, bytes: buffer.length, sha256, fetchedAt, request, readMs };
}

/** The usage counter's fields that may be printed or stored: counts and a date, never the account's name or email. */
export const USAGE_FIELDS = Object.freeze(['apiRequests', 'dailyRateLimit', 'apiRequestsDate', 'extraLimit']);

/**
 * Read the vendor's usage counter (`/api/user`; ASSUMED to cost no call, run stop 1 checks it). The same four fields
 * as the directory generator's own reader (an inline closure in its fetchSources, lines 623-626), which cannot be
 * called or imported here: the research list's boundary test bars that script from every scheduled reader. The answer also names
 * the account's holder and email (founder ruling Q-3: never printed, logged or saved): only USAGE_FIELDS are kept, and
 * only when they are a number or a YYYY-MM-DD date. The key is in the address and nowhere else, as for a download.
 */
export async function readUsageCounter({ apiKey, fetchImpl = globalThis.fetch, timeoutMs = DOWNLOAD_TIMEOUT_MS } = {}) {
  if (typeof apiKey !== 'string' || apiKey.length === 0) throw new TypeError('readUsageCounter: no vendor key');
  const url = `${VENDOR_BASE}/user?api_token=${encodeURIComponent(apiKey)}&fmt=json`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let payload;
  try {
    let response;
    try {
      response = await fetchImpl(url, { signal: controller.signal });
    } catch {
      throw new DailyBarsDownloadError('request_failed');
    }
    if (!response?.ok) throw new DailyBarsDownloadError('http_status', Number.isInteger(response?.status) ? response.status : null);
    try {
      payload = JSON.parse(Buffer.from(await response.arrayBuffer()).toString('utf8'));
    } catch {
      throw new DailyBarsDownloadError('not_json');
    }
  } finally {
    clearTimeout(timer);
  }
  const out = {};
  for (const f of USAGE_FIELDS) {
    const v = payload?.[f];
    if ((typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && DATE_RE.test(v))) out[f] = v;
  }
  return out;
}
