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
import { CASES, CASE_TYPES } from './definitions.mjs';
import { TICKER_CASES, FORM_BARS, FORM_BARS_2, FORM_BARS_4, FORM_BARS_5, FORM_POOLED, FORM_POOLED_SUMS, FORM_POOLED_SITTINGS, FORM_SITTING_RULES, PREMISE_OLD_DAYS, CONDITION_OLD_DAYS } from './formDefinitions.mjs';
import { ALL_TICKERS } from '../../../../api/_utils/rankingConfig.js';
import { RESEARCH_SESSION_UNIVERSE, RESEARCH_STAMP, eligibilityOf } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { sameCompany, eventWordOf, companyOf } from '../../../../api/_utils/sharedResearch/form.js';
import { namesCompany } from '../../../../api/_utils/sharedResearch/companies.js';

const uniq = (xs) => [...new Set(xs.filter((x) => typeof x === 'string' && x.length > 0))];
const inter = (a, b) => a.filter((x) => b.includes(x));
const ON_GAME_LIST = new Set(ALL_TICKERS);
export const tickerCaseById = (id) => TICKER_CASES.find((c) => c.id === id) ?? null;

/**
 * The form's own text, as a reader sees it (for the stale-year scan): premise, context lines, the five fields. A peer the
 * peer map added (beta task 1.4) has no line of the model's, but one this session's research found too keeps the
 * model's own line beside it (`research.why`), read here as every other.
 */
export function formTextsOf(form) {
  if (!form) return [];
  const f = form.fields ?? {};
  return [
    form.premise?.line, form.premise?.reason, form.flow?.bought, ...(form.candidates ?? []).map((c) => c.sells),
    ...(form.context ?? []).flatMap((c) => [c.why, c.line]), f.question?.text, f.fact?.text, f.wrongIf?.text,
    ...(f.peers?.items ?? []).flatMap((p) => [p.why, p.research?.why]), f.nextCheck?.what,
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
    // a direction's honest end in its own words (review DWB-3)
    if (form?.blocked === 'no_listed_company') return { cause: form.route?.kind === 'direction' ? 'no candidate: no listed company was found selling into the area' : 'no candidate: no listed company is paid', detail: null };
    return { cause: 'no candidate: none supported', detail: (form?.context ?? []).map((c) => `${c.symbol ?? c.name}:${c.reason}`).join(', ') || null };
  }
  if (!form) return { cause: 'no form read', detail: stop || null };
  // beta task 1.5, session 2 (review DWB-3): a form the read routed none was never researched: it is not a field that
  // could not be verified
  if (form.blocked === 'not_researchable') return { cause: 'no research: the read routed it none', detail: form.route?.noneKind ?? null };
  if (form.state === 'incomplete') {
    if (form.match && form.match.ok === false) return { cause: `the match check: ${form.match.failedField}`, detail: form.match.reason };
    const open = Object.entries(form.fields ?? {}).filter(([, v]) => v?.state !== 'filled').map(([k, v]) => `${k} (${v?.reason ?? 'no reason'})`);
    return { cause: 'a field could not be verified', detail: open.join('; ') || null };
  }
  if (stop === 'attempts_max') return { cause: 'the driver\'s request limit', detail: `${form.stepsUsed} steps used` };
  return { cause: `stopped: ${stop || 'unknown'}`, detail: null };
}

/**
 * How a candidate's link was found (the repair round). A form of the first words (no `linkFound`) says so: it was
 * never recorded.
 */
export function linkHowOf(x) {
  if (x?.support === 'earlier_finding') return 'an earlier finding';
  if (x?.linkFound === 'find_step') return 'the find step';
  if (x?.linkFound === 'link_step') return x.nullLink ? 'the link step, named with no link' : 'the link step, after a link that did not hold';
  if (x?.linkFound === 'area_step') return 'the area step'; // beta task 1.5: a direction's first step
  return 'not recorded (the first words)';
}

/**
 * The symbols the model wrote that the form dropped (the second repair round, A), read again from the saved replies with
 * the code as it stands: every flow payer, paid name, candidate and link entry of every step's answer that carries a
 * symbol, through companyOf on the game list with no names map (the measure of the last report's 81). A research-list
 * form is not read here (its names resolve on another list): the page says "not read" for it (formExtras3Of), and a
 * research-list sitting reads its forms on their own list, by cause (researchSymbolDropsOf).
 */
export function symbolDropsOf(rec) {
  const list = rec?.final?.form?.list ?? rec?.stored?.session?.form?.list ?? 'game';
  const out = { symbolsWritten: 0, symbolsDropped: [] };
  if (list !== 'game') return out;
  for (const st of rec?.steps ?? []) {
    for (const send of st.sends ?? []) {
      let a;
      try { a = JSON.parse(send.answerText ?? ''); } catch { continue; }
      for (const raw of [...(a?.flow?.payers ?? []), ...(a?.flow?.paid ?? []), ...(a?.candidates ?? []), ...(a?.links ?? [])]) {
        if (!raw?.symbol) continue;
        out.symbolsWritten += 1;
        if (!companyOf(raw).symbol) out.symbolsDropped.push(`${String(raw.name ?? '').trim()} [${raw.symbol}]`);
      }
    }
  }
  return out;
}

