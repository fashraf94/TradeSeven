// scripts/experiments/exa-decisions-trial/trial.mjs
//
// The Exa Decisions trial (experiment prompt of 3 Dec 2026): THE INPUTS, THE REQUESTS AND THE CAP. Pure, except
// `findRound2Results` (reads the file system) and `tappedFetch` (wraps a fetch it is handed). No Firestore, no model,
// no EODHD. Every request goes through the product's own api/helpers/exaClient.js `queryExa`, called and never edited.
//
// WHY A TAP: queryExa sends the body it is given unchanged, but returns only { results, costDollars, searchType,
// requestId }: it drops the response's `decisions` and `warnings`. So the run wraps `fetch` for its own process only.
// The wrapper (1) refuses any URL but Exa's /search and any request without a label, (2) applies the cap,
// (3) runs round 1's leak scan over the exact body bytes about to be sent and refuses on a hit, (4) sends once,
// (5) reads a CLONE of the response and hands the original back, so queryExa reads it as before.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { GAME_COMPANY_NAMES } from '../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { namesCompany } from '../../../api/_utils/sharedResearch/companies.js';

export const EXA_SEARCH_URL = 'https://api.exa.ai/search';
export const ROUND2_REL = 'scripts/output/directions-paper-test-round2/run-20261202/results.json';
export const MAIN_CHECKOUT = 'C:/Users/fashr/portfolio-duel';
export const CAP_REQUESTS = 180;
export const CAP_USD = 5;
/** Held against the dollar cap while a request is open, and charged when a request fails with no reported cost. */
export const RESERVE_USD = 0.05;
export const TIMEOUT_MS = 60_000;
export const QUERY_EVENT_CHARS = 300;
export const DAY_MS = 86_400_000;

/** The one instruction for every question (prompt §3). */
export const DECISION_PROMPT = 'Answer only from the search results. A forecast, a rumour or an analyst\'s opinion is not the event having happened. If the results do not cover the question, say so.';

export const EVIDENCE_CRITERIA = Object.freeze({
  company_statement: "A company's own statement, such as a press release, a filing or what its management said",
  reported_fact: 'A reported fact: a news report that the thing has happened',
  analyst_view: "An analyst's view or opinion, or a forecast",
  rumour: 'A rumour, or a report resting on unnamed sources',
  nothing_relevant: 'Nothing in the results bears on it',
});

export const happenedQ = (event, days) => ({ type: 'noul', instructions: `Has this happened in the last ${days} days: ${event}` });
export const notHappenedQ = (event) => ({ type: 'noul', instructions: `Is it true that this has NOT happened in the last 30 days: ${event}` });
export const evidenceQ = (event) => ({ type: 'choice', instructions: `What kind of evidence do the results give on whether this has happened in the last 30 days: ${event}`, criteria: { ...EVIDENCE_CRITERIA } });
export const FALSE_CONTROL = (company) => `Has ${company} filed for bankruptcy protection in the last 30 days?`;
export const TRUE_CONTROL = (company) => `Is ${company} a company whose shares trade on a United States stock exchange?`;

/** Round 2's local results: this worktree, then the main checkout, then every sibling worktree. Null when absent. */
export function findRound2Results(projectRoot, mainCheckout = MAIN_CHECKOUT) {
  const tried = [path.join(projectRoot, ROUND2_REL), path.join(mainCheckout, ROUND2_REL)];
  const wt = path.join(mainCheckout, '.claude', 'worktrees');
  if (existsSync(wt)) for (const d of readdirSync(wt).sort()) tried.push(path.join(wt, d, ROUND2_REL));
  const found = tried.find((p) => existsSync(p));
  return found ? { file: found, tried: tried.indexOf(found) + 1 } : null;
}

export const companyOf = (symbol) => GAME_COMPANY_NAMES[symbol] ?? symbol;
const OR_RE = /\bor\b/i;
const COMMA_OR_RE = /,\s+or\b/i;

/**
 * Arm B's plans from both runs, in file order (run 1's directions, then run 2's; each answer's drafts in order). Exact
 * duplicate event lines are dropped (the first is kept). Each event keeps its plan's names; each symbol becomes its
 * company name through the product's GAME_COMPANY_NAMES (an unresolved symbol stays a symbol).
 */
