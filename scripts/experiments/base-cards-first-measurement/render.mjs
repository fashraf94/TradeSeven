// scripts/experiments/base-cards-first-measurement/render.mjs
//
// The two base cards, first measurement — THE TWO OUTPUTS (prompt §8, §9). PURE: data in, Markdown out.
//   renderReportTables   counts only, for the committed report: no stock, holding, uid or book id
//   renderFounderFile    the local readable file: it may name stocks and a real book's holdings (rule 11)

const pct = (part, whole) => (whole > 0 ? `${((part / whole) * 100).toFixed(1)}%` : '—');
const of = (part, whole) => `${part} of ${whole}${whole > 0 ? ` (${pct(part, whole)})` : ''}`;
const num = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '—');
const money = (v) => (Number.isFinite(v) ? `$${v.toFixed(2)}` : '—');
const share = (v) => (Number.isFinite(v) ? `${(v * 100).toFixed(2)}%` : '—');
const row = (cells) => `| ${cells.join(' | ')} |`;
const table = (head, rows) => [row(head), row(head.map(() => '---')), ...rows.map(row)].join('\n');
const kv = (o) => Object.entries(o || {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `${k} ${v}`).join('; ') || 'none';

export const VIEWS = Object.freeze([
  { key: 'trend', name: 'Trend Follower', gates: { market: 'stock/SPY 20-session change > 0', sector: 'stock/sector-fund 20-session change > 0', trend: 'stock/SPY 10-session trend rising' } },
  { key: 'cash', name: 'Diversifier · B. all-cash start', gates: { sector: 'stock/sector-fund 20-session change > 0', overlap: 'weighted positive overlap < 0.75' } },
  { key: 'books', name: 'Diversifier · A. real book-nights', gates: { sector: 'stock/sector-fund 20-session change > 0', overlap: 'weighted positive overlap < 0.75' } },
]);

function funnelRows(label, c) {
  const f = c.funnel;
  return [label, f.units, f.list, f.valid, f.usable, f.pass, f.watchlist];
}

function planRows(label, p) {
  return [
    label, p.names, p.measurable, p.levels.prior_high_reached || 0,
    Object.entries(p.levels).filter(([k]) => k.startsWith('unavailable')).reduce((s, [, v]) => s + v, 0),
    of(p.closeQualifies, p.measurable), of(p.fwStill, p.fwUsable),
    p.firstWindow.no_price || 0, p.firstWindow.not_fetched || 0, p.firstWindow.fetch_failed || 0, p.firstWindow.basis_changed || 0, p.firstWindow.basis_unknown || 0, of(p.openStill, p.openUsable),
    p.open.no_price || 0, (p.open.basis_changed || 0) + (p.open.basis_unknown || 0),
  ];
}

const INPUT_WORDS = { stored: 'Stored record, captured on time', stored_late: 'Stored record, captured late', stored_capture_time_unknown: 'Stored record, capture time unknown', rebuilt: 'Rebuilt today', unlabelled: 'Unlabelled' };
function byInputRows(byInput) {
  return ['stored', 'stored_late', 'stored_capture_time_unknown', 'rebuilt', 'unlabelled'].filter((k) => byInput?.[k]).map((k) => {
    const b = byInput[k];
    return [INPUT_WORDS[k], b.valid, b.pass, b.watchlist, of(b.watchCloseQualifies, b.watchMeasurable), of(b.watchFwStill, b.watchFwUsable), of(b.allCloseQualifies, b.allMeasurable)];
  });
}

/** The report's tables, counts only. */
export function renderReportTables(counts) {
  const out = [];
  const m = counts.meta;
  out.push('### Inputs', '', table(['Item', 'Value'], [
    ['L (last completed session)', m.L],
    ['Nights', `${m.nights.count}: ${m.nights.first} → ${m.nights.last}`],
    ["Today's candidate list", `${m.todaysList} names`],
    ['Nights on a stored list (a drafting close)', m.storedListNights],
    ['Nights by setup input', kv(m.setupSources)],
    ['Stored setup records', m.setupCounts ? `read ${m.setupCounts.read}; kept ${m.setupCounts.kept}; other rule set ${m.setupCounts.otherRuleSet}; outside the nights ${m.setupCounts.outsideWindow}; outside the list ${m.setupCounts.outsideList}` : '—'],
    ['Live books', m.books.map((b) => `${b.label} (${b.archetype}; ${b.nightsInWindow} nights in the window; ${b.fills} fills)`).join('; ') || 'none'],
    ['Daily requests', `${m.daily.made ?? 0} made of ${m.daily.planned} planned (cap 160); failed ${m.daily.failed?.length ?? 0}`],
    ['5-minute requests', `${m.intraday.made ?? 0} made of ${m.intraday.planned} planned (cap 150); failed ${m.intraday.failed?.length ?? 0}; ${m.intraday.watchlistSymbols} watchlist symbols`],
  ]), '');

  for (const v of VIEWS) {
    const c = counts[v.key];
    const all = c.all;
    out.push(`### ${v.name}`, '');
    const parts = v.key === 'books'
      ? [['All book-nights', all], ['Invested book-nights', c.investedOnly], ...Object.entries(c.perBook).map(([k, x]) => [k, x])]
      : [['Rebuilt nights', c.rebuilt], ['Stored or mixed nights', c.storedOrMixed], ['All nights', all]];
    out.push('**The funnel**', '', table(['Units', 'Count', 'Stocks on the list', 'Valid pullbacks', 'Usable identity readings', 'Passing every gate', 'On the watchlist'], parts.map(([l, x]) => funnelRows(l, x))), '');
    out.push('**Each gate** (of all valid pullbacks; unknown readings beside, never inside)', '', table(['Gate', 'Removes alone', 'Unknown alone', 'Removes in the card\'s order', 'Unknown in order'], all.gates.map((g) => [v.gates[g.id], of(g.aloneFails, all.funnel.valid), g.aloneUnknown, g.inOrderFails, g.inOrderUnknown])), '');
    out.push('**The close and the first window** (first window = the reconstructed 10:00 price)', '', table(
      ['Names', 'Count', 'Measurable', 'Prior high reached', 'Unavailable', 'Close ≥ 1 to 1 (of measurable)', 'First window still ≥ 1 to 1 (of close-qualified with a price)', 'No 9:55 bar', 'Not fetched', 'Fetch failed', 'Basis changed', 'Basis unknown', 'Official open still ≥ 1 to 1', 'Open: no price', 'Open: basis changed or unknown'],
      [planRows('Watchlist', all.watch), planRows('All valid pullbacks', all.all)],
    ), '');
    out.push('**By setup input** (each valid pullback\'s own label; a record captured after 6:00 pm Eastern on its session\'s day apart)', '', table(
      ['Setup input', 'Valid pullbacks', 'Passing every gate', 'On the watchlist', 'Watchlist: close ≥ 1 to 1', 'Watchlist: first window still ≥ 1 to 1', 'All valid: close ≥ 1 to 1'],
      byInputRows(all.byInput),
    ), '');
    if (v.key === 'books') out.push(`**Book-nights with unknown holdings** (book fit unknown for every candidate; counted beside, never as an empty watchlist): ${c.unknownBookNights?.all ?? 0}.`, '');
    out.push(`**Nights.** Units with an empty watchlist: ${of(all.nights.emptyUnits, all.nights.units)}. Watchlist names per unit: least ${all.nights.perUnit.min ?? '—'}, median ${all.nights.perUnit.median ?? '—'}, most ${all.nights.perUnit.max ?? '—'}.`, '');
    const sd = all.all.stopDistance;
    out.push(`**The stop's distance** (C − S) ÷ C, all measurable plans: least ${share(sd.min)}, median ${share(sd.median)}, most ${share(sd.max)}; under 3%: ${of(sd.under3pct, sd.n)}.`, '');
    out.push('**The three readings**', '', table(['#', 'Reading', 'Holds?'], all.readings.map((r) => [r.id, r.text, r.holds ? '**yes**' : 'no'])), '');
    if (v.key === 'books') {
      const inv = c.investedOnly;
      const og = inv.gates.find((g) => g.id === 'overlap');
      out.push(`**R3 for the overlap gate on invested book-nights only** (prompt §3.3: the 0.75 test is assessed only there; an all-cash night passes it by construction): it removes ${of(og.aloneFails, inv.funnel.valid)} valid pullbacks; R3 ${inv.readings[2].holds ? '**holds**' : 'does not hold'} on invested book-nights.`, '');
    }
  }

  const o = counts.overlap;
  out.push('### The overlap test (population A, invested book-nights only)', '', table(['Item', 'Count'], [
    ['Book-nights', o.bookNights], ['… with known holdings', o.knownBookNights], ['… with invested holdings', o.investedBookNights],
    ['Candidates on invested book-nights', o.candidates], ['… with enough history to compute overlap', o.withHistory],
    ['… without', `${Object.values(o.without).reduce((s, x) => s + x, 0)} (${kv(o.without)})`], ['Excluded by the 0.75 test', o.excluded],
  ]), '');

  const s = counts.storedVsRebuilt;
  out.push('### Stored against rebuilt (names whose setup input was a stored record)', '', table(['Item', 'Agree'], [
    ['Stored names used', s.storedNames], ['… captured late (after 6:00 pm Eastern on their own session day)', s.late], ['… with a rebuilt record beside them', s.pairs],
    ['Verdict', of(s.verdict, s.pairs)], ['Pattern list', of(s.patterns, s.pairs)], ['C', of(s.C, s.pairs)], ['L', of(s.L, s.pairs)], ['A (ATR)', of(s.A, s.pairs)], ['H (prior high)', of(s.H, s.pairs)],
  ]), '');

  const x = counts.crossCheck;
  out.push('### Cross-check against the setup count', '', x ? `Sessions both cover: ${x.sessions}; name-sessions both cover: ${x.names}. Valid pullbacks: this run ${x.ours}, the setup count ${x.theirs}; name-sessions that differ: ${x.differ}.` : 'Not run (no setup-count replay on disk, or a dry run).', '');

  out.push('### Missing inputs', '', table(['Kind', 'Count'], Object.entries(counts.missing).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, v])), '');

  const f = counts.fills;
  out.push('### The check of the reconstructed price (real fills in the live books)', '', table(['Item', 'Value'], [
    ['Real fills', `${f.fills} (by window: ${kv(f.bySlot)})`], ['… with a reconstructed price for the same window', f.withRebuilt],
    ['Executed − reconstructed, % of reconstructed', `least ${num(f.executedVsRebuiltPct.min, 3)}, median ${num(f.executedVsRebuiltPct.median, 3)}, most ${num(f.executedVsRebuiltPct.max, 3)} (n ${f.executedVsRebuiltPct.n})`],
    ['Receipt mark (before friction) − reconstructed, %', `least ${num(f.markVsRebuiltPct.min, 3)}, median ${num(f.markVsRebuiltPct.median, 3)}, most ${num(f.markVsRebuiltPct.max, 3)} (n ${f.markVsRebuiltPct.n})`],
    ['Executed − official open, %', `least ${num(f.executedVsOpenPct.min, 3)}, median ${num(f.executedVsOpenPct.median, 3)}, most ${num(f.executedVsOpenPct.max, 3)} (n ${f.executedVsOpenPct.n})`],
    ["The session before's levels", kv(f.levels)], ['1-to-1 decisions that could be compared', f.decisions], ['… that the real price would change', f.decisionsChanged],
  ]), '');

  out.push('### By session', '', 'TF = Trend Follower; DB = Diversifier, all-cash start. "close-q" = measurable plans at least 1 to 1 at the close; "fw" = of those with a first-window price, still at least 1 to 1.', '');
  out.push(table(['Night', 'Setup input', 'List', 'Stocks', 'Valid', 'TF usable', 'TF pass', 'TF watch', 'TF close-q / meas.', 'TF fw', 'DB usable', 'DB pass', 'DB watch', 'DB close-q / meas.', 'DB fw'],
    counts.perSession.map((p) => [p.night, p.setupSource, p.listSource, p.list, p.valid, p.trend.usable, p.trend.pass, p.trend.watch, `${p.trend.closeQ}/${p.trend.measurable}`, `${p.trend.fwStill}/${p.trend.fwUsable}`, p.cash.usable, p.cash.pass, p.cash.watch, `${p.cash.closeQ}/${p.cash.measurable}`, `${p.cash.fwStill}/${p.cash.fwUsable}`])), '');
  const bookNights = counts.perSession.flatMap((p) => (p.books || []).map((b) => [p.night, b.book, b.known ? (b.invested ? 'invested' : 'cash only') : 'unknown', b.valid, b.usable, b.pass, b.watch, `${b.closeQ}/${b.measurable}`, `${b.fwStill}/${b.fwUsable}`]));
  if (bookNights.length > 0) {
    out.push('**Population A by session** (the Diversifier, real book-nights; a book\'s own held and pending names are not its candidates)', '');
    out.push(table(['Night', 'Book', 'Holdings', 'Valid', 'Usable', 'Pass', 'Watch', 'Close-q / meas.', 'Fw'], bookNights), '');
  }
  return `${out.join('\n')}\n`;
}

