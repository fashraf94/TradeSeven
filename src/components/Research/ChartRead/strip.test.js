// src/components/Research/ChartRead/strip.test.js
//
// The Chart view's read — THE RULE STRIP'S MODEL (build prompt of 3 Dec 2026, ST-2 – ST-4, ST-7, ST-14; CL-2). Every
// state from a record made by the store's own evaluator. The cards in the checks' order with their place, sides and
// one-line definitions taken from the checks themselves (one source); outside an uptrend the uptrend's three rules
// and then "Entry patterns · not read"; the tabs with their counts and the card each one opens; what each card
// lights; the "Not met" line chosen from the record's own two sides at full precision.

import { describe, it, expect, beforeAll } from 'vitest';
import { STATE_ROWS, bodyFor } from './__fixtures__/chartReadRecords.js';
import { readLineOf, checksOf } from './chartRead.js';
import { RULE_SET_COPY, CHART_READ_COPY as C } from './chartReadCopy.js';
import { stripOf, notMetLine, tabOfCard, READ_CARD_LIGHTS, STRIP_GROUPS } from './strip.js';
import { dayLabel } from './format.js';

const SESSION = '2026-11-17';
const B = {};
beforeAll(async () => {
  for (const s of Object.keys(STATE_ROWS)) B[s] = await bodyFor(s, { session: SESSION });
});
const clone = (x) => structuredClone(x);
const strip = (k) => stripOf(B[k], readLineOf(B[k]));
const W = RULE_SET_COPY['tf-setup-v1'].rows;
const CHECKED = ['VALID_PULLBACK', 'VALID_BREAKOUT', 'NO_SETUP', 'EXTENDED', 'NO_ADJUSTMENT', 'PULLBACK_NO_V', 'EXTENDED_BREAKOUT'];
const REGIMES = ['REGIME_A', 'REGIME_B', 'REGIME_C', 'REGIME_AB', 'REGIME_AC', 'REGIME_BC', 'REGIME_ABC_FLAT', 'DOWNTREND'];

describe('ST-14: a quiet state, a refused record or no line — no strip at all', () => {
  it('unknown and refused records; a line without checks; no line', () => {
    for (const k of ['UNKNOWN_V', 'SPLIT']) expect(strip(k), k).toBeNull();
    expect(stripOf(B.VALID_PULLBACK, { ...readLineOf(B.VALID_PULLBACK), hasChecks: false })).toBeNull();
    expect(stripOf(B.VALID_PULLBACK, null)).toBeNull();
  });
  it('every state the fixtures hold is either checked (a strip) or quiet (none) — no third kind', () => {
    for (const k of Object.keys(STATE_ROWS)) {
      const l = readLineOf(B[k]);
      expect(strip(k) === null, k).toBe(l.hasChecks !== true);
    }
  });
});

