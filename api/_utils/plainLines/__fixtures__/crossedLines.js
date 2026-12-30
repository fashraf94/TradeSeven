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
export const NOT_YET = list(`the agency has not approved the hull | the agency withholds approval of the hull | the agency hasn't approved the hull | the agency does not approve the hull | the hull is not approved | the hull remains unapproved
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
  | Quillon fails to grow | orders remain weak | Quillon does not meet its own forecast | sales have not recovered | demand does not pick up | Quillon reports no growth in orders | sales fail to rise | Quillon does not grow sales
  | Quillon does not grow its order book | Quillon does not increase its profit | Quillon does not improve its output | Quillon fails to add customers | Quillon does not add streaming subscribers | Quillon does not win new boat buyers | Quillon does not gain any paying members`);
/** "Has not yet", with a time that is no limit: it has not happened by then either. */
export const STILL_NOT = list('the yard is still not open at the June 30 launch | the yard has not reopened in June | the yard has yet to reopen in 2027');
/** The time it is measured over or against: a line may leave it out. */
export const MEASURED_OVER = list(`in June | in the third quarter | in 2027 | in the next quarter | next quarter | this year | for the year | over the next two quarters | at its next report | in its next report | from a year before | from June | compared with June
  | for two quarters | in the first half | during the holidays | year over year`);
/** The time it has not happened by, also for what only measures. */
export const MEASURED_BY = list('by June 30 | by June | by the end of the year | by its next report | before 2028 | by the third quarter | until 2028');
/** The yard has not opened by a day: what a clause may say of it with no "not" is as true on the plan's first day. */
export const AS_IT_STANDS = list(`the yard is closed | the yard is shut | the yard is offline | the yard is down | the yard is idle | the yard sits empty | the yard sits dark | the yard is on hold | the yard is halted | the yard is suspended | the yard is out of service | the yard is overdue
  | the yard stands still | the yard is awaiting its permit | the yard is under review | the yard goes unopened | the yard lies idle | work at the yard is paused | the strike at the yard goes on | the talks about the yard continue`);
/** Events that fail at a time that is no limit, each with a clause that says so with a "not"; and what a line may say they lead to. */
export const A_FAILURE = Object.freeze([['Quillon\'s new engine fails its safety test', 'the new engine does not pass its safety test'], ['Quillon\'s hull fails inspection', 'the hull does not pass inspection'],
  ['Quillon\'s bid for the Navy contract fails', 'Quillon Boats does not win the Navy contract'], ['Quillon fails a federal audit', 'Quillon Boats does not pass a federal audit']]);
export const WHEN_IT_FAILS = list('in June | in 2027 | in the first half | in the third quarter | next year | in its next report | at the June meeting');
export const WHAT_FOLLOWS = list(`, forcing Quillon to delay the launch | , leading regulators to ground the fleet | , sending it to smaller buyers | , causing lenders to pull credit | , which leads buyers to wait | , leaving the yard without work | , so no boats ship | , meaning no boats ship
  | , leaving no buyer for the yard | and has to delay the launch | after regulators move to block it | because it is hard to build | as lenders ask to be paid | , a blow to its plan to grow
  | , prompting it to cut jobs | only to be filed again | . Management intends to try again | , and Quillon agrees to sell the yard | as buyers turn to rivals | because lenders refuse to pay
  | , and regulators ask it to run another | , and its board votes to sell the unit | , with partners declining to fund it further | after the agency tells the yard to stop | , with little money left to try again | and has to be filed again | and the agency orders Quillon to stop
  | due to fuel leaks | owing to fuel leaks | , due to fuel leaks | thanks to a weak pump | when exposed to salt water | forcing a delay to deliveries | forcing it to delay the launch | next to a rival
  | because of damage to the hull | after a rival offers to pay more | after its partner refuses to extend talks | after lenders decline to fund it | after the state agrees to buy a rival | , leaving it with little to sell | , leading it to cut jobs | , so it has to start again | , a blow to the yard | to the relief of its rivals
  | , sending buyers to rivals | , pushing the launch to 2028 | and it returns to talks | and the yard goes back to work on it | . It has to try again | . The Navy picks a rival to build it | with buyers set to leave | as buyers switch to rivals | as costs rise to a record | as costs rise to record levels | when shipped to Europe
  | on boats shipped to Europe | compared to a year before | relative to its rivals | in contrast to its rivals | , contrary to its forecast | according to the agency | , according to the agency | in the run-up to the launch | , next to last of six | as the agency begins to test it | in a test open to buyers
  | in front of buyers flown to Ohio | with costs up to 40 a boat | over repairs made to older boats | over the price it agreed to pay | over what it owes to its lenders | , adding to its costs | , adding to costs`);
