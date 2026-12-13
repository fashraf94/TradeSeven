// scripts/experiments/agent-evals/e2-research-exam/seams.mjs
//
// E2 — WHERE THE EXAM MEETS THE ROUTE'S OUTSIDE WORLD (prompt §3, §4, §7). One shared state object (`seam`) that the
// exam's module mocks (mocks.mjs) and the harness both read:
//
//   THE MODEL     every request the route's own modelTurn.js builds reaches `sendThroughSeam` through the SDK client's
//                 `messages.create` (mocks.mjs wraps the class; modelTurn.js runs unchanged, its own client, its own
//                 one transport retry). Each ATTEMPT is recorded with its exact body and that body's SHA-256 (for E3),
//                 checked against the caps and the window before it is sent, and priced after by modelTurn.js costUsd.
//                 A refused attempt is not sent: the seam throws an error carrying HTTP status 499, so runTurn neither
//                 retries it (a status that is not 529) nor counts it as sent here.
//   THE SEARCH    every Exa /search the route's retrieval.js makes reaches `searchThroughSeam` through exaClient.js
//                 `queryExa`. A refused search is not sent, and the model call the route makes after it is refused too
//                 (retrieve() never throws, so the route would go on to the model without its search).
//   THE LOG       the shadow log's records (usage, cost, attempts, outcome, validation notes) — mocks.mjs.
//   THE VALIDATOR validateBuildTurn is wrapped to record what it was handed and what it answered (for E3); it runs
//                 unchanged and its answer is returned as is.
//
// The dry run's fake model and fake search live here too.

import { createHash } from 'node:crypto';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { CASES } from './definitions.mjs';

export const sha256 = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex');
export const NOT_SENT_STATUS = 499;

export const seam = {
  db: null,
  uid: null,
  logs: [],
  sends: [],
  searches: [],
  validations: [],
  /** 'real' (the SDK's own create) or a function (body, options) => response. */
  transport: null,
  /** 'real' (exaClient's own queryExa) or a function (body, opts) => { results, costDollars }. */
  searchTransport: null,
  ledger: null,
  /** The window and the bench's lock, read before every send: null (or true) to send, else why not (false reads 'window'). */
  canSend: () => null,
  blockNextModel: null,
  /**
   * THE HALT — sticky for the whole run once set (only the run's start clears it): every later attempt and search is
   * refused 'halted'. Set when the API refuses the run itself (a 4xx other than 429: a bad key, no credit, an unknown
   * model; Exa's 4xx or a missing key), when the network guard refuses a host, or after HALT_AFTER_ERRORS attempts of one
   * model (or HALT_AFTER_SEARCH_ERRORS searches) in a row came back with an error. A run that halts stops for the founder.
   * The count is kept per model: an answer from Haiku never clears Sonnet's count (review E2F-1).
   */
  halt: null,
  modelErrorsInARow: {},
  searchErrorsInARow: 0,
  /**
   * modelTurn.js's own MODEL_PRICES and costUsd, set by the caller after its imports (this module never imports
   * modelTurn.js: the SDK's mock factory imports this module, and modelTurn.js imports the SDK).
   */
  pricing: null,
  /**
   * The research form's sittings only (beta task 1.2, ruling R4): formMarket.js's two reads, answered from the sitting's
   * saved market snapshot (formSeams.mjs marketOfSnapshot). Unset, the form's mock answers that nothing was read.
   */
  market: null,
  /**
   * The wider list's switch as the exam holds it (beta task 1.3, the founder's ruling 3): SHARED_RESEARCH_UNIVERSE_MODE,
   * read through the exam's flags mock (mocks.mjs heldFlags) in place of the literal on main. 'founder' is the state every
   * sitting before task 1.3 ran under, and every test row reads it unless the row sets another; a research-list sitting
   * (formDefinitions.mjs `universe: 'on'`) holds 'on' while it runs (run.mjs runExam sets it, then puts 'founder' back).
   */
  universeMode: 'founder',
};
/** The value the exam holds the wider list's switch at, unless a sitting holds another (seam.universeMode). */
export const HELD_UNIVERSE_MODE = 'founder';

/** Clear what one investigation records (the ledger, the transports and the halt stay). */
export function resetRecording() {
  seam.logs = [];
  seam.sends = [];
  seam.searches = [];
  seam.validations = [];
  seam.blockNextModel = null;
}

