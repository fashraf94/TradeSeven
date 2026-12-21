// api/_utils/planWakes/peers.test.js
//
// Beta task 3.1, the founder's rulings R-1 and R-2: which symbols count for a plan's earnings wake on a night.

import { describe, it, expect } from 'vitest';
import { countedSymbolsOf, peerMapOf } from './peers.js';
// a test may read the map's reader (the map's census names only the code that ships); the rules are handed its answer
import { peerMapLinksDueOf } from '../sharedResearch/peerMap.js';

const NIGHT = '2026-12-15';
const LINKS = [
  { linkId: 'L-LIVE', expiresOn: '2027-06-30' },
  { linkId: 'L-DUE', expiresOn: '2026-12-14' },
  { linkId: 'L-TODAY', expiresOn: '2026-12-15' },
  { linkId: 'L-NOEXP' },
  { linkId: 'L-NEW', expiresOn: '2027-06-30' }, // on the record, but no plan below names it
];
/** The peer map as the job hands it in: every link id on the record, and the ids peerMapLinksDueOf answers tonight. */
const mapOf = (night, links) => ({ linkIds: links.map((l) => l.linkId), dueLinkIds: peerMapLinksDueOf(night, { links }).map((l) => l.linkId) });
const MAP = mapOf(NIGHT, LINKS);
const planOf = ({ items = [], known = [], dropped = [], symbol = 'DE' } = {}) => ({
  planId: 'p1', userId: 'u1', choice: { symbol }, known, research: { fields: { peers: { items, dropped } } },
});

describe('R-1: the stock, the kept peers and the known peers, each symbol once; never dropped', () => {
  it('counts each once, the stock first, in the items\' and then the known entries\' order', () => {
    const r = countedSymbolsOf(planOf({
      items: [{ symbol: 'CAT', from: 'research' }, { symbol: 'ETN', from: 'map', linkId: 'L-LIVE', otherLinkIds: [] }, { symbol: 'DE', from: 'research' }],
      known: [{ kind: 'peer', symbol: 'CAT', source: { from: 'form' } }, { kind: 'peer', symbol: 'HON', source: { from: 'form' } }, { kind: 'fact', symbol: 'XOM' }],
      dropped: [{ symbol: 'ZZZ' }],
    }), { peerMap: MAP });
    expect(r).toEqual({
      ok: true, stock: 'DE', left: [],
      counted: [
        { symbol: 'DE', as: 'stock' },
        { symbol: 'CAT', as: 'peer', from: ['research'], linkIds: [], liveLinkIds: [] },
        { symbol: 'ETN', as: 'peer', from: ['map'], linkIds: ['L-LIVE'], liveLinkIds: ['L-LIVE'] },
        { symbol: 'HON', as: 'peer', from: ['research'], linkIds: [], liveLinkIds: [] },
      ],
    });
  });
  it('a research peer always counts, whatever the map says; a map peer the agent also found is a research peer too', () => {
    const r = countedSymbolsOf(planOf({ items: [{ symbol: 'ETN', from: 'map', linkId: 'L-DUE', otherLinkIds: [], research: { findingId: 'f1' } }] }), { peerMap: MAP });
    expect(r.counted[1]).toEqual({ symbol: 'ETN', as: 'peer', from: ['research', 'map'], linkIds: ['L-DUE'], liveLinkIds: [] });
    expect(r.left).toEqual([]);
  });
});

describe('R-2: a map peer counts while one of the plan\'s own link ids for it is on the record and not due', () => {
  it.each([
    ['a live link', { linkId: 'L-LIVE' }, { counted: ['L-LIVE'] }],
    ['a live other link keeps the peer', { linkId: 'L-DUE', otherLinkIds: ['L-LIVE'] }, { counted: ['L-LIVE'] }],
    ['a link that expires tonight still counts tonight', { linkId: 'L-TODAY' }, { counted: ['L-TODAY'] }],
    ['a link past its date: due for re-check', { linkId: 'L-DUE' }, { left: 'link_due' }],
    ['a link with no valid date: due', { linkId: 'L-NOEXP' }, { left: 'link_due' }],
    ['a link no longer on the record: gone', { linkId: 'L-GONE' }, { left: 'link_gone' }],
    ['one gone, one due: due', { linkId: 'L-GONE', otherLinkIds: ['L-DUE'] }, { left: 'link_due' }],
  ])('%s', (_, link, want) => {
    const r = countedSymbolsOf(planOf({ items: [{ symbol: 'ETN', from: 'map', otherLinkIds: [], ...link }] }), { peerMap: MAP });
    const ids = [link.linkId, ...(link.otherLinkIds ?? [])];
    if (want.counted) {
      expect(r.counted.find((c) => c.symbol === 'ETN')).toEqual({ symbol: 'ETN', as: 'peer', from: ['map'], linkIds: ids, liveLinkIds: want.counted });
      expect(r.left).toEqual([]);
    } else {
      expect(r.counted.map((c) => c.symbol)).toEqual(['DE']);
      expect(r.left).toEqual([{ symbol: 'ETN', linkIds: ids, why: want.left }]);
    }
  });
  it('a known map entry\'s link counts the same way; its ids join the item\'s', () => {
    const r = countedSymbolsOf(planOf({
      items: [{ symbol: 'ETN', from: 'map', linkId: 'L-DUE', otherLinkIds: [] }],
      known: [{ kind: 'peer', symbol: 'ETN', source: { from: 'map', linkId: 'L-LIVE' } }, { kind: 'peer', symbol: 'GE', source: { from: 'map', linkId: 'L-GONE' } }],
    }), { peerMap: MAP });
    expect(r.counted.find((c) => c.symbol === 'ETN')).toMatchObject({ linkIds: ['L-DUE', 'L-LIVE'], liveLinkIds: ['L-LIVE'] });
    expect(r.left).toEqual([{ symbol: 'GE', linkIds: ['L-GONE'], why: 'link_gone' }]);
  });
  it('peers added to the map after the plan was made do not count: only the plan\'s own link ids are read', () => {
    const r = countedSymbolsOf(planOf({ items: [] }), { peerMap: MAP });
    expect(r.counted).toEqual([{ symbol: 'DE', as: 'stock' }]);
  });
});

