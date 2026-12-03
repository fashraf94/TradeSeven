#!/usr/bin/env node
// scripts/experiments/directions-paper-test-round2/run.mjs
//
// The Directions paper test, round 2 — THE RUN. Production is READ-ONLY: the Admin handle goes only to round 1's
// readOnlyDb (get / where / orderBy / limit / select / count, every snapshot wrapped). The write-verb grep runs first,
// over this folder. Credentials: the main checkout's .env.local, parsed in place for this process only; never printed.
// Model calls: the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own transport (seamTransport with
// callWithTimeout), each through round 1's capped caller at 80 calls and 4 US dollars, one attempt each.
//
// THE ORDER: arm A run 1 and arm B run 1 of every direction, interleaved; then the second runs, the same way. Three
// answers at a time; arm B's two calls run one after the other inside its answer.
//
// WHAT IS WRITTEN (scripts/output/directions-paper-test-round2/<run>/, git-ignored): inputs.json and results.json, each
// scrubbed of every id read and refused whole if it carries an id or an account-shaped token. The model's tool inputs
// are kept; its raw responses are not (round 1's calls.json was refused for the provider's own ids).
//
// --fake-model  every read is real and no call is sent: canned answers exercise both arms end to end.
// setupEvidenceImportGuard.test.js lists this file by exact name: it reads the store through readSnapshot only.
//
// USAGE: node scripts/experiments/directions-paper-test-round2/run.mjs [--run <name>] [--fake-model]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../../../api/_utils/setupEvidence/index.js';
import { describeRuleSet } from '../../../api/_utils/setupEvaluator/thresholds.js';
import { lastCompletedSessionAt } from '../../../api/_utils/setupEvidence/sessionAt.js';
import { assembleAgentRequest, shadowIdentity } from '../../../api/_utils/practiceField/agentPrompt.js';
import { candidatesOf } from '../../../api/_utils/practiceField/agentSources.js';
import { extractAgentToolInput } from '../../../api/_utils/practiceField/agentTool.js';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { coverageRefOf } from '../../../api/_utils/practiceField/coverage.js';
import {
  die, writeVerbGrep, readOnlyDb, costCapped, closeWindowOpen, scrubberOf, parseEnv, MAIN_ENV, LABELS_DUMP, PROJECT_ROOT,
} from '../directions-paper-test/lib.mjs';
import { DIRECTIONS, figuresOf, withDirection } from '../directions-paper-test/directions.mjs';
import { emptyBook } from '../directions-paper-test/checks.mjs';
import {
  packOf, withArm, withFactPack, armATool, shortlistTool, armBTool, COMMON_SECTION, ARM_A_SECTION, ARM_B_SHORTLIST_SECTION, ARM_B_PLANS_SECTION,
} from './arms.mjs';
import { judgeA, judgeB, shortlistOf } from './counts.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CAP_CALLS = 80;
export const CAP_USD = 4;
const POOL = 3;

