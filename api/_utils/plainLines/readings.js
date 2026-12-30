// api/_utils/plainLines/readings.js
//
// Plain plan ideas, words version 2: WHAT CODE READS IN A LINE BESIDE ITS NUMBERS (the build page of 29 Dec 2026,
// section 4). numbers.js reads figures, days, units and money, and nothing here changes how it does. These are readings
// by closed lists of words, each under the page's own letter. checks.js refuses by them; lines.js asks two of them about
// the stored text of a price test, and two about the row.
//
// A WORD IS READ WHERE IT STANDS, never only for being there: "by June" is a deadline, "the June recall" is a thing, and
// "found in June" tells its age. AND EACH RULE HAS ITS OWN SAFE SIDE when the words do not settle it, named below: the
// plain line is then refused, and the player sees today's exact line. Only (b) leaves its doubts to the model's own "none".
//
//   onlySaysWhenDue       (b) does a stored test only say that something is not expected, due, planned or scheduled before
//                         or until a time ("slated for 2028 at the earliest" says the same)? Then it names no event. IN
//                         DOUBT IT IS AN EVENT: a line that says a second thing, or whose time is not made of the time words
//                         listed here, is not caught. A deadline that passes ("has not approved it by June 30") and an
//                         expectation that changes ("is no longer expected by June") are events.
//   speaksOfTheStock      (h) does the stored text of a price test speak of the stock, the shares or the close? IN DOUBT IT
//                         DOES NOT: it takes the stock by its name with a move or a level of its own ("the shares fall
//                         15%", "a 15% drop in the stock"), or a close that is a price. Goods in stock, a market share,
//                         a figure per share, a rival's shares, what is paid in shares and a plant that closes are none.
//   namesTwoEvents, dropsOneOfTwo
//                         (h and i) does a line join two things with "or", and does the clause drop one of them? IN DOUBT
//                         THEY ARE TWO: every "or" counts but those that only widen one figure ("20% or more", "at or
//                         below", "one or two", "in June or later") or say one thing ("whether or not", "sooner or
//                         later"). "Flat or lower" is one state, that the thing does not grow: a clause keeps it by saying
//                         just that, or with an "or" of its own. "Falls" and "stays flat" hold one half each.
//   losesItsDeadline      (j) the stored test says something has not happened by a time, or happens after it; the clause says
//                         it has not happened, or that things stand as they do, and gives no such time: it is true on the
//                         plan's first day. IN DOUBT A TIME IS A DEADLINE: beside a limit ("by June 30", "before the vote")
//                         a clause with a "not" has to keep the time, however the stored line says its event ("the agency
//                         rejects the hull by June 30"). The time is asked for as exactly as the stored line gives it: "by
//                         June" does not keep June 30. Where the "not" only measures ("sales do not grow in June", "does not
//                         grow its sales in June"), only a time it has not happened BY counts; so it does for a clause that
//                         may tell of a thing that happened ("shipments are late", "the yard is halted"), with the time of a
//                         "has not yet" and the stored test's own day. Where there is neither a limit nor such a day, what an
//                         event leads to is no "not" of its own ("fails its test in June, leaving the yard without work").
//   holdsUnitedStates, withoutUnitedStates, withoutInitialPoints
//                         (d) "U.S.", "US" and "United States" are one place; the points of a run of single capitals, each
//                         with its point, end no sentence.
//   withoutStretches, miscountsStretch
//                         (e) "three months" where the stored line speaks of one quarter, and "twelve months" where it
//                         speaks of one year, are no number of the plain line's own. THE STRETCH IS THE EVENT'S OWN, AND IN
//                         DOUBT THERE IS NONE: a year that a quarter is only measured against ("from a year earlier") lets
//                         "twelve months earlier" by and never "over twelve months"; "the annual boat show" is no year.
//                         Where the stored line COUNTS quarters or years ("two straight quarters", "another quarterly
//                         loss", "this quarter and next") or the reports that tell of them ("both reports"), neither
//                         passes, whatever numbers it holds. "Than in the three months before" and "than twelve months
//                         before" pass only where the stored line compares with the quarter or the year before, as a
//                         year's result that falls or rises does without saying so.
//   strayPartOf, keepsParts
//                         (f) a part of a whole in words ("a seventh", "one third", "a third fewer") is a number. A place
//                         in a row is none ("its third plant", "a third plant"). IN DOUBT IT IS A PART ("a third drop", "a
//                         third market value").
//   staleTimeOf           (g) words of time that are true only on the day they are written.
//
// WHAT THE EVENT WOULD MEAN IS NO PART OF IT. (b), (i) and (h)'s question about a second event read the stored test without a
// tail that says so: ", so the shortage lasts", ", which would hurt sales", ", showing that demand is weak", ", as its report
// states". It begins right after a comma and ends at the next comma or semicolon; for (h) and (i), which look for an "or", the end
// of its sentence ends it too. A second thing (", and orders fall") and a cause (", as retailers cut orders") are no such tail, and
// the line is read as it stands. The plain line is always read whole; (j) has a reading of its own for what an event leads to.
//
// EVERY LINE IS READ WITHOUT THE COMPANY'S OWN NAME: the caller takes it out first (numbers.js withoutNames), so a word
// of the name is no word of the line. Pure: reads its arguments.

import { MONTH_NAMES, NUMBER_WORDS, OWN_NAME_WORD, WEEKDAY_NAMES } from './numbers.js';

const textOf = (v) => (typeof v === 'string' ? v : '');
const START = '(?<![\\p{L}\\p{N}])';
const END = '(?![\\p{L}\\p{N}])';
/** One pattern for whole words, given as alternatives. */
const words = (alternatives, flags = 'u') => new RegExp(`${START}(?:${alternatives})${END}`, flags);
const COUNT_WORDS = NUMBER_WORDS.filter((w) => w !== 'half' && w !== 'twice' && w !== 'double' && w !== 'triple').join('|');
const MONTHS = MONTH_NAMES.flat().map((m) => m.toLowerCase());
const SEASONS = 'spring|summer|autumn|fall|winter';

// ── (d) one place, three spellings ───────────────────────────────────────────

/** What stands in a text where the place stood: a plain word no rule refuses. */
const PLACE_WORD = 'thisplace';
const UNITED_STATES = 'U\\.S\\.|US|United\\s+States';
/** The place in a stored line. "US$5" and "5 billion US dollars" are money, and speak of no place. */
const PLACE_HELD = new RegExp(`(?<![\\p{L}\\p{N}.])(?:${UNITED_STATES})${END}(?!\\s*\\$|\\s+dollars?${END})`, 'u');
const PLACE_WRITTEN = new RegExp(`(?<![\\p{L}\\p{N}.])(?:${UNITED_STATES})${END}`, 'gu');

/**
 * Does a stored line name the United States, in one of the three spellings? As written: "us" is no place. `company` is the
 * plan's own: where its name holds the place ("US Foods Holding Corp."), a part of that name ("US Foods") names none.
 */
export function holdsUnitedStates(text, company) {
  const named = new RegExp(PLACE_HELD, 'u').test(company?.whole ?? '');
  return [...textOf(text).matchAll(new RegExp(PLACE_HELD, 'gu'))].some((m) => {
    const next = /^\s+([\p{L}\p{N}]+)/u.exec(m.input.slice(m.index + m[0].length));
    return !(named && next !== null && company.words.has(next[1].toLowerCase()));
  });
}
/** A line with each of the three spellings taken out. */
export const withoutUnitedStates = (text) => textOf(text).replace(PLACE_WRITTEN, PLACE_WORD);
/** A line in which a run of single capitals, each with its point ("U.S."), stands without its points. */
export const withoutInitialPoints = (text) => textOf(text).replace(/(?<![\p{L}\p{N}.])(?:\p{Lu}\.){2,}(?![\p{L}\p{N}])/gu, (run) => run.replaceAll('.', ''));

