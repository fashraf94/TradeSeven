// api/_utils/planTracking/reader.js
//
// "Feel alive", part B, page 1 — THE ONE FILE OF THIS FOLDER THAT TAKES A DATABASE. For each followed plan of one Plans
// tab read it gathers what model.js needs through the doors that already exist, and decides nothing itself. IT READS AND
// NEVER WRITES. No model, no search, no vendor and no paid read is called, and this file keeps nothing between two
// requests. (calendar.js keeps each day's calendar answer for the life of the process: no read, nothing of a player.)
//
// FOR THE PLAYER'S OWN PLANS ONLY. A plan of another player's is refused. Nothing here reads, counts or lists outcomes
// across players, and nothing it answers feeds the pattern's bands or any exam.
//
// WHAT IS READ FOR ONE PLAN, and only once its first open has come and the plan keeps its facts from the follow:
//   the stock's bars and splits      one document a year, from the first open's year
//   its sector fund's                the same, for the fund the plan kept at the follow (never today's list); none when
//                                    it kept no fund
//   the nights' answers              two documents for each market day from the first open to the latest night (or to the
//                                    last open): whether the night's prices are in, and its split answers
//   the pattern's cases              the family's state, one document for each case the stock has ever had, and one for
//                                    the night of each case that could add. None when the plan kept no family
// A plan that is not tracked, that ended before any open, or whose first open has not come reads nothing.
//
// ONE TAB READ, AND WHAT ITS PLANS SHARE. rowTrackingOf is made once for a tab read. The plans of one read begin
// together, so the market days they ask about are gathered and read in one go, and a symbol's years are read once where
// two plans ask for the same years (two stocks of one sector share their fund). NOT SHARED: the family's state, read once
// for each plan that kept a family (the cases come through a door that takes the database as it is); and a symbol's year
// where two plans' spans begin in different years, read once for each. Both cost a document, never a wrong number.
// What was read is dropped with the request.
//
// THE NIGHTS FIRST, THEN THE PRICES. The nightly job writes a day's bars, then its splits, and only then calls the night
// complete. So the nights' answers are asked first (the cases beside them), and the bars only once those are back: a
// night that is read as complete had every bar of it written before. Asked the other way round, a night that finished
// between the two reads would be called complete over bars read before they were written, and a price that was only
// late would show as missing.
//
// THE PLAN'S HEALTH BY NIGHT. The model takes it as a history. While the check on a followed plan is off no plan has one,
// and the model is handed an empty history. The read of that history from the check's own records is NOT BUILT: should the
// check be switched on, this file refuses every plan (it throws, and the tab sends the row as it is today), so a strained
// plan is never shown adding.
//
// IT DOES NOT CATCH. The tab gives the set of its rows one deadline and takes a read that throws as a row with no piece
// (directionPlans/rowTracking.js), and counts it in its one log line.

import { sessionsBetween } from './calendar.js';
import { breaksOf, planPartOf, pricesOf, throughOf } from './inputs.js';
import { daysOf, nightsAskedOf, trackedOf } from './model.js';
import { historyOf, latestNightOf, planCheckFlagOn, readBars, readKeptCases, readNightAnswers } from './source.js';

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;

/**
 * The nights' answers, asked for by many plans and read once: the days asked for in one turn are gathered and read in
 * one go; a day already asked for is not read again.
 */
function nightsOnce(db) {
  const held = new Map();
  let gathering = null;
  return async (days) => {
    for (const day of days) {
      if (held.has(day)) continue;
      if (gathering === null) {
        const mine = { days: [], read: null };
        mine.read = Promise.resolve().then(() => {
          gathering = null;
          return readNightAnswers(db, mine.days);
        });
        gathering = mine;
      }
      gathering.days.push(day);
      held.set(day, gathering.read);
    }
    const out = new Map();
    for (const day of days) out.set(day, (await held.get(day)).get(day) ?? null);
    return out;
  };
}

