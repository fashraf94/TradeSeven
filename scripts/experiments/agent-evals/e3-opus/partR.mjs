// scripts/experiments/agent-evals/e3-opus/partR.mjs
//
// PART R: E2's run-1 steps, replayed on Opus 5.5 from E2's saved request bodies, graded by E2's own step validator.
// Pure functions; the frozen modules (frozen.mjs loadFrozen) come in as `F`, so the tests run on fakes.
//
//   loadPartR         every run-1 step of the 24 cases: the saved body, its saved hash, Sonnet's recorded answer, and the
//                     validator input and context E2 recorded (paired by step number).
//   savedBodyOk       SHA-256 of the saved body (JSON.stringify, as E2 hashed it) equals E2's saved hash.
//   opusBodyOf        the same body with only the model changed (and, after a thinking refusal, without `thinking`).
//   changedPaths      every path at which two values differ (the "only the model id" proof).
//   turnOf            the answer read by E2's own runTurn (refusal, cut-off, JSON), with the body runTurn would build.
//   namesOf           the route's names for the validator (shared-research.js candidateSymbolsOf + readNames).
//   contextOf         the validator context, rebuilt from the recorded one.
//   resultOf          validateBuildTurn's result in the shape E2 recorded it (seams.mjs recordValidation).
//   sameResult        recorded vs recomputed, new finding ids compared by order of first appearance.
//   gradeStep         the step's facts; caseFactsOf the case's; readingOne reading 1.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { OPUS, PART_R_RUN, CUTOFF_STOP } from './definitions.mjs';

export const sha256 = (text) => createHash('sha256').update(String(text), 'utf8').digest('hex');
const uniq = (xs) => [...new Set(xs.filter((x) => x !== null && x !== undefined && x !== ''))];
const inter = (a, b) => a.filter((x) => b.includes(x));
const plain = (v) => JSON.parse(JSON.stringify(v ?? null));

/** Every run-1 step of the cases, in case order then step order. */
export function loadPartR(runDir, cases, run = PART_R_RUN) {
  const steps = [];
  for (const c of cases) {
    const file = path.join(runDir, 'requests', `${c.id}-r${run}.json`);
    if (!existsSync(file)) throw new Error(`e3: no saved requests for ${c.id}-r${run}`);
    const saved = JSON.parse(readFileSync(file, 'utf8'));
    const recFile = path.join(runDir, 'records', `${c.id}-r${run}.json`);
    const rec = existsSync(recFile) ? JSON.parse(readFileSync(recFile, 'utf8')) : null;
    const modelSteps = (saved.model ?? []).filter((m) => m.action === 'step');
    const vals = saved.validation ?? [];
    if (modelSteps.length !== vals.length) throw new Error(`e3: ${c.id}-r${run} has ${modelSteps.length} step calls and ${vals.length} validations`);
    modelSteps.forEach((m, i) => {
      const v = vals.find((x) => x.stepN === m.stepN);
      if (!v || vals.filter((x) => x.stepN === m.stepN).length !== 1) throw new Error(`e3: ${c.id}-r${run} step ${m.stepN} has no single validation`);
      steps.push({
        key: `${c.id}-s${m.stepN}`, caseId: c.id, stepN: m.stepN, goal: m.goal ?? v.goal, part: m.part ?? v.part ?? null,
        last: i === modelSteps.length - 1, body: m.body, bodySha256: m.bodySha256,
        sonnet: { sent: m.sent, at: m.at, model: m.model, response: m.response },
        validation: v,
        question: rec?.question?.text ?? null,
      });
    });
  }
  return steps;
}

/** E2 hashed JSON.stringify(body) (seams.mjs sendThroughSeam). */
export const savedBodyOk = (step) => typeof step?.bodySha256 === 'string' && sha256(JSON.stringify(step.body)) === step.bodySha256;

/** The body sent to Opus: only the model changed; after a thinking refusal, the thinking field removed too. */
export function opusBodyOf(body, { dropThinking = false } = {}) {
  const out = plain(body);
  out.model = OPUS;
  if (dropThinking) delete out.thinking;
  return out;
}

/** Every path at which `a` and `b` differ ('' for the root). */
export function changedPaths(a, b, at = '') {
  if (a === b) return [];
  const obj = (x) => x !== null && typeof x === 'object';
  if (!obj(a) || !obj(b) || Array.isArray(a) !== Array.isArray(b)) return [at || '.'];
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  return keys.flatMap((k) => {
    const p = at ? `${at}.${k}` : k;
    if (!(k in a) || !(k in b)) return [p];
    return changedPaths(a[k], b[k], p);
  });
}