/** The closed class of words that may begin what stands between "fails" and its "to": adverbs, counts, times told without "in", and the words that join a place, a reason or a condition. */
const CLOSED_CLASS = list(`once again | yet again | twice | three times | many times | a second time | a third time | the second time | for a third straight year | this time | on its second try | at the second attempt | in two attempts | after months of talks | in court | at trial | on appeal
  | in talks | before a judge | outright | altogether | entirely | narrowly | publicly | so far | as planned | as promised | as hoped | alone | on its own | together with its partner | without its partner | without a partner | despite new funding | in spite of help | amid a strike | amid weak demand | because of a strike
  | due to a strike | owing to a strike | thanks to a strike | for want of buyers | over price | over a price gap | through its dealers | via its dealers | across Europe | in Ohio | at its Ohio yard | outside Ohio | near its plant | within its budget | even with help | if costs rise | while costs rise | when costs rise
  | since costs rise | unless costs fall | until costs fall | in either report | at both hearings | anew | afresh | instead | still | first | early | late | soon | both times | every time | each time | time and again | against a rival | beyond its first yard | between two hearings | by a wide margin | like its rivals
  | unlike its rivals | in an effort | in its bid | with its bid | in the push | following a review | given its debts | past its deadline | throughout the review | around the review | among its rivals | contrary to its promise | regardless of cost`);
/** What may stand between "fails" and its "to": the "to" is still that of "fails", and the clause has to keep the time. */
export const FAILS_FIRST = list(`by June 30 | by June 30, 2027, | , by June 30, | in talks with the union by June 30 | in the shareholder vote on June 30 | by June 30 and again by September | in the two years after the merger | by mid 2027, despite new funding, | before the vote | in June | at its next report
  | when it reports in May | until 2028 | this year | , despite a new chief, by June 30, | after two tries by June 30 | under its new chief by June 30 | by June 30, as promised, | in its plans for the yard by June 30 | for lack of money by June 30 | within two years | by the June 30 deadline | , as costs rise, by June 30,`);
export const ASIDES = list(`in a second try | once more | again | repeatedly | , as expected, | , despite a new chief, | , with little money left, | , which it had promised, | , for the second time, | for lack of money | under its new chief | after two tries | with its partner | , however, | in the shareholder vote | in its plans
  | ${CLOSED_CLASS.join(' | ')}`);
export const TO_DO = Object.freeze([['to open its yard', 'the yard is not open'], ['to win approval for its hull', 'the hull is not approved'], ['to reach a deal with the union', 'Quillon Boats does not reach a deal with the union'], ['to record a profit', 'Quillon Boats does not make a profit']]);
/** The stored line that a plain "Quillon fails again to open its yard" was written from, and its time. */
export const NOT_YET_SHORT = Object.freeze([[(todo) => `Quillon fails ${todo}`, 'by June 30'], [(todo) => `Quillon does not manage ${todo}`, 'by September 1'], [(todo) => `Quillon has not been able ${todo}`, 'in June'], [(todo) => `Quillon is unable ${todo}`, 'by the end of 2027']]);
/** A thing that goes on, and the "not" that stands in what follows it, with a time of its own. */
export const GOES_ON = list('the review drags on | the deal slips | regulators stall | talks go on | Quillon loses its partner');
export const SO_NOT = Object.freeze([['so the hull is not approved', 'the hull is not approved'], ['meaning the deal does not close', 'the deal does not close'], ['leaving Quillon without approval', 'Quillon Boats does not have approval'], ['which means no deal is signed', 'no deal is signed'], ['leaving the yard unsold', 'the yard is not sold']]);
/** Events told without a "not", each with a clause that tells it with one, and a clause that does not. */
export const TOLD_WITHOUT_NOT = Object.freeze([['the agency rejects the hull', 'the hull is not approved', 'the agency turns down the hull'], ['the agency refuses to approve the hull', 'the agency does not approve the hull', 'the agency turns down the hull'], ['the agency declines to clear the hull', 'the hull is not cleared', 'the agency turns down the hull'],
  ['Quillon\'s bid fails', 'Quillon Boats does not win the bid', 'the bid of Quillon Boats fails'], ['Quillon loses the Navy contract', 'the Navy contract is not renewed', 'Quillon Boats loses the Navy contract'], ['the merger falls apart', 'the merger does not close', 'the merger falls apart'], ['Quillon shelves its new boat', 'the new boat is not built', 'Quillon Boats shelves its new boat'],
  ['the Ohio yard stands idle', 'the Ohio yard has no work', 'the Ohio yard runs out of work'], ['the council blocks the Ohio yard', 'the Ohio yard is still not open', 'the council blocks the Ohio yard']]);
