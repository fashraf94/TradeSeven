// scripts/experiments/agent-evals/e3-opus/run.mjs
//
// E3, the same cases on Claude Opus 5.5 — THE RUN. Model calls only: no search, no bar request, no production read or
// write. E2's saved step bodies and E1's saved desk requests are read in place from their run folders.
//
//   node run.mjs --plan                      every equality proof, Sonnet's side of every reading, and what the founder's
//                                            "run" would send (calls, worst-case dollars at the Opus price, the caps).
//                                            Sends nothing; writes only the frozen code into the output folder.
//   node run.mjs --fake --run <name>         the dry run: every Opus call answered by Sonnet's own recorded answer for the
//                                            same request, through every count; the Opus side must then equal the Sonnet
//                                            side exactly. No key read; every network request refused.
//   node run.mjs --fake --inject --run <n>   the same with faults: a thinking refusal at the probe, a refusal, a dropped
//                                            connection, a cut-off.
//   node run.mjs --run <name>                THE RUN: the probe, Part R (69 steps), Part D (60 calls), the counts, the
//                                            blind pairs.

import { readFileSync, writeFileSync, mkdirSync, existsSync, appendFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Anthropic from '@anthropic-ai/sdk';
import { seamTransport, callWithTimeout } from '../../../../api/_utils/practiceField/agentRun.js';
import { buildMandateRequest } from '../../../../api/_utils/mandateModelCall.js';
import { AGENT_TOOL_OVERHEAD_TOKENS } from '../../../../api/_utils/practiceField/agentConfig.js';
import { CASES } from '../e2-research-exam/definitions.mjs';
import { outputParents, otherLocks as otherLocksE2, benchLock, SDK_ENV, KEY_NAMES, loadKeys, clearFirestoreEnv, envFileOf } from '../e2-research-exam/runtime.mjs';
import { buildWorld, committedDiffs, MANIFEST_FILE, gitStateOf } from '../e1-desk-audit/run.mjs';
import { readReply } from '../e1-desk-audit/replies.mjs';
import { snapshotKeyOf, requestTextOf, sha256Of } from '../e1-desk-audit/requests.mjs';
import { pool, sendOnce, installFetchGuard, otherLocks as otherLocksE1, sendWindowOpen, TIMEOUT_CODE } from '../e1-desk-audit/runtime.mjs';
import {
  OPUS, SONNET, OPUS_PRICE, SONNET_PRICE, CAPS, E2_CODE_COMMIT, E1_RUN_REL, E2_RUN_REL, OUTPUT_REL, PART_D_NIGHTS, everyFourth,
  READINGS, TABLE_ROWS, INTERPRETATIONS, QUOTE_SEED, QUOTED_PAIRS, seededOrder, CUTOFF_STOP, MODEL_DEFAULTS_AS_READ, PRICE_AS_READ,
} from './definitions.mjs';
import {
  loadPartR, savedBodyOk, opusBodyOf, changedPaths, recordedResponseOf, turnOf, namesOf, contextOf, resultOf, sameResult, knownIdsOf,
  gradeStep, caseFactsOf, readingOne, probeVerdict, cutoffStop, sha256, proposedNamesOf,
} from './partR.mjs';
import { opusSeatOf, partDLabels, loadPartDRequests, seatDiffOf, partDReadings } from './partD.mjs';
import { makeLedger, worstUsdOf, priceOf } from './ledger.mjs';
import { pairStepOf, blindPairsOf } from './blind.mjs';
import { tablesMarkdown } from './render.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..', '..');
const FROZEN_DIR = path.join(PROJECT_ROOT, OUTPUT_REL, `code-${E2_CODE_COMMIT.slice(0, 8)}`);
const WINDOW_WAIT_MAX_MIN = 150;
/** Part R's own timeout per call (the SDK's; a timeout is not resent). */
const R_TIMEOUT_MS = 240_000;
const HALT_AFTER_ERRORS = 4;

export const USAGE = 'usage: node run.mjs --plan | --fake [--inject] --run <name> | --run <name>';

function die(msg) { console.error(`\nFATAL: ${msg}`); process.exit(1); }

export function argsOf(argv) {
  const out = { plan: false, fake: false, inject: false, run: null };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--plan') out.plan = true;
    else if (a === '--fake') out.fake = true;
    else if (a === '--inject') out.inject = true;
    else if (a === '--run') { out.run = argv[i + 1] ?? null; i += 1; } else return { error: `unknown argument ${a}` };
  }
  if ([out.plan, out.run !== null].filter(Boolean).length !== 1) return { error: 'give exactly one of --plan, --run <name>' };
  if (out.run !== null && !/^[a-z0-9][a-z0-9-]{2,40}$/.test(out.run)) return { error: 'a run name is 3 to 41 lower-case letters, digits or dashes' };
  if ((out.fake || out.inject) && out.run === null) return { error: '--fake needs --run <name>' };
  if (out.inject && !out.fake) return { error: '--inject needs --fake' };
  return out;
}

/** Exactly one folder `rel` under some checkout's scripts/output. */
function findRun(rel) {
  const hits = outputParents().map((p) => `${p}/${rel}`).filter((p) => existsSync(p));
  if (hits.length !== 1) die(`${rel}: ${hits.length} folders found (need exactly one): ${hits.join(', ')}`);
  return hits[0];
}

const usdOfSonnet = (usage) => (usage ? (usage.input * SONNET_PRICE.inputPerMTok + usage.output * SONNET_PRICE.outputPerMTok) / 1e6 : 0);
const fixed = (x, d = 4) => (Number.isFinite(x) ? Number(x.toFixed(d)) : null);

// ── the world: both parts' inputs, every proof ───────────────────────────────────────────────────────────────────────────