describe('ST-2: the cards — the read, then each rule of each group in the checks\' order (CR-3)', () => {
  it('valid · Pullback: the read and the eight rules, in order, each with its place among all eight', () => {
    const s = strip('VALID_PULLBACK');
    expect(s.cards.map((c) => c.key)).toEqual(['read', 'closeAboveFast', 'fastAboveSlow', 'slowRising', 'touch', 'pullbackClose', 'extension', 'breakoutClose', 'volumeFloor']);
    expect(s.cards.slice(1).map((c) => c.place)).toEqual([
      '1 of 8 · The uptrend', '2 of 8 · The uptrend', '3 of 8 · The uptrend',
      '4 of 8 · Pullback and Resume', '5 of 8 · Pullback and Resume', '6 of 8 · The stretch guard',
      '7 of 8 · Trend Breakout', '8 of 8 · Trend Breakout',
    ]);
  });
  it('one source: each rule card\'s name, result, sides and marks are the checks\' own row, for every checked state', () => {
    for (const k of [...CHECKED, ...REGIMES]) {
      const model = checksOf(B[k]);
      const rows = model.groups.filter((g) => STRIP_GROUPS.includes(g.key)).flatMap((g) => g.rows.map((r) => ({ ...r, group: g.key })));
      const cards = strip(k).cards.filter((c) => c.kind === 'rule');
      const want = readLineOf(B[k]).state === 'regime' ? rows.filter((r) => r.group === 'uptrend') : rows;
      expect(cards.map((c) => [c.key, c.group, c.name, c.result, c.sides, c.marks]), k).toEqual(want.map((r) => [r.key, r.group, r.name, r.result, r.sides, r.marks]));
    }
  });
  it('a rule card\'s one-line definition: the card wording where the rule set has one (the uptrend\'s), else the row\'s own', () => {
    const s = strip('VALID_PULLBACK');
    const def = (key) => s.cards.find((c) => c.key === key).def;
    expect(def('closeAboveFast')).toBe('The last close sits above the 20-day average.');
    expect(def('fastAboveSlow')).toBe('The shorter average sits above the longer one.');
    expect(def('slowRising')).toBe('The 50-day is higher than it was five sessions ago.');
    for (const key of ['touch', 'pullbackClose', 'extension', 'breakoutClose', 'volumeFloor']) expect(def(key), key).toBe(W[key].def);
  });
  // NR-2 (build prompt of 5 Dec 2026): the eyebrow and the date make one header line, `Daily · unadjusted · {day} close`;
  // the behind line (FX-3) keeps its own words on a line of its own, only while the record is behind.
  it('the read card carries the line\'s own words — one header line (NR-2), change, glyph, lead, complication', () => {
    for (const k of [...CHECKED, ...REGIMES]) {
      const l = readLineOf(B[k]);
      const r = strip(k).cards[0];
      expect([r.kind, r.change, r.glyph, r.lead, r.rest, r.second, r.notes], k).toEqual(['read', l.change, l.glyph, l.lead, l.rest, l.second, l.notes]);
      expect(r.header, k).toBe(`Daily · unadjusted · ${dayLabel(B[k].read.session)} close`);
      expect(r.behind, k).toBe(B[k].read.behind === true ? l.asOf : null);
      expect('eyebrow' in r || 'asOf' in r, k).toBe(false);
    }
  });
  // The honesty sweep (build prompt of 5 Dec 2026) over NR-2's new line: the Read card's header, and its behind line where
  // the record is behind, in every state.
  it('honesty: the Read card\'s header (NR-2) and its behind line say none of will, likely, should, buy, sell, odds, win, live, guaranteed or recommend, in any state', () => {
    const words = /\b(will|likely|should|buy|sell|odds|win|live|guaranteed|recommend)\b/i;
    const lines = [];
    for (const k of [...CHECKED, ...REGIMES]) {
      const r = strip(k).cards[0];
      lines.push(r.header, ...(r.behind ? [r.behind] : []));
    }
    expect(lines.length).toBeGreaterThanOrEqual([...CHECKED, ...REGIMES].length);
    for (const s of lines) {
      expect(typeof s, String(s)).toBe('string');
      expect(words.test(s), s).toBe(false);
    }
  });
  it('a failed rule shows its "Not met" line; a passed, quiet or unknown one shows none', () => {
    for (const k of [...CHECKED, ...REGIMES]) {
      for (const c of strip(k).cards.filter((x) => x.kind === 'rule')) {
        if (c.result === 'fail') expect(c.notMet, `${k} ${c.key}`).toMatch(/^Not met: .+\. It is met by .+\.$/);
        else expect(c.notMet, `${k} ${c.key}`).toBeNull();
      }
    }
    expect(strip('REGIME_A').cards.find((c) => c.key === 'closeAboveFast').notMet).toBe('Not met: the close is below the 20-day. It is met by a close above it.');
  });
});

describe('ST-3: not in an uptrend — the uptrend\'s three rules, then "Entry patterns · not read"', () => {
  it('every not-in-an-uptrend state: five cards, the last the not-read card in its own words', () => {
    for (const k of REGIMES) {
      const s = strip(k);
      expect(s.cards.map((c) => c.key), k).toEqual(['read', 'closeAboveFast', 'fastAboveSlow', 'slowRising', 'notRead']);
      expect(s.cards.slice(1, 4).map((c) => c.place), k).toEqual(['1 of 3 · The uptrend', '2 of 3 · The uptrend', '3 of 3 · The uptrend']);
      const nr = s.cards[4];
      expect([nr.kind, nr.title, nr.body, nr.lit], k).toEqual(['notRead', 'Entry patterns · not read', 'Entry patterns are read only in an uptrend. Not read is not a fail.', []]);
      expect(nr.result, k).toBeUndefined(); // never a pass or a fail: no glyph to draw
    }
  });
  it('the three pattern tabs read "not read", dimmed, and open the not-read card', () => {
    for (const k of REGIMES) {
      const s = strip(k);
      const at = s.cards.findIndex((c) => c.kind === 'notRead');
      expect(s.tabs.slice(2).map((t) => [t.key, t.label, t.sub, t.dim, t.index]), k).toEqual([
        ['pullback_resume', 'Pullback', 'not read', true, at],
        ['stretch', 'Stretch', 'not read', true, at],
        ['breakout', 'Breakout', 'not read', true, at],
      ]);
    }
  });
  it('an uptrend never shows the not-read card', () => {
    for (const k of CHECKED) expect(strip(k).cards.some((c) => c.kind === 'notRead'), k).toBe(false);
  });
});

