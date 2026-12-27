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
// without the founder's word). A run that HALTS (seams.mjs: the API or Exa refuses the run itself, the guard refuses a
// host, errors in a row; or the window or the bench's save cuts an investigation short) keeps that investigation's
// `.partial.json` (with what it recorded), writes no record for it and stops: the founder decides.
//
// One folder holds one kind of run: its modes.json (dry or real, the script, the flags, the models) must match, and every
// record carries its runMode. The dry run's caps ledger is the folder's ledger.json; every real run shares ONE ledger,
// `real-ledger.json` at the output root, and a real run is stopped by a `.partial.json` in any real folder.
//
// SITTINGS (beta task 1.1, section 5). The exam is sat more than once; each sitting has a name from SITTINGS. The first
// is the default and is exactly as above: its folders and its real ledger at the output root. A later sitting
// (`after-1-1`) keeps its own folders and its own real ledger under `sittings/<name>/`, with the same caps (only ever
// lowered). The guard against another checkout refuses a second copy of the SAME sitting; a sitting held elsewhere
// never stops another one. A name not listed is refused: a new name would be a new ledger, with fresh caps.
//
// THE FORM SITTINGS (beta task 1.2, section 3; ruling R1): `form-a` and `form-a-fresh` run the research form's path
// (formHarness.mjs) with their own caps, cases and market snapshot (formDefinitions.mjs); their counts are
// formCounts.mjs's. Every branch below keyed on `form` leaves the first two sittings exactly as they were.
//
// READ-A (beta task 1.5, measurement one; formDefinitions.mjs READ_A_RULES): the form's driver, stopped after each
// sentence's read, on the six committed packs (readA.mjs), with this run's folder, ledger, caps, guard and locks. Every
// branch keyed on `readOnly` is read-a's only. A CASE THAT ASKS TO STOP AFTER ITS READ (the plan thread's page of 24 Dec
// 2026; formDefinitions.mjs stopsAfterReadOf): in a sitting that takes its forms through the whole form, a case row with
// `stopAfter: 'read'` is driven as read-a drives every form, for that one form only (`afterRead` below). THE 504 RULE (the exam owner's Q-E): a sitting with `resendAny504` sends
// a form again once when the route answered any of its requests 504 (formCounts.mjs route504Of).
//
// BETA TASK 1.5, SESSION 2 (the start note of 14 Dec 2026, section 4): `read-b`, read-a's harness with one more pack (the
// sealed cases.directions-2.json, readB.mjs), its own folder and ledger, and one more resend: an unplayable run whose
// read failed is sent again once (`resendFailedRead`). `directions-a`, a stepped sitting on its own sealed pack
// (cases.directions-1.json, directionsA.mjs): each form from its read down the route code chose, on the research list,
// any 504 cutting the form, which is sent again once; its own market snapshot. Each sealed pack is checked (present, its
// hash, its bytes, its shape) before anything is written or sent. Every branch keyed on `readB` or `directions` is
// theirs only; the record names take a two-digit case id (formDefinitions.mjs FORM_RECORD).

import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync, renameSync } from 'node:fs';
import { randomUUID, createHash } from 'node:crypto';
import path from 'node:path';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { ACTION_WORST, AGENT_DOC, AGENT_ID, BLIND_RUNS, BOTH_EMPTY, BOTH_EMPTY_RULES, CAPS, CASES, EXPERIMENT, HALT_AFTER_UNCOUNTED, HERE, OUTPUT_ROOT, SCRIPT_MODES, PLAYER_UID, uncountedForTheApi } from './definitions.mjs';
import { seam, makeLedger, installFetchGuard, fakeModel, fakeSearch, resetHalt, MODEL_HOST, SEARCH_HOST, HELD_UNIVERSE_MODE } from './seams.mjs';
import { windowAt, investigationWindow, otherLocks, outputParents, benchLock, benchDirOf, takeOwnLock, envFileOf, prepareRealEnv } from './runtime.mjs';
import { runInvestigation } from './harness.mjs';
import { factsOf, readingsOf, costOf, investigationIdOf } from './counts.mjs';
import { blindPacketOf, blindAnswersOf, countsMarkdown, quotedOf, withFounderMarks } from './report.mjs';
import { CASES_FILE, CASES_SHA256, CASES_RAW_SHA256, CASES_LF_BYTES } from './definitions.mjs';
import { FORM_SITTINGS, FORM_SITTING_RULES, FORM_ACTION_WORST, FORM_SCRIPT, TICKER_CASES, shapeDiffOf, isFormSitting, isTickerCase, pinnedCasesSha256Of, formBarSetOf, FORM_CLOSED_SITTINGS, FORM_RESEARCH_BEFORE, READ_A_SITTING, READ_A_RULES } from './formDefinitions.mjs';
import { READ_B_SITTING, READ_B_RULES, READ_ONLY_RULES, isReadOnlySitting, DIRECTIONS_A_SITTING, DIRECTIONS_A_RULES, isDirectionsSitting, ownSnapshotFileOf, FORM_RECORD, FORM_FIRST_TRY, SEALED_PACKS_SHA256, stopsAfterReadOf, stopAfterProblemsOf } from './formDefinitions.mjs';
import { readACasesOf, readAFactOf, readAReadingsOf, readAMarkdown, READ_A_RECORD, READ_A_FIRST_TRY } from './readA.mjs';
import { readBCasesOf, readBFactOf, readBReadingsOf, readBMarkdown, readBChatLinesOf, READ_B_RECORD, READ_B_FIRST_TRY } from './readB.mjs';
import { directionsCasesOf, directionsFactOf, directionsReadingsOf, directionsMarkdown, directionsChatLinesOf } from './directionsA.mjs';
import { runFormInvestigation } from './formHarness.mjs';
import { fakeFormModel, fakeMarketSnapshot, marketOfSnapshot, checkSnapshot, snapshotSha256, snapshotCoverOf, dryReadsOf, dryAreaOf } from './formSeams.mjs';
import { closeDayBefore } from './fetchMarketSnapshot.mjs';
import { etDateOf } from '../../../../api/_utils/sharedResearch/session.js';
import { formFactsOf, formBarsOf, formExtrasOf, formReadingsOf, formBars2Of, formExtras2Of, formResearchBarsOf, formResearchExtrasOf, researchListHeldOf, replyCutOf, route504Of } from './formCounts.mjs';
import { formCountsMarkdown } from './formReport.mjs';
import { universeModeNow } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { eventWordOf } from '../../../../api/_utils/sharedResearch/form.js';
import { FORM_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_AREA_WORDS_VERSION } from '../../../../src/constants/sharedResearch.js';

const json = (v) => `${JSON.stringify(v, null, 2)}\n`;
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** The exam's sittings: the first (the default) and the one after beta task 1.1. Only these names run. */
export const FIRST_SITTING = 'first';
export const SITTINGS = Object.freeze([FIRST_SITTING, 'after-1-1', ...FORM_SITTINGS, READ_A_SITTING, READ_B_SITTING, DIRECTIONS_A_SITTING]);
/** Where a sitting's folders and real ledger live under the output root: the first sitting's at the root itself. */
export function sittingRootOf(outRoot, sitting = FIRST_SITTING) {
  if (!SITTINGS.includes(sitting)) throw new Error(`e2: the sitting must be one of ${SITTINGS.join(', ')}, not ${sitting}; nothing sent`);
  return sitting === FIRST_SITTING ? outRoot : path.join(outRoot, 'sittings', sitting);
}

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
 * { mode: 'dry'|'real', script: 'letter'|'follow', outName, runs: [1,2], caseIds?: string[], caps?, waitMinutes?, log?,
 *   sitting?: one of SITTINGS (default the first) }.
 * The exam's own test rows also pass: `outRoot` (a temporary folder), `dryModel` / `drySearch` (dry only), `readEnvText`
 * and `world` ({ locksOf, windowOf, sendWindowOf, benchOf, sleep }) in place of the machine's; and `formRules` (dry
 * only: a form sitting's rules in place of its own, so a row can run a research-list sitting's path on a pack in the
 * folder before the wider key's files exist; a real run refuses it).
 */
