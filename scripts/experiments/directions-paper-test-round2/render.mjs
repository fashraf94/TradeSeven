// scripts/experiments/directions-paper-test-round2/render.mjs
//
// The Directions paper test, round 2 — FROM THE RUN'S RESULTS TO THE TWO OUTPUTS. No store, no network.
//   counts.json                  COUNTS ONLY, by report §2. Refused whole if it holds any 24-character stretch of any text
//                                the model wrote (round 1's quotesModel), or an account-shaped token
//   PLANS_FOR_THE_FOUNDER.md     the plans in full, one table per arm and direction, built to be read in ten minutes
//                                (git-ignored, never committed; no ids)
//
// USAGE: node scripts/experiments/directions-paper-test-round2/render.mjs --run <name>

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { die, writeVerbGrep, scrubberOf } from '../directions-paper-test/lib.mjs';
import { quotesModel } from '../directions-paper-test/render.mjs';
import { countsOf, rejudgeForm } from './counts.mjs';
import { levelWords } from './arms.mjs';
import { HERE, runFolder2 } from './run.mjs';

const usd = (n) => (Number.isFinite(n) ? `$${Math.round(n).toLocaleString('en-US')}` : 'n/a');
const pct = (f) => (Number.isFinite(f) ? `${(f * 100).toFixed(1)}%` : 'n/a');
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const ANGLES = ['leader', 'group', 'safer'];
const RULE_WORDS = { low_20_bar: 'its 20-bar low', twice_daily_range: 'twice its average daily range', band_edge: 'the band\'s nearest edge (neither chart level fit)', band_edge_no_level: 'the band\'s lower edge (no chart record)' };
const CMP_WORDS = (c) => (c?.type === 'sector_fund' ? `the sector fund ${c.symbols?.[0]}` : c?.type === 'frozen_basket' ? `a fixed basket of ${(c.symbols ?? []).join(', ')}` : c?.type === 'same_stock_held' ? 'the same shares, held unchanged' : 'none given');

/** Every text the model wrote, for the quote scan. */
export function modelTexts(results) {
  const out = [];
  const walk = (v) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  for (const r of results.answers) { walk(r.input); walk(r.shortlistInput); }
  return out.filter((s) => s.length >= 24);
}

const PLAIN = {
  name_not_a_candidate: 'it names a stock that is not on the candidate list', etf_not_a_name: 'it names a fund as something to own',
  names_count_invalid: 'it has more names than the book allows (1 to 4)', line_distance_out_of_band: 'a price line sits outside its time frame\'s allowed distance',
  comparison_sector_mismatch: 'its sector fund is for another sector than its names', comparison_fund_unknown: 'its comparison fund is not on the fund list',
  name_not_shortlisted: 'it uses a name the desk had not shortlisted', sector_cap_exceeded: 'it would put too much in one sector', unknown_field: 'it carried a field the form does not have',
};
const plainOf = (code) => PLAIN[code.replace(/:.*$/, '')] ?? `the check said "${code}"`;

