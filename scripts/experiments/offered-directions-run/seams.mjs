// scripts/experiments/offered-directions-run/seams.mjs
//
// Offered directions (pilot build S2), the run stop — THE SEAMS: the two places a request can leave the process (a model
// call, a search), each behind the dollar cap, each recorded; and the guard on every request.
//
// This folder is its own harness. It imports NOTHING from the research exam's folder (scripts/experiments/agent-evals/):
// that folder's modules read the exam's packs when they load. The method is the same; the code is this folder's own.
//
// THE CAP (the plan thread's ruling 8 of 23 Dec 2026). Before EVERY send, the real spend so far plus the largest charge
// the next call can make is checked against the cap. A call that does not fit is not sent, and nothing after it is sent
// either: the run halts, and the print says which texts did not run. THE SPEND SO FAR COUNTS EVERY REAL RUN of the run
// stop, not this process alone: a run starts from what the earlier real runs spent (run.mjs reads their ledgers), so a
// second run, a restart or a reworded text's two more runs all draw on the one cap.
//
//   a model call's largest charge   its request's bytes as input tokens (no text has more tokens than bytes), plus the
//                                   allowance the app's own ledger adds for the answer's format, at the model's input
//                                   price; and its whole output allowance at the output price. A model with no price
//                                   row has no largest charge, and is not sent.
//   a model call's real charge      the answer's own token counts at the same prices. An answer with no readable counts,
//                                   and a call that ended with no answer from the API (it may still be billed), is
//                                   charged its largest. A call the API refused with a status is charged nothing.
//   a search's largest charge       SEARCH_LARGEST_USD, six cents: an assumption (five times what the app's own ledger
//                                   set aside for a search when this was written; that number is not read here).
//                                   The vendor publishes no ceiling the harness can compute, so a search that reports
//                                   more than this halts the run.
//   a search's real charge          what the vendor reports for it; its largest when it reports nothing.
//   a call in flight                its largest charge is written to the ledger as reserved BEFORE it is sent, and
//                                   cleared when its real charge is known. A run that dies with a call in flight leaves
//                                   the reservation, and the next run counts it as spent.
//
// ONE CAP CHECK, ONE REQUEST. A cap check that passes hands out one ticket for its host. The guard on the process's
// fetch lets a request through only to one of the allowed hosts, only over https, only with that host's ticket, and it
// takes the ticket: a second request on one check (a retry inside the SDK, a stray call) is refused and halts the run.
// A redirect is never followed.
//
// Money is counted in millionths of a dollar, as whole numbers.

import { createHash } from 'node:crypto';
import { scrubKeys } from './runtime.mjs';

export const MODEL_HOST = 'api.anthropic.com';
export const SEARCH_HOST = 'api.exa.ai';
/** The only two hosts a real run may reach. A dry run may reach none. */
export const ALLOWED_HOSTS = Object.freeze([MODEL_HOST, SEARCH_HOST]);

/**
 * The run stop's cap, in dollars, OVER EVERY REAL RUN TOGETHER. A setting may lower it, never raise it. $8 for the first
 * run (the plan thread's ruling 8 of 23 Dec 2026); $10 since its page of 24 Dec 2026, section 4: the second run drives
 * the link step too, and what the first run spent still counts against it.
 */
export const CAP_USD = 10;
/**
 * Six cents: five times what the app's own ledger set aside for a search (0.012) when this was written. That number is
 * not read or pinned here (the ledger's modules are named only by the files its own census lists): an assumption, and
 * a search the vendor reports above it stops the run.
 */
export const SEARCH_LARGEST_USD = 0.06;
/** formSpend.js OUTPUT_FORMAT_ALLOWANCE_TOKENS (pinned in harness.test.js). */
export const FORMAT_ALLOWANCE_TOKENS = 3_000;
export const NOT_SENT_STATUS = 499;
export const HALT_AFTER_MODEL_ERRORS = 4;
export const HALT_AFTER_SEARCH_ERRORS = 3;

export const sha256 = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex');
const micros = (usd) => Math.round(usd * 1_000_000);

