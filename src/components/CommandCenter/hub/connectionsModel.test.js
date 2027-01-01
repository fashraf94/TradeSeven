// src/components/CommandCenter/hub/connectionsModel.test.js
//
// Connections — what a place has around it, and the walk, on a small world made here (connectionsModel.js). The sample the screens are built on has its
// own rows in connectionsData.test.js.

import { describe, expect, it } from 'vitest';
import {
  AT_FIRST, GROUPS, ROWS_TO_START, THINGS_TO_WALK, close, endWay, groupsIn, middleOf, openRowOf, pageDayOf, placeOf, press, rowsOf, shownGroupOf, startsOf, turnTo, walkTo,
} from './connectionsModel';

const row = (to) => ({ to, say: `On ${to}.`, fact: 'A fact.', source: 'Someone', day: '2026-05-06', url: 'https://example.com' });
const place = (id, { needs = [], boughtBy = [], goesWith = [] } = {}) => ({ id, name: id, needs: needs.map(row), boughtBy: boughtBy.map(row), goesWith: goesWith.map(row) });

const WORLD = [
  place('mill', { needs: ['river', 'iron'], boughtBy: ['town'], goesWith: ['bakery'] }),
  place('river', { goesWith: ['mill'] }),
  place('iron', { boughtBy: ['mill', 'town'] }),
  place('town', { needs: ['mill', 'iron'], goesWith: ['ghost'] }),
  place('ghost'),
  place('bakery', { needs: ['mill'], boughtBy: ['town'], goesWith: ['river'] }),
];
const tosOf = (id) => rowsOf(WORLD, id).map((r) => [r.group, r.to]);

describe('a place\'s rows', () => {
  it('the three groups, in the file\'s order, each row as it is and with its group', () => {
    expect(GROUPS).toEqual(['needs', 'boughtBy', 'goesWith']);
    expect(tosOf('mill')).toEqual([['needs', 'river'], ['needs', 'iron'], ['boughtBy', 'town'], ['goesWith', 'bakery']]);
    expect(rowsOf(WORLD, 'river')).toEqual([{ ...row('mill'), group: 'goesWith' }]);
    expect(groupsIn(rowsOf(WORLD, 'iron'))).toEqual(['boughtBy']);
  });

  it('a place with no row of its own is on no map: a row that leads there is left out, wherever it stands', () => {
    expect(placeOf(WORLD, 'town').goesWith.map((r) => r.to)).toEqual(['ghost']);
    expect(tosOf('town')).toEqual([['needs', 'mill'], ['needs', 'iron']]);
    expect(WORLD.flatMap(({ id }) => tosOf(id)).map(([, to]) => to)).not.toContain('ghost');
  });

  it('a place whose rows all lead to such places has none either, and shows nowhere itself, however long the chain is', () => {
    const chain = [place('a', { needs: ['b', 'c'] }), place('b', { needs: ['d'] }), place('c', { needs: ['a'] }), place('d', { boughtBy: ['e'] }), place('e')];
    expect(chain.map(({ id }) => rowsOf(chain, id).map((r) => r.to))).toEqual([['c'], [], ['a'], [], []]);
  });

  it('a place that is not in the file has none, and a row that leads to one is left out', () => {
    expect(rowsOf(WORLD, 'nowhere')).toEqual([]);
    expect(rowsOf([place('a', { needs: ['gone', 'b'] }), place('b', { needs: ['a'] })], 'a').map((r) => r.to)).toEqual(['b']);
  });
});

describe('a source\'s day', () => {
  it('is the page\'s own day with its year, in every month and on any computer\'s clock: the text is read, not moved through a time zone', () => {
    expect(['2026-05-06', '2027-01-01', '2024-09-20', '2026-12-31', '2028-02-29'].map(pageDayOf)).toEqual(['May 6, 2026', 'Jan 1, 2027', 'Sep 20, 2024', 'Dec 31, 2026', 'Feb 29, 2028']);
  });
});

