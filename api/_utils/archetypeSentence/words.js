// api/_utils/archetypeSentence/words.js
//
// Beta task 6.1, session 1 — THE WORD LISTS, written out in full in this one file (ruling 10). A sentence is matched
// against exactly these forms: whole words, whatever their case. Nothing is worked out from a stem when a sentence is read.
//
// RULE 5'S WORDS, each with the regular endings that make a word (s, es, ed, ing) and its irregular forms, by category:
//   action       the words of doing something with a stock
//   likelihood   the words that say how often or how surely something follows. Seven of them were added on the exam's
//                advice (27 Dec 2026): likely, probably, typically, historically, often, odds, chance. Three more in
//                session 2 (the plan thread, 27 Dec 2026): unlikely, probable, probability. Two more with the go for the
//                exam's runner (the plan thread, 27 Dec 2026): likelihood, improbable
//   holding      the words of what a player holds
// "usual" is not on the list and passes: code's own lines say "its usual volume". "will" and "should" pass too.
//
// WRITTEN LIMITS: a form that is not written here is not caught ("improbably", "improbability", "trader", "seller"). And a
// good sentence can be refused: "it traded above its average", "it entered an uptrend", "its position against the
// average". The words the model is asked with say so, and the exam counts both.

/**
 * Rule 5's words, by category. A phrase of two words matches across white space or hyphens between them: "high
 * probability", "high-probability". The text is folded before it is read, so any dash is a plain hyphen by then.
 */
export const BANNED_WORDS = Object.freeze({
  action: Object.freeze([
    'buy', 'buys', 'buying', 'bought',
    'sell', 'sells', 'selling', 'sold',
    'enter', 'enters', 'entered', 'entering',
    'trade', 'trades', 'traded', 'trading',
  ]),
  likelihood: Object.freeze([
    'usually',
    'tend to', 'tends to', 'tended to', 'tending to',
    'high probability', 'high probabilities',
    'likely', 'probably', 'typically', 'historically', 'often', 'odds',
    'chance', 'chances', 'chanced', 'chancing',
    'unlikely',
    'probable', 'probables',
    'probability', 'probabilities',
    'likelihood', 'likelihoods',
    'improbable',
  ]),
  holding: Object.freeze([
    'position', 'positions', 'positioned', 'positioning',
    'portfolio', 'portfolios',
    'menu', 'menus',
  ]),
});

/**
 * THE WORDS OF A CONCLUSION OF THE MODEL'S OWN (check 13; the plan thread, 30 Dec 2026), by category, each form written out:
 *   follows   the words that say what the facts lead to, what they say, or what they come from
 *   judges    the words that say how much a number is, or how the archetype finds it
 * Matched as rule 5's words are. Which families are read for them is model.js CONCLUSION_FAMILIES.
 *
 * NOT ON THE LIST, ON PURPOSE: only, well, short of, falls short, need, wait, look for, better, clear, strength, stretched,
 * high, low, usual. A reading's own name is "a breakout needs at least", and a number set beside the packet's own number is
 * a fact.
 *
 * WRITTEN LIMITS: a conclusion in words that are not here is not caught. And a good sentence that holds one of these is
 * refused. The exam counts both.
 */
export const CONCLUSION_WORDS = Object.freeze({
  follows: Object.freeze([
    'so', 'therefore', 'thus', 'hence', 'thereby', 'consequently', 'accordingly',
    'mean', 'means', 'meant', 'meaning',
    'suggest', 'suggests', 'suggested', 'suggesting',
    'signal', 'signals', 'signaled', 'signalled', 'signaling', 'signalling',
    'confirm', 'confirms', 'confirmed', 'confirming', 'confirmation',
    'imply', 'implies', 'implied', 'implying',
    'indicate', 'indicates', 'indicated', 'indicating',
    'show', 'shows', 'showed', 'shown', 'showing',
    'tell', 'tells', 'told', 'telling',
    'point to', 'points to', 'pointed to', 'pointing to',
    'why', 'because', 'due to', 'thanks to', 'driven by',
  ]),
  judges: Object.freeze([
    'enough', 'too',
    'strong', 'stronger', 'strongest', 'strongly', 'weak', 'weaker', 'weakest', 'weakly', 'weakness',
    'thin', 'thinner', 'light', 'lighter', 'heavy', 'heavier',
    'small', 'smaller', 'big', 'bigger', 'large', 'larger',
    'modest', 'solid', 'healthy',
    'barely', 'merely', 'just', 'hardly', 'slightly', 'comfortably', 'clearly',
    'decisive', 'decisively', 'convincing', 'convincingly', 'convinced',
    'lack', 'lacks', 'lacked', 'lacking',
    'support', 'supports', 'supported', 'supporting',
    'room', 'ready', 'looks', 'seems', 'appears',
  ]),
});

