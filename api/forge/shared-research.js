// api/forge/shared-research.js
//
// Shared Research "Work an idea" — THE ROUTE (spec of record
// docs/specs/20261109_SHARED_RESEARCH_B1_B2_BUILD_SPEC_V1_2.md §6, §15). One
// file: GET reads (`?sessionId=` one investigation; `?list=open` the open ones;
// `?list=explore` Explore's read, B6a X-1),
// POST actions `frame | open | step | close | adopt`. DARK: with
// SHARED_RESEARCH_MODE 'off' every request answers 404 disabled before auth and
// before any read (api/_utils/sharedResearch/gate.js).
//
// What a client can never supply (spec STOP list, contract §5): an origin, an
// evidence ref, a finding, a summary, a kept-findings list, a symbol key, the
// list marker or an `attribution` block. None of those names is read from a
// request body here; every one is derived on the server.
//
// One retrieval and one model turn per step at most (R5); the turn is validated
// (stepSchema.js) and persisted in one transaction (store.js recordStep). Every
// model call is shadow-logged with its usage, attempts and cost, awaited the
// api/agent/chat.js way (BUILD_RULES §5).
//
// THE METHOD (KB-1, Amendment A §A4): an investigation selects its method once
// (method.js selectMethod: `frame` for own words, `open` for a story or a
// drop), with the gate's verified uid — never a body field. Every model turn
// (the frame and each step) re-checks the session's stamp (effectiveMethodFor)
// before its prompt is built, runs on the method that answers, and records it
// on its partner exchange; the shadow log carries it on every call record.
//
// THE UNIVERSE (research universe Build 3b): a new investigation is stamped at open with the list it works on
// (sessionUniverse.js universeStampFor: the research list for a player the switch admits, else no stamp). Every
// helper that takes a universe is handed the SESSION's (universeOf), names are read through the session's name
// source (researchRows.js namesFor), and a research session's answers carry its stored rows with a research
// company's numbers. A session with no stamp is a game-list session: every answer, prompt and write as before.
//
// THE FIVE QUESTIONS (Amendment C, B7a): SHARED_RESEARCH_QUESTIONS_MODE is read ONCE per request, after the gate
// (gate.js sharedResearchQuestionsMode), and handed to every card context the request builds — the reads, the step's
// admission and landing, the card op, the save and Explore's read (`frame`). Off, nothing changes (N-2): `question`
// answers as an unknown action, a `find_against` step as an unknown goal. On, every builder answer carries the five
// questions, a completed step stores its report, and an own-words investigation may hold its question (`question`).
//
// INVITED PLAYERS (beta task 2.4, rulings R1 to R10 of 17 Dec 2026): a player the gate admits from INVITED_PLAYER_UIDS
// (on the form's switch only) is served by handleInvited, near the end of this file: the form, the plan and the notice,
// the notice checked first, every answer cut to the player's view. Everyone else's answers are as before.

import { randomUUID } from 'node:crypto';
import { waitUntil } from '@vercel/functions';
import { getFirebaseAdmin } from '../_utils/firebaseAdmin.js';
import { logConversation } from '../_utils/shadowLogger.js';
import { isValidForgeId } from '../_utils/idValidation.js';
import { buildFinding, FINDING_ID_PREFIX, FINDINGS_MAX, isHostId, isUuid, currentFindingsOf, normalizeQuestion } from '../_utils/researchRecords/model.js';
import { recordTurnOutcome } from '../_utils/researchRecords/store.js';
import { ENTRY_ITEM_RECORD_KINDS, STEP_INTENTS, CLOSE_REASONS } from '../../src/constants/sharedResearch.js';
import { STORY_RECORD_KINDS, EXPLORE_RECORD_KIND } from '../../src/constants/sharedResearch.js';
import { BUILD_INTENT, BUILD_GOALS, THESIS_PARTS, PICK_PARTS, CARD_OPS } from '../../src/constants/sharedResearch.js';
import { gateSharedResearchRoute, sendSharedResearchError, isPlansRequest } from '../_utils/sharedResearch/gate.js';
import { sharedResearchBuilderMode } from '../_utils/sharedResearch/gate.js';
import { sharedResearchQuestionsMode } from '../_utils/sharedResearch/gate.js';
import { stepReportOf } from '../_utils/sharedResearch/questions.js';
import { QUESTION_SCHEMA, QUESTION_MODEL_MS, proposedQuestionOf, playerQuestionOf } from '../_utils/sharedResearch/investigationQuestion.js';
import {
  shapeOf, openingCardOf, builderQuestionOf, cardContextOf, thesisViewOf, isGoalOffered, applyProposals, blockedNow,
} from '../_utils/sharedResearch/thesis.js';
import { steeringGoalsOf, standingCardOf } from '../_utils/sharedResearch/thesis.js';
import {
  buildSchemaOf, schemaKeyOf, turnShapeOf, validateBuildTurn, buildCandidateNamesOf, builderFallbackReplyOf,
} from '../_utils/sharedResearch/thesisSchema.js';
import {
  refuse, cleanPlayerText, exchangeOf, sessionViewOf, quotaViewOf, latestLinesOf, OBSERVATION_MAX, DIRECTION_MAX,
  methodChangeOf, retainedRetrievalOf,
} from '../_utils/sharedResearch/session.js';
import {
  readRankedAgent, partnerNameOf, beginFraming, recordFrame, noteFrameFailure, readOwnedSession, readInvestigation,
  readStory, readDrop, readStoredFacts, readRankingRows, openFromItem, openFromFraming, beginStep, recordStep,
  failStep, closeInvestigation, normalizeAdoption, adoptIdea, readQuota, listOpen, readPrevious, AGENTS_COLLECTION, SHARED_RESEARCH_ADAPTER,
  openOwnWords, applyCard, adoptThesis,
} from '../_utils/sharedResearch/store.js';
import { beginQuestionProposal, recordQuestion } from '../_utils/sharedResearch/store.js';
// beta task 1.2, the research form (slice A): dark behind SHARED_RESEARCH_FORM_MODE
import { FORM_SCHEMA_ID, FORM_SHAPE, FORM_INTENT, FORM_STEP_MAX, FORM_STEP_OUTPUT_TOKENS } from '../../src/constants/sharedResearch.js';
// beta task 1.5, a typed direction as a way in: the read step (its own request) and the area step, on the form's switch
import { FORM_READ_MODEL_MS, FORM_READ_OUTPUT_TOKENS } from '../../src/constants/sharedResearch.js';
import { recordRead, closeThrownFormStep } from '../_utils/sharedResearch/store.js';
import { awaitingReadOf, formReadOf, formViewOf, searchedUrlsOf } from '../_utils/sharedResearch/form.js';
import { buildFormReadSystemPrompt, renderFormReadUser } from '../_utils/sharedResearch/formPrompt.js';
import { FORM_READ_SCHEMA, FORM_AREA_SCHEMA } from '../_utils/sharedResearch/formSchema.js';
import { formRouteOf, threwRouteOf } from '../_utils/sharedResearch/formRoute.js';
import { sharedResearchFormOnFor } from '../_utils/sharedResearch/gate.js';
import { shapeIn } from '../_utils/sharedResearch/store.js';
import { etDateOf } from '../_utils/sharedResearch/session.js';
import {
  readFormInput, openingFormOf, chooseIn, formStepKindOf, openFieldsOf, checkFormTurn, settleFormStep, withNotes, failedFormStep, formSymbolsOf, formFindingIdsOf,
  earningsWithMapOf,
} from '../_utils/sharedResearch/form.js';
import { buildFormSystemPrompt, renderFormUser, formFocusOf } from '../_utils/sharedResearch/formPrompt.js';
import { FORM_SCHEMAS } from '../_utils/sharedResearch/formSchema.js';
import { readEarningsDates, readLastClose } from '../_utils/sharedResearch/formMarket.js';
import { peerMapPeersOf, peerMapSymbolsOf } from '../_utils/sharedResearch/peerMap.js';
import { readExploreStory, readExploreInvestigations, readExploreAgent, readEquippedList } from '../_utils/sharedResearch/store.js';
// beta task 2.1, the plan file: on the form's own switch
import { savePlan, listPlans, readPlan, stopPlan } from '../_utils/ideaPlans/store.js';
// beta task 2.3, session 2: the player's monthly ledger, on the form's paid steps (the writers reserve and settle);
// here, the step's request ceiling and the count of refused steps
import { FieldValue } from 'firebase-admin/firestore';
import { formRequestOverOf } from '../_utils/sharedResearch/formSpend.js';
import { countPlayerSpendRefusal, COUNTED_REFUSAL_CODES } from '../_utils/playerSpend/refusals.js';
import { acceptNotice, assertNoticeAccepted, readNotice, noticeViewOf } from '../_utils/invitedPlayers/notice.js';
import { playerResponseOf } from '../_utils/invitedPlayers/playerView.js';
// beta task 2.2, session 2: the event record's builders, handed to the six writers on the form's own actions only
import {
  openedEventsOf, readEventsOf, stepEventsOf, failedStepEventsOf, planFollowedEventOf, planStoppedEventOf,
} from '../_utils/ideaEvents/model.js';
import { namesInScopeOf, openingFindingsOf, dropTextOf, dropTopicOf, storedRowsOf } from '../_utils/sharedResearch/opening.js';
import { companiesOf, projectionOf, resolveSymbol, splitRole, answerStaleOf, nameAsTickerOf } from '../_utils/sharedResearch/companies.js';
import { universeOf, universeStampFor, isResearchSession } from '../_utils/sharedResearch/sessionUniverse.js';
import { namesFor, researchRowsFor } from '../_utils/sharedResearch/researchRows.js';
import { adoptPreviewOf, isPreviewRev } from '../_utils/sharedResearch/adoptPreview.js';
import { buildFrameSystemPrompt, renderFrameUser, buildStepSystemPrompt, renderStepUser, targetBlockOf } from '../_utils/sharedResearch/stepPrompt.js';
import { buildBuildSystemPrompt, renderBuildUser } from '../_utils/sharedResearch/stepPrompt.js';
import { buildQuestionSystemPrompt } from '../_utils/sharedResearch/stepPrompt.js';
import { STEP_SCHEMA, FRAME_SCHEMA, validateFrame, validateStepTurn } from '../_utils/sharedResearch/stepSchema.js';
import { fitPrompt } from '../_utils/sharedResearch/promptBudget.js';
import { runTurn } from '../_utils/sharedResearch/modelTurn.js';
import { retrieve, queryOf } from '../_utils/sharedResearch/retrieval.js';
import { BASELINE, selectMethod, effectiveMethodFor, citedSourceOf, methodRefOf } from '../_utils/sharedResearch/method.js';
import { FORM_STEP_CALLS_PER_DAY } from '../../src/constants/sharedResearch.js';
import { isRunOrigin, runOfferOf, runLogLineOf } from '../_utils/directionPlans/run.js';
import { readRun, runAnswerOf, runStartOf, formDayStartOf } from '../_utils/directionPlans/store.js';
import { advanceRun } from '../_utils/directionPlans/advance.js';
import { runFailureLineOf } from '../_utils/directionPlans/lines.js';
import { readPlansTab, readTabDay } from '../_utils/directionPlans/tab.js';
import { readTabOffers } from '../_utils/directionPlans/offers.js';
import { planPatternStateOn } from '../_utils/directionPlans/rowPatterns.js';
import { planTrackedNumbersOn } from '../_utils/directionPlans/rowTracking.js';
import { rowTrackingOf } from '../_utils/planTracking/reader.js';
import { planRowOf, ownReportDaysOf, longerReadNeededOf, SPAN_REPORT_READ_DAYS } from '../_utils/directionPlans/row.js';
import { startedFromOf } from '../_utils/directionPlans/startedFrom.js';
import { pageFormOf, pagePictureOf, pagePlanOf, pageReplayOf } from '../_utils/directionPlans/pageCheckDay.js';
import { followUntilOf } from '../_utils/directionPlans/followUntil.js';
import { readRiskNight } from '../_utils/directionPlans/source.js';
// plain plan ideas, Part B (dark: src/config/plainLinesFlags.js, read through gate.js at call time)
import { plainQuestionsOn, plainTestsOn } from '../_utils/plainLines/gate.js';
import { runPlainStage } from '../_utils/plainLines/stage.js';
import { plainViewOf } from '../_utils/plainLines/view.js';
import { reservePlainLines, recordPlainLines } from '../_utils/sharedResearch/store.js';
import { pictureAnswerOf } from '../_utils/planPicture/answer.js';
import { panelAnswerOf, panelActionOf, rowCheckOf, startDayOf, atFollowOf, readRowPattern } from '../_utils/planUpdates/answer.js';

export const config = { maxDuration: 30 };

/** B6c Q-4: a session its save closed — `completed`, carrying its adoption's list (written with the record's `saved_to_list`). */
const isSavedSession = (session) => session?.status === 'completed' && typeof session.adoption?.watchlistId === 'string' && session.adoption.watchlistId.length > 0;

/** Timing inside the 30 s function (routine 10, §6.4): persistence starts by 28 s; the model waits at most 25 s, 16 s after a retrieval. */
export const DEADLINE_MS = 28_000;
export const MODEL_MS = 25_000;
export const MODEL_AFTER_RETRIEVAL_MS = 16_000;
/** The shadow log's in-request settle cap where the runtime has no keep-alive (api/agent/chat.js SHADOW_LOG_CAP_MS). */
export const SHADOW_LOG_CAP_MS = 2_000;
/** …clamped to this absolute point from the request's start (chat.js SHADOW_SETTLE_DEADLINE_MS; review C3). */
export const SETTLE_DEADLINE_MS = 29_000;

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const newFindingId = () => `${FINDING_ID_PREFIX}${randomUUID()}`;

// ── the shadow log (spec §6.9; BUILD_RULES §5 — awaited, never fire-and-forget) ──

const VERCEL_REQUEST_CONTEXT = Symbol.for('@vercel/request-context');
const hasRuntimeWaitUntil = () => typeof globalThis[VERCEL_REQUEST_CONTEXT]?.get?.()?.waitUntil === 'function';
/** Start one log write: the runtime keeps it alive (null), or the caller settles the returned promise before answering. */
export function captureLog(record) {
  const write = Promise.resolve().then(() => logConversation(record)).then((persisted) => {
    if (persisted !== true) console.warn('[shared-research] shadow record NOT persisted — session:', record?.sessionId ?? null);
    return persisted === true;
  }).catch((err) => {
    console.warn('[shared-research] shadow record threw — session:', record?.sessionId ?? null, err?.message || err);
    return false;
  });
  try {
    if (hasRuntimeWaitUntil()) { waitUntil(write); return null; }
  } catch (err) {
    console.warn('[shared-research] waitUntil unusable — settling in-request:', err?.message || err);
  }
  return write;
}
/** Settle a capture the runtime did not take, under the cap and never past `deadlineAt` (after the answer is composed). */
async function settle(pending, deadlineAt = null) {
  if (!pending) return;
  const wait = Math.max(0, Math.min(SHADOW_LOG_CAP_MS, deadlineAt === null ? SHADOW_LOG_CAP_MS : deadlineAt - Date.now()));
  let timer = null;
  await Promise.race([pending, new Promise((r) => { timer = setTimeout(r, wait); })]);
  if (timer) clearTimeout(timer);
}
/**
 * The shadow record for one model call (§6.9's fields, inside the record logConversation already takes). `method`:
 * the turn's effective method (KB-1) — its id, version, hash and source, on every record, failures included.
 */
function modelCallRecord({ uid, session, stepId = null, intent, turn, retrieval = null, outcome, failureReason = null, notes = [], method = BASELINE, goal = null, part = null, schema = null }) {
  return {
    userId: uid, agentId: session?.attribution?.agentId ?? null, battleId: null, archetype: null,
    gameMode: 'shared_research', sessionId: session?.sessionId ?? null, researchWorkId: session?.researchWorkId ?? null,
    stepId, intent, model: turn?.model ?? null, attempts: turn?.attempts ?? 0, usage: turn?.usage ?? null,
    tokenUsage: turn?.usage ?? null, costUsd: turn?.costUsd ?? null, elapsedMs: turn?.elapsedMs ?? null,
    retrieval: retrieval ?? { calls: 0, costDollars: 0, elapsedMs: 0 },
    methodId: method.id, methodVersion: method.version, methodSha256: method.sha256, methodSource: method.source === 'kb' ? 'kb' : 'baseline',
    outcome, failureReason,
    validationNotes: Array.isArray(notes) ? notes.slice(0, 40) : [], // e.g. a withheld summary (spec §16 FQ-5; §11.4 measures)
    ...(goal ? { goal, part, ...(schema ? { schema } : {}) } : {}), // a thesis builder step's goal and the schema it was asked in (Amendment B §B6 measures; refuter SPL-5); never on a ledger record
  };
}

