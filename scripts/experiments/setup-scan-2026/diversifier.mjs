// scripts/experiments/setup-scan-2026/diversifier.mjs
//
// Beta task 5.2, session 4, THE DIVERSIFIER'S ROWS COUNTED (`dv1`), and compared with card 5 of the card coverage count of 21 Dec
// 2026. From the run's own row and case files and the snapshot they were made from. FREQUENCY ONLY: how often, how many, of
// which kind. Of outcomes, only what the first family's own summary counts of its endings (summary.mjs endingsOf), for setups
// found through 20 Aug: how many were followed, and why not; how many ended by which kind, and after how many sessions. No
// price and no result of an ending is said.
//
// THE COMPARISON. The count's own functions answer for each of the game's stocks on each night (source.mjs cardFiveOn), and
// each answer is put beside the row's: found, judged and not found, or not judged. A difference is given its cause from the
// row, by a rule written here; one with no cause is listed as `unexplained`, never dropped. Where both found it, the stop,
// the target and the count's three readings of them are compared too. Over the game's own stocks the count must give the
// figures of its own record again (source.mjs CARD_FIVE), or the run stops: a comparison with another count proves nothing.
//
// THE CAUSES THERE CAN BE:
//   split          a stored split inside the window the row's reason is about, the stock's or its fund's: the scan refuses to
//                  judge, the count restates the prices. The split is looked for on that symbol's own stored document
//   rounding       the count rounds the ratio's change to a thousandth of a percent before it asks whether it is above zero
//   oldest_split   the count also asks for the split answer of its strength window's oldest session, on which nothing rests

import { CARD_FIVE, cardFiveOn, DV1_FUND_SESSIONS, DV1_SESSIONS, GAME_STOCKS, OUTCOME_LAST_SIGNAL, sectorFundOf } from './source.mjs';
import { spreadOf } from './ranges.mjs';
import { assertFenced, endingsOf } from './summary.mjs';

const SAID = Object.freeze({ setup: 'found', nothing_yet: 'nothing', not_judged: 'not_judged' });
export const SIDES = Object.freeze({ below: 'tight', inside: 'inside', above: 'wide' });
/** The row's reasons a stored split makes: a small one, and one of a tenth or more. (With no stored ratio, both refuse.) */
const SPLIT_WHYS = Object.freeze(['split_in_window', 'basis_discontinuity']);
/** Under this share the count's change, in percent to three decimals, is zero. */
const ROUNDS_TO_ZERO = 0.000005;

const bump = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));

/** What the count said, in the row's words. */
export const cardSaid = (card) => (card.missing ? 'not_judged' : card.fire ? 'found' : 'nothing');

/** Is a split with its ratio stored for this history inside the window of `n` sessions that ends on `session`? One on the
 *  window's oldest session restates nothing in it. */
export function splitStoredIn({ history, sessions, session, n }) {
  const i = sessions.indexOf(session);
  return [...history.exact.keys()].some((d) => d > sessions[Math.max(0, i - n + 1)] && d <= session);
}

/** Whose window a "could not be judged" is about: the fund's when the reason says so, else the stock's. */
const ofTheFund = (why) => why.startsWith('fund_');

/** Why a row and the count part, or null when none of the named causes can make it. `splitStored`: whether one is, in the window the row's reason is about. */
export function causeOf(row, card, splitStored) {
  const [scan, count] = [SAID[row.answer], cardSaid(card)];
  if (scan === 'not_judged' && count !== 'not_judged') return splitStored && SPLIT_WHYS.includes(row.why.replace(/^fund_/, '')) ? 'split' : null;
  if (count === 'not_judged') return ['adjusted_close_missing', 'sector_adjusted_close_missing'].includes(card.missing) ? 'oldest_split' : null;
  const change = row.readings['dv1/ratio_change20'].value;
  return scan === 'found' && count === 'nothing' && change > 0 && change <= ROUNDS_TO_ZERO ? 'rounding' : null;
}

/** For a setup both found: which of its levels and of the count's readings of them differ. */
export function levelsApartOf(kase, card) {
  const { levels, closeCheck, stopBand } = kase;
  const same = {
    stop: levels?.stop === card.stop, target: (levels?.target ?? null) === card.target, valid: (levels !== null) === card.valid,
    ordered: (levels?.target != null) === card.ordered, reward: closeCheck.passed === true === card.qualifies, band: levels !== null && SIDES[stopBand.side] === card.test.short,
  };
  return Object.keys(same).filter((k) => !same[k]);
}