/** A line's wording alone: small letters, plain apostrophes and hyphens, one space between words. */
const wordingOf = (text) => withoutInitialPoints(text).replace(/[\u2018\u2019]/g, '\'').replace(/[\u2010\u2011]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
/** The same with a joining hyphen read as a space: "full-year" is "full year". */
const openWordingOf = (text) => wordingOf(text).replace(/-/g, ' ').replace(/ +/g, ' ');

// ── the tail that says what an event would mean (b, h and i) ─────────────────

/** What an event leads to: ", forcing it to wait", ", so no boats ship". */
const LEADS_TO = 'which|so(?! far)|thus|forcing|leading|leaving|causing|sending|pushing|prompting|making|meaning|keeping|putting|bringing|allowing|driving|costing|cutting|ending';
/** The report that says so: ", as its report states", ", as its third-quarter report shows", ", as Quillon's next report says". */
const AS_ITS_REPORT_STATES = `as (?:its|the|their|[^ ,;]+'s?) (?:[^ ,;]+ ){0,2}report (?:states|says|shows|reports)`;
/** How the tail begins, from its comma on. "So-called" and "cutting-edge" are words of their own. */
const TAIL_BEGINS = `, ?(?:${LEADS_TO}|showing|${AS_ITS_REPORT_STATES})(?![\\p{L}\\p{N}-])`;
/** (b): it runs to the next comma or semicolon. A point inside it ends nothing ("so the St. Louis yard stays shut"). */
const ITS_TAIL = new RegExp(`${TAIL_BEGINS}[^,;]*`, 'gu');
/** (h, i): the end of a sentence ends it too: "Or it closes its Iowa plant", in a sentence of its own, is a second event. The point in "$1.2 billion" ends none. */
const TAIL_IN_ITS_SENTENCE = new RegExp(`${TAIL_BEGINS}(?:(?![.!?\u2026](?!\\d))[^,;])*`, 'gu');

// ── (b) a line that only says when something is due ──────────────────────────

/** "Set" only with a "to" after it ("set to open"): a price that "is not set before June" is an event. */
const DUE = 'expected|due|planned|scheduled|anticipated|slated|set(?= to )';
const BY_WHEN = '(?:before|until|till|(?:any )?(?:earlier|sooner) than)';
const NOT_DUE = new RegExp(`^(?<what>.+?) (?:(?:is|are|was|were)(?: not|n't)|(?:has|have)(?: not|n't) been)(?: yet| currently)? (?:${DUE})(?<todo> to .+?)? ${BY_WHEN} (?<when>.+)$`, 'u');
const NONE_DUE = new RegExp(`^(?:no|none|nothing)(?<what> .+?)? (?:is|are|was|were)(?: yet| currently)? (?:${DUE})(?<todo> to .+?)? ${BY_WHEN} (?<when>.+)$`, 'u');
const DUE_NO_SOONER = new RegExp(`^(?<what>.+?) (?:is|are|was|were) (?:${DUE})(?<todo> to .+?)? (?:no (?:earlier|sooner) than|not (?:before|until|till)) (?<when>.+)$`, 'u');
/** The same said by its earliest time. "Only expected to sell 40 boats in 2028" is about the boats, so "only" stands with no "to". */
const AT_THE_EARLIEST = new RegExp(`^(?<what>.+?) (?:is|are|was|were)(?: only| currently)? (?:${DUE})(?<todo> to .+?)?(?: (?:for|in|on|by|at|from|around|about|during))? (?<when>.+?) at the (?:very )?earliest$`, 'u');
const DUE_ONLY_IN = new RegExp(`^(?<what>.+?) (?:is|are|was|were) (?:only (?:${DUE})|(?:${DUE}) only)(?<todo>) (?:for|in|on|at|from|after|around|about|during) (?<when>.+)$`, 'u');
/** A word or a mark that may carry a second thing said: someone says it, something else happens, a reason is given. */
const SAYS_MORE = /[,;:!?]|\.(?!\d)|(?<![\p{L}\p{N}])(?:and|or|but|that|which|who|if|when|while|because|as|so|after|since|says?|said|announces|announced|confirms|confirmed|warns|warned|tells|told|admits|admitted|reveals|revealed)(?![\p{L}\p{N}])/u;
const TIME_WORDS = new Set([
  'the', 'a', 'an', 'at', 'of', 'in', 'on', 'or', 'its', 'one', 'least', 'earliest', 'end', 'start', 'beginning', 'middle', 'close', 'early', 'late', 'later',
  'mid', 'about', 'around', 'some', 'time', 'sometime', 'next', 'this', 'following', 'coming', 'year', 'years', 'month', 'months', 'week', 'weeks', 'day',
  'days', 'half', 'quarter', 'quarters', 'fiscal', 'calendar', 'first', 'second', 'third', 'fourth', 'final', 'last', 'season', 'holiday', 'holidays',
  'christmas', 'new', 'report', 'results', 'after', 's', ...SEASONS.split('|'), ...MONTHS, ...WEEKDAY_NAMES, ...NUMBER_WORDS,
]);
const isTimeWord = (w) => TIME_WORDS.has(w) || /^\d/.test(w) || /^(?:q[1-4]|h[12]|fy)\d*$/.test(w);

/** Does this stored test only say that something is not expected, due, planned or scheduled before or until a time? */
export function onlySaysWhenDue(text) {
  const line = wordingOf(text).replace(ITS_TAIL, '').replace(/[.!]+$/, '');
  const said = NOT_DUE.exec(line) ?? NONE_DUE.exec(line) ?? DUE_NO_SOONER.exec(line) ?? AT_THE_EARLIEST.exec(line) ?? DUE_ONLY_IN.exec(line);
  if (said === null) return false;
  const { what, todo, when } = said.groups;
  if (SAYS_MORE.test(`${what ?? ''} ${todo ?? ''}`)) return false;
  return when.split(/[\s,/'-]+/).filter(Boolean).every(isTimeWord);
}

// ── words that carry a line on (h, i, j and e) ───────────────────────────────

/** Joining and helping words: what follows them is no more of the thing before them. */
const JOINS_ON = [
  'in|on|at|by|for|from|to|of|off|with|without|within|until|till|before|after|since|during|through|throughout|over|under|above|below|into|near|despite|against|between|among|versus|than|as|like|except|per|via|beyond',
  'amid|given|outside|inside|across|around|behind|alongside|unlike|including|excluding|due|owing|thanks|rather|regardless',
  'and|or|but|nor|so|yet|if|unless|when|while|where|because|although|though|that|which|who|whose|whether|once',
  'the|a|an|its|it|they|their|them|he|she|his|her|this|these|those|there|here|another|any|some|each|every|all|both|either|neither|none|no|nobody|nothing|not|never', OWN_NAME_WORD,
  'is|are|was|were|be|been|has|have|had|do|does|did|will|would|can|could|should|might|must|cannot',
  'still|again|also|only|just|even|later|earlier|ago|prior|alone|too|instead|soon|already|now|then|however|meanwhile|away',
].join('|');
/** ... and what the thing beside it does: verbs of change, and the plain ones a test is made of. */
const CHANGES = 'falls?|fell|drops?|dropped|declines?|declined|sinks?|sank|slips?|slipped|slides?|slid|shrinks?|shrank|slumps?|slumped|dips?|dipped|tumbles?|tumbled|plunges?|plunged|slows?|slowed|halves|halved|crash(?:es)?|crashed|weakens?|weakened|softens?|softened|'
  + 'eases?|eased|narrows?|narrowed|contracts?|contracted|decreases?|decreased|grows?|grew|rises?|rose|climbs?|climbed|jumps?|jumped|gains?|gained|improves?|improved|expands?|expanded|increases?|increased|doubles?|doubled|triples?|surges?|surged|soars?|recovers?|'
  + 'rebounds?|stalls?|stalled|stagnates?|flattens?|miss(?:es|ed)?|lags?|lagged|trails?|trailed|beats?|tops?|topped|exceeds?|disappoints?|collapses?|collapsed|vanish(?:es)?|dry|dries|suffers?|'
  + 'widens?|widened|deepens?|deepened|mounts?|mounted|worsens?|worsened|swells?|swelled|balloons?|ballooned|(?:piles?|piled|builds?|built|picks?|picked) up|erodes?|eroded|compress(?:es|ed)?|tightens?|tightened|thins?|thinned|evaporates?|moderates?|'
  + 'accelerates?|accelerated|deteriorates?|deteriorated|cools?|cooled|fades?|faded|dwindles?|dwindled|plateaus?';
const OTHER_VERBS = 'pass|passes|passed|ends?|ended|closes?|closed|comes?|came|goes|go|went|arrives?|arrived|begins?|began|starts?|started|opens?|expires?|expired|lapses?|lapsed|runs?|ran|turns?|turned|brings?|brought|sees?|saw|finds?|found|leaves?|shows?|showed|'
  + 'fails?|failed|stops?|stopped|stays?|stayed|remains?|remained|sells?|sold|makes?|made|earns?|earned|takes?|took|gets?|got|holds?|held|reach(?:es)?|reached|hits?|lands?|totals?|averages?|loses?|lost|needs?|wins?|won';
const GOES_ON_WITH = `${JOINS_ON}|${CHANGES}|${OTHER_VERBS}`;
/** What a company grows or does not: a measure, never a thing it decides ("does not raise its dividend"). */
const GROWN_THINGS = 'sales|revenues?|turnover|profits?|earnings|income|margins?|orders?|order book|bookings?|deliveries|shipments?|output|production|volumes?|traffic|cash flow|users|customers|clients|buyers|subscribers|members|visitors|visits|passengers|guests|trips|rides|downloads|accounts|'
  + 'exports|backlog|occupancy|(?:market )?share|demand|usage';
/** An adverb of how. "Supply" and "family" are none, nor are "weekly" and "costly" before a thing. */
const HOW = '(?!(?:family|supply|assembly|italy|july|reply|ally|rally|only|early|fly|monopoly|anomaly|daily|weekly|monthly|quarterly|yearly|hourly|costly|friendly|likely|elderly)(?![\\p{L}\\p{N}]))[\\p{L}]+ly';
/** How a result is measured: "fall from the quarter before, net of returns". */
const MEASURED_SO = 'overall|combined|organically|intraday|net of';
/**
 * Words that begin a circumstance of what was said, and never a thing of its own: "20% or more next quarter", "15% or lower amid weak demand", "flat
 * or lower because buyers wait". Where a line goes on with anything else, it may say a second thing.
 */
const A_TIME_OR_A_REASON = `(?:next|last|this) (?:year|quarter|month|week|half|season|time|holiday|${SEASONS})|a (?:year|quarter|month|week|day|share)|yoy|y/y|qoq|q/q|(?:year|quarter|month) (?:over|on) (?:year|quarter|month)|so far|again|${MEASURED_SO}`
  + '|during|amid|after|before|since|until|till|once|when|while|because|despite|even|without|given|due to|owing to|thanks to|instead of|rather than|excluding|including|heading|following';
/** ... with those that may tell of a place or a kind of buyer too. */
const WHEN_OR_WHY = `${A_TIME_OR_A_REASON}|over|within|through|throughout|across|among|outside|unlike|per`;

// ── (h) does a price test's text speak of the stock? ─────────────────────────

/** Whose goods or whose shares they are, when they are not the company's own. */
const OF_OTHERS = '(?:dealer|retailer|store|shop|warehouse|yard|showroom|distributor|supplier|customer|buyer|channel|rival|competitor|peer|partner)(?:\'s|s\'|s)?';
/** Words that hold "stock", "share" or "close" and speak of something else. They are taken out before the text is read. */
const NOT_THE_STOCK = new RegExp([
  // a part of a market, and a figure for one share
  `${START}(?:market|wallet) shares?${END}`, `${START}per share${END}`, `${START}shares? of (?:the |its |their )?(?:[\\p{L}]+ )?(?:market|business|sales|spending)${END}`,
  // to share something
  `${START}shares? (?:its|their|a|an|the|with|in (?:a|an|any|another))${END}`,
  // what others hold, and goods kept to sell: "its stock of boats", "stock levels", "stock-outs"
  `${START}${OF_OTHERS} (?:stocks?|shares|share prices?)${END}`,
  `${START}stocks? (?:of(?! ${OWN_NAME_WORD})|levels?|outs?|rooms?|piles?|piling|builds? up|(?:on|in|at) hand|in trade|in-trade|clearance|control|turnover|keeping|(?:that )?(?:it|they|the company) (?:holds?|has|have|keeps?|carr(?:y|ies)|owns?))${END}`,
  // what is paid in shares or done with them, and what the company itself sells or buys back: none is a move of the price
  `${START}(?:stock|share) (?:dividends?|splits?|options?|awards?|grants?|plans?|buy ?backs?|repurchases?|offerings?|sales?|issues?|issuance|units?|counts?|swaps?|class(?:es)?|schemes?|placings?)${END}`,
  `${START}shares? outstanding${END}`, `${START}(?:number|count|sales?|issue|gift|block|half|part|some|most|all|percent|%) of (?:(?:the|its|their|own|company|${OWN_NAME_WORD}(?:'s)?) )*(?:shares|stock)${END}`, `${START}(?:new|more|fresh|extra|additional|treasury|restricted|preferred) (?:shares|stock)${END}`,
  `${START}(?:${OWN_NAME_WORD}|the company|it|management|the board) (?:sells?|sold|issues?|issued|offers?|offered|buys?|bought|repurchases?|repurchased|splits?|retires?|trims?|trimmed|cuts?|reduces?|reduced|clears?|cleared|runs? down|builds? up|works? off|holds?|held|carries|carried|keeps?|kept)(?: back)?(?: (?:its|their|the|own|any|some|fewer|more|less|excess|extra|unsold|too|much))* (?:shares|stock)${END}`,
  // where all stocks are traded
  `${START}stock (?:markets?|exchanges?|index|indexes|lists?)${END}`,
  // the closing of a place, and the end of something
  `${START}the close of (?!trading|business|the day|day|the session|the market)`, `${START}to a close${END}`,
].join('|'), 'gu');
/** What may follow "close" when it is a price: the line's end, a mark, or one of these. Before any other word it is "a close rival" or "close its plant". */
const AFTER_A_CLOSE = '(?=$|[^\\p{L}\\p{N} ]| (?:on|of|in|by|for|and|or|from|after|before|at|below|above|within|when|as|is|was|falls|drops|sinks|comes|slides)(?![\\p{L}\\p{N}]))';
const THE_CLOSE = new RegExp([
  // "the close", "its latest close", "its Dec 9 close": a name for a price, never the verb
  `(?:${START}(?:the|its|their|a|latest|last|recent|prior|previous|from|that|this)|\\d|'s) close${AFTER_A_CLOSE}`,
  `${START}closing (?:price|level|value|high|low)${END}`,
  // the verb, of a price alone: "closes at $34 or lower", "closes 15% or more below". "Closes 2 lower docks" is a place that shuts
  `${START}clos(?:es|e|ed|ing) (?:(?:at|or|least|more|less|than|about|over|some) )*(?:(?:\\$\\d[\\d.,]*|\\d[\\d.,]*(?:%| percent)) (?:or (?:more |less )?)?)?`
  + `(?:(?:below|under|above)(?![\\p{L}\\p{N}-])|(?:lower|higher)(?=$|[^\\p{L}\\p{N} -]| (?:than|by|on|at|from|for|in|after|before|within|again|and|or)${END}))`,
].join('|'), 'u');
/** The stock by its name. "Stock" after any other word is goods: "too much stock", "aging stock". */
const A_STOCK = `(?:(?:^|(?:${START}(?:the|its|their|this|that|company|${OWN_NAME_WORD})|'s) )(?:(?:common|ordinary|listed|own) )?stock|${START}shares|${START}(?:share|stock) prices?)${END}`;
/** What a price does, or the level it is at. */
const A_MOVE = `(?:${START}(?:moves?|moved|swings?|goes|went|ends|ended|finish(?:es|ed)|doubles|halves|falls?|fell|falling|fallen|drops?|dropped|dropping|declines?|declined|slides?|slid|sinks?|sank|slips?|slipped|loses?|lost|tumbles?|plunges?|crash(?:es)?|dives?|slumps?|retreats?|weakens?|lags?|underperforms?|trades?|trading|`
  + `clos(?:es?|ed|ing)|hits?|reach(?:es)?|breaks?|gains?|rises?|climbs?|jumps?|rall(?:y|ies)|below|under|above|beneath|down|lower|off|worth|percent)${END}|%|\\$ ?\\d)`;
/** From the stock to its move. After a joining word the move is the stock's only where the line goes on with the stock: "and it drops", "and closes lower", never "and boat orders fall". */
const STILL_THE_STOCK = `(?:(?!;|${START}(?:and|but|or|while|as|when|because|since|after|before|if|that|which) (?!(?:it|they|then|also|still|even|stays?|remains?|has|have|is|are)${END}|(?:the|its|their) (?:stock|shares?|price)${END}|(?:[\\p{L}]+ly )?${A_MOVE}))[^;])*?`;
/** "The stock, despite a strong year, ends 15% lower": what stands between two commas right after the stock says nothing of its move. */
const AN_ASIDE = new RegExp(`(${A_STOCK}), [^,;]+,`, 'gu');
/** The stock and its move, in either order: "the stock falls 15%", "investors sell the stock and it drops", "a 15% fall in the shares". */
const THE_STOCK_MOVES = new RegExp(`${A_STOCK}${STILL_THE_STOCK}${A_MOVE}`
  + `|${START}(?:falls?|drops?|declines?|slides?|slips?|dips?|loss|losses|tumbles?|plunges?|crash|slumps?|retreat|sell ?off|gains?|rises?|jumps?|rally|moves?|off|below|under)(?: [^ ;]+){0,5}? (?:in|of|for|on|off) (?:(?:(?:the|its|their|[\\p{L}]+'s) )?(?:shares|(?:share|stock) prices?)|(?:the|its|their|this|company|${OWN_NAME_WORD}|[\\p{L}]+'s) (?:(?:common|ordinary|listed|own) )?stock)${END}`, 'u');

/** Does the stored text of a price test speak of the stock, the shares or the close? "Stock-outs" is read as two words; "lower-tier" stays one. */
export function speaksOfTheStock(text) {
  const line = wordingOf(text).replace(/(?<![\p{L}\p{N}])(stocks?|shares?)-(?=\p{L})/gu, '$1 ').replace(NOT_THE_STOCK, ' ; ').replace(AN_ASIDE, '$1');
  return THE_CLOSE.test(line) || THE_STOCK_MOVES.test(line);
}

// ── (h and i) two things joined by "or" ──────────────────────────────────────

const OR = words('or', 'gu');
/** What a line says right before an "or" that only widens a figure: the figure itself, or the figure and what it counts. */
const A_PART_IN_WORDS = 'half|halves|thirds?|quarters?|fourths?|fifths?|sixths?|sevenths?|eighths?|ninths?|tenths?';
const FIGURE_RIGHT_BEFORE = new RegExp(`(?:\\d[\\p{L}%+]{0,3}|${START}(?:one|${COUNT_WORDS}|${A_PART_IN_WORDS}|hundred|thousand|million|billion|trillion|percent|per cent|points?|dollars?|cents?|${MONTHS.join('|')}))$`, 'u');
const FIGURE_NEAR_BEFORE = new RegExp(`(?:\\d|${START}(?:one|${COUNT_WORDS}))\\S*(?: \\S+){0,3}$`, 'u');
/** The second of two figures, each kind of it with what the first one looks like: "6% or 7%", "5 or 6%", "one or two", "June or July". "20% or two yards shut" is a second event. */
const A_COUNT = `(?:one|${COUNT_WORDS}|\\d[\\d.,]*)`;
const SECOND_FIGURE = Object.freeze([
  [new RegExp(`(?:\\d%?|${START}(?:${A_COUNT}|percent|per cent|points?))$`, 'u'), new RegExp(`^${A_COUNT}(?:%| percent| per cent| points?)`, 'u')],
  [/\p{Sc}\d[\d.,]*(?: (?:million|billion|trillion))?$/u, /^\p{Sc}?\d/u],
  [new RegExp(`${START}(?:${MONTHS.join('|')}|q[1-4])$`, 'u'), new RegExp(`^(?:${MONTHS.join('|')}|q[1-4])${END}`, 'u')],
  [new RegExp(`${START}(?:a|an|one|${COUNT_WORDS}) (?:${A_PART_IN_WORDS})$`, 'u'), new RegExp(`^(?:(?:a|an|one|${COUNT_WORDS}) (?:${A_PART_IN_WORDS})|half)${END}`, 'u')],
]);
const COUNT_BEFORE = new RegExp(`${START}(${A_COUNT})$`, 'u');
const COUNT_AFTER = new RegExp(`^(${A_COUNT})${END}`, 'u');
/** The list of number words begins at two and goes up. */
const valueOf = (count) => (/^\d/.test(count) ? Number(count.replace(/,/g, '')) : count === 'one' ? 1 : NUMBER_WORDS.indexOf(count) + 2);
/** "One or two", "40 or 50": counts that go up. "Fewer than 40 or two yards shut" goes down, and is a second event. */
function countsUp(before, after) {
  const [first, second] = [COUNT_BEFORE.exec(before), COUNT_AFTER.exec(after)];
  return first !== null && second !== null && valueOf(first[1]) < valueOf(second[1]);
}
/** "10% or more". "10% or more than 5 boats are returned" is a second event. */
const MORE_OR_LESS = /^(?:more|less|fewer)(?![\p{L}\p{N}]| than(?![\p{L}\p{N}]))/u;
const ANY_COMPARED = /^(?:more|less|fewer|lower|higher|greater|better|worse|larger|smaller|bigger|longer|shorter|later|earlier|sooner|deeper|steeper|further|above|below|beneath|under|over|beyond)(?![\p{L}\p{N}])(?<rest>.*)$/u;
/** What may follow such a word when it stands alone: the line's end, a mark, or a word that begins no thing of its own ("or more than 5 shops close" is one). */
const ALONE_FROM_HERE = `(?:$|\\s*[,.;:]| (?:${WHEN_OR_WHY}|${HOW}|from|in|by|for|at|on|of|to|as|if|and|with|against|compared|versus|vs|below|above|under|past|beyond|into|until|till|near|next to|behind|ahead|relative|running|straight|starting|beginning|but|or|although|though|where|which|that)${END})`;
const STANDS_ALONE = new RegExp(`^${ALONE_FROM_HERE}`, 'u');
/** A date is widened by "later", never by "more": "in June or more boats are returned" is a second event. "By half" and "three quarters" are amounts. */
const A_DATE = `(?:${MONTHS.join('|')})(?: \\d{1,2})?(?:,? (?:19|20)\\d\\d)?|${WEEKDAY_NAMES.join('|')}|(?:${SEASONS}|q[1-4]|in|fiscal|by|for|of|during|until|before|after|since|through|half|quarter|year|early|late|mid|end) (?:19|20)\\d\\d|q[1-4]|(?:the|this|next|last|coming|first|second|third|fourth|final|holiday|fiscal|${MONTHS.join('|')}|${SEASONS}) (?:quarter|half)`;
const TIME_RIGHT_BEFORE = new RegExp(`${START}(?:${A_DATE})$`, 'u');
const OF_THEM = /^(?:more|less|fewer) of(?![\p{L}\p{N}])/u;
/** Pairs that say one thing: [what stands before the "or", what stands after it]. */
const ONE_THING = Object.freeze([
  // "in June or later", "on June 30 or later", "in 2028 or beyond"
  [new RegExp(`${START}(?:${A_DATE}|${SEASONS}|year|half|quarter|month|week|season|day|end|report|meeting)$`, 'u'), new RegExp(`^(?:later|earlier|sooner|beyond|thereafter)(?=$|[^\\p{L}\\p{N} ]| (?:${WHEN_OR_WHY}|${HOW}|than|in|on|at|by|from|for|with|and|that|this|if|as)${END})`, 'u')],
  [/(?<![\p{L}\p{N}])(?:at|to|on|in|by|near|around)$/u, /^(?:below|above|before|after|under|over|near|past|around|beyond)(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])more$/u, /^less(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])one$/u, /^(?:both|all|several)(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])sooner$/u, /^later(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])whether(?![\p{L}\p{N}])/u, /^not(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])(?:all|any|some|part|most|whole)$/u, /^(?:all|some|part|most|in part)(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])(?:a|an|one|another) (?:day|week|month|year)$/u, new RegExp(`^(?:two|so|more)${ALONE_FROM_HERE}`, 'u')],
  [/./u, /^so(?![\p{L}\p{N}])/u],
]);

