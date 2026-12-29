// api/_utils/plainLines/numbers.js
//
// Plain plan ideas, Part B: THE NUMBERS AND THE DAYS OF A LINE (the go of 27 Dec 2026, section 3, answer (c), and
// section 1). Two rules read them, and both read them here:
//   - the refusal `number` (checks.js): a plain line may hold a number or a day ONLY when the stored line holds it;
//   - the row's rule (view.js rowCaseOf): the Plans tab's row and the guide's sheet show the plain clause only when it
//     drops no number and no day of the stored test.
// Both compare VALUES, never spelling: a stored 1.90 and a written $1.90 are the same number, 1,121 is 1121, and a stored
// day (2027-06-30) is the same day written as a month and a day (June 30).
//
// THE RULE BEHIND THE READING OF A FIGURE: what the code knows it names one way however it is spelled (UNIT_NAMES). What
// it does not know it keeps AS IT IS WRITTEN, and such a figure is the same only as one written the same way. So a
// spelling nobody thought of, in a place the code reads, can make a good line fall back to today's words; it cannot
// make two different numbers the same. WHAT IS READ AFTER A FIGURE IS ONE TABLE, place by place (backOf): the reading
// goes on, one thing after another, and never stops because more is written. THE PLACES WHERE IT STOPS ON PURPOSE are
// listed below (WHAT IS NOT READ): each is a place where what follows is as often the thing measured as a measure, so
// reading on there would refuse good lines. What stands in such a place is no part of the number for either rule. A
// test walks the table, each place against a list of next things, one or more for each way the code reads a next word,
// with a point between the two and without (numbers.test.js, THE CLASS). THE LIST IS WRITTEN BY HAND: nothing proves
// that it holds every way. It asks only WHETHER the next thing is read: the rows beside it pin what it is read as.
//
// What counts, and how it is read:
//   a day              a date written year-month-day (2027-06-30), or a month's name WITH the day of the month beside it
//                      ("June 30", "Jun 30th", "June the 30th", "30 June", "the 30th of June"), with its year when one
//                      follows ("June 30, 2027"). A DAY'S NUMBERS ARE NO FIGURES OF THEIR OWN, on either side: the 30 of
//                      "June 30" never answers for a 30 written anywhere else, and no figure answers for it.
//   a figure           a run of digits, with thousands commas and a decimal point (".5" is 0.5). It is ONE NUMBER WITH
//                      EVERYTHING THAT MAKES IT THAT NUMBER, and two figures are the same only when all of it is the same:
//                        its value;
//                        its sign: a minus (any hyphen or dash, the minus sign, or the word "minus" or "negative", also
//                          joined by a hyphen: "minus-5") right before it, or joined to the front of the money that
//                          stands before it ("-CHF 50"), makes it another number. A dash between two figures is a
//                          range, not a minus;
//                        its unit, read from what is JOINED to its end ("19%", "1.2bn", "3x"), from what follows a hyphen
//                          or dash of any kind ("19-percent"), and from the NEXT WORD ("19 percent", "2 pp", "3 M"):
//                            a unit the code knows, named one way (UNIT_NAMES): a percent, percentage points, basis
//                              points, a size (hundred, dozen, thousand, million, billion, trillion, lakh, crore),
//                              times, cents, pence, points;
//                            anything else joined to it, as it is written ("5G", "30th", "5+", "1/2"), and a single
//                              letter after a hyphen, as it is written with its hyphen ("10-K" is no ten thousand).
//                              Letters alone end the reading there. PAST ANYTHING ELSE THE READING GOES ON: a unit
//                              or money written after it is added to it ("10+ percent" is no "10+", and "5bn+
//                              euros" is euros);
//                            a next word that is not all letters, as it is written ("3 bn/year", "19 %+", "5 p.m."),
//                              and so the two words of a unit when the second is not all letters ("19 per cent/year",
//                              "20 percentage points/year": both words, as written),
//                              also when ANOTHER FIGURE STANDS IN IT: a word of letters alone before that figure is
//                              that figure's own front ("5 Q3" is 5 and Q3), and so are its sign and its money sign;
//                              anything else before it that holds a letter, a percent or a money sign is this one's
//                              too ("3 bn/FY27" is no bare 3; the 50 of "50", a euro sign, a slash and "100 kg" keeps
//                              its euro sign and slash). Signs alone before it are not ("5 /10");
//                            a next word of one to three letters that is none of the short words of NO_UNIT_WORDS, as it
//                              is written ("5 kg", "1.2 t"). A LONGER NEXT WORD THAT IS ON NO LIST HERE IS NO UNIT: it is
//                              taken for the thing counted ("19 sheds");
//                            "of a", "of an" or "of one" and then a unit or money the code knows, right after a
//                              figure with nothing against it ("0.5 of a percent" is 0.5%, "0.5 of a euro" is
//                              euros). Not after "of the", and no short word and no three capitals there;
//                            A CONTRACTION SAYS NOTHING, wherever it stands ("at $50 doesn't sell", "50 cents
//                              can't", "at $50 AI'll pay"): letters in any case that end in n't, 're, 'll, 've or
//                              'd, and "I'm". NO OTHER WORD THAT ENDS IN 'm IS ONE: "450 CHF'm" is millions of a
//                              money, and is kept as it is written, as is any other word with an apostrophe inside
//                              it ("50 d'or");
//                            AFTER A UNIT the reading goes on by one table (backOf): after a size or a unit kept as
//                              it is written, its money in words ("5 mio euros", "3 bn+ euros"), a coin ("1.2 billion
//                              cents") and a word that is not all letters ("5 mio kg/day"); after a coin, one word of
//                              money the code knows ("50 pence GBP") and a word that is not all letters; AFTER A
//                              SHARE (a percent, points, a multiple) NOTHING: what follows a share is the thing
//                              measured;
//                            AN ABBREVIATION'S POINT ends nothing: one point after a unit or a word, then a word in
//                              small letters ("1.2 bn. euros" is euros). ONE POINT AFTER A SIZE OR AFTER A NEXT WORD
//                              KEPT AS WRITTEN, AND NO SMALL LETTER AFTER IT ("1.2 bn. EUR", "1.2 bn. Euros fell"): an
//                              abbreviation's point or a sentence's end, the code cannot tell. The ONE thing read
//                              after it is kept WITH ITS POINT, so such a figure is the same only as one written the
//                              same way. A dollar there adds nothing, whichever the point is. After such a point
//                              NOTHING is read past the bare figure ("50. EUR"), nor past what is JOINED to a
//                              figure's end and is not letters alone ("5bn+. CHF" is read as "5bn+");
//                        what is joined to its front, as it is written: letters ("Q3", "FY26") and any sign that is no
//                          minus, no plus and no money ("~5", "<5"). A word and the hyphen that joins it ("mid-5",
//                          "COVID-19") are a word and a hyphen: no minus, and no part of the figure;
//                        its money, when that is not the dollar: a dollar sign is no part of a figure (the go: a stored
//                          1.90 and a written $1.90 are the same; "US$", "US dollars" and the words dollars and USD are
//                          the dollar). Any other money is a part of it, wherever it is written:
//                            a money sign joined to it or standing apart from it, before or after ("€50", "€ 50", "50 €");
//                            WHOSE DOLLAR IT IS, IN WORDS RIGHT BEFORE A DOLLAR SIGN, as it is written ("Hong Kong $50"
//                              is no "$50"; the exam owner's ruling of 28 Dec 2026, point 5): the words of a closed list
//                              (WHOSE_DOLLAR), or three capitals that are a money code of the closed list, but the US
//                              dollar's own ("CAD $50"; "USD $50" is "$50", and so is what "EPS $50" says). It is held
//                              as "50 Hong Kong dollars" is. "HK$50" is another spelling of it, and is held as such;
//                            a money word after it or after its size ("50 euros", "1.2 billion euros", "500 million
//                              yen": MONEY_WORDS; "pounds sterling" is the pound), also with whose money it is before
//                              the word, as it is written ("50 Canadian dollars", "50 Hong Kong dollars"), and so
//                              its cents, its pence and its pounds ("50 Canadian cents", "50 British pounds"), and
//                              also after "in" or "of" ("1.2 billion in euros"). A SHORT WORD THAT SAYS SOMETHING,
//                              WRITTEN WITH ONE CAPITAL, says nothing of whose the money is WHERE NO UNIT IS READ
//                              YET: it is the figure's short word ("5 Mio Euro" is 5 mio, in euros). All in capitals
//                              it may say whose ("50 HK dollars"). ONCE A UNIT IS READ no short word is kept, so
//                              there it says whose the money is, as any word with a capital does ("5 billion Abu
//                              Dhabi dirhams" is no 5 billion dollars). IN THE PLACE OF THE MONEY, a word
//                              that is not all letters is kept as it is written, with whose it is before it ("1.2
//                              billion euros/year" is no bare 1.2 billion, "50 US cents/pound" no bare 50); after
//                              "in" or "of" only when it begins with money ("1.2
//                              billion in euros/year"; "3 in A/B tests" is a bare 3). AFTER ITS MONEY the reading goes
//                              on, whether or not a unit was read before the money: a coin of it ("50 euro cents",
//                              "1.2 billion euro cents"); a second money right after the first, held as both, as
//                              written ("1.2 EUR MIO": three capitals are read as a money code); a word that is not
//                              all letters, as written ("1.2 EUR bn/year", "1.2 billion euros /year", "1.2 billion
//                              euros p.a."); and WHERE NO UNIT IS READ YET any unit the code knows, so its size ("1.2
//                              EUR bn", "50 USD million"), or a short word that says something, as written ("1.2 EUR
//                              mio");
//                            a word of THREE CAPITAL LETTERS right before it, right after it or after its size, as
//                              it is written: a money code ("CHF 50", "50 CHF", "1.2 billion CHF"). The code does
//                              not know which three capitals are money, so "EPS 5" is read the same way: the same
//                              only as "EPS 5". THREE CAPITALS THE CODE DOES NOT KNOW ARE NOT READ after a coin
//                              ("50 cents EPS"), nor as a second money once a unit is read AND THE FIRST MONEY IS NO
//                              DOLLAR, whether that money stands after the figure or before it ("1.2 billion euros
//                              FCF" is 1.2 billion euros, and so is a euro sign with "1.2 billion FCF"): there they
//                              are what is measured. AFTER THE DOLLAR, ONCE A UNIT IS READ, THEY ARE MONEY ONLY WHEN
//                              THEY ARE ON THE CLOSED LIST OF MONEY CODES (moneyCodes.js; the exam owner's ruling of
//                              28 Dec 2026). On it they say WHICH dollar and are read as written: "$5 billion HKD"
//                              and "5 billion dollars CAD" are no 5 billion US dollars. Off it they are what is
//                              measured and no part of the figure: "$1.2 billion ARR" is $1.2 billion. THE LIST IS
//                              ASKED AS FAR AS THE READING OF MONEY GOES (the eleventh review): behind "in" or "of"
//                              ("$5 billion in HKD" is read, "$500 million in FCF" and "$1.2 billion of ARR" are the
//                              bare amounts), behind words with a capital that could say whose the money is ("$5
//                              billion Adjusted EBT" is $5 billion; before a code of the list a month's name is
//                              taken with it, "$5 billion in December CAD", and is then no month of the text: a
//                              stated limit), and past a point after the size ("$5 billion. CEO stays" is $5
//                              billion). WITH NO MONEY READ the list is not asked: "1.2 billion ARR" is the same
//                              only as itself (a stated limit: it costs today's words). RIGHT AFTER A FIGURE WITH NO
//                              UNIT they are read, its money before it or not ("$2.50 EPS": they may be its size, as
//                              in "EUR 1.2 MIO"; a stated limit);
//                            money written before a figure and other money after it ("$50 euros") is both, as written.
//                          Cents and pence are units of their own, also of money named before them ("50 euro cents",
//                          "50 US cents").
//                      Brackets and quote marks around a figure are punctuation: "(5%)" is 5%, also where accounts
//                      would mean a loss by it.
//                      Two figures that share one unit ("10 to 12%"): the first is read with the second's unit when that
//                      is sure. WHAT JOINS THEM must say a range: a dash, "to", "up to" or "through", or "and" after
//                      "between"; a word or phrase of a closed list that says "about", "more than" or "at least"
//                      may stand before either figure ("5 to about 6%", "5 to more than 6%"), and THE SECOND
//                      FIGURE'S OWN FRONT may stand before it: its sign, its money sign joined to it or apart, or a
//                      money code it reads ("between EUR 1.2 and EUR 1.5 billion", both in billions). Then
//                      it is sure for a percent, percentage points or basis points; and for any other unit the code
//                      knows WHEN THE SMALLER NUMBER STANDS FIRST ("$1.2 to $1.5 billion", "5 to 6 million"): a range
//                      that rises is written in one unit. Not for a coin after a figure with money of its own ("$1
//                      to 50 cents"). In every other case ("30 or 12%", "500 to 2 million", "5 to 5 million", a
//                      minus on either) it MAY share it, and is held as that: the same only as a figure written in
//                      the same uncertain way. So it is with
//                      EVERY unit kept as it is written ("10 to 12 mio", "5 or 6 kg"): the code cannot tell what such
//                      a unit says, so the first figure may share it, whatever joins the two; and so when the second
//                      has the first one's unit and more, kept as written ("1 billion and 1.5 billion euros/year"). A
//                      figure with money of its own, the dollar sign too, shares of a kept unit only what stands
//                      BEFORE the money in it (of "1.5 billion euros/year" the billion, held as unsure).
//                      Money that is no dollar and is written once for two such figures, of one unit or of two sizes,
//                      is the money of both ("1.2 billion to 1.5 billion euros", "800 million to 1.2 billion euros",
//                      "1.2 mio and 1.5 mio euros", "€1.2 to 1.5 billion"); where what joins them says no range,
//                      the first MAY have it. So it is with money written BEFORE the first of two sizes: the code
//                      cannot tell a second amount from a count, so after "or" or "and" the second MAY have that
//                      money and is held as unsure, a count too ("€2 billion or 40 million users": a stated
//                      choice, it costs today's words). What joins two figures is read from the end of ALL that
//                      was read against the first.
//                      A FIRST FIGURE THAT COULD BE A YEAR (1900 to 2099, written with no comma) shares nothing and
//                      takes no money, BUT IN A RANGE THAT IS WRITTEN OUT AS ONE: by a dash, by "between ... and", or by
//                      "from ... to". There it MAY be an amount: what it takes it is held as unsure ("from 2000 to
//                      2500 euros"). ONLY "between ... and", with the smaller number first and a second that could be
//                      no year, is sure ("between 2000 and 2500 euros" is two amounts in euros). The word that
//                      opens such a range is looked for before the first figure's own front (its sign, its money),
//                      and a word that says "about" may stand between ("between about 2000 and 2500", "between CHF
//                      2000 and 2500"). A STATED LIMIT: the code cannot tell a year from an amount there, so a year
//                      and an amount written that way ("grows from 2025 to 5 billion euros", also with a phrase of
//                      the closed list before the second: "to more than 5 billion euros") are held like two
//                      amounts, the first unsure, and a plain line that writes the year alone falls back to today's
//                      words. Anywhere else it is a year ("raises its goal for 2026 to 5 billion euros").
//                      WHAT IS NOT READ, on purpose: a longer word after a figure that is on no list (a thing counted,
//                      and so also a kind of money or a measure the lists do not name: "2 thirds", "5-year"); a money
//                      word after any word in small letters but "in" and "of" ("5 more euros"); whose money it is,
//                      written after the money ("50 dollars Canadian"), or before a dollar sign in words that are on
//                      no list ("Mexican $50" is read as "$50") or with something between ("Hong Kong's $50", "Hong
//                      Kong ($50)"); a range whose second figure says it again ("Hong Kong $1.2 to Hong Kong $1.5
//                      billion": the two are read apart, the first without the size); "pounds" with neither
//                      "sterling" after it nor whose they are before it; a sign that compares, standing apart
//                      ("< 5"); a rate in words ("a year");
//                      a word that opens a bracket or a quote mark;
//                      A JOINING PHRASE THAT IS NOT ON THE CLOSED LIST ("5 to a little over 6%", "5 to maybe 6%"):
//                      the two figures are read apart, and the first keeps only what is written against itself;
//                      A SHORT WORD, OR A UNIT THE CODE KNOWS THAT IS NO COIN, AFTER A UNIT ("5 million kg" and "2
//                      million times" are read as 5 million and 2 million: after a unit a short word is as often
//                      the thing counted, "5 million EV sales", as a measure);
//                      ANYTHING AFTER A SHARE ("5% p.a.", "10% EPS growth", "30x P/E" are 5%, 10% and 30 times);
//                      anything after LETTERS JOINED TO THE FIGURE that the code does not know ("50mio euros" is read
//                      as "50mio": an ordinal or a name ends the reading, "its 3rd FDA nod", "5G RAN gear");
//                      a range with no "between" and no "from ..." before A FIGURE THAT COULD BE A YEAR ("2000 to 2500 mio"
//                      is a year and an amount); anything after the one thing read past a point that may be a
//                      sentence's end, and anything past such a point after what is joined to a figure and is not
//                      letters alone ("5bn+. CHF");
//                      THREE CAPITALS THE CODE DOES NOT KNOW, AND MONEY OF MORE THAN ONE WORD, AFTER A COIN ("50
//                      cents CAD" and "50 cents Swiss francs" are read as 50 cents), three such capitals after a
//                      unit and money that is no dollar ("1.2 billion euros FCF"), and after a unit and the dollar
//                      those that are on no list of money codes ("$1.2 billion ARR");
//                      "of the" and a unit after a figure ("0.5 of the percent"), and after "of a" anything but a
//                      unit or money the code knows ("3 of a kind", "3 of a kg").
//   a numeral that is  a digit of another script, a fraction sign, a raised figure, a Roman numeral's own sign: each run
//   no plain digit     of them is read as itself WITH WHAT IS WRITTEN AGAINST IT (its sign, its unit, its money), and
//                      only the same answers for it.
//   a month            a month's name or its short form, WRITTEN WITH A CAPITAL: the verb "may" and the word "march" in
//                      small letters are no month;
//   a number in words  a word of the closed list NUMBER_WORDS, in any case, whole words only. The list is the go's, with
//                      thirteen to nineteen, which the exam owner's ruling of 28 Dec 2026 adds (point 3): "one", an
//                      ordinal ("third"), a plural ("millions") and a verb form ("doubled") are not on it. A size word written against a figure ("1.2 billion", "1.2billion") is that figure's
//                      size AND a word of the line: the refusal reads it as a word (the go: "refused unless the stored
//                      text holds the same word"); the row's rule reads it as the figure's size, so "1.2bn" keeps a
//                      stored "1.2 billion".
//                      THE TWO RULES READ A NUMBER IN WORDS DIFFERENTLY. The refusal asks only for the same word, to
//                      the go's letter. The row's rule reads it as it reads a figure, with what is written against it:
//                      a stored "two percent" is not kept by a bare "two", nor "minus two" by "two", nor "two euros"
//                      by "two" ("half a percent", "half of one percent", "half a percent/year", "half a kg": past
//                      "a", "an" or "one" the reading is the one after a figure. Past "the" too, BUT WHAT BEGINS
//                      WITH A SHORT WORD IS NOT READ THERE, alone or with more written against it that is no
//                      letter: it is as often the thing counted, so "half the oil", "half the oil & gas" and
//                      "double the AI spending" are a bare half and a bare double, while "half the percent/year"
//                      and "half the mio euros" are read),
//                      nor "two thirds", "two-thirds" or "three-quarters" by "two" or "three": a part of a whole
//                      after it (PART_WORDS), and any other word joined to it by a hyphen ("two-year"), make it
//                      another number; and past an article after the part, what it is a part of is read the same
//                      way ("two thirds of a percent" is no bare two thirds; "two thirds of the vote" is). A longer
//                      dash is punctuation: it joins no word to a number in words;
//   a day of the week  its whole name, in any case, with or without a plural s (the build's addition, for the go's "a
//                      number or a day").
//
// THE COMPANY'S OWN NAME holds no number for either rule: the caller takes it out of the line AND out of the stored
// text first (withoutNames), so a figure in a name is neither a number a plain line may write nor one it must keep.
//
// THE STORED TEST'S OWN FIGURE FIELD often says a number of the stored text AGAIN, in another reading ("19%" in the
// text and "19" in the field; a number the text leaves unsure, written plainly in the field). That is ONE number (the
// go: "Keeps each one" compares values, not spelling). The refusal allows either reading. The row's rule asks for it
// once, as the TEXT writes it. SAID AGAIN means the field's reading holds nothing the text's does not: the same value,
// the same thing joined to its front, the text's unit or none, the text's money or none. A field that gives the
// number another unit or other money ("1.2 billion" in the text, a euro amount in the field) holds something the text
// does not: the row asks for it too, as it does for a number the text does not hold at all, and so keeps today's line
// (storedHoldingsOf). BUT WHERE THE TEXT GIVES A NUMBER ANOTHER MONEY THAN THE US DOLLAR, WHAT THE FIELD SAYS OF IT BARE
// ADDS NOTHING, for either rule (the exam owner's answer of the evening of 28 Dec 2026): "Hong Kong $7 billion" and "$7
// billion", "7 billion euros/year" and "7 billion", "EUR7bn" and "7bn", or "<7 billion euros" and "7 billion", are read as
// the text alone, and a plain "$7 billion" is refused. An amount the text gives as US dollars, and one it does not give at
// all ("€50" and "50 kg"), are read as before. IT COSTS TODAY'S WORDS where
// the number only MAY have that money ("€2 billion or 40 million users" and "40 million"), where what is read as another
// money is none ("5 million AMD chips" and "5 million"; "7 billion Medicare dollars" and "$7 billion"), and where the text
// gives one number in two moneys and the field leaves out what tells them apart ("€7 billion, or $7 million" and "$7").
// STATED LIMITS, where the bare amount still passes the refusal, and the row keeps today's line: the field writes it
// another way than the text ("seven billion euros" and "7 billion", "€1.2 billion" and "1,200 million", "-€5 billion" and
// "5 billion"); the text writes the money past a point, after a dollar sign or with more joined to it ("$5 bn. HKD", "7
// bn. EUR/year"), or joins its code to the figure's end ("50CHF": letters there are as often a thing, "a $5 cup"); and
// money that is on no list here ("50p", "Rs50", "50 GBX").
// A STATED LIMIT of the row: a number in words of the text that the field writes in digits ("two" and "2"),
// and a number the field gives another sign ("5%" and "-5%"), are two numbers for the row. AND SO IS a number the
// field writes with MORE AGAINST IT THAN THE TEXT DOES, also where that only says in fewer letters what the text says
// in words the code does not read ("$5 a share" in the text and "$5/share" in the field; "2 gigawatts" and "2 GW"):
// the code cannot tell another spelling from another unit, so there the row keeps today's line. The card shows the
// plain line all the same.
// Pure: reads its arguments.

