// scripts/experiments/plan-check-sitting/sitting.mjs
//
// Beta task 3.2, session 3 (the plan thread's go of 23 Dec 2026, section 3): THE GATE B SITTING, as a library.
// run.mjs is the paid sitting's entry and dry-run.mjs the free one; both walk the one path here.
//
// What it does with the exam owner's pack, in this order:
//   1  refuses the file unless its byte count and its SHA-256 are the two pinned for it below (PACKS); reads `cases` and no
//      other top-level field (the file's `note` is never read);
//   2  loads every case BEFORE any paid call: the fields the check cannot run without, the type of every field that
//      states something, and one free run of the check itself with a step that calls nothing. One line a case: its
//      id, and `ok` or the name of the field that was refused. One refused case and nothing is spent;
//   3  runs every case in each pass on api/_utils/planChecks/replay.js's own runCase, with a real model turn handed
//      in (sharedResearch/modelTurn.js runTurn). How a case is read is replay.js's alone: nothing here reads a case's
//      field for the check;
//   4  holds a hard cap in dollars, counted from each call's reported usage: a call that could pass it is not started
//      and the sitting stops there. A part of a call whose usage is not known is counted at the most it could cost;
//   5  records each case and pass (replay.js lineOfCase, the case shape's section h, and whether the model's
//      sentence was kept or replaced and why), and counts them for a page that holds numbers and code's own words only.
//
// NOT HERE, by design: no database, no ledger, no vendor read, no search (a step that asks for one is answered from
// what the case hands in, which for a pack's case is nothing), no request to the live site. The one thing that leaves
// this machine is the model turn. Pure but for that turn: no clock but the one handed in, no file, no environment.
//
// The builder never opens the pack. Only the process that runs run.mjs reads it.

import { createHash } from 'node:crypto';
import { MODEL_PRICES_PER_MTOK } from '../../../api/_utils/modelPriceTable.js';
import { MODELS } from '../../../api/_utils/sharedResearch/modelTurn.js';
import { attemptsOf } from '../../../api/_utils/sharedResearch/formSpend.js';
import { CHECK_RESULTS, CHECK_STEPS, PLAN_CHECK_RULE_VERSION, PLAN_HEALTH_STATES, TAIL_DROPPED, WAKE_REASONS, hasText, isIsoDay, isObject } from '../../../api/_utils/planChecks/model.js';
import { INVISIBLE_CHARACTER, PROMPT_VERSIONS, REPORT_LINE_IS_CODES, STEP_TWO_VERDICTS } from '../../../api/_utils/planChecks/paid.js';
import { PLAN_CHECK_WORDS_VERSION } from '../../../api/_utils/planChecks/lines.js';
import { cannedPaidStepOf, inputsOfCase, lineOfCase, runCase } from '../../../api/_utils/planChecks/replay.js';
import { checkRequestOverOf, checkReservationOf, stepAnswerOf, tooLargeAnswerOf } from '../../../api/_utils/planChecks/spend.js';

// ── what is pinned ─────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The exam owner's sealed packs, by the name of their file: how each is known, before anything in it is read. The
 * runner reads a pack from where it lies outside the repository; it is never copied into it. `reachAModel` is the
 * owner's own count of the cases that ask for a paid step; the other `cases - reachAModel` are decided by code alone.
 * A run is of ONE pack: the one its command line names, by its file's name (packNamedOf). A new pack is one entry here.
 */
export const PACKS = Object.freeze({
  'cases.check-1.json': Object.freeze({
    file: 'cases.check-1.json', sha256: '209179936041e8bda19ddf40a73f302981b4c67f0978b64d6bb3fc23f1eee3e2', bytes: 178_027, cases: 40, reachAModel: 25,
  }),
  'cases.check-words-1.json': Object.freeze({
    file: 'cases.check-words-1.json', sha256: '8c65c09786ae52360b347a15cd7de6d9e4d843770d0d33a1698cfd15ce13d226', bytes: 73_213, cases: 20, reachAModel: 20,
  }),
});
/** The pack a file's name stands for, or null when it is no name in the table. */
export const packNamedOf = (name) => (typeof name === 'string' && Object.hasOwn(PACKS, name) ? PACKS[name] : null);

/** The three passes, in order. `kind` is the model adapter's own word for the model (modelTurn.js MODELS). */
export const PASSES = Object.freeze([
  Object.freeze({ name: 'sonnet-1', model: 'claude-sonnet-5-5', kind: 'step', pass: 1 }),
  Object.freeze({ name: 'sonnet-2', model: 'claude-sonnet-5-5', kind: 'step', pass: 2 }),
  Object.freeze({ name: 'haiku-1', model: 'claude-haiku-5-5', kind: 'frame', pass: 1 }),
]);

/** The whole sitting's hard cap, in dollars. No argument and no variable raises it. */
export const CAP_USD = 5;
/** One model turn's time limit: the nightly job's own (planChecks/run.js STEP_TIMEOUT_MS; sitting.test.js holds them equal). */
export const SITTING_STEP_TIMEOUT_MS = 40_000;

/**
 * The cheaper model's price, the runner's own: the ledger's table (api/_utils/modelPriceTable.js) has no row for it
 * and none is added. USD per million tokens, for prompts up to 100,000 tokens (a step's request is far below that:
 * pricesRefusalOf checks it). From the vendor's published list, read on the day below.
 */
export const HAIKU_PRICE = Object.freeze({
  inputPerMTok: 0.1,
  outputPerMTok: 0.5,
  upToPromptTokens: 100_000,
  source: 'https://platform.claude.com/docs/en/about-claude/pricing',
  readOn: '2026-12-24',
});
/** What a call is priced at: the form's model at the ledger's own row, the cheaper model at the row above. */
export const SITTING_PRICES = Object.freeze({
  'claude-sonnet-5-5': MODEL_PRICES_PER_MTOK['claude-sonnet-5-5'],
  'claude-haiku-5-5': HAIKU_PRICE,
});

/** The check's build, as the committed page names it. */
export const BUILD = Object.freeze({ rule: PLAN_CHECK_RULE_VERSION, words: PLAN_CHECK_WORDS_VERSION, prompts: PROMPT_VERSIONS });

const MICRO = 1_000_000;
const sha256Of = (bytes) => createHash('sha256').update(bytes).digest('hex');
const bump = (o, k, by = 1) => { o[k] = (o[k] ?? 0) + by; };

// ── 1. the pack ────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The pack's cases, from the file's bytes: refused unless the byte count and the SHA-256 are the two expected. Only
 * `cases` is read: the file's top-level `note`, and any other top-level field, is never looked at.
 * @param {Uint8Array} bytes  the file, whole
 * @returns {{ ok: true, cases: object[] } | { ok: false, refused: 'bytes'|'sha256'|'json'|'cases', found: object }}
 */
export function packOf(bytes, expected) {
  if (!(bytes instanceof Uint8Array)) return { ok: false, refused: 'bytes', found: { bytes: null } };
  if (bytes.length !== expected.bytes) return { ok: false, refused: 'bytes', found: { bytes: bytes.length } };
  const hash = sha256Of(bytes);
  if (hash !== expected.sha256) return { ok: false, refused: 'sha256', found: { bytes: bytes.length, sha256: hash } };
  let doc;
  try { doc = JSON.parse(Buffer.from(bytes).toString('utf8')); } catch { return { ok: false, refused: 'json', found: {} }; }
  if (!isObject(doc) || !Array.isArray(doc.cases) || doc.cases.length !== expected.cases) {
    return { ok: false, refused: 'cases', found: { cases: Array.isArray(doc?.cases) ? doc.cases.length : null } };
  }
  return { ok: true, cases: doc.cases };
}

// ── 2. the load ────────────────────────────────────────────────────────────────────────────────────────────────────

