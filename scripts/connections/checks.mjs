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
//      spaces, quote marks and dashes are evened out (evenOut). It has 6 to 30 words. It begins and ends at whole words,
//      never inside a word or a number ("not signed" must not be quoted as "signed"), and it never runs across a place
//      where the extract was cut and joined ("...", CUT_MARK): words on two sides of a cut never stood side by side. A
//      long dash ends a word and a hyphen joins two ("data centers" stands before a long dash, "binding" does not stand
//      in "non-binding"). Cut marks at a quote's own ends are not counted: a title that ends "..." may be quoted whole.
//   2. THE FACT'S NAMES AND NUMBERS stand in the quote, the title or the site's name. A name is a word with a capital
//      anywhere in it or a digit among its letters ("Talen", "xAI", "3M"); a number is read whole, with its letters
//      ("20MW"). A number told in words is read as its value on both sides: "twenty-five" is 25, and neither 20 nor 5.
//      Any other piece that holds a digit ("3:1") stands in the source as it is written, or the fact is refused.
//      Every word of the source's short name that is written as a
//      name stands in the title, or is a whole part of the site's address (never a few letters of a longer part): the
//      model writes that name, and nothing else checks it.
//      A NAME of the fact, and a word of the source's short name, may also stand in any extract of the same result (the
//      plan thread's page of 31 Dec 2026, 12:03 PM). A number may not: it stands in the quote or the title.
//   3. THE SENTENCE (`say`) holds no digit and names no company.
//   4. THE WORDS. `say` and `fact` are one sentence each, end with a period and keep to their lengths; `say` has its
//      one period as its last letter. `say` has none of SAY_ONLY_WORDS, and neither has a word of NO_WORDS or a form
//      of one (a longer word with "re", "un", "over" and the like in front is a form too).
//   5. THE GROUP fits the source (list.mjs fitsGroup). A row whose group does not fit is left out of that map.
//
// A COMPANY'S LINE (section 4, B). `does` keeps to its length and to NO_WORDS; the description's words that say so
// stand in it as whole words; and the line is the model's own: it shares at most DOES_SHARED_MAX words in a row with
// the vendor's description, because the vendor's text goes into no committed file.
//
// WHICH RESULTS ARE SHOWN (section 4, A2). None with no day, none older than 36 months, none from a stock-tip page, a
// forum, a social site or a video site (by the host's ending, by the host's own name, or by a forum's folder in the
// address), and never the price vendor's own site. A title or an extract that is longer than its largest length is cut
// at a whole word (cutWhole): a word or a number cut in two would read as another ("for 20" out of "for 200 days").
//
// LEFT AS LIMITS, each said in the record: a name written all in small letters in a fact is not read as a name; a
// sentence that begins with a plain word that is also a list company's short name is refused ("Tower owners rent
// space."), but for the plural of the four names of PLAIN_WORD_NAMES ("Towers carry phone signals."); a company that is
// on no list of ours and is named in `say` is not seen by code (the two readers' question 4 is for that).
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
/** Characters that steer a screen and show nothing (the control characters, the line and the paragraph separator): each is read as a space. */
const CONTROLS = classOf(span(0x0000, 0x001F) + span(0x007F, 0x009F) + chars(0x2028, 0x2029));

/** A text as it is shown to the model and kept: every character that steers a screen is a space, and nothing else is changed. */
export const withoutControls = (text) => String(text ?? '').replace(CONTROLS, ' ');

/**
 * A text with its spaces, quote marks and dashes evened out, and nothing else changed: every run of white space (a line
 * break, a no-break space and a control character too) is one space, the ends are trimmed, each dash is "-", each quote
 * mark is ' or ", and characters that cannot be seen (Unicode's format characters: a zero-width space, a soft hyphen) are
 * taken out. Letters, their case, digits and every other mark stay as they are. Evening a text a second time changes
 * nothing more: the characters that cannot be seen are taken out BEFORE a letter and its accent are made one
 * character, so a letter and an accent with such a character between them come out as one the first time.
 */
export const evenOut = (text) => evenedWith(text, '-');

/** The two long dashes, U+2014 and U+2015: a long dash stands between two words and never joins them into one. */
const LONG_DASHES = classOf(chars(0x2014, 0x2015));
/** What stands for a long dash in boundsOf: a character that is no dash of DASHES, no letter, no digit and no joining mark. */
const LONG_DASH_KEPT = chars(0x2E3A);
function evenedWith(text, longDash) {
  return String(text ?? '').replace(/\p{Cf}/gu, '').normalize('NFC').replace(CONTROLS, ' ').replace(LONG_DASHES, longDash).replace(DASHES, '-')
    .replace(SINGLE_MARKS, '\'').replace(DOUBLE_MARKS, '"').replace(/\s+/g, ' ').trim();
}
/**
 * The evened text again, character for character and place for place, with each long dash kept apart from the hyphens.
 * Letters are compared in the evened text (every dash is "-"); where a word ends is read here, because a long dash
 * ends a word ("data centers" before a long dash) and a hyphen does not ("non-binding").
 */
const boundsOf = (text) => evenedWith(text, LONG_DASH_KEPT);
/** A long dash as a reader is shown it: U+2014. */
const LONG_DASH_SHOWN = chars(0x2014);
/**
 * A text as a reader is shown it, and as it is kept to be looked into again: evened out, character for character and
 * place for place as evenOut gives it, except that each long dash stays a long dash. Kept as "-", a long dash would be
 * read as a hyphen the next time, and a hyphen joins the two words it stands between. Every text a row keeps (its
 * sentence, its fact, its quote, its source's name, its title, a company's line) is kept this way, so that the
 * record's own check reads it exactly as the run's check read it.
 */
export function evenShown(text) {
  const evened = evenOut(text);
  return boundsOf(text).replace(new RegExp(LONG_DASH_KEPT, 'gu'), (kept, at) => (evened[at] === '-' ? LONG_DASH_SHOWN : kept));
}

/**
 * A text's words, for counting them: what stands between the spaces of the evened text, a long dash read as a space.
 * A long dash ends a word here as everywhere in the checks ("power", a long dash, "day and night": four words), and one that stands
 * alone is no word. A hyphen joins: "ten-year" is one word.
 */
export const wordsOf = (text) => evenedWith(text, ' ').split(' ').filter(Boolean);
/** A text's words that hold a letter or a digit: a mark that stands alone ("-") is no word. */
export const realWordsOf = (text) => wordsOf(text).filter((w) => /[\p{L}\p{N}]/u.test(w));

// ── which results the model is shown (section 4, A2) ────────────────────────────────────────────────────────────────────

/** A result older than this many months is dropped. */
export const MONTHS_BACK = 36;
/** The most extracts of a result that are kept, and the most characters of each. */
export const EXTRACTS_MAX = 3;
export const EXTRACT_CHARS_MAX = 1200;
export const TITLE_CHARS_MAX = 300;

/**
 * Sites of a kind that is never a source, by the end of the host's name. The builder's own lists, to be widened as runs
 * show more: a stock-tip page, a forum, a social site, a video site; and the sites the design thread names (`left_out`).
 */
