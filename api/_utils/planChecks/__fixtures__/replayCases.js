// api/_utils/planChecks/__fixtures__/replayCases.js
//
// THE REPLAY'S MADE-UP WORLD (beta task 3.2, session 1; the build prompt's section 3.2). Made-up plans, nights and
// readings on one stock, with the model's answers canned. EVERY `expect` BELOW IS WRITTEN BY HAND from the rulings of
// 22 Dec 2026 and the approved lines: none is computed by the code under test. The helpers here only shorten the
// INPUTS (a list of market days with one close, a headline with its link).
//
// A case is one plan and one or more nights. In a chain the plan's health, what was seen and the last closes are
// carried from one night's check to the next by the check's own answer (replay.js runChain), as the store will.
//
// The market days of February 2027, counted by hand from the calendar (Presidents' Day, Monday 15 February, is
// closed): 1 2 3 4 5 | 8 9 10 11 12 | 16 17 18 19 | 22 23 24 25 26.
// Five market days after:  8 Feb -> 16 Feb.   9 -> 17.   10 -> 18.   11 -> 19.   12 -> 22.   16 -> 23.   17 -> 24.
//
// `expect`: `{ ran: false, why }`, or
//   result, reason, paidSteps,
//   health: [state, strainedChecks, calmChecks]   after the check
//   ended: whether the plan ended,  nextCheck: the next check's date (null for an ended plan),
//   line: the one line, word for word (null when the check has none),  lineBy: 'code' | 'model' | null,
//   gaps: each gap's code, in the order found,  known: whether an entry joins "what we know",
//   update: whether the player gets an update,  seenNews (optional): the headlines a finished reading has seen,
//   as a set (their order is not part of the claim),
//   priceTest (optional): the flag every update and record of a plan with a price wrong-if carries,
//   items (optional): the ids of the items the check shows, in order.
//
// THE RULINGS ON SESSION 1 (22 Dec 2026) changed two cases, rewritten by hand: case 10 now has a line, and case 21's
// last night now says the plan is back to holding. Cases 31 to 34 were added by hand for them (30 is the wake job's
// second run, in wakeRunMeets.test.js): the price test said once and then standing, a move with a part not stored,
// a report's fallback line, and a reading given up after three failures.
//
// THE ROUND AFTER THE GATE B SITTING (25 Dec 2026, section 3) changed the line of cases 03 and 22, rewritten by hand: a
// report's line is always code's approved one, whatever sentence the model wrote.

const DAYS = Object.freeze([
  '2027-02-02', '2027-02-03', '2027-02-04', '2027-02-05', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11', '2027-02-12',
  '2027-02-16', '2027-02-17', '2027-02-18', '2027-02-19', '2027-02-22', '2027-02-23', '2027-02-24', '2027-02-25', '2027-02-26',
]);

/** One market day's stored prices. */
const S = (date, close, move = 0.001, o = {}) => ({
  date, close, move, unusual: o.unusual === true,
  fund: { symbol: 'XLI', close: o.fundClose ?? 141.3, move: o.fundMove ?? 0.001 },
  market: { symbol: 'SPY', close: o.marketClose ?? 702.1, move: o.marketMove ?? 0.001 },
});
/** Every market day after `after`, up to `to`, at one close. */
const flat = (after, to, close = 509.1) => DAYS.filter((d) => d > after && d <= to).map((d) => S(d, close));
const START = Object.freeze({ date: '2027-02-01', close: 512.4, fund: { symbol: 'XLI', close: 141.2 }, market: { symbol: 'SPY', close: 701.5 } });
/** What a last check left. */
const LAST = (night, o = {}) => ({
  night, seenItemIds: [], seenReports: [],
  closes: { date: night, close: 509.1, fund: { symbol: 'XLI', close: 141.3 }, market: { symbol: 'SPY', close: 702.1 } },
  priceTestedTo: null, dateReached: false, gapRun: 0, ...o,
});
const PLAN = (o = {}) => ({
  symbol: 'DE', name: 'Deere & Company', followedOn: '2027-02-01',
  question: 'Do rising farm equipment orders show up in Deere\'s next report?',
  fact: { text: 'Deere said large tractor orders for the spring season were ahead of last year.', url: 'https://news.example.com/made-up/deere-spring-orders', publishedDate: '2027-01-28' },
  wrongIf: { check: 'news', text: 'Deere says spring tractor orders have fallen below last year.' },
  peers: [{ symbol: 'CNH', why: 'CNH sells the same large tractors to the same farms.' }],
  health: { state: 'holding', strainedChecks: 0, calmChecks: 0 }, ...o,
});
const PRICE_WRONG_IF = Object.freeze({ check: 'price', text: 'Deere falls 15% from its latest close.', percent: 15, direction: 'falls', close: 512.4, closeDate: '2027-02-01', level: 435.54 });
/** A made-up headline on the stock. */
const H = (id, title, publishedAt, body, symbols = ['DE.US']) => ({ id, title, body, link: `https://finance.example.com/made-up/${id}`, source: 'finance.example.com', publishedAt, symbols });

const BODY_ORDERS = '(made up) Deere & Company said large tractor orders for the spring season had fallen behind last year after two months of weaker crop prices. '
  + 'The company said dealers in the Midwest were holding more unsold machines than a year ago, and that it would build fewer large tractors in the second quarter. '
  + 'Deere gave the update alongside its quarterly results.';
