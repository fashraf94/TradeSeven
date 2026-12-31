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
//   a name's end      the list's spelling drops a company-form or share-type word from the end of a name ("Inc",
//                     "Corp", "Holdings", "Group", "plc", "Class A", "ADR"). Such a word is the name's own only where the
//                     company's listed name holds it, company forms alike: "Nvidia Corp." and "Booking Holdings" are
//                     names, "Nvidia holdings" and "Berkshire holdings" are a name and then any other word. A comma may
//                     stand before such a word ("Conagra Brands, Inc."), and nowhere else inside a name. The period
//                     after "Inc", "Corp", "Co", "Ltd" or a dotted form ("S.A.", "N.V.") is the form's own, never the
//                     mark that follows the name. The company's own symbol or name in brackets right after it goes with
//                     it ("Nvidia (NVDA)", "Google (GOOGL and GOOG)").
//   what follows      the phrase counts when the sentence ends after the last name, when a mark follows, or when one of
//                     ASIDE_FOLLOWING_WORDS follows. With any other word it does not, and the sentence stays as it is
//                     today: "Apple's suppliers" leaves out the suppliers and not Apple, and in "Intel is cheap" the
//                     name begins a claim. A hyphen or an en dash right after the name ties a word on, at once or
//                     later, and is no mark ("Apple Inc.-linked", "Nvidia- and AMD-linked names"), and neither is a
//                     comma before a company-form or share-type tail the name does not own ("Nvidia, Inc.", "Nvidia,
//                     Class A").
//   a list that goes on  the plan thread's rule of 30 Dec 2026, in two halves. Both stop a phrase whose list went on
//                     with words nobody read as a company: those words would stay in what is searched with, and ask
//                     for what the player wanted left out.
//                     "And" or "or" after the last name, where it would join the next name (white space before it,
//                     a comma or a slash too), counts only when what comes right after it is another phrase of the
//                     list or one of the other following words: "besides JPMorgan and besides Citigroup", "other than
//                     Nvidia and AMD and that pay a dividend". In every other case the phrase does not count, at the
//                     end of the sentence too: "other than Nvidia and its suppliers", "other than Nvidia, AMD and
//                     Broadcomm", "other than Nvidia and". "&" was never a word that may follow, and is as it was.
//                     After a comma or a slash behind the last name: when what follows, up to the next mark, joining
//                     word or the end, is one to three words and the first holds a capital letter, a name nobody
//                     read stands there, and the phrase does not count ("except Delta, United", "except
//                     Delta/United", "other than Nvidia, Broadcomm"). Words in small letters count as they did
//                     ("aside from Nvidia, please", "aside from NVDA, AVGO, AMD, etc.").
//                     A phrase this rule alone stops takes the whole sentence with it: no other phrase of that
//                     sentence counts either, so the sentence is routed, stored and searched as it is today. Else
//                     "Aside from Nvidia, which stocks other than waste management and its peers?" would stay a
//                     direction that leaves Nvidia out, with words in what is searched with that nobody read. A
//                     phrase that something else stops as well (a word that says no before it, a hyphen that ties
//                     a word on, a company-form tail) is as it was: it does not count, and the next one is read.
//                     The rule is the player's sentence's own. In the model's area words a phrase whose list goes on
//                     is cut as it was: there the direction stands either way, the area's words are searched with
//                     too, and uncut they would hold the very companies the player left out.
//   what stands before  a word that says no (ASIDE_NO_WORDS, or a verb with n't) before the phrase, in the phrase's
//                     own clause and outside an earlier phrase's cut: "not excluding Nvidia", "nothing other than
//                     Nvidia", "no chip stocks, except Nvidia". The phrase may mean the opposite there, so it does not
//                     count, and the sentence stays as it is today. The clause runs back to the last mark that ends
//                     one (CLAUSE_END): "I don't want banks, so chips other than Nvidia" keeps its phrase. What
//                     stands right before the phrase with no word in between only sets the phrase off, whatever sign
//                     it is but a period, a question mark or an exclamation mark ("nothing--except Nvidia", "no chip
//                     stocks, "except Nvidia""), and so does the "but" that goes with the phrase. A hyphen makes a
//                     word that says no part of another word only with a letter on its other side ("no-brainer").
//                     An aside in brackets or double quotation marks is skipped. This rule is the build's own: the
//                     page has no word on it.
//   share classes     the other classes of a company left out are left out too (shareClassNames.js): "Google" is read
//                     as GOOGL alone, and GOOG is on the game's list as well.
//
// TWO TEXTS COME BACK. `rest` is the sentence without the phrase, its two sides joined with no stray comma or bracket,
// no mark twice and no mark first (a bracket or a pair of quotation marks that held the phrase alone goes with it,
// with a mark the phrase ended on inside it; an "and" or "or" that stood only between two phrases, or alone before the
// first, goes with them, after any mark too): it is stored, and the search is asked with it. `masked` is the
// sentence with every letter of the phrase made into a letter no listed name holds: the test "names a listed company"
// runs on it. The list's reader drops every mark, so in `rest` a comma would not keep the words on the two sides of
// the cut from joining into a company's name; in `masked` the phrase's words still stand between them. Its capitals
// are the sentence's own, word for word, so the rule on a capital that carries no information (formRoute.js) reads the
// same sentence it read before.
//
// THE AREA WORDS the model wrote get the same cut (areaWithoutOf), for the companies the player's own sentence left out
// and no other, and there alone "not" and "without" are phrases too, and a list that goes on is cut as it was ("chip
// stocks excluding Nvidia and peers" is stored as "chip stocks and peers"). There a word that says no stops a phrase only
// right before it ("not excluding Nvidia" stays as written): the player's own sentence has passed that rule already,
// and "drugs without a prescription, not Pfizer" loses its "not Pfizer", as the page asks.
//
// KNOWN LIMITS. A name today's reader does not read ("United", "American", "BRK.B", "Coke") is not left out by code. A
// quotation mark between the phrase and a name, two names with no joining word between them, a company form the list
// does not give the company ("Nvidia Inc." for NVIDIA Corporation), and a name of more than NAME_WORDS_MAX words leave
// the sentence as it is today. After "Inc.", "Corp.", "Co." or "Ltd." the period is the form's, so a new sentence that
// begins right there with any other word leaves it as it is today too. The list's reader reads a whole listed name in
// small letters ("waste management", "bank of america"), so such a name after a phrase is that company, left out; and
// it reads a capital word as the company whose name holds it ("Real Estate" as Alexandria Real Estate Equities), so a
// sector written so is that company, left out. A reversal said with any other word than the ones that say no ("instead
// of excluding Nvidia", "hardly anything besides Nvidia"), with a word that says no mistyped ("don t", "nobodys"), or
// with it after the phrase ("Except for Nvidia, I don't want any chip stocks"), or before a mark that ends a clause
// with a word between that mark and the phrase ("no chip stocks, e.g. memory, except Nvidia", "no chip stocks, and
// except Nvidia", "nothing-- at all except Nvidia"), is read as leaving the company out. The other way, a word that
// says no to something else in the phrase's clause keeps the sentence as it is today ("stocks with no debt besides
// Apple"). A period ends a clause only before a capital and after three small letters, so a word that says no in the
// sentence before still stops the phrase where the player typed all in small letters or the sentence ended on
// capitals ("GPUs."), or where a bracket, a dash or a quotation mark stands between the period and the capital ("I
// want no banks. (Other than Nvidia) which chip stocks?"): that sentence stays as it is today. An "and" or "or" right
// before a lone phrase stays ("software and besides Nvidia"), and so do one inside the second phrase's own bracket
// ("chips besides Nvidia (and except AMD)" leaves "chips (and)"), a closing bracket the sentence never opened and a
// sign of emphasis around the phrase ("chip stocks, *except Nvidia*" leaves "chip stocks, * *"). A question or
// exclamation mark after an abbreviation with one period goes with the phrase ("banks, insurers etc. besides
// JPMorgan?"), and one after a web address stays as after an abbreviation ("I read it on example.com. Besides
// Walmart?" leaves "I read it on example.com.?"); an ellipsis typed as one sign (U+2026) after the phrase keeps a
// space before it. Single quotation marks around a phrase whose last word is not the name itself ("'other than
// Nvidia stock'") leave the sentence as it is today: the closing mark is read as part of that word. So does a closing
// single quotation mark after the last name with any other word after it, or with a comma or a period before it
// ("'chips other than Nvidia' he said", "'chips other than Nvidia,' please"), where a double one counts; and where a
// stock word follows that mark, the opening one stays ("show 'other than Nvidia' stocks please" leaves "show
// 'please").
// LIMITS OF THE RULE ON A LIST THAT GOES ON, written and left (the one reader's look, review ASD6, among them). It
// reads a capital and counts words, and knows no name. So a short run that begins with a capital after a comma or a
// slash stops the phrase where it is no name at all ("Aside from Nvidia, AI chip stocks", "Other than Tesla, EV
// makers", a sentence typed all in capitals), and where it is a second phrase or a following word typed with a
// capital ("other than Nvidia, Besides AMD", "aside from Nvidia, Please"): that sentence stays as it is today. And a
// name nobody read still gets through in small letters ("except Delta, united"), with four words or more, with a
// sign between the comma and the name ("except Delta, "United"", "except Delta, (United)": the sign is the next
// mark; a single quotation mark there is read as the word's own, and stops the phrase), after any other mark
// ("except Delta; United"), or after an "and" behind such a mark ("(except Delta) and United", "other than Nvidia;
// and its suppliers"): a mark after the last name lets the phrase count, as it did before the rule. "and / or" with
// spaces round the slash is not the one joining word "and/or", and the phrase before it does not count. A second
// phrase after "and" need not count itself ("besides Nvidia and besides the big ones" leaves Nvidia out). "Which
// stocks other than Tesla make electric cars?" stays an idea, as it is today: "make" is no word that may follow a
// name.
// Nothing here calls a model, reads a store or reads a clock.

