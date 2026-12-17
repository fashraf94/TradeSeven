// api/_utils/sharedResearch/form.peerMap.test.js
//
// The peer map — ON THE FORM (beta task 1.4, build prompt §3.3, §3.4; beta task 1.7, §3.3, §3.4): once the form is
// final, the map's peers and the agent's sourced peers, no company twice, at most FORM_PEERS_MAX, under the founder's
// cap rule R2 of 13 Dec 2026 — a company both found first, credited to both; the map's others until the form holds two
// when the agent has a peer the map does not give, or three otherwise, ordered by a stated share (larger first), then
// floors, then no figure, then the later date, then the symbol A to Z; then the agent's own. A map peer stored with from
// 'map', its source, its link ids and its evidence, the agent's marked from this session's research; a peer the list or
// the cap leaves out recorded in `dropped` with the reason; the form says which peers the map confirmed and which this
// session's research confirmed (both, for one both sourced; a link due for re-check says so); FORM_COMPLETE_NEEDS_PEERS
// stays false. And the next check date: the map's peers count, before it is set, and every peer of the agent's on the
// field before the merge still counts, kept or left out by the cap — so the map can only move the date earlier (the
// founder's ruling of 12 Dec 2026); with no map the date is exactly as before.

import { describe, it, expect } from 'vitest';
import { settleFormStep, peersWithMapOf, nextCheckSymbolsOf, openingFormOf, displayNameOf, labelOf, earningsWithMapOf } from './form.js';
import { nextCheckOf } from './formSchedule.js';
import { peerMapPeersOf, OFF_LIST_REASON } from './peerMap.js';
import { PEER_MAP_LINKS } from './peerMapData.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { FORM_PEERS_MAX, FORM_COMPLETE_NEEDS_PEERS } from '../../../src/constants/sharedResearch.js';

const TODAY = '2026-12-11'; // a Friday: the fifth session after it is Friday 18 Dec
const NOW = '2026-12-11T20:00:00.000Z';
const agentPeer = (symbol, relation = 'competitor', n = 2) => ({ symbol, name: displayNameOf(symbol), relation, why: `${displayNameOf(symbol)} moves with the stock.`, findingId: `f-${n}` });
const mapOf = (symbol, universe = gameUniverse) => peerMapPeersOf(symbol, { universe, todayEt: TODAY });
/** The Constellation Energy to Microsoft link in the record: its date is read from there, so a newer file needs no edit here. */
const CEG_MSFT_LINK = PEER_MAP_LINKS.find((l) => l.linkId === 'ai-data-center-electricity/CEG/power-crane-ppa');
/** The calendar day `n` days from `day` (YYYY-MM-DD), counted in UTC so no clock or zone moves it. */
const dayPlus = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const fieldOf = (items, extra = {}) => ({
  state: items.length >= 2 ? 'filled' : 'not_verified', reason: items.length >= 2 ? null : (items.length ? 'Fewer than 2 peers have a sourced finding.' : 'Not filled yet.'),
  items, dropped: [], ...extra,
});
const choiceOf = (symbol) => ({ symbol, name: displayNameOf(symbol), by: 'ticker', fromContext: false });

/** A final form, as checkFormTurn leaves the last step: every field but the peers filled, the next check's `what` written. */
function finalForm(symbol, peerItems, { peers } = {}) {
  const f = openingFormOf({ text: symbol, input: { read: 'ticker', symbol }, universe: gameUniverse, nowIso: NOW });
  return {
    ...f,
    next: 'done',
    fields: {
      question: { ...f.fields.question, state: 'filled', reason: null, text: 'Will the deal start on time?' },
      fact: { ...f.fields.fact, state: 'filled', reason: null, text: 'The deal was signed.', findingId: 'f-1' },
      wrongIf: { ...f.fields.wrongIf, state: 'filled', reason: null, text: 'The deal is cancelled.', check: 'figure', value: { figure: '20' }, findingIds: ['f-1'] },
      peers: peers ?? fieldOf(peerItems),
      nextCheck: { ...f.fields.nextCheck, what: 'Whether the deal starts on time.' },
    },
  };
}
const step = { stepId: 's-1', pass: 2, kind: 'fill', searched: false, calls: 1, costUsd: 0, elapsedMs: 10, at: NOW };
const findingsFor = (symbol) => new Map([['f-1', { findingId: 'f-1', kind: 'release', symbol, status: 'verified', fact: 'The deal was signed.' }]]);
const settle = (form, { earnings = { ok: true, dates: {} }, mapPeers, close = null } = {}) => settleFormStep(form, {
  close, earnings, todayEt: TODAY, step, findingsById: findingsFor(form.choice.symbol), nowIso: NOW, ...(mapPeers === undefined ? {} : { mapPeers }),
});

