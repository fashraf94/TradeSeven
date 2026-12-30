// api/_utils/sharedResearch/formRoute.js
//
// Beta task 1.5 (a typed direction as a way in) — WHICH ROUTE A SENTENCE TAKES, pure. The read step's one model call
// (formPrompt.js buildFormReadSystemPrompt, no search) says which of four kinds the player's sentence is; code decides
// the route here and only ever tightens: the route is an idea unless every condition for another holds (build prompt
// section 3.2, and the plan's rulings of 13 Dec on how task 1.6's companiesNamedBy is read).
//
//   always an idea   the read failed, or its answer is not one code reads; the sentence holds an event word
//                    (eventWordOf) or a figure with a unit (percentsIn, FORM_FIGURE_WITH_UNIT)
//   direction        the model said so, its area words pass the honesty checks and fit FORM_AREA_WORDS_MAX, and
//                    companiesNamedBy finds no listed company named by strict, everyday or lower case (a company read
//                    only by `whole`, "waste management stocks", leaves the model's reading standing); the area words
//                    bring no figure and no listed company of their own, read the same way, save one the player's
//                    sentence names only by `whole` (the model repeating the player's phrase: the plan's ruling on Q4)
//   one_company      the model said so, companiesNamedBy finds exactly one listed company (by any reading, `whole`
//                    too), and it is the company the model gave
//   none             the model said so, with one of the three kinds, and no listed company is named by strict, everyday
//                    or lower case (the plan's "one more rule")
//
// A CAPITAL THAT CARRIES NO INFORMATION (the exam thread's rule, 24 Dec 2026). On the research list an ordinary word
// with a capital can be read as a company's name by `strict` ("Uranium", "Natural gas", "Grocery stores"), and a phone
// adds that capital by itself: a direction then became an idea, which opens one plan where a direction opens up to
// three. For a read the model calls a direction or none, AND ONLY THERE, a `strict` reading does not count when it rests
// only on such a capital: the first word's, every word's in a text where every word begins with one, or all of them in
// a text wholly in capitals. Code lowers those capitals (capitalsLoweredOf) and reads again: the company counts only
// if it is still named by strict, everyday or lower case. The same rule reads the model's area words. A capital inside
// text written in ordinary case keeps its full weight, and so does a word wholly in capitals (a symbol typed on
// purpose) unless the whole text is in capitals. An idea reading, the one_company branch, the event words, the figures
// and what is stored as `named` (every reading, capitals as typed) are as they were.
//
// THE LATER WORD'S CAPITAL (the exam thread's ruling, 25 Dec 2026): "A capital on a later word of a name is a capital
// inside the sentence, so it keeps its weight." In text written in ordinary case, a company's name typed first whose
// later word carries a capital still counts as named, as it did before the rule ("Home Depot rivals", "Union Pacific
// rivals": an idea). A part of a name after a hyphen is a later word ("Coca-Cola rivals"). A name of one word typed
// first stays as the rule left it ("Dow rivals": a direction), and so does a name whose later words carry no capital
// ("Union pacific rivals", "Phillips 66 rivals"). A text where every word begins with a capital, and a text wholly in
// capitals, are as the rule left them. A name's words are compared as companiesNamedBy spells them: a possessive
// ending, a mark after a word, a dropped apostrophe and "and" for "&" do not hide a name (namedFirstWithALaterCapital).
//
// A DIRECTION THAT LEAVES COMPANIES OUT (the plan thread's page of 29 Dec 2026; asideFrom.js). "Give me other semi
// stocks aside from NVDA, AVGO, and AMD" names three companies only to leave them out, and was an idea. For a read the
// model calls a direction, AND ONLY THERE, a company that stands only in a leave-out phrase no longer counts as named:
// the test runs on the sentence with the phrase masked, so any other company named there still makes it an idea. The
// model's area words get the same cut, for those companies alone, and then the tests they had; nothing left of them is
// an idea. A company the sentence left out no longer counts as named in the area words, however the model wrote it
// ("chip stocks beyond Nvidia"); any other company there still does. The route block of such a direction keeps what
// was left out (`asideFrom`: the companies with how each was read, their other share classes, and the sentence without
// the phrase). The event words, the figures and `named` are read on the whole sentence, as they were; an idea reading,
// one company and none are untouched, and a sentence with no such phrase is stored byte for byte as before.
//
// The model's own reading is stored beside code's (`said`), as the premise keeps `stateSaid`, with the reason code
// overrode it (`overrode`), and everything companiesNamedBy returned (`named`, with `by`) whatever the route. The model's
// plain line is stored (`line`) and never shown; a none form shows only its fixed line (`shown`). Code reads the names
// by the list's own names, so the same sentence reads the same way in every form. Nothing here calls a model, reads a
// store or reads a clock: the route adds the call's step id, cost and times.

