// api/_utils/sharedResearch/formWords.js
//
// The research form, slice A (beta task 1.2) — THE FORM PATH'S OWN WORD RULES, pure. The builder's rules
// (thesisWords.js, stepSchema.js) are untouched; the form calls them where they fit and narrows only these two:
//
//   - FORM_NAMES_A_PRICE (fault 3, ruling R5): "names a price" means a PRICE TARGET — a forecast level for the stock —
//     never the words "share price" and never a business figure such as the player's own "$10 billion". The builder's
//     NAMES_A_PRICE also guards the builder's wrong-if, so it does not change; the form hands this one to
//     investigationQuestion.js proposedQuestionOf (its `form` option) and to its own wrong-if check.
//   - POINTS_BACK (fault 6): a sentence that points back at another ("both", "the two", "these three"). When a field
//     loses a sentence, a later sentence of that field that points back goes too.
//
// And two the builder has no word for, used on the form path only (review A3, A14):
//
//   - FORM_CONFIDENCE (rule 5, "no confidence words"): "definitely", "surely", "is bound to", "a sure thing".
//   - FORM_RELATIVE_DATE (rule 6, code sets every date): "tomorrow", "next Tuesday", "in two weeks" in a line where code
//     sets the date (what the next check looks at). A month, a quarter or a year is a report's period, not a check date.

/** A dollar amount's digits: no digit follows it ("$200", "$1,250.50"). */
const AMOUNT = String.raw`\d[\d,]*(?:\.\d+)?(?!\d|[.,]\d)`;
/** Not a business figure: no "billion" or "million" after it or after the range it begins ("$10 billion", "$23-24 billion"). */
const NOT_BIG = String.raw`(?!\s*(?:(?:-|\u2013|to)\s*\$?\d[\d,]*(?:\.\d+)?\s*)?(?:billion|million|trillion|thousand|bn|mn|[bmkt])\b)`;
/**
 * Not a unit price: no "a barrel", "an ounce", "per megawatt-hour", "each", "apiece" or "/MWh" after it — a commodity's,
 * a product's or a contract's price, never the stock's (review R2-2). "a share" and "per share" are the stock's own; "a
 * year from now" is a time, not a unit.
 */
const NOT_UNIT = String.raw`(?!\s*(?:(?:a|an|per|every)\s+(?!shares?\b|(?:years?|months?|weeks?)\s+(?:from|later|out)\b)[a-z]|each\b|apiece\b|\/\s*[a-z]))`;
/** A dollar level: "$200", "500 dollars" — never a business figure ("$10 billion") or a unit price ("$60 a barrel"). */
const LEVEL = String.raw`(?:\$\s?${AMOUNT}${NOT_BIG}|\b${AMOUNT}\s+dollars?\b)${NOT_UNIT}`;
/** A business measure a dollar level may belong to ("Will Deere's dividend reach $2?" is a figure, not a price). */
const MEASURE = String.raw`(?:revenues?|sales|earnings|eps|dividends?|payouts?|profits?|income|margins?|capex|spending|budgets?|costs?|fees?|wages?|salar(?:y|ies)|contracts?|agreements?|awards?|grants?|loans?|bonds?|orders?|backlog|deals?|valuation|cash|debt|investments?|funding|bills?|tariffs?|rents?|subscriptions?)`;
/** A commodity or a market price a dollar level may belong to ("Oil falls below $60", "Bitcoin tops $100,000"). */
const COMMODITY = String.raw`(?:oil|crude|brent|wti|gas|gasoline|diesel|fuel|gold|silver|copper|lithium|uranium|nickel|steel|aluminium|aluminum|wheat|corn|soybeans?|coffee|cocoa|sugar|cattle|eggs?|power|electricity|memory|dram|nand|bitcoin|ether|ethereum|prices?|values?|rates?)`;
/** Words between a subject and its verb ("Oil prices could still drop below $60"). */
const AUX = String.raw`(?:can|could|will|would|might|may|should|must|to|ever|finally|again|soon|also|still|likely|not|never|has|have|had|just|already)`;
/** A verb that takes a level directly ("reach $200", "hit $200") or through a preposition ("drops below $300"). */
const TO_LEVEL = String.raw`(?:reach(?:es|ed|ing)?|hits?|hitting|tops?|topping|cross(?:es|ing)?|exceeds?|exceeding|surpass(?:es|ing)?|worth|(?:(?:get|gets|getting|go|goes|going|come|comes|coming|bounces?|bouncing)\s+back|gets?|getting|got|returns?|returning|recovers?|recovering|rebounds?|rebounding|rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|sinks?|sinking|slides?|sliding|tumbles?|tumbling|plunges?|plunging|jumps?|jumping|surges?|surging|soars?|soaring|rall(?:y|ies|ying)|doubl(?:e|es|ed|ing)|tripl(?:e|es|ed|ing)|halv(?:e|es|ed|ing)|heads?|heading|moves?|moving|trades?|trading|closes?|closing|stays?|staying|holds?|holding|ends?|ending|finish(?:es|ing)?|go|goes|going|be|is|are|was|were|breaks?|breaking)\s+(?:back\s+)?(?:to|toward|towards|above|below|past|beyond|under|over|at|near|around|through))`;
/** A verb that moves something else to a level ("Will AI sales take Nvidia to $200?"). */
const TAKE_TO = String.raw`(?:takes?|taking|took|lifts?|lifting|lifted|push(?:es|ed|ing)?|sends?|sending|sent|drives?|driving|drove)`;

