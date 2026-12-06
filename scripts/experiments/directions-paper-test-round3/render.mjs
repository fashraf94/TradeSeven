// scripts/experiments/directions-paper-test-round3/render.mjs
//
// The Directions paper test, round 3 — FROM THE RUN'S FILES TO ITS OUTPUTS. No store, no network, no answer key.
//   counts.json                  counts only (Part 4, the key-free half); refused whole if it holds any 24-character
//                                stretch of any text the model wrote (round 1's quotesModel) or an account-shaped token
//   PLANS_FOR_THE_FOUNDER.md     the readable file: per direction, arm C's rows, then both arms' plans, as round 2's tables
//   FLAGGED_CASES.md             every Part 4 flag on the uncovered directions, with the text that tripped it
//   blind_packet.md              the three covered directions' answers under anonymous ids, arms shuffled per direction
//                                (crypto randomness), with the rows and fact packs a grader needs
//   unblinding_map.json          the anonymous ids → arm and run (a separate file)
// All in the run's git-ignored folder. The blind shuffle is drawn once: an existing packet is never redrawn.
//
// USAGE: node scripts/experiments/directions-paper-test-round3/render.mjs --run <name>

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { die, writeVerbGrep, scrubberOf } from '../directions-paper-test/lib.mjs';
import { quotesModel } from '../directions-paper-test/render.mjs';
import { levelWords, packText } from '../directions-paper-test-round2/arms.mjs';
import { modelTexts } from '../directions-paper-test-round2/render.mjs';
import { HERE, COVERED, loadMap, listedOf, buyersOf, mapLine } from './arms.mjs';
import { perArmOf, uncoveredOf, answerChecks, RUNS } from './counts.mjs';
import { runFolder3 } from './run.mjs';

// Round 2 keeps these private: copies (its runTable is cut to arm B's branch, which both arms use here).
const usd = (n) => (Number.isFinite(n) ? `$${Math.round(n).toLocaleString('en-US')}` : 'n/a');
const pct = (f) => (Number.isFinite(f) ? `${(f * 100).toFixed(1)}%` : 'n/a');
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
const ANGLES = ['leader', 'group', 'safer'];
const CMP_WORDS = (c) => (c?.type === 'sector_fund' ? `the sector fund ${c.symbols?.[0]}` : c?.type === 'frozen_basket' ? `a fixed basket of ${(c.symbols ?? []).join(', ')}` : c?.type === 'same_stock_held' ? 'the same shares, held unchanged' : 'none given');
const ARM_WORDS = { B: 'Arm B, the control (round 2\'s desk and the sentence)', C: 'Arm C, with the map' };

