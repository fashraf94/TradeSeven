// scripts/experiments/agent-evals/e1-desk-audit/run.mjs
//
// E1, the desk audit (experiment prompt of 6 Dec 2026) — THE RUN. Model calls only: no search, no bar request, no
// production read or write. The nights and bars are the two stage-1 runs' saved files, read in place (sources.mjs).
//
//   node run.mjs --plan               build everything, check it against the committed files, print what the founder's
//                                     "run" would send (nights, request counts, byte sizes, worst-case and expected
//                                     cost, the interpretations). Sends nothing, writes nothing.
//   node run.mjs --write-committed    write nights.json and requests.sha256.json beside this file (no call).
//   node run.mjs --fake --run <name>  the dry run: every call answered by the fake model (runtime.mjs), through every
//                                     count; no key read, every network request refused by the guard.
//   node run.mjs --run <name>         THE RUN: arm A (360 calls), then arm B (240), then the counts and the blind packet.
//
// BEFORE THE FIRST SEND (each stops the run): the 40 nights and the stage-1 files' SHA-256 equal nights.json; every
// call's request SHA-256 equals requests.sha256.json; the run folder is git-ignored and new; no other experiment's lock;
// the window; the key, confirmed by name only.

import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../../api/_utils/practiceField/agentRun.js';
import { costCapped, parseEnv, MAIN_ENV, worstCaseUsd } from '../../directions-paper-test/lib.mjs';
import { priceUsage } from '../../../../api/_utils/modelPriceTable.js';
import { PRACTICE_FIELD_AGENT_MODEL } from '../../../../api/_utils/practiceField/agentConfig.js';
import { pickAll, nightsFileOf, SPY } from './sources.mjs';
import { nightTable } from './table.mjs';
import { sideTableOf } from './side.mjs';
import { buildRequests, callsOf, manifestOf, sha256Of, requestTextOf, snapshotKeyOf, identityVersionOf } from './requests.mjs';
import { readReply } from './replies.mjs';
import { countsOf, readingsOf, tableRowsOf } from './counts.mjs';
import { blindPacketOf } from './blind.mjs';
import { renderReportTables, sampleTheses } from './render.mjs';
import { CAP_CALLS, CAP_USD, IN_FLIGHT, pool, sendOnce, installFetchGuard, otherLocks, fakeModel, sendWindowOpen } from './runtime.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..', '..');
export const NIGHTS_FILE = path.join(HERE, 'nights.json');
export const MANIFEST_FILE = path.join(HERE, 'requests.sha256.json');
export const OUTPUT_REL = 'scripts/output/agent-evals/e1-desk-audit';
/** desk-choice fixtures' measured usage (run-20261204, 84 calls): input tokens per request byte, and mean output tokens. */
export const EST_TOKENS_PER_BYTE = 0.39;
export const EST_OUTPUT_TOKENS = 1123;
export const PESSIMISTIC_OUTPUT_TOKENS = 3000;
/** Longest wait for the window to open before a call is recorded "not sent" (minutes). */
export const WINDOW_WAIT_MAX_MIN = 150;

export const USAGE = 'usage: node run.mjs --plan | --write-committed | --fake --run <name> | --run <name>';

/** The interpretations fixed before the first call (printed at the WAIT and quoted in the report). */
export const INTERPRETATIONS = Object.freeze([
  'Counted drafts: drafts in answers the product accepts (validateAgentAnswer), naming one of the desk\'s empty slots; every draft of such an answer counts, not only the first per slot.',
  'Cash: per empty slot, accepted draws with no counted draft for it. Refused, cut-off, no-tool and failed draws are counted apart, never as cash. The Shadow desk is counted per slot; its reading 6 holds if either slot meets the line.',
  '"Too few to tell" is under 30 of the reading\'s own unit on a side: drafted names (readings 1, 2, 5), names inside drafts of two or more names (3, 4), accepted draws (6), nights with two or more accepted draws (7), Shadow theses read (8).',
  'Table row 5 answers yes when reading 6 is true for any desk in either arm.',
  'Diversifier sectors: each name\'s sector as its request showed it (mandateSectorOf).',
  'Random picks: drawn without replacement from the night\'s candidate list, the same size as each counted draft.',
  'Rerun agreement: the drafted name set of a draw is every name in its counted drafts; two empty sets agree (1).',
  'Side column: session 1\'s daily open (the first saved session after the night) to session 11\'s close, raw open and close on session 1, adjusted closes from session 1 to 11.',
  'Arm B readings come from the setup record stage 1 used (rebuilt by the same replay and checked against stage 1); the sector funds\' 20-session change is the one new arithmetic.',
  'The resend: an error with no HTTP status (a dropped connection or this run\'s 110-second timeout) is sent once more; the first attempt is charged its worst case.',
  'The window: a closed window pauses the run (up to 150 minutes) rather than skipping calls; a call still kept back is recorded "not sent".',
  '"At least" includes a share or gap on its line to within a billionth: 18/30 − 15/30 reads 9.999…98 points in floating point, and that is 10 points.',
]);

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }

