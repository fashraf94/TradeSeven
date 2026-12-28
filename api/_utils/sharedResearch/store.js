// api/_utils/sharedResearch/store.js
//
// Shared Research — THE WRITES AND READS (spec §5, §6.3, §6.6, §6.12, §15 S-4).
// Every write is ONE Firestore transaction with every read before every write;
// ids (sessions, exchanges, findings, the list) are minted BEFORE the
// transaction, so a retried transaction sends the same objects. The record is
// written only through the research model's pure patches (findingAppendPatch,
// summaryRevisionPatch, turnPatch, closePatch) applied to the record the
// transaction read — never a field set by hand.
//
//   beginFraming / recordFrame / noteFrameFailure   the `frame` action
//   openInvestigation          `open` (item, drop, or a framed observation)
//   beginStep / recordStep / failStep               the `step` action
//   closeInvestigation         `close`
//   adoptIdea                  `adopt`: shared mechanics + one origin adapter
//   readInvestigation, listOpen, readQuota, and the stored-fact reads
//   readExploreStory, readExploreInvestigations   an Explore story at `open`; Explore's read (B6a X-2, X-1)
//   readExploreAgent / exploreAgentOf             the read's `agent` (B6c X-9)
//   beginQuestionProposal / recordQuestion        the investigation's question (Amendment C N-11, N-12)
//
// The event record (beta task 2.2, session 2): openOwnWords, recordRead, recordStep and failStep each take one optional
// argument, `events`, a builder the route hands in on the research form's admitted actions only. It is called inside
// the transaction with what the transaction read and the form it writes, and its entries are read and created through
// ideaEvents/store.js appendEventsIn: after the writer's own reads and before its first write. Given none, a writer
// makes no read and no write more than before.
//   equippedListOf / readEquippedList             the list equip replaces (B6c X-9, Q-3; Q-4's saved-session read)
//
// The player's monthly ledger (beta task 2.3, session 2): beginStep, recordStep, recordRead and failStep each take one
// optional argument, `spend`, which the route hands on the research form's step only. With it, each makes at most ONE
// ledger call (playerSpend/store.js) in its own transaction (none on a replay, a refusal before it, or a failure left
// open), in this order: the writer's own reads and checks; the form it
// writes; appendEventsIn (its reads); THE ONE LEDGER CALL (its reads, then its writes); the writer's own writes;
// write(). beginStep reserves the step's maximum (formSpend.js), and a refusal throws before any write, so no quota,
// lastStep, form or entry is written; recordStep and recordRead settle at the real charge, or release a read that made
// no call; failStep releases, settles or leaves the reservation open (formSpend.js failureCloseOf). The operation's id
// comes from the session id, the step id and the attempt: the lastStep.startedAt beginStep stores (the closers are
// handed the one their request began); the player's id is the owner-checked `uid`. A settlement the ledger refuses is
// logged by the ledger and never fails the step, and never
// counts an event gap. Given none, a writer makes no ledger read and no ledger write.
//
// The quota: `sharedResearchQuota/{uid}` (the player's day) and
// `sharedResearchQuota/_global` (the app's day), both reset when the ET date
// changes (spec §5.3, §6.12). A player's investigation counts at `open`, a
// framing when its model call is made, a step when its turn is persisted (D-1).

import {
  RESEARCH_WORK_COLLECTION, researchWorkIdFor, buildRecord, findingAppendPatch, summaryRevisionPatch, turnPatch,
  closePatch, manualFunnel, emptyTelemetry, isOwnedRecord, TERMINAL_REASONS, FINDINGS_MAX,
} from '../researchRecords/model.js';
import { researchWorkRefOf, TURN_OUTCOME_DEADLINE_MS } from '../researchRecords/store.js';
import {
  WATCHLISTS_COLLECTION, VERSIONS_SUBCOLLECTION, versionDocId, normalizeStatement, normalizeConditions, HORIZON_ENUMS,
  SHARED_RESEARCH_LIST_MARKER, buildSharedResearchVersion,
} from '../hypothesisRecords/model.js';
import { capTickersArray, splitRetiredTickers } from '../watchlistValidation.js';
import { ARCHETYPE_IDENTITY_VERSION } from '../archetypeVersionConstants.js';
import { baggerbombLoadoutOf, leagueLoadoutOf, bookIdOf } from '../../../src/constants/perGameLoadout.js';
import { PER_GAME_LOADOUT_ENABLED } from '../../../src/config/perGameLoadoutFlags.js';
import {
  PER_DAY, FRAMINGS_PER_DAY, GLOBAL_STEPS_PER_DAY_DEFAULT, GLOBAL_FRAMINGS_PER_DAY_DEFAULT, ADOPTABLE_HORIZONS,
  STEP_CALLS_PER_DAY, GLOBAL_STEP_CALLS_FACTOR,
} from '../../../src/constants/sharedResearch.js';
import {
  SESSIONS_COLLECTION, QUOTA_COLLECTION, GLOBAL_QUOTA_ID, etDateOf, framingSessionOf, openSessionOf, isOwnedSession,
  stepAdmissionOf, playerDayOf, globalDayOf, itemKeyOf, refuse, latestLinesOf, isFramingInFlight,
  liveSessionOf, previousSessionOf, previousViewOf, methodsUsedOf, CARD_EXCHANGE_KIND, isStaleRunning,
} from './session.js';
import { previewRevOf, sameRev, carriedFor, adoptPreviewOf, assertAssertionsSupported, AssertionError } from './adoptPreview.js';
import {
  shapeOf, cardContextOf, readinessOf, sentenceOf, priceConditionsOf, carriedIdsOf, savedCardOf, cardOpOf, saveIssueOf, THESIS_CARD_FIELD, CARD_OPS_MAX,
} from './thesis.js';
import { standingCardOf } from './thesis.js';
import { companiesOf } from './companies.js';
import { CLAIMS_READ_LIMIT } from './opening.js';
import { RESEARCH_STAMP, universeOf } from './sessionUniverse.js';
import { EXPLORE_RECORD_KIND } from '../../../src/constants/sharedResearch.js';
import { FORM_SHAPE, FORM_STEP_MAX } from '../../../src/constants/sharedResearch.js';
import { appendEventsIn, eventGapPatchOf } from '../ideaEvents/store.js';
import { reservePlayerSpend, settlePlayerSpend, releasePlayerSpend, readPlayerSpendRoom } from '../playerSpend/store.js';
import { FORM_SPEND_LINE, formReservationOf, formSpendOpIdOf, settlementOf, failureCloseOf, thrownCloseOf, formSpendRefusalOf } from './formSpend.js';
import {
  EXPLORE_OPEN_READ, EXPLORE_ENDED_READ, EXPLORE_RECORDS_READ, sessionsToReadOf, sessionsByIdOf, livePerStoryOf, lastPerStoryOf, exploreItemsOf,
} from './explore.js';

/**
 * A session's shape as the store reads it (beta task 1.2, ruling R3): a research form session is stamped
 * `shape: 'form'` at open, and reads as 'form' here; any other session reads as thesis.js shapeOf reads it (unchanged:
 * 'builder' or 'ledger'). So the ledger's step and save refuse a form session first, before a replay too, and the form's
 * own step admits only a form session. No form session exists while the form's switch is off.
 */
export const shapeIn = (s) => (s?.shape === FORM_SHAPE ? FORM_SHAPE : shapeOf(s));

export const AGENTS_COLLECTION = 'agents';
/** The environment variable that overrides the app's daily step ceiling — read at call time (spec §6.12 control 4). */
export const GLOBAL_STEPS_ENV = 'SHARED_RESEARCH_GLOBAL_STEPS_PER_DAY';
/** Open investigations read for "Continue": the newest this many records, then at most LIST_OPEN_MAX shown (routine 6). */
export const LIST_OPEN_READ = 50;
export const LIST_OPEN_MAX = 3;

export const sessionRefOf = (db, sessionId) => db.collection(SESSIONS_COLLECTION).doc(sessionId);
export const quotaRefOf = (db, id) => db.collection(QUOTA_COLLECTION).doc(id);
const dataOf = (snap) => (snap?.exists ? snap.data() : null);
/**
 * What a failure may say in the log: its name and a numeric code, never its message. A store's message can carry a
 * document's path, and the ledger's path is the player's id (the follow-up of 24 Dec 2026 to plans from a direction;
 * as directionPlans/advance.js prints a step that threw).
 */
const nameAndCodeOf = (err) => `${String(err?.name ?? 'Error').slice(0, 40)} ${Number.isInteger(err?.code) ? err.code : ''}`.trimEnd();

/** The app's daily step ceiling, NOW: the environment's whole number (0 pauses steps), else the default. Never cached. */
export function globalStepCeiling() {
  try {
    const raw = typeof process !== 'undefined' ? process.env?.[GLOBAL_STEPS_ENV] : undefined;
    const n = typeof raw === 'string' && /^\s*\d+\s*$/.test(raw) ? Number(raw) : NaN;
    return Number.isSafeInteger(n) && n >= 0 ? n : GLOBAL_STEPS_PER_DAY_DEFAULT;
  } catch {
    return GLOBAL_STEPS_PER_DAY_DEFAULT;
  }
}
export const globalFramingCeiling = () => GLOBAL_FRAMINGS_PER_DAY_DEFAULT;

/** An ISO instant from a Firestore Timestamp, a Date or a string; null when it is not one. */
export function isoOf(v) {
  try {
    const d = typeof v?.toDate === 'function' ? v.toDate() : v instanceof Date ? v : typeof v === 'string' ? new Date(v) : null;
    return d && Number.isFinite(d.getTime()) ? d.toISOString() : null;
  } catch {
    return null;
  }
}

// ── the ranked agent (§15 S-4) ───────────────────────────────────────────────

/**
 * The owner's RANKED agent among their agent documents — resolveRankedAgent's
 * rule (api/_utils/trainingClone.js), restated here so the route does not load
 * the clone provisioner's graph: the first agent that is neither a training nor
 * a casual clone. A parity test pins the two equal. Never a clone.
 */
export function rankedAgentOfDocs(docs) {
  const doc = (Array.isArray(docs) ? docs : []).find((d) => d.data().isTrainingClone !== true && d.data().isCasualClone !== true);
  return doc ? { id: doc.id, ...doc.data() } : null;
}
const agentsQueryOf = (db, uid) => db.collection(AGENTS_COLLECTION).where('ownerId', '==', uid);

/** The ranked agent read outside a transaction (the frame's partner name). */
export async function readRankedAgent(db, uid) {
  return rankedAgentOfDocs((await agentsQueryOf(db, uid).get()).docs);
}

/** The partner's given name, from the agent document (null → the prompt's fallback). */
export const partnerNameOf = (agent) => (typeof agent?.name === 'string' && agent.name.trim() ? agent.name.trim().slice(0, 40) : null);

/** The provenance stamp (spec §5.5): recorded from the ranked agent document, never inferred, never the client's. */
export function attributionOf(agent, nowIso) {
  let bb = null;
  try { bb = baggerbombLoadoutOf(agent)?.archetype ?? null; } catch { bb = null; }
  return {
    agentId: agent.id,
    archetypeCodeId: typeof agent.archetype === 'string' && agent.archetype ? agent.archetype : null,
    baggerbombArchetypeCodeId: typeof bb === 'string' && bb ? bb : null,
    identityVersion: ARCHETYPE_IDENTITY_VERSION,
    at: nowIso,
  };
}

// ── reads ─────────────────────────────────────────────────────────────────────

/** The caller's own session, or session_not_found (a missing and a foreign one answer alike). */
export async function readOwnedSession(db, { uid, sessionId }) {
  const s = dataOf(await sessionRefOf(db, sessionId).get());
  if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
  return s;
}

