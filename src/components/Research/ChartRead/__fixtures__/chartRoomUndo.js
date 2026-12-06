// src/components/Research/ChartRead/__fixtures__/chartRoomUndo.js
//
// CHECK, THEN STRIP: the chart-room build's markup (build prompt of 5 Dec 2026, NR-1, NR-2, LT-1) undone on a COPY of a
// rendered tree, so the goldens made before it (the levels' off golden, made at its PR A; the viewer table's PR A
// screens) are still compared byte for byte and never regenerated. Each change is first checked to be exactly this
// build's, then undone to the markup React drew before it (the same style objects, set the way React sets them). Nothing
// else is touched: any other change goes on failing the golden.
//   NR-1  the strip's sizers ([data-strip-sizer]: hidden, inert, out of the accessibility tree, in the cards' one cell) are
//         removed; the track's and the strip's `flex: 1 0 auto` go back.
//   NR-2  the Read card's one header line ([data-chart-read-header]: `Daily · unadjusted · {day} close`, in the eyebrow's
//         style or its tight form — a phone under 375 px, and the rules column at every size — and FX-3's behind line
//         under it where it shows) goes back to the eyebrow and the date in one row; CARD_BOX's `height: 100%` goes back.
//   LT-1  the Levels card's footer row ([data-levels-foot-row]) is unwrapped, the footer's and FA-1's line's types go back;
//         "Below 1:1 at this close." goes back to the ratio's type, under the ratio's row where the card is stacked.
//   RT1-1 (review) the Rule chip's kept place in a phone's bar where the chip is not drawn ([data-rule-slot]: hidden, out
//         of the accessibility tree, the chip's label in an unlit pill, last in the bar's toggles) is removed.
// Returns how many of each it undid, for each caller's premise.

import { ST, MONO } from '../../Sheet/sheetTheme.js';
import { CHART_READ_COPY as C } from '../chartReadCopy.js';

// React's own rule for a number in a style: px, except the unitless properties and 0.
const UNITLESS = new Set(['fontWeight', 'lineHeight', 'flex', 'flexGrow', 'flexShrink', 'opacity', 'zIndex', 'order']);
const cssValue = (k, v) => (typeof v === 'number' && v !== 0 && !UNITLESS.has(k) ? `${v}px` : String(v).trim());

/** An element built as React builds it: its attributes in order, then each style property in order. */
function built(doc, tag, attrs, style, text = null) {
  const e = doc.createElement(tag);
  for (const [k, v] of attrs) e.setAttribute(k, v);
  for (const [k, v] of Object.entries(style)) e.style[k] = cssValue(k, v);
  if (text !== null) e.textContent = text;
  return e;
}
const styleText = (doc, style) => built(doc, 'span', [], style).getAttribute('style');