// ---- The founder's file ----------------------------------------------------------------------------------------------

const CLS_WORDS = { qualifies: 'at least 1 to 1', under_1_to_1: 'under 1 to 1', at_or_below_stop: 'at or below the stop', at_or_above_target: 'at or above the target', no_price: 'no 10:00 price', not_fetched: 'no 10:00 price (not fetched)', fetch_failed: 'no 10:00 price (the one request failed)', basis_changed: 'price basis changed (a split)', basis_unknown: 'price basis unknown (the split check could not be run)', no_next_session: 'no next session' };

function nameLine(sym, c) {
  if (!c) return `- **${sym}**: not checked`;
  if (c.levels === 'prior_high_reached') return `- **${sym}**: the prior high was already reached at the close. No plan.`;
  if (c.levels !== 'measurable') return `- **${sym}**: levels unavailable (${c.why}).`;
  const fw = c.firstWindow;
  const what = c.close.cls !== 'qualifies' ? 'under 1 to 1 at the close' : (fw.cls === 'qualifies' ? 'qualified at the close and still qualified at 10:00' : `qualified at the close; at 10:00 ${CLS_WORDS[fw.cls] || fw.cls}`);
  return `- **${sym}**: close ${money(c.C)}, stop ${money(c.S)}, target ${money(c.T)}. At the close ${num(c.close.ratio)} to 1; at 10:00 ${fw.price !== null ? `${money(fw.price)}, ${fw.ratio !== null ? `${num(fw.ratio)} to 1` : CLS_WORDS[fw.cls]}` : CLS_WORDS[fw.cls]}; at the open ${c.open.price !== null ? money(c.open.price) : CLS_WORDS[c.open.cls]}. **What happened: ${what}.**`;
}

