// Amendment G PH-75 — THE BAND'S NAMES IN A REAL BROWSER. jsdom lays nothing out, so whether a name or role is broken inside a word,
// hyphenated, or split at "short-term slot" is proven here, in headless Edge, on a page that draws the real hub in the book layout: the
// hub harness of the cleanup after the flip (its build report §4), the real CommandCenterHub with its readers stubbed at the jsdom
// suites' seams, the book the server's own view of the B5 scene `settledToday`. The page takes `?archName=` (the view's archetype name)
// and `?agent=` (the hub's agent's name). Every display name in the archetype catalogue (src/data/archetypeDisplay.js), at every width
// the build prompt names — 320, 360, 375, 390, 393, 430 (the phone), 834 (the desktop site's stacked composition) — and 1024 (its tablet).
//
//   HUB_BAND_URL=http://127.0.0.1:<port>/harness/index.html   (the page)
//   HUB_BAND_CHANNEL=msedge                                   (optional; empty → Playwright's own Chromium)
//   npx vitest run src/components/CommandCenter/bandNames.browser.test.js
//
// Without HUB_BAND_URL every row is skipped (CI has neither the page nor a browser). The build report records the runs.

import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const BASE = process.env.HUB_BAND_URL || '';
const CHANNEL = process.env.HUB_BAND_CHANNEL ?? 'msedge';
const ROW_TIMEOUT = 300_000;
// The catalogue's display names, as written in src/data/archetypeDisplay.js (not imported: a new importer of that table trips the
// archetype import ratchet). The last row checks the list against the file's text.
const CATALOGUE = ['Trend Follower', 'Speculator', 'Contrarian', 'Fundamental Investor', 'Capital Preserver', 'Diversifier'];
const WIDTHS = [[320, 640], [360, 740], [375, 812], [390, 844], [393, 852], [430, 932], [834, 1112], [1024, 1366]];
let browser;

/** In the page: every word of both name blocks drawn on one row, "short-term slot" on one row, and the lines' break rules. */
function bandFacts() {
  const band = document.querySelector('[data-hub-stage]');
  const offscreen = (el) => {
    for (let p = el; p && p !== band; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if ((cs.position === 'absolute' && cs.clip !== 'auto') || cs.display === 'none') return true;
    }
    return false;
  };
  const rowsOf = (range) => new Set([...range.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size;
  const broken = [];
  const rules = new Set();
  let phraseRows = null;
  for (const who of ['agent', 'archetype']) {
    const block = band.querySelector(`[data-hub-band-name="${who}"]`);
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = n.textContent;
      if (!text.trim() || offscreen(n.parentElement)) continue;
      const cs = getComputedStyle(n.parentElement);
      rules.add(`${cs.hyphens}|${cs.overflowWrap}`);
      for (const m of text.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        if (rowsOf(range) > 1) broken.push(`${who}: ${m[0]}`);
      }
      const at = text.indexOf('short-term slot');
      if (at >= 0) {
        const range = document.createRange();
        range.setStart(n, at);
        range.setEnd(n, at + 'short-term slot'.length);
        phraseRows = rowsOf(range);
      }
    }
  }
  const box = band.getBoundingClientRect();
  return {
    composition: band.getAttribute('data-hub-stage'),
    broken,
    rules: [...rules],
    phraseRows,
    pastTheBand: [...band.querySelectorAll('[data-hub-band-name] *')].some((el) => !offscreen(el) && el.getBoundingClientRect().right > box.right + 0.5),
    sideways: document.documentElement.scrollWidth > window.innerWidth + 0.5,
  };
}

describe.skipIf(!BASE)('the band\'s names in a real browser (Amendment G PH-75)', () => {
  beforeAll(async () => {
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({ headless: true, ...(CHANNEL ? { channel: CHANNEL } : {}) });
  }, ROW_TIMEOUT);
  afterAll(async () => { await browser?.close(); browser = null; });

  for (const name of CATALOGUE) {
    it(`"${name}": whole at every width, never hyphenated, "short-term slot" on one row, nothing past the band`, async () => {
      for (const [w, h] of WIDTHS) {
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        try {
          await page.goto(`${BASE}?scene=settledToday&admitted=1&market=OPEN&archName=${encodeURIComponent(name)}`, { timeout: ROW_TIMEOUT });
          await page.waitForSelector('[data-hub-layout="book"] [data-hub-band-name="archetype"]', { timeout: ROW_TIMEOUT });
          const f = await page.evaluate(bandFacts);
          const at = `${name} at ${w} (${f.composition})`;
          expect(f.broken, at).toEqual([]);
          expect(f.phraseRows, at).toBe(1);
          expect(f.rules, at).toEqual(['none|break-word']);
          expect(f.pastTheBand, at).toBe(false);
          expect(f.sideways, at).toBe(false);
        } finally {
          await page.close();
        }
      }
    }, ROW_TIMEOUT);
  }
});

// Runs everywhere, CI included (the cleanup's review A3): a name added to the catalogue without a row above is seen.
describe('the browser rows\' catalogue', () => {
  it('the list above is the catalogue\'s, name for name', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL('../../data/archetypeDisplay.js', import.meta.url), 'utf8');
    const map = text.slice(text.indexOf('ARCHETYPE_DISPLAY_NAMES = {'), text.indexOf('};', text.indexOf('ARCHETYPE_DISPLAY_NAMES = {')));
    expect([...map.matchAll(/:\s*'([^']+)'/g)].map((m) => m[1])).toEqual(CATALOGUE);
  });
});