export const SITE_KINDS = Object.freeze({
  stock_tip: Object.freeze(['seekingalpha.com', 'fool.com', 'fool.co.uk', 'fool.ca', 'fool.com.au', 'zacks.com', 'investorplace.com', 'benzinga.com',
    'marketbeat.com', 'tipranks.com', 'investing.com', '247wallst.com', 'insidermonkey.com', 'simplywall.st', 'stockanalysis.com', 'tradingview.com',
    'barchart.com', 'gurufocus.com', 'thestreet.com', 'stocknews.com', 'wallstreetzen.com', 'investors.com', 'moneymorning.com', 'stockinvest.us',
    'marketscreener.com', 'finviz.com', 'ainvest.com', 'stockstory.org', 'trefis.com', 'valuethemarkets.com', 'stocktitan.net']),
  forum: Object.freeze(['reddit.com', 'redd.it', 'quora.com', 'stackexchange.com', 'stackoverflow.com', 'ycombinator.com', '4chan.org', 'tapatalk.com',
    'discord.com', 'discord.gg', 'groups.google.com', 'hotcopper.com.au', 'advfn.com', 'elitetrader.com', 'bogleheads.org', 'stocktwits.com',
    'eng-tips.com', 'physicsforums.com']),
  social: Object.freeze(['twitter.com', 'x.com', 'facebook.com', 'linkedin.com', 'instagram.com', 'threads.net', 'threads.com', 'tiktok.com',
    'pinterest.com', 'bsky.app', 'mastodon.social', 't.me', 'telegram.org', 'weibo.com', 'snapchat.com', 'tumblr.com', 'medium.com', 'substack.com',
    'nextdoor.com', 'vk.com']),
  video: Object.freeze(['youtube.com', 'youtube-nocookie.com', 'youtu.be', 'vimeo.com', 'twitch.tv', 'rumble.com', 'dailymotion.com', 'bilibili.com']),
  // the price vendor's own site: its address is taken out of every saved line, because the vendor's address carries the
  // key, so a row could not keep its link
  price_vendor: Object.freeze(['eodhd.com']),
  // sites the design thread took out after reading run 1b's sheet (the plan thread's page of 31 Dec 2026, 12:03 PM):
  // little-known sites that list, copy or explain things, and two hosts that carry other people's pages
  left_out: Object.freeze(['aivalueatlas.com', 'thebuildout.co', 'arykresearch.com', 'oakmoat.com', 'sterlingcharts.com', 'livetradingnews.com',
    'beehiiv.com', 'altsets.com', 'quintel.ai', 'aiformanufacturing.org', 'ultrafacilityportal.io', 's6y.io', 'cloudfront.net']),
});
/**
 * A site's own name as one part of a host, whatever the country's ending ("pinterest.co.uk", "reddit.de"): a host that
 * has one of these as a whole part is of that kind.
 */
export const SITE_NAMES = Object.freeze({
  forum: Object.freeze(['reddit', 'quora', 'stocktwits']),
  social: Object.freeze(['twitter', 'facebook', 'linkedin', 'instagram', 'tiktok', 'pinterest', 'snapchat', 'tumblr']),
  video: Object.freeze(['youtube', 'vimeo', 'dailymotion']),
});
/** A part of a host's name that marks a forum, whatever the site. */
export const FORUM_LABELS = Object.freeze(['forum', 'forums', 'community', 'communities', 'boards', 'discuss', 'discussion', 'discussions']);
/** A folder in a link's path that marks a forum, whatever the site ("example.com/forum/thread"). */
export const FORUM_FOLDERS = Object.freeze(['forum', 'forums', 'thread', 'threads', 'discussion', 'discussions', 'boards']);
/** Every site of SITE_KINDS, for the search's own list of sites to leave out. */
export const LEFT_OUT_SITES = Object.freeze(Object.values(SITE_KINDS).flat());

/** A link's host, in small letters, without a leading "www." and without a dot at its end; '' when the link cannot be read. */
export function hostOf(url) {
  try { return new URL(String(url)).hostname.toLowerCase().replace(/\.+$/, '').replace(/^www\./, ''); } catch { return ''; }
}
const isHttps = (url) => { try { return new URL(String(url)).protocol === 'https:'; } catch { return false; } };
/** The folders of a link's path, in small letters; [] when the link cannot be read. */
const foldersOf = (url) => { try { return new URL(String(url)).pathname.toLowerCase().split('/').filter(Boolean); } catch { return []; } };

/** The kind of site a host is, when it is one that is never a source; else null. */
export function siteKindOf(host) {
  const h = String(host ?? '').toLowerCase().replace(/\.+$/, '');
  if (!h) return null;
  for (const [kind, sites] of Object.entries(SITE_KINDS)) if (sites.some((site) => h === site || h.endsWith(`.${site}`))) return kind;
  const labels = h.split('.');
  for (const [kind, names] of Object.entries(SITE_NAMES)) if (labels.slice(0, -1).some((label) => names.includes(label))) return kind;
  return labels.some((label) => FORUM_LABELS.includes(label)) ? 'forum' : null;
}
/** The kind of site a link is from, by its host and, for a forum, by a folder of its path too; else null. */
export function siteKindOfLink(url) {
  return siteKindOf(hostOf(url)) ?? (foldersOf(url).some((folder) => FORUM_FOLDERS.includes(folder)) ? 'forum' : null);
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
  const kind = siteKindOfLink(result.url);
  if (kind) return `site_${kind}`;
  const day = dayOf(result.publishedDate);
  if (!day) return 'no_day';
  if (day < monthsBefore(today)) return 'too_old';
  if (day > dayAfter(today)) return 'day_ahead';
  const title = evenOut(titleOf(result));
  const extracts = extractsOf(result);
  return title || extracts.length ? null : 'no_text';
}

/**
 * A text cut to at most `max` characters, and never inside a word or a number: where the cut would fall inside one,
 * that word is left out too. "for 20" must not be made out of "for 200 days" by the cut.
 */
export function cutWhole(text, max) {
  const t = String(text ?? '');
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  return (/\s/.test(t[max]) ? cut : cut.replace(/\S+$/, '')).trimEnd();
}

/** A result's title as it is shown and kept: cut at TITLE_CHARS_MAX, at a whole word. */
const titleOf = (result) => cutWhole(withoutControls(result?.title).trim(), TITLE_CHARS_MAX);
/** A result's extracts: its highlights that hold text, each cut at EXTRACT_CHARS_MAX at a whole word, at most EXTRACTS_MAX. */
function extractsOf(result) {
  return (Array.isArray(result?.highlights) ? result.highlights : []).map((h) => (typeof h === 'string' ? cutWhole(withoutControls(h).trim(), EXTRACT_CHARS_MAX) : ''))
    .filter(Boolean).slice(0, EXTRACTS_MAX);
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
    kept.push({ n: kept.length + 1, title: titleOf(r), url: String(r.url).trim(), host: hostOf(r.url), day: dayOf(r.publishedDate), extracts: extractsOf(r) });
  }
  return { kept, dropped };
}

// ── check 1: the quote ──────────────────────────────────────────────────────────────────────────────────────────────────

export const QUOTE_WORDS = Object.freeze({ min: 6, max: 30 });

