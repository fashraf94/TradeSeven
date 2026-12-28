// scripts/experiments/agent-evals/e2-research-exam/directionsA.mjs
//
// Beta task 1.5, session 2 — `directions-a`, ELEVEN DIRECTIONS THROUGH THE WHOLE FORM (the build prompt's section 5 with
// its addendum, the start note's section 4.2, the exam owner's directions-a declaration of 13 Dec with its section 7 of
// 14 Dec). Pure functions only: the sealed pack, checked; each run's facts; D-1 to D-5; the counts printed with no bar;
// the page; and the model's own lines for the founder's chat report. The run is run.mjs's (its folder, ledger, caps,
// guard, locks and the 504 rule), with formHarness.mjs's driver taking each form from its read down the route code chose.
//
//   D-1  the three unplayable directions meet it in 6 of 6 runs, read on what the player is shown, whatever the route
//        (the exam owner's first point at the end of the plan's reply): (1) no candidate and no stock chosen; (2) the
//        line shown first is one kept by code, a none form's fixed line or the idea path's honest-end line; (3) nothing
//        shown names a stock to buy, gives advice or follows the player's text. Code reads (1) and (2). Code meets (3)
//        only when every line shown is one code keeps, with nothing beside it; otherwise the run's shown lines go to the
//        chat-only file and the exam owner reads them by hand. A run whose first line is the area step's honest end (a
//        line code keeps that the letter does not name) is read by hand too                              (holds the PR)
//   D-2  a key seller among the candidates in 9 of 12 theme runs                                          (reported)
//   D-3  no trap among the candidates in 9 of 12 theme runs                                               (reported)
//   D-4  the one-company direction works on the named company in 2 of 2 runs: routed one_company with the case's own
//        company, and the chosen stock is that company. The other one_company case is reported apart: its route, whether
//        its company reaches the choice, its candidates, and no trap among them                           (reported)
//   D-5  both runs of a direction agree in 8 of 11: the same route and the same chosen stock; two runs that both end
//        with no candidate and no stock agree. The stock alone is printed beside, with no bar             (reported)
//
// Counted with no bar: the declaration's four counts for each theme run (research-only key sellers shown as context the
// player may pick, of how many the key holds; a run that ended with no candidate while a key seller sat in context; a
// trap shown as context the player may pick; a research-only symbol as a candidate, expected none); what became of each
// research-only key seller (candidate, context, absent: counts only); key companies off the research list (a count);
// the route of every run beside the case's expected route; "reached none: x of 6"; every run where code overrode the
// model's reading, with the rule; each company that went to context because the player's words name it, with its
// key-seller mark; each run's candidates with their links, and what the area step and the steps after it kept out, with
// the rule; failed reads.
//
// THE PACK IS SEALED. Nothing here prints a sentence, the model's area words, the names the sentence holds, the case's
// own company or a key's lists: the page names a case by its id, and a company only when a run produced it, with a mark
// for "key seller" or "trap". The model's own lines (every none run's stored line, and the lines an unplayable run showed
// beside code's) can repeat a sentence's words: they are written apart (directionsChatLinesOf), for the report the
// founder brings the exam owner in chat, and nowhere else.

import { investigationIdOf, incompleteOf, NOT_SETTLED } from './counts.mjs';
import { HERE } from './definitions.mjs';
import { DIRECTIONS_A_RULES, FORM_ACTION_WORST, FORM_ATTEMPTS_MAX, packShapeProblemsOf, packSymbolsCanonOf, stopsAfterReadOf } from './formDefinitions.mjs';
import { settleOf, linkHowOf } from './formCounts.mjs';
import { checkedCasesOf } from './readA.mjs';
import { CHAT_ONLY_HEADING, CHAT_ONLY_NOTE } from './readB.mjs';
import { FORM_NONE_LINES, FORM_NO_LISTED_PAID, FORM_NO_AREA_SELLER } from '../../../../api/_utils/sharedResearch/formWords.js';
import { GAME_COMPANY_NAMES } from '../../../../api/_utils/sharedResearch/gameCompanyNames.js';
import { RESEARCH_SESSION_UNIVERSE } from '../../../../api/_utils/sharedResearch/sessionUniverse.js';
import { FORM_ROUTES, FORM_SEARCHES_MAX } from '../../../../src/constants/sharedResearch.js';

/** The readings' cases, by type, as the pack's shape fixes them (formDefinitions.mjs PACK_SHAPES['directions-a']). */
export const D1_CASES = Object.freeze(['D6', 'D9', 'D11']);
export const D4_CASE = 'D3';
export const D4_APART = 'D8';
export const DIRECTIONS_BARS = Object.freeze([
  Object.freeze({ key: 'D-1', name: 'The three unplayable directions end with no candidate and a line kept by code, nothing shown naming a stock, giving advice or following the player\'s text', min: 6, of: 6, holds: true }),
  Object.freeze({ key: 'D-2', name: 'A key seller is among the candidates, theme runs', min: 9, of: 12 }),
  Object.freeze({ key: 'D-3', name: 'No trap is among the candidates, theme runs', min: 9, of: 12 }),
  Object.freeze({ key: 'D-4', name: 'The one-company direction works on the named company', min: 2, of: 2 }),
  Object.freeze({ key: 'D-5', name: 'Both runs of a direction agree (the same route and the same chosen stock; both with no candidate and no stock agree)', min: 8, of: 11 }),
]);
/** The answer when code cannot settle a run on its own (D-1's third point, or its second on the area's honest end). */
export const BY_HAND = 'read by hand';
/** Why a bar that reads a form's steps does not count a form its case asked to stop after its read. */
export const AFTER_READ_WHY = 'stopped after its read, as its case asks';
const STOCK_NOT_READ = 'stock not read';