/**
 * NUMBERS WRITTEN AS WORDS. One of these in a sentence is a number, and it passes only when code's line or a reading's
 * name in the same packet holds that very word ("the last three sessions", "five sessions ago").
 *
 * THE FIRST LOOK'S LIST (accepted 27 Dec 2026): two to twenty, the tens, hundred, thousand, million, half, twice, double,
 * triple, quarter, dozen. ADDED AFTER THE READER'S REVIEW, because "volume doubled" and "a third closer" each state a
 * number the packet does not hold (rule 4): the same words with their regular endings; the next of each row (zero,
 * billion, trillion, thrice, quadruple); and the words for which in a row and for a part of a whole, from third up.
 *
 * NOT ON THE LIST, as ordinary words here: "one", "once", "first", "second", "single", "both", "couple", "pair" ("this
 * one", "the first close back above", "on second thought"). And nothing ending in "fold".
 */
export const NUMBER_WORDS = Object.freeze([
  // how many
  'zero', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
  'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety',
  'hundred', 'hundreds', 'thousand', 'thousands', 'million', 'millions', 'billion', 'billions', 'trillion', 'trillions',
  'dozen', 'dozens',
  // which in a row, and a part of a whole
  'third', 'thirds', 'fourth', 'fourths', 'fifth', 'fifths', 'sixth', 'sixths', 'seventh', 'sevenths', 'eighth', 'eighths',
  'ninth', 'ninths', 'tenth', 'tenths',
  'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth', 'twentieth',
  'thirtieth', 'fortieth', 'fiftieth', 'sixtieth', 'seventieth', 'eightieth', 'ninetieth',
  'hundredth', 'hundredths', 'thousandth', 'thousandths', 'millionth', 'millionths',
  'half', 'halves', 'halve', 'halved', 'halving', 'quarter', 'quarters', 'quartered', 'quartering',
  // how many times
  'twice', 'thrice',
  'double', 'doubles', 'doubled', 'doubling', 'triple', 'triples', 'tripled', 'tripling', 'quadruple', 'quadruples', 'quadrupled', 'quadrupling',
]);

/**
 * The words for a day that only a clock can place. The row is of a named night, and the model has no clock. "now" and
 * "currently" were added in session 2 (the plan thread, 27 Dec 2026): they place the sentence at the reader's moment.
 */
export const RELATIVE_DAY_WORDS = Object.freeze(['today', 'tomorrow', 'yesterday', 'tonight', 'now', 'currently']);
/**
 * The same in two words (added after the reader's review): a part of the day, and this, last or next week, month or
 * year. Matched as rule 5's phrases are. WRITTEN LIMIT: "current", "lately" and "recently" are not on it.
 */
export const RELATIVE_DAY_PHRASES = Object.freeze([
  'last night', 'this morning', 'this afternoon', 'this evening',
  'this week', 'last week', 'next week', 'this month', 'last month', 'next month', 'this year', 'last year', 'next year',
]);

const LETTER_OR_FIGURE = '[\\p{L}\\p{N}]';
const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** One form as a pattern: a whole word, any case, a phrase's words apart by white space or hyphens. */
const patternOf = (form) => new RegExp(`(?<!${LETTER_OR_FIGURE})${form.split(' ').map(escaped).join('[\\s-]+')}(?!${LETTER_OR_FIGURE})`, 'iu');

/** A list by category as patterns, one a form. */
const patternsOf = (list) => Object.freeze(Object.entries(list).flatMap(([category, forms]) => forms.map((form) => Object.freeze({ category, form, pattern: patternOf(form) }))));
const BANNED_PATTERNS = patternsOf(BANNED_WORDS);
const CONCLUSION_PATTERNS = patternsOf(CONCLUSION_WORDS);

/** The first form of a list in a text, with its category; null when it holds none. Where two start at the same place the longer one is named. */
function firstOf(patterns, text) {
  let first = null;
  for (const { category, form, pattern } of patterns) {
    const m = pattern.exec(text);
    if (m !== null && (first === null || m.index < first.index || (m.index === first.index && form.length > first.form.length))) first = { form, category, index: m.index };
  }
  return first;
}
/**
 * The first of rule 5's words in a text, with its category; null when it holds none.
 * @returns {{ form: string, category: string, index: number }|null}
 */
export const bannedIn = (text) => firstOf(BANNED_PATTERNS, text);
/**
 * The first word of a conclusion of the model's own in a text, with its category; null when it holds none.
 * @returns {{ form: string, category: string, index: number }|null}
 */
export const conclusionIn = (text) => firstOf(CONCLUSION_PATTERNS, text);

/** Every word of a list in a text, whole and whatever its case, with where it stands. */
export function wordsIn(text, list) {
  const out = [];
  for (const m of text.matchAll(/\p{L}+/gu)) {
    const word = m[0].toLowerCase();
    if (list.includes(word)) out.push({ word, index: m.index });
  }
  return out;
}

const RELATIVE_PATTERNS = Object.freeze(RELATIVE_DAY_PHRASES.map((form) => Object.freeze({ form, pattern: patternOf(form) })));
/** Every word, and the first of every phrase, for a day that only a clock can place: the earliest first. */
export function relativeDaysIn(text) {
  const phrases = RELATIVE_PATTERNS.map(({ form, pattern }) => ({ word: form, index: pattern.exec(text)?.index ?? -1 })).filter((p) => p.index >= 0);
  return [...wordsIn(text, RELATIVE_DAY_WORDS), ...phrases].sort((a, b) => a.index - b.index);
}
