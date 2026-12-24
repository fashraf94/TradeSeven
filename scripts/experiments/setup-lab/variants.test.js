// scripts/experiments/setup-lab/variants.test.js
//
// The offline setup lab, VARIANTS, over the made-up market (__fixtures__/market.mjs).
//   one field changed   a variant is its parent with one field changed, a later version that names it; everything else of
//                       the card is the parent's, to the letter
//   refused             a path that is not what a card looks for, a whole list, a value the card already has, a change that
//                       leaves a malformed card: each with a line a person can act on
//   the sheet           every count against the two cards run apart and counted again here; counts only (rules 1 and 6)
//   later bars          planted: a variant's fires up to a night are the same (rule 1)

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { marketOf, SECTOR_FUNDS, SESSIONS, SPY, STOCKS } from './__fixtures__/market.mjs';
import { cardOf } from './cards.mjs';
import { LAB_VERSION, LabError, RESULT, UNTESTED } from './constants.mjs';
import { OWN_PACKS, readPacks } from './run.mjs';
import { CODE, runCards, tablesOf } from './runner.mjs';
import { LEVELS_RULE, LIST_VERSION } from './source.mjs';
import { canonical, CHANGEABLE, renderSheet, sheetOf, stepsOf, valueAt, variantOf } from './variants.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const exampleOf = (name) => JSON.parse(readFileSync(path.join(HERE, 'examples', `${name}.json`), 'utf8'));
const changeOf = ({ field, to, readings }) => ({ field, to, ...(readings ? { readings } : {}) });

const all = readPacks(OWN_PACKS);
const [breakout, pullback] = all;
const m = marketOf();
const N = m.sessions.length;
/** A row that runs cards over a market again: a second on a quiet machine, more beside seven other workers. */
const SLOW = 60_000;

/** A small card of the test's own: the close above an average of 100 sessions, which the first 99 nights cannot judge. */
const longAverage = cardOf({
  id: 'long-avg', version: 1, family: 'test', archetype: 'unassigned', name: 'Above a long average', description: 'The close is above its average over 100 sessions.',
  status: 'untested', parent: null, readings: { close: { id: 'close' }, avg: { id: 'sma', params: { n: 100 } } }, conditions: { all: [{ left: 'close', op: '>', right: 'avg' }] },
});

const HELD = exampleOf('breakout-holds-two-closes');
const LONG = exampleOf('pullback-above-long-average');
const TOP3 = exampleOf('pullback-sector-fund-top-three');