/** The arguments; anything unknown prints the usage and stops before any file is read. */
export function argsOf(argv) {
  const out = { plan: false, writeCommitted: false, fake: false, run: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--plan') out.plan = true;
    else if (a === '--write-committed') out.writeCommitted = true;
    else if (a === '--fake') out.fake = true;
    else if (a === '--run') { out.run = argv[i + 1] ?? null; i += 1; } else return { error: `unknown argument ${a}` };
  }
  const modes = [out.plan, out.writeCommitted, out.run !== null].filter(Boolean).length;
  if (modes !== 1) return { error: 'give exactly one of --plan, --write-committed, --run <name>' };
  if (out.run !== null && !/^[a-z0-9][a-z0-9-]{2,40}$/.test(out.run)) return { error: 'a run name is 3 to 41 lower-case letters, digits or dashes' };
  if (out.fake && out.run === null) return { error: '--fake needs --run <name>' };
  return out;
}

/** Everything the run would send, built from the saved files. */
export function buildWorld() {
  const picks = pickAll();
  const tables = {};
  for (const p of picks) {
    const spyPayload = p.run.payloadOf(SPY);
    for (const night of p.picked) {
      const stage1 = p.run.nights.find((r) => r.night === night);
      const t = nightTable({ night, stretch: p.stretch.id, stage1, payloadOf: p.run.payloadOf });
      const side = sideTableOf({ night, symbols: t.candidates.map((c) => c.symbol), payloadOf: p.run.payloadOf, spyPayload });
      t.side = side.bySymbol;
      t.hold = side.sessions;
      tables[night] = t;
    }
  }
  const ordered = Object.values(tables).sort((a, b) => (a.night < b.night ? -1 : 1));
  const requests = buildRequests(ordered);
  return { picks, tables, requests, calls: callsOf(requests), manifest: manifestOf(requests), nightsFile: nightsFileOf(picks) };
}

/** Compare against the committed files; returns a list of differences (empty: all match). */
export function committedDiffs(world, { nightsFile = NIGHTS_FILE, manifestFile = MANIFEST_FILE } = {}) {
  const diffs = [];
  if (!existsSync(nightsFile)) diffs.push('no committed nights.json');
  else if (JSON.stringify(JSON.parse(readFileSync(nightsFile, 'utf8'))) !== JSON.stringify(world.nightsFile)) diffs.push('the nights or the stage-1 files differ from nights.json');
  if (!existsSync(manifestFile)) diffs.push('no committed requests.sha256.json');
  else {
    const want = JSON.parse(readFileSync(manifestFile, 'utf8'));
    const keys = [...new Set([...Object.keys(want), ...Object.keys(world.manifest)])];
    const off = keys.filter((k) => want[k] !== world.manifest[k]);
    if (off.length > 0) diffs.push(`${off.length} calls' requests differ from requests.sha256.json (${off.slice(0, 3).join(', ')})`);
  }
  return diffs;
}

const quantiles = (xs) => { const s = [...xs].sort((a, b) => a - b); return { min: s[0], median: s[Math.floor(s.length / 2)], max: s.at(-1) }; };

