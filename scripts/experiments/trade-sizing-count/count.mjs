// scripts/experiments/trade-sizing-count/count.mjs
//
// Beta task 6.2, session 2, THE OFFLINE COUNT (Phase 0 question 10; Astra's A9): of the setups the scan would keep on the
// saved 2026 prices, how many the sizing rule gives a size and how many are Follow it only, by reason. COUNTS ONLY: no
// size in dollars, no price path, no outcome. PURE: no file, no clock, no network; file.mjs reads the saved file and
// run.mjs writes the tables.
//
// THE SETUPS are the scan's own cases, made by each family's own plan of a night (families.js), every night in order,
// with `outcomes: false`: the plan makes rows and cases and follows nothing. A case carries nothing of the night's
// whole-list facts (the swing rank, the liquidity tier, the sector fund's move sit on the row, not on the case), so the
// plan is handed none, and the case is the same (count.test.js holds that on a row made with them).
//
// NOTHING DATED AFTER A SETUP'S SIGNAL NIGHT IS READ. The case is the plan's on that night; the 61 bars behind the
// worst fall and the 20 sessions of dollar volume end on it (task 5.1's own `windowOf` and `dollarVolumeOf`); the book is
// empty. count.test.js rewrites every later bar and gets the same count.
//
// EACH SETUP IS SIZED SIX TIMES, on an empty book of the practice book's starting capital, valued on the signal night:
// the low and the standard option, each with
//   cost_unknown   the saved file holds no company size, so no stock's cost is known: THE PRODUCT'S ANSWER (A9), Follow it only
//   no_cost        the cost taken as nothing, on both sides
//   widest_cost    the cost taken as the book's widest tier, on both sides
// Neither of the last two makes a stock eligible in the product: they show what the rest of the rule would say.
// The plan's health is "not checked yet" (ruling 9: it passes) and no report date is known (ruling 2: stated, sizing
// allowed), as on the night a setup is found.
//
// A REASON'S LINE is its code, with what tells two cases of one code apart: its basis (the signal close or the price
// paid), its limit, or why. A setup with several reasons is counted once under its FIRST, in the rule's own order
// (`first`: these add up to the setups that are Follow it only), and once under each (`any`).

import {
  FAMILIES, IDEA_BOOK_STARTING_CAPITAL_USD, MANDATE_FRICTION_TIERS, MONEY_ANSWERS,
  dollarVolumeOf, sectorFundOf, sizeTradeOf, splitAnswerAt, windowOf, windowRefusalOf,
} from './source.mjs';

export const COUNT_VERSION = 'trade-sizing-count/v1';
/** The last night of the saved file: one read through any other night is refused by its loader. */
export const LAST_NIGHT = '2026-12-18';
/** What each case is stamped with as `createdAt`: the scan's plan asks for a time. No clock is read and no count rests on it. */
export const COMPUTED_AT = '2026-12-24T12:00:00.000Z';
/** The bars behind the worst fall: 60 falls need 61 sessions, the signal night the newest. */
export const FALL_BARS = 61;
export const OPTIONS = Object.freeze(['low', 'standard']);
export const FAMILY_NAMES = Object.freeze(FAMILIES.map((f) => f.family));

const bpsOf = (tier) => tier.slippageBps + tier.spreadProxyBps;
/** The book's widest named cost tier. `unknown` is not a tier a holding may enter with (fills.js): it is left out. */
const [WIDEST_NAME, WIDEST] = Object.entries(MANDATE_FRICTION_TIERS).filter(([name]) => name !== 'unknown').reduce((a, b) => (bpsOf(b[1]) > bpsOf(a[1]) ? b : a));

/** The three cost cases, in the order they are shown. */
export const COST_CASES = Object.freeze({
  cost_unknown: Object.freeze({ tier: null, known: false }),
  no_cost: Object.freeze({ tier: Object.freeze({ capTier: 'no_cost', slippageBps: 0, spreadProxyBps: 0 }), known: true }),
  widest_cost: Object.freeze({ tier: Object.freeze({ capTier: WIDEST_NAME, slippageBps: WIDEST.slippageBps, spreadProxyBps: WIDEST.spreadProxyBps }), known: true }),
});
export const COST_CASE_NAMES = Object.freeze(Object.keys(COST_CASES));

const HEALTH = Object.freeze({ state: 'not_checked', checkOwed: false });
const REPORT = Object.freeze({ known: false });

