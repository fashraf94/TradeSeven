// scripts/experiments/setup-scan-2026/contrarian.mjs
//
// Beta task 5.2, session 5, THE CONTRARIAN'S ROWS COUNTED (`ct1`), and compared with card 17 of the card coverage count of 21 Dec
// 2026. From the run's own row and case files and the snapshot they were made from. FREQUENCY ONLY: how often, how many, of
// which kind. Of outcomes, only what the first family's own summary counts of its endings (summary.mjs endingsOf), for setups
// found through 20 Aug: how many were followed, and why not; how many ended by which kind, and after how many sessions. No
// price and no result of an ending is said.
//
// THE COMPARISON. The count's own functions answer for each of the game's stocks on each night (source.mjs cardSeventeenOn),
// and each answer is put beside the row's: found, judged and not found, or not judged. Where both found it, the stop, the
// target and the count's three readings of them are compared too. Over the game's own stocks the count must give the figures
// of its own record again (source.mjs CARD_SEVENTEEN: card 17 and its two controls), or the run stops.
//
// THE CAUSES OF A DIFFERENCE. The count reads 21 sessions and this family reads `tf1`'s 55. So for every difference the scan's
// own rule is asked once more on the count's 21 sessions and nothing else changed: its own window reader, its own gate, the
// family's own record and its own levels (scanOnCountWindow). Then:
//   window   on 21 sessions the scan says what the count says, and where that is a setup, with the count's own stop and
//            target: the difference comes from the window alone. What the longer window held is the row's own reason (too
//            few sessions kept, a gap, a split or a "not trusted" day further back)
//   split    on 21 sessions the scan still refuses for a stored split, and one is stored inside those 21 on the stock's own
//            document: the scan works on raw prices and refuses, the count restates them
//   anything else is listed as `unexplained`, never dropped.
// A LEVEL THAT DIFFERS on a setup both found has no cause that could be named: each one is listed by its stock and night with
// what each side says (`levelsApartAt`: the stop, the target, whether the reward is at least the risk, and the band's side in
// the count's words), and counted by what differs (`levelsApart`). It is told beside the differences of the answers, never
// among them. The same on a fire the scan refused for its window: every such fire is counted where its stop and target are
// compared (`windowAlone.levelsCompared`), and one that differs is counted (`windowAlone.levelsApart`), listed with both
// numbers (`windowAlone.levelsApartAt`), and its difference is then `unexplained`, not the window's.
//
// THE CONTROLS, with nothing chosen. `17v` is card 17 with no volume check; `17l` is the card's first wording, the volume at
// or UNDER 1.2 times its average. Both are the count's own answers, beside the card's. And beside those, from the scan's own
// rows: how often the two price checks held, by what the volume check then said.

import { CARD_SEVENTEEN, CARD_SEVENTEEN_SESSIONS, cardSeventeenOn, compareDecimal, CT1_SESSIONS, ct1LevelsFor, evaluateCt1Entry, GAME_STOCKS, gateOf, multiplyDecimal, toDecimal, windowEvidenceFor } from './source.mjs';
import { addTo, cardSaid, countsOf, endingsThroughAug, levelsApartOf, SIDES, splitStoredIn, viewOf } from './diversifier.mjs';
import { spreadOf } from './ranges.mjs';
import { assertFenced } from './summary.mjs';

const SAID = Object.freeze({ setup: 'found', nothing_yet: 'nothing', not_judged: 'not_judged' });
/** The row's reasons a stored split makes: a small one, and one of a tenth or more. */
const SPLIT_WHYS = Object.freeze(['split_in_window', 'basis_discontinuity']);
/** The count's three, by the names its own record gives them. */
const CONTROLS = Object.freeze({ card: '17', loose: '17v', literal: '17l' });
const NO_VOLUME = 'unusable_volume';

const bump = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };
const bump2 = (map, k) => { map.set(k, (map.get(k) ?? 0) + 1); };
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));

/**
 * The scan's own answer for one stock and night when its window is the count's 21 sessions and nothing else is changed: the
 * scan's window reader, the family's record of that window, the scan's one gate, and the family's levels of that answer
 * (`levels`: null where it is no setup). Every one is called.
 */
export function scanOnCountWindow({ symbol, session, history, nights }) {
  const { evidence, answers } = windowEvidenceFor({ symbol, session, history, nights, minBars: CARD_SEVENTEEN_SESSIONS });
  const entry = evaluateCt1Entry({ evidence });
  const gate = gateOf({ symbol, history, evidence, entry, answers, failedChecksOf: () => [] });
  return { ...gate, levels: ct1LevelsFor({ answer: gate.answer, entry }).levels };
}

