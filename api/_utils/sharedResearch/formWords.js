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

/** A dollar level: no digit follows it, and it is not a business figure ("$200", never "$10 billion" or "$1" of it). */
const LEVEL = String.raw`\$\s?\d[\d,]*(?:\.\d+)?(?!\d|[.,]\d)(?!\s*(?:billion|million|trillion|thousand|bn|mn|[bmkt])\b)`;
/** A business measure a dollar level may belong to ("Will Deere's dividend reach $2?" is a figure, not a price). */
const MEASURE = String.raw`(?:revenues?|sales|earnings|eps|dividends?|payouts?|profits?|income|margins?|capex|spending|budgets?|costs?|fees?|wages?|salar(?:y|ies)|contracts?|orders?|backlog|deals?|valuation|cash|debt|investments?|funding|bills?|tariffs?|rents?|subscriptions?)`;
/** A verb that takes a level directly ("reach $200", "hit $200") or through a preposition ("drops below $300"). */
const TO_LEVEL = String.raw`(?:reach(?:es|ed|ing)?|hits?|hitting|tops?|topping|cross(?:es|ing)?|exceeds?|exceeding|surpass(?:es|ing)?|worth|(?:(?:get|gets|getting|go|goes|going|come|comes|coming|bounces?|bouncing)\s+back|returns?|returning|recovers?|recovering|rebounds?|rebounding|rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|sinks?|sinking|slides?|sliding|tumbles?|tumbling|plunges?|plunging|jumps?|jumping|surges?|surging|soars?|soaring|rall(?:y|ies|ying)|heads?|heading|moves?|moving|trades?|trading|closes?|closing|stays?|staying|holds?|holding|ends?|ending|finish(?:es|ing)?|go|goes|going|be|is|are|was|were|breaks?|breaking)\s+(?:back\s+)?(?:to|toward|towards|above|below|past|beyond|under|over|at|near|around|through))`;

/**
 * A price target named as such; a dollar level the stock, its shares or its price is said to reach, trade at, cross
 * or move to ("Will Nvidia's stock reach $200?", "Could the shares climb to $150?", "trade above $50"); or a dollar
 * level any subject is said to reach or move to, unless a business measure comes just before it ("Will Nvidia reach
 * $200?", "Will NVDA hit $200?", "Deere drops below $300", "Can Deere get back to $500?" — review A4).
 */
export const FORM_NAMES_A_PRICE = new RegExp([
  String.raw`\bprice\s+targets?\b|\btarget\s+price\b|\bprice\s+objective\b`,
  String.raw`\b(?:stock|shares?|share\s+price|stock\s+price|price)\b[^.!?]{0,40}?\b(?:reach(?:es|ing)?|hits?|hitting|trades?\s+(?:at|above|below|near)|trading\s+(?:at|above|below|near)|(?:rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|goes|going|go|heads?|heading|moves?|moving|jumps?|surges?|sinks?|tops?)\s+(?:to|toward|towards|above|below|past|beyond|under|over)|above|below|under|over)\s+\$\s?\d`,
  String.raw`(?<!\b${MEASURE}\b[^.!?]{0,40})\b${TO_LEVEL}\s+${LEVEL}`,
].join('|'), 'i');

/** Confidence words (rule 5). Whole words, any case. */
export const FORM_CONFIDENCE = /\b(?:definitely|certainly|surely|undoubtedly|unquestionably|inevitably|assuredly|without\s+(?:a\s+|any\s+)?doubt|no\s+doubt|(?:is|are|was|were|seems?|looks?)\s+(?:bound|sure|certain|destined)\s+to|(?:almost|virtually|nearly)\s+certain|a\s+(?:sure\s+thing|safe\s+bet|lock\s+to))\b/i;

const WEEKDAY = String.raw`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)`;
const FEW = String.raw`(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|a\s+few|several|\d+)`;
/** A day set in words relative to today (rule 6). Whole words, any case. */
export const FORM_RELATIVE_DATE = new RegExp(String.raw`\b(?:today|tonight|tomorrow|yesterday|(?:next|this|on|by|until|before|after)\s+${WEEKDAY}|${WEEKDAY}\s+(?:morning|afternoon|evening)|next\s+week|this\s+(?:week|weekend)|end\s+of\s+(?:the\s+|this\s+|next\s+)?week|(?:in|within|after)\s+${FEW}\s+(?:days?|weeks?|sessions?|trading\s+days?))\b`, 'i');

/** Words that point back at another sentence of the same field (fault 6). Matched as whole words, any case. */
export const POINTS_BACK = /\b(?:both(?:\s+of\s+(?:them|these|those))?|the\s+(?:two|three|pair)|these\s+(?:two|three|companies|names|stocks)|those\s+(?:two|three|companies|names|stocks)|either(?:\s+of\s+them)?|neither(?:\s+of\s+them)?|each\s+of\s+(?:them|these|those)|all\s+(?:three|of\s+them))\b/i;