describe('the merge: the map\'s peers first, then the agent\'s, no company twice, at most three', () => {
  it('Constellation Energy: Microsoft from the map first, with its evidence; the agent\'s two after, marked from this session\'s research', () => {
    const map = mapOf('CEG');
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2), agentPeer('CAT', 'competitor', 3)]), map, choiceOf('CEG'));
    const msft = map.peers[0];
    expect(field.items).toEqual([
      {
        symbol: 'MSFT', name: msft.name, relation: 'customer', from: 'map', source: 'connections', linkId: 'ai-data-center-electricity/CEG/power-crane-ppa', otherLinkIds: [],
        link: msft.link, figure: null, quote: msft.quote, url: msft.url, publishedDate: '2024-09-20', namedAs: null, expiresOn: CEG_MSFT_LINK.expiresOn, dueForRecheck: false, research: null,
      },
      { ...agentPeer('ETN', 'supplier', 2), from: 'research' },
      { ...agentPeer('CAT', 'competitor', 3), from: 'research' },
    ]);
    expect(field).toMatchObject({ state: 'filled', reason: null, dropped: [] });
    expect(field.confirmed).toBe(`The peer map confirmed ${labelOf(msft)}. This session's research confirmed ${labelOf(agentPeer('ETN'))} and ${labelOf(agentPeer('CAT'))}.`);
  });
  it('the cap: an agent\'s third peer is left out by the map\'s, recorded in dropped as the agent\'s are (name, symbol, reason), from the research, with its finding', () => {
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2), agentPeer('CAT', 'competitor', 3), agentPeer('DE', 'customer', 4)]), mapOf('CEG'), choiceOf('CEG'));
    expect(field.items.map((p) => [p.symbol, p.from])).toEqual([['MSFT', 'map'], ['ETN', 'research'], ['CAT', 'research']]);
    expect(field.items).toHaveLength(FORM_PEERS_MAX);
    expect(field.dropped).toEqual([{ name: displayNameOf('DE'), symbol: 'DE', reason: 'Only three peers are kept.', from: 'research', findingId: 'f-4' }]);
  });
  it('no company twice: a company the map and the agent both sourced is one item, the map\'s, with the agent\'s own peer beside it; the line names both sources, and the relation each gives when they differ; nothing dropped', () => {
    const field = peersWithMapOf(fieldOf([agentPeer('MSFT', 'competitor', 2), agentPeer('ETN', 'supplier', 3)]), mapOf('CEG'), choiceOf('CEG'));
    expect(field.items.map((p) => [p.symbol, p.relation, p.from, p.research])).toEqual([['MSFT', 'customer', 'map', { relation: 'competitor', why: agentPeer('MSFT').why, findingId: 'f-2' }], ['ETN', 'supplier', 'research', undefined]]);
    expect(field.dropped).toEqual([]);
    expect(field.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(agentPeer('MSFT'))} (the map has it as a customer, this session's research as a competitor). This session's research confirmed ${labelOf(agentPeer('ETN'))}.`);
    expect(field).toMatchObject({ state: 'filled', reason: null });
    // the same relation from both: no note
    const same = peersWithMapOf(fieldOf([agentPeer('MSFT', 'customer', 2)]), mapOf('CEG'), choiceOf('CEG'));
    expect(same.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(agentPeer('MSFT'))}.`);
  });
  it('two of Walmart\'s three map peers sourced by the agent too (the research list): both first, kept once, both sources named; the map\'s third after; filled', () => {
    const field = peersWithMapOf(fieldOf([agentPeer('GIS', 'supplier', 2), agentPeer('MKC', 'supplier', 3)]), mapOf('WMT', RESEARCH_SESSION_UNIVERSE), choiceOf('WMT'));
    expect(field.items.map((p) => [p.symbol, p.from, p.research])).toEqual([
      ['GIS', 'map', { relation: 'supplier', why: agentPeer('GIS').why, findingId: 'f-2' }], ['MKC', 'map', { relation: 'supplier', why: agentPeer('MKC').why, findingId: 'f-3' }], ['PG', 'map', null],
    ]);
    expect(field.dropped).toEqual([]);
    expect(field.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(agentPeer('GIS'))} and ${labelOf(agentPeer('MKC'))}. The peer map confirmed ${labelOf(agentPeer('PG'))}.`);
    expect(field).toMatchObject({ state: 'filled', reason: null });
  });
  it('a map peer whose link is past its date: kept, and the line says its link is due for re-check', () => {
    // the day after the link's own date, read from the record
    const due = peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: dayPlus(CEG_MSFT_LINK.expiresOn, 1) });
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)]), due, choiceOf('CEG'));
    expect(field.items.map((p) => [p.symbol, p.dueForRecheck])).toEqual([['MSFT', true], ['ETN', undefined]]);
    expect(field.confirmed).toBe(`The peer map confirmed ${labelOf(due.peers[0])} (its link is due for re-check). This session's research confirmed ${labelOf(agentPeer('ETN'))}.`);
    const both = peersWithMapOf(fieldOf([agentPeer('MSFT', 'customer', 2)]), due, choiceOf('CEG'));
    expect(both.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(due.peers[0])} (its link is due for re-check).`);
  });
  it('a map peer off the session\'s list is recorded in dropped, from the map, with its link id and the reason', () => {
    const map = mapOf('WMT');
    const field = peersWithMapOf(fieldOf([]), map, choiceOf('WMT'));
    expect(field.items.map((p) => [p.symbol, p.relation, p.from])).toEqual([['PG', 'supplier', 'map'], ['GIS', 'supplier', 'map']]);
    expect(field.dropped).toEqual([{ name: displayNameOf('MKC'), symbol: 'MKC', reason: OFF_LIST_REASON, from: 'map', source: 'connections', linkId: 'retail/MKC/retail-mkc-wmt', otherLinkIds: [] }]);
  });
  it('more map peers than the cap: those it leaves out recorded in dropped, from the map, with their link ids; with an agent\'s own peer, the map keeps two places', () => {
    const base = mapOf('CEG').peers[0];
    // a kept peer and a dropped one each carry a second link id (review KE-1)
    const map = { peers: ['MSFT', 'GOOGL', 'AMZN', 'ORCL'].map((symbol, i) => ({ ...base, symbol, name: displayNameOf(symbol), linkId: `link-${i}`, otherLinkIds: i === 1 ? ['link-1b'] : i === 3 ? ['link-3b'] : [] })), offList: [] };
    // the four tie on every key but the symbol: A to Z
    const alone = peersWithMapOf(fieldOf([]), map, choiceOf('CEG'));
    expect(alone.items.map((p) => p.symbol)).toEqual(['AMZN', 'GOOGL', 'MSFT']);
    expect(alone.dropped.map((d) => [d.symbol, d.from, d.reason, d.linkId, d.otherLinkIds])).toEqual([['ORCL', 'map', 'Only three peers are kept.', 'link-3', ['link-3b']]]);
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)]), map, choiceOf('CEG'));
    expect(field.items.map((p) => [p.symbol, p.from])).toEqual([['AMZN', 'map'], ['GOOGL', 'map'], ['ETN', 'research']]);
    expect(field.items[1].otherLinkIds).toEqual(['link-1b']);
    expect(field.dropped.map((d) => [d.symbol, d.from, d.reason, d.linkId ?? null])).toEqual([
      ['MSFT', 'map', 'Only three peers are kept.', 'link-0'],
      ['ORCL', 'map', 'Only three peers are kept.', 'link-3'],
    ]);
  });
  it('the agent\'s earlier dropped entries stay, first, each now marked from the research', () => {
    const earlier = { name: 'Acme', symbol: null, reason: 'It is not on this session\'s stock list.' };
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)], { dropped: [earlier] }), mapOf('WMT'), choiceOf('WMT'));
    expect(field.dropped[0]).toEqual({ ...earlier, from: 'research' });
    expect(field.dropped.map((d) => d.symbol)).toEqual([null, 'MKC']);
  });
});

describe('the cap (the founder\'s ruling R2 of 13 Dec 2026): one, two and three map peers, with and without an agent peer', () => {
  const merge = (symbol, agent, universe = gameUniverse) => peersWithMapOf(fieldOf(agent), mapOf(symbol, universe), choiceOf(symbol));
  const shape = (field) => ({ items: field.items.map((p) => `${p.symbol}:${p.from}${p.research ? '+research' : ''}`), dropped: field.dropped.map((d) => `${d.symbol}:${d.from}`) });
  // [the case, the chosen stock, the agent's peers, the items kept, the peers dropped]
  it.each([
    ['one map peer, no agent peer', 'CEG', [], ['MSFT:map'], []],
    ['one map peer and an agent\'s own peer', 'CEG', ['ETN'], ['MSFT:map', 'ETN:research'], []],
    ['one map peer and three of the agent\'s own: the agent\'s third left out', 'CEG', ['ETN', 'CAT', 'DE'], ['MSFT:map', 'ETN:research', 'CAT:research'], ['DE:research']],
    ['two map peers, no agent peer: P&G\'s stated share first, then General Mills, with no figure', 'WMT', [], ['PG:map', 'GIS:map'], ['MKC:map']],
    ['two map peers and an agent\'s own peer: the map takes its two places, the agent the third', 'WMT', ['KR'], ['PG:map', 'GIS:map', 'KR:research'], ['MKC:map']],
    ['two map peers and two of the agent\'s own', 'WMT', ['KR', 'COST'], ['PG:map', 'GIS:map', 'KR:research'], ['MKC:map', 'COST:research']],
    ['three map peers, no agent peer: by share, 40, 27, 22', 'CCI', [], ['TMUS:map', 'T:map', 'VZ:map'], []],
    ['three map peers and an agent\'s own peer: one place stays for it', 'CCI', ['AMT'], ['TMUS:map', 'T:map', 'AMT:research'], ['VZ:map']],
    ['three map peers and three of the agent\'s own', 'CCI', ['AMT', 'SBAC', 'EQIX'], ['TMUS:map', 'T:map', 'AMT:research'], ['VZ:map', 'SBAC:research', 'EQIX:research']],
    ['three map peers, one the agent found too: it goes first, credited to both; no peer of the agent\'s own, so the map takes three', 'CCI', ['VZ'], ['VZ:map+research', 'TMUS:map', 'T:map'], []],
    ['three map peers, one the agent found too and one of its own: the one both found takes a map place, so one stays for the agent\'s own', 'CCI', ['VZ', 'AMT'], ['VZ:map+research', 'TMUS:map', 'AMT:research'], ['T:map']],
    ['three map peers, all three the agent found too', 'CCI', ['T', 'VZ', 'TMUS'], ['TMUS:map+research', 'T:map+research', 'VZ:map+research'], []],
  ])('%s', (_, symbol, agent, items, dropped) => {
    expect(shape(merge(symbol, agent.map((s, i) => agentPeer(s, 'competitor', i + 2))))).toEqual({ items, dropped });
  });
  it('a company both found is one peer credited to both: the map\'s evidence, the agent\'s finding beside it, both sources named on the form\'s line', () => {
    // Take-Two on the game list: the agent found Microsoft; the map gives Apple, Google and Microsoft (Sony off the list)
    const field = merge('TTWO', [agentPeer('MSFT', 'competitor', 2)]);
    expect(field.items.map((p) => [p.symbol, p.from, p.linkId, p.research?.findingId ?? null])).toEqual([
      ['MSFT', 'map', 'TTWO/major_customer/microsoft/FY2026', 'f-2'], ['AAPL', 'map', 'TTWO/major_customer/apple/FY2026', null], ['GOOGL', 'map', 'TTWO/major_customer/google/FY2026', null],
    ]);
    expect(field.dropped.map((d) => [d.symbol, d.from, d.reason])).toEqual([['SONY', 'map', OFF_LIST_REASON]]);
    expect(field.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(field.items[0])} (the map has it as a customer, this session's research as a competitor). The peer map confirmed ${labelOf(field.items[1])} and ${labelOf(field.items[2])}.`);
    // never a map link dropped for a company the form shows
    expect(field.dropped.some((d) => field.items.some((p) => p.symbol === d.symbol))).toBe(false);
  });
  it('the last tie-break is the symbol, A to Z, never the record\'s order: Take-Two\'s four tied links give Apple, Google, Microsoft, Sony', () => {
    const map = mapOf('TTWO', RESEARCH_SESSION_UNIVERSE);
    expect(map.peers.map((p) => p.symbol)).toEqual(['AAPL', 'SONY', 'GOOGL', 'MSFT']);
    expect(new Set(map.peers.map((p) => `${p.figure.qualifier}|${p.figure.value}|${p.publishedDate}`)).size).toBe(1);
    const field = peersWithMapOf(fieldOf([]), map, choiceOf('TTWO'));
    expect(field.items.map((p) => p.symbol)).toEqual(['AAPL', 'GOOGL', 'MSFT']);
    expect(field.dropped.map((d) => [d.symbol, d.from, d.reason, d.linkId])).toEqual([['SONY', 'map', 'Only three peers are kept.', 'TTWO/major_customer/sony/FY2026']]);
    // the record's order does not matter: reversed, the same
    const reversed = peersWithMapOf(fieldOf([]), { ...map, peers: [...map.peers].reverse() }, choiceOf('TTWO'));
    expect(reversed.items.map((p) => p.symbol)).toEqual(['AAPL', 'GOOGL', 'MSFT']);
  });
  it('General Mills capped out of Walmart\'s research-list form keeps both its link ids in dropped (review KE-1; the founder\'s answer 8a)', () => {
    const field = peersWithMapOf(fieldOf([agentPeer('MKC', 'supplier', 2), agentPeer('PG', 'supplier', 3), agentPeer('KR', 'competitor', 4)]), mapOf('WMT', RESEARCH_SESSION_UNIVERSE), choiceOf('WMT'));
    expect(field.items.map((p) => [p.symbol, p.from])).toEqual([['PG', 'map'], ['MKC', 'map'], ['KR', 'research']]);
    const gis = field.dropped.filter((d) => d.symbol === 'GIS');
    expect(gis.map((d) => [d.from, d.reason, d.linkId, d.otherLinkIds])).toEqual([['map', 'Only three peers are kept.', mapOf('WMT', RESEARCH_SESSION_UNIVERSE).peers.find((p) => p.symbol === 'GIS').linkId, ['GIS/major_customer/walmart/FY2026']]]);
  });
  it('a kept customer link named through an alias keeps its namedAs on the form (review KE-5)', () => {
    const ttwo = peersWithMapOf(fieldOf([]), mapOf('TTWO'), choiceOf('TTWO'));
    expect(ttwo.items.map((p) => [p.symbol, p.namedAs])).toEqual([['AAPL', null], ['GOOGL', 'Google'], ['MSFT', null]]);
    const cci = peersWithMapOf(fieldOf([]), mapOf('CCI'), choiceOf('CCI'));
    expect(cci.items.find((p) => p.symbol === 'VZ')).toMatchObject({ namedAs: 'Verizon Wireless' });
  });
  it('a dropped map peer names its source (review KB-8): a customer link\'s says kb-major-customers, a connection\'s says connections', () => {
    const ttwo = peersWithMapOf(fieldOf([]), mapOf('TTWO', RESEARCH_SESSION_UNIVERSE), choiceOf('TTWO'));
    expect(ttwo.dropped.map((d) => [d.symbol, d.source])).toEqual([['SONY', 'kb-major-customers']]);
    const wmt = peersWithMapOf(fieldOf([]), mapOf('WMT'), choiceOf('WMT'));
    expect(wmt.dropped.map((d) => [d.symbol, d.source])).toEqual([['MKC', 'connections']]);
  });
  it('the order: a stated share, larger first; then floors, not ordered by their number; then no figure; then the later date', () => {
    const base = mapOf('CEG').peers[0];
    const peer = (symbol, figure, publishedDate = '2026-01-01') => ({ ...base, symbol, name: displayNameOf(symbol), linkId: `l-${symbol}`, figure, publishedDate });
    const fig = (qualifier, value, base_ = 'total_revenue') => ({ value, unit: 'percent_of_revenue', qualifier, base: base_, period: '2025' });
    const order = (peers) => peersWithMapOf(fieldOf([]), { peers, offList: [] }, choiceOf('CEG')).items.concat([]).map((p) => p.symbol)
      .concat(peersWithMapOf(fieldOf([]), { peers, offList: [] }, choiceOf('CEG')).dropped.map((d) => d.symbol));
    // a larger share first, whatever the qualifier word
    expect(order([peer('AAA', fig('exact', 10)), peer('BBB', fig('approximately', 40))])).toEqual(['BBB', 'AAA']);
    // any share before any floor, however large the floor
    expect(order([peer('AAA', fig('more_than', 50)), peer('BBB', fig('exact', 5))])).toEqual(['BBB', 'AAA']);
    // floors by their date, not their number
    expect(order([peer('AAA', fig('at_least', 30), '2026-01-01'), peer('BBB', fig('more_than', 10), '2026-06-01')])).toEqual(['BBB', 'AAA']);
    // any floor before no figure
    expect(order([peer('AAA', null, '2026-12-01'), peer('BBB', fig('at_least', 10), '2025-01-01')])).toEqual(['BBB', 'AAA']);
    // a figure the sentence cannot print ranks as no figure: then the later date
    expect(order([peer('AAA', fig('exact', 90, 'segment_revenue'), '2026-01-01'), peer('BBB', null, '2026-02-01'), peer('CCC', fig('exact', 1))])).toEqual(['CCC', 'BBB', 'AAA']);
    // a tie on every key: the symbol
    expect(order([peer('ZZZ', null), peer('MMM', null), peer('AAA', null), peer('BBB', null)])).toEqual(['AAA', 'BBB', 'MMM', 'ZZZ']);
  });
  it('every map peer on the list and every agent peer is on the form once, kept or in dropped; an agent with a peer the map does not give keeps one; the map\'s first', () => {
    const base = mapOf('CEG').peers[0];
    const mapPeer = (symbol, i) => ({ ...base, symbol, name: displayNameOf(symbol), linkId: `m-${symbol}`, figure: { value: 50 - i, unit: 'percent_of_revenue', qualifier: 'exact', base: 'total_revenue', period: '2025' } });
    const MAP = ['AMZN', 'GOOGL', 'ORCL', 'IBM'];
    const AGENTS = { none: [], own: ['ETN'], both: ['GOOGL'], bothAndOwn: ['GOOGL', 'ETN'], threeOwn: ['ETN', 'CAT', 'DE'], twoBothOneOwn: ['ORCL', 'AMZN', 'ETN'] };
    let cases = 0;
    for (let n = 1; n <= MAP.length; n += 1) {
      const map = { peers: MAP.slice(0, n).map(mapPeer), offList: [] };
      for (const [kind, agentSymbols] of Object.entries(AGENTS)) {
        const agent = agentSymbols.map((s, i) => agentPeer(s, 'competitor', i + 2));
        const field = peersWithMapOf(fieldOf(agent), map, choiceOf('CEG'));
        const label = JSON.stringify({ n, kind, items: field.items.map((p) => p.symbol), dropped: field.dropped.map((d) => d.symbol) });
        const everyone = [...new Set([...map.peers.map((p) => p.symbol), ...agentSymbols])].sort();
        expect([...field.items, ...field.dropped].map((p) => p.symbol).sort(), label).toEqual(everyone);
        expect(field.items.length, label).toBe(Math.min(FORM_PEERS_MAX, everyone.length));
        const own = agentSymbols.filter((s) => !map.peers.some((p) => p.symbol === s));
        if (own.length) expect(field.items.some((p) => own.includes(p.symbol) && p.from === 'research'), label).toBe(true);
        // the map's items come first, the ones both found first of all
        const froms = field.items.map((p) => (p.from === 'research' ? 2 : p.research ? 0 : 1));
        expect([...froms].sort(), label).toEqual(froms);
        cases += 1;
      }
    }
    expect(cases).toBe(24);
  });
});


