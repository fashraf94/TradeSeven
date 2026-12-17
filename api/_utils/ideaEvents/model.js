// api/_utils/ideaEvents/model.js
//
// THE EVENT RECORD (beta task 2.2, session 1; the founder's Phase 0 rulings Q-A to Q-H of 16 Dec 2026). One player's
// dated history of one idea: what happened to its research form and its plan, one entry per thing that happened. This
// module is the entry and its builders, and nothing else. It is pure: the caller hands in every time and every id, and
// nothing here reads a clock, a store, the network or a model. Session 2 writes what the builders return, each entry
// inside the transaction that already records the thing it records (the six writers: openOwnWords, recordRead,
// recordStep, failStep, savePlan, stopPlan); no route reaches this module yet.
//
// The entry, schema `fantasytrades.event/1`, at ideaEvents/{entryId}, one document per entry (Phase 0 Q4):
//   identity      schema; entryId, DERIVED from (sessionId, kind, stepId, attempt) — never minted, so a retried
//                 transaction rebuilds the same id and a read before the create writes it once (Q5); userId, the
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
//                 as reason codes only.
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
import { etDateOf } from '../sharedResearch/session.js';
import { isHostId } from '../researchRecords/model.js';
import { startedLineOf, stoppedLineOf, planDateWordsOf } from '../ideaPlans/words.js';
import {
  FORM_FIELDS, FORM_WORDS_VERSION, FORM_READ_WORDS_VERSION, FORM_AREA_WORDS_VERSION,
} from '../../../src/constants/sharedResearch.js';
import {
  SUMMARY_MAX, OPENED_WORDS_LINE, openedTickerLineOf, READ_IDEA_LINE, READ_DIRECTION_LINE, readOneCompanyLineOf,
  STEP_FIND_LINE, STEP_AREA_LINE, STEP_LINK_LINE, stepFillLineOf, stepRetryLineOf, STEP_FAILED_LINE, chosenByPlayerLineOf,
  chosenFromContextLineOf, chosenFirstCandidateLineOf, chosenByTickerLineOf, chosenBySentenceLineOf, endedCompleteLineOf,
  endedIncompleteLineOf, ENDED_NOTHING_RESEARCHED_LINE, ENDED_STEPS_FAILED_LINE, ENDED_SEARCHES_SPENT_LINE,
} from './words.js';

export const EVENT_SCHEMA_ID = 'fantasytrades.event/1';
export const IDEA_EVENTS_COLLECTION = 'ideaEvents';
/** The kinds this task writes. */
export const EVENT_KINDS = Object.freeze(['form_opened', 'read_ran', 'step_ran', 'stock_chosen', 'form_ended', 'plan_followed', 'plan_stopped']);
/** Who made it happen: the player, the research (a model call) or code. */
export const EVENT_BY = Object.freeze(['player', 'research', 'code']);
/** Named for later stages, never written in this task. */
export const RESERVED_EVENT_BY = Object.freeze(['archetype', 'monitor']);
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
/**
 * Each kind's `detail`: its fields, exactly, and what each may hold — a list of the values allowed, or 'text' (a
 * non-empty string), 'id' (a document id, researchRecords isHostId), 'boolean', 'code_or_null' (a non-empty string or
 * null), 'form_fields' (a list of the form's field names, FORM_FIELDS).
 */
export const EVENT_DETAIL_SHAPES = deepFreeze({
  form_opened: { input: ['words', 'ticker'] },
  read_ran: { route: ['idea', 'direction', 'one_company', 'none'] },
  step_ran: { kind: [...STEP_KINDS], searched: 'boolean', failed: 'code_or_null', blocked: 'code_or_null' },
  stock_chosen: { symbol: 'text', by: ['player', 'agent', 'ticker', 'sentence'], fromContext: 'boolean' },
  form_ended: { end: ['complete', 'incomplete', 'stopped'], reason: [null, 'not_researchable', 'steps_failed', 'searches_spent'], open: 'form_fields' },
  plan_followed: { planId: 'id' },
  plan_stopped: { planId: 'id' },
});
/** The nightly check's five results (build prompt section 3.2). */
const CHECK_OUTCOMES = Object.freeze(['quiet', 'read_through', 'strained', 'wrong_if', 'data_gap']);
/**
 * The kinds a later stage writes (ruling Q-H; build prompt section 3.2): reserved here by name, with their `detail`
 * shapes, so they find their place ready. Their words are that stage's: no line exists for them here, and no entry of
 * these kinds can be built in this task (entryOf refuses them).
 *   check_ran          what woke the check, its result, and the id of the check's saved inputs and result (so a second
 *                      reader can replay it)
 *   update_shown       the update shown
 *   player_marked      the update, the player's mark, and the update's result and what woke its check; the prompt
 *                      version is a run tag (internal), so it goes under `run`, never in `detail`
 *   known_entry_added  the stock, and whether a fact or a peer was added
 *   mark_earned        the mark
 */