describe('a variant is a card with one field changed', () => {
  it('a number of one condition: a later version that names its parent, and nothing else of the card moves', () => {
    const before = canonical(breakout.doc);
    const v = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    const expected = structuredClone(breakout.doc);
    expected.conditions.all[4].factor = 2;
    expected.version = 2;
    expected.parent = { id: 'tf1-breakout', version: 1 };
    expected.change = { field: '/conditions/all/4/factor', from: 1.5, to: 2, readingsAdded: {}, readingsDropped: [] };
    expect(v.doc).toEqual(expected);
    expect([v.id, v.version, v.ref, v.doc.status]).toEqual(['tf1-breakout', 2, 'tf1-breakout@2', UNTESTED]);
    // the parent is not touched
    expect(canonical(breakout.doc)).toBe(before);
    expect(breakout.doc.conditions.all[4].factor).toBe(1.5);
  });

  it('a condition replaced whole, with the readings its new value names and without the one it no longer uses', () => {
    const v = variantOf(breakout, changeOf(HELD));
    expect(v.doc.conditions.all).toHaveLength(6);
    expect(v.doc.conditions.all[3]).toEqual(HELD.to);
    expect(v.doc.change).toEqual({ field: '/conditions/all/3', from: breakout.doc.conditions.all[3], to: HELD.to, readingsAdded: HELD.readings, readingsDropped: ['high20'] });
    expect(Object.keys(v.doc.readings)).toEqual(['close', 'sma20', 'sma50', 'sma50_before', 'guard', 'volume', 'volume_avg20', 'close_before', 'high20_before']);
    // every other condition is the parent's
    expect(v.doc.conditions.all.filter((_, n) => n !== 3)).toEqual(breakout.doc.conditions.all.filter((_, n) => n !== 3));
  });

  it('a condition added at the end of a list: nothing was there, and the list is one longer', () => {
    const v = variantOf(pullback, changeOf(LONG));
    expect(v.doc.conditions.all).toHaveLength(pullback.doc.conditions.all.length + 1);
    expect(v.doc.conditions.all.at(-1)).toEqual(LONG.to);
    expect(v.doc.conditions.all.slice(0, -1)).toEqual(pullback.doc.conditions.all);
    expect(v.doc.change).toEqual({ field: '/conditions/all/-', from: null, to: LONG.to, readingsAdded: LONG.readings, readingsDropped: [] });
    expect(v.doc.readings.sma200).toEqual({ id: 'sma', params: { n: 200 } });
    expect(v.doc.levelsRule).toBe(LEVELS_RULE);
  });

  it('a condition taken out: null in its place, the list one shorter, its readings dropped when nothing else uses them', () => {
    const v = variantOf(breakout, { field: '/conditions/all/4', to: null });
    expect(v.doc.conditions.all.map((c) => c.label)).toEqual(['close_above_fast', 'fast_above_slow', 'slow_rising', 'breakout_close', 'not_stretched']);
    expect(v.doc.change).toEqual({ field: '/conditions/all/4', from: breakout.doc.conditions.all[4], to: null, readingsAdded: {}, readingsDropped: ['volume', 'volume_avg20'] });
    expect(Object.keys(v.doc.readings)).toEqual(['close', 'sma20', 'sma50', 'sma50_before', 'guard', 'high20']);
    // a reading another condition still uses stays
    expect(variantOf(pullback, { field: '/conditions/all/2', to: null }).doc.change.readingsDropped).toEqual(['sma50_before']);
    expect(variantOf(pullback, { field: '/conditions/all/0', to: null }).doc.change.readingsDropped).toEqual([]);
  });

  it('a number of one reading, the card\'s window of sessions, and its levels rule', () => {
    const window = variantOf(breakout, { field: '/readings/high20/params/n', to: 5 });
    expect(window.doc.readings.high20).toEqual({ id: 'highest', params: { of: 'high', n: 5 } });
    expect(window.doc.change).toEqual({ field: '/readings/high20/params/n', from: 20, to: 5, readingsAdded: {}, readingsDropped: [] });
    expect(window.doc.conditions).toEqual(breakout.doc.conditions);

    const sessions = variantOf(breakout, { field: '/sessions', to: 60 });
    expect([sessions.sessions, sessions.doc.change.from, sessions.doc.change.to]).toEqual([60, 55, 60]);

    const rule = variantOf(breakout, { field: '/levelsRule', to: LEVELS_RULE });
    expect([rule.levelsRule, rule.doc.change.from, rule.doc.change.to]).toEqual([LEVELS_RULE, null, LEVELS_RULE]);
    expect(() => variantOf(breakout, { field: '/levelsRule', to: 'a-rule-of-my-own/v1' })).toThrow(/"levelsRule" is "a-rule-of-my-own\/v1": write null, or a levels rule that exists/);
  });

  it('a param a reading does not have yet is one field too', () => {
    const v = variantOf(breakout, { field: '/readings/close/params', to: { ago: 1 } });
    expect(v.doc.readings.close).toEqual({ id: 'close', params: { ago: 1 } });
    expect(v.doc.change.from).toBeNull();
  });

  it('its version: the parent\'s plus one, or the later one it is given; a variant of a variant names its own parent', () => {
    const second = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    const third = variantOf(second, { field: '/conditions/all/4/factor', to: 3 });
    expect([third.version, third.doc.parent, third.doc.change.from]).toEqual([3, { id: 'tf1-breakout', version: 2 }, 2]);
    expect(variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 }, { version: 7 }).version).toBe(7);
    for (const version of [1, 0, 1.5, '2']) expect(() => variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 }, { version }), String(version)).toThrow(/a variant of version 1 is a later version/);
  });

  it('a variant is not the card its parent was copied from: where the parent says its source, the variant does not', () => {
    const copied = all.find((c) => c.doc.source !== undefined);
    expect(copied).toBeDefined();
    const v = variantOf(copied, { field: '/sessions', to: copied.sessions + 5 });
    expect(v.doc.source).toBeUndefined();
    expect(v.doc.parent).toEqual({ id: copied.id, version: copied.version });
  });

  it('every one of the lab\'s cards takes a variant, and the variant is a card the form accepts again', () => {
    for (const card of all) {
      const v = variantOf(card, { field: '/sessions', to: (card.sessions ?? 0) + 1 });
      const again = cardOf(JSON.parse(JSON.stringify(v.doc)));
      expect([again.ref, again.doc.status, again.doc.parent], card.ref).toEqual([`${card.id}@${card.version + 1}`, UNTESTED, { id: card.id, version: card.version }]);
    }
  });

  it('what a card holds at a field', () => {
    expect(valueAt(breakout.doc, '/conditions/all/4/factor')).toEqual({ there: true, value: 1.5 });
    expect(valueAt(breakout.doc, '/conditions/all/-')).toEqual({ there: false, value: null });
    expect(valueAt(breakout.doc, '/conditions/all/0/factor')).toEqual({ there: false, value: null });
    expect(valueAt(breakout.doc, '/levelsRule')).toEqual({ there: true, value: null });
    expect(stepsOf('/readings/a~1b/params/n~0')).toEqual(['readings', 'a/b', 'params', 'n~']);
    expect(CHANGEABLE).toEqual(['conditions', 'readings', 'levelsRule', 'sessions']);
  });
});

