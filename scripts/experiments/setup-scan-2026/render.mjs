// scripts/experiments/setup-scan-2026/render.mjs
//
// Beta task 5.2, session 2, THE REPORT'S TABLES, pure: from the summary and the parity count to Markdown. It rounds for
// reading and works nothing out: every number is the summary's.

const n = (x) => (x === null || x === undefined ? '—' : x.toLocaleString('en-US'));
const pct = (x, d = 1) => (Number.isFinite(x) ? `${(100 * x).toFixed(d)}%` : '—');
/** Signed, but for one that rounds to nothing. */
const num = (x, d = 2) => {
  if (!Number.isFinite(x)) return '—';
  const text = Math.abs(x).toFixed(d);
  return `${Number(text) === 0 ? '' : x > 0 ? '+' : '−'}${text}`;
};
const nightly = (s) => (s.n === 0 ? '—' : `${n(s.median)} [${n(s.p10)}–${n(s.p90)}]`);
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map((_, i) => (i === 0 ? '---' : '---:')).join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
/** A signed whole number. */
const signed = (x) => (x > 0 ? `+${n(x)}` : x < 0 ? `−${n(-x)}` : '0');

/** The code's own names, in words. One that is not here is printed with spaces for its underscores. */
const WORDS = Object.freeze({
  pullback_resume: 'pullback', breakout: 'breakout', regime: 'not an uptrend', no_setup: 'an uptrend with no setup', extended: 'too far above its average',
  missing_bar: 'a session with no price', insufficient_history: 'fewer than 55 sessions of prices', basis_discontinuity: 'a price step of more than 10% by a split', missing_fact: 'a fact the rule needs is missing',
  not_trusted: 'a date on the "not trusted" list', split_in_window: 'a small split', split_unverified: 'a split with no stated ratio', splits_unknown: 'no answer on splits', split: 'a split', gap: 'a session missing from the prices', no_price: 'no price at that moment',
  no_levels_rule_for_breakout: 'a breakout alone', no_levels: 'no levels', close_check: 'failed the check at the signal close', fill_check: 'failed the check at the entry price', fill_check_not_judged: 'the check at the entry price could not be judged',
  under_1_to_1: 'reward under the risk', no_target: 'no target left above the close', at_or_below_stop: 'at or below the stop', at_or_above_target: 'at or above the target',
  one_to_one: 'reward equal to risk', stop: 'the stop', band_min: 'at 3%', band_max: 'at 8%',
});
const WHO = Object.freeze({ adapter: 'the price check', not_trusted: 'the list', splits: 'the split answers', evaluator: 'the rule' });
const wordsOf = (key) => {
  const parts = key.split(': ');
  const said = parts.length === 2 ? `${WHO[parts[0]] ?? parts[0]}: ` : '';
  return parts.length > 2 ? key : `${said}${parts.at(-1).split('+').map((k) => WORDS[k] ?? k.replaceAll('_', ' ')).join(' and ')}`;
};
const listed = (o, name = wordsOf) => { const e = Object.entries(o ?? {}); return e.length === 0 ? 'none' : e.map(([k, v]) => `${name(k)}: ${n(v)}`).join(', '); };
const between = (r, f) => (r === null ? '—' : `${f(r.lo)} to ${f(r.hi)}`);

const SECTORS = Object.freeze({ XLB: 'materials', XLC: 'communication', XLE: 'energy', XLF: 'financials', XLI: 'industrials', XLK: 'technology', XLP: 'consumer staples', XLRE: 'real estate', XLU: 'utilities', XLV: 'health care', XLY: 'consumer discretionary' });
const GROUPS = Object.freeze([['list', () => '**The whole list**'], ['sector', (k) => `sector: ${SECTORS[k] ?? k} (${k})`], ['tier', (k) => `liquidity: ${k.replace('_', ' ')}`], ['third', (k) => `daily swing: ${k}`]]);
const TIERS = Object.freeze(['deep', 'liquid', 'thin', 'very_thin', 'not known']);
const orderOf = (kind, keys) => (kind === 'tier' ? [...TIERS.filter((t) => keys.includes(t)), ...keys.filter((k) => !TIERS.includes(k))] : kind === 'third' ? [...keys].sort((a, b) => ['l', 'm', 'h', 'n'].indexOf(a[0]) - ['l', 'm', 'h', 'n'].indexOf(b[0])) : keys);