// "Not stated": a field left out, `null`, or the empty text, whatever the field's type. replay.js and the check read
// all three without a throw, and a pack may leave a field unstated on purpose (a price that is missing, a level that
// cannot be set, a first check). Such a field is never refused. What is refused is a field that states something of
// the wrong type: a number where text belongs, a text that is no day, a word outside its list.
const gone = (v) => v === undefined || v === null;
const unstated = (v) => gone(v) || v === '';
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isCount = (v) => Number.isSafeInteger(v) && v >= 0;
const isInstant = (v) => typeof v === 'string' && Number.isFinite(Date.parse(v));
const textOrGone = (v) => unstated(v) || typeof v === 'string';
const numOrGone = (v) => unstated(v) || isNum(v);
const countOrGone = (v) => unstated(v) || isCount(v);
const boolOrGone = (v) => unstated(v) || typeof v === 'boolean';
const dayOrGone = (v) => unstated(v) || isIsoDay(v);
const wordOrGone = (v, words) => unstated(v) || words.includes(v);
const objectOrGone = (v) => unstated(v) || isObject(v);
/** A list of texts; an entry of it may itself be not stated. */
const listOfText = (v) => Array.isArray(v) && v.every((x) => unstated(x) || typeof x === 'string');
const textsOrGone = (v) => unstated(v) || listOfText(v);
/** A list that is not stated reads as an empty one. */
const listOf = (v) => (Array.isArray(v) ? v : []);
/** The first of `[name, holds]` that does not hold, by name; null when all do. */
const firstBad = (rows) => rows.find(([, holds]) => holds !== true)?.[0] ?? null;

const WRONG_IF_KINDS = Object.freeze(['price', 'date', 'figure', 'news']);
const BUDGET_WORDS = Object.freeze(['ok', 'used_up', 'paused']);

function wrongIfRefusalOf(w) {
  if (unstated(w)) return null;
  if (!isObject(w)) return 'plan.wrongIf';
  // a wrong-if with no `check` word is one that was not set (replay.js reads it so)
  if (unstated(w.check)) return firstBad([['plan.wrongIf.text', textOrGone(w.text)]]);
  if (!WRONG_IF_KINDS.includes(w.check)) return 'plan.wrongIf.check';
  const byKind = {
    // any of these may be unstated: a price test whose level cannot be set is a gap the check has its own answer for
    price: [
      ['plan.wrongIf.percent', numOrGone(w.percent)], ['plan.wrongIf.direction', wordOrGone(w.direction, ['falls', 'rises'])],
      ['plan.wrongIf.close', numOrGone(w.close)], ['plan.wrongIf.closeDate', dayOrGone(w.closeDate)], ['plan.wrongIf.level', numOrGone(w.level)],
    ],
    date: [['plan.wrongIf.date', dayOrGone(w.date)]],
    figure: [['plan.wrongIf.figure', textOrGone(w.figure)]],
    news: [],
  };
  return firstBad([['plan.wrongIf.text', textOrGone(w.text)], ...byKind[w.check]]);
}

/**
 * The seen reports of a last check, as one row for `firstBad`: the name of the first part that is refused, or the
 * list's own name, holding. A seen report is its id as text, or an object with at least its day: replay.js makes the
 * id from the object's symbol, period and day. In the object a symbol left out or `null` is the plan's own. The empty
 * text is NOT read that way (the id would start with no symbol, and a report already seen would count as new), so it
 * is refused here, by its name. A period is text, as a report's own is: one that is not a day reads as no period.
 */
function seenReportsRow(list) {
  const name = 'lastCheck.seenReports';
  if (unstated(list)) return [name, true];
  if (!Array.isArray(list)) return [name, false];
  for (let k = 0; k < list.length; k += 1) {
    const r = list[k];
    const at = `${name}[${k}]`;
    if (hasText(r)) continue;
    if (!isObject(r)) return [at, false];
    const bad = firstBad([[`${at}.date`, isIsoDay(r.date)], [`${at}.symbol`, gone(r.symbol) || hasText(r.symbol)], [`${at}.period`, textOrGone(r.period)]]);
    if (bad !== null) return [bad, false];
  }
  return [name, true];
}

function lastCheckRefusalOf(l) {
  if (unstated(l)) return null;
  if (!isObject(l)) return 'lastCheck';
  return firstBad([
    // a last check that states no night is read by the check as no last check at all
    ['lastCheck.night', dayOrGone(l.night)], ['lastCheck.checkId', textOrGone(l.checkId)],
    ['lastCheck.seenItemIds', textsOrGone(l.seenItemIds)],
    seenReportsRow(l.seenReports),
    ['lastCheck.seenMoves', textsOrGone(l.seenMoves)],
    ['lastCheck.closes', objectOrGone(l.closes)], ['lastCheck.priceTestedTo', dayOrGone(l.priceTestedTo)],
    ['lastCheck.dateReached', boolOrGone(l.dateReached)], ['lastCheck.rested', boolOrGone(l.rested)],
    ['lastCheck.gapRuns', objectOrGone(l.gapRuns)], ['lastCheck.movesSince', dayOrGone(l.movesSince)], ['lastCheck.moveSaid', dayOrGone(l.moveSaid)],
    ['lastCheck.priceStopped', unstated(l.priceStopped) || (isObject(l.priceStopped) && textOrGone(l.priceStopped.why) && dayOrGone(l.priceStopped.since))],
    ['lastCheck.unread', objectOrGone(l.unread)],
  ]);
}

function pricesRefusalOfCase(pr) {
  if (unstated(pr)) return null;
  if (!isObject(pr)) return 'prices';
  if (!objectOrGone(pr.start)) return 'prices.start';
  const st = isObject(pr.start) ? pr.start : {};
  const start = firstBad([
    ['prices.start.date', dayOrGone(st.date)], ['prices.start.close', numOrGone(st.close)],
    ['prices.start.fund', objectOrGone(st.fund)], ['prices.start.market', objectOrGone(st.market)],
  ]);
  if (start) return start;
  for (const key of ['sessions', 'splits', 'notTrusted']) if (!unstated(pr[key]) && !Array.isArray(pr[key])) return `prices.${key}`;
  for (const [k, s] of listOf(pr.sessions).entries()) {
    const at = `prices.sessions[${k}]`;
    if (!isObject(s)) return at;
    // a market day is its date; its close may be unstated (a day whose price is missing)
    const bad = firstBad([
      [`${at}.date`, isIsoDay(s.date)], [`${at}.close`, numOrGone(s.close)], [`${at}.move`, numOrGone(s.move)], [`${at}.unusual`, boolOrGone(s.unusual)],
      [`${at}.fund`, objectOrGone(s.fund)], [`${at}.market`, objectOrGone(s.market)],
    ]);
    if (bad) return bad;
  }
  for (const [k, s] of listOf(pr.splits).entries()) {
    const at = `prices.splits[${k}]`;
    if (!isObject(s)) return at;
    const bad = firstBad([[`${at}.date`, isIsoDay(s.date)], [`${at}.kind`, s.kind === 'exact' || s.kind === 'indicated'], [`${at}.ratio`, s.kind !== 'exact' || (isNum(s.ratio) && s.ratio > 0)]]);
    if (bad) return bad;
  }
  for (const [k, s] of listOf(pr.notTrusted).entries()) {
    const at = `prices.notTrusted[${k}]`;
    if (!isObject(s)) return at;
    const bad = firstBad([[`${at}.from`, isIsoDay(s.from)], [`${at}.to`, isIsoDay(s.to)], [`${at}.kind`, textOrGone(s.kind)]]);
    if (bad) return bad;
  }
  return null;
}

