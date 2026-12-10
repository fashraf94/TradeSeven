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

/**
 * A price target named as such, or a dollar level the stock, its shares or its price is said to reach, trade at, cross
 * or move to ("Will Nvidia's stock reach $200?", "Could the shares climb to $150?", "trade above $50").
 */
export const FORM_NAMES_A_PRICE = new RegExp([
  String.raw`\bprice\s+targets?\b|\btarget\s+price\b|\bprice\s+objective\b`,
  String.raw`\b(?:stock|shares?|share\s+price|stock\s+price|price)\b[^.!?]{0,40}?\b(?:reach(?:es|ing)?|hits?|hitting|trades?\s+(?:at|above|below|near)|trading\s+(?:at|above|below|near)|(?:rises?|rising|climbs?|climbing|falls?|falling|drops?|dropping|goes|going|go|heads?|heading|moves?|moving|jumps?|surges?|sinks?|tops?)\s+(?:to|toward|towards|above|below|past|beyond|under|over)|above|below|under|over)\s+\$\s?\d`,
].join('|'), 'i');

/** Words that point back at another sentence of the same field (fault 6). Matched as whole words, any case. */
export const POINTS_BACK = /\b(?:both(?:\s+of\s+(?:them|these|those))?|the\s+(?:two|three|pair)|these\s+(?:two|three|companies|names|stocks)|those\s+(?:two|three|companies|names|stocks)|either(?:\s+of\s+them)?|neither(?:\s+of\s+them)?|each\s+of\s+(?:them|these|those)|all\s+(?:three|of\s+them))\b/i;
