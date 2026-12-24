#!/usr/bin/env node
// scripts/plan-check-dashed-symbols.mjs
//
// Beta task 3.2, session 2 (the go of 23 Dec 2026, section 4 point 5) — DOES THE EARNINGS CALENDAR KNOW THE THREE DASHED
// SYMBOLS? GEF-B, MKC-V and HEI-A read as "earnings unknown" today (api/_utils/planWakes/earnings.js
// EARNINGS_UNKNOWN_SYMBOLS), because the vendor writes them differently in its price file and nobody has asked its
// calendar. This script asks, one request a symbol, through the form's own earnings read
// (api/_utils/sharedResearch/formMarket.js readEarningsDates), and prints ONLY whether a date came back for each.
//
// RUN BY THE FOUNDER, BY HAND, AT A LATER STOP. The build that wrote it never ran it: its rows in
// plan-check-dashed-symbols.test.js run it with a made-up vendor. It costs three vendor requests and no money. It writes
// nothing, opens no database, and prints no date, no address and no key.
//
// Usage:
//   node scripts/plan-check-dashed-symbols.mjs
// Exit codes: 0 done (whatever came back); 1 a failure it could not report; 2 bad arguments; 5 no vendor key.

import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { readEarningsDates } from '../api/_utils/sharedResearch/formMarket.js';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_KEY: 5 });
/** The three symbols (the same three as planWakes/earnings.js EARNINGS_UNKNOWN_SYMBOLS; the test holds them equal). */
export const DASHED_SYMBOLS = Object.freeze(['GEF-B', 'MKC-V', 'HEI-A']);
/** The window asked: a company that reports each quarter has a date inside it. */
export const WINDOW_DAYS = Object.freeze({ back: 120, ahead: 120 });

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
/** Why a read did not answer, as a code the reader itself wrote; anything else is "failed". Never a message. */
const whyOf = (reason) => (typeof reason === 'string' && /^(?:http_\d{3}|http_none|timeout|network|unreadable|bad_window|no_key)$/.test(reason) ? reason : 'failed');

/** The asking. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import. */
export async function runDashed({ argv, loadEnv, keyOf, fetchImpl, print, now }) {
  if (argv.length > 0) { print('plan-check-dashed-symbols: it takes no argument'); return EXIT.BAD_ARGS; }
  await loadEnv();
  const apiKey = keyOf();
  if (typeof apiKey !== 'string' || apiKey.length === 0) { print('plan-check-dashed-symbols: no vendor key is set'); return EXIT.NO_KEY; }
  const nowMs = now().getTime();
  const from = dayOf(nowMs - WINDOW_DAYS.back * 86_400_000);
  const to = dayOf(nowMs + WINDOW_DAYS.ahead * 86_400_000);
  print(`the earnings calendar, asked about ${DASHED_SYMBOLS.length} symbols, one request each, for ${from} to ${to}:`);
  for (const symbol of DASHED_SYMBOLS) {
    const read = await readEarningsDates({ symbols: [symbol], from, to, apiKey, fetchImpl });
    if (read?.ok !== true) print(`${symbol.padEnd(6)}  not read (${whyOf(read?.reason)})`);
    else print(`${symbol.padEnd(6)}  ${Array.isArray(read.dates?.[symbol]) && read.dates[symbol].length > 0 ? 'a date came back' : 'no date came back'}`);
  }
  return EXIT.OK;
}

/** Is this module the entry point? The full resolved paths, compared (Windows writes a drive letter either way). */
function isDirectRun(moduleUrl, argv1) {
  const norm = (q) => path.resolve(q).replace(/\\/g, '/').replace(/^[a-z]:/, (d) => d.toUpperCase());
  return typeof argv1 === 'string' && argv1.length > 0 && norm(fileURLToPath(moduleUrl)) === norm(argv1);
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runDashed({
    argv: process.argv.slice(2),
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    keyOf: () => process.env.EODHD_API_KEY,
    fetchImpl: (url, opts) => globalThis.fetch(url, opts),
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('plan-check-dashed-symbols: failed\n'); process.exitCode = EXIT.FAILED; });
}
