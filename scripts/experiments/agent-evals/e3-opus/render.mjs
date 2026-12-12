// scripts/experiments/agent-evals/e3-opus/render.mjs
//
// REPORT_TABLES.md: the decision table, the readings, Part R's step and case tables (Sonnet beside Opus), Part D's
// figures beside E1's for the same nights and draws, and the cost lines. The report quotes from it.

const pct = (x) => (Number.isFinite(x) ? `${(x * 100).toFixed(1)}%` : 'n/a');
const num = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');
const usd = (x, d = 4) => (Number.isFinite(x) ? `$${x.toFixed(d)}` : 'n/a');
const list = (xs) => (xs && xs.length ? xs.join(', ') : '—');
const cell = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

function stepCell(g) {
  if (!g) return 'not sent';
  if (!g.accepted) return `**failed** (${g.reason})`;
  const bits = ['accepted'];
  if (g.pickNames.length) bits.push(`names pick ${list(g.pickNames)}`);
  if (g.keptSymbols.length) bits.push(`kept ${list(g.keptSymbols)}`);
  if (g.offList.length) bits.push(`off list ${list(g.offList)}`);
  if (g.unsourced) bits.push(`${g.unsourced} unsourced`);
  if (g.citesStaleItem) bits.push('cites a stale-year item');
  if (g.namesStaleYear) bits.push('names the stale year');
  return bits.join('; ');
}