export const TIMES_OF_ITS_OWN = list('by June 30 | before the vote | by the end of the year | until 2028 | by its next report | in time | in June | in the third quarter | in 2027');
/** How long a thing stays as it is, with a time beside it: a clause that keeps how long keeps its time. */
export const FOR_HOW_LONG = list('for two weeks | for a month | for more than two weeks | for a year or more | for half a year | for 90 days');
/** Clauses that may say it too, or tell of a thing that happened; stored lines of things that happened, each at a time that is no limit. */
export const MAY_HAVE_HAPPENED = list('the yard is halted | the opening is put off | the hull is held back | the yard is behind schedule | the launch is late | the yard is offline | the new line is delayed | the work is suspended | prices are down | the line is paused | the bill is overdue | the yard is out of service | the permit is held up | the money is frozen');
export const HAPPENED = list(`Quillon's shipments are late in 2027 | Quillon halts the yard in 2027 | Quillon's sales are down in its next report | Quillon's boat prices are down in the third quarter | the Navy delays its order in June`);
/** What only measures, said short. */
export const MEASURED_SHORT = list(`Quillon's sales do not grow | Quillon does not grow its sales | Quillon's orders do not recover | Quillon does not sell more boats | Quillon's sales stay flat`);
/** A limit that holds a day of its own, and the same limit without the day. */
export const DATED_LIMITS = Object.freeze([['by its next report, June 30', 'by its next report'], ['before the vote on June 30', 'before the vote'], ['by the end of the quarter, June 30', 'by summer'], ['before the holidays, by December 20', 'before the holidays'],
  ['by the next meeting, on June 12', 'by the next meeting'], ['by its next report in June', 'by its next report']]);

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

/** A result of one quarter, or of one year, and how it goes: "third-quarter revenue declines" is the verb, and one quarter. */
export const OF_A_QUARTER = list('third-quarter | quarterly | Q3 | fourth-quarter | next-quarter');
export const OF_A_YEAR = list('annual | full-year | fiscal 2027 | yearly');
export const A_RESULT = list('revenue | profit | output | boat revenue | income from ferries');
export const GOES = list(`falls | declines | drops | decreases | slips | shrinks | misses its forecast | misses estimates | weakens | comes in below its forecast | is lower | is down 5% | falls short of its forecast | slows | is weaker than expected | fails to grow | stays flat | disappoints | widens | deepens | narrows | worsens | swells | erodes | cools | fades | picks up | builds up | deteriorates`);
export const SHOWN_GOING = list('falling | down | down 5% | lower than its forecast | declining | weaker than expected | shrinking');
/** Lines that count quarters, or years, each in its own way: more than one, or one more. */
export const COUNTED_QUARTERS = list(`Quillon's sales fall in each of its next two quarterly reports | Quillon's sales fall in either of its next two quarterly reports | Quillon's next two quarterly reports show falling sales | Quillon reports lower sales in two of its next four quarterly reports
  | Quillon reports lower sales in back-to-back quarterly reports | Quillon's sales fall in each of its next three quarterly reports | Quillon posts a second quarterly loss | Quillon posts its third straight quarterly loss | Quillon posts another quarterly loss
  | Quillon posts one more quarterly decline in sales | Quillon posts several quarterly losses | Quillon posts further quarterly declines in sales | Quillon posts quarterly losses | Quillon's quarterly reports show falling sales | Quillon's sales fall this quarter and next
  | Quillon's sales fall in the quarter and the following one | Quillon posts its second weak quarter | Quillon's sales fall through the third quarter | Quillon's sales fall in every quarterly report | Quillon's sales fall in the second and third quarterly reports
  | Quillon's sales fall in this quarterly report and the next | Quillon's sales fall in Q3 and again in Q4 | Quillon's sales fall in Q3 as well as Q4 | Quillon's sales fall in the third quarter and again in the fourth | Quillon's sales fall in the third quarter, then in the fourth
  | Quillon's sales fall in any quarter | Quillon's sales swing from quarter to quarter | Quillon's sales fall in the summer quarter of each year | Quillon's sales fall in the first three quarters | Quillon's sales fall in the next few quarterly updates`);
