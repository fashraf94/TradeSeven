// Shared Research B7b — THE FIVE QUESTIONS' FRAME, MEASURED IN A REAL BROWSER (build prompt Tests: "Real browser").
// jsdom lays nothing out, so these run in headless Edge on the smoke page (the smoke branch's `?srFixture=` loader: the
// body inside a real HubSheet under HubOverlayProvider, every request answered by the committed fixtures):
//   - at 390×844, 320×700 and 1280×800: no horizontal scroll, body text at least 15 px, every control at least 44 px;
//   - the open question in view, under its own tap, after each answer — both walks, end to end, with real taps;
//   - Save pinned on the readiness check;
//   - focus kept on a tapped row, and back on it after its panel closes;
//   - two columns once the sheet is 960 px wide; one at the hub's 720.
//
//   SR_LAYER_URL=https://<smoke preview> or http://127.0.0.1:<port>   (the page)
//   SR_LAYER_CHANNEL=msedge                                         (optional; empty → Playwright's own Chromium)
//   SR_RENDERS=<dir>                                                (optional: a screenshot of every state, per size)
//   npx vitest run src/components/SharedResearch/questionsFrame.browser.test.js
//
// Without SR_LAYER_URL every row is skipped (CI has neither the page nor a browser).

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import QA from './__fixtures__/questionsAnswers.json';

const BASE = process.env.SR_LAYER_URL || '';
const CHANNEL = process.env.SR_LAYER_CHANNEL ?? 'msedge';
const RENDERS = process.env.SR_RENDERS || '';
const ROW_TIMEOUT = 300_000;
const SIZES = [[390, 844], [320, 700], [1280, 800]];
let browser;

async function pageAt(w, h, scenario, extra = '') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 768, hasTouch: w < 768, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const st = document.createElement('style');
    st.textContent = '*{animation:none!important;transition:none!important}';
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st));
  });
  await page.goto(`${BASE.replace(/\/$/, '')}/?srFixture=${scenario}&delay=120${extra}`, { waitUntil: 'domcontentloaded', timeout: ROW_TIMEOUT });
  await page.waitForSelector('[data-shared-research-body]', { timeout: ROW_TIMEOUT });
  await page.waitForTimeout(500);
  return { ctx, page };
}
const shot = async (page, name, w, h) => {
  if (!RENDERS) return;
  const dir = join(RENDERS, `${w}x${h}`);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({ path: join(dir, `${name}.png`), fullPage: false });
};

/** The phone rules, measured: horizontal scroll, text under 15 px (uppercase labels and aria-hidden marks aside), controls under 44 px. */
const fitOf = (page, scope = '[data-sr-q-frame]') => page.evaluate((sel) => {
  const root = document.querySelector(sel);
  if (!root) return { root: false };
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const small = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim();
    if (!t || !/[A-Za-z0-9]/.test(t)) continue;
    const el = n.parentElement;
    if (!vis(el) || el.closest('[aria-hidden="true"]')) continue;
    const cs = getComputedStyle(el);
    if (parseFloat(cs.fontSize) < 15 && cs.textTransform !== 'uppercase') small.push(`${cs.fontSize} ${t.slice(0, 40)}`);
  }
  // a checkbox or radio is tapped through its label row: the label is the target measured
  const target = (el) => (el.matches('input[type="checkbox"], input[type="radio"]') && el.closest('label') ? el.closest('label') : el);
  const tiny = [...root.querySelectorAll('button, a, input, textarea, [role="button"]')].filter(vis).filter((el) => {
    const r = target(el).getBoundingClientRect();
    return r.height < 43.5 || r.width < 43.5;
  }).map((el) => `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)} ${(el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30)}`);
  const dialog = document.querySelector('[role="dialog"]');
  return { root: true, hscroll: Math.max(document.documentElement.scrollWidth - innerWidth, dialog ? dialog.scrollWidth - dialog.clientWidth : 0), small, tiny };
}, scope);

