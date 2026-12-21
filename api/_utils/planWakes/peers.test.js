// api/_utils/planWakes/peers.test.js
//
// Beta task 3.1, the founder's rulings R-1 and R-2: which symbols count for a plan's earnings wake on a night.

import { describe, it, expect } from 'vitest';
import { countedSymbolsOf } from './peers.js';

const NIGHT = '2026-12-15';
const LINKS = [
  { linkId: 'L-LIVE', expiresOn: '2027-06-30' },
  { linkId: 'L-DUE', expiresOn: '2026-12-14' },
  { linkId: 'L-TODAY', expiresOn: '2026-12-15' },
  { linkId: 'L-NOEXP' },
  { linkId: 'L-NEW', expiresOn: '2027-06-30' }, // on the record, but no plan below names it
];
const planOf = ({ items = [], known = [], dropped = [], symbol = 'DE' } = {}) => ({
  planId: 'p1', userId: 'u1', choice: { symbol }, known, research: { fields: { peers: { items, dropped } } },
});

describe('R-1: the stock, the kept peers and the known peers, each symbol once; never dropped', () => {
  it('counts each once, the stock first, in the items\' and then the known entries\' order', () => {
    const r = countedSymbolsOf(planOf({
      items: [{ symbol: 'CAT', from: 'research' }, { symbol: 'ETN', from: 'map', linkId: 'L-LIVE', otherLinkIds: [] }, { symbol: 'DE', from: 'research' }],
      known: [{ kind: 'peer', symbol: 'CAT', source: { from: 'form' } }, { kind: 'peer', symbol: 'HON', source: { from: 'form' } }, { kind: 'fact', symbol: 'XOM' }],
      dropped: [{ symbol: 'ZZZ' }],
    }), { night: NIGHT, links: LINKS });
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
    const r = countedSymbolsOf(planOf({ items: [{ symbol: 'ETN', from: 'map', linkId: 'L-DUE', otherLinkIds: [], research: { findingId: 'f1' } }] }), { night: NIGHT, links: LINKS });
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
    const r = countedSymbolsOf(planOf({ items: [{ symbol: 'ETN', from: 'map', otherLinkIds: [], ...link }] }), { night: NIGHT, links: LINKS });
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
    }), { night: NIGHT, links: LINKS });
    expect(r.counted.find((c) => c.symbol === 'ETN')).toMatchObject({ linkIds: ['L-DUE', 'L-LIVE'], liveLinkIds: ['L-LIVE'] });
    expect(r.left).toEqual([{ symbol: 'GE', linkIds: ['L-GONE'], why: 'link_gone' }]);
  });
  it('peers added to the map after the plan was made do not count: only the plan\'s own link ids are read', () => {
    const r = countedSymbolsOf(planOf({ items: [] }), { night: NIGHT, links: LINKS });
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
    expect(countedSymbolsOf({ ...planOf(), ...over }, { night: NIGHT, links: LINKS })).toEqual({ ok: false, code: 'peers_unreadable', detail });
  });
  it('a plan saved with no `known` list reads as none', () => {
    const { known, ...plan } = planOf({ items: [{ symbol: 'CAT', from: 'research' }] });
    expect(known).toEqual([]);
    expect(countedSymbolsOf(plan, { night: NIGHT, links: LINKS }).counted.map((c) => c.symbol)).toEqual(['DE', 'CAT']);
  });
});