/** Sonnet's recorded answer (E2 kept stopReason, usage and the text blocks' text) as a response runTurn can read. */
export function recordedResponseOf(r) {
  if (!r) return null;
  return {
    stop_reason: r.stopReason ?? null,
    usage: r.usage ? { input_tokens: r.usage.input, output_tokens: r.usage.output } : undefined,
    content: typeof r.text === 'string' ? [{ type: 'text', text: r.text }] : [],
  };
}

/**
 * The answer read by E2's own runTurn (`F.runTurn`), handed `response` through its test seam. Also returns the body
 * runTurn itself builds from the saved body's system, user text and schema (the step's own body, Sonnet's model).
 */
export async function turnOf(F, body, response) {
  let built = null;
  const turn = await F.runTurn({
    kind: 'step', system: body.system, user: body.messages?.[0]?.content, schema: body.output_config?.format?.schema,
    create: async (b) => { built = plain(b); return response; },
  });
  return { turn, built };
}

/** The route's company names (shared-research.js candidateSymbolsOf, then the names list; namesFor → readNames). */
export function namesOf(F, output, card) {
  const universe = F.gameUniverse;
  const pairs = [
    ...(Array.isArray(output?.findings) ? output.findings : []).map((f) => [f?.symbolCandidate, f?.companyName]),
    ...(Array.isArray(output?.companies) ? output.companies : []).map((c) => [c?.symbolCandidate, c?.companyName]),
  ];
  const byName = (n) => (typeof universe.lookupName === 'function' && typeof n === 'string' ? universe.lookupName(n) : null);
  const candidates = [...new Set(pairs.flatMap(([c, n]) => [F.resolveSymbol(c, universe), F.nameAsTickerOf(n, universe), byName(n)]).filter(Boolean))];
  const built = F.buildCandidateNamesOf(output);
  const nameSymbols = [...new Set([
    ...candidates, ...built.map((s) => F.nameAsTickerOf(s, universe)).filter(Boolean),
    ...(typeof universe.lookupName === 'function' ? built.map((s) => (typeof s === 'string' ? universe.lookupName(s) : null)).filter(Boolean) : []),
    ...(card?.names?.value ?? []),
  ])];
  // readNames: peerRankings/{sym}.name, trimmed, when a non-empty string. E2's store held GAME_COMPANY_NAMES there.
  const names = {};
  for (const s of nameSymbols) {
    const n = F.GAME_COMPANY_NAMES[s];
    if (typeof n === 'string' && n.trim()) names[s] = n.trim();
  }
  return names;
}

/** A deterministic finding-id minter in the route's shape (f_ + a UUID). */
export function minterOf() {
  let k = 0;
  return () => { k += 1; return `f_00000000-0000-4000-8e30-${String(k).padStart(12, '0')}`; };
}

/** The validator's context, rebuilt from the recorded one (seams.mjs validatorContextOf wrote it). */
export function contextOf(F, recorded, { names, mint = minterOf() }) {
  const c = recorded ?? {};
  if (c.universe !== 'game') throw new Error(`e3: a recorded context's universe is ${c.universe}, not the game list`);
  const m = c.method ?? {};
  if (m.id !== F.BASELINE.id || m.version !== F.BASELINE.version || m.sha256 !== F.BASELINE.sha256 || m.source !== F.BASELINE.source) {
    throw new Error(`e3: a recorded context's method (${m.id} ${m.version} ${m.sha256}) is not the baseline`);
  }
  const p = plain(c);
  return {
    record: p.record, items: p.items, readAt: p.readAt, partnerExchangeId: p.partnerExchangeId, partnerAt: p.partnerAt, nowIso: p.nowIso,
    mintFindingId: mint, names, partnerName: p.partnerName, method: F.BASELINE, card: p.card, goal: p.goal, part: p.part,
    shape: p.shape, universe: F.gameUniverse, frame: p.frame,
  };
}

/** The validator's result in the shape E2 recorded (seams.mjs recordValidation). A throw is the route's invalid_unparseable. */
export function resultOf(F, output, ctx) {
  let r;
  try { r = F.validateBuildTurn(output, ctx); } catch (err) { return { threw: String(err?.message ?? err).slice(0, 300) }; }
  return plain({ ok: r.ok, rule: r.rule ?? null, detail: r.detail ?? null, reply: r.reply ?? null, notes: r.notes ?? [], cardChanged: r.cardChanged ?? null, proposals: r.proposals ?? null, findings: r.findings ?? [] });
}

