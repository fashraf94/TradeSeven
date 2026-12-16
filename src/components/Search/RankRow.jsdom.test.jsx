// @vitest-environment jsdom
// src/components/Search/RankRow.jsdom.test.jsx
//
// A missing score is not a 0. RankRow used to read `stock[scoreKey] || 0`, so a stock
// with no score printed "0", the same as a stock that really scored zero. Now a
// missing (or non-numeric) score prints a dash with the shortest bar, and a real 0
// still prints "0".
//
// RankRow is rendered by RankingsView (which drops stocks with no score before it gets
// here, RankingsView.jsx:93) and by ScreenerView through buildRankRows
// (screenerAdapter.js). The last row below drives that screener path end to end: a
// screen ranked by momentum, where one stock has no momentum score.

import { describe, it, expect, afterEach } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import RankRow from './RankRow';
import { buildRankRows } from './screenerAdapter';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const DASH = String.fromCharCode(0x2014); // the em dash RankRow prints for a missing score

let host = null;
let root = null;

function renderRow(props) {
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => { root.render(<RankRow rank={1} type="composite" maxScore={90} {...props} />); });
  // Row children, in order: rank, ticker, sector pill, bar track, score.
  const row = host.firstChild;
  return {
    score: row.children[4].textContent,
    bar: row.children[3].firstChild.style.width,
  };
}

afterEach(() => {
  if (root) act(() => { root.unmount(); });
  if (host) host.remove();
  host = null;
  root = null;
});

describe('RankRow: a missing score shows a dash, a real 0 shows 0', () => {
  it('renders a dash and the shortest bar for a missing score, and "0" for a real 0', () => {
    const missing = renderRow({ stock: { symbol: 'XYZ', sectorName: 'Technology', compositeScore: null } });
    expect(missing.score).toBe(DASH);
    expect(missing.bar).toBe('5%');
    act(() => { root.unmount(); });
    host.remove();

    const absent = renderRow({ stock: { symbol: 'XYZ', sectorName: 'Technology' } }); // key not there at all
    expect(absent.score).toBe(DASH);
    expect(absent.bar).toBe('5%');
    act(() => { root.unmount(); });
    host.remove();

    const notANumber = renderRow({ stock: { symbol: 'XYZ', sectorName: 'Technology', compositeScore: 'n/a' } });
    expect(notANumber.score).toBe(DASH);
    act(() => { root.unmount(); });
    host.remove();

    const zero = renderRow({ stock: { symbol: 'ZRO', sectorName: 'Technology', compositeScore: 0 } });
    expect(zero.score).toBe('0');
    expect(zero.bar).toBe('5%');
  });

  it('a real score is unchanged: rounded label, bar scaled to maxScore', () => {
    const row = renderRow({ stock: { symbol: 'NVDA', sectorName: 'Technology', compositeScore: 44.6 } });
    expect(row.score).toBe('45');
    expect(row.bar).toBe(`${(44.6 / 90) * 100}%`);
  });

  it('screener path: a screen ranked by momentum shows a dash, not 0, for the stock with no momentum score', () => {
    const results = [
      { symbol: 'NVDA', sectorName: 'Technology', compositeScore: 91, momentumScore: 88 },
      { symbol: 'XYZ', sectorName: 'Technology', compositeScore: 45, momentumScore: null },
    ];
    const { rows, maxScore } = buildRankRows(results, { rankBy: { field: 'momentumScore', direction: 'desc' } });
    const shown = rows.map((r, i) => {
      const out = renderRow({ stock: r.stock, type: r.type, rank: i + 1, maxScore });
      act(() => { root.unmount(); });
      host.remove();
      root = null;
      host = null;
      return out;
    });
    expect(shown.map((s) => s.score)).toEqual(['88', DASH]);
    expect(shown[1].bar).toBe('5%');
  });
});
