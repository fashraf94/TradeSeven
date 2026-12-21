// Aggregate Markdown only. The checked-in report is promoted by hand
// after checking the run, the exclusions and the proposed interpretation.
import { median, spread } from '../setup-frequency/lib.mjs';
import { cards, needOf, spec, keyOf } from './cards.mjs';
import { regimes } from './summary.mjs';
import { bands, slots, horizon, slotFor } from './levels.mjs';
import { disputed } from './windows.mjs';

const sum = xs => xs.reduce((a, b) => a + b, 0);
const pct = (n, d = 1) => d && n != null ? (100 * n / d).toFixed(2) + '%' : '—';
const part = (n, d) => n + '/' + d + ' (' + pct(n, d) + ')';
const list = obj => Object.entries(obj).map(([k, n]) => k + ' × ' + n).join(', ') || '—';
const label = id => id + ' ' + spec[keyOf(id)].name;
const orderText = order => order.map(x => label(x.id) + ' (+' + x.hits + ')').join(', ') || 'no confirmed addition';
const table = (heads, rows) => [heads, heads.map(() => '---'), ...rows]
  .map(row => '| ' + row.join(' | ') + ' |').join('\n');
const groupNames = ['Uptrend', 'No trend', 'Downtrend', 'Unknown'];
const distribution = r => spread(Array.from(r.hits).filter((_, i) => r.read[i]));
const regimesOf = (b, by) => table(['Card', ...groupNames], b.ids.map(id => [
  id, ...regimes.map(k => {
    const r = b.rows[id][by][k];
    const d = distribution(r);
    return d.n ? part(sum(r.hits), sum(r.read)) + ' · ' + d.median + ' [' + d.p10 + '–' + d.p90 + '] × ' + d.n : '—';
  }),
]));

function coverageTable(b) {
  const rows = [];
  for (const [name, result] of [['1 + 2', b.baseline], ['17 bases', b.coverage]]) {
    for (const [unit, c] of [['Stock-night', result.nights], ['Stock-week', result.weeks],
      ...regimes.map((k, i) => [groupNames[i], result.states[k]])]) {
      rows.push([name, unit, c.n, c.observed, part(c.hits, c.n), c.unknown, c.misses,
        part(c.hits, c.hits + c.misses), part(c.completeHits, c.complete)]);
    }
  }
  return table(['Set', 'Unit or stock state', 'Held', 'Any readable', 'Confirmed / held¹', 'Unknown', 'Known misses',
    'Hits / decided', 'All readable only'], rows);
}

// Incremental coverage is conditional on known misses so far. All other
// metrics in these rows use the whole measured sample for that card.
export function familyTable(b) {
  const headers = ['Step', 'Card', 'New stock-nights', 'New outside uptrend', 'Nights', 'Fires', 'Median [P10–P90]',
    'Levels in order', 'Reward ≥ risk', 'Limit / slot', 'Median stop distance', 'Inside', 'Tight', 'Wide'];
  return table(headers, b.order.map(({ id, hits, outside }, i) => {
    const r = b.rows[id];
    const d = distribution(r);
    const limit = spec[id].limit;
    const slot = slotFor(limit);
    const dist = r.distances.length;
    const stops = r.bands[slot ?? 'short'];
    const stopOnly = ['2', '12', '13', '15', '19'].includes(id);
    return [i + 1, label(id), hits, outside, d.n, r.fires, d.median + ' [' + d.p10 + '–' + d.p90 + ']',
      stopOnly ? 'Stop only ' + part(r.valid, r.fires) : part(r.ordered, r.fires),
      stopOnly ? '—' : part(r.qualified, r.fires),
      limit + ' / ' + (slot ?? 'short †'), pct(median(r.distances)), part(stops.inside, dist),
      pct(stops.tight, dist), pct(stops.wide, dist)];
  }));
}

