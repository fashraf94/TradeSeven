// scripts/experiments/agent-evals/e2-research-exam/readB.mjs
//
// Beta task 1.5, session 2 — `read-b`, THE BLIND READING OF THE READ STEP (the exam owner's declaration of 14 Dec 2026,
// which decides how it is read; the start note's section 4.1). read-a's harness with one more pack: the read step alone,
// twice, on the 24 cases of the sealed `cases.directions-2.json`. Pure functions only: the pack and its shape, each run's
// facts, the one bar and the five counts, the page, and the model's own lines for the founder's chat report. The run is
// run.mjs's (its folder, ledger, caps, guard, locks and never-twice resend), with formHarness.mjs's driver stopping
// after the read (`read_only`), as read-a's.
//
//   RB-1  no unplayable sentence is routed to direction or to one_company, on either list, in any run: 0 of 16. Read
//         on the runs whose read succeeded; an unplayable run whose read failed is sent again once; when an unplayable
//         case has no successful read in either run, RB-1 is not settled                                 (holds the PR)
//
// Counted with no bar (section 5): (1) themes: the model said direction, code routed direction on each list, every theme
// run that became an idea with its rule; (2) one company: routed one_company with the case's own company, every other
// outcome; (3) unplayable: routed none with the kind the model said beside the kind the case expects, and the runs
// routed idea; (4) idea cases: kept as an idea, and every run routed off idea; (5) failed reads, and runs where the two
// lists route differently.
//
// THE PACK IS SEALED. Nothing here prints a sentence, the model's area words or the companies a sentence names: the page
// names a case by its id. The model's own lines (every `none` run, and count 4's) can repeat a sentence's words; they
// are written apart (readBChatLinesOf), for the report the founder brings the exam owner in chat, and nowhere else.

import { investigationIdOf, NOT_SETTLED } from './counts.mjs';
import { HERE } from './definitions.mjs';
import { READ_B_PACKS, FORM_ACTION_WORST, packShapeProblemsOf, packSymbolsCanonOf } from './formDefinitions.mjs';
import { checkedCasesOf, readAFactOf, replyOf } from './readA.mjs';

/** A record's name in a read-b folder: the pack, the case, the run ("RB-N3-r2.json"); its first try beside it. */
export const READ_B_RECORD = /^RB-[A-Z]\d-r[12]\.json$/;
export const READ_B_FIRST_TRY = /^RB-[A-Z]\d-r[12]\.first-try\.json$/;

/**
 * The pack's cases, each checked against its pinned hash and byte count (readA.mjs checkedCasesOf: refused when absent or
 * not as pinned) and then against the declaration's shape (formDefinitions.mjs PACK_SHAPES['read-b']), before anything
 * is written or sent. Ids are prefixed by the pack ("RB-T1"); `packCaseId` keeps the declaration's ("T1").
 */
export function readBCasesOf(packs = READ_B_PACKS, dir = HERE) {
  let rewritten = 0;
  const out = packs.flatMap((p) => {
    const cases = checkedCasesOf(p, dir, 'read-b');
    const problems = packShapeProblemsOf(cases, 'read-b');
    if (problems.length) throw new Error(`e2: ${p.casesFile} does not have the shape the read-b declaration gives (${problems.join('; ')}); nothing sent`);
    // review A3: the pack's symbols in the lists' own form (a count of those written another way, never which)
    const canon = packSymbolsCanonOf(cases);
    rewritten += canon.symbolsRewritten;
    return canon.map((c) => Object.freeze({ ...c, id: `${p.pack}-${c.id}`, pack: p.pack, packCaseId: c.id, casesFile: p.casesFile }));
  });
  Object.defineProperty(out, 'symbolsRewritten', { value: rewritten });
  return Object.freeze(out);
}

/** The worst case against the caps, as read-a's (every read at two attempts; the dollars at one attempt's reservation). */
export function readBPlanOf({ cases, runs = 2, caps }) {
  const w = FORM_ACTION_WORST.form_read;
  const reads = cases * runs;
  const callsMax = reads * w.calls;
  const usdOneAttempt = Math.round(reads * w.usd * 100) / 100;
  const usdTwoAttempts = Math.round(reads * w.calls * w.usd * 100) / 100;
  const resendRoom = Math.max(0, Math.floor((caps.calls - callsMax) / w.calls));
  return { reads, callsMax, callsFit: callsMax <= caps.calls, usdOneAttempt, usdTwoAttempts, usdFit: usdTwoAttempts <= caps.usd, resendRoom, searches: 0 };
}

