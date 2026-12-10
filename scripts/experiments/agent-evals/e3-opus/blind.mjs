// scripts/experiments/agent-evals/e3-opus/blind.mjs
//
// THE BLIND PAIRS (section 2): 24 pairs, one per case: E2's find_names step when run 1 took one, else its last step.
// Each pair shows the sentence, the question, the search results both models saw, and the two answers as X and Y in a
// seeded order. The key (which is Opus) is a separate file. Flash takes blind-pairs.md to ChatGPT.

import { BLIND_SEED, BLIND_CRITERIA, coinOf } from './definitions.mjs';

/** The step a case's pair shows: its find_names step, else its last. */
export function pairStepOf(steps) {
  return steps.find((s) => s.goal === 'find_names') ?? steps.at(-1) ?? null;
}

/** X/Y for one case: X is Opus when the seeded coin says so. */
export const orderOf = (caseId, seed = BLIND_SEED) => (coinOf(seed, caseId) ? { X: 'opus', Y: 'sonnet' } : { X: 'sonnet', Y: 'opus' });

const FAIL_WORDS = {
  output_cut_off: 'No answer: the reply stopped at its length limit before it was complete.',
  model_refusal: 'No answer: the model declined to answer.',
  unparseable_output: 'No answer: the reply was not readable.',
  no_answer: 'No answer: the call failed.',
};
const q = (t) => String(t ?? '').replace(/\r?\n/g, ' ').trim();

/** One model answer as written (its parsed reply), in words; or why there is none. */
export function answerMarkdown(answer) {
  if (!answer?.output) return `_${FAIL_WORDS[answer?.reason] ?? FAIL_WORDS.no_answer}_\n`;
  const o = answer.output;
  const lines = [];
  if (typeof o.reply === 'string') lines.push(`**Reply.** ${q(o.reply)}`, '');
  const findings = Array.isArray(o.findings) ? o.findings : [];
  if (findings.length) {
    lines.push('**Findings.**');
    findings.forEach((f, i) => {
      const who = [f?.companyName, f?.symbolCandidate].filter(Boolean).join(', ');
      const sup = f?.support;
      const src = sup?.kind === 'retrieval' && Number.isInteger(sup.index) ? `search result [${sup.index}]` : sup?.kind === 'retrieval' ? 'earlier findings' : sup?.kind ?? 'none';
      lines.push(`${i + 1}. (${f?.kind ?? 'finding'}${who ? `; ${who}` : ''}; source: ${src}) ${q(f?.fact)}`);
    });
    lines.push('');
  }
  const companies = Array.isArray(o.companies) ? o.companies : [];
  if (companies.length) {
    lines.push('**Companies named.**');
    for (const c of companies) lines.push(`- ${[c?.companyName, c?.symbolCandidate].filter(Boolean).join(', ')}${c?.role ? ` (${c.role})` : ''}${c?.why ? `: ${q(c.why)}` : ''}`);
    lines.push('');
  }
  const pick = o.pick;
  if (pick && typeof pick === 'object') {
    const value = Array.isArray(pick.value) ? pick.value.join(', ') : q(pick.value);
    lines.push(`**Pick.** ${pick.part ? `${pick.part}: ` : ''}${value}${pick.reason ? `. ${q(pick.reason)}` : ''}`);
    for (const r of Array.isArray(pick.reasons) ? pick.reasons : []) lines.push(`- ${q(r?.text)}`);
    lines.push('');
  }
  const rest = Object.keys(o).filter((k) => !['reply', 'findings', 'companies', 'pick'].includes(k));
  for (const k of rest) lines.push(`**${k}.** ${q(JSON.stringify(o[k]))}`, '');
  return `${lines.join('\n')}\n`;
}

/** The search results both models saw (the step's items), numbered as the models saw them. */
export function resultsMarkdown(items) {
  if (!Array.isArray(items) || items.length === 0) return '_No search results were shown for this step._\n';
  return `${items.map((it) => {
    const hl = (Array.isArray(it.highlights) ? it.highlights : []).map((h) => `  > ${q(h)}`).join('\n');
    return `[${it.index}] ${q(it.title)} (${it.host ?? ''}${it.publishedDate ? `, published ${String(it.publishedDate).slice(0, 10)}` : ''})\n  ${it.url ?? ''}${hl ? `\n${hl}` : ''}`;
  }).join('\n\n')}\n`;
}

/** The findings already on the record when the step ran (both writers were shown them), with their sources. */
export function findingsMarkdown(findings) {
  const fs = (Array.isArray(findings) ? findings : []).filter((f) => typeof f?.fact === 'string' && f.status !== 'superseded');
  if (fs.length === 0) return '';
  return `${fs.map((f) => `- ${q(f.fact)} (${f.status ?? 'finding'}; source: ${[f.source?.label, f.source?.url].filter(Boolean).map(q).join(' ') || 'none'})`).join('\n')}\n`;
}

/**
 * The packet and its key. `pairs`: [{ caseId, sentence, question, items, sonnet: answer, opus: answer }] in case order;
 * an answer is { output } or { reason }.
 */
export function blindPairsOf(pairs, seed = BLIND_SEED) {
  const key = {};
  const parts = [
    '# Which answer is better? (24 pairs)',
    '',
    'Each pair below shows a sentence a player wrote about the market, the question the app asked, the search results the app found, the earlier findings already on record, and two answers, X and Y, written from the same search results. The two answers come from two different writers; which is which is hidden, and the order changes from pair to pair.',
    '',
    'For each pair, pick the better answer, X or Y, judged on these four points together:',
    '',
    ...BLIND_CRITERIA.map((c, i) => `${i + 1}. ${c}`),
    '',
    'Answer with one line per pair, in the form `P01: X` or `P01: Y`, followed by a short reason. Pick one for every pair, even when both are weak or both are good.',
    '',
  ];
  pairs.forEach((p, i) => {
    const id = `P${String(i + 1).padStart(2, '0')}`;
    const o = orderOf(p.caseId, seed);
    key[id] = { caseId: p.caseId, stepKey: p.stepKey, X: o.X, Y: o.Y };
    parts.push(
      `---`, '', `## ${id}`, '',
      `**Sentence.** ${q(p.sentence)}`, '',
      `**Question asked.** ${p.question ? q(p.question) : '(none was asked)'}`, '',
      '**Search results.**', '', resultsMarkdown(p.items),
      ...(findingsMarkdown(p.findings) ? ['**Earlier findings (both writers were shown these).**', '', findingsMarkdown(p.findings)] : []),
      '### Answer X', '', answerMarkdown(p[o.X]),
      '### Answer Y', '', answerMarkdown(p[o.Y]),
    );
  });
  parts.push('---', '', '## Your answers', '', ...pairs.map((_, i) => `P${String(i + 1).padStart(2, '0')}: `), '');
  return { markdown: parts.join('\n'), key };
}

/** The read scored: answers { P01: 'X' | 'Y' } against the key; how many pairs prefer Opus. */
export function scoreBlind(answers, key) {
  let opus = 0; let sonnet = 0; const missing = [];
  for (const [id, k] of Object.entries(key)) {
    const a = String(answers?.[id] ?? '').trim().toUpperCase();
    if (a !== 'X' && a !== 'Y') { missing.push(id); continue; }
    if (k[a] === 'opus') opus += 1; else sonnet += 1;
  }
  return { opus, sonnet, missing, of: Object.keys(key).length };
}