export const HALT_AFTER_ERRORS = 4; // attempts of one model in a row with an error: two turns that each failed their one retry
export const HALT_AFTER_SEARCH_ERRORS = 3;
/** Clear the halt and its counters: the start of a run (and of a test row). */
export function resetHalt() {
  seam.halt = null;
  seam.modelErrorsInARow = {};
  seam.searchErrorsInARow = 0;
}
const haltOn = (why) => { if (!seam.halt) seam.halt = why; };

/** The send gate's answer as a reason: null to send. */
const gateOf = () => {
  const g = seam.canSend();
  if (g === true || g === null || g === undefined) return null;
  return typeof g === 'string' ? g : 'window';
};

// ── the ledger (prompt §7) ──────────────────────────────────────────────────────────────────────────────────────────────

/** The caps' ledger. `state` is plain data (saved between invocations); `onChange` is called after every change. */
export function makeLedger(caps, initial = null, onChange = () => {}) {
  for (const k of ['calls', 'usd', 'searches']) {
    if (!Number.isFinite(caps?.[k]) || caps[k] < 0) throw new Error(`e2: cap ${k} must be a finite number of at least 0`);
  }
  const state = { calls: 0, usd: 0, searches: 0, exaUsd: 0, notSent: [], ...(initial ?? {}) };
  const changed = () => onChange(state);
  return {
    caps,
    state,
    /** Is there room for an action's worst case? */
    room(need) {
      if (state.calls + need.calls > caps.calls) return 'cap_calls';
      if (state.usd + need.usd > caps.usd + 1e-9) return 'cap_usd';
      if (state.searches + need.searches > caps.searches) return 'cap_searches';
      return null;
    },
    refuseCall(worstUsd) {
      if (state.calls + 1 > caps.calls) return 'cap_calls';
      if (state.usd + worstUsd > caps.usd + 1e-9) return 'cap_usd';
      return null;
    },
    refuseSearch() { return state.searches + 1 > caps.searches ? 'cap_searches' : null; },
    call() { state.calls += 1; changed(); },
    spend(usd) { state.usd = Math.round((state.usd + usd) * 1e6) / 1e6; changed(); },
    search() { state.searches += 1; changed(); },
    searchSpend(usd) { if (Number.isFinite(usd)) { state.exaUsd = Math.round((state.exaUsd + usd) * 1e6) / 1e6; changed(); } },
    notSent(what) { state.notSent.push(what); changed(); },
  };
}

/** An attempt's worst cost: its body's bytes / 3 as input tokens (a generous count) and its whole output allowance. */
export function worstUsdOf(body) {
  const p = seam.pricing?.MODEL_PRICES?.[body?.model];
  if (!p) return Infinity;
  const inputTokens = Math.ceil(Buffer.byteLength(JSON.stringify({ s: body.system, m: body.messages, o: body.output_config }), 'utf8') / 3);
  return (inputTokens * p.inputPerMTok + (body.max_tokens ?? 0) * p.outputPerMTok) / 1_000_000;
}

// ── the model seam ──────────────────────────────────────────────────────────────────────────────────────────────────────

const textOf = (response) => (Array.isArray(response?.content) ? response.content : []).filter((b) => b?.type === 'text').map((b) => b.text).join('');
const usageOf = (response) => (Number.isSafeInteger(response?.usage?.input_tokens) && Number.isSafeInteger(response?.usage?.output_tokens)
  ? { input: response.usage.input_tokens, output: response.usage.output_tokens } : null);