import { MORE_MONEY_CODES, isMoneyCode } from './moneyCodes.js';

/**
 * The go's closed list of numbers written out: two to twelve, the tens, the large ones, and five more; and THIRTEEN TO
 * NINETEEN, added by the exam owner's ruling of 28 Dec 2026 (point 3).
 */
export const NUMBER_WORDS = Object.freeze([
  'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
  'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'thousand', 'million', 'billion',
  'half', 'twice', 'double', 'triple', 'dozen',
]);

/** The days of the week, by their whole names. */
export const WEEKDAY_NAMES = Object.freeze(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);

/** A month's names, by its number: the whole name, then its short forms. May has none. */
export const MONTH_NAMES = Object.freeze([
  ['January', 'Jan'], ['February', 'Feb'], ['March', 'Mar'], ['April', 'Apr'], ['May'], ['June', 'Jun'], ['July', 'Jul'],
  ['August', 'Aug'], ['September', 'Sep', 'Sept'], ['October', 'Oct'], ['November', 'Nov'], ['December', 'Dec'],
]);
const MONTH_OF = new Map(MONTH_NAMES.flatMap((names, i) => names.map((name) => [name, i + 1])));

/** What stands in a text where the company's own name stood: a plain word no rule reads. */
export const OWN_NAME_WORD = 'thiscompany';

const sign = (code) => String.fromCharCode(code);
const TIMES_SIGN = sign(0xd7);
const CENT_SIGN = sign(0xa2);

/**
 * UNIT NAMES: what a unit written against a figure is called, however it is spelled (the spellings are read in any
 * case). Whatever is not here is a figure's unit as it is written. A NAME IS IN CAPITALS and what is kept as written is
 * in small letters, so a thing kept as written is never taken for a named unit. A lone "t" is not read as a trillion:
 * "trillion" is on no list of words, so nothing else would stop a plain "5 trillion" answering a stored "5t" of another
 * meaning. "hundred" and "dozen" are sizes like the others: "5 hundred" is no 5.
 */
