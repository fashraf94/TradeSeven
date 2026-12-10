// @vitest-environment jsdom
//
// src/components/IdeaPage/IdeaPage.jsdom.test.jsx
//
// THE IDEA'S PAGE, slice I2 — the page against the twelve sample views: the build prompt's section 3, rows 1 to 9 (spec
// §8). What jsdom cannot see (sizes, the first screen, real keys, the wide layout) is the harness's
// (scripts/idea-page/harness/; the build report's section 7).
//
// Plain words only in this file, in names, strings and comments alike (spec RP-16): the app's style scanner reads it.

import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';
import IdeaPage from './IdeaPage';
import { CHART_BOX, THESIS_PARTS, readIdeaView, chartGeometry, pinGeometry, openingPin, nightOf, lastNight, repeatsLastNight } from './ideaPageModel';
import { ENTRY_HEAD } from './IdeaPageParts';
import { IP_CSS, FIGURES_STACK_BELOW_PX, NARROW_BELOW_PX, WIDE_FROM_PX } from './ideaPageStyle';
import { spreadPins } from './ideaPageSpread';
import { markedView } from './__fixtures__/markedView.js';
import { Quote } from '../PracticeField/IdeaBookParts';
import { IB, signColor } from '../PracticeField/ideaBookStyle';
import { IDEA_BOOK_COPY, thesisCapOf } from '../PracticeField/ideaBookCopy';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../..');
const FIXTURES = path.join(HERE, '__fixtures__');
const FILES = readdirSync(FIXTURES).filter((f) => /^ideaView\.\d{2}\..+\.json$/.test(f)).sort();
const SAMPLES = FILES.map((f) => Number(f.slice(9, 11)));
/** A fresh copy of sample n, safe to change. */
const sample = (n) => JSON.parse(readFileSync(path.join(FIXTURES, FILES.find((f) => f.startsWith(`ideaView.${String(n).padStart(2, '0')}.`))), 'utf8'));
const planted = (n, plant) => { const v = sample(n); plant(v); return v; };
const pageOf = (view) => readIdeaView(view).page;
const SHOW_TEXT = 4;

let roots = [];
afterEach(() => {
  for (const r of roots) act(() => r.unmount());
  roots = [];
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

/** The page for a view, drawn into a fresh host in the document. */
function draw(view) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(<IdeaPage view={view} />));
  return host;
}
const press = (el) => act(() => { el.click(); });
/** The page's parts, in the order they are drawn. */
const partsOf = (host) => [...host.querySelectorAll('[data-ip-part]')].map((el) => el.getAttribute('data-ip-part'));
const pinButtons = (host) => [...host.querySelectorAll('[data-ip-plot] button')];
/** Enter and Space as a browser sends them, down, press and up: with their key, their code and their character code. */
const keyEvents = () => ['keydown', 'keypress', 'keyup'].flatMap((type) => [['Enter', 'Enter', 13], [' ', 'Space', 32]].map(([key, code, n]) => [
  `${type} ${code}`,
  new KeyboardEvent(type, { key, code, keyCode: n, charCode: type === 'keypress' ? n : 0, which: n, bubbles: true, cancelable: true }),
]));
const panelOf = (host) => host.querySelector('[data-ip-part="pin-panel"]');
/** The elements that hold text alone, or a caption or a control: a heading never sits inside one. */
const HOLDS_TEXT = 'span, p, a, button, label, figcaption, em, strong, small, b, i, q, h1, h2, h3, h4, h5, h6';

/** One declaration of an element's own style, read from its attribute as written (jsdom knows no SVG properties). */
function styleOf(el, name) {
  for (const decl of (el.getAttribute('style') || '').split(';')) {
    const at = decl.indexOf(':');
    if (at > 0 && decl.slice(0, at).trim() === name) return decl.slice(at + 1).trim();
  }
  return null;
}

/** Every string a value holds, keys aside. */
function stringsOf(value, out = []) {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const x of value) stringsOf(x, out);
  else if (value !== null && typeof value === 'object') for (const x of Object.values(value)) stringsOf(x, out);
  return out;
}

/** Every text node under an element, the page's scoped style rules aside. */
function textNodesOf(el) {
  const out = [];
  const walk = document.createTreeWalker(el, SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement.closest('style')) out.push(n);
  return out;
}

/** Attributes that would give assistive technology words of their own. The page uses aria-label alone, on its pins. */
const NAMING = ['title', 'alt', 'placeholder', 'aria-description', 'aria-roledescription', 'aria-valuetext', 'aria-placeholder'];

/**
 * IC-6's fixed list: the marks the book's own Quote draws around the words it is given (read by drawing it); the ledger's
 * head over an entry price, from the book's copy module; and the words the book's two ways of signing a quote join the
 * view's words with (Amendment C, ID-23), read by calling each on two probes: thesisCapOf's joint, then afterClose's own
 * word and its comma, which follow the same joint. The comma is taken with the space the book writes after it.
 */
let fixed = null;
function fixedList() {
  if (fixed) return fixed;
  const probe = 'the words it is given';
  const host = document.createElement('div');
  const root = createRoot(host);
  act(() => root.render(<Quote>{probe}</Quote>));
  const marks = textNodesOf(host).map((n) => n.nodeValue).filter((t) => t !== probe);
  act(() => root.unmount());
  const [who, when] = ['(the first probe)', '(the second probe)'];
  const between = (text) => {
    if (!text.startsWith(who) || !text.endsWith(when)) throw new Error(`a form that moved its words: ${text}`);
    return text.slice(who.length, text.length - when.length);
  };
  const joint = between(thesisCapOf({ byline: who, date: when }));
  const after = between(IDEA_BOOK_COPY.afterClose(who, when));
  const word = IDEA_BOOK_COPY.afterCloseWord;
  if (!after.startsWith(joint + word)) throw new Error(`afterClose is no longer the joint and its word: ${after}`);
  fixed = Object.freeze([...marks, IDEA_BOOK_COPY.ledgerHeads[1], joint, word, after.slice(joint.length + word.length)]);
  return fixed;
}
/** The fixed list's words a caption joins the view's words with: they sit in a quote's caption alone. */
const captionWords = () => fixedList().slice(3);
/** Whether a text is wholly made of the given pieces, each as often and in whatever order. */
function madeOf(text, pieces) {
  const ok = [true];
  for (let k = 1; k <= text.length; k += 1) ok[k] = pieces.some((p) => p.length > 0 && p.length <= k && ok[k - p.length] && text.startsWith(p, k - p.length));
  return ok[text.length] === true;
}
/** A page's HTML with the ids React gives it (useId) numbered in the order they first appear, so two drawings compare. */
const sameIds = (html) => {
  const ids = new Map();
  return html.replace(/_r_[0-9a-z]+_/g, (id) => { if (!ids.has(id)) ids.set(id, `_r_${ids.size}_`); return ids.get(id); });
};
/** A share of the box written as a CSS percent, as a number. */
const shareOf = (text) => {
  if (!/^-?[\d.]+(e-?\d+)?%$/.test(text)) throw new Error(`not a percent: ${text}`);
  return Number(text.slice(0, -1));
};
const acrossOf = (x) => (x / CHART_BOX.width) * 100;
const downOf = (y) => (y / CHART_BOX.height) * 100;

/** IC-11's fields: the head carries them, and the page never draws them. */
const UNDRAWN = ['slot', 'place', 'slotLabel', 'desk', 'namesText', 'source'];
/** What the page may draw: the reader's page, IC-11's fields left out. */
function drawable(view) {
  const page = pageOf(view);
  if (!page || !page.head) return page;
  return { ...page, head: Object.fromEntries(Object.entries(page.head).filter(([k]) => !UNDRAWN.includes(k))) };
}

/**
 * The words on a drawn page that are neither the page's own to draw nor on IC-6's fixed list (spec §8.2): any string of
 * the view the reader leaves out, or IC-11 keeps undrawn, counts as made by the page. Inside a quote's caption alone, a
 * text may join the view's strings with the caption's words (Amendment C, ID-23); everywhere else each text is one
 * string whole.
 */
