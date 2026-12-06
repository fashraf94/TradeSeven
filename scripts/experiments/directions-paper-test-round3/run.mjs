#!/usr/bin/env node
// scripts/experiments/directions-paper-test-round3/run.mjs
//
// The Directions paper test, round 3 — THE RUN. Production is READ-ONLY: the Admin handle goes only to round 1's
// readOnlyDb (get / where / orderBy / limit / select / count, every snapshot wrapped). The write-verb grep runs first,
// over this folder. Credentials: the main checkout's .env.local, parsed in place for this process only; never printed.
// Model calls: the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own transport (seamTransport with
// callWithTimeout), each through round 1's capped caller at 200 calls and 8 US dollars, one attempt each.
//
// THE ORDER: the STOP gates (the fixture's hash; the answer key absent from this folder; the session's own snapshot and
// a candidate; the request diff; the cost projection); then the eleven retrieval calls (arm C's rows, frozen, written at
// once: a failed retrieval stops the run before any desk call); then arm B run 1 and arm C run 1 of every direction,
// interleaved, then runs 2 and 3 the same way. Three answers at a time; each answer's two calls run one after the other.
// Before each arm-C plans call, the request diff is checked again on that answer's own shortlist.
//
// WHAT IS WRITTEN (scripts/output/directions-paper-test-round3/<run>/, git-ignored): inputs.json (before any call),
// retrieval.json (after the retrieval calls), results.json (rewritten after every answer), request_diff.json. Each is
// scrubbed of every id read and refused whole if it carries an id or an account-shaped token. The model's tool inputs
// are kept; its raw responses are not. The answer key is never read here.
//
// --fake-model  every read is real and no call is sent: canned answers exercise both arms and the retrieval end to end.
// setupEvidenceImportGuard.test.js lists this file by exact name: it reads the store through readSnapshot only.
//
// USAGE: node scripts/experiments/directions-paper-test-round3/run.mjs [--run <name>] [--fake-model]

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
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
import { PRACTICE_FIELD_AGENT_MODEL } from '../../../api/_utils/practiceField/agentConfig.js';
import { priceUsage } from '../../../api/_utils/modelPriceTable.js';
import {
  die, writeVerbGrep, readOnlyDb, costCapped, closeWindowOpen, scrubberOf, parseEnv, MAIN_ENV, LABELS_DUMP, PROJECT_ROOT,
} from '../directions-paper-test/lib.mjs';
import { DIRECTIONS, figuresOf } from '../directions-paper-test/directions.mjs';
import { emptyBook } from '../directions-paper-test/checks.mjs';
import { packOf } from '../directions-paper-test-round2/arms.mjs';
import { judgeB, shortlistOf } from '../directions-paper-test-round2/counts.mjs';
import {
  HERE, ANSWER_KEY, COVERED, KB_SENTENCE, COMMON_SECTION_3, RETRIEVAL_SECTION, MAP_HEAD, MAP_RULES, MAP_EMPTY,
  loadMap, listedOf, orgsOf, buyersOf, retrievalRequest, retrievedOf, requestsOf, mapSectionText, onlyTheMapDiffers, lineDiff,
} from './arms.mjs';

export const CAP_CALLS = 200;
export const CAP_USD = 8;
const POOL = 3;
export const RUNS = 3;
/** The companies the prompt expects off the candidate list (Part 1): research-only. Reported, never a STOP. */
export const EXPECTED_NOT_CANDIDATES = Object.freeze(['AAON', 'GLW', 'HPE', 'MKC', 'MOD', 'VRT']);
/**
 * The cost projection (a STOP gate): round 2's measured usage (inputs.json of run-20261202: 0.41 input tokens per request
 * byte; output tokens per call, mean 191 shortlist and 2,709 plans, at most 3,168), rounded up, priced by the product's
 * own price table.
 */
export const PROJECTION = Object.freeze({ tokensPerByte: 0.45, outShortlist: 400, outPlans: 3_200, outRetrieval: 600, plansExtraBytes: 10_000 });

