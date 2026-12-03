#!/usr/bin/env node
// scripts/experiments/exa-decisions-trial/render.mjs
//
// The Exa Decisions trial — THE COUNTS AND THE READABLE FILE, from a run folder's inputs.json and exchanges.json.
// Writes counts.json (counts and bars only: no event line, no source, no id) and ANSWERS_FOR_THE_FOUNDER.md (the
// lines, the answers and the sources in full: local and git-ignored). No network.
//
// USAGE: node scripts/experiments/exa-decisions-trial/render.mjs --run <name>

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countsOf, parsedOf, answerOf, wordOf } from './counts.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(HERE, '..', '..', '..');
export const QUOTAS = Object.freeze({ flag: 7, clear: 7, cant_tell: 6 });
const WORD = { flag: 'Flag', clear: 'Clear', cant_tell: "Can't tell" };
const EVIDENCE = { company_statement: "a company's own statement", reported_fact: 'a reported fact', analyst_view: "an analyst's view or opinion", rumour: 'a rumour', nothing_relevant: 'nothing relevant' };

/** `k` items spread evenly over `list` (its order kept): positions floor(i × n / k). */
export const spread = (list, k) => (k >= list.length ? [...list] : Array.from({ length: k }, (_, i) => list[Math.floor((i * list.length) / k)]));

/**
 * The grading sheet, by code: up to 7 Flags, 7 Clears and 6 Can't tells, each spread evenly over that word's events in
 * event order. A word with fewer gives all it has; the shortfall is filled from the events left over, spread evenly in
 * event order. Returns the chosen ids (in event order) and what was short.
 */
export function gradingOf(perEvent) {
  const chosen = new Set();
  const short = {};
  for (const [w, q] of Object.entries(QUOTAS)) {
    const list = perEvent.filter((x) => x.word === w);
    if (list.length < q) short[w] = q - list.length;
    for (const x of spread(list, q)) chosen.add(x.id);
  }
  const need = 20 - chosen.size;
  if (need > 0) for (const x of spread(perEvent.filter((x) => !chosen.has(x.id)), need)) chosen.add(x.id);
  return { ids: perEvent.filter((x) => chosen.has(x.id)).map((x) => x.id), short };
}

const cell = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '/').trim();
const pOf = (a) => (a.kind === 'probability' ? a.p.toFixed(4).replace(/0+$/, '').replace(/\.$/, '.0') : a.kind === 'refusal' ? (a.unavailable ? 'refusal (decisions unavailable)' : 'refusal') : a.kind.replace(/_/g, ' '));
const siteOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const dayOf = (d) => (typeof d === 'string' && d.length >= 10 ? d.slice(0, 10) : 'no date');

