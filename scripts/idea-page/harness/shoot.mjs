// scripts/idea-page/harness/shoot.mjs
//
// THE IDEA'S PAGE, slice I2 — the shoot script (the build prompt's sections 2 and 5). It opens the built harness (this
// folder's vite.config.mjs) in a real browser for every sample at 390 × 844, 320 × 568 and 1280 × 800, photographs each
// page as it opens, and measures what jsdom cannot:
//   1. no sideways scroll: nothing on the page reaches past the window's width;
//   2. each pin's button at least 44 × 44 px; which pin a tap on each pin's centre reaches, and how much of its button
//      and of its drawn mark a tap reaches; and a tap on the part of each mark drawn on top, which must choose that
//      mark's pin;
//   2c. the pins spread along the idea's line (Amendment C, ID-4), with each pin chosen in turn: whether two pins' drawn
//      marks meet (each mark's own shape, a circle, a diamond or a square, its border in and its ring of the page's
//      ground out; the least distance between the two shapes, and their shared area on a 0.1 px grid), how far apart
//      their centres stand, and each pin's own share of its button
//      (the part of it where a tap chooses that pin, on a 2 px grid, 4 px² a point), which must be 576 px² at the least;
//      and, a reading and not a fault, how far the chosen pin's ring (its widest shadow) stands from each other mark;
//   2d. the chart's points at their size in px (ID-19), and the gap between neighbouring rings of points that are not
//      final (ID-9), which must not touch;
//   2e. on a wide page, the chart's group starting the page's gap under the head and marks, however long the thesis
//      (ID-11);
//   2a. the first mark's two figures: apart, inside their cell, and their values level when side by side;
//   2b. the chart's plot: its height the model's box's proportion of its width (IC-7);
//   3. sample 1 at 390: where the chart and the names end against the design's first screen (the device's height less
//      59 px), with and without the design's own bars above the page (36 + 44 + 2 px);
//   4. sample 1 at 320: where the chart ends against the same;
//   5. at 1280: each part's box, to set beside the design's desktop frame.
// At 390 it also goes through sample 11's three night kinds and sample 10's five pins and their count of more, with the
// keyboard (Tab to each pin, then Enter or Space in turn), photographing the pin panel each time. Last, it opens sample 10
// at 390 with the system's colours forced (ID-15), photographs the chart's block and reads what the forced rule did.
// On a phone, each pin's mark is tapped at its middle, and the tap must choose the pin whose mark is drawn on top there,
// found from the marks' own boxes and their order, not from the browser's answer to the tap.
// Amendment D adds, on every page with pins and with each pin chosen in turn (IE-6): the chosen pin's span on the plot's
// foot and its guide, read from the browser's own drawing (each line's ends as the browser resolved them, in px), with
// the chosen mark's offset from its span's middle; on every page, each name tile's words, inside the tile and broken only
// at a space (IE-3, which the hub held back for a check at 320); the link to the panel, drawn on a narrow page alone
// (IE-9); at 320, a tap on sample 10's link, after which the panel's top must be in the window; and, with the colours
// forced, the second mark's ring and centre and the foot's pieces (IE-8). Pictures for the report as well: sample 10's
// chart block with its first pin chosen at 390 and 320, and named parts of samples 3, 4, 5, 9 and 10.
//
// It ends with the faults it found, one a line, and exits 1 if there is any: a sideways scroll, a button under 44 px, a
// mark off its button's centre, a tap that chose another pin than the mark drawn there, two pins' marks that meet, a pin
// whose own share of its button is under 576 px², rings of points not final that touch, a wide page whose chart starts
// lower than the gap under the marks, figures that meet, leave their cell or stand at two levels, a plot off the box's
// proportions, a today date that meets another date, a key that did not choose its pin, a forced palette the page did not
// follow, an error or warning, or a refused request; and from Amendment D, a chosen pin with no span, a guide whose end
// falls outside its span or off the plot's foot, or whose start is off the chosen mark, a name tile's words outside the
// tile or a word broken across two lines, a link drawn on a page that is not narrow or not drawn on one that is, a tap on
// the link that leaves the panel's top out of the window, and a forced palette the second mark or the foot did not follow.
// Amendment E moves the link's line to 900 px: it must be drawn below 900 px and not from it (IF-4), and 44 px tall where
// drawn (IF-5); at 390 it is tapped too. With the colours forced (IF-6), the filled pieces must be in the text colour
// with no line and the empty ones in the ground colour inside a 1 px line of the text colour; no filled piece may share
// a ground colour with an empty one, and the palette's ground and text colours must differ (review EL3); every piece's
// box must be as it was before the palette was forced (an empty one 1 px wider on each side, its line); and
// the chosen pin's span in the chosen item's colour, as its ring is.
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
/** Amendment D: the parts the report shows, photographed alone (sample@size: the parts' names). */
const PART_SHOTS = {
  '05@390': ['chart'], '09@390': ['chart'], '03@390': ['names'], '03@320': ['names'], '04@390': ['so-far'], '10@390': ['names'],
};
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
  // The points' sizes in px: a circle's box is its fill's, twice its radius (ID-19).
  const radii = {};
  for (const [name, sel] of [['end', '[data-ip-end]'], ['ring', '[data-ip-context-end]'], ['hollow', '[data-ip-hollow]'], ['dot', '[data-ip-dot]']]) {
    const sizes = [...document.querySelectorAll(`[data-ip-points] ${sel}`)].map((c) => +(c.getBoundingClientRect().width / 2).toFixed(2));
    if (sizes.length) radii[name] = [...new Set(sizes)];
  }
  // Neighbouring rings of points not final: the gap between their edges, each ring's reach its radius and half its stroke.
  const hollow = [...document.querySelectorAll('[data-ip-points] [data-ip-hollow]')].map((c) => {
    const r = c.getBoundingClientRect();
    return { i: Number(c.dataset.ipHollow), x: r.left + r.width / 2, reach: r.width / 2 + parseFloat(getComputedStyle(c).strokeWidth) / 2 };
  });
  const ringGaps = [];
  for (let k = 1; k < hollow.length; k += 1) if (hollow[k].i === hollow[k - 1].i + 1) ringGaps.push(+(hollow[k].x - hollow[k - 1].x - hollow[k].reach - hollow[k - 1].reach).toFixed(2));
  // On a wide page: how far under the head and marks the chart's group starts, and the thesis's foot beside it (ID-11).
  const lead = document.querySelector('.ip-lead');
  const run = document.querySelector('.ip-run');
  const thesisCol = document.querySelector('.ip-thesis-col');
  const wide = lead && run ? {
    gap: parseFloat(getComputedStyle(document.querySelector('.ip-page')).getPropertyValue('--ip-gap')),
    runUnderLead: +(run.getBoundingClientRect().top - lead.getBoundingClientRect().bottom).toFixed(1),
    runBesideThesis: thesisCol ? run.getBoundingClientRect().top < thesisCol.getBoundingClientRect().bottom : null,
    columns: getComputedStyle(document.querySelector('.ip-page')).gridTemplateColumns,
  } : null;
  // Amendment D, IE-3: each name tile's words, inside the tile's content box, and each line of them starting after a space.
  const nameWords = [...document.querySelectorAll('[data-ip-name]')].map((tile) => {
    const t = tile.getBoundingClientRect();
    const ts = getComputedStyle(tile);
    const inner = { left: t.left + parseFloat(ts.borderLeftWidth) + parseFloat(ts.paddingLeft), right: t.right - parseFloat(ts.borderRightWidth) - parseFloat(ts.paddingRight) };
    const leaves = [...tile.querySelectorAll('span')].filter((s) => !s.children.length && s.textContent.trim());
    const outside = leaves.filter((s) => { const r = s.getBoundingClientRect(); return r.left < inner.left - 0.5 || r.right > inner.right + 0.5; }).map((s) => s.textContent);
    const broken = [];
    let lines = 0;
    for (const s of leaves) {
      const node = s.firstChild;
      const text = node.textContent;
      const range = document.createRange();
      let lastTop = null;
      for (let i = 0; i < text.length; i += 1) {
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getClientRects()[0];
        if (!r) continue;
        if (lastTop === null || r.top > lastTop + 1) {
          lines += 1;
          if (lastTop !== null && !/\s/.test(text[i - 1]) && !/\s/.test(text[i])) broken.push(`${text.slice(0, i)}|${text.slice(i)}`);
        }
        lastTop = lastTop === null ? r.top : Math.max(lastTop, r.top);
      }
    }
    return { name: tile.dataset.ipName, width: +t.width.toFixed(1), lines, outside, broken };
  });
  // IE-9: the link to the panel, drawn or not, and its box.
  const linkEl = document.querySelector('[data-ip-to-panel]');
  const link = linkEl ? { shown: getComputedStyle(linkEl).display !== 'none', box: box(linkEl), text: linkEl.textContent } : null;
  return {
    nameWords,
    link,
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
    radii,
    ringGaps,
    wide,
    pageHeight: document.documentElement.scrollHeight,
    fontStack: root ? getComputedStyle(root.querySelector('h2')).fontFamily : null,
  };
}

