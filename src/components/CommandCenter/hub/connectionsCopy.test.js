// src/components/CommandCenter/hub/connectionsCopy.test.js
//
// The Connections screens' words, TO THE LETTER. Each line is typed here from the list the founder approved as written on Dec 30, 2026, 12:58 AM CT, and
// the first screen's four names from the card of Jan 1, 2027, 5:08 PM CT, never read from the table. A changed word is a new approval, and both files
// change with it.

import { describe, expect, it } from 'vitest';
import { CONNECTIONS_COPY as C } from './connectionsCopy';
import { KINDS } from './connectionsModel';
import { CONNECTIONS_TAB_NAME } from './hubCopy';

/** Every line of the table, each function called with what a screen hands it. */
const said = (value, path = '') => {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') return [[path, value]];
  return Object.entries(value).flatMap(([key, one]) => said(one, path ? `${path}.${key}` : key));
};

describe('the fifteen approved lines', () => {
  it.each([
    [1, CONNECTIONS_TAB_NAME, 'Connections'],
    [2, C.start.title, 'Pick a place to start'],
    [3, C.start.lead, 'See what is tied to it, one step at a time.'],
    [4, C.allPlaces, 'All places'],
    [5, C.groups.needs, 'What this needs'],
    [6, C.groups.boughtBy, 'Who buys this'],
    [7, C.groups.goesWith, 'What goes with this'],
    [8, C.tied(11, 'Chips'), '11 things are tied to chips. Tap one to see how.'],
    [9, C.tied(1, 'Chips'), 'One thing is tied to chips. Tap it to see how.'],
    [10, C.companies.smaller, 'Smaller companies first'],
    [11, C.companies.bigNames(['Nvidia', 'Broadcom', 'AMD']), 'Big names: Nvidia, Broadcom, AMD'],
    [12, C.companies.onlyBig, 'Only big names here'],
    [13, C.around(6), 'See the 6 things around it'],
    [14, C.direction, 'Make it my direction'],
    [15, C.back('Chips'), 'Back to chips'],
  ])('%i', (_, line, approved) => expect(line).toBe(approved));

  it('a place\'s name has a small first letter inside a sentence, and only the first', () => {
    expect(C.tied(3, 'Factory robots')).toBe('3 things are tied to factory robots. Tap one to see how.');
    expect(C.back('Chip-making machines')).toBe('Back to chip-making machines');
  });
});

describe('the names of the first screen\'s groups', () => {
  it('the four approved ones, letter for letter', () => {
    const { everyday, ...approved } = C.kinds;
    expect(approved).toEqual({ computers: 'Computers', chipmaking: 'Making chips', power: 'Power and building', materials: 'Raw materials' });
    expect(everyday).toBe('Everyday life');
  });

  it('each group has one, and exactly those with an approved one may show', () => {
    expect(KINDS.map(({ id }) => id)).toEqual(Object.keys(C.kinds));
    expect(KINDS.filter(({ isApproved }) => isApproved).map(({ id }) => C.kinds[id])).toEqual(['Computers', 'Making chips', 'Power and building', 'Raw materials']);
  });
});

describe('what is not approved', () => {
  it('two names, for a screen reader alone: the way above the map, and the tick', () => {
    expect(C.spoken).toEqual({ way: 'Your walk so far', seen: 'seen' });
  });

  it('the table holds these and no other line', () => {
    expect(said(C).map(([path]) => path)).toEqual([
      'start.title', 'start.lead', 'kinds.computers', 'kinds.chipmaking', 'kinds.power', 'kinds.materials', 'kinds.everyday', 'allPlaces', 'groups.needs', 'groups.boughtBy', 'groups.goesWith', 'tied', 'companies.smaller', 'companies.bigNames', 'companies.onlyBig',
      'around', 'direction', 'back', 'spoken.way', 'spoken.seen',
    ]);
  });

  it('nothing of what the words file leaves for later', () => {
    const handed = { tied: [[1, 'Chips'], [2, 'Chips']], 'companies.bigNames': [[['Nvidia']]], around: [[2]], back: [['Chips']] };
    const all = said(C).flatMap(([path, line]) => (typeof line === 'function' ? handed[path].map((args) => line(...args)) : line)).join(' ');
    for (const later of ['Nobody has looked', 'Look around', 'looks left', 'is looking', 'Nothing with a source', 'came from this direction', 'From your walk', 'what else is tied']) expect(all).not.toContain(later);
  });
});