// ── shared answer parts ──────────────────────────────────────────────────────

/**
 * The symbols a model answer resolves (candidates, and company names written as tickers) — their names are read for the
 * identity check. Build 3b: in the session's universe; on a research session a name is read as a ticker only in
 * capitals, and a name the lookup finds counts too, so its company name is read before the validator runs.
 */
function candidateSymbolsOf(output, universe) {
  const pairs = [
    ...(Array.isArray(output?.findings) ? output.findings : []).map((f) => [f?.symbolCandidate, f?.companyName]),
    ...(Array.isArray(output?.companies) ? output.companies : []).map((c) => [c?.symbolCandidate, c?.companyName]),
  ];
  const byName = (n) => (typeof universe.lookupName === 'function' && typeof n === 'string' ? universe.lookupName(n) : null);
  return [...new Set(pairs.flatMap(([c, n]) => [resolveSymbol(c, universe), nameAsTickerOf(n, universe), byName(n)]).filter(Boolean))];
}

/** The names a record's companies need: the symbols of its current relationship and product findings. */
const companySymbolsOf = (record) => [...new Set(currentFindingsOf(record).filter((f) => (f.kind === 'relationship' || f.kind === 'product') && f.symbol).map((f) => f.symbol))];
async function companiesFor(db, record, session) {
  if (!record) return { supported: [], leads: [] };
  return companiesOf(record, { universe: universeOf(session), names: await namesFor(db, companySymbolsOf(record), session) });
}
/**
 * The stored rows. A game-list session: the names in scope, as PR A reads them (unchanged). A research session (Build 3b
 * section 6): the names in scope and the idea's supported companies, a research company's numbers fetched (`fetch`) or
 * read as kept (`fetch` null) — researchRows.js.
 */
async function storedRowsFor(db, session, { record = null, companies = null, fetch = null } = {}) {
  if (isResearchSession(session)) {
    const names = companies ? Object.fromEntries(companies.supported.map((c) => [c.symbol, c.name])) : {};
    return researchRowsFor(db, { session, record, companies, names, fetch });
  }
  const names = Array.isArray(session?.entry?.names) ? session.entry.names : [];
  return names.length ? storedRowsOf(names, await readRankingRows(db, names)) : [];
}
/** Build 3b section 6: a step starts a research fetch only this long after it began, and aborts it before the deadline. */
export const RESEARCH_FETCH_START_BY_MS = 18_000;
export const RESEARCH_FETCH_ABORT_AT_MS = 26_000;
/**
 * What a research row's fetch is handed: the EODHD key read now, the network, the clock. From the request's start `t0`
 * (a read, an open or a step — review L2-5) no fetch starts past RESEARCH_FETCH_START_BY_MS, and one under way is aborted
 * at RESEARCH_FETCH_ABORT_AT_MS, so the answer still leaves inside the function's time (an aborted request is stored as
 * Build 2's network_error, so that company's numbers wait a day for their next try).
 */
function researchFetchOf(t0) {
  const apiKey = typeof process !== 'undefined' ? process.env?.EODHD_API_KEY : undefined;
  const abortAt = t0 + RESEARCH_FETCH_ABORT_AT_MS;
  return {
    apiKey, now: () => new Date(), deadlineAt: t0 + RESEARCH_FETCH_START_BY_MS,
    fetchImpl: (url, opts) => globalThis.fetch(url, { ...opts, signal: AbortSignal.timeout(Math.max(1, abortAt - Date.now())) }),
  };
}
/**
 * A research session's step answer carries its stored rows (the client's builder shows them); a game-list session's
 * carries none, as before. The step is already saved: a failure here leaves the rows out of this answer (the next read
 * shows them) and never fails it (review L2-6).
 */
async function researchRowsPart(db, session, record, companies, t0) {
  if (!isResearchSession(session)) return {};
  try {
    return { storedRows: await storedRowsFor(db, session, { record, companies, fetch: researchFetchOf(t0) }) };
  } catch (err) {
    console.warn('[shared-research] research rows left out of a step answer:', err?.message || err);
    return {};
  }
}
const answer = async (res, status, body, pending = null, deadlineAt = null) => {
  await settle(pending, deadlineAt);
  return res.status(status).json(body);
};

// ── GET ───────────────────────────────────────────────────────────────────────

async function handleGet(req, res, { db, uid, frame = false, invited = false }) {
  const t0 = Date.now();
  const nowIso = new Date(t0).toISOString();
  // plans from a direction (session 1): the run's own light read, only for a caller the form's switch admits and only
  // when no list is asked for (off, or with a list: the request goes on below exactly as before). It is read often, so
  // it does not read the day's counts. An invited player reads it only once the notice is accepted.
  if (typeof req.query?.runId === 'string' && req.query?.list === undefined && (invited || sharedResearchFormOnFor(uid))) return readRunOp(req, res, { db, uid, invited, nowMs: t0 });
  // plans from a direction (session 2): the Plans tab's one read, only for a caller the form's switch admits; for any
  // other caller `plans` is an unknown list and the request goes on below exactly as before
  if (req.query?.list === 'plans' && (invited || sharedResearchFormOnFor(uid))) return readTabOp(res, { db, uid, invited, nowMs: t0 });
  // the plan page (session 2): one plan's or one finished form's picture, by its id, only when no list, run or session is asked for
  if (typeof req.query?.picture === 'string' && req.query?.list === undefined && req.query?.runId === undefined && req.query?.sessionId === undefined) return readPictureOp(req, res, { db, uid, invited, nowMs: t0 });
  // the update panel (beta task 3.3): one plan's panel, by the plan's id, only for a caller the form's switch admits and
  // only when no list, run, session or picture is asked for; for any other caller the request goes on below exactly as before
  if (typeof req.query?.panel === 'string' && req.query?.list === undefined && req.query?.runId === undefined && req.query?.sessionId === undefined && req.query?.picture === undefined && (invited || sharedResearchFormOnFor(uid))) return readPanelOp(req, res, { db, uid, invited, nowMs: t0 });
  const day = await readQuota(db, { uid, nowIso });
  if (req.query?.list === 'open') {
    // beta task 2.4: a finished form is left out for a caller the form's switch admits (ruling R10); an invited player's
    // list also carries the notice, its version and whether they accepted it (ruling R6), and holds forms only (the
    // review's IPA-3: an older session of theirs would open as a missing one)
    const open = await listOpen(db, { uid, leaveDone: invited || sharedResearchFormOnFor(uid), formsOnly: invited });
    if (invited) return res.status(200).json({ open, quota: quotaViewOf(day), notice: await readNotice(db, { uid }) });
    return res.status(200).json({ open, quota: quotaViewOf(day) });
  }
  // B6a X-1: Explore's one read — the day's quota and, per Explore story investigated, its open and last-ended
  // investigation (api/_utils/sharedResearch/explore.js). No write. B6c X-9: and the player's agent (null when none;
  // nothing refused for it), read in parallel. A failing agents query fails the read, as any of its reads would (H-6).
  // Beta task 2.4 (ruling R2): Explore is an older action; an invited player's `list=explore` is read as an unknown list.
  if (req.query?.list === 'explore' && !invited) {
    const [items, agent] = await Promise.all([readExploreInvestigations(db, { uid, frame }), readExploreAgent(db, { uid })]);
    return res.status(200).json({ quota: quotaViewOf(day), items, agent });
  }
  const sessionId = invited ? invitedIdOf(req.query?.sessionId) : req.query?.sessionId;
  if (!isHostId(sessionId)) throw refuse(400, 'invalid_request');
  const { session, record } = await readInvestigation(db, { uid, sessionId });
  // beta task 2.4: an invited player reads research forms only; any other session answers as a missing one
  if (invited && shapeIn(session) !== FORM_SHAPE) throw refuse(404, 'session_not_found');
  const lines = latestLinesOf(session);
  const companies = await companiesFor(db, record, session);
  // beta task 1.2: a research form's session reads back its form (none exists while the form's switch has never been on)
  if (shapeIn(session) === FORM_SHAPE) {
    const form = formViewOf(session.form ?? null);
    // plain plan ideas, Part B (dark): the plan's plain lines, sent beside the form and never inside it, only while each
    // was written from the stored line as it is now (plainLines/view.js plainViewOf), and the plain test only with the
    // switch at 'both'. The switch off, or no line to show: the key is not there and the answer is exactly as before. The
    // stored record itself is never sent.
    const plain = plainQuestionsOn()
      ? plainViewOf({ plainLines: session.plainLines, wrongIf: session.form?.fields?.wrongIf, question: session.form?.fields?.question, tests: plainTestsOn() })
      : null;
    return res.status(200).json({
      session: sessionViewOf(session), record: projectionOf(record, { lines, nowIso }), companies,
      // the page of a plan to choose reads this: a check day that has passed is left out (directionPlans/pageCheckDay.js), for a caller the
      // form's switch admits; with the switch off the form is answered exactly as before
      form: invited || sharedResearchFormOnFor(uid) ? pageFormOf(form, etDateOf(nowIso)) : form,
      next: session.form?.next ?? null, quota: quotaViewOf(day),
      ...(plain ? { plain } : {}),
    });
  }
  if (shapeOf(session) === 'builder') {
    // Amendment B §B4.4: the card and its choices; no adoptPreview — the card is the preview.
    return res.status(200).json({
      session: sessionViewOf(session),
      record: projectionOf(record, { lines, nowIso }),
      companies,
      thesis: thesisFor(session, record, companies, frame),
      storedRows: await storedRowsFor(db, session, { record, companies, fetch: researchFetchOf(t0) }),
      previous: await readPrevious(db, { uid, session }),
      quota: quotaViewOf(day),
      // B6c, the founder's Q-4: on a SAVED thesis only, the list "Use it in my next game" would replace — or the saved
      // list itself, when it is already equipped — so the saved screen says which (store.js equippedListOf, with Q-3).
      // One agents query, read for this case only; every other answer is unchanged.
      ...(isSavedSession(session) ? { equippedList: await readEquippedList(db, { uid }) } : {}),
    });
  }
  return res.status(200).json({
    session: sessionViewOf(session),
    record: projectionOf(record, { lines, nowIso }),
    companies,
    adoptPreview: record ? adoptPreviewOf(record, { companies, lines }) : null,
    storedRows: await storedRowsFor(db, session, { record, companies, fetch: researchFetchOf(t0) }),
    previous: await readPrevious(db, { uid, session }), // spec §16 FQ-1: "Open the earlier one"
    quota: quotaViewOf(day),
  });
}

// ── frame (spec §6.3) ─────────────────────────────────────────────────────────

async function handleFrame(body, res, { db, uid }) {
  const t0 = Date.now();
  const settleBy = t0 + SETTLE_DEADLINE_MS;
  const observation = cleanPlayerText(body.observation, OBSERVATION_MAX);
  if (!observation) throw refuse(400, 'invalid_observation');
  if (!isValidForgeId(body.requestId)) throw refuse(400, 'invalid_request');
  const agent = await readRankedAgent(db, uid);
  if (!agent) throw refuse(503, 'attribution_unavailable');
  const nowIso = new Date().toISOString();
  const playerExchange = exchangeOf({ who: 'player', kind: 'observation', text: observation, at: nowIso });
  // The method, selected once for this investigation (own words: the KB consumer's, for the gate's uid). A retried
  // requestId finds its session, which keeps the stamp it was created with: this selection is then not written.
  const selected = selectMethod({ entryKind: 'observation', uid, nowIso });
  const begun = await beginFraming(db, { uid, requestId: body.requestId, observation, playerExchange, sessionId: randomUUID(), nowIso, method: selected.stamp });
  const { session } = begun;
  const quota = quotaViewOf(begun.day);
  if (!begun.run) {
    return res.status(200).json({ sessionId: session.sessionId, status: session.status, frame: sessionViewOf(session).frame, quota });
  }
  // The framing is a turn too: it runs on the method the SESSION's stamp answers for now — never on the selection
  // above when the session already held a stamp (a baseline stamp is never upgraded).
  const { method } = effectiveMethodFor({ stamp: session.method, uid });
  const budgetMs = Math.min(MODEL_MS, DEADLINE_MS - (Date.now() - t0)); // the frame's model inside the same deadline (review C3)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.max(0, budgetMs));
  let turn;
  try {
    turn = await runTurn({
      kind: 'frame', system: buildFrameSystemPrompt({ partnerName: partnerNameOf(agent), method }),
      user: renderFrameUser({ observation: session.entry?.observation ?? observation, universe: universeOf(session) }), schema: FRAME_SCHEMA,
      signal: controller.signal, deadlineAt: Date.now() + budgetMs,
    });
  } finally {
    clearTimeout(timer);
  }
  // a framing runs before open, so on the game list (the universe is stamped at open: Build 3b)
  const checked = turn.ok ? validateFrame(turn.output, { partnerName: partnerNameOf(agent), universe: universeOf(session) }) : null;
  const doneIso = new Date().toISOString();
  if (!turn.ok || !checked.ok) {
    const reason = turn.ok ? `invalid_${checked.rule}` : turn.reason;
    await noteFrameFailure(db, { uid, sessionId: session.sessionId, reason, nowIso: doneIso });
    const pending = captureLog(modelCallRecord({ uid, session, intent: 'frame', turn, outcome: 'failure', failureReason: reason, method }));
    return answer(res, turn.reason === 'aborted' ? 504 : 200, { sessionId: session.sessionId, status: 'framing', error: 'frame_failed', reason, quota }, pending, settleBy);
  }
  const partnerExchange = exchangeOf({ who: 'partner', kind: 'frame', text: checked.frame.question, at: doneIso, method: methodRefOf(method) });
  let stored;
  try {
    stored = await recordFrame(db, { uid, sessionId: session.sessionId, frame: checked.frame, partnerExchange, attempts: turn.attempts, nowIso: doneIso });
  } catch (err) {
    // The call was paid: its record is written even when the frame's write is not (review C4).
    await settle(captureLog(modelCallRecord({ uid, session, intent: 'frame', turn, outcome: 'failure', failureReason: 'persist_failed', method })), settleBy);
    throw err;
  }
  const pending = captureLog(modelCallRecord({ uid, session, intent: 'frame', turn, outcome: 'completion', method }));
  return answer(res, 200, { sessionId: stored.sessionId, status: stored.status, frame: sessionViewOf(stored).frame, quota }, pending, settleBy);
}

// ── open (spec §4.2, §6.3) ───────────────────────────────────────────────────

const built = (raws, nowIso) => raws.map((raw) => buildFinding(raw, { findingId: newFindingId(), nowIso }));

function questionOf(raw) {
  const q = cleanPlayerText(raw, OBSERVATION_MAX);
  if (!q) throw refuse(400, 'invalid_question');
  return normalizeQuestion(q);
}
function directionOf(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  const d = cleanPlayerText(raw, DIRECTION_MAX);
  if (!d) throw refuse(400, 'invalid_direction');
  return d;
}

async function openAnswer(res, db, uid, opened, nowIso, frame = false) {
  const lines = latestLinesOf(opened.session);
  const companies = await companiesFor(db, opened.record, opened.session);
  return res.status(200).json({
    session: sessionViewOf(opened.session),
    record: projectionOf(opened.record, { lines, nowIso }),
    companies,
    ...(shapeOf(opened.session) === 'builder' ? { thesis: thesisFor(opened.session, opened.record, companies, frame) } : {}),
    opening: { storedRows: await storedRowsFor(db, opened.session, { record: opened.record, companies, fetch: researchFetchOf(Date.parse(nowIso)) }) },
    quota: quotaViewOf(opened.day),
    ...(opened.existing ? { existing: true } : {}),
    previous: opened.previous ?? null, // spec §16 FQ-1: the newest ended investigation of this item, or null
  });
}

