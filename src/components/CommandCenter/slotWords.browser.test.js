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
import { buildBookView } from '../../../api/_utils/practiceField/bookView.js';
import { hubSceneInput } from '../../../api/_utils/practiceField/__testsupport__/bookViewScenesHub.js';
import { PORTFOLIO_HUB_COPY as BOOK } from './hub/hubCopy';

const BASE = process.env.HUB_SLOT_URL || '';
const CHANNEL = process.env.HUB_SLOT_CHANNEL ?? 'msedge';
const ROW_TIMEOUT = 600_000;
const WIDTHS = [[320, 640], [360, 740], [390, 844]];
const AGENTS = ['Constantinopolitanus', 'Mary-Kate Washington'];
const SCENES = ['sample', 'full', 'settledToday', 'history', 'desksAdmit'];
let browser;

/** In the page: every visible slot word under `rootSel`, the rows its text spans, and where it sits. */
function census(rootSel) {
  const root = document.querySelector(rootSel);
  if (!root) return null;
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
  afterAll(async () => { await browser?.close(); browser = null; }, ROW_TIMEOUT);

  // Each surface is read under its own root (the band, the open tab's panel, the sheet waited for by its name), so a slot word the band
  // always draws ("runs your short-term slot") cannot stand in for a tab or a sheet that drew none (the review's B7F-L3-1 and L3-2). The
  // scene's view (the server's own, as the page builds it) says what must be reached: its slot groups, considered drafts and finished
  // ideas (L3-3).
  for (const agent of AGENTS) {
    it(`${agent}: at 320, 360 and 390, every scene, every surface: each slot word on one row`, async () => {
      expect([...agent]).toHaveLength(20);
      for (const [w, h] of WIDTHS) for (const scene of SCENES) {
        const view = JSON.parse(JSON.stringify(buildBookView(hubSceneInput(scene, { agentName: agent }))));
        const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
        const at = `${agent} at ${w}, ${scene}`;
        const seen = [];
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message)));
        const settle = (ms = 250) => page.waitForTimeout(ms);
        const take = async (state, sel) => {
          const found = await page.evaluate(census, sel);
          expect(found, `${at}: ${state} (${sel})`).not.toBeNull();
          for (const r of found) seen.push({ state, ...r });
        };
        const sheetSel = (title) => `[role="dialog"][aria-label=${JSON.stringify(title)}]`;
        const escape = async (sel) => { await page.keyboard.press('Escape'); await page.waitForSelector(sel, { state: 'detached', timeout: 10_000 }); };
        const tab = async (id) => { await page.locator(`[data-hub-book-tabs] [data-hub-book-tab="${id}"]`).first().click(); await page.waitForSelector(`[data-hub-book-panel="${id}"]`, { timeout: 10_000 }); await settle(); };
        try {
          await page.goto(`${BASE}?scene=${scene}&admitted=1&market=OPEN&agent=${encodeURIComponent(agent)}`, { timeout: ROW_TIMEOUT });
          await page.waitForSelector('[data-hub-layout="book"] [data-hub-band-name="archetype"]', { timeout: ROW_TIMEOUT });
          await settle(600);
          // The page drew the name asked for in the band (the desks' names are checked in the agent's sheet below).
          expect(await page.locator('[data-hub-band-name="agent"]').first().evaluate((el) => el.firstElementChild.textContent), at).toBe(agent);
          await take('the band', '[data-hub-stage]');
          await take('overview', '[data-hub-book-panel="overview"]');
          const groups = page.locator('[data-hub-book-panel="overview"] [data-ib="positions"] [data-ib-group] > button[aria-expanded]');
          // The slot headers: at least one per slot group the view holds (a group's own rows open too).
          expect(await groups.count(), `${at}: the slot headers`).toBeGreaterThanOrEqual(view.groups.length);
          for (let i = 0; i < await groups.count(); i += 1) {
            await groups.nth(i).click(); await settle();
            await take(`overview, slot ${i} open`, '[data-hub-book-panel="overview"]');
            await groups.nth(i).click(); await settle();
          }
          await tab('ideas');
          await take('ideas', '[data-hub-book-panel="ideas"]');
          const considered = page.locator('[data-hub-book-considered-toggle]');
          expect((await considered.count()) > 0, `${at}: the considered drafts`).toBe(view.desks.some((d) => (d.passed?.drafts ?? []).length > 0));
          if (await considered.count()) {
            await considered.click(); await settle();
            await take('ideas, considered open', '[data-hub-book-panel="ideas"]');
          }
          const finished = page.locator('[data-hub-book-ideas-section="finished"] button');
          expect((await finished.count()) > 0, `${at}: a finished idea`).toBe(view.history.items.length > 0);
          if (await finished.count()) {
            await finished.first().click();
            await page.waitForSelector(sheetSel(BOOK.result.label), { timeout: 10_000 }); await settle(400);
            await take('the result sheet', sheetSel(BOOK.result.label));
            await escape(sheetSel(BOOK.result.label));
          }
          await tab('setups');
          await take('setups', '[data-hub-book-panel="setups"]');
          await tab('partnership');
          await take('partnership', '[data-hub-book-panel="partnership"]');
          for (const [who, title] of [['agent', BOOK.agentSheet.title], ['archetype', BOOK.archetypeSheet.title]]) {
            await page.locator(`[data-hub-band-open="${who}"]`).click();
            await page.waitForSelector(sheetSel(title), { timeout: 10_000 }); await settle(400);
            await take(`the ${who}'s sheet`, sheetSel(title));
            // The desks are named for the agent too (the review's L3-8): the sheet's desk lines carry the 20-letter name.
            if (who === 'agent') expect(await page.locator(`${sheetSel(title)} [data-hub-book-desk-line]`).allTextContents(), at).toEqual(expect.arrayContaining([expect.stringContaining(agent)]));
            await escape(sheetSel(title));
          }
        } finally {
          await page.close();
        }
        expect(errors, at).toEqual([]);
        // Reached: every surface Fix 3 names drew a slot word under its own root (a census that finds none proves nothing).
        const states = new Set(seen.map((s) => s.state));
        for (const state of ['the band', 'overview', 'ideas', 'setups', 'the agent\'s sheet', 'the archetype\'s sheet', ...(view.history.items.length ? ['the result sheet'] : [])]) {
          expect(states.has(state), `${at}: ${state}`).toBe(true);
        }
        expect(seen.filter((s) => s.rows > 1).map((s) => `${s.state} | ${s.where} | ${s.word} | ${s.line}`), at).toEqual([]);
      }
    }, ROW_TIMEOUT);
  }
});