/** The stop and the target of the scan's levels on the count's sessions against the card's: the names of what differs. */
export const shortLevelsApartOf = (levels, card) => ['stop', 'target'].filter((k) => (levels?.[k] ?? null) !== card[k]);

/**
 * Why a row and the count part, or null when neither named cause can make it. Only a row the scan refused for its window (the
 * adapter, the "not trusted" days, the splits) can part for the window's sake: one it judged, or refused for a reading, has
 * every number it reads inside the count's 21 sessions too. And the window alone explains a fire only when the scan's levels
 * on those 21 sessions are the count's.
 * @param {{ row: object, count: string, short: object, splitStored: boolean, levelsApart?: string[]|null }} a the row, what
 *   the count said, the scan's answer on the count's 21 sessions, whether a split is stored inside those 21 on the stock's
 *   own document, and for a setup found there by both, which of its stop and target differ from the count's
 */
export function causeOf({ row, count, short, splitStored, levelsApart = null }) {
  if (row.answer !== 'not_judged' || row.whyBy === 'evaluator') return null;
  if (SAID[short.answer] === count) return levelsApart !== null && levelsApart.length > 0 ? null : 'window';
  return short.answer === 'not_judged' && count !== 'not_judged' && SPLIT_WHYS.includes(short.why) && splitStored ? 'split' : null;
}

/** Did the two price checks hold, on a row whose prices could be read? Null when they could not. */
function priceChecksOf(row) {
  if (row.answer === 'not_judged' && !(row.whyBy === 'evaluator' && row.why === NO_VOLUME)) return null;
  const [under, back] = row.entry.checks;
  return under.result === true && back.result === true;
}
/** Is today's volume exactly 1.2 times its average? Compared as the family compares it, in exact decimals. */
function volumeAtTheFloor(row) {
  const { V, V_avg: average } = row.entry.facts;
  return compareDecimal(toDecimal(V), multiplyDecimal(toDecimal(row.scan.ruleSet.volumeMultiple), toDecimal(average))) === 0;
}

const trendOf = (row) => row.readings['ct1/trend'].value ?? 'unknown';
const trendCounts = () => ({ judged: 0, priceChecksHold: 0, setups: 0, nightly: new Map(), independent: 0, withTarget: 0, rewardAtLeastRisk: 0, stopInside: 0, rewardAndStopInside: 0 });

function moreOf() {
  return { byTrend: {}, byChecks: {}, hold: { total: 0, volumeAtOrAbove: 0, volumeExactlyAt: 0, volumeBelow: 0, volumeUnusable: 0 } };
}
/** What this family's rows say beyond the counts every family has: the trend's state, which checks failed, and the volume beside the two price checks. */
function addMore(more, row, trendById) {
  const holds = priceChecksOf(row);
  if (holds) {
    more.hold.total += 1;
    if (row.answer === 'setup') { more.hold.volumeAtOrAbove += 1; if (volumeAtTheFloor(row)) more.hold.volumeExactlyAt += 1; }
    else if (row.answer === 'nothing_yet') more.hold.volumeBelow += 1;
    else more.hold.volumeUnusable += 1;
  }
  if (row.answer === 'not_judged') return;
  const trend = trendOf(row);
  more.byTrend[trend] = more.byTrend[trend] ?? trendCounts();
  more.byTrend[trend].judged += 1;
  if (holds) more.byTrend[trend].priceChecksHold += 1;
  if (row.answer === 'setup') { more.byTrend[trend].setups += 1; bump2(more.byTrend[trend].nightly, row.session); trendById.set(row.id, trend); }
  else bump(more.byChecks, row.failedChecks.map((c) => c.id).join('+'));
}
/** One list's counts: every family's (diversifier.mjs countsOf), then this family's own. */
function countsWithMore(view, more, cases, trendById) {
  for (const c of cases) {
    const t = more.byTrend[trendById.get(c.id)];
    const [reward, inside] = [c.closeCheck.passed === true, c.stopBand?.side === 'inside'];
    if (c.independence.counts) t.independent += 1;
    if (c.levels !== null && c.levels.target !== null) t.withTarget += 1;
    if (reward) t.rewardAtLeastRisk += 1;
    if (inside) t.stopInside += 1;
    if (reward && inside) t.rewardAndStopInside += 1;
  }
  const counts = countsOf(view, cases);
  // a state's setups a night, over the nights the list was judged on: a night with none of that state counts as 0
  const judgedNights = [...view.nights].filter(([, n]) => n.judged > 0).map(([d]) => d);
  const byTrend = Object.fromEntries(Object.entries(sorted(more.byTrend)).map(([state, { nightly, ...t }]) => [state, { ...t, aNight: spreadOf(judgedNights.map((d) => nightly.get(d) ?? 0)) }]));
  return { ...counts, rewardAndStopInside: counts.stopBandOfThose.inside, byTrend, nothingYetByChecks: sorted(more.byChecks), priceChecksHold: more.hold };
}