/** The session and its record (null while framing). */
export async function readInvestigation(db, { uid, sessionId }) {
  const session = await readOwnedSession(db, { uid, sessionId });
  if (!session.researchWorkId) return { session, record: null };
  const record = dataOf(await researchWorkRefOf(db, session.researchWorkId).get());
  return { session, record: isOwnedRecord(record, uid) ? record : null };
}

/** The player's day as the answers show it. */
export async function readQuota(db, { uid, nowIso }) {
  return playerDayOf(dataOf(await quotaRefOf(db, uid).get()), etDateOf(nowIso));
}

/**
 * "Continue your research" (spec §6.3 GET ?list=open; routine 6): the deployed (userId, createdAt desc) index, filtered in memory.
 * `leaveDone` (beta task 2.4, ruling R10 of 17 Dec 2026): a research form whose `next` is 'done' is left out of the list,
 * so a finished form never pushes a half-done one out of the three shown. Nothing is written; the stored form stays as it
 * is. The route asks for it only for a caller the form's switch admits (with the switch off, the list is as before).
 * `formsOnly` (beta task 2.4, the review's IPA-3): an invited player reads research forms only (ruling R2), so their list
 * holds forms only; an older session of theirs (a uid with a cockpit past) would open as a missing one.
 */
export async function listOpen(db, { uid, leaveDone = false, formsOnly = false }) {
  const snap = await db.collection(RESEARCH_WORK_COLLECTION).where('userId', '==', uid).orderBy('createdAt', 'desc').limit(LIST_OPEN_READ).get();
  const records = snap.docs.map((d) => d.data()).filter((r) => isOwnedRecord(r, uid) && r.origin === 'shared_research' && r.state === 'open' && r.host?.collection === SESSIONS_COLLECTION);
  const rows = [];
  for (const r of records) {
    const s = dataOf(await sessionRefOf(db, r.host.id).get());
    if (!isOwnedSession(s, uid) || s.status !== 'open') continue;
    if (leaveDone && shapeIn(s) === FORM_SHAPE && s.form?.next === 'done') continue;
    if (formsOnly && shapeIn(s) !== FORM_SHAPE) continue;
    rows.push({ at: s.updatedAt, row: { sessionId: s.sessionId, question: r.question ?? null, state: r.state, lastTurnAt: r.telemetry?.lastTurnAt ?? null, findingsCount: Array.isArray(r.findings) ? r.findings.length : 0 } });
  }
  rows.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return rows.slice(0, LIST_OPEN_MAX).map((x) => x.row);
}

/** A FantasyTimes story as `open` reads it, or null (missing, or a deep dive — spec §6.3). */
export async function readStory(db, storyId) {
  const s = dataOf(await db.collection('fantasyTimesStories').doc(storyId).get());
  if (!s || s.type === 'deepdive' || typeof s.headline !== 'string' || !s.headline.trim()) return null;
  return {
    id: storyId, headline: s.headline, reporterName: s.reporterName ?? null, reporterBeat: s.reporterBeat ?? null,
    publishedAt: isoOf(s.publishedAt), primaryTicker: s.primaryTicker ?? null, tickers: Array.isArray(s.tickers) ? s.tickers : [],
  };
}

/**
 * An Explore story as `open` reads it (B6a X-2), with the server's own credentials, or null: missing, not `published`,
 * or without a title or a whole-number version. It reads ONLY these fields of the story (Explore spec §5.1 names):
 * `status`, `title`, `reporter.name`, `reporter.beat`, `publishedAt`, `tickers` and `version`. The body, the deck, the
 * parts, the open question, the connections, the sources and the questions are never read. The answer has readStory's
 * shape, plus `recordKind` (the source its opening finding cites) and `version` (stamped on the session at open).
 */
export async function readExploreStory(db, storyId) {
  const s = dataOf(await db.collection(EXPLORE_RECORD_KIND).doc(storyId).get());
  if (!s || s.status !== 'published') return null;
  const title = s.title;
  const version = s.version;
  if (typeof title !== 'string' || !title.trim() || !Number.isSafeInteger(version) || version < 0) return null;
  const reporter = s.reporter !== null && typeof s.reporter === 'object' ? s.reporter : null;
  const name = reporter ? reporter.name : null;
  const beat = reporter ? reporter.beat : null;
  return {
    id: storyId, recordKind: EXPLORE_RECORD_KIND, headline: title,
    reporterName: typeof name === 'string' ? name : null, reporterBeat: typeof beat === 'string' ? beat : null,
    publishedAt: isoOf(s.publishedAt), primaryTicker: null, tickers: Array.isArray(s.tickers) ? s.tickers : [],
    version,
  };
}

/**
 * The Explore read (B6a X-1, GET ?list=explore): the caller's investigations of Explore stories, shaped by explore.js.
 * No new index, no write. Three queries, in parallel:
 *   - the OPEN and the COMPLETED Explore sessions: `userId ==`, `entry.itemRef.recordKind == 'exploreStories'`,
 *     `status ==` — equality filters only, which Firestore serves by merging the automatic single-field indexes (the
 *     same merge `open`'s own itemKey query uses), each at most EXPLORE_OPEN_READ / EXPLORE_ENDED_READ, in no order;
 *   - the newest research records: the deployed (userId, createdAt desc) index listOpen reads, at most
 *     EXPLORE_RECORDS_READ. The session of each open or completed Explore investigation there that the two queries did
 *     not return is read by id — so the newest investigations are always held (review HB-2, RF-2, RF-3).
 * Then the record of each open investigation the window does not hold, and (B6c X-8) of each last-ended one — its
 * `question` — read by id the same way. A session held twice counts once, ended if any read saw it ended (RF-4). At most
 * EXPLORE_DOCS_MAX documents with the quota (the agent, X-9, is readExploreAgent's).
 */
export async function readExploreInvestigations(db, { uid, frame = false }) {
  const mine = db.collection(SESSIONS_COLLECTION).where('userId', '==', uid).where('entry.itemRef.recordKind', '==', EXPLORE_RECORD_KIND);
  const [openSnap, endedSnap, recordSnap] = await Promise.all([
    mine.where('status', '==', 'open').limit(EXPLORE_OPEN_READ).get(),
    mine.where('status', '==', 'completed').limit(EXPLORE_ENDED_READ).get(),
    db.collection(RESEARCH_WORK_COLLECTION).where('userId', '==', uid).orderBy('createdAt', 'desc').limit(EXPLORE_RECORDS_READ).get(),
  ]);
  const owned = (snap) => snap.docs.map((d) => d.data()).filter((s) => isOwnedSession(s, uid));
  const queried = sessionsByIdOf([owned(openSnap), owned(endedSnap)]);
  const newest = new Map(recordSnap.docs.map((d) => d.data()).filter((r) => isOwnedRecord(r, uid)).map((r) => [r.researchWorkId, r]));
  const found = await Promise.all(sessionsToReadOf([...newest.values()], queried).map(async (id) => dataOf(await sessionRefOf(db, id).get())));
  const sessions = [...sessionsByIdOf([[...queried.values()], found.filter((s) => isOwnedSession(s, uid))]).values()];
  const live = livePerStoryOf(sessions);
  const last = lastPerStoryOf(sessions);
  // the open investigations' records and the last-ended ones' (B6c X-8): an open and an ended session are never one
  const records = await Promise.all([...live.values(), ...last.values()].map(async (s) => {
    if (!s.researchWorkId) return [s.sessionId, null];
    if (newest.has(s.researchWorkId)) return [s.sessionId, newest.get(s.researchWorkId)];
    const r = dataOf(await researchWorkRefOf(db, s.researchWorkId).get());
    return [s.sessionId, isOwnedRecord(r, uid) ? r : null];
  }));
  // Amendment C C3: `frame` (the five questions' switch, read once by the route) — an open builder's parts and filled
  return exploreItemsOf({ live, last, records: new Map(records), frame });
}

/**
 * B6c X-9 with the founder's Q-3 — the list "Use it in my next game" replaces, as `{ id, name }`, or null when none is
 * equipped (the book has no list id). PER_GAME_LOADOUT_ENABLED is read at call time, as the equip writer reads it
 * (api/agent/equip-watchlist.js): ON, the BaggerBomb loadout's book (the stored slot, or the default from the League
 * fields while the slot is absent — baggerbombLoadoutOf); OFF, the League book (the ranked record's own fields —
 * leagueLoadoutOf), since that is what the equip step then replaces and what a deploy then carries. `name` is the
 * name stored on the book when the list was equipped (founder Q-5: kept so), trimmed, or null. Pure.
 */
export function equippedListOf(agent) {
  let book = null;
  try { book = (PER_GAME_LOADOUT_ENABLED ? baggerbombLoadoutOf(agent) : leagueLoadoutOf(agent))?.book ?? null; } catch { book = null; }
  const listId = bookIdOf(book);
  const listName = typeof book?.name === 'string' && book.name.trim() ? book.name.trim() : null;
  return listId ? { id: listId, name: listName } : null;
}

/**
 * B6c X-9 — the player's agent as Explore's read tells it, shaped from the agent `readRankedAgent` returns (the rule
 * `open` uses: the first agent that is neither a training nor a casual clone, owned by the caller — attributionIn's
 * owner check), or null when the player has none. Pure.
 *   id             the agent document's id, the one equip targets
 *   name           partnerNameOf(agent): null when blank (the sheet then says "your agent")
 *   equippedList   equippedListOf(agent)
 */
export function exploreAgentOf(agent, uid) {
  if (!agent || agent.ownerId !== uid) return null;
  return { id: agent.id, name: partnerNameOf(agent), equippedList: equippedListOf(agent) };
}

/**
 * B6c X-9 — the read's `agent`: one agents query (readRankedAgent's), nothing else read for it. It refuses nothing:
 * no ranked agent is `null`. A failing query (an I/O error) still fails the whole read, as any of its reads would
 * (review H-6).
 */
export async function readExploreAgent(db, { uid }) {
  return exploreAgentOf(await readRankedAgent(db, uid), uid);
}

/**
 * B6c, the founder's Q-4 — the list a saved thesis's "Use it in my next game" would replace, for GET ?sessionId= on a
 * saved thesis-builder session only: the caller's ranked agent's equippedListOf, or null (no ranked agent, or no list
 * equipped). One agents query. A failing query fails the read, as above.
 */
export async function readEquippedList(db, { uid }) {
  return exploreAgentOf(await readRankedAgent(db, uid), uid)?.equippedList ?? null;
}

/** The caller's OWN drop, or null — another owner's drop is not found (spec §6.3). */
export async function readDrop(db, { uid, dropId }) {
  const d = dataOf(await db.collection('users').doc(uid).collection('signalDrops').doc(dropId).get());
  if (!d || (d.userId !== undefined && d.userId !== uid)) return null;
  return { ...d, droppedAt: isoOf(d.droppedAt) };
}

/** The stored facts the opening writes for the names in scope: the estimates cache and each name's newest claims. */
export async function readStoredFacts(db, names) {
  if (!names.length) return { estimates: null, claims: {} };
  const est = dataOf(await db.collection('estimatesCache').doc('latest').get());
  const claims = {};
  for (const symbol of names) {
    // The existing (ticker ASC, sourceDate DESC) index — getClaimsForTicker's primary query; no new index.
    const snap = await db.collection('ingestedClaims').where('ticker', '==', symbol).orderBy('sourceDate', 'desc').limit(CLAIMS_READ_LIMIT).get();
    const docs = snap.docs.map((x) => x.data());
    claims[symbol] = { count: docs.length, newest: typeof docs[0]?.sourceDate === 'string' ? docs[0].sourceDate : null };
  }
  return { estimates: est ? { computedAt: isoOf(est.computedAt), stocks: est.stocks ?? {} } : null, claims };
}