const isWordChar = (ch) => ch !== undefined && /[\p{L}\p{N}]/u.test(ch);
/** Marks that join two letters or digits into one word or one number: "non-binding", "isn't", "4.4", "1,200", "and/or". */
const JOINS = new Set(['-', '\'', '.', ',', '/']);
/** Does a word or a number go on to the left of `at`: a letter or a digit right before it, or one joined to it by a mark? */
const goesOnBefore = (text, at) => isWordChar(text[at]) && (isWordChar(text[at - 1]) || (JOINS.has(text[at - 1]) && isWordChar(text[at - 2])));
/** Does a word or a number go on to the right of `end` (the place after the part's last character)? */
const goesOnAfter = (text, end) => isWordChar(text[end - 1]) && (isWordChar(text[end]) || (JOINS.has(text[end]) && isWordChar(text[end + 1])));

/**
 * Does `part` stand in `text` as whole words: letter for letter, and neither beginning nor ending inside a word or a
 * number? "able to supply" does not stand in "unable to supply", nor "for 20" in "for 200 days", nor "binding deal" in
 * "non-binding deal", nor "grew 4" in "grew 4.4 percent". Both texts are compared as they are handed in.
 */
export function standsWhole(text, part) {
  return whereWhole(text, part) >= 0;
}
/**
 * The first place where `part` stands in `text` as whole words (standsWhole), or -1. `bounds`: the same text, place
 * for place, in which a word's end is read (boundsOf); without one it is read in `text` itself.
 */
export function whereWhole(text, part, bounds = text) {
  if (!part) return -1;
  const ends = bounds.length === text.length ? bounds : text;
  for (let at = text.indexOf(part); at >= 0; at = text.indexOf(part, at + 1)) {
    if (!goesOnBefore(ends, at) && !goesOnAfter(ends, at + part.length)) return at;
  }
  return -1;
}
/**
 * Where `part` stands in `text` as whole words, both evened out here: its place in the evened text, or -1. A long
 * dash beside it ends a word; a hyphen, an apostrophe, a period, a comma or a slash between two letters or digits joins.
 */
export function whereStands(text, part) {
  return whereWhole(evenOut(text), evenOut(part), boundsOf(text));
}

/** A place where a source's text was cut and joined: three dots or more, the one-character ellipsis, with or without brackets. */
const CUT_MARK = new RegExp(`\\s*\\[?\\s*(?:\\.{3,}|${ELLIPSIS})\\s*\\]?\\s*`, 'u');
/** An evened text's runs of words that stood side by side in the page: split where it was cut and joined. */
const runsOf = (evened) => evened.split(CUT_MARK).filter(Boolean);
/** Does a quote stand in one text: as whole words, inside one run of it, never across a cut? */
function standsInOne(text, q) {
  const runs = runsOf(evenOut(text));
  const bounds = runsOf(boundsOf(text)); // the same runs, place for place: a cut mark holds no dash
  return runs.some((run, i) => whereWhole(run, q, bounds[i]) >= 0);
}
const CUT_AT_START = new RegExp(`^(?:${CUT_MARK.source})+`, 'u');
const CUT_AT_END = new RegExp(`(?:${CUT_MARK.source})+$`, 'u');
/**
 * A quote as it is looked for: evened out, without the cut marks at its own two ends. A title that the site cut short
 * ("... with...") may be quoted with its dots. A cut mark inside a quote stays, and such a quote stands nowhere.
 */
export const quoteCoreOf = (quote) => evenOut(quote).replace(CUT_AT_START, '').replace(CUT_AT_END, '');

/**
 * Where a quote stands in a result, or null: inside ONE of its extracts (the first that holds it), else in its title.
 * Each text is compared whole and alone, so a quote made of words from two extracts stands nowhere; nor does one that
 * runs across a place where an extract was cut and joined ("..."), or that begins or ends inside a word or a number.
 */
export function quoteStandsIn(quote, result) {
  const q = quoteCoreOf(quote);
  if (!q) return null;
  const extract = (result?.extracts ?? []).findIndex((e) => standsInOne(e, q));
  if (extract >= 0) return { where: 'extract', extract };
  return standsInOne(result?.title, q) ? { where: 'title', extract: null } : null;
}

// ── check 2: the fact's names and numbers, and the source's name ────────────────────────────────────────────────────────

/**
 * A text's pieces: its words, each split at a hyphen or a slash too, with the marks at its ends and a possessive ending
 * taken off ("Microsoft's" is "Microsoft", "20-year" is "20" and "year", "U.S." is "U.S").
 */
export function piecesOf(text) {
  return markedPiecesOf(text).map((p) => p.piece);
}
/** What parts two pieces: white space, a slash, a hyphen, a long dash (as boundsOf keeps it). */
const PIECE_GAP = new RegExp(`([\\s/${LONG_DASH_KEPT}-]+)`, 'u');
/**
 * A text's pieces (piecesOf), each with what stood around it:
 *   bare  no mark stood right after it ("twenty" and not "twenty,")
 *   open  no mark stood right before it ("five" and not "(five")
 *   gap   what stood between it and the piece before it: one space, a hyphen, or anything else (a slash, a long dash,
 *         a hyphen with spaces around it, a mark that stood alone)
 *   pct   a percent sign stood right after it ("12%"), or after one space ("12 %")
 */
function markedPiecesOf(text) {
  const parts = boundsOf(text).split(PIECE_GAP); // a word, what parts it from the next, a word, ...
  const marked = [];
  let gap = '';
  for (let n = 0; n < parts.length; n += 2) {
    const w = parts[n];
    const piece = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/'s?$/i, '');
    if (piece) {
      marked.push({ piece, bare: /[\p{L}\p{N}]$/u.test(w), open: /^[\p{L}\p{N}]/u.test(w), gap, pct: /%[^\p{L}\p{N}]*$/u.test(w) });
      gap = '';
    } else {
      if (w.startsWith('%') && gap === ' ' && marked.length > 0) marked.at(-1).pct = true; // "12 %"
      gap += w; // a mark that stands alone is no piece, and it parts the pieces beside it
    }
    gap += parts[n + 1] ?? '';
  }
  return marked;
}
const lowerSetOf = (texts) => new Set(texts.flatMap((t) => piecesOf(t)).map((p) => p.toLowerCase()));
const beginsWithCapital = (piece) => /^\p{Lu}/u.test(piece);
/** Is a piece written as a name is: with a capital letter anywhere in it ("Talen", "xAI", "eBay"), or with a digit among its letters ("3M", "Q3")? */
const isNamePiece = (piece) => /\p{Lu}/u.test(piece) || (/\p{N}/u.test(piece) && /\p{L}/u.test(piece));

/** Words that may begin a sentence with a capital and are no name. */
export const OPENING_WORDS = Object.freeze(['the', 'a', 'an', 'this', 'that', 'these', 'those', 'its', 'their', 'his', 'her', 'our', 'it', 'they', 'he',
  'she', 'we', 'in', 'on', 'at', 'by', 'for', 'from', 'with', 'of', 'to', 'as', 'about', 'after', 'before', 'under', 'over', 'since', 'during', 'each',
  'some', 'many', 'several', 'both', 'when', 'while', 'where', 'there', 'here', 'one']);

