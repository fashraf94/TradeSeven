// scripts/experiments/directions-exam-run/seams.mjs
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE SEAMS: the two places a request can leave the process (a model call, a search), each
// behind the dollar cap, each recorded; and the guard on every request.
//
// THIS IS THIS FOLDER'S OWN CAP. The offered directions' harness has one of the same method
// (scripts/experiments/offered-directions-run/seams.mjs), written for ONE FORM AT A TIME: one shared ticket, one
// reservation, one "block the next model call" mark. A run started from a direction moves up to three forms side by
// side in one request, so three things are different here (the plan thread's ruling A1 of 27 Dec 2026):
//
//   1. A TICKET FOR EACH CALL. A cap check that passes makes one ticket, carried by that call's own async context. The
//      guard on fetch takes the ticket of the context it is called in. So two calls in flight never use each other's.
//   2. THE MONEY SET ASIDE IS ADDED UP. Every open call's largest charge counts against the cap until its real charge
//      is known. The check and the setting aside are one synchronous step: no other call can come between them.
//   3. NO CALL OF ANOTHER FORM IS BLOCKED. A failed search blocks nothing: the app's own step goes on to its model call,
//      and so does this run. Only a halt (the cap, a refused key, a vendor that answers nothing but errors) stops
//      calls, and it stops all of them: the run ends where it is.
//
// WHAT A CALL BELONGS TO is carried the same way: the driver runs each request inside its case's context (inCase), and
// each form's step inside the form's (inForm). Nothing about a case is kept on the shared `seam`, so a call that ends
// late lands on its own case.
//
// THE CAP. Before EVERY send: what the earlier real runs of THIS EXAM spent, plus this run's real spend, plus every open
// call's largest charge, plus the next call's largest charge, against the cap. A call that does not fit is not sent and
// the run halts. How a call's largest and real charges are worked out is the offered harness's method, unchanged:
//
//   a model call's largest   its request's bytes as input tokens (no text has more tokens than bytes) plus the format's
//                            allowance, and its whole output allowance, at the app's own prices. No price: not sent
//   a model call's real      the answer's own token counts. Unreadable counts, or no answer from the API (it may still
//                            be billed): its largest. Refused by the API with a status: nothing
//   a search's largest       SEARCH_LARGEST_USD; a search the vendor reports above it halts the run
//   a search's real          what the vendor reports; its largest when it reports nothing
//
// Money is counted in millionths of a dollar, as whole numbers.

import { AsyncLocalStorage } from 'node:async_hooks';
import { scrubKeys } from '../offered-directions-run/runtime.mjs';
import {
  ALLOWED_HOSTS, FORMAT_ALLOWANCE_TOKENS, HALT_AFTER_MODEL_ERRORS, HALT_AFTER_SEARCH_ERRORS, MODEL_HOST, NOT_SENT_STATUS, SEARCH_HOST, SEARCH_LARGEST_USD, reportedSearchUsdOf, sha256, usageOf,
} from '../offered-directions-run/seams.mjs';
import { isWordingCall } from './wording.mjs';

export { ALLOWED_HOSTS, FORMAT_ALLOWANCE_TOKENS, MODEL_HOST, NOT_SENT_STATUS, SEARCH_HOST, SEARCH_LARGEST_USD, sha256 };

/** This exam's cap, in dollars, over every real run of it together. A setting may lower it, never raise it. */
export const CAP_USD = 3;
/**
 * Errors in a row, over the whole run, that halt it: the vendor answers nothing but errors. Where one form moves at a
 * time, the offered harness's own numbers (four model errors, three search errors): a sitting is sat once, so an outage
 * must not use up many. While a run's forms move side by side one bad moment is six model errors (the app tries a
 * dropped call once more) and three search errors, so there two such moments in a row are needed.
 */
export const HALT_AFTER = Object.freeze({
  oneForm: Object.freeze({ model: HALT_AFTER_MODEL_ERRORS, search: HALT_AFTER_SEARCH_ERRORS }), sideBySide: Object.freeze({ model: 12, search: 6 }),
});
const haltAfterOf = (by) => (by.part === 'whole_run' && by.phase === 'form' ? HALT_AFTER.sideBySide : HALT_AFTER.oneForm);

