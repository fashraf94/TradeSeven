// scripts/experiments/base-cards-ten-session-replay/render.mjs
//
// The two base cards followed for ten sessions — THE TWO OUTPUTS (prompt §7, §8). PURE: counts in, Markdown out.
//   renderReportTables   the committed report's tables. Counts and our own words only: it is handed the counts and
//                        never a trade, so no stock, holding, account id or book id can reach it (rule 10).
//   renderFounderFile    the local readable file (git-ignored folder): it may name stocks.

import { GROUPS } from './trades.mjs';
import { ATR_BANDS, TOO_FEW } from './tally.mjs';
import { SIZE_SETTINGS, DEADLINE_SESSIONS } from './follow.mjs';

const f2 = (v) => (typeof v === 'number' && Number.isFinite(v) ? (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(2) : '–');
const pct = (a, b) => (b > 0 ? `${((100 * a) / b).toFixed(1)}%` : '–');
const pp = (v) => (typeof v === 'number' && Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${Math.abs(100 * v).toFixed(2)} pts` : '–');
const usd = (v) => (typeof v === 'number' && Number.isFinite(v) ? `$${v.toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '–');
const avg = (cell, fmt = f2) => (cell.tooFew ? 'too few to tell' : fmt(cell.mean));
const rangeOf = (cell) => (cell.tooFew || !cell.range ? 'too few to tell' : `${f2(cell.range.lo)} to ${f2(cell.range.hi)}`);
const SOURCES = [['stored', 'stored levels'], ['rebuilt', 'rebuilt levels'], ['all', 'together']];
const row = (cells) => `| ${cells.join(' | ')} |`;
const head = (cells) => `${row(cells)}\n${row(cells.map(() => '---'))}`;

function perGroupTable(counts, title, cols, cellsOf, { variant = 'bySource' } = {}) {
  const lines = [`**${title}**`, '', head(['Group', 'Levels', ...cols])];
  for (const g of GROUPS) {
    const src = counts.groups[g.id][variant];
    for (const [k, label] of SOURCES) lines.push(row([g.label, label, ...cellsOf(src[k])]));
  }
  return lines.join('\n');
}

/** The committed report's tables (prompt §5, §6), from the counts alone. */
export function renderReportTables(counts) {
  const out = [];
  const entryCols = ['Plans', 'Not measurable', 'Under 1 to 1 at the close', 'No first-window price', 'Fell out at the first window', 'Trades'];
  out.push('### The plans and the trades', '', head(['Group', 'Levels', ...entryCols]));
  for (const g of GROUPS) {
    const by = counts.groups[g.id].entriesBySource;
    for (const [k, label] of SOURCES) {
      const e = k === 'all' ? counts.groups[g.id].entries : by[k];
      out.push(row([g.label, label, e.plans, e.not_measurable, e.close_not_qualified, e.no_entry_price, e.window_not_qualified, e.trade]));
    }
  }
  out.push('', '**No first-window price, by kind** (never a trade):', '', head(['Group', 'Kind', 'Plans']));
  for (const g of GROUPS) for (const [k, v] of Object.entries(counts.groups[g.id].noEntryPriceWhy).sort()) out.push(row([g.label, k, v]));

  out.push('', '### The trades', '', perGroupTable(counts, 'Followed, finished, still running, not graded',
    ['Followed', 'Finished', 'Still running', 'Of those, closed below S by L (in no average)', 'Not graded', 'Not graded, why', 'Exit price missing (open used)', 'Twin sale price missing (open used: trim / target)'],
    (m) => [m.trades.followed, m.trades.finished, m.trades.running, m.trades.runningStoppedByL, m.trades.notGraded, Object.entries(m.trades.notGradedWhy).map(([k, v]) => `${k} ${v}`).join(', ') || '–', m.trades.exitPriceMissing, `${m.trades.twinExitPriceMissing.trim} / ${m.trades.twinExitPriceMissing.target}`]));

  out.push('', '### How they ended', '', perGroupTable(counts, 'The card, and each twin by its own sale (finished trades)',
    ['Finished', 'By the stop', 'At the deadline', 'Deadline close below S (E7)', 'Trim twin trimmed', 'Target-sale twin sold at target', 'Twin not graded (trim / target)'],
    (m) => [m.trades.finished, m.ended.stop, m.ended.deadline, m.ended.deadlineCloseBelowStop, m.ended.trim.trimmed, m.ended.target.sold, `${m.ended.trim.notGraded} / ${m.ended.target.notGraded}`]));

  out.push('', '### The result per dollar at risk', '', perGroupTable(counts, 'Finished trades',
    ['Finished', 'Share that gained', 'Median', 'Average', '90% range of the average', 'Best', 'Worst'],
    (m) => [m.result.n, pct(m.result.gained, m.result.n), f2(m.result.median), avg(m.result.average), rangeOf(m.result.average), f2(m.result.best), f2(m.result.worst)]));

  out.push('', perGroupTable(counts, 'Beside it: the deadline trades graded at the settlement sale\'s fill (the liquidation session\'s first window, E17) instead of the due close',
    ['Deadline trades', 'With a sale price by L', 'Where the price came from', 'Median', 'Average'],
    (m) => [m.settlementSale.deadlineTrades, m.settlementSale.withSalePrice, Object.entries(m.settlementSale.sources).sort().map(([k, v]) => `${k} ${v}`).join(', ') || '–', f2(m.settlementSale.median), avg(m.settlementSale.average)]));

  out.push('', '### Against the market', '', perGroupTable(counts, 'The trade\'s percent return minus its benchmark\'s, over the same two moments (percentage points)',
    ['vs sector fund: trades', 'median', 'average', 'vs SPY: trades', 'median', 'average', 'No sector fund', 'Without a fund return (no fund, no price or a split)', 'Without a SPY return'],
    (m) => [m.market.vsFund.n, pp(m.market.vsFund.median), avg(m.market.vsFund.average, pp), m.market.vsSpy.n, pp(m.market.vsSpy.median), avg(m.market.vsSpy.average, pp), m.market.noFund, m.market.vsFund.missing, m.market.vsSpy.missing]));

  out.push('', '### Losses against the plan (A5)', '', perGroupTable(counts, 'Trades ended by the stop',
    ['Stopped', 'Median', 'Worst', 'Lost more than the planned risk', 'Share'],
    (m) => [m.losses.stopped, f2(m.losses.median), f2(m.losses.worst), m.losses.beyondPlan, pct(m.losses.beyondPlan, m.losses.stopped)]));

  out.push('', '### On the way', '', perGroupTable(counts, 'Finished trades, closes while held',
    ['Finished', 'Reached halfway (share)', 'Median session of halfway', 'Closed at or above T', 'Touched T in the day', 'Touched without a close', 'Best close, median', 'Worst close, median', 'Best close, highest', 'Worst close, lowest'],
    (m) => [m.onTheWay.n, `${m.onTheWay.halfway} (${pct(m.onTheWay.halfway, m.onTheWay.n)})`, m.onTheWay.halfwayMedianSession ?? '–', `${m.onTheWay.targetClose} (${pct(m.onTheWay.targetClose, m.onTheWay.n)})`, m.onTheWay.targetTouch, m.onTheWay.touchWithoutClose, f2(m.onTheWay.bestCloseMedian), f2(m.onTheWay.worstCloseMedian), f2(m.onTheWay.bestCloseMax), f2(m.onTheWay.worstCloseMin)]));

  out.push('', '### The twins (paper only; neither is the card)', '');
  for (const [id, name] of [['target', 'The target sale'], ['trim', 'The trim']]) {
    out.push(perGroupTable(counts, `${name}, beside the card on the same finished trades`,
      ['Paired trades', id === 'trim' ? 'Trimmed' : 'Sold at target', 'Twin median', 'Card median', 'Twin average', 'Card average', 'Average of (twin − card)'],
      (m) => { const t = m.twins[id]; return [t.n, t.acted, f2(t.twin.median), f2(t.card.median), avg(t.twin.average), avg(t.card.average), avg(t.difference)]; }), '');
  }

  out.push('### Size, as arithmetic only (A4) — not built', '');
  for (const s of SIZE_SETTINGS) {
    out.push(perGroupTable(counts, `${s.label}: ${usd(s.riskUsd)} at risk a trade, at most ${usd(s.capUsd)} in one trade, on a ${usd(100_000)} book (not built)`,
      ['Trades sized', 'Sized by the risk', 'Sized by the cap', 'Zero shares', 'Median dollars truly at risk'],
      (m) => { const z = m.size[s.id]; return [z.n, z.byRisk, z.byCap, z.zeroShares, usd(z.medianUsdAtRisk)]; }), '');
  }

  out.push('### One trade per stock', '', perGroupTable(counts, 'The same counts when a stock already held by that group is not entered again until it is sold',
    ['Followed', 'Finished', 'Still running', 'Of those, closed below S by L', 'Not graded', 'By the stop', 'At the deadline', 'Share that gained', 'Median', 'Average', '90% range', 'Stopped, lost more than planned', 'Trim twin average', 'Target twin average'],
    (m) => [m.trades.followed, m.trades.finished, m.trades.running, m.trades.runningStoppedByL, m.trades.notGraded, m.ended.stop, m.ended.deadline, pct(m.result.gained, m.result.n), f2(m.result.median), avg(m.result.average), rangeOf(m.result.average), `${m.losses.beyondPlan} of ${m.losses.stopped}`, avg(m.twins.trim.twin.average), avg(m.twins.target.twin.average)],
    { variant: 'onePerStock' }));

  // A1
  out.push('', '### A1. The ranking\'s cost', '');
  out.push(head(['Card', 'Levels', 'All names passing the gates: at least 1 to 1 at the close', 'The watchlist: the same', 'Nights with more than five passing', 'Top five: at least 1 to 1', 'Left off: at least 1 to 1', 'Top five trades: finished, median, average', 'Left-off trades: finished, median, average']));
  for (const g of GROUPS.filter((x) => counts.rankingCost[x.id])) {
    for (const [k, label] of SOURCES) {
      const a = counts.rankingCost[g.id][k];
      const rr = (r) => `${r.n}, ${f2(r.median)}, ${avg(r.average)}`;
      out.push(row([g.label, label, `${a.allPass.atLeast1to1} of ${a.allPass.measurable} (${pct(a.allPass.atLeast1to1, a.allPass.measurable)})`, `${a.watch.atLeast1to1} of ${a.watch.measurable} (${pct(a.watch.atLeast1to1, a.watch.measurable)})`, a.crowdedNights,
        `${a.top.atLeast1to1} of ${a.top.measurable} (${pct(a.top.atLeast1to1, a.top.measurable)})`, `${a.left.atLeast1to1} of ${a.left.measurable} (${pct(a.left.atLeast1to1, a.left.measurable)})`, rr(a.topResult), rr(a.leftResult)]));
    }
  }

  // A2
  out.push('', '### A2. Still above the signal day\'s 20-session average at entry', '', head(['Group', 'Levels', 'Finished', 'Average unknown', 'Above: trades, gained, median, average', 'Not above: trades, gained, median, average']));
  for (const g of GROUPS) {
    for (const [k, label] of SOURCES) {
      const a = counts.groups[g.id].aboveAverage[k];
      const rr = (r) => `${r.n}, ${pct(r.gained, r.n)}, ${f2(r.median)}, ${avg(r.average)}`;
      out.push(row([g.label, label, a.finished, a.unknown, rr(a.above), rr(a.notAbove)]));
    }
  }

  // A3
  out.push('', '### A3. The stop\'s distance in average ranges, (fill − S) ÷ the signal day\'s ATR', '', head(['Group', 'Levels', 'Finished', ...ATR_BANDS.map((b) => `${b.label}: trades, median, average`)]));
  for (const g of GROUPS) {
    for (const [k, label] of SOURCES) {
      const a = counts.groups[g.id].atrBands[k];
      out.push(row([g.label, label, a.finished, ...ATR_BANDS.map((b) => { const r = a.bands[b.id]; return `${r.n}, ${f2(r.median)}, ${avg(r.average)}`; })]));
    }
  }

  // Readings
  out.push('', '### The five readings (stated before the run; stored and rebuilt levels together)', '', head(['Group', '1. Average above zero, range clear of zero', '2. Over 1 in 3 stopped trades lost more than planned', '3. Target-sale twin differs by over 0.10', '4. Trim twin differs by over 0.10', '5. Below-average entries do worse by over 0.20']));
  for (const g of GROUPS) {
    const r = counts.groups[g.id].readings;
    out.push(row([g.card ? g.label : `${g.label} (not a card; for context)`, readingCell(1, r[1]), readingCell(2, r[2]), readingCell(3, r[3]), readingCell(4, r[4]), readingCell(5, r[5])]));
  }
  return `${out.join('\n')}\n`;
}

export function readingCell(k, r) {
  if (r.verdict === 'too few to tell') return k === 5 ? `too few to tell (${r.below} below, ${r.rest} the rest)` : `too few to tell (${r.n})`;
  return `**${r.verdict}**: ${readingDetail(k, r)}`;
}

/** The numbers behind a reading, without its verdict. */
export function readingDetail(k, r) {
  if (r.verdict === 'too few to tell') return k === 5 ? `${r.below} below, ${r.rest} the rest` : `${r.n} trades`;
  if (k === 1) return `average ${f2(r.mean)}, range ${f2(r.range.lo)} to ${f2(r.range.hi)}, ${r.n} trades`;
  if (k === 2) return `${r.beyond} of ${r.n} (${pct(r.beyond, r.n)})`;
  if (k === 3 || k === 4) return `twin ${f2(r.twin)}, card ${f2(r.card)}, gap ${f2(r.gap)}, ${r.n} trades`;
  return `below ${f2(r.meanBelow)} (${r.below}), the rest ${f2(r.meanRest)} (${r.rest}), gap ${f2(r.gap)}`;
}

// ── The founder's readable file ────────────────────────────────────────────────────────────────────────────────────

const money = (v) => (typeof v === 'number' ? `$${v.toFixed(2)}` : '–');
const dayOf = (iso) => (iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '–');

/** Up to twelve finished trades of one card, chosen by position in signal-date order (prompt §7). */
export function examplesOf(items, k = 12) {
  const fin = items.filter((x) => x.trade.status === 'finished').sort((a, b) => (a.plan.night < b.plan.night ? -1 : a.plan.night > b.plan.night ? 1 : (a.plan.symbol < b.plan.symbol ? -1 : 1)));
  if (fin.length <= k) return fin;
  if (k === 1) return [fin[Math.floor((fin.length - 1) / 2)]];
  const picks = [...new Set(Array.from({ length: k }, (_, i) => Math.round((i * (fin.length - 1)) / (k - 1))))];
  return picks.map((i) => fin[i]);
}

/** One trade as a line a person can follow. */
export function tradeLine(x) {
  const t = x.trade;
  const steps = t.path.map((p) => {
    const marks = [];
    if (t.observed.halfway?.n === p.n) marks.push('halfway');
    if (t.observed.target?.n === p.n) marks.push('closed at target');
    else if (t.observed.touch?.n === p.n) marks.push('touched target');
    if (t.exit.kind === 'stop' && t.exit.trigger.n === p.n) marks.push('closed below the stop');
    return `${p.n}: ${money(p.close)}${marks.length ? ` (${marks.join(', ')})` : ''}`;
  }).join('; ');
  const how = t.exit.kind === 'stop'
    ? `sold by the stop at ${t.exit.moment === 'first_window' ? '10:00' : 'the open (no 10:00 price)'} on ${dayOf(t.exit.session)} at ${money(t.exit.price)}`
    : `held to the deadline, valued at the close of ${dayOf(t.exit.session)}, ${money(t.exit.price)}`;
  return `**${x.plan.symbol}** · signal ${dayOf(x.plan.night)} · bought 10:00 ${dayOf(t.entrySession)} at ${money(t.fill)} · stop ${money(t.S)} · target ${money(t.T)} · closes, session by session — ${steps} · ${how} · **result ${f2(t.r)} per dollar at risk**`;
}

function groupPage(g, m, readings) {
  const r = m.result;
  const lines = [`## ${g.label}`, ''];
  lines.push(`- **Trades:** ${m.trades.followed} plans became trades. ${m.trades.finished} finished, ${m.trades.running} are still running, ${m.trades.notGraded} could not be graded.${m.trades.runningStoppedByL ? ` Of the still-running trades, ${m.trades.runningStoppedByL} had already closed below the stop by L; like every still-running trade, they are in no average.` : ''}`);
  if (m.trades.finished > 0) {
    lines.push(`- **How they ended:** ${m.ended.stop} by the stop, ${m.ended.deadline} at the deadline.`);
    lines.push(`- **Share that gained:** ${pct(r.gained, r.n)} (${r.gained} of ${r.n}).`);
    lines.push(`- **Result per dollar at risk:** median ${f2(r.median)}; average ${r.average.tooFew ? `too few to tell (under ${TOO_FEW} finished trades)` : `${f2(r.average.mean)}, plausibly between ${f2(r.average.range.lo)} and ${f2(r.average.range.hi)}`}; best ${f2(r.best)}; worst ${f2(r.worst)}.`);
    lines.push(`- **The two twins, on the same trades:** selling everything at the target: average ${avg(m.twins.target.twin.average)} against the card's ${avg(m.twins.target.card.average)}. Selling half at the halfway mark: average ${avg(m.twins.trim.twin.average)} against ${avg(m.twins.trim.card.average)}.`);
  }
  lines.push(`- **The readings:** ${[1, 2, 3, 4, 5].map((k) => `${k}: ${readings[k].verdict}`).join('; ')}.`);
  return lines.join('\n');
}

const READING_SENTENCES = {
  1: 'The card made money on average, and the plausible range sits wholly above zero.',
  2: 'More than one stopped trade in three lost more than the planned risk.',
  3: 'Selling everything at the target would have changed the average by more than 0.10 per dollar at risk.',
  4: 'Selling half at the halfway mark would have changed the average by more than 0.10 per dollar at risk.',
  5: 'Trades bought below the signal day\'s 20-day average did worse than the rest by more than 0.20 per dollar at risk.',
};

export function renderFounderFile({ counts, itemsByGroup, L }) {
  const out = ['# The two base cards, followed for ten sessions: what the trades did', '', `Local file, not committed. Last completed session (L): ${L}. Every watchlist was rebuilt by the card's own rule; no desk chose or passed.`, ''];
  const all = [...(itemsByGroup.trend || []), ...(itemsByGroup.cash || [])];
  const worked = examplesOf(all, 1)[0] ?? null;
  out.push('## How to read this', '');
  out.push(`A **trade** starts the morning after a night when a stock showed a valid pullback and offered at least as much reward (up to its prior 20-day high, the target T) as risk (down to a stop S just under the pullback's low). It is bought at the 10:00 am price, if the plan still offers at least 1 to 1 then. It is sold the morning after any close below the stop. Otherwise it is valued at the close of the 11th session (the entry day plus the ten the book allows), which is where the book measures an idea's result. Nothing is sold at the halfway mark or the target. They are only noted.`);
  out.push('', 'The **result per dollar at risk** is the gain or loss divided by what the plan put at risk at the fill (fill minus stop). +1.00 means the trade made exactly what it risked. −1.00 means it lost exactly the planned risk. Below −1.00 means a gap took it past the stop.');
  if (worked) out.push('', `**One worked trade.** ${tradeLine(worked)}. Its risk was ${money(worked.trade.riskPerShare)} a share. So the result is (${money(worked.trade.exit.price)} − ${money(worked.trade.fill)}) ÷ ${money(worked.trade.riskPerShare)} = ${f2(worked.trade.r)}.`);
  out.push('', 'The **twins** are paper only: one sells everything the morning after a close at the target; the other sells half the shares the morning after a close at the halfway mark. Neither is the card.', '');
  for (const g of GROUPS) out.push(groupPage(g, counts.groups[g.id].bySource.all, counts.groups[g.id].readings), '');
  for (const g of GROUPS.filter((x) => x.id === 'trend' || x.id === 'cash')) {
    out.push(`## Twelve ${g.label} trades, chosen by position`, '');
    const ex = examplesOf(itemsByGroup[g.id] || []);
    if (ex.length === 0) out.push('No finished trades.');
    for (const x of ex) out.push(`- ${tradeLine(x)}`);
    out.push('');
  }
  out.push('## The five readings', '');
  for (const g of GROUPS.filter((x) => x.card)) {
    out.push(`**${g.label}**`, '');
    for (const k of [1, 2, 3, 4, 5]) {
      const v = counts.groups[g.id].readings[k];
      out.push(`- ${k}. ${READING_SENTENCES[k]} — **${v.verdict}** (${readingDetail(k, v)}).`);
    }
    out.push('');
  }
  out.push(`(The deadline counts ${DEADLINE_SESSIONS} sessions after the entry session, as the book's own clock does.)`, '');
  return out.join('\n');
}