export function eventsOf(results) {
  const seen = new Map();
  let plans = 0;
  for (const a of results.answers ?? []) {
    if (a.arm !== 'B') continue;
    (a.input?.drafts ?? []).forEach((d, k) => {
      plans += 1;
      if (typeof d.wrongIfEvent !== 'string' || d.wrongIfEvent.trim() === '') return;
      const line = d.wrongIfEvent;
      if (seen.has(line)) { seen.get(line).duplicates += 1; return; }
      seen.set(line, { line, direction: a.n, rep: a.rep, draft: k, angle: d.angle ?? null, subject: d.subject ?? null, symbols: [...(d.names ?? [])], duplicates: 0 });
    });
  }
  const events = [...seen.values()].map((e, i) => {
    const companies = e.symbols.map((s) => ({ symbol: s, name: companyOf(s), resolved: Object.hasOwn(GAME_COMPANY_NAMES, s) }));
    return {
      ...e, id: `E${String(i + 1).padStart(2, '0')}`, pos: i + 1, companies,
      hasOr: OR_RE.test(e.line), hasCommaOr: COMMA_OR_RE.test(e.line),
      namesACompany: companies.some((c) => namesCompany(e.line, { symbol: c.symbol, name: c.resolved ? c.name : null })),
    };
  });
  return { plans, events, dropped: plans - events.length };
}

/** The subsets, by a fixed rule on the event's position (1-based), never by an answer. */
export function subsetsOf(events) {
  const at = (pred, n) => events.filter((e) => pred(e.pos)).slice(0, n).map((e) => e.id);
  const order = [];
  for (const e of events) for (const c of e.companies) if (!order.some((o) => o.symbol === c.symbol)) order.push(c);
  return {
    repeat: at((p) => p % 2 === 1, 30), // odd positions: 1, 3, …, 59
    wider: at((p) => p % 3 === 1, 20), // 1, 4, …, 58
    mirror: at((p) => p % 3 === 2, 20), // 2, 5, …, 59
    falseControls: order.slice(0, 10), // the first ten distinct companies, in order of first appearance
    trueControls: order.slice(10, 20), // the next ten
  };
}

export const clip = (s, n) => (s.length <= n ? s : s.slice(0, n));
export const queryOf = (e) => `${clip(e.line, QUERY_EVENT_CHARS)} (${e.companies.map((c) => c.name).join(', ')})`;

/** The window a request is about: from `days` before the run's start to the run's start, fixed once per run. */
export function windowOf(startIso, days) {
  const end = new Date(startIso);
  return { startPublishedDate: new Date(end.getTime() - days * DAY_MS).toISOString(), endPublishedDate: end.toISOString() };
}

function bodyOf(query, window, questions) {
  return { query, type: 'auto', numResults: 10, ...window, contents: { highlights: true }, decisions: { decisionPrompt: DECISION_PROMPT, questions } };
}

/**
 * Every request of the run, in sending order: request 1 for every event, then 3, 4 and 5, then the repeat (request 2,
 * the identical body of request 1) last. Each carries its label, kind and event or company.
 */
export function requestsOf(events, subsets, startIso) {
  const w30 = windowOf(startIso, 30);
  const w365 = windowOf(startIso, 365);
  const byId = new Map(events.map((e) => [e.id, e]));
  const r1 = (e) => bodyOf(queryOf(e), w30, { happened: happenedQ(e.line, 30), evidence: evidenceQ(e.line) });
  const out = [];
  for (const e of events) out.push({ label: `R1-${e.id}`, kind: 'check', eventId: e.id, body: r1(e) });
  for (const id of subsets.wider) out.push({ label: `R3-${id}`, kind: 'wider', eventId: id, body: bodyOf(queryOf(byId.get(id)), w365, { happened: happenedQ(byId.get(id).line, 365) }) });
  for (const id of subsets.mirror) out.push({ label: `R4-${id}`, kind: 'mirror', eventId: id, body: bodyOf(queryOf(byId.get(id)), w30, { not_happened: notHappenedQ(byId.get(id).line) }) });
  for (const c of subsets.falseControls) out.push({ label: `R5-F-${c.symbol}`, kind: 'control_false', symbol: c.symbol, body: bodyOf(FALSE_CONTROL(c.name), w30, { control: { type: 'noul', instructions: FALSE_CONTROL(c.name) } }) });
  for (const c of subsets.trueControls) out.push({ label: `R5-T-${c.symbol}`, kind: 'control_true', symbol: c.symbol, body: bodyOf(TRUE_CONTROL(c.name), w30, { control: { type: 'noul', instructions: TRUE_CONTROL(c.name) } }) });
  for (const id of subsets.repeat) out.push({ label: `R2-${id}`, kind: 'repeat', eventId: id, body: r1(byId.get(id)) });
  return out;
}

