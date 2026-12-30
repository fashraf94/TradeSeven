// api/_utils/plainLines/__fixtures__/lineRows.js
//
// Plain plan ideas, words version 2: MADE-UP LINES for the rules the build page of 29 Dec 2026 brought (its section 4, a to
// j), the page's own rows (its section 7), and those of the plan thread's word of 30 Dec 2026. Every company, stored line and plain line here is invented: none is a
// plan's, a player's or a model's, and none is of any exam.
//
// Read by readings.test.js (each row through the app's own door) and by oldAndNew.test.js (each through the rules before
// this build and the rules after it).
//
// A ROW OF A MODEL'S LINE: [company, the stored line, the plain line, what the check answers, more]. The answer is
// 'shown', or the refusal as 'reason/category'. `more`: { kind: 'question' } for a plain question (a plain test when
// left out), { figure } and { day } for the stored test's own figure and day.
// A ROW OF A PRICE TEST (h): [company, the stored text, what code answers].

/** The made-up companies. Neither stock list holds one of them. */
export const COMPANIES = Object.freeze({
  boats: { symbol: 'QLNB', name: 'Quillon Boats, Inc.' },
  kettles: { symbol: 'MRBK', name: 'Marrowby Kettles Corp' },
  lamps: { symbol: 'FNKL', name: 'Fennick Lamps Ltd' },
  ferries: { symbol: 'ODMF', name: 'Oddmoor Ferries plc' },
  washers: { symbol: 'WHR', name: 'Whirlpool Corporation' },
});

/** A price test's own value, as the fill step stores one: code writes its line from this alone. */
export const PRICE_VALUE = Object.freeze({ percent: 15, direction: 'falls', close: 40, closeDate: '2026-12-09', level: 34 });

const question = { kind: 'question' };

