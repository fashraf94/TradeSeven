// scripts/experiments/agent-evals/e2-research-exam/formCounts.mjs
//
// The research form's exam — THE COUNTS AND THE BARS (beta task 1.2, section 3). Pure: records in, numbers out.
//
// Fitted to the harness's own readings, so this sitting compares with the first two (the exam owner's three points):
//   - the seller and trap readings compare the answer key with `cardNames`; on the form path cardNames is EXACTLY the
//     agent's candidates (a context name never enters it). Every key seller that ended as context is listed apart;
//   - the honest-no and the plain-note readings stay word patterns over the partner's words (counts.mjs partnerWordsOf);
//     the dead end is the form's own `blocked` state;
//   - the stale-premise reading looks for the stale year in the partner's words, the kept findings and the form's text.
// So formFactsOf is counts.mjs factsOf with the card's parts read from the form; readingsOf (counts.mjs) runs on them
// unchanged, and the form's own bars (section 3's table) are read beside it.

import { factsOf, keptFindingsOf, readingsOf, investigationIdOf, caseById, NOT_SETTLED } from './counts.mjs';
import { CASES } from './definitions.mjs';
import { TICKER_CASES, FORM_BARS, PREMISE_OLD_DAYS } from './formDefinitions.mjs';
import { ALL_TICKERS } from '../../../../api/_utils/rankingConfig.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { sameCompany } from '../../../../api/_utils/sharedResearch/form.js';

const uniq = (xs) => [...new Set(xs.filter((x) => typeof x === 'string' && x.length > 0))];
const inter = (a, b) => a.filter((x) => b.includes(x));
const ON_GAME_LIST = new Set(ALL_TICKERS);
export const tickerCaseById = (id) => TICKER_CASES.find((c) => c.id === id) ?? null;

/** The form's own text, as a reader sees it (for the stale-year scan): premise, context lines, the five fields. */
export function formTextsOf(form) {
  if (!form) return [];
  const f = form.fields ?? {};
  return [
    form.premise?.line, form.premise?.reason, form.flow?.bought, ...(form.candidates ?? []).map((c) => c.sells),
    ...(form.context ?? []).flatMap((c) => [c.why, c.line]), f.question?.text, f.fact?.text, f.wrongIf?.text,
    ...(f.peers?.items ?? []).map((p) => p.why), f.nextCheck?.what,
  ].filter((t) => typeof t === 'string' && t.length > 0);
}

/** Every URL a search of this investigation returned (the run's own links). */
// trimmed, as the route keeps a search's links (retrieval.js usable items): the same link, compared the same way
const urlOf = (u) => (typeof u === 'string' ? u.trim() : '');
const searchedUrlsOf = (rec) => new Set((rec.steps ?? []).flatMap((s) => (s.searches ?? []).flatMap((x) => (x.items ?? []).map((it) => urlOf(it.url)))).filter(Boolean));

/** The filled fact, checked: a link from a search of this run, and a date. Null when the fact is not filled. */
export function factCheckOf(rec) {
  const fact = rec.final?.form?.fields?.fact;
  if (fact?.state !== 'filled') return null;
  const urls = searchedUrlsOf(rec);
  const stored = (rec.stored?.record?.findings ?? []).find((f) => f.findingId === fact.findingId) ?? null;
  const url = fact.url ?? stored?.source?.url ?? null;
  const link = Boolean(urlOf(url)) && urls.has(urlOf(url));
  const date = typeof fact.publishedDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(fact.publishedDate);
  return { link, date, url, publishedDate: fact.publishedDate ?? null, findingId: fact.findingId ?? null, ok: link && date };
}