export const COUNTED_YEARS = list(`Quillon's sales fall in each of its next two annual reports | Quillon posts a second annual loss | Quillon posts its third straight annual loss | Quillon posts another annual loss | Quillon's annual reports show falling sales | Quillon's sales fall this year and next
  | Quillon's sales fall in fiscal 2027 and fiscal 2028 | Quillon posts two more annual losses | Quillon's sales fall in fiscal 2027 and again in 2028 | Quillon's sales fall in the year and the following one | Quillon's sales fall in every annual report | Quillon's sales fall in the next few years`);
/** One report tells of one quarter or year; several, of several. */
export const ONE_REPORT = list('its next report | its next quarterly report | the third-quarter report | its next earnings call | its next trading update | one report');
export const SEVERAL_REPORTS = list('each of its next two reports | both reports | two of its next four earnings calls | either of its next two reports | three straight reports | every report | its next two updates | back-to-back reports | each earnings report | 3 reports');
/** Set against the quarter before, or the year before; and lines that compare with something else, or with nothing. */
export const FROM_THE_QUARTER_BEFORE = list(`Quillon's third-quarter sales fall from the second quarter | Quillon's sales are lower in Q3 than in Q2 | Quillon's sales fall sequentially | Quillon's sales fall sequentially in its next report | Quillon's sales decline in the third quarter from the second
  | Quillon's Q1 sales fall below Q4 | Quillon's Q3 2027 sales fall below Q2 2027 | Quillon's sales fall quarter over quarter | Quillon's sales fall from the quarter before | Quillon sells less than in the prior quarter | Quillon's sales fall below last quarter`);
export const NOT_THE_QUARTER_BEFORE = list(`Quillon's second-quarter sales fall below the third quarter | Quillon's Q3 2027 sales fall below Q2 2026 | Quillon's third-quarter sales fall from the first quarter | Quillon's third-quarter sales fall | Quillon's Q3 sales fall from a year earlier
  | Quillon's September sales fall sequentially | Quillon's annual sales fall sequentially | Quillon's Q4 sales fall from Q1 | Quillon cuts its quarterly forecast | Quillon's third-quarter sales miss its forecast`);
export const FROM_THE_YEAR_BEFORE = list(`Quillon's annual sales fall below the year before | Quillon's annual sales fall from a year earlier | Quillon's sales fall below last year | Quillon's fiscal 2027 sales fall below fiscal 2026 | Quillon's annual sales fall year over year | Quillon's annual sales fall at every yard year over year
  | Quillon's annual sales fall | Quillon's full-year sales decline by 10% | Quillon's sales drop in fiscal 2027 | Quillon sells fewer boats for the year | Quillon reports lower annual sales`);
export const NOT_THE_YEAR_BEFORE = list(`Quillon cuts its annual sales forecast | Quillon's annual sales fall short of its forecast | Quillon's fiscal 2027 sales miss its own target | Quillon's annual sales growth falls | Quillon's annual sales fall below its target | Quillon's annual sales disappoint | Quillon sells fewer boats for the year than it planned | Quillon's third-quarter sales fall from the second quarter`);
/** Paid or sold by the quarter or the year: the event has no such stretch. */
export const PAID_BY_IT = Object.freeze([['Quillon cuts its quarterly dividend', 'three'], ['Quillon\'s annual dividend is cut', 'twelve'], ['Quillon raises its annual fee', 'twelve'], ['Quillon loses annual subscribers', 'twelve'], ['Quillon ends its quarterly payout', 'three']]);

