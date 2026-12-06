// src/components/Research/ChartRead/strip.js
//
// The Chart view's read — THE RULE STRIP'S MODEL (build prompt of 3 Dec 2026, ST-2 – ST-8; CL-2). One pure function
// turns the read into the strip's cards and its tabs, so the strip holds no logic of its own and every case is a row:
//
//   cards  the read; each rule of each group, in the checks' order (CR-3); outside an uptrend (ST-3) the uptrend's
//          three rules and then one card, "Entry patterns · not read". (The setup's levels card is appended by the
//          caller where it exists: it is not this module's.)
//   tabs   Read · Uptrend {n} of 3 · Pullback {n} of 2 · Stretch {n} of 1 · Breakout {n} of 2 (ST-4); outside an
//          uptrend the three pattern tabs read "not read", dimmed, and go to the not-read card.
//
// A card lights marks (ST-7): the read card by its state (READ_CARD_LIGHTS), a rule card its own marks, the not-read
// card none — only marks that exist. Every word comes from chartReadCopy.js through checksOf / readLineOf; a rule card's
// "Not met" line is chosen from the record's own two sides (equal → the "at" wording, RD-7). Pure: no React, no clock.

import { checksOf, uptrendRows } from './chartRead.js';
import { CHART_READ_COPY as C, RULE_SET_COPY } from './chartReadCopy.js';
import { ruleSetOf } from './marks.js';
import { dayLabel } from './format.js';

/** ST-7: the marks the read card lights, by the read's state. */
export const READ_CARD_LIGHTS = Object.freeze({
  valid_pullback: Object.freeze([1, 4]),
  valid_breakout: Object.freeze([5]),
  extended: Object.freeze([1, 7]),
  no_setup: Object.freeze([1, 5]),
  regime: Object.freeze([1, 2, 3]),
});

/** The groups in the checks' order (CR-3), with their tab keys. */
export const STRIP_GROUPS = Object.freeze(['uptrend', 'pullback_resume', 'stretch', 'breakout']);

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const checkOf = (read, id) => (Array.isArray(read?.checks) ? read.checks.find((c) => c && c.id === id) : undefined) || {};
const CHECK_IDS = Object.freeze({ touch: 'pullback_touch', pullbackClose: 'pullback_close', extension: 'extension', breakoutClose: 'breakout_close', volumeFloor: 'breakout_volume' });

/** The record's own two sides of a rule (numbers, unrounded), for the "at" wording. */
function rawSides(read, key) {
  if (CHECK_IDS[key]) { const c = checkOf(read, CHECK_IDS[key]); return [c.lhs, c.rhs]; }
  const r = (uptrendRows(read) || []).find((x) => x.key === key);
  return r ? [r.lhs, r.rhs] : [null, null];
}

/** ST-2: the line a rule card shows when the record says it was not met — or null (met, unmeasured, not present). */
export function notMetLine(read, key, result) {
  if (result !== 'fail') return null;
  const words = RULE_SET_COPY[ruleSetOf(read)]?.rows?.[key];
  if (!words?.notMet) return null;
  const [lhs, rhs] = rawSides(read, key);
  return words.notMetAt && isNum(lhs) && isNum(rhs) && lhs === rhs ? words.notMetAt : words.notMet;
}

/**
 * The strip's cards and tabs for a read that shows its checks; null otherwise (a quiet state shows no strip, ST-14).
 * @param {object} body  the route's answer
 * @param {object} line  readLineOf's line for that answer (its state, marks and words)
 * @returns {{ cards: object[], tabs: object[] } | null}
 */
export function stripOf(body, line) {
  if (!line || line.hasChecks !== true) return null;
  const model = checksOf(body);
  if (!model) return null;
  const read = body.read;
  const words = RULE_SET_COPY[ruleSetOf(read)];
  const exist = new Set(line.marks.map((m) => m.n));
  const lights = (ns) => ns.filter((n) => exist.has(n));
  const notRead = line.state === 'regime';
  const groups = model.groups.filter((g) => STRIP_GROUPS.includes(g.key) && (!notRead || g.key === 'uptrend'));
  const total = groups.reduce((n, g) => n + g.rows.length, 0);

  const cards = [{
    kind: 'read', key: 'read', group: 'read', name: C.readCardName, tag: C.edgeRead,
    // NR-2 (build prompt of 5 Dec 2026): one header line — the basis and the record's close; the behind line (FX-3) under it,
    // in its own words, only while the record is behind.
    header: typeof read.session === 'string' && dayLabel(read.session) ? C.readHeader(dayLabel(read.session)) : line.eyebrow,
    behind: read.behind === true ? line.asOf : null,
    change: line.change, glyph: line.glyph, lead: line.lead, rest: line.rest,
    second: line.second, notes: line.notes, lit: lights(READ_CARD_LIGHTS[line.state] || []),
  }];
  let k = 0;
  for (const g of groups) {
    for (const r of g.rows) {
      k += 1;
      cards.push({
        kind: 'rule', key: r.key, group: g.key, name: r.name, tag: String(k),
        place: C.cardPlace(k, total, g.title), result: r.result, sides: r.sides,
        def: words.rows[r.key]?.card ?? r.def, notMet: notMetLine(read, r.key, r.result),
        marks: r.marks, lit: r.marks,
      });
    }
  }
  if (notRead) cards.push({ kind: 'notRead', key: 'notRead', group: 'patterns', name: C.notReadTitle, tag: C.edgeMore, title: C.notReadTitle, body: C.notReadBody, lit: [] });

  const indexOf = (group) => cards.findIndex((c) => c.group === group);
  const tabs = [{ key: 'read', label: C.tabs.read, sub: null, dim: false, index: 0 }];
  for (const key of STRIP_GROUPS) {
    const g = model.groups.find((x) => x.key === key);
    if (notRead && key !== 'uptrend') {
      tabs.push({ key, label: C.tabs[key], sub: C.notReadTab, dim: true, index: indexOf('patterns') });
      continue;
    }
    if (!g) continue;
    // ST-4: "{n} of {total}" for every group that was read — a valid read's other pattern too (its column says "not
    // present"; its tab counts as the letter says), n from the record's own results (its rows read 'quiet' there).
    const passed = (r) => (g.quiet ? (CHECK_IDS[r.key] ? checkOf(read, CHECK_IDS[r.key]).result === true : false) : r.result === 'pass');
    tabs.push({ key, label: C.tabs[key], sub: C.groupCount(g.rows.filter(passed).length, g.rows.length), dim: false, index: indexOf(key) });
  }
  return { cards, tabs };
}

/** The tab a card belongs to (ST-4: the shown card's tab is marked): its group's, the not-read card's first pattern tab. */
export function tabOfCard(strip, index) {
  const card = strip?.cards?.[index];
  if (!card) return null;
  if (card.group === 'patterns') return strip.tabs.find((t) => t.index === index)?.key ?? null;
  return strip.tabs.find((t) => t.key === card.group)?.key ?? null;
}