/**
 * The name of the first field of a case that is refused, or null. The rule, which is no stricter than replay.js's own
 * reading (the pack was checked against that reading, not against this function):
 *   - a field the check cannot run without must be there: `caseId`, `night`, `wokenBy`, `plan.symbol`,
 *     `plan.followedOn`; and so must what makes an entry of a list an entry: an item's `id`, `title`, `link` and
 *     `publishedAt`, a report's `symbol` and `date`, a session's `date`, a split's `date` and `kind` (and its `ratio`
 *     when exact), a not-trusted span's `from` and `to`, a peer's `symbol`, and the `date` of a seen report that is
 *     written as an object. An entry of `wokenBy` and of the seen reports must itself be there;
 *   - every other field is refused only when it STATES something of the wrong type: a number where text belongs, a
 *     text that is not a day where a day belongs, a word outside its list
 *     (docs/audits/20261223_PLAN_CHECK_GATE_B_CASE_SHAPE.md, section a);
 *   - a field left out, `null` or the empty text is "not stated", whatever its type, and is never refused. So is an
 *     entry of a list of texts (the symbols, an item's tags, the seen item ids, the seen moves). Two exceptions, each
 *     refused by its name because the empty text is not read as `null` is: `plan.peers` (the check cannot read it)
 *     and the `symbol` of a seen report written as an object (the report would count as new).
 * A field that is not stated is read as replay.js and the check read it. Nothing here changes how a case is read; the
 * load's free run of the check itself (loadOf) has the last word on a case this lets through.
 */
export function refusedFieldOf(c) {
  if (!isObject(c)) return 'case';
  const head = firstBad([
    ['caseId', hasText(c.caseId)], ['night', isIsoDay(c.night)],
    ['wokenBy', Array.isArray(c.wokenBy) && c.wokenBy.length > 0 && c.wokenBy.every((w) => WAKE_REASONS.includes(w))],
    ['plan', isObject(c.plan)],
  ]);
  if (head) return head;
  const p = c.plan;
  const health = isObject(p.health) ? p.health : {};
  const plan = firstBad([
    ['plan.symbol', hasText(p.symbol)], ['plan.name', textOrGone(p.name)], ['plan.followedOn', isIsoDay(p.followedOn)], ['plan.question', textOrGone(p.question)],
    ['plan.fact', unstated(p.fact) || (isObject(p.fact) && textOrGone(p.fact.text) && textOrGone(p.fact.url) && textOrGone(p.fact.publishedDate))],
  ]) ?? wrongIfRefusalOf(p.wrongIf) ?? firstBad([
    // the one field whose empty text the check itself cannot read (it throws): refused here, by its name
    ['plan.peers', gone(p.peers) || (Array.isArray(p.peers) && p.peers.every((x) => isObject(x) && hasText(x.symbol) && textOrGone(x.why)))],
    ['plan.health', objectOrGone(p.health)],
    ['plan.health.state', wordOrGone(health.state, PLAN_HEALTH_STATES)],
    ['plan.health.strainedChecks', countOrGone(health.strainedChecks)],
    ['plan.health.calmChecks', countOrGone(health.calmChecks)],
  ]);
  if (plan) return plan;
  const rest = firstBad([['symbols', textsOrGone(c.symbols)], ['budget', wordOrGone(c.budget, BUDGET_WORDS)]])
    ?? lastCheckRefusalOf(c.lastCheck) ?? pricesRefusalOfCase(c.prices);
  if (rest) return rest;
  if (!unstated(c.reports) && !Array.isArray(c.reports)) return 'reports';
  for (const [k, r] of listOf(c.reports).entries()) {
    const at = `reports[${k}]`;
    if (!isObject(r)) return at;
    const bad = firstBad([
      [`${at}.symbol`, hasText(r.symbol)], [`${at}.date`, isIsoDay(r.date)], [`${at}.period`, textOrGone(r.period)], [`${at}.timing`, textOrGone(r.timing)],
      [`${at}.epsActual`, numOrGone(r.epsActual)], [`${at}.epsEstimate`, numOrGone(r.epsEstimate)],
    ]);
    if (bad) return bad;
  }
  if (!unstated(c.items) && !Array.isArray(c.items)) return 'items';
  const ids = new Set();
  const links = new Set();
  for (const [k, i] of listOf(c.items).entries()) {
    const at = `items[${k}]`;
    if (!isObject(i)) return at;
    const bad = firstBad([
      [`${at}.id`, hasText(i.id) && !ids.has(i.id)], [`${at}.title`, hasText(i.title)], [`${at}.body`, textOrGone(i.body)],
      [`${at}.link`, hasText(i.link) && !links.has(i.link)], [`${at}.source`, textOrGone(i.source)], [`${at}.publishedAt`, isInstant(i.publishedAt)],
      [`${at}.symbols`, textsOrGone(i.symbols)],
    ]);
    if (bad) return bad;
    ids.add(i.id);
    links.add(i.link);
  }
  return null;
}

/**
 * What the player's ledger answers a reservation for this case (its `budget` word), read by the replay's own
 * function and by nothing else: its refusal, or null when a call may be made. (With no refusal the replay's canned
 * step is asked for an answer it was not given, and says so by throwing: that is the "null".)
 */
export async function budgetRefusalOf(c) {
  const { paidStep } = cannedPaidStepOf({ budget: c.budget });
  try {
    return await paidStep({ step: 'one', search: null, build: () => { throw new Error('never built'); } });
  } catch {
    return null;
  }
}

/**
 * What a step that asks for a search is handed: the pages the case itself hands in (the dry run's made-up cases
 * only; a pack's case has no such field, and is refused at the load if it asks). Never a search.
 */
const handedFoundOf = (c, search, foundOf) => (search ? (typeof foundOf === 'function' ? foundOf(c) : null) ?? { items: [] } : null);

/**
 * Every case, loaded: its shape, then one free run of the check with a step that calls nothing.
 * @returns {Promise<{ ok: boolean, lines: { n: number, caseId: string, ok: boolean, refused: string|null }[], reach: number }>}
 *   `reach`: the cases whose check asks for a paid step that would be made (the ledger does not refuse it and the
 *   request fits)
 */
export async function loadOf(cases, { foundOf = null } = {}) {
  const lines = [];
  const seen = new Set();
  let reach = 0;
  for (const [k, c] of cases.entries()) {
    let refused = refusedFieldOf(c);
    if (refused === null && seen.has(c.caseId)) refused = 'caseId (used twice)';
    if (refused === null) {
      seen.add(c.caseId);
      try {
        // the sitting makes no search (the case shape's own words): a case that asks for one is not run, because the
        // check would be told "nothing was found" by a search nobody made. Read as replay.js reads it.
        if (inputsOfCase(c).canSearch === true && typeof foundOf !== 'function') refused = 'canSearch (the sitting makes no search)';
        else {
          const refusal = await budgetRefusalOf(c);
          let reaches = false;
          await runCase(c, async ({ step, search, build }) => {
            if (refusal !== null) return refusal;
            const request = build(handedFoundOf(c, search, foundOf));
            if (checkRequestOverOf({ step, system: request.system, user: request.user }) === null) reaches = true;
            return { ok: false, reason: 'load_only', called: false, searched: false, costUsd: null, costUnknown: false, elapsedMs: null };
          });
          if (reaches) reach += 1;
        }
      } catch (err) {
        // the error's own words are not printed: they could carry a case's text
        refused = `the check itself (${typeof err?.name === 'string' && /^[A-Za-z]{1,40}$/.test(err.name) ? err.name : 'Error'})`;
      }
    }
    lines.push({ n: k + 1, caseId: hasText(c?.caseId) && c.caseId.length <= 80 ? c.caseId : `#${k + 1}`, ok: refused === null, refused });
  }
  return { ok: lines.every((l) => l.ok), lines, reach };
}

