#!/usr/bin/env node
// scripts/daily-bars-count.mjs
//
// Beta task 5.1, session 2 — THE MORNING COUNT (the founder's go of 17 Dec 2026, ruling 6; Phase 0 Q9). READ-ONLY, run
// by the founder by hand: it reads the nights' documents (dailyBarNights) and two fields of each night's splits file
// (dailySplitFiles: the rows it could not read and the splits it states, as the facts read them) and nothing else,
// writes nothing, makes no vendor request and never reads the vendor key. One line a night:
//   the night's status (and why, when not complete); the stocks kept (with a bar) and the funds; the stocks missing,
//   by reason; the prices file: refused as not ready or failed, and how often (every run's line, ruling 1), and when
//   it was kept (US Central), and how often the night's splits file was not held (its reason); the splits answer (the
//   night's file, or the backfill's ratio check); the facts: how many stocks have every fact complete, how many are
//   short and why (a stock short for two reasons counts under each), or that they are not computed and what they wait
//   on (nights of the window not complete, or not yet scanned).
//
// With --gaps, the gap report of ruling 7 instead, from the same documents (each night's `lacked`): per stock, the
// nights it had no bar after its first one, the longest unbroken run of nights with a bar (a night not complete breaks
// it, and is not counted as the stock's), and its reasons; the nights not complete; and how many stocks have complete
// facts on the latest night.
//
// Usage:
//   node scripts/daily-bars-count.mjs                  every night from 2 Jan 2026 to the latest completed session
//   node scripts/daily-bars-count.mjs YYYY-MM-DD       one night
//   node scripts/daily-bars-count.mjs --gaps           the gap report
// Exit codes: 0 done; 1 a failure it could not report; 2 bad arguments; 4 no database.

import process from 'node:process';
import { latestFetchableSession } from '../api/_utils/dailyBars/run.js';
import { sessionsBack } from '../api/_utils/dailyBars/facts.js';
import { readNightAnswers, factsReadinessOf } from '../api/_utils/dailyBars/factsRun.js';
import { LIST_STOCKS } from '../api/_utils/dailyBars/list.js';
import { FIRST_SESSION } from '../api/_utils/dailyBars/constants.js';
import { getSessionForDate } from '../api/_utils/marketSchedule.js';
import { isDirectRun, centralOf } from './daily-bars-probe.mjs';

export const EXIT = Object.freeze({ OK: 0, FAILED: 1, BAD_ARGS: 2, NO_DB: 4 });
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Known arguments only; anything else is refused, never echoed. */
export function parseArgs(argv) {
  const out = { session: null, gaps: false };
  for (const [i, a] of argv.entries()) {
    if (a === '--gaps') out.gaps = true;
    else if (typeof a === 'string' && DATE_RE.test(a) && out.session === null) out.session = a;
    else return { ok: false, error: `unknown or malformed argument (argument ${i + 1}; not shown)` };
  }
  if (out.gaps && out.session) return { ok: false, error: 'a session and --gaps cannot go together' };
  return { ok: true, ...out };
}