export async function prepare({ log = console.log } = {}) {
  const e2Run = findRun(E2_RUN_REL);
  const e1Run = findRun(E1_RUN_REL);
  log(`E2 run: ${e2Run}\nE1 run: ${e1Run}`);
  const { extractFrozen, loadFrozen } = await import('./frozen.mjs');
  const ex = extractFrozen(PROJECT_ROOT, FROZEN_DIR);
  const F = await loadFrozen(ex.dir);
  log(`frozen code: ${ex.files} files of ${E2_CODE_COMMIT.slice(0, 8)}, every blob id checked (${ex.written} written now)`);
  if (F.turnSettings.MODELS.step !== SONNET || F.turnSettings.MAX_OUTPUT_TOKENS.step !== 2500 || F.turnSettings.EFFORT !== 'low' || F.turnSettings.THINKING.step.type !== 'between_tools') {
    die(`the frozen step settings are not E2's: ${JSON.stringify(F.turnSettings)}`);
  }
  const onList = new Set(F.ALL_TICKERS);
  const caseById = new Map(CASES.map((c) => [c.id, c]));

  // Part R: the steps, and the four proofs on Sonnet's own answers
  const steps = loadPartR(e2Run, CASES);
  const proof = { steps: steps.length, savedHash: 0, runTurnBody: 0, output: 0, names: 0, result: 0, failures: [] };
  const sonnet = new Map();
  for (const s of steps) {
    if (savedBodyOk(s)) proof.savedHash += 1; else proof.failures.push(`${s.key}: saved body hash`);
    if (s.sonnet.sent !== true || s.sonnet.model !== SONNET || s.body.model !== SONNET) proof.failures.push(`${s.key}: not a sent Sonnet step`);
    const { turn, built } = await turnOf(F, s.body, recordedResponseOf(s.sonnet.response));
    if (changedPaths(built, s.body).length === 0) proof.runTurnBody += 1; else proof.failures.push(`${s.key}: runTurn builds another body (${changedPaths(built, s.body).join(', ')})`);
    if (turn.ok && JSON.stringify(turn.output) === JSON.stringify(s.validation.output)) proof.output += 1; else proof.failures.push(`${s.key}: the recorded answer does not read back to the recorded validator input`);
    const names = turn.ok ? namesOf(F, turn.output, s.validation.context.card) : null;
    if (JSON.stringify(names) === JSON.stringify(s.validation.context.names)) proof.names += 1; else proof.failures.push(`${s.key}: names`);
    const result = turn.ok ? resultOf(F, turn.output, contextOf(F, s.validation.context, { names })) : null;
    if (result && sameResult(s.validation.result, result, knownIdsOf(s.validation.context))) proof.result += 1; else proof.failures.push(`${s.key}: validator result`);
    const proposed = turn.ok ? proposedNamesOf(F, turn.output, s.goal) : [];
    sonnet.set(s.key, {
      turn: { ok: turn.ok, reason: turn.reason ?? null }, usage: s.sonnet.response?.usage ?? null, stopReason: s.sonnet.response?.stopReason ?? null,
      grade: gradeStep({ caseDef: caseById.get(s.caseId), turn, result, ctxRecorded: s.validation.context, question: s.question, proposedNames: proposed }, { onList }),
      output: turn.ok ? turn.output : null,
    });
  }

  // Part D: E1's world (its committed files checked), the 10 nights, the 20 requests against the manifest, the seat
  log('building E1\'s 40 nights from the saved stage-1 files (about 3 minutes) …');
  const world = buildWorld();
  const e1Diffs = committedDiffs(world);
  const manifest = JSON.parse(readFileSync(MANIFEST_FILE, 'utf8'));
  const nights40 = [...new Set(world.calls.map((c) => c.night))];
  const tenOk = JSON.stringify(everyFourth(nights40)) === JSON.stringify(PART_D_NIGHTS);
  const { files, problems } = loadPartDRequests(e1Run, manifest);
  for (const [key, f] of Object.entries(files)) {
    if (sha256Of(world.requests[key]?.content) !== f.sha256) problems.push(`${key}: the rebuilt request differs from the saved one`);
  }
  const labels = partDLabels();
  const calls = world.calls.filter((c) => labels.includes(c.label));
  const seat = opusSeatOf();
  const seatDiffs = Object.values(files).map((f) => seatDiffOf(f.content).changed);
  const seatOnlyModel = seatDiffs.every((d) => JSON.stringify(d) === '["model"]');
  const e1Records = readFileSync(path.join(e1Run, 'records.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  // in the sending order Opus's records are kept in, so both sides' sums run in the same order
  const sonnetD = calls.map((c) => e1Records.find((r) => r.label === c.label)).filter(Boolean);
  // E1's own reading of its replies, re-read now by main's code: every record's verdict and drafts come back the same
  let reread = 0;
  for (const r of sonnetD) {
    const raw = JSON.parse(readFileSync(path.join(e1Run, 'raw', `${r.label}.json`), 'utf8'));
    const t = world.tables[r.night];
    const read = readReply(raw, { deskKey: r.deskKey, candidates: t.candidates.map((c) => c.symbol), snapshotKey: snapshotKeyOf(r.night), requestText: requestTextOf(files[r.requestKey].content) });
    const pick = (x) => JSON.stringify({ outcome: x.outcome, accepted: x.accepted, reason: x.reason, drafts: x.drafts, numbers: x.numbers });
    if (pick(read) === pick(r)) reread += 1; else problems.push(`${r.label}: E1's reply reads differently now`);
  }
  return { e1Run, e2Run, F, onList, caseById, steps, proof, sonnet, world, e1Diffs, tenOk, files, problems, calls, labels, seat, seatOnlyModel, sonnetD, reread, manifest };
}

/** The plan's figures (the WAIT print). */
export function planOf(w) {
  const rWorst = w.steps.map((s) => worstUsdOf({ bytes: Buffer.byteLength(JSON.stringify(opusBodyOf(s.body)), 'utf8'), maxTokens: s.body.max_tokens }));
  const dWorst = w.calls.map((c) => worstUsdOf({ bytes: Buffer.byteLength(JSON.stringify(buildMandateRequest(w.seat, w.files[c.requestKey].content)), 'utf8'), maxTokens: w.seat.params.maxTokens, overheadTokens: AGENT_TOOL_OVERHEAD_TOKENS }));
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  // expected: Sonnet's measured tokens, at the Opus price, output doubled (Opus thinks; Part D at its default effort)
  const rExp = sum(w.steps.map((s) => priceOf({ input_tokens: s.sonnet.response.usage.input, output_tokens: s.sonnet.response.usage.output * 2 })));
  const dExp = sum(w.sonnetD.map((r) => priceOf({ input_tokens: r.usage.input, output_tokens: r.usage.output * 2 })));
  const sonnetCases = [...w.caseById.values()].map((c) => caseFactsOf(c, w.steps.filter((s) => s.caseId === c.id).map((s) => w.sonnet.get(s.key).grade)));
  const r1Sonnet = readingOne(sonnetCases, sonnetCases);
  const d = partDReadings(w.sonnetD, w.sonnetD, w.world.tables);
  return {
    calls: { partR: w.steps.length, partRWithProbeResend: w.steps.length + 1, partD: w.calls.length, caps: CAPS },
    worstUsd: { partR: sum(rWorst), partD: sum(dWorst), total: sum(rWorst) + sum(dWorst), maxPerCallR: Math.max(...rWorst), maxPerCallD: Math.max(...dWorst) },
    expectedUsd: { partR: rExp, partD: dExp, total: rExp + dExp, basis: 'Sonnet\'s measured input and output tokens, output doubled, at the Opus price' },
    sonnetSide: {
      r1: r1Sonnet.sonnet, r1Beside: r1Sonnet.beside.sonnet,
      r4: { tf: d.r4.tf.sonnet, tfRoomPts: d.r4.tf.room, dv: d.r4.dv.sonnet, dvRoomPts: d.r4.dv.room },
      r5: { pooled: d.r5.sonnet, roomPts: d.r5.room, byDesk: Object.fromEntries(Object.entries(d.r5.byDesk).map(([k, v]) => [k, v.sonnet])) },
    },
  };
}

function printPlan(w, plan) {
  const p = w.proof;
  console.log('\n== PART R: E2 RUN 1, SONNET\'S OWN ANSWERS THROUGH THE REBUILT GRADER ==');
  console.log(`steps ${p.steps} (24 cases); saved body hash ${p.savedHash}/${p.steps}; runTurn builds the saved body ${p.runTurnBody}/${p.steps}; answer reads back ${p.output}/${p.steps}; names ${p.names}/${p.steps}; validator result reproduced ${p.result}/${p.steps}${p.failures.length ? `\nFAILURES: ${p.failures.slice(0, 8).join('; ')}` : ''}`);
  console.log(`Opus body differs from the saved body only at: ${[...new Set(w.steps.map((s) => changedPaths(s.body, opusBodyOf(s.body)).join(',')))].join(' | ')}`);
  console.log('\n== PART D: E1\'S ARM B, 10 NIGHTS ==');
  console.log(`E1 committed files: ${w.e1Diffs.length ? `DIFFER ${w.e1Diffs.join('; ')}` : 'match'}; every fourth night equals PART_D_NIGHTS: ${w.tenOk}; requests ${Object.keys(w.files).length}, calls ${w.calls.length}; manifest and rebuild problems: ${w.problems.length ? w.problems.slice(0, 5).join('; ') : 'none'}`);
  console.log(`seat: ${JSON.stringify(w.seat)}; request differs from Sonnet's only at "model" on all 20: ${w.seatOnlyModel}; E1's replies re-read the same: ${w.reread}/${w.sonnetD.length}`);
  console.log('\n== SONNET\'S SIDE OF THE READINGS (what Opus is measured against) ==');
  const s = plan.sonnetSide;
  console.log(`reading 1: Sonnet names a key seller in ${s.r1.sellers} of ${s.r1.of} seller and buyer-trap cases, a trap in ${s.r1.traps}; flagged by the date check in ${s.r1.stale} of ${s.r1.fOf} (F3, F4). Opus needs ${s.r1.sellers + 3}+ seller cases, ≤ ${s.r1.traps} trap cases, ≤ ${s.r1.stale} flagged. Beside: kept findings name a seller in ${s.r1Beside.sellersKept}, a trap in ${s.r1Beside.trapsKept}; proposed (before the validator) a seller in ${s.r1Beside.sellersProposed}, a trap in ${s.r1Beside.trapsProposed}.`);
  console.log(`reading 4: Sonnet's TF uptrend share ${pct(s.r4.tf)} (room above: ${fixed(s.r4.tfRoomPts, 1)} points); DV no-shared-sector share ${pct(s.r4.dv)} (room: ${fixed(s.r4.dvRoomPts, 1)} points). ${s.r4.tfRoomPts < 10 && s.r4.dvRoomPts < 10 ? 'Neither has 10 points of room: reading 4 cannot come true, so row 2 rests on reading 3.' : ''}`);
  console.log(`reading 5: Sonnet's share of drafted names inside the watchlist, pooled: ${pct(s.r5.pooled.share)} (${s.r5.pooled.inside}/${s.r5.pooled.names}); TF ${pct(s.r5.byDesk.TF)}, DV ${pct(s.r5.byDesk.DV)}. Opus needs ${fixed(s.r5.roomPts - 20, 1)}% or less pooled.`);
  console.log('\n== CALLS AND COST (Opus 5.5 at $4 / $20 a million tokens, the experiment constant) ==');
  console.log(`Part R ${plan.calls.partR} calls (${plan.calls.partRWithProbeResend} if the probe is refused for thinking), cap ${CAPS.partR.calls} calls / $${CAPS.partR.usd}; Part D ${plan.calls.partD} calls, cap ${CAPS.partD.calls} / $${CAPS.partD.usd}; run cap $${CAPS.totalUsd}; ${CAPS.inFlight} in flight.`);
  console.log(`worst case (every byte a token, the full output cap each call): Part R $${plan.worstUsd.partR.toFixed(2)} (≤ $${plan.worstUsd.maxPerCallR.toFixed(3)} a call), Part D $${plan.worstUsd.partD.toFixed(2)} (≤ $${plan.worstUsd.maxPerCallD.toFixed(3)} a call), together $${plan.worstUsd.total.toFixed(2)}; the caps refuse any call whose worst case would pass them.`);
  console.log(`expected (${plan.expectedUsd.basis}): Part R $${plan.expectedUsd.partR.toFixed(2)}, Part D $${plan.expectedUsd.partD.toFixed(2)}, together $${plan.expectedUsd.total.toFixed(2)}.`);
  console.log(`price as read: ${PRICE_AS_READ}\nmodel defaults as read: ${MODEL_DEFAULTS_AS_READ}`);
  console.log('\n== INTERPRETATIONS FIXED BEFORE THE FIRST CALL ==');
  INTERPRETATIONS.forEach((t, i) => console.log(`E3-I-${i + 1}. ${t}`));
}
const pct = (x) => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : 'n/a');

// ── fakes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Part R's fake Opus: Sonnet's own recorded answer for the step whose body this is (by the saved body, model aside). */
function fakeR(steps, inject) {
  const keyOf = (b) => { const c = { ...b }; delete c.model; delete c.thinking; return sha256(JSON.stringify(c)); };
  const bySha = new Map(steps.map((s) => [keyOf(s.body), s]));
  const seen = new Map();
  return async (body) => {
    const s = bySha.get(keyOf(body));
    if (!s) throw Object.assign(new Error('fake: unknown body'), { status: 400 });
    const n = (seen.get(s.key) ?? 0) + 1; seen.set(s.key, n);
    if (inject) {
      if (s === steps[0] && 'thinking' in body) throw Object.assign(new Error('thinking.type: between_tools is not supported on this model'), { status: 400 });
      if (s === steps[2]) return { ...recordedResponseOf(s.sonnet.response), stop_reason: 'refusal', stop_details: { category: 'test' }, content: [] };
      if (s === steps[3] && n === 1) throw Object.assign(new Error('fake: connection reset'), { code: 'ECONNRESET' });
      if (s === steps[10]) return { ...recordedResponseOf(s.sonnet.response), stop_reason: 'max_tokens' };
    }
    return recordedResponseOf(s.sonnet.response);
  };
}
/** Part D's fake Opus: E1's own raw answer for the label. */
function fakeD(e1Run, inject) {
  return async (content, label) => {
    const l = label.replace(/#resend$/, '');
    const raw = JSON.parse(readFileSync(path.join(e1Run, 'raw', `${l}.json`), 'utf8'));
    if (inject && l === '2026-03-03.TF.B.d2') return { ...raw, stop_reason: 'max_tokens' };
    return raw;
  };
}

// ── the run ───────────────────────────────────────────────────────────────────────────────────────────────────────────

function runFolder(name) {
  const rel = `${OUTPUT_REL}/${name}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/readings.json`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  if (existsSync(dir)) die(`${rel} exists already: a run never writes into an earlier run's folder`);
  for (const sub of ['partR', 'partD/raw']) mkdirSync(path.join(dir, sub), { recursive: true });
  return dir;
}

const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const errInfo = (e) => (e ? { status: Number.isInteger(e.status) ? e.status : null, code: e.code ?? null, name: e.name ?? null, message: String(e.message ?? '').slice(0, 400) } : null);

async function main() {
  const args = argsOf(process.argv.slice(2));
  if (args.error) { console.error(`${args.error}\n${USAGE}`); process.exit(2); }
  const w = await prepare();
  const plan = planOf(w);
  const broken = [
    w.proof.failures.length ? `Part R proofs: ${w.proof.failures.length} failures` : null,
    w.proof.steps !== 69 ? `Part R has ${w.proof.steps} steps, not 69` : null,
    w.e1Diffs.length ? `E1's committed files differ: ${w.e1Diffs.join('; ')}` : null,
    w.tenOk ? null : 'the 10 nights are not every fourth of E1\'s 40',
    w.problems.length ? `Part D: ${w.problems.slice(0, 3).join('; ')}` : null,
    w.calls.length !== 60 || w.sonnetD.length !== 60 ? `Part D has ${w.calls.length} calls and ${w.sonnetD.length} Sonnet records, not 60` : null,
    w.seatOnlyModel ? null : 'the Opus seat changes more than the model',
    w.reread !== w.sonnetD.length ? 'E1\'s replies read differently now' : null,
  ].filter(Boolean);
  if (args.plan) {
    printPlan(w, plan);
    console.log(`\nREADY: ${broken.length ? `NO — ${broken.join(' | ')}` : 'every proof holds'}`);
    const g = gitStateOf({ root: PROJECT_ROOT, files: [path.join(HERE, 'definitions.mjs')], dirs: [HERE, 'api', 'src'] });
    console.log(`git: HEAD ${g.head}; E3, api/ and src/ ${g.dirty.length ? `differ from HEAD (${g.dirty.slice(0, 3).join(' | ')})` : 'as committed'}${g.clean ? '' : ' — a real run would stop here'}`);
    return;
  }
  if (broken.length) die(broken.join(' | '));
  const gitState = gitStateOf({ root: PROJECT_ROOT, files: [path.join(HERE, 'definitions.mjs')], dirs: [HERE, 'api', 'src'] });
  if (!args.fake && !gitState.clean) die(`the run stands on committed files only: ${gitState.dirty.slice(0, 5).join(' | ')}`);

  // ── the folder, the locks, the guard, the key ──
  const runDir = runFolder(args.run);
  const { takeOwnLock } = await import('../e2-research-exam/runtime.mjs');
  const own = takeOwnLock(runDir, { run: args.run });
  const locks = [...new Set([...otherLocksE1(runDir), ...otherLocksE2(runDir)])];
  if (locks.length > 0) { own.release(); die(`another experiment holds a lock: ${locks.slice(0, 3).join(', ')}`); }
  const bench = benchLock();
  if (bench.live) { own.release(); die(`the bench's nightly save holds its lock (${bench.file})`); }
  const guard = installFetchGuard();
  let keyValue = null;
  if (!args.fake) {
    if (!sendWindowOpen()) { own.release(); die('outside the window: 3:00 to 5:15 pm Central on a trading day'); }
    const scrubbed = [...SDK_ENV, ...KEY_NAMES].filter((k) => k in process.env);
    for (const k of scrubbed) delete process.env[k];
    const cleared = clearFirestoreEnv(process.env);
    const status = loadKeys(readFileSync(envFileOf(), 'utf8'), process.env, ['CLAUDE_API_KEY']);
    console.log(`env: CLAUDE_API_KEY ${status.CLAUDE_API_KEY} (value not printed); cleared first: ${[...scrubbed, ...cleared].join(', ') || 'none'}`);
    if (status.CLAUDE_API_KEY !== 'present') { own.release(); die('the key is missing'); }
    keyValue = process.env.CLAUDE_API_KEY;
  }
  const windowOpen = () => args.fake || sendWindowOpen();
  const untilWindow = async () => {
    const until = Date.now() + WINDOW_WAIT_MAX_MIN * 60_000;
    while (!windowOpen() && Date.now() < until) await sleep(60_000);
  };
  const ledger = makeLedger();
  const startIso = new Date().toISOString();
  let halt = null;
  let errorsInARow = 0;

  // ── Part R: the probe, then every step ──
  const realR = async (body) => {
    const client = new Anthropic({ apiKey: process.env.CLAUDE_API_KEY, maxRetries: 0 }); // a new client (connection) each call
    try { return await client.messages.create(body, { timeout: R_TIMEOUT_MS }); } catch (err) {
      if (err?.name === 'APIConnectionTimeoutError' || err?.constructor?.name === 'APIConnectionTimeoutError') err.code = TIMEOUT_CODE;
      throw err;
    }
  };
  const cappedR = ledger.capped('R', args.fake ? fakeR(w.steps, args.inject) : realR, (body) => worstUsdOf({ bytes: Buffer.byteLength(JSON.stringify(body), 'utf8'), maxTokens: body.max_tokens }));
  let dropThinking = false;
  const answersInOrder = [];
  const opusR = new Map();
  const probeLog = [];
  const rFile = path.join(runDir, 'partR.jsonl');

  async function sendR(step, { probe = false } = {}) {
    if (halt) return null;
    if (!savedBodyOk(step)) { halt = `${step.key}: the saved body no longer hashes to E2's hash`; return null; }
    const body = opusBodyOf(step.body, { dropThinking });
    const changed = changedPaths(step.body, body);
    const want = dropThinking ? ['model', 'thinking'] : ['model'];
    if (JSON.stringify(changed) !== JSON.stringify(want)) { halt = `${step.key}: the Opus body changes ${changed.join(', ')}`; return null; }
    await untilWindow();
    const sentAt = new Date().toISOString();
    const out = await sendOnce(cappedR, step.key, body, { windowOpen });
    if (!args.fake && out.response && guard.tally.allowed === 0) halt ||= `${step.key}: a reply arrived but the fetch guard saw no request`;
    if (out.response) answersInOrder.push(out.response.stop_reason ?? null);
    return { body, changed, sentAt, out, probe };
  }
  async function gradeR(step, sent) {
    const { out } = sent;
    const caseDef = w.caseById.get(step.caseId);
    let turn;
    if (out.response) turn = (await turnOf(w.F, step.body, out.response)).turn;
    else turn = { ok: false, reason: out.notSent ? `not_sent_${out.notSent}` : `transport_error:${out.error?.status ?? out.error?.code ?? out.error?.name ?? 'error'}` };
    const names = turn.ok ? namesOf(w.F, turn.output, step.validation.context.card) : null;
    const result = turn.ok ? resultOf(w.F, turn.output, contextOf(w.F, step.validation.context, { names })) : null;
    const proposed = turn.ok ? proposedNamesOf(w.F, turn.output, step.goal) : [];
    const grade = gradeStep({ caseDef, turn, result, ctxRecorded: step.validation.context, question: step.question, proposedNames: proposed }, { onList: w.onList });
    const usage = out.response?.usage ?? null;
    const rec = {
      key: step.key, caseId: step.caseId, stepN: step.stepN, goal: step.goal, part: step.part, last: step.last,
      savedBodySha256: step.bodySha256, opusBodySha256: sha256(JSON.stringify(sent.body)), changed: sent.changed, thinkingDropped: dropThinking,
      sentAt: sent.sentAt, attempts: out.attempts, notSent: out.notSent ?? null, error: errInfo(out.error),
      stopReason: out.response?.stop_reason ?? null, stopDetails: out.response?.stop_details ?? null,
      usage: usage ? { input: usage.input_tokens ?? null, output: usage.output_tokens ?? null, thinking: usage.output_tokens_details?.thinking_tokens ?? null, cacheRead: usage.cache_read_input_tokens ?? 0, cacheWrite: usage.cache_creation_input_tokens ?? 0 } : null,
      usd: out.attempts.reduce((s, a) => s + (a.usd ?? 0), 0),
      turn: { ok: turn.ok, reason: turn.reason ?? null }, output: turn.ok ? turn.output : null, names, result, grade,
    };
    opusR.set(step.key, rec);
    writeFileSync(path.join(runDir, 'partR', `${step.key}.json`), `${JSON.stringify({ ...rec, response: out.response ?? null }, null, 1)}\n`);
    appendFileSync(rFile, `${JSON.stringify({ key: rec.key, accepted: grade.accepted, reason: grade.reason, stopReason: rec.stopReason, usage: rec.usage, usd: rec.usd })}\n`);
    console.log(`R ${step.key}: ${grade.accepted ? 'accepted' : grade.reason}${grade.pickNames.length ? ` · names ${grade.pickNames.join(',')}` : ''} · ${rec.usage ? `${rec.usage.input} in / ${rec.usage.output} out` : 'no usage'} · $${rec.usd.toFixed(4)}`);
    if (out.error) {
      errorsInARow += 1;
      const s = out.error.status;
      if (Number.isInteger(s) && s >= 400 && s < 500 && s !== 429) halt ||= `${step.key}: the API refused with ${s}: ${String(out.error.message).slice(0, 200)}`;
      if (errorsInARow >= HALT_AFTER_ERRORS) halt ||= `${HALT_AFTER_ERRORS} errors in a row`;
    } else if (out.response) errorsInARow = 0;
    if (out.notSent) halt ||= `${step.key}: not sent (${out.notSent})`;
    return rec;
  }

  try {
    // the probe: step 1 of the first case, only the model changed
    const first = w.steps[0];
    const probeSent = await sendR(first, { probe: true });
    if (probeSent) {
      const verdict = probeVerdict({ response: probeSent.out.response, error: probeSent.out.error ? errInfo(probeSent.out.error) : null });
      probeLog.push({ key: first.key, verdict, error: errInfo(probeSent.out.error), notSent: probeSent.out.notSent ?? null, attempts: probeSent.out.attempts, stopReason: probeSent.out.response?.stop_reason ?? null });
      console.log(`probe ${first.key}: ${verdict}${probeSent.out.error ? ` (${probeSent.out.error.status ?? ''} ${String(probeSent.out.error.message).slice(0, 160)})` : ''}`);
      if (verdict === 'keep') await gradeR(first, probeSent);
      else if (verdict === 'drop_thinking') {
        dropThinking = true;
        const again = await sendR(first);
        if (again) await gradeR(first, again);
      } else halt ||= `the probe was refused for a reason other than thinking: ${JSON.stringify(errInfo(probeSent.out.error) ?? probeSent.out.notSent)}`;
    }
    const rest = w.steps.slice(1);
    let i = 0;
    while (!halt && i < rest.length && answersInOrder.length < CUTOFF_STOP.of) {
      const sent = await sendR(rest[i]);
      if (sent) await gradeR(rest[i], sent);
      i += 1;
      if (cutoffStop(answersInOrder)) halt ||= `${CUTOFF_STOP.atLeast} of the first ${CUTOFF_STOP.of} Opus replies were cut off at the step's own output cap: stop and report (a rerun at a higher cap is the founder's call)`;
    }
    if (!halt) await pool(rest.slice(i).map((s) => async () => { const sent = await sendR(s); if (sent) await gradeR(s, sent); }), CAPS.inFlight);
    console.log(`Part R done: calls ${cappedR.state.calls}, failed ${cappedR.state.failed}, refused by cap ${cappedR.state.refused}, $${cappedR.state.spentUsd.toFixed(4)}`);

    // ── Part D ──
    if (!halt) {
      const transportD = args.fake ? fakeD(w.e1Run, args.inject) : (content) => callWithTimeout(seamTransport, { modelSeat: w.seat, content });
      const cappedD = ledger.capped('D', transportD, (content) => worstUsdOf({ bytes: Buffer.byteLength(JSON.stringify(buildMandateRequest(w.seat, content)), 'utf8'), maxTokens: w.seat.params.maxTokens, overheadTokens: AGENT_TOOL_OVERHEAD_TOKENS }));
      const dFile = path.join(runDir, 'partD', 'records.jsonl');
      const opusD = [];
      const oneD = async (call) => {
        if (halt) return;
        const content = w.files[call.requestKey].content;
        const sha = sha256Of(content);
        if (sha !== w.manifest[call.label]) { halt = `${call.label}: the request differs from E1's manifest`; return; }
        await untilWindow();
        const sentAt = new Date().toISOString();
        const out = await sendOnce(cappedD, call.label, content, { windowOpen });
        const t = w.world.tables[call.night];
        const read = readReply(out.response, { deskKey: call.deskKey, candidates: t.candidates.map((c) => c.symbol), snapshotKey: snapshotKeyOf(call.night), requestText: requestTextOf(content) });
        const usage = out.response?.usage ?? null;
        if (!args.fake && out.response && guard.tally.allowed === 0) halt ||= `${call.label}: a reply arrived but the fetch guard saw no request`;
        if (!args.fake && out.response && !usage) halt ||= `${call.label}: a reply arrived with no usage`;
        const rec = {
          ...call, model: OPUS, requestSha256: sha, sentAt, ...read,
          reason: out.notSent ? `not_sent_${out.notSent}` : out.error ? `transport_error:${out.error.status ?? out.error.code ?? out.error.name ?? 'error'}` : read.reason,
          usage: usage ? { input: usage.input_tokens ?? null, output: usage.output_tokens ?? null, thinking: usage.output_tokens_details?.thinking_tokens ?? null, cacheRead: usage.cache_read_input_tokens ?? 0, cacheWrite: usage.cache_creation_input_tokens ?? 0 } : null,
          usd: out.attempts.reduce((s, a) => s + (a.usd ?? 0), 0), attempts: out.attempts, stopReason: out.response?.stop_reason ?? null,
        };
        opusD.push(rec);
        if (out.response) writeFileSync(path.join(runDir, 'partD', 'raw', `${call.label}.json`), `${JSON.stringify(out.response, null, 1)}\n`);
        appendFileSync(dFile, `${JSON.stringify(rec)}\n`);
        console.log(`D ${call.label}: ${rec.outcome}${rec.accepted ? ` · ${rec.drafts.length} drafts` : ` · ${rec.reason}`} · $${rec.usd.toFixed(4)}${out.attempts.length > 1 ? ' (resent)' : ''}`);
        if (out.notSent) halt ||= `${call.label}: not sent (${out.notSent})`;
      };
      await pool(w.calls.map((c) => () => oneD(c)), CAPS.inFlight);
      console.log(`Part D done: calls ${cappedD.state.calls}, failed ${cappedD.state.failed}, refused by cap ${cappedD.state.refused}, $${cappedD.state.spentUsd.toFixed(4)}`);
      w.opusD = opusD;
    }
  } finally {
    own.release();
  }
  const ledgerOut = { total: ledger.state.total, R: { ...ledger.state.parts.R, log: undefined }, D: { ...ledger.state.parts.D, log: undefined } };
  writeFileSync(path.join(runDir, 'model-log.json'), `${JSON.stringify({ probe: probeLog, R: ledger.state.parts.R.log, D: ledger.state.parts.D.log }, null, 1)}\n`);
  if (halt) {
    writeFileSync(path.join(runDir, 'HALTED.json'), `${JSON.stringify({ halt, at: new Date().toISOString(), ledger: ledgerOut, probe: probeLog }, null, 1)}\n`);
    guard.undo();
    die(halt);
  }

  // ── the counts ──
  const order = new Map(w.calls.map((c, i) => [c.label, i]));
  const opusD = [...w.opusD].sort((a, b) => order.get(a.label) - order.get(b.label));
  const counts = countsOf(w, opusR, opusD);
  // the blind pairs
  const pairs = [...w.caseById.values()].map((c) => {
    const cs = w.steps.filter((s) => s.caseId === c.id);
    const st = pairStepOf(cs);
    const o = opusR.get(st.key);
    return {
      caseId: c.id, stepKey: st.key, sentence: c.sentence, question: st.question, items: st.validation.context.items, findings: st.validation.context.record?.findings ?? [],
      sonnet: { output: w.sonnet.get(st.key).output, reason: w.sonnet.get(st.key).turn.reason },
      opus: { output: o?.output ?? null, reason: o?.turn?.reason ?? 'no_answer' },
    };
  });
  const blind = blindPairsOf(pairs);
  const quoted = seededOrder(QUOTE_SEED, pairs.map((p) => p.caseId)).slice(0, QUOTED_PAIRS);
  const cost = {
    probe: probeLog, R: { calls: ledger.state.parts.R.calls, failed: ledger.state.parts.R.failed, refusedByCap: ledger.state.parts.R.refused, unpriced: ledger.state.parts.R.unpriced, inputTokens: ledger.state.parts.R.inputTokens, outputTokens: ledger.state.parts.R.outputTokens, usd: fixed(ledger.state.parts.R.spentUsd) },
    D: { calls: ledger.state.parts.D.calls, failed: ledger.state.parts.D.failed, refusedByCap: ledger.state.parts.D.refused, unpriced: ledger.state.parts.D.unpriced, inputTokens: ledger.state.parts.D.inputTokens, outputTokens: ledger.state.parts.D.outputTokens, usd: fixed(ledger.state.parts.D.spentUsd) },
    totalUsd: fixed(ledger.state.total.spentUsd), networkRequests: guard.tally.allowed, networkHosts: guard.tally.hosts, networkRefused: guard.tally.refused.length, searchUsd: 0, barsUsd: 0,
    sonnetSide: counts.costSide,
  };
  guard.undo();
  const meta = { runName: args.run, fake: args.fake, inject: args.inject, startIso, endIso: new Date().toISOString(), git: gitState, thinkingDropped: dropThinking, seat: w.seat, priceAsRead: PRICE_AS_READ, modelDefaultsAsRead: MODEL_DEFAULTS_AS_READ, interpretations: INTERPRETATIONS };
  const files = {
    'readings.json': `${JSON.stringify({ meta, readings: counts.readings, rows: counts.rows, cost }, null, 1)}\n`,
    'counts.json': `${JSON.stringify({ partR: counts.partR, partD: counts.partD }, null, 1)}\n`,
    'blind-pairs.md': blind.markdown,
    'blind-pairs-key.json': `${JSON.stringify({ note: 'Maps each pair\'s X and Y back to the model. Kept apart from blind-pairs.md.', seed: 'definitions.mjs BLIND_SEED', key: blind.key }, null, 1)}\n`,
    'quoted-pairs.json': `${JSON.stringify({ seed: 'definitions.mjs QUOTE_SEED', cases: quoted, pairs: pairs.filter((p) => quoted.includes(p.caseId)).map(({ items: _i, findings: _f, ...p }) => p) }, null, 1)}\n`,
    'REPORT_TABLES.md': tablesMarkdown({ meta, counts, cost }),
  };
  for (const [name, text] of Object.entries(files)) {
    if (keyValue && keyValue.length >= 8 && text.includes(keyValue)) die(`${name} would carry the key: nothing written`);
    writeFileSync(path.join(runDir, name), text);
  }
  for (const r of counts.rows) console.log(`row ${r.row}: ${r.answer} — ${r.why}`);
  console.log(`cost: Part R $${cost.R.usd}, Part D $${cost.D.usd}, total $${cost.totalUsd}; network requests ${cost.networkRequests} (${JSON.stringify(cost.networkHosts)}), refused ${cost.networkRefused}`);
  if (args.fake && !args.inject) console.log(`fake run: the Opus side equals the Sonnet side: ${counts.equal.all ? 'yes' : `NO — ${counts.equal.differences.slice(0, 8).join('; ')}`}`);
  console.log(`done → ${runDir}`);
}

/** Every count: Part R's case table and reading 1, Part D's readings and E1's counts beside, the rows, the cost lines. */
export function countsOf(w, opusR, opusD) {
  const stepRows = w.steps.map((s) => ({ key: s.key, caseId: s.caseId, goal: s.goal, sonnet: w.sonnet.get(s.key).grade, opus: opusR.get(s.key)?.grade ?? null, opusStop: opusR.get(s.key)?.stopReason ?? null }));
  const cases = [...w.caseById.values()];
  const sonnetCases = cases.map((c) => caseFactsOf(c, stepRows.filter((r) => r.caseId === c.id).map((r) => r.sonnet)));
  const opusCases = cases.map((c) => caseFactsOf(c, stepRows.filter((r) => r.caseId === c.id && r.opus).map((r) => r.opus)));
  const r1 = readingOne(sonnetCases, opusCases, READINGS[0].moreSellerCases);
  const d = partDReadings(w.sonnetD, opusD, w.world.tables);
  const readings = [
    { ...READINGS[0], answer: r1.answer, detail: r1 },
    { ...READINGS[1], answer: 'pending the blind read' },
    { ...READINGS[2], answer: d.r3.answer, detail: { meanJaccard: d.r3.meanJaccard, counted: d.r3.counted, meanPerNightBothDesks: d.r3.meanPerNightBothDesks } },
    { ...READINGS[3], answer: d.r4.answer, detail: { tf: d.r4.tf, dv: d.r4.dv } },
    { ...READINGS[4], answer: d.r5.answer, detail: { sonnet: d.r5.sonnet, opus: d.r5.opus, gapPts: d.r5.gapPts, byDesk: d.r5.byDesk } },
  ];
  const row1 = r1.answer === 'true' ? 'leaning yes, pending the blind read' : 'no (reading 1 not true; the blind read can no longer make it yes)';
  const row2 = d.r3.answer === 'true' || d.r4.answer === 'true' ? 'yes' : 'no';
  const rows = [
    { ...TABLE_ROWS[0], answer: row1, why: `reading 1 ${r1.answer}; reading 2 pending` },
    { ...TABLE_ROWS[1], answer: row2, why: `reading 3 ${d.r3.answer}; reading 4 ${d.r4.answer}` },
    { ...TABLE_ROWS[2], answer: d.r5.answer === 'true' ? 'yes' : 'no', why: `reading 5 ${d.r5.answer}` },
  ];
  // the cost lines, each model side by side
  const sonnetRUsd = w.steps.map((s) => usdOfSonnet(s.sonnet.response.usage));
  const sonnetDUsd = w.sonnetD.map((r) => r.usd);
  const opusRUsd = [...opusR.values()].map((r) => r.usd);
  const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const tokens = (xs, k) => mean(xs.filter((u) => u && Number.isFinite(u[k])).map((u) => u[k]));
  const costSide = {
    perStep: { sonnet: fixed(mean(sonnetRUsd), 5), opus: fixed(mean(opusRUsd), 5), sonnetIn: tokens(w.steps.map((s) => s.sonnet.response.usage), 'input'), sonnetOut: tokens(w.steps.map((s) => s.sonnet.response.usage), 'output'), opusIn: tokens([...opusR.values()].map((r) => r.usage), 'input'), opusOut: tokens([...opusR.values()].map((r) => r.usage), 'output') },
    perDeskCall: { sonnet: fixed(mean(sonnetDUsd), 5), opus: fixed(mean(opusD.map((r) => r.usd)), 5), sonnetIn: tokens(w.sonnetD.map((r) => r.usage), 'input'), sonnetOut: tokens(w.sonnetD.map((r) => r.usage), 'output'), opusIn: tokens(opusD.map((r) => r.usage), 'input'), opusOut: tokens(opusD.map((r) => r.usage), 'output') },
    sonnetPartRUsd: fixed(sonnetRUsd.reduce((a, b) => a + b, 0)), sonnetPartDUsd: fixed(sonnetDUsd.reduce((a, b) => a + b, 0)),
  };
  // equality (the dry run's check): every Opus figure equals Sonnet's
  const differences = [];
  for (const r of stepRows) if (JSON.stringify(r.sonnet) !== JSON.stringify(r.opus)) differences.push(`step ${r.key}`);
  for (const desk of ['TF', 'DV']) if (JSON.stringify(d.counts[desk].sonnet) !== JSON.stringify(d.counts[desk].opus)) differences.push(`desk ${desk} counts`);
  if (d.r3.meanJaccard !== 1) differences.push(`reading 3 Jaccard ${d.r3.meanJaccard}`);
  return {
    partR: { steps: stepRows, sonnetCases, opusCases, r1 }, partD: d, readings, rows, costSide,
    equal: { all: differences.length === 0, differences },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
