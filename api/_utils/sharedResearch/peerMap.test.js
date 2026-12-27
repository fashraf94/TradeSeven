// api/_utils/sharedResearch/peerMap.test.js
//
// The peer map — THE READER (beta task 1.4, build prompt §3.2, §3.4; beta task 1.7, §3.2, §3.4): the peers of this
// stock, on this session's list, today, each with its own evidence from its file; an expired link returned and marked,
// never hidden; a peer off the session's list returned apart, with the reason; a quote shown only under its own file's
// word (never one file's word for the other's); no company twice, the other links' ids kept; a customer link from the
// seller's side for a channel; its sentence written with the names the form shows (the founder's answer 5b), the stored
// one byte for byte when there are none. And who reads the map: the form's route, inside its form action, after the
// model's turn; and, by the founder's ruling of 21 Dec 2026, the nightly job of "what wakes research", which reads link
// ids and the ids of the links due, and nothing else.

import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import { describe, it, expect } from 'vitest';
import { peerMapPeersOf, peerMapSymbolsOf, peerMapLinksDueOf, peerMapLinkIdsOf, OFF_LIST_REASON } from './peerMap.js';
import { PEER_MAP_LINKS, PEER_MAP_META } from './peerMapData.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { companyOf, displayNameOf, isCalendarDay, PEER_OFF_LIST } from './form.js';
import { customerSentenceOf } from './mapLinkWords.js';
import { SOURCES, ALIASES } from '../../../scripts/peer-map/build-peer-map.mjs';
import { importSpecifiersOf, opaqueImportsOf, resolveImport, stripComments } from '../filmRoom/__fixtures__/jsSource.js';

const TODAY = '2026-12-12';
const game = (symbol, today = TODAY) => peerMapPeersOf(symbol, { universe: gameUniverse, todayEt: today });
const research = (symbol, today = TODAY) => peerMapPeersOf(symbol, { universe: RESEARCH_SESSION_UNIVERSE, todayEt: today });
const link = (id) => PEER_MAP_LINKS.find((l) => l.linkId === id);
/** The calendar day `n` days from `day` (YYYY-MM-DD), counted in UTC so no clock or zone moves it. */
const dayPlus = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const CEG_MSFT = 'ai-data-center-electricity/CEG/power-crane-ppa';
const GLW_META = 'networking/GLW/glw-meta-supply-agreement';
const GIS_WMT = 'retail/GIS/retail-gis-wmt';
const MKC_WMT = 'retail/MKC/retail-mkc-wmt';
const GIS_WMT_KB = 'GIS/major_customer/walmart/FY2026';
const PG_WMT = 'PG/major_customer/walmart-inc/FY2026';
const CRWV_MSFT = 'CRWV/major_customer/microsoft/FY2025';
/** A peer as the reader shows it, from its link and the side chosen (no session names: a customer link's stored sentence). */
const peerOf = (id, peer, relation, { today = TODAY, universe = gameUniverse, otherLinkIds = [] } = {}) => {
  const l = link(id);
  return {
    symbol: peer, name: companyOf({ symbol: peer }, { universe }).name ?? displayNameOf(peer), relation, source: l.source, linkId: id, otherLinkIds, link: l.link,
    figure: l.figure ?? null, quote: l.named.quote, url: l.named.url, publishedDate: l.named.publishedDate, passage: l.named.passage, namedAs: l.named.namedAs,
    expiresOn: l.expiresOn, dueForRecheck: today > l.expiresOn,
  };
};

describe('the peers of a stock, on the session\'s list, today', () => {
  it('Constellation Energy: Microsoft, its customer, with the link sentence, the exact quote, its source and its date', () => {
    expect(game('CEG')).toEqual({ peers: [peerOf(CEG_MSFT, 'MSFT', 'customer')], offList: [] });
    const [p] = game('CEG').peers;
    expect(p).toMatchObject({ name: 'Microsoft Corporation', publishedDate: '2024-09-20', passage: 'source_passage', dueForRecheck: false, source: 'connections', figure: null });
    expect(p.quote).toContain('Microsoft');
    expect(p.url).toMatch(/^https:\/\/www\.constellationenergy\.com\//);
  });
  it('Microsoft: Constellation Energy and CoreWeave, its suppliers (the relation from each side), from both files', () => {
    expect(game('MSFT')).toEqual({ peers: [peerOf(CEG_MSFT, 'CEG', 'supplier'), peerOf(CRWV_MSFT, 'CRWV', 'supplier')], offList: [] });
  });
  it('Walmart on the game list: General Mills and Procter & Gamble; McCormick is returned apart, off the list, with the reason', () => {
    expect(game('WMT')).toEqual({
      peers: [peerOf(GIS_WMT, 'GIS', 'supplier', { otherLinkIds: [GIS_WMT_KB] }), peerOf(PG_WMT, 'PG', 'supplier')],
      offList: [{ ...peerOf(MKC_WMT, 'MKC', 'supplier'), name: displayNameOf('MKC'), reason: OFF_LIST_REASON }],
    });
    expect(game('WMT').offList[0]).toMatchObject({ namedAs: 'Wal-Mart Stores, Inc.', reason: 'It is not on this session\'s stock list.' });
  });
  it('Walmart on the research list: its three suppliers, in the order each first appears in the record', () => {
    const r = research('WMT');
    expect(r.offList).toEqual([]);
    expect(r.peers.map((p) => [p.symbol, p.relation, p.source])).toEqual([['GIS', 'supplier', 'connections'], ['MKC', 'supplier', 'connections'], ['PG', 'supplier', 'kb-major-customers']]);
    expect(r.peers[1]).toEqual(peerOf(MKC_WMT, 'MKC', 'supplier', { universe: RESEARCH_SESSION_UNIVERSE }));
  });
  it('Meta: Corning is off the game list and on the research list', () => {
    expect(game('META').peers).toEqual([]);
    expect(game('META').offList.map((p) => [p.symbol, p.relation, p.reason])).toEqual([['GLW', 'supplier', OFF_LIST_REASON]]);
    expect(research('META')).toEqual({ peers: [peerOf(GLW_META, 'GLW', 'supplier', { universe: RESEARCH_SESSION_UNIVERSE })], offList: [] });
    expect(research('GLW')).toEqual({ peers: [peerOf(GLW_META, 'META', 'customer', { universe: RESEARCH_SESSION_UNIVERSE })], offList: [] });
  });
  it.each(['NVDA', 'AVGO', 'HPE'])('%s: no peer (an operator, a context partner and two suppliers decide no relation)', (s) => {
    expect(research(s)).toEqual({ peers: [], offList: [] });
  });
  it.each(['DE', 'ZZZZ', '', null])('%j: a stock the map does not hold has none', (s) => {
    expect(game(s)).toEqual({ peers: [], offList: [] });
  });
  it('the names go through the form\'s helpers on the session\'s list', () => {
    const names = { MSFT: 'Microsoft (as the store names it)' };
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, names }).peers[0].name).toBe(companyOf({ symbol: 'MSFT' }, { universe: gameUniverse, names }).name);
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, names }).peers[0].name).toBe('Microsoft (as the store names it)');
  });
  it('the session\'s list and today are required: no silent default', () => {
    expect(() => peerMapPeersOf('CEG', { todayEt: TODAY })).toThrow('needs the session\'s universe');
    expect(() => peerMapPeersOf('CEG')).toThrow('needs the session\'s universe');
    expect(() => peerMapPeersOf('CEG', { universe: gameUniverse })).toThrow('needs today');
    expect(() => peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: '12/12/2026' })).toThrow('needs today');
    // a day that is not on the calendar is not today (form.js isCalendarDay, called, not copied)
    expect(() => peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: '2026-13-45' })).toThrow('needs today');
    expect(() => peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: '2027-02-30' })).toThrow('needs today');
  });
});