export const UNIT_NAMES = Object.freeze({
  hundred: 'HUNDRED', hundreds: 'HUNDRED', dozen: 'DOZEN', dozens: 'DOZEN',
  thousand: 'K', thousands: 'K', k: 'K', grand: 'K',
  million: 'M', millions: 'M', mn: 'M', mm: 'M', m: 'M', mln: 'M',
  billion: 'BN', billions: 'BN', bn: 'BN', b: 'BN', bln: 'BN',
  trillion: 'TN', trillions: 'TN', tn: 'TN', trn: 'TN',
  lakh: 'LAKH', lakhs: 'LAKH', crore: 'CRORE', crores: 'CRORE',
  '%': '%', percent: '%', percents: '%', pct: '%',
  pp: 'PP', ppt: 'PP', ppts: 'PP',
  bp: 'BP', bps: 'BP', bip: 'BP', bips: 'BP',
  x: 'X', times: 'X', fold: 'X', [TIMES_SIGN]: 'X',
  cent: 'CENT', cents: 'CENT', [CENT_SIGN]: 'CENT',
  penny: 'PENCE', pennies: 'PENCE', pence: 'PENCE',
  point: 'PT', points: 'PT', pt: 'PT', pts: 'PT',
});
/** Units written in two words, after a figure: [the first word, the second, its name]. */
const TWO_WORD_UNITS = Object.freeze([['percentage', /^(?:points?|pts?)$/, 'PP'], ['basis', /^(?:points?|pts?)$/, 'BP'], ['per', /^cent$/, '%']]);
const EURO_SIGN = sign(0x20ac);
const POUND_SIGN = sign(0xa3);
const YEN_SIGN = sign(0xa5);
/**
 * MONEY BY ITS WORD, after a figure or after its size (and the codes among them before a figure too): what it is held
 * as. The dollar is the empty sign: no part of a figure. A word that is a sign's own is held as that sign, so "50 euros"
 * is "€50"; any other is held by one name however it is spelled. NOT HERE, each because it is another word as well:
 * "pounds" (a weight), "won", "real", "rand".
 */
export const MONEY_WORDS = Object.freeze({
  dollar: '', dollars: '', usd: '', buck: '', bucks: '',
  euro: EURO_SIGN, euros: EURO_SIGN, eur: EURO_SIGN,
  gbp: POUND_SIGN, sterling: POUND_SIGN, quid: POUND_SIGN,
  yen: YEN_SIGN, jpy: YEN_SIGN,
  yuan: 'yuan', renminbi: 'yuan', rmb: 'yuan', cny: 'yuan',
  franc: 'franc', francs: 'franc', rupee: 'rupee', rupees: 'rupee', peso: 'peso', pesos: 'peso',
  krona: 'krona', kronor: 'krona', krone: 'krone', kroner: 'krone',
  ruble: 'ruble', rubles: 'ruble', rouble: 'ruble', roubles: 'ruble',
  lira: 'lira', shekel: 'shekel', shekels: 'shekel', dirham: 'dirham', dirhams: 'dirham', riyal: 'riyal', riyals: 'riyal',
  dinar: 'dinar', dinars: 'dinar', shilling: 'shilling', shillings: 'shilling',
  baht: 'baht', ringgit: 'ringgit', rupiah: 'rupiah', zloty: 'zloty', forint: 'forint',
});
/** Money written in two words: [the first word, the second, what it is held as]. "pounds" alone is a weight as well. */
const TWO_WORD_MONEY = Object.freeze([['pound', /^sterling$/, POUND_SIGN], ['pounds', /^sterling$/, POUND_SIGN]]);
/** The pound by its word: money only with "sterling" after it, or with whose it is before it ("British pounds"). */
const POUND_WORDS = new Set(['pound', 'pounds']);
/** The words that may stand between a figure, or its size, and its money ("1.2 billion in euros", "50 of euros"). */
const LINK_WORDS = new Set(['in', 'of']);
/** A money sign at a word's front, with the letters that may say whose ("US$"). */
const MONEY_SIGN_FIRST = /^\p{L}{0,3}\p{Sc}/u;
/**
 * Does a word that is not all letters, given in small letters, BEGIN WITH MONEY: a money word, the pound's word, a
 * coin, or a money sign ("euros/year", "pounds sterling/share", "cents/pound", a euro sign and "/year")?
 */
const beginsWithMoney = (written) => {
  const head = LETTERS_FIRST.exec(written)[0];
  return Object.hasOwn(MONEY_WORDS, head) || POUND_WORDS.has(head) || COIN_UNITS.has(UNIT_NAMES[head]) || MONEY_SIGN_FIRST.test(written);
};
/**
 * A PART OF A WHOLE, written after a number in words ("two thirds", "three-quarters"): what it is called. The row's
 * rule reads it as that number's unit. The refusal asks for a number in words by its word alone (the go's letter).
 */
export const PART_WORDS = Object.freeze({
  halves: 'HALF', third: 'THIRD', thirds: 'THIRD', quarter: 'QUARTER', quarters: 'QUARTER', fourth: 'QUARTER', fourths: 'QUARTER',
  fifth: 'FIFTH', fifths: 'FIFTH', sixth: 'SIXTH', sixths: 'SIXTH', seventh: 'SEVENTH', sevenths: 'SEVENTH',
  eighth: 'EIGHTH', eighths: 'EIGHTH', ninth: 'NINTH', ninths: 'NINTH', tenth: 'TENTH', tenths: 'TENTH',
  hundredth: 'HUNDREDTH', hundredths: 'HUNDREDTH', thousandth: 'THOUSANDTH', thousandths: 'THOUSANDTH',
});
/** The sizes: after one, the money may follow in words ("1.2 billion euros"), and one may follow its money ("1.2 EUR bn"). */
const SIZE_UNITS = new Set(['HUNDRED', 'DOZEN', 'K', 'M', 'BN', 'TN', 'LAKH', 'CRORE']);
/** The small coins: a unit of the money named before them ("50 euro cents"). */
const COIN_UNITS = new Set(['CENT', 'PENCE']);
/** What a unit the code knows is, for what may be read after it: a size, a coin, or a share (a percent, points, a multiple). */
const placeOf = (unit) => (SIZE_UNITS.has(unit) ? 'size' : COIN_UNITS.has(unit) ? 'coin' : 'share');
/**
 * NO UNIT: the short words that may follow a figure and say nothing about it. Any other word of one to three letters
 * that follows a figure is taken as its unit, as it is written.
 */
export const NO_UNIT_WORDS = Object.freeze([
  'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'by', 'for', 'per', 'or', 'and', 'nor', 'but', 'yet', 'so', 'as', 'if',
  'is', 'it', 'its', 'be', 'are', 'was', 'has', 'had', 'do', 'did', 'can', 'may', 'not', 'no', 'up', 'off', 'out', 'all',
  'any', 'few', 'new', 'old', 'big', 'own', 'key', 'top', 'low', 'bad', 'raw', 'now', 'ago', 'who', 'how', 'why', 'way',
  'too', 'we', 'us', 'our', 'my', 'me', 'i', 'you', 'he', 'she', 'his', 'her', 'him', 'vs', 'via', 'day', 'one', 'due',
  'net', 'end', 'get', 'got', 'let', 'set', 'run', 'see', 'say', 'use', 'add', 'cut', 'hit', 'put', 'buy', 'pay', 'win',
  'won', 'far', 'lot', 'yes',
]);
const NO_UNIT = new Set(NO_UNIT_WORDS);
/** The codes the exam's owner added to the list by name, in small letters. */
const ADDED_CODES = new Set(MORE_MONEY_CODES.map((code) => code.toLowerCase()));
/**
 * NO MONEY CODE, though it may be written in three capitals: a short word of NO_UNIT_WORDS, a number in words, a
 * month's short name (the word is given here in small letters). It is asked only where three capitals would be read
 * as a money code. What such a word is then, the reading after a figure says: a short word of the list says nothing,
 * and any other is a short word kept as it is written ("19 JAN lanterns" holds the unit "jan", as "19 jan" does).
 * A CODE THE EXAM'S OWNER ADDED BY NAME IS MONEY ALL THE SAME: "$5 billion CAN" is Canadian dollars, as "$5 billion CDN"
 * is, though "can" is a short word.
 */
const saysNothing = (w) => !ADDED_CODES.has(w) && (NO_UNIT.has(w) || NUMBER_WORDS.includes(w) || MONTH_OF.has(`${w.slice(0, 1).toUpperCase()}${w.slice(1)}`));
/** The units two figures can share ("10 to 12%", "$1.2 to $1.5 billion"), and those of them that say a share of something. */
const SHARED_UNITS = new Set(['%', 'PP', 'BP', 'HUNDRED', 'DOZEN', 'K', 'M', 'BN', 'TN', 'LAKH', 'CRORE', 'X', 'CENT', 'PENCE', 'PT']);
const SHARE_UNITS = new Set(['%', 'PP', 'BP']);

const MONTH_ALT = [...MONTH_OF.keys()].sort((a, b) => b.length - a.length).join('|');
const YEAR = '(?:19|20)\\d\\d';
/** Every hyphen and dash, and the minus sign, for the inside of a pattern's set: one is as good as another. */
const DASH = `\\p{Pd}${sign(0x2212)}`;
/** A word in either case, for a pattern that is otherwise read with capitals as they stand (a month's name). */
const eitherCase = (word) => [...word].map((c) => (/[a-z]/.test(c) ? `[${c}${c.toUpperCase()}]` : c)).join('');
const UNIT_WORDS = Object.keys(UNIT_NAMES).filter((k) => /^[a-z]{2,}$/.test(k)).sort((a, b) => b.length - a.length);
/**
 * A unit written apart from a day's number, after spaces or dashes: the ones named by a word of two letters or more.
 * This is a first sieve only. The day's own check (bareBehind, in numbersIn) asks the reading of a figure itself, so
 * whatever that would read against the number (a single letter, a sign, money, a short word) makes it no day either.
 */
const UNIT_APART = `(?:${eitherCase('percentage')}[\\s${DASH}]*${eitherCase('point')}|${eitherCase('basis')}[\\s${DASH}]*${eitherCase('point')}|(?:${eitherCase('per')}[\\s${DASH}]?${eitherCase('cent')}|${UNIT_WORDS.map(eitherCase).join('|')})(?![\\p{L}\\p{N}]))`;
/** What may not follow a day's number or its year: more of a figure, a letter, a sign, a joined word, a unit written apart. */
const NUMBER_ENDS = `(?![\\p{L}\\p{N}\\p{S}%]|[.,]\\d|[${DASH}][\\p{L}\\p{N}]|\\s*%|[\\s${DASH}]+${UNIT_APART})`;
const ISO_DAY = new RegExp(`(?<![\\p{L}\\p{N}${DASH}])(\\d{4})-(\\d{2})-(\\d{2})(?![\\p{L}\\p{N}${DASH}])`, 'gu');
/** "June 30", "Jun. 30th", "June the 30th", "June 30, 2027". Its groups: the day without its year, the month, the day's number, the year. */
const MONTH_THEN_DAY = new RegExp(`(?<![\\p{L}\\p{N}])((${MONTH_ALT})\\.?\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?)${NUMBER_ENDS}(?:,?\\s+(${YEAR})${NUMBER_ENDS})?`, 'gu');
/** "30 June", "the 30th of June", "30 June 2027". Its groups: the day without its year, the day's number, the month, the year. */
const DAY_THEN_MONTH = new RegExp(`(?<![\\p{L}\\p{N}.,%\\p{S}${DASH}])((\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_ALT})(?![\\p{L}\\p{N}]))(?:,?\\s+(${YEAR})${NUMBER_ENDS})?`, 'gu');
/** The digits of a figure: thousands commas and a decimal point; or a decimal point and the digits after it. */
const DIGITS = /\d+(?:,\d{3}(?!\d))*(?:\.\d+)?|(?<![\p{L}\p{N}.,])\.\d+/gu;
const YEAR_DIGITS = /^(?:19|20)\d\d$/;
/** A numeral that is no plain digit. */
const OTHER_NUMERAL = /[^\P{N}0-9]/gu;
/** A run of them: read as one, with what is written against it. */
const OTHER_NUMERALS = /[^\P{N}0-9]+/gu;
const NUMBER_WORD = new RegExp(`(?<![\\p{L}\\p{N}])(?:${NUMBER_WORDS.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
const WEEKDAY = new RegExp(`(?<![\\p{L}\\p{N}])(${WEEKDAY_NAMES.join('|')})s?(?![\\p{L}\\p{N}])`, 'giu');
const MONTH = new RegExp(`(?<![\\p{L}\\p{N}])(?:${MONTH_ALT})(?![\\p{L}\\p{N}])`, 'gu');

// ── what is written against a figure ─────────────────────────────────────────

const QUOTES = `"'${sign(0x2018)}${sign(0x2019)}${sign(0x201c)}${sign(0x201d)}${sign(0xab)}${sign(0xbb)}`;
/** Punctuation that opens before a figure or a word and says nothing about it: quote marks and opening brackets. */
const OPENS = new RegExp(`^[(\\[{${QUOTES}]+`, 'u');
/** Punctuation that closes after a figure or a word. */
const CLOSES = new RegExp(`[.,;:!?)\\]}${QUOTES}]+$`, 'u');
const POSSESSIVE = new RegExp(`['${sign(0x2019)}]s$`, 'u');
const LETTERS = /^\p{L}+$/u;
/** A figure's plain front: a sign, a money sign (letters may say whose: "US$"), a sign. */
const PLAIN_FRONT = new RegExp(`^([${DASH}+])?(\\p{L}{0,3}\\p{Sc})?([${DASH}+])?$`, 'u');
/** A word and the hyphen that joins it to a figure ("mid-5", "COVID-19"), and a money sign after it: no minus, no part of the figure. */
const WORD_HYPHEN = new RegExp(`^[^\\s\\d]*[\\p{L}\\p{M}%)\\]}${QUOTES}][${DASH}](\\p{L}{0,3}\\p{Sc})?$`, 'u');
/** After another figure in the same word: a range's dash, then this one's own money sign or the letters before it. */
const RANGE_FRONT = new RegExp(`[${DASH}](?:(\\p{L}{0,3}\\p{Sc})|(\\p{L}+))?$`, 'u');
const WORD_MINUS = /(?<![\p{L}\p{N}])(?:minus|negative)\s+$/iu;
/** The word minus joined to a figure by a hyphen ("minus-5"), and a money sign after it: a minus, not a word and its hyphen. */
const MINUS_HYPHEN = new RegExp(`^(?:minus|negative)[${DASH}](\\p{L}{0,3}\\p{Sc})?$`, 'iu');
/** A money sign that stands apart before a figure ("€ 50", "US$ 50"). */
const SIGN_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}\\p{Sc}])([${DASH}+])?(\\p{L}{0,3}\\p{Sc})\\s+$`, 'u');
/**
 * A money code that stands before a figure: one of the four the code knows, in any case, or any word of three
 * capitals. Each of the three patterns takes a minus or a plus joined to the money's own front ("-CHF 50"); a hyphen
 * after a word ("mid-CHF 50") is that word's and no minus.
 */
const WORD_CODE_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])([${DASH}+])?(usd|eur|gbp|jpy)\\s+$`, 'iu');
const CAPS_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])([${DASH}+])?(\\p{Lu}{3})\\s+$`, 'u');
/**
 * WHOSE DOLLAR IT IS, IN WORDS RIGHT BEFORE A DOLLAR SIGN ("Hong Kong $50 billion"): A CLOSED LIST, in any case (the exam
 * owner's ruling of 28 Dec 2026, point 5). The ruling's seven, then four the build added: letters that often stand
 * joined to the sign ("HK$50") and stand apart here ("HK $50"). No single letter is on it: "A $50 fund", "Series C $50
 * million".
 */
export const WHOSE_DOLLAR = Object.freeze([
  'hong kong', 'canadian', 'australian', 'new zealand', 'singapore', 'taiwan', 'new taiwan',
  'hk', 'nz', 'nt', 'cdn',
]);
const WHOSE_DOLLAR_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])([${DASH}+])?(${WHOSE_DOLLAR.map((words) => words.replace(' ', '\\s+')).join('|')})\\s+$`, 'iu');
/** A money sign by itself, with the letters that may say whose ("US$"). */
const MONEY_SIGN = /^\p{L}{0,3}\p{Sc}$/u;
const CAPS_CODE = /^\p{Lu}{3}$/u;
/** "US" and "U.S." before money: whose dollar it is. */
const US_WORD = /^(?:us|u\.s)$/iu;
const US_DOTTED = /^u\.s\.$/iu;
/** A word that is all letters. */
const PLAIN_WORD = /^[\p{L}\p{M}]+$/u;
/** The letters a word begins with. */
const LETTERS_FIRST = /^[\p{L}\p{M}]*/u;
/** After a point: a word in small letters follows, so the point ended an abbreviation and no sentence ("1.2 bn. euros"). */
const SMALL_NEXT = /^\s+\p{Ll}/u;
/** An article between a number in words and its unit: "half a percent", "half of one percent". Its group: the article. */
const ARTICLE_AFTER = /^\s+(?:of\s+)?(an?|one|the)(?=\s)/iu;
/** "of a", "of an" or "of one" between a figure and its unit: "0.5 of a percent". */
const OF_ONE_AFTER = /^\s+of\s+(?:an?|one)(?=\s)/iu;
/**
 * A unit kept as it is written that BEGINS WITH A SHORT WORD in small letters: the word alone ("oil"), or with more
 * written against it that is no letter ("oil &", "r&d", "kg/day").
 */