/** Round 3's output folder, under the git-ignored scripts/output/ (round 1's runFolder names round 1's folder). */
export function runFolder3(run) {
  const rel = `scripts/output/directions-paper-test-round3/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/PLANS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

// Round 2 keeps this private: a copy.
async function pool(jobs, n) {
  const out = new Array(jobs.length);
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; out[i] = await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
  return out;
}

/** The projected spend of the whole run, from the requests' own bytes (arm C at 12 rows for every direction). */
export function projectedUsd({ retrievalBytes, shortlistBytes, mapBytes, directions = 11, runs = RUNS }) {
  const p = (bytes, out) => priceUsage(PRACTICE_FIELD_AGENT_MODEL, { input_tokens: Math.ceil(bytes * PROJECTION.tokensPerByte), output_tokens: out }).estUsd;
  const answer = (extra) => p(shortlistBytes + extra, PROJECTION.outShortlist) + p(shortlistBytes + PROJECTION.plansExtraBytes + extra, PROJECTION.outPlans);
  const usd = directions * p(retrievalBytes, PROJECTION.outRetrieval) + directions * runs * (answer(0) + answer(mapBytes));
  return { usd: Math.round(usd * 100) / 100, calls: directions + directions * runs * 4 };
}

/** --fake-model: canned answers. Retrieval: two real ids and one unknown, or none for "safe"; the desk: the first candidate. */
function fakeTransport(symbol, pack, rows) {
  const plan = { angle: 'leader', subject: 'Fake', kind: 'stock', names: [symbol], thesis: 'Fake thesis.', wrongIfEvent: 'A fake event.', nextIfWorks: 'Fake.', nextIfNot: 'Fake.' };
  const level = ['low_20_bar', 'twice_daily_range', 'average_50_day'].find((k) => pack?.levels?.[k] >= 0.06 && pack?.levels?.[k] <= 0.15);
  return async (content) => {
    const p = content.tools[0].input_schema.properties;
    let input;
    if (p.link_ids) input = { link_ids: content.messages[0].content.includes('safe') ? [] : [rows[0].link_id, rows[1].link_id, 'NOT-A-LINK'] };
    else if (p.names && !p.drafts) input = { answer: 'shortlist', names: [symbol] };
    else {
      input = { answer: 'plans', reply: 'Fake reply.', bookNote: 'Fake note.', actions: [], pick: { index: 0, reason: 'Fake.' },
        drafts: [{ ...plan, comparison: { type: 'same_stock_held', reason: 'Fake.' }, timeFrame: { slot: 'medium', reason: 'Fake.' },
          lines: [level ? { symbol, level, distancePct: pack.levels[level] } : { symbol, level: 'own', distancePct: 0.08, reason: 'Fake.' }],
          entry: { when: 'next_open', cites: { symbol, what: 'timing_read', value: pack?.read ?? 'no timing read' }, reason: 'Fake.' } }] };
    }
    return { stop_reason: 'tool_use', usage: { input_tokens: 1000, output_tokens: 100 }, content: [{ type: 'tool_use', name: content.tools[0].name, input }] };
  };
}

async function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  if (closeWindowOpen()) die('inside the close window (3:15 pm to 5 pm Central on a trading day): run later');
  const fixture = loadMap();
  if (!fixture.ok) die(`STOP: the fixture's SHA-256 is ${fixture.sha}, not the attached file's`);
  if (existsSync(ANSWER_KEY)) die('STOP: the answer key is in this folder; the run never runs beside it');
  const rows = fixture.map.connections;
  const rowsById = Object.fromEntries(rows.map((r) => [r.link_id, r]));
  const argv = process.argv;
  const fake = argv.includes('--fake-model');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `run-${new Date().toISOString().replace(/[:.]/g, '').slice(0, 15)}`;
  const runDir = runFolder3(runName);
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

  // ── Part 1: the session, its close snapshot, its candidates and every candidate's stored record. ──
  const last = lastCompletedSessionAt(Date.now());
  if (!last.ok) die('STOP: no completed session');
  const session = last.session;
  const snapshotKey = `${session}_close`;
  const snapDoc = await ro.collection('mandateUniverseSnapshots').doc(snapshotKey).get();
  if (!snapDoc.exists) die(`STOP: no close snapshot for ${session}`);
  if (snapDoc.data()?.sessionDate !== session) die('STOP: the close snapshot belongs to another session');
  const candidates = candidatesOf(snapDoc.data(), new Set(), { session });
  if (candidates.length === 0) die('STOP: the close snapshot lists no candidate');
  const candSet = new Set(candidates.map((c) => c.symbol));
  const ruleSet = describeRuleSet();
  const records = {};
  const readErrors = [];
  await pool(candidates.map((c) => async () => {
    try { records[c.symbol] = await readSnapshot({ db: ro, session, symbol: c.symbol, ruleSet }); } catch { records[c.symbol] = null; readErrors.push(c.symbol); }
  }), 8);
  const packs = Object.fromEntries(candidates.map((c) => [c.symbol, packOf(c.symbol, records[c.symbol], c)]));
  console.log(`session ${session}: ${candidates.length} candidates, ${Object.values(records).filter(Boolean).length} records, ${readErrors.length} read errors`);
  const figures = Object.fromEntries(candidates.map((c) => [c.symbol, figuresOf(records[c.symbol])]));
  const hottest = [...candidates].filter((c) => Number.isFinite(figures[c.symbol].d50)).sort((a, b) => figures[b.symbol].d50 - figures[a.symbol].d50)[0];
  const directions = DIRECTIONS.map((d) => (d.n === 8 ? { ...d, text: d.text.replace('{Company}', hottest.symbol), chosen: hottest.symbol } : d));
  const listed = listedOf(rows);
  const part1 = {
    listed: listed.length, orgs: orgsOf(rows), buyers: buyersOf(rows),
    candidates: listed.filter((t) => candSet.has(t)), notCandidates: listed.filter((t) => !candSet.has(t)),
    expectedNotCandidatesHold: EXPECTED_NOT_CANDIDATES.every((t) => !candSet.has(t)),
    direction8InMap: listed.includes(hottest.symbol),
  };
  console.log(`map: ${rows.length} rows, ${listed.length} listed companies, ${part1.orgs.length} other organizations; candidates: ${part1.candidates.join(' ')}; not candidates: ${part1.notCandidates.join(' ')}`);
  console.log(`direction 8's company: ${hottest.symbol}${part1.direction8InMap ? ' (a map company)' : ''}`);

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
  const write = (name, value) => {
    const text = scrub(`${JSON.stringify(value, null, 1)}\n`);
    const l = leaks(text);
    if (l.ids > 0 || l.shaped > 0) die(`${name} would carry ${l.ids} id(s) and ${l.shaped} account-shaped token(s): nothing written`);
    writeFileSync(path.join(runDir, name), text);
  };

  const paper = emptyBook({ session, archetypeCodeId: fBook.archetypeCodeId, nowIso });
  const sizing = { ...paper, coverageData: coverageSnap.exists ? coverageSnap.data() : null, markSet: null };
  const base = assembleAgentRequest({ desk: 'shadow', identity: shadowIdentity(), session, snapshotKey, book: paper.book, deskIdeas: [], otherIdeas: [], emptySlots: ['medium', 'long'], priorNotes: [], candidates, theses: null });
  if (!base.ok) die(`the product's assembly refused: ${base.code}`);
  const req = requestsOf({ base: base.content, packs, candidates: candSet });

  // ── The request diff, before any call: every direction, both calls, with every row and with none. ──
  const sample = candidates.filter((c) => records[c.symbol]).slice(0, 3).map((c) => c.symbol);
  for (const d of directions) {
    for (const rs of [rows, []]) {
      const section = mapSectionText(rs, candSet);
      for (const [b, c] of [[req.shortlist(d.text, null), req.shortlist(d.text, rs)], [req.plans(d.text, null, sample), req.plans(d.text, rs, sample)]]) {
        const g = onlyTheMapDiffers(b, c, section);
        if (!g.same) die(`STOP: arm C's request differs from arm B's beyond its section (direction ${d.n}: ${g.why})`);
      }
    }
  }
  const bytesOf = (content) => Buffer.byteLength(JSON.stringify({ system: content.system, messages: content.messages, tools: content.tools }), 'utf8');
  const longest12 = [...rows].sort((a, b) => mapSectionText([b], candSet).length - mapSectionText([a], candSet).length).slice(0, 12);
  const projection = projectedUsd({
    retrievalBytes: Math.max(...directions.map((d) => bytesOf(retrievalRequest(rows, d.text)))),
    shortlistBytes: Math.max(...directions.map((d) => bytesOf(req.shortlist(d.text, null)))),
    mapBytes: Buffer.byteLength(mapSectionText(longest12, candSet), 'utf8') + 2,
  });
  console.log(`projected: ${projection.calls} calls at most, about $${projection.usd} (caps: ${CAP_CALLS} calls, $${CAP_USD})`);
  if (projection.usd > CAP_USD || projection.calls > CAP_CALLS) die('STOP: the run would pass the cost cap');

  write('inputs.json', {
    session, snapshotKey, nowIso, fake, runName, candidates: candidates.map((c) => ({ ...c, pack: packs[c.symbol] })), direction8: hottest.symbol, directions,
    evidence: { records: Object.values(records).filter(Boolean).length, readErrors: readErrors.length }, archetype: fBook.archetypeCodeId,
    request: { baseBytes: base.manifest.inputBytes, trimmed: base.manifest.trimmed }, reads: tally, grep: grep.files,
    map: { sha256: fixture.sha, rows: rows.length, asOf: fixture.map.as_of, ...part1 }, projection,
    asks: { KB_SENTENCE, COMMON_SECTION_3, RETRIEVAL_SECTION, MAP_HEAD, MAP_RULES, MAP_EMPTY },
  });

  // ── The calls. ──
  const first = candidates.find((c) => records[c.symbol]) ?? candidates[0];
  const transport = fake ? fakeTransport(first.symbol, packs[first.symbol], rows) : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS, capUsd: CAP_USD });
  let stop = null;
  const callOnce = async (label, content) => {
    if (stop) return { call: { label, outcome: 'not_sent' }, outcome: 'not_sent' };
    const out = await capped.call(label, content);
    const log = [...capped.state.log].reverse().find((l) => l.label === label) ?? {};
    const call = { label, outcome: log.outcome ?? null, usd: log.usd ?? 0, ms: log.ms ?? 0, inputBytes: log.inputBytes ?? null, inputTokens: log.inputTokens ?? null, outputTokens: log.outputTokens ?? null, stopReason: log.stopReason ?? null };
    if (out.refused) { stop = stop ?? 'the cost cap refused a call'; return { call, outcome: 'refused_by_cap' }; }
    if (out.error) return { call, outcome: 'transport_error' };
    const ex = extractAgentToolInput(out.response);
    return ex.ok ? { call, outcome: 'answered', input: ex.input } : { call, outcome: 'no_answer', reason: ex.reason };
  };

  // Part 2: the retrieval, once per direction, frozen.
  const retrieval = {};
  await pool(directions.map((d) => async () => {
    const r = await callOnce(`R-d${String(d.n).padStart(2, '0')}`, retrievalRequest(rows, d.text));
    retrieval[d.n] = { n: d.n, outcome: r.outcome, reason: r.reason ?? null, call: r.call, input: r.input ?? null, ...(r.outcome === 'answered' ? retrievedOf(r.input, rows) : { ids: [], asked: 0, dropped: 0, overflow: 0, malformed: null }) };
  }), POOL);
  write('retrieval.json', retrieval);
  const failed = Object.values(retrieval).filter((r) => r.outcome !== 'answered');
  if (failed.length > 0) die(`STOP: ${failed.length} retrieval call(s) failed (${failed.map((r) => `direction ${r.n}: ${r.outcome}${r.reason ? ` ${r.reason}` : ''}`).join('; ')}); no desk call was made`);
  const shown = Object.fromEntries(directions.map((d) => [d.n, retrieval[d.n].ids.map((id) => rowsById[id])]));
  for (const d of directions) console.log(`retrieval d${d.n}: ${shown[d.n].length} rows (${retrieval[d.n].dropped} dropped, ${retrieval[d.n].overflow} over 12)`);
  for (const d of directions) {
    const g = onlyTheMapDiffers(req.shortlist(d.text, null), req.shortlist(d.text, shown[d.n]), mapSectionText(shown[d.n], candSet));
    if (!g.same) die(`STOP: arm C's request differs from arm B's beyond its section (direction ${d.n}: ${g.why})`);
  }

  const ctx = { candidates: candSet, sizing, nowIso, snapshotKey, packs };
  const answers = [];
  const requestDiff = {};
  const job = (arm, d, rep) => async () => {
    const label = `${arm}-d${String(d.n).padStart(2, '0')}-r${rep}`;
    const shownRows = arm === 'C' ? shown[d.n] : null;
    const done = (r) => { answers.push(r); write('results.json', { session, snapshotKey, nowIso, fake, runName, stop, answers }); return r; };
    if (stop) return done({ label, arm, n: d.n, rep, outcome: 'not_run', calls: [], input: null, shortlist: null, judged: null });
    const r1 = await callOnce(`${label}-shortlist`, req.shortlist(d.text, shownRows));
    if (r1.outcome !== 'answered') return done({ label, arm, n: d.n, rep, outcome: r1.outcome, reason: r1.reason ?? null, calls: [r1.call], input: null, shortlist: null, judged: null });
    const shortlist = shortlistOf(r1.input, candSet);
    const bctx = { ...ctx, shortlist: shortlist.names };
    if (shortlist.answer === 'not_a_direction' || shortlist.names.length === 0) {
      const input = { answer: shortlist.answer === 'not_a_direction' ? 'not_a_direction' : 'plans', reply: r1.input.reply, drafts: [] };
      return done({ label, arm, n: d.n, rep, outcome: 'answered', stoppedAt: 'shortlist', calls: [r1.call], shortlistInput: r1.input, input, shortlist, judged: { ...judgeB(input, bctx), whole: 'n/a' } });
    }
    const request2 = req.plans(d.text, shownRows, shortlist.names);
    if (arm === 'C') {
      const twin = req.plans(d.text, null, shortlist.names);
      const g = onlyTheMapDiffers(twin, request2, mapSectionText(shownRows, candSet));
      if (!g.same) { stop = `the request diff failed on ${label}: ${g.why}`; return done({ label, arm, n: d.n, rep, outcome: 'stopped_by_gate', calls: [r1.call], shortlistInput: r1.input, input: null, shortlist, judged: null }); }
      if (d.n === 5 && rep === 1) {
        requestDiff.direction = 5;
        requestDiff.shortlist = lineDiff(req.shortlist(d.text, null), req.shortlist(d.text, shownRows));
        requestDiff.plans = { onShortlist: shortlist.names, ...lineDiff(twin, request2) };
        write('request_diff.json', requestDiff);
      }
    }
    const r2 = await callOnce(`${label}-plans`, request2);
    return done({ label, arm, n: d.n, rep, outcome: r2.outcome, reason: r2.reason ?? null, calls: [r1.call, r2.call], shortlistInput: r1.input, input: r2.input ?? null, shortlist, judged: r2.outcome === 'answered' ? judgeB(r2.input, bctx) : null });
  };
  for (let rep = 1; rep <= RUNS; rep += 1) await pool(directions.flatMap((d) => [job('B', d, rep), job('C', d, rep)]), POOL);
  write('results.json', { session, snapshotKey, nowIso, fake, runName, stop, answers, cost: { ...capped.state, log: capped.state.log } });
  console.log(`reads: ${JSON.stringify(tally)}`);
  console.log(`calls ${capped.state.calls}, refused ${capped.state.refused}, failed ${capped.state.failed}, spent $${capped.state.spentUsd.toFixed(4)} → ${runDir}`);
  console.log(`covered directions: ${COVERED.join(', ')}; answers saved: ${answers.length}`);
  if (stop) die(`STOP: ${stop}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