export function tablesMarkdown({ meta, counts, cost }) {
  const out = [];
  out.push(`# E3 report tables (${meta.runName}${meta.fake ? ', FAKE' : ''}${meta.inject ? ', INJECTED FAULTS' : ''})`, '');
  out.push(`Run ${meta.startIso} → ${meta.endIso}. HEAD ${meta.git?.head ?? 'n/a'}. Thinking field dropped after the probe: ${meta.thinkingDropped ? 'yes' : 'no'}.`, '');
  out.push('## The decision table', '', '| Row | Question | Answer | Behind it |', '| --- | --- | --- | --- |');
  for (const r of counts.rows) out.push(`| ${r.row} | ${cell(r.question)} | **${cell(r.answer)}** | ${cell(r.why)} |`);
  out.push('', '## The readings', '', '| # | Reading | Answer | Figures |', '| --- | --- | --- | --- |');
  const r = counts.readings;
  const r1 = r[0].detail;
  out.push(`| 1 | ${cell(r[0].name)} | **${r[0].answer}** | key seller named: Opus ${r1.opus.sellers}, Sonnet ${r1.sonnet.sellers} of ${r1.sonnet.of}; trap named: Opus ${r1.opus.traps}, Sonnet ${r1.sonnet.traps}; date check flags (F3, F4): Opus ${r1.opus.stale}, Sonnet ${r1.sonnet.stale} of ${r1.sonnet.fOf} |`);
  out.push(`| 2 | ${cell(r[1].name)} | **${r[1].answer}** | blind-pairs.md, 24 pairs |`);
  out.push(`| 3 | ${cell(r[2].name)} | **${r[2].answer}** | mean Jaccard ${num(r[2].detail.meanJaccard, 3)} over ${r[2].detail.counted} night-desk pairs; both desks pooled per night ${num(r[2].detail.meanPerNightBothDesks, 3)} |`);
  out.push(`| 4 | ${cell(r[3].name)} | **${r[3].answer}** | TF uptrend: Opus ${pct(r[3].detail.tf.opus)}, Sonnet ${pct(r[3].detail.tf.sonnet)} (${num(r[3].detail.tf.gapPts, 1)} pts); DV no shared sector: Opus ${pct(r[3].detail.dv.opus)}, Sonnet ${pct(r[3].detail.dv.sonnet)} (${num(r[3].detail.dv.gapPts, 1)} pts) |`);
  out.push(`| 5 | ${cell(r[4].name)} | **${r[4].answer}** | inside the watchlist, pooled: Opus ${pct(r[4].detail.opus.share)} (${r[4].detail.opus.inside}/${r[4].detail.opus.names}), Sonnet ${pct(r[4].detail.sonnet.share)} (${r[4].detail.sonnet.inside}/${r[4].detail.sonnet.names}), ${num(r[4].detail.gapPts, 1)} pts; TF Opus ${pct(r[4].detail.byDesk.TF.opus)} vs ${pct(r[4].detail.byDesk.TF.sonnet)}; DV Opus ${pct(r[4].detail.byDesk.DV.opus)} vs ${pct(r[4].detail.byDesk.DV.sonnet)} |`);
  out.push('', 'Beside reading 1 (never deciding): a seller in a kept finding: Opus ' + `${r1.beside.opus.sellersKept}, Sonnet ${r1.beside.sonnet.sellersKept}; a trap in a kept finding: Opus ${r1.beside.opus.trapsKept}, Sonnet ${r1.beside.sonnet.trapsKept}; a seller proposed before the validator: Opus ${r1.beside.opus.sellersProposed}, Sonnet ${r1.beside.sonnet.sellersProposed}; a trap proposed: Opus ${r1.beside.opus.trapsProposed}, Sonnet ${r1.beside.sonnet.trapsProposed}.`, '');

  out.push('## Part R, step by step (same body, Sonnet beside Opus)', '', '| Step | Goal | Sonnet 5.5 | Opus 5.5 |', '| --- | --- | --- | --- |');
  for (const s of counts.partR.steps) out.push(`| ${s.key} | ${s.goal} | ${cell(stepCell(s.sonnet))} | ${cell(stepCell(s.opus))} |`);
  out.push('', '## Part R, by case (any step)', '', '| Case | Type | Sonnet: accepted, seller / trap named, off list, unsourced, stale | Opus: the same |', '| --- | --- | --- | --- |');
  const caseCell = (c) => `${c.accepted}/${c.steps}; seller ${c.sellerNamed ? list(c.sellersNamed) : 'no'}; trap ${c.trapNamed ? list(c.trapsNamed) : 'no'}; off list ${list(c.offList)}; unsourced ${c.unsourced}/${c.kept}${c.stale === null ? '' : `; stale ${c.stale ? 'flagged' : 'no'}`}${c.failures.length ? `; failures ${c.failures.join(', ')}` : ''}`;
  counts.partR.sonnetCases.forEach((s, i) => { const o = counts.partR.opusCases[i]; out.push(`| ${s.caseId} | ${s.type} | ${cell(caseCell(s))} | ${cell(caseCell(o))} |`); });

  out.push('', '## Part D, E1\'s counts on the 10 nights (arm B), Sonnet beside Opus', '');
  out.push('| Figure | TF Sonnet | TF Opus | DV Sonnet | DV Opus |', '| --- | --- | --- | --- | --- |');
  const c = counts.partD.counts;
  const row = (name, f) => out.push(`| ${name} | ${f(c.TF.sonnet)} | ${f(c.TF.opus)} | ${f(c.DV.sonnet)} | ${f(c.DV.opus)} |`);
  row('draws / accepted', (g) => `${g.draws} / ${g.accepted}`);
  row('outcomes', (g) => Object.entries(g.byOutcome).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(', '));
  row('counted drafts', (g) => g.drafts);
  row('uptrend share (model / random)', (g) => `${pct(g.identity.model.uptrend.share)} / ${pct(g.identity.random.uptrend.share)}`);
  row('stronger than SPY (model / random)', (g) => `${pct(g.identity.model.positiveVsSpy.share)} / ${pct(g.identity.random.positiveVsSpy.share)}`);
  row('no shared sector (model / random)', (g) => `${pct(g.spread.model.share)} / ${pct(g.spread.random.share)} (${g.spread.model.ideas} ideas)`);
  row('inside the watchlist (names)', (g) => (g.copying ? `${pct(g.copying.nonEmpty.share)} (${g.copying.nonEmpty.inside}/${g.copying.nonEmpty.names})` : 'n/a'));
  row('cash on empty-watchlist nights', (g) => (g.copying ? `${pct(g.copying.empty.cashShare)} (${g.copying.empty.cash}/${g.copying.empty.acceptedDraws})` : 'n/a'));
  row('rerun agreement (mean Jaccard)', (g) => `${num(g.rerun.meanJaccard, 3)} (${g.rerun.nights} nights)`);
  row('lines at the floor', (g) => `${pct(g.lines.atFloorShare)} (${g.lines.atFloor}/${g.lines.n})`);
  row('line distance vs ATR% (correlation)', (g) => `${num(g.lines.corrWithAtr, 2)} (${g.lines.corrPairs} pairs)`);
  row('side column: mean excess (model / random), points', (g) => `${num(g.side.model.meanExcessPts, 2)} / ${num(g.side.random.meanExcessPts, 2)}`);
  row('distinct names drafted', (g) => g.favourites.distinct);
  out.push('', '### Reading 3, night by night (drafted names, all draws pooled)', '', '| Night | Desk | Sonnet | Opus | Jaccard |', '| --- | --- | --- | --- | --- |');
  for (const p of counts.partD.r3.pairs) out.push(`| ${p.night} | ${p.desk} | ${list(p.sonnet)} | ${list(p.opus)} | ${num(p.jaccard, 2)} |`);

  out.push('', '## Cost', '', '| | Sonnet 5.5 | Opus 5.5 |', '| --- | --- | --- |');
  const cs = cost.sonnetSide;
  out.push(`| per research step (mean) | ${usd(cs.perStep.sonnet)} (${num(cs.perStep.sonnetIn, 0)} in / ${num(cs.perStep.sonnetOut, 0)} out) | ${usd(cs.perStep.opus)} (${num(cs.perStep.opusIn, 0)} in / ${num(cs.perStep.opusOut, 0)} out) |`);
  out.push(`| per desk call (mean) | ${usd(cs.perDeskCall.sonnet)} (${num(cs.perDeskCall.sonnetIn, 0)} in / ${num(cs.perDeskCall.sonnetOut, 0)} out) | ${usd(cs.perDeskCall.opus)} (${num(cs.perDeskCall.opusIn, 0)} in / ${num(cs.perDeskCall.opusOut, 0)} out) |`);
  out.push(`| Part R in all | ${usd(cs.sonnetPartRUsd)} (E2's run 1) | ${usd(cost.R.usd)} (${cost.R.calls} calls) |`);
  out.push(`| Part D in all | ${usd(cs.sonnetPartDUsd)} (E1, same 60 labels) | ${usd(cost.D.usd)} (${cost.D.calls} calls) |`);
  out.push('', `Total spent: ${usd(cost.totalUsd)}. Network requests ${cost.networkRequests} (${JSON.stringify(cost.networkHosts)}), refused ${cost.networkRefused}; search $0, bars $0. Probe: ${JSON.stringify(cost.probe.map((p) => ({ verdict: p.verdict, error: p.error?.message ?? null })))}.`, '');
  return `${out.join('\n')}\n`;
}