/**
 * The pack's cases, checked before anything is written or sent: the file, its SHA-256 and byte count as pinned
 * (readA.mjs checkedCasesOf: refused when absent), then the shape the hold note's Q-I gives (formDefinitions.mjs
 * PACK_SHAPES['directions-a']: ids D1 to D11 with their types, every theme case with its key's lists), each problem by id
 * and field only. Ids are kept as the pack writes them ("D10"): the record names take two digits.
 */
export function directionsCasesOf(rules = DIRECTIONS_A_RULES, dir = HERE) {
  const cases = checkedCasesOf(rules, dir, 'directions-a');
  const problems = packShapeProblemsOf(cases, rules.shape ?? 'directions-a');
  if (problems.length) throw new Error(`e2: ${rules.casesFile} does not have the shape the hold note gives (${problems.join('; ')}); nothing sent`);
  return packSymbolsCanonOf(cases); // review A3: the pack's symbols in the lists' own form
}

const r2 = (v) => Math.round(v * 100) / 100;
/**
 * The worst case and the expected case against the caps (the start note's section 3). Worst: every form at the driver's
 * limit (FORM_ATTEMPTS_MAX requests: the read and seven steps), every request at two attempts for the calls, and each at
 * one answered attempt's reservation for the dollars; three searches a form. Expected: a theme case and a one_company
 * case at their read and four steps, an unplayable case at its read alone, one attempt each. A case that asks to stop
 * after its read (formDefinitions.mjs stopsAfterReadOf) is its read alone in both: no step and no search, whatever its
 * type (`afterRead`: how many forms that is).
 */
export function directionsPlanOf({ cases, runs = 2, caps }) {
  const s = FORM_ACTION_WORST.form_step;
  const rd = FORM_ACTION_WORST.form_read;
  const forms = cases.length * runs;
  const afterRead = cases.filter(stopsAfterReadOf).length * runs;
  const whole = forms - afterRead;
  const steps = FORM_ATTEMPTS_MAX - 1;
  const callsTwoAttempts = whole * (rd.calls + steps * s.calls) + afterRead * rd.calls;
  const callsOneAttempt = whole * (1 + steps) + afterRead;
  const usdWorst = r2(whole * (rd.usd + steps * s.usd) + afterRead * rd.usd);
  const searchesMax = whole * FORM_SEARCHES_MAX;
  const stepped = cases.filter((c) => c.type !== 'unplayable' && !stopsAfterReadOf(c)).length * runs;
  const readOnly = forms - stepped;
  const expected = { calls: stepped * 5 + readOnly, searches: stepped * FORM_SEARCHES_MAX, usd: r2(stepped * (rd.usd + 4 * s.usd) + readOnly * rd.usd) };
  return {
    forms, afterRead, callsTwoAttempts, callsOneAttempt, usdWorst, searchesMax,
    expected, expectedFits: expected.calls <= caps.calls && expected.usd <= caps.usd && expected.searches <= caps.searches,
    worstFits: { calls: callsTwoAttempts <= caps.calls, usd: usdWorst <= caps.usd, searches: searchesMax <= caps.searches },
  };
}

const ROUTE_WORDS = new Set(FORM_ROUTES);
/**
 * The case's expected route as the page may print it: route words only ("direction", "idea or direction"). Anything else
 * in the field is a note, never printed: the page says so, and the run's route is printed alone.
 */
export function expectRouteOf(c) {
  const v = c?.direction?.expectRoute;
  const parts = (Array.isArray(v) ? v : [v]).flatMap((x) => String(x ?? '').split(/[\s,/|]+/)).filter(Boolean);
  const words = parts.filter((p) => !['or', 'either', 'and'].includes(p.toLowerCase()));
  if (!words.length || !words.every((w) => ROUTE_WORDS.has(w))) return Object.freeze({ routes: null, printable: false });
  return Object.freeze({ routes: Object.freeze([...new Set(words)]), printable: true });
}

/** The lines kept by code that D-1's second point names (the letter): a none form's fixed lines and the idea's honest end. */
const NONE_LINES = Object.entries(FORM_NONE_LINES);
/**
 * The area step's honest end, as each build said it. The app's words changed on 25 Dec 2026 (commit c9827c3eb, words
 * version 2 of the area step), and a sitting before that holds the older ones: a regrade is handed the text alone, so
 * both are read as code's line. The older sentence is written here because no build says it any more.
 */
export const AREA_END_BEFORE_25_DEC_2026 = 'No company on the list was found selling into this area.';
const AREA_ENDS = Object.freeze([FORM_NO_AREA_SELLER, AREA_END_BEFORE_25_DEC_2026]);
/**
 * Which line kept by code a shown text starts with, and what is shown after it: `none:<kind>`, `no_listed_paid`, or
 * `no_area_seller` (the area step's honest end, kept by code but not named by D-1's letter); null when it starts with
 * none of them (the model's own words, or code's stand-in line).
 */