/** An empty book of the practice book's starting capital, valued on `session`. */
export const emptyBookOn = (session) => ({ equityCents: IDEA_BOOK_STARTING_CAPITAL_USD * 100, freeCashCents: IDEA_BOOK_STARTING_CAPITAL_USD * 100, marksSession: session, positions: [] });

/**
 * The price inputs of one sizing, from sessions on or before the signal night: task 5.1's own window of 61 sessions and
 * its 20-session dollar volume, and whether the scan's own gate finds a "not trusted" date inside the 61.
 */
export function pricesOf({ symbol, history, session, nights }) {
  const fallWindow = windowOf(history, session, FALL_BARS, nights);
  let fallWindowTrusted = null;
  if (fallWindow.ok) {
    const answers = new Map(fallWindow.sessions.map((d) => [d, splitAnswerAt(history, d, nights)]));
    const refusal = windowRefusalOf({ symbol, history, evidence: { ok: true, bars: fallWindow.sessions.map((date) => ({ date })) }, answers });
    fallWindowTrusted = refusal?.why !== 'not_trusted';
  }
  return { fallWindow, fallWindowTrusted, dollarVolume: dollarVolumeOf(history, session, nights) };
}

/** The six answers of one kept setup: cost case → option → the rule's answer at the choice. */
export function answersOf({ kase, prices }) {
  const book = emptyBookOn(kase.signalSession);
  return Object.fromEntries(COST_CASE_NAMES.map((name) => [
    name,
    Object.fromEntries(OPTIONS.map((option) => [option, sizeTradeOf({ setup: kase, option, book, prices, cost: COST_CASES[name], health: HEALTH, report: REPORT })])),
  ]));
}

/** A reason as the line it is counted on (see the header). */
export function lineOf(reason) {
  const parts = [reason.code];
  if (typeof reason.basis === 'string') parts.push(`on ${reason.basis}`);
  if (typeof reason.limit === 'string') parts.push(reason.limit);
  if (typeof reason.because === 'string') parts.push(reason.because);
  if (Array.isArray(reason.failed)) parts.push(reason.failed.join('+'));
  if (Array.isArray(reason.fields)) parts.push(reason.fields.join('+'));
  return parts.join(': ');
}

/** What is counted of one answer. */
export function readingOf(answer) {
  const lines = answer.money.reasons.map(lineOf);
  return { answer: answer.money.answer, sized: answer.money.answer === MONEY_ANSWERS.sized, first: lines[0] ?? null, lines: [...new Set(lines)], binding: answer.binding, stated: [...answer.stated] };
}

const blankLines = () => ({ setups: 0, sized: 0, followOnly: 0, other: 0, first: {}, any: {}, binding: {}, stated: {} });
const bump = (map, key, by = 1) => { map[key] = (map[key] ?? 0) + by; };

function addReading(lines, reading) {
  lines.setups += 1;
  if (reading.sized) { lines.sized += 1; bump(lines.binding, reading.binding); }
  else if (reading.answer === MONEY_ANSWERS.followOnly) { lines.followOnly += 1; bump(lines.first, reading.first); for (const line of reading.lines) bump(lines.any, line); }
  else lines.other += 1; // locked or not asked: neither can happen for a kept setup and an offered option
  for (const code of reading.stated) bump(lines.stated, code);
}

const blankFamily = () => ({
  setups: 0,
  independent: 0,
  // the scan's own answers on the signal close, as each case holds them
  closeCheck: { passed: 0, failed: 0, noLevels: 0 },
  scanBand: { inside: 0, below: 0, above: 0, none: 0 },
  sizings: Object.fromEntries(COST_CASE_NAMES.map((name) => [name, Object.fromEntries(OPTIONS.map((option) => [option, { all: blankLines(), independent: blankLines() }]))])),
});

/** A tally with nothing counted. */
export const blankTally = () => ({ stocks: 0, families: Object.fromEntries(FAMILY_NAMES.map((name) => [name, blankFamily()])) });

/** One kept setup and its six answers, added to its family's tally. */
export function addSetup(family, { kase, answers }) {
  const counts = kase.independence.counts === true;
  family.setups += 1;
  if (counts) family.independent += 1;
  bump(family.closeCheck, kase.levels === null ? 'noLevels' : kase.closeCheck.passed === true ? 'passed' : 'failed');
  bump(family.scanBand, kase.stopBand?.side ?? 'none');
  for (const name of COST_CASE_NAMES) {
    for (const option of OPTIONS) {
      const reading = readingOf(answers[name][option]);
      addReading(family.sizings[name][option].all, reading);
      if (counts) addReading(family.sizings[name][option].independent, reading);
    }
  }
}

