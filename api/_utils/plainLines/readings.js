// api/_utils/plainLines/readings.js
//
// Plain plan ideas, words version 2: WHAT CODE READS IN A LINE BESIDE ITS NUMBERS (the build page of 29 Dec 2026,
// section 4). numbers.js reads figures, days, units and money, and nothing here changes how it does. These are small
// readings by closed lists of words, each under the page's own letter. checks.js refuses by them; lines.js asks two of
// them about the stored text of a price test, and two about the row.
//
//   onlySaysWhenDue       (b) does a stored test only say that something is not expected, due, planned or scheduled before
//                         or until a time ("slated for 2028 at the earliest" says the same)? Then it names no event. IN
//                         DOUBT IT IS AN EVENT: a line that says anything more, or whose time is not made of the time words
//                         listed here, is not caught. A deadline that passes ("has not approved it by June 30") and an
//                         expectation that changes ("is no longer expected by June") are events.
//   speaksOfTheStock      (h) does the stored text of a price test speak of the stock, the shares or the close? A market
//                         share, a figure per share, goods in stock, a stock dividend and a plant that closes are none.
//   namesTwoEvents, dropsOneOfTwo
//                         (h and i) does a line join two things with "or", and does the clause drop one of them? EVERY "or"
//                         counts but those that only widen one figure ("20% or more", "at or below", "one or two", "in June
//                         or later"). "Flat or lower" is one state: a clause keeps it whole when it says the thing does not
//                         grow, or holds an "or" of its own, and "falls" alone drops the flat half.
//   losesItsDeadline      (j) the stored test says something has not happened by a time; the clause says it has not
//                         happened and gives no such time, so it is true on the plan's first day. The time is found wherever
//                         it stands ("By June 30 no buyer is named", "June 30 passes without one"), and is asked for as
//                         exactly as the stored line gives it: "by June" does not keep June 30. Any time counts beside a
//                         "not" ("is not approved in June"), but where the "not" only measures ("sales do not grow in
//                         June") the time must be one it has not happened BY.
//   holdsUnitedStates, withoutUnitedStates, withoutInitialPoints
//                         (d) "U.S.", "US" and "United States" are one place; the points of a run of single capitals, each
//                         with its point, end no sentence.
//   withoutStretches, miscountsStretch
//                         (e) "three months" where the stored line speaks of one quarter, and "twelve months" where it
//                         speaks of one year, are no number of the plain line's own. THE STRETCH IS THE EVENT'S OWN: a year
//                         that a quarter is only measured against ("from a year earlier") lets "twelve months earlier" by and
//                         never "over twelve months". Where the stored line COUNTS quarters or years ("two straight
//                         quarters", "for another quarter"), neither passes, whatever numbers it holds.
//   strayPartOf, keepsParts
//                         (f) a part of a whole in words ("a seventh", "one third", "a third fewer") is a number. A place
//                         in a row is none ("its third plant", "a third plant"). WHERE THE CODE CANNOT TELL, IT IS A PART
//                         ("a third drop", "a third market value").
//   staleTimeOf           (g) words of time that are true only on the day they are written.
//
// EVERY LINE IS READ WITHOUT THE COMPANY'S OWN NAME: the caller takes it out first (numbers.js withoutNames), so a word
// of the name is no word of the line. Pure: reads its arguments.

import { MONTH_NAMES, NUMBER_WORDS, WEEKDAY_NAMES, numbersIn } from './numbers.js';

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

// ── (b) a line that only says when something is due ──────────────────────────

