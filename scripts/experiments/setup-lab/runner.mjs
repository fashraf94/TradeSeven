// scripts/experiments/setup-lab/runner.mjs
//
// The offline setup lab, THE RUNNER: cards and the input in; where each card fires out. Counts only (rule 1): a fire's row
// says the stock, the night, the card and its version, and every reading the card used with its value. Nothing in it says
// what the price did afterwards, and nothing here reads a bar dated after the night it is judging.
//
// FOR EVERY CARD: how many fires, on how many stocks, per night (the median and the highest), by month, by liquidity tier
// and by sector; how many stock-nights could not be judged and why; how many fires are independent. ACROSS CARDS: how often
// two fire on the same stock and night.
//
// PER NIGHT is over the nights the card could be judged on: a night on which it could be judged for no stock at all (a
// 200-session average before mid October) is not a night of no fires, it is a night not known (rule 4). The table says
// how many nights were judged beside how many the input holds.
//
// A STOCK-NIGHT is every stock of the input on every night of the input. A stock with no bar that night could not be
// judged (`no_bar_tonight`): it is counted, never dropped.
//
// INDEPENDENT FIRES are marked by the scan's own rule (api/_utils/setupScan/case.js independenceOf, followed line by line):
// the first eligible fire of a stock counts and covers the stock through its scheduled settlement-sale session; the next to
// count is the first eligible one whose entry session is strictly after that; a covered fire neither extends the cover nor
// starts one. The schedule is the scan's own (schedule.js, called). What "eligible" means:
//   a card that names a levels rule   as in the scan: the levels exist and pass the scan's close check (levels.js checkAt,
//                                     called), and the calendar holds the schedule. The levels are the named rule's, made
//                                     by the scan's own functions from its own record of the stock and night; where that
//                                     rule gives none (the Chart view's rule speaks only where the evaluator finds a
//                                     Pullback and Resume), the fire has no levels and is not eligible, as a breakout alone
//                                     is not in the scan
//   a card that names none            there are no levels, so there is no close check to pass or fail: every fire whose
//                                     schedule the calendar holds is eligible. The cover and "strictly after" are unchanged
// Each card is marked on its own fires alone. The scan marks a stock across both patterns of one family; a card is one
// pattern, so its mark is the scan's only where the card's fires are the family's eligible ones.
//
// SAME INPUT, SAME ANSWER (rule 2): stocks in the input's order, nights oldest first, cards in the order given. No clock
// and no random order. The result carries the input's SHA-256, the lab's version and each card's version.

import { LAB_VERSION, RESULT, UNTESTED } from './constants.mjs';
import { answerOf, readingOf } from './readings.mjs';
import {
  ANSWERS, AVERAGE_LEVELS_RULE, averageLevelsFor, checkAt, DV1, evidenceFor, INDEPENDENCE_THROUGH, LEVELS_RULE, levelsFor, LIST_VERSION, scheduleOf, sectorFundOf, sectorIdOf,
} from './source.mjs';

/** The codes of a card's answer in the grid: one byte for every stock and night. */
export const CODE = Object.freeze({ [RESULT.no]: 0, [RESULT.fire]: 1, [RESULT.notJudged]: 2 });
const NOT_KNOWN = 'not_known';
/** Why a card that names a levels rule has no levels on a fire: the rule does not speak of this stock and night. */
export const RULE_SILENT = 'rule_gives_no_levels_here';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const bump = (tally, key, by = 1) => { tally[key] = (tally[key] ?? 0) + by; };

