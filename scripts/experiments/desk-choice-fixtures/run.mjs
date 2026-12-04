// scripts/experiments/desk-choice-fixtures/run.mjs
//
// The desk-choice fixtures (experiment prompt of 4 Dec 2026) — THE RUN. No production read, no Firestore, no EODHD, no Exa:
// everything here is fictional. Model calls only.
//   Model        the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own transport (seamTransport with
//                callWithTimeout), unchanged: the same model, output cap and tool choice. Behind the earlier experiments'
//                capped caller (directions-paper-test/lib.mjs costCapped): 100 calls and 5 US dollars, one attempt per
//                call at this layer, at most two in flight. The SDK beneath the seam keeps its own default retries.
//   Credentials  the main checkout's .env.local, parsed in place for this process only (lib.mjs parseEnv); the key is
//                confirmed by name only.
//   The window   (rule 6) checked before every send: before 3:00 pm or from 5:15 pm Central on a trading day; any time on a
//                closed day. A call the window keeps back is recorded "not sent".
//
// THE ORDER. Every request is built first, in one pure pass, and its SHA-256 checked against the committed manifest
// (requests.sha256.json): what is sent is what was committed before the first call. Then the probe: arm 1's first call
// with no tool, alone. If the seat refuses it as an invalid request (HTTP 400), every arm-1 call carries the packet's
// four-field tool and the probe is counted apart; if it answers, it is arm 1's first draw and arm 1 goes on with no tool;
// any other failure stops the run (probe-stopped.json). Then every other call, arm 1,
// arm 2, arm 3, two at a time. Then the counts, the readable file and the report's tables.
//
// --fake            the dry run: the fake model (runtime.mjs); the window is not checked.
// --write-manifest  (with --fake only) write requests.sha256.json from this build.
//
// USAGE: node scripts/experiments/desk-choice-fixtures/run.mjs [--fake] [--write-manifest] [--run <name>]

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { die, costCapped, parseEnv, MAIN_ENV } from '../directions-paper-test/lib.mjs';
import { cellsOf, jobsOf, HERE } from './fixtures.mjs';
import { requestOf, arm1Request, requestTextOf, sha256Of, identityVersionOf } from './requests.mjs';
import { readReply, flagsOf } from './replies.mjs';
import { countsOf } from './counts.mjs';
import { codeTable } from './code.mjs';
import { CAP_CALLS, CAP_USD, IN_FLIGHT, PROBE_TRIES, sendWindowOpen, fakeModel, probeDecisionOf } from './runtime.mjs';
import { renderFounderFile, renderReportTables } from './render.mjs';

export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
export const MANIFEST = path.join(HERE, 'requests.sha256.json');

async function pool(jobs, n) {
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
}