describe('a change that is not one field of what a card looks for is refused, with a line a person can act on', () => {
  const comparison = { left: 'close', op: '>', right: 'sma20' };
  const single = cardOf({ ...structuredClone(longAverage.doc), id: 'single' });
  it.each([
    ['a path with no slash', breakout, { field: 'conditions/all/0', to: comparison }, /"field" is "conditions\/all\/0": write the path of the one field, like \/conditions\/all\/3/],
    ['no path', breakout, { to: 2 }, /"field" is undefined: write the path of the one field/],
    ['the name', breakout, { field: '/name', to: 'Better breakout' }, /a variant changes what a card looks for, under \/conditions, \/readings, \/levelsRule, \/sessions/],
    ['the id', breakout, { field: '/id', to: 'mine' }, /a variant changes what a card looks for/],
    ['the version', breakout, { field: '/version', to: 9 }, /a variant changes what a card looks for/],
    ['the status', breakout, { field: '/status', to: 'tested' }, /a variant changes what a card looks for/],
    ['the parent', breakout, { field: '/parent', to: null }, /a variant changes what a card looks for/],
    ['the description', breakout, { field: '/description', to: 'x' }, /a variant changes what a card looks for/],
    ['the conditions whole', breakout, { field: '/conditions', to: comparison }, /"field" is "\/conditions", the whole of the card's conditions: name the one place inside it, like \/conditions\/all\/0/],
    ['the readings whole', breakout, { field: '/readings', to: { close: { id: 'close' } } }, /the whole of the card's readings: name the one place inside it, like \/readings\/close/],
    ['a list for a new value', breakout, { field: '/conditions/all', to: [comparison] }, /"to" is a list: a variant changes one field; name one entry of the list, or "-" for a new one at its end/],
    ['the value the card already has', breakout, { field: '/conditions/all/4/factor', to: 1.5 }, /"to" is 1\.5, what the card already has at \/conditions\/all\/4\/factor: a variant changes one field/],
    ['the same condition, its keys in another order', breakout, { field: '/conditions/all/3', to: { right: 'high20', op: '>=', left: 'close', label: 'breakout_close' } }, /what the card already has at \/conditions\/all\/3/],
    ['no new value', breakout, { field: '/conditions/all/4/factor' }, /"to" is missing: write the field's new value/],
    ['a key that is not part of a change', breakout, { field: '/conditions/all/4/factor', to: 2, why: 'x' }, /"why" is not part of a change: it takes field, to, readings/],
    ['a place past the end of a list', breakout, { field: '/conditions/all/9', to: comparison }, /the list there has 6 entries, numbered from 0; write "-" for a new one at its end/],
    ['a place that is not a number', breakout, { field: '/conditions/all/x/factor', to: 2 }, /the card has nothing at \/conditions\/all\/x to go into/],
    ['a list the card does not have', breakout, { field: '/conditions/any/0', to: comparison }, /the card has nothing at \/conditions\/any to go into/],
    ['nothing to take out', breakout, { field: '/conditions/all/-', to: null }, /"to" is null at the end of a list: there is nothing there to take out/],
    ['the only condition taken out', single, { field: '/conditions/all/0', to: null }, /"to" is null at \/conditions\/all\/0, the only condition of its list: a list keeps at least one/],
    ['a reading under a name the parent uses', breakout, { field: '/conditions/all/-', to: comparison, readings: { sma20: { id: 'sma', params: { n: 30 } } } }, /readings\.sma20 is a name the parent already uses: a change brings new names only/],
    ['a reading brought and not used', breakout, { field: '/conditions/all/4/factor', to: 2, readings: { extra: { id: 'close' } } }, /card "tf1-breakout": readings\.extra is used by no condition: use it, or take it out/],
    ['readings that are not names', breakout, { field: '/conditions/all/4/factor', to: 2, readings: [] }, /"readings" is \[\]: write \{ "<a new name>"/],
    ['a comparison the form does not have', breakout, { field: '/conditions/all/3/op', to: '==' }, /card "tf1-breakout": conditions\.all\[3\]\.op is "==": write one of > >= < <=/],
    ['a reading the card does not have', breakout, { field: '/conditions/all/-', to: { left: 'close', op: '>', right: 'nope' } }, /conditions\.all\[6\]\.right is "nope": write the name of one of the card's readings \(close, sma20, /],
    ['a window of no sessions', breakout, { field: '/readings/high20/params/n', to: 0 }, /readings\.high20\.params\.n: is 0: write a whole number from 1 to 250/],
    ['a step that is not a field', breakout, { field: '/conditions/__proto__/x', to: 1 }, /every step of the path names a field or a place in a list/],
    ['an empty step', breakout, { field: '/conditions//x', to: 1 }, /every step of the path names a field or a place in a list/],
  ])('%s', (_, parent, change, message) => {
    const before = canonical(parent.doc);
    expect(() => variantOf(parent, change)).toThrow(LabError);
    expect(() => variantOf(parent, change)).toThrow(message);
    expect(canonical(parent.doc)).toBe(before);
  });

  it('a parent that is not a card, a change that is not written out', () => {
    expect(() => variantOf(null, { field: '/sessions', to: 60 })).toThrow(/variant: the parent is not a card/);
    expect(() => variantOf(breakout, null)).toThrow(/variant: the change is written \{ "field": "<the path of the one field>", "to": <its new value> \}/);
    expect(() => variantOf(breakout, [1])).toThrow(/the change is written/);
  });

  it('a variant never says a card works: its words are the parent\'s, and its status is "untested" whatever the parent\'s document says', () => {
    const v = variantOf(pullback, changeOf(TOP3));
    expect([v.doc.name, v.doc.description, v.doc.status]).toEqual([pullback.doc.name, pullback.doc.description, UNTESTED]);
  });
});

// ---------------------------------------------------------------- the sheet, counted again

const FIRE = CODE[RESULT.fire];
const NOT_JUDGED = CODE[RESULT.notJudged];
const keyOf = (f) => `${f.symbol} ${f.night}`;
const distinct = (keys, part) => new Set(keys.map((k) => k.split(' ')[part])).size;

/** A sheet's counts from the two cards run APART, each over the whole market, and their fires set side by side by hand. */
function recount(parent, variant, stocks = STOCKS) {
  const [a, b] = [runCards(m.input, [parent], { grid: true, stocks }), runCards(m.input, [variant], { grid: true, stocks })];
  const [ta, tb] = [tablesOf(a).cards[0], tablesOf(b).cards[0]];
  const [fa, fb] = [a.fires.map(keyOf), b.fires.map(keyOf)];
  const [sa, sb] = [new Set(fa), new Set(fb)];
  const codeAt = (run, key) => { const [symbol, night] = key.split(' '); return run.grids[0][stocks.indexOf(symbol) * N + SESSIONS.indexOf(night)]; };
  const kept = fa.filter((k) => sb.has(k));
  const gained = fb.filter((k) => !sa.has(k));
  const lost = fa.filter((k) => !sb.has(k));
  const gainedBlind = gained.filter((k) => codeAt(a, k) === NOT_JUDGED).length;
  const lostBlind = lost.filter((k) => codeAt(b, k) === NOT_JUDGED).length;
  return {
    fires: { parent: fa.length, variant: fb.length, kept: kept.length, gained: gained.length, lost: lost.length },
    gained: { total: gained.length, whereTheParentSaidNo: gained.length - gainedBlind, whereTheParentCouldNotBeJudged: gainedBlind },
    lost: { total: lost.length, whereTheVariantSaysNo: lost.length - lostBlind, whereTheVariantCouldNotBeJudged: lostBlind },
    nights: { withAParentFire: distinct(fa, 1), withAVariantFire: distinct(fb, 1), gainedAFire: distinct(gained, 1), lostAFire: distinct(lost, 1), moved: distinct([...gained, ...lost], 1) },
    stocksCounted: { withAParentFire: distinct(fa, 0), withAVariantFire: distinct(fb, 0), gainedAFire: distinct(gained, 0), lostAFire: distinct(lost, 0), moved: distinct([...gained, ...lost], 0) },
    couldNotBeJudged: { parent: ta.couldNotBeJudged, variant: tb.couldNotBeJudged },
    independentFires: { parent: ta.independent.independent, variant: tb.independent.independent },
  };
}

const CASES = [
  ['the breakout held for two closes', breakout, changeOf(HELD)],
  ['the pullback above a long average', pullback, changeOf(LONG)],
  ['the pullback with its sector fund in the top three', pullback, changeOf(TOP3)],
  ['a factor raised', breakout, { field: '/conditions/all/4/factor', to: 2 }],
  ['a factor lowered', breakout, { field: '/conditions/all/4/factor', to: 0.5 }],
  ['a condition taken out', pullback, { field: '/conditions/all/2', to: null }],
  ['an average made shorter', pullback, { field: '/readings/sma20/params/n', to: 10 }],
  ['a touch asked of the night alone', pullback, { field: '/readings/low3/params/n', to: 1 }],
  ['a long window made short', longAverage, { field: '/readings/avg/params/n', to: 10 }],
  ['a short window made long', variantOf(longAverage, { field: '/readings/avg/params/n', to: 10 }), { field: '/readings/avg/params/n', to: 150 }],
  ['a levels rule taken away', pullback, { field: '/levelsRule', to: null }],
];
const SHEETS = CASES.map(([title, parent, change]) => {
  const variant = variantOf(parent, change);
  return { title, parent, variant, sheet: sheetOf(m.input, parent, variant) };
});
const sheetOfCase = (title) => SHEETS.find((s) => s.title === title).sheet;

describe('the sheet: where the parent fires and where the variant does', () => {
  it.each(SHEETS.map((s) => [s.title, s]))('%s: every count is the two cards run apart and counted again', (_, { parent, variant, sheet }) => {
    const again = recount(parent, variant);
    for (const part of Object.keys(again)) expect(sheet[part], part).toEqual(again[part]);
    expect(sheet.fires.parent).toBe(sheet.fires.kept + sheet.fires.lost);
    expect(sheet.fires.variant).toBe(sheet.fires.kept + sheet.fires.gained);
    expect(sheet.gained.total).toBe(sheet.fires.gained);
    expect(sheet.lost.total).toBe(sheet.fires.lost);
  }, SLOW);

  it('the cases are not empty ones: fires gained, fires lost, both at once, and each kind of "could not be judged"', () => {
    const f = (title) => sheetOfCase(title);
    // a condition added only loses; one taken out, or a factor lowered, only gains
    expect([f('the pullback with its sector fund in the top three').fires.gained, f('the pullback with its sector fund in the top three').fires.lost]).toEqual([0, 138]);
    expect([f('a condition taken out').fires.gained, f('a condition taken out').fires.lost]).toEqual([35, 0]);
    expect([f('a factor lowered').fires.gained, f('a factor lowered').fires.lost]).toEqual([37, 0]);
    // a window changed moves fires both ways
    expect([f('an average made shorter').fires.gained, f('an average made shorter').fires.lost]).toEqual([220, 73]);
    // a fire lost because the variant asks for a window that is not held is said apart from a fire lost to a "no" (rule 4)
    expect(f('the pullback above a long average').lost).toEqual({ total: 165, whereTheVariantSaysNo: 37, whereTheVariantCouldNotBeJudged: 128 });
    expect(f('a short window made long').lost.whereTheVariantCouldNotBeJudged).toBeGreaterThan(100);
    // and a fire gained where the parent could not be judged, apart from one gained where it said no
    expect(f('a long window made short').gained).toEqual({ total: 1264, whereTheParentSaidNo: 448, whereTheParentCouldNotBeJudged: 816 });
    // a levels rule taken away moves no fire: only what counts as independent
    const bare = f('a levels rule taken away');
    expect([bare.fires.gained, bare.fires.lost, bare.fires.kept]).toEqual([0, 0, 219]);
    expect(bare.independentFires.variant).not.toBe(bare.independentFires.parent);
  });

  it('carries the input\'s SHA-256, the lab\'s version, both versions and the one field, and says "untested" (rules 2 and 6)', () => {
    for (const { parent, variant, sheet } of SHEETS) {
      expect([sheet.lab, sheet.inputSha256, sheet.listVersion, sheet.status]).toEqual([LAB_VERSION, 'made-up-market', LIST_VERSION, UNTESTED]);
      expect([sheet.parent, sheet.variant]).toEqual([{ id: parent.id, version: parent.version }, { id: variant.id, version: variant.version }]);
      expect(sheet.change).toEqual(variant.doc.change);
      expect([sheet.stocks, sheet.nightsHeld, sheet.stockNights]).toEqual([STOCKS.length, N, STOCKS.length * N]);
    }
  });

  it('the same input gives the same sheet, and the sheets of two halves of the stocks add up to the whole (rule 2)', () => {
    const { parent, variant, sheet } = SHEETS.find((s) => s.title === 'an average made shorter');
    expect(JSON.stringify(sheetOf(m.input, parent, variant))).toBe(JSON.stringify(sheet));
    const halves = [STOCKS.slice(0, 7), STOCKS.slice(7)].map((stocks) => sheetOf(m.input, parent, variant, { stocks }));
    for (const part of ['fires', 'gained', 'lost']) {
      for (const k of Object.keys(sheet[part])) expect(halves[0][part][k] + halves[1][part][k], `${part}.${k}`).toBe(sheet[part][k]);
    }
    expect(halves[0].stocksCounted.moved + halves[1].stocksCounted.moved).toBe(sheet.stocksCounted.moved);
    expect(halves.map((h) => h.stocks)).toEqual([7, 9]);
    // a half is the half counted again
    expect(halves[0].fires).toEqual(recount(parent, variant, STOCKS.slice(0, 7)).fires);
  }, SLOW);

  it('a sheet is asked for a variant beside the parent it names, and no other card', () => {
    const v = variantOf(breakout, { field: '/conditions/all/4/factor', to: 2 });
    expect(() => sheetOf(m.input, pullback, v)).toThrow(/the sheet is asked for tf1-breakout@2 beside tf1-pullback-resume@1, which is not the parent it names/);
    expect(() => sheetOf(m.input, v, v)).toThrow(/which is not the parent it names/);
    expect(() => sheetOf(m.input, breakout, breakout)).toThrow(/which is not the parent it names/);
    expect(() => sheetOf(m.input, breakout, variantOf(v, { field: '/conditions/all/4/factor', to: 3 }))).toThrow(/tf1-breakout@3 beside tf1-breakout@1/);
  });
});

describe('counts only (rules 1 and 6)', () => {
  // "gained" and "lost" are the sheet's own words for fires the variant has and the parent has not, and the other way
  const OUTCOME = /\b(returns?|profit\w*|wins?|won|loss(?:es)?|outcomes?|endings?|pnl|drawdown|performance|payoff|expectancy|hit.rate|exit\w*|stopped|target hit|works?|winners?|beats?|outperform\w*|proven)\b/i;
  const keysOf = (v, out = new Set()) => {
    if (Array.isArray(v)) v.forEach((x) => keysOf(x, out));
    else if (v !== null && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k); keysOf(x, out); }
    return out;
  };
  it('no sheet, and no page of one, names an outcome or says a card works', () => {
    for (const { title, sheet } of SHEETS) {
      // the one field's own old and new value are the card's words, checked by the card form
      const { change, ...counts } = sheet;
      expect(typeof change.field).toBe('string');
      expect([...keysOf(counts)].filter((k) => OUTCOME.test(k)), title).toEqual([]);
      expect(renderSheet(sheet).split('\n').filter((line) => OUTCOME.test(line)), title).toEqual([]);
    }
    for (const planted of ['Average return 2.1%', 'wins 12, losses 9', 'the outcome', 'stopped out', 'this variant works', 'beats its parent']) expect(OUTCOME.test(planted), planted).toBe(true);
  });

  it('every number of a sheet is a whole count', () => {
    const numbers = (v, out = []) => {
      if (typeof v === 'number') out.push(v);
      else if (v !== null && typeof v === 'object') Object.values(v).forEach((x) => numbers(x, out));
      return out;
    };
    for (const { title, sheet } of SHEETS) {
      const { change, parent, variant, ...counts } = sheet;
      expect([change, parent, variant].every(Boolean)).toBe(true);
      expect(numbers(counts).filter((n) => !Number.isInteger(n) || n < 0), title).toEqual([]);
    }
  });

  it('the page says what the sheet holds, says "untested", and does not rank the two cards', () => {
    const sheet = sheetOfCase('the pullback above a long average');
    const page = renderSheet(sheet);
    expect(page).toContain('## tf1-pullback-resume, version 2: a variant of version 1');
    expect(page).toContain('untested. One field changed: `/conditions/all/-`, from `null` to `{"label":"above_long_average","left":"close","op":">","right":"sma200"}`. Readings brought with it: sma200 = `{"id":"sma","params":{"n":200}}`.');
    expect(page).toContain('Input SHA-256 `made-up-market`. Lab `setup-lab/1`. 16 stocks on 243 nights: 3888 stock-nights.');
    expect(page).toContain('| Fires | 219 | 54 |');
    expect(page).toContain('| Could not be judged | 921 | 3230 |');
    expect(page).toContain('- Fires on both: 54.');
    expect(page).toContain('- Fires gained (the variant fires, the parent does not): 0. The parent said no on 0 and could not be judged on 0.');
    expect(page).toContain('- Fires lost (the parent fires, the variant does not): 165. The variant says no on 37 and could not be judged on 128.');
    expect(page).toContain(`- Nights that moved: ${sheet.nights.moved} of 243 (0 gained a fire, ${sheet.nights.lostAFire} lost one).`);
    expect(page).toContain(`- Stocks that moved: ${sheet.stocksCounted.moved} of 16 (0 gained a fire, ${sheet.stocksCounted.lostAFire} lost one).`);
    expect(page).toContain('- Why the variant could not be judged: too_few_sessions 3127, not_trusted 103.');
    expect(page).toContain('These are counts of where two cards fire. Nothing here says which is the better card.');
    expect(renderSheet(sheetOfCase('the breakout held for two closes'))).toContain('Readings no longer used: high20.');
  });
});

describe('no outcomes (rule 1): a variant\'s fires on a night read nothing dated after it', () => {
  const CUT = 150;
  const after = (d) => d > SESSIONS[CUT];
  const pairs = SHEETS.flatMap((s) => [s.parent, s.variant]).filter((c, n, list) => list.findIndex((o) => o.ref === c.ref) === n);
  const upTo = (run) => run.grids.map((g) => STOCKS.map((_, at) => [...g.subarray(at * run.meta.nights.count, at * run.meta.nights.count + CUT + 1)]));
  const base = runCards(m.input, pairs, { grid: true, rows: false });
  it('later bars changed out of all recognition, later splits and later nights with no answer: every answer up to the night is the same', () => {
    const changed = marketOf({
      bars: (bars) => { for (const list of bars.values()) for (const x of list) if (after(x.date)) Object.assign(x, { open: x.open * 3, high: x.high * 9, low: x.low / 7, close: x.close * 5, volume: 0 }); },
      splits: Object.fromEntries([...STOCKS, ...SECTOR_FUNDS, SPY].map((s) => [s, [{ date: SESSIONS[CUT + 3], ratio: 4 }]])),
      nights: (nights) => { for (const d of nights.keys()) if (after(d)) nights.set(d, null); },
    });
    const other = runCards(changed.input, pairs, { grid: true, rows: false });
    expect(upTo(other)).toEqual(upTo(base));
    expect(upTo(base).flat(2).filter((code) => code === FIRE).length).toBeGreaterThan(500);
    // the plant is seen after the cut
    expect(other.grids.map((g) => [...g])).not.toEqual(base.grids.map((g) => [...g]));
  }, SLOW);
  it('later bars removed altogether: the same again', () => {
    const short = marketOf({ sessions: SESSIONS.slice(0, CUT + 1) });
    expect(upTo(runCards(short.input, pairs, { grid: true, rows: false }))).toEqual(upTo(base));
  }, SLOW);
});
