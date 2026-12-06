// scripts/experiments/base-cards-v0-2-candidates/render.mjs
//
// Two v0.2 candidates for the base cards, tested on an earlier stretch — THE TWO OUTPUTS (prompt §7, §8). PURE.
//   renderReportTables   the committed report's tables. It is handed the counts and never a trade, so no stock can
//                        reach it; the run also scans its text for every stock symbol before writing it.
//   renderFounderFile    the local readable file (git-ignored folder): twelve baseline trades per card chosen by
//                        position, as the replay's was. It may name stocks.

import { TOO_FEW, ATR_BANDS } from '../base-cards-ten-session-replay/tally.mjs';
import { examplesOf, tradeLine } from '../base-cards-ten-session-replay/render.mjs';
import { GROUPS } from './counting.mjs';
import { RUNS, SIDE } from './entry.mjs';
import { HOLD_CLASSES } from './calendar.mjs';

const sign = (v) => (v >= 0 ? '+' : '−');
const f2 = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${sign(v)}${Math.abs(v).toFixed(2)}` : '–');
const pts = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${sign(v)}${Math.abs(100 * v).toFixed(2)} pts` : '–');
const pcs = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${sign(v)}${Math.abs(100 * v).toFixed(2)}%` : '–');
const share = (a, b) => (b > 0 ? `${((100 * a) / b).toFixed(1)}%` : '–');
const avg = (cell, fmt) => (cell.tooFew ? 'too few to tell' : fmt(cell.mean));
const rng = (cell, fmt) => (cell.tooFew || !cell.range ? 'too few to tell' : `${fmt(cell.range.lo)} to ${fmt(cell.range.hi)}`);
const row = (cells) => `| ${cells.join(' | ')} |`;
const head = (cells) => `${row(cells)}\n${row(cells.map(() => '---'))}`;
const RUN_SETS = [['baseline', 'Baseline, v0.1'], ['F', 'F, the stop floor'], ['A', 'A, the average check']];
const HOLD_LABELS = { inside: 'results inside the hold', outside: 'no results inside the hold', timing_unknown: 'timing unknown', calendar_unknown: 'calendar unknown' };
const why = (o) => Object.entries(o).sort().map(([k, v]) => `${k} ${v}`).join(', ') || '–';
const beyondCell = (m) => (m.stopped.n ? `${m.stopped.beyond} of ${m.stopped.n} (${share(m.stopped.beyond, m.stopped.n)})` : '0 of 0');

/** §1: one table per group, three columns. */
function plainTable(counts) {
  const out = [head(['Group', 'Measure', 'Baseline, v0.1', 'F, the stop floor', 'A, the average check'])];
  for (const g of GROUPS) {
    const r = counts.groups[g.id].runs;
    const base = r.baseline.finished;
    out.push(row([g.label, 'Finished trades', base, r.F.finished, r.A.finished]));
    out.push(row(['', 'Share of baseline\'s trades kept', '–', share(r.F.finished, base), share(r.A.finished, base)]));
    out.push(row(['', 'Average against the sector fund', avg(r.baseline.vsFund.average, pts), avg(r.F.vsFund.average, pts), avg(r.A.vsFund.average, pts)]));
    out.push(row(['', 'Stopped trades that lost more than 1.5 times the planned risk', beyondCell(r.baseline), beyondCell(r.F), beyondCell(r.A)]));
  }
  return out.join('\n');
}

export function readingCell(k, r) {
  if (k === 7 || k === 8) return `**${r.verdict}** (F ${r.F.verdict}, A ${r.A.verdict})`;
  return `**${r.verdict}**`;
}

/** The exact values behind a verdict (the tables show two decimals). */
export function readingDetail(k, r) {
  if (k === 1) return r.verdict === 'too few to tell' ? `${r.n} values` : `average ${pts(r.mean)} over ${r.n} trades (exact ${(100 * r.mean).toFixed(4)} pts)`;
  if ([2, 3, 5, 6].includes(k)) {
    const other = [3, 6].includes(k) ? 'skipped' : 'baseline';
    return r.verdict === 'too few to tell' ? `${r.nKept} kept, ${r.nBase} ${other}` : `kept ${pts(r.kept)} (${r.nKept}) against ${other} ${pts(r.base)} (${r.nBase}): gap ${pts(r.gap)} (exact ${(100 * r.gap).toFixed(4)} pts)`;
  }
  if (k === 4) return r.verdict === 'too few to tell' ? `${r.nKept} stopped under F, ${r.nBase} under baseline` : `baseline ${r.beyondBase} of ${r.nBase} (${share(r.beyondBase, r.nBase)}), F ${r.beyondKept} of ${r.nKept} (${share(r.beyondKept, r.nKept)}): ${((r.shareBase - r.shareKept) * 100).toFixed(2)} points lower under F`;
  if (k === 7) return ['F', 'A'].map((c) => `${c}: ${r[c].verdict === 'too few to tell' ? `${r[c].nBase} baseline trades` : `${r[c].nKept} of ${r[c].nBase} kept (${share(r[c].nKept, r[c].nBase)})`}`).join('; ');
  if (k === 8) return ['F', 'A'].map((c) => `${c}: ${r[c].verdict === 'too few to tell' ? `counts ${r[c].all.nKept}/${r[c].all.nBase} with every trade, ${r[c].onePerStock.nKept}/${r[c].onePerStock.nBase} one per stock` : `gap ${pts(r[c].gapAll)} with every trade, ${pts(r[c].gapOnePerStock)} one per stock`}`).join('; ');
  return '';
}

/** The tables shared by "every trade" and "one trade per stock". */
function setTables(counts, variant) {
  const out = [];
  const each = (cols, cells, sets = RUN_SETS) => {
    const lines = [head(['Group', 'Run', ...cols])];
    for (const g of GROUPS) for (const [k, label] of sets) lines.push(row([g.label, label, ...cells(counts.groups[g.id][variant][k], counts.groups[g.id][variant], k)]));
    return lines.join('\n');
  };
  out.push('**The trades**', '', each(['Followed', 'Finished', 'Not graded (why)', 'By the stop', 'At the deadline', 'Exit at the open (no 10:00 price)', 'Baseline trades skipped (share)'],
    (m, all, k) => [m.followed, m.finished, `${m.notGraded} (${why(m.notGradedWhy)})`, m.byStop, m.atDeadline, m.exitOpenUsed,
      k === 'baseline' ? '–' : `${all[`skipped${k}`].finished} (${share(all[`skipped${k}`].finished, all.baseline.finished)})`]));
  out.push('', '**Percent return** (raw prices, before cost)', '', each(['Finished', 'Median', 'Average', '90% range of the average'],
    (m) => [m.pct.n, pcs(m.pct.median), avg(m.pct.average, pcs), rng(m.pct.average, pcs)]));
  out.push('', '**Against the sector fund** (the trade\'s percent return minus its fund\'s over the same two moments; the headline)', '', each(['With a fund return', 'Without one', 'Median', 'Average', '90% range of the average'],
    (m) => [m.vsFund.n, m.vsFund.missing, pts(m.vsFund.median), avg(m.vsFund.average, pts), rng(m.vsFund.average, pts)]));
  out.push('', '**Per dollar at risk** (shown, not the headline)', '', each(['Finished', 'Share that gained', 'Median', 'Average', '90% range of the average', 'Best', 'Worst'],
    (m) => [m.perRisk.n, share(m.perRisk.gained, m.perRisk.n), f2(m.perRisk.median), avg(m.perRisk.average, f2), rng(m.perRisk.average, f2), f2(m.perRisk.best), f2(m.perRisk.worst)]));
  out.push('', '**Stopped trades**', '', each(['Stopped', 'Realized loss ÷ planned risk, median (positive is a loss)', 'Lost more than 1.5 times the planned risk'],
    (m) => [m.stopped.n, f2(m.stopped.medianLoss), beyondCell(m)]));
  const ks = ['F', 'A'].map((c) => [c, c === 'F' ? 'F, the stop floor' : 'A, the average check']);
  const kvs = [head(['Group', 'Candidate', 'Kept / skipped finished', 'Against the fund: kept average', 'Skipped average', 'Kept median', 'Skipped median', 'Percent return: kept average', 'Skipped average', 'Per dollar at risk: kept average', 'Skipped average', 'Stopped beyond 1.5×: kept', 'Skipped'])];
  for (const g of GROUPS) {
    const v = counts.groups[g.id][variant];
    for (const [c, label] of ks) {
      const k = v[c]; const s = v[`skipped${c}`];
      kvs.push(row([g.label, label, `${k.finished} / ${s.finished}`, avg(k.vsFund.average, pts), avg(s.vsFund.average, pts), pts(k.vsFund.median), pts(s.vsFund.median), avg(k.pct.average, pcs), avg(s.pct.average, pcs), avg(k.perRisk.average, f2), avg(s.perRisk.average, f2), beyondCell(k), beyondCell(s)]));
    }
  }
  out.push('', '**Kept against skipped** (a skipped trade is the baseline\'s own trade, followed on paper)', '', kvs.join('\n'));
  return out.join('\n');
}

/** The committed report's tables, from the counts alone. */
export function renderReportTables(counts) {
  const out = [];
  out.push('### In plain terms', '', plainTable(counts));
  out.push('', '### The eight readings', '', head(['Group', ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => String(k))]));
  for (const g of GROUPS) out.push(row([g.label, ...[1, 2, 3, 4, 5, 6, 7, 8].map((k) => readingCell(k, counts.groups[g.id].readings[k]))]));
  out.push('', head(['Group', 'Candidate F, the stop floor', 'Candidate A, the average check']));
  for (const g of GROUPS) out.push(row([g.label, `**${counts.groups[g.id].supported.F}**`, `**${counts.groups[g.id].supported.A}**`]));
  out.push('', 'Supported needs a candidate\'s helps and skips readings true and reading 7 true (both candidates keep half), as §5 reads. With each candidate\'s own part of reading 7 in its place, the verdicts would be:', '', head(['Group', 'F, own part of reading 7', 'A, own part of reading 7', 'Same as above']));
  for (const g of GROUPS) { const c = counts.groups[g.id]; out.push(row([g.label, c.supportedOwnCost.F, c.supportedOwnCost.A, c.supportedOwnCost.F === c.supported.F && c.supportedOwnCost.A === c.supported.A ? 'yes' : '**no**'])); }
  out.push('', '**Exact values behind the verdicts**', '');
  for (const g of GROUPS) {
    out.push(`- **${g.label}**`);
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) out.push(`  - ${k}. ${counts.groups[g.id].readings[k].verdict}: ${readingDetail(k, counts.groups[g.id].readings[k])}`);
  }

  out.push('', '### The plans and the trades', '', head(['Group', 'Plans', 'Not measurable', 'Under 1 to 1 at the close', 'No 10:00 price', 'Fell out at 10:00', 'Baseline trades', 'F would skip at 10:00', 'A would skip at 10:00']));
  for (const g of GROUPS) {
    const e = counts.groups[g.id].entries;
    out.push(row([g.label, e.plans, e.not_measurable, e.close_not_qualified, e.no_entry_price, e.window_not_qualified, e.trade, e.skippedF, e.skippedA]));
  }
  out.push('', '**No 10:00 price, by kind** (never a trade):', '', head(['Group', 'Kind', 'Plans']));
  for (const g of GROUPS) for (const [k, v] of Object.entries(counts.groups[g.id].noEntryPriceWhy).sort()) out.push(row([g.label, k, v]));

  out.push('', '### Every trade', '', setTables(counts, 'runs'));
  out.push('', '### One trade per stock', '', 'Each run\'s own trades under the replay\'s rule: a stock a group already holds is not bought again until it is sold. Under the rule, "skipped" is the baseline\'s one-per-stock trades that the candidate\'s test fails, so a candidate\'s kept and skipped trades need not add up to the baseline\'s: a kept trade can be one the baseline\'s rule blocked.', '', setTables(counts, 'onePerStock'));

  out.push('', '### The stop\'s distance in signal-day average ranges (baseline only)', '', head(['Group', 'Finished', ...ATR_BANDS.map((b) => `${b.label}: trades, median, average per dollar at risk`), ...ATR_BANDS.map((b) => `${b.label}: average against the fund`)]));
  for (const g of GROUPS) {
    const b = counts.groups[g.id].bands;
    out.push(row([g.label, b.finished, ...ATR_BANDS.map((x) => { const r = b.bands[x.id].perRisk; return `${r.n}, ${f2(r.median)}, ${avg(r.average, f2)}`; }), ...ATR_BANDS.map((x) => avg(b.bands[x.id].vsFund.average, pts))]));
  }

  out.push('', '### Results inside the hold (baseline only; recorded, not a gate)', '', head(['Group', 'Finished', ...HOLD_CLASSES.map((c) => `${HOLD_LABELS[c]}: trades, gained, median and average against the fund`), 'Session the first report inside was made on (trades)']));
  for (const g of GROUPS) {
    const h = counts.groups[g.id].hold;
    out.push(row([g.label, h.finished, ...HOLD_CLASSES.map((c) => { const x = h.classes[c]; return `${x.n}, ${share(x.gained, x.n)}, ${pts(x.vsFund.median)}, ${avg(x.vsFund.average, pts)}`; }),
      Object.entries(h.insideSessions).sort((a, b) => Number(a[0]) - Number(b[0])).map(([s, n]) => `${s}: ${n}`).join(', ') || '–']));
  }

  out.push('', `### Side table: ${SIDE.label}`, '', head(['Group', 'Finished', 'Share of baseline kept', 'Against the fund: median, average, range', 'Percent return: average', 'Per dollar at risk: average', 'Stopped beyond 1.5×']));
  for (const g of GROUPS) {
    const m = counts.groups[g.id].runs.FA;
    const base = counts.groups[g.id].runs.baseline.finished;
    out.push(row([g.label, m.finished, share(m.finished, base), `${pts(m.vsFund.median)}, ${avg(m.vsFund.average, pts)}, ${rng(m.vsFund.average, pts)}`, avg(m.pct.average, pcs), avg(m.perRisk.average, f2), beyondCell(m)]));
  }
  return `${out.join('\n')}\n`;
}

