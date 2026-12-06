// scripts/idea-page/harness/shoot.mjs
//
// THE IDEA'S PAGE, slice I2 — the shoot script (the build prompt's sections 2 and 5). It opens the built harness (this
// folder's vite.config.mjs) in a real browser for every sample at 390 × 844, 320 × 568 and 1280 × 800, photographs each
// page as it opens, and measures what jsdom cannot:
//   1. no sideways scroll: nothing on the page reaches past the window's width;
//   2. each pin's button at least 44 × 44 px; which pin a tap on each pin's centre reaches, and how much of its button
//      and of its drawn mark a tap reaches (pins on neighbouring sessions overlap: nothing spreads them, IC-7); and a
//      tap on the part of each mark drawn on top, which must choose that mark's pin;
//   2a. the first mark's two figures: apart, inside their cell, and their values level when side by side;
//   2b. the chart's plot: its height the model's box's proportion of its width (IC-7);
//   3. sample 1 at 390: where the chart and the names end against the design's first screen (the device's height less
//      59 px), with and without the design's own bars above the page (36 + 44 + 2 px);
//   4. sample 1 at 320: where the chart ends against the same;
//   5. at 1280: each part's box, to set beside the design's desktop frame.
// At 390 it also goes through sample 11's three night kinds and sample 10's five pins and their count of more, with the
// keyboard (Tab to each pin, then Enter or Space in turn), photographing the pin panel each time.
// On a phone, each pin's mark is tapped at its middle, and the tap must choose the pin whose mark is drawn on top there,
// found from the marks' own boxes and their order, not from the browser's answer to the tap.
// It ends with the faults it found, one a line, and exits 1 if there is any: a sideways scroll, a button under 44 px, a
// mark off its button's centre, a tap that chose another pin than the mark drawn there, figures that meet, leave their
// cell or stand at two levels, a
// plot off the box's proportions, a today date that meets another date, a key that did not choose its pin, an error or
// warning, or a refused request.
//
// NO NETWORK. Every request the page makes is answered from the built folder under a name that resolves nowhere; any
// other request is refused and counted. The harness reads only the twelve sample files, at build time.
//
// Run from the repository's root (README beside it is the precedent's):
//   IDEA_PAGE_HARNESS_OUT=<built> npx vite build --config scripts/idea-page/harness/vite.config.mjs
//   node scripts/idea-page/harness/shoot.mjs <built> <pictures>
// Edge is used where it is installed; IDEA_PAGE_BROWSER names another Chromium. Not part of any test run or CI.
//
// Plain words only in this file (spec RP-16): the app's style scanner reads it.

import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [BUILT, OUT] = process.argv.slice(2);
if (!BUILT || !OUT) throw new Error('Usage: node shoot.mjs <built harness folder> <folder for the pictures>');
// The pictures go to a folder outside the repository; the ones the report shows are copied in by hand.
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const fromRepo = path.relative(REPO, path.resolve(OUT));
if (!(path.isAbsolute(fromRepo) || fromRepo === '..' || fromRepo.startsWith(`..${path.sep}`))) {
  throw new Error(`The folder for the pictures must be outside the repository: ${OUT}`);
}
if (!existsSync(path.join(BUILT, 'index.html'))) throw new Error(`No built harness in ${BUILT}`);
mkdirSync(OUT, { recursive: true });

const ORIGIN = 'http://idea-page-harness.invalid';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2' };
const SAMPLES = Array.from({ length: 12 }, (_, k) => String(k + 1).padStart(2, '0'));
const SIZES = [
  { name: '390', width: 390, height: 844, phone: true },
  { name: '320', width: 320, height: 568, phone: true },
  { name: '1280', width: 1280, height: 800, phone: false },
];
/** The design's first screen: the device's height less 59 px; its bars above the page: 36 + 44 + 2 px. */
const FIRST_SCREEN_LESS = 59;
const DESIGN_BARS = 82;

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const executablePath = process.env.IDEA_PAGE_BROWSER || (existsSync(EDGE) ? EDGE : undefined);
const browser = await chromium.launch({ executablePath, args: ['--use-angle=d3d11'] });
const refused = [];

async function openContext(size) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: size.phone ? 2 : 1,
    isMobile: size.phone,
    hasTouch: size.phone,
  });
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) { refused.push(url.href); return route.abort(); }
    const file = path.join(BUILT, decodeURIComponent(url.pathname));
    if (!file.startsWith(path.resolve(BUILT)) || !existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, body: readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  return context;
}