/** "Set" only as "set to open": a price that "is not set before June" is an event. */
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
  const line = wordingOf(text).replace(/[.!]+$/, '');
  const said = NOT_DUE.exec(line) ?? NONE_DUE.exec(line) ?? DUE_NO_SOONER.exec(line) ?? AT_THE_EARLIEST.exec(line) ?? DUE_ONLY_IN.exec(line);
  if (said === null) return false;
  const { what, todo, when } = said.groups;
  if (SAYS_MORE.test(`${what ?? ''} ${todo ?? ''}`)) return false;
  return when.split(/[\s,/'-]+/).filter(Boolean).every(isTimeWord);
}

// ── (h) does a price test's text speak of the stock? ─────────────────────────

/** Words that hold "stock", "share" or "close" and speak of something else. They are taken out before the text is read. */
const NOT_THE_STOCK = new RegExp([
  // a part of a market, and a figure for one share
  `${START}(?:market|wallet) shares?${END}`, `${START}per share${END}`, `${START}shares? of (?:the |its |their )?(?:[\\p{L}]+ )?(?:market|business|sales|spending)${END}`,
  // to share something
  `${START}shares? (?:its|their|a|an|the|with)${END}`,
  // goods kept to sell
  `${START}(?:out of|in|unsold|excess|spare|more|less) stocks?${END}`, `${START}stocks? (?:of|up|levels?|outs?|rooms?|piles?|piling|builds? up|on hand|in hand|clearance|control|turnover|keeping)${END}`,
  `${START}(?:(?:dealer|retailer|store|shop|warehouse|yard|showroom|distributor|supplier|customer|buyer|channel|part)(?:s|'s|s')?|inventory|inventor(?:y|ies) of|surplus|idle|extra|old|unused|finished|buffer|safety|rolling|housing|live) stocks?${END}`,
  // what is paid in shares or done with them, and shares sold, issued or bought back: none is a move of the price
  `${START}(?:stock|share) (?:dividends?|splits?|options?|awards?|grants?|plans?|buy ?backs?|repurchases?|offerings?|sales?|issues?|issuance|units?|counts?|swaps?|class(?:es)?|schemes?|placings?)${END}`,
  `${START}shares? outstanding${END}`, `${START}(?:new|more|fresh|extra|additional|treasury|restricted|preferred) (?:shares|stock)${END}`,
  `${START}(?:sell|sells|sold|selling|issue|issues|issued|issuing|offer|offers|offered|offering|buy|buys|bought|buying)(?: back)?(?: (?:its|their|the|own|any|some|fewer))* (?:shares|stock)${END}`,
  // where all stocks are traded
  `${START}stock (?:markets?|exchanges?|index|indexes|lists?)${END}`,
  // the closing of a place, and the end of something
  `${START}the close of (?!trading|business|the day|day|the session|the market)`, `${START}to a close${END}`,
].join('|'), 'gu');
/** What may follow "close" when it is a price: the line's end, a mark, or one of these. Before any other word it is "a close rival" or "close its plant". */
const AFTER_A_CLOSE = '(?=$|[^\\p{L}\\p{N} ]| (?:on|of|in|by|for|and|or|from|after|before|at|below|above|within|when|as|is|was|falls|drops|sinks|comes|slides)(?![\\p{L}\\p{N}]))';
const THE_STOCK = new RegExp([
  `${START}stocks?${END}`, `${START}shares${END}`, `${START}share prices?${END}`,
  // "the close", "its latest close", "its Dec 9 close": a name for a price, never the verb
  `(?:${START}(?:the|its|their|a|latest|last|recent|prior|previous|from|that|this)|\\d|'s) close${AFTER_A_CLOSE}`,
  `${START}closing (?:price|level|value|high|low)${END}`,
  // the verb, of a price alone: "closes at $34 or lower", "closes 15% or more below". "Closes 2 lower docks" is a place that shuts
  `${START}clos(?:es|e|ed|ing) (?:(?:at|or|least|more|less|than|about|over|some) )*(?:(?:\\$\\d[\\d.,]*|\\d[\\d.,]*(?:%| percent)) (?:or (?:more |less )?)?)?`
  + `(?:(?:below|under|above)(?![\\p{L}\\p{N}-])|(?:lower|higher)(?=$|[^\\p{L}\\p{N} -]| (?:than|by|on|at|from|for|in|after|before|within|again|and|or)${END}))`,
].join('|'), 'u');

/** Does the stored text of a price test speak of the stock, the shares or the close? "Stock-outs" is read as two words; "lower-tier" stays one. */
export const speaksOfTheStock = (text) => THE_STOCK.test(wordingOf(text).replace(/(?<![\p{L}\p{N}])(stocks?|shares?)-(?=\p{L})/gu, '$1 ').replace(NOT_THE_STOCK, ' '));

// ── (h and i) two things joined by "or" ──────────────────────────────────────

const OR = words('or', 'gu');
/** What a line says right before an "or" that only widens a figure: the figure itself, or the figure and what it counts. */
const FIGURE_RIGHT_BEFORE = new RegExp(`(?:\\d[\\p{L}%+]{0,3}|${START}(?:one|${COUNT_WORDS}|percent|per cent|points?|dollars?|cents?|${MONTHS.join('|')}))$`, 'u');
const FIGURE_NEAR_BEFORE = new RegExp(`(?:\\d|${START}(?:one|${COUNT_WORDS}))\\S*(?: \\S+){0,3}$`, 'u');
const BEGINS_WITH_FIGURE = new RegExp(`^(?:\\p{Sc}?\\d|q[1-4]|(?:one|${COUNT_WORDS}|${MONTHS.join('|')})${END})`, 'u');
/** "10% or more". "10% or more than 5 boats are returned" is a second event. */
const MORE_OR_LESS = /^(?:more|less|fewer)(?![\p{L}\p{N}]| than(?![\p{L}\p{N}]))/u;
const ANY_COMPARED = /^(?:more|less|fewer|lower|higher|greater|better|worse|larger|smaller|bigger|longer|shorter|later|earlier|sooner|deeper|steeper|further|above|below|beneath|under|over|beyond)(?![\p{L}\p{N}])(?<rest>.*)$/u;
/** What may follow such a word when it stands alone: the line's end, a mark, or a word that begins no thing of its own ("or more than 5 shops close" is one). */
const STANDS_ALONE = /^(?:$|\s*[,.;:]| (?:from|in|by|for|over|at|on|after|before|during|within|of|to|as|when|while|if|and|since|compared|versus|below|above|under)(?![\p{L}\p{N}]))/u;
/** Pairs that say one thing: [what stands before the "or", what stands after it]. */
const ONE_THING = Object.freeze([
  // "in June or later"
  [new RegExp(`${START}(?:${MONTHS.join('|')}|${SEASONS}|year|half|quarter|month|week|season|day)$`, 'u'), /^(?:later|earlier|sooner|beyond|thereafter)(?=$|[^\p{L}\p{N} ]| (?:than|in|on|at|by|from|that|this|if|when|as)(?![\p{L}\p{N}]))/u],
  [/(?<![\p{L}\p{N}])(?:at|to|on|in|by|near|around)$/u, /^(?:below|above|before|after|under|over|near|past|around|beyond)(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])more$/u, /^less(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])sooner$/u, /^later(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])whether(?![\p{L}\p{N}])/u, /^not(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])(?:all|any|some|part|most|whole)$/u, /^(?:all|some|part|most|in part)(?![\p{L}\p{N}])/u],
  [/(?<![\p{L}\p{N}])(?:day|week|month|year)$/u, /^(?:two|so|more)(?![\p{L}\p{N}])/u],
  [/./u, /^so(?![\p{L}\p{N}])/u],
]);

