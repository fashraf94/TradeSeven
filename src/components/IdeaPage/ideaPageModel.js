// src/components/IdeaPage/ideaPageModel.js
//
// THE IDEA'S PAGE, slice I1 — the page's pure model (spec V1.1, docs/specs/20261204_FILM_ROOM_IDEA_PAGE_RUNNING_STATE_SPEC_V1_1.md,
// with Amendments A and B). Three things, and nothing that draws:
//
//   the checker   checkIdeaView: the idea's view against Appendix A, rule by rule (C-1 to C-21 below). It never throws.
//   the reader    readIdeaView: the page's model. A field it does not know is ignored; a part with a problem is dropped
//                 and the rest is read (RP-10); while shakes are not measured, nothing about them is read (RP-9). It makes
//                 no string and no figure: every text it returns is the view's own, unchanged (RP-2).
//   the geometry  chartGeometry and pinGeometry: chart points and pins as positions in the chart's own box (RP-3, RP-7).
//
// PURE AND NODE-CLEAN. No React, no browser API, no import from api/, from src/components/CommandCenter/ or from
// src/screens/filmRoomV2/ (RP-13). The Practice Field's server tests import this module to check their own view
// (BUILD_RULES §4): its one import is the list of slot keys, a plain data module.
//
// THE RULES. Each is one row (or a group of rows) of Appendix A as Amendments A and B left it (Amendment B's rulings are
// named IB-n):
//   C-1   version is 1
//   C-2   state is one of the four (without it the view is not readable); and thesis.label is text (IB-6: a bad one drops
//         the thesis part alone)
//   C-3   slot is a slot key; place is 1
//   C-4   the head's words, desk, and the thesis's text, byline and date
//   C-5   each later thesis part: absent, or label + text
//   C-6   soFar: absent before the first close; else the figures or the waiting form, never both; the figures only when
//         the last close is final
//   C-7   shakesLive is a boolean; held as the state and shakesLive say; held.form agrees with the pins (IB-17)
//   C-8   chart: null before the first close; else its points, sessions, key, labels, and the line (only for an idea of
//         one name)
//   C-9   pins: a list of at most five, rising by from, each from and to the i of a point (a shake's: final points)
//   C-10  pinsLegend: exactly one entry per kind present in pins
//   C-11  noPins: sent when, and only when, there is a chart, shakes are live and pins is empty
//   C-12  nights: rising by i; a call night holds the book's call object; a failed or unchecked night holds a text
//   C-13  a pin's night is a place in the nights list, and that night's i is the pin's to (IB-20); where the nights part
//         fails its own rules, only that the night is a place, a whole number from 0 (Amendment D, IE-5)
//   C-14  names: a symbol, one of the eight states, and the sentence (a held name: its distance, or null); a bought-today
//         name's entry, text or null (IB-7)
//   C-15  foot: absent before the first close; else day, of, progress and the sessions-left line; with a chart, of is its
//         sessions, day is its last point's i, and progress is day / of as the book computes it (IB-18)
//   C-16  source is the book's chip
//   C-17  morePins: only with five pins, while shakes are live
//   C-18  nightLabels: the two labels
//   C-19  selling: { word, rest }, both text, while the idea is selling, and absent otherwise (IB-6)
//   C-20  with a chart, nights holds at least one night, and the newest night's i is the chart's last point's i (ID-29)
//   C-21  the chart key's asOf: text when the last point is not final and an earlier point is final, and absent otherwise
//         (Amendment D, IE-1)

import { PRACTICE_FIELD_SLOT_NAMES } from '../../data/practiceFieldSlots.js';

/** The view's version this module reads (Appendix A, version 1). */
export const IDEA_VIEW_VERSION = 1;
/** The idea's four states (Appendix A). */
export const IDEA_STATES = Object.freeze(['entering', 'bought_today', 'holding', 'selling']);
/** A name's eight states (Amendment A IA-12; bookView.js nameView, and groupOf for an entering name). */
export const NAME_STATES = Object.freeze(['entering', 'bought_today', 'held', 'line_hit', 'waiting', 'delisted', 'sold_line', 'sold']);
/** The pins' kinds, in the legend's order (spec §5: "Shook it · Sold at its line · Removed by a delisting"). */
export const PIN_KINDS = Object.freeze(['shake', 'sold_at_line', 'delisted']);
/** A night's three kinds (Appendix A). */
export const NIGHT_KINDS = Object.freeze(['call', 'failed', 'unchecked']);
/** The second mark's forms (Appendix A). */
export const HELD_FORMS = Object.freeze(['none', 'shaken']);
/** A call's two words (bookView.js callOf). */
export const CALL_KINDS = Object.freeze(['Hold', 'Exit']);
/** The thesis's later parts, in the order the page draws them (spec §4 item 8). */
export const THESIS_PARTS = Object.freeze(['observation', 'question', 'wrongIf', 'ifItWorks', 'ifItDoesnt', 'riskLimit']);
/** The most pins a view sends (RP-8). */
export const MAX_PINS = 5;

/**
 * The chart's box, in its own units (RP-7: an SVG with this viewBox, sized by CSS; it never measures itself). The
 * plot band runs between the paddings: x from padLeft to width less padRight, y from padTop to height less padBottom.
 */