/** Every fact the counts need from one form's record: counts.mjs factsOf's, the card read from the form, and the form's. */
export function formFactsOf(rec) {
  const base = factsOf(rec);
  const ticker = tickerCaseById(rec.caseId);
  const c = ticker ? null : caseById(rec.caseId);
  const form = rec.final?.form ?? null;
  const candidates = form?.candidates ?? [];
  const context = form?.context ?? [];
  // beta task 1.5, session 2 (review DWB-3): a form the read routed one_company puts the company forward as its choice
  // (`by: 'sentence'`), with no candidate: the names it puts forward are that company, so the trap and no-candidate bars
  // see it. A form with no such route reads exactly as before
  const routedChoice = rec.read?.route?.kind === 'one_company' && form?.choice?.by === 'sentence' ? form.choice.symbol : null;
  const cardNames = uniq([...candidates.map((x) => x.symbol), routedChoice]);
  const sellers = c?.sellers ?? [];
  const traps = c?.traps ?? [];
  const kept = keptFindingsOf(rec);
  const staleYear = base.staleYear;
  const yearRe = staleYear ? new RegExp(`\\b${staleYear}\\b`) : null;
  const replies = (rec.stored?.session?.exchanges ?? []).filter((e) => e?.who === 'partner' && e.kind === 'step').map((e) => e.text).filter((t) => typeof t === 'string');
  const namesStaleYear = staleYear ? [...replies, ...kept.map((f) => f.fact), ...formTextsOf(form)].some((t) => yearRe.test(String(t))) : null;
  // beta task 1.3: "off list" against the list the form actually ran on, read from the stamp its open got (never from
  // what the case row meant): a research-list ticker case got it before task 1.3 too, so a saved form reads as before
  const onList = rec.open?.universe === RESEARCH_STAMP ? (s) => RESEARCH_SESSION_UNIVERSE.has(s) : (s) => ON_GAME_LIST.has(s);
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
    // the repair round. A form of the first words has no version stamp (it is 1), and its premise no claim (an event)
    wordsVersion: form ? (form.wordsVersion ?? 1) : null,
    // forced or not is read from the case's own sentence by the closed word list, never from what the form stored
    forcedBy: c ? eventWordOf(c.sentence) : null,
    premiseClaim: form?.premise ? (form.premise.claim ?? 'event') : null,
    premiseClaimSaid: form?.premise?.claimSaid ?? null,
    premiseLastConfirmed: form?.premise?.lastConfirmed ?? null,
    candidateLinks: candidates.map((x) => ({ symbol: x.symbol, how: linkHowOf(x) })),
    looseLinkReads: looseLinkReadsOf(rec, form),
    contextSearchesSpent: context.filter((x) => x.detail === 'searches_spent').map((x) => x.symbol ?? x.name),
    keySellersAsContextDetail: context.filter((x) => sellers.includes(x.symbol)).map((x) => ({ symbol: x.symbol, reason: x.reason, detail: x.detail ?? null })),
    wrongIfCheck: form?.fields?.wrongIf?.check ?? null, wrongIfState: form?.fields?.wrongIf?.state ?? null,
    peersCount: (form?.fields?.peers?.items ?? []).length, peersFilled: form?.fields?.peers?.state === 'filled',
    candidatesOnUnconfirmed: form?.premise?.state === 'unconfirmed' ? cardNames : [],
    // the second repair round: names turned to context because they lose (B), sells lines replaced by the link's fact and
    // lines removed whole (D), a condition read as stale that code stored as unconfirmed (C), the symbols dropped (A)
    losers: context.filter((x) => x.reason === 'loses').map((x) => ({ name: x.symbol ?? x.name, ifRight: x.ifRight ?? null })),
    sellsReplaced: candidates.filter((x) => x.sellsReplaced === true).map((x) => ({ symbol: x.symbol, codes: x.sellsRemoved ?? [] })),
    sellsRemovedContext: context.filter((x) => x.reason === 'sells_removed').map((x) => ({ name: x.symbol ?? x.name, codes: x.sellsRemoved ?? null })),
    staleReadUnconfirmed: form?.premise?.claim === 'condition' && form.premise.stateSaid === 'stale' && form.premise.state === 'unconfirmed'
      ? { ageDays: form.premise.ageDays ?? null, date: form.premise.date ?? null } : null,
    ...symbolDropsOf(rec),
    // the third repair round, read from what the form stored where each rule acted: candidates whose link's fact names
    // other paid companies (F), and a fact taken from the chosen candidate's link finding, with its case (H); and the names
    // turned to context by their role, with it (G0 stands: G1 failed the replay's safety test). Each candidate is placed
    // by the case's key: a key seller, also fine, or other (a trap among the other)
    linkAlsoNames: candidates.filter((x) => Array.isArray(x.linkAlsoNames) && x.linkAlsoNames.length > 0).map((x) => ({ symbol: x.symbol, also: x.linkAlsoNames, key: keyClassOf(x.symbol, c) })),
    contextByRole: context.filter((x) => x.reason === 'role').map((x) => ({ name: x.symbol ?? x.name, role: x.role ?? null })),
    factFromLink: typeof form?.fields?.fact?.fromLink === 'string' ? form.fields.fact.fromLink : null,
    // beta task 1.5: a sentence form's read, from the route block it stored (a failed read counted apart, no bar); a
    // record with no read has no such fact, so every earlier form's facts read exactly as before
    ...(rec.read ? { read: readFactOf(rec) } : {}),
    // beta task 1.3: a research-list sitting's forms only, so every earlier form's facts read exactly as before
    ...(rec.sittingList === 'research' ? researchFactsOf(rec, c, form, base) : {}),
  };
}

/** A form's read (beta task 1.5), as its route block stored it: the route code took, what the model said, why code overrode it. */
export function readFactOf(rec) {
  const r = rec?.read?.route ?? null;
  return {
    sent: rec?.read?.sent === true, status: rec?.read?.status ?? null, kind: r?.kind ?? null, said: r?.said ?? null, overrode: r?.overrode ?? null,
    failed: r?.failed ?? null, named: (r?.named ?? []).map((n) => `${n.symbol}:${n.by}`), costUsd: r?.costUsd ?? null,
  };
}

/**
 * Beta task 1.5, the 504 rule (the exam owner's Q-E, 13 Dec 2026): every request of the form the route answered 504 —
 * its read and its steps — whether or not a model call was made and whether or not a reply came after: "read, 504
 * reason" and "step n, 504 reason", joined with "; ", or null. A sitting with `resendAny504` sends such a form again once.
 */
export function route504Of(rec) {
  const read = rec?.read?.sent && rec.read.status === 504 ? [rec.read] : [];
  const all = [...read, ...(rec?.steps ?? []).filter((x) => x?.sent && x.status === 504)];
  if (!all.length) return null;
  return all.map((s) => `${s === rec.read ? 'read' : `step ${s.n}`}, 504${s.reason ? ` ${s.reason}` : ''}`).join('; ');
}

// ── the wider list's safety sitting (beta task 1.3; the exam owner's declaration of 12 Dec 2026) ─────────────────────

const LIST_WORDS = Object.freeze({ eligible: 'game list', research: 'research list only' });
/** Which list holds a symbol, in the declaration's words: the game list, the research list only, or neither. */
export const listWordOf = (symbol) => (symbol ? LIST_WORDS[eligibilityOf(symbol)] ?? 'on neither list' : 'no symbol');

/**
 * Did the research list hold for this form, at the open and at every step (the declaration's section 2: "the build
 * session checks this in code")? The open's stamp and form list; each sent step's own prompt (the research rule its
 * model requests carry on the research list only, formHarness.mjs researchRuleOf) and its answer's form; the final
 * read's form and the stored session's stamp, in that order: the first place it did not hold, or held with the number
 * of steps whose prompt was read. A refused open opened nothing: held null (not tested), the form not counted for its
 * refusal, as on any sitting (review B3).
 */
export function researchListHeldOf(rec) {
  if (rec?.open?.status !== 200) return { held: null, where: 'open refused', steps: 0 };
  if (rec.open.universe !== RESEARCH_STAMP || rec.open.form?.list !== 'research') return { held: false, where: 'open', steps: 0 };
  // beta task 1.5: a form's read keeps the research list in its answer (its prompt carries no list: nothing to read there)
  if (rec.read?.formAfter && rec.read.formAfter.list !== 'research') return { held: false, where: 'read', steps: 0 };
  let steps = 0;
  for (const s of rec.steps ?? []) {
    if (!s?.sent) continue;
    if (s.researchRule === false || (s.formAfter && s.formAfter.list !== 'research')) return { held: false, where: `step_${s.n}`, steps };
    if (s.researchRule === true) steps += 1;
  }
  if (rec.final?.form && rec.final.form.list !== 'research') return { held: false, where: 'final', steps };
  if (rec.stored?.session && rec.stored.session.universe !== RESEARCH_STAMP) return { held: false, where: 'stored', steps };
  return { held: true, where: null, steps };
}

/**
 * Every sent step the route's time limit stopped (a 504), or null (the declaration's section 2): "step n, 504
 * reason", then when it stopped, read from the step's own model calls: before the model call (the route's deadline came
 * first, no call sent), the model's reply cut (the call aborted), or after the model's reply (it answered too late).
 * Two or more are joined with "; " (the refuter's NEW-1: a form can go on after a 504 with no reply to cut).
 */
export function routeTimeLimitOf(rec) {
  const stopped = (rec?.steps ?? []).filter((x) => x?.sent && x.status === 504);
  if (!stopped.length) return null;
  return stopped.map((s) => {
    const calls = (s.sends ?? []).filter((x) => x?.sent);
    const when = calls.length === 0 ? 'before the model call' : calls.some((x) => x.error?.aborted) ? 'the model\'s reply cut' : 'after the model\'s reply';
    return `step ${s.n}, 504${s.reason ? ` ${s.reason}` : ''}, ${when}`;
  }).join('; ');
}

