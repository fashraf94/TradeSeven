// scripts/experiments/setup-scan-2026/summary.mjs
//
// Beta task 5.2, session 2, WHAT THE REPORT COUNTS, pure: from every stock-night's brief (compute.mjs briefOf) and every
// case. Fixed before the read:
//
//   nights         a night no stock could be judged on (the first 54 of the year, for want of 55 sessions) is said apart and
//                  is in no "a night" figure
//   three views    all: every setup. eligible: it passed the check at the signal close (a breakout has no levels, so it
//                  never does). independent: the ones that count (case.js). The step from all to eligible is the check, the
//                  step from eligible to independent is the overlap
//   groups         a stock's house sector; its liquidity tier and its daily-swing third that night, from the row's own
//                  readings, which withhold a number that cannot be trusted: that is the group "not known"
//   swing thirds   the list rank of the daily swing, 0 to 100: up to 33.3, up to 66.7, above
//   outcomes       only of setups found through 20 Aug 2026. A later case with any outcome on it stops the summary. After
//                  that date not even "followed" is said: it rests on the next morning's open
//   averages       a broken case has no result and is in none. Independent cases first, all cases beside

import { CARD_COUNT, OUTCOME_LAST_BAR, OUTCOME_LAST_SIGNAL, stateOf } from './source.mjs';
import { BLOCK_SESSIONS, DRAWS, LEVEL, rangeOf, spreadOf } from './ranges.mjs';

const SETUP = 'setup';
const NOT_JUDGED = 'not_judged';
const NOT_KNOWN = 'not known';
export const THIRDS = Object.freeze(['lowest third', 'middle third', 'highest third']);
export const thirdOf = (rank) => (rank === null ? NOT_KNOWN : rank * 3 <= 100 ? THIRDS[0] : rank * 3 <= 200 ? THIRDS[1] : THIRDS[2]);
const VIEWS = Object.freeze({ all: () => true, eligible: (c) => c.independence.eligible, independent: (c) => c.independence.counts });

const add = (map, key, by = 1) => map.set(key, (map.get(key) ?? 0) + by);
const sorted = (map) => Object.fromEntries([...map].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)));
const tally = (list, keyOf) => { const m = new Map(); for (const x of list) add(m, keyOf(x)); return sorted(m); };
const share = (part, whole) => (whole === 0 ? null : part / whole);

/** Setups a night over the judged nights, for the whole list and for each group of a kind. */
function howOften({ briefs, cases, nights }) {
  const at = new Map(nights.map((d, i) => [d, i]));
  const kinds = { list: () => 'every stock', sector: (b) => b.sector ?? NOT_KNOWN, tier: (b) => b.tier ?? NOT_KNOWN, third: (b) => thirdOf(b.rank) };
  const out = Object.fromEntries(Object.keys(kinds).map((k) => [k, new Map()]));
  const groupsOf = (b) => Object.entries(kinds).map(([kind, keyOf]) => {
    const key = keyOf(b);
    if (!out[kind].has(key)) out[kind].set(key, { judged: 0, ...Object.fromEntries(Object.keys(VIEWS).map((v) => [v, new Array(nights.length).fill(0)])) });
    return out[kind].get(key);
  });
  const setups = new Map();
  for (const b of briefs) {
    if (b.answer === NOT_JUDGED) continue;
    for (const g of groupsOf(b)) g.judged += 1;
    if (b.answer === SETUP) setups.set(`${b.session}_${b.symbol}`, b);
  }
  for (const c of cases) {
    const b = setups.get(`${c.signalSession}_${c.symbol}`);
    if (!b) throw new Error(`setup-scan-2026: ${c.id} has no row that is a setup`);
    for (const g of groupsOf(b)) for (const [v, holds] of Object.entries(VIEWS)) if (holds(c)) g[v][at.get(c.signalSession)] += 1;
  }
  if (setups.size !== cases.length) throw new Error('setup-scan-2026: a setup has no case');
  const shown = (g) => ({ judged: g.judged, ...Object.fromEntries(Object.keys(VIEWS).map((v) => { const total = g[v].reduce((a, b) => a + b, 0); return [v, { total, share: share(total, g.judged), perNight: spreadOf(g[v]) }]; })) });
  return Object.fromEntries(Object.entries(out).map(([kind, m]) => [kind, Object.fromEntries([...m].sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, g]) => [k, shown(g)]))]));
}

const notJudgedOf = (briefs) => {
  const none = briefs.filter((b) => b.answer === NOT_JUDGED);
  return { stockNights: briefs.length, notJudged: none.length, share: share(none.length, briefs.length), by: tally(none, (b) => `${b.whyBy}: ${b.why}`) };
};