describe('an expired link: returned and marked, never hidden', () => {
  it('on its expires_on day it is not yet due; the day after, it is due for a re-check and still returned', () => {
    // the day is the record's, so a newer connections file moves it with no edit here
    const day = link(CEG_MSFT).expiresOn;
    expect(isCalendarDay(day)).toBe(true);
    expect(game('CEG', dayPlus(day, -1)).peers[0].dueForRecheck).toBe(false);
    expect(game('CEG', day).peers[0].dueForRecheck).toBe(false);
    expect(game('CEG', dayPlus(day, 1)).peers).toEqual([peerOf(CEG_MSFT, 'MSFT', 'customer', { today: dayPlus(day, 1) })]);
    expect(game('CEG', dayPlus(day, 1)).peers[0].dueForRecheck).toBe(true);
    expect(game('CEG', '2030-06-01').peers.map((p) => p.symbol)).toEqual(['MSFT']);
  });
  it('an off-list peer is marked the same way', () => {
    expect(game('WMT', '2027-02-23').offList[0]).toMatchObject({ symbol: 'MKC', dueForRecheck: true });
    expect(game('WMT', '2027-02-22').offList[0]).toMatchObject({ symbol: 'MKC', dueForRecheck: false });
  });
  it('a customer link is marked the same way: Crown Castle\'s carriers, due the day after 23 Mar 2027', () => {
    expect(game('CCI', '2027-03-23').peers.map((p) => p.dueForRecheck)).toEqual([false, false, false]);
    expect(game('CCI', '2027-03-24').peers.map((p) => [p.symbol, p.dueForRecheck])).toEqual([['TMUS', true], ['T', true], ['VZ', true]]);
  });
  it('a link with no valid expires_on is always due', () => {
    const links = [{ ...link(CEG_MSFT), expiresOn: null }];
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links }).peers[0].dueForRecheck).toBe(true);
  });
});

describe('a quote is shown only under its own file\'s word (rule 6)', () => {
  it.each(['exact_quote_as_labeled_in_edition', 'paraphrase', 'exact', null, undefined])('a connections link stored with %j: not returned', (quoteStatus) => {
    const links = [{ ...link(CEG_MSFT), named: { ...link(CEG_MSFT).named, quoteStatus } }];
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links })).toEqual({ peers: [], offList: [] });
    expect(peerMapPeersOf('MSFT', { universe: gameUniverse, todayEt: TODAY, links })).toEqual({ peers: [], offList: [] });
  });
  it.each(['exact_quote_verified', 'exact_ws', 'no_clause_found', null])('a customer link stored with %j: not returned', (quoteStatus) => {
    const links = [{ ...link(PG_WMT), named: { ...link(PG_WMT).named, quoteStatus } }];
    expect(peerMapPeersOf('PG', { universe: gameUniverse, todayEt: TODAY, links })).toEqual({ peers: [], offList: [] });
    expect(peerMapPeersOf('WMT', { universe: gameUniverse, todayEt: TODAY, links })).toEqual({ peers: [], offList: [] });
    expect(peerMapSymbolsOf('WMT', { links })).toEqual([]);
  });
  it('a link of a source the record does not list, or of no source, is never returned', () => {
    for (const source of ['kb-major-customers-2', undefined, null, 'toString']) {
      const links = [{ ...link(PG_WMT), source }, { ...link(CEG_MSFT), source }];
      expect(peerMapPeersOf('WMT', { universe: gameUniverse, todayEt: TODAY, links }).peers).toEqual([]);
      expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links }).peers).toEqual([]);
    }
  });
  it('the word is the source\'s kind\'s, read from the record\'s list of sources: listed as the other kind, a link is not returned', () => {
    const swapped = PEER_MAP_META.sources.map((s) => ({ ...s, reader: s.reader === 'connections' ? 'fantasytrades.market-links/0.1' : 'connections' }));
    expect(peerMapPeersOf('WMT', { universe: RESEARCH_SESSION_UNIVERSE, todayEt: TODAY, sources: swapped }).peers).toEqual([]);
    expect(peerMapPeersOf('WMT', { universe: RESEARCH_SESSION_UNIVERSE, todayEt: TODAY, sources: [PEER_MAP_META.sources[0]] }).peers.map((p) => p.symbol)).toEqual(['GIS', 'MKC']);
    expect(peerMapPeersOf('WMT', { universe: RESEARCH_SESSION_UNIVERSE, todayEt: TODAY, sources: [{ ...PEER_MAP_META.sources[1], reader: 'toString' }] }).peers).toEqual([]);
  });
  it('a link that is not a pair, or whose relation is none or not a form relation, is not a peer', () => {
    for (const over of [{ pair: false }, { whenChosen: null }, { whenChosen: { CEG: null, MSFT: null } }, { whenChosen: { CEG: 'partner', MSFT: 'supplier' } }, { named: null }]) {
      expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links: [{ ...link(CEG_MSFT), ...over }] }).peers).toEqual([]);
    }
  });
});

describe('no company twice', () => {
  const base = link(CEG_MSFT);
  const second = (over) => ({ ...base, linkId: 'second', ...over, named: { ...base.named, ...over.named } });
  it('two links for one peer: the one whose quote is its own source_passage wins over an evidence passage; the other\'s id is kept', () => {
    const evidence = second({ named: { passage: 'ev-1', publishedDate: '2026-12-01' } });
    for (const links of [[base, evidence], [evidence, base]]) {
      const r = peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links });
      expect(r.peers.map((p) => [p.linkId, p.otherLinkIds])).toEqual([[CEG_MSFT, ['second']]]);
    }
  });
  it('both source passages: the later public date wins; on the same date, the earlier in the record', () => {
    const later = second({ named: { publishedDate: '2026-06-01' } });
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links: [base, later] }).peers.map((p) => [p.linkId, p.otherLinkIds])).toEqual([['second', [CEG_MSFT]]]);
    const same = second({ named: { publishedDate: base.named.publishedDate } });
    expect(peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, links: [base, same] }).peers.map((p) => p.linkId)).toEqual([CEG_MSFT]);
  });
});