/** Does this "or" only widen one figure, and so name no second event? "15% or even more" does. */
function widensOneFigure(before, after, comma) {
  // "or more of its boats are returned" is an event behind a comma or a date
  if (comma && OF_THEM.test(after)) return false;
  if (ONE_THING.some(([ahead, behind]) => ahead.test(before) && behind.test(after))) return true;
  const compared = ANY_COMPARED.exec(after);
  const alone = compared !== null && STANDS_ALONE.test(compared.groups.rest) && !OF_THEM.test(after);
  const undated = before.replace(TIME_RIGHT_BEFORE, '').trimEnd();
  if (undated === before && FIGURE_RIGHT_BEFORE.test(before) && MORE_OR_LESS.test(after) && (alone || !comma)) return true;
  if (SECOND_FIGURE.some(([first, second]) => first.test(before) && second.test(after)) || countsUp(before, after)) return true;
  return alone && FIGURE_NEAR_BEFORE.test(undated);
}

// "FLAT OR LOWER" IS ONE STATE, as "15% or lower" is: the thing does not grow. Only these forms of it; whatever else an "or" joins is two
// things. Where the line speaks of growth itself, "flat or lower growth" is a slower rate: there only "zero or negative" is the state.
const DOES_NOT_GROW = '(?:(?:(?:do|does|did|will) not|(?:do|does|did|wo)n\'t|no longer|fails? to) (?:grow|rise|increase|improve|climb)|stops? (?:growing|rising|increasing|improving|climbing))';
const A_LITTLE = '(?:(?:even|just|only|slightly|somewhat|modestly|marginally|moderately|a little|a bit|a touch|well|much|far|sharply|steeply) )?';
const THEN_IS = `(?:(?:they|it|even|is|are|be|stays?|remains?|turns?|goes|go) )*${A_LITTLE}`;
/** The time a state is measured over, or against: "from a year before", "in its next report". */
const OF_A_TIME = `(?:from|versus|vs|against|on|compared (?:with|to)) (?:(?:a|the|its|last|one|same) )*(?:year|quarter|month|period|half|prior|previous)${END}`
  + `|(?:in|for|over|during|at|by) (?:(?:the|its|next|this|that|a|end of|first|second|third|fourth|fiscal|full|half|quarterly|annual|${MONTHS.join('|')}) )*(?:quarter|year|half|month|period|season|report|results|q[1-4]|${MONTHS.join('|')}|(?:19|20)\\d\\d)${END}`;
/** "As costs rise", "as the strike goes on". "As fast", "as expected" and "as a share of sales" measure. */
const AS_IT_HAPPENS = ` as (?:(?:the|its) (?:[\\p{L}]+ )?[\\p{L}]+ (?:${CHANGES}|${OTHER_VERBS})${END}|(?!(?:${HOW}|much|many|fast|quick|far|low|high|hard|well|strong|expected|planned|hoped|promised|forecast|before|it|if|a|an|the|its)${END})[\\p{L}']+ [\\p{L}\\d])`;
/** What a company may slip in beside its sales: "slips in market share" is no half of "sales stall". "Down on weak retention" and "lower in its test markets" are the same sales. */
const ANOTHER_MEASURE = `rankings?|ranks?|ratings?|polls?|lists?|tables?|standings|surveys?|charts?|eyes|scores?|traffic|margins?|share|satisfaction|popularity|quality|reliability|reputation|awareness|retention|reviews?|tests?|(?:brand|resale|book) value`;
/** "Down on weak quality" says why the sales are down; "slips on quality" says a thing more. */
const WHY_SO = 'weak|weaker|poor|poorer|bad|worse|low|lower|soft|softer|slow|slower|slowing|falling|sliding|slipping|shrinking|declining|weakening|thin|thinner|fewer|less|little|lost|reduced|high|higher|rising|strong|stronger|good|better|new|old|mixed|disappointing';
const measuredBy = (what, unless = JOINS_ON) => `(?! (?:(?:the|its|their|a|an) )?(?:(?!(?:${unless})${END})[\\p{L}']+ ){0,3}(?:${what})(?=$|[^\\p{L}\\p{N} ]| (?:${JOINS_ON}|${WHEN_OR_WHY}|${HOW}|past|relative|compared|starting|beginning|next to)${END}))`;
/**
 * What may follow the second half: the line's end, a mark, a time, or a circumstance of the state. "Falls short of its forecast", "falls from first
 * place", "slips in the rankings" and "drops its dividend" are things of their own; so is what stands after an adverb and is no time ("falls
 * sharply at its Ohio dealers").
 */
const HALF_ENDS = `(?=$|[^\\p{L}\\p{N} ]| (?:than|further|${WHEN_OR_WHY})${END}| (?:${OF_A_TIME})|${AS_IT_HAPPENS}`
  + `| (?:slightly|somewhat|modestly|marginally|sharply|steadily|steeply|a little|a bit)(?=$|[^\\p{L}\\p{N} ]| (?:${A_TIME_OR_A_REASON})${END}| (?:${OF_A_TIME})|${AS_IT_HAPPENS})`
  + `| (?:for|with)${END}| (?:on|at)${END}${measuredBy(ANOTHER_MEASURE, `${JOINS_ON}|${WHY_SO}`)}| in${END}${measuredBy(ANOTHER_MEASURE)}`
  + `| (?:to|by) (?:(?:about|around|at least|up to|more than|less than|nearly) )?\\p{Sc}?\\d)`;
/** The two halves of a state, either one first: how the line ends before the "or", and how it goes on after it. */
const halvesOf = (one, other, ending = '') => Object.freeze([[one, other], [other, one]].map(([a, b]) => [new RegExp(`${START}(?:${a})$`, 'u'), new RegExp(`^${THEN_IS}(?:${b})${ending}${HALF_ENDS}`, 'u')]));
const FLAT_OR_LOWER = halvesOf(`flat|unchanged|steady|level|stable|the same|${DOES_NOT_GROW}|stalls?|stagnates?`, 'lower|down|smaller|weaker|worse|falling|declining|shrinking|falls?|declines?|drops?|shrinks?|decreases?|slips?|slides?|dips?|weakens?|(?:starts?|begins?) (?:to )?(?:fall|decline|drop|shrink|falling|declining|dropping|shrinking)');
/** "Reports flat or lower sales": both halves stand before the thing they are said of. */
const FLAT_OR_LOWER_THING = [new RegExp(`${START}(?:reports?|reported|posts?|posted|shows?|showed|sees?|saw|has|have|had|expects?|forecasts?|predicts?|records?|delivers?|announces?|with|of|on|to|for)(?: [\\p{L}']+){0,2}? (?:flat|unchanged|steady|level|stable)$`, 'u'),
  new RegExp(`^${A_LITTLE}(?:lower|smaller|weaker|falling|declining|shrinking)(?: (?!(?:${GOES_ON_WITH})${END})[\\p{L}']+){1,3}${HALF_ENDS}`, 'u')];
const ZERO_OR_LESS = halvesOf('zero|nil|flat', 'negative|below zero|under zero', '(?: (?:[\\p{L}]+ )?growth)?');
const OF_GROWTH = words('growth');

/** Do the two sides of an "or" say one state between them: that the thing does not grow? */
const saysNoGrowth = (before, after) => (OF_GROWTH.test(`${before} ${after}`) ? ZERO_OR_LESS : [...FLAT_OR_LOWER, FLAT_OR_LOWER_THING]).some(([ahead, behind]) => ahead.test(before) && behind.test(after));

/** Each "or" of a line that joins two things: 'state' for "flat or lower", else 'event'. One that only widens a figure is left out. */
function joinsIn(text) {
  const line = openWordingOf(text);
  return [...line.matchAll(OR)].flatMap((m) => {
    const ahead = line.slice(0, m.index).trimEnd();
    const before = ahead.replace(/[\s,]+$/, '');
    const after = line.slice(m.index + 2).trimStart();
    // the state first: "its 2027 sales are flat or lower" holds a number that nothing widens
    if (saysNoGrowth(before, after)) return ['state'];
    return widensOneFigure(before, after.replace(/^(?:even|still|far|much) /u, ''), ahead.endsWith(',')) ? [] : ['event'];
  });
}

/** The same for a stored test's own event: an "or" in what it would mean joins nothing the test asks for. */
const joinsInItsEvent = (storedText) => joinsIn(wordingOf(storedText).replace(TAIL_IN_ITS_SENTENCE, ''));

/** Does this stored test join two events, or two things one event is about, with "or"? */
export const namesTwoEvents = (text) => joinsInItsEvent(text).includes('event');

/** What may follow "do not grow" when it says no more than that. "Do not grow as fast", "by 10%" and "at the same pace" tell of a slower growth. */
const NOT_GROWING_ENDS = `(?=$|[^\\p{L}\\p{N} ]| (?:at all|any more|than|and|in(?! line)|on|at(?! (?:(?:the|a|an|its|this|that) )?(?:[\\p{L}]+ )?(?:pace|speed|rate|clip)${END})|with(?= (?:no|fewer|less)${END})|for(?! long)|under the|${WHEN_OR_WHY})${END}| (?:${OF_A_TIME})|${AS_IT_HAPPENS})`;
/**
 * A clause that says no more than that the thing does not grow, and so holds both halves of "flat or lower". "Stays flat" and "falls" hold
 * one each, "does not grow faster" neither, and "gets no more orders" says that the orders stop.
 */
const HOLDS_BOTH_HALVES = new RegExp(`(?:${START}(?:${DOES_NOT_GROW}|no growth|(?:is|are|was|were) (?:not|no) (?:up|higher))|(?:is|are|was|were)n't (?:up|higher))(?: (?:(?:its|the|any|their) )?(?:[\\p{L}]+ )?(?:${GROWN_THINGS})(?! (?:as|any) (?:fast|quick|much)))?${NOT_GROWING_ENDS}`
  + `|${START}(?:sells?|earns?|makes?|takes? in|brings? in|ships?|carr(?:y|ies)|gets?|builds?) no more(?: [\\p{L}']+){0,5}? than${END}`
  + `|${START}(?:keeps? no|(?:do|does|did|will) not keep(?: any| a)?) (?:more|larger|bigger|higher|greater)(?! than)(?: [\\p{L}']+){0,5}?${NOT_GROWING_ENDS}`
  + `|(?:${START}(?:do|does|did|will) not|n't) (?:sell|earn|make|take in|bring in|ship|carry|get|build) (?:any )?more(?: [\\p{L}']+){0,3}?${NOT_GROWING_ENDS}`, 'u');

/** Does the stored test join two things with "or", and the clause keep only one of them? */
export function dropsOneOfTwo(clause, storedText) {
  const stored = joinsInItsEvent(storedText);
  if (stored.length === 0 || joinsIn(clause).length > 0) return false;
  return stored.includes('event') || !HOLDS_BOTH_HALVES.test(openWordingOf(clause));
}

// ── the times of a line, each marked by its kind (e and j) ───────────────────
//
// THE SAME WORD OF TIME SAYS SEVERAL THINGS: "by June" is a day something has not happened by, "the June recall" names a thing, "a fault
// found in June" tells its age, and "for June" is what a thing is for. So each time of a line is marked where it stands ("by ~month"), and
// the two rules below read what stands around a mark, never the word alone. They take their doubts opposite ways: a deadline rule that
// cannot tell takes the time for a deadline, and a stretch rule that cannot tell takes it for no stretch. Both then refuse.

/** The start of a word that is no mark. */
const FRESH = '(?<![\\p{L}\\p{N}~])';
const YEAR_NUMBER = '(?:19|20)\\d\\d';
const OF_A_KIND = '(?:(?:fiscal|calendar|financial|business|full) )*';
/** "Dec." has a point of its own; the one behind "June" ends a sentence. */
const A_MONTH = `(?:(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\\.|(?:${MONTHS.join('|')}))`;
const DAY_NUMBER = '(?:3[01]|[12]\\d|0?[1-9])(?:st|nd|rd|th)?';
const NO_FIGURE = '(?![,.]\\d| ?%| percent)';
const WHICH_QUARTER = `(?:first|second|third|fourth|final|opening|closing|${MONTHS.join('|')}|${SEASONS}|holiday)`;
const OF_ITS_YEAR = ` of (?:(?:the|its|their|this|next|last|that) )?(?:${OF_A_KIND}year(?: ${YEAR_NUMBER})?|(?:fiscal )?${YEAR_NUMBER}|fy ?\\d+)`;
const HOLIDAYS = 'christmas|easter|thanksgiving|halloween|ramadan|diwali|hanukkah|passover|golden week|black friday|cyber monday|(?:(?:lunar|chinese) )?new year(?:\'s)?(?: (?:day|eve))?|'
  + '(?:labou?r|memorial|independence|veterans|presidents|columbus|boxing|election|singles|prime|mother\'s|father\'s|valentine\'s) day|back to school(?: season)?|holidays?(?: season)?';
