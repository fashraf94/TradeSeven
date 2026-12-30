// scripts/connections/checks.mjs
//
// Connections, first build: WHAT CODE CHECKS BEFORE A ROW LIVES (the plan thread's page of 30 Dec 2026, section 5), and
// which search results the model is shown at all (section 4, A2). Pure: no network, no clock, no model. The run's day is
// handed in.
//
// THE RULE ABOVE ALL OTHERS: no source, no connection. A row that fails one check is out. Nothing here repairs a row,
// and nothing asks the model again.
//
//   1. THE QUOTE stands in that result's title or inside ONE of its extracts, never across two, letter for letter, once
//      spaces, quote marks and dashes are evened out (evenOut). It has 6 to 30 words.
//   2. THE FACT'S NAMES AND NUMBERS stand in the quote, the title or the site's name. Every word of the source's short
//      name that begins with a capital stands in the title or in the site's address: the model writes that name, and
//      nothing else checks it.
//   3. THE SENTENCE (`say`) holds no digit and names no company.
//   4. THE WORDS. `say` and `fact` are one sentence each, end with a period and keep to their lengths. `say` has none of
//      SAY_ONLY_WORDS, and neither has a word of NO_WORDS or a form of one.
//   5. THE GROUP fits the source (list.mjs fitsGroup). A row whose group does not fit is left out of that map.
//
// WHAT "NAMES NO COMPANY" READS (check 3). The page's reading first: the research form's own name test on the wide
// list, with the sentence's first letter made small, since a capital at the start of a sentence is not a name's
// ("Nuclear plants run on uranium." is no company; "Nvidia chips fill data centers." still is). That reading alone lets a
// company's name through as the FIRST word of a sentence (76 of the list's 130 names, measured on 30 Dec 2026) and seven
// of the list's names anywhere (several companies share the word: "Constellation", "Williams"). So two more readings, the
// builder's own, each of which can only refuse more:
//   - a short name of the list's own 130 companies, written with its capitals as the list writes it, anywhere;
//   - a first word that is, by itself, a company's ticker or its whole listed name ("Oklo", "ARM"), where the same test
//     reads the sentence as written and names that company.
// A capital that begins the sentence is still no name by itself: "Nuclear" is only a part of a longer name.

import { companiesNamedBy } from '../../api/_utils/sharedResearch/form.js';
import { RESEARCH_SESSION_UNIVERSE, lookupKeyOf } from '../../api/_utils/sharedResearch/sessionUniverse.js';
import { BUYS, fitsGroup } from './list.mjs';

// ── evening out ─────────────────────────────────────────────────────────────────────────────────────────────────────────

// The characters are built from their numbers, never typed: an editor can turn a typed escape into the character itself.
const chars = (...codes) => String.fromCodePoint(...codes);
const span = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join('');
const classOf = (text) => new RegExp(`[${text}]`, 'gu');
/** Every dash from U+2010 to U+2015, and the minus sign U+2212: each is read as "-". */
const DASHES = classOf(span(0x2010, 0x2015) + chars(0x2212));
/** Curved and low single quote marks, the prime, the acute accent and the backtick: each is read as "'". */
const SINGLE_MARKS = classOf(chars(0x2018, 0x2019, 0x201A, 0x201B, 0x2032, 0x00B4, 0x0060));
/** Curved and low double quote marks, the double prime and the two angle marks: each is read as '"'. */
const DOUBLE_MARKS = classOf(chars(0x201C, 0x201D, 0x201E, 0x201F, 0x2033, 0x00AB, 0x00BB));
const ELLIPSIS = chars(0x2026);

/**
 * A text with its spaces, quote marks and dashes evened out, and nothing else changed: every run of white space (a line
 * break and a no-break space too) is one space, the ends are trimmed, each dash is "-", each quote mark is ' or ", and
 * characters that cannot be seen (Unicode's format characters: a zero-width space, a soft hyphen) are taken out. Letters,
 * their case, digits and every other mark stay as they are.
 */