describe('General Mills and Walmart, in both files: the hand-checked link shown, both ids kept (the founder\'s ruling (a))', () => {
  it('the two links tie on both keys: their own passage, the same public date', () => {
    expect([link(GIS_WMT).named.passage, link(GIS_WMT_KB).named.passage]).toEqual(['source_passage', 'source_passage']);
    expect(link(GIS_WMT).named.publishedDate).toBe(link(GIS_WMT_KB).named.publishedDate);
  });
  it('from either side, on either list: the connections file\'s link, with the customer file\'s id beside it', () => {
    for (const r of [game('WMT'), research('WMT')]) {
      expect(r.peers.find((p) => p.symbol === 'GIS')).toMatchObject({ linkId: GIS_WMT, otherLinkIds: [GIS_WMT_KB], source: 'connections', figure: null, link: link(GIS_WMT).link });
    }
    expect(research('GIS').peers).toEqual([peerOf(GIS_WMT, 'WMT', 'customer', { universe: RESEARCH_SESSION_UNIVERSE, otherLinkIds: [GIS_WMT_KB] })]);
  });
  it('the tie goes to the earlier in the record — the connections file comes first in the build\'s list; reversed, the other link would show', () => {
    expect(PEER_MAP_META.sources.map((s) => s.id)).toEqual(['connections', 'kb-major-customers']);
    expect(PEER_MAP_LINKS.findIndex((l) => l.linkId === GIS_WMT)).toBeLessThan(PEER_MAP_LINKS.findIndex((l) => l.linkId === GIS_WMT_KB));
    const reversed = [...PEER_MAP_LINKS].reverse();
    expect(peerMapPeersOf('GIS', { universe: gameUniverse, todayEt: TODAY, links: reversed }).peers.map((p) => [p.linkId, p.otherLinkIds])).toEqual([[GIS_WMT_KB, [GIS_WMT]]]);
  });
});

describe('the customer links: the relation from each side, the seller\'s side only for a channel', () => {
  // the fourteen pairs and the six channels, written out, never read from the record: a link that stops being a pair
  // fails its row instead of losing it, and a channel the record stops marking fails too (task 1.7 review, KE-10)
  const CHANNELS = [
    'TTWO/major_customer/apple/FY2026', 'TTWO/major_customer/sony/FY2026', 'TTWO/major_customer/google/FY2026', 'TTWO/major_customer/microsoft/FY2026',
    'VRTX/major_customer/mckesson-corporation/FY2025', 'VRTX/major_customer/accredo-health-group-inc/FY2025',
  ];
  const PAIR_IDS = [
    'QCOM/major_customer/apple/FY2026', 'CRWV/major_customer/microsoft/FY2025', ...CHANNELS, 'GIS/major_customer/walmart/FY2026', 'PG/major_customer/walmart-inc/FY2026',
    'UPS/major_customer/amazon-com-inc/FY2025', 'CCI/major_customer/t-mobile/FY2025', 'CCI/major_customer/at-t/FY2025', 'CCI/major_customer/verizon-wireless/FY2025',
  ];
  it.each(PAIR_IDS.map((id) => [id]))('%s: the seller shows the customer; the customer shows the seller only when the row is not a channel', (id) => {
    const l = link(id);
    expect(l).toMatchObject({ source: 'kb-major-customers', pair: true });
    const seller = l.company.ticker;
    const customer = l.other.ticker;
    const fromSeller = research(seller);
    expect([...fromSeller.peers, ...fromSeller.offList].filter((p) => p.symbol === customer).map((p) => [p.relation, p.linkId === id || p.otherLinkIds.includes(id)])).toEqual([['customer', true]]);
    const fromCustomer = research(customer);
    const shown = [...fromCustomer.peers, ...fromCustomer.offList].filter((p) => p.symbol === seller);
    expect(shown.map((p) => p.relation)).toEqual(CHANNELS.includes(id) ? [] : ['supplier']);
  });
  it('the list written out is the record\'s, every pair of the customer-links file', () => {
    expect(PEER_MAP_LINKS.filter((l) => l.source === 'kb-major-customers' && l.pair).map((l) => l.linkId).sort()).toEqual([...PAIR_IDS].sort());
  });
  it('Take-Two on the game list: Apple, Google and Microsoft; Sony returned apart, off the list; on the research list all four', () => {
    expect(game('TTWO').peers.map((p) => [p.symbol, p.relation])).toEqual([['AAPL', 'customer'], ['GOOGL', 'customer'], ['MSFT', 'customer']]);
    expect(game('TTWO').offList.map((p) => [p.symbol, p.reason])).toEqual([['SONY', OFF_LIST_REASON]]);
    expect(research('TTWO').peers.map((p) => p.symbol)).toEqual(['AAPL', 'SONY', 'GOOGL', 'MSFT']);
  });
  it('a channel never shows its seller: Apple shows Qualcomm and not Take-Two; Sony, Google, McKesson and Cigna show no one', () => {
    expect(research('AAPL').peers.map((p) => p.symbol)).toEqual(['QCOM']);
    for (const s of ['SONY', 'GOOGL', 'MCK', 'CI']) expect(research(s)).toEqual({ peers: [], offList: [] });
    expect(research('MSFT').peers.map((p) => p.symbol)).toEqual(['CEG', 'CRWV']);
  });
  it('a customer link carries its source and its figure, as the record keeps them', () => {
    const [vz] = game('CCI').peers.filter((p) => p.symbol === 'VZ');
    expect(vz).toMatchObject({ source: 'kb-major-customers', linkId: 'CCI/major_customer/verizon-wireless/FY2025', namedAs: 'Verizon Wireless', figure: link('CCI/major_customer/verizon-wireless/FY2025').figure, passage: 'source_passage' });
    expect(vz.figure).toMatchObject({ value: 22, qualifier: 'exact', base: 'total_revenue' });
  });
});