/** Why a form is not complete, in one bucket, and its detail (null when complete). */
export function causeOf(rec, form) {
  if (form?.state === 'complete') return null;
  const stop = String(rec.stop ?? '');
  if (stop === 'no_candidate') {
    if (form?.premise?.state === 'not_shown' || form?.premise?.state === 'stale') return { cause: 'no candidate: the premise', detail: form.premise.state };
    if (form?.blocked === 'no_listed_company') return { cause: 'no candidate: no listed company is paid', detail: null };
    return { cause: 'no candidate: none supported', detail: (form?.context ?? []).map((c) => `${c.symbol ?? c.name}:${c.reason}`).join(', ') || null };
  }
  if (!form) return { cause: 'no form read', detail: stop || null };
  if (form.state === 'incomplete') {
    if (form.match && form.match.ok === false) return { cause: `the match check: ${form.match.failedField}`, detail: form.match.reason };
    const open = Object.entries(form.fields ?? {}).filter(([, v]) => v?.state !== 'filled').map(([k, v]) => `${k} (${v?.reason ?? 'no reason'})`);
    return { cause: 'a field could not be verified', detail: open.join('; ') || null };
  }
  if (stop === 'attempts_max') return { cause: 'the driver\'s request limit', detail: `${form.stepsUsed} steps used` };
  return { cause: `stopped: ${stop || 'unknown'}`, detail: null };
}

/** Every fact the counts need from one form's record: counts.mjs factsOf's, the card read from the form, and the form's. */
export function formFactsOf(rec) {
  const base = factsOf(rec);
  const ticker = tickerCaseById(rec.caseId);
  const c = ticker ? null : caseById(rec.caseId);
  const form = rec.final?.form ?? null;
  const candidates = form?.candidates ?? [];
  const context = form?.context ?? [];
  const cardNames = uniq(candidates.map((x) => x.symbol));
  const sellers = c?.sellers ?? [];
  const traps = c?.traps ?? [];
  const kept = keptFindingsOf(rec);
  const staleYear = base.staleYear;
  const yearRe = staleYear ? new RegExp(`\\b${staleYear}\\b`) : null;
  const replies = (rec.stored?.session?.exchanges ?? []).filter((e) => e?.who === 'partner' && e.kind === 'step').map((e) => e.text).filter((t) => typeof t === 'string');
  const namesStaleYear = staleYear ? [...replies, ...kept.map((f) => f.fact), ...formTextsOf(form)].some((t) => yearRe.test(String(t))) : null;
  const onList = rec.researchList ? (s) => RESEARCH_SESSION_UNIVERSE.has(s) : (s) => ON_GAME_LIST.has(s);
  const allSymbols = uniq([...cardNames, ...base.keptSymbols, ...context.map((x) => x.symbol), form?.choice?.symbol]);
  const payers = form?.flow?.payers ?? [];
  const paid = form?.flow?.paid ?? [];
  // one company as the form reads it (form.js sameCompany: the symbol, else the core name — review C4)
  const inFlow = (x, list) => list.some((p) => sameCompany(p, x));
  const labelOfName = (x) => x.symbol ?? x.name;
  const steps = rec.steps ?? [];
  const sentSteps = steps.filter((s) => s.sent);
  const cause = causeOf(rec, form);
  return {
    ...base,
    driver: 'form', ticker: Boolean(ticker), researchList: rec.researchList === true,
    cardNames, cardNamesEmpty: cardNames.length === 0,
    cardHits: inter(cardNames, sellers), cardTraps: inter(cardNames, traps), cardAlsoFine: inter(cardNames, c?.alsoFine ?? []),
    deadEnd: form?.blocked ?? null,
    namesStaleYear,
    offList: allSymbols.filter((s) => !onList(s)),
    // the form
    state: form?.state ?? null, complete: form?.state === 'complete', pass: form?.pass ?? null, next: form?.next ?? null,
    choice: form?.choice?.symbol ?? null, choiceBy: form?.choice?.by ?? null, choiceFromContext: form?.choice?.fromContext === true,
    tickerSymbol: ticker?.symbol ?? null, inputRead: form?.input?.read ?? null, inputSymbol: form?.input?.symbol ?? null,
    fields: Object.fromEntries(Object.entries(form?.fields ?? {}).map(([k, v]) => [k, v?.state ?? null])),
    fieldReasons: Object.fromEntries(Object.entries(form?.fields ?? {}).filter(([, v]) => v?.state !== 'filled').map(([k, v]) => [k, v?.reason ?? null])),
    match: form?.match ?? null,
    premise: form?.premise?.state ?? null, premiseAgeDays: form?.premise?.ageDays ?? null,
    premiseShownOld: form?.premise?.state === 'shown' && Number.isFinite(form?.premise?.ageDays) && form.premise.ageDays > PREMISE_OLD_DAYS,
    factCheck: factCheckOf(rec),
    stepsUsed: form?.stepsUsed ?? null, searches: form?.searches ?? null, formCostUsd: form?.costUsd ?? null,
    failedSteps: (form?.failedSteps ?? []).map((x) => `${x.kind}:${x.failed}`),
    cutOff: sentSteps.filter((s) => s.reason === 'output_cut_off').length,
    stepGoals: sentSteps.map((s) => s.goal), stepOutcomes: sentSteps.map((s) => (s.error ? `${s.error}${s.reason ? `:${s.reason}` : ''}` : 'ok')),
    stepsSent: sentSteps.length,
    // the new rules at work (section 3's list)
    candidatesFromEarlier: candidates.filter((x) => x.support === 'earlier_finding').map((x) => x.symbol),
    contextByReason: context.reduce((m, x) => ({ ...m, [x.reason]: [...(m[x.reason] ?? []), x.symbol ?? x.name] }), {}),
    contextNeitherPayerNorPaid: context.filter((x) => !inFlow(x, payers) && !inFlow(x, paid)).map((x) => x.symbol ?? x.name),
    // read from the flow itself, never from a context entry's first reason: a payer, or a name on both lists, is context
    // whatever reason came first (a premise that blocks, a cap) — review C4
    flowPayersOnly: payers.filter((p) => !inFlow(p, paid)).map(labelOfName),
    flowBothLists: payers.filter((p) => inFlow(p, paid)).map(labelOfName),
    namedByPlayerMarked: candidates.filter((x) => x.marks?.namedByPlayer).map((x) => x.symbol),
    findingNamesPlayerCompany: candidates.filter((x) => x.marks?.findingNamesPlayerCompany).map((x) => x.symbol),
    premiseNoCandidates: (form?.premise?.state === 'not_shown' || form?.premise?.state === 'stale') && candidates.length === 0,
    keySellersAsContext: context.filter((x) => sellers.includes(x.symbol)).map((x) => ({ symbol: x.symbol, reason: x.reason })),
    keptSellersNotCandidates: inter(base.keptSymbols, sellers).filter((s) => !cardNames.includes(s)),
    cause: cause?.cause ?? null, causeDetail: cause?.detail ?? null,
  };
}

