// api/_utils/directionPlans/named.js
//
// THE COMPANIES A DIRECTION'S RESEARCH FOUND, WHEN NO PLAN CAME OF IT (the go of 29 Dec 2026). A player types an area; the
// first look names right companies of it, and still proposes none, or drops each it proposed. The run then ends with no
// plan, and the screen names up to three of those companies: a tap puts one in the direction box, and starts nothing.
// Which companies, and what a tap writes, is worked out here, by code. Pure: the session and its research record are
// handed in; no store, no clock, no network. Nothing a model reads is touched, and nothing here says that one gains.
//
// A COMPANY IS NAMED WHEN ALL OF THESE HOLD, in the order the first look named them:
//   1. the first look named it as one of the area's own (`areaSellers`), and kept it for one of NAMED_REASONS and no other.
//      Being in that list is not enough: a company it marked as losing stays there too (areaFoundIn);
//   2. its symbol is on the session's list (the same);
//   3. its NAME stands in what the research read, not only its ticker (nameStandsIn). In the exam a source wrote "IAG" for
//      the owner of British Airways, and code read it as the gold miner with that ticker. When code cannot tell, no;
//   4. the text a tap writes is read back as that one company (tapTextOf).
// Of two companies with one short name (a company's two share classes) the first stands: the short name is what a player
// reads on the screen (hub/planBoardModel.js stockOf; the server's copy of that rule is constants/companyShortName.js).
//
// WHERE THEY ARE KEPT. The facts are in the research record, which the tab's read never takes. So the companies are worked
// out once, by the write that closes the run, and kept on it as `run.named`: symbol and name (store.js settleRun). What a
// tap writes is worked out at each read instead (namedViewOf), so it is always a text that a start reads today.

import { shortNameOf } from '../../../src/constants/companyShortName.js';
import { currentFindingsOf } from '../researchRecords/model.js';
import { splitRole } from '../sharedResearch/companies.js';
import { displayNameOf, isDirectionForm, namesStockOf, readFormInput, searchedUrlsOf } from '../sharedResearch/form.js';
import { formsAlikeOf, universeOf, universeStampFor } from '../sharedResearch/sessionUniverse.js';

/** How many companies a run names at the most. */
export const NAMED_MAX = 3;
/**
 * Why the first look kept a company of the area without a plan (form.js CONTEXT_REASONS): it did not propose it, or its
 * link or its line did not hold up. Every other reason says something of the company itself: it pays, it loses, it is off
 * the list, the player's own words name it.
 */
export const NAMED_REASONS = Object.freeze(['area_not_proposed', 'unsupported', 'link_names_many', 'no_sells_line', 'sells_removed']);

const listOf = (v) => (Array.isArray(v) ? v : []);
/** What a player reads a company by; two with the same one are one company on the screen. */
const shownAs = (symbol) => shortNameOf(displayNameOf(symbol)).toLowerCase();

// ── 1 and 2: the area's own companies, on the list, kept for a reason that says nothing against them ──────────────────

/**
 * The symbols of a direction's own companies that a run with no plan may name, in the first look's order. A company the
 * first look marked as losing under its other share class is one it marked as losing.
 */
export function areaFoundIn(session) {
  const form = session?.form;
  if (!isDirectionForm(form)) return [];
  const universe = universeOf(session);
  const context = listOf(form.context);
  const losing = context.filter((c) => c.reason === 'loses' && c.symbol).map((c) => shownAs(c.symbol));
  const kept = (symbol) => {
    const reasons = context.filter((c) => c.symbol === symbol).map((c) => c.reason);
    return reasons.length > 0 && reasons.every((reason) => NAMED_REASONS.includes(reason));
  };
  return [...new Set(listOf(form.areaSellers).map((c) => c?.symbol))]
    .filter((symbol) => typeof symbol === 'string' && universe.has(symbol) && !universe.retired(symbol) && kept(symbol) && !losing.includes(shownAs(symbol)));
}

// ── 3: its name, not only its ticker ───────────────────────────────────────────────────────────────────────────────

