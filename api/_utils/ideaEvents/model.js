// api/_utils/ideaEvents/model.js
//
// THE EVENT RECORD (beta task 2.2, session 1; the founder's Phase 0 rulings Q-A to Q-H of 16 Dec 2026). One player's
// dated history of one idea: what happened to its research form and its plan, one entry per thing that happened. This
// module is the entry and its builders, and nothing else. It is pure: the caller hands in every time and every id, and
// nothing here reads a clock, a store, the network or a model. Session 2 writes what the builders return, each entry
// inside the transaction that already records the thing it records (the six writers: openOwnWords, recordRead,
// recordStep, failStep, savePlan, stopPlan, through store.js appendEventsIn); the route hands each writer its builder,
// on the form's admitted actions only. Plans from a direction (session 2, the founder's answer 10 of 22 Dec 2026) adds a
// seventh writer, the run's fan-out (directionPlans/store.js openRunForms), and one kind for it, `forms_opened`. The check
// on a followed plan (beta task 3.2, session 2; the plan thread's ruling 17 of 22 Dec 2026) adds the eighth writer, the
// nightly job's one transaction (planChecks/store.js), with two kinds that were reserved for it, `check_ran` and
// `known_entry_added`, and their maker, `monitor`. The update panel (beta task 3.3; the plan thread's rulings of 24 Dec
// 2026, answers 4 and 5) adds the player's answers to an update: `player_marked`, opened as it was reserved (useful or not
// useful, once for an update), and one new kind, `update_answered` (Keep, Check again, Stop). Their writers are the
// panel's own store (planUpdates/store.js) and, for a Stop, stopPlan's one transaction beside `plan_stopped`.
//
// The entry, schema `fantasytrades.event/1`, at ideaEvents/{entryId}, one document per entry (Phase 0 Q4):
//   identity      schema; entryId, DERIVED from (sessionId, kind, stepId, attempt) — never minted, so a retried
//                 transaction rebuilds the same id and a read before the create writes it once (Q5; for a kind one step
//                 can hold several entries of, one of its detail's fields is in the id too: EVENT_ID_VARIANT_FIELD); userId, the
//                 signed-in player's, from the request or the owner-checked session, never a body; at (ISO, the server's
//                 time); seq = time in ms × 10 + the entry's rank inside its transaction (Q-G; the entry id breaks a tie)
//   belongs to    sessionId (the form session's id, which is the plan's id), researchWorkId, stepId (or null)
//   what happened kind (EVENT_KINDS; the later stages' kinds are reserved and refused here: RESERVED_EVENT_KINDS), by
//                 (player, research or code; archetype and monitor reserved), detail (fixed fields per kind:
//                 EVENT_DETAIL_SHAPES), summary (one fixed line, words.js, at most SUMMARY_MAX characters)
//   INTERNAL      run      read_ran and step_ran only: model, tokens, cost, searches, times, method and prompt tags,
//                          and the step's number on the form (Q-G; the reader never orders by it)
//                 removed  step_ran only: what the step's checks took out, text included (form.js checkFormTurn's
//                          `removedSentences`; rulings Q-B, Q-D)
//                 work     step_ran only: the step's search query or queries, and each candidate link it checked,
//                          passed or refused with its reason code (form.js `linkChecks`; section 3.1)
//                 The player-facing view (playerViewOf) never returns run, work or any removed text: removed comes back
//                 as reason codes only, and a known kind's detail as its shape's fields only.
// No entry holds a score, a price target or a promise of its own, or another player's data. Every field is present on
// every entry (null where a kind has none), and no value is ever `undefined` (the store refuses it).
//
// Known limit (ruling Q-G): `seq` reads each server's own clock. Two servers' clocks can differ by a little, so two
// entries written by two requests a few milliseconds apart on two servers could sort in the wrong order; within one
// request the rank keeps the order. A form's steps run one at a time (store.js beginStep), so this needs two requests
// for the same form inside that difference.

import { createHash } from 'node:crypto';
import { labelOf, NOT_RESEARCHED } from '../sharedResearch/form.js';
import { buildFormSystemPrompt, buildFormReadSystemPrompt } from '../sharedResearch/formPrompt.js';
import { BASELINE, methodRefOf } from '../sharedResearch/method.js';
import { PRICES_AS_OF } from '../sharedResearch/modelTurn.js';
import { etDateOf, isOwnedSession } from '../sharedResearch/session.js';
import { isHostId } from '../researchRecords/model.js';
import { startedLineOf, startedCheckWordsOf, stoppedLineOf, planDateWordsOf } from '../ideaPlans/words.js';
import {
  FORM_FIELDS, FORM_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_AREA_WORDS_VERSION,
} from '../../../src/constants/sharedResearch.js';
import {
  SUMMARY_MAX, OPENED_WORDS_LINE, openedTickerLineOf, READ_IDEA_LINE, READ_DIRECTION_LINE, readOneCompanyLineOf, READ_FAILED_LINE,
  STEP_FIND_LINE, STEP_AREA_LINE, STEP_LINK_LINE, stepFillLineOf, stepRetryLineOf, STEP_FAILED_LINE, chosenByPlayerLineOf,
  chosenFromContextLineOf, chosenFirstCandidateLineOf, chosenByTickerLineOf, chosenBySentenceLineOf, endedCompleteLineOf,
  endedIncompleteLineOf, ENDED_NOTHING_RESEARCHED_LINE, ENDED_STEPS_FAILED_LINE, ENDED_SEARCHES_SPENT_LINE,
} from './words.js';