/**
 * The pins spread (Amendment C, ID-4), with each pin chosen in turn, the opening pin first and chosen again at the end:
 * for each pair, how far apart their marks' centres stand, the least distance between their two shapes (at zero or below
 * they meet) and the area the two shapes share; and each pin's own share of its button. A mark's shape is read from its
 * own boxes: a shake's circle fills its box; a sale's diamond is a square set on its corner, whose box reaches its
 * corners; a delisting's square fills its box. Their rounded corners are counted in, so a distance is never more than the
 * drawn shapes' and a shared area never less: a meeting it reports may be a near miss, and none is missed.
 * Each shape's border is in, its ring of the page's ground (a shadow) out. The least distance is each shape's edge, at
 * every tenth of a degree round its centre, measured against the other shape's own distance from a point.
 * For each pair that holds the chosen pin, a reading as well, not a fault: how far the chosen pin's ring stands from the
 * other mark, the ring reaching as far as the widest shadow drawn round its shape (the selected ring's outer band).
 */
async function spreadMeasure() {
  const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
  const buttons = () => [...document.querySelectorAll('[data-ip-plot] button')];
  const plot = document.querySelector('[data-ip-plot]');
  if (!plot || buttons().length === 0) return null;
  plot.scrollIntoView({ block: 'center' });
  await frame();
  const pressedNow = () => buttons().findIndex((b) => b.getAttribute('aria-pressed') === 'true');
  const opening = pressedNow();
  const shapeOf = (k) => {
    const mark = document.querySelector(`[data-ip-mark-for="${k}"] [data-ip-pin-mark]`);
    const kind = mark.dataset.ipPinMark;
    const el = kind === 'shake' ? mark : mark.firstElementChild;
    const r = el.getBoundingClientRect();
    const spreads = [...getComputedStyle(el).boxShadow.matchAll(/(-?[0-9.]+)px (-?[0-9.]+)px (-?[0-9.]+)px (-?[0-9.]+)px/g)].map((s) => Number(s[4]));
    return { kind, cx: r.left + r.width / 2, cy: r.top + r.height / 2, half: r.width / 2, ring: Math.max(0, ...spreads) };
  };
  const inside = (s, x, y) => {
    const dx = Math.abs(x - s.cx);
    const dy = Math.abs(y - s.cy);
    if (s.kind === 'shake') return dx * dx + dy * dy <= s.half * s.half;
    return s.kind === 'sold_at_line' ? dx + dy <= s.half : Math.max(dx, dy) <= s.half;
  };
  // A point's distance from a shape's edge, below zero inside it: a circle; a square; a diamond, a square in axes turned
  // an eighth, its half side half / sqrt 2.
  const squareFrom = (dx, dy, h) => {
    const qx = Math.abs(dx) - h;
    const qy = Math.abs(dy) - h;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0);
  };
  const from = (s, x, y) => {
    const dx = x - s.cx;
    const dy = y - s.cy;
    if (s.kind === 'shake') return Math.hypot(dx, dy) - s.half;
    if (s.kind === 'sold_at_line') return squareFrom((dx + dy) / Math.SQRT2, (dx - dy) / Math.SQRT2, s.half / Math.SQRT2);
    return squareFrom(dx, dy, s.half);
  };
  // How far a shape's edge stands from its centre at an angle: a circle's radius; a square's and a diamond's from their norms.
  const edge = (s, c, n) => (s.kind === 'shake' ? s.half : s.kind === 'sold_at_line' ? s.half / (Math.abs(c) + Math.abs(n)) : s.half / Math.max(Math.abs(c), Math.abs(n)));
  const clearOf = (a, b) => {
    let least = Infinity;
    for (let t = 0; t < 3600; t += 1) {
      const c = Math.cos((t * Math.PI) / 1800);
      const n = Math.sin((t * Math.PI) / 1800);
      const r = edge(a, c, n);
      least = Math.min(least, from(b, a.cx + r * c, a.cy + r * n));
    }
    return least;
  };
  const shared = (a, b) => {
    const left = Math.max(a.cx - a.half, b.cx - b.half);
    const right = Math.min(a.cx + a.half, b.cx + b.half);
    const top = Math.max(a.cy - a.half, b.cy - b.half);
    const bottom = Math.min(a.cy + a.half, b.cy + b.half);
    let n = 0;
    for (let y = top + 0.05; y < bottom; y += 0.1) for (let x = left + 0.05; x < right; x += 0.1) if (inside(a, x, y) && inside(b, x, y)) n += 1;
    return +(n * 0.01).toFixed(2);
  };
  const on = (x, y) => { const hit = document.elementFromPoint(x, y); const p = hit && hit.closest('[data-ip-pin]'); return p ? Number(p.dataset.ipPin) : null; };
  const ownArea = (b, k) => {
    const r = b.getBoundingClientRect();
    let n = 0;
    for (let y = r.top + 1; y < r.bottom; y += 2) for (let x = r.left + 1; x < r.right; x += 2) if (on(x, y) === k) n += 1;
    return n * 4;
  };
  const states = [];
  for (const chosen of [opening, ...buttons().map((_, k) => k).filter((k) => k !== opening)]) {
    if (pressedNow() !== chosen) { buttons()[chosen].click(); await frame(); }
    const shapes = buttons().map((_, k) => shapeOf(k));
    const pairs = [];
    for (let a = 0; a < shapes.length; a += 1) {
      for (let b = a + 1; b < shapes.length; b += 1) {
        const d = Math.hypot(shapes[b].cx - shapes[a].cx, shapes[b].cy - shapes[a].cy);
        const pair = { pins: [a, b], apart: +d.toFixed(2), clear: +clearOf(shapes[a], shapes[b]).toFixed(2), shared: shared(shapes[a], shapes[b]) };
        if (a === chosen || b === chosen) {
          const other = a === chosen ? b : a;
          pair.ringClear = +(clearOf(shapes[other], shapes[chosen]) - shapes[chosen].ring).toFixed(2);
          pair.ring = shapes[chosen].ring;
        }
        pairs.push(pair);
      }
    }
    // Amendment D, IE-6: the chosen pin's span and its guide, as the browser resolved each line's ends, in px of the
    // window; the chosen mark's centre from its own box.
    const layer = document.querySelector('[data-ip-pin-span-layer]');
    const spanEl = layer && layer.querySelector('[data-ip-span]');
    const guideEl = layer && layer.querySelector('[data-ip-guide]');
    let span = null;
    if (spanEl && guideEl) {
      const l = layer.getBoundingClientRect();
      const ends = [spanEl.x1.baseVal.value, spanEl.x2.baseVal.value].map((v) => l.left + v);
      const left = Math.min(...ends);
      const right = Math.max(...ends);
      const middle = (left + right) / 2;
      const footY = l.top + spanEl.y1.baseVal.value;
      const g = { x1: l.left + guideEl.x1.baseVal.value, y1: l.top + guideEl.y1.baseVal.value, x2: l.left + guideEl.x2.baseVal.value, y2: l.top + guideEl.y2.baseVal.value };
      const mark = shapes[chosen];
      span = {
        left: +left.toFixed(2), right: +right.toFixed(2), width: +(right - left).toFixed(2),
        footFromPlot: +(footY - l.bottom).toFixed(2), level: Math.abs(spanEl.y2.baseVal.value - spanEl.y1.baseVal.value) < 0.01,
        markFromMiddle: +(mark.cx - middle).toFixed(2),
        guideStartFromMark: [+(g.x1 - mark.cx).toFixed(2), +(g.y1 - mark.cy).toFixed(2)],
        guideEndFromMiddle: +(g.x2 - middle).toFixed(2),
        guideEndInside: g.x2 >= left - 0.01 && g.x2 <= right + 0.01,
        guideEndFromFoot: +(g.y2 - footY).toFixed(2),
        upright: Math.abs(g.x2 - g.x1) < 0.01,
        dash: getComputedStyle(guideEl).strokeDasharray,
        stroke: getComputedStyle(spanEl).strokeWidth,
      };
    }
    states.push({ chosen, pressed: pressedNow(), own: buttons().map((b, k) => ownArea(b, k)), pairs, span });
  }
  if (pressedNow() !== opening) { buttons()[opening].click(); await frame(); }
  window.scrollTo(0, 0);
  const pairs = states.flatMap((s) => s.pairs);
  return {
    states,
    ownLeast: Math.min(...states.flatMap((s) => s.own)),
    sharedMost: pairs.length ? Math.max(...pairs.map((p) => p.shared)) : null,
    clearLeast: pairs.length ? Math.min(...pairs.map((p) => p.clear)) : null,
    apartLeast: pairs.length ? Math.min(...pairs.map((p) => p.apart)) : null,
    ringClearLeast: pairs.length ? Math.min(...pairs.filter((p) => p.ringClear !== undefined).map((p) => p.ringClear)) : null,
    openingAgain: pressedNow() === opening,
    // IE-6's reading: each pin's offset from its span's middle, in px, at this size, in the pins' own order.
    markFromMiddle: buttons().map((_, k) => { const s = states.find((x) => x.chosen === k); return s && s.span ? s.span.markFromMiddle : null; }),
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
    m.spread = await page.evaluate(spreadMeasure);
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
    // Amendment D: the parts the report shows, each photographed alone.
    for (const part of PART_SHOTS[`${sample}@${size.name}`] || []) {
      await page.locator(`[data-ip-part="${part}"]`).screenshot({ path: path.join(OUT, `s${sample}-${size.name}-${part}.png`), scale: 'device' });
    }
    // IE-6: sample 10's chart block with its first pin chosen, on a phone. IE-9: a tap on the link under the legend, at 320
    // and, from Amendment E (IF-4), at 390; the tap lands in its padding, 3 px under its top, above its words (IF-5).
    if (sample === '10' && size.phone) {
      await page.evaluate(() => window.scrollTo(0, 0));
      // Chosen by the button's own click, as a key would: pins' marks may lie over each other's buttons.
      await page.evaluate(() => document.querySelector('[data-ip-pin="0"]').click());
      await page.locator('[data-ip-part="chart"]').screenshot({ path: path.join(OUT, `s10-${size.name}-pin0-chart.png`), scale: 'device' });
      const before = await page.evaluate(() => ({ hash: location.hash, entries: history.length }));
      const link = await page.evaluate(() => { const a = document.querySelector('[data-ip-to-panel]'); return a && getComputedStyle(a).display !== 'none' ? a.textContent : null; });
      if (link !== null) {
        await page.locator('[data-ip-to-panel]').scrollIntoViewIfNeeded();
        const at = await page.evaluate(() => { const r = document.querySelector('[data-ip-to-panel]').getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 40), y: r.top + 3 }; });
        const panelBefore = await page.evaluate(() => { const r = document.querySelector('[data-ip-part="pin-panel"]').getBoundingClientRect(); return { top: +r.top.toFixed(1), inView: r.top >= 0 && r.top < innerHeight }; });
        await page.mouse.click(at.x, at.y);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        const after = await page.evaluate(() => {
          const panel = document.querySelector('[data-ip-part="pin-panel"]');
          const r = panel.getBoundingClientRect();
          return { hash: location.hash, panelId: panel.id, entries: history.length, panelTop: +r.top.toFixed(1), panelInView: r.top >= 0 && r.top < innerHeight, scrollY: Math.round(scrollY), height: innerHeight, pressed: Number(document.querySelector('[data-ip-plot] button[aria-pressed="true"]').dataset.ipPin) };
        });
        await page.screenshot({ path: path.join(OUT, `s10-${size.name}-link-tapped.png`), scale: 'device' });
        m.linkTap = { text: link, before, panelBefore, after, shot: `s10-${size.name}-link-tapped.png` };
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

/**
 * Sample 10 at 390 with the system's colours forced (ID-15): the chart's block photographed, and what the rule did. From
 * Amendment D (IE-8), the second mark's ring and centre and the foot's pieces as well, the guide's strength, and the whole
 * page photographed.
 */
{
  const context = await openContext(SIZES[0]);
  const { page, errors } = await open(context, '10');
  // Amendment E, IF-6: each piece's box before the palette is forced, to read that the empty pieces' line moves nothing.
  const pieceBoxes = () => page.evaluate(() => [...document.querySelectorAll('[data-ip-bar] [data-ip-piece]')].map((el) => {
    const r = el.getBoundingClientRect();
    return [el.dataset.ipPiece, +r.left.toFixed(2), +r.top.toFixed(2), +r.width.toFixed(2), +r.height.toFixed(2)];
  }));
  const piecesUnforced = await pieceBoxes();
  await page.emulateMedia({ forcedColors: 'active' });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const piecesForced = await pieceBoxes();
  const forced = await page.evaluate(() => {
    const probe = document.createElement('span');
    probe.style.color = 'CanvasText';
    document.body.appendChild(probe);
    const text = getComputedStyle(probe).color;
    probe.style.color = 'Highlight';
    const chosenColour = getComputedStyle(probe).color;
    probe.style.color = 'Canvas';
    const canvas = getComputedStyle(probe).color;
    probe.remove();
    const ring = getComputedStyle(document.querySelector('[data-ip-plot] .ip-pin[aria-pressed="true"] [data-ip-ring]'));
    // The chosen pin's span is read on its own (IF-6): it takes the chosen item's colour, not the text colour.
    const strokes = [...document.querySelectorAll('[data-ip-part="chart"] svg line:not([data-ip-span]), [data-ip-part="chart"] svg path, [data-ip-part="chart"] svg [data-ip-fill="ground"]')].map((el) => getComputedStyle(el).stroke);
    const inks = [...document.querySelectorAll('[data-ip-part="chart"] svg [data-ip-fill="ink"]')].map((el) => getComputedStyle(el).fill);
    return {
      matches: matchMedia('(forced-colors: active)').matches,
      text,
      chosenColour,
      outline: { style: ring.outlineStyle, width: ring.outlineWidth, colour: ring.outlineColor, offset: ring.outlineOffset },
      shadows: [...new Set([...document.querySelectorAll('[data-ip-ring]')].map((el) => getComputedStyle(el).boxShadow))],
      strokes: [...new Set(strokes)],
      strokeCount: strokes.length,
      inks: [...new Set(inks)],
      held: {
        ring: [...document.querySelectorAll('[data-ip-held-ring]')].map((el) => getComputedStyle(el).stroke),
        centre: [...document.querySelectorAll('[data-ip-held-mark] [data-ip-fill="ink"]')].map((el) => getComputedStyle(el).fill),
      },
      canvas,
      // Each piece: its kind, its ground, and its line (style, width and colour of its top border; IF-6 asks all four sides).
      pieces: [...document.querySelectorAll('[data-ip-bar] [data-ip-piece]')].map((el) => {
        const s = getComputedStyle(el);
        const sides = ['Top', 'Right', 'Bottom', 'Left'].map((k) => `${s[`border${k}Style`]} ${s[`border${k}Width`]} ${s[`border${k}Color`]}`);
        return [el.dataset.ipPiece, s.backgroundColor, new Set(sides).size === 1 ? sides[0] : sides.join(' / ')];
      }),
      guideOpacity: [...document.querySelectorAll('[data-ip-guide]')].map((el) => getComputedStyle(el).opacity),
      spanStroke: [...document.querySelectorAll('[data-ip-span]')].map((el) => getComputedStyle(el).stroke),
    };
  });
  await page.locator('[data-ip-part="chart"]').screenshot({ path: path.join(OUT, 's10-390-forced.png'), scale: 'css' });
  // No picture of the whole page here: in this Edge that turns forced colours off (I2's report). The window's own picture,
  // at the page's top with the second mark, and the foot alone keep them on.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(OUT, 's10-390-forced-top.png'), scale: 'device' });
  await page.locator('[data-ip-part="foot"]').screenshot({ path: path.join(OUT, 's10-390-forced-foot.png'), scale: 'device' });
  report.forced = { ...forced, piecesUnforced, piecesForced, errors, shot: 's10-390-forced.png', top: 's10-390-forced-top.png', foot: 's10-390-forced-foot.png' };
  await page.close();
  await context.close();
}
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
  const spread = m.spread ? ` own ≥ ${m.spread.ownLeast} px²${m.spread.apartLeast !== null ? ` centres ≥ ${m.spread.apartLeast} px apart, marks ≥ ${m.spread.clearLeast} px apart, shared ≤ ${m.spread.sharedMost} px², chosen ring ≥ ${m.spread.ringClearLeast} px from a mark` : ''}` : '';
  const rings = m.ringGaps.length ? ` rings ≥ ${Math.min(...m.ringGaps)} px apart` : '';
  const wideAt = at.endsWith('@1280') && m.wide ? ` chart ${m.wide.runUnderLead} px under the marks` : '';
  const spans = m.spread && m.spread.states.some((s) => s.span) ? ` marks from their spans' middles ${m.spread.markFromMiddle.join('/')} px` : '';
  const linkShown = m.link ? ` link ${m.link.shown ? 'drawn' : 'not drawn'}` : '';
  lines.push(`${at.padEnd(8)} height ${String(m.pageHeight).padStart(5)}  pins ${m.pins.length}${small.length ? ` UNDER 44: ${small}` : ''}${sideways}${overlaps}${marks}${spread}${spans}${linkShown}${rings}${wideAt}${figs}${m.errors.length ? ` ERRORS: ${m.errors.length}` : ''}`);
}
console.log('forced', JSON.stringify(report.forced));
console.log(lines.join('\n'));
for (const at of ['01@390', '01@320']) console.log(at, JSON.stringify(report.samples[at].firstScreen));
for (const at of ['10@390', '10@320']) if (report.samples[at].linkTap) console.log(at, 'link tap', JSON.stringify(report.samples[at].linkTap));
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
  if (m.spread) {
    for (const s of m.spread.states) {
      for (const p of s.pairs) if (p.clear <= 0 || p.shared > 0) faults.push(`${at}: with pin ${s.chosen} chosen, pins ${p.pins.join(' and ')}'s marks meet (${p.clear} px apart, ${p.shared} px² shared)`);
      s.own.forEach((area, k) => { if (area < 576) faults.push(`${at}: with pin ${s.chosen} chosen, pin ${k}'s own share of its button is ${area} px², under 576`); });
      if (s.pressed !== s.chosen) faults.push(`${at}: choosing pin ${s.chosen} left pin ${s.pressed} pressed`);
    }
    if (!m.spread.openingAgain) faults.push(`${at}: the opening pin was not chosen again after the spread's measures`);
  }
  for (const g of m.ringGaps) if (g <= 0) faults.push(`${at}: two rings of points not final touch (${g} px apart)`);
  if (at.endsWith('@1280') && m.wide && Math.abs(m.wide.runUnderLead - m.wide.gap) > 0.5) faults.push(`${at}: the chart's group starts ${m.wide.runUnderLead} px under the marks, not the page's gap of ${m.wide.gap}`);
  if (m.figures && (m.figures.figuresMeet || m.figures.wordsOutsideCell)) faults.push(`${at}: the figures meet (${m.figures.figuresMeet} px²) or leave their cell (${m.figures.wordsOutsideCell})`);
  if (m.figures && m.figures.sideBySide && m.figures.valuesApart > 0.5) faults.push(`${at}: the two values stand ${m.figures.valuesApart} px apart`);
  if (m.plotShape && Math.abs(m.plotShape.height - m.plotShape.boxHeight) > 0.5) faults.push(`${at}: the plot is ${m.plotShape.height} px high, the box's proportion gives ${m.plotShape.boxHeight}`);
  if (m.datesMeet && (m.datesMeet.entryToday || m.datesMeet.todayReview)) faults.push(`${at}: the today date meets another date (${m.datesMeet.entryToday} and ${m.datesMeet.todayReview} px²)`);
  if (m.errors.length) faults.push(`${at}: ${m.errors.length} errors or warnings: ${m.errors[0].slice(0, 120)}`);
  // Amendment D, IE-6: a chosen pin's span on the plot's foot, its guide from the mark to inside the span.
  for (const s of (m.spread ? m.spread.states : [])) {
    const g = s.span;
    if (!g) { faults.push(`${at}: with pin ${s.chosen} chosen, no span is drawn`); continue; }
    if (!g.guideEndInside) faults.push(`${at}: with pin ${s.chosen} chosen, the guide ends ${g.guideEndFromMiddle} px from its span's middle, outside the span (${g.width} px wide)`);
    if (Math.abs(g.guideEndFromFoot) > 0.5 || Math.abs(g.footFromPlot) > 0.5 || !g.level) faults.push(`${at}: with pin ${s.chosen} chosen, the span or the guide's end is off the plot's foot (${g.footFromPlot}, ${g.guideEndFromFoot} px)`);
    if (Math.abs(g.guideStartFromMark[0]) > 1 || Math.abs(g.guideStartFromMark[1]) > 1) faults.push(`${at}: with pin ${s.chosen} chosen, the guide starts ${g.guideStartFromMark.join(', ')} px off the mark's centre`);
    if (!(g.width > 0)) faults.push(`${at}: with pin ${s.chosen} chosen, the span is ${g.width} px wide`);
  }
  // IE-3: each name tile's words inside it, broken only at a space.
  for (const w of m.nameWords) {
    if (w.outside.length) faults.push(`${at}: ${w.name}'s words leave its tile: ${w.outside.join(' | ')}`);
    if (w.broken.length) faults.push(`${at}: ${w.name}'s words break inside a word: ${w.broken.join(' | ')}`);
  }
  // IE-9: the link drawn only where a pin is chosen; below 900 px, on the narrow and the phone layouts (Amendment E, IF-4),
  // and with a tap area 44 px tall (IF-5).
  const linkPage = m.rootWidth !== null && m.rootWidth < 900;
  if (m.pins.length && (!m.link || m.link.shown !== linkPage)) faults.push(`${at}: the link to the panel is ${m.link && m.link.shown ? 'drawn' : 'not drawn'} on a page ${m.rootWidth} px wide`);
  if (m.link && m.link.shown && !(m.link.box.height >= 44 - 0.01)) faults.push(`${at}: the link to the panel is ${m.link.box.height} px tall, under 44`);
  if (!m.pins.length && m.link) faults.push(`${at}: a link to the panel with no pin`);
  if (m.linkTap && (!m.linkTap.after.panelInView || m.linkTap.after.hash !== `#${m.linkTap.after.panelId}`)) faults.push(`${at}: a tap on the link left the panel's top at ${m.linkTap.after.panelTop} px, the address at ${m.linkTap.after.hash}`);
}
for (const [s, w] of Object.entries(report.walks)) {
  w.steps.forEach((x, k) => { if (x.focused !== k || x.pressed !== k) faults.push(`walk ${s}: Tab ${k + 1} focused pin ${x.focused} and ${x.key} left pin ${x.pressed} pressed`); });
  if (w.errors.length) faults.push(`walk ${s}: ${w.errors.length} errors or warnings`);
}
{
  const f = report.forced;
  if (!f.matches) faults.push('forced palette: the page was not shown with the system\'s colours forced');
  if (f.outline.style !== 'solid' || f.outline.colour !== f.chosenColour) faults.push(`forced palette: the chosen pin's ring is ${JSON.stringify(f.outline)}, not an outline in the chosen item's colour`);
  if (f.shadows.some((s) => s !== 'none')) faults.push(`forced palette: a ring keeps its shadow (${f.shadows.join(' | ')})`);
  if (!f.strokeCount || f.strokes.some((s) => s !== f.text) || f.inks.some((s) => s !== f.text)) faults.push(`forced palette: the chart draws ${[...f.strokes, ...f.inks].join(', ')}, not the system's text colour ${f.text}`);
  if (f.errors.length) faults.push(`forced palette: ${f.errors.length} errors or warnings`);
  // IE-8: the second mark and the foot, in the system's colours; the guide at full strength.
  if (!f.held.ring.length || [...f.held.ring, ...f.held.centre].some((c) => c !== f.text)) faults.push(`forced palette: the second mark draws ${[...f.held.ring, ...f.held.centre].join(', ')}, not the system's text colour`);
  // IF-6: filled pieces in the text colour with no line; empty pieces in the ground colour inside a 1 px line of the text
  // colour; and that line moves no piece: each filled piece's box is as it was before the palette was forced, and each
  // empty piece's reaches 1 px past it on every side. Apart from how each piece is drawn, the two kinds must differ: no
  // filled piece's ground may be an empty piece's, and the palette's ground and text colours must not be one colour
  // (review EL3: a check of the whole drawing could not fail while each piece was drawn as ruled).
  const drawnAsRuled = ([kind, ground, line]) => (kind === 'filled' ? ground === f.text && /^none 0px /.test(line) : ground === f.canvas && line === `solid 1px ${f.text}`);
  const kinds = new Set(f.pieces.map(([kind]) => kind));
  if (kinds.size !== 2 || !f.pieces.every(drawnAsRuled)) faults.push(`forced palette: the foot's pieces are ${f.pieces.map((p) => p.join(' ')).join(', ')}`);
  const grounds = (kind) => new Set(f.pieces.filter(([k]) => k === kind).map(([, ground]) => ground));
  if ([...grounds('filled')].some((g) => grounds('empty').has(g))) faults.push('forced palette: a filled piece and an empty piece share a ground colour');
  if (f.canvas === f.text) faults.push(`forced palette: the ground colour and the text colour are both ${f.text}`);
  const moved = f.piecesUnforced.length !== f.piecesForced.length || f.piecesUnforced.some(([kind, x, y, w, h], k) => {
    const [kind2, x2, y2, w2, h2] = f.piecesForced[k];
    const d = kind === 'filled' ? 0 : 1;
    return kind2 !== kind || Math.abs(x2 - (x - d)) > 0.02 || Math.abs(y2 - (y - d)) > 0.02 || Math.abs(w2 - (w + 2 * d)) > 0.02 || Math.abs(h2 - (h + 2 * d)) > 0.02;
  });
  if (moved) faults.push('forced palette: the empty pieces\' line moved the bar\'s pieces');
  if (f.guideOpacity.some((o) => o !== '1')) faults.push(`forced palette: the guide's strength is ${f.guideOpacity.join(', ')}`);
  if (!f.spanStroke.length || f.spanStroke.some((c) => c !== f.chosenColour)) faults.push(`forced palette: the span's colour is ${f.spanStroke.join(', ')}, not the chosen item's colour ${f.chosenColour}`);
}
if (refused.length) faults.push(`${refused.length} requests refused: ${refused.slice(0, 3).join(' ')}`);
console.log(`faults: ${faults.length}`);
for (const f of faults) console.log(`  ${f}`);
process.exitCode = faults.length ? 1 : 0;