describe('"All places" holds the places with three rows or more', () => {
  it('three is the number', () => expect(ROWS_TO_START).toBe(3));

  it('in the file\'s order: one with exactly three is there; one with two, with one and with none is not', () => {
    expect(WORLD.map(({ id }) => [id, rowsOf(WORLD, id).length])).toEqual([['mill', 4], ['river', 1], ['iron', 2], ['town', 2], ['ghost', 0], ['bakery', 3]]);
    expect(startsOf(WORLD).map(({ id }) => id)).toEqual(['mill', 'bakery']);
  });

  it('a row counts only where it is drawn: three in the file, one of them to a place with none, are two', () => {
    const town = placeOf(WORLD, 'town');
    expect(town.needs.length + town.boughtBy.length + town.goesWith.length).toBe(3);
    expect(startsOf(WORLD)).not.toContain(town);
  });

  it('a place with one or two is still a stop on another\'s map, with the rows it has', () => {
    expect(tosOf('mill').map(([, to]) => to)).toEqual(expect.arrayContaining(['river', 'iron']));
    expect([rowsOf(WORLD, 'river').length, rowsOf(WORLD, 'iron').length]).toEqual([1, 2]);
    // One thing around it is where the player came from, so it is not walked to; two are.
    expect(THINGS_TO_WALK).toBe(2);
  });
});

describe('the walk', () => {
  const start = walkTo(AT_FIRST, 'mill');
  const on = walkTo(start, 'bakery');

  it('nothing picked: no place in the middle, and nothing seen', () => {
    expect([middleOf(AT_FIRST), AT_FIRST.seen, AT_FIRST.open, AT_FIRST.group]).toEqual([null, [], null, null]);
    expect(Object.isFrozen(AT_FIRST)).toBe(true);
  });

  it('a step adds the place to the way, puts it in the middle and marks it seen, with no stop open', () => {
    expect(start).toEqual({ way: ['mill'], open: null, group: null, seen: ['mill'] });
    expect(walkTo({ ...start, open: 'bakery', group: 'goesWith' }, 'bakery')).toEqual({ way: ['mill', 'bakery'], open: null, group: null, seen: ['mill', 'bakery'] });
    expect(middleOf(on)).toBe('bakery');
  });

  it('a place already on the way is gone back to: the later ones fall away, and their ticks stay', () => {
    const far = walkTo(walkTo(on, 'town'), 'iron');
    expect(far.way).toEqual(['mill', 'bakery', 'town', 'iron']);
    expect(walkTo(far, 'bakery')).toEqual({ way: ['mill', 'bakery'], open: null, group: null, seen: ['mill', 'bakery', 'town', 'iron'] });
  });

  it('"All places" ends the way and keeps the ticks; the next one starts a new way', () => {
    const ended = endWay({ ...on, open: 'town', group: 'boughtBy' });
    expect(ended).toEqual({ way: [], open: null, group: null, seen: ['mill', 'bakery'] });
    expect(walkTo(ended, 'mill')).toEqual({ way: ['mill'], open: null, group: null, seen: ['mill', 'bakery'] });
  });

  it('a stop opens with a press and closes with the next; another one takes its place', () => {
    const rows = rowsOf(WORLD, 'mill');
    const open = press(start, rows[0]);
    expect([open.open, open.group]).toEqual(['river', 'needs']);
    expect(openRowOf(open, rows)).toEqual(rows[0]);
    expect(press(open, rows[0])).toEqual({ ...open, open: null });
    expect([press(open, rows[3]).open, press(open, rows[3]).group]).toEqual(['bakery', 'goesWith']);
    expect(close(open)).toEqual({ ...open, open: null });
    // Opening one is not being there: no tick.
    expect(open.seen).toEqual(['mill']);
    expect(openRowOf(start, rows)).toBeNull();
  });

  it('a phone shows the group asked for, and the first that has a row where that one has none', () => {
    const rows = rowsOf(WORLD, 'mill');
    expect(shownGroupOf(start, rows)).toBe('needs');
    expect(shownGroupOf(turnTo(start, 'goesWith'), rows)).toBe('goesWith');
    expect(shownGroupOf(turnTo(start, 'needs'), rowsOf(WORLD, 'iron'))).toBe('boughtBy');
    expect(shownGroupOf(start, [])).toBeNull();
  });

  it('no step changes the walk it was handed', () => {
    const held = Object.freeze({ way: Object.freeze(['mill']), open: 'river', group: 'needs', seen: Object.freeze(['mill']) });
    const rows = rowsOf(WORLD, 'mill');
    expect(() => [walkTo(held, 'bakery'), walkTo(held, 'mill'), press(held, rows[1]), close(held), turnTo(held, 'boughtBy'), endWay(held)]).not.toThrow();
    expect(held).toEqual({ way: ['mill'], open: 'river', group: 'needs', seen: ['mill'] });
  });
});
