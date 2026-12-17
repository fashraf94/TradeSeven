#!/usr/bin/env node
// scripts/daily-bars-backfill.mjs
//
// Beta task 5.1, session 2 — RUN STOP 2's BACKFILL (the founder's go of 17 Dec 2026, §2; Phase 0 Q8; Q-10, Q-12).
// Every session from 2 Jan 2026 to the latest completed one, by the dated whole-market file (one download a night,
// 100 calls), into the same store the nightly run writes, under the same rules. Then the split history, then the facts
// for the last 20 nights. It writes to the LIVE database, so it runs only with --go, after the founder's own go at run
// stop 2; without --go it is the plan: it reads the store (the nights held, the files held), makes NO vendor request,
// reads no vendor key and writes nothing.
//
// THE PHASES, each resumable (a finished night, file or list is never fetched or written twice):
//   A. Prices. Each night not yet complete: its stored file, or one download by its date, frozen only when it passes
//      the nightly ready check (a refused file is recorded on its night, failed, with its counts, size and hash). The
//      bars are extended a batch of nights at a time (store.js extendRunsMany: each stock's yearly document written
//      once a batch; never over a held bar; a held day fetched again records its difference, Q-11). A night whose
//      neighbour's file was fetched on another basis (splits.js basisOf) gets its splits file (100 calls, capped by
//      --straddle-cap): the ratio check cannot speak across two bases. Each night is recorded complete, kept by the
//      backfill.
//      Every held splits file in the range has its stated splits kept on the stocks again (store.js recordSplits keeps
//      each once), so a write that failed after its file was created is repaired by the next sitting.
//   B. The ratio scan, free: the adapter's own split check (facts.js ratioScanOf) on every stock's two bars around each
//      night kept with no splits file, kept once on the night (store.js recordRatioScan), so the facts read it and
//      never run the check again. A night is scanned only when the night before it is complete and both were fetched
//      on one basis: otherwise the check could not speak for any stock, and a scan kept then would say "unknown" for
//      the whole list for good. A night not scanned keeps its facts waiting (factsRun.js), and a later sitting scans it.
//      A tripped check flags the stock.
//   C. Split history: each flagged stock's own splits list (fetch.js downloadSymbolSplits, ASSUMED 1 call), from 2 Jan
//      2026 to the latest date it was flagged at (so a later sitting finds it held), at most --split-cap stocks (the
//      phase does not start above it). The ratio scan cannot see a split that moves the ratio by 10% or less (a 5% or
//      10% stock dividend, an 11-for-10 split: the adapter's own threshold, which a cash dividend also moves by up to
//      a few per cent), so it answers "none" there and the move would stand unrestated. With --split-lists=all, every
//      scanned symbol's list is asked for instead (from 2 Jan 2026 to --through: a later sitting with a later --through
//      asks again), and every split it states is kept. Kept as fetched (dailySplitFiles), each exact ratio on the
//      stock's document. The cost is measured by the usage counter around a list, until one measures 1, at most
//      MEASURED_LISTS lists: the account is shared with the game's own jobs, whose calls can only add to a measure, so
//      one that reads 1 confirms the cost; MEASURED_LISTS measures none of which reads 1 stop the phase, after the list
//      paid for is kept. A list whose download fails is asked again by the next sitting, and phase D waits for it.
//   D. Facts for the last BACKFILL_FACT_NIGHTS nights (Q-6), each marked a later reconstruction, frozen as computed:
//      only when phase C read every list it asked for, and only for a night whose window is complete and scanned.
//
// WHAT IT PRINTS (and never): the database project's id (FIREBASE_PROJECT_ID), every vendor call by kind and count,
// the most it could spend (the day's remaining allowance is read with --go, before any call: the plan makes no
// request and reads no key), every document it would write; then each phase's counts, every night or list refused or
// failed and why, ruling 8's rows as each night's file is read, and at the end what is left for another sitting.
// Never the vendor key (every line is masked for it, as written, URL-encoded and JSON-escaped), never the account's
// name or email (the usage counter is read for counts only, fetch.js readUsageCounter), never a service account
// field but the project id.
//
// Usage:
//   node scripts/daily-bars-backfill.mjs                      the plan (reads the store; no request; no write)
//   node scripts/daily-bars-backfill.mjs --dry-run            the same plan, by the name of ruling Q-10
//   node scripts/daily-bars-backfill.mjs --go                 the backfill (only after the founder's go at run stop 2)
//   --through=YYYY-MM-DD   the last session (default: the latest completed session whose file is final)
//   --split-cap=N          at most N per-stock split lists (default 300)
//   --straddle-cap=N       at most N nights' splits files for a change of basis (default 5)
//   --split-lists=flagged|all  whose splits lists phase C asks for (default flagged; all: every symbol scanned, and
//                          --split-cap defaults to their number)
// Exit codes: 0 done, nothing left; 1 a failure it could not report; 2 bad arguments; 4 no key or no database; 5 the
// calls exceed the day's remaining allowance (nothing fetched); 6 no per-stock split list of the first three measured
// read 1 call (phase C stopped); 7 more flagged stocks than --split-cap (phases C and D not started); 8 the sitting ended
// with work left (a night refused or failed, a splits file or list not held, facts waiting): run it again.