import { FORM_ROUTES, FORM_NONE_KINDS, FORM_AREA_WORDS_MAX, FORM_READ_WORDS_VERSION } from '../../../src/constants/sharedResearch.js';
import { asideFromOf, asideSymbolsOf, areaWithoutOf } from './asideFrom.js';
import { gameUniverse } from './companies.js';
import { companiesNamedBy, companyOf, eventWordOf, percentsIn, wordsFailOf } from './form.js';
import { FORM_FIGURE_WITH_UNIT, FORM_NONE_LINES } from './formWords.js';

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** The model's plain line is stored, never shown: kept to this many characters. */
const READ_LINE_MAX = 300;
/** The readings by which a named company moves a direction or a none reading to an idea (the plan's ruling, 13 Dec). */
export const NAMES_A_COMPANY = Object.freeze(['strict', 'everyday', 'lower case']);

// ── a capital that carries no information ──────────────────────────────────────────────────────────────────────────

const lettersOf = (s) => (String(s).match(/\p{L}+/gu) ?? []).join('');
/** Every letter that has a case is a capital, and there is at least one. */
const inCapitals = (letters) => letters !== '' && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
const isCapital = (ch) => ch !== ch.toLowerCase();
/** A word wholly in capitals, two letters or more ("GO", "NVDA", "U.S.", "AT&T"): a symbol typed on purpose. */
const typedOnPurpose = (word) => { const letters = lettersOf(word); return [...letters].length >= 2 && inCapitals(letters); };
/**
 * How a word begins: 'capital' or 'small' by its first letter, or 'none' when it holds no letter and no digit, or
 * begins with a digit ("3M", "5G"): such a word has no case to read at its start, counts neither for nor against a
 * text where every word begins with a capital, and is left as typed.
 */
function startOf(word) {
  const m = /[\p{L}\p{N}]/u.exec(word);
  if (!m) return 'none';
  const first = String.fromCodePoint(word.codePointAt(m.index));
  if (!/\p{L}/u.test(first)) return 'none';
  return isCapital(first) ? 'capital' : 'small';
}
/**
 * A word with its capitals that carry no information lowered. Each run of letters is read by itself ("Weight-Loss" is
 * two): a run that begins with a capital and is otherwise small has that first letter lowered, a one-letter run too
 * ("A", "I"). A run wholly in capitals of two letters or more keeps its weight, and so does a run with a capital
 * after its first letter ("Trucks Like FedEx": that capital is not a first capital, and nothing more is loosened).
 * `first`: the word is the first word of the text. The rule's case 1 lowers its first letter and no other, whatever
 * the letters after it ("DoorDash rivals" is read as "doorDash rivals"; review, 24 Dec 2026); only a first run wholly
 * in capitals, two letters or more, keeps its weight there.
 * `firstRunOnly`: the first word of a text in ordinary case has only its first letter lowered.
 */