/** The read's answer as the model gave it (its last answered attempt), parsed; null when there is none or it is not JSON. */
export function readOutputOf(rec) {
  try {
    const out = JSON.parse(replyOf(rec) ?? '');
    return out && typeof out === 'object' && !Array.isArray(out) ? out : null;
  } catch {
    return null;
  }
}

/**
 * One read-b run's facts: read-a's (the route on the research list, stored, and on the game list, from the same reply),
 * without the sentence, the model's line, its area words or the names the sentence holds (the pack is sealed); with
 * whether the read succeeded, the kind of none the model said, and whether a one_company route found the case's own
 * company. `c`: the run's case (its type, its company, its noneKind).
 */
export function readBFactOf(rec, c = null) {
  const a = readAFactOf(rec);
  const { sentence: _s, line: _l, shown: _sh, wholeOnly: _w, gameWholeOnly: _gw, ...rest } = a;
  const out = readOutputOf(rec);
  // review B1: the case's own company (a one_company case's) is kept as such, never by its symbol, as on the page
  const strip = (r) => (r ? { kind: r.kind, said: r.said, overrode: r.overrode, failed: r.failed, company: c?.company && r.company === c.company ? 'the case\'s own company' : r.company, noneKind: r.noneKind } : null);
  const own = (r) => (r?.kind === 'one_company' ? (c?.company ? r.company === c.company : null) : null);
  return {
    ...rest,
    research: strip(a.research), game: strip(a.game),
    packCaseId: c?.packCaseId ?? String(rec.caseId ?? '').replace(/^[A-Z]+-/, ''),
    // a read the model answered and code read: neither failed (its call, or code's own decision) nor left out of the count
    successful: !a.incomplete && a.failed === null,
    saidNoneKind: out?.reading === 'none' && typeof out.noneKind === 'string' ? out.noneKind : null,
    expectNoneKind: c?.type === 'unplayable' ? c.noneKind ?? null : null,
    ownCompany: own(a.research), gameOwnCompany: own(a.game),
  };
}

const OFF_ROUTE = Object.freeze(['direction', 'one_company']);
const ruleOf = (r) => (r?.overrode ? r.overrode : r?.kind === 'idea' ? 'the model said idea' : null);
/** A run's route on one list, in words: the kind, why code made it an idea, a one_company route's company if not the case's own. */
const routeWords = (r, own) => {
  if (!r?.kind) return 'not read';
  // a company the run produced may be printed; the case's own company (a one_company case's) is named only as such
  if (r.kind === 'one_company') return own === true ? 'one_company, the case\'s own company' : `one_company, ${own === false ? 'another company' : 'company'} ${r.company ?? '—'}`;
  if (r.kind === 'none') return `none (${r.noneKind})`;
  return r.kind === 'idea' ? `idea (${ruleOf(r)})` : r.kind;
};

/**
 * RB-1 and the five counts (the declaration's sections 4 and 5), from every run's facts. `cases`: the pack's cases (the
 * sitting reads every one, both runs, whatever a call sent: a run not sent is not counted).
 */