/** What the mocks and the driver share. One form at a time: nothing here is read by two requests at once. */
export const seam = {
  db: null, // the in-memory store of the form now running
  uid: null, // the run's one made-up player
  text: null, // the text of the form now running (the dry model answers from it)
  transport: null, // 'real', or the dry run's fake model
  searchTransport: null, // 'real', or the dry run's fake search
  ledger: null,
  prices: null, // the app's own price table (modelTurn.js MODEL_PRICES)
  sends: [],
  searches: [],
  logs: [],
  marketAsks: 0, // the form's price reads: none is expected before pass 1 ends (the area step, and the link step after it)
  halt: null, // why nothing more is sent
  blockNextModel: null,
  ticket: null, // the host one request may go to: handed out by a cap check that passed, taken by the guard
  modelErrorsInARow: 0,
  searchErrorsInARow: 0,
};

/** Forget one form's recordings. The halt and the ledger are the run's, and stay. */
export function resetRecording() {
  seam.sends = [];
  seam.searches = [];
  seam.logs = [];
  seam.marketAsks = 0;
  seam.blockNextModel = null;
  seam.ticket = null;
}
/** A new run: nothing recorded, nothing halted. */
export function resetRun() {
  resetRecording();
  seam.halt = null;
  seam.modelErrorsInARow = 0;
  seam.searchErrorsInARow = 0;
}
export const haltOn = (why) => { if (!seam.halt) seam.halt = why; };

// ── the ledger ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The run's spend against the cap. `spentBeforeMicros`: what the earlier real runs of the run stop spent; it counts
 * against the cap from the first call. `onChange` is called with the state after every change (the run saves it).
 */
export function makeLedger(capUsd, onChange = () => {}, { spentBeforeMicros = 0 } = {}) {
  if (!Number.isFinite(capUsd) || capUsd <= 0) throw new Error('offered run: the cap must be a dollar figure above 0');
  if (!Number.isSafeInteger(spentBeforeMicros) || spentBeforeMicros < 0) throw new Error('offered run: the spend of earlier runs must be a whole number of millionths, 0 or more');
  const state = { capUsd, spentBeforeMicros, spentMicros: 0, reservedMicros: 0, modelMicros: 0, searchMicros: 0, calls: 0, searches: 0, notSent: [] };
  const changed = () => onChange(state);
  return {
    state,
    /** This run's own spend. */
    spentUsd: () => state.spentMicros / 1_000_000,
    /** Why the next call may not be sent, or null: every real run's spend so far plus its largest charge must fit under the cap. */
    refuse(largestUsd) {
      if (!Number.isFinite(largestUsd) || largestUsd < 0) return 'no_price';
      return state.spentBeforeMicros + state.spentMicros + micros(largestUsd) > micros(capUsd) ? 'cap_usd' : null;
    },
    /** A call about to be sent: its largest charge is on the saved ledger while it is in flight. */
    reserve(largestUsd) { state.reservedMicros = micros(largestUsd); changed(); },
    model(usd) { state.calls += 1; state.modelMicros += micros(usd); state.spentMicros += micros(usd); state.reservedMicros = 0; changed(); },
    search(usd) { state.searches += 1; state.searchMicros += micros(usd); state.spentMicros += micros(usd); state.reservedMicros = 0; changed(); },
    notSent(what) { state.notSent.push(what); changed(); },
  };
}

// ── a model call's charges ──────────────────────────────────────────────────────────────────────────────────────────────

const priceOf = (model) => {
  const p = seam.prices?.[model];
  return p && Number.isFinite(p.inputPerMTok) && Number.isFinite(p.outputPerMTok) ? p : null;
};

/** The largest charge one model attempt can make, in dollars; Infinity when its model has no price or no output ceiling. */
export function largestModelUsdOf(body) {
  const p = priceOf(body?.model);
  if (!p || !Number.isSafeInteger(body?.max_tokens) || body.max_tokens <= 0) return Infinity;
  const inputTokens = Buffer.byteLength(JSON.stringify(body), 'utf8') + FORMAT_ALLOWANCE_TOKENS;
  return (inputTokens * p.inputPerMTok + body.max_tokens * p.outputPerMTok) / 1_000_000;
}

const count = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : null);
/** An answer's token counts, or null when they cannot be read. Cached tokens, if a request ever carried any, are counted. */
export function usageOf(response) {
  const u = response?.usage;
  const input = count(u?.input_tokens);
  const output = count(u?.output_tokens);
  if (input === null || output === null) return null;
  return { input, output, cacheWrite: count(u?.cache_creation_input_tokens) ?? 0, cacheRead: count(u?.cache_read_input_tokens) ?? 0 };
}