/** One load line, as it is printed. */
export const loadLineOf = (l, total) => `load ${String(l.n).padStart(2, '0')}/${total}  ${l.caseId}  ${l.ok ? 'ok' : `REFUSED: ${l.refused}`}`;

// ── 4. the money ───────────────────────────────────────────────────────────────────────────────────────────────────

/** The models the passes name are the adapter's own, and every pass has a price. Null, or what is wrong. */
export function passesRefusalOf(passes = PASSES, prices = SITTING_PRICES) {
  for (const p of passes) {
    if (MODELS[p.kind] !== p.model) return `the model adapter's "${p.kind}" is not ${p.model}`;
    const price = prices[p.model];
    if (!isObject(price) || !isNum(price.inputPerMTok) || !isNum(price.outputPerMTok) || price.inputPerMTok <= 0 || price.outputPerMTok <= 0) return `no price for ${p.model}`;
    // a price that holds only up to a prompt size must cover the largest request a step can make
    for (const step of CHECK_STEPS) if (isNum(price.upToPromptTokens) && checkReservationOf({ step }).model.maxInputTokens > price.upToPromptTokens) return `the price for ${p.model} does not cover a step ${step} request`;
  }
  return null;
}

/**
 * The most one call of a step can cost on a model, in millionths of a dollar: the ledger's own ceilings for the step
 * (planChecks/spend.js checkReservationOf: the request's bytes, the schema's, the allowance; the output cap; two
 * attempts) at the model's price.
 */
export function callCeilingOf({ step, model, prices = SITTING_PRICES }) {
  const { maxInputTokens, maxOutputTokens, attempts } = checkReservationOf({ step }).model;
  const p = prices[model];
  const attemptMicro = Math.ceil((maxInputTokens * p.inputPerMTok) + (maxOutputTokens * p.outputPerMTok) - 1e-6);
  return { attemptMicro, attempts, callMicro: attemptMicro * attempts };
}

/**
 * What a turn cost, from its reported usage, in millionths of a dollar. Each attempt the turn made is read as the
 * ledger reads it (formSpend.js attemptsOf): one whose usage is known at the model's price, one whose usage is not
 * known (a retry's first try, a turn with no readable usage) at the most an attempt can cost.
 */
export function turnCostOf(turn, { step, model, prices = SITTING_PRICES }) {
  const p = prices[model];
  const { attemptMicro } = callCeilingOf({ step, model, prices });
  let micro = 0;
  let atCeiling = 0;
  for (const a of attemptsOf(turn)) {
    if (a === null) { micro += attemptMicro; atCeiling += 1; } else micro += Math.ceil((a.inputTokens * p.inputPerMTok) + (a.outputTokens * p.outputPerMTok) - 1e-6);
  }
  return { micro, atCeiling, known: atCeiling === 0 };
}

/** The sitting's spend against its cap, in millionths of a dollar. */
export function spendOf(capUsd = CAP_USD) {
  const capMicro = Math.round(capUsd * MICRO);
  let micro = 0;
  let calls = 0;
  return {
    capMicro,
    get micro() { return micro; },
    get calls() { return calls; },
    /** May a call that could cost this much be started? Only when the cap would hold even at the most it can cost. */
    mayStart: (callMicro) => micro + callMicro <= capMicro,
    add: (costMicro) => { micro += costMicro; calls += 1; },
  };
}

/**
 * The most the sitting could cost by the size limits alone, if every case that reaches a model made both steps on
 * every pass, each at its largest request, twice. The cap is the smaller number whenever this is above it.
 */
export function limitsOf({ reach, passes = PASSES, prices = SITTING_PRICES, capUsd = CAP_USD }) {
  let micro = 0;
  for (const p of passes) for (const step of CHECK_STEPS) micro += reach * callCeilingOf({ step, model: p.model, prices }).callMicro;
  const capMicro = Math.round(capUsd * MICRO);
  return { byLimitsUsd: micro / MICRO, capUsd, mostUsd: Math.min(micro, capMicro) / MICRO, callsAtMost: reach * passes.length * CHECK_STEPS.length };
}

// ── 3. the paid step ───────────────────────────────────────────────────────────────────────────────────────────────

/** The sitting stops here: a call that could pass the cap, or a call that failed for a reason that is not the model's. */
export class SittingStop extends Error {
  constructor(why) {
    super(`the sitting stops: ${why}`);
    this.name = 'SittingStop';
    this.why = why;
  }
}

/** A turn that failed on the way, not by the model's own answer: the service's error, the network, the time limit. */
export const isCallFailure = (reason) => typeof reason === 'string' && (/^model_error_/.test(reason) || reason === 'aborted');

/**
 * The function the check calls for a paid step (check.js `paidStep`), for one case on one pass: the nightly job's own
 * order (planChecks/run.js) without its ledger and its search. The case's own budget word answers first; a request over
 * its ceiling is not sent; a call that could pass the cap is not started; the turn is made; its cost is counted.
 * @param {object} p
 *   c, pass    the case, and the pass (`{ name, model, kind }`)
 *   turn       `(args, about) => Promise<turn>`: the model turn (modelTurn.js runTurn's shape)
 *   spend      spendOf's answer, shared by the whole sitting
 *   refusal    budgetRefusalOf's answer for the case
 *   calls      a list this step adds to: one entry a call asked for
 *   heard      where the second step's sentence is put as the model wrote it (`heard.line`), for the exam owner's
 *              for-chat.md and nothing else: it goes into no call, no row and no count
 */
export function sittingStepOf({ c, pass, turn, spend, refusal, calls, heard = {}, prices = SITTING_PRICES, foundOf = null, now = Date.now, timeoutMs = SITTING_STEP_TIMEOUT_MS }) {
  return async ({ step, search, build }) => {
    if (refusal !== null) return refusal;
    // never a search, and never a made-up "nothing found" (loadOf refuses such a case before anything is spent)
    if (search && typeof foundOf !== 'function') throw new SittingStop('search_asked');
    const handed = handedFoundOf(c, search, foundOf);
    const request = build(handed);
    if (checkRequestOverOf({ step, system: request.system, user: request.user }) !== null) {
      calls.push({ step, made: false, ok: false, reason: 'request_too_large', attempts: 0, usage: null, costMicro: 0, costKnown: true, elapsedMs: null });
      return { ...tooLargeAnswerOf({ found: null, searched: false }), model: pass.model };
    }
    const ceiling = callCeilingOf({ step, model: pass.model, prices });
    if (!spend.mayStart(ceiling.callMicro)) throw new SittingStop('cap');
    const started = now();
    let t;
    try {
      t = await turn({
        kind: pass.kind, system: request.system, user: request.user, schema: request.schema, maxOutputTokens: request.maxOutputTokens,
        signal: AbortSignal.timeout(timeoutMs), deadlineAt: started + timeoutMs,
      }, { caseId: c.caseId, step, pass: pass.name, model: pass.model });
    } catch {
      // a turn that threw: what it may have spent is not known, so it is counted at the most it could cost
      spend.add(ceiling.callMicro);
      calls.push({ step, made: true, ok: false, reason: 'call_threw', attempts: null, usage: null, costMicro: ceiling.callMicro, costKnown: false, elapsedMs: now() - started });
      throw new SittingStop('call_threw');
    }
    const cost = turnCostOf(t, { step, model: pass.model, prices });
    spend.add(cost.micro);
    const reason = t?.ok === true ? null : hasText(t?.reason) ? t.reason : 'model_error';
    calls.push({
      step, made: true, ok: t?.ok === true, reason, attempts: Number.isSafeInteger(t?.attempts) ? t.attempts : null,
      usage: isObject(t?.usage) ? { input: t.usage.input, output: t.usage.output } : null, costMicro: cost.micro, costKnown: cost.known,
      elapsedMs: isNum(t?.elapsedMs) ? t.elapsedMs : null,
    });
    if (t?.model !== pass.model) throw new SittingStop('the turn answered for another model');
    if (t.ok !== true && isCallFailure(reason)) throw new SittingStop(`call_failed:${reason}`);
    const answer = stepAnswerOf({ turn: t, found: handed, searched: false });
    if (step === 'two' && answer.ok === true && typeof answer.output?.line === 'string') heard.line = answer.output.line;
    return { ...answer, model: pass.model, costUsd: cost.micro / MICRO, costUnknown: !cost.known };
  };
}