const micros = (usd) => Math.round(usd * 1_000_000);
const microsUp = (usd) => Math.ceil(usd * 1_000_000 - 1e-6);

/** What the whole run shares. Nothing of one case is here. */
export const seam = {
  uid: null, // the run's one made-up player
  transport: null, // 'real', or the dry run's fake model
  searchTransport: null, // 'real', or the dry run's fake search
  market: null, // the market snapshot's reader (market.mjs)
  ledger: null,
  prices: null, // the app's own price table (modelTurn.js MODEL_PRICES)
  halt: null, // why nothing more is sent
  modelErrorsInARow: 0,
  searchErrorsInARow: 0,
};

export function resetRun() {
  seam.halt = null;
  seam.modelErrorsInARow = 0;
  seam.searchErrorsInARow = 0;
}
export const haltOn = (why) => { if (!seam.halt) seam.halt = why; };

// ── what a call belongs to ──────────────────────────────────────────────────────────────────────────────────────────────

const here = new AsyncLocalStorage();
/** The context this code runs in: `{ kase, form, ticket }`, or null outside every case. */
export const contextNow = () => here.getStore() ?? null;
/** One try of one case: who it is, its store, what it sent, and which part of the work it is in ('first_look' or 'form': the driver says). */
export const newCase = ({ id, part, run, attempt = 1, db = null }) => ({ id, part, run, attempt, phase: 'first_look', db, sends: [], searches: [], logs: [], market: [] });
/** Run `work` (and everything it starts) as this case's. */
export const inCase = (kase, work) => here.run({ kase, form: null, ticket: null }, work);
/** Run `work` (and everything it starts) as one form's step: `{ sessionId, stepId }`. */
export const inForm = (form, work) => {
  const now = contextNow();
  if (!now) throw new Error('directions exam: a form\'s step was run outside every case');
  return here.run({ ...now, form: { sessionId: form?.sessionId ?? null, stepId: form?.stepId ?? null } }, work);
};
const withTicket = (host, work) => {
  const ticket = { host, used: false, closed: false };
  return { ticket, done: here.run({ ...contextNow(), ticket }, work) };
};

// ── the ledger ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The run's spend against the cap. `spentBeforeMicros`: what the earlier real runs spent. `onChange` is called with the
 * state after every change (the run saves it); when it throws, the run halts: a call whose cost cannot be written down
 * is not sent. `state.lines`: one line a call, ids and counts only, so the totals by part come from the ledger itself.
 */
export function makeLedger(capUsd, onChange = () => {}, { spentBeforeMicros = 0 } = {}) {
  if (!Number.isFinite(capUsd) || capUsd <= 0) throw new Error('directions exam: the cap must be a dollar figure above 0');
  if (!Number.isSafeInteger(spentBeforeMicros) || spentBeforeMicros < 0) throw new Error('directions exam: the spend of earlier runs must be a whole number of millionths, 0 or more');
  const state = { capUsd, spentBeforeMicros, spentMicros: 0, reservedMicros: 0, modelMicros: 0, searchMicros: 0, calls: 0, searches: 0, notSent: [], lines: [] };
  const open = new Map();
  let n = 0;
  const changed = () => {
    try {
      onChange(state);
    } catch (err) {
      haltOn('ledger_not_saved');
      throw err;
    }
  };
  return {
    state,
    spentUsd: () => state.spentMicros / 1_000_000,
    openCalls: () => open.size,
    /**
     * The check and the setting aside, in one synchronous step. `by`: whose call it is (ids only).
     * @returns {{ refused: string } | { handle: number }}
     */
    take(what, largestUsd, by = {}) {
      if (!Number.isFinite(largestUsd) || largestUsd < 0) return { refused: 'no_price' };
      const largest = microsUp(largestUsd);
      if (state.spentBeforeMicros + state.spentMicros + state.reservedMicros + largest > micros(capUsd)) return { refused: 'cap_usd' };
      n += 1;
      open.set(n, { what, largest, by });
      state.reservedMicros += largest;
      changed();
      return { handle: n };
    },
    /** A call that ended: its real charge in, what was set aside for it out. A handle is settled once. */
    settle(handle, usd, more = {}) {
      const held = open.get(handle);
      if (!held) throw new Error('directions exam: a call was settled twice, or never set aside');
      open.delete(handle);
      const cost = micros(usd);
      state.reservedMicros -= held.largest;
      state.spentMicros += cost;
      if (held.what === 'model') { state.calls += 1; state.modelMicros += cost; } else { state.searches += 1; state.searchMicros += cost; }
      state.lines.push({ n: handle, what: held.what, ...held.by, ...more, micros: cost });
      changed();
    },
    notSent(what) { state.notSent.push(what); changed(); },
  };
}