function examples(records, checks, pick) {
  const idx = Array.from({ length: 10 }, (_, k) => Math.round((k * (records.length - 1)) / 9));
  return [...new Set(idx)].map((i) => {
    const r = records[i];
    const w = pick(r);
    const lines = w.length === 0 ? ['- The watchlist was empty.'] : w.map((s) => nameLine(s, checks[r.night]?.[s]));
    return [`#### ${r.night} (setup input ${r.setupSource}; list ${r.listSource})`, ...lines, ''].join('\n');
  }).join('\n');
}

function cardPage(title, c, plain, gateWords) {
  const a = c.all;
  return [
    `## ${title}`, '', plain, '',
    table(['Step', 'Count'], [['Nights (or book-nights)', a.funnel.units], ['Stocks looked at, all nights together', a.funnel.list], ['Valid pullbacks', a.funnel.valid], ['With every reading known', a.funnel.usable], ['Passing every gate', a.funnel.pass], ['On the watchlist', a.funnel.watchlist]]), '',
    ...a.gates.map((g) => `- **${gateWords[g.id]}** on its own would remove ${of(g.aloneFails, a.funnel.valid)} valid pullbacks; it could not be read for ${g.aloneUnknown}.`), '',
    `**The archetype chat's two questions.** Of the watchlist's plans that could be measured at the close, **${of(a.watch.closeQualifies, a.watch.measurable)}** offered at least as much reward as risk. Of those, with a 10:00 price, **${of(a.watch.fwStill, a.watch.fwUsable)}** still did at the next morning's first window.`, '',
    ...a.readings.map((r) => `- ${r.id}. ${r.text}: **${r.holds ? 'yes' : 'no'}**.`), '',
  ].join('\n');
}

