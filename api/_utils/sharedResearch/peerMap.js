// api/_utils/sharedResearch/peerMap.js
//
// THE PEER MAP (beta tasks 1.4 and 1.7) — ITS READER, pure. One question: the peers of this stock, on this session's
// list, today. The record is peerMapData.js, written by scripts/peer-map/build-peer-map.mjs from the source files beside
// it (the hand-checked connections file, and the Knowledge Base's audited customer links); this is its only reader.
//
//   - A peer comes from a pair (a passage checked character for character names the other company) that decides a
//     relation from the chosen stock's side; a link with no relation from that side makes no peer (task 1.4's decision
//     1; task 1.7: a customer link that names a channel the seller sells through makes a peer from the seller's side only).
//   - Each peer shows its own evidence, all from its file: the link sentence, the exact quote, its source and its date.
//     A quote is shown only under its own file's word for a quote checked character for character (mapLinkWords.js
//     QUOTE_WORDS, by the link's source's kind in PEER_MAP_META.sources): one file's word is never accepted for the
//     other's, and a link of no known source is never returned (the build stores no other, so this holds against a
//     record edited by hand).
//   - The sentence: a connections link shows its file's own. A customer link's sentence is written by code
//     (mapLinkWords.js customerSentenceOf, the one function the build wrote the record's sentence with), here with the
//     names the form shows the two companies under (the founder's answer 5b of 13 Dec 2026), so the sentence and the
//     peer's name cannot disagree (BUILD_RULES §9). With no session names it is the record's sentence, byte for byte.
//   - A link past its expires_on (today, US Eastern, after that day) is returned and marked `dueForRecheck`; never
//     hidden. A link with no valid expires_on is marked too. peerMapLinksDueOf lists every link due today, of any kind.
//   - A peer off the session's list is returned apart, with the reason.
//   - No company twice: when two links give one peer, the one whose quote is its own source_passage is kept, then the
//     later public date, then the earlier in the record — the sources in the build's list order, so on a full tie the
//     hand-checked connections file's link (the founder's ruling (a) of 13 Dec 2026). The others' ids are kept with the
//     peer (`otherLinkIds`, in the record's order). Peers come in the order each first appears in the record.
//
// Company names and symbols go through the form's helpers (form.js companyOf, displayNameOf) on the session's list.
// Nothing here calls a model, reads a store or the network, or reads a clock: the caller hands in `todayEt`. The model
// never sees the map: the route calls this after the model's turn, and the form adds its peers once the form is final
// (form.js peersWithMapOf).

import { FORM_PEER_RELATIONS } from '../../../src/constants/sharedResearch.js';
import { companyOf, displayNameOf, isCalendarDay, PEER_OFF_LIST } from './form.js';
import { CODE_SENTENCE_KINDS, QUOTE_WORDS, customerSentenceOf } from './mapLinkWords.js';
import { PEER_MAP_LINKS, PEER_MAP_META } from './peerMapData.js';

const SOURCE_PASSAGE = 'source_passage';
/** The reason a map peer off the session's list is returned apart: the form's own words for a company off the list. */
export const OFF_LIST_REASON = PEER_OFF_LIST;

/** Is link `a` the better evidence for one peer than link `b`? Its own source_passage first, then the later date. */
function better(a, b) {
  const own = (l) => (l.named.passage === SOURCE_PASSAGE ? 1 : 0);
  if (own(a) !== own(b)) return own(a) > own(b);
  return String(a.named.publishedDate ?? '') > String(b.named.publishedDate ?? '');
}

/** Is the link due for re-check on `todayEt` (US Eastern)? Past its expires_on, or with no valid one. */
const dueOn = (link, todayEt) => !isCalendarDay(link?.expiresOn) || todayEt > link.expiresOn;

/** The kind of the link's source (a SOURCES entry's `reader`), or null for a source the record does not list. */
const kindOf = (link, sources) => {
  const s = Array.isArray(sources) ? sources.find((x) => x && x.id === link?.source) : null;
  return s && Object.hasOwn(QUOTE_WORDS, s.reader) ? s.reader : null;
};

/**
 * Every link of the record due for re-check today: past its expires_on (today, US Eastern, after that day), or with no
 * valid one; every kind of link, a pair or not, in the record's order. The record carries only the date: the mark needs
 * today, which the build never reads, so it is made here, by the same rule as a peer's `dueForRecheck`.
 * @param {string} todayEt  today, US Eastern (YYYY-MM-DD)
 * @param {{ links?: object[] }} [p]  `links`: the record (peerMapData.js unless a test hands in its own)
 * @returns {object[]}  the links themselves
 */
export function peerMapLinksDueOf(todayEt, { links = PEER_MAP_LINKS } = {}) {
  if (!isCalendarDay(todayEt)) throw new TypeError('peerMapLinksDueOf needs today (US Eastern) as YYYY-MM-DD');
  return links.filter((l) => dueOn(l, todayEt));
}