describe('the sentence: one function, the names the form shows (the founder\'s answer 5b)', () => {
  const PAIRS = PEER_MAP_LINKS.filter((l) => l.source === 'kb-major-customers' && l.pair);
  it('with no session names, every customer link\'s sentence is the record\'s, byte for byte, from each side that shows it, on either list', () => {
    let compared = 0;
    for (const l of PAIRS) {
      for (const chosen of [l.company.ticker, l.other.ticker]) {
        for (const r of [game(chosen), research(chosen)]) {
          for (const p of [...r.peers, ...r.offList].filter((x) => x.linkId === l.linkId)) {
            expect(p.link).toBe(l.link);
            compared += 1;
          }
        }
      }
    }
    // 13 links shown from the seller's side and 7 from the customer's, on two lists each: General Mills' customer link
    // stands behind the hand-checked one, so it is shown from neither side
    expect(compared).toBe((13 + 7) * 2);
  });
  it('with the session\'s names, the sentence names both companies as the form does; the seller stays its subject from either side', () => {
    const names = { CCI: 'Crown Castle Inc. (stored)', VZ: 'Verizon (stored)', WMT: 'Walmart (stored)', PG: 'P&G (stored)' };
    const vz = peerMapPeersOf('CCI', { universe: gameUniverse, todayEt: TODAY, names }).peers.find((p) => p.symbol === 'VZ');
    expect(vz.name).toBe('Verizon (stored)');
    expect(vz.link).toBe('Crown Castle Inc. (stored) got 22% of its total revenue from Verizon (stored) (named in the filing as Verizon Wireless) in 2025.');
    const pg = peerMapPeersOf('WMT', { universe: gameUniverse, todayEt: TODAY, names }).peers.find((p) => p.symbol === 'PG');
    expect(pg.name).toBe('P&G (stored)');
    expect(pg.link).toBe('P&G (stored) got about 16% of its total revenue from Walmart (stored) in fiscal year 2026.');
    // the same function the build wrote the record's sentence with
    expect(pg.link).toBe(customerSentenceOf(link(PG_WMT), { seller: 'P&G (stored)', customer: 'Walmart (stored)' }));
  });
  it('an off-list peer\'s sentence names it by the same name it is returned with', () => {
    const names = { MCK: 'McKesson (stored)' };
    const [mck] = peerMapPeersOf('VRTX', { universe: gameUniverse, todayEt: TODAY, names }).offList;
    expect(mck).toMatchObject({ symbol: 'MCK', name: 'McKesson (stored)' });
    expect(mck.link).toBe(`${displayNameOf('VRTX')} got 22% of its product revenue from McKesson (stored) in 2025.`);
  });
  it('a connections link shows its file\'s own sentence, whatever the session\'s names', () => {
    const names = { CEG: 'Constellation (stored)', MSFT: 'Microsoft (stored)' };
    const [p] = peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: TODAY, names }).peers;
    expect(p.name).toBe('Microsoft (stored)');
    expect(p.link).toBe(link(CEG_MSFT).link);
  });
});

describe('every link due for re-check today, of any kind (section 3.1: rows past their date are marked)', () => {
  const ids = (todayEt) => peerMapLinksDueOf(todayEt).map((l) => l.linkId);
  it('on 12 Dec 2026: the two past their date, none of them a pair, all from the connections file', () => {
    const due = peerMapLinksDueOf('2026-12-12');
    expect(due.map((l) => [l.expiresOn, l.pair, l.source])).toEqual(due.map((l) => [l.expiresOn, false, 'connections']));
    expect(due.map((l) => l.expiresOn).sort()).toEqual(['2026-03-14', '2026-03-14']);
    expect(ids('2026-12-13')).toEqual(ids('2026-12-12'));
  });
  it('strictly after the day: on the day a link expires (Constellation Energy to Microsoft\'s, read from the record) the links expiring that day are not yet due; the day after they are', () => {
    const day = link(CEG_MSFT).expiresOn;
    const onDay = ids(day);
    const after = ids(dayPlus(day, 1));
    const expiring = PEER_MAP_LINKS.filter((l) => l.expiresOn === day).map((l) => l.linkId);
    expect(expiring).toContain(CEG_MSFT);
    expect(after.filter((id) => !onDay.includes(id))).toEqual(expiring);
  });
  it('on 9 Jan 2027: the two and the two that expire on 8 Jan, no pair among them; the same rule as a peer\'s mark', () => {
    const due = peerMapLinksDueOf('2027-01-09');
    expect(due).toHaveLength(4);
    expect(due.filter((l) => l.expiresOn === '2027-01-08')).toHaveLength(2);
    expect(due.filter((l) => l.twoEnded)).toHaveLength(0);
    expect(due.map((l) => l.linkId)).not.toContain(CEG_MSFT);
    expect(game('CEG', '2027-01-09').peers[0].dueForRecheck).toBe(false);
    // the day after the Constellation Energy to Microsoft link's own date (read from the record): listed, and its peer marked
    const day = link(CEG_MSFT).expiresOn;
    expect(peerMapLinksDueOf(dayPlus(day, 1)).map((l) => l.linkId)).toContain(CEG_MSFT);
    expect(game('CEG', dayPlus(day, 1)).peers[0].dueForRecheck).toBe(true);
    expect(ids(day)).not.toContain(CEG_MSFT);
  });
  it('expiring before 16 Jan 2027: the same four, none from the customer-links file, whose first link expires on 18 Jan', () => {
    expect(ids('2027-01-16')).toEqual(ids('2027-01-09'));
    expect(PEER_MAP_LINKS.filter((l) => l.source === 'kb-major-customers').map((l) => l.expiresOn).sort()[0]).toBe('2027-01-18');
    expect(peerMapLinksDueOf('2027-01-19').filter((l) => l.source === 'kb-major-customers').map((l) => [l.linkId, l.pair])).toEqual([['AVGO/major_customer/one-semiconductor-solutions-cust/FY2025', false]]);
  });
  it('a link with no valid date is due; a day off the calendar is refused', () => {
    const links = [{ ...link(CEG_MSFT), expiresOn: null }, link(GIS_WMT)];
    expect(peerMapLinksDueOf('2026-12-12', { links }).map((l) => l.linkId)).toEqual([CEG_MSFT]);
    expect(() => peerMapLinksDueOf('2026-13-45')).toThrow('needs today');
  });
});