/** The levels of a fire, by the rule the card names: the scan's own functions on the scan's own record. */
function levelsOf(input, card, symbol, session) {
  const history = input.histories.get(symbol);
  const silent = { levels: null, levelsWhy: RULE_SILENT };
  if (card.levelsRule === LEVELS_RULE) {
    const { evidence, entry } = evidenceFor({ symbol, session, history, nights: input.nights });
    return evidence.ok && entry.verdict === 'valid' ? levelsFor({ answer: ANSWERS.setup, entry, session, symbol }) : silent;
  }
  if (card.levelsRule !== AVERAGE_LEVELS_RULE) throw new Error(`setup-lab runner: no way to the levels rule ${card.levelsRule}`);
  const fund = sectorFundOf(symbol);
  const { evidence, entry } = DV1.judge({ symbol, session, history, fundHistory: (fund && input.histories.get(fund)) ?? null, nights: input.nights });
  const { C, SMA_slow: average, ATR, swingHigh } = entry.facts;
  return evidence.ok && [C, average, ATR, swingHigh].every(isNum) ? averageLevelsFor({ answer: ANSWERS.setup, entry }) : silent;
}

/**
 * The independence mark of one fire (see the header). `prior`: the stock's latest fire of this card that counts, or null.
 * The four lines are case.js independenceOf's, with `prior.through` for its `prior.independence.through`.
 */
export function independenceOf({ eligible, schedule, prior }) {
  const covered = Boolean(prior && schedule && schedule.entrySession <= prior.through);
  const counts = eligible && !covered;
  return { counts, eligible, first: covered ? prior.night : null, through: counts ? schedule[INDEPENDENCE_THROUGH] : covered ? prior.through : null };
}

const emptyTally = (nights) => ({
  fires: 0, no: 0, notJudged: 0, byWhy: {}, perNight: new Int32Array(nights), judgedPerNight: new Int32Array(nights), stocks: new Set(), byMonth: {}, byTier: {}, bySector: {},
  eligible: 0, independent: 0, withLevels: 0,
});

/**
 * Run cards over the input.
 * @param {object} input input.mjs loadInput's or inputOf's
 * @param {object[]} cards cards.mjs cardOf's
 * @param {{ rows?: boolean, grid?: boolean, stocks?: string[] }} [o] `rows: false` keeps the counts and drops the fire rows;
 *   `grid: true` also keeps every card's answer for every stock and night (one byte each, CODE); `stocks`: a part of the
 *   input's stocks, in the input's order
 */
export function runCards(input, cards, { rows = true, grid = false, stocks = input.stocks } = {}) {
  const { sessions } = input;
  const N = sessions.length;
  const tier = readingOf('liquidity_tier', 'runner');
  const tallies = cards.map(() => emptyTally(N));
  const grids = grid ? cards.map(() => new Uint8Array(stocks.length * N)) : null;
  const together = cards.map(() => new Int32Array(cards.length));
  const fires = [];
  const fired = [];

  stocks.forEach((symbol, at) => {
    const stock = input.reader(symbol);
    const sector = sectorIdOf(symbol) ?? NOT_KNOWN;
    const priors = cards.map(() => null);
    for (let i = 0; i < N; i += 1) {
      fired.length = 0;
      for (let c = 0; c < cards.length; c += 1) {
        const card = cards[c];
        const tally = tallies[c];
        const answer = card.judge(input, stock, i);
        if (grids) grids[c][at * N + i] = CODE[answer.result];
        if (answer.result === RESULT.notJudged) { tally.notJudged += 1; bump(tally.byWhy, answer.why); continue; }
        tally.judgedPerNight[i] += 1;
        if (answer.result === RESULT.no) { tally.no += 1; continue; }
        fired.push(c);
        const night = sessions[i];
        const schedule = scheduleOf(night);
        const { levels, levelsWhy } = card.levelsRule === null ? { levels: null, levelsWhy: null } : levelsOf(input, card, symbol, night);
        const closeCheck = levels === null ? null : checkAt(levels.close, levels);
        const eligible = schedule !== null && (card.levelsRule === null || closeCheck?.passed === true);
        const independence = independenceOf({ eligible, schedule, prior: priors[c] });
        if (independence.counts) priors[c] = { night, through: independence.through };
        const liquidity = tier.cell(input, stock, i);
        tally.fires += 1;
        tally.perNight[i] += 1;
        tally.stocks.add(symbol);
        bump(tally.byMonth, night.slice(0, 7));
        bump(tally.byTier, liquidity.why ? NOT_KNOWN : liquidity.v);
        bump(tally.bySector, sector);
        if (levels !== null) tally.withLevels += 1;
        if (eligible) tally.eligible += 1;
        if (independence.counts) tally.independent += 1;
        if (rows) {
          fires.push({
            card: card.id,
            version: card.version,
            symbol,
            night,
            readings: Object.fromEntries(card.used.map((u, n) => [u.name, answerOf(u.reading, answer.cells[n], sessions)])),
            ...(card.levelsRule === null ? {} : { levelsRule: card.levelsRule, levels, levelsWhy, closeCheckPassed: closeCheck === null ? null : closeCheck.passed }),
            independence: { eligible: independence.eligible, counts: independence.counts, coveredBy: independence.first },
          });
        }
      }
      for (const a of fired) for (const b of fired) together[a][b] += 1;
    }
    input.release(symbol);
  });

  return {
    meta: {
      lab: LAB_VERSION,
      input: input.source,
      listVersion: LIST_VERSION,
      nights: { first: sessions[0], last: sessions[N - 1], count: N },
      stocks: stocks.length,
      stockNights: stocks.length * N,
      cards: cards.map((c) => ({ id: c.id, version: c.version, family: c.doc.family, archetype: c.doc.archetype, name: c.doc.name, status: UNTESTED, levelsRule: c.levelsRule, parent: c.doc.parent ?? null })),
    },
    stocks: [...stocks],
    fires,
    tallies,
    together,
    grids,
  };
}