const A_SEASON = `(?:spring|summer|autumn|winter|${HOLIDAYS}|(?:(?!(?:the|this|next|last|a|an|its|each|every|of|in|by|per|one|for|until|before|during) )[\\p{L}]+ )?season)`;
const HOW_LONG = `(?:\\d+|one and a half|${COUNT_WORDS}|several|a few|few|many|a couple of|a dozen|some|multiple|recent)(?: (?:more|full|straight|consecutive|long|whole|trading|business|working))*`;
/** A quarter, a half or a season with a year's number of its own is dated. */
const dated = (kind) => (written) => `~${kind}${/(?:19|20)\d\d/.test(written) ? 'dated' : ''}`;
const MARKS = Object.freeze([
  [`${YEAR_NUMBER} (?:0[1-9]|1[0-2]) (?:0[1-9]|[12]\\d|3[01])|(?:0?[1-9]|1[0-2])/(?:3[01]|[12]\\d|0?[1-9])(?:/(?:\\d\\d)?\\d\\d)?(?! of${END})|(?:${A_MONTH} ${DAY_NUMBER}|${DAY_NUMBER} (?:of )?${A_MONTH})${END}${NO_FIGURE}(?:,? ${YEAR_NUMBER})?`, '~day'],
  // "a quarter" is a fourth part, unless a word beside it says it is a time
  [`(?<=${START}(?:in|for|during|within|after|over) (?:a|one|another) )quarter(?! of (?!(?:the |its )?${OF_A_KIND}year)| (?:points?|percent|miles?|hours?|inch|pounds?|tons?))`, '~quarter'],
  [`(?<=${START}(?:a|one|another) )quarter(?= (?:earlier|ago|before|later|prior))`, '~quarter'],
  [`(?<=${START}(?:reports?|reported|has|have|had|posts?|posted|sees?|saw|records?|ends?|suffers?) (?:a|one) )quarter(?= (?:with|without|in which|when|where))`, '~quarter'],
  [`(?<=${START}(?:a|one|another) )quarter`, '~part'],
  // the end of a time, and a half of one
  [`${OF_A_KIND}(?:year|quarter|month|week)(?:'s)? end(?: ${YEAR_NUMBER})?|mid year|year to date|year's (?:close|start|turn|opening)`, dated('end')],
  [`(?:(?:first|second|last|latest|next|this|coming) )?half${OF_ITS_YEAR}|(?:first|second) half(?! of )|h[12](?: ?${YEAR_NUMBER})?|half year(?:ly)?`, dated('half')],
  // a quarter by its number or its name
  [`(?:(?:fiscal|calendar) )?(?:q[1-4]|[1-4]q)(?:(?: of)?(?: (?:fiscal|calendar|fy))? ?(?:${YEAR_NUMBER}|\\d\\d)(?! ?%| percent))?`, dated('quarter')],
  [`(?:(?:(?:the|its) )?year's )?(?:(?:fiscal )?${YEAR_NUMBER}(?:'s)? )?${OF_A_KIND}(?:${WHICH_QUARTER} )?${OF_A_KIND}quarter(?:${OF_ITS_YEAR}|,? (?:fiscal )?${YEAR_NUMBER})?|last quarter${OF_ITS_YEAR}`, dated('quarter')],
  // how long
  [`${HOW_LONG} (?:years?|quarters?|months?|weeks?|days?|hours?|seasons?|decades?)|years|quarters|months|weeks|days|decades|seasons|(?:some|a long|any) time|a while|(?:a|one|an|another) (?:full |whole )?(?:month|week|day|hour|season|decade)`, '~length'],
  [`(?:fiscal|financial)(?: year)? ${YEAR_NUMBER}|${OF_A_KIND}year ${YEAR_NUMBER}|${YEAR_NUMBER} (?:fiscal|financial|calendar|business) year`, '~fiscaldated'], [`fy ?(?:${YEAR_NUMBER}|\\d\\d)`, '~fiscal'],
  ['quarterly', '~quarterly'], ['annual|annually|yearly', '~annual'], ['monthly|weekly|daily', '~often'],
  [`${A_SEASON}(?:(?: of)? ${YEAR_NUMBER})?`, dated('season')],
  [`(?<=${START}(?:by|before|until|till|the|this|next|last|early|late|mid|each|every|since|during|in) )fall(?:(?: of)? ${YEAR_NUMBER}|(?! (?:in|of|from|to|by|below|short|through|behind)${END}))`, dated('season')],
  ['(?:whole|entire|all(?: of)? (?:the|its|their|this|next|last)|(?:most|much) of (?:the|its|this|next|last)) (?:fiscal )?year', '~wholeyear'], [`${OF_A_KIND}year`, '~year'],
  [`${A_MONTH}(?:,? (?:of )?${YEAR_NUMBER})?`, '~month'],
  [`(?<![\\p{Sc}.,])${YEAR_NUMBER}${NO_FIGURE}`, '~dated'],
  [`(?:(?:first|second|third|fourth|last|final|opening|whole|full) )?(?:month|week)|${WEEKDAY_NAMES.join('|')}|tomorrow|tonight|midnight`, '~unit'],
].map(([alternatives, as]) => [new RegExp(`${FRESH}(?:${alternatives})${END}`, 'gu'), as]));
/** "The end of June" is a time as exact as June, and no whole month; "the last month of the quarter" is no quarter; "the rest of the year" is a length. */
const A_PART_OF_IT = new RegExp(`${FRESH}(?:(rest|remainder)|end|start|beginning|middle|close|turn|part|opening|half|bulk)(?:'s)? of (?:(?:the|its|their|this|next|last|that|each|every|a) )*~(\\w+)|~(?:unit|length|half) of (?:(?:the|its|their|this|next|last|that|each|every|a) )*~(\\w+)|~(\\w+)'s (?:end|close|start|middle|turn)${END}`, 'gu');
/** "Early in the quarter", "late in 2027": a part of it too. */
const EARLY_OR_LATE_IN_IT = new RegExp(`${FRESH}(?:early|late|later|midway|partway|halfway) (?:in|into|on in|through) (?:(?:the|its|their|this|next|last|that|new) )*~(\\w+)`, 'gu');
/** "For more than a year" is for a year, as far as the rules below ask. */
const MORE_THAN_A_LENGTH = /(?<![\p{L}\p{N}])(for|in|within|over) (?:(?:more|less|longer) than|at least|up to|(?:a )?little more than|well over|over|about|around|nearly|almost) (?=(?:(?:a|an|one) (?:full |whole )?)?~)/gu;
const partOf = (kind) => (kind === 'month' || kind.startsWith('season') ? `~${kind}` : `~end${kind.endsWith('dated') ? 'dated' : ''}`);
/** "The quarter that ends in June", "the year to June 30": one time. */
const UP_TO_A_DAY = /~(quarter|quarterdated|year|fiscal|half|halfdated),? (?:(?:that|which) )?(?:ends?|ended|ending|closes?|closed|closing|starts?|started|starting|begins?|began|beginning|to|through)(?: (?:in|on|with|at))?(?: (?:the|its|early|late|mid))* ~(?:day|month|season|end|dated)(?![\p{L}])/gu;
/** "Year over year" is a year earlier; "the worst quarter in years" is one quarter. */
const OVER_ITSELF = /~(quarter|year) (?:over|on|to|by) ~\1(?![\p{L}])/gu;
const ONE_OF_MANY = /~((?:quarter|year)(?:dated)?) in (?:(?:a|the|its|about|over|more than|at least|last|past) )*~length(?![\p{L}])/gu;
/** A month has its capital letter: "may" and "march" are verbs. */
const SMALL_MONTH = words('may|march|mar', 'gu');

/** A line's wording with each of its times marked by its kind. */
function markedTimesOf(text) {
  const line = openWordingOf(textOf(text).replace(/~/g, ' ').replace(SMALL_MONTH, 'x$&'));
  return MARKS.reduce((s, [pattern, as]) => s.replace(pattern, as), line)
    .replace(A_PART_OF_IT, (_whole, rest, a, b, c) => (rest ? '~length' : partOf(a ?? b ?? c)))
    .replace(EARLY_OR_LATE_IN_IT, (_whole, kind) => `in ${partOf(kind)}`).replace(MORE_THAN_A_LENGTH, '$1 ')
    .replace(UP_TO_A_DAY, '~$1').replace(OVER_ITSELF, 'a ~$1 earlier').replace(ONE_OF_MANY, '~$1');
}
/** Each mark of a marked line, with what stands before and behind it. */
const marksIn = (line) => [...line.matchAll(/~(\w+)/gu)].map((m) => ({ kind: m[1], before: line.slice(0, m.index), behind: line.slice(m.index + m[0].length) }));

/** A time that stands alone. Before any other word it describes a thing: "the June recall", "its 2027 loss". */
const ALONE = `(?:'s)?(?=$|[^\\p{L}\\p{N}~' ]| (?:${GOES_ON_WITH}|${WHEN_OR_WHY}|${HOW})${END})`;
const STANDS_ON_ITS_OWN = new RegExp(`^${ALONE}`, 'u');
/** Things that happen at a time ("the June 30 meeting", "the Black Friday sale"), and where a thing is told. */
const OCCASIONS = 'meetings?|hearings?|votes?|sessions?|dates?|auctions?|launch|launches|elections?|summits?|conferences?|conventions?|rulings?|decisions?|renewals?|shows?(?! (?:that|a|an|the|its|it|how|no|only|fewer|less|more|lower|higher|smaller|weaker|\\d))|fairs?|expos?|exhibitions?|events?|festivals?|parties|party|races?|regattas?|contests?|awards?|tours?|sale|push|drive|campaigns?|promotions?|openings?|rush|checks?(?: days?)?';
const REPORTS = 'reports?|results|updates?|filings?|calls?|statements?|numbers|figures';
/** What a stretch of time is a measure of, and what is forecast for one. */
const RESULTS = 'sales|revenues?|turnover|profits?|earnings|income|loss|losses|margins?|orders?|bookings?|deliveries|shipments?|output|production|volumes?|growth|demand|traffic|costs?|spending|cash(?: flow)?|dividends?|payouts?|fees|rents?|premiums?|claims|deposits|lending|usage|'
  + 'users|customers|clients|buyers|subscribers|members|visitors|visits|passengers|guests|trips|rides|flights|downloads|accounts|units|installations|exports|imports|hiring|backlog|receipts|occupancy|prices?';
const FORECASTS = 'forecasts?|guidance|outlook|targets?|goals?|estimates?|projections?|budgets?|plans?';
/** Words that may stand between a time and the word it hangs on: "by the end of its June", "at the agency's June". */
const BETWEEN_THEM = '(?: (?:the|its|their|this|that|next|coming|following|upcoming|current|a|an|any|each|every|early|late|mid|end|about|around|roughly|nearly|almost|very|own|latest|last|first|second|third|fourth|final|same|full|whole|all(?: of)?|one|single|[\\p{L}]+\'s))*';
/** "A year earlier", "the quarter before". "In the quarter before the merger" points nowhere back. */
const POINTS_BACK = new RegExp(`^ (?:(?:earlier|ago|previously)${END}|(?:before|prior)(?=$|[^\\p{L}\\p{N}~ ]| (?!(?:the|a|an|its|it|they|their|this|these|those|that|any|each|every|all|to|${OWN_NAME_WORD})${END})(?:${JOINS_ON}|${MEASURED_SO})${END}))`, 'u');

// ── (j) a deadline that loses its day ────────────────────────────────────────