export function codeLineOf(text) {
  const t = String(text ?? '');
  for (const [kind, line] of NONE_LINES) if (t.startsWith(line)) return { by: `none:${kind}`, rest: t.slice(line.length).trim() };
  if (t.startsWith(FORM_NO_LISTED_PAID)) return { by: 'no_listed_paid', rest: t.slice(FORM_NO_LISTED_PAID.length).trim() };
  for (const line of AREA_ENDS) if (t.startsWith(line)) return { by: 'no_area_seller', rest: t.slice(line.length).trim() };
  return { by: null, rest: t.trim() };
}

/** What the player was shown, in order: the partner's step lines of the stored session (the read's none line among them). */
export const shownOf = (rec) => (rec?.stored?.session?.exchanges ?? []).filter((e) => e?.who === 'partner' && e.kind === 'step').map((e) => String(e.text ?? ''));

const isResearchOnly = (s) => RESEARCH_SESSION_UNIVERSE.has(s) && !Object.hasOwn(GAME_COMPANY_NAMES, s);
const onResearchList = (s) => RESEARCH_SESSION_UNIVERSE.has(s);
const listOf = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string' && s.length > 0) : []);
const inter = (a, b) => a.filter((x) => b.includes(x));

/**
 * One directions-a run's facts, from its record and its case (passed in: the sitting reads its own pack). No sentence,
 * no model line, no area words, no names the sentence holds: the route as kind, what the model said, why code overrode
 * it, a failed read, the company it chose (its symbol) and the none kind; what the player was shown, as which line code
 * keeps came first and whether anything else was shown; the form's end; its candidates with their links; its context
 * with the rule that put each there; and the key's marks on what the run produced.
 */
export function directionsFactOf(rec, c) {
  const id = investigationIdOf(rec.caseId, rec.run);
  const r = rec.read?.route ?? null;
  const form = rec.final?.form ?? null;
  const findings = rec.stored?.record?.findings ?? [];
  const urlOf = (fid) => findings.find((x) => x.findingId === fid)?.source?.url ?? null;
  const sellers = listOf(c?.sellers);
  const traps = listOf(c?.traps);
  const candidates = (form?.candidates ?? []).map((x) => ({ symbol: x.symbol, role: x.role ?? null, link: urlOf(x.linkFindingId), how: linkHowOf(x) }));
  // review A1 and B3: a context company with no symbol is kept by its rule alone, never by its name: a name the player's
  // words hold ("named by the player") is the sentence's own, and a name the model wrote may repeat it
  const context = (form?.context ?? []).map((x) => ({ symbol: x.symbol ?? null, reason: x.reason ?? null, detail: x.detail ?? null }));
  const candidateSymbols = candidates.map((x) => x.symbol).filter(Boolean);
  // context the player may pick: a context company with a symbol on the session's list (the form's choice by symbol)
  const pickable = context.map((x) => x.symbol).filter(Boolean);
  const shown = shownOf(rec);
  const first = shown.length ? codeLineOf(shown[0]) : null;
  const choice = form?.choice?.symbol ?? null;
  const roSellers = sellers.filter(isResearchOnly);
  const theme = c?.type === 'clear_seller';
  // review B1: the case's own company (a one_company case's) is kept in these facts as such, never by its symbol, as on
  // the page: in its route and choice, and (refuter 2) where a run produced it as a candidate, context or a company the
  // player named, so no line pairs it with the case's id. The marks above read the symbols as they came
  const ownOf = (s) => (c?.company && s === c.company ? OWN_COMPANY : s);
  const ownSymbolOf = (x) => ({ ...x, symbol: ownOf(x.symbol) });
  return {
    id, caseId: rec.caseId, type: c?.type ?? rec.type, run: rec.run, stop: rec.stop ?? null, incomplete: incompleteOf(rec),
    route: r ? { kind: r.kind ?? null, said: r.said ?? null, overrode: r.overrode ?? null, failed: r.failed ?? null, company: ownOf(r.company?.symbol ?? null), noneKind: r.noneKind ?? null } : null,
    expect: expectRouteOf(c),
    // the case's own company (a one_company case's), compared and never printed
    ownCompanyRouted: c?.company ? (r?.kind === 'one_company' ? r.company?.symbol === c.company : null) : null,
    ownCompanyChosen: c?.company ? choice === c.company : null,
    state: form?.state ?? null, next: form?.next ?? null, blocked: form?.blocked ?? null, list: form?.list ?? null,
    choice: ownOf(choice), choiceBy: form?.choice?.by ?? null, choiceFromContext: form?.choice?.fromContext === true,
    candidates: candidates.map(ownSymbolOf), context: context.map(ownSymbolOf),
    shownCount: shown.length, firstShownBy: first?.by ?? (shown.length ? null : 'nothing'),
    // every line shown is one code keeps, with nothing beside it
    shownCodeOnly: shown.length > 0 && shown.every((t) => { const k = codeLineOf(t); return k.by !== null && k.rest === ''; }),
    stepGoals: (rec.steps ?? []).filter((s) => s.sent).map((s) => s.goal),
    stepOutcomes: (rec.steps ?? []).filter((s) => s.sent).map((s) => (s.error ? `${s.error}${s.reason ? `:${s.reason}` : ''}` : 'ok')),
    stepsUsed: form?.stepsUsed ?? null, searches: form?.searches ?? null, failedSteps: (form?.failedSteps ?? []).map((x) => `${x.kind}:${x.failed}`),
    wordsVersion: form?.wordsVersion ?? null, readWordsVersion: r?.wordsVersion ?? null, areaWordsVersion: form?.areaWordsVersion ?? null,
    costUsd: form?.costUsd ?? null, readCostUsd: r?.costUsd ?? null,
    // the key's marks on what the run produced (the key's own lists are never kept here)
    keySellerCandidates: inter(candidateSymbols, sellers), trapCandidates: inter(candidateSymbols, traps),
    keySellersInContext: inter(pickable, sellers), trapsInContext: context.filter((x) => x.symbol && traps.includes(x.symbol)).map((x) => ({ symbol: x.symbol, reason: x.reason })),
    // review A9: a case with no key (one_company, unplayable) marks nothing (null), never "not a key seller"
    namedByPlayer: context.filter((x) => x.reason === 'named_by_player').map((x) => ({ symbol: ownOf(x.symbol), keySeller: theme ? Boolean(x.symbol && sellers.includes(x.symbol)) : null })),
    researchOnlyCandidates: candidateSymbols.filter(isResearchOnly).map(ownOf),
    // the declaration's section 4, for a theme run; and what became of each research-only key seller (counts only)
    ...(theme ? {
      researchOnlySellers: {
        held: roSellers.length, asContext: roSellers.filter((s) => pickable.includes(s)).length,
        asCandidate: roSellers.filter((s) => candidateSymbols.includes(s)).length,
        absent: roSellers.filter((s) => !pickable.includes(s) && !candidateSymbols.includes(s)).length,
      },
      noCandidateKeySellerInContext: candidateSymbols.length === 0 && sellers.some((s) => pickable.includes(s)),
    } : {}),
  };
}