async function open(context, sample) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto(`${ORIGIN}/index.html?sample=${sample}`);
  await page.waitForSelector('[data-harness-sample]');
  await page.evaluate(() => document.fonts.ready);
  return { page, errors };
}

/** What the page measures of itself: every box is in px of the document, from its top-left corner. */
function measure() {
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { left: +r.left.toFixed(1), top: +(r.top + window.scrollY).toFixed(1), right: +r.right.toFixed(1), bottom: +(r.bottom + window.scrollY).toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) };
  };
  const width = document.documentElement.clientWidth;
  const root = document.querySelector('.ip-root');
  let widest = 0;
  let past = [];
  for (const el of document.querySelectorAll('[data-harness-sample] *')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.right > widest) widest = r.right;
    if (r.right > width + 0.5 || r.left < -0.5) past.push(`${el.tagName.toLowerCase()}${el.dataset.ipPart ? `[${el.dataset.ipPart}]` : ''}${el.dataset.ipPin !== undefined ? `[pin ${el.dataset.ipPin}]` : ''}`);
  }
  past = [...new Set(past)].slice(0, 8);
  // The chart in view, so a point on a pin can be asked which element is on top there; the boxes stay in px of the document.
  const plotEl = document.querySelector('[data-ip-plot]');
  if (plotEl) plotEl.scrollIntoView({ block: 'center' });
  const pins = [...document.querySelectorAll('[data-ip-plot] button')].map((b) => {
    const k = Number(b.dataset.ipPin);
    const r = b.getBoundingClientRect();
    const markEl = document.querySelector(`[data-ip-mark-for="${k}"] [data-ip-pin-mark]`);
    const mark = markEl.getBoundingClientRect();
    const on = (x, y) => { const hit = document.elementFromPoint(x, y); const p = hit && hit.closest('[data-ip-pin]'); return p ? Number(p.dataset.ipPin) : null; };
    const markOnTop = (x, y) => { const hit = document.elementFromPoint(x, y); const m = hit && hit.closest('[data-ip-mark-for]'); return m ? Number(m.dataset.ipMarkFor) : null; };
    // The part of the mark's box where this mark is drawn on top of everything: its middle point is where a tap on the
    // mark goes.
    const shown = [];
    let markAll = 0;
    for (let y = mark.top + 1; y < mark.bottom; y += 2) {
      for (let x = mark.left + 1; x < mark.right; x += 2) {
        markAll += 1;
        if (markOnTop(x, y) === k) shown.push([x, y]);
      }
    }
    const sx = shown.length ? shown.reduce((t, p) => t + p[0], 0) / shown.length : 0;
    const sy = shown.length ? shown.reduce((t, p) => t + p[1], 0) / shown.length : 0;
    const shownPoint = shown.length ? shown.reduce((b, p) => ((p[0] - sx) ** 2 + (p[1] - sy) ** 2 < (b[0] - sx) ** 2 + (b[1] - sy) ** 2 ? p : b)) : null;
    // Which part of the button a tap reaches: every point of a 2 px grid over it, asked which pin is on top there.
    const mine = [];
    let all = 0;
    for (let y = r.top + 1; y < r.bottom; y += 2) {
      for (let x = r.left + 1; x < r.right; x += 2) {
        all += 1;
        if (on(x, y) === k) mine.push([x, y]);
      }
    }
    // The point of that part nearest its middle: where a test tap goes.
    const own = mine.length;
    const mx = own ? mine.reduce((t, p) => t + p[0], 0) / own : 0;
    const my = own ? mine.reduce((t, p) => t + p[1], 0) / own : 0;
    const near = own ? mine.reduce((b, p) => ((p[0] - mx) ** 2 + (p[1] - my) ** 2 < (b[0] - mx) ** 2 + (b[1] - my) ** 2 ? p : b)) : null;
    return {
      pin: k, button: box(b), mark: box(markEl), markSize: [+mark.width.toFixed(1), +mark.height.toFixed(1)],
      centreReaches: on(r.left + r.width / 2, r.top + r.height / 2),
      markCentreReaches: on(mark.left + mark.width / 2, mark.top + mark.height / 2),
      reachShare: all ? +(own / all).toFixed(3) : 0,
      reachPoint: near ? { dx: +(near[0] - r.left).toFixed(1), dy: +(near[1] - r.top).toFixed(1) } : null,
      markShownShare: markAll ? +(shown.length / markAll).toFixed(3) : 0,
      markPoint: shownPoint ? { dx: +(shownPoint[0] - r.left).toFixed(1), dy: +(shownPoint[1] - r.top).toFixed(1) } : null,
    };
  });
  window.scrollTo(0, 0);
  const meet = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const pinMeets = [];
  for (let a = 0; a < pins.length; a += 1) {
    for (let b = a + 1; b < pins.length; b += 1) {
      const buttons = meet(pins[a].button, pins[b].button);
      const marks = meet(pins[a].mark, pins[b].mark);
      if (buttons > 0) pinMeets.push({ pins: [a, b], buttonsShare: +buttons.toFixed(0), marksShare: +marks.toFixed(0) });
    }
  }
  const datesRow = document.querySelector('[data-ip-plot]') && document.querySelector('[data-ip-plot]').nextElementSibling;
  const dates = datesRow ? [...datesRow.children].map(box) : [];
  const parts = {};
  for (const el of document.querySelectorAll('[data-ip-part]')) parts[el.dataset.ipPart] = box(el);
  const plot = document.querySelector('[data-ip-plot]');
  // IC-5: the foot's line beside its bar, on the same row, unless the row is too narrow for both.
  const bar = document.querySelector('[data-ip-bar]');
  const foot = bar ? { bar: box(bar), text: box(bar.nextElementSibling) } : null;
  if (foot) foot.beside = foot.text.left >= foot.bar.right && foot.text.top < foot.bar.bottom && foot.text.bottom > foot.bar.top;
  // The first mark's two figures, each under its label: they never meet, and both stay inside their cell.
  const cell = document.querySelector('[data-ip-part="so-far"]');
  const figureBoxes = [...document.querySelectorAll('[data-ip-figure-box]')];
  const inks = (el) => [...el.querySelectorAll('span')].filter((s) => !s.children.length).map(box);
  let figures = null;
  if (cell && figureBoxes.length === 2) {
    // Inside the cell's content box: its border and padding are not room for words.
    const c = box(cell);
    const cs = getComputedStyle(cell);
    const inner = { left: c.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), right: c.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) };
    const words = figureBoxes.map(inks);
    let figuresMeet = 0;
    for (const a of words[0]) for (const b of words[1]) figuresMeet += meet(a, b);
    const outside = words.flat().filter((w) => w.left < inner.left - 0.5 || w.right > inner.right + 0.5).length;
    const sideBySide = box(figureBoxes[1]).top < box(figureBoxes[0]).bottom;
    // Side by side, the two values start on one line: how far apart their tops are.
    const valueTop = (b) => b.querySelector('[data-ip-figure]').getBoundingClientRect().top;
    const valuesApart = sideBySide ? +Math.abs(valueTop(figureBoxes[0]) - valueTop(figureBoxes[1])).toFixed(1) : null;
    figures = { cell: c, sideBySide, valuesApart, figuresMeet: +figuresMeet.toFixed(0), wordsOutsideCell: outside };
  }
  // The plot's height against the model's box: the SVG's viewBox gives the box.
  const svg = document.querySelector('[data-ip-plot] svg');
  let plotShape = null;
  if (svg) {
    const vb = svg.viewBox.baseVal;
    const pr = document.querySelector('[data-ip-plot]').getBoundingClientRect();
    plotShape = { width: +pr.width.toFixed(1), height: +pr.height.toFixed(1), boxHeight: +((pr.width * vb.height) / vb.width).toFixed(1) };
  }
  return {
    width,
    rootWidth: root ? +root.getBoundingClientRect().width.toFixed(1) : null,
    scrollWidth: document.documentElement.scrollWidth,
    widestRight: +widest.toFixed(1),
    pastTheEdge: past,
    pins,
    pinMeets,
    dates,
    datesMeet: dates.length === 3 ? { entryToday: +meet(dates[0], dates[1]).toFixed(0), todayReview: +meet(dates[1], dates[2]).toFixed(0) } : null,
    plot: plot ? box(plot) : null,
    plotShape,
    parts,
    foot,
    figures,
    pageHeight: document.documentElement.scrollHeight,
    fontStack: root ? getComputedStyle(root.querySelector('h2')).fontFamily : null,
  };
}