/**
 * The opening's rows by symbol (the unwritten projection), from `peerRankings/{sym}` alone, as the rankings job writes
 * it (api/cron/compute-rankings.js persistResults): the name, `sectorName`, `compositeRank` among `totalPeers` sector
 * peers, the stored measures and `computedAt`. Build 3b PR A (RU-21): the read used to take `sector` (a field the job
 * never writes) and a top-level `stockRankings/{sym}` collection nothing writes, so the card never showed a sector or
 * a rank. Values are passed as stored (BUILD_RULES §9): a rank that is not a whole number is no rank. A symbol with no
 * document has no row data.
 */
export async function readRankingRows(db, symbols) {
  const peers = {};
  const snaps = await Promise.all(symbols.map((s) => db.collection('peerRankings').doc(s).get()));
  symbols.forEach((symbol, i) => {
    const pd = dataOf(snaps[i]);
    if (!pd) return;
    peers[symbol] = {
      name: typeof pd.name === 'string' ? pd.name : null,
      sectorName: typeof pd.sectorName === 'string' && pd.sectorName.trim() ? pd.sectorName : null,
      compositeRank: Number.isSafeInteger(pd.compositeRank) ? pd.compositeRank : null,
      totalPeers: Number.isSafeInteger(pd.totalPeers) ? pd.totalPeers : null,
      metrics: pd.metrics ?? null,
      computedAt: isoOf(pd.computedAt),
    };
  });
  return { peers };
}

/** Company names for symbols: `peerRankings/{symbol}.name` (spec F13); a symbol with no row keeps its symbol. */
export async function readNames(db, symbols) {
  const names = {};
  const snaps = await Promise.all(symbols.map((s) => db.collection('peerRankings').doc(s).get()));
  symbols.forEach((s, i) => {
    const d = dataOf(snaps[i]);
    if (typeof d?.name === 'string' && d.name.trim()) names[s] = d.name.trim();
  });
  return names;
}

// ── frame ────────────────────────────────────────────────────────────────────

/** The session a forge request id made, read in the transaction (a retry finds it). */
async function byRequestIn(tx, db, uid, requestId) {
  const snap = await tx.get(db.collection(SESSIONS_COLLECTION).where('userId', '==', uid).where('requestId', '==', requestId).limit(1));
  return snap.docs.length ? snap.docs[0].data() : null;
}

/**
 * Start (or re-run) a framing (spec §6.3 frame). A repeated requestId on a
 * framed session returns it with no second call; so does one whose call is
 * still in flight (review A2: no frame, no failure, started within 35 s); on
 * one whose framing failed (or went stale) it re-runs. The framing counts —
 * the player's day and the app's — here, when the model call is about to be
 * made (D-1 e). `method`: the stamp the route selected (KB-1); a prior session keeps
 * its own — a stamp is written once, never rewritten.
 * @returns {Promise<{ session: object, run: boolean, day: object }>}
 */
export async function beginFraming(db, { uid, requestId, observation, playerExchange, sessionId, nowIso, method = null }) {
  const etDate = etDateOf(nowIso);
  return db.runTransaction(async (tx) => {
    const prior = await byRequestIn(tx, db, uid, requestId);
    const quotaSnap = await tx.get(quotaRefOf(db, uid));
    const globalSnap = await tx.get(quotaRefOf(db, GLOBAL_QUOTA_ID));
    const day = playerDayOf(dataOf(quotaSnap), etDate);
    // a requestId names one request, in both directions: an item's or a drop's requestId never answers a framing (refuter SI-3);
    // nor does a thesis builder's own-words open (Amendment B §B4.1)
    if (prior && (prior.entry?.kind !== 'observation' || shapeIn(prior) !== 'ledger')) throw refuse(400, 'invalid_request');
    if (prior && (prior.status !== 'framing' || prior.frame || isFramingInFlight(prior, Date.parse(nowIso)))) return { session: prior, run: false, day };
    if (day.framingsRun >= FRAMINGS_PER_DAY) throw refuse(429, 'framing_limit');
    const g = globalDayOf(dataOf(globalSnap), etDate);
    if (g.framings >= globalFramingCeiling()) throw refuse(503, 'budget_paused');
    const session = prior ? { ...prior, lastError: null, framingStartedAt: nowIso, updatedAt: nowIso } : framingSessionOf({ sessionId, userId: uid, requestId, observation, playerExchange, nowIso, method });
    if (prior) tx.update(sessionRefOf(db, session.sessionId), { lastError: null, framingStartedAt: nowIso, updatedAt: nowIso });
    else tx.set(sessionRefOf(db, session.sessionId), session);
    const after = { ...day, framingsRun: day.framingsRun + 1 };
    tx.set(quotaRefOf(db, uid), { ...after, updatedAt: nowIso });
    tx.set(quotaRefOf(db, GLOBAL_QUOTA_ID), { ...g, framings: g.framings + 1, updatedAt: nowIso });
    return { session, run: true, day: after };
  });
}

/** Write a framing's answer: the partner exchange and `frame` (only onto a framing session not yet framed). */
export async function recordFrame(db, { uid, sessionId, frame, partnerExchange, attempts, nowIso }) {
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    if (s.status !== 'framing' || s.frame) return s;
    const patch = {
      frame: { ...frame, at: nowIso, attempts }, lastError: null,
      exchanges: [...(s.exchanges ?? []), partnerExchange], updatedAt: nowIso,
    };
    tx.update(ref, patch);
    return { ...s, ...patch };
  });
}

/** A failed framing: `lastError` on the session, status stays `framing`. Awaited, never throws. */
export async function noteFrameFailure(db, { uid, sessionId, reason, nowIso }) {
  try {
    const ref = sessionRefOf(db, sessionId);
    await db.runTransaction(async (tx) => {
      const s = dataOf(await tx.get(ref));
      // A sibling call may have framed it meanwhile: a good frame is never shadowed by a failure line (review A2).
      if (!isOwnedSession(s, uid) || s.status !== 'framing' || s.frame) return;
      tx.update(ref, { lastError: { code: 'frame_failed', reason, at: nowIso }, updatedAt: nowIso });
    }, { maxAttempts: 1 });
    return true;
  } catch (err) {
    console.error('[shared-research] frame failure not noted:', err?.message || err);
    return false;
  }
}

// ── open ─────────────────────────────────────────────────────────────────────

/**
 * The record a new investigation is minted as: question at mint, no subject, the opening's findings appended in order.
 * Exported for the run's other forms (directionPlans/store.js), whose records are minted here and nowhere else.
 */
export function mintRecord({ sessionId, uid, question, findings, nowIso }) {
  let record = buildRecord({
    researchWorkId: researchWorkIdFor({ collection: SESSIONS_COLLECTION, id: sessionId }),
    userId: uid, origin: 'shared_research', host: { collection: SESSIONS_COLLECTION, id: sessionId }, createdAt: nowIso,
    question, funnel: manualFunnel(), budget: null, telemetry: emptyTelemetry(),
  });
  for (const f of findings) record = { ...record, ...findingAppendPatch(record, f, { nowIso }) };
  return record;
}

/** The ranked agent read INSIDE the transaction, and its stamp; none → 503 attribution_unavailable, before any write. */
async function attributionIn(tx, db, uid, nowIso) {
  const agent = rankedAgentOfDocs((await tx.get(agentsQueryOf(db, uid))).docs);
  if (!agent || agent.ownerId !== uid) throw refuse(503, 'attribution_unavailable');
  return attributionOf(agent, nowIso);
}

/**
 * Open an investigation from an item or a drop: one transaction — the quota +1,
 * the host created `open` with its attribution, the record minted with the
 * question and the opening's findings. Idempotent on requestId (a retry finds
 * the session it made and writes nothing). Only an OPEN investigation of this
 * owner on this item answers `existing`; once the earlier one has ended
 * (concluded, saved or abandoned) a new one opens (spec §16 FQ-1). Every answer
 * carries `previous` — the newest ended one before the answer's own session,
 * `{ sessionId, endedAt, terminalReason }`, or null — read before any write.
 * `method`: the stamp the route selected (KB-1: the baseline, for a story or a drop).
 * `builder`: `{ thesis }` when the builder mode stamps this new session a thesis builder (Amendment B §B2) — the
 * session is written with `shape: 'builder'` and its card; absent, the session is written exactly as before.
 * `universe`: the research universe's stamp (Build 3b; sessionUniverse.js universeStampFor) — 'research' writes
 * `universe: 'research'` on the new session; null writes no field (a game-list session is written exactly as before).
 * @returns {Promise<{ session, record, day, existing: boolean, replay: boolean, previous: object|null }>}
 */
export async function openFromItem(db, { uid, requestId, sessionId, entry, exchanges, findings, nowIso, method = null, builder = null, universe = null }) {
  const etDate = etDateOf(nowIso);
  const key = itemKeyOf(entry.itemRef);
  return db.runTransaction(async (tx) => {
    const prior = await byRequestIn(tx, db, uid, requestId);
    const sameItem = await tx.get(db.collection(SESSIONS_COLLECTION).where('userId', '==', uid).where('itemKey', '==', key));
    const quotaSnap = await tx.get(quotaRefOf(db, uid));
    const day = playerDayOf(dataOf(quotaSnap), etDate);
    const recordOf = async (s) => (s?.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, s.researchWorkId))) : null);
    const sessions = sameItem.docs.map((d) => d.data()).filter((s) => isOwnedSession(s, uid));
    const previousFor = async (current) => {
      const p = previousSessionOf(sessions, current);
      if (!p) return null;
      const r = await recordOf(p);
      return previousViewOf(p, isOwnedRecord(r, uid) ? r : null);
    };
    if (prior && prior.itemKey !== key) throw refuse(400, 'invalid_request'); // a requestId names one request (review A5)
    if (prior) return { session: prior, record: await recordOf(prior), day, existing: false, replay: true, previous: await previousFor(prior) };
    const live = liveSessionOf(sessions);
    if (live) return { session: live, record: await recordOf(live), day, existing: true, replay: false, previous: await previousFor(live) };
    if (day.investigationsOpened >= PER_DAY) throw refuse(429, 'daily_limit');
    const previous = await previousFor({ sessionId, createdAt: nowIso });
    const attribution = await attributionIn(tx, db, uid, nowIso);
    const record = mintRecord({ sessionId, uid, question: entry.question, findings, nowIso });
    const session = openSessionOf({ sessionId, userId: uid, requestId, entry, exchanges, attribution, researchWorkId: record.researchWorkId, nowIso, method });
    if (builder) Object.assign(session, { shape: 'builder', thesis: builder.thesis });
    if (universe === RESEARCH_STAMP) session.universe = RESEARCH_STAMP;
    tx.set(sessionRefOf(db, sessionId), session);
    tx.create(researchWorkRefOf(db, record.researchWorkId), record);
    const after = { ...day, investigationsOpened: day.investigationsOpened + 1 };
    tx.set(quotaRefOf(db, uid), { ...after, updatedAt: nowIso });
    return { session, record, day: after, existing: false, replay: false, previous };
  });
}

/**
 * The GET's `previous` (spec §16 FQ-1): the newest ended investigation of the
 * same owner and item created before this one — never this one — or null (an
 * observation has no item). An equality-only query, sorted in memory: no index.
 */
export async function readPrevious(db, { uid, session }) {
  if (!session?.itemKey) return null;
  const snap = await db.collection(SESSIONS_COLLECTION).where('userId', '==', uid).where('itemKey', '==', session.itemKey).get();
  const p = previousSessionOf(snap.docs.map((d) => d.data()).filter((s) => isOwnedSession(s, uid)), session);
  if (!p) return null;
  const record = p.researchWorkId ? dataOf(await researchWorkRefOf(db, p.researchWorkId).get()) : null;
  return previousViewOf(p, isOwnedRecord(record, uid) ? record : null);
}

