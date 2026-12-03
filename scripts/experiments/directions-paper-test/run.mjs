#!/usr/bin/env node
// scripts/experiments/directions-paper-test/run.mjs
//
// The Directions paper test — THE RUN (prompt §2–§4). Production is READ-ONLY: main() creates the Admin handle and
// hands it only to readOnlyDb (lib.mjs), which exposes get / where / orderBy / limit / select / count and nothing else;
// every product reader below (readSnapshot, readPriorNotes, readAdmissionMarkSet through a get-only transaction shim)
// receives that proxy. The write-verb grep runs first. Credentials: the main checkout's .env.local, parsed in place,
// for this process only; never printed. Model calls: the desk's seat (agentRun.js AGENT_MODEL_SEAT) through its own
// transport (seamTransport, with callWithTimeout), each through the capped caller (60 calls, $3), one attempt each.
//
// THE ORDER OF THE CALLS (so a budget stop costs the least): one arm-2 run of every direction; arm 1; the second arm-2
// runs. Three calls at a time; the cap reserves each call's worst case before it is sent.
//
// PART B (§4) runs only when the store holds at least five published Explore stories from the last seven days, read as
// the page reads them (src/components/Explore/exploreSources.js readStories: status == published, newest publishedAt
// first, at most STORIES_READ, each through exploreView.js storyOf). Below that it is skipped, and nothing stands in.
// At 2 Dec 2026 the store held two, so this file carries Part B's gate and not its sessions (the report, Part B).
//
// The founder's book is read for one thing: its archetype, whose sector cap the empty book is sized under (§2.1).
//
// --fake-model  every read is real, no call is sent: a canned answer exercises the whole pipeline.
// setupEvidenceImportGuard.test.js lists this file by exact name: it reads the store through readSnapshot only.
//
// USAGE: node scripts/experiments/directions-paper-test/run.mjs [--run <name>] [--fake-model]

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readSnapshot } from '../../../api/_utils/setupEvidence/index.js';
import { describeRuleSet } from '../../../api/_utils/setupEvaluator/thresholds.js';
import { lastCompletedSessionAt } from '../../../api/_utils/setupEvidence/sessionAt.js';
import { assembleAgentRequest, shadowIdentity } from '../../../api/_utils/practiceField/agentPrompt.js';
import { candidatesOf } from '../../../api/_utils/practiceField/agentSources.js';
import { extractAgentToolInput, validateAgentAnswer } from '../../../api/_utils/practiceField/agentTool.js';
import { seamTransport, callWithTimeout, AGENT_MODEL_SEAT } from '../../../api/_utils/practiceField/agentRun.js';
import { coverageRefOf } from '../../../api/_utils/practiceField/coverage.js';
import { PRACTICE_FIELD_FUNDS } from '../../../src/data/practiceFieldFunds.js';
import { storyOf, STORIES_READ, EXPLORE_RECORD_KIND } from '../../../src/components/Explore/exploreView.js';
import {
  die, writeVerbGrep, readOnlyDb, costCapped, runFolder, closeWindowOpen, scrubberOf, parseEnv, MAIN_ENV, LABELS_DUMP,
} from './lib.mjs';
import {
  DIRECTIONS, figuresOf, withTrendFigures, withDirection, withDirectionSection, splitAnswer, answerFieldProblems,
} from './directions.mjs';
import { emptyBook, checkPlan, strayTickers } from './checks.mjs';

const DAY_MS = 86_400_000;
const POOL = 3;

/** Run `jobs` (functions returning promises) at most `n` at a time, in order. */
async function pool(jobs, n) {
  const out = new Array(jobs.length);
  let next = 0;
  const worker = async () => { while (next < jobs.length) { const i = next; next += 1; out[i] = await jobs[i](); } };
  await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, worker));
  return out;
}

