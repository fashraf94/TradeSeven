// scripts/experiments/observation-first-paper-test/answers.mjs
//
// The observation-first paper test: THE ANSWER RULES (§6). Pure. Fixed before the first EODHD, Exa or model request.
// Code answers each dated idea from prices alone. A point is one percentage point.
//
// THE READINGS PINNED HERE (the prompt leaves them open):
//   - The idea's value is a buy-and-hold basket of its names in equal weight from the date's close:
//     V(t) = the average over its names of close(t) / close(date). Its move on a day is V(t) / V(t - 1) - 1, never an
//     average of the names' own moves. The comparison is one fund held the same way.
//   - A down day in the answers is SPY's (SPY fell 0.5% or more, close to close, sheet.mjs isDownMove), whatever the
//     comparison.
//   - Participation "the same": exactly equal shares at the end and the start, over the same members: the sector's
//     candidates with a 20-session figure at both (sheet.mjs participationPair, review R-1).
//   - The edges are read with float slack (EPS points, review R-7): a figure exactly on an edge is Too close, and a gap
//     of exactly half the first reaction lasts, and a first reaction of exactly one point is not Untested.
//   - Follow-through: the first reaction is the event company's move minus its sector fund's, from the close before
//     the event's day to that day's close. Five closes later is the event's day plus five sessions; the gap there is the
//     company's return minus the fund's over the same span, from that same close before the event's day.
//   - "Right" is Yes with needs = yes, or No with needs = no. Too close and Untested are neither.
//   - An answer that cannot be computed (a missing close, a date off the price list) is counted with its reason. An
//     Untested answer counts as computed.

import { SPY, FUND_OF_SECTOR, isDownMove, moveAt, participationPair } from './sheet.mjs';

export const AFTER = 10;
export const PROTECTION_EDGE = 0.10;
export const LEAD_EDGE = 0.25;
export const MONEY_EDGE = 0.25;
export const REACTION_MIN = 1;
export const FOLLOW_CLOSES = 5;
export const MIN_ANSWER_DOWN_DAYS = 2;
/** Float slack on the answer edges, in points. */
export const EPS_POINTS = 1e-9;
export const ANSWERS = Object.freeze({ yes: 'Yes', no: 'No', close: 'Too close', untested: 'Untested' });
export const MONEY = Object.freeze({ ahead: 'Ahead', behind: 'Behind', none: 'No difference' });

const closeOf = (prices, sym, i) => {
  const c = i >= 0 && i < prices.sessions.length ? prices.close[sym]?.[prices.sessions[i]] : undefined;
  return Number.isFinite(c) && c > 0 ? c : null;
};

/**
 * A buy-and-hold basket's value from session index `d` to `d + AFTER`: [1, V(d+1), …]. Null when any close of any
 * name is missing in that span (`missing` names the first).
 */
export function basketPath(prices, symbols, d, span = AFTER) {
  const path = [];
  for (let t = d; t <= d + span; t += 1) {
    let sum = 0;
    for (const s of symbols) {
      const a = closeOf(prices, s, d);
      const b = closeOf(prices, s, t);
      if (a === null || b === null) return { path: null, missing: `${s} ${prices.sessions[t] ?? `session +${t - d}`}` };
      sum += b / a;
    }
    path.push(sum / symbols.length);
  }
  return { path, missing: null };
}

/** The comparison's symbol: SPY, or the fund of the sector every name shares. */
export const comparisonSymbolOf = (idea, sharedSector) => (idea.comparison === 'sector_fund' ? FUND_OF_SECTOR[sharedSector] ?? null : SPY);

/** The money result: the idea's 10-session return minus the comparison's, in points. */
export const moneyWordOf = (pointsDiff) => (pointsDiff > MONEY_EDGE + EPS_POINTS ? MONEY.ahead : pointsDiff < -MONEY_EDGE - EPS_POINTS ? MONEY.behind : MONEY.none);
const threeWay = (x, edge) => (x > edge + EPS_POINTS ? ANSWERS.yes : x < -edge - EPS_POINTS ? ANSWERS.no : ANSWERS.close);

/** The first session on or after a calendar day, in the price list's sessions; null past its end. */
export const sessionOnOrAfter = (sessions, day) => sessions.find((s) => s >= day) ?? null;

/**
 * One checked idea's answer. `idea` the desk's idea, `check` its checkIdea result (observation, sharedSector),
 * `prices` the full price list (sessions and closes), `date` the sheet's date, `candidates` for participation.
 * Returns { computed, answer, figures, money, moneyPts, right, why } — `why` names what was missing when not computed.
 */