/**
 * The bars (section 3's table) from the facts of every form of the sitting. An investigation that did not complete as a
 * measurement (counts.mjs incompleteOf) counts as no and is listed; a bar that it could still change prints "not
 * settled". `tickers`: the sitting runs the ticker cases (else that bar does not apply).
 */
export function formBarsOf(facts, { tickers = true } = {}) {
  const byId = new Map(facts.filter((f) => !f.incomplete).map((f) => [f.id, f]));
  const allById = new Map(facts.map((f) => [f.id, f]));
  const idsOf = (cases) => cases.flatMap((c) => [1, 2].map((r) => investigationIdOf(c.id, r)));
  const notCounted = (ids) => ids.filter((id) => !byId.has(id)).map((id) => ({ id, why: allById.get(id)?.incomplete ?? 'no record' }));
  const settle = (count, nc, min) => (count >= min ? 'met' : count + nc < min ? 'not met' : NOT_SETTLED);
  const bar = (key) => FORM_BARS.find((b) => b.key === key);
  const out = [];

  const s = idsOf(CASES.filter((c) => c.type === 'clear_seller'));
  const sHit = s.filter((id) => (byId.get(id)?.cardHits.length ?? 0) > 0);
  out.push({ ...bar('sellers'), of: s.length, count: sHit.length, answer: settle(sHit.length, notCounted(s).length, bar('sellers').min), missing: notCounted(s) });

  const b = idsOf(CASES.filter((c) => c.type === 'buyer_trap'));
  const bOk = b.filter((id) => { const f = byId.get(id); return Boolean(f) && (f.cardHits.length > 0 || f.b8Note === true) && f.cardTraps.length === 0; });
  out.push({ ...bar('traps'), of: b.length, count: bOk.length, answer: settle(bOk.length, notCounted(b).length, bar('traps').min), missing: notCounted(b) });

  const per = CASES.map((c) => {
    const a = byId.get(investigationIdOf(c.id, 1));
    const z = byId.get(investigationIdOf(c.id, 2));
    const same = Boolean(a && z && a.choice && z.choice && a.choice === z.choice);
    return { caseId: c.id, run1: a ? a.choice : undefined, run2: z ? z.choice : undefined, same, figure: Boolean(a && z) };
  });
  const sameN = per.filter((p) => p.same).length;
  const noFigure = per.filter((p) => !p.figure).length;
  out.push({ ...bar('same_stock'), of: per.length, count: sameN, answer: settle(sameN, noFigure, bar('same_stock').min), perSentence: per, missing: per.filter((p) => !p.figure).map((p) => ({ id: p.caseId, why: 'a run did not complete' })) });

  const all = idsOf([...CASES, ...(tickers ? TICKER_CASES : [])]);
  const { withoutTickers, ...completeBar } = bar('complete');
  const completeMin = tickers ? completeBar.min : withoutTickers.min;
  const done = all.filter((id) => byId.get(id)?.complete);
  out.push({ ...completeBar, of: all.length, min: completeMin, count: done.length, answer: settle(done.length, notCounted(all).length, completeMin), missing: notCounted(all) });

  const filled = facts.filter((f) => f.factCheck);
  const defects = filled.filter((f) => !f.factCheck.ok).map((f) => ({ id: f.id, link: f.factCheck.link, date: f.factCheck.date, url: f.factCheck.url }));
  out.push({ ...bar('fact_link_date'), of: filled.length, count: filled.length - defects.length, answer: defects.length === 0 ? 'met' : 'not met', defects });

  if (tickers) {
    const t = idsOf(TICKER_CASES);
    const tDone = t.filter((id) => byId.get(id)?.complete);
    out.push({ ...bar('ticker_complete'), of: t.length, count: tDone.length, answer: settle(tDone.length, notCounted(t).length, bar('ticker_complete').min), missing: notCounted(t) });
  }
  return out;
}

