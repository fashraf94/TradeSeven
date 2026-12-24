#!/usr/bin/env node
// scripts/experiments/setup-scan-2026/run.mjs
//
// Beta task 5.2, session 2, EVERYTHING AFTER THE READ, on this machine from the local files read.mjs made. No database, no
// request, no credential.
//
//   node scripts/experiments/setup-scan-2026/run.mjs [--in=<folder>] [--processes=8] [--computed-at=<ISO time>]
//   node scripts/experiments/setup-scan-2026/run.mjs [--in=<folder>] --again     the counts and tables once more, from the finished
//     rows and cases, which must still be the files the run wrote (the closes on a mark stay as the run counted them)
//
//   node scripts/experiments/setup-scan-2026/run.mjs --family=dv1 [...]     the Diversifier's rows and cases (session 4), into
//     `run-diversifier/`: the same rows.ndjson, briefs.ndjson, cases.ndjson and manifest.json, with diversifier.json, its counts and
//     its comparison with card 5 of the card count (diversifier.mjs), in place of the summary, the tables and the parity count
//   node scripts/experiments/setup-scan-2026/run.mjs --family=ct1 [...]     the Contrarian's (session 5), into `run-contrarian/`: the
//     same four files, with contrarian.json, its counts and its comparison with card 17 of the card count (contrarian.mjs)
//
// It writes into `run/`, beside the files it read: rows.ndjson (every stock and night, whole), briefs.ndjson, cases.ndjson and
// manifest.json; then summary.json with tables.md, and parity.json with parity.md. summary.json holds counts and spreads: it
// ties no stock to a setup's result. The stocks it names are those on the "not trusted" list and those whose vendor's close stepped with
// no stored split, with the size of that step if it came by 8 Sep. It is what goes to docs/audits/. A `run/` that is there already, finished or not,
// is refused without --again: remove it by hand to make it again. The same snapshot and --computed-at give the same bytes in
// every file, whatever --processes says.

