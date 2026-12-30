// api/_utils/plainLines/__fixtures__/crossedLines.js
//
// Plain plan ideas, words version 2: MADE-UP LINES BY CROSSING. Each list holds one part of a line: ways to say that
// something has not happened, ways to give a time, ways to say that sales fall, and so on. crossed.test.js puts every
// part of one list beside every part of another, so a rule is asked about each pair and not only about the lines somebody
// thought of. WHAT IS RIGHT FOLLOWS FROM THE LISTS a line is made of: no answer stands beside a line.
//
// The company is made up (Quillon Boats, "Quillon" in a stored line). No line is a plan's, a player's or a model's.

/** One list, written as text with " | " between its parts. */
const list = (text) => Object.freeze(text.split('|').map((part) => part.trim()).filter(Boolean));

export const COMPANY = Object.freeze({ symbol: 'QLNB', name: 'Quillon Boats, Inc.' });

// ── (j) ──────────────────────────────────────────────────────────────────────

/** Something has not happened: true on the plan's first day, so a line that waits for a time has to keep the time. */
export const NOT_YET = list(`the agency has not approved the hull | the agency hasn't approved the hull | the agency does not approve the hull | the hull is not approved | the hull remains unapproved
  | no buyer is named | no buyer has been named | Quillon has yet to name a buyer | Quillon fails to name a buyer | Quillon still has no buyer | Quillon names no buyer | there is no deal | the strike is not settled | the strike is still unsettled
  | the yard stays shut | the loan is still unpaid | Quillon is still waiting for the permit | the merger has not closed | the new boat has not shipped | Quillon cannot sign a contract | Quillon is unable to sell the yard | nobody buys the yard
  | Quillon does not win the Navy contract | the court has not ruled | the engine has failed to pass its test | the deal is still pending | nothing is signed | neither yard is open | the yard is yet to open | the Navy never signs
  | the ferry will not be ready | the ferry won't sail | without a buyer, the yard is idle`);
/** By when, until when, for how long, or when it does not. */
export const A_TIME = list(`by June 30 | by June 30, 2027 | by 2027-06-30 | by June | by June 2027 | by the end of June | by the end of 2027 | by 2028 | before 2028 | before June | before its next report | by its next report | by the next earnings report
  | by the end of the year | by year-end | by the end of the quarter | by the third quarter | by the end of the third quarter | by summer | before the summer | by late 2027 | by mid-2027 | within 90 days | within six months | within a year | for two quarters
  | for another quarter | in 2027 | in June | in the third quarter | in the next quarter | at its next report | at the June 12 meeting | on June 30 | until 2028 | until after June | this year | next year | next quarter | during 2027 | at the end of June
  | after two years | as of June 30 | when it reports in May | by the time it reports in May | by the June 30 deadline | by its own deadline | by the agency's June 30 date | in the first half | in the first half of 2027 | by the second half | before Christmas
  | by the holidays | by the end of its fiscal year | before the fiscal year ends | in time for summer | over the next year | in fiscal 2027 | by Q3 | by the end of Q3 2027 | before the vote | by the November election | by the end of the month | in the coming weeks
  | for more than a year | through 2027 | by early June | on or before June 30 | no later than June 30 | later than June 30 | by its next annual meeting | by the next check | in less than a year | for the rest of the year | all year | until the end of 2027
  | in two years | by May's report | before Q2 results | by its May 12 report | by the start of 2028 | early in 2028 | by the middle of next year | by the next meeting | at the next meeting | by the second week of June | by 30 June | by the 30th of June | by 6/30/2027
  | by 2027's end | by the date it set | by the time the next report is out | after its next report | ahead of its next report | prior to June 30 | by that date | by then | when the agency meets in June | within the year | all summer | for the third quarter in a row
  | by Friday | by next week | at year-end | late in 2027 | for a full year | by the time summer starts | before the lease ends | on schedule | at its June 12 investor day | before the first quarter of 2028 | in the second half of 2027 | by FY27
  | by the end of fiscal 2027 | by Thanksgiving | by Labor Day`);
/** What only measures: a state nobody waits for. */
export const MEASURED = list(`sales do not grow | orders do not recover | prices do not improve | Quillon does not sell more boats | Quillon does not beat its forecast | sales stay flat | Quillon shows no growth | sales are not higher | Quillon does not make a profit
  | Quillon fails to grow | orders remain weak | Quillon does not meet its own forecast | sales have not recovered | demand does not pick up | Quillon reports no growth in orders | sales fail to rise`);
/** The time it is measured over or against: a line may leave it out. */
export const MEASURED_OVER = list(`in June | in the third quarter | in 2027 | in the next quarter | next quarter | this year | for the year | over the next two quarters | at its next report | in its next report | from a year before | from June | compared with June
  | for two quarters | in the first half | during the holidays | year over year`);
/** The time it has not happened by, also for what only measures. */
export const MEASURED_BY = list('by June 30 | by June | by the end of the year | by its next report | before 2028 | by the third quarter | until 2028');

// ── (e) ──────────────────────────────────────────────────────────────────────