export function answerOf(idea, check, prices, date, candidates) {
  const d = prices.sessions.indexOf(date);
  const no = (why) => ({ computed: false, answer: null, money: null, moneyPts: null, right: null, why, figures: null });
  if (d < 0) return no('date_not_a_session');
  if (d + AFTER >= prices.sessions.length) return no('ten_sessions_not_yet_closed');
  const comp = comparisonSymbolOf(idea, check.sharedSector);
  if (!comp) return no('no_comparison_fund');
  const ib = basketPath(prices, idea.names, d);
  if (!ib.path) return no(`missing_close: ${ib.missing}`);
  const cb = basketPath(prices, [comp], d);
  if (!cb.path) return no(`missing_close: ${cb.missing}`);
  const moneyPts = (ib.path[AFTER] - cb.path[AFTER]) * 100;
  const money = moneyWordOf(moneyPts);
  const right = (a) => (a === ANSWERS.yes && idea.needs === 'yes') || (a === ANSWERS.no && idea.needs === 'no');
  const done = (answer, figures, extra = {}) => ({ computed: true, answer, figures, money, moneyPts, right: right(answer), why: null, comparison: comp, ...extra });

  if (idea.kind === 'protection') {
    const diffs = [];
    for (let k = 1; k <= AFTER; k += 1) {
      const spyMove = moveAt(prices, SPY, d + k);
      if (spyMove === null) return no(`missing_close: SPY ${prices.sessions[d + k]}`);
      if (isDownMove(spyMove)) diffs.push({ day: prices.sessions[d + k], pts: ((ib.path[k] / ib.path[k - 1]) - (cb.path[k] / cb.path[k - 1])) * 100 });
    }
    if (diffs.length < MIN_ANSWER_DOWN_DAYS) return done(ANSWERS.untested, { downDays: diffs.length, avgPts: null, days: diffs });
    const avg = diffs.reduce((a, x) => a + x.pts, 0) / diffs.length;
    return done(threeWay(avg, PROTECTION_EDGE), { downDays: diffs.length, avgPts: avg, days: diffs });
  }

  if (idea.kind === 'leadership') {
    const sector = check.observation?.facts?.sector;
    const members = candidates.filter((c) => c.sector === sector).map((c) => c.symbol);
    const { first: start, second: end } = participationPair(prices, d, d + AFTER, members);
    const breadth = start.share === null || end.share === null ? 'no figure' : end.share > start.share ? 'wider' : end.share < start.share ? 'narrower' : 'the same';
    return done(threeWay(moneyPts, LEAD_EDGE), { leadPts: moneyPts, partStart: start.share, partEnd: end.share, breadth });
  }

  if (idea.kind === 'follow_through') {
    const f = check.observation?.facts;
    const fund = FUND_OF_SECTOR[f?.sector];
    if (!f || !fund) return no('no_event_fund');
    // An event dated on a day the market was closed takes the next session as its day.
    const day = sessionOnOrAfter(prices.sessions, check.observation.date);
    const e = day === null ? -1 : prices.sessions.indexOf(day);
    if (e < 1) return no('event_day_off_the_list');
    if (e + FOLLOW_CLOSES >= prices.sessions.length) return no('five_closes_not_yet_closed');
    const r = (sym, a, b) => { const x = closeOf(prices, sym, a); const y = closeOf(prices, sym, b); return x !== null && y !== null ? y / x - 1 : null; };
    const s1 = r(f.symbol, e - 1, e);
    const f1 = r(fund, e - 1, e);
    const s5 = r(f.symbol, e - 1, e + FOLLOW_CLOSES);
    const f5 = r(fund, e - 1, e + FOLLOW_CLOSES);
    if ([s1, f1, s5, f5].some((x) => x === null)) return no('missing_close: the event company or its fund');
    const first = (s1 - f1) * 100;
    const later = (s5 - f5) * 100;
    const figures = { eventDay: day, firstPts: first, laterPts: later, fifthClose: prices.sessions[e + FOLLOW_CLOSES], knownAtDate: e + FOLLOW_CLOSES <= d, fund };
    if (Math.abs(first) < REACTION_MIN - EPS_POINTS) return done(ANSWERS.untested, figures);
    const lasted = Math.sign(later) === Math.sign(first) && Math.abs(later) >= Math.abs(first) / 2 - EPS_POINTS;
    return done(lasted ? ANSWERS.yes : ANSWERS.no, figures);
  }
  return no('unknown_kind');
}

/** The answer's word as the report and the readable file print it. */
export function answerWords(a, kind) {
  if (!a?.computed) return 'Could not be computed';
  if (kind === 'leadership' && a.answer === ANSWERS.yes) return `Yes, the lead held (${a.figures.breadth})`;
  if (kind === 'leadership') return `${a.answer} (${a.figures.breadth})`;
  if (kind === 'follow_through' && a.answer === ANSWERS.yes) return 'Yes, it lasted';
  return a.answer;
}