export const RESERVED_EVENT_KINDS = deepFreeze({
  check_ran: { woke: 'text', outcome: [...CHECK_OUTCOMES], checkId: 'id' },
  update_shown: { updateId: 'id' },
  player_marked: { updateId: 'id', mark: ['useful', 'not_useful'], outcome: [...CHECK_OUTCOMES], woke: 'text' },
  known_entry_added: { symbol: 'text', known: ['fact', 'peer'] },
  mark_earned: { mark: 'text' },
});
/** The ten variants the Phase 0 drafts were written for: by kind, the detail field that tells them apart (if any). */
export const RESERVED_VARIANT_FIELD = Object.freeze({ check_ran: 'outcome', update_shown: null, player_marked: 'mark', known_entry_added: null, mark_earned: null });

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
    return false;
  });
}

/**
 * The entry's id: a SHA-256 of what makes it one. `attempt` tells two runs of one step apart (lastStep.startedAt: a
 * failed step id may run again, store.js stepAdmissionOf); null where a thing happens once (a form opens once; a plan is
 * followed once and stopped once, ideaPlans/store.js).
 */
export const eventIdOf = ({ sessionId, kind, stepId = null, attempt = null }) => sha256Hex(JSON.stringify([EVENT_SCHEMA_ID, sessionId, kind, stepId, attempt]));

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
function removedOf(list) {
  return (Array.isArray(list) ? list : []).map((r) => {
    const base = { kind: hasText(r?.kind) ? r.kind : null, field: hasText(r?.field) ? r.field : null, code: hasText(r?.code) ? r.code : null };
    if (r?.kind === 'name') return { ...base, name: typeof r.name === 'string' ? r.name : null };
    if (r?.kind === 'finding') return { ...base, url: hasText(r.url) ? r.url : null };
    return { ...base, text: typeof r?.text === 'string' ? r.text : null };
  });
}
/** What a step did (section 3.1): its search queries, and each candidate link it checked (checkFormTurn's `linkChecks`). */
function workOf({ query = null, links = [] }) {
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
  if (!EVENT_BY.includes(by)) throw new TypeError(`entryOf: no maker ${by}`);
  if (!detailFits(EVENT_DETAIL_SHAPES[kind], detail)) throw new TypeError(`entryOf: the detail does not fit ${kind}`);
  if (!hasText(summary) || summary.length > SUMMARY_MAX) throw new TypeError(`entryOf: a summary is 1 to ${SUMMARY_MAX} characters`);
  const model = kind === 'read_ran' || kind === 'step_ran';
  if (model !== (run !== null)) throw new TypeError(`entryOf: run tags go on read_ran and step_ran entries only, and always there`);
  if ((kind === 'step_ran') !== Array.isArray(removed) || (kind === 'step_ran') !== (work !== null)) throw new TypeError('entryOf: removed and work go on step_ran entries only, and always there');
  return {
    schema: EVENT_SCHEMA_ID,
    entryId: eventIdOf({ sessionId, kind, stepId, attempt }),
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

/** The entries a form change makes, after the entry of the thing that changed it: stock_chosen, then form_ended. */
function changeEntriesOf({ base, before, after, firstRank }) {
  const out = [];
  let rank = firstRank;
  const choice = after?.choice;
  if (!before?.choice && hasText(choice?.symbol)) {
    out.push(entryOf({
      ...base, kind: 'stock_chosen', rank: rank++, by: CHOICE_BY[choice.by],
      detail: { symbol: choice.symbol, by: choice.by, fromContext: choice.fromContext === true },
      summary: summaryWithLabelOf(chosenLineOf(choice), choice),
    }));
  }
  const ended = formEndOf(before, after);
  if (ended) {
    const open = FORM_FIELDS.filter((k) => after.fields?.[k]?.state !== 'filled');
    const summary = ended.end === 'complete' ? summaryWithLabelOf(endedCompleteLineOf, after.choice)
      : ended.reason === 'not_researchable' ? ENDED_NOTHING_RESEARCHED_LINE
        : ended.reason === 'searches_spent' ? ENDED_SEARCHES_SPENT_LINE
          : ended.reason === 'steps_failed' ? ENDED_STEPS_FAILED_LINE
            : summaryWithLabelOf(endedIncompleteLineOf, after.choice);
    out.push(entryOf({ ...base, kind: 'form_ended', rank: rank++, by: 'code', detail: { end: ended.end, reason: ended.reason, open }, summary }));
  }
  return out;
}

/** The identity every entry of one form shares, from the owner-checked session (never a body). */
function baseOf({ userId, session, stepId = null, attempt = null, at }) {
  if (!hasText(userId)) throw new TypeError('an event needs the signed-in player\'s id');
  if (!session || session.userId !== userId) throw new TypeError('an event\'s session is the signed-in player\'s own');
  return { userId, sessionId: session.sessionId, researchWorkId: hasText(session.researchWorkId) ? session.researchWorkId : null, stepId, attempt, at };
}

// ── the six writers' entries, in their order ─────────────────────────────────

/** openOwnWords, a form only: form_opened, then stock_chosen when the form opens on a ticker. */
export function openedEventsOf({ userId, session, at }) {
  const form = session?.form;
  if (!form || typeof form !== 'object') throw new TypeError('openedEventsOf needs a form session');
  const base = baseOf({ userId, session, at });
  const ticker = form.input?.read === 'ticker';
  const opened = entryOf({
    ...base, kind: 'form_opened', rank: 0, by: 'player', detail: { input: ticker ? 'ticker' : 'words' },
    summary: ticker && hasText(form.choice?.symbol) ? summaryWithLabelOf(openedTickerLineOf, form.choice) : OPENED_WORDS_LINE,
  });
  return [opened, ...changeEntriesOf({ base, before: null, after: form, firstRank: 1 })];
}

const READ_LINES = Object.freeze({ idea: () => READ_IDEA_LINE, direction: () => READ_DIRECTION_LINE, none: () => NOT_RESEARCHED });

/**
 * recordRead: read_ran, then stock_chosen (one company read from the words), then form_ended (nothing to research).
 * `before` is the form the transaction read, `after` the form it writes (formReadOf); `attempt` the step's start time.
 */
export function readEventsOf({ userId, session, before, after, stepId, attempt, at, turn = null, elapsedMs = null }) {
  const route = after?.route?.kind;
  if (!Object.hasOwn(READ_LINES, route) && route !== 'one_company') throw new TypeError('readEventsOf needs the read\'s route');
  const base = baseOf({ userId, session, stepId, attempt, at });
  const summary = route === 'one_company' ? summaryWithLabelOf(readOneCompanyLineOf, after.choice) : READ_LINES[route]();
  const read = entryOf({
    ...base, kind: 'read_ran', rank: 0, by: 'research', detail: { route }, summary,
    run: runOf({ kind: 'read', turn, elapsedMs, stepNumber: after.stepsUsed ?? 0 }),
  });
  return [read, ...changeEntriesOf({ base, before, after, firstRank: 1 })];
}

const STEP_LINES = Object.freeze({
  find: () => STEP_FIND_LINE, area: () => STEP_AREA_LINE, link: () => STEP_LINK_LINE,
  fill: (c) => summaryWithLabelOf(stepFillLineOf, c), retry: (c) => summaryWithLabelOf(stepRetryLineOf, c),
});

/**
 * recordStep: step_ran, then stock_chosen (the first pass-2 step lands the player's choice), then form_ended. `checked`
 * is checkFormTurn's answer (its internal `removedSentences` and `linkChecks`); `query` the step's search query.
 */
export function stepEventsOf({
  userId, session, before, after, kind, stepId, attempt, at, turn = null, retrieval = null, universe = null, elapsedMs = null, query = null, checked,
}) {
  if (!Object.hasOwn(STEP_LINES, kind)) throw new TypeError(`stepEventsOf: no step kind ${kind}`);
  const base = baseOf({ userId, session, stepId, attempt, at });
  const step = entryOf({
    ...base, kind: 'step_ran', rank: 0, by: 'research',
    detail: { kind, searched: (retrieval?.calls ?? 0) > 0, failed: null, blocked: hasText(after?.blocked) ? after.blocked : null },
    summary: STEP_LINES[kind](after?.choice),
    run: runOf({ kind, universe, turn, retrieval, elapsedMs, stepNumber: after.stepsUsed }),
    removed: removedOf(checked?.removedSentences), work: workOf({ query, links: checked?.linkChecks }),
  });
  return [step, ...changeEntriesOf({ base, before, after, firstRank: 1 })];
}

/**
 * failStep: step_ran with the reason it failed, then form_ended when the failure ended the form (failed out, or its
 * searches spent). A failed step keeps no choice (failStep lands it on the stored form), so it writes no stock_chosen.
 * It is best-effort, as failStep is: the entry shares the step's fate (the founder's acceptance, section 3.3).
 */
export function failedStepEventsOf({
  userId, session, before, after, kind, stepId, attempt, at, reason, turn = null, retrieval = null, universe = null, elapsedMs = null, query = null,
}) {
  if (!STEP_KINDS.includes(kind)) throw new TypeError(`failedStepEventsOf: no step kind ${kind}`);
  if (!hasText(reason)) throw new TypeError('failedStepEventsOf needs the reason the step failed');
  if (!after || typeof after !== 'object') throw new TypeError('failedStepEventsOf needs the form failStep writes');
  const base = baseOf({ userId, session, stepId, attempt, at });
  const step = entryOf({
    ...base, kind: 'step_ran', rank: 0, by: 'research',
    detail: { kind, searched: (retrieval?.calls ?? 0) > 0, failed: reason, blocked: hasText(after?.blocked) ? after.blocked : null },
    summary: STEP_FAILED_LINE,
    run: runOf({ kind, universe, turn, retrieval, elapsedMs, stepNumber: after.stepsUsed }),
    removed: [], work: workOf({ query }),
  });
  return [step, ...changeEntriesOf({ base, before, after, firstRank: 1 })];
}

/** The plan's own identity: its id is the form session's id, its owner the signed-in player. */
function planBaseOf({ userId, plan, at }) {
  if (!hasText(userId) || plan?.userId !== userId) throw new TypeError('a plan event\'s plan is the signed-in player\'s own');
  if (!isHostId(plan.planId)) throw new TypeError('a plan event needs the plan\'s id');
  return { userId, sessionId: plan.planId, researchWorkId: hasText(plan.source?.researchWorkId) ? plan.source.researchWorkId : null, stepId: null, attempt: null, at };
}

/**
 * savePlan, on the path that creates the plan: plan_followed, its line the plan's own first story line (called, with the
 * plan's own start day). Like every line with a label, it takes the symbol in the label's place past SUMMARY_MAX.
 */
export function planFollowedEventOf({ userId, plan, at }) {
  const base = planBaseOf({ userId, plan, at });
  const nextCheckWords = planDateWordsOf(plan.nextCheck?.date, etDateOf(plan.createdAt));
  if (!hasText(nextCheckWords)) throw new TypeError('a followed plan has its next check date');
  const summary = summaryWithLabelOf(({ label }) => startedLineOf({ label, nextCheckWords }), plan.choice);
  return entryOf({ ...base, kind: 'plan_followed', rank: 0, by: 'player', detail: { planId: plan.planId }, summary });
}

/** stopPlan, on the path that stops the plan: plan_stopped, its line the plan's own stop line (called). */
export function planStoppedEventOf({ userId, plan, at }) {
  const base = planBaseOf({ userId, plan, at });
  return entryOf({ ...base, kind: 'plan_stopped', rank: 0, by: 'player', detail: { planId: plan.planId }, summary: summaryWithLabelOf(stoppedLineOf, plan.choice) });
}

// ── what a player may read ──────────────────────────────────────────────────

/**
 * An entry as a player may read it (ruling Q-B; Phase 0 Q7): exactly kind, by, at, summary, detail, and `removed` as
 * reason codes only. Never run, work, seq, the ids, the schema or any removed text, name or link. Built from named fields,
 * so a field a later stage adds is never returned by default. An entry of a kind this module does not know is read the
 * same way.
 */
export function playerViewOf(entry) {
  const code = (v) => (hasText(v) ? v : null);
  return {
    kind: code(entry?.kind),
    by: code(entry?.by),
    at: code(entry?.at),
    summary: typeof entry?.summary === 'string' ? entry.summary : null,
    detail: entry?.detail && typeof entry.detail === 'object' ? structuredClone(entry.detail) : null,
    removed: Array.isArray(entry?.removed) ? entry.removed.map((r) => ({ kind: code(r?.kind), field: code(r?.field), code: code(r?.code) })) : null,
  };
}