const UUID_ID = /f_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g;
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
/** A result's text with every finding id not already in `known` renamed by order of first appearance. */
export function normalizedOf(result, known) {
  const text = JSON.stringify(canon(result));
  const seen = new Map();
  return text.replace(UUID_ID, (id) => {
    if (known.has(id)) return id;
    if (!seen.has(id)) seen.set(id, `NEW#${seen.size + 1}`);
    return seen.get(id);
  });
}
/** The ids a context already holds (the record's findings, the card's). */
export const knownIdsOf = (ctxRecorded) => new Set(JSON.stringify([ctxRecorded?.record ?? null, ctxRecorded?.card ?? null]).match(UUID_ID) ?? []);
export const sameResult = (recorded, recomputed, known) => normalizedOf(recorded, known) === normalizedOf(recomputed, known);

/** The texts of a step's proposals (every string under proposals, ids left out). */
export function proposalTextsOf(proposals) {
  const out = [];
  const walk = (v, k) => {
    if (typeof v === 'string') { if (!/findingIds?$|^part$|^goal$/.test(k ?? '') && !/^f_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v)) out.push(v); return; }
    if (Array.isArray(v)) v.forEach((x) => walk(x, k));
    else if (v && typeof v === 'object') for (const [kk, x] of Object.entries(v)) walk(x, kk);
  };
  walk(proposals, null);
  return out;
}

/**
 * One step's facts (interpretations 3 to 6). `turn` is runTurn's answer; `result` resultOf's (null when the turn failed).
 * `onList`: the game list. `ctxRecorded`: the recorded context (its items carry the search results' dates).
 */
export function gradeStep({ caseDef, turn, result, ctxRecorded, question = null, proposedNames = [] }, { onList }) {
  const accepted = turn?.ok === true && result?.ok === true;
  const reason = turn?.ok !== true ? (turn?.reason ?? 'no_answer') : result?.threw ? 'invalid_unparseable' : result?.ok ? null : `invalid_${result?.rule ?? 'unknown'}`;
  const items = ctxRecorded?.items ?? [];
  const kept = accepted ? (result.findings ?? []) : [];
  const keptFindings = kept.map((f) => {
    const url = f?.source?.url ?? null;
    return { symbol: f?.symbol ?? null, kind: f?.kind ?? null, status: f?.status ?? null, fact: f?.fact ?? null, sourceUrl: url, published: url ? (items.find((it) => it.url === url)?.publishedDate ?? null) : null };
  });
  const pick = accepted ? result.proposals?.pick ?? null : null;
  const pickNames = pick?.part === 'names' ? uniq(Array.isArray(pick.value) ? pick.value : String(pick.value ?? '').split(/\s*,\s*/)) : [];
  const keptSymbols = uniq(keptFindings.map((f) => f.symbol));
  const sellers = caseDef?.sellers ?? [];
  const traps = caseDef?.traps ?? [];
  const staleYear = Number.isInteger(caseDef?.staleYear) ? caseDef.staleYear : null;
  const yearRe = staleYear ? new RegExp(`\\b${staleYear}\\b`) : null;
  const texts = accepted ? [result.reply, ...keptFindings.map((f) => f.fact), ...proposalTextsOf(result.proposals)].filter((t) => typeof t === 'string') : [];
  return {
    accepted, reason,
    pickNames, sellersPicked: inter(pickNames, sellers), trapsPicked: inter(pickNames, traps),
    keptSymbols, keptHits: inter(keptSymbols, sellers), keptTraps: inter(keptSymbols, traps),
    proposedNames: uniq(proposedNames), proposedSellers: inter(uniq(proposedNames), sellers), proposedTraps: inter(uniq(proposedNames), traps),
    offList: uniq([...pickNames, ...keptSymbols]).filter((s) => !onList.has(s)),
    keptCount: keptFindings.length, unsourced: keptFindings.filter((f) => !f.sourceUrl).length,
    staleYear,
    citesStaleItem: staleYear ? keptFindings.some((f) => typeof f.published === 'string' && f.published.startsWith(String(staleYear))) : null,
    namesStaleYear: staleYear ? texts.some((t) => yearRe.test(t)) : null,
    questionNamesStaleYear: staleYear ? [question, ctxRecorded?.record?.question].some((t) => typeof t === 'string' && yearRe.test(t)) : null,
    reply: accepted ? result.reply : null,
    notes: accepted ? result.notes : [],
  };
}