describe('the map peers\' symbols, for the caller\'s name read', () => {
  it.each([['CEG'], ['MSFT'], ['WMT'], ['META'], ['GLW'], ['GIS'], ['NVDA'], ['AVGO'], ['HPE'], ['DE'], ['TTWO'], ['CCI'], ['VRTX'], ['AAPL'], ['SONY']])('%s: every peer the reader gives, on either list, on or off it, and nothing else', (symbol) => {
    const all = (r) => [...r.peers, ...r.offList].map((p) => p.symbol).sort();
    expect([...peerMapSymbolsOf(symbol)].sort()).toEqual(all(research(symbol)));
    expect([...peerMapSymbolsOf(symbol)].sort()).toEqual(all(game(symbol)));
  });
  it('the ones the files give: Constellation → Microsoft; Walmart → General Mills, McCormick, P&G; Take-Two → four; Nvidia → none', () => {
    expect(peerMapSymbolsOf('CEG')).toEqual(['MSFT']);
    expect(peerMapSymbolsOf('WMT')).toEqual(['GIS', 'MKC', 'PG']);
    expect(peerMapSymbolsOf('META')).toEqual(['GLW']);
    expect(peerMapSymbolsOf('TTWO')).toEqual(['AAPL', 'SONY', 'GOOGL', 'MSFT']);
    expect(peerMapSymbolsOf('NVDA')).toEqual([]);
    expect(peerMapSymbolsOf(undefined)).toEqual([]);
  });
  it('the off-list reason is the form\'s own words, one constant', () => {
    expect(OFF_LIST_REASON).toBe(PEER_OFF_LIST);
  });
});

// ── who reads the map ───────────────────────────────────────────────────────

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
/** Folders at the repo's root that hold no source, and its dot folders; below the root only node_modules is left out. */
const SKIP_AT_ROOT = new Set(['node_modules', 'dist', 'coverage', 'output', 'build']);
const CODE_FILE = /\.(?:[cm]?[jt]sx?)$/;
function walk(rel, out, root = ROOT) {
  for (const ent of readdirSync(path.join(root, rel), { withFileTypes: true })) {
    if (ent.name === 'node_modules' || (!rel && (ent.name.startsWith('.') || SKIP_AT_ROOT.has(ent.name)))) continue;
    const child = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.isDirectory()) walk(child, out, root);
    else if (CODE_FILE.test(ent.name)) out.push(child);
  }
  return out;
}
const isTest = (f) => /\.test\.(?:[cm]?[jt]sx?)$/.test(f);
/** A module specifier: any import, re-export, dynamic import or require, in any quote mark. */
const SPECIFIER = String.raw`(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)['"\x60][^'"\x60]*`;
const END = String.raw`['"\x60]`;
/** A query or a fragment after a module's name (a bundler's ?raw, ?url and the like; Node loads `./x.mjs#y` too). */
const QUERY = String.raw`(?:[?#][^'"\x60]*)?`;
/** The reader, any case, with or without its extension or a query. */
const NAMES_READER = new RegExp(`${SPECIFIER}/peermap(?:\\.m?js)?${QUERY}${END}`, 'i');
/** The file names of every file the build reads, as an alternation: taken from its own list, so a file swapped in under
 * another name is guarded with no edit here (task 1.7 review, KC-3). */
