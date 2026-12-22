#!/usr/bin/env node
// scripts/experiments/setup-scan-2026/run.mjs
//
// Beta task 5.2, session 2, EVERYTHING AFTER THE READ, on this machine from the local files read.mjs made. No database, no
// request, no credential.
//
//   node scripts/experiments/setup-scan-2026/run.mjs [--in=<folder>] [--processes=8] [--computed-at=<ISO time>]
//
// It writes, beside the files it read: rows.ndjson (every stock and night, whole), briefs.ndjson, cases.ndjson and
// manifest.json, then summary.json (counts only: no price and no stock's result; the committed copy goes to docs/audits/) and
// tables.md. A `run/` that is there already, finished or not, is refused:
// remove it by hand to make it again. The same snapshot
// and --computed-at give the same bytes, whatever --processes says.

import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { compute, hashOf, openSnapshot, OUTPUT } from './compute.mjs';
import { reuseFormatters } from './formatters.mjs';
import { loadFile } from './offline.mjs';
import { compareOne, parityOf } from './parity.mjs';
import { DEFAULT_OUT, FILES } from './read.mjs';
import { renderTables } from './render.mjs';
import { checkScope, docsOf, GAME_STOCKS, MEASUREMENT_LAST_NIGHT, PARITY_PLAN, PARITY_SESSIONS, parityIdOf, readHistories, readNightAnswers, SESSIONS, SNAPSHOT_PLAN, STOCKS } from './source.mjs';
import { summaryOf } from './summary.mjs';

export function parseArgs(argv) {
  const out = { in: DEFAULT_OUT, processes: 8, computedAt: null };
  for (const [i, a] of argv.entries()) {
    const [, name, value] = /^--(in|processes|computed-at)=(.+)$/.exec(a) ?? [];
    if (name === 'in') out.in = path.resolve(value);
    else if (name === 'processes' && /^([1-9]|1[0-6])$/.test(value)) out.processes = Number(value);
    else if (name === 'computed-at' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value) out.computedAt = value;
    else return { ok: false, error: `unknown or malformed argument (argument ${i + 1})` };
  }
  return { ok: true, ...out };
}

/** A file's lines as objects, read as a stream. */
export async function* linesOf(file) {
  for await (const line of createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity })) if (line) yield JSON.parse(line);
}
const listOf = async (file) => { const out = []; for await (const x of linesOf(file)) out.push(x); return out; };

/**
 * The row file read back whole: every stock and night there once, in order, and its answers the briefs'. The summary is
 * made from the briefs, so this is what ties it to the full file.
 */
export async function checkRows({ file, briefs, sessions, stocks }) {
  let i = 0;
  for await (const row of linesOf(file)) {
    const b = briefs[i];
    const session = sessions[Math.floor(i / stocks.length)];
    const symbol = stocks[i % stocks.length];
    if (row.id !== `${session}_${symbol}_tf1` || b?.session !== session || b.symbol !== symbol || row.answer !== b.answer || row.why !== b.why || row.whyBy !== b.whyBy) throw new Error(`setup-scan-2026: line ${i + 1} of the row file is not ${session} ${symbol}, or not what its brief says`);
    i += 1;
  }
  if (i !== sessions.length * stocks.length || briefs.length !== i) throw new Error(`setup-scan-2026: the row file holds ${i} rows`);
  return i;
}

/** The parity count over the 228's records file, for `sessions` and `stocks`. */
export async function parityCount({ snapshot, records, nightSessions, sessions, stocks }) {
  const mine = new Set(stocks);
  const db = openSnapshot(snapshot, (c, id) => c !== 'dailyBars' || mine.has(id.slice(0, id.lastIndexOf('_'))));
  const nights = await readNightAnswers(db, nightSessions);
  const histories = await readHistories(db, [...mine], nightSessions);
  const { docs } = loadFile(records, { lastNight: MEASUREMENT_LAST_NIGHT });
  const list = [];
  for (const session of sessions) {
    for (const symbol of stocks) {
      const key = `${PARITY_PLAN[0].collection}/${parityIdOf(session, symbol)}`;
      if (!docs.has(key)) throw new Error(`setup-scan-2026: ${key} was not asked for`);
      list.push(compareOne({ session, symbol, record: docs.get(key), history: histories.get(symbol), nights }));
    }
  }
  return parityOf(list);
}

/** @param {{ argv: string[], now: () => Date, say: (line: string) => void }} deps */
export async function main({ argv, now, say }) {
  const args = parseArgs(argv);
  if (!args.ok) { say(args.error); return 2; }
  checkScope();
  const snapshot = path.join(args.in, FILES.snapshot);
  const records = path.join(args.in, FILES.parity);
  const out = path.join(args.in, 'run');
  if (!existsSync(snapshot)) { say(`no snapshot at ${snapshot}: the read has not been made`); return 2; }
  if (existsSync(out)) { say(`${out} is there already, and is never written over: remove it by hand first`); return 2; }
  const { planned } = loadFile(snapshot, { lastNight: MEASUREMENT_LAST_NIGHT, wants: () => false });
  const wanted = SNAPSHOT_PLAN.flatMap((p) => p.ids.map((id) => `${p.collection}/${id}`));
  if (planned.size !== docsOf(SNAPSHOT_PLAN) || !wanted.every((k) => planned.has(k))) { say('the snapshot is not the plan\'s'); return 2; }

  const timed = (line) => say(`${now().toISOString().slice(11, 19)} ${line}`);
  const computedAt = args.computedAt ?? now().toISOString();
  const manifest = await compute({ snapshot, out, nightSessions: SESSIONS, sessions: SESSIONS, stocks: STOCKS, computedAt, processes: args.processes, say: timed });
  timed('the row file, read back');
  const briefs = await listOf(path.join(out, OUTPUT.briefs));
  const rows = await checkRows({ file: path.join(out, OUTPUT.rows), briefs, sessions: SESSIONS, stocks: STOCKS });
  timed('the summary and its ranges');
  const summary = summaryOf({ briefs, cases: await listOf(path.join(out, OUTPUT.cases)), sessions: SESSIONS });
  let parity = null;
  if (existsSync(records)) {
    timed('the parity count');
    parity = await parityCount({ snapshot, records, nightSessions: SESSIONS, sessions: PARITY_SESSIONS, stocks: GAME_STOCKS });
    manifest.files.parityRecords = await hashOf(records);
  }
  writeFileSync(path.join(out, 'summary.json'), `${JSON.stringify({ manifest, summary, parity }, null, 1)}\n`, { flag: 'wx' });
  writeFileSync(path.join(out, 'tables.md'), renderTables({ summary, parity }), { flag: 'wx' });
  timed(`done: ${rows.toLocaleString('en-US')} rows, ${readFileSync(path.join(out, 'tables.md'), 'utf8').length} characters of tables`);
  for (const [name, f] of Object.entries(manifest.files)) say(`  ${name}: ${f.bytes.toLocaleString('en-US')} bytes, SHA-256 ${f.sha256}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  reuseFormatters();
  process.exitCode = await main({ argv: process.argv.slice(2), now: () => new Date(), say: (line) => process.stdout.write(`${line}\n`) });
}
