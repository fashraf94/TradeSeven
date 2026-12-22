// scripts/experiments/stop-room/render.mjs
//
// Beta task 5.4, room below the stop: THE REPORT'S TABLES, from summary.json alone. PURE. Every number in the report's
// tables is printed here, so none is copied by hand. In the band tables an average or a 95 of 100 on fewer than 20 rows
// says "too few"; every other table prints its count beside it. A missing figure is a dash, never 0.

const num = (x, d = 2) => (typeof x === 'number' ? x.toFixed(d).replace('-', '−') : '–');
const pct = (x, d = 1) => (typeof x === 'number' ? `${num(100 * x, d)}%` : '–');
const signed = (x, d, unit) => (typeof x === 'number' ? `${x > 0 ? '+' : ''}${num(100 * x, d)}${unit}` : '–');
const usd = (x) => (typeof x === 'number' ? `$${Math.round(x).toLocaleString('en-US')}` : '–');
const ofShare = (n, of) => (of > 0 ? `${n} of ${of} (${num((100 * n) / of, 1)}%)` : `${n} of ${of}`);
const covered = (c) => `${ofShare(c.covered, c.of)}${c.undecided > 0 ? `, ${c.undecided} undecided` : ''}`;
const range = (r, f) => (r ? `${f(r.lo)} to ${f(r.hi)}` : '–');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const reasons = (o) => Object.entries(o).map(([k, n]) => `${n} ${k.replaceAll('_', ' ').replaceAll(':', ': ')}`).join(', ') || 'none';

const VIEWS = [['trade', 'Every stop'], ['stockDay', 'By stock and exit day'], ['day', 'By exit day'], ['independent', 'Independent cases']];
const MEASURES = {
  stops: 'All stops', onePerStock: 'Stops by the replay\'s one-per-stock rule', independent: 'Stops by the scheduled-settlement rule', finishedIndependent: 'Finished trades by the scheduled-settlement rule',
  sixtyMornings: 'Stops with 60 past opening prices', coveredFirstWindow: 'Covered by the written rule on real first-window prices', standInOnTheSame: 'The stand-in, on the same stops',
  openUnderstated: 'Stock and sale days where the open hid part of the fall', openBelowTheClose: 'of those, open below the breaking close', openAboveTheClose: 'of those, open above it', openLevel: 'of those, level',
  beforeReserved: 'Stops sold before 25 Sep', beforeReservedIndependent: 'Independent stops sold before 25 Sep', backBySale: 'Back at or above the line by the sale', backBySaleIndependent: 'The same, independent cases',
  stockDays: 'Stock and sale days', saleDays: 'Sale days', finishedOnePerStock: 'Finished trades by the replay\'s one-per-stock rule', tooClose: 'Setups too close for today\'s band', inside: 'Setups inside today\'s band', tooFar: 'Setups too far for today\'s band', floorInside: 'Setups inside one range to 8%', letIn: 'Setups the one-range floor lets in', takenOut: 'Setups it takes out',
};

export const partsTable = (parts) => table(['Average ranges (ATR14)', 'Counted by', 'Rows', 'Middle', 'Average', '90 of 100', '95 of 100', 'Worst', 'Above zero'],
  [['part1', 'Line to breaking close'], ['part2', 'Breaking close to sale'], ['whole', 'Whole']].flatMap(([k, label]) => VIEWS.map(([v, name]) => {
    const s = parts[v][k];
    return [label, name, String(s.n), num(s.median), num(s.mean), num(s.p90), num(s.p95), num(s.worst), `${s.aboveZero} of ${s.n}`];
  })));

export const roomTable = (room) => table(['Counted by', 'Rows', 'Exit days', 'Room for 95 of 100', 'Range by day', 'Rows at or past it'],
  VIEWS.map(([v, name]) => [name, String(room[v].n), String(room[v].range?.days ?? 0), num(room[v].room), range(room[v].range, num), String(room[v].atOrBeyond)]));

export const coverageTable = (coverage, rules) => table(['Room below the stop', 'Stops known / missing', 'By trade', 'By stock and exit day', 'By exit day', 'Independent', 'Middle room'],
  rules.map((r) => { const c = coverage[r.id]; return [r.ranges ? `${r.label}, ${num(r.ranges)}` : r.label, `${c.known} / ${c.missing}`, covered(c.trade), covered(c.stockDay), covered(c.day), covered(c.independent), num(c.medianRoom)]; }));

export const sizeTable = (positions, rules) => table(['Rule', 'Sized / Follow', 'Middle position', 'Middle, independent cases', '10th to 90th of 100', 'Size set by: budget / 20% limit / 0.1% of the day / 1% of the opening', 'Allows less than the budget: 20% limit / day / opening', 'Follow, why'],
  rules.map((r) => { const p = positions[r.id]; return [r.label, `${p.sized} / ${p.entries - p.sized}`, usd(p.median), `${usd(p.independent.median)} (${p.independent.sized})`, `${usd(p.p10)} to ${usd(p.p90)}`, ['budget', 'slot', 'day', 'opening'].map((k) => p.setBy[k]).join(' / '), ['slot', 'day', 'opening'].map((k) => p.below[k]).join(' / '), reasons(p.follow)]; }));