export const EVENT_SCHEMA_ID = 'fantasytrades.event/1';
export const IDEA_EVENTS_COLLECTION = 'ideaEvents';
/** The kinds this task writes. */
export const EVENT_KINDS = Object.freeze(['form_opened', 'read_ran', 'step_ran', 'stock_chosen', 'form_ended', 'plan_followed', 'plan_stopped', 'forms_opened', 'check_ran', 'known_entry_added', 'player_marked', 'update_answered']);
/** Who made it happen: the player, the research (a model call), code, or the monitor (the nightly check on a followed plan). */
export const EVENT_BY = Object.freeze(['player', 'research', 'code', 'monitor']);
/** Named for a later stage, never written yet. */
export const RESERVED_EVENT_BY = Object.freeze(['archetype']);
/** A step's kinds (formStepKindOf), and the read, whose lost save fails as a step does (shared-research.js readStep). */
export const STEP_KINDS = Object.freeze(['read', 'find', 'area', 'link', 'fill', 'retry']);
/** A step kind's pass (formStepKindOf): pass 1 finds the companies, pass 2 fills the chosen stock's parts; the read is no step's. */
export const PASS_OF_KIND = Object.freeze({ read: null, find: 1, area: 1, link: 1, fill: 2, retry: 2 });
/** The most entries one transaction writes: the rank is one digit of `seq`. */
export const RANK_MAX = 9;

const deepFreeze = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  return Object.freeze(o);
};
/** The nightly check's five results (build prompt section 3.2). */
const CHECK_OUTCOMES = Object.freeze(['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']);
/**
 * Each kind's `detail`: its fields, exactly, and what each may hold — a list of the values allowed, or 'text' (a
 * non-empty string), 'id' (a document id, researchRecords isHostId), 'boolean', 'code_or_null' (a non-empty string or
 * null), 'form_fields' (a list of the form's field names, FORM_FIELDS), 'count' (a whole number, zero or more).
 */
export const EVENT_DETAIL_SHAPES = deepFreeze({
  form_opened: { input: ['words', 'ticker'] },
  // `failed` (session 2, ruling 1 of 17 Dec 2026): the reason the read failed or made no call, as the form stores it
  // (formRoute.js route.failed), or null for a read that ran
  read_ran: { route: ['idea', 'direction', 'one_company', 'none'], failed: 'code_or_null' },
  step_ran: { kind: [...STEP_KINDS], searched: 'boolean', failed: 'code_or_null', blocked: 'code_or_null' },
  stock_chosen: { symbol: 'text', by: ['player', 'agent', 'ticker', 'sentence'], fromContext: 'boolean' },
  form_ended: { end: ['complete', 'incomplete', 'stopped'], reason: [null, 'not_researchable', 'steps_failed', 'searches_spent'], open: 'form_fields' },
  plan_followed: { planId: 'id' },
  plan_stopped: { planId: 'id' },
  // plans from a direction (session 2): a direction's run opened its plans. On each form's own session: this form's
  // place among the companies found (`index`, from 0), how many were found, how many plans were opened, how many the
  // month left out, and this form's stock. No word a player typed.
  forms_opened: { index: 'count', found: 'count', opened: 'count', leftOut: 'count', symbol: 'text' },
  // the check on a followed plan (beta task 3.2, session 2; ruling 17 of 22 Dec 2026), both made by `monitor`:
  //   check_ran          what woke the check (its wake reasons, joined), its result, and the id of the check's saved
  //                      inputs and result (so a second reader can replay it)
  //   known_entry_added  the stock, and whether a fact or a peer was added to "what we know"
  check_ran: { woke: 'text', outcome: [...CHECK_OUTCOMES], checkId: 'id' },
  known_entry_added: { symbol: 'text', known: ['fact', 'peer'] },
  // the update panel (beta task 3.3; the plan thread's rulings of 24 Dec 2026, answers 4 and 5), both made by the player:
  //   player_marked    the update, the player's mark, and the update's result and what woke its check: the shape it was
  //                    reserved with, name for name. Once for an update: a second mark finds the first and writes nothing.
  //                    The prompt version the build prompt's section 3.2 names is internal (rule 10), so it is not in
  //                    `detail` (the player reads detail); the update's own document keeps its words' version
  //   update_answered  the update, the player's answer to it (Keep, Check again, Stop), and the same two. Each answer
  //                    once for an update (EVENT_ID_VARIANT_FIELD)
  player_marked: { updateId: 'id', mark: ['useful', 'not_useful'], outcome: [...CHECK_OUTCOMES], woke: 'text' },
  update_answered: { updateId: 'id', answer: ['keep', 'check_again', 'stop'], outcome: [...CHECK_OUTCOMES], woke: 'text' },
});
/**
 * The kinds a later stage writes (ruling Q-H; build prompt section 3.2): reserved here by name, with their `detail`
 * shapes, so they find their place ready. Their words are that stage's: no line exists for them here, and no entry of
 * these kinds can be built in this task (entryOf refuses them). `check_ran` and `known_entry_added` were two of them
 * until task 3.2's job opened them, and `player_marked` a third until task 3.3's panel did (above).
 *   update_shown       the update shown. Still reserved (answer 4): writing it would put a write on a read
 *   mark_earned        the mark
 */
export const RESERVED_EVENT_KINDS = deepFreeze({
  update_shown: { updateId: 'id' },
  mark_earned: { mark: 'text' },
});
/** The variants the Phase 0 drafts were written for and that are still reserved: by kind, the detail field that tells them apart (if any). */
export const RESERVED_VARIANT_FIELD = Object.freeze({ update_shown: null, mark_earned: null });
/**
 * The kinds ONE STEP CAN HOLD SEVERAL ENTRIES OF: by kind, the detail field whose value is part of the entry's id. An
 * update can be answered Keep and, later, Check again: two entries of one kind, one update (the step) and one attempt,
 * told apart by the answer. Every other kind's id is made of the four parts alone, as it always was.
 */