describe('earningsWithMapOf: the map\'s read beside the step\'s own (task 1.7 review, KB-3)', () => {
  const own = { ok: true, dates: { CEG: ['2027-02-20'], ETN: [] } };
  it('the map\'s symbols\' dates are added beside the step\'s own, never over them, and only the map\'s symbols', () => {
    const fromMap = { ok: true, dates: { MSFT: ['2027-01-28'], ETN: ['2026-12-20'], NVDA: ['2026-12-18'] } };
    expect(earningsWithMapOf(own, fromMap, ['MSFT', 'ETN'])).toEqual({ ok: true, dates: { CEG: ['2027-02-20'], ETN: [], MSFT: ['2027-01-28'] } });
    // the step's answer is left as it was
    expect(own).toEqual({ ok: true, dates: { CEG: ['2027-02-20'], ETN: [] } });
  });
  it.each([
    ['no map read', null],
    ['a map read that failed', { ok: false, reason: 'http_500' }],
  ])('%s: the step\'s own answer, the very object', (_, fromMap) => {
    expect(earningsWithMapOf(own, fromMap, ['MSFT'])).toBe(own);
  });
  it.each([[null], [{ ok: false, reason: 'timeout' }]])('the step\'s own read %j: that answer, whatever the map\'s says', (failed) => {
    expect(earningsWithMapOf(failed, { ok: true, dates: { MSFT: ['2027-01-28'] } }, ['MSFT'])).toBe(failed);
  });
  it('a map symbol the map\'s read has no date for adds nothing; a map answer with no dates adds nothing', () => {
    expect(earningsWithMapOf(own, { ok: true, dates: {} }, ['MSFT'])).toEqual(own);
    expect(earningsWithMapOf(own, { ok: true }, ['MSFT'])).toEqual(own);
  });
});