import process from 'node:process';
import { downloadSessionFile, downloadSymbolSplits, readUsageCounter, requestOf, symbolSplitsRequestOf } from '../api/_utils/dailyBars/fetch.js';
import { keepOurRows, barsOfNight, splitTopLevelArray } from '../api/_utils/dailyBars/file.js';
import {
  readNights, readDayFile, dayFileOf, rowsOfDayFile, createDayFile, extendRunsMany, recordNight,
  readSplitFile, createSplitFile, splitFileOf, splitFileIdOf, recordSplits, recordRatioScan, readFileTimes,
} from '../api/_utils/dailyBars/store.js';
import { latestFetchableSession, readinessOf, nightOf, nightSplitsOf } from '../api/_utils/dailyBars/run.js';
import { splitsOfFileRows, splitsOfSymbolRows, basisOf } from '../api/_utils/dailyBars/splits.js';
import { ratioScanOf, sessionsBack } from '../api/_utils/dailyBars/facts.js';
import { readHistories, factsReadiness, computeNightFacts, storeNightFacts } from '../api/_utils/dailyBars/factsRun.js';
import { KEPT_SYMBOLS, LIST_STOCKS, listRecord } from '../api/_utils/dailyBars/list.js';
import { ourSymbolOfCode } from '../api/_utils/dailyBars/symbols.js';
import {
  FIRST_SESSION, CALLS, SPLITS_SOURCE, SYMBOL_SPLITS_SOURCE, BACKFILL_FACT_NIGHTS, BACKFILL_BATCH_SESSIONS, FACTS_CHUNK,
} from '../api/_utils/dailyBars/constants.js';
import { getSessionForDate, getPreviousSessionDate } from '../api/_utils/marketSchedule.js';
import { isDirectRun, centralOf, shareClassSpellings } from './daily-bars-probe.mjs';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_KEY: 4, OVER_ALLOWANCE: 5, COST_DIFFERS: 6, SPLIT_CAP: 7, UNFINISHED: 8 });
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULTS = Object.freeze({ splitCap: 300, straddleCap: 5 });
/** At most this many lists are measured by the usage counter before the cost is taken as differing. */
export const MEASURED_LISTS = 3;
const SHARE_CLASSES = LIST_STOCKS.filter((s) => s.includes('-'));

/** Known arguments only; anything else is refused before anything is read, and never echoed (only its place). */
export function parseArgs(argv) {
  const out = { go: false, dryRun: false, through: null, splitCap: null, straddleCap: DEFAULTS.straddleCap, splitLists: 'flagged' };
  const int = (v) => (/^\d{1,5}$/.test(v) ? Number(v) : null);
  for (const [i, a] of argv.entries()) {
    if (a === '--go') out.go = true;
    else if (a === '--dry-run') out.dryRun = true;
    else if (typeof a === 'string' && a.startsWith('--through=') && DATE_RE.test(a.slice(10))) out.through = a.slice(10);
    else if (typeof a === 'string' && a.startsWith('--split-cap=') && int(a.slice(12)) !== null) out.splitCap = int(a.slice(12));
    else if (typeof a === 'string' && a.startsWith('--straddle-cap=') && int(a.slice(15)) !== null) out.straddleCap = int(a.slice(15));
    else if (a === '--split-lists=flagged' || a === '--split-lists=all') out.splitLists = a.slice(14);
    else return { ok: false, error: `unknown or malformed argument (argument ${i + 1}; not shown)` };
  }
  if (out.go && out.dryRun) return { ok: false, error: '--go and --dry-run cannot go together' };
  out.splitCap ??= out.splitLists === 'all' ? KEPT_SYMBOLS.length : DEFAULTS.splitCap;
  return { ok: true, ...out };
}

/** The sessions from 2 Jan 2026 to `through`, oldest first. */
export const sessionsThrough = (through) => sessionsBack(through, 100_000).reverse();


/**
 * The plan: what the store holds and what the backfill would fetch and write. Reads only.
 *
 * @returns {Promise<object>}
 */