export const EVENT_ID_VARIANT_FIELD = Object.freeze({ update_answered: 'answer' });

const hasText = (v) => typeof v === 'string' && v.length > 0;
const isIsoTime = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v)) && new Date(Date.parse(v)).toISOString() === v;
const round6 = (n) => Math.round(n * 1e6) / 1e6;
const sha256Hex = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

/** Does `detail` hold exactly the fields `shape` names, each as the shape allows? */
export function detailFits(shape, detail) {
  if (!shape || !detail || typeof detail !== 'object' || Array.isArray(detail)) return false;
  const keys = Object.keys(shape);
  if (Object.keys(detail).length !== keys.length || !keys.every((k) => Object.hasOwn(detail, k))) return false;
  return keys.every((k) => {
    const rule = shape[k];
    const v = detail[k];
    if (Array.isArray(rule)) return rule.includes(v);
    if (rule === 'text') return hasText(v);
    if (rule === 'id') return isHostId(v);
    if (rule === 'boolean') return typeof v === 'boolean';
    if (rule === 'code_or_null') return v === null || hasText(v);
    if (rule === 'form_fields') return Array.isArray(v) && v.every((x) => FORM_FIELDS.includes(x)) && new Set(v).size === v.length;
    if (rule === 'count') return Number.isSafeInteger(v) && v >= 0;
    return false;
  });
}

/**
 * The entry's id: a SHA-256 of what makes it one. `attempt` tells two runs of one step apart (lastStep.startedAt: a
 * failed step id may run again, store.js stepAdmissionOf); null where a thing happens once (a form opens once; a plan is
 * followed once and stopped once, ideaPlans/store.js). `variant` is for a kind one step can hold several entries of
 * (EVENT_ID_VARIANT_FIELD): the value that tells them apart. It is part of the id ONLY when there is one, so every id
 * made before it existed is made the same today.
 */
export const eventIdOf = ({ sessionId, kind, stepId = null, attempt = null, variant = null }) => sha256Hex(JSON.stringify(
  variant === null ? [EVENT_SCHEMA_ID, sessionId, kind, stepId, attempt] : [EVENT_SCHEMA_ID, sessionId, kind, stepId, attempt, variant],
));

/** The order key (ruling Q-G): the time in milliseconds, then the entry's rank inside its transaction (0 to 9). */
export function seqOf(at, rank) {
  if (!isIsoTime(at)) throw new TypeError('seqOf needs the entry\'s time (ISO)');
  if (!Number.isInteger(rank) || rank < 0 || rank > RANK_MAX) throw new TypeError(`seqOf: a rank is 0 to ${RANK_MAX}`);
  return Date.parse(at) * 10 + rank;
}

/** The reader's order: by `seq`, then by entry id, so the order is total. */
export const eventOrder = (a, b) => (a.seq !== b.seq ? a.seq - b.seq : a.entryId < b.entryId ? -1 : a.entryId > b.entryId ? 1 : 0);

// ── the internal tags (run) ─────────────────────────────────────────────────

/** Each prompt's hash, taken once per process: by `${kind}:${list}`. */
const promptHashes = {};
/**
 * The prompt a model call ran on (Phase 0 Q2, ruling Q-F): its kind, its stock list ('game' or 'research'; none for the
 * read, which has no list), the words version of that kind, read here when the step runs, and a SHA-256 of its system
 * prompt built with NO partner name — so one hash stands for one set of words, whoever's partner the player has.
 * Calls formPrompt.js's own builders; never a copy of their words.
 */
export function promptTagOf({ kind, universe = null }) {
  if (!STEP_KINDS.includes(kind)) throw new TypeError(`promptTagOf: no prompt kind ${kind}`);
  const list = kind === 'read' ? null : universe?.research === true ? 'research' : 'game';
  const key = `${kind}:${list}`;
  promptHashes[key] ??= sha256Hex(kind === 'read' ? buildFormReadSystemPrompt() : buildFormSystemPrompt({ kind, partnerName: null, ...(list === 'research' ? { universe } : {}) }));
  const wordsVersion = kind === 'read' ? FORM_READ_WORDS_VERSION : kind === 'area' ? FORM_AREA_WORDS_VERSION : FORM_WORDS_VERSION;
  return { kind, list, wordsVersion, systemSha256: promptHashes[key] };
}

/**
 * The run tags of one model or search entry, INTERNAL (rule 10). `turn` is modelTurn.js runTurn's answer (or null: no
 * call was made); `retrieval` the route's tally ({ calls, costDollars, elapsedMs }); `elapsedMs` the step's own time;
 * `stepNumber` the form's `stepsUsed` after this entry (Q-G: a read and a failed step leave it as it was). The pass is
 * the step kind's (PASS_OF_KIND: a first pass-2 step runs on a stored form still in pass 1, its choice made as it
 * begins). The method is the baseline, as the log records it (form calls pass none).
 */
