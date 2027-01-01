// src/components/CommandCenter/hub/slidingRow.test.js
//
// The row of six (slidingRow.js): the open tab is brought into view by the row's own `scrollLeft`, once for each tab and each width, so a row that the
// player slides stays where they leave it. The row is a stand-in with the places a browser would give; how it looks was measured in one.

import { describe, expect, it, vi } from 'vitest';
import { C } from './hubStyle';
import { bringOpenTab, slidingRowStyle, slidingTabStyle } from './slidingRow';

const WIDTHS = [70, 90, 60, 100, 60, 90];
/** A row of `tabs` tabs at the left edge 14, `width` wide, with the tab at `open` chosen. It slides as far as its content goes. */
function rowOf({ open, width = 300, tabs = 6 }) {
  const all = WIDTHS.slice(0, tabs);
  const row = {
    at: 0, clientWidth: width, children: { length: tabs }, open,
    get scrollWidth() { return all.reduce((a, b) => a + b, 0); }, all,
    get scrollLeft() { return this.at; },
    set scrollLeft(to) { this.at = Math.max(0, Math.min(to, all.reduce((a, b) => a + b, 0) - this.clientWidth)); },
    getBoundingClientRect: () => ({ left: 14, width: row.clientWidth }),
    querySelector: (sel) => (sel === '[aria-selected="true"]' && row.open !== null
      ? { id: `tab-${row.open}`, getBoundingClientRect: () => ({ left: 14 - row.at + all.slice(0, row.open).reduce((a, b) => a + b, 0), width: all[row.open] }), scrollIntoView: row.moves }
      : null),
    moves: vi.fn(),
  };
  return row;
}

describe('the open tab is brought into view', () => {
  it('to the middle of the row, and no further than the row slides', () => {
    const at = (open) => { const row = rowOf({ open }); bringOpenTab(row, { current: null }); return row.at; };
    // The first two are in view from the start; the middle of the fourth is at 270 of 470, so the row goes 120; the last two end it at 170.
    expect([0, 1, 2, 3, 4, 5].map(at)).toEqual([0, 0, 40, 120, 170, 170]);
  });

  it('once: the player slides it away and it stays there, until another tab is open or the row has another width, other tabs or a longer name', () => {
    const row = rowOf({ open: 3 });
    const brought = { current: null };
    bringOpenTab(row, brought);
    row.scrollLeft = 10;
    bringOpenTab(row, brought);
    expect(row.at).toBe(10);
    row.open = 4;
    bringOpenTab(row, brought);
    expect(row.at).toBe(170);
    row.scrollLeft = 10;
    row.clientWidth = 340;
    bringOpenTab(row, brought);
    expect(row.at).toBe(130);
    row.scrollLeft = 10;
    row.children = { length: 5 };
    bringOpenTab(row, brought);
    expect(row.at).toBe(130);
    // Plans has a number beside its name now.
    row.scrollLeft = 10;
    row.all[2] += 20;
    bringOpenTab(row, brought);
    expect(row.at).toBe(150);
    // Never by scrollIntoView, which would move the page with it.
    expect(row.moves).not.toHaveBeenCalled();
  });

  it('a row that is taken away, or with no tab chosen, is left alone', () => {
    const brought = { current: null };
    bringOpenTab(null, brought);
    const row = rowOf({ open: null });
    bringOpenTab(row, brought);
    expect([row.at, brought.current]).toEqual([0, null]);
  });
});

it('the row slides on every layout, each tab at its own width; on a phone it sticks to the top as the five\'s does', () => {
  for (const phone of [true, false]) expect(slidingRowStyle(phone)).toMatchObject({ display: 'flex', overflowX: 'auto', minWidth: 0 });
  expect(slidingRowStyle(true)).toMatchObject({ position: 'sticky', top: 0, background: C.bg });
  expect([slidingRowStyle(false).position, slidingRowStyle(false).background]).toEqual([undefined, undefined]);
  expect([[true, false], [false, true], [false, false]].map(([phone, compact]) => slidingTabStyle(phone, compact))).toEqual([{ flex: 'none', padding: '0 9px' }, { flex: 'none', padding: '0 12px' }, { flex: 'none', padding: '0 16px' }]);
});