// ── The founder's readable file ──────────────────────────────────────────────────────────────────────────────────────

const READING_SENTENCES = {
  1: 'The card as written (v0.1) lagged its sector fund on average on this stretch too.',
  2: 'F\'s trades beat the card\'s, against the sector fund, by at least 0.25 points on average.',
  3: 'The trades F skipped did worse than the ones it kept, by at least 0.25 points against the sector fund.',
  4: 'Among trades sold by the stop, the share that lost more than 1.5 times the planned risk is at least 10 points lower under F.',
  5: 'A\'s trades beat the card\'s, against the sector fund, by at least 0.25 points on average.',
  6: 'The trades A skipped did worse than the ones it kept, by at least 0.25 points against the sector fund.',
  7: 'Each candidate keeps at least half of the card\'s trades.',
  8: 'Readings 2 and 5 point the same way when a stock is bought only once at a time.',
};

function candidateLine(x) {
  const e = x.extra.entry;
  const vs = typeof x.extra.fundReturn === 'number' ? pts(x.trade.exit.price / x.trade.fill - 1 - x.extra.fundReturn) : 'no fund return';
  const hold = x.extra.hold?.cls === 'inside' ? `results inside the hold (reported on session ${x.extra.hold.session}, in the price from session ${x.extra.hold.reached}'s open)` : (HOLD_LABELS[x.extra.hold?.cls] ?? '–');
  return `F ${e.F ? 'keeps it' : 'skips it'}; A ${e.A ? 'keeps it' : 'skips it'} · against the sector fund ${vs} · ${hold}`;
}