export function runOf({ kind, universe = null, turn = null, retrieval = null, elapsedMs = null, stepNumber }) {
  if (!Number.isInteger(stepNumber) || stepNumber < 0) throw new TypeError('runOf needs the step\'s number on the form');
  const usage = turn?.usage;
  return {
    stepNumber,
    pass: PASS_OF_KIND[kind],
    model: hasText(turn?.model) ? turn.model : null,
    attempts: Number.isSafeInteger(turn?.attempts) ? turn.attempts : 0,
    tokens: Number.isSafeInteger(usage?.input) && Number.isSafeInteger(usage?.output) ? { input: usage.input, output: usage.output } : null,
    modelCostUsd: Number.isFinite(turn?.costUsd) ? round6(turn.costUsd) : null,
    pricesAsOf: PRICES_AS_OF,
    modelElapsedMs: Number.isFinite(turn?.elapsedMs) ? Math.round(turn.elapsedMs) : null,
    searches: Number.isSafeInteger(retrieval?.calls) ? retrieval.calls : 0,
    searchCostUsd: Number.isFinite(retrieval?.costDollars) ? round6(retrieval.costDollars) : 0,
    searchElapsedMs: Number.isFinite(retrieval?.elapsedMs) ? Math.round(retrieval.elapsedMs) : null,
    elapsedMs: Number.isFinite(elapsedMs) ? Math.round(elapsedMs) : null,
    method: methodRefOf(BASELINE),
    prompt: promptTagOf({ kind, universe }),
  };
}

/** What a step's checks took out (checkFormTurn's `removedSentences`), each entry by its own named fields. */
export function removedOf(list) {
  return (Array.isArray(list) ? list : []).map((r) => {
    const base = { kind: hasText(r?.kind) ? r.kind : null, field: hasText(r?.field) ? r.field : null, code: hasText(r?.code) ? r.code : null };
    if (r?.kind === 'name') return { ...base, name: typeof r.name === 'string' ? r.name : null, symbol: typeof r.symbol === 'string' ? r.symbol : null };
    if (r?.kind === 'finding') return { ...base, url: hasText(r.url) ? r.url : null };
    return { ...base, text: typeof r?.text === 'string' ? r.text : null };
  });
}
/** What a step did (section 3.1): its search queries, and each candidate link it checked (checkFormTurn's `linkChecks`). */
export function workOf({ query = null, links = [] }) {
  return {
    queries: hasText(query) ? [query] : [],
    links: (Array.isArray(links) ? links : []).map((l) => ({
      name: typeof l?.name === 'string' ? l.name : null, symbol: hasText(l?.symbol) ? l.symbol : null, passed: l?.passed === true,
      code: hasText(l?.code) ? l.code : null, findingId: hasText(l?.findingId) ? l.findingId : null, url: hasText(l?.url) ? l.url : null,
    })),
  };
}

// ── one entry ───────────────────────────────────────────────────────────────

/**
 * One entry, checked. It throws on what no writer sends it — a kind this task does not write (a reserved kind
 * included), a detail of the wrong shape, a summary that is empty or too long, internal parts on a kind that has none —
 * so a builder's mistake is a test failure, never a stored entry.
 */
export function entryOf({
  kind, userId, sessionId, researchWorkId = null, stepId = null, attempt = null, at, rank, by, detail, summary, run = null, removed = null, work = null,
}) {
  if (Object.hasOwn(RESERVED_EVENT_KINDS, kind)) throw new TypeError(`entryOf: ${kind} is reserved for a later stage`);
  if (!EVENT_KINDS.includes(kind)) throw new TypeError(`entryOf: no kind ${kind}`);
  if (!hasText(userId)) throw new TypeError('entryOf needs the signed-in player\'s id');
  if (!isHostId(sessionId)) throw new TypeError('entryOf needs the form session\'s id');
  if (researchWorkId !== null && !hasText(researchWorkId)) throw new TypeError('entryOf: a research record id is text or null');
  if (stepId !== null && !hasText(stepId)) throw new TypeError('entryOf: a step id is text or null');
  if (attempt !== null && !isIsoTime(attempt)) throw new TypeError('entryOf: an attempt is the step\'s start time (ISO) or null');
  // a step id can run again after a failure: without its start time a re-run would take the failed run's id, and a read
  // before the create would skip it as written (review EVR-B2)
  if ((stepId === null) !== (attempt === null)) throw new TypeError('entryOf: a step id comes with its attempt, and only with it');
  if (!EVENT_BY.includes(by)) throw new TypeError(`entryOf: no maker ${by}`);
  if (!detailFits(EVENT_DETAIL_SHAPES[kind], detail)) throw new TypeError(`entryOf: the detail does not fit ${kind}`);
  if (!hasText(summary) || summary.length > SUMMARY_MAX) throw new TypeError(`entryOf: a summary is 1 to ${SUMMARY_MAX} characters`);
  const model = kind === 'read_ran' || kind === 'step_ran';
  if (model !== (run !== null)) throw new TypeError(`entryOf: run tags go on read_ran and step_ran entries only, and always there`);
  if ((kind === 'step_ran') !== Array.isArray(removed) || (kind === 'step_ran') !== (work !== null)) throw new TypeError('entryOf: removed and work go on step_ran entries only, and always there');
  return {
    schema: EVENT_SCHEMA_ID,
    entryId: eventIdOf({ sessionId, kind, stepId, attempt, variant: Object.hasOwn(EVENT_ID_VARIANT_FIELD, kind) ? detail[EVENT_ID_VARIANT_FIELD[kind]] : null }),
    userId,
    at,
    seq: seqOf(at, rank),
    sessionId,
    researchWorkId,
    stepId,
    kind,
    by,
    detail: structuredClone(detail),
    summary,
    run,
    removed,
    work,
  };
}

/** A line with a stock's label; with its symbol instead when the label would take it past SUMMARY_MAX. */
export function summaryWithLabelOf(lineOf, c) {
  if (!hasText(c?.symbol)) throw new TypeError('a line with a label needs the stock (its symbol)');
  const line = lineOf({ label: labelOf(c) });
  return line.length <= SUMMARY_MAX ? line : lineOf({ label: c.symbol });
}