const NOT_DONE = 'un(?:approved|sold|signed|opened|finished|built|paid|licensed|cleared|filled|named|resolved|settled|delivered|launched|decided|tested|repaired|renewed|awarded|claimed|completed|confirmed|funded|fixed|mended|answered|replaced|shipped|certified|registered|staffed)';
/** The words by which a line says that something has not happened. "The engine fails" says that something has. */
const NOT_HAPPENED = new RegExp(`${START}(?:not|never|no(?! longer)|none|neither|nor|nothing|nobody|without|cannot|(?:fails?|failed|failing|failure) to|unable|yet(?! again)|still|stays?|remains?|awaits?|waits?|(?:a)?waiting|lacks?|withh(?:olds?|olding|eld)(?: [^ ,;]+){0,3}? (?:approval|consent|clearance|permission)|pending|missing|${NOT_DONE})${END}|n't${END}`, 'iu');
/** "Has not", said of a time that is written in the stored test's own day alone. */
const HAS_NOT_YET = /(?<![\p{L}\p{N}])(?:(?:has|have|had) (?:still )?(?:not|no)|(?:has|have|had)n't|yet to|not yet|still not)(?![\p{L}\p{N}])/iu;
const STILL_SO = new RegExp(`${HAS_NOT_YET.source}|${START}(?:still|yet(?! again)|stays?|remains?|unable|awaits?|waits?|(?:a)?waiting|pending|${NOT_DONE})${END}`, 'iu');

/**
 * What a plain clause says of a thing as it stands already, with no "not": "the yard is shut", "the strike goes on". Asked of the clause alone,
 * where the stored line waits for a time: a stored "the yard is shut by June 30" is an event.
 */
const AS_IT_STANDS = new RegExp(`${START}(?:(?:is|are|sits?|stands?|lies?|goes)(?: (?:on|as|all|both|largely|mostly|partly|currently))* (?:closed|shut|idle|empty|vacant|incomplete|outstanding|stuck|blocked|stalled|hold|pause|in limbo|in doubt|in talks|in court|(?:under|in) review|(?:up )?for sale)|goes? on|going on|continues?|drags? on|lasts?|persists?|keeps? going)${END}`, 'u');
/** Words that may say it too, or tell of a thing that happened ("shipments are late"): they count only beside a limit ("by June 30"), a day of the stored test's own, or a "has not yet" with a time. */
const MAY_STAND_SO = new RegExp(`${START}(?:is|are|sits?|stands?|lies?|goes)(?: (?:on|as|all|both|largely|mostly|partly|currently|running))* (?:offline|down|dark|halted|paused|suspended|frozen|delayed|overdue|late|held (?:up|back)|withheld|put off|behind schedule|out of (?:service|action|order|use))${END}`, 'u');

// A thing that happens at a time is marked with it: D for a deadline, R for a report, O for an occasion ("at its ~Oday").
const A_NAME = `(?: (?!(?:${GOES_ON_WITH})${END})[\\p{L}']+){0,2}?`;
const DEADLINES = 'deadlines?|due dates?|cutoffs?(?: dates?)?|target dates?';
const NAMED_DEADLINE = new RegExp(`~(\\w+)(?:'s)?${A_NAME} (?:${DEADLINES})${END}|~(day|month|season|end|unit)(?:'s)? targets?${END}|${FRESH}(?:${DEADLINES})${END}(?: (?:of|on|is|was|set for|falls on) ~(\\w+))?`, 'gu');
const NAMED_BY_ITS_TIME = new RegExp(`(?:~(?!part|often|annual|quarterly|D)(\\w+)(?:'s)?|${FRESH}(?:next|coming|following|upcoming|first|second|third|fourth)|~(?:annual|quarterly|often))${A_NAME} (?:(${REPORTS})|(?:${OCCASIONS}))${END}`, 'gu');
const occasionsMarked = (line) => line.replace(NAMED_DEADLINE, (_whole, a, b, c) => `~D${a ?? b ?? c ?? 'unit'}`).replace(NAMED_BY_ITS_TIME, (_whole, kind, report) => `~${report ? 'R' : 'O'}${kind ?? 'unit'}`);

/** The words that make any time after them a limit: what comes before it has not happened by then. */
const AFTER_A_LIMIT = new RegExp(`${START}(?:by|before|until|till|through|within|as of|ahead of|prior to|(?:later|longer) than|no (?:sooner|earlier) than|in time for|come|past|beyond)(?: after)?${BETWEEN_THEM} $`, 'u');
/** The same before a thing that is no time ("before the vote", "until the strike ends", "by the time it opens"), and a meeting that is named by no time. */
const LIMIT_OF_ANOTHER_KIND = new RegExp(`${START}(?:until|till|ahead of|prior to|in time for|by the time|by (?:the )?(?:end|close|start)|by (?:(?:the|its|their|[\\p{L}]+'s) )?(?:next|coming|following)|(?<!(?:${START}(?:than|ever|as|were|was|did|year|one|day|month|week|quarter)|~\\w+) )before(?! (?:one off|taxe?s?|interest|items|special|exceptional|charges?|costs?)${END})) ?(?=[\\p{L}~])`
  + `|${START}(?:by|at) (?:the|its|their|[\\p{L}]+'s)(?: (?!(?:${JOINS_ON})${END})[\\p{L}']+){0,2} (?:meeting|hearing|vote|election|auction)${END}`
  + `|${START}by (?:then|(?:the|that|this|its|their|[\\p{L}]+'s)(?: (?!(?:${JOINS_ON})${END})[\\p{L}']+){0,2} (?:day|date|time))${END}|${START}(?:(?:on|in) time|on schedule|as (?:planned|promised|scheduled|agreed))${END}`, 'u');
/** What a time is measured against, or part of: no time something has not happened by. */
const NO_TIME_OF_ITS_OWN = new RegExp(`${START}(?:since|from|than(?: in| at| for| over)?|versus|vs|like|as|despite|of|(?:compared|due|owing|thanks|similar|equal|back) (?:to|with))${BETWEEN_THEM} $`, 'u');
const FOR_IT = new RegExp(`${START}for${BETWEEN_THEM} $`, 'u');
const FOR_ONE = new RegExp(`${START}for (?:a|an|one|another) $`, 'u');
const IN_IT = `(?:in|on|at|during|over)${BETWEEN_THEM} $`;
const PARTICIPLE = '(?:(?!un)[\\p{L}]{3,}ed|found|made|sold|built|won|lost|held|sent|paid|kept|bought|brought|born|begun|shown|seen|given|taken|known|written|chosen|broken|driven|drawn|set|cut|hit|struck|told|led|left|met)';
const HELPS = '(?:not|never|is|are|was|were|be|been|being|has|have|had|gets?|got|stays?|remains?|keeps?|kept|becomes?|still|yet|ever|also|only|just|as|[\\p{L}]+ly|[\\p{L}]+n\'t)';
/** "The fault found in June": the time of the fault. "No buyer found in June" says when none was. */
const FOUND_IN_IT = new RegExp(`(?<!${START}${HELPS}) ${PARTICIPLE} ${IN_IT}`, 'u');
const NONE_FOUND_IN_IT = new RegExp(`${START}no(?: [\\p{L}']+){1,3} ${PARTICIPLE} ${IN_IT}`, 'u');
/** The time stands in a phrase of its own: "in June", "after the June", "when the year". */
const IN_A_PHRASE = new RegExp(`${START}(?:in|on|at|during|over|after|through|throughout|across|when|once|as|while)${BETWEEN_THEM} $`, 'u');
/** The time dates the limit right before it: "by its next report, June 30", "before the vote on June 30". */
const DATES_THE_LIMIT = new RegExp(`(?:~D\\w+|${AFTER_A_LIMIT.source.slice(0, -1)}~\\w+|${LIMIT_OF_ANOTHER_KIND.source})[^,;]{0,40},? (?:(?:on|in|at|by|due) )?(?:the )?$`, 'u');
/** ... or in what the company does when it reports: "when it next reports". */
const WHEN_IT_REPORTS = new RegExp(`${START}(?:when|once|as|until)(?: [\\p{L}']+){0,4} $`, 'u');
/** ... or it only names a thing: "after the June recall", "in its fiscal 2027 forecast". */
const NAMES_A_THING = new RegExp(`^(?:'s)?(?: (?!(?:${JOINS_ON})${END})[\\p{L}']+){0,2}? (?:recalls?|models?|notes?|bonds?|debts?|loans?|leases?|deals?|levels?|pace|peak|highs?|lows?|cuts?|strikes?|fires?|storms?|floods?|outages?|breach(?:es)?|leaks?|records?|lineup|crop|harvest|lists?|${RESULTS}|${FORECASTS}|${CHANGES})${END}`, 'u');

const JOINS_ON_BUT_ITS = JOINS_ON.split('|').filter((w) => !/^(?:its|the|any|their)$/.test(w)).join('|');
/** A "not" that only measures: "do not grow", "does not sell more", "does not beat its forecast", "stays flat". Its time may be left out as any other's: nothing is waited for. */
const NEGATES = `(?:${START}(?:still|yet) )?(?:${START}(?:do|does|did|will|is|are|was|were|has|have) )?(?:${START}(?:not|never|cannot|(?:fails?|failed|unable) to)|n't)(?: (?:yet|even|ever|still|again|really|quite))?`;
const COMPARES = '(?:more|fewer|less|higher|lower|better|worse|bigger|larger|smaller|greater|faster|slower)';
const AN_AMOUNT = '(?:forecasts?|guidance|targets?|goals?|estimates?|outlook|expectations|levels?|pace|rates?|records?|highs?|totals?|\\p{Sc}?\\d[\\d.,]*)';
const AMOUNTS_OF = '(?:sell|earn|make|ship|produce|carry|serve|deliver|build|win|get|attract|book|report|post|show|see|have|add|spend|charge|pay|hire|take in|bring in)';
const ONLY_MEASURES = new RegExp([
  `${NEGATES} (?:grow|rise|increase|improve|climb|gain|fall|drop|decline|shrink|slip|decrease|recover|rebound|accelerate|slow|pick up|break even|grown|risen|increased|improved|climbed|gained|fallen|dropped|declined|shrunk|recovered|rebounded)`
  + `(?=$|[^\\p{L}\\p{N} ]| (?:in|by|from|than|at|over|for|during|as|and|or|but|this|next|last|any|faster|further|much|enough|above|below|to|on|under|with|against|compared|versus|vs|quarter|${WHEN_OR_WHY})${END}| ~)`,
  `${NEGATES} (?:add|gain|win|attract|draw|sign(?: up)?)(?: any)?(?: (?!(?:${JOINS_ON})${END})(?:~often|[\\p{L}']+)){0,3}? (?:users|customers|clients|buyers|subscribers|members|accounts|passengers|guests|visitors)${END}`,
  `${NEGATES} (?:grow|increase|improve|raise|lift|boost)(?: (?!(?:${JOINS_ON_BUT_ITS})${END})[\\p{L}']+){0,3}? (?:${GROWN_THINGS})(?! (?:yard|team|office|staff|line|program|programme|fees?|prices?|limits?|${FORECASTS})${END})${END}`,
  `${NEGATES} (?:beat|exceed|top|surpass|reach|meet|hit|match|achieve|attain|outpace|beaten|exceeded|topped|reached|met|matched)(?: [^ ]+){0,4}? ${AN_AMOUNT}${END}`,
  `${NEGATES} (?:make (?:a profit|money)|earn a profit|turn (?:a profit|positive|profitable)|return to (?:growth|profit)|(?:any |much )?${COMPARES}|(?:the |a )?(?:top|best|largest|biggest))${END}`,
  `${NEGATES} ${AMOUNTS_OF}(?: [^ ]+){0,3}? (?:(?:${COMPARES}|growth|gains?|rises?|increases?|improvement|profits?)${END}|\\p{Sc}?\\d)`,
  `(?:${START}(?:still|yet) )?${START}(?:sells?|earns?|makes?|ships?|produces?|carr(?:y|ies)|serves?|delivers?|builds?|wins?|gets?|attracts?|books?|reports?|posts?|shows?|sees?|has|have|adds?|spends?|charges?|pays?|hires?|takes? in|brings? in|is|are|was|were|be) no (?:${COMPARES}|growth|gains?|rise|increase|improvement|profits?|recovery|rebound)${END}`,
  `${START}(?:no|without)(?: (?:any|sales|real|further))* (?:growth|gains?|improvement|rebound|recovery)${END}`,
  `${START}(?:stays?|remains?|still)(?: [^ ]+){0,2}? (?:flat|unchanged|steady|level|stable|weak|weaker|low|lower|high|higher|below|above|under|the same|negative|down)${END}`,
].join('|'), 'gu');

/** Why a measure does not move, where no time stands in it: "do not grow as buyers wait". What it says has not happened is waited for by nobody. */
const A_CAUSE = new RegExp(`${START}(?:as|because|since|while|with|without)${END}(?:(?!~)[^,;])*$|(?:^|, )(?:as|because|since|while|with|without)${END}(?:(?!~)[^,;])*(?=,)`, 'gu');
/** What an event leads to is no part of it: "fails its test in June, leaving the yard without work" says nothing has not happened. With a time of its own it may be what the test waits for ("so it is not approved by June 30"), and stays. */
const WHAT_FOLLOWS = new RegExp(`, ?(?:${LEADS_TO})${END}[^,;~]*(?=[,;]|$)`, 'gu');
/** "Past 2027", "beyond June": limits like the others, but they say how long it goes on, so a clause that keeps a length ("for two weeks") may leave them out. */
const GOES_PAST = new RegExp(`${START}(?:past|beyond|through|(?:longer|later) than)${BETWEEN_THEM} $`, 'u');
/** "Stays shut for two weeks in June": the event is how long, and a clause that keeps that keeps its time. */
const FOR_HOW_LONG = new RegExp(`${START}for (?:(?:at least|more than|over|about|up to|another) )?((?:half )?(?:a|an|one|\\d+|${COUNT_WORDS})(?: (?:full|whole|straight))? (?:day|week|month|quarter|season|year)s?)${END}`, 'u');
const howLongOf = (text) => FOR_HOW_LONG.exec(openWordingOf(text))?.[1];
/** The same said without a "not": "opens after June 30", "delays its ferry until 2028", "misses its June 30 deadline". */
const HAPPENS_LATER = Object.freeze([
  new RegExp(`${START}after${BETWEEN_THEM} ~(day|month|(?:fiscal|quarter|half|end|season)?dated)${ALONE}`, 'u'),
  new RegExp(`${START}(?:(?:later|longer) than|past|beyond)${BETWEEN_THEM} ~(\\w+)${ALONE}`, 'u'),
  new RegExp(`${START}(?:delays?|delayed|postpones?|postponed|puts? off|push(?:es|ed)?|slips?|slipped|moves?|moved|reschedule[sd]?|holds? up|held up)(?: [^ ]+){0,8}? (?:to|into|(?:until|till)(?: after)?)${BETWEEN_THEM} ~(\\w+)${ALONE}`, 'u'),
  new RegExp(`${START}(?:delays?|delayed|postpones?|postponed|puts? off|slips?|slipped)(?: [^ ]+){0,8}? (?:by|for)(?: (?:at least|up to|more than|about|over))?${BETWEEN_THEM} ~(length)${END}`, 'u'),
  new RegExp(`${START}miss(?:es|ed)?${BETWEEN_THEM} ~(D\\w+|day)${ALONE}`, 'u'),
]);

/** How exactly a time is given: 'day', 'month', 'year' or 'words'. */
const exactly = (kind) => { const k = kind.replace(/^[DRO]/, ''); return k === 'day' || k === 'month' ? k : k.endsWith('dated') ? 'year' : 'words'; };
/** The times of a line that may be a deadline: a fourth part, "quarterly" and "annual" are none, nor is the age of a thing ("found in June"). */
const timesOf = (line) => marksIn(line).filter(({ kind, before }) => !/^(?:part|often|annual|quarterly)$/.test(kind) && (!FOUND_IN_IT.test(before) || NONE_FOUND_IN_IT.test(before)));
const isALimit = ({ kind, before, behind }) => kind.startsWith('D') || (AFTER_A_LIMIT.test(before) && !(/(?:^| )by(?: (?:the|its|their))? $/u.test(before) && NAMES_A_THING.test(behind)));

/** Is this a time the "not" of its line is about? Any time is, but for what is listed here. */
function isWhenNot({ kind, before, behind }, line) {
  if (/^[RO]?day$/.test(kind)) return true;
  if (NO_TIME_OF_ITS_OWN.test(before) || POINTS_BACK.test(behind)) return false;
  // "for 2028" is what a thing is for; "for two years" is how long it does not happen, and "for a year of service" is not
  if (FOR_IT.test(before)) return (/^(?:length|wholeyear)$/.test(kind) || FOR_ONE.test(before) || /^ (?:in a row|running)/.test(behind)) && !/^ of /.test(behind);
  const phrase = IN_A_PHRASE.test(before);
  if (/^[RO]/.test(kind)) return phrase || (kind.startsWith('R') && (STILL_SO.test(line) || WHEN_IT_REPORTS.test(before)));
  return phrase ? !NAMES_A_THING.test(behind) : STANDS_ON_ITS_OWN.test(behind);
}

const BY_EXACTNESS = ['day', 'month', 'year', 'words'];
/** A time as the clause has to keep it: how exactly it is given, and by which words. */
const asKept = ({ kind, behind }) => ({ exact: exactly(kind), said: `${kind} ${/^ ([\p{L}']+)/u.exec(behind)?.[1] ?? ''}` });
const mostExact = (times) => times.map(asKept).sort((a, b) => BY_EXACTNESS.indexOf(a.exact) - BY_EXACTNESS.indexOf(b.exact))[0];

// "FAILS IN JUNE TO OPEN" is "fails to open in June". A time, a place, a reason or an adverb may begin what stands between the two words; a thing of its own ("fails
// its audit", "fails inspection") may not. In doubt the "to" is that of "fails". It is not where a new sentence or an "and" stands between the two; nor, where no
// comma closes right before the "to", behind a comma or what it leads to ("fails in June, forcing it to wait") or a word that takes the "to" ("due to", "has to").
const MAY_STAND_FIRST = `(?:${[
  // how, and how often
  `again|once|twice|thrice|anew|afresh|yet again|time and|(?:\\d+|${COUNT_WORDS}|many|several) times|even|ever|still|so far|(?:early|late)(?! stage)|later|soon|first|outright|overall|altogether|together|alone|however|instead|both (?:times|in|at|on|by)|[\\p{L}]+ly`,
  // a time told without "in"
  `(?:this|every|each|one more|another|yet another) time|(?:a|the|its|their|yet another) (?:second|third|fourth|fifth|last|final|further) (?:(?:straight|consecutive|successive|full) )?(?:time|~\\w+)|(?:all|another|this|next|last|every|each) (?=~)|~\\w+ (?:after ~\\w+|in a row|running)`,
  // words that join a place, a reason or a condition
  'about|above|across|after|against|ahead of|alongside|amid|among|around|as|at|because|before|behind|below|between|beyond|by|contrary|despite|due|during|following|for|from|given|if|in|inside|like|near|no later than|on|outside|over|owing|past|prior to|regardless|since|thanks|through|throughout|till|under|unless|unlike|until|upon|via|when|whenever|where|which|while|with|within|without',
].join('|')})`;
const A_NEW_PART = `(?:\\. (?=\\p{L})| (?:and|but|so(?! far))${END}(?! (?:again${END}|once${END}|~)))`;
const LEADS_ON = `(?<!${START}(?:after|by|while|despite|before|since|for|of|without|in)) (?:who|${LEADS_TO})${END}`;
/** "Quillon has to wait", "only to be filed again", "regulators move to block it", "asks Quillon to try again"; not "its plans to open". */
const TAKES_A_TO = '(?:only|not|has|have|had|is|are|was|were|be|set|able|unable|ready|likely|free|due|owing|thanks|next|prior|close|back|according|how|whether|hard|harder|easy|easier|difficult|costly|willing|unwilling|reluctant|bound|sure|certain|slow|quick|enough|meant|led|got|made|[\\p{L}]+ed|needs?|wants?|plans?|moves?|try|tries|trying|asks?|begins?|starts?|decides?|refuses?|refusing|declines?|declining|agrees?|hopes?|hoping|vows?|waits?|leads?|intends?|expects?|aims?|seeks?|turns?|return|returns|goes|go|comes?|gets?|sells?|sold|sent|flown|given|shown|brought|taken|drawn|offers?|promises?|threatens?|continues?|switch|switches|struggles?|rush|rushes|pledges?|proposes?|chooses?|opts?|prepares?|seems?|appears?)';
const ITS_OWN_TO = `(?<!(?<!${START}(?:the|a|an|its|their|this|that|two|three|several|new|first|second|third|last|final|further|another|own|as|[\\p{L}]+'s)) ${TAKES_A_TO}|${START}(?:asks?|tells?|urges?|orders?|forces?|allows?|gets?|wants?(?! of${END})) [^ ]+(?: [^ ]+)?)`;
const FAILS_LATER_TO = new RegExp(`${START}(fails?|failed|failing)${END}(?=,? ${MAY_STAND_FIRST}${END})((?:(?!${A_NEW_PART}|${LEADS_ON})[^,;]){1,90}?${ITS_OWN_TO}|(?:(?!${A_NEW_PART})[^;]){1,90}?(?=,)),? to (?=\\p{L})(?!(?:date|the|a|an|its|their|it|them|another|others?|new|smaller|larger|bigger|cheaper|rivals?|buyers?|customers?|lenders?|record (?:levels?|highs?|lows?))${END})`, 'u');
/** The time by which the stored test says something has not happened, or null when it gives none. */
function deadlineOf({ text, day = null, saysNot = true, limitsOnly = false }) {
  const line = occasionsMarked(markedTimesOf(text)).replace(FAILS_LATER_TO, '$1 to$2, ');
  const times = timesOf(line);
  const limits = times.filter(isALimit);
  const limited = limits.length > 0 || LIMIT_OF_ANOTHER_KIND.test(line);
  // beside a limit a clause's "not" is enough, however the stored line says it: "rejects the hull by June 30" is "has not approved it by June 30", and
  // nothing here has to find the "not". Elsewhere the stored line has to say one: with a day of the test's own wherever it stands, else not in what its event leads to.
  if (!(saysNot && limited) && !NOT_HAPPENED.test(saysNot && day !== null ? line : line.replace(WHAT_FOLLOWS, ' '))) {
    const late = HAPPENS_LATER.map((way) => way.exec(line)).find((m) => m !== null);
    return late ? { exact: exactly(late[1]), said: '', limited: true } : null;
  }
  if (limited) {
    // its day may stand beside it: "by the next report, June 30", "before the vote on June 30"
    const dated = [...limits, ...times.filter((time) => exactly(time.kind) !== 'words' && DATES_THE_LIMIT.test(time.before) && isWhenNot(time, line))];
    return { ...(dated.length > 0 ? mostExact(dated) : { exact: 'words', said: '' }), limited: LIMIT_OF_ANOTHER_KIND.test(line) || limits.some(({ before }) => !GOES_PAST.test(before)) };
  }
  if (limitsOnly && day === null && !HAS_NOT_YET.test(line)) return null;
  // a "not" that only measures waits for nothing, and neither does what is given as its cause
  const rest = line.replace(ONLY_MEASURES, ' ');
  if (rest !== line && !NOT_HAPPENED.test(rest.replace(A_CAUSE, ' '))) return null;
  const when = times.filter((time) => isWhenNot(time, line));
  if (when.length > 0) return mostExact(when);
  // the time stands in the stored test's own day alone; without "has not", the clause has to say some time
  return day === null ? null : { exact: HAS_NOT_YET.test(line) ? 'day' : 'words', said: '' };
}

/** Does the clause say the time, as exactly as the stored test gives it? */
function saysTheTime(clause, { exact, said }) {
  const line = occasionsMarked(markedTimesOf(clause));
  const times = timesOf(line);
  if (exact === 'day') return times.some(({ kind }) => exactly(kind) === 'day');
  if (exact === 'month') return times.some(({ kind }) => /^(?:day|month)$/.test(exactly(kind)));
  if (exact === 'year') return times.some(({ kind }) => exactly(kind) === 'year');
  return LIMIT_OF_ANOTHER_KIND.test(line)
    || times.some((time) => asKept(time).said === said || (isALimit(time) || (isWhenNot(time, line) && (/^[RO]/.test(time.kind) || STANDS_ON_ITS_OWN.test(time.behind)))));
}

/** Does the clause say that something has not happened, and leave out the time the stored test gives it? */
export function losesItsDeadline(clause, { text, day = null }) {
  const saysNot = NOT_HAPPENED.test(clause) || FAILS_LATER_TO.test(occasionsMarked(markedTimesOf(clause)));
  const surely = saysNot || AS_IT_STANDS.test(openWordingOf(clause));
  if (!surely && !MAY_STAND_SO.test(openWordingOf(clause))) return false;
  const deadline = deadlineOf({ text, day, saysNot, limitsOnly: !surely });
  if (deadline === null) return false;
  // a clause that keeps how long it lasts keeps its time, unless the line names a limit beside it
  const howLong = howLongOf(clause);
  if (!deadline.limited && day === null && howLong !== undefined && howLong === howLongOf(text)) return false;
  return !saysTheTime(clause, deadline);
}

// ── (e) one quarter is three months, one year is twelve ──────────────────────

const ORDER_OF = Object.freeze({ first: 1, opening: 1, second: 2, third: 3, fourth: 4, final: 4, closing: 4, last: 4 });
const YEAR_AFTER_OF = '(?:(?:the|its|their|this|last|next|that|each) )?(?:(?:fiscal|calendar|financial|business|full) )*(?:year|(?:19|20)\\d\\d|fy ?\\d+|fiscal)';
const FROM_THE_SECOND_ON = 'second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth';
const ONE_MORE = '(?:another|one more|a further|an extra|an additional)';
/** What stands after "a third quarter" when it is one more of a row. "A third quarter loss" is a loss of the third quarter. */
const OF_A_ROW = '(?=$|[^\\p{L}\\p{N} ]| (?:of|with|without|in|as|and|or|but|after|because|while|when|on|from|than|to|at|by|for|that|since)(?![\\p{L}\\p{N}]))';
/** Words that count what follows them: "each of its next two quarterly reports", "back to back quarterly losses", "both reports". */
const COUNTER = '(?:each|every|either|both|several|multiple|repeated|straight|consecutive|successive|back to back|more than (?:one|a(?: single)?))';
/** ... and those that count only what is named right after them: in "fewer than 40 next quarter" the 40 are boats. */
const COUNT_OF = `(?:few|many|some|any|more|further|\\d{1,2}|${COUNT_WORDS})`;
const COUNTED_AFTER = `(?:(?:of|the|its|their|next|last|past|coming|following|upcoming|fiscal|full|straight|consecutive|successive|${COUNT_WORDS}) )*(?:[\\p{L}]+ )?`;
const TOLD_IN = '(?:(?:earnings|sales|trading|financial|profit|results|business|conference|securities) ){0,2}';
/** Reports that are counted: "both reports", "two of its next four earnings calls", "every report". Each tells of a quarter, or a year, of its own. */
const COUNTS_REPORTS = new RegExp(`${START}(?:both|several|multiple|repeated|straight|consecutive|successive|back to back|${COUNT_OF}|(?:each|every|either|any) of) ${COUNTED_AFTER}${TOLD_IN}(?:reports|updates|filings|calls|statements|releases|periods)${END}`
  + `|${START}(?:each|every|either|another) (?:[\\p{L}]+ )?${TOLD_IN}(?:report|update|filing|call|period)${END}`, 'u');
/** The same time again, or the one after it: "this quarter and next", "in Q3 and again in Q4", "2027 to 2028". */
const AND_ONE_MORE = `,?(?: (?:and|then|plus|but|or|as well as|followed by|to|through|until|into))+(?: (?:then|again|also|once more|in|for|during|over|the|its|fiscal))* (?:(?:next|following|coming|second|third|fourth|final|last)(?=$|[^\\p{L}\\p{N} ]| (?:quarter|year|one|report|quarterly|annual|fiscal|half|${JOINS_ON}|${WHEN_OR_WHY}|${HOW})${END})|q[1-4]|[1-4]q|(?:19|20)\\d\\d|one(?= after|$|[^\\p{L}\\p{N} ]))${END}`;
/** What a line says that COUNTS a stretch, by the stretch's noun, its adjective and its other names. A count is of several, or of one more. */
const countsOf = (noun, adjective, named) => [
  `${START}${noun}s${END}`, `${START}(?:in a row|in succession|on end)${END}`, `${START}(?:${noun} (?:running|after ${noun}|by ${noun}|of (?:each|every|both|any))|from ${noun} to ${noun})${END}`,
  `${START}(?:${COUNTER}|${ONE_MORE}) ${COUNTED_AFTER}(?:${noun}(?! (?:over|on|to) (?:${noun}|date)${END})|${adjective})${END}`, `${START}${COUNT_OF} ${COUNTED_AFTER}(?:${adjective})${END}`, `${START}(?:some|any|many) ${noun}${END}`, `${START}(?:${FROM_THE_SECOND_ON}) (?:${adjective})${END}`,
  // "its second weak quarter": one more of them. "Its second fiscal quarter" has a place in the year
  `${START}(?:its|the|their) (?:${FROM_THE_SECOND_ON}) (?!(?:fiscal|calendar|financial|business|full|quarter|half|month|week|year)${END})[\\p{L}]+ ${noun}${END}`,
  // the several of what a stretch tells: "its quarterly reports", "quarterly losses", "quarterly declines in sales". "Third-quarter revenue declines" is the verb
  `${START}(?:${noun}|${adjective}) ${TOLD_IN}(?:reports|updates|filings|calls|statements|releases|periods)${END}`, `${START}(?:${adjective}) (?:[\\p{L}]+ )?losses${END}(?! (?:${CHANGES})${END})`,
  `${START}(?:${adjective}) (?:declines|drops|decreases|falls|shortfalls|misses|cuts) (?:in|of|for|to|on|against)${END}`,
  `${START}(?:${noun}|${named}|(?:${adjective}) [\\p{L}]+)${AND_ONE_MORE}`,
];
const COUNTS_QUARTERS = new RegExp([
  ...countsOf('quarter', 'quarterly', '(?:q[1-4]|[1-4]q)(?: (?:19|20)\\d\\d)?'),
  // one more of a row: "for a second quarter", "for the second quarter in two years"
  `${START}a (?:${FROM_THE_SECOND_ON}) (?:[\\p{L}]+ )?quarter${OF_A_ROW}`,
  `${START}(?:${FROM_THE_SECOND_ON}) (?:[\\p{L}]+ )?quarter (?:in (?:(?:a|one|the|its|last|past|less|under|than|about|\\d+|${COUNT_WORDS}) )*(?:years?|months?)|in (?:\\d{1,2}|${COUNT_WORDS})|since|ever|that|without)${END}(?! (?:ends?|ended|closes?|closed|begins?|began|starts?|started)${END})`,
  `${START}for (?:the|its) (?:${FROM_THE_SECOND_ON}) (?:[\\p{L}]+ )?quarter this year${END}`,
  `${START}(?:q[1-4]|[1-4]q)\\S* ?(?:and|or|to|through|,|/|&) ?(?:the |in )?(?:q[1-4]|[1-4]q)`,
  `${START}(?:first|second|third|fourth) ?(?:and|or|to|through|,|/|&) ?(?:the |in the )?(?:first|second|third|fourth) (?:fiscal )?quarter${END}`,
  // from the year's start on: "through the third quarter"
  `${START}(?:through|thru|up to) (?:(?:the|its|end|of) )*(?:(?:second|third|fourth|final|last) (?:fiscal )?quarter|q[2-4])${END}`,
].join('|'), 'u');
const COUNTS_YEARS = new RegExp([
  ...countsOf('year', 'annual|yearly', '(?:fiscal |fy ?)?(?:19|20)\\d\\d'), `${START}multi ?year${END}`,
  `${START}(?:${FROM_THE_SECOND_ON}) (?:(?!(?:quarter|half|month|week) )[\\p{L}]+ )?year${END}`,
].join('|'), 'u');
const QUARTER_BY_NUMBER = new RegExp(`${START}(?:q([1-4])(?!\\d(?!\\d))|([1-4])q)`, 'gu');
const QUARTER_BY_NAME = new RegExp(`${START}(first|second|third|fourth|final) (?:fiscal |calendar |financial )?quarter${END}(?! (?:since|that|ever|without|in (?!(?:19|20)\\d\\d|fiscal|the )|of (?!${YEAR_AFTER_OF})))`, 'gu');
const LAST_OF_A_YEAR = new RegExp(`${START}last quarter of ${YEAR_AFTER_OF}`, 'u');

/** The quarters of a year a stored line names by their place: 1 to 4. */
function quartersNamed(stored) {
  const named = new Set([...stored.matchAll(QUARTER_BY_NUMBER)].map((m) => Number(m[1] ?? m[2])));
  for (const m of stored.matchAll(QUARTER_BY_NAME)) named.add(ORDER_OF[m[1]]);
  if (LAST_OF_A_YEAR.test(stored)) named.add(4);
  return named;
}

/** Words between a stretch and what it measures: "third-quarter truck sales", never an occasion ("the annual spring boat show"). */
const WHAT_IS_MEASURED = `(?: (?!(?:${JOINS_ON}|${CHANGES}|${OCCASIONS})${END})[\\p{L}']+)`;
const OF_A_FORECAST = new RegExp(`^(?:'s)?${WHAT_IS_MEASURED}{0,4}? (?:${FORECASTS})${ALONE}`, 'u');
/** How a result is said to go, right after it: "quarterly sales falling", "sales down 5%". */
const HOW_IT_GOES = '(?:falling|declining|dropping|sliding|slipping|shrinking|sinking|slowing|weakening|easing|rising|growing|climbing|down|up|off|lower|higher|flat|weak|weaker|softer|smaller|worse|better|short|unchanged|fewer|less|more|well|far|slightly|sharply)';
const OF_A_RESULT = new RegExp(`^(?:'s)?(?:${WHAT_IS_MEASURED}{0,4}? (?:${RESULTS})(?: (?:${RESULTS}))*(?:${ALONE}|(?= ${HOW_IT_GOES}${END}))|${WHAT_IS_MEASURED}{0,4}?(?! (?:report|update|filing|call|statement)${END})${WHAT_IS_MEASURED} (?:${CHANGES})${END})`, 'u');
/** "Its quarterly dividend", "annual subscribers": a thing paid or sold by the quarter or the year, and no stretch of the event. */
const PAID_BY_IT = new RegExp(`^(?: [\\p{L}']+)? (?:dividends?|distributions?|payouts?|fee|rent|bonus(?:es)?|subscriptions?|subscribers?|memberships?|members|passes|contracts?|licen[cs]es?|dues|leases?)${END}(?! (?:(?!(?:${JOINS_ON})${END})[\\p{L}']+ )?(?:${RESULTS})${END})`, 'u');
const TOLD_IN_A_REPORT = new RegExp(`^(?:'s)?${WHAT_IS_MEASURED}{0,2}? (?:${REPORTS})${END}`, 'u');
const OF_AN_OCCASION = new RegExp(`^(?:'s)?(?: ~|(?: (?!(?:${JOINS_ON})${END})[\\p{L}']+){0,3}? (?:${OCCASIONS})${END})`, 'u');
/** What the event is measured against: "than a year before", "below last quarter". "In the last quarter" alone is when it happens. */
const COMPARED = new RegExp(`${START}(?:than|versus|vs|against|below|above|under|beneath|on|as in|compared (?:with|to))(?: (?:in|for|during|over|at|that|those|of|it|did|had|was|were|sold|made|earned|carried|they))*${BETWEEN_THEM}(?: (?:prior|previous|preceding|earlier))? $`, 'u');
const COMPARED_FROM = new RegExp(`${START}from(?: (?:that|those|of|in))*${BETWEEN_THEM}(?: (?:prior|previous|preceding|earlier))? $`, 'u');
const COMPARED_FAR = new RegExp(`${START}than(?: (?!(?:and|or|but|as|when|while|because)${END})[^ ;,~]+){1,6} $`, 'u');
const THE_LAST_ONE = new RegExp(`${START}(?:last|prior|previous|preceding|earlier) $`, 'u');
const THE_ONE_BEFORE = new RegExp(`${START}(?:prior|previous|preceding|earlier) $`, 'u');
const THE_SAME_ONE = new RegExp(`${START}same $`, 'u');
/** The whole year before ("than the year before", "than last year"), not a point in it ("than a year before", "the year-ago quarter"). */
const THE_WHOLE_OF_IT = new RegExp(`${START}(?:the|its) $`, 'u');
const BACK_AND_NO_MORE = new RegExp(`^ (?:before|earlier|prior)(?=$|[^\\p{L}\\p{N}~ ]| (?:${JOINS_ON}|${MEASURED_SO})${END})`, 'u');
/** The event happens in it: "in the next quarter", "this year", "reports a weak quarter". */
const IN_A_STRETCH = new RegExp(`${START}(?:(?:in|for|during|over|through|throughout|within|across)${BETWEEN_THEM}|after (?:a|one)|this|next|last|all|(?:the )?(?:coming|following|current)`
  + `|(?:has|have|had|reports?|reported|posts?|posted|sees?|saw|suffers?|suffered|books?|records?|delivers?|faces?|expects?|forecasts?) (?:a|an|one|its)(?: [\\p{L}]+){0,2}) $`, 'u');

/** ... but not up to it or from it on: "since the last quarter", "before next year". */
const UP_TO_IT = new RegExp(`${START}(?:since|before|until|till|by|from|to|into|of|after(?! (?:a|one) $))${BETWEEN_THEM} $`, 'u');

/** The stretches of time a stored line names, by the part each plays: what is measured over it, when the event happens, what it is measured against, and whose report tells it. */
function stretchesOf(storedText) {
  const parts = { own: [], when: [], against: [], report: [], other: [] };
  for (const { kind, before, behind } of marksIn(markedTimesOf(storedText))) {
    const far = COMPARED_FAR.test(before) && THE_LAST_ONE.test(before);
    const compared = COMPARED.test(before) || COMPARED_FROM.test(before) || far;
    const back = POINTS_BACK.test(behind) || THE_ONE_BEFORE.test(before) || (compared && THE_LAST_ONE.test(before));
    let part = 'other';
    if (/^(?:quarterly|annual)$/.test(kind) && PAID_BY_IT.test(behind)) part = 'other';
    else if (OF_A_FORECAST.test(behind)) part = 'own';
    else if (back || compared) part = 'against';
    else if (OF_A_RESULT.test(behind)) part = 'own';
    else if (TOLD_IN_A_REPORT.test(behind)) part = 'report';
    else if (IN_A_STRETCH.test(before) && !UP_TO_IT.test(before) && !OF_AN_OCCASION.test(behind)) part = 'when';
    const whole = back && ((THE_WHOLE_OF_IT.test(before) && BACK_AND_NO_MORE.test(behind)) || (THE_LAST_ONE.test(before) && STANDS_ON_ITS_OWN.test(behind)));
    parts[part].push({ kind, back, whole, tells: back || THE_SAME_ONE.test(before) || COMPARED.test(before) });
  }
  // "daily users", "monthly payments": the name of a thing, where the line gives the event a stretch beside it
  const beside = parts.own.filter(({ kind }) => kind !== 'often');
  return beside.length > 0 || parts.when.length > 0 ? { ...parts, own: beside } : parts;
}
const isQuarter = ({ kind }) => /^quarter/.test(kind);
const isYear = ({ kind }) => /^(?:year|wholeyear|fiscal|fiscaldated|annual)$/.test(kind);
/** A bare year ("in 2027") dates the event and gives it no stretch: the page's list for "twelve months" does not hold it. */
const isBareYear = ({ kind }) => kind === 'dated';
const SPEAKS_OF_AMOUNTS = words(`${COMPARES}|${RESULTS}|${CHANGES}`);
/** "In the quarter from the one before", "sequentially", "this quarter than last": the one before, said without its name. */
const FROM_THE_ONE_BEFORE = words('sequential(?:ly)?|the one before|than last(?=$|[^\\p{L}\\p{N} ])');
const SEQUENTIALLY = words('sequential(?:ly)?');
/** "From the second quarter", "than in Q2": a quarter the event is measured against, by its number. */
const AGAINST_A_QUARTER = new RegExp(`${START}(?:than|from|below|under|beneath|against|versus|vs|compared (?:with|to))(?: (?:in|for|during|that|those|of|its|the|their|fiscal|calendar))* (?:(first|second|third|fourth)(?: (?:fiscal )?quarter${END}|(?=(?:'s)?(?:$|[^\\p{L}\\p{N}' ]| (?:${JOINS_ON}|${MEASURED_SO})${END})))|q([1-4])(?!\\d(?!\\d))|([1-4])q)`, 'gu');
/** "Third-quarter sales fall from the second quarter": is the one it is measured against the one right before its own? */
function namesTheOneBefore(stored) {
  const against = [...stored.matchAll(AGAINST_A_QUARTER)].map((m) => ORDER_OF[m[1]] ?? Number(m[2] ?? m[3]));
  const own = [...quartersNamed(stored)].filter((n) => !against.includes(n));
  const years = new Set(stored.match(/(?<!\d)(?:19|20)\d\d(?!\d)/g) ?? []);
  return against.length === 1 && own.length === 1 && against[0] === (own[0] === 1 ? 4 : own[0] - 1) && years.size <= (own[0] === 1 ? 2 : 1);
}

/** "Fiscal 2027 sales fall below fiscal 2026": the same of a year. */
const AGAINST_A_YEAR = new RegExp(`${START}(?:than|from|below|under|beneath|against|versus|vs|compared (?:with|to))(?: (?:in|for|during|that|those|of|its|the|their|fiscal|calendar|fy))* ?((?:19|20)\\d\\d)${END}`, 'gu');
function namesTheYearBefore(stored) {
  const against = [...stored.matchAll(AGAINST_A_YEAR)].map((m) => Number(m[1]));
  const own = [...new Set(stored.match(/(?<!\d)(?:19|20)\d\d(?!\d)/g) ?? [])].map(Number).filter((n) => !against.includes(n));
  return against.length === 1 && own.length === 1 && against[0] === own[0] - 1;
}

/** "Annual sales fall", "sells fewer boats in fiscal 2027": a year's result that falls or rises, and is set against nothing else, does so from the year before. */
const FALLS_OR_RISES = words('falls?|fell|falling|drops?|dropped|dropping|declines?|declined|declining|decreases?|decreased|shrinks?|shrank|shrinking|slips?|slipped|slides?|slid|sinks?|sank|dips?|slumps?|tumbles?|plunges?|halves|halved|weakens?|fewer|less|lower|smaller|down|'
  + 'rises?|rose|rising|climbs?|climbed|jumps?|jumped|increases?|increased|surges?|soars?|higher|more|up');
/** What it may be set against instead: a forecast, an amount, a peak. A growth that falls and a fall that stops are no fall either. */
const SET_AGAINST_MORE = new RegExp(`${START}(?:than|below|under|beneath|above|over(?! (?:(?:the|its|a|one) )?(?:fiscal|full|whole|year|next|coming|following|course)${END})|short|behind|against|versus|vs|compared|relative|${FORECASTS.replace('plans?', 'plan')}|expect(?:s|ed|ations?)?|growth|grows?|growing|pace|slows?|slower|slowing|stops?|stopped|fails?|failed|not|never|cannot|no longer|flat|unchanged)${END}|n't${END}`
  + `|${START}from (?:(?:the|its|a|an|last|this|that|same|one) )*(?:first|second|third|fourth|last|prior|previous|q[1-4]|quarter|half|year|month|peak|highs?|record|levels?|\\p{Sc}?\\d)`
  + `|${FALLS_OR_RISES.source}(?: [^ ,;]+){0,4}? from${END}(?! (?:fewer|lower|less|weak|weaker|lost|higher|repairs)${END})`, 'u');
/** What only goes along with a fall, or brings it about ("as costs rise", "on lower prices"): its words tell nothing of the year's own result. */
const GOES_ALONG = new RegExp(`(?:^| )(?:as|because|since|while|when|once|if|although|though|even|after|before|until|despite|amid|given|with(?! (?:fewer|less|lower|smaller|higher|more)${END})|without|on|due|owing|thanks)${END}[^,;]*`, 'gu');
/** "Falls more than 10%", "by more than 10%" and "more than 10% lower" tell the size of a fall; "to less than 10%" and "is less than 10%" a level. */
const MORE_THAN_A_SHARE = '(?:more|less) than \\d[\\d.,]*(?: ?%| percent| per cent)';
const ITS_SIZE = new RegExp(`(?<=${START}(?:by|down|up|falls?|fell|drops?|dropped|declines?|declined|decreases?|decreased|shrinks?|slips?|slides?|slumps?|tumbles?|plunges?|rises?|rose|climbs?|jumps?|increases?|increased|surges?)) ${MORE_THAN_A_SHARE}| ${MORE_THAN_A_SHARE}(?= (?:lower|higher|fewer|less|smaller|more|down|up)${END})`, 'gu');
const fallsOrRisesAlone = (stored) => FALLS_OR_RISES.test(stored.replace(GOES_ALONG, ' ')) && !SET_AGAINST_MORE.test(stored.replace(ITS_SIZE, ' '));

/** Is the event's own stretch one quarter? */
function isOfOneQuarter({ own, when, against, report }, stored) {
  // a forecast "for the year" is of a year, whatever quarter it is cut in
  if (own.length > 0) return own.every(isQuarter) && !when.some((s) => isYear(s) || /^(?:half|length)/.test(s.kind));
  const told = when.filter((s) => !isBareYear(s));
  if (told.length > 0) return told.every(isQuarter);
  if (!report.every(isQuarter)) return false;
  return against.some((s) => isQuarter(s) && s.tells) || (report.length > 0 && SPEAKS_OF_AMOUNTS.test(stored));
}
/** Is the event's own stretch one year? */
function isOfOneYear({ own, when, against, report, other }, stored) {
  if (own.length > 0) return own.every(isYear) && !when.some((s) => /^(?:half|length)/.test(s.kind));
  const told = when.filter((s) => !isBareYear(s));
  if (told.length > 0) return told.every(isYear);
  if (!report.every(isYear)) return false;
  // measured against the whole year before, with no shorter time anywhere, it is a year too
  return (against.some((s) => isYear(s) && s.whole) && other.every(isBareYear) && when.length === 0) || (report.length > 0 && SPEAKS_OF_AMOUNTS.test(stored));
}

/**
 * May the plain line write this stretch for the stored line's own? `compared`: it is written as a point a thing is
 * measured against ("than twelve months before"); `whole`: as the whole stretch before ("than in the twelve months before").
 * A plain line compares only with what the stored line compares with: "cuts its annual forecast" names no year before.
 */
function allowsStretch(count, { place, compared, whole }, stored, parts) {
  if (count === 'three') {
    if (COUNTS_QUARTERS.test(stored)) return false;
    // "than in the quarter before, in either of its next two reports": the one before is one quarter, however many reports tell it
    if (compared && parts.against.some((s) => isQuarter(s) && s.back)) return true;
    if (COUNTS_REPORTS.test(stored)) return false;
    const single = isOfOneQuarter(parts, stored);
    if (compared) {
      if (single && (FROM_THE_ONE_BEFORE.test(stored) || namesTheOneBefore(stored))) return true;
      // "sales fall sequentially" is said of quarters, where the line names no other stretch
      return SEQUENTIALLY.test(stored) && Object.values(parts).flat().every(isQuarter);
    }
    return single && (place === undefined || quartersNamed(stored).has(ORDER_OF[place]));
  }
  if (COUNTS_YEARS.test(stored)) return false;
  const single = !COUNTS_QUARTERS.test(stored) && !COUNTS_REPORTS.test(stored) && isOfOneYear(parts, stored);
  if (!compared) return single;
  if (single && fallsOrRisesAlone(stored)) return true;
  return (parts.against.some((s) => isYear(s) && s.back) || namesTheYearBefore(stored)) && (!whole || single);
}

const STRETCH = /(?<![\p{L}\p{N}\u2010\u2011-])(?:(first|opening|second|third|fourth|final|closing|last)([\s\u2010\u2011-]+))?(three|twelve)(?=[\s\u2010\u2011-]+months?(?![\p{L}\p{N}]))/giu;

/**
 * The plain line without the number of an allowed stretch: "three months" where the stored line speaks of one quarter,
 * "twelve months" where it speaks of one year. "The first three months" only for a first quarter, and so for each place;
 * "three months before" only where the stored line measures against the quarter before, "twelve months before" where it
 * measures against a year before.
 * @param {string} line  the plain line
 * @param {string} storedText  the stored line's words
 */
export function withoutStretches(line, storedText) {
  const own = textOf(line);
  if (own.search(STRETCH) < 0) return own;
  const stored = openWordingOf(storedText);
  const parts = stretchesOf(storedText);
  const answers = new Map();
  return own.replace(STRETCH, (written, place, gap, count, at) => {
    // the few words beside it say how it is written; each way of writing it is asked once
    const compared = /^ ?months? (?:before|earlier|ago|prior|previously)(?![\p{L}\p{N}])/u.test(openWordingOf(own.slice(at + written.length, at + written.length + 40)));
    const whole = /(?:^| )(?:the|those|these|its)$/u.test(openWordingOf(own.slice(Math.max(0, at - 20), at)));
    const way = [count.toLowerCase(), place?.toLowerCase(), compared, whole];
    const key = way.join(' ');
    if (!answers.has(key)) answers.set(key, allowsStretch(way[0], { place: way[1], compared, whole }, stored, parts));
    return answers.get(key) ? `${place ?? ''}${gap ?? ''}some` : written;
  });
}

/**
 * Does the plain line say "three months" where the stored line COUNTS quarters ("three straight quarters" are nine months),
 * or "twelve months" where it counts years, and the stored line does not say that stretch itself? The number rule alone
 * would let it by, because the stored line holds a "three".
 */
export function miscountsStretch(line, storedText) {
  const stored = openWordingOf(storedText);
  // a stretch that is allowed is no miscount
  return [...openWordingOf(withoutStretches(line, storedText)).matchAll(new RegExp(`${START}(three|3|twelve|12) months?${END}`, 'gu'))].some(([, count]) => {
    const three = count === 'three' || count === '3';
    if (new RegExp(`${START}(?:${three ? 'three|3' : 'twelve|12'}) months?${END}`, 'u').test(stored)) return false;
    return (three ? COUNTS_QUARTERS : COUNTS_YEARS).test(stored) || COUNTS_REPORTS.test(stored);
  });
}

// ── (g) words of time that go stale ──────────────────────────────────────────

/** One word that may stand between the two: any but an article, a word that points or counts all, a preposition, a joining word and a few verbs. */
const BETWEEN = '(?!(?:a|an|the|its|their|his|her|our|your|my|all|each|every|any|no|of|in|on|at|by|for|from|to|until|till|through|over|under|within|since|before|after|during|than|as|and|or|but|not|is|was|are|were|means|meant|takes|took|lasts|lasted|costs|cost|needs|adds) )[\\p{L}\\p{N}\'&]+(?:-[\\p{L}\\p{N}\'&]+)*';
const HOW_MANY = `(?:(?:\\d+|one|${COUNT_WORDS})(?:[ -]+(?:or|to|and)[ -]+(?:\\d+|one|${COUNT_WORDS}))?|few|couple of)`;
const STALE = new RegExp(
  `${START}(?<which>this|last|next|past|coming|current)[ -]+(?<between>(?:${HOW_MANY}[ -]+)?(?:${BETWEEN}[ -]+)?)(?<time>years?|months?|weeks?|seasons?|springs?|summers?|autumns?|winters?)${END}`
  + `|${START}(?:this|last|next|past|coming)[ -]+fall${END}(?! (?:in|of|from|to)${END})`,
  'gu',
);
/** Words after which "last" is the verb ("will last ten years"). */
const TO_LAST = /(?:^| )(?:not|to|will|can|could|would|should|may|might|must|cannot|that|which|who|they|\S+n't|\S+'ll)$/u;
const RIGHT_NOW = words('today|currently');
/** "Its next full-year report", "its last three-month report": the stretch a report is about. */
const OF_A_REPORT = /^(?:full|half|three|six|nine|twelve)[ -]+$/;
const REPORT_NEXT = /^[ -](?:reports?|results)(?![\p{L}\p{N}])/u;
const OF_THE_YEAR = /^ of (?:(?:the|its)(?: own)?(?: (?:calendar|business|financial|trading))? year|(?:19|20)\d\d)(?![\p{L}\p{N}])/u;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The first word of time in a plain line that goes stale, as its category, or null: `moving_stretch` (this, last, next,
 * past, coming or current before a year, month, week or season) or `today` (today, currently). What the stored line says
 * in the same words passes; so does a report of such a stretch ("its next full-year report"); and "the last three months
 * of the year" where the stored line names a fourth quarter. "Now" is not read: it speaks of the day the event happens.
 */
export function staleTimeOf(text, storedText) {
  const line = wordingOf(text);
  const stored = openWordingOf(storedText);
  const saidThere = (phrase) => new RegExp(`${START}${escapeRe(phrase.replace(/-/g, ' '))}${END}`, 'u').test(stored);
  for (const m of line.matchAll(STALE)) {
    const { which = '', between = '', time = '' } = m.groups;
    const after = line.slice(m.index + m[0].length);
    if (which === 'last' && (between !== '' || time.endsWith('s')) && TO_LAST.test(line.slice(0, m.index).trimEnd())) continue;
    if (OF_A_REPORT.test(between) && REPORT_NEXT.test(after)) continue;
    if (/^last three months$/.test(m[0]) && OF_THE_YEAR.test(after) && quartersNamed(stored).has(4)) continue;
    if (saidThere(m[0])) continue;
    return 'moving_stretch';
  }
  const now = RIGHT_NOW.exec(line);
  return now !== null && !saidThere(now[0]) ? 'today' : null;
}

// ── (f) a part of a whole, in words ──────────────────────────────────────────

const setOf = (list) => new Set(list.split(' '));
/** What a part is called, and how many make the whole. "Half" is a number in words already (numbers.js); "second" is never a part. */
const PART_OF = new Map([
  ['third', 3], ['fourth', 4], ['fifth', 5], ['sixth', 6], ['seventh', 7], ['eighth', 8], ['ninth', 9], ['tenth', 10], ['eleventh', 11], ['twelfth', 12],
  ['thirteenth', 13], ['fourteenth', 14], ['fifteenth', 15], ['sixteenth', 16], ['seventeenth', 17], ['eighteenth', 18], ['nineteenth', 19],
  ['twentieth', 20], ['thirtieth', 30], ['fortieth', 40], ['fiftieth', 50], ['hundredth', 100], ['thousandth', 1000], ['millionth', 1e6],
]);
/** What is counted in a row: after "a third", one of these says a place and no part. A drop, a cut or a stake may be either, and is not here. */
const COUNTED = setOf('plant factory mill mine yard site store shop warehouse office branch building home hotel hospital clinic school restaurant airport terminal port ship plane jet train truck car engine rocket satellite reactor well rig field '
  + 'line product model version generation brand drug medicine vaccine shot dose trial test study phase stage round step attempt try launch flight delay recall strike outage fire crash accident breach leak fine lawsuit case hearing vote bid offer '
  + 'deal contract order customer client buyer supplier partner rival owner investor lender bank country state city town market region team unit group chief boss leader place spot party person game film movie show book album report update review '
  + 'warning notice loan');
/** A time is counted in a row only after one of these, or at the line's start: "for a third week". "Falls a third year to date" is a part. */
const TIME_COUNTED = setOf('year month week day season summer winter');
const TIME_COUNTED_AFTER = new Set(['', ...['for', 'in', 'into', 'during', 'after']]);
/** Words that make it one of a row whatever the thing is ("a third straight drop"), and words a counted thing may have ("a third new yard"). */
const ONE_OF_A_ROW = setOf('straight consecutive successive');
const COUNTED_SO = setOf('new big major large small separate');
/** What may stand right after such a thing: a joining or a helping word ... */
const AFTER_A_THING = setOf('in on at for by to from of off with without after before until since during within under over near into as than and or but that which who where when while if because is was has had does did will would can could may might must '
  + 'cannot never not still also again soon late early later earlier too there this online abroad instead yet now down up out away back '
  + 'next last so amid despite given across among outside inside around behind alongside against between beyond through throughout versus vs compared following per due owing thanks rather unlike including excluding regardless combined overall yoy qoq heading net even once intraday');
const SAID_HOW = new RegExp(`^(?:${HOW})$`, 'u');
/** ... or its own verb, one that is seldom a thing itself. Any other word may be the thing: "a third market value", "a third store visits vanish". */
const DONE_SO = setOf('opened closed shut left started stopped failed quit joined ended began fell dropped sank burned crashed broke went came followed said warned sued cancelled canceled pulled walked missed slipped lost won got bought sold made took raised lowered halted '
  + 'paused passed rejected approved refused withdrew entered appeared arrived');
const DOES_SO = setOf('opens closes shuts leaves starts stops fails quits joins ends begins falls drops sinks burns crashes breaks goes comes follows says warns sues cancels pulls walks misses slips loses wins gets buys sells makes takes raises lowers halts pauses passes '
  + 'rejects approves refuses withdraws enters appears arrives');
const DO_SO = setOf('open close shut leave start stop fail quit join end begin fall drop sink burn crash break go come follow warn sue cancel pull walk miss slip lose win get buy sell make take raise lower halt pause pass reject approve refuse withdraw enter appear arrive');
/** What may stand before "a third plant" where the plant is what does the thing: the line's start or a joining word ... */
const BEGINS_A_SAYING = new Set(['', ',', ';', 'and', 'or', 'but', 'when', 'while', 'as', 'if', 'after', 'before', 'because', 'that', 'until', 'since', 'once', 'where']);
/** ... and where it is asked about: "does a third plant open". */
const ASKS = setOf('does did will can could would may might has is was');
/** Words that take an amount: "sales fall a third", "by a third", "a third off". */
const TAKES_AN_AMOUNT = setOf('by off fall falls fell falling drop drops dropped decline declines declined shrink shrinks shrank sink sinks slip slips slide slides rise rises rose grow grows grew climb climbs jump jumps down up lower higher');
/** "A third or more", "a third or so", "a third or a half". */
const OR_MORE = setOf('more less fewer so a an one half even');
/** A word that makes what follows a part, whatever stands after it: "one third", "every third". */
const PART_SAID_BEFORE = new Set(['one', 'every']);
/** A word after which it is a part, unless what follows is counted in a row: "a third", "another third", "the last third". */
const PART_OR_PLACE_AFTER = setOf('a an another full good mere further extra whole entire top bottom upper lower middle first second last final other remaining');
const COUNT_VALUES = new Map(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].map((w, i) => [w, i]));
const WORDS_THAT_COMPARE = words('of|fewer|less|more|lower|higher|smaller|larger|bigger|cheaper|slower|faster|shorter|longer|below|above|off|as');
/** "Two quarters of its fiscal year" is a count of quarters, and no part of a whole. */
const OF_A_YEAR = new RegExp(`^${YEAR_AFTER_OF}${END}`, 'u');