export const lossTable = (losses, rules) => table(['Rule', 'Stops', 'Planned loss, middle', 'Real loss, middle', '95 of 100 lost at most', 'Worst', 'Lost more than planned', 'Lost more than the budget', 'Worst, times the plan'],
  rules.map((r) => { const l = losses[r.id].trade; return [r.label, `${l.sized} of ${l.of}`, usd(l.plannedMedian), usd(l.lostMedian), usd(l.lostP95), usd(l.lostWorst), ofShare(l.beyondPlan, l.planOf), ofShare(l.beyondBudget, l.sized), num(l.worstTimesPlan)]; }));

/** The same dollars in the four views: the middle, then the 95 of 100 with its range by day, then how many ran past their plan. */
export const lossViewsTable = (losses, rules) => table(['Rule', 'Counted by', 'Known / undecided', 'Middle loss', '95 of 100 lost at most', 'Range by day', 'Worst', 'Lost more than planned'],
  rules.flatMap((r) => VIEWS.map(([v, name]) => { const l = losses[r.id][v]; return [r.label, name, `${l.sized} / ${l.undecided}`, usd(l.lostMedian), usd(l.lostP95), range(l.lostP95Range, usd), usd(l.lostWorst), ofShare(l.beyondPlan, l.planOf)]; })));

/** The loss at the stop on each side of each band, in the four views: the middle, and the 95 of 100 where 20 rows hold it. */
export const sideViewsTable = (sides) => table(['Side', 'Middle; 95 of 100 (stops), as', ...VIEWS.map(([, name]) => name)], sides.flatMap(([label, s]) => [['share of the price paid', s.lossViews, pct], ['ranges below the line', s.wholeViews, num]]
  .map(([what, views, f]) => [label, what, ...VIEWS.map(([v]) => { const x = views[v]; return x.n === 0 ? '–' : `${f(x.median)}; ${x.n >= 20 ? f(x.p95) : 'too few'} (${x.n})`; })])));

const mornings = (m) => [m.many ? `${m.many.stops} stops lack ${m.many.fewest} to ${m.many.most} mornings, none later than ${m.many.newest}` : null, ...Object.entries(m.byDate).map(([d, n]) => `${n} lack ${d}`)].filter(Boolean).join('; ') || 'none';

const avg = (a, unit) => (a.tooFew ? `too few (${a.n})` : `${signed(a.mean, 2, unit)} (${range(a.range, (x) => signed(x, 2, ''))})`);
export const bandTable = (sets) => table(['', ...sets.map(([label]) => label)], [
  ['Setups', (s) => String(s.setups)], ['Finished: by the stop, at the deadline', (s) => `${s.finished}: ${s.byStop}, ${s.atDeadline}`], ['Still running on 4 Dec', (s) => String(s.running)],
  ['Gained', (s) => ofShare(s.gained, s.finished)], ['Average return (range by day)', (s) => avg(s.averageReturn, '%')], ['Against the sector fund, points', (s) => avg(s.againstFund, '')],
  ['Stops: lost more than planned', (s) => ofShare(s.lostMoreThanPlanned, s.stops)], ['Stops: middle loss, share of the price paid', (s) => pct(s.medianLoss)],
  ['Stops: middle and 95 of 100 below the line, ranges', (s) => `${num(s.medianWhole)}, ${s.stops >= 20 ? num(s.p95Whole) : 'too few'}`], ['Stops: back at or above the line by the sale', (s) => ofShare(s.backAtTheLineBySale, s.stops)],
].map(([label, f]) => [label, ...sets.map(([, s]) => f(s))]));

const three = (b, f) => ['close', 'in', 'far'].map((s) => f(b[s])).join(' / ');
export const sliceTable = (slices) => table(['', 'Setups', 'Today: too close / inside / too far', 'Stops there', 'Middle loss at the stop', 'One range: too close / inside / too far', 'Stops there', 'Middle loss at the stop'],
  slices.map((s) => [s.label, String(s.setups), ...['today', 'one_range'].flatMap((b) => [`${three(s[b], (c) => String(c.setups))}${s[b].unknown > 0 ? `, ${s[b].unknown} unknown` : ''}`, three(s[b], (c) => String(c.stops)), three(s[b], (c) => (c.stops ? pct(c.medianLoss) : '–'))])]));