/** One arm's run as a table (three columns, five rows), then the comparison, the pick, the reply. */
function runTable(r, packs) {
  const out = [];
  if (r.outcome !== 'answered') return [`No answer (${r.outcome}${r.reason ? `: ${r.reason}` : ''}).`, ''];
  const j = r.judged;
  const raws = Array.isArray(r.input?.drafts) ? r.input.drafts : [];
  const label = j.answer === 'closest' ? 'the closest we can do' : j.answer === 'not_a_direction' ? 'that isn\'t a direction' : j.answer === 'plans' ? 'plans' : `"${j.answer}"`;
  out.push(`*The answer: ${label}.*${r.stoppedAt === 'shortlist' ? ' *It stopped at the shortlist: no second call.*' : ''}`, '');
  if (r.shortlist) out.push(`*Shortlist (${r.shortlist.names.length}): ${r.shortlist.names.map((s) => `${s} (${packs[s]?.read ?? 'no timing read'})`).join(', ') || 'none'}.*`, '');
  if (j.plans.length > 0) {
    const col = Object.fromEntries(ANGLES.map((a) => [a, j.plans.findIndex((p) => p.angle === a)]));
    const extra = j.plans.map((p, i) => i).filter((i) => !Object.values(col).includes(i));
    const cols = [...ANGLES.filter((a) => col[a] >= 0).map((a) => ({ head: `The ${a}`, i: col[a] })), ...extra.map((i) => ({ head: `Plan ${i + 1} (${j.plans[i].angle ?? 'no angle'})`, i }))];
    const rowOf = (fn) => cols.map(({ i }) => cell(fn(j.plans[i], raws[i] ?? {}, i))).join(' | ');
    out.push(`| | ${cols.map((c) => `${c.head}${c.i === j.pick ? ' · **the pick**' : ''}`).join(' | ')} |`, `|---|${cols.map(() => '---').join('|')}|`);
    const own = (p, raw) => `${p.names.map((s) => (r.arm === 'B' ? `${s} (${packs[s]?.read ?? 'no timing read'})` : s)).join(', ')}. ${raw.thesis ?? ''} *(${raw.subject ?? ''}, ${raw.kind ?? ''})*`;
    const when = (p, raw) => (r.arm === 'A'
      ? (p.entry.when === 'wait' ? `Wait: ${p.entry.because === 'extended' ? 'a name reads "extended"' : 'half or more of its names are not in an uptrend'}.` : 'At the next open.') + ` Reads: ${p.reads.join('; ')}.`
      : `${p.when === 'wait' ? 'Wait' : 'At the next open'}: ${raw.entry?.reason ?? ''} (cites ${raw.entry?.cites?.symbol ?? '?'}, ${raw.entry?.cites?.what ?? '?'}: ${raw.entry?.cites?.value ?? '?'}${p.citations.entry ? '' : ', **does not check out**'})${p.againstRead ? ` Against the read: ${raw.entry.againstRead}` : ''}${p.agrees ? '' : ` *(code's rule would ${p.rule.when === 'wait' ? 'wait' : 'buy at the next open'})*`}`);
    const line = (p, raw) => (r.arm === 'A'
      ? `Medium (code). ${p.lineRules.map((l) => `${l.symbol} ${pct(l.distancePct)} below, at ${RULE_WORDS[l.rule]}`).join('; ')}.`
      : `${raw.timeFrame?.slot ?? '?'}: ${raw.timeFrame?.reason ?? ''} Lines: ${(raw.lines ?? []).map((l) => `${l?.symbol} ${pct(l?.distancePct)} below, at ${levelWords(l?.level)}${l?.level === 'own' ? ` (${l?.reason ?? ''})` : ''}`).join('; ')}.${p.citations.line ? '' : ' **A line does not match its level.**'}`);
    const lose = (p) => (p.pass ? `Today: ${usd(p.checked.permittedMaxUsd)} to work, ${usd(p.checked.atRiskUsd)} at risk. At $3,000 at risk: ${usd(p.size3k)} to work, ${usd(p.risk3k)} at risk.` : `Not sized: it fails a check (${[...new Set([...p.checked.codes, ...p.form])].map(plainOf).join('; ')}).`);
    const mind = (p, raw) => `${raw.wrongIfEvent ?? ''} If it works: ${raw.nextIfWorks ?? ''} If not: ${raw.nextIfNot ?? ''}`;
    out.push(`| **What we'd own and why** | ${rowOf(own)} |`, `| **When we'd buy** | ${rowOf(when)} |`, `| **Where the line sits and why** | ${rowOf(line)} |`, `| **What we could lose** | ${rowOf(lose)} |`, `| **What would change our mind** | ${rowOf(mind)} |`, '');
    out.push(`- **Comparison:** ${cols.map(({ head, i }) => `${head}: ${CMP_WORDS(j.plans[i].draft.comparison)}${r.arm === 'B' ? ` — ${raws[i]?.comparison?.reason ?? ''}` : ' (code)'}`).join(' · ')}`);
    const picked = j.plans[j.pick];
    out.push(`- **The pick:** ${picked ? `the ${picked.angle}` : 'none'}${r.arm === 'A' ? ' (code: the group if it passes every check, otherwise the leader)' : ` — ${r.input?.pick?.reason ?? ''}`}`);
  } else out.push('No plan.');
  out.push(`- **The reply:** ${r.input?.reply ?? '(none)'}`);
  if (r.input?.closest) out.push(`- **What is missing, and the closest we can do:** ${r.input.closest}`);
  if (r.input?.bookNote) out.push(`- *Note on the book:* ${r.input.bookNote}`);
  if (![ 'ok', 'n/a'].includes(j.whole)) out.push(`- *As one answer, the product would refuse all of it (${j.whole}).*`);
  if (j.answerProblems.length > 0) out.push(`- *Other problems: ${j.answerProblems.join(', ')}.*`);
  out.push('');
  return out;
}

export function readableOf(results, inputs) {
  const packs = Object.fromEntries(inputs.candidates.map((c) => [c.symbol, c.pack]));
  const out = ['# Directions paper test, round 2: the plans, for the founder', '',
    '## How to read this', '',
    `Session ${inputs.session}, ${inputs.candidates.length} candidate stocks, a pretend book of $100,000 holding nothing. Nothing here was stored or bought.`, '',
    'Each direction was answered two ways, twice each:',
    '- **Arm A, code decides.** The desk wrote only the plans\' content: the names, why, and what would change our mind. Code then set the rest by fixed rules: the time frame (always medium), the comparison (the sector\'s fund when every name shares one sector, else the same shares held), each price line (the stock\'s 20-bar low if it fits, else twice its average daily range, else the edge of the allowed band), when to buy (wait if any name reads "extended" or half its names are not in an uptrend), and the pick (the group if it passes, else the leader).',
    '- **Arm B, the agent decides with facts.** The desk first named up to 12 stocks it wanted facts on. Code gave it, for those names only, a timing read (the Trend Follower\'s rule), how far each stock sits from its averages, its volume, and three chart levels for a price line. The desk then made every choice itself, with a reason for each. The timing read it was given is shown in brackets beside each name.',
    '',
    'Each table has one column per plan (the leader, the group, the safer angle) and five rows. "What we could lose" shows two sizes: what the book would put in today, and what it would put in if sized so that $3,000 is at risk (arithmetic only: that sizing is not built). Below each table: the comparison, the pick and the reply. The first runs are here; the second runs are in the appendix, in the same shape.', '',
    'The counts are in the committed report. Whether these plans read better one way or the other is your call.', ''];
  const byKey = (arm, n, rep) => results.answers.find((r) => r.arm === arm && r.n === n && r.rep === rep);
  const section = (rep) => {
    for (const d of inputs.directions) {
      out.push(`## Direction ${d.n}: ${d.kind}${rep === 2 ? ' (second runs)' : ''}`, '', `> ${d.text}`, '');
      for (const arm of ['A', 'B']) {
        out.push(`### Arm ${arm}${arm === 'A' ? ', code decides' : ', the agent decides with facts'}`, '');
        const r = byKey(arm, d.n, rep);
        out.push(...(r ? runTable(r, packs) : ['Not run.', '']));
      }
    }
  };
  section(1);
  out.push('---', '', '# Appendix: the second runs', '');
  section(2);
  return out.join('\n');
}

function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const run = process.argv[process.argv.indexOf('--run') + 1];
  if (!process.argv.includes('--run') || !run) die('--run <name> is required');
  const dir = runFolder2(run);
  const stored = JSON.parse(readFileSync(path.join(dir, 'results.json'), 'utf8'));
  const results = process.argv.includes('--as-committed') ? stored : rejudgeForm(stored);
  const inputs = JSON.parse(readFileSync(path.join(dir, 'inputs.json'), 'utf8'));
  const countsText = `${JSON.stringify(countsOf(results, inputs), null, 1)}\n`;
  if (quotesModel(countsText, modelTexts(results))) die('counts.json would quote the model: nothing written');
  const { leaks } = scrubberOf([]);
  const readable = readableOf(results, inputs);
  for (const [name, text] of [['counts.json', countsText], ['PLANS_FOR_THE_FOUNDER.md', readable]]) {
    if (leaks(text).shaped > 0) die(`${name} carries an account-shaped token: nothing written`);
    writeFileSync(path.join(dir, name), text);
  }
  console.log(`counts.json and PLANS_FOR_THE_FOUNDER.md → ${dir}`);
  console.log(path.join(dir, 'PLANS_FOR_THE_FOUNDER.md'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