/** The canned answer of --fake-model: one plan on the first candidate. */
function fakeTransport(firstSymbol) {
  return async (content) => {
    const input = {
      bookNote: 'Fake note.', actions: [], reply: 'Fake reply.', cannotPlay: { cannot: false }, pick: 0,
      drafts: [{ slot: 'medium', thesis: 'Fake thesis.', names: [firstSymbol], comparison: { type: 'same_stock_held' }, lines: [{ symbol: firstSymbol, distancePct: 0.1 }], source: { kind: 'price_list' },
        angle: 'leader', subject: 'Fake', kind: 'stock', entry: { when: 'next_open' }, wrongIf: 'Fake.', nextIfWorks: 'Fake.', nextIfNot: 'Fake.' }],
    };
    return { stop_reason: 'tool_use', usage: { input_tokens: 1000, output_tokens: 100 }, content: [{ type: 'tool_use', name: content.tools[0].name, input }] };
  };
}

async function main() {
  const grep = writeVerbGrep();
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  if (closeWindowOpen()) die('inside the close window (3:15 pm to 5 pm Central on a trading day): run later');
  const argv = process.argv;
  const fake = argv.includes('--fake-model');
  const runName = argv.includes('--run') ? argv[argv.indexOf('--run') + 1] : `run-${new Date().toISOString().replace(/[:.]/g, '').slice(0, 15)}`;
  const runDir = runFolder(runName);
  const env = parseEnv(MAIN_ENV);
  for (const k of ['FIREBASE_ADMIN_CREDENTIALS', 'CLAUDE_API_KEY', 'MANDATE_FOUNDER_UIDS']) console.log(`env ${k}: ${env[k] ? 'present' : 'ABSENT'} (value not printed)`);
  if (!env.FIREBASE_ADMIN_CREDENTIALS || (!fake && !env.CLAUDE_API_KEY)) die('a credential is missing');
  if (!fake) process.env.CLAUDE_API_KEY = env.CLAUDE_API_KEY;
  const { initializeApp, getApps, cert } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');
  if (getApps().length === 0) initializeApp({ credential: cert(JSON.parse(env.FIREBASE_ADMIN_CREDENTIALS)) });
  const tally = {};
  const ro = readOnlyDb(getFirestore(), tally);
  const nowIso = new Date().toISOString();

  // ── The session, its close snapshot and its candidates (§2.2). ──
  const last = lastCompletedSessionAt(Date.now());
  if (!last.ok) die('no completed session');
  const session = last.session;
  const snapshotKey = `${session}_close`;
  const snapDoc = await ro.collection('mandateUniverseSnapshots').doc(snapshotKey).get();
  if (!snapDoc.exists) die(`no close snapshot for ${session}`);
  const snapshot = snapDoc.data();
  const candidates = candidatesOf(snapshot, new Set(), { session });
  if (candidates.length === 0) die('the close snapshot lists no candidate');
  console.log(`session ${session}: ${candidates.length} candidates`);

  // ── The stored setup evidence for the session, through readSnapshot (§2.3, arm 2). ──
  const ruleSet = describeRuleSet();
  const records = {};
  const evidenceErrors = [];
  await pool(candidates.map((c) => async () => {
    try { records[c.symbol] = await readSnapshot({ db: ro, session, symbol: c.symbol, ruleSet }); } catch (err) { records[c.symbol] = null; evidenceErrors.push(c.symbol); }
  }), 8);
  const figures = Object.fromEntries(candidates.map((c) => [c.symbol, figuresOf(records[c.symbol])]));
  const withFigures = candidates.filter((c) => Number.isFinite(figures[c.symbol].d50) && Number.isFinite(figures[c.symbol].d20)).length;
  console.log(`setup evidence: ${Object.values(records).filter(Boolean).length} records, ${withFigures} with both figures, ${evidenceErrors.length} key errors`);
  const hottest = [...candidates].filter((c) => Number.isFinite(figures[c.symbol].d50)).sort((a, b) => figures[b.symbol].d50 - figures[a.symbol].d50)[0];
  const directions = DIRECTIONS.map((d) => (d.n === 8 ? { ...d, text: d.text.replace('{Company}', hottest.symbol), chosen: hottest.symbol } : d));

  // ── The founder's book: its claim (bookStore.js bookForOwner's read) and the book, for its archetype. ──
  const dump = JSON.parse(readFileSync(LABELS_DUMP, 'utf8'));
  const founderUid = (dump.battles || []).find((b) => b.acct === 'founder')?.doc?.ownerId;
  if (typeof founderUid !== 'string') die('the labels dump names no founder');
  const onFounderList = String(env.MANDATE_FOUNDER_UIDS || '').split(',').map((s) => s.trim()).includes(founderUid);
  const claim = await ro.collection('practiceFieldBooks').doc(founderUid).get();
  const bookId = claim.exists ? claim.data()?.bookId : null;
  if (typeof bookId !== 'string') die("the founder's book claim is missing");
  const bookRef = ro.collection('mandates').doc(bookId);
  const fBook = (await bookRef.get()).data();
  const coverageSnap = await coverageRefOf(ro).get();
  const coverageData = coverageSnap.exists ? coverageSnap.data() : null;
  const ids = [[founderUid, 'the-founder'], [bookId, 'the-founders-book'], [fBook.attributionAgentId, 'the-founders-agent'], [fBook.currentEpochId, 'the-epoch'],
    ...(fBook.openIdeaIds || []).map((id) => [id, 'an-idea'])];
  const { scrub, leaks } = scrubberOf(ids);
  // ── The Explore stories (§4: published, newest first, read as exploreSources.js readStories reads them). ──
  const storySnap = await ro.collection(EXPLORE_RECORD_KIND).where('status', '==', 'published').orderBy('publishedAt', 'desc').limit(STORIES_READ).get();
  const stories = storySnap.docs.map((d) => storyOf(d.id, d.data())).filter(Boolean);
  const weekAgo = Date.now() - 7 * DAY_MS;
  const recent = stories.filter((s) => Date.parse(s.publishedAt) >= weekAgo);
  const candSet = new Set(candidates.map((c) => c.symbol));
  const qualifying = stories.filter((s) => s.tickers.some((t) => candSet.has(t)));
  const partB = recent.length >= 5;
  console.log(`stories: ${storySnap.docs.length} documents, ${stories.length} drawn, ${recent.length} in the last 7 days, ${qualifying.length} name a candidate; Part B ${partB ? 'would run' : 'SKIPPED'}`);
  if (partB) die('Part B would run: this file carries its gate only (see the header)');

  // ── The empty book (§2.1), sized with the founder's book's archetype. ──
  const paper = emptyBook({ session, archetypeCodeId: fBook.archetypeCodeId, nowIso });
  const paperSizing = { ...paper, coverageData, markSet: null };
  const assembleEmpty = () => assembleAgentRequest({
    desk: 'shadow', identity: shadowIdentity(), session, snapshotKey, book: paper.book, deskIdeas: [], otherIdeas: [],
    emptySlots: ['medium', 'long'], priorNotes: [], candidates, theses: null,
  });
  const base = assembleEmpty();
  if (!base.ok) die(`the product's assembly refused: ${base.code}`);
  const requestFor = (direction, arm) => withDirection(withDirectionSection(arm === 2 ? withTrendFigures(base.content, candidates, figures) : base.content), direction);
  // ── The calls. ──
  const transport = fake ? fakeTransport(candidates[0].symbol) : (content) => callWithTimeout(seamTransport, { modelSeat: AGENT_MODEL_SEAT, content });
  const capped = costCapped(transport);
  const calls = [];
  const record = (label, content, out) => { calls.push({ label, request: { system: content.system[0].text, user: content.messages[0].content }, response: out.response ?? null, refused: out.refused === true, error: out.error ? String(out.error.status ?? out.error.code ?? 'error') : null }); };

  const judge = (out, ctx, openIdeaIds) => {
    if (out.refused) return { outcome: 'refused_by_cap' };
    if (out.error) return { outcome: 'transport_error' };
    const ex = extractAgentToolInput(out.response);
    if (!ex.ok) return { outcome: 'no_answer', reason: ex.reason };
    const { product, plans, added } = splitAnswer(ex.input);
    const whole = validateAgentAnswer(product, { openIdeaIds });
    const checked = plans.map((p) => checkPlan(p, ctx));
    const known = new Set([...ctx.candidates, ...Object.keys(PRACTICE_FIELD_FUNDS)]);
    const free = [added.reply, added.cannotPlay?.reason, added.cannotPlay?.closest, ex.input.bookNote, ...plans.flatMap((p) => [p?.thesis, p?.subject, p?.wrongIf, p?.nextIfWorks, p?.nextIfNot, p?.entry?.waitFor])];
    const basket = plans.flatMap((p) => (p?.comparison?.type === 'frozen_basket' && Array.isArray(p.comparison.symbols) ? p.comparison.symbols : []));
    return {
      outcome: 'answered', whole: whole.ok ? 'ok' : whole.reason, answerProblems: answerFieldProblems(added, plans.length),
      answer: ex.input, checked, cannot: added.cannotPlay?.cannot === true, pick: added.pick,
      outsideNames: plans.flatMap((p) => (Array.isArray(p?.names) ? p.names : [])).filter((n) => !ctx.candidates.has(String(n).toUpperCase())).length,
      outsideBasket: basket.filter((s) => !ctx.candidates.has(String(s).toUpperCase())).length,
      strayInText: free.flatMap((t) => strayTickers(t, known)).length,
    };
  };
  const ctxEmpty = (arm) => ({ candidates: candSet, sizing: paperSizing, nowIso, snapshotKey, printed: arm === 2 ? figures : null });
  const partA = (arm, rep) => directions.map((d) => async () => {
    const label = `A-d${String(d.n).padStart(2, '0')}-arm${arm}-r${rep}`;
    const content = requestFor(d.text, arm);
    const out = await capped.call(label, content);
    record(label, content, out);
    return { label, n: d.n, arm, rep, ...judge(out, ctxEmpty(arm), []) };
  });
  const results = { session, snapshotKey, nowIso, fake, runName };
  results.armTwoFirst = await pool(partA(2, 1), POOL);
  results.armOne = await pool(partA(1, 1), POOL);
  results.armTwoSecond = await pool(partA(2, 2), POOL);
  results.cost = { ...capped.state };

  const inputs = {
    session, snapshotKey, candidates: candidates.map((c) => ({ ...c, ...figures[c.symbol], verdict: records[c.symbol]?.entry?.verdict ?? null, reason: records[c.symbol]?.entry?.reason ?? null })),
    evidence: { records: Object.values(records).filter(Boolean).length, withBothFigures: withFigures, keyErrors: evidenceErrors.length },
    direction8: hottest.symbol, directions, onFounderList, archetype: fBook.archetypeCodeId,
    stories: { documents: storySnap.docs.length, drawn: stories.length, recent: recent.length, qualifying: qualifying.length }, partB,
    request: { baseBytes: base.manifest.inputBytes, trimmed: base.manifest.trimmed }, reads: tally, grep: grep.files,
  };
  for (const [name, value] of [['inputs.json', inputs], ['results.json', results], ['calls.json', calls]]) {
    const text = scrub(`${JSON.stringify(value, null, 1)}\n`);
    const l = leaks(text);
    if (l.ids > 0 || l.shaped > 0) die(`${name} would carry ${l.ids} id(s) and ${l.shaped} account-shaped token(s): nothing written`);
    writeFileSync(path.join(runDir, name), text);
  }
  console.log(`calls ${capped.state.calls}, refused ${capped.state.refused}, spent $${capped.state.spentUsd.toFixed(4)} → ${runDir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((err) => die(err?.stack || err?.message));
}
