// scripts/connections/money.mjs
//
// Connections, first build: THE MONEY AND THE HOSTS. The three places a request can leave the process (a model call, a
// search, a read from the price vendor), each behind the dollar cap, each recorded; and the guard on every request. The
// method is the offered directions' run stop's; the code is this folder's own, and nothing is imported from that folder.
//
// THE CAP: $6 over every real run of this build together (the plan thread's page of 30 Dec 2026). Before EVERY send, the
// real spend so far plus the largest charge the next call can make is checked against it. A call that does not fit is
// not sent, and nothing after it is sent either: the run ends. The spend so far counts every real run, not this process
// alone: a run starts from what the earlier real runs spent (run.mjs reads their ledgers).
//
//   a model call's largest charge   its request's bytes as input tokens (no text has more tokens than bytes), plus an
//                                   allowance for the answer's form, at the model's input price; and its whole output
//                                   allowance at the output price. A model with no price row is not sent.
//   a model call's real charge      the answer's own token counts at the same prices. An answer with no readable counts,
//                                   and a call that ended with no answer from the API (it may still be billed), is
//                                   charged its largest. A call the API refused with a status is charged nothing.
//   a search's largest charge       SEARCH_LARGEST_USD, six cents: an assumption. The vendor publishes no ceiling this
//                                   can compute, so a search that reports more than this ends the run.
//   a search's real charge          what the vendor reports for it; its largest when it reports nothing.
//   a read from the price vendor    no dollars: it is paid by the month and counted in requests. It still passes through
//                                   here, so it is counted and takes its own turn at the guard.
//   a call in flight                its largest charge is written to the ledger as set aside BEFORE it is sent, and
//                                   cleared when its real charge is known. A run that dies with a call in flight leaves
//                                   it, and the next run counts it as spent.
//
// ONE MONEY CHECK, ONE REQUEST. A check that passes hands out one ticket for its host. The guard on the process's fetch
// lets a request through only to one of the allowed hosts, only over https, only with that host's ticket, and it takes
// the ticket: a second request on one check (a retry inside a client, a stray call) is refused and ends the run. A
// redirect is never followed.
//
// Money is counted in millionths of a dollar, as whole numbers.

import { createHash } from 'node:crypto';
import { scrubKeys } from './runtime.mjs';

export const MODEL_HOST = 'api.anthropic.com';
export const SEARCH_HOST = 'api.exa.ai';
export const VENDOR_HOST = 'eodhd.com';
/** The only three hosts a real run may reach. A dry run may reach none. */
export const ALLOWED_HOSTS = Object.freeze([MODEL_HOST, SEARCH_HOST, VENDOR_HOST]);

/** The cap, in dollars, OVER EVERY REAL RUN TOGETHER. A setting may lower it, never raise it. */
export const CAP_USD = 6;
/** Six cents: an assumption, several times what one search has cost the app. A search the vendor reports above it ends the run. */
export const SEARCH_LARGEST_USD = 0.06;
/** Tokens set aside for the answer's form, which the API adds to a request's input. An assumption, as the app's own ledger makes it. */
export const FORMAT_ALLOWANCE_TOKENS = 3_000;
export const NOT_SENT_STATUS = 499;
export const HALT_AFTER_MODEL_ERRORS = 4;
export const HALT_AFTER_SEARCH_ERRORS = 3;
export const HALT_AFTER_VENDOR_ERRORS = 5;

export const sha256 = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex');
const micros = (usd) => Math.round(usd * 1_000_000);

// ── the ledger ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The run's spend against the cap. `spentBeforeMicros`: what the earlier real runs spent; it counts against the cap from
 * the first call. `onChange` is called with the state after every change (the run saves it).
 */