/** Which side of 3% to 8% the stop falls on, at the signal close. */
const bandOf = (cases) => {
  const held = cases.filter((c) => c.stopBand !== null);
  return { setups: cases.length, withStop: held.length, noStop: cases.length - held.length, sides: Object.fromEntries(['below', 'inside', 'above'].map((s) => [s, held.filter((c) => c.stopBand.side === s).length])) };
};

/** What was compared, how often it was exactly equal, and how often plain arithmetic would have answered otherwise. */
const tieLine = (list) => ({ compared: list.length, ...tally(list.filter((t) => t?.at?.length), (t) => t.at.join('+')), floatingWouldDiffer: list.filter((t) => t && !t.agrees).length });

const ended = (c, kind) => c.ending?.kind === kind;
const KINDS = Object.freeze(['stop', 'time_limit', 'broken']);

/** How a set of cases found through 20 Aug ended. */
export function endingsOf(cases) {
  const followed = cases.filter((c) => c.followed === true);
  if (followed.some((c) => stateOf(c) !== 'ended')) throw new Error('setup-scan-2026: a followed case has no ending');
  const of = (kind) => followed.filter((c) => ended(c, kind));
  return {
    cases: cases.length,
    notFollowed: tally(cases.filter((c) => c.followed === false), (c) => c.notFollowedWhy),
    fillCheckFailed: tally(cases.filter((c) => c.fillCheck?.result === 'failed'), (c) => c.fillCheck.failed.join('+')),
    fillCheckNotJudged: tally(cases.filter((c) => c.fillCheck?.result === 'not_judged'), (c) => c.fillCheck.why),
    followed: followed.length,
    endings: Object.fromEntries(KINDS.map((k) => [k, of(k).length])),
    holdSessions: Object.fromEntries(KINDS.map((k) => [k, spreadOf(of(k).map((c) => c.ending.holdSessions))])),
    stopsBySession: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i, of('stop').filter((c) => c.ending.holdSessions === i).length])),
    brokenWhy: tally(of('broken'), (c) => c.ending.why),
    // a close below the stop had come, and the sale session after it broke: no sale, so no result, but not an unknown one
    brokenAfterStopClose: of('broken').filter((c) => c.ending.stopCloseOn !== null).length,
    timeLimitSaleMissing: tally(of('time_limit').filter((c) => c.ending.sale.price === null), (c) => c.ending.sale.why),
    timeLimitDueCloseBelowStop: of('time_limit').filter((c) => c.ending.dueCloseBelowStop).length,
  };
}

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
/** The results of a set of cases, apart from its endings: the sale's (every stop and time limit with a sale price), then the due close's. */
const MEASURES = Object.freeze({
  salePerRisk: { of: (c) => (ended(c, 'stop') || ended(c, 'time_limit') ? c.ending.sale.perRisk : null) },
  stopPerRisk: { of: (c) => (ended(c, 'stop') ? c.ending.sale.perRisk : null) },
  timeLimitPerRisk: { of: (c) => (ended(c, 'time_limit') ? c.ending.sale.perRisk : null) },
  timeLimitDueClosePerRisk: { of: (c) => (ended(c, 'time_limit') ? c.ending.dueClose.perRisk : null) },
  saleAgainstFund: { of: (c) => (ended(c, 'stop') || ended(c, 'time_limit') ? c.ending.sale.relative : null) },
  stopAgainstFund: { of: (c) => (ended(c, 'stop') ? c.ending.sale.relative : null) },
  timeLimitAgainstFund: { of: (c) => (ended(c, 'time_limit') ? c.ending.sale.relative : null) },
  timeLimitDueCloseAgainstFund: { of: (c) => (ended(c, 'time_limit') ? c.ending.dueClose.relative : null) },
});
/** The shares of the followed cases that ended each way, as 0s and 1s to resample. */
const SHARES = Object.freeze(Object.fromEntries(KINDS.map((k) => [k, (c) => (c.followed === true ? Number(ended(c, k)) : null)])));