const sorted = (tally) => Object.fromEntries(Object.entries(tally).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
const byCount = (tally) => Object.fromEntries(Object.entries(tally).sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1)));

/** The median of whole numbers: the middle one, or the mean of the middle two. */
export function medianOf(values) {
  const v = [...values].sort((a, b) => a - b);
  if (v.length === 0) return null;
  const mid = v.length >> 1;
  return v.length % 2 === 1 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
}

/**
 * The tables of a run: for every card its counts, and across cards how often two fire together. Every table carries the
 * input's SHA-256, the lab's version and the card's version (rule 2), and says the card is untested (rule 6).
 */
export function tablesOf(run) {
  const { meta } = run;
  const stamp = { lab: meta.lab, inputSha256: meta.input?.sha256 ?? null, listVersion: meta.listVersion };
  const cards = meta.cards.map((card, c) => {
    const t = run.tallies[c];
    // a night counts when the card could be judged on it for at least one stock
    const perNight = [...t.perNight].filter((_, i) => t.judgedPerNight[i] > 0);
    return {
      ...stamp,
      card: card.id,
      version: card.version,
      name: card.name,
      family: card.family,
      archetype: card.archetype,
      parent: card.parent,
      status: UNTESTED,
      stockNights: meta.stockNights,
      fires: t.fires,
      distinctStocks: t.stocks.size,
      firesPerNight: { median: medianOf(perNight), highest: perNight.length > 0 ? Math.max(...perNight) : null, nightsWithAFire: perNight.filter((n) => n > 0).length, nightsJudged: perNight.length, nights: t.perNight.length },
      byMonth: sorted(t.byMonth),
      byLiquidityTier: byCount(t.byTier),
      bySector: byCount(t.bySector),
      judgedNo: t.no,
      couldNotBeJudged: { total: t.notJudged, byWhy: byCount(t.byWhy) },
      independent: { levelsRule: card.levelsRule, firesWithLevels: card.levelsRule === null ? null : t.withLevels, eligible: t.eligible, independent: t.independent },
    };
  });
  const together = [];
  for (let a = 0; a < cards.length; a += 1) {
    for (let b = a + 1; b < cards.length; b += 1) {
      if (run.together[a][b] > 0) together.push({ a: `${cards[a].card}@${cards[a].version}`, b: `${cards[b].card}@${cards[b].version}`, both: run.together[a][b], aFires: cards[a].fires, bFires: cards[b].fires });
    }
  }
  together.sort((x, y) => y.both - x.both || (x.a < y.a ? -1 : x.a > y.a ? 1 : x.b < y.b ? -1 : 1));
  return { ...stamp, nights: meta.nights, stocks: meta.stocks, stockNights: meta.stockNights, cards, together };
}