/**
 * Open a framed observation: the `framing` session moves to `open` and its
 * record is minted with the player's confirmed question, in one transaction. A
 * retry finds the record and writes nothing (mintWithHost's rule). `universe`: as
 * openFromItem's — stamped here, at open (a framing before it ran on the game list).
 */
export async function openFromFraming(db, { uid, sessionId, question, direction, findings, nowIso, universe = null }) {
  const etDate = etDateOf(nowIso);
  const ref = sessionRefOf(db, sessionId);
  const rwId = researchWorkIdFor({ collection: SESSIONS_COLLECTION, id: sessionId });
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    const existingRecord = dataOf(await tx.get(researchWorkRefOf(db, rwId)));
    const quotaSnap = await tx.get(quotaRefOf(db, uid));
    const day = playerDayOf(dataOf(quotaSnap), etDate);
    if (existingRecord) return { session: s, record: existingRecord, day, existing: false, replay: true };
    if (s.status !== 'framing') throw refuse(409, 'session_not_open');
    if (day.investigationsOpened >= PER_DAY) throw refuse(429, 'daily_limit');
    const attribution = await attributionIn(tx, db, uid, nowIso);
    const record = mintRecord({ sessionId, uid, question, findings, nowIso });
    const stamp = universe === RESEARCH_STAMP ? { universe: RESEARCH_STAMP } : {};
    const patch = { status: 'open', 'entry.direction': direction ?? null, researchWorkId: rwId, attribution, lastError: null, updatedAt: nowIso, ...stamp };
    tx.update(ref, patch);
    tx.create(researchWorkRefOf(db, rwId), record);
    const after = { ...day, investigationsOpened: day.investigationsOpened + 1 };
    tx.set(quotaRefOf(db, uid), { ...after, updatedAt: nowIso });
    return {
      session: { ...s, status: 'open', entry: { ...s.entry, direction: direction ?? null }, researchWorkId: rwId, attribution, lastError: null, updatedAt: nowIso, ...stamp },
      record, day: after, existing: false, replay: false,
    };
  });
}

// ── step ─────────────────────────────────────────────────────────────────────

/**
 * Admit a step and mark it running (spec §6.3 step): owner, open, budget, the
 * app's daily ceiling (503 budget_paused BEFORE any model call), not another
 * step in flight, room on the record (review A1: a full record is refused here,
 * before a paid call that could only fail). The step's model CALL counts here,
 * on the player's day and the app's (review C1/C2): a player makes at most
 * STEP_CALLS_PER_DAY a day (429 step_limit), the app at most
 * GLOBAL_STEP_CALLS_FACTOR × its step ceiling (503 budget_paused) — so failed
 * steps are bounded too; the persisted `steps` count (the spec's letter) is
 * still added by recordStep. A `direction` step appends the player's exchange
 * here, once.
 * `shape`: the shape the route serves (Amendment B §B2) — the other shape's session is refused `invalid_intent` FIRST,
 * before a stepId replay is answered (review RA-2/RD-1). `admit(session, record)`: the shape's own admission (§B4.2: a
 * goal on offer), run after the session and record checks and before anything is counted or written.
 * `spend` (beta task 2.3, session 2; the research form's step only): `{ kindOf }`, the step's kind once `admit` has run.
 * The step's maximum is reserved on the player's ledger after every check here and before the first write; a refusal
 * throws, so nothing is written (formSpend.js formSpendRefusalOf says what the player is told). A read of the
 * reservation that the store could not answer (an error carrying the store's numeric code) refuses the step too, with
 * the research_paused line: never run; any other throw (a fault in the code) stays a server error. The replay path above
 * returns first, so a replay never reserves. Null: no ledger read and no ledger write, exactly as before.
 * @returns {Promise<{ replay: boolean, session, record, prior }>}  prior: the lastStep before this one
 */
export async function beginStep(db, { uid, sessionId, stepId, intent, directionExchange = null, nowIso, nowMs = Date.parse(nowIso), admit = null, shape = null, spend = null, stepCallsPerDay = STEP_CALLS_PER_DAY }) {
  const ref = sessionRefOf(db, sessionId);
  const etDate = etDateOf(nowIso);
  const seen = { failed: null }; // a store error the reservation threw (a read that failed), on this transaction's last attempt
  return db.runTransaction(async (tx) => {
    seen.failed = null;
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    const record = s.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, s.researchWorkId))) : null;
    const globalSnap = await tx.get(quotaRefOf(db, GLOBAL_QUOTA_ID));
    const quotaSnap = await tx.get(quotaRefOf(db, uid));
    if (shape && shapeIn(s) !== shape) throw refuse(400, 'invalid_intent', { reason: 'shape' });
    const adm = stepAdmissionOf(s, { stepId, nowMs });
    if (adm.replay) return { replay: true, session: s, record, prior: s.lastStep ?? null };
    if (adm.refuse) throw refuse(409, adm.refuse);
    if (!isOwnedRecord(record, uid) || record.state !== 'open') throw refuse(409, 'session_not_open');
    if (admit) admit(s, record);
    if ((Array.isArray(record.findings) ? record.findings.length : 0) >= FINDINGS_MAX - 1) throw refuse(409, 'findings_full');
    const g = globalDayOf(dataOf(globalSnap), etDate);
    const ceiling = globalStepCeiling();
    if (g.steps >= ceiling || g.stepCalls >= ceiling * GLOBAL_STEP_CALLS_FACTOR) throw refuse(503, 'budget_paused');
    const day = playerDayOf(dataOf(quotaSnap), etDate);
    if (day.stepCalls >= stepCallsPerDay) throw refuse(429, 'step_limit');
    const exchanges = Array.isArray(s.exchanges) ? s.exchanges : [];
    const already = exchanges.some((e) => e.stepId === stepId && e.kind === 'direction');
    const patch = {
      lastStep: { stepId, intent, status: 'running', startedAt: nowIso, endedAt: null, error: null },
      updatedAt: nowIso,
      ...(directionExchange && !already ? { exchanges: [...exchanges, directionExchange] } : {}),
    };
    // beta task 2.3, session 2: THE ONE LEDGER CALL (the research form only), after every read and check above and before
    // the first write below; a refusal throws, so nothing here is written
    if (spend) await reserveFormStepIn(tx, db, { uid, sessionId, stepId, nowIso, kind: spend.kindOf(), seen });
    tx.set(quotaRefOf(db, uid), { ...day, stepCalls: day.stepCalls + 1, updatedAt: nowIso });
    tx.set(quotaRefOf(db, GLOBAL_QUOTA_ID), { ...g, stepCalls: g.stepCalls + 1, updatedAt: nowIso });
    tx.update(ref, patch);
    return { replay: false, session: { ...s, ...patch }, record, prior: s.lastStep ?? null };
  }).catch((err) => {
    // a read of the reservation the store could not answer (the switch, the ledger or an operation): refused, never run
    // (the go's item 3). Known by identity, after runTransaction has retried what it retries (the SDK rejects with the
    // callback's own error object), so a contention retry is kept.
    if (seen.failed !== null && err === seen.failed) {
      console.error(`[shared-research] PLAYER_SPEND_READ_FAILED beginStep ${sessionId}: ${nameAndCodeOf(err)}; the step is refused, never run`);
      throw spendRefusalOf('read_failed');
    }
    throw err;
  });
}

/**
 * What the month has room for on the research form's line (plans from a direction, session 1): the ledger's own answer
 * (playerSpend/store.js readPlayerSpendRoom), read and never written. `reader` is the caller's transaction (then this is
 * that transaction's one ledger call) or anything with `get(ref)`. Each ask is `{ model, searches, times, plusUsd }`.
 * @returns {Promise<{ ok: true, month: string, covers: boolean[] } | { ok: false, code: string }>}
 */
export const readFormRoom = (reader, db, { uid, nowIso, asks }) => readPlayerSpendRoom(reader, db, { uid, line: FORM_SPEND_LINE, nowIso, asks });

/** A refused reservation as the route answers it, its ledger code kept apart (never sent): only the route counts it. */
const spendRefusalOf = (ledgerCode) => {
  const { status, code } = formSpendRefusalOf(ledgerCode);
  return Object.assign(refuse(status, code), { spendRefusal: ledgerCode });
};

/**
 * Reserve a form step's maximum: its id from the session, the step and the attempt this begin stores (nowIso). A
 * refusal throws the player's answer. A store error the ledger throws (a read that failed: it carries the store's
 * numeric code, or it is the SDK's one codeless read failure, a document the store never sent back) is noted on `seen`
 * and rethrown as it is, so runTransaction can retry it; beginStep answers it once no retry is left. Any other throw (an
 * argument the ledger refuses, a read after a write) is a fault in the code: not noted, so it stays a server error.
 */
const isStoreReadError = (err) => Number.isInteger(err?.code) || SDK_DOCUMENT_NOT_RECEIVED.test(String(err?.message ?? ''));
/** @google-cloud/firestore document-reader.js: a batch read whose stream ended without the document (no code). */
const SDK_DOCUMENT_NOT_RECEIVED = /^Did not receive document for "/;

async function reserveFormStepIn(tx, db, { uid, sessionId, stepId, nowIso, kind, seen }) {
  const opId = formSpendOpIdOf({ sessionId, stepId, attempt: nowIso });
  const args = { uid, opId, line: FORM_SPEND_LINE, sessionId, nowIso, ...formReservationOf(kind) };
  let out;
  try {
    out = await reservePlayerSpend(tx, db, args);
  } catch (err) {
    if (isStoreReadError(err)) seen.failed = err;
    throw err;
  }
  if (!out.ok) throw spendRefusalOf(out.code);
}

/**
 * Close a form step's reservation, in its writer's transaction: release, settle, or (`open`) nothing. The id is the
 * one beginStep reserved under: the session, the step and the attempt that request began (`attempt`, the
 * lastStep.startedAt its beginStep stored), never the session as read now, which a later run of the same step may
 * have moved on. Answers the ledger's result; a refusal is the ledger's to log and never fails the step.
 */
async function closeFormStepIn(tx, db, { uid, sessionId, stepId, attempt, nowIso, close }) {
  if (close.close === 'open') return null;
  if (typeof attempt !== 'string') {
    console.error(`[shared-research] PLAYER_SPEND_NOT_CLOSED ${sessionId} ${stepId}: no attempt to find its reservation by; left open`);
    return null;
  }
  const args = { uid, opId: formSpendOpIdOf({ sessionId, stepId, attempt }), nowIso };
  if (close.close === 'release') return releasePlayerSpend(tx, db, { ...args, modelCalls: 0, searches: 0 });
  return settlePlayerSpend(tx, db, { ...args, attempts: close.attempts, searches: close.searches });
}

/**
 * Persist a step (spec §6.3): fresh reads, owner, open, the step still ours and
 * running, the budget re-checked; the findings appended in order, the summary
 * revised when the turn changed it (`expectedRev` = the rev the turn saw →
 * `summary_conflict` throws, the caller records a cancellation), the turn
 * folded into the telemetry; the host's partner exchange, `stepsUsed + 1`,
 * `lastStep` completed and the retrieval tally; the app's step count + 1.
 * `cardUpdate(card, recordAfter)`: a thesis builder step's proposals (Amendment B §B4.2), landed on the card read in
 * THIS transaction against the record as this step leaves it — the session's `thesis`, in the same write.
 * `reportOf(before, after, recordAfter)` (Amendment C N-13, K-10; given only while the switch is on): the step's report,
 * worked out here from the card before and after the landing, stored on its partner exchange as `report`.
 * `formUpdate(form, recordAfter, session)` (beta task 1.2): a research form step's result, landed on the form read in
 * THIS transaction against the record as this step leaves it — the session's `form`, in the same write. Null for every
 * other step: the write is exactly as before.
 * `events(session, form)` (beta task 2.2, session 2): a research form step's entries, built from the session read here
 * and the form this step writes; read before the first write and created with the step (ideaEvents/store.js). A builder
 * that throws leaves the step as it is and adds one to the session's gap count. Null: the write is exactly as before.
 * `spend` (beta task 2.3, session 2; the research form's step only): `{ turn, search, attempt }`, the step's model turn
 * and its search as the route made them, and the attempt its beginStep began (lastStep.startedAt, which names the
 * reservation). The step's reservation is settled at the real charge (formSpend.js settlementOf) after
 * the entries' reads and before the first write. A settlement the ledger refuses is logged and never fails the step.
 * Null: no ledger read and no ledger write.
 */