export const CHART_BOX = Object.freeze({ width: 360, height: 150, padTop: 16, padRight: 12, padBottom: 16, padLeft: 12 });
/** The headroom above and below the values, as a share of their range. */
const HEADROOM = 0.08;
/**
 * The narrowest value range, in percent: a flat chart (every value zero) is widened to it, so nothing divides by zero.
 * The range always holds zero, so it is narrower than this only when no value reaches 1% either way.
 */
const MIN_SPAN = 1;

/** The states before the first close after buying: no marks, no chart, no foot. */
const BEFORE_FIRST_CLOSE = Object.freeze(['entering', 'bought_today']);
const beforeFirstClose = (state) => BEFORE_FIRST_CLOSE.includes(state);
/** The head's fields (Appendix A rows slot to source). */
const HEAD_WORDS = Object.freeze(['slotLabel', 'deskName', 'kind', 'subject', 'namesText']);

const isPlain = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.length > 0;
const isWhole = (v) => Number.isInteger(v);
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isFraction = (v) => isNumber(v) && v >= 0 && v <= 1;
const isDir = (v) => v === -1 || v === 0 || v === 1;

// ── THE CHECKER ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** A problem list that holds each { path, rule } once. */
function problemList() {
  const list = [];
  const seen = new Set();
  const bad = (path, rule) => {
    const key = `${rule} ${path}`;
    if (!seen.has(key)) { seen.add(key); list.push({ path, rule }); }
  };
  return { list, bad };
}

/**
 * The paths one part's checker finds at fault. A check that reads another part's field (IB-17, IB-18, IB-20) asks that
 * part's own checker first, and reads the field only when it passes its own rule: a malformed field drops its own part
 * and nothing else (RP-10).
 */
function failingPaths(check, v) {
  const { list, bad } = problemList();
  check(v, bad);
  return new Set(list.map((p) => p.path));
}

/** C-1, C-2: without these the view is not readable at all. */
function checkBase(view) {
  const { list, bad } = problemList();
  if (!isPlain(view)) { bad('', 'C-1'); return list; }
  if (view.version !== IDEA_VIEW_VERSION) bad('version', 'C-1');
  if (!IDEA_STATES.includes(view.state)) bad('state', 'C-2');
  return list;
}

/** The head: C-3, C-4 (its words and `desk`), C-16. */
function checkHead(v, bad) {
  if (!PRACTICE_FIELD_SLOT_NAMES.includes(v.slot)) bad('slot', 'C-3');
  // Appendix A and RP-18: "always 1 in version 1" (the spec wins over the prompt's "1 or more").
  if (v.place !== 1) bad('place', 'C-3');
  for (const k of HEAD_WORDS) if (!isText(v[k])) bad(k, 'C-4');
  if (!isText(v.desk)) bad('desk', 'C-4');
  if (!isText(v.source)) bad('source', 'C-16');
}

/** A figure: { label, text, sub, dir } (the first mark's) or { label, text, dir } (the chart key's). */
function checkFigure(f, path, rule, bad, withSub) {
  if (!isPlain(f)) { bad(path, rule); return; }
  if (!isText(f.label)) bad(`${path}.label`, rule);
  if (!isText(f.text)) bad(`${path}.text`, rule);
  if (withSub && !isText(f.sub)) bad(`${path}.sub`, rule);
  if (!isDir(f.dir)) bad(`${path}.dir`, rule);
}

/** The first mark: C-6. */
function checkSoFar(v, bad) {
  const s = v.soFar;
  if (beforeFirstClose(v.state)) { if (s !== undefined) bad('soFar', 'C-6'); return; }
  if (!isPlain(s)) { bad('soFar', 'C-6'); return; }
  if (!isText(s.label)) bad('soFar.label', 'C-6');
  const figures = s.gainOrLoss !== undefined || s.against !== undefined;
  if (s.waiting !== undefined) {
    if (figures) bad('soFar', 'C-6');
    else if (!isText(s.waiting)) bad('soFar.waiting', 'C-6');
    return;
  }
  // RP-6 and §4 item 2: when the last close isn't final, the reason takes the figures' place. Read only from a last
  // point that is plainly not final (final false, both values null): a malformed point is the chart's own problem (C-8),
  // so it does not drop the first mark too (RP-10).
  if (lastCloseNotFinal(v.chart)) bad('soFar', 'C-6');
  checkFigure(s.gainOrLoss, 'soFar.gainOrLoss', 'C-6', bad, true);
  checkFigure(s.against, 'soFar.against', 'C-6', bad, true);
}

/** Does the chart's last point say, in good form, that its close is not final? */
function lastCloseNotFinal(chart) {
  if (!isPlain(chart) || !Array.isArray(chart.points) || chart.points.length === 0) return false;
  const last = chart.points[chart.points.length - 1];
  return isPlain(last) && last.final === false && last.idea === null && last.context === null;
}