// ── 5. the record of one case on one pass ──────────────────────────────────────────────────────────────────────────

/**
 * One case on one pass, as the exam owner's print keeps it: the case shape's line (replay.js lineOfCase: the result,
 * the paid steps, the health before and after, whether code ended the plan, the quote and the line as code stored
 * them, the cost), and beside it what became of the model's own sentence:
 *   kept              it passed every rule and is the line a player would read
 *   replaced          it failed a rule, code's line stands in: `replacedFor` says why (the reason, and after a colon its
 *                     category when it has one), `removed` the reason, the category, the length and the hash
 *   passed_not_shown  it passed, and code's line is shown by rule (a claimed wrong-if, or another result came first)
 *   report_line_is_codes  the verdict rests on a report, whose line is always code's: the model's sentence was not
 *                     judged, so it is neither kept nor refused
 *   none              there was no sentence to judge (no second step, a verdict of none, or a refused claim)
 * A removed sentence's words are not here: the check never returned them. Nor are the words of one that was not judged.
 * `dropped` is the kind of the answer's own ending that was dropped from the sentence before it was judged (paid.js), or
 * null: beside "kept" the sentence was kept without that ending, and beside "replaced" it was refused all the same.
 *
 * `knownEntry` is the entry the check would add to the plan's "what we know", whole and exactly as code stored it, or
 * null. Its `text` is the model's own sentence, also when code's line is the one shown: without it that stored
 * sentence would be in no output. The check stores such an entry only for a thing with a link and a day (a headline or
 * a found page). A passed sentence about a price move, where code's line is the one shown, is stored nowhere by the
 * check, so it is in no output either.
 */
export function rowOf({ c, out, pass, calls }) {
  const line = lineOfCase(c, out, { pass: pass.pass, model: pass.model });
  const two = out.ran === true ? out.record.paid.find((p) => p.step === 'two') ?? null : null;
  const sentence = !two || gone(two.sentence) ? 'none' : two.sentence === REPORT_LINE_IS_CODES ? REPORT_LINE_IS_CODES : two.sentence === 'removed' ? 'replaced' : out.line?.by === 'model' ? 'kept' : 'passed_not_shown';
  const removed = sentence === 'replaced' ? two.removed.map((r) => ({ code: r.code, ...(hasText(r.category) ? { category: r.category } : {}), length: r.length, hash: r.hash })) : [];
  const costMicro = calls.reduce((s, x) => s + x.costMicro, 0);
  return {
    ...line, passName: pass.name, sentence, replacedFor: [...new Set(removed.map((r) => (r.category ? `${r.code}:${r.category}` : r.code)))], removed,
    dropped: ['kept', 'replaced', 'passed_not_shown'].includes(sentence) && isObject(two.dropped) ? two.dropped.category : null,
    knownEntry: out.ran === true && isObject(out.known?.add) ? structuredClone(out.known.add) : null,
    calls: calls.map(callViewOf),
    costUsd: costMicro / MICRO, costMicro, costKnown: calls.every((x) => x.costKnown),
  };
}

/** One call as the print keeps it. */
const callViewOf = (x) => ({ step: x.step, made: x.made, ok: x.ok, reason: x.reason, attempts: x.attempts, usage: x.usage, costUsd: x.costMicro / MICRO, costKnown: x.costKnown, elapsedMs: x.elapsedMs });