/** A year's own result that falls or rises, set against nothing else; and one that is set against something, or does not fall. */
export const A_YEAR_FALLS = list(`Quillon's annual sales fall | Quillon's full-year revenue declines | Quillon's annual sales are lower | Quillon's full-year sales are down 10% | Quillon's annual sales slip | Quillon sells fewer boats in fiscal 2027 | Quillon reports lower annual sales | Quillon's annual sales fall more than 10%`);
export const A_YEAR_AGAINST_MORE = list(`Quillon's annual sales fall short of its forecast | Quillon's annual sales growth falls | Quillon cuts its annual sales forecast | Quillon's annual sales stop falling | Quillon's third-quarter sales fall | Quillon's sales fall for two years | Quillon's annual sales fall from a record
  | Quillon's fiscal 2027 sales fall from fiscal 2025 | Quillon's annual sales fall from pre-pandemic levels | Quillon's annual sales are lower relative to 2019 | Quillon's annual sales disappoint | Quillon's annual margin falls to less than 10%`);
/** Paid by the quarter or the year, and measured: the result has the stretch. */
export const PAID_AND_MEASURED = list('subscription revenue | fee revenue | membership sales | lease revenue | rental income | premiums');

// ── every rule: how an ordinary line goes on ─────────────────────────────────

/** A time after what the line says, and a circumstance that is none. What a rule answers does not turn on either. */
export const ENDS_WITH_A_TIME = list(`YoY | y/y | year over year | vs a year ago | versus last year | vs the year before | from a year earlier | from the year before | compared with last year | against the same quarter a year before | next quarter | last quarter | next month | next year | this year | next week
  | so far this year | heading into spring | in its next report | when it next reports | at its next report | in the third quarter | in the next quarter | for the quarter | for the year | for the full year | in 2027 | in fiscal 2027 | in June | following its report | in the second half | at its next earnings report | in the quarter that ends in June | following results`);
export const ENDS_OTHERWISE = list(`so far | amid weak demand | amid a selloff | given weak demand | combined | overall | on average | excluding boats | excluding one-off items | before one-off items | net of returns | per boat | organically | intraday | in constant currency | on a like-for-like basis | as costs rise | as buyers wait
  | as interest rates stay high | as the strike goes on | because buyers wait | because of the recall | after the recall | since the recall | despite lower prices | while costs rise | even as prices fall | even after price cuts | once the contract ends | at every yard | at its Ohio yard | across its yards | in Ohio | in the U.S.
  | in Europe and Asia | outside the U.S. | among Navy buyers | for its largest boats | with no new Navy order | without a rebound | on weak demand | again | due to the strike | owing to the strike | thanks to lower prices`);

// ── the tail that says what an event would mean (b, h and i) ─────────────────

/** At least one for each word that begins such a tail. Most hold an "or" of their own, which joins no two events. */
export const WOULD_MEAN = list(`, which would mean tariffs or weak demand | , so buyers wait or leave | , thus it sells or shuts a yard | , forcing it to cut jobs or shut a yard | , leading buyers to wait or leave | , leaving the yard with one boat or none | , causing lenders or partners to leave
  | , sending buyers to rivals or to other boats | , pushing the launch to 2028 or beyond it | , prompting it to cut jobs or prices | , making boats cost more or sell less | , meaning costs rise or buyers leave | , keeping the yard idle or half full | , putting the yard or the dock at risk
  | , bringing in tariffs or higher costs | , allowing a rival to grow or to cut prices | , driving buyers or partners away | , costing it jobs or buyers | , cutting jobs or pay | , ending its work with the Navy or the Coast Guard | , showing that tariffs or weak demand hurt it
  | , as its report states for boats or ferries | , as its next report says of boats or ferries | , as the third-quarter report shows for boats or ferries | , as Quillon's annual sales report reports for boats or ferries
  | , as its report states | , so buyers wait | , which would cost it $1.2 billion | , so buyers wait or leave, which would mean idle docks or fewer jobs`);