const pinnedNamesOf = (files) => files.map((f) => path.posix.basename(f).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
const PINNED = pinnedNamesOf([...SOURCES.map((s) => s.file), ALIASES.file]);
/**
 * The three patterns that hold the source files' names, built from one list of pinned names, so a row can build them
 * from another list and see that the names it pins are what each pattern catches (task 1.7 review, KE2-1):
 *   record      the record: the generated module, a file it is built from (either source, the alias file, by the
 *               families' names and by the pinned names), the build script, or anything in the build's folder;
 *   sourceFile  a file that names a file the record is built from at all (either source, the alias file), imported or
 *               read from disk;
 *   might       every file that could name the map, kept for the checks below; the rest are read and set aside.
 */
function namesOf(pinned) {
  return {
    record: new RegExp(`${SPECIFIER}(?:/peermapdata(?:\\.m?js)?|/build-peer-map(?:\\.m?js)?|connections_rev[^'"\\x60]*\\.json|major_customers[^'"\\x60]*\\.json|aliases_approved[^'"\\x60]*\\.csv|${pinned}|peer-map/[^'"\\x60]*)${QUERY}${END}`, 'i'),
    sourceFile: new RegExp(`connections_rev[\\w.-]*\\.json|major_customers[\\w.-]*\\.json|aliases_approved[\\w.-]*\\.csv|${pinned}`, 'i'),
    might: new RegExp(`peermap|peer-map|connections_rev|major_customers|aliases_approved|${pinned}`, 'i'),
  };
}
const { record: NAMES_RECORD, sourceFile: NAMES_SOURCE_FILE, might: MIGHT_NAME_THE_MAP } = namesOf(PINNED);
/** A file that names the record itself at all, imported or read from disk (task 1.7 review KC-2, kept apart from the
 * source files' row so that the reader, which imports the record, may still never name a source file: RC-1). */
const NAMES_RECORD_FILE = /peermapdata/i;
const importersIn = (files, names) => files.filter((f) => names.test(f.text)).map((f) => f.path).sort();

describe('who reads the map: the scanner catches every way of importing it (planted)', () => {
  it.each([
    ['an import of the reader', "import { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js';", NAMES_READER],
    ['a dynamic import with no extension', "const m = await import('./peerMap');", NAMES_READER],
    ['a dynamic import in backticks', 'const m = await import(`./_utils/sharedResearch/peerMap.js`);', NAMES_READER],
    ['a re-export', "export { peerMapPeersOf } from './peerMap.js';", NAMES_READER],
    ['a case variant', "import x from '../PeerMap.js';", NAMES_READER],
    ['a require', "const m = require('./sharedResearch/peerMap');", NAMES_READER],
    ['an import of the reader with a query', "import text from './peerMap.js?raw';", NAMES_READER],
    ['an import of the record with a query', "import text from './peerMapData.js?raw';", NAMES_RECORD],
    ['an import of the record', "import { PEER_MAP_LINKS } from './peerMapData.js';", NAMES_RECORD],
    ['a side-effect import of the record', "import '../sharedResearch/peerMapData';", NAMES_RECORD],
    ['an import of the connections file', "import links from '../../scripts/peer-map/connections_rev1.1_DEC10_2026.json' with { type: 'json' };", NAMES_RECORD],
    ['an import of the build script', "import { peerMapOf } from '../../scripts/peer-map/build-peer-map.mjs';", NAMES_RECORD],
    ['an import of the customer-links file, copied out of the build\'s folder', "import rows from '../data/major_customers_203_audited_rev1.0.json' with { type: 'json' };", NAMES_RECORD],
    ['an import of the alias file, copied out of the build\'s folder', "import aliases from './aliases_approved_2027-01-05.csv?raw';", NAMES_RECORD],
    ['an import of the build script from beside it', "import { readSources } from './build-peer-map.mjs';", NAMES_RECORD],
  ])('%s', (_, text, names) => {
    expect(importersIn([{ path: 'api/x.js', text }], names)).toEqual(['api/x.js']);
    expect(MIGHT_NAME_THE_MAP.test(text)).toBe(true);
  });
  it.each([
    ["readFileSync('scripts/peer-map/connections_rev1.2_JAN05_2027.json')"],
    ["readFileSync(path.join(dir, 'major_customers_203_audited_rev1.0.json'))"],
    ["fs.readFile('aliases_approved_2027-01-05.csv')"],
    [`readFileSync('${path.posix.basename(SOURCES[1].file)}')`],
  ])('a file that reads a source from disk is caught by name: %s', (text) => {
    expect(importersIn([{ path: 'api/x.js', text }], NAMES_SOURCE_FILE)).toEqual(['api/x.js']);
    expect(MIGHT_NAME_THE_MAP.test(text)).toBe(true);
  });
  it.each([
    ["readFileSync(new URL('./_utils/sharedResearch/peerMapData.js', import.meta.url), 'utf8')"],
    ["const text = await fs.readFile(path.join(dir, 'PeerMapData.js'), 'utf8');"],
  ])('a file that reads the record from disk is caught by name: %s', (text) => {
    expect(importersIn([{ path: 'api/x.js', text }], NAMES_RECORD_FILE)).toEqual(['api/x.js']);
    expect(MIGHT_NAME_THE_MAP.test(text)).toBe(true);
  });
  it('the record\'s name is not a source file\'s: the reader, which names the record, is still held to the source files\' row', () => {
    expect(NAMES_SOURCE_FILE.test("import { PEER_MAP_LINKS } from './peerMapData.js';")).toBe(false);
    expect(NAMES_SOURCE_FILE.test("import rows from '../../scripts/peer-map/major_customers_25_audited_rev1.1.json' with { type: 'json' };")).toBe(true);
  });
  it.each([
    ['the build script with a fragment', "import { readSources } from './build-peer-map.mjs#again';", NAMES_RECORD],
    ['the record with a fragment', "import { PEER_MAP_LINKS } from './peerMapData.js#x';", NAMES_RECORD],
    ['the reader with a fragment', "import { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js#x';", NAMES_READER],
  ])('a module name with a fragment after it is still the module (Node loads it): %s', (_, text, names) => {
    expect(importersIn([{ path: 'api/x.js', text }], names)).toEqual(['api/x.js']);
  });
  it('the walk leaves out only the root\'s build and dot folders and node_modules: a folder named build, output, dist or coverage, or a dot folder, below the root is read (a planted tree)', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'peermap-walk-'));
    try {
      for (const f of ['dist/a.js', 'build/b.js', 'node_modules/x/c.js', '.git/d.js', 'api/_utils/build/e.js', 'api/output/f.js', 'src/dist/g.jsx', 'src/coverage/h.ts', 'api/node_modules/i.js', 'api/j.json', 'api/.x/k.js']) {
        mkdirSync(path.dirname(path.join(root, f)), { recursive: true });
        writeFileSync(path.join(root, f), 'export {};');
      }
      expect(walk('', [], root).sort()).toEqual(['api/.x/k.js', 'api/_utils/build/e.js', 'api/output/f.js', 'src/coverage/h.ts', 'src/dist/g.jsx']);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
  it('a file swapped in under a name of another family is guarded by the name the build pins, in all three patterns (review KE2-1)', () => {
    const files = ['scripts/peer-map/market_links_203_rev1.0.json', 'scripts/peer-map/approved_names_2027.csv'];
    const swapped = namesOf(pinnedNamesOf(files));
    const unpinned = namesOf(pinnedNamesOf(['scripts/peer-map/never_a_file.json']));
    const imports = ["import rows from '../data/kb/market_links_203_rev1.0.json' with { type: 'json' };", "import names from '../approved_names_2027.csv?raw';"];
    const reads = ["readFileSync('data/kb/market_links_203_rev1.0.json')", "fs.readFile(path.join(dir, 'approved_names_2027.csv'))"];
    for (const text of imports) {
      expect([text, swapped.record.test(text), swapped.might.test(text)]).toEqual([text, true, true]);
      // the control: the same patterns without the swapped names catch neither, so the pinned names are what catch them
      expect([text, unpinned.record.test(text), unpinned.might.test(text)]).toEqual([text, false, false]);
    }
    for (const text of reads) {
      expect([text, swapped.sourceFile.test(text), swapped.might.test(text)]).toEqual([text, true, true]);
      expect([text, unpinned.sourceFile.test(text), unpinned.might.test(text)]).toEqual([text, false, false]);
    }
    expect(swapped.sourceFile.test("readFileSync('market_links_203_rev1x0.json')")).toBe(false);
  });
  it('the pinned names are exactly the build\'s files, each whole, and the census\'s patterns are built from them', () => {
    const names = [...SOURCES.map((s) => s.file), ALIASES.file].map((f) => path.posix.basename(f));
    expect(PINNED.split('|')).toHaveLength(names.length);
    for (const n of names) expect([n, new RegExp(`^(?:${PINNED})$`).test(n)]).toEqual([n, true]);
    const built = namesOf(PINNED);
    expect([NAMES_RECORD.source, NAMES_SOURCE_FILE.source, MIGHT_NAME_THE_MAP.source]).toEqual([built.record.source, built.sourceFile.source, built.might.source]);
  });
  it('the walk reads every kind of script file, .mts and .cts too', () => {
    for (const f of ['a.js', 'a.jsx', 'a.mjs', 'a.cjs', 'a.ts', 'a.tsx', 'a.mts', 'a.cts']) expect(CODE_FILE.test(f)).toBe(true);
    for (const f of ['a.json', 'a.csv', 'a.md']) expect(CODE_FILE.test(f)).toBe(false);
  });
  it('a comment that names the reader is not an import of it', () => {
    expect(importersIn([{ path: 'api/x.js', text: '// peerMap.js peerMapPeersOf answers it' }], NAMES_READER)).toEqual([]);
  });
});

// THE SECOND NAMED READER (the founder's ruling of 21 Dec 2026 on beta task 3.1, session 1's question 11): the nightly job
// that decides which plans are checked tonight must know which of a plan's map peers still have a live link. Its terms, a
// row each: this file only; no model call is reachable from it; it reads the link ids on the record and the ids of the
// links due on the night, and nothing else of the map; and api/_utils/planWakes/ imports nothing of the map.
const WAKE_JOB = 'api/cron/plan-wake.js';

describe('the nightly wake job, the map\'s second named reader, on its terms', () => {
  const src = readFileSync(path.join(ROOT, WAKE_JOB), 'utf8');
  /** Every use of the map's reader in a job's text: the imported names, and the expression each is used in. */
  const mapUsesOf = (text) => {
    const THE_MAP = /\/peerMap(?:\.js)?$/i;
    const ast = parse(text, { sourceType: 'module' });
    const imports = ast.program.body.filter((n) => n.type === 'ImportDeclaration' && THE_MAP.test(n.source.value));
    const bound = new Map(imports.flatMap((n) => n.specifiers.map((s) => [s.local.name, s.type === 'ImportSpecifier' ? s.imported.name : s.type])));
    const uses = [];
    const visit = (n, ancestors) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) visit(x, ancestors); return; }
      if (n.type === 'ImportDeclaration') return;
      // the module named anywhere but in an import line: passed on (`export … from`), or loaded while the job runs
      if ((n.type === 'StringLiteral' && THE_MAP.test(n.value)) || (n.type === 'TemplateElement' && THE_MAP.test(n.value.raw))) uses.push(`named outside an import: ${text.slice(n.start, n.end)}`);
      if (n.type === 'Identifier' && bound.has(n.name)) {
        // the whole expression the map's answer is used in: the outermost call or member chain that starts at this name
        const chain = [...ancestors].reverse();
        let end = n;
        for (const a of chain) { if ((a.type === 'CallExpression' && a.callee === end) || (a.type === 'MemberExpression' && a.object === end)) end = a; else break; }
        uses.push(text.slice(end.start, end.end));
      }
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end') visit(n[k], n.type ? [...ancestors, n] : ancestors);
    };
    visit(ast.program, []);
    return { names: [...bound.values()].sort(), uses };
  };
  /** Every module the job reaches, by static import, re-export, dynamic import or require: repo paths, and packages by name. */
  const reachedFrom = (start) => {
    const seen = new Set([start]);
    const packages = new Set();
    const opaque = [];
    for (const file of seen) {
      if (!/\.(?:[cm]?js|jsx)$/.test(file)) continue;
      const text = readFileSync(path.join(ROOT, file), 'utf8');
      opaque.push(...opaqueImportsOf(text, file).map((o) => `${file}: ${JSON.stringify(o)}`));
      for (const spec of importSpecifiersOf(text, file)) {
        if (!spec.startsWith('.')) { packages.add(spec); continue; }
        const to = resolveImport(path.join(ROOT, file), spec, ROOT); // null: data (a .json), which calls nothing
        if (to !== null) seen.add(path.relative(ROOT, to).split(path.sep).join('/'));
      }
    }
    return { files: [...seen], packages: [...packages].sort(), opaque };
  };

  it('it reads the link ids and the ids of the links due on the night, and nothing else of the map', () => {
    expect(mapUsesOf(src)).toEqual({ names: ['peerMapLinkIdsOf', 'peerMapLinksDueOf'], uses: ['peerMapLinkIdsOf()', 'peerMapLinksDueOf(night).map((l) => l.linkId)'] });
    expect(src).not.toMatch(/import\s*\(\s*['"\x60][^'"\x60]*peerMap/i);
  });
  it.each([
    ['a peer read', "import { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = peerMapPeersOf('DE', {});"],
    ['a due link kept whole', "import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = (night) => [peerMapLinkIdsOf(), peerMapLinksDueOf(night)];"],
    ['a due link\'s quote', "import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = (night) => [peerMapLinkIdsOf(), peerMapLinksDueOf(night).map((l) => l.named.quote)];"],
    ['the reader handed on', "import { peerMapLinkIdsOf, peerMapLinksDueOf } from '../_utils/sharedResearch/peerMap.js';\nexport const x = { peerMapLinkIdsOf, peerMapLinksDueOf };"],
    ['the whole module', "import * as map from '../_utils/sharedResearch/peerMap.js';\nexport const x = map.peerMapLinkIdsOf();"],
    // each beside the job's own two uses, unchanged (the fresh review, F-5)
    ['a reader passed on in one line', `${src}\nexport { peerMapPeersOf } from '../_utils/sharedResearch/peerMap.js';`],
    ['the whole map passed on', `${src}\nexport * from '../_utils/sharedResearch/peerMap.js';`],
    ['the map loaded while it runs', `${src}\nexport const x = () => import(/* later */ '../_utils/sharedResearch/peerMap.js');`],
    ['the map loaded by require', `${src}\nexport const x = (require) => require('../_utils/sharedResearch/peerMap.js');`],
  ])('planted, and caught: %s', (_, text) => {
    expect(mapUsesOf(text)).not.toEqual(mapUsesOf(src));
  });
  it('no model call and no search is reachable from it: of every module it reaches, one names a host to ask (the earnings reader, EODHD), the request itself is the job\'s own fetch handed down, and no package but node\'s and firebase-admin is among them', () => {
    const { files, packages, opaque } = reachedFrom(WAKE_JOB);
    expect(opaque).toEqual([]);
    expect(files).toContain('api/_utils/sharedResearch/peerMapData.js');
    expect(files.length).toBeGreaterThan(40);
    expect(packages).toEqual(['firebase-admin/app', 'firebase-admin/auth', 'firebase-admin/firestore', 'node:crypto']);
    const MODEL = /modelTurn|retrieval|claude|anthropic|gemini|gemma|openai|exa|elevenlabs|llm|sonar|perplexity|openrouter/i;
    expect(files.filter((f) => MODEL.test(path.posix.basename(f)))).toEqual([]);
    // what may be asked is a list, not a list of what may not (review C-1): every host an address in the code names, and
    // every place a request is made. The map's record (its links' sources) and the site's own origins ask nothing.
    const NO_HOST_ASKED = ['api/_utils/sharedResearch/peerMapData.js', 'api/_utils/security.js'];
    const code = files.filter((f) => /\.(?:[cm]?js|jsx)$/.test(f)).map((f) => [f, stripComments(readFileSync(path.join(ROOT, f), 'utf8'), f)]);
    expect(code.filter(([f]) => !NO_HOST_ASKED.includes(f)).flatMap(([f, c]) => [...c.matchAll(/https?:\/\/([^/\s'"\x60]+)/gi)].map((m) => [f, m[1]]))).toEqual([['api/_utils/sharedResearch/formMarket.js', 'eodhd.com']]);
    expect(code.flatMap(([f, c]) => [...c.matchAll(/\bfetch\w*\s*\(/gi)].map((m) => `${f} ${m[0]}`)).sort()).toEqual(['api/_utils/companyReports/run.js fetchImpl(', 'api/_utils/planWakes/run.js fetchImpl(', 'api/_utils/sharedResearch/formMarket.js fetchImpl(', 'api/_utils/sharedResearch/formMarket.js fetchImpl(', `${WAKE_JOB} fetch(`]);
    // the control: the same walk from the form's route does reach the model's turn and the search
    const route = reachedFrom('api/forge/shared-research.js').files.filter((f) => MODEL.test(path.posix.basename(f)));
    expect(route).toEqual(expect.arrayContaining(['api/_utils/sharedResearch/modelTurn.js', 'api/_utils/sharedResearch/retrieval.js']));
  });
  it('planWakes/ imports nothing of the map, and names none of its readers in code: the ids are handed in', () => {
    const wakes = walk('api/_utils/planWakes', []).filter((f) => !isTest(f) && !f.includes('/__fixtures__/'));
    expect(wakes.length).toBeGreaterThanOrEqual(11);
    for (const f of wakes) expect(importSpecifiersOf(readFileSync(path.join(ROOT, f), 'utf8'), f).filter((s) => /peer-?map/i.test(s)), f).toEqual([]);
  });
  it('peerMapLinkIdsOf: every link\'s id on the record, in its order, and nothing but ids', () => {
    expect(peerMapLinkIdsOf()).toEqual(PEER_MAP_LINKS.map((l) => l.linkId));
    expect(new Set(peerMapLinkIdsOf()).size).toBe(PEER_MAP_LINKS.length);
    expect(peerMapLinkIdsOf().every((x) => typeof x === 'string' && x.length > 0)).toBe(true);
    expect(peerMapLinkIdsOf({ links: [{ linkId: 'L-1', expiresOn: '2020-01-01' }, { linkId: 'L-2' }] })).toEqual(['L-1', 'L-2']);
    // the due links are always among them
    for (const l of peerMapLinksDueOf('2027-06-30')) expect(peerMapLinkIdsOf()).toContain(l.linkId);
  });
});

describe('who reads the map: the form\'s route, in its form action, after the model\'s turn (rules 1 and 4), and the job above', () => {
  const paths = walk('', []);
  // read once at collection time, outside any row's timeout (some 4,400 files)
  const files = paths.map((p) => ({ path: p, text: readFileSync(path.join(ROOT, p), 'utf8') })).filter((f) => MIGHT_NAME_THE_MAP.test(f.text));
  it('scans every code file in the repo, in folders of any name below the root', () => {
    expect(paths.length).toBeGreaterThan(4000);
    for (const p of ['api/forge/shared-research.js', 'src/App.jsx', 'scripts/peer-map/build-peer-map.mjs', 'vite.config.js']) expect(paths).toContain(p);
    expect(paths.some((p) => p.includes('node_modules/') || p.startsWith('.'))).toBe(false);
  });
  it('peerMapData.js, the files it is built from and the build script are imported by the reader alone (and tests)', () => {
    expect(importersIn(files, NAMES_RECORD).filter((f) => !isTest(f))).toEqual(['api/_utils/sharedResearch/peerMap.js']);
  });
  it('the files the record is built from are named only by the build script and the module it writes (and tests)', () => {
    expect(importersIn(files, NAMES_SOURCE_FILE).filter((f) => !isTest(f))).toEqual(['api/_utils/sharedResearch/peerMapData.js', 'scripts/peer-map/build-peer-map.mjs']);
  });
  it('the record itself is named only by the reader, the build script and the module it writes (and tests): imported or read from disk', () => {
    expect(importersIn(files, NAMES_RECORD_FILE).filter((f) => !isTest(f))).toEqual(['api/_utils/sharedResearch/peerMap.js', 'api/_utils/sharedResearch/peerMapData.js', 'scripts/peer-map/build-peer-map.mjs']);
  });
  it('peerMap.js is imported by the route and the nightly wake job alone (and tests); never by the prompts, the form\'s rules or anything in src/', () => {
    expect(importersIn(files, NAMES_READER).filter((f) => !isTest(f))).toEqual([WAKE_JOB, 'api/forge/shared-research.js']);
  });
  it('in the route, every use of the reader is a call inside the form action, after the model\'s turn; no namespace, no alias', () => {
    const src = readFileSync(path.join(ROOT, 'api/forge/shared-research.js'), 'utf8');
    const ast = parse(src, { sourceType: 'module' });
    const imports = ast.program.body.filter((n) => n.type === 'ImportDeclaration' && /\/peerMap(?:\.js)?$/i.test(n.source.value));
    expect(imports).toHaveLength(1);
    // named imports only: a namespace or default import would hide its calls from this row
    expect(imports[0].specifiers.map((x) => x.type)).toEqual(['ImportSpecifier', 'ImportSpecifier']);
    const bound = new Set(imports[0].specifiers.map((x) => x.local.name));
    expect([...bound].sort()).toEqual(['peerMapPeersOf', 'peerMapSymbolsOf']);
    const uses = [];
    let turnAt = null;
    const visit = (n, fn, parent) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) { for (const x of n) visit(x, fn, parent); return; }
      if (n.type === 'ImportDeclaration') return;
      const inFn = n.type === 'FunctionDeclaration' && n.id ? n.id.name : fn;
      if (n.type === 'CallExpression' && n.callee?.type === 'Identifier' && n.callee.name === 'runTurn' && inFn === 'stepForm') turnAt = n.start;
      if (n.type === 'Identifier' && bound.has(n.name)) {
        uses.push({ name: n.name, fn: inFn, start: n.start, call: parent?.type === 'CallExpression' && parent.callee === n, args: parent?.type === 'CallExpression' ? src.slice(parent.start, parent.end) : '' });
      }
      for (const k of Object.keys(n)) if (k !== 'loc' && k !== 'start' && k !== 'end') visit(n[k], inFn, n);
    };
    visit(ast.program, null, null);
    expect(uses.map((u) => [u.name, u.fn, u.call])).toEqual([['peerMapSymbolsOf', 'stepForm', true], ['peerMapPeersOf', 'stepForm', true]]);
    expect(turnAt).not.toBe(null);
    for (const u of uses) expect(u.start).toBeGreaterThan(turnAt);
    const read = uses.find((u) => u.name === 'peerMapPeersOf');
    expect(read.args).toMatch(/\buniverse\b/);
    expect(read.args).toMatch(/\btodayEt\b/);
    // and no dynamic import of the reader anywhere in the route
    expect(src).not.toMatch(/import\s*\(\s*['"\x60][^'"\x60]*peerMap/i);
    // and nothing in the form's prompt module or its rules imports the map (form.js reads the map's words, mapLinkWords.js, which holds no map)
    for (const f of ['formPrompt.js', 'form.js', 'formSchema.js', 'stepPrompt.js']) {
      expect(readFileSync(path.join(ROOT, 'api/_utils/sharedResearch', f), 'utf8')).not.toMatch(new RegExp(`${SPECIFIER}peer-?map`, 'i'));
    }
  });
  it('the map\'s words hold no map: mapLinkWords.js imports nothing', () => {
    const src = readFileSync(path.join(ROOT, 'api/_utils/sharedResearch/mapLinkWords.js'), 'utf8');
    expect(parse(src, { sourceType: 'module' }).program.body.filter((n) => n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || (n.type === 'ExportNamedDeclaration' && n.source))).toEqual([]);
    expect(src).not.toMatch(/\bimport\s*\(|\brequire\s*\(/);
  });
});