export async function recordStep(db, { uid, sessionId, stepId, findings, summary, expectedRev, turn, partnerExchange, retrieval, query = null, summaryWithheld = false, nowIso, cardUpdate = null, reportOf = null, formUpdate = null, events = null, spend = null, row = null }) {
  const ref = sessionRefOf(db, sessionId);
  const etDate = etDateOf(nowIso);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    const recordRef = researchWorkRefOf(db, s.researchWorkId);
    const stored = dataOf(await tx.get(recordRef));
    const globalSnap = await tx.get(quotaRefOf(db, GLOBAL_QUOTA_ID));
    if (s.status !== 'open' || !isOwnedRecord(stored, uid) || stored.state !== 'open') throw refuse(409, 'session_not_open', { cancellation: true });
    if (s.lastStep?.stepId !== stepId || s.lastStep?.status !== 'running') throw refuse(409, 'step_in_flight', { cancellation: true });
    if ((s.stepsUsed ?? 0) >= (s.stepBudget ?? 0)) throw refuse(409, 'budget_spent', { cancellation: true });
    // The record's write is exactly the union of the model's own patches, applied in order to the record read here.
    let r = stored;
    const recordPatch = {};
    const take = (patch) => { Object.assign(recordPatch, patch); r = { ...r, ...patch }; };
    for (const f of findings) take(findingAppendPatch(r, f, { nowIso }));
    if (summary) take(summaryRevisionPatch(r, { text: summary.text, basedOn: summary.basedOn, expectedRev }, { nowIso }));
    take(turnPatch(r, { kind: 'completion', elapsedMs: turn.elapsedMs, usage: turn.usage, atIso: nowIso }));
    // the form this step writes, worked out before any write (pure), so its entries are read before every write too
    const form = formUpdate ? formUpdate(s.form, r, s) : null;
    // plans from a direction, session 2: the step that finishes a form stores its board row with it, once, in this same
    // transaction (`row`: directionPlans/row.js planRowOf, pure, handed by the route; it answers null for a form that
    // did not finish complete). It is never written again. A builder that throws never blocks the step: the form is
    // written without its row, and one line is logged with the session's id and the error's message, nothing else.
    let planRow = null;
    if (row && form && !s.planRow) {
      try {
        planRow = row(form, r, s);
      } catch (err) {
        console.error(`[direction-plans] a finished form's row was not built: session ${sessionId}: ${String(err?.message ?? err).replace(/\s+/g, ' ').slice(0, 200)}`);
      }
    }
    const appended = events ? await appendEventsIn(tx, db, () => events(s, form), { uid, sessionId, stepId, kind: 'step_ran' }) : null;
    // beta task 2.3, session 2: THE ONE LEDGER CALL, after every read (the entries' too) and before the first write
    if (spend) await closeFormStepIn(tx, db, { uid, sessionId, stepId, attempt: spend.attempt, nowIso, close: settlementOf(spend) });
    tx.update(recordRef, recordPatch);
    const prior = s.retrieval ?? {};
    const thesis = cardUpdate ? cardUpdate(s.thesis, r) : null;
    const exchange = cardUpdate && reportOf ? { ...partnerExchange, report: reportOf(s.thesis, thesis, r) } : partnerExchange;
    const sessionPatch = {
      exchanges: [...(s.exchanges ?? []), exchange],
      stepsUsed: (s.stepsUsed ?? 0) + 1,
      // summaryWithheld (spec §16 FQ-5) is kept with the step, so its replay can say so too (refuter SI-4)
      lastStep: { ...s.lastStep, status: 'completed', endedAt: nowIso, error: null, query, summaryWithheld: summaryWithheld === true },
      retrieval: {
        calls: (prior.calls ?? 0) + (retrieval?.calls ?? 0),
        costDollars: Math.round(((prior.costDollars ?? 0) + (retrieval?.costDollars ?? 0)) * 1e6) / 1e6,
        elapsedMs: (prior.elapsedMs ?? 0) + (retrieval?.elapsedMs ?? 0),
      },
      updatedAt: nowIso,
      ...(cardUpdate ? { thesis } : {}),
      ...(formUpdate ? { form } : {}),
      ...(planRow ? { planRow } : {}),
      ...(appended?.gap ? eventGapPatchOf(s) : {}),
    };
    tx.update(ref, sessionPatch);
    const g = globalDayOf(dataOf(globalSnap), etDate);
    tx.set(quotaRefOf(db, GLOBAL_QUOTA_ID), { ...g, steps: g.steps + 1, updatedAt: nowIso });
    appended?.write();
    return { session: { ...s, ...sessionPatch }, record: { ...stored, ...recordPatch } };
  });
}

/**
 * Plain plan ideas, Part B (dark behind src/config/plainLinesFlags.js; called only from plainLines/stage.js): SET ASIDE
 * the plain lines' one small call on the player's monthly ledger, before the call is made. ONE transaction: the owner's
 * session is read; `admit(session)` (pure, the stage's) says whether this session's finished form still wants its
 * plain lines; then THE ONE LEDGER CALL, the reservation. No write of the session: a refusal, by `admit` or by the
 * ledger, leaves everything as it was. The form itself was stored complete by recordStep before this is ever called.
 * @returns {Promise<{ ok: true } | { ok: false, why: 'session_not_found'|'not_admitted'|'spend_refused', code?: string }>}
 */
export async function reservePlainLines(db, { uid, sessionId, opId, nowIso, reservation, admit }) {
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) return { ok: false, why: 'session_not_found' };
    if (admit(s) !== true) return { ok: false, why: 'not_admitted' };
    const out = await reservePlayerSpend(tx, db, { uid, opId, line: FORM_SPEND_LINE, sessionId, nowIso, ...reservation });
    return out.ok ? { ok: true } : { ok: false, why: 'spend_refused', code: out.code };
  });
}

/**
 * Plain plan ideas, Part B (dark; called only from plainLines/stage.js): KEEP the plain lines beside the form, and close
 * the call's reservation. ONE transaction, every read before every write: the owner's session is read; `build(session)`
 * (pure, the stage's) answers the record to keep, or null when the lines are no longer this session's to keep (its
 * stored test or question changed, or lines are already there); THE ONE LEDGER CALL closes the reservation (`close`:
 * a release when no call was made, else a settlement; null when nothing was set aside); then at most ONE write: the
 * session's `plainLines`, a field of its own beside `form`. Nothing else of the session is written: not the form, not
 * its row, not a step, not `updatedAt`. A settlement the ledger refuses is the ledger's to log and never fails this.
 * @returns {Promise<{ stored: boolean, why?: 'session_not_found'|'not_kept' }>}
 */
export async function recordPlainLines(db, { uid, sessionId, opId, nowIso, close = null, build }) {
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    const owned = isOwnedSession(s, uid);
    const plainLines = owned ? build(s) : null;
    // the money is the signed-in player's own, whatever became of the session: it is closed either way
    if (close?.close === 'release') await releasePlayerSpend(tx, db, { uid, opId, nowIso, modelCalls: 0, searches: 0 });
    else if (close?.close === 'settle') await settlePlayerSpend(tx, db, { uid, opId, nowIso, attempts: close.attempts, searches: close.searches });
    if (!owned) return { stored: false, why: 'session_not_found' };
    if (plainLines === null || typeof plainLines !== 'object') return { stored: false, why: 'not_kept' };
    tx.update(ref, { plainLines });
    return { stored: true };
  });
}

/**
 * Beta task 1.5: persist a research form's READ step — a sentence form's first request, before pass 1 (one model call,
 * no search). One transaction: fresh reads, the owner, the session and record open, the step still ours and running;
 * the read's model turn folded into the record's telemetry, as any call's (a completion, or a failure when the read
 * failed; none when no call was made); the form's route landed on the form read here (`formUpdate`); `lastStep`
 * completed, so a retry of this step id answers the stored form. The read is no step of the form's (the plan's ruling
 * on Q3): `session.stepsUsed`, the app's step count and the retrieval tally are not touched, and recordStep does not
 * change. `partnerExchange`: a `none` form's fixed line, its one exchange; every other route writes none.
 * `refundCall`: no model call was made, so the call beginStep counted is given back on the player's day and the app's,
 * as failStep's refund (only calls made count).
 * `events(session, form)` (beta task 2.2, session 2): the read's entries, as recordStep's. Null: exactly as before.
 * `spend` (beta task 2.3, session 2): `{ turn, attempt }`, the read's model turn (null when no call was made) and the
 * attempt its beginStep began. The read's
 * reservation is settled at the real charge, or released when no call was made (formSpend.js settlementOf), after the
 * entries' reads and before the first write. A settlement the ledger refuses is logged and never fails the read.
 */
export async function recordRead(db, { uid, sessionId, stepId, turn = null, partnerExchange = null, refundCall = false, nowIso, formUpdate, events = null, spend = null }) {
  const ref = sessionRefOf(db, sessionId);
  const etDate = etDateOf(nowIso);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    const recordRef = researchWorkRefOf(db, s.researchWorkId);
    const stored = dataOf(await tx.get(recordRef));
    const started = typeof s.lastStep?.startedAt === 'string' ? etDateOf(s.lastStep.startedAt) : null;
    const refund = refundCall && started === etDate; // a call counted on another ET day is never refunded into today
    const playerSnap = refund ? await tx.get(quotaRefOf(db, uid)) : null;
    const globalSnap = refund ? await tx.get(quotaRefOf(db, GLOBAL_QUOTA_ID)) : null;
    if (s.status !== 'open' || !isOwnedRecord(stored, uid) || stored.state !== 'open') throw refuse(409, 'session_not_open', { cancellation: true });
    if (s.lastStep?.stepId !== stepId || s.lastStep?.status !== 'running') throw refuse(409, 'step_in_flight', { cancellation: true });
    // the form this read writes, worked out before any write (pure), so its entries are read before every write too
    const form = formUpdate(s.form, stored, s);
    const appended = events ? await appendEventsIn(tx, db, () => events(s, form), { uid, sessionId, stepId, kind: 'read_ran' }) : null;
    // beta task 2.3, session 2: THE ONE LEDGER CALL, after every read (the entries' too) and before the first write
    if (spend) await closeFormStepIn(tx, db, { uid, sessionId, stepId, attempt: spend.attempt, nowIso, close: settlementOf({ turn: spend.turn ?? null, search: null }) });
    const recordPatch = turn ? turnPatch(stored, { kind: turn.ok ? 'completion' : 'failure', elapsedMs: turn.elapsedMs, usage: turn.usage, atIso: nowIso }) : null;
    if (recordPatch) tx.update(recordRef, recordPatch);
    const sessionPatch = {
      form,
      lastStep: { ...s.lastStep, status: 'completed', endedAt: nowIso, error: null, query: null, summaryWithheld: false },
      updatedAt: nowIso,
      ...(partnerExchange ? { exchanges: [...(s.exchanges ?? []), partnerExchange] } : {}),
      ...(appended?.gap ? eventGapPatchOf(s) : {}),
    };
    tx.update(ref, sessionPatch);
    if (refund) {
      const day = playerDayOf(dataOf(playerSnap), etDate);
      const g = globalDayOf(dataOf(globalSnap), etDate);
      if (day.stepCalls > 0) tx.set(quotaRefOf(db, uid), { ...day, stepCalls: day.stepCalls - 1, updatedAt: nowIso });
      if (g.stepCalls > 0) tx.set(quotaRefOf(db, GLOBAL_QUOTA_ID), { ...g, stepCalls: g.stepCalls - 1, updatedAt: nowIso });
    }
    appended?.write();
    return { session: { ...s, ...sessionPatch }, record: recordPatch ? { ...stored, ...recordPatch } : stored };
  });
}