/** Is the element on screen — inside the sheet's view, below the pinned top, above the pinned foot — and under its own tap? */
const inViewOf = (page, selector) => page.evaluate((sel) => {
  const el = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0) ?? null;
  if (!el) return { found: false };
  const r = el.getBoundingClientRect();
  const dialog = document.querySelector('[role="dialog"]').getBoundingClientRect();
  const top = document.querySelector('[data-sr-q-top]')?.getBoundingClientRect();
  const foot = document.querySelector('[data-sr-foot]')?.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(r.height / 2, 20));
  return {
    found: true,
    inView: r.top >= Math.max(dialog.top, top?.bottom ?? dialog.top) - 1 && r.top + Math.min(r.height, 44) <= Math.min(dialog.bottom, foot?.top ?? dialog.bottom) + 1,
    tapped: Boolean(hit && (hit === el || el.contains(hit))),
  };
}, selector);
const OPEN_HEAD = '[data-sr-q-open="true"] [data-sr-q-head], [data-sr-q-work] [data-sr-q-head]';
const openId = (page) => page.evaluate(() => document.querySelector('[data-sr-q-rows="list"] [data-sr-q-open="true"], [data-sr-q-work]')?.getAttribute('data-sr-q-row') ?? null);
const settle = (page) => page.waitForFunction(() => !document.querySelector('[data-sr-working]') && ![...document.querySelectorAll('[data-sr-q-frame] button')].some((b) => b.disabled && b.matches('[data-sr-q-conclude]')), null, { timeout: ROW_TIMEOUT }).then(() => page.waitForTimeout(250));
const activeIs = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { head: a?.getAttribute?.('data-sr-q-head') ?? null, inSheet: Boolean(a && a !== document.body && a.closest('[role="dialog"]')) };
});

