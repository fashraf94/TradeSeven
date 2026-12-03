#!/usr/bin/env node
// scripts/experiments/weekly-check-replay-round2/run.mjs
//
// The weekly check, round 2 — THE RUN.
//   Reads      production READ-ONLY, exactly as round 1: the Admin handle goes only to round 1's readOnlyDb
//              (directions-paper-test/lib.mjs); the founder script's own `books` listing (practice-field-founder.mjs
//              runBooks, called), then each listed book and its idea records, by the paths round 1's run read
//              (weekly-check-replay/run.mjs:121-148; restated because that code sits inside its main(), not in an
//              export). Only the ideas in a book's open set are kept; the first twelve are used.
//   Exa        through the product's queryExa (api/helpers/exaClient.js, called, never edited), under the Exa trial's
//              tap (exa-decisions-trial/trial.mjs tappedFetch): 170 requests and 2 US dollars, one attempt each, round
//              1's leak scan over every body with every id read. Plain dated search only: no body carries `decisions`
//              (checked before the first request). The tap is installed for step 2 only.
//   Model      the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own transport (seamTransport with
//              callWithTimeout) and its own tool choice (AGENT_TOOL_CHOICE), behind round 1's capped caller at 90 calls
//              and 3 US dollars, one attempt each at this layer. No model request may carry an id read.
//   Credentials  the main checkout's .env.local, parsed in place for this process only; keys confirmed by name only.
//
// THE ORDER: step 1 (one call per idea; the first alone, the run stops on its failure), step 2 (every search; the first
// alone, the run stops if it fails, has no results list or reports no cost, or if its cost times the plan would pass
// the dollar cap), step 3 (one reading per idea-week), then the 16 repeats. Three at a time.
//
// WHAT IS WRITTEN (scripts/output/weekly-check-replay-round2/<run>/, git-ignored): inputs.json, exchanges.json and
// calls.json, each scrubbed of every id read and refused whole if one is left; then render.mjs's counts.json and
// readable file. The model's tool inputs are kept; its raw responses are not.
//
// --fake   the dry run: every read real, no Exa request and no model call sent (canned answers, end to end).
//
// USAGE: node scripts/experiments/weekly-check-replay-round2/run.mjs [--run <name>] [--fake]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBooks } from '../../practice-field-founder.mjs';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { die, writeVerbGrep, readOnlyDb, costCapped, scrubberOf, parseEnv, MAIN_ENV, LABELS_DUMP, UID_SHAPE } from '../directions-paper-test/lib.mjs';
import { tappedFetch, TIMEOUT_MS, DAY_MS } from '../exa-decisions-trial/trial.mjs';
import { leakScanOf } from '../exa-decisions-trial/run.mjs';
import { parsedOf } from '../exa-decisions-trial/counts.mjs';
import { heldIdeaOf, weeksOf } from '../weekly-check-replay/replay.mjs';
import {
  capIdeas, watchRequest, checkWatch, searchesOf, plannedRequestsOf, decisionsBreaches, shownOf, readRequest, checkReading,
  repeatKeysOf, toolInputOf, CAP_REQUESTS, CAP_EXA_USD, CAP_CALLS, CAP_MODEL_USD, WEEKS, KINDS, BEARINGS,
} from './round2.mjs';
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
  const rel = `scripts/output/weekly-check-replay-round2/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/WHAT_YOU_WOULD_HAVE_BEEN_TOLD.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

/** Sixteen deterministic bytes from a text (FNV-1a, as round 1's fake model), for the dry run's canned answers. */
const hashOf = (text) => {
  let x = 2166136261;
  for (let i = 0; i < text.length; i += 1) x = Math.imul(x ^ text.charCodeAt(i), 16777619) >>> 0;
  return Array.from({ length: 16 }, (_, k) => { x = Math.imul(x ^ (k + 1), 16777619) >>> 0; return x & 255; });
};
const FAKE_KEYED = Object.freeze({
  Microsoft: 'Microsoft Outlook and Exchange Online outage hits users worldwide',
  'Duke Energy': 'Duke Energy rate settlements approved by North Carolina commission',
  Medtronic: 'Medtronic quarterly revenue misses estimates, guidance kept',
  Walmart: 'Walmart raises outlook after third-quarter results',
  'Johnson & Johnson': 'Johnson & Johnson updates its guidance',
  PepsiCo: 'PepsiCo job cuts reported',
});

/**
 * The dry run's Exa: no network. Ten results per body, eight dated inside the week, one the day before it and one with
 * no date; the second result's link is the same for every search of a week (so the dedupe runs); a company in the
 * answer key gets one title its screen counts.
 */
function fakeExa() {
  return async (_url, init) => {
    const body = JSON.parse(init.body);
    const h = hashOf(init.body);
    const lo = Date.parse(body.startPublishedDate);
    const hi = Date.parse(body.endPublishedDate);
    const name = String(body.query).split(':')[0];
    const results = Array.from({ length: 10 }, (_, k) => ({
      title: k === 0 && FAKE_KEYED[name] ? FAKE_KEYED[name] : `Fake result ${k + 1} for ${name}`,
      url: k === 1 ? `https://example.com/shared/${lo}` : `https://example.com/${encodeURIComponent(name)}/${lo}/${k + 1}`,
      ...(k === 9 ? {} : { publishedDate: new Date(k < 8 ? lo + Math.floor((hi - lo) * (h[k] / 256)) : lo - DAY_MS).toISOString() }),
      highlights: [`A fake extract ${k + 1} about ${name}.`],
    }));
    return new Response(JSON.stringify({ requestId: 'fake', results, costDollars: { total: 0.006 }, searchType: 'auto' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

/** The dry run's model: a canned tool answer per request, deterministic; zero, one or two items, sometimes a coming-up. */
function fakeModel() {
  return async (content) => {
    const tool = content.tools[0];
    const h = hashOf(JSON.stringify(content.messages));
    let input;
    if (tool.name === 'what_to_watch') {
      input = { mind: 'Fake: a cut to guidance at one of these companies would change our mind.', theme: 'fake search phrase for the whole idea' };
    } else {
      const p = tool.input_schema.properties.items.items.properties;
      const n = p.source.maximum;
      const keyed = String(content.messages[0].content).split('\n').map((l) => l.match(/^(\d+)\. Title: (.*?) \|/)).filter((m) => m && !/^Fake result/.test(m[2])).map((m) => Number(m[1]));
      const k = h[0] % 3;
      const items = Array.from({ length: k }, (_, j) => ({
        about: p.about.enum[(h[1] + j) % p.about.enum.length], bearing: BEARINGS[(h[2] + j) % 3], kind: KINDS[(h[3] + j) % 4],
        source: keyed[j] ?? 1 + ((h[4] + j) % n), line: 'Fake: something happened this week.', why: 'Fake: it bears on the thesis.',
      }));
      input = { nothing: k === 0, items, ...(h[5] % 4 === 0 ? { comingUp: { company: p.about.enum[0], what: 'Fake results date', date: '2026-12-20', source: 1 } } : {}) };
    }
    return { stop_reason: 'tool_use', usage: { input_tokens: 3000, output_tokens: 300 }, content: [{ type: 'tool_use', name: tool.name, input }] };
  };
}

async function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  const fake = argv.includes('--fake');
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

  // ── The ideas: the founder script's `books` listing, then each book's open ideas (as round 1). ──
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
  const { ideas, left } = capIdeas(held);
  const bookSummary = books.map(({ kept, ...b }) => ({ ...b, ideas: kept.length }));
  console.log(`books ${books.length} (${books.map((b) => `${b.label}: ${b.kept.length}`).join(', ')}); held ideas ${held.length}; used ${ideas.length}; left out ${left}`);

  // ── The plan, checked against the caps before anything is sent. ──
  const repeatKeys = repeatKeysOf(ideas);
  const plannedRequests = plannedRequestsOf(ideas);
  const plannedCalls = ideas.length + ideas.length * WEEKS + repeatKeys.length;
  console.log(`planned: at most ${plannedRequests} Exa requests (cap ${CAP_REQUESTS}), at most ${plannedCalls} model calls (cap ${CAP_CALLS}); repeats ${repeatKeys.length}`);
  if (plannedRequests > CAP_REQUESTS || plannedCalls > CAP_CALLS) die('the plan is over a cap: nothing is sent');

  const leaks = leakScanOf(ids.map(([id]) => id).filter((id) => typeof id === 'string'));
  const { scrub, leaks: idLeaks } = scrubberOf(ids.filter(([id]) => typeof id === 'string'));
  const runDir = runFolder(runName);

  // ── The model, capped. ──
  const transport = fake ? fakeModel() : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS, capUsd: CAP_MODEL_USD });
  const callModel = async (label, content, toolName) => {
    if (idLeaks(JSON.stringify(content)).ids > 0) return { label, outcome: 'refused_by_id_scan', input: null, usd: 0, ms: 0 };
    const out = await capped.call(label, content);
    const log = capped.state.log.filter((l) => l.label === label).at(-1) ?? {};
    if (out.refused) return { label, outcome: 'refused_by_cap', input: null, usd: 0, ms: 0 };
    const priced = log.inputTokens != null;
    if (out.error) return { label, outcome: 'transport_error', input: null, usd: log.usd ?? null, priced, ms: log.ms ?? null, error: log.error ?? 'error' };
    const ex = toolInputOf(out.response, toolName);
    return { label, outcome: 'answered', input: ex.ok ? ex.input : null, usd: log.usd ?? null, priced, ms: log.ms ?? null, stopReason: log.stopReason ?? null, inputTokens: log.inputTokens ?? null, outputTokens: log.outputTokens ?? null };
  };

  const watches = {};
  const searches = {};
  const readings = {};
  const repeats = {};
  const contentOf = {};
  let exaState = null;
  const write = () => {
    const files = [
      ['inputs.json', { runName, fake, startIso, weeks, books: bookSummary, ideas, left, repeatKeys, planned: { requests: plannedRequests, calls: plannedCalls }, caps: { requests: CAP_REQUESTS, exaUsd: CAP_EXA_USD, calls: CAP_CALLS, modelUsd: CAP_MODEL_USD }, reads, grep: grep.files }],
      ['exchanges.json', { exa: exaState, searches }],
      ['calls.json', { watches, readings, repeats, model: { ...capped.state, log: undefined } }],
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

  // ── Step 1: what to watch for, one call per idea. The first alone. ──
  if (ideas.length === 0) { write(); die('no open book holds an open idea: nothing to do'); }
  const watchJob = (idea) => async () => {
    const r = await callModel(`W-${idea.id}`, watchRequest(idea), 'what_to_watch');
    watches[idea.id] = { ...r, check: r.input ? checkWatch(r.input, idea) : null };
  };
  await watchJob(ideas[0])();
  if (!watches[ideas[0].id].input) { write(); die(`the first model call came back without the tool: ${watches[ideas[0].id].outcome} ${watches[ideas[0].id].error ?? ''}. Nothing else is sent.`); }
  await pool(ideas.slice(1).map(watchJob), POOL);
  const themeOf = (idea) => watches[idea.id]?.check?.theme ?? '';
  const mindOf = (idea) => watches[idea.id]?.check?.mind ?? '';
  console.log(`step 1: ${Object.values(watches).filter((x) => x.input).length} of ${ideas.length} answered; model so far $${capped.state.spentUsd.toFixed(4)}`);

  // ── Step 2: the searches, through the product's client under the tap (installed for this step only). ──
  const plan = ideas.flatMap((idea) => weeks.flatMap((w) => searchesOf(idea, w, themeOf(idea))));
  if (plan.length > CAP_REQUESTS) { write(); die(`${plan.length} requests planned, over the cap`); }
  const withDecisions = decisionsBreaches(plan);
  if (withDecisions.length) { write(); die(`a body carries decisions: ${withDecisions.join(', ')}`); }
  const preHits = plan.filter((r) => leaks(JSON.stringify(r.body)).length > 0).map((r) => r.label);
  if (preHits.length) { write(); die(`the leak scan refuses ${preHits.length} bodies before any request: ${preHits.join(', ')}`); }
  const realFetch = globalThis.fetch;
  const tap = tappedFetch(fake ? fakeExa() : realFetch.bind(globalThis), { leaks, capRequests: CAP_REQUESTS, capUsd: CAP_EXA_USD });
  globalThis.fetch = tap.fetchTap;
  try {
    const { queryExa } = await import('../../../api/helpers/exaClient.js');
    const send = (r) => tap.als.run({ label: r.label }, () => queryExa(r.body, { timeoutMs: TIMEOUT_MS })).then(() => null, (err) => String(err?.message ?? err).slice(0, 200));
    const record = (r) => { searches[r.label] = { key: r.key, group: r.group, about: r.about, body: r.body, rec: tap.state.records.get(r.label) ?? null }; };
    const first = plan[0];
    await send(first);
    record(first);
    const p1 = parsedOf(searches[first.label].rec);
    if (!p1.ok || !Array.isArray(p1.results)) { write(); die(`the first search did not come back: outcome ${searches[first.label].rec?.outcome}, status ${searches[first.label].rec?.status}. Nothing else is sent.`); }
    if (p1.usd === null) { write(); die('the first search reported no cost: the dollar cap could not hold. Nothing else is sent.'); }
    console.log(`first search: ${p1.results.length} results, $${p1.usd}; projected ${plan.length} × $${p1.usd} = $${(plan.length * p1.usd).toFixed(3)} (cap $${CAP_EXA_USD})`);
    if (plan.length * p1.usd > CAP_EXA_USD) { write(); die('the projected Exa cost passes the cap. Nothing else is sent.'); }
    await pool(plan.slice(1).map((r) => async () => { await send(r); record(r); }), POOL);
  } finally {
    globalThis.fetch = realFetch;
  }
  exaState = { planned: plan.length, sent: tap.state.sent, refused: tap.state.refused, leakRefused: tap.state.leakRefused, failed: tap.state.failed, spentUsd: tap.state.spentUsd, unpriced: tap.state.unpriced };
  console.log(`step 2: sent ${exaState.sent}, failed ${exaState.failed}, refused ${exaState.refused + exaState.leakRefused}, Exa $${exaState.spentUsd.toFixed(4)}`);

  // ── Step 3: the desk reads each week; then the repeats. ──
  const readJob = (idea, w) => async () => {
    const key = `${idea.id}-W${w.week}`;
    const mine = plan.filter((r) => r.key === key).map((r) => { const p = parsedOf(searches[r.label]?.rec); return { group: r.group, about: r.about, results: p.ok ? p.results : null }; });
    const { shown, dropped } = shownOf(mine);
    if (shown.length === 0) { readings[key] = { outcome: 'no_results', input: null, shown, dropped }; return; }
    const content = readRequest(idea, mindOf(idea), w, mine, shown);
    contentOf[key] = { content, idea, shown, w };
    const r = await callModel(`R-${key}`, content, 'week_news');
    readings[key] = { ...r, shown, dropped, check: r.input ? checkReading(r.input, idea, shown, w) : null };
  };
  await pool(ideas.flatMap((idea) => weeks.map((w) => readJob(idea, w))), POOL);
  await pool(repeatKeys.map((key) => async () => {
    const c = contentOf[key];
    if (!c) { repeats[key] = { outcome: 'first_not_sent' }; return; }
    const r = await callModel(`RR-${key}`, c.content, 'week_news');
    repeats[key] = { ...r, shown: c.shown, check: r.input ? checkReading(r.input, c.idea, c.shown, c.w) : null };
  }), POOL);
  console.log(`step 3: model calls ${capped.state.calls}, refused ${capped.state.refused}, failed ${capped.state.failed}, model $${capped.state.spentUsd.toFixed(4)}`);

  // ── Written, then rendered. ──
  write();
  const out = render(runDir);
  console.log(JSON.stringify(out.bars));
  console.log(`reads: ${Object.entries(reads).map(([p, n]) => `${p} ×${n}`).join('; ')}`);
  console.log(`done → ${runDir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