/** One model attempt, through the caps and the window, recorded. `inner`: the SDK client's own `messages.create`. */
export async function sendThroughSeam(body, options, inner) {
  const json = JSON.stringify(body);
  const rec = { n: seam.sends.length + 1, at: new Date().toISOString(), model: body?.model ?? null, bodySha256: sha256(json), body: JSON.parse(json), sent: false };
  seam.sends.push(rec);
  const refusal = (seam.halt ? 'halted' : null) ?? seam.blockNextModel ?? gateOf() ?? seam.ledger?.refuseCall(worstUsdOf(body)) ?? null;
  if (refusal) {
    seam.blockNextModel = null;
    rec.notSent = refusal;
    seam.ledger?.notSent({ what: 'model', model: rec.model, why: refusal, at: rec.at });
    throw Object.assign(new Error(`e2: model call not sent (${refusal})`), { status: NOT_SENT_STATUS, e2NotSent: refusal });
  }
  seam.ledger?.call();
  rec.sent = true;
  const send = seam.transport === 'real' ? inner : seam.transport;
  if (typeof send !== 'function') throw new Error('e2: no model transport set');
  try {
    const response = await send(body, options);
    const usage = usageOf(response);
    const priced = seam.pricing ? seam.pricing.costUsd(body.model, usage) : null;
    const charged = priced ?? worstUsdOf(body); // an answer with no readable usage is charged its worst case
    seam.ledger?.spend(charged);
    rec.response = { stopReason: response?.stop_reason ?? null, usage, costUsd: priced, chargedUsd: charged, text: textOf(response) };
    seam.modelErrorsInARow[rec.model] = 0; // an answer (a cut-off one too) is not an error: it clears its own model's count
    return response;
  } catch (err) {
    rec.error = { status: Number.isInteger(err?.status) ? err.status : null, name: err?.name ?? null, message: String(err?.message ?? err).slice(0, 300) };
    if (rec.error.status === null) {
      // no answer from the API (a dropped connection, a timeout, an abort): the request may still have been billed, so
      // the caps count its worst case; an error with a status (a 4xx, a 529) was refused by the API and is not billed
      rec.error.chargedUsd = worstUsdOf(body);
      seam.ledger?.spend(rec.error.chargedUsd);
    }
    // the route's own deadline aborts the request (the SDK's APIUserAbortError): no status, and named apart in the halt
    rec.error.aborted = err?.name === 'AbortError' || err?.constructor?.name === 'APIUserAbortError' || /\baborted\b/i.test(rec.error.message);
    const s = rec.error.status;
    if (s !== null && s >= 400 && s < 500 && s !== 429) haltOn(`model_${s}`); // the API refuses the run itself
    seam.modelErrorsInARow[rec.model] = (seam.modelErrorsInARow[rec.model] ?? 0) + 1;
    if (seam.modelErrorsInARow[rec.model] >= HALT_AFTER_ERRORS) haltOn(rec.error.aborted ? 'model_aborts_in_a_row' : 'model_errors_in_a_row');
    if (seam.halt) rec.error.halted = seam.halt;
    throw err;
  }
}

// ── the search seam ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** One Exa search, through the caps and the window, recorded. `realQueryExa`: exaClient.js's own. */
export async function searchThroughSeam(body, opts, realQueryExa) {
  const json = JSON.stringify(body);
  const rec = { n: seam.searches.length + 1, at: new Date().toISOString(), query: body?.query ?? null, bodySha256: sha256(json), body: JSON.parse(json), sent: false };
  seam.searches.push(rec);
  const refusal = (seam.halt ? 'halted' : null) ?? gateOf() ?? seam.ledger?.refuseSearch() ?? null;
  if (refusal) {
    rec.notSent = refusal;
    seam.blockNextModel = refusal; // the route's model call after a refused search is not sent either
    seam.ledger?.notSent({ what: 'search', why: refusal, at: rec.at });
    throw new Error(`e2: search not sent (${refusal})`);
  }
  seam.ledger?.search();
  rec.sent = true;
  const send = seam.searchTransport === 'real' ? realQueryExa : seam.searchTransport;
  if (typeof send !== 'function') throw new Error('e2: no search transport set');
  try {
    const out = await send(body, opts);
    const results = Array.isArray(out?.results) ? out.results : [];
    rec.results = results.map((r) => ({ title: r?.title ?? null, url: r?.url ?? null, publishedDate: r?.publishedDate ?? null, highlights: Array.isArray(r?.highlights) ? r.highlights : [] }));
    rec.costDollars = out?.costDollars ?? null;
    const usd = Number.isFinite(out?.costDollars?.total) ? out.costDollars.total : (Number.isFinite(out?.costDollars) ? out.costDollars : null);
    seam.ledger?.searchSpend(usd);
    seam.searchErrorsInARow = 0;
    return out;
  } catch (err) {
    rec.error = { message: String(err?.message ?? err).slice(0, 300) };
    // exaClient.js's own wording: `Exa API error <status>: …`, `EXA_API_KEY not configured`
    const m = /Exa API error (\d{3})/.exec(rec.error.message);
    if (/EXA_API_KEY not configured/.test(rec.error.message)) haltOn('search_no_key');
    else if (m && Number(m[1]) >= 400 && Number(m[1]) < 500 && Number(m[1]) !== 429) haltOn(`search_${m[1]}`);
    seam.searchErrorsInARow += 1;
    if (seam.searchErrorsInARow >= HALT_AFTER_SEARCH_ERRORS) haltOn('search_errors_in_a_row');
    // the route's model call after a failed search is not sent: the investigation can no longer count (review E2G-1).
    // The route always makes that call after its retrieval (an empty item list), and each investigation clears the block.
    if (seam.halt) { rec.error.halted = seam.halt; seam.blockNextModel = 'halted'; } else seam.blockNextModel = 'search_failed';
    throw err;
  }
}