const row = (cells) => `| ${cells.join(' | ')} |`;
const tallyLine = (tally) => Object.entries(tally).map(([k, n]) => `${k} ${n}`).join(', ') || 'none';

/** The tables as a page a person reads. Counts only. */
export function renderTables(tables) {
  const out = [
    '# Where the cards fire',
    '',
    `Input SHA-256 \`${tables.inputSha256}\`. Lab \`${tables.lab}\`. List \`${tables.listVersion}\`.`,
    `${tables.stocks} stocks on ${tables.nights.count} nights (${tables.nights.first} to ${tables.nights.last}): ${tables.stockNights} stock-nights.`,
    '',
    `Every card here is ${UNTESTED}. These are counts of where a card fires. Nothing here says what happened afterwards.`,
    '',
    row(['Card', 'Version', 'Fires', 'Stocks', 'Nights judged', 'Per judged night: median', 'Per judged night: highest', 'Judged, no', 'Could not be judged', 'Independent fires']),
    row(['---', '---', '---', '---', '---', '---', '---', '---', '---', '---']),
    ...tables.cards.map((c) => row([c.card, c.version, c.fires, c.distinctStocks, c.firesPerNight.nightsJudged, c.firesPerNight.median, c.firesPerNight.highest, c.judgedNo, c.couldNotBeJudged.total, c.independent.independent])),
    '',
  ];
  for (const c of tables.cards) {
    out.push(
      `## ${c.card}, version ${c.version}: ${c.name}`,
      '',
      `${UNTESTED}. Family ${c.family}, for ${c.archetype}.${c.parent ? ` A variant of ${c.parent.id}, version ${c.parent.version}.` : ''} Input SHA-256 \`${c.inputSha256}\`, lab \`${c.lab}\`.`,
      '',
      `- Fires: ${c.fires} on ${c.distinctStocks} stocks, on ${c.firesPerNight.nightsWithAFire} of the ${c.firesPerNight.nightsJudged} nights the card could be judged on (the input holds ${c.firesPerNight.nights}).`,
      `- Per night it could be judged on: median ${c.firesPerNight.median}, highest ${c.firesPerNight.highest}.`,
      `- By month: ${tallyLine(c.byMonth)}.`,
      `- By liquidity tier: ${tallyLine(c.byLiquidityTier)}.`,
      `- By sector: ${tallyLine(c.bySector)}.`,
      `- Judged, and the answer was no: ${c.judgedNo}.`,
      `- Could not be judged: ${c.couldNotBeJudged.total} (${tallyLine(c.couldNotBeJudged.byWhy)}).`,
      `- Independent fires: ${c.independent.independent} of ${c.independent.eligible} eligible${c.independent.levelsRule ? ` (levels rule ${c.independent.levelsRule}: ${c.independent.firesWithLevels} fires have levels)` : ' (no levels rule: every fire with a schedule is eligible)'}.`,
      '',
    );
  }
  out.push('## Two cards on the same stock and night', '');
  if (tables.together.length === 0) out.push('No two cards fired on the same stock and night.');
  else out.push(row(['Card', 'Card', 'Both fired', 'First fired', 'Second fired']), row(['---', '---', '---', '---', '---']), ...tables.together.map((t) => row([t.a, t.b, t.both, t.aFires, t.bFires])));
  out.push('');
  return out.join('\n');
}