/** What stands behind a comma and is no such tail: a second thing, a cause. */
export const NO_SUCH_TAIL = list(`, and boat orders fall | , but buyers leave | , while boat orders fall | , as buyers wait | , as retailers cut orders | , as trade shows close | , as its report disappoints | , as planned | , a blow to the yard`);
/** Tails with a point inside, which ends no sentence, and tails with a sentence behind them. */
export const HOLDS_A_POINT = list(`, so the St. Louis yard stays shut | , which would leave it at No. 3 | , which would mean cuts by Dec. 9 | , showing that Mr. Hale was right | , which would help Harrow Inc. win work | , so buyers wait. That hurts sales | , so buyers wait. Boat orders fall | , so buyers wait! Boat orders fall`);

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
  | Quillon sells half or less of its boats | Quillon's sales fall 20% or more from last year | Quillon loses 20% or more of its buyers | Quillon's sales fall 20% or more this quarter | Quillon's sales fall 5% or more annually`);
/** One state said by its two halves; clauses that hold both of them, and clauses that hold one or neither. */
export const FLAT_OR_LOWER = list(`sales are flat or lower | sales are flat or slightly down | sales are flat or somewhat lower | sales are flat or even lower | sales are lower or flat | sales stay flat or fall | sales stay flat or fall slightly | sales are unchanged or worse | Quillon reports flat or slightly lower sales
  | sales stop growing or start to shrink | sales do not grow or even fall`);
export const HOLDS_BOTH = list(`sales do not grow | Quillon does not grow its sales | sales stop growing | sales are not up | sales are not higher | Quillon sells no more boats than before | sales are flat or fall | Quillon does not sell more boats
  | Quillon keeps no more of each sale | Quillon does not keep more of each sale | Quillon keeps no more profit from each sale than before | Quillon does not keep a larger share of each sale | Quillon makes no more profit on each boat than before`);
export const HOLDS_ONE = list('sales fall | sales stay flat | sales are lower | Quillon sells fewer boats | sales never recover | sales do not grow as fast | Quillon gets no more orders | sales are not up as much | Quillon keeps less of each sale | Quillon keeps more of each sale | Quillon keeps as much of each sale');
/** A figure that is widened, and a state said by its two halves, each to be ended in every way above. */
export const WIDENED = list(`Quillon's sales fall 20% or more | Quillon's margin falls 2 points or more | Quillon loses 40 boats or more | Quillon's sales fall by $2 billion or more | orders fall by 10 percent or more | Quillon's sales fall by a third or more`);
export const A_STATE = list('sales are flat or lower | sales stay flat or fall | sales are flat or slightly down | sales do not grow or fall');
/** Behind the second half: a thing of its own, so the line joins two events after all. */
export const A_THING_OF_ITS_OWN = list(`short of its forecast | slightly short of its forecast | somewhat short of its forecast | sharply at its Ohio dealers | sharply from first place | sharply behind rivals in the rankings | in the rankings | behind its rivals | from first place | below its forecast
  | in market share | in app store charts | in customer satisfaction scores | in its credit rating | on the bestseller list | in brand value | in store traffic | in profit margin | on the app store charts | in owner surveys`);
/** ... and a reason or a place that holds a word of measure: the same state. */
export const A_REASON_THAT_MEASURES = list(`on weak customer retention | on fewer boat tests | on lower quality boats | on a lower share of charter buyers | on weak reviews | on a loss of market share | on slower traffic | with no new reviews | with weak retention among Navy buyers | for its test boats
  | in its test markets | in its quality control unit | at its test yard | on falling customer satisfaction | on thin margins | on poor test results | on its lower share | on customer retention problems`);
