// @vitest-environment jsdom
//
// src/components/Research/Sheet/shellHeader.zeroDay.jsdom.test.jsx
//
// NR-6 (build prompt of 5 Dec 2026; Phase 0 point 6): NO ARROW AT NO CHANGE. Where the day's change prints as 0.00 % (its
// absolute value rounds to 0.00 at two places), the header's pill prints no ▲ or ▼ and the figure is in the neutral ink;
// `dayToneOf` reads 'flat' there (the chart's last-price tag then takes the scale's own grey: StockChart's TAG_TONE, and the
// modal's row in AssetResearchModal.marksYouCanSee.jsdom.test.jsx). Above and below that, everything as before. The pill is
// rendered by the real ShellHeader (renderToStaticMarkup); a namespace import, so on the source before NR-6 each row is red
// for what it checks.

import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as SH from './ShellHeader.jsx';
import { ST } from './sheetTheme.js';

const pill = (change) => {
  const html = renderToStaticMarkup(<SH.default asset={{ symbol: 'AAPL', name: 'Apple Inc', price: 103.2 }} onClose={() => {}} shell={{ views: ['analysis', 'chart'], active: 'chart', onView: () => {}, warm: false, change }} />);
  const el = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-shell-change]');
  return el ? { text: el.textContent, style: el.getAttribute('style') } : null;
};

describe('NR-6: dayToneOf — flat where the change prints as 0.00', () => {
  it.each([
    [0, 'flat'], [-0, 'flat'], [0.004, 'flat'], [-0.004, 'flat'], [0.0049, 'flat'], [-0.0049, 'flat'],
    [0.005, 'up'], [-0.005, 'down'], [0.14, 'up'], [-1.39, 'down'], [12.5, 'up'],
  ])('a change of %s reads %s', (change, want) => {
    expect(SH.dayToneOf(change)).toBe(want);
  });
  it.each([[null], [undefined], [NaN], [Infinity], ['0.00']])('%s: not known — null (no pill), as before', (change) => {
    expect(SH.dayToneOf(change)).toBeNull();
  });
});

describe('NR-6: the header\'s pill at no change — no arrow, the neutral ink', () => {
  it.each([[0], [0.004], [-0.004]])('a change of %s: "0.00%" with no ▲ or ▼, in ink 2', (change) => {
    const p = pill(change);
    expect(p.text).toBe('0.00%');
    expect(p.style).toContain(`color:${ST.ink2}`);
    expect(p.style).not.toContain(`color:${ST.green}`);
    expect(p.style).not.toContain(`color:${ST.red}`);
  });
  it.each([[0.005, '▲ 0.01%', 'green'], [-0.005, '▼ 0.01%', 'red'], [0.14, '▲ 0.14%', 'green'], [-1.39, '▼ 1.39%', 'red']])('a change of %s: %s, as before', (change, text, ink) => {
    const p = pill(change);
    expect(p.text).toBe(text);
    expect(p.style).toContain(`color:${ST[ink]}`);
  });
  it('the change not known: no pill, as before', () => {
    expect(pill(null)).toBeNull();
  });
});