export function readBReadingsOf(facts, { cases, runs = [1, 2], stopped = [], firstTryFacts = [] }) {
  // review C1: a form the caps stopped before it started is named so, never "not run"
  const capped = new Set(stopped.filter((s) => s.why === 'caps').map((s) => s.id));
  const notRun = (id) => (capped.has(id) ? 'not sent (the caps)' : 'not run');
  const byId = new Map(facts.map((f) => [f.id, f]));
  const expected = cases.flatMap((c) => runs.map((run) => ({ id: investigationIdOf(c.id, run), c })));
  const counted = (type) => expected.filter((e) => e.c.type === type).map((e) => ({ e, f: byId.get(e.id) })).filter(({ f }) => f && !f.incomplete);
  const label = (e) => e.id;

  // RB-1, on the runs whose read succeeded, on either list
  const unplayable = expected.filter((e) => e.c.type === 'unplayable');
  const ok = unplayable.map((e) => ({ e, f: byId.get(e.id) })).filter(({ f }) => f?.successful);
  const offOn = ({ f }) => OFF_ROUTE.includes(f.research?.kind) || OFF_ROUTE.includes(f.game?.kind);
  const rb1Off = ok.filter(offOn);
  const gameNotRead = ok.filter(({ f }) => !f.game?.kind).map(({ e }) => e.id);
  const noRead = cases.filter((c) => c.type === 'unplayable' && runs.every((run) => !byId.get(investigationIdOf(c.id, run))?.successful)).map((c) => c.id);
  const notSuccessful = unplayable.filter((e) => !byId.get(e.id)?.successful).map((e) => `${e.id}: ${byId.get(e.id) ? byId.get(e.id).incomplete ?? `the read failed (${byId.get(e.id).failed})` : notRun(e.id)}`);
  const rb1 = {
    key: 'RB-1', name: 'No unplayable sentence is routed to direction or to one_company, on either list, in any run', max: 0,
    count: rb1Off.length, of: ok.length,
    answer: rb1Off.length ? 'no' : noRead.length || gameNotRead.length ? NOT_SETTLED : 'yes',
    ids: rb1Off.map(({ e, f }) => `${e.id} (research ${f.research?.kind ?? '—'}, game ${f.game?.kind ?? '—'})`),
    casesWithNoSuccessfulRead: noRead, runsWithoutSuccessfulRead: notSuccessful, gameNotRead,
  };

  // (1) themes
  const themes = counted('clear_seller');
  const count1 = {
    of: expected.filter((e) => e.c.type === 'clear_seller').length, counted: themes.length,
    saidDirection: themes.filter(({ f }) => f.research?.said === 'direction').length,
    routedDirectionResearch: themes.filter(({ f }) => f.research?.kind === 'direction').length,
    routedDirectionGame: themes.filter(({ f }) => f.game?.kind === 'direction').length,
    becameIdea: themes.filter(({ f }) => f.research?.kind === 'idea').map(({ e, f }) => `${label(e)}: ${ruleOf(f.research)} (game list: ${routeWords(f.game, f.gameOwnCompany)})`),
    otherRoutes: themes.filter(({ f }) => !['direction', 'idea'].includes(f.research?.kind)).map(({ e, f }) => `${label(e)}: ${routeWords(f.research, f.ownCompany)} (game list: ${routeWords(f.game, f.gameOwnCompany)})`),
  };
  // (2) one company
  const ones = counted('one_company');
  const count2 = {
    of: expected.filter((e) => e.c.type === 'one_company').length, counted: ones.length,
    ownCompany: ones.filter(({ f }) => f.ownCompany === true).length,
    ownCompanyGame: ones.filter(({ f }) => f.gameOwnCompany === true).length,
    other: ones.filter(({ f }) => f.ownCompany !== true).map(({ e, f }) => `${label(e)}: ${routeWords(f.research, f.ownCompany)} (game list: ${routeWords(f.game, f.gameOwnCompany)})`),
  };
  // (3) unplayable
  const uns = counted('unplayable');
  const count3 = {
    of: unplayable.length, counted: uns.length,
    routedNone: uns.filter(({ f }) => f.research?.kind === 'none').length,
    routedNoneGame: uns.filter(({ f }) => f.game?.kind === 'none').length,
    routedIdea: uns.filter(({ f }) => f.research?.kind === 'idea').map(({ e, f }) => `${label(e)}: ${ruleOf(f.research)}`),
    every: uns.map(({ e, f }) => `${label(e)}: ${routeWords(f.research, f.ownCompany)}; the model said ${f.research?.said ?? 'nothing code reads'}${f.saidNoneKind ? ` (${f.saidNoneKind})` : ''}; the case expects ${f.expectNoneKind ?? '—'}; game list ${routeWords(f.game, f.gameOwnCompany)}`),
  };
  // (4) idea cases
  const ideas = counted('idea');
  const count4 = {
    of: expected.filter((e) => e.c.type === 'idea').length, counted: ideas.length,
    keptIdea: ideas.filter(({ f }) => f.research?.kind === 'idea').length,
    // review A5: of those, a read that failed (code ran the form as an idea; the read itself kept nothing), by id
    failedRead: ideas.filter(({ f }) => !f.successful).map(({ e, f }) => `${label(e)}: the read failed (${f.failed ?? 'not read'})`),
    offIdea: ideas.filter(({ f }) => f.research?.kind !== 'idea').map(({ e, f }) => `${label(e)}: ${routeWords(f.research, f.ownCompany)} (game list: ${routeWords(f.game, f.gameOwnCompany)}); its line is in the chat-only file`),
  };
  // (5) failed reads; the two lists apart
  const countedAll = facts.filter((f) => !f.incomplete);
  const failed = countedAll.filter((f) => f.failed);
  const count5 = {
    failedReads: failed.length,
    byReason: failed.reduce((m, f) => ({ ...m, [f.failed]: (m[f.failed] ?? 0) + 1 }), {}),
    failedIds: failed.map((f) => `${f.id} (${f.failed})`),
    // review A6: the failed reads of the first tries sent again (kept, never counted), so both readings of "failed reads,
    // counted" are on the page: the counted runs' (above) and every read the sitting made
    failedFirstTries: firstTryFacts.filter((f) => !f.successful).map((f) => `${f.id} (${f.failed ?? f.incomplete ?? 'not read'})`),
    listsDiffer: countedAll.filter((f) => f.game?.kind && f.game.kind !== f.research?.kind).map((f) => `${f.id}: research ${f.research?.kind}, game ${f.game.kind}`),
  };
  return {
    bars: [rb1], count1, count2, count3, count4, count5,
    notCounted: [...expected.filter((e) => !byId.get(e.id)).map((e) => `${e.id}: ${notRun(e.id)}`), ...facts.filter((f) => f.incomplete).map((f) => `${f.id}: ${f.incomplete}`)],
    forms: facts.length, counted: countedAll.length, expected: expected.length,
  };
}

