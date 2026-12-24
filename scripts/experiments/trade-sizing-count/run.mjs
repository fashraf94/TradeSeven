// scripts/experiments/trade-sizing-count/run.mjs
//
// Beta task 6.2, session 2, THE OFFLINE COUNT, run by hand:
//   node scripts/experiments/trade-sizing-count/run.mjs --input <snapshot.ndjson> --out <a new folder of your own> [--processes 6]
//
// It reads the one saved file of the kept prices (the 2026 measurement's snapshot) and nothing else: no store, no
// network, no model, no file of an earlier run. It writes `count.json` and `count.md` into a folder that must not exist
// yet (no run is written over), and removes the parts it made on the way. About five minutes on six processes.
//
// The stocks are shared out among the processes; each counts its own and the counts are added. A count is a sum, so how
// the stocks are shared out changes nothing (count.test.js holds that).

import { fork } from 'node:child_process';
import { mkdirSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { COMPUTED_AT, COST_CASES, COUNT_VERSION, OPTIONS, blankTally, emptyBookOn, mergeTallies, sorted } from './count.mjs';
import { plannedOfFile, scopeOf, sourceOf } from './file.mjs';
import { reportOf } from './render.mjs';
import { LIST_VERSION, TRADE_SIZING_VERSION } from './source.mjs';

const WORKER = fileURLToPath(new URL('./worker.mjs', import.meta.url));

export function argsOf(argv) {
  const out = { processes: 6 };
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i];
    if (!['--input', '--out', '--processes'].includes(name) || argv[i + 1] === undefined) throw new Error(`trade-sizing-count: ${name} is not an argument of this run`);
    out[name.slice(2)] = name === '--processes' ? Number(argv[i + 1]) : argv[i + 1];
  }
  if (!out.input || !out.out) throw new Error('trade-sizing-count: --input <snapshot.ndjson> and --out <a new folder> are both needed');
  if (!Number.isInteger(out.processes) || out.processes < 1 || out.processes > 8) throw new Error('trade-sizing-count: --processes is a whole number from 1 to 8');
  return out;
}

/** One share of the stocks in a process of its own; resolves when its tally is written. */
function inOwnProcess(worker, jobFile) {
  return new Promise((resolve, reject) => {
    const child = fork(worker, [jobFile], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'], execArgv: ['--max-old-space-size=3072'] });
    let said = '';
    child.stderr.on('data', (d) => { said = `${said}${d}`.slice(-2_000); });
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`trade-sizing-count: a process ended with ${code}: ${said}`))));
  });
}

/** The whole run. `say`: where its few lines go. `worker`: the file each process runs (a test hands in one that fails). */
export async function main(argv, say = (text) => process.stdout.write(`${text}\n`), { worker = WORKER } = {}) {
  const started = Date.now();
  const { input, out, processes } = argsOf(argv);
  mkdirSync(out); // throws on one that is there: no run is written over
  const parts = path.join(out, 'parts');
  mkdirSync(parts);

  const source = await sourceOf(input);
  const { sessions, stocks, symbols } = scopeOf(input);
  say(`${source.file}: ${symbols} symbols, ${stocks.length} stocks, ${sessions.length} nights through ${source.lastNight}`);
  const planned = await plannedOfFile({ file: input, sessions });

  // every `processes`-th stock to one process: the heavy and the light names are spread evenly
  const shares = Array.from({ length: Math.min(processes, stocks.length) }, (_, i) => stocks.filter((_s, k) => k % processes === i));
  const jobs = shares.map((mine, i) => ({ job: path.join(parts, `job-${i}.json`), out: path.join(parts, `tally-${i}.json`), stocks: mine }));
  for (const j of jobs) writeFileSync(j.job, JSON.stringify({ file: input, sessions, stocks: j.stocks, out: j.out }), { flag: 'wx' });
  say(`counting in ${jobs.length} process${jobs.length === 1 ? '' : 'es'}`);
  const done = await Promise.allSettled(jobs.map((j) => inOwnProcess(worker, j.job)));
  const failed = done.find((d) => d.status === 'rejected');
  if (failed) throw failed.reason;

  let tally = blankTally();
  for (const j of jobs) tally = mergeTallies(tally, JSON.parse(readFileSync(j.out, 'utf8')));
  const result = {
    version: COUNT_VERSION, rule: TRADE_SIZING_VERSION, list: LIST_VERSION, source, computedAt: COMPUTED_AT,
    book: { equityUsd: emptyBookOn(source.lastNight).equityCents / 100, positions: 0 }, options: OPTIONS, costCases: COST_CASES,
    nights: sessions.length, planned, tally: sorted(tally),
  };
  writeFileSync(path.join(out, 'count.json'), `${JSON.stringify(result, null, 2)}\n`, { flag: 'wx' });
  writeFileSync(path.join(out, 'count.md'), reportOf(result), { flag: 'wx' });
  for (const j of jobs) { unlinkSync(j.job); unlinkSync(j.out); }
  rmdirSync(parts);
  say(`done in ${Math.round((Date.now() - started) / 1000)} s: ${path.join(out, 'count.md')}`);
  return result;
}

// run by hand, never when a test imports it
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main(process.argv.slice(2));
