// api/_utils/sharedResearch/mapLinkWords.js
//
// THE PEER MAP'S WORDS (beta task 1.7) — pure, and one place for each. Read by the map's build script
// (scripts/peer-map/build-peer-map.mjs), its reader (peerMap.js) and the form's merge (form.js peersWithMapOf):
//
//   - QUOTE_WORDS: each kind of source file's own word for a quote checked character for character. Rule 6: keep each
//     file's own word and never treat one as the other — the build stores a quote only under its own file's word, and
//     the reader shows it only under that word.
//   - shareKindOf: what a link's figure is — a stated share, a floor ("10% or more", "more than 10%"), or nothing the map
//     can print. The sentence prints a number only for the first two, and the form's cap orders map peers by the same
//     answer, so a figure the sentence cannot print never ranks as one.
//   - customerSentenceOf: the one sentence a player reads for a customer link, with the seller as its subject. Rule 2: a
//     share is always the seller's ("of its total revenue"), from whichever side the link is shown — never "22% of
//     Walmart". Rule 3: a floor is never shown as an exact figure. The words were approved by the founder on 13 Dec 2026
//     (Phase 0, question 5a), the line for anything the build does not know included: it prints no number.
//
// Nothing here reads a name, a list, a store or a clock. The caller hands in the two names (question 5b: the build the
// listed names, for the record; the reader the names the form shows the peer and the chosen stock under), so the stored
// sentence and the shown one come from this one function and cannot disagree (BUILD_RULES §9).

/** The source kinds (a build script SOURCES entry's `reader`) and each one's word for a quote checked character for character. */
export const CONNECTIONS = 'connections';
export const MARKET_LINKS = 'fantasytrades.market-links/0.1';
export const QUOTE_WORDS = Object.freeze({
  [CONNECTIONS]: 'exact_quote_verified',
  [MARKET_LINKS]: 'exact',
});
/** The kinds whose link sentence code writes (the file has none of its own); every other kind shows its file's own sentence. */
export const CODE_SENTENCE_KINDS = Object.freeze([MARKET_LINKS]);

/** A figure's base, in the sentence's words: always the seller's own revenue ("its"), never "its revenue" alone. */
const BASE_WORDS = Object.freeze({ total_revenue: 'its total revenue', product_revenue: 'its product revenue' });
/** A stated share, by its qualifier: the number as the file writes it (figure.value). */
const STATED = Object.freeze({ exact: (v) => `${v}%`, approximately: (v) => `about ${v}%` });
/** A floor, by its qualifier: never an exact figure (rule 3). */
const FLOORS = Object.freeze({ at_least: (v) => `${v}% or more`, more_than: (v) => `more than ${v}%` });
/** A value the sentence can print as written: at most two decimals, so never rounded, never 0.30000000000000004. */
const writtenOf = (v) => Number(v.toFixed(2)) === v;
const own = (table, key) => typeof key === 'string' && Object.hasOwn(table, key);

/**
 * What a link's figure is: 'share' (a stated share: exact or approximately), 'floor' (at_least or more_than), or null —
 * no figure, or one the map does not know how to print: another unit or base, another qualifier, or a value that is not
 * a percentage above 0 and at most 100 written with at most two decimals. A floor must be below 100 ("more than 100%"
 * cannot be). The number is never rounded: a value it could only print rounded gets no number at all (task 1.7
 * review, RA-1: a rounded floor could read higher than the file's).
 * @param {{ value?: number, unit?: string, qualifier?: string, base?: string } | null} figure
 * @returns {'share' | 'floor' | null}
 */
export function shareKindOf(figure) {
  if (!figure || typeof figure !== 'object') return null;
  if (figure.unit !== 'percent_of_revenue' || !own(BASE_WORDS, figure.base)) return null;
  const v = figure.value;
  if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0 || v > 100 || !writtenOf(v)) return null;
  if (own(STATED, figure.qualifier)) return 'share';
  if (own(FLOORS, figure.qualifier)) return v < 100 ? 'floor' : null;
  return null;
}

/**
 * The sentence for a customer link, the seller its subject:
 *   "{seller} got {share} of its total revenue from {customer} in {period}."
 *   "{seller} named {customer} as a major customer in {period}."   (no number: anything shareKindOf does not know)
 * The share: "22%" (exact), "about 16%" (approximately), "10% or more" (at_least), "more than 10%" (more_than); a
 * product-revenue base says "its product revenue". A customer the filing names by an approved alias reads
 * "{customer} (named in the filing as {alias})". The period is the figure's own, as written, with no full stop of its own at
 * the end (any run of full stops and spaces there); with none, no " in ...". The number is figure.value as written.
 * @param {{ figure?: object | null, namedAs?: string | null }} link
 * @param {{ seller: string, customer: string }} names  the names to show (the caller's: listed, or the form's)
 * @returns {string}
 */
export function customerSentenceOf({ figure = null, namedAs = null } = {}, { seller, customer }) {
  const who = typeof namedAs === 'string' && namedAs ? `${customer} (named in the filing as ${namedAs})` : customer;
  const written = typeof figure?.period === 'string' ? figure.period.replace(/[.\s]+$/, '').trim() : '';
  const period = written ? ` in ${written}` : '';
  const kind = shareKindOf(figure);
  if (!kind) return `${seller} named ${who} as a major customer${period}.`;
  const share = (kind === 'share' ? STATED : FLOORS)[figure.qualifier](figure.value);
  return `${seller} got ${share} of ${BASE_WORDS[figure.base]} from ${who}${period}.`;
}