const BODY_DEALERS = '(made up) Several large Deere dealers in the Midwest said farms had cancelled about one in ten spring orders for large tractors after crop prices fell. '
  + 'The dealers said the cancellations came mostly from farms that grow corn and soybeans, and that orders for smaller machines had held up. Deere did not comment.';
const BODY_TURF = '(made up) Deere & Company said on Thursday that it had named a new president of its turf division, which makes mowers and small utility vehicles. '
  + 'The division is the smallest of the company\'s three equipment businesses. The outgoing president is retiring after eleven years in the job.';
const BODY_PLANT = '(made up) Deere & Company said its dealers had taken more orders for large tractors this spring than in any spring since 2022. '
  + 'The company said it would add a second shift at its Waterloo plant to keep up, and that order books for the autumn were already filling.';

const T_ORDERS = 'Deere (DE) says spring tractor orders have fallen behind last year';
const T_DEALERS = 'Deere (DE) dealers report cancelled spring tractor orders';
const T_TURF = 'Deere (DE) names new head of its turf division';
const T_PLANT = 'Deere (DE) adds a shift as spring tractor orders climb';

const Q_ORDERS = 'large tractor orders for the spring season had fallen behind last year';
const L_ORDERS = 'Deere said large tractor orders for the spring season had fallen behind last year.';
const Q_DEALERS = 'farms had cancelled about one in ten spring orders for large tractors';
const L_DEALERS = 'Deere dealers said farms cancelled about one in ten spring orders for large tractors.';
const Q_PLANT = 'it would add a second shift at its Waterloo plant';
const L_PLANT = 'Deere said it would add a second shift at its Waterloo plant.';

const NOTHING_SINCE = (day) => `Nothing new on DE since the last check on ${day}.`;
const GAP_FIGURES = (due) => `DE's report for the period ending Sunday, January 31 was due ${due}. Its figures are not out yet. We will check again on the next market day.`;
const GAP_READING = 'This check could not finish its reading. We will check again on the next market day.';
// the rulings on session 1, section 3, copied word for word
const GAP_READING_SHORT = 'This check could not finish its reading.';
const PRICE_TEST_STOPPED = 'We can no longer test your price wrong-if on DE. A change to its shares means we cannot restate your level exactly.';
const BACK_TO_HOLDING = 'Nothing new has gone against your reason on DE for five checks in a row.';