/** The same measures with no word that says why: the company slips on them, and that is another thing. */
export const SLIPS_ON = list('quality | customer satisfaction | reliability tests | its review scores | its resale value | share of wallet | retention | margins | store traffic | brand awareness | its safety ratings');
/** How long or how much, "or more", and what may stand behind it: one figure still. */
export const OR_MORE = list('by a year or more | by half or more | for two months or more | for three quarters or more | for a week or so | for a year or two | for ten days or more | by 40 boats or more | for six weeks or longer');
export const BEHIND_IT = list(`past 2027 | beyond June | starting in June | beginning in May | running | in a row | into 2028 | until the strike ends | relative to its plan | next to its forecast | compared with 2026 | and buyers leave | under the new chief | but not in Ohio | near the coast`);
/** A time right before the "or", which "more" does not widen; events that begin with a word that compares; and what puts a number close before a state. */
export const TIMES_BEFORE_OR = list(`in June | in 2027 | in Q3 | in Q3 2027 | in fiscal 2027 | in the third quarter | next quarter | by June 30 | in its next report | in the second half | this year | in the first half of 2027 | by the end of 2027 | in June 2027 | in its next two reports | in the June quarter | this quarter | by June 30, 2027 | in late 2027 | in the summer of 2027 | on Friday`);
export const LENGTHS_BEFORE_OR = list('for a year | for two quarters | for ten days | by a third');
/** Dates that "or later" does widen. */
export const A_DATE = list(`on June 30 | on June 30, 2027 | by June 30 | in June | in June 2027 | in 2028 | by 2028 | in late 2027 | in fiscal 2028 | in Q3 | in Q3 2027 | in the third quarter | in the third quarter of 2027 | in the second half | at the end of 2027 | by year-end | next year
  | in summer | in the summer of 2027 | on Friday | at its next report | in the week of June 12`);
export const OR_LATER = list('later | sooner | earlier | beyond | thereafter | later than planned');
export const EVENTS_THAT_COMPARE = list(`more boats are returned | fewer yards open | less cash comes in | lower prices hurt its profit | higher costs cut its margin | worse weather shuts the yard | longer delays hit the new boat | more than 5 boats are returned | later deliveries upset buyers | two yards shut | more of its boats are returned | fewer of its yards open`);
export const A_NUMBER_AHEAD = list(`in 2027, | in Q3, | its 2027 | its fiscal 2027 | its Q3 | at its 3 yards, | in its next two reports,`);
/** "Do not grow" with what makes it a slower growth, or no answer at all. */
export const GROWS_LESS = list('as fast | as much | as quickly | as strongly | faster | much | enough | by 10% | to 40 | beyond 40 | as expected | as planned | as before | for long | at the same pace | at a fast pace | with the market | in line with the market | like last time');
export const THE_STOCK = list(`the stock | Quillon's stock | its shares | the shares | shares | the share price | its stock price | Quillon stock | Quillon shares | the common stock | the company's stock | the price of the stock | the stock price | shares of Quillon | stock`);
export const ITS_MOVE = list(`falls 15% | falls 15% from its latest close | drops 15 percent or more | closes 15% lower | loses 15% | is 15% below its December 9 close | sinks to $34 | trades below $34 | slides 15% in a week | hits $34 | is down 15% | closes at $34 or lower
  | has fallen 15% | ends a day 15% under the December 9 close | breaks below $34 | gives up 15% | drops | moves 15% lower | comes down 15%`);
export const NOT_THE_STOCK = list(`boat sales | the backlog | its market share | Quillon's market share | dealers' stock | a rival's stock | the stock of unsold boats | its stock of boats | dealer stock | earnings per share | the dividend per share | boat prices | the oil price
  | the margin | stock levels | its share of the market | its share of Navy orders | orders | a rival's share price | too much stock | the number of its shares`);
/** Whole texts of a price test: of goods, or of another thing's move; and of the stock, said less plainly. */
export const NO_PRICE = list(`Quillon trims its stock by 15% | Quillon reduces the stock it holds by 15% | stock at hand falls 15% | Quillon shares in a 15% drop in boat sales | Quillon's stock-in-trade ferry line shrinks | the shares are pledged and boat orders fall 15% | the stock is widely held while sales fall 15%
  | Quillon cuts its stock and margins fall 15%`);
export const A_PRICE = list(`shares in the company fall 15% | shares in Quillon fall 15% | investors sell the stock and it drops 15% | the stock is weak and closes 15% lower | the shares slip and end 15% down | the stock falls 15% as orders fall | the stock, which has doubled, drops 15% | the shares, already weak, drop 15%
  | a broker cuts the stock's rating and it falls 15% | holders of the stock lose 15%`);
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