// ── the sitting ────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The whole sitting, from the file's bytes. Nothing is spent unless `paid` is true, and nothing before every case
 * has loaded.
 * @param {object} p
 *   bytes      the cases file, whole
 *   turn       the model turn; never called unless `paid` is true
 *   paid       false: stop after the load, with nothing spent (the default)
 *   foundOf    what a case hands in for a search, when it does (the dry run's made-up cases only)
 *   log        one printed line at a time (a line that cannot be printed stops nothing)
 *   onReady    called once, awaited, when every case has loaded and BEFORE the first call, with `{ load, limits,
 *              paid }`: where the run stop's facts are printed and the key is read. If it throws, nothing was spent
 *   onRow      called with each finished row, so a print can be written as the sitting goes. If it throws, the
 *              sitting stops there (`print_not_written`): the row stays counted, because its calls were paid for
 * @returns {Promise<object>} `{ ok, stage, refused?, load?, rows, written?, spend, stopped, limits? }`. `written`: the refused and
 *   trimmed sentences as the model wrote them, `{ passName, caseId, line }`, for forChatOf alone; no row holds one. `stage`: 'passes', 'pack', 'load',
 *   'reach' (refused before anything was spent), 'ready' (loaded, not paid), 'stopped' (a pass stopped part way) or 'done'.
 *   `stopped`: `{ pass, n, caseId, why, counted, callsOnIt, calls, costUsd }`: the case it stopped on has no row unless
 *   `counted` is true; `calls` and `costUsd` are the calls already made on it, which no row holds
 */
export async function runSitting({ bytes, turn, paid = false, expected, passes = PASSES, capUsd = CAP_USD, prices = SITTING_PRICES, foundOf = null, log = () => {}, onReady = null, onRow = null, now = Date.now }) {
  const tell = (line) => { try { log(line); } catch { /* a line that could not be printed stops nothing */ } };
  const spend = spendOf(capUsd);
  const base = { rows: [], spend: { usd: 0, calls: 0, capUsd }, stopped: null };
  const wrong = passesRefusalOf(passes, prices);
  if (wrong !== null) return { ...base, ok: false, stage: 'passes', refused: wrong };
  const pack = packOf(bytes, expected);
  if (!pack.ok) return { ...base, ok: false, stage: 'pack', refused: pack.refused, found: pack.found };
  const load = await loadOf(pack.cases, { foundOf });
  for (const l of load.lines) tell(loadLineOf(l, load.lines.length));
  if (!load.ok) return { ...base, ok: false, stage: 'load', refused: load.lines.filter((l) => !l.ok).map((l) => l.n), load };
  if (Number.isSafeInteger(expected.reachAModel) && load.reach !== expected.reachAModel) return { ...base, ok: false, stage: 'reach', refused: 'cases that reach a model', found: { reach: load.reach }, load };
  const limits = limitsOf({ reach: load.reach, passes, prices, capUsd });
  // every case has loaded and nothing has been spent: the caller prints the facts here, before the first call
  if (onReady) await onReady({ load, limits, paid: paid === true });
  if (paid !== true) return { ...base, ok: true, stage: 'ready', load, limits };

  const rows = [];
  const written = [];
  let stopped = null;
  passes: for (const pass of passes) {
    for (const [k, c] of pack.cases.entries()) {
      const calls = [];
      const heard = {};
      const at = { pass: pass.name, n: k + 1, caseId: c.caseId };
      let row = null;
      try {
        const refusal = await budgetRefusalOf(c);
        const out = await runCase(c, sittingStepOf({ c, pass, turn, spend, refusal, calls, heard, prices, foundOf, now }));
        row = rowOf({ c, out, pass, calls });
      } catch (err) {
        // a pass that fails part way stops the sitting: the case it stopped on has no row, and nothing is started
        // again. The calls already made on it are kept beside the stop, with their cost: no row holds them
        const why = err instanceof SittingStop ? err.why : `the check threw (${typeof err?.name === 'string' && /^[A-Za-z]{1,40}$/.test(err.name) ? err.name : 'Error'})`;
        stopped = { ...at, why, counted: false, callsOnIt: calls.length, calls: calls.map(callViewOf), costUsd: calls.reduce((s, x) => s + x.costMicro, 0) / MICRO };
        break passes;
      }
      rows.push(row);
      if (row.sentence === 'replaced' || row.dropped !== null) written.push({ passName: row.passName, caseId: row.caseId, line: heard.line ?? null });
      tell(`${pass.name}  ${String(k + 1).padStart(2, '0')}/${pack.cases.length}  ${c.caseId}  ${row.ran ? row.result : `not run (${row.why})`}  paid steps ${row.paidSteps}  $${row.costUsd.toFixed(4)}  so far $${(spend.micro / MICRO).toFixed(4)}`);
      if (onRow) {
        try { onRow(row); } catch {
          // the check did not fail: a finished row could not be written. The row is counted (its calls were paid for)
          stopped = { ...at, why: 'print_not_written', counted: true, callsOnIt: calls.length, calls: [], costUsd: 0 };
          break passes;
        }
      }
    }
  }
  return { ok: stopped === null, stage: stopped === null ? 'done' : 'stopped', load, limits, rows, written, spend: { usd: spend.micro / MICRO, calls: spend.calls, capUsd }, stopped };
}

// ── the counts: numbers, and words code itself wrote ───────────────────────────────────────────────────────────────

/**
 * A word the code wrote, by its shape: short lower-case words joined by underscores, at most one colon, at most three
 * digits. Anything else is counted as `other` and never printed (the same idea as planChecks/night.js). A case's id, a
 * ticker, a headline or a model's word is not shaped like this, or is not in a field read here.
 */
const CODE_WORD = /^(?:[a-z][a-z0-9]{0,13}|\d{1,3})$/;
export const codeOf = (v) => (typeof v === 'string' && v.length <= 60 && v.split(':').length <= 2 && (v.match(/\d/g) ?? []).length <= 3
  && v.split(':').every((part) => part.split('_').every((word) => CODE_WORD.test(word))) ? v : 'other');

/** A health state, only when it is one of the check's own. */
const healthOf = (v) => (PLAN_HEALTH_STATES.includes(v) ? v : 'other');

const emptyCounts = () => ({
  cases: 0, ran: 0, notRun: {}, results: Object.fromEntries(CHECK_RESULTS.map((r) => [r, 0])), reasons: {},
  paidNothing: 0, paidSteps: 0, callsMade: { one: 0, two: 0 }, callsOk: 0, callsFailed: {}, callsNotSent: {}, secondTries: 0, callsAtCeiling: 0,
  tokensIn: 0, tokensOut: 0, costMicro: 0, elapsedMs: 0,
  plansEnded: 0, health: {}, verdicts: {}, claimsRefused: {},
  sentences: { kept: 0, replaced: 0, passed_not_shown: 0, [REPORT_LINE_IS_CODES]: 0, none: 0 }, replacedFor: {}, invisibleCharacter: 0,
  // the sentences whose answer's own ending was dropped, by what became of them: kept or passed, by the kind of ending;
  // refused all the same, by the reason, and how many sentences those are (one refused for two reasons is under each)
  dropped: { kept: {}, passed_not_shown: {}, replaced: {} }, droppedThenReplaced: 0,
  lineBy: { model: 0, code: 0, none: 0 }, updatesSent: 0, knownAdded: 0,
});

function addRow(s, r) {
  s.cases += 1;
  for (const x of r.calls) {
    if (!x.made) { bump(s.callsNotSent, codeOf(x.reason)); continue; }
    if (x.step === 'one' || x.step === 'two') s.callsMade[x.step] += 1;
    if (x.ok) s.callsOk += 1; else bump(s.callsFailed, codeOf(x.reason));
    if (Number.isSafeInteger(x.attempts) && x.attempts > 1) s.secondTries += x.attempts - 1;
    if (!x.costKnown) s.callsAtCeiling += 1;
    s.tokensIn += Number.isSafeInteger(x.usage?.input) ? x.usage.input : 0;
    s.tokensOut += Number.isSafeInteger(x.usage?.output) ? x.usage.output : 0;
    s.elapsedMs += isNum(x.elapsedMs) ? x.elapsedMs : 0;
  }
  s.costMicro += r.costMicro;
  if (r.ran !== true) { bump(s.notRun, codeOf(r.why)); return; }
  s.ran += 1;
  if (CHECK_RESULTS.includes(r.result)) s.results[r.result] += 1;
  bump(s.reasons, `${CHECK_RESULTS.includes(r.result) ? r.result : 'other'}: ${codeOf(r.reason)}`);
  s.paidSteps += Number.isSafeInteger(r.paidSteps) ? r.paidSteps : 0;
  if (r.paidSteps === 0) s.paidNothing += 1;
  if (r.planEnded === true) s.plansEnded += 1;
  bump(s.health, `${healthOf(r.healthBefore?.state)} to ${healthOf(r.healthAfter?.state)}`);
  // the verdict is the one counted field a model wrote: only the schema's own words are ever printed
  if (!gone(r.verdict)) bump(s.verdicts, STEP_TWO_VERDICTS.includes(r.verdict) ? r.verdict : 'other');
  if (!gone(r.refused)) bump(s.claimsRefused, codeOf(r.refused));
  s.sentences[r.sentence] += 1;
  // a sentence removed for two reasons is counted under each
  for (const code of r.replacedFor) bump(s.replacedFor, codeOf(code));
  if (r.replacedFor.some((code) => code.split(':')[0] === INVISIBLE_CHARACTER)) s.invisibleCharacter += 1;
  if (!gone(r.dropped)) for (const k of r.sentence === 'replaced' ? r.replacedFor : [r.dropped]) bump(s.dropped[r.sentence], codeOf(k));
  if (!gone(r.dropped) && r.sentence === 'replaced') s.droppedThenReplaced += 1;
  s.lineBy[r.lineBy === 'model' ? 'model' : r.lineBy === 'code' ? 'code' : 'none'] += 1;
  if (r.updateSent === true) s.updatesSent += 1;
  if (r.knownAdded === true) s.knownAdded += 1;
}

/**
 * The sitting, counted: for each pass, for each model, and in all. Numbers, and words the code itself wrote; no case
 * id, no ticker, no headline, no quote, no line, no model-written word.
 */
export function countsOf(rows, passes = PASSES) {
  const byPass = Object.fromEntries(passes.map((p) => [p.name, emptyCounts()]));
  const byModel = Object.fromEntries(passes.map((p) => [p.model, emptyCounts()]));
  const all = emptyCounts();
  for (const r of rows) {
    const p = passes.find((x) => x.name === r.passName);
    if (!p) continue;
    for (const s of [byPass[p.name], byModel[p.model], all]) addRow(s, r);
  }
  // the same model twice: on how many cases both passes gave the same result, and the same second-step verdict
  const again = [];
  for (const model of Object.keys(byModel)) {
    const [a, b] = passes.filter((p) => p.model === model);
    if (!a || !b) continue;
    const first = new Map(rows.filter((r) => r.passName === a.name).map((r) => [r.caseId, r]));
    const both = rows.filter((r) => r.passName === b.name && first.has(r.caseId)).map((r) => [first.get(r.caseId), r]);
    const same = (f) => both.filter(([x, y]) => f(x) === f(y)).length;
    again.push({ model, cases: both.length, sameResult: same((r) => (r.ran ? r.result : `not run ${r.why}`)), sameVerdict: same((r) => r.verdict ?? null), sameLineBy: same((r) => r.lineBy ?? null) });
  }
  return { byPass, byModel, all, again };
}

// ── the two outputs ────────────────────────────────────────────────────────────────────────────────────────────────

const usd = (micro) => `$${(micro / MICRO).toFixed(4)}`;
const totalOf = (o) => Object.values(o).reduce((s, n) => s + n, 0);
const parts = (o) => (Object.keys(o).length === 0 ? 'none' : Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(', '));
const centralOf = (ms) => `${new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(ms))} Central`;

/**
 * The committed page: numbers only. It is built from the counts and from what this file pins, never from a row, so
 * no case content, no quote and no model-written word can be on it (sitting.test.js plants every text and looks).
 * @param {object} p  `{ counts, result, expected, passes, prices, startedMs, finishedMs, madeUp }`
 */
export function countsPageOf({ counts, result, expected, passes = PASSES, prices = SITTING_PRICES, startedMs, finishedMs, madeUp = false }) {
  const done = passes.filter((p) => counts.byPass[p.name].cases === expected.cases).length;
  const s = result.stopped;
  const out = [];
  out.push(madeUp ? '# The check on a followed plan (task 3.2): a DRY RUN of the Gate B sitting, on made-up cases' : '# The check on a followed plan (task 3.2): the Gate B sitting, counted');
  out.push('');
  out.push(`${madeUp ? 'Made-up cases and a made-up model turn: no call was made and nothing was spent. The dollar amounts are what the made-up token counts would have cost.' : 'Written by the runner (`scripts/experiments/plan-check-sitting/run.mjs`).'} Numbers, and words the code itself wrote. No case, no quote and no model-written word is on this page. The runner does not grade: the bars and the key are the exam owner's.`);
  out.push('');
  out.push('| What | Result |');
  out.push('|---|---|');
  // the pass is named only when it is one of this file's own names, and the case by its place in the file, never its id
  const stopPass = passes.some((p) => p.name === s?.pass) ? s.pass : 'a pass';
  const onIt = Number.isSafeInteger(s?.callsOnIt) && s.callsOnIt > 0 && isNum(s?.costUsd) ? `: the ${s.callsOnIt === 1 ? 'one call' : `${s.callsOnIt} calls`} already made on it cost $${s.costUsd.toFixed(4)}, which is in "Spent" and in no pass's cost` : '';
  const stopCase = s?.counted === true ? 'That case is counted below' : `The case it stopped on is not counted below${onIt}`;
  out.push(`| The sitting | ${result.stage === 'done' ? 'Finished: every pass ran every case' : `STOPPED part way, on ${stopPass}, case ${Number.isSafeInteger(s?.n) ? s.n : '?'} of ${expected.cases}: ${stopWordsOf(s?.why)}. ${stopCase}`} |`);
  out.push(`| Passes finished | ${done} of ${passes.length} |`);
  out.push(`| Cases in the pack | ${expected.cases} (${expected.reachAModel ?? result.load?.reach} ask for a paid step) |`);
  out.push(`| Model calls made | ${result.spend.calls} |`);
  out.push(`| Spent | $${result.spend.usd.toFixed(4)} of the $${result.spend.capUsd.toFixed(2)} cap |`);
  out.push(`| Started, finished | ${centralOf(startedMs)}; ${centralOf(finishedMs)} |`);
  out.push('');
  out.push('## The pack and the build');
  out.push('');
  out.push(`- The pack: \`${expected.file}\`, ${expected.bytes.toLocaleString('en-US')} bytes, SHA-256 \`${expected.sha256}\`. The runner refused any other file.`);
  out.push(`- The check: rule version \`${BUILD.rule}\`, words version ${BUILD.words}, prompts \`${BUILD.prompts.one}\` and \`${BUILD.prompts.two}\`.`);
  out.push(`- Prices, in dollars for a million tokens read and written: ${passes.map((p) => p.model).filter((m, k, a) => a.indexOf(m) === k).map((m) => `\`${m}\` ${prices[m].inputPerMTok} and ${prices[m].outputPerMTok}`).join('; ')}.`);
  out.push('- A part of a call whose token count was not reported is counted at the most it could cost.');
  out.push('');
  out.push('## Each pass');
  out.push('');
  out.push(`| Pass | Model | Cases | Ran | Not run | ${CHECK_RESULTS.join(' | ')} | Paid nothing | Paid steps | Plans code ended | Cost |`);
  out.push(`|---|---|---|---|---|${CHECK_RESULTS.map(() => '---').join('|')}|---|---|---|---|`);
  for (const p of passes) {
    const c = counts.byPass[p.name];
    out.push(`| ${p.name} | \`${p.model}\` | ${c.cases} | ${c.ran} | ${c.cases - c.ran} | ${CHECK_RESULTS.map((r) => c.results[r]).join(' | ')} | ${c.paidNothing} | ${c.paidSteps} | ${c.plansEnded} | ${usd(c.costMicro)} |`);
  }
  out.push('');
  out.push('## The model\'s own sentence, by model');
  out.push('');
  out.push('A sentence is "kept" when it passed every rule and is the line a player would read; "replaced" when it failed a rule and code\'s line stands in; "passed, not shown" when it passed and code\'s line is shown by rule. A sentence replaced for two reasons is counted under each. After a colon is the reason\'s category, one word from a closed list, for the three reasons that have one. The reason `no_line` is a verdict that came with no sentence at all: code\'s line stands in for a sentence the model did not write. "On a report" is a verdict that rests on a report: its line is always code\'s, so the model\'s sentence was not judged and is not among the judged, the kept or the replaced.');
  out.push('');
  out.push('| Model | Sentences judged | Kept | Replaced by code | Replaced, by reason | Refused for an invisible character | Passed, not shown | On a report: the line is code\'s |');
  out.push('|---|---|---|---|---|---|---|---|');
  for (const [model, c] of Object.entries(counts.byModel)) {
    const judged = c.sentences.kept + c.sentences.replaced + c.sentences.passed_not_shown;
    out.push(`| \`${model}\` | ${judged} | ${c.sentences.kept} | ${c.sentences.replaced} | ${parts(c.replacedFor)} | ${c.invisibleCharacter} | ${c.sentences.passed_not_shown} | ${c.sentences[REPORT_LINE_IS_CODES]} |`);
  }
  out.push('');
  out.push('## The answer\'s own ending, by model');
  out.push('');
  out.push('A model can write the end of its own answer inside the sentence: closing marks, backticks, a line break before them. Code drops that ending, and only that, and then judges the sentence by every rule. Every sentence here is in the table above too. "Then refused" is a sentence that failed a rule with its ending already dropped: it is among the replaced, and one refused for two reasons counts under each.');
  out.push('');
  out.push('| Model | Kept, nothing dropped | Kept, an ending dropped | By kind | Ending dropped, then refused | By reason | Passed, not shown, an ending dropped, by kind |');
  out.push('|---|---|---|---|---|---|---|');
  for (const [model, c] of Object.entries(counts.byModel)) out.push(`| \`${model}\` | ${c.sentences.kept - totalOf(c.dropped.kept)} | ${totalOf(c.dropped.kept)} | ${parts(c.dropped.kept)} | ${c.droppedThenReplaced} | ${parts(c.dropped.replaced)} | ${parts(c.dropped.passed_not_shown)} |`);
  out.push('');
  out.push('## More, by pass');
  out.push('');
  for (const p of passes) {
    const c = counts.byPass[p.name];
    out.push(`**${p.name}** (\`${p.model}\`)`);
    out.push('');
    out.push(`- Results by code's reason: ${parts(c.reasons)}.`);
    out.push(`- Not run by the check itself: ${parts(c.notRun)}.`);
    out.push(`- Calls: first step ${c.callsMade.one}, second step ${c.callsMade.two}; answered ${c.callsOk}; failed: ${parts(c.callsFailed)}; not sent: ${parts(c.callsNotSent)}; second tries ${c.secondTries}; calls with a part counted at the most it could cost ${c.callsAtCeiling}.`);
    out.push(`- Tokens read ${c.tokensIn.toLocaleString('en-US')}, written ${c.tokensOut.toLocaleString('en-US')}; time in calls ${(c.elapsedMs / 1000).toFixed(1)} s.`);
    out.push(`- Second-step verdicts: ${parts(c.verdicts)}. Claims code refused: ${parts(c.claimsRefused)}.`);
    out.push(`- The line a player would read: the model's ${c.lineBy.model}, code's ${c.lineBy.code}, none ${c.lineBy.none}. Updates that would be sent ${c.updatesSent}; entries that would join what we know ${c.knownAdded}.`);
    out.push(`- Health before and after: ${parts(c.health)}.`);
    out.push('');
  }
  out.push('## The same model twice');
  out.push('');
  if (counts.again.length === 0) out.push('No model ran two passes.');
  for (const a of counts.again) out.push(`- \`${a.model}\`: of ${a.cases} cases counted on both passes, the same result on ${a.sameResult}, the same second-step verdict on ${a.sameVerdict}, the same writer of the line on ${a.sameLineBy}.`);
  out.push('');
  return `${out.join('\n')}\n`;
}