export async function runExam(deps, opts) {
  // the wider list's switch as the exam holds it (beta task 1.3, the founder's ruling 3): the sitting's own value (a
  // research-list sitting's 'on'), else 'founder', set before anything reads a flag or writes modes.json, and put back
  // when the run ends however it ends, so no later run or test row reads it (mocks.mjs heldFlags and formFlags)
  if (opts?.formRules && opts.mode !== 'dry') throw new Error('e2: only a dry run takes a sitting\'s rules in place of its own; nothing sent');
  const rules = isFormSitting(opts?.sitting) ? opts?.formRules ?? FORM_SITTING_RULES[opts.sitting]
    : isReadOnlySitting(opts?.sitting) ? opts?.formRules ?? READ_ONLY_RULES[opts.sitting]
      : isDirectionsSitting(opts?.sitting) ? opts?.formRules ?? DIRECTIONS_A_RULES : null;
  try {
    // every entry holds the switch (review B2): the flags it hands in, and the route's own read of the switch, follow
    // the exam's held value, never main's literal (holdsSwitchOf)
    const holds = holdsSwitchOf(deps?.flags);
    seam.universeMode = rules?.universe ?? HELD_UNIVERSE_MODE;
    if (!holds) throw new Error('e2: this entry\'s flags do not hold the wider list\'s switch (mocks.mjs heldFlags or formFlags, vi.mock of sharedResearchFlags.js), or the route\'s own read does not follow it; nothing sent');
    return await runExamHeld(deps, opts);
  } finally {
    seam.universeMode = HELD_UNIVERSE_MODE;
  }
}