import { gameUniverse } from './companies.js';
import { EVERYDAY_NAMES } from './everydayNames.js';
import { companiesNamedBy, displayNameOf } from './form.js';
import { formsAlikeOf, lookupKeyOf, symbolsHoldingWord } from './sessionUniverse.js';
import { SHARE_CLASS_NAMES } from './shareClassNames.js';

/** The phrases that leave a company out, in any case (the page's own list). */
export const ASIDE_PHRASES = Object.freeze([
  'aside from', 'apart from', 'other than', 'besides', 'except', 'except for', 'excluding', 'but not', 'not including', 'not counting', 'outside of',
]);
/** In the model's area words alone, before a company the player left out, these two are phrases too. */
export const ASIDE_AREA_PHRASES = Object.freeze(['not', 'without']);
/** The words that join two names of the list; a comma and a slash join them too. */
export const ASIDE_JOINING_WORDS = Object.freeze(['and', 'or', '&']);
/**
 * The words that may follow the last name. With any other word after it the phrase does not count. In the player's
 * sentence "and" and "or" among them only before another phrase or another of these words (goesOnWell).
 */
export const ASIDE_FOLLOWING_WORDS = Object.freeze(['that', 'which', 'who', 'what', 'with', 'in', 'on', 'for', 'from', 'to', 'and', 'or', 'now', 'today', 'please']);
/** The words that go with a name and are cut with it. */
export const ASIDE_STOCK_WORDS = Object.freeze(['stock', 'stocks', 'share', 'shares']);
/**
 * The letter every letter of a cut phrase becomes in `masked` (its capital for a capital); a digit becomes "0". No
 * listed name holds a word made of this letter alone, on either list: asideFrom.test.js holds that.
 */