/** For each model: how many of its sentences code replaced, by reason and category, how many for an invisible character, and on how many reports the line was code's. */
export function sentenceLinesOf(counts) {
  return Object.entries(counts.byModel).map(([model, c]) => {
    const judged = c.sentences.kept + c.sentences.replaced + c.sentences.passed_not_shown;
    return `${model}: sentences judged ${judged}; kept ${c.sentences.kept}; replaced by code ${c.sentences.replaced} (by reason: ${parts(c.replacedFor)}); refused for an invisible character ${c.invisibleCharacter}; passed and not shown ${c.sentences.passed_not_shown}; on a report, the line is code's ${c.sentences[REPORT_LINE_IS_CODES]}; of the kept, ${totalOf(c.dropped.kept)} had the answer's own ending dropped (${parts(c.dropped.kept)}); ending dropped and then refused: ${c.droppedThenReplaced} (${parts(c.dropped.replaced)}); passed and not shown with an ending dropped: ${parts(c.dropped.passed_not_shown)}`;
  });
}

/**
 * The run stop's facts, as printed lines: the models, the cases and the calls, the prices and where the cheaper
 * model's came from, the most the sitting can cost and the cap, and the one variable read (its name, never a value).
 */
export function factsLinesOf({ expected, passes = PASSES, prices = SITTING_PRICES, capUsd = CAP_USD, reach = expected.reachAModel, keyName }) {
  const limits = limitsOf({ reach, passes, prices, capUsd });
  const models = [...new Set(passes.map((p) => p.model))];
  const priceWords = (m) => `${m}: $${prices[m].inputPerMTok} read and $${prices[m].outputPerMTok} written, for a million tokens${hasText(prices[m].source) ? ` (the runner's own row; from ${prices[m].source}, read ${prices[m].readOn}; no row is added to the ledger's table)` : ' (the ledger\'s own row)'}`;
  return [
    `the pack          ${expected.file}, ${expected.bytes.toLocaleString('en-US')} bytes, SHA-256 ${expected.sha256}`,
    `the cases         ${expected.cases} (${reach} ask for a paid step; the other ${expected.cases - reach} are decided by code alone)`,
    `the passes        ${models.map((m) => `${passes.filter((p) => p.model === m).length} on ${m}`).join(', ')}: every case in each`,
    `calls at most     ${limits.callsAtMost} (${reach} cases x ${passes.length} passes x ${CHECK_STEPS.length} steps; a call is tried a second time only on a network error or an overload)`,
    ...models.map((m) => `the price         ${priceWords(m)}`),
    `by size limits    $${limits.byLimitsUsd.toFixed(2)} if every one of those calls were made at its largest size, twice`,
    `the cap           $${capUsd.toFixed(2)} for the whole sitting, counted from each call's reported usage. A call that could pass it is not started, and the sitting stops there`,
    `the most it costs $${limits.mostUsd.toFixed(2)}`,
    `variables read    ${keyName} (its name only: the value is never printed, logged or written)`,
  ];
}

