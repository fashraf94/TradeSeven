// scripts/experiments/agent-evals/e2-research-exam/run.mjs
//
// E2 — THE RUN (prompt §8 steps 2 and 4): every investigation, one at a time, run 1 for all 24 then run 2; then the code
// counts and the blind packet. Called from e2.eval.mjs (the module mocks live there) with the route's modules.
//
//   dry   the fake model and the fake search (seams.mjs); the network guard refuses every host; no key is read.
//   real  the route's own model client and Exa client; the guard lets api.anthropic.com and api.exa.ai through and
//         nothing else; the two keys are read by name from the main checkout's .env.local; the window, the other runs'
//         locks and the bench's lock are checked before every investigation; this run's own lock is held while it sends.
//
// Resumable: each investigation's record is written when it ends (records/<case>-r<run>.json) and skipped when found. One
// that was under way when the process stopped leaves a `.partial.json` and stops the next invocation (never re-sent
// without the founder's word). The caps' ledger is kept in ledger.json across invocations.

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { ACTION_WORST, AGENT_DOC, AGENT_ID, CAPS, CASES, OUTPUT_ROOT, SCRIPT_MODES, PLAYER_UID } from './definitions.mjs';
import { seam, makeLedger, installFetchGuard, fakeModel, fakeSearch, MODEL_HOST, SEARCH_HOST } from './seams.mjs';
import { windowAt, investigationWindow, otherLocks, benchLock, benchDirOf, takeOwnLock, loadKeys, envFileOf, clearFirestoreEnv } from './runtime.mjs';
import { runInvestigation } from './harness.mjs';
import { factsOf, readingsOf, costOf, investigationIdOf } from './counts.mjs';
import { blindPacketOf, countsMarkdown, quotedOf } from './report.mjs';

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** The documents every investigation's fresh store starts with: the player's agent and the game list's names. */
export function seedDocs() {
  return {
    [`agents/${AGENT_ID}`]: { ...AGENT_DOC },
    ...Object.fromEntries(Object.entries(GAME_COMPANY_NAMES).map(([s, name]) => [`peerRankings/${s}`, { ticker: s, name }])),
  };
}

/** The worst case of the whole plan (prompt §8 step 3), from the caps' per-action reservations. */
export function planOf(nCases = CASES.length, runs = 2) {
  const investigations = nCases * runs;
  const turns = investigations * 4; // the question and three steps
  const searchesMax = investigations * 3;
  const callsNoRetry = turns;
  const callsAllRetried = turns * 2;
  const usdOneAnswerEach = investigations * (ACTION_WORST.question.usd + 3 * ACTION_WORST.step.usd);
  return { investigations, turns, callsNoRetry, callsAllRetried, searchesMax, usdOneAnswerEach: Math.round(usdOneAnswerEach * 100) / 100, caps: CAPS };
}

/**
 * Run the exam. `deps`: { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags }. `opts`:
 * { mode: 'dry'|'real', script: 'letter'|'follow', outName, runs: [1,2], caseIds?: string[], caps?, waitMinutes?, log? }.
 */