function madeByThePage(host, view) {
  const own = stringsOf(drawable(view));
  const allowed = new Set([...own, ...fixedList().slice(0, 3)]);
  const pieces = [...own, ...captionWords()];
  const texts = textNodesOf(host).filter((n) => !allowed.has(n.nodeValue) && !(n.parentElement.closest('figcaption') && madeOf(n.nodeValue, pieces))).map((n) => n.nodeValue);
  const labels = [...host.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label'));
  const naming = [];
  for (const el of host.querySelectorAll('*')) for (const name of NAMING) if (el.hasAttribute(name)) naming.push(`${name}: ${el.getAttribute(name)}`);
  return [...texts, ...labels.filter((t) => !allowed.has(t)), ...naming];
}

/** The figures a page sends with a sign: the first mark's two (each with its dollars) and the key's two. */
function figuresOf(page) {
  const out = [];
  if (page.soFar && page.soFar.gainOrLoss) {
    for (const f of [page.soFar.gainOrLoss, page.soFar.against]) out.push({ text: f.text, dir: f.dir }, { text: f.sub, dir: f.dir });
  }
  if (page.chart) for (const f of [page.chart.key.idea, page.chart.key.context]) out.push({ text: f.text, dir: f.dir });
  return out;
}

/**
 * Where green or red sits on a drawn page other than as a figure's own text colour with a dir of 1 or −1, and any figure
 * not drawn in its own sign's colour (spec RP-5).
 */
function signFaults(host, page) {
  const figures = figuresOf(page);
  const faults = [];
  for (const el of host.querySelectorAll('[style]')) {
    for (const decl of el.getAttribute('style').split(';').map((s) => s.trim()).filter(Boolean)) {
      const at = decl.indexOf(':');
      const name = decl.slice(0, at).trim();
      const value = decl.slice(at + 1).trim();
      if (!value.includes(IB.pos) && !value.includes(IB.neg)) continue;
      const ok = name === 'color' && el.hasAttribute('data-ip-figure')
        && figures.some((f) => f.text === el.textContent && (f.dir === 1 || f.dir === -1) && signColor(f.dir) === value);
      if (!ok) faults.push(`${name} on "${el.textContent}"`);
    }
  }
  for (const el of host.querySelectorAll('[data-ip-figure]')) {
    if (!figures.some((f) => f.text === el.textContent && signColor(f.dir) === el.style.color)) faults.push(`figure "${el.textContent}" in ${el.style.color}`);
  }
  return faults;
}

/** Sample 11 with a fourth pin on its newest night, so its opening pin's night is the one "Last night" would show. */
const repeating = () => planted(11, (v) => {
  v.pins.push({ kind: 'shake', from: 10, to: 11, fact: '16 to 17 Nov · fell 2.0% · XLP rose 0.2%', tag: 'Fell alone', night: 3 });
});
/**
 * Sample 10 the next night, as the server builds it (RP-8): a new final close, its night and a new shake from 19 to 20.
 * Five pins at most, so the oldest shake drops out and every pin after it moves up a place.
 */
const nextNight = () => planted(10, (v) => {
  v.chart.points.push({ i: 20, idea: -4.1, context: 1.2, final: true });
  const last = v.nights[v.nights.length - 1];
  v.nights.push({ ...JSON.parse(JSON.stringify(last)), i: 20, label: '16 Nov', call: { ...last.call, date: '16 Nov' } });
  v.pins = [...v.pins.slice(1), { kind: 'shake', from: 19, to: 20, fact: '13 to 16 Nov · fell 2.9% · XLK fell 0.1%', tag: 'Fell with XLK', night: v.nights.length - 1 }];
  v.morePins = '4 more shakes';
  v.foot = { ...v.foot, day: 20, progress: 20 / 60, text: '40 sessions left' };
});
/** Sample 10 with a fifth pin on the fourth's sessions and of its kind (C-9 allows two). */
const twinPins = () => planted(10, (v) => { v.pins[4] = { ...v.pins[3], fact: 'A second shake on the same sessions' }; });
/** Sample 1 with its eleventh close not final: its last final close stands alone, a run of one point (IB-25). */
const loneLast = () => planted(1, (v) => { v.chart.points[10] = { i: 10, idea: null, context: null, final: false }; });

// ── ROW 1: EVERY SAMPLE DRAWS ───────────────────────────────────────────────────────────────────────────────────────

describe('row 1: every sample draws', () => {
  it('the twelve samples are all here', () => {
    expect(SAMPLES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it.each(SAMPLES)('sample %i draws, its head first, with no error or warning from React', (n) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnings = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const host = draw(sample(n));
    expect(host.querySelector('.ip-root')).not.toBeNull();
    expect(partsOf(host)[0]).toBe('head');
    expect(errors).not.toHaveBeenCalled();
    expect(warnings).not.toHaveBeenCalled();
  });
  it('sample 12 draws every part but its one bad part: the first mark', () => {
    const view = sample(12);
    expect(readIdeaView(view).problems).toEqual([{ path: 'soFar.gainOrLoss.dir', rule: 'C-6' }]);
    const mended = planted(12, (v) => { v.soFar.gainOrLoss.dir = 1; });
    expect(readIdeaView(mended).problems).toEqual([]);
    const drawn = partsOf(draw(view));
    const whole = partsOf(draw(mended));
    expect(whole.filter((p) => !drawn.includes(p))).toEqual(['so-far']);
    expect(drawn.filter((p) => !whole.includes(p))).toEqual([]);
    expect(drawn).toEqual(whole.filter((p) => p !== 'so-far'));
  });
  it('a view the reader cannot read draws nothing at all (IC-12)', () => {
    for (const view of [null, undefined, {}, 'a view', planted(1, (v) => { v.version = 2; }), planted(1, (v) => { v.state = 'resting'; })]) {
      expect(readIdeaView(view).readable).toBe(false);
      expect(draw(view).innerHTML).toBe('');
    }
  });
});

// ── ROW 2: NO WORD MADE BY THE PAGE ─────────────────────────────────────────────────────────────────────────────────

describe('row 2: no word on the page is made by the page (spec §8.2)', () => {
  it('IC-6\'s fixed list is the two marks of the book\'s Quote, the ledger\'s "Entry", and the words of the book\'s two captions, taken from the book (Amendment C, ID-23)', () => {
    expect(fixedList()).toEqual(['“', '”', 'Entry', ' · ', 'after the close', ', ']);
    expect(captionWords()).toEqual([' · ', 'after the close', ', ']);
    expect(ENTRY_HEAD).toBe(IDEA_BOOK_COPY.ledgerHeads[1]);
  });
  it('its control: a text is made of its pieces only when it is wholly made of them', () => {
    expect(madeOf('Pellow’s desk · after the close, 17 Nov', ['Pellow’s desk', '17 Nov', ...captionWords()])).toBe(true);
    expect(madeOf('Pellow’s desk · 30 Oct', ['Pellow’s desk', '30 Oct', ...captionWords()])).toBe(true);
    expect(madeOf('Pellow’s desk · written after the close, 17 Nov', ['Pellow’s desk', '17 Nov', ...captionWords()])).toBe(false);
    expect(madeOf('Pellow’s desk, 17 Nov.', ['Pellow’s desk', '17 Nov', ...captionWords()])).toBe(false);
    expect(madeOf('', ['a'])).toBe(true);
  });
  it.each(SAMPLES)('sample %i: every word, and every name a pin is given, is the view\'s own or on the fixed list', (n) => {
    const view = sample(n);
    const host = draw(view);
    expect(madeByThePage(host, view)).toEqual([]);
    expect(textNodesOf(host).length).toBeGreaterThan(0);
  });
  it.each(SAMPLES)('marked sample %i: every word is still the view\'s own, each one unique', (n) => {
    const view = markedView(sample(n));
    const host = draw(view);
    expect(madeByThePage(host, view)).toEqual([]);
  });
  // The samples that draw pins: on the others this row's loop would run no check at all.
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).chart && pageOf(sample(n)).pins.length > 0))('marked sample %i, each pin chosen in turn: still no word of the page\'s own', (n) => {
    const view = markedView(sample(n));
    const host = draw(view);
    expect(pinButtons(host).length).toBe(pageOf(view).pins.length);
    for (const b of pinButtons(host)) {
      press(b);
      expect(madeByThePage(host, view)).toEqual([]);
    }
  });
  it.each(SAMPLES)('sample %i: the fixed list sits only where IC-6 puts it, the marks inside a quote, "Entry" in a bought-today tile, and the captions\' words in a quote\'s caption', (n) => {
    const view = sample(n);
    const host = draw(view);
    const own = new Set(stringsOf(drawable(view)));
    for (const t of textNodesOf(host)) {
      if (t.nodeValue === '“' || t.nodeValue === '”') expect(t.parentElement.closest('figure')).not.toBeNull();
      if (t.nodeValue === ENTRY_HEAD) {
        expect(n).toBe(7);
        expect(t.parentElement.closest('[data-ip-name]')).not.toBeNull();
      }
      // A text that is neither one of the view's strings nor a mark nor "Entry" joins them with the captions' words.
      if (!own.has(t.nodeValue) && !fixedList().slice(0, 3).includes(t.nodeValue)) expect(t.parentElement.closest('figcaption'), t.nodeValue).not.toBeNull();
    }
  });
  it('its control: a word of the page\'s own, even one the samples share, and a field IC-11 keeps undrawn, are caught on a marked sample', () => {
    const plant = (host, view) => {
      for (const words of ['So far', view.slotLabel, view.source]) {
        const extra = document.createElement('span');
        extra.textContent = words;
        host.querySelector('[data-ip-part="head"]').appendChild(extra);
      }
      const named = document.createElement('span');
      named.setAttribute('title', 'A note');
      host.appendChild(named);
      return host;
    };
    const view = markedView(sample(1));
    expect(madeByThePage(plant(draw(view), view), view)).toEqual(['So far', view.slotLabel, view.source, 'title: A note']);
    // On the plain sample the shared word passes, which is why the marked samples run too.
    const plain = sample(1);
    expect(madeByThePage(plant(draw(plain), plain), plain)).toEqual([plain.slotLabel, plain.source, 'title: A note']);
  });
  it.each(SAMPLES)('marked sample %i: none of IC-11\'s fields is drawn, as words or as a name', (n) => {
    const view = markedView(sample(n));
    const host = draw(view);
    const shown = [...textNodesOf(host).map((t) => t.nodeValue), ...[...host.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label'))];
    const fields = UNDRAWN.filter((k) => typeof view[k] === 'string' || typeof view[k] === 'number');
    expect(fields.length).toBe(UNDRAWN.length);
    for (const k of fields) {
      // A marked field's words are unique, so they show even inside other words; a chosen one (slot, desk) and the
      // place, a number, as themselves.
      if (typeof view[k] === 'string' && view[k].includes(' ·')) expect(shown.some((t) => t.includes(view[k])), `${k}: ${view[k]}`).toBe(false);
      else expect(shown, `${k}: ${view[k]}`).not.toContain(String(view[k]));
    }
  });
});

// ── ROW 3: NO FIGURE FROM A CLOSE THAT IS NOT FINAL ─────────────────────────────────────────────────────────────────

/** The samples whose first mark waits on a close, and those whose chart has a point not final. */
const WAITING = SAMPLES.filter((n) => { const p = pageOf(sample(n)); return p.soFar !== null && p.soFar.waiting !== undefined; });
const NOT_FINAL = SAMPLES.filter((n) => { const p = pageOf(sample(n)); return p.chart !== null && p.chart.points.some((q) => !q.final); });

describe('row 3: no figure from a close that is not final (samples 5 and 8; spec RP-6)', () => {
  it('the samples that wait on a close, among them 5 and 8', () => {
    expect(WAITING).toEqual(expect.arrayContaining([5, 8]));
    expect(NOT_FINAL).toEqual(expect.arrayContaining([5, 8]));
  });
  it.each(WAITING)('sample %i: the first mark gives its reason in place of its figures', (n) => {
    const view = sample(n);
    const cell = draw(view).querySelector('[data-ip-part="so-far"]');
    expect(cell.querySelector('[data-ip-waiting]').textContent).toBe(view.soFar.waiting);
    expect(cell.querySelectorAll('[data-ip-figure]')).toHaveLength(0);
  });
  it.each(NOT_FINAL)('sample %i: each point not final is a small dashed ring on the zero level, and no line or dot reaches it', (n) => {
    const page = pageOf(sample(n));
    const g = chartGeometry(page.chart);
    const host = draw(sample(n));
    const notFinal = page.chart.points.filter((p) => !p.final).map((p) => p.i);
    expect(notFinal.length).toBeGreaterThan(0);
    const hollow = [...host.querySelectorAll('[data-ip-hollow]')];
    expect(hollow.map((c) => Number(c.getAttribute('data-ip-hollow')))).toEqual(notFinal);
    hollow.forEach((c, k) => {
      // Its place as a share of the plot, in the points' own drawing.
      expect(c.closest('svg').hasAttribute('data-ip-points')).toBe(true);
      expect(shareOf(c.getAttribute('cx'))).toBeCloseTo(acrossOf(g.hollow[k].x), 6);
      expect(shareOf(c.getAttribute('cy'))).toBeCloseTo(downOf(g.zeroY), 6);
      // A ring filled with the page's own ground, its edge one px of ink in four dashes whatever its size (Amendment C,
      // ID-9), the narrowest page's size in its own r.
      expect([styleOf(c, 'fill'), styleOf(c, 'stroke'), styleOf(c, 'stroke-width'), styleOf(c, 'stroke-dasharray')]).toEqual([IB.bg, IB.ink2, '1', '1 1']);
      expect([c.getAttribute('pathLength'), c.getAttribute('r'), c.getAttribute('data-ip-fill')]).toEqual(['8', '1.5', 'ground']);
    });
    // Every other circle stands clear of each point not final.
    for (const c of host.querySelectorAll('[data-ip-plot] circle:not([data-ip-hollow])')) {
      for (const h of g.hollow) expect(Math.abs(shareOf(c.getAttribute('cx')) - acrossOf(h.x)), `a circle at ${c.getAttribute('cx')}`).toBeGreaterThan(0.001);
    }
    // The lines' drawing holds only lines and paths, and the points' only circles (no polyline, polygon or other shape
    // that could run to a point).
    const drawing = [...host.querySelectorAll('[data-ip-plot] svg')].find((s) => s.getAttribute('viewBox') === `0 0 ${CHART_BOX.width} ${CHART_BOX.height}`);
    expect([...drawing.querySelectorAll('*')].map((el) => el.tagName.toLowerCase()).filter((t) => !['line', 'path'].includes(t))).toEqual([]);
    const points = host.querySelector('[data-ip-plot] [data-ip-points]');
    expect([...points.querySelectorAll('*')].map((el) => el.tagName.toLowerCase()).filter((t) => t !== 'circle')).toEqual([]);
    expect(host.querySelectorAll('[data-ip-plot] svg')).toHaveLength(page.pins.length ? 3 : 2);
    // The plot's own layer holds the chart's parts alone, in order: the opening pin's span and guide (one drawing of two
    // lines, Amendment D, IE-6), the two drawings, the level's label when the idea has one, and each pin's button, which
    // holds its mark alone. Nothing else is drawn there that could run to a point. The guide runs from the opening pin's
    // place as the spread sets it (ID-4).
    const plot = host.querySelector('[data-ip-plot]');
    const open = page.pins.length ? openingPin(page.pins) : -1;
    const kindOf = (el) => {
      const tag = el.tagName.toLowerCase();
      if (tag === 'svg' && el.hasAttribute('data-ip-pin-span-layer')) return 'span';
      if (tag === 'svg') return 'svg';
      if (tag === 'button' && el.classList.contains('ip-pin')) return 'pin';
      if (tag === 'span' && el.children.length === 0 && page.chart.line && el.textContent === page.chart.line.label) return 'level';
      return tag;
    };
    expect([...plot.children].map(kindOf)).toEqual([
      ...(open >= 0 ? ['span'] : []), 'svg', 'svg', ...(page.chart.line ? ['level'] : []), ...page.pins.map(() => 'pin'),
    ]);
    for (const b of pinButtons(host)) expect([...b.children].map((el) => el.hasAttribute('data-ip-mark-for'))).toEqual([true]);
    if (open >= 0) {
      const from = spreadPins(page.pins, page.chart)[open];
      const layer = plot.querySelector('[data-ip-pin-span-layer]');
      expect([...layer.children].map((el) => [el.tagName.toLowerCase(), el.getAttributeNames().sort()])).toEqual([
        ['line', ['data-ip-guide', 'style', 'x1', 'x2', 'y1', 'y2']],
        ['line', ['data-ip-span', 'style', 'x1', 'x2', 'y1', 'y2']],
      ]);
      const guide = plot.querySelector('[data-ip-guide]');
      expect([guide.getAttribute('x1'), guide.getAttribute('y1')]).toEqual([`${acrossOf(from.x)}%`, `${downOf(from.y)}%`]);
    }
    // And each holds its own alone: the guide and the level's label their own styles, and each mark's holder its mark,
    // whose shape is one element at the most. Beside the plot, the chart part holds the key, the plot, the dates, the
    // legend and its words for a reader, and the dates' row its three dates, so no tick reaches a point from there. The
    // guide may run past a point that is not final, as the design draws it (Amendment C, ID-26).
    const keysOf = (el) => (el.getAttribute('style') || '').split(';').map((d) => d.slice(0, d.indexOf(':')).trim()).filter(Boolean).sort();
    if (open >= 0) {
      expect(keysOf(plot.querySelector('[data-ip-guide]'))).toEqual(['opacity', 'stroke', 'stroke-dasharray', 'stroke-width']);
      expect(keysOf(plot.querySelector('[data-ip-span]'))).toEqual(['stroke', 'stroke-width']);
    }
    const level = [...plot.children].find((el) => kindOf(el) === 'level');
    if (level) expect(keysOf(level)).toEqual(['color', 'font-size', 'left', 'line-height', 'margin-top', 'position', 'top', 'white-space']);
    for (const holder of plot.querySelectorAll('[data-ip-mark-for]')) {
      const pin = page.pins[Number(holder.getAttribute('data-ip-mark-for'))];
      expect([...holder.children].map((el) => el.getAttribute('data-ip-pin-mark'))).toEqual([pin.kind]);
      expect(holder.firstElementChild.querySelectorAll('*').length, pin.kind).toBeLessThanOrEqual(1);
    }
    const chartPart = host.querySelector('[data-ip-part="chart"]');
    const dates = chartPart.querySelector('[data-ip-dates]');
    const legend = chartPart.querySelector(':scope > [data-ip-part="legend"]');
    const words = chartPart.querySelector(':scope > [data-ip-text-form]');
    const link = chartPart.querySelector(':scope > [data-ip-to-panel]');
    expect([...chartPart.children].map((el) => (el === plot ? 'plot' : el === dates ? 'dates' : el === legend ? 'legend' : el === words ? 'words' : el === link ? 'link' : 'key')))
      .toEqual(['key', 'plot', 'dates', ...(legend ? ['legend'] : []), ...(open >= 0 ? ['link'] : []), 'words']);
    expect([...dates.children].map((el) => [el.tagName.toLowerCase(), el.children.length, el.textContent]))
      .toEqual(['entry', 'today', 'review'].map((k) => ['span', 0, page.chart.labels[k]]));
    // The straight lines are exactly the chart's own, each where it belongs: the zero level, the review date's edge and
    // the idea's level when it has one. None runs to a point.
    const want = [
      [0, CHART_BOX.width, g.zeroY, g.zeroY],
      [g.endX, g.endX, 6, CHART_BOX.height],
      ...(g.line ? [[0, CHART_BOX.width, g.line.y, g.line.y]] : []),
    ];
    const straight = [...drawing.querySelectorAll('line')].map((l) => ['x1', 'x2', 'y1', 'y2'].map((a) => Number(l.getAttribute(a))));
    expect(straight).toHaveLength(want.length);
    straight.forEach((l, k) => l.forEach((v, j) => expect(v, `line ${k}, ${['x1', 'x2', 'y1', 'y2'][j]}`).toBeCloseTo(want[k][j], 6)));
    const lines = [...drawing.querySelectorAll('path')];
    expect(lines).toHaveLength([...g.idea, ...g.context].filter((run) => run.length > 1).length);
    for (const line of lines) {
      // Read in any form the browser reads: moves and lines only, the numbers apart by spaces or commas.
      const d = line.getAttribute('d');
      expect(d, 'moves and straight lines only').toMatch(/^\s*M[\s\d.,eE+-]*(L[\s\d.,eE+-]*)*$/);
      const nums = (d.match(/-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/gi) || []).map(Number);
      const xs = nums.filter((_, k) => k % 2 === 0);
      expect(xs.length, `the line ${d}`).toBeGreaterThan(1);
      for (const h of g.hollow) expect(h.x < Math.min(...xs) - 0.01 || h.x > Math.max(...xs) + 0.01, `the line ${d}`).toBe(true);
    }
    for (const dot of host.querySelectorAll('[data-ip-dot]')) for (const h of g.hollow) expect(Math.abs(shareOf(dot.getAttribute('cx')) - acrossOf(h.x))).toBeGreaterThan(0.001);
    // Each line is its run, point for point to the hundredth, with its drawing's own attributes and width alone; each
    // circle is one of the chart's points, named, at its own size, as many of each as the chart has.
    const runs = [...g.context, ...g.idea].filter((run) => run.length > 1);
    const contextLines = g.context.filter((run) => run.length > 1).length;
    lines.forEach((line, k) => {
      expect(line.getAttribute('d')).toBe(runs[k].map((p, j) => `${j ? 'L' : 'M'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' '));
      expect(line.getAttributeNames().sort()).toEqual(['d', 'style', 'vector-effect']);
      expect(styleOf(line, 'stroke-width')).toBe(k < contextLines ? '1.6' : '2.2');
    });
    const SIZE = { 'data-ip-dot': null, 'data-ip-context-end': '3', 'data-ip-end': '3.4', 'data-ip-hollow': '1.5' };
    for (const c of host.querySelectorAll('[data-ip-plot] circle')) {
      const named = Object.keys(SIZE).filter((a) => c.hasAttribute(a));
      expect(named, c.outerHTML).toHaveLength(1);
      expect(c.getAttributeNames().filter((a) => !['cx', 'cy', 'r', 'style', 'data-ip-fill', 'pathLength', named[0]].includes(a)), c.outerHTML).toEqual([]);
      const r = named[0] === 'data-ip-dot' ? { idea: '3', context: '2.4' }[c.getAttribute('data-ip-dot')] : SIZE[named[0]];
      expect(c.getAttribute('r'), c.outerHTML).toBe(r);
    }
    expect(host.querySelectorAll('[data-ip-plot] [data-ip-dot]')).toHaveLength([...g.context, ...g.idea].filter((run) => run.length === 1).length);
    expect(host.querySelectorAll('[data-ip-plot] [data-ip-context-end]').length).toBeLessThanOrEqual(1);
    expect(host.querySelectorAll('[data-ip-plot] [data-ip-end]').length).toBeLessThanOrEqual(1);
  });
  it('a run of one final point is drawn as a dot, on its own value (IB-25)', () => {
    const view = loneLast();
    expect(readIdeaView(view).problems).toEqual([]);
    const g = chartGeometry(pageOf(view).chart);
    expect(g.idea.map((run) => run.length)).toEqual([10, 1]);
    const host = draw(view);
    const dots = [...host.querySelectorAll('[data-ip-dot]')];
    expect(dots.map((d) => d.getAttribute('data-ip-dot')).sort()).toEqual(['context', 'idea']);
    const idea = dots.find((d) => d.getAttribute('data-ip-dot') === 'idea');
    expect(shareOf(idea.getAttribute('cx'))).toBeCloseTo(acrossOf(g.idea[1][0].x), 6);
    expect(shareOf(idea.getAttribute('cy'))).toBeCloseTo(downOf(g.idea[1][0].y), 6);
    expect([idea.getAttribute('r'), styleOf(idea, 'fill')]).toEqual(['3', IB.ink]);
    expect(host.querySelectorAll('[data-ip-plot] path')).toHaveLength(2);
  });
});

// ── ROW 4: NOTHING ABOUT SHAKES WHILE THEY ARE NOT MEASURED ─────────────────────────────────────────────────────────

/** Sample 4 with every shake claim a view could wrongly send while shakes are not live. */
const wrongClaims = () => planted(4, (v) => {
  v.held = { text: 'Shaken once', form: 'shaken' };
  v.pins.unshift({ kind: 'shake', from: 2, to: 3, fact: '4 to 5 Nov · fell 2.1% · XLI rose 0.3%', tag: 'Fell alone', night: 0 });
  v.pinsLegend.unshift({ kind: 'shake', text: 'Shook it' });
  v.morePins = '3 more shakes before these';
  v.noPins = 'Nothing has shaken it yet.';
});

describe('row 4: nothing about shakes while shakesLive is false (sample 4; spec RP-9)', () => {
  it('sample 4 draws no second mark, no shake, no empty line and no count', () => {
    const host = draw(sample(4));
    expect(sample(4).shakesLive).toBe(false);
    expect(partsOf(host)).not.toContain('held');
    expect(partsOf(host)).not.toContain('no-pins');
    expect(host.querySelectorAll('[data-ip-pin-mark="shake"]')).toHaveLength(0);
    expect(host.querySelectorAll('[data-ip-more]')).toHaveLength(0);
  });
  it('a view that wrongly sends every shake claim draws exactly what sample 4 draws', () => {
    const wrong = wrongClaims();
    const host = draw(wrong);
    // Each drawing has ids of its own from React (the legend's), so they are numbered alike before the two compare.
    expect(host.innerHTML).toMatch(/_r_[0-9a-z]+_/);
    expect(sameIds(host.innerHTML)).toBe(sameIds(draw(sample(4)).innerHTML));
    const words = textNodesOf(host).map((t) => t.nodeValue);
    for (const claim of ['Shaken once', wrong.pins[0].fact, 'Shook it', wrong.morePins, wrong.noPins]) expect(words).not.toContain(claim);
  });
  it('sample 4 with no pins and a wrongly sent empty line draws no empty line in the panel\'s place', () => {
    const wrong = planted(4, (v) => { v.pins = []; v.pinsLegend = []; v.noPins = 'Nothing has shaken it yet.'; });
    expect(readIdeaView(wrong).problems).toEqual([]);
    const host = draw(wrong);
    expect(pinButtons(host)).toHaveLength(0);
    expect(partsOf(host)).not.toContain('no-pins');
    expect(textNodesOf(host).map((t) => t.nodeValue)).not.toContain(wrong.noPins);
  });
  it('sample 2, shakes measured and none yet: the empty form is drawn in the panel\'s place, and no pin', () => {
    const view = sample(2);
    const host = draw(view);
    expect(view.shakesLive).toBe(true);
    expect(host.querySelector('[data-ip-part="no-pins"]').textContent).toBe(view.noPins);
    expect(partsOf(host)).not.toContain('pin-panel');
    expect(pinButtons(host)).toHaveLength(0);
    expect(host.querySelector('[data-ip-part="held"]').textContent).toBe(view.held.text);
  });
});

// ── ROW 5: THE GUARDS, BY SCANNING THE FOLDER ───────────────────────────────────────────────────────────────────────

/**
 * A module's file, of every kind the bundler loads: JavaScript or TypeScript, plain, module or common, with JSX or not.
 * Vite tries `.mjs`, `.js`, `.mts` and `.ts` before `.jsx`, so a module of any of these kinds beside a page file would be
 * loaded in its place.
 */
const MODULE_NAME = /\.[cm]?[jt]sx?$/;
/**
 * The folder's own modules, in its subfolders too: every file but the tests, which hold this row's planted defects, and
 * the fixtures. Any other kind of module is listed as well, so the parser refuses it and no scan passes it unread.
 */
function modulesUnder(dir, out = []) {
  for (const e of readdirSync(path.join(HERE, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) { if (e.name !== '__fixtures__') modulesUnder(rel, out); } else if (MODULE_NAME.test(e.name) && !/\.test\./.test(e.name)) out.push(rel);
  }
  return out;
}
const SOURCES = modulesUnder('').sort();
/** The page's modules: the sources but the model (slice I1's, with its own rows). */
const PAGE_FILES = SOURCES.filter((f) => f !== 'ideaPageModel.js');
const sourceOf = (f) => readFileSync(path.join(HERE, f), 'utf8');

/**
 * Every node of a module's syntax tree. A module the parser cannot read throws, so a scan never passes it. The folder's
 * own modules are read as JavaScript with JSX alone; row 9 reads a TypeScript module elsewhere as TypeScript.
 */
const PLUGINS = { jsx: ['jsx'], ts: ['typescript'], tsx: ['typescript', 'jsx'] };
function nodesOf(src, kind = 'jsx') {
  const ast = parse(src, { sourceType: 'module', plugins: PLUGINS[kind] });
  const out = [];
  const stack = [ast.program];
  while (stack.length) {
    const node = stack.pop();
    out.push(node);
    for (const [key, v] of Object.entries(node)) {
      if (key === 'loc' || key === 'extra' || key.endsWith('Comments')) continue;
      if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') stack.push(x); } else if (v && typeof v.type === 'string') stack.push(v);
    }
  }
  return out;
}
/** The names a module uses: its identifiers, its JSX names and attributes, and a member's key written as a string or a template with no holes. */
function namesIn(nodes) {
  const out = new Set();
  for (const n of nodes) {
    if (n.type === 'Identifier' || n.type === 'JSXIdentifier') out.add(n.name);
    if ((n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression') && n.computed && literalOf(n.property) !== null) out.add(literalOf(n.property));
  }
  return out;
}
/** A literal string or a template with no holes, as its text; anything else as null. */
const literalOf = (a) => (a && a.type === 'StringLiteral' ? a.value : a && a.type === 'TemplateLiteral' && a.expressions.length === 0 ? a.quasis[0].value.cooked : null);
/** Every module a module names: imports, exports from, import(), require() and import.meta.glob()'s patterns; a computed one as itself. */
function importsIn(nodes) {
  const out = [];
  for (const n of nodes) {
    if ((n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source) out.push(n.source.value);
    if (n.type !== 'CallExpression') continue;
    const a = n.arguments[0];
    if (n.callee.type === 'Import' || (n.callee.type === 'Identifier' && n.callee.name === 'require')) out.push(literalOf(a) ?? '(a module chosen at run time)');
    const glob = n.callee.type === 'MemberExpression' && n.callee.object.type === 'MetaProperty' && n.callee.property.name === 'glob';
    if (glob) {
      const patterns = a && a.type === 'ArrayExpression' ? a.elements.map(literalOf) : [literalOf(a)];
      out.push(...patterns.map((p) => p ?? '(a module chosen at run time)'));
    }
  }
  return out;
}
/** Every piece of text a module holds: its strings, its templates' pieces and its JSX text. */
const textsIn = (nodes) => nodes.flatMap((n) => (n.type === 'StringLiteral' ? [n.value] : n.type === 'TemplateElement' ? [n.value.cooked] : n.type === 'JSXText' ? [n.value] : []));

/**
 * An effect, a timer, a listener, an observer, a ref, a measure, a read of the window, the device, the address or the
 * clock, or a key handler of the page's own (spec RP-1, RP-7; the prompt's section 1; the hub's lists, F2). Also any
 * handler set on an element or a global (`x.onresize = f`), any use of `import.meta` (its build switches), and any
 * handler prop but a pin's `onClick`: a key, pointer or capture handler could hold back what a plain button does.
 */
const ACTIVITY = ['useEffect', 'useLayoutEffect', 'useInsertionEffect', 'useSyncExternalStore', 'useRef', 'createRef', 'ref', 'setTimeout',
  'setInterval', 'requestAnimationFrame', 'requestIdleCallback', 'queueMicrotask', 'addEventListener', 'addListener', 'subscribe',
  'ResizeObserver', 'IntersectionObserver', 'MutationObserver', 'PerformanceObserver', 'BroadcastChannel', 'Worker', 'SharedWorker',
  'getBoundingClientRect', 'getClientRects', 'getComputedStyle', 'matchMedia', 'offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft',
  'clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight', 'scrollTop', 'scrollLeft', 'scrollX', 'scrollY', 'innerWidth', 'innerHeight',
  'outerWidth', 'outerHeight', 'devicePixelRatio', 'visualViewport', 'window', 'document', 'navigator', 'globalThis', 'self', 'location',
  'history', 'URLSearchParams', 'URL', 'searchParams', 'Date', 'performance', 'hardwareConcurrency', 'deviceMemory', 'onKeyDown', 'onKeyUp',
  'onKeyPress', 'onKeyDownCapture', 'onKeyUpCapture'];
const activityIn = (src) => {
  const nodes = nodesOf(src);
  const names = namesIn(nodes);
  const found = ACTIVITY.filter((name) => names.has(name));
  // Any name that subscribes, as the hub's list reads it (`subscribe` and every name that starts with it).
  for (const name of names) if (/^subscribe\w/i.test(name)) found.push(name);
  for (const n of nodes) {
    if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression') {
      const key = n.left.computed ? literalOf(n.left.property) : n.left.property.name;
      if (typeof key === 'string' && /^on[a-z]+$/.test(key)) found.push(`a handler set as .${key}`);
    }
    if (n.type === 'MetaProperty' && n.meta.name === 'import') found.push('import.meta');
    // On an element of the document (a lower-case tag): any handler but onClick, and any props spread in.
    if (n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && /^[a-z]/.test(n.name.name)) {
      for (const a of n.attributes) {
        if (a.type === 'JSXSpreadAttribute') found.push(`props spread on <${n.name.name}>`);
        else if (a.name.type === 'JSXIdentifier' && /^on[A-Z]/.test(a.name.name) && a.name.name !== 'onClick') found.push(`${a.name.name} on <${n.name.name}>`);
      }
    }
  }
  return found;
};
/**
 * A request or a store (spec RP-1): fetch and its kin by name, Firestore's and Firebase's readers by name (the hub's list),
 * any module of Firebase or Firestore, an attribute that names a resource to load, and a stylesheet's `url(` or `@import`.
 */
const REQUESTS = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'localStorage', 'sessionStorage', 'indexedDB', 'cookie', 'Image',
  'onSnapshot', 'getDoc', 'getDocs', 'getDocFromServer', 'getDocsFromServer', 'query', 'onAuthStateChanged'];
const RESOURCE_ATTRIBUTES = ['src', 'srcSet', 'href', 'xlinkHref', 'xlink:href', 'ping', 'action', 'formAction', 'poster', 'data', 'background'];
/** An attribute's name as written, a namespaced one (`xlink:href`) included. */
const attributeName = (a) => (a.name.type === 'JSXNamespacedName' ? `${a.name.namespace.name}:${a.name.name.name}` : a.name.name);
/** What turns a fragment's anchor into a request: a new page, a download, a ping, or props spread in that may carry one. */
const LEAVES_THE_PAGE = ['target', 'download', 'ping'];
/**
 * The one resource attribute the page may write (Amendment D, IE-9): an anchor's `href` that is a place within the page
 * and nothing else, written as `#${id}`, a template of the mark and one name, on an anchor that opens no other page,
 * downloads nothing and pings nothing (the lens B review's B2). A fragment alone loads nothing.
 */
function inPageAnchor(element, attribute) {
  if (element.name.type !== 'JSXIdentifier' || element.name.name !== 'a' || attributeName(attribute) !== 'href') return false;
  if (element.attributes.some((a) => a.type === 'JSXSpreadAttribute' || LEAVES_THE_PAGE.includes(attributeName(a)))) return false;
  const value = attribute.value;
  if (!value || value.type !== 'JSXExpressionContainer' || value.expression.type !== 'TemplateLiteral') return false;
  const { quasis, expressions } = value.expression;
  return expressions.length === 1 && expressions[0].type === 'Identifier' && quasis.length === 2
    && quasis[0].value.cooked === '#' && quasis[1].value.cooked === '';
}
const requestsIn = (src) => {
  const nodes = nodesOf(src);
  const names = namesIn(nodes);
  const resources = nodes.filter((n) => n.type === 'JSXOpeningElement').flatMap((el) => el.attributes
    .filter((a) => a.type === 'JSXAttribute' && RESOURCE_ATTRIBUTES.includes(attributeName(a)) && !inPageAnchor(el, a))
    .map((a) => `${attributeName(a)}=`));
  return [
    ...REQUESTS.filter((name) => names.has(name)),
    ...importsIn(nodes).filter((m) => /firebase|firestore/i.test(m)),
    ...resources,
    ...textsIn(nodes).filter((t) => /url\s*\(|@import/i.test(t)),
  ];
};
/** A module of the hub's folder, the Film Room's or api/ (spec RP-13). */
const BARRED_MODULE = /(^|\/)api\/|(^|\/)CommandCenter(\/|$)|(^|\/)filmRoomV2(\/|$)/;
const barredImportsIn = (src) => importsIn(nodesOf(src)).filter((m) => BARRED_MODULE.test(m) || m.startsWith('('));
/**
 * What the page's own modules may name (the prompt's section 1): React, the book's parts, style and copy, and a module of
 * this folder named by its own file, at the folder's top (never a subfolder, a folder's index or another kind of file).
 */
const BOOK_MODULE = /^\.\.\/PracticeField\/(IdeaBookParts|ideaBookStyle|ideaBookCopy)(\.jsx?)?$/;
function pageMayImport(m) {
  if (m === 'react' || BOOK_MODULE.test(m)) return true;
  const own = /^\.\/([A-Za-z]+)(\.(?:js|jsx))?$/.exec(m);
  return own !== null && SOURCES.some((f) => (own[2] ? f === `${own[1]}${own[2]}` : f === `${own[1]}.js` || f === `${own[1]}.jsx`));
}
/** Every colour CSS knows by name (CSS Color 4). */
const COLOUR_NAMES = ('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue '
  + 'chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki '
  + 'darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise '
  + 'darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod '
  + 'gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue '
  + 'lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray '
  + 'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple '
  + 'mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite '
  + 'navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink '
  + 'plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue '
  + 'slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow '
  + 'yellowgreen').split(' ');
/** A colour written as itself rather than taken from the book's tokens (IC-10): a hex, a colour function, another variable, a name. */
const COLOUR_WRITTEN = [
  /#[0-9a-f]{3,8}\b/i,
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(/i,
  /var\(\s*--(?!ip-)/i,
  new RegExp(`\\b(?:${COLOUR_NAMES.join('|')})\\b`, 'i'),
];
/**
 * The system's colours, which CSS reads in any case (CSS Color 4), and the stylesheet's one rule for a forced palette,
 * where alone they may be written (Amendment C, ID-15). A word joined to another by a hyphen (a name like ip-mark) is
 * not a colour.
 */
const SYSTEM_COLOUR = /(?<![\w-])(?:Canvas|CanvasText|LinkText|VisitedText|ActiveText|ButtonFace|ButtonText|ButtonBorder|Field|FieldText|Highlight|HighlightText|SelectedItem|SelectedItemText|Mark|MarkText|GrayText|AccentColor|AccentColorText)(?![\w-])/i;
const FORCED_RULE = /@media\s*\(\s*forced-colors\s*:\s*active\s*\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;
const coloursIn = (src) => {
  const nodes = nodesOf(src);
  const written = textsIn(nodes).filter((t) => COLOUR_WRITTEN.some((re) => re.test(t)) || SYSTEM_COLOUR.test(t.replace(FORCED_RULE, ' ')));
  // A token the book does not have would draw as no colour at all, whether named plainly or by a string.
  const unknown = nodes.filter((n) => n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'IB')
    .map((n) => (n.computed ? literalOf(n.property) : n.property.name))
    .filter((key) => key === null || !Object.hasOwn(IB, key))
    .map((key) => `IB.${key ?? '(a token chosen at run time)'}`);
  return [...written, ...unknown];
};
/**
 * The page's scoped stylesheet: it adds no words (IC-4, IC-5: `content` would draw text no row can read) and carries no
 * colour but the teal of the pins' focus ring (IC-10; RP-5: green or red set by a rule would sit on words) and, in its
 * one rule for a forced palette, the system's own colours and no other (Amendment C, ID-15).
 */
const FOCUS_RULE = /\.ip-pin:focus-visible\s*\{[^}]*\}/;
function stylesheetFaults(sheet) {
  const faults = [];
  // Read with its comments taken out, as the browser reads it.
  const css = sheet.replace(/\/\*[\s\S]*?\*\//g, ' ');
  // The property itself, in any case, not the end of another's name (justify-content).
  if (/(^|[\s;{])content\s*:/i.test(css)) faults.push('content');
  // Nothing it loads (spec RP-1): no image, font or sheet of its own.
  if (/url\s*\(|image-set\s*\(|@import/i.test(css)) faults.push('a resource it loads');
  const forced = (css.match(FORCED_RULE) || []).join('\n');
  const outside = css.replace(FORCED_RULE, ' ');
  const focus = (FOCUS_RULE.exec(outside) || [''])[0];
  const rest = outside.replace(FOCUS_RULE, '');
  for (const [key, value] of Object.entries(IB)) {
    if (rest.includes(value)) faults.push(`IB.${key}`);
    if (key !== 'teal' && focus.includes(value)) faults.push(`IB.${key} in the focus ring`);
    if (forced.includes(value)) faults.push(`IB.${key} in the forced palette's rule`);
  }
  for (const re of COLOUR_WRITTEN) {
    if (re.test(rest.replace(/var\(--ip-[a-z-]+\)/g, ''))) faults.push(`written: ${re.source.slice(0, 24)}`);
    if (re.test(forced.replace(/var\(--ip-[a-z-]+\)/g, ''))) faults.push(`written in the forced palette's rule: ${re.source.slice(0, 24)}`);
  }
  if (SYSTEM_COLOUR.test(outside)) faults.push(`a system colour outside the forced palette's rule: ${SYSTEM_COLOUR.exec(outside)[0]}`);
  return faults;
}
/** A presentation attribute that carries a colour (BUILD_RULES §10): on the SVG, colours go through style. */
const COLOUR_ATTRIBUTES = ['fill', 'stroke', 'color', 'stopColor', 'floodColor', 'lightingColor', 'stop-color', 'flood-color', 'lighting-color'];
const colourAttributesIn = (src) => nodesOf(src).filter((n) => n.type === 'JSXAttribute' && n.name.type === 'JSXIdentifier' && COLOUR_ATTRIBUTES.includes(n.name.name)).map((n) => n.name.name);
/**
 * What would give a pin's button a layer of its own (a stacking context). With one, every later pin's button is drawn
 * over the earlier pins' marks, and a tap on a mark the player sees chooses another pin (IC-7). The button's style is
 * read where it is written, in the module and in the stylesheet's rules for `.ip-pin`, so a layer set by a rule is seen too.
 */
const LAYERING = ['zIndex', 'transform', 'translate', 'rotate', 'scale', 'perspective', 'opacity', 'filter', 'backdropFilter', 'isolation',
  'willChange', 'contain', 'containerType', 'mixBlendMode', 'clipPath', 'mask', 'maskImage', 'WebkitMask', 'WebkitMaskImage', 'WebkitBackdropFilter'];
const kebab = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`).replace(/^webkit-/, '-webkit-');
function buttonLayersIn(src) {
  const found = [];
  for (const n of nodesOf(src)) {
    if (n.type !== 'JSXOpeningElement' || n.name.type !== 'JSXIdentifier' || n.name.name !== 'button') continue;
    for (const a of n.attributes) {
      if (a.type === 'JSXSpreadAttribute') { found.push('props spread in'); continue; }
      if (a.name.name !== 'style') continue;
      const o = a.value && a.value.expression;
      if (!o || o.type !== 'ObjectExpression') { found.push('a style not written out'); continue; }
      for (const p of o.properties) {
        if (p.type !== 'ObjectProperty') { found.push('a style spread in'); continue; }
        const key = p.key.type === 'Identifier' ? p.key.name : literalOf(p.key);
        if (LAYERING.includes(key)) found.push(key);
        if (key === 'position' && literalOf(p.value) !== 'absolute') found.push('position');
      }
    }
  }
  return found;
}
/** The same, in the stylesheet's rules for the pins' buttons. */
const stylesheetLayersFor = (css, selector) => [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)]
  .filter((m) => m[1].includes(selector))
  .flatMap((m) => LAYERING.map(kebab).filter((prop) => new RegExp(`(^|[\\s;])${prop}\\s*:`).test(m[2])));

/** The stylesheet's rules, its comments out: each with its selector, its declarations, and the at-rules it sits in. */
function rulesOf(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const out = [];
  const open = [];
  let from = 0;
  for (let k = 0; k < src.length; k += 1) {
    if (src[k] === '{') {
      open.push(src.slice(from, k).trim());
      from = k + 1;
    } else if (src[k] === '}') {
      const head = open.pop();
      if (head !== undefined && !head.startsWith('@')) out.push({ at: open.join(' '), selector: head, body: src.slice(from, k).trim() });
      from = k + 1;
    }
  }
  return out;
}
/**
 * The rules that may touch the pins, the plot or the text form, each only as it must: the pins' focus ring; a rule that
 * sets one kind of point's size from the page's measure for it, and nothing else (Amendment C, ID-19); and, in the
 * forced palette's rule, declarations of the system's colours, the selected ring's outline and the shadows it drops (ID-15).
 */
const POINT_SIZE = /^\.ip-page \[data-ip-(?:dot="idea"|dot="context"|context-end|end|hollow)\]$/;
const FORCED_AT = '@media (forced-colors: active)';
const FORCED_DECLARATION = /^(?:box-shadow: none !important|outline: 2px solid Highlight|outline-offset: 2\.5px|stroke: (?:CanvasText|Highlight) !important|fill: (?:Canvas|CanvasText) !important|opacity: 1 !important|forced-color-adjust: none|background: CanvasText !important)$/;
const mayTouch = (r) => (r.at === '' && r.selector === '.ip-pin:focus-visible')
  || (r.at === '' && POINT_SIZE.test(r.selector) && /^r: var\(--ip-[a-z-]+-r\);$/.test(r.body))
  || (r.at === FORCED_AT && r.body.split(';').map((d) => d.trim()).filter(Boolean).every((d) => FORCED_DECLARATION.test(d)))
  // Amendment D, IE-9: the link to the panel, hidden, and drawn below 900 px alone (Amendment E, IF-4); touched nowhere else.
  || (r.at === '' && r.selector === '.ip-to-panel' && r.body === 'display: none;')
  || (r.at === `${'@' + 'container'} idea-page (max-width: ${WIDE_FROM_PX - 0.02}px)` && r.selector === '.ip-to-panel' && r.body === 'display: block;')
  // Amendment E, IF-6: the foot's empty pieces, in the ground colour inside a 1 px line of the text colour, which a margin
  // of -1 px keeps from taking room; this rule alone may write a line or a margin in the forced palette.
  || (r.at === FORCED_AT && r.selector === '.ip-page [data-ip-bar] [data-ip-piece="empty"]' && r.body === 'background: Canvas !important; border: 1px solid CanvasText; margin: -1px;');

/** Each scan, the defects planted to prove it sees them, and a clean module it passes. */
const SCANS = [
  { what: 'an effect, a timer, a listener, an observer, a ref or a measure', scan: activityIn, planted: [
    'useEffect(() => {}, []);', 'useLayoutEffect(go);', 'React.useEffect(go);', 'setTimeout(go, 1);', 'window.setInterval(go, 1);', 'requestAnimationFrame(go);',
    "window.addEventListener('scroll', go);", "window['addEventListener']('scroll', go);", 'new ResizeObserver(go);', 'new IntersectionObserver(go);',
    'new MutationObserver(go);', 'const r = useRef(null);', 'const a = <div ref={r} />;', 'const box = node.getBoundingClientRect();', 'const w = node.offsetWidth;',
    'window.onresize = go;', 'document.body.onkeydown = go;', "el['onclick'] = go;", 'const wide = innerWidth >= 900;', 'const y = el.scrollTop;',
    'const q = new URLSearchParams(location.search);', 'const dev = import.meta.env.DEV;', "const c = new BroadcastChannel('a');", 'mq.addListener(go);',
    'const now = Date.now();', 'const on = navigator.onLine;', '<button onKeyDown={(e) => e.preventDefault()} />;', 'store.subscribe(go);',
    '<button onKeyPressCapture={(e) => e.preventDefault()} />;', '<button onPointerDown={go} />;', '<div onClickCapture={go} />;',
    '<button {...{ onKeyDown: go }} />;', 'const y = e.currentTarget[`scrollTop`];', "el[`addEventListener`]('scroll', go);", 'React[`useEffect`](go);',
    'const off = subscribeToTicks(go);', 'const q = loc.searchParams;', 'const n = nav.hardwareConcurrency;', 'const m = nav.deviceMemory;',
  ] },
  { what: 'a request or a store', scan: requestsIn, planted: [
    "fetch('/api/a');", 'const x = new XMLHttpRequest();', "import { getDoc } from 'firebase/firestore';", "import db from '../../services/firestoreClient';",
    "const s = window['localStorage'];", "new Image().src = '/a.png';", 'const t = e.view[`localStorage`];', 'const off = onSnapshot(ref, go);',
    'const d = getDocs(q);', 'const q = query(col);', 'onAuthStateChanged(auth, go);', 'const a = <img src="https://example.invalid/a.png" alt="" />;',
    'const b = <svg><image href="/a.png" /></svg>;', "const c = { backgroundImage: 'url(/a.png)' };", 'const d = `@import "x.css";`;',
    // An anchor that leaves the page, or reaches past a place within it, is a request (Amendment D, IE-9).
    'const e = <a href="/b">x</a>;', 'const f = <a href={`/b${id}`}>x</a>;', 'const g = <a href={`#${id}/b`}>x</a>;', 'const h = <a href={`${base}#${id}`}>x</a>;',
    "const i = <a href={'#' + id}>x</a>;", 'const j = <a href={`#${go()}`}>x</a>;', 'const k = <link href={`#${id}`} />;', 'const l = <a xlinkHref={`#${id}`}>x</a>;',
    'const m = <a href={where}>x</a>;', 'const n = <image href={`#${id}`} />;',
    // Beside a fragment, what still makes a request (the lens B review's B2), and a namespaced link.
    'const o = <a href={`#${id}`} target="_blank">x</a>;', 'const p = <a href={`#${id}`} download>x</a>;', 'const q = <a href={`#${id}`} ping="/p">x</a>;',
    'const r = <a ping="/p">x</a>;', 'const s = <a href={`#${id}`} {...more}>x</a>;', 'const t = <svg><image xlink:href="/a.png" /></svg>;',
  ] },
  { what: 'a module of the hub, the Film Room or api/', scan: barredImportsIn, planted: [
    "import a from '../CommandCenter/hub/x';", "import b from '../../screens/filmRoomV2/y';", "import c from '../../../api/_utils/z.js';",
    "export { d } from '../CommandCenter/e';", "const f = import('../../../api/g.js');", 'const h = import(where);',
    "const all = import.meta.glob('../CommandCenter/**/*.js', { eager: true });", 'const some = import.meta.glob(where);',
  ] },
  { what: 'a colour written as itself', scan: coloursIn, planted: [
    "const a = { color: '#fff' };", "const b = { background: 'rgb(1, 2, 3)' };", "const c = { color: 'var(--ft-ink)' };", "const d = { color: 'red' };",
    'const e = `1px solid hsl(0 0% 0%)`;', 'const f = { color: IB.nope };', "const g = <p style={{ color: 'black' }}>x</p>;",
    "const h = { color: 'darkred' };", "const i = { color: 'whitesmoke' };", "const j = { color: 'limegreen' };", "const k = { color: IB['nope'] };",
    "const l = { outlineColor: 'Highlight' };", 'const m = `.ip-page { color: canvastext; }`;',
    "const n = '@media (forced-colors: active) { .ip-pin { color: CanvasText; } } .ip-page { background: Canvas; }';",
  ] },
  { what: 'a colour as an attribute of the SVG', scan: colourAttributesIn, planted: [
    'const a = <circle fill="none" />;', 'const b = <path stroke={IB.ink} />;', 'const c = <stop stopColor={IB.ink} />;', 'const d = <text color={IB.ink}>x</text>;',
  ] },
];
const CLEAN = "import React from 'react';\nimport { IB } from '../PracticeField/ideaBookStyle';\n"
  + "export const A = () => <svg><path d=\"M0 0\" style={{ stroke: IB.ink, fill: 'none' }} /><text style={{ color: 'var(--ip-fig)' }}>x</text></svg>;\n"
  + 'export const B = ({ go }) => <button type="button" onClick={() => go(1)}>x</button>;\n'
  + 'export const C = ({ id }) => <a href={`#${id}`}>x</a>;\n';

describe('row 5: the guards, by scanning the folder\'s own modules', () => {
  it('the scans read the folder\'s modules, in its subfolders too: the page\'s four and the model', () => {
    expect(SOURCES).toEqual(expect.arrayContaining(['IdeaPage.jsx', 'IdeaPageChart.jsx', 'IdeaPageParts.jsx', 'ideaPageStyle.js', 'ideaPageModel.js']));
    for (const f of SOURCES) expect(nodesOf(sourceOf(f)).length, f).toBeGreaterThan(100);
    // A module of another kind is not read past: the parser refuses it, so no scan can pass it.
    expect(() => nodesOf('const a: number = 1;')).toThrow();
    // Every kind the bundler loads is listed, and nothing else.
    expect(['a.js', 'a.mjs', 'a.cjs', 'a.jsx', 'a.ts', 'a.mts', 'a.cts', 'a.tsx'].filter((f) => !MODULE_NAME.test(f))).toEqual([]);
    expect(['a.json', 'a.css', 'a.md', 'a.html'].filter((f) => MODULE_NAME.test(f))).toEqual([]);
  });
  it.each(SCANS.map((s) => [s.what, s]))('no module holds %s', (_, s) => {
    for (const f of SOURCES) expect(s.scan(sourceOf(f)), f).toEqual([]);
  });
  it.each(SCANS.map((s) => [s.what, s]))('its control: the scan for %s sees each planted defect, and passes a clean module', (_, s) => {
    for (const p of s.planted) expect(s.scan(p).length, p).toBeGreaterThan(0);
    expect(s.scan(CLEAN)).toEqual([]);
  });
  it('IC-6\'s fixed words are taken from the book, never typed in a page module (and the scan sees one typed)', () => {
    // The comma aside: a style's own strings hold commas (a ring's two shadows, a font's stack).
    const watched = fixedList().slice(0, -1);
    expect(watched).toEqual(['“', '”', 'Entry', ' · ', 'after the close']);
    const typed = (src) => textsIn(nodesOf(src)).filter((t) => watched.some((w) => t.includes(w)));
    for (const f of PAGE_FILES) expect(typed(sourceOf(f)), f).toEqual([]);
    // The module's code with its notes taken out, so a note that only quotes a caption does not count.
    const parts = sourceOf('IdeaPageParts.jsx').replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
    expect(parts).toMatch(/IDEA_BOOK_COPY\.ledgerHeads\[1\]/);
    // The two captions, each called on the view's own words (Amendment C, ID-23).
    expect(parts).toContain('cap={IDEA_BOOK_COPY.afterClose(c.deskName, c.date)}');
    expect(parts).toContain('cap={thesisCapOf(thesis)}');
    for (const p of ["const a = 'Entry';", 'const b = <span>“</span>;', 'const c = `${x}”`;', 'const d = `${who} · ${when}`;', "const e = { cap: 'after the close' };",
      'const f = <span>{who} · {when}</span>;']) expect(typed(p).length, p).toBeGreaterThan(0);
  });
  it('the page\'s modules name only React, this folder\'s own files, and the book\'s parts, style and copy', () => {
    expect(PAGE_FILES).toEqual(expect.arrayContaining(['IdeaPage.jsx', 'IdeaPageChart.jsx', 'IdeaPageParts.jsx', 'ideaPageStyle.js']));
    for (const f of PAGE_FILES) for (const m of importsIn(nodesOf(sourceOf(f)))) expect(pageMayImport(m), `${f} names ${m}`).toBe(true);
    for (const m of ['./IdeaPageParts', './ideaPageModel', './IdeaPageChart.jsx', '../PracticeField/ideaBookStyle', 'react']) expect(pageMayImport(m), m).toBe(true);
    for (const m of ['react-dom', '../CommandCenter/x', '../PracticeField/IdeaBookEntry', '../../services/x', 'firebase/app', './Pins', './palette',
      './IdeaPageParts.tsx', './sub/IdeaPage', './*.jsx', '(a module chosen at run time)']) expect(pageMayImport(m), m).toBe(false);
  });
  it('the page reads the view through the reader alone: its prop, the reader\'s argument and the memo\'s key, and nowhere else (and the scan sees a direct read)', () => {
    const uses = (src) => nodesOf(src).filter((n) => n.type === 'Identifier' && n.name === 'view').length;
    const throughReader = (src) => {
      const nodes = nodesOf(src);
      const isView = (n) => n && n.type === 'Identifier' && n.name === 'view';
      const read = nodes.some((n) => n.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'readIdeaView' && n.arguments.length === 1 && isView(n.arguments[0]));
      const key = nodes.some((n) => n.type === 'ArrayExpression' && n.elements.length === 1 && isView(n.elements[0]));
      const prop = nodes.some((n) => n.type === 'ObjectPattern' && n.properties.length === 1 && n.properties[0].shorthand && isView(n.properties[0].key));
      // The prop's two names (its key and its binding), the reader's argument and the memo's key: four, no more.
      return read && key && prop && uses(src) === 4;
    };
    const page = sourceOf('IdeaPage.jsx');
    expect(throughReader(page)).toBe(true);
    for (const f of PAGE_FILES.filter((x) => x !== 'IdeaPage.jsx')) expect(uses(sourceOf(f)), f).toBe(0);
    const at = 'const read = useMemo(() => readIdeaView(view), [view]);';
    expect(page).toContain(at);
    for (const p of ['const door = view.reviewDoor;', 'const { reviewDoor } = view;', "const door = view['reviewDoor'];", 'const all = { ...view };']) {
      expect(throughReader(page.split(at).join(`${at}\n  ${p}`)), p).toBe(false);
    }
  });
  it('the page\'s own stylesheet draws no words and holds no colour but the focus ring\'s teal and, in its one forced palette\'s rule, the system\'s (and the scan sees each planted fault)', () => {
    expect(IP_CSS).toMatch(FOCUS_RULE);
    expect(IP_CSS.match(FORCED_RULE)).toHaveLength(1);
    expect(IP_CSS.match(FORCED_RULE)[0]).toMatch(SYSTEM_COLOUR);
    expect(stylesheetFaults(IP_CSS)).toEqual([]);
    const planted = [
      '[data-ip-part="selling"] span + span::before { content: "and "; }',
      '.ip-side::after { CONTENT: "Its review opens later"; }',
      '[data-ip-part="selling"] span + span::before {/**/content: "and "}',
      `.ip-names span { color: ${IB.pos}; }`,
      `.ip-page { background: ${IB.neg}; }`,
      '.ip-page { color: darkred; }',
      '.ip-side { background: url(/a.png) no-repeat; }',
      '.ip-side { background-image: image-set("a.png" 1x); }',
      '@import "x.css";',
      '.ip-page [data-ip-end] { fill: CanvasText; }',
      '.ip-pin:focus-visible { outline-color: highlight; }',
      `@media (forced-colors: active) { .ip-page [data-ip-guide] { border-color: ${IB.teal}; } }`,
      '@media (forced-colors: active) { .ip-page [data-ip-guide] { border-color: rebeccapurple; } }',
    ];
    for (const rule of planted) expect(stylesheetFaults(`${IP_CSS}\n${rule}`).length, rule).toBeGreaterThan(0);
    expect(stylesheetFaults(IP_CSS.replace(`outline: 2px solid ${IB.teal}`, `outline: 2px solid ${IB.neg}`)).length).toBeGreaterThan(0);
  });
  it.each(SAMPLES)('sample %i: the stylesheet the page draws is that one, and the only one', (n) => {
    const sheets = [...draw(sample(n)).querySelectorAll('style')].map((s) => s.textContent);
    expect(sheets).toEqual([IP_CSS]);
  });
  it.each(SAMPLES)('sample %i: no element of the drawn SVG carries a colour attribute', (n) => {
    const host = draw(sample(n));
    for (const b of [null, ...pinButtons(host)]) {
      if (b) press(b);
      for (const el of host.querySelectorAll('svg, svg *')) {
        for (const name of ['fill', 'stroke', 'color', 'stop-color', 'flood-color', 'lighting-color']) expect(el.hasAttribute(name), `${el.tagName} ${name}`).toBe(false);
      }
    }
  });
});

// ── ROW 6: THE PINS ─────────────────────────────────────────────────────────────────────────────────────────────────

const PIN_SAMPLES = SAMPLES.filter((n) => pageOf(sample(n)).pins.length > 0 && pageOf(sample(n)).chart);

describe('row 6: the pins (IC-7, IC-8, IC-9)', () => {
  it('the samples with pins', () => {
    expect(PIN_SAMPLES).toEqual([1, 3, 4, 5, 9, 10, 11]);
  });
  it.each(PIN_SAMPLES)('sample %i: one button per pin, in the list\'s order, each named by its fact, at its place on the chart, spread along the idea\'s line', (n) => {
    const page = pageOf(sample(n));
    const at = spreadPins(page.pins, page.chart);
    const buttons = pinButtons(draw(sample(n)));
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(page.pins.map((p) => p.fact));
    // Nothing else names them: a name taken from another element would win over the fact.
    expect(buttons.filter((b) => b.hasAttribute('aria-labelledby') || b.hasAttribute('aria-hidden') || b.hasAttribute('role'))).toEqual([]);
    expect(buttons.map((b) => b.getAttribute('data-ip-pin'))).toEqual(page.pins.map((_, k) => String(k)));
    buttons.forEach((b, k) => {
      expect(b.tagName).toBe('BUTTON');
      expect(b.getAttribute('type')).toBe('button');
      expect(b.style.left).toBe(`${(at[k].x / CHART_BOX.width) * 100}%`);
      expect(b.style.top).toBe(`${(at[k].y / CHART_BOX.height) * 100}%`);
      expect([b.style.width, b.style.height]).toEqual(['44px', '44px']);
    });
  });
  it.each(PIN_SAMPLES)('sample %i: the tab order is the list\'s, then the link to the panel (IE-9), as nothing on the page sets one of its own', (n) => {
    const host = draw(sample(n));
    expect(host.querySelectorAll('[tabindex]')).toHaveLength(0);
    const link = host.querySelector('[data-ip-to-panel]');
    expect(link).not.toBeNull();
    expect([...host.querySelectorAll('button, a, input, select, textarea, [href]')]).toEqual([...pinButtons(host), link]);
  });
  it.each(PIN_SAMPLES)('sample %i: the opening pin is pressed and the panel holds its fact, tag and night', (n) => {
    const view = sample(n);
    const page = pageOf(view);
    const host = draw(view);
    const open = openingPin(page.pins);
    expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed'))).toEqual(page.pins.map((_, k) => String(k === open)));
    const panel = panelOf(host);
    expect(panel.querySelector('[data-ip-fact]').textContent).toBe(page.pins[open].fact);
    const words = textNodesOf(panel).map((t) => t.nodeValue);
    if (page.pins[open].tag !== null) expect(words).toContain(page.pins[open].tag);
    const night = nightOf(page.pins[open], page.nights);
    if (night) {
      expect(panel.querySelector('[data-ip-night]').getAttribute('data-ip-night')).toBe(night.kind);
      expect(words).toContain(night.kind === 'call' ? night.call.text : night.text);
    } else expect(panel.querySelector('[data-ip-night]')).toBeNull();
    // All its words, in order: a call's night under the call's label.
    expect(words).toEqual(panelWords(page, page.pins[open]));
  });
  it('the opening panels hold a tag and a night to check: at least one sample opens on each', () => {
    const opened = PIN_SAMPLES.map((n) => { const page = pageOf(sample(n)); const pin = page.pins[openingPin(page.pins)]; return { tag: pin.tag, night: nightOf(pin, page.nights) }; });
    expect(opened.some((o) => o.tag !== null)).toBe(true);
    expect(opened.some((o) => o.night !== null)).toBe(true);
    // And the pins chosen in turn reach a call's night and another kind's, and the count of more shakes.
    const nights = PIN_SAMPLES.flatMap((n) => { const page = pageOf(sample(n)); return page.pins.map((p) => nightOf(p, page.nights)); });
    expect(nights.some((x) => x !== null && x.kind === 'call')).toBe(true);
    expect(nights.some((x) => x !== null && x.kind !== 'call')).toBe(true);
    expect(PIN_SAMPLES.some((n) => pageOf(sample(n)).morePins !== null)).toBe(true);
  });
  it.each(PIN_SAMPLES.filter((n) => pageOf(sample(n)).pins.length > 1))('sample %i: the panel stays the same element as each pin is chosen, so its new words are read out (IC-8)', (n) => {
    const host = draw(sample(n));
    const panel = panelOf(host);
    for (const b of pinButtons(host)) {
      press(b);
      expect(panelOf(host)).toBe(panel);
    }
  });
  it.each(PIN_SAMPLES)('sample %i: choosing each pin presses it alone, the panel follows, and "Last night" shows unless it would repeat', (n) => {
    const view = sample(n);
    const page = pageOf(view);
    const host = draw(view);
    page.pins.forEach((pin, k) => {
      press(pinButtons(host)[k]);
      expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed'))).toEqual(page.pins.map((_, j) => String(j === k)));
      const panel = panelOf(host);
      // A polite live region, read out whole (Amendment C, ID-24).
      expect([panel.getAttribute('aria-live'), panel.getAttribute('aria-atomic')]).toEqual(['polite', 'true']);
      expect(panel.querySelector('[data-ip-fact]').textContent).toBe(pin.fact);
      const words = textNodesOf(panel).map((t) => t.nodeValue);
      if (pin.tag !== null) expect(words).toContain(pin.tag);
      const night = nightOf(pin, page.nights);
      if (night) {
        expect(panel.querySelector('[data-ip-night]').getAttribute('data-ip-night')).toBe(night.kind);
        expect(words).toContain(night.kind === 'call' ? night.call.text : night.text);
      } else expect(panel.querySelector('[data-ip-night]')).toBeNull();
      expect(words).toEqual(panelWords(page, pin));
      const shown = partsOf(host).includes('last-night');
      expect(shown).toBe(lastNight(page.nights) !== null && !repeatsLastNight(pin, page.nights));
    });
  });
  it('a pin with no night of its own: its panel holds its fact and no night, and "Last night" still shows (sample 10, its newest pin\'s night left out)', () => {
    const view = planted(10, (v) => { delete v.pins[4].night; });
    expect(readIdeaView(view).problems).toEqual([]);
    const page = pageOf(view);
    expect([openingPin(page.pins), nightOf(page.pins[4], page.nights)]).toEqual([4, null]);
    const host = draw(view);
    expect(panelOf(host).querySelector('[data-ip-fact]').textContent).toBe(page.pins[4].fact);
    expect(panelOf(host).querySelector('[data-ip-night]')).toBeNull();
    expect(partsOf(host)).toContain('last-night');
    // A pin with a night draws it, and back again draws none.
    press(pinButtons(host)[0]);
    expect(panelOf(host).querySelector('[data-ip-night]')).not.toBeNull();
    press(pinButtons(host)[4]);
    expect(panelOf(host).querySelector('[data-ip-night]')).toBeNull();
  });
  it('a pin whose night is an exit: the panel draws the call\'s own word, its quote and the exit line (sample 10, its first pin\'s night made an exit; every sample pin\'s call is a hold)', () => {
    const view = planted(10, (v) => { const c = v.nights[v.pins[0].night].call; c.kind = 'Exit'; c.notCarriedOut = 'The exit was not carried out at the close.'; });
    expect(readIdeaView(view).problems).toEqual([]);
    const page = pageOf(view);
    const host = draw(view);
    press(pinButtons(host)[0]);
    const words = textNodesOf(panelOf(host)).map((t) => t.nodeValue);
    expect(words).toEqual(panelWords(page, page.pins[0]));
    expect(words).toEqual(expect.arrayContaining([page.nightLabels.call, 'Exit', 'The exit was not carried out at the close.']));
    expect(words).not.toContain('Hold');
  });
  it('"Last night" goes exactly while the chosen pin\'s night is the newest (sample 11 with a pin on its newest night)', () => {
    const view = repeating();
    expect(readIdeaView(view).problems).toEqual([]);
    const page = pageOf(view);
    expect(page.pins.map((p) => repeatsLastNight(p, page.nights))).toEqual([false, false, false, true]);
    expect(openingPin(page.pins)).toBe(3);
    const host = draw(view);
    expect(partsOf(host)).not.toContain('last-night');
    for (const [k, shown] of [[0, true], [3, false], [1, true], [2, true], [3, false]]) {
      press(pinButtons(host)[k]);
      expect(partsOf(host).includes('last-night'), `pin ${k}`).toBe(shown);
    }
  });
  it('a new view of the same idea keeps the chosen pin pressed wherever its list moved it, and the panel still names it (sample 10, the next night)', () => {
    const next = nextNight();
    expect(readIdeaView(next).problems).toEqual([]);
    const before = pageOf(sample(10));
    const after = pageOf(next);
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    roots.push(root);
    act(() => root.render(<IdeaPage view={sample(10)} />));
    const panel = panelOf(host);
    const pressed = () => pinButtons(host).map((b) => b.getAttribute('aria-pressed') === 'true');
    // Every pin the next night keeps: each has moved up one place.
    for (const k of [1, 2, 3, 4]) {
      press(pinButtons(host)[k]);
      act(() => root.render(<IdeaPage view={next} />));
      expect(after.pins[k - 1].fact).toBe(before.pins[k].fact);
      expect(pressed(), `pin ${k}`).toEqual(after.pins.map((_, j) => j === k - 1));
      expect(panelOf(host)).toBe(panel);
      expect(panelOf(host).querySelector('[data-ip-fact]').textContent).toBe(before.pins[k].fact);
      act(() => root.render(<IdeaPage view={sample(10)} />));
      expect(pressed(), `pin ${k}, back`).toEqual(before.pins.map((_, j) => j === k));
    }
  });
  it('a new view without the chosen pin presses its own opening pin (sample 10, the next night, its oldest shake chosen)', () => {
    const next = nextNight();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    roots.push(root);
    act(() => root.render(<IdeaPage view={sample(10)} />));
    press(pinButtons(host)[0]);
    act(() => root.render(<IdeaPage view={next} />));
    const open = openingPin(pageOf(next).pins);
    expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed') === 'true')).toEqual(pageOf(next).pins.map((_, j) => j === open));
  });
  it('two pins of one kind on the same sessions are chosen apart', () => {
    const view = twinPins();
    expect(readIdeaView(view).problems).toEqual([]);
    const host = draw(view);
    for (const k of [3, 4, 3, 0, 4]) {
      press(pinButtons(host)[k]);
      expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed') === 'true'), `pin ${k}`).toEqual([0, 1, 2, 3, 4].map((j) => j === k));
    }
  });
  it.each(PIN_SAMPLES)('sample %i: each pin is a plain button that lets Enter and Space through, so a browser chooses it on either (the harness presses both)', (n) => {
    const host = draw(sample(n));
    for (const b of pinButtons(host)) {
      expect(b instanceof HTMLButtonElement).toBe(true);
      expect(b.disabled).toBe(false);
      expect(b.getAttribute('role')).toBeNull();
      for (const [what, event] of keyEvents()) {
        let goesOn = true;
        act(() => { goesOn = b.dispatchEvent(event); });
        expect(goesOn, `${what} on pin ${b.getAttribute('data-ip-pin')}`).toBe(true);
      }
    }
  });
  it('its control: a key held back is seen, by a listener or by a React handler of any of the three kinds, read by key or by code', () => {
    const host = draw(sample(10));
    const b = pinButtons(host)[0];
    b.addEventListener('keydown', (e) => e.preventDefault());
    expect(b.dispatchEvent(keyEvents()[0][1])).toBe(false);
    // React hands a keypress on only when it carries a character code, so the events carry the codes a browser sends.
    const stop = (e) => e.preventDefault();
    const byCode = (e) => { if (e.keyCode === 13 || e.keyCode === 32 || e.charCode === 13 || e.charCode === 32) e.preventDefault(); };
    for (const [name, handler, type] of [['onKeyDown', byCode, 'keydown'], ['onKeyUp', stop, 'keyup'], ['onKeyPress', byCode, 'keypress'], ['onKeyPressCapture', stop, 'keypress']]) {
      const holder = document.createElement('div');
      document.body.appendChild(holder);
      const root = createRoot(holder);
      roots.push(root);
      act(() => root.render(<button type="button" {...{ [name]: handler }}>x</button>));
      const held = keyEvents().filter(([what]) => what.startsWith(type)).map(([, event]) => holder.firstChild.dispatchEvent(event));
      expect(held, name).toEqual([false, false]);
    }
  });
  it.each(PIN_SAMPLES)('sample %i: each pin\'s mark is drawn inside its own button, in its kind\'s shape, and nothing lets a tap pass through it', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    const check = () => {
      const chosen = pinButtons(host).findIndex((b) => b.getAttribute('aria-pressed') === 'true');
      pinButtons(host).forEach((b, k) => {
        const holder = b.querySelector('[data-ip-mark-for]');
        expect(holder.getAttribute('data-ip-mark-for')).toBe(String(k));
        expect(holder.getAttribute('aria-hidden')).toBe('true');
        // Centred in its button, as the button is on its point: the holder's style moves, hides and shrinks nothing.
        const keys = (holder.getAttribute('style') || '').split(';').map((d) => d.split(':')[0].trim()).filter(Boolean).sort();
        expect(keys).toEqual(['display', 'position', 'z-index']);
        expect([styleOf(holder, 'position'), styleOf(holder, 'display')]).toEqual(['relative', 'flex']);
        // The chosen mark is drawn over the others; the buttons themselves are never lifted.
        expect(holder.style.zIndex).toBe(k === chosen ? '2' : '1');
        expect(b.style.zIndex).toBe('');
        const mark = holder.querySelector('[data-ip-pin-mark]');
        const kind = page.pins[k].kind;
        expect(mark.getAttribute('data-ip-pin-mark')).toBe(kind);
        expect([mark.style.width, mark.style.height]).toEqual(k === chosen ? ['24px', '24px'] : ['22px', '22px']);
        // Its shape, read from the style as written: a shake a circle; a sale a hollow diamond; a delisting a filled square,
        // ringed in its own colour too.
        const shape = kind === 'shake' ? mark : mark.firstElementChild;
        const shapeOf = (el) => [styleOf(el, 'border-radius'), styleOf(el, 'transform'), styleOf(el, 'background')];
        if (kind === 'shake') expect(shapeOf(shape)).toEqual(['50%', null, IB.bg]);
        if (kind === 'sold_at_line') expect(shapeOf(shape)).toEqual(['2px', 'rotate(45deg)', IB.bg]);
        if (kind === 'delisted') {
          expect(shapeOf(shape)).toEqual(['4px', null, IB.ink]);
          expect(styleOf(shape, 'border')).toContain(IB.ink);
        }
        for (let el = mark; el && el !== host; el = el.parentElement) expect(el.style.pointerEvents, el.tagName).not.toBe('none');
      });
    };
    check();
    for (const b of pinButtons(host)) { press(b); check(); }
  });
  it('the idea\'s line ends in its dot on its last final close, and a pin on that close takes the dot\'s place, as the design draws it (sample 3, its sale moved to the last close)', () => {
    const endsOf = (view) => {
      const g = chartGeometry(pageOf(view).chart);
      const last = g.idea[g.idea.length - 1];
      const dots = [...draw(view).querySelectorAll('[data-ip-plot] [data-ip-end]')].map((c) => [shareOf(c.getAttribute('cx')), shareOf(c.getAttribute('cy'))]);
      return { want: last.length > 1 ? [[acrossOf(last[last.length - 1].x), downOf(last[last.length - 1].y)]] : [], dots };
    };
    for (const n of SAMPLES.filter((x) => pageOf(sample(x)).chart)) {
      const { want, dots } = endsOf(sample(n));
      expect(want.length, `sample ${n}`).toBe(1);
      expect(dots, `sample ${n}`).toEqual(want);
    }
    const view = planted(3, (v) => { const sale = v.pins.find((p) => p.kind === 'sold_at_line'); sale.from = 11; sale.to = 11; sale.night = v.nights.findIndex((x) => x.i === 11); });
    expect(readIdeaView(view).problems).toEqual([]);
    const at = pinGeometry(pageOf(view).pins, pageOf(view).chart);
    const { want, dots } = endsOf(view);
    expect(at.some((p) => acrossOf(p.x) === want[0][0])).toBe(true);
    expect(dots).toEqual([]);
  });
  it('the page\'s stylesheet touches the pins, the plot and the text form only where it must: the focus ring, each point\'s size, and the forced palette\'s colours (and the check sees each planted)', () => {
    const touching = (css) => rulesOf(css)
      .filter((r) => /ip-pin|ip-to|data-ip-(pin|mark-for|pin-mark|ring|plot|points|dot|context-end|end|hollow|fill|guide|span|text-form|dates|today|to-panel)|\bbutton\b|\bsvg\b|\bline\b|\bul\b|\bli\b|\bcircle\b|\ba\b|\[class|\[href|:any-link|:link|:visited|:target|\*/.test(r.selector))
      .filter((r) => !mayTouch(r))
      .map((r) => `${r.at ? `${r.at} ` : ''}${r.selector}`);
    expect(touching(IP_CSS)).toEqual([]);
    // The rules that may: as many as there are of each, and no more.
    const AT_WORD = '@' + 'container';
    const kindOf = (r) => (r.at === FORCED_AT ? 'forced' : r.at.endsWith(`(max-width: ${WIDE_FROM_PX - 0.02}px)`) ? 'below wide' : r.at ? r.at
      : r.selector === '.ip-pin:focus-visible' ? 'focus' : r.selector === '.ip-to-panel' ? 'link' : 'size');
    expect(rulesOf(IP_CSS).filter(mayTouch).map(kindOf)).toEqual([
      'size', 'size', 'size', 'size', 'size', 'focus', 'link', 'below wide', 'forced', 'forced', 'forced', 'forced', 'forced', 'forced', 'forced', 'forced', 'forced', 'forced']);
    for (const rule of ['.ip-pin { pointer-events: none; }', '[data-ip-text-form] { position: static !important; }', '[data-ip-mark-for] { display: none; }',
      '.ip-page button { opacity: 0.5; }', '[data-ip-plot] svg { display: none; }', '.ip-page * { pointer-events: none; }', '.ip-page ul { position: static; }',
      '.ip-page [data-ip-end] { r: 0; }', '.ip-page [data-ip-end] { r: var(--ip-end-r); visibility: hidden; }', '.ip-page [data-ip-points] circle { r: var(--ip-end-r); }',
      '@media (forced-colors: active) { .ip-page .ip-pin { pointer-events: none; } }', '@media (forced-colors: active) { .ip-page [data-ip-points] { display: none !important; } }',
      '@media (forced-colors: active) { .ip-page [data-ip-guide] { border-color: Canvas !important; } }',
      // Amendment D: the chosen pin's span and the link to the panel.
      '@media (forced-colors: active) { .ip-page [data-ip-span] { display: none !important; } }', '.ip-page [data-ip-span] { visibility: hidden; }',
      '.ip-page svg line { stroke-width: 0; }', '.ip-to-panel { display: block; }', '.ip-page a { pointer-events: none; }',
      `${AT_WORD} idea-page (min-width: ${WIDE_FROM_PX}px) { .ip-to-panel { display: block; } }`,
      `${AT_WORD} idea-page (max-width: ${NARROW_BELOW_PX - 0.02}px) { .ip-to-panel { display: none; } }`,
      `${AT_WORD} idea-page (max-width: ${NARROW_BELOW_PX - 0.02}px) { .ip-to-panel { display: block; visibility: hidden; } }`,
      // Amendment E (IF-4): Amendment D's rule on the narrow layout alone, a line moved past 900 px, and the link hidden or
      // emptied under its own line; and (IF-6) a line or a margin the forced palette writes anywhere but the empty pieces.
      `${AT_WORD} idea-page (max-width: ${NARROW_BELOW_PX - 0.02}px) { .ip-to-panel { display: block; } }`,
      `${AT_WORD} idea-page (max-width: 1279.98px) { .ip-to-panel { display: block; } }`,
      `${AT_WORD} idea-page (max-width: ${WIDE_FROM_PX - 0.02}px) { .ip-to-panel { display: none; } }`,
      `${AT_WORD} idea-page (max-width: ${WIDE_FROM_PX - 0.02}px) { .ip-to-panel { display: block; visibility: hidden; } }`,
      `${AT_WORD} card (max-width: ${WIDE_FROM_PX - 0.02}px) { .ip-to-panel { display: block; } }`,
      '@media (forced-colors: active) { .ip-page .ip-pin [data-ip-ring] { margin: -1px; } }',
      '@media (forced-colors: active) { .ip-page [data-ip-part="chart"] svg [data-ip-span] { stroke: Highlight !important; display: none; } }',
      // Rules that reach the link by what it is rather than by its name (the lens B review's B7).
      '.ip-page [href] { display: none !important; }', '.ip-page :any-link { display: none; }', '.ip-page :link { display: none; }',
      '.ip-page [class^="ip-to"] { display: none; }', '.ip-page [class*="panel"] { display: none; }', '.ip-page :target { outline: none; }']) {
      expect(touching(`${IP_CSS}\n${rule}`).length, rule).toBeGreaterThan(0);
    }
  });
  it('a pin\'s button makes no layer of its own, so every mark is drawn over every button (and the scan sees each planted layer)', () => {
    const chart = sourceOf('IdeaPageChart.jsx');
    expect(nodesOf(chart).filter((n) => n.type === 'JSXOpeningElement' && n.name.name === 'button')).toHaveLength(1);
    expect(buttonLayersIn(chart)).toEqual([]);
    expect(stylesheetLayersFor(IP_CSS, '.ip-pin')).toEqual([]);
    const anchor = "margin: '-22px 0 0 -22px',";
    const placed = "position: 'absolute', left: across(at[k].x)";
    for (const a of [anchor, placed]) expect(chart.split(a), a).toHaveLength(2);
    for (const extra of ["transform: 'translate(-22px, -22px)',", 'zIndex: 3,', 'opacity: 0.99,', "isolation: 'isolate',", "willChange: 'transform',", "filter: 'none',", '...lift,']) {
      expect(buttonLayersIn(chart.replace(anchor, `${anchor} ${extra}`)).length, extra).toBeGreaterThan(0);
    }
    expect(buttonLayersIn(chart.replace(placed, "position: 'relative', left: across(at[k].x)"))).toEqual(['position']);
    expect(buttonLayersIn('const b = <button {...props} />;')).toEqual(['props spread in']);
    for (const rule of ['.ip-pin { transform: translate(-50%, -50%); }', '.ip-pin { z-index: 3; }', '.ip-plot .ip-pin:hover { opacity: 0.9; }', '.ip-pin { will-change: transform; }']) {
      expect(stylesheetLayersFor(`${IP_CSS}\n${rule}`, '.ip-pin').length, rule).toBeGreaterThan(0);
    }
  });
  it.each([9, 11])('sample %i: every delisting mark keeps a border of its own colour, wherever it is drawn: on the chart, in the legend, on a name and in the panel', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    const seen = new Set();
    const check = () => {
      for (const mark of host.querySelectorAll('[data-ip-pin-mark="delisted"]')) {
        const place = mark.closest('[data-ip-plot]') ? 'chart' : mark.closest('[data-ip-part="legend"]') ? 'legend' : mark.closest('[data-ip-name]') ? 'name' : mark.closest('[data-ip-part="pin-panel"]') ? 'panel' : 'elsewhere';
        seen.add(place);
        expect(styleOf(mark.firstElementChild, 'border'), place).toContain(IB.ink);
      }
    };
    check();
    for (const b of pinButtons(host)) { press(b); check(); }
    const onAPin = page.pins.some((p) => p.kind === 'delisted');
    const onAName = (page.names || []).some((nm) => nm.state === 'delisted');
    expect(onAPin).toBe(true);
    expect([...seen].sort()).toEqual(['chart', 'legend', ...(onAName ? ['name'] : []), 'panel']);
  });
  it('the delisting marks are checked in all four places: sample 9 has a delisted name', () => {
    expect(pageOf(sample(9)).names.some((nm) => nm.state === 'delisted')).toBe(true);
  });
  it('the pins\' shapes are checked: the samples hold a shake, a sale at its line and a delisting', () => {
    const kinds = new Set(PIN_SAMPLES.flatMap((n) => pageOf(sample(n)).pins.map((p) => p.kind)));
    expect([...kinds].sort()).toEqual(['delisted', 'shake', 'sold_at_line']);
  });
  it('sample 10: the count of more shakes sits in the panel, whichever pin is chosen', () => {
    const view = sample(10);
    const host = draw(view);
    for (const b of pinButtons(host)) {
      press(b);
      expect(panelOf(host).querySelector('[data-ip-more]').textContent).toBe(view.morePins);
    }
  });
  it.each(PIN_SAMPLES)('sample %i: the chart\'s words are out of sight in a list: the key, the three dates, the line, each pin\'s fact', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    // The drawing's layers: the chosen pin's span and guide, the lines and the points, each hidden.
    const layers = [...host.querySelectorAll('[data-ip-plot] svg')];
    expect(layers.length).toBe(3);
    expect(layers.map((el) => el.getAttribute('aria-hidden'))).toEqual(['true', 'true', 'true']);
    expect(layers[0].contains(host.querySelector('[data-ip-guide]'))).toBe(true);
    const list = host.querySelector('[data-ip-text-form]');
    // A list, out of sight: one pixel, clipped to nothing.
    expect(list.getAttribute('role')).toBe('list');
    expect([styleOf(list, 'position'), styleOf(list, 'width'), styleOf(list, 'height'), styleOf(list, 'overflow')]).toEqual(['absolute', '1px', '1px', 'hidden']);
    // The clip as jsdom writes it back: a rectangle of nothing.
    expect(styleOf(list, 'clip')).toMatch(/^rect\(\s*0(px)?(\s*,?\s*0(px)?)*\s*\)$/);
    const c = page.chart;
    expect(textNodesOf(list).map((t) => t.nodeValue)).toEqual([
      c.key.idea.label, c.key.idea.text, c.key.context.label, c.key.context.text, ...(c.key.asOf !== null ? [c.key.asOf] : []),
      c.labels.entry, c.labels.today, c.labels.review, ...(c.line ? [c.line.label] : []), ...page.pins.map((p) => p.fact),
    ]);
    // What is drawn of the same words is hidden, so the key and its date, the dates and the line are read once, in the
    // list. Each pin's fact is read again as its button's name (and in the panel when it is chosen, and as the link's
    // name below the legend on a phone, IE-9).
    for (const t of textNodesOf(host.querySelector('[data-ip-part="chart"]'))) {
      if (!list.contains(t)) expect(t.parentElement.closest('[aria-hidden="true"], [data-ip-part="legend"], [data-ip-to-panel]'), t.nodeValue).not.toBeNull();
    }
  });
});

// ── ROW 7: GREEN AND RED ONLY ON FIGURES ────────────────────────────────────────────────────────────────────────────

describe('row 7: green and red only on figures with a dir of 1 or −1 (spec RP-5)', () => {
  it.each(SAMPLES)('sample %i, every pin chosen in turn', (n) => {
    const view = sample(n);
    const page = pageOf(view);
    const host = draw(view);
    expect(signFaults(host, page)).toEqual([]);
    for (const b of pinButtons(host)) {
      press(b);
      expect(signFaults(host, page)).toEqual([]);
    }
  });
  it('the figures are there to be checked: sample 1 draws its six in green, sample 11 draws red', () => {
    const one = [...draw(sample(1)).querySelectorAll('[data-ip-figure]')].map((el) => el.style.color);
    expect(one).toHaveLength(6);
    expect(one).toContain(IB.pos);
    expect([...draw(sample(11)).querySelectorAll('[data-ip-figure]')].map((el) => el.style.color)).toContain(IB.neg);
  });
  it('its control: green on words, red as a fill, and a figure in the wrong sign are each caught', () => {
    const page = pageOf(sample(1));
    const host = draw(sample(1));
    const words = document.createElement('span');
    words.style.color = IB.pos;
    words.textContent = page.head.subject;
    host.appendChild(words);
    const fill = document.createElement('span');
    fill.style.background = IB.neg;
    host.appendChild(fill);
    const figure = host.querySelector('[data-ip-figure]');
    figure.style.color = figure.style.color === IB.pos ? IB.neg : IB.pos;
    expect(signFaults(host, page)).toHaveLength(4);
  });
});

// ── ROW 8: THE STATES ───────────────────────────────────────────────────────────────────────────────────────────────

/** The parts each sample opens with, written out: a part the page dropped everywhere would show here (spec §4; IC-2). */
const RUNNING_PARTS = ['head', 'marks', 'so-far', 'held', 'thesis', 'chart', 'legend', 'names', 'last-night', 'pin-panel', 'foot'];
const OPENING_PARTS = {
  1: RUNNING_PARTS,
  2: ['head', 'marks', 'so-far', 'held', 'thesis', 'chart', 'names', 'last-night', 'no-pins', 'foot'],
  3: RUNNING_PARTS,
  4: ['head', 'marks', 'so-far', 'thesis', 'chart', 'legend', 'names', 'last-night', 'pin-panel', 'foot'],
  5: RUNNING_PARTS,
  6: ['head', 'thesis', 'names'],
  7: ['head', 'thesis', 'names'],
  8: ['head', 'selling', 'marks', 'so-far', 'thesis', 'chart', 'names', 'last-night', 'foot'],
  9: RUNNING_PARTS,
  10: RUNNING_PARTS,
  11: RUNNING_PARTS,
  12: ['head', 'marks', 'held', 'thesis', 'chart', 'names', 'last-night', 'no-pins', 'foot'],
};

/** The parts a page must draw, from the reader's page alone (spec §4; IC-2, IC-4, IC-9; RP-9, RP-10, RP-11). */
function partsDue(page) {
  const running = ['holding', 'selling'].includes(page.state);
  const pins = running && page.chart ? page.pins : [];
  const open = pins.length ? pins[openingPin(pins)] : null;
  const nights = running ? page.nights : null;
  const thesis = page.thesis !== null || THESIS_PARTS.some((k) => page.thesisParts[k] !== null);
  return [
    page.head && 'head',
    running && page.selling && 'selling',
    running && (page.soFar || page.held) && 'marks',
    running && page.soFar && 'so-far',
    running && page.held && 'held',
    thesis && 'thesis',
    running && page.chart && 'chart',
    running && page.chart && page.pinsLegend.length && 'legend',
    page.names && 'names',
    lastNight(nights) !== null && !(open && repeatsLastNight(open, nights)) && 'last-night',
    open && 'pin-panel',
    running && !open && page.noPins !== null && 'no-pins',
    running && page.foot && 'foot',
  ].filter(Boolean);
}

/** The words a quote draws: the book's marks around the words, then its caption, as one text, when it has one. */
const quoted = (text, cap = null) => ['“', text, '”', ...(cap ? [cap] : [])];
/**
 * The words of one night under its label: a call's word, its words quoted and signed as the book signs them, and the exit
 * line; or, under "Last night", the night's own date and the view's line (Amendment C, ID-7, ID-23).
 */
function nightWords(label, night) {
  if (night.kind !== 'call') return [label, night.label, night.text];
  const c = night.call;
  return [label, c.kind, ...quoted(c.text, IDEA_BOOK_COPY.afterClose(c.deskName, c.date)), ...(c.notCarriedOut !== null ? [c.notCarriedOut] : [])];
}
/**
 * The words of the pin panel for one pin: its fact and tag, then its night (a call under the call's label, "Said that
 * night"; any other night as the view's line alone), then the count of more shakes.
 */
function panelWords(page, pin) {
  const night = nightOf(pin, page.nights);
  const said = !night ? [] : night.kind === 'call' ? nightWords(page.nightLabels.call, night) : [night.text];
  return [pin.fact, ...(pin.tag !== null ? [pin.tag] : []), ...said, ...(page.morePins !== null ? [page.morePins] : [])];
}
/** The words of one name's tile (IC-11): its symbol, its sentence, and a bought-today name's entry under "Entry". */
function nameWords(name) {
  const sentence = name.state === 'held' ? (name.distance ? name.distance.text : null) : name.text;
  const entry = name.state === 'bought_today' && name.entry !== null ? [ENTRY_HEAD, name.entry] : [];
  return [name.symbol, ...(sentence ? [sentence] : []), ...entry];
}

describe('row 8: the states (spec §4; IC-2)', () => {
  it.each(SAMPLES)('sample %i opens with the parts written out for it', (n) => {
    expect(partsOf(draw(sample(n)))).toEqual(OPENING_PARTS[n]);
  });
  it.each(SAMPLES)('sample %i draws each part exactly when the reader sends it', (n) => {
    const page = pageOf(sample(n));
    expect(partsOf(draw(sample(n)))).toEqual(partsDue(page));
  });
  it.each(SAMPLES)('sample %i: each part holds the words the reader sends for it, in reading order', (n) => {
    const view = sample(n);
    const page = pageOf(view);
    const host = draw(view);
    const wordsIn = (el) => textNodesOf(el).map((t) => t.nodeValue);
    const part = (name) => host.querySelector(`[data-ip-part="${name}"]`);
    const drawn = partsOf(host);
    if (drawn.includes('head')) expect(wordsIn(part('head'))).toEqual([page.head.kind, page.head.subject, page.head.deskName]);
    if (drawn.includes('so-far')) {
      const s = page.soFar;
      expect(wordsIn(part('so-far'))).toEqual(s.waiting !== undefined ? [s.label, s.waiting]
        : [s.label, s.gainOrLoss.label, s.gainOrLoss.text, s.gainOrLoss.sub, s.against.label, s.against.text, s.against.sub]);
    }
    if (drawn.includes('held')) expect(wordsIn(part('held'))).toEqual([page.held.text]);
    if (drawn.includes('thesis')) {
      const t = page.thesis;
      const later = THESIS_PARTS.filter((k) => page.thesisParts[k] !== null);
      expect(wordsIn(part('thesis'))).toEqual([
        ...(t ? [t.label, ...quoted(t.text, thesisCapOf(t))] : []),
        ...later.flatMap((k) => [page.thesisParts[k].label, ...quoted(page.thesisParts[k].text)]),
      ]);
      expect([...part('thesis').querySelectorAll('[data-ip-thesis-part]')].map((el) => el.getAttribute('data-ip-thesis-part'))).toEqual(later);
    }
    if (drawn.includes('chart')) {
      // Shown (hidden from assistive technology): the key, the level's label, the three dates and the legend; then the
      // text form, which reads them out with each pin's fact.
      const c = page.chart;
      const key = [c.key.idea.label, c.key.idea.text, c.key.context.label, c.key.context.text, ...(c.key.asOf !== null ? [c.key.asOf] : [])];
      const dates = [c.labels.entry, c.labels.today, c.labels.review];
      const level = c.line ? [c.line.label] : [];
      // Under the legend, the link to the chosen pin's panel, in the pin's own words (IE-9).
      const link = page.pins.length ? [page.pins[openingPin(page.pins)].fact] : [];
      expect(wordsIn(part('chart'))).toEqual([...key, ...level, ...dates, ...page.pinsLegend.map((e) => e.text), ...link, ...key, ...dates, ...level, ...page.pins.map((p) => p.fact)]);
    }
    if (drawn.includes('legend')) expect(wordsIn(part('legend'))).toEqual(page.pinsLegend.map((e) => e.text));
    if (drawn.includes('names')) {
      const tiles = [...part('names').querySelectorAll('[data-ip-name]')];
      expect(tiles.map((el) => el.getAttribute('data-ip-name'))).toEqual(page.names.map((nm) => nm.symbol));
      tiles.forEach((tile, k) => expect(wordsIn(tile), page.names[k].symbol).toEqual(nameWords(page.names[k])));
    }
    if (drawn.includes('last-night')) expect(wordsIn(part('last-night'))).toEqual(nightWords(page.nightLabels.last, lastNight(page.nights)));
    if (drawn.includes('pin-panel')) expect(wordsIn(part('pin-panel'))).toEqual(panelWords(page, page.pins[openingPin(page.pins)]));
    if (drawn.includes('no-pins')) expect(wordsIn(part('no-pins'))).toEqual([page.noPins]);
    if (drawn.includes('foot')) expect(wordsIn(part('foot'))).toEqual([page.foot.text]);
  });
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).held))('sample %i: the second mark draws its form: a dashed ring, or with the idea shaken a whole ring round a solid centre', (n) => {
    const page = pageOf(sample(n));
    const circles = [...draw(sample(n)).querySelectorAll('[data-ip-part="held"] svg circle')];
    const shaken = page.held.form === 'shaken';
    expect(circles).toHaveLength(shaken ? 2 : 1);
    expect(styleOf(circles[0], 'stroke')).toBe(shaken ? IB.ink : IB.ink2);
    expect(styleOf(circles[0], 'stroke-dasharray')).toBe(shaken ? 'none' : '2.6 2.4');
    if (shaken) expect(styleOf(circles[1], 'fill')).toBe(IB.ink);
  });
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).foot))('sample %i: the foot\'s bar is cut into its sessions, those before its progress filled', (n) => {
    const { foot } = pageOf(sample(n));
    const pieces = [...draw(sample(n)).querySelector('[data-ip-part="foot"] [data-ip-bar]').children];
    expect(pieces).toHaveLength(foot.of);
    expect(pieces.map((p) => styleOf(p, 'background'))).toEqual(pieces.map((_, k) => ((k + 0.5) / foot.of < foot.progress ? IB.ink2 : IB.hair2)));
  });
  it('the shapes are checked where they differ: each form of the second mark, and a bar partly filled', () => {
    const pages = SAMPLES.map((n) => pageOf(sample(n)));
    expect(new Set(pages.filter((p) => p.held).map((p) => p.held.form))).toEqual(new Set(['none', 'shaken']));
    expect(pages.some((p) => p.foot && p.foot.progress > 0 && p.foot.progress < 1)).toBe(true);
  });
  it('the words are checked where they differ: a held name\'s distance, a sold name, an exit call, the thesis\'s later parts', () => {
    const pages = SAMPLES.map((n) => pageOf(sample(n)));
    expect(pages.some((p) => p.names && p.names.some((nm) => nm.state === 'held' && nm.distance))).toBe(true);
    expect(pages.some((p) => p.names && p.names.some((nm) => nm.state !== 'held' && nm.text))).toBe(true);
    expect(pages.some((p) => partsDue(p).includes('last-night') && lastNight(p.nights).kind === 'call' && lastNight(p.nights).call.kind !== 'Hold')).toBe(true);
    expect(pages.some((p) => THESIS_PARTS.filter((k) => p.thesisParts[k] !== null).length > 1)).toBe(true);
  });
  it.each(['failed', 'unchecked'])('a newest night of the %s kind is drawn under "Last night", with its date beside the heading, as the view\'s line, not quoted (Amendment C, ID-7)', (kind) => {
    const view = planted(1, (v) => {
      const last = v.nights[v.nights.length - 1];
      v.nights[v.nights.length - 1] = { i: last.i, label: last.label, kind, text: `The ${kind} night's line.` };
    });
    expect(readIdeaView(view).problems).toEqual([]);
    const page = pageOf(view);
    const newest = lastNight(page.nights);
    expect(newest.label).toBe('17 Nov');
    const part = draw(view).querySelector('[data-ip-part="last-night"]');
    expect(textNodesOf(part).map((t) => t.nodeValue)).toEqual([page.nightLabels.last, newest.label, `The ${kind} night's line.`]);
    // The date beside the heading, on its row; the line under them.
    const heading = part.querySelector('h3');
    expect(heading.textContent).toBe(page.nightLabels.last);
    expect(heading.nextElementSibling.textContent).toBe(newest.label);
    expect(heading.nextElementSibling.hasAttribute('data-ip-night-date')).toBe(true);
    expect(styleOf(heading.parentElement, 'display')).toBe('flex');
    expect(heading.parentElement.closest(HOLDS_TEXT)).toBeNull();
    expect(heading.parentElement.nextElementSibling.textContent).toBe(`The ${kind} night's line.`);
    expect(part.querySelector('figure')).toBeNull();
  });
  it('a night that is a call keeps its date in its caption alone, and the pin panel draws a night that is not a call with no date (Amendment C, ID-7)', () => {
    const host = draw(sample(1));
    expect(host.querySelector('[data-ip-part="last-night"] [data-ip-night="call"]')).not.toBeNull();
    expect(host.querySelectorAll('[data-ip-night-date]')).toHaveLength(0);
    // Sample 11's three nights: the panel draws its no-call and failed nights as the view's line alone.
    const view = sample(11);
    const page = pageOf(view);
    const eleven = draw(view);
    const kinds = [];
    page.pins.forEach((pin, k) => {
      press(pinButtons(eleven)[k]);
      const night = nightOf(pin, page.nights);
      if (!night || night.kind === 'call') return;
      kinds.push(night.kind);
      expect(panelOf(eleven).querySelectorAll('[data-ip-night-date]')).toHaveLength(0);
      expect(textNodesOf(panelOf(eleven).querySelector('[data-ip-night]')).map((t) => t.nodeValue)).toEqual([night.text]);
    });
    expect(kinds.length).toBeGreaterThan(0);
  });
  it('an exit that was not carried out is drawn under "Last night", after its quote', () => {
    const view = planted(8, (v) => { const c = v.nights[v.nights.length - 1].call; c.notCarriedOut = 'The exit was not carried out at the close.'; });
    expect(readIdeaView(view).problems).toEqual([]);
    const page = pageOf(view);
    const words = textNodesOf(draw(view).querySelector('[data-ip-part="last-night"]')).map((t) => t.nodeValue);
    expect(words).toEqual(nightWords(page.nightLabels.last, lastNight(page.nights)));
    expect(words[words.length - 1]).toBe('The exit was not carried out at the close.');
  });
  it.each([6, 7])('sample %i, before the first close, with nights wrongly sent: no "Last night", no panel and no side column', (n) => {
    const view = planted(n, (v) => { const one = sample(1); v.nights = one.nights; v.nightLabels = one.nightLabels; });
    expect(pageOf(view).nights).not.toBeNull();
    const host = draw(view);
    expect(partsOf(host)).toEqual(['head', 'thesis', 'names']);
    expect(host.querySelector('.ip-side')).toBeNull();
  });
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).names))('sample %i: the names are a list of tiles; a name that has left is drawn strong, as the design\'s sold tile', (n) => {
    const page = pageOf(sample(n));
    const box = draw(sample(n)).querySelector('[data-ip-part="names"]');
    expect(box.getAttribute('role')).toBe('list');
    const tiles = [...box.children];
    expect(tiles.map((el) => el.getAttribute('role'))).toEqual(page.names.map(() => 'listitem'));
    tiles.forEach((tile, k) => {
      const nm = page.names[k];
      if (!['sold_line', 'delisted', 'sold'].includes(nm.state) || !nm.text) return;
      const words = [...tile.querySelectorAll('span')].find((s) => s.textContent === nm.text);
      expect([styleOf(words, 'color'), styleOf(words, 'font-weight')]).toEqual([IB.ink, '600']);
    });
  });
  it.each(SAMPLES.filter((n) => { const p = pageOf(sample(n)); return p.soFar && p.soFar.gainOrLoss; }))('sample %i: each figure of the first mark sits under its own label, the two side by side where the cell has room', (n) => {
    const s = pageOf(sample(n)).soFar;
    const cell = draw(sample(n)).querySelector('[data-ip-part="so-far"]');
    expect(cell.className).toBe('ip-so-far');
    const boxes = [...cell.querySelectorAll('[data-ip-figure-box]')];
    expect(boxes[0].parentElement.className).toBe('ip-figures');
    expect(boxes.map((b) => b.className)).toEqual(['ip-figure', 'ip-figure']);
    expect(boxes.map((b) => textNodesOf(b).map((t) => t.nodeValue))).toEqual([[s.gainOrLoss.label, s.gainOrLoss.text, s.gainOrLoss.sub], [s.against.label, s.against.text, s.against.sub]]);
    expect(boxes.map((b) => styleOf(b.firstElementChild, 'white-space'))).toEqual(['nowrap', 'normal']);
  });
  it('the figures\' rules, which the harness measures: two rows shared by both figures, two columns each as wide as its figure, and one column in a cell under the point (and a changed rule is seen)', () => {
    const AT = '@' + 'container';
    const rules = [
      '.ip-so-far { container-type: inline-size; container-name: ip-so-far; }',
      '.ip-figures { display: grid; grid-template-columns: auto auto; grid-template-rows: auto auto; justify-content: start; column-gap: var(--ip-fig-gap); row-gap: 1px; }',
      '.ip-figure { display: grid; grid-row: span 2; grid-template-rows: subgrid; row-gap: 1px; align-items: start; min-width: 0; }',
      `${AT} ip-so-far (max-width: ${FIGURES_STACK_BELOW_PX - 0.02}px) {\n  .ip-figures { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; row-gap: var(--ip-fig-gap); }\n}`,
    ];
    const missing = (css) => rules.filter((r) => !css.includes(r));
    expect(FIGURES_STACK_BELOW_PX).toBe(128);
    expect(missing(IP_CSS)).toEqual([]);
    for (const [was, now] of [['grid-template-columns: auto auto;', 'grid-template-columns: repeat(2, minmax(0, 1fr));'],
      ['grid-template-columns: minmax(0, 1fr); grid-template-rows: none;', 'grid-template-rows: none;'], ['grid-template-rows: subgrid;', '']]) {
      expect(missing(IP_CSS.replace(was, now)), was).toHaveLength(1);
    }
  });
  it.each(SAMPLES)('sample %i: the design\'s sizes where the page sets them: the quotes, and the pins\' marks on the chart, in the legend, on a name and in the panel', (n) => {
    const host = draw(sample(n));
    const quoteSize = (figure) => styleOf(figure.querySelector('blockquote'), 'font-size');
    const thesis = host.querySelector('[data-ip-part="thesis"]');
    expect([...(thesis ? thesis.querySelectorAll('figure') : [])].map(quoteSize).filter((s) => s !== '13.5px')).toEqual([]);
    expect([...host.querySelectorAll('[data-ip-night] figure')].map(quoteSize).filter((s) => s !== '15px')).toEqual([]);
    const widths = (sel) => [...host.querySelectorAll(sel)].map((m) => styleOf(m, 'width'));
    const chosen = pinButtons(host).map((b) => b.getAttribute('aria-pressed') === 'true');
    expect(widths('[data-ip-mark-for] [data-ip-pin-mark]')).toEqual(chosen.map((c) => (c ? '24px' : '22px')));
    expect(widths('[data-ip-part="legend"] [data-ip-pin-mark]').filter((w) => w !== '11px')).toEqual([]);
    expect(widths('[data-ip-name] [data-ip-pin-mark]').filter((w) => w !== '11px')).toEqual([]);
    expect(widths('[data-ip-part="pin-panel"] [data-ip-pin-mark]').filter((w) => w !== '22px')).toEqual([]);
  });
  it('the sizes are checked where they are drawn: a thesis with later parts, a night in the panel and under "Last night", marks in all four places', () => {
    const drawn = SAMPLES.map((n) => draw(sample(n)));
    const count = (sel) => drawn.reduce((t, host) => t + host.querySelectorAll(sel).length, 0);
    for (const sel of ['[data-ip-thesis-part] figure', '[data-ip-part="pin-panel"] [data-ip-night] figure', '[data-ip-part="last-night"] [data-ip-night] figure',
      '[data-ip-mark-for] [data-ip-pin-mark]', '[data-ip-part="legend"] [data-ip-pin-mark]', '[data-ip-name] [data-ip-pin-mark]', '[data-ip-part="pin-panel"] [data-ip-pin-mark]']) {
      expect(count(sel), sel).toBeGreaterThan(0);
    }
  });
  it('each measure the page\'s stylesheet sets is read, and each one read is set; the held mark is 16 px, 14 on a narrow page (and a measure never read is seen)', () => {
    const setIn = (src) => [...src.matchAll(/(--ip-[a-z-]+)\s*:/g)].map((m) => m[1]);
    const readIn = (src) => [...src.matchAll(/var\((--ip-[a-z-]+)\)/g)].map((m) => m[1]);
    const sources = PAGE_FILES.map(sourceOf).join('\n');
    const read = new Set([...readIn(IP_CSS), ...readIn(sources)]);
    const set = new Set([...setIn(IP_CSS), ...[...sources.matchAll(/'(--ip-[a-z-]+)':/g)].map((m) => m[1])]);
    expect([...set].filter((p) => !read.has(p))).toEqual([]);
    expect([...read].filter((p) => !set.has(p))).toEqual([]);
    expect(setIn(`${IP_CSS}\n.ip-page { --ip-unread: 1px; }`).filter((p) => !read.has(p))).toEqual(['--ip-unread']);
    expect(IP_CSS).toMatch(/\.ip-page \{[^}]*--ip-held: 16px;/);
    expect(IP_CSS).toMatch(/\(max-width: [\d.]+px\) \{\s*\.ip-page \{[^}]*--ip-held: 14px;/);
  });
  it.each(SAMPLES)('sample %i: the page\'s headings are the subject, the thesis\'s label and "Last night", and nothing else, each in a block (Amendment C, ID-16)', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    const headings = [...host.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')].map((h) => [h.tagName, h.textContent]);
    expect(headings).toEqual([
      ...(page.head ? [['H2', page.head.subject]] : []),
      ...(page.thesis ? [['H3', page.thesis.label]] : []),
      ...(partsOf(host).includes('last-night') ? [['H3', page.nightLabels.last]] : []),
    ]);
    // "Last night" is a heading in its own part, and the panel's label for a call's night is not.
    if (partsOf(host).includes('last-night')) expect(host.querySelector('[data-ip-part="last-night"] h3').textContent).toBe(page.nightLabels.last);
    if (panelOf(host)) expect(panelOf(host).querySelectorAll('h1, h2, h3, h4, h5, h6')).toHaveLength(0);
    // A heading's parent holds blocks: none sits inside text, a caption or a control.
    for (const h of host.querySelectorAll('h1, h2, h3, h4, h5, h6')) expect(h.parentElement.closest(HOLDS_TEXT), h.textContent).toBeNull();
  });
  it('the headings are checked where they differ: "Last night" is drawn on at least one sample, and the panel holds a call\'s night', () => {
    expect(SAMPLES.filter((n) => partsOf(draw(sample(n))).includes('last-night')).length).toBeGreaterThan(0);
    expect(PIN_SAMPLES.some((n) => { const p = pageOf(sample(n)); const x = nightOf(p.pins[openingPin(p.pins)], p.nights); return x && x.kind === 'call'; })).toBe(true);
  });
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).chart && ['holding', 'selling'].includes(pageOf(sample(n)).state)))('sample %i: the chart keeps the model\'s box, its height from the box\'s proportions alone (IC-7)', (n) => {
    const plot = draw(sample(n)).querySelector('[data-ip-plot]');
    // One drawing has the box as its viewBox, the lines'; the points' and the chosen pin's span have none, so are px.
    const boxed = [...plot.querySelectorAll('svg')].filter((s) => s.hasAttribute('viewBox'));
    expect(boxed).toHaveLength(1);
    expect(boxed[0].getAttribute('viewBox')).toBe(`0 0 ${CHART_BOX.width} ${CHART_BOX.height}`);
    expect(['aspect-ratio', 'height', 'min-height', 'max-height'].map((p) => styleOf(plot, p))).toEqual([`${CHART_BOX.width} / ${CHART_BOX.height}`, null, null, null]);
  });
  it('the today date: under the last close, on the dates\' own row early in the sessions and on a line of its own later on', () => {
    const late = planted(1, (v) => { v.chart.sessions = 12; v.foot.of = 12; v.foot.progress = 11 / 12; });
    expect(readIdeaView(late).problems).toEqual([]);
    const datesOf = (view) => draw(view).querySelector('[data-ip-dates]');
    const early = datesOf(sample(1));
    const todayAt = (view) => (chartGeometry(pageOf(view).chart).todayX / CHART_BOX.width) * 100;
    expect(todayAt(sample(1))).toBeLessThan(50);
    expect(todayAt(late)).toBeGreaterThan(50);
    // Where the close is, as a share of the row: the label's own left or right reads it.
    const today = (row) => row.querySelector('[data-ip-today]');
    expect([styleOf(early, 'padding-bottom'), styleOf(today(early), 'top'), styleOf(today(early), '--ip-today')])
      .toEqual(['0px', '0px', `${todayAt(sample(1)).toFixed(2)}%`]);
    const row = datesOf(late);
    expect([styleOf(row, 'padding-bottom'), styleOf(today(row), 'top'), styleOf(today(row), '--ip-today')])
      .toEqual(['1.3em', '1.3em', `${todayAt(late).toFixed(2)}%`]);
    // jsdom keeps no min(), max() or calc(), so each place across the row is read as the chart module writes it: early,
    // starting a little before the close and held off both ends; late, ending a little past the close. The harness
    // measures where it lands, and that it never meets another date.
    const places = [
      "{ top: '1.3em', right: 'max(0px, calc(100% - var(--ip-today) - 1.6em))' }",
      "{ top: 0, left: 'min(calc(100% - 15em), max(4em, calc(var(--ip-today) - 1.6em)))' }",
    ];
    const written = (src) => places.filter((p) => !src.includes(p));
    expect(written(sourceOf('IdeaPageChart.jsx'))).toEqual([]);
    expect(written(sourceOf('IdeaPageChart.jsx').replace("right: 'max(0px, calc(100% - var(--ip-today) - 1.6em))'", 'right: 0'))).toHaveLength(1);
  });
  it.each([6, 7])('sample %i draws the head, the thesis and the names, and no marks, chart, nights or foot', (n) => {
    const host = draw(sample(n));
    expect(partsOf(host)).toEqual(['head', 'thesis', 'names']);
  });
  it('sample 7, bought today: each name\'s entry beside the ledger\'s "Entry"', () => {
    const view = sample(7);
    const host = draw(view);
    const bought = view.names.filter((n) => n.state === 'bought_today' && n.entry !== null);
    expect(bought).toHaveLength(2);
    for (const name of bought) {
      const tile = host.querySelector(`[data-ip-name="${name.symbol}"]`);
      const head = textNodesOf(tile).find((t) => t.nodeValue === ENTRY_HEAD);
      expect(head.parentElement.nextElementSibling.textContent).toBe(name.entry);
    }
  });
  it('sample 8, selling: the selling line sits right under the head, the book\'s word and then the rest', () => {
    const view = sample(8);
    const host = draw(view);
    const line = host.querySelector('[data-ip-part="selling"]');
    expect(host.querySelector('[data-ip-part="head"]').nextElementSibling).toBe(line);
    expect([...line.children].map((el) => el.textContent)).toEqual([view.selling.word, view.selling.rest]);
    expect(textNodesOf(line).map((t) => t.nodeValue)).toEqual([view.selling.word, view.selling.rest]);
  });
  it.each(SAMPLES)('sample %i draws a selling line only if its idea is selling', (n) => {
    expect(partsOf(draw(sample(n))).includes('selling')).toBe(pageOf(sample(n)).state === 'selling');
  });
  it.each(SAMPLES.filter((n) => ['holding', 'selling'].includes(pageOf(sample(n)).state)))('sample %i, running: the parts in the design\'s order', (n) => {
    const order = ['head', 'selling', 'marks', 'so-far', 'held', 'thesis', 'chart', 'legend', 'names', 'last-night', 'pin-panel', 'no-pins', 'foot'];
    const drawn = partsOf(draw(sample(n)));
    expect(drawn).toEqual(order.filter((p) => drawn.includes(p)));
    expect(drawn).toEqual(expect.arrayContaining(['head', 'chart', 'names', 'foot']));
  });
});

// ── AMENDMENT C: THE PAGE'S CHANGES ─────────────────────────────────────────────────────────────────────────────────

/** One width's measures, as the stylesheet sets them on the page: the phone's, with the narrow or wide page's over them. */
const measuresOf = (body) => Object.fromEntries([...body.matchAll(/(--ip-[a-z-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
function measuresAt(width) {
  const page = rulesOf(IP_CSS).filter((r) => r.selector === '.ip-page');
  const base = page.filter((r) => r.at === '');
  const narrow = page.filter((r) => r.at.endsWith(`(max-width: ${NARROW_BELOW_PX - 0.02}px)`));
  const wide = page.filter((r) => r.at.endsWith(`(min-width: ${WIDE_FROM_PX}px)`));
  expect([base.length, narrow.length, wide.length]).toEqual([1, 1, 1]);
  const over = width === 'narrow' ? narrow[0] : width === 'wide' ? wide[0] : null;
  return { ...measuresOf(base[0].body), ...(over ? measuresOf(over.body) : {}) };
}
/** The wide page's rules, by selector. */
const wideRule = (selector) => {
  const found = rulesOf(IP_CSS).filter((r) => r.at.endsWith(`(min-width: ${WIDE_FROM_PX}px)`) && r.selector === selector);
  return found.length === 1 ? found[0].body : `${found.length} rules`;
};

describe('Amendment C: the page\'s changes (ID-4, ID-7, ID-9, ID-11, ID-15 to ID-17, ID-19, ID-23, ID-24)', () => {
  it('ID-4: sample 10\'s pins stand where the spread puts them, off the model\'s own places, and the guide drops from the chosen pin\'s spread place', () => {
    const page = pageOf(sample(10));
    const spread = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    const moved = page.pins.map((_, k) => k).filter((k) => spread[k].x !== model[k].x);
    expect(moved).toEqual([0, 1, 2]);
    const host = draw(sample(10));
    for (const k of moved) expect(pinButtons(host)[k].style.left, `pin ${k}`).not.toBe(`${acrossOf(model[k].x)}%`);
    // Choosing each pin: one guide, from that pin's own spread place to the model's own x for it, the middle of its span
    // (Amendment D, IE-6); the pressed pin and the order are the list's.
    page.pins.forEach((_, k) => {
      press(pinButtons(host)[k]);
      const guides = [...host.querySelectorAll('[data-ip-plot] [data-ip-guide]')];
      expect(guides).toHaveLength(1);
      expect([guides[0].getAttribute('x1'), guides[0].getAttribute('y1')], `pin ${k}`).toEqual([`${acrossOf(spread[k].x)}%`, `${downOf(spread[k].y)}%`]);
      expect([guides[0].getAttribute('x2'), guides[0].getAttribute('y2')], `pin ${k}`).toEqual([`${acrossOf(model[k].x)}%`, '100%']);
      expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed') === 'true')).toEqual(page.pins.map((_, j) => j === k));
      expect(pinButtons(host).map((b) => b.getAttribute('data-ip-pin'))).toEqual(page.pins.map((_, j) => String(j)));
    });
  });
  it('ID-4: with no pin, no guide (samples 2 and 8)', () => {
    for (const n of [2, 8]) {
      expect(pageOf(sample(n)).pins).toEqual([]);
      expect(draw(sample(n)).querySelectorAll('[data-ip-guide]')).toHaveLength(0);
    }
  });
  // Amendment C's addendum (ID-29): a view whose newest night is not its chart's last point's fails C-20. The reader drops
  // its nights and their labels, and the page draws the rest: the chart, the pins and their panel, with no night.
  it.each([
    ['sample 1, its newest night a session early', 1, (v) => {
      const last = v.chart.points[v.chart.points.length - 1].i;
      v.nights.splice(v.nights.length - 2, 1);
      v.nights[v.nights.length - 1].i = last - 1;
    }],
    ['sample 10, its newest night a session late', 10, (v) => { v.nights[v.nights.length - 1].i += 1; }],
  ])('ID-29: a view that fails C-20 draws its chart and its pins, and no "Last night" (%s)', (_why, n, plant) => {
    const view = planted(n, plant);
    expect(readIdeaView(view).problems).toEqual([{ path: 'nights', rule: 'C-20' }]);
    const whole = partsOf(draw(sample(n)));
    expect(whole).toContain('last-night');
    const host = draw(view);
    expect(partsOf(host)).toEqual(expect.arrayContaining(['chart', 'pin-panel']));
    expect(partsOf(host)).toEqual(whole.filter((p) => p !== 'last-night'));
    expect(pinButtons(host)).toHaveLength(sample(n).pins.length);
    expect(panelOf(host).querySelectorAll('[data-ip-night]')).toHaveLength(0);
    // Drawn over the whole sample in one place, as the next night's view would be: no night of the earlier view stays.
    const again = document.createElement('div');
    document.body.appendChild(again);
    const root = createRoot(again);
    roots.push(root);
    act(() => root.render(<IdeaPage view={sample(n)} />));
    expect(partsOf(again)).toEqual(whole);
    act(() => root.render(<IdeaPage view={view} />));
    expect(partsOf(again)).toEqual(whole.filter((p) => p !== 'last-night'));
    expect(again.querySelectorAll('[data-ip-night]')).toHaveLength(0);
  });
  it('ID-19: the guide is a hairline from the measure\'s gap under the chosen pin down to the plot\'s foot, drawn under the lines and the points', () => {
    // Amendment D (IE-6): a line of the span's drawing, which has no box of its own, so its width and its gap are px. The
    // gap is the dash pattern's first space: a dash of nothing, the gap, then the rest of the line.
    expect(sourceOf('IdeaPageChart.jsx')).toContain("strokeDasharray: '0 var(--ip-guide-gap) 100000'");
    const host = draw(sample(1));
    const guide = host.querySelector('[data-ip-guide]');
    expect(guide.tagName.toLowerCase()).toBe('line');
    expect([styleOf(guide, 'stroke'), styleOf(guide, 'stroke-width'), styleOf(guide, 'stroke-dasharray'), styleOf(guide, 'opacity')])
      .toEqual([IB.teal, '1', '0 var(--ip-guide-gap) 100000', '0.55']);
    expect(guide.getAttribute('y2')).toBe('100%');
    const layer = guide.parentElement;
    expect([layer.tagName.toLowerCase(), layer.hasAttribute('viewBox')]).toEqual(['svg', false]);
    expect(host.querySelector('[data-ip-plot]').firstElementChild).toBe(layer);
    expect([...host.querySelector('[data-ip-plot]').children].slice(1, 3).map((el) => el.tagName.toLowerCase())).toEqual(['svg', 'svg']);
  });
  it('ID-19: each point\'s size and the guide\'s gap are the design\'s px at every width, set as the page\'s measures and read by one rule for each kind of point', () => {
    const DESIGN = { '--ip-dot-r': '3px', '--ip-context-dot-r': '2.4px', '--ip-ring-r': '3px', '--ip-end-r': '3.4px', '--ip-guide-gap': '14px' };
    const HOLLOW = { narrow: '1.5px', phone: '2px', wide: '2.4px' };
    for (const w of ['narrow', 'phone', 'wide']) {
      const m = measuresAt(w);
      for (const [name, value] of Object.entries(DESIGN)) expect(m[name], `${w} ${name}`).toBe(value);
      expect(m['--ip-hollow-r'], w).toBe(HOLLOW[w]);
    }
    expect(rulesOf(IP_CSS).filter((r) => /(^|[\s;])r\s*:/.test(r.body)).map((r) => [r.at, r.selector, r.body])).toEqual([
      ['', '.ip-page [data-ip-dot="idea"]', 'r: var(--ip-dot-r);'],
      ['', '.ip-page [data-ip-dot="context"]', 'r: var(--ip-context-dot-r);'],
      ['', '.ip-page [data-ip-context-end]', 'r: var(--ip-ring-r);'],
      ['', '.ip-page [data-ip-end]', 'r: var(--ip-end-r);'],
      ['', '.ip-page [data-ip-hollow]', 'r: var(--ip-hollow-r);'],
    ]);
    // Each point keeps the phone's size in its own r, in the points' drawing, which has no box of its own (so px); a point
    // that isn't final keeps the narrowest page's, so where a rule's r is not read its rings still never touch (ID-9).
    const phone = measuresAt('phone');
    const own = (name) => (name === '--ip-hollow-r' ? measuresAt('narrow') : phone)[name].replace(/px$/, '');
    const seen = new Set();
    for (const view of [sample(1), loneLast(), sample(9)]) {
      const host = draw(view);
      expect(host.querySelector('[data-ip-points]').hasAttribute('viewBox')).toBe(false);
      for (const [sel, name] of [['[data-ip-dot="idea"]', '--ip-dot-r'], ['[data-ip-dot="context"]', '--ip-context-dot-r'], ['[data-ip-context-end]', '--ip-ring-r'],
        ['[data-ip-end]', '--ip-end-r'], ['[data-ip-hollow]', '--ip-hollow-r']]) {
        for (const c of host.querySelectorAll(`[data-ip-points] ${sel}`)) { seen.add(sel); expect(c.getAttribute('r'), sel).toBe(own(name)); }
      }
      expect(host.querySelectorAll('[data-ip-plot] circle')).toHaveLength(host.querySelectorAll('[data-ip-points] circle').length);
    }
    expect(seen.size).toBe(5);
  });
  it('ID-9: the ring for a point that isn\'t final is smaller than the comparison\'s end ring at every width, and a run of them one session apart never touch at the narrowest page of each width, in sample 9\'s 60 sessions', () => {
    // The chart's width at each width's narrowest page: the design's 320 phone's content (292 px), the phone's first
    // page (340 px), and the wide page's first (900 px), whose chart column takes 1.75 of 2.75 shares after the 28 px gap.
    const widths = { narrow: 292, phone: NARROW_BELOW_PX, wide: ((WIDE_FROM_PX - 28) * 1.75) / 2.75 };
    const { sessions } = pageOf(sample(9)).chart;
    expect(sessions).toBe(60);
    const plotShare = (CHART_BOX.width - CHART_BOX.padLeft - CHART_BOX.padRight) / CHART_BOX.width;
    // The ring's size in its own r, where a browser reads no rule for it.
    const own = Number(draw(sample(9)).querySelector('[data-ip-hollow]').getAttribute('r'));
    for (const [w, chartPx] of Object.entries(widths)) {
      const m = measuresAt(w);
      // Each ring's reach: its radius and half its stroke (1 px for this ring, 1.6 for the comparison's).
      const hollow = parseFloat(m['--ip-hollow-r']) + 0.5;
      const ring = parseFloat(m['--ip-ring-r']) + 0.8;
      expect(hollow, w).toBeLessThan(ring);
      expect(2 * hollow, w).toBeLessThan((chartPx * plotShare) / sessions);
      expect(2 * (own + 0.5), `${w}, its own r`).toBeLessThan((chartPx * plotShare) / sessions);
    }
    // The strokes those reaches read, as the points' module writes them.
    const src = sourceOf('IdeaPageChart.jsx');
    expect(src).toContain("style={{ fill: IB.bg, stroke: IB.ink2, strokeWidth: 1, strokeDasharray: '1 1' }}");
    expect(src).toContain("style={{ fill: IB.bg, stroke: IB.ink2, strokeWidth: 1.6 }}");
  });
  it('ID-11: on a wide page the four groups are one grid\'s items: the head and marks first, the thesis beside them and the chart\'s group, the chart under the marks, the side under the thesis', () => {
    expect(wideRule('.ip-page')).toMatch(/display: grid; grid-template-columns: minmax\(0, 1\.75fr\) minmax\(0, 1fr\); grid-template-rows: auto auto 1fr;\s*column-gap: 28px; row-gap: 0; align-items: start;/);
    expect(['.ip-row', '.ip-lead', '.ip-thesis-col', '.ip-run', '.ip-side'].map(wideRule)).toEqual([
      'display: contents;',
      'grid-column: 1; grid-row: 1; margin-bottom: var(--ip-gap);',
      'grid-column: 2; grid-row: 1 / span 2; margin-bottom: var(--ip-gap);',
      'grid-column: 1; grid-row: 2 / span 2;',
      'grid-column: 2; grid-row: 3; padding-top: 28px;',
    ]);
    // Only on a wide page: elsewhere the groups stay columns, and the one grid row set outside is the figures' own.
    expect(rulesOf(IP_CSS).filter((r) => !r.at.endsWith(`(min-width: ${WIDE_FROM_PX}px)`) && /grid-(row|column)\s*:|display:\s*contents/.test(r.body)).map((r) => r.selector)).toEqual(['.ip-figure']);
    // The groups, in the reading order, in two rows of the page: the lead, the thesis when drawn, the chart's group, the
    // side when the idea runs.
    for (const n of SAMPLES) {
      const page = pageOf(sample(n));
      const host = draw(sample(n));
      const rows = [...host.querySelector('.ip-page').children];
      expect(rows.map((r) => r.className), `sample ${n}`).toEqual(['ip-row', 'ip-row']);
      const thesis = partsOf(host).includes('thesis');
      const running = ['holding', 'selling'].includes(page.state);
      expect(rows.flatMap((r) => [...r.children].map((g) => g.className)), `sample ${n}`).toEqual([
        'ip-col ip-lead', ...(thesis ? ['ip-col ip-thesis-col'] : []), 'ip-col ip-run', ...(running ? ['ip-col ip-side'] : [])]);
      if (thesis) expect(host.querySelector('.ip-thesis-col [data-ip-part="thesis"]')).not.toBeNull();
      if (partsOf(host).includes('chart')) expect(host.querySelector('.ip-run [data-ip-part="chart"]')).not.toBeNull();
    }
  });
  it('ID-15: the forced palette\'s rule: every ring\'s shadow dropped, the chosen pin\'s ring an outline, the chart\'s strokes and dots in the system\'s text colour on its ground, and the guide too', () => {
    expect(rulesOf(IP_CSS).filter((r) => r.at === FORCED_AT).map((r) => [r.selector, r.body])).toEqual([
      ['.ip-page [data-ip-ring]', 'box-shadow: none !important;'],
      ['.ip-page .ip-pin[aria-pressed="true"] [data-ip-ring]', 'outline: 2px solid Highlight; outline-offset: 2.5px;'],
      ['.ip-page [data-ip-part="chart"] svg line, .ip-page [data-ip-part="chart"] svg path, .ip-page [data-ip-part="chart"] svg [data-ip-fill="ground"], .ip-page [data-ip-held-ring]', 'stroke: CanvasText !important;'],
      ['.ip-page [data-ip-part="chart"] svg [data-ip-fill="ink"], .ip-page [data-ip-held-mark] [data-ip-fill="ink"]', 'fill: CanvasText !important;'],
      ['.ip-page [data-ip-part="chart"] svg [data-ip-fill="ground"]', 'fill: Canvas !important;'],
      ['.ip-page [data-ip-guide]', 'opacity: 1 !important;'],
      ['.ip-page [data-ip-part="chart"] svg [data-ip-span]', 'stroke: Highlight !important;'],
      ['.ip-page [data-ip-bar] [data-ip-piece]', 'forced-color-adjust: none;'],
      ['.ip-page [data-ip-bar] [data-ip-piece="filled"]', 'background: CanvasText !important;'],
      ['.ip-page [data-ip-bar] [data-ip-piece="empty"]', 'background: Canvas !important; border: 1px solid CanvasText; margin: -1px;'],
    ]);
    // The chosen pin's span and guide are lines of the chart's drawings, so the strokes' rule reaches them (IE-6). The span
    // has a rule of its own as well, in the chosen item's colour, as its ring (Amendment E, IF-6): it stands after the
    // strokes' rule and outranks it, so it is the one a browser draws.
    const chosen = draw(sample(10));
    for (const sel of ['[data-ip-guide]', '[data-ip-span]']) expect(chosen.querySelector(sel).matches('.ip-page [data-ip-part="chart"] svg line'), sel).toBe(true);
    expect(forcedOn(chosen.querySelector('[data-ip-span]'))).toEqual(['stroke: CanvasText !important;', 'stroke: Highlight !important;']);
    expect(forcedOn(chosen.querySelector('[data-ip-guide]'))).toEqual(['stroke: CanvasText !important;', 'opacity: 1 !important;']);
    const outranks = (a, b) => { const k = a.findIndex((x, i) => x !== b[i]); return k >= 0 && a[k] > b[k]; };
    expect(outranks(specificityOf('.ip-page [data-ip-part="chart"] svg [data-ip-span]'), specificityOf('.ip-page [data-ip-part="chart"] svg line'))).toBe(true);
    // The control on the reading: the span's own selector, cut to its attribute, would not outrank the strokes' rule.
    expect(outranks(specificityOf('.ip-page [data-ip-span]'), specificityOf('.ip-page [data-ip-part="chart"] svg line'))).toBe(false);
    // What it reaches: each pin's ringed shape on the chart, the chosen one's among them, and no flat mark.
    const host = draw(sample(10));
    expect(host.querySelectorAll('[data-ip-plot] [data-ip-ring]')).toHaveLength(pageOf(sample(10)).pins.length);
    expect(host.querySelectorAll('.ip-pin[aria-pressed="true"] [data-ip-ring]')).toHaveLength(1);
    for (const el of host.querySelectorAll('[data-ip-ring]')) expect(styleOf(el, 'box-shadow'), 'the ring is drawn on this shape').not.toBeNull();
    expect(host.querySelectorAll('[data-ip-part="legend"] [data-ip-ring], [data-ip-part="pin-panel"] [data-ip-ring], [data-ip-name] [data-ip-ring]')).toHaveLength(0);
    // Every point is ink or ground: a dot filled and unstroked, or a ring on the page's ground.
    for (const view of [sample(1), loneLast(), sample(9)]) {
      for (const c of draw(view).querySelectorAll('[data-ip-points] circle')) {
        const fill = c.getAttribute('data-ip-fill');
        if (fill === 'ink') expect([[IB.ink, IB.ink2].includes(styleOf(c, 'fill')), styleOf(c, 'stroke')]).toEqual([true, null]);
        else {
          expect(fill).toBe('ground');
          expect([styleOf(c, 'fill'), styleOf(c, 'stroke')]).toEqual([IB.bg, IB.ink2]);
        }
      }
    }
  });
  it.each(PIN_SAMPLES)('ID-17: sample %i: each pin\'s button is described by its kind\'s legend entry, which holds the legend\'s words for that kind', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    pinButtons(host).forEach((b, k) => {
      const id = b.getAttribute('aria-describedby');
      expect(id, `pin ${k}`).toMatch(/^_r_[0-9a-z]+_-/);
      const entry = document.getElementById(id);
      expect(entry, `pin ${k}`).not.toBeNull();
      expect(entry.parentElement.getAttribute('data-ip-part')).toBe('legend');
      expect(entry.textContent).toBe(page.pinsLegend.find((e) => e.kind === page.pins[k].kind).text);
    });
    // The ids are each drawing's own: two drawings of one sample share none, and none repeats in one.
    const ids = (h) => [...h.querySelectorAll('[id]')].map((el) => el.id);
    const again = ids(draw(sample(n)));
    expect(ids(host).filter((id) => again.includes(id))).toEqual([]);
    expect(new Set(ids(host)).size).toBe(ids(host).length);
    // Each legend entry's, and the pin panel's, which the link under the legend names (Amendment D, IE-9).
    expect([...host.querySelectorAll('[id]')].map((el) => (el === panelOf(host) ? 'panel' : el.parentElement.getAttribute('data-ip-part'))))
      .toEqual([...page.pinsLegend.map(() => 'legend'), 'panel']);
  });
  it('ID-23: sample 1\'s quotes are signed as the book signs them, each caption one text: its night\'s and its thesis\'s; a thesis that names neither who wrote it nor when has none', () => {
    const host = draw(sample(1));
    const captions = (sel) => [...host.querySelectorAll(`${sel} figcaption`)].map((c) => [c.textContent, textNodesOf(c).length]);
    expect(captions('[data-ip-part="last-night"]')).toEqual([['Pellow’s desk · after the close, 17 Nov', 1]]);
    expect(captions('[data-ip-part="pin-panel"]')).toEqual([['Pellow’s desk · after the close, 10 Nov', 1]]);
    expect(captions('[data-ip-part="thesis"]')).toEqual([['Pellow’s desk · 30 Oct', 1]]);
    const dateOnly = draw(planted(1, (v) => { v.thesis.byline = null; }));
    expect([...dateOnly.querySelectorAll('[data-ip-part="thesis"] figcaption')].map((c) => c.textContent)).toEqual(['30 Oct']);
    const bylineOnly = draw(planted(1, (v) => { v.thesis.date = null; }));
    expect([...bylineOnly.querySelectorAll('[data-ip-part="thesis"] figcaption')].map((c) => c.textContent)).toEqual(['Pellow’s desk']);
    // A call's caption takes the call's own date, not the night's label, where the two differ.
    const called = draw(planted(1, (v) => { v.nights[v.nights.length - 1].call.date = 'the call\'s own date'; }));
    expect([...called.querySelectorAll('[data-ip-part="last-night"] figcaption')].map((c) => c.textContent)).toEqual(['Pellow’s desk · after the close, the call\'s own date']);
    const bare = draw(planted(1, (v) => { v.thesis.byline = null; v.thesis.date = null; }));
    expect(bare.querySelectorAll('[data-ip-part="thesis"] figcaption')).toHaveLength(0);
  });
});

// ── AMENDMENT D: THE PAGE'S CHANGES ─────────────────────────────────────────────────────────────────────────────────
// The key's date (IE-1), a view whose nights fail (IE-5), the chosen pin's span and guide (IE-6), the forced palette
// outside the chart (IE-8) and the link to the panel (IE-9).

const DATED = SAMPLES.filter((n) => { const p = pageOf(sample(n)); return p.chart !== null && p.chart.key.asOf !== null; });
const PLOT_WIDTH = CHART_BOX.width - CHART_BOX.padLeft - CHART_BOX.padRight;
/** A session's x in the box, read here from the box's own measures: session 0 at the plot's left, `sessions` at its right. */
const xAt = (chart, s) => CHART_BOX.padLeft + (s / chart.sessions) * PLOT_WIDTH;
/** A pin's span, as shares of the plot: its two sessions, or, where the two are one, half a session either side of it. */
const spanAt = (chart, pin) => (pin.from === pin.to ? [pin.from - 0.5, pin.to + 0.5] : [pin.from, pin.to]).map((s) => acrossOf(xAt(chart, s)));
/** The forced palette's rules whose selector an element matches, by their bodies. */
const forcedOn = (el) => rulesOf(IP_CSS).filter((r) => r.at === FORCED_AT && el.matches(r.selector)).map((r) => r.body);
/** A plain selector's weight, as a browser ranks it: its ids, its classes and attributes, its element names. */
const specificityOf = (selector) => {
  const s = selector.replace(/\[[^\]]*\]/g, '[]');
  return [(s.match(/#[\w-]+/g) || []).length, (s.match(/\[\]|\.[\w-]+|:(?!:)[\w-]+/g) || []).length, s.split(/[\s>+~]+/).filter((part) => /^[a-z]/i.test(part)).length];
};

describe('Amendment D: the page\'s changes (IE-1, IE-5, IE-6, IE-8, IE-9)', () => {
  it('IE-1: samples 5, 8 and 9 carry the key\'s date, and only they', () => {
    expect(DATED).toEqual([5, 8, 9]);
  });
  it.each(DATED)('IE-1: sample %i draws the key\'s date after its two figures, in the view\'s own words, in the second ink at the key\'s size', (n) => {
    const page = pageOf(sample(n));
    const key = draw(sample(n)).querySelector('[data-ip-part="chart"]').firstElementChild;
    expect(key.getAttribute('aria-hidden')).toBe('true');
    const items = [...key.children];
    expect(items).toHaveLength(3);
    expect(items.slice(0, 2).map((el) => el.querySelector('[data-ip-figure]').textContent)).toEqual([page.chart.key.idea.text, page.chart.key.context.text]);
    const date = items[2];
    expect([date.tagName.toLowerCase(), date.hasAttribute('data-ip-as-of'), date.textContent, date.children.length]).toEqual(['span', true, page.chart.key.asOf, 0]);
    expect(styleOf(date, 'color')).toBe(IB.ink2);
    // The key's size: the row's measure, which the date takes, setting none of its own.
    expect([styleOf(key, 'font-size'), styleOf(date, 'font-size')]).toEqual(['var(--ip-key)', null]);
  });
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).chart && !DATED.includes(n)))('IE-1: sample %i, its last close final, draws no date on its key', (n) => {
    const host = draw(sample(n));
    expect(host.querySelectorAll('[data-ip-as-of]')).toHaveLength(0);
    expect(host.querySelector('[data-ip-part="chart"]').firstElementChild.children).toHaveLength(2);
  });
  it('IE-5: sample 11 with no nights draws its chart and its three pins; the chosen pin\'s panel holds its fact and no night, and there is no "Last night"', () => {
    const view = planted(11, (v) => { v.nights = []; });
    expect(readIdeaView(view).problems).toEqual([{ path: 'nights', rule: 'C-20' }]);
    const host = draw(view);
    expect(partsOf(draw(sample(11)))).toContain('last-night');
    expect(partsOf(host)).toEqual(partsOf(draw(sample(11))).filter((p) => p !== 'last-night'));
    expect(pinButtons(host)).toHaveLength(3);
    const page = pageOf(view);
    for (const [k, b] of pinButtons(host).entries()) {
      press(b);
      expect(panelOf(host).querySelector('[data-ip-fact]').textContent, `pin ${k}`).toBe(page.pins[k].fact);
      expect(host.querySelectorAll('[data-ip-night]'), `pin ${k}`).toHaveLength(0);
    }
  });
  it.each(PIN_SAMPLES)('IE-6: sample %i, each pin chosen in turn: its span on the plot\'s foot, and the guide from its mark to the span\'s middle', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    const spread = spreadPins(page.pins, page.chart);
    const model = pinGeometry(page.pins, page.chart);
    page.pins.forEach((pin, k) => {
      press(pinButtons(host)[k]);
      const spans = [...host.querySelectorAll('[data-ip-span]')];
      expect(spans, `pin ${k}`).toHaveLength(1);
      const [from, to] = spanAt(page.chart, pin);
      expect([shareOf(spans[0].getAttribute('x1')), shareOf(spans[0].getAttribute('x2'))], `pin ${k}`).toEqual([expect.closeTo(from, 9), expect.closeTo(to, 9)]);
      expect([spans[0].getAttribute('y1'), spans[0].getAttribute('y2')]).toEqual(['100%', '100%']);
      // A pin on one session: a tick one session wide, centred on it.
      if (pin.from === pin.to) expect(to - from, `pin ${k}`).toBeCloseTo(acrossOf(PLOT_WIDTH / page.chart.sessions), 9);
      // A short bar in the chosen ring's teal (PinMark's).
      expect([styleOf(spans[0], 'stroke'), styleOf(spans[0], 'stroke-width')]).toEqual([IB.teal, '3']);
      const guide = host.querySelector('[data-ip-guide]');
      expect([shareOf(guide.getAttribute('x1')), shareOf(guide.getAttribute('y1'))], `pin ${k}`).toEqual([expect.closeTo(acrossOf(spread[k].x), 9), expect.closeTo(downOf(spread[k].y), 9)]);
      expect(shareOf(guide.getAttribute('x2')), `pin ${k}`).toBeCloseTo((from + to) / 2, 9);
      expect(guide.getAttribute('y2')).toBe('100%');
      // Upright where the spread left the pin at the model's place, slanted where it moved it.
      const moved = spread[k].x !== model[k].x;
      expect(guide.getAttribute('x1') === guide.getAttribute('x2'), `pin ${k}`).toBe(!moved);
    });
  });
  it('IE-6: sample 10\'s first three pins are drawn off their spans, so their guides slant; its last two stand on theirs', () => {
    const page = pageOf(sample(10));
    const host = draw(sample(10));
    const slants = page.pins.map((_, k) => {
      press(pinButtons(host)[k]);
      const guide = host.querySelector('[data-ip-guide]');
      return shareOf(guide.getAttribute('x2')) - shareOf(guide.getAttribute('x1'));
    });
    expect(slants.map((d) => d > 1e-9)).toEqual([true, true, true, false, false]);
    expect(slants.slice(3)).toEqual([0, 0]);
  });
  it('IE-6: with no pin there is no span and no guide (samples 2 and 8), and the span\'s drawing holds no words', () => {
    for (const n of [2, 8]) {
      const host = draw(sample(n));
      expect(host.querySelectorAll('[data-ip-pin-span-layer], [data-ip-span], [data-ip-guide]'), `sample ${n}`).toHaveLength(0);
    }
    const layer = draw(sample(10)).querySelector('[data-ip-pin-span-layer]');
    expect([layer.textContent, layer.getAttribute('aria-hidden'), layer.getAttribute('focusable')]).toEqual(['', 'true', 'false']);
  });
  it('IE-8: the second mark\'s ring and centre are marked for the forced palette: sample 1 shaken, sample 2 not', () => {
    const marks = (n) => [...draw(sample(n)).querySelectorAll('[data-ip-part="held"] svg *')]
      .map((el) => [el.tagName.toLowerCase(), el.hasAttribute('data-ip-held-ring'), el.getAttribute('data-ip-fill')]);
    expect([pageOf(sample(1)).held.form, pageOf(sample(2)).held.form]).toEqual(['shaken', 'none']);
    expect(marks(1)).toEqual([['circle', true, null], ['circle', false, 'ink']]);
    expect(marks(2)).toEqual([['circle', true, null]]);
    expect(draw(sample(1)).querySelector('[data-ip-part="held"] svg').hasAttribute('data-ip-held-mark')).toBe(true);
  });
  it('IE-8, IF-6: the forced palette\'s rule reaches the second mark\'s ring and centre, in the text colour, and each piece of the bar, filled in the text colour and empty in the ground colour inside a 1 px line of the text colour that takes no room', () => {
    const host = draw(sample(1));
    expect(forcedOn(host.querySelector('[data-ip-held-ring]'))).toEqual(['stroke: CanvasText !important;']);
    expect(forcedOn(host.querySelector('[data-ip-held-mark] [data-ip-fill="ink"]'))).toEqual(['fill: CanvasText !important;']);
    const pieces = [...host.querySelectorAll('[data-ip-part="foot"] [data-ip-bar] > *')];
    expect(new Set(pieces.map((p) => p.getAttribute('data-ip-piece')))).toEqual(new Set(['filled', 'empty']));
    const EMPTY = 'background: Canvas !important; border: 1px solid CanvasText; margin: -1px;';
    // The empty piece's line is as wide as its margin is deep, so its margin box is a filled piece's box (Amendment E, IF-6).
    expect(/border: (\d+)px solid/.exec(EMPTY)[1]).toBe(/margin: -(\d+)px/.exec(EMPTY)[1]);
    for (const p of pieces) {
      const filled = p.getAttribute('data-ip-piece') === 'filled';
      expect(forcedOn(p)).toEqual(['forced-color-adjust: none;', filled ? 'background: CanvasText !important;' : EMPTY]);
      // Nothing in the piece's own style sets a line or a margin, which the rule's would add to.
      expect(['border', 'margin', 'outline', 'box-sizing'].map((k) => styleOf(p, k))).toEqual([null, null, null, null]);
      // Marked as it is drawn: filled in the second ink, empty in the hairline's.
      expect(styleOf(p, 'background')).toBe(filled ? IB.ink2 : IB.hair2);
    }
  });
  it.each(SAMPLES.filter((n) => pageOf(sample(n)).foot))('IE-8: sample %i: every piece of the foot\'s bar is marked, filled exactly where it is drawn filled', (n) => {
    const pieces = [...draw(sample(n)).querySelector('[data-ip-part="foot"] [data-ip-bar]').children];
    expect(pieces.length).toBe(pageOf(sample(n)).foot.of);
    expect(pieces.map((p) => p.getAttribute('data-ip-piece'))).toEqual(pieces.map((p) => (styleOf(p, 'background') === IB.ink2 ? 'filled' : 'empty')));
  });
  it('IE-8: only the second mark and the foot carry those marks: the names\' tiles, whose gauge is the book\'s LineGauge, carry none', () => {
    for (const n of SAMPLES) {
      const host = draw(sample(n));
      for (const el of host.querySelectorAll('[data-ip-held-mark], [data-ip-held-ring]')) expect(el.closest('[data-ip-part="held"]'), `sample ${n}`).not.toBeNull();
      for (const el of host.querySelectorAll('[data-ip-piece]')) expect(el.closest('[data-ip-part="foot"]'), `sample ${n}`).not.toBeNull();
      expect(host.querySelectorAll('[data-ip-part="names"] [data-ip-fill]'), `sample ${n}`).toHaveLength(0);
    }
  });
  it.each(PIN_SAMPLES)('IE-9: sample %i: under the legend, a link in the chosen pin\'s own words to its panel, by the panel\'s id; it follows each pin chosen', (n) => {
    const page = pageOf(sample(n));
    const host = draw(sample(n));
    const linkOf = () => host.querySelector('[data-ip-to-panel]');
    expect(linkOf().tagName.toLowerCase()).toBe('a');
    expect(linkOf().previousElementSibling.getAttribute('data-ip-part')).toBe('legend');
    expect(linkOf().getAttributeNames().sort()).toEqual(['class', 'data-ip-to-panel', 'href', 'style']);
    expect(linkOf().textContent).toBe(page.pins[openingPin(page.pins)].fact);
    const panel = panelOf(host);
    expect(panel.id).toMatch(/^_r_[0-9a-z]+_$/);
    expect(linkOf().getAttribute('href')).toBe(`#${panel.id}`);
    expect(document.getElementById(linkOf().getAttribute('href').slice(1))).toBe(panel);
    page.pins.forEach((pin, k) => {
      press(pinButtons(host)[k]);
      expect([linkOf().textContent, textNodesOf(linkOf()).length], `pin ${k}`).toEqual([pin.fact, 1]);
      expect(linkOf().getAttribute('href'), `pin ${k}`).toBe(`#${panelOf(host).id}`);
    });
  });
  it('IE-9: with no pin there is no link and no panel id (samples 2 and 8)', () => {
    for (const n of [2, 8]) {
      const host = draw(sample(n));
      expect([host.querySelectorAll('a, [href]').length, panelOf(host)], `sample ${n}`).toEqual([0, null]);
    }
  });
  it('IE-9, IF-4: the link is drawn below 900 px, on the narrow and the phone layouts, by the page\'s two rules for it: hidden, then drawn under the wide layout\'s edge; nothing new on a wide page', () => {
    const belowWide = `${'@' + 'container'} idea-page (max-width: ${WIDE_FROM_PX - 0.02}px)`;
    expect(rulesOf(IP_CSS).filter((r) => /to-panel/.test(r.selector)).map((r) => [r.at === '' ? 'every width' : r.at === belowWide ? 'below wide' : r.at, r.selector, r.body]))
      .toEqual([['every width', '.ip-to-panel', 'display: none;'], ['below wide', '.ip-to-panel', 'display: block;']]);
    expect(wideRule('.ip-to-panel')).toBe('0 rules');
    // The one edge is the wide layout's, so the narrow layout (under 340 px) and the phone layout both lie under it.
    expect([NARROW_BELOW_PX, WIDE_FROM_PX]).toEqual([340, 900]);
    // Nothing in its own style hides it below 900 px, or draws it on a wide page.
    const link = draw(sample(10)).querySelector('[data-ip-to-panel]');
    expect(link.className).toBe('ip-to-panel');
    expect(['display', 'visibility', 'width', 'height', 'position', 'clip', 'opacity', 'overflow'].map((p) => styleOf(link, p))).toEqual(Array(8).fill(null));
  });
  it('IF-5: the link\'s tap area is 44 px tall, by padding round its one line of words, and it says nothing new: its name stays the pin\'s fact', () => {
    const page = pageOf(sample(10));
    const link = draw(sample(10)).querySelector('[data-ip-to-panel]');
    const px = (v) => { const m = /^(\d+(?:\.\d+)?)px$/.exec(v); return m ? Number(m[1]) : NaN; };
    const { paddingTop, paddingBottom, fontSize, lineHeight } = link.style;
    expect([paddingTop, paddingBottom, fontSize, lineHeight]).toEqual(['13.25px', '13.25px', '12.5px', '1.4']);
    expect(px(paddingTop) + px(fontSize) * Number(lineHeight) + px(paddingBottom)).toBeCloseTo(44, 9);
    // The rule draws it as a block, so its padding is part of its box, above and below its words.
    expect(rulesOf(IP_CSS).filter((r) => r.selector === '.ip-to-panel').map((r) => r.body)).toEqual(['display: none;', 'display: block;']);
    expect(['min-height', 'max-height', 'margin', 'margin-top', 'margin-bottom'].map((p) => styleOf(link, p))).toEqual(Array(5).fill(null));
    // No new words: its name is its text, the chosen pin's fact, and nothing names it otherwise.
    expect(link.getAttributeNames().sort()).toEqual(['class', 'data-ip-to-panel', 'href', 'style']);
    expect(link.textContent).toBe(page.pins[openingPin(page.pins)].fact);
  });
  it('IE-9: the link moves nothing itself: it has no handler, and no page module names a scroll, a focus or the address\'s fragment (and the check sees each planted)', () => {
    const moves = (src) => [...namesIn(nodesOf(src))].filter((name) => /^scroll|^focus$|^blur$|^hash$|^hashchange$|^onhashchange$/i.test(name));
    for (const f of PAGE_FILES) expect(moves(sourceOf(f)), f).toEqual([]);
    for (const p of ['el.scrollIntoView();', 'window.scrollTo(0, 1);', 'el.focus();', 'const h = loc.hash;', 'el.scrollBy(0, 1);', "const f = el['focus'];"]) {
      expect(moves(p).length, p).toBeGreaterThan(0);
    }
    // React writes no handler to the page, so the source is where one shows (the lens B review's B1): the page's modules
    // write one anchor, and it carries these four props alone.
    const anchorsIn = (src) => nodesOf(src).filter((n) => n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && n.name.name === 'a')
      .map((n) => n.attributes.map((a) => (a.type === 'JSXSpreadAttribute' ? '...' : attributeName(a))).sort());
    expect(PAGE_FILES.flatMap((f) => anchorsIn(sourceOf(f)))).toEqual([['className', 'data-ip-to-panel', 'href', 'style']]);
    for (const p of ['const a = <a href={`#${id}`} onClick={(e) => e.preventDefault()}>x</a>;', 'const b = <a href={`#${id}`} onClick={go}>x</a>;',
      'const c = <a href={`#${id}`} onPointerDown={go}>x</a>;', 'const d = <a href={`#${id}`} {...more}>x</a>;', 'const e = <a href={`#${id}`} tabIndex={-1}>x</a>;']) {
      expect(anchorsIn(p)[0], p).not.toEqual(['className', 'data-ip-to-panel', 'href', 'style']);
      expect(anchorsIn(p)[0].filter((name) => !['className', 'data-ip-to-panel', 'href', 'style'].includes(name)).length, p).toBeGreaterThan(0);
    }
    expect(activityIn(sourceOf('IdeaPageChart.jsx'))).toEqual([]);
  });
});

// ── ROW 9: THE APP IS UNCHANGED ─────────────────────────────────────────────────────────────────────────────────────

/** The one importer allowed outside the folder: the harness's entry (the prompt's section 2), which no app build reads. */
const HARNESS_ENTRY = 'scripts/idea-page/harness/main.jsx';
const WALKED = ['src', 'api', 'scripts'];
const SKIPPED = new Set(['node_modules', '.git']);

function filesUnder(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) filesUnder(full, out);
    else if (MODULE_NAME.test(e.name)) out.push(full);
  }
  return out;
}
/** The patterns a module hands to import.meta.glob(), as written; a computed one as itself. */
function globsIn(nodes) {
  const globCall = (n) => n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && n.callee.object.type === 'MetaProperty' && n.callee.property.name === 'glob';
  return nodes.filter(globCall).flatMap((n) => {
    const a = n.arguments[0];
    return (a && a.type === 'ArrayExpression' ? a.elements.map(literalOf) : [literalOf(a)]).map((p) => p ?? '(a module chosen at run time)');
  });
}
/** The modules a page of HTML loads by its script tags. */
const scriptsIn = (html) => [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
/** A glob's pattern as a test of a path: `**` any folders, `*` and `?` within one name, `{a,b}` either. */
function globTest(pattern) {
  const s = pattern.split(path.sep).join('/');
  const esc = (t) => t.replace(/[.+^$()|[\]\\]/g, '\\$&');
  let re = '';
  for (let k = 0; k < s.length; k += 1) {
    const ch = s[k];
    if (ch === '*' && s[k + 1] === '*') { re += '.*'; k += s[k + 2] === '/' ? 2 : 1; } else if (ch === '*') re += '[^/]*';
    else if (ch === '?') re += '[^/]';
    else if (ch === '{' && s.indexOf('}', k) > k) { const end = s.indexOf('}', k); re += `(?:${s.slice(k + 1, end).split(',').map(esc).join('|')})`; k = end; } else re += esc(ch);
  }
  return new RegExp(`^${re}$`, 'i');
}
/**
 * What a specifier from a file reaches of the page, or null: relative, the app's `@/` alias, or root-absolute `/src/`.
 * The page is every module of the folder but the model and the fixtures, there now or added later, and the folder
 * itself (its index); a glob counts when it could match any of them. In a glob's pattern `?` is a wildcard, where in an
 * import it starts a query. A pattern this test cannot read (a class in brackets, or a group in parentheses) is counted,
 * never passed.
 */
function pageModuleOf(fromFile, spec, glob = false) {
  const bare = glob ? spec : spec.replace(/[?#].*$/, '');
  let target;
  if (bare.startsWith('.')) target = path.resolve(path.dirname(fromFile), bare);
  else if (bare.startsWith('@/')) target = path.resolve(REPO, 'src', bare.slice(2));
  else if (bare.startsWith('/src/')) target = path.resolve(REPO, bare.slice(1));
  else return null;
  if (glob || /[*{]/.test(bare)) {
    if (/[[\]()]/.test(bare)) return `a pattern the scan cannot read: ${spec}`;
    const test = globTest(target);
    const hit = [...PAGE_FILES.map((f) => path.join(HERE, f)), path.join(HERE, 'index.js')].find((f) => test.test(f.split(path.sep).join('/')));
    return hit ? `a pattern reaching ${path.relative(HERE, hit).split(path.sep).join('/')}` : null;
  }
  const rel = path.relative(HERE, target);
  if (rel === '') return 'the folder';
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return null;
  if (rel.split(path.sep)[0] === '__fixtures__') return null;
  const base = rel.split(path.sep).join('/').replace(MODULE_NAME, '');
  return base === 'ideaPageModel' ? null : base;
}
/** The kind a module is read as: TypeScript, with JSX or not, or JavaScript with JSX. */
const kindOf = (file) => (/\.[cm]?tsx$/.test(file) ? 'tsx' : /\.[cm]?ts$/.test(file) ? 'ts' : 'jsx');
/** The files outside the folder that import the page, as paths from the repository's root. */
function pageImporters(files, read = (file) => readFileSync(file, 'utf8')) {
  const out = [];
  for (const file of files) {
    if (path.relative(HERE, file).split(path.sep)[0] !== '..') continue;
    const src = read(file);
    if (!/ideapage|import\.meta\.glob/i.test(src)) continue;
    const nodes = nodesOf(src, kindOf(file));
    const globs = globsIn(nodes);
    const specs = importsIn(nodes).filter((s) => !globs.includes(s));
    if (specs.some((s) => pageModuleOf(file, s)) || globs.some((g) => pageModuleOf(file, g, true))) out.push(path.relative(REPO, file).split(path.sep).join('/'));
  }
  return out;
}

describe('row 9: the app is unchanged (spec §8.9)', () => {
  it('no file outside the folder imports the page, but the harness\'s entry, and the app\'s own page loads none of it', () => {
    const files = [...WALKED.flatMap((d) => filesUnder(path.join(REPO, d))), ...readdirSync(REPO).filter((f) => MODULE_NAME.test(f)).map((f) => path.join(REPO, f))];
    expect(files.length).toBeGreaterThan(2000);
    const importers = pageImporters(files);
    // The walk sees a real import: the harness's own.
    expect(importers).toContain(HARNESS_ENTRY);
    expect(importers.filter((f) => f !== HARNESS_ENTRY)).toEqual([]);
    // The app's own page loads its entry by a script tag, and nothing of the folder.
    const html = path.join(REPO, 'index.html');
    const scripts = scriptsIn(readFileSync(html, 'utf8'));
    expect(scripts).toContain('/src/main.jsx');
    expect(scripts.filter((s) => pageModuleOf(html, s))).toEqual([]);
  }, 60000);
  it('its control: an import of a page module, of a module added later, of the folder itself, by import() or by a glob is seen; the model\'s and the fixtures\' are not', () => {
    const at = (p) => path.join(REPO, p);
    expect(pageModuleOf(at('src/components/Other/a.jsx'), '../IdeaPage/IdeaPage')).toBe('IdeaPage');
    expect(pageModuleOf(at('src/b.jsx'), '@/components/IdeaPage/IdeaPageParts.jsx')).toBe('IdeaPageParts');
    expect(pageModuleOf(at('src/c.jsx'), '/src/components/IdeaPage/ideaPageStyle.js?v=1')).toBe('ideaPageStyle');
    expect(pageModuleOf(at('scripts/d.mjs'), '../src/components/IdeaPage/IdeaPageChart.jsx')).toBe('IdeaPageChart');
    expect(pageModuleOf(at('src/components/Other/h.jsx'), '../IdeaPage')).toBe('the folder');
    expect(pageModuleOf(at('src/i.jsx'), '@/components/IdeaPage/index.js')).toBe('index');
    expect(pageModuleOf(at('src/j.jsx'), './components/IdeaPage/IdeaPagePins.jsx')).toBe('IdeaPagePins');
    expect(pageModuleOf(at('src/components/Other/k.jsx'), '../IdeaPage/*.jsx')).toBeTruthy();
    expect(pageModuleOf(at('src/l.jsx'), './components/**/*.js')).toBeTruthy();
    expect(pageModuleOf(at('src/m.jsx'), '/src/components/Idea{Page,Book}/Idea*.jsx')).toBeTruthy();
    expect(pageModuleOf(at('src/e.js'), './components/IdeaPage/ideaPageModel.js')).toBeNull();
    expect(pageModuleOf(at('src/f.js'), './components/IdeaPage/__fixtures__/markedView.js')).toBeNull();
    expect(pageModuleOf(at('scripts/n.mjs'), '../src/components/IdeaPage/__fixtures__/ideaView.*.json')).toBeNull();
    expect(pageModuleOf(at('src/o.jsx'), './components/Other/*.jsx')).toBeNull();
    expect(pageModuleOf(at('src/p.jsx'), './components/IdeaPageOld/IdeaPage.jsx')).toBeNull();
    // A glob's `?` is a wildcard, and a pattern the test cannot read is counted.
    expect(pageModuleOf(at('src/components/Other/s.jsx'), '../IdeaPag?/IdeaPage.jsx', true)).toBeTruthy();
    expect(pageModuleOf(at('src/components/Other/t.jsx'), '../Idea[P]age/IdeaPage.jsx', true)).toBeTruthy();
    expect(pageModuleOf(at('src/components/Other/u.jsx'), '../@(IdeaPage)/IdeaPage.jsx', true)).toBeTruthy();
    expect(pageModuleOf(at('src/components/Other/w.jsx'), '../Other/*.jsx', true)).toBeNull();
    // The app's page, with a script tag that loads a page module.
    expect(scriptsIn('<script type="module" src="/src/components/IdeaPage/IdeaPage.jsx"></script>').filter((s) => pageModuleOf(at('index.html'), s))).toHaveLength(1);
    // Whole modules, read as the walk reads them: each kind of import, each kind of module.
    const planted = {
      [at('src/components/Other/g.jsx')]: "const P = React.lazy(() => import('../IdeaPage/IdeaPage.jsx'));",
      [at('src/components/Other/q.jsx')]: "import IdeaPage from '../IdeaPage';",
      [at('src/components/Other/r.jsx')]: "const all = import.meta.glob('../*/*.jsx');",
      [at('src/components/Other/x.jsx')]: "const one = import.meta.glob('../IdeaPag?/IdeaPage.jsx');",
      [at('src/components/Other/y.js')]: "const some = import.meta.glob(['../Other/*.js', '../Idea[P]age/*.jsx']);",
      [at('src/z.ts')]: "const all = import.meta.glob<{ default: unknown }>('./components/*/Idea*Chart.jsx');",
      [at('src/components/Other/v.mts')]: "export * from '../IdeaPage/IdeaPageParts';",
      [at('src/components/Other/clean.jsx')]: "const all = import.meta.glob('../Other/*.jsx');\nimport IdeaPageNote from './IdeaPageNote';",
    };
    const read = (file) => planted[file];
    expect(pageImporters(Object.keys(planted), read)).toEqual(['src/components/Other/g.jsx', 'src/components/Other/q.jsx', 'src/components/Other/r.jsx',
      'src/components/Other/x.jsx', 'src/components/Other/y.js', 'src/z.ts', 'src/components/Other/v.mts']);
  });
});