/** The font that actually drew a node's text, from the browser itself (a family named in a stack may not be installed). */
async function drawnFonts(page, selector) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
  await cdp.detach();
  return fonts.map((f) => f.familyName);
}

const report = { when: new Date().toISOString(), browser: executablePath || 'the bundled Chromium', version: browser.version(), sizes: SIZES, samples: {}, walks: {}, fonts: {} };

for (const size of SIZES) {
  const context = await openContext(size);
  for (const sample of SAMPLES) {
    const { page, errors } = await open(context, sample);
    await page.screenshot({ path: path.join(OUT, `s${sample}-${size.name}.png`), fullPage: true, scale: 'css' });
    const m = await page.evaluate(measure);
    m.errors = errors;
    if (sample === '01') {
      const limit = size.height - FIRST_SCREEN_LESS;
      const chart = m.parts.chart;
      const names = m.parts.names;
      m.firstScreen = {
        limit,
        chartEnds: chart ? chart.bottom : null,
        namesEnd: names ? names.bottom : null,
        chartWithin: chart ? chart.bottom <= limit : null,
        namesWithin: names ? names.bottom <= limit : null,
        withDesignBars: { chartEnds: chart ? chart.bottom + DESIGN_BARS : null, namesEnd: names ? names.bottom + DESIGN_BARS : null, chartWithin: chart ? chart.bottom + DESIGN_BARS <= limit : null, namesWithin: names ? names.bottom + DESIGN_BARS <= limit : null },
      };
      if (size.name === '390') {
        report.fonts.subject = await drawnFonts(page, '[data-ip-part="head"] h2');
        report.fonts.figure = await drawnFonts(page, '[data-ip-figure]');
      }
    }
    // A tap on each pin's centre, as a finger would: which pin is pressed after it.
    if (size.phone && m.pins.length) {
      m.taps = [];
      const pressed = () => page.evaluate(() => { const on = document.querySelector('[data-ip-plot] button[aria-pressed="true"]'); return on ? Number(on.dataset.ipPin) : null; });
      for (const p of m.pins) {
        await page.locator(`[data-ip-pin="${p.pin}"]`).scrollIntoViewIfNeeded();
        const r = await page.evaluate((k) => { const q = document.querySelector(`[data-ip-pin="${k}"]`).getBoundingClientRect(); return { left: q.left, top: q.top }; }, p.pin);
        // A tap on the mark's own centre; one on the middle of the part of the button a tap reaches; and one on the middle
        // of the part of its mark drawn on top. Before the first, the pin it must choose: of the marks whose boxes hold
        // that point, the one drawn on top, from their stacking order and their place in the page alone.
        const aim = await page.evaluate((k) => {
          const holders = [...document.querySelectorAll('[data-ip-mark-for]')];
          const q = holders.find((h) => Number(h.dataset.ipMarkFor) === k).getBoundingClientRect();
          const x = q.left + q.width / 2;
          const y = q.top + q.height / 2;
          let top = null;
          holders.forEach((h, order) => {
            const b = h.getBoundingClientRect();
            if (x < b.left || x > b.right || y < b.top || y > b.bottom) return;
            const z = Number(getComputedStyle(h).zIndex) || 0;
            if (!top || z > top.z || (z === top.z && order > top.order)) top = { z, order, pin: Number(h.dataset.ipMarkFor) };
          });
          return { x, y, drawnOnTop: top ? top.pin : null };
        }, p.pin);
        await page.mouse.click(aim.x, aim.y);
        const atCentre = await pressed();
        let atReach = null;
        if (p.reachPoint) { await page.mouse.click(r.left + p.reachPoint.dx, r.top + p.reachPoint.dy); atReach = await pressed(); }
        // The part of its mark drawn on top now, with whichever pin these taps left chosen (a chosen mark is lifted).
        const shownNow = await page.evaluate((k) => {
          const mark = document.querySelector(`[data-ip-mark-for="${k}"] [data-ip-pin-mark]`).getBoundingClientRect();
          const pts = [];
          for (let y = mark.top + 1; y < mark.bottom; y += 2) {
            for (let x = mark.left + 1; x < mark.right; x += 2) {
              const hit = document.elementFromPoint(x, y);
              const holder = hit && hit.closest('[data-ip-mark-for]');
              if (holder && Number(holder.dataset.ipMarkFor) === k) pts.push([x, y]);
            }
          }
          if (!pts.length) return null;
          const mx = pts.reduce((t, q) => t + q[0], 0) / pts.length;
          const my = pts.reduce((t, q) => t + q[1], 0) / pts.length;
          return pts.reduce((b, q) => ((q[0] - mx) ** 2 + (q[1] - my) ** 2 < (b[0] - mx) ** 2 + (b[1] - my) ** 2 ? q : b));
        }, p.pin);
        let atShown = null;
        if (shownNow) { await page.mouse.click(shownNow[0], shownNow[1]); atShown = await pressed(); }
        m.taps.push({ pin: p.pin, markDrawnOnTop: aim.drawnOnTop, tapOnMarkPresses: atCentre, tapOnReachPresses: atReach, markShownAtTap: !!shownNow, tapOnShownMarkPresses: atShown });
      }
    }
    report.samples[`${sample}@${size.name}`] = m;
    await page.close();
  }
  await context.close();
}

