// api/_utils/sharedResearch/asideFrom.js
//
// A DIRECTION THAT LEAVES COMPANIES OUT ("give me other semi stocks aside from NVDA, AVGO, and AMD"), pure. The plan
// thread's page of 29 Dec 2026. A direction that names a listed company is an idea (formRoute.js): right for "Nvidia's
// rivals are catching up", wrong when the player names a company only to leave it out. This file reads such a phrase.
// It takes the player's sentence and the session's list, and answers nothing, or the companies left out and the
// sentence without the phrase. formRoute.js decides the route with it, and only where the model said "direction".
//
// The field is named `asideFrom`, never `leftOut`: a run's `leftOut` already means the companies the month did not
// cover (directionPlans/fanOut.js).
//
//   the phrases       ASIDE_PHRASES, in any case. Not "without", and not "but" alone: a sentence with those stays as
//                     it is today. A "but" right before a phrase that counts is cut with it ("but not including").
//   the list          only listed companies right after the phrase count, several of them joined by a comma, a slash,
//                     "and", "or" or "&". The first word that is neither part of a name nor a joining word ends it.
//   a name            read whole, and by the list's own reader (form.js companiesNamedBy), as the longest run of words
//                     that are all the name's own: a run of its listed name as the list spells one (sessionUniverse.js
//                     lookupKeyOf, symbolsHoldingWord), one of its everyday names, or its symbol ("JPMorgan Chase",
//                     "Johnson and Johnson", "Nvidia's"). A company the reader finds in the run is left out when the
//                     whole run is its own: "the big ones like Nvidia" is no name, and "Apple Hospitality REIT" is that
//                     company and never Apple. "Stock", "stocks", "share" and "shares" go with the name.
//   what follows      the phrase counts when the sentence ends after the last name, when a mark follows, or when one of
//                     ASIDE_FOLLOWING_WORDS follows. With any other word it does not, and the sentence stays as it is
//                     today: "Apple's suppliers" leaves out the suppliers and not Apple, and in "Intel is cheap" the
//                     name begins a claim.
//   share classes     the other classes of a company left out are left out too (shareClassNames.js): "Google" is read
//                     as GOOGL alone, and GOOG is on the game's list as well.
//
// TWO TEXTS COME BACK. `rest` is the sentence without the phrase, as a person would write it: it is stored, and the
// search is asked with it. `masked` is the sentence with every letter of the phrase made into a letter no listed name
// holds: the test "names a listed company" runs on it. The list's reader drops every mark, so in `rest` a comma would
// not keep the words on the two sides of the cut from joining into a company's name; in `masked` the phrase's words
// still stand between them. Its capitals are the sentence's own, word for word, so the rule on a capital that carries
// no information (formRoute.js) reads the same sentence it read before.
//
// THE AREA WORDS the model wrote get the same cut (areaWithoutOf), for the companies the player's own sentence left out
// and no other, and there alone "not" and "without" are phrases too.
//
// KNOWN LIMITS. A name today's reader does not read ("United", "American", "BRK.B", "Coke") is not left out by code. A
// quotation mark between the phrase and a name, or two names with no joining word between them, leave the sentence as
// it is today. Nothing here calls a model, reads a store or reads a clock.

import { gameUniverse } from './companies.js';
import { EVERYDAY_NAMES } from './everydayNames.js';
import { companiesNamedBy, displayNameOf } from './form.js';
import { lookupKeyOf, symbolsHoldingWord } from './sessionUniverse.js';
import { SHARE_CLASS_NAMES } from './shareClassNames.js';

/** The phrases that leave a company out, in any case (the page's own list). */
export const ASIDE_PHRASES = Object.freeze([
  'aside from', 'apart from', 'other than', 'besides', 'except', 'except for', 'excluding', 'but not', 'not including', 'not counting', 'outside of',
]);
/** In the model's area words alone, before a company the player left out, these two are phrases too. */
export const ASIDE_AREA_PHRASES = Object.freeze(['not', 'without']);
/** The words that join two names of the list; a comma and a slash join them too. */
export const ASIDE_JOINING_WORDS = Object.freeze(['and', 'or', '&']);
/** The words that may follow the last name. With any other word after it the phrase does not count. */
export const ASIDE_FOLLOWING_WORDS = Object.freeze(['that', 'which', 'who', 'what', 'with', 'in', 'on', 'for', 'from', 'to', 'and', 'or', 'now', 'today', 'please']);
/** The words that go with a name and are cut with it. */
export const ASIDE_STOCK_WORDS = Object.freeze(['stock', 'stocks', 'share', 'shares']);
/**
 * The letter every letter of a cut phrase becomes in `masked` (its capital for a capital); a digit becomes "0". No
 * listed name holds a word made of this letter alone, on either list: asideFrom.test.js holds that.
 */