export async function planBackfill(db, { through, splitCap, straddleCap, splitLists = 'flagged' }) {
  const sessions = sessionsThrough(through);
  const nights = await readNights(db, sessions);
  const todo = sessions.filter((s) => nights.get(s)?.status !== 'complete');
  const dayFiles = await readFileTimes(db, 'prices', todo);
  const needPrices = todo.filter((s) => !dayFiles.has(s));
  const factsNights = sessions.slice(-BACKFILL_FACT_NIGHTS);
  const factsTodo = factsNights.filter((s) => nights.get(s)?.facts?.status !== 'complete');
  const calls = {
    prices: needPrices.length * CALLS.file,
    straddleMax: straddleCap * CALLS.file,
    splitListsMax: splitCap * CALLS.symbolSplits,
  };
  const batches = [];
  for (const year of [...new Set(todo.map((s) => s.slice(0, 4)))]) {
    const ofYear = todo.filter((s) => s.startsWith(year));
    for (let i = 0; i < ofYear.length; i += BACKFILL_BATCH_SESSIONS) batches.push(ofYear.slice(i, i + BACKFILL_BATCH_SESSIONS));
  }
  return {
    through, sessions, todo, needPrices, heldFiles: todo.filter((s) => dayFiles.has(s)), factsNights, factsTodo, batches, splitLists,
    calls, maxCalls: calls.prices + calls.straddleMax + calls.splitListsMax,
  };
}

/** The plan as printed lines: every call by kind and count, every document by collection, with its id. */
export function planLines(plan, projectId) {
  const L = [];
  const n = (x) => x.toLocaleString('en-US');
  L.push(`database project: ${projectId}`);
  L.push(`sessions ${plan.sessions[0]} to ${plan.through}: ${plan.sessions.length}; complete already: ${plan.sessions.length - plan.todo.length}; to work: ${plan.todo.length}`);
  L.push('VENDOR CALLS (none in the plan; with --go):');
  L.push(`  prices files, one a night not held: ${plan.needPrices.length} x ${CALLS.file} = ${n(plan.calls.prices)} calls`);
  for (const s of plan.needPrices) L.push(`    ${requestOf(s)}`);
  L.push(`  a night's splits file where its neighbour was fetched on another basis: none expected in one sitting between two closes; at most ${plan.calls.straddleMax / CALLS.file} x ${CALLS.file} = ${n(plan.calls.straddleMax)} calls`);
  if (plan.splitLists === 'all') {
    L.push(`  one splits list for every symbol scanned, ${n(KEPT_SYMBOLS.length)} (--split-lists=all; ASSUMED ${CALLS.symbolSplits} call each, measured): at most ${n(plan.calls.splitListsMax)} calls`);
    L.push(`    ${symbolSplitsRequestOf('{SYMBOL}', FIRST_SESSION, plan.through)}`);
  } else {
    L.push(`  one stock's splits list for each stock the ratio scan flags (ASSUMED ${CALLS.symbolSplits} call each, measured): at most ${n(plan.calls.splitListsMax)} calls`);
    L.push(`    ${symbolSplitsRequestOf('{SYMBOL}', FIRST_SESSION, '{the latest date the stock is flagged at}')}`);
    L.push('    (the scan cannot see a split that moves the ratio by 10% or less; a stock not flagged has no list: --split-lists=all asks for every one)');
  }
  L.push(`  usage counter reads (run stop 1 measured 0 calls each): 2 (before and after the run), plus one before and one after a list until a list measures 1 (at most ${MEASURED_LISTS} measures; a list that fails adds one read)`);
  L.push(`  at most ${n(plan.maxCalls)} calls in all; --go reads the counter first and stops if the day's remaining allowance is less (this plan makes no request, so it cannot print that allowance)`);
  L.push('DOCUMENTS (with --go):');
  L.push(`  dailyBarFiles/{session}: created once, ${plan.needPrices.length}: ${plan.needPrices.join(', ') || 'none'}`);
  for (const b of plan.batches) L.push(`  dailyBars/{each of ${KEPT_SYMBOLS.length} symbols}_${b[0].slice(0, 4)}: one create or update each, for the nights ${b[0]} to ${b[b.length - 1]} (${b.length})`);
  L.push(`  dailyBarNights/{session}: one set each, ${plan.todo.length}`);
  L.push('  dailyBarNights/{session}.splits.scan: added once to each night kept with no splits file (the ratio scan: no call, about 2.5 ms a stock a night of computing)');
  L.push(`  dailySplitFiles/{session}: created once, a night with a change of basis only (at most ${plan.calls.straddleMax / CALLS.file})`);
  L.push(plan.splitLists === 'all'
    ? `  dailySplitFiles/symbol_{SYMBOL}_${FIRST_SESSION}_${plan.through}: created once, every symbol scanned (at most ${plan.calls.splitListsMax})`
    : `  dailySplitFiles/symbol_{SYMBOL}_${FIRST_SESSION}_{the latest date it is flagged at}: created once, a flagged stock only (at most ${plan.calls.splitListsMax})`);
  L.push('  dailyBars/{SYMBOL}_{year}: splits.{date} kept where a list or file states an exact ratio');
  L.push(`  dailyRiskFacts/{session}_{each of ${KEPT_SYMBOLS.length} symbols}: created once, the nights ${plan.factsTodo.join(', ') || 'none'} (${plan.factsTodo.length} x ${KEPT_SYMBOLS.length})`);
  L.push(`  dailyBarNights/{session}.facts: added once to each of those nights`);
  return L;
}