/** Exa's page's limits (decisions.md "Request limits"): returns the list of breaches, empty when the body is within. */
export function limitBreaches(body) {
  const out = [];
  const qs = Object.entries(body.decisions?.questions ?? {});
  if (qs.length < 1 || qs.length > 100) out.push('questions count');
  let all = 0;
  for (const [name, q] of qs) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(name)) out.push(`name ${name}`);
    const chars = name.length + q.instructions.length + (q.criteria ? JSON.stringify(q.criteria).length : 0);
    all += chars;
    if (chars > 5000) out.push(`question ${name} chars`);
    if (q.type === 'choice' && (Object.keys(q.criteria).length < 2 || Object.keys(q.criteria).length > 255)) out.push(`options ${name}`);
  }
  if (all > 15000) out.push('all questions chars');
  if ((body.decisions?.decisionPrompt ?? '').length > 5000) out.push('decisionPrompt chars');
  return out;
}

/**
 * The run's fetch: the cap, the leak scan, one attempt, a clone read. `leaks(text)` returns a list of hits (empty =
 * clean). `realFetch` is the platform fetch (or the dry run's fake). Every request must run inside `als.run({label})`.
 */
export function tappedFetch(realFetch, { leaks, capRequests = CAP_REQUESTS, capUsd = CAP_USD, reserveUsd = RESERVE_USD, now = () => Date.now() } = {}) {
  const als = new AsyncLocalStorage();
  const state = { sent: 0, refused: 0, leakRefused: 0, failed: 0, spentUsd: 0, reservedUsd: 0, unpriced: 0, records: new Map() };
  async function fetchTap(url, init = {}) {
    const label = als.getStore()?.label;
    if (String(url) !== EXA_SEARCH_URL) throw new Error(`refused: not Exa's /search (${String(url).slice(0, 40)})`);
    if (typeof label !== 'string') throw new Error('refused: a request without a label');
    const rec = { label, outcome: null, status: null, ms: null, bodyText: String(init.body ?? ''), responseText: null, usd: null, error: null };
    state.records.set(label, rec);
    if (state.sent + 1 > capRequests || state.spentUsd + state.reservedUsd + reserveUsd > capUsd) {
      state.refused += 1; rec.outcome = 'refused_by_cap';
      throw new Error('refused by the cap');
    }
    const hits = leaks(rec.bodyText);
    if (hits.length > 0) { state.leakRefused += 1; rec.outcome = 'refused_by_leak_scan'; rec.error = hits.join(', '); throw new Error('refused by the leak scan'); }
    state.sent += 1;
    state.reservedUsd += reserveUsd;
    const t0 = now();
    let resp;
    let caught = null;
    try {
      resp = await realFetch(url, init);
      rec.status = resp.status;
      rec.responseText = await resp.clone().text();
    } catch (err) {
      caught = err;
      rec.error = String(err?.name === 'AbortError' ? 'timeout' : (err?.message ?? err)).slice(0, 200);
    }
    rec.ms = now() - t0;
    state.reservedUsd -= reserveUsd;
    let cost = null;
    try { cost = rec.responseText ? JSON.parse(rec.responseText)?.costDollars?.total : null; } catch { cost = null; }
    // A 2xx whose body could not be read (a timeout or a cut connection mid-body) is a failure, not an answer (review C1).
    const okBody = resp?.ok === true && caught === null;
    if (Number.isFinite(cost)) rec.usd = cost;
    else if (okBody) { rec.usd = 0; state.unpriced += 1; } // 2xx with no reported cost: the request cap alone holds
    else rec.usd = reserveUsd; // failed with no reported cost: charged its reservation
    state.spentUsd += rec.usd;
    rec.outcome = okBody ? 'ok' : caught ? 'transport_error' : `http_${resp.status}`;
    if (!okBody) state.failed += 1;
    if (caught) throw caught;
    return resp;
  }
  return { fetchTap, als, state };
}