/** The second mark: C-7. */
function checkHeld(v, bad) {
  if (typeof v.shakesLive !== 'boolean') bad('shakesLive', 'C-7');
  if (v.shakesLive !== true || beforeFirstClose(v.state)) {
    if (v.held !== null) bad('held', 'C-7');
    return;
  }
  const h = v.held;
  if (!isPlain(h)) { bad('held', 'C-7'); return; }
  if (!isText(h.text)) bad('held.text', 'C-7');
  if (!HELD_FORMS.includes(h.form)) bad('held.form', 'C-7');
  // IB-17: the form agrees with the pins. `none` is no shake pin and no count of more; `shaken` is at least one of them.
  // Each side is read only where it is in good form (RP-10). A pin that is not an object of a known kind, or pins that
  // are not a list, cannot be told to be a shake or not; a count of more that fails C-17 is the chart's own problem. So
  // `none` fails beside a shake pin or a good count, and `shaken` fails only when every pin is known, none is a shake,
  // and no count is sent at all.
  else {
    const pins = Array.isArray(v.pins) ? v.pins : [];
    const shakePin = pins.some((p) => isPlain(p) && p.kind === 'shake');
    const pinsKnown = Array.isArray(v.pins) && pins.every((p) => isPlain(p) && PIN_KINDS.includes(p.kind));
    const more = v.morePins !== undefined;
    if (h.form === 'none' && (shakePin || (more && !failingPaths(checkChart, v).has('morePins')))) bad('held.form', 'C-7');
    if (h.form === 'shaken' && pinsKnown && !shakePin && !more) bad('held.form', 'C-7');
  }
}

/** The chart itself: C-8. Returns its points' indexes, and those of its final points (for the pins, C-9). */
function checkChartBody(v, bad) {
  const indexes = new Set();
  const finals = new Set();
  const c = v.chart;
  if (beforeFirstClose(v.state)) { if (c !== null) bad('chart', 'C-8'); return { indexes, finals }; }
  if (!isPlain(c)) { bad('chart', 'C-8'); return { indexes, finals }; }
  const sessionsOk = isWhole(c.sessions) && c.sessions > 0;
  if (!sessionsOk) bad('chart.sessions', 'C-8');
  // Whether each point passes C-8 whole: C-21 reads a point only where it does (RP-10).
  const pointOk = [];
  if (!Array.isArray(c.points) || c.points.length === 0) bad('chart.points', 'C-8');
  else {
    let prev = -1;
    for (let k = 0; k < c.points.length; k += 1) {
      const p = c.points[k];
      const at = `chart.points[${k}]`;
      let ok = true;
      const fault = (path) => { ok = false; bad(path, 'C-8'); };
      if (!isPlain(p)) { fault(at); pointOk.push(false); continue; }
      if (!(isWhole(p.i) && p.i > prev && (!sessionsOk || p.i <= c.sessions))) fault(`${at}.i`);
      if (isWhole(p.i)) { indexes.add(p.i); prev = Math.max(prev, p.i); }
      if (isWhole(p.i) && p.final === true) finals.add(p.i);
      if (p.final === true) {
        if (!isNumber(p.idea)) fault(`${at}.idea`);
        if (!isNumber(p.context)) fault(`${at}.context`);
      } else if (p.final === false) {
        if (p.idea !== null) fault(`${at}.idea`);
        if (p.context !== null) fault(`${at}.context`);
      } else fault(`${at}.final`);
      pointOk.push(ok);
    }
  }
  if (!isPlain(c.key)) bad('chart.key', 'C-8');
  else {
    checkFigure(c.key.idea, 'chart.key.idea', 'C-8', bad, false);
    checkFigure(c.key.context, 'chart.key.context', 'C-8', bad, false);
    checkAsOf(c, pointOk, bad);
  }
  if (!isPlain(c.labels)) bad('chart.labels', 'C-8');
  else for (const k of ['entry', 'today', 'review']) if (!isText(c.labels[k])) bad(`chart.labels.${k}`, 'C-8');
  if (c.line !== undefined) {
    // Appendix A: the level is for a one-name idea, "otherwise absent". A names field that is not a list is the names'
    // own problem (C-14), so it does not drop the chart too (RP-10).
    if (!isPlain(c.line) || (Array.isArray(v.names) && v.names.length > 1)) bad('chart.line', 'C-8');
    else {
      if (!isText(c.line.label)) bad('chart.line.label', 'C-8');
      if (!isNumber(c.line.at)) bad('chart.line.at', 'C-8');
    }
  }
  return { indexes, finals };
}

/**
 * The key's date: C-21 (Amendment D, IE-1). `asOf` is text exactly when the chart's last point is not final and an
 * earlier point is final, and absent otherwise; where it is sent at all it must be text. As C-20 does, each side is read
 * only where it passes its own rule (RP-10): the last point where it passes C-8 whole, and an earlier point as final only
 * where it passes C-8 whole. "No earlier point is final" is concluded only when every earlier point passes; otherwise
 * nothing is compared, and a malformed point stays the chart's own problem under C-8.
 */
function checkAsOf(c, pointOk, bad) {
  const asOf = c.key.asOf;
  if (asOf !== undefined && !isText(asOf)) { bad('chart.key.asOf', 'C-21'); return; }
  const k = pointOk.length - 1;
  if (k < 0 || !pointOk[k]) return;
  const earlier = c.points.slice(0, k);
  let want = null;
  if (c.points[k].final === true) want = false;
  else if (earlier.some((p, j) => pointOk[j] && p.final === true)) want = true;
  else if (pointOk.slice(0, k).every(Boolean)) want = false;
  if (want !== null && want !== (asOf !== undefined)) bad('chart.key.asOf', 'C-21');
}

