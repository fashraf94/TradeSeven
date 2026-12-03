// scripts/experiments/observation-first-paper-test/run.mjs
//
// The observation-first paper test — THE RUN.
//   Reads        production READ-ONLY, for one thing: the candidate list on L's close, as round 1 read it
//                (mandateUniverseSnapshots/{L}_close, then agentSources.js candidatesOf), through round 1's get-only
//                proxy (directions-paper-test/lib.mjs readOnlyDb). The founder's id is read from the local labels dump
//                for the leak scan only.
//   EODHD        bars.mjs (the store's own request function, the setup count's guards): SPY first and alone, its series
//                must end on L; then the eleven sector funds and the candidates. Cap 170, one attempt each.
//   Exa          the product's queryExa (api/helpers/exaClient.js, called, never edited) under the Exa trial's tap
//                (exa-decisions-trial/trial.mjs tappedFetch): 80 requests and 1 US dollar, one attempt each, round 1's
//                leak scan over every body (exa-decisions-trial/run.mjs leakScanOf). No body carries `decisions`.
//   Model        the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own transport (seamTransport with
//                callWithTimeout) and its own tool choice, behind round 1's capped caller: 100 calls and 5 US dollars.
//                The same leak scan runs over every model request before it goes.
//   Credentials  the main checkout's .env.local, parsed in place for this process only; keys confirmed by name only.
//   The window   (rule 10) a trading day after 5:05 pm Central, or any time on a day the market is closed.
//
// THE ORDER: the candidates; the bars (SPY alone first); the four dates' price readings; every search (the first alone:
// the run stops if it fails, reports no cost, or its cost times the plan passes the cap); one reading per company
// searched (the first alone); the sheets; the desk's calls (dated, tonight, empty, quiet, with a direction); the
// answers; counts.json and the readable file. Three at a time.
//
// --fake   the dry run: the candidate read is real; the bars, every search and every model call are canned.
//
// USAGE: node scripts/experiments/observation-first-paper-test/run.mjs [--run <name>] [--fake]

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { candidatesOf } from '../../../api/_utils/practiceField/agentSources.js';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { die, writeVerbGrep, readOnlyDb, costCapped, parseEnv, MAIN_ENV, LABELS_DUMP } from '../directions-paper-test/lib.mjs';
import { tappedFetch, TIMEOUT_MS as EXA_TIMEOUT_MS } from '../exa-decisions-trial/trial.mjs';
import { leakScanOf } from '../exa-decisions-trial/run.mjs';
import { parsedOf } from '../exa-decisions-trial/counts.mjs';
import { lastCompletedSessionAt } from '../setup-frequency/storeReplay.mjs';
import {
  SPY, SECTOR_FUNDS, calendarSessions, seriesOf, sheetInputsOf, newsWindowOf, searchBodyOf, shownOf, readingRequest, checkReading,
  sheetOf, emptySheetOf, quietSheetOf, companyNameOf, toolInputOf, KNOWN_SITES,
} from './sheet.mjs';
import { deskRequest, checkAnswer, DIRECTIONS } from './desk.mjs';
import { answerOf } from './answers.mjs';
import { fetchSeries, CAP_REQUESTS as CAP_BARS } from './bars.mjs';
import { countsOf } from './counts.mjs';
import { render } from './render.mjs';
import { CAP_EXA_REQUESTS, CAP_EXA_USD, CAP_CALLS, CAP_MODEL_USD, OFFSETS, HISTORY, runWindowOpen, fakePayloads, fakeExa, fakeModel } from './runtime.mjs';

export const HERE = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
const POOL = 3;

async function pool(jobs, n) {
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
}

function runFolder(run) {
  const rel = `scripts/output/observation-first-paper-test/${run}`;
  const probe = spawnSync('git', ['check-ignore', '-q', `${rel}/IDEAS_FOR_THE_FOUNDER.md`], { cwd: PROJECT_ROOT });
  if (probe.status !== 0) die(`${rel} is not ignored by git: nothing is written`);
  const dir = path.join(PROJECT_ROOT, rel);
  mkdirSync(dir, { recursive: true });
  return dir;
}