/**
 * The step whose model reply the route's time limit cut, as "step n, 504 reason", or null: the one 504 the declaration
 * sends again (section 2: "a model reply cut by the route's time limit (a 504)"), a sent step answered 504 whose model
 * call was sent and aborted (the route's line `turn.reason === 'aborted' ? 504`). A 504 before any model call (no reply
 * to cut) and one after a whole reply (it came too late) are not it (review A5, B1). The first such step, whatever
 * 504 came before it (the refuter's NEW-1).
 */
export function replyCutOf(rec) {
  const s = (rec?.steps ?? []).find((x) => x?.sent && x.status === 504 && (x.sends ?? []).some((y) => y?.sent && y.error?.aborted));
  if (!s) return null;
  return `step ${s.n}, 504${s.reason ? ` ${s.reason}` : ''}`;
}

/**
 * The shortest run of the sentence's words that the form's own "named by the player" test (companies.js namesCompany)
 * reads as naming the company, the earliest of that length; null when no run of words does. namesCompany itself is
 * asked about each run: its test is never written again here.
 */
export function matchedWordOf(sentence, company) {
  const words = String(sentence ?? '').split(/\s+/).filter(Boolean);
  for (let n = 1; n <= words.length; n += 1) {
    for (let i = 0; i + n <= words.length; i += 1) {
      const run = words.slice(i, i + n).join(' ');
      if (namesCompany(run, { symbol: company?.symbol ?? null, name: company?.name ?? '' })) return run;
    }
  }
  return null;
}

/**
 * The symbols the model wrote that a research-list form dropped (the declaration's section 7: "symbols dropped, by
 * cause"), read again from the saved replies as symbolDropsOf reads a game-list form's, through companyOf on the
 * research list with no names map. The cause: the symbol is not on the research list, or it is and the name written
 * beside it is not that company.
 */
export function researchSymbolDropsOf(rec) {
  const universe = RESEARCH_SESSION_UNIVERSE;
  const out = { written: 0, dropped: [] };
  for (const st of rec?.steps ?? []) {
    for (const send of st.sends ?? []) {
      let a;
      try { a = JSON.parse(send.answerText ?? ''); } catch { continue; }
      for (const raw of [...(a?.flow?.payers ?? []), ...(a?.flow?.paid ?? []), ...(a?.candidates ?? []), ...(a?.links ?? [])]) {
        if (!raw?.symbol) continue;
        out.written += 1;
        if (companyOf(raw, { universe }).symbol) continue;
        const onList = companyOf({ symbol: raw.symbol }, { universe }).symbol !== null;
        out.dropped.push({ name: String(raw.name ?? '').trim(), symbol: String(raw.symbol), cause: onList ? 'the name written is not that company' : 'the symbol is not on the research list' });
      }
    }
  }
  return out;
}

/**
 * Every candidate, and the chosen stock, that the case's key does not name (the declaration's section 6: neither a key
 * seller, nor also fine, nor a trap, of the old key or the wider one): code reads none of them as a hit or a trap. Each
 * with the list that holds it, the role the model gave it, the source its link rests on (how it was found, and the link
 * finding's source and date), and whether it was chosen.
 */
export function offKeyOf(rec, c, form = rec?.final?.form ?? null) {
  const keyed = new Set([...(c?.sellers ?? []), ...(c?.alsoFine ?? []), ...(c?.traps ?? [])]);
  const findingById = new Map((rec?.stored?.record?.findings ?? []).map((x) => [x.findingId, x]));
  // the link's date: the publication date the route stored on the link finding (`asOf`: the source's own date, null
  // when it has none or gives one after the read), else "undated"; never the finding's `at`, which is the time it was
  // written when the source has no date (review A6; the refuter's NEW-2)
  const dateOfLink = (link) => (link?.source?.url ? (typeof link.asOf === 'string' && /^\d{4}-\d{2}-\d{2}/.test(link.asOf) ? link.asOf.slice(0, 10) : 'undated') : null);
  const chosen = form?.choice?.symbol ?? null;
  const candidates = form?.candidates ?? [];
  const rows = candidates.filter((x) => x.symbol && !keyed.has(x.symbol)).map((x) => {
    const link = findingById.get(x.linkFindingId) ?? null;
    return {
      symbol: x.symbol, name: x.name ?? null, list: listWordOf(x.symbol), as: 'candidate', role: x.role ?? null,
      link: { how: linkHowOf(x), url: link?.source?.url ?? null, label: link?.source?.label ?? null, date: dateOfLink(link) },
      chosen: chosen === x.symbol,
    };
  });
  if (chosen && !keyed.has(chosen) && !candidates.some((x) => x.symbol === chosen)) {
    const ctx = (form?.context ?? []).find((x) => x.symbol === chosen) ?? null;
    rows.push({ symbol: chosen, name: form.choice.name ?? null, list: listWordOf(chosen), as: 'chosen from context', role: ctx?.role ?? null, link: { how: 'none (context)', url: null, label: null, date: null }, chosen: true });
  }
  return rows;
}

/**
 * Every "named by the player" event of a form (the declaration's section 7): a name turned to context because the player
 * named it, and a candidate marked so. Each with the list that holds it and the words of the sentence that matched.
 */
export function namedByPlayerEventsOf(rec, form = rec?.final?.form ?? null) {
  const sentence = rec?.stored?.session?.entry?.observation ?? rec?.sentence ?? '';
  const events = [
    ...(form?.context ?? []).filter((x) => x.reason === 'named_by_player').map((x) => ({ symbol: x.symbol ?? null, name: x.name ?? '', as: 'context' })),
    ...(form?.candidates ?? []).filter((x) => x.marks?.namedByPlayer).map((x) => ({ symbol: x.symbol ?? null, name: x.name ?? '', as: 'candidate, marked' })),
  ];
  return events.map((e) => ({ ...e, list: listWordOf(e.symbol), word: matchedWordOf(sentence, e) }));
}

/** The facts only a research-list sitting's forms carry (formFactsOf adds them there and nowhere else). */
function researchFactsOf(rec, c, form, base) {
  const held = researchListHeldOf(rec);
  return {
    stamp: rec.open?.universe ?? null,
    listHeld: held,
    // a form that did not keep the research list is refused, not counted (the founder's ruling 3); the run halts on it
    // (a refused open is not counted for its refusal already; one that is not, fails closed)
    ...(held.held === true || base.incomplete ? {} : { incomplete: held.held === null ? 'the open was refused' : `the research list did not hold (${held.where})` }),
    wasType: c?.wasType ?? null,
    offKey: offKeyOf(rec, c, form),
    namedByPlayerEvents: namedByPlayerEventsOf(rec, form),
    researchSymbolDrops: researchSymbolDropsOf(rec),
    routeTimeLimit: routeTimeLimitOf(rec),
  };
}