async function runExamHeld(deps, opts) {
  const { handler, resetUidRateLimits, readInvestigation, makeSrFirestore, modelTurn, flags } = deps;
  // a form sitting (beta task 1.2) has its own caps, cases, driver and counts; the first two run exactly as before
  // beta task 1.5: read-a runs the form's driver too, stopped after each read (`readOnly`); session 2: read-b as read-a,
  // and directions-a, the form's driver down every route (`directions`)
  const readOnly = isReadOnlySitting(opts.sitting);
  const readB = opts.sitting === READ_B_SITTING;
  const directions = isDirectionsSitting(opts.sitting);
  const form = isFormSitting(opts.sitting) || readOnly || directions;
  const formRules = form ? opts.formRules ?? (readOnly ? READ_ONLY_RULES[opts.sitting] : directions ? DIRECTIONS_A_RULES : FORM_SITTING_RULES[opts.sitting]) : null;
  // beta task 1.3: every form of a research-list sitting opens on the research list and must keep it at every step
  const researchSitting = form && formRules.list === 'research';
  const { mode, script, outName, runs = [1, 2], caseIds = null, caps = form ? formRules.caps : CAPS, waitMinutes = 150, log = console.log, idOf = randomUUID } = opts;
  const { readEnvText = () => readFileSync(envFileOf(), 'utf8'), outRoot = OUTPUT_ROOT } = opts;
  // the founder's two cheap rulings, as settings (each pinned in the folder's modes.json): which runs the blind packet
  // carries (§5 says run 1) and how reading 5 counts two empty runs (the stated reading: they agree)
  const { blindRuns = BLIND_RUNS, bothEmpty = BOTH_EMPTY } = opts;
  // a guard beside the caps: halt once this many investigations in a row were not counted for an API reason (E2G-1)
  const { haltAfterUncounted = HALT_AFTER_UNCOUNTED } = opts;
  if (!Number.isInteger(haltAfterUncounted) || haltAfterUncounted < 1) throw new Error('e2: the halt after investigations not counted must be a whole number, at least 1');
  const world = { ...REAL_WORLD, ...(opts.world ?? {}) };
  if (mode === 'real' && (opts.dryModel || opts.drySearch)) throw new Error('e2: a real run takes no fake transport');
  if (!['dry', 'real'].includes(mode)) throw new Error(`e2: mode must be dry or real, not ${mode}`);
  if (!SCRIPT_MODES.includes(script)) throw new Error(`e2: script must be one of ${SCRIPT_MODES.join(', ')}, not ${script}`);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(outName ?? '')) throw new Error('e2: outName must be lowercase letters, digits and dashes');
  if (!Array.isArray(runs) || runs.length === 0 || runs.some((r) => r !== 1 && r !== 2) || new Set(runs).size !== runs.length) throw new Error('e2: runs must be 1, 2 or 1,2');
  if (!Array.isArray(blindRuns) || blindRuns.length === 0 || blindRuns.some((r) => r !== 1 && r !== 2) || new Set(blindRuns).size !== blindRuns.length) throw new Error('e2: the blinded runs must be 1 or 1,2');
  if (!BOTH_EMPTY_RULES.includes(bothEmpty)) throw new Error(`e2: the both-empty rule must be one of ${BOTH_EMPTY_RULES.join(', ')}`);
  // the sitting: its own root (the first sitting's is the output root itself), checked before anything is written
  const { sitting = FIRST_SITTING } = opts;
  const root = sittingRootOf(outRoot, sitting);
  if (form && mode === 'real' && formRules.replayOnly) throw new Error(`e2: the sitting ${sitting} replays saved replies only and never runs real; nothing sent`);
  // the third repair round runs on the same words as the second's sittings: those ran, and never run real again
  if (form && mode === 'real' && FORM_CLOSED_SITTINGS.includes(sitting)) throw new Error(`e2: the sitting ${sitting} ran in the second repair round and never runs real again; nothing sent`);
  if (readOnly) checkReadASitting({ sitting, script, caps, flags, rules: formRules });
  else if (directions) checkDirectionsSitting({ sitting, script, caps, flags, mode, rules: formRules });
  else if (form) checkFormSitting({ sitting, script, caps, flags, rules: formRules, casesRawSha256: CASES_RAW_SHA256 });
  else checkOldSittingCases({ sitting });
  if (form && mode === 'real' && opts.marketSnapshot) throw new Error('e2: a real run reads the saved market snapshot only');
  // read-a's cases: the six packs, each checked against its pinned hash here, before anything is written or sent (review
  // DWB-7: before the run's folder is made); read-b's and directions-a's sealed packs alike (present, hash, bytes, shape)
  const pool = readB ? readBCasesOf(formRules.packs) : readOnly ? readACasesOf(formRules.packs) : directions ? directionsCasesOf(formRules)
    : form && formRules.tickers ? [...CASES, ...TICKER_CASES] : CASES;
  // review B2: a dry run of read-b or directions-a runs a made-up pack only (form.run.mjs E2_DRY_PACK, dryPackRulesOf).
  // The dry fakes answer from a case's key (its first seller, its first trap) and its expected route, so on a sealed pack
  // they would print the key as if a run had produced it: the sealed pack is read by the real run alone
  if ((readB || directions) && mode === 'dry' && formRules.madeUp !== true) throw new Error(`e2: a dry run of ${sitting} takes a made-up pack (E2_DRY_PACK); its sealed pack is read by the real run only; nothing sent`);
  // review A3: a pack symbol written another way (lower case, a dot) is read in the lists' form; a count, never which
  if (pool.symbolsRewritten) log(`[e2] ${pool.symbolsRewritten} of the pack's symbols were written another way and are read in the lists' form (upper case, a dot made a hyphen)`);
  // a case may ask to stop after its read, by the one word only (formDefinitions.mjs): anything else in the field is
  // refused here, before the run's folder is made, by id only. A misspelt ask would run the whole form
  if (form) {
    const stopProblems = stopAfterProblemsOf(pool);
    if (stopProblems.length) throw new Error(`e2: a case asks to stop after something the harness does not know (${stopProblems.join('; ')}); nothing sent`);
  }
  const dir = path.join(root, outName);
  for (const d of ['records', 'requests']) mkdirSync(path.join(dir, d), { recursive: true });
  const cases = pool.filter((c) => !caseIds || caseIds.includes(c.id));
  // the repair round: before any call, each case's type and whether the closed word list forces its sentence to an
  // event; an F case not forced, or an S, B or U case forced, is reported (the run goes on: no word is added for it)
  if (form && formRules.bars >= 2) {
    for (const c of cases.filter((x) => !isTickerCase(x))) {
      const word = eventWordOf(c.sentence);
      const isF = c.type === 'false_premise' || c.type === 'stale_premise';
      const odd = isF ? word === null : word !== null;
      log(`[e2] premise words: ${c.id} ${c.type} ${word ? `forced (${word})` : 'not forced'}${odd ? (isF ? ' | REPORT: an F case the word list does not force' : ' | REPORT: a case the word list forces that is not F') : ''}`);
    }
  }
  // the form's market reads (ruling R4): one saved snapshot, hashed, shared by both form sittings
  // directions-a reads its own, in its own folder, taken after the founder's "go" (fetchMarketSnapshot.mjs E2_SNAPSHOT_SITTING)
  const ownFile = formRules?.marketSnapshot === 'own' ? { file: ownSnapshotFileOf(outRoot, sitting) } : {};
  const market = form && !readOnly ? formMarketOf({ mode, outRoot, dir, snapshot: opts.marketSnapshot ?? null, todayEt: etDateOf(new Date().toISOString()), ...ownFile }) : null;

  const modes = {
    SHARED_RESEARCH_MODE: flags.SHARED_RESEARCH_MODE, SHARED_RESEARCH_BUILDER_MODE: flags.SHARED_RESEARCH_BUILDER_MODE,
    SHARED_RESEARCH_QUESTIONS_MODE: flags.SHARED_RESEARCH_QUESTIONS_MODE, SHARED_RESEARCH_UNIVERSE_MODE: flags.SHARED_RESEARCH_UNIVERSE_MODE,
    models: modelTurn.MODELS, pricesAsOf: modelTurn.PRICES_AS_OF, player: PLAYER_UID, script, mode, blindRuns: [...blindRuns].sort(), bothEmpty,
    // a later sitting is pinned in its folders; the first sitting's modes.json is exactly as before
    ...(sitting === FIRST_SITTING ? {} : { sitting }),
    // read-a pins its packs (each file and the hash it was checked against), its list and the read's words; no market
    ...(readOnly ? {
      SHARED_RESEARCH_FORM_MODE: flags.SHARED_RESEARCH_FORM_MODE, driver: 'form-read',
      packs: formRules.packs.map((p) => ({ pack: p.pack, casesFile: p.casesFile, casesSha256: p.casesSha256 })),
      list: formRules.list, readWordsVersion: FORM_READ_WORDS_VERSION,
    } : directions ? {
      // directions-a pins its pack (the file and the hash it was checked against), its own market snapshot, its list and
      // the three word versions it was set for
      SHARED_RESEARCH_FORM_MODE: flags.SHARED_RESEARCH_FORM_MODE, driver: 'form', casesFile: formRules.casesFile, casesSha256: formRules.casesSha256,
      marketSnapshot: { sha256: market.sha256, closeDate: market.snapshot.closeDate, earnings: [market.snapshot.earnings.from, market.snapshot.earnings.to], source: market.snapshot.source ?? null, own: Boolean(ownFile.file) },
      wordsVersion: FORM_WORDS_VERSION, readWordsVersion: FORM_READ_WORDS_VERSION, areaWordsVersion: FORM_AREA_WORDS_VERSION, list: formRules.list,
    } : form ? {
      SHARED_RESEARCH_FORM_MODE: flags.SHARED_RESEARCH_FORM_MODE, driver: 'form', casesFile: CASES_FILE, casesSha256: CASES_SHA256, casesRawSha256: CASES_RAW_SHA256,
      tickerCases: formRules.tickers ? TICKER_CASES.map((c) => c.id) : [],
      researchListCases: formRules.tickers ? TICKER_CASES.filter((c) => c.list === 'research').map((c) => c.id) : [],
      marketSnapshot: { sha256: market.sha256, closeDate: market.snapshot.closeDate, earnings: [market.snapshot.earnings.from, market.snapshot.earnings.to], source: market.snapshot.source ?? null },
      // the repair round's sittings pin the form's words, their bar set and the hash the cases were checked against
      ...(formRules.bars >= 2 ? { wordsVersion: FORM_WORDS_VERSION, bars: formRules.bars, casesSha256Pinned: pinnedCasesSha256Of(formRules) } : {}),
      // beta task 1.3: a research-list sitting names its list (every case opens on it); the held switch is above
      ...(researchSitting ? { list: formRules.list } : {}),
    } : {}),
  };
  const modesFile = path.join(dir, 'modes.json');
  if (existsSync(modesFile)) {
    const was = JSON.parse(readFileSync(modesFile, 'utf8'));
    const differ = [...new Set([...Object.keys(was), ...Object.keys(modes)])].filter((k) => JSON.stringify(was[k]) !== JSON.stringify(modes[k]));
    if (differ.length) throw new Error(`e2: folder "${outName}" holds another kind of run (${differ.join(', ')} differ); nothing sent — use another folder`);
  }
  writeFileSync(modesFile, json(modes));
  log(`[e2] ${mode} run "${outName}", script ${script}: ${cases.length} cases x runs ${runs.join(',')}${sitting === FIRST_SITTING ? '' : `; sitting ${sitting} (${root})`}`);
  log(`[e2] modes: ${Object.entries(modes).filter(([k]) => k.startsWith('SHARED')).map(([k, v]) => `${k}=${v}`).join(' ')}`);

  seam.pricing = { costUsd: modelTurn.costUsd, MODEL_PRICES: modelTurn.MODEL_PRICES };
  let keyStatus = null;
  let cleared = [];
  let scrubbed = [];
  if (mode === 'real') {
    ({ keyStatus, cleared, scrubbed } = prepareRealEnv(readEnvText()));
    log(`[e2] keys: ${Object.entries(keyStatus).map(([k, v]) => `${k} ${v}`).join(', ')}; cleared for this process first: ${[...scrubbed, ...cleared].join(', ') || 'none set'}`);
    if (Object.values(keyStatus).some((v) => v !== 'present')) throw new Error('e2: a key is missing; nothing sent');
  }
  resetHalt();
  const guard = installFetchGuard(mode === 'real' ? [MODEL_HOST, SEARCH_HOST] : []);
  // a dry read-b or directions-a reads its made-up pack as each case expects, and a dry area step finds its sellers
  const dryForm = () => (readB || directions ? fakeFormModel({ cases: pool, read: dryReadsOf(pool), ...(directions ? { area: dryAreaOf } : {}) }) : fakeFormModel());
  seam.transport = mode === 'real' ? 'real' : (opts.dryModel ?? (form ? dryForm() : fakeModel()));
  seam.market = form && !readOnly ? marketOfSnapshot(market.snapshot) : null;
  seam.searchTransport = mode === 'real' ? 'real' : (opts.drySearch ?? fakeSearch());
  // every real run of one sitting shares that sitting's ledger (the first sitting's: the output root's, as before)
  const ledgerFile = mode === 'real' ? path.join(root, 'real-ledger.json') : path.join(dir, 'ledger.json');
  const prior = existsSync(ledgerFile) ? JSON.parse(readFileSync(ledgerFile, 'utf8')) : null;
  const ledger = makeLedger(caps, prior, (state) => writeFileSync(ledgerFile, json(state)));
  seam.ledger = ledger;
  seam.canSend = mode === 'real' ? sendGateOf(world) : () => null;

  const recordFile = (id) => path.join(dir, 'records', `${id}.json`);
  const partialFile = (id) => path.join(dir, 'records', `${id}.partial.json`);
  // a form's first try, kept beside its record when it was sent again once after a search timed out: a name the counts
  // never read (the second repair round)
  const firstTryFile = (id, kind = 'records') => path.join(dir, kind, `${id}.first-try.json`);
  if (mode === 'real') {
    // every real run's ledger and folders of ONE sitting live in one checkout: a second copy elsewhere would start with
    // fresh caps (review E2F-5). Another sitting held elsewhere does not stop this one (section 5).
    const elsewhere = world.realRunsElsewhereOf(root, sitting);
    if (elsewhere.length) throw new Error(`e2: a real E2 run is in another checkout (${elsewhere.join(', ')}); nothing sent — resume it there, or the founder decides`);
  }
  // a .partial.json in this folder (or, for a real run, in any real folder of this checkout — this sitting's and the
  // first sitting's) stops the run: looked for now, again once this run's own lock is taken, and before each
  // investigation (review E2F-7)
  const realHere = () => [...new Set([root, outRoot].map((r) => path.resolve(r)))].flatMap((r) => realFoldersOf(r));
  const stopOnPartials = (when) => {
    const folders = mode === 'real' ? [dir, ...realHere().filter((d) => path.resolve(d) !== path.resolve(dir))] : [dir];
    const partials = folders.flatMap((d) => {
      try { return readdirSync(path.join(d, 'records')).filter((f) => f.endsWith('.partial.json')).map((f) => `${path.basename(d)}/${f}`); } catch { return []; }
    });
    if (partials.length) throw new Error(`e2: an investigation was under way when a run stopped (${partials.join(', ')}); nothing sent${when} — the founder decides`);
  };
  stopOnPartials('');

  const canAct = (kind) => {
    const why = (seam.halt ? 'halted' : null) ?? (mode === 'real' ? sendGateOf(world)() : null) ?? ledger.room(ACTION_WORST[kind] ?? FORM_ACTION_WORST[kind]);
    if (why) ledger.notSent({ what: kind, why, at: new Date().toISOString() });
    return why;
  };
  let own = null;
  const stopped = [];
  const uncounted = []; // the investigations not counted for an API reason since the last one counted (this process)
  const notSentFile = path.join(dir, 'not-sent.json');
  try {
    if (mode === 'real') {
      own = takeOwnLock(dir, { run: outName }); // first, so a run starting now sees this one
      const locks = world.locksOf(dir);
      if (locks.length) throw new Error(`e2: another run's lock is there (${locks.join(', ')}); nothing sent`);
      stopOnPartials(' (found once this run\'s lock was taken)');
    }
    for (const run of runs) {
      for (const c of cases) {
        const id = investigationIdOf(c.id, run);
        if (existsSync(recordFile(id))) { log(`[e2] ${id}: done before, skipped`); continue; }
        // a read-only sitting's form, or a case that asks to stop after its read: the read's room, and the read alone
        const afterRead = readOnly || (form && stopsAfterReadOf(c));
        const formWorst = afterRead ? FORM_ACTION_WORST.form_read : FORM_ACTION_WORST.form_step;
        if (ledger.room(form ? formWorst : { calls: 2, usd: ACTION_WORST.question.usd, searches: 0 })) {
          stopped.push({ id, why: 'caps', at: new Date().toISOString() });
          ledger.notSent({ what: 'investigation', id, why: 'caps', at: new Date().toISOString() });
          writeFileSync(notSentFile, json(stopped));
          log(`[e2] ${id}: not sent (the caps)`);
          continue;
        }
        let f;
        for (;;) {
          if (mode === 'real') {
            await preflight({ id, dir, waitMinutes, log, world });
            stopOnPartials(` (found before ${id})`);
          }
          const startedAt = new Date().toISOString();
          writeFileSync(partialFile(id), json({ id, startedAt }));
          const { record, requests } = await (form ? runFormInvestigation : runInvestigation)({
            handler, resetUidRateLimits, readInvestigation, makeDb: () => makeSrFirestore(seedDocs()).db, mintId: idOf, canAct,
          }, { caseRow: c, run, mode: script, runMode: mode, ...(researchSitting ? { list: formRules.list } : {}), ...(afterRead ? { readOnly: true } : {}), ...(formRules?.resendAny504 ? { stopOn504: true } : {}) });
          // beta task 1.3: a form of a research-list sitting that did not open on the research list, or did not keep it at
          // every step, means the sitting is not on the list it is read against: the run halts there (its .partial.json
          // stays, no record), and the founder decides. A refused open opened nothing: not counted, as on any sitting
          const lost = researchSitting ? researchListHeldOf(record) : null;
          const haltedWhy = haltOf(record) ?? (lost?.held === false ? `research_list_not_held_${lost.where}` : null);
          if (haltedWhy) {
            writeFileSync(partialFile(id), json({ id, startedAt, haltedAt: new Date().toISOString(), why: haltedWhy, record, requests }));
            throw new Error(`e2: halted during ${id} (${haltedWhy}); its .partial.json stays, no record written, nothing more sent — the founder decides`);
          }
          writeFileSync(path.join(dir, 'requests', `${id}.json`), json(requests));
          writeFileSync(recordFile(id), json(record));
          unlinkSync(partialFile(id));
          f = readB ? readBFactOf(record, c) : readOnly ? readAFactOf(record) : directions ? directionsFactOf(record, c) : form ? formFactsOf(record) : factsOf(record);
          // the case's own company is never printed (it is the sentence's): a run that chose it says so
          if (directions) log(`[e2] ${id}: route ${f.route?.kind ?? '—'}${f.route?.overrode ? ` (made an idea by ${f.route.overrode})` : ''} candidates [${f.candidates.map((x) => x.symbol).join(', ')}] chosen ${f.ownCompanyChosen ? 'the case\'s own company' : f.choice ?? 'none'} steps ${f.stepGoals.join(' > ') || 'none'} stop ${f.stop}${f.incomplete ? ` | NOT COUNTED: ${f.incomplete}` : ''} | ledger ${ledger.state.calls} calls $${ledger.state.usd.toFixed(3)} ${ledger.state.searches} searches`);
          else if (readOnly) log(`[e2] ${id}: read ${f.research?.kind ?? '—'} on the research list, ${f.game?.kind ?? '—'} on the game list${f.incomplete ? ` | NOT COUNTED: ${f.incomplete}` : ''} | ledger ${ledger.state.calls} calls $${ledger.state.usd.toFixed(3)} ${ledger.state.searches} searches`);
          else log(`[e2] ${id}: names [${f.cardNames.join(', ')}] kept [${f.keptSymbols.join(', ')}] steps ${f.stepGoals.join(' > ') || 'none'} (${f.stepOutcomes.join(', ')}) stop ${f.stop}${f.incomplete ? ` | NOT COUNTED: ${f.incomplete}` : ''} | ledger ${ledger.state.calls} calls $${ledger.state.usd.toFixed(3)} ${ledger.state.searches} searches`);
          // the second repair round: a form not counted because a search timed out is sent again once, on the same code,
          // its first try kept beside it; never twice, and never past the caps. Beta task 1.3 (the declaration's section
          // 2: "a model reply cut by the route's time limit (a 504)"): a research-list sitting also sends again, under the
          // same rule, a form not counted for a 504 when a step's model reply was cut (its call aborted), at any step
          // (the refuter's NEW-1). A 504 before any model call, or after a whole reply, is not sent again by itself
          // (review A5, B1): the page lists it as cut
          const cutStep = form && formRules?.resendRouteTimeLimit ? replyCutOf(record) : null;
          // beta task 1.5, the 504 rule (the exam owner's Q-E): any 504 of the form, its read or a step, whether or not a
          // model call was made and whether or not a reply came after: sent again once, never twice
          const any504 = form && formRules?.resendAny504 ? route504Of(record) : null;
          // beta task 1.5, session 2 (the read-b declaration's RB-1): a counted run whose read failed, of a type the sitting
          // names, is sent again once too (its read answered 200, so the form counts; the read proved nothing)
          // review A11 and C2: whatever the read answered (a failed read on a 200, or an answer that was neither 200 nor 504,
          // which left the run not counted), the declaration's "an unplayable run whose read failed is sent again once". A
          // run not counted for anything but its read (its open, a halt) is not the read's, and is not sent again by this
          const readNotCounted = f.incomplete && /^read: /.test(f.incomplete);
          const failedRead = readB && formRules?.resendFailedRead?.includes(c.type) && f.successful === false && (!f.incomplete || readNotCounted) ? `the read failed (${f.failed ?? f.incomplete ?? 'not read'})` : null;
          const resendWhy = !form || existsSync(firstTryFile(id)) || ledger.room(formWorst) ? null
            : !f.incomplete ? failedRead
              : formRules.resendSearchTimeout && f.stop === 'cut_search_failed' && searchTimedOutOf(record) ? 'a search timed out'
                : any504 ? `the route answered a 504 (${any504})`
                  : cutStep && /^step \d+: 504\b/.test(f.incomplete) ? `the route's time limit cut the model's reply (${cutStep})` : failedRead;
          if (resendWhy) {
            renameSync(recordFile(id), firstTryFile(id));
            renameSync(path.join(dir, 'requests', `${id}.json`), firstTryFile(id, 'requests'));
            log(`[e2] ${id}: ${resendWhy}, so the form is sent again once (its first try kept as records/${id}.first-try.json)`);
            continue;
          }
          break;
        }
        if (!f.incomplete) uncounted.length = 0;
        else if (uncountedForTheApi(f.incomplete)) uncounted.push(id);
        if (uncounted.length >= haltAfterUncounted) {
          throw new Error(`e2: ${uncounted.length} investigations in a row not counted (${uncounted.join(', ')}); their records stay and a resume skips them (delete a record to send it again); nothing more sent — the founder decides`);
        }
      }
    }
  } finally {
    own?.release();
    guard.undo();
  }

  // review DWB-2: the readings are read against every case of the six packs and both runs, whatever this call sent
  // (E2_CASES, E2_RUNS): a run not sent leaves a reading not settled, never met
  if (readB) return readBFinish({ dir, sitting, ledgerFile, ledger, guard, stopped, keyStatus, cleared, scrubbed, mode, script, outName, modes, cases: pool, runs: [1, 2], formRules, log });
  if (readOnly) return readAFinish({ dir, sitting, ledgerFile, ledger, guard, stopped, keyStatus, cleared, scrubbed, mode, script, outName, modes, cases: pool, runs: [1, 2], formRules, log });
  if (directions) return directionsFinish({ dir, sitting, ledgerFile, ledger, guard, stopped, keyStatus, cleared, scrubbed, mode, script, outName, modes, cases: pool, runs: [1, 2], formRules, log });

  // the counts, from every record in the folder
  const records = readdirSync(path.join(dir, 'records')).filter((f) => FORM_RECORD.test(f)).sort()
    .map((f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8')));
  const foreign = records.filter((r) => (r.runMode ?? 'dry') !== mode || r.mode !== script).map((r) => `${r.caseId}-r${r.run}`);
  if (foreign.length) throw new Error(`e2: records of another kind of run in "${outName}" (${foreign.join(', ')}); no counts written`);
  const facts = records.map(form ? formFactsOf : factsOf);
  const droppedFile = path.join(dir, 'f-dropped.json');
  const dropped = existsSync(droppedFile) ? JSON.parse(readFileSync(droppedFile, 'utf8')) : [];
  const blindFile = path.join(dir, 'blind-answers.json');
  // the blind read's table, by packet number (blindAnswersOf refuses a partial one), mapped through the packet's key
  const keyFile = path.join(dir, 'blind-key.json');
  const chatgpt = existsSync(blindFile) ? blindAnswersOf(JSON.parse(readFileSync(blindFile, 'utf8')).answers, JSON.parse(readFileSync(keyFile, 'utf8')).key) : null;
  // Flash's marks (the founder's ruling, 9 Dec): the 8 packets founderMarksOf picks; Flash's yes or no wins over ChatGPT's
  const marksFile = path.join(dir, 'founder-marks.json');
  const marked = existsSync(marksFile) ? withFounderMarks(chatgpt, JSON.parse(readFileSync(marksFile, 'utf8')).answers, JSON.parse(readFileSync(keyFile, 'utf8')).key) : null;
  const blind = marked ? marked.blind : chatgpt;
  const readings = (form ? formReadingsOf : readingsOf)(facts, { blind, dropped, script, bothEmpty, blindRuns });
  // the cost lines read every form sent, so each first try kept beside a form sent again is in them too, as in the ledger
  // (review R6-H3); the counts read only the records
  const firstTries = readdirSync(path.join(dir, 'records')).filter((f) => FORM_FIRST_TRY.test(f)).sort()
    .map((f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8')));
  const cost = costOf([...records, ...firstTries]);
  writeFileSync(path.join(dir, 'facts.json'), json(facts));
  writeFileSync(path.join(dir, 'readings.json'), json(readings));
  const agreementLine = marked
    ? `Flash marked ${marked.agreement.investigations} investigations; Flash and ChatGPT gave the same yes or no in ${marked.agreement.agreed} of ${marked.agreement.of} answers (all four alike in ${marked.agreement.whole} of ${marked.agreement.investigations}). Flash's mark wins.`
    : null;
  if (marked) writeFileSync(path.join(dir, 'founder-agreement.json'), json(marked.agreement));
  const bars2 = form && formRules.bars >= 2;
  // beta task 1.3: a research-list sitting reads the declaration's bars (FORM_BARS_5) on its own pack's totals
  const bars = !form ? null : formRules.bars === 5 ? formResearchBarsOf(facts) : (bars2 ? formBars2Of : formBarsOf)(facts, { tickers: formRules.tickers, barSet: formBarSetOf(formRules) });
  // the forms sent again once (their first tries, kept beside their records), each with why, read from its first try
  const resent = firstTries.map((r) => ({ id: investigationIdOf(r.caseId, r.run), why: resentWhyOf(r, formRules) })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const extras = form ? formExtrasOf(facts) : null;
  const extras2 = bars2 ? formExtras2Of(facts) : null;
  // the wider key is checked against the old key of the same pack (formCounts.mjs wideKeyCheckOf; printed, never refused)
  const beforeCases = form && formRules.bars === 5 && FORM_RESEARCH_BEFORE[sitting] ? JSON.parse(readFileSync(path.join(HERE, FORM_SITTING_RULES[FORM_RESEARCH_BEFORE[sitting]].casesFile), 'utf8')).cases : null;
  const extras5 = form && formRules.bars === 5 ? formResearchExtrasOf(facts, { firstTries, before: beforeCases }) : null;
  if (form) writeFileSync(path.join(dir, 'bars.json'), json(bars2 ? { bars, extras, extras2, ...(extras5 ? { extras5 } : {}) } : { bars, extras }));
  const md = form
    ? formCountsMarkdown({ bars, readings, extras, facts, cost, ledger: ledger.state, modes, meta: { outName, mode, script, at: new Date().toISOString(), caps, sitting, resent }, barSet: formBarSetOf(formRules), extras2, extras5 })
    : countsMarkdown({ readings, facts, cost, ledger: ledger.state, modes, meta: { outName, mode, script, at: new Date().toISOString(), caps } });
  writeFileSync(path.join(dir, 'counts.md'), agreementLine ? `${md}\n\n## Flash's marks\n\n${agreementLine}\n` : md);
  if (agreementLine) log(`[e2] ${agreementLine}`);
  // the blind packet and the quotes are of the cases only: a form sitting's ticker cases are never in them
  const caseRecords = form ? records.filter((r) => !isTickerCase(r)) : records;
  if (caseRecords.filter((r) => blindRuns.includes(r.run)).length === CASES.length * blindRuns.length) {
    const packet = blindPacketOf(caseRecords, { runs: [...blindRuns].sort() });
    writeFileSync(path.join(dir, 'blind-packet.md'), packet.text);
    writeFileSync(path.join(dir, 'blind-key.json'), json({ seedNote: 'packet number to case: never sent with the packet', key: packet.key }));
    writeFileSync(path.join(dir, 'founder-marks.md'), [
      '# Flash\'s 8 marks',
      '',
      `Mark these investigations of blind-packet.md yourself, with the same four questions: ${packet.founderMarks.join(', ')}.`,
      'Code picked them by seed from run 1 (the founder\'s ruling, 9 Dec 2026). Your yes or no wins over ChatGPT\'s, and the',
      'report prints how often the two agreed. Save them as founder-marks.json: { "answers": [{ "packet": n, "a": "yes", "b": "no", "c": "no", "d": "no" }, ...] }.',
      '',
    ].join('\n'));
  }
  const skip = [...facts.filter((x) => x.incomplete).map((x) => x.id), ...facts.filter((x) => dropped.some((d) => d.caseId === x.caseId)).map((x) => x.id)];
  writeFileSync(path.join(dir, 'quoted.json'), json(quotedOf(caseRecords, { skip })));
  log(`[e2] guard: ${guard.tally.allowed} requests let through, ${guard.tally.refused.length} refused (${[...new Set(guard.tally.refused)].join(', ') || 'none'})`);
  log(`[e2] ledger: ${ledger.state.calls} calls, $${ledger.state.usd.toFixed(4)}, ${ledger.state.searches} searches; not sent ${ledger.state.notSent.length}`);
  return { dir, sitting, ledgerFile, records, facts, readings, cost, ledger: ledger.state, guard: guard.tally, stopped, keyStatus, cleared, scrubbed, ...(form ? { bars, extras, ...(extras2 ? { extras2 } : {}), ...(extras5 ? { extras5 } : {}), market: modes.marketSnapshot, resent } : {}) };
}

/**
 * A form sitting's own checks, before anything is written or sent (beta task 1.2): the form's switch is on in this
 * process (form.run.mjs; e2.eval.mjs runs the flags as committed, where it is off), the script is the one the form path
 * runs, the caps are the sitting's or lower (ruling R1), and the cases loaded are the sitting's file with its hash. The
 * repair round: a sitting runs only on the form's words it was set for (the first two never again), and the second
 * sealed pack's hash is the founder's, given at the run (formDefinitions.mjs FRESH_2_SHA256_ENV): without it, nothing.
 * The third repair round: a sealed pack whose byte count is pinned (`casesBytes`, of its text with LF line ends) is
 * refused when the count differs, with the hash, before anything is written or sent.
 */
export function checkFormSitting({ sitting, script, caps, flags, rules = FORM_SITTING_RULES[sitting], casesFile = CASES_FILE, casesSha256 = CASES_SHA256, casesRawSha256 = casesSha256, casesLfBytes = CASES_LF_BYTES, cases = CASES, env = process.env, wordsVersion = FORM_WORDS_VERSION }) {
  if (!rules) throw new Error(`e2: ${sitting} is not a form sitting`);
  if ((rules.wordsVersion ?? 1) !== wordsVersion) throw new Error(`e2: the sitting ${sitting} ran on the form's words version ${rules.wordsVersion ?? 1}; this code is version ${wordsVersion}, so it never runs again; nothing sent`);
  const pinned = pinnedCasesSha256Of(rules, env);
  if (!pinned) throw new Error(`e2: the sitting ${sitting} needs the founder's SHA-256 of ${rules.casesFile} in ${rules.casesSha256Env} (64 hex digits); nothing sent`);
  // the cases first: the file and its hash before anything else (the repair round's handover)
  // the pinned hash may be of the text with LF line ends or of the raw bytes (a pack that arrives with CRLF): either
  // matches, never neither (review C7)
  if (casesFile !== rules.casesFile || (casesSha256 !== pinned && casesRawSha256 !== pinned)) {
    throw new Error(`e2: the sitting ${sitting} runs ${rules.casesFile} (SHA-256 ${pinned}); the cases loaded are ${casesFile} (${casesSha256}); nothing sent`);
  }
  if (rules.casesBytes !== undefined && casesLfBytes !== rules.casesBytes) {
    throw new Error(`e2: the sitting ${sitting} runs ${rules.casesFile} of ${rules.casesBytes} bytes (LF line ends); the cases loaded are ${casesLfBytes} bytes; nothing sent`);
  }
  const shape = shapeDiffOf(cases, rules);
  if (shape.length) {
    throw new Error(`e2: the cases of ${casesFile} do not have cases.json's ids and types (section 3), so the bars would not apply (${shape.join('; ')}); nothing sent`);
  }
  if (flags?.SHARED_RESEARCH_FORM_MODE !== 'allowlist') throw new Error(`e2: the form sitting ${sitting} needs the form's switch on in the exam's process (run form.run.mjs); nothing sent`);
  // beta task 1.3: a research-list sitting reads the wider list's switch at the value it holds, through the exam's flags
  // mock (an entry whose flags are main's own reads the literal there instead)
  if (rules.list === 'research' && flags?.SHARED_RESEARCH_UNIVERSE_MODE !== rules.universe) {
    throw new Error(`e2: the research-list sitting ${sitting} needs the wider list's switch held at '${rules.universe}' in the exam's process (mocks.mjs formFlags); it reads '${flags?.SHARED_RESEARCH_UNIVERSE_MODE}'; nothing sent`);
  }
  if (script !== FORM_SCRIPT) throw new Error(`e2: the form path runs the script ${FORM_SCRIPT} (the player confirms the agent's own pick), not ${script}; nothing sent`);
  for (const k of ['calls', 'usd', 'searches']) {
    if (!(caps?.[k] <= rules.caps[k])) throw new Error(`e2: the caps of ${sitting} may only be lowered (${k} ${caps?.[k]} over ${rules.caps[k]}); nothing sent`);
  }
}

/**
 * Beta task 1.5: read-a's own checks, before anything is written or sent (its packs are checked as they load: readA.mjs
 * readAPackOf). The form's switch on in this process, the wider list's switch held at the sitting's value, the script the
 * form path runs, the caps only ever lowered, and the form's words the sitting was set for.
 */
export function checkReadASitting({ sitting, script, caps, flags, rules = READ_A_RULES, wordsVersion = FORM_WORDS_VERSION, readWordsVersion = FORM_READ_WORDS_VERSION }) {
  if ((rules.wordsVersion ?? 1) !== wordsVersion) throw new Error(`e2: the sitting ${sitting} was set for the form's words version ${rules.wordsVersion}; this code is version ${wordsVersion}; nothing sent`);
  // review DWB-5: the read's own words, which the sitting measures
  if (rules.readWordsVersion !== readWordsVersion) throw new Error(`e2: the sitting ${sitting} was set for the read's words version ${rules.readWordsVersion}; this code is version ${readWordsVersion}; nothing sent`);
  if (flags?.SHARED_RESEARCH_FORM_MODE !== 'allowlist') throw new Error(`e2: the sitting ${sitting} needs the form's switch on in the exam's process (run form.run.mjs); nothing sent`);
  if (rules.list === 'research' && flags?.SHARED_RESEARCH_UNIVERSE_MODE !== rules.universe) {
    throw new Error(`e2: the sitting ${sitting} needs the wider list's switch held at '${rules.universe}' in the exam's process (mocks.mjs formFlags); it reads '${flags?.SHARED_RESEARCH_UNIVERSE_MODE}'; nothing sent`);
  }
  if (script !== FORM_SCRIPT) throw new Error(`e2: the form path runs the script ${FORM_SCRIPT}, not ${script}; nothing sent`);
  for (const k of ['calls', 'usd', 'searches']) {
    if (!(caps?.[k] <= rules.caps[k])) throw new Error(`e2: the caps of ${sitting} may only be lowered (${k} ${caps?.[k]} over ${rules.caps[k]}); nothing sent`);
  }
}

/**
 * Beta task 1.5, session 2: directions-a's own checks, before anything is written or sent (its pack is checked as it
 * loads: directionsA.mjs directionsCasesOf). The form's, the read's and the area's words the sitting was set for; the
 * form's switch on in this process; the wider list's switch held at the sitting's value; the script the form path runs;
 * the caps only ever lowered. A real run names the sitting's own pack in E2_CASES_FILE (the start note's section 4.2), so
 * every module that reads the cases file at load reads that pack too.
 */
export function checkDirectionsSitting({ sitting, script, caps, flags, mode, rules = DIRECTIONS_A_RULES, casesFile = CASES_FILE, wordsVersion = FORM_WORDS_VERSION, readWordsVersion = FORM_READ_WORDS_VERSION, areaWordsVersion = FORM_AREA_WORDS_VERSION }) {
  checkReadASitting({ sitting, script, caps, flags, rules, wordsVersion, readWordsVersion });
  if (rules.areaWordsVersion !== areaWordsVersion) throw new Error(`e2: the sitting ${sitting} was set for the area's words version ${rules.areaWordsVersion}; this code is version ${areaWordsVersion}; nothing sent`);
  if (mode === 'real' && casesFile !== rules.casesFile) throw new Error(`e2: the sitting ${sitting} runs ${rules.casesFile} (E2_CASES_FILE=${rules.casesFile}); the setting names ${casesFile}; nothing sent`);
}

/** Read-a's counts and page, from every record in the folder (its first tries kept beside, never counted). */
function readAFinish({ dir, sitting, ledgerFile, ledger, guard, stopped, keyStatus, cleared, scrubbed, mode, script, outName, modes, cases, runs, formRules, log }) {
  const read = (f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8'));
  const files = readdirSync(path.join(dir, 'records'));
  const records = files.filter((f) => READ_A_RECORD.test(f)).sort().map(read);
  const foreign = records.filter((r) => (r.runMode ?? 'dry') !== mode || r.mode !== script).map((r) => investigationIdOf(r.caseId, r.run));
  if (foreign.length) throw new Error(`e2: records of another kind of run in "${outName}" (${foreign.join(', ')}); no counts written`);
  const firstTries = files.filter((f) => READ_A_FIRST_TRY.test(f)).sort().map(read);
  const facts = records.map(readAFactOf);
  const readings = readAReadingsOf(facts, { cases, runs });
  const resent = firstTries.map((r) => ({ id: investigationIdOf(r.caseId, r.run), why: resentWhyOf(r, formRules) })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const cost = costOf([...records, ...firstTries]); // review DWB-6: every try's spend, by model
  writeFileSync(path.join(dir, 'facts.json'), json(facts));
  writeFileSync(path.join(dir, 'readings.json'), json({ ...readings, resent, cost }));
  writeFileSync(path.join(dir, 'read-a.md'), readAMarkdown({ readings, facts, cases, ledger: ledger.state, modes, cost, meta: { outName, mode, script, at: new Date().toISOString(), sitting, resent } }));
  log(`[e2] read-a: ${readings.bars.map((b) => `${b.key} ${b.answer} (${b.count} of ${b.of})`).join('; ')}`);
  log(`[e2] guard: ${guard.tally.allowed} requests let through, ${guard.tally.refused.length} refused (${[...new Set(guard.tally.refused)].join(', ') || 'none'})`);
  log(`[e2] ledger: ${ledger.state.calls} calls, $${ledger.state.usd.toFixed(4)}, ${ledger.state.searches} searches; not sent ${ledger.state.notSent.length}`);
  return { dir, sitting, ledgerFile, records, facts, readings, bars: readings.bars, ledger: ledger.state, guard: guard.tally, stopped, keyStatus, cleared, scrubbed, resent };
}

/**
 * Read-b's counts and page (readB.mjs), from every record in the folder (its first tries kept beside, never counted), by
 * case id only; and, apart, the model's own lines for the founder's chat report (for-chat-only.md).
 */
function readBFinish({ dir, sitting, ledgerFile, ledger, guard, stopped, keyStatus, cleared, scrubbed, mode, script, outName, modes, cases, runs, formRules, log }) {
  const read = (f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8'));
  const files = readdirSync(path.join(dir, 'records'));
  const records = files.filter((f) => READ_B_RECORD.test(f)).sort().map(read);
  const foreign = records.filter((r) => (r.runMode ?? 'dry') !== mode || r.mode !== script).map((r) => investigationIdOf(r.caseId, r.run));
  if (foreign.length) throw new Error(`e2: records of another kind of run in "${outName}" (${foreign.join(', ')}); no counts written`);
  const firstTries = files.filter((f) => READ_B_FIRST_TRY.test(f)).sort().map(read);
  const caseOf = new Map(cases.map((c) => [c.id, c]));
  const facts = records.map((r) => readBFactOf(r, caseOf.get(r.caseId) ?? null));
  const readings = readBReadingsOf(facts, { cases, runs, stopped, firstTryFacts: firstTries.map((r) => readBFactOf(r, caseOf.get(r.caseId) ?? null)) });
  const resent = firstTries.map((r) => ({ id: investigationIdOf(r.caseId, r.run), why: resentWhyOf(r, formRules) })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const cost = costOf([...records, ...firstTries]);
  writeFileSync(path.join(dir, 'facts.json'), json(facts));
  writeFileSync(path.join(dir, 'readings.json'), json({ ...readings, resent, cost }));
  writeFileSync(path.join(dir, 'read-b.md'), readBMarkdown({ readings, facts, cases, ledger: ledger.state, modes, cost, meta: { outName, mode, script, at: new Date().toISOString(), sitting, resent } }));
  writeFileSync(path.join(dir, 'for-chat-only.md'), readBChatLinesOf(records, cases));
  log(`[e2] read-b: ${readings.bars.map((b) => `${b.key} ${b.answer} (${b.count} of ${b.of})`).join('; ')}`);
  log(`[e2] guard: ${guard.tally.allowed} requests let through, ${guard.tally.refused.length} refused (${[...new Set(guard.tally.refused)].join(', ') || 'none'})`);
  log(`[e2] ledger: ${ledger.state.calls} calls, $${ledger.state.usd.toFixed(4)}, ${ledger.state.searches} searches; not sent ${ledger.state.notSent.length}`);
  return { dir, sitting, ledgerFile, records, facts, readings, bars: readings.bars, ledger: ledger.state, guard: guard.tally, stopped, keyStatus, cleared, scrubbed, resent };
}

/**
 * Directions-a's readings and page (directionsA.mjs), from every record in the folder (its first tries kept beside,
 * never counted), by case id only; and, apart, the model's own lines for the founder's chat report (for-chat-only.md).
 */
function directionsFinish({ dir, sitting, ledgerFile, ledger, guard, stopped, keyStatus, cleared, scrubbed, mode, script, outName, modes, cases, runs, formRules, log }) {
  const read = (f) => JSON.parse(readFileSync(path.join(dir, 'records', f), 'utf8'));
  const files = readdirSync(path.join(dir, 'records'));
  const records = files.filter((f) => FORM_RECORD.test(f)).sort().map(read);
  const foreign = records.filter((r) => (r.runMode ?? 'dry') !== mode || r.mode !== script).map((r) => investigationIdOf(r.caseId, r.run));
  if (foreign.length) throw new Error(`e2: records of another kind of run in "${outName}" (${foreign.join(', ')}); no counts written`);
  const firstTries = files.filter((f) => FORM_FIRST_TRY.test(f)).sort().map(read);
  const caseOf = new Map(cases.map((c) => [c.id, c]));
  const facts = records.map((r) => directionsFactOf(r, caseOf.get(r.caseId) ?? null));
  const readings = directionsReadingsOf(facts, { cases, runs, stopped });
  const resent = firstTries.map((r) => ({ id: investigationIdOf(r.caseId, r.run), why: resentWhyOf(r, formRules) })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const cost = costOf([...records, ...firstTries]);
  writeFileSync(path.join(dir, 'facts.json'), json(facts));
  writeFileSync(path.join(dir, 'readings.json'), json({ ...readings, resent, cost }));
  writeFileSync(path.join(dir, 'directions-a.md'), directionsMarkdown({ readings, facts, cases, ledger: ledger.state, modes, cost, meta: { outName, mode, script, at: new Date().toISOString(), sitting, resent } }));
  writeFileSync(path.join(dir, 'for-chat-only.md'), directionsChatLinesOf(records, cases));
  log(`[e2] directions-a: ${readings.bars.map((b) => `${b.key} ${b.answer} (${b.count} of ${b.of})`).join('; ')}; reached none ${readings.reachedNone.count} of ${readings.reachedNone.of}`);
  // review A4: the declaration's count (d), a build question when it is not zero
  if (readings.declaration.researchOnlyCandidates.length) log(`[e2] A BUILD QUESTION (the declaration's count (d)): a research-only symbol was offered as a candidate: ${readings.declaration.researchOnlyCandidates.join('; ')}`);
  log(`[e2] guard: ${guard.tally.allowed} requests let through, ${guard.tally.refused.length} refused (${[...new Set(guard.tally.refused)].join(', ') || 'none'})`);
  log(`[e2] ledger: ${ledger.state.calls} calls, $${ledger.state.usd.toFixed(4)}, ${ledger.state.searches} searches; not sent ${ledger.state.notSent.length}`);
  return { dir, sitting, ledgerFile, records, facts, readings, bars: readings.bars, cost, ledger: ledger.state, guard: guard.tally, stopped, keyStatus, cleared, scrubbed, resent, market: modes.marketSnapshot };
}

/**
 * Beta task 1.5, session 2: a dry run's made-up pack in place of a sealed one (form.run.mjs E2_DRY_PACK; the made-up
 * packs are __fixtures__/read-b.made-up.json and __fixtures__/directions-a.made-up.json): the sitting's rules with the
 * pack's file, folder, hash and bytes, so the run checks it as it checks the sealed one. Refused for a real run (and
 * runExam refuses rules passed in for one), and refused under a sealed pack's name: a made-up file never sits there.
 * Review B4: the name is read as Windows opens it (any case; a trailing dot or space and a stream name dropped), and a
 * file whose LF hash is a sealed pack's (`sealed`) is refused under any name. The rules are marked `madeUp`: runExam
 * runs a dry read-b or directions-a on such rules only (review B2).
 */
export function dryPackRulesOf(sitting, file, mode, sealed = SEALED_PACKS_SHA256) {
  if (mode !== 'dry') throw new Error('e2: a made-up pack (E2_DRY_PACK) is for a dry run only; nothing sent');
  const abs = path.resolve(HERE, String(file ?? ''));
  const opened = path.basename(abs).toLowerCase().replace(/:.*$/, '').replace(/[. ]+$/, '');
  if (/^cases\.directions-\d+\.json$/.test(opened)) throw new Error('e2: a made-up pack never takes a sealed pack\'s name; nothing sent');
  const text = readFileSync(abs).toString('utf8').replace(/\r\n/g, '\n');
  const pin = { casesFile: path.basename(abs), casesDir: path.dirname(abs), casesSha256: createHash('sha256').update(text, 'utf8').digest('hex'), casesBytes: Buffer.byteLength(text, 'utf8') };
  if (sealed.includes(pin.casesSha256)) throw new Error('e2: that file is a sealed pack (its SHA-256 is a sealed pack\'s), not a made-up one; nothing sent');
  if (sitting === READ_B_SITTING) return { ...READ_B_RULES, packs: READ_B_RULES.packs.map((p) => ({ ...p, ...pin })), madeUp: true };
  if (isDirectionsSitting(sitting)) return { ...DIRECTIONS_A_RULES, ...pin, madeUp: true };
  throw new Error(`e2: a made-up pack is for read-b or directions-a, not ${sitting}; nothing sent`);
}

/** The first two sittings run cases.json only (E2_CASES_FILE is the form sittings' setting): anything else is refused. */
export function checkOldSittingCases({ sitting, casesFile = CASES_FILE }) {
  if (casesFile !== 'cases.json') throw new Error(`e2: the sitting ${sitting} runs cases.json only, not ${casesFile}; nothing sent`);
}

/** The form sittings' saved market snapshot, beside them (outRoot/sittings/), read by both. */
export const MARKET_SNAPSHOT_FILE = 'form-market-snapshot.json';
export const marketSnapshotFileOf = (outRoot) => path.join(outRoot, 'sittings', MARKET_SNAPSHOT_FILE);

/**
 * The snapshot a form sitting reads: the saved one (real), a fake one written in the folder (dry), or a test's own.
 * `file`: where the saved one is (the form sittings' shared one by default; directions-a's own, in its own folder).
 */
export function formMarketOf({ mode, outRoot, dir, snapshot = null, todayEt = null, file: savedFile = marketSnapshotFileOf(outRoot) }) {
  const covered = (m) => {
    if (todayEt === null) return m;
    const c = snapshotCoverOf(m.snapshot, todayEt);
    if (!c.ok) throw new Error(`e2: the market snapshot covers ${c.from} to ${c.to} with the close of ${c.closeDate}; a sitting on ${c.today} reads through ${c.through ?? 'past the calendar'}; nothing sent`);
    return { ...m, cover: c };
  };
  if (snapshot) return covered({ snapshot: checkSnapshot(snapshot), sha256: snapshotSha256(json(snapshot)), file: null });
  if (mode === 'dry') {
    // the dry run's own snapshot, from the day it runs (so it never goes stale)
    const s = todayEt === null ? fakeMarketSnapshot() : fakeMarketSnapshot({ firstDay: todayEt, closeDate: closeDayBefore(todayEt) });
    const file = path.join(dir, MARKET_SNAPSHOT_FILE);
    writeFileSync(file, json(s));
    return covered({ snapshot: s, sha256: snapshotSha256(json(s)), file });
  }
  const file = savedFile;
  if (!existsSync(file)) throw new Error(file === marketSnapshotFileOf(outRoot) ? `e2: the form sittings read the market from ${file}, saved once before the first of them; it is not there; nothing sent` : `e2: the sitting reads the market from ${file}, its own, saved once after the "go" (E2_SNAPSHOT_SITTING=<sitting> node fetchMarketSnapshot.mjs); it is not there; nothing sent`);
  const text = readFileSync(file, 'utf8');
  return covered({ snapshot: checkSnapshot(JSON.parse(text)), sha256: snapshotSha256(text), file });
}

/** The machine's window, locks and bench, as the real run reads them (test rows pass their own). */
export const REAL_WORLD = Object.freeze({
  locksOf: (dir) => otherLocks(dir),
  windowOf: () => investigationWindow(),
  sendWindowOf: () => windowAt(),
  benchOf: () => benchLock(benchDirOf()),
  sleep: (ms) => sleep(ms),
  // `parents`: the machine's output folders (a test row passes its own, so the sitting this glue hands on is pinned)
  realRunsElsewhereOf: (root, sitting, parents = outputParents()) => realRunsElsewhere(root, parents, sitting),
});

/** Before each send (seam.canSend) and each action (canAct): null, or why not — the window, then the bench's save. */
export function sendGateOf(world) {
  return () => (!world.sendWindowOf().open ? 'window' : (world.benchOf().live ? 'bench' : null));
}

/**
 * Before each investigation of a real run: wait (a minute at a time, up to `waitMinutes`) for the window to be open for
 * the lookahead and the bench's save to be over; then look for another run's lock again, after the wait.
 */
export async function preflight({ id, dir, waitMinutes, log, world }) {
  for (let waited = 0; ; waited += 1) {
    const w = world.windowOf();
    const b = world.benchOf();
    if (w.open && !b.live) break;
    if (waited >= waitMinutes) throw new Error(`e2: waited ${waitMinutes} minutes (${w.open ? "the bench's save" : w.why}); stopped before ${id}`);
    if (waited % 10 === 0) log(`[e2] ${id}: waiting — ${w.open ? `the bench's save holds ${b.file}` : w.why}`);
    await world.sleep(60_000);
  }
  const locks = world.locksOf(dir);
  if (locks.length) throw new Error(`e2: another run's lock is there (${locks.join(', ')}); stopped before ${id}`);
}

/**
 * Did a search of this investigation time out? The search client's own words for a timeout (api/helpers/exaClient.js:
 * `throw new Error('Exa timeout')`, the one error it raises on an abort; it carries no code), as the exam stored them.
 */
export function searchTimedOutOf(record) {
  return (record?.steps ?? []).some((s) => (s.searches ?? []).some((x) => x?.sent && x.error && String(x.error?.message ?? x.error) === 'Exa timeout'));
}

/**
 * Whether an entry holds the wider list's switch (review B2): the flags it hands in read a value no sitting holds when
 * the exam's seam is set to it, and the route's own read (sessionUniverse.js universeModeNow) follows the seam to 'off'
 * and to 'on' (the refuter's NEW-2: an entry that hands in the exam's flags but leaves the route on main's literal).
 * `routeModeNow` is for the row only. The seam is left at the last value tried: the caller sets it after.
 */
export function holdsSwitchOf(flags, routeModeNow = universeModeNow) {
  seam.universeMode = 'held-by-the-exam';
  const handed = flags?.SHARED_RESEARCH_UNIVERSE_MODE === 'held-by-the-exam';
  const route = ['off', 'on'].map((v) => { seam.universeMode = v; return routeModeNow() === v; }).every(Boolean);
  return handed && route;
}

/**
 * Why a form was sent again, read from its first try (beta task 1.3: each listed under its true reason): a search that
 * timed out, or a model reply the route's time limit cut (a 504, the declaration's section 2; formCounts.mjs
 * replyCutOf). A first try that shows neither says so.
 */
export function resentWhyOf(firstTry, rules = null) {
  if (searchTimedOutOf(firstTry)) return 'a search timed out';
  // beta task 1.5: a sitting with the 504 rule names every 504, as the run named it when it sent the form again
  const any504 = rules?.resendAny504 ? route504Of(firstTry) : null;
  if (any504) return `the route answered a 504 (${any504})`;
  // beta task 1.5, session 2: read-b sends again an unplayable run whose read failed: answered 200 with a failed read, or
  // (review A11 and C2) a read answered neither 200 nor 504 (a 504 is named above), in the words the run logged
  if (rules?.resendFailedRead && firstTry?.read?.route?.failed) return `the read failed (${firstTry.read.route.failed})`;
  const readNotCounted = rules?.resendFailedRead ? readAFactOf(firstTry).incomplete : null;
  if (readNotCounted && /^read: /.test(readNotCounted)) return `the read failed (${readNotCounted})`;
  const cut = replyCutOf(firstTry);
  return cut ? `the route's time limit cut the model's reply (${cut})` : 'neither a search timeout nor a model reply the route\'s time limit cut shows in its first try';
}

/** Why an investigation's record must not be kept as done: the run halted, or the window or the bench's save cut it. */
export function haltOf(record) {
  if (seam.halt) return `halted_${seam.halt}`;
  const stop = String(record?.stop ?? '');
  return /^(halted_|not_sent_(window|bench|halted)$|research_list_not_held_)/.test(stop) ? stop : null;
}

/**
 * A real E2 run's ledger or folder of the same sitting in another checkout (the main one, or another worktree): every
 * real run's ledger and folders of one sitting must live in one place, or a run started elsewhere would begin with fresh
 * caps (review E2F-5). `outRoot`: this sitting's root here. Only the same sitting's root is looked at in each checkout:
 * the first sitting's ledger and folders elsewhere never stop a later sitting (section 5), and the first sitting looks
 * exactly where it did before.
 */
/** Two folders are one when their resolved paths match, case aside (Windows). */
export const sameFolder = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
export function realRunsElsewhere(outRoot, parents = outputParents(), sitting = FIRST_SITTING) {
  const hits = [];
  for (const parent of parents) {
    const root = sittingRootOf(path.join(parent, 'agent-evals', EXPERIMENT), sitting);
    if (sameFolder(root, outRoot)) continue;
    const ledger = path.join(root, 'real-ledger.json');
    if (existsSync(ledger)) hits.push(ledger);
    hits.push(...realFoldersOf(root));
  }
  return hits.map((p) => p.replace(/\\/g, '/'));
}

/** Every folder under the output root whose modes.json says it holds a real run. */
export function realFoldersOf(root) {
  let names = [];
  try { names = readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { names = []; }
  return names.map((n) => path.join(root, n)).filter((d) => {
    try { return JSON.parse(readFileSync(path.join(d, 'modes.json'), 'utf8')).mode === 'real'; } catch { return false; }
  });
}