/** At 390: Tab to each pin in turn and choose it with Enter or Space, alternately; photograph the panel each time. */
const phone = await openContext(SIZES[0]);
for (const sample of ['11', '10']) {
  const { page, errors } = await open(phone, sample);
  const count = await page.locator('[data-ip-plot] button').count();
  const steps = [];
  for (let k = 0; k < count; k += 1) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => (document.activeElement && document.activeElement.dataset.ipPin !== undefined ? Number(document.activeElement.dataset.ipPin) : null));
    const key = k % 2 === 0 ? 'Enter' : 'Space';
    await page.keyboard.press(key);
    const state = await page.evaluate(() => {
      const on = document.querySelector('[data-ip-plot] button[aria-pressed="true"]');
      const panel = document.querySelector('[data-ip-part="pin-panel"]');
      const night = panel && panel.querySelector('[data-ip-night]');
      return {
        pressed: on ? Number(on.dataset.ipPin) : null,
        fact: panel ? panel.querySelector('[data-ip-fact]').textContent : null,
        night: night ? night.dataset.ipNight : null,
        more: panel && panel.querySelector('[data-ip-more]') ? panel.querySelector('[data-ip-more]').textContent : null,
        lastNightShown: !!document.querySelector('[data-ip-part="last-night"]'),
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    const shot = `s${sample}-390-pin${k}.png`;
    await page.locator('[data-ip-part="pin-panel"]').screenshot({ path: path.join(OUT, shot), scale: 'css' });
    steps.push({ tab: k + 1, focused, key, ...state, shot });
  }
  await page.screenshot({ path: path.join(OUT, `s${sample}-390-walked.png`), fullPage: true, scale: 'css' });
  report.walks[sample] = { steps, errors };
  await page.close();
}
await phone.close();
await browser.close();

report.refused = refused;
writeFileSync(path.join(OUT, 'measures.json'), `${JSON.stringify(report, null, 2)}\n`);

// The summary: the checks the prompt names, one line each.
const lines = [];
for (const [at, m] of Object.entries(report.samples)) {
  const small = m.pins.filter((p) => p.button.width < 44 || p.button.height < 44).map((p) => p.pin);
  const overlaps = m.pinMeets.length ? ` pins sharing: ${m.pinMeets.map((x) => `${x.pins.join('+')} (${x.marksShare ? 'marks too' : 'buttons only'})`).join(', ')}` : '';
  const sideways = m.pastTheEdge.length || m.scrollWidth > m.width ? ` SIDEWAYS: ${m.scrollWidth} > ${m.width} ${m.pastTheEdge.join(' ')}` : '';
  const missed = (m.taps || []).filter((t) => t.markShownAtTap && t.tapOnShownMarkPresses !== t.pin).map((t) => t.pin);
  const hidden = m.pins.filter((p) => !p.markPoint).map((p) => p.pin);
  const hiddenAtTap = (m.taps || []).filter((t) => !t.markShownAtTap).map((t) => t.pin);
  const marks = m.pins.length ? ` marks shown ${m.pins.map((p) => p.markShownShare).join('/')}${missed.length ? ` TAP ON A SHOWN MARK MISSED: ${missed}` : ''}${hidden.length ? ` MARK HIDDEN: ${hidden}` : ''}${hiddenAtTap.length ? ` MARK COVERED WHEN TAPPED: ${hiddenAtTap}` : ''}` : '';
  const figs = m.figures ? ` figures ${m.figures.sideBySide ? 'side by side' : 'stacked'}${m.figures.figuresMeet || m.figures.wordsOutsideCell ? ` FIGURES MEET ${m.figures.figuresMeet} / OUTSIDE ${m.figures.wordsOutsideCell}` : ''}` : '';
  lines.push(`${at.padEnd(8)} height ${String(m.pageHeight).padStart(5)}  pins ${m.pins.length}${small.length ? ` UNDER 44: ${small}` : ''}${sideways}${overlaps}${marks}${figs}${m.errors.length ? ` ERRORS: ${m.errors.length}` : ''}`);
}
console.log(lines.join('\n'));
for (const at of ['01@390', '01@320']) console.log(at, JSON.stringify(report.samples[at].firstScreen));
console.log('fonts', JSON.stringify(report.fonts));
for (const [s, w] of Object.entries(report.walks)) console.log(`walk ${s}:`, w.steps.map((x) => `${x.key}->${x.pressed}/${x.night || '-'}${x.more ? '+more' : ''}${x.lastNightShown ? '+last' : ''}`).join(' '), w.errors.length ? `ERRORS ${w.errors.length}` : '');
console.log('refused requests:', refused.length);

// The faults: anything here fails the run.
const faults = [];
for (const [at, m] of Object.entries(report.samples)) {
  if (m.pastTheEdge.length || m.scrollWidth > m.width) faults.push(`${at}: scrolls sideways (${m.scrollWidth} > ${m.width}) ${m.pastTheEdge.join(' ')}`);
  for (const p of m.pins) if (p.button.width < 44 || p.button.height < 44) faults.push(`${at}: pin ${p.pin}'s button is under 44 px`);
  for (const p of m.pins) {
    const off = [(p.mark.left + p.mark.right - p.button.left - p.button.right) / 2, (p.mark.top + p.mark.bottom - p.button.top - p.button.bottom) / 2];
    if (Math.abs(off[0]) > 1 || Math.abs(off[1]) > 1) faults.push(`${at}: pin ${p.pin}'s mark stands ${off[0].toFixed(1)}, ${off[1].toFixed(1)} px off its button's centre`);
  }
  for (const t of m.taps || []) {
    if (t.tapOnMarkPresses !== t.markDrawnOnTop) faults.push(`${at}: a tap on pin ${t.pin}'s mark chose pin ${t.tapOnMarkPresses}, where pin ${t.markDrawnOnTop}'s mark is drawn on top`);
    if (t.markShownAtTap && t.tapOnShownMarkPresses !== t.pin) faults.push(`${at}: a tap on the shown part of pin ${t.pin}'s mark chose pin ${t.tapOnShownMarkPresses}`);
  }
  if (m.figures && (m.figures.figuresMeet || m.figures.wordsOutsideCell)) faults.push(`${at}: the figures meet (${m.figures.figuresMeet} px²) or leave their cell (${m.figures.wordsOutsideCell})`);
  if (m.figures && m.figures.sideBySide && m.figures.valuesApart > 0.5) faults.push(`${at}: the two values stand ${m.figures.valuesApart} px apart`);
  if (m.plotShape && Math.abs(m.plotShape.height - m.plotShape.boxHeight) > 0.5) faults.push(`${at}: the plot is ${m.plotShape.height} px high, the box's proportion gives ${m.plotShape.boxHeight}`);
  if (m.datesMeet && (m.datesMeet.entryToday || m.datesMeet.todayReview)) faults.push(`${at}: the today date meets another date (${m.datesMeet.entryToday} and ${m.datesMeet.todayReview} px²)`);
  if (m.errors.length) faults.push(`${at}: ${m.errors.length} errors or warnings: ${m.errors[0].slice(0, 120)}`);
}
for (const [s, w] of Object.entries(report.walks)) {
  w.steps.forEach((x, k) => { if (x.focused !== k || x.pressed !== k) faults.push(`walk ${s}: Tab ${k + 1} focused pin ${x.focused} and ${x.key} left pin ${x.pressed} pressed`); });
  if (w.errors.length) faults.push(`walk ${s}: ${w.errors.length} errors or warnings`);
}
if (refused.length) faults.push(`${refused.length} requests refused: ${refused.slice(0, 3).join(' ')}`);
console.log(`faults: ${faults.length}`);
for (const f of faults) console.log(`  ${f}`);
process.exitCode = faults.length ? 1 : 0;