describe('the field\'s state', () => {
  it('no map peer kept: the state and reason stay as the agent\'s work left them; the agent\'s peers are marked, and the line says so', () => {
    const one = fieldOf([agentPeer('CAT', 'competitor', 2)]);
    const field = peersWithMapOf(one, mapOf('DE'), choiceOf('DE'));
    expect(field).toEqual({ ...one, items: [{ ...one.items[0], from: 'research' }], confirmed: `This session's research confirmed ${labelOf(agentPeer('CAT'))}.` });
    const none = fieldOf([]);
    expect(peersWithMapOf(none, mapOf('DE'), choiceOf('DE'))).toEqual({ ...none, confirmed: 'No peer was confirmed.' });
  });
  it('a map peer and one of the agent\'s: filled', () => {
    expect(peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)]), mapOf('CEG'), choiceOf('CEG'))).toMatchObject({ state: 'filled', reason: null });
  });
  it('a map peer alone: not verified, with its own reason (never "still empty" once it holds a peer)', () => {
    const form = settle(finalForm('CEG', []), { mapPeers: mapOf('CEG') });
    expect(form.fields.peers).toMatchObject({ state: 'not_verified', reason: 'Fewer than 2 peers have a source: the peer map or a sourced finding.' });
    expect(form.fields.peers.items.map((p) => p.symbol)).toEqual(['MSFT']);
  });
  it('FORM_COMPLETE_NEEDS_PEERS stays false: a form with one peer is complete', () => {
    expect(FORM_COMPLETE_NEEDS_PEERS).toBe(false);
    expect(settle(finalForm('CEG', []), { mapPeers: mapOf('CEG') }).state).toBe('complete');
  });
});