// ── what a form change says: a stock chosen, the form ended ──────────────────

/**
 * How a form ended, when it ended between `before` and `after` (null when it did not): complete; incomplete (the read
 * found nothing to research, `not_researchable`, or a part was left missing, no reason); or stopped (ruling Q-A), the
 * two early ends after failed steps, each read from the note the form writes when it ends so (form.js failedOutOf
 * `steps_failed`, searchesSpentOf `searches_spent`). A form writes neither note while it runs.
 */
export function formEndOf(before, after) {
  if (before?.state !== 'running' || !after || after.state === 'running') return null;
  if (after.state === 'complete') return { end: 'complete', reason: null };
  if (after.blocked === 'not_researchable') return { end: 'incomplete', reason: 'not_researchable' };
  const said = (code) => (Array.isArray(after.notes) ? after.notes : []).some((n) => n?.code === code && n.field === 'form');
  if (said('searches_spent')) return { end: 'stopped', reason: 'searches_spent' };
  if (said('steps_failed')) return { end: 'stopped', reason: 'steps_failed' };
  return { end: 'incomplete', reason: null };
}

/** The maker of a choice (ruling Q-H): the player chooses on every path but the read of one company's name. */
const CHOICE_BY = Object.freeze({ player: 'player', agent: 'player', ticker: 'player', sentence: 'research' });
function chosenLineOf(choice) {
  if (choice.by === 'agent') return chosenFirstCandidateLineOf;
  if (choice.by === 'ticker') return chosenByTickerLineOf;
  if (choice.by === 'sentence') return chosenBySentenceLineOf;
  return choice.fromContext === true ? chosenFromContextLineOf : chosenByPlayerLineOf;
}

/** stock_chosen, when this change made the form's choice (the form before it held none); else null. */
function choiceEntryOf({ base, before, after }, rank) {
  const choice = after?.choice;
  if (before?.choice || !hasText(choice?.symbol)) return null;
  return entryOf({
    ...base, kind: 'stock_chosen', rank, by: CHOICE_BY[choice.by],
    detail: { symbol: choice.symbol, by: choice.by, fromContext: choice.fromContext === true },
    summary: summaryWithLabelOf(chosenLineOf(choice), choice),
  });
}
/** form_ended, when this change ended the form; else null. */
function endEntryOf({ base, before, after }, rank) {
  const ended = formEndOf(before, after);
  if (!ended) return null;
  const open = FORM_FIELDS.filter((k) => after.fields?.[k]?.state !== 'filled');
  const summary = ended.end === 'complete' ? summaryWithLabelOf(endedCompleteLineOf, after.choice)
    : ended.reason === 'not_researchable' ? ENDED_NOTHING_RESEARCHED_LINE
      : ended.reason === 'searches_spent' ? ENDED_SEARCHES_SPENT_LINE
        : ended.reason === 'steps_failed' ? ENDED_STEPS_FAILED_LINE
          : summaryWithLabelOf(endedIncompleteLineOf, after.choice);
  return entryOf({ ...base, kind: 'form_ended', rank, by: 'code', detail: { end: ended.end, reason: ended.reason, open }, summary });
}
/** One transaction's entries, in the order they happened: each maker gets the next rank, and one that makes none skips. */
function inOrder(change, makers) {
  const out = [];
  for (const make of makers) {
    const e = make(change, out.length);
    if (e) out.push(e);
  }
  return out;
}

/**
 * The identity every entry of one form shares, from the owner-checked session (never a body): session.js isOwnedSession,
 * called (rule 9; review EVR-B9).
 */
function baseOf({ userId, session, stepId = null, attempt = null, at }) {
  if (!hasText(userId)) throw new TypeError('an event needs the signed-in player\'s id');
  if (!isOwnedSession(session, userId)) throw new TypeError('an event\'s session is the signed-in player\'s own');
  return { userId, sessionId: session.sessionId, researchWorkId: hasText(session.researchWorkId) ? session.researchWorkId : null, stepId, attempt, at };
}
/**
 * The form before the change: the one on the session the transaction read (review EVR-B4). The route's own copy of the
 * form may already hold the step's choice (it lands as the step begins), so it is never asked for: read from the session,
 * the "before" cannot be the wrong one.
 */
function formBeforeOf(session, who) {
  const form = session?.form;
  if (!form || typeof form !== 'object') throw new TypeError(`${who} needs the form session the transaction read`);
  return form;
}

// ── the six writers' entries, in their order ─────────────────────────────────

/** openOwnWords, a form only: form_opened, then stock_chosen when the form opens on a ticker. */
export function openedEventsOf({ userId, session, at }) {
  const form = session?.form;
  if (!form || typeof form !== 'object') throw new TypeError('openedEventsOf needs a form session');
  const base = baseOf({ userId, session, at });
  const ticker = form.input?.read === 'ticker';
  const opened = (c, rank) => entryOf({
    ...base, kind: 'form_opened', rank, by: 'player', detail: { input: ticker ? 'ticker' : 'words' },
    summary: ticker && hasText(form.choice?.symbol) ? summaryWithLabelOf(openedTickerLineOf, form.choice) : OPENED_WORDS_LINE,
  });
  return inOrder({ base, before: null, after: form }, [opened, choiceEntryOf, endEntryOf]);
}

const READ_LINES = Object.freeze({ idea: () => READ_IDEA_LINE, direction: () => READ_DIRECTION_LINE, none: () => NOT_RESEARCHED });