export function renderFounderFile({ counts, itemsByGroup, stretch }) {
  const out = ['# Two v0.2 candidates for the base cards, on an earlier stretch', '', `Local file, not committed. Nights ${stretch.first} to ${stretch.lastNight} (${stretch.named}); no price dated ${stretch.bound} or later was read.`, ''];
  out.push('## How to read this', '');
  out.push('Each **trade** is the card as written (v0.1): a valid pullback whose plan offered at least 1 to 1 at the signal close and again at 10:00 the next morning, bought at the 10:00 price, sold the morning after any close below the stop, else valued at the close of the 11th session. Nothing else changes between the three runs; only the entry test does.');
  out.push('', '- **F, the stop floor**, also needs the 10:00 price at least half a signal-day average range above the stop.');
  out.push('- **A, the average check**, also needs the 10:00 price above the signal day\'s 20-day average.');
  out.push('', 'A trade a candidate skips is still followed on paper, so the report can say what the skipped trades did. The headline is the trade\'s percent return minus its sector fund\'s over the same two moments, in percentage points. All results are before cost.', '');
  for (const g of GROUPS) {
    const r = counts.groups[g.id].runs;
    out.push(`## ${g.label}`, '');
    for (const [k, label] of RUN_SETS) {
      const m = r[k];
      out.push(`- **${label}:** ${m.finished} finished trades${k === 'baseline' ? '' : ` (${share(m.finished, r.baseline.finished)} of the card's)`}; against the sector fund ${avg(m.vsFund.average, pts)} on average (median ${pts(m.vsFund.median)}); ${beyondCell(m)} stopped trades lost more than 1.5 times the planned risk.`);
    }
    out.push(`- **Verdicts:** F ${counts.groups[g.id].supported.F}; A ${counts.groups[g.id].supported.A}.`, '');
  }
  for (const g of GROUPS.filter((x) => x.card)) {
    out.push(`## Twelve ${g.label} trades, chosen by position (the card as written)`, '');
    const ex = examplesOf(itemsByGroup[g.id] || []);
    if (ex.length === 0) out.push('No finished trades.');
    for (const x of ex) out.push(`- ${tradeLine(x)} · ${candidateLine(x)}`);
    out.push('');
  }
  out.push('## The eight readings', '');
  for (const g of GROUPS) {
    out.push(`**${g.label}**`, '');
    for (const k of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const v = counts.groups[g.id].readings[k];
      out.push(`- ${k}. ${READING_SENTENCES[k]} — **${v.verdict}** (${readingDetail(k, v)}).`);
    }
    out.push('');
  }
  out.push(`(An average over fewer than ${TOO_FEW} trades reads "too few to tell". The runs: ${RUNS.map((r) => r.label).join('; ')}.)`, '');
  return out.join('\n');
}