/**
 * A step that ends before persistence: `lastStep: failed` on the host, nothing
 * appended (spec §6.3). Awaited but BOUNDED (review C3: it runs at the tail of a
 * 30 s function): one attempt, at most TURN_OUTCOME_DEADLINE_MS — past it the
 * write is unconfirmed (logged; a running step older than 35 s is treated as
 * failed anyway). Never throws (BUILD_RULES §5).
 *
 * `refundCall`: the step was refused before its model call (an invalid target,
 * a prompt over the cap, no time left) — the call beginStep counted is given
 * back on the player's day and the app's, so only calls MADE count (refuter
 * SI-2; fail-safe: an unconfirmed write keeps the count). An investigation that
 * has already ended keeps its `updatedAt` (its close), which `previous` reads
 * (refuter SI-1).
 *
 * `events(session, form)` (beta task 2.2, session 2): a research form step's failure entries, built from the session read
 * here and the form this write lands (null when it lands none); read before the first write and created with the
 * failure, so they share its fate: best-effort, as this write is (the founder's acceptance, rulings section 3.3). A
 * builder that throws leaves the failure as it is and adds one to the session's gap count. Null: exactly as before.
 *
 * `spend` (beta task 2.3, session 2; the research form only): `{ turn, search, attempt }`, what the failed step made,
 * and the attempt its beginStep began. Its
 * reservation is released (no call, no search), settled (a search with no call; a call whose usage is known) or left
 * open for the ledger's sweep to charge at its maximum (formSpend.js failureCloseOf), after the entries' reads and
 * before the first write, inside this one best-effort attempt: a lost failure leaves it open too. Null: no ledger read
 * and no ledger write.
 */