// ── a model call's charges ──────────────────────────────────────────────────────────────────────────────────────────────

const priceOf = (model) => {
  const p = seam.prices && Object.hasOwn(seam.prices, String(model)) ? seam.prices[model] : null;
  return p && Number.isFinite(p.inputPerMTok) && Number.isFinite(p.outputPerMTok) ? p : null;
};

/** The largest charge one model attempt can make, in dollars; Infinity when its model has no price or no output ceiling. */
export function largestModelUsdOf(body) {
  const p = priceOf(body?.model);
  if (!p || !Number.isSafeInteger(body?.max_tokens) || body.max_tokens <= 0) return Infinity;
  const inputTokens = Buffer.byteLength(JSON.stringify(body), 'utf8') + FORMAT_ALLOWANCE_TOKENS;
  return (inputTokens * p.inputPerMTok + body.max_tokens * p.outputPerMTok) / 1_000_000;
}

/** What an answer cost, in dollars, or null when its counts or its price cannot be read. A cached token is never under-counted. */
export function realModelUsdOf(body, usage) {
  const p = priceOf(body?.model);
  if (!p || !usage) return null;
  return ((usage.input + 2 * usage.cacheWrite + usage.cacheRead) * p.inputPerMTok + usage.output * p.outputPerMTok) / 1_000_000;
}

/** Which of the form's calls a request is, by the fields its answer must hold: never by its order. */
export function kindOfBody(body) {
  const props = body?.output_config?.format?.schema?.properties ?? {};
  if (props.reading) return 'read';
  if (props.sellers) return 'area';
  if (props.links) return 'link';
  if (props.flow) return 'find';
  if (props.question && props.wrongIf) return props.findings ? 'fill' : 'retry';
  return isWordingCall(body) ? 'wording' : 'other'; // 'other': a call this harness does not know
}

const textOf = (response) => (Array.isArray(response?.content) ? response.content : []).filter((b) => b?.type === 'text').map((b) => b.text).join('');
/** Whose call this is, for the ledger's line: ids and counts only. */
const byOf = (now, kind) => ({
  kind, id: now?.kase?.id ?? null, part: now?.kase?.part ?? null, run: now?.kase?.run ?? null, attempt: now?.kase?.attempt ?? null, phase: now?.kase?.phase ?? null, sessionId: now?.form?.sessionId ?? null, stepId: now?.form?.stepId ?? null,
});