export function howOftenTable(s) {
  return table(['Group', 'Judged stock-nights', 'All setups', 'share of judged', 'a night, median [P10–P90]', 'Passed the close check', 'Independent', 'a night, median [P10–P90]'],
    GROUPS.flatMap(([kind, nameOf]) => orderOf(kind, Object.keys(s.howOften[kind])).map((k) => {
      const g = s.howOften[kind][k];
      return [nameOf(k), n(g.judged), n(g.all.total), pct(g.all.share), nightly(g.all.perNight), n(g.eligible.total), n(g.independent.total), nightly(g.independent.perNight)];
    })));
}

export function notJudgedTable(s) {
  const { onJudgedNights: a, onEveryNight: b } = s.notJudged;
  const keys = [...new Set([...Object.keys(a.by), ...Object.keys(b.by)])];
  return table(['Who said it: why', `Stock-nights on the ${n(s.scope.judgedNights)} nights that could be judged`, 'share of them', `Stock-nights on all ${n(s.scope.nights)} nights`, 'share of them'],
    [...keys.map((k) => [wordsOf(k), n(a.by[k] ?? 0), pct((a.by[k] ?? 0) / a.stockNights, 2), n(b.by[k] ?? 0), pct((b.by[k] ?? 0) / b.stockNights, 2)]), ['**could not be judged**', n(a.notJudged), pct(a.share, 2), n(b.notJudged), pct(b.share, 2)], ['stock-nights in all', n(a.stockNights), '', n(b.stockNights), '']]);
}

export function bandTable(s) {
  return table(['Setups', 'With a stop', 'Nearer than 3%', 'Inside 3% to 8%', 'Farther than 8%', 'No stop'],
    Object.entries({ all: 'all', eligible: 'passed the close check', independent: 'independent' }).map(([k, name]) => { const b = s.stopBand[k]; const side = (x) => `${n(b.sides[x])} (${pct(b.withStop === 0 ? null : b.sides[x] / b.withStop)})`; return [name, n(b.withStop), side('below'), side('inside'), side('above'), n(b.noStop)]; }));
}

const VIEWS = Object.freeze([['independent', 'Independent'], ['all', 'All']]);
export function endingsTable(s) {
  const row = (name, of) => [name, ...VIEWS.map(([v]) => of(s.outcomes[v]))];
  const hold = (o, k) => (o.holdSessions[k].n === 0 ? '—' : `${nightly(o.holdSessions[k])}`);
  const kind = (o, k) => `${n(o.endings[k])} (${pct(o.followed === 0 ? null : o.endings[k] / o.followed)})`;
  return table(['Setups found through 20 Aug 2026', ...VIEWS.map(([, t]) => t)], [
    row('setups', (o) => n(o.cases)),
    row('not followed, by the reason', (o) => listed(o.notFollowed)),
    row('the check at the entry price failed, on', (o) => listed(o.fillCheckFailed)),
    row('the check at the entry price could not be judged, because', (o) => listed(o.fillCheckNotJudged)),
    row('**followed** (the shares below are of these)', (o) => `**${n(o.followed)}**`),
    row('stopped', (o) => kind(o, 'stop')),
    row('ended by the time limit', (o) => kind(o, 'time_limit')),
    row('broken (no result)', (o) => kind(o, 'broken')),
    row('broken, why', (o) => listed(o.brokenWhy)),
    row('broken after a close below the stop (its sale session broke)', (o) => n(o.brokenAfterStopClose)),
    row('sessions from the entry to the closing stop, median [P10–P90]; the sale is one later', (o) => hold(o, 'stop')),
    row('sessions from the entry to the time limit', (o) => hold(o, 'time_limit')),
    row('time limits with no result at the sale, by why', (o) => listed(o.timeLimitSaleMissing)),
    row('time limits whose last close was below the stop', (o) => n(o.timeLimitDueCloseBelowStop)),
  ]);
}