/** The chart with its pins: C-8 to C-11, C-13, C-17. */
function checkChart(v, bad) {
  const { indexes, finals } = checkChartBody(v, bad);
  const live = v.shakesLive === true;
  const pins = v.pins;
  if (!Array.isArray(pins)) bad('pins', 'C-9');
  else {
    if (pins.length > MAX_PINS) bad('pins', 'C-9');
    // C-13 reads a pin's night against the nights only where the nights part passes its own rules (Amendment D, IE-5;
    // RP-10, as C-20 does): a nights part that fails is dropped whole by the reader, so a pin's night is then not read
    // against it at all, and the pins stay. The pin's own field, a place (a whole number from 0), is always checked.
    const nightsOk = Array.isArray(v.nights) && failingPaths(checkNights, v).size === 0;
    let prevFrom = -Infinity;
    for (let k = 0; k < pins.length; k += 1) {
      const p = pins[k];
      const at = `pins[${k}]`;
      if (!isPlain(p)) { bad(at, 'C-9'); continue; }
      if (!PIN_KINDS.includes(p.kind) || (p.kind === 'shake' && !live)) bad(`${at}.kind`, 'C-9');
      const fromOk = indexes.has(p.from);
      const toOk = indexes.has(p.to);
      // A shake's fact is a figure from its two closes, so both are final (RP-6). A sale or delisting may sit on any point.
      const shakeOn = (i) => p.kind !== 'shake' || finals.has(i);
      if (!fromOk || p.from < prevFrom || !shakeOn(p.from)) bad(`${at}.from`, 'C-9');
      if (!toOk || (fromOk && p.from > p.to) || !shakeOn(p.to)) bad(`${at}.to`, 'C-9');
      if (fromOk) prevFrom = Math.max(prevFrom, p.from);
      if (!isText(p.fact)) bad(`${at}.fact`, 'C-9');
      if (p.tag !== undefined && !isText(p.tag)) bad(`${at}.tag`, 'C-9');
      // The night is checked to be whole before it is compared: a value that cannot be compared stays this pin's problem.
      // Then, with nights that pass their own rules, it is a place in the list, and (IB-20) the night of the pin's `to`.
      if (p.night !== undefined && !(isWhole(p.night) && p.night >= 0)) bad(`${at}.night`, 'C-13');
      else if (p.night !== undefined && nightsOk && (p.night >= v.nights.length || v.nights[p.night].i !== p.to)) bad(`${at}.night`, 'C-13');
    }
  }
  const legend = v.pinsLegend;
  if (!Array.isArray(legend)) bad('pinsLegend', 'C-10');
  else {
    const present = PIN_KINDS.filter((kind) => Array.isArray(pins) && pins.some((p) => isPlain(p) && p.kind === kind));
    for (let k = 0; k < legend.length; k += 1) {
      const e = legend[k];
      if (!isPlain(e)) bad(`pinsLegend[${k}]`, 'C-10');
      else if (!isText(e.text)) bad(`pinsLegend[${k}].text`, 'C-10');
    }
    const kinds = legend.map((e) => (isPlain(e) ? e.kind : undefined));
    if (kinds.length !== present.length || kinds.some((kind, k) => kind !== present[k])) bad('pinsLegend', 'C-10');
  }
  const wantNoPins = isPlain(v.chart) && live && Array.isArray(pins) && pins.length === 0;
  if (wantNoPins ? !isText(v.noPins) : v.noPins !== undefined) bad('noPins', 'C-11');
  if (v.morePins !== undefined && !(isText(v.morePins) && live && Array.isArray(pins) && pins.length === MAX_PINS)) bad('morePins', 'C-17');
}

/** The book's call object (bookView.js callOf): C-12. */
function checkCall(c, path, bad) {
  if (!isPlain(c)) { bad(path, 'C-12'); return; }
  if (!CALL_KINDS.includes(c.kind)) bad(`${path}.kind`, 'C-12');
  for (const k of ['text', 'deskName', 'date']) if (!isText(c[k])) bad(`${path}.${k}`, 'C-12');
  if (c.notCarriedOut !== undefined && !(c.kind === 'Exit' && isText(c.notCarriedOut))) bad(`${path}.notCarriedOut`, 'C-12');
}

