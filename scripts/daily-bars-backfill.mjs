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
//   B. The ratio scan, free: the adapter's own split check (facts.js ratioScanOf) on every stock's two bars around each
//      night kept with no splits file, fetched on one basis; kept once on the night (store.js recordRatioScan), so the
//      facts read it and never run the check again. A tripped check flags the stock.
//   C. Split history: each flagged stock's own splits list (fetch.js downloadSymbolSplits, ASSUMED 1 call; the first is
//      measured by the usage counter and the phase stops if it is not 1), at most --split-cap stocks (the phase does
//      not start above it). Kept as fetched (dailySplitFiles), each exact ratio on the stock's document.
//   D. Facts for the last BACKFILL_FACT_NIGHTS nights (Q-6), each marked a later reconstruction, frozen as computed.
//
// WHAT IT PRINTS (and never): the database project's id (FIREBASE_PROJECT_ID), every vendor call by kind and count,
// the total against the day's allowance, every document it would write; then each phase's counts. Never the vendor key
// (every line is masked for it, as written, URL-encoded and JSON-escaped), never the account's name or email (the usage
// counter is read for counts only, fetch.js readUsageCounter), never a service account field but the project id.
//
// Usage:
//   node scripts/daily-bars-backfill.mjs                      the plan (reads the store; no request; no write)
//   node scripts/daily-bars-backfill.mjs --go                 the backfill (only after the founder's go at run stop 2)
//   --through=YYYY-MM-DD   the last session (default: the latest completed session whose file is final)
//   --split-cap=N          at most N per-stock split lists (default 300)
//   --straddle-cap=N       at most N nights' splits files for a change of basis (default 5)
// Exit codes: 0 done; 1 a failure it could not report; 2 bad arguments; 4 no key or no database; 5 the calls exceed the
// day's remaining allowance (nothing fetched); 6 a per-stock split list did not cost 1 call (phase C stopped);
// 7 more flagged stocks than --split-cap (phases C and D not started).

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

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_KEY: 4, OVER_ALLOWANCE: 5, COST_DIFFERS: 6, SPLIT_CAP: 7 });
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULTS = Object.freeze({ splitCap: 300, straddleCap: 5 });
const SHARE_CLASSES = LIST_STOCKS.filter((s) => s.includes('-'));

/** Known arguments only; anything else is refused before anything is read, and never echoed (only its place). */
export function parseArgs(argv) {
  const out = { go: false, through: null, splitCap: DEFAULTS.splitCap, straddleCap: DEFAULTS.straddleCap };
  const int = (v) => (/^\d{1,5}$/.test(v) ? Number(v) : null);
  for (const [i, a] of argv.entries()) {
    if (a === '--go') out.go = true;
    else if (typeof a === 'string' && a.startsWith('--through=') && DATE_RE.test(a.slice(10))) out.through = a.slice(10);
    else if (typeof a === 'string' && a.startsWith('--split-cap=') && int(a.slice(12)) !== null) out.splitCap = int(a.slice(12));
    else if (typeof a === 'string' && a.startsWith('--straddle-cap=') && int(a.slice(15)) !== null) out.straddleCap = int(a.slice(15));
    else return { ok: false, error: `unknown or malformed argument (argument ${i + 1}; not shown)` };
  }
  return { ok: true, ...out };
}

/** The sessions from 2 Jan 2026 to `through`, oldest first. */
export const sessionsThrough = (through) => sessionsBack(through, 100_000).reverse();


/**
 * The plan: what the store holds and what the backfill would fetch and write. Reads only.
 *
 * @returns {Promise<object>}
 */