export const ASIDE_MASK_LETTER = 'q';

/**
 * The longest name read, in words. A few names of the research list are longer as the list spells them: one typed
 * whole is not read, and the sentence stays as it is today.
 */
const NAME_WORDS_MAX = 8;

const JOINING = new Set(ASIDE_JOINING_WORDS);
const FOLLOWING = new Set(ASIDE_FOLLOWING_WORDS);
/** The two following words that join: "and", "or". */
const FOLLOWING_JOINS = new Set(ASIDE_FOLLOWING_WORDS.filter((w) => JOINING.has(w)));
const STOCK = new Set(ASIDE_STOCK_WORDS);
/**
 * Any of these phrases as whole words, the longest first, so "except for" is read before "except". The test after the
 * phrase matters for that order: in "except Ford" the longer phrase would match "except for" and hide the shorter.
 */
const sourceOf = (phrases) => String.raw`(?<![\p{L}\p{N}])(?:${[...phrases].sort((a, b) => b.length - a.length).map((p) => p.split(' ').join(String.raw`\s+`)).join('|')})(?![\p{L}\p{N}])`;
const SENTENCE_PHRASES = sourceOf(ASIDE_PHRASES);
const AREA_PHRASES = sourceOf([...ASIDE_PHRASES, ...ASIDE_AREA_PHRASES]);
/**
 * Another phrase right after a joining word, behind the signs ONLY_A_JOINING_WORD lets stand between that word and the
 * phrase ("and besides AMD", "and (except AMD)", "or - except AMD"). Sticky: asked at the joining word's end.
 */
const PHRASE_NEXT = new RegExp(String.raw`[\s,\u2013\u2014\-([{"'\u201c\u2018\u00ab]*${SENTENCE_PHRASES}`, 'iuy');

/**
 * A word as it is typed: letters, digits, "&" and apostrophes, and the parts a period, a hyphen or an en dash joins
 * with no space ("AT&T", "Lowe's", "Amazon.com", "Coca-Cola", "Nvidia-linked"). A name is made of whole words, so
 * "Nvidia-linked" is none. An em dash joins nothing: it is a mark. A "&" that stands alone is a word.
 */
const WORD = /[\p{L}\p{N}&'\u2018\u2019]+(?:[.\u2010-\u2013-][\p{L}\p{N}&'\u2018\u2019]+)*/gu;
const wordsOf = (text) => [...text.matchAll(WORD)].map((m) => ({ start: m.index, end: m.index + m[0].length, word: m[0].toLowerCase() }));
/** What may stand between two words: white space, with a "$" written before a symbol. */
const OPEN = /^\s+\$?$/;
/** Between the phrase and its first name, a colon may stand too ("excluding: NVDA, AMD"). */
const AFTER_PHRASE = /^:?\s+\$?$/;
/** A joining mark: a comma or a slash. */
const JOINING_MARK = /^\s*[,/]\s*\$?$/;
/**
 * Between two words of one name: white space, after a period or an exclamation mark at the most ("U.S. Bancorp",
 * "Yum! Brands"), a plus sign ("Bausch + Lomb"), or a slash with no space ("Novo Nordisk A/S", "M/I Homes"; two names
 * a slash joins are no one name, since no company owns that run).
 */