const SHORT_WORD_FIRST = /^[\p{Ll}\p{M}]{1,3}(?![\p{L}\p{M}])/u;
/** A word written all in capitals. */
const ALL_CAPITALS = /^\p{Lu}+$/u;
/**
 * A word that ends the way a contraction does ("doesn't", "can't", "they're", "we'll", "I'm"): it says nothing about
 * the figure before it (the go: "An apostrophe is fine"). Letters in any case, then n't, 're, 'll, 've or 'd ("AI'll",
 * "OK'd", "DOESN'T"). THE ENDING 'm ONLY AFTER "I": after any other letters it is as often a size ("450 CHF'm", "450
 * eur'm": millions of a money), and such a word is kept as it is written, as is any other word with an apostrophe
 * inside it.
 */
const CONTRACTION = new RegExp(`^(?:\\p{L}+(?:n['${sign(0x2019)}]t|['${sign(0x2019)}](?:re|ll|ve|d))|i['${sign(0x2019)}]m)$`, 'iu');
/**
 * The words that say "about", "more than" or "at least" before a figure: they may stand before either figure of a
 * range ("from 800 million to more than 1.2 billion euros", "between just over 2000 and 2500 euros"). A CLOSED LIST: a
 * phrase that is not on it joins nothing, and the first figure is then read alone (a stated limit).
 */
const ABOUT = '(?:(?:(?:just|well|slightly|only)\\s+)?(?:about|around|roughly|nearly|almost|approximately|some|over|under|above|below)'
  + '|(?:more|less|fewer|greater|higher|lower)\\s+than|(?:no|not)\\s+(?:more|less|fewer)\\s+than'
  + '|as\\s+(?:much|many|little|few|high|low)\\s+as|at\\s+(?:least|most)|up\\s+to|close\\s+to)';
/** What is joined to a figure's end: up to a space, a dash or a digit. */
const JOINED = new RegExp(`^[^\\s\\d${DASH}]*`, 'u');
const APART = new RegExp(`^[\\s${DASH}]+`, 'u');
const NEXT_WORD = new RegExp(`^[^\\s${DASH}]+`, 'u');
/**
 * What stands between two figures that share one unit: a range's dash or a joining word ("to", "up to", "and", "or",
 * "through"), then words that say "about" ("to about 6 billion", "to more than 6 billion"), then the SECOND ONE'S OWN
 * FRONT (its third group): its sign and its money sign, joined to it or apart ("and € 1.5 billion"), or three letters
 * and a space, which count only when the second figure read them as its money code ("and EUR 1.5 billion": joinOf).
 */
const SHARES_BETWEEN = new RegExp(`^\\s*(?:([${DASH}])|((?:up\\s+)?to|and|or|through))(?:\\s+${ABOUT})?\\s*([${DASH}+]?\\p{L}{3}\\s+|(?:(?:[${DASH}+]|\\p{L}{0,3}\\p{Sc})\\s*){0,2})$`, 'iu');
/** Three letters and a space at the end of what stands between two figures: a money code before the second one, if it read one. */
const CODE_BEFORE_SECOND = /\p{L}{3}\s+$/u;
/**
 * A figure's own front, at the end of the text before it: its sign and its money sign, joined to it or apart, or a
 * money code of three capitals and the space after it. What stands before THAT is what the figure follows.
 */
const OWN_FRONT = new RegExp(`(?:(?<![\\p{L}\\p{N}])[${DASH}+]?(?:\\p{Lu}{3}|${['usd', 'eur', 'gbp', 'jpy'].map(eitherCase).join('|')})\\s+|(?:(?:[${DASH}+]|\\p{L}{0,3}\\p{Sc})\\s*){0,2})$`, 'u');
/** The word BETWEEN before the first of two figures, past that figure's own front; a word that says "about" may follow it. */
const BETWEEN_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])between\\s+(?:${ABOUT}\\s+)?$`, 'iu');
/** The word FROM there: with "to" or "through" between the two figures it is a range written out. */
const FROM_BEFORE = new RegExp(`(?<![\\p{L}\\p{N}])from\\s+(?:${ABOUT}\\s+)?$`, 'iu');

const textOf = (v) => (typeof v === 'string' ? v : '');
const isMonth = (m) => Number.isInteger(m) && m >= 1 && m <= 12;
const isDayOfMonth = (d) => Number.isInteger(d) && d >= 1 && d <= 31;
const once = (list) => [...new Set(list)];
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A money sign as it is held: the dollar, however it is written, is the empty sign. */
const moneyOf = (written) => { const w = written.toLowerCase(); return w === '$' || w === 'us$' ? '' : w; };

/** A text with each of these names, as it is written, taken out: the company's own name holds no number and breaks no rule. */
export function withoutNames(text, names = []) {
  return names.reduce((s, name) => (typeof name === 'string' && name ? s.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(name)}(?![\\p{L}\\p{N}])`, 'gu'), OWN_NAME_WORD) : s), textOf(text));
}