/** Round 2's output folder, under the git-ignored scripts/output/ (round 1's runFolder names round 1's folder). */
export function runFolder2(run) {
  const rel = `scripts/output/directions-paper-test-round2/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/PLANS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

async function pool(jobs, n) {
  const out = new Array(jobs.length);
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; out[i] = await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
  return out;
}

/** --fake-model: a canned answer per tool, on the first candidate. */
function fakeTransport(symbol, pack) {
  const plan = { angle: 'leader', subject: 'Fake', kind: 'stock', names: [symbol], thesis: 'Fake thesis.', wrongIfEvent: 'A fake event.', nextIfWorks: 'Fake.', nextIfNot: 'Fake.' };
  const level = ['low_20_bar', 'twice_daily_range', 'average_50_day'].find((k) => pack?.levels?.[k] >= 0.06 && pack?.levels?.[k] <= 0.15);
  return async (content) => {
    const p = content.tools[0].input_schema.properties;
    let input;
    if (p.names && !p.drafts) input = { answer: 'shortlist', names: [symbol] };
    else if (p.pick) {
      input = { answer: 'plans', reply: 'Fake reply.', bookNote: 'Fake note.', actions: [], pick: { index: 0, reason: 'Fake.' },
        drafts: [{ ...plan, comparison: { type: 'same_stock_held', reason: 'Fake.' }, timeFrame: { slot: 'medium', reason: 'Fake.' },
          lines: [level ? { symbol, level, distancePct: pack.levels[level] } : { symbol, level: 'own', distancePct: 0.08, reason: 'Fake.' }],
          entry: { when: 'next_open', cites: { symbol, what: 'timing_read', value: pack?.read ?? 'no timing read' }, reason: 'Fake.' } }] };
    } else input = { answer: 'plans', reply: 'Fake reply.', bookNote: 'Fake note.', actions: [], drafts: [plan] };
    return { stop_reason: 'tool_use', usage: { input_tokens: 1000, output_tokens: 100 }, content: [{ type: 'tool_use', name: content.tools[0].name, input }] };
  };
}

async function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  if (closeWindowOpen()) die('inside the close window (3:15 pm to 5 pm Central on a trading day): run later');
  const argv = process.argv;
  const fake = argv.includes('--fake-model');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `run-${new Date().toISOString().replace(/[:.]/g, '').slice(0, 15)}`;
  const runDir = runFolder2(runName);
  const env = parseEnv(MAIN_ENV);
  for (const k of ['FIREBASE_ADMIN_CREDENTIALS', 'CLAUDE_API_KEY']) console.log(`env ${k}: ${env[k] ? 'present' : 'ABSENT'} (value not printed)`);
  if (!env.FIREBASE_ADMIN_CREDENTIALS || (!fake && !env.CLAUDE_API_KEY)) die('a credential is missing');
  if (!fake) process.env.CLAUDE_API_KEY = env.CLAUDE_API_KEY;
  const { initializeApp, getApps, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (getApps().length === 0) initializeApp({ credential: cert(JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS)) });
  const tally = {};
  const ro = readOnlyDb(getFirestore(), tally);
  const nowIso = new Date().toISOString();

  // ── The session, its close snapshot, its candidates and every candidate's stored record. ──
  const last = lastCompletedSessionAt(Date.now());
  if (!last.ok) die('no completed session');
  const session = last.session;
  const snapshotKey = `${session}_close`;
  const snapDoc = await ro.collection('mandateUniverseSnapshots').doc(snapshotKey).get();
  if (!snapDoc.exists) die(`no close snapshot for ${session}`);
  const candidates = candidatesOf(snapDoc.data(), new Set(), { session });
  if (candidates.length === 0) die('the close snapshot lists no candidate');
  const candSet = new Set(candidates.map((c) => c.symbol));
  const ruleSet = describeRuleSet();
  const records = {};
  const readErrors = [];
  await pool(candidates.map((c) => async () => {
    try { records[c.symbol] = await readSnapshot({ db: ro, session, symbol: c.symbol, ruleSet }); } catch { records[c.symbol] = null; readErrors.push(c.symbol); }
  }), 8);
  const packs = Object.fromEntries(candidates.map((c) => [c.symbol, packOf(c.symbol, records[c.symbol], c)]));
  const sectorDisagree = candidates.filter((c) => packs[c.symbol].sector !== c.sector).length;
  console.log(`session ${session}: ${candidates.length} candidates, ${Object.values(records).filter(Boolean).length} records, ${readErrors.length} read errors, ${sectorDisagree} sector disagreements`);
  const figures = Object.fromEntries(candidates.map((c) => [c.symbol, figuresOf(records[c.symbol])]));
  const hottest = [...candidates].filter((c) => Number.isFinite(figures[c.symbol].d50)).sort((a, b) => figures[b.symbol].d50 - figures[a.symbol].d50)[0];
  const directions = DIRECTIONS.map((d) => (d.n === 8 ? { ...d, text: d.text.replace('{Company}', hottest.symbol), chosen: hottest.symbol } : d));

  // ── The founder's book, for its archetype only (the empty book's sector cap), and the coverage document. ──
  const dump = JSON.parse(readFileSync(LABELS_DUMP, 'utf8'));
  const founderUid = (dump.battles || []).find((b) => b.acct === 'founder')?.doc?.ownerId;
  if (typeof founderUid !== 'string') die('the labels dump names no founder');
  const claim = await ro.collection('practiceFieldBooks').doc(founderUid).get();
  const bookId = claim.exists ? claim.data()?.bookId : null;
  if (typeof bookId !== 'string') die("the founder's book claim is missing");
  const fBook = (await ro.collection('mandates').doc(bookId).get()).data();
  const coverageSnap = await coverageRefOf(ro).get();
  const ids = [[founderUid, 'the-founder'], [bookId, 'the-founders-book'], [fBook.attributionAgentId, 'the-founders-agent'], [fBook.currentEpochId, 'the-epoch'], ...(fBook.openIdeaIds || []).map((id) => [id, 'an-idea'])];
  const { scrub, leaks } = scrubberOf(ids);

  const paper = emptyBook({ session, archetypeCodeId: fBook.archetypeCodeId, nowIso });
  const sizing = { ...paper, coverageData: coverageSnap.exists ? coverageSnap.data() : null, markSet: null };
  const base = assembleAgentRequest({ desk: 'shadow', identity: shadowIdentity(), session, snapshotKey, book: paper.book, deskIdeas: [], otherIdeas: [], emptySlots: ['medium', 'long'], priorNotes: [], candidates, theses: null });
  if (!base.ok) die(`the product's assembly refused: ${base.code}`);
  const requestA = (text) => withDirection(withArm(base.content, [COMMON_SECTION, ARM_A_SECTION], armATool()), text);
  const requestB1 = (text) => withDirection(withArm(base.content, [COMMON_SECTION, ARM_B_SHORTLIST_SECTION], shortlistTool()), text);
  const requestB2 = (text, names) => withDirection(withArm(withFactPack(base.content, names.map((s) => packs[s])), [COMMON_SECTION, ARM_B_PLANS_SECTION], armBTool()), text);

  // ── The calls. ──
  const transport = fake ? fakeTransport(candidates[0].symbol, packs[candidates[0].symbol]) : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS, capUsd: CAP_USD });
  const ctx = { candidates: candSet, sizing, nowIso, snapshotKey, packs };
  const callOnce = async (label, content) => {
    const out = await capped.call(label, content);
    const log = [...capped.state.log].reverse().find((l) => l.label === label) ?? {};
    const call = { label, outcome: log.outcome ?? null, usd: log.usd ?? 0, ms: log.ms ?? 0, inputBytes: log.inputBytes ?? null, inputTokens: log.inputTokens ?? null, outputTokens: log.outputTokens ?? null, stopReason: log.stopReason ?? null };
    if (out.refused) return { call, outcome: 'refused_by_cap' };
    if (out.error) return { call, outcome: 'transport_error' };
    const ex = extractAgentToolInput(out.response);
    return ex.ok ? { call, outcome: 'answered', input: ex.input } : { call, outcome: 'no_answer', reason: ex.reason };
  };
  const jobA = (d, rep) => async () => {
    const label = `A-d${String(d.n).padStart(2, '0')}-r${rep}`;
    const r = await callOnce(label, requestA(d.text));
    return { label, arm: 'A', n: d.n, rep, outcome: r.outcome, reason: r.reason ?? null, calls: [r.call], input: r.input ?? null, judged: r.outcome === 'answered' ? judgeA(r.input, ctx) : null };
  };
  const jobB = (d, rep) => async () => {
    const label = `B-d${String(d.n).padStart(2, '0')}-r${rep}`;
    const r1 = await callOnce(`${label}-shortlist`, requestB1(d.text));
    if (r1.outcome !== 'answered') return { label, arm: 'B', n: d.n, rep, outcome: r1.outcome, reason: r1.reason ?? null, calls: [r1.call], input: null, shortlist: null, judged: null };
    const shortlist = shortlistOf(r1.input, candSet);
    const bctx = { ...ctx, shortlist: shortlist.names };
    if (shortlist.answer === 'not_a_direction' || shortlist.names.length === 0) {
      const input = { answer: shortlist.answer === 'not_a_direction' ? 'not_a_direction' : 'plans', reply: r1.input.reply, drafts: [] };
      return { label, arm: 'B', n: d.n, rep, outcome: 'answered', stoppedAt: 'shortlist', calls: [r1.call], shortlistInput: r1.input, input, shortlist, judged: { ...judgeB(input, bctx), whole: 'n/a' } };
    }
    const r2 = await callOnce(`${label}-plans`, requestB2(d.text, shortlist.names));
    return { label, arm: 'B', n: d.n, rep, outcome: r2.outcome, reason: r2.reason ?? null, calls: [r1.call, r2.call], shortlistInput: r1.input, input: r2.input ?? null, shortlist, judged: r2.outcome === 'answered' ? judgeB(r2.input, bctx) : null };
  };
  const answers = [];
  for (const rep of [1, 2]) answers.push(...await pool(directions.flatMap((d) => [jobA(d, rep), jobB(d, rep)]), POOL));
  const results = { session, snapshotKey, nowIso, fake, runName, answers, cost: { ...capped.state, log: capped.state.log } };

  const inputs = {
    session, snapshotKey, candidates: candidates.map((c) => ({ ...c, pack: packs[c.symbol] })), direction8: hottest.symbol, directions,
    evidence: { records: Object.values(records).filter(Boolean).length, readErrors: readErrors.length, sectorDisagree }, archetype: fBook.archetypeCodeId,
    request: { baseBytes: base.manifest.inputBytes, trimmed: base.manifest.trimmed }, reads: tally, grep: grep.files,
    asks: { COMMON_SECTION, ARM_A_SECTION, ARM_B_SHORTLIST_SECTION, ARM_B_PLANS_SECTION },
  };
  for (const [name, value] of [['inputs.json', inputs], ['results.json', results]]) {
    const text = scrub(`${JSON.stringify(value, null, 1)}\n`);
    const l = leaks(text);
    if (l.ids > 0 || l.shaped > 0) die(`${name} would carry ${l.ids} id(s) and ${l.shaped} account-shaped token(s): nothing written`);
    writeFileSync(path.join(runDir, name), text);
  }
  console.log(`reads: ${JSON.stringify(tally)}`);
  console.log(`calls ${capped.state.calls}, refused ${capped.state.refused}, failed ${capped.state.failed}, spent $${capped.state.spentUsd.toFixed(4)} → ${runDir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