const RESULTS = Object.freeze([
  ['salePerRisk', 'stops and time limits, at the sale', 'risk'], ['stopPerRisk', 'stops, at the sale', 'risk'], ['timeLimitPerRisk', 'time limits, at the sale', 'risk'], ['timeLimitDueClosePerRisk', 'time limits, at the due close', 'risk'],
  ['saleAgainstFund', 'stops and time limits, at the sale', 'fund'], ['stopAgainstFund', 'stops, at the sale', 'fund'], ['timeLimitAgainstFund', 'time limits, at the sale', 'fund'], ['timeLimitDueCloseAgainstFund', 'time limits, at the due close', 'fund'],
]);
/** `unit`: 'risk' (value per dollar at risk) or 'fund' (percentage points against the sector fund). */
export function resultsTable(s, view, unit) {
  const f = unit === 'risk' ? (x) => num(x) : (x) => (x === null ? '—' : `${num(100 * x)}`);
  return table(['', 'Cases', 'Median', 'its range: blocks', 'its range: stocks', 'Mean', 'its range: blocks', 'its range: stocks', 'P10 to P90', 'above zero'],
    RESULTS.filter(([, , u]) => u === unit).map(([k, name]) => {
      const r = s.outcomes[view].values[k];
      return [name, n(r.n), f(r.median), between(r.ranges.median.blocks, f), between(r.ranges.median.stocks, f), f(r.mean), between(r.ranges.mean.blocks, f), between(r.ranges.mean.stocks, f), `${f(r.p10)} to ${f(r.p90)}`, pct(r.aboveZero)];
    }));
}
/** Which stopped and time-limit cases the results table beside it leaves out, and why. */
export const withoutText = (s, view, unit) => { const w = s.outcomes[view].without; return `Stopped and time-limit cases with no result in this table: at the sale, ${listed(w.sale[unit])}; at the due close, ${listed(w.dueClose[unit])}.`; };
export function sharesTable(s) {
  const rows = VIEWS.flatMap(([v, name]) => [['stop', 'stopped'], ['time_limit', 'time limit'], ['broken', 'broken']].map(([k, t]) => { const o = s.outcomes[v]; const r = o.shares[k]; return [`${name}: ${t}`, pct(o.followed === 0 ? null : o.endings[k] / o.followed), between(r.blocks, pct), between(r.stocks, pct)]; }));
  const holds = VIEWS.map(([v, name]) => [name, n(s.outcomes[v].holdSessions.stop.median), between(s.outcomes[v].stopHold.blocks, n), between(s.outcomes[v].stopHold.stocks, n)]);
  return `${table(['Of the followed cases', 'Share', 'its range: blocks', 'its range: stocks'], rows)}\n\n${table(['Sessions from the entry to the closing stop', 'Median', 'its range: blocks', 'its range: stocks'], holds)}`;
}
/** What every range in the tables is. */
export const rangesText = ({ scope: { ranges: r } }) => `Every range is the middle ${pct(r.level, 0)} of ${n(r.draws)} resamplings, and is descriptive: it tests nothing. "Blocks", the main one, redraws blocks of ${r.blockSessions} consecutive signal sessions with every stock kept together. A block may begin before the first night or run past the last, and is cut short there, so that every night is as likely as any other. The ${n(r.outcomeNights)} signal nights are ${(r.outcomeNights / r.blockSessions).toFixed(1)} blocks' worth, so few independent stretches of market stand behind any number here. "Stocks", a separate check, redraws whole stocks among those with a case. A resampling that held no case of a kind is left out of that range: at most ${n(r.mostEmptyDraws)} of the ${n(r.draws)}.`;
export const stopsBySessionTable = (s) => table(['Session of the closing stop (0 = the entry session)', ...Object.keys(s.outcomes.all.stopsBySession)], VIEWS.map(([v, name]) => [name, ...Object.values(s.outcomes[v].stopsBySession).map(n)]));