const n = (x) => (typeof x === 'number' ? x.toLocaleString('en-US') : '?');
const reasons = (obj) => {
  const parts = Object.entries(obj ?? {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${n(v)}`);
  return parts.length ? parts.join(', ') : 'none';
};

/** The prices file's attempts: how many runs, how many refused as not ready, how many failed otherwise (ruling 1). */
export function attemptsOf(night) {
  const list = Array.isArray(night?.attempts) ? night.attempts : [];
  const notReady = list.filter((a) => a?.reason === 'file_not_ready').length;
  const failed = list.filter((a) => a?.status === 'failed' && a?.reason !== 'file_not_ready').length;
  // a run that left the night partial because its splits file was not held (refused, failed or over the limits)
  const splitsNotHeld = list.filter((a) => typeof a?.reason === 'string' && a.reason.startsWith('splits_')).length;
  return { runs: list.length, notReady, failed, splitsNotHeld };
}

/**
 * One night's line (pure). `nights`: every night document read (session → doc or null), so a night with no facts can
 * say which nights of its window it waits on.
 */
export function lineOf(session, nights) {
  const night = nights.get(session) ?? null;
  if (!night) return `${session}  not kept (no night document)`;
  const parts = [`${session}  ${night.status}${night.reason ? ` (${night.reason})` : ''}`];
  const st = night.count?.stocks;
  const fu = night.count?.funds;
  parts.push(st ? `kept ${n(st.withBar)} of ${n(st.size)} stocks, ${n(fu?.withBar)} of ${n(fu?.size)} funds; missing ${n(st.size - st.withBar)} (${reasons(st.lacking)})` : 'no bars kept');
  const at = attemptsOf(night);
  parts.push(`file: ${at.runs} run(s), refused not ready ${at.notReady}, failed ${at.failed}${night.file?.fetchedAt ? `, kept ${centralOf(night.file.fetchedAt)}` : ''}; splits file not held ${at.splitsNotHeld}`);
  const sp = night.splits;
  parts.push(sp ? (sp.held ? `splits: file, ${n(sp.splits?.length ?? 0)} stated${sp.rejected?.length ? `, ${sp.rejected.length} unreadable` : ''}` : sp.by === 'ratio_check' ? 'splits: the backfill\'s ratio check' : `splits: not held (${sp.reason})`) : 'splits: none recorded');
  const f = night.facts;
  if (f?.status === 'complete') {
    const s = f.count?.stocks;
    parts.push(`facts${f.reconstruction ? ' (later reconstruction)' : ''}: ${n(s?.complete)} of ${n(s?.size)} stocks complete, ${n(s?.short)} short (${reasons(s?.byReason)})`);
  } else if (night.status !== 'complete') {
    parts.push('facts: none (the night is not complete)');
  } else {
    const ready = factsReadinessOf(session, nights);
    const list = (xs) => `${xs.slice(0, 3).join(', ')}${xs.length > 3 ? ', ...' : ''}`;
    const why = [
      ...(ready.notComplete.length ? [`${ready.notComplete.length} night(s) of the window not complete (${list(ready.notComplete)})`] : []),
      ...(ready.unscanned.length ? [`${ready.unscanned.length} night(s) of the window not scanned (${list(ready.unscanned)})`] : []),
    ];
    parts.push(why.length ? `facts: not computed; ${why.join('; ')}` : 'facts: not computed yet');
  }
  return parts.join(' · ');
}

/**
 * The gap report (pure): per stock, from the nights' `lacked`. A night not complete is not counted against any stock
 * (it is listed apart) but breaks every stock's unbroken run; a stock's first night is the first complete night it had
 * a bar.
 */
export function gapsOf(sessions, nights, stocks = LIST_STOCKS) {
  const complete = sessions.filter((s) => nights.get(s)?.status === 'complete');
  const notComplete = sessions.filter((s) => nights.get(s)?.status !== 'complete');
  const per = stocks.map((sym) => {
    let first = null;
    let run = 0;
    let longest = 0;
    const missing = [];
    const why = {};
    for (const s of sessions) {
      if (nights.get(s)?.status !== 'complete') { run = 0; continue; }
      const lack = nights.get(s)?.lacked?.[sym];
      if (lack) {
        if (first !== null) { missing.push(s); why[lack] = (why[lack] ?? 0) + 1; }
        run = 0;
      } else {
        if (first === null) first = s;
        run += 1;
        longest = Math.max(longest, run);
      }
    }
    return { symbol: sym, first, missing, longest, why };
  });
  const latest = complete[complete.length - 1] ?? null;
  return { complete: complete.length, notComplete, latest, latestFacts: latest ? nights.get(latest)?.facts?.count?.stocks ?? null : null, per };
}

/** The gap report as printed lines. */
export function gapLines(g) {
  const L = [];
  const never = g.per.filter((p) => p.first === null);
  const buckets = { 0: 0, 1: 0, '2-5': 0, '6-20': 0, 'over 20': 0 };
  for (const p of g.per.filter((x) => x.first !== null)) {
    const m = p.missing.length;
    buckets[m === 0 ? 0 : m === 1 ? 1 : m <= 5 ? '2-5' : m <= 20 ? '6-20' : 'over 20'] += 1;
  }
  L.push(`gap report: ${g.complete} complete nights; not complete: ${g.notComplete.length ? g.notComplete.join(', ') : 'none'}`);
  L.push(`stocks by missing nights after their first bar: ${Object.entries(buckets).map(([k, v]) => `${k}: ${v}`).join('; ')}; never a bar: ${never.length}`);
  L.push(`latest complete night ${g.latest ?? 'none'}: ${g.latestFacts ? `${n(g.latestFacts.complete)} of ${n(g.latestFacts.size)} stocks with every fact complete` : 'facts not computed'}`);
  L.push('symbol\tfirst bar\tmissing nights\tlongest unbroken run (a night not complete breaks it)\treasons\tthe missing nights');
  for (const p of [...g.per].sort((a, b) => b.missing.length - a.missing.length || (a.symbol < b.symbol ? -1 : 1))) {
    L.push(`${p.symbol}\t${p.first ?? 'none'}\t${p.missing.length}\t${p.longest}\t${reasons(p.why)}\t${p.missing.join(' ')}`);
  }
  return L;
}

/** The count. Every dependency is injected, so the vitest rows run it with doubles; nothing here runs on import. */
export async function runCount({ argv, loadEnv, getDb, print, now }) {
  const args = parseArgs(argv);
  if (!args.ok) {
    print(`daily-bars-count: ${args.error}`);
    print('usage: node scripts/daily-bars-count.mjs [YYYY-MM-DD | --gaps]');
    return EXIT.BAD_ARGS;
  }
  const latest = latestFetchableSession(now());
  if (!latest.ok) { print('daily-bars-count: the calendar names no completed session for today'); return EXIT.BAD_ARGS; }
  if (args.session && (args.session < FIRST_SESSION || args.session > latest.session || !getSessionForDate(args.session)?.isTradingDay)) {
    print(`daily-bars-count: the session must be one from ${FIRST_SESSION} to ${latest.session}`);
    return EXIT.BAD_ARGS;
  }
  await loadEnv();
  let db;
  try {
    db = await getDb();
  } catch {
    print('daily-bars-count: no database (the Firebase settings are not set)');
    return EXIT.NO_DB;
  }
  const sessions = sessionsBack(latest.session, 100_000).reverse();
  const nights = await readNightAnswers(db, sessions);
  if (args.gaps) {
    for (const line of gapLines(gapsOf(sessions, nights))) print(line);
    return EXIT.OK;
  }
  for (const s of args.session ? [args.session] : sessions) print(lineOf(s, nights));
  return EXIT.OK;
}

if (isDirectRun(import.meta.url, process.argv[1])) {
  runCount({
    argv: process.argv.slice(2),
    loadEnv: async () => { await import('./loadLocalEnv.js'); },
    getDb: async () => {
      const { requireFirebaseCreds } = await import('./loadLocalEnv.js');
      requireFirebaseCreds();
      const { getFirebaseAdmin } = await import('../api/_utils/firebaseAdmin.js');
      return getFirebaseAdmin();
    },
    print: (line) => process.stdout.write(`${line}\n`),
    now: () => new Date(),
  }).then((code) => { process.exitCode = code; }, () => { process.stdout.write('daily-bars-count: failed\n'); process.exitCode = EXIT.FAILED; });
}
