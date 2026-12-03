#!/usr/bin/env node
// scripts/experiments/weekly-check-replay/run.mjs
//
// The weekly check, replayed over four past weeks — THE RUN.
//   Reads      production READ-ONLY: the Admin handle goes only to round 1's readOnlyDb (directions-paper-test/lib.mjs:
//              get / where / orderBy / limit / select / count, snapshots wrapped). The held ideas: the founder script's
//              own `books` listing (scripts/practice-field-founder.mjs runBooks, called), then each listed book and its
//              idea records, read by the paths that script's `ideasOf` reads (practice-field-founder.mjs:320-329;
//              restated because it is not exported: the book's open ideas and the ideas its slots name, each
//              `mandates/{book}/ideas/{idea}`). Only the ideas in the book's open set are kept.
//   Exa        through the product's queryExa (api/helpers/exaClient.js, called, never edited), under the Exa trial's
//              tap (exa-decisions-trial/trial.mjs tappedFetch): 120 requests and 2 US dollars, one attempt each, the leak
//              scan over every body with every id read. The tap is installed for step 2 only and taken off after it.
//   Model      the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own transport (seamTransport with
//              callWithTimeout), behind round 1's capped caller at 160 calls and 4 US dollars, one attempt each at this
//              layer. No model request may carry an id read (checked before each call).
//   Credentials  the main checkout's .env.local, parsed in place for this process only; keys confirmed by name only.
//
// THE ORDER: step 1 (one event per idea; the first call alone, the run stops on its failure), step 2 (the first search
// alone, the run stops when it fails or has no `decisions`; then every idea-week; then the ten controls), step 3 (one
// reading per idea-week that has a search), then the 20 repeats. Three at a time.
//
// WHAT IS WRITTEN (scripts/output/weekly-check-replay/<run>/, git-ignored): inputs.json, exchanges.json and calls.json,
// each scrubbed of every id read and refused whole if one is left; then render.mjs's counts.json and readable file.
// The model's tool inputs are kept; its raw responses are not.
//
// --fake   the dry run: every read real, no Exa request and no model call sent (canned answers, end to end).
//
// USAGE: node scripts/experiments/weekly-check-replay/run.mjs [--run <name>] [--fake]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBooks } from '../../practice-field-founder.mjs';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { die, writeVerbGrep, readOnlyDb, costCapped, scrubberOf, parseEnv, MAIN_ENV, LABELS_DUMP, UID_SHAPE } from '../directions-paper-test/lib.mjs';
import { findRound2Results, tappedFetch, limitBreaches, TIMEOUT_MS } from '../exa-decisions-trial/trial.mjs';
import { fakeExa, leakScanOf } from '../exa-decisions-trial/run.mjs';
import {
  heldIdeaOf, paperPlansOf, eventRequest, readRequest, toolInputOf, checkEvent, checkReading, weeksOf, searchBody, controlBody,
  controlCompaniesOf, ideaWeeksOf, repeatKeysOf, topOf, CAP_REQUESTS, CAP_EXA_USD, CAP_CALLS, CAP_MODEL_USD, WEEKS,
} from './replay.mjs';
import { scoreOf } from './counts.mjs';
import { render } from './render.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const POOL = 3;

async function pool(jobs, n) {
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
}