/** One list of stocks, counted row by row (contrarian.mjs counts its own family's rows with the same three). */
export function viewOf() {
  return { stockNights: 0, judged: 0, kinds: {}, notJudged: {}, nights: new Map() };
}
export function addTo(view, row) {
  view.stockNights += 1;
  const night = view.nights.get(row.session) ?? { judged: 0, setups: 0 };
  view.nights.set(row.session, night);
  if (row.answer === 'not_judged') { bump(view.notJudged, row.why); return; }
  view.judged += 1;
  night.judged += 1;
  if (row.answer === 'setup') night.setups += 1;
  else bump(view.kinds, row.failed);
}
/** The counts of one list of stocks: its rows, and its cases for what a setup's levels allow. */
export function countsOf(view, cases) {
  const judgedNights = [...view.nights].filter(([, n]) => n.judged > 0);
  const independent = new Map(judgedNights.map(([d]) => [d, 0]));
  for (const c of cases) if (c.independence.counts) independent.set(c.signalSession, independent.get(c.signalSession) + 1);
  const passes = cases.filter((c) => c.closeCheck.passed === true);
  const sides = (list) => { const out = { below: 0, inside: 0, above: 0 }; for (const c of list) if (c.stopBand) out[c.stopBand.side] += 1; return out; };
  return {
    stockNights: view.stockNights, judged: view.judged, judgedNights: judgedNights.length,
    setups: cases.length, aNight: spreadOf(judgedNights.map(([, n]) => n.setups)),
    independent: cases.filter((c) => c.independence.counts).length, independentANight: spreadOf([...independent.values()]),
    withLevels: cases.filter((c) => c.levels !== null).length,
    withTarget: cases.filter((c) => c.levels !== null && c.levels.target !== null).length,
    rewardAtLeastRisk: passes.length, stopBand: sides(cases), stopBandOfThose: sides(passes),
    nothingYet: sorted(view.kinds), notJudged: sorted(view.notJudged),
  };
}

/** Endings by kind and how long they were held, for setups found through 20 Aug, by the first family's own summary: nothing is counted anew here. */
export function endingsThroughAug(cases) {
  const through = cases.filter((c) => c.signalSession <= OUTCOME_LAST_SIGNAL);
  return { throughSignalsOf: OUTCOME_LAST_SIGNAL, all: endingsOf(through), independent: endingsOf(through.filter((c) => c.independence.counts)) };
}

/**
 * The counts and the comparison, taken while the row file is read once: `add` each row in the file's order, night by night,
 * then `done` with the cases.
 * @param {{ data: { sessions: string[], history: object, nights: Map }, game?: readonly string[] }} a the snapshot's
 *   histories and nights in the count's shape, and the stocks the count's card 5 is asked about. `recorded`: what its own
 *   record says of them over the whole year, when they are the game's
 */
export function diversifierOf({ data, game = GAME_STOCKS, recorded = game === GAME_STOCKS ? CARD_FIVE : null }) {
  const inGame = new Set(game);
  const [list, mine] = [viewOf(), viewOf()];
  const beside = {}; // the row's answer, the count's: how many
  const fires = new Map();
  const both = new Map(); // id → what the count said of a setup both found
  const apart = [];
  let night = null;
  let cardOf = null;
  const splitOf = ({ symbol, session, why }) => {
    if (why === null) return false;
    const [of, n] = ofTheFund(why) ? [sectorFundOf(symbol), DV1_FUND_SESSIONS] : [symbol, DV1_SESSIONS];
    return splitStoredIn({ history: data.history[of], sessions: data.sessions, session, n });
  };
  return {
    add(row) {
      addTo(list, row);
      if (!inGame.has(row.symbol)) return;
      addTo(mine, row);
      if (row.session !== night) { night = row.session; cardOf = cardFiveOn(data, night); }
      const card = cardOf(row.symbol);
      const [scan, count] = [SAID[row.answer], cardSaid(card)];
      bump(beside, `${scan} | ${count}`);
      if (count !== 'not_judged') fires.set(night, (fires.get(night) ?? 0) + (count === 'found' ? 1 : 0));
      if (scan === 'found' && count === 'found') both.set(row.id, card);
      if (scan !== count) apart.push({ session: night, symbol: row.symbol, scan, why: row.why, failed: row.failed, count, countWhy: card.missing ?? null, cause: causeOf(row, card, splitOf(row)) ?? 'unexplained' });
    },
    done(cases) {
      assertFenced(cases);
      const levels = {};
      const compared = cases.filter((c) => both.has(c.id));
      if (compared.length !== both.size) throw new Error(`setup-scan-2026: ${both.size} setups were found by both, and ${compared.length} of them have a case`);
      for (const c of compared) for (const k of levelsApartOf(c, both.get(c.id))) bump(levels, k);
      const causes = {};
      for (const d of apart) bump(causes, d.cause);
      const total = (said) => Object.entries(beside).reduce((n, [k, v]) => n + (said(k) ? v : 0), 0);
      const count = { readable: total((k) => !k.endsWith('| not_judged')), found: total((k) => k.endsWith('| found')), aNight: spreadOf([...fires.values()]) };
      const itself = { readable: count.readable, found: count.found, median: count.aNight.median };
      if (recorded !== null && Object.keys(recorded).some((k) => recorded[k] !== itself[k])) throw new Error(`setup-scan-2026: the card count does not give its own record again: ${JSON.stringify(itself)} for ${JSON.stringify(recorded)}`);
      return {
        parity: {
          stocks: game.length, nights: mine.nights.size, stockNights: mine.stockNights, recorded, count,
          scan: { judged: mine.judged, found: total((k) => k.startsWith('found |')) },
          beside: sorted(beside), foundByBoth: both.size, levelsCompared: compared.length, levelsApart: sorted(levels), differences: apart.length, causes: sorted(causes), apart,
        },
        game: countsOf(mine, cases.filter((c) => inGame.has(c.symbol))), list: countsOf(list, cases), endings: endingsThroughAug(cases),
      };
    },
  };
}