/** A stored day (year-month-day) as its three numbers, or null for anything else. */
export function dayOf(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(textOf(value));
  if (!m) return null;
  const day = { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  return isMonth(day.month) && isDayOfMonth(day.day) ? day : null;
}

/**
 * What stands at a figure's front, read from the text before it.
 * @returns {{ before: string, negative: boolean, money: string|null }}
 *   before: what is joined to its front and is no sign and no money, as written, in small letters; money: null for
 *   none, '' for the dollar
 */
function frontOf(ahead) {
  const pre = /\S*$/u.exec(ahead)[0];
  const lastDigit = pre.search(/\d\D*$/u);
  if (lastDigit !== -1) {
    // another figure stands before it in the same word: "10-12" is a range; "1/2", "3:1", "1,5" are as they are written
    const tail = pre.slice(lastDigit + 1);
    const range = RANGE_FRONT.exec(tail);
    if (range) return { before: (range[2] ?? '').toLowerCase(), negative: false, money: range[1] ? moneyOf(range[1]) : null };
    return { before: tail.toLowerCase() || '#', negative: false, money: null };
  }
  const rest = pre.replace(OPENS, '');
  const plain = PLAIN_FRONT.exec(rest);
  if (!plain || (plain[1] && plain[3])) {
    // "minus-5": the word minus and its hyphen are a minus, not a word and a hyphen
    const minus = MINUS_HYPHEN.exec(rest);
    if (minus) return { before: '', negative: true, money: minus[1] ? moneyOf(minus[1]) : null };
    const joined = WORD_HYPHEN.exec(rest);
    if (joined) return { before: '', negative: false, money: joined[1] ? moneyOf(joined[1]) : null };
    return { before: rest.toLowerCase(), negative: false, money: null };
  }
  const outside = ahead.slice(0, ahead.length - pre.length);
  const signed = plain[1] ?? plain[3] ?? '';
  // no money sign is joined to it: one may stand apart before it ("€ 50"), or a money code ("CHF 50"). A bare dollar
  // sign is: words that say whose dollar it is may stand right before it ("Hong Kong $50"), with nothing opened between
  const whose = plain[2] === '$' && rest === pre ? whoseDollarBefore(outside) : null;
  const apart = plain[2] ? whose : moneyApartBefore(outside);
  // its minus: joined to that money's own front ("-CHF 50"), or the word minus before the money or before the figure
  const minus = apart ? apart.negative || WORD_MINUS.test(outside.slice(0, apart.at)) : WORD_MINUS.test(outside);
  return {
    before: '',
    negative: signed === '' ? minus : signed !== '+',
    money: apart ? apart.money : plain[2] ? moneyOf(plain[2]) : null,
  };
}

/**
 * WHOSE DOLLAR a bare dollar sign is, from the text before that sign, when what says so stands right before it: words of
 * the closed list, or three capitals that are a money code of the closed list (moneyCodes.js), but the US dollar's own.
 * @returns {null | { at: number, negative: boolean, money: string }} where that begins, whether a minus is joined to its
 *   front, and the money as it is held: those words, then the sign, as "50 Hong Kong dollars" is held (moneyPhraseAt)
 */
function whoseDollarBefore(text) {
  const code = CAPS_BEFORE.exec(text);
  const saysWhose = code !== null && code[2] !== 'USD' && isMoneyCode(code[2]) && !saysNothing(code[2].toLowerCase());
  const found = WHOSE_DOLLAR_BEFORE.exec(text) ?? (saysWhose ? code : null);
  if (found === null) return null;
  return { at: found.index, negative: found[1] !== undefined && found[1] !== '+', money: `${found[2].toLowerCase().replace(/\s+/gu, ' ')} $` };
}

/** Money that stands apart before a figure: a money sign, or a money code (as it is written when the code does not know it). */
function moneyApartBefore(outside) {
  const signed = SIGN_BEFORE.exec(outside);
  const found = signed ?? WORD_CODE_BEFORE.exec(outside) ?? CAPS_BEFORE.exec(outside);
  if (!found) return null;
  // where it begins, and whether a minus is joined to its front
  const where = { at: found.index, negative: found[1] !== undefined && found[1] !== '+' };
  if (signed) {
    const whose = signed[2] === '$' ? whoseDollarBefore(outside.slice(0, found.index)) : null;
    return whose === null ? { ...where, money: moneyOf(signed[2]) } : { ...whose, negative: where.negative || whose.negative };
  }
  const w = found[2].toLowerCase();
  if (Object.hasOwn(MONEY_WORDS, w)) return { ...where, money: MONEY_WORDS[w] };
  return saysNothing(w) ? null : { ...where, money: w };
}

const NO_UNIT_AFTER = Object.freeze({ unit: '', money: null, words: Object.freeze([]), taken: 0, read: 0 });
/**
 * A short word that says something after a figure or after its money: one to three letters, none of the short words
 * that say nothing, and no word the other rules read (a month's name, a number in words). "US" with no money after
 * it is one of the words that say nothing.
 */
const shortWordSays = (part) => part.kind === 'word' && part.lower.length <= 3 && !NO_UNIT.has(part.lower) && !MONTH_OF.has(part.text) && !NUMBER_WORDS.includes(part.lower);
const HAS_DASH = new RegExp(`[${DASH}]`, 'u');
/**
 * One HYPHEN and no space: it joins two words into one ("two-year"). A longer dash is punctuation and joins nothing
 * ("half" and a dash and "a record" are a number in words and the start of something else).
 */
const JOINS = new RegExp(`^[-${sign(0x2010)}${sign(0x2011)}]$`, 'u');
/** One money for a figure from two places it is written in: when the two differ, both, as written. */
const moneyOfBoth = (one, other) => (one !== null && other !== null && one !== other ? `${one}|${other}` : one ?? other);

/**
 * What one word written against a figure says, when the code knows it: a named unit or money. `apart`: the word stands
 * apart from the figure (only there are three capitals read as a money code: joined, "5MWH" is a unit as written).
 * @returns {null | { unit: string, money: string|null, word: string|null, code?: true }}  word: the unit's own word,
 *   when a word named it; code: the money is three capitals the code does not know, read as a money code
 */
function knownOf(word, apart) {
  const w = word.toLowerCase();
  if (Object.hasOwn(UNIT_NAMES, w)) return { unit: UNIT_NAMES[w], money: null, word: LETTERS.test(word) ? w : null };
  if (Object.hasOwn(MONEY_WORDS, w)) return { unit: '', money: MONEY_WORDS[w], word: null };
  if (MONEY_SIGN.test(word)) return { unit: '', money: moneyOf(word), word: null };
  if (apart && CAPS_CODE.test(word) && !saysNothing(w)) return { unit: '', money: w, word: null, code: true };
  return null;
}

/**
 * The next word of a text that begins with spaces or dashes, cut at the next space or dash, without what closes it.
 * @returns {null | { text: string, gap: string, closed: boolean, pointed: boolean, reach: number }}
 *   closed: punctuation, a possessive or another figure ends it, so nothing after it is read on (AN ABBREVIATION'S
 *   POINT closes nothing: one point, then a word in small letters); pointed: what closes it is one point and nothing
 *   else, with no word in small letters after it (an abbreviation's point or a sentence's end: the code cannot tell);
 *   reach: the characters up to its end
 */
function wordAfter(text) {
  const gap = APART.exec(text)?.[0] ?? '';
  if (gap === '') return null;
  const raw = NEXT_WORD.exec(text.slice(gap.length))?.[0] ?? '';
  // a next word that opens a bracket or a quote is the start of something else ("5 (b) the yard")
  if (raw === '' || OPENS.test(raw)) return null;
  const digitAt = raw.search(/\d/u);
  if (digitAt !== -1) {
    // ANOTHER FIGURE STANDS IN THE NEXT WORD. A word of letters alone before it is that figure's own front ("Q3",
    // "FY27"), and so are its sign and its money sign ("+5", "US$5"). Anything else before it that holds a letter, a
    // percent or a money sign is read as THIS figure's next word, as it is written, and nothing after it is read on
    // ("3 bn/FY27", "19 percent/Q3", and the euro and its slash of a "50" before "/100 kg"). Signs alone are not
    const head = raw.slice(0, digitAt);
    if (!/[\p{L}%\p{Sc}]/u.test(head) || LETTERS.test(head) || PLAIN_FRONT.test(head)) return null;
    return { text: head, gap, closed: true, pointed: false, reach: gap.length + head.length };
  }
  // "U.S." keeps its points: they close nothing
  if (US_DOTTED.test(raw)) return { text: raw.slice(0, -1), gap, closed: false, pointed: false, reach: gap.length + raw.length };
  const close = CLOSES.exec(raw)?.[0] ?? '';
  const bare = raw.slice(0, raw.length - close.length);
  const word = bare.replace(POSSESSIVE, '');
  if (word === '') return null;
  const point = close === '.' && word === bare;
  // an abbreviation's point ("1.2 bn. euros", "5 mio. euros"): the reading goes on past it
  if (point && SMALL_NEXT.test(text.slice(gap.length + raw.length))) return { text: word, gap, closed: false, pointed: false, reach: gap.length + raw.length };
  return { text: word, gap, closed: close !== '' || word !== bare, pointed: point, reach: gap.length + word.length };
}

/**
 * ONE THING WRITTEN AFTER A FIGURE, apart from it: the next word, read as what it says.
 * @returns {null | { kind: 'unit'|'money'|'us'|'written'|'word'|'other', text, lower, gap, capital, closed, pointed, reach, unit?, money?, unitWord?, code? }}
 *   unit: a unit the code knows, in one word or two; money: money the code knows, in one word or two ("pounds
 *   sterling"), or a money code as written (code: true); us: "US" or "U.S.", which says something only before money;
 *   written: a word that is not all letters, as written, and so the two words of a unit or of money when the second
 *   is not all letters ("per cent/year", "pounds sterling/share": both words, as written); word: any other word, all
 *   letters; other: a word that ends as a contraction does ("doesn't"), which says nothing.
 *   null: no next word, or one that is another figure.
 */
function partAfter(text) {
  const one = wordAfter(text);
  if (one === null) return null;
  const lower = one.text.toLowerCase();
  const base = { ...one, lower, capital: /^\p{Lu}/u.test(one.text) };
  if (US_WORD.test(one.text)) return { ...base, kind: 'us' };
  if (PLAIN_WORD.test(one.text) && !one.closed) {
    const two = wordAfter(text.slice(one.reach));
    const second = two === null ? null : two.text.toLowerCase();
    const pair = second === null ? undefined : TWO_WORD_UNITS.find(([a, b]) => a === lower && b.test(second));
    const ends = two === null ? null : { closed: two.closed, pointed: two.pointed, reach: one.reach + two.reach };
    if (pair) return { ...base, ...ends, kind: 'unit', unit: pair[2], unitWord: null };
    const both = second === null ? undefined : TWO_WORD_MONEY.find(([a, b]) => a === lower && b.test(second));
    if (both) return { ...base, ...ends, kind: 'money', unit: '', money: both[2], unitWord: null };
    // the second word of such a pair with more written against it ("per cent/year", "basis points/quarter", "pounds
    // sterling/share"): the code does not know the whole, so both words are kept as they are written
    if (second !== null && !PLAIN_WORD.test(two.text)) {
      const head = LETTERS_FIRST.exec(second)[0];
      if (head !== '' && [...TWO_WORD_UNITS, ...TWO_WORD_MONEY].some(([a, b]) => a === lower && b.test(head))) {
        return { ...base, ...ends, kind: 'written', unit: `${lower} ${second}` };
      }
    }
  }
  const known = knownOf(one.text, true);
  if (known) return { ...base, kind: known.money === null ? 'unit' : 'money', unit: known.unit, money: known.money, unitWord: known.word, code: known.code === true };
  if (CONTRACTION.test(one.text)) return { ...base, kind: 'other' };
  if (!PLAIN_WORD.test(one.text)) return { ...base, kind: 'written', unit: lower };
  return { ...base, kind: 'word' };
}

/**
 * MONEY WRITTEN IN WORDS after a figure or after its size, read from a text that begins with spaces or dashes: the
 * money's own word, sign or code ("euros", "€", "CHF"), also with whose it is before it: "US" (the dollar, and its
 * cents), or one to three words that begin with a capital, as they are written ("Canadian dollars"). WHOSE IT IS
 * also makes money of that money's coin and of the pound ("Canadian cents", "British pence", "British pounds"), as
 * written. ONE WORD MAY STAND BEFORE ALL OF IT: "in" or "of", in small letters ("1.2 billion in euros").
 * A WORD THAT IS NOT ALL LETTERS, in the place of the money ("euros/year", "cents/pound"): the code does not know it,
 * so it is kept as it is written, with whose it is before it. After "in" or "of" it is kept, with that word, only
 * when it begins with money (beginsWithMoney); anything else there is not the figure's.
 * `afterUnit`: a unit is read already. There a short word with one capital says whose the money is ("5 billion Abu
 * Dhabi dirhams"); where none is read it is left to be the figure's own short word ("5 Mio Euro").
 * @returns {null | { money: string|null, unit: string, written: boolean, closed: boolean, pointed: boolean, reach: number, code?: boolean, letters?: string }}
 *   unit: the coin's name, or (written: true) all that was read, as written; else ''. closed, pointed: as wordAfter
 *   gives them for its last word. code: that last word is three capitals the code does not know; letters: that word,
 *   as it is written (with no word before it that says whose)
 */
function moneyPhraseAt(text, afterUnit = false) {
  const whose = [];
  let at = 0;
  let part = partAfter(text);
  let link = '';
  if (part !== null && part.kind === 'word' && !part.closed && LINK_WORDS.has(part.text)) {
    link = part.text;
    at += part.reach;
    part = partAfter(text.slice(at));
  }
  // a pound's own word after whose it is ends the words that say whose ("British Pounds" is no "british pounds" of
  // something else). A SHORT WORD THAT SAYS SOMETHING, written with one capital ("1.5 Mio Euro", "5 Mrd Euro"), is that
  // short word and says nothing of whose the money is, WHERE NO UNIT IS READ YET: there the reading keeps it as the
  // figure's short word and reads the money after it. All in capitals it may say whose ("50 HK dollars"). ONCE A UNIT
  // IS READ no short word is kept, so there it says whose the money is, as any word with a capital does ("5 billion
  // Abu Dhabi dirhams", "1.2 billion Sri Lankan rupees"): the money is not lost
  const shortWordOfTheFigure = (p) => !afterUnit && shortWordSays(p) && !ALL_CAPITALS.test(p.text);
  const saysWhose = (p) => p.kind === 'us'
    || (p.kind === 'word' && p.capital && !shortWordOfTheFigure(p) && !(whose.length > 0 && POUND_WORDS.has(p.lower)));
  while (part !== null && whose.length < 3 && !part.closed && saysWhose(part)) {
    whose.push(part);
    at += part.reach;
    part = partAfter(text.slice(at));
  }
  if (part === null) return null;
  const us = whose.length === 1 && whose[0].kind === 'us';
  const named = whose.map((p) => p.lower).join(' ');
  const found = { written: false, closed: part.closed, pointed: part.pointed, reach: at + part.reach };
  if (part.kind === 'money') {
    const money = whose.length === 0 || (us && part.money === '') ? part.money : `${named} ${part.money === '' ? '$' : part.money}`;
    return { ...found, money, unit: '', code: part.code === true, letters: part.text };
  }
  if (part.kind === 'written') {
    // after "in" or "of" only what begins with money is the figure's ("1.2 billion in euros/year"): "3 in A/B tests"
    // says nothing about the 3
    if (link !== '' && !beginsWithMoney(part.unit)) return null;
    return { ...found, written: true, money: null, unit: [link, named, part.unit].filter((w) => w !== '').join(' ') };
  }
  if (whose.length === 0) return null;
  // "50 US cents": cents of the dollar. "50 Canadian cents", "50 British pence": the coin of the money whose it is
  if (part.kind === 'unit' && COIN_UNITS.has(part.unit)) return { ...found, money: us ? '' : named, unit: part.unit };
  // "50 British pounds": the pound is money when it is said whose it is ("50 US pounds" is a weight)
  if (!us && part.kind === 'word' && POUND_WORDS.has(part.lower)) return { ...found, money: `${named} pound`, unit: '' };
  return null;
}

/**
 * What stands at a figure's end, read from the text after it, ONE THING AFTER ANOTHER, until the next thing says
 * nothing about the figure or something closes the reading. WHAT IS READ, BY WHAT WAS READ LAST:
 *   nothing yet, or only money   a unit the code knows; a short word that says something, as written ("5 kg", "1.2 EUR
 *   (NO UNIT IS READ YET)        mio"); a word that is not all letters, as written ("5 kg/day", "50 euros /year");
 *                                money in words (moneyPhraseAt): the first, or right after money a second one, held
 *                                as both, as written ("1.2 EUR MIO": three capitals are read as a money code);
 *                                and, with NOTHING AT ALL read yet, "of a", "of an" or "of one" and then a unit or
 *                                money the code knows ("0.5 of a percent", "0.5 of a euro");
 *   a size, or a unit kept as    its money in words (three capitals the code does not know are not read there when
 *   written                      money that is NO DOLLAR stands BEFORE the figure: a euro sign and "50 million FCF";
 *                                after a dollar sign they are read when they are on the list of money codes: "$5
 *                                billion HKD", not "$1.2 billion ARR"); a coin ("1.2 billion cents"); a word that is
 *                                not all letters, as written ("5 mio kg/day");
 *   money, a unit read before    a coin of it ("1.2 billion euro cents"); a second money the code knows ("50 billion
 *                                yen euros"); three capitals it does not know ONLY AFTER THE DOLLAR AND ONLY FROM THE
 *                                LIST OF MONEY CODES, where they say which dollar ("5 billion dollars HKD"; not "5
 *                                billion dollars ARR", nor "1.2 billion euros FCF"); a word that is not all letters,
 *                                as written ("1.2 billion euros /year", "1.2 billion euros p.a.");
 *   a coin                       one word of money the code knows, when none is read ("50 pence GBP"; three capitals
 *                                it does not know are not read there: "50 cents EPS"); a word that is not all
 *                                letters, as written ("50 euro cents /year");
 *   a share (a percent, points,  NOTHING: what follows a share is the thing measured ("10% EPS growth", "30x P/E").
 *   a multiple)
 * A SHORT WORD AFTER A UNIT IS NOT READ ("5 million kg" is read as "5 million"): there it is as often the thing
 * counted ("5 million EV sales") as a measure, and a longer word never is one. A CONTRACTION IS NEVER READ ("50 cents
 * doesn't").
 * AN ABBREVIATION'S POINT after a size or after a next word kept as written, with no word in small letters after it
 * ("1.2 bn. EUR", "5 mio. Euros"): the code cannot tell it from a sentence's end, so the ONE thing read after it is
 * kept WITH ITS POINT (a euro is held as a point and the euro sign): the same only as a figure written the same way. A
 * dollar there adds nothing, whichever the point is. NOT SO after what is JOINED to the figure's end and is not
 * letters alone ("5bn+. CHF"): nothing is read past that point (a stated limit).
 * `moneyAhead`: the money read BEFORE the figure: null for none, '' for the dollar.
 * @returns {{ unit: string, money: string|null, words: string[], taken: number, read: number }}
 *   unit: its unit's name, or what is joined to it or follows it as written, each thing read after another with a
 *   space between, or ''; money: null for none, '' for the dollar; words: the words that named a unit the code knows;
 *   taken: how many characters after the figure the reading took up to the last unit or money the code KNOWS (they are
 *   no words of their own); read: how many it took in all, with what it keeps as written (where the words that may
 *   join it to the next figure begin)
 */
function backOf(behind, moneyAhead = null) {
  const joined = JOINED.exec(behind)[0];
  const after = behind.slice(joined.length);
  // another figure follows in the same word with no dash between ("1/2", "3:1", "3x5"): what stands between is this one's, as written
  if (/^\d/.test(after)) return { ...NO_UNIT_AFTER, unit: joined.toLowerCase() || '#' };
  const closedBy = CLOSES.exec(joined)?.[0] ?? '';
  const run = joined.slice(0, joined.length - closedBy.length).replace(POSSESSIVE, '');
  // one point after what is joined to it: an abbreviation's when a word in small letters follows ("1.2bn. euros")
  const point = closedBy === '.' && run !== '' && run.length + 1 === joined.length;
  const small = point && SMALL_NEXT.test(after);
  const units = []; // what is read as its unit, in the order written: a name the code knows, or as it is written
  const words = []; // the words that named a unit the code knows
  // WHAT IS JOINED TO IT, IS NOT KNOWN AND IS NOT LETTERS ALONE ("5+", "5bn+"): the front of its unit, as it is written.
  // The reading goes on past it, and what is read after it is added to it: "10+ percent" is "+%" and no "10+"
  let front = '';
  let money = null;
  let taken = 0;
  let at = run.length + (small ? 1 : 0); // how far behind the figure the reading has come
  let open = closedBy === '' || small; // nothing has closed the reading yet
  let pointed = point && !small; // one point stands right here, and no word in small letters after it
  let last = 'none'; // what was read last: none | size | share | coin | written | money
  if (run !== '') {
    const known = knownOf(run, false);
    if (known) {
      money = known.money;
      if (known.unit !== '') units.push(known.unit);
      if (known.word !== null) words.push(known.word);
      taken = run.length;
      last = known.unit !== '' ? placeOf(known.unit) : 'money';
    }
    // letters alone that the code does not know are its unit, as written, and they END THE READING ("30th", "5G",
    // "5kg"): what follows an ordinal or a name is not the figure's ("its 3rd FDA nod", "5G RAN gear")
    else if (LETTERS.test(run)) return { ...NO_UNIT_AFTER, unit: run.toLowerCase(), read: run.length };
    else front = run.toLowerCase();
  }
  // "0.5 of a percent", "0.3 of one percentage point", "0.5 of a euro": past "of a", "of an" or "of one", right after a
  // figure with nothing joined to it, a unit or money the code knows is the figure's, and the reading goes on from it
  if (joined === '') {
    const skip = OF_ONE_AFTER.exec(behind)?.[0].length ?? 0;
    const part = skip > 0 ? partAfter(behind.slice(skip)) : null;
    if (part !== null && (part.kind === 'unit' || (part.kind === 'money' && !part.code))) at = skip;
  }
  for (;;) {
    // after a share nothing is read: what follows it is the thing measured
    if (last === 'share') break;
    let mark = '';
    if (!open) {
      if (!pointed || (last !== 'size' && last !== 'written')) break;
      mark = '.';
    }
    const here = behind.slice(at + mark.length);
    const hasUnit = units.length > 0;
    let got = null; // what this step reads: { unit, money, word, known, place, reach, closed, pointed }
    const phrase = last !== 'share' && last !== 'coin' && (money === null || last === 'money') ? moneyPhraseAt(here, hasUnit) : null;
    // THREE CAPITALS THE CODE DOES NOT KNOW, ONCE A UNIT IS READ, are no second money after money that is NO DOLLAR,
    // written after the figure or before it ("1.2 billion euros FCF", a euro sign and "50 million FCF"): there they
    // are what is measured, and so they are after a coin (measured: they are not read). AFTER THE DOLLAR they are read
    // when they are on the CLOSED LIST OF MONEY CODES: there they say WHICH dollar ("$5 billion HKD", "5 billion
    // dollars CAD"), and are kept as written. Off the list they are what is measured ("$1.2 billion ARR"). With no
    // money read, and where no unit is read yet, they are read whatever they are ("1.2 billion ARR", "1.2 EUR MIO")
    const soFar = money ?? moneyAhead;
    const measured = phrase !== null && phrase.code === true && hasUnit && soFar !== null && (soFar !== '' || !isMoneyCode(phrase.letters));
    if (phrase !== null && !measured) {
      got = phrase.written
        ? { ...phrase, money: null, word: null, known: false, place: 'written' }
        : { ...phrase, word: null, known: true, place: phrase.unit !== '' ? 'coin' : 'money' };
    } else {
      const part = partAfter(here);
      if (part === null) break;
      // a single letter after a dash, where no unit is read yet, is kept as written, with its hyphen ("10-K" is no ten
      // thousand); after a unit the dash is punctuation
      const single = part.text.length === 1 && HAS_DASH.test(part.gap);
      if (single && hasUnit) break;
      const where = { reach: part.reach, closed: part.closed, pointed: part.pointed === true };
      const written = (unit) => ({ ...where, unit, money: null, word: null, known: false, place: 'written' });
      if (part.kind === 'written') got = written(part.unit);
      else if (part.kind === 'unit') {
        if (single) got = written(`-${part.lower}`);
        else if (!hasUnit || (COIN_UNITS.has(part.unit) && (last === 'size' || last === 'written' || last === 'money'))) {
          got = { ...where, unit: part.unit, money: null, word: part.unitWord, known: true, place: placeOf(part.unit) };
        }
      } else if (part.kind === 'money') {
        if (last === 'coin' && money === null && !part.code) got = { ...where, unit: '', money: part.money, word: null, known: true, place: 'money' };
      } else if (part.kind === 'word' && !hasUnit && shortWordSays(part)) got = written(single ? `-${part.lower}` : part.lower);
      if (got === null) break;
    }
    // after a point that may be a sentence's end: kept with its point, and the reading ends
    const marked = (text) => (mark !== '' && text !== '' ? `${mark}${text}` : text);
    if (got.money !== null) money = moneyOfBoth(money, marked(got.money));
    if (got.unit !== '') units.push(marked(got.unit));
    at += mark.length + got.reach;
    if (mark !== '') break;
    if (got.word !== null) words.push(got.word);
    if (got.known) taken = at;
    last = got.place;
    open = !got.closed;
    pointed = got.pointed;
  }
  return { unit: `${front}${units.join(' ')}`, money, words, taken, read: at };
}

/** Is nothing written against a number, after it? A day's number and its year are a day only then. */
const bareBehind = (text) => {
  const back = backOf(text);
  return back.unit === '' && back.money === null;
};
/** Is nothing written against a number, before it? */
const bareAhead = (text) => {
  const front = frontOf(text);
  return front.before === '' && !front.negative && front.money === null;
};

/**
 * The figures of a text whose days are already taken out, in the order written, and the text with every NAMED unit
 * that was written against a figure blanked (so a size word that is a figure's size is not read again as a word of
 * its own).
 * A figure: { value (its sign in it), before (what is joined to its front, as written), unit (a name of UNIT_NAMES,
 * or what is joined to its end, as written, or ''), maybe (true when the unit is one it MAY share with the figure
 * after it), money ('' for none and for the dollar), year (written as a year) }.
 * @returns {{ figures: { value: number, before: string, unit: string, maybe: boolean, money: string, year: boolean }[], sizeWords: string[], rest: string }}
 */
function figuresIn(s) {
  const found = [];
  const sizeWords = [];
  let rest = s;
  for (const m of s.matchAll(DIGITS)) {
    const start = m.index;
    const end = start + m[0].length;
    const front = frontOf(s.slice(0, start));
    const back = backOf(s.slice(end), front.money);
    for (const word of back.words) if (NUMBER_WORDS.includes(word)) sizeWords.push(word);
    if (back.taken > 0) rest = rest.slice(0, end) + ' '.repeat(back.taken) + rest.slice(end + back.taken);
    found.push({
      start, end, digits: m[0], negative: front.negative, before: front.before, after: back.unit, maybe: false,
      money: moneyOfBoth(front.money, back.money), moneyAhead: front.money, moneyBehind: back.money, taken: back.taken, read: back.read,
    });
  }
  // what joins two figures that stand side by side ("10 to 12%"), or null: a range's dash or a joining word, read
  // from the end of ALL that was read against the first one, a unit kept as written with it ("1.2 mio and 1.5 mio
  // euros"). sure: it joins them as one range. range: the range is WRITTEN OUT as one, by a dash, by "between ... and"
  // or by "from ... to": only there is a first figure that could be a year an amount ("between 2000 and 2500 euros";
  // "15% in 2026 to 12%" is a year and a percent). between: it is "between ... and". The words BETWEEN and FROM are
  // looked for before the first figure's own front, its money code too ("between CHF 2000 and 2500 mio"). THE SECOND
  // FIGURE'S OWN FRONT may stand before it: its sign, its money sign, or a money code it read ("between EUR 1.2 and EUR
  // 1.5 billion"); three letters there that it did not read as its money are a word, and join nothing
  const joinOf = (a, b) => {
    const between = SHARES_BETWEEN.exec(s.slice(a.end + a.read, b.start));
    if (!between) return null;
    if (CODE_BEFORE_SECOND.test(between[3]) && b.moneyAhead === null) return null;
    const joiner = (between[2] ?? '').toLowerCase().replace(/^up\s+/u, '');
    const ahead = s.slice(0, a.start).replace(OWN_FRONT, '');
    const dash = between[1] !== undefined;
    const betweenAnd = joiner === 'and' && BETWEEN_BEFORE.test(ahead);
    const through = joiner === 'to' || joiner === 'through';
    return { sure: dash || through || betweenAnd, range: dash || betweenAnd || (through && FROM_BEFORE.test(ahead)), between: betweenAnd };
  };
  const valueOf = (f) => Number(f.digits.replace(/,/g, ''));
  // two sizes: money written once for two figures is the money of both, whatever size each has ("800 million to 1.2
  // billion euros")
  const oneUnitOrTwoSizes = (one, other) => one === other || (SIZE_UNITS.has(one) && SIZE_UNITS.has(other));
  // WHAT OF A KEPT UNIT A FIGURE MAY SHARE. A figure with money of its own, the dollar sign too, shares nothing of it
  // from the first piece that begins with money on: "$1 billion and 1.5 billion euros/year" is no "1 billion and 1.5
  // billion euros/year". What stands before that piece it may share: the 1.2 of "between" a euro sign, "1.2 and 1.5
  // billion euros/year" may be 1.2 billion
  const sharedOf = (a, unit) => {
    if (a.money === null) return unit;
    const pieces = unit.split(' ');
    const at = pieces.findIndex((piece) => beginsWithMoney(piece.replace(/^\./, '')));
    return (at === -1 ? pieces : pieces.slice(0, at)).join(' ');
  };
  // two figures that may share one unit: the first takes the second's ("10 to 12%"), from the last pair back. Where
  // that is not sure it is held as a unit it MAY have: the same only as one written in the same uncertain way.
  // MONEY THAT IS NO DOLLAR, written once after two such figures of one unit or of two sizes, is the money of both
  // ("1.2 billion to 1.5 billion euros"); where the joining is not sure, the first is held as unsure
  for (let i = found.length - 2; i >= 0; i -= 1) {
    const a = found[i];
    const b = found[i + 1];
    if (a.before || b.before) continue;
    const join = joinOf(a, b);
    // a first figure that could be a year shares nothing, but in a range that is written out as one
    const yearLike = YEAR_DIGITS.test(a.digits);
    if (!join || (yearLike && !join.range)) continue;
    // the smaller one stands first, as a range is written
    const rising = !a.negative && !b.negative && valueOf(a) < valueOf(b);
    // what a first figure that could be a year takes, it MAY have: the code cannot tell the year from the amount. NOT
    // SO after "between", when the second is the larger one and could be no year: those are two amounts ("between
    // 2000 and 2500 euros")
    const sure = join.sure && (!yearLike || (join.between && rising && !YEAR_DIGITS.test(b.digits)));
    // a money amount is no share of anything: "$40 or 10%" are two things
    if (!a.after && SHARED_UNITS.has(b.after) && !(a.money !== null && (SHARE_UNITS.has(b.after) || b.after === 'X'))) {
      a.after = b.after;
      // SURE: a share of something; and every other unit two figures can share WHEN THE SMALLER ONE STANDS FIRST ("$1.2
      // to $1.5 billion", "between 40 and 50 cents"), but a coin after a figure with money of its own ("$1 to 50 cents")
      a.maybe = !(sure && !b.maybe && (SHARE_UNITS.has(b.after) || (rising && !(a.money !== null && COIN_UNITS.has(b.after)))));
    } else if (!a.after && b.after !== '' && !SHARED_UNITS.has(b.after)) {
      // a unit kept as it is written ("10 to 12 mio", "5 or 6 kg"): the code cannot tell what it says, so the first
      // one MAY share it, whatever joins the two
      const part = sharedOf(a, b.after);
      if (part !== '') {
        a.after = part;
        a.maybe = true;
      }
    } else if (a.after !== '' && a.moneyBehind === null && b.after.startsWith(`${a.after} `)) {
      // the second has the first one's unit AND MORE, kept as written ("1 billion and 1.5 billion euros/year"): the
      // first MAY share the rest
      const more = sharedOf(a, b.after.slice(a.after.length + 1));
      if (more !== '') {
        a.after = `${a.after} ${more}`;
        a.maybe = true;
      }
    }
    if (a.money === null && b.moneyBehind && oneUnitOrTwoSizes(a.after, b.after)) {
      a.money = b.money;
      if (!sure) a.maybe = true;
    }
  }
  // and money that is no dollar, written once before two such figures ("€1.2 to 1.5 billion"), from the first pair on
  for (let i = 0; i < found.length - 1; i += 1) {
    const a = found[i];
    const b = found[i + 1];
    if (a.before || b.before || b.money !== null || !a.moneyAhead || !oneUnitOrTwoSizes(a.after, b.after)) continue;
    const join = joinOf(a, b);
    // a second figure that could be a year takes no money, but in a range that is written out as one
    const yearLike = YEAR_DIGITS.test(b.digits);
    if (!join || (yearLike && !join.range)) continue;
    b.money = a.money;
    b.moneyAhead = a.moneyAhead;
    if (!join.sure || yearLike) b.maybe = true;
  }
  const figures = found
    .map((f) => ({
      value: Number(f.digits.replace(/,/g, '')) * (f.negative ? -1 : 1),
      before: f.before,
      unit: f.after,
      maybe: f.maybe,
      money: f.money ?? '',
      year: !f.before && !f.after && !f.negative && f.money === null && YEAR_DIGITS.test(f.digits),
    }))
    .filter((f) => Number.isFinite(f.value));
  return { figures, sizeWords, rest };
}

/**
 * The numbers in words of a text, or its runs of numerals that are no plain digit, EACH WITH WHAT IS WRITTEN AGAINST
 * IT, read the way a figure's is: its sign, what is joined to its front, its unit and its money. `words`: these are
 * numbers in words, and two more things are read after one: past an article, what the reading after a figure reads
 * ("half a percent", "half of one percent", "half a percent/year", "half a kg": a unit the code knows, money, a word
 * that is not all letters, a short word that says something; after "the" a short word alone is not read: "half the
 * oil"); and a part of a whole ("two thirds", "two-thirds"), with what it is a part of past an article ("two thirds
 * of a percent"), or any other word joined to it by a hyphen ("two-year"), which make it another number. A number in
 * words joined to it ("twenty-two") is a number of its own.
 * @returns {{ token: string, negative: boolean, before: string, unit: string, money: string }[]}  in the order written
 */
function marksIn(s, pattern, words) {
  // PAST AN ARTICLE, what is written is read AS IT IS AFTER A FIGURE: a unit the code knows, money, a word that is
  // not all letters ("half a percent/year") or a short word that says something ("half a kg"), as written. AFTER
  // "THE" WHAT BEGINS WITH A SHORT WORD IS NOT READ, alone or with more written against it: there it is as often the
  // thing counted ("half the oil", "half the oil & gas", "double the R&D spend") as a measure. null: no article, or
  // nothing read past it
  const pastArticle = (text) => {
    const article = ARTICLE_AFTER.exec(text);
    if (article === null) return null;
    const past = backOf(text.slice(article[0].length));
    if (past.money === null && (past.unit === '' || (article[1].toLowerCase() === 'the' && SHORT_WORD_FIRST.test(past.unit)))) return null;
    return past;
  };
  return [...s.matchAll(pattern)].map((m) => {
    const front = frontOf(s.slice(0, m.index));
    const behind = s.slice(m.index + m[0].length);
    let back = backOf(behind);
    const bare = () => back.unit === '' && back.money === null;
    if (words && bare()) back = pastArticle(behind) ?? back;
    if (words && bare()) {
      const next = wordAfter(behind);
      const w = next !== null && PLAIN_WORD.test(next.text) ? next.text.toLowerCase() : null;
      if (w !== null && Object.hasOwn(PART_WORDS, w)) {
        // a part of a whole, and past an article what that part is a part of ("two thirds of a percent" is no "two thirds")
        const past = next.closed ? null : pastArticle(behind.slice(next.reach));
        back = past === null ? { ...back, unit: PART_WORDS[w] } : { ...past, unit: `${PART_WORDS[w]} ${past.unit}`.trim() };
      } else if (w !== null && JOINS.test(next.gap) && !NUMBER_WORDS.includes(w)) back = { ...back, unit: `-${w}` };
    }
    return { token: m[0].toLowerCase(), negative: front.negative, before: front.before, unit: back.unit, money: moneyOfBoth(front.money, back.money) ?? '' };
  });
}

/**
 * What a text holds.
 * @returns {{
 *   figures: { value, before, unit, maybe, money, year }[],     in the order written, a repeat kept (see figuresIn)
 *   days: { year: number|null, month: number, day: number }[],  in the order written
 *   months: number[],     every month named with a capital, a day's month among them
 *   words: string[],      its numbers in words, in small letters, each once: a figure's size word among them
 *   freeWords: string[],  its numbers in words that are no figure's size, in the order written, a repeat kept
 *   wordFigures: { token, negative, before, unit, money }[],   the same words, each with what is written against it
 *   weekdays: string[],   its days of the week, in small letters, a repeat kept
 *   glyphs: string[],     its numerals that are no plain digit, a repeat kept
 *   glyphFigures: { token, negative, before, unit, money }[],  each run of them, with what is written against it
 * }}
 */
export function numbersIn(text) {
  const s = textOf(text);
  const days = [];
  const dayMonths = [];
  const keep = (day, monthName = null) => {
    if (!isMonth(day.month) || !isDayOfMonth(day.day)) return false;
    days.push(day);
    if (monthName !== null) dayMonths.push(day.month);
    return true;
  };
  // A day is read as a day; its numbers are not figures of their own. A DAY'S NUMBER AND ITS YEAR HAVE NOTHING WRITTEN
  // AGAINST THEM: whatever the reading of a figure would take as a unit or as money ("June 30 m", "June 30 kg",
  // "CHF 30 June") makes them figures, not a day. A year with something against it is left to be read as a figure,
  // and the day stands without it.
  const dayAt = ({ whole, part, name, d, y, offset, str, ahead }) => {
    const withYear = y !== undefined && bareBehind(str.slice(offset + whole.length));
    if (!withYear && !bareBehind(str.slice(offset + part.length))) return whole;
    if (ahead && !bareAhead(str.slice(0, offset))) return whole;
    if (!keep({ year: withYear ? Number(y) : null, month: MONTH_OF.get(name), day: Number(d) }, name)) return whole;
    return withYear ? ' ' : ` ${whole.slice(part.length)}`;
  };
  const noDays = s
    .replace(ISO_DAY, (whole, y, m, d) => (keep({ year: Number(y), month: Number(m), day: Number(d) }) ? ' ' : whole))
    .replace(MONTH_THEN_DAY, (whole, part, name, d, y, offset, str) => dayAt({ whole, part, name, d, y, offset, str, ahead: false }))
    .replace(DAY_THEN_MONTH, (whole, part, d, name, y, offset, str) => dayAt({ whole, part, name, d, y, offset, str, ahead: true }));
  const { figures, sizeWords, rest } = figuresIn(noDays);
  const freeWords = [...rest.matchAll(NUMBER_WORD)].map((m) => m[0].toLowerCase());
  return {
    figures,
    days,
    months: once([...[...rest.matchAll(MONTH)].map((m) => MONTH_OF.get(m[0])), ...dayMonths]),
    words: once([...freeWords, ...sizeWords]),
    freeWords,
    wordFigures: marksIn(rest, NUMBER_WORD, true),
    weekdays: [...rest.matchAll(WEEKDAY)].map((m) => m[1].toLowerCase()),
    glyphs: [...rest.matchAll(OTHER_NUMERAL)].map((m) => m[0]),
    glyphFigures: marksIn(rest, OTHER_NUMERALS, false),
  };
}

/** The same figure: the same value (its sign in it), the same front, the same unit, as sure or as unsure, and the same money. */
const sameFigure = (a, b) => a.value === b.value && a.before === b.before && a.unit === b.unit && a.maybe === b.maybe && a.money === b.money;
/** The same number in words, or the same numeral that is no plain digit: itself, and everything written against it. */
const sameMark = (a, b) => a.token === b.token && a.negative === b.negative && a.before === b.before && a.unit === b.unit && a.money === b.money;
const same = (a, b) => a === b;
/** Add to a list what it does not hold yet. */
function addNew(list, items, alike = same) {
  for (const item of items) if (!list.some((held) => alike(item, held))) list.push(item);
  return list;
}
/** The US dollar in words the reading keeps as they are written: "50 American dollars", "50 United States cents". */
const US_IN_WORDS = /(?:^|\s)(?:us|u\.s|american|united states)(?: \$)?$/u;
/**
 * WHAT IS JOINED TO A NUMBER'S FRONT, held there as it is written, PARTED: its money ('' for the US dollar or none), a code
 * of the list ("EUR7bn", "RMB500 million"; not "Top10", a short word) or a money sign past another mark ("~€7"); and what
 * NAMES the number ("Q3", "Top10"), which marks and an abbreviation with its point do not ("<7", "~7", "c.7").
 */
function partedFront(before) {
  const last = /(?:\p{L}{0,3}\p{Sc}|\p{L}+)$/u.exec(before)?.[0] ?? '';
  const isMoney = MONEY_SIGN.test(last) || (isMoneyCode(last.toUpperCase()) && !saysNothing(last));
  const besides = isMoney ? before.slice(0, -last.length) : before;
  return { money: isMoney && last !== 'usd' ? moneyOf(last) : '', name: besides.replace(/^\p{L}+\.|\p{Sm}/gu, '') };
}
/**
 * DOES WHAT IS READ AGAINST A NUMBER NAME ANOTHER MONEY THAN THE US DOLLAR, held as its money ("Hong Kong $7", "7 euros",
 * "$7 billion HKD"), joined to its front, or inside a unit kept as it is written ("euros/share", "BN chf/year"), or is it
 * pence? A money the number only MAY have counts too. THREE THINGS HELD AS MONEY DO NOT: three capitals that are on no
 * list of money codes, for they are what is measured ("$2.50 EPS" is an amount in US dollars); the US dollar in words; and
 * what stands past a point after the dollar, which is as often the next sentence ("$1.2bn. The yen fell").
 */
function namesOtherMoney({ before, unit, money }) {
  // A UNIT KEPT AS IT IS WRITTEN IS READ ONCE MORE, past "in" or "of", up to a money sign or to what is joined to its
  // words: "BN in euros/year" holds euros, "dollars/year" the dollar. In capitals, as a money code is written; but not
  // letters alone: "a $5 cup" is no Cuban peso
  const words = PLAIN_WORD.test(unit) ? '' : unit.toUpperCase().replace(/(?<!\S)(?:IN|OF) /u, '').split(/(?<=\p{Sc})|(?<=\p{L})[^\p{L}\p{Sc}\s]/u)[0];
  const [within] = figuresIn(`1 ${words}`).figures;
  const isOther = (one) => one !== '' && !US_IN_WORDS.test(one) && (!/(?:^|[\s.])\p{Ll}{3}$/u.test(one) || isMoneyCode(one.slice(-3).toUpperCase()));
  return partedFront(before).money !== '' || `${unit} ${within.unit}`.includes('PENCE') || [...within.money.split('|'), ...money.replace(/^\|\..*$/u, '').split('|')].some(isOther);
}
/**
 * WHAT A UNIT MEASURES, by its first word, past a plus or a money sign: the code's name for it where it knows one ("BN
 * euros/year", "billion/year" and "+BN" are billions), '' for the dollar's word or for none ("dollars/share", "/share"),
 * and any other word as it is written ("kg", "mio").
 */
function measureOf(unit) {
  const word = /^(?:\+|\p{L}{0,3}\p{Sc})?(%|\p{L}*)/u.exec(unit)[1].toLowerCase();
  if (Object.hasOwn(UNIT_NAMES, word)) return UNIT_NAMES[word];
  return Object.hasOwn(MONEY_WORDS, word) ? '' : word;
}
/**
 * Does what repeats the text write BARE, or as US dollars, a number the text gives ANOTHER MONEY (`ofText` and `item` are
 * of one value)? With the same name at its front, or none in both: "Q7" is no "€7". And with what the text measures, or
 * with nothing: "5 million" is no "5 billion euros" said again, nor is "50 kg" a "€50". Of a unit that is money's own words
 * ("canadian dollars/share") a bare "/share" is the same.
 */
function bareOfOtherMoney(ofText, item) {
  if (!namesOtherMoney(ofText) || namesOtherMoney(item) || partedFront(ofText.before).name !== partedFront(item.before).name) return false;
  const [theirs, its] = [measureOf(ofText.unit), measureOf(item.unit)];
  return item.unit === '' || its === theirs || (its === '' && !/[\p{Lu}%]/u.test(theirs));
}
/** Does it hold nothing the text's own reading of that number does not: the text's front, the text's unit or none, the text's money or none? */
const noFuller = (ofText, item) => item.before === ofText.before && (item.unit === '' || item.unit === ofText.unit) && (item.money === '' || item.money === ofText.money);
/**
 * What repeats a stored text (a test's figure field), added to what the text holds. `one`: are two items of one value,
 * whatever is written against it? An item held already, alike, is not added, NOR IS ONE THAT WRITES BARE A NUMBER THE TEXT
 * GIVES ANOTHER MONEY; one that says a number of the text again in another reading goes to `again`; any other is a number
 * the text does not hold, and goes to `held`.
 */
function addRepeats(held, again, ofText, items, alike, one) {
  for (const item of items) {
    const said = ofText.filter((t) => one(t, item));
    if (held.some((h) => alike(item, h)) || again.some((h) => alike(item, h)) || said.some((t) => bareOfOtherMoney(t, item))) continue;
    (said.some((t) => noFuller(t, item)) ? again : held).push(item);
  }
}
/**
 * The days a stored line holds, from every place that states one. One day of the month in two different years is two
 * days. A day stated with no year and the same day stated with one are one day, and it keeps the year.
 */
function storedDaysOf(stated) {
  const days = [];
  for (const d of stated) {
    const at = days.findIndex((h) => h.month === d.month && h.day === d.day && (h.year === d.year || h.year === null || d.year === null));
    if (at === -1) days.push({ ...d });
    else if (days[at].year === null) days[at] = { ...d };
  }
  return days;
}

/**
 * The numbers and days a stored line holds, for both rules.
 * @param {{ texts: string[], day?: string|null, percent?: number|null }} stored
 *   texts: the stored line's own words, the company's own name already taken out: FIRST the line's text (a figure or a
 *     word it writes twice is held twice), then what repeats it (a test's figure field: only what the text does not
 *     hold is added; a number of the text that the field says again in another reading goes to `figuresAgain` or
 *     `glyphsAgain`, which the refusal reads and the row's rule does not; one the text gives ANOTHER MONEY and the field
 *     writes bare goes nowhere)
 *   day: the stored test's own day, year-month-day (a date test's day; a price test's close day), or null
 *   percent: a price test's percent, or null
 */
export function storedHoldingsOf({ texts = [], day = null, percent = null } = {}) {
  const [first = numbersIn(''), ...others] = texts.map((t) => numbersIn(textOf(t)));
  const all = [first, ...others];
  const figures = [...first.figures];
  const figuresAgain = [];
  const wordFigures = [...first.wordFigures];
  const weekdays = [...first.weekdays];
  const glyphFigures = [...first.glyphFigures];
  const glyphsAgain = [];
  // A NUMBER OF THE TEXT SAID AGAIN by what repeats it, read another way (the text holds "19%" and the field "19"; the
  // text "between 2000 and 2500 euros" and the field "2000 euros"): that is ONE number. The refusal allows it in
  // either reading. THE ROW ASKS FOR IT ONCE, AS THE TEXT WRITES IT (the go: "Keeps each one" compares values; else
  // the text, said word for word, would not keep its own numbers). SAID AGAIN means the field's reading holds NOTHING
  // THE TEXT'S DOES NOT: no unit and no money of its own (it is the text's, or it is bare). A field that gives the
  // number another unit or another money ("1.2 billion" in the text, a euro amount in the field; "5%" and "$5
  // billion") holds something the text does not, and the row asks for it as before. What repeats the text adds to what
  // the row asks for only that, and a number the text does not hold at all
  // WHERE THE TEXT GIVES A NUMBER ANOTHER MONEY, WHAT REPEATS IT BARE IS LEFT OUT, for both rules (the exam owner's answer
  // of the evening of 28 Dec 2026: "the figure field's bare amount lets nothing through that the text's reading would
  // not"). The text holds "Hong Kong $7 billion" and the field "$7 billion", or "7 billion euros" and "7 billion": a plain
  // "$7 billion" and a plain "7 billion" are refused, as they are with the text alone. An amount the text gives as US
  // dollars, and one it does not give at all, are read as before. The refusal's own list of the words (`words`) keeps the
  // field's: "billion" may stand in a line that says the money
  const oneNumber = (ofText, item) => ofText.value === item.value;
  const oneWord = (ofText, item) => ofText.token === item.token && ofText.negative === item.negative;
  for (const h of others) {
    addRepeats(figures, figuresAgain, first.figures, h.figures, sameFigure, oneNumber);
    addRepeats(wordFigures, [], first.wordFigures, h.wordFigures, sameMark, oneWord);
    addNew(weekdays, h.weekdays);
    addRepeats(glyphFigures, glyphsAgain, first.glyphFigures, h.glyphFigures, sameMark, oneWord);
  }
  if (Number.isFinite(percent)) addNew(figures, [{ value: percent, before: '', unit: '%', maybe: false, money: '', year: false }], sameFigure);
  const own = dayOf(day);
  return {
    figures,
    figuresAgain,
    days: storedDaysOf([...all.flatMap((h) => h.days), ...(own ? [own] : [])]),
    months: once(all.flatMap((h) => h.months)),
    words: once(all.flatMap((h) => h.words)),
    wordFigures,
    weekdays,
    glyphFigures,
    glyphsAgain,
  };
}

/**
 * THE REFUSAL'S RULE: the first number or day of `line` that the stored line does not hold, or null.
 *   a figure passes when the stored line holds the same figure: its value, its sign and its unit (a stored "19%"
 *     answers a plain "19%" and "19 percent", and no bare "19"; a stored "Q3" answers no "3"); and a figure written
 *     as a year passes when it is the year of one of the stored line's days;
 *   a numeral that is no plain digit passes only when the stored line holds the same one with the same things written
 *     against it (a stored fraction sign answers no fraction sign with a percent after it);
 *   a day passes when the stored line holds that month and day (and that year, when the plain line writes one);
 *   a month passes when the stored line names it or one of its days is in it;
 *   a number in words, and a day of the week, pass when the stored line holds the same word. THE GO'S LETTER, and it
 *     asks for the word alone: a stored "two sheds" lets a plain "two percent" pass here. The row's rule does not.
 * @returns {null | { category: 'digit'|'day'|'month'|'written_out'|'weekday', what: string }}
 */
export function strayNumberOf(line, stored) {
  const wrote = numbersIn(line);
  const years = new Set(stored.days.map((d) => d.year).filter((y) => y !== null));
  const held = (f) => stored.figures.some((s) => sameFigure(s, f)) || stored.figuresAgain.some((s) => sameFigure(s, f)) || (f.year && years.has(f.value));
  const figure = wrote.figures.find((f) => !held(f));
  if (figure !== undefined) return { category: 'digit', what: String(figure.value) };
  const glyph = wrote.glyphFigures.find((g) => !stored.glyphFigures.some((s) => sameMark(s, g)) && !stored.glyphsAgain.some((s) => sameMark(s, g)));
  if (glyph !== undefined) return { category: 'digit', what: glyph.token };
  const day = wrote.days.find((d) => !stored.days.some((s) => s.month === d.month && s.day === d.day && (d.year === null || d.year === s.year)));
  if (day !== undefined) return { category: 'day', what: `${MONTH_NAMES[day.month - 1][0]} ${day.day}` };
  const months = new Set([...stored.months, ...stored.days.map((d) => d.month)]);
  const month = wrote.months.find((m) => !months.has(m));
  if (month !== undefined) return { category: 'month', what: MONTH_NAMES[month - 1][0] };
  const word = wrote.words.find((w) => !stored.words.includes(w));
  if (word !== undefined) return { category: 'written_out', what: word };
  const weekday = wrote.weekdays.find((w) => !stored.weekdays.includes(w));
  if (weekday !== undefined) return { category: 'weekday', what: weekday };
  return null;
}

/** Does `wrote` hold each of `stored`, ONE FOR ONE? Two of a kind in the stored line ask for two in the plain one. */
function oneForOne(wrote, stored, alike = same) {
  const left = [...wrote];
  for (const s of stored) {
    const at = left.findIndex((w) => alike(w, s));
    if (at === -1) return false;
    left.splice(at, 1);
  }
  return true;
}

/**
 * Does `wrote` hold each stored day, ONE FOR ONE, written as a day? A written day with the stored day's own year is
 * taken first; then one with no year stands for any year, and a stored day with no year is kept by any year.
 */
function keepsDays(wrote, stored) {
  const left = [...wrote];
  const take = (s, fits) => {
    const at = left.findIndex((w) => w.month === s.month && w.day === s.day && fits(w));
    if (at === -1) return false;
    left.splice(at, 1);
    return true;
  };
  const open = stored.filter((s) => !(s.year !== null && take(s, (w) => w.year === s.year)));
  return open.every((s) => take(s, (w) => w.year === null || s.year === null));
}

/**
 * THE ROW'S RULE: does `line` keep every number and every day of the stored test? True when the stored test holds none.
 *   every figure, ONE FOR ONE, by its value, its sign and its unit (two stored figures of one value ask for two; a
 *     stored "19%" is not kept by a bare "19", nor a stored "1.2bn" by "1.2", nor a stored "-5%" by "5%");
 *   every day, ONE FOR ONE, by its month and its day of the month, WRITTEN AS A DAY (a month here and a figure there
 *     are no day; one day of the month in two years asks for two). A day's year is not asked for: the same day written
 *     as a month and a day is the same day; a year that is written must be the stored one;
 *   every month it names;
 *   every number in words that is no figure's size and every other numeral, ONE FOR ONE, by the same word or sign
 *     WITH THE SAME THINGS WRITTEN AGAINST IT (a stored "two percent" is not kept by a bare "two");
 *   every day of the week, ONE FOR ONE, by the same word.
 */
export function keepsEach(line, stored) {
  const wrote = numbersIn(line);
  const months = new Set([...wrote.months, ...wrote.days.map((d) => d.month)]);
  return oneForOne(wrote.figures, stored.figures, sameFigure)
    && keepsDays(wrote.days, stored.days)
    && stored.months.every((m) => months.has(m))
    && oneForOne(wrote.wordFigures, stored.wordFigures, sameMark)
    && oneForOne(wrote.weekdays, stored.weekdays)
    && oneForOne(wrote.glyphFigures, stored.glyphFigures, sameMark);
}

/** Does a line hold a number or a day, of any kind? The held-out pass counts the plain lines that hold one. */
export function holdsANumber(line) {
  const h = numbersIn(line);
  return h.figures.length + h.days.length + h.months.length + h.words.length + h.weekdays.length + h.glyphs.length > 0;
}
