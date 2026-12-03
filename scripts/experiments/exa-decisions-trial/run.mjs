#!/usr/bin/env node
// scripts/experiments/exa-decisions-trial/run.mjs
//
// The Exa Decisions trial — THE RUN. Exa calls only, through the product's queryExa (api/helpers/exaClient.js), called
// and never edited, under trial.mjs's tap: 180 requests and 5 US dollars, one attempt each, round 1's leak scan over
// every body. No model call, no EODHD call, no Firestore. Credentials: the main checkout's .env.local, parsed in place
// for this process only; EXA_API_KEY is confirmed by name, never printed.
//
// THE ORDER: request 1 for the first event, ALONE; on any failure, or a response without `decisions`, the run STOPS and
// prints the status and any error code as returned. Then request 1 for every other event, requests 3, 4 and 5, and the
// repeat (request 2) last. Three at a time.
//
// WHAT IS WRITTEN (scripts/output/exa-decisions-trial/<run>/, git-ignored): inputs.json and exchanges.json (every body
// and every response in full). render.mjs turns them into counts.json and ANSWERS_FOR_THE_FOUNDER.md.
//
// --fake-exa   the dry run: the same path end to end (queryExa included), with canned answers and no network.
//
// USAGE: node scripts/experiments/exa-decisions-trial/run.mjs [--run <name>] [--fake-exa]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scrubberOf, parseEnv, MAIN_ENV, LABELS_DUMP, UID_SHAPE } from '../directions-paper-test/lib.mjs';
import {
  findRound2Results, eventsOf, subsetsOf, requestsOf, limitBreaches, tappedFetch, TIMEOUT_MS, CAP_REQUESTS, CAP_USD,
} from './trial.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const POOL = 3;
/** Round 2's scrub labels: text that stood in for an id in its results. None may reach Exa either. */
export const ROUND2_LABELS = ['the-founder', 'the-founders-book', 'the-founders-agent', 'the-epoch', 'an-idea'];

function die(msg, code = 1) {
  console.error(`\nSTOP: ${msg}`);
  process.exit(code);
}