/** The plan's figures (the WAIT print). */
export function planOf(world) {
  const byGroup = {};
  for (const r of Object.values(world.requests)) (byGroup[`${r.deskKey}-${r.arm}`] ||= []).push(r.bytes);
  const cost = { worstUsd: 0, expectedUsd: 0, pessimisticUsd: 0, byArm: {} };
  for (const c of world.calls) {
    const content = world.requests[c.requestKey].content;
    const worst = worstCaseUsd(content).usd;
    const tokensIn = Math.round(world.requests[c.requestKey].bytes * EST_TOKENS_PER_BYTE);
    const exp = priceUsage(PRACTICE_FIELD_AGENT_MODEL, { input_tokens: tokensIn, output_tokens: EST_OUTPUT_TOKENS }).estUsd;
    const pes = priceUsage(PRACTICE_FIELD_AGENT_MODEL, { input_tokens: tokensIn, output_tokens: PESSIMISTIC_OUTPUT_TOKENS }).estUsd;
    cost.worstUsd += worst; cost.expectedUsd += exp; cost.pessimisticUsd += pes;
    const a = (cost.byArm[c.arm] ||= { calls: 0, worstUsd: 0, expectedUsd: 0, pessimisticUsd: 0 });
    a.calls += 1; a.worstUsd += worst; a.expectedUsd += exp; a.pessimisticUsd += pes;
  }
  const nights = Object.values(world.tables).sort((a, b) => (a.night < b.night ? -1 : 1)).map((t) => ({
    night: t.night, stretch: t.stretch, candidates: t.candidates.length, closeBasis: t.closeBasis, notListed: t.notListed.length,
    hold: t.hold, watchlist: { TF: t.watchlists.TF.length, DV: t.watchlists.DV.length }, stage1: t.stage1Agreement,
  }));
  return {
    nights,
    requests: { distinct: Object.keys(world.requests).length, calls: world.calls.length, byArm: { A: world.calls.filter((c) => c.arm === 'A').length, B: world.calls.filter((c) => c.arm === 'B').length } },
    bytes: Object.fromEntries(Object.entries(byGroup).map(([k, v]) => [k, quantiles(v)])),
    cost,
    identityVersions: { momentum_chaser: identityVersionOf('momentum_chaser'), diversifier: identityVersionOf('diversifier') },
    emptyWatchlistNights: { TF: nights.filter((n) => n.watchlist.TF === 0).length, DV: nights.filter((n) => n.watchlist.DV === 0).length },
  };
}