/** The nights: C-12, C-18, C-20. */
function checkNights(v, bad) {
  const nights = v.nights;
  // The newest night's i where it passes C-12 below, else null: C-20 reads it.
  let newestI = null;
  if (!Array.isArray(nights)) bad('nights', 'C-12');
  else {
    let prev = -1;
    for (let k = 0; k < nights.length; k += 1) {
      const n = nights[k];
      const at = `nights[${k}]`;
      if (!isPlain(n)) { bad(at, 'C-12'); continue; }
      const iOk = isWhole(n.i) && n.i > prev;
      if (!iOk) bad(`${at}.i`, 'C-12');
      if (iOk && k === nights.length - 1) newestI = n.i;
      if (isWhole(n.i)) prev = Math.max(prev, n.i);
      if (!isText(n.label)) bad(`${at}.label`, 'C-12');
      if (n.kind === 'call') {
        checkCall(n.call, `${at}.call`, bad);
        if (n.text !== undefined) bad(`${at}.text`, 'C-12');
      } else if (n.kind === 'failed' || n.kind === 'unchecked') {
        if (!isText(n.text)) bad(`${at}.text`, 'C-12');
        if (n.call !== undefined) bad(`${at}.call`, 'C-12');
      } else bad(`${at}.kind`, 'C-12');
    }
  }
  const labels = v.nightLabels;
  if (!isPlain(labels)) bad('nightLabels', 'C-18');
  else for (const k of ['call', 'last']) if (!isText(labels[k])) bad(`nightLabels.${k}`, 'C-18');
  // C-20 (ID-29): with a chart, the newest night is the night of the chart's last point. As the foot's IB-18 does, each
  // side is read only where it passes its own rule (RP-10): the chart where C-8 passes its root, its last point's i
  // under C-8, and the newest night's i under C-12 above. An empty list beside a chart fails outright. Only the chart's
  // body is read, never the pins' check, which reads this one for C-13, so the two make no cycle.
  const c = v.chart;
  if (!isPlain(c) || !Array.isArray(nights)) return;
  const chartBad = failingPaths(checkChartBody, v);
  if (chartBad.has('chart')) return;
  if (nights.length === 0) { bad('nights', 'C-20'); return; }
  const k = Array.isArray(c.points) ? c.points.length - 1 : -1;
  const last = k >= 0 ? c.points[k] : undefined;
  if (newestI !== null && isPlain(last) && !chartBad.has(`chart.points[${k}].i`) && newestI !== last.i) bad('nights', 'C-20');
}

/** A held or line-hit name's distance (Amendment A IA-1, IA-2): null, or { text, near, gauge } with the gauge from 0 to 1. */
function checkDistance(d, path, bad) {
  if (d === null) return;
  if (!isPlain(d)) { bad(path, 'C-14'); return; }
  if (!isText(d.text)) bad(`${path}.text`, 'C-14');
  if (typeof d.near !== 'boolean') bad(`${path}.near`, 'C-14');
  if (!isFraction(d.gauge)) bad(`${path}.gauge`, 'C-14');
}

/** The names: C-14. Only what the page reads is checked (IA-11): the symbol, the state and the sentence. */
function checkNames(v, bad) {
  const names = v.names;
  if (!Array.isArray(names) || names.length === 0) { bad('names', 'C-14'); return; }
  for (let k = 0; k < names.length; k += 1) {
    const n = names[k];
    const at = `names[${k}]`;
    if (!isPlain(n)) { bad(at, 'C-14'); continue; }
    if (!isText(n.symbol)) bad(`${at}.symbol`, 'C-14');
    if (!NAME_STATES.includes(n.state)) { bad(`${at}.state`, 'C-14'); continue; }
    if (n.state !== 'held' && !isText(n.text)) bad(`${at}.text`, 'C-14');
    if (n.state === 'held' || n.state === 'line_hit') checkDistance(n.distance, `${at}.distance`, bad);
    // IB-7: the page draws a bought-today name's entry, so it is checked: the book's price text, or null.
    if (n.state === 'bought_today' && !(n.entry === null || isText(n.entry))) bad(`${at}.entry`, 'C-14');
  }
}

/** The thesis's own heading, text, byline and date: C-2 (its heading, as Amendment B files it) and C-4. */
function checkThesis(v, bad) {
  const t = v.thesis;
  if (!isPlain(t)) { bad('thesis', 'C-4'); return; }
  if (!isText(t.label)) bad('thesis.label', 'C-2');
  if (!isText(t.text)) bad('thesis.text', 'C-4');
  if (!(t.byline === null || isText(t.byline))) bad('thesis.byline', 'C-4');
  if (!(t.date === null || isText(t.date))) bad('thesis.date', 'C-4');
}

/** One later thesis part: C-5. (A thesis that is not an object is the thesis's own problem, C-4.) */
function checkThesisPart(v, key, bad) {
  if (!isPlain(v.thesis) || v.thesis[key] === undefined) return;
  const p = v.thesis[key];
  const at = `thesis.${key}`;
  if (!isPlain(p)) { bad(at, 'C-5'); return; }
  if (!isText(p.label)) bad(`${at}.label`, 'C-5');
  if (!isText(p.text)) bad(`${at}.text`, 'C-5');
}

/** The foot: C-15. */
function checkFoot(v, bad) {
  const f = v.foot;
  if (beforeFirstClose(v.state)) { if (f !== undefined) bad('foot', 'C-15'); return; }
  if (!isPlain(f)) { bad('foot', 'C-15'); return; }
  const ofOk = isWhole(f.of) && f.of >= 1;
  if (!ofOk) bad('foot.of', 'C-15');
  const dayOk = isWhole(f.day) && f.day >= 0 && (!ofOk || f.day <= f.of);
  if (!dayOk) bad('foot.day', 'C-15');
  const progressOk = isFraction(f.progress);
  if (!progressOk) bad('foot.progress', 'C-15');
  if (!isText(f.text)) bad('foot.text', 'C-15');
  // IB-18: with a chart, the foot agrees with it. A figure is compared only when it and the chart's figure each pass
  // their own rule: a malformed figure drops its own part alone (RP-10), the chart's by C-8 and the foot's above.
  const c = v.chart;
  if (!isPlain(c)) return;
  const chartBad = failingPaths(checkChartBody, v);
  if (ofOk && !chartBad.has('chart.sessions') && f.of !== c.sessions) bad('foot', 'C-15');
  const k = Array.isArray(c.points) ? c.points.length - 1 : -1;
  const last = k >= 0 ? c.points[k] : undefined;
  if (dayOk && isPlain(last) && !chartBad.has(`chart.points[${k}].i`) && f.day !== last.i) bad('foot', 'C-15');
  // As the book computes it (bookView.js groupOf: day / sessions, its length at least 1 here), compared exactly.
  if (dayOk && ofOk && progressOk && f.progress !== f.day / f.of) bad('foot', 'C-15');
}