/** Three agent peers: with the map's Microsoft first, the cap leaves out the third (Deere). */
const THREE = [agentPeer('ETN', 'supplier', 2), agentPeer('CAT', 'competitor', 3), agentPeer('DE', 'customer', 4)];
/** Earnings dates that could set the next check: none, the map peer's, a kept peer's, the capped peer's, the chosen stock's, and mixes. */
const DATE_CASES = [{}, { MSFT: ['2026-12-16'] }, { ETN: ['2026-12-15'] }, { DE: ['2026-12-15'] }, { DE: ['2026-12-15'], MSFT: ['2026-12-16'] }, { DE: ['2026-12-17'], MSFT: ['2026-12-16'] }, { CEG: ['2026-12-17'], DE: ['2026-12-14'] }];

describe('settleFormStep: the merge on the last step only, before the next check date', () => {
  it('the map peer\'s earnings date counts: the check moves earlier, to Microsoft\'s report', () => {
    const earnings = { ok: true, dates: { MSFT: ['2026-12-16'] } };
    const without = settle(finalForm('CEG', [agentPeer('ETN', 'supplier', 2)]), { earnings });
    expect(without.fields.nextCheck).toMatchObject({ date: '2026-12-18', rule: 'first_check' });
    const withMap = settle(finalForm('CEG', [agentPeer('ETN', 'supplier', 2)]), { earnings, mapPeers: mapOf('CEG') });
    expect(withMap.fields.nextCheck).toMatchObject({ date: '2026-12-16', rule: 'earnings', earningsSymbol: 'MSFT', earningsWithin15: [{ symbol: 'MSFT', date: '2026-12-16' }] });
  });
  it('never later than without the map: whichever company reports first, and however many peers the agent had, the date with the map is the same or earlier', () => {
    let compared = 0;
    let earlier = 0;
    for (const earnings of [...DATE_CASES.map((dates) => ({ ok: true, dates })), { ok: false, reason: 'unreachable' }]) {
      for (const items of [THREE, THREE.slice(0, 2), THREE.slice(0, 1), []]) {
        const without = settle(finalForm('CEG', items), { earnings }).fields.nextCheck.date;
        const withMap = settle(finalForm('CEG', items), { earnings, mapPeers: mapOf('CEG') }).fields.nextCheck.date;
        expect(withMap <= without, JSON.stringify({ earnings, items: items.map((p) => p.symbol), without, withMap })).toBe(true);
        compared += 1;
        if (withMap < without) earlier += 1;
      }
    }
    // the sweep reaches both outcomes: the same date, and an earlier one (Microsoft's report)
    expect(compared).toBe(32);
    expect(earlier).toBeGreaterThan(0);
  });
  it('an agent\'s peer the cap leaves out still counts: its report sets the date, and the form names it, in dropped', () => {
    const earnings = { ok: true, dates: { DE: ['2026-12-15'], MSFT: ['2026-12-16'] } };
    expect(settle(finalForm('CEG', THREE), { earnings }).fields.nextCheck).toMatchObject({ date: '2026-12-15', rule: 'earnings', earningsSymbol: 'DE' });
    const withMap = settle(finalForm('CEG', THREE), { earnings, mapPeers: mapOf('CEG') });
    expect(withMap.fields.peers.items.map((p) => p.symbol)).toEqual(['MSFT', 'ETN', 'CAT']);
    expect(withMap.fields.nextCheck).toMatchObject({
      date: '2026-12-15', rule: 'earnings', earningsSymbol: 'DE', earningsWithin15: [{ symbol: 'DE', date: '2026-12-15' }, { symbol: 'MSFT', date: '2026-12-16' }],
    });
    // the company that sets the date is on the form with its name: the cap left it out, so it is in dropped
    expect(withMap.fields.peers.dropped).toEqual([{ name: displayNameOf('DE'), symbol: 'DE', reason: 'Only three peers are kept.', from: 'research', findingId: 'f-4' }]);
    // every company the next check names is one the form names: the chosen stock, a peer kept, or a peer left out
    const named = new Map([[withMap.choice.symbol, withMap.choice.name], ...[...withMap.fields.peers.items, ...withMap.fields.peers.dropped].map((p) => [p.symbol, p.name])]);
    for (const s of [withMap.fields.nextCheck.earningsSymbol, ...withMap.fields.nextCheck.earningsWithin15.map((e) => e.symbol)]) {
      expect(typeof named.get(s) === 'string' && named.get(s) !== s, s).toBe(true);
    }
    expect(named.get('DE')).toBe(displayNameOf('DE'));
  });
  it('the new cap (R2): Crown Castle\'s third carrier left out by the map\'s room never counts; the agent\'s second own peer left out still does; never later', () => {
    const items = [agentPeer('AMT', 'competitor', 2), agentPeer('SBAC', 'competitor', 3)];
    const map = mapOf('CCI');
    const merged = peersWithMapOf(fieldOf(items), map, choiceOf('CCI'));
    expect(merged.items.map((p) => p.symbol)).toEqual(['TMUS', 'T', 'AMT']);
    expect(merged.dropped.map((d) => [d.symbol, d.from])).toEqual([['VZ', 'map'], ['SBAC', 'research']]);
    // the agent's capped peer reports first: its date stands, with the map and without it
    const sbac = { ok: true, dates: { SBAC: ['2026-12-14'], VZ: ['2026-12-15'] } };
    expect(settle(finalForm('CCI', items), { earnings: sbac, mapPeers: map }).fields.nextCheck).toMatchObject({ date: '2026-12-14', earningsSymbol: 'SBAC' });
    expect(settle(finalForm('CCI', items), { earnings: sbac }).fields.nextCheck).toMatchObject({ date: '2026-12-14', earningsSymbol: 'SBAC' });
    // the map peer the room leaves out reports first: never used
    const vz = { ok: true, dates: { VZ: ['2026-12-14'] } };
    expect(settle(finalForm('CCI', items), { earnings: vz, mapPeers: map }).fields.nextCheck).toMatchObject({ date: '2026-12-18', rule: 'first_check', earningsWithin15: [] });
    // never later, whichever company reports first and however many peers the agent had
    let compared = 0;
    let earlier = 0;
    const cases = [{}, { TMUS: ['2026-12-15'] }, { T: ['2026-12-16'] }, { VZ: ['2026-12-14'] }, { AMT: ['2026-12-17'] }, { SBAC: ['2026-12-14'] }, { CCI: ['2026-12-16'], TMUS: ['2026-12-14'] }];
    for (const dates of cases) {
      for (const agent of [items, items.slice(0, 1), [], [agentPeer('VZ', 'customer', 4), ...items]]) {
        const without = settle(finalForm('CCI', agent), { earnings: { ok: true, dates } }).fields.nextCheck.date;
        const withMap = settle(finalForm('CCI', agent), { earnings: { ok: true, dates }, mapPeers: map }).fields.nextCheck.date;
        expect(withMap <= without, JSON.stringify({ dates, agent: agent.map((p) => p.symbol), without, withMap })).toBe(true);
        compared += 1;
        if (withMap < without) earlier += 1;
      }
    }
    expect(compared).toBe(28);
    expect(earlier).toBeGreaterThan(0);
  });
  it('an agent\'s peer the model step\'s own cap dropped earlier never counts, with the map or without it', () => {
    const items = [agentPeer('ETN', 'supplier', 2), agentPeer('CAT', 'competitor', 3), agentPeer('GEV', 'supplier', 4)];
    const peers = fieldOf(items, { dropped: [{ name: displayNameOf('DE'), symbol: 'DE', reason: 'Only three peers are kept.' }] });
    const earnings = { ok: true, dates: { DE: ['2026-12-14'] } };
    for (const mapPeers of [undefined, mapOf('CEG')]) {
      expect(settle(finalForm('CEG', items, { peers }), { earnings, mapPeers }).fields.nextCheck).toMatchObject({ date: '2026-12-18', rule: 'first_check', earningsWithin15: [] });
    }
    // the map's cap leaves out GEV, which was on the field: it still counts
    const gev = settle(finalForm('CEG', items, { peers }), { earnings: { ok: true, dates: { GEV: ['2026-12-14'] } }, mapPeers: mapOf('CEG') });
    expect(gev.fields.nextCheck).toMatchObject({ date: '2026-12-14', earningsSymbol: 'GEV' });
    expect(gev.fields.peers.dropped.map((d) => d.symbol)).toEqual(['DE', 'GEV']);
  });
  it('a map peer the form leaves out never counts: Corning, off the game list, does not move Meta\'s check', () => {
    const items = [agentPeer('GOOGL', 'competitor', 2), agentPeer('SNAP', 'competitor', 3)];
    const map = mapOf('META');
    expect(map.peers).toEqual([]);
    expect(map.offList.map((p) => p.symbol)).toEqual(['GLW']);
    const earnings = { ok: true, dates: { GLW: ['2026-12-14'] } };
    const r = settle(finalForm('META', items), { earnings, mapPeers: map });
    expect(r.fields.peers.dropped.map((d) => [d.symbol, d.from])).toEqual([['GLW', 'map']]);
    expect(r.fields.nextCheck).toMatchObject({ date: '2026-12-18', rule: 'first_check', earningsWithin15: [] });
  });
  it('with no map the next check is exactly as before: the chosen stock and the agent\'s peers, nothing appended', () => {
    expect(nextCheckSymbolsOf(choiceOf('CEG'), fieldOf(THREE), THREE)).toEqual(['CEG', 'ETN', 'CAT', 'DE']);
    expect(nextCheckSymbolsOf(choiceOf('CEG'), fieldOf(THREE))).toEqual(['CEG', 'ETN', 'CAT', 'DE']);
    for (const dates of DATE_CASES) {
      for (const items of [THREE, THREE.slice(0, 1), []]) {
        const earnings = { ok: true, dates };
        const before = nextCheckOf({ todayEt: TODAY, symbols: ['CEG', ...items.map((p) => p.symbol)], earnings });
        const nc = settle(finalForm('CEG', items), { earnings }).fields.nextCheck;
        expect(nc).toEqual({ ...finalForm('CEG', items).fields.nextCheck, ...before, state: 'filled', reason: null });
      }
    }
  });
  it('without the map\'s answer the form is exactly as before (every caller but the route: nothing marked, nothing added)', () => {
    const items = [agentPeer('ETN', 'supplier', 2), agentPeer('CAT', 'competitor', 3)];
    const left = settle(finalForm('CEG', items));
    expect(settle(finalForm('CEG', items), { mapPeers: null })).toEqual(left);
    expect(left.fields.peers).toEqual(fieldOf(items));
  });
  it('a form the price-close rule reopens is not final: no map peer is added, so the next step\'s prompt cannot carry one', () => {
    const f = finalForm('CEG', [agentPeer('ETN', 'supplier', 2)]);
    const awaiting = { ...f, fields: { ...f.fields, wrongIf: { ...f.fields.wrongIf, state: 'not_verified', check: 'price', value: { percent: 15, direction: 'falls' }, awaitingClose: true } } };
    const r = settle(awaiting, { close: { ok: false, reason: 'no_bar' }, mapPeers: mapOf('CEG') });
    expect(r.next).toBe('step');
    expect(r.fields.peers).toEqual(awaiting.fields.peers);
  });
  it('a form that is not final yet is not touched', () => {
    const f = { ...finalForm('CEG', [agentPeer('ETN', 'supplier', 2)]), next: 'step' };
    expect(settle(f, { mapPeers: mapOf('CEG') }).fields.peers).toEqual(f.fields.peers);
  });
});