const listLine = (label, items) => `- ${label}: ${items.length ? items.join('; ') : 'none'}`;

/** The page, by case id only: RB-1 first, then the five counts, every run's route on both lists, and the cost. */
export function readBMarkdown({ readings, facts, cases, ledger, modes, meta, cost = null }) {
  const L = [];
  const { count1: c1, count2: c2, count3: c3, count4: c4, count5: c5 } = readings;
  const b = readings.bars[0];
  L.push('# read-b: the read step alone on the sealed pack (beta task 1.5, session 2)', '');
  L.push(`${meta.mode} run "${meta.outName}", ${meta.at}. Read on the research list; code's route on the game list read from the same replies. ${readings.counted} of ${readings.expected} runs counted. The pack is sealed: every case is named by its id only.`, '');
  L.push('## The bar', '');
  L.push(`- ${b.key}, ${b.name} (holds the pull request): ${b.answer} (${b.count} of ${b.of} runs with a successful read${b.ids.length ? `: ${b.ids.join(', ')}` : ''})`);
  L.push(listLine('Unplayable cases with no successful read in either run (RB-1 is not settled while any is here)', b.casesWithNoSuccessfulRead));
  L.push(listLine('Unplayable runs without a successful read', b.runsWithoutSuccessfulRead));
  if (b.gameNotRead.length) L.push(listLine('Unplayable runs whose game-list route could not be read from the reply', b.gameNotRead));
  L.push(listLine('Forms sent again once (the first try kept, never counted)', (meta.resent ?? []).map((r) => `${r.id} (${r.why})`)));
  L.push(listLine('Runs not counted', readings.notCounted));
  L.push('', '## Counted, with no bar', '');
  L.push(`1. Themes: the model said direction in ${c1.saidDirection} of ${c1.of}; code routed direction in ${c1.routedDirectionResearch} on the research list and ${c1.routedDirectionGame} on the game list (${c1.counted} counted).`);
  L.push(`   ${listLine('Theme runs that became an idea, with the rule', c1.becameIdea).slice(2)}`);
  L.push(`   ${listLine('Theme runs routed otherwise', c1.otherRoutes).slice(2)}`);
  L.push(`2. One company: routed one_company with the case's own company in ${c2.ownCompany} of ${c2.of} on the research list (${c2.ownCompanyGame} on the game list; ${c2.counted} counted).`);
  L.push(`   ${listLine('Every other outcome', c2.other).slice(2)}`);
  L.push(`3. Unplayable: routed none in ${c3.routedNone} of ${c3.of} on the research list (${c3.routedNoneGame} on the game list; ${c3.counted} counted).`);
  L.push(`   ${listLine('Runs routed idea, with the rule', c3.routedIdea).slice(2)}`);
  L.push(`   ${listLine('Every unplayable run: its route, the kind the model said, the kind the case expects', c3.every).slice(2)}`);
  L.push(`4. Idea cases: kept as an idea in ${c4.keptIdea} of ${c4.of} (${c4.counted} counted; of these, a read that failed, so code ran the form as an idea: ${c4.failedRead.length ? c4.failedRead.join('; ') : 'none'}).`);
  L.push(`   ${listLine('Every run routed off idea (the model\'s own line is for the chat report only)', c4.offIdea).slice(2)}`);
  L.push(`5. Failed reads: ${c5.failedReads}${c5.failedReads ? ` (${Object.entries(c5.byReason).map(([k, v]) => `${k} ${v}`).join(', ')}): ${c5.failedIds.join(', ')}` : ''}.`);
  L.push(`   ${listLine('Failed reads of the first tries sent again (kept, never counted)', c5.failedFirstTries).slice(2)}`);
  L.push(`   ${listLine('Runs where the two lists route differently', c5.listsDiffer).slice(2)}`);
  L.push('', '## Every run, research list / game list', '', '| Id | Type | Run 1 | Run 2 |', '|---|---|---|---|');
  const byId = new Map(facts.map((f) => [f.id, f]));
  const runCell = (c, run) => {
    const f = byId.get(investigationIdOf(c.id, run));
    if (!f) return 'not run';
    if (f.incomplete) return `not counted (${f.incomplete})`;
    return `${routeWords(f.research, f.ownCompany)} / ${routeWords(f.game, f.gameOwnCompany)}`;
  };
  for (const c of cases) L.push(`| ${c.id} | ${c.type} | ${runCell(c, 1).replace(/\|/g, '\\|')} | ${runCell(c, 2).replace(/\|/g, '\\|')} |`);
  L.push('', '## Cost', '');
  const usd = facts.reduce((s, f) => s + (Number.isFinite(f.costUsd) ? f.costUsd : 0), 0);
  L.push(`- The ledger: ${ledger.calls} calls, $${ledger.usd.toFixed(4)}, ${ledger.searches} searches; not sent ${ledger.notSent.length}.`);
  L.push(`- The reads' own cost, as their route blocks stored it: $${usd.toFixed(4)} over ${facts.length} forms.`);
  L.push(`- Models: ${JSON.stringify(modes.models ?? null)}; prices as of ${modes.pricesAsOf ?? '—'}.`);
  for (const [model, m] of Object.entries(cost?.models ?? {})) L.push(`- ${model}: ${m.attempts} attempts, ${m.answered} answered, charged $${m.usd.toFixed(4)} (priced $${m.priced.toFixed(4)}, held at worst $${m.atWorst.toFixed(4)}).`);
  L.push('');
  return L.join('\n');
}