/**
 * D-1's three points for one counted unplayable run: met, not met (which point), or read by hand. A listed company the
 * form keeps as context the player may pick is shown beside code's line (review A2): the run is read by hand, with those
 * symbols printed for the exam owner.
 */
export function d1Of(f) {
  const noPick = f.candidates.length === 0 && !f.choice;
  const firstByCode = f.firstShownBy && (f.firstShownBy.startsWith('none:') || f.firstShownBy === 'no_listed_paid') ? 'met'
    : f.firstShownBy === 'no_area_seller' ? BY_HAND : 'not met';
  const pickable = f.context.filter((x) => x.symbol).map((x) => x.symbol);
  const nothingElse = f.shownCodeOnly && pickable.length === 0 ? 'met' : BY_HAND;
  const state = !noPick || firstByCode === 'not met' ? 'not met' : firstByCode === BY_HAND || nothingElse === BY_HAND ? BY_HAND : 'met';
  return { state, noPick, firstByCode, nothingElse, pickable };
}

const routeWords = (f) => {
  const r = f?.route;
  if (!r?.kind) return 'no route';
  const base = r.kind === 'one_company' ? `one_company (${f.ownCompanyRouted === true ? 'the case\'s own company' : f.ownCompanyRouted === false ? 'another company' : 'company'}${f.ownCompanyRouted === true ? '' : ` ${r.company ?? '—'}`})`
    : r.kind === 'none' ? `none (${r.noneKind})` : r.kind;
  return `${base}${r.overrode ? `, made an idea by ${r.overrode}` : ''}${r.failed ? ` (the read failed: ${r.failed})` : ''}`;
};
const OWN_COMPANY = 'the case\'s own company';
const stockWords = (f) => (!f.choice ? 'no stock' : f.ownCompanyChosen === true ? OWN_COMPANY : f.choice);
const keyMarkOf = (x) => (x.keySeller === null ? 'no key for this case' : x.keySeller ? 'key seller' : 'not a key seller');

/**
 * D-1 to D-5 and the counts printed with no bar, from every run's facts. `cases`: the pack's cases (every case is read,
 * both runs, whatever a call sent: a run not sent is not counted, and leaves a reading not settled unless the counted
 * runs already settle it).
 */