function wordLoweredOf(word, { first = false, firstRunOnly = false } = {}) {
  if (typedOnPurpose(word)) return word;
  let i = -1;
  return word.replace(/\p{L}+/gu, (run) => {
    i += 1;
    if (firstRunOnly && i > 0) return run;
    const [head, ...rest] = [...run];
    const tail = rest.join('');
    if (!isCapital(head)) return run;
    // a capital after the run's first letter: the run keeps its weight, unless it begins the text and is not wholly in capitals
    if (tail !== tail.toLowerCase() && (!(first && i === 0) || inCapitals(run))) return run;
    return head.toLowerCase() + tail;
  });
}

/**
 * How a text is cased, as the rule reads it: 'capitals' (wholly in capitals), 'every word' (every word that has a case
 * at its start begins with a capital), else 'ordinary'. With its tokens (white space kept), how each begins (startOf)
 * and where its first word is: the first token that holds a letter or a digit, or -1.
 */
function casingOf(s) {
  if (inCapitals(lettersOf(s))) return { casing: 'capitals', tokens: [], starts: [], at: -1 };
  const tokens = s.split(/(\s+)/);
  const starts = tokens.map((t) => (/^\s*$/.test(t) ? 'space' : startOf(t)));
  const read = starts.filter((k) => k === 'capital' || k === 'small');
  const at = tokens.findIndex((t) => /[\p{L}\p{N}]/u.test(t));
  return { casing: read.length > 0 && read.every((k) => k === 'capital') ? 'every word' : 'ordinary', tokens, starts, at };
}

/**
 * The text with every capital that carries no information lowered (the exam thread's rule, 24 Dec 2026, made exact):
 *   - the whole text is in capitals: everything is lowered;
 *   - every word begins with a capital: each word is lowered by wordLoweredOf (a word wholly in capitals, two letters
 *     or more, keeps its weight: "Chips Like NVDA"; a word with a capital after its first letter keeps its weight
 *     too, unless it is the first word of the text);
 *   - otherwise, text in ordinary case: only the first word, and only its first letter (a first word wholly in
 *     capitals, two letters or more, is a symbol typed on purpose and keeps its weight: "GO stores are expanding").
 * The first word of the text is the first that holds a letter or a digit; its first letter is lowered in both cases.
 * Every other capital stays as typed: one inside text written in ordinary case keeps its full weight.
 * Pure; a text with no such capital comes back as it was.
 */
export function capitalsLoweredOf(text) {
  const s = String(text ?? '');
  const { casing, tokens, starts, at } = casingOf(s);
  if (casing === 'capitals') return s.toLowerCase();
  if (casing === 'every word') return tokens.map((t, i) => (starts[i] === 'capital' ? wordLoweredOf(t, { first: i === at }) : t)).join('');
  // ordinary case: the first word of the text, when it begins with a capital
  if (at < 0 || starts[at] !== 'capital') return s;
  return tokens.map((t, i) => (i === at ? wordLoweredOf(t, { first: true, firstRunOnly: true }) : t)).join('');
}

// ── the later word's capital (the exam thread's ruling, 25 Dec 2026) ───────────────────────────────────────────────

/**
 * The spellings of one word, as companiesNamedBy spells a text before it looks for a name (form.js spelledOf): its
 * letters and digits in small letters with each apostrophe dropped ("Macy's" and "Macys" are one word), and with a
 * possessive ending dropped too ("Pacific's," as "pacific"). The marks around a word are no part of it.
 */