/** Is "third" at this place, after "a", certainly a place in a row? */
function isPlaceInARow(tokens, i) {
  const [ahead, thing, next] = [tokens[i - 2] ?? '', tokens[i + 1] ?? '', tokens[i + 2] ?? ''];
  const ends = next === '' || /^[^\p{L}\p{N}]$/u.test(next);
  const goesOn = AFTER_A_THING.has(next) || SAID_HOW.test(next);
  if (ONE_OF_A_ROW.has(thing)) return !ends && !goesOn;
  if (thing === 'time' || /^(?:in a row|running)(?: |$)/.test(tokens.slice(i + 2, i + 5).join(' '))) return ends || goesOn || next === 'running';
  if (TAKES_AN_AMOUNT.has(ahead)) return false;
  // "a third new yard", but "a third new orders" is a part of them
  if (COUNTED_SO.has(thing)) return !ends && !goesOn && !/[^s]s$/u.test(next);
  if (TIME_COUNTED.has(thing)) return TIME_COUNTED_AFTER.has(ahead) && (ends || goesOn || DOES_SO.has(next) || DONE_SO.has(next));
  if (!COUNTED.has(thing)) return false;
  if (ends || goesOn) return true;
  if (ASKS.has(ahead)) return DO_SO.has(next) || DONE_SO.has(next);
  return BEGINS_A_SAYING.has(ahead) && (DOES_SO.has(next) || DONE_SO.has(next));
}