describe('ST-4: the tabs — Read · Uptrend {n} of 3 · Pullback {n} of 2 · Stretch {n} of 1 · Breakout {n} of 2', () => {
  it('valid · Pullback: the counts from the checks; the other pattern counted too — never "not present", never dimmed (ST-4)', () => {
    expect(strip('VALID_PULLBACK').tabs.map((t) => [t.label, t.sub, t.dim])).toEqual([
      ['Read', null, false], ['Uptrend', '3 of 3', false], ['Pullback', '2 of 2', false], ['Stretch', '1 of 1', false], ['Breakout', '0 of 2', false],
    ]);
    // its column still says "not present" in quiet ink (the spec's rule); only the tab counts
    expect(checksOf(B.VALID_PULLBACK).groups.find((g) => g.key === 'breakout')).toMatchObject({ quiet: true, count: 'not present' });
  });
  it('valid · Breakout: the other pattern counted from the record\'s own results, though its rows read quiet', () => {
    const g = checksOf(B.VALID_BREAKOUT).groups.find((x) => x.key === 'pullback_resume');
    const raw = ['pullback_touch', 'pullback_close'].filter((id) => B.VALID_BREAKOUT.read.checks.find((c) => c.id === id)?.result === true).length;
    expect(g.quiet).toBe(true);
    expect(g.rows.map((r) => r.result)).toEqual(['quiet', 'quiet']);
    expect(raw).toBeGreaterThan(0); // the fixture passes a pullback rule: a count from the quiet rows would read 0
    expect(strip('VALID_BREAKOUT').tabs.find((t) => t.key === 'pullback_resume')).toMatchObject({ sub: `${raw} of 2`, dim: false });
  });
  it('no setup and stretched: failed rules lower the count; nothing dimmed', () => {
    expect(strip('NO_SETUP').tabs.map((t) => t.sub)).toEqual([null, '3 of 3', '1 of 2', '1 of 1', '0 of 2']);
    expect(strip('EXTENDED').tabs.map((t) => t.sub)).toEqual([null, '3 of 3', '2 of 2', '0 of 1', '1 of 2']);
    for (const k of ['NO_SETUP', 'EXTENDED']) expect(strip(k).tabs.some((t) => t.dim), k).toBe(false);
  });
  it('an unknown rule is not counted as met (PULLBACK_NO_V: the volume floor unknown → Breakout 1 of 2)', () => {
    expect(strip('PULLBACK_NO_V').tabs.at(-1).sub).toBe('1 of 2');
  });
  it('a tap jumps to its group\'s first card; the read tab to the read card; no Levels tab from this module', () => {
    for (const k of CHECKED) {
      const s = strip(k);
      expect(s.tabs.map((t) => t.key), k).toEqual(['read', ...STRIP_GROUPS]);
      expect(s.tabs[0].index).toBe(0);
      for (const t of s.tabs.slice(1)) {
        expect(s.cards[t.index].group, `${k} ${t.key}`).toBe(t.key);
        expect(s.cards.findIndex((c) => c.group === t.key), `${k} ${t.key}`).toBe(t.index);
      }
    }
  });
  it('the shown card\'s tab (tabOfCard): its group\'s; the not-read card\'s is the first pattern tab; past the end, none', () => {
    const s = strip('VALID_PULLBACK');
    expect(s.cards.map((_, i) => tabOfCard(s, i))).toEqual(['read', 'uptrend', 'uptrend', 'uptrend', 'pullback_resume', 'pullback_resume', 'stretch', 'breakout', 'breakout']);
    const r = strip('REGIME_A');
    expect(r.cards.map((_, i) => tabOfCard(r, i))).toEqual(['read', 'uptrend', 'uptrend', 'uptrend', 'pullback_resume']);
    expect([tabOfCard(s, 99), tabOfCard(null, 0)]).toEqual([null, null]);
  });
});

