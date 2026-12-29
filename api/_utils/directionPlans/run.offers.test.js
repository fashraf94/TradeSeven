// api/_utils/directionPlans/run.offers.test.js
//
// THE RUN'S LOOKUPS IN THE CATALOGUE, BEHIND ITS SWITCH (run.js runOfferOf and runOffersOf; the mount of 28 Dec 2026):
//   ruling 1   with the switch off, "an offer's id refused"; an older row's answer is today's
//   ruling 3   "a start by an offer's id finds its words through the catalogue's own lookup over the whole catalogue"
//   ruling 4   "a start by its id is refused as unknown": a held entry
//   the go, 1.3   an older plan's text match: "all 36, the held one too. It stays empty while the switch is off."
// The switch is turned by a mock, for this file. The words are the catalogue's own.

import { describe, it, expect, vi, beforeEach } from 'vitest';

const state = vi.hoisted(() => ({ on: true }));
vi.mock('../offeredDirections/mode.js', () => ({ isOn: (m) => m === 'on', offeredDirectionsIsOn: () => state.on }));

import { runOfferOf, runOffersOf } from './run.js';
import { planRowOf, rowViewOf } from './row.js';
import { offeredTextOf } from '../offeredDirections/catalogue.js';
import { CATALOGUE } from '../offeredDirections/lines.js';
import { HELD_IDS } from '../offeredDirections/model.js';

const NOT_IDS = ['offer-1', 'toString', '__proto__', 'constructor', '', ' streaming-video', null, undefined, 7, {}, ['cybersecurity-software']];
beforeEach(() => { state.on = true; });

/** An older row: stored before plain plan ideas, so it keeps only the words its run began with. */
function olderRow(direction) {
  const form = {
    state: 'complete', input: { read: 'sentence', text: direction }, route: { state: 'read', kind: 'direction' },
    choice: { symbol: 'TDWR', name: 'Tidewater Pumps', by: 'agent', fromContext: false }, candidates: [{ symbol: 'TDWR', name: 'Tidewater Pumps', sells: 'It sells pumps.' }],
    fields: { question: { state: 'filled', text: 'Will it hold?' }, wrongIf: { state: 'filled', text: 'A made-up test.', check: 'news' }, nextCheck: { state: 'filled', date: '2026-12-30', earningsWithin15: [] } },
  };
  const { cameFrom: _none, sells: _nor, ...row } = planRowOf({ form, findings: [], urls: new Map(), night: null, nowIso: '2026-12-23T15:00:00.000Z' });
  return row;
}
const cameFrom = (direction) => rowViewOf(olderRow(direction), { todayEt: '2026-12-23' }).cameFrom;

describe('the switch on', () => {
  it('each of the 35 on offer finds its own words, whatever night it was offered on; the held one and any other id finds none', () => {
    expect(CATALOGUE.map((e) => [e.id, runOfferOf(e.id)])).toEqual(CATALOGUE.map((e) => [e.id, HELD_IDS.includes(e.id) ? null : e.text]));
    expect(CATALOGUE.filter((e) => runOfferOf(e.id) === null).map((e) => e.id)).toEqual(['streaming-video']);
    // the held one's words are still there to be found: only a start is refused them
    expect(offeredTextOf('streaming-video')).toBe(CATALOGUE.find((e) => e.id === 'streaming-video').text);
    for (const id of NOT_IDS) expect(runOfferOf(id), String(id)).toBeNull();
  });
  it('an older plan whose words are exactly one of the 36 texts is that offer, the held one too', () => {
    expect(runOffersOf()).toEqual(CATALOGUE.map(({ id, text }) => ({ id, text })));
    for (const { id, text } of CATALOGUE) expect(cameFrom(text), id).toEqual({ kind: 'offered', offerId: id });
    expect(cameFrom(`${CATALOGUE[0].text} in Texas`)).toEqual({ kind: 'area', offerId: null });
  });
});

describe('the switch off', () => {
  it('no id finds words, and no older plan is matched to an offer: each reads as typed words, as today', () => {
    state.on = false;
    for (const id of [...CATALOGUE.map((e) => e.id), ...NOT_IDS]) expect(runOfferOf(id), String(id)).toBeNull();
    expect(runOffersOf()).toEqual([]);
    for (const { id, text } of CATALOGUE) expect(cameFrom(text), id).toEqual({ kind: 'area', offerId: null });
  });
});