async function handleOpen(body, res, { db, uid, frame = false }) {
  const nowIso = new Date().toISOString();
  // An observation entry: the framed session, opened with the player's confirmed question.
  if (body.entry === undefined && body.sessionId !== undefined) {
    if (!isHostId(body.sessionId)) throw refuse(400, 'invalid_request');
    const question = questionOf(body.question);
    const direction = directionOf(body.direction);
    const session = await readOwnedSession(db, { uid, sessionId: body.sessionId });
    const player = (session.exchanges ?? []).find((e) => e.who === 'player' && e.kind === 'observation');
    if (session.status === 'framing' && !player) throw refuse(409, 'session_not_open');
    // No new selection: the session keeps its stamp. The opening's next action is written from the frame, so it cites
    // the method the frame exchange ran on.
    const frameExchange = (session.exchanges ?? []).find((e) => e.who === 'partner' && e.kind === 'frame');
    // Build 3b: the universe is read once, here at open, and stamped on the session (a retry keeps the first stamp)
    const stamp = universeStampFor(uid);
    const findings = session.status === 'framing'
      ? built(openingFindingsOf({
        entryKind: 'observation', playerExchange: player, frame: session.frame, names: [], stored: {}, nowIso,
        sourceRef: citedSourceOf({ ran: frameExchange?.method ?? null, stamp: session.method, uid }), universe: universeOf({ universe: stamp }),
      }), nowIso)
      : [];
    const opened = await openFromFraming(db, { uid, sessionId: body.sessionId, question, direction, findings, nowIso, universe: stamp });
    return openAnswer(res, db, uid, opened, nowIso, frame);
  }
  // Amendment B §B4.1 (DR-6): own words open at once as a thesis builder — only while the builder mode is on. With
  // it off this entry kind is refused below exactly as before (invalid_entry).
  if (isPlainObject(body.entry) && body.entry.kind === 'observation' && sharedResearchBuilderMode() === 'on') return openBuilderOwnWords(body, res, { db, uid, frame }, nowIso);
  // An item or a drop entry: the session is created here, with its record.
  const entry = body.entry;
  if (!isPlainObject(entry) || !['item', 'signaldrop'].includes(entry.kind) || !isPlainObject(entry.itemRef)) throw refuse(400, 'invalid_entry');
  const { recordKind, recordId } = entry.itemRef;
  if (!ENTRY_ITEM_RECORD_KINDS.includes(recordKind)) throw refuse(400, 'item_kind_unsupported');
  // An `item` names a story — a FantasyTimes story, or an Explore story (B6a X-2); a `signaldrop` names a drop. Any entry
  // but an item naming an Explore story answers as it did before the kind existed (review A-3).
  if (recordKind === EXPLORE_RECORD_KIND && entry.kind !== 'item') throw refuse(400, 'item_kind_unsupported');
  if ((entry.kind === 'item') !== STORY_RECORD_KINDS.includes(recordKind) || !isValidForgeId(recordId)) throw refuse(400, 'invalid_entry');
  if (!isValidForgeId(body.requestId)) throw refuse(400, 'invalid_request');
  const question = questionOf(entry.question);
  const direction = directionOf(entry.direction);
  // An Explore story is read for its title, reporter, published time, tickers and version only (readExploreStory);
  // everything after this read is today's story path.
  const readItem = recordKind === EXPLORE_RECORD_KIND ? readExploreStory : readStory;
  const story = entry.kind === 'item' ? await readItem(db, recordId) : null;
  const drop = entry.kind === 'signaldrop' ? await readDrop(db, { uid, dropId: recordId }) : null;
  if (!story && !drop) throw refuse(404, 'item_not_found');
  // Build 3b: the universe, read once here at open and stamped on the new session; every helper below is handed it
  const stamp = universeStampFor(uid);
  const universe = universeOf({ universe: stamp });
  const names = namesInScopeOf({ entryKind: entry.kind, story, drop, universe });
  const stored = await readStoredFacts(db, names);
  const dropExchange = drop ? exchangeOf({ who: 'player', kind: 'observation', text: dropTextOf(drop), at: nowIso }) : null;
  // A drop's parsed claims run through the forbidden patterns, the partner's own name as a subject included (spec §16 FQ-6).
  const partnerName = drop ? partnerNameOf(await readRankedAgent(db, uid)) : null;
  // The method, selected once: a story or a drop is on the baseline by rule (R-KB-1).
  const selected = selectMethod({ entryKind: entry.kind, uid, nowIso });
  // Amendment B §B2: the builder mode, read once, stamps a NEW session; its opening has no next action (routine 4).
  const builderOn = sharedResearchBuilderMode() === 'on';
  const opening = openingFindingsOf({
    entryKind: entry.kind, story, drop, playerExchange: dropExchange, names, stored, nowIso, partnerName, sourceRef: selected.method.sourceRef, universe,
  });
  const findings = built(builderOn ? opening.filter((f) => f.kind !== 'next_action') : opening, nowIso);
  const opened = await openFromItem(db, {
    uid, requestId: body.requestId, sessionId: randomUUID(),
    entry: {
      kind: entry.kind, itemRef: { recordKind, recordId }, question, direction, observation: null,
      topic: drop ? dropTopicOf(drop, { partnerName, universe }) : null, // never a stray ticker or a forbidden pattern (refuter SH-11)
      names,
      // B6a X-2: the Explore story's version, stamped on the session (session.js openSessionOf); a FantasyTimes story has none
      ...(story && Number.isSafeInteger(story.version) ? { itemVersion: story.version } : {}),
    },
    exchanges: dropExchange ? [dropExchange] : [],
    findings, nowIso, method: selected.stamp,
    builder: builderOn ? { thesis: openingCardOf({ entryKind: entry.kind }) } : null,
    universe: stamp,
  });
  return openAnswer(res, db, uid, opened, nowIso, frame);
}

// ── step (spec §4.3, §6.3, §6.4) ─────────────────────────────────────────────

/** Correction B: an examine target names THIS record's supported relationship and, optionally, that symbol's open question. */
function targetOf(raw, record, universe) {
  if (!isPlainObject(raw)) throw refuse(400, 'invalid_target');
  const symbol = resolveSymbol(raw.symbol, universe);
  const current = new Map(currentFindingsOf(record).map((f) => [f.findingId, f]));
  const rel = current.get(raw.relationshipFindingId);
  if (!symbol || !rel || rel.kind !== 'relationship' || rel.status !== 'verified' || rel.symbol !== symbol) throw refuse(400, 'invalid_target');
  let open = null;
  if (raw.openFindingId !== undefined && raw.openFindingId !== null) {
    open = current.get(raw.openFindingId);
    if (!open || open.status !== 'unavailable' || open.symbol !== symbol) throw refuse(400, 'invalid_target');
  }
  return { symbol, relationshipFindingId: rel.findingId, openFindingId: open ? open.findingId : null, relationshipFact: splitRole(rel.fact).rest, openFact: open ? splitRole(open.fact).rest : null };
}

async function handleStep(body, res, { db, uid, frame = false }) {
  if (body.intent === BUILD_INTENT) return handleBuildStep(body, res, { db, uid, frame }); // Amendment B §B4.2
  const t0 = Date.now();
  const settleBy = t0 + SETTLE_DEADLINE_MS;
  if (!isHostId(body.sessionId) || !isUuid(body.stepId) || !STEP_INTENTS.includes(body.intent)) throw refuse(400, 'invalid_request');
  const { sessionId, stepId, intent } = body;
  const direction = intent === 'direction' ? cleanPlayerText(body.direction, DIRECTION_MAX) : null;
  if (intent === 'direction' && !direction) throw refuse(400, 'invalid_direction');
  if (intent === 'examine' && !isPlainObject(body.target)) throw refuse(400, 'invalid_target');
  const nowIso = new Date(t0).toISOString();
  const directionExchange = direction ? exchangeOf({ who: 'player', kind: 'direction', text: direction, at: nowIso, stepId }) : null;
  const begun = await beginStep(db, {
    uid, sessionId, stepId, intent, directionExchange, nowIso, nowMs: t0,
    // a thesis builder session takes only the builder's intent (Amendment B §B2) — refused first, before a replay too
    shape: 'ledger',
  });
  const day = await readQuota(db, { uid, nowIso });
  if (begun.replay) {
    const lines = latestLinesOf(begun.session);
    return res.status(200).json({
      session: sessionViewOf(begun.session), record: projectionOf(begun.record, { lines, nowIso }),
      companies: await companiesFor(db, begun.record, begun.session), quota: quotaViewOf(day), replay: true,
      // the replayed step's own outcome: was its answer withheld (spec §16 FQ-5 — refuter SI-4)
      changed: { summary: false, findings: 0, summaryWithheld: begun.session.lastStep?.stepId === stepId && begun.session.lastStep?.summaryWithheld === true },
    });
  }
  const { session, record } = begun;
  const universe = universeOf(session); // Build 3b: the session's, stamped at open
  // The method this turn runs on (KB-1): the session's stamp, re-checked for the gate's uid; a refusal runs it on the
  // baseline. Resolved once, here, so every record of this step — failures included — names it.
  const effective = effectiveMethodFor({ stamp: session.method, uid });
  const { method } = effective;
  const failed = async (status, reason, { turn = null, retrievalTally = null, cancellation = false, refundCall = false } = {}) => {
    const atIso = new Date().toISOString();
    await failStep(db, { uid, sessionId, stepId, reason, nowIso: atIso, refundCall });
    if (turn) {
      await recordTurnOutcome(db, { researchWorkId: session.researchWorkId, uid, kind: cancellation ? 'cancellation' : 'failure', elapsedMs: turn.elapsedMs, usage: turn.usage, atIso, label: 'shared-research' });
    }
    // Logged whenever money was spent: a model call, or a search (review C1).
    const pending = turn || retrievalTally?.calls ? captureLog(modelCallRecord({ uid, session, stepId, intent, turn, retrieval: retrievalTally, outcome: cancellation ? 'cancellation' : 'failure', failureReason: reason, method })) : null;
    const after = await readOwnedSession(db, { uid, sessionId }).catch(() => session);
    return answer(res, status, { error: 'step_failed', reason, session: sessionViewOf(after), quota: quotaViewOf(day) }, pending, settleBy);
  };

  let target = null;
  try {
    if (intent === 'examine') target = targetOf(body.target, record, universe);
  } catch (err) {
    await failStep(db, { uid, sessionId, stepId, reason: 'invalid_target', nowIso, refundCall: true }); // no call was made (refuter SI-2)
    throw err;
  }

  // Retrieval (≤ 1): its focus by intent; a refresh whose search text equals the last completed step's runs without one.
  const current = currentFindingsOf(record);
  const nextAction = current.filter((f) => f.kind === 'next_action').at(-1) ?? null;
  const focus = intent === 'next' && nextAction ? nextAction.fact.split(' — ')[0]
    : intent === 'examine' ? `${target.symbol} ${target.relationshipFact}${target.openFact ? ` ${target.openFact}` : ''}`
      : null;
  const symbols = intent === 'examine' ? [target.symbol] : (session.entry?.names ?? []);
  const query = queryOf({ question: record.question, focus, direction, symbols });
  const prior = begun.prior;
  const skipRetrieval = intent === 'refresh' && prior?.status === 'completed' && prior.query === query;
  const r = skipRetrieval ? null : await retrieve({ question: record.question, focus, direction, symbols });
  const retrievalTally = { calls: r ? 1 : 0, costDollars: r && !r.error ? (r.costDollars ?? 0) : 0, elapsedMs: r?.elapsedMs ?? 0 };
  // A publishedDate later than the read is no date (spec §16 FQ-2): the prompt never shows it as the item's date either.
  const readMs = r && !r.error ? Date.parse(r.readAt) : NaN;
  const items = r && !r.error ? r.items.map((it) => (it.publishedDate && Date.parse(it.publishedDate) > readMs ? { ...it, publishedDate: null } : it)) : [];
  const retrievalState = !r ? 'none' : r.error ? 'failed' : 'items';

  // The prompt, sized before any call (§6.12 control 2).
  const agentSnap = session.attribution?.agentId ? await db.collection(AGENTS_COLLECTION).doc(session.attribution.agentId).get() : null;
  const partnerName = partnerNameOf(agentSnap?.exists ? agentSnap.data() : null);
  const system = buildStepSystemPrompt({ partnerName, method, universe });
  // One place is kept back for the validator's own "No next step proposed." marker (refuter SI-5).
  const room = Math.max(0, FINDINGS_MAX - (Array.isArray(record.findings) ? record.findings.length : 0) - 1);
  const protectedIds = new Set([...(record.summary?.basedOn ?? []), ...(target ? [target.relationshipFindingId, target.openFindingId].filter(Boolean) : [])]);
  const stepsLeft = Math.max(0, (session.stepBudget ?? 0) - (session.stepsUsed ?? 0) - 1);
  const fit = fitPrompt({
    system, findings: current, items, protectedIds,
    render: (parts) => renderStepUser({
      question: record.question, entryKind: session.entry?.kind, intent, direction,
      nextAction: nextAction?.fact ?? null, target: target ? targetBlockOf({ ...target, question: record.question, universe }) : null,
      summary: record.summary ?? null, stepsLeft, findings: parts.findings, items: parts.items, retrieval: retrievalState,
      firstStep: (session.stepsUsed ?? 0) === 0, room,
      answerStale: answerStaleOf(record), // spec §17 FQ-11: the prompt asks for a revision
      universe,
    }),
  });
  if (!fit.ok) {
    await failStep(db, { uid, sessionId, stepId, reason: 'prompt_too_large', nowIso: new Date().toISOString(), refundCall: true });
    if (retrievalTally.calls) await settle(captureLog(modelCallRecord({ uid, session, stepId, intent, turn: null, retrieval: retrievalTally, outcome: 'failure', failureReason: 'prompt_too_large', method })), settleBy);
    throw refuse(400, 'prompt_too_large'); // the typed refusal (spec §6.3); no model call was made
  }

  // One model turn.
  const elapsed = Date.now() - t0;
  const budgetMs = Math.min(r ? MODEL_AFTER_RETRIEVAL_MS : MODEL_MS, DEADLINE_MS - elapsed);
  if (budgetMs <= 0) return failed(504, 'deadline', { retrievalTally, refundCall: true }); // no model call was made
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budgetMs);
  let turn;
  try {
    turn = await runTurn({ kind: 'step', system, user: fit.user, schema: STEP_SCHEMA, signal: controller.signal, deadlineAt: Date.now() + budgetMs });
  } finally {
    clearTimeout(timer);
  }
  if (!turn.ok) return failed(turn.reason === 'aborted' ? 504 : 200, turn.reason, { turn, retrievalTally });
  if (Date.now() - t0 > DEADLINE_MS) return failed(504, 'deadline', { turn, retrievalTally });

  // Validate (one turn: a failed validation is never re-asked).
  // The names of every company the answer resolves a symbol for: the validator checks the named company IS that
  // symbol's (review B1).
  const names = await namesFor(db, candidateSymbolsOf(turn.output, universe), session);
  const persistIso = new Date().toISOString();
  const partnerExchangeId = randomUUID();
  const checked = validateStepTurn(turn.output, {
    record, items: fit.items, readAt: r && !r.error ? r.readAt : null, partnerExchangeId, partnerAt: persistIso, nowIso: persistIso,
    mintFindingId: newFindingId, names, partnerName, method, universe,
  });
  if (!checked.ok) return failed(200, `invalid_${checked.rule}`, { turn, retrievalTally });
  const partnerExchange = exchangeOf({
    who: 'partner', kind: 'step', text: checked.reply || (checked.findings.length ? 'This step added findings to the record.' : 'This step found nothing new.'), at: persistIso, stepId, intent,
    target: target ? { symbol: target.symbol, relationshipFindingId: target.relationshipFindingId, openFindingId: target.openFindingId } : null,
    lines: checked.lines,
    // KB-1 (Amendment A §A4.3, §A4.4): the method this turn ran on; the change from the previous partner turn's, when
    // there is one; the findings it appended, in order; and — when it retrieved — every item it was shown, as shown.
    method: methodRefOf(method),
    methodChange: methodChangeOf(session.exchanges, method, effective.refusal),
    findingIds: checked.findings.map((f) => f.findingId),
    retrieval: r && !r.error ? retainedRetrievalOf({ readAt: r.readAt, items: fit.items, findings: checked.findings }) : null,
  }, { mintId: () => partnerExchangeId });

  let saved;
  try {
    saved = await recordStep(db, {
      uid, sessionId, stepId, findings: checked.findings, summary: checked.summary, expectedRev: (record.summaryRevisions ?? []).length,
      turn: { elapsedMs: turn.elapsedMs, usage: turn.usage }, partnerExchange, retrieval: retrievalTally, query, nowIso: persistIso,
      summaryWithheld: checked.notes.some((n) => n.startsWith('summary_withheld:')),
    });
  } catch (err) {
    const code = err?.code ?? 'persist_failed';
    const cancellation = code === 'summary_conflict' || err?.extra?.cancellation === true;
    if (cancellation || err?.researchRecord) return failed(409, code, { turn, retrievalTally, cancellation });
    return failed(500, 'persist_failed', { turn, retrievalTally });
  }
  const pending = captureLog(modelCallRecord({ uid, session, stepId, intent, turn, retrieval: retrievalTally, outcome: 'completion', notes: checked.notes, method }));
  const lines = latestLinesOf(saved.session);
  let companies;
  let rows;
  try {
    companies = await companiesFor(db, saved.record, saved.session);
    rows = await researchRowsPart(db, saved.session, saved.record, companies, t0);
  } catch (err) {
    await settle(pending, settleBy); // the completed call's record is never left unsettled (review C4)
    throw err;
  }
  return answer(res, 200, {
    session: sessionViewOf(saved.session),
    record: projectionOf(saved.record, { lines, nowIso: persistIso }),
    companies,
    ...rows,
    changed: {
      summary: Boolean(checked.summary), findings: checked.findings.length,
      // spec §16 FQ-5: the step wrote an answer that stated a number no Source-backed finding holds — the answer kept its last revision
      summaryWithheld: saved.session.lastStep?.summaryWithheld === true,
    },
    quota: quotaViewOf(day),
  }, pending, settleBy);
}