/**
 * recordRead: read_ran, then stock_chosen (one company read from the words), then form_ended (nothing to research).
 * `session` is the session the transaction read (its form is the form before), `after` the form it writes (formReadOf);
 * `attempt` the step's start time.
 * A read that failed or made no call (session 2, ruling 1 of 17 Dec 2026) is told apart by the form's own route block
 * (`after.route.failed`, formRoute.js: no_call, the turn's reason, unparseable_output or route_threw): it is written by
 * code, keeps the route the form took (always an idea), carries the reason in `failed`, and takes READ_FAILED_LINE in
 * place of the route's line. A read that ran is unchanged, its `failed` null.
 */
export function readEventsOf({ userId, session, after, stepId, attempt, at, turn = null, elapsedMs = null }) {
  const route = after?.route?.kind;
  if (!Object.hasOwn(READ_LINES, route) && route !== 'one_company') throw new TypeError('readEventsOf needs the read\'s route');
  const base = baseOf({ userId, session, stepId, attempt, at });
  const before = formBeforeOf(session, 'readEventsOf');
  const failed = hasText(after.route.failed) ? after.route.failed : null;
  const summary = failed !== null ? READ_FAILED_LINE : route === 'one_company' ? summaryWithLabelOf(readOneCompanyLineOf, after.choice) : READ_LINES[route]();
  const read = (c, rank) => entryOf({
    ...base, kind: 'read_ran', rank, by: failed !== null ? 'code' : 'research', detail: { route, failed }, summary,
    run: runOf({ kind: 'read', turn, elapsedMs, stepNumber: after.stepsUsed ?? 0 }),
  });
  return inOrder({ base, before, after }, [read, choiceEntryOf, endEntryOf]);
}

const STEP_LINES = Object.freeze({
  find: () => STEP_FIND_LINE, area: () => STEP_AREA_LINE, link: () => STEP_LINK_LINE,
  fill: (c) => summaryWithLabelOf(stepFillLineOf, c), retry: (c) => summaryWithLabelOf(stepRetryLineOf, c),
});

/**
 * recordStep: stock_chosen first when this step lands the player's choice (the first pass-2 step: the player chose as
 * the step began, store.js beginStep, so the choice comes before the step it started — section 3.5, "in the order it
 * happened"; review EVR-B1), then step_ran, then form_ended. `session` is the session the transaction read, `after` the
 * form it writes; `checked` is checkFormTurn's answer (its internal `removedSentences` and `linkChecks`); `query` the
 * step's search query.
 */
export function stepEventsOf({
  userId, session, after, kind, stepId, attempt, at, turn = null, retrieval = null, universe = null, elapsedMs = null, query = null, checked,
}) {
  if (!Object.hasOwn(STEP_LINES, kind)) throw new TypeError(`stepEventsOf: no step kind ${kind}`);
  if (!after || typeof after !== 'object') throw new TypeError('stepEventsOf needs the form recordStep writes');
  const base = baseOf({ userId, session, stepId, attempt, at });
  const before = formBeforeOf(session, 'stepEventsOf');
  const step = (c, rank) => entryOf({
    ...base, kind: 'step_ran', rank, by: 'research',
    detail: { kind, searched: (retrieval?.calls ?? 0) > 0, failed: null, blocked: hasText(after.blocked) ? after.blocked : null },
    summary: STEP_LINES[kind](after.choice),
    run: runOf({ kind, universe, turn, retrieval, elapsedMs, stepNumber: after.stepsUsed }),
    removed: removedOf(checked?.removedSentences), work: workOf({ query, links: checked?.linkChecks }),
  });
  return inOrder({ base, before, after }, [choiceEntryOf, step, endEntryOf]);
}

/**
 * failStep: step_ran with the reason it failed, then form_ended when the failure ended the form (failed out, or its
 * searches spent). A failed step keeps no choice (failStep lands it on the stored form), so it writes no stock_chosen.
 * `after` is the form failStep writes, or null when it writes none (a lost read with no cost to keep): the form did not
 * change (review EVR-B3). `checked`, when the step failed after its checks (its save lost), carries what they took out
 * and the links they tested (review EVR-B10). It is best-effort, as failStep is: the entry shares the step's fate (the
 * founder's acceptance, section 3.3).
 */
export function failedStepEventsOf({
  userId, session, after = null, kind, stepId, attempt, at, reason, turn = null, retrieval = null, universe = null, elapsedMs = null, query = null,
  checked = null,
}) {
  if (!STEP_KINDS.includes(kind)) throw new TypeError(`failedStepEventsOf: no step kind ${kind}`);
  if (!hasText(reason)) throw new TypeError('failedStepEventsOf needs the reason the step failed');
  const base = baseOf({ userId, session, stepId, attempt, at });
  const before = formBeforeOf(session, 'failedStepEventsOf');
  const form = after && typeof after === 'object' ? after : before;
  const step = (c, rank) => entryOf({
    ...base, kind: 'step_ran', rank, by: 'research',
    detail: { kind, searched: (retrieval?.calls ?? 0) > 0, failed: reason, blocked: hasText(form.blocked) ? form.blocked : null },
    summary: STEP_FAILED_LINE,
    run: runOf({ kind, universe, turn, retrieval, elapsedMs, stepNumber: form.stepsUsed ?? 0 }),
    removed: removedOf(checked?.removedSentences), work: workOf({ query, links: checked?.linkChecks }),
  });
  return inOrder({ base, before, after: form }, [step, choiceEntryOf, endEntryOf]);
}

// ── a run's forms (plans from a direction, session 2) ───────────────────────