function resultsOf(cases, sessions, options) {
  const symbols = [...new Set(cases.map((c) => c.symbol))].sort();
  const session = new Map(sessions.map((d, i) => [d, i]));
  const stock = new Map(symbols.map((s, i) => [s, i]));
  const both = (valueOf, stat) => {
    const items = cases.map((c) => ({ c, value: valueOf(c) })).filter((x) => isNumber(x.value));
    return {
      blocks: rangeOf({ items: items.map(({ c, value }) => ({ unit: session.get(c.signalSession), value })), units: sessions.length, stat, by: 'blocks' }, options),
      stocks: rangeOf({ items: items.map(({ c, value }) => ({ unit: stock.get(c.symbol), value })), units: symbols.length, stat, by: 'stocks' }, options),
    };
  };
  const result = {};
  for (const [name, { of }] of Object.entries(MEASURES)) {
    const values = cases.map(of).filter(isNumber);
    result[name] = { ...spreadOf(values), aboveZero: share(values.filter((v) => v > 0).length, values.length), ranges: { mean: both(of, 'mean'), median: both(of, 'median') } };
  }
  const finished = cases.filter((c) => ended(c, 'stop') || ended(c, 'time_limit'));
  // finished cases with no result, at each of the two moments: the stock's own price could not be used, or its fund's could not
  const without = (list, at) => ({
    risk: tally(list.filter((c) => c.ending[at].perRisk === null), (c) => c.ending[at].why),
    fund: tally(list.filter((c) => c.ending[at].relative === null), (c) => (c.ending[at].price === null ? `the stock: ${c.ending[at].why}` : `the fund: ${c.ending[at].fund.why}`)),
  });
  return {
    values: result,
    without: { sale: without(finished, 'sale'), dueClose: without(finished.filter((c) => ended(c, 'time_limit')), 'dueClose') },
    shares: Object.fromEntries(Object.entries(SHARES).map(([k, of]) => [k, both(of, 'mean')])),
    stopHold: both((c) => (ended(c, 'stop') ? c.ending.holdSessions : null), 'median'),
  };
}

/** Our setups beside the card count's valid verdicts on the same stock-nights, each difference by its cause. */
function cardCountGap(briefs) {
  const valid = briefs.filter((b) => b.card.verdict === 'valid');
  const setups = briefs.filter((b) => b.answer === SETUP);
  return {
    recorded: CARD_COUNT,
    here: { stockNights: briefs.length, readable: briefs.filter((b) => b.card.readable).length, valid: valid.length },
    setups: setups.length,
    both: valid.filter((b) => b.answer === SETUP).length,
    onlyCardCount: tally(valid.filter((b) => b.answer !== SETUP), (b) => (b.answer === NOT_JUDGED ? `${b.whyBy}: ${b.why}` : `judged here: ${b.failed}`)),
    onlyHere: tally(setups.filter((b) => b.card.verdict !== 'valid'), (b) => b.card.why ?? `judged there: ${b.card.verdict}`),
  };
}

/** Phase 0's causes that this file can count over the whole list, from the rows alone. */
const causesOf = (briefs) => {
  const judged = (b) => b.verdict === 'valid' || b.verdict === 'invalid';
  const by = (whyBy, more = () => true) => briefs.filter((b) => b.whyBy === whyBy && more(b));
  return {
    D4: { rows: by('splits', (b) => b.splits[1] + b.splits[2] > 0).length, onIndicated: by('splits', (b) => b.splits[1] > 0).length, onUnknown: by('splits', (b) => b.splits[2] > 0).length },
    D5: { rows: briefs.filter((b) => (b.whyBy === 'not_trusted' || (b.whyBy === 'splits' && b.splits[0] > 0)) && judged(b)).length, notTrusted: tally(by('not_trusted', judged), (b) => b.symbol), exactSplit: by('splits', (b) => b.splits[0] > 0 && judged(b)).length },
    D6: { rows: by('not_trusted', (b) => b.span !== null).length, stocks: tally(by('not_trusted', (b) => b.span !== null), (b) => b.symbol) },
  };
};

const readingsOf = (briefs) => {
  const names = new Map();
  for (const b of briefs) for (const [name, why] of Object.entries(b.withheld)) { if (!names.has(name)) names.set(name, new Map()); add(names.get(name), why); }
  return Object.fromEntries([...names].sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, why]) => { const by = sorted(why); const none = Object.values(by).reduce((a, b) => a + b, 0); return [name, { held: briefs.length - none, none, by }]; }));
};

/** Outcomes may be on a case found through 20 Aug only, and on no price after 8 Sep. Throws otherwise. */
export function assertFenced(cases) {
  for (const c of cases) {
    const dates = [c.fillCheck?.session, c.ending?.session, c.ending?.sale?.session, c.ending?.dueClose?.session].filter(Boolean);
    if (c.signalSession > OUTCOME_LAST_SIGNAL && (c.fillCheck !== null || c.ending !== null || c.followed === true)) throw new Error(`setup-scan-2026: ${c.id} carries an outcome past the fence`);
    if (dates.some((d) => d > OUTCOME_LAST_BAR)) throw new Error(`setup-scan-2026: ${c.id} was measured past the fence`);
  }
}