// The style objects of PR A's markup and of this build's (ChartReadCards.jsx, ChartReadStrip.jsx, AssetResearchModal.jsx).
const eyebrow = (color) => ({ fontFamily: MONO, fontSize: 9.5, letterSpacing: '0.12em', textTransform: 'uppercase', fontWeight: 700, color, lineHeight: '13px' });
const HEADER_TIGHT = { fontSize: 9, letterSpacing: 0 };
const mono = (size, color, lh = 1.4) => ({ fontFamily: MONO, fontSize: size, color, lineHeight: lh });
const HEADER_ROW = { display: 'flex', justifyContent: 'space-between', gap: '0 8px', flexWrap: 'wrap', alignItems: 'baseline' };
const TRACK_NOW = { display: 'flex', alignItems: 'stretch', padding: '8px 0' };
const TRACK_BEFORE = { flex: '1 0 auto', ...TRACK_NOW };
const STRIP_NOW = { display: 'flex', flexDirection: 'column' };
const STRIP_BEFORE = { ...STRIP_NOW, flex: '1 0 auto' };
const FOOT_ROW = { display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 6px' };
const FOOT_NOW = { ...mono(10, ST.ink3, '13px'), overflowWrap: 'break-word', minWidth: 0 };
const FOOT_BEFORE = { ...mono(10, ST.ink3, '13px'), overflowWrap: 'break-word' };
const AGENT_NOW = { ...mono(10, ST.ink2, '13px'), overflowWrap: 'break-word', minWidth: 0 };
const AGENT_BEFORE = { fontSize: 12, lineHeight: 1.35, color: ST.ink2, overflowWrap: 'break-word' };
const BELOW_ONE_NOW = mono(10.5, ST.ink2);
const RATIO = { ...mono(13.5, ST.ink, '18px'), fontWeight: 700 };

const fail = (what) => { throw new Error(`chartRoomUndo: ${what}`); };

/** Where this build's markup can be: a tree holding none of it needs no copy (jsdom cannot clone every page, e.g. a
 * button whose style holds a background shorthand). */
export const CHART_ROOM_MARKUP = '[data-strip-sizer], [data-chart-read-header], [data-strip-card-kind], [data-strip-track], [data-chart-read-strip], [data-levels-foot-row], [data-levels-below-one], [data-rule-slot]';

/**
 * Undo the build's markup on `root` (a copy: it is changed in place) and return the counts undone.
 * @param {Element} root
 * @returns {{ sizers: number, headers: number, boxes: number, tracks: number, strips: number, footRows: number, belowOnes: number, slots: number }}
 */
export function undoChartRoom(root) {
  const doc = root.ownerDocument;
  const n = { sizers: 0, headers: 0, boxes: 0, tracks: 0, strips: 0, footRows: 0, belowOnes: 0, slots: 0 };
  // NR-1: the sizers — hidden, inert, out of the accessibility tree, never the shown card, in the cards' one cell.
  for (const z of [...root.querySelectorAll('[data-strip-sizer]')]) {
    const ok = z.getAttribute('aria-hidden') === 'true' && z.hasAttribute('inert') && z.style.visibility === 'hidden'
      && z.style.pointerEvents === 'none' && z.parentElement?.hasAttribute('data-strip-cards') && !z.querySelector('[data-strip-shown]');
    if (!ok) fail(`a sizer that is not hidden and inert: ${z.getAttribute('data-strip-sizer')}`);
    z.remove();
    n.sizers += 1;
  }
  // NR-2: the Read card's header.
  for (const h of [...root.querySelectorAll('[data-chart-read-header]')]) {
    const style = h.getAttribute('style');
    if (style !== styleText(doc, eyebrow(ST.ink2)) && style !== styleText(doc, { ...eyebrow(ST.ink2), ...HEADER_TIGHT })) fail(`a header not in the eyebrow's style: ${style}`);
    const text = h.textContent;
    const m = /^Daily · unadjusted · (.+) close$/.exec(text);
    if (!m && text !== C.eyebrow) fail(`a header that is not NR-2's: ${text}`);
    const next = h.nextElementSibling;
    const behind = next && next.hasAttribute('data-chart-read-asof') ? next : null;
    if (behind && (!m || behind.textContent !== C.asOfBehind(m[1]))) fail(`a behind line that is not FX-3's: ${behind.textContent}`);
    const row = built(doc, 'span', [], HEADER_ROW);
    row.append(built(doc, 'span', [], eyebrow(ST.ink2), C.eyebrow));
    if (m) row.append(built(doc, 'span', [['data-chart-read-asof', 'true']], mono(10, ST.ink2, '13px'), behind ? behind.textContent : C.asOf(m[1])));
    h.replaceWith(row);
    behind?.remove();
    n.headers += 1;
  }
  // NR-2: CARD_BOX's height.
  const BOX = 'box-sizing: border-box; ';
  for (const c of [...root.querySelectorAll('[data-strip-card-kind]')]) {
    const s = c.getAttribute('style') || '';
    if (!s.startsWith(BOX) || /(^|; )height:/.test(s)) fail(`a card box that is not NR-2's: ${s}`);
    c.setAttribute('style', `${BOX}height: 100%; ${s.slice(BOX.length)}`);
    n.boxes += 1;
  }
  // NR-1: the track's and the strip's flex.
  for (const t of [...root.querySelectorAll('[data-strip-track]')]) {
    if (t.getAttribute('style') !== styleText(doc, TRACK_NOW)) fail(`a track that is not NR-1's: ${t.getAttribute('style')}`);
    t.setAttribute('style', styleText(doc, TRACK_BEFORE));
    n.tracks += 1;
  }
  for (const s of [...root.querySelectorAll('[data-chart-read-strip]')]) {
    if (s.getAttribute('style') !== styleText(doc, STRIP_NOW)) fail(`a strip that is not NR-1's: ${s.getAttribute('style')}`);
    s.setAttribute('style', styleText(doc, STRIP_BEFORE));
    n.strips += 1;
  }
  // LT-1: the footer's row.
  for (const r of [...root.querySelectorAll('[data-levels-foot-row]')]) {
    if (r.getAttribute('style') !== styleText(doc, FOOT_ROW)) fail(`a footer row that is not LT-1's: ${r.getAttribute('style')}`);
    const [foot, agent, ...more] = [...r.children];
    if (!foot?.hasAttribute('data-levels-foot') || foot.getAttribute('style') !== styleText(doc, FOOT_NOW) || more.length > 0
      || (agent && (!agent.hasAttribute('data-levels-agent') || agent.getAttribute('style') !== styleText(doc, AGENT_NOW)))) fail('a footer row that holds more than LT-1 put in it');
    const back = [built(doc, 'span', [['data-levels-foot', 'true']], FOOT_BEFORE, foot.textContent)];
    if (agent) back.push(built(doc, 'span', [['data-levels-agent', 'true']], AGENT_BEFORE, agent.textContent));
    r.replaceWith(...back);
    n.footRows += 1;
  }
  // LT-1: "Below 1:1 at this close." — in the ratio's type; stacked, under the ratio's row (side by side it stayed in it).
  for (const b of [...root.querySelectorAll('[data-levels-below-one]')]) {
    const row = b.parentElement;
    if (b.getAttribute('style') !== styleText(doc, BELOW_ONE_NOW) || !row?.hasAttribute('data-levels-ratio-row')) fail('a "Below 1:1" that is not LT-1\'s');
    b.setAttribute('style', styleText(doc, RATIO));
    if (row.closest('[data-strip-card-kind="levels"]')?.getAttribute('data-levels-cols') !== '2') row.after(b);
    n.belowOnes += 1;
  }
  // RT1-1: the Rule chip's kept place.
  for (const s of [...root.querySelectorAll('[data-rule-slot]')]) {
    const pill = s.firstElementChild;
    const ok = s.tagName === 'SPAN' && s.getAttribute('aria-hidden') === 'true' && s.style.visibility === 'hidden' && s.children.length === 1
      && pill?.tagName === 'SPAN' && pill.textContent === C.ruleChip && s.parentElement?.lastElementChild === s && !s.querySelector('button, [tabindex]');
    if (!ok) fail('a Rule chip\'s place that is not RT1-1\'s');
    s.remove();
    n.slots += 1;
  }
  return n;
}