export async function failStep(db, { uid, sessionId, stepId, reason, nowIso, refundCall = false, deadlineMs = TURN_OUTCOME_DEADLINE_MS, formFailed = null, events = null, spend = null }) {
  let timer = null;
  try {
    const ref = sessionRefOf(db, sessionId);
    const etDate = etDateOf(nowIso);
    const write = db.runTransaction(async (tx) => {
      const s = dataOf(await tx.get(ref));
      if (!isOwnedSession(s, uid)) return 'skipped';
      if (s.lastStep?.stepId !== stepId || s.lastStep?.status !== 'running') {
        // beta task 2.3, session 2 (review SB-1, SD-7): the step is no longer this request's to fail (its own save landed,
        // or a later run of the step took it), but the reservation its own attempt made is still this request's to close,
        // by that attempt, as item 5 says. Its one ledger call, after the session read; nothing else is written. A save
        // that landed settled it already: the same settlement again is answered as a replay, and nothing is written.
        if (spend) await closeFormStepIn(tx, db, { uid, sessionId, stepId, attempt: spend.attempt, nowIso, close: failureCloseOf(spend) });
        return 'skipped';
      }
      const started = typeof s.lastStep?.startedAt === 'string' ? etDateOf(s.lastStep.startedAt) : null;
      const refund = refundCall && started === etDate; // a call counted on another ET day is never refunded into today
      const playerSnap = refund ? await tx.get(quotaRefOf(db, uid)) : null;
      const globalSnap = refund ? await tx.get(quotaRefOf(db, GLOBAL_QUOTA_ID)) : null;
      // `formFailed` (beta task 1.2): a research form step's failed attempt, landed on the form read in this transaction
      const formAfter = formFailed && s.form ? formFailed(s.form) : null;
      const appended = events ? await appendEventsIn(tx, db, () => events(s, formAfter), { uid, sessionId, stepId, kind: 'step_ran' }) : null;
      // beta task 2.3, session 2: THE ONE LEDGER CALL, after every read (the entries' too) and before the first write
      if (spend) await closeFormStepIn(tx, db, { uid, sessionId, stepId, attempt: spend.attempt, nowIso, close: failureCloseOf(spend) });
      tx.update(ref, { lastStep: { ...s.lastStep, status: 'failed', endedAt: nowIso, error: reason }, updatedAt: s.status === 'open' ? nowIso : s.updatedAt, ...(formAfter ? { form: formAfter } : {}), ...(appended?.gap ? eventGapPatchOf(s) : {}) });
      if (refund) {
        const day = playerDayOf(dataOf(playerSnap), etDate);
        const g = globalDayOf(dataOf(globalSnap), etDate);
        if (day.stepCalls > 0) tx.set(quotaRefOf(db, uid), { ...day, stepCalls: day.stepCalls - 1, updatedAt: nowIso });
        if (g.stepCalls > 0) tx.set(quotaRefOf(db, GLOBAL_QUOTA_ID), { ...g, stepCalls: g.stepCalls - 1, updatedAt: nowIso });
      }
      appended?.write();
      return 'recorded';
    }, { maxAttempts: 1 });
    const out = await Promise.race([write, new Promise((r) => { timer = setTimeout(() => r('unconfirmed'), deadlineMs); })]);
    if (out === 'unconfirmed') {
      write.catch((err) => console.error('[shared-research] late step-failure write failed:', nameAndCodeOf(err)));
      console.error(`[shared-research] step failure unconfirmed after ${deadlineMs} ms`);
    }
    return out !== 'unconfirmed';
  } catch (err) {
    console.error('[shared-research] step failure not noted:', nameAndCodeOf(err));
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Beta task 2.3, session 2 (review SA-1, SB-2): THE RESERVATION OF A FORM STEP WHOSE REQUEST THREW after beginStep and
 * before a writer took the step (a store read that failed, before or after the call). `spend` is what the request had
 * started (formSpend.js thrownCloseOf): a release, a settlement, or nothing (a call that threw stays open). Its own
 * transaction, one attempt, under the failure write's deadline: the session read for its owner, then the one ledger
 * call; it writes nothing of its own, so the session, the form, the entries and the counts are exactly as they were (the
 * step stays running, as on main, until it goes stale). Never throws: a failure is logged and leaves the reservation
 * open, charged at its maximum by the sweep, as a failStep that fails does (the go's item 5).
 */
export async function closeThrownFormStep(db, { uid, sessionId, stepId, attempt, nowIso, spend, deadlineMs = TURN_OUTCOME_DEADLINE_MS }) {
  let timer = null;
  try {
    const close = thrownCloseOf(spend);
    if (close.close === 'open') return false;
    const ref = sessionRefOf(db, sessionId);
    const write = db.runTransaction(async (tx) => {
      const s = dataOf(await tx.get(ref));
      if (!isOwnedSession(s, uid)) return 'skipped';
      await closeFormStepIn(tx, db, { uid, sessionId, stepId, attempt, nowIso, close });
      return 'closed';
    }, { maxAttempts: 1 });
    const out = await Promise.race([write, new Promise((r) => { timer = setTimeout(() => r('unconfirmed'), deadlineMs); })]);
    if (out === 'unconfirmed') {
      write.catch((err) => console.error('[shared-research] late close of a thrown step failed:', nameAndCodeOf(err)));
      console.error(`[shared-research] the close of a thrown step unconfirmed after ${deadlineMs} ms`);
    }
    return out === 'closed';
  } catch (err) {
    console.error(`[shared-research] PLAYER_SPEND_NOT_CLOSED ${sessionId} ${stepId}: the close of a thrown step failed; left open: ${nameAndCodeOf(err)}`);
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// ── close ────────────────────────────────────────────────────────────────────

/**
 * Close an investigation (spec §4.5, §6.3 close). `concluded` → the record
 * completed / concluded; `abandoned` → abandoned / user_close; a framing session
 * (no record) closes host-only, abandoned. Idempotent: a closed one answers its state.
 */
export async function closeInvestigation(db, { uid, sessionId, reason, closeExchange, nowIso }) {
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    const recordRef = s.researchWorkId ? researchWorkRefOf(db, s.researchWorkId) : null;
    const record = recordRef ? dataOf(await tx.get(recordRef)) : null;
    if (s.status !== 'open' && s.status !== 'framing') return { session: s, record, closed: false };
    if (s.status === 'framing') {
      if (reason !== 'abandoned') throw refuse(409, 'session_not_open');
      const patch = { status: 'abandoned', exchanges: [...(s.exchanges ?? []), closeExchange], updatedAt: nowIso };
      tx.update(ref, patch);
      return { session: { ...s, ...patch }, record: null, closed: true };
    }
    if (!isOwnedRecord(record, uid)) throw refuse(409, 'session_not_open');
    const close = reason === 'concluded'
      ? closePatch(record, { state: 'completed', terminalReason: TERMINAL_REASONS.concluded, atIso: nowIso, funnel: manualFunnel() })
      : closePatch(record, { state: 'abandoned', terminalReason: 'user_close', atIso: nowIso, funnel: manualFunnel() });
    if (!close) return { session: s, record, closed: false };
    tx.update(recordRef, close);
    const patch = { status: reason === 'concluded' ? 'completed' : 'abandoned', exchanges: [...(s.exchanges ?? []), closeExchange], updatedAt: nowIso };
    tx.update(ref, patch);
    return { session: { ...s, ...patch }, record: { ...record, ...close }, closed: true };
  });
}

// ── adopt (spec §6.6) ─────────────────────────────────────────────────────────

/**
 * The adoption's input, normalized BEFORE the builder (contract §10 item 2: the
 * fingerprint covers what was previewed). Throws the builder's own typed codes.
 */
export function normalizeAdoption({ statement, horizonEnum, symbols, activation = [], invalidation = [] }) {
  if (!ADOPTABLE_HORIZONS.includes(horizonEnum) || !HORIZON_ENUMS.includes(horizonEnum)) throw refuse(400, 'invalid_adoption', { reason: 'invalid_horizon' });
  const syms = (Array.isArray(symbols) ? symbols : []).map((s) => (typeof s === 'string' ? s.trim().toUpperCase() : '')).filter(Boolean);
  if (syms.length === 0 || new Set(syms).size !== syms.length) throw refuse(400, 'names_not_supported', { reason: 'no_selection' });
  return {
    statement: normalizeStatement(statement), horizonEnum, symbols: syms,
    activation: normalizeConditions(activation), invalidation: normalizeConditions(invalidation),
  };
}

/**
 * V1's one origin adapter (spec §6.6): the Shared Research list marker, the
 * framework's builder, the carried set as the kept findings, the confirming
 * line. A second origin (the Practice Field's) supplies its own.
 */
export const SHARED_RESEARCH_ADAPTER = Object.freeze({
  origin: 'shared_research',
  listMarker: SHARED_RESEARCH_LIST_MARKER,
  buildVersion: buildSharedResearchVersion,
  evidence: (record, carried) => carried,
  confirmText: (names, horizon) => `Saved as an idea · ${names} · ${horizon}`,
});

/** Is this record already saved as an idea — the retry's answer? */
const savedAs = (record) => (record?.state === 'completed' && record.terminalReason === TERMINAL_REASONS.savedToList && record.watchlistId
  ? { watchlistId: record.watchlistId, version: 1, researchWorkId: record.researchWorkId, idempotent: true }
  : null);

/**
 * The adoption's one transaction — the SHARED MECHANICS of both shapes (spec §6.6; Amendment B §B4.5): the
 * pre-allocated committed list with its attribution block, the v1 write, the record closed with its subject, the
 * confirming exchange, the retry-safe idempotency, through the one origin adapter the caller supplies. The caller's
 * checks before it are the shape's own (the ledger's preview and assertion; the builder's card); inside it, the
 * shape re-checks through `recheck(fresh, session)` and names its kept findings through `keptOf(fresh, session)`.
 * `listExtra(...)` adds the shape's own list fields (the builder's `thesisCard`; none for the ledger).
 * `adoptionExtra({ statement })` adds the shape's own fields to the session's `adoption` (B6a X-7: the builder's
 * statement saved; none for the ledger, whose session is written exactly as before).
 */
async function commitAdoption(db, { uid, sessionId, record, input, selected, adapter, mintId, exchangeOf, nowIso, collisionCode, recheck, keptOf, listExtra = null, adoptionExtra = null }) {
  const tickers = splitRetiredTickers(capTickersArray(selected.map((c) => ({
    symbol: c.symbol, reasoning: c.relationship, category: 'research', addedBy: 'user', addedAt: nowIso,
  })), nowIso)).kept;
  if (tickers.length === 0) throw refuse(400, 'no_valid_tickers');
  const listRef = db.collection(WATCHLISTS_COLLECTION).doc(); // pre-allocated: a transaction retry reuses it
  const watchlistId = listRef.id;
  const names = selected.map((c) => c.name).join(', ');
  const confirm = exchangeOf({ who: 'player', kind: 'confirm', text: adapter.confirmText(names, input.horizonEnum), at: nowIso }, { mintId });
  const sessionRef = sessionRefOf(db, sessionId);
  const recordRef = researchWorkRefOf(db, record.researchWorkId);

  return db.runTransaction(async (tx) => {
    const fresh = dataOf(await tx.get(recordRef));
    const s = dataOf(await tx.get(sessionRef));
    const listSnap = await tx.get(listRef);
    if (!isOwnedSession(s, uid) || !isOwnedRecord(fresh, uid)) throw refuse(404, 'session_not_found');
    const again = savedAs(fresh);
    if (again) return again; // a retry after the commit: nothing written
    if (fresh.state !== 'open' || s.status !== 'open') throw refuse(409, 'session_not_open');
    if (listSnap.exists) throw refuse(409, collisionCode);
    recheck(fresh, s);
    // The kept findings: the server's carried set for the selected names, never the client's.
    const keptFindingIds = keptOf(fresh, s);
    // KB-1 (Amendment A §A4.3): the confirming exchange records the distinct methods behind the kept findings. Its
    // exchangeId — the one the version's evidence names — is the id minted before the transaction, unchanged.
    const confirmed = { ...confirm, methodsUsed: methodsUsedOf(s.exchanges, keptFindingIds) };
    const attribution = s.attribution ?? null;
    const listDoc = {
      watchlistId, userId: uid, agentId: null, sourceSessionId: null, sourceDropId: null,
      [adapter.listMarker]: sessionId,
      thesis: '', activationConditions: [], invalidationConditions: [], tickers, name: '', notes: '',
      status: 'committed', createdAt: nowIso, updatedAt: nowIso, committedAt: nowIso,
      researchWorkId: fresh.researchWorkId, currentHypothesisVersion: 1, hypothesisVersionCount: 1,
      attribution,
      ...(listExtra ? listExtra({ watchlistId, fresh, session: s, keptFindingIds, statement: input.statement }) : {}),
    };
    const version = adapter.buildVersion({
      list: listDoc, watchlistId, record: fresh, userId: uid, sessionId,
      statement: input.statement, horizonEnum: input.horizonEnum, activation: input.activation, invalidation: input.invalidation,
      keptFindingIds, confirmExchangeId: confirm.exchangeId, nowIso,
      attribution, // the builder ignores it until the framework adds its non-hashed field (spec §5.5, §14)
    });
    const close = closePatch(fresh, {
      state: 'completed', terminalReason: TERMINAL_REASONS.savedToList, atIso: nowIso, funnel: manualFunnel(),
      subject: { watchlistId, hypothesisVersion: 1 },
    });
    tx.set(listRef, listDoc);
    tx.create(listRef.collection(VERSIONS_SUBCOLLECTION).doc(versionDocId(1)), version);
    tx.update(recordRef, close);
    tx.update(sessionRef, {
      // B6a X-7: a thesis builder's save adds the statement saved (adoptThesis's adoptionExtra) — the version's own, as
      // normalized — so a reopened saved thesis can show it. The ledger's adoption is written exactly as before.
      status: 'completed', adoption: { watchlistId, version: 1, at: nowIso, ...(adoptionExtra ? adoptionExtra({ statement: input.statement }) : {}) },
      exchanges: [...(s.exchanges ?? []), confirmed], updatedAt: nowIso,
    });
    return { watchlistId, version: 1, researchWorkId: fresh.researchWorkId, idempotent: false };
  });
}

/**
 * Adopt (the ledger): its own checks — the preview revision and the assertion check — then the shared mechanics plus
 * ONE ORIGIN ADAPTER the caller supplies — `{ origin, listMarker, buildVersion, evidence(record, carried) →
 * keptFindingIds, confirmText(names, horizon) }` (spec §6.6, the Practice Field's item 2). A builder refusal is the
 * player's answer (400 invalid_adoption), never a skipped record: `safely()` is not used here. A thesis builder
 * session is refused here (`invalid_intent`): it saves through adoptThesis.
 *
 * @param {object} p
 * @param {object} p.input       the normalized adoption (normalizeAdoption)
 * @param {string} p.previewRev  the preview's opaque token, echoed by the client (spec §16 FQ-7)
 * @param {(record) => object} p.companiesFor   companies for a record (companiesOf with names)
 * @param {object} p.adapter
 * @param {() => string} p.mintId
 */
export async function adoptIdea(db, { uid, sessionId, input, previewRev, companiesFor, adapter, mintId, exchangeOf, nowIso }) {
  // Before the transaction: the fresh record, the preview revision, the assertion check (spec §6.6).
  const { session, record } = await readInvestigation(db, { uid, sessionId });
  // Amendment B §B2: the other shape's save is refused first — before the saved answer too (review RD-2); a research
  // form session (beta task 1.2, R3) is another shape too
  if (shapeIn(session) !== 'ledger') throw refuse(400, 'invalid_intent', { reason: 'shape' });
  const saved = savedAs(record);
  if (saved) return saved;
  if (!record || record.state !== 'open') throw refuse(409, 'session_not_open');
  const lines = latestLinesOf(session);
  const companies = companiesFor(record);
  if (!sameRev(previewRevOf(record, { companies, lines }), previewRev)) throw refuse(409, 'preview_stale', { adoptPreview: adoptPreviewOf(record, { companies, lines }) });
  const supported = companies.supported;
  const selected = input.symbols.map((s) => supported.find((c) => c.symbol === s));
  const missing = input.symbols.find((s, i) => !selected[i]);
  if (missing) throw refuse(400, 'names_not_supported', { notSupported: missing });
  const deselected = supported.filter((c) => !input.symbols.includes(c.symbol));
  const carried = carriedFor(record, { supported, lines, symbols: input.symbols });
  try {
    assertAssertionsSupported(input.statement, { record, carried, selected, deselected });
  } catch (err) {
    if (err instanceof AssertionError) throw refuse(400, err.code, { detail: err.detail });
    throw err;
  }
  return commitAdoption(db, {
    uid, sessionId, record, input, selected, adapter, mintId, exchangeOf, nowIso, collisionCode: 'preview_stale',
    recheck: (fresh, s) => {
      const freshCompanies = companiesFor(fresh);
      const freshLines = latestLinesOf(s);
      if (!sameRev(previewRevOf(fresh, { companies: freshCompanies, lines: freshLines }), previewRev)) {
        throw refuse(409, 'preview_stale', { adoptPreview: adoptPreviewOf(fresh, { companies: freshCompanies, lines: freshLines }) });
      }
    },
    keptOf: (fresh, s) => adapter.evidence(fresh, carriedFor(fresh, { supported: companiesFor(fresh).supported, lines: latestLinesOf(s), symbols: input.symbols })),
  });
}

// ── the thesis builder (Amendment B §B4.3, §B4.5) ───────────────────────────────

/**
 * What saving a builder card would save, or the refusal (§B4.5), from the session and record given: the card's
 * `rev` must be the one the player saw (else 409 card_stale), the card ready (else 409 not_ready with its blockers);
 * the statement is the composed sentence, or the player's edit of it — accepted when it names exactly the card's
 * names (B1's company-name rule) and every number in it sits in a carried Source-backed fact, in the wrong-if text or
 * in the time frame's label. Horizon and price lines come from the card. Pure apart from its refusals.
 */
export function thesisAdoptionOf({ session, record, companies, rev, statement = null, frame = false }) {
  const card = session.thesis;
  if (!Number.isSafeInteger(rev) || rev !== card.rev) throw refuse(409, 'card_stale');
  const ctx = cardContextOf({ record, supported: companies.supported, session, frame });
  const { ready, blockers } = readinessOf(card, ctx);
  if (!ready) throw refuse(409, 'not_ready', { blockers });
  const composed = sentenceOf(card);
  const input = normalizeAdoption({
    statement: statement === null || statement === undefined ? composed : statement,
    horizonEnum: card.timeFrame.value, symbols: card.names.value, activation: [], invalidation: priceConditionsOf(card),
  });
  const supported = companies.supported;
  const selected = input.symbols.map((s) => supported.find((c) => c.symbol === s));
  if (selected.some((c) => !c)) throw refuse(409, 'not_ready', { blockers: [{ part: 'names', state: 'stale' }] });
  const carried = carriedIdsOf(card, ctx);
  // The statement saved — the composed sentence as well as the player's edit (review RA-1/RB-6) — states no number a
  // carried Source-backed fact or the card's own texts do not hold, and names no deselected supported company; an
  // edit names every name too. One check with the view's saveIssue (thesis.js saveIssueOf).
  const issue = saveIssueOf(card, ctx, input.statement);
  if (issue?.code === 'too_many_evidence_refs') throw refuse(400, 'invalid_adoption', { reason: issue.code });
  if (issue) throw refuse(400, issue.code, { detail: issue.detail });
  return { input, selected, carried, composed };
}

/**
 * Save a builder card (§B4.5): the card's checks before the transaction and inside it, then the shared mechanics
 * through the same adapter. The kept findings are the card's carried ids, never the client's; the list also carries
 * the card as `thesisCard` (§B10 S-B1, PF-1: written once, here — its only writer). `frame`: the five questions' switch
 * as the route read it (Amendment C K-3) — handed to every card context; the save rule never reads it (N-5).
 */
export async function adoptThesis(db, { uid, sessionId, rev, statement = null, companiesFor, adapter, mintId, exchangeOf, nowIso, frame = false }) {
  const { session, record } = await readInvestigation(db, { uid, sessionId });
  if (shapeOf(session) !== 'builder' || !session.thesis) throw refuse(400, 'invalid_intent', { reason: 'shape' }); // before the saved answer (RD-2)
  const saved = savedAs(record);
  if (saved) return saved;
  if (!record || record.state !== 'open') throw refuse(409, 'session_not_open');
  // §B13 T-4: a running step is named before the rev and readiness here too, so the save answers as the card route does
  // (review B4); the check inside the transaction below is the one that holds against a step that starts meanwhile
  if (isStaleRunning(session.lastStep, Date.parse(nowIso)) === false && session.lastStep?.status === 'running') throw refuse(409, 'step_in_flight');
  const plan = thesisAdoptionOf({ session, record, companies: companiesFor(record), rev, statement, frame });
  return commitAdoption(db, {
    uid, sessionId, record, input: plan.input, selected: plan.selected, adapter, mintId, exchangeOf, nowIso, collisionCode: 'card_stale',
    recheck: (fresh, s) => {
      if (shapeOf(s) !== 'builder' || !s.thesis) throw refuse(400, 'invalid_intent', { reason: 'shape' });
      // §B13 T-4: no save while a step is running — applyCard's own rule (a running step that is not stale), read in this
      // transaction, before the rev and before anything is written. A stale running step does not block.
      if (isStaleRunning(s.lastStep, Date.parse(nowIso)) === false && s.lastStep?.status === 'running') throw refuse(409, 'step_in_flight');
      const again = thesisAdoptionOf({ session: s, record: fresh, companies: companiesFor(fresh), rev, statement, frame });
      if (again.input.statement !== plan.input.statement || again.carried.join() !== plan.carried.join()) throw refuse(409, 'card_stale');
    },
    keptOf: (fresh, s) => adapter.evidence(fresh, carriedIdsOf(s.thesis, cardContextOf({ record: fresh, supported: companiesFor(fresh).supported, session: s, frame }))),
    listExtra: ({ watchlistId, fresh, session: s, keptFindingIds, statement: saved }) => ({
      // Amendment C C7 R-2, the switch on: a point against that no longer stands is not written on the saved card (its
      // keys and version unchanged: the why's `against` reads null)
      [THESIS_CARD_FIELD]: savedCardOf(standingCardOf(s.thesis, cardContextOf({ record: fresh, supported: companiesFor(fresh).supported, session: s, frame })), { watchlistId, sessionId, researchWorkId: fresh.researchWorkId, statement: saved, carried: keptFindingIds, savedAt: nowIso }),
    }),
    // B6a X-7: the statement saved, on the session's adoption — what the saved screen shows on a reopened thesis
    adoptionExtra: ({ statement: saved }) => ({ statement: saved }),
  });
}

/**
 * Open an own-words thesis builder investigation (§B4.1, DR-6): no framing turn and no framing count. One
 * transaction — the quota +1, the host created `open` and stamped `shape: 'builder'` with its card and its
 * attribution, the record minted with the composed question and the player's words. Idempotent on requestId: a retry
 * finds the session it made and writes nothing; a requestId another kind of request made answers invalid_request
 * (B1's SI-3 rule, both ways). `universe`: as openFromItem's.
 * `form` (beta task 1.2, ruling R3): open a research FORM session instead — stamped `shape: 'form'` with this form and
 * no card, its step budget the form's six (FORM_STEP_MAX), so the step admission enforces the ceiling; a requestId that
 * made any other session answers invalid_request, both ways. Null (every builder open): exactly as before.
 * `events(session)` (beta task 2.2, session 2): a research form's opening entries, built from the session this open
 * writes; read before the first write and created with the session (ideaEvents/store.js). A retry finds its session and
 * writes nothing, entries included. A builder that throws leaves the open as it is, its session's gap count at one.
 * `start(tx, { day })` (plans from a direction, session 1): the research form's own start rules, asked after the replay
 * (a retry finds its session first) and before the day's count. It only reads; it may refuse; it answers `perDay` (the
 * day's count for this start), `session` (fields the new session also holds: a run's block) and `write(tx)` (its own
 * writes, made among this transaction's). Null (every builder open, every older caller): PER_DAY, exactly as before.
 */
export async function openOwnWords(db, { uid, requestId, sessionId, entry, exchanges, findings, nowIso, method, thesis, universe = null, form = null, events = null, start = null }) {
  const etDate = etDateOf(nowIso);
  const shape = form ? FORM_SHAPE : 'builder';
  return db.runTransaction(async (tx) => {
    const prior = await byRequestIn(tx, db, uid, requestId);
    const quotaSnap = await tx.get(quotaRefOf(db, uid));
    const day = playerDayOf(dataOf(quotaSnap), etDate);
    if (prior && !(prior.entry?.kind === 'observation' && shapeIn(prior) === shape)) throw refuse(400, 'invalid_request');
    if (prior) {
      const record = prior.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, prior.researchWorkId))) : null;
      return { session: prior, record, day, existing: false, replay: true, previous: null };
    }
    const started = start ? await start(tx, { day }) : null;
    if (day.investigationsOpened >= (started?.perDay ?? PER_DAY)) throw refuse(429, 'daily_limit');
    const attribution = await attributionIn(tx, db, uid, nowIso);
    const record = mintRecord({ sessionId, uid, question: entry.question, findings, nowIso });
    const session = {
      ...openSessionOf({ sessionId, userId: uid, requestId, entry, exchanges, attribution, researchWorkId: record.researchWorkId, nowIso, method }),
      ...(form ? { shape: FORM_SHAPE, form, stepBudget: FORM_STEP_MAX } : { shape: 'builder', thesis }),
      ...(universe === RESEARCH_STAMP ? { universe: RESEARCH_STAMP } : {}),
      ...(started?.session ?? {}),
    };
    const appended = events ? await appendEventsIn(tx, db, () => events(session), { uid, sessionId, kind: 'form_opened' }) : null;
    const written = appended?.gap ? { ...session, ...eventGapPatchOf(session) } : session;
    tx.set(sessionRefOf(db, sessionId), written);
    tx.create(researchWorkRefOf(db, record.researchWorkId), record);
    const after = { ...day, investigationsOpened: day.investigationsOpened + 1 };
    tx.set(quotaRefOf(db, uid), { ...after, updatedAt: nowIso });
    appended?.write();
    started?.write?.(tx);
    return { session: written, record, day: after, existing: false, replay: false, previous: null };
  });
}