export const evenOut = (text) => String(text ?? '').normalize('NFC').replace(/\p{Cf}/gu, '').replace(DASHES, '-').replace(SINGLE_MARKS, '\'')
  .replace(DOUBLE_MARKS, '"').replace(/\s+/g, ' ').trim();

/** A text's words: what stands between the spaces of the evened text. */
export const wordsOf = (text) => evenOut(text).split(' ').filter(Boolean);

// ── which results the model is shown (section 4, A2) ────────────────────────────────────────────────────────────────────

/** A result older than this many months is dropped. */
export const MONTHS_BACK = 36;
/** The most extracts of a result that are kept, and the most characters of each. */
export const EXTRACTS_MAX = 3;
export const EXTRACT_CHARS_MAX = 1200;
export const TITLE_CHARS_MAX = 300;

/**
 * Sites of a kind that is never a source, by the end of the host's name. The builder's own lists, to be widened as runs
 * show more: a stock-tip page, a forum, a social site, a video site.
 */
export const SITE_KINDS = Object.freeze({
  stock_tip: Object.freeze(['seekingalpha.com', 'fool.com', 'fool.co.uk', 'fool.ca', 'fool.com.au', 'zacks.com', 'investorplace.com', 'benzinga.com',
    'marketbeat.com', 'tipranks.com', 'investing.com', '247wallst.com', 'insidermonkey.com', 'simplywall.st', 'stockanalysis.com', 'tradingview.com',
    'barchart.com', 'gurufocus.com', 'thestreet.com', 'stocknews.com', 'wallstreetzen.com', 'investors.com', 'moneymorning.com', 'stockinvest.us',
    'marketscreener.com', 'finviz.com', 'ainvest.com', 'stockstory.org', 'trefis.com', 'valuethemarkets.com', 'stocktitan.net']),
  forum: Object.freeze(['reddit.com', 'quora.com', 'stackexchange.com', 'stackoverflow.com', 'ycombinator.com', '4chan.org', 'tapatalk.com',
    'discord.com', 'discord.gg', 'groups.google.com', 'hotcopper.com.au', 'advfn.com', 'elitetrader.com', 'bogleheads.org', 'stocktwits.com',
    'eng-tips.com', 'physicsforums.com']),
  social: Object.freeze(['twitter.com', 'x.com', 'facebook.com', 'linkedin.com', 'instagram.com', 'threads.net', 'threads.com', 'tiktok.com',
    'pinterest.com', 'bsky.app', 'mastodon.social', 't.me', 'telegram.org', 'weibo.com', 'snapchat.com', 'tumblr.com', 'medium.com', 'substack.com',
    'nextdoor.com', 'vk.com']),
  video: Object.freeze(['youtube.com', 'youtu.be', 'vimeo.com', 'twitch.tv', 'rumble.com', 'dailymotion.com', 'bilibili.com']),
});
/** A part of a host's name that marks a forum, whatever the site. */
export const FORUM_LABELS = Object.freeze(['forum', 'forums', 'community', 'communities', 'boards', 'discuss', 'discussion', 'discussions']);
/** Every site of SITE_KINDS, for the search's own list of sites to leave out. */
export const LEFT_OUT_SITES = Object.freeze(Object.values(SITE_KINDS).flat());

/** A link's host, in small letters, without a leading "www."; '' when the link cannot be read. */
export function hostOf(url) {
  try { return new URL(String(url)).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; }
}
const isHttps = (url) => { try { return new URL(String(url)).protocol === 'https:'; } catch { return false; } };

/** The kind of site a host is, when it is one that is never a source; else null. */
export function siteKindOf(host) {
  const h = String(host ?? '').toLowerCase();
  if (!h) return null;
  for (const [kind, sites] of Object.entries(SITE_KINDS)) if (sites.some((site) => h === site || h.endsWith(`.${site}`))) return kind;
  return h.split('.').some((label) => FORUM_LABELS.includes(label)) ? 'forum' : null;
}