export async function planBackfill(db, { through, splitCap, straddleCap }) {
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
    usageReads: 3,
  };
  const batches = [];
  for (const year of [...new Set(todo.map((s) => s.slice(0, 4)))]) {
    const ofYear = todo.filter((s) => s.startsWith(year));
    for (let i = 0; i < ofYear.length; i += BACKFILL_BATCH_SESSIONS) batches.push(ofYear.slice(i, i + BACKFILL_BATCH_SESSIONS));
  }
  return {
    through, sessions, todo, needPrices, heldFiles: todo.filter((s) => dayFiles.has(s)), factsNights, factsTodo, batches,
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
  L.push(`  one stock's splits list for each stock the ratio scan flags (ASSUMED ${CALLS.symbolSplits} call each, the first measured): at most ${n(plan.calls.splitListsMax)} calls`);
  L.push(`    ${symbolSplitsRequestOf('{SYMBOL}', FIRST_SESSION, plan.through)}`);
  L.push(`  usage counter reads: ${plan.calls.usageReads} (run stop 1 measured 0 calls each)`);
  L.push(`  at most ${n(plan.maxCalls)} calls in all; --go reads the counter first and stops if the day's remaining allowance is less`);
  L.push('DOCUMENTS (with --go):');
  L.push(`  dailyBarFiles/{session}: created once, ${plan.needPrices.length}: ${plan.needPrices.join(', ') || 'none'}`);
  for (const b of plan.batches) L.push(`  dailyBars/{each of ${KEPT_SYMBOLS.length} symbols}_${b[0].slice(0, 4)}: one create or update each, for the nights ${b[0]} to ${b[b.length - 1]} (${b.length})`);
  L.push(`  dailyBarNights/{session}: one set each, ${plan.todo.length}`);
  L.push('  dailyBarNights/{session}.splits.scan: added once to each night kept with no splits file (the ratio scan: no call, about 2.5 ms a stock a night of computing)');
  L.push(`  dailySplitFiles/{session}: created once, a night with a change of basis only (at most ${plan.calls.straddleMax / CALLS.file})`);
  L.push(`  dailySplitFiles/symbol_{SYMBOL}_${FIRST_SESSION}_${plan.through}: created once, a flagged stock only (at most ${plan.calls.splitListsMax})`);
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
    print('usage: node scripts/daily-bars-backfill.mjs [--go] [--through=YYYY-MM-DD] [--split-cap=N] [--straddle-cap=N]');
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

  const plan = await planBackfill(db, { through, splitCap: args.splitCap, straddleCap: args.straddleCap });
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

  const report = { refused: [], failedDownloads: [], straddles: [], straddleSkipped: [], unmapped: [], differences: [], nights: 0 };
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
    report.unmapped.push(...(Array.isArray(download.payload) ? unmappedClassRows(download.payload, s) : []));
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

  // A night whose bars and its neighbour's were fetched on two bases (or a basis the calendar cannot name): its splits
  // file answers instead, whether the night is worked now or was kept before (factsRun.js reads the file either way).
  let straddleDownloads = 0;
  const nightSplits = new Map();
  const working = new Set(toExtend);
  for (const s of plan.sessions.slice(1)) {
    const prev = getPreviousSessionDate(s);
    const a = allFiles.has(prev) ? basisOf(allFiles.get(prev)) : undefined;
    const b = allFiles.has(s) ? basisOf(allFiles.get(s)) : undefined;
    const straddle = a !== undefined && b !== undefined && (a === null || b === null || a !== b);
    if (splitFilesHeld.has(s) ? !working.has(s) : !straddle) continue;
    let doc = splitFilesHeld.has(s) ? await readSplitFile(db, s) : null;
    if (!doc) {
      if (straddleDownloads >= args.straddleCap) { report.straddleSkipped.push(s); nightSplits.set(s, { held: false, reason: 'splits_straddle_cap' }); continue; }
      straddleDownloads += 1;
      report.straddles.push(s);
      let download;
      try {
        download = await downloadSessionFile({ session: s, kind: 'splits', apiKey, fetchImpl, now });
      } catch (err) {
        nightSplits.set(s, { held: false, reason: `splits_${typeof err?.reason === 'string' ? err.reason : 'request_failed'}` });
        continue;
      }
      const ours = keepOurRows(download);
      if (!ours.ok) { nightSplits.set(s, { held: false, reason: `splits_${ours.reason}` }); continue; }
      const read = splitsOfFileRows(ours.rows, { source: SPLITS_SOURCE, fileId: s, fetchedAt: download.fetchedAt });
      const made = splitFileOf({ kind: 'night', session: s, source: SPLITS_SOURCE, download, rowTexts: ours.rowTexts, rowCount: ours.rowCount, list: listRecord(), read });
      if (!made.ok) { nightSplits.set(s, { held: false, reason: `splits_${made.reason}` }); continue; }
      doc = (await createSplitFile(db, s, made.doc)).doc;
    }
    const read = splitsOfFileRows(rowsOfDayFile(doc), { source: doc.source, fileId: s, fetchedAt: doc.fetchedAt });
    const recorded = await recordSplits(db, { splits: read.splits, writtenAt: at() });
    nightSplits.set(s, { held: true, doc, read, recorded });
  }
  say(`A. nights whose neighbour was fetched on another basis: ${report.straddles.length} splits files fetched${report.straddleSkipped.length ? `, ${report.straddleSkipped.length} over the cap: ${report.straddleSkipped.join(', ')}` : ''}`);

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
  const nightsB = await readNights(db, plan.sessions);
  const toScan = plan.sessions.filter((s) => {
    const sp = nightsB.get(s)?.splits;
    return nightsB.get(s)?.status === 'complete' && sp?.by === 'ratio_check' && sp?.held === false && !sp.scan;
  });
  say(`B. ratio scan: ${toScan.length} nights to scan for ${scanned.length} symbols (no call)`);
  if (toScan.length > 0) {
    const scans = new Map(toScan.map((s) => [s, { indicated: [], unknown: [] }]));
    for (let i = 0; i < scanned.length; i += FACTS_CHUNK) {
      const part = scanned.slice(i, i + FACTS_CHUNK);
      const histories = await readHistories(db, part, plan.sessions);
      for (const [d, r] of ratioScanOf(part.map((sym) => histories.get(sym)), toScan)) {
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
  const symbols = [...flagged.keys()].sort();
  if (symbols.length > args.splitCap) {
    say(`C. ${symbols.length} flagged stocks is more than --split-cap=${args.splitCap}: phases C and D not started (resume with a larger cap)`);
    return EXIT.SPLIT_CAP;
  }
  let measured = false;
  const confirmed = [];
  const unconfirmed = [];
  for (const sym of symbols) {
    const id = splitFileIdOf({ symbol: sym, from: FIRST_SESSION, to: through });
    let doc = await readSplitFile(db, id);
    if (!doc) {
      const before = measured ? null : await readUsageCounter({ apiKey, fetchImpl });
      let download;
      try {
        download = await downloadSymbolSplits({ symbol: sym, from: FIRST_SESSION, to: through, apiKey, fetchImpl, now });
      } catch (err) {
        unconfirmed.push({ symbol: sym, dates: flagged.get(sym), reason: `list_${typeof err?.reason === 'string' ? err.reason : 'request_failed'}` });
        continue;
      }
      if (!measured) {
        const after = await readUsageCounter({ apiKey, fetchImpl });
        const spent = (after.apiRequests ?? NaN) - (before.apiRequests ?? NaN);
        say(`C. the first per-stock splits list cost ${spent} call(s) by the usage counter (ASSUMED ${CALLS.symbolSplits})`);
        if (spent !== CALLS.symbolSplits) { say('C. stopped: the cost is not the one stated before the go'); return EXIT.COST_DIFFERS; }
        measured = true;
      }
      const texts = Array.isArray(download.payload) ? splitTopLevelArray(download.text) : null;
      if (texts === null || texts.length !== download.payload.length) {
        unconfirmed.push({ symbol: sym, dates: flagged.get(sym), reason: 'list_unreadable' });
        continue;
      }
      const read = splitsOfSymbolRows(sym, download.payload, { source: SYMBOL_SPLITS_SOURCE, fileId: id, fetchedAt: download.fetchedAt });
      const made = splitFileOf({ kind: 'symbol', symbol: sym, from: FIRST_SESSION, to: through, source: SYMBOL_SPLITS_SOURCE, download, rowTexts: texts, rowCount: download.payload.length, list: listRecord(), read });
      if (!made.ok) { unconfirmed.push({ symbol: sym, dates: flagged.get(sym), reason: `list_${made.reason}` }); continue; }
      doc = (await createSplitFile(db, id, made.doc)).doc;
    }
    const read = splitsOfSymbolRows(sym, JSON.parse(doc.rowsJson), { source: doc.source, fileId: id, fetchedAt: doc.fetchedAt });
    await recordSplits(db, { splits: read.splits, writtenAt: at() });
    const exactDates = new Set(read.splits.map((x) => x.date));
    for (const d of flagged.get(sym)) (exactDates.has(d) ? confirmed : unconfirmed).push({ symbol: sym, date: d, ...(exactDates.has(d) ? { ratio: read.splits.find((x) => x.date === d).ratio, split: read.splits.find((x) => x.date === d).split } : { reason: 'no_vendor_split_at_date' }) });
    const unflagged = read.splits.filter((x) => !flagged.get(sym).includes(x.date));
    if (unflagged.length) say(`  ${sym}: the vendor states splits the scan did not flag: ${unflagged.map((x) => `${x.date} ${x.split}`).join(', ')}`);
  }
  say(`C. split history: ${symbols.length} lists; flagged dates with an exact ratio: ${confirmed.length}; without one (their facts say split_in_window): ${unconfirmed.length}`);
  for (const c of confirmed) say(`  ${c.symbol} ${c.date} ${c.split} (ratio ${c.ratio})`);
  for (const u of unconfirmed) say(`  ${u.symbol} ${u.date ?? u.dates.join(',')}: ${u.reason}`);

  // ── D. Facts for the last nights ────────────────────────────────────────────────────────────────────────────────
  // One read of each yearly document for all the nights (made here, after the last write of bars and splits).
  const cache = new Map();
  for (const s of plan.factsNights) {
    const night = (await readNights(db, [s])).get(s);
    if (night?.facts?.status === 'complete') { say(`D. ${s}: facts already stored`); continue; }
    if (night?.status !== 'complete') { say(`D. ${s}: the night is not complete (${night?.status ?? 'absent'}); no facts`); continue; }
    const ready = await factsReadiness(db, s);
    if (ready.notComplete.length) { say(`D. ${s}: waiting, ${ready.notComplete.length} nights of its window not complete: ${ready.notComplete.join(', ')}`); continue; }
    const computed = await computeNightFacts(db, s, { nights: ready.nights, stocks: factStocks, cache });
    const stored = await storeNightFacts(db, s, { results: computed.results, count: computed.count, computedAt: at(), reconstruction: true });
    say(`D. ${s}: facts stored (${stored.created} created, ${stored.kept} already there); stocks complete ${computed.count.stocks.complete} of ${computed.count.stocks.size}; short ${JSON.stringify(computed.count.stocks.byReason)}`);
  }

  // ── The end ─────────────────────────────────────────────────────────────────────────────────────────────────────
  if (report.unmapped.length) {
    const byCode = {};
    for (const u of report.unmapped) {
      const c = (byCode[u.code] ??= { ourClass: u.ourClass, nights: 0, sameCloseAsOurClass: 0, first: u.row, ourClassCloseFirst: u.ourClassClose });
      c.nights += 1;
      if (u.ourClassClose !== null && u.row?.close === u.ourClassClose) c.sameCloseAsOurClass += 1;
    }
    say(`ruling 8: codes that spell one of our share classes without being read as it (no mapping changed): ${JSON.stringify(byCode)}`);
  }
  const usage1 = await readUsageCounter({ apiKey, fetchImpl });
  say(`usage counter after: ${JSON.stringify(usage1)}; this run spent ${(usage1.apiRequests ?? NaN) - (usage0.apiRequests ?? NaN)} calls`);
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