/** The selling line: C-19 (IB-6). The book's { word, rest } while the idea is selling, and absent otherwise. */
function checkSelling(v, bad) {
  const s = v.selling;
  if (v.state !== 'selling') { if (s !== undefined) bad('selling', 'C-19'); return; }
  if (!isPlain(s)) { bad('selling', 'C-19'); return; }
  if (!isText(s.word)) bad('selling.word', 'C-19');
  if (!isText(s.rest)) bad('selling.rest', 'C-19');
}

/**
 * The page's parts, each with its checker (the reader drops a part whose checker finds a problem). In the page's order;
 * each later thesis part is a part of its own.
 */
const PARTS = Object.freeze([
  ['head', checkHead],
  ['selling', checkSelling],
  ['soFar', checkSoFar],
  ['held', checkHeld],
  ['chart', checkChart],
  ['names', checkNames],
  ['nights', checkNights],
  ['thesis', checkThesis],
  ...THESIS_PARTS.map((key) => [key, (v, bad) => checkThesisPart(v, key, bad)]),
  ['foot', checkFoot],
]);

/** Each part's problems, in the page's order. */
function partProblems(view) {
  return PARTS.map(([part, check]) => {
    const { list, bad } = problemList();
    check(view, bad);
    return [part, list];
  });
}

/**
 * CHECK A VIEW against Appendix A (as Amendments A and B left it). Returns { ok, problems }, each problem { path, rule }: the
 * field's path ("pins[2].night", "" for the view itself) and the rule it broke. A view whose version or state fails is
 * checked no further: every other rule depends on them. Never throws.
 */
export function checkIdeaView(view) {
  try {
    const base = checkBase(view);
    if (base.length > 0) return { ok: false, problems: base };
    const problems = partProblems(view).flatMap(([, list]) => list);
    return { ok: problems.length === 0, problems };
  } catch {
    return { ok: false, problems: [{ path: '', rule: 'C-1' }] };
  }
}

// ── THE READER ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * RP-9: while shakes are not measured (shakesLive anything but true), the view as the page may read it: no second mark,
 * no shake pin and no shake in the legend, no "nothing has shaken it" line and no count of more shakes — whatever the view
 * sent. A sale and a delisting stay. The view itself is not changed.
 */
function withoutShakeClaims(view) {
  const out = { ...view, held: null };
  delete out.noPins;
  delete out.morePins;
  if (Array.isArray(view.pins)) out.pins = view.pins.filter((p) => !(isPlain(p) && p.kind === 'shake'));
  if (Array.isArray(view.pinsLegend)) out.pinsLegend = view.pinsLegend.filter((e) => !(isPlain(e) && e.kind === 'shake'));
  return out;
}

// Each part's known fields, copied as the view sent them (a field the page does not know is left behind, RP-10).
const copyFigure = (f, withSub) => (withSub
  ? { label: f.label, text: f.text, sub: f.sub, dir: f.dir }
  : { label: f.label, text: f.text, dir: f.dir });
const copySoFar = (s) => (s.waiting !== undefined
  ? { label: s.label, waiting: s.waiting }
  : { label: s.label, gainOrLoss: copyFigure(s.gainOrLoss, true), against: copyFigure(s.against, true) });
const copyChart = (c) => ({
  points: c.points.map((p) => ({ i: p.i, idea: p.idea, context: p.context, final: p.final })),
  sessions: c.sessions,
  key: { idea: copyFigure(c.key.idea, false), context: copyFigure(c.key.context, false), asOf: c.key.asOf === undefined ? null : c.key.asOf },
  labels: { entry: c.labels.entry, today: c.labels.today, review: c.labels.review },
  line: c.line === undefined ? null : { label: c.line.label, at: c.line.at },
});
const copyPin = (p) => ({
  kind: p.kind, from: p.from, to: p.to, fact: p.fact,
  tag: p.tag === undefined ? null : p.tag,
  night: p.night === undefined ? null : p.night,
});
const copyDistance = (d) => (d === null ? null : { text: d.text, near: d.near, gauge: d.gauge });
const copyName = (n) => ({
  symbol: n.symbol,
  state: n.state,
  text: n.state === 'held' ? null : n.text,
  distance: n.state === 'held' || n.state === 'line_hit' ? copyDistance(n.distance) : null,
  entry: n.state === 'bought_today' ? n.entry : null,
});
const copyCall = (c) => ({
  kind: c.kind, text: c.text, deskName: c.deskName, date: c.date,
  notCarriedOut: c.notCarriedOut === undefined ? null : c.notCarriedOut,
});
const copyNight = (n) => ({
  i: n.i, label: n.label, kind: n.kind,
  call: n.kind === 'call' ? copyCall(n.call) : null,
  text: n.kind === 'call' ? null : n.text,
});