// ── close (spec §4.5) ────────────────────────────────────────────────────────

async function handleClose(body, res, { db, uid, frame = false }) {
  if (!isHostId(body.sessionId) || !CLOSE_REASONS.includes(body.reason)) throw refuse(400, 'invalid_request');
  const nowIso = new Date().toISOString();
  const closeExchange = exchangeOf({ who: 'player', kind: 'close', text: body.reason === 'concluded' ? 'This answered my question.' : 'Closed without an idea.', at: nowIso });
  const out = await closeInvestigation(db, { uid, sessionId: body.sessionId, reason: body.reason, closeExchange, nowIso });
  const view = { session: sessionViewOf(out.session), record: projectionOf(out.record, { lines: latestLinesOf(out.session), nowIso }) };
  if (shapeOf(out.session) !== 'builder') return res.status(200).json(view);
  return res.status(200).json({ ...view, thesis: thesisFor(out.session, out.record, await companiesFor(db, out.record, out.session), frame) }); // §B4.4
}

// ── adopt (spec §4.6, §6.6) ──────────────────────────────────────────────────

async function handleAdopt(body, res, { db, uid, frame = false }) {
  if (!isHostId(body.sessionId)) throw refuse(400, 'invalid_request');
  // Amendment B §B4.5: a builder save sends `{ sessionId, rev, statement? }` (the ledger's sends a previewRev).
  if (body.previewRev === undefined && Number.isSafeInteger(body.rev)) return handleAdoptThesis(body, res, { db, uid, frame });
  const rev = body.previewRev; // the preview's opaque token, echoed (spec §16 FQ-7)
  if (!isPreviewRev(rev)) throw refuse(400, 'invalid_request');
  const input = normalizeAdoption({
    statement: body.statement, horizonEnum: body.horizonEnum, symbols: body.symbols, activation: body.activation ?? [], invalidation: body.invalidation ?? [],
  });
  const nowIso = new Date().toISOString();
  // Company names for the record as it stands; a record that moves after this read fails the preview check.
  const { session, record } = await readInvestigation(db, { uid, sessionId: body.sessionId });
  const names = record ? await namesFor(db, companySymbolsOf(record), session) : {};
  const universe = universeOf(session);
  const out = await adoptIdea(db, {
    uid, sessionId: body.sessionId, input, previewRev: rev,
    companiesFor: (rec) => companiesOf(rec, { names, universe }), adapter: SHARED_RESEARCH_ADAPTER, mintId: randomUUID, exchangeOf, nowIso,
  });
  return res.status(200).json(out);
}

// ── the thesis builder (Amendment B §B4; B3) ─────────────────────────────────
//
// Every builder branch keys on the SESSION's shape, never on the flag (K-2); the
// flag is read once, at `open`, to stamp a new session. A builder session takes
// only `step` with the `build` intent, `card`, `adopt` with `{ rev, statement? }`,
// `close` and the read; the other shape's intents and actions answer 400
// invalid_intent. Every builder answer carries `thesis` (§B4.4).

/** The card as the answers carry it, for a builder session; null for a ledger. `frame`: the request's read of the switch. */
function thesisFor(session, record, companies, frame = false) {
  if (shapeOf(session) !== 'builder' || !session.thesis) return null;
  return thesisViewOf(session.thesis, cardContextOf({ record, supported: companies?.supported ?? [], session, frame }));
}
/** The card's context inside a transaction, from the record alone (support needs no company names); in the session's universe. */
const cardCtxIn = (session, record, universe, frame = false) => cardContextOf({ record, supported: companiesOf(record, { universe }).supported, session, frame });

/** Own words, opened at once as a thesis builder (§B4.1, DR-6): no framing turn, no framing count. */
async function openBuilderOwnWords(body, res, { db, uid, frame = false }, nowIso) {
  const observation = cleanPlayerText(body.entry.observation, OBSERVATION_MAX);
  if (!observation) throw refuse(400, 'invalid_observation');
  if (!isValidForgeId(body.requestId)) throw refuse(400, 'invalid_request');
  const question = normalizeQuestion(builderQuestionOf(observation));
  const playerExchange = exchangeOf({ who: 'player', kind: 'observation', text: observation, at: nowIso });
  // The method, selected here for own words (Amendment A's selectMethod, as `frame` does for a ledger).
  const selected = selectMethod({ entryKind: 'observation', uid, nowIso });
  // Build 3b: the universe, read once here at open and stamped on the new session
  const stamp = universeStampFor(uid);
  // The opening as today, without its next action: a builder step writes none (routine choice 4).
  const findings = built(openingFindingsOf({
    entryKind: 'observation', playerExchange, frame: null, names: [], stored: {}, nowIso, sourceRef: selected.method.sourceRef,
    universe: universeOf({ universe: stamp }),
  }).filter((f) => f.kind !== 'next_action'), nowIso);
  const opened = await openOwnWords(db, {
    uid, requestId: body.requestId, sessionId: randomUUID(),
    entry: { kind: 'observation', itemRef: null, question, direction: null, observation, topic: null, names: [] },
    exchanges: [playerExchange], findings, nowIso, method: selected.stamp,
    thesis: openingCardOf({ entryKind: 'observation', observation }),
    universe: stamp,
  });
  return openAnswer(res, db, uid, opened, nowIso, frame);
}

/** The search text a builder step's retrieval runs on, by goal (routine: the card's own words, the names in play). */
function buildFocusOf({ goal, part, card, record }) {
  const opening = currentFindingsOf(record).find((f) => f.kind === 'coverage' || f.kind === 'observation');
  // §B13 T-1: own words no longer become the theme, so until one is suggested or set the search names the player's own
  // words — the record's observation finding (a SignalDrop's opening is one too). For own words of 80 characters or
  // fewer that is the text the first map searched on before T-1; longer words searched on the record's question then.
  const theme = card.theme.value ?? card.theme.suggestion ?? (opening?.kind === 'observation' ? opening.fact : null);
  const seg = card.segment.state === 'set' && !card.segment.skipped ? card.segment.value : null;
  const names = card.names.state === 'set' ? card.names.value.join(' ') : '';
  // §B13 T-2: find_names and build_why can now run with neither a segment nor a theme (a story whose check left no
  // suggestion, the segment skipped): no subject means no focus, so the search falls back to the record's question
  const subject = seg ?? theme ?? null;
  switch (goal) {
    case 'verify_source': return opening ? `primary source of: ${opening.fact}` : null;
    case 'map_segments': return theme ? `${theme}: the parts of this market and the listed companies in each` : null;
    case 'find_names': return subject ? `listed companies that earn from ${subject}` : null;
    case 'build_why': return subject ? `${names} revenue exposure to ${subject}`.trim() : (names ? `${names} revenue exposure` : null);
    case 'strengthen': {
      const v = part === 'names' ? names : part === 'why' ? `${names} ${card.why.shared ?? ''}` : part === 'wrongIf' ? `${names} ${card.wrongIf.text ?? ''}` : (card[part]?.value ?? '');
      return `${String(v).trim()} ${theme ?? ''}`.trim() || null;
    }
    // Amendment C K-7: what cuts against the why — the names, the shared reason and the theme
    case 'find_against': return `${names} risks, rivals and doubts about ${card.why.shared ?? ''} ${theme ?? ''}`.replace(/\s+/g, ' ').trim() || null;
    default: return null;
  }
}

/** The finding ids the card rests on: never trimmed out of the prompt. */
const cardFindingIdsOf = (card) => [
  ...card.segment.findingIds, ...card.why.reasons.flatMap((r) => r.findingIds), ...(card.why.against?.findingIds ?? []), ...card.wrongIf.findingIds,
  ...(card.why.proposal?.reasons ?? []).flatMap((r) => r.findingIds),
];

async function handleBuildStep(body, res, { db, uid, frame = false }) {
  const t0 = Date.now();
  const settleBy = t0 + SETTLE_DEADLINE_MS;
  if (!isHostId(body.sessionId) || !isUuid(body.stepId) || !BUILD_GOALS.includes(body.goal)) throw refuse(400, 'invalid_request');
  // Amendment C N-2: with the switch off `find_against` is no goal at all — refused exactly as an unknown goal is
  if (body.goal === 'find_against' && frame !== true) throw refuse(400, 'invalid_request');
  const { sessionId, stepId, goal } = body;
  const part = goal === 'strengthen' || goal === 'pick' ? body.part : null;
  if ((goal === 'strengthen' && !THESIS_PARTS.includes(part)) || (goal === 'pick' && !PICK_PARTS.includes(part))) throw refuse(400, 'invalid_request');
  const direction = goal === 'direction' ? cleanPlayerText(body.direction, DIRECTION_MAX) : null;
  if (goal === 'direction' && !direction) throw refuse(400, 'invalid_direction');
  const intent = BUILD_INTENT;
  const nowIso = new Date(t0).toISOString();
  const directionExchange = direction ? exchangeOf({ who: 'player', kind: 'direction', text: direction, at: nowIso, stepId, intent }) : null;
  // The server decides what is on offer (§B4.2): a goal the card does not offer — or a ledger session — is refused
  // inside the admission transaction, before the step's call is counted. The turn's shape — the schema it is asked in
  // (S-1; `direction` takes the next research goal on offer) — is read there too, from the same card and the same offer.
  let turnShape = turnShapeOf({ goal, part });
  const begun = await beginStep(db, {
    uid, sessionId, stepId, intent, directionExchange, nowIso, nowMs: t0,
    shape: 'builder', // a ledger session is refused first, before a replay too (review RA-2/RD-1)
    admit: (s, rec) => {
      if (!s.thesis) throw refuse(400, 'invalid_intent', { reason: 'shape' });
      const ctx = cardCtxIn(s, rec, universeOf(s), frame);
      if (!isGoalOffered(s.thesis, ctx, { goal, part })) throw refuse(400, 'invalid_intent', { reason: 'goal_not_offered' });
      // §B12 Q-2 (b); Amendment C N-6 (review F3): own words' claim check is never the shape a direction step is asked in
      turnShape = turnShapeOf({ goal, part }, steeringGoalsOf(s.thesis, ctx), { deadEnd: blockedNow(s.thesis, ctx) });
    },
  });
  const day = await readQuota(db, { uid, nowIso });
  if (begun.replay) {
    const companies = await companiesFor(db, begun.record, begun.session);
    return res.status(200).json({
      session: sessionViewOf(begun.session), record: projectionOf(begun.record, { lines: latestLinesOf(begun.session), nowIso }),
      companies, thesis: thesisFor(begun.session, begun.record, companies, frame), quota: quotaViewOf(day), replay: true,
      changed: { findings: 0, card: false },
    });
  }
  const { session, record } = begun;
  const universe = universeOf(session); // Build 3b: the session's, stamped at open
  const card = session.thesis;
  const effective = effectiveMethodFor({ stamp: session.method, uid });
  const { method } = effective;
  const failed = async (status, reason, { turn = null, retrievalTally = null, cancellation = false, refundCall = false } = {}) => {
    const atIso = new Date().toISOString();
    await failStep(db, { uid, sessionId, stepId, reason, nowIso: atIso, refundCall });
    if (turn) {
      await recordTurnOutcome(db, { researchWorkId: session.researchWorkId, uid, kind: cancellation ? 'cancellation' : 'failure', elapsedMs: turn.elapsedMs, usage: turn.usage, atIso, label: 'shared-research' });
    }
    const pending = turn || retrievalTally?.calls ? captureLog(modelCallRecord({ uid, session, stepId, intent, turn, retrieval: retrievalTally, outcome: cancellation ? 'cancellation' : 'failure', failureReason: reason, method, goal, part, schema: schemaKeyOf(turnShape) })) : null;
    const after = await readInvestigation(db, { uid, sessionId }).catch(() => ({ session, record }));
    const companies = await companiesFor(db, after.record, after.session).catch(() => ({ supported: [], leads: [] }));
    return answer(res, status, { error: 'step_failed', reason, session: sessionViewOf(after.session), thesis: thesisFor(after.session, after.record, companies, frame), quota: quotaViewOf(day) }, pending, settleBy);
  };

  // Retrieval (≤ 1): none for a pick (DR-2: one model turn on what the record already holds).
  const symbols = card.names.state === 'set' ? card.names.value : (session.entry?.names ?? []);
  const focus = buildFocusOf({ goal, part, card, record });
  const r = goal === 'pick' ? null : await retrieve({ question: record.question, focus, direction, symbols });
  const query = r ? queryOf({ question: record.question, focus, direction, symbols }) : null;
  const retrievalTally = { calls: r ? 1 : 0, costDollars: r && !r.error ? (r.costDollars ?? 0) : 0, elapsedMs: r?.elapsedMs ?? 0 };
  const readMs = r && !r.error ? Date.parse(r.readAt) : NaN;
  const items = r && !r.error ? r.items.map((it) => (it.publishedDate && Date.parse(it.publishedDate) > readMs ? { ...it, publishedDate: null } : it)) : [];
  const retrievalState = !r ? 'none' : r.error ? 'failed' : 'items';

  // The prompt, sized before any call (§6.12 control 2).
  const agentSnap = session.attribution?.agentId ? await db.collection(AGENTS_COLLECTION).doc(session.attribution.agentId).get() : null;
  const partnerName = partnerNameOf(agentSnap?.exists ? agentSnap.data() : null);
  const system = buildBuildSystemPrompt({ partnerName, method, universe });
  const current = currentFindingsOf(record);
  const companiesBefore = await companiesFor(db, record, session);
  const room = Math.max(0, FINDINGS_MAX - (Array.isArray(record.findings) ? record.findings.length : 0) - 1);
  const stepsLeft = Math.max(0, (session.stepBudget ?? 0) - (session.stepsUsed ?? 0) - 1);
  const fit = fitPrompt({
    system, findings: current, items, protectedIds: new Set(cardFindingIdsOf(card)),
    render: (parts) => renderBuildUser({
      question: record.question, entryKind: session.entry?.kind, goal, part, shape: turnShape, direction,
      // Amendment C C7 R-2, the switch on: a point against that no longer stands is not shown to the model as the why's
      card: frame === true ? standingCardOf(card, cardContextOf({ record, supported: companiesBefore.supported, session, frame })) : card,
      supported: companiesBefore.supported,
      stepsLeft, findings: parts.findings, items: parts.items, retrieval: retrievalState, room, universe,
      workingQuestion: session.question ?? null, // Amendment C K-9: shown wherever it is stored (N-2)
    }),
  });
  if (!fit.ok) {
    await failStep(db, { uid, sessionId, stepId, reason: 'prompt_too_large', nowIso: new Date().toISOString(), refundCall: true });
    if (retrievalTally.calls) await settle(captureLog(modelCallRecord({ uid, session, stepId, intent, turn: null, retrieval: retrievalTally, outcome: 'failure', failureReason: 'prompt_too_large', method, goal, part, schema: schemaKeyOf(turnShape) })), settleBy);
    throw refuse(400, 'prompt_too_large');
  }

  // One model turn.
  const elapsed = Date.now() - t0;
  const budgetMs = Math.min(r ? MODEL_AFTER_RETRIEVAL_MS : MODEL_MS, DEADLINE_MS - elapsed);
  if (budgetMs <= 0) return failed(504, 'deadline', { retrievalTally, refundCall: true });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budgetMs);
  let turn;
  try {
    turn = await runTurn({ kind: 'step', system, user: fit.user, schema: buildSchemaOf(turnShape), signal: controller.signal, deadlineAt: Date.now() + budgetMs });
  } finally {
    clearTimeout(timer);
  }
  if (!turn.ok) return failed(turn.reason === 'aborted' ? 504 : 200, turn.reason, { turn, retrievalTally });
  if (Date.now() - t0 > DEADLINE_MS) return failed(504, 'deadline', { turn, retrievalTally });

  // Validate (one turn: a failed validation is never re-asked). B1's rules alone fail the step; a proposal that
  // breaks a builder rule is dropped (K-4).
  const nameSymbols = [...new Set([
    ...candidateSymbolsOf(turn.output, universe), ...buildCandidateNamesOf(turn.output).map((s) => nameAsTickerOf(s, universe)).filter(Boolean),
    ...(typeof universe.lookupName === 'function' ? buildCandidateNamesOf(turn.output).map((s) => (typeof s === 'string' ? universe.lookupName(s) : null)).filter(Boolean) : []),
    ...card.names.value,
  ])];
  const names = await namesFor(db, nameSymbols, session);
  const persistIso = new Date().toISOString();
  const partnerExchangeId = randomUUID();
  let checked;
  try {
    checked = validateBuildTurn(turn.output, {
      record, items: fit.items, readAt: r && !r.error ? r.readAt : null, partnerExchangeId, partnerAt: persistIso, nowIso: persistIso,
      mintFindingId: newFindingId, names, partnerName, method, card, goal, part, shape: turnShape, universe,
      frame, // Amendment C C7 R-3: a point against needs a Source-backed finding (the switch on)
    });
  } catch (err) {
    // a paid call is never left unrecorded (review RC-1): the step fails, logged, its call counted, the session released
    console.error('[shared-research] build validation threw:', err?.message || err);
    return failed(200, 'invalid_unparseable', { turn, retrievalTally });
  }
  if (!checked.ok) return failed(200, `invalid_${checked.rule}`, { turn, retrievalTally });
  const partnerExchange = exchangeOf({
    who: 'partner', kind: 'step', text: checked.reply || builderFallbackReplyOf(checked.findings.length, { cardChanged: checked.cardChanged }), at: persistIso, stepId, intent, goal, part,
    method: methodRefOf(method),
    methodChange: methodChangeOf(session.exchanges, method, effective.refusal),
    findingIds: checked.findings.map((f) => f.findingId),
    retrieval: r && !r.error ? retainedRetrievalOf({ readAt: r.readAt, items: fit.items, findings: checked.findings }) : null,
  }, { mintId: () => partnerExchangeId });

  let saved;
  try {
    saved = await recordStep(db, {
      uid, sessionId, stepId, findings: checked.findings, summary: null, expectedRev: (record.summaryRevisions ?? []).length,
      turn: { elapsedMs: turn.elapsedMs, usage: turn.usage }, partnerExchange, retrieval: retrievalTally, query, nowIso: persistIso,
      // The proposals land on the card read in recordStep's own transaction (NO step sets a part — V2-4).
      cardUpdate: (fresh, recordAfter) => applyProposals(fresh, checked.proposals, cardCtxIn(null, recordAfter, universe, frame)),
      // Amendment C N-13 (K-10): the switch on, the step's report — from the card before and after, in that transaction
      reportOf: frame === true
        ? (before, after, recordAfter) => stepReportOf({ goal, part, shape: turnShape, findings: checked.findings, before, after, ctx: cardCtxIn(null, recordAfter, universe, frame) })
        : null,
    });
  } catch (err) {
    const code = err?.code ?? 'persist_failed';
    const cancellation = code === 'summary_conflict' || err?.extra?.cancellation === true;
    if (cancellation || err?.researchRecord) return failed(409, code, { turn, retrievalTally, cancellation });
    return failed(500, 'persist_failed', { turn, retrievalTally });
  }
  const pending = captureLog(modelCallRecord({ uid, session, stepId, intent, turn, retrieval: retrievalTally, outcome: 'completion', notes: checked.notes, method, goal, part, schema: schemaKeyOf(turnShape) }));
  let companies;
  let rows;
  try {
    companies = await companiesFor(db, saved.record, saved.session);
    rows = await researchRowsPart(db, saved.session, saved.record, companies, t0);
  } catch (err) {
    await settle(pending, settleBy); // the completed call's record is never left unsettled (review C4)
    throw err;
  }
  return answer(res, 200, {
    session: sessionViewOf(saved.session),
    record: projectionOf(saved.record, { lines: latestLinesOf(saved.session), nowIso: persistIso }),
    companies,
    thesis: thesisFor(saved.session, saved.record, companies, frame),
    ...rows,
    changed: { findings: checked.findings.length, card: checked.cardChanged }, // what landed, not what was proposed (RA-5)
    quota: quotaViewOf(day),
  }, pending, settleBy);
}

