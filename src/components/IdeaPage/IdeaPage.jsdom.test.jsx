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
import { CHART_BOX, readIdeaView, chartGeometry, pinGeometry, openingPin, nightOf, lastNight, repeatsLastNight } from './ideaPageModel';
import { ENTRY_HEAD } from './IdeaPageParts';
import { markedView } from './__fixtures__/markedView.js';
import { Quote } from '../PracticeField/IdeaBookParts';
import { IB, signColor } from '../PracticeField/ideaBookStyle';
import { IDEA_BOOK_COPY } from '../PracticeField/ideaBookCopy';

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
const panelOf = (host) => host.querySelector('[data-ip-part="pin-panel"]');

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
 * IC-6's fixed list: the marks the book's own Quote draws around the words it is given (read by drawing it), and the
 * ledger's head over an entry price, from the book's copy module.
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
  fixed = Object.freeze([...marks, IDEA_BOOK_COPY.ledgerHeads[1]]);
  return fixed;
}

/** The words on a drawn page that are neither the view's own nor on IC-6's fixed list (spec §8.2). */
function madeByThePage(host, view) {
  const allowed = new Set([...stringsOf(view), ...fixedList()]);
  const texts = textNodesOf(host).map((n) => n.nodeValue);
  const labels = [...host.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label'));
  const naming = [];
  for (const el of host.querySelectorAll('*')) for (const name of NAMING) if (el.hasAttribute(name)) naming.push(`${name}: ${el.getAttribute(name)}`);
  return [...texts.filter((t) => !allowed.has(t)), ...labels.filter((t) => !allowed.has(t)), ...naming];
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
  it('IC-6\'s fixed list is the two marks of the book\'s Quote and the ledger\'s "Entry", taken from the book', () => {
    expect(fixedList()).toEqual(['“', '”', 'Entry']);
    expect(ENTRY_HEAD).toBe(IDEA_BOOK_COPY.ledgerHeads[1]);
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
  it.each(SAMPLES)('marked sample %i, each pin chosen in turn: still no word of the page\'s own', (n) => {
    const view = markedView(sample(n));
    const host = draw(view);
    for (const b of pinButtons(host)) {
      press(b);
      expect(madeByThePage(host, view)).toEqual([]);
    }
  });
  it.each(SAMPLES)('sample %i: the fixed list sits only where IC-6 puts it, the marks inside a quote and "Entry" in a bought-today tile', (n) => {
    const host = draw(sample(n));
    for (const t of textNodesOf(host)) {
      if (t.nodeValue === '“' || t.nodeValue === '”') expect(t.parentElement.closest('figure')).not.toBeNull();
      if (t.nodeValue === ENTRY_HEAD) {
        expect(n).toBe(7);
        expect(t.parentElement.closest('[data-ip-name]')).not.toBeNull();
      }
    }
  });
  it('its control: a word of the page\'s own, even one the samples share, is caught on a marked sample', () => {
    const plant = (host) => {
      const extra = document.createElement('span');
      extra.textContent = 'So far';
      host.querySelector('[data-ip-part="head"]').appendChild(extra);
      const named = document.createElement('span');
      named.setAttribute('title', 'A note');
      host.appendChild(named);
      return host;
    };
    const view = markedView(sample(1));
    expect(madeByThePage(plant(draw(view)), view)).toEqual(['So far', 'title: A note']);
    // On the plain sample the same word passes, which is why the marked samples run too.
    expect(madeByThePage(plant(draw(sample(1))), sample(1))).toEqual(['title: A note']);
  });
});

// ── ROW 3: NO FIGURE FROM A CLOSE THAT IS NOT FINAL ─────────────────────────────────────────────────────────────────

describe('row 3: no figure from a close that is not final (samples 5 and 8; spec RP-6)', () => {
  it.each([5, 8])('sample %i: the first mark gives its reason in place of its figures', (n) => {
    const view = sample(n);
    const cell = draw(view).querySelector('[data-ip-part="so-far"]');
    expect(cell.querySelector('[data-ip-waiting]').textContent).toBe(view.soFar.waiting);
    expect(cell.querySelectorAll('[data-ip-figure]')).toHaveLength(0);
  });
  it.each([5, 8])('sample %i: each point not final is hollow on the zero level, and no line or dot reaches it', (n) => {
    const page = pageOf(sample(n));
    const g = chartGeometry(page.chart);
    const host = draw(sample(n));
    const notFinal = page.chart.points.filter((p) => !p.final).map((p) => p.i);
    expect(notFinal.length).toBeGreaterThan(0);
    const hollow = [...host.querySelectorAll('[data-ip-hollow]')];
    expect(hollow.map((c) => Number(c.getAttribute('data-ip-hollow')))).toEqual(notFinal);
    for (const c of hollow) expect(Number(c.getAttribute('cy'))).toBeCloseTo(g.zeroY, 6);
    const lines = [...host.querySelectorAll('[data-ip-plot] path')];
    expect(lines).toHaveLength([...g.idea, ...g.context].filter((run) => run.length > 1).length);
    for (const line of lines) {
      const xs = [...line.getAttribute('d').matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[1]));
      for (const h of g.hollow) expect(h.x < Math.min(...xs) - 0.01 || h.x > Math.max(...xs) + 0.01, `the line ${line.getAttribute('d')}`).toBe(true);
    }
    for (const dot of host.querySelectorAll('[data-ip-dot]')) for (const h of g.hollow) expect(Math.abs(Number(dot.getAttribute('cx')) - h.x)).toBeGreaterThan(0.01);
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
    expect(Number(idea.getAttribute('cx'))).toBeCloseTo(g.idea[1][0].x, 6);
    expect(Number(idea.getAttribute('cy'))).toBeCloseTo(g.idea[1][0].y, 6);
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
    expect(host.innerHTML).toBe(draw(sample(4)).innerHTML);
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

/** The folder's own modules: every file but the tests, which hold this row's planted defects, and the fixtures. */
const SOURCES = readdirSync(HERE).filter((f) => /\.(m?js|jsx)$/.test(f) && !/\.test\./.test(f)).sort();
/** The page's modules: the sources but the model (slice I1's, with its own rows). */
const PAGE_FILES = SOURCES.filter((f) => f !== 'ideaPageModel.js');
const sourceOf = (f) => readFileSync(path.join(HERE, f), 'utf8');

/** Every node of a module's syntax tree. A module the parser cannot read throws, so a scan never passes it. */
function nodesOf(src) {
  const ast = parse(src, { sourceType: 'module', plugins: ['jsx'] });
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
/** The names a module uses: its identifiers, its JSX names and attributes, and a member's key written as a string. */
function namesIn(nodes) {
  const out = new Set();
  for (const n of nodes) {
    if (n.type === 'Identifier' || n.type === 'JSXIdentifier') out.add(n.name);
    if ((n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression') && n.computed && n.property.type === 'StringLiteral') out.add(n.property.value);
  }
  return out;
}
/** Every module a module names: imports, exports from, import() and require(); a computed one as itself. */
function importsIn(nodes) {
  const out = [];
  for (const n of nodes) {
    if ((n.type === 'ImportDeclaration' || n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source) out.push(n.source.value);
    if (n.type === 'CallExpression' && (n.callee.type === 'Import' || (n.callee.type === 'Identifier' && n.callee.name === 'require'))) {
      const a = n.arguments[0];
      if (a && a.type === 'StringLiteral') out.push(a.value);
      else if (a && a.type === 'TemplateLiteral' && a.expressions.length === 0) out.push(a.quasis[0].value.cooked);
      else out.push('(a module chosen at run time)');
    }
  }
  return out;
}
/** Every piece of text a module holds: its strings, its templates' pieces and its JSX text. */
const textsIn = (nodes) => nodes.flatMap((n) => (n.type === 'StringLiteral' ? [n.value] : n.type === 'TemplateElement' ? [n.value.cooked] : n.type === 'JSXText' ? [n.value] : []));

/** An effect, a timer, a listener, an observer, a ref or a measure (spec RP-7; the prompt's section 1). */
const ACTIVITY = ['useEffect', 'useLayoutEffect', 'useInsertionEffect', 'useSyncExternalStore', 'useRef', 'createRef', 'ref', 'setTimeout',
  'setInterval', 'requestAnimationFrame', 'requestIdleCallback', 'queueMicrotask', 'addEventListener', 'ResizeObserver', 'IntersectionObserver',
  'MutationObserver', 'PerformanceObserver', 'getBoundingClientRect', 'getComputedStyle', 'matchMedia', 'offsetWidth', 'offsetHeight',
  'clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight'];
const activityIn = (src) => ACTIVITY.filter((name) => namesIn(nodesOf(src)).has(name));
/** A request or a store (spec RP-1): fetch and its kin by name, and any module of Firebase or Firestore. */
const REQUESTS = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'sendBeacon', 'localStorage', 'sessionStorage', 'indexedDB'];
const requestsIn = (src) => {
  const nodes = nodesOf(src);
  return [...REQUESTS.filter((name) => namesIn(nodes).has(name)), ...importsIn(nodes).filter((m) => /firebase|firestore/i.test(m))];
};
/** A module of the hub's folder, the Film Room's or api/ (spec RP-13). */
const BARRED_MODULE = /(^|\/)api\/|(^|\/)CommandCenter(\/|$)|(^|\/)filmRoomV2(\/|$)/;
const barredImportsIn = (src) => importsIn(nodesOf(src)).filter((m) => BARRED_MODULE.test(m) || m.startsWith('('));
/** What the page's own modules may name (the prompt's section 1): React, this folder, and the book's parts, style and copy. */
const PAGE_MAY_IMPORT = /^(react|\.\/[A-Za-z]+(\.jsx?)?|\.\.\/PracticeField\/(IdeaBookParts|ideaBookStyle|ideaBookCopy)(\.jsx?)?)$/;
/** A colour written as itself rather than taken from the book's tokens (IC-10): a hex, a colour function, another variable, a name. */
const COLOUR_WRITTEN = [
  /#[0-9a-f]{3,8}\b/i,
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|color)\(/i,
  /var\(\s*--(?!ip-)/i,
  /\b(?:black|white|red|green|blue|yellow|orange|purple|pink|gray|grey|silver|gold|navy|maroon|olive|lime|aqua|cyan|magenta|fuchsia|brown|crimson|coral|salmon|tomato|indigo|violet|beige|ivory|khaki|lavender|turquoise|plum|orchid|teal|tan)\b/i,
];
const coloursIn = (src) => {
  const nodes = nodesOf(src);
  const written = textsIn(nodes).filter((t) => COLOUR_WRITTEN.some((re) => re.test(t)));
  // A token the book does not have would draw as no colour at all.
  const unknown = nodes.filter((n) => n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'IB' && !n.computed && !(n.property.name in IB))
    .map((n) => `IB.${n.property.name}`);
  return [...written, ...unknown];
};
/** A presentation attribute that carries a colour (BUILD_RULES §10): on the SVG, colours go through style. */
const COLOUR_ATTRIBUTES = ['fill', 'stroke', 'color', 'stopColor', 'floodColor', 'lightingColor', 'stop-color', 'flood-color', 'lighting-color'];
const colourAttributesIn = (src) => nodesOf(src).filter((n) => n.type === 'JSXAttribute' && n.name.type === 'JSXIdentifier' && COLOUR_ATTRIBUTES.includes(n.name.name)).map((n) => n.name.name);

/** Each scan, the defects planted to prove it sees them, and a clean module it passes. */
const SCANS = [
  { what: 'an effect, a timer, a listener, an observer, a ref or a measure', scan: activityIn, planted: [
    'useEffect(() => {}, []);', 'useLayoutEffect(go);', 'React.useEffect(go);', 'setTimeout(go, 1);', 'window.setInterval(go, 1);', 'requestAnimationFrame(go);',
    "window.addEventListener('scroll', go);", "window['addEventListener']('scroll', go);", 'new ResizeObserver(go);', 'new IntersectionObserver(go);',
    'new MutationObserver(go);', 'const r = useRef(null);', 'const a = <div ref={r} />;', 'const box = node.getBoundingClientRect();', 'const w = node.offsetWidth;',
  ] },
  { what: 'a request or a store', scan: requestsIn, planted: [
    "fetch('/api/a');", 'const x = new XMLHttpRequest();', "import { getDoc } from 'firebase/firestore';", "import db from '../../services/firestoreClient';",
    "const s = window['localStorage'];",
  ] },
  { what: 'a module of the hub, the Film Room or api/', scan: barredImportsIn, planted: [
    "import a from '../CommandCenter/hub/x';", "import b from '../../screens/filmRoomV2/y';", "import c from '../../../api/_utils/z.js';",
    "export { d } from '../CommandCenter/e';", "const f = import('../../../api/g.js');", 'const h = import(where);',
  ] },
  { what: 'a colour written as itself', scan: coloursIn, planted: [
    "const a = { color: '#fff' };", "const b = { background: 'rgb(1, 2, 3)' };", "const c = { color: 'var(--ft-ink)' };", "const d = { color: 'red' };",
    'const e = `1px solid hsl(0 0% 0%)`;', 'const f = { color: IB.nope };', "const g = <p style={{ color: 'black' }}>x</p>;",
  ] },
  { what: 'a colour as an attribute of the SVG', scan: colourAttributesIn, planted: [
    'const a = <circle fill="none" />;', 'const b = <path stroke={IB.ink} />;', 'const c = <stop stopColor={IB.ink} />;', 'const d = <text color={IB.ink}>x</text>;',
  ] },
];
const CLEAN = "import React from 'react';\nimport { IB } from '../PracticeField/ideaBookStyle';\n"
  + "export const A = () => <svg><path d=\"M0 0\" style={{ stroke: IB.ink, fill: 'none' }} /><text style={{ color: 'var(--ip-fig)' }}>x</text></svg>;\n";

describe('row 5: the guards, by scanning the folder\'s own modules', () => {
  it('the scans read the folder\'s modules: the page\'s four and the model', () => {
    expect(SOURCES).toEqual(expect.arrayContaining(['IdeaPage.jsx', 'IdeaPageChart.jsx', 'IdeaPageParts.jsx', 'ideaPageStyle.js', 'ideaPageModel.js']));
    for (const f of SOURCES) expect(nodesOf(sourceOf(f)).length, f).toBeGreaterThan(100);
  });
  it.each(SCANS.map((s) => [s.what, s]))('no module holds %s', (_, s) => {
    for (const f of SOURCES) expect(s.scan(sourceOf(f)), f).toEqual([]);
  });
  it.each(SCANS.map((s) => [s.what, s]))('its control: the scan for %s sees each planted defect, and passes a clean module', (_, s) => {
    for (const p of s.planted) expect(s.scan(p).length, p).toBeGreaterThan(0);
    expect(s.scan(CLEAN)).toEqual([]);
  });
  it('IC-6\'s fixed words are taken from the book, never typed in a page module (and the scan sees one typed)', () => {
    const typed = (src) => textsIn(nodesOf(src)).filter((t) => fixedList().some((w) => t.includes(w)));
    for (const f of PAGE_FILES) expect(typed(sourceOf(f)), f).toEqual([]);
    expect(sourceOf('IdeaPageParts.jsx')).toMatch(/IDEA_BOOK_COPY\.ledgerHeads\[1\]/);
    for (const p of ["const a = 'Entry';", 'const b = <span>“</span>;', 'const c = `${x}”`;']) expect(typed(p).length, p).toBeGreaterThan(0);
  });
  it('the page\'s modules name only React, this folder, and the book\'s parts, style and copy', () => {
    expect(PAGE_FILES).toEqual(expect.arrayContaining(['IdeaPage.jsx', 'IdeaPageChart.jsx', 'IdeaPageParts.jsx', 'ideaPageStyle.js']));
    for (const f of PAGE_FILES) for (const m of importsIn(nodesOf(sourceOf(f)))) expect(m, f).toMatch(PAGE_MAY_IMPORT);
    for (const m of ['react-dom', '../CommandCenter/x', '../PracticeField/IdeaBookEntry', '../../services/x', 'firebase/app']) expect(m).not.toMatch(PAGE_MAY_IMPORT);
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
  it.each(PIN_SAMPLES)('sample %i: one button per pin, in the list\'s order, each named by its fact, at its place on the chart', (n) => {
    const page = pageOf(sample(n));
    const at = pinGeometry(page.pins, page.chart);
    const buttons = pinButtons(draw(sample(n)));
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(page.pins.map((p) => p.fact));
    expect(buttons.map((b) => b.getAttribute('data-ip-pin'))).toEqual(page.pins.map((_, k) => String(k)));
    buttons.forEach((b, k) => {
      expect(b.tagName).toBe('BUTTON');
      expect(b.getAttribute('type')).toBe('button');
      expect(b.style.left).toBe(`${(at[k].x / CHART_BOX.width) * 100}%`);
      expect(b.style.top).toBe(`${(at[k].y / CHART_BOX.height) * 100}%`);
      expect([b.style.width, b.style.height]).toEqual(['44px', '44px']);
    });
  });
  it.each(PIN_SAMPLES)('sample %i: the tab order is the list\'s, as nothing on the page sets one of its own', (n) => {
    const host = draw(sample(n));
    expect(host.querySelectorAll('[tabindex]')).toHaveLength(0);
    expect([...host.querySelectorAll('button, a, input, select, textarea')]).toEqual(pinButtons(host));
  });
  it.each(PIN_SAMPLES)('sample %i: the opening pin is pressed and the panel holds its fact, tag and night', (n) => {
    const view = sample(n);
    const page = pageOf(view);
    const host = draw(view);
    const open = openingPin(page.pins);
    expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed'))).toEqual(page.pins.map((_, k) => String(k === open)));
    expect(panelOf(host).querySelector('[data-ip-fact]').textContent).toBe(page.pins[open].fact);
  });
  it.each(PIN_SAMPLES)('sample %i: choosing each pin presses it alone, the panel follows, and "Last night" shows unless it would repeat', (n) => {
    const view = sample(n);
    const page = pageOf(view);
    const host = draw(view);
    page.pins.forEach((pin, k) => {
      press(pinButtons(host)[k]);
      expect(pinButtons(host).map((b) => b.getAttribute('aria-pressed'))).toEqual(page.pins.map((_, j) => String(j === k)));
      const panel = panelOf(host);
      expect(panel.getAttribute('aria-live')).toBe('polite');
      expect(panel.querySelector('[data-ip-fact]').textContent).toBe(pin.fact);
      const words = textNodesOf(panel).map((t) => t.nodeValue);
      if (pin.tag !== null) expect(words).toContain(pin.tag);
      const night = nightOf(pin, page.nights);
      if (night) {
        expect(panel.querySelector('[data-ip-night]').getAttribute('data-ip-night')).toBe(night.kind);
        expect(words).toContain(night.kind === 'call' ? night.call.text : night.text);
      } else expect(panel.querySelector('[data-ip-night]')).toBeNull();
      const shown = partsOf(host).includes('last-night');
      expect(shown).toBe(lastNight(page.nights) !== null && !repeatsLastNight(pin, page.nights));
    });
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
  it('each pin is a plain button, so a browser chooses it on Enter and on Space (the harness presses both)', () => {
    const host = draw(sample(10));
    for (const b of pinButtons(host)) {
      expect(b instanceof HTMLButtonElement).toBe(true);
      expect(b.disabled).toBe(false);
      expect(b.getAttribute('role')).toBeNull();
    }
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
    expect(host.querySelector('[data-ip-plot] svg').getAttribute('aria-hidden')).toBe('true');
    const list = host.querySelector('[data-ip-text-form]');
    const c = page.chart;
    expect(textNodesOf(list).map((t) => t.nodeValue)).toEqual([
      c.key.idea.label, c.key.idea.text, c.key.context.label, c.key.context.text, c.labels.entry, c.labels.today, c.labels.review,
      ...(c.line ? [c.line.label] : []), ...page.pins.map((p) => p.fact),
    ]);
    // What is drawn of the same words is hidden, so nothing is read twice.
    for (const t of textNodesOf(host.querySelector('[data-ip-part="chart"]'))) {
      if (!list.contains(t)) expect(t.parentElement.closest('[aria-hidden="true"], [data-ip-part="legend"]'), t.nodeValue).not.toBeNull();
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

describe('row 8: the states (spec §4; IC-2)', () => {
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

// ── ROW 9: THE APP IS UNCHANGED ─────────────────────────────────────────────────────────────────────────────────────

/** The page's modules, by name: what no file outside the folder may import (spec §8.9). */
const PAGE_MODULES = ['IdeaPage', 'IdeaPageChart', 'IdeaPageParts', 'ideaPageStyle'];
/** The one importer allowed outside the folder: the harness's entry (the prompt's section 2), which no app build reads. */
const HARNESS_ENTRY = 'scripts/idea-page/harness/main.jsx';
const WALKED = ['src', 'api', 'scripts'];
const SKIPPED = new Set(['node_modules', 'dist', 'coverage', '.git']);

function filesUnder(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) filesUnder(full, out);
    else if (/\.(m?js|cjs|jsx|tsx?)$/.test(e.name)) out.push(full);
  }
  return out;
}
/** The page module a specifier names from a file, or null: relative, the app's `@/` alias, or root-absolute `/src/`. */
function pageModuleOf(fromFile, spec) {
  const bare = spec.replace(/[?#].*$/, '');
  let target;
  if (bare.startsWith('.')) target = path.resolve(path.dirname(fromFile), bare);
  else if (bare.startsWith('@/')) target = path.resolve(REPO, 'src', bare.slice(2));
  else if (bare.startsWith('/src/')) target = path.resolve(REPO, bare.slice(1));
  else return null;
  if (path.relative(HERE, path.dirname(target)) !== '') return null;
  const base = path.basename(target).replace(/\.(m?js|jsx)$/, '');
  return PAGE_MODULES.includes(base) ? base : null;
}
/** The files outside the folder that import a page module, as paths from the repository's root. */
function pageImporters(files) {
  const out = [];
  for (const file of files) {
    if (path.relative(HERE, file).split(path.sep)[0] !== '..') continue;
    const src = readFileSync(file, 'utf8');
    if (!/ideapage/i.test(src)) continue;
    const nodes = /\.tsx?$/.test(file) ? null : nodesOf(src);
    const specs = nodes ? importsIn(nodes) : [...src.matchAll(/['"`]([^'"`]*IdeaPage[^'"`]*)['"`]/gi)].map((m) => m[1]);
    if (specs.some((s) => pageModuleOf(file, s))) out.push(path.relative(REPO, file).split(path.sep).join('/'));
  }
  return out;
}

describe('row 9: the app is unchanged (spec §8.9)', () => {
  it('no file outside the folder imports the page, but the harness\'s entry', () => {
    const files = [...WALKED.flatMap((d) => filesUnder(path.join(REPO, d))), ...readdirSync(REPO).filter((f) => /\.(m?js|cjs)$/.test(f)).map((f) => path.join(REPO, f))];
    expect(files.length).toBeGreaterThan(2000);
    const importers = pageImporters(files);
    // The walk sees a real import: the harness's own.
    expect(importers).toContain(HARNESS_ENTRY);
    expect(importers.filter((f) => f !== HARNESS_ENTRY)).toEqual([]);
  }, 60000);
  it('its control: an import by a relative path, by the app\'s alias or by import() is seen; the model\'s is not the page', () => {
    const at = (p) => path.join(REPO, p);
    expect(pageModuleOf(at('src/components/Other/a.jsx'), '../IdeaPage/IdeaPage')).toBe('IdeaPage');
    expect(pageModuleOf(at('src/b.jsx'), '@/components/IdeaPage/IdeaPageParts.jsx')).toBe('IdeaPageParts');
    expect(pageModuleOf(at('src/c.jsx'), '/src/components/IdeaPage/ideaPageStyle.js?v=1')).toBe('ideaPageStyle');
    expect(pageModuleOf(at('scripts/d.mjs'), '../src/components/IdeaPage/IdeaPageChart.jsx')).toBe('IdeaPageChart');
    expect(pageModuleOf(at('src/e.js'), './components/IdeaPage/ideaPageModel.js')).toBeNull();
    expect(pageModuleOf(at('src/f.js'), './components/IdeaPage/__fixtures__/markedView.js')).toBeNull();
    const planted = { [at('src/components/Other/g.jsx')]: "const P = React.lazy(() => import('../IdeaPage/IdeaPage.jsx'));" };
    const read = (file) => planted[file];
    expect(Object.keys(planted).filter((file) => importsIn(nodesOf(read(file))).some((s) => pageModuleOf(file, s)))).toHaveLength(1);
  });
});
