// api/_utils/dailyBars/__fixtures__/bulkFile.js
//
// Beta task 5.1 — a synthetic whole-market file for one session, shaped as the vendor's bulk rows are ASSUMED to be
// (code, exchange_short_name, date, open, high, low, close, adjusted_close, volume; run stop 1 checks the real
// fields). Prices are decimal and not dyadic, so a float slip shows. Nothing here is a real price.

import { KEPT_SYMBOLS } from '../list.js';

function seedOf(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}

/** One row for `symbol` on `session`; `patch` overrides any field. */
export function rowFor(symbol, session, patch = {}) {
  const base = 10 + (seedOf(`${symbol}|${session}`) % 40000) / 100 + 0.07;
  const close = Number((base * 1.013).toFixed(2));
  return {
    code: symbol,
    exchange_short_name: 'US',
    date: session,
    open: Number(base.toFixed(2)),
    high: Number((base * 1.031).toFixed(2)),
    low: Number((base * 0.977).toFixed(2)),
    close,
    adjusted_close: close,
    volume: 1000 + (seedOf(symbol) % 9000000),
    ...patch,
  };
}

/**
 * The file as the vendor would send it: rows for `symbols` (default: every kept symbol), with `extra` rows for
 * symbols not ours, `omit` left out, `patch` per symbol, `dupes` given twice and `dotted` share classes spelled with a dot.
 */
export function bulkFile(session, { symbols = KEPT_SYMBOLS, omit = [], patch = {}, dupes = [], dotted = false, extra = 40 } = {}) {
  const skip = new Set(omit);
  const rows = [];
  for (let i = 0; i < extra; i += 1) rows.push(rowFor(`ZZQ${i}`, session));
  for (const s of symbols) {
    if (skip.has(s)) continue;
    const row = rowFor(s, session, patch[s] ?? {});
    if (dotted) row.code = row.code.replace(/-/g, '.');
    rows.push(row);
    if (dupes.includes(s)) rows.push({ ...row, close: row.close + 0.01 });
  }
  return rows;
}

const PRICE_FIELDS = new Set(['open', 'high', 'low', 'close', 'adjusted_close']);

/**
 * The file's text as a vendor might write it, NOT as JSON.stringify would: every price with two decimals (`250.10`,
 * `252.00`) and a newline between rows. It parses to the same values, so only a store that keeps the text (ruling
 * Q-13: "exactly as fetched") keeps these bytes.
 */
export function bulkText(rows) {
  const value = (k, v) => (PRICE_FIELDS.has(k) && typeof v === 'number' && Number.isFinite(v) ? v.toFixed(2) : JSON.stringify(v));
  const rowText = (r) => `{${Object.entries(r).map(([k, v]) => `${JSON.stringify(k)}:${value(k, v)}`).join(',')}}`;
  return `[${rows.map(rowText).join(',\n')}]`;
}

/** A download as fetch.js returns its body: the text, and the value parsed from it. */
export function asDownload(rows) {
  const text = bulkText(rows);
  return { payload: JSON.parse(text), text };
}

/** One splits row as the vendor's splits file writes it (run stop 1: code, exchange, date, split). */
export function splitRow(symbol, date, split) {
  return { code: symbol, exchange: 'US', date, split };
}

/**
 * A fetch double: answers each URL from `files` (or a function of the URL), counts the calls. An array is written by
 * bulkText. A prices file is `files[session]`; a night's splits file is `files['splits:' + session]`, an EMPTY file
 * when not given (most nights state no split); one stock's splits list is `files['symbolSplits:' + CODE]` (CODE as
 * asked, e.g. AGL.US).
 */
export function fakeFetch(files) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const session = /[?&]date=(\d{4}-\d{2}-\d{2})/.exec(url)?.[1];
    const symbolCode = /\/splits\/([^?]+)\?/.exec(url)?.[1];
    const kind = symbolCode ? 'symbolSplits' : url.includes('type=splits') ? 'splits' : 'eod';
    const lookup = () => {
      if (kind === 'eod') return files[session];
      const key = kind === 'splits' ? `splits:${session}` : `symbolSplits:${decodeURIComponent(symbolCode)}`;
      return Object.hasOwn(files, key) ? files[key] : kind === 'splits' ? [] : undefined;
    };
    const answer = typeof files === 'function' ? files(url, session, kind) : lookup();
    if (answer instanceof Error) throw answer;
    if (answer && answer.status && !answer.body) return { ok: false, status: answer.status, arrayBuffer: async () => new ArrayBuffer(0) };
    if (answer === undefined) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
    const text = typeof answer === 'string' ? answer : Array.isArray(answer) ? bulkText(answer) : JSON.stringify(answer);
    const bytes = Buffer.from(text, 'utf8');
    return { ok: true, status: 200, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) };
  };
  return { impl, calls };
}