export function makeLedger(capUsd, onChange = () => {}, { spentBeforeMicros = 0 } = {}) {
  if (!Number.isFinite(capUsd) || capUsd <= 0) throw new Error('connections run: the cap must be a dollar figure above 0');
  if (!Number.isSafeInteger(spentBeforeMicros) || spentBeforeMicros < 0) throw new Error('connections run: the spend of earlier runs must be a whole number of millionths, 0 or more');
  const state = { capUsd, spentBeforeMicros, spentMicros: 0, reservedMicros: 0, modelMicros: 0, searchMicros: 0, calls: 0, searches: 0, vendorReads: 0, notSent: [] };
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
    vendor() { state.vendorReads += 1; state.reservedMicros = 0; changed(); },
    notSent(what) { state.notSent.push(what); changed(); },
  };
}

// ── a model call's charges ──────────────────────────────────────────────────────────────────────────────────────────────

const priceOf = (prices, model) => {
  const p = prices?.[model];
  return p && Number.isFinite(p.inputPerMTok) && Number.isFinite(p.outputPerMTok) ? p : null;
};

/** The largest charge one model attempt can make, in dollars; Infinity when its model has no price or no output ceiling. */
export function largestModelUsdOf(body, prices) {
  const p = priceOf(prices, body?.model);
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
export function realModelUsdOf(body, usage, prices) {
  const p = priceOf(prices, body?.model);
  if (!p || !usage) return null;
  return ((usage.input + 2 * usage.cacheWrite + usage.cacheRead) * p.inputPerMTok + usage.output * p.outputPerMTok) / 1_000_000;
}

/** What the vendor reported a search cost, in dollars, or null when it reported nothing readable. */
export function reportedSearchUsdOf(out) {
  const c = out?.costDollars;
  const usd = Number.isFinite(c?.total) ? c.total : (Number.isFinite(c) ? c : null);
  return usd !== null && usd >= 0 ? usd : null;
}

// ── the seams ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The run's three ways out, each through the cap and recorded.
 * @param {object} p
 * @param {object} p.ledger     makeLedger's
 * @param {object} p.prices     the app's own price table (modelTurn.js MODEL_PRICES)
 * @param {'real'|Function} p.model   'real', or the dry run's made-up model: (body, options) => response
 * @param {'real'|Function} p.search  'real', or the dry run's made-up search: (body, opts) => { results, costDollars }
 * @param {'real'|Function} p.vendor  'real', or the dry run's made-up price vendor: (symbol) => its answer
 * @param {object} [p.keys]     where a key's value is looked up to be taken out of an error's words
 */
export function makeSeam({ ledger, prices, model, search, vendor, keys = process.env }) {
  const seam = {
    ledger,
    halt: null, // why nothing more is sent
    ticket: null, // the host one request may go to: handed out by a money check that passed, taken by the guard
    sends: [],
    searches: [],
    reads: [],
    modelErrorsInARow: 0,
    searchErrorsInARow: 0,
    vendorErrorsInARow: 0,
    haltOn(why) { if (!seam.halt) seam.halt = why; },

    /** One model attempt. `inner`: the SDK client's own `messages.create`. */
    async sendModel(body, options, inner) {
      const json = JSON.stringify(body);
      const largest = largestModelUsdOf(body, prices);
      const rec = { n: seam.sends.length + 1, at: new Date().toISOString(), model: body?.model ?? null, bodySha256: sha256(json), bodyBytes: Buffer.byteLength(json, 'utf8'), largestUsd: Number.isFinite(largest) ? largest : null, sent: false };
      seam.sends.push(rec);
      const refusal = (seam.halt ? 'halted' : null) ?? ledger.refuse(largest);
      if (refusal) {
        rec.notSent = refusal;
        ledger.notSent({ what: 'model', why: refusal, at: rec.at });
        if (refusal === 'cap_usd' || refusal === 'no_price') seam.haltOn(refusal);
        throw Object.assign(new Error(`connections run: model call not sent (${refusal})`), { status: NOT_SENT_STATUS, notSent: refusal });
      }
      const send = model === 'real' ? inner : model;
      if (typeof send !== 'function') throw new Error('connections run: no model to send to');
      rec.sent = true;
      ledger.reserve(largest);
      seam.ticket = MODEL_HOST;
      try {
        const response = await send(body, options);
        const usage = usageOf(response);
        const real = realModelUsdOf(body, usage, prices);
        const charged = real ?? largest; // an answer with no readable counts is charged its largest
        ledger.model(charged);
        rec.response = { stopReason: response?.stop_reason ?? null, usage, realUsd: real, chargedUsd: charged };
        // the bound the cap rests on was wrong: nothing more is sent
        if (real !== null && real > largest) { rec.response.overLargest = true; seam.haltOn('model_over_largest'); }
        seam.modelErrorsInARow = 0;
        return response;
      } catch (err) {
        // a key's value is taken out of the error's words before they are cut, so no part of one can be left at the cut
        rec.error = { status: Number.isInteger(err?.status) ? err.status : null, name: err?.name ?? null, message: scrubKeys(String(err?.message ?? err), keys).slice(0, 300) };
        // no answer from the API (a dropped connection, a timeout): it may still be billed, so its largest is charged.
        // An error with a status was refused by the API, and is not billed
        const charged = rec.error.status === null ? largest : 0;
        rec.error.chargedUsd = charged;
        ledger.model(charged);
        const s = rec.error.status;
        if (s !== null && s >= 400 && s < 500 && s !== 429) seam.haltOn(`model_${s}`); // the API refuses the run itself
        seam.modelErrorsInARow += 1;
        if (seam.modelErrorsInARow >= HALT_AFTER_MODEL_ERRORS) seam.haltOn('model_errors_in_a_row');
        throw err;
      } finally {
        seam.ticket = null; // a ticket not used by this call is no later call's
      }
    },

    /** One search. `inner`: exaClient.js's own queryExa. */
    async sendSearch(body, opts, inner) {
      const json = JSON.stringify(body);
      const rec = { n: seam.searches.length + 1, at: new Date().toISOString(), bodySha256: sha256(json), largestUsd: SEARCH_LARGEST_USD, sent: false };
      seam.searches.push(rec);
      const refusal = (seam.halt ? 'halted' : null) ?? ledger.refuse(SEARCH_LARGEST_USD);
      if (refusal) {
        rec.notSent = refusal;
        ledger.notSent({ what: 'search', why: refusal, at: rec.at });
        seam.haltOn(refusal);
        throw Object.assign(new Error(`connections run: search not sent (${refusal})`), { notSent: refusal });
      }
      const send = search === 'real' ? inner : search;
      if (typeof send !== 'function') throw new Error('connections run: no search to send to');
      rec.sent = true;
      ledger.reserve(SEARCH_LARGEST_USD);
      seam.ticket = SEARCH_HOST;
      try {
        const out = await send(body, opts);
        const reported = reportedSearchUsdOf(out);
        const charged = reported ?? SEARCH_LARGEST_USD; // nothing reported: charged its largest
        ledger.search(charged);
        rec.reportedUsd = reported;
        rec.chargedUsd = charged;
        rec.results = Array.isArray(out?.results) ? out.results.length : 0;
        if (reported !== null && reported > SEARCH_LARGEST_USD) { rec.overLargest = true; seam.haltOn('search_over_largest'); }
        seam.searchErrorsInARow = 0;
        return out;
      } catch (err) {
        // exaClient.js's own wording: `Exa API error <status>: <the vendor's answer, cut at 200 characters>`. THE VENDOR'S
        // ANSWER IS LEFT OUT of the record and of the error thrown on: the client cut it short before a key's value could
        // be taken out of it whole, so a key sent back across that cut would leave a part of itself behind
        const raw = String(err?.message ?? err);
        const m = /^Exa API error (\d{3})\b/.exec(raw);
        const noKey = /EXA_API_KEY not configured/.test(raw);
        const words = m ? `Exa API error ${m[1]}` : noKey ? 'EXA_API_KEY not configured' : /timeout/i.test(raw) ? 'Exa timeout' : 'the search ended with no answer';
        rec.error = { message: words };
        // a search the vendor refused with a status is not billed; one that ended with no answer may be
        const charged = m || noKey ? 0 : SEARCH_LARGEST_USD;
        rec.chargedUsd = charged;
        ledger.search(charged);
        if (noKey) seam.haltOn('search_no_key');
        else if (m && Number(m[1]) >= 400 && Number(m[1]) < 500 && Number(m[1]) !== 429) seam.haltOn(`search_${m[1]}`);
        seam.searchErrorsInARow += 1;
        if (seam.searchErrorsInARow >= HALT_AFTER_SEARCH_ERRORS) seam.haltOn('search_errors_in_a_row');
        throw new Error(words);
      } finally {
        seam.ticket = null;
      }
    },

    /** One read of a company from the price vendor. `inner`: (symbol) => its answer; it throws with a `status` when the vendor refuses. */
    async readVendor(symbol, inner) {
      const rec = { n: seam.reads.length + 1, at: new Date().toISOString(), symbol, sent: false };
      seam.reads.push(rec);
      const refusal = (seam.halt ? 'halted' : null) ?? ledger.refuse(0);
      if (refusal) {
        rec.notSent = refusal;
        ledger.notSent({ what: 'vendor', why: refusal, at: rec.at });
        throw Object.assign(new Error(`connections run: read from the price vendor not sent (${refusal})`), { notSent: refusal });
      }
      const send = vendor === 'real' ? inner : vendor;
      if (typeof send !== 'function') throw new Error('connections run: no price vendor to read from');
      rec.sent = true;
      ledger.reserve(0);
      seam.ticket = VENDOR_HOST;
      try {
        const out = await send(symbol);
        ledger.vendor();
        seam.vendorErrorsInARow = 0;
        return out;
      } catch (err) {
        // the error's own words are never kept: a client can put the address it asked, which carries the key, into them
        const status = Number.isInteger(err?.status) ? err.status : null;
        rec.error = { status };
        ledger.vendor();
        if (status === 401 || status === 402 || status === 403) seam.haltOn(`vendor_${status}`); // the vendor refuses the run itself
        seam.vendorErrorsInARow += 1;
        if (seam.vendorErrorsInARow >= HALT_AFTER_VENDOR_ERRORS) seam.haltOn('vendor_errors_in_a_row');
        throw Object.assign(new Error(status === null ? 'the price vendor gave no answer' : `the price vendor answered with status ${status}`), { status });
      } finally {
        seam.ticket = null;
      }
    },
  };
  return seam;
}

// ── every request ───────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Wrap the process's fetch. A request passes only to one of `allowHosts` (none in a dry run), only over https, and only
 * with the ticket a money check handed out for that host, which it uses up. Every request is counted, a refusal ends
 * the run, and a redirect is an error, never followed. The address of a refused request is never kept: its host alone.
 */
export function installFetchGuard(seam, allowHosts, target = globalThis) {
  const original = target.fetch;
  const tally = { allowed: 0, refused: [], hosts: {} };
  const refuse = (who, why) => {
    tally.refused.push(who);
    seam.haltOn(why);
    throw new Error(`connections run fetch guard: ${who} is refused`);
  };
  target.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url ?? String(input));
    let host = null;
    let https = false;
    try { const u = new URL(url); host = u.host; https = u.protocol === 'https:'; } catch { host = null; }
    tally.hosts[host ?? '?'] = (tally.hosts[host ?? '?'] || 0) + 1;
    if (!https || !allowHosts.includes(host)) refuse(host ?? 'an unreadable address', 'guard_refused');
    if (seam.ticket !== host) refuse(`${host} with no money check of its own`, 'guard_no_money_check');
    seam.ticket = null;
    tally.allowed += 1;
    return original(input, { ...init, redirect: 'error' });
  };
  return { tally, undo: () => { target.fetch = original; } };
}
