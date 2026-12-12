// api/_utils/sharedResearch/peerMap.js
//
// THE PEER MAP, first version (beta task 1.4) — ITS READER, pure. One question: the peers of this stock, on this session's
// list, today. The record is peerMapData.js, written by scripts/peer-map/build-peer-map.mjs from the hand-checked
// connections file; this is its only reader.
//
//   - A peer comes from a pair (a verified passage names the other company) whose roles decide a relation from the
//     chosen stock's side; a link with no relation makes no peer (the founder's ruling of 12 Dec 2026, decision 1).
//   - Each peer shows its own evidence, all from the file: the link sentence, the exact quote, its source and its date.
//     A quote is shown only when its quote_status is exact_quote_verified; a link whose stored quote is not is never
//     returned (the build stores no other, so this holds against a record edited by hand).
//   - A link past its expires_on (today, US Eastern, after that day) is returned and marked `dueForRecheck`; never
//     hidden. A link with no valid expires_on is marked too.
//   - A peer off the session's list is returned apart, with the reason.
//   - No company twice: when two links give one peer, the one whose quote is its own source_passage is kept, then the
//     later public date, then the earlier in the file. Peers come in the file's order.
//
// Company names and symbols go through the form's helpers (form.js companyOf, displayNameOf) on the session's list.
// Nothing here calls a model, reads a store or the network, or reads a clock: the caller hands in `todayEt`. The model
// never sees the map: the route calls this after the model's turn, and the form adds its peers once the form is final
// (form.js peersWithMapOf).

import { FORM_PEER_RELATIONS } from '../../../src/constants/sharedResearch.js';
import { companyOf, displayNameOf } from './form.js';
import { PEER_MAP_LINKS } from './peerMapData.js';

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const VERIFIED = 'exact_quote_verified';
const SOURCE_PASSAGE = 'source_passage';
/** The reason a map peer off the session's list is returned apart (the form's own words for a company off the list). */
export const OFF_LIST_REASON = 'It is not on this session\'s stock list.';

/** Is link `a` the better evidence for one peer than link `b`? Its own source_passage first, then the later date. */
function better(a, b) {
  const own = (l) => (l.named.passage === SOURCE_PASSAGE ? 1 : 0);
  if (own(a) !== own(b)) return own(a) > own(b);
  return String(a.named.publishedDate ?? '') > String(b.named.publishedDate ?? '');
}

/**
 * The peers of `symbol` on the session's list, today.
 * @param {string} symbol  the chosen stock
 * @param {{ universe: object, todayEt: string, names?: object, links?: object[] }} p  `universe`: the session's list
 *   (required: a silent default would read the wrong list); `todayEt`: today, US Eastern (YYYY-MM-DD); `names`: the
 *   session's names, as the form reads them; `links`: the record (peerMapData.js unless a test hands in its own)
 * @returns {{ peers: object[], offList: object[] }}  each { symbol, name, relation, linkId, link, quote, url,
 *   publishedDate, passage, namedAs, expiresOn, dueForRecheck }; an off-list one also { reason }
 */
export function peerMapPeersOf(symbol, { universe, todayEt, names = {}, links = PEER_MAP_LINKS } = {}) {
  if (!universe || typeof universe !== 'object') throw new TypeError('peerMapPeersOf needs the session\'s universe');
  if (typeof todayEt !== 'string' || !ISO_DAY.test(todayEt)) throw new TypeError('peerMapPeersOf needs today (US Eastern) as YYYY-MM-DD');
  const chosen = typeof symbol === 'string' ? symbol : '';
  const byPeer = new Map();
  for (const link of chosen ? links : []) {
    if (link?.pair !== true || !link.whenChosen || link.named?.quoteStatus !== VERIFIED || typeof link.named.quote !== 'string') continue;
    const peer = link.company?.ticker === chosen ? link.other?.ticker : link.other?.ticker === chosen ? link.company?.ticker : null;
    if (!peer || peer === chosen) continue;
    const relation = link.whenChosen[chosen];
    if (!FORM_PEER_RELATIONS.includes(relation)) continue;
    const held = byPeer.get(peer);
    if (!held || better(link, held.link)) byPeer.set(peer, { link, relation });
  }
  const peers = [];
  const offList = [];
  for (const [peer, { link, relation }] of byPeer) {
    const c = companyOf({ symbol: peer }, { universe, names });
    const entry = {
      symbol: peer,
      name: c.symbol ? c.name : displayNameOf(peer, names),
      relation,
      linkId: link.linkId,
      link: link.link,
      quote: link.named.quote,
      url: link.named.url,
      publishedDate: link.named.publishedDate,
      passage: link.named.passage,
      namedAs: link.named.namedAs ?? null,
      expiresOn: link.expiresOn ?? null,
      dueForRecheck: !(typeof link.expiresOn === 'string' && ISO_DAY.test(link.expiresOn)) || todayEt > link.expiresOn,
    };
    if (c.symbol === peer) peers.push(entry);
    else offList.push({ ...entry, reason: OFF_LIST_REASON });
  }
  return { peers, offList };
}