// ── card (§B4.3): the free action — no model call, no step, idempotent on opId ──

async function handleCard(body, res, { db, uid, frame = false }) {
  if (!isHostId(body.sessionId) || !isUuid(body.opId) || !Number.isSafeInteger(body.rev) || !CARD_OPS.includes(body.op) || !THESIS_PARTS.includes(body.part)) {
    throw refuse(400, 'invalid_request');
  }
  const nowIso = new Date().toISOString();
  // the record's company names, read first: a confirm checks the shared reason against the deselected companies by name
  const { session: beforeSession, record: before } = await readInvestigation(db, { uid, sessionId: body.sessionId });
  const names = before ? await namesFor(db, companySymbolsOf(before), beforeSession) : {};
  const out = await applyCard(db, {
    uid, sessionId: body.sessionId, opId: body.opId, rev: body.rev, op: body.op, part: body.part, value: body.value,
    exchangeId: randomUUID(), exchangeOf, nowIso, names, frame,
  });
  const companies = await companiesFor(db, out.record, out.session);
  const thesis = thesisFor(out.session, out.record, companies, frame);
  if (out.stale) throw refuse(409, 'card_stale', { thesis });
  return res.status(200).json({ session: sessionViewOf(out.session), thesis, applied: out.applied });
}

// ── adopt, the builder's (§B4.5) ─────────────────────────────────────────────

async function handleAdoptThesis(body, res, { db, uid, frame = false }) {
  const statement = body.statement === undefined || body.statement === null ? null : body.statement;
  if (statement !== null && typeof statement !== 'string') throw refuse(400, 'invalid_request');
  const nowIso = new Date().toISOString();
  const { session, record } = await readInvestigation(db, { uid, sessionId: body.sessionId });
  const names = record ? await namesFor(db, companySymbolsOf(record), session) : {};
  const universe = universeOf(session);
  const companiesForRecord = (rec) => companiesOf(rec, { names, universe });
  const viewNow = async () => {
    const after = await readInvestigation(db, { uid, sessionId: body.sessionId });
    return thesisFor(after.session, after.record, after.record ? companiesForRecord(after.record) : null, frame);
  };
  let out;
  try {
    out = await adoptThesis(db, {
      uid, sessionId: body.sessionId, rev: body.rev, statement, companiesFor: companiesForRecord, adapter: SHARED_RESEARCH_ADAPTER,
      mintId: randomUUID, exchangeOf, nowIso, frame,
    });
  } catch (err) {
    if (err?.sharedResearch && err.code === 'card_stale') throw refuse(409, 'card_stale', { thesis: await viewNow() });
    throw err;
  }
  return res.status(200).json({ ...out, thesis: await viewNow() });
}

// ── question (Amendment C N-11, N-12; K-9): the investigation's question ──────────
//
// `{ action: 'question', sessionId, mode: 'propose' | 'set', text? }` on a builder opened from own words, while it is
// open and the switch is on. `propose` makes the partner's ONE proposal (at most one model call per session, counted as
// a framing); `set` is the player's free edit. Both answer `{ session, question, quota }`: `question` is the stored
// `{ text, by, at }`, or null — at a limit, after a failed call or a dropped proposal, with no error. With the switch
// off the action does not exist: it answers exactly as an unknown action does.

async function handleQuestion(body, res, { db, uid, frame = false }) {
  if (frame !== true) throw refuse(400, 'invalid_request');
  if (!isHostId(body.sessionId) || (body.mode !== 'propose' && body.mode !== 'set')) throw refuse(400, 'invalid_request');
  const t0 = Date.now();
  const settleBy = t0 + SETTLE_DEADLINE_MS;
  const nowIso = new Date(t0).toISOString();
  const { sessionId } = body;
  const answerWith = async (session, day, pending = null) => answer(res, 200, {
    session: sessionViewOf(session), question: sessionViewOf(session).question ?? null, quota: quotaViewOf(day ?? await readQuota(db, { uid, nowIso })),
  }, pending, settleBy);
  if (body.mode === 'set') {
    const text = playerQuestionOf(body.text);
    if (!text) throw refuse(400, 'invalid_working_question');
    const stored = await recordQuestion(db, { uid, sessionId, question: { text, by: 'player_wrote', at: nowIso }, nowIso });
    return answerWith(stored, null);
  }
  const begun = await beginQuestionProposal(db, { uid, sessionId, nowIso });
  if (!begun.run) return answerWith(begun.session, begun.day);
  const { session } = begun;
  const universe = universeOf(session);
  const observation = session.entry?.observation ?? '';
  // the attempt is marked and counted: nothing may fail between here and the call — an unreadable agent document leaves
  // the prompt's own fallback name (review F4)
  let agentSnap = null;
  try {
    agentSnap = session.attribution?.agentId ? await db.collection(AGENTS_COLLECTION).doc(session.attribution.agentId).get() : null;
  } catch (err) {
    console.warn('[shared-research] question: the agent could not be read; the partner goes unnamed:', err?.message || err);
  }
  const partnerName = partnerNameOf(agentSnap?.exists ? agentSnap.data() : null);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), QUESTION_MODEL_MS);
  let turn;
  try {
    turn = await runTurn({
      kind: 'frame', system: buildQuestionSystemPrompt({ partnerName }), user: renderFrameUser({ observation, universe }),
      schema: QUESTION_SCHEMA, signal: controller.signal, deadlineAt: Date.now() + QUESTION_MODEL_MS,
    });
  } catch (err) {
    // the attempt is marked and counted: a call that threw is a failed call, logged like one — never a second try
    turn = { ok: false, reason: 'turn_threw', usage: null, model: null, attempts: 1, elapsedMs: Date.now() - t0, costUsd: null, stopReason: null };
    console.error('[shared-research] question turn threw:', err?.message || err);
  } finally {
    clearTimeout(timer);
  }
  const kept = turn.ok ? proposedQuestionOf(turn.output, { observation, universe, partnerName }) : null;
  const failureReason = !turn.ok ? turn.reason : kept.ok ? null : `invalid_${kept.rule}`;
  const record = (outcome, reason) => modelCallRecord({ uid, session, intent: 'question', turn, outcome, failureReason: reason });
  if (!kept?.ok) return answerWith(session, begun.day, captureLog(record('failure', failureReason)));
  let stored;
  try {
    stored = await recordQuestion(db, { uid, sessionId, question: { text: kept.text, by: 'partner_proposed', at: new Date().toISOString() }, nowIso: new Date().toISOString(), ifNone: true });
  } catch (err) {
    // the call was paid: its record is written even when the question's write is not (review C4's rule)
    await settle(captureLog(record('failure', 'persist_failed')), settleBy);
    throw err;
  }
  return answerWith(stored, begun.day, captureLog(record('completion', null)));
}

// ── the research form (beta task 1.2, slice A): dark behind SHARED_RESEARCH_FORM_MODE ──
//
// One action, `form`, admitted only while the switch reads 'allowlist' and the player is on the allowlist (gate.js
// sharedResearchFormOnFor); with it off the action answers exactly as an unknown action does. `op: 'open'` opens a form
// session from the player's sentence or ticker; `op: 'step'` runs the form's next step — ONE model call and at most one
// search per request (ruling R2), inside the step's own limits; a retried request with the same stepId finds its step
// (beginStep's replay). The form's rules are form.js; this is only the request around them.

/** How long a market read (the last close, the earnings dates) may take, never past the step's deadline. */
export const FORM_MARKET_MS = 2_500;
const FORM_EARNINGS_WINDOW_DAYS = 31;

