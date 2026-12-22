// scripts/experiments/stop-room/render.mjs
//
// Beta task 5.4, room below the stop: THE REPORT'S TABLES, from summary.json alone. PURE. Every number in the report's
// tables is printed here, so none is copied by hand. A figure on too few rows says so; a missing one is a dash, never 0.

const num = (x, d = 2) => (typeof x === 'number' ? x.toFixed(d).replace('-', '−') : '–');
const pct = (x, d = 1) => (typeof x === 'number' ? `${num(100 * x, d)}%` : '–');
const signed = (x, d, unit) => (typeof x === 'number' ? `${x > 0 ? '+' : ''}${num(100 * x, d)}${unit}` : '–');
const usd = (x) => (typeof x === 'number' ? `$${Math.round(x).toLocaleString('en-US')}` : '–');
const ofShare = (n, of) => (of > 0 ? `${n} of ${of} (${num((100 * n) / of, 1)}%)` : `${n} of ${of}`);
const covered = (c) => ofShare(c.covered, c.of);
const range = (r, f) => (r ? `${f(r.lo)} to ${f(r.hi)}` : '–');
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
const reasons = (o) => Object.entries(o).map(([k, n]) => `${n} ${k.replaceAll('_', ' ')}`).join(', ') || 'none';

const VIEWS = [['trade', 'Every stop'], ['stockDay', 'By stock and exit day'], ['day', 'By exit day'], ['independent', 'Independent cases']];
const MEASURES = {
  stops: 'All stops', onePerStock: 'Stops by the replay\'s one-per-stock rule', independent: 'Stops by the scheduled-settlement rule', finishedIndependent: 'Finished trades by the scheduled-settlement rule',
  sixtyMornings: 'Stops with 60 past opening prices', coveredFirstWindow: 'Covered by the written rule on real first-window prices', standInOnTheSame: 'The stand-in, on the same stops',
  openUnderstated: 'Stock and sale days where the open hid part of the fall', openBelowTheClose: 'of those, open below the breaking close', openAboveTheClose: 'of those, open above it', openLevel: 'of those, level',
  beforeReserved: 'Stops sold before 25 Sep', beforeReservedIndependent: 'Independent stops sold before 25 Sep', backBySale: 'Back at or above the line by the sale', backBySaleIndependent: 'The same, independent cases',
};

export const partsTable = (parts) => table(['Average ranges (ATR14)', 'Counted by', 'Rows', 'Middle', 'Average', '90 of 100', '95 of 100', 'Worst', 'Above zero'],
  [['part1', 'Line to breaking close'], ['part2', 'Breaking close to sale'], ['whole', 'Whole']].flatMap(([k, label]) => VIEWS.map(([v, name]) => {
    const s = parts[v][k];
    return [label, name, String(s.n), num(s.median), num(s.mean), num(s.p90), num(s.p95), num(s.worst), `${s.aboveZero} of ${s.n}`];
  })));

export const roomTable = (room) => table(['Counted by', 'Rows', 'Exit days', 'Room for 95 of 100', 'Range by day', 'Stops at or past it'],
  VIEWS.map(([v, name]) => [name, String(room[v].n), String(room[v].range?.days ?? 0), num(room[v].room), range(room[v].range, num), String(room[v].atOrBeyond)]));

export const coverageTable = (coverage, rules) => table(['Room below the stop', 'Known / missing', 'By trade', 'By stock and exit day', 'By exit day', 'Independent', 'Middle room'],
  rules.map((r) => { const c = coverage[r.id]; return [r.ranges ? `${r.label}, ${num(r.ranges)}` : r.label, `${c.known} / ${c.missing}`, covered(c.trade), covered(c.stockDay), covered(c.day), covered(c.independent), num(c.medianRoom)]; }));

export const sizeTable = (positions, rules) => table(['Rule', 'Sized / Follow', 'Middle position', '10th to 90th of 100', 'Size set by: budget', '20% limit', '0.1% of the day', '1% of the opening', 'Follow, why'],
  rules.map((r) => { const p = positions[r.id]; return [r.label, `${p.sized} / ${p.entries - p.sized}`, usd(p.median), `${usd(p.p10)} to ${usd(p.p90)}`, String(p.setBy.budget), String(p.setBy.slot), String(p.setBy.day), String(p.setBy.opening), reasons(p.follow)]; }));

export const lossTable = (losses, rules) => table(['Rule', 'Stops', 'Planned loss, middle', 'Real loss, middle', '95 of 100 lost at most', 'Worst', 'Lost more than planned', 'Lost more than the budget', 'Worst, times the plan'],
  rules.map((r) => { const l = losses[r.id]; return [r.label, `${l.sized} of ${l.stops}`, usd(l.plannedMedian), usd(l.lostMedian), usd(l.lostP95), usd(l.lostWorst), ofShare(l.beyondPlan, l.sized), ofShare(l.beyondBudget, l.sized), num(l.worstTimesPlan)]; }));

