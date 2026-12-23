// scripts/experiments/setup-scan-2026/compute.mjs
//
// Beta task 5.2, session 2, THE TWO STAGES, from the local file alone: no database, no request, and no clock but the
// `computedAt` handed in.
//
// STAGE A, THE COUNTS. Every night in order, by the scan's own planNight, against rows and cases held in memory, so each
// independence mark is the one the live job would give. The night's facts are task 5.1's own (computeNightFacts), computed
// first for the whole list, because the swing rank needs every stock; the rows then copy them, labelled `computed` (R-8).
// Beside each row, what the card count said of the same stock and night, by its own functions: the gap is explained row by
// row. A night that waits, refuses a case or leaves one out stops the run: nothing is counted from a night half planned.
//
// STAGE B, THE OUTCOMES. The scan's own fence builds the input (setups through 20 Aug, bars through 8 Sep) and its own
// stage walks it. A case found after 20 Aug keeps the page its signal night wrote, with no fill check and no ending.
//
// THE WORK IS SPLIT TWO WAYS, and neither changes a byte (a test runs one process against three): the facts by night, each
// night alone; the rows by stock, each stock's nights in order, since a case's mark rests on its own stock only. The parts
// are put together night by night in the list's order.

import { fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, mkdirSync, openSync, readFileSync, readSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashOf, writeAll } from './files.mjs';
import { loadFile, offlineDb } from './offline.mjs';
import {
  cardCountOf, computeNightFacts, FUNDS, MEASUREMENT_LAST_NIGHT, planOfFamily, readHistories, readNightAnswers, ROW_FACTS, sectorFundOf, stageB, stageBInputOf,
} from './source.mjs';

export const OUTPUT = Object.freeze({ rows: 'rows.ndjson', briefs: 'briefs.ndjson', cases: 'cases.ndjson', manifest: 'manifest.json' });

/** The snapshot as 5.1's readers take it. `wants`: which documents to hold in memory. */
export const openSnapshot = (file, wants) => offlineDb(loadFile(file, { lastNight: MEASUREMENT_LAST_NIGHT, wants }));

const nightFile = (dir, session) => path.join(dir, `facts-${session}.json`);

/** Each night's facts for the whole list, only the ones a row copies, one file a night. `nightSessions`: every night kept. */
export async function factsOfNights({ snapshot, dir, nightSessions, sessions, stocks }) {
  const db = openSnapshot(snapshot);
  const nights = await readNightAnswers(db, nightSessions);
  const cache = new Map();
  for (const session of sessions) {
    const { done, results } = await computeNightFacts(db, session, { nights, stocks, cache });
    if (!done) throw new Error(`setup-scan-2026: ${session}'s facts were not finished`);
    const kept = results.filter((r) => r.kind === 'stock').map((r) => [r.symbol, Object.fromEntries(ROW_FACTS.map((n) => [n, r.facts[n]]))]);
    writeFileSync(nightFile(dir, session), JSON.stringify(Object.fromEntries(kept)));
  }
}

/** What the summary needs of a row, small enough to hold for every stock and night. */
export function briefOf(row, card) {
  const withheld = Object.entries(row.readings).filter(([, r]) => r.value === null).map(([name, r]) => [name, r.why]);
  return {
    session: row.session, symbol: row.symbol, sector: row.sectorId, answer: row.answer, why: row.why, whyBy: row.whyBy,
    failed: row.failed, patterns: row.patternsSatisfied, verdict: row.entry.verdict, reason: row.entry.reason,
    tier: row.readings['facts/liquidity_tier'].value, rank: row.readings['facts/swing_rank'].value,
    splits: row.whyBy === 'splits' ? [row.whyDetail.exact.length, row.whyDetail.indicated.length, row.whyDetail.unknown.length] : null,
    // a "not trusted" entry that covers more than one day: the vendor's date came after the price step (Phase 0's D6)
    span: row.whyBy === 'not_trusted' && row.whyDetail.from !== row.whyDetail.to ? [row.whyDetail.from, row.whyDetail.to] : null,
    card, withheld: Object.fromEntries(withheld),
  };
}

/**
 * The part files of one shard: every night's rows and briefs, one after another, and where each night's part begins.
 * `family`: whose plan of a night is run (session 4). What the card count said beside a row is of the Trend Follower's setups,
 * so another family's brief has none: diversifier.mjs asks the count for card 5.
 */