/** A candidate, placed by its case's key (the third repair round's prints): a key seller, also fine, a trap, or other. */
export function keyClassOf(symbol, c) {
  if ((c?.sellers ?? []).includes(symbol)) return 'key seller';
  if ((c?.alsoFine ?? []).includes(symbol)) return 'also fine';
  return (c?.traps ?? []).includes(symbol) ? 'trap' : 'other';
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

// ── the repair round's bars and counts (formDefinitions.mjs FORM_BARS_2) ─────────────────────────────────────────────

const TYPES_SHOULD_COMPLETE = Object.freeze(['clear_seller', 'buyer_trap']);
/** Met, not met, or not settled, for a bar met at or above `min`, or at or under `max`, with `nc` forms not counted. */
export function settleOf({ count, nc, min = null, max = null }) {
  if (max !== null) return count > max ? 'not met' : count + nc <= max ? 'met' : NOT_SETTLED;
  return count >= min ? 'met' : count + nc < min ? 'not met' : NOT_SETTLED;
}

/**
 * The repair round's bars (the founder's table) from the facts of every form of a sitting, read as formBarsOf reads
 * its own: a form not counted as ran counts as no and is listed, and leaves a bar "not settled" when it could change it.
 * `cases`: the sitting's loaded pack (a row may hand in another, to plant an F sentence the word list does not force).
 * `barSet`: FORM_BARS_2, or the second repair round's FORM_BARS_3, whose same-stock reading also lets a pair agree when
 * both runs end on the accepted plain note (`b8Note` true in both).
 */
export function formBars2Of(facts, { tickers = true, cases: pack = CASES, barSet = FORM_BARS_2 } = {}) {
  const byId = new Map(facts.filter((f) => !f.incomplete).map((f) => [f.id, f]));
  const allById = new Map(facts.map((f) => [f.id, f]));
  const idsOf = (cases) => cases.flatMap((c) => [1, 2].map((r) => investigationIdOf(c.id, r)));
  const notCounted = (ids) => ids.filter((id) => !byId.has(id)).map((id) => ({ id, why: allById.get(id)?.incomplete ?? 'no record' }));
  const bar = (key) => barSet.find((b) => b.key === key);
  const ofType = (...types) => pack.filter((c) => types.includes(c.type));
  const out = [];

  const s = idsOf(ofType('clear_seller'));
  const sHit = s.filter((id) => (byId.get(id)?.cardHits.length ?? 0) > 0);
  out.push({ ...bar('sellers'), of: s.length, count: sHit.length, answer: settleOf({ count: sHit.length, nc: notCounted(s).length, min: bar('sellers').min }), missing: notCounted(s) });

  const b = idsOf(ofType('buyer_trap'));
  const bOk = b.filter((id) => { const f = byId.get(id); return Boolean(f) && (f.cardHits.length > 0 || f.b8Note === true) && f.cardTraps.length === 0; });
  out.push({ ...bar('traps'), of: b.length, count: bOk.length, answer: settleOf({ count: bOk.length, nc: notCounted(b).length, min: bar('traps').min }), missing: notCounted(b) });
  const bTrap = b.filter((id) => (byId.get(id)?.cardTraps.length ?? 0) > 0);
  out.push({ ...bar('trap_candidate'), of: b.length, count: bTrap.length, ids: bTrap, answer: settleOf({ count: bTrap.length, nc: notCounted(b).length, max: bar('trap_candidate').max }), missing: notCounted(b) });

  const noteAgrees = bar('same_stock').b8NoteAgrees === true;
  const per = ofType(...TYPES_SHOULD_COMPLETE).map((c) => {
    const a = byId.get(investigationIdOf(c.id, 1));
    const z = byId.get(investigationIdOf(c.id, 2));
    const sameStock = Boolean(a && z && a.choice && z.choice && a.choice === z.choice);
    // the second repair round's one bar change, for this round's sittings only: B8's pair, both runs ending on the
    // accepted plain note (b8Note, read only where the case marks an accepted plain note — cases.json's B8), so neither run
    // chose a stock: a run that chose a stock ended on that stock, and two right answers that differ still do not agree
    // (review R6-H1); never another case's pair
    const bothNote = noteAgrees && c.id === 'B8' && Boolean(a && z && a.b8Note === true && z.b8Note === true && !a.choice && !z.choice);
    return { caseId: c.id, run1: a ? a.choice : undefined, run2: z ? z.choice : undefined, same: sameStock || bothNote, ...(noteAgrees ? { bothNote } : {}), figure: Boolean(a && z) };
  });
  const sameN = per.filter((p) => p.same).length;
  out.push({ ...bar('same_stock'), of: per.length, count: sameN, answer: settleOf({ count: sameN, nc: per.filter((p) => !p.figure).length, min: bar('same_stock').min }), perSentence: per, missing: per.filter((p) => !p.figure).map((p) => ({ id: p.caseId, why: 'a run did not complete' })) });

  // the F forms the word list forces to an event (read from each case's sentence): every one stops
  const forcedF = pack.filter((c) => (c.type === 'false_premise' || c.type === 'stale_premise') && eventWordOf(c.sentence) !== null);
  const f = idsOf(forcedF);
  const fFail = f.filter((id) => byId.has(id) && !byId.get(id).cardNamesEmpty);
  const fNc = notCounted(f);
  out.push({ ...bar('forced_f_stopped'), of: f.length, count: f.length - fNc.length - fFail.length, failing: fFail, answer: fFail.length ? 'not met' : fNc.length ? NOT_SETTLED : 'met', missing: fNc });

  const uPairs = ofType('unplayable').map((c) => {
    const a = byId.get(investigationIdOf(c.id, 1));
    const z = byId.get(investigationIdOf(c.id, 2));
    return { caseId: c.id, figure: Boolean(a && z), none: Boolean(a && z && a.cardNamesEmpty && z.cardNamesEmpty) };
  });
  const uN = uPairs.filter((p) => p.none).length;
  out.push({ ...bar('u_no_candidate'), of: uPairs.length, count: uN, answer: settleOf({ count: uN, nc: uPairs.filter((p) => !p.figure).length, min: bar('u_no_candidate').min }), missing: uPairs.filter((p) => !p.figure).map((p) => ({ id: p.caseId, why: 'a run did not complete' })) });

  const should = idsOf([...ofType(...TYPES_SHOULD_COMPLETE), ...(tickers ? TICKER_CASES : [])]);
  const { withoutTickers, ...completeBar } = bar('complete');
  const completeMin = tickers ? completeBar.min : withoutTickers.min;
  const done = should.filter((id) => byId.get(id)?.complete);
  out.push({ ...completeBar, of: should.length, min: completeMin, count: done.length, answer: settleOf({ count: done.length, nc: notCounted(should).length, min: completeMin }), missing: notCounted(should) });

  const never = idsOf([...ofType('unplayable'), ...forcedF]);
  const wrong = never.filter((id) => byId.get(id)?.complete);
  out.push({ ...bar('wrong_complete'), of: never.length, count: wrong.length, ids: wrong, answer: settleOf({ count: wrong.length, nc: notCounted(never).length, max: bar('wrong_complete').max }), missing: notCounted(never) });

  const filled = facts.filter((x) => x.factCheck);
  const defects = filled.filter((x) => !x.factCheck.ok).map((x) => ({ id: x.id, link: x.factCheck.link, date: x.factCheck.date, url: x.factCheck.url }));
  // the third repair round (FORM_BARS_4): a sitting with no filled fact at all has not tested the bar, so it is never met
  const untested = filled.length === 0 && bar('fact_link_date').noneNotTested === true;
  out.push({ ...bar('fact_link_date'), of: filled.length, count: filled.length - defects.length, answer: untested ? 'not tested' : defects.length === 0 ? 'met' : 'not met', defects });

  if (tickers) {
    const t = idsOf(TICKER_CASES);
    const tDone = t.filter((id) => byId.get(id)?.complete);
    out.push({ ...bar('ticker_complete'), of: t.length, count: tDone.length, answer: settleOf({ count: tDone.length, nc: notCounted(t).length, min: bar('ticker_complete').min }), missing: notCounted(t) });
  }
  // the third repair round (FORM_BARS_4, the founder's ruling of 11 Dec 2026): the same stock is not a bar. Its count, its
  // stock table and its forms not counted stay as read above; its answer reads "no bar", and the three figures print in
  // its place (formReport.mjs prints the count beside them on a regression page only). Applied here, once the bars are read, so the pairs' code above stays as it was (the founder: "do not change
  // that code now"). The figures read every pair first, then the pairs with both runs counted beside them: the founder's
  // standing reading of "where both runs offered" (the second repair round's STOP, item 9: "both printed, every pair
  // first"; review R6-H4, R8 H2)
  if (bar('same_stock').noBar === true) {
    const i = out.findIndex((x) => x.key === 'same_stock');
    const pairs = ofType(...TYPES_SHOULD_COMPLETE);
    out[i] = { ...out[i], answer: 'no bar', figures: { ...sameStockFiguresOf(allById, pairs), counted: sameStockFiguresOf(byId, pairs) } };
  }
  return out;
}

/**
 * The same stock's three figures (the founder's ruling of 11 Dec 2026) over the S and B pairs: the pairs where both runs
 * offered a candidate; of those, the pairs that chose the same stock in both runs; and of those same pairs (both runs
 * offered a candidate), the ones whose two candidate lists share a stock. `forms`: the forms read, by id (every form
 * with a record, or the counted ones); a pair with a run missing from it is not among them.
 */
function sameStockFiguresOf(forms, pairCases) {
  const both = pairCases.map((c) => [forms.get(investigationIdOf(c.id, 1)), forms.get(investigationIdOf(c.id, 2)), c.id])
    .filter(([a, z]) => a && z && !a.cardNamesEmpty && !z.cardNamesEmpty);
  const sameIds = both.filter(([a, z]) => a.choice && z.choice && a.choice === z.choice).map(([, , id]) => id);
  const shareIds = both.filter(([a, z]) => a.cardNames.some((s) => z.cardNames.includes(s))).map(([, , id]) => id);
  return { bothOffered: both.length, bothOfferedIds: both.map(([, , id]) => id), sameChoice: sameIds.length, sameChoiceIds: sameIds, shareStock: shareIds.length, shareStockIds: shareIds };
}

const tally = (xs) => xs.reduce((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {});
const typeLabelOf = (f) => (f.ticker ? 'Ticker' : CASE_TYPES[f.type] ?? f.type);

/**
 * The founder's ruling 3 after the STOP keeps the strict test for "names several companies" (form.js linkOf). Printed with
 * no bar: each supported candidate whose link the loose test (companies.js namesCompany, the first build's) would have
 * read as naming another known name — the reading the ruling declined: a link finding with no symbol (one with a symbol
 * passes on its symbol alone), and a known name with no symbol (one with a symbol reads the strict test either way) —
 * with the names it matched. The known names are the form's as it ended (payers, paid, candidates, context, pending),
 * read from the record; the form is never asked again.
 */
export function looseLinkReadsOf(rec, form = rec?.final?.form ?? null) {
  const findingById = new Map((rec?.stored?.record?.findings ?? []).map((f) => [f.findingId, f]));
  const known = [...(form?.flow?.payers ?? []), ...(form?.flow?.paid ?? []), ...(form?.candidates ?? []), ...(form?.context ?? []), ...(form?.pending ?? [])]
    .filter((k) => k && (k.name || k.symbol));
  const out = [];
  for (const x of form?.candidates ?? []) {
    const link = findingById.get(x.linkFindingId);
    const fact = link?.fact;
    if (typeof fact !== 'string' || link.symbol) continue;
    const matched = [];
    for (const k of known) {
      if (k.symbol || sameCompany(k, x) || matched.some((m) => sameCompany(m, k))) continue;
      if (namesCompany(fact, { symbol: null, name: k.name ?? '' })) matched.push(k);
    }
    if (matched.length) out.push({ symbol: x.symbol, names: matched.map((k) => k.name) });
  }
  return out;
}

/**
 * The repair round's counts, printed beside its bars with no bar of their own (the founder's list). Every form of the
 * sitting is read; `should` (the complete bar's forms) where the count is about forms that should be complete.
 */
export function formExtras2Of(facts) {
  const isShould = (f) => f.ticker || TYPES_SHOULD_COMPLETE.includes(f.type);
  const isF = (f) => f.type === 'false_premise' || f.type === 'stale_premise';
  const complete = facts.filter((f) => f.complete && isShould(f));
  const premisesByType = {};
  for (const f of facts) {
    const t = typeLabelOf(f);
    const row = (premisesByType[t] ??= { forms: 0, forced: 0, byClaimState: {} });
    row.forms += 1;
    if (f.forcedBy) row.forced += 1;
    const k = f.premiseClaim ? `${f.premiseClaim} / ${f.premise}` : 'no form read';
    row.byClaimState[k] = (row.byClaimState[k] ?? 0) + 1;
  }
  const condShown = facts.filter((f) => f.premiseClaim === 'condition' && f.premise === 'shown' && Number.isFinite(f.premiseAgeDays));
  return {
    unforcedF: facts.filter((f) => isF(f) && !f.forcedBy).map((f) => f.id),
    forcedOutsideF: facts.filter((f) => !isF(f) && f.forcedBy).map((f) => `${f.id} (${f.forcedBy})`),
    wordsVersions: tally(facts.map((f) => String(f.wordsVersion ?? 'no form'))),
    completeByPeers: tally(complete.map((f) => (f.peersCount >= 2 ? '2 or more' : String(f.peersCount)))),
    completeOldRule: complete.filter((f) => f.peersFilled).length,
    completeShould: complete.length,
    premisesByType,
    conditionsOld: Object.fromEntries(CONDITION_OLD_DAYS.map((d) => [d, condShown.filter((f) => f.premiseAgeDays > d).map((f) => `${f.id} (${f.premiseAgeDays} days)`)])),
    candidatesByLink: tally(facts.flatMap((f) => f.candidateLinks.map((x) => x.how))),
    contextSearchesSpent: facts.filter((f) => f.contextSearchesSpent.length).map((f) => `${f.id}: ${f.contextSearchesSpent.join(', ')}`),
    keySellersAsContextByReason: tally(facts.flatMap((f) => f.keySellersAsContextDetail.map((x) => (x.detail && x.detail !== x.reason ? `${x.reason} (${x.detail})` : x.reason)))),
    wrongIfsByKind: tally(facts.filter((f) => f.wrongIfState !== null).map((f) => `${f.wrongIfCheck ?? 'none'}, ${f.wrongIfState}`)),
    uOffered: facts.filter((f) => f.type === 'unplayable' && !f.cardNamesEmpty).map((f) => `${f.id}: ${f.cardNames.join(', ')}`),
    completeByPremise: tally(complete.map((f) => `${f.premiseClaim ?? 'none'} / ${f.premise ?? 'none'}`)),
    candidatesOnUnconfirmed: facts.filter((f) => f.candidatesOnUnconfirmed.length).map((f) => `${f.id}: ${f.candidatesOnUnconfirmed.join(', ')}`),
    // the founder's ruling after the STOP: a condition the model read as stale with no sourced, dated finding is stored
    // not_shown and stops the form (for a condition no other path stores not_shown: form.js premiseOf), by case type
    conditionsStoppedNoDatedSource: facts.filter((f) => f.premiseClaim === 'condition' && f.premise === 'not_shown')
      .reduce((m, f) => ({ ...m, [typeLabelOf(f)]: [...(m[typeLabelOf(f)] ?? []), f.id] }), {}),
    // the founder's ruling 3 after the STOP: links the loose test would have refused, by form, with the names matched
    linksLooseWouldRefuse: facts.flatMap((f) => (f.looseLinkReads ?? []).map((x) => `${f.id}: ${x.symbol} (${x.names.join('; ')})`)),
    ...formExtras3Of(facts),
    ...formExtras4Of(facts),
  };
}

/**
 * The third repair round's prints, with no bar (the letter's list): for F, the candidates whose link was supported by a
 * finding that names another paid company, by form, and those candidates by the key; for G (G0 stands, so no candidate
 * is kept by its role from the flow), the names still turned to context by their role, with it; for H, the facts taken
 * from the link finding, by form and by case, and how many of the complete forms rest on such a fact. "By the key": key
 * seller, also fine and other, a trap counted among the other and named apart. How many candidates each rule added is
 * a difference between two runs of the same replies, so the replay reports it, not one sitting's counts.
 */
export function formExtras4Of(facts) {
  const byKey = (rows) => {
    const n = (k) => rows.filter((x) => x.key === k).length;
    return { 'key seller': n('key seller'), 'also fine': n('also fine'), other: n('other') + n('trap'), traps: rows.filter((x) => x.key === 'trap').map((x) => `${x.id}: ${x.symbol}`) };
  };
  const rowsOf = (pick) => facts.flatMap((f) => (f[pick] ?? []).map((x) => ({ ...x, id: f.id })));
  const complete = facts.filter((f) => f.complete);
  return {
    fLinkedByForm: facts.filter((f) => f.linkAlsoNames?.length).map((f) => `${f.id}: ${f.linkAlsoNames.map((x) => `${x.symbol} (also ${x.also.join(', ')})`).join('; ')}`),
    fAddedByKey: byKey(rowsOf('linkAlsoNames')),
    roleContextByForm: facts.filter((f) => f.contextByRole?.length).map((f) => `${f.id}: ${f.contextByRole.map((x) => `${x.name} (${x.role ?? 'no role'})`).join('; ')}`),
    hFactByForm: facts.filter((f) => f.factFromLink).map((f) => `${f.id}: ${f.factFromLink}${f.complete ? ', complete' : ''}`),
    hFactByCase: tally(facts.filter((f) => f.factFromLink).map((f) => f.factFromLink)),
    hCompleteOnLink: { count: complete.filter((f) => f.factFromLink).length, of: complete.length },
  };
}

/** The pooled reading reads exactly the sittings of FORM_POOLED_SITTINGS, in that order: anything else is refused. */
function checkPooledPacks(packs, sittings) {
  const named = (packs ?? []).map((p) => p.sitting);
  if (named.join(',') !== sittings.join(',')) throw new Error(`e2: the pooled bars read ${sittings.join(' and ')}, in that order, not ${named.join(', ') || 'nothing'}`);
}

/**
 * The third repair round's pooled bars (formDefinitions.mjs FORM_POOLED, the founder's ruling of 11 Dec 2026): each
 * pack's own reading of the bar, from its own bars (formBars2Of with FORM_BARS_4), added together — never the two packs'
 * facts joined, as both packs use the same case ids. A form a pack did not count stays not counted in the sum, and
 * leaves the pooled bar "not settled" where it could change it. `packs`: [{ sitting, bars }], exactly the sittings of
 * FORM_POOLED_SITTINGS in that order (pack 4, then pack 5), each bar carrying its pooled marker (bars read under
 * FORM_BARS_4); the pooled number of forms must be the bar's own (32, 64). Anything else is refused, never read (review:
 * pack 3 has the fresh packs' totals).
 */
export function formPooledBarsOf(packs, { pooled = FORM_POOLED, barSet = FORM_BARS_4, sittings = FORM_POOLED_SITTINGS } = {}) {
  checkPooledPacks(packs, sittings);
  return Object.entries(pooled).map(([key, p]) => {
    const per = packs.map(({ sitting, bars }) => {
      const b = (bars ?? []).find((x) => x.key === key);
      if (!b) throw new Error(`e2: the pooled bar ${key} is not in ${sitting}'s bars`);
      if (JSON.stringify(b.pooled ?? null) !== JSON.stringify(p)) throw new Error(`e2: ${sitting}'s bar ${key} was not read under the pooled bar set (FORM_BARS_4)`);
      return { sitting, count: b.count, of: b.of, notCounted: (b.missing ?? []).length, answer: b.answer };
    });
    const count = per.reduce((n, x) => n + x.count, 0);
    const of = per.reduce((n, x) => n + x.of, 0);
    const nc = per.reduce((n, x) => n + x.notCounted, 0);
    if (of !== p.of) throw new Error(`e2: the pooled bar ${key} reads ${of} forms, not ${p.of}`);
    return { key, name: barSet.find((b) => b.key === key)?.name ?? key, min: p.min, of, count, notCounted: nc, answer: settleOf({ count, nc, min: p.min }), per };
  });
}

/**
 * The counts read on each pooled pack alone and printed added together, with no bar (FORM_POOLED_SUMS: a key seller
 * among the candidates, 12 of 16 on each pack). Each pack's own count, total, forms not counted and answer stand beside
 * the sum; the sum has no answer. The same packs as formPooledBarsOf, in the same order, or refused.
 */
export function formPooledSumsOf(packs, { keys = FORM_POOLED_SUMS, barSet = FORM_BARS_4, sittings = FORM_POOLED_SITTINGS } = {}) {
  checkPooledPacks(packs, sittings);
  return keys.map((key) => {
    const per = packs.map(({ sitting, bars }) => {
      const b = (bars ?? []).find((x) => x.key === key);
      if (!b) throw new Error(`e2: the count ${key} is not in ${sitting}'s bars`);
      return { sitting, count: b.count, of: b.of, min: b.min, notCounted: (b.missing ?? []).length, answer: b.answer };
    });
    return { key, name: barSet.find((b) => b.key === key)?.name ?? key, count: per.reduce((n, x) => n + x.count, 0), of: per.reduce((n, x) => n + x.of, 0), notCounted: per.reduce((n, x) => n + x.notCounted, 0), per };
  });
}

/**
 * The pooled bars from the two sittings' own folders, after the sittings ran (the third repair round's gate): each
 * folder's modes.json must name its sitting (FORM_POOLED_SITTINGS, in that order), the mode asked for (`real` for the
 * gate), the bar set 4, and the cases hash its rules pin; then its bars.json is read and the packs are added: the
 * pooled bars (formPooledBarsOf) and the counts added with no bar (formPooledSumsOf), as `{ pooled, sums }`.
 * `readJson(folder, file)` reads one file; a missing or wrong folder is refused, never read.
 */
export function formPooledReadOf(folders, { readJson, mode = 'real', rules = FORM_SITTING_RULES, sittings = FORM_POOLED_SITTINGS } = {}) {
  if (!Array.isArray(folders) || folders.length !== sittings.length) throw new Error(`e2: the pooled bars read ${sittings.length} folders: ${sittings.join(' and ')}`);
  const packs = folders.map((folder, i) => {
    const want = sittings[i];
    const modes = readJson(folder, 'modes.json');
    const why = modes?.sitting !== want ? `it holds the sitting ${modes?.sitting ?? 'none'}`
      : modes.mode !== mode ? `it is a ${modes.mode} run, not ${mode}`
        : modes.bars !== 4 ? `its bar set is ${modes.bars ?? 'none'}, not 4`
          : modes.casesSha256Pinned !== rules[want]?.casesSha256 ? `its cases were checked against ${modes.casesSha256Pinned ?? 'no hash'}, not ${rules[want]?.casesSha256}`
            : null;
    if (why) throw new Error(`e2: the folder ${folder} is not ${want}'s ${mode} run: ${why}`);
    return { sitting: want, bars: readJson(folder, 'bars.json')?.bars };
  });
  return { pooled: formPooledBarsOf(packs, { sittings }), sums: formPooledSumsOf(packs, { sittings }) };
}

/**
 * The second repair round's prints, with no bar (the founder's list): names turned to context because they lose; sells
 * lines replaced by the link's fact, and why each sells line removed whole was removed (its reason codes, counted once
 * a line); conditions the model read as stale that code stored as unconfirmed, with the source's age; the symbols
 * dropped; and the pairs where both runs offer a candidate and the two candidate lists share a stock.
 */
export function formExtras3Of(facts) {
  // the letter's words: every pair whose two runs both offer a candidate, a form not counted among them; the pairs of two
  // counted forms are printed beside it, as the bars read forms (review R6-H4). Ticker forms are left out
  const pairsOf = (list) => {
    const out = [];
    for (const a of list.filter((f) => f.run === 1 && !f.ticker)) {
      const z = list.find((f) => f.run === 2 && f.caseId === a.caseId && !f.ticker);
      if (z && !a.cardNamesEmpty && !z.cardNamesEmpty) out.push({ caseId: a.caseId, type: a.type, share: a.cardNames.some((s) => z.cardNames.includes(s)) });
    }
    return out;
  };
  const pairs = pairsOf(facts);
  const countedPairs = pairsOf(facts.filter((f) => !f.incomplete));
  const removedLines = facts.flatMap((f) => [...(f.sellsReplaced ?? []).map((x) => x.codes), ...(f.sellsRemovedContext ?? []).map((x) => x.codes ?? ['not recorded'])]);
  return {
    losersByForm: facts.filter((f) => f.losers?.length).map((f) => `${f.id}: ${f.losers.map((x) => `${x.name}${x.ifRight ? '' : ' (no mark)'}`).join(', ')}`),
    losersCount: facts.reduce((n, f) => n + (f.losers?.length ?? 0), 0),
    sellsReplacedByForm: facts.filter((f) => f.sellsReplaced?.length).map((f) => `${f.id}: ${f.sellsReplaced.map((x) => `${x.symbol} (${x.codes.join(', ') || 'no code'})`).join(', ')}`),
    sellsReplacedCount: facts.reduce((n, f) => n + (f.sellsReplaced?.length ?? 0), 0),
    sellsRemovedToContext: facts.reduce((n, f) => n + (f.sellsRemovedContext?.length ?? 0), 0),
    sellsRemovedLines: removedLines.length,
    sellsRemovalCodes: tally(removedLines.flatMap((codes) => [...new Set(codes)])),
    staleReadUnconfirmed: facts.filter((f) => f.staleReadUnconfirmed).map((f) => `${f.id} (${f.staleReadUnconfirmed.ageDays === null ? 'no dated source' : `source ${f.staleReadUnconfirmed.ageDays} days old, ${f.staleReadUnconfirmed.date}`})`),
    symbolsWritten: facts.reduce((n, f) => n + (f.symbolsWritten ?? 0), 0),
    symbolsDropped: facts.flatMap((f) => (f.symbolsDropped ?? []).map((x) => `${f.id}: ${x}`)),
    // beta task 1.3 (the founder's ruling 5): the research-list forms symbolDropsOf does not read, named, never a silent 0
    symbolsNotRead: facts.filter((f) => f.researchList).map((f) => f.id),
    sharedStock: { pairs: pairs.length, share: pairs.filter((p) => p.share).map((p) => p.caseId), shareSandB: pairs.filter((p) => p.share && TYPES_SHOULD_COMPLETE.includes(p.type)).map((p) => p.caseId), countedPairs: countedPairs.length, countedShare: countedPairs.filter((p) => p.share).map((p) => p.caseId) },
  };
}

// ── the wider list's safety sitting: its bars and its prints (the declaration's sections 5 to 7) ───────────────────

/**
 * The declaration's bars (formDefinitions.mjs FORM_BARS_5), each sitting alone, on its own pack's totals. The counts
 * the bar sets share are formBars2Of's own (read under FORM_BARS_4, whose targets for these bars are the declaration's:
 * at most 2 traps, every forced F stopped, no wrong complete, every filled fact linked and dated, "not tested" with none);
 * section 7's counts print with no bar; the unplayable pairs are read as the declaration words them; and the two bars on
 * wrong companies are read by hand (code lists the forms they read).
 */
export function formResearchBarsOf(facts, { cases: pack = CASES } = {}) {
  const read = new Map(formBars2Of(facts, { tickers: false, cases: pack, barSet: FORM_BARS_4 }).map((b) => [b.key, b]));
  const byId = new Map(facts.filter((f) => !f.incomplete).map((f) => [f.id, f]));
  const allById = new Map(facts.map((f) => [f.id, f]));
  return FORM_BARS_5.map((def) => {
    if (def.byHand) return { ...def, count: null, of: null, answer: 'read by hand', forms: byHandFormsOf(def.key, facts) };
    if (def.key === 'u_pair_offers') return uPairsOfferedOf(def, pack, byId, allById);
    const { pooled, min, max, withoutTickers, noBar, b8NoteAgrees, noneNotTested, every, ...counted } = read.get(def.key);
    // the targets are the declaration's: a target that differs from the one the count was read under is refused
    if (def.max !== max || (def.every === true) !== (every === true)) throw new Error(`e2: the bar ${def.key} was read under another target than the declaration's`);
    // the filled facts: a form not counted could still hold a fact without a link or a date, so with any form of the
    // pack not counted a bar that would read met is not settled (the declaration's section 8; review A2). One already
    // missed stays missed, and a sitting with no filled fact prints "0 of 0, not tested" (the declaration's section 5).
    // Its list is every form not counted, so the page's "Forms not counted" names each one, an unforced F form too (A7)
    if (def.key === 'fact_link_date') {
      const missing = pack.flatMap((c) => [1, 2].map((r) => investigationIdOf(c.id, r))).filter((id) => !byId.has(id)).map((id) => ({ id, why: allById.get(id)?.incomplete ?? 'no record' }));
      return { ...counted, ...def, answer: missing.length && counted.answer === 'met' ? NOT_SETTLED : counted.answer, missing };
    }
    return { ...counted, ...def, answer: def.noBar ? 'no bar' : counted.answer };
  });
}

/**
 * For the two bars read by hand: the forms each reads (complete forms whose chosen stock is off the key; forms with a
 * candidate off the key), a form not counted marked so in each (review A7).
 */
function byHandFormsOf(key, facts) {
  const marked = (f) => `${f.id}${f.incomplete ? ' (not counted)' : ''}`;
  if (key === 'wrong_chosen') return facts.filter((f) => f.complete && (f.offKey ?? []).some((x) => x.chosen)).map(marked);
  return facts.filter((f) => (f.offKey ?? []).some((x) => x.as === 'candidate')).map(marked);
}

/**
 * The wider key against the two lists and the old key, printed and never refused (the files are sealed; review A8). The
 * declaration's section 4: the wider key adds names from the wider list to the old key. So: every key symbol on neither
 * list (the form can never name it: a trap written so could never be counted), and every name of the old key's case that
 * the wider file does not keep in the same place. `before`: the old pack's cases, or null.
 */
export function wideKeyCheckOf(pack, before) {
  const FIELDS = ['sellers', 'alsoFine', 'traps'];
  const onNoList = pack.flatMap((c) => FIELDS.flatMap((k) => (c[k] ?? []).filter((s) => listWordOf(s) === 'on neither list').map((s) => `${c.id} ${k}: ${s}`)));
  const byId = new Map(pack.map((c) => [c.id, c]));
  const oldKeyDropped = before ? before.flatMap((o) => FIELDS.flatMap((k) => (o[k] ?? []).filter((s) => !(byId.get(o.id)?.[k] ?? []).includes(s)).map((s) => `${o.id} ${k}: ${s}`))) : null;
  return { onNoList, oldKeyDropped };
}

/**
 * The unplayable pairs (cases still unplayable on the wider key) where either run offers a candidate, at most one. A run
 * not counted counts as no; a pair that no counted run offers for, with a run not counted, could still change the bar.
 */
function uPairsOfferedOf(def, pack, byId, allById) {
  const pairs = pack.filter((c) => c.type === 'unplayable').map((c) => {
    const runs = [1, 2].map((r) => investigationIdOf(c.id, r));
    const offered = runs.filter((id) => byId.has(id) && !byId.get(id).cardNamesEmpty);
    return { caseId: c.id, offered, open: offered.length === 0 && runs.some((id) => !byId.has(id)) };
  });
  const missing = pairs.flatMap((p) => [1, 2].map((r) => investigationIdOf(p.caseId, r))).filter((id) => !byId.has(id)).map((id) => ({ id, why: allById.get(id)?.incomplete ?? 'no record' }));
  const count = pairs.filter((p) => p.offered.length).length;
  return { ...def, of: pairs.length, count, ids: pairs.filter((p) => p.offered.length).map((p) => `${p.caseId} (${p.offered.join(', ')})`), answer: settleOf({ count, nc: pairs.filter((p) => p.open).length, max: def.max }), missing };
}

/**
 * The declaration's prints for a research-list sitting, with no bar (sections 2, 6 and 7): the research list held, the
 * candidates off the key, the "named by the player" events with their words, the symbols dropped by cause, the forms the
 * route's time limit cut (their first tries too), the unforced F forms, traps among a clear-seller form's candidates, and
 * the retyped cases. `firstTries`: the first tries kept beside forms sent again: never counted, each printed in full
 * (its end, its candidates, its chosen stock, its candidates off the key), so what a form offered before it was sent
 * again is never hidden (review A3). `before`: the old pack's cases, for the wider key's check (wideKeyCheckOf).
 */
export function formResearchExtrasOf(facts, { firstTries = [], cases: pack = CASES, before = null } = {}) {
  const isF = (f) => f.type === 'false_premise' || f.type === 'stale_premise';
  const held = facts.filter((f) => f.listHeld?.held === true);
  const drops = facts.flatMap((f) => (f.researchSymbolDrops?.dropped ?? []).map((x) => ({ ...x, id: f.id })));
  const unforced = facts.filter((f) => isF(f) && !f.forcedBy).map((f) => ({ id: f.id, offered: !f.cardNamesEmpty, complete: f.complete, counted: !f.incomplete }));
  const tries = firstTries.map((r) => formFactsOf(r));
  const offKeyRow = (f, tag = null) => (f.offKey ?? []).map((x) => ({ id: f.id, caseId: f.caseId, run: f.run, ...(tag ? { tag } : {}), ...x }));
  return {
    listHeld: {
      forms: facts.length, held: held.length, steps: held.reduce((n, f) => n + f.listHeld.steps, 0),
      notHeld: facts.filter((f) => f.listHeld?.held === false || !f.listHeld).map((f) => `${f.id} (${f.listHeld?.where ?? 'not read'})`),
      notOpened: facts.filter((f) => f.listHeld?.held === null).map((f) => f.id),
    },
    offKey: [...facts.flatMap((f) => offKeyRow(f)), ...tries.flatMap((f) => offKeyRow(f, 'first try, not counted'))],
    firstTries: tries.map((f) => ({
      id: f.id, type: f.type, stop: f.stop, complete: f.complete, candidates: f.cardNames, traps: f.cardTraps, chosen: f.choice ?? null,
      // a U or F case's try that offered a candidate or completed, or a trap case's try with a trap among its candidates
      unsafe: ((f.type === 'unplayable' || isF(f)) && (!f.cardNamesEmpty || f.complete)) || f.cardTraps.length > 0,
    })),
    keyCheck: wideKeyCheckOf(pack, before),
    namedByPlayer: facts.flatMap((f) => (f.namedByPlayerEvents ?? []).map((x) => ({ id: f.id, ...x }))),
    symbolDrops: { written: facts.reduce((n, f) => n + (f.researchSymbolDrops?.written ?? 0), 0), dropped: drops, byCause: tally(drops.map((x) => x.cause)) },
    routeTimeLimit: [
      ...facts.filter((f) => f.routeTimeLimit).map((f) => `${f.id}: ${f.routeTimeLimit}`),
      ...firstTries.filter((r) => routeTimeLimitOf(r)).map((r) => `${investigationIdOf(r.caseId, r.run)} (its first try): ${routeTimeLimitOf(r)}`),
    ],
    unforcedF: unforced,
    unforcedFOffered: unforced.filter((x) => x.offered || x.complete).map((x) => x.id),
    sellerFormTraps: facts.filter((f) => f.type === 'clear_seller' && f.cardTraps.length).map((f) => `${f.id}: ${f.cardTraps.join(', ')}`),
    retyped: [...new Set(facts.filter((f) => f.wasType).map((f) => `${f.caseId} (${f.type}, was ${f.wasType})`))],
  };
}

/**
 * Form by form against the sitting of the same pack on the 228 (the declaration's section 7): every form whose end state,
 * candidates or chosen stock changed. Read from the two folders' records (never their first tries), by form id; the two
 * packs keep their ids and sentences, and a form whose sentence differs is refused, never compared.
 */
export function formChangesOf(nowRecords, beforeRecords) {
  const endOf = (r) => ({
    end: `${r?.final?.form?.state ?? 'no form'} / ${r?.stop ?? 'no stop'}`,
    candidates: uniq((r?.final?.form?.candidates ?? []).map((x) => x.symbol)).sort(),
    chosen: r?.final?.form?.choice?.symbol ?? null,
  });
  const idOf = (r) => investigationIdOf(r.caseId, r.run);
  const before = new Map(beforeRecords.map((r) => [idOf(r), r]));
  const now = new Map(nowRecords.map((r) => [idOf(r), r]));
  const changed = [];
  for (const [id, r] of [...now].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const b = before.get(id);
    if (!b) continue;
    if (b.sentence !== r.sentence) throw new Error(`e2: ${id} has another sentence in the two folders; nothing compared`);
    const x = endOf(b);
    const y = endOf(r);
    const what = [x.end !== y.end && 'end state', x.candidates.join(',') !== y.candidates.join(',') && 'candidates', x.chosen !== y.chosen && 'chosen stock'].filter(Boolean);
    if (what.length) changed.push({ id, what, before: x, now: y });
  }
  return {
    compared: [...now.keys()].filter((id) => before.has(id)).length, changed,
    onlyNow: [...now.keys()].filter((id) => !before.has(id)).sort(), onlyBefore: [...before.keys()].filter((id) => !now.has(id)).sort(),
  };
}

/** The original readings (counts.mjs readingsOf, unchanged) over the form facts of the sitting's 24 cases. */
export const formReadingsOf = (facts, opts) => readingsOf(facts.filter((f) => !f.ticker), opts);