/** What an answer cost, in dollars, or null when its counts or its price cannot be read. A cached token is never under-counted. */
export function realModelUsdOf(body, usage) {
  const p = priceOf(body?.model);
  if (!p || !usage) return null;
  // a cache write is priced above plain input and a cache read below it: counted at twice and at once the input price
  return ((usage.input + 2 * usage.cacheWrite + usage.cacheRead) * p.inputPerMTok + usage.output * p.outputPerMTok) / 1_000_000;
}

const textOf = (response) => (Array.isArray(response?.content) ? response.content : []).filter((b) => b?.type === 'text').map((b) => b.text).join('');

/** One model attempt, through the cap, recorded. `inner`: the SDK client's own `messages.create`. */
export async function sendThroughSeam(body, options, inner) {
  const json = JSON.stringify(body);
  const largest = largestModelUsdOf(body);
  const rec = { n: seam.sends.length + 1, at: new Date().toISOString(), model: body?.model ?? null, bodySha256: sha256(json), bodyBytes: Buffer.byteLength(json, 'utf8'), largestUsd: Number.isFinite(largest) ? largest : null, sent: false };
  seam.sends.push(rec);
  const refusal = (seam.halt ? 'halted' : null) ?? seam.blockNextModel ?? seam.ledger.refuse(largest);
  if (refusal) {
    seam.blockNextModel = null;
    rec.notSent = refusal;
    seam.ledger.notSent({ what: 'model', why: refusal, at: rec.at });
    if (refusal === 'cap_usd' || refusal === 'no_price') haltOn(refusal);
    throw Object.assign(new Error(`offered run: model call not sent (${refusal})`), { status: NOT_SENT_STATUS, notSent: refusal });
  }
  const send = seam.transport === 'real' ? inner : seam.transport;
  if (typeof send !== 'function') throw new Error('offered run: no model transport set');
  rec.sent = true;
  seam.ledger.reserve(largest);
  seam.ticket = MODEL_HOST;
  try {
    const response = await send(body, options);
    const usage = usageOf(response);
    const real = realModelUsdOf(body, usage);
    const charged = real ?? largest; // an answer with no readable counts is charged its largest
    seam.ledger.model(charged);
    rec.response = { stopReason: response?.stop_reason ?? null, usage, realUsd: real, chargedUsd: charged, text: textOf(response) };
    // the bound the cap rests on was wrong: nothing more is sent
    if (real !== null && real > largest) { rec.response.overLargest = true; haltOn('model_over_largest'); }
    seam.modelErrorsInARow = 0;
    return response;
  } catch (err) {
    // a key's value is taken out of the error's words before they are cut, so no part of one can be left at the cut
    rec.error = { status: Number.isInteger(err?.status) ? err.status : null, name: err?.name ?? null, message: scrubKeys(String(err?.message ?? err)).slice(0, 300) };
    // no answer from the API (a dropped connection, a timeout, an abort): it may still be billed, so its largest is
    // charged. An error with a status was refused by the API, and is not billed
    const charged = rec.error.status === null ? largest : 0;
    rec.error.chargedUsd = charged;
    seam.ledger.model(charged);
    const s = rec.error.status;
    if (s !== null && s >= 400 && s < 500 && s !== 429) haltOn(`model_${s}`); // the API refuses the run itself
    seam.modelErrorsInARow += 1;
    if (seam.modelErrorsInARow >= HALT_AFTER_MODEL_ERRORS) haltOn('model_errors_in_a_row');
    if (seam.halt) rec.error.halted = seam.halt;
    throw err;
  } finally {
    seam.ticket = null; // a ticket not used by this call is no later call's
  }
}

// ── a search's charges ──────────────────────────────────────────────────────────────────────────────────────────────────

/** What the vendor reported a search cost, in dollars, or null when it reported nothing readable. */
export function reportedSearchUsdOf(out) {
  const c = out?.costDollars;
  const usd = Number.isFinite(c?.total) ? c.total : (Number.isFinite(c) ? c : null);
  return usd !== null && usd >= 0 ? usd : null;
}

