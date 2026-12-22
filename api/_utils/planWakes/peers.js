// api/_utils/planWakes/peers.js
//
// WHICH SYMBOLS COUNT for a plan's earnings wake (beta task 3.1; the founder's rulings R-1 and R-2 of 21 Dec 2026). Pure:
// the caller hands in the peer map as it stands tonight (peerMapOf): the link ids on the live record, and the ids of
// peerMapLinksDueOf(night). Nothing here imports the map or its reader: the peer map's census
// (sharedResearch/peerMap.test.js, "who reads the map") keeps them to the form's route and to the nightly job's own file
// (api/cron/plan-wake.js, the second named reader by the founder's ruling of 21 Dec 2026), which hands the ids in.
//
//   R-1  The chosen stock, the peers the form kept (`research.fields.peers.items`) and the `known` peer entries, each
//        symbol once. Never `dropped`: the plan cannot tell which dropped peers counted for the form's own date. A
//        research peer always counts. (So a capped agent peer that set the form's first date is still answered by the
//        check date, and is not followed after it.)
//   R-2  A peer that only the peer map gives counts on a night while at least one of the plan's own link ids for it
//        (an item's `linkId` or any of its `otherLinkIds`, a `known` map entry's `source.linkId`) is still on the live
//        record and is not among peerMapLinksDueOf(night). So a live other link keeps the peer. A peer left out is named
//        with its link ids and why: `link_gone` (none of its link ids is on the record) or `link_due` (each one on the
//        record is due for re-check). Peers added to the map after the plan was made do not count: only the plan's own
//        link ids are read.
// A peer the map and the agent both found (a map item with the agent's own `research` beside it) is a research peer
// too, and always counts. A form saved before the peer map marks no peer: its peers are the research's (ideaPlans
// model.js seededKnownOf).
//
// `peers_unreadable` (ruling R-10's not-judged codes): the plan's symbols cannot be read: no chosen stock; a peers field
// with no list of items; an item or a `known` peer with no symbol; a map peer with no link id and no research beside it;
// a map peer and no peer map handed in (`peer_map`).

/** Why a peer is left out on a night. */
export const PEER_LEFT_OUT_CODES = Object.freeze(['link_gone', 'link_due']);

const hasText = (s) => typeof s === 'string' && s.trim().length > 0;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const textsOf = (list) => (Array.isArray(list) ? list.filter(hasText) : []);

/**
 * The peer map as the rules read it: `{ record, due }`, two sets of link ids, from the caller's `{ linkIds, dueLinkIds }`
 * (every link id on the live record; the ids of peerMapLinksDueOf(night) on it). Null when either is not a list of ids,
 * or a due id is not on the record: the rules never guess a map they were not handed. An answer of peerMapOf is
 * accepted as it is.
 */
export function peerMapOf(peerMap) {
  if (peerMap?.record instanceof Set && peerMap?.due instanceof Set) return peerMap;
  const ids = (list) => (Array.isArray(list) && list.every(hasText) ? list : null);
  const linkIds = ids(peerMap?.linkIds);
  const dueLinkIds = ids(peerMap?.dueLinkIds);
  if (!linkIds || !dueLinkIds) return null;
  const record = new Set(linkIds);
  if (!dueLinkIds.every((id) => record.has(id))) return null;
  return Object.freeze({ record, due: new Set(dueLinkIds) });
}

/**
 * The plan's symbols tonight: `{ ok: true, stock, counted, left }`, or `{ ok: false, code:
 * 'peers_unreadable', detail }`. `counted`: the stock first ({ symbol, as: 'stock' }), then each peer that counts
 * ({ symbol, as: 'peer', from: ['research'|'map', …], linkIds, liveLinkIds }), in the items' order and then the known
 * entries' order. `left`: each map peer left out ({ symbol, linkIds, why }).
 * A map peer cannot be judged without the map: with no readable `peerMap` (peerMapOf), a plan that has one is
 * `peers_unreadable` (detail `peer_map`).
 * @param {object} plan  the plan as stored (ideaPlans/model.js)
 * @param {{ peerMap: object }} p  the peer map tonight: `{ linkIds, dueLinkIds }`, or peerMapOf's answer
 */
export function countedSymbolsOf(plan, { peerMap } = {}) {
  const unreadable = (detail) => ({ ok: false, code: 'peers_unreadable', detail });
  const stock = plan?.choice?.symbol;
  if (!hasText(stock)) return unreadable('stock');
  const field = plan?.research?.fields?.peers;
  if (!isObject(field) || !Array.isArray(field.items)) return unreadable('items');
  const known = plan.known === undefined || plan.known === null ? [] : plan.known;
  if (!Array.isArray(known)) return unreadable('known');

  /** symbol → { from: Set, linkIds: [] }, in first-seen order */
  const bySymbol = new Map();
  const add = (symbol, from, linkIds) => {
    if (symbol === stock) return;
    const held = bySymbol.get(symbol) ?? { from: new Set(), linkIds: [] };
    held.from.add(from);
    for (const id of linkIds) if (!held.linkIds.includes(id)) held.linkIds.push(id);
    bySymbol.set(symbol, held);
  };
  for (const item of field.items) {
    if (!isObject(item) || !hasText(item.symbol)) return unreadable('item');
    if (item.from === 'map') {
      const ids = [...textsOf([item.linkId]), ...textsOf(item.otherLinkIds)];
      const alsoResearch = isObject(item.research);
      if (ids.length === 0 && !alsoResearch) return unreadable('map_item_link');
      if (ids.length > 0) add(item.symbol, 'map', ids);
      if (alsoResearch) add(item.symbol, 'research', []);
    } else {
      add(item.symbol, 'research', []);
    }
  }
  for (const entry of known) {
    if (!isObject(entry) || entry.kind !== 'peer') continue;
    if (!hasText(entry.symbol)) return unreadable('known_peer');
    if (entry.source?.from === 'map') {
      const ids = textsOf([entry.source.linkId]);
      if (ids.length === 0) return unreadable('known_map_link');
      add(entry.symbol, 'map', ids);
    } else {
      add(entry.symbol, 'research', []);
    }
  }

  const needsMap = [...bySymbol.values()].some((h) => h.linkIds.length > 0);
  const map = needsMap ? peerMapOf(peerMap) : null;
  if (needsMap && !map) return unreadable('peer_map');
  const record = map ? map.record : new Set();
  const due = map ? map.due : new Set();
  const counted = [{ symbol: stock, as: 'stock' }];
  const left = [];
  for (const [symbol, { from, linkIds }] of bySymbol) {
    const fromList = ['research', 'map'].filter((f) => from.has(f));
    const liveLinkIds = linkIds.filter((id) => record.has(id) && !due.has(id));
    if (from.has('research') || liveLinkIds.length > 0) {
      counted.push({ symbol, as: 'peer', from: fromList, linkIds: [...linkIds], liveLinkIds });
    } else {
      left.push({ symbol, linkIds: [...linkIds], why: linkIds.some((id) => record.has(id)) ? 'link_due' : 'link_gone' });
    }
  }
  return { ok: true, stock, counted, left };
}