export function tiesTable(s) {
  const t = s.ties;
  const at = ({ compared: _c, floatingWouldDiffer: _f, ...rest }) => listed(rest);
  return table(['Comparison', 'Made', 'Exactly equal', 'Plain arithmetic would have answered otherwise'], [
    ['the check at the signal close, every setup with levels', n(t.closeCheck.compared), at(t.closeCheck), n(t.closeCheck.floatingWouldDiffer)],
    ['the signal close against the 20-session high, every setup with levels', n(t.closeAtHigh.compared), n(t.closeAtHigh.equal), '—'],
    ['the stop band at the signal close, every setup with levels', n(t.stopBand.compared), at(t.stopBand), n(t.stopBand.floatingWouldDiffer)],
    ['the check at the entry price, setups through 20 Aug that had an entry price to check', n(t.fillCheck.compared), at(t.fillCheck), n(t.fillCheck.floatingWouldDiffer)],
    ['that entry price against the target', n(t.fillAtTarget.compared), n(t.fillAtTarget.equal), '—'],
    ['each close against the stop, followed setups through 20 Aug', n(t.stopTrigger.closes), n(t.stopTrigger.at), n(t.stopTrigger.floatingWouldDiffer)],
    ...(t.marks ? [['target', 'the target'], ['halfway', 'the halfway mark']].map(([k, name]) => [`each of those closes against ${name}, up to the first that reached it (it ends nothing)`, n(t.marks[k].compared), n(t.marks[k].equal), '—']) : []),
  ]);
}

export function cardCountTable(s) {
  const c = s.cardCount;
  return table(['', 'The card count, 21 Dec', 'Its method, on this snapshot'], [
    ['stock-nights', n(c.recorded.stockNights), n(c.here.stockNights)], ['readable windows', n(c.recorded.readable), n(c.here.readable)], ['valid verdicts', n(c.recorded.valid), n(c.here.valid)],
  ]).concat('\n\n', table(['From its valid verdicts to this scan\'s setups', 'Stock-nights'], [
    ['its valid verdicts as recorded on 21 Dec', n(c.recorded.valid)], ['the same method on this snapshot gives more or fewer', signed(c.here.valid - c.recorded.valid)], ['its valid verdicts, here', n(c.here.valid)], ...Object.entries(c.onlyCardCount).map(([k, v]) => [`not a setup in the scan: ${wordsOf(k)}`, `−${n(v)}`]), ...Object.entries(c.onlyHere).map(([k, v]) => [`a setup in the scan and not valid there: ${wordsOf(k)}`, `+${n(v)}`]), ['**setups in the scan**', `**${n(c.setups)}**`],
  ]));
}

export const readingsTable = (s) => table(['Reading', 'Held', 'Withheld', 'why'], Object.entries(s.readings).map(([k, r]) => [`\`${k}\``, n(r.held), n(r.none), listed(r.by, (k) => k)]));

const CAUSE_NAMES = Object.freeze({ D1: 'a bar the rule reads differs between the two files', D2: 'a day one file has and the other lacks', D3: 'the 228\'s check refused a step in the vendor\'s adjusted close, and this scan did not refuse it as one', D4: 'a split with no ratio, or an unknown answer', D5: 'on purpose: the "not trusted" list, or a stored split in the window', D6: 'the vendor\'s date came after the price step' });
export function parityTables(p) {
  return [
    table(['The 228\'s records', 'Stock-nights'], [['asked for', n(p.stockNights)], ['no record stored', n(p.recordsMissing)], ['a record without its evidence or entry', n(p.recordsUnreadable)], ['records compared', n(p.recordsHeld)], ['the record\'s own bars judged again today, same answer', n(p.recordsReplayed)], ['the evaluator said the same, to the last number', n(p.parting.same)], ['same verdict and checks, other numbers', n(p.parting.numbers)], ['same verdict, a check differs', n(p.parting.checks)], ['another verdict, or another reason for the same one', n(p.parting.verdict)], ['differs with no cause found', n(p.unexplained.length)]]),
    table(['Cause', 'What it is', 'Stock-nights', 'of them, another verdict or reason'], Object.entries(p.causes).map(([k, c]) => [k, CAUSE_NAMES[k], n(c.stockNights), n(c.verdictApart)])),
    table(['The record beside the row\'s answer', 'Stock-nights'], Object.entries(p.answerAgainstRecord).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, n(v)])),
    `Bars compared: ${n(p.bars.shared)}; different: ${n(p.bars.differ)} (${listed(p.bars.byField)}). Verdicts or reasons apart: ${listed(p.verdictsApart)}. On purpose, by stock: ${listed(p.onPurpose)}.`,
  ].join('\n\n');
}