/**
 * The id of every link of the record, in the record's order: is a link a plan was made with still on the map? Ids only.
 * For the nightly job of "what wakes research" (beta task 3.1; api/cron/plan-wake.js, this module's second named reader,
 * the founder's ruling of 21 Dec 2026).
 * @param {{ links?: object[] }} [p]  `links`: the record (peerMapData.js unless a test hands in its own)
 * @returns {string[]}
 */
export function peerMapLinkIdsOf({ links = PEER_MAP_LINKS } = {}) {
  return links.map((l) => l.linkId);
}

/**
 * Each peer of `symbol` with the one link that gives it, its kind, and every other link that gives it too, in the order
 * each peer first appears in the record.
 */
function linksByPeerOf(symbol, links, sources) {
  const chosen = typeof symbol === 'string' ? symbol : '';
  const byPeer = new Map();
  for (const link of chosen ? links : []) {
    const kind = kindOf(link, sources);
    if (!kind || link?.pair !== true || !link.whenChosen || link.named?.quoteStatus !== QUOTE_WORDS[kind] || typeof link.named.quote !== 'string') continue;
    const peer = link.company?.ticker === chosen ? link.other?.ticker : link.other?.ticker === chosen ? link.company?.ticker : null;
    if (!peer || peer === chosen) continue;
    const relation = link.whenChosen[chosen];
    if (!FORM_PEER_RELATIONS.includes(relation)) continue;
    const held = byPeer.get(peer);
    if (!held) byPeer.set(peer, { link, kind, relation, all: [link] });
    else {
      held.all.push(link);
      if (better(link, held.link)) Object.assign(held, { link, kind, relation });
    }
  }
  return byPeer;
}

/**
 * The symbols of `symbol`'s map peers, on any list: the ones the caller reads the session's names for, so a map peer
 * shows the same name as everything else on the form (rule 7). Nothing else: no evidence, no list, no date.
 * @param {string} symbol  the chosen stock
 * @param {{ links?: object[], sources?: object[] }} [p]  `links`, `sources`: the record (peerMapData.js unless a test
 *   hands in its own)
 * @returns {string[]}
 */
export function peerMapSymbolsOf(symbol, { links = PEER_MAP_LINKS, sources = PEER_MAP_META.sources } = {}) {
  return [...linksByPeerOf(symbol, links, sources).keys()];
}

/**
 * The peers of `symbol` on the session's list, today.
 * @param {string} symbol  the chosen stock
 * @param {{ universe: object, todayEt: string, names?: object, links?: object[], sources?: object[] }} p  `universe`:
 *   the session's list (required: a silent default would read the wrong list); `todayEt`: today, US Eastern
 *   (YYYY-MM-DD); `names`: the session's names, as the form reads them (read for peerMapSymbolsOf's symbols and the
 *   chosen stock); `links`, `sources`: the record (peerMapData.js unless a test hands in its own)
 * @returns {{ peers: object[], offList: object[] }}  each { symbol, name, relation, source, linkId, otherLinkIds, link,
 *   figure, quote, url, publishedDate, passage, namedAs, expiresOn, dueForRecheck }; an off-list one also { reason }
 */
export function peerMapPeersOf(symbol, { universe, todayEt, names = {}, links = PEER_MAP_LINKS, sources = PEER_MAP_META.sources } = {}) {
  if (!universe || typeof universe !== 'object') throw new TypeError('peerMapPeersOf needs the session\'s universe');
  if (!isCalendarDay(todayEt)) throw new TypeError('peerMapPeersOf needs today (US Eastern) as YYYY-MM-DD');
  /** The company and the name the form shows it under, on the session's list (form.js companyOf; displayNameOf off it). */
  const shownOf = (s) => {
    const c = companyOf({ symbol: s }, { universe, names });
    return { onList: c.symbol === s, name: c.symbol ? c.name : displayNameOf(s, names) };
  };
  const peers = [];
  const offList = [];
  for (const [peer, { link, kind, relation, all }] of linksByPeerOf(symbol, links, sources)) {
    const shown = shownOf(peer);
    const sentence = CODE_SENTENCE_KINDS.includes(kind)
      ? customerSentenceOf({ figure: link.figure ?? null, namedAs: link.named.namedAs ?? null }, {
        seller: link.company.ticker === peer ? shown.name : shownOf(link.company.ticker).name,
        customer: link.other.ticker === peer ? shown.name : shownOf(link.other.ticker).name,
      })
      : link.link;
    const entry = {
      symbol: peer,
      name: shown.name,
      relation,
      source: link.source,
      linkId: link.linkId,
      otherLinkIds: all.filter((l) => l !== link).map((l) => l.linkId),
      link: sentence,
      figure: link.figure ?? null,
      quote: link.named.quote,
      url: link.named.url,
      publishedDate: link.named.publishedDate,
      passage: link.named.passage,
      namedAs: link.named.namedAs ?? null,
      expiresOn: link.expiresOn ?? null,
      dueForRecheck: dueOn(link, todayEt),
    };
    if (shown.onList) peers.push(entry);
    else offList.push({ ...entry, reason: OFF_LIST_REASON });
  }
  return { peers, offList };
}