/** Every table of the report, in its order, under plain headings. */
export function renderTables(s) {
  const b = s.bands;
  const main = s.rules;
  const part = (title, body) => `## ${title}\n\n${body}\n`;
  return [
    '# Room below the stop: the tables (written by run.mjs; do not edit)\n',
    part('Astra\'s and the build prompt\'s figures beside this code\'s', table(['Measure', 'Run', 'Given', 'Here', 'Same'], s.controls.map((c) => [MEASURES[c.measure] ?? c.measure, c.run === 'late' ? '4 Dec' : '5 Dec', String(c.astra), String(c.here), c.agrees ? 'yes' : '**no**']))),
    part('4 Dec run: the two parts', partsTable(s.late.parts)),
    part('4 Dec run: the measured room', roomTable(s.late.room)),
    part('4 Dec run: sold before 25 Sep only, the measured room', roomTable(s.late.beforeReserved.room)),
    part('4 Dec run: sold before 25 Sep only, the two parts', partsTable(s.late.beforeReserved.parts)),
    part('4 Dec run: stops each room would have covered', `${coverageTable(s.late.coverage, main)}\n\nThe two measured rooms were read from these same 237 stops, so their shares are built in. The written rule was not.`),
    part('4 Dec run: the same, on the stops with 60 past mornings', coverageTable(s.late.onTheSameMornings, main)),
    part('4 Dec run: why a fall is missing', `First window: ${reasons(s.late.past.missing.firstWindow)}. Close to low: ${reasons(s.late.past.missing.closeToLow)}. Stored open: ${reasons(s.late.past.missing.storedOpen)}. Past mornings: ${mornings(s.late.past.missingMornings)}.`),
    part('5 Dec run: the two parts', partsTable(s.early.parts)),
    part('5 Dec run: the measured room', roomTable(s.early.room)),
    part('5 Dec run: stops each room would have covered (the measured rooms are the 4 Dec run\'s)', coverageTable(s.early.coverage, main)),
    part('5 Dec run: the same, on the stops with 60 past mornings', coverageTable(s.early.onTheSameMornings, main)),
    part('5 Dec run: why a fall is missing', `First window: ${reasons(s.early.past.missing.firstWindow)}. Close to low: ${reasons(s.early.past.missing.closeToLow)}. Stored open: ${reasons(s.early.past.missing.storedOpen)}. Past mornings: ${mornings(s.early.past.missingMornings)}.`),
    part('Positions, standard budget, finished entries, before selling cost', sizeTable(s.sizes.standard, main)),
    part('Positions, low budget, finished entries, before selling cost', sizeTable(s.sizes.low, main)),
    part('Positions, standard budget, without the 20% limit', sizeTable(s.sizes.standardWithoutSlotLimit, main)),
    part('Positions, standard budget, widest selling cost', sizeTable(s.sizes.standardWidestCost, main)),
    part('Middle standard position on the finished entries each band accepts, before selling cost', table(['Rule', `Today (${s.sizes.insideTheBand.today.no_room.entries} finished of ${b.menu.today.offered})`, `One range (${s.sizes.insideTheBand.one_range.no_room.entries} finished of ${b.menu.one_range.offered})`], main.map((r) => [r.label, ...['today', 'one_range'].map((k) => { const p = s.sizes.insideTheBand[k][r.id]; return p.sized === p.entries ? usd(p.median) : `${usd(p.median)} (${p.sized} known)`; })]))),
    part('Losses at the stop, standard budget, by trade, before selling cost', lossTable(s.sizes.lossesStandard, main)),
    part('Losses at the stop, standard budget, counted four ways, before selling cost', `${lossViewsTable(s.sizes.lossesStandard, main)}\n\nA day with a stop that could not be sized is undecided: it is in neither the middle nor the 95 of 100. "Worst" counts every stop that could be sized. "Lost more than planned" counts an undecided day when one of its known stops already ran past its plan.`),
    part('Losses at the stop, low budget, by trade, before selling cost', lossTable(s.sizes.lossesLow, main)),
    part('What the menu could offer money on', table(['', 'Offered', 'Follow', 'Follow because the distance is unknown'], [['Today, 3% to 8%', b.menu.today], ['One average range to 8%', b.menu.one_range]].map(([label, m]) => [label, String(m.offered), String(m.follow), String(m.unknown)]))),
    part('The two bands', bandTable([['Today, 3% to 8%', b.all.today.in], ['One range to 8%', b.all.one_range.in], ['Let in by one range', b.all.letIn], ['Taken out by one range', b.all.takenOut], ['Inside both', b.all.inBoth]])),
    part('What each band refuses', bandTable([['Today: too close', b.all.today.close], ['Today: too far', b.all.today.far], ['One range: too close', b.all.one_range.close], ['One range: too far', b.all.one_range.far]])),
    part('The two bands, independent cases', bandTable([['Today, 3% to 8%', b.independent.today], ['One range to 8%', b.independent.one_range]])),
    part('The loss at the stop on each side, counted four ways', sideViewsTable([['Today: too close', b.all.today.close], ['Today: inside', b.all.today.in], ['Today: too far', b.all.today.far], ['One range: too close', b.all.one_range.close], ['One range: inside', b.all.one_range.in], ['One range: too far', b.all.one_range.far]])),
    part('By daily swing', sliceTable(b.bySwing)),
    part('By group', sliceTable(b.byGroup)),
  ].join('\n');
}