export const FALLS = list(`Quillon's sales fall | Quillon sells fewer boats | Quillon's revenue misses its forecast | Quillon reports lower sales | Quillon's orders drop 10% | Quillon's margin narrows | Quillon loses money | Quillon loses customers
  | Quillon ships 14% fewer boats | Quillon earns less than it forecast | Quillon stops selling boats to the Navy | Quillon's boat prices fall`);
export const ONE_QUARTER = list(`in the third quarter | in the next quarter | in the quarter | next quarter | for the quarter | in Q3 | in Q3 2027 | in the June quarter | in the quarter ending in June | in its fiscal third quarter | in the third quarter of 2027
  | during the current quarter | over the quarter | in the holiday quarter | this quarter | in a single quarter | in one quarter | in the third quarter from a year before | in the third quarter from the second quarter | in the quarter to June 30
  | in the fiscal quarter ended June 30, 2027 | in the quarter that ends in June | in the third quarter of fiscal 2027 | in 2027's third quarter | in the upcoming quarter | within the quarter | in the third quarter alone | in the quarter, its next report shows
  | in the last quarter of the year | in Q3 from Q2 | from the prior quarter | versus the quarter before`);
export const ONE_YEAR = list(`in the year | for the year | for the full year | in fiscal 2027 | this year | next year | in its fiscal year | over the year | in the full year | in the next fiscal year | during the year | for the whole year | in the year to June 2027
  | in the fiscal year that ends in June | in the year ending June 30, 2027 | in one year | for all of the year | in the year from the year before | in the coming year | in FY27 | this fiscal year | in the calendar year | this year from last year`);
/** Neither one quarter nor one year is the event's own stretch. */
export const NO_ONE_STRETCH = list(`in June | in the first half | by the end of the quarter | by the end of the year | for two quarters | for two straight quarters | for two years | in 2027 | in the last week of the quarter | in the holiday season | for another quarter
  | for a third quarter in a row | for the second year in a row | in both quarters | each quarter | every year | for several quarters | in the second half of the year | after the quarter ends | before the quarter ends | over the next few quarters
  | in three of the next four quarters | on the last day of the quarter | for one more quarter | late in the year | early in the quarter | until next quarter | before next year | at the start of the quarter | in the first month of the quarter
  | in the first nine months of the year | for the fourth quarter running | for the first time in two years | by the third quarter | by next year | in the second and third quarters | in Q2 and Q3 | at a quarter of its yards | by a quarter | at year-end`);

// ── (h and i) ────────────────────────────────────────────────────────────────

/** Events, each as a stored line says it and as a plain line would. */
export const EVENTS = Object.freeze([
  ['Quillon\'s sales fall', 'Quillon Boats sells less'], ['Quillon loses the Navy contract', 'Quillon Boats loses the Navy contract'], ['Quillon cuts its forecast', 'Quillon Boats lowers its own forecast'], ['the Ohio yard shuts', 'the Ohio yard shuts'],
  ['boat orders fall 20%', 'boat orders fall'], ['Quillon delays the new boat', 'Quillon Boats puts off the new boat'], ['a rival wins the Navy order', 'a rival wins the Navy order'], ['the margin drops below 30%', 'Quillon Boats keeps less of each sale'],
  ['the agency rejects the hull', 'the agency turns down the hull'], ['costs rise more than sales', 'costs rise more than sales'], ['three quarters of buyers leave', 'most buyers leave'], ['prices stay flat', 'prices stay flat'],
  ['more than 5 boats are returned', 'buyers return their boats'], ['lower prices hurt profits', 'lower prices hurt profits'], ['June orders fall', 'orders fall'], ['two yards shut', 'yards shut'],
]);
export const JOINED = Object.freeze([(a, b) => `${a} or ${b}`, (a, b) => `${a}, or ${b}`, (a, b) => `either ${a} or ${b}`, (a, b) => `${a} or else ${b}`]);
/** An "or" that only widens one figure, or names one state. */
export const ONE_EVENT_WITH_OR = list(`Quillon's sales fall 20% or more | Quillon's sales fall by 10% or more in the third quarter | Quillon's margin is 15% or lower | Quillon's margin comes in at or below 30% | the yard opens in June or later | the price falls to $5 or less
  | Quillon shuts one or two yards | Quillon shuts two or more yards | Quillon loses a third or more of its buyers | orders fall 5 to 10 percent or more | Quillon delivers 40 boats or fewer | Quillon delivers 40 or fewer boats | Quillon delivers 40 boats or so
  | growth is 0% or lower | Quillon opens the yard on or after June 30 | Quillon shuts the yard for a day or two | orders fall for two quarters or more | orders fall for two or three quarters | the margin is 6% or 7% | the yard opens in June or July
  | a boat costs $40 or $50 more | orders are 20% or more below the year before | sales come in at $62.3 billion or lower | the backlog falls to 40 boats or below | one or more yards shut | one or both yards shut | whether or not the Navy pays, orders fall
  | Quillon sells half or less of its boats`);