/** One model attempt, through the cap, recorded on its own case. `inner`: the SDK client's own `messages.create`. */
export async function sendThroughSeam(body, options, inner) {
  const now = contextNow();
  const kind = kindOfBody(body);
  const by = byOf(now, kind);
  const json = JSON.stringify(body);
  const largest = largestModelUsdOf(body);
  const sends = now?.kase?.sends ?? [];
  const rec = {
    n: sends.length + 1, at: new Date().toISOString(), kind, phase: by.phase, sessionId: by.sessionId, stepId: by.stepId, model: body?.model ?? null, bodySha256: sha256(json),
    bodyBytes: Buffer.byteLength(json, 'utf8'), largestUsd: Number.isFinite(largest) ? largest : null, sent: false,
  };
  sends.push(rec);
  // a call outside every case is not one this run makes: it is not sent, and the run stops
  const taken = !now ? { refused: 'no_case' } : seam.halt ? { refused: 'halted' } : seam.ledger.take('model', largest, by);
  if (taken.refused) {
    rec.notSent = taken.refused;
    if (taken.refused !== 'halted') haltOn(taken.refused);
    seam.ledger.notSent({ what: 'model', why: taken.refused, at: rec.at, ...by });
    throw Object.assign(new Error(`directions exam: model call not sent (${taken.refused})`), { status: NOT_SENT_STATUS, notSent: taken.refused });
  }
  const send = seam.transport === 'real' ? inner : seam.transport;
  if (typeof send !== 'function') { seam.ledger.settle(taken.handle, 0, { ended: 'no_transport' }); throw new Error('directions exam: no model transport set'); }
  rec.sent = true;
  let ticket = null;
  try {
    const call = withTicket(MODEL_HOST, async () => send(body, options));
    ticket = call.ticket;
    const response = await call.done;
    const usage = usageOf(response);
    const real = realModelUsdOf(body, usage);
    const charged = real ?? largest; // an answer with no readable counts is charged its largest
    // on the record first: a ledger that cannot be saved must not lose what was paid for
    rec.response = { stopReason: response?.stop_reason ?? null, usage, realUsd: real, chargedUsd: charged, text: textOf(response) };
    // the bound the cap rests on was wrong: nothing more is sent
    if (real !== null && real > largest) { rec.response.overLargest = true; haltOn('model_over_largest'); }
    seam.modelErrorsInARow = 0;
    seam.ledger.settle(taken.handle, charged, { ended: 'answered' });
    return response;
  } catch (err) {
    if (rec.response) throw err; // the ledger could not be saved after the answer: halted already
    // a key's value is taken out of the error's words before they are cut, so no part of one can be left at the cut
    rec.error = { status: Number.isInteger(err?.status) ? err.status : null, name: err?.name ?? null, message: scrubKeys(String(err?.message ?? err)).slice(0, 300) };
    // no answer from the API (a dropped connection, a timeout, an abort): it may still be billed, so its largest is
    // charged. An error with a status was refused by the API, and is not billed
    const charged = rec.error.status === null ? largest : 0;
    rec.error.chargedUsd = charged;
    const s = rec.error.status;
    if (s !== null && s >= 400 && s < 500 && s !== 429) haltOn(`model_${s}`); // the API refuses the run itself
    seam.modelErrorsInARow += 1;
    if (seam.modelErrorsInARow >= haltAfterOf(by).model) haltOn('model_errors_in_a_row');
    if (seam.halt) rec.error.halted = seam.halt;
    seam.ledger.settle(taken.handle, charged, { ended: s === null ? 'no_answer' : `status_${s}` });
    throw err;
  } finally {
    if (ticket) ticket.closed = true; // a ticket not used by this call is no later call's
  }
}

// ── a search's charges ──────────────────────────────────────────────────────────────────────────────────────────────────