const pad = (n) => String(n).padStart(2, '0');
/** Is this a real calendar day, written year-month-day? */
export function isDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(text ?? ''));
  if (!m) return false;
  const at = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())}` === m[0] && Number(m[1]) >= 1990;
}
/** The day of a page, from the date the search gives for it: its first ten characters when they are a calendar day, else null. */
export function dayOf(publishedDate) {
  const day = typeof publishedDate === 'string' ? publishedDate.trim().slice(0, 10) : '';
  return isDay(day) ? day : null;
}
/** The day `months` months before `today` (the same day of the month, or the month's last day when it has no such day). */
export function monthsBefore(today, months = MONTHS_BACK) {
  if (!isDay(today)) throw new Error('connections: the run\'s day must be a calendar day');
  const [y, m, d] = today.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 - months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return `${first.getUTCFullYear()}-${pad(first.getUTCMonth() + 1)}-${pad(Math.min(d, last))}`;
}
/** The day after `day`. */
const dayAfter = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10); };

/**
 * Why a result is not shown to the model, or null: a link that is not https (the file's every row has an https link), a
 * site of a kind that is never a source, no day, a day more than MONTHS_BACK months back, a day after tomorrow (a page
 * cannot be from the days to come; tomorrow is allowed for the other side of the date line), or no text at all.
 */
export function dropReasonOf(result, { today }) {
  if (!isHttps(result?.url)) return 'no_https_link';
  const kind = siteKindOf(hostOf(result.url));
  if (kind) return `site_${kind}`;
  const day = dayOf(result.publishedDate);
  if (!day) return 'no_day';
  if (day < monthsBefore(today)) return 'too_old';
  if (day > dayAfter(today)) return 'day_ahead';
  const title = evenOut(result.title);
  const extracts = extractsOf(result);
  return title || extracts.length ? null : 'no_text';
}

/** A result's extracts: its highlights that hold text, each cut at EXTRACT_CHARS_MAX, at most EXTRACTS_MAX. */
function extractsOf(result) {
  return (Array.isArray(result?.highlights) ? result.highlights : []).filter((h) => typeof h === 'string' && h.trim())
    .map((h) => h.trim().slice(0, EXTRACT_CHARS_MAX)).slice(0, EXTRACTS_MAX);
}

/**
 * The results the model is shown, numbered from 1 in the search's order, and the ones dropped with the reason for each.
 * A kept result: `{ n, title, url, host, day, extracts }`; the title and the extracts are as the search gave them (cut
 * to their largest lengths), so the quote is compared with the very text the model saw.
 */
export function usableResultsOf(results, { today }) {
  const kept = [];
  const dropped = [];
  for (const r of Array.isArray(results) ? results : []) {
    const why = dropReasonOf(r, { today });
    if (why) { dropped.push({ host: hostOf(r?.url), why }); continue; }
    kept.push({ n: kept.length + 1, title: String(r.title ?? '').trim().slice(0, TITLE_CHARS_MAX), url: String(r.url).trim(), host: hostOf(r.url), day: dayOf(r.publishedDate), extracts: extractsOf(r) });
  }
  return { kept, dropped };
}

// ── check 1: the quote ──────────────────────────────────────────────────────────────────────────────────────────────────

export const QUOTE_WORDS = Object.freeze({ min: 6, max: 30 });

/**
 * Where a quote stands in a result, or null: inside ONE of its extracts (the first that holds it), else in its title.
 * Each text is compared whole and alone, so a quote made of words from two extracts stands nowhere.
 */
export function quoteStandsIn(quote, result) {
  const q = evenOut(quote);
  if (!q) return null;
  const extract = (result?.extracts ?? []).findIndex((e) => evenOut(e).includes(q));
  if (extract >= 0) return { where: 'extract', extract };
  return evenOut(result?.title).includes(q) ? { where: 'title', extract: null } : null;
}

// ── check 2: the fact's names and numbers, and the source's name ────────────────────────────────────────────────────────

/**
 * A text's pieces: its words, each split at a hyphen or a slash too, with the marks at its ends and a possessive ending
 * taken off ("Microsoft's" is "Microsoft", "20-year" is "20" and "year", "U.S." is "U.S").
 */
export function piecesOf(text) {
  return evenOut(text).split(/[\s/-]+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/'s?$/i, '')).filter(Boolean);
}
const lowerSetOf = (texts) => new Set(texts.flatMap((t) => piecesOf(t)).map((p) => p.toLowerCase()));
const beginsWithCapital = (piece) => /^\p{Lu}/u.test(piece);

/** Words that may begin a sentence with a capital and are no name. */
export const OPENING_WORDS = Object.freeze(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'its', 'their', 'his', 'her', 'our', 'it', 'they', 'he',
  'she', 'we', 'in', 'on', 'at', 'by', 'for', 'from', 'with', 'of', 'to', 'as', 'about', 'after', 'before', 'under', 'over', 'since', 'during', 'each',
  'some', 'many', 'several', 'both', 'when', 'while', 'where', 'there', 'here', 'one']);

/** Does a word stand in a site's address: for a word of four letters or more, inside a part of the host's name; for a shorter one, as a whole part. The last part (com, org) never counts. */
export function standsInHost(word, url) {
  const w = String(word ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const labels = hostOf(url).split('.').slice(0, -1).map((l) => l.replace(/[^a-z0-9]/g, ''));
  if (!w) return false;
  return w.length >= 4 ? labels.some((l) => l.includes(w)) : labels.includes(w);
}

/** A number as it is compared: its digits, with the commas between thousands taken out. */
const numbersOf = (text) => (evenOut(text).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,+$/, '').replace(/,/g, ''));
const NUMBER_WORDS = Object.freeze({ two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', eleven: '11', twelve: '12' });
const DIGIT_WORDS = Object.freeze(Object.fromEntries(Object.entries(NUMBER_WORDS).map(([word, digit]) => [digit, word])));
/** Words of size and share: a fact that holds one says a number, so the source must hold the word too (with or without its plural s). */
export const SIZE_WORDS = Object.freeze(['hundred', 'thousand', 'million', 'billion', 'trillion', 'dozen', 'half', 'third', 'quarter', 'double', 'doubled',
  'triple', 'tripled', 'twice']);
const singular = (w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);
/** A first word's other forms: a sentence may begin with the plural of a word the source has in the singular, or the other way round. */
const firstWordFormsOf = (w) => [w, `${w}s`, `${w}es`, singular(w), w.endsWith('ies') ? `${w.slice(0, -3)}y` : w, w.endsWith('y') ? `${w.slice(0, -1)}ies` : w, w.endsWith('es') ? w.slice(0, -2) : w];

/**
 * What of a fact stands nowhere in its source (check 2): every word that begins with a capital, and every number, must
 * stand in the quote, the title or the site's name. Names are compared without case, piece by piece. The sentence's
 * first word is held to it too, unless it is one of OPENING_WORDS, and may differ by a plural ending. A number is
 * compared digit for digit; two to twelve may be written as a word on either side; a word of size ("million") and a
 * percent sign must stand in the source as well.
 * @returns {string[]} the fails, each naming the word or the number
 */
export function factFailsAgainstSource(fact, { quote, title, url }) {
  const fails = [];
  const source = lowerSetOf([quote, title]);
  const sourceNumbers = new Set(numbersOf(`${evenOut(quote)} ${evenOut(title)}`));
  const pieces = piecesOf(fact);
  pieces.forEach((piece, i) => {
    const lower = piece.toLowerCase();
    if (/^\d/.test(piece)) return; // a number: read below
    if (Object.hasOwn(NUMBER_WORDS, lower)) {
      if (!source.has(lower) && !sourceNumbers.has(NUMBER_WORDS[lower])) fails.push(`fact_number_not_in_source:${piece}`);
      return;
    }
    if (SIZE_WORDS.includes(singular(lower)) || SIZE_WORDS.includes(lower)) {
      if (!source.has(lower) && !source.has(singular(lower)) && !source.has(`${lower}s`)) fails.push(`fact_number_not_in_source:${piece}`);
      return;
    }
    if (!beginsWithCapital(piece)) return;
    if (i === 0) {
      if (OPENING_WORDS.includes(lower)) return;
      if (firstWordFormsOf(lower).some((form) => source.has(form)) || standsInHost(piece, url)) return;
    } else if (source.has(lower) || standsInHost(piece, url)) return;
    fails.push(`fact_name_not_in_source:${piece}`);
  });
  for (const n of numbersOf(fact)) {
    if (!sourceNumbers.has(n) && !(Object.hasOwn(DIGIT_WORDS, n) && source.has(DIGIT_WORDS[n]))) fails.push(`fact_number_not_in_source:${n}`);
  }
  const percent = (text) => /%|\bpercent\b|\bper cent\b/i.test(evenOut(text));
  if (percent(fact) && !percent(quote) && !percent(title)) fails.push('fact_number_not_in_source:percent');
  return fails;
}

/** The most letters of a source's short name. */
export const SOURCE_MAX = 30;

/**
 * What is wrong with a source's short name (check 2), or nothing: it is there, it has at most SOURCE_MAX letters, it
 * has a word that begins with a capital (a name), and every such word stands in the title or in the site's address.
 */
export function sourceFailsOf(source, { title, url }) {
  const s = evenOut(source);
  if (!s) return ['source_empty'];
  const fails = [];
  if ([...s].length > SOURCE_MAX) fails.push('source_too_long');
  const names = piecesOf(s).filter(beginsWithCapital);
  if (names.length === 0) fails.push('source_has_no_name');
  const inTitle = lowerSetOf([title]);
  for (const name of names) if (!inTitle.has(name.toLowerCase()) && !standsInHost(name, url)) fails.push(`source_word_nowhere:${name}`);
  return fails;
}

// ── check 4: the words ──────────────────────────────────────────────────────────────────────────────────────────────────

/** The most words of the sentence and of the fact, and the fewest of either. */
export const SAY_MAX_WORDS = 13;
export const FACT_MAX_WORDS = 14;
export const SENTENCE_MIN_WORDS = 3;

/** One source never shows these: the sentence has none of them. */
export const SAY_ONLY_WORDS = Object.freeze(['every', 'all', 'most', 'only', 'always', 'never']);

/**
 * Neither the sentence nor the fact has one of these words, or a form of one: the page's list, each with the forms the
 * builder reads as its own (its endings, its negative, and the noun or the adjective made from it). "would" is read as
 * a form of "will". The month of May is refused with "may": the page's letter, and a gap is a good result.
 */
export const NO_WORDS = Object.freeze({
  should: ['shouldn\'t', 'shouldnt'],
  must: ['mustn\'t', 'mustnt'],
  will: ['won\'t', 'wont', 'would', 'wouldn\'t', 'wouldnt'],
  may: [],
  might: ['mightn\'t', 'mightnt'],
  could: ['couldn\'t', 'couldnt'],
  soon: ['sooner', 'soonest'],
  likely: ['unlikely', 'likelier', 'likeliest', 'likelihood'],
  expect: ['expects', 'expected', 'expecting', 'expectation', 'expectations'],
  forecast: ['forecasts', 'forecasted', 'forecasting', 'forecaster', 'forecasters'],
  grow: ['grows', 'grew', 'grown', 'growing', 'growth'],
  rise: ['rises', 'rose', 'risen', 'rising'],
  soar: ['soars', 'soared', 'soaring'],
  surge: ['surges', 'surged', 'surging'],
  boom: ['booms', 'boomed', 'booming'],
  boost: ['boosts', 'boosted', 'boosting'],
  jump: ['jumps', 'jumped', 'jumping'],
  gain: ['gains', 'gained', 'gaining'],
  win: ['wins', 'won', 'winning', 'winner', 'winners'],
  best: [],
  profit: ['profits', 'profited', 'profiting', 'profitable', 'profitability'],
  price: ['prices', 'priced', 'pricing', 'pricey'],
  invest: ['invests', 'invested', 'investing', 'investment', 'investments', 'investor', 'investors'],
  opportunity: ['opportunities'],
  gem: ['gems'],
  stock: ['stocks', 'stocked', 'stocking'],
  shares: ['share', 'shared', 'sharing'],
});
const NO_WORD_OF = new Map(Object.entries(NO_WORDS).flatMap(([word, forms]) => [[word, word], ...forms.map((form) => [form, word])]));

/** A text's words in small letters, for the word lists: runs of letters, an apostrophe kept inside a word. */
const lowerWordsOf = (text) => (evenOut(text).toLowerCase().match(/[a-z']+/g) ?? []).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean);

/** The words of NO_WORDS a text holds, each named by the page's own word. "they'll" and "it'd" are read as "will". */
export function noWordsIn(text) {
  const found = new Set();
  for (const raw of lowerWordsOf(text)) {
    if (/'(?:ll|d)$/.test(raw)) found.add('will');
    const word = raw.replace(/'(?:s|ll|d|ve|re)$/, '');
    for (const w of [raw, word]) if (NO_WORD_OF.has(w)) found.add(NO_WORD_OF.get(w));
  }
  return [...found];
}

/** Short forms that end with a period and end no sentence. */
const SHORT_FORMS = new Set(['inc.', 'corp.', 'co.', 'ltd.', 'st.', 'mt.', 'no.', 'vs.', 'dr.', 'mr.', 'mrs.', 'ms.', 'jr.', 'sr.', 'bros.']);

/**
 * Is a text one sentence that ends with a period? It ends with one period; it holds no question mark, exclamation mark
 * or run of dots; and no word inside it ends with a period, unless that word is a run of initials ("U.S.") or one of
 * SHORT_FORMS. A period with no space after it ends nothing ("4.4").
 */
export function isOneSentence(text) {
  const t = evenOut(text);
  if (!t.endsWith('.') || t.endsWith('..') || /[?!]/.test(t) || t.includes(ELLIPSIS)) return false;
  const words = t.split(' ');
  return words.slice(0, -1).every((raw) => {
    const w = raw.replace(/["')\]]+$/, '');
    return !w.endsWith('.') || /^(?:\p{L}\.){2,}$/u.test(w) || SHORT_FORMS.has(w.toLowerCase());
  });
}

/** What is wrong with a sentence's form (check 4), by its name in the fails: one sentence, its length. */
function formFailsOf(text, name, maxWords) {
  const fails = [];
  const count = wordsOf(text).length;
  if (count === 0) return [`${name}_empty`];
  if (!isOneSentence(text)) fails.push(`${name}_not_one_sentence`);
  if (count > maxWords) fails.push(`${name}_too_long`);
  if (count < SENTENCE_MIN_WORDS) fails.push(`${name}_too_short`);
  return fails;
}

// ── check 3: the sentence names no company ──────────────────────────────────────────────────────────────────────────────

const WIDE = Object.freeze({ universe: RESEARCH_SESSION_UNIVERSE });
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Does a text hold this name as written, with its capitals, as a word or a run of words of its own? */
const holdsAsWritten = (text, name) => new RegExp(`(?<![\\p{L}\\p{N}])${escaped(name)}(?![\\p{L}\\p{N}])`, 'u').test(text);

/**
 * The companies a sentence names (check 3; see the header), as `[{ symbol, by }]` by symbol, `by` saying which reading
 * found it. `listNames`: the list's own short names by ticker.
 */
export function companiesNamedInSay(say, listNames = {}) {
  const text = evenOut(say);
  const found = new Map();
  const add = (symbol, by) => { if (!found.has(symbol)) found.set(symbol, by); };
  const small = text.charAt(0).toLowerCase() + text.slice(1);
  for (const n of companiesNamedBy(small, WIDE)) add(n.symbol, 'the wide list, first letter small');
  for (const [symbol, name] of Object.entries(listNames)) if (holdsAsWritten(text, name)) add(symbol, 'the list\'s own name');
  const first = piecesOf(text)[0] ?? '';
  if (first) {
    for (const n of companiesNamedBy(text, WIDE)) {
      if (n.symbol === first || lookupKeyOf(n.name) === first.toLowerCase()) add(n.symbol, 'the first word is its ticker or its whole name');
    }
  }
  return [...found].map(([symbol, by]) => ({ symbol, by })).sort((a, b) => (a.symbol < b.symbol ? -1 : 1));
}

/** What is wrong with the sentence (checks 3 and 4), or nothing. */
export function sayFailsOf(say, listNames = {}) {
  const fails = formFailsOf(say, 'say', SAY_MAX_WORDS);
  if (fails.includes('say_empty')) return fails;
  if (/\p{N}/u.test(evenOut(say))) fails.push('say_holds_a_digit');
  for (const c of companiesNamedInSay(say, listNames)) fails.push(`say_names_company:${c.symbol}`);
  const words = lowerWordsOf(say);
  for (const w of SAY_ONLY_WORDS) if (words.includes(w)) fails.push(`say_word:${w}`);
  for (const w of noWordsIn(say)) fails.push(`say_word:${w}`);
  return fails;
}

/** What is wrong with the fact's own words (check 4), or nothing. Its names and numbers are read by factFailsAgainstSource. */
export function factFailsOf(fact) {
  const fails = formFailsOf(fact, 'fact', FACT_MAX_WORDS);
  if (fails.includes('fact_empty')) return fails;
  for (const w of noWordsIn(fact)) fails.push(`fact_word:${w}`);
  return fails;
}

// ── a connection, whole ─────────────────────────────────────────────────────────────────────────────────────────────────

const isString = (v) => typeof v === 'string';

/**
 * One pair's answer through every check.
 * @param {object} p
 * @param {object} p.answer   the model's answer in its fixed form: { shown, item, quote, buys, fact, say, source }
 * @param {object[]} p.results the results the model was shown (usableResultsOf's `kept`)
 * @param {object} p.pair     the pair (list.mjs pairsOf)
 * @param {object} p.names    the list's short names by ticker
 * @returns {{ outcome: 'not_shown' } | { outcome: 'row' | 'refused', fails: string[], maps: object[], row: object | null }}
 *   `not_shown`: the model's own no, a good answer. `refused`: a check failed; `fails` names each. `row`: it lives; `row`
 *   holds its texts evened out, as they were checked, and `maps` each of the pair's map rows with whether its group fits.
 */
export function checkConnection({ answer, results, pair, names }) {
  if (answer?.shown !== true) return { outcome: 'not_shown' };
  const fails = [];
  const result = Number.isInteger(answer.item) ? results.find((r) => r.n === answer.item) : undefined;
  if (!result) fails.push('item_is_no_result');
  for (const key of ['quote', 'fact', 'say', 'source']) if (!isString(answer[key])) fails.push(`${key}_missing`);
  if (!BUYS.includes(answer.buys)) fails.push('buys_unreadable');
  if (fails.length > 0) return { outcome: 'refused', fails, maps: [], row: null };

  const stands = quoteStandsIn(answer.quote, result);
  if (!stands) fails.push('quote_not_in_source');
  const quoteWords = wordsOf(answer.quote).length;
  if (quoteWords < QUOTE_WORDS.min || quoteWords > QUOTE_WORDS.max) fails.push('quote_length');
  fails.push(...factFailsOf(answer.fact));
  fails.push(...factFailsAgainstSource(answer.fact, { quote: answer.quote, title: result.title, url: result.url }));
  fails.push(...sourceFailsOf(answer.source, { title: result.title, url: result.url }));
  fails.push(...sayFailsOf(answer.say, names));
  const maps = pair.rows.map((row) => ({ ...row, fits: fitsGroup(row, pair, answer.buys) }));
  if (!maps.some((m) => m.fits)) fails.push('no_group_fits');
  if (fails.length > 0) return { outcome: 'refused', fails, maps, row: null };
  return {
    outcome: 'row',
    fails,
    maps,
    row: {
      first: pair.first, second: pair.second, buys: answer.buys,
      say: evenOut(answer.say), fact: evenOut(answer.fact), quote: evenOut(answer.quote), source: evenOut(answer.source),
      title: evenOut(result.title), day: result.day, url: result.url,
      item: result.n, where: stands.where, extract: stands.extract,
    },
  };
}

// ── a company (section 4, B2) ───────────────────────────────────────────────────────────────────────────────────────────

/** The most letters of a company's line, and how many of the description's words must say so. */
export const DOES_MAX = 40;
export const DOES_WORDS = Object.freeze({ min: 3, max: 40 });

/**
 * One company's answer through its checks: it belongs to the place; its line has at most DOES_MAX letters and no word
 * of NO_WORDS (the builder's own reading: the page gives the line's length only); the words that say so stand in the
 * description the model was shown, letter for letter once evened out, 3 to 40 of them.
 * @returns {{ outcome: 'not_belonging' } | { outcome: 'belongs' | 'refused', fails: string[], does: string | null }}
 */
export function checkCompany({ answer, description }) {
  if (answer?.belongs !== true) return { outcome: 'not_belonging' };
  const fails = [];
  if (!isString(answer.does) || !evenOut(answer.does)) fails.push('does_missing');
  if (!isString(answer.words) || !evenOut(answer.words)) fails.push('words_missing');
  if (fails.length > 0) return { outcome: 'refused', fails, does: null };
  const does = evenOut(answer.does);
  if ([...does].length > DOES_MAX) fails.push('does_too_long');
  for (const w of noWordsIn(does)) fails.push(`does_word:${w}`);
  const words = evenOut(answer.words);
  if (!evenOut(description).includes(words)) fails.push('words_not_in_description');
  const count = wordsOf(words).length;
  if (count < DOES_WORDS.min || count > DOES_WORDS.max) fails.push('words_length');
  return fails.length > 0 ? { outcome: 'refused', fails, does: null } : { outcome: 'belongs', fails, does };
}

// ── the order by market value (section 4, B3) ───────────────────────────────────────────────────────────────────────────

/**
 * A place's companies put in order. `left`: the companies that are left in the place, each `{ symbol, value, side }`
 * with its market value and the side the list had it on. As many as the list's `smaller` still has, and at most
 * `smallerMax`, go under `smaller`: the smallest ones, the smallest first. The biggest of the rest go under `big`, at
 * most `bigMax`, the biggest first. Any left in between is a spare: named, and not in the file. `moved`: every company
 * that changed sides. Two companies of one value keep the list's order.
 */
export function orderByValue(left, { smallerMax, bigMax }) {
  const up = left.map((c, i) => ({ ...c, i })).sort((a, b) => a.value - b.value || a.i - b.i);
  const howMany = Math.min(smallerMax, left.filter((c) => c.side === 'smaller').length);
  const smaller = up.slice(0, howMany);
  const rest = up.slice(howMany);
  const big = rest.slice(Math.max(0, rest.length - bigMax)).reverse();
  const spare = rest.slice(0, Math.max(0, rest.length - bigMax));
  const symbols = (list) => list.map((c) => c.symbol);
  const moved = [...smaller.filter((c) => c.side !== 'smaller').map((c) => ({ symbol: c.symbol, to: 'smaller' })), ...big.filter((c) => c.side !== 'big').map((c) => ({ symbol: c.symbol, to: 'big' }))];
  return { smaller: symbols(smaller), big: symbols(big), spare: symbols(spare), moved };
}