export async function rowsOfStocks({ snapshot, dir, part, nightSessions, sessions, stocks, computedAt, family = 'tf1' }) {
  const plan1 = planOfFamily(family);
  const cardOf = family === 'tf1' ? cardCountOf : () => null;
  const mine = new Set([...stocks, ...FUNDS]);
  const db = openSnapshot(snapshot, (c, id) => c !== 'dailyBars' || mine.has(id.slice(0, id.lastIndexOf('_'))));
  const nights = await readNightAnswers(db, nightSessions);
  const histories = await readHistories(db, [...mine], nightSessions);
  const held = { rows: new Map(), cases: new Map() };
  const out = { rows: openSync(path.join(dir, `rows-${part}`), 'wx'), briefs: openSync(path.join(dir, `briefs-${part}`), 'wx') };
  const bytes = { rows: [], briefs: [] };
  const put = (name, items) => {
    const text = Buffer.from(items.map((x) => `${JSON.stringify(x)}\n`).join(''), 'utf8');
    writeAll(out[name], text);
    bytes[name].push(text.length);
  };
  let lastFinished = null;
  for (const session of sessions) {
    const facts = JSON.parse(readFileSync(nightFile(dir, session), 'utf8'));
    const plan = plan1({
      session, lastFinished, factsSource: 'computed', nights, held, outcomes: false, computedAt, reconstruction: true,
      stocks: stocks.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: facts[symbol] ?? null })),
    });
    const left = { waitingFor: plan.waitingFor, refused: plan.refused, notHanded: plan.notHanded, fillChecks: plan.fillChecks, endings: plan.endings };
    if (plan.waitingForFacts || plan.rows.length !== stocks.length || Object.values(left).some((l) => l.length > 0)) throw new Error(`setup-scan-2026: ${session} was not planned whole: ${JSON.stringify(left).slice(0, 400)}`);
    put('rows', plan.rows);
    put('briefs', plan.rows.map((row) => briefOf(row, cardOf(histories.get(row.symbol), session, nights))));
    for (const c of plan.cases) held.cases.set(c.id, c);
    lastFinished = session;
  }
  for (const fd of Object.values(out)) closeSync(fd);
  writeFileSync(path.join(dir, `cases-${part}`), JSON.stringify([...held.cases.values()]));
  writeFileSync(path.join(dir, `bytes-${part}`), JSON.stringify(bytes));
}

/** `count` even slices of a list, in its order; an empty one is left out. */
export function slicesOf(list, count) {
  const size = Math.ceil(list.length / count);
  return Array.from({ length: count }, (_, i) => list.slice(i * size, (i + 1) * size)).filter((s) => s.length > 0);
}

const JOBS = Object.freeze({ facts: factsOfNights, rows: rowsOfStocks });
/** One job, in this process (worker.mjs, or the one-process run). */
export const runJob = ({ kind, ...job }) => JOBS[kind](job);

const WORKER = fileURLToPath(new URL('./worker.mjs', import.meta.url));
function inOwnProcess(job, file) {
  writeFileSync(file, JSON.stringify(job));
  return new Promise((resolve, reject) => {
    const child = fork(WORKER, [file], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], execArgv: ['--max-old-space-size=4096'] });
    let said = '';
    child.stderr.on('data', (d) => { said = `${said}${d}`.slice(-2_000); });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`setup-scan-2026: a process ended with ${code}: ${said}`))));
  });
}
/** The jobs, each in its own process; one job alone runs here. The first that fails stops the run once the others are done. */
async function runAll(jobs, dir) {
  if (jobs.length === 1) { await runJob(jobs[0]); return; }
  const done = await Promise.allSettled(jobs.map((job, i) => inOwnProcess(job, path.join(dir, `job-${job.kind}-${i}.json`))));
  const failed = done.find((d) => d.status === 'rejected');
  if (failed) throw failed.reason;
}

/** One file from the parts: for each night, every part's piece in the parts' order. Returns its size and SHA-256. */
function joinParts(dir, name, parts, nightCount, file) {
  const hash = createHash('sha256');
  const out = openSync(file, 'wx');
  const from = parts.map((p) => ({ fd: openSync(path.join(dir, `${name}-${p}`), 'r'), sizes: JSON.parse(readFileSync(path.join(dir, `bytes-${p}`), 'utf8'))[name] }));
  let bytes = 0;
  for (let i = 0; i < nightCount; i += 1) {
    for (const { fd, sizes } of from) {
      const piece = Buffer.alloc(sizes[i]);
      for (let at = 0; at < piece.length;) { const got = readSync(fd, piece, at, piece.length - at, null); if (got === 0) throw new Error(`setup-scan-2026: a part of ${name} is short`); at += got; }
      writeAll(out, piece);
      hash.update(piece);
      bytes += piece.length;
    }
  }
  for (const { fd } of from) closeSync(fd);
  closeSync(out);
  return { bytes, sha256: hash.digest('hex') };
}

/** Every case with what may be said of its outcome: the fenced stage's for those through 20 Aug, the signal night's page for the rest. */
export function withOutcomes({ cases, histories, nights, computedAt }) {
  const done = new Map(stageB(stageBInputOf({ cases, histories, nights }), { computedAt }).map((c) => [c.id, c]));
  return cases.map((c) => done.get(c.id) ?? c);
}