export const ASIDE_MASK_LETTER = 'q';

/** The longest name read, in words: the longest core of a listed name is shorter. */
const NAME_WORDS_MAX = 8;

const JOINING = new Set(ASIDE_JOINING_WORDS);
const FOLLOWING = new Set(ASIDE_FOLLOWING_WORDS);
const STOCK = new Set(ASIDE_STOCK_WORDS);
/** Any of these phrases as whole words, the longest first, so "except for" is read before "except". */
const sourceOf = (phrases) => String.raw`(?<![\p{L}\p{N}])(?:${[...phrases].sort((a, b) => b.length - a.length).map((p) => p.split(' ').join(String.raw`\s+`)).join('|')})(?![\p{L}\p{N}])`;
const SENTENCE_PHRASES = sourceOf(ASIDE_PHRASES);
const AREA_PHRASES = sourceOf([...ASIDE_PHRASES, ...ASIDE_AREA_PHRASES]);

/**
 * A word as it is typed: letters, digits, "&" and apostrophes, and the parts a period or a hyphen joins with no space
 * ("AT&T", "Lowe's", "Amazon.com", "Coca-Cola", "Nvidia-linked"). A name is made of whole words, so "Nvidia-linked" is
 * none. A "&" that stands alone is a word.
 */
const WORD = /[\p{L}\p{N}&'\u2018\u2019]+(?:[.\u2010-\u2015-][\p{L}\p{N}&'\u2018\u2019]+)*/gu;
const wordsOf = (text) => [...text.matchAll(WORD)].map((m) => ({ start: m.index, end: m.index + m[0].length, word: m[0].toLowerCase() }));
/** What may stand between two words: white space, with a "$" written before a symbol. */
const OPEN = /^\s+\$?$/;
/** Between the phrase and its first name, a colon may stand too ("excluding: NVDA, AMD"). */
const AFTER_PHRASE = /^:?\s+\$?$/;
/** A joining mark: a comma or a slash. */
const JOINING_MARK = /^\s*[,/]\s*\$?$/;
/**
 * Between two words of one name: white space, after a period or an exclamation mark at the most ("U.S. Bancorp",
 * "Yum! Brands"), or a plus sign ("Bausch + Lomb"). Never a comma.
 */
const INSIDE_A_NAME = /^(?:[.!]?\s+|\s*\+\s*)$/;
/** A "but" that stands right before a phrase. */
const BUT_BEFORE = /(?<![\p{L}\p{N}])but\s+$/iu;

const EVERYDAY_KEYS = new Map();
for (const [name, symbol] of EVERYDAY_NAMES) EVERYDAY_KEYS.set(symbol, [...(EVERYDAY_KEYS.get(symbol) ?? []), lookupKeyOf(name)]);

/**
 * A run of typed words as the list spells a name (lookupKeyOf: small letters, no apostrophe, a company-form tail
 * dropped), and with a possessive ending dropped ("Nvidia's" as "nvidia"). "and" is read for "&" and "&" for "and".
 */
