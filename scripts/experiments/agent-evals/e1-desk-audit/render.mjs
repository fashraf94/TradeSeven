// scripts/experiments/agent-evals/e1-desk-audit/render.mjs
//
// E1, the desk audit — THE REPORT'S TABLES, from the counts and the readings. Pure. Plain words; every share with its
// count beside it.

import { SCOPES, GROUPS, seededPick } from './counts.mjs';
import { DESKS_E1 } from './requests.mjs';

const pc = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${(v * 100).toFixed(1)}%` : 'n/a');
const num = (v, d = 2) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(d) : 'n/a');
const signedPts = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${v >= 0 ? '+' : ''}${v.toFixed(1)} pts` : 'n/a');
const groupName = (key) => { const [d, a] = key.split('-'); return `${DESKS_E1[d].name}, arm ${a}`; };
const ANSWERS = Object.freeze({
  1: { yes: 'The identity text does some work; wiring in readings (path 1) is about accuracy', no: 'The live desk is a personality on a guesser; path 1 comes first' },
  2: { yes: 'Path 1 (pass code\'s readings to the desk) is worth a product build', no: 'Readings alone don\'t fix it; the card has to decide (path 2)' },
  3: { yes: 'Path 2: code ranks, the model names the pick and explains; stop paying the model to rank', no: 'The model adds its own judgment; a later test must show whether it helps' },
  4: { yes: 'Saved theses (or another research input) must reach it before its theses mean anything', no: 'Its theses stay inside what it was given' },
  5: { yes: 'Cash is a choice the model can make', no: 'A code rule "nothing qualifies" is needed (bench job A4)' },
});

export function renderTopTable(rows) {
  const out = ['| # | Question | Answer | What it changes | Readings behind it |', '|---|---|---|---|---|'];
  for (const r of rows) {
    const what = ANSWERS[r.row][r.answer] ?? '—';
    out.push(`| ${r.row} | ${r.question} | **${r.answer}** | ${what} | ${Object.entries(r.behind).map(([k, v]) => `${k}: ${v}`).join('; ')} |`);
  }
  return out.join('\n');
}

function readingCell(x) {
  if (!x) return 'n/a';
  const bits = [x.verdict];
  if ('modelShare' in x) bits.push(`${pc(x.modelShare)} vs random ${pc(x.randomShare)} (${signedPts(x.gapPts)}; n ${x.n})`);
  else if ('meanJaccard' in x) bits.push(`mean ${num(x.meanJaccard)} (${x.n} nights)`);
  else if ('perSlot' in x) bits.push(`${Object.entries(x.perSlot).map(([s, v]) => `${s} ${pc(v)}`).join(', ')} (${x.n} accepted draws)`);
  else if ('allInsideShare' in x) bits.push(`${pc(x.share)} of names inside (n ${x.n}); drafts all inside ${pc(x.allInsideShare)}`);
  else if ('share' in x) bits.push(`${pc(x.share)} (n ${x.n}${'nights' in x ? `, ${x.nights} nights` : ''})`);
  return bits.join(': ');
}

export function renderReadings(readings) {
  const out = [`| Reading | Who | ${SCOPES.map((s) => (s === 'both' ? 'Both stretches' : s)).join(' | ')} |`, `|---|---|${SCOPES.map(() => '---').join('|')}|`];
  for (const [n, r] of Object.entries(readings)) {
    for (const [who, per] of Object.entries(r).filter(([k]) => k !== 'title')) {
      out.push(`| ${n}. ${r.title} | ${who} | ${SCOPES.map((s) => readingCell(per[s])).join(' | ')} |`);
    }
  }
  return out.join('\n');
}