export function renderFounderFile({ counts, records, checks, fillChecks, divBooks }) {
  const m = counts.meta;
  const out = [
    '# The two base cards, first measurement — for the founder', '',
    `${m.dry ? 'DRY RUN, invented bars: nothing here is a market fact · ' : ''}L ${m.L} · ${m.nights.count} nights, ${m.nights.first} to ${m.nights.last}.`, '',
    '## How to read this', '',
    'Each night, after the close, we looked at the stocks the book can pick from and asked which ones were in a "pullback and resume" setup: a stock in an uptrend that dipped to its 20-day average and closed back above it. Those are the **valid pullbacks**.',
    '',
    "Each card then applied its own reasons to choose. The **Trend Follower** keeps a name only when it has been beating the market and its own sector over the last 20 sessions and is still pulling ahead. The **Diversifier** keeps a name that is leading its sector and that does not move like what the book already owns. Each card ranks what is left and keeps the top five: that is its **watchlist** for the next morning.",
    '',
    'For every name on a watchlist we drew the same two lines the cards draw: a **stop** a little under the pullback low, and a **target** at the prior 20-day high. A plan "qualifies" when the possible gain to the target is at least as large as the possible loss to the stop. We checked that at the close, and again at **10:00 the next morning**, using the 5-minute bar that ends at 10:00. That 10:00 price is **reconstructed** from market data; a real fill could differ a little.',
    '',
    'Nobody chose or passed: no desk was asked. Nothing was bought. These are counts of what each card, as written, would have put in front of a desk.',
    '',
    'When a 10:00 price is missing, the 5-minute bar was not in the market data when we fetched it (each stock was asked for once). On the last night, 2 December, most stocks have none: the data for the morning of 3 December had not yet been published for them when we fetched it that evening. A price marked "the one request failed" is AAPL, whose single request failed.',
    '',
    cardPage('Trend Follower | Pullback and Resume', counts.trend, 'In plain terms: how often the Trend Follower would have had something to look at, and how often its plans offered at least 1 to 1.', VIEWS[0].gates),
    cardPage('Diversifier | Pullback and Resume · a new all-cash book', counts.cash, 'In plain terms: a brand-new Diversifier book holding only cash, every night. With nothing held, only sector leadership decides.', VIEWS[1].gates),
    cardPage('Diversifier | Pullback and Resume · the real Diversifier books', counts.books, 'In plain terms: the live Diversifier books, on the nights they existed, with what they actually held.', VIEWS[2].gates),
    '## Ten example nights — Trend Follower', '', examples(records, checks, (r) => r.trend.watchlist),
    '## Ten example nights — Diversifier, all-cash start', '', examples(records, checks, (r) => r.cash.watchlist),
    '## The Diversifier\'s real book-nights', '',
  ];
  if (divBooks.length === 0) out.push('No live book is a Diversifier, so there are no real book-nights.', '');
  for (const b of divBooks) {
    out.push(`### ${b.label}`, '', table(['Night', 'Holdings (share of invested money)', 'Sector exposure of the first-ranked name', 'Overlap of the first-ranked name', 'Watchlist'], records.flatMap((r) => {
      const u = r.popA.find((x) => x.label === b.label);
      if (!u) return [];
      if (!u.known) return [[r.night, 'unknown', '—', '—', '—']];
      const top = u.watchlist[0];
      const fit = top ? u.fits[top] : null;
      return [[r.night, u.holdings.length ? u.holdings.map((h) => `${h.symbol} ${(h.weight * 100).toFixed(0)}%`).join(', ') : 'cash only', fit && !fit.unknown ? share(fit.exposure) : '—', fit && !fit.unknown && fit.overlap !== null ? num(fit.overlap) : '—', u.watchlist.join(', ') || 'empty']];
    })), '');
  }
  out.push('## The check of the reconstructed 10:00 price', '', 'For every real fill in the live books we rebuilt the price for the same window from 5-minute bars and compared it with what the book actually paid (which includes a small trading cost) and with the receipt\'s quote before that cost.', '');
  out.push(table(['Book', 'Stock', 'Session', 'Window', 'Paid', 'Quote', 'Reconstructed', 'Official open', 'Paid − reconstructed', '1-to-1 decision (session before\'s levels)'], fillChecks.map((f) => [
    f.book, f.symbol, f.session, f.slot, money(f.executed), money(f.mark), f.fetched ? money(f.rebuilt) : 'not fetched', money(f.open), f.gapExecutedVsRebuilt ? `${money(f.gapExecutedVsRebuilt.usd)} (${num(f.gapExecutedVsRebuilt.pct, 3)}%)` : '—',
    f.decision ? (f.decision.changes ? `**changes** (reconstructed ${f.decision.rebuilt ? 'qualifies' : 'does not'}; paid ${f.decision.executed ? 'qualifies' : 'does not'})` : `same (${f.decision.rebuilt ? 'qualifies' : 'does not'})`) : `no decision (levels ${f.levels})`,
  ])), '');
  return `${out.join('\n')}\n`;
}