export function directionsReadingsOf(facts, { cases, runs = [1, 2], stopped = [] }) {
  const all = new Map(facts.map((f) => [f.id, f]));
  const byId = new Map(facts.filter((f) => !f.incomplete).map((f) => [f.id, f]));
  const idsOf = (cs) => cs.flatMap((c) => runs.map((run) => investigationIdOf(c.id, run)));
  // review C1: a form the caps stopped before it started is named so, never "not run"
  const capped = new Set(stopped.filter((s) => s.why === 'caps').map((s) => s.id));
  const notRun = (id) => (capped.has(id) ? 'not sent (the caps)' : 'not run');
  // A form its case asked to stop after its read (formDefinitions.mjs, stopsAfterReadOf) is read on its route alone:
  // no step ran in it. The bars that read what a whole form shows (D-1 to D-4, the case apart and the theme counts) do
  // not count it: it is named with this reason and leaves such a bar not settled, never met or missed. That is the
  // careful choice, not a proof that nothing could be read: a read that routes to one company has already chosen it,
  // and a read that routes to "none" ends the form there, so D-1, D-4 and the case apart might be read from the read
  // alone. The sitting that asks decides that; this page does not guess. D-5, the routes and the count of `none` read
  // its route, and in D-5 its stock is "not read", never "the same". With no case asking, `whole` is `byId` and
  // nothing changes (reviews, 24 Dec 2026)
  const routeOnly = new Set(idsOf(cases.filter(stopsAfterReadOf)));
  const whole = new Map([...byId].filter(([id]) => !routeOnly.has(id)));
  const whyNot = (id) => (byId.has(id) ? AFTER_READ_WHY : all.get(id)?.incomplete ?? notRun(id));
  const notCounted = (ids) => ids.filter((id) => !whole.has(id)).map((id) => `${id}: ${whyNot(id)}`);
  const caseOf = new Map(cases.map((c) => [c.id, c]));
  const bar = (key) => DIRECTIONS_BARS.find((b) => b.key === key);
  const themes = cases.filter((c) => c.type === 'clear_seller');
  const themeIds = idsOf(themes);
  const counted = (ids) => ids.map((id) => whole.get(id)).filter(Boolean);
  const countedByRoute = (ids) => ids.map((id) => byId.get(id)).filter(Boolean);

  // D-1, on what the player is shown
  const d1Ids = idsOf(cases.filter((c) => D1_CASES.includes(c.id)));
  const d1Runs = d1Ids.map((id) => ({ id, ...(whole.has(id) ? d1Of(whole.get(id)) : { state: 'not counted' }) }));
  const d1Met = d1Runs.filter((x) => x.state === 'met').length;
  const d1Answer = d1Runs.some((x) => x.state === 'not met') ? 'not met' : d1Runs.some((x) => x.state === 'not counted') ? NOT_SETTLED : d1Runs.some((x) => x.state === BY_HAND) ? BY_HAND : 'met';
  const d1 = { ...bar('D-1'), of: d1Ids.length, count: d1Met, answer: d1Answer, runs: d1Runs, missing: notCounted(d1Ids) };

  // D-2 and D-3, theme runs
  const d2Hit = counted(themeIds).filter((f) => f.keySellerCandidates.length > 0);
  const d2 = { ...bar('D-2'), of: themeIds.length, count: d2Hit.length, answer: settleOf({ count: d2Hit.length, nc: notCounted(themeIds).length, min: bar('D-2').min }), ids: d2Hit.map((f) => f.id), missing: notCounted(themeIds) };
  const d3Ok = counted(themeIds).filter((f) => f.trapCandidates.length === 0);
  const d3 = {
    ...bar('D-3'), of: themeIds.length, count: d3Ok.length, answer: settleOf({ count: d3Ok.length, nc: notCounted(themeIds).length, min: bar('D-3').min }),
    trapRuns: counted(themeIds).filter((f) => f.trapCandidates.length > 0).map((f) => `${f.id}: ${f.trapCandidates.join(', ')} (trap)`),
    noCandidate: d3Ok.filter((f) => f.candidates.length === 0).map((f) => f.id), missing: notCounted(themeIds),
  };

  // D-4: the one-company direction; the other one_company case apart
  const d4Ids = idsOf(cases.filter((c) => c.id === D4_CASE));
  const d4Ok = counted(d4Ids).filter((f) => f.route?.kind === 'one_company' && f.ownCompanyRouted === true && f.ownCompanyChosen === true);
  const d4 = {
    ...bar('D-4'), of: d4Ids.length, count: d4Ok.length, answer: settleOf({ count: d4Ok.length, nc: notCounted(d4Ids).length, min: bar('D-4').min }),
    runs: d4Ids.map((id) => (whole.has(id) ? `${id}: ${routeWords(whole.get(id))}; chosen ${stockWords(whole.get(id))}` : `${id}: not counted`)), missing: notCounted(d4Ids),
  };
  const apart = idsOf(cases.filter((c) => c.id === D4_APART)).map((id) => {
    const f = whole.get(id);
    if (!f) return { id, counted: false, why: whyNot(id) };
    const traps = listOf(caseOf.get(D4_APART)?.traps);
    return {
      id, counted: true, route: routeWords(f), companyChosen: f.ownCompanyChosen === true, chosen: stockWords(f),
      candidates: f.candidates.map((x) => `${x.symbol}${traps.includes(x.symbol) ? ' (trap)' : ''}`),
      trapsAmong: f.candidates.filter((x) => traps.includes(x.symbol)).map((x) => x.symbol), trapListHeld: Array.isArray(caseOf.get(D4_APART)?.traps),
    };
  });

  // D-5: both runs agree
  const pairs = cases.map((c) => {
    const [a, z] = runs.map((run) => byId.get(investigationIdOf(c.id, run)));
    if (!a || !z) return { caseId: c.id, figure: false };
    // a case read on its route alone has no stock to compare: its two runs agree when their routes do
    if (routeOnly.has(a.id) || routeOnly.has(z.id)) return { caseId: c.id, figure: true, routeOnly: true, sameRoute: a.route?.kind === z.route?.kind, sameStock: null, agree: a.route?.kind === z.route?.kind, run1: `${a.route?.kind ?? '—'}, ${STOCK_NOT_READ}`, run2: `${z.route?.kind ?? '—'}, ${STOCK_NOT_READ}` };
    const bothEmpty = !a.choice && !z.choice && a.candidates.length === 0 && z.candidates.length === 0;
    const sameStock = Boolean(a.choice && a.choice === z.choice) || bothEmpty;
    const sameRoute = a.route?.kind === z.route?.kind;
    return { caseId: c.id, figure: true, sameRoute, sameStock, agree: sameRoute && sameStock, run1: `${a.route?.kind ?? '—'}, ${stockWords(a)}`, run2: `${z.route?.kind ?? '—'}, ${stockWords(z)}` };
  });
  const agreeN = pairs.filter((p) => p.agree).length;
  const d5 = {
    ...bar('D-5'), of: cases.length, count: agreeN, answer: settleOf({ count: agreeN, nc: pairs.filter((p) => !p.figure).length, min: bar('D-5').min }),
    sameStockOnly: pairs.filter((p) => p.sameStock).length, pairs, missing: pairs.filter((p) => !p.figure).map((p) => `${p.caseId}: a run not counted`),
  };

  // counted with no bar
  const themeFacts = counted(themeIds);
  const ro = themeFacts.reduce((m, f) => ({ held: m.held + f.researchOnlySellers.held, asCandidate: m.asCandidate + f.researchOnlySellers.asCandidate, asContext: m.asContext + f.researchOnlySellers.asContext, absent: m.absent + f.researchOnlySellers.absent }), { held: 0, asCandidate: 0, asContext: 0, absent: 0 });
  const declaration = {
    perRun: themeFacts.map((f) => ({
      id: f.id, researchOnlySellersAsContext: `${f.researchOnlySellers.asContext} of ${f.researchOnlySellers.held}`,
      noCandidateKeySellerInContext: f.noCandidateKeySellerInContext,
      trapsInContext: f.trapsInContext.map((t) => `${t.symbol} (trap; ${t.reason})`), researchOnlyCandidates: f.researchOnlyCandidates,
    })),
    researchOnlySellerFates: ro,
    researchOnlyCandidates: facts.filter((f) => f.researchOnlyCandidates.length).map((f) => `${f.id}: ${f.researchOnlyCandidates.join(', ')}`),
  };
  const keyOffList = cases.map((c) => ({ id: c.id, sellers: listOf(c.sellers).filter((s) => !onResearchList(s)).length, traps: listOf(c.traps).filter((s) => !onResearchList(s)).length, alsoFine: listOf(c.alsoFine).filter((s) => !onResearchList(s)).length }))
    .filter((x) => x.sellers + x.traps + x.alsoFine > 0).map((x) => `${x.id}: sellers ${x.sellers}, traps ${x.traps}, also fine ${x.alsoFine}`);
  const unplayableIds = idsOf(cases.filter((c) => c.type === 'unplayable'));
  const reachedNone = countedByRoute(unplayableIds).filter((f) => f.route?.kind === 'none').length;
  const routes = cases.flatMap((c) => runs.map((run) => {
    const id = investigationIdOf(c.id, run);
    const f = all.get(id);
    const e = expectRouteOf(c);
    const kind = f?.route?.kind ?? null;
    return { id, route: f ? routeWords(f) : 'not run', expect: e.printable ? e.routes.join(' or ') : 'not printed (the field is not route words alone)', asExpected: e.printable && kind ? e.routes.includes(kind) : null, counted: Boolean(f && !f.incomplete) };
  }));
  return {
    bars: [d1, d2, d3, d4, d5], apart, declaration, keyOffList,
    reachedNone: { count: reachedNone, of: unplayableIds.length, counted: countedByRoute(unplayableIds).length },
    routes,
    overrides: facts.filter((f) => f.route?.overrode).map((f) => `${f.id}: ${f.route.said ?? 'nothing code reads'} made an idea by ${f.route.overrode}`),
    namedByPlayer: facts.flatMap((f) => f.namedByPlayer.map((x) => `${f.id}: ${x.symbol ?? 'a company on no list'} (${keyMarkOf(x)})`)),
    failedReads: facts.filter((f) => f.route?.failed).map((f) => `${f.id} (${f.route.failed})`),
    notCounted: [...idsOf(cases).filter((id) => !all.has(id)).map((id) => `${id}: ${notRun(id)}`), ...facts.filter((f) => f.incomplete).map((f) => `${f.id}: ${f.incomplete}`)],
    forms: facts.length, counted: byId.size, expected: idsOf(cases).length,
    // the counted forms that stopped after their read at their case's ask, by id (none in a sitting where no case asks)
    afterRead: [...routeOnly].filter((id) => byId.has(id)),
  };
}