/** Phase 0's D3 over the whole list. */
const stepsText = (t) => `${n(t.steps.length)} times, the vendor's adjusted close and the raw close of a stock moved apart by more than 10% from one session to the next, with no split stored for that day. The usual cause is a special dividend or a spin-off; the cause is not known here. Where the scan judged a window that holds such a day, it read the raw step as trading. ${n(t.judgedStockNights)} judged stock-nights hold one in their window, ${n(t.setups)} of them setups; ${n(t.followedAcross.all)} followed cases met one between the signal and the sale (${n(t.followedAcross.independent)} independent; ${n(t.followedAcross.stopped)} ended by the stop).

${t.steps.length === 0 ? '' : table(['Stock and day', 'What the vendor multiplied the closes before it by', 'Judged stock-nights that hold it', 'of them, setups'], t.steps.map((x) => [`${x.symbol}, ${x.on}`, x.factor === null ? 'not shown (after 8 Sep)' : `× ${x.factor}`, n(x.judged), n(x.setups)]))}`;

/** Every table of the report, under its heading. */
export function renderTables(s) {
  const c = s.causes;
  return `${[
    ['How often', howOftenTable(s)],
    ['', `Stocks judged a night, median [P10–P90]: ${nightly(s.judgedANight)}. Setups by pattern: ${listed(s.patterns)}. Judged and nothing yet: ${listed(s.nothingYet)}. The check at the close: ${n(s.closeCheck.passed)} of ${n(s.closeCheck.withLevels)} with levels pass; the rest: ${listed(s.closeCheck.failed)}. Setups with no levels to check: ${listed(s.closeCheck.noLevels)}.`],
    ['Could not be judged', notJudgedTable(s)],
    ['The stop band', bandTable(s)],
    ['Endings', endingsTable(s)],
    ['', stopsBySessionTable(s)],
    ['', rangesText(s)],
    ['', sharesTable(s)],
    ...VIEWS.flatMap(([v, name]) => [[`Value per dollar at risk (daily-open proxy): ${name.toLowerCase()} cases`, resultsTable(s, v, 'risk')], ['', withoutText(s, v, 'risk')], [`Against the sector fund, percentage points (daily-open proxy): ${name.toLowerCase()} cases`, resultsTable(s, v, 'fund')], ['', withoutText(s, v, 'fund')]]),
    ['Ties', tiesTable(s)],
    ['Against the card count', cardCountTable(s)],
    ['Phase 0\'s causes over the whole list, from the rows', `D4: ${n(c.D4.rows)} stock-nights (a split with no ratio ${n(c.D4.onIndicated)}, an unknown answer ${n(c.D4.onUnknown)}). D5: ${n(c.D5.rows)} (a stored split ${n(c.D5.exactSplit)}; not trusted: ${listed(c.D5.notTrusted)}). D6: ${n(c.D6.rows)} (${listed(c.D6.stocks)}). A stock-night may be under more than one, so they do not add up.`],
    ...(s.steps ? [['Price steps with no stored split', stepsText(s.steps)]] : []),
    ['The named readings, on the nights that could be judged', readingsTable(s)],
  ].map(([title, text]) => (title ? `### ${title}\n\n${text}` : text)).join('\n\n')}\n`;
}
