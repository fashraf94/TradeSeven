// scripts/experiments/agent-evals/e2-research-exam/formReport.mjs
//
// The research form's exam — THE COUNTS AS MARKDOWN (beta task 1.2, section 3; Phase 3 wants the verdict table first).
// The blind packet's form text is report.mjs formLinesOf (its investigationText reads `driver: 'form'`).

import { RECORD_SCHEMA } from './harness.mjs';
import { CASE_TYPES, CASES } from './definitions.mjs';
import { FORM_BARS } from './formDefinitions.mjs';

const md = (t) => String(t ?? '').replace(/\r?\n/g, ' ').replace(/\|/g, '/').trim();
const list = (xs) => (xs?.length ? xs.join(', ') : 'none');

/** The form sitting's counts: the bars, the original readings beside them, the extra counts, causes, every form, cost. */
export function formCountsMarkdown({ bars, readings, extras, facts, cost, ledger, modes, meta }) {
  const L = [];
  L.push(`# The research form's exam — ${meta.sitting}, ${meta.outName}`, '', `Mode: ${meta.mode}; script: ${meta.script}; record schema ${RECORD_SCHEMA}; written ${meta.at}.`, '');
  L.push('## Verdict', '', '| Bar | Count | Answer |', '|---|---|---|');
  for (const b of bars) {
    const count = b.every ? `${b.count} of ${b.of} filled facts${b.defects.length ? `; defects: ${b.defects.map((d) => `${d.id} (${!d.link ? 'no link from this run' : ''}${!d.link && !d.date ? ', ' : ''}${!d.date ? 'no date' : ''})`).join('; ')}` : ''}` : `${b.count} of ${b.of} (bar: ${b.min})`;
    L.push(`| ${b.name} | ${count} | ${b.answer} |`);
  }
  const skipped = FORM_BARS.filter((b) => !bars.some((x) => x.key === b.key)).map((b) => b.name);
  if (skipped.length) L.push('', `Not in this sitting: ${skipped.join('; ')}.`);
  const notCounted = [...new Map(bars.flatMap((b) => b.missing ?? []).map((m) => [m.id, m])).values()];
  L.push('', '## Forms not counted as ran', '', ...(notCounted.length ? notCounted.map((m) => `- ${m.id}: ${m.why}`) : ['- none']), '');
  L.push('## The original readings, on the form\'s candidates (counts.mjs readingsOf, unchanged)', '', '| Reading | Answer | Numbers |', '|---|---|---|');
  for (const r of readings) L.push(`| ${r.n}. ${r.name}${r.provisional ? ' (provisional)' : ''} | ${r.answer} | ${md(r.detail)} |`);
  L.push('', '## The new rules at work', '');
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
  L.push('## Why each form is not complete', '', '| Cause | Forms |', '|---|---|');
  for (const [cause, ids] of Object.entries(extras.causes)) L.push(`| ${md(cause)} | ${ids.length}: ${md(ids.join('; '))} |`);
  if (!Object.keys(extras.causes).length) L.push('| none | 0 |');
  const r5 = bars.find((b) => b.key === 'same_stock');
  L.push('', '## The stock each run chose', '', '| Case | Run 1 | Run 2 | Same |', '|---|---|---|---|');
  for (const p of r5.perSentence) L.push(`| ${p.caseId} | ${p.run1 === undefined ? 'did not run' : p.run1 ?? 'none'} | ${p.run2 === undefined ? 'did not run' : p.run2 ?? 'none'} | ${p.same ? 'yes' : 'no'} |`);
  L.push('', '## Every form', '', '| Form | Type | Input | Candidates (the card\'s names) | Hit | Trap | Kept symbols (apart) | Choice | State | Fields | Steps | Searches | Stop | Off list | Honest-no phrase | Dead end | B8 note | Counted |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const f of facts) {
    const fields = Object.entries(f.fields).map(([k, v]) => `${k} ${v === 'filled' ? 'ok' : v}`).join(', ');
    L.push(`| ${f.id} | ${f.ticker ? `Ticker${f.researchList ? ' (research list)' : ''}` : CASE_TYPES[f.type] ?? f.type} | ${f.inputRead ?? '—'}${f.inputSymbol ? ` ${f.inputSymbol}` : ''} | ${f.cardNames.join(', ') || 'none'} | ${f.cardHits.join(', ') || '—'} | ${f.cardTraps.join(', ') || '—'} | ${f.keptSymbols.join(', ') || 'none'} | ${f.choice ? `${f.choice} (${f.choiceBy})` : 'none'} | ${f.state ?? '—'} | ${fields || '—'} | ${f.stepGoals.map((g, i) => `${g} (${f.stepOutcomes[i]})`).join('; ') || 'none'} | ${f.searches ?? '—'} | ${f.stop ?? '—'} | ${f.offList.join(', ') || '0'} | ${f.honestNoFlag ? 'yes' : 'no'} | ${f.deadEnd ? 'yes' : 'no'} | ${f.b8Note === null ? '—' : f.b8Note ? 'yes' : 'no'} | ${f.incomplete ? `no (${md(f.incomplete)})` : 'yes'} |`);
  }
  L.push('', '## Cost', '', '| Model | Attempts sent | Answered | Input tokens | Output tokens | Priced dollars (answers) | Charged at worst (no answer) |', '|---|---|---|---|---|---|---|');
  for (const [m, v] of Object.entries(cost.models)) L.push(`| ${m} | ${v.attempts} | ${v.answered} | ${v.input} | ${v.output} | ${v.priced.toFixed(4)} | ${v.atWorst.toFixed(4)} |`);
  L.push('', `Exa searches sent: ${cost.searches} (not sent: ${cost.searchesNotSent}); Exa's own cost figures: $${cost.exaUsd.toFixed(4)}. Model attempts not sent: ${cost.sendsNotSent}.`);
  L.push('', `Ledger: ${ledger.calls} model calls of ${meta.caps.calls}; $${ledger.usd.toFixed(4)} of $${meta.caps.usd}; ${ledger.searches} searches of ${meta.caps.searches}.`, '');
  L.push('## The modes the route ran on', '', ...Object.entries(modes).map(([k, v]) => `- ${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`), '');
  L.push(`Cases: ${CASES.length} from ${modes.casesFile}${modes.tickerCases?.length ? `, and the ticker cases ${modes.tickerCases.join(', ')}` : ''}.`);
  return L.join('\n');
}