const spellingsOf = (word) => {
  const key = (w) => w.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  return [...new Set([key(word), key(word.replace(/['\u2018\u2019]s\b/gi, ''))])].filter((k) => k !== '');
};
/**
 * Where a word ends. A listed name's words end at white space and at a hyphen ("Coca-Cola" is two words): the ruling
 * names the hyphen and no other mark, so "Monday.Com" is one word. A typed text is read that way, and also the way
 * companiesNamedBy ends a word (form.js spelledOf), at white space and at every mark but "&" and an apostrophe: a
 * mark typed with no space after it does not glue a name's word to the next ("Union Pacific,and its rivals").
 * One case is still missed, and known: a listed word that itself holds a mark, typed as listed and then followed by a
 * mark with no space ("Alarm.com Holdings,and rivals"). Neither reading matches it. Counted over both lists on 25 Dec
 * 2026: ten names of the research list are missed this way, and no game company.
 */
const NAME_WORD_ENDS = /[\s\p{Pd}]+/u;
const TYPED_WORD_ENDS = [NAME_WORD_ENDS, /[^\p{L}\p{N}&'\u2018\u2019]+/u];
/**
 * The words of a text or of a listed name, each as typed and with its spellings. A "&" that stands alone is the word
 * "and": "Church and Dwight" is the name listed as "Church & Dwight". A mark with no letter and no digit is no word.
 */
const nameWordsOf = (s, ends) => String(s ?? '').split(ends)
  .map((typed) => ({ typed, keys: typed === '&' ? ['and'] : spellingsOf(typed) })).filter((w) => w.keys.length > 0);
const sameWord = (a, b) => a.keys.some((k) => b.keys.includes(k));
const holdsCapital = (word) => [...lettersOf(word)].some(isCapital);

/**
 * In text written in ordinary case, is the listed `name` typed first with a capital on one of its later words? The
 * text's first word begins with a capital; from it on, the typed words are the name's own words in the name's order,
 * from any word of the name ("Home Depot" for "The Home Depot, Inc."); and one of those words after the first holds a
 * capital. A word after the name is not the name's ("Dow Chemical rivals": "Chemical" is no word of "Dow Inc."), and a
 * later word with no capital brings nothing back ("Union pacific rivals", "Phillips 66 rivals"). Words are compared as
 * companiesNamedBy spells them (spellingsOf), so a possessive ending, a mark after the word and a dropped apostrophe
 * do not hide a name's word ("Union Pacific's, and its rivals"; "Macys Inc rivals"), but for the one case named at
 * TYPED_WORD_ENDS. Never true of a text where every
 * word begins with a capital or one wholly in capitals: those are as the rule of 24 Dec left them.
 * Read only for a company the strict test already names in the text as typed (countsIn), so this decides one thing:
 * whether the capital the text's first word lost was a name's own, typed on purpose.
 */
function namedFirstWithALaterCapital(text, name) {
  const { casing, tokens, starts, at } = casingOf(String(text ?? ''));
  if (casing !== 'ordinary' || at < 0 || starts[at] !== 'capital') return false;
  // the name as listed, and without its "and" or "&": "Church Dwight" is typed for "Church & Dwight" too
  const whole = nameWordsOf(name, NAME_WORD_ENDS);
  const listings = [whole, whole.filter((w, i) => i === 0 || !w.keys.includes('and'))];
  return TYPED_WORD_ENDS.some((ends) => {
    // the token at `at` holds a letter or a digit, so the text has a first word however its words end
    const typed = nameWordsOf(tokens.slice(at).join(''), ends);
    return listings.some((listed) => listed.some((word, from) => {
      if (!sameWord(typed[0], word)) return false;
      for (let j = 1; j < typed.length && from + j < listed.length && sameWord(typed[j], listed[from + j]); j += 1) if (holdsCapital(typed[j].typed)) return true;
      return false;
    }));
  });
}

/**
 * Does a reading of `text` count as naming a company, for a read the model calls a direction or none? By everyday or
 * lower case: yes, as before (they read any case). By strict: only where the company is still named by strict, everyday
 * or lower case once the capitals that carry no information are lowered, or where its name is typed first with a
 * capital on a later word (namedFirstWithALaterCapital; 25 Dec 2026). `whole` never counted and does not now.
 * @returns {(n: { symbol: string, by: string }) => boolean}
 */
function countsIn(text, universe) {
  const lowered = capitalsLoweredOf(text);
  let still = null;
  const stillNamed = (symbol) => {
    if (lowered === text) return true;
    still ??= new Set(companiesNamedBy(lowered, { universe }).filter((n) => NAMES_A_COMPANY.includes(n.by)).map((n) => n.symbol));
    return still.has(symbol);
  };
  return (n) => NAMES_A_COMPANY.includes(n.by) && (n.by !== 'strict' || stillNamed(n.symbol) || namedFirstWithALaterCapital(text, n.name));
}

/** The first figure with a unit in the player's words ("$10 billion", "40%"), as written or as a percent; else null. */
export function figureOf(text) {
  const s = String(text ?? '');
  const money = FORM_FIGURE_WITH_UNIT.exec(s);
  if (money) return clean(money[0]);
  const percents = percentsIn(s);
  return percents.length ? `${percents[0]}%` : null;
}

/** The route block of a read that could not run, or whose decision threw: an idea, as in any doubt. */
export function failedReadRouteOf(reason) {
  return {
    state: 'read', kind: 'idea', said: null, overrode: 'read_failed', failed: String(reason ?? 'read_failed'), named: [], eventWord: null, figure: null,
    area: null, company: null, noneKind: null, line: null, shown: null, wordsVersion: FORM_READ_WORDS_VERSION,
  };
}

/**
 * The route block when formRouteOf itself threw on a reply (the route answers 200 as an idea): the model's own reading
 * and the names the sentence holds are kept where they can be read (review DWA-9), so the measurement loses nothing.
 */
export function threwRouteOf({ sentence, turn, universe = gameUniverse }) {
  const route = failedReadRouteOf('route_threw');
  const said = turn?.ok === true && FORM_ROUTES.includes(turn.output?.reading) ? turn.output.reading : null;
  let named = [];
  try {
    named = companiesNamedBy(String(sentence ?? ''), { universe }).map(({ symbol, name, by }) => ({ symbol, name, by }));
  } catch {
    named = []; // the names stay unread: the route is an idea all the same
  }
  return { ...route, said, named };
}

/**
 * The route a sentence takes after its read step.
 * @param {{ sentence: string, turn: { ok: boolean, output?: object, reason?: string }|null, universe?: object }} p
 *   `turn`: the read call's result (modelTurn.js runTurn), null when no call was made; `universe`: the session's list
 * @returns {object} the route block: { state: 'read', kind, said, overrode, failed, named, eventWord, figure, area,
 *   company, noneKind, line, shown, wordsVersion }; a direction that leaves companies out has `asideFrom` too
 *   ({ companies, classes, rest }: asideFrom.js)
 */
export function formRouteOf({ sentence, turn, universe = gameUniverse }) {
  const text = String(sentence ?? '');
  const named = companiesNamedBy(text, { universe }).map(({ symbol, name, by }) => ({ symbol, name, by }));
  const output = turn?.ok === true && turn.output && typeof turn.output === 'object' && !Array.isArray(turn.output) ? turn.output : null;
  const said = output && FORM_ROUTES.includes(output.reading) ? output.reading : null;
  const failed = output ? null : turn ? (turn.ok === true ? 'unparseable_output' : String(turn.reason ?? 'read_failed')) : 'no_call';
  const base = {
    state: 'read', said, failed, named, eventWord: eventWordOf(text), figure: figureOf(text), area: null, company: null, noneKind: null,
    line: clean(output?.plain).slice(0, READ_LINE_MAX) || null, shown: null, wordsVersion: FORM_READ_WORDS_VERSION,
  };
  const idea = (overrode) => ({ ...base, kind: 'idea', overrode });
  if (!output) return idea('read_failed');
  if (!said) return idea('unrecognised');
  if (said === 'idea') return idea(null);
  // always an idea: an event word, or a figure with a unit (code only tightens)
  if (base.eventWord) return idea('event_word');
  if (base.figure) return idea('figure');
  if (said === 'one_company') {
    // exactly one listed company named, by any reading, and the one the model gave: its company as companyOf resolves it,
    // and its name as companiesNamedBy reads it ("Apple" names AAPL on the research list, where companyOf finds several
    // names that begin so) — together exactly that one symbol, or an idea
    if (named.length !== 1) return idea('company_count');
    const givenName = clean(output.company?.name);
    const given = new Set([
      companyOf(output.company ?? {}, { universe }).symbol,
      ...(givenName ? companiesNamedBy(givenName, { universe }) : []).map((n) => n.symbol),
    ].filter(Boolean));
    if (given.size !== 1 || !given.has(named[0].symbol)) return idea('company_mismatch');
    return { ...base, kind: 'one_company', overrode: null, company: { symbol: named[0].symbol, name: named[0].name } };
  }
  // direction and none: a company named by strict, everyday or lower case makes it an idea; `whole` alone does not, and
  // neither does a strict reading that rests only on a capital that carries no information (countsIn; 24 Dec 2026).
  // `named` itself is stored as it was read, capitals as typed.
  // A direction that leaves companies out (asideFrom.js): the same test, on the sentence with the leave-out phrase
  // masked, so a company that stands only in the phrase does not count and any other company still does. A sentence
  // that is nothing but the phrase is read as it was. With no such phrase `tested` is the sentence and `there` is `named`
  const cut = said === 'direction' ? asideFromOf(text, { universe }) : null;
  const aside = cut && /[\p{L}\p{N}]/u.test(cut.rest) ? cut : null;
  const tested = aside ? aside.masked : text;
  const there = aside ? companiesNamedBy(tested, { universe }) : named;
  if (there.some(countsIn(tested, universe))) return idea('names_company');
  if (said === 'direction') {
    const wrote = clean(output.area);
    if (!wrote) return idea('unrecognised');
    // the model's area words get the same cut, for the companies the player left out and no other ("semiconductor
    // stocks (excluding NVDA, AVGO, AMD)" is stored as "semiconductor stocks"); nothing left of them is an idea
    const setAside = aside ? asideSymbolsOf(aside) : null;
    const area = setAside ? clean(areaWithoutOf(wrote, setAside, { universe })) : wrote;
    if (!area) return idea('area_words');
    if (area.length > FORM_AREA_WORDS_MAX || wordsFailOf(area)) return idea('area_words');
    // the model's area words bring no figure and no listed company of their own: the player named none by strict,
    // everyday or lower case, or the sentence would be an idea by now (review DWA-6; a tightening, rule 5). A company
    // the area words read by strict, everyday or lower case counts, as in the player's sentence, unless the sentence
    // already names it only by `whole`: then the model has only repeated the player's phrase ("quantum computing
    // stocks", area "Quantum Computing"), and the direction stands (the plan's ruling on Q4, 14 Dec). A capital that
    // carries no information turns that `whole` reading into a strict one ("Quantum computing stocks"), so the sentence
    // is read with those capitals lowered too: a first capital changes nothing here either (review, 24 Dec 2026)
    const small = capitalsLoweredOf(text);
    const namedSmall = small === text ? [] : companiesNamedBy(small, { universe });
    const repeated = (n) => [...named, ...namedSmall].some((p) => p.symbol === n.symbol && p.by === 'whole');
    // the area words are read by the same rule on their capitals ("uranium", written back as "Uranium")
    const countsInArea = countsIn(area, universe);
    // a company the player's own sentence left out does not count as named here, however the model wrote it ("chip
    // stocks beyond Nvidia", "non-Nvidia chip makers"); any other company still does
    const namedInArea = (n) => countsInArea(n) && !repeated(n) && !setAside?.has(n.symbol);
    if (figureOf(area) || companiesNamedBy(area, { universe }).some(namedInArea)) return idea('area_words');
    // what was left out is stored on such a direction alone: every other form has no such field
    const asideFrom = aside ? { asideFrom: { companies: aside.companies, classes: aside.classes, rest: aside.rest } } : {};
    return { ...base, kind: 'direction', overrode: null, area, ...asideFrom };
  }
  if (!FORM_NONE_KINDS.includes(output.noneKind)) return idea('unrecognised');
  return { ...base, kind: 'none', overrode: null, noneKind: output.noneKind, shown: FORM_NONE_LINES[output.noneKind] };
}