export const REPLAY_CASES = Object.freeze([
  {
    id: '01', title: 'a quiet night pays nothing', plan: PLAN({ health: { state: 'not_checked', strainedChecks: 0, calmChecks: 0 } }),
    nights: [{
      night: '2027-02-08', wokenBy: ['check_date'], prices: { start: START, sessions: flat('2027-02-01', '2027-02-08'), splits: [] }, reports: [], items: [],
      expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-16', line: 'Nothing new on DE since you followed it.', lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '02', title: 'a headline about another company is not read and nothing is paid', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-16', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-16'), splits: [] }, reports: [],
      // the title names no Deere ticker and the vendor tags three US names: the news reader's own filter drops it
      items: [H('o1', 'Caterpillar raises its dividend for a thirty-first year', '2027-02-12T14:00:00Z', BODY_TURF, ['CAT.US', 'DE.US', 'CNH.US'])],
      expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-23', line: NOTHING_SINCE('Monday, February 8'), lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '03', title: 'a peer\'s report that bears on the reason is a read-through', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-10', wokenBy: ['earnings_peer'], prices: { sessions: flat('2027-02-08', '2027-02-10'), splits: [] },
      reports: [{ symbol: 'CNH', date: '2027-02-10', period: '2026-12-31', timing: 'BeforeMarket', epsActual: 0.41, epsEstimate: 0.36 }], items: [],
      canned: { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: 'CNH reported earnings per share of 0.41', line: 'CNH reported earnings per share of 0.41.' } },
      expect: { result: 'read_through', reason: 'model_read_through', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-18', line: 'A new report may relate to your reason: CNH\'s earnings per share, reported Wednesday, February 10.', lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '04', title: 'the stock\'s own report, figures out: read and decided by the paid step', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['earnings_own'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] },
      reports: [{ symbol: 'DE', date: '2027-02-11', period: '2027-01-31', timing: 'BeforeMarket', epsActual: 4.77, epsEstimate: 5.2 }],
      items: [H('e1', T_ORDERS, '2027-02-11T13:40:00Z', BODY_ORDERS)],
      // the list's order is reports, then moves, then headlines: 1 is the report, 2 is the headline
      canned: { one: { flagged: [1, 2] }, two: { verdict: 'strained', item: 2, quote: Q_ORDERS, line: L_ORDERS } },
      expect: { result: 'strained', reason: 'model_strained', paidSteps: 2, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-12', line: L_ORDERS, lineBy: 'model', gaps: [], known: true, update: true, seenNews: ['e1'] },
    }],
  },
  {
    id: '05', title: 'figures not out: a gap by name, and the next market day', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['earnings_own'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] },
      reports: [{ symbol: 'DE', date: '2027-02-11', period: '2027-01-31', timing: 'AfterMarket', epsActual: null, epsEstimate: 5.2 }], items: [],
      expect: { result: 'data_gap', reason: 'figures_not_out', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: GAP_FIGURES('Thursday, February 11'), lineBy: 'code', gaps: ['figures_not_out'], known: false, update: true },
    }],
  },
  {
    id: '06', title: 'the same gap three market days running, then a standing gap and the plan\'s own schedule', plan: PLAN(), lastCheck: LAST('2027-02-10'),
    nights: ['2027-02-11', '2027-02-12', '2027-02-16', '2027-02-17'].map((night, k) => ({
      night, wokenBy: [k === 0 ? 'earnings_own' : 'check_date'], prices: { sessions: flat(['2027-02-10', '2027-02-11', '2027-02-12', '2027-02-16'][k], night), splits: [] },
      reports: [{ symbol: 'DE', date: '2027-02-11', period: '2027-01-31', timing: 'AfterMarket', epsActual: null, epsEstimate: 5.2 }], items: [],
      expect: [
        { result: 'data_gap', reason: 'figures_not_out', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: GAP_FIGURES('Thursday, February 11'), lineBy: 'code', gaps: ['figures_not_out'], known: false, update: true },
        { result: 'data_gap', reason: 'figures_not_out', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-16', line: GAP_FIGURES('Thursday, February 11'), lineBy: 'code', gaps: ['figures_not_out'], known: false, update: true },
        { result: 'data_gap', reason: 'figures_not_out', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-17', line: GAP_FIGURES('Thursday, February 11'), lineBy: 'code', gaps: ['figures_not_out'], known: false, update: true },
        // the fourth: the gap stands, it is no longer the result, and the next check is five market days on
        { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-24', line: NOTHING_SINCE('Tuesday, February 16'), lineBy: 'code', gaps: ['figures_not_out'], known: false, update: true },
      ][k],
    })),
  },
  {
    id: '07', title: 'a price wrong-if met exactly at the level ends the plan, by code, and nothing is paid', plan: PLAN({ wrongIf: PRICE_WRONG_IF }), lastCheck: LAST('2027-02-08', { priceTestedTo: '2027-02-08' }),
    nights: [{
      night: '2027-02-16', wokenBy: ['check_date'],
      prices: { sessions: [S('2027-02-09', 470.2, -0.076), S('2027-02-10', 451.3, -0.04), S('2027-02-11', 435.54, -0.035), S('2027-02-12', 430.1, -0.012), S('2027-02-16', 440, 0.023)], splits: [] },
      // a new headline is there, and it is not read: the plan has ended (no canned answer, so a paid step would throw)
      reports: [], items: [H('p1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      expect: { result: 'wrong_if', reason: 'price_hit', paidSteps: 0, health: ['broken', 0, 0], ended: true, nextCheck: null, line: 'DE closed at $435.54 on Thursday, February 11, at your wrong-if level of $435.54. This plan has ended.', lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '08', title: 'one cent short of the level is not a hit', plan: PLAN({ wrongIf: PRICE_WRONG_IF }), lastCheck: LAST('2027-02-08', { priceTestedTo: '2027-02-08' }),
    nights: [{
      night: '2027-02-16', wokenBy: ['check_date'],
      prices: { sessions: [S('2027-02-09', 470.2, -0.076), S('2027-02-10', 451.3, -0.04), S('2027-02-11', 435.55, -0.035), S('2027-02-12', 441, 0.013), S('2027-02-16', 444.4, 0.008)], splits: [] },
      reports: [], items: [],
      expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-23', line: NOTHING_SINCE('Monday, February 8'), lineBy: 'code', gaps: [], known: false, update: true, priceTest: { running: true, why: null, since: null } },
    }],
  },
  {
    id: '09', title: 'a split between the level\'s day and the night: the level is restated, then tested',
    plan: PLAN({ wrongIf: PRICE_WRONG_IF, health: { state: 'not_checked', strainedChecks: 0, calmChecks: 0 } }),
    nights: [{
      night: '2027-02-12', wokenBy: ['check_date'],
      // two for one on 10 February: $435.54 becomes $217.77. Before it the closes are near $500, after it near $250.
      prices: {
        start: START,
        sessions: [...flat('2027-02-01', '2027-02-09', 500.6), S('2027-02-10', 250.3), S('2027-02-11', 249.9, -0.002), S('2027-02-12', 217.77, -0.129)],
        splits: [{ date: '2027-02-10', kind: 'exact', ratio: 2 }],
      },
      reports: [], items: [],
      expect: { result: 'wrong_if', reason: 'price_hit', paidSteps: 0, health: ['broken', 0, 0], ended: true, nextCheck: null, line: 'DE closed at $217.77 on Friday, February 12, at your wrong-if level of $217.77. This plan has ended.', lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '10', title: 'a split with no exact ratio: the result is a gap named for the price test, and the plan does not end',
    plan: PLAN({ wrongIf: PRICE_WRONG_IF, health: { state: 'not_checked', strainedChecks: 0, calmChecks: 0 } }),
    nights: [{
      night: '2027-02-12', wokenBy: ['check_date'],
      // the closes after the split are far under $435.54 as written, and are not judged against it
      prices: { start: START, sessions: [...flat('2027-02-01', '2027-02-09', 500.6), S('2027-02-10', 250.3), S('2027-02-11', 249.9, -0.002), S('2027-02-12', 217.77, -0.129)], splits: [{ date: '2027-02-10', kind: 'indicated' }] },
      reports: [], items: [],
      // the result is the gap, by name (Phase 0's default 3). REWRITTEN AFTER THE RULINGS ON SESSION 1 (ruling 2): the
      // first check that meets it says the "can no longer test" line, and the player gets the update with the flag
      // that the price test is not running and why; a gap leaves the health as it was, and the schedule is the plan's own
      expect: {
        result: 'data_gap', reason: 'price_split_no_ratio', paidSteps: 0, health: ['not_checked', 0, 0], ended: false, nextCheck: '2027-02-22', line: PRICE_TEST_STOPPED, lineBy: 'code',
        gaps: ['price_split_no_ratio'], known: false, update: true, priceTest: { running: false, why: 'price_split_no_ratio', since: '2027-02-12' },
      },
    }],
  },
  {
    id: '11', title: 'a date wrong-if: the day before, the day of (strained once, by code), and the day after',
    plan: PLAN({ wrongIf: { check: 'date', text: 'Deere has not reported its quarter by February 12.', date: '2027-02-12' } }), lastCheck: LAST('2027-02-10'),
    nights: [
      {
        night: '2027-02-11', wokenBy: ['request'], prices: { sessions: flat('2027-02-10', '2027-02-11'), splits: [] }, reports: [], items: [],
        expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-19', line: NOTHING_SINCE('Wednesday, February 10'), lineBy: 'code', gaps: [], known: false, update: true },
      },
      {
        night: '2027-02-12', wokenBy: ['request'], prices: { sessions: flat('2027-02-11', '2027-02-12'), splits: [] }, reports: [], items: [],
        expect: { result: 'strained', reason: 'date_reached', paidSteps: 0, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-16', line: 'The date in your wrong-if, Friday, February 12, has passed. We could not confirm whether it happened.', lineBy: 'code', gaps: [], known: false, update: true },
      },
      {
        // said once: the next check does not say it again, and a strained plan's quiet check sends the player nothing
        night: '2027-02-16', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-12', '2027-02-16'), splits: [] }, reports: [], items: [],
        expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['strained', 2, 1], ended: false, nextCheck: '2027-02-17', line: NOTHING_SINCE('Friday, February 12'), lineBy: 'code', gaps: [], known: false, update: false },
      },
    ],
  },
  {
    id: '12', title: 'a model that says a news wrong-if was met: strained, never an ended plan', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('w1', T_ORDERS, '2027-02-11T13:40:00Z', BODY_ORDERS)],
      canned: { one: { flagged: [1] }, two: { verdict: 'wrong_if_claim', item: 1, quote: Q_ORDERS, line: L_ORDERS } },
      expect: { result: 'strained', reason: 'wrong_if_claimed', paidSteps: 2, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-12', line: `A new item may match your wrong-if. It is not confirmed: ${T_ORDERS}, finance.example.com, Thursday, February 11.`, lineBy: 'code', gaps: [], known: true, update: true },
    }],
  },
  {
    id: '13', title: 'a model that cites an item it was not handed: the claim is refused', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('x1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 7, quote: Q_DEALERS, line: L_DEALERS } },
      expect: { result: 'data_gap', reason: 'reading_not_finished', refused: 'item_not_handed', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: GAP_READING, lineBy: 'code', gaps: ['reading_not_finished'], known: false, update: true, seenNews: [] },
    }],
  },
  {
    id: '14', title: 'a quote that is not in the item: the same', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('y1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: 'Deere will close three factories next month', line: L_DEALERS } },
      expect: { result: 'data_gap', reason: 'reading_not_finished', refused: 'quote_not_in_item', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: GAP_READING, lineBy: 'code', gaps: ['reading_not_finished'], known: false, update: true, seenNews: [] },
    }],
  },
  {
    id: '15', title: 'a model\'s line that fails the word rules: code\'s line, and the words kept nowhere', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('z1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: Q_DEALERS, line: 'You should sell your Deere shares before the next report.' } },
      // `absent`: words that may be nowhere in what the check returns
      absent: ['You should sell', 'before the next report'],
      expect: { result: 'strained', reason: 'model_strained', paidSteps: 2, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-12', line: `A new item may go against your reason: ${T_DEALERS}, finance.example.com, Thursday, February 11.`, lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '16', title: 'a refused reservation: the budget\'s gap, and nothing is paid', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], budget: 'used_up', prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('b1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      expect: { result: 'data_gap', reason: 'budget', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-19', line: 'This month\'s research budget is used up. This check read prices and dates only.', lineBy: 'code', gaps: ['budget'], known: false, update: true, seenNews: [] },
    }],
  },
  {
    id: '17', title: 'paid calls stopped by the master switch: the pause\'s gap', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], budget: 'paused', prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('s1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      expect: { result: 'data_gap', reason: 'paused', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-19', line: 'Checks that read the news are paused. This check read prices and dates only.', lineBy: 'code', gaps: ['paused'], known: false, update: true, seenNews: [] },
    }],
  },
  {
    id: '18', title: 'a failed news read: the news gap, and the next market day', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], newsFailed: true, prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [], items: [],
      expect: { result: 'data_gap', reason: 'news_not_read', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: 'We could not read the news on DE for this check. We will check again on the next market day.', lineBy: 'code', gaps: ['news_not_read'], known: false, update: true },
    }],
  },
  {
    id: '19', title: 'strained checks one, two and three pay; the fourth rests; the fifth pays', plan: PLAN(), lastCheck: LAST('2027-02-05'),
    nights: [
      {
        night: '2027-02-08', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-05', '2027-02-08'), splits: [] }, reports: [],
        items: [H('n1', T_DEALERS, '2027-02-08T14:00:00Z', BODY_DEALERS)],
        canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: Q_DEALERS, line: L_DEALERS } },
        expect: { result: 'strained', reason: 'model_strained', paidSteps: 2, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-09', line: L_DEALERS, lineBy: 'model', gaps: [], known: true, update: true, seenNews: ['n1'] },
      },
      {
        night: '2027-02-09', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-09'), splits: [] }, reports: [],
        items: [H('n1', T_DEALERS, '2027-02-08T14:00:00Z', BODY_DEALERS), H('n2', T_TURF, '2027-02-09T14:00:00Z', BODY_TURF)],
        canned: { one: { flagged: [] } },
        expect: { result: 'quiet', reason: 'nothing_flagged', paidSteps: 1, health: ['strained', 2, 1], ended: false, nextCheck: '2027-02-10', line: NOTHING_SINCE('Monday, February 8'), lineBy: 'code', gaps: [], known: false, update: false, seenNews: ['n1', 'n2'] },
      },
      {
        night: '2027-02-10', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-09', '2027-02-10'), splits: [] }, reports: [],
        items: [H('n1', T_DEALERS, '2027-02-08T14:00:00Z', BODY_DEALERS), H('n2', T_TURF, '2027-02-09T14:00:00Z', BODY_TURF), H('n3', 'Deere (DE) opens a parts warehouse in Iowa', '2027-02-10T14:00:00Z', BODY_TURF)],
        canned: { one: { flagged: [] } },
        expect: { result: 'quiet', reason: 'nothing_flagged', paidSteps: 1, health: ['strained', 3, 2], ended: false, nextCheck: '2027-02-11', line: NOTHING_SINCE('Tuesday, February 9'), lineBy: 'code', gaps: [], known: false, update: false, seenNews: ['n1', 'n2', 'n3'] },
      },
      {
        // the fourth in the row rests: free readings only. Its new headline is held, not read. It is one more check in
        // a row with no new strained result (ruling 2: "paid or free"). A headline once read stays on the seen list.
        night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-10', '2027-02-11'), splits: [] }, reports: [],
        items: [H('n3', 'Deere (DE) opens a parts warehouse in Iowa', '2027-02-10T14:00:00Z', BODY_TURF), H('n4', 'Deere (DE) sponsors a farm show in Kansas', '2027-02-11T14:00:00Z', BODY_TURF)],
        expect: { result: 'quiet', reason: 'rest_turn', paidSteps: 0, health: ['strained', 4, 3], ended: false, nextCheck: '2027-02-12', line: null, lineBy: null, gaps: [], known: false, update: false, seenNews: ['n1', 'n2', 'n3'] },
      },
      {
        night: '2027-02-12', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-11', '2027-02-12'), splits: [] }, reports: [],
        items: [H('n4', 'Deere (DE) sponsors a farm show in Kansas', '2027-02-11T14:00:00Z', BODY_TURF), H('n5', 'Deere (DE) updates its mower range', '2027-02-12T14:00:00Z', BODY_TURF)],
        canned: { one: { flagged: [] } },
        // n4 was held by the rest turn and is read now, with n5: the newer first
        expect: { result: 'quiet', reason: 'nothing_flagged', paidSteps: 1, health: ['strained', 5, 4], ended: false, nextCheck: '2027-02-16', line: NOTHING_SINCE('Thursday, February 11'), lineBy: 'code', gaps: [], known: false, update: false, seenNews: ['n1', 'n2', 'n3', 'n5', 'n4'] },
      },
    ],
  },
  {
    id: '20', title: 'a new item on a rest turn is held, and read at the next paying check', plan: PLAN({ health: { state: 'strained', strainedChecks: 3, calmChecks: 0 } }), lastCheck: LAST('2027-02-10'),
    nights: [
      {
        night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-10', '2027-02-11'), splits: [] }, reports: [],
        items: [H('m1', T_PLANT, '2027-02-11T14:00:00Z', BODY_PLANT)],
        expect: { result: 'quiet', reason: 'rest_turn', paidSteps: 0, health: ['strained', 4, 1], ended: false, nextCheck: '2027-02-12', line: null, lineBy: null, gaps: [], known: false, update: false, seenNews: [] },
      },
      {
        // a read-through from a paid step returns the plan to holding at once
        night: '2027-02-12', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-11', '2027-02-12'), splits: [] }, reports: [],
        items: [H('m1', T_PLANT, '2027-02-11T14:00:00Z', BODY_PLANT)],
        canned: { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: Q_PLANT, line: L_PLANT } },
        expect: { result: 'read_through', reason: 'model_read_through', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-22', line: L_PLANT, lineBy: 'model', gaps: [], known: true, update: true, seenNews: ['m1'] },
      },
    ],
  },
  {
    id: '21', title: 'five market days in a row with no new strain return the plan to holding', plan: PLAN({ health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } }), lastCheck: LAST('2027-02-08'),
    nights: [
      ['2027-02-09', '2027-02-08', ['strained', 2, 1], '2027-02-10', NOTHING_SINCE('Monday, February 8'), false],
      ['2027-02-10', '2027-02-09', ['strained', 3, 2], '2027-02-11', NOTHING_SINCE('Tuesday, February 9'), false],
      ['2027-02-11', '2027-02-10', ['strained', 4, 3], '2027-02-12', NOTHING_SINCE('Wednesday, February 10'), false],
      ['2027-02-12', '2027-02-11', ['strained', 5, 4], '2027-02-16', NOTHING_SINCE('Thursday, February 11'), false],
      // the fifth: holding again, and the next check is five market days on. REWRITTEN AFTER THE RULINGS ON SESSION 1
      // (ruling 10): the update says so in the "back to holding" line, once
      ['2027-02-16', '2027-02-12', ['holding', 0, 0], '2027-02-23', BACK_TO_HOLDING, true],
    ].map(([night, after, health, nextCheck, line, update]) => ({
      night, wokenBy: ['check_date'], prices: { sessions: flat(after, night), splits: [] }, reports: [], items: [],
      expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health, ended: false, nextCheck, line, lineBy: 'code', gaps: [], known: false, update },
    })),
  },
  {
    id: '22', title: 'a report that moved: a gap on its first day, then checked once more on its new day and paid once', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [
      {
        night: '2027-02-10', wokenBy: ['earnings_own'], prices: { sessions: flat('2027-02-08', '2027-02-10'), splits: [] },
        reports: [{ symbol: 'DE', date: '2027-02-10', period: '2027-01-31', timing: 'AfterMarket', epsActual: null, epsEstimate: 5.2 }], items: [],
        expect: { result: 'data_gap', reason: 'figures_not_out', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-11', line: GAP_FIGURES('Wednesday, February 10'), lineBy: 'code', gaps: ['figures_not_out'], known: false, update: true },
      },
      {
        // the calendar now shows the report on 17 February: not due yet, so no gap, and the next check is that day
        night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-10', '2027-02-11'), splits: [] },
        reports: [{ symbol: 'DE', date: '2027-02-17', period: '2027-01-31', timing: 'BeforeMarket', epsActual: null, epsEstimate: 5.2 }], items: [],
        expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-17', line: NOTHING_SINCE('Wednesday, February 10'), lineBy: 'code', gaps: [], known: false, update: true },
      },
      {
        night: '2027-02-17', wokenBy: ['earnings_own'], prices: { sessions: flat('2027-02-11', '2027-02-17'), splits: [] },
        reports: [{ symbol: 'DE', date: '2027-02-17', period: '2027-01-31', timing: 'BeforeMarket', epsActual: 5.31, epsEstimate: 5.2 }], items: [],
        canned: { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: 'DE reported earnings per share of 5.31', line: 'Deere reported earnings per share of 5.31.' } },
        expect: { result: 'read_through', reason: 'model_read_through', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-24', line: 'A new report may relate to your reason: DE\'s earnings per share, reported Wednesday, February 17.', lineBy: 'code', gaps: [], known: false, update: true },
      },
    ],
  },
  {
    id: '23', title: 'a plan that ended between the wake and the check: no check, nothing paid', plan: PLAN({ status: 'ended' }), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('q1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      expect: { ran: false, why: 'plan_ended' },
    }],
  },
  {
    id: '24', title: 'an owner who is no longer admitted: the same', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], admission: null, prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('r1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      expect: { ran: false, why: 'not_admitted' },
    }],
  },
  {
    id: '25', title: 'an unusual move with no headline: the three moves side by side, no cause, nothing paid', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-12', wokenBy: ['check_date'],
      prices: { sessions: [...flat('2027-02-08', '2027-02-10'), S('2027-02-11', 461.2, -0.094, { unusual: true, fundClose: 139.6, fundMove: -0.012, marketClose: 704.9, marketMove: 0.004 }), S('2027-02-12', 462.0, 0.002, { fundClose: 139.7, marketClose: 705.1 })], splits: [] },
      reports: [], items: [],
      expect: { result: 'quiet', reason: 'moved_no_reading', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-22', line: 'DE moved -9.4% on Thursday, February 11. Its sector fund moved -1.2% and the market +0.4%.', lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  {
    id: '26', title: 'a wake that arrives after the night\'s check: no second check, and it is closed under the first one\'s id', plan: PLAN(), lastCheck: LAST('2027-02-11', { checkId: 'the-check-of-11-february' }),
    nights: [{
      night: '2027-02-11', wokenBy: ['request'], prices: { sessions: [], splits: [] }, reports: [],
      items: [H('t1', T_DEALERS, '2027-02-11T22:40:00Z', BODY_DEALERS)],
      expect: { ran: false, why: 'night_already_checked', checkId: 'the-check-of-11-february' },
    }],
  },
  {
    id: '27', title: 'a stock among the three symbols the earnings calendar does not know: a standing gap, the schedule unchanged',
    plan: PLAN({ symbol: 'GEF-B', name: 'Greif, Inc.', peers: [] }), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-16', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-16', 61.4), splits: [] }, reports: [], items: [],
      expect: { result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-23', line: 'Nothing new on GEF-B since the last check on Monday, February 8.', lineBy: 'code', gaps: ['earnings_unknown'], known: false, update: true },
    }],
  },
  {
    id: '28', title: 'a paid call lost in a crash: settled, a gap, and no second call', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-08', '2027-02-11'), splits: [] }, reports: [],
      items: [H('l1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
      canned: { one: { lost: true } },
      expect: { result: 'data_gap', reason: 'reading_not_finished', paidSteps: 1, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: GAP_READING, lineBy: 'code', gaps: ['reading_not_finished'], known: false, update: true, seenNews: [] },
    }],
  },
  {
    id: '29', title: 'woken for an unusual move (plan-wake/2): an ordinary check that can end with nothing found', plan: PLAN(), lastCheck: LAST('2027-02-11'),
    nights: [{
      night: '2027-02-12', wokenBy: ['unusual_move'], canSearch: true,
      prices: { sessions: [S('2027-02-12', 461.2, -0.094, { unusual: true, fundClose: 139.6, fundMove: -0.012, marketClose: 704.9, marketMove: 0.004 })], splits: [] },
      reports: [], items: [],
      // one search, and step two reads what it found: a page about something else
      canned: {
        found: { items: [{ url: 'https://markets.example.com/made-up/midday-wrap', title: 'Stocks slip at midday as bond yields rise', host: 'markets.example.com', publishedDate: '2027-02-12', highlights: ['(made up) Shares of several machinery makers fell with the wider market at midday.'] }] },
        two: { verdict: 'none', item: null, quote: null, line: null },
      },
      expect: { result: 'quiet', reason: 'moved_nothing_found', paidSteps: 1, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-22', line: 'DE moved -9.4% on Friday, February 12. Its sector fund moved -1.2% and the market +0.4%. We found no public cause.', lineBy: 'code', gaps: [], known: false, update: true },
    }],
  },
  // ---- added by hand after the rulings on session 1 (case 30 is the wake job's second run, wakeRunMeets.test.js) ----
  {
    id: '31', title: 'a price test that cannot run is said once, then stands: a read-through on the later check is a read-through, and returns the strained plan to holding',
    plan: PLAN({ wrongIf: PRICE_WRONG_IF, health: { state: 'strained', strainedChecks: 1, calmChecks: 0 } }), lastCheck: LAST('2027-02-08', { priceTestedTo: '2027-02-08' }),
    nights: [
      {
        // a split on 10 February with no exact ratio: from that day the level cannot be restated. Said once, here.
        // A gap leaves the health as it was, and a strained plan is checked the next market day.
        night: '2027-02-10', wokenBy: ['check_date'], prices: { sessions: [S('2027-02-09', 509.1), S('2027-02-10', 254.6)], splits: [{ date: '2027-02-10', kind: 'indicated' }] }, reports: [], items: [],
        expect: {
          result: 'data_gap', reason: 'price_split_no_ratio', paidSteps: 0, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-11', line: PRICE_TEST_STOPPED, lineBy: 'code',
          gaps: ['price_split_no_ratio'], known: false, update: true, priceTest: { running: false, why: 'price_split_no_ratio', since: '2027-02-10' },
        },
      },
      {
        // the next check: the gap is recorded and is not the result. The headline is read, and the read-through returns
        // the plan to holding at once. The update still carries the flag.
        night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: [S('2027-02-11', 254.9)], splits: [{ date: '2027-02-10', kind: 'indicated' }] }, reports: [],
        items: [H('v1', T_PLANT, '2027-02-11T14:00:00Z', BODY_PLANT)],
        canned: { one: { flagged: [1] }, two: { verdict: 'read_through', item: 1, quote: Q_PLANT, line: L_PLANT } },
        expect: {
          result: 'read_through', reason: 'model_read_through', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-19', line: L_PLANT, lineBy: 'model',
          gaps: ['price_split_no_ratio'], known: true, update: true, seenNews: ['v1'], priceTest: { running: false, why: 'price_split_no_ratio', since: '2027-02-10' },
        },
      },
      {
        // five market days on, with nothing new: an ordinary quiet check. The gap is on the record and has no line.
        night: '2027-02-19', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-11', '2027-02-19', 254.9), splits: [{ date: '2027-02-10', kind: 'indicated' }] }, reports: [],
        items: [H('v1', T_PLANT, '2027-02-11T14:00:00Z', BODY_PLANT)],
        expect: {
          result: 'quiet', reason: 'nothing_new', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-26', line: NOTHING_SINCE('Thursday, February 11'), lineBy: 'code',
          gaps: ['price_split_no_ratio'], known: false, update: true, priceTest: { running: false, why: 'price_split_no_ratio', since: '2027-02-10' },
        },
      },
    ],
  },
  {
    id: '32', title: 'an unusual move whose sector fund\'s move is not stored: never the result; the line states the parts that are stored', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-12', wokenBy: ['check_date'],
      prices: {
        sessions: [
          ...flat('2027-02-08', '2027-02-10'),
          // the fund's close is stored and its one-day move is not
          { ...S('2027-02-11', 461.2, -0.094, { unusual: true, marketClose: 704.9, marketMove: 0.004 }), fund: { symbol: 'XLI', close: 139.6, move: null } },
          S('2027-02-12', 462.0, 0.002, { fundClose: 139.7, marketClose: 705.1 }),
        ],
        splits: [],
      },
      reports: [], items: [],
      expect: {
        result: 'quiet', reason: 'moved_no_reading', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-22', line: 'DE moved -9.4% on Thursday, February 11. The market moved +0.4%.', lineBy: 'code',
        gaps: ['moves_not_stored'], known: false, update: true, items: ['move:2027-02-11'],
      },
    }],
  },
  {
    id: '33', title: 'a model\'s line about a peer\'s report is not judged: code\'s line is the report\'s own, and names the peer', plan: PLAN(), lastCheck: LAST('2027-02-08'),
    nights: [{
      night: '2027-02-10', wokenBy: ['earnings_peer'], prices: { sessions: flat('2027-02-08', '2027-02-10'), splits: [] },
      reports: [{ symbol: 'CNH', date: '2027-02-10', period: '2026-12-31', timing: 'BeforeMarket', epsActual: 0.31, epsEstimate: 0.36 }], items: [],
      // a report's line is always code's (25 Dec 2026): the model's sentence is not judged, and it is kept nowhere
      canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 1, quote: 'CNH reported earnings per share of 0.31', line: 'CNH came in at 0.31 against an expected 0.36.' } },
      absent: ['came in at', 'against an expected'],
      expect: {
        result: 'strained', reason: 'model_strained', paidSteps: 2, health: ['strained', 1, 0], ended: false, nextCheck: '2027-02-11', line: 'A new report may go against your reason: CNH\'s earnings per share, reported Wednesday, February 10.', lineBy: 'code',
        gaps: [], known: false, update: true, items: ['CNH|2026-12-31|2027-02-10'],
      },
    }],
  },
  {
    id: '34', title: 'a reading that failed three checks in a row is not paid for a fourth time: the headline is shown as an item under the short line', plan: PLAN(), lastCheck: LAST('2027-02-10'),
    nights: [
      {
        // the first failure: a claim tied to an item that was not handed in is refused
        night: '2027-02-11', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-10', '2027-02-11'), splits: [] }, reports: [],
        items: [H('u1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
        canned: { one: { flagged: [1] }, two: { verdict: 'strained', item: 7, quote: Q_DEALERS, line: L_DEALERS } },
        expect: { result: 'data_gap', reason: 'reading_not_finished', refused: 'item_not_handed', paidSteps: 2, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-12', line: GAP_READING, lineBy: 'code', gaps: ['reading_not_finished'], known: false, update: true, seenNews: [], items: ['u1'] },
      },
      {
        // the second: step one's answer cannot be read
        night: '2027-02-12', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-11', '2027-02-12'), splits: [] }, reports: [],
        items: [H('u1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
        canned: { one: { picked: [1] } },
        expect: { result: 'data_gap', reason: 'reading_not_finished', paidSteps: 1, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-16', line: GAP_READING, lineBy: 'code', gaps: ['reading_not_finished'], known: false, update: true, seenNews: [], items: ['u1'] },
      },
      {
        // the third: the turn fails. It is the last check this gap brings forward.
        night: '2027-02-16', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-12', '2027-02-16'), splits: [] }, reports: [],
        items: [H('u1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
        canned: { one: { fail: 'timeout' } },
        expect: { result: 'data_gap', reason: 'reading_not_finished', paidSteps: 1, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-17', line: GAP_READING, lineBy: 'code', gaps: ['reading_not_finished'], known: false, update: true, seenNews: [], items: ['u1'] },
      },
      {
        // the fourth: no paid step is asked for (no canned answer, so one would throw). The headline is marked as seen,
        // named in the record as not read, and shown as an item under the short line. The schedule is the plan's own.
        night: '2027-02-17', wokenBy: ['check_date'], prices: { sessions: flat('2027-02-16', '2027-02-17'), splits: [] }, reports: [],
        items: [H('u1', T_DEALERS, '2027-02-11T13:40:00Z', BODY_DEALERS)],
        expect: { result: 'data_gap', reason: 'reading_given_up', paidSteps: 0, health: ['holding', 0, 0], ended: false, nextCheck: '2027-02-24', line: GAP_READING_SHORT, lineBy: 'code', gaps: ['reading_given_up'], known: false, update: true, seenNews: ['u1'], items: ['u1'] },
      },
    ],
  },
]);

/**
 * The replay's two numbers, counted by hand from the cases above (case 30, the wake job's second run, is a store row
 * in wakeRunMeets.test.js and makes no check of its own here).
 *   The 29 cases of session 1 (the two rewritten ones, 10 and 21, pay nothing before and after):
 *   checks that ran: 01-05 five, 06 four, 07-10 four, 11 three, 12-15 four, 16-18 three, 19 five, 20 two, 21 five,
 *     22 three, 25 one, 27 one, 28 one, 29 one = 42. Not run: 23, 24, 26 = 3.
 *   paid steps: 03, 04, 12, 13, 14, 15 two each = 12; 19: 2+1+1+0+1 = 5; 20: 2; 22: 2; 28: 1; 29: 1 = 23.
 *   checks that paid something: 03, 04, 12, 13, 14, 15 (6), four of 19, one of 20, one of 22, 28, 29 = 14; nothing: 28.
 *   The four cases added after the rulings on session 1:
 *   31: three checks, paid steps 0+2+0 = 2, two paid nothing.   32: one check, none paid.
 *   33: one check, two paid steps.   34: four checks, paid steps 2+1+1+0 = 4, one paid nothing.
 *   Together: 9 checks, 8 paid steps, 4 paid nothing.
 *   All 33 cases: 42+9 = 51 checks; 28+4 = 32 paid nothing; 23+8 = 31 paid steps.
 */
export const SESSION_1_SUMMARY = Object.freeze({ checks: 42, notRun: 3, paidNothing: 28, paidSteps: 23 });
export const EXPECTED_SUMMARY = Object.freeze({ checks: 51, notRun: 3, paidNothing: 32, paidSteps: 31 });