/** Does this "or" only widen one figure or one state, and so name no second event? */
function widensOneThing(before, after) {
  if (ONE_THING.some(([ahead, behind]) => ahead.test(before) && behind.test(after))) return true;
  if (FIGURE_RIGHT_BEFORE.test(before) && (MORE_OR_LESS.test(after) || BEGINS_WITH_FIGURE.test(after))) return true;
  const compared = ANY_COMPARED.exec(after);
  return compared !== null && FIGURE_NEAR_BEFORE.test(before) && STANDS_ALONE.test(compared.groups.rest);
}

// "flat or lower", "unchanged or fall", "do not grow, or decline": one state, said by its two halves
const GROWS = 'grow|rise|increase|improve|climb|gain';
const FLAT = `flat|unchanged|steady|level|stable|the same|zero|negative|stall|stalls|stagnate|stagnates|no growth|(?:not|no longer|never|cannot|fail to|fails to) (?:${GROWS})|(?:stop|stops) (?:growing|rising|increasing|improving|climbing)`;
const LOWER = 'lower|down|falling|declining|shrinking|weaker|smaller|slower|worse|less|fewer|negative|below|fall|falls|decline|declines|drop|drops|shrink|shrinks|sink|sinks|slip|slips|slide|slides|decrease|decreases|contract|contracts';
const JOINS_A_STATE = '(?:(?:they|it|even|then|is|are|be|was|were|do|does|stay|stays|remain|remains|hold|holds|go|goes|end|ends|come in|comes in) )*';
/** What may follow the second half: the line's end, a mark, or what it is measured by. "Or fall short of its forecast" and "or drops its dividend" are things of their own. */
const HALF_ENDS = '(?=$|[^\\p{L}\\p{N} ]| (?:than|from|in|by|for|over|at|on|after|before|during|within|as|when|while|since|compared|versus|again|further|year|quarter)(?![\\p{L}\\p{N}]))';
const FLAT_OR_LOWER = Object.freeze([
  [new RegExp(`(?:${START}(?:${FLAT})|n't (?:${GROWS}))$`, 'u'), new RegExp(`^${JOINS_A_STATE}(?:${LOWER})${HALF_ENDS}`, 'u')],
  [new RegExp(`${START}(?:${LOWER})$`, 'u'), new RegExp(`^${JOINS_A_STATE}(?:${FLAT}|(?:do|does)n't (?:${GROWS}))${HALF_ENDS}`, 'u')],
]);

/** Each "or" of a line that joins two things: 'state' for "flat or lower", else 'event'. One that only widens a figure is left out. */
function joinsIn(text) {
  const line = openWordingOf(text);
  return [...line.matchAll(OR)].flatMap((m) => {
    const before = line.slice(0, m.index).replace(/[\s,]+$/, '');
    const after = line.slice(m.index + 2).trimStart();
    if (widensOneThing(before, after)) return [];
    return [FLAT_OR_LOWER.some(([ahead, behind]) => ahead.test(before) && behind.test(after)) ? 'state' : 'event'];
  });
}

/** Does this line join two events, or two things one event is about, with "or"? */
export const namesTwoEvents = (text) => joinsIn(text).includes('event');

/** A clause that says a thing does not grow holds both halves of "flat or lower". */
const DOES_NOT_GROW = new RegExp(`(?:${START}(?:no|not|never|cannot|stop|stops|fail|fails|without)|n't)(?: [^ ]+){0,4}? (?:more|better|higher|bigger|larger|growth|${GROWS}|grows|growing|rises|rising|increases|increasing|improves|improving|climbs|climbing|gains)${END}`
  + `|${START}(?:flat|unchanged|the same|steady|stalls?|at best)${END}`, 'u');

/** Does the stored test join two things with "or", and the clause keep only one of them? */
export function dropsOneOfTwo(clause, storedText) {
  const stored = joinsIn(storedText);
  if (stored.length === 0 || joinsIn(clause).length > 0) return false;
  return stored.includes('event') || !DOES_NOT_GROW.test(openWordingOf(clause));
}

// ── (j) a deadline that loses its day ────────────────────────────────────────