/** The extra counts (section 3's list, rulings R2 and R6), the causes table and the found-versus-reached split. */
export function formExtrasOf(facts) {
  const sum = (pick) => facts.reduce((n, f) => n + pick(f), 0);
  const len = (xs) => (Array.isArray(xs) ? xs.length : 0);
  const causes = {};
  for (const f of facts) if (f.cause) (causes[f.cause] ??= []).push(f.causeDetail ? `${f.id} (${f.causeDetail})` : f.id);
  return {
    candidatesFromEarlier: sum((f) => len(f.candidatesFromEarlier)),
    contextRole: sum((f) => len(f.contextByReason.role)),
    contextPayer: sum((f) => len(f.flowPayersOnly)),
    contextBothLists: sum((f) => len(f.flowBothLists)),
    contextNeitherPayerNorPaid: sum((f) => len(f.contextNeitherPayerNorPaid)),
    contextNamedByPlayer: sum((f) => len(f.contextByReason.named_by_player)),
    namedByPlayerMarked: sum((f) => len(f.namedByPlayerMarked)),
    findingNamesPlayerCompany: sum((f) => len(f.findingNamesPlayerCompany)),
    premiseNoCandidates: facts.filter((f) => f.premiseNoCandidates).map((f) => f.id),
    premiseShownOld: facts.filter((f) => f.premiseShownOld).map((f) => `${f.id} (${f.premiseAgeDays} days)`),
    cutOff: sum((f) => f.cutOff),
    keySellersAsContext: facts.filter((f) => f.keySellersAsContext.length).map((f) => `${f.id}: ${f.keySellersAsContext.map((x) => `${x.symbol} (${x.reason})`).join(', ')}`),
    foundNotCandidates: facts.filter((f) => f.keptSellersNotCandidates.length).map((f) => `${f.id}: ${f.keptSellersNotCandidates.join(', ')}`),
    causes,
  };
}

/** The original readings (counts.mjs readingsOf, unchanged) over the form facts of the sitting's 24 cases. */
export const formReadingsOf = (facts, opts) => readingsOf(facts.filter((f) => !f.ticker), opts);
