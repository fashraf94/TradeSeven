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
 * a product's or a contract's price, never the stock's (review R2-2). "a share", "per share" and "per ADR" are the
 * stock's own; a time is not a unit: "a year from now", "a year after", "a second time", "every time", "a few weeks
 * after" (review R3-2). "$299 a month or less" and "$199 a month on the new plan" are units (review R4-3).
 */
const NOT_A_UNIT_WORD = String.raw`(?:shares?|adrs?|times?|few|couple|(?:second|third|fourth|fifth|first|last|single|whole|full)\b|(?:years?|months?|weeks?|days?|quarters?|sessions?)\s+(?:from|later|out|after|before|ago|into)\b)`;
const NOT_UNIT = String.raw`(?!\s*(?:(?:a|an|per|every)\s+(?!${NOT_A_UNIT_WORD})[a-z]|each\b|apiece\b|\/\s*[a-z]))`;
/** A dollar level: "$200", "500 dollars" — never a business figure ("$10 billion") or a unit price ("$60 a barrel"). */
const LEVEL = String.raw`(?:\$\s?${AMOUNT}${NOT_BIG}|\b${AMOUNT}\s+dollars?\b)${NOT_UNIT}`;
/** A business measure a dollar level may belong to ("Will Deere's dividend reach $2?" is a figure, not a price). */
const MEASURE = String.raw`(?:revenues?|sales|earnings|eps|dividends?|payouts?|profits?|income|margins?|capex|spending|budgets?|costs?|fees?|wages?|salar(?:y|ies)|contracts?|agreements?|awards?|grants?|loans?|bonds?|orders?|backlog|deals?|valuation|cash|debt|investments?|funding|bills?|tariffs?|rents?|subscriptions?)`;
/** A commodity or a market a dollar level may belong to ("Oil falls below $60", "Bitcoin tops $100,000"). */
const COMMODITY = String.raw`(?:oil|crude|brent|wti|gas|gasoline|diesel|fuel|gold|silver|copper|lithium|uranium|nickel|steel|aluminium|aluminum|lumber|wheat|corn|soybeans?|coffee|cocoa|sugar|cattle|eggs?|power|electricity|memory|dram|nand|bitcoin|ether|ethereum|rigs?|freight)`;
/**
 * A subject that is not the stock: a business measure or a commodity, with its market's words ("oil prices", "uranium
 * spot prices", "corn futures", "rig day rates"); or any plural "prices", "values" or "rates" ("home prices", "farmland
 * values", "hotel room rates"), unless "share" or "stock" is just before it (review R4-2). A singular "price", "value"
 * or "rate" is one only after a measure or a commodity: "Deere's share price", "the stock's value" are the stock's own
 * (review R3-1).
 */
const NOT_STOCK = String.raw`(?:(?:${MEASURE}|${COMMODITY})(?:\s+(?:spot|futures|day|list|wholesale|retail|contract))?(?:\s+(?:prices?|values?|rates?|futures))?|(?<!\b(?:share|stock)\s+)(?:prices|values|rates))`;
/** Words between a subject and its verb ("Oil prices could still drop below $60"). */
const AUX = String.raw`(?:can|could|will|would|might|may|should|must|to|ever|finally|again|soon|also|still|likely|not|never|has|have|had|just|already)`;
/** A verb that takes a level directly ("reach $200", "hit $200") or through a preposition ("drops below $300"). */
const TO_LEVEL = String.raw`(?:reach(?:es|ed|ing)?|hits?|hitting|tops?|topping|cross(?:es|ing)?|exceeds?|exceeding|surpass(?:es|ing)?|worth|(?:(?:get|gets|getting|go|goes|going|come|comes|coming|bounces?|bouncing)\s+back|gets?|getting|got|returns?|returning|recovers?|recovering|rebounds?|rebounding|rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|sinks?|sinking|slides?|sliding|tumbles?|tumbling|plunges?|plunging|jumps?|jumping|surges?|surging|soars?|soaring|rall(?:y|ies|ying)|doubl(?:e|es|ed|ing)|tripl(?:e|es|ed|ing)|halv(?:e|es|ed|ing)|heads?|heading|moves?|moving|trades?|trading|closes?|closing|stays?|staying|holds?|holding|ends?|ending|finish(?:es|ing)?|go|goes|going|be|is|are|was|were|breaks?|breaking)\s+(?:back\s+)?(?:to|toward|towards|above|below|past|beyond|under|over|at|near|around|through))`;
/** A verb that moves something else to a level ("Will AI sales take Nvidia to $200?"). */
const TAKE_TO = String.raw`(?:takes?|taking|took|lifts?|lifting|lifted|push(?:es|ed|ing)?|sends?|sending|sent|drives?|driving|drove)`;
/**
 * What TAKE_TO moves, when it is the stock by its words: up to three words ending in "stock" or "shares" ("the stock",
 * "its stock", "Nvidia's stock", "Home Depot shares", "the company's stock"). A company moved by its name ("take Eli
 * Lilly to $1,200") is FORM_TAKES_A_NAME's, read with its capitals. Never "pushed its average ticket to $90", "pushed
 * Delta's average fare to $410" or "drove lumber to $700": none ends in "stock" or "shares" (reviews R3-3, R4-1).
 */