const NOT_DONE = 'un(?:approved|sold|signed|opened|finished|built|paid|licensed|cleared|filled|named|resolved|settled|delivered|launched)';
const NOT_HAPPENED = new RegExp(`${START}(?:not|never|no(?! longer)|none|nothing|nobody|without|cannot|fails?|failed|failing|unable|yet|still|stays?|remains?|awaits?|waits?|waiting|lacks?|pending|missing|${NOT_DONE})${END}|n't${END}`, 'iu');
/** "Has not", said of a time that is written in the stored test's own day alone. */
const HAS_NOT_YET = /(?<![\p{L}\p{N}])(?:(?:has|have|had) (?:still )?(?:not|no)|(?:has|have|had)n't|yet to|not yet|still not)(?![\p{L}\p{N}])/iu;
/** A "not" that only measures: "do not grow", "sells no more". What it says may be left without its time: nothing is waited for. */
const ONLY_MEASURES = new RegExp(`(?:${START}(?:not|never|no|cannot|fail|fails|without)|n't)(?: [^ ]+){0,4}? (?:${GROWS}|grows|grown|growing|growth|rises|rising|risen|increases|increased|improves|improved|climbs|gains|gained|more|less|fewer|higher|lower|better|worse|bigger|larger|smaller|`
  + `fall|falls|fallen|drop|drops|decline|declines|shrink|shrinks|beat|beats|exceed|exceeds|top|tops)${END}`, 'u');
const MONTH = `(?:${MONTHS.join('|')})`;
/** A day or a month, as it is written: "June 30", "30 June 2027", "June". */
const A_DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}|${MONTH}(?:\\s+\\d{1,2}(?:st|nd|rd|th)?)?)(?:,?\\s+(?:19|20)\\d\\d)?`;
const A_TIME = [
  '\\d{4}-\\d{2}-\\d{2}', '(?:19|20)\\d\\d', A_DATE, WEEKDAY_NAMES.join('|'), SEASONS,
  '(?:early|late|mid)', '(?:year|month|week|season)(?:[\\s-]+end)?', '(?:end|start|beginning|middle|close)',
  '(?:first|second|third|fourth|final|last|next|this|that|coming|following)\\s+(?:half|quarter|day|week|month)',
  'q[1-4]', 'h[12]', 'christmas', 'holidays?', 'deadline', `(?:\\d+|one|a|an|${COUNT_WORDS})\\s+(?:days?|weeks?|months?|years?)`,
  // a report that is named by its time: "by its next report". "Not boosted by new results" is a cause, and no time
  `(?:next|coming|following|first|second|third|fourth|annual|yearly|quarterly|full[\\s-]year|half[\\s-]year|year[\\s-]end|${SEASONS}|${MONTH})\\s+(?:\\p{L}+\\s+)?(?:report|results)`,
].join('|');
const POINTED = '(?:(?:the|its|their|this|next|that)\\s+)*';
const ANY_REPORT = '(?:\\p{L}+\\s+)?(?:report|results)';
const ABOUT = '(?:about\\s+|around\\s+)?';
const BY_A_TIME = new RegExp(`${START}(?:(?:by|before|(?:until|till)(?:\\s+after)?|within|through|as\\s+of|ahead\\s+of|prior\\s+to|no\\s+later\\s+than|in\\s+time\\s+for)\\s+${ABOUT}${POINTED}(?:${A_TIME})`
  + `|(?:before|until|till|as\\s+of|ahead\\s+of|prior\\s+to|no\\s+later\\s+than|in\\s+time\\s+for)\\s+${POINTED}${ANY_REPORT})${END}`, 'giu');
/** "On June 30", "at its next report", "this year", "90 days after the filing". "Than in the year before" is what a thing is measured against. */
const AT_A_TIME = new RegExp(`(?<!than\\s)${START}(?:(?:on|at|in|during|come|over|for)\\s+${ABOUT}${POINTED}(?:${A_TIME}|${ANY_REPORT})${END}(?!\\s+(?:before|earlier|ago|prior)${END})`
  + `|(?:this|next)\\s+(?:year|month|week|season|half|quarter|${SEASONS})${END}|(?:\\d+|one|a|${COUNT_WORDS})\\s+(?:days?|weeks?|months?|years?)\\s+(?:after|from|later|on)${END})`, 'iu');
/** "June 30 passes without approval", "the June 30 deadline for the filter passes with no word". */
const TIME_RUNS_OUT = new RegExp(`${START}(?:${A_TIME})(?:\\s+(?:deadline|date|cutoff)(?:\\s+(?:for|to|on|of)(?:\\s+[^\\s]+){1,6}?)?)?\\s+(?:pass|passes|passed|has\\s+passed|(?:comes|came)(?=\\s+(?:and|but|with|without)${END})|goes\\s+by|arrives|arrived|ends|ended|expires|expired|lapses|lapsed|is\\s+over|runs\\s+out)${END}`, 'iu');
const MISSES_A_DEADLINE = new RegExp(`${START}miss(?:es|ed)?(?:\\s+[^\\s]+){0,5}?\\s+(?:deadline|cutoff|due\\s+date|target\\s+date)${END}`, 'iu');
/** The same said without a "not": "opens after June 30", "delays its ferry until 2028". */
const LATER_THAN = new RegExp(`${START}(?:after|(?:later|longer)\\s+than|no\\s+(?:sooner|earlier)\\s+than|past|beyond)\\s+${ABOUT}${POINTED}(?:(?:end|start|beginning|middle)\\s+of\\s+)?(?:${A_DATE}|\\d{4}-\\d{2}-\\d{2}|(?:19|20)\\d\\d)${END}`, 'iu');
const PUT_OFF = new RegExp(`${START}(?:delays?|delayed|postpones?|postponed|puts?\\s+off|push(?:es|ed)?|slips?|slipped)(?:\\s+[^\\s]+){0,8}?\\s+(?:to|into|(?:until|till)(?:\\s+after)?)\\s+${ABOUT}${POINTED}(?:${A_TIME})${END}(?!\\s+levels?${END})`, 'iu');
/** A time said in words alone, in the clause. "Do not fall" holds no season. */
const TIME_SAID = words('years?|months?|weeks?|days?|seasons?|(?:some|a long) time|a while|meetings?|hearings?|votes?|spring|summer|autumn|winter|(?:by|before|until|till|this|next|last) (?:the )?fall(?! (?:in|of|from|to) )|in the fall(?! (?:in|of|from|to) )|quarters?|reports?|results|deadlines?|christmas|holidays?|schedule|on time|in time|as planned|as promised', 'iu');
const holdsYear = (n) => n.figures.some((f) => f.year);

/** How exactly the stored test gives the time something has not happened by: 'day', 'month', 'year' or 'words'; null when it gives none. */
function deadlineOf({ text, day = null }) {
  const line = textOf(text);
  // the time as it is written: from the word that begins it to the next comma, semicolon or joining word
  const exactly = (at) => {
    const said = numbersIn(line.slice(at).split(/[;]|,(?!\s*(?:19|20)\d\d)|\s(?:and|or|but|which)\s/iu)[0]);
    if (said.days.length > 0) return 'day';
    if (said.months.length > 0) return 'month';
    return holdsYear(said) ? 'year' : 'words';
  };
  const not = NOT_HAPPENED.exec(line);
  const later = LATER_THAN.exec(line) ?? PUT_OFF.exec(line);
  if (not === null) return later !== null ? exactly(later.index) : MISSES_A_DEADLINE.test(line) ? exactly(0) : null;
  const measures = ONLY_MEASURES.test(openWordingOf(line));
  // before a "not" that only measures, a time counts where it begins the line or is a day
  const by = [...line.matchAll(BY_A_TIME)].find((m) => m.index > not.index || !measures || m.index === line.search(/[\p{L}\p{N}]/u) || exactly(m.index) === 'day');
  const at = TIME_RUNS_OUT.exec(line) ?? by ?? (measures ? null : AT_A_TIME.exec(line)) ?? later;
  if (at) return exactly(at.index);
  if (MISSES_A_DEADLINE.test(line)) return exactly(0);
  // the time stands in the stored test's own day alone
  if (day !== null && HAS_NOT_YET.test(line)) return 'day';
  // a date test, or a day that stands another way ("at its June 30 meeting"): the clause has to say some time
  return !measures && (day !== null || numbersIn(line).days.length > 0) ? 'words' : null;
}

/** Does the clause say that something has not happened, and leave out the time the stored test gives it? */
export function losesItsDeadline(clause, { text, day = null }) {
  if (!NOT_HAPPENED.test(clause)) return false;
  const exact = deadlineOf({ text, day });
  if (exact === null) return false;
  const said = numbersIn(clause);
  if (exact === 'day') return said.days.length === 0;
  if (exact === 'month') return said.months.length === 0;
  if (exact === 'year') return !holdsYear(said);
  return !TIME_SAID.test(clause) && said.months.length === 0 && !holdsYear(said);
}

// ── (e) one quarter is three months, one year is twelve ──────────────────────

const ORDER_OF = Object.freeze({ first: 1, opening: 1, second: 2, third: 3, fourth: 4, final: 4, closing: 4, last: 4 });
const YEAR_AFTER_OF = '(?:(?:the|its|their|this|last|next|that|each) )?(?:(?:fiscal|calendar|financial|business|full) )*(?:year|(?:19|20)\\d\\d|fy ?\\d+|fiscal)';
const FROM_THE_SECOND_ON = 'second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth';
const ONE_MORE = '(?:another|one more|a further|an extra|an additional)';
/** What stands after "a third quarter" when it is one more of a row. "A third quarter loss" is a loss of the third quarter. */
const OF_A_ROW = '(?=$|[^\\p{L}\\p{N} ]| (?:of|with|without|in|as|and|or|but|after|because|while|when|on|from|than|to|at|by|for|that|since)(?![\\p{L}\\p{N}]))';
const COUNTS_QUARTERS = new RegExp([
  `${START}quarters${END}`, `${START}in a row${END}`, `${START}quarter (?:running|after quarter|by quarter)${END}`,
  // one more of a row: "for another quarter", "for a second quarter", "for the second quarter in two years"
  `${START}${ONE_MORE} (?:[\\p{L}]+ )?quarter${END}`, `${START}a (?:${FROM_THE_SECOND_ON}) (?:[\\p{L}]+ )?quarter${OF_A_ROW}`,
  `${START}(?:${FROM_THE_SECOND_ON}) (?:[\\p{L}]+ )?quarter (?:in (?:(?:a|one|the|its|last|past|less|under|than|about|\\d+|${COUNT_WORDS}) )*(?:years?|months?)|in (?:\\d{1,2}|${COUNT_WORDS})|since|ever|that|without)${END}`,
  `${START}for (?:the|its) (?:${FROM_THE_SECOND_ON}) (?:[\\p{L}]+ )?quarter this year${END}`,
  `${START}(?:each|every|either|several|few|many|multiple|both|some|${COUNT_WORDS}) (?:[\\p{L}]+ )?quarter${END}`,
  `${START}(?:straight|consecutive|successive|back to back) (?:[\\p{L}]+ )?quarter${END}`,
  `${START}(?:q[1-4]|[1-4]q)\\S* ?(?:and|or|to|through|,|/|&) ?(?:the |in )?(?:q[1-4]|[1-4]q)`,
  `${START}(?:first|second|third|fourth) ?(?:and|or|to|through|,|/|&) ?(?:the |in the )?(?:first|second|third|fourth) (?:fiscal )?quarter${END}`,
].join('|'), 'u');
const QUARTER_BY_NUMBER = new RegExp(`${START}(?:q([1-4])(?!\\d(?!\\d))|([1-4])q)`, 'gu');
const QUARTER_BY_NAME = new RegExp(`${START}(first|second|third|fourth|final) (?:fiscal |calendar |financial )?quarter${END}(?! (?:since|that|ever|without|in (?!(?:19|20)\\d\\d|fiscal|the )|of (?!${YEAR_AFTER_OF})))`, 'gu');
const LAST_OF_A_YEAR = new RegExp(`${START}last quarter of ${YEAR_AFTER_OF}`, 'u');

/** Does a stored line speak of a single quarter of a year? A count of quarters is none, and so is a fourth part ("a quarter of its shops"). */
function speaksOfOneQuarter(stored) {
  if (COUNTS_QUARTERS.test(stored)) return false;
  if (stored.search(QUARTER_BY_NUMBER) >= 0) return true;
  return [...stored.matchAll(new RegExp(`${START}quarter(ly)?${END}`, 'gu'))].some((m) => {
    if (m[1] !== undefined) return true;
    const before = stored.slice(0, m.index).trimEnd();
    const after = stored.slice(m.index + m[0].length);
    if (/^ of /.test(after) && !new RegExp(`^ of ${YEAR_AFTER_OF}`, 'u').test(after)) return false;
    if (/^ (?:points?|percent|miles?|hours?|inch|pounds?|tons?)(?![\p{L}\p{N}])/u.test(after)) return false;
    if (!/(?:^| )(?:a|one|another)$/.test(before)) return true;
    // "a quarter" is a fourth part unless a word beside it says it is a time
    if (/(?:^| )(?:in|for|during|within|after) (?:a|one|another)$/.test(before) || /^ (?:earlier|ago|before|later|prior)(?![\p{L}\p{N}])/u.test(after)) return true;
    return /^ (?:with|without|in which|when|where)(?![\p{L}\p{N}])/u.test(after) && /(?:^| )(?:reports?|reported|has|have|had|posts?|posted|sees?|saw|records?|ends?|suffers?) (?:a|one)$/.test(before);
  });
}

/** The quarters of a year a stored line names by their place: 1 to 4. */
function quartersNamed(stored) {
  const named = new Set([...stored.matchAll(QUARTER_BY_NUMBER)].map((m) => Number(m[1] ?? m[2])));
  for (const m of stored.matchAll(QUARTER_BY_NAME)) named.add(ORDER_OF[m[1]]);
  if (LAST_OF_A_YEAR.test(stored)) named.add(4);
  return named;
}

/** Words that hold "year" or "fiscal" and speak of less than a year. They are taken out before the line is read. */
const PART_OF_A_YEAR = new RegExp([
  `${START}(?:half|halves|quarter|end|start|beginning|middle|rest|part|parts|remainder|months?|weeks?|days?|close|turn|time) of (?:(?:the|its|their|this|last|next|that|a|each|every) )?(?:(?:fiscal|calendar|financial|business|full) )*year${END}`,
  `${START}(?:half|mid|part|new) year${END}`, `${START}year (?:end|to date)${END}`, `${START}year's (?:first|second|third|fourth|last|final)${END}`,
  `${START}fiscal (?=(?:first|second|third|fourth|q[1-4]|quarter|half))`, `(?<=(?:first|second|third|fourth) )fiscal (?=quarter)`,
].join('|'), 'gu');
const COUNTS_YEARS = new RegExp([
  `${START}years${END}`, `${START}in a row${END}`, `${START}year (?:after|by) year${END}`, `${START}multi ?year${END}`,
  `${START}(?:${ONE_MORE}|${FROM_THE_SECOND_ON}) (?:(?!(?:quarter|half|month|week) )[\\p{L}]+ )?year${END}`,
  `${START}(?:each|every|several|few|many|multiple|both|straight|consecutive|successive|\\d{1,2}|${COUNT_WORDS}) year${END}`,
  '(?:19|20)\\d\\d (?:and|or|to|through) (?:fiscal )?(?:19|20)\\d\\d',
].join('|'), 'u');
const ONE_YEAR = words('year|yearly|annual|annually|fiscal');
/** A year that something is only measured against. */
const YEAR_BEFORE = [
  `${START}(?:(?:a|one|the|its) )?(?:fiscal |full |whole )?year (?:before|earlier|ago|prior|previously)${END}`, `${START}(?:last|prior|previous|preceding|earlier) (?:fiscal |full |calendar )?year${END}`,
  `${START}year (?:over|on|to) year${END}`,
].join('|');
const MEASURED_BY_A_YEAR = new RegExp(YEAR_BEFORE, 'u');
const EACH_YEAR_BEFORE = new RegExp(YEAR_BEFORE, 'gu');
/** The same said of the whole year: "than the year before", "than last year". */
const THE_WHOLE_YEAR_BEFORE = new RegExp(`${START}(?:(?:the|its) (?:fiscal |full |whole )?year (?:before|earlier|prior)|(?:last|prior|previous|preceding) (?:fiscal |full |calendar )?year)${END}`, 'u');
const MEASURED_BY_A_QUARTER = new RegExp([
  `${START}quarter (?:before|earlier|ago|prior|previously)${END}`, `${START}(?:prior|previous|preceding|earlier) (?:fiscal )?quarter${END}`, `${START}last (?:fiscal )?quarter${END}(?! of )`,
  `${START}quarter (?:over|on|to) quarter${END}`, `${START}sequential(?:ly)?${END}`, `${START}the one before${END}`,
].join('|'), 'u');
/** "Its quarterly report" names a report. What the line says there may be of the year. */
const REPORT_OF_A_QUARTER = new RegExp(`${START}(?:quarterly|q[1-4]|(?:(?:first|second|third|fourth|${MONTHS.join('|')}) )?quarter(?:'s)?) (?:(?:earnings|sales|profit|trading|financial) )?(?:reports?|results|updates?|filings?|calls?|statements?|numbers|figures)${END}`, 'gu');
/** A stretch that is neither a quarter nor a year. */
const ANOTHER_STRETCH = words('months?|monthly|weeks?|weekly|weekends?|days?|daily|(?:first|second|last|next|this|that|its|the) half|half year|half yearly|h[12]');
const MONTH_OR_SEASON = words(`${MONTHS.join('|')}|spring|summer|autumn|winter|holidays?`);