export async function runExam(deps, opts) {
  const { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags } = deps;
  const { mode, script, outName, runs = [1, 2], caseIds = null, caps = CAPS, waitMinutes = 120, log = console.log, idOf = randomUUID } = opts;
  if (!['dry', 'real'].includes(mode)) throw new Error(`e2: mode must be dry or real, not ${mode}`);
  if (!SCRIPT_MODES.includes(script)) throw new Error(`e2: script must be one of ${SCRIPT_MODES.join(', ')}, not ${script}`);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(outName ?? '')) throw new Error('e2: outName must be lowercase letters, digits and dashes');
  const dir = path.join(OUTPUT_ROOT, outName);
  for (const d of ['records', 'requests']) mkdirSync(path.join(dir, d), { recursive: true });
  const cases = CASES.filter((c) => !caseIds || caseIds.includes(c.id));

  const modes = {
    SHARED_RESEARCH_MODE: flags.SHARED_RESEARCH_MODE, SHARED_RESEARCH_BUILDER_MODE: flags.SHARED_RESEARCH_BUILDER_MODE,
    SHARED_RESEARCH_QUESTIONS_MODE: flags.SHARED_RESEARCH_QUESTIONS_MODE, SHARED_RESEARCH_UNIVERSE_MODE: flags.SHARED_RESEARCH_UNIVERSE_MODE,
    models: modelTurn.MODELS, pricesAsOf: modelTurn.PRICES_AS_OF, player: PLAYER_UID, script, mode,
  };
  writeFileSync(path.join(dir, 'modes.json'), json(modes));
  log(`[e2] ${mode} run "${outName}", script ${script}: ${cases.length} cases x runs ${runs.join(',')}`);
  log(`[e2] modes: ${Object.entries(modes).filter(([k]) => k.startsWith('SHARED')).map(([k, v]) => `${k}=${v}`).join(' ')}`);

  seam.pricing = { costUsd: modelTurn.costUsd, MODEL_PRICES: modelTurn.MODEL_PRICES };
  let keyStatus = null;
  let cleared = [];
  if (mode === 'real') {
    keyStatus = loadKeys(readFileSync(envFileOf(), 'utf8'));
    cleared = clearFirestoreEnv();
    log(`[e2] keys: ${Object.entries(keyStatus).map(([k, v]) => `${k} ${v}`).join(', ')}; Firestore variables cleared for this process: ${cleared.length ? cleared.join(', ') : 'none set'}`);
    if (Object.values(keyStatus).some((v) => v !== 'present')) throw new Error('e2: a key is missing; nothing sent');
  }
  const guard = installFetchGuard(mode === 'real' ? [MODEL_HOST, SEARCH_HOST] : []);
  seam.transport = mode === 'real' ? 'real' : fakeModel();
  seam.searchTransport = mode === 'real' ? 'real' : fakeSearch();
  const ledgerFile = path.join(dir, 'ledger.json');
  const prior = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : null;
  const ledger = makeLedger(caps, prior, (state) => writeFileSync(ledgerFile, json(state)));
  seam.ledger = ledger;
  seam.canSend = mode === 'real' ? () => windowAt().open : () => true;

  const recordFile = (id) => path.join(dir, 'records', `${id}.json`);
  const partialFile = (id) => path.join(dir, 'records', `${id}.partial.json`);
  const partials = readdirSync(path.join(dir, 'records')).filter((f) => f.endsWith('.partial.json'));
  if (partials.length) throw new Error(`e2: an investigation was under way when a run stopped (${partials.join(', ')}); nothing sent — the founder decides`);

  const canAct = (kind) => {
    if (mode === 'real' && !windowAt().open) return 'window';
    return ledger.room(ACTION_WORST[kind]);
  };
  let own = null;
  const stopped = [];
  try {
    for (const run of runs) {
      for (const c of cases) {
        const id = investigationIdOf(c.id, run);
        if (existsSync(recordFile(id))) { log(`[e2] ${id}: done before, skipped`); continue; }
        if (ledger.room({ calls: 2, usd: ACTION_WORST.question.usd, searches: 0 })) { stopped.push({ id, why: 'caps' }); log(`[e2] ${id}: not sent (the caps)`); continue; }
        if (mode === 'real') {
          const locks = otherLocks(dir);
          if (locks.length) throw new Error(`e2: another run's lock is there (${locks.join(', ')}); stopped before ${id}`);
          for (let waited = 0; ; waited += 1) {
            const w = investigationWindow();
            const b = benchLock(benchDirOf());
            if (w.open && !b.live) break;
            if (waited >= waitMinutes) throw new Error(`e2: waited ${waitMinutes} minutes (${w.open ? 'the bench\'s save' : w.why}); stopped before ${id}`);
            if (waited % 10 === 0) log(`[e2] ${id}: waiting — ${w.open ? `the bench's save holds ${b.file}` : w.why}`);
            await sleep(60_000);
          }
          if (!own) own = takeOwnLock(dir, { run: outName });
        }
        writeFileSync(partialFile(id), json({ id, startedAt: new Date().toISOString() }));
        const { record, requests } = await runInvestigation({
          handler, resetUidRateLimits, readInvestigation, makeDb: () => makeSrFirestore(seedDocs()).db, mintId: idOf, canAct,
        }, { caseRow: c, run, mode: script });
        writeFileSync(path.join(dir, 'requests', `${id}.json`), json(requests));
        writeFileSync(recordFile(id), json(record));
        unlinkSync(partialFile(id));
        const f = factsOf(record);
        log(`[e2] ${id}: names [${f.cardNames.join(', ')}] kept [${f.keptSymbols.join(', ')}] steps ${f.stepGoals.join(' > ') || 'none'} (${f.stepOutcomes.join(', ')}) stop ${f.stop} | ledger ${ledger.state.calls} calls $${ledger.state.usd.toFixed(3)} ${ledger.state.searches} searches`);
      }
    }
  } finally {
    own?.release();
    guard.undo();
  }

  // the counts, from every record in the folder
  const records = readdirSync(path.join(dir, 'records')).filter((f) => /^[A-Z]\d-r[12]\.json$/.test(f)).sort()
    .map((f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8')));
  const facts = records.map(factsOf);
  const droppedFile = path.join(dir, 'f-dropped.json');
  const dropped = existsSync(droppedFile) ? JSON.parse(readFileSync(droppedFile, 'utf8')) : [];
  const blindFile = path.join(dir, 'blind-answers.json');
  const blind = existsSync(blindFile) ? JSON.parse(readFileSync(blindFile, 'utf8')).byInvestigation ?? null : null;
  const readings = readingsOf(facts, { blind, dropped });
  const cost = costOf(records);
  writeFileSync(path.join(dir, 'facts.json'), json(facts));
  writeFileSync(path.join(dir, 'readings.json'), json(readings));
  writeFileSync(path.join(dir, 'counts.md'), countsMarkdown({ readings, facts, cost, ledger: ledger.state, modes, meta: { outName, mode, script, at: new Date().toISOString(), caps } }));
  if (records.filter((r) => r.run === 1).length === CASES.length) {
    const packet = blindPacketOf(records);
    writeFileSync(path.join(dir, 'blind-packet.md'), packet.text);
    writeFileSync(path.join(dir, 'blind-key.json'), json({ seedNote: 'packet number to case: never sent with the packet', key: packet.key }));
  }
  writeFileSync(path.join(dir, 'quoted.json'), json(quotedOf(records)));
  log(`[e2] guard: ${guard.tally.allowed} requests let through, ${guard.tally.refused.length} refused (${[...new Set(guard.tally.refused)].join(', ') || 'none'})`);
  log(`[e2] ledger: ${ledger.state.calls} calls, $${ledger.state.usd.toFixed(4)}, ${ledger.state.searches} searches; not sent ${ledger.state.notSent.length}`);
  return { dir, records, facts, readings, cost, ledger: ledger.state, guard: guard.tally, stopped, keyStatus, cleared };
}