describe.skipIf(!BASE)('the five questions in a real browser (B7b)', () => {
  beforeAll(async () => {
    const { chromium } = await import('playwright-core');
    browser = await chromium.launch({ headless: true, ...(CHANNEL ? { channel: CHANNEL } : {}) });
  }, ROW_TIMEOUT);
  afterAll(async () => { await browser?.close(); browser = null; }, ROW_TIMEOUT);

  for (const [w, h] of SIZES) {
    it(`${w}×${h}: no horizontal scroll, body text 15 px or more, every control 44 px or more — the frame, every question open`, async () => {
      for (const scenario of ['q-fresh', 'q-map', 'q-names', 'q-against', 'q-ready', 'q-no-against', 'q-direction-nothing']) {
        const { ctx, page } = await pageAt(w, h, scenario);
        try {
          await page.waitForSelector('[data-sr-q-frame]', { timeout: ROW_TIMEOUT });
          await settle(page);
          await shot(page, scenario, w, h);
          for (const id of ['real', 'who', 'why', 'breaks', 'know']) {
            if ((await openId(page)) !== id) await page.click(`[data-sr-q-rows] [data-sr-q-head="${id}"]`);
            await page.waitForTimeout(150);
            const fit = await fitOf(page);
            expect(fit, `${scenario} ${id} ${JSON.stringify(fit)}`).toMatchObject({ root: true, hscroll: 0, small: [], tiny: [] });
          }
          await page.click('[data-sr-q-conversation] button[aria-expanded]');
          const fit = await fitOf(page);
          expect(fit, `${scenario} conversation ${JSON.stringify(fit)}`).toMatchObject({ hscroll: 0, small: [], tiny: [] });
        } finally { await ctx.close(); }
      }
    }, ROW_TIMEOUT);

    it(`${w}×${h}: the readiness check fits, and Save is pinned — on screen and under its tap, at the top and scrolled`, async () => {
      for (const scenario of ['q-ready', 'q-ready-story']) {
        const { ctx, page } = await pageAt(w, h, scenario);
        try {
          await page.click('[data-sr-q-conclude]');
          await page.waitForSelector('[data-sr-q-ready]');
          await page.waitForTimeout(250);
          await shot(page, `${scenario}-check`, w, h);
          expect(await fitOf(page)).toMatchObject({ hscroll: 0, small: [], tiny: [] });
          expect(await inViewOf(page, '[data-sr-save-thesis]')).toMatchObject({ found: true, tapped: true });
          await page.evaluate(() => { const d = document.querySelector('[role="dialog"]'); d.scrollTop = d.scrollHeight; });
          await page.waitForTimeout(200);
          expect(await inViewOf(page, '[data-sr-save-thesis]')).toMatchObject({ found: true, tapped: true });
          await page.evaluate(() => { document.querySelector('[role="dialog"]').scrollTop = 120; });
          await page.waitForTimeout(200);
          expect(await inViewOf(page, '[data-sr-save-thesis]')).toMatchObject({ found: true, tapped: true });
        } finally { await ctx.close(); }
      }
    }, ROW_TIMEOUT);

    it(`${w}×${h}: focus stays on a tapped row, and is back on it after its panel closes; after a step, on the open question`, async () => {
      const { ctx, page } = await pageAt(w, h, 'q-check-none');
      try {
        await page.waitForSelector('[data-sr-q-frame]');
        await page.click('[data-sr-q-rows] [data-sr-q-head="know"]');
        await page.waitForTimeout(200);
        expect(await activeIs(page)).toMatchObject({ head: 'know', inSheet: true });
        await page.click('[data-sr-q-rows] [data-sr-q-head="know"]');
        await page.waitForTimeout(200);
        expect(await openId(page)).toBe(null);
        expect(await activeIs(page)).toMatchObject({ head: 'know', inSheet: true });
        await page.click('[data-sr-q-rows] [data-sr-q-head="who"]');
        await page.click('[data-sr-research="map_segments"]');
        await settle(page);
        expect(await activeIs(page)).toMatchObject({ inSheet: true });
        await page.keyboard.press('Escape');
        await page.waitForTimeout(300);
        expect(await page.$('[role="dialog"]')).toBeNull(); // Escape still reaches the sheet: focus never fell to <body>
      } finally { await ctx.close(); }
    }, ROW_TIMEOUT);

    it(`${w}×${h}: walk 1 (own words) end to end with real taps — the open question in view after each answer`, async () => {
      const { ctx, page } = await pageAt(w, h, 'walk-own');
      const seen = [];
      const step = async (sel, name) => {
        await page.click(sel);
        await settle(page);
        const open = await openId(page);
        seen.push(`${name}:${open}`);
        if (open) {
          const view = await inViewOf(page, OPEN_HEAD);
          expect(view, `${name} ${JSON.stringify(view)}`).toMatchObject({ found: true, inView: true, tapped: true });
        }
        expect((await fitOf(page)).hscroll, name).toBe(0);
        await shot(page, `walk-own-${String(seen.length).padStart(2, '0')}-${name}`, w, h);
      };
      try {
        await page.fill('textarea[placeholder="For example: Shop Pay"]', QA.ids.own.observation);
        await page.click('text=Start my thesis');
        await page.waitForSelector('[data-sr-q-question="stored"]', { timeout: ROW_TIMEOUT });
        await shot(page, 'walk-own-00-proposed', w, h);
        await page.click('[data-sr-q-edit]');
        await page.fill('[data-sr-q-edit-box]', QA.ids.own.sampleQuestion);
        await page.click('[data-sr-q-edit-save]');
        await page.waitForFunction((t) => document.querySelector('[data-sr-q-question]')?.textContent === t, QA.ids.own.sampleQuestion);
        await step('[data-sr-research="verify_source"]', 'check-none');
        await page.click('[data-sr-q-rows] [data-sr-q-head="real"], [data-sr-q-rows="right"] [data-sr-q-head="real"]');
        await step('[data-sr-research="verify_source"]', 'check-found');
        // C8 W-9: question 1, tapped, is answered by the check — the frame opens question 2 itself and says why
        expect(await page.$('[data-sr-q-panel="who"] [data-sr-q-moved-on="real"]'), 'W-9 moved-on line').not.toBeNull();
        await step('[data-sr-research="map_segments"]', 'map');
        await step('[data-sr-free="confirm:segment"]', 'segment');
        await step('[data-sr-research="find_names"]', 'names');
        await step('[data-sr-free="confirm:names"]', 'named');
        await step('[data-sr-research="build_why"]', 'why');
        await step('[data-sr-free="confirm:why"]', 'why-confirmed');
        await step('[data-sr-research="find_against"]', 'against');
        await step('[data-sr-q-panel="breaks"] [data-sr-free="confirm:wrongIf"]', 'wrong-if');
        await step('[data-sr-q-panel="know"] [data-sr-free^="confirm:timeFrame"], [data-sr-q-panel="know"] [data-sr-free^="set:timeFrame"]', 'time-frame');
        expect(await page.getAttribute('[data-sr-q-conclude]', 'data-sr-q-conclude')).toBe('ready');
        await page.click('[data-sr-q-conclude]');
        await page.waitForSelector('[data-sr-q-ready]');
        await shot(page, 'walk-own-14-check', w, h);
        expect(await page.$$eval('[data-sr-q-cost]', (n) => n.length)).toBe(0);
        await page.click('[data-sr-save-thesis]');
        await page.waitForSelector('[data-sr-thesis-saved]', { timeout: ROW_TIMEOUT });
        await page.waitForTimeout(300);
        await shot(page, 'walk-own-15-saved', w, h);
        expect(await page.$$eval('[data-sr-saved-answers] [data-sr-q-answer]', (n) => n.length)).toBe(5);
        expect(await fitOf(page, '[data-sr-saved-answers]')).toMatchObject({ hscroll: 0, small: [], tiny: [] });
        // K-6 along the walk: the server's nextQuestion each time — and (C8 W-9) question 1, tapped, giving way once answered
        expect(seen).toEqual(['check-none:who', 'check-found:who', 'map:who', 'segment:who', 'names:who', 'named:why', 'why:why', 'why-confirmed:breaks', 'against:breaks', 'wrong-if:know', 'time-frame:null']);
      } finally { await ctx.close(); }
    }, ROW_TIMEOUT);

    it(`${w}×${h}: walk 2 (a story) end to end with real taps — the readiness check names the missing point against`, async () => {
      const { ctx, page } = await pageAt(w, h, 'walk-story');
      const step = async (sel, name) => {
        await page.click(sel);
        await settle(page);
        if (await openId(page)) expect(await inViewOf(page, OPEN_HEAD), name).toMatchObject({ found: true, inView: true, tapped: true });
        await shot(page, `walk-story-${name}`, w, h);
      };
      try {
        await page.click('text=Investigate this');
        await page.waitForSelector('[data-sr-q-frame]', { timeout: ROW_TIMEOUT });
        await settle(page);
        await shot(page, 'walk-story-01-open', w, h);
        await step('[data-sr-research="verify_source"]', '02-checked');
        await step('[data-sr-free="set:segment:skip"]', '03-skipped');
        await step('[data-sr-research="find_names"]', '04-names');
        await step('[data-sr-free="confirm:names"]', '05-named');
        await step('[data-sr-research="build_why"]', '06-why');
        await step('[data-sr-free="confirm:why"]', '07-why-confirmed');
        await step('[data-sr-q-panel="breaks"] [data-sr-free^="set:wrongIf"], [data-sr-q-panel="breaks"] [data-sr-free^="confirm:wrongIf"]', '08-wrong-if');
        // breaks stays the server's suggestion (find_against is on offer): the player taps Question 5
        await page.click('[data-sr-q-rows] [data-sr-q-head="know"]');
        await step('[data-sr-q-panel="know"] [data-sr-free^="confirm:timeFrame"], [data-sr-q-panel="know"] [data-sr-free^="set:timeFrame"]', '09-time-frame');
        await page.click('[data-sr-q-conclude]');
        await page.waitForSelector('[data-sr-q-ready]');
        await shot(page, 'walk-story-10-check', w, h);
        expect(await page.$$eval('[data-sr-q-cost]', (n) => n.map((x) => x.getAttribute('data-sr-q-cost')))).toEqual(['point_against']);
        await page.click('[data-sr-save-thesis]');
        await page.waitForSelector('[data-sr-thesis-saved]', { timeout: ROW_TIMEOUT });
        await page.waitForTimeout(300);
        await shot(page, 'walk-story-11-saved', w, h);
        expect(await page.$$eval('[data-sr-saved-answers] [data-sr-q-answer]', (n) => n.length)).toBe(5);
      } finally { await ctx.close(); }
    }, ROW_TIMEOUT);
  }

  it('the review\'s phone fixes (lens B), measured: B1 Escape keeps the sheet; B4 "Thesis saved" in view; B11 the edit box grows; N1 Back in view; N3 a long pinned question holds the scroll; B2 the right column reachable', async () => {
    const LONG = 'Does AI data-center building lift the optical fiber, cable and connectivity sales of Corning Incorporated over the coming quarters now?';
    for (const [w, h] of [[320, 480], [390, 844]]) {
      const { ctx, page } = await pageAt(w, h, 'q-map');
      try {
        await page.waitForSelector('[data-sr-q-frame]');
        await page.click('[data-sr-q-edit]');
        await page.fill('[data-sr-q-edit-box]', LONG);
        await page.waitForTimeout(150);
        const box = await page.evaluate(() => { const b = document.querySelector('[data-sr-q-edit-box]'); return { scroll: b.scrollHeight, client: b.clientHeight }; });
        expect(box.scroll, `B11 ${w} ${JSON.stringify(box)}`).toBeLessThanOrEqual(box.client + 2);
        await page.focus('[data-sr-q-edit-box]');
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        expect(await page.$('[role="dialog"]'), `B1 ${w}`).not.toBeNull();
        expect(await page.$('[data-sr-q-edit-box]')).toBeNull();
        expect(await activeIs(page)).toMatchObject({ inSheet: true });
        // refuter N3: a long pinned question (K-4's 140 characters) never makes the sheet oscillate — each scroll holds
        await page.evaluate((t) => { document.querySelector('[data-sr-q-question]').textContent = t; }, LONG);
        for (const y of [43, 90, 121, 300]) {
          const held = await page.evaluate(async (yy) => {
            const d = document.querySelector('[role="dialog"]');
            let events = 0;
            const on = () => { events += 1; };
            d.addEventListener('scroll', on);
            d.scrollTop = yy;
            await new Promise((r) => setTimeout(r, 1200));
            d.removeEventListener('scroll', on);
            return { asked: yy, at: d.scrollTop, events, max: d.scrollHeight - d.clientHeight };
          }, y);
          expect(Math.abs(held.at - Math.min(held.asked, held.max)), `N3 ${w} ${JSON.stringify(held)}`).toBeLessThanOrEqual(1);
          expect(held.events, `N3 ${w} ${JSON.stringify(held)}`).toBeLessThanOrEqual(3);
        }
      } finally { await ctx.close(); }
    }
    // B4: the saved screen opens with "Thesis saved" in view; refuter N1: on the check, the focused Back is in view
    for (const [w, h] of [[320, 700], [390, 844]]) {
      const { ctx, page } = await pageAt(w, h, 'q-ready');
      try {
        await page.click('[data-sr-q-conclude]');
        await page.waitForSelector('[data-sr-q-ready]');
        await page.waitForTimeout(200);
        expect(await page.evaluate(() => document.activeElement?.hasAttribute('data-sr-q-back'))).toBe(true);
        expect(await inViewOf(page, '[data-sr-q-back]'), `N1 ${w}`).toMatchObject({ found: true, inView: true, tapped: true });
        await page.click('[data-sr-save-thesis]');
        await page.waitForSelector('[data-sr-thesis-saved]', { timeout: ROW_TIMEOUT });
        await page.waitForTimeout(300);
        const r = await page.evaluate(() => { const d = document.querySelector('[role="dialog"]').getBoundingClientRect(); const t = document.querySelector('[data-sr-thesis-saved]').getBoundingClientRect(); return { dialogTop: d.top, top: t.top, bottom: t.bottom, vh: innerHeight }; });
        expect(r.top, `B4 ${w} ${JSON.stringify(r)}`).toBeGreaterThanOrEqual(r.dialogTop - 1);
        expect(r.bottom).toBeLessThanOrEqual(r.vh);
      } finally { await ctx.close(); }
    }
    // B2: two columns, scrolled — every row on the right is under its own tap
    const { ctx, page } = await pageAt(1280, 800, 'q-against', '&sheet=880');
    try {
      await page.waitForSelector('[data-sr-q-frame="two-column"]', { timeout: ROW_TIMEOUT });
      await page.evaluate(() => { document.querySelector('[role="dialog"]').scrollTop = 300; });
      await page.waitForTimeout(200);
      // the right column scrolls with the page: never stuck at the sheet's top under the pinned question, out of reach
      const stuckUnder = await page.evaluate(() => {
        const col = document.querySelector('[data-sr-q-rows="right"]').getBoundingClientRect();
        const top = document.querySelector('[data-sr-q-top]').getBoundingClientRect();
        return { colTop: col.top, topTop: top.top, topBottom: top.bottom, under: col.top >= top.top - 1 && col.top < top.bottom };
      });
      expect(stuckUnder.under, `B2 ${JSON.stringify(stuckUnder)}`).toBe(false);
      for (const id of ['real', 'who', 'why', 'breaks', 'know']) {
        const v = await inViewOf(page, `[data-sr-q-rows="right"] [data-sr-q-head="${id}"]`);
        if (v.inView) expect(v.tapped, `B2 ${id} ${JSON.stringify(v)}`).toBe(true);
      }
      await page.evaluate(() => { document.querySelector('[role="dialog"]').scrollTop = 0; });
      await page.waitForTimeout(200);
      for (const id of ['real', 'who', 'why', 'breaks', 'know']) expect(await inViewOf(page, `[data-sr-q-rows="right"] [data-sr-q-head="${id}"]`), `B2 top ${id}`).toMatchObject({ inView: true, tapped: true });
    } finally { await ctx.close(); }
  }, ROW_TIMEOUT);

  it('C8 W-8, W-10 measured: the pinned question is three lines at most and as tall pinned as not, More shows it whole; the saved screen with the five answers has no line under 15 px', async () => {
    const LONG = 'Does AI data-center building lift the optical fiber, cable and connectivity sales of Corning Incorporated over the coming quarters now?';
    for (const [w, h] of [[320, 480], [390, 664]]) {
      const { ctx, page } = await pageAt(w, h, 'q-map');
      try {
        await page.waitForSelector('[data-sr-q-frame]');
        await page.click('[data-sr-q-conversation] button[aria-expanded]'); // room to scroll the top into its pinned place
        await page.evaluate((t) => { document.querySelector('[data-sr-q-question]').textContent = t; }, LONG);
        await page.waitForTimeout(400);
        const at = (y) => page.evaluate(async (yy) => {
          const d = document.querySelector('[role="dialog"]');
          d.scrollTop = yy;
          await new Promise((r) => setTimeout(r, 400));
          const q = document.querySelector('[data-sr-q-question]');
          const cs = getComputedStyle(q);
          return { scrollTop: d.scrollTop, top: document.querySelector('[data-sr-q-top]').getBoundingClientRect().height, q: q.getBoundingClientRect().height, line: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3 };
        }, y);
        const unpinned = await at(0);
        const pinned = await at(200);
        expect(pinned.scrollTop, `W-10 ${w} scrolled`).toBeGreaterThan(0);
        expect(unpinned.q, `W-10 ${w} ${JSON.stringify(unpinned)}`).toBeLessThanOrEqual(unpinned.line * 3 + 1);
        expect(Math.abs(pinned.top - unpinned.top), `W-10 ${w} ${JSON.stringify({ unpinned, pinned })}`).toBeLessThanOrEqual(1);
        await page.evaluate(() => { document.querySelector('[role="dialog"]').scrollTop = 0; });
        await page.waitForTimeout(200);
        expect(await fitOf(page)).toMatchObject({ hscroll: 0, small: [], tiny: [] });
      } finally { await ctx.close(); }
      // More, through the app's own path: the agent's proposed question (92 characters) arrives from the server, is cut at
      // three lines with More and the agent's wording (W-7); More shows it whole, Less cuts it again
      const fresh = await pageAt(w, h, 'q-fresh');
      try {
        await fresh.page.waitForSelector('[data-sr-q-question="stored"]', { timeout: ROW_TIMEOUT });
        await fresh.page.waitForSelector('[data-sr-q-more]', { timeout: ROW_TIMEOUT });
        const q = () => fresh.page.evaluate(() => {
          const el = document.querySelector('[data-sr-q-question]');
          const cs = getComputedStyle(el);
          return { h: el.getBoundingClientRect().height, line: parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3, expanded: document.querySelector('[data-sr-q-more]').getAttribute('aria-expanded') };
        });
        const cut = await q();
        expect(cut.h, `W-10 ${w} cut ${JSON.stringify(cut)}`).toBeLessThanOrEqual(cut.line * 3 + 1);
        expect(await fresh.page.textContent('[data-sr-q-wording]')).toBe('Atlas’s wording');
        expect(await inViewOf(fresh.page, '[data-sr-q-more]'), `W-10 ${w} More under its tap`).toMatchObject({ found: true, tapped: true });
        expect(await fitOf(fresh.page)).toMatchObject({ hscroll: 0, small: [], tiny: [] });
        await shot(fresh.page, 'c8-w10-cut', w, h);
        await fresh.page.click('[data-sr-q-more]');
        await fresh.page.waitForTimeout(200);
        const whole = await q();
        expect(whole.expanded).toBe('true');
        expect(whole.h, `W-10 ${w} More ${JSON.stringify({ whole, cut })}`).toBeGreaterThan(cut.h + 1);
        await shot(fresh.page, 'c8-w10-more', w, h);
        await fresh.page.click('[data-sr-q-more]');
        await fresh.page.waitForTimeout(200);
        expect((await q()).h).toBeLessThanOrEqual(cut.h + 1);
      } finally { await fresh.ctx.close(); }
      const saved = await pageAt(w, h, 'q-ready');
      try {
        await saved.page.click('[data-sr-q-conclude]');
        await saved.page.waitForSelector('[data-sr-q-ready]');
        await saved.page.click('[data-sr-save-thesis]');
        await saved.page.waitForSelector('[data-sr-thesis-saved]', { timeout: ROW_TIMEOUT });
        await saved.page.waitForTimeout(300);
        await shot(saved.page, 'c8-w8-saved', w, h);
        expect(await saved.page.$('[data-sr-saved-answers]')).not.toBeNull();
        expect(await fitOf(saved.page, '[data-screen-label^="Thesis saved"]'), `W-8 ${w}`).toMatchObject({ root: true, hscroll: 0, small: [], tiny: [] });
      } finally { await saved.ctx.close(); }
    }
  }, ROW_TIMEOUT);

  it('1280×800: one column in the hub\'s 720 px sheet; two columns once the sheet is 960 px wide (K-16)', async () => {
    const one = await pageAt(1280, 800, 'q-against');
    try {
      await one.page.waitForSelector('[data-sr-q-frame]');
      expect(await one.page.getAttribute('[data-sr-q-frame]', 'data-sr-q-frame')).toBe('one-column');
    } finally { await one.ctx.close(); }
    const two = await pageAt(1280, 800, 'q-against', '&sheet=960');
    try {
      await two.page.waitForSelector('[data-sr-q-frame="two-column"]', { timeout: ROW_TIMEOUT });
      await settle(two.page);
      await shot(two.page, 'q-against-two-columns', 1280, 800);
      const boxes = await two.page.evaluate(() => {
        const r = (s) => document.querySelector(s)?.getBoundingClientRect();
        return { left: r('[data-sr-q-left]'), right: r('[data-sr-q-rows="right"]') };
      });
      expect(boxes.right.left).toBeGreaterThan(boxes.left.left + boxes.left.width - 1);
      expect(await fitOf(two.page)).toMatchObject({ hscroll: 0, small: [], tiny: [] });
      await two.page.click('[data-sr-q-rows="right"] [data-sr-q-head="know"]');
      await two.page.waitForSelector('[data-sr-q-left] [data-sr-q-panel="know"]');
      expect(await activeIs(two.page)).toMatchObject({ head: 'know' });
    } finally { await two.ctx.close(); }
  }, ROW_TIMEOUT);
});