const INSIDE_A_NAME = /^(?:[.!]?\s+|\s*\+\s*|\/)$/;
/**
 * A comma inside a name, only before words the list's spelling drops from its end ("Conagra Brands, Inc"): what stands
 * after the comma adds nothing to the name as the list spells it (nameAt).
 */
const COMMA_INSIDE = /^,\s+$/;
/** A last word whose period is its own: a short company form, or a dotted form ("S.A", "N.V", "U.S"). */
const ENDS_SHORT = /^(?:inc|corp|co|ltd|(?:\p{L}\.)+\p{L})$/iu;
/** Between a name and its own symbol or name in brackets: the opening bracket. */
const OPENS_BRACKET = /^\s*([([])\s*\$?$/;
/**
 * A hyphen or an en dash right after the name, alone: it ties a word on, as WORD ties two parts of one word, whether
 * the word comes at once ("Apple Inc.-linked") or later ("Nvidia- and AMD-linked names"). No mark. An em dash and two
 * hyphens are a mark ("Nvidia\u2014which ones?", "Nvidia--any ideas?").
 */
const TIES_ON = /^[-\u2010-\u2013](?![-\u2010-\u2015])/u;
/** A "but" that stands right before a phrase. */
const BUT_BEFORE = /(?<![\p{L}\p{N}])but\s+$/iu;
/**
 * Nothing but one joining word that may follow a name ("and", "or": ASIDE_FOLLOWING_WORDS; "and/or"), after any mark
 * the phrase before it ended on and before a comma or a dash, between the brackets or quotation marks that closed
 * around that phrase and open around the one after it ("(besides Nvidia) and (besides AMD)", "except Nvidia; and
 * except AMD", "except Nvidia - or - except AMD"). Its first group is what stands before the word, its second the word.
 */
const ONLY_A_JOINING_WORD = /^([\s,;:.?!\u2013\u2014\-)\]}"'\u201d\u2019\u00bb]*)(and\/or|and|or)[\s,\u2013\u2014\-([{"'\u201c\u2018\u00ab]*$/iu;
/** A single quotation mark that opens: the start, white space or an opening bracket comes before it. */
const SINGLE_OPENS = /(?:^|[\s([{])['\u2018]/gu;
/** A single quotation mark that closes, after the last one that opened: no letter or digit follows it ("'n'", and not the one in "market's"). */
const SINGLE_CLOSES = /['\u2019](?![\p{L}\p{N}])/u;
/** Does a single quotation mark stand open where the phrase begins: one opened before it, and none has closed since? */
function singleOpenAt(text, start) {
  let open = -1;
  for (const m of text.slice(0, start).matchAll(SINGLE_OPENS)) open = m.index + m[0].length;
  return open >= 0 && !SINGLE_CLOSES.test(text.slice(open, start));
}

const EVERYDAY_KEYS = new Map();
for (const [name, symbol] of EVERYDAY_NAMES) EVERYDAY_KEYS.set(symbol, [...(EVERYDAY_KEYS.get(symbol) ?? []), lookupKeyOf(name)]);

/** A text's words as the list spells words, none dropped: small letters, no apostrophe, every other mark a space. */
const plainWordsOf = (text) => String(text ?? '').normalize('NFKC').toLowerCase().replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}&]+/gu, ' ').trim().split(' ').filter(Boolean);
/**
 * The words the list's spelling drops from the end of a typed run (lookupKeyOf drops a company-form or share-type
 * tail: "Inc", "Corp", "Holdings", "Group", "plc", "Class A", "ADR", ".com"), as plain words; none where it drops none.
 * Null where the words the spelling keeps are not the run's first words, after one "the": the tail cannot be told
 * there, and such a run is read as no name ("the the Nvidia holdings").
 */
function tailOf(run, key) {
  const plain = plainWordsOf(run);
  const kept = key.split(' ');
  const from = plain[0] === 'the' && kept[0] !== 'the' ? 1 : 0;
  return kept.every((w, i) => plain[from + i] === w) ? plain.slice(from + kept.length) : null;
}
/**
 * A run of typed words as the list spells a name (lookupKeyOf: small letters, no apostrophe, a company-form tail
 * dropped), and with a possessive ending dropped ("Nvidia's" as "nvidia"). "and" is read for "&" and "&" for "and".
 * @returns {Array<{ keys: string[], tail: string[] }>} each spelling's keys, and the words the list's spelling dropped
 */
function spellingsOf(run) {
  const typed = [...new Set([run, run.replace(/['\u2018\u2019]s(?![\p{L}\p{N}])/giu, '')])];
  return typed.map((t) => {
    const key = lookupKeyOf(t);
    return { keys: [...new Set([key, key.replace(/ and /g, ' & '), key.replace(/ & /g, ' and ')])].filter(Boolean), tail: key ? tailOf(t, key) : null };
  }).filter((sp) => sp.tail !== null);
}
/** A word of a name's end as the tail test compares it: company forms alike ("Corporation" as "corp"), "&" as "and". */
const tailWordOf = (w) => (w === '&' ? 'and' : formsAlikeOf(w));
/** A listed name's own words, as the tail test compares them. */
const ownWordsOf = (name) => new Set(plainWordsOf(name).map(tailWordOf));
/**
 * Are these words all this company's own: a run of its listed name, one of its everyday names, or its symbol, and
 * after it no word but one its listed name holds ("Nvidia Corp", never "Nvidia holdings")?
 */
function ownsRun(spellings, { symbol, name }, research) {
  let own = null;
  return spellings.some(({ keys, tail }) => keys.some((key) => symbolsHoldingWord(key, { research }).has(symbol)
    || (EVERYDAY_KEYS.get(symbol) ?? []).includes(key) || key === lookupKeyOf(symbol))
    && tail.every((w) => (own ??= ownWordsOf(name)).has(tailWordOf(w))));
}
/** The longest company-form or share-type tail the list's spelling drops, in words ("New York Registry Shares"). */
const FORM_TAIL_WORDS_MAX = 4;
/**
 * Do the words from `k` on begin with what the list's spelling drops from the end of a name: "Inc", "Holdings", "plc",
 * "Class A", "common stock", "American Depositary Shares"?
 */
function formTailAt(text, words, k) {
  for (let to = k + 1; to <= words.length && to - k <= FORM_TAIL_WORDS_MAX; to += 1) {
    if (lookupKeyOf(`x ${text.slice(words[k].start, words[to - 1].end)}`) === 'x') return true;
  }
  return false;
}

/**
 * The name that begins at word `i`: the longest run of words in which the list's reader reads a company that owns the
 * whole run. The companies it reads there that own the run are the name's; one it reads in a part of the run is not
 * ("U.S. Bancorp" is not The Bancorp). A run never ends with a joining word ("Eli Lilly and" is "Eli Lilly", then "and").
 * @returns {{ to: number, pos: number, companies: object[] } | null} `to`: one past the name's last word; `pos`: one
 *   past its last character, a short form's own period with it ("Apple Inc.")
 */
function nameAt(text, words, i, { universe, research }) {
  if (JOINING.has(words[i].word)) return null;
  const gap = (k) => text.slice(words[k - 1].end, words[k].start);
  let reach = i + 1;
  while (reach < words.length && reach - i < NAME_WORDS_MAX && (INSIDE_A_NAME.test(gap(reach)) || COMMA_INSIDE.test(gap(reach)))) reach += 1;
  for (let to = reach; to > i; to -= 1) {
    if (JOINING.has(words[to - 1].word)) continue;
    const run = text.slice(words[i].start, words[to - 1].end);
    // a comma stands only before what the list's spelling drops: the words before it are the whole name already
    const key = lookupKeyOf(run);
    let commas = true;
    for (let k = i + 1; k < to && commas; k += 1) if (COMMA_INSIDE.test(gap(k))) commas = lookupKeyOf(text.slice(words[i].start, words[k - 1].end)) === key;
    if (!commas) continue;
    const spellings = spellingsOf(run);
    if (spellings.length === 0) continue;
    const own = companiesNamedBy(run, { universe }).filter((c) => ownsRun(spellings, c, research));
    if (own.length === 0) continue;
    const end = words[to - 1].end;
    const pos = text[end] === '.' && ENDS_SHORT.test(text.slice(words[to - 1].start, end)) ? end + 1 : end;
    return { to, pos, companies: own.map(({ symbol, name, by }) => ({ symbol, name, by })) };
  }
  return null;
}

/**
 * A name's own symbol or name in brackets right after it ("Nvidia (NVDA)", "Google [GOOGL and GOOG]"): a list of names
 * in one pair of brackets, each the same company or another share class of it. Any other bracket is none.
 * @returns {{ end: number, pos: number, companies: object[] } | null}
 */
function bracketAt(text, words, k, pos, named, ctx) {
  if (k >= words.length) return null;
  const opens = OPENS_BRACKET.exec(text.slice(pos, words[k].start));
  if (!opens) return null;
  const inside = listAt(text, words, k, { ...ctx, inner: true });
  if (!inside) return null;
  const closes = /^\s*([)\]])/.exec(text.slice(inside.pos));
  if (!closes || closes[1] !== CLOSES[opens[1]]) return null;
  const same = new Set([...named, ...classesOf(named, ctx.universe)].map((c) => c.symbol));
  if (!inside.companies.every((c) => same.has(c.symbol))) return null;
  return { end: inside.end, pos: inside.pos + closes[0].length, companies: inside.companies };
}

/**
 * The list of names that begins at word `i`, each with its own symbol in brackets and a stock word after it or none,
 * joined by a comma, a slash, "and", "or" or "&" (a mark and a word together too: ", and").
 * @returns {{ end: number, pos: number, companies: object[] } | null} `end`: one past the last word the list holds;
 *   `pos`: one past its last character
 */
function listAt(text, words, i, ctx) {
  const companies = [];
  let end = null;
  let pos = null;
  for (let at = i; ;) {
    const name = nameAt(text, words, at, ctx);
    if (!name) break;
    companies.push(...name.companies);
    end = name.to;
    pos = name.pos;
    let own = ctx.inner ? null : bracketAt(text, words, end, pos, name.companies, ctx);
    if (own) { companies.push(...own.companies); end = own.end; pos = own.pos; }
    if (end < words.length && STOCK.has(words[end].word) && OPEN.test(text.slice(pos, words[end].start))) {
      pos = words[end].end;
      end += 1;
      own = ctx.inner || own ? null : bracketAt(text, words, end, pos, name.companies, ctx);
      if (own) { companies.push(...own.companies); end = own.end; pos = own.pos; }
    }
    if (end >= words.length) break;
    const between = text.slice(pos, words[end].start);
    const mark = JOINING_MARK.test(between);
    if (!mark && !OPEN.test(between)) break;
    let next = end;
    if (JOINING.has(words[next].word)) {
      next += 1;
      if (next >= words.length || !OPEN.test(text.slice(words[next - 1].end, words[next].start))) break;
    } else if (!mark) break;
    at = next;
  }
  return end === null ? null : { end, pos, companies };
}

/** What stands between two names of one list (listAt): white space, with a comma or a slash in it or none. */
const AS_IN_A_LIST = /^\s*[,/]?\s*$/;
/** A comma or a slash behind the last name, alone. */
const MARK_BEHIND = /^\s*[,/]\s*$/;
/** The most words a name nobody read holds, after a comma or a slash behind the last name. */
const UNREAD_NAME_WORDS_MAX = 3;
/**
 * The list goes on with "and" or "or" at word `at`, and no listed name after it. Does the phrase count all the same:
 * right after that word stands another phrase of the list, or one of the other following words ("and besides
 * Citigroup", "and that pay a dividend")? "And/or" is one such word. With anything else there, and at the end of the
 * sentence, the list went on with words nobody read as a company ("Nvidia and its suppliers", "Nvidia, AMD and
 * Broadcomm"), and the phrase does not count.
 */
function goesOnWell(text, words, at) {
  const two = at + 1 < words.length && FOLLOWING_JOINS.has(words[at + 1].word) && text.slice(words[at].end, words[at + 1].start) === '/';
  const k = two ? at + 1 : at;
  PHRASE_NEXT.lastIndex = words[k].end;
  if (PHRASE_NEXT.test(text)) return true;
  if (k + 1 >= words.length || !/^\s+$/.test(text.slice(words[k].end, words[k + 1].start))) return false;
  const next = words[k + 1].word;
  return FOLLOWING.has(next) && !FOLLOWING_JOINS.has(next);
}
/**
 * After a comma or a slash behind the last name, from word `k` on: do one to three words stand there, the first with
 * a capital letter, up to the next mark, joining word or the end? Then a name nobody read stands there ("Delta,
 * United", "Nvidia, Broadcomm"), and the phrase does not count. Words in small letters count as they did.
 */
function unreadNameAt(text, words, k) {
  let to = k;
  while (to < words.length && !JOINING.has(words[to].word) && (to === k || OPEN.test(text.slice(words[to - 1].end, words[to].start)))) to += 1;
  return to > k && to - k <= UNREAD_NAME_WORDS_MAX && /\p{Lu}/u.test(text.slice(words[k].start, words[k].end));
}

/**
 * Does the phrase count, by what follows its last name: the end of the sentence, a mark, or a following word? A
 * hyphen that ties the next word on is no mark, and neither is a comma before a company-form or share-type tail: those
 * words were not the name's own, or the name would hold them ("Nvidia, Inc." for NVIDIA Corporation; "Nvidia, Class A").
 * With `goesOn` (the player's sentence; never the model's area words) a list that goes on with words nobody read as a
 * company stops the phrase too: goesOnWell, unreadNameAt.
 */
function followsWell(text, words, end, pos, goesOn) {
  if (end >= words.length) return true;
  const between = text.slice(pos, words[end].start).replace(/\$$/, '');
  if (TIES_ON.test(between)) return false;
  const { word } = words[end];
  if (goesOn) {
    // "and" or "or" where it would join the next name, and after it no name: only a phrase or a following word there
    if (FOLLOWING_JOINS.has(word) && AS_IN_A_LIST.test(between)) return goesOnWell(text, words, end);
    // a comma or a slash, and after it a short run that begins with a capital: a name nobody read
    if (MARK_BEHIND.test(between) && unreadNameAt(text, words, end)) return false;
  }
  if (FOLLOWING.has(word)) return true;
  if (!/\S/.test(between)) return false;
  return !(/^\s*,\s*$/.test(between) && formTailAt(text, words, end));
}

/**
 * The words that say no. A leave-out phrase with one before it in its own clause may mean the opposite: "not excluding
 * Nvidia", "nothing other than Nvidia", "no chip stocks except Nvidia", "I don't want anything except Nvidia".
 */
export const ASIDE_NO_WORDS = Object.freeze(['no', 'not', 'never', 'none', 'nothing', 'nobody', 'nowhere', 'noone', 'no-one', 'neither', 'nor', 'without', 'cannot']);
/**
 * The verbs "n't" joins, for the forms typed with no apostrophe: "dont", "wouldnt", "aint". With an apostrophe, any
 * word that ends in n't says no.
 */
export const ASIDE_NT_VERBS = Object.freeze(['do', 'does', 'did', 'is', 'are', 'was', 'were', 'ca', 'wo', 'would', 'could', 'should', 'have', 'has', 'had', 'ai', 'must', 'need', 'might', 'sha', 'dare', 'ought']);
/** An apostrophe as people type it: straight, curly (either way), a low quotation mark, a modifier letter, a backtick, an acute accent, a prime, a full-width one. */
const APOSTROPHES = "'\u2018\u2019\u201a\u02bc`\u00b4\u2032\uff07";
/**
 * A word that says no, whole: a word that only holds one is none ("notable", "piano", "no-brainer", "non-US"), and
 * neither is the "No." of a number ("No. 1"). A hyphen makes it part of another word only with a letter or a digit on
 * the hyphen's other side: "nothing--except" and "nothing- except" say no. "nobody's" says no.
 */
const SAYS_NO = new RegExp(`(?<![\\p{L}\\p{N}]|[\\p{L}\\p{N}][-\\u2010\\u2011])(?:${ASIDE_NO_WORDS.join('|')}|\\p{L}+n[${APOSTROPHES}]t|(?:${ASIDE_NT_VERBS.join('|')})nt)(?![\\p{L}\\p{N}]|[-\\u2010\\u2011][\\p{L}\\p{N}]|\\.\\s?\\p{N})`, 'iu');
/** The same word as the last thing in a text: right before the phrase. */
const SAYS_NO_LAST = new RegExp(`(?:${SAYS_NO.source})$`, 'iu');
/** An aside that opened and closed: a pair of brackets or of double quotation marks, with what it holds. */
const ASIDE_PAIR = /\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}|"[^"]*"|\u201c[^\u201c\u201d]*\u201d|\u00ab[^\u00ab\u00bb]*\u00bb/gu;
/**
 * Where a clause ends: a question or exclamation mark, a line break, a period that plainly ends a sentence (after three
 * small letters or more, with a space and a capital after it), a comma, a semicolon, a colon, an opening bracket, and a
 * dash (an en or em dash, two hyphens, a hyphen with a space on each side). Any other period is a word's own ("U.S.",
 * "St. Louis", "5.5", "Inc. Apple"), and so is every other sign ("and/or", "50%", "S&P", "$5", "P/E").
 */
const CLAUSE_END = /[?!\r\n,;:([{\u2013\u2014]|\s-\s|--|(?<=\p{Ll}{3})\.(?=\s+\p{Lu})/gu;
/**
 * What stands right before the phrase with no word in between: any sign but a period, a question mark or an
 * exclamation mark (white space and a line break, a comma, a dash, an opening bracket or quotation mark, "*", "/"), and
 * an ellipsis. It sets the phrase off from its own clause, and ends none.
 */
const SETS_OFF = /(?:[^\p{L}\p{N}.?!]|\.{2,})+$/u;
/**
 * Does a word that says no stand before `upTo`, in the same clause, after `from` (where the last cut ended)? An aside
 * that opened and closed before the phrase is skipped: it is no part of the clause, and ends none ("I don't want any
 * (large) chip stocks except Nvidia"). With `rightBefore` (the model's area words) only a word that says no as the last
 * word before the phrase counts ("not excluding Nvidia").
 */
function saysNoBefore(text, from, upTo, rightBefore = false) {
  const before = text.slice(from, upTo).replace(ASIDE_PAIR, (pair) => ' '.repeat(pair.length));
  const own = before.replace(SETS_OFF, '').length;
  // one letter more, so the capital that begins the phrase is seen after a period ("... banks. Other than Nvidia")
  let start = 0;
  for (const m of `${before}${text.slice(upTo, upTo + 1)}`.matchAll(CLAUSE_END)) if (m.index < own) start = m.index + m[0].length;
  return (rightBefore ? SAYS_NO_LAST : SAYS_NO).test(before.slice(start, own));
}

const TRAILING = /[\s,;:\u2013\u2014-]+$/u;
const LEADING = /^[\s,;:.?!\u2013\u2014-]+/u;
/** The left side ends on an abbreviation's own period: its last word holds another one, after a letter ("U.S.", "e.g."; not "5.5."). */
const ENDS_ABBREVIATED = /\p{L}\.\S*\.$/u;
const CLOSES = Object.freeze({ '(': ')', '[': ']', '{': '}' });
/** The quotation mark that closes each one that opens. */
const CLOSES_QUOTE = Object.freeze({ '"': '"', "'": "'", '\u201c': '\u201d', '\u2018': '\u2019', '\u00ab': '\u00bb' });
/** A quotation mark that opens, at the end of the left side: the start, white space or an opening bracket comes before it. */
const OPENING_QUOTE = /(?:^|[\s([{])["'\u201c\u2018\u00ab]$/u;
/** The marks a phrase ended on, right before the bracket that closes ("(other than Nvidia.)"). */
const MARKS_BEFORE_A_CLOSER = /^[\s,;:.?!\u2013\u2014-]+(?=[)\]}])/u;
/** Nothing but marks. */
const ONLY_MARKS = /^[\s,;:.?!\u2013\u2014-]+$/u;
/** A quotation mark that closes: the end, white space or a mark comes after it. */
const CLOSING_QUOTE = /^["'\u201d\u2019](?=$|[\s,.;:?!)\]}])/u;
/**
 * The two sides of a cut, joined as a person would write them: the mark before the phrase goes with it; a bracket or
 * a pair of quotation marks that held the phrase alone goes with it, with a mark the phrase ended on inside it, and so
 * does one that opened for the phrase and never closed; where nothing but marks is left on the right, only a mark that
 * ends the sentence stays; no mark stands right after an opening bracket or quotation mark; and where the left side
 * ends a sentence the right side brings no second mark ("chip stocks. Other than Nvidia. What else?"). No stray comma
 * or bracket is left behind.
 */
function joinedOf(left, right) {
  let l = left.replace(TRAILING, '');
  let r = right.replace(/^\s+/, '').replace(MARKS_BEFORE_A_CLOSER, '');
  const opens = () => Object.hasOwn(CLOSES, l.at(-1)) || OPENING_QUOTE.test(l);
  // the pair that held the phrase alone, with a mark the phrase ended on inside it; and the opener of one that never
  // closed, where nothing but marks follows
  while (l && opens()) {
    const inside = r.replace(LEADING, '');
    if (inside && inside[0] !== (CLOSES[l.at(-1)] ?? CLOSES_QUOTE[l.at(-1)])) break;
    l = l.slice(0, -1).replace(TRAILING, '');
    if (inside) r = inside.slice(1).replace(/^\s+/, '');
  }
  if (!l) return r.replace(LEADING, '');
  if (ONLY_MARKS.test(r)) r = r.replace(/[^.?!]/g, '');
  if (!r) return l;
  if (opens()) return `${l}${r.replace(LEADING, '')}`;
  // no mark twice; a question or exclamation mark after an abbreviation's period is the sentence's own end, and stays
  if (/[.?!]$/.test(l)) r = r.replace(ENDS_ABBREVIATED.test(l) ? /^[,.;:]+\s*/ : /^[,.;:?!]+\s*/, '');
  if (!r) return l;
  return /^[,.;:?!)\]}]/.test(r) || CLOSING_QUOTE.test(r) ? `${l}${r}` : `${l} ${r}`;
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
 * The companies a text leaves out, or null when no phrase of it counts, or when the rule on a list that goes on
 * stopped one of the player's phrases.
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
    // a "but" right before the phrase goes with it: "but not including Nvidia" leaves no "but" behind
    const last = cuts.at(-1)?.to ?? 0;
    const but = BUT_BEFORE.exec(text.slice(0, m.index));
    const start = but && but.index >= last ? but.index : m.index;
    if (!list || !followsWell(text, words, list.end, list.pos, !among) || (among && !list.companies.every((c) => among.has(c.symbol))) || saysNoBefore(text, last, start, Boolean(among))) {
      // a phrase that the rule on a list that goes on alone stops takes the sentence with it: no phrase of it counts
      if (list && !among && followsWell(text, words, list.end, list.pos, false) && !saysNoBefore(text, last, start)) return null;
      // this phrase does not count: the next is looked for from its second letter on ("but not including Nvidia")
      phrases.lastIndex = m.index + 1;
      continue;
    }
    // a joining word that stood only between two phrases, or alone before the first, goes with them, as a cut of its
    // own: "other than Nvidia and other than AMD", "And other than Nvidia, which chip stocks?". The brackets or
    // quotation marks around each phrase stay beside their own phrase, and go with it there.
    const joining = ONLY_A_JOINING_WORD.exec(text.slice(last, start));
    if (joining) cuts.push({ from: last + joining[1].length, to: last + joining[1].length + joining[2].length, ended: false, companies: [] });
    // a single quotation mark that stands open closes right after the last name: the word pattern took it for the
    // name's own, and it is the sentence's ("'other than Nvidia' for banks", "'chip stocks other than Nvidia'")
    const to = /['\u2019]$/.test(text.slice(start, list.pos)) && singleOpenAt(text, start) ? list.pos - 1 : list.pos;
    // `ended`: the cut ends with a short form's own period ("Nvidia Corp.")
    cuts.push({ from: start, to, ended: text[list.pos - 1] === '.' && list.pos > words[list.end - 1].end, companies: list.companies });
    phrases.lastIndex = list.pos;
  }
  if (cuts.length === 0) return null;
  const companies = cuts.flatMap((c) => c.companies).filter((c, i, all) => all.findIndex((d) => d.symbol === c.symbol) === i);
  let rest = text;
  for (const cut of [...cuts].reverse()) {
    // a short form's period that ended the sentence too stays where a new sentence begins ("… Nvidia Corp. What else?")
    const right = rest.slice(cut.to);
    rest = joinedOf(rest.slice(0, cut.from), cut.ended && /^\s+\p{Lu}/u.test(right) ? `.${right}` : right);
  }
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