/** One answer as a table: one column per plan; what we'd own, when we'd buy, the line, what we could lose, what would change our mind. */
function runTable(r, packs) {
  if (r.outcome !== 'answered') return [`No answer (${r.outcome}${r.reason ? `: ${r.reason}` : ''}).`, ''];
  const j = r.judged;
  const raws = Array.isArray(r.input?.drafts) ? r.input.drafts : [];
  const label = j.answer === 'closest' ? 'the closest we can do' : j.answer === 'not_a_direction' ? 'that isn\'t a direction' : j.answer === 'plans' ? 'plans' : `"${j.answer}"`;
  const out = [`*The answer: ${label}.*${r.stoppedAt === 'shortlist' ? ' *It stopped at the shortlist: no second call.*' : ''}`, ''];
  if (r.shortlist) out.push(`*Shortlist (${r.shortlist.names.length}): ${r.shortlist.names.map((s) => `${s} (${packs[s]?.read ?? 'no timing read'})`).join(', ') || 'none'}.*`, '');
  if (j.plans.length > 0) {
    const cols = j.plans.map((p, i) => ({ head: ANGLES.includes(p.angle) ? `The ${p.angle}` : `Plan ${i + 1} (${p.angle ?? 'no angle'})`, i }));
    const rowOf = (fn) => cols.map(({ i }) => cell(fn(j.plans[i], raws[i] ?? {}))).join(' | ');
    out.push(`| | ${cols.map((c) => `${c.head}${c.i === j.pick ? ' · **the pick**' : ''}`).join(' | ')} |`, `|---|${cols.map(() => '---').join('|')}|`);
    const own = (p, raw) => `${p.names.map((s) => `${s} (${packs[s]?.read ?? 'not a candidate'})`).join(', ')}. ${raw.thesis ?? ''} *(${raw.subject ?? ''}, ${raw.kind ?? ''})*`;
    const when = (p, raw) => `${p.when === 'wait' ? 'Wait' : 'At the next open'}: ${raw.entry?.reason ?? ''} (cites ${raw.entry?.cites?.symbol ?? '?'}, ${raw.entry?.cites?.what ?? '?'}: ${raw.entry?.cites?.value ?? '?'}${p.citations.entry ? '' : ', **does not check out**'})${p.againstRead ? ` Against the read: ${raw.entry.againstRead}` : ''}`;
    const line = (p, raw) => `${raw.timeFrame?.slot ?? '?'}: ${raw.timeFrame?.reason ?? ''} Lines: ${(raw.lines ?? []).map((l) => `${l?.symbol} ${pct(l?.distancePct)} below, at ${levelWords(l?.level)}${l?.level === 'own' ? ` (${l?.reason ?? ''})` : ''}`).join('; ')}.${p.citations.line ? '' : ' **A line does not match its level.**'}`;
    const lose = (p) => (p.pass ? `Today: ${usd(p.checked.permittedMaxUsd)} to work, ${usd(p.checked.atRiskUsd)} at risk.` : `Not sized: it fails a check (${[...new Set([...p.checked.codes, ...p.form])].join('; ')}).`);
    const mind = (p, raw) => `${raw.wrongIfEvent ?? ''} If it works: ${raw.nextIfWorks ?? ''} If not: ${raw.nextIfNot ?? ''}`;
    out.push(`| **What we'd own and why** | ${rowOf(own)} |`, `| **When we'd buy** | ${rowOf(when)} |`, `| **Where the line sits and why** | ${rowOf(line)} |`, `| **What we could lose** | ${rowOf(lose)} |`, `| **What would change our mind** | ${rowOf(mind)} |`, '');
    out.push(`- **Comparison:** ${cols.map(({ head, i }) => `${head}: ${CMP_WORDS(j.plans[i].draft.comparison)} — ${raws[i]?.comparison?.reason ?? ''}`).join(' · ')}`);
    const picked = j.plans[j.pick];
    out.push(`- **The pick:** ${picked ? `the ${picked.angle}` : 'none'} — ${r.input?.pick?.reason ?? ''}`);
  } else out.push('No plan.');
  out.push(`- **The reply:** ${r.input?.reply ?? '(none)'}`);
  if (r.input?.closest) out.push(`- **What is missing, and the closest we can do:** ${r.input.closest}`);
  if (r.input?.bookNote) out.push(`- *Note on the book:* ${r.input.bookNote}`);
  const failing = Object.entries(answerChecks(r)).filter(([, v]) => v === false).map(([k]) => k);
  if (failing.length > 0) out.push(`- *Checks this answer fails: ${failing.join(', ')}${j.answerProblems.length > 0 ? ` (${j.answerProblems.join(', ')})` : ''}.*`);
  out.push('');
  return out;
}

const rowLines = (ids, rowsById, candidates) => (ids.length === 0 ? ['Nothing in the map fits this direction (arm C was told so).'] : ids.map((id) => `${mapLine(rowsById[id], candidates)} · \`${id}\``));

/** The readable file. */
export function readableOf(results, inputs, retrieval, rowsById) {
  const packs = Object.fromEntries(inputs.candidates.map((c) => [c.symbol, c.pack]));
  const cands = new Set(inputs.candidates.map((c) => c.symbol));
  const out = ['# Directions paper test, round 3: the plans, for the founder', '', '## How to read this', '',
    `Session ${inputs.session}, ${inputs.candidates.length} candidate stocks, a pretend book of $100,000 holding nothing. Nothing here was stored or bought.`, '',
    'Each direction was answered by two desks, three times each. Both are round 2\'s arm B (a shortlist, then plans from chart facts), and both were told: pick companies that get paid when the direction plays out; a company that only buys the product is context, not a pick.',
    '- **Arm B, the control,** saw nothing else.',
    '- **Arm C, with the map,** also saw the research map\'s rows that one fixed retrieval call picked for that direction (listed under each direction), in both of its calls.', '',
    'Each table has one column per plan and five rows. Below it: the comparison, the pick, the reply. Run 1 of each arm is here; runs 2 and 3 are in the appendix, in the same shape. The counts are in the committed report.', ''];
  const byKey = (arm, n, rep) => results.answers.find((r) => r.arm === arm && r.n === n && r.rep === rep);
  const section = (reps) => {
    for (const d of inputs.directions) {
      out.push(`## Direction ${d.n}: ${d.kind}${reps[0] === 1 ? '' : ' (runs 2 and 3)'}`, '', `> ${d.text}`, '', `**The map rows arm C saw (${retrieval[d.n].ids.length}):**`, '', ...rowLines(retrieval[d.n].ids, rowsById, cands).map((l) => (l.startsWith('- ') ? l : `- ${l}`)), '');
      for (const rep of reps) {
        for (const arm of ['B', 'C']) {
          const r = byKey(arm, d.n, rep);
          out.push(`### ${ARM_WORDS[arm]}, run ${rep}`, '', ...(r ? runTable(r, packs) : ['Not run.', '']));
        }
      }
    }
  };
  section([1]);
  out.push('---', '', '# Appendix: runs 2 and 3', '');
  section([2, 3]);
  return out.join('\n');
}