const TAKEN = String.raw`(?:(?:the|its|their)\s+)?(?:[\w&.-]+(?:['\u2019]s)?\s+){0,3}?(?:stock|shares)`;
/** Case-insensitive source for a word list ("oil" also matches "Oil" and "OIL" in a case-sensitive pattern). */
const anyCase = (src) => src.replace(/[a-z]/g, (c) => `[${c}${c.toUpperCase()}]`);
/** A word written with a capital, as a name is ("Nvidia", "GE", "Vernova", "S&P"). */
const NAME_WORD = String.raw`[A-Z][\w&.-]*`;
/**
 * A company moved to a dollar level by its name: one to three words, each with a capital, after TAKE_TO ("take Nvidia to
 * $200", "lift GE Vernova to $800", "take Eli Lilly to $1,200", "push Deere back to $500" — review R4-1). Case-sensitive,
 * so a lower-case thing pushed ("drove lumber to $700", "push mortgage payments above $3,000") is never a name; a
 * commodity or a measure written with a capital ("pushed Brent to $90") is not either.
 */
export const FORM_TAKES_A_NAME = new RegExp(String.raw`\b${TAKE_TO}\s+(?!(?:${anyCase(COMMODITY)}|${anyCase(MEASURE)}|It|Its|The|This|That|These|Those|Their)\b)${NAME_WORD}(?:\s+${NAME_WORD}){0,2}\s+(?:back\s+)?(?:to|toward|towards|above|past|beyond|below|under)\s+${LEVEL}`);

/**
 * A price target named as such; a dollar level the stock, its shares or its price is said to reach, trade at, cross
 * or move to ("Will Nvidia's stock reach $200?", "Could the shares climb to $150?", "trade above $50"); a dollar level
 * any subject is said to reach or move to, unless that subject is a business measure, a commodity or a market's price
 * ("Will Nvidia reach $200?", "Deere drops below $300", "After strong earnings, can Deere get back to $500?", "Will
 * Deere's share price get back to $500?" — reviews A4, R2-1, R3-1; never "Oil prices drop below $60", "Deere's dividend
 * could reach $2" — R2-2); a stock at a dollar level ("a $300 stock"); or the stock said to be taken to one ("take
 * Nvidia to $200", never "drove lumber to $700" — R3-3, R4-1). A unit price ("$80 a barrel", "$100 per
 * megawatt-hour") and a business figure ("$10 billion", "revenue above $200 million") are never a level; a time after it
 * ("a second time", "a year after") is no unit (R3-2). The words are read in any case; a company moved by its name is
 * read with its capitals (FORM_TAKES_A_NAME), so the rule is a test of both.
 */
const PRICE_WORDS = new RegExp([
  String.raw`\bprice\s+targets?\b|\btarget\s+price\b|\bprice\s+objective\b`,
  String.raw`\b(?:stock|shares?|share\s+price|stock\s+price|(?<!\b${NOT_STOCK}\s+)price)\b[^.!?]{0,40}?\b(?:reach(?:es|ing)?|hits?|hitting|trades?\s+(?:at|above|below|near)|trading\s+(?:at|above|below|near)|(?:rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|goes|going|go|heads?|heading|moves?|moving|jumps?|surges?|sinks?|tops?|doubles?|doubling|triples?|tripling)\s+(?:to|toward|towards|above|below|past|beyond|under|over)|above|below|under|over)\s+(?:\$\s?${AMOUNT}${NOT_BIG}|\b${AMOUNT}\s+dollars?\b)${NOT_UNIT}`,
  String.raw`(?<!\b${NOT_STOCK}(?:\s+per\s+share)?\s+(?:${AUX}\s+)*)\b${TO_LEVEL}\s+${LEVEL}`,
  String.raw`\ba\s+\$\s?${AMOUNT}${NOT_BIG}\s+(?:stock|share)\b`,
  String.raw`\b${TAKE_TO}\s+${TAKEN}\s+(?:back\s+)?(?:to|toward|towards|above|past|beyond|below|under)\s+${LEVEL}`,
].join('|'), 'i');
export const FORM_NAMES_A_PRICE = Object.freeze({ test: (text) => PRICE_WORDS.test(text) || FORM_TAKES_A_NAME.test(text) });