function keysOf(run) {
  const spelled = [lookupKeyOf(run), lookupKeyOf(run.replace(/['\u2018\u2019]s(?![\p{L}\p{N}])/giu, ''))];
  return [...new Set(spelled.flatMap((k) => [k, k.replace(/ and /g, ' & '), k.replace(/ & /g, ' and ')]))].filter(Boolean);
}
/** Are these words all this company's own: a run of its listed name, one of its everyday names, or its symbol? */
const ownsRun = (keys, symbol, research) => keys.some((key) => symbolsHoldingWord(key, { research }).has(symbol)
  || (EVERYDAY_KEYS.get(symbol) ?? []).includes(key) || key === lookupKeyOf(symbol));

/**
 * The name that begins at word `i`: the longest run of words in which the list's reader reads a company that owns the
 * whole run. The companies it reads there that own the run are the name's; one it reads in a part of the run is not
 * ("U.S. Bancorp" is not The Bancorp). A run never ends with a joining word ("Eli Lilly and" is "Eli Lilly", then "and").
 * @returns {{ to: number, companies: object[] } | null} `to`: one past the name's last word
 */
function nameAt(text, words, i, { universe, research }) {
  if (JOINING.has(words[i].word)) return null;
  let reach = i + 1;
  while (reach < words.length && reach - i < NAME_WORDS_MAX && INSIDE_A_NAME.test(text.slice(words[reach - 1].end, words[reach].start))) reach += 1;
  for (let to = reach; to > i; to -= 1) {
    if (JOINING.has(words[to - 1].word)) continue;
    const run = text.slice(words[i].start, words[to - 1].end);
    const keys = keysOf(run);
    if (keys.length === 0) continue;
    const own = companiesNamedBy(run, { universe }).filter((c) => ownsRun(keys, c.symbol, research));
    if (own.length > 0) return { to, companies: own.map(({ symbol, name, by }) => ({ symbol, name, by })) };
  }
  return null;
}

/**
 * The list of names that begins at word `i`, each with a stock word after it or none, joined by a comma, a slash,
 * "and", "or" or "&" (a mark and a word together too: ", and").
 * @returns {{ end: number, companies: object[] } | null} `end`: one past the last word the list holds
 */
function listAt(text, words, i, ctx) {
  const gap = (k) => text.slice(words[k - 1].end, words[k].start);
  const companies = [];
  let end = null;
  for (let at = i; ;) {
    const name = nameAt(text, words, at, ctx);
    if (!name) break;
    companies.push(...name.companies);
    end = name.to;
    if (end < words.length && STOCK.has(words[end].word) && OPEN.test(gap(end))) end += 1;
    if (end >= words.length) break;
    const mark = JOINING_MARK.test(gap(end));
    if (!mark && !OPEN.test(gap(end))) break;
    let next = end;
    if (JOINING.has(words[next].word)) {
      next += 1;
      if (next >= words.length || !OPEN.test(gap(next))) break;
    } else if (!mark) break;
    at = next;
  }
  return end === null ? null : { end, companies };
}

/** Does the phrase count, by what follows its last name: the end of the sentence, a mark, or a following word? */
function followsWell(text, words, end) {
  if (end >= words.length) return true;
  if (/\S/.test(text.slice(words[end - 1].end, words[end].start).replace(/\$$/, ''))) return true;
  return FOLLOWING.has(words[end].word);
}

const TRAILING = /[\s,;:\u2013\u2014-]+$/u;
const LEADING = /^[\s,;:.\u2013\u2014-]+/u;
const CLOSES = Object.freeze({ '(': ')', '[': ']', '{': '}' });
/**
 * The two sides of a cut, joined as a person would write them: the mark before the phrase goes with it, a bracket that
 * held the phrase alone goes with it, and no stray comma or bracket is left behind.
 */
function joinedOf(left, right) {
  let l = left.replace(TRAILING, '');
  let r = right.replace(/^\s+/, '');
  while (l && r && CLOSES[l.at(-1)] === r[0]) {
    l = l.slice(0, -1).replace(TRAILING, '');
    r = r.slice(1).replace(/^\s+/, '');
  }
  if (!l) return r.replace(LEADING, '');
  if (!r) return l;
  if (Object.hasOwn(CLOSES, l.at(-1))) return `${l}${r.replace(LEADING, '')}`;
  return /^[,.;:?!)\]}]/.test(r) ? `${l}${r}` : `${l} ${r}`;
}
const maskedOf = (s) => s.replace(/\p{L}/gu, (c) => (c !== c.toLowerCase() ? ASIDE_MASK_LETTER.toUpperCase() : ASIDE_MASK_LETTER)).replace(/\p{N}/gu, '0');

const onList = (symbol, universe) => universe.has(symbol) && !(typeof universe.retired === 'function' && universe.retired(symbol));
/** The other share classes of the companies left out, each on the session's list (shareClassNames.js). */
function classesOf(companies, universe) {
  const held = new Set(companies.map((c) => c.symbol));
  const out = [];
  for (const [, , classes] of SHARE_CLASS_NAMES) {
    if (!classes.some((s) => held.has(s))) continue;
    for (const symbol of classes) {
      if (held.has(symbol) || !onList(symbol, universe)) continue;
      held.add(symbol);
      out.push({ symbol, name: displayNameOf(symbol) });
    }
  }
  return out;
}

/**
 * The companies a text leaves out, or null when no phrase of it counts.
 * @param {string} sentence the player's sentence (or, with `among`, the model's area words)
 * @param {{ universe?: object, among?: Set<string>|null }} [options] `universe`: the session's list. `among`: the area
 *   words' reading (areaWithoutOf): "not" and "without" are phrases too, and a phrase counts only when every company
 *   of its list is one of these symbols
 * @returns {{ companies: Array<{ symbol: string, name: string, by: string }>, classes: Array<{ symbol: string, name: string }>,
 *   rest: string, masked: string } | null} `companies`: the ones left out, each with how it was read, in the order
 *   typed; `classes`: their other share classes; `rest`: the text without the phrase (empty when the text was nothing
 *   else); `masked`: the text with the phrase's letters masked, for the names test
 */
export function asideFromOf(sentence, { universe = gameUniverse, among = null } = {}) {
  const text = String(sentence ?? '');
  const words = wordsOf(text);
  const ctx = { universe, research: universe?.research === true };
  const phrases = new RegExp(among ? AREA_PHRASES : SENTENCE_PHRASES, 'giu');
  const cuts = [];
  for (let m = phrases.exec(text); m; m = phrases.exec(text)) {
    const after = m.index + m[0].length;
    const first = words.findIndex((w) => w.start >= after);
    const list = first >= 0 && AFTER_PHRASE.test(text.slice(after, words[first].start)) ? listAt(text, words, first, ctx) : null;
    if (!list || !followsWell(text, words, list.end) || (among && !list.companies.every((c) => among.has(c.symbol)))) {
      // this phrase does not count: the next is looked for from its second letter on ("but not including Nvidia")
      phrases.lastIndex = m.index + 1;
      continue;
    }
    // a "but" right before the phrase goes with it: "but not including Nvidia" leaves no "but" behind
    const but = BUT_BEFORE.exec(text.slice(0, m.index));
    const from = but && but.index >= (cuts.at(-1)?.to ?? 0) ? but.index : m.index;
    cuts.push({ from, to: words[list.end - 1].end, companies: list.companies });
    phrases.lastIndex = words[list.end - 1].end;
  }
  if (cuts.length === 0) return null;
  const companies = cuts.flatMap((c) => c.companies).filter((c, i, all) => all.findIndex((d) => d.symbol === c.symbol) === i);
  let rest = text;
  for (const cut of [...cuts].reverse()) rest = joinedOf(rest.slice(0, cut.from), rest.slice(cut.to));
  let masked = '';
  let done = 0;
  for (const cut of cuts) {
    masked += text.slice(done, cut.from) + maskedOf(text.slice(cut.from, cut.to));
    done = cut.to;
  }
  return { companies, classes: classesOf(companies, universe), rest: rest.replace(/\s+/g, ' ').trim(), masked: masked + text.slice(done) };
}

/** The symbols a sentence left out: its companies and their other share classes. Of a stored route block too. */
export const asideSymbolsOf = (aside) => new Set([...(aside?.companies ?? []), ...(aside?.classes ?? [])].map((c) => c.symbol));

/**
 * The model's area words without a phrase that leaves out the companies the player's own sentence left out
 * ("semiconductor stocks (excluding NVDA, AVGO, AMD)" → "semiconductor stocks"; "chip stocks, not Nvidia" → "chip
 * stocks"). A phrase that leaves out any other company is not cut: that company then stands in the words, and
 * formRoute.js reads it as named. The words come back as written when no phrase counts, and empty when nothing else
 * was written.
 */
export function areaWithoutOf(area, symbols, { universe = gameUniverse } = {}) {
  const cut = asideFromOf(area, { universe, among: symbols });
  return cut ? cut.rest : String(area ?? '');
}