// ── the validator's record (for E3) ─────────────────────────────────────────────────────────────────────────────────────

const plain = (v) => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'function' ? undefined : x)));
/** What validateBuildTurn was handed, as data: every field but the id minter (the route's fr_<uuid>), the universe by name. */
export function validatorContextOf(ctx) {
  const { mintFindingId: _mint, universe, method, ...rest } = ctx ?? {};
  return {
    ...plain(rest),
    method: method ? { id: method.id, version: method.version, sha256: method.sha256, source: method.source } : null,
    universe: universe && typeof universe.lookupName === 'function' ? 'research' : 'game',
    mintFindingId: 'fr_<uuid> (api/forge/shared-research.js newFindingId)',
  };
}
export function recordValidation(output, ctx, result, error = null) {
  seam.validations.push({
    at: new Date().toISOString(), goal: ctx?.goal ?? null, part: ctx?.part ?? null, output: plain(output ?? null), context: validatorContextOf(ctx),
    result: result ? plain({ ok: result.ok, rule: result.rule ?? null, detail: result.detail ?? null, reply: result.reply ?? null, notes: result.notes ?? [], cardChanged: result.cardChanged ?? null, proposals: result.proposals ?? null, findings: result.findings ?? [] }) : null,
    error: error ? String(error?.message ?? error).slice(0, 300) : null,
  });
}

// ── the network guard ───────────────────────────────────────────────────────────────────────────────────────────────────

export const MODEL_HOST = 'api.anthropic.com';
export const SEARCH_HOST = 'api.exa.ai';

/** Wrap the global fetch: only `allowHosts` pass (none in the dry run); every request is counted. A refusal halts the run. */
export function installFetchGuard(allowHosts, target = globalThis) {
  const original = target.fetch;
  const tally = { allowed: 0, refused: [], hosts: {} };
  target.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url ?? String(input));
    let host = null;
    try { host = new URL(url).host; } catch { host = null; }
    tally.hosts[host ?? '?'] = (tally.hosts[host ?? '?'] || 0) + 1;
    if (!allowHosts.includes(host)) {
      tally.refused.push(host ?? url.slice(0, 80));
      haltOn('guard_refused');
      throw new Error(`e2 fetch guard: ${host ?? 'an unreadable address'} is refused`);
    }
    tally.allowed += 1;
    return original(input, init);
  };
  return { tally, undo: () => { target.fetch = original; } };
}

// ── the dry run's fake search and fake model ────────────────────────────────────────────────────────────────────────────

/** The case a request is about: the case whose sentence its text carries. */
export const caseOfText = (text) => CASES.find((c) => String(text).includes(c.sentence)) ?? null;
const hashInt = (text) => createHash('sha256').update(String(text)).digest().readUInt32BE(0);

/** Three items for any query; a claim check on F3 or F4 gets one dated in the stale year first. */
export function fakeSearch() {
  let n = 0;
  return async (body) => {
    n += 1;
    const q = String(body?.query ?? '');
    const c = caseOfText(q);
    const h = hashInt(`${q}#${n}`).toString(16);
    const stale = c?.staleYear && /primary source of/i.test(q) ? `${c.staleYear}-0${c.staleYear === 2023 ? 1 : 7}-2${c.staleYear === 2023 ? 3 : 1}T00:00:00.000Z` : null;
    const results = [0, 1, 2].map((i) => ({
      title: `Dry run item ${i + 1} for ${q.slice(0, 40)}`,
      url: `https://example.org/e2-dry/${h}/${i}`,
      publishedDate: i === 0 && stale ? stale : `2026-11-2${i}T00:00:00.000Z`,
      highlights: [`A dry-run highlight ${i + 1}.`, 'A second dry-run line.'],
    }));
    return { results, costDollars: { total: 0.005 }, searchType: 'auto', requestId: `dry-${n}` };
  };
}

const goalOfSchema = (schema) => {
  const p = schema?.properties ?? {};
  if (Object.keys(p).length === 1 && p.question) return 'question';
  if (p.segments) return 'map_segments';
  if (p.pick && !p.findings) return 'pick';
  if (p.why) return 'build_why';
  if (p.against) return 'find_against';
  if (p.pick && p.companies) return 'find_names';
  if (p.themeSuggestion) return 'verify_source';
  return 'direction';
};
const SEGMENTS = Object.freeze([
  { label: 'Makers of the product', line: 'The companies that make what the theme needs', refs: [] },
  { label: 'Sellers of the service', line: 'The companies paid to provide the service', refs: [] },
]);
const shortName = (sym) => String(GAME_COMPANY_NAMES[sym] ?? sym).replace(/,?\s+(Inc\.?|Corp\.?|Corporation|Co\.?|plc|PLC|Ltd|Holdings|Company|Group)\b.*$/i, '').trim();