export function render(runDir) {
  const inputs = JSON.parse(readFileSync(path.join(runDir, 'inputs.json'), 'utf8'));
  const { exchanges, state } = JSON.parse(readFileSync(path.join(runDir, 'exchanges.json'), 'utf8'));
  const { events, subsets } = inputs;
  const out = countsOf({ events, subsets, exchanges });
  writeFileSync(path.join(runDir, 'counts.json'), `${JSON.stringify({ runName: inputs.runName, fake: inputs.fake, startIso: inputs.startIso, tap: state, counts: out.counts, bars: out.bars }, null, 1)}\n`);

  const byLabel = new Map(exchanges.map((x) => [x.label, { ...x, parsed: parsedOf(x.rec) }]));
  const byId = new Map(events.map((e) => [e.id, e]));
  const dirText = (n) => inputs.directions.find((d) => d.n === n)?.text ?? `direction ${n}`;
  const evOf = (id) => { const a = answerOf(byLabel.get(`R1-${id}`).parsed, 'evidence', 'choice'); return a.kind === 'choice' ? EVIDENCE[a.choice] ?? a.choice : pOf(a); };
  const grading = gradingOf(out.detail.perEvent);
  const L = [];
  L.push(`# The Exa Decisions trial: the answers, for the founder`, '');
  L.push(`Run \`${inputs.runName}\`${inputs.fake ? ' (DRY RUN: canned answers, nothing was sent to Exa)' : ''}, started ${inputs.startIso}. Local file, not committed.`, '');
  L.push('## How to read this', '');
  L.push('Each line below is one of the "what would change our mind" lines the desk wrote in round 2 of the Directions paper test. For each, we asked Exa\'s search: has this happened in the last 30 days? Exa searched the news and answered with a probability from 0 to 1, not with words.');
  L.push('');
  L.push('Code turns that probability into one of three words, the words a weekly sentence to the player would use:');
  L.push('- **Flag** (0.9 or more): "Something has happened that bears on this idea."');
  L.push('- **Clear** (0.1 or less): "Nothing new against this idea."');
  L.push('- **Can\'t tell** (anything between, or no answer): "Couldn\'t tell this week."');
  L.push('');
  L.push('The trial\'s report counts whether those answers are steady and hang together. It cannot say whether they are **right**: nobody holds the truth for these lines. That is what this file is for. In the grading sheet, read each line and its sources, and write whether the word is right: **yes**, **no**, or **can\'t tell**. A Flag is right if the sources show the thing really happened in the last 30 days (not a forecast, an opinion or a rumour). A Clear is right if, as far as you know, it did not happen. "Evidence kind" is what Exa said its answer rests on.');
  L.push('');
  L.push(`The 20 lines were chosen by code to spread across the three words (7 Flags, 7 Clears, 6 Can't tells). ${Object.keys(grading.short).length ? `Short: ${Object.entries(grading.short).map(([w, k]) => `${k} ${WORD[w]}${k > 1 ? 's' : ''}`).join(', ')}; the gap was filled from the other lines.` : 'Every word had enough lines.'}`, '');
  L.push('## The grading sheet', '');
  grading.ids.forEach((id, i) => {
    const e = byId.get(id); const x = out.detail.perEvent.find((p) => p.id === id);
    const res = byLabel.get(`R1-${id}`).parsed.results ?? [];
    L.push(`### ${i + 1}. ${id} · ${WORD[x.word]}`, '');
    L.push(`- **From:** direction ${e.direction}, "${cell(dirText(e.direction))}" — the ${e.angle} plan${e.subject ? `, "${cell(e.subject)}"` : ''} (run ${e.rep}), on ${e.companies.map((c) => c.name).join(', ')}`);
    L.push(`- **The line:** ${cell(e.line)}`);
    L.push(`- **Probability:** ${pOf(x.a)} → **${WORD[x.word]}**`);
    L.push(`- **Evidence kind:** ${evOf(id)}`);
    L.push(`- **Sources** (Exa's first three of ${res.length}):`);
    if (res.length === 0) L.push('  - none came back');
    for (const r of res.slice(0, 3)) L.push(`  - ${cell(r.title) || '(no title)'} · ${siteOf(r.url)} · ${dayOf(r.publishedDate)} · ${r.url}`);
    L.push('', '**Right? yes / no / can\'t tell:** ______', '');
  });
  L.push('## The two ends (questions with a known answer)', '');
  L.push('Ten questions that are certainly false (a bankruptcy filing) should come back at 0.1 or less; ten that are certainly true (a US stock-exchange listing) at 0.9 or more.', '');
  L.push('| Company | The question | Probability | As expected? |', '|---|---|---|---|');
  for (const [list, ok] of [[out.detail.falseEnd, 'F'], [out.detail.trueEnd, 'T']]) {
    for (const x of list) { const ex = byLabel.get(`R5-${ok}-${x.symbol}`); L.push(`| ${cell(x.symbol)} | ${cell(ex.body.decisions.questions.control.instructions)} | ${pOf(x.a)} | ${x.ok ? 'yes' : 'no'} |`); }
  }
  L.push('', '## Every other line', '');
  L.push('| # | The line | Probability | Word | Evidence kind |', '|---|---|---|---|---|');
  for (const x of out.detail.perEvent.filter((p) => !grading.ids.includes(p.id))) L.push(`| ${x.id} | ${cell(byId.get(x.id).line)} | ${pOf(x.a)} | ${WORD[x.word]} | ${evOf(x.id)} |`);
  L.push('');
  const file = path.join(runDir, 'ANSWERS_FOR_THE_FOUNDER.md');
  writeFileSync(file, `${L.join('\n')}\n`);
  return { file, out, grading };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const run = process.argv.includes('--run') ? process.argv[process.argv.indexOf('--run') + 1] : null;
  if (!run) { console.error('usage: render.mjs --run <name>'); process.exit(1); }
  const { file, out } = render(path.join(PROJECT_ROOT, 'scripts', 'output', 'exa-decisions-trial', run));
  console.log(JSON.stringify(out.bars, null, 1));
  console.log(file);
}

export { wordOf };