/** The EODHD key and a fetch bounded by FORM_MARKET_MS and by the step's own deadline (from the request's start `t0`). */
function formMarketOf(t0) {
  const apiKey = typeof process !== 'undefined' ? process.env?.EODHD_API_KEY : undefined;
  return {
    apiKey,
    fetchImpl: (url, opts) => globalThis.fetch(url, { ...opts, signal: AbortSignal.timeout(Math.max(1, Math.min(FORM_MARKET_MS, DEADLINE_MS - 1_000 - (Date.now() - t0)))) }),
  };
}
const dayAfter = (day, n) => new Date(Date.parse(`${day}T12:00:00.000Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** A form session's answer: the session, the record, its companies and the form so far, with what comes next. */
async function formAnswer(res, db, { session, record, day, replay = false, status = 200, extra = {} }, pending = null, settleBy = null) {
  let companies;
  try {
    companies = await companiesFor(db, record, session);
  } catch (err) {
    await settle(pending, settleBy); // the call's record is never left unsettled, as on the ledger step (review C4)
    throw err;
  }
  return answer(res, status, {
    ...extra,
    session: sessionViewOf(session),
    record: projectionOf(record, { lines: latestLinesOf(session), nowIso: new Date().toISOString() }),
    companies,
    form: formViewOf(session.form ?? null), // beta task 1.5: the model's own line is never sent (review DWA-2)
    next: session.form?.next ?? null,
    quota: quotaViewOf(day),
    ...(replay ? { replay: true } : {}),
  }, pending, settleBy);
}

async function handleForm(body, res, ctx) {
  if (body.op === 'open') return openForm(body, res, ctx);
  if (body.op === 'step') return stepFormClosing(body, res, ctx);
  throw refuse(400, 'invalid_request');
}

// ── the event record (beta task 2.2, session 2) ──
//
// The form's paths hand each writer a builder of its entries (ideaEvents/model.js), called inside the writer's
// transaction with the session it read (owner-checked) and the form it writes: the player's id is the gate's verified
// uid, never a body field. A step's attempt is the start time beginStep stored on the session, so a retried transaction
// builds the same entries and a re-run of a failed step builds new ones. Every time an entry holds is fixed before its
// transaction. Only the form's actions (FORM_ACTIONS, on the form's switch) pass a builder: the switch off, no writer is
// handed one, and nothing is written to the record.
const attemptOf = (s) => s?.lastStep?.startedAt ?? null;

// ── the player's monthly ledger (beta task 2.3, session 2) ──
//
// The form's step hands its writers `spend`: beginStep reserves the step's maximum on the research_forms line (the
// step's kind, from `admit`), recordStep and recordRead settle it at the real charge, failStep releases, settles or
// leaves it open (store.js, formSpend.js). The player's id is the gate's verified uid; the operation's id comes from the
// session, the step and the attempt this request began (the start time its beginStep stored). Only stepForm and
// readStep hand it: the switch off, nothing reads or writes the ledger.

/**
 * A step the ledger refused for lack of room (month_limit) or a stopped switch (paid_calls_stopped) is counted, by code
 * and month, in ONE best-effort write outside any transaction (the founder's answer 1 to session 1). It never changes or
 * delays the player's answer: where the runtime keeps the function alive after its answer (waitUntil), the write is
 * handed to it; elsewhere it runs on unawaited, bounded by its own deadline, and a failure is logged only
 * (refusals.js never throws).
 */
function countSpendRefusal(db, uid, err, nowIso) {
  if (!COUNTED_REFUSAL_CODES.includes(err?.spendRefusal)) return;
  const write = countPlayerSpendRefusal(db, { uid, code: err.spendRefusal, nowIso, increment: (n) => FieldValue.increment(n) });
  try {
    if (hasRuntimeWaitUntil()) waitUntil(write);
  } catch (e) {
    console.warn('[shared-research] waitUntil unusable for the refusal count:', e?.message || e);
  }
}

/**
 * Open: the player's words read as a ticker or a sentence (a ticker off the session's list stops here, at no cost).
 * Its day is the form's two (rulings answer 7). `run` (plans from a direction, session 1): a run's start opens through
 * here too, so the words are read, the record minted and the day counted in one place; it hands its own session id, its
 * clock and its start rules (the run in flight, the month, the run's block), and takes the opened session back instead
 * of the form's answer. Null (the older `open`): the answer is as it was.
 */
async function openForm(body, res, { db, uid }, run = null) {
  const nowIso = run?.nowIso ?? new Date().toISOString();
  const text = cleanPlayerText(body.text, OBSERVATION_MAX);
  if (!text) throw refuse(400, 'invalid_observation');
  if (!isValidForgeId(body.requestId)) throw refuse(400, 'invalid_request');
  const stamp = universeStampFor(uid);
  const universe = universeOf({ universe: stamp });
  const input = readFormInput(text, { universe });
  if (input.read === 'off_list') throw refuse(400, 'invalid_request', { reason: 'not_on_list', word: input.word });
  const playerExchange = exchangeOf({ who: 'player', kind: 'observation', text, at: nowIso });
  const selected = selectMethod({ entryKind: 'observation', uid, nowIso });
  const findings = built(openingFindingsOf({
    entryKind: 'observation', playerExchange, frame: null, names: [], stored: {}, nowIso, sourceRef: selected.method.sourceRef, universe,
  }).filter((f) => f.kind !== 'next_action'), nowIso);
  const names = await namesFor(db, input.symbol ? [input.symbol] : [], { universe: stamp });
  const opened = await openOwnWords(db, {
    uid, requestId: body.requestId, sessionId: run?.sessionId ?? randomUUID(),
    entry: { kind: 'observation', itemRef: null, question: normalizeQuestion(builderQuestionOf(text)), direction: null, observation: text, topic: null, names: [] },
    exchanges: [playerExchange], findings, nowIso, method: selected.stamp, thesis: null, universe: stamp,
    // beta task 1.5: a sentence's first step is its read (a ticker skips it, at no cost)
    form: awaitingReadOf(openingFormOf({ text, input, universe, names, nowIso })),
    events: (session) => openedEventsOf({ userId: uid, session, at: nowIso }),
    start: run?.start ?? formDayStartOf(db, { uid, nowIso }),
  });
  if (run) return opened;
  return formAnswer(res, db, { session: opened.session, record: opened.record, day: opened.day, replay: opened.replay === true });
}

/** The form a step runs on: the stored one, with the choice applied when pass 1 waits for it. Refused, before any call is counted, when no step can run. */
function formForStep(session, choice) {
  let form = session?.form;
  if (!form || form.schema !== FORM_SCHEMA_ID) throw refuse(400, 'invalid_intent', { reason: 'shape' });
  if (form.next === 'choose') {
    if (!choice) throw refuse(400, 'invalid_intent', { reason: 'choice_needed' });
    const chosen = chooseIn(form, choice, { universe: universeOf(session) });
    if (!chosen.ok) throw refuse(400, 'invalid_intent', { reason: chosen.reason });
    form = chosen.form;
  } else if (choice) {
    throw refuse(400, 'invalid_intent', { reason: 'no_choice_now' });
  }
  if (formStepKindOf(form) === null) throw refuse(400, 'invalid_intent', { reason: 'form_done' });
  return form;
}

/** The route's own step takes no turn: its work runs at once. */
const alone = (work) => work();

/**
 * Beta task 2.3, session 2 (review SA-1, SB-2): a form step whose reservation is closed when its request throws after
 * beginStep and before a writer takes the step (a store read that fails, before or after the call), by what the step
 * had STARTED (`spent`; store.js closeThrownFormStep, formSpend.js thrownCloseOf), as the go's item 5 says. Once a
 * writer has the step (recordStep, recordRead, failStep), it closes the reservation itself, or leaves it open when it
 * fails, and nothing more is done here. The answer is the throw's, unchanged.
 */
export async function stepFormClosing(body, res, ctx) {
  const spent = { begun: null, searched: false, search: null, called: false, turn: null, handed: false };
  try {
    return await stepForm(body, res, ctx, spent);
  } catch (err) {
    const b = spent.begun;
    if (b && !b.replay && !spent.handed) {
      await (ctx.inTurn ?? alone)(() => closeThrownFormStep(ctx.db, { uid: ctx.uid, sessionId: b.sessionId, stepId: b.stepId, attempt: b.attempt, nowIso: new Date().toISOString(), spend: spent }));
    }
    throw err;
  }
}

/**
 * Plans from a direction (session 1, ruling 3.3): the one step the route's `form` operation and a run's advance both
 * run. An advance hands three things, each absent on the route's own step, which then runs exactly as before:
 *   t0        the request's own start, so every deadline of every form's step counts from it
 *   inTurn    the request's turnstile: the reservation is taken, and the result written, one form after another
 *   stepIdOf  the server's id for the step a session can take now: a session that moved on since the request read
 *             it is refused as in flight, before anything is counted (ruling 3.6)
 */
async function stepForm(body, res, { db, uid, t0: began = null, inTurn = alone, stepIdOf = null }, spent) {
  const t0 = began ?? Date.now();
  const settleBy = t0 + SETTLE_DEADLINE_MS;
  const { sessionId, stepId } = body;
  if (!isHostId(sessionId) || !isUuid(stepId)) throw refuse(400, 'invalid_request');
  const choice = body.choice ?? null;
  if (choice !== null && !(isPlainObject(choice) && (choice.agent === true || typeof choice.symbol === 'string'))) throw refuse(400, 'invalid_request');
  const nowIso = new Date(t0).toISOString();
  let form = null;
  const begun = await inTurn(() => beginStep(db, {
    uid, sessionId, stepId, intent: FORM_INTENT, nowIso, nowMs: t0, shape: FORM_SHAPE,
    // plans from a direction (rulings answer 7): the form's own day of step calls
    stepCallsPerDay: FORM_STEP_CALLS_PER_DAY,
    admit: (s) => {
      if (stepIdOf && stepIdOf(s) !== stepId) throw refuse(409, 'step_in_flight');
      // beta task 1.5: the read's step id belongs to the read (its form keeps it): it never runs as a later step
      if (s?.form?.route?.stepId === stepId) throw refuse(400, 'invalid_intent', { reason: 'read_done' });
      form = formForStep(s, choice);
    },
    // beta task 2.3, session 2: the step's maximum, reserved by its kind once admit has chosen the form it runs on
    spend: { kindOf: () => formStepKindOf(form) },
  })).catch((err) => {
    countSpendRefusal(db, uid, err, nowIso);
    // beta task 2.4 (the go's item 6): a refusal of the form's step answers the form's own line for its code
    if (err?.sharedResearch) err.formStep = true;
    throw err;
  });
  // beta task 2.3, session 2 (review SA-1, SB-2): from here a reservation is this request's to close; on a throw before a
  // writer takes the step, stepFormClosing closes it by what `spent` records
  spent.begun = { sessionId, stepId, replay: begun.replay === true, attempt: begun.replay ? null : attemptOf(begun.session) };
  const day = await readQuota(db, { uid, nowIso });
  if (begun.replay) return formAnswer(res, db, { session: begun.session, record: begun.record, day, replay: true });
  const { session, record } = begun;
  // beta task 2.3, session 2: the attempt this request began (the start time beginStep stored), which names the step's
  // reservation; its closers settle or release that one, never a later run's
  const attempt = attemptOf(session);
  const universe = universeOf(session);
  const kind = formStepKindOf(form);
  const observation = session.entry?.observation ?? form.input.text;
  if (kind === 'read') return readStep(res, { db, uid, sessionId, stepId, session, record, form, day, t0, settleBy, universe, observation, attempt, spent, inTurn });
  // a failed attempt's search and cost stay on the form (ruling R1: a re-run never gets a free search)
  const formFailedOf = (reason, turn, retrievalTally, atIso) => (f) => failedFormStep(f, {
    step: {
      stepId, pass: form.pass, kind, searched: (retrievalTally?.calls ?? 0) > 0, calls: turn ? (turn.attempts ?? 1) : 0, failed: reason,
      costUsd: Math.round(((turn?.costUsd ?? 0) + (retrievalTally?.costDollars ?? 0)) * 1e6) / 1e6, elapsedMs: Date.now() - t0, at: atIso,
    },
    nowIso: atIso,
  });
  // `checked`: the step's checks, when it failed after them (its save lost): what they took out goes on its entry
  const failed = async (status, reason, { turn = null, retrievalTally = null, refundCall = false, checked = null } = {}) => {
    spent.handed = true; // failStep closes the reservation from here, or leaves it open when it fails
    const atIso = new Date().toISOString();
    const elapsedMs = Date.now() - t0;
    await inTurn(() => failStep(db, {
      uid, sessionId, stepId, reason, nowIso: atIso, refundCall, formFailed: formFailedOf(reason, turn, retrievalTally, atIso),
      events: (s, after) => failedStepEventsOf({
        userId: uid, session: s, after, kind, stepId, attempt: attemptOf(s), at: atIso, reason, turn, retrieval: retrievalTally, universe, elapsedMs, query, checked,
      }),
      // every call of failed() comes after the search below, so `r` is the step's search (or null: none was made)
      spend: { turn, search: r, attempt },
    }));
    if (turn) {
      await recordTurnOutcome(db, { researchWorkId: session.researchWorkId, uid, kind: 'failure', elapsedMs: turn.elapsedMs, usage: turn.usage, atIso, label: 'shared-research' });
    }
    const pending = turn || retrievalTally?.calls ? captureLog(modelCallRecord({ uid, session, stepId, intent: FORM_INTENT, turn, retrieval: retrievalTally, outcome: 'failure', failureReason: reason })) : null;
    const after = await readInvestigation(db, { uid, sessionId }).catch(() => ({ session, record }));
    return formAnswer(res, db, { session: after.session, record: after.record, day, status, extra: { error: 'step_failed', reason } }, pending, settleBy);
  };

  // One search at most, none for the retry (ruling R1: at most three for one idea).
  const open = openFieldsOf(form);
  const focus = kind === 'retry' ? null : formFocusOf({ kind, observation, form, pending: form.pending, open });
  const symbols = form.choice ? [form.choice.symbol] : [];
  spent.searched = kind !== 'retry';
  const r = kind === 'retry' ? null : await retrieve({ question: record.question, focus, symbols });
  spent.search = r;
  const query = r ? queryOf({ question: record.question, focus, symbols }) : null;
  const retrievalTally = { calls: r ? 1 : 0, costDollars: r && !r.error ? (r.costDollars ?? 0) : 0, elapsedMs: r?.elapsedMs ?? 0 };
  const readMs = r && !r.error ? Date.parse(r.readAt) : NaN;
  const items = r && !r.error ? r.items.map((it) => (it.publishedDate && Date.parse(it.publishedDate) > readMs ? { ...it, publishedDate: null } : it)) : [];
  const retrievalState = !r ? 'none' : r.error ? 'failed' : 'items';

  // The prompt, sized before any call.
  const agentSnap = session.attribution?.agentId ? await db.collection(AGENTS_COLLECTION).doc(session.attribution.agentId).get() : null;
  const partnerName = partnerNameOf(agentSnap?.exists ? agentSnap.data() : null);
  const system = buildFormSystemPrompt({ kind, partnerName, universe });
  const stepsLeft = Math.max(0, FORM_STEP_MAX - form.stepsUsed - 1);
  const fit = fitPrompt({
    system, findings: currentFindingsOf(record), items, protectedIds: new Set(formFindingIdsOf(form)),
    render: (parts) => renderFormUser({
      kind, observation, form, findings: parts.findings, items: parts.items, retrieval: retrievalState, universe, stepsLeft, open,
      pending: form.pending, questionTooLong: form.fields.question.tooLong === true,
    }),
  });
  // beta task 2.3, session 2 (ruling 1, option A): the request's own ceiling in UTF-8 bytes of system prompt and user
  // message (formSpend.js FORM_STEP_MAX_BYTES), which the step's reservation was sized on, refused through the same
  // path before any call. Each fire logs one line of lengths only. The search already made is settled, never released.
  const over = fit.ok ? formRequestOverOf({ kind, system, user: fit.user }) : null;
  if (over) console.warn(`[shared-research] FORM_STEP_CEILING ${kind}: system ${over.systemBytes} + user ${over.userBytes} bytes, over ${over.maxBytes}`);
  if (!fit.ok || over) {
    spent.handed = true;
    const atIso = new Date().toISOString();
    const elapsedMs = Date.now() - t0;
    await inTurn(() => failStep(db, {
      uid, sessionId, stepId, reason: 'prompt_too_large', nowIso: atIso, refundCall: true, formFailed: formFailedOf('prompt_too_large', null, retrievalTally, atIso),
      events: (s, after) => failedStepEventsOf({
        userId: uid, session: s, after, kind, stepId, attempt: attemptOf(s), at: atIso, reason: 'prompt_too_large', retrieval: retrievalTally, universe, elapsedMs, query,
      }),
      spend: { turn: null, search: r, attempt },
    }));
    if (retrievalTally.calls) await settle(captureLog(modelCallRecord({ uid, session, stepId, intent: FORM_INTENT, turn: null, retrieval: retrievalTally, outcome: 'failure', failureReason: 'prompt_too_large' })), settleBy);
    // the form's own line (the founder's answer 1 of 17 Dec 2026); the reason the records keep is still prompt_too_large
    throw refuse(400, 'form_step_too_large');
  }

  // One model turn, its answer capped (ruling R2: a reply cut off at the cap fails its step).
  const budgetMs = Math.min(r ? MODEL_AFTER_RETRIEVAL_MS : MODEL_MS, DEADLINE_MS - (Date.now() - t0));
  if (budgetMs <= 0) return failed(504, 'deadline', { retrievalTally, refundCall: true });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), budgetMs);
  let turn;
  spent.called = true;
  try {
    turn = await runTurn({
      kind: 'step', system, user: fit.user, schema: kind === 'area' ? FORM_AREA_SCHEMA : FORM_SCHEMAS[kind], signal: controller.signal, deadlineAt: Date.now() + budgetMs, maxOutputTokens: FORM_STEP_OUTPUT_TOKENS,
    });
  } finally {
    clearTimeout(timer);
  }
  spent.turn = turn;
  if (!turn.ok) return failed(turn.reason === 'aborted' ? 504 : 200, turn.reason, { turn, retrievalTally });
  if (Date.now() - t0 > DEADLINE_MS) return failed(504, 'deadline', { turn, retrievalTally });

  // the peer map (beta task 1.4): read by code after the model's turn, on a pass-2 step, for the chosen stock on the
  // session's list today; it widens the last step's earnings read and joins the peers once the form is final — the
  // model never sees it. Its peers' names are read in the step's one names read, so a company has one name on the form
  // (rule 7); the step's checks are handed only the names of the step's own companies, exactly as with no map, so a
  // name read for a map peer alone never reaches a check, a stored line or the next step's prompt (rule 1).
  // A map that cannot be read leaves the form as it would be with no map: never the model's fault.
  let readsMap = form.pass === 2 && Boolean(form.choice);
  let mapSymbols = [];
  try {
    mapSymbols = readsMap ? peerMapSymbolsOf(form.choice.symbol) : [];
  } catch (err) {
    console.error('[shared-research] the peer map read threw:', err?.message || err);
    readsMap = false;
  }

  // The form's checks: one bad sentence or one bad finding never fails the step (rule 7).
  const formSymbols = formSymbolsOf(turn.output, form, { universe });
  const namesRead = await namesFor(db, [...formSymbols, ...mapSymbols.filter((s) => !formSymbols.includes(s))], session);
  const names = Object.fromEntries(formSymbols.filter((s) => Object.hasOwn(namesRead, s)).map((s) => [s, namesRead[s]]));
  const persistIso = new Date().toISOString();
  const todayEt = etDateOf(persistIso);
  const partnerExchangeId = randomUUID();
  let mapPeers = null;
  try {
    // a customer link's sentence names the chosen stock as the form shows it (form.choice.name), and each peer by the name
    // it shows under (task 1.7, the founder's answer 5b; review KB-1)
    mapPeers = readsMap
      ? peerMapPeersOf(form.choice.symbol, { universe, todayEt, names: form.choice.name ? { ...namesRead, [form.choice.symbol]: form.choice.name } : namesRead })
      : null;
  } catch (err) {
    console.error('[shared-research] the peer map read threw:', err?.message || err);
    mapPeers = null;
  }
  let checked;
  try {
    checked = checkFormTurn(kind, turn.output, {
      form, session, record, items: fit.items, readAt: r && !r.error ? r.readAt : null, partnerExchangeId, nowIso: persistIso, todayEt,
      mintFindingId: newFindingId, universe, names, partnerName, observation, mapPeers,
    });
  } catch (err) {
    console.error('[shared-research] form validation threw:', err?.message || err);
    return failed(200, 'invalid_unparseable', { turn, retrievalTally });
  }
  if (!checked.ok) return failed(200, `invalid_${checked.rule}`, { turn, retrievalTally });

  // The market reads code needs (never the model's): the last close for a price wrong-if, the earnings dates on the last step.
  // The map's symbols are read apart from the step's own (task 1.7 review, KB-3): the step's own read is the one it makes
  // with no map, so a read that fails because of a map symbol can never move the next check later.
  const market = formMarketOf(t0);
  const fromMap = checked.needs.earningsFromMap ?? [];
  const ownEarnings = checked.needs.earnings ? checked.needs.earnings.filter((s) => !fromMap.includes(s)) : null;
  const earningsWindow = { from: todayEt, to: dayAfter(todayEt, FORM_EARNINGS_WINDOW_DAYS), ...market };
  const [close, earningsOwn, earningsMap] = await Promise.all([
    checked.needs.close ? readLastClose({ symbol: checked.needs.close, onOrBefore: todayEt, ...market }) : null,
    ownEarnings ? readEarningsDates({ symbols: ownEarnings, ...earningsWindow }) : null,
    ownEarnings && fromMap.length ? readEarningsDates({ symbols: fromMap, ...earningsWindow }) : null,
  ]);
  const earnings = earningsWithMapOf(earningsOwn, earningsMap, fromMap);
  // the map's read failing leaves the date as with no map; it is logged, never stored (review RB-1)
  if (earningsMap && !earningsMap.ok) console.error('[shared-research] the peer map earnings read failed:', earningsMap.reason ?? 'unknown');
  const findingsById = new Map([...currentFindingsOf(record), ...checked.findings].map((f) => [f.findingId, f]));
  // a read that failed is said on the step, and only then: the step goes on without it. Nothing else of its end tells a search
  // that failed from one that found nothing, and a later step's wrong-if writes over the reason that the close was not read
  // (a run's ending asks for both: directionPlans/run.js)
  const step = {
    stepId, pass: form.pass, kind, searched: Boolean(r), ...(r?.error ? { searchFailed: true } : {}), ...(close?.ok === false ? { closeFailed: true } : {}), calls: turn.attempts ?? 1,
    costUsd: Math.round(((turn.costUsd ?? 0) + retrievalTally.costDollars) * 1e6) / 1e6, elapsedMs: Date.now() - t0, at: persistIso,
  };
  const nextForm = withNotes(settleFormStep(checked.form, { close, earnings, todayEt, step, findingsById, nowIso: persistIso, mapPeers }), checked.notes);
  // plans from a direction (session 2): a form this step finishes complete stores its board row in the same save
  // (directionPlans/row.js). The last stored night's facts are read here, before the save: two documents at most, and
  // only on the step that finishes a form. A read that fails leaves the row without its risk word; it never fails the step.
  // HOW LONG TO FOLLOW THE PLAN (the build page and the go of 30 Dec 2026). Beside that read, ONE more read is made, and only
  // when it is needed (row.js longerReadNeededOf): the plan's test holds no day, and the answers this step holds in its
  // hands (the form's own two reads above, 31 days ahead) list no report of the chosen company after today. It asks for
  // that company's report days alone, SPAN_REPORT_READ_DAYS ahead, through the same bounded fetch as the form's own
  // market reads, so it never keeps the step past the step's own limit. A read that fails, throws or lists none leaves
  // the plan its three months; it never fails the step. The form's own reads, the dates the form keeps and its next
  // check are not touched by it: its answer goes to the row alone.
  const finished = nextForm.state === 'complete';
  const chosen = nextForm.choice?.symbol;
  const heldReports = finished ? ownReportDaysOf([{ symbols: ownEarnings, answer: earningsOwn }, { symbols: fromMap, answer: earningsMap }], chosen) : [];
  const readLongerReports = async () => {
    try {
      return await readEarningsDates({ symbols: [chosen], from: todayEt, to: dayAfter(todayEt, SPAN_REPORT_READ_DAYS), ...market });
    } catch (err) {
      console.error('[shared-research] the longer report read threw:', err?.message || err);
      return { ok: false, reason: 'threw' };
    }
  };
  const [rowNight, longerReports] = finished
    ? await Promise.all([readRiskNight(db, { symbol: chosen, todayEt }), longerReadNeededOf(nextForm, todayEt, heldReports) ? readLongerReports() : null])
    : [null, null];
  const partnerExchange = exchangeOf({
    who: 'partner', kind: 'step', text: checked.text, at: persistIso, stepId, intent: FORM_INTENT,
    findingIds: checked.findings.map((f) => f.findingId),
    retrieval: r && !r.error ? retainedRetrievalOf({ readAt: r.readAt, items: fit.items, findings: checked.findings }) : null,
  }, { mintId: () => partnerExchangeId });

  let saved;
  spent.handed = true; // recordStep settles the reservation; if it throws, failStep closes it
  try {
    saved = await inTurn(() => recordStep(db, {
      uid, sessionId, stepId, findings: checked.findings, summary: null, expectedRev: (record.summaryRevisions ?? []).length,
      turn: { elapsedMs: turn.elapsedMs, usage: turn.usage }, partnerExchange, retrieval: retrievalTally, query, nowIso: persistIso,
      formUpdate: () => nextForm,
      events: (s, after) => stepEventsOf({
        userId: uid, session: s, after, kind, stepId, attempt: attemptOf(s), at: persistIso, turn, retrieval: retrievalTally, universe, elapsedMs: step.elapsedMs, query, checked,
      }),
      spend: { turn, search: r, attempt },
      // the row is worked out inside the save, from the form and the record it writes and the session it read
      row: rowNight ? (written, recordWritten, stored) => planRowOf({
        form: written, findings: recordWritten.findings, urls: searchedUrlsOf(stored, r && !r.error ? fit.items : []), night: rowNight, nowIso: persistIso,
        startedFrom: stored.startedFrom, offerId: stored.offerId, reports: { held: heldReports, longer: longerReports },
      }) : null,
    }));
  } catch (err) {
    const code = err?.code ?? 'persist_failed';
    const cancellation = code === 'summary_conflict' || err?.extra?.cancellation === true;
    if (cancellation || err?.researchRecord) return failed(409, code, { turn, retrievalTally, checked });
    return failed(500, 'persist_failed', { turn, retrievalTally, checked });
  }
  const pending = captureLog(modelCallRecord({ uid, session, stepId, intent: FORM_INTENT, turn, retrieval: retrievalTally, outcome: 'completion', notes: checked.notes.map((n) => n.code) }));
  // Plain plan ideas, Part B (dark: with the switch off nothing here runs and no call is made). The form is stored
  // complete by the save above, so nothing the stage does or fails at can cost it: the stage never throws, writes only
  // `session.plainLines` beside the form, and the step's answer below is the one the save gave, unchanged. With the
  // switch at 'question' the call asks for the question alone.
  if (plainQuestionsOn() && saved.session?.form?.state === 'complete') {
    await runPlainStage({ db, uid, sessionId, stepId, attempt, t0, session: saved.session, tests: plainTestsOn(), inTurn, store: { reservePlainLines, recordPlainLines } });
  }
  return formAnswer(res, db, { session: saved.session, record: saved.record, day, extra: { changed: { findings: checked.findings.length } } }, pending, settleBy);
}

/**
 * Beta task 1.5: THE READ STEP, a sentence form's first request (the plan's ruling on Q2). One model call with no
 * search, its own limits (FORM_READ_MODEL_MS, FORM_READ_OUTPUT_TOKENS, within the request's deadline) and the form
 * steps' model; code decides the route (formRoute.js) and the form takes it (formReadOf). A read that fails — an error,
 * a timeout, a refusal, a reply cut off, an answer code cannot read, no time left — makes the form an idea and answers
 * 200, never 504: it never goes through failStep's form update, so the form's failed steps are not touched. Saved by
 * recordRead, which leaves the form's and the session's step counts as they are; the call counts on the player's day
 * as any call (Q-G), and is given back when none was made. A `none` form's fixed line is its only partner exchange.
 */
async function readStep(res, { db, uid, sessionId, stepId, session, record, form, day, t0, settleBy, universe, observation, attempt, spent, inTurn = alone }) {
  const budgetMs = Math.min(FORM_READ_MODEL_MS, DEADLINE_MS - (Date.now() - t0));
  let turn = null;
  if (budgetMs > 0) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), budgetMs);
    try {
      spent.called = true;
      turn = await runTurn({
        kind: 'step', system: buildFormReadSystemPrompt(), user: renderFormReadUser({ observation }), schema: FORM_READ_SCHEMA, signal: controller.signal,
        deadlineAt: Date.now() + budgetMs, maxOutputTokens: FORM_READ_OUTPUT_TOKENS,
      });
    } catch (err) {
      console.error('[shared-research] the form read threw:', err?.message || err);
      turn = { ok: false, reason: 'read_threw', usage: null, attempts: 1, elapsedMs: Date.now() - t0, costUsd: null };
    } finally {
      clearTimeout(timer);
    }
  }
  spent.turn = turn;
  const persistIso = new Date().toISOString();
  let decided;
  try {
    decided = formRouteOf({ sentence: observation, turn, universe });
  } catch (err) {
    console.error('[shared-research] the form route threw:', err?.message || err);
    decided = threwRouteOf({ sentence: observation, turn, universe });
  }
  const route = {
    ...decided, stepId, calls: turn?.attempts ?? 0, costUsd: Math.round((turn?.costUsd ?? 0) * 1e6) / 1e6, elapsedMs: Date.now() - t0, at: persistIso,
  };
  // one company's name as the form shows it, read as a ticker-first input's is (openForm); a read that fails leaves the
  // list's own name
  let names = {};
  if (route.kind === 'one_company') {
    try {
      names = await namesFor(db, [route.company.symbol], session);
    } catch (err) {
      console.error('[shared-research] the form read\'s names read failed:', err?.message || err);
    }
  }
  const nextForm = formReadOf(form, route, { names, nowIso: persistIso });
  const partnerExchange = route.kind === 'none'
    ? exchangeOf({ who: 'partner', kind: 'step', text: route.shown, at: persistIso, stepId, intent: FORM_INTENT, findingIds: [] })
    : null;
  const notes = [`read:${route.kind}`, ...(route.overrode ? [`read_overrode:${route.overrode}`] : [])];
  let saved;
  spent.handed = true; // recordRead settles or releases the reservation; if it throws, failStep closes it
  try {
    saved = await inTurn(() => recordRead(db, {
      uid, sessionId, stepId, turn: turn ? { ok: turn.ok === true, elapsedMs: turn.elapsedMs, usage: turn.usage } : null, partnerExchange,
      refundCall: turn === null, nowIso: persistIso, formUpdate: () => nextForm,
      events: (s, after) => readEventsOf({ userId: uid, session: s, after, stepId, attempt: attemptOf(s), at: persistIso, turn, elapsedMs: route.elapsedMs }),
      spend: { turn, attempt },
    }));
  } catch (err) {
    const code = err?.code ?? 'persist_failed';
    const cancellation = code === 'summary_conflict' || err?.extra?.cancellation === true;
    const reason = cancellation || err?.researchRecord ? code : 'persist_failed';
    const atIso = new Date().toISOString();
    // a lost read leaves the form waiting for its read, its counters and failed steps untouched (Q3); a call it paid for
    // stays in the form's cost (Q-F, as ruling R1 keeps a failed step's) and in the record's telemetry (review DWA-7)
    const lostCost = Number.isFinite(turn?.costUsd) ? turn.costUsd : 0;
    const keepCost = lostCost > 0 ? (f) => ({ ...f, costUsd: Math.round((f.costUsd + lostCost) * 1e6) / 1e6 }) : null;
    const elapsedMs = Date.now() - t0;
    await inTurn(() => failStep(db, {
      uid, sessionId, stepId, reason, nowIso: atIso, refundCall: turn === null, formFailed: keepCost,
      events: (s, after) => failedStepEventsOf({ userId: uid, session: s, after, kind: 'read', stepId, attempt: attemptOf(s), at: atIso, reason, turn, elapsedMs }),
      spend: { turn, search: null, attempt },
    }));
    if (turn) {
      await recordTurnOutcome(db, { researchWorkId: session.researchWorkId, uid, kind: 'failure', elapsedMs: turn.elapsedMs, usage: turn.usage, atIso, label: 'shared-research' });
    }
    const pending = turn ? captureLog(modelCallRecord({ uid, session, stepId, intent: FORM_INTENT, turn, outcome: 'failure', failureReason: reason, notes })) : null;
    const after = await readInvestigation(db, { uid, sessionId }).catch(() => ({ session, record }));
    return formAnswer(res, db, { session: after.session, record: after.record, day, status: cancellation || err?.researchRecord ? 409 : 500, extra: { error: 'step_failed', reason } }, pending, settleBy);
  }
  const pending = turn ? captureLog(modelCallRecord({
    uid, session, stepId, intent: FORM_INTENT, turn, outcome: turn.ok ? 'completion' : 'failure', failureReason: turn.ok ? null : (turn.reason ?? null), notes,
  })) : null;
  return formAnswer(res, db, { session: saved.session, record: saved.record, day, extra: { changed: { findings: 0 } } }, pending, settleBy);
}

// ── the plan file (beta task 2.1, session 2): on the research form's own switch ──
//
// One action, `plan`, with four operations: `save` follows a finished form (its session id is the plan's id), `list`
// lists the player's plans, `read` reads one whole, `stop` stops following one. It is admitted on exactly the form's
// condition (FORM_ACTIONS below: one admission for both); with the switch off it answers exactly as an unknown action
// does, and no GET reads a plan. The player's id is the gate's verified uid; no body field is read as an id. Every read
// and write is the plan store's (ideaPlans/store.js): no model call and no search. Save and stop each hand their writer
// the plan's entry (beta task 2.2, session 2), at the time the plan holds.
//
// A plan is answered whole as its page reads it: a check day that has passed is left out (directionPlans/pageCheckDay.js).
// That is so for each of the four ways a plan leaves here: a save, a read, a stop, and the refusal of a stop that comes
// with the plan as it is now (`plan_stale`), which the page draws too. The stored plan keeps its day. The same cut leaves
// out what a plan keeps for the server alone, `atFollow` among it: a save's answer is as it was before that field.

async function handlePlan(body, res, { db, uid }) {
  const nowIso = new Date().toISOString();
  const pageOf = (plan) => pagePlanOf(plan, etDateOf(nowIso));
  if (body.op === 'save') {
    if (!isHostId(body.sessionId)) throw refuse(400, 'invalid_request');
    const saved = await savePlan(db, {
      uid, sessionId: body.sessionId, nowIso, events: (plan) => [planFollowedEventOf({ userId: uid, plan, at: nowIso })],
      // what the plan keeps from this moment (the plan thread's page of 31 Dec 2026, part 2): the pattern family of its
      // archetype and its stock's sector fund, by the update panel's own rule, and the "Follow until" day of the form's
      // stored row, by the board's. The save already holds the session, so this reads nothing; a fact that is not known
      // is null, and none of it can fail the follow (ideaPlans/model.js planOf)
      atFollow: (plan, session) => atFollowOf({ plan, until: followUntilOf(session?.planRow) }),
    });
    return answer(res, 200, { plan: pageOf(saved.plan), ...(saved.replay ? { replay: true } : {}) });
  }
  if (body.op === 'list') return answer(res, 200, await listPlans(db, { uid }));
  if (body.op === 'read') {
    if (!isHostId(body.planId)) throw refuse(400, 'invalid_request');
    return answer(res, 200, { plan: pageOf(await readPlan(db, { uid, planId: body.planId })) });
  }
  if (body.op === 'stop') {
    if (!isHostId(body.planId) || !Number.isInteger(body.rev) || body.rev < 1) throw refuse(400, 'invalid_request');
    const stopped = await stopPlan(db, { uid, planId: body.planId, rev: body.rev, nowIso, events: (plan) => [planStoppedEventOf({ userId: uid, plan, at: nowIso })] })
      .catch((err) => { throw err?.code === 'plan_stale' ? refuse(409, 'plan_stale', { ...err.extra, plan: pageOf(err.extra?.plan) }) : err; });
    return answer(res, 200, { plan: pageOf(stopped.plan), ...(stopped.replay ? { replay: true } : {}) });
  }
  throw refuse(400, 'invalid_request');
}

// ── plans from a direction (session 1): the run ──────────────────────────────
//
// A run is one start: a direction (up to three forms), an idea or one company (one form), or words nothing can be
// researched for (no form, and a message). Three operations, each on the form's switch (FORM_ACTIONS below; the switch
// off, each answers as an unknown action or an unknown read does today): `run` `start`, `run` `advance`, and the read
// `GET ?runId=`. The rules are api/_utils/directionPlans (run.js, fanOut.js, store.js, advance.js); every line a
// player reads is in directionPlans/lines.js. The older `form` operations answer as they did: the run's fields are on
// the run, never on them.

/** A response that keeps what a handler answers instead of sending it: how an advance reads its steps' endings. */
function heldResponse() {
  const held = { status: 200, body: null };
  const res = {
    status(code) { held.status = code; return res; },
    setHeader() { return res; },
    json(body) { held.body = body; return res; },
  };
  return { res, held };
}

/**
 * The line picker for this request (session 2; the screens' addition of 23 Dec 2026, point 5: no failure line of the
 * Plans tab's read or of a run's operation ends with "Try again"): the run's own picker (directionPlans/lines.js
 * runFailureLineOf) for the Plans tab's read, the run's own read and the run's operations (gate.js isPlansRequest),
 * and only for a caller the form's switch admits; null for every other request, so the older form's lines, and every
 * answer with the switch off, stay as they are. The handler's two catches hand it, so a failure anywhere in such a
 * request (the notice's read included) is answered through it.
 * THE PANEL'S ACTION KEEPS ONE LINE OF THE PLAN'S OWN (beta task 3.3, review UP4-2): a Stop from the panel refused for
 * a revision that moved (`plan_stale`) is answered with the plan's approved line for exactly that (ideaPlans/words.js),
 * as the plan page's own Stop is. The plan moved; nothing went wrong, and the picker would have said that something did.
 */
const panelLineOf = (code, line, extra) => (code === 'plan_stale' ? line : runFailureLineOf(code, line, extra));
const plansLineFor = (req, admitted) => {
  if (!admitted || !isPlansRequest(req)) return null;
  return req.method === 'POST' && req.body?.action === 'panel' ? panelLineOf : runFailureLineOf;
};

/**
 * Start: one POST with the player's text, or an offer's id, and a requestId. The same requestId again answers the same
 * run and charges nothing more. An offer's id is looked up in the catalogue (run.js runOfferOf): unknown while the offered
 * directions' switch is off, for a held entry, and for an id it does not hold. No words sent beside an id are read.
 * `startedFrom` may come beside either: where the thought came from and the thought (directionPlans/startedFrom.js). One
 * that is not valid is dropped, and the run starts all the same.
 * An offer's id that was found is kept on the run's first session, beside `run` (store.js runStartOf): the plan's
 * row then says which offered direction it came from. The research is given the offer's text, as before, and never the id.
 */
async function startRun(body, res, { db, uid }) {
  const t0 = Date.now();
  const nowIso = new Date(t0).toISOString();
  const offered = Object.hasOwn(body, 'offerId');
  const text = offered ? runOfferOf(body.offerId) : body.text;
  if (offered && text === null) throw refuse(400, 'invalid_request', { reason: 'offer_unknown' });
  const sessionId = randomUUID();
  // past the refusal above, an offer's id is one the catalogue holds and may start
  const rules = runStartOf(db, { uid, sessionId, nowIso, nowMs: t0, startedFrom: startedFromOf(body.startedFrom), offerId: offered ? body.offerId : null });
  const opened = await openForm({ ...body, text }, null, { db, uid }, { sessionId, nowIso, start: rules.start });
  // a requestId that an older form open made names no run
  if (!isRunOrigin(opened.session)) throw refuse(400, 'invalid_request');
  const replay = opened.replay === true;
  const read = replay ? await readRun(db, { uid, runId: opened.session.sessionId }) : null;
  const run = await runAnswerOf(db, { uid, origin: read?.origin ?? opened.session, siblings: read?.siblings ?? [], nowMs: t0, note: replay ? null : rules.out.note });
  // one line for the log at each run operation: ids, codes and counts, never a word the player typed (run.js)
  console.log(runLogLineOf({ op: 'start', view: run, origin: read?.origin ?? opened.session, siblings: read?.siblings ?? [], replay }));
  return answer(res, 200, { run, ...(replay ? { replay: true } : {}) });
}

/**
 * Advance: one POST with the runId. The server decides what comes next and moves every form that can move, each by the
 * route's own form step (stepFormClosing), answering into a held response. A request that finds a step in flight, or
 * that read the run a moment too early, answers `busy` with the run as it is, and charges nothing.
 */
async function advanceRunOp(body, res, { db, uid }) {
  const t0 = Date.now();
  if (!isHostId(body.runId)) throw refuse(400, 'invalid_request');
  const step = async (stepBody, stepCtx) => {
    const { res: into, held } = heldResponse();
    await stepFormClosing(stepBody, into, stepCtx);
    return held;
  };
  const moved = await advanceRun({ db, uid, runId: body.runId, t0 }, { step });
  const run = await runAnswerOf(db, { uid, origin: moved.read.origin, siblings: moved.read.siblings, nowMs: Date.now() });
  console.log(runLogLineOf({ op: 'advance', view: run, origin: moved.read.origin, siblings: moved.read.siblings, steps: moved.endings, busy: moved.busy === true }));
  return answer(res, 200, { run, ...(moved.busy ? { busy: true } : {}) });
}

async function handleRun(body, res, ctx) {
  if (body.op === 'start') return startRun(body, res, ctx);
  if (body.op === 'advance') return advanceRunOp(body, res, ctx);
  throw refuse(400, 'invalid_request');
}

/** The run's own read: its sessions by id, the run as the screens read it, and no write. */
async function readRunOp(req, res, { db, uid, invited, nowMs }) {
  if (invited) await assertNoticeAccepted(db, { uid });
  const runId = invited ? invitedIdOf(req.query.runId) : req.query.runId;
  if (!isHostId(runId)) throw refuse(400, 'invalid_request');
  const read = await readRun(db, { uid, runId });
  if (!read) throw refuse(404, 'run_not_found');
  return res.status(200).json({ run: await runAnswerOf(db, { uid, origin: read.origin, siblings: read.siblings, nowMs }) });
}

/**
 * The plan page's picture (planPicture/answer.js, which reads nothing while it is off, or for a caller the form's switch does not admit).
 * A day it marks that has passed by now is left out (directionPlans/pageCheckDay.js).
 *
 * `&replay=1` asks for the replay of a followed plan's pattern in its place: `{ patternReplay, code }`, on the same terms
 * (monitoring in tabs, the server half, Part E). Any other value of it is not read, and the picture is answered.
 */
async function readPictureOp(req, res, { db, uid, invited, nowMs }) {
  if (invited) await assertNoticeAccepted(db, { uid });
  const todayEt = etDateOf(new Date(nowMs).toISOString());
  const replay = req.query.replay === '1' ? { startDayOf, todayEt } : null;
  const { picture, patternReplay, code } = await pictureAnswerOf(() => db, {
    uid, id: invited ? invitedIdOf(req.query.picture) : req.query.picture, admitted: invited || sharedResearchFormOnFor(uid),
    readPlan: (planId) => readPlan(db, { uid, planId }), readForm: (sessionId) => readOwnedSession(db, { uid, sessionId }), replay,
  });
  return res.status(200).json(replay === null ? { picture: pagePictureOf(picture, todayEt), code } : { patternReplay: pageReplayOf(patternReplay, todayEt), code });
}

/**
 * Work that ran past its deadline goes on after the answer: handed to the runtime where it keeps the function alive
 * (waitUntil, as for the shadow log above). Where there is none, nothing waits for it. `work` never rejects.
 */
function keepAlive(work) {
  try {
    if (hasRuntimeWaitUntil()) waitUntil(work);
  } catch (e) {
    console.warn('[shared-research] waitUntil unusable for a late read:', e?.name ?? 'unknown');
  }
}

/**
 * The Plans tab's one read (session 2; the screens' contract v1.1, section 1): `plansTab`, `pilot`, the notice for an
 * invited player (the founder's account gets none), and the tab itself (directionPlans/tab.js). Before an invited
 * player has accepted the notice it still answers 200, with the notice and the day's two and nothing else: no session,
 * no plan, no ledger and no offered direction is read, and the screen learns it is a pilot player's and can show the
 * notice. It writes nothing of a player's. Tonight's offered directions are read beside the tab's own reads, under a
 * deadline (directionPlans/offers.js): with their switch on, a market night's first read stores the night's three, one
 * shared document with nothing of a player's in it.
 */
async function readTabOp(res, { db, uid, invited, nowMs }) {
  const notice = invited ? noticeViewOf(await readNotice(db, { uid })) : null;
  const head = { plansTab: true, pilot: invited === true, ...(notice ? { notice } : {}) };
  if (notice && notice.accepted !== true) return res.status(200).json({ ...head, runs: await readTabDay(db, { uid, nowMs }) });
  const offers = readTabOffers(db, { nowMs, keepAlive });
  // each followed row's "last check" state is the update panel's own rule (beta task 3.3), read from the plan the tab holds
  const tab = await readPlansTab(db, {
    uid, nowMs, checkOf: rowCheckOf, offers,
    // the pattern's state on each followed row (the plan thread's page of 31 Dec 2026, part 1): the panel's own read
    // of it, handed only while its switch is on. Off, the tab is handed no rule: it reads nothing more and sets no timer.
    patternOf: planPatternStateOn() ? (plan, { todayEt }) => readRowPattern(db, { uid, plan, todayEt }) : null,
    // "Feel alive", part B, page 1: the tracked numbers of each followed row, only while their switch is on. Off, the tab
    // is handed no rule for them, nothing of theirs runs, and its answer is byte for byte what it was. An invited player
    // is handed none either way: their view names every field they are sent and does not name this piece, so a read
    // for them would be thrown away (and a slow one would hold their tab to its deadline for nothing)
    trackedOf: planTrackedNumbersOn() && invited !== true ? rowTrackingOf(db, { uid, nowMs }) : null,
  });
  return res.status(200).json({ ...head, ...tab });
}

// ── the update panel (beta task 3.3) ─────────────────────────────────────────
//
// One followed plan's panel and the player's four answers to an update: Keep following, Check again, Stop following,
// and the mark. Both are admitted on exactly the form's condition (the read by its own test in handleGet, the action in
// FORM_ACTIONS below), and have no switch of their own; an invited player reaches them only once the notice is accepted.
// The player's id is the gate's verified uid; no body field is read as one. Every rule is the panel's own folder's
// (planUpdates/answer.js): the route only hands the request on. The read writes nothing. No answer reaches a model, a
// search or a vendor: "Check again" asks for the plan's ordinary check at the next nightly run, through the wakes' own request.

/** The panel's read: `{ panel }`. A malformed id is refused; a missing plan and another player's answer alike (plan_not_found). */
async function readPanelOp(req, res, { db, uid, invited, nowMs }) {
  if (invited) await assertNoticeAccepted(db, { uid });
  const planId = invited ? invitedIdOf(req.query.panel) : req.query.panel;
  if (!isHostId(planId)) throw refuse(400, 'invalid_request');
  return res.status(200).json(await panelAnswerOf(db, { uid, planId, nowMs }));
}

/** The panel's answers (`op`: keep, again, mark, stop): `{ panel, done }`, the panel as it is after the answer. */
async function handlePanel(body, res, { db, uid }) {
  return answer(res, 200, await panelActionOf(db, { uid, body, nowMs: Date.now() }));
}

// ── the handler ───────────────────────────────────────────────────────────────

const ACTIONS = { frame: handleFrame, open: handleOpen, step: handleStep, close: handleClose, adopt: handleAdopt, card: handleCard, question: handleQuestion };
// beta tasks 1.2 and 2.1: the research form's actions, each admitted only on the form's switch (never in ACTIONS)
const FORM_ACTIONS = { form: handleForm, plan: handlePlan, run: handleRun, panel: handlePanel };

// ── invited players (beta task 2.4) ──────────────────────────────────────────
//
// A player the gate admits from the invited list (INVITED_PLAYER_UIDS, rulings R1 to R10 of 17 Dec 2026) reaches the
// form, the plan and the notice, and nothing else: every older action answers as an unknown action (400
// invalid_request, ruling R2), and Explore's list as an unknown list. Before every `form` and `plan` operation, and so
// before any read of a session, a plan or the ledger, the notice is checked (403 notice_needed until accepted, ruling
// R6). On these paths a session or plan id that is a string but malformed or reserved is read as a missing one (ruling
// R3), and every answer, error answers included, is cut to the player's view (ruling R5, invitedPlayers/playerView.js).
// The player's id is the gate's verified uid; no body field is read as one. The founder's path is the handler below it,
// unchanged.

const INVITED_ACTIONS = { form: handleForm, plan: handlePlan, run: handleRun, panel: handlePanel, notice: handleNotice };
/** An id that is never minted (sessions and plans are named by UUIDs): reading it is reading a missing one. */
const MISSING_ID = 'none';
/** The ids Firestore keeps for itself. */
const RESERVED_ID = /^__.*__$/;
/** Ruling R3: a string id an invited player sends that is malformed or reserved is read as a missing one. */
const invitedIdOf = (id) => (typeof id === 'string' && (!isHostId(id) || RESERVED_ID.test(id)) ? MISSING_ID : id);
const invitedBodyOf = (body) => {
  const out = { ...body };
  for (const key of ['sessionId', 'planId', 'runId', 'updateId']) if (Object.hasOwn(out, key)) out[key] = invitedIdOf(out[key]);
  return out;
};

/** The notice (ruling R6): `accept` records the signed-in player's acceptance of the current version. */
async function handleNotice(body, res, { db, uid }) {
  if (body.op !== 'accept') throw refuse(400, 'invalid_request');
  const accepted = await acceptNotice(db, { uid, version: body.version, nowIso: new Date().toISOString() });
  return answer(res, 200, { notice: accepted.notice, ...(accepted.replay ? { replay: true } : {}) });
}

async function handleInvited(req, res, gated) {
  const out = playerResponseOf(res);
  const ctx = { db: getFirebaseAdmin(), uid: gated.user.uid, frame: sharedResearchQuestionsMode() === 'on', invited: true };
  const action = req.method === 'GET' ? 'read' : req.body?.action;
  try {
    if (req.method === 'GET') return await handleGet(req, out, ctx);
    const body = isPlainObject(req.body) ? req.body : {};
    const run = typeof body.action === 'string' && Object.hasOwn(INVITED_ACTIONS, body.action) ? INVITED_ACTIONS[body.action] : null;
    if (!run) throw refuse(400, 'invalid_request');
    // the notice check: before the operation is read, so nothing of a session, a plan or the ledger is touched
    if (run !== handleNotice) await assertNoticeAccepted(ctx.db, { uid: ctx.uid });
    return await run(invitedBodyOf(body), out, ctx);
  } catch (err) {
    return sendSharedResearchError(out, err, typeof action === 'string' ? action : 'request', plansLineFor(req, true));
  }
}

export default async function handler(req, res) {
  const gated = await gateSharedResearchRoute(req, res, { methods: ['GET', 'POST'] });
  if (!gated) return undefined;
  if (gated.invited === true) return handleInvited(req, res, gated);
  // Amendment C K-3: the five questions' switch, read once for this request — after the gate — and handed on
  const ctx = { db: getFirebaseAdmin(), uid: gated.user.uid, frame: sharedResearchQuestionsMode() === 'on' };
  const action = req.method === 'GET' ? 'read' : req.body?.action;
  try {
    if (req.method === 'GET') return await handleGet(req, res, ctx);
    const body = isPlainObject(req.body) ? req.body : {};
    // beta tasks 1.2 and 2.1: the research form's actions (`form`, `plan`) exist only while its switch admits this player;
    // otherwise each is refused exactly as an unknown action is (the switch off: every answer as before). Named by a
    // string alone, as main's `body.action === 'form'` was (an action sent as an array is no form action).
    const run = typeof body.action === 'string' && Object.hasOwn(FORM_ACTIONS, body.action) ? (sharedResearchFormOnFor(ctx.uid) ? FORM_ACTIONS[body.action] : null) : Object.hasOwn(ACTIONS, body.action) ? ACTIONS[body.action] : null;
    if (!run) throw refuse(400, 'invalid_request');
    return await run(body, res, ctx);
  } catch (err) {
    return sendSharedResearchError(res, err, typeof action === 'string' ? action : 'request', plansLineFor(req, sharedResearchFormOnFor(ctx.uid)));
  }
}