// ── The run ──────────────────────────────────────────────────────────────────────────────────────────────────────────

async function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const argv = process.argv;
  const fake = argv.includes('--fake');
  if (!fake && !runWindowOpen()) die('outside the run window (rule 10): a trading day from 5:05 pm Central, or a day the market is closed');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `${fake ? 'dry' : 'run'}-${new Date().toISOString().replace(/[-:.]/g, '').slice(0, 13)}`;
  const startIso = new Date().toISOString();
  const runDir = runFolder(runName);

  // ── Credentials, by name only. ──
  const env = parseEnv(MAIN_ENV);
  for (const k of ['FIREBASE_ADMIN_CREDENTIALS', 'EODHD_API_KEY', 'EXA_API_KEY', 'CLAUDE_API_KEY']) console.log(`env ${k}: ${env[k] ? 'present' : 'ABSENT'} (value not printed)`);
  if (!env.FIREBASE_ADMIN_CREDENTIALS || (!fake && (!env.EODHD_API_KEY || !env.EXA_API_KEY || !env.CLAUDE_API_KEY))) die('a credential is missing');
  if (!fake) { process.env.CLAUDE_API_KEY = env.CLAUDE_API_KEY; process.env.EODHD_API_KEY = env.EODHD_API_KEY; }
  process.env.EXA_API_KEY = fake ? 'dry-run-placeholder' : env.EXA_API_KEY;

  // ── L, the dates and the candidates (§2). ──
  const last = lastCompletedSessionAt(Date.now());
  if (!last.ok) die('the calendar cannot name the last completed session');
  const L = last.session;
  const sessions = calendarSessions(L, OFFSETS.D1 + HISTORY + 1);
  if (!sessions) die('the calendar runs out before the history needed');
  const dates = Object.fromEntries(Object.entries(OFFSETS).map(([k, n]) => [k, sessions[sessions.length - 1 - n]]));
  const d1Index = sessions.indexOf(dates.D1);
  console.log(`L ${L}; D1 ${dates.D1}, D2 ${dates.D2}, D3 ${dates.D3}, D4 ${dates.D4}; ${sessions.length} sessions from ${sessions[0]}`);
  const dump = JSON.parse(readFileSync(LABELS_DUMP, 'utf8'));
  const founderUid = (dump.battles || []).find((b) => b.acct === 'founder')?.doc?.ownerId;
  if (typeof founderUid !== 'string') die('the labels dump names no founder');
  const { initializeApp, getApps, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (getApps().length === 0) initializeApp({ credential: cert(JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS)) });
  const reads = {};
  const ro = readOnlyDb(getFirestore(), reads);
  const snapDoc = await ro.collection('mandateUniverseSnapshots').doc(`${L}_close`).get();
  if (!snapDoc.exists) die(`no close snapshot for ${L}`);
  const candidates = candidatesOf(snapDoc.data(), new Set(), { session: L }).map((c) => ({ symbol: c.symbol, sector: c.sector }));
  if (candidates.length === 0) die('the close snapshot lists no candidate');
  const noSector = candidates.filter((c) => c.sector === null).length;
  console.log(`candidates ${candidates.length} (${noSector} with no sector)`);
  const leaks = leakScanOf([founderUid]);

  // ── The plan, checked against every cap before anything is sent. ──
  const others = [...SECTOR_FUNDS.map((s) => s.fund), ...candidates.map((c) => c.symbol)].filter((s, i, a) => s !== SPY && a.indexOf(s) === i);
  const plannedBars = 1 + others.length;
  const plannedSearches = 4 * 16;
  const plannedCalls = 4 * 16 + 6 + 1 + 3 + 3 + DIRECTIONS.length;
  console.log(`planned: ${plannedBars} bar requests (cap ${CAP_BARS}), at most ${plannedSearches} searches (cap ${CAP_EXA_REQUESTS}), at most ${plannedCalls} model calls (cap ${CAP_CALLS})`);
  if (plannedBars > CAP_BARS || plannedSearches > CAP_EXA_REQUESTS || plannedCalls > CAP_CALLS) die('the plan is over a cap: nothing is sent');

  // ── The bars: SPY alone first, then the rest (rule 4). ──
  const from = sessions[0];
  let payloads;
  let barsState;
  if (fake) {
    payloads = fakePayloads([SPY, ...others], sessions, d1Index, candidates[3]?.symbol);
    barsState = { fake: true, made: 0 };
  } else {
    const first = await fetchSeries({ symbols: [SPY], from, to: L, dir: runDir });
    if (!first.payloads[SPY]) die('the SPY request failed: nothing else is sent');
    const spyLast = seriesOf(first.payloads[SPY]).last;
    if (spyLast !== L) die(`SPY's series ends on ${spyLast}, not on L (${L}): nothing else is sent`);
    const rest = await fetchSeries({ symbols: others, from, to: L, dir: runDir });
    payloads = { ...first.payloads, ...rest.payloads };
    barsState = { made: rest.made, failed: [...first.failed, ...rest.failed], stoppedForHours: rest.stoppedForHours };
    if (rest.stoppedForHours) die('a session opened during the fetch');
  }
  const prices = { sessions, close: {} };
  const seriesNotes = {};
  for (const [sym, payload] of Object.entries(payloads)) {
    const s = seriesOf(payload);
    prices.close[sym] = s.close;
    seriesNotes[sym] = { dropped: s.dropped, duplicates: s.duplicates, first: s.first, last: s.last, missing: sessions.filter((d) => !Object.hasOwn(s.close, d)).length };
  }
  const spyNote = seriesNotes[SPY];
  if (!spyNote || spyNote.last !== L || spyNote.missing > 0) die(`SPY's series does not cover the calendar: ${JSON.stringify(spyNote)}`);
  console.log(`bars: ${Object.keys(payloads).length} series; ${Object.values(seriesNotes).filter((n) => n.missing > 0).length} with a missing session`);

  // ── The price readings, per date (rule 12: each on prices cut to the date). ──
  const inputs = Object.fromEntries(Object.entries(dates).map(([k, d]) => [k, sheetInputsOf(prices, d, candidates)]));

  // ── The searches. ──
  const windows = Object.fromEntries(Object.entries(dates).map(([k, d]) => [k, newsWindowOf(d)]));
  const plan = [];
  for (const k of ['D1', 'D2', 'D3', 'D4']) {
    inputs[k].events.picks.forEach((pick, j) => plan.push({ label: `S-${k}-${String(j + 1).padStart(2, '0')}`, key: k, pick, name: companyNameOf(pick.symbol), body: searchBodyOf(companyNameOf(pick.symbol), windows[k]) }));
  }
  if (plan.length > CAP_EXA_REQUESTS) die(`${plan.length} searches planned, over the cap`);
  if (plan.some((r) => Object.hasOwn(r.body, 'decisions'))) die('a body carries decisions');
  const preHits = plan.filter((r) => leaks(JSON.stringify(r.body)).length > 0).map((r) => r.label);
  if (preHits.length) die(`the leak scan refuses ${preHits.length} bodies before any request: ${preHits.join(', ')}`);
  const records = {};
  const realFetch = globalThis.fetch;
  const tap = tappedFetch(fake ? fakeExa() : realFetch.bind(globalThis), { leaks, capRequests: CAP_EXA_REQUESTS, capUsd: CAP_EXA_USD });
  globalThis.fetch = tap.fetchTap;
  try {
    const { queryExa } = await import('../../../api/helpers/exaClient.js');
    const send = (r) => tap.als.run({ label: r.label }, () => queryExa(r.body, { timeoutMs: EXA_TIMEOUT_MS })).then(() => null, () => null).then(() => { records[r.label] = tap.state.records.get(r.label) ?? null; });
    await send(plan[0]);
    const p1 = parsedOf(records[plan[0].label]);
    if (!p1.ok) die(`the first search did not come back: ${records[plan[0].label]?.outcome}. Nothing else is sent.`);
    if (p1.usd === null) die('the first search reported no cost: the dollar cap could not hold. Nothing else is sent.');
    console.log(`first search: ${p1.results.length} results, $${p1.usd}; projected ${plan.length} × $${p1.usd} = $${(plan.length * p1.usd).toFixed(3)} (cap $${CAP_EXA_USD})`);
    if (plan.length * p1.usd > CAP_EXA_USD) die('the projected Exa cost passes the cap. Nothing else is sent.');
    await pool(plan.slice(1).map((r) => () => send(r)), POOL);
  } finally {
    globalThis.fetch = realFetch;
  }
  const exaState = { planned: plan.length, sent: tap.state.sent, refused: tap.state.refused, leakRefused: tap.state.leakRefused, failed: tap.state.failed, spentUsd: tap.state.spentUsd, unpriced: tap.state.unpriced };
  console.log(`searches: sent ${exaState.sent}, failed ${exaState.failed}, refused ${exaState.refused + exaState.leakRefused}, Exa $${exaState.spentUsd.toFixed(4)}`);

  // ── The model, capped; the readings. ──
  const transport = fake ? fakeModel() : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport, { capCalls: CAP_CALLS, capUsd: CAP_MODEL_USD });
  const callModel = async (label, content, toolName) => {
    if (leaks(JSON.stringify(content)).length > 0) return { label, outcome: 'refused_by_id_scan', input: null, usd: 0, priced: false, ms: 0 };
    const out = await capped.call(label, content);
    const log = capped.state.log.filter((l) => l.label === label).at(-1) ?? {};
    if (out.refused) return { label, outcome: 'refused_by_cap', input: null, usd: 0, priced: false, ms: 0 };
    // Priced only when the reply carried usage; otherwise the cap booked its worst case, a reservation (refuter N-1).
    const priced = Number.isFinite(log.inputTokens) && Number.isFinite(log.usd);
    if (out.error) return { label, outcome: 'transport_error', input: null, usd: log.usd ?? null, priced, ms: log.ms ?? null, error: log.error ?? 'error' };
    const ex = toolInputOf(out.response, toolName);
    return { label, outcome: ex.ok ? 'answered' : 'no_tool', input: ex.ok ? ex.input : null, usd: log.usd ?? null, priced, ms: log.ms ?? null, stopReason: log.stopReason ?? null, inputTokens: log.inputTokens ?? null, outputTokens: log.outputTokens ?? null };
  };
  const searched = { D1: [], D2: [], D3: [], D4: [] };
  const readJob = (r) => async () => {
    const rec = records[r.label];
    const p = parsedOf(rec);
    const sh = p.ok ? shownOf(p.results, windows[r.key], r.name) : { shown: [], noDate: 0, outside: 0, returned: 0 };
    const row = { label: r.label, pick: r.pick, name: r.name, search: { outcome: rec?.outcome ?? 'not_sent', usd: rec?.usd ?? null, priced: p.ok && p.usd !== null, ms: rec?.ms ?? null, returned: sh.returned, noDate: sh.noDate, outside: sh.outside, shown: sh.shown.length }, shown: sh.shown, reading: null };
    if (p.ok && sh.shown.length > 0) {
      const res = await callModel(`R-${r.label.slice(2)}`, readingRequest(r.pick, windows[r.key], sh.shown), 'company_event');
      row.reading = { ...res, check: res.input ? checkReading(res.input, sh.shown, windows[r.key], r.name) : null };
    }
    searched[r.key].push(row);
  };
  await readJob(plan[0])();
  const firstReading = searched[plan[0].key][0].reading;
  if (firstReading && firstReading.outcome !== 'answered') die(`the first reading came back without the tool: ${firstReading.outcome} ${firstReading.error ?? ''}. Nothing else is sent.`);
  await pool(plan.slice(1).map(readJob), POOL);
  for (const k of Object.keys(searched)) searched[k].sort((a, b) => (a.label < b.label ? -1 : 1));
  console.log(`readings: model calls ${capped.state.calls}, $${capped.state.spentUsd.toFixed(4)}`);

  // ── The sheets. ──
  const sheets = {};
  for (const k of ['D1', 'D2', 'D3', 'D4']) sheets[k] = sheetOf(inputs[k], searched[k].filter((row) => row.reading?.check?.pass).map((row) => ({ pick: row.pick, check: row.reading.check })));
  sheets.empty = emptySheetOf(dates.D3);
  sheets.quiet = quietSheetOf(inputs.D3);

  // ── The desk's calls (§5) and the answers (§6). ──
  const jobs = [];
  for (const rep of [1, 2]) for (const k of ['D1', 'D2', 'D3']) jobs.push({ run: 'dated', sheet: k, rep });
  jobs.push({ run: 'tonight', sheet: 'D4', rep: 1 });
  for (const rep of [1, 2, 3]) jobs.push({ run: 'empty', sheet: 'empty', rep });
  for (const rep of [1, 2, 3]) jobs.push({ run: 'quiet', sheet: 'quiet', rep });
  for (const d of DIRECTIONS) jobs.push({ run: 'direction', sheet: 'D3', rep: 1, direction: d.n, directionText: d.text });
  const calls = [];
  await pool(jobs.map((j, order) => async () => {
    const sheet = sheets[j.sheet];
    const label = `K-${j.run}-${j.sheet}-${j.direction ? `d${j.direction}` : `r${j.rep}`}`;
    const content = deskRequest(sheet, candidates, j.directionText ?? null);
    const res = await callModel(label, content, 'ideas_from_sheet');
    const call = { ...j, order, label, ...res, check: null, answers: null };
    if (res.input) {
      const ch = checkAnswer(res.input, sheet, candidates, { direction: Boolean(j.direction) });
      call.answers = ch.ideas.map((x) => (x.pass && sheet.date !== dates.D4 ? answerOf(x.idea, x, prices, sheet.date, candidates) : null));
      call.check = { ...ch, ideas: ch.ideas.map(({ observation, ...x }) => ({ ...x, observationKind: observation?.kind ?? null, observationId: observation?.id ?? null })) };
    }
    calls.push(call);
  }), POOL);
  calls.sort((a, b) => a.order - b.order);
  console.log(`desk: ${calls.length} calls; model calls ${capped.state.calls}, refused ${capped.state.refused}, failed ${capped.state.failed}, $${capped.state.spentUsd.toFixed(4)}`);

  // ── Written, counted, rendered. ──
  const results = {
    runName, fake, startIso, endIso: new Date().toISOString(), L, dates, sessions, candidates, noSector, knownSites: KNOWN_SITES,
    inputs, windows, searched, sheets, calls, directions: DIRECTIONS,
    cost: { model: { ...capped.state, log: undefined }, exa: exaState, eodhd: barsState }, series: seriesNotes, reads, grep: grep.files,
  };
  const text = `${JSON.stringify(results, null, 1)}\n`;
  for (const k of ['EXA_API_KEY', 'CLAUDE_API_KEY', 'EODHD_API_KEY']) if (env[k] && env[k].length >= 8 && text.includes(env[k])) die(`results.json would carry ${k}: nothing written`);
  if (text.includes(founderUid)) die('results.json would carry an account id: nothing written');
  writeFileSync(path.join(runDir, 'results.json'), text);
  writeFileSync(path.join(runDir, 'model-log.json'), `${JSON.stringify(capped.state.log, null, 1)}\n`);
  const counts = countsOf(results);
  writeFileSync(path.join(runDir, 'counts.json'), `${JSON.stringify(counts, null, 1)}\n`);
  const file = render(results, counts, runDir);
  console.log(JSON.stringify(counts.bars.map((b) => `${b.n} ${b.met ? 'met' : 'NOT met'}: ${b.count}`)));
  console.log(`reads: ${Object.entries(reads).map(([p, n]) => `${p} ×${n}`).join('; ')}`);
  console.log(`done → ${file}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