function bookTables(b) {
  const byCard = (heads, fn) => table(['Card', ...heads], b.ids.map(id => [id, ...fn(b.rows[id], id)]));
  const n = b.sessions.length;
  const states = b.stockStates;
  const outside = Array.from(states.no_trend, (v, i) => v + states.downtrend[i])
    .filter((v, i) => v + states.uptrend[i] > 0);
  const lines = [
    '## ' + b.symbols.length.toLocaleString('en-US') + ' stocks',
    '### Stock state',
    'Median outside an uptrend on nights with a known stock state anywhere in this list is **' +
      (median(outside) ?? '—') + '**. Unknown stock states by reason (stock-nights) — ' + list(b.regimeMissing) + '.',
    'Both state tables show fires / readable stock-nights, then median [p10–p90] fires per night × nights with a reading in that state.',
    regimesOf(b, 'own'),
    '### Coverage and overlap',
    coverageTable(b),
    '¹ Confirmed / held is a lower bound. A single fire confirms coverage. Otherwise any missing component leaves the unit unknown. ' +
      'Decided-only coverage can skew high. All readable restricts the denominator to complete observations. ' +
      'Weeks are per stock, Monday through Sunday, using held trading sessions including partial boundary weeks.',
    'Starting from 1 and 2, each new card must fire against known misses on every selected card. ' +
      'Equal gains go to the lower card number. Outside counts known no-trend and downtrend additions. The common sample requires all 17 readings.',
    table(['Sample', 'Step', 'Card', 'New stock-nights', 'Outside uptrend', 'Eligible gaps', 'Tied cards'],
      [['Available', b.order], ['Common', b.common]].flatMap(([name, order]) =>
        order.map((x, i) => [name, i + 1, label(x.id), x.hits, x.outside, x.n, x.ties.join(', ') || '—']))),
    '### Nightly fires',
    'Possible nights use calendar depth alone. Measured nights have at least one readable stock. ' +
      'Counts include measured zeros. Percentiles use nearest rank. Short warm-up counts fires with fewer than 100 closes including tonight. ' +
      'Width tie is the share of squeeze fires with any qualifying two-decimal minimum tied with an earlier width in its window.',
    byCard(['Bars', 'Possible', 'Measured', 'Readable pairs', 'Fires', 'Median', 'P10', 'P90', 'Min', 'Max', 'Short warm-up', 'Width tie'], (r, id) => {
      const d = distribution(r);
      return [needOf(id), Math.max(0, n - needOf(id) + 1), d.n, r.total, r.fires,
        ...[d.median, d.p10, d.p90, d.min, d.max].map(v => v ?? '—'),
        ['6', '7'].includes(keyOf(id)) ? r.short : '—', keyOf(id) === '10' ? part(r.tied, r.fires) : '—'];
    }),
    '### SPY state',
    'Unknown SPY states by reason (stock-nights) — ' + list(b.spyMissing) + '.',
    regimesOf(b, 'spy'),
    '### Simultaneous fires',
    'Cells count shared stock-nights. Diagonal counts all fires. Confirmed alone requires known misses for all other bases. ' +
      'Unresolved alone has no observed co-fire but at least one unknown. Controls omit their own parent when checking uniqueness.',
    byCard(['Confirmed alone', 'Unresolved alone', ...b.ids], r => [
      r.alone, r.possiblyAlone, ...b.ids.map(k => r.matrix[k]),
    ]),
    '### Persistence',
    'Length in consecutive sessions × runs. Missing data breaks a run and censors its adjacent edge. Both means both edges are censored.',
    byCard(['Complete', 'Left only', 'Right only', 'Both'], r => [r.completed, r.left, r.right, r.both].map(list)),
    '### Levels and stop bands at the close',
    'A usable stop is positive and below the close. A qualifying target also exceeds the close with reward at least risk. ' +
      'Shares use all fires. A dash marks no target test. Distances include every numeric stop. Band cells show inside / tight / wide among distances, bounds inclusive. ' +
      'Bold marks an exact horizon match. Five sessions have no exact slot and † marks short for comparison.',
    byCard(['Limit', 'Usable stop', 'With target', 'In order', 'Qualifying', 'Distance n', 'Min', 'Median', 'Max',
      ...slots.map(k => k + ' ' + horizon(k) + 'd (' + pct(bands[k].min) + '–' + pct(bands[k].max) + ')')], (r, id) => {
      const limit = spec[keyOf(id)].limit;
      const ds = r.distances.slice().sort((a, z) => a - z);
      return [limit, part(r.valid, r.fires), r.targets, r.targets ? part(r.ordered, r.fires) : '—',
        r.targets ? part(r.qualified, r.fires) : '—', ds.length,
        ...[ds[0], median(ds), ds.at(-1)].map(x => pct(x)),
        ...slots.map(k => {
          const cell = ['inside', 'tight', 'wide'].map(a => pct(r.bands[k][a], ds.length)).join(' / ');
          return slotFor(limit) === k ? '**' + cell + '**' : limit === 5 && k === 'short' ? cell + ' †' : cell;
        })];
    }),
    '### Missing readings',
    'One primary reason per card and stock-night. A separate levels column counts fires without printable levels.',
    byCard(['Missing', 'Reason × stock-nights', 'Level gaps'], r => [n * b.symbols.length - r.total, list(r.missing), list(r.unavailable)]),
  ];
  return lines.join('\n\n');
}