describe('ST-7: what each card lights', () => {
  it('the read card by the read\'s state: Pullback 1, 4 · Breakout 5 · stretched 1, 7 · no pattern 1, 5 · not in an uptrend 1, 2, 3', () => {
    expect(READ_CARD_LIGHTS).toEqual({ valid_pullback: [1, 4], valid_breakout: [5], extended: [1, 7], no_setup: [1, 5], regime: [1, 2, 3] });
    const want = { VALID_PULLBACK: [1, 4], VALID_BREAKOUT: [5], EXTENDED: [1, 7], NO_SETUP: [1, 5], REGIME_A: [1, 2, 3], DOWNTREND: [1, 2, 3] };
    for (const [k, lit] of Object.entries(want)) expect(strip(k).cards[0].lit, k).toEqual(lit);
  });
  it('only marks that exist: a mark the line does not hold is never lit', () => {
    const l = readLineOf(B.VALID_PULLBACK);
    const s = stripOf(B.VALID_PULLBACK, { ...l, marks: l.marks.filter((m) => m.n !== 4) });
    expect(s.cards[0].lit).toEqual([1]);
  });
  it('a rule card lights its own marks; the not-read card none', () => {
    for (const k of [...CHECKED, ...REGIMES]) {
      for (const c of strip(k).cards) {
        if (c.kind === 'rule') expect(c.lit, `${k} ${c.key}`).toEqual(c.marks);
        if (c.kind === 'notRead') expect(c.lit, k).toEqual([]);
      }
    }
  });
});

describe('notMetLine: chosen from the record\'s own two sides, compared at full precision (RD-7)', () => {
  it('equal sides → the "at" wording: the flat state, all three uptrend rules', () => {
    const s = strip('REGIME_ABC_FLAT');
    expect(s.cards.slice(1, 4).map((c) => c.notMet)).toEqual([W.closeAboveFast.notMetAt, W.fastAboveSlow.notMetAt, W.slowRising.notMetAt]);
  });
  it('half a cent apart is not "at": the printed sides may match, the wording does not', () => {
    const read = clone(B.REGIME_A.read);
    const pc = read.checks.find((c) => c.id === 'pullback_close');
    pc.lhs = 141.104; pc.rhs = 141.1;
    expect(notMetLine(read, 'pullbackClose', 'fail')).toBe(W.pullbackClose.notMet);
    pc.lhs = 141.1;
    expect(notMetLine(read, 'pullbackClose', 'fail')).toBe(W.pullbackClose.notMetAt);
  });
  it('a rule with no "at" wording keeps its own line when the sides are equal', () => {
    const read = clone(B.NO_SETUP.read);
    const t = read.checks.find((c) => c.id === 'pullback_touch');
    t.lhs = t.rhs;
    expect(W.touch.notMetAt).toBeUndefined();
    expect(notMetLine(read, 'touch', 'fail')).toBe(W.touch.notMet);
  });
  it('not a fail → none; an unknown rule set → none', () => {
    for (const r of ['pass', 'quiet', 'unknown', undefined]) expect(notMetLine(B.NO_SETUP.read, 'touch', r), String(r)).toBeNull();
    expect(notMetLine({ ...clone(B.NO_SETUP.read), ruleSet: 'no-such-set' }, 'touch', 'fail')).toBeNull();
  });
  it('the words are the rule set\'s own (no line made up here)', () => {
    const all = new Set(Object.values(W).flatMap((w) => [w.notMet, w.notMetAt]).filter(Boolean));
    for (const k of [...CHECKED, ...REGIMES]) for (const c of strip(k).cards) if (c.notMet) expect(all.has(c.notMet), `${k} ${c.key}`).toBe(true);
  });
});

describe('the copy the strip uses', () => {
  it('the tab labels and the not-read words, as the prompt gives them', () => {
    expect(C.tabs).toEqual({ read: 'Read', uptrend: 'Uptrend', pullback_resume: 'Pullback', stretch: 'Stretch', breakout: 'Breakout', levels: 'Levels' });
    expect([C.notReadTab, C.notReadTitle, C.notReadBody]).toEqual(['not read', 'Entry patterns · not read', 'Entry patterns are read only in an uptrend. Not read is not a fail.']);
    expect(C.cardPlace(4, 8, 'Pullback and Resume')).toBe('4 of 8 · Pullback and Resume');
  });
});