describe('peers_unreadable (R-10\'s not-judged codes)', () => {
  it.each([
    ['no stock', { choice: {} }, 'stock'],
    ['no peers field', { research: { fields: {} } }, 'items'],
    ['items not a list', { research: { fields: { peers: { items: 'CAT' } } } }, 'items'],
    ['known not a list', { known: { CAT: true } }, 'known'],
    ['an item with no symbol', { research: { fields: { peers: { items: [{ from: 'research' }] } } } }, 'item'],
    ['a map item with no link and no research', { research: { fields: { peers: { items: [{ symbol: 'ETN', from: 'map', linkId: null, otherLinkIds: [] }] } } } }, 'map_item_link'],
    ['a known peer with no symbol', { known: [{ kind: 'peer', source: { from: 'form' } }] }, 'known_peer'],
    ['a known map peer with no link', { known: [{ kind: 'peer', symbol: 'ETN', source: { from: 'map' } }] }, 'known_map_link'],
  ])('%s', (_, over, detail) => {
    expect(countedSymbolsOf({ ...planOf(), ...over }, { peerMap: MAP })).toEqual({ ok: false, code: 'peers_unreadable', detail });
  });
  it('a plan saved with no `known` list reads as none', () => {
    const { known, ...plan } = planOf({ items: [{ symbol: 'CAT', from: 'research' }] });
    expect(known).toEqual([]);
    expect(countedSymbolsOf(plan, { peerMap: MAP }).counted.map((c) => c.symbol)).toEqual(['DE', 'CAT']);
  });
});

describe('the peer map is handed in (peerMapOf): never read here, never guessed', () => {
  it('the due ids are peerMapLinksDueOf\'s: L-DUE (expired yesterday) and L-NOEXP (no date); L-TODAY is live through its day', () => {
    expect(MAP).toEqual({ linkIds: ['L-LIVE', 'L-DUE', 'L-TODAY', 'L-NOEXP', 'L-NEW'], dueLinkIds: ['L-DUE', 'L-NOEXP'] });
  });
  it('a map that is not two lists of ids, or a due id not on the record, is no map', () => {
    expect(peerMapOf(undefined)).toBe(null);
    expect(peerMapOf({ linkIds: ['L-1'] })).toBe(null);
    expect(peerMapOf({ linkIds: 'L-1', dueLinkIds: [] })).toBe(null);
    expect(peerMapOf({ linkIds: ['L-1', ''], dueLinkIds: [] })).toBe(null);
    expect(peerMapOf({ linkIds: ['L-1'], dueLinkIds: ['L-2'] })).toBe(null);
    const m = peerMapOf({ linkIds: ['L-1', 'L-2'], dueLinkIds: ['L-2'] });
    expect([...m.record]).toEqual(['L-1', 'L-2']);
    expect([...m.due]).toEqual(['L-2']);
    expect(peerMapOf(m)).toBe(m);
  });
  it('a plan naming any link id and no map is peers_unreadable (`peer_map`), a research peer too (its live links would be a guess); a plan with none needs no map', () => {
    const mapped = planOf({ items: [{ symbol: 'ETN', from: 'map', linkId: 'L-LIVE', otherLinkIds: [] }] });
    expect(countedSymbolsOf(mapped, {})).toEqual({ ok: false, code: 'peers_unreadable', detail: 'peer_map' });
    expect(countedSymbolsOf(mapped, { peerMap: { linkIds: ['L-LIVE'], dueLinkIds: ['L-X'] } })).toEqual({ ok: false, code: 'peers_unreadable', detail: 'peer_map' });
    const known = planOf({ known: [{ kind: 'peer', symbol: 'GE', source: { from: 'map', linkId: 'L-LIVE' } }] });
    expect(countedSymbolsOf(known, {})).toEqual({ ok: false, code: 'peers_unreadable', detail: 'peer_map' });
    const both = planOf({ items: [{ symbol: 'ETN', from: 'map', linkId: 'L-LIVE', otherLinkIds: [], research: { findingId: 'f1' } }] });
    expect(countedSymbolsOf(both, {})).toEqual({ ok: false, code: 'peers_unreadable', detail: 'peer_map' });
    const research = planOf({ items: [{ symbol: 'CAT', from: 'research' }], known: [{ kind: 'peer', symbol: 'HON', source: { from: 'form' } }] });
    expect(countedSymbolsOf(research, {})).toMatchObject({ ok: true, counted: [{ symbol: 'DE' }, { symbol: 'CAT' }, { symbol: 'HON' }] });
  });
});