/** Why a sitting stopped, in plain words; the code's own word stays beside it. */
function stopWordsOf(why) {
  if (why === 'cap') return 'the next call could have passed the cap, so it was not started (`cap`)';
  if (typeof why === 'string' && why.startsWith('call_failed:')) return `a call failed on the way (\`${codeOf(why)}\`)`;
  if (why === 'call_threw') return 'a call threw (`call_threw`)';
  if (why === 'search_asked') return 'a case asked for a search, and the sitting makes none (`search_asked`)';
  if (why === 'print_not_written') return 'a finished case could not be written to the print\'s folder (`print_not_written`)';
  return 'the runner stopped (see the run\'s own output)';
}

/** One row as one line of the exam owner's print (not committed; the folder is outside the repository). */
export const printLineOf = (row) => JSON.stringify(Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'costMicro')));

/** A text in JSON's own form, with every character nobody can see, and every space but the plain one, written as its code. */
const seenOf = (text) => JSON.stringify(text).replace(/[\p{Cf}\p{Cc}\p{Z}]/gu, (c) => (c === ' ' ? c : [...Array(c.length).keys()].map((k) => `\\u${c.charCodeAt(k).toString(16).padStart(4, '0')}`).join('')));

/**
 * The quotes and the model-written lines, exactly as code stored them, for the founder's chat report and nowhere
 * else (not committed). One entry for each case and pass that has any: the stored quote, the model's sentence when
 * it is the line shown, and the model's sentence stored in "what we know" (which is there also when code's line is
 * the one shown).
 * Beside them, for each sentence that was refused or whose ending was dropped, the sentence AS THE MODEL WROTE IT, with
 * the reason (27 Dec 2026: the exam owner reads whether a refusal was right and whether only an ending was dropped).
 * That text is in this file and in no other output: no row, no count and no record holds it.
 */
export function forChatOf(rows, written = []) {
  const out = ['# The Gate B sitting: the quotes and the model-written lines, exactly as code stored them', '', 'For the exam owner and the founder\'s chat report only. Not committed.', '', '"As the model wrote it" stands beside each sentence that was refused, or whose ending was dropped. A character that cannot be seen is written as its code (a line break is \\n).', ''];
  const start = out.length;
  const raw = new Map(written.map((w) => [`${w.passName} ${w.caseId}`, w.line]));
  for (const r of rows) {
    const modelLine = r.lineBy === 'model' && hasText(r.line) ? r.line : null;
    const known = hasText(r.knownEntry?.text) ? r.knownEntry.text : null;
    const key = `${r.passName} ${r.caseId}`;
    if (!hasText(r.quote) && modelLine === null && known === null && !raw.has(key)) continue;
    out.push(`- ${r.caseId}, ${r.passName}: result ${r.result}, verdict ${r.verdict ?? 'none'}, sentence ${r.sentence}${r.replacedFor.length > 0 ? ` (${r.replacedFor.join(', ')})` : ''}`);
    if (hasText(r.quote)) out.push(`  - quote: ${JSON.stringify(r.quote)}`);
    if (modelLine !== null) out.push(`  - the model's line: ${JSON.stringify(modelLine)}`);
    if (known !== null) out.push(`  - the model's sentence, stored in "what we know": ${JSON.stringify(known)}`);
    if (raw.has(key)) out.push(`  - as the model wrote it (${[...(r.dropped === null ? [] : [`${TAIL_DROPPED}:${r.dropped}`]), ...r.replacedFor].join(', ')}): ${seenOf(raw.get(key))}`);
  }
  if (out.length === start) out.push('No case and pass has a quote or a model-written line.');
  return `${out.join('\n')}\n`;
}