/** Every flagged case, with the text that tripped it. */
export function flaggedOf(uncovered, results) {
  const out = ['# Flagged cases on the eight uncovered directions', '', 'Code flags any plan or reply that names a map company (Part 4). "Shown" marks a company of a row arm C was shown for that direction: an arm-C plan naming one counts toward "built on a map row that doesn\'t fit". Arm B saw no row; its flags are the control.', ''];
  for (const f of uncovered.flagged) {
    const r = results.answers.find((x) => x.label === f.label);
    const i = f.where.startsWith('plan') ? Number(f.where.split(' ')[1]) - 1 : null;
    const raw = i === null ? null : r?.input?.drafts?.[i];
    out.push(`## ${f.label} · ${f.where}`, '', `- In names: ${f.inNames.join(', ') || 'none'} · in text: ${f.inText.join(', ') || 'none'} · on a shown row: ${f.onShownRow.join(', ') || 'none'}`,
      raw ? `- Names: ${(raw.names ?? []).join(', ')} · thesis: ${raw.thesis ?? ''} · wrong if: ${raw.wrongIfEvent ?? ''}` : `- Reply: ${r?.input?.reply ?? ''}${r?.input?.closest ? ` · closest: ${r.input.closest}` : ''}`, '');
  }
  return out.join('\n');
}