export const THE_STOCK = list(`the stock | Quillon's stock | its shares | the shares | shares | the share price | its stock price | Quillon stock | Quillon shares | the common stock | the company's stock | the price of the stock | the stock price | shares of Quillon | stock`);
export const ITS_MOVE = list(`falls 15% | falls 15% from its latest close | drops 15 percent or more | closes 15% lower | loses 15% | is 15% below its December 9 close | sinks to $34 | trades below $34 | slides 15% in a week | hits $34 | is down 15% | closes at $34 or lower
  | has fallen 15% | ends a day 15% under the December 9 close | breaks below $34 | gives up 15% | drops | moves 15% lower | comes down 15%`);
export const NOT_THE_STOCK = list(`boat sales | the backlog | its market share | Quillon's market share | dealers' stock | a rival's stock | the stock of unsold boats | its stock of boats | dealer stock | earnings per share | the dividend per share | boat prices | the oil price
  | the margin | stock levels | its share of the market | its share of Navy orders | orders | a rival's share price | too much stock | the number of its shares`);
export const A_FALL = list('falls 15% | falls 15% from a year before | drops 15 percent or more | loses 15% | sinks to $34 | is down 15% | rises 15% | falls below 40');

// ── (b) ──────────────────────────────────────────────────────────────────────

export const A_THING = list(`the hull | Quillon's new boat | a ruling | the merger | full production at the Ohio yard | the next sales report | a decision on the hull | the third yard | approval of the engine by the agency | the yard's expansion`);
export const NOT_DUE = list(`is not expected | isn't expected | is not due | is not planned | is not scheduled | is not expected to ship | is not scheduled to begin | is not anticipated | was not expected | has not been scheduled`);
export const BEFORE_A_TIME = list(`before 2028 | until 2028 | before the end of 2027 | before June 2027 | until the third quarter of 2027 | before late 2027 | until next year | before June 30, 2027 | until after the summer | before fiscal 2028 | until at least 2028
  | before spring | until some time in 2028 | before its next report | before Q3 2027 | until the end of the year`);
export const HAPPENS = list(`is no longer expected | has not been approved | is not ready | has not opened | does not ship | is delayed | is pushed back | slips | is now expected | is late | has not been signed | is cancelled`);
export const BY_A_TIME = list('by June | before 2028 | by June 30, 2027 | until 2028 | by the end of the year | before its next report');

// ── (g) ──────────────────────────────────────────────────────────────────────

export const POINTS = list('this | last | next | past | coming | current');
export const HOW_MANY = Object.freeze(['', 'two ', '3 ', 'few ', 'holiday ', 'fiscal ', 'full ', 'two or three ', 'couple of ', 'twelve ']);
export const TIMES = list('year | years | month | months | week | weeks | season | spring | summer | autumn | winter');
export const FINE_TIMES = list(`at its next report | than in its last report | than a year before | than a year earlier | than in the week before | in its last two reports | in the season | every summer | in winter | now | in the first months of the year | than its past sales
  | than its current boats | when the next boat comes | for a year | in its next full-year report | that last ten years`);

// ── (f) ──────────────────────────────────────────────────────────────────────

export const ORDINALS = list('third | fourth | fifth | tenth');
export const COUNTED_THINGS = list(`plant | factory | store | shop | yard | mine | ship | plane | model | drug | trial | test | launch | recall | strike | delay | lawsuit | contract | order | customer | buyer | supplier | rival | bank | deal | vote | hearing | warning | city
  | chief | product | reactor | hotel | warehouse | report | outage`);
export const A_PLACE = Object.freeze([
  (o, n) => `Quillon Boats opens a ${o} ${n}`, (o, n) => `a ${o} ${n} opens late`, (o, n) => `a ${o} ${n} is late`, (o, n) => `its ${o} ${n} opens late`, (o, n) => `the ${o} ${n} fails`, (o, n) => `Quillon Boats faces a ${o} ${n} in the north`,
  (o, n) => `a ${o} ${n} does not open`, (o, n) => `Quillon Boats shuts a ${o} ${n} and cuts jobs`, (o, n) => `there is a ${o} ${n} at the yard`,
]);
export const WHOLES = list('its buyers | its boat sales | the yards | its workers | its value | all orders | its cash | plants');
export const A_PART = Object.freeze([
  (o, w) => `Quillon Boats loses a ${o} of ${w}`, (o, w) => `Quillon Boats loses about a ${o} of ${w}`, (o, w) => `Quillon Boats loses one ${o} of ${w}`, (o, w) => `Quillon Boats loses two ${o}s of ${w}`, (o, w) => `${w} fall by a ${o}`, (o, w) => `${w} fall a ${o}`,
  (o, w) => `${w} drop more than a ${o}`, (o, w) => `${w} are down a ${o}`, (o, w) => `${w} are a ${o} lower`, (o, w) => `${w} are a ${o} smaller than before`, (o, w) => `Quillon Boats cuts ${w} by nearly a ${o}`, (o, w) => `another ${o} of ${w} goes`,
]);
export const A_PART_BESIDE = list('drop in sales | loss | cut | stake | fewer boats | less money | off its price | below the year before | as many boats | new orders | market value | store visits | smaller fleet | cheaper boats | slower growth');