/**
 * The whole summary.
 * @param {{ briefs: object[], cases: object[], sessions: string[], marks?: object, steps?: object }} a every stock-night of
 *   `sessions`, and every case; the closes on a mark (compute.mjs marksOf) and the unseen price steps (steps.mjs)
 * @param {object} [options] the ranges' draws, seed and level (ranges.mjs)
 */
export function summaryOf({ briefs, cases, sessions, marks = null, steps = null }, options) {
  assertFenced(cases);
  const judgedOn = new Map();
  for (const b of briefs) if (b.answer !== NOT_JUDGED) add(judgedOn, b.session);
  const nights = sessions.filter((d) => judgedOn.has(d));
  const onJudged = briefs.filter((b) => judgedOn.has(b.session));
  const signalNights = nights.filter((d) => d <= OUTCOME_LAST_SIGNAL);
  const through = cases.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL);
  const views = { independent: through.filter(VIEWS.independent), all: through };
  const walked = through.filter((c) => c.ending !== null);
  const levelled = cases.filter((c) => c.levels !== null);
  const outcomes = Object.fromEntries(Object.entries(views).map(([v, list]) => [v, { ...endingsOf(list), ...resultsOf(list, signalNights, options) }]));
  const drawn = Object.values(outcomes).flatMap((o) => [...Object.values(o.values).flatMap((v) => Object.values(v.ranges)), ...Object.values(o.shares), o.stopHold]).flatMap((r) => [r.blocks, r.stocks]);
  return {
    scope: { nights: sessions.length, from: sessions[0], to: sessions.at(-1), judgedNights: nights.length, firstJudged: nights[0] ?? null, stockNights: briefs.length, outcomeNights: signalNights.length, outcomesThrough: { signal: OUTCOME_LAST_SIGNAL, price: OUTCOME_LAST_BAR }, ranges: { blockSessions: BLOCK_SESSIONS, draws: options?.draws ?? DRAWS, level: options?.level ?? LEVEL, outcomeNights: signalNights.length, mostEmptyDraws: Math.max(0, ...drawn.map((r) => r?.empty ?? 0)) } },
    judgedANight: spreadOf(nights.map((d) => judgedOn.get(d))),
    howOften: howOften({ briefs, cases, nights }),
    patterns: tally(briefs.filter((b) => b.answer === SETUP), (b) => b.patterns.join('+')),
    nothingYet: tally(briefs.filter((b) => b.answer === 'nothing_yet'), (b) => b.failed),
    notJudged: { onJudgedNights: notJudgedOf(onJudged), onEveryNight: notJudgedOf(briefs) },
    closeCheck: { withLevels: levelled.length, noLevels: tally(cases.filter((c) => c.levels === null), (c) => c.levelsWhy), passed: levelled.filter((c) => c.closeCheck.passed === true).length, failed: tally(levelled.filter((c) => c.closeCheck.passed !== true), (c) => c.closeCheck.failed.join('+')) },
    stopBand: Object.fromEntries(Object.entries(VIEWS).map(([v, holds]) => [v, bandOf(cases.filter(holds))])),
    outcomes,
    ties: {
      closeCheck: tieLine(levelled.map((c) => c.closeCheck.tie)),
      // the 20-session high reached exactly: no target is left above it (setupLevels.js); both are kept prices, so equal is exact
      closeAtHigh: { compared: levelled.length, equal: levelled.filter((c) => c.levels.close === c.levels.high).length },
      stopBand: tieLine(cases.filter((c) => c.stopBand !== null).map((c) => c.stopBand.tie)),
      fillCheck: tieLine(through.filter((c) => c.fillCheck?.price).map((c) => c.fillCheck.tie)),
      fillAtTarget: { compared: through.filter((c) => c.fillCheck?.price).length, equal: through.filter((c) => c.fillCheck?.price && c.fillCheck.price === c.levels.target).length },
      stopTrigger: { closes: walked.reduce((n, c) => n + c.ending.holdSessions + (ended(c, 'broken') ? 0 : 1), 0), at: walked.flatMap((c) => c.ending.ties).filter((t) => t.at.length > 0).length, floatingWouldDiffer: walked.flatMap((c) => c.ending.ties).filter((t) => !t.agrees).length },
      marks,
    },
    steps,
    cardCount: cardCountGap(briefs),
    causes: causesOf(briefs),
    readings: readingsOf(onJudged),
  };
}