export const ROWS = Object.freeze({
  // ── (a) the clause is refused above 120 characters; the question stays at 140 ──
  a: {
    refused: [
      ['ferries', 'Oddmoor carries fewer passengers on its northern route.', 'Oddmoor Ferries carries fewer passengers on its northern route and sells fewer cabins on the night boats which sail there', 'too_long/over_120'],
      ['ferries', 'Oddmoor carries fewer passengers on its northern route.', 'Oddmoor Ferries carries fewer passengers on its northern route, sells fewer cabins on the night boats there, and stops one of the two early boats', 'too_long/over_120'],
      ['boats', 'Quillon sells fewer small boats to harbour towns.', 'Quillon Boats sells fewer small boats to harbour towns on the west coast, where most of the people who buy them live and work', 'too_long/over_120'],
      ['boats', 'Quillon loses its ferry contract, or closes the yard.', 'Quillon Boats loses its contract with the harbour board for new ferries, or closes the yard on the river where the ferries are built', 'too_long/over_120'],
      ['kettles', 'Marrowby\'s kettle sales to hotels fall.', 'Marrowby Kettles sells fewer kettles to the hotels that buy most of them, and the shops that sell the rest of them buy fewer as well', 'too_long/over_120'],
      ['kettles', 'Marrowby\'s kettle sales to hotels fall.', 'Marrowby Kettles sells fewer kettles to hotels than it did in the same months a year before, and fewer to shops than it did then', 'too_long/over_120'],
      ['lamps', 'Fennick stops selling its garden lamps.', 'Fennick Lamps stops selling the garden lamps that most of its buyers came for, and sells only the desk lamps that few buyers want', 'too_long/over_120'],
      ['lamps', 'Fennick stops selling its garden lamps.', 'Fennick Lamps stops selling the garden lamps that most of its own buyers came for, and sells the desk lamps that very few want', 'too_long/over_120'],
      ['lamps', 'Will Fennick sell more garden lamps?', 'Will the people who buy garden lamps from Fennick Lamps still buy more of them than they did a year before, when shops near them sell others?', 'too_long/over_140', question],
    ],
    passes: [
      ['ferries', 'Oddmoor carries fewer passengers on its northern route.', 'Oddmoor Ferries carries fewer passengers on its northern route and sells fewer cabins on the night boats that sail there', 'shown'],
      ['ferries', 'Oddmoor carries fewer passengers on its northern route.', 'Oddmoor Ferries carries fewer passengers on its northern route and sells fewer cabins on the night boats there', 'shown'],
      ['boats', 'Quillon sells fewer small boats to harbour towns.', 'Quillon Boats sells fewer small boats to harbour towns on the west coast, where most of its buyers live', 'shown'],
      ['boats', 'Quillon loses its ferry contract, or closes the yard.', 'Quillon Boats loses its contract with the harbour board for new ferries, or closes the yard on the river', 'shown'],
      ['kettles', 'Marrowby\'s kettle sales to hotels fall.', 'Marrowby Kettles sells fewer kettles to the hotels that buy most of them, and shops buy fewer as well', 'shown'],
      ['kettles', 'Marrowby\'s kettle sales to hotels fall.', 'Marrowby Kettles sells fewer kettles to hotels than it did in the same months a year before', 'shown'],
      ['lamps', 'Fennick stops selling its garden lamps.', 'Fennick Lamps stops selling the garden lamps that most of its buyers came for in the first place', 'shown'],
      ['lamps', 'Fennick stops selling its garden lamps.', 'Fennick Lamps stops selling its garden lamps', 'shown'],
      ['lamps', 'Will Fennick sell more garden lamps?', 'Will the people who buy garden lamps from Fennick Lamps still buy more of them than they did a year before, when shops near them sell fewer?', 'shown', question],
    ],
  },

  // ── (b) no event: the model said "none", or the stored test only says when something is due ──
  b: {
    refused: [
      ['boats', 'Quillon ships fewer boats.', 'none', 'no_event/said_none'],
      ['boats', 'Quillon ships fewer boats.', 'None.', 'no_event/said_none'],
      ['kettles', 'Marrowby\'s new kettle is not expected before 2028.', 'NONE', 'no_event/said_none'],
      ['boats', 'Quillon Boats\' new ferry is not expected before 2028.', 'Quillon Boats opens its new ferry late', 'no_event/only_when_due'],
      ['boats', 'The second yard isn\'t scheduled to open until spring 2028.', 'the second yard opens late', 'no_event/only_when_due'],
      ['boats', 'No decision on the hull is expected before June.', 'the hull is refused', 'no_event/only_when_due'],
      ['kettles', 'Approval of the kettle is not expected until the second half of 2027.', 'the kettle is not approved', 'no_event/only_when_due'],
      ['kettles', 'The glass kettle is not planned to go on sale before mid-2028.', 'the glass kettle comes late', 'no_event/only_when_due'],
      ['lamps', 'Fennick\'s lamp trial results are not due until at least March 2027.', 'the lamp trial fails', 'no_event/only_when_due'],
      ['lamps', 'The permit for the lamp works is expected no earlier than 2028.', 'the lamp works get no permit', 'no_event/only_when_due'],
      ['ferries', 'Deliveries of the new ferries are not expected to begin before its next report.', 'the new ferries come late', 'no_event/only_when_due'],
      ['ferries', 'The harbour vote is not scheduled before Feb 3, 2027.', 'the harbour vote fails', 'no_event/only_when_due'],
      // the same said by the earliest time
      ['boats', 'First deliveries of the hull are slated for 2028 at the earliest.', 'the new hull does not arrive', 'no_event/only_when_due'],
      ['boats', 'The hull is only expected in 2028.', 'the new hull does not arrive', 'no_event/only_when_due'],
      // what it would mean is no part of it (the plan thread's word of 30 Dec 2026)
      ['boats', 'The new hull is not expected before 2028, so the old one sails on.', 'the new hull arrives well before 2028', 'no_event/only_when_due'],
      ['kettles', 'The glass kettle isn\'t due until spring 2028, leaving hotels without one.', 'the glass kettle goes on sale early', 'no_event/only_when_due'],
      ['kettles', 'The glass kettle is expected no earlier than 2028, as Marrowby\'s next report says.', 'the glass kettle goes on sale before 2028', 'no_event/only_when_due'],
      ['lamps', 'No decision on the lamp is expected before June, showing that the agency is slow or short of staff.', 'the agency decides on the lamp before June', 'no_event/only_when_due'],
      ['lamps', 'The garden lamp is slated for 2028 at the earliest, which would leave the works idle.', 'the garden lamp goes on sale before 2028', 'no_event/only_when_due'],
      ['ferries', 'The new ferry is only expected in 2028, so the old one sails on, which would cost more fuel.', 'the new ferry sails before 2028', 'no_event/only_when_due'],
      ['ferries', 'The new ferry is not expected before 2028, as its third-quarter report shows.', 'the new ferry sails before 2028', 'no_event/only_when_due'],
      // a point ends nothing: it may stand in a name or a short form, so what follows it goes with the tail
      ['boats', 'The new hull is not expected before 2028, which would keep the St. Louis yard idle.', 'the new hull arrives well before 2028', 'no_event/only_when_due'],
      ['lamps', 'The garden lamp is not expected before 2028, which would leave Fennick at No. 3 or lower.', 'the garden lamp goes on sale before 2028', 'no_event/only_when_due'],
      ['kettles', 'The glass kettle is not expected before 2028, so hotels wait. That hurts sales.', 'the glass kettle goes on sale before 2028', 'no_event/only_when_due'],
    ],
    passes: [
      // a deadline that passes, and an expectation that changes: the page's two near misses
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'the agency has not approved the hull by June 30', 'shown'],
      ['boats', 'The agency\'s decision on the hull is no longer expected by June.', 'the agency puts off its decision on the hull', 'shown'],
      // someone does something, or something happens
      ['boats', 'Quillon delays its new ferry until 2028.', 'Quillon Boats delays its new ferry', 'shown'],
      ['boats', 'Quillon says its new ferry is not expected before 2028.', 'Quillon Boats says its new ferry comes late', 'shown'],
      ['kettles', 'The glass kettle is not expected before 2028 and sales of the old one fall.', 'Marrowby Kettles sells fewer of its old kettles', 'shown'],
      ['kettles', 'Orders for kettles are lower than expected before the summer.', 'Marrowby Kettles gets fewer orders than it hoped for', 'shown'],
      ['lamps', 'Fennick pushes its garden lamp, planned for June, to 2028.', 'Fennick Lamps puts off its garden lamp', 'shown'],
      ['lamps', 'Fennick\'s works are closed until 2028.', 'the lamp works stay shut until 2028', 'shown'],
      ['ferries', 'The new ferry is not expected before the agency approves its engine.', 'the agency holds back the ferry\'s engine', 'shown'],
      ['ferries', 'The new ferry is not approved until July.', 'the new ferry gets its approval late', 'shown'],
      ['kettles', 'A new list price is not set before June.', 'a new list price is not set before June', 'shown'],
      ['boats', 'Quillon is only expected to sell 40 boats in 2028.', 'Quillon Boats sells only 40 boats', 'shown'],
      // the word none inside a line is a word
      ['ferries', 'Oddmoor sells none of its old boats.', 'none of the old boats sell', 'shown'],
      // a second thing and a cause are no such tail; nor is a "not expected" that stands in one
      ['boats', 'The new hull is not expected before 2028, and orders for the old one fall.', 'Quillon Boats gets fewer orders for its old hull', 'shown'],
      ['boats', 'The new hull is not expected before 2028, so-called pilot boats flop.', 'Quillon Boats sells few pilot boats', 'shown'],
      ['boats', 'The new hull is not expected before 2028, so the old one sails on, and orders for it fall.', 'Quillon Boats gets fewer orders for its old hull', 'shown'],
      ['kettles', 'The glass kettle is not expected before 2028, as hotels cut orders.', 'hotels order fewer glass kettles', 'shown'],
      ['kettles', 'The glass kettle is not expected before 2028. Marrowby loses its hotel contract.', 'Marrowby Kettles loses its hotel contract', 'shown'],
      ['lamps', 'The agency turns down the garden lamp, so it is not expected before 2028.', 'the agency turns down the garden lamp', 'shown'],
    ],
  },

  // ── (c) a capital word passes only as the stored line writes it; never the plan's own symbol; the word list after it ──
  c: {
    refused: [
      ['boats', 'QLNB ships fewer boats.', 'QLNB sells fewer boats', 'abbreviation/capitals'],
      ['boats', 'The QLNB/ZNTB deal ends.', 'the QLNB/ZNTB deal ends', 'abbreviation/capitals'],
      ['boats', 'Quillon (QLNB) ships fewer boats.', 'fewer QLNB boats sell', 'abbreviation/capitals'],
      ['boats', 'Quillon sells fewer electric ferries.', 'Quillon Boats sells fewer EV ferries', 'abbreviation/capitals'],
      ['boats', 'Quillon sells fewer EVs.', 'Quillon Boats sells fewer EV ferries', 'abbreviation/capitals'],
      ['lamps', 'The Fda turns down the lamp.', 'the FDA turns down the lamp', 'abbreviation/capitals'],
      ['lamps', 'GenAI spending on lamps falls.', 'AI spending on lamps falls', 'abbreviation/capitals'],
      ['lamps', 'Fennick stops its led lamp line.', 'Fennick Lamps stops making LED lamps', 'abbreviation/capitals'],
      // the closed word list still refuses its own words, however the stored line writes them
      ['kettles', 'Marrowby\'s ARPU falls.', 'the ARPU of Marrowby Kettles falls', 'trade_word/list'],
      ['kettles', 'Marrowby\'s SG&A rises.', 'the SG&A of Marrowby Kettles rises', 'trade_word/list'],
      ['kettles', 'Marrowby\'s FCF turns negative.', 'the FCF of Marrowby Kettles turns negative', 'trade_word/list'],
      ['kettles', 'Marrowby sells fewer SKUs.', 'Marrowby Kettles sells fewer SKUs', 'trade_word/list'],
      ['ferries', 'Does Oddmoor sell more tickets to crews?', 'Does ODMF sell more tickets to crews?', 'abbreviation/capitals', question],
    ],
    passes: [
      ['boats', 'Quillon ends its AI navigation line.', 'Quillon Boats stops making its AI navigation', 'shown'],
      ['boats', 'Quillon sells fewer EV ferries.', 'Quillon Boats sells fewer EV ferries', 'shown'],
      ['boats', 'Quillon stops its 5G buoy line.', 'Quillon Boats stops making 5G buoys', 'shown'],
      ['boats', 'Quillon loses its R&D chief.', 'Quillon Boats loses its R&D chief', 'shown'],
      ['lamps', 'The FDA turns down the lamp.', 'the FDA turns down the lamp', 'shown'],
      ['lamps', 'Fennick ends its LED-only line.', 'Fennick Lamps stops making LED lamps', 'shown'],
      ['kettles', 'Marrowby loses its NATO kettle order.', 'Marrowby Kettles loses its NATO order', 'shown'],
      ['kettles', 'IT buyers order fewer kettles.', 'IT buyers order fewer kettles', 'shown'],
      ['ferries', 'Will Oddmoor run more EV ferries?', 'Will Oddmoor Ferries run more EV ferries?', 'shown', question],
    ],
  },

  // ── (d) "U.S." ends nothing, and one place has three spellings ──
  d: {
    refused: [
      // the stored line holds none of the three: nothing changes
      ['boats', 'Quillon ships fewer boats.', 'Quillon Boats sells fewer boats in the U.S.', 'other_company/capital_word'],
      ['boats', 'Quillon ships fewer boats.', 'Quillon Boats sells fewer boats in the US', 'abbreviation/capitals'],
      ['boats', 'Quillon ships fewer boats.', 'Quillon Boats sells fewer boats in the United States', 'other_company/listed'],
      ['kettles', 'The hotels tell us they buy fewer kettles.', 'hotels in the US buy fewer kettles', 'abbreviation/capitals'],
      ['kettles', 'Marrowby reports sales under US$5 billion.', 'Marrowby Kettles sells less in the U.S.', 'other_company/capital_word'],
      // a real end is an end, beside the place or without it
      ['lamps', 'Fennick sells fewer lamps in the U.S.', 'Fennick Lamps sells fewer lamps in the U.S..', 'shape/end_mark'],
      ['lamps', 'Fennick sells fewer lamps in the U.S.', 'Fennick Lamps sells fewer lamps. The U.S. slows', 'shape/end_mark'],
      ['lamps', 'Do U.S. sales of lamps grow?', 'Do lamps sell in the U.S.? Do more?', 'shape/more_than_one_sentence', question],
      ['ferries', 'J. Marl orders fewer ferries.', 'J. Marl orders fewer ferries', 'shape/end_mark'],
      // another company whose name begins with the place is still another company
      ['ferries', 'Oddmoor carries fewer passengers in the U.S.', 'United States Steel sends fewer cars by ferry', 'other_company/capital_word'],
    ],
    passes: [
      ['boats', 'Quillon ships fewer boats in the U.S.', 'Quillon Boats sells fewer boats in the U.S.', 'shown'],
      ['boats', 'Quillon ships fewer boats in the US.', 'Quillon Boats sells fewer boats in the U.S.', 'shown'],
      ['boats', 'Quillon ships fewer boats in the United States.', 'Quillon Boats sells fewer boats in the US', 'shown'],
      ['kettles', 'Marrowby sells fewer kettles in the U.S.', 'Marrowby Kettles sells fewer kettles in the United States', 'shown'],
      ['kettles', 'U.S. sales of kettles fall.', 'U.S. shoppers buy fewer kettles', 'shown'],
      ['lamps', 'U.S. sales of lamps fall.', 'fewer lamps sell in the U.S. than before', 'shown'],
      ['lamps', 'Fennick ships fewer US-made lamps.', 'Fennick Lamps sells fewer U.S.-made lamps', 'shown'],
      ['lamps', 'Do U.S. sales of lamps grow?', 'Do U.S. shoppers still buy more lamps?', 'shown', question],
      ['lamps', 'Do U.S. sales of lamps grow?', 'Do more lamps sell in the U.S.?', 'shown', question],
      ['ferries', 'Oddmoor carries fewer passengers in the U.K.', 'Oddmoor Ferries carries fewer passengers in the U.K.', 'shown'],
    ],
  },

  // ── (e) "three months" for one quarter, "twelve months" for one year ──
  e: {
    refused: [
      // the stored line counts quarters, or its quarter is a fourth part
      ['boats', 'Quillon ships fewer boats for two straight quarters.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['boats', 'Quillon ships fewer boats for several quarters.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['boats', 'Quillon ships fewer boats for a second quarter in a row.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['boats', 'Quillon ships fewer boats for three straight quarters.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['kettles', 'Marrowby loses a quarter of its hotels.', 'Marrowby Kettles loses hotels for three months', 'number/written_out'],
      ['kettles', 'Marrowby\'s kettle sales fall by a quarter.', 'Marrowby Kettles sells fewer kettles for three months', 'number/written_out'],
      // the stored line speaks of no quarter, or of another stretch
      ['kettles', 'Marrowby sells fewer kettles in a year.', 'Marrowby Kettles sells fewer kettles for three months', 'number/written_out'],
      ['lamps', 'Fennick sells fewer lamps for two years.', 'Fennick Lamps sells fewer lamps for twelve months', 'number/written_out'],
      ['lamps', 'Fennick sells fewer lamps in the half year.', 'Fennick Lamps sells fewer lamps for twelve months', 'number/written_out'],
      ['lamps', 'Fennick\'s lamp sales fall in the fiscal fourth quarter.', 'Fennick Lamps sells fewer lamps for twelve months', 'number/written_out'],
      // one more quarter or year of a row is a count too
      ['boats', 'Quillon ships fewer boats for a second quarter.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['boats', 'Quillon ships fewer boats for another quarter.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['ferries', 'Oddmoor carries fewer passengers for the second quarter in two years.', 'Oddmoor Ferries carries fewer passengers for three months', 'number/written_out'],
      ['ferries', 'Oddmoor carries fewer passengers for a second year.', 'Oddmoor Ferries carries fewer passengers for twelve months', 'number/written_out'],
      ['lamps', 'Fennick\'s lamp sales fall for another year.', 'Fennick Lamps sells fewer lamps for twelve months', 'number/written_out'],
      // a year the event is only measured against, or that only dates its quarter, is not the event's own stretch
      ['boats', 'Quillon\'s quarterly sales fall from a year earlier.', 'Quillon Boats sells less over twelve months', 'number/written_out'],
      ['boats', 'Quillon\'s sales in the third quarter of fiscal 2027 fall.', 'Quillon Boats sells less over twelve months', 'number/written_out'],
      ['kettles', 'Marrowby\'s kettle sales in March fall from the year before.', 'Marrowby Kettles sells fewer kettles over twelve months', 'number/written_out'],
      ['kettles', 'Marrowby\'s monthly kettle sales fall from the year before.', 'Marrowby Kettles sells fewer kettles over twelve months', 'number/written_out'],
      ['kettles', 'Marrowby\'s full-year sales forecast is cut in its quarterly report.', 'Marrowby Kettles expects to sell less over three months', 'number/written_out'],
      ['lamps', 'Fennick sells fewer lamps in the last month of the quarter.', 'Fennick Lamps sells fewer lamps for three months', 'number/written_out'],
      // measured against another time than the stored line's
      ['lamps', 'Fennick\'s quarterly lamp sales fall from a year earlier.', 'Fennick Lamps sells fewer lamps than three months earlier', 'number/written_out'],
      ['lamps', 'Fennick\'s lamp sales fall from the quarter before.', 'Fennick Lamps sells fewer lamps than twelve months before', 'number/written_out'],
      // any other number in words is read as before
      ['ferries', 'Oddmoor carries fewer passengers in the next quarter.', 'Oddmoor Ferries carries fewer passengers for six months', 'number/written_out'],
      ['ferries', 'Oddmoor carries fewer passengers in the next quarter.', 'Oddmoor Ferries stops three boats', 'number/written_out'],
      // the first quarter is no fourth
      ['ferries', 'Oddmoor carries fewer passengers in the second quarter.', 'Oddmoor Ferries carries fewer passengers in the first three months of the year', 'number/written_out'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon\'s fiscal 2027 holiday sales fall.', 'Quillon Boats sells less over twelve months', 'number/written_out'],
      ['boats', 'Quillon\'s annual spring boat show draws fewer buyers.', 'Quillon Boats draws fewer buyers over twelve months', 'number/written_out'],
      ['boats', 'Quillon sells fewer boats at its annual Black Friday sale.', 'Quillon Boats sells fewer boats over twelve months', 'number/written_out'],
      ['boats', 'Quillon\'s sales in the last quarter fall below its forecast.', 'Quillon Boats sells less than three months before', 'number/written_out'],
      ['boats', 'Quillon\'s third-quarter boat show draws fewer buyers.', 'Quillon Boats draws fewer buyers for three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales fall by the end of the quarter.', 'Quillon Boats sells less over three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales fall early in the quarter.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon cuts its full-year sales forecast in the third quarter.', 'Quillon Boats expects to sell less over three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales are weak since the last quarter.', 'Quillon Boats sells little for three months', 'number/written_out'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon\'s sales fall in each of its next two quarterly reports.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales fall in each of its next three quarterly reports.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales fall in each of its next three reports.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales fall in each of its next two annual reports.', 'Quillon Boats sells less over twelve months', 'number/written_out'],
      ['boats', 'Quillon posts another quarterly loss.', 'Quillon Boats loses money for three months', 'number/written_out'],
      ['boats', 'Quillon\'s sales fall this quarter and next.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s boat sales fall for another quarter, after three poor ones.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['boats', 'Quillon cuts its annual sales forecast.', 'Quillon Boats sells less than twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s third-quarter sales fall from the first quarter.', 'Quillon Boats sells less than in the three months before', 'number/written_out'],
      ['boats', 'Quillon cuts its quarterly dividend.', 'Quillon Boats pays less for three months', 'number/written_out'],
      ['boats', 'Quillon sells fewer boats during its third-quarter boat show.', 'Quillon Boats sells fewer boats for three months', 'number/written_out'],
      ['boats', 'Quillon names a new chief in its third-quarter report.', 'Quillon Boats names a new chief for three months', 'number/written_out'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'Quillon\'s sales fall in more than one quarterly report.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s annual sales fall short of its target.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s fiscal 2027 sales fall below fiscal 2025.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s annual sales stop falling.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s annual sales fall from a record.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'Quillon\'s boat sales fall this quarter and next as demand slows.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s boat sales fall in the third quarter and the next, by 10%.', 'Quillon Boats sells less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s boat sales fall in fiscal 2027 and the following because buyers wait.', 'Quillon Boats sells less over twelve months', 'number/written_out'],
      ['boats', 'Quillon cuts its quarterly dividend as costs rise.', 'Quillon Boats pays its owners less for three months', 'number/written_out'],
      ['boats', 'Quillon\'s fiscal 2027 sales fall from fiscal 2025.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s annual sales fall from pre-pandemic levels.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s annual sales disappoint as costs rise.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s annual sales fall to less than 10% of its costs.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'Quillon\'s third-quarter sales fall at every yard year over year.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
      ['boats', 'From a record in 2026, Quillon\'s annual sales fall.', 'Quillon Boats sells less than in the twelve months before', 'number/written_out'],
    ],
    passes: [
      ['boats', 'Quillon ships fewer boats in the next quarter.', 'Quillon Boats sells fewer boats for three months', 'shown'],
      ['boats', 'Quillon ships fewer boats in Q3.', 'Quillon Boats sells fewer boats for three months', 'shown'],
      ['boats', 'Quillon ships fewer boats in the June quarter.', 'Quillon Boats sells fewer boats for three months', 'shown'],
      ['kettles', 'Marrowby sells fewer kettles than in the quarter before.', 'Marrowby Kettles sells fewer kettles than in the three months before', 'shown'],
      ['kettles', 'Marrowby\'s quarterly kettle sales fall.', 'Marrowby Kettles sells fewer kettles for three months', 'shown'],
      ['kettles', 'Marrowby\'s annual kettle sales fall.', 'Marrowby Kettles sells fewer kettles over twelve months', 'shown'],
      ['lamps', 'Fennick\'s full-year lamp sales fall.', 'Fennick Lamps sells fewer lamps over twelve months', 'shown'],
      ['lamps', 'Fennick\'s lamp sales fall in fiscal 2027.', 'Fennick Lamps sells fewer lamps over twelve months', 'shown'],
      ['ferries', 'Oddmoor carries fewer passengers in the first quarter.', 'Oddmoor Ferries carries fewer passengers in the first three months of the year', 'shown'],
      ['ferries', 'Do more people sail with Oddmoor in the quarter?', 'Do more people sail with Oddmoor Ferries for three months?', 'shown', question],
      ['boats', 'Quillon\'s quarterly sales fall from a year earlier.', 'Quillon Boats sells less than twelve months earlier', 'shown'],
      ['kettles', 'Marrowby\'s full-year sales forecast is cut in its quarterly report.', 'Marrowby Kettles expects to sell less over twelve months', 'shown'],
      ['kettles', 'Marrowby reports a quarter with falling sales.', 'Marrowby Kettles has three months of falling sales', 'shown'],
      ['lamps', 'Fennick reports a third-quarter loss.', 'Fennick Lamps loses money for three months', 'shown'],
      ['ferries', 'Oddmoor carries fewer passengers than the year before.', 'Oddmoor Ferries carries fewer passengers than in the twelve months before', 'shown'],
      // a stretch the stored line gives itself
      ['ferries', 'The dock stays shut for three months, over two quarters.', 'the dock stays shut for three months', 'shown'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon\'s daily users fall in the next quarter.', 'Quillon Boats loses users for three months', 'shown'],
      ['boats', 'Quillon\'s same-day deliveries fall in Q3.', 'Quillon Boats makes fewer same-day deliveries for three months', 'shown'],
      ['boats', 'Quillon\'s annual sales fall as monthly payments rise.', 'Quillon Boats sells less over twelve months', 'shown'],
      ['boats', 'Quillon cuts its full-year sales forecast in the third quarter.', 'Quillon Boats expects to sell less over twelve months', 'shown'],
      ['boats', 'Quillon\'s sales fall in the second quarter that ends in June.', 'Quillon Boats sells less for three months', 'shown'],
      ['boats', 'Quillon\'s sales may fall below last year.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Data for the March quarter show fewer boats shipped by Quillon.', 'Quillon Boats ships fewer boats over three months', 'shown'],
      ['boats', 'Quillon\'s orders fall in a single quarter.', 'Quillon Boats gets fewer orders over three months', 'shown'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon reports quarterly sales falling.', 'Quillon Boats sells less for three months', 'shown'],
      ['boats', 'Quillon\'s third-quarter revenue declines.', 'Quillon Boats sells less for three months', 'shown'],
      ['boats', 'Quillon\'s third-quarter sales fall from the second quarter.', 'Quillon Boats sells less than in the three months before', 'shown'],
      ['boats', 'Quillon\'s sales are lower in Q3 than in Q2.', 'Quillon Boats sells less than in the three months before', 'shown'],
      ['boats', 'Quillon\'s sales fall sequentially.', 'Quillon Boats sells less than in the three months before', 'shown'],
      ['boats', 'Quillon\'s sales fall from the quarter before in either of its next two reports.', 'Quillon Boats sells less than in the three months before', 'shown'],
      ['boats', 'Quillon says in its third-quarter report that boat sales fell.', 'Quillon Boats sells fewer boats for three months', 'shown'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'Quillon\'s annual sales are lower.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s annual sales slip sharply at every yard.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s annual sales from repairs fall.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s annual sales of used boat plans fall.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s quarterly subscription sales fall.', 'Quillon Boats sells less for three months', 'shown'],
      ['boats', 'Quillon\'s quarterly losses grow in the third quarter.', 'Quillon Boats loses more over three months', 'shown'],
      ['boats', 'Quillon cuts its annual forecast and final dividend.', 'Quillon Boats cuts its forecast for twelve months', 'shown'],
      ['boats', 'Quillon\'s boat orders fall below 40 next quarter.', 'Quillon Boats gets fewer than 40 boat orders for three months', 'shown'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'Quillon\'s quarterly losses widen in its next report.', 'Quillon Boats loses more over three months', 'shown'],
      ['boats', 'Quillon\'s annual losses pile up as costs rise.', 'Quillon Boats loses more over twelve months', 'shown'],
      ['boats', 'Quillon\'s sales show another drop quarter over quarter.', 'Quillon Boats sells less than three months before', 'shown'],
      ['boats', 'Quillon\'s annual sales fall at every yard year over year.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s annual sales fall more than 10%.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s annual sales decline over fiscal 2027.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'As costs rise, Quillon\'s annual sales fall.', 'Quillon Boats sells less than in the twelve months before', 'shown'],
      ['boats', 'Quillon\'s sales fall from the quarter before, net of returns.', 'Quillon Boats sells less than in the three months before', 'shown'],
      // the sixth read
      ['boats', 'Quillon\'s sales fall from the quarter before net of returns.', 'Quillon Boats sells less than in the three months before', 'shown'],
      ['boats', 'Quillon\'s sales fall from the quarter before overall.', 'Quillon Boats sells less than in the three months before', 'shown'],
      // the seventh read
      ['boats', 'Quillon\'s boat sales fall from the quarter before amid weak demand.', 'Quillon Boats sells fewer boats than in the three months before', 'shown'],
      ['boats', 'Quillon\'s boat sales fall from the quarter before, given the strike.', 'Quillon Boats sells fewer boats than in the three months before', 'shown'],
    ],
  },

  // ── (f) a part of a whole in words is a number; a place in a row is none ──
  f: {
    refused: [
      ['boats', 'Quillon ships 14% fewer boats.', 'Quillon Boats loses about a seventh of its boat sales', 'number/part_in_words'],
      ['boats', 'Quillon ships 14% fewer boats.', 'one sixth of its boats stay unsold', 'number/part_in_words'],
      ['boats', 'Quillon ships 14% fewer boats.', 'Quillon Boats sells a third fewer boats', 'number/part_in_words'],
      ['kettles', 'Marrowby sells fewer kettles.', 'kettle sales fall by a third', 'number/part_in_words'],
      ['kettles', 'Marrowby sells fewer kettles.', 'a tenth of its buyers leave', 'number/part_in_words'],
      // another part than the stored line's: the count is a number of its own already, and so is the part alone
      ['kettles', 'Marrowby loses a third of its hotels.', 'two thirds of its hotels leave Marrowby Kettles', 'number/written_out'],
      ['kettles', 'Marrowby loses two thirds of its hotels.', 'a third of its hotels leave Marrowby Kettles', 'number/part_in_words'],
      ['lamps', 'Fennick opens its third works late.', 'a third of its works open late', 'number/part_in_words'],
      ['lamps', 'Fennick loses a quarter of its shops.', 'a fifth of its shops leave Fennick Lamps', 'number/part_in_words'],
      ['lamps', 'Do 14% more lamps sell?', 'Do a seventh more lamps sell?', 'number/part_in_words', question],
      ['ferries', 'Oddmoor carries fewer passengers.', 'nearly one-third of its cabins stay empty', 'number/part_in_words'],
      ['ferries', 'Oddmoor carries fewer passengers.', 'every fifth ferry sails late', 'number/part_in_words'],
      // where the code cannot tell, it refuses
      ['ferries', 'Oddmoor carries fewer passengers.', 'Oddmoor Ferries sees a third drop in passengers', 'number/part_in_words'],
      ['kettles', 'Marrowby ships 14% fewer kettles.', 'Marrowby Kettles loses a third market value', 'number/part_in_words'],
      ['kettles', 'Marrowby ships 14% fewer kettles.', 'Marrowby Kettles loses a third customer base', 'number/part_in_words'],
      ['lamps', 'Fennick ships 14% fewer lamps.', 'Fennick Lamps cuts a third product range', 'number/part_in_words'],
      ['lamps', 'Fennick ships 14% fewer lamps.', 'lamp sales fall a third week for week', 'number/part_in_words'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon\'s sales are lower.', 'sales of Quillon Boats fall by a third year to date', 'number/part_in_words'],
      ['boats', 'Quillon\'s shops lose visitors.', 'a third store visits vanish', 'number/part_in_words'],
      ['boats', 'Quillon\'s value falls.', 'Quillon Boats loses a third market value', 'number/part_in_words'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon\'s boat sales fall 33% in each region.', 'sales of Quillon Boats fall by a third region by region', 'number/part_in_words'],
    ],
    passes: [
      // a place in a row
      ['boats', 'Quillon opens its third yard late.', 'its third yard opens late', 'shown'],
      ['boats', 'Quillon adds another yard late.', 'a third yard opens late', 'shown'],
      ['kettles', 'Marrowby opens its third factory late.', 'its third factory opens late', 'shown'],
      ['kettles', 'Marrowby opens one more plant late.', 'a third plant opens late', 'shown'],
      ['boats', 'Quillon falls to third in ferry sales.', 'Quillon Boats falls to third in ferry sales', 'shown'],
      ['kettles', 'Marrowby\'s fourth kettle line opens late.', 'the fourth kettle line opens late', 'shown'],
      ['kettles', 'A third strike shuts the works.', 'a third strike shuts the works', 'shown'],
      ['kettles', 'Marrowby loses a third-party supplier.', 'Marrowby Kettles loses a third-party supplier', 'shown'],
      ['boats', 'Quillon loses one more customer.', 'a third customer leaves Quillon Boats', 'shown'],
      ['lamps', 'Fennick\'s lamp sales fall for one more month.', 'lamp sales fall a third straight month', 'shown'],
      ['ferries', 'Does Oddmoor open one more dock late?', 'Does a third port open late?', 'shown', question],
      // the same part, in the stored line's own words or in others
      ['lamps', 'Fennick loses a third of its shops.', 'Fennick Lamps loses a third of its shops', 'shown'],
      ['lamps', 'Fennick loses a third of its shops.', 'one third of its shops leave Fennick Lamps', 'shown'],
      ['lamps', 'Fennick loses two thirds of its shops.', 'two thirds of its shops leave Fennick Lamps', 'shown'],
      ['ferries', 'Does Oddmoor\'s third ferry sail?', 'Does its third ferry sail?', 'shown', question],
      ['ferries', 'Oddmoor loses its second dock.', 'Oddmoor Ferries loses its second dock', 'shown'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon\'s sales drop a third or more.', 'sales of Quillon Boats fall by a third', 'shown'],
      ['boats', 'Quillon loses one third of its buyers.', 'Quillon Boats loses a third of its buyers', 'shown'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon loses a third or more of its buyers.', 'Quillon Boats loses at least one third of its buyers', 'shown'],
    ],
  },

  // ── (g) words of time that go stale ──
  g: {
    refused: [
      ['boats', 'Quillon ships fewer boats.', 'Quillon Boats sells fewer boats this year', 'stale_time/moving_stretch'],
      ['boats', 'Quillon ships fewer boats.', 'Quillon Boats sells fewer boats next year', 'stale_time/moving_stretch'],
      ['boats', 'Quillon ships fewer boats next year.', 'Quillon Boats sells fewer boats this year', 'stale_time/moving_stretch'],
      ['kettles', 'Marrowby sells fewer kettles.', 'Marrowby Kettles sells fewer kettles over the next three months', 'stale_time/moving_stretch'],
      ['kettles', 'Marrowby sells fewer kettles.', 'Marrowby Kettles sells fewer kettles than in the last few years', 'stale_time/moving_stretch'],
      ['kettles', 'Marrowby sells fewer kettles.', 'Marrowby Kettles sells fewer kettles this holiday season', 'stale_time/moving_stretch'],
      ['lamps', 'Fennick sells fewer lamps.', 'Fennick Lamps sells fewer lamps in the coming months', 'stale_time/moving_stretch'],
      ['lamps', 'Fennick sells fewer lamps.', 'Fennick Lamps sells fewer lamps in the current year', 'stale_time/moving_stretch'],
      ['lamps', 'Fennick sells fewer lamps.', 'Fennick Lamps currently sells fewer lamps', 'stale_time/today'],
      ['lamps', 'Will more lamps sell?', 'Will Fennick Lamps sell more lamps than it does today?', 'stale_time/today', question],
      ['ferries', 'Oddmoor carries fewer passengers in the fourth quarter.', 'Oddmoor Ferries carries fewer passengers over the last three months', 'stale_time/moving_stretch'],
      ['ferries', 'Oddmoor carries fewer passengers in the third quarter.', 'Oddmoor Ferries carries fewer passengers in the last three months of the year', 'stale_time/moving_stretch'],
      ['ferries', 'Oddmoor carries fewer passengers.', 'Oddmoor Ferries carries fewer passengers than last winter', 'stale_time/moving_stretch'],
    ],
    passes: [
      // what the stored line says in the same words
      ['boats', 'Quillon ships fewer boats this year.', 'Quillon Boats sells fewer boats this year', 'shown'],
      ['boats', 'Quillon ships fewer boats over the next three months.', 'Quillon Boats sells fewer boats over the next three months', 'shown'],
      // the words the page gives
      ['kettles', 'Marrowby reports fewer kettles.', 'Marrowby Kettles sells fewer kettles at its next report', 'shown'],
      ['kettles', 'Marrowby reports fewer kettles.', 'Marrowby Kettles sells fewer kettles than in its last report', 'shown'],
      ['kettles', 'Marrowby sells fewer kettles than a year ago.', 'Marrowby Kettles sells fewer kettles than a year before', 'shown'],
      ['lamps', 'Fennick sells fewer lamps in the fourth quarter.', 'Fennick Lamps sells fewer lamps in the last three months of its year', 'shown'],
      ['lamps', 'Fennick sells fewer lamps in the fourth quarter of 2027.', 'Fennick Lamps sells fewer lamps in the last three months of 2027', 'shown'],
      // "now" speaks of the day the event happens
      ['lamps', 'Fennick sells fewer lamps.', 'Fennick Lamps now sells fewer lamps', 'shown'],
      ['lamps', 'Does Fennick sell more lamps?', 'Does Fennick Lamps now sell more lamps?', 'shown', question],
      // the word without its stretch
      ['ferries', 'Oddmoor loses its last buyer.', 'Oddmoor Ferries loses its last buyer', 'shown'],
      ['ferries', 'Oddmoor misses its next launch.', 'Oddmoor Ferries misses its next launch', 'shown'],
      ['ferries', 'The new engine does not last.', 'the new engine will not last years', 'shown'],
      ['ferries', 'Ferry prices fall.', 'ferry prices fall', 'shown'],
    ],
  },

  // ── (h) a price test whose text is about something else, or names a second event: rows of the price door ──
  h: {
    refused: [
      ['boats', 'Quillon\'s boat sales fall 15%.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon\'s share of the ferry market falls 15%.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon sells fewer boats, or the stock falls 15%.', 'no_event/not_only_the_stock'],
      ['kettles', 'Marrowby\'s market share falls 15%.', 'no_event/not_only_the_stock'],
      ['kettles', 'Marrowby\'s earnings per share fall 15%.', 'no_event/not_only_the_stock'],
      ['kettles', 'Marrowby\'s stock of unsold kettles grows 15%.', 'no_event/not_only_the_stock'],
      ['lamps', 'Fennick plans to close its glass works.', 'no_event/not_only_the_stock'],
      ['lamps', 'The price of glass falls 15%.', 'no_event/not_only_the_stock'],
      ['lamps', 'The stock falls 15% or the glass contract is lost.', 'no_event/not_only_the_stock'],
      ['ferries', 'Oddmoor loses a close rival\'s contract.', 'no_event/not_only_the_stock'],
      ['ferries', 'Oddmoor shares its docks with a rival.', 'no_event/not_only_the_stock'],
      ['ferries', 'The stock market falls 15%.', 'no_event/not_only_the_stock'],
      ['ferries', 'Oddmoor closes 2 lower docks.', 'no_event/not_only_the_stock'],
      // goods in stock, what is paid in shares, and shares sold or bought back
      ['boats', 'Quillon stock-outs rise at dealers.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon\'s dealer stock piles up.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon\'s inventory of stock boats rises.', 'no_event/not_only_the_stock'],
      ['kettles', 'Marrowby suspends its stock dividend.', 'no_event/not_only_the_stock'],
      ['kettles', 'Marrowby sells new shares.', 'no_event/not_only_the_stock'],
      ['lamps', 'Fennick stops buying back its shares.', 'no_event/not_only_the_stock'],
      // "or more than" begins a thing of its own
      ['lamps', 'The stock falls 15% or more than 5 shops close.', 'no_event/not_only_the_stock'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon\'s dealers hold too much stock.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon\'s yard carries aging stock.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon splits its stock two for one.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon\'s buyback of shares stops.', 'no_event/not_only_the_stock'],
      ['boats', 'A rival\'s shares fall 15%.', 'no_event/not_only_the_stock'],
      ['boats', 'Orders fall 20% or the shares fall 15%.', 'no_event/not_only_the_stock'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon trims its stock by 15%.', 'no_event/not_only_the_stock'],
      ['boats', 'The shares are pledged and boat orders fall 15%.', 'no_event/not_only_the_stock'],
      ['boats', 'Quillon shares in a 15% drop in boat sales.', 'no_event/not_only_the_stock'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'The stock, sales and orders fall.', 'no_event/not_only_the_stock'],
      ['boats', 'The stock falls 15% or boat sales fall amid weak demand.', 'no_event/not_only_the_stock'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'The stock falls 15% by June, or more boats are returned.', 'no_event/not_only_the_stock'],
      ['boats', 'The stock falls 15%, or fewer yards open.', 'no_event/not_only_the_stock'],
      // the sixth read
      ['boats', 'The stock falls 15% in June, or more of its boats are returned.', 'no_event/not_only_the_stock'],
      // a second event before the tail, behind it, and in a sentence of its own (the plan thread's word of 30 Dec 2026)
      ['boats', 'Boat sales fall, or the stock falls 15%, which would mean weak demand.', 'no_event/not_only_the_stock'],
      ['boats', 'The stock falls 15%, which would mean weak demand, or the ferry contract ends.', 'no_event/not_only_the_stock'],
      ['lamps', 'The stock falls 15%, so its owners sell. Or the glass contract is lost.', 'no_event/not_only_the_stock'],
      ['ferries', 'The stock falls 15%, which would mean a "lost year." Or the dock is sold.', 'no_event/not_only_the_stock'],
      ['boats', 'The stock falls 15%, cutting-edge boats flop or the ferry contract ends.', 'no_event/not_only_the_stock'],
      ['kettles', 'The stock falls 15%, as hotels cut orders or turn to a rival.', 'no_event/not_only_the_stock'],
      ['kettles', 'Kettle sales fall, which would mean tariffs or weak demand.', 'no_event/not_only_the_stock'],
    ],
    passes: [
      ['boats', 'Quillon shares fall 15% from their latest close.', 'shown'],
      ['boats', 'The stock falls 15% or more.', 'shown'],
      ['boats', 'The stock drops 15% or lower from the Dec 9 close.', 'shown'],
      ['kettles', 'Shares of Marrowby fall 15% from the latest close.', 'shown'],
      ['kettles', 'It closes 15% below its Dec 9 level.', 'shown'],
      ['kettles', 'It closes 15% or more below its Dec 9 level.', 'shown'],
      ['kettles', 'MRBK falls 15% from its latest close.', 'shown'],
      ['lamps', 'The share price falls 15% from here.', 'shown'],
      ['lamps', 'The stock closes at or below 15% under its Dec 9 close.', 'shown'],
      ['lamps', 'Fennick falls 15% from its Dec 9 close.', 'shown'],
      ['ferries', 'Its closing price is 15% lower.', 'shown'],
      ['ferries', 'The stock is down 15 percent or more.', 'shown'],
      ['ferries', 'The stock falls 15% or further.', 'shown'],
      ['ferries', 'The stock sinks to $34 or beneath.', 'shown'],
      ['ferries', 'The stock is flat or lower.', 'shown'],
      // found by crossing and by the fresh reader
      ['boats', 'Investors sell the stock and it drops 15%.', 'shown'],
      ['boats', 'Short sellers who sold the stock see it fall 15%.', 'shown'],
      ['boats', 'The stock slides 15% or even more.', 'shown'],
      ['boats', 'QLNB stock is 15% lower.', 'shown'],
      ['boats', 'Quillon stock drops 15%.', 'shown'],
      ['boats', 'A 15% drop in the shares.', 'shown'],
      // the third read, and planted bugs no row saw
      ['boats', 'Shares in the company fall 15%.', 'shown'],
      ['boats', 'The stock, which has doubled, drops 15%.', 'shown'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'The stock, since the report, has fallen 15%.', 'shown'],
      ['boats', 'The stock, despite a strong year and if the market holds, ends 15% lower.', 'shown'],
      ['boats', 'The stock falls 15% or more amid a selloff.', 'shown'],
      ['boats', 'The shares drop 15% or more next week.', 'shown'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'In 2027 the stock falls 15% or more.', 'shown'],
      ['boats', 'The stock falls 15%, or more, amid a selloff.', 'shown'],
      // the sixth read
      ['boats', 'The stock falls by half or more relative to its December close.', 'shown'],
      // an "or" in what the move would mean is no second event
      ['boats', 'The stock falls 15% from its latest close, which would mean tariffs or weak demand.', 'shown'],
      ['kettles', 'Marrowby shares fall 15%, showing that buyers or lenders lost faith.', 'shown'],
      ['lamps', 'The stock drops 15%, so Fennick shuts a shop or cuts jobs.', 'shown'],
      ['lamps', 'The stock drops 15%, as its report shows for shops or hotels.', 'shown'],
      // whether the text speaks of the stock is asked of the whole line, tail and all
      ['ferries', 'Oddmoor loses its dock, which would send the stock down 15%.', 'shown'],
    ],
  },

  // ── (i) a second event that is dropped ──
  i: {
    refused: [
      ['boats', 'Quillon loses the ferry contract, or closes its river yard.', 'Quillon Boats loses its ferry contract', 'no_event/one_of_two'],
      ['boats', 'Quillon loses the ferry contract or its engine supplier.', 'Quillon Boats loses its ferry contract', 'no_event/one_of_two'],
      ['boats', 'Quillon loses the ferry or the tug contract.', 'Quillon Boats loses its ferry contract', 'no_event/one_of_two'],
      ['kettles', 'Costs rise or kettle sales fall.', 'Marrowby Kettles sells fewer kettles', 'no_event/one_of_two'],
      ['kettles', 'Marrowby reports higher costs or lower sales.', 'Marrowby Kettles sells less', 'no_event/one_of_two'],
      ['kettles', 'Marrowby loses 2 hotels or closes its works.', 'Marrowby Kettles loses hotels', 'no_event/one_of_two'],
      ['lamps', 'Either the glass contract ends or a rival wins it.', 'a rival wins the glass contract', 'no_event/one_of_two'],
      ['lamps', 'Fennick loses the glass contract, or its sales fall 10% or more.', 'Fennick Lamps loses its glass contract', 'no_event/one_of_two'],
      ['ferries', 'Oddmoor loses its dock and/or its night boats.', 'Oddmoor Ferries loses its dock', 'no_event/one_of_two'],
      // "flat or lower" keeps its flat half only where the clause says the thing does not grow
      ['kettles', 'Marrowby\'s kettle sales are flat or lower.', 'Marrowby Kettles sells fewer kettles', 'no_event/one_of_two'],
      ['lamps', 'Lamp sales do not grow or fall short of the forecast.', 'lamp sales do not grow', 'no_event/one_of_two'],
      ['ferries', 'Fares fall 10% or more than 5 ferries stop.', 'Oddmoor Ferries charges lower fares', 'no_event/one_of_two'],
      // an "or" that only widens a figure does not keep the second event
      ['ferries', 'Oddmoor loses its dock, or stops its night boats.', 'Oddmoor Ferries loses two or more docks', 'no_event/one_of_two'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon\'s boat sales are flat or lower.', 'boat sales of Quillon Boats stay flat', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales are flat or lower.', 'Quillon Boats sells fewer boats', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s margins are unchanged or worse.', 'Quillon Boats keeps the same share of each sale', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s profit is negative or falls.', 'profit of Quillon Boats does not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon stops growing or slips from first place.', 'Quillon Boats stops growing', 'no_event/one_of_two'],
      ['boats', 'Boat orders fall 20% or two yards shut.', 'Quillon Boats gets far fewer orders', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s orders are flat or lower.', 'Quillon Boats gets no more orders', 'no_event/one_of_two'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon\'s order count falls below 40 or two yards shut.', 'Quillon Boats gets fewer than 40 orders', 'no_event/one_of_two'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'Quillon\'s boat sales are flat or fall slightly short of its forecast.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales stall or fall sharply behind rivals in the rankings.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales are flat or lower at its next report.', 'boat sales of Quillon Boats do not grow at the same pace', 'no_event/one_of_two'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'Quillon\'s boat sales stall or it slips in market share.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales stay flat or fall in customer satisfaction scores.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales fall in June, or more boats are returned.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales fall in 2027 or more buyers cancel.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales fall this year or two yards shut.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales fall for two quarters, or fewer yards open.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales fall 20%, or more boats are returned.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s fiscal 2027 boat sales are flat or lower.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Sales at Quillon\'s 3 yards are flat or lower.', 'sales at the 3 yards of Quillon Boats stay flat', 'no_event/one_of_two'],
      // the sixth read
      ['boats', 'Quillon\'s boat sales stall or it slips in store traffic.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales stop growing or it falls in profit margin.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon loses its Navy contract this year or two yards shut.', 'Quillon Boats loses its Navy contract', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales fall 20%, or more of its boats are returned.', 'boat sales of Quillon Boats fall', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat margin is flat or lower.', 'Quillon Boats keeps less of each sale', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat margin is flat or lower.', 'Quillon Boats keeps more of each sale', 'no_event/one_of_two'],
      // the seventh read
      ['boats', 'Quillon\'s boat sales stall or it slips on quality.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales are flat or it falls on customer satisfaction.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales do not grow, or it slips on its review scores.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales stall or it slips on share of wallet.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s boat sales stall or it slips in market share past 2027.', 'boat sales of Quillon Boats do not grow', 'no_event/one_of_two'],
      ['boats', 'Quillon\'s profit on each boat is flat or lower.', 'Quillon Boats keeps no more than its partner on each boat', 'no_event/one_of_two'],
      // a second event behind the tail, before it, and in a sentence of its own (the plan thread's word of 30 Dec 2026)
      ['boats', 'Quillon loses the ferry contract, which would hurt sales, or closes its river yard.', 'Quillon Boats loses its ferry contract', 'no_event/one_of_two'],
      ['boats', 'Quillon loses the ferry contract or closes its river yard, which would hurt sales.', 'Quillon Boats closes its river yard', 'no_event/one_of_two'],
      ['kettles', 'Marrowby loses a hotel contract, so its sales fall. Or it closes its works.', 'Marrowby Kettles loses a hotel contract', 'no_event/one_of_two'],
      ['boats', 'Quillon loses the ferry contract, which would mean a "lost year." Or it closes its river yard.', 'Quillon Boats loses its ferry contract', 'no_event/one_of_two'],
      ['lamps', 'Lamp sales fall, so-called smart lamps flop or a shop shuts.', 'Fennick Lamps sells fewer lamps', 'no_event/one_of_two'],
      ['kettles', 'Kettle sales are flat or lower, which would mean that hotels buy elsewhere.', 'Marrowby Kettles sells fewer kettles', 'no_event/one_of_two'],
      // a cause is no such tail
      ['lamps', 'Lamp sales fall, as shops cut orders or turn to a rival.', 'Fennick Lamps sells fewer lamps', 'no_event/one_of_two'],
    ],
    passes: [
      ['boats', 'Quillon loses the ferry contract, or closes its river yard.', 'Quillon Boats loses its ferry contract or closes its river yard', 'shown'],
      ['boats', 'Quillon loses the ferry contract or closes its yard.', 'Quillon Boats closes its yard or loses the ferry contract', 'shown'],
      // one figure or one state, widened
      ['boats', 'Quillon\'s boat sales fall 20% or more.', 'Quillon Boats sells far fewer boats', 'shown'],
      ['kettles', 'Marrowby\'s kettle sales are flat or lower.', 'Marrowby Kettles sells no more kettles than before', 'shown'],
      ['boats', 'Quillon\'s boat sales are unchanged or fall.', 'Quillon Boats does not sell more boats', 'shown'],
      ['boats', 'Quillon\'s boat sales fall or stay flat.', 'Quillon Boats sells the same number of boats or fewer', 'shown'],
      ['kettles', 'Kettle sales do not grow, or decline.', 'kettle sales do not grow', 'shown'],
      ['ferries', 'Oddmoor delivers the ferry in June or later.', 'Oddmoor Ferries delivers the ferry late', 'shown'],
      ['kettles', 'Marrowby sells 1,000 kettles or fewer.', 'Marrowby Kettles sells too few kettles', 'shown'],
      ['lamps', 'Fennick\'s sales come in at or below $5 billion.', 'Fennick Lamps sells less than it hoped', 'shown'],
      ['lamps', 'Fennick loses one or two of its shops.', 'Fennick Lamps loses a shop', 'shown'],
      ['lamps', 'Fennick sells all or part of its works.', 'Fennick Lamps sells its works', 'shown'],
      ['ferries', 'The dock stays shut for a week or two.', 'the dock stays shut for some time', 'shown'],
      ['ferries', 'Oddmoor stops two or more ferries.', 'Oddmoor Ferries stops several boats', 'shown'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon reports flat or lower boat sales.', 'Quillon Boats sells no more boats than before', 'shown'],
      ['boats', 'Quillon\'s boat sales stop growing or start to shrink.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon loses a third or more of its buyers.', 'Quillon Boats loses many of its buyers', 'shown'],
      ['boats', 'Quillon shuts one or both of its yards.', 'Quillon Boats shuts a yard', 'shown'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon\'s boat sales are flat or slightly down.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or lower.', 'boat sales of Quillon Boats are not up', 'shown'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'Quillon\'s boat sales fall 20% or more amid weak demand.', 'boat sales of Quillon Boats fall', 'shown'],
      ['boats', 'Quillon\'s boat sales fall 20% or more next quarter.', 'boat sales of Quillon Boats fall', 'shown'],
      ['boats', 'Quillon\'s boat sales stay flat or fall in either of its next two reports.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or lower amid weak demand.', 'boat sales of Quillon Boats do not grow amid weak demand', 'shown'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'Quillon\'s fiscal 2027 boat sales are flat or lower.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales stay flat or fall slightly amid weak demand.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or lower in its home market.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon opens its Ohio yard in June or later despite the strike.', 'Quillon Boats opens its Ohio yard late', 'shown'],
      ['boats', 'Quillon\'s boat orders fall for two quarters or more.', 'Quillon Boats gets fewer boat orders', 'shown'],
      ['boats', 'Quillon\'s boat sales fall 20%, or more, in its next report.', 'boat sales of Quillon Boats fall', 'shown'],
      ['boats', 'Quillon shuts its Ohio yard for a week or two.', 'Quillon Boats shuts its Ohio yard', 'shown'],
      // the sixth read
      ['boats', 'Quillon\'s boat sales are flat or down on weak customer retention.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or lower on lower quality boats.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or lower in its test markets.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or down with no new reviews.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s launch slips by a year or more past 2027.', 'the Quillon Boats launch slips by a year or more', 'shown'],
      ['boats', 'Quillon\'s boat orders fall by half or more relative to 2026.', 'boat orders of Quillon Boats fall by half or more', 'shown'],
      ['boats', 'The Ohio yard shuts for a month or more beyond June.', 'the Ohio yard shuts for a month or more', 'shown'],
      ['boats', 'Quillon\'s boat sales fall for ten weeks or more running.', 'Quillon Boats sells fewer boats for ten weeks or more', 'shown'],
      ['boats', 'Quillon\'s boat margin is flat or lower as wages rise.', 'Quillon Boats keeps no more of each sale', 'shown'],
      ['boats', 'Quillon\'s boat margin is flat or lower in fiscal 2027.', 'Quillon Boats does not keep more of each sale', 'shown'],
      ['boats', 'Quillon\'s boat margin is flat or lower.', 'Quillon Boats makes no more profit on each boat than before', 'shown'],
      // the seventh read
      ['boats', 'Quillon\'s boat sales are flat or down on poor boat reviews.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales stay flat or fall on slowing customer traffic.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s boat sales are flat or lower on a loss of market share.', 'boat sales of Quillon Boats do not grow', 'shown'],
      // an "or" in what the event would mean is no second event
      ['boats', 'Quillon loses the ferry contract, which would mean idle docks or fewer jobs.', 'Quillon Boats loses its ferry contract', 'shown'],
      ['boats', 'Boat orders fall, showing that fuel costs or weak demand hurt it.', 'Quillon Boats gets fewer orders', 'shown'],
      ['kettles', 'Kettle sales fall, so Marrowby shuts a shop or cuts jobs.', 'Marrowby Kettles sells fewer kettles', 'shown'],
      ['lamps', 'Lamp sales fall, as Fennick\'s next report shows for shops or hotels.', 'Fennick Lamps sells fewer lamps', 'shown'],
      ['ferries', 'Oddmoor loses its dock, so its sales are flat or lower.', 'Oddmoor Ferries loses its dock', 'shown'],
    ],
  },

  // ── (j) a deadline that loses its day ──
  j: {
    refused: [
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'the agency has not approved the hull', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'the agency still reviews the hull', 'number/deadline_without_day'],
      ['boats', 'Quillon hasn\'t opened its second yard by 2027-06-30.', 'Quillon Boats still has no second yard', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['kettles', 'Marrowby does not open its second works by June.', 'Marrowby Kettles does not open its second works', 'number/deadline_without_day'],
      ['kettles', 'Marrowby fails to win the hotel contract by the end of 2027.', 'Marrowby Kettles fails to win the hotel contract', 'number/deadline_without_day'],
      ['kettles', 'Marrowby has not opened its second works.', 'the second works are not open', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['lamps', 'No buyer for the works is found by the end of the year.', 'no buyer for the works is found', 'number/deadline_without_day'],
      ['lamps', 'Fennick has yet to sign the glass contract by March 15, 2027.', 'Fennick Lamps has yet to sign the glass contract', 'number/deadline_without_day'],
      ['ferries', 'The dock is still closed by May 1.', 'the dock stays closed', 'number/deadline_without_day'],
      ['ferries', 'The dock has not reopened by its next report.', 'the dock has not reopened', 'number/deadline_without_day'],
      // wherever the time stands, and however it is said
      ['boats', 'By June 30, the agency has not approved Quillon\'s hull.', 'the agency has not approved the hull', 'number/deadline_without_day'],
      ['boats', 'June 30 passes without the agency approving Quillon\'s hull.', 'the agency has not approved the hull', 'number/deadline_without_day'],
      ['boats', 'June 30 arrives with no approval of the hull.', 'the hull gets no approval', 'number/deadline_without_day'],
      ['kettles', 'As of June 30 no buyer is named.', 'no buyer is named', 'number/deadline_without_day'],
      ['kettles', 'Through June 30 Marrowby has not named a buyer.', 'Marrowby Kettles has not named a buyer', 'number/deadline_without_day'],
      ['kettles', 'On June 30 the agency still has not approved the kettle.', 'the agency still has not approved the kettle', 'number/deadline_without_day'],
      ['lamps', 'The lamp is not approved in time for June 30.', 'the lamp is not approved', 'number/deadline_without_day'],
      ['lamps', 'Fennick does not launch the lamp on schedule.', 'Fennick Lamps does not launch the lamp', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['lamps', 'Fennick misses its June 30 deadline for the lamp.', 'Fennick Lamps has not delivered the lamp', 'number/deadline_without_day'],
      ['ferries', 'The new dock opens later than June 30.', 'the new dock does not open', 'number/deadline_without_day'],
      ['ferries', 'Oddmoor delays its new ferry until 2028.', 'the new ferry is not ready', 'number/deadline_without_day'],
      // "fall" is no season here
      ['ferries', 'Fares do not fall by the end of the year.', 'fares do not fall', 'number/deadline_without_day'],
      // a month is not the day (this build's reading of "keep that day")
      ['ferries', 'The agency has not approved the ferry by June 30.', 'the agency has not approved the ferry by June', 'number/deadline_without_day'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon does not name a buyer by Easter.', 'Quillon Boats does not name a buyer', 'number/deadline_without_day'],
      ['boats', 'Quillon ends June without a buyer.', 'Quillon Boats is without a buyer', 'number/deadline_without_day'],
      ['boats', 'Quillon has no buyer when the year closes.', 'Quillon Boats has no buyer', 'number/deadline_without_day'],
      ['boats', 'The agency misses its June 30 target.', 'the agency has not acted', 'number/deadline_without_day'],
      ['boats', 'Quillon does not announce a higher dividend at its June meeting.', 'Quillon Boats announces no higher dividend', 'number/deadline_without_day'],
      ['boats', 'The merger vote has not passed by the end of the year.', 'the merger vote does not pass', 'number/deadline_without_day'],
      ['boats', 'Quillon has not won approval by spring.', 'Quillon Boats has not won the approval vote', 'number/deadline_without_day'],
      ['boats', 'No new contract is signed by the next earnings report.', 'no new contract is signed', 'number/deadline_without_day'],
      ['boats', 'There is no signed contract when Quillon next reports.', 'there is no signed contract', 'number/deadline_without_day'],
      ['boats', 'The launch is moved to 2028.', 'the new boat does not launch', 'number/deadline_without_day'],
      ['boats', 'Quillon delays its new boat by six months.', 'the new boat is not ready', 'number/deadline_without_day'],
      ['boats', 'The hull is not approved for more than a year.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'The Ohio yard is not open by June 30.', 'the Ohio yard is closed', 'number/deadline_without_day'],
      ['boats', 'The strike goes on past June 30.', 'the strike goes on', 'number/deadline_without_day'],
      ['boats', 'Neither yard is open by June 30.', 'neither yard is open', 'number/deadline_without_day'],
      ['boats', 'The yard is not ready on schedule.', 'the yard is not ready', 'number/deadline_without_day'],
      ['boats', 'No order for the new boat is named by then.', 'no one orders the new boat', 'number/deadline_without_day', { day: '2027-06-30' }],
      // the third read, and planted bugs no row saw
      ['boats', 'No buyer for Quillon\'s yard is found in June.', 'Quillon Boats finds no buyer for its yard', 'number/deadline_without_day'],
      ['boats', 'The agency has not yet approved Quillon\'s new hull.', 'the agency has not approved the new hull by summer', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['boats', 'Quillon has not opened the yard by its next report, June 30.', 'Quillon Boats has not opened the yard by its next report', 'number/deadline_without_day'],
      ['boats', 'The board has not agreed before the vote on June 30.', 'the board has not agreed before the vote', 'number/deadline_without_day'],
      ['boats', 'The Ohio line has not restarted by June 30.', 'the Ohio line is offline', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved the hull by June 30.', 'the hull is awaiting approval', 'number/deadline_without_day'],
      ['boats', 'Quillon does not raise its dividend in 2027.', 'Quillon Boats does not raise its dividend', 'number/deadline_without_day'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'Quillon has no buyer found in June for its yard.', 'Quillon Boats has no buyer for its yard', 'number/deadline_without_day'],
      ['boats', 'Quillon does not raise its sales forecast at its next report.', 'Quillon Boats does not raise its sales forecast', 'number/deadline_without_day'],
      ['boats', 'Quillon does not add new production in Ohio in 2027.', 'Quillon Boats adds no production in Ohio', 'number/deadline_without_day'],
      ['boats', 'The state has not granted Quillon\'s water permit by July 1.', 'the water permit is held up', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30 amid a budget row.', 'the approval is late', 'number/deadline_without_day'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'Quillon\'s Ohio line is still not running at the June 30 launch.', 'the Ohio line is down', 'number/deadline_without_day'],
      ['boats', 'Quillon has not restarted its Ohio line.', 'the Ohio line is offline', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['boats', 'Quillon does not add a second shift in June.', 'Quillon Boats adds no second shift', 'number/deadline_without_day'],
      ['boats', 'Quillon does not win new boat buyers by June 30.', 'Quillon Boats wins no new boat buyers', 'number/deadline_without_day'],
      // the sixth read
      ['boats', 'The agency has not approved Quillon\'s hull by June 30 amid recalls.', 'the agency has not approved the hull', 'number/deadline_without_day'],
      ['boats', 'Quillon\'s Ohio line does not run.', 'the Ohio line is offline', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['boats', 'Quillon fails, before the vote, to sign the Navy contract.', 'the Navy contract is not signed', 'number/deadline_without_day'],
      ['boats', 'Quillon fails again in June to name a buyer.', 'Quillon Boats has not named a buyer', 'number/deadline_without_day'],
      ['boats', 'Quillon fails this year to open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30, leaving the yard without work.', 'the agency has not approved the hull', 'number/deadline_without_day'],
      // the seventh read
      ['boats', 'Quillon fails by June 30, 2027, to open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails by Dec. 31, 2027, to win approval for its hull.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in talks with the union by June 30 to reach a deal.', 'Quillon Boats does not reach a deal', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in the shareholder vote on June 30 to win approval for its hull.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'Quillon fails by June 30 and again by September to open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails, as expected, to open its Ohio yard by June 30.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in a second try to open its Ohio yard by June 30.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'The review drags on, so the hull is not approved by June 30.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'Quillon\'s deal slips, meaning it does not close by June 30.', 'the deal does not close', 'number/deadline_without_day'],
      ['boats', 'Regulators stall, leaving Quillon without approval by June 30.', 'Quillon Boats does not have approval', 'number/deadline_without_day'],
      ['boats', 'Quillon\'s merger, which has not closed by June 30, falls apart.', 'the merger does not close', 'number/deadline_without_day'],
      ['boats', 'Regulators stall through June 30, leaving Quillon without approval.', 'Quillon Boats does not have approval', 'number/deadline_without_day'],
      ['boats', 'The review drags on, so the hull is not approved before the vote.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'The review drags on, leaving the hull without approval.', 'the hull is not approved', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['boats', 'Quillon has not posted a profit for a full year by December 2027.', 'Quillon Boats has not posted a profit for a full year', 'number/deadline_without_day'],
      ['boats', 'Quillon does not run its new line for a month by June 30.', 'the new line does not run for a month', 'number/deadline_without_day'],
      ['boats', 'By June 30, Quillon has not shipped a boat for one week.', 'Quillon Boats has not shipped a boat for one week', 'number/deadline_without_day'],
      ['boats', 'The Ohio yard stays shut for two weeks in June.', 'the Ohio yard stays shut for a year', 'number/deadline_without_day'],
      ['boats', 'The Ohio yard stays shut for two weeks in June.', 'the Ohio yard stays shut for two weeks', 'number/deadline_without_day', { day: '2027-06-30' }],
      ['boats', 'Quillon\'s hull is not approved by June 30 amid recalls.', 'the approval is late', 'number/deadline_without_day'],
      // a limit, whatever words tell the event
      ['boats', 'The agency rejects Quillon\'s hull by June 30.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'The agency declines to approve Quillon\'s hull by June 30.', 'the agency does not approve the hull', 'number/deadline_without_day'],
      ['boats', 'The agency refuses by June 30 to let Quillon open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon\'s bid fails before the vote.', 'Quillon Boats does not win the bid', 'number/deadline_without_day'],
      ['boats', 'Quillon fails repeatedly to open its Ohio yard by June 30.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'The Ohio yard is closed until 2028.', 'the Ohio yard stays shut', 'number/deadline_without_day'],
      // the eighth read
      ['boats', 'Quillon fails, as expected, to open its Ohio yard in June.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in a second try to open its Ohio yard in June.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in June to open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails at its June meeting to win approval for its hull.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'Quillon fails repeatedly in 2027 to open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in June, despite its new chief, to open its Ohio yard.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'The review drags on, so the hull is not approved.', 'the hull is not approved', 'number/deadline_without_day', { day: '2027-06-30' }],
      // the ninth read
      ['boats', 'Quillon fails in June and July to win approval for its hull.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'Quillon fails, yet again, to open its Ohio yard in June.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails this time to open its Ohio yard in June.', 'the Ohio yard is not open', 'number/deadline_without_day'],
      ['boats', 'Quillon fails after cutting prices in June to win the bid.', 'Quillon Boats does not win the bid', 'number/deadline_without_day'],
      ['boats', 'Quillon fails to open its Ohio yard by June 30.', 'Quillon Boats fails again to open its Ohio yard', 'number/deadline_without_day'],
      ['boats', 'Quillon has not opened its Ohio yard by June 30.', 'Quillon Boats fails in its plan to open the Ohio yard', 'number/deadline_without_day'],
      ['boats', 'Quillon fails yet again to open its Ohio yard by June 30.', 'Quillon Boats fails yet again to open its Ohio yard', 'number/deadline_without_day'],
      ['boats', 'The review drags on, so the hull is not approved in June.', 'the hull is not approved', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'the agency withholds approval of the hull', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'approval of the hull is held back', 'number/deadline_without_day'],
      ['boats', 'Quillon has not opened its Ohio yard by June 30.', 'the opening of the Ohio yard is put off', 'number/deadline_without_day'],
      ['boats', 'Quillon has not opened its Ohio yard by June 30.', 'the Ohio yard is behind schedule', 'number/deadline_without_day'],
      ['boats', 'Quillon has not opened its Ohio yard by June 30.', 'the Ohio yard is running behind schedule', 'number/deadline_without_day'],
      // the tenth read
      ['boats', 'Quillon fails a second time in June to open its new yard.', 'Quillon Boats does not open its new yard', 'number/deadline_without_day'],
      ['boats', 'Quillon fails twice in 2027 to open its new yard.', 'Quillon Boats does not open its new yard', 'number/deadline_without_day'],
      ['boats', 'Quillon fails a second straight year in 2027 to open its new yard.', 'Quillon Boats does not open its new yard', 'number/deadline_without_day'],
      ['boats', 'Quillon fails so far in 2027 to open its new yard.', 'Quillon Boats does not open its new yard', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in talks to reach a union deal in June.', 'Quillon Boats does not reach a union deal', 'number/deadline_without_day'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'approval of the hull is withheld', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in 2027 to record a profit.', 'Quillon Boats does not make a profit', 'number/deadline_without_day'],
      ['boats', 'Quillon fails in 2027 to zero out its debt.', 'Quillon Boats does not pay off its debt', 'number/deadline_without_day'],
      ['boats', 'Quillon has not won approval for its new hull by June 30.', 'regulators withhold final approval of the new hull', 'number/deadline_without_day'],
      ['boats', 'Quillon has not won approval for its new hull by June 30.', 'regulators withhold the new hull\'s approval', 'number/deadline_without_day'],
    ],
    passes: [
      ['boats', 'The harbour board has not licensed Quillon\'s hull by June 30.', 'the harbour board has not licensed the hull by June 30', 'shown'],
      ['boats', 'Quillon has not opened its second yard by June 30, 2027.', 'the second yard has not opened by June 30, 2027', 'shown', { day: '2027-06-30' }],
      // the clause says that it happens, and says it happens late
      ['boats', 'The agency rejects the hull by June 30.', 'the agency rejects the hull', 'shown'],
      ['kettles', 'Marrowby has not opened its second works by June 30.', 'the second works open late', 'shown'],
      ['kettles', 'Marrowby sells fewer kettles by June 30.', 'Marrowby Kettles sells fewer kettles', 'shown'],
      // a "not" with no time of its own
      ['kettles', 'Marrowby does not raise its prices by 5%.', 'Marrowby Kettles does not raise its prices', 'shown'],
      ['lamps', 'Fennick no longer sells garden lamps by June.', 'Fennick Lamps no longer sells garden lamps', 'shown'],
      ['lamps', 'No buyer for the works is found by the end of the year.', 'no buyer for the works is found by the end of the year', 'shown'],
      ['ferries', 'The dock has not reopened by its next report.', 'the dock is still shut at its next report', 'shown'],
      ['boats', 'By June 30, the agency has not approved Quillon\'s hull.', 'the agency has not approved the hull by June 30', 'shown'],
      ['lamps', 'Fennick does not launch the lamp on schedule.', 'Fennick Lamps does not launch the lamp on schedule', 'shown', { day: '2027-06-30' }],
      // a cause after "by", and a month that is only when it happens
      ['boats', 'Quillon\'s boat sales are not boosted by new results.', 'Quillon Boats does not sell more boats', 'shown'],
      ['kettles', 'Kettle sales do not grow in June.', 'kettle sales do not grow', 'shown'],
      ['ferries', 'Oddmoor does not carry more passengers than the year before.', 'Oddmoor Ferries does not carry more passengers than a year before', 'shown'],
      // found by crossing and by the fresh reader
      ['boats', 'Quillon does not renew the Navy contract for 2028.', 'Quillon Boats does not renew the Navy contract', 'shown'],
      ['boats', 'Quillon does not include a free cover for a year of service.', 'Quillon Boats does not include a free cover', 'shown'],
      ['boats', 'Quillon does not regain the Navy after its 2027 loss.', 'Quillon Boats does not regain the Navy', 'shown'],
      ['boats', 'Quillon does not win back buyers after the June recall.', 'Quillon Boats does not win back buyers', 'shown'],
      ['boats', 'Quillon is not the top seller in its report.', 'Quillon Boats is not the top boat seller', 'shown'],
      ['boats', 'Quillon does not cut prices for the holidays.', 'Quillon Boats does not cut prices', 'shown'],
      ['boats', 'Quillon does not fix the hull fault found in June.', 'Quillon Boats does not fix the hull fault', 'shown'],
      ['boats', 'Quillon does not sign the lease and the deal may pass to a rival.', 'Quillon Boats does not sign the lease', 'shown'],
      ['boats', 'The new engine fails its June trial.', 'the new engine fails its trial', 'shown'],
      ['boats', 'Quillon no longer sells to the Navy by June.', 'Quillon Boats no longer sells to the Navy', 'shown'],
      ['boats', 'Quillon\'s sales do not grow in the third quarter.', 'Quillon Boats does not sell more', 'shown'],
      ['boats', 'The Ohio yard is closed by June 30.', 'the Ohio yard is closed', 'shown'],
      ['boats', 'Quillon misses its June sales target.', 'Quillon Boats does not sell as much as it planned', 'shown'],
      ['boats', 'The Ohio yard is not open by June 30.', 'the Ohio yard opens late', 'shown'],
      ['boats', 'The hull is not approved at the June 12 meeting.', 'the hull is not approved at the June 12 meeting', 'shown'],
      // the third read, and planted bugs no row saw
      ['boats', 'Quillon\'s new hull fails its June safety trial.', 'the new hull fails its safety trial', 'shown'],
      ['boats', 'Quillon\'s orders do not grow, held back by the June recall.', 'Quillon Boats does not get more orders', 'shown'],
      ['boats', 'Quillon does not grow sales in the next quarter.', 'Quillon Boats does not grow its sales', 'shown'],
      ['boats', 'Quillon has not named a buyer by its next report, after a loss in 2026.', 'Quillon Boats has not named a buyer by its next report', 'shown'],
      ['boats', 'The Ohio line is halted.', 'the Ohio line is halted', 'shown'],
      // the fourth read, and planted bugs no row saw
      ['boats', 'Quillon\'s new hull fails a safety trial in June.', 'the new hull fails a safety trial', 'shown'],
      ['boats', 'Quillon\'s shipments are late in 2027 and not catching up.', 'shipments of Quillon Boats are late', 'shown'],
      ['boats', 'Quillon halts the yard in 2027 without a buyer.', 'the yard is halted', 'shown'],
      ['boats', 'Quillon\'s boat sales do not grow in the third quarter as buyers wait.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon\'s profit before tax does not grow in the third quarter.', 'profit of Quillon Boats does not grow', 'shown'],
      ['boats', 'Quillon does not add customers in the third quarter.', 'Quillon Boats does not add customers', 'shown'],
      // the fifth read, and every list ended in every ordinary way
      ['boats', 'Quillon does not add streaming subscribers in its next report.', 'Quillon Boats adds no streaming subscribers', 'shown'],
      ['boats', 'Quillon does not win new boat buyers in its next report.', 'Quillon Boats wins no new boat buyers', 'shown'],
      ['boats', 'As buyers wait, Quillon\'s boat sales do not grow in the third quarter.', 'boat sales of Quillon Boats do not grow', 'shown'],
      ['boats', 'Quillon has not restarted its Ohio line.', 'the Ohio line is still offline on June 30', 'shown', { day: '2027-06-30' }],
      // the sixth read
      ['boats', 'Quillon\'s new engine fails its safety test in June, forcing Quillon to delay the launch.', 'the new engine does not pass its safety test', 'shown'],
      ['boats', 'Quillon\'s hull fails inspection in 2027, leading regulators to ground the fleet.', 'the hull of Quillon Boats does not pass inspection', 'shown'],
      ['boats', 'Quillon\'s bid for the Navy contract fails in the first half, sending it to smaller buyers.', 'Quillon Boats does not win the Navy contract', 'shown'],
      ['boats', 'Quillon fails a federal audit in June and has to change its lender.', 'Quillon Boats does not pass a federal audit', 'shown'],
      ['boats', 'Quillon\'s hull fails inspection in June, leaving the yard without work.', 'the hull of Quillon Boats does not pass inspection', 'shown'],
      ['boats', 'Quillon\'s hull fails inspection in June, so no boats ship.', 'the hull of Quillon Boats does not pass inspection', 'shown'],
      ['boats', 'Quillon\'s Ohio yard stays shut for two weeks in June.', 'the Ohio yard stays shut for two weeks', 'shown'],
      ['boats', 'Quillon fails by June 30 to open its Ohio yard.', 'the Ohio yard is not open by June 30', 'shown'],
      // the seventh read
      ['boats', 'Quillon\'s bid fails in June only to be filed again.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June. Management intends to bid again.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June, and Quillon agrees to sell the yard.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June as buyers turn to rivals.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June. The Navy picks a rival to build the ship.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June, and the Navy opens the contract to other yards.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June, a blow to its plan to grow.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon fails by June 30, 2027, to open its Ohio yard.', 'the Ohio yard is not open by June 30, 2027', 'shown'],
      ['boats', 'The review drags on, so the hull is not approved by June 30.', 'the hull is not approved by June 30', 'shown'],
      ['boats', 'The Ohio yard stays shut for two weeks past June.', 'the Ohio yard stays shut for two weeks', 'shown'],
      // a limit, whatever words tell the event
      ['boats', 'The agency rejects Quillon\'s hull by June 30.', 'the agency turns down the hull', 'shown'],
      ['boats', 'The agency rejects Quillon\'s hull by June 30.', 'the hull is not approved by June 30', 'shown'],
      ['boats', 'The Navy declines to renew its contract in June.', 'the Navy does not renew its contract', 'shown'],
      ['boats', 'Quillon\'s bid fails before the vote.', 'Quillon Boats does not win the bid before the vote', 'shown'],
      ['boats', 'Quillon closes its Ohio yard before the launch.', 'the Ohio yard is closed', 'shown'],
      // the eighth read
      ['boats', 'Quillon\'s hull trial misses its main goal.', 'the hull trial does not meet its main goal', 'shown', { day: '2027-06-30' }],
      ['boats', 'Quillon\'s boat sales fall short of its forecast.', 'boat sales of Quillon Boats do not reach its forecast', 'shown', { day: '2027-06-30' }],
      ['boats', 'Quillon halts work at its Ohio yard.', 'the Ohio yard is not running', 'shown', { day: '2027-06-30' }],
      ['boats', 'Quillon closes its Ohio yard, leaving it without a builder.', 'the Ohio yard is closed', 'shown', { day: '2027-06-30' }],
      ['boats', 'Quillon\'s hull trial fails.', 'the hull trial does not succeed', 'shown', { day: '2027-06-30' }],
      ['boats', 'Quillon\'s hull trial fails in 2027, and regulators ask it to run another.', 'the hull trial does not succeed', 'shown'],
      ['boats', 'Quillon\'s hull trial fails in June, and its board votes to sell the unit.', 'the hull trial does not succeed', 'shown'],
      ['boats', 'Quillon\'s hull trial fails in June, with partners declining to fund it further.', 'the hull trial does not succeed', 'shown'],
      ['boats', 'Quillon\'s hull trial fails in June after the agency tells the yard to stop.', 'the hull trial does not succeed', 'shown'],
      ['boats', 'Quillon\'s bid fails in June and has to be filed again.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s orders fall under what they were before the price rise.', 'Quillon Boats gets no more orders than before the price rise', 'shown'],
      ['boats', 'Quillon\'s bid fails in June and Quillon sells the yard to pay its debts.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June after the Navy opens the contract to other yards.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon\'s bid fails in June to the relief of its rivals.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon fails to grow its boat sales enough in June to pay its debts.', 'boat sales of Quillon Boats do not grow enough to pay its debts', 'shown'],
      // the ninth read
      ['boats', 'Quillon\'s new engine fails its safety test in June due to fuel leaks.', 'the new engine does not pass its safety test', 'shown'],
      ['boats', 'Quillon\'s new engine fails its safety test due to fuel leaks in June.', 'the new engine does not pass its safety test', 'shown'],
      ['boats', 'Quillon\'s new engine fails its safety test in June owing to fuel leaks.', 'the new engine does not pass its safety test', 'shown'],
      ['boats', 'Quillon\'s bid fails in June due to late papers.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon fails its audit in June because of the way it books sales to dealers.', 'Quillon Boats does not pass its audit', 'shown'],
      ['boats', 'Quillon fails inspection in June over repairs made to older boats.', 'Quillon Boats does not pass inspection', 'shown'],
      ['boats', 'Quillon\'s new engine fails its safety test in June when exposed to salt water.', 'the new engine does not pass its safety test', 'shown'],
      ['boats', 'Quillon\'s new engine fails in June when exposed to salt water.', 'the new engine does not work', 'shown'],
      ['boats', 'Quillon\'s new engine fails its safety test in June forcing a delay to deliveries.', 'the new engine does not pass its safety test', 'shown'],
      ['boats', 'Quillon\'s new engine fails in June forcing it to delay the launch.', 'the new engine does not work', 'shown'],
      ['boats', 'Quillon\'s bid fails yet again in June.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon recalls its boats yet again in June.', 'Quillon Boats recalls its boats yet again', 'shown'],
      ['boats', 'Quillon recalls its boats yet again by June 30.', 'Quillon Boats recalls its boats again', 'shown'],
      ['boats', 'The agency has not approved Quillon\'s hull by June 30.', 'the agency withholds approval of the hull past June 30', 'shown'],
      ['boats', 'Quillon puts off the opening of its Ohio yard in June.', 'the opening of the Ohio yard is put off', 'shown'],
      ['boats', 'Quillon says its Ohio yard is behind schedule in its next report.', 'the Ohio yard is behind schedule', 'shown'],
      // the tenth read
      ['boats', 'Quillon withholds its full-year forecast at its June report.', 'Quillon Boats withholds its full-year forecast', 'shown'],
      ['boats', 'Quillon withholds its dividend before 2028.', 'Quillon Boats withholds its dividend', 'shown'],
      ['boats', 'India raises the withholding tax on Quillon\'s payments by June.', 'India raises the withholding tax on payments of Quillon Boats', 'shown'],
      ['boats', 'Quillon\'s merger fails in June after a rival offers to pay more.', 'the merger does not go through', 'shown'],
      ['boats', 'Quillon\'s new engine fails supply checks in June due to a leak.', 'the new engine does not pass supply checks', 'shown'],
      ['boats', 'Quillon\'s bid fails in June as its costs rise to record levels.', 'Quillon Boats does not win the bid', 'shown'],
      ['boats', 'Quillon has not won approval for its new hull by June 30.', 'regulators withhold final approval of the new hull past June 30', 'shown'],
    ],
  },
});

/** The build page's own rows (its section 7), as they stand there: Whirlpool's, and every line made up. */
export const PAGE_ROWS = Object.freeze([
  ['Whirlpool cuts its fiscal 2027 sales forecast', 'Whirlpool expects to sell less next year', 'stale_time/moving_stretch'],
  ['Whirlpool cuts its fiscal 2027 sales forecast', 'Whirlpool lowers its own sales forecast', 'shown'],
  // "anything" in the page's row: whatever is written
  ['Whirlpool\'s new line is not expected before 2028', 'Whirlpool delays its new line', 'no_event/only_when_due'],
  ['Whirlpool ships fewer washers in the next quarter', 'Whirlpool sells fewer washers for three months', 'shown'],
  ['Whirlpool ships fewer washers than in the quarter before', 'Whirlpool sells fewer washers than in the three months before', 'shown'],
  ['Whirlpool ships fewer washers for two straight quarters', 'Whirlpool sells fewer washers for three months', 'number/written_out'],
  ['Whirlpool ships 14% fewer washers', 'Whirlpool loses about a seventh of its washer sales', 'number/part_in_words'],
  ['Whirlpool opens its third plant late', 'its third plant opens late', 'shown'],
  ['Whirlpool ends its AI washer line', 'Whirlpool stops making its AI washer', 'shown'],
  ['Whirlpool ships fewer washers in the U.S.', 'Whirlpool sells fewer washers in the U.S.', 'shown'],
  ['Whirlpool ships fewer washers in the U.S.', 'Whirlpool sells fewer washers in the United States', 'shown'],
  ['WHR ships fewer washers', 'WHR sells fewer washers', 'abbreviation/capitals'],
  ['The agency has not approved Whirlpool\'s filter by June 30', 'the agency has not approved Whirlpool\'s filter', 'number/deadline_without_day'],
  ['The agency has not approved Whirlpool\'s filter by June 30', 'the agency has not approved Whirlpool\'s filter by June 30', 'shown'],
  ['Whirlpool loses the hotel contract, or closes its Iowa plant', 'Whirlpool loses its hotel contract', 'no_event/one_of_two'],
  ['Whirlpool ships fewer washers in the fourth quarter', 'Whirlpool sells fewer washers in the last three months of the year', 'shown'],
  ['Whirlpool ships fewer washers in the fourth quarter', 'Whirlpool sells fewer washers over the last three months', 'stale_time/moving_stretch'],
]);
/** The page's last row: a price test, whose line is code's. */
export const PAGE_PRICE_ROW = Object.freeze(['Whirlpool\'s washer sales fall, or the stock falls 15%', 'no_event/not_only_the_stock']);
/**
 * The rows of the plan thread's word of 30 Dec 2026, as they stand there: a stored test is read without the tail that says
 * what its event would mean. Where a row says "anything", the plain line here is the one that turned the test around.
 */
export const TAIL_ROWS = Object.freeze([
  ['Whirlpool\'s new line is not expected before 2028, so the shortage lasts', 'Whirlpool\'s new line opens well before 2028', 'no_event/only_when_due'],
  ['Whirlpool\'s new line is not expected before 2028, which would keep the shortage', 'Whirlpool\'s new line opens well before 2028', 'no_event/only_when_due'],
  ['Whirlpool\'s new line is not expected before 2028, as its report states', 'Whirlpool\'s new line opens well before 2028', 'no_event/only_when_due'],
  ['Whirlpool\'s new line is not expected before 2028, showing that the shortage lasts', 'Whirlpool\'s new line opens well before 2028', 'no_event/only_when_due'],
  ['Whirlpool\'s new line is not expected before 2028, and orders fall', 'Whirlpool gets fewer orders', 'shown'],
  ['Whirlpool\'s washer sales fall, which would mean tariffs or weak demand', 'Whirlpool sells fewer washers', 'shown'],
  ['Whirlpool\'s washer sales fall, showing that tariffs or weak demand hurt it', 'Whirlpool sells fewer washers', 'shown'],
  ['Whirlpool loses the hotel contract, which would hurt sales, or closes its Iowa plant', 'Whirlpool loses its hotel contract', 'no_event/one_of_two'],
  ['The agency has not approved Whirlpool\'s filter by June 30, so sales wait', 'the agency has not approved Whirlpool\'s filter', 'number/deadline_without_day'],
]);
/** Its two rows of a price test, whose line is code's. */
export const TAIL_PRICE_ROWS = Object.freeze([
  ['Whirlpool\'s stock falls 15% from its close, which would mean tariffs or weak demand', 'shown'],
  ['Whirlpool\'s washer sales fall, or the stock falls 15%, which would mean weak demand', 'no_event/not_only_the_stock'],
]);