const avg = (a, unit) => (a.tooFew ? `too few (${a.n})` : `${signed(a.mean, 2, unit)} (${range(a.range, (x) => signed(x, 2, ''))})`);
export const bandTable = (sets) => table(['', ...sets.map(([label]) => label)], [
  ['Setups', (s) => String(s.setups)], ['Finished: by the stop, at the deadline', (s) => `${s.finished}: ${s.byStop}, ${s.atDeadline}`], ['Still running on 4 Dec', (s) => String(s.running)],
  ['Gained', (s) => ofShare(s.gained, s.finished)], ['Average return (range by day)', (s) => avg(s.averageReturn, '%')], ['Against the sector fund, points', (s) => avg(s.againstFund, '')],
  ['Stops: lost more than planned', (s) => ofShare(s.lostMoreThanPlanned, s.stops)], ['Stops: middle loss, share of the price paid', (s) => pct(s.medianLoss)],
  ['Stops: middle and 95 of 100 below the line, ranges', (s) => `${num(s.medianWhole)}, ${s.stops >= 20 ? num(s.p95Whole) : 'too few'}`], ['Stops: back at or above the line by the sale', (s) => ofShare(s.backAtTheLineBySale, s.stops)],
].map(([label, f]) => [label, ...sets.map(([, s]) => f(s))]));

const three = (b, f) => ['close', 'in', 'far'].map((s) => f(b[s])).join(' / ');
export const sliceTable = (slices) => table(['', 'Setups', 'Today: too close / inside / too far', 'Stops there', 'Middle loss at the stop', 'One range: too close / inside / too far', 'Stops there', 'Middle loss at the stop'],
  slices.map((s) => [s.label, String(s.setups), ...['today', 'one_range'].flatMap((b) => [three(s[b], (c) => String(c.setups)), three(s[b], (c) => String(c.stops)), three(s[b], (c) => (c.stops ? pct(c.medianLoss) : '–'))])]));

/** Every table of the report, in its order, under plain headings. */
export function renderTables(s) {
  const b = s.bands;
  const main = s.rules;
  const part = (title, body) => `## ${title}\n\n${body}\n`;
  return [
    '# Room below the stop: the tables (written by run.mjs; do not edit)\n',
    part('Astra\'s figures beside this code\'s', table(['Measure', 'Run', 'Astra', 'Here', 'Same'], s.controls.map((c) => [MEASURES[c.measure] ?? c.measure, c.run === 'late' ? '4 Dec' : '5 Dec', String(c.astra), String(c.here), c.agrees ? 'yes' : '**no**']))),
    part('4 Dec run: the two parts', partsTable(s.late.parts)),
    part('4 Dec run: the measured room', roomTable(s.late.room)),
    part('4 Dec run: sold before 25 Sep only, the measured room', roomTable(s.late.beforeReserved.room)),
    part('4 Dec run: sold before 25 Sep only, the two parts', partsTable(s.late.beforeReserved.parts)),
    part('4 Dec run: stops each room would have covered', coverageTable(s.late.coverage, main)),
    part('4 Dec run: the same, on the stops with 60 past mornings', coverageTable(s.late.onTheSameMornings, main)),
    part('4 Dec run: why a fall is missing', `First window: ${reasons(s.late.past.missing.firstWindow)}. Close to low: ${reasons(s.late.past.missing.closeToLow)}. Stored open: ${reasons(s.late.past.missing.storedOpen)}.`),
    part('5 Dec run: the two parts', partsTable(s.early.parts)),
    part('5 Dec run: the measured room', roomTable(s.early.room)),
    part('5 Dec run: stops each room would have covered (the measured rooms are the 4 Dec run\'s)', coverageTable(s.early.coverage, main)),
    part('5 Dec run: the same, on the stops with 60 past mornings', coverageTable(s.early.onTheSameMornings, main)),
    part('5 Dec run: why a fall is missing', `First window: ${reasons(s.early.past.missing.firstWindow)}. Close to low: ${reasons(s.early.past.missing.closeToLow)}. Stored open: ${reasons(s.early.past.missing.storedOpen)}.`),
    part('Positions, standard budget', sizeTable(s.sizes.standard, main)),
    part('Positions, low budget', sizeTable(s.sizes.low, main)),
    part('Positions, standard budget, without the 20% limit', sizeTable(s.sizes.standardWithoutSlotLimit, main)),
    part('Positions, standard budget, widest selling cost', sizeTable(s.sizes.standardWidestCost, main)),
    part('Middle standard position on the entries each band accepts', table(['Rule', `Today (${s.sizes.insideTheBand.today.no_room.entries} entries)`, `One range (${s.sizes.insideTheBand.one_range.no_room.entries} entries)`], main.map((r) => [r.label, ...['today', 'one_range'].map((k) => { const p = s.sizes.insideTheBand[k][r.id]; return p.sized === p.entries ? usd(p.median) : `${usd(p.median)} (${p.sized} known)`; })]))),
    part('Losses at the stop, standard budget', lossTable(s.sizes.lossesStandard, main)),
    part('Losses at the stop, low budget', lossTable(s.sizes.lossesLow, main)),
    part('What the menu could offer money on', table(['', 'Offered', 'Follow'], [['Today, 3% to 8%', String(b.menu.today.offered), String(b.menu.today.follow)], ['One average range to 8%', String(b.menu.one_range.offered), String(b.menu.one_range.follow)]])),
    part('The two bands', bandTable([['Today, 3% to 8%', b.all.today.in], ['One range to 8%', b.all.one_range.in], ['Let in by one range', b.all.letIn], ['Taken out by one range', b.all.takenOut], ['Inside both', b.all.inBoth]])),
    part('What each band refuses', bandTable([['Today: too close', b.all.today.close], ['Today: too far', b.all.today.far], ['One range: too close', b.all.one_range.close], ['One range: too far', b.all.one_range.far]])),
    part('The two bands, independent cases', bandTable([['Today, 3% to 8%', b.independent.today], ['One range to 8%', b.independent.one_range]])),
    part('By daily swing', sliceTable(b.bySwing)),
    part('By group', sliceTable(b.byGroup)),
  ].join('\n');
}