/** One search, through the cap, recorded on its own case. `real`: exaClient.js's own queryExa. */
export async function searchThroughSeam(body, opts, real) {
  const now = contextNow();
  const by = byOf(now, 'search');
  const json = JSON.stringify(body);
  const searches = now?.kase?.searches ?? [];
  const rec = { n: searches.length + 1, at: new Date().toISOString(), phase: by.phase, sessionId: by.sessionId, stepId: by.stepId, bodySha256: sha256(json), query: body?.query ?? null, largestUsd: SEARCH_LARGEST_USD, sent: false };
  searches.push(rec);
  const taken = !now ? { refused: 'no_case' } : seam.halt ? { refused: 'halted' } : seam.ledger.take('search', SEARCH_LARGEST_USD, by);
  if (taken.refused) {
    // the halt stops the step's model call after it too: the app would otherwise go on to it with no search
    rec.notSent = taken.refused;
    if (taken.refused !== 'halted') haltOn(taken.refused);
    seam.ledger.notSent({ what: 'search', why: taken.refused, at: rec.at, ...by });
    throw new Error(`directions exam: search not sent (${taken.refused})`);
  }
  const send = seam.searchTransport === 'real' ? real : seam.searchTransport;
  if (typeof send !== 'function') { seam.ledger.settle(taken.handle, 0, { ended: 'no_transport' }); throw new Error('directions exam: no search transport set'); }
  rec.sent = true;
  let ticket = null;
  try {
    const call = withTicket(SEARCH_HOST, async () => send(body, opts));
    ticket = call.ticket;
    const out = await call.done;
    const reported = reportedSearchUsdOf(out);
    const charged = reported ?? SEARCH_LARGEST_USD; // nothing reported: charged its largest
    const results = Array.isArray(out?.results) ? out.results : [];
    rec.results = results.map((r) => ({ title: r?.title ?? null, url: r?.url ?? null, publishedDate: r?.publishedDate ?? null }));
    rec.reportedUsd = reported;
    rec.chargedUsd = charged;
    if (reported !== null && reported > SEARCH_LARGEST_USD) { rec.overLargest = true; haltOn('search_over_largest'); }
    seam.searchErrorsInARow = 0;
    seam.ledger.settle(taken.handle, charged, { ended: 'answered' });
    return out;
  } catch (err) {
    if (rec.results) throw err; // the ledger could not be saved after the answer: halted already
    // the search client's own wording: `Exa API error <status>: <the vendor's answer, cut at 200 characters>`. THE
    // VENDOR'S ANSWER IS LEFT OUT, of the record and of the error thrown on: a key sent back across that cut would leave
    // a part of itself behind. The status is kept, and the one word the route reads in an error's words ("timeout")
    const raw = String(err?.message ?? err);
    const m = /^Exa API error (\d{3})\b/.exec(raw);
    const thrown = m ? new Error(`Exa API error ${m[1]}${/timeout/i.test(raw) ? ' (timeout)' : ''}`) : err;
    rec.error = { message: m ? thrown.message : scrubKeys(raw).slice(0, 300) };
    // refused with a status: not billed. Ended with no answer: it may be, so its largest
    const noKey = /EXA_API_KEY not configured/.test(rec.error.message);
    const charged = m || noKey ? 0 : SEARCH_LARGEST_USD;
    rec.chargedUsd = charged;
    if (noKey) haltOn('search_no_key');
    else if (m && Number(m[1]) >= 400 && Number(m[1]) < 500 && Number(m[1]) !== 429) haltOn(`search_${m[1]}`);
    seam.searchErrorsInARow += 1;
    if (seam.searchErrorsInARow >= haltAfterOf(by).search) haltOn('search_errors_in_a_row');
    if (seam.halt) rec.error.halted = seam.halt;
    seam.ledger.settle(taken.handle, charged, { ended: m ? `status_${m[1]}` : 'no_answer' });
    // nothing else is blocked: the app's own step goes on after a failed search, and so do the run's other forms
    throw thrown;
  } finally {
    if (ticket) ticket.closed = true;
  }
}

// ── every request ───────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Wrap the global fetch. A request passes only to one of `allowHosts` (none in a dry run), only over https, and only
 * inside a call whose own ticket is for that host and not used yet, which it uses up. A refusal halts the run, and a
 * redirect is an error, never followed.
 */
export function installFetchGuard(allowHosts, target = globalThis) {
  const original = target.fetch;
  const tally = { allowed: 0, refused: [], hosts: {} };
  const refuse = (who, why) => {
    tally.refused.push(who);
    haltOn(why);
    throw new Error(`directions exam fetch guard: ${who} is refused`);
  };
  target.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url ?? String(input));
    let host = null;
    let https = false;
    try { const u = new URL(url); host = u.host; https = u.protocol === 'https:'; } catch { host = null; }
    tally.hosts[host ?? '?'] = (tally.hosts[host ?? '?'] || 0) + 1;
    if (!https || !allowHosts.includes(host)) refuse(host ?? 'an unreadable address', 'guard_refused');
    const ticket = contextNow()?.ticket ?? null;
    if (!ticket || ticket.host !== host || ticket.used || ticket.closed) refuse(`${host} with no cap check of its own`, 'guard_no_cap_check');
    ticket.used = true;
    tally.allowed += 1;
    return original(input, { ...init, redirect: 'error' });
  };
  return { tally, undo: () => { target.fetch = original; } };
}