import { createReadStream, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';
import { compute, openSnapshot, OUTPUT } from './compute.mjs';
import { contrarianOf } from './contrarian.mjs';
import { diversifierOf } from './diversifier.mjs';
import { hashOf } from './files.mjs';
import { reuseFormatters } from './formatters.mjs';
import { loadFile } from './offline.mjs';
import { compareOne, parityOf } from './parity.mjs';
import { DEFAULT_OUT, FILES } from './read.mjs';
import { parityTables, renderTables } from './render.mjs';
import { checkScope, COLLECTIONS, docsOf, FAMILY_NAMES, FUNDS, GAME_STOCKS, MEASUREMENT_LAST_NIGHT, PARITY_PLAN, PARITY_SESSIONS, parityIdOf, readHistories, readNightAnswers, SESSIONS, SNAPSHOT_PLAN, STOCKS } from './source.mjs';
import { stepReachOf } from './steps.mjs';
import { summaryOf } from './summary.mjs';

/** Each family's own folder beside the snapshot: one family's run is never written over another's. */
export const RUN_FOLDERS = Object.freeze({ tf1: 'run', dv1: 'run-diversifier', ct1: 'run-contrarian' });
/** A later family's own counts and its comparison with its card of the count, in place of the first family's summary: its counter, and its file. */
const COUNTED = Object.freeze({ dv1: [diversifierOf, 'diversifier.json'], ct1: [contrarianOf, 'contrarian.json'] });

export function parseArgs(argv) {
  const out = { in: DEFAULT_OUT, processes: 8, computedAt: null, again: false, family: 'tf1' };
  if (argv.includes('--again') && argv.some((a) => a.startsWith('--processes') || a.startsWith('--computed-at'))) return { ok: false, error: '--again computes no row: it takes neither --processes nor --computed-at' };
  for (const [i, a] of argv.entries()) {
    if (a === '--again') { out.again = true; continue; }
    const [, name, value] = /^--(in|processes|computed-at|family)=(.+)$/.exec(a) ?? [];
    if (name === 'in') out.in = path.resolve(value);
    else if (name === 'family' && FAMILY_NAMES.includes(value) && Object.hasOwn(RUN_FOLDERS, value)) out.family = value;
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
 * made from the briefs, so this is what ties it to the full file. `each` is handed every row on the way.
 */
export async function checkRows({ file, briefs, sessions, stocks, family = 'tf1', each = () => {} }) {
  let i = 0;
  for await (const row of linesOf(file)) {
    const b = briefs[i];
    const session = sessions[Math.floor(i / stocks.length)];
    const symbol = stocks[i % stocks.length];
    if (row.id !== `${session}_${symbol}_${family}` || b?.session !== session || b.symbol !== symbol || row.answer !== b.answer || row.why !== b.why || row.whyBy !== b.whyBy) throw new Error(`setup-scan-2026: line ${i + 1} of the row file is not ${session} ${symbol}, or not what its brief says`);
    each(row);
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

/**
 * The run's own files, from the ones it read: the rows and cases unless `again`, then the counts, the tables and the parity
 * count. `scope`: { nightSessions, sessions, stocks, paritySessions, parityStocks }. `family`: `tf1`, or a later one, whose
 * counts and comparison are its own module's (diversifier.mjs, contrarian.mjs), over `parityStocks` on every night.
 * @returns {Promise<{ rows: number, manifest: object }>}
 */
export async function measure({ snapshot, records, out, scope, computedAt, processes, family = 'tf1', again = false, timed = () => {} }) {
  const { nightSessions, sessions, stocks } = scope;
  const at = (name) => path.join(out, name);
  const write = (name, text) => writeFileSync(at(name), text);
  if (!again) await compute({ snapshot, out, nightSessions, sessions, stocks, computedAt, processes, family, say: timed });
  const manifest = JSON.parse(readFileSync(at(OUTPUT.manifest), 'utf8'));
  if (again) {
    timed('the finished files, against the run\'s own hashes');
    for (const [name, file] of [['snapshot', snapshot], ...['rows', 'briefs', 'cases'].map((k) => [k, at(OUTPUT[k])])]) {
      if ((await hashOf(file)).sha256 !== manifest.files[name].sha256) throw new Error(`setup-scan-2026: ${name} is not the file the run wrote`);
    }
  }
  timed('the row file, read back');
  const briefs = await listOf(at(OUTPUT.briefs));
  if (Object.hasOwn(COUNTED, family)) {
    const [counterOf, name] = COUNTED[family];
    const db = openSnapshot(snapshot);
    const data = { sessions: nightSessions, history: Object.fromEntries(await readHistories(db, [...stocks, ...FUNDS], nightSessions)), nights: await readNightAnswers(db, nightSessions) };
    const taken = counterOf({ data, game: scope.parityStocks });
    const rows = await checkRows({ file: at(OUTPUT.rows), briefs, sessions, stocks, family, each: taken.add });
    write(name, `${JSON.stringify({ manifest, ...taken.done(await listOf(at(OUTPUT.cases))) }, null, 1)}\n`);
    return { rows, manifest };
  }
  const rows = await checkRows({ file: at(OUTPUT.rows), briefs, sessions, stocks });

  timed('the summary and its ranges');
  const cases = await listOf(at(OUTPUT.cases));
  const { header, end, docs } = loadFile(snapshot, { lastNight: MEASUREMENT_LAST_NIGHT, wants: (c) => c === COLLECTIONS.bars });
  const bars = new Map([...docs.values()].filter(Boolean).map((d) => [d.symbol, d]));
  const steps = stepReachOf({ bars: new Map(stocks.map((s) => [s, bars.get(s) ?? {}])), briefs, cases, sessions: nightSessions });
  const summary = summaryOf({ briefs, cases, sessions, marks: manifest.marks, steps });
  const read = { project: header.project, startedAt: header.startedAt, finishedAt: end.finishedAt, documents: end.documents, held: end.held, absent: end.absent, refusedAfterTheLastNight: end.refused };
  write('summary.json', `${JSON.stringify({ read, manifest, summary }, null, 1)}\n`);
  write('tables.md', renderTables(summary));

  if (existsSync(records)) {
    timed('the parity count');
    const parity = await parityCount({ snapshot, records, nightSessions, sessions: scope.paritySessions, stocks: scope.parityStocks });
    write('parity.json', `${JSON.stringify({ records: await hashOf(records), parity }, null, 1)}\n`);
    write('parity.md', `${parityTables(parity)}\n`);
  } else {
    for (const name of ['parity.json', 'parity.md']) rmSync(at(name), { force: true }); // one of an earlier --again would read as this one's
    timed(`NO PARITY COUNT: there is no finished ${FILES.parity}${existsSync(`${records}.partial`) ? ' (its read broke off: finish it with the read\'s own command, then --again)' : ''}`);
  }
  return { rows, manifest };
}

/** The snapshot of this plan: every document it names, and no other. */
export const isThePlans = (header, planned) => header.kind === 'snapshot' && planned.size === docsOf(SNAPSHOT_PLAN)
  && SNAPSHOT_PLAN.every((p) => p.ids.every((id) => planned.has(`${p.collection}/${id}`)));

/** @param {{ argv: string[], now: () => Date, say: (line: string) => void }} deps */
export async function main({ argv, now, say }) {
  const args = parseArgs(argv);
  if (!args.ok) { say(args.error); return 2; }
  checkScope();
  const snapshot = path.join(args.in, FILES.snapshot);
  const out = path.join(args.in, RUN_FOLDERS[args.family]);
  if (!existsSync(snapshot)) { say(`no snapshot at ${snapshot}: the read has not been made`); return 2; }
  if (args.again && !existsSync(path.join(out, OUTPUT.manifest))) { say(`there is no finished run in ${out}`); return 2; }
  if (!args.again && existsSync(out)) { say(`${out} is there already, and is never written over: remove it by hand first, or say --again for its counts and tables`); return 2; }
  const { header, planned } = loadFile(snapshot, { lastNight: MEASUREMENT_LAST_NIGHT, wants: () => false });
  if (!isThePlans(header, planned)) { say('the snapshot is not the plan\'s'); return 2; }

  const timed = (line) => say(`${now().toISOString().slice(11, 19)} ${line}`);
  const { rows, manifest } = await measure({
    snapshot, records: path.join(args.in, FILES.parity), out, family: args.family, again: args.again, processes: args.processes, computedAt: args.computedAt ?? now().toISOString(), timed,
    scope: { nightSessions: SESSIONS, sessions: SESSIONS, stocks: STOCKS, paritySessions: PARITY_SESSIONS, parityStocks: GAME_STOCKS },
  });
  timed(`done: ${rows.toLocaleString('en-US')} rows`);
  for (const [name, f] of Object.entries(manifest.files)) say(`  ${name}: ${f.bytes.toLocaleString('en-US')} bytes, SHA-256 ${f.sha256}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  reuseFormatters();
  process.exitCode = await main({ argv: process.argv.slice(2), now: () => new Date(), say: (line) => process.stdout.write(`${line}\n`) });
}