const controlOf = () => ({ readable: 0, found: 0, nights: new Map(), usableStop: 0, withTarget: 0, rewardAtLeastRisk: 0, stopBand: { tight: 0, inside: 0, wide: 0 }, rewardAndStopInside: 0 });
/** One of the count's three answers for a stock and night, tallied by the count's own readings of its levels. */
function addControl(c, session, said) {
  if (said.missing) return;
  c.readable += 1;
  c.nights.set(session, (c.nights.get(session) ?? 0) + (said.fire ? 1 : 0));
  if (!said.fire) return;
  c.found += 1;
  if (said.valid) c.usableStop += 1;
  if (said.ordered) c.withTarget += 1;
  if (said.qualifies) c.rewardAtLeastRisk += 1;
  c.stopBand[said.test.short] += 1;
  if (said.qualifies && said.test.short === 'inside') c.rewardAndStopInside += 1;
}
const controlSaid = ({ nights, ...c }) => ({ ...c, nights: nights.size, aNight: spreadOf([...nights.values()]) });

/** Are these the game's own stocks: each of them once, and no other? */
const isTheGame = (game) => game.length === GAME_STOCKS.length && new Set(game).size === game.length && game.every((s) => GAME_STOCKS.includes(s));

/**
 * The counts and the comparison, taken while the row file is read once: `add` each row in the file's order, night by night,
 * then `done` with the cases.
 * @param {{ data: { sessions: string[], history: object, nights: Map }, game?: readonly string[], recorded?: object|null }} a
 *   the snapshot's histories and nights in the count's shape, and the stocks the count's card 17 is asked about. `recorded`:
 *   what its own record says of them over the whole year, when they are the game's (the same stocks, in any order and
 *   whether or not it is the same list in memory). `cardOn`: the count's own answers for a night (source.mjs
 *   cardSeventeenOn). The run hands no other; a test hands one that says another stop, to see the difference told
 */
