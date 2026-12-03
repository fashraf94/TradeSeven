// Amendment G PH-75 — THE BAND'S NAMES IN A REAL BROWSER. jsdom lays nothing out, so whether a name or role is broken inside a word,
// hyphenated, or split at "short-term slot" is proven here, in headless Edge, on a page that draws the real hub in the book layout: the
// hub harness of the cleanup after the flip (its build report §4), the real CommandCenterHub with its readers stubbed at the jsdom
// suites' seams, the book the server's own view of the B5 scene `settledToday`. The page takes `?archName=` (the view's archetype name)
// and `?agent=` (the hub's agent's name). Every display name in the archetype catalogue (src/data/archetypeDisplay.js), at every width
// the build prompt names — 320, 360, 375, 390, 393, 430 (the phone), 834 (the desktop site's stacked composition) — and 1024 (its tablet).
// Since Amendment K PH-115, "the figures level" compares the agent's figure box with the archetype's figure: tops, sizes and middles.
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
/** The composition each width lands on in the page (the phone site under 768; the desktop site's stacked and tablet compositions above). */
const COMPOSITION = { 834: 'stacked', 1024: 'tablet' };
/**
 * The agent names each width is drawn with (the review's C5): the harness's own, and a long hyphenated one, which is kept together and
 * must still wrap between its words rather than run out of its half (the review's B1).
 */
const AGENTS = ['Atlas', 'Mary-Kate Washington'];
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
  // Each half's drawn text inside its own name block, which is the half's column (the review's C5: the band's edge alone would not see the
  // agent's name run into the archetype's half).
  const outOfHalf = [];
  for (const who of ['agent', 'archetype']) {
    const block = band.querySelector(`[data-hub-band-name="${who}"]`).getBoundingClientRect();
    const walker = document.createTreeWalker(band.querySelector(`[data-hub-band-name="${who}"]`), NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent.trim() || offscreen(n.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const q of range.getClientRects()) if (q.width > 0.5 && (q.left < block.left - 0.5 || q.right > block.right + 0.5)) outOfHalf.push(`${who}: ${n.textContent.trim()}`);
    }
  }
  const nameLine = (who) => band.querySelector(`[data-hub-band-name="${who}"]`).firstElementChild.textContent;
  // Amendment K PH-115: the agent's figure box is the element the hub already addresses as `[data-hub-stage] :has(> [data-hub-agent-form])`
  // (BandPulse.jsx), compared with the archetype's figure. Since PH-86 the agent's drawing is larger than its box and clipped back to it,
  // so the drawing's own top is not the figure's top (the R-10 diagnosis).
  const figure = (sel) => {
    const b = band.querySelector(sel).getBoundingClientRect();
    return { top: b.top, width: b.width, height: b.height };
  };
  return {
    composition: band.getAttribute('data-hub-stage'),
    names: [nameLine('agent'), nameLine('archetype')],
    agentFigureBoxes: band.querySelectorAll('[data-hub-stage] :has(> [data-hub-agent-form])').length,
    figures: [figure('[data-hub-stage] :has(> [data-hub-agent-form])'), figure('[data-hub-band-figure="archetype"]')],
    outOfHalf,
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
    it(`"${name}": whole at every width, never hyphenated, "short-term slot" on one row, each half's words inside its half, the figures level`, async () => {
      for (const [w, h] of WIDTHS) for (const agent of AGENTS) {
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        try {
          await page.goto(`${BASE}?scene=settledToday&admitted=1&market=OPEN&archName=${encodeURIComponent(name)}&agent=${encodeURIComponent(agent)}`, { timeout: ROW_TIMEOUT });
          await page.waitForSelector('[data-hub-layout="book"] [data-hub-band-name="archetype"]', { timeout: ROW_TIMEOUT });
          const f = await page.evaluate(bandFacts);
          const at = `${name} with ${agent} at ${w} (${f.composition})`;
          // The page drew what was asked, where it was asked (the review's C5: an ignored name would test "Trend Follower" six times).
          expect(f.names, at).toEqual([agent, name]);
          expect(f.composition, at).toBe(COMPOSITION[w] ?? 'phone');
          expect(f.broken, at).toEqual([]);
          expect(f.outOfHalf, at).toEqual([]);
          // PH-75: the two figures share a row whatever the names' lengths. PH-115: the agent's figure box (one of it) and the archetype's
          // figure have the same top and the same size, and their middles sit within a pixel of each other. The two stand side by side, so
          // the middles compared are the vertical ones.
          const [agentFigure, archetypeFigure] = f.figures;
          const middle = (b) => b.top + b.height / 2;
          expect(f.agentFigureBoxes, at).toBe(1);
          expect(Math.round(agentFigure.top), at).toBe(Math.round(archetypeFigure.top));
          expect([Math.round(agentFigure.width), Math.round(agentFigure.height)], at).toEqual([Math.round(archetypeFigure.width), Math.round(archetypeFigure.height)]);
          expect(Math.abs(middle(agentFigure) - middle(archetypeFigure)), at).toBeLessThanOrEqual(1);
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