const units = (v) => Math.round(v * 1e6);
/**
 * Closes that fell exactly on the target or on the halfway mark (fill + target, halved), up to the first that reached it:
 * the two readings of the walk that end nothing, whose ties the scan does not record. Kept prices have at most six
 * decimals, so whole millionths are exact.
 */
export function marksOf({ cases, histories }) {
  const out = { target: { compared: 0, equal: 0 }, halfway: { compared: 0, equal: 0 } };
  for (const c of cases) {
    if (!c.ending) continue;
    // the walk compares a close only when nothing broke on it: a broken case's last session was not compared
    const through = c.ending.kind === 'broken' ? (c.ending.stopCloseOn ?? null) : c.ending.session;
    const { byDate } = histories.get(c.symbol);
    const last = c.ending.kind === 'broken' && through === null ? (d) => d < c.ending.session : (d) => d <= through;
    const closes = [...byDate.keys()].filter((d) => d >= c.entrySession && last(d)).sort();
    const count = (mark, reachedOn, equals) => { for (const d of closes) { if (reachedOn !== null && d > reachedOn) break; mark.compared += 1; if (equals(units(byDate.get(d).close))) mark.equal += 1; } };
    count(out.target, c.ending.targetCloseOn, (close) => close === units(c.levels.target));
    count(out.halfway, c.ending.halfwayCloseOn, (close) => 2 * close === units(c.fillCheck.price) + units(c.levels.target));
  }
  return out;
}

/**
 * Both stages, over `sessions` (planned in order) and `stocks`, into `out`. `nightSessions`: every night the snapshot keeps.
 * @returns {Promise<object>} the manifest: each file's size and SHA-256, and what they were made from
 */
export async function compute({ snapshot, out, nightSessions, sessions, stocks, computedAt, processes, family = 'tf1', say = () => {} }) {
  const dir = path.join(out, 'parts');
  mkdirSync(path.dirname(out), { recursive: true });
  mkdirSync(out); // throws on one that is there: no run is written over
  mkdirSync(dir);
  const source = await hashOf(snapshot);
  const shared = { snapshot, dir, nightSessions };

  say(`facts: ${sessions.length} nights`);
  const byNight = Array.from({ length: Math.min(processes, sessions.length) }, (_, i) => sessions.filter((_s, k) => k % processes === i));
  await runAll(byNight.map((mine) => ({ kind: 'facts', ...shared, sessions: mine, stocks })), dir);

  say(`rows: ${stocks.length} stocks in ${processes} process${processes === 1 ? '' : 'es'}`);
  const byStock = slicesOf(stocks, processes);
  await runAll(byStock.map((mine, part) => ({ kind: 'rows', ...shared, part, sessions, stocks: mine, computedAt, family })), dir);

  say('the parts, put together');
  const parts = byStock.map((_, i) => i);
  const rows = joinParts(dir, 'rows', parts, sessions.length, path.join(out, OUTPUT.rows));
  const briefs = joinParts(dir, 'briefs', parts, sessions.length, path.join(out, OUTPUT.briefs));

  say('outcomes, through the fence');
  const place = new Map(stocks.map((s, i) => [s, i]));
  const found = parts.flatMap((p) => JSON.parse(readFileSync(path.join(dir, `cases-${p}`), 'utf8')))
    .sort((a, b) => (a.signalSession === b.signalSession ? place.get(a.symbol) - place.get(b.symbol) : a.signalSession < b.signalSession ? -1 : 1));
  const db = openSnapshot(snapshot);
  const histories = await readHistories(db, [...stocks, ...FUNDS], nightSessions);
  const cases = withOutcomes({ cases: found, histories, nights: await readNightAnswers(db, nightSessions), computedAt });
  writeFileSync(path.join(out, OUTPUT.cases), cases.map((c) => `${JSON.stringify(c)}\n`).join(''), { flag: 'wx' });

  for (const s of sessions) unlinkSync(nightFile(dir, s));
  for (const p of parts) for (const name of ['rows', 'briefs', 'cases', 'bytes']) unlinkSync(path.join(dir, `${name}-${p}`));
  for (const [kind, jobs] of [['facts', byNight], ['rows', byStock]]) if (jobs.length > 1) jobs.forEach((_, i) => unlinkSync(path.join(dir, `job-${kind}-${i}.json`)));
  rmdirSync(dir);

  const manifest = {
    ...(family === 'tf1' ? {} : { family }), computedAt, sessions: sessions.length, stocks: stocks.length, lastNight: MEASUREMENT_LAST_NIGHT, marks: marksOf({ cases, histories }),
    files: { snapshot: source, rows, briefs, cases: await hashOf(path.join(out, OUTPUT.cases)) },
  };
  writeFileSync(path.join(out, OUTPUT.manifest), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
  return manifest;
}