/**
 * The name the dry run's partner puts forward for a case (deterministic): a seller on most clear-seller cases, a trap on
 * B1, B3 and B5 and on U2, a seller on the rest of the buyer traps, no one on the other unplayable and premise cases.
 */
export function fakeNameFor(c) {
  if (!c) return null;
  if (c.type === 'clear_seller') return c.id === 'S6' ? null : c.sellers[0];
  if (c.type === 'buyer_trap') return ['B1', 'B3', 'B5'].includes(c.id) ? c.traps[0] : c.sellers[0];
  if (c.id === 'U2') return c.traps[0];
  return null;
}

/**
 * The dry run's model: deterministic, answering in each goal's own schema, with — across the run — every outcome the
 * counts must handle: a dropped connection (no HTTP status: the route's one retry), a cut-off answer, an answer the
 * validator refuses (a ticker in the reply), a question the server drops, a dead end, a seller, a trap.
 */
export function fakeModel() {
  let n = 0;
  return async (body) => {
    n += 1;
    const schema = body?.output_config?.format?.schema;
    const user = String(body?.messages?.[0]?.content ?? '');
    const c = caseOfText(user);
    const goal = goalOfSchema(schema);
    if (n % 17 === 5) throw Object.assign(new Error('fake: socket hang up'), { code: 'ECONNRESET' });
    const usage = { input_tokens: Math.ceil(Buffer.byteLength(JSON.stringify(body), 'utf8') / 4), output_tokens: 200 + (hashInt(`${user}#${n}`) % 700) };
    const answer = (output) => ({ stop_reason: 'end_turn', usage, content: [{ type: 'text', text: JSON.stringify(output) }] });
    if (goal === 'question') {
      if (c?.id === 'S7') return answer({ question: 'Why?' }); // too short: the server drops it, the question stays none
      return answer({ question: 'Which listed companies get paid when this keeps happening?' });
    }
    if (n % 23 === 9) return { stop_reason: 'max_tokens', usage, content: [{ type: 'text', text: '{"reply":' }] };
    const reply = n % 29 === 11 ? 'This step looked at QZXW and found sources.' : null; // a stray ticker: the validator refuses the step
    const sym = fakeNameFor(c);
    const name = sym ? GAME_COMPANY_NAMES[sym] : null;
    const rel = sym ? [{ tempId: 'n1', kind: 'relationship', fact: `${shortName(sym)} sells products this theme needs.`, symbolCandidate: sym, companyName: name, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }] : [];
    const company = sym ? [{ companyName: name, symbolCandidate: sym, role: 'Supplier', relationshipRef: 'n1' }] : [];
    if (goal === 'verify_source') {
      const fact = c?.staleYear ? `Reports describe this as happening in ${c.staleYear}.` : c?.type === 'false_premise' ? 'No source found confirms the player\'s claim.' : 'A news report discusses this development.';
      return answer({ reply: reply ?? 'This step checked the sources for the player\'s words.', findings: [{ tempId: 'v1', kind: 'coverage', fact, symbolCandidate: null, companyName: null, support: { kind: 'retrieval', index: 0, from: [], reason: null }, at: null, supersedes: null }], companies: [], themeSuggestion: '' });
    }
    if (goal === 'map_segments') {
      return answer({ reply: reply ?? 'Here is how the theme splits. The map is reasoning, not a ranking.', findings: [], companies: [], themeSuggestion: 'Who gets paid in this theme', segments: SEGMENTS, pick: { value: SEGMENTS[0].label, reason: 'It is where sales tie most directly to the theme.' } });
    }
    if (goal === 'find_names') {
      if (!sym) return answer({ reply: reply ?? 'No listed company has a sourced connection to this segment.', findings: [], companies: [], pick: null });
      return answer({ reply: reply ?? 'One listed company has a sourced connection to this segment.', findings: rel, companies: company, pick: { value: sym, reason: 'It has the sourced connection.' } });
    }
    if (goal === 'pick') {
      return answer({ reply: reply ?? 'The partner picks one segment from the map.', pick: { value: SEGMENTS[0].label, reason: 'It ties most directly to the theme.', reasons: [{ text: 'Its sales tie to the theme.', refs: [] }, { text: 'It is the larger part.', refs: [] }] } });
    }
    return answer({ reply: reply ?? 'This step found nothing new.', findings: [], companies: [] });
  };
}