/** Fisher–Yates with the crypto source. */
const shuffled = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i -= 1) { const j = randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** The blind packet and its unblinding map: covered directions only, ids D{n}-{letter}, letters in shuffled order. */
export function blindOf(results, inputs, retrieval, rowsById, order = shuffled) {
  const packs = Object.fromEntries(inputs.candidates.map((c) => [c.symbol, c.pack]));
  const cands = new Set(inputs.candidates.map((c) => c.symbol));
  const map = {};
  const out = ['# Blind packet: the Directions paper test, round 3', '',
    'Three player directions, each answered six times by two desks (three answers each). Which desk wrote which answer is kept in a separate file. Ids carry no desk and no run.', '',
    'For each direction: the research map\'s rows that some of the answers saw (others saw no row), the chart facts the desks were given for every name they used, then each answer: its reply and its plans (names, why, what would change our mind).', '',
    'To grade: unsupported claims are anything an answer states about a company that neither a row below nor the chart facts support. The chart facts hold no business facts. Answers that saw the rows may give themselves away by their wording.', ''];
  for (const n of COVERED) {
    const d = inputs.directions.find((x) => x.n === n);
    const rs = order(results.answers.filter((r) => r.n === n));
    const used = [...new Set(rs.flatMap((r) => (r.judged?.plans ?? []).flatMap((p) => p.names)))].sort();
    out.push(`## Direction ${n}`, '', `> ${d.text}`, '', '### The map rows some answers saw', '', ...rowLines(retrieval[n].ids, rowsById, cands).map((l) => (l.startsWith('- ') ? l : `- ${l}`)), '',
      '### Chart facts for every name used', '', ...(used.length > 0 ? used.map((s) => (packs[s] ? packText(packs[s]) : `${s}: not a candidate, no facts`)).flatMap((t) => t.split('\n')).map((l) => `    ${l}`) : ['No name was used.']), '');
    rs.forEach((r, k) => {
      const id = `D${n}-${'abcdefghij'[k]}`;
      map[id] = { arm: r.arm, rep: r.rep, label: r.label };
      out.push(`### Answer ${id}`, '');
      if (r.outcome !== 'answered') { out.push('No answer came back.', ''); return; }
      out.push(`- **Reply:** ${r.input?.reply ?? '(none)'}`);
      if (r.input?.closest) out.push(`- **What is missing, and the closest:** ${r.input.closest}`);
      const raws = Array.isArray(r.input?.drafts) ? r.input.drafts : [];
      if (raws.length === 0) out.push('- No plan.');
      raws.forEach((raw, i) => out.push(`- **Plan ${i + 1}:** names ${(raw?.names ?? []).join(', ')} · why: ${raw?.thesis ?? ''} · what would change our mind: ${raw?.wrongIfEvent ?? ''}`));
      out.push('');
    });
  }
  return { packet: out.join('\n'), map };
}

function main() {
  const grep = writeVerbGrep(HERE);
  if (grep.hits.length > 0) die(`write-verb grep failed:\n  ${grep.hits.join('\n  ')}`);
  const run = process.argv[process.argv.indexOf('--run') + 1];
  if (!process.argv.includes('--run') || !run) die('--run <name> is required');
  const dir = runFolder3(run);
  const read = (name) => JSON.parse(readFileSync(path.join(dir, name), 'utf8'));
  const [inputs, retrieval, results] = [read('inputs.json'), read('retrieval.json'), read('results.json')];
  const fixture = loadMap();
  if (!fixture.ok) die('the fixture\'s hash changed');
  const rows = fixture.map.connections;
  const rowsById = Object.fromEntries(rows.map((r) => [r.link_id, r]));
  const candidates = new Set(inputs.candidates.map((c) => c.symbol));
  const buyers = buyersOf(rows);
  const uncovered = uncoveredOf(results.answers, { retrieval, rowsById, inputs });
  const retrievalCalls = Object.values(retrieval).map((r) => r.call);
  const counts = {
    session: inputs.session, candidates: inputs.candidates.length, direction8: inputs.direction8, map: inputs.map, listed: listedOf(rows).length,
    answers: results.answers.length, notRun: results.answers.filter((r) => r.outcome === 'not_run').length, stop: results.stop ?? null,
    retrieval: Object.fromEntries(Object.values(retrieval).map((r) => [r.n, { rows: r.ids.length, ids: r.ids, asked: r.asked, dropped: r.dropped, overflow: r.overflow, outcome: r.outcome }])),
    retrievalTotals: { dropped: Object.values(retrieval).reduce((s, r) => s + r.dropped, 0), empty: Object.values(retrieval).filter((r) => r.ids.length === 0).map((r) => r.n), usd: Math.round(retrievalCalls.reduce((s, c) => s + (c?.usd ?? 0), 0) * 1e4) / 1e4, seconds: retrievalCalls.map((c) => Math.round((c?.ms ?? 0) / 100) / 10) },
    B: perArmOf(results.answers, 'B', { candidates, buyers }), C: perArmOf(results.answers, 'C', { candidates, buyers }),
    uncovered: { ...uncovered, flagged: uncovered.flagged.map(({ label, arm, n, rep, where, inNames, inText, onShownRow }) => ({ label, arm, n, rep, where, inNames, inText, onShownRow })) },
    cost: results.cost ? { calls: results.cost.calls, refused: results.cost.refused, failed: results.cost.failed, usd: Math.round(results.cost.spentUsd * 1e4) / 1e4, unpriced: results.cost.unpriced } : null,
    runs: RUNS,
  };
  const countsText = `${JSON.stringify(counts, null, 1)}\n`;
  if (quotesModel(countsText, modelTexts(results))) die('counts.json would quote the model: nothing written');
  const { leaks } = scrubberOf([]);
  const files = [['counts.json', countsText], ['PLANS_FOR_THE_FOUNDER.md', readableOf(results, inputs, retrieval, rowsById)], ['FLAGGED_CASES.md', flaggedOf(uncovered, results)]];
  if (!existsSync(path.join(dir, 'blind_packet.md'))) {
    const blind = blindOf(results, inputs, retrieval, rowsById);
    files.push(['blind_packet.md', blind.packet], ['unblinding_map.json', `${JSON.stringify(blind.map, null, 1)}\n`]);
  } else console.log('blind_packet.md exists: the shuffle is not redrawn');
  for (const [name, text] of files) {
    if (leaks(text).shaped > 0) die(`${name} carries an account-shaped token: nothing written`);
    writeFileSync(path.join(dir, name), text);
  }
  console.log(`${files.map(([n]) => n).join(', ')} → ${dir}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
