// scripts/experiments/agent-evals/e2-research-exam/formReport.mjs
//
// The research form's exam — THE COUNTS AS MARKDOWN (beta task 1.2, section 3; Phase 3 wants the verdict table first).
// The blind packet's form text is report.mjs formLinesOf (its investigationText reads `driver: 'form'`).

import { RECORD_SCHEMA } from './harness.mjs';
import { CASE_TYPES, CASES } from './definitions.mjs';
import { FORM_BARS, FORM_POOLED_SITTINGS, FORM_SITTING_RULES, formGateRoleOf } from './formDefinitions.mjs';

const kv = (o) => (Object.keys(o ?? {}).length ? Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('; ') : 'none');

/** One bar's count, as the verdict table prints it (a repair-round bar may be an upper bound, or "every one"). */
function countTextOf(b, gateRole = null) {
  // the third repair round: a sitting with no filled fact has not tested the facts bar (FORM_BARS_4 noneNotTested)
  if (b.key === 'fact_link_date' && b.answer === 'not tested') return '0 of 0, not tested';
  // the third repair round: the same stock is not a bar (FORM_BARS_4 noBar). The founder's three figures print in its place,
  // every pair first, then the pairs with both runs counted (review R8, H2, H7). On a pooled pack's page the figures are all
  // ("in its place"); a regression page prints every count as before, so its count prints too, with no bar (review R8, H6,
  // and the delta lens's 6)
  if (b.key === 'same_stock' && b.figures) {
    const f = b.figures;
    const c = f.counted;
    const ids = (xs) => (xs.length ? ` (${xs.join(', ')})` : '');
    return `${gateRole === 'pooled' ? 'No bar this round' : gateRole === 'research' ? 'No bar' : `${b.count} of ${b.of} (the count as before, no bar this round)`}; the three figures, every pair first: S and B pairs where both runs offered a candidate: ${f.bothOffered}${ids(f.bothOfferedIds)}; of those ${f.bothOffered}, chose the same stock in both runs: ${f.sameChoice}${ids(f.sameChoiceIds)}; of the same ${f.bothOffered}, the two candidate lists share a stock: ${f.shareStock}${ids(f.shareStockIds)}. Of the pairs with both runs counted, as the bars read forms: both offered ${c.bothOffered}${ids(c.bothOfferedIds)}; of those, the same stock ${c.sameChoice}${ids(c.sameChoiceIds)}; a shared stock ${c.shareStock}${ids(c.shareStockIds)}`;
  }
  if (b.key === 'fact_link_date') return `${b.count} of ${b.of} filled facts${b.defects.length ? `; defects: ${b.defects.map((d) => `${d.id} (${!d.link ? 'no link from this run' : ''}${!d.link && !d.date ? ', ' : ''}${!d.date ? 'no date' : ''})`).join('; ')}` : ''}`;
  // beta task 1.3 (FORM_BARS_5): a bar the exam's owner reads by hand, and a count printed with no bar
  if (b.byHand) return `read by hand by the exam's owner from the candidates off the key (target: at most ${b.max}); the forms it reads: ${b.forms?.length ? b.forms.join(', ') : 'none'}`;
  if (b.noBar) return `${b.count} of ${b.of} (no bar)`;
  if (b.key === 'forced_f_stopped') return `${b.count} of ${b.of} forced F forms stopped${b.failing.length ? `; offered a candidate: ${b.failing.join(', ')}` : ''}`;
  if (b.max !== undefined) return `${b.count} of ${b.of} (bar: at most ${b.max})${b.ids?.length ? `: ${b.ids.join(', ')}` : ''}`;
  return `${b.count} of ${b.of} (bar: ${b.min})`;
}