/** Codes in a whole-market file that spell one of our share classes but are not read as it (ruling 8: report, map nothing). */
export function unmappedClassRows(payload, session) {
  const spellings = shareClassSpellings(payload);
  const out = [];
  for (const s of SHARE_CLASSES) {
    for (const code of spellings[s]) {
      if (ourSymbolOfCode(code) === s) continue;
      // beside it, our class's own row that night (its close), so the report can say whether they are one instrument
      const own = payload.find((r) => ourSymbolOfCode(r?.code) === s) ?? null;
      for (const row of payload.filter((r) => r?.code === code)) out.push({ session, ourClass: s, code, row, ourClassClose: own ? own.close ?? null : null });
    }
  }
  return out;
}

/**
 * The backfill. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import.
 * `only` (the rows only; the entry point never passes it): the symbols phases B to D work on, so a row stays fast
 * (the adapter's check costs about 2.5 ms a pair). Phase A always keeps every symbol of the file.
 */
export async function runBackfill({ argv, env, fetchImpl, loadEnv, getDb, print, now, only = null }) {
  const scanned = only ? KEPT_SYMBOLS.filter((s) => only.includes(s)) : KEPT_SYMBOLS;
  const factStocks = only ? LIST_STOCKS.filter((s) => only.includes(s)) : LIST_STOCKS;
  const args = parseArgs(argv);
  if (!args.ok) {
    print(`daily-bars-backfill: ${args.error}`);
    print('usage: node scripts/daily-bars-backfill.mjs [--go | --dry-run] [--through=YYYY-MM-DD] [--split-cap=N] [--straddle-cap=N] [--split-lists=flagged|all]');
    return EXIT.BAD_ARGS;
  }
  const latest = latestFetchableSession(now());
  if (!latest.ok) { print('daily-bars-backfill: the calendar names no completed session for today (nothing read)'); return EXIT.BAD_ARGS; }
  const through = args.through ?? latest.session;
  if (!(through >= FIRST_SESSION) || through > latest.session || !getSessionForDate(through)?.isTradingDay) {
    print(`daily-bars-backfill: --through must be a session from ${FIRST_SESSION} to ${latest.session} (nothing read)`);
    return EXIT.BAD_ARGS;
  }

  await loadEnv();
  const apiKey = args.go ? env.EODHD_API_KEY : null;
  if (args.go && (typeof apiKey !== 'string' || apiKey.length === 0)) { print('daily-bars-backfill: EODHD_API_KEY is not set (nothing read, no request)'); return EXIT.NO_KEY; }
  const forms = apiKey ? [...new Set([apiKey, encodeURIComponent(apiKey), JSON.stringify(apiKey).slice(1, -1)])].sort((a, b) => b.length - a.length) : [];
  const say = (line) => print(forms.reduce((text, form) => text.split(form).join('[key]'), String(line)));
  let db;
  try {
    db = await getDb();
  } catch {
    say('daily-bars-backfill: no database (the Firebase settings are not set; nothing read)');
    return EXIT.NO_KEY;
  }
  const projectId = typeof env.FIREBASE_PROJECT_ID === 'string' && env.FIREBASE_PROJECT_ID ? env.FIREBASE_PROJECT_ID : '(not set)';

  const plan = await planBackfill(db, { through, splitCap: args.splitCap, straddleCap: args.straddleCap, splitLists: args.splitLists });
  say(`daily-bars-backfill: ${args.go ? 'BACKFILL (--go): writes to the database below' : 'PLAN ONLY: no vendor request, no write'}`);
  for (const line of planLines(plan, projectId)) say(line);
  if (!args.go) {
    say('daily-bars-backfill: no request made, nothing written. Run with --go only after the founder\'s go at run stop 2.');
    return EXIT.OK;
  }

  // The day's allowance, before any call (a usage read costs 0 calls, run stop 1).
  const usage0 = await readUsageCounter({ apiKey, fetchImpl });
  const remaining = (usage0.dailyRateLimit ?? 0) + (usage0.extraLimit ?? 0) - (usage0.apiRequests ?? Infinity);
  say(`usage counter before: ${JSON.stringify(usage0)}; remaining today ${remaining}; this run at most ${plan.maxCalls}`);
  if (!(remaining >= plan.maxCalls)) { say('daily-bars-backfill: the calls could exceed the day\'s remaining allowance: nothing fetched, nothing written'); return EXIT.OVER_ALLOWANCE; }

  const report = { refused: [], failedDownloads: [], straddles: [], straddleFailed: [], straddleSkipped: [], unmapped: [], differences: [], nights: 0 };
  const at = () => now().toISOString();

  // ── A. Prices ──────────────────────────────────────────────────────────────────────────────────────────────────
  say(`A. prices: ${plan.needPrices.length} downloads, ${plan.heldFiles.length} nights from files already held`);
  const fetchedAt = new Map();
  for (const s of plan.needPrices) {
    let download;
    try {
      download = await downloadSessionFile({ session: s, apiKey, fetchImpl, now });
    } catch (err) {
      const reason = typeof err?.reason === 'string' ? err.reason : 'request_failed';
      report.failedDownloads.push({ session: s, reason });
      await recordNight(db, s, nightOf({ status: 'failed', reason, keptBy: 'backfill', at: at() }), 'backfill');
      say(`  ${s} failed: ${reason}`);
      continue;
    }
    // ruling 8: printed as each file is read (the stored file keeps our rows only, and a sitting may stop early)
    const unmapped = Array.isArray(download.payload) ? unmappedClassRows(download.payload, s) : [];
    report.unmapped.push(...unmapped);
    for (const u of unmapped) say(`  ${s} ruling 8: ${u.code} beside ${u.ourClass} (its close ${u.ourClassClose ?? 'none'}): ${JSON.stringify(u.row)}`);
    const ours = keepOurRows(download);
    const refusedOf = (rowCount) => ({ fetchedAt: download.fetchedAt, rowCount, bytes: download.bytes, sha256: download.sha256 });
    if (!ours.ok) {
      report.refused.push({ session: s, reason: ours.reason });
      await recordNight(db, s, { ...nightOf({ status: 'failed', reason: ours.reason, keptBy: 'backfill', at: at() }), refused: refusedOf(ours.rowCount) }, 'backfill');
      say(`  ${s} refused: ${ours.reason}`);
      continue;
    }
    const readiness = readinessOf(ours.rows, s);
    if (!readiness.ready) {
      report.refused.push({ session: s, reason: 'file_not_ready', readiness });
      await recordNight(db, s, { ...nightOf({ status: 'failed', reason: 'file_not_ready', keptBy: 'backfill', at: at() }), readiness, refused: refusedOf(ours.rowCount) }, 'backfill');
      say(`  ${s} refused: file_not_ready ${JSON.stringify(readiness)}`);
      continue;
    }
    const made = dayFileOf({ session: s, download, rowTexts: ours.rowTexts, rowCount: ours.rowCount, list: listRecord() });
    if (!made.ok) {
      report.refused.push({ session: s, reason: made.reason });
      await recordNight(db, s, { ...nightOf({ status: 'failed', reason: made.reason, keptBy: 'backfill', at: at() }), refused: refusedOf(ours.rowCount) }, 'backfill');
      say(`  ${s} refused: ${made.reason}`);
      continue;
    }
    const kept = (await createDayFile(db, s, made.doc)).doc;
    fetchedAt.set(s, kept.fetchedAt);
    say(`  ${s} kept: ${ours.rowCount} rows, ${download.bytes} bytes, fetched ${centralOf(kept.fetchedAt)}`);
  }

  // Every night's file fetch time in the range (the basis of its bars), and which nights hold a splits file.
  const allFiles = await readFileTimes(db, 'prices', plan.sessions);
  const splitFilesHeld = await readFileTimes(db, 'splits', plan.sessions);
  const toExtend = plan.todo.filter((s) => allFiles.has(s));
  /** Whether a night's bars and the night before's were fetched on two bases (or one the calendar cannot name). */
  const straddles = (s) => {
    const prev = getPreviousSessionDate(s);
    const a = allFiles.has(prev) ? basisOf(allFiles.get(prev)) : undefined;
    const b = allFiles.has(s) ? basisOf(allFiles.get(s)) : undefined;
    return a !== undefined && b !== undefined && (a === null || b === null || a !== b);
  };

  // A night that straddles two bases gets its splits file: the ratio check cannot speak across them. Every held splits
  // file in the range has its stated splits kept on the stocks again (recordSplits keeps each once): a write that
  // failed after its file was created is repaired here. A failure is printed and leaves the night waiting.
  let straddleDownloads = 0;
  const nightSplits = new Map();
  for (const s of plan.sessions.slice(1)) {
    if (!splitFilesHeld.has(s) && !straddles(s)) continue;
    let doc = splitFilesHeld.has(s) ? await readSplitFile(db, s) : null;
    if (!doc) {
      if (straddleDownloads >= args.straddleCap) {
        report.straddleSkipped.push(s);
        nightSplits.set(s, { held: false, reason: 'splits_straddle_cap' });
        continue;
      }
      straddleDownloads += 1;
      const failed = (reason) => {
        report.straddleFailed.push({ session: s, reason });
        nightSplits.set(s, { held: false, reason });
        say(`  ${s} splits file ${reason}`);
      };
      let download;
      try {
        download = await downloadSessionFile({ session: s, kind: 'splits', apiKey, fetchImpl, now });
      } catch (err) {
        failed(`splits_${typeof err?.reason === 'string' ? err.reason : 'request_failed'}`);
        continue;
      }
      const ours = keepOurRows(download);
      if (!ours.ok) { failed(`splits_${ours.reason}`); continue; }
      const read = splitsOfFileRows(ours.rows, { source: SPLITS_SOURCE, fileId: s, fetchedAt: download.fetchedAt });
      const made = splitFileOf({ kind: 'night', session: s, source: SPLITS_SOURCE, download, rowTexts: ours.rowTexts, rowCount: ours.rowCount, list: listRecord(), read });
      if (!made.ok) { failed(`splits_${made.reason}`); continue; }
      doc = (await createSplitFile(db, s, made.doc)).doc;
      report.straddles.push(s);
    }
    const read = splitsOfFileRows(rowsOfDayFile(doc), { source: doc.source, fileId: s, fetchedAt: doc.fetchedAt });
    const recorded = await recordSplits(db, { splits: read.splits, writtenAt: at() });
    nightSplits.set(s, { held: true, doc, read, recorded });
  }
  say(`A. nights whose neighbour was fetched on another basis: ${report.straddles.length} splits files fetched${report.straddleFailed.length ? `, ${report.straddleFailed.length} failed` : ''}${report.straddleSkipped.length ? `, ${report.straddleSkipped.length} over the cap: ${report.straddleSkipped.join(', ')}` : ''}`);

  // Extend the bars a batch of nights at a time, then record each night.
  for (const year of [...new Set(toExtend.map((s) => s.slice(0, 4)))]) {
    const ofYear = toExtend.filter((s) => s.startsWith(year));
    for (let i = 0; i < ofYear.length; i += BACKFILL_BATCH_SESSIONS) {
      const batch = ofYear.slice(i, i + BACKFILL_BATCH_SESSIONS);
      const files = new Map();
      for (const s of batch) files.set(s, await readDayFile(db, s));
      const worked = batch.map((s) => ({ session: s, ...barsOfNight({ rows: rowsOfDayFile(files.get(s)), session: s, fetchedAt: files.get(s).fetchedAt }) }));
      const extended = await extendRunsMany(db, { nights: worked.map((w) => ({ session: w.session, bars: w.bars })), writtenAt: at(), deadlineMs: Infinity });
      for (const w of worked) {
        const per = extended.nights.get(w.session);
        const part = nightSplits.get(w.session);
        const splits = part ? nightSplitsOf(part) : { held: false, by: 'ratio_check' };
        const status = part && !part.held ? 'partial' : 'complete';
        const night = nightOf({
          status, reason: status === 'complete' ? null : part.reason, dayFile: files.get(w.session), lacked: w.lacked,
          extended: { ...per, notReached: [] }, splits, keptBy: 'backfill', at: at(),
        });
        await recordNight(db, w.session, night, 'backfill');
        report.nights += 1;
        if (per.differences.raw.length || per.differences.adjustedOnly.length) report.differences.push({ session: w.session, raw: per.differences.raw, adjustedOnly: per.differences.adjustedOnly.length });
      }
      say(`A. bars ${batch[0]} to ${batch[batch.length - 1]}: ${batch.length} nights recorded`);
    }
  }
  if (report.differences.length) say(`A. a held day fetched again differed: ${JSON.stringify(report.differences)}`);
  if (report.refused.length || report.failedDownloads.length) say(`A. refused or failed: ${JSON.stringify([...report.refused, ...report.failedDownloads])}`);

  // ── B. The ratio scan (free; the adapter asks the calendar for each row, about 2.5 ms a pair) ─────────────────────
  // Only a night whose night before is complete (or is before the first session kept) and fetched on the same basis:
  // otherwise the check cannot speak for any stock, and a scan is kept once, so it would say "unknown" for good.
  const nightsB = await readNights(db, plan.sessions);
  const scanReady = (s) => {
    const prev = getPreviousSessionDate(s);
    return (!prev || prev < FIRST_SESSION || nightsB.get(prev)?.status === 'complete') && !straddles(s);
  };
  const toScan = plan.sessions.filter((s) => {
    const sp = nightsB.get(s)?.splits;
    return nightsB.get(s)?.status === 'complete' && sp?.by === 'ratio_check' && sp?.held === false && !sp.scan && !splitFilesHeld.has(s) && nightSplits.get(s)?.held !== true;
  });
  const notScanned = toScan.filter((s) => !scanReady(s));
  const scanNow = toScan.filter(scanReady);
  say(`B. ratio scan: ${scanNow.length} nights to scan for ${scanned.length} symbols (no call)${notScanned.length ? `; ${notScanned.length} not yet (the night before not complete, or two bases): ${notScanned.join(', ')}` : ''}`);
  if (scanNow.length > 0) {
    const scans = new Map(scanNow.map((s) => [s, { indicated: [], unknown: [] }]));
    for (let i = 0; i < scanned.length; i += FACTS_CHUNK) {
      const part = scanned.slice(i, i + FACTS_CHUNK);
      const histories = await readHistories(db, part, plan.sessions);
      for (const [d, r] of ratioScanOf(part.map((sym) => histories.get(sym)), scanNow)) {
        scans.get(d).indicated.push(...r.indicated);
        scans.get(d).unknown.push(...r.unknown);
      }
      say(`  scanned ${Math.min(i + FACTS_CHUNK, scanned.length)} of ${scanned.length} symbols`);
    }
    for (const [d, r] of scans) await recordRatioScan(db, d, { at: at(), indicated: r.indicated.sort(), unknown: r.unknown.sort() });
  }
  // The stocks to look up: every night's stored scan, this sitting's and an earlier one's.
  const nightsAfterB = await readNights(db, plan.sessions);
  const flagged = new Map();
  for (const s of plan.sessions) {
    for (const sym of nightsAfterB.get(s)?.splits?.scan?.indicated ?? []) {
      if (!flagged.has(sym)) flagged.set(sym, []);
      flagged.get(sym).push(s);
    }
  }
  say(`B. ratio scan: ${flagged.size} stocks flagged, at ${[...flagged.values()].reduce((a, b) => a + b.length, 0)} dates`);
  for (const [sym, dates] of flagged) say(`  ${sym}: ${dates.join(', ')}`);

  // ── C. Split history ────────────────────────────────────────────────────────────────────────────────────────────
  const symbols = args.splitLists === 'all' ? [...scanned] : [...flagged.keys()].sort();
  const datesOf = (sym) => flagged.get(sym) ?? [];
  if (symbols.length > args.splitCap) {
    say(`C. ${symbols.length} ${args.splitLists === 'all' ? 'symbols' : 'flagged stocks'} is more than --split-cap=${args.splitCap}: phases C and D not started (resume with a larger cap)`);
    return EXIT.SPLIT_CAP;
  }
  // The cost: measured around a list until one measures CALLS.symbolSplits (the account is the game's too, so a
  // measure can hold another job's call, never less than the list's own); MEASURED_LISTS that do not stop the phase,
  // after the list is kept.
  let measured = false;
  const measures = [];
  const confirmed = [];
  const unconfirmed = [];
  const notRead = [];
  for (const sym of symbols) {
    const to = args.splitLists === 'all' ? plan.through : [...datesOf(sym)].sort().at(-1);
    const id = splitFileIdOf({ symbol: sym, from: FIRST_SESSION, to });
    let doc = await readSplitFile(db, id);
    if (!doc) {
      const before = measured ? null : await readUsageCounter({ apiKey, fetchImpl });
      let download;
      try {
        download = await downloadSymbolSplits({ symbol: sym, from: FIRST_SESSION, to, apiKey, fetchImpl, now });
      } catch (err) {
        // not read: a later sitting asks again, and the facts wait for it (phase D does not start)
        notRead.push({ symbol: sym, dates: datesOf(sym), reason: `list_${typeof err?.reason === 'string' ? err.reason : 'request_failed'}` });
        continue;
      }
      let spent = null;
      if (!measured) {
        const after = await readUsageCounter({ apiKey, fetchImpl });
        spent = (after.apiRequests ?? NaN) - (before.apiRequests ?? NaN);
        measures.push(spent);
        say(`C. a per-stock splits list measured ${spent} call(s) by the usage counter (ASSUMED ${CALLS.symbolSplits})`);
        if (spent === CALLS.symbolSplits) measured = true;
      }
      const texts = Array.isArray(download.payload) ? splitTopLevelArray(download.text) : null;
      const made = texts === null || texts.length !== download.payload.length
        ? { ok: false, reason: 'unreadable' }
        : splitFileOf({
          kind: 'symbol', symbol: sym, from: FIRST_SESSION, to, source: SYMBOL_SPLITS_SOURCE, download, rowTexts: texts, rowCount: download.payload.length, list: listRecord(),
          read: splitsOfSymbolRows(sym, download.payload, { source: SYMBOL_SPLITS_SOURCE, fileId: id, fetchedAt: download.fetchedAt }),
        });
      if (made.ok) doc = (await createSplitFile(db, id, made.doc)).doc;
      else unconfirmed.push({ symbol: sym, dates: datesOf(sym), reason: `list_${made.reason}` });
      if (spent !== null && spent !== CALLS.symbolSplits && measures.length >= MEASURED_LISTS) {
        say(`C. stopped: ${MEASURED_LISTS} lists measured and none read ${CALLS.symbolSplits} call (${measures.join(', ')}); the cost is not the one stated before the go`);
        return EXIT.COST_DIFFERS;
      }
      if (!made.ok) continue;
    }
    const read = splitsOfSymbolRows(sym, JSON.parse(doc.rowsJson), { source: doc.source, fileId: id, fetchedAt: doc.fetchedAt });
    await recordSplits(db, { splits: read.splits, writtenAt: at() });
    const exactDates = new Set(read.splits.map((x) => x.date));
    for (const d of datesOf(sym)) (exactDates.has(d) ? confirmed : unconfirmed).push({ symbol: sym, date: d, ...(exactDates.has(d) ? { ratio: read.splits.find((x) => x.date === d).ratio, split: read.splits.find((x) => x.date === d).split } : { reason: 'no_vendor_split_at_date' }) });
    const unflagged = read.splits.filter((x) => !datesOf(sym).includes(x.date));
    if (unflagged.length) say(`  ${sym}: the vendor states splits the scan did not flag: ${unflagged.map((x) => `${x.date} ${x.split}`).join(', ')}`);
  }
  say(`C. split history: ${symbols.length} lists; flagged dates with an exact ratio: ${confirmed.length}; without one (their facts say split_in_window): ${unconfirmed.length}; lists not read (asked again next sitting): ${notRead.length}`);
  for (const c of confirmed) say(`  ${c.symbol} ${c.date} ${c.split} (ratio ${c.ratio})`);
  for (const u of [...unconfirmed, ...notRead]) say(`  ${u.symbol} ${u.date ?? (u.dates.join(',') || 'not flagged')}: ${u.reason}`);

  // ── D. Facts for the last nights ────────────────────────────────────────────────────────────────────────────────
  const waitingFacts = [];
  if (notRead.length > 0) {
    say(`D. not started: ${notRead.length} splits lists not read; their stocks' facts would freeze without the ratios. Run again.`);
    waitingFacts.push(...plan.factsNights.filter((s) => nightsAfterB.get(s)?.facts?.status !== 'complete'));
  } else {
    // One read of each yearly document for all the nights (made here, after the last write of bars and splits).
    const cache = new Map();
    for (const s of plan.factsNights) {
      const night = (await readNights(db, [s])).get(s);
      if (night?.facts?.status === 'complete') { say(`D. ${s}: facts already stored`); continue; }
      if (night?.status !== 'complete') { waitingFacts.push(s); say(`D. ${s}: the night is not complete (${night?.status ?? 'absent'}); no facts`); continue; }
      const ready = await factsReadiness(db, s);
      if (ready.waiting.length) {
        waitingFacts.push(s);
        say(`D. ${s}: waiting, ${ready.notComplete.length} nights of its window not complete${ready.notComplete.length ? ` (${ready.notComplete.join(', ')})` : ''}, ${ready.unscanned.length} not scanned${ready.unscanned.length ? ` (${ready.unscanned.join(', ')})` : ''}`);
        continue;
      }
      const computed = await computeNightFacts(db, s, { nights: ready.nights, stocks: factStocks, cache });
      const stored = await storeNightFacts(db, s, { results: computed.results, count: computed.count, computedAt: at(), reconstruction: true });
      say(`D. ${s}: facts stored (${stored.created} created, ${stored.kept} already there); stocks complete ${computed.count.stocks.complete} of ${computed.count.stocks.size}; short ${JSON.stringify(computed.count.stocks.byReason)}`);
    }
  }

  // ── The end ─────────────────────────────────────────────────────────────────────────────────────────────────────
  if (report.unmapped.length) {
    const byCode = {};
    for (const u of report.unmapped) {
      const c = (byCode[u.code] ??= { ourClass: u.ourClass, nights: 0, sameCloseAsOurClass: 0, first: u.row, ourClassCloseFirst: u.ourClassClose });
      c.nights += 1;
      if (u.ourClassClose !== null && u.row?.close === u.ourClassClose) c.sameCloseAsOurClass += 1;
    }
    say(`ruling 8 (this sitting's downloads only; each row was printed as its file was read): codes that spell one of our share classes without being read as it (no mapping changed): ${JSON.stringify(byCode)}`);
  }
  const usage1 = await readUsageCounter({ apiKey, fetchImpl });
  say(`usage counter after: ${JSON.stringify(usage1)}; this run spent ${(usage1.apiRequests ?? NaN) - (usage0.apiRequests ?? NaN)} calls`);
  const left = {
    nights: [...report.refused, ...report.failedDownloads].map((x) => x.session),
    splitsFiles: [...report.straddleFailed.map((x) => x.session), ...report.straddleSkipped],
    notScanned,
    lists: notRead.map((x) => x.symbol),
    facts: waitingFacts,
  };
  const leftCount = Object.values(left).reduce((a, b) => a + b.length, 0);
  if (leftCount > 0) {
    say(`left for another sitting: ${JSON.stringify(left)}`);
    return EXIT.UNFINISHED;
  }
  say('nothing left: every night, file, list and facts night of the plan is done');
  return EXIT.OK;
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runBackfill({
    argv: process.argv.slice(2),
    env: process.env,
    fetchImpl: globalThis.fetch,
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    getDb: async () => {
      const { requireFirebaseCreds } = await import('./loadLocalEnv.js');
      requireFirebaseCreds();
      const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
      return getFirebaseAdmin();
    },
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('daily-bars-backfill: failed\n'); process.exitCode = EXIT.FAILED; });
}
