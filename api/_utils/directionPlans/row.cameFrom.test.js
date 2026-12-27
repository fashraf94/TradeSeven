// api/_utils/directionPlans/row.cameFrom.test.js
//
// WHERE A PLAN CAME FROM, AND WHAT ITS COMPANY SELLS: the two facts a row keeps for the sentence a plan opens with (plain plan
// ideas, Part A). The plan thread's go of 27 Dec 2026:
//   D1  "Build the id's keeping now (`offerId` beside `run`, as `startedFrom` is; only an id the catalogue holds is stored), so
//        the mount only fills the list."
//   D2  "The sentence is made on the screen when it is drawn, from the row's stored facts (`cameFrom`, `sells`). Never stored,
//        never on the server."
//   D3  "The under-line is drawn only when it truly is the "sells" line."
//   Item 6, an older plan: "an exact catalogue match gives that opening, else typed text gives the typed-area line, else today's
//        line. Skip the extra field."
// The offers are the run's own list (run.js), which is empty until the catalogue is mounted: this file hands it two made-up
// offers, so the rows that need an offer have one. Every sentence, name and id below is made up.

import { describe, it, expect, vi } from 'vitest';

const offers = vi.hoisted(() => ({ list: [{ id: 'made-up-area', text: 'A made-up area' }, { id: 'another-area', text: 'Another area' }] }));
vi.mock('./run.js', async (importOriginal) => ({ ...(await importOriginal()), runOffersOf: () => offers.list }));

import { CAME_FROM_KINDS, cameFromOf, sellsOf, ideaOf, planRowOf, rowViewOf, chooseRowOf, followedRowOf } from './row.js';

const NOW = '2026-12-23T15:00:00.000Z';
const TODAY = '2026-12-23';
const SELLS = 'It sells pumps to city water works.';
const QUESTION = 'Will cities keep replacing old pumps?';

const formOf = ({ read = 'sentence', text = 'Cities are replacing old pumps.', route = 'direction', sells = SELLS, ...over } = {}) => ({
  state: 'complete',
  input: { read, text },
  ...(route === undefined ? {} : { route: { state: 'read', kind: route } }),
  choice: { symbol: 'TDWR', name: 'Tidewater Pumps', by: 'agent', fromContext: false },
  candidates: [{ symbol: 'OTHR', name: 'Another Maker', sells: 'It sells something else.' }, { symbol: 'TDWR', name: 'Tidewater Pumps', ...(sells === null ? {} : { sells }) }],
  fields: { question: { state: 'filled', text: QUESTION }, wrongIf: { state: 'filled', text: 'A made-up test.', check: 'news' }, nextCheck: { state: 'filled', date: '2026-12-30', earningsWithin15: [] } },
  ...over,
});
const stored = (form = {}, args = {}) => planRowOf({ form: formOf(form), findings: [], urls: new Map(), night: null, nowIso: NOW, ...args });
const view = (row) => rowViewOf(row, { todayEt: TODAY });

describe('where a plan came from, on the stored row', () => {
  it('the four codes, pinned', () => {
    expect(CAME_FROM_KINDS).toEqual(['offered', 'thought', 'area', 'company']);
    expect(Object.isFrozen(CAME_FROM_KINDS)).toBe(true);
  });

  // The whole table: how the words were read (a sentence or a ticker) by how the read step routed them, with and without an offer's id.
  it.each([
    ['a sentence routed as an idea', { read: 'sentence', route: 'idea' }, 'thought'],
    ['a sentence routed as an area', { read: 'sentence', route: 'direction' }, 'area'],
    ['a sentence routed to one company', { read: 'sentence', route: 'one_company' }, 'company'],
    ['a sentence with no route (a form that was never read)', { read: 'sentence', route: undefined }, 'area'],
    ['a sentence with a route this build does not know', { read: 'sentence', route: 'something_new' }, 'area'],
    ['a ticker', { read: 'ticker', text: 'TDWR', route: undefined }, 'company'],
    ['a ticker, whatever its route says', { read: 'ticker', text: 'TDWR', route: 'idea' }, 'company'],
    ['a sentence with no words', { read: 'sentence', text: '', route: 'idea' }, 'company'],
  ])('%s: %j is "%s"; with an offer\'s id it is "offered" and keeps the id', (_name, form, kind) => {
    expect(cameFromOf(formOf(form))).toEqual({ kind, offerId: null });
    expect(stored(form).cameFrom).toEqual({ kind, offerId: null });
    expect(cameFromOf(formOf(form), 'made-up-area')).toEqual({ kind: 'offered', offerId: 'made-up-area' });
    expect(stored(form, { offerId: 'made-up-area' }).cameFrom).toEqual({ kind: 'offered', offerId: 'made-up-area' });
  });

  it('an id that is no short plain string is no id: the row says what the words were', () => {
    for (const offerId of [null, undefined, '', 7, true, {}, ['made-up-area'], 'x'.repeat(81)]) {
      expect(stored({ route: 'idea' }, { offerId }).cameFrom, String(offerId)).toEqual({ kind: 'thought', offerId: null });
    }
    expect(stored({ route: 'idea' }, { offerId: 'x'.repeat(80) }).cameFrom.kind).toBe('offered');
  });

  it('no form at all gives a company, and never throws', () => {
    for (const form of [null, undefined, {}, { input: null }, { input: { read: 'sentence' } }]) expect(cameFromOf(form)).toEqual({ kind: 'company', offerId: null });
  });
});