/**
 * READ A VIEW into the page's model.
 *   Not readable (its version fails C-1, or its state C-2): { readable: false, problems }.
 *   Otherwise { readable: true, problems, page }. `problems` are those of the parts it dropped. `page` holds, in the page's
 *   order: state; head; selling (the selling line); soFar (the first mark); held (the second mark); chart, pins,
 *   pinsLegend, morePins and noPins (the chart with its pins, one part); names; nights and nightLabels (one part); thesis;
 *   thesisParts (each later part on its own); foot. A dropped or absent part reads null (the pins as empty lists); an
 *   absent pin tag, pin night, exit note or key date (asOf) reads null, and so does the entry of a name that is not
 *   bought today.
 * Every string in `page` is a string of the view, unchanged; every number is the view's own. Never throws: a view that
 * cannot be read through at all is not readable ({ path: '', rule: 'C-1' }), as the checker says.
 */
export function readIdeaView(view) {
  try {
    return readChecked(view);
  } catch {
    return { readable: false, problems: [{ path: '', rule: 'C-1' }] };
  }
}

function readChecked(view) {
  const base = checkBase(view);
  if (base.length > 0) return { readable: false, problems: base };
  const seen = view.shakesLive === true ? view : withoutShakeClaims(view);
  const problems = [];
  const ok = {};
  for (const [part, list] of partProblems(seen)) {
    ok[part] = list.length === 0;
    problems.push(...list);
  }
  const chartOk = ok.chart;
  const page = {
    state: seen.state,
    head: ok.head ? {
      slot: seen.slot, place: seen.place, slotLabel: seen.slotLabel, desk: seen.desk, deskName: seen.deskName,
      kind: seen.kind, subject: seen.subject, namesText: seen.namesText, source: seen.source,
    } : null,
    selling: ok.selling && seen.selling !== undefined ? { word: seen.selling.word, rest: seen.selling.rest } : null,
    soFar: ok.soFar && seen.soFar !== undefined ? copySoFar(seen.soFar) : null,
    held: ok.held && seen.held !== null ? { text: seen.held.text, form: seen.held.form } : null,
    chart: chartOk && seen.chart !== null ? copyChart(seen.chart) : null,
    pins: chartOk ? seen.pins.map(copyPin) : [],
    pinsLegend: chartOk ? seen.pinsLegend.map((e) => ({ kind: e.kind, text: e.text })) : [],
    morePins: chartOk && seen.morePins !== undefined ? seen.morePins : null,
    noPins: chartOk && seen.noPins !== undefined ? seen.noPins : null,
    names: ok.names ? seen.names.map(copyName) : null,
    nights: ok.nights ? seen.nights.map(copyNight) : null,
    nightLabels: ok.nights ? { call: seen.nightLabels.call, last: seen.nightLabels.last } : null,
    thesis: ok.thesis ? { label: seen.thesis.label, text: seen.thesis.text, byline: seen.thesis.byline, date: seen.thesis.date } : null,
    thesisParts: Object.fromEntries(THESIS_PARTS.map((key) => {
      const p = isPlain(seen.thesis) ? seen.thesis[key] : undefined;
      return [key, ok[key] && p !== undefined ? { label: p.label, text: p.text } : null];
    })),
    foot: ok.foot && seen.foot !== undefined ? { day: seen.foot.day, of: seen.foot.of, progress: seen.foot.progress, text: seen.foot.text } : null,
  };
  return { readable: true, problems, page };
}

// ── THE GEOMETRY ────────────────────────────────────────────────────────────────────────────────────────────────────

const PLOT_LEFT = CHART_BOX.padLeft;
const PLOT_WIDTH = CHART_BOX.width - CHART_BOX.padLeft - CHART_BOX.padRight;
const PLOT_TOP = CHART_BOX.padTop;
const PLOT_HEIGHT = CHART_BOX.height - CHART_BOX.padTop - CHART_BOX.padBottom;

/**
 * The chart's two scales. x: a session index from 0 to `sessions` across the plot band. y: one range for both lines —
 * every value of a final point, zero, and the line's level — with a little headroom. The values are divided by their
 * largest size (at least 1) first, so no sum or difference below can overflow, whatever finite values the view holds.
 */
function scalesOf(chart) {
  const values = [0];
  for (const p of chart.points) if (p.final === true) values.push(p.idea, p.context);
  if (isPlain(chart.line)) values.push(chart.line.at);
  // One pass, not a spread into Math.max: a spread of every value into one call runs out of stack on a long list.
  let size = 1;
  let least = values[0];
  let most = values[0];
  for (const value of values) {
    size = Math.max(size, Math.abs(value));
    least = Math.min(least, value);
    most = Math.max(most, value);
  }
  let lo = least / size;
  let hi = most / size;
  if (hi - lo < MIN_SPAN / size) {
    const mid = lo / 2 + hi / 2;
    lo = mid - MIN_SPAN / size / 2;
    hi = mid + MIN_SPAN / size / 2;
  }
  const room = (hi - lo) * HEADROOM;
  lo -= room;
  hi += room;
  const x = (i) => PLOT_LEFT + (i / chart.sessions) * PLOT_WIDTH;
  const y = (value) => PLOT_TOP + ((hi - value / size) / (hi - lo)) * PLOT_HEIGHT;
  return { x, y };
}