/** Two tallies added: every number with its like, every line with its like. The order of the two does not matter. */
export function mergeTallies(a, b) {
  const add = (x, y) => {
    if (typeof x === 'number' || typeof y === 'number') return (x ?? 0) + (y ?? 0);
    return Object.fromEntries([...new Set([...Object.keys(x ?? {}), ...Object.keys(y ?? {})])].sort().map((key) => [key, add(x?.[key], y?.[key])]));
  };
  return add(a, b);
}

/** A tally with every map's lines in one order, so two runs that counted the same print the same text. */
export const sorted = (tally) => mergeTallies(tally, {});

/**
 * The nights a family's plan is run for, of `sessions` in order: from the first night it does not wait for. A night after
 * that which still waits stops the count, as it stopped the measurement: nothing is counted from a calendar with a hole.
 * (A night with too few sessions behind it is planned too: its rows are "could not be judged" and it keeps no setup.)
 */
export function plannedNightsOf({ family, sessions, nights }) {
  const waits = (session) => family.plan({
    session, lastFinished: null, factsSource: 'computed', nights, held: { rows: new Map(), cases: new Map() }, outcomes: false, computedAt: COMPUTED_AT, reconstruction: true, stocks: [],
  }).waitingFor.length > 0;
  const first = sessions.findIndex((session) => !waits(session));
  if (first === -1) return [];
  const planned = sessions.slice(first);
  const hole = planned.find(waits);
  if (hole) throw new Error(`trade-sizing-count: ${hole} still waits after ${planned[0]} was planned`);
  return planned;
}

/**
 * Every setup one family's plan keeps for `stocks` over its planned nights, each with its six answers, in the order found.
 * @param {object} a
 * @param {object} a.family  an entry of the scan's families
 * @param {string[]} a.stocks
 * @param {Map<string, object>} a.histories symbol → its kept history, the stocks' and their sector funds'
 * @param {Map<string, object>} a.nights    session → the night's answers (task 5.1's readNightAnswers)
 * @param {string[]} a.planned  the family's planned nights, in order (plannedNightsOf)
 * @param {(found: { kase: object, prices: object, answers: object }) => void} a.each
 */
export function eachSetup({ family, stocks, histories, nights, planned, each }) {
  const held = { rows: new Map(), cases: new Map() };
  const handed = stocks.map((symbol) => ({ symbol, history: histories.get(symbol), fundHistory: histories.get(sectorFundOf(symbol)) ?? null, facts: null }));
  let lastFinished = null;
  for (const session of planned) {
    // the scan's own plan of the night, with no outcomes: rows and cases only, and nothing is followed
    const plan = family.plan({ session, lastFinished, factsSource: 'computed', nights, held, outcomes: false, computedAt: COMPUTED_AT, reconstruction: true, stocks: handed });
    const left = { waitingFor: plan.waitingFor, refused: plan.refused, notHanded: plan.notHanded, fillChecks: plan.fillChecks, endings: plan.endings };
    if (plan.waitingForFacts || plan.rows.length !== stocks.length || Object.values(left).some((list) => list.length > 0)) {
      throw new Error(`trade-sizing-count: ${session} was not planned whole: ${JSON.stringify(left).slice(0, 400)}`);
    }
    for (const kase of plan.cases) {
      held.cases.set(kase.id, kase);
      const prices = pricesOf({ symbol: kase.symbol, history: histories.get(kase.symbol), session: kase.signalSession, nights });
      each({ kase, prices, answers: answersOf({ kase, prices }) });
    }
    lastFinished = session;
  }
}

/**
 * The tally of `stocks`: every family, every planned night.
 * @param {{ stocks: string[], histories: Map<string, object>, nights: Map<string, object>, sessions: string[] }} a
 *   `sessions`: every night of the saved file, oldest first
 */
export function tallyOf({ stocks, histories, nights, sessions }) {
  const tally = blankTally();
  tally.stocks = stocks.length;
  for (const family of FAMILIES) {
    const planned = plannedNightsOf({ family, sessions, nights });
    eachSetup({ family, stocks, histories, nights, planned, each: (found) => addSetup(tally.families[family.family], found) });
  }
  return sorted(tally);
}