function runFolder(run) {
  const rel = `scripts/output/weekly-check-replay/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** The dry run's model: a canned tool answer per request, deterministic. */
function fakeModel() {
  return async (content) => {
    const tool = content.tools[0].name;
    const text = JSON.stringify(content.messages);
    let x = 2166136261;
    for (let i = 0; i < text.length; i += 1) x = Math.imul(x ^ text.charCodeAt(i), 16777619) >>> 0;
    const h = [x & 255, (x >>> 8) & 255];
    const calls = ['against', 'for', 'nothing', 'cant_tell'];
    const call = calls[h[0] % 4];
    const input = tool === 'checkable_event'
      ? { actor: 'Fake Company', event: 'Fake Company announces that it will stop selling its main product', question: 'Will Fake Company stop selling its main product?' }
      : { call, source: call === 'nothing' ? 0 : 1 + (h[1] % 5), line: call === 'nothing' ? 'Nothing new this week.' : 'Fake Company said something this week.' };
    return { stop_reason: 'tool_use', usage: { input_tokens: 1500, output_tokens: 120 }, content: [{ type: 'tool_use', name: tool, input }] };
  };
}

async function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  const fake = argv.includes('--fake');
  // Calls spent by an earlier attempt of this experiment (its first call refused, HTTP 400): the caps cover the whole experiment.
  const priorCalls = argv.includes('--prior-calls') ? Number(argv[argv.indexOf('--prior-calls') + 1]) : 0;
  const priorUsd = argv.includes('--prior-usd') ? Number(argv[argv.indexOf('--prior-usd') + 1]) : 0;
  if (!(Number.isInteger(priorCalls) && priorCalls >= 0 && Number.isFinite(priorUsd) && priorUsd >= 0)) die('bad --prior-calls or --prior-usd');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${fake ? 'dry' : 'run'}-${new Date().toISOString().replace(/[-:.]/g, '').slice(0, 13)}`;
  const startIso = new Date().toISOString();
  const weeks = weeksOf(startIso);

  // ── Credentials, by name only. ──
  const env = parseEnv(MAIN_ENV);
  for (const k of ['FIREBASE_ADMIN_CREDENTIALS', 'MANDATE_FOUNDER_UIDS', 'CLAUDE_API_KEY', 'EXA_API_KEY']) console.log(`env ${k}: ${env[k] ? 'present' : 'ABSENT'} (value not printed)`);
  if (!env.FIREBASE_ADMIN_CREDENTIALS || !env.MANDATE_FOUNDER_UIDS || (!fake && (!env.CLAUDE_API_KEY || !env.EXA_API_KEY))) die('a credential is missing');
  process.env.MANDATE_FOUNDER_UIDS = env.MANDATE_FOUNDER_UIDS; // the founder script's gate 2 reads it from the environment
  if (!fake) process.env.CLAUDE_API_KEY = env.CLAUDE_API_KEY;
  process.env.EXA_API_KEY = fake ? 'dry-run-placeholder' : env.EXA_API_KEY;

  // ── Group B first (no read): round 2's local results. ──
  const found = findRound2Results(PROJECT_ROOT);
  if (!found) die("round 2's results.json is not in this worktree, the main checkout or any sibling worktree");
  const round2 = JSON.parse(readFileSync(found.file, 'utf8'));
  let directions = [];
  try { directions = JSON.parse(readFileSync(path.join(path.dirname(found.file), 'inputs.json'), 'utf8')).directions ?? []; } catch { directions = []; }
  const paper = paperPlansOf(round2);
  console.log(`round 2's results: place ${found.tried} in the search order; paper plans ${paper.plans.length}, missing ${paper.missing.length}`);

  // ── Group A: the founder script's `books` listing, then each book's open ideas. ──
  const dump = JSON.parse(readFileSync(LABELS_DUMP, 'utf8'));
  const founderUid = (dump.battles || []).find((b) => b.acct === 'founder')?.doc?.ownerId;
  if (typeof founderUid !== 'string') die('the labels dump names no founder');
  const { initializeApp, getApps, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (getApps().length === 0) initializeApp({ credential: cert(JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS)) });
  const reads = {};
  const ro = readOnlyDb(getFirestore(), reads);
  const listing = await runBooks(ro, { uid: founderUid, nowIso: startIso });
  if (listing.exitCode !== 0) die(`the founder script's books listing refused: ${JSON.stringify(listing.result.refused ?? null)}`);
  const ids = [[founderUid, 'the-founder']];
  const books = [];
  let other = 1;
  let founders = 0;
  for (const line of listing.result.books) {
    // Review fix F11 (after the run): a second founder's book gets its own label, so two never share one.
    const mine = line.ownerUid === founderUid;
    if (mine) founders += 1;
    const label = mine ? (founders === 1 ? "the founder's book" : `the founder's book ${founders}`) : `book ${(other += 1)}`;
    const slug = mine ? (founders === 1 ? 'the-founders-book' : `the-founders-book-${founders}`) : `book-${other}`;
    ids.push([line.bookId, slug], [line.ownerUid, `${slug}-owner`]);
    const book = (await ro.collection('mandates').doc(line.bookId).get()).data() ?? {};
    ids.push([book.attributionAgentId, `${slug}-agent`], [book.currentEpochId, `${slug}-epoch`]);
    const open = new Set(book.openIdeaIds || []);
    const named = [...new Set([...(book.openIdeaIds || []), ...Object.values(book.slots || {}).filter((v) => typeof v === 'string')])];
    const kept = [];
    for (const id of named) {
      ids.push([id, `${slug}-idea`]);
      const snap = await ro.collection('mandates').doc(line.bookId).collection('ideas').doc(id).get();
      if (snap.exists && open.has(id)) kept.push(snap.data());
    }
    books.push({ label, unreadable: line.unreadable === true, status: line.status ?? null, named: named.length, open: open.size, kept });
  }
  const held = [];
  for (const b of books) for (const record of b.kept) held.push(heldIdeaOf(record, { id: `A${String(held.length + 1).padStart(2, '0')}`, book: b.label }));
  const bookSummary = books.map(({ kept, ...b }) => ({ ...b, ideas: kept.length }));
  const ideas = [...held, ...paper.plans];
  console.log(`books ${books.length} (${books.map((b) => `${b.label}: ${b.kept.length}`).join(', ')}); held ideas ${held.length}; all ideas ${ideas.length}`);

  // ── The plan, checked against the caps before anything is sent. ──
  const controlsOf = controlCompaniesOf(ideas);
  const ideaWeeks = ideaWeeksOf(ideas);
  const repeatKeys = repeatKeysOf(ideaWeeks);
  const plannedRequests = ideaWeeks.length + controlsOf.length;
  const plannedCalls = ideas.length + ideaWeeks.length + repeatKeys.length;
  console.log(`planned: ${plannedRequests} Exa requests (cap ${CAP_REQUESTS}), ${plannedCalls} model calls (cap ${CAP_CALLS}); controls ${controlsOf.length}; repeats ${repeatKeys.length}`);
  if (plannedRequests > CAP_REQUESTS || plannedCalls > CAP_CALLS - priorCalls) die('the plan is over a cap: nothing is sent');

  const leaks = leakScanOf(ids.map(([id]) => id).filter((id) => typeof id === 'string'));
  const { scrub, leaks: idLeaks } = scrubberOf(ids.filter(([id]) => typeof id === 'string'));
  const runDir = runFolder(runName);

  // ── The model, capped. ──
  const transport = fake ? fakeModel() : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS - priorCalls, capUsd: CAP_MODEL_USD - priorUsd });
  const callModel = async (label, content, toolName) => {
    if (idLeaks(JSON.stringify(content)).ids > 0) return { label, outcome: 'refused_by_id_scan', input: null, usd: 0, ms: 0 };
    const out = await capped.call(label, content);
    const log = capped.state.log.filter((l) => l.label === label).at(-1) ?? {};
    if (out.refused) return { label, outcome: 'refused_by_cap', input: null, usd: 0, ms: 0 };
    // Review fix F3 (after the run): `priced` says the usd is the call's priced usage, not its charged reservation.
    const priced = log.inputTokens != null;
    if (out.error) return { label, outcome: 'transport_error', input: null, usd: log.usd ?? null, priced, ms: log.ms ?? null, error: log.error ?? 'error' };
    const ex = toolInputOf(out.response, toolName);
    return { label, outcome: 'answered', input: ex.ok ? ex.input : null, usd: log.usd ?? null, priced, ms: log.ms ?? null, stopReason: log.stopReason ?? null };
  };

  const events = {};
  const searches = {};
  const controls = [];
  const readings = {};
  const repeats = {};
  const contentOf = {};
  let exaState = null;
  const write = () => {
    const files = [
      ['inputs.json', { runName, fake, startIso, weeks, round2Place: found.tried, directions, missingPlans: paper.missing, books: bookSummary, ideas, controls: controlsOf, ideaWeeks: ideaWeeks.length, repeatKeys, planned: { requests: plannedRequests, calls: plannedCalls }, caps: { requests: CAP_REQUESTS, exaUsd: CAP_EXA_USD, calls: CAP_CALLS, modelUsd: CAP_MODEL_USD, priorCalls, priorUsd }, reads, grep: grep.files }],
      ['exchanges.json', { exa: exaState, searches, controls }],
      ['calls.json', { events, readings, repeats, model: { ...capped.state, log: undefined } }],
    ];
    for (const [name, value] of files) {
      const text = scrub(`${JSON.stringify(value, null, 1)}\n`);
      if (idLeaks(text).ids > 0) die(`${name} would carry an id read: nothing written`);
      for (const k of ['EXA_API_KEY', 'CLAUDE_API_KEY']) if (env[k] && env[k].length >= 8 && text.includes(env[k])) die(`${name} would carry ${k}: nothing written`);
      const shaped = (text.match(UID_SHAPE) || []).length;
      if (shaped > 0) console.log(`note: ${name} holds ${shaped} 28-character token(s) (local file only)`);
      writeFileSync(path.join(runDir, name), text);
    }
  };

  // ── Step 1: one event per idea. The first alone. ──
  const eventJob = (idea) => async () => {
    const r = await callModel(`E-${idea.id}`, eventRequest(idea), 'checkable_event');
    events[idea.id] = { ...r, check: r.input ? checkEvent(r.input) : null };
  };
  await eventJob(ideas[0])();
  if (!events[ideas[0].id].input) { write(); die(`the first model call came back without the tool: ${events[ideas[0].id].outcome} ${events[ideas[0].id].error ?? ''}. Nothing else is sent.`); }
  await pool(ideas.slice(1).map(eventJob), POOL);
  const eventText = (idea) => (typeof events[idea.id]?.input?.event === 'string' ? events[idea.id].input.event.trim() : '');
  console.log(`step 1: ${Object.values(events).filter((e) => e.input).length} of ${ideas.length} events; model so far $${capped.state.spentUsd.toFixed(4)}`);

  // ── Step 2: the searches, through the product's client under the tap (installed for this step only). ──
  const plan = [];
  for (const idea of ideas) for (const w of weeks) if (eventText(idea)) plan.push({ label: `S-${idea.id}-W${w.week}`, key: `${idea.id}-W${w.week}`, body: searchBody(idea, eventText(idea), w) });
  const ctlPlan = controlsOf.map((c, i) => ({ label: `C-${String(i + 1).padStart(2, '0')}`, company: c, body: controlBody(c.name, weeks[WEEKS - 1]) }));
  const breaches = [...plan, ...ctlPlan].flatMap((r) => limitBreaches(r.body).map((b) => `${r.label}: ${b}`));
  if (breaches.length) { write(); die(`a body breaks Exa's limits:\n  ${breaches.join('\n  ')}`); }
  const preHits = [...plan, ...ctlPlan].filter((r) => leaks(JSON.stringify(r.body)).length > 0).map((r) => r.label);
  if (preHits.length) { write(); die(`the leak scan refuses ${preHits.length} bodies before any request: ${preHits.join(', ')}`); }
  const realFetch = globalThis.fetch;
  const tap = tappedFetch(fake ? fakeExa() : realFetch.bind(globalThis), { leaks, capRequests: CAP_REQUESTS, capUsd: CAP_EXA_USD });
  globalThis.fetch = tap.fetchTap;
  try {
    const { queryExa } = await import('../../../api/helpers/exaClient.js');
    const send = (label, body) => tap.als.run({ label }, () => queryExa(body, { timeoutMs: TIMEOUT_MS })).then(() => null, (err) => String(err?.message ?? err).slice(0, 200));
    const first = plan[0];
    if (!first) { write(); die('no idea has an event: nothing to search'); }
    await send(first.label, first.body);
    const rec = tap.state.records.get(first.label);
    searches[first.key] = { label: first.label, body: first.body, rec };
    let data = null;
    try { data = rec?.responseText ? JSON.parse(rec.responseText) : null; } catch { data = null; }
    if (rec?.outcome !== 'ok' || !data?.decisions) { write(); die(`the first search did not come back with decisions: outcome ${rec?.outcome}, status ${rec?.status}. Nothing else is sent.`); }
    await pool(plan.slice(1).map((r) => async () => { await send(r.label, r.body); searches[r.key] = { label: r.label, body: r.body, rec: tap.state.records.get(r.label) ?? null }; }), POOL);
    await pool(ctlPlan.map((r, i) => async () => { await send(r.label, r.body); controls[i] = { label: r.label, company: r.company, body: r.body, rec: tap.state.records.get(r.label) ?? null }; }), POOL);
  } finally {
    globalThis.fetch = realFetch;
  }
  exaState = { sent: tap.state.sent, refused: tap.state.refused, leakRefused: tap.state.leakRefused, failed: tap.state.failed, spentUsd: tap.state.spentUsd, unpriced: tap.state.unpriced };
  console.log(`step 2: sent ${exaState.sent}, failed ${exaState.failed}, refused ${exaState.refused + exaState.leakRefused}, Exa $${exaState.spentUsd.toFixed(4)}`);

  // ── Step 3: the desk reads each week; then the repeats. ──
  const readJob = (idea, w) => async () => {
    const key = `${idea.id}-W${w.week}`;
    if (!eventText(idea)) { readings[key] = { outcome: 'no_event' }; return; }
    const s = scoreOf(searches[key]?.rec);
    if (!s.ok) { readings[key] = { outcome: 'search_failed' }; return; }
    const top = topOf(s.results);
    const content = readRequest(idea, eventText(idea), w, { score: s.p, evidence: s.evidence, top });
    contentOf[key] = { content, top, w };
    const r = await callModel(`R-${key}`, content, 'week_reading');
    readings[key] = { ...r, top, check: r.input ? checkReading(r.input, top, w) : null };
  };
  await pool(ideas.flatMap((idea) => weeks.map((w) => readJob(idea, w))), POOL);
  await pool(repeatKeys.map((key) => async () => {
    const c = contentOf[key];
    if (!c) { repeats[key] = { outcome: 'first_not_sent' }; return; }
    const r = await callModel(`RR-${key}`, c.content, 'week_reading');
    repeats[key] = { ...r, check: r.input ? checkReading(r.input, c.top, c.w) : null };
  }), POOL);
  console.log(`step 3: model calls ${capped.state.calls}, refused ${capped.state.refused}, failed ${capped.state.failed}, model $${capped.state.spentUsd.toFixed(4)}`);

  // ── Written, then rendered. ──
  write();
  render(runDir);
  console.log(`reads: ${Object.entries(reads).map(([p, n]) => `${p} ×${n}`).join('; ')}`);
  console.log(`done → ${runDir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
