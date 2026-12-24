// api/_utils/practiceField/tradeSizingFill.js
//
// Beta task 6.2, session 2: THE CHECK AT THE FILL, for one chosen plan on a given book. PURE: no clock, no store, no
// network, no chance. It moves no money and buys nothing: it says how many shares the fill may take, or that it takes
// none and why. Nothing the app runs imports it (tradeSizingFill.test.js holds that); task 7.1 calls it.
//
// ONE WINDOW (P1): 9:00 AM Central on the plan's entry session. The caller says which window it is asking for; any
// other is refused here. A refused fill stays followed with no money, and its reason is named. Whether a player's
// book tries again at a later window is task 7.1's: this rule answers one.
//
// IT IS THE CHOICE'S RULE, ASKED AGAIN (tradeSizing.js `sizeAt`), on what is true at the window:
//   the price      the fill's own; the price paid is that price × (1 + the cost), and the band, the target and the
//                  order are judged on it (Astra's ruling 1). An unchanged price and cost give the choice's answers.
//   the book       valued again at the window's prices (A1): equity, free cash, every position's mark. The 3%, the
//                  8% and the joint stressed loss are final here (A3 to A5), and the 20% is for the stock across the
//                  book. The plan's own reservation is replaced, never counted twice; every other chosen plan stays
//                  counted in full (A11).
//   the option     the one the plan was chosen with, read from the book's record of it, not handed in again
//   the size       never above the chosen one (`chosen_size`), and never above this plan's part of one share in a
//                  hundred of those traded in the opening half hour (`opening_volume`), which may only reduce. The 1%
//                  is the stock's in this window: it is shared out among the plans the book held for the stock, entry
//                  session and window before the window, by the shares each was chosen with. Opening volume unknown:
//                  no fill. A reading says which session's opening half hour it is of: one of another session, or one
//                  that does not say, is not this morning's (ruling 10: a stale input is no size).
//   its own        NEVER MORE OF ANYTHING THAN ITS OWN PLAN RESERVED (Astra, 24 Dec 2026, question 1), even with room
//   reservations   to spare: its claim on cash, its exposure, its planned loss and its stressed loss, each as the
//                  plan's record gives it, over what a share takes of it this morning. The answer names the one that
//                  cut the fill (`binding`: `reserved_cash`, `reserved_exposure`, `reserved_planned_loss`,
//                  `reserved_stressed_loss`). The distance to the stops is not reserved plan by plan: it stays a
//                  check on the whole book.
//   the plan       the book's own record of it, as `plannedPositionOf` made it: the setup handed in must carry the stop
//                  and the target the plan was chosen on, and the record its entry session, its window and the version
//                  of the rule that chose it (tradeSizing.js, the book at the fill). A record the rule cannot read is
//                  refused with the fields named (`plan_unusable`).
//   the versions   a plan chosen under an earlier version is filled by the rule of today: a version change alone
//                  cancels nothing. The two are kept apart: `plan.version` chose, `version` fills.
//   the rest       the report is checked again with what is known now (A8); an unknown cost refuses (A9); the plan's
//                  health, the 61 bars and the dollar volume are read again as the choice read them; the family is
//                  held to the reviewed three again.
// A size is only ever reduced at the fill. Nothing is sold to make room.

import { FILL_WINDOW, MOMENTS, MONEY_ANSWERS, isAmount, isObject, isPrice, isSession, sizeAt } from './tradeSizing.js';

/** The one fill window: 9:00 AM Central on the entry session (P1). The rule's own constant: a chosen plan's record names it. */
export { FILL_WINDOW };

/** The fill's own facts, read for `sizeAt`: what could not be read is named, never filled in. */
function momentOf(fill) {
  const f = isObject(fill) ? fill : {};
  const session = isSession(f.session) ? f.session : null;
  const mark = isPrice(f.price) ? f.price : null;
  const unreadable = [];
  if (f.window !== FILL_WINDOW) unreadable.push('window');
  if (session === null) unreadable.push('session');
  if (mark === null) unreadable.push('price');
  // The opening half hour's share volume, as the caller's own reading of it answers: `{ ok: true, value, session }`, or
  // why not. `session` is the session whose open the reading is of: the rule holds it against the plan's entry session.
  const v = f.openingVolume;
  const known = isObject(v) && v.ok === true && isAmount(v.value);
  const because = known ? null : isObject(v) && typeof v.reason === 'string' && v.reason.length > 0 ? v.reason : 'volume_missing';
  return { at: MOMENTS.fill, window: f.window === FILL_WINDOW ? FILL_WINDOW : null, session, mark, unreadable, opening: { shares: known ? v.value : null, because, session: known && isSession(v.session) ? v.session : null } };
}

/**
 * How many shares one chosen plan's fill may take, at the one window.
 *
 * @param {object} a
 * @param {object} a.setup    the scan's kept setup the plan was chosen on, as stored
 * @param {object} a.fill     `{ window: FILL_WINDOW, session, price, openingVolume: { ok: true, value, session } }`: the
 *   entry session, the fill's price (before the cost), and the shares traded in that session's opening half hour
 * @param {object} a.book     the book AS IT STOOD BEFORE THE WINDOW, valued at the window's prices: `marksSession` is
 *   the entry session; `positions` holds every open position, every other chosen plan, and this plan's own record as
 *   `plannedPositionOf` made it (state `chosen`, with its `option`)
 * @param {object} a.prices   the 61 bars and the dollar volume ending on the signal night, as at the choice
 * @param {object} a.cost     the stock's cost tier, as known now
 * @param {object} a.health   the plan's health, as known now
 * @param {object} [a.report] the session the next company report affects, as known now
 * @returns {object} the choice's answer shape with `at: 'fill'`. `money.answer` is `sized` (fill `size.microShares`) or
 *   `follow_only` (no fill; `reasons`). Two more a caller's mistake can bring, neither a fill: `not_asked` when no setup
 *   is handed in, and `locked` when the book's record of the plan carries the option that is not offered.
 */
export function fillTradeOf(asked) {
  const { fill = null, ...rest } = isObject(asked) ? asked : {};
  return sizeAt(rest, momentOf(fill));
}

/**
 * A sized answer of the fill as the book's record of the position it opens. The planned loss of a share and the
 * allowance are FINAL here, at the actual price paid, and frozen (A3, A5). `price` is the position's mark at the
 * fill, the fill's own price: the caller marks it again at each later valuation. `pricePaid` is what a share cost.
 * `target` is the setup's own. THE TWO VERSIONS ARE KEPT APART (Astra, 24 Dec 2026): `choiceVersion` is the rule that
 * made the choice, read from the plan's own record, and `fillVersion` the rule that answered this fill. Null for an
 * answer with no size, or one that is not the fill's.
 */
export function filledPositionOf(answer) {
  if (!isObject(answer) || answer.at !== MOMENTS.fill || answer.money?.answer !== MONEY_ANSWERS.sized || !isObject(answer.size) || !isObject(answer.plan)) return null;
  return {
    id: answer.setup.id,
    symbol: answer.setup.symbol,
    state: 'open',
    option: answer.option.id,
    shares: answer.size.shares,
    stop: answer.stop.price,
    target: answer.target.price,
    price: answer.entry.mark,
    pricePaid: answer.entry.price,
    plannedLossPerShare: answer.perShare.usd,
    allowancePerShare: answer.perShare.allowance,
    choiceVersion: answer.plan.version,
    fillVersion: answer.version,
  };
}