function runFolder(run) {
  const rel = `scripts/output/desk-choice-fixtures/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/DESK_CHOICES_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(path.join(dir, 'requests'), { recursive: true });
  return dir;
}

/** Every request, built once: arm 1 in both forms, arms 2 and 3 with their changes. Keyed by cell (arm 1: `#no-tool`). */
export function buildAll(cells = cellsOf()) {
  const out = {};
  for (const cell of cells) {
    if (cell.arm === 1) {
      out[`${cell.key}#no-tool`] = { content: arm1Request(cell.packet, { withTool: false }), mods: [] };
      out[`${cell.key}#tool`] = { content: arm1Request(cell.packet, { withTool: true }), mods: [] };
    } else out[cell.key] = requestOf(cell);
  }
  return out;
}

export const manifestOf = (built) => Object.fromEntries(Object.entries(built).map(([k, r]) => [k, sha256Of(r.content)]));

async function main() {
  const argv = process.argv;
  const fake = argv.includes('--fake');
  if (argv.includes('--write-manifest') && !fake) die('--write-manifest is for the dry run only');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${fake ? 'dry' : 'run'}-${new Date().toISOString().replace(/[-:.]/g, '').slice(0, 13)}`;
  const startIso = new Date().toISOString();

  // ── Every request, built and checked against the committed manifest. ──
  const cells = cellsOf();
  const jobs = jobsOf(cells);
  const built = buildAll(cells);
  const manifest = manifestOf(built);
  if (argv.includes('--write-manifest')) {
    writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 1)}\n`);
    console.log(`manifest written: ${Object.keys(manifest).length} requests`);
  } else {
    if (!existsSync(MANIFEST)) die('no committed manifest (requests.sha256.json)');
    const want = JSON.parse(readFileSync(MANIFEST, 'utf8'));
    const keys = [...new Set([...Object.keys(want), ...Object.keys(manifest)])];
    const off = keys.filter((k) => want[k] !== manifest[k]);
    if (off.length > 0) die(`${off.length} requests differ from the committed manifest: ${off.slice(0, 5).join(', ')}`);
  }
  console.log(`requests: ${Object.keys(built).length} built, matching the manifest; ${jobs.length} draws planned + 1 probe (cap ${CAP_CALLS} calls, $${CAP_USD})`);
  if (jobs.length + 1 > CAP_CALLS) die('the plan is over the call cap: nothing is sent');
  const runDir = runFolder(runName);
  // One file a cell (arm 1's file holds both of its forms).
  for (const cell of cells) {
    const body = cell.arm === 1 ? { noTool: built[`${cell.key}#no-tool`], tool: built[`${cell.key}#tool`] } : built[cell.key];
    writeFileSync(path.join(runDir, 'requests', `${cell.key}.json`), `${JSON.stringify(body, null, 1)}\n`);
  }

  // ── Credentials, by name only. ──
  let keyValue = null;
  if (!fake) {
    if (!sendWindowOpen()) die('outside the window (rule 6): before 3:00 pm or from 5:15 pm Central on a trading day, or a closed day');
    const env = parseEnv(MAIN_ENV);
    console.log(`env CLAUDE_API_KEY: ${env.CLAUDE_API_KEY ? 'present' : 'ABSENT'} (value not printed)`);
    if (!env.CLAUDE_API_KEY) die('the key is missing');
    keyValue = env.CLAUDE_API_KEY;
    process.env.CLAUDE_API_KEY = keyValue;
  }

  // ── The capped caller and one send. ──
  const transport = fake ? fakeModel() : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS, capUsd: CAP_USD });
  const windowOpen = () => fake || sendWindowOpen();
  const records = [];
  async function send(job, reqKey, { probe = false } = {}) {
    const { cell, draw, label } = job;
    const content = built[reqKey].content;
    const base = { label: probe ? `${label}-probe` : label, arm: cell.arm, cellKey: cell.key, desk: cell.desk, book: cell.book, order: cell.order, item: cell.item, packet: cell.packet, draw, probe, requestKey: reqKey, requestSha256: manifest[reqKey] };
    if (!windowOpen()) { const r = { ...base, outcome: 'not_sent_window' }; records.push(r); return r; }
    const out = await capped.call(base.label, content);
    const log = capped.state.log.filter((l) => l.label === base.label).at(-1) ?? {};
    const money = { usd: log.usd ?? 0, priced: Number.isFinite(log.inputTokens), inputTokens: log.inputTokens ?? null, outputTokens: log.outputTokens ?? null, ms: log.ms ?? null, stopReason: log.stopReason ?? null };
    let r;
    if (out.refused) r = { ...base, outcome: 'refused_by_cap', usd: 0, priced: false };
    else if (out.error) r = { ...base, outcome: 'transport_error', ...money, error: { status: out.error.status ?? null, code: out.error.code ?? null, message: String(out.error.message ?? '').slice(0, 300) } };
    else {
      const read = readReply(out.response, cell.arm);
      const flags = flagsOf({ response: out.response, read, requestText: requestTextOf(content), arm: cell.arm, item: cell.item });
      r = { ...base, outcome: read.parsed ? 'answered' : 'unparsed', choice: read.parsed ? read.choice : null, reason: read.reason ?? null, read, flags, ...money, response: out.response };
    }
    records.push(r);
    console.log(`${r.label}: ${r.outcome}${r.choice ? ` ${r.choice}` : ''}${r.reason ? ` (${r.reason})` : ''}${r.error ? ` (${r.error.status ?? r.error.code ?? 'error'})` : ''} · $${(r.usd ?? 0).toFixed(4)}`);
    return r;
  }

  // ── The probe: arm 1's first draw with no tool, alone. ──
  // The reading of each probe is runtime.mjs probeDecisionOf: only HTTP 400 reads as "the seat refuses a request with no
  // tool"; an overload, a timeout or a dropped connection says nothing about the tool, so that job is recorded as failed
  // (never retried) and the NEXT arm-1 job is sent alone as the probe, up to PROBE_TRIES; any other 4xx stops the run.
  const arm1Jobs = jobs.filter((j) => j.cell.arm === 1);
  if (arm1Jobs[0] !== jobs[0] || jobs[0].draw !== 1) die('the first job is not arm 1\'s first draw');
  const probes = [];
  let arm1WithTool = null;
  for (const job of arm1Jobs.slice(0, PROBE_TRIES)) {
    const rec = await send(job, `${job.cell.key}#no-tool`, { probe: true });
    probes.push({ job, rec });
    const decision = probeDecisionOf(rec);
    console.log(`probe ${probes.length}: ${rec.outcome}${rec.error ? ` (status ${rec.error.status ?? rec.error.code ?? '?'})` : ''} → ${decision}`);
    if (decision === 'tool') { arm1WithTool = true; break; }
    if (decision === 'no_tool') { arm1WithTool = false; break; }
    if (decision === 'stop') break;
  }
  if (arm1WithTool === null) {
    const stop = probes.map(({ rec }) => ({ label: rec.label, outcome: rec.outcome, status: rec.error?.status ?? null, code: rec.error?.code ?? null, usd: rec.usd ?? 0 }));
    writeFileSync(path.join(runDir, 'probe-stopped.json'), `${JSON.stringify(stop, null, 1)}\n`);
    die(`no probe settled the tool question (${probes.length} sent): nothing else is sent`);
  }
  // With no tool, every probe was a real arm-1 draw (failed ones stay failed); with the tool, every probe is counted apart.
  if (!arm1WithTool) for (const { job, rec } of probes) { rec.probe = false; rec.label = job.label; }
  console.log(`arm 1 goes ${arm1WithTool ? 'WITH the four-field tool' : 'with no tool'}`);
  const probeRec = probes[probes.length - 1].rec;

  // ── Every other call, two at a time. ──
  const probed = new Set(probes.map(({ job }) => job.label));
  const rest = arm1WithTool ? jobs : jobs.filter((j) => !probed.has(j.label));
  await pool(rest.map((job) => () => send(job, job.cell.arm === 1 ? `${job.cell.key}#${arm1WithTool ? 'tool' : 'no-tool'}` : job.cell.key)), IN_FLIGHT);
  records.sort((a, b) => (a.probe === b.probe ? jobs.findIndex((j) => j.label === a.label.replace(/-probe$/, '')) - jobs.findIndex((j) => j.label === b.label.replace(/-probe$/, '')) : a.probe ? -1 : 1));
  console.log(`calls ${capped.state.calls}, refused ${capped.state.refused}, failed ${capped.state.failed}, $${capped.state.spentUsd.toFixed(4)}`);

  // ── Written, counted, rendered. ──
  const counts = countsOf(records);
  const results = {
    runName, fake, startIso, endIso: new Date().toISOString(), arm1WithTool, probe: { outcome: probeRec.outcome, error: probeRec.error ?? null }, probes: probes.map(({ job, rec }) => ({ job: job.label, outcome: rec.outcome, status: rec.error?.status ?? null, code: rec.error?.code ?? null })),
    identityVersion: { TF: identityVersionOf('TF'), DV: identityVersionOf('DV') }, code: codeTable(),
    cost: { ...capped.state, log: undefined }, records,
  };
  const files = {
    'results.json': `${JSON.stringify(results, null, 1)}\n`,
    'model-log.json': `${JSON.stringify(capped.state.log, null, 1)}\n`,
    'counts.json': `${JSON.stringify(counts, null, 1)}\n`,
    'DESK_CHOICES_FOR_THE_FOUNDER.md': renderFounderFile(results, counts, built),
    'REPORT_TABLES.md': renderReportTables(results, counts),
  };
  for (const [name, text] of Object.entries(files)) {
    if (keyValue && keyValue.length >= 8 && text.includes(keyValue)) die(`${name} would carry the key: nothing written`);
    writeFileSync(path.join(runDir, name), text);
  }
  for (const r of counts.readings) console.log(`reading ${r.n}: ${r.holds ? 'TRUE' : 'NOT TRUE'} — ${r.count}`);
  console.log(`done → ${path.join(runDir, 'DESK_CHOICES_FOR_THE_FOUNDER.md')}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
