// src/services/directionPlansService.cameFrom.test.js
//
// The Plans tab's client, for the two facts a row began to carry with plain plan ideas, Part A (the plan thread's go of 27 Dec 2026): where a
// plan came from (`cameFrom`) and what its company sells (`sells`). The screen makes the plan's opening sentence from them (hub/
// planBoardModel.js openingOf). The reader takes each field by its own name, so one it does not name is dropped without a word: this file
// holds that both are named. What is read here is made by the server's own functions (row.js), never written out by hand, and the closed
// list is walked from the server's, so the two sides cannot drift. Every row, name and id is made up.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../utils/fetchWithAuth', () => ({ fetchWithAuth: async () => { throw new Error('test: this file asks the network for nothing'); } }));

import { plansViewOf } from './directionPlansService';
import { PLANS_ANSWERS } from '../components/CommandCenter/__fixtures__/plansFixtures';
import { CAME_FROM_KINDS, PLAN_ROW_SCHEMA, chooseRowOf, followedRowOf } from '../../api/_utils/directionPlans/row.js';

const NOW = '2026-12-17T15:00:00.000Z';
const TODAY = { nowMs: Date.parse(NOW), todayEt: '2026-12-17' };
const SELLS = 'It sells switchgear.';
const storedRow = (over = {}) => ({
  schema: PLAN_ROW_SCHEMA, lead: 'research', day: '2026-12-17', at: NOW, symbol: 'ETN', name: 'Eaton', idea: SELLS, direction: 'Power for data centers', nextCheck: '2026-12-24',
  cameFrom: { kind: 'area', offerId: null }, sells: SELLS, ...over,
});
const PLAN = { planId: 'p-1', rev: 1, status: 'following', choice: { symbol: 'ETN', name: 'Eaton' }, nextCheck: { date: '2026-12-24' }, health: { state: 'not_checked' }, story: [], createdAt: NOW };
const sentChoose = (row) => chooseRowOf({ sessionId: 's-1', row, ...TODAY });
const sentFollowed = (row) => followedRowOf({ plan: PLAN, row, ...TODAY });
const rowsRead = (...rows) => plansViewOf({ ...PLANS_ANSWERS.empty, rows, counts: { toChoose: rows.length, following: 0, max: 5 } }).rows;

it('the closed list is the server\'s own, no more and no less: the reader keeps no code that the server never sends', () => {
  const source = readFileSync(fileURLToPath(new URL('./directionPlansService.js', import.meta.url)), 'utf8');
  const listOf = (name) => JSON.parse(source.match(new RegExp(`^const ${name} = (\\[[^\\]]*\\]);`, 'm'))[1].replaceAll("'", '"'));
  expect(listOf('CAME_FROM_KINDS')).toEqual([...CAME_FROM_KINDS]);
});

describe('where a plan came from and what its company sells, as they are read', () => {
  it.each(CAME_FROM_KINDS)('%s, on a row of either kind, from the server\'s own answers', (kind) => {
    const cameFrom = { kind, offerId: kind === 'offered' ? 'made-up-area' : null };
    const row = storedRow({ cameFrom });
    // the server sends it as kept
    expect([sentChoose(row).cameFrom, sentFollowed(row).cameFrom]).toEqual([cameFrom, cameFrom]);
    expect(rowsRead(sentChoose(row), sentFollowed(row)).map((x) => [x.kind, x.cameFrom, x.sells, x.direction])).toEqual([
      ['choose', cameFrom, SELLS, 'Power for data centers'], ['followed', cameFrom, SELLS, 'Power for data centers'],
    ]);
  });

  it('no line on what the company sells: none, and never the row\'s `idea` in its place', () => {
    const [read] = rowsRead(sentChoose(storedRow({ sells: null, idea: 'Will orders keep rising?' })));
    expect([read.sells, read.idea]).toEqual([null, 'Will orders keep rising?']);
    for (const odd of [undefined, '', '   ', 7, ['It sells.'], { text: 'It sells.' }]) expect(rowsRead({ ...sentChoose(storedRow()), sells: odd })[0].sells, JSON.stringify(odd)).toBeNull();
  });

  it('a row from a server that sends neither, and a plan followed before rows were stored: neither is read, and the row is read all the same', () => {
    const { cameFrom: _from, sells: _sells, ...older } = sentChoose(storedRow());
    expect(rowsRead(older)[0]).toMatchObject({ kind: 'choose', symbol: 'ETN', cameFrom: null, sells: null, direction: 'Power for data centers' });
    expect(sentFollowed(null)).toMatchObject({ cameFrom: null, sells: null });
    expect(rowsRead(sentFollowed(null))[0]).toMatchObject({ kind: 'followed', symbol: 'ETN', cameFrom: null, sells: null });
  });

  it('a code this build has no words for, or anything that is not the two names: none; an id that is not text: no id', () => {
    for (const odd of [{ kind: 'elsewhere', offerId: null }, { kind: 'toString', offerId: null }, { offerId: 'made-up-area' }, 'offered', ['offered', 'made-up-area'], 1, null]) {
      expect(rowsRead({ ...sentChoose(storedRow()), cameFrom: odd })[0], JSON.stringify(odd)).toMatchObject({ cameFrom: null, direction: 'Power for data centers' });
    }
    for (const offerId of [undefined, null, '', 7, ['made-up-area'], { id: 'made-up-area' }]) {
      expect(rowsRead({ ...sentChoose(storedRow()), cameFrom: { kind: 'offered', offerId } })[0].cameFrom, JSON.stringify(offerId)).toEqual({ kind: 'offered', offerId: null });
    }
    // and nothing sent beside the two names is kept
    expect(rowsRead({ ...sentChoose(storedRow()), cameFrom: { kind: 'offered', offerId: 'made-up-area', text: 'A made-up area', sectors: ['XLK'] } })[0].cameFrom).toEqual({ kind: 'offered', offerId: 'made-up-area' });
  });
});