describe('what the company sells, on the stored row', () => {
  it('the chosen company\'s own line, never another candidate\'s; null when it has none, while `idea` falls back to the question as before', () => {
    expect([sellsOf(formOf()), ideaOf(formOf())]).toEqual([SELLS, SELLS]);
    expect([stored().sells, stored().idea]).toEqual([SELLS, SELLS]);
    expect([sellsOf(formOf({ sells: null })), ideaOf(formOf({ sells: null }))]).toEqual([null, QUESTION]);
    expect([stored({ sells: null }).sells, stored({ sells: null }).idea]).toEqual([null, QUESTION]);
    expect([stored({ sells: '' }).sells, stored({ sells: '' }).idea]).toEqual([null, QUESTION]);
    // no candidates at all (a ticker's form)
    expect([sellsOf(formOf({ candidates: undefined })), ideaOf(formOf({ candidates: undefined }))]).toEqual([null, QUESTION]);
    expect(sellsOf(null)).toBeNull();
  });
});

describe('the two facts as the screen reads them', () => {
  it('a row that keeps them: handed on as kept', () => {
    expect(view(stored({ route: 'idea' }))).toMatchObject({ cameFrom: { kind: 'thought', offerId: null }, sells: SELLS });
    expect(view(stored({ route: 'direction', sells: null }))).toMatchObject({ cameFrom: { kind: 'area', offerId: null }, sells: null });
    expect(view(stored({ read: 'ticker', text: 'TDWR' }))).toMatchObject({ cameFrom: { kind: 'company', offerId: null } });
    expect(view(stored({}, { offerId: 'made-up-area' }))).toMatchObject({ cameFrom: { kind: 'offered', offerId: 'made-up-area' } });
    // an id the list no longer holds is still the row's own: the row is never read against the list once it says where it came from
    expect(view(stored({}, { offerId: 'gone-since' })).cameFrom).toEqual({ kind: 'offered', offerId: 'gone-since' });
  });

  it('a row kept with something else in their place: read as an older row would be, never thrown on', () => {
    const row = stored({ route: 'idea' });
    expect(view({ ...row, cameFrom: { kind: 'offered', offerId: '' } }).cameFrom).toEqual({ kind: 'area', offerId: null });
    expect(view({ ...row, direction: null, cameFrom: { kind: 'offered', offerId: 7 } }).cameFrom).toEqual({ kind: 'company', offerId: null });
    expect(view({ ...row, cameFrom: { kind: 'thought', offerId: 'made-up-area' } }).cameFrom).toEqual({ kind: 'thought', offerId: null });
    expect(view({ ...row, sells: 7 }).sells).toBeNull();
    for (const cameFrom of [null, 'offered', 7, [], { kind: 'somewhere' }, {}]) expect(view({ ...row, cameFrom }).cameFrom, JSON.stringify(cameFrom)).toEqual({ kind: 'area', offerId: null });
  });

  // An older row: stored before this build, so it keeps neither fact (the plan thread's ruling on item 6).
  const older = (over = {}) => {
    const { cameFrom: _none, sells: _nor, ...row } = stored({ route: 'idea' });
    return { ...row, ...over };
  };
  it('an older row whose words are exactly an offer\'s text is that offer; any other typed words are an area; no typed words, a company', () => {
    expect(view(older({ direction: 'A made-up area' })).cameFrom).toEqual({ kind: 'offered', offerId: 'made-up-area' });
    expect(view(older({ direction: 'Another area' })).cameFrom).toEqual({ kind: 'offered', offerId: 'another-area' });
    // exactly: not a part of it, not in another case, not with a space more
    for (const direction of ['A made-up area.', 'a made-up area', 'A made-up area ', 'A made-up', 'Cities are replacing old pumps.']) {
      expect(view(older({ direction })).cameFrom, direction).toEqual({ kind: 'area', offerId: null });
    }
    for (const direction of [null, undefined, '']) expect(view(older({ direction })).cameFrom, String(direction)).toEqual({ kind: 'company', offerId: null });
  });
  it('an older row has no "sells" line: its `idea` may be the form\'s question, so nothing is said to be that line', () => {
    expect(view(older())).toMatchObject({ sells: null, idea: SELLS });
  });
  it('until the catalogue is mounted the list is empty, and no older row matches an offer', () => {
    const kept = offers.list;
    offers.list = [];
    try {
      expect(view(older({ direction: 'A made-up area' })).cameFrom).toEqual({ kind: 'area', offerId: null });
    } finally {
      offers.list = kept;
    }
  });

  it('both kinds of row carry them; a plan followed before rows were stored has neither', () => {
    const row = stored({ route: 'idea' });
    expect(chooseRowOf({ sessionId: 's-1', row, nowMs: Date.parse(NOW), todayEt: TODAY })).toMatchObject({ kind: 'choose', cameFrom: { kind: 'thought', offerId: null }, sells: SELLS });
    const plan = { planId: 's-1', rev: 1, status: 'following', choice: { symbol: 'TDWR', name: 'Tidewater Pumps' }, story: [], nextCheck: { date: '2026-12-30' } };
    expect(followedRowOf({ plan, row, nowMs: Date.parse(NOW), todayEt: TODAY })).toMatchObject({ kind: 'followed', cameFrom: { kind: 'thought', offerId: null }, sells: SELLS });
    expect(followedRowOf({ plan, row: null, nowMs: Date.parse(NOW), todayEt: TODAY })).toMatchObject({ kind: 'followed', cameFrom: null, sells: null, idea: null, direction: null });
  });

  it('no sentence of ours is on either: the row keeps a code, an id and the company\'s own line', () => {
    const text = JSON.stringify([stored({}, { offerId: 'made-up-area' }), view(stored({}, { offerId: 'made-up-area' }))]);
    for (const words of ['If ', 'You said', 'You asked about', 'does more business', 'sells more']) expect(text, words).not.toContain(words);
  });
});