export function render(result) {
  const { proof, game, full, ranks, audit: a, stamps, scores, version } = result;
  const first = full.sessions[0], last = full.sessions.at(-1);
  const fetched = [...stamps].sort();
  const unknown = a.indicated + a.unknown;
  const rate = b => part(b.coverage.nights.completeHits, b.coverage.nights.complete);
  return [
    '# Strategy card coverage at the close',
    '## In plain terms',
    '**Trend check first.** Cards 1v and 2 matched the evaluator on ' + proof.checked + ' stock-nights across ' +
      proof.nights + ' closes. ' + proof.readable + ' windows were readable and ' + proof.valid + ' verdicts valid. Differences — ' + proof.differences + '.',
    'On stock-nights with all 17 bases readable, at least one fired on **' + rate(game) + '** in the game and **' + rate(full) + '** on the list.',
    'Starting from cards 1 and 2, the biggest confirmed additions in the game were ' + orderText(game.order) +
      '. On the full list they were ' + orderText(full.order) + '.',
    'These are descriptive counts on development dates. Selection by coverage does not establish repeatability or profitability. ' +
      'Any later comparison of the selected cards needs fresh dates and a predeclared comparison set.',
    '## Which family first',
    'Each step adds the largest number of stock-nights still uncovered, starting with cards 1 and 2. ' +
      'Every previously selected card must have a measured miss. Outside counts new stock-nights in no trend or a downtrend. ' +
      'Nightly counts and level shares describe all fires for that card, including fires shared with another card.',
    'In order means a positive stop below the close and a target above it. A missing target cannot pass. ' +
      'Reward ≥ risk adds the one-to-one test. Cards designed without a target show only the stop check. ' +
      'Band shares use all numeric distances. Ten sessions match short, 60 match long, and † denotes a five-session comparison with short.',
    '### Full list', familyTable(full), '### Game list', familyTable(game),
    '## Scope and controls',
    'The reader is named in the two daily-bars guard lists (lines 47 and 99) and in DAILY_LIST_NAMERS (line 150). No pre-existing guard lines changed.',
    first + ' through ' + last + ' · list ' + version + ' · ' + proof.nights + ' closes. Files fetched ' +
      fetched[0] + ' through ' + fetched.at(-1) + ' on one completed-session basis. This is a later reconstruction. ' +
      'The Nov 17 count found 9.5% revisions on one earlier sample. These files cannot measure revisions against their original closes.',
    'Unmarked rows are price gates. Diversifier starts all cash, with no book filter. Contrarian omits the dated story. ' +
      'Only the 17 bases enter union and selection. v means the control beside each card. 17 uses volume ≥1.2× and 17l uses ≤1.2×. ' +
      'The game-only q rows apply today’s fundamental score ≥70 retrospectively and are approximate. ' +
      'Scores present — ' + scores.n + ', eligible — ' + scores.eligible + ', source dates — ' + (scores.dates.join(', ') || 'unavailable') + '.',
    table(['Card', 'Price trigger', 'Minimum', 'Limit', 'v control'], cards.map(c => [c.id, c.name, c.need, c.limit, c.control])),
    '14 After the report needs historical release dates and timing. Keep unknown timing missing. ' +
      '16 Steady climber dip needs 259 closes. Neither card nor its control enters this count.',
    'Each reading ends at its close. Raw windows use windowOf and exact stored splits. Strength uses date-matched split-derived closes through that night and the rounded computeRS change. ' +
      'Card 7 uses a one-bar histogram rise. Card 8 compares the ratio change with −10%. ' +
      'Card 11 prints only its fixed 5% stop. A later two-close exit cannot satisfy an entry band. Card 15 uses the full-list rank.',
    bookTables(game), bookTables(full),
    '## Source checks and exclusions',
    'Stock bars — ' + a.bars + '. Missing by reason — ' + list(a.lacked) + '. Missing before first appearance — ' + a.before +
      '. After first appearance — ' + sum(Object.values(a.gaps)) + ' missing bars across ' + Object.keys(a.gaps).length + ' stocks. No gap was bridged.',
    'Missing derived closes — ' + unknown + ' across ' + Object.keys(a.absent).length + ' stocks, among ' + a.bars +
      ' held bars (' + a.postFirst + ' after the first). Indicated — ' + a.indicated + ', unknown — ' + a.unknown + '. ' +
      'Strength windows reject every missing adjustment. Raw-only cards need no adjusted price.',
    'No alias remap. The backfill report records 214 GEFB, 212 MKCV and 171 HEIA rows ignored upstream. ' +
      'Missing canonical bars in the held files — ' + list(a.aliases) + '. Only mapped bars reach this reader.',
    'Quarantined windows include the entire disputed date span. Counted below are affected base-card readings, including split refusals on these dates. ' +
      'CMCSA, HON and SPGI have spin-off-like ratios. CBSH is an unconfirmed dividend. ENHA and MSGK have mismatched dates. ' +
      'Other exact splits use the app’s restatement. The stock histories contain ' + a.splits + ' exact split records.',
    table(['Stock', 'First date', 'Last date', 'Held bars in span', 'Base readings excluded'], Object.entries(disputed)
      .map(([s, span]) => [s, ...span, a.eventBars[s] ?? 0, a.excluded[s] ?? 0])),
    '## Nightly swing ranks',
    'The source column marks each session. Rebuilt ranks use swingOf and rankSwings. Stored ranks take precedence wherever held. The game control re-ranks game swings. ' +
      'Rank denominators follow the original list even when a disputed move later removes its stock from a card. ' +
      'Stored versus rebuilt rank differences — ' + sum(ranks.map(r => r.different)) + '.',
    table(['Session', 'Source', 'List ranked', 'Game ranked', 'Differences'], ranks.map(r => [
      r.day, r.source, r.count, r.game, r.source === 'stored' ? r.different : '—',
    ])),
    '## My reading',
    'For game coverage I would investigate ' + orderText(game.order) + '.  ',
    'On the same readable nights for every card the order is ' + orderText(game.common) + '.  ',
    'Before menu use, measure non-uptrend reach, usable stops and repeated alerts on fresh dates, then apply real book, story and as-of quality gates.',
  ].join('\n\n') + '\n';
}