/**
 * The free action (§B4.3): one transaction, no model call, no step counted. The owner's builder session and its
 * record, read fresh; an opId the card already applied answers it unchanged (idempotent — a retry appends nothing);
 * a `rev` that is not current answers `{ stale: true }` (the route's 409 card_stale with the fresh card); otherwise
 * the op is applied by thesis.js (refused 400 invalid_card with its reason), `rev + 1`, and ONE player exchange of
 * kind `card` appended (§B10 R-21): its op, part, a short label and the time, its id minted before the transaction.
 * `frame`: the five questions' switch as the route read it (Amendment C K-3; a why confirm keeps its point against, N-10).
 */
export async function applyCard(db, { uid, sessionId, opId, rev, op, part, value, exchangeId, exchangeOf, nowIso, names = {}, frame = false }) {
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
    const record = s.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, s.researchWorkId))) : null;
    if (shapeOf(s) !== 'builder' || !s.thesis) throw refuse(400, 'invalid_intent', { reason: 'shape' });
    if (Array.isArray(s.thesis.ops) && s.thesis.ops.includes(opId)) return { session: s, record, applied: false };
    if (s.status !== 'open' || !isOwnedRecord(record, uid) || record.state !== 'open') throw refuse(409, 'session_not_open');
    // a free tap waits for a running step (review RB-8, RA-4, RA-5): the step's proposals land on the card it saw
    if (isStaleRunning(s.lastStep, Date.parse(nowIso)) === false && s.lastStep?.status === 'running') throw refuse(409, 'step_in_flight');
    if (rev !== s.thesis.rev) return { session: s, record, applied: false, stale: true };
    if ((s.exchanges ?? []).filter((e) => e?.kind === CARD_EXCHANGE_KIND).length >= CARD_OPS_MAX) throw refuse(400, 'invalid_card', { reason: 'too_many_changes' });
    const ctx = cardContextOf({ record, supported: companiesOf(record, { names, universe: universeOf(s) }).supported, session: s, frame });
    const out = cardOpOf(s.thesis, { opId, op, part, value }, ctx);
    if (!out.ok) throw refuse(400, 'invalid_card', { reason: out.reason });
    const exchange = exchangeOf({ who: 'player', kind: CARD_EXCHANGE_KIND, text: out.label, at: nowIso, card: { op, part } }, { mintId: () => exchangeId });
    const patch = { thesis: out.card, exchanges: [...(s.exchanges ?? []), exchange], updatedAt: nowIso };
    tx.update(ref, patch);
    return { session: { ...s, ...patch }, record, applied: true };
  });
}

// ── the investigation's question (Amendment C N-11, N-12; K-9) ─────────────────────

/**
 * The sessions the `question` action serves: the caller's own thesis builder opened from own words, while it is open
 * (the session and its record). Anything else is refused: a ledger or a story's or drop's builder `invalid_intent`, an
 * ended investigation `session_not_open`.
 */
function assertQuestionSession(s, record, uid) {
  if (!isOwnedSession(s, uid)) throw refuse(404, 'session_not_found');
  if (shapeOf(s) !== 'builder' || !s.thesis) throw refuse(400, 'invalid_intent', { reason: 'shape' });
  if (s.entry?.kind !== 'observation') throw refuse(400, 'invalid_intent', { reason: 'entry' });
  if (s.status !== 'open' || !isOwnedRecord(record, uid) || record.state !== 'open') throw refuse(409, 'session_not_open');
}

/**
 * The partner's one proposal, begun (N-11, N-12): one transaction. A session that has a question, or whose proposal was
 * already attempted, answers what is stored and calls nothing (`run: false`). Otherwise it counts one framing by
 * beginFraming's own rule — the player's day (FRAMINGS_PER_DAY) and the app's ceiling — and marks the attempt
 * (`questionProposedAt`, server-only), so at most one model call is ever made for a session. At either limit nothing is
 * counted or marked and nothing is called: `run: false`, `limited: true`, no error.
 * @returns {Promise<{ session: object, run: boolean, limited?: boolean, day: object }>}
 */
export async function beginQuestionProposal(db, { uid, sessionId, nowIso }) {
  const etDate = etDateOf(nowIso);
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    const record = s?.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, s.researchWorkId))) : null;
    const quotaSnap = await tx.get(quotaRefOf(db, uid));
    const globalSnap = await tx.get(quotaRefOf(db, GLOBAL_QUOTA_ID));
    assertQuestionSession(s, record, uid);
    const day = playerDayOf(dataOf(quotaSnap), etDate);
    if (s.question || s.questionProposedAt) return { session: s, run: false, day };
    const g = globalDayOf(dataOf(globalSnap), etDate);
    if (day.framingsRun >= FRAMINGS_PER_DAY || g.framings >= globalFramingCeiling()) return { session: s, run: false, limited: true, day };
    tx.update(ref, { questionProposedAt: nowIso });
    const after = { ...day, framingsRun: day.framingsRun + 1 };
    tx.set(quotaRefOf(db, uid), { ...after, updatedAt: nowIso });
    tx.set(quotaRefOf(db, GLOBAL_QUOTA_ID), { ...g, framings: g.framings + 1, updatedAt: nowIso });
    return { session: { ...s, questionProposedAt: nowIso }, run: true, day: after };
  });
}

/**
 * Store the investigation's question `{ text, by, at }` (N-11): the player's edit (`set`, any number of times), or the
 * partner's kept proposal — `ifNone`: only while the session still has none, so a proposal never replaces the player's
 * own edit made meanwhile. The session must still be open.
 */
export async function recordQuestion(db, { uid, sessionId, question, nowIso, ifNone = false }) {
  const ref = sessionRefOf(db, sessionId);
  return db.runTransaction(async (tx) => {
    const s = dataOf(await tx.get(ref));
    const record = s?.researchWorkId ? dataOf(await tx.get(researchWorkRefOf(db, s.researchWorkId))) : null;
    assertQuestionSession(s, record, uid);
    if (ifNone && s.question) return s;
    const patch = { question: { text: question.text, by: question.by, at: question.at }, updatedAt: nowIso };
    tx.update(ref, patch);
    return { ...s, ...patch };
  });
}