/**
 * THE CHART'S POSITIONS, in the box's units, for a chart the checker passes (the reader's page.chart, or a view's chart).
 *   idea, context   each line as runs of final points, [[{ i, x, y }]]: a run never reaches, leaves or crosses a point
 *                   that is not final (spec §4: no line runs to it or from it). A run may be a single point.
 *   hollow          each point that is not final, { i, x, y }, on the zero level
 *   zeroY           the zero level; line: { y } for the one-name idea's level, or null
 *   startX, endX    index 0 and index `sessions`: the two paddings. todayX: the last point's index; past it, empty space
 * Null for no chart. Every number is finite.
 */
export function chartGeometry(chart) {
  if (!isPlain(chart) || !Array.isArray(chart.points) || chart.points.length === 0) return null;
  const { x, y } = scalesOf(chart);
  const idea = [];
  const context = [];
  const hollow = [];
  let run = null;
  for (const p of chart.points) {
    if (p.final === true) {
      if (run === null) { run = { idea: [], context: [] }; idea.push(run.idea); context.push(run.context); }
      run.idea.push({ i: p.i, x: x(p.i), y: y(p.idea) });
      run.context.push({ i: p.i, x: x(p.i), y: y(p.context) });
    } else {
      run = null;
      hollow.push({ i: p.i, x: x(p.i), y: y(0) });
    }
  }
  return {
    box: CHART_BOX,
    idea,
    context,
    hollow,
    zeroY: y(0),
    line: isPlain(chart.line) ? { y: y(chart.line.at) } : null,
    startX: x(0),
    endX: x(chart.sessions),
    todayX: x(chart.points[chart.points.length - 1].i),
  };
}

/**
 * EACH PIN'S POSITION on the idea's line (spec §4 item 4: "The pins, on the idea's line"). x at the middle of `from` and
 * `to` (fromX and toX at its two ends). y where the drawn idea line passes that x: on a final point there, or on the
 * straight stretch between two final points of one run. Where no drawn line passes that x (between runs, or past the
 * last final close), y is the idea's value at the last final point at or before `to`, or the zero level when there is
 * none. In the pins' order.
 * Pass the reader's page.pins and page.chart: a view's own pins may hold the shake claims the reader removes (RP-9).
 */
export function pinGeometry(pins, chart) {
  if (!Array.isArray(pins) || !isPlain(chart) || !Array.isArray(chart.points) || chart.points.length === 0) return [];
  const { x, y } = scalesOf(chart);
  return pins.map((pin) => {
    const middle = pin.from / 2 + pin.to / 2;
    let onLine = lineYAt(chart.points, middle, y);
    if (onLine === null) {
      let at = null;
      for (const p of chart.points) if (p.final === true && p.i <= pin.to) at = p;
      onLine = at === null ? y(0) : y(at.idea);
    }
    return { x: x(middle), y: onLine, fromX: x(pin.from), toX: x(pin.to) };
  });
}

/**
 * The drawn idea line's y at session index `at`, or null where no run passes it. A run joins neighbouring final points
 * of the list (chartGeometry); between two of them the line is straight, so y is taken between their two y positions
 * (each already inside the box, so nothing overflows).
 */
function lineYAt(points, at, y) {
  let before = null;
  for (const p of points) {
    if (p.final === true) {
      if (p.i === at) return y(p.idea);
      if (before !== null && before.i < at && at < p.i) {
        const from = y(before.idea);
        return from + (y(p.idea) - from) * ((at - before.i) / (p.i - before.i));
      }
      before = p;
    } else before = null;
  }
  return null;
}

// ── THE PINS AND THE NIGHTS ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * The pin selected on opening (spec §4 item 4): the greatest `to`, the later in the list on a tie. −1 for none.
 * Pass the reader's page.pins (see pinGeometry).
 */
export function openingPin(pins) {
  if (!Array.isArray(pins)) return -1;
  let best = -1;
  for (let k = 0; k < pins.length; k += 1) {
    if (isPlain(pins[k]) && isNumber(pins[k].to) && (best < 0 || pins[k].to >= pins[best].to)) best = k;
  }
  return best;
}

/** The night a pin points to (its place in the nights list, Amendment A IA-5), or null. */
export function nightOf(pin, nights) {
  if (!isPlain(pin) || !Array.isArray(nights)) return null;
  const k = pin.night;
  return isWhole(k) && k >= 0 && k < nights.length ? nights[k] : null;
}

/** The newest night (spec §4 item 7), or null. */
export function lastNight(nights) {
  return Array.isArray(nights) && nights.length > 0 ? nights[nights.length - 1] : null;
}

/** Is the pin's night the newest one? Then "Last night" is not drawn twice (spec §4 item 7). */
export function repeatsLastNight(pin, nights) {
  const night = nightOf(pin, nights);
  return night !== null && night === lastNight(nights);
}