/**
 * openRunForms, a direction: forms_opened, by code, one entry on each form's own session (the founder's answer 10 of 22
 * Dec 2026): how many plans the direction opened and how many the month left out, with this form's place and its stock.
 * No stock_chosen is written for these forms: nobody tapped, and this entry carries the stock. `session` is the form's
 * session as the fan-out writes it (its choice made); `index` its place among the companies found, from 0. `summary` is
 * the run's own fixed line for the counts, handed by the writer (directionPlans/lines.js formsOpenedLineOf: the run's
 * lines live in the run's one lines file, and this module imports none of them).
 */
export function formsOpenedEventOf({ userId, session, at, index, found, opened, leftOut, summary }) {
  const symbol = session?.form?.choice?.symbol;
  if (!hasText(symbol)) throw new TypeError('formsOpenedEventOf needs the form with its chosen stock');
  const base = baseOf({ userId, session, at });
  return entryOf({ ...base, kind: 'forms_opened', rank: 0, by: 'code', detail: { index, found, opened, leftOut, symbol }, summary });
}

/**
 * openRunForms, an idea a run moves: the agent chooses with no tap, so "You went with the research's first candidate"
 * would be untrue. The entry is the research's own and reads "The research chose {label}, the first company it found."
 * (answer 10). `session` is the run's first session as the fan-out writes it, its choice the agent's. `lineOf` is the
 * run's own line for a label, handed by the writer (directionPlans/lines.js researchChoseLineOf); like every line with
 * a label, it takes the symbol in the label's place past SUMMARY_MAX.
 */
export function researchChoiceEventOf({ userId, session, at, lineOf }) {
  const choice = session?.form?.choice;
  if (!hasText(choice?.symbol) || choice.by !== 'agent') throw new TypeError('researchChoiceEventOf needs the form with the agent\'s choice');
  if (typeof lineOf !== 'function') throw new TypeError('researchChoiceEventOf needs the line for the choice');
  const base = baseOf({ userId, session, at });
  return entryOf({
    ...base, kind: 'stock_chosen', rank: 0, by: 'research', detail: { symbol: choice.symbol, by: 'agent', fromContext: false },
    summary: summaryWithLabelOf(lineOf, choice),
  });
}

/**
 * The plan's own identity: its id is the form session's id, its owner the signed-in player. The owner check is the
 * writer's: savePlan and stopPlan run ideaPlans/store.js isOwnedPlan on the plan they read before they build an entry.
 * It is not called here because store.js is where session 2 calls this module from, and the two would import each
 * other (review EVR-B9); this check only ties the entry's player to the plan's.
 */
function planBaseOf({ userId, plan, at }) {
  if (!hasText(userId) || plan?.userId !== userId) throw new TypeError('a plan event\'s plan is the signed-in player\'s own');
  if (!isHostId(plan.planId)) throw new TypeError('a plan event needs the plan\'s id');
  return { userId, sessionId: plan.planId, researchWorkId: hasText(plan.source?.researchWorkId) ? plan.source.researchWorkId : null, stepId: null, attempt: null, at };
}

/**
 * savePlan, on the path that creates the plan: plan_followed, its line the plan's own first story line (called, with the
 * plan's own start day, so a check day that had passed by then is left out here too). Like every line with a label, it
 * takes the symbol in the label's place past SUMMARY_MAX.
 */
export function planFollowedEventOf({ userId, plan, at }) {
  const base = planBaseOf({ userId, plan, at });
  const startDay = etDateOf(plan.createdAt);
  if (!hasText(planDateWordsOf(plan.nextCheck?.date, startDay))) throw new TypeError('a followed plan has its next check date');
  const nextCheckWords = startedCheckWordsOf(plan.nextCheck.date, startDay);
  const summary = summaryWithLabelOf(({ label }) => startedLineOf({ label, nextCheckWords }), plan.choice);
  return entryOf({ ...base, kind: 'plan_followed', rank: 0, by: 'player', detail: { planId: plan.planId }, summary });
}

/** stopPlan, on the path that stops the plan: plan_stopped, its line the plan's own stop line (called). */
export function planStoppedEventOf({ userId, plan, at }) {
  const base = planBaseOf({ userId, plan, at });
  return entryOf({ ...base, kind: 'plan_stopped', rank: 0, by: 'player', detail: { planId: plan.planId }, summary: summaryWithLabelOf(stoppedLineOf, plan.choice) });
}

// ── the check on a followed plan (beta task 3.2, session 2) ─────────────────

/**
 * The nightly check's one transaction (planChecks/store.js; the plan thread's ruling 17 of 22 Dec 2026): check_ran, then
 * known_entry_added when the check added an entry to "what we know". Both are made by `monitor`. The step id is the
 * check's own id and the attempt the night's close, so a check run twice builds the same entry ids, and the read before
 * the create writes each once. `woke`: the check's wake reasons, joined ("check_date+unusual_move"). `outcome`: one of the
 * check's five results. `knownAdded`: `{ symbol, kind: 'fact'|'peer' }`, or null. `lines`: the check's two fixed lines,
 * handed by the writer (planChecks/lines.js CHECK_RAN_LINE and KNOWN_ENTRY_ADDED_LINE: the check's lines live in the
 * check's one lines file, and this module imports none of them). The owner check is the writer's, as for every plan event.
 */