export function contrarianOf({ data, game = GAME_STOCKS, recorded = isTheGame(game) ? CARD_SEVENTEEN : null, cardOn = cardSeventeenOn }) {
  const inGame = new Set(game);
  const [list, mine] = [viewOf(), viewOf()];
  const [listMore, mineMore] = [moreOf(), moreOf()];
  const trendById = new Map();
  const beside = {}; // the row's answer, the count's: how many
  const controls = Object.fromEntries(Object.keys(CONTROLS).map((k) => [k, controlOf()]));
  const both = new Map(); // id → what the count said of a setup both found
  const apart = [];
  const windowLevels = { compared: 0, apartAt: [] }; // the fires the scan's rule finds on the count's sessions and the row did not
  let night = null;
  let cardOf = null;
  return {
    add(row) {
      addTo(list, row);
      addMore(listMore, row, trendById);
      if (!inGame.has(row.symbol)) return;
      addTo(mine, row);
      addMore(mineMore, row, trendById);
      if (row.session !== night) { night = row.session; cardOf = cardOn(data, night); }
      const said = cardOf(row.symbol);
      for (const k of Object.keys(CONTROLS)) addControl(controls[k], night, said[k]);
      const [scan, count] = [SAID[row.answer], cardSaid(said.card)];
      bump(beside, `${scan} | ${count}`);
      if (scan === 'found' && count === 'found') both.set(row.id, said.card);
      if (scan === count) return;
      const history = data.history[row.symbol];
      const short = scanOnCountWindow({ symbol: row.symbol, session: night, history, nights: data.nights });
      const splitStored = splitStoredIn({ history, sessions: data.sessions, session: night, n: CARD_SEVENTEEN_SESSIONS });
      // a fire the scan finds too on the count's sessions: are its stop and target the count's? (null: not found there by both)
      const levelsApart = short.answer === 'setup' && count === 'found' ? shortLevelsApartOf(short.levels, said.card) : null;
      if (levelsApart !== null) {
        windowLevels.compared += 1;
        if (levelsApart.length > 0) windowLevels.apartAt.push({ session: night, symbol: row.symbol, apart: levelsApart, scan: { stop: short.levels?.stop ?? null, target: short.levels?.target ?? null }, count: { stop: said.card.stop, target: said.card.target }, cause: 'unexplained' });
      }
      apart.push({
        session: night, symbol: row.symbol, scan, why: row.why, failed: row.failed, count, countWhy: said.card.missing ?? null,
        onCountWindow: SAID[short.answer], onCountWindowWhy: short.why ?? short.failed, levelsOnCountWindow: levelsApart, cause: causeOf({ row, count, short, splitStored, levelsApart }) ?? 'unexplained',
      });
    },
    done(cases) {
      assertFenced(cases);
      const levels = {};
      const compared = cases.filter((c) => both.has(c.id));
      if (compared.length !== both.size) throw new Error(`setup-scan-2026: ${both.size} setups were found by both, and ${compared.length} of them have a case`);
      const levelsAt = [];
      for (const c of compared) {
        const card = both.get(c.id);
        const fields = levelsApartOf(c, card);
        for (const k of fields) bump(levels, k);
        if (fields.length > 0) {
          levelsAt.push({
            session: c.signalSession, symbol: c.symbol, apart: fields,
            scan: { stop: c.levels?.stop ?? null, target: c.levels?.target ?? null, reward: c.closeCheck.passed === true, band: SIDES[c.stopBand?.side] ?? null },
            count: { stop: card.stop, target: card.target, reward: card.qualifies, band: card.test.short }, cause: 'unexplained',
          });
        }
      }
      const [causes, causesBeside, windowBy] = [{}, {}, {}];
      let windowFires = 0;
      for (const d of apart) {
        bump(causes, d.cause);
        causesBeside[d.cause] = causesBeside[d.cause] ?? {};
        bump(causesBeside[d.cause], `${d.scan} | ${d.count}`);
        if (d.cause !== 'window') continue;
        bump(windowBy, d.why ?? d.failed ?? 'judged');
        if (d.count === 'found') windowFires += 1;
      }
      const said = Object.fromEntries(Object.entries(CONTROLS).map(([k, name]) => [name, controlSaid(controls[k])]));
      const card = said[CONTROLS.card];
      const itself = { readable: card.readable, found: card.found, median: card.aNight.median, [CONTROLS.loose]: said[CONTROLS.loose].found, [CONTROLS.literal]: said[CONTROLS.literal].found };
      if (recorded !== null && Object.keys(recorded).some((k) => recorded[k] !== itself[k])) throw new Error(`setup-scan-2026: the card count does not give its own record again: ${JSON.stringify(itself)} for ${JSON.stringify(recorded)}`);
      const total = (pick) => Object.entries(beside).reduce((n, [k, v]) => n + (pick(k) ? v : 0), 0);
      return {
        parity: {
          stocks: game.length, nights: mine.nights.size, stockNights: mine.stockNights, recorded,
          count: { sessions: CARD_SEVENTEEN_SESSIONS, readable: card.readable, found: card.found, aNight: card.aNight },
          scan: { sessions: CT1_SESSIONS, judged: mine.judged, found: total((k) => k.startsWith('found |')) },
          beside: sorted(beside), foundByBoth: both.size, levelsCompared: compared.length, levelsApart: sorted(levels), levelsApartAt: levelsAt,
          differences: apart.length, causes: sorted(causes), causesBeside: Object.fromEntries(Object.entries(causesBeside).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => [k, sorted(v)])),
          // `fires`: the count's fires among them, each found by the scan's own rule on the count's sessions with the count's own
          // stop and target. `levelsCompared`: how many such comparisons were made, counted as each was made; `levelsApart`: how
          // many of them differ (those are `unexplained`, so they are not among `fires`), each listed in `levelsApartAt`
          windowAlone: { differences: causes.window ?? 0, fires: windowFires, levelsCompared: windowLevels.compared, levelsApart: windowLevels.apartAt.length, levelsApartAt: windowLevels.apartAt, byTheRowsReason: sorted(windowBy) }, apart,
        },
        controls: { count: said, scan: { game: mineMore.hold, list: listMore.hold } },
        game: countsWithMore(mine, mineMore, cases.filter((c) => inGame.has(c.symbol)), trendById),
        list: countsWithMore(list, listMore, cases, trendById),
        endings: endingsThroughAug(cases),
      };
    },
  };
}