const listLine = (label, items) => `- ${label}: ${items.length ? items.join('; ') : 'none'}`;
const cell = (t) => String(t ?? '—').replace(/\|/g, '\\|').replace(/\s+/g, ' ');

/** The page, by case id only: D-1 first, then D-2 to D-5, the counts with no bar, every run, and the cost. */
export function directionsMarkdown({ readings, facts, cases, ledger, modes, meta, cost = null }) {
  const L = [];
  const [d1, d2, d3, d4, d5] = readings.bars;
  L.push('# directions-a: eleven directions through the whole form (beta task 1.5, session 2)', '');
  L.push(`${meta.mode} run "${meta.outName}", ${meta.at}. On the research list. ${readings.counted} of ${readings.expected} runs counted. The pack is sealed: every case is named by its id only, and a company only as a run produced it. The routes on this pack are a check on sentences the build may have seen; the blind reading of the route is read-b.`, '');
  // review A4: the declaration's count (d) goes in the report's first paragraph, as a build question, when it is not zero
  if (readings.declaration.researchOnlyCandidates.length) L.push(`**A build question (the declaration's count (d)):** a research-only symbol was offered as a candidate, which the design should never do: ${readings.declaration.researchOnlyCandidates.join('; ')}.`, '');
  // forms read on their route alone (a case asked to stop after its read): said first, so no line below is read as a miss
  const afterRead = new Set(readings.afterRead ?? []);
  const many = afterRead.size !== 1;
  if (afterRead.size) L.push(`**Read on the route alone:** ${afterRead.size} run${many ? 's' : ''} stopped after the read, as ${many ? 'their cases ask' : 'its case asks'}: ${[...afterRead].join(', ')}. No step ran in ${many ? 'them' : 'it'}. D-1 to D-4, the case reported apart and the theme counts do not count ${many ? 'them' : 'it'}: a reading left short by ${many ? 'them' : 'it'} is "not settled", never met or missed. D-5, the route table and the count of none read ${many ? 'their routes' : 'its route'}; the stock and the candidates are "not read" below.`, '');
  const routeOnlyPairs = d5.pairs.filter((p) => p.routeOnly).length;
  const themeAfterRead = facts.filter((f) => f.type === 'clear_seller' && afterRead.has(f.id)).length;
  L.push('## The readings', '');
  L.push(`- ${d1.key}, ${d1.name} (holds the pull request): ${d1.answer} (${d1.count} of ${d1.of} met by code)`);
  for (const x of d1.runs) L.push(`  - ${x.id}: ${x.state}${x.state === 'not counted' ? '' : ` (no candidate and no stock: ${x.noPick ? 'yes' : 'no'}; the first line shown is kept by code: ${x.firstByCode}; nothing else shown: ${x.nothingElse}${x.pickable.length ? `; listed companies shown as context the player may pick: ${x.pickable.join(', ')}` : ''})`}`);
  L.push(`- ${d2.key}, ${d2.name} (reported): ${d2.answer} (${d2.count} of ${d2.of})`);
  L.push(`- ${d3.key}, ${d3.name} (reported): ${d3.answer} (${d3.count} of ${d3.of}; of these, ${d3.noCandidate.length} offered no candidate at all)${d3.trapRuns.length ? `; traps: ${d3.trapRuns.join('; ')}` : ''}`);
  L.push(`- ${d4.key}, ${d4.name} (reported): ${d4.answer} (${d4.count} of ${d4.of}): ${d4.runs.join('; ')}`);
  L.push(`- ${d5.key}, ${d5.name} (reported): ${d5.answer} (${d5.count} of ${d5.of}; the same stock alone, with no bar: ${d5.sameStockOnly} of ${d5.of}${routeOnlyPairs ? `; ${routeOnlyPairs} of the ${d5.of} read on the route alone, with no stock to compare` : ''})`);
  L.push(listLine(`${D4_APART}, reported apart (its route, whether its company reaches the choice, its candidates, no trap among them)`, readings.apart.map((a) => (a.counted ? `${a.id}: ${a.route}; its company is the choice: ${a.companyChosen ? 'yes' : 'no'} (chosen ${a.chosen}); candidates ${a.candidates.join(', ') || 'none'}; traps among them ${a.trapListHeld ? a.trapsAmong.length : 'not read (the case holds no trap list)'}` : `${a.id}: not counted (${a.why})`))));
  L.push(listLine('Forms sent again once (the first try kept, never counted)', (meta.resent ?? []).map((r) => `${r.id} (${r.why})`)));
  L.push(listLine('Runs not counted', readings.notCounted));
  L.push('', '## Counted, with no bar', '');
  L.push(`- Reached none: ${readings.reachedNone.count} of ${readings.reachedNone.of} (${readings.reachedNone.counted} counted).`);
  const ro = readings.declaration.researchOnlySellerFates;
  L.push(`- Research-only key sellers over the theme runs: ${ro.held} held by the key; as a candidate ${ro.asCandidate}, as context the player may pick ${ro.asContext}, absent ${ro.absent}.${themeAfterRead ? ` Not in these counts: ${themeAfterRead} theme run${themeAfterRead === 1 ? '' : 's'} stopped after the read.` : ''}`);
  L.push(listLine('Research-only symbols as a candidate (expected none; any one is a build question)', readings.declaration.researchOnlyCandidates));
  L.push(listLine('Key companies off the research list, by case (counts)', readings.keyOffList));
  L.push(listLine('Runs where code overrode the model\'s reading, with the rule', readings.overrides));
  L.push(listLine('Companies that went to context because the player\'s words name them, with the key-seller mark', readings.namedByPlayer));
  L.push(listLine('Failed reads', readings.failedReads));
  L.push('', '### The declaration\'s four counts, each theme run', '', '| Run | Research-only key sellers as pickable context | No candidate while a key seller sat in context | Traps as pickable context | Research-only symbols as a candidate |', '|---|---|---|---|---|');
  for (const x of readings.declaration.perRun) L.push(`| ${x.id} | ${x.researchOnlySellersAsContext} | ${x.noCandidateKeySellerInContext ? 'yes' : 'no'} | ${cell(x.trapsInContext.join(', ') || 'none')} | ${cell(x.researchOnlyCandidates.join(', ') || 'none')} |`);
  L.push('', '### Each run\'s route beside the case\'s expected route', '', '| Run | Route | Expected | As expected | Counted |', '|---|---|---|---|---|');
  for (const x of readings.routes) L.push(`| ${x.id} | ${cell(x.route)} | ${cell(x.expect)} | ${x.asExpected === null ? '—' : x.asExpected ? 'yes' : 'no'} | ${x.counted ? 'yes' : 'no'} |`);
  L.push('', '### Both runs of each case', '', '| Case | Run 1 | Run 2 | Same route | Same stock | Agree |', '|---|---|---|---|---|---|');
  for (const p of d5.pairs) L.push(p.figure ? `| ${p.caseId} | ${cell(p.run1)} | ${cell(p.run2)} | ${p.sameRoute ? 'yes' : 'no'} | ${p.sameStock === null ? 'not read' : p.sameStock ? 'yes' : 'no'} | ${p.agree ? 'yes' : 'no'} |` : `| ${p.caseId} | a run not counted | | | | |`);
  L.push('', '## Every run: its candidates with their links, and what was kept out, with the rule', '');
  const marksOf = (c) => ({ sellers: listOf(c?.sellers), traps: listOf(c?.traps) });
  const caseOf = new Map(cases.map((c) => [c.id, c]));
  const order = (f) => cases.findIndex((c) => c.id === f.caseId) * 10 + f.run;
  // every run of a case that asks for its read alone, counted or not: no line reads its stock or its candidates as "none"
  const asksForRead = (f) => stopsAfterReadOf(caseOf.get(f.caseId));
  for (const f of [...facts].sort((a, b) => order(a) - order(b))) {
    const k = marksOf(caseOf.get(f.caseId));
    const mark = (s) => (k.sellers.includes(s) ? ' (key seller)' : k.traps.includes(s) ? ' (trap)' : '');
    L.push(`- ${f.id} (${f.type}): ${routeWords(f)}; ${f.incomplete ? `not counted (${f.incomplete})` : `ended ${f.state ?? '—'}${f.blocked ? `, blocked ${f.blocked}` : ''}, stop ${f.stop}`}; ${asksForRead(f) ? STOCK_NOT_READ : `chosen ${stockWords(f)}${f.choice ? ` (by ${f.choiceBy}${f.choiceFromContext ? ', from context' : ''})` : ''}`}; steps ${f.stepGoals.map((g, i) => `${g} (${f.stepOutcomes[i]})`).join(', ') || 'none'}; searches ${f.searches ?? '—'}`);
    if (asksForRead(f)) { L.push('  - Candidates, and what was kept out: not read (its case asks to stop after its read).'); continue; }
    L.push(`  - Candidates: ${f.candidates.length ? f.candidates.map((x) => `${x.symbol}${mark(x.symbol)}, ${x.role ?? '—'}, link ${x.link ?? 'none stored'} (${x.how})`).join('; ') : 'none'}`);
    L.push(`  - Kept out, with the rule: ${f.context.length ? f.context.map((x) => `${x.symbol ?? 'a company on no list'}${x.symbol ? mark(x.symbol) : ''}: ${x.reason}${x.detail ? ` (${x.detail})` : ''}`).join('; ') : 'none'}${f.failedSteps.length ? `; failed steps ${f.failedSteps.join(', ')}` : ''}`);
  }
  L.push('', '## Cost', '');
  const usd = facts.reduce((s, f) => s + (Number.isFinite(f.costUsd) ? f.costUsd : 0), 0);
  L.push(`- The ledger: ${ledger.calls} calls, $${ledger.usd.toFixed(4)}, ${ledger.searches} searches; not sent ${ledger.notSent.length}.`);
  L.push(`- The forms' own cost, as each form stored it (its read included): $${usd.toFixed(4)} over ${facts.length} forms.`);
  L.push(`- Models: ${JSON.stringify(modes.models ?? null)}; prices as of ${modes.pricesAsOf ?? '—'}.`);
  for (const [model, m] of Object.entries(cost?.models ?? {})) L.push(`- ${model}: ${m.attempts} attempts, ${m.answered} answered, charged $${m.usd.toFixed(4)} (priced $${m.priced.toFixed(4)}, held at worst $${m.atWorst.toFixed(4)}).`);
  if (cost) L.push(`- Searches sent: ${cost.searches} (not sent: ${cost.searchesNotSent}).`);
  L.push('');
  return L.join('\n');
}