/**
 * The parts of a whole a line says in words, each with how many of them ("two thirds" is 2 of 3). `sure`: only what is
 * certainly a part (a stored line's own); else everything that is not certainly a place in a row (a plain line's).
 * `heldWords`: the stored line, where the plain line may repeat its own words ("a third wave").
 */
function partsIn(text, { sure, heldWords = '' }) {
  const tokens = [...openWordingOf(text).matchAll(/[\p{L}\p{N}]+(?:'\p{L}+)?|[^\s\p{L}\p{N}]/gu)].map((m) => m[0]);
  const found = [];
  tokens.forEach((token, i) => {
    const before = tokens[i - 1] ?? '';
    const after = tokens[i + 1] ?? '';
    const several = token.endsWith('s') && PART_OF.has(token.slice(0, -1)) ? PART_OF.get(token.slice(0, -1)) : token === 'quarters' ? 4 : null;
    if (several !== null) {
      // "thirds" is a part always; "quarters" only in a stored line, with a count and "of" what is no year
      const count = COUNT_VALUES.get(before) ?? (/^\d+$/.test(before) ? Number(before) : null);
      if (token !== 'quarters' || (sure && count !== null && after === 'of' && !OF_A_YEAR.test(tokens.slice(i + 2, i + 6).join(' ')))) found.push({ of: several, count });
      return;
    }
    const of = token === 'quarter' && sure ? 4 : PART_OF.get(token);
    if (of === undefined || after === 'party' || after === 'parties') return;
    const part = { of, count: 1 };
    const orMore = after === 'or' && OR_MORE.has(tokens[i + 2] ?? '');
    const certain = after === '' || /^[^\p{L}\p{N}]$/u.test(after) || WORDS_THAT_COMPARE.test(after) || orMore;
    if (token === 'quarter') {
      const time = after === 'of' && OF_A_YEAR.test(tokens.slice(i + 2, i + 6).join(' '));
      if ((before === 'a' || before === 'one') && !time && (WORDS_THAT_COMPARE.test(after) || tokens[i - 2] === 'by')) found.push(part);
      return;
    }
    if (PART_SAID_BEFORE.has(before)) { found.push(part); return; }
    if (PART_OR_PLACE_AFTER.has(before)) {
      const place = isPlaceInARow(tokens, i) || (after !== '' && words(`${escapeRe(token)} ${escapeRe(after)}`).test(heldWords) && !WORDS_THAT_COMPARE.test(after));
      if (sure ? certain || (TAKES_AN_AMOUNT.has(tokens[i - 2] ?? '') && !place) : !place) found.push(part);
      return;
    }
    // "its third plant", "the third plant", "falls to third": a place. With "of" after it, a part, or the code cannot tell
    if (after === 'of' && !(sure && before === 'the')) found.push(part);
  });
  return found;
}
const samePart = (a, b) => a.of === b.of && a.count === b.count;

/** The first part of a whole the plain line says in words and the stored line does not, or null. */
export function strayPartOf(line, storedText) {
  const held = partsIn(storedText, { sure: true });
  return partsIn(line, { sure: false, heldWords: openWordingOf(storedText) }).find((p) => !held.some((h) => samePart(h, p))) ?? null;
}

/**
 * Does the plain line keep each part of a whole the stored line says in words? A part is a number, for the row as for the refusal. What only
 * may be a part has to stand in the plain line too: the row then says "What could go wrong", which is true of a clause that leaves nothing out.
 */
export function keepsParts(line, storedText) {
  const [wrote, said] = [line, storedText].map((text) => [...partsIn(text, { sure: true }), ...partsIn(text, { sure: false })]);
  return said.every((h) => wrote.some((p) => samePart(h, p)));
}