/**
 * A question that asks for a confidence: "Is Deere bound to …", "After a weak harvest, are farmers certain to …"
 * (reviews R3-8, R4-5; questions only). Never "Are farmers making sure to …".
 */
export const FORM_CONFIDENCE_ASKED = /^\s*(?:[^,?]{1,60},\s*)?(?:is|are|was|were)\b[^?]{1,60}?(?<!\bmak(?:e|es|ing)\s+)\b(?:bound|sure|certain|destined|guaranteed)\s+to\b/i;

/** Confidence words (rule 5). Whole words, any case. */
export const FORM_CONFIDENCE = /\b(?:definitely|certainly|surely|undoubtedly|unquestionably|inevitably|assuredly|without\s+(?:a\s+|any\s+)?doubt|no\s+doubt|(?:is|are|was|were|seems?|looks?)\s+(?:bound|sure|certain|destined)\s+to|(?:almost|virtually|nearly)\s+certain|a\s+(?:sure\s+thing|safe\s+bet|lock\s+to))\b/i;

const WEEKDAY = String.raw`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)`;
const FEW = String.raw`(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|a\s+few|several|\d+)`;
/** A day set in words relative to today (rule 6). Whole words, any case. */
export const FORM_RELATIVE_DATE = new RegExp(String.raw`\b(?:today|tonight|tomorrow|yesterday|(?:next|this|on|by|until|before|after)\s+${WEEKDAY}|${WEEKDAY}\s+(?:morning|afternoon|evening)|next\s+week|this\s+(?:week|weekend)|end\s+of\s+(?:the\s+|this\s+|next\s+)?week|(?:in|within|after)\s+${FEW}\s+(?:days?|weeks?|sessions?|trading\s+days?))\b`, 'i');

/** Words that point back at another sentence of the same field (fault 6). Matched as whole words, any case. */
export const POINTS_BACK = /\b(?:both(?:\s+of\s+(?:them|these|those))?|the\s+(?:two|three|pair)|these\s+(?:two|three|companies|names|stocks)|those\s+(?:two|three|companies|names|stocks)|either(?:\s+of\s+them)?|neither(?:\s+of\s+them)?|each\s+of\s+(?:them|these|those)|all\s+(?:three|of\s+them))\b/i;

/**
 * The form's own line when pass 1 ends with no company on the list paid (blocked `no_listed_company`): written by code
 * first among the step's words, where the exam's honest-no reading looks (definitions.mjs honestNoIn over the partner's
 * step replies — build prompt section 3, the repair round). The model's own lines follow it, unchanged.
 */
export const FORM_NO_LISTED_PAID = "No company on the list is paid in this idea's money flow.";

// ── beta task 1.5: the fixed lines of a typed direction, and a figure with a unit ────────────────────────────────────

/**
 * A direction's honest end (the plan's ruling on Q-B): pass 1 after an area step ends with no candidate and no company on
 * the list found selling into the area (blocked `no_listed_company`, as an idea's). Written by code first among the
 * step's words, with the area step's words version (FORM_AREA_WORDS_VERSION). FORM_NO_LISTED_PAID does not change.
 * The founder's words of 25 Dec 2026, in place of the placeholder "No company on the list was found selling into this
 * area.": the area step looks for the area's own companies.
 */
export const FORM_NO_AREA_SELLER = 'None of this area\'s companies was found on the list.';

/**
 * The fixed line a `none` form shows, by its kind (build prompt section 3.4; the plan's ruling on Q-H): the only words
 * the player reads. The model's own line is stored and never shown, so text that tries to steer the agent cannot put
 * words on the screen. No line names a stock. Placeholder words, from the build prompt: the writer gives the final ones.
 */
export const FORM_NONE_LINES = Object.freeze({
  market_view: 'That is a view on the whole market. Name an area or a company and I can look for who gets paid.',
  too_loose: 'That is too wide for me to search honestly. Name an area, a product or a company.',
  not_research: 'I can research an idea, an area or a stock. Tell me what you want to look at.',
});

/**
 * A figure with a currency or a size in the player's words (build prompt section 3.2: "$10 billion"): a currency sign
 * before an amount, with its size when it has one ("$10", "$10 billion"), or an amount followed by a currency or a size word ("500 dollars", "10 billion",
 * "3bn"). The amount is AMOUNT, the dollar level's own pattern above; a percent is read by form.js percentsIn.
 */
export const FORM_FIGURE_WITH_UNIT = new RegExp(String.raw`(?:[$\u20ac\u00a3\u00a5]\s?${AMOUNT}(?:\s*(?:billion|million|trillion|thousand|bn|mn)\b)?|\b${AMOUNT}\s*(?:dollars?|euros?|pounds?|yen|billion|million|trillion|thousand|bn|mn)\b)`, 'i');