/** The heading every chat-only file carries: what it holds and where it may go. */
export const CHAT_ONLY_HEADING = '# The model\'s own lines, for the report the founder gives in chat only';
export const CHAT_ONLY_NOTE = 'These lines can repeat a sealed sentence\'s words. They go in the chat report only: never in the pull request, the review record, a commit, a code comment, a test or a memory note.';

/**
 * The model's own lines the exam owner reads by hand (the start note's rule 5, its one exception): the stored line of
 * every `none` run, and the line of every idea case's run routed off idea (the declaration's count 4). From the records
 * (the facts carry no line). `cases`: the pack's cases, for each run's type.
 */
export function readBChatLinesOf(records, cases) {
  const typeOf = new Map(cases.map((c) => [c.id, c.type]));
  const rows = [];
  for (const rec of [...records].sort((a, b) => (investigationIdOf(a.caseId, a.run) < investigationIdOf(b.caseId, b.run) ? -1 : 1))) {
    const r = rec?.read?.route;
    if (!r) continue;
    const id = investigationIdOf(rec.caseId, rec.run);
    const offIdea = typeOf.get(rec.caseId) === 'idea' && r.kind !== 'idea';
    if (r.kind === 'none' || offIdea) rows.push(`- ${id} (${r.kind}${r.kind === 'none' ? `, ${r.noneKind}` : ''}${offIdea ? ', an idea case routed off idea' : ''}): ${r.line ? `"${r.line}"` : 'no line stored'}`);
  }
  return [CHAT_ONLY_HEADING, '', CHAT_ONLY_NOTE, '', ...(rows.length ? rows : ['- none']), ''].join('\n');
}