/**
 * A price target named as such; a dollar level the stock, its shares or its price is said to reach, trade at, cross
 * or move to ("Will Nvidia's stock reach $200?", "Could the shares climb to $150?", "trade above $50"); a dollar level
 * any subject is said to reach or move to, unless that subject is a business measure, a commodity or a market price
 * ("Will Nvidia reach $200?", "Deere drops below $300", "After strong earnings, can Deere get back to $500?" — reviews
 * A4, R2-1; never "Oil prices drop below $60", "Deere's dividend could reach $2" — R2-2); a stock at a dollar level ("a
 * $300 stock"); or something said to take the stock to one ("take Nvidia to $200"). A unit price ("$80 a barrel",
 * "$100 per megawatt-hour") and a business figure ("$10 billion") are never a level.
 */
export const FORM_NAMES_A_PRICE = new RegExp([
  String.raw`\bprice\s+targets?\b|\btarget\s+price\b|\bprice\s+objective\b`,
  String.raw`\b(?:stock|shares?|share\s+price|stock\s+price|price)\b[^.!?]{0,40}?\b(?:reach(?:es|ing)?|hits?|hitting|trades?\s+(?:at|above|below|near)|trading\s+(?:at|above|below|near)|(?:rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|goes|going|go|heads?|heading|moves?|moving|jumps?|surges?|sinks?|tops?|doubles?|doubling|triples?|tripling)\s+(?:to|toward|towards|above|below|past|beyond|under|over)|above|below|under|over)\s+(?:\$\s?${AMOUNT}|\b${AMOUNT}\s+dollars?\b)${NOT_UNIT}`,
  String.raw`(?<!\b(?:${MEASURE}|${COMMODITY})(?:\s+per\s+share)?\s+(?:${AUX}\s+)*)\b${TO_LEVEL}\s+${LEVEL}`,
  String.raw`\ba\s+\$\s?${AMOUNT}${NOT_BIG}\s+(?:stock|share)\b`,
  String.raw`\b${TAKE_TO}\s+(?!(?:\S+\s+){0,2}(?:${MEASURE}|${COMMODITY})\b)(?:\S+\s+){1,3}?(?:back\s+)?(?:to|toward|towards|above|past|beyond|below|under)\s+${LEVEL}`,
].join('|'), 'i');

/** Confidence words (rule 5). Whole words, any case. */
export const FORM_CONFIDENCE = /\b(?:definitely|certainly|surely|undoubtedly|unquestionably|inevitably|assuredly|without\s+(?:a\s+|any\s+)?doubt|no\s+doubt|(?:is|are|was|were|seems?|looks?)\s+(?:bound|sure|certain|destined)\s+to|(?:almost|virtually|nearly)\s+certain|a\s+(?:sure\s+thing|safe\s+bet|lock\s+to))\b/i;

const WEEKDAY = String.raw`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)`;
const FEW = String.raw`(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|a\s+few|several|\d+)`;
/** A day set in words relative to today (rule 6). Whole words, any case. */
export const FORM_RELATIVE_DATE = new RegExp(String.raw`\b(?:today|tonight|tomorrow|yesterday|(?:next|this|on|by|until|before|after)\s+${WEEKDAY}|${WEEKDAY}\s+(?:morning|afternoon|evening)|next\s+week|this\s+(?:week|weekend)|end\s+of\s+(?:the\s+|this\s+|next\s+)?week|(?:in|within|after)\s+${FEW}\s+(?:days?|weeks?|sessions?|trading\s+days?))\b`, 'i');

/** Words that point back at another sentence of the same field (fault 6). Matched as whole words, any case. */
export const POINTS_BACK = /\b(?:both(?:\s+of\s+(?:them|these|those))?|the\s+(?:two|three|pair)|these\s+(?:two|three|companies|names|stocks)|those\s+(?:two|three|companies|names|stocks)|either(?:\s+of\s+them)?|neither(?:\s+of\s+them)?|each\s+of\s+(?:them|these|those)|all\s+(?:three|of\s+them))\b/i;