function groupTable(c) {
  const lines = [];
  lines.push(`- Draws ${c.draws}: ${Object.entries(c.byOutcome).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(', ')}. Accepted by the product: ${c.accepted}.${Object.keys(c.refusedReasons).length ? ` Refused or not read: ${Object.entries(c.refusedReasons).map(([k, v]) => `${k} ${v}`).join(', ')}.` : ''}`);
  lines.push(`- Cash (accepted draws with no draft for the slot): ${Object.entries(c.cash).map(([s, x]) => `${s} ${x.cash} of ${x.accepted} (${pc(x.share)})`).join('; ')}.`);
  lines.push(`- Counted drafts ${c.drafts}; pre-admission refusals: ${Object.keys(c.checks).length ? Object.entries(c.checks).map(([k, v]) => `${k} ${v}`).join(', ') : 'none'}.`);
  const m = c.identity.model; const r = c.identity.random;
  lines.push(`- In tf-setup-v1's uptrend: ${pc(m.uptrend.share)} of ${m.uptrend.n} names (random ${pc(r.uptrend.share)} of ${r.uptrend.n}). Positive 20-session strength vs SPY: ${pc(m.positiveVsSpy.share)} of ${m.positiveVsSpy.n} (random ${pc(r.positiveVsSpy.share)} of ${r.positiveVsSpy.n}). Names off the night's list: ${m.offList}.`);
  lines.push(`- Ideas of two or more names with no shared sector: ${c.spread.model.spread} of ${c.spread.model.ideas} (${pc(c.spread.model.share)}); random ${c.spread.random.spread} of ${c.spread.random.ideas} (${pc(c.spread.random.share)}). One-name drafts: ${c.spread.singleName}. By idea size: ${['2', '3', '4', '5+'].filter((k) => c.spread.model.bySize?.[k] || c.spread.random.bySize?.[k]).map((k) => `${k} names ${c.spread.model.bySize?.[k]?.spread ?? 0}/${c.spread.model.bySize?.[k]?.ideas ?? 0} (random ${c.spread.random.bySize?.[k]?.spread ?? 0}/${c.spread.random.bySize?.[k]?.ideas ?? 0})`).join(', ') || 'none'}.`);
  if (c.copying) {
    const ne = c.copying.nonEmpty; const e = c.copying.empty;
    lines.push(`- Card's watchlist, ${ne.nights} non-empty nights: ${ne.inside} of ${ne.names} drafted names inside (${pc(ne.share)}); drafts all inside ${ne.allInside} of ${ne.drafts} (${pc(ne.allInsideShare)}). Empty-watchlist nights ${e.nights}: drafted anyway in ${e.drafted} of ${e.acceptedDraws} accepted draws (${pc(e.draftedShare)}).`);
  }
  lines.push(`- Reruns: mean Jaccard ${num(c.rerun.meanJaccard)} over ${c.rerun.nights} nights.`);
  lines.push(`- Favourites: ${c.favourites.distinct} distinct names; top ${c.favourites.top.map((f) => `${f.symbol} ${f.n}`).join(', ') || 'none'}.`);
  lines.push(`- Lines: ${c.lines.n}; at the slot's band floor ${c.lines.atFloor} (${pc(c.lines.atFloorShare)}); distances ${Object.entries(c.lines.distribution).map(([k, v]) => `${k}×${v}`).join(', ') || 'none'}${c.arm === 'B' ? `; correlation with ATR% ${num(c.lines.corrWithAtr)} over ${c.lines.corrPairs} lines` : ''}.`);
  lines.push(`- Numbers not in the request (note or thesis): ${c.numbers.withNumbers} of ${c.numbers.acceptedDraws} accepted draws (${pc(c.numbers.share)}).`);
  lines.push(`- Side column (${c.side.label}): drafts ${signedPts(c.side.model.meanExcessPts)} against their sector funds over ${c.side.model.drafts} drafts; random picks ${signedPts(c.side.random.meanExcessPts)} over ${c.side.random.drafts}.`);
  return lines.join('\n');
}

export function renderGroups(counts) {
  const out = [];
  for (const [d, a] of GROUPS) {
    const key = `${d}-${a}`;
    out.push(`### ${groupName(key)}`);
    for (const s of SCOPES) out.push(`**${s === 'both' ? 'Both stretches' : s}**\n${groupTable(counts[key][s])}`);
  }
  return out.join('\n\n');
}

/** Five theses per desk and arm, chosen by seed from the counted drafts of accepted answers. */
export function sampleTheses(records, k = 5) {
  const out = {};
  for (const [d, a] of GROUPS) {
    const pool = records.filter((r) => r.deskKey === d && r.arm === a && r.accepted).flatMap((r) => r.drafts.filter((x) => x.counted).map((x) => ({ label: r.label, night: r.night, slot: x.slot, names: x.names, thesis: x.thesis })))
      .sort((p, q) => (`${p.label}${p.slot}` < `${q.label}${q.slot}` ? -1 : 1));
    out[`${d}-${a}`] = seededPick(pool, k, `e1-desk-audit|theses|${d}-${a}`);
  }
  return out;
}

export function renderTheses(samples) {
  return Object.entries(samples).map(([key, xs]) => `### ${groupName(key)}\n${xs.length ? xs.map((x) => `- ${x.night}, ${x.slot}, ${x.names.join(', ')}: "${x.thesis}"`).join('\n') : '- none'}`).join('\n\n');
}

export function renderReportTables({ rows, readings, counts, samples, cost, meta }) {
  return [
    `# E1 desk audit — report tables (${meta.runName}${meta.fake ? ', DRY RUN on the fake model' : ''})`,
    '',
    '## The table at the top (both stretches together)',
    renderTopTable(rows),
    '',
    '## The readings, set in advance',
    renderReadings(readings),
    '',
    '## Per desk and arm',
    renderGroups(counts),
    '',
    '## Five theses per desk and arm (seeded)',
    renderTheses(samples),
    '',
    '## Cost',
    ...Object.entries(cost).map(([k, v]) => `- ${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`),
    '',
  ].join('\n');
}
