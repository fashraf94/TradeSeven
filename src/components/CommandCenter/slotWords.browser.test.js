// Amendment J PH-108 — NO SLOT WORD BREAKS INSIDE ITSELF, IN A REAL BROWSER. jsdom lays nothing out, so whether "Short-term",
// "Medium-term", "Long-term" or the hub's own "short-term slot" is broken at its hyphen is proven here, in headless Edge, on the hub
// harness page (the real CommandCenterHub in the book layout, its readers stubbed at the jsdom suites' seams; the books the server's own
// views of the B5 scenes, built for the agent's name, so the desks are named for it too). The page takes `?scene=` and `?agent=`.
// Each scene, each width the build prompt names for the phone, and two 20-letter names (one hyphenated): the page, each slot's detail
// opened in turn, every tab, the considered drafts, a finished idea's result, the agent's and the archetype's sheets. A slot word is
// broken when its text spans more than one row. (The desks' own prose, such as "the clearest short-term leader", is not a slot word.)
//
//   HUB_SLOT_URL=http://127.0.0.1:<port>/harness/index.html   (the page)
//   HUB_SLOT_CHANNEL=msedge                                   (optional; empty → Playwright's own Chromium)
//   npx vitest run src/components/CommandCenter/slotWords.browser.test.js
//
// Without HUB_SLOT_URL every row is skipped (CI has neither the page nor a browser). The build report records the runs.

import { describe, it, expect, beforeAll, afterAll } from 'vitest';

const BASE = process.env.HUB_SLOT_URL || '';
const CHANNEL = process.env.HUB_SLOT_CHANNEL ?? 'msedge';
const ROW_TIMEOUT = 600_000;
const WIDTHS = [[320, 640], [360, 740], [390, 844]];
const AGENTS = ['Constantinopolitanus', 'Mary-Kate Washington'];
const SCENES = ['sample', 'full', 'settledToday', 'history', 'desksAdmit'];
let browser;

/** In the page: every visible slot word under `rootSel`, the rows its text spans, and where it sits. */
function census(rootSel) {
  const root = document.querySelector(rootSel) ?? document.body;
  const hiddenBox = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return true;
      if (s.position === 'absolute' && (s.clip === 'rect(0px, 0px, 0px, 0px)' || (parseFloat(s.width) <= 1 && parseFloat(s.height) <= 1))) return true;
    }
    return false;
  };
  const where = (el) => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      for (const a of n.getAttributeNames()) if (a.startsWith('data-hub') || a.startsWith('data-ib')) return `${a}=${n.getAttribute(a)}`;
      if (n.getAttribute('role') === 'dialog') return `dialog ${n.getAttribute('aria-label') ?? ''}`;
    }
    return '?';
  };
  const rowsOf = (range) => new Set([...range.getClientRects()].filter((q) => q.width > 0.5).map((q) => Math.round(q.top))).size;
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!/-term/.test(n.textContent) || hiddenBox(n.parentElement)) continue;
    for (const m of n.textContent.matchAll(/\b(?:Short|Medium|Long)-term\b|\bshort-term slot\b/g)) {
      const range = document.createRange();
      range.setStart(n, m.index);
      range.setEnd(n, m.index + m[0].length);
      const rows = rowsOf(range);
      if (rows === 0) continue;
      const line = n.parentElement.closest('div,p,li,h1,h2,h3,figcaption,blockquote,button') ?? n.parentElement;
      out.push({ word: m[0], rows, where: where(n.parentElement), line: (line.textContent || '').trim().slice(0, 90) });
    }
  }
  return out;
}

describe.skipIf(!BASE)('no slot word breaks inside itself, in a real browser (Amendment J PH-108)', () => {
  beforeAll(async () => {
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({ headless: true, ...(CHANNEL ? { channel: CHANNEL } : {}) });
  }, ROW_TIMEOUT);
  afterAll(async () => { await browser?.close(); browser = null; });

  for (const agent of AGENTS) {
    it(`${agent}: at 320, 360 and 390, every scene, every surface: each slot word on one row`, async () => {
      expect([...agent]).toHaveLength(20);
      for (const [w, h] of WIDTHS) for (const scene of SCENES) {
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        const at = `${agent} at ${w}, ${scene}`;
        const seen = [];
        const errors = [];
        let hasFinished = false;
        page.on('pageerror', (e) => errors.push(String(e.message)));
        const settle = (ms = 250) => page.waitForTimeout(ms);
        const take = async (state, sel = '[data-hub-layout="book"]') => { for (const r of await page.evaluate(census, sel)) seen.push({ state, ...r }); };
        const escape = async () => { await page.keyboard.press('Escape'); await settle(300); };
        const tab = async (id) => { await page.locator(`[data-hub-book-tabs] [data-hub-book-tab="${id}"]`).first().click(); await settle(); };
        try {
          await page.goto(`${BASE}?scene=${scene}&admitted=1&market=OPEN&agent=${encodeURIComponent(agent)}`, { timeout: ROW_TIMEOUT });
          await page.waitForSelector('[data-hub-layout="book"] [data-hub-band-name="archetype"]', { timeout: ROW_TIMEOUT });
          await settle(600);
          // The page drew the name asked for, in the band and in the desks' names.
          expect(await page.locator('[data-hub-band-name="agent"]').first().evaluate((el) => el.firstElementChild.textContent), at).toBe(agent);
          await take('overview');
          const groups = page.locator('[data-ib="positions"] [data-ib-group] > button[aria-expanded]');
          for (let i = 0; i < await groups.count(); i += 1) {
            await groups.nth(i).click(); await settle();
            await take(`overview, slot ${i} open`);
            await groups.nth(i).click(); await settle();
          }
          await tab('ideas');
          await take('ideas');
          if (await page.locator('[data-hub-book-considered-toggle]').count()) {
            await page.locator('[data-hub-book-considered-toggle]').click(); await settle();
            await take('ideas, considered open');
          }
          const finished = page.locator('[data-hub-book-ideas-section="finished"] button');
          hasFinished = (await finished.count()) > 0;
          if (hasFinished) {
            await finished.first().click(); await settle(400);
            await take('the result sheet', '[role="dialog"]');
            await escape();
          }
          await tab('setups');
          await take('setups');
          await tab('partnership');
          await take('partnership');
          for (const who of ['agent', 'archetype']) {
            await page.locator(`[data-hub-band-open="${who}"]`).click(); await settle(400);
            await take(`the ${who}'s sheet`, '[role="dialog"]');
            await escape();
          }
        } finally {
          await page.close();
        }
        expect(errors, at).toEqual([]);
        // Reached: every surface Fix 3 names drew a slot word (a census that finds none proves nothing).
        const states = new Set(seen.map((s) => s.state));
        for (const state of ['overview', 'ideas', 'setups', 'the agent\'s sheet', 'the archetype\'s sheet', ...(hasFinished ? ['the result sheet'] : [])]) {
          expect(states.has(state), `${at}: ${state}`).toBe(true);
        }
        expect(seen.filter((s) => s.rows > 1).map((s) => `${s.state} | ${s.where} | ${s.word} | ${s.line}`), at).toEqual([]);
      }
    }, ROW_TIMEOUT);
  }
});