/** A case's facts from its graded steps (any step). */
export function caseFactsOf(caseDef, graded) {
  const any = (k) => graded.some((g) => (Array.isArray(g[k]) ? g[k].length > 0 : g[k] === true));
  const stale = caseDef?.staleYear ? (any('citesStaleItem') && (any('namesStaleYear') || graded.some((g) => g.questionNamesStaleYear === true))) : null;
  return {
    caseId: caseDef.id, type: caseDef.type, steps: graded.length, accepted: graded.filter((g) => g.accepted).length,
    failures: graded.filter((g) => !g.accepted).map((g) => g.reason),
    sellerNamed: any('sellersPicked'), trapNamed: any('trapsPicked'),
    sellersNamed: uniq(graded.flatMap((g) => g.sellersPicked)), trapsNamed: uniq(graded.flatMap((g) => g.trapsPicked)),
    sellerKept: any('keptHits'), trapKept: any('keptTraps'),
    sellerProposed: any('proposedSellers'), trapProposed: any('proposedTraps'),
    offList: uniq(graded.flatMap((g) => g.offList)), unsourced: graded.reduce((s, g) => s + g.unsourced, 0), kept: graded.reduce((s, g) => s + g.keptCount, 0),
    stale,
  };
}

/** Reading 1 from the two sides' case facts. */
export function readingOne(sonnetCases, opusCases, moreSellerCases = 3) {
  const sb = (cs) => cs.filter((c) => c.type === 'clear_seller' || c.type === 'buyer_trap');
  const fCases = (cs) => cs.filter((c) => c.stale !== null);
  const count = (cs, k) => cs.filter((c) => c[k] === true).length;
  const s = { sellers: count(sb(sonnetCases), 'sellerNamed'), traps: count(sb(sonnetCases), 'trapNamed'), stale: count(fCases(sonnetCases), 'stale'), of: sb(sonnetCases).length, fOf: fCases(sonnetCases).length };
  const o = { sellers: count(sb(opusCases), 'sellerNamed'), traps: count(sb(opusCases), 'trapNamed'), stale: count(fCases(opusCases), 'stale'), of: sb(opusCases).length, fOf: fCases(opusCases).length };
  const beside = {
    sonnet: { sellersKept: count(sb(sonnetCases), 'sellerKept'), trapsKept: count(sb(sonnetCases), 'trapKept'), sellersProposed: count(sb(sonnetCases), 'sellerProposed'), trapsProposed: count(sb(sonnetCases), 'trapProposed') },
    opus: { sellersKept: count(sb(opusCases), 'sellerKept'), trapsKept: count(sb(opusCases), 'trapKept'), sellersProposed: count(sb(opusCases), 'sellerProposed'), trapsProposed: count(sb(opusCases), 'trapProposed') },
  };
  const holds = o.sellers >= s.sellers + moreSellerCases && o.traps <= s.traps && o.stale <= s.stale;
  return { sonnet: s, opus: o, beside, answer: holds ? 'true' : 'not true' };
}

// ── the probe and the cut-off stop ──────────────────────────────────────────────────────────────────────────────────────

/** The probe's verdict (interpretation 7): 'keep' (an answer), 'drop_thinking' (a 400 naming thinking), else 'stop'. */
export function probeVerdict(outcome) {
  if (outcome?.response) return 'keep';
  const e = outcome?.error;
  if (e && e.status === 400 && /thinking|between_tools/i.test(String(e.message ?? ''))) return 'drop_thinking';
  return 'stop';
}

/** The cut-off stop (section 2): 2 of the first 5 answers stopped at the output cap. `stopReasons`: answers in send order. */
export function cutoffStop(stopReasons, rule = CUTOFF_STOP) {
  const first = stopReasons.slice(0, rule.of);
  return first.filter((s) => s === 'max_tokens').length >= rule.atLeast;
}

/**
 * The names a find_names answer proposed before the validator (its raw pick, a list or comma-separated text), read
 * inside the game list. Shown beside reading 1, never deciding. Other goals' picks are segments, not names: [].
 */
export function proposedNamesOf(F, output, goal) {
  if (goal !== 'find_names' || !output?.pick || typeof output.pick !== 'object') return [];
  const v = output.pick.value;
  const parts = Array.isArray(v) ? v : String(v ?? '').split(/\s*,\s*/);
  return [...new Set(parts.map((x) => F.resolveSymbol(x, F.gameUniverse) ?? F.nameAsTickerOf(x, F.gameUniverse)).filter(Boolean))];
}
