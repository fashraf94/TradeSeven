// api/_utils/sharedResearch/form.peerMap.test.js
//
// The peer map, first version (beta task 1.4) — ON THE FORM (build prompt §3.3, §3.4): once the form is final, the map's
// peers first, then the agent's sourced peers, no company twice, at most FORM_PEERS_MAX; a map peer stored with
// from 'map', its link id and its evidence, the agent's marked from this session's research; a company both sourced kept
// once, as the map's, with the agent's finding beside it; a peer the list or the cap leaves out recorded in `dropped` with
// the reason; the form says which peers the map confirmed and which this session's research confirmed (both, for one
// both sourced; a link due for re-check says so); FORM_COMPLETE_NEEDS_PEERS stays false. And the next check date: the map's peers count,
// before it is set, and every peer of the agent's on the field before the merge still counts, kept or left out by the
// cap — so the map can only move the date earlier (the founder's ruling); with no map the date is exactly as before.

import { describe, it, expect } from 'vitest';
import { settleFormStep, peersWithMapOf, nextCheckSymbolsOf, openingFormOf, displayNameOf, labelOf } from './form.js';
import { nextCheckOf } from './formSchedule.js';
import { peerMapPeersOf, OFF_LIST_REASON } from './peerMap.js';
import { gameUniverse } from './companies.js';
import { RESEARCH_SESSION_UNIVERSE } from './sessionUniverse.js';
import { FORM_PEERS_MAX, FORM_COMPLETE_NEEDS_PEERS } from '../../../src/constants/sharedResearch.js';

const TODAY = '2026-12-11'; // a Friday: the fifth session after it is Friday 18 Dec
const NOW = '2026-12-11T20:00:00.000Z';
const agentPeer = (symbol, relation = 'competitor', n = 2) => ({ symbol, name: displayNameOf(symbol), relation, why: `${displayNameOf(symbol)} moves with the stock.`, findingId: `f-${n}` });
const mapOf = (symbol, universe = gameUniverse) => peerMapPeersOf(symbol, { universe, todayEt: TODAY });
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
        symbol: 'MSFT', name: msft.name, relation: 'customer', from: 'map', linkId: 'ai-data-center-electricity/CEG/power-crane-ppa', link: msft.link, quote: msft.quote,
        url: msft.url, publishedDate: '2024-09-20', namedAs: null, expiresOn: '2027-01-08', dueForRecheck: false, research: null,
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
  it('both of Walmart\'s map peers sourced by the agent too (the research list): both kept once, both sources named, filled', () => {
    const field = peersWithMapOf(fieldOf([agentPeer('GIS', 'supplier', 2), agentPeer('MKC', 'supplier', 3)]), mapOf('WMT', RESEARCH_SESSION_UNIVERSE), choiceOf('WMT'));
    expect(field.items.map((p) => [p.symbol, p.from, p.research])).toEqual([['GIS', 'map', { relation: 'supplier', why: agentPeer('GIS').why, findingId: 'f-2' }], ['MKC', 'map', { relation: 'supplier', why: agentPeer('MKC').why, findingId: 'f-3' }]]);
    expect(field.dropped).toEqual([]);
    expect(field.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(agentPeer('GIS'))} and ${labelOf(agentPeer('MKC'))}.`);
    expect(field).toMatchObject({ state: 'filled', reason: null });
  });
  it('a map peer whose link is past its date: kept, and the line says its link is due for re-check', () => {
    const due = peerMapPeersOf('CEG', { universe: gameUniverse, todayEt: '2027-01-09' });
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)]), due, choiceOf('CEG'));
    expect(field.items.map((p) => [p.symbol, p.dueForRecheck])).toEqual([['MSFT', true], ['ETN', undefined]]);
    expect(field.confirmed).toBe(`The peer map confirmed ${labelOf(due.peers[0])} (its link is due for re-check). This session's research confirmed ${labelOf(agentPeer('ETN'))}.`);
    const both = peersWithMapOf(fieldOf([agentPeer('MSFT', 'customer', 2)]), due, choiceOf('CEG'));
    expect(both.confirmed).toBe(`The peer map and this session's research confirmed ${labelOf(due.peers[0])} (its link is due for re-check).`);
  });
  it('a map peer off the session\'s list is recorded in dropped, from the map, with its link id and the reason', () => {
    const map = mapOf('WMT');
    const field = peersWithMapOf(fieldOf([]), map, choiceOf('WMT'));
    expect(field.items.map((p) => [p.symbol, p.relation, p.from])).toEqual([['GIS', 'supplier', 'map']]);
    expect(field.dropped).toEqual([{ name: displayNameOf('MKC'), symbol: 'MKC', reason: OFF_LIST_REASON, from: 'map', linkId: 'retail/MKC/retail-mkc-wmt' }]);
  });
  it('more map peers than the cap: the fourth recorded in dropped, from the map; every agent peer left out by the cap', () => {
    const base = mapOf('CEG').peers[0];
    const map = { peers: ['MSFT', 'GOOGL', 'AMZN', 'ORCL'].map((symbol, i) => ({ ...base, symbol, name: displayNameOf(symbol), linkId: `link-${i}` })), offList: [] };
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)]), map, choiceOf('CEG'));
    expect(field.items.map((p) => p.symbol)).toEqual(['MSFT', 'GOOGL', 'AMZN']);
    expect(field.dropped.map((d) => [d.symbol, d.from, d.reason, d.linkId ?? null])).toEqual([
      ['ORCL', 'map', 'Only three peers are kept.', 'link-3'],
      ['ETN', 'research', 'Only three peers are kept.', null],
    ]);
  });
  it('the agent\'s earlier dropped entries stay, first, each now marked from the research', () => {
    const earlier = { name: 'Acme', symbol: null, reason: 'It is not on this session\'s stock list.' };
    const field = peersWithMapOf(fieldOf([agentPeer('ETN', 'supplier', 2)], { dropped: [earlier] }), mapOf('WMT'), choiceOf('WMT'));
    expect(field.dropped[0]).toEqual({ ...earlier, from: 'research' });
    expect(field.dropped.map((d) => d.symbol)).toEqual([null, 'MKC']);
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