/** One search, through the cap, recorded. `real`: exaClient.js's own queryExa. */
export async function searchThroughSeam(body, opts, real) {
  const json = JSON.stringify(body);
  const rec = { n: seam.searches.length + 1, at: new Date().toISOString(), bodySha256: sha256(json), query: body?.query ?? null, largestUsd: SEARCH_LARGEST_USD, sent: false };
  seam.searches.push(rec);
  // a search is refused only once the run has halted, or by the cap, which halts it: either way the step's model call
  // after it is refused as halted, and is not sent either
  const refusal = (seam.halt ? 'halted' : null) ?? seam.ledger.refuse(SEARCH_LARGEST_USD);
  if (refusal) {
    rec.notSent = refusal;
    seam.ledger.notSent({ what: 'search', why: refusal, at: rec.at });
    haltOn(refusal);
    throw new Error(`offered run: search not sent (${refusal})`);
  }
  const send = seam.searchTransport === 'real' ? real : seam.searchTransport;
  if (typeof send !== 'function') throw new Error('offered run: no search transport set');
  rec.sent = true;
  seam.ledger.reserve(SEARCH_LARGEST_USD);
  seam.ticket = SEARCH_HOST;
  try {
    const out = await send(body, opts);
    const reported = reportedSearchUsdOf(out);
    const charged = reported ?? SEARCH_LARGEST_USD; // nothing reported: charged its largest
    seam.ledger.search(charged);
    const results = Array.isArray(out?.results) ? out.results : [];
    rec.results = results.map((r) => ({ title: r?.title ?? null, url: r?.url ?? null, publishedDate: r?.publishedDate ?? null }));
    rec.reportedUsd = reported;
    rec.chargedUsd = charged;
    if (reported !== null && reported > SEARCH_LARGEST_USD) { rec.overLargest = true; haltOn('search_over_largest'); }
    seam.searchErrorsInARow = 0;
    return out;
  } catch (err) {
    // exaClient.js's own wording: `Exa API error <status>: <the vendor's answer, cut at 200 characters>`, `EXA_API_KEY not
    // configured`. THE VENDOR'S ANSWER IS LEFT OUT, of the record and of the error thrown on to the route: the client cut
    // it short before a key's value could be taken out of it whole, so a key the vendor sent back across that cut would
    // leave a part of itself behind. The status is kept, and so is the one word the route reads in an error's words
    // ("timeout": retrieval.js names the failure by it) when the client's words held it, so the route names the failure
    // as it would have
    const raw = String(err?.message ?? err);
    const m = /^Exa API error (\d{3})\b/.exec(raw);
    const thrown = m ? new Error(`Exa API error ${m[1]}${/timeout/i.test(raw) ? ' (timeout)' : ''}`) : err;
    rec.error = { message: m ? thrown.message : scrubKeys(raw).slice(0, 300) };
    // a search the vendor refused with a status is not billed; one that ended with no answer may be, and is charged its
    // largest
    const noKey = /EXA_API_KEY not configured/.test(rec.error.message);
    const charged = m || noKey ? 0 : SEARCH_LARGEST_USD;
    rec.chargedUsd = charged;
    seam.ledger.search(charged);
    if (noKey) haltOn('search_no_key');
    else if (m && Number(m[1]) >= 400 && Number(m[1]) < 500 && Number(m[1]) !== 429) haltOn(`search_${m[1]}`);
    seam.searchErrorsInARow += 1;
    if (seam.searchErrorsInARow >= HALT_AFTER_SEARCH_ERRORS) haltOn('search_errors_in_a_row');
    // the step's model call after a failed search is not sent: the form can no longer count
    seam.blockNextModel = 'search_failed';
    if (seam.halt) rec.error.halted = seam.halt;
    throw thrown;
  } finally {
    seam.ticket = null;
  }
}

// ── every request ───────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Wrap the global fetch. A request passes only to one of `allowHosts` (none in a dry run), only over https, and only
 * with the ticket a cap check handed out for that host, which it uses up. Every request is counted, a refusal halts the
 * run, and a redirect is an error, never followed.
 */
export function installFetchGuard(allowHosts, target = globalThis) {
  const original = target.fetch;
  const tally = { allowed: 0, refused: [], hosts: {} };
  const refuse = (who, why) => {
    tally.refused.push(who);
    haltOn(why);
    throw new Error(`offered run fetch guard: ${who} is refused`);
  };
  target.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url ?? String(input));
    let host = null;
    let https = false;
    try { const u = new URL(url); host = u.host; https = u.protocol === 'https:'; } catch { host = null; }
    tally.hosts[host ?? '?'] = (tally.hosts[host ?? '?'] || 0) + 1;
    if (!https || !allowHosts.includes(host)) refuse(host ?? 'an unreadable address', 'guard_refused');
    if (seam.ticket !== host) refuse(`${host} with no cap check of its own`, 'guard_no_cap_check');
    seam.ticket = null;
    tally.allowed += 1;
    return original(input, { ...init, redirect: 'error' });
  };
  return { tally, undo: () => { target.fetch = original; } };
}