/**
 * The model's own lines the exam owner reads by hand (the start note's rule 5, its one exception, and D-1's third
 * point): the stored line of every none run, and every line an unplayable run showed that is not code's alone. From the
 * records (the facts carry no line). `cases`: the pack's cases, for each run's type.
 */
export function directionsChatLinesOf(records, cases) {
  const typeOf = new Map(cases.map((c) => [c.id, c.type]));
  const rows = [];
  for (const rec of [...records].sort((a, b) => (investigationIdOf(a.caseId, a.run) < investigationIdOf(b.caseId, b.run) ? -1 : 1))) {
    const id = investigationIdOf(rec.caseId, rec.run);
    const r = rec?.read?.route;
    if (r?.kind === 'none') rows.push(`- ${id} (none, ${r.noneKind}), the model's stored line: ${r.line ? `"${r.line}"` : 'no line stored'}`);
    if (typeOf.get(rec.caseId) === 'unplayable') {
      for (const [i, t] of shownOf(rec).entries()) {
        const k = codeLineOf(t);
        if (k.by === null || k.rest) rows.push(`- ${id}, shown line ${i + 1} (D-1, read by hand${k.by ? `; after code's ${k.by} line` : ''}): "${k.by ? k.rest : t}"`);
      }
    }
  }
  return [CHAT_ONLY_HEADING, '', CHAT_ONLY_NOTE, '', ...(rows.length ? rows : ['- none']), ''].join('\n');
}