/**
 * May the plain line write this stretch for the stored line's own? `compared`: it is written as a point a thing is
 * measured against ("than twelve months before"); `whole`: as the whole stretch before ("than in the twelve months before").
 */
function allowsStretch(count, { place, compared, whole }, stored) {
  const told = stored.replace(REPORT_OF_A_QUARTER, ' report');
  const [quarter, quarterOfReport] = [speaksOfOneQuarter(told), speaksOfOneQuarter(stored)];
  const year = ONE_YEAR.test(told.replace(PART_OF_A_YEAR, ' ').replace(EACH_YEAR_BEFORE, ' '));
  if (count === 'three') {
    if (COUNTS_QUARTERS.test(stored)) return false;
    if (compared) return MEASURED_BY_A_QUARTER.test(stored);
    if (ANOTHER_STRETCH.test(told) || !(quarter || (quarterOfReport && !year && !MONTH_OR_SEASON.test(told)))) return false;
    return place === undefined || quartersNamed(stored).has(ORDER_OF[place]);
  }
  if (COUNTS_YEARS.test(stored)) return false;
  if (compared && !whole && MEASURED_BY_A_YEAR.test(stored)) return true;
  if (quarter || COUNTS_QUARTERS.test(told) || ANOTHER_STRETCH.test(told)) return false;
  // where a year is only what the event is measured against, any shorter time the line names is the event's own
  return year || (THE_WHOLE_YEAR_BEFORE.test(stored) && !quarterOfReport && !MONTH_OR_SEASON.test(told));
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
  const stored = openWordingOf(storedText);
  const own = textOf(line);
  const answers = new Map();
  return own.replace(STRETCH, (written, place, gap, count, at) => {
    // the few words beside it say how it is written; each way of writing it is asked once
    const compared = /^ ?months? (?:before|earlier|ago|prior|previously)(?![\p{L}\p{N}])/u.test(openWordingOf(own.slice(at + written.length, at + written.length + 40)));
    const whole = /(?:^| )(?:the|those|these|its)$/u.test(openWordingOf(own.slice(Math.max(0, at - 20), at)));
    const way = [count.toLowerCase(), place?.toLowerCase(), compared, whole];
    const key = way.join(' ');
    if (!answers.has(key)) answers.set(key, allowsStretch(way[0], { place: way[1], compared, whole }, stored));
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
  return [...openWordingOf(line).matchAll(new RegExp(`${START}(three|3|twelve|12) months?${END}`, 'gu'))].some(([, count]) => {
    const three = count === 'three' || count === '3';
    if (new RegExp(`${START}(?:${three ? 'three|3' : 'twelve|12'}) months?${END}`, 'u').test(stored)) return false;
    return (three ? COUNTS_QUARTERS : COUNTS_YEARS).test(stored);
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
const TO_LAST = /(?:^| )(?:not|to|will|can|could|would|should|may|might|must|cannot|\S+n't|\S+'ll)$/u;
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

/** What a part is called, and how many make the whole. "Half" is a number in words already (numbers.js); "second" is never a part. */
const PART_OF = new Map([
  ['third', 3], ['fourth', 4], ['fifth', 5], ['sixth', 6], ['seventh', 7], ['eighth', 8], ['ninth', 9], ['tenth', 10], ['eleventh', 11], ['twelfth', 12],
  ['thirteenth', 13], ['fourteenth', 14], ['fifteenth', 15], ['sixteenth', 16], ['seventeenth', 17], ['eighteenth', 18], ['nineteenth', 19],
  ['twentieth', 20], ['thirtieth', 30], ['fortieth', 40], ['fiftieth', 50], ['hundredth', 100], ['thousandth', 1000], ['millionth', 1e6],
]);
/** After "a third", one of these says that a thing is counted in a row, whatever the thing: "a third straight drop", "a third new yard". */
const COUNTED_SO = new Set(['straight', 'consecutive', 'successive', 'new', 'big', 'major', 'large', 'small', 'separate']);
/** What is counted in a row: after "a third", one of these says a place and no part. A drop, a cut or a stake may be either, and is not here. */
const COUNTED = new Set([
  'plant', 'factory', 'mill', 'mine', 'yard', 'site', 'store', 'shop', 'warehouse', 'office', 'branch', 'building', 'home', 'hotel', 'hospital', 'clinic', 'school',
  'restaurant', 'airport', 'terminal', 'port', 'ship', 'plane', 'jet', 'train', 'truck', 'car', 'engine', 'rocket', 'satellite', 'reactor', 'well', 'rig', 'field',
  'line', 'product', 'model', 'version', 'generation', 'brand', 'drug', 'medicine', 'vaccine', 'shot', 'dose', 'trial', 'test', 'study', 'phase', 'stage', 'round',
  'step', 'attempt', 'try', 'launch', 'flight', 'delay', 'recall', 'strike', 'outage', 'fire', 'crash', 'accident', 'breach', 'leak', 'fine', 'lawsuit', 'case',
  'hearing', 'vote', 'bid', 'offer', 'deal', 'contract', 'order', 'customer', 'client', 'buyer', 'supplier', 'partner', 'rival', 'owner', 'investor', 'lender', 'bank',
  'country', 'state', 'city', 'town', 'market', 'region', 'team', 'unit', 'group', 'chief', 'boss', 'leader', 'year', 'month', 'week', 'day', 'season', 'summer',
  'winter', 'time', 'place', 'spot', 'party', 'person', 'game', 'film', 'movie', 'show', 'book', 'album', 'report', 'update', 'review', 'warning', 'notice', 'loan',
]);
/** What may stand right after such a thing: a joining or a helping word. Any other word may be the thing itself: "a third market value", "a third order book". */
const AFTER_A_THING = new Set([
  'in', 'on', 'at', 'for', 'by', 'to', 'from', 'of', 'off', 'with', 'without', 'after', 'before', 'until', 'since', 'during', 'within', 'under', 'over', 'near', 'into', 'as', 'than', 'and', 'or', 'but', 'that',
  'which', 'who', 'where', 'when', 'while', 'if', 'because', 'is', 'was', 'has', 'had', 'does', 'did', 'will', 'would', 'can', 'could', 'may', 'might', 'must', 'cannot', 'never', 'not', 'still', 'also', 'again', 'soon',
  'late', 'early', 'later', 'earlier', 'too', 'there', 'this', 'online', 'abroad', 'instead', 'yet', 'now', 'down', 'up', 'out', 'away', 'back',
]);
/** What may stand before "a third plant" where the plant is what does the thing, so a word that ends like a verb may follow it: the line's start or a joining word. */
const BEGINS_A_SAYING = new Set(['', ',', ';', 'and', 'or', 'but', 'when', 'while', 'as', 'if', 'after', 'before', 'because', 'that', 'until', 'since', 'once', 'where']);
/** ... and where it is asked about: "does a third plant open". */
const ASKS = new Set(['does', 'did', 'will', 'can', 'could', 'would', 'may', 'might', 'has', 'is', 'was']);
const NEVER_ITS_VERB = new Set(['value', 'base', 'range', 'traffic', 'share', 'shares', 'sales', 'price', 'prices', 'volume', 'volumes', 'count', 'space', 'area', 'size', 'cost', 'costs', 'spending', 'revenue', 'income', 'profit', 'profits', 'demand', 'output', 'capacity', 'portfolio', 'fleet', 'network', 'budget', 'backlog', 'pipeline', 'staff', 'lines', 'losses']);
/** Words that take an amount: "sales fall a third". */
const CHANGES_BY = new Set(['fall', 'falls', 'fell', 'falling', 'drop', 'drops', 'dropped', 'decline', 'declines', 'declined', 'shrink', 'shrinks', 'shrank', 'sink', 'sinks', 'slip', 'slips', 'slide', 'slides', 'rise', 'rises', 'rose', 'grow', 'grows', 'grew', 'climb', 'climbs', 'jump', 'jumps', 'down', 'up', 'lower', 'higher']);
/** A word that makes what follows a part, whatever stands after it: "one third", "every third". */
const PART_SAID_BEFORE = new Set(['one', 'every']);
/** A word after which it is a part, unless what follows is counted in a row: "a third", "another third", "the last third". */
const PART_OR_PLACE_AFTER = new Set(['a', 'an', 'another', 'full', 'good', 'mere', 'further', 'extra', 'whole', 'entire', 'top', 'bottom', 'upper', 'lower', 'middle', 'first', 'second', 'last', 'final', 'other', 'remaining']);
const COUNT_VALUES = new Map(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'].map((w, i) => [w, i]));
const WORDS_THAT_COMPARE = words('of|fewer|less|more|lower|higher|smaller|larger|bigger|cheaper|slower|faster|shorter|longer|below|above|off|as');
/** "Two quarters of its fiscal year" is a count of quarters, and no part of a whole. */
const OF_A_YEAR = new RegExp(`^${YEAR_AFTER_OF}${END}`, 'u');

/** Is "third" at this place, after "a", certainly a place in a row? */
function isPlaceInARow(tokens, i) {
  const [ahead, thing, next] = [tokens[i - 2] ?? '', tokens[i + 1] ?? '', tokens[i + 2] ?? ''];
  if (COUNTED_SO.has(thing)) return true;
  if (!COUNTED.has(thing) || CHANGES_BY.has(ahead)) return false;
  if (next === '' || /^[^\p{L}\p{N}]$/u.test(next) || AFTER_A_THING.has(next)) return true;
  if (NEVER_ITS_VERB.has(next)) return false;
  return ASKS.has(ahead) || (BEGINS_A_SAYING.has(ahead) && /(?:[^s]s|ed)$/u.test(next));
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
    const certain = after === '' || /^[^\p{L}\p{N}]$/u.test(after) || WORDS_THAT_COMPARE.test(after);
    if (token === 'quarter') {
      const time = after === 'of' && OF_A_YEAR.test(tokens.slice(i + 2, i + 6).join(' '));
      if ((before === 'a' || before === 'one') && !time && (WORDS_THAT_COMPARE.test(after) || tokens[i - 2] === 'by')) found.push(part);
      return;
    }
    if (PART_SAID_BEFORE.has(before)) { found.push(part); return; }
    if (PART_OR_PLACE_AFTER.has(before)) {
      const place = isPlaceInARow(tokens, i) || (after !== '' && words(`${escapeRe(token)} ${escapeRe(after)}`).test(heldWords) && !WORDS_THAT_COMPARE.test(after));
      if (sure ? certain : !place) found.push(part);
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

/** Does the plain line keep each part of a whole the stored line says in words? A part is a number, for the row as for the refusal. */
export function keepsParts(line, storedText) {
  const wrote = partsIn(line, { sure: false, heldWords: openWordingOf(storedText) });
  return partsIn(storedText, { sure: true }).every((h) => wrote.some((p) => samePart(h, p)));
}