export function checkEventsOf({ userId, plan, at, checkId, nightCloseIso, woke, outcome, knownAdded = null, lines }) {
  const base = { ...planBaseOf({ userId, plan, at }), stepId: checkId, attempt: nightCloseIso };
  const ran = entryOf({ ...base, kind: 'check_ran', rank: 0, by: 'monitor', detail: { woke, outcome, checkId }, summary: lines?.checkRan });
  if (knownAdded === null) return [ran];
  const added = entryOf({ ...base, kind: 'known_entry_added', rank: 1, by: 'monitor', detail: { symbol: knownAdded.symbol, known: knownAdded.kind }, summary: lines?.knownEntryAdded });
  return [ran, added];
}

// ── the player's answers to an update (beta task 3.3, the update panel) ─────

/**
 * What an answer's entry takes from the update it answers: the plan's identity, the update as the step (its id) and the
 * update's own time as the attempt (an update is created once and never changed, so its time never moves), and the two
 * facts both kinds carry: the update's result, and what woke its check, joined as `check_ran` joins it. The owner check
 * is the writer's, as for every plan event: it reads the update as the player's own, and of this plan, before it builds.
 */
function updateBaseOf({ userId, plan, at, update }) {
  if (update === null || typeof update !== 'object' || update.planId !== plan?.planId || update.userId !== userId) throw new TypeError('an answer\'s update is the signed-in player\'s own, and of this plan');
  const woke = Array.isArray(update.wokenBy) ? update.wokenBy.filter(hasText).join(',') : '';
  return { base: { ...planBaseOf({ userId, plan, at }), stepId: update.updateId, attempt: update.at }, facts: { updateId: update.updateId, outcome: update.result, woke } };
}

/**
 * The player's mark on an update (the plan thread's ruling of 24 Dec 2026, answers 4 and 5): player_marked, by the
 * player. ONCE FOR AN UPDATE: its id is made of the plan, the kind, the update and the update's time, and never of the
 * mark, so a second mark, the same or the other, builds the same id and the read before the create leaves the first as
 * it is. `mark`: 'useful' or 'not_useful'. `summary`: the panel's own fixed line for that mark, handed by the writer
 * (planUpdates/lines.js: the panel's lines live in the panel's one lines file, and this module imports none of them).
 */
export function updateMarkedEventOf({ userId, plan, at, update, mark, summary }) {
  const { base, facts } = updateBaseOf({ userId, plan, at, update });
  return entryOf({ ...base, kind: 'player_marked', rank: 0, by: 'player', detail: { updateId: facts.updateId, mark, outcome: facts.outcome, woke: facts.woke }, summary });
}

/**
 * The player's answer to an update (answer 4): update_answered, by the player. `answer`: 'keep', 'check_again' or
 * 'stop'. Each answer once for an update: the answer is part of the id (EVENT_ID_VARIANT_FIELD), so Keep and a later
 * Check again are two entries, and the same answer twice is one. `rank`: its place in its transaction (a Stop writes it
 * after `plan_stopped`, in stopPlan's one transaction). `summary`: the panel's own fixed line for that answer.
 */
export function updateAnsweredEventOf({ userId, plan, at, update, answer, rank = 0, summary }) {
  const { base, facts } = updateBaseOf({ userId, plan, at, update });
  return entryOf({ ...base, kind: 'update_answered', rank, by: 'player', detail: { updateId: facts.updateId, answer, outcome: facts.outcome, woke: facts.woke }, summary });
}

// ── what a player may read ──────────────────────────────────────────────────

/** A code or a field name as the form writes them ("timeout", "model_error_429", "wrongIf"): one word, never a sentence. */
const CODE = /^[A-Za-z][A-Za-z0-9_:.-]{0,63}$/;
const codeOrNull = (v) => (typeof v === 'string' && CODE.test(v) ? v : null);
/**
 * A known kind's detail as a player may read it: its shape's fields only (EVENT_DETAIL_SHAPES, or a reserved kind's), a
 * code field only when it reads as a code (review EVR-C1, C2). A kind this module does not know keeps its detail as
 * stored: the build prompt returns unknown kinds as they are (section 3.4).
 */
function detailViewOf(kind, detail) {
  if (!detail || typeof detail !== 'object' || Array.isArray(detail)) return null;
  const shape = Object.hasOwn(EVENT_DETAIL_SHAPES, kind) ? EVENT_DETAIL_SHAPES[kind] : Object.hasOwn(RESERVED_EVENT_KINDS, kind) ? RESERVED_EVENT_KINDS[kind] : null;
  if (!shape) return structuredClone(detail);
  const out = {};
  for (const [k, rule] of Object.entries(shape)) {
    if (Object.hasOwn(detail, k)) out[k] = rule === 'code_or_null' ? codeOrNull(detail[k]) : structuredClone(detail[k]);
  }
  return out;
}

/**
 * An entry as a player may read it (ruling Q-B; Phase 0 Q7): exactly kind, by, at, summary, detail, and `removed` as
 * reason codes only. Never run, work, seq, the schema, the entry's own ids (entryId, userId, sessionId, researchWorkId,
 * stepId) or any removed text, name or link. A plan kind's detail holds the plan's id, the player's own (Phase 0, as
 * accepted). Built from named fields, so a field a later stage adds is never returned by default, at the top or inside a
 * known kind's detail.
 */
export function playerViewOf(entry) {
  const code = (v) => (hasText(v) ? v : null);
  return {
    kind: code(entry?.kind),
    by: code(entry?.by),
    at: code(entry?.at),
    summary: typeof entry?.summary === 'string' ? entry.summary : null,
    detail: detailViewOf(entry?.kind, entry?.detail),
    removed: Array.isArray(entry?.removed) ? entry.removed.map((r) => ({ kind: codeOrNull(r?.kind), field: codeOrNull(r?.field), code: codeOrNull(r?.code) })) : null,
  };
}