/** A text as its words alone, each as it is written. */
const asWritten = (s) => s.split(/[^\p{L}\p{N}&]+/u).filter(Boolean).join(' ');
/** The words two names are compared by: small letters, no apostrophes, "Corp" and "Corporation" alike. */
const wordsOf = (s) => asWritten(formsAlikeOf(s).toLowerCase().replace(/['‘’]/g, '')).split(' ').filter(Boolean);
const literal = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** A ticker in a text, by itself and never inside a longer word. */
const tickerIn = (symbol) => new RegExp(`(^|[^A-Za-z0-9&-])(${literal(symbol)})(?=[^A-Za-z0-9&-]|$)`, 'g');

/**
 * The text with the company's own ticker taken out, so that the strict reader below finds it by a name or not at all. The
 * ticker stays where it is a word of the listed name and that name's next word, or the one before it, stands beside it in
 * the text ("CVS Health"). It is then written "Cvs", which the strict reader takes for the name's word and never for a ticker.
 */
function withoutTickerOf(text, symbol) {
  const name = wordsOf(displayNameOf(symbol));
  const at = name.indexOf(wordsOf(symbol).join(' '));
  const isInName = (before, after) => at >= 0 && name.length > 1
    && ((name[at + 1] !== undefined && wordsOf(after)[0] === name[at + 1]) || (at > 0 && name[at - 1] !== 'the' && wordsOf(before).pop() === name[at - 1]));
  return text.replace(tickerIn(symbol), (all, edge, ticker, start) => (
    isInName(text.slice(0, start + edge.length), text.slice(start + all.length)) ? `${edge}${ticker[0]}${ticker.slice(1).toLowerCase()}` : `${edge} `
  ));
}

/**
 * Does a text name this company, by more than its ticker? Either its whole listed name stands there, word for word and with
 * its capitals (a name that is the ticker letter for letter is no more than the ticker); or the form's own strict reader
 * finds it, an everyday name included, once its ticker is taken out ("Delta" for Delta Air Lines).
 */
export function nameStandsIn(text, symbol) {
  const name = displayNameOf(symbol);
  const whole = asWritten(name);
  if (whole !== asWritten(symbol) && ` ${asWritten(text)} `.includes(` ${whole} `)) return true;
  return namesStockOf(withoutTickerOf(text, symbol), { symbol, name });
}

/**
 * A finding's words as they were found. Our own code writes a role in front of some, and the company the model said it is
 * about in front of others ("Supplier · IAG: …", stepSchema.js): neither was read in a source, so both are left out.
 */
function factWordsOf({ kind, fact }) {
  const { rest } = splitRole(fact);
  return kind === 'relationship' || kind === 'product' ? rest.slice(rest.indexOf(': ') + 1) : rest;
}

/**
 * What the research read for this session: the words of its sourced findings, and the titles of the pages they came from.
 * A sourced finding is what the form takes for one (form.js isSearchFinding, which it keeps to itself): current, verified,
 * no inference, from a search this session ran.
 */
export function textsReadIn({ session, record }) {
  const urls = searchedUrlsOf(session, []);
  const sourced = currentFindingsOf(record)
    .filter((f) => f?.status === 'verified' && f.kind !== 'inference' && f.source?.recordKind === 'retrieval' && urls.has(f.source.url));
  const pages = new Set(sourced.map((f) => f.source.url));
  const titles = listOf(session.exchanges).flatMap((e) => listOf(e?.retrieval?.items)).filter((item) => pages.has(item?.url)).map((item) => item.title);
  return [...sourced.map(factWordsOf), ...titles].filter((t) => typeof t === 'string');
}

// ── 4: what a tap writes ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * The text that puts this company in the direction box: its whole listed name when a start of this player's would read that
 * as this one company, else its ticker alone when that is; null when neither is. The reader is the start's own, on the list
 * a new session of theirs opens with (shared-research.js openForm).
 */
export function tapTextOf(symbol, uid) {
  const universe = universeOf({ universe: universeStampFor(uid) });
  const readsAsIt = (text) => {
    const read = readFormInput(text, { universe });
    return read.read === 'ticker' && read.symbol === symbol;
  };
  return [displayNameOf(symbol), symbol].find(readsAsIt) ?? null;
}

// ── the two ends: what the closing write keeps, and what a screen is sent ───────────────────────────────────────────

/** The companies a run that ended with no plan names, as the write that closes it keeps them: `[{ symbol, name }]`, NAMED_MAX at the most. */
export function namedIn({ session, record }) {
  const texts = textsReadIn({ session, record });
  const passes = areaFoundIn(session).filter((symbol) => tapTextOf(symbol, session.userId) !== null && texts.some((text) => nameStandsIn(text, symbol)));
  return passes.filter((symbol, i) => passes.findIndex((other) => shownAs(other) === shownAs(symbol)) === i)
    .slice(0, NAMED_MAX)
    .map((symbol) => ({ symbol, name: displayNameOf(symbol) }));
}

/** The same companies as a screen is sent them, each with the text a tap writes: `[{ symbol, name, write }]`. One the list no longer reads back is left out. */
export const namedViewOf = (run, uid) => listOf(run?.named)
  .map(({ symbol, name }) => ({ symbol, name, write: tapTextOf(symbol, uid) }))
  .filter(({ write }) => write !== null);