export function runFolder(run) {
  const rel = `scripts/output/exa-decisions-trial/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/ANSWERS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Round 1's leak scan (lib.mjs scrubberOf + UID_SHAPE) with the founder's id from the labels dump, plus round 2's labels. */
export function leakScanOf(ids) {
  const { leaks } = scrubberOf(ids.map((id) => [id, 'x']));
  return (text) => {
    const l = leaks(text);
    const hits = [];
    if (l.ids > 0) hits.push(`${l.ids} id(s)`);
    if (l.shaped > 0) hits.push(`${l.shaped} account-shaped token(s)`);
    for (const lab of ROUND2_LABELS) if (text.includes(lab)) hits.push(`label ${lab}`);
    return hits;
  };
}

/** The dry run's Exa: a canned, deterministic response per body. */
export function fakeExa(realNow = () => Date.now()) {
  return async (_url, init) => {
    const body = JSON.parse(init.body);
    const h = createHash('sha256').update(init.body).digest();
    const u = (i) => h[i % h.length] / 255;
    const lo = Date.parse(body.startPublishedDate); const hi = Date.parse(body.endPublishedDate);
    const results = Array.from({ length: 10 }, (_, k) => ({
      title: `Fake result ${k + 1}`, url: `https://example.com/fake/${k + 1}`,
      ...(k === 9 ? {} : { publishedDate: new Date(k < 8 ? lo + (hi - lo) * u(k) : lo - 86_400_000).toISOString() }),
    }));
    const answers = {};
    Object.entries(body.decisions.questions).forEach(([name, q], i) => {
      if (u(20 + i) < 0.08) answers[name] = { type: 'refusal' };
      else if (q.type === 'choice') { const keys = Object.keys(q.criteria); const pick = keys[Math.floor(u(24 + i) * keys.length) % keys.length]; answers[name] = { type: 'choice', choice: pick, probabilities: Object.fromEntries(keys.map((k) => [k, k === pick ? 0.8 : 0.05])), confidence: 0.7 }; }
      else { const r = u(28 + i); answers[name] = { type: 'noul', noul: Math.round((r < 0.35 ? r / 5 : r > 0.7 ? 0.9 + (r - 0.7) / 3.5 : r) * 1e4) / 1e4 }; }
    });
    void realNow;
    return new Response(JSON.stringify({ requestId: 'fake', results, decisions: { answers }, costDollars: { total: 0.007, search: { neural: 0.007 } }, searchType: 'auto' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

async function pool(jobs, n) {
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
}

async function main() {
  const argv = process.argv;
  const fake = argv.includes('--fake-exa');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${fake ? 'dry' : 'run'}-${new Date().toISOString().replace(/[-:.]/g, '').slice(0, 13)}`;

  const found = findRound2Results(PROJECT_ROOT);
  if (!found) die("round 2's results.json is not in this worktree, the main checkout or any sibling worktree");
  console.log(`round 2's results: found at place ${found.tried} in the search order`);
  const round2 = JSON.parse(readFileSync(found.file, 'utf8'));
  let directions = [];
  try { directions = JSON.parse(readFileSync(path.join(path.dirname(found.file), 'inputs.json'), 'utf8')).directions ?? []; } catch { directions = []; }
  const { plans, events, dropped } = eventsOf(round2);
  const subsets = subsetsOf(events);
  console.log(`arm B plans ${plans}, events ${events.length} (${dropped} exact duplicates dropped), with "or" ${events.filter((e) => e.hasOr).length}, with ", or" ${events.filter((e) => e.hasCommaOr).length}, naming a company ${events.filter((e) => e.namesACompany).length}`);
  console.log(`unresolved symbols: ${events.flatMap((e) => e.companies).filter((c) => !c.resolved).length}`);

  const startIso = new Date().toISOString();
  const requests = requestsOf(events, subsets, startIso);
  const breaches = requests.flatMap((r) => limitBreaches(r.body).map((b) => `${r.label}: ${b}`));
  if (breaches.length) die(`a body breaks Exa's limits:\n  ${breaches.join('\n  ')}`);
  if (requests.length > CAP_REQUESTS) die(`${requests.length} requests planned, over the cap of ${CAP_REQUESTS}`);

  const dump = JSON.parse(readFileSync(LABELS_DUMP, 'utf8'));
  const founderUid = (dump.battles || []).find((b) => b.acct === 'founder')?.doc?.ownerId;
  if (typeof founderUid !== 'string') die('the labels dump names no founder');
  const leaks = leakScanOf([founderUid]);
  const preHits = requests.filter((r) => leaks(JSON.stringify(r.body)).length > 0).map((r) => r.label);
  if (preHits.length) die(`the leak scan refuses ${preHits.length} bodies before any request: ${preHits.join(', ')}`);

  const env = parseEnv(MAIN_ENV);
  console.log(`env EXA_API_KEY: ${env.EXA_API_KEY ? 'present' : 'ABSENT'} (value not printed)`);
  if (!fake && !env.EXA_API_KEY) die('EXA_API_KEY is missing');
  process.env.EXA_API_KEY = fake ? 'dry-run-placeholder' : env.EXA_API_KEY;

  const runDir = runFolder(runName);
  const tap = tappedFetch(fake ? fakeExa() : globalThis.fetch.bind(globalThis), { leaks, capRequests: CAP_REQUESTS, capUsd: CAP_USD });
  globalThis.fetch = tap.fetchTap;
  const { queryExa } = await import('../../../api/helpers/exaClient.js');
  const send = (r) => tap.als.run({ label: r.label }, () => queryExa(r.body, { timeoutMs: TIMEOUT_MS })).then(() => null, (err) => String(err?.message ?? err).slice(0, 200));

  const inputs = { runName, fake, startIso, round2Place: found.tried, plans, dropped, events, subsets, directions, timeoutMs: TIMEOUT_MS, caps: { requests: CAP_REQUESTS, usd: CAP_USD } };
  const write = () => {
    const exchanges = requests.map((r) => ({ ...r, rec: tap.state.records.get(r.label) ?? null }));
    const state = { sent: tap.state.sent, refused: tap.state.refused, leakRefused: tap.state.leakRefused, failed: tap.state.failed, spentUsd: tap.state.spentUsd, unpriced: tap.state.unpriced };
    for (const [name, value] of [['inputs.json', inputs], ['exchanges.json', { state, exchanges }]]) {
      const text = `${JSON.stringify(value, null, 1)}\n`;
      if (env.EXA_API_KEY && env.EXA_API_KEY.length >= 8 && text.includes(env.EXA_API_KEY)) die(`${name} would carry the key: nothing written`);
      if ((text.match(UID_SHAPE) || []).length > 0 && !fake) console.log(`note: ${name} holds ${(text.match(UID_SHAPE) || []).length} 28-character token(s) (local file only)`);
      writeFileSync(path.join(runDir, name), text);
    }
    return state;
  };

  // ── The first request, alone. ──
  const first = requests[0];
  const firstErr = await send(first);
  const rec = tap.state.records.get(first.label);
  let firstData = null;
  try { firstData = rec?.responseText ? JSON.parse(rec.responseText) : null; } catch { firstData = null; }
  if (rec?.outcome !== 'ok' || !firstData?.decisions) {
    write();
    const codes = [...new Set(String(rec?.responseText ?? '').match(/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g) ?? [])];
    die(`the first request did not come back with decisions: outcome ${rec?.outcome}, status ${rec?.status}, codes ${codes.join(', ') || 'none'}, error ${firstErr ?? rec?.error ?? 'none'}. Nothing else is sent.`, 2);
  }
  console.log(`first request: ok in ${rec.ms} ms, cost ${JSON.stringify(firstData.costDollars ?? null)}, answers ${Object.keys(firstData.decisions.answers ?? {}).join(', ')}`);

  // ── The rest, three at a time, the repeat last. ──
  await pool(requests.slice(1).map((r) => async () => { await send(r); }), POOL);
  const state = write();
  console.log(`sent ${state.sent}, refused by the cap ${state.refused}, refused by the leak scan ${state.leakRefused}, failed ${state.failed}, unpriced ${state.unpriced}, spent $${state.spentUsd.toFixed(4)} → ${runDir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