function printPlan(plan) {
  console.log('\n== THE 40 NIGHTS (candidates, close basis, hold sessions, card watchlist sizes) ==');
  for (const n of plan.nights) console.log(`${n.night} ${n.stretch} · ${n.candidates} candidates (${n.closeBasis} close${n.notListed ? `, ${n.notListed} of stage 1's list not priced` : ''}) · hold ${n.hold?.s1} → ${n.hold?.s11} · watchlist TF ${n.watchlist.TF}, DV ${n.watchlist.DV} · stage 1 agrees on ${n.stage1.names} names, ${n.stage1.validChecked} valid pullbacks`);
  console.log(`\n== REQUESTS == ${plan.requests.distinct} distinct; ${plan.requests.calls} calls (arm A ${plan.requests.byArm.A}, arm B ${plan.requests.byArm.B}); identity versions ${JSON.stringify(plan.identityVersions)}`);
  for (const [k, q] of Object.entries(plan.bytes)) console.log(`bytes ${k}: min ${q.min}, median ${q.median}, max ${q.max} (ceiling 40,000)`);
  console.log(`empty-watchlist nights among the 40: TF ${plan.emptyWatchlistNights.TF}, DV ${plan.emptyWatchlistNights.DV}`);
  const c = plan.cost;
  console.log(`\n== COST (cap $${CAP_USD}, ${CAP_CALLS} calls, ${IN_FLIGHT} in flight) ==`);
  console.log(`worst case (every byte a token + the tool allowance, 6,000 output tokens each): $${c.worstUsd.toFixed(2)} — arm A $${c.byArm.A.worstUsd.toFixed(2)}, arm B $${c.byArm.B.worstUsd.toFixed(2)}`);
  console.log(`expected (desk-choice's measured ${EST_TOKENS_PER_BYTE} tokens a byte, ${EST_OUTPUT_TOKENS} output tokens): $${c.expectedUsd.toFixed(2)} — arm A $${c.byArm.A.expectedUsd.toFixed(2)}, arm B $${c.byArm.B.expectedUsd.toFixed(2)}`);
  console.log(`pessimistic (${PESSIMISTIC_OUTPUT_TOKENS} output tokens a call): $${c.pessimisticUsd.toFixed(2)}`);
  console.log('\n== INTERPRETATIONS FIXED BEFORE THE FIRST CALL ==');
  INTERPRETATIONS.forEach((t, i) => console.log(`I-${i + 1}. ${t}`));
}

function runFolder(name) {
  const rel = `${OUTPUT_REL}/${name}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/records.jsonl`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  if (existsSync(dir)) die(`${rel} exists already: a run never writes into an earlier run's folder`);
  mkdirSync(path.join(dir, 'requests'), { recursive: true });
  mkdirSync(path.join(dir, 'raw'), { recursive: true });
  return dir;
}

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function main() {
  const args = argsOf(process.argv.slice(2));
  if (args.error) { console.error(`${args.error}\n${USAGE}`); process.exit(2); }

  console.log('building the 40 nights, their tables and every request from the saved files …');
  const world = buildWorld();
  const plan = planOf(world);

  if (args.writeCommitted) {
    writeFileSync(NIGHTS_FILE, `${JSON.stringify(world.nightsFile, null, 1)}\n`);
    writeFileSync(MANIFEST_FILE, `${JSON.stringify(world.manifest, null, 1)}\n`);
    console.log(`written: nights.json (${world.nightsFile.stretches.map((s) => `${s.id} ${s.nights.length}`).join(', ')}), requests.sha256.json (${Object.keys(world.manifest).length} calls)`);
    return;
  }
  const diffs = committedDiffs(world);
  if (args.plan) {
    printPlan(plan);
    console.log(`\ncommitted files: ${diffs.length ? `DIFFER — ${diffs.join('; ')}` : 'match (nights.json, requests.sha256.json)'}`);
    return;
  }
  if (diffs.length > 0) die(`the build differs from the committed files: ${diffs.join('; ')}`);
  if (world.calls.length + 20 > CAP_CALLS) die('the plan and its resends would pass the call cap');

  // ── The folder, the locks, the guard, the key. ──
  const runDir = runFolder(args.run);
  const locks = otherLocks(runDir);
  if (locks.length > 0) die(`another experiment holds a lock: ${locks.slice(0, 3).join(', ')}`);
  const guard = installFetchGuard();
  let keyValue = null;
  if (!args.fake) {
    if (!sendWindowOpen()) die('outside the window: before 3:00 pm or from 5:15 pm Central on a trading day, or a closed day');
    const env = parseEnv(MAIN_ENV);
    console.log(`env CLAUDE_API_KEY: ${env.CLAUDE_API_KEY ? 'present' : 'ABSENT'} (value not printed)`);
    if (!env.CLAUDE_API_KEY) die('the key is missing');
    keyValue = env.CLAUDE_API_KEY;
    process.env.CLAUDE_API_KEY = keyValue;
  }
  const lockFile = path.join(runDir, 'requests.lock');
  closeSync(openSync(lockFile, 'wx'));
  writeFileSync(lockFile, JSON.stringify({ pid: process.pid, startedAt: new Date().toISOString(), run: args.run }));

  // ── Every request on disk (kept for E3), the nights list for the bench. ──
  for (const r of Object.values(world.requests)) {
    writeFileSync(path.join(runDir, 'requests', `${r.key}.json`), `${JSON.stringify({ key: r.key, night: r.night, deskKey: r.deskKey, arm: r.arm, bytes: r.bytes, sha256: sha256Of(r.content), mods: r.mods, content: r.content }, null, 1)}\n`);
  }
  writeFileSync(path.join(runDir, 'nights.json'), `${JSON.stringify({ ...world.nightsFile, plan: plan.nights }, null, 1)}\n`);

  // ── The calls: arm A, then arm B. ──
  const startIso = new Date().toISOString();
  const transport = args.fake ? fakeModel() : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS, capUsd: CAP_USD });
  const windowOpen = () => args.fake || sendWindowOpen();
  const untilWindow = async () => {
    const until = Date.now() + WINDOW_WAIT_MAX_MIN * 60_000;
    while (!windowOpen() && Date.now() < until) await sleep(60_000);
  };
  const records = [];
  let halt = null;
  const recordsFile = path.join(runDir, 'records.jsonl');
  async function one(call) {
    if (halt) return;
    const req = world.requests[call.requestKey];
    const sha = sha256Of(req.content);
    if (sha !== world.manifest[call.label]) { halt = `${call.label}: the request differs from the manifest; nothing more is sent`; return; }
    await untilWindow();
    const sentAt = new Date().toISOString();
    const out = await sendOnce(capped, call.label, req.content, { windowOpen });
    const t = world.tables[call.night];
    const read = readReply(out.response, { deskKey: call.deskKey, candidates: t.candidates.map((c) => c.symbol), snapshotKey: snapshotKeyOf(call.night), requestText: requestTextOf(req.content) });
    const usage = out.response?.usage ?? null;
    // Tripwires on a real run: a reply the fetch guard never saw means the guard is not in the send path (the cost line's
    // "$0 for search and bars" would stand on nothing); a reply with no usage cannot be priced. Either stops the run.
    if (!args.fake && out.response && guard.tally.allowed === 0) halt ||= `${call.label}: a reply arrived but the fetch guard saw no request; nothing more is sent`;
    if (!args.fake && out.response && !usage) halt ||= `${call.label}: a reply arrived with no usage; nothing more is sent`;
    const rec = {
      ...call, requestSha256: sha, sentAt,
      ...read,
      reason: out.notSent ? `not_sent_${out.notSent}` : out.error ? `transport_error:${out.error.status ?? out.error.code ?? out.error.name ?? 'error'}` : read.reason,
      usage: usage ? { input: usage.input_tokens ?? null, output: usage.output_tokens ?? null, cacheRead: usage.cache_read_input_tokens ?? 0, cacheWrite: usage.cache_creation_input_tokens ?? 0 } : null,
      usd: out.attempts.reduce((s, a) => s + (a.usd ?? 0), 0),
      attempts: out.attempts,
      stopReason: out.response?.stop_reason ?? null,
    };
    records.push(rec);
    if (out.response) writeFileSync(path.join(runDir, 'raw', `${call.label}.json`), `${JSON.stringify(out.response, null, 1)}\n`);
    appendFileSync(recordsFile, `${JSON.stringify(rec)}\n`);
    console.log(`${call.label}: ${rec.outcome}${rec.accepted ? ` · ${rec.drafts.length} drafts` : ` · ${rec.reason}`} · $${rec.usd.toFixed(4)}${out.attempts.length > 1 ? ' (resent)' : ''}`);
  }
  try {
    for (const arm of ['A', 'B']) {
      const jobs = world.calls.filter((c) => c.arm === arm).map((c) => () => one(c));
      await pool(jobs, IN_FLIGHT);
      console.log(`arm ${arm} done: calls ${capped.state.calls}, failed ${capped.state.failed}, refused by cap ${capped.state.refused}, $${capped.state.spentUsd.toFixed(4)}`);
    }
  } finally {
    try { unlinkSync(lockFile); } catch { /* gone */ }
  }
  if (halt) die(halt);

  // ── Counts, readings, the blind packet, the tables. ──
  const order = new Map(world.calls.map((c, i) => [c.label, i]));
  records.sort((a, b) => order.get(a.label) - order.get(b.label));
  const counts = countsOf(records, world.tables);
  const readings = readingsOf(counts, null);
  const rows = tableRowsOf(readings);
  const blind = blindPacketOf(records, world.tables);
  const byArm = Object.fromEntries(['A', 'B'].map((arm) => {
    const rs = records.filter((r) => r.arm === arm);
    return [arm, { calls: rs.reduce((s, r) => s + r.attempts.filter((a) => a.sent).length, 0), inputTokens: rs.reduce((s, r) => s + (r.usage?.input ?? 0), 0), outputTokens: rs.reduce((s, r) => s + (r.usage?.output ?? 0), 0), usd: Number(rs.reduce((s, r) => s + r.usd, 0).toFixed(4)) }];
  }));
  const cost = {
    calls: capped.state.calls, failed: capped.state.failed, refusedByCap: capped.state.refused, unpriced: capped.state.unpriced, usd: Number(capped.state.spentUsd.toFixed(4)), byArm,
    networkRequests: guard.tally.allowed, networkHosts: guard.tally.hosts, networkRefused: guard.tally.refused.length, searchUsd: 0, barsUsd: 0,
  };
  guard.undo();
  const meta = { runName: args.run, fake: args.fake, startIso, endIso: new Date().toISOString(), interpretations: INTERPRETATIONS };
  const files = {
    'counts.json': `${JSON.stringify(counts, null, 1)}\n`,
    'readings.json': `${JSON.stringify({ meta, rows, readings, cost }, null, 1)}\n`,
    'model-log.json': `${JSON.stringify(capped.state.log, null, 1)}\n`,
    'blind-packet.md': blind.markdown,
    'blind-key.json': `${JSON.stringify({ note: 'Maps each blind-packet id back. Kept apart from the packet.', counts: blind.counts, key: blind.key }, null, 1)}\n`,
    'REPORT_TABLES.md': renderReportTables({ rows, readings, counts, samples: sampleTheses(records), cost, meta }),
  };
  for (const [name, text] of Object.entries(files)) {
    if (keyValue && keyValue.length >= 8 && text.includes(keyValue)) die(`${name} would carry the key: nothing written`);
    writeFileSync(path.join(runDir, name), text);
  }
  for (const r of rows) console.log(`row ${r.row}: ${r.answer} — ${Object.entries(r.behind).map(([k, v]) => `${k} ${v}`).join('; ')}`);
  console.log(`cost: ${JSON.stringify(cost)}`);
  console.log(`done → ${runDir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