/** Endings of a country's sites that are no name: the "co" of "bbc.co.uk". */
const COUNTRY_SECOND = new Set(['co', 'com', 'org', 'net', 'gov', 'edu', 'ac', 'or', 'ne', 'go']);
const plainOf = (word) => String(word ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/**
 * The names a site's address holds: each part of the host's name, whole, but its ending (com, org, and the "co" of
 * "co.uk"); where a part has hyphens, each piece of it and the part written without them.
 */
export function hostNamesOf(url) {
  const labels = hostOf(url).split('.').filter(Boolean);
  const ending = labels.pop() ?? '';
  if (ending.length === 2 && labels.length > 1 && COUNTRY_SECOND.has(labels.at(-1))) labels.pop();
  const names = new Set();
  for (const label of labels) {
    const parts = label.split('-').map((p) => p.replace(/[^a-z0-9]/g, '')).filter(Boolean);
    for (const p of parts) names.add(p);
    if (parts.length > 1) names.add(parts.join(''));
  }
  return names;
}

/** Does a word stand in a site's address as a whole name of it? A word that is only a part of a longer one does not ("Meta" in "mining-metals"). */
export function standsInHost(word, url) {
  const w = plainOf(word);
  return Boolean(w) && hostNamesOf(url).has(w);
}

/**
 * Which of a text's pieces stand in a site's address, by their place in `pieces`: a piece that is a whole name of the
 * address, and every piece of a run of pieces that, written together, is one ("Data Center Dynamics" at
 * datacenterdynamics.com, "The Register" at theregister.com).
 */
export function piecesInHost(pieces, url) {
  const names = hostNamesOf(url);
  const plain = pieces.map(plainOf);
  const found = new Set();
  for (let i = 0; i < plain.length; i += 1) {
    let joined = '';
    for (let j = i; j < plain.length && j < i + 6; j += 1) {
      joined += plain[j];
      if (joined && names.has(joined)) for (let k = i; k <= j; k += 1) found.add(k);
    }
  }
  return found;
}

/** A number as it is compared: its digits, with the commas between thousands taken out. */
const cleanNumber = (n) => n.replace(/,+$/, '').replace(/,/g, '');
/** The endings that make a number a place in a row: "21st", "2nd", "3rd", "4th". */
const ORDINAL_ENDS = Object.freeze(['st', 'nd', 'rd', 'th']);
const ORDINAL_AFTER = /^(?:st|nd|rd|th)(?![\p{L}\p{N}])/iu;
/**
 * The numbers a source holds: each run of digits that stands by itself. The 3 of "Q3" is no number of the source's,
 * and neither is the 21 of "21st": a place in a row is no count.
 */
function sourceNumbersOf(text) {
  const evened = evenOut(text);
  return [...evened.matchAll(/(?<![\p{L}\p{N}.,])\d[\d,]*(?:\.\d+)?/gu)].filter((m) => !ORDINAL_AFTER.test(evened.slice(m.index + m[0].length))).map((m) => cleanNumber(m[0]));
}
/** A piece that is a number, with or without letters right after it: "20", "1,200", "4.4", "20MW", "3M". */
const NUMBER_PIECE = /^(\d[\d,]*(?:\.\d+)?)(\p{L}+)?$/u;
const UNIT_WORDS = Object.freeze(['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']);
const TEN_WORDS = Object.freeze({ twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 });
/** The words that, right after a tens word, make it a place in a row: "twenty-first" is the 21st, and no 20. */
const ORDINAL_UNITS = Object.freeze({ first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9 });
const BIG_WORDS = Object.freeze(['hundred', 'thousand']);
const isNumberWord = (w) => UNIT_WORDS.includes(w) || Object.hasOwn(TEN_WORDS, w) || BIG_WORDS.includes(w);
/** The words that, right after "hundred" or "thousand", make the number a place in a row: "one hundred and first" is the 101st, and no 100. */
const ORDINAL_WORDS = Object.freeze([...Object.keys(ORDINAL_UNITS), 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth',
  'seventeenth', 'eighteenth', 'nineteenth', 'twentieth', 'thirtieth', 'fortieth', 'fiftieth', 'sixtieth', 'seventieth', 'eightieth', 'ninetieth']);
/** The words that, right after a number word, make it a place in a row or a share: "one hundredth" is no 1, "five millionth" no 5. */
const BIG_ORDINAL_WORDS = Object.freeze(['hundredth', 'thousandth', 'millionth', 'billionth', 'trillionth']);
const BIG_ORDINALS = Object.freeze(BIG_ORDINAL_WORDS.flatMap((w) => [w, `${w}s`]));
/**
 * The numbers a text tells in words, each with its place among the pieces and what it is compared by (`value`):
 *   - one number word that stands by itself is its digits: "twenty" is 20, "twelve" is 12;
 *   - a tens word and a unit word with a hyphen between them are one number: "twenty-five" is 25, and neither 20 nor 5;
 *   - a tens word and "first" to "ninth" with a hyphen between them are a place in a row: "twenty-first" is "21th",
 *     which no count is equal to, so it lends neither 20 nor 21;
 *   - number words that stand side by side in any other way, with one space or a hyphen and no mark between them
 *     ("twenty five", "one hundred twenty-five", "two thousand", "one hundred and five"), are READ TOGETHER and are
 *     their own words: such a run stands only where the other side has the same words. Whether "twenty five-year
 *     deals" are 25 or 20 cannot be told, so they lend no number at all; nor does "one hundred twenty-five" lend 25.
 *   - a word that makes the number a place in a row or a share ENDS the run and is part of it: "first" to "ninth"
 *     after a tens word, any ordinal right after "hundred" or "thousand", with or without "and" ("one hundred and
 *     first", "five hundred twelfth"), and "hundredth", "thousandth", "millionth", "billionth" or "trillionth" right
 *     after a number word ("one hundredth", "five millionth"). Such a run is its own words too: "the one hundred and
 *     first plant" lends no 100, "one hundredth" no 1, and "its five millionth car" no 5.
 * A mark, a bracket, a slash, a long dash or a hyphen with spaces around it between two number words parts them:
 * "twenty, five of them" and "twenty (five of them new)" are 20 and 5. "hundred" and "thousand" by themselves are no
 * number told here: they are words of size (SIZE_WORDS).
 * @param {Array<{ piece: string, bare: boolean, open: boolean, gap: string, pct: boolean }>} marked  markedPiecesOf
 * @returns {Array<{ at: number, pieces: number, value: string }>}
 */
function wordNumbersOf(marked) {
  const word = (i) => (marked[i]?.piece ?? '').toLowerCase();
  // does piece i stand side by side with the piece before it: one space or a hyphen between them, and no mark
  const beside = (i) => i > 0 && i < marked.length && marked[i - 1].bare && marked[i].open && (marked[i].gap === ' ' || marked[i].gap === '-');
  // the place after the last piece of the run of number words that begins at piece i
  const endOfRun = (i) => {
    let j = i + 1;
    for (;;) {
      const before = word(j - 1);
      // a word that makes the run a place in a row or a share, and ends it: "twenty-first", "one hundred first", "one hundredth"
      const rowWord = (k) => BIG_ORDINALS.includes(word(k)) || (Object.hasOwn(TEN_WORDS, before) && Object.hasOwn(ORDINAL_UNITS, word(k))) || (BIG_WORDS.includes(before) && ORDINAL_WORDS.includes(word(k)));
      // an "and" joins only right after "hundred" or "thousand": "five and twenty" are two numbers
      const and = beside(j) && word(j) === 'and' && BIG_WORDS.includes(before) && beside(j + 1);
      if (beside(j) && rowWord(j)) return j + 1;
      if (and && rowWord(j + 1)) return j + 2;
      if (beside(j) && isNumberWord(word(j))) j += 1;
      else if (and && isNumberWord(word(j + 1))) j += 2;
      else return j;
    }
  };
  const told = [];
  for (let i = 0; i < marked.length; i += 1) {
    const first = word(i);
    if (!isNumberWord(first)) continue;
    const end = endOfRun(i);
    const second = word(i + 1);
    const hyphened = end - i === 2 && marked[i + 1].gap === '-' && Object.hasOwn(TEN_WORDS, first);
    const unit = UNIT_WORDS.indexOf(second);
    let value;
    if (end - i === 1) value = BIG_WORDS.includes(first) ? null : String(Object.hasOwn(TEN_WORDS, first) ? TEN_WORDS[first] : UNIT_WORDS.indexOf(first));
    else if (hyphened && unit >= 1 && unit <= 9) value = String(TEN_WORDS[first] + unit);
    else if (hyphened && Object.hasOwn(ORDINAL_UNITS, second)) value = `${TEN_WORDS[first] + ORDINAL_UNITS[second]}th`;
    else value = marked.slice(i, end).map((p) => p.piece.toLowerCase()).join(' ');
    if (value !== null) told.push({ at: i, pieces: end - i, value });
    i = end - 1;
  }
  return told;
}
/**
 * Words of size and share: a fact that holds one says a number, so the source must hold the word too (with or without
 * its plural s). Every word for a place in a row or a share is among them, "first" to "ninetieth" and "hundredth" to
 * "trillionth": "its tenth plant" and "a hundredth of it" say a number. So is every form of "half", "double" and
 * "triple": "halving its supply" says a number as "halved" does.
 */
export const SIZE_WORDS = Object.freeze([...new Set(['hundred', 'thousand', 'million', 'billion', 'trillion', 'dozen', 'half', 'halves', 'halved', 'third', 'quarter', 'double',
  'halve', 'halving', 'doubling', 'tripling', 'doubled', 'triple', 'tripled', 'twice', ...ORDINAL_WORDS, ...BIG_ORDINAL_WORDS])]);
const singular = (w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w);

/** The words that, right after a number, make it another number: "5 million" is no 5, "two dozen" no 2, "its 5 millionth car" no 5. */
const TAIL_WORDS = Object.freeze(['hundred', 'thousand', 'million', 'billion', 'trillion', 'dozen', ...BIG_ORDINAL_WORDS]);
/**
 * The same in short, written onto a number ("$5M", "2bn", "10k") or, the ones of two letters or more, after it ("$5 bln").
 * They are compared as they are written: "5m" is no "5 million". Other letters written onto a number are a unit:
 * "20MW" is 20, "300mm" is 300.
 */
const SIZE_SHORT = Object.freeze(['k', 'm', 'mn', 'mln', 'mil', 'b', 'bn', 'bln', 'bil', 't', 'tn', 'trn']);
/** A percent in letters: written onto a number ("5pc", "5pct") or after it ("5 pct", "5 percent"). */
const PERCENT_ONTO = Object.freeze(['pc', 'pct', 'percent']);
const PERCENT_AFTER = Object.freeze(['pct', 'percent']);
/** A number that ends a piece, with or without letters written onto it: the 5 of "5", "US$5" and "5M", never the 3 of "Q3". */
const NUMBER_AT_END = /(?<![\p{L}\p{N}.,])(\d[\d,]*(?:\.\d+)?)(\p{L}+)?$/u;
/**
 * A number's TAIL: what stands right after it and makes it another number, in small letters, or null. `end` is the
 * place after the number's last piece, `letters` the letters written onto it.
 *   - letters written onto it: one of SIZE_SHORT ("5M" has m), a percent ("5pc"), one of TAIL_WORDS ("5million").
 *     Any other letters are a unit, and the number has no tail;
 *   - a percent: "12%", "12 %", "12 percent", "12 pct", "12 per cent" (percent);
 *   - beside it, after one space or a hyphen and no mark: one of TAIL_WORDS, with or without its plural s ("5 million",
 *     "5-million", "five millions" have million), or one of SIZE_SHORT of two letters or more ("5 bln" has bln).
 */
function tailOf(marked, end, letters = '') {
  const wordTail = (w) => (TAIL_WORDS.includes(singular(w)) ? singular(w) : null);
  if (letters) return SIZE_SHORT.includes(letters) ? letters : PERCENT_ONTO.includes(letters) ? 'percent' : wordTail(letters);
  const last = marked[end - 1];
  if (last.pct) return 'percent';
  const after = marked[end];
  if (!after || !last.bare || !after.open || (after.gap !== ' ' && after.gap !== '-')) return null;
  const next = after.piece.toLowerCase();
  if (PERCENT_AFTER.includes(next) || (next === 'per' && (marked[end + 1]?.piece ?? '').toLowerCase() === 'cent')) return 'percent';
  return SIZE_SHORT.includes(next) && next.length > 1 ? next : wordTail(next);
}
/**
 * Every number of a text with its tail, by what the number is compared by (its digits, or wordNumbersOf's value).
 * @returns {Array<[string, string|null]>}
 */
function numberTailsOf(marked) {
  const tails = wordNumbersOf(marked).map((n) => [n.value, tailOf(marked, n.at + n.pieces)]);
  marked.forEach((p, i) => {
    const number = NUMBER_AT_END.exec(p.piece);
    const letters = (number?.[2] ?? '').toLowerCase();
    if (number && !ORDINAL_ENDS.includes(letters)) tails.push([cleanNumber(number[1]), tailOf(marked, i + 1, letters)]);
  });
  return tails;
}
/** A first word's other forms: a sentence may begin with the plural of a word the source has in the singular, or the other way round. */
const firstWordFormsOf = (w) => [w, `${w}s`, `${w}es`, singular(w), w.endsWith('ies') ? `${w.slice(0, -3)}y` : w, w.endsWith('y') ? `${w.slice(0, -1)}ies` : w, w.endsWith('es') ? w.slice(0, -2) : w];

/**
 * What of a fact stands nowhere in its source (check 2): every name and every number must stand in the quote, the
 * title or the site's name.
 *   - A NAME is a piece with a capital letter anywhere in it ("Talen", "xAI", "eBay") or with a digit among its letters
 *     ("Q3", "A320"). It is compared without case, piece by piece. The sentence's first word is held to it too, unless
 *     it is one of OPENING_WORDS, and may differ by a plural ending. A name stands in the site's name when it is a whole
 *     name of the address, alone or written together with its neighbours (piecesInHost).
 *   - A NUMBER is compared digit for digit with the numbers that stand by themselves in the quote or the title, never
 *     with one in the site's name (the 3 of "Q3" is none, and neither is the 21 of "21st"). A whole number below a
 *     hundred may be written as words on either side,
 *     and is read as its value on both (wordNumbersOf): "25" stands in "twenty-five", and neither "20" nor "five" does.
 *     Number words that stand side by side with only a space between them ("twenty five", "one hundred twenty-five")
 *     are read together and stand only where the source has the same words; "twenty-first" is a place in a row and
 *     lends no 20. A number with letters right after it ("20MW", "3M") stands as that piece, in the quote, the title or
 *     the site's name ("3M" at 3m.com), or with its number and its letters each somewhere in the quote or the title
 *     ("20 MW"; code does not ask that the two stand side by side there: the two readers are shown the extract); a
 *     place in a row ("21st") stands only as that very piece, in the same three places. Any other piece that holds a
 *     digit and no letter ("3:1", "7+8") stands in the source as that very piece. A word of size ("million"), a word
 *     for a place in a row or a share ("tenth") and a percent sign must stand in the source as well: in its quote or
 *     its title. The site's name does not hold such a word up, also where it is part of a company's name, so
 *     "First Solar" in a fact needs "First" in the quote or the title.
 *   - A number stands WITH THE WORD RIGHT AFTER IT, AS THE SOURCE WRITES IT (tailOf): with the same word of size or the
 *     same percent right after it, or with none on both sides. "5 million vehicles" lends no 5 and no "five";
 *     "12 percent" lends no 12; "$5M" lends no 5; and "5 plants" lends no "5 million". A number the source writes both
 *     ways stands both ways. ONLY THE WORD RIGHT AFTER THE NUMBER IS READ. Not read, and left to the two readers, who
 *     are shown the whole extract: a span ("$5 to $10 billion", "between 5 and 10 million": its first number stands
 *     bare, and "5 billion" does not stand), a word of size further on ("5 and a half million", "5+ million",
 *     "5 hundred thousand"), "5MM", one letter after a space ("5 m"), "crore" and "lakh". The letters "t" and "m"
 *     written onto a number are read as a size, so a unit written that way stands only as the source writes it
 *     ("100t", and not "100 tonnes").
 * A name written all in small letters cannot be told from a plain word and is not read here: the two readers do.
 *
 * A NAME MAY ALSO STAND IN ANY EXTRACT OF THE SAME RESULT (`extracts`; the plan thread's page of 31 Dec 2026, 12:03 PM):
 * the quote is a few words of one extract, and the page names its company elsewhere. The two readers are shown every
 * extract. NUMBERS STAY AS THEY WERE: a number, a word of size, a percent and a number with letters written onto it
 * stand in the quote or the title, and no extract holds one up.
 * @param {string} fact
 * @param {object} p
 * @param {string} p.quote
 * @param {string} p.title
 * @param {string} p.url
 * @param {string[]} [p.extracts]  the result's extracts, for the names alone
 * @returns {string[]} the fails, each naming the word or the number
 */
export function factFailsAgainstSource(fact, { quote, title, url, extracts = [] }) {
  const fails = [];
  const source = lowerSetOf([quote, title]);
  // where a name may stand: the quote, the title, and every extract of the same result
  const named = extracts.length > 0 ? lowerSetOf([quote, title, ...extracts]) : source;
  const sourceNumbers = new Set(sourceNumbersOf(`${evenOut(quote)} ${evenOut(title)}`));
  // the quote and the title are read apart: a tens word that ends one and a unit word that begins the other are two numbers
  const sourceWordNumbers = new Set([quote, title].flatMap((t) => wordNumbersOf(markedPiecesOf(t))).map((n) => n.value));
  // by number, the tails it has in the source; a number the source holds inside a longer piece ("3:1") has none
  const sourceTails = new Map();
  for (const [value, tail] of [quote, title].flatMap((t) => numberTailsOf(markedPiecesOf(t)))) sourceTails.set(value, (sourceTails.get(value) ?? new Set()).add(tail));
  const percent = (text) => /%|\bpercent\b|\bper cent\b/i.test(evenOut(text));
  const percentMissing = percent(fact) && !percent(quote) && !percent(title);
  const sizeStands = (lower) => source.has(lower) || source.has(singular(lower)) || source.has(`${lower}s`);
  /**
   * The fail of a number that stands in the source, and not the way the fact writes it; or null. Null too where the
   * fact's own word of size or percent stands nowhere in the source: the check of that word says so, once.
   */
  const tailMissOf = (value, tail, shown, onto = false) => {
    const tails = sourceTails.get(value) ?? new Set([null]);
    if (tails.has(tail)) return null;
    if (!onto && (tail === 'percent' ? percentMissing : TAIL_WORDS.includes(tail) && !sizeStands(tail))) return null;
    // `onto`: the tail is written onto the number, so `shown` holds it already
    const named = tail === null ? ` without ${[...tails][0]}` : onto ? '' : ` ${tail}`;
    return `fact_number_not_in_source:${shown}${named}`;
  };
  const marked = markedPiecesOf(fact);
  const pieces = marked.map((p) => p.piece);
  const toldAt = new Map(wordNumbersOf(marked).map((n) => [n.at, n]));
  const inHost = piecesInHost(pieces, url);
  const lowerAt = (i) => (pieces[i] ?? '').toLowerCase();
  for (let i = 0; i < pieces.length; i += 1) {
    const piece = pieces[i];
    const lower = lowerAt(i);
    const number = NUMBER_PIECE.exec(piece);
    if (number) {
      const n = cleanNumber(number[1]);
      const letters = (number[2] ?? '').toLowerCase();
      if (letters && (source.has(lower) || inHost.has(i))) continue; // "3M", "5G", "20MW" as the source writes it
      // a place in a row ("21st", "4th") is no count: it stands in the source as that very piece, or nowhere
      if (ORDINAL_ENDS.includes(letters)) { fails.push(`fact_number_not_in_source:${piece}`); continue; }
      const numberStands = sourceNumbers.has(n) || sourceWordNumbers.has(n);
      const miss = numberStands ? tailMissOf(n, tailOf(marked, i + 1, letters), letters ? piece : n, Boolean(letters)) : null;
      if (!numberStands) fails.push(`fact_number_not_in_source:${letters ? piece : n}`);
      else if (letters && !source.has(letters)) fails.push(`fact_name_not_in_source:${piece}`);
      else if (miss) fails.push(miss);
      continue;
    }
    // any other piece with a digit and no letter ("3:1", "20'000", "7+8"): it stands in the source as it is, or nowhere
    if (/\p{N}/u.test(piece) && !/\p{L}/u.test(piece)) {
      if (!source.has(lower)) fails.push(`fact_number_not_in_source:${piece}`);
      continue;
    }
    const told = toldAt.get(i); // a number told in words, of one piece or more ("twenty-five", "one hundred twenty")
    if (told) {
      const shown = pieces.slice(i, i + told.pieces).join(' ');
      const miss = tailMissOf(told.value, tailOf(marked, i + told.pieces), shown);
      if (!sourceWordNumbers.has(told.value) && !sourceNumbers.has(told.value)) fails.push(`fact_number_not_in_source:${shown}`);
      else if (miss) fails.push(miss);
      i += told.pieces - 1;
      continue;
    }
    if (SIZE_WORDS.includes(singular(lower)) || SIZE_WORDS.includes(lower)) {
      // in the quote or the title, never in the site's name alone, also where it is written as a name: right after a
      // number the same word is that number's size ("5 Million homes" at million.com)
      if (!sizeStands(lower)) fails.push(`fact_number_not_in_source:${piece}`);
      continue;
    }
    if (!isNamePiece(piece)) continue;
    if (i === 0 && beginsWithCapital(piece) && !/\p{N}/u.test(piece)) {
      if (OPENING_WORDS.includes(lower)) continue;
      if (firstWordFormsOf(lower).some((form) => named.has(form)) || inHost.has(i)) continue;
    } else if (named.has(lower) || inHost.has(i)) continue;
    fails.push(`fact_name_not_in_source:${piece}`);
  }
  if (percentMissing) fails.push('fact_number_not_in_source:percent');
  return fails;
}

/** The most letters of a source's short name. */
export const SOURCE_MAX = 30;

/**
 * What is wrong with a source's short name (check 2), or nothing: it is there, it has at most SOURCE_MAX letters, it
 * has a name in it (a word with a capital letter, or with a digit among its letters: "Reuters", "nVent", "3M"), and
 * every such word stands in the title or in the site's address (piecesInHost: "The Register" at theregister.com), or
 * in an extract of the same result (`extracts`; the plan thread's page of 31 Dec 2026, 12:03 PM).
 */
export function sourceFailsOf(source, { title, url, extracts = [] }) {
  const s = evenOut(source);
  if (!s) return ['source_empty'];
  const fails = [];
  if ([...s].length > SOURCE_MAX) fails.push('source_too_long');
  const pieces = piecesOf(s);
  const inHost = piecesInHost(pieces, url);
  const inTitle = lowerSetOf([title, ...extracts]);
  let names = 0;
  pieces.forEach((piece, i) => {
    if (!isNamePiece(piece)) return;
    names += 1;
    if (!inTitle.has(piece.toLowerCase()) && !inHost.has(i)) fails.push(`source_word_nowhere:${piece}`);
  });
  if (names === 0) fails.push('source_has_no_name');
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
 * a form of "will" and "shall" as a form of "should". The month of May is refused with "may": the page's letter, and a
 * gap is a good result. A word made from one of the longer words with a part in front ("reinvest", "outgrow",
 * "unprofitable": NO_WORD_FRONTS) is a form of it too. A word that only holds one inside it and is another word
 * ("maybe", "shareholders", "stockpiles") is not.
 */
export const NO_WORDS = Object.freeze({
  should: ['shouldn\'t', 'shouldnt', 'shall', 'shan\'t', 'shant'],
  must: ['mustn\'t', 'mustnt'],
  will: ['won\'t', 'wont', 'would', 'wouldn\'t', 'wouldnt'],
  may: [],
  might: ['mightn\'t', 'mightnt'],
  could: ['couldn\'t', 'couldnt'],
  soon: ['sooner', 'soonest'],
  likely: ['unlikely', 'likelier', 'likeliest', 'likelihood'],
  expect: ['expects', 'expected', 'expecting', 'expectation', 'expectations'],
  forecast: ['forecasts', 'forecasted', 'forecasting', 'forecaster', 'forecasters'],
  grow: ['grows', 'grew', 'grown', 'growing', 'growth', 'grower', 'growers'],
  rise: ['rises', 'rose', 'risen', 'rising', 'riser', 'risers'],
  soar: ['soars', 'soared', 'soaring'],
  surge: ['surges', 'surged', 'surging'],
  boom: ['booms', 'boomed', 'booming'],
  boost: ['boosts', 'boosted', 'boosting', 'booster', 'boosters'],
  jump: ['jumps', 'jumped', 'jumping'],
  gain: ['gains', 'gained', 'gaining', 'gainer', 'gainers'],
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
/** Parts that stand in front of a word and make a form of it: "reinvest", "unprofitable", "outgrow", "overprice". */
export const NO_WORD_FRONTS = Object.freeze(['re', 'un', 'non', 'over', 'under', 'out', 'up', 'dis', 'mis', 'pre']);
/** The page's words that a part in front makes a form of: the longer ones. A short one would turn another word into it ("dismay" is no form of "may"). */
const FRONTED_WORDS = new Set(['likely', 'expect', 'forecast', 'grow', 'rise', 'soar', 'surge', 'boom', 'boost', 'jump', 'gain', 'profit', 'price', 'invest',
  'opportunity', 'stock', 'shares']);

/** A text's words in small letters, for the word lists: runs of letters, an apostrophe kept inside a word. */
const lowerWordsOf = (text) => (evenOut(text).toLowerCase().match(/[a-z']+/g) ?? []).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean);

/** The words of NO_WORDS a text holds, each named by the page's own word. "they'll" and "it'd" are read as "will". */
export function noWordsIn(text) {
  const found = new Set();
  for (const raw of lowerWordsOf(text)) {
    if (/'(?:ll|d)$/.test(raw)) found.add('will');
    const word = raw.replace(/'(?:s|ll|d|ve|re)$/, '');
    for (const w of [raw, word]) {
      if (NO_WORD_OF.has(w)) found.add(NO_WORD_OF.get(w));
      for (const front of NO_WORD_FRONTS) {
        const rest = w.startsWith(front) ? w.slice(front.length) : '';
        if (NO_WORD_OF.has(rest) && FRONTED_WORDS.has(NO_WORD_OF.get(rest))) found.add(NO_WORD_OF.get(rest));
      }
    }
  }
  return [...found];
}

/** Short forms that end with a period and end no sentence. */
const SHORT_FORMS = new Set(['inc.', 'corp.', 'co.', 'ltd.', 'st.', 'mt.', 'vs.', 'dr.', 'mr.', 'mrs.', 'ms.', 'jr.', 'sr.', 'bros.']);
const isInitials = (w) => /^(?:\p{L}\.){2,}$/u.test(w);

/**
 * Is a text one sentence that ends with a period? It ends with one period; it holds no question mark, exclamation mark
 * or run of dots; no word inside it ends with a period, unless that word is a run of initials ("U.S.") or one of
 * SHORT_FORMS; and no period inside a word has a capital or a mark right after it when two letters or digits, one
 * digit or a mark stand right before it ("computers.They", "power.-Amazon", "in 2024.Amazon", "phase 2.Amazon",
 * "(TLN).Amazon", "100%.-Amazon": a second sentence with its space left out), unless the word is a run of initials
 * or, before a mark, the word up to that period is one of SHORT_FORMS ("Inc.-owned").
 * A period between digits or before a small letter ends nothing ("4.4", "Amazon.com"). With `strict` (the sentence a
 * player reads) the one period is the last character, and that is the only period there is.
 * A long dash ends a word here as everywhere, so a period right before one ends a sentence.
 * Refused though it is one sentence, before a mark as before a space: a short form that is not in SHORT_FORMS
 * ("Berwick, Pa., to Amazon", "gear, etc., for plants"), and one of SHORT_FORMS with a bracket or a quote mark in front
 * of it in the same word ("(Inc.-owned)").
 * Not told apart by rule: initials or a short form that end one sentence and are followed by the next ("in the U.S.
 * Data centers"), a period right after a single letter ("plan A.-Amazon pays", "AT&T.Amazon pays"), a period right
 * before a small letter or a digit ("power.amazon pays"), and a period that begins a word ("power .Amazon pays").
 */
export function isOneSentence(text, { strict = false } = {}) {
  const t = evenOut(text);
  if (!t.endsWith('.') || t.includes('..') || /[?!]/.test(t) || t.includes(ELLIPSIS)) return false;
  if (strict) return t.indexOf('.') === t.length - 1;
  // a long dash ends a word here too: a period, a long dash and a new sentence are two sentences
  const words = evenedWith(text, ' ').split(' ');
  return words.every((raw, i) => {
    const w = raw.replace(/["')\]]+$/, '');
    if (isInitials(w)) return true;
    if (/[\p{L}\p{N}]{2}\.\p{Lu}/u.test(w)) return false;
    // a period with a mark right after it, unless the word up to that period is a short form ("Inc.-owned")
    if ([...w.matchAll(/[\p{L}\p{N}]{2}\.(?=[^\p{L}\p{N}])/gu)].some((m) => !SHORT_FORMS.has(w.slice(0, m.index + m[0].length).toLowerCase()))) return false;
    // the same right after one digit or after a mark: "phase 2.Amazon", "(TLN).Amazon", "100%.-Amazon"
    if (/[^\p{L}.]\.(?:\p{Lu}|[^\p{L}\p{N}])/u.test(w)) return false;
    return i === words.length - 1 || !w.endsWith('.') || SHORT_FORMS.has(w.toLowerCase());
  });
}

/** What is wrong with a sentence's form (check 4), by its name in the fails: one sentence, its length. */
function formFailsOf(text, name, maxWords, { strict = false } = {}) {
  const fails = [];
  const count = wordsOf(text).length;
  if (count === 0) return [`${name}_empty`];
  if (!isOneSentence(text, { strict })) fails.push(`${name}_not_one_sentence`);
  if (count > maxWords) fails.push(`${name}_too_long`);
  if (realWordsOf(text).length < SENTENCE_MIN_WORDS) fails.push(`${name}_too_short`);
  return fails;
}

// ── check 3: the sentence names no company ──────────────────────────────────────────────────────────────────────────────

const WIDE = Object.freeze({ universe: RESEARCH_SESSION_UNIVERSE });
const escaped = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * The list's short names that are everyday words of the places' own subjects (a cell tower, a phone carrier, a box, a
 * robot's arm). As a sentence's first word the plural of one is the plain word, not the company: "Towers carry phone
 * signals." The builder's own short list; the singular stays refused there ("Tower owners rent space.").
 */
export const PLAIN_WORD_NAMES = Object.freeze(['Tower', 'Carrier', 'Box', 'Arm']);
/**
 * Does a text hold this name as written, with its capitals, as a word or a run of words of its own? The name with a
 * plural or a possessive s right after it is the name too ("Nvidias chips"), but for the plural of a PLAIN_WORD_NAMES
 * name as the text's very first word.
 */
function holdsAsWritten(text, name) {
  const plain = PLAIN_WORD_NAMES.includes(name);
  for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${escaped(name)}(e?s)?(?![\\p{L}\\p{N}])`, 'gu'))) {
    if (!(plain && m.index === 0 && m[1])) return true;
  }
  return false;
}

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
  // as written, at the sentence's start too: the first reading lets most of the list's names through there. The price: a
  // sentence that begins with a plain word that is also a list company's short name is refused ("Tower owners rent space.")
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
  const fails = formFailsOf(say, 'say', SAY_MAX_WORDS, { strict: true });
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
  const quoteWords = realWordsOf(answer.quote).length;
  if (quoteWords < QUOTE_WORDS.min || quoteWords > QUOTE_WORDS.max) fails.push('quote_length');
  fails.push(...factFailsOf(answer.fact));
  fails.push(...factFailsAgainstSource(answer.fact, { quote: answer.quote, title: result.title, url: result.url, extracts: result.extracts ?? [] }));
  fails.push(...sourceFailsOf(answer.source, { title: result.title, url: result.url, extracts: result.extracts ?? [] }));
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
      say: evenShown(answer.say), fact: evenShown(answer.fact), quote: evenShown(answer.quote), source: evenShown(answer.source),
      title: evenShown(result.title), day: result.day, url: result.url,
      item: result.n, where: stands.where, extract: stands.extract,
    },
  };
}

// ── a company (section 4, B2) ───────────────────────────────────────────────────────────────────────────────────────────

/** The most letters of a company's line, and how many of the description's words must say so. */
export const DOES_MAX = 40;
export const DOES_WORDS = Object.freeze({ min: 3, max: 40 });

/** A company's line may share this many words in a row with the vendor's description, and no more: the vendor's text goes into no committed file. */
export const DOES_SHARED_MAX = 4;
const plainWordsOf = (text) => evenOut(text).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** The longest run of words two texts share, counted in words, whatever the case and the marks between them. */
export function longestSharedRun(a, b) {
  const x = plainWordsOf(a);
  const y = plainWordsOf(b);
  let best = 0;
  let row = new Array(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i += 1) {
    const next = new Array(y.length + 1).fill(0);
    for (let j = 1; j <= y.length; j += 1) {
      if (x[i - 1] === y[j - 1]) { next[j] = row[j - 1] + 1; best = Math.max(best, next[j]); }
    }
    row = next;
  }
  return best;
}

/**
 * One company's answer through its checks: it belongs to the place; its line has at most DOES_MAX letters and no word
 * of NO_WORDS (the builder's own reading: the page gives the line's length only), and it is not the vendor's own text
 * (it shares at most DOES_SHARED_MAX words in a row with the description); the words that say so stand in the
 * description the model was shown, letter for letter once evened out, as whole words, 3 to 40 of them.
 * @returns {{ outcome: 'not_belonging' } | { outcome: 'belongs' | 'refused', fails: string[], does: string | null }}
 */
export function checkCompany({ answer, description }) {
  if (answer?.belongs !== true) return { outcome: 'not_belonging' };
  const fails = [];
  if (!isString(answer.does) || !evenOut(answer.does)) fails.push('does_missing');
  if (!isString(answer.words) || !evenOut(answer.words)) fails.push('words_missing');
  if (fails.length > 0) return { outcome: 'refused', fails, does: null };
  const does = evenShown(answer.does);
  if ([...does].length > DOES_MAX) fails.push('does_too_long');
  for (const w of noWordsIn(does)) fails.push(`does_word:${w}`);
  if (longestSharedRun(does, description) > DOES_SHARED_MAX) fails.push('does_is_the_vendors_text');
  const words = evenOut(answer.words);
  if (whereStands(description, words) < 0) fails.push('words_not_in_description');
  const count = realWordsOf(words).length;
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