/** One symbol's stored bars and splits over whole years, as the facts read a history; a symbol's years are read once. */
function historiesOnce(db) {
  const held = new Map();
  return (symbol, from, to) => {
    const key = `${symbol}|${from.slice(0, 4)}|${to.slice(0, 4)}`;
    if (!held.has(key)) {
      held.set(key, readBars(db, symbol, { from: `${from.slice(0, 4)}-01-01`, to: `${to.slice(0, 4)}-12-31` })
        .then((kept) => historyOf({ symbol, bars: kept.bars, splits: kept.splits })));
    }
    return held.get(key);
  };
}

/** One plan's tracked numbers (see the header). Throws when a read fails: the caller takes that as a row with no piece. */
async function readTracked(db, ask, { uid, plan, nowMs }) {
  if (!hasText(uid) || plan?.userId !== uid) throw new TypeError('plan tracking: the plan is not the signed-in player\'s');
  if (planCheckFlagOn()) throw new Error('plan tracking: the plan\'s health by night is not read yet, so no numbers are sent while the check runs');
  const part = planPartOf(plan);
  const health = [];
  const days = daysOf({ plan: part, asOfMs: nowMs });
  // not tracked, ended before any open, or the first open has not come: nothing is read
  if (!days.tracked || (days.last !== null && days.last.day <= days.first.day) || nowMs < days.first.openMs) return trackedOf({ plan: part, asOfMs: nowMs, health });
  const latest = ask.latest();
  // no night since the first open has been decided yet: its price cannot be in
  if (!latest.ok || latest.night < days.first.day) return trackedOf({ plan: part, asOfMs: nowMs, health });
  const to = days.cut !== null && days.last.day < latest.night ? days.last.day : latest.night;
  const span = sessionsBetween(days.first.day, to);
  if (span === null) return trackedOf({ plan: part, asOfMs: nowMs, through: to, health });

  const { symbol } = part;
  const fund = part.atFollow.sectorFund?.fund ?? null;
  const family = part.atFollow.family ?? null;
  // the nights first (see the header), the cases beside them; the bars only once the nights are back
  const [nights, kept] = await Promise.all([
    ask.nights(span),
    hasText(family) ? readKeptCases(db, { family, symbol, nightsOf: (cases) => nightsAskedOf({ plan: part, asOfMs: nowMs, cases }) }) : null,
  ]);
  const [history, fundHistory] = await Promise.all([
    ask.history(symbol, span[0], to),
    hasText(fund) ? ask.history(fund, span[0], to) : null,
  ]);
  const through = throughOf({ span, nights });
  const seen = through === null ? [] : span.filter((day) => day <= through);
  return trackedOf({
    plan: part,
    asOfMs: nowMs,
    through,
    prices: { stock: pricesOf({ history, span: seen }), fund: fundHistory === null ? null : pricesOf({ history: fundHistory, span: seen }) },
    breaks: { stock: breaksOf({ symbol, history, nights, span: seen }), fund: fundHistory === null ? null : breaksOf({ symbol: fund, history: fundHistory, nights, span: seen }) },
    cases: kept?.cases ?? null,
    casesNight: kept?.night ?? null,
    nights: kept?.nights ?? {},
    health,
  });
}

/**
 * The rule the Plans tab is handed for its followed rows: one plan in, its tracked numbers out. Made once for a tab read.
 * @param {object} db   the admin database
 * @param {object} a
 * @param {string} a.uid     the signed-in player's id, from the verified token, never from a request body
 * @param {number} a.nowMs   the moment of the tab's read. Nothing here reads a clock
 * @returns {(plan: object) => Promise<object>}  `plan`: the stored plan with `userId`, `choice`, `ended`, `atFollow`,
 *   `archetype` and `setup`
 */
export function rowTrackingOf(db, { uid, nowMs }) {
  // the latest night that can be in is the same for every plan of the read: worked out once, by the first plan that asks
  const night = [];
  const ask = { history: historiesOnce(db), nights: nightsOnce(db), latest: () => { if (night.length === 0) night.push(latestNightOf(nowMs)); return night[0]; } };
  return (plan) => readTracked(db, ask, { uid, plan, nowMs });
}