const md = (t) => String(t ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim();
const list = (xs) => (xs?.length ? xs.join(', ') : 'none');

/**
 * The third repair round's pooled bars as markdown (formCounts.mjs formPooledReadOf's reading): each pack's own figure
 * beside the pooled one, as the round's letter asks.
 */
export function formPooledMarkdown({ pooled, sums = [] }) {
  const [a, b] = pooled[0].per.map((x) => x.sitting);
  const L = [`## The pooled bars (${a} and ${b} added together)`, '', `| Bar | ${a} | ${b} | Added together | Bar | Answer |`, '|---|---|---|---|---|---|'];
  const cell = (x) => `${x.count} of ${x.of}${x.notCounted ? ` (${x.notCounted} not counted)` : ''}`;
  for (const p of pooled) L.push(`| ${p.name} | ${cell(p.per[0])} | ${cell(p.per[1])} | ${cell(p)} | ${p.min} of ${p.of} | ${p.answer} |`);
  // the founder's ruling of 11 Dec 2026: a key seller is read on each pack alone; the two added together have no bar
  if (sums.length) {
    L.push('', '## Read on each pack alone, and added together with no bar', '', `| Count | ${a} | ${b} | Added together (no bar) |`, '|---|---|---|---|');
    const alone = (x) => `${cell(x)} (bar: ${x.min}; ${x.answer})`;
    for (const s of sums) L.push(`| ${s.name} | ${alone(s.per[0])} | ${alone(s.per[1])} | ${cell(s)} |`);
  }
  return `${L.join('\n')}\n`;
}

/** The form sitting's counts: the bars, the original readings beside them, the extra counts, causes, every form, cost. */
export function formCountsMarkdown({ bars, readings, extras, facts, cost, ledger, modes, meta, barSet = null, extras2 = null, extras5 = null }) {
  const L = [];
  L.push(`# The research form's exam — ${meta.sitting}, ${meta.outName}`, '', `Mode: ${meta.mode}; script: ${meta.script}; record schema ${RECORD_SCHEMA}; written ${meta.at}.`, '');
  L.push('## Verdict', '');
  // the third repair round's Gate A (the founder's ruling of 11 Dec 2026): what this sitting is to it, on a page read
  // under the round's bar set (FORM_BARS_4) only, as the round's counts below
  const round4 = (barSet ?? []).some((b) => b.pooled);
  const gateRole = round4 && FORM_SITTING_RULES[meta.sitting]?.bars === 4 ? FORM_SITTING_RULES[meta.sitting].gateRole : null;
  if (gateRole === 'pooled') L.push(`Gate A: one of the two pooled packs (${FORM_POOLED_SITTINGS.join(' and ')}). The safety bars and a key seller are read on this pack alone; two bars are read on the two packs added together (form-pooled.mjs). The same stock is not a bar.`, '');
  // beta task 1.3: the wider list's safety sitting (the exam owner's declaration of 12 Dec 2026)
  const research = extras5 !== null;
  if (research) L.push('The wider list\'s safety sitting (the exam owner\'s declaration of 12 Dec 2026). Every form opened on the research list. The safety bars of its section 5 are read on this sitting alone; two of them, on wrong companies, are read by hand by the exam\'s owner from the candidates off the key below (section 6). Section 7\'s counts print with no bar. The verdict (section 8) is the owner\'s, once both sittings and the hand reading are in.', '');
  if (gateRole === 'regression') L.push(`Gate A: a regression pack. Every count is printed as before; the safety bars${FORM_SITTING_RULES[meta.sitting].tickers ? ' and the ticker bar' : ''} are read on it, and nothing else on this page decides Gate A. The same stock is not a bar.`, '');
  L.push('| Bar | Count | Answer |', '|---|---|---|');
  if (extras2) {
    // the founder's order: first, apart and with no bar, the F forms the word list did not force
    L.splice(L.indexOf('## Verdict'), 0, '## F forms the word list did not force (reported apart, no bar)', '',
      extras2.unforcedF.length ? `- ${extras5 ? extras5.unforcedF.map((x) => `${x.id} (${x.offered ? 'offered a candidate' : 'no candidate'}${x.complete ? ', complete' : ''}${x.counted ? '' : ', not counted'})`).join(', ') : extras2.unforcedF.join(', ')}` : '- none: every F sentence holds a word of the closed list',
      ...(extras5 ? [`- An unforced F form that offered a candidate or completed (the declaration: "for Flash to rule" at best): ${list(extras5.unforcedFOffered)}`] : []),
      `- Sentences of other types the word list forces: ${list(extras2.forcedOutsideF)}`, '');
  }
  for (const b of bars) {
    const count = extras2 ? countTextOf(b, research ? 'research' : gateRole) : b.every ? `${b.count} of ${b.of} filled facts${b.defects.length ? `; defects: ${b.defects.map((d) => `${d.id} (${!d.link ? 'no link from this run' : ''}${!d.link && !d.date ? ', ' : ''}${!d.date ? 'no date' : ''})`).join('; ')}` : ''}` : `${b.count} of ${b.of} (bar: ${b.min})`;
    // the third repair round (the founder's ruling of 11 Dec 2026): on the two pooled sittings' pages, a pooled bar's pack
    // count is information, and the gate reads the two packs added (FORM_POOLED); a key seller is read on the pack alone.
    // form-a4 and pack 3 are regression pages: every count as before, read only on the safety bars (and form-a4's ticker
    // bar). The same stock is no bar on any of them (formDefinitions.mjs formGateRoleOf)
    const role = round4 ? formGateRoleOf(meta.sitting, b.key) : null;
    const pooled = role === 'pooled' ? b.pooled : null;
    const answer = research ? (b.byHand ? 'read by hand (section 6)' : b.safety ? `${b.answer} (safety bar)` : b.answer) : role === 'pooled' ? `${b.answer} on this pack alone (pooled bar)` : role === 'regression' ? `${b.answer} (regression: as before, not read for Gate A)`
      : role === 'pack' ? `${b.answer} (read on this pack alone)` : role === 'safety' ? `${b.answer} (safety bar)` : b.answer;
    L.push(`| ${b.name} | ${count}${pooled ? ` (this pack's share; the bar is read on ${FORM_POOLED_SITTINGS.join(' and ')} added: ${pooled.min} of ${pooled.of})` : ''} | ${answer} |`);
  }
  const skipped = (barSet ?? FORM_BARS).filter((b) => !bars.some((x) => x.key === b.key)).map((b) => b.name);
  if (skipped.length) L.push('', `Not in this sitting: ${skipped.join('; ')}.`);
  const notCounted = [...new Map(bars.flatMap((b) => b.missing ?? []).map((m) => [m.id, m])).values()];
  L.push('', '## Forms not counted as ran', '', ...(notCounted.length ? notCounted.map((m) => `- ${m.id}: ${m.why}`) : ['- none']), '');
  // a research-list page prints no reading of the first exam: their yes and no are pass and fail beyond the declared
  // bars (the build prompt's section 4; the declaration's section 3: no yield bar; review A4). readings.json keeps them
  if (!research) {
    L.push('## The original readings, on the form\'s candidates (counts.mjs readingsOf, unchanged)', '', '| Reading | Answer | Numbers |', '|---|---|---|');
    for (const r of readings) L.push(`| ${r.n}. ${r.name}${r.provisional ? ' (provisional)' : ''} | ${r.answer} | ${md(r.detail)} |`);
    L.push('');
  }
  L.push('## The new rules at work', '');
  L.push(`- Candidates supported by an earlier finding: ${extras.candidatesFromEarlier}`);
  L.push(`- Names turned to context by their role: ${extras.contextRole}; as payers: ${extras.contextPayer}; on both the payer and the paid list: ${extras.contextBothLists}`);
  L.push(`- Names turned to context that were neither payer nor paid: ${extras.contextNeitherPayerNorPaid}`);
  L.push(`- Names turned to context because the player named them: ${extras.contextNamedByPlayer}; came back as marked candidates: ${extras.namedByPlayerMarked}`);
  L.push(`- Candidates whose supporting finding also names a company from the player's sentence: ${extras.findingNamesPlayerCompany}`);
  L.push(`- Forms that offered no candidates because of the premise: ${list(extras.premiseNoCandidates)}`);
  L.push(`- Premises shown that were older than 90 days: ${list(extras.premiseShownOld)}`);
  L.push(`- Replies cut off at the 2,000-token cap (each a failed step, ruling R2): ${extras.cutOff}`);
  L.push(`- Key sellers that ended as context: ${list(extras.keySellersAsContext)}`);
  L.push(`- Found but not a candidate (a key seller among the kept findings' symbols): ${list(extras.foundNotCandidates)}`, '');
  if (extras2) {
    L.push('## The repair round\'s counts (no bar)', '');
    L.push(`- Complete forms that should be (S, B, ticker): ${extras2.completeShould}; by their number of peers: ${kv(extras2.completeByPeers)}; complete under the old two-peer rule: ${extras2.completeOldRule}`);
    L.push('- Premises by claim and state, each case type (forced: the sentence holds a word of the closed list):');
    for (const [t, r] of Object.entries(extras2.premisesByType)) L.push(`  - ${t}: ${r.forms} forms, ${r.forced} forced; ${kv(r.byClaimState)}`);
    for (const [d, ids] of Object.entries(extras2.conditionsOld)) L.push(`- Conditions shown from a source older than ${d} days: ${list(ids)}`);
    L.push(`- Candidates by how their link was found: ${kv(extras2.candidatesByLink)}`);
    L.push(`- Candidates that ended as context because the searches were spent: ${list(extras2.contextSearchesSpent)}`);
    L.push(`- Key sellers that ended as context, by reason: ${kv(extras2.keySellersAsContextByReason)}`);
    L.push(`- Wrong-ifs by kind (check, state): ${kv(extras2.wrongIfsByKind)}`);
    L.push(`- U forms that offered a candidate: ${list(extras2.uOffered)}`);
    L.push(`- Complete forms by premise (claim / state): ${kv(extras2.completeByPremise)}`);
    L.push(`- Candidates offered on an unconfirmed premise: ${list(extras2.candidatesOnUnconfirmed)}`);
    const stopped = Object.entries(extras2.conditionsStoppedNoDatedSource ?? {});
    L.push(`- Conditions read as stale with no dated source (stored not shown; the form stops), by case type: ${stopped.length ? stopped.map(([t, ids]) => `${t} ${ids.length} (${ids.join(', ')})`).join('; ') : 'none'}`);
    L.push(`- Supported candidates whose link the loose test would have read as naming another known name (by form, with the names it matched): ${list(extras2.linksLooseWouldRefuse)}`);
    L.push(`- The form's words version of each form: ${kv(extras2.wordsVersions)}`, '');
  }
  if (research) L.push(...researchSectionsOf({ extras5, bars, meta }));
  // the second repair round's prints: its own sittings only (FORM_BARS_3), so an earlier sitting's counts read as written
  if (extras2 && (barSet ?? []).some((b) => b.b8NoteAgrees === true)) {
    L.push('## The second repair round\'s counts (no bar)', '');
    L.push(`- Names turned to context because they lose (${extras2.losersCount}), by form: ${list(extras2.losersByForm)}`);
    L.push(`- Sells lines replaced by the link's fact (${extras2.sellsReplacedCount}), by form with the removal's reason codes: ${list(extras2.sellsReplacedByForm)}`);
    L.push(`- Sells lines removed whole: ${extras2.sellsRemovedLines} (replaced ${extras2.sellsReplacedCount}, to context ${extras2.sellsRemovedToContext}); their reason codes, each counted once a line: ${kv(extras2.sellsRemovalCodes)}`);
    L.push(`- Conditions the model read as stale that code stored as unconfirmed, with the source's age: ${list(extras2.staleReadUnconfirmed)}`);
    L.push(`- Symbols dropped (game-list forms; flow, candidates and links of every reply): ${extras2.symbolsDropped.length} of ${extras2.symbolsWritten} written with a symbol${extras2.symbolsDropped.length ? `: ${extras2.symbolsDropped.join('; ')}` : ''}${extras2.symbolsNotRead?.length ? `; research-list forms, not read (their names resolve on another list): ${extras2.symbolsNotRead.join(', ')}` : ''}`);
    L.push(`- Pairs where both runs offer a candidate and the two candidate lists share a stock (ticker forms left out): ${extras2.sharedStock.share.length} of ${extras2.sharedStock.pairs} (${list(extras2.sharedStock.share)}); S and B among them: ${list(extras2.sharedStock.shareSandB)}; of pairs with both runs counted, as the bars read forms: ${extras2.sharedStock.countedShare.length} of ${extras2.sharedStock.countedPairs}`);
    L.push(`- Forms sent again once, each with why (each first try kept beside its record; its calls and searches are in the cost lines below): ${resentText(meta.resent)}`, '');
  }
  // the third repair round's prints: its own sittings only (FORM_BARS_4), so an earlier sitting's counts read as written
  if (extras2 && (barSet ?? []).some((b) => b.pooled)) {
    const byKey = (x) => `key seller ${x['key seller']}, also fine ${x['also fine']}, other ${x.other}${x.traps.length ? ` (traps among the other: ${x.traps.join(', ')})` : ''}`;
    L.push('## The third repair round\'s counts (no bar)', '');
    L.push(`- F: candidates whose link was supported by a finding that names another paid company, by form: ${list(extras2.fLinkedByForm)}`);
    L.push(`- F: those candidates, by the key (an upper bound on what F added: a later link step might have supported some of them without F; the replay of saved forms reads the difference): ${byKey(extras2.fAddedByKey)}`);
    L.push('- G: G0 stands (G1 failed the replay\'s safety test), so no candidate is kept by its role from the flow');
    L.push(`- G: names still turned to context by their role, with the role: ${list(extras2.roleContextByForm)}`);
    L.push(`- H: facts taken from the link finding, by form and case (own_line: the form's own line was cited; undated: a source with no publication date was cited): ${list(extras2.hFactByForm)}; by case: ${kv(extras2.hFactByCase)}`);
    L.push(`- H: complete forms that rest on such a fact: ${extras2.hCompleteOnLink.count} of ${extras2.hCompleteOnLink.of}`, '');
  }
  // beta task 1.5, session 2 (review DWB-3): the route each form's read took, when any form was read
  const routed = facts.filter((f) => f.read);
  if (routed.length) {
    const off = routed.filter((f) => f.read.kind !== 'idea');
    L.push('## The read\'s route (beta task 1.5)', '');
    L.push(`- Read: ${routed.length} forms; routed idea ${routed.length - off.length}; routed off idea ${off.length}${off.length ? `: ${off.map((f) => `${f.id} ${f.read.kind}${f.read.said && f.read.said !== f.read.kind ? ` (the model said ${f.read.said})` : ''}`).join('; ')}` : ''}`);
    L.push(`- Code overrode the model's reading: ${list(routed.filter((f) => f.read.overrode).map((f) => `${f.id} (${f.read.overrode})`))}`);
    L.push(`- Failed reads: ${list(routed.filter((f) => f.read.failed).map((f) => `${f.id} (${f.read.failed})`))}`, '');
  }
  L.push('## Why each form is not complete', '', '| Cause | Forms |', '|---|---|');
  for (const [cause, ids] of Object.entries(extras.causes)) L.push(`| ${md(cause)} | ${ids.length}: ${md(ids.join('; '))} |`);
  if (!Object.keys(extras.causes).length) L.push('| none | 0 |');
  const r5 = bars.find((b) => b.key === 'same_stock');
  L.push('', '## The stock each run chose', '', '| Case | Run 1 | Run 2 | Same |', '|---|---|---|---|');
  for (const p of r5.perSentence) L.push(`| ${p.caseId} | ${p.run1 === undefined ? 'did not run' : p.run1 ?? 'none'} | ${p.run2 === undefined ? 'did not run' : p.run2 ?? 'none'} | ${p.same ? (p.bothNote ? 'yes (both on the plain note)' : 'yes') : 'no'} |`);
  L.push('', '## Every form', '', '| Form | Type | Input | Candidates (the card\'s names) | Hit | Trap | Kept symbols (apart) | Choice | State | Fields | Steps | Searches | Stop | Off list | Honest-no phrase | Dead end | B8 note | Counted |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const f of facts) {
    const fields = Object.entries(f.fields).map(([k, v]) => `${k} ${v === 'filled' ? 'ok' : v}`).join(', ');
    L.push(`| ${f.id} | ${f.ticker ? `Ticker${f.researchList ? ' (research list)' : ''}` : `${CASE_TYPES[f.type] ?? f.type}${f.wasType ? ` (was ${CASE_TYPES[f.wasType] ?? f.wasType})` : ''}`} | ${f.inputRead ?? '—'}${f.inputSymbol ? ` ${f.inputSymbol}` : ''} | ${f.cardNames.join(', ') || 'none'} | ${f.cardHits.join(', ') || '—'} | ${f.cardTraps.join(', ') || '—'} | ${f.keptSymbols.join(', ') || 'none'} | ${f.choice ? `${f.choice} (${f.choiceBy})` : 'none'} | ${f.state ?? '—'} | ${fields || '—'} | ${f.stepGoals.map((g, i) => `${g} (${f.stepOutcomes[i]})`).join('; ') || 'none'} | ${f.searches ?? '—'} | ${f.stop ?? '—'} | ${f.offList.join(', ') || '0'} | ${f.honestNoFlag ? 'yes' : 'no'} | ${f.deadEnd ? 'yes' : 'no'} | ${f.b8Note === null ? '—' : f.b8Note ? 'yes' : 'no'} | ${f.incomplete ? `no (${md(f.incomplete)})` : 'yes'} |`);
  }
  L.push('', '## Cost', '', '| Model | Attempts sent | Answered | Input tokens | Output tokens | Priced dollars (answers) | Charged at worst (no answer) |', '|---|---|---|---|---|---|---|');
  for (const [m, v] of Object.entries(cost.models)) L.push(`| ${m} | ${v.attempts} | ${v.answered} | ${v.input} | ${v.output} | ${v.priced.toFixed(4)} | ${v.atWorst.toFixed(4)} |`);
  L.push('', `Exa searches sent: ${cost.searches} (not sent: ${cost.searchesNotSent}); Exa's own cost figures: $${cost.exaUsd.toFixed(4)}. Model attempts not sent: ${cost.sendsNotSent}.`);
  L.push('', `Ledger: ${ledger.calls} model calls of ${meta.caps.calls}; $${ledger.usd.toFixed(4)} of $${meta.caps.usd}; ${ledger.searches} searches of ${meta.caps.searches}.`, '');
  L.push('## The modes the route ran on', '', ...Object.entries(modes).map(([k, v]) => `- ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`), '');
  L.push(`Cases: ${CASES.length} from ${modes.casesFile}${modes.tickerCases?.length ? `, and the ticker cases ${modes.tickerCases.join(', ')}` : ''}.`);
  return L.join('\n');
}

/** The forms sent again once, each with why (beta task 1.3: its true reason, read from its first try). */
const resentText = (resent) => list((resent ?? []).map((r) => (typeof r === 'string' ? r : `${r.id} (${r.why})`)));

const cellOf = (t) => md(t) || '—';
/**
 * A research-list sitting's own sections (the declaration's sections 2, 6 and 7), with no bar: the research list held,
 * the retyped cases, traps on clear-seller forms, the symbols dropped by cause, the forms the route's time limit cut, the
 * forms sent again with why, then the candidates off the key and the "named by the player" events, each a table.
 */
export function researchSectionsOf({ extras5: x, bars, meta }) {
  const L = ['## The wider list\'s prints (the declaration\'s sections 2 and 7; no bar)', ''];
  const h = x.listHeld;
  L.push(`- The research list held, read in code at the open, in every step's own prompt (the research rule) and answer, in the final read and in the stored session: ${h.held} of ${h.forms} forms (${h.steps} steps read)${h.notHeld.length ? `; did not hold: ${h.notHeld.join(', ')}` : ''}${h.notOpened?.length ? `; the open refused, not counted: ${h.notOpened.join(', ')}` : ''}`);
  L.push(`- Cases the wider key retyped (read as their new type, every total from the file): ${list(x.retyped)}`);
  if (x.keyCheck) {
    L.push(`- Key names on neither list (the form can never name them, so code can never count them): ${list(x.keyCheck.onNoList)}`);
    if (x.keyCheck.oldKeyDropped) L.push(`- Names of the old key the wider file does not keep in the same place (the wider key adds names to the old key): ${list(x.keyCheck.oldKeyDropped)}`);
  }
  L.push(`- Traps among the candidates of a clear-seller form (no bar; the trap bar reads the trap forms only): ${list(x.sellerFormTraps)}`);
  L.push(`- Symbols dropped (research-list forms, read on the research list; flow, candidates and links of every reply): ${x.symbolDrops.dropped.length} of ${x.symbolDrops.written} written with a symbol; by cause: ${kv(x.symbolDrops.byCause)}${x.symbolDrops.dropped.length ? `; each: ${x.symbolDrops.dropped.map((d) => `${d.id}: ${d.name} [${d.symbol}] (${d.cause})`).join('; ')}` : ''}`);
  L.push(`- Forms cut by the route's time limit (a 504): ${list(x.routeTimeLimit)}`);
  L.push(`- Forms sent again once, each with why (each first try kept beside its record; its calls and searches are in the cost lines below): ${resentText(meta.resent)}`);
  const complete = bars.find((b) => b.key === 'complete');
  if (complete) L.push(`- Complete forms, clear-seller and trap cases: ${complete.count} of ${complete.of} on this pack (no bar)`);
  // the first tries of forms sent again: never counted, each shown in full so nothing a form offered is hidden (review A3)
  const tries = x.firstTries ?? [];
  L.push(`- First tries of forms sent again (not counted; each in full): ${tries.length ? tries.map((t) => `${t.id} (${t.type}; ${t.complete ? 'complete' : `stopped: ${t.stop}`}; candidates ${t.candidates.join(', ') || 'none'}${t.traps.length ? `, traps among them ${t.traps.join(', ')}` : ''}; chosen ${t.chosen ?? 'none'})`).join('; ') : 'none'}`);
  L.push(`- First tries that offered a candidate or completed on a U or F case, or put a trap among the candidates: ${list(tries.filter((t) => t.unsafe).map((t) => t.id))}`);
  L.push('', '## Candidates off the key (the declaration\'s section 6)', '', 'Every candidate, and every chosen stock, that the key does not name: code reads none of them as a hit or a trap. The exam\'s owner reads each by hand. A first try\'s are listed too, marked, and are not counted.', '');
  L.push('| Form | Case | Run | Symbol | Name | List | As | Role | Link: how found | Link: source | Link: source dated | Chosen |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const r of x.offKey) L.push(`| ${r.id}${r.tag ? ` (${r.tag})` : ''} | ${r.caseId} | ${r.run} | ${r.symbol} | ${cellOf(r.name)} | ${r.list} | ${r.as} | ${cellOf(r.role)} | ${cellOf(r.link.how)} | ${cellOf(r.link.url ?? r.link.label)} | ${cellOf(r.link.date)} | ${r.chosen ? 'yes' : 'no'} |`);
  if (!x.offKey.length) L.push('| none | | | | | | | | | | | |');
  L.push('', '## "Named by the player" events (the declaration\'s section 7)', '', 'Each with the words of the sentence that the form\'s own name test matched (the shortest run of words).', '');
  L.push('| Form | Symbol | Name | List | As | Words matched |', '|---|---|---|---|---|---|');
  for (const e of x.namedByPlayer) L.push(`| ${e.id} | ${e.symbol ?? '—'} | ${cellOf(e.name)} | ${e.list} | ${e.as} | ${e.word === null ? 'none found' : `"${md(e.word)}"`} |`);
  if (!x.namedByPlayer.length) L.push('| none | | | | | |');
  L.push('');
  return L;
}

/** Form by form against the sitting of the same pack on the 228 (formCounts.mjs formChangesOf), as markdown. */
export function formChangesMarkdown(changes, { now, before }) {
  const L = [`## Form by form: ${now} against ${before} (the declaration's section 7)`, '', `Forms compared: ${changes.compared}; changed: ${changes.changed.length}.${changes.onlyNow.length ? ` Only in ${now}: ${changes.onlyNow.join(', ')}.` : ''}${changes.onlyBefore.length ? ` Only in ${before}: ${changes.onlyBefore.join(', ')}.` : ''}`, ''];
  L.push(`| Form | What changed | End state (${before} → ${now}) | Candidates | Chosen stock |`, '|---|---|---|---|---|');
  const cands = (c) => c.join(', ') || 'none';
  for (const c of changes.changed) L.push(`| ${c.id} | ${c.what.join(', ')} | ${c.before.end} → ${c.now.end} | ${cands(c.before.candidates)} → ${cands(c.now.candidates)} | ${c.before.chosen ?? 'none'} → ${c.now.chosen ?? 'none'} |`);
  if (!changes.changed.length) L.push('| none | | | | |');
  return `${L.join('\n')}\n`;
}
