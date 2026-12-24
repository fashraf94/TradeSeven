// scripts/experiments/setup-lab/cards.test.js
//
// The offline setup lab, THE CARD AS DATA, over a made-up market (__fixtures__/market.mjs).
//   the form            a comparison with a constant or with another reading times a factor; all and any; "true for N sessions
//                       in a row" and "was true within the last N sessions", each against the plain meaning written out here
//   the validator       a malformed card is refused with a line that names the field and says what to write
//   could not be judged a card that needs a reading that is not known does not fire and is never a "no" (rule 4)
//   untested            every card says so, and no card's words say it works (rule 6)
//   the lab's own cards the Trend Follower's two patterns carry the rule set's own numbers; Astra's cards load

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { marketOf, STOCKS } from './__fixtures__/market.mjs';
import { cardOf, cardsOf, LEVELS_RULES } from './cards.mjs';
import { LabError, RESULT, UNTESTED, WHY } from './constants.mjs';
import { OWN_PACKS, readPacks } from './run.mjs';
import { AVERAGE_LEVELS_RULE, LEVELS_RULE, MIN_COMPLETED_BARS, TF_SETUP_V1_THRESHOLDS as T } from './source.mjs';

const m = marketOf();
const N = m.sessions.length;
// HON and CMCSA each have a date that is not trusted; on the others a reading is known whenever its sessions are held
const CLEAN = STOCKS.filter((s) => !['HON', 'CMCSA'].includes(s));
const SMA20 = { id: 'sma', params: { n: 20 } };
const X = { left: 'close', op: '>', right: 'sma20' };
const Y = { left: 'close', op: '>', right: 'high5' };
const READINGS = { close: { id: 'close' }, sma20: SMA20, high5: { id: 'highest', params: { of: 'high', n: 5 } } };
const docOf = (conditions, over = {}) => {
  const names = new Set(JSON.stringify(conditions).match(/"(?:left|right)":"([a-z0-9_]+)"/g)?.map((s) => s.split('"')[3]) ?? []);
  return {
    id: 'probe', version: 1, family: 'probe', archetype: 'unassigned', name: 'Probe', description: 'A made-up card for the tests.', status: UNTESTED, parent: null, levelsRule: null,
    readings: Object.fromEntries(Object.entries(READINGS).filter(([k]) => names.has(k))), conditions, ...over,
  };
};
/** A card's answer for every clean stock and night. */
const gridOf = (conditions, market = m) => {
  const card = cardOf(docOf(conditions));
  return CLEAN.map((s) => market.sessions.map((_, i) => card.judge(market.input, market.input.reader(s), i).result));
};
/** What a wrapper over nights `from`..`to` before the night means, from the inner condition's own answers night by night. */
const wrapped = (inner, from, to, every) => inner.map((row) => row.map((_, i) => {
  const nights = [];
  for (let k = from; k <= to; k += 1) nights.push(i - k < 0 ? RESULT.notJudged : row[i - k]);
  if (nights.includes(RESULT.notJudged)) return RESULT.notJudged;
  const fires = nights.filter((r) => r === RESULT.fire).length;
  return (every ? fires === nights.length : fires > 0) ? RESULT.fire : RESULT.no;
}));
const countOf = (grid, result) => grid.flat().filter((r) => r === result).length;

describe('the form: conditions', () => {
  const x = gridOf(X);
  const y = gridOf(Y);
  it('the made-up market gives each inner condition all three answers', () => {
    for (const g of [x, y]) for (const r of Object.values(RESULT)) expect(countOf(g, r)).toBeGreaterThan(50);
  });
  it('all: every condition holds; any: at least one does; a reading that is not known leaves both unjudged', () => {
    const both = (every) => x.map((row, s) => row.map((r, i) => {
      const pair = [r, y[s][i]];
      if (pair.includes(RESULT.notJudged)) return RESULT.notJudged;
      return (every ? pair.every((p) => p === RESULT.fire) : pair.includes(RESULT.fire)) ? RESULT.fire : RESULT.no;
    }));
    expect(gridOf({ all: [X, Y] })).toEqual(both(true));
    expect(gridOf({ any: [X, Y] })).toEqual(both(false));
    expect(countOf(gridOf({ any: [X, Y] }), RESULT.fire)).toBeGreaterThan(countOf(gridOf({ all: [X, Y] }), RESULT.fire));
  });
  it('true for N sessions in a row: the condition held on the night and on each of the N − 1 before', () => {
    const three = gridOf({ in_a_row: { sessions: 3, of: X } });
    expect(three).toEqual(wrapped(x, 0, 2, true));
    expect(countOf(three, RESULT.fire)).toBeGreaterThan(100);
    expect(countOf(three, RESULT.fire)).toBeLessThan(countOf(x, RESULT.fire));
    expect(gridOf({ in_a_row: { sessions: 1, of: X } })).toEqual(x);
  });
  it('was true within the last N sessions: the condition held on at least one of them', () => {
    const five = gridOf({ within: { sessions: 5, of: Y } });
    expect(five).toEqual(wrapped(y, 0, 4, false));
    expect(countOf(five, RESULT.fire)).toBeGreaterThan(countOf(y, RESULT.fire));
    // "ago" moves where the wrapper starts: the five sessions before the night, the night left out
    expect(gridOf({ within: { sessions: 5, ago: 1, of: Y } })).toEqual(wrapped(y, 1, 5, false));
    expect(gridOf({ in_a_row: { sessions: 2, ago: 3, of: X } })).toEqual(wrapped(x, 3, 4, true));
  });
  it('a wrapper inside a wrapper, and beside a plain condition', () => {
    const two = wrapped(x, 0, 1, true);
    expect(gridOf({ within: { sessions: 3, of: { in_a_row: { sessions: 2, of: X } } } })).toEqual(wrapped(two, 0, 2, false));
    const mixed = gridOf({ all: [Y, { in_a_row: { sessions: 2, ago: 1, of: X } }] });
    const before = wrapped(x, 1, 2, true);
    expect(mixed).toEqual(y.map((row, s) => row.map((r, i) => ([r, before[s][i]].includes(RESULT.notJudged) ? RESULT.notJudged : r === RESULT.fire && before[s][i] === RESULT.fire ? RESULT.fire : RESULT.no))));
  });
  it('a constant, and another reading times a factor', () => {
    const b = (s, i) => m.bars.get(s)[i];
    const constant = cardOf(docOf({ left: 'close', op: '>', value: 100 }));
    const factor = cardOf(docOf({ left: 'close', op: '<', right: 'high5', factor: 0.97 }));
    let fires = 0;
    for (const s of CLEAN) {
      const stock = m.input.reader(s);
      for (let i = 5; i < N; i += 1) {
        expect(constant.judge(m.input, stock, i).result).toBe(b(s, i).close > 100 ? RESULT.fire : RESULT.no);
        const high5 = Math.max(...[1, 2, 3, 4, 5].map((k) => b(s, i - k).high));
        const want = b(s, i).close < 0.97 * high5;
        expect(factor.judge(m.input, stock, i).result).toBe(want ? RESULT.fire : RESULT.no);
        if (want) fires += 1;
      }
    }
    expect(fires).toBeGreaterThan(50);
  });
});

describe('ties are exact (rule 3)', () => {
  const answers = (market, i, leaf, readings) => Object.fromEntries(['>', '>=', '<', '<='].map((op) => {
    const card = cardOf(docOf({ ...leaf, op }, readings ? { readings } : {}));
    return [op, card.judge(market.input, market.input.reader('AAPL'), i).result];
  }));
  it('a close exactly at the prior high: at or above holds, above does not', () => {
    const tie = marketOf({ bars: (all) => { const b = all.get('AAPL'); const top = Math.max(...b.slice(95, 100).map((x) => x.high)); Object.assign(b[100], { close: top, high: top }); } });
    expect(answers(tie, 100, { left: 'close', right: 'high5' })).toEqual({ '>': RESULT.no, '>=': RESULT.fire, '<': RESULT.no, '<=': RESULT.fire });
  });
  it('a close exactly at three times a level, where floating point says a hair under', () => {
    expect(3 * 2.2 > 6.6).toBe(true);
    const tie = marketOf({ bars: (all) => { const b = all.get('AAPL'); b[100].close = 6.6; b[99].low = 2.2; } });
    const readings = { close: { id: 'close' }, low_before: { id: 'low', params: { ago: 1 } } };
    expect(answers(tie, 100, { left: 'close', right: 'low_before', factor: 3 }, readings)).toEqual({ '>': RESULT.no, '>=': RESULT.fire, '<': RESULT.no, '<=': RESULT.fire });
  });
});

describe('could not be judged, never "no" (rule 4)', () => {
  const READ = { close: { id: 'close' }, sma20: SMA20, sma50: { id: 'sma', params: { n: 50 } } };
  const stock = m.input.reader('AAPL');
  it('one reading not known: the card is not judged, whatever the others say, and says which reading and why', () => {
    const closeUnderOrOver = [{ left: 'close', op: '>', right: 'sma20' }, { left: 'close', op: '<=', right: 'sma20' }];
    for (const kind of ['all', 'any']) {
      for (const leaf of closeUnderOrOver) {
        const card = cardOf(docOf({ [kind]: [leaf, { left: 'close', op: '>', right: 'sma50' }] }, { readings: READ }));
        expect(card.judge(m.input, stock, 30)).toEqual({ result: RESULT.notJudged, why: WHY.tooFew, by: 'sma50' });
        expect(card.judge(m.input, stock, 60).result).not.toBe(RESULT.notJudged);
      }
    }
  });
  it('a reading a wrapper moved back is not known sooner, and is named with how far back', () => {
    const card = cardOf(docOf({ in_a_row: { sessions: 3, of: X } }));
    expect(card.used.map((u) => u.name)).toEqual(['close', 'sma20', 'close@-1', 'sma20@-1', 'close@-2', 'sma20@-2']);
    expect(card.judge(m.input, stock, 20)).toEqual({ result: RESULT.notJudged, why: WHY.tooFew, by: 'sma20@-2' });
    expect(card.judge(m.input, stock, 21).result).not.toBe(RESULT.notJudged);
  });
  it('the card\'s own window of sessions: not held, not judged, even when every reading is known', () => {
    const card = cardOf(docOf(X, { sessions: 55 }));
    expect(card.judge(m.input, stock, 53)).toEqual({ result: RESULT.notJudged, why: WHY.tooFew, by: 'sessions' });
    expect(card.judge(m.input, stock, 54).result).not.toBe(RESULT.notJudged);
    const split = marketOf({ splits: { AAPL: [{ date: m.sessions[100], ratio: 2 }] } });
    const at = (i) => card.judge(split.input, split.input.reader('AAPL'), i);
    expect(at(120)).toEqual({ result: RESULT.notJudged, why: WHY.split, by: 'sessions' });
    expect(at(153)).toEqual({ result: RESULT.notJudged, why: WHY.split, by: 'sessions' });
    // from the night whose 55 sessions start on the split's own date, every bar is on one basis
    expect(at(154).result).not.toBe(RESULT.notJudged);
    // without the window the same card reads 20 sessions and is judged again as soon as they are on one basis
    expect(cardOf(docOf(X)).judge(split.input, split.input.reader('AAPL'), 120).result).not.toBe(RESULT.notJudged);
  });
  it('a stock with no price that night is never judged: not by a card with a window, and not by one that reads only SPY', () => {
    const gone = marketOf({ bars: (all) => all.set('AAPL', all.get('AAPL').filter((x) => x.date !== m.sessions[150])) });
    const at = (card, i, symbol = 'AAPL') => card.judge(gone.input, gone.input.reader(symbol), i);
    // a card that reads only SPY's prices and names no window of its own
    const spyOnly = cardOf(docOf({ left: 'spy_close', op: '>', value: 0 }, { readings: { spy_close: { id: 'close', params: { on: 'spy' } } } }));
    expect(at(spyOnly, 150)).toEqual({ result: RESULT.notJudged, why: WHY.noBar, by: 'night' });
    expect([at(spyOnly, 149).result, at(spyOnly, 151).result, at(spyOnly, 150, 'MSFT').result]).toEqual([RESULT.fire, RESULT.fire, RESULT.fire]);
    // every other night of every stock it fires: the count of its fires is the count of stock-nights with a price
    const fires = STOCKS.flatMap((s) => gone.sessions.map((_, i) => at(spyOnly, i, s).result)).filter((r) => r === RESULT.fire).length;
    expect(fires).toBe(STOCKS.length * N - 1 - 2);
    // a card with a window says the same of that night, by its window
    const windowed = cardOf(docOf(X, { sessions: 30 }));
    expect(at(windowed, 150)).toEqual({ result: RESULT.notJudged, why: WHY.noBar, by: 'sessions' });
    expect(at(windowed, 151)).toEqual({ result: RESULT.notJudged, why: WHY.gap, by: 'sessions' });
  });
});

describe('the validator: a malformed card is refused with a line a person can act on', () => {
  const good = docOf({ all: [X, Y] });
  const without = (d, field) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== field));
  const ROWS = [
    ['not a document', () => [], /card: the document is not a JSON object/],
    ['a field the form does not have', (d) => ({ ...d, outcome: 1 }), /card "probe": "outcome" is not a field of a card: the fields are id, version, family, archetype, name, description, status, parent, change, levelsRule, sessions, source, readings, conditions/],
    ['no id', (d) => without(d, 'id'), /card: "id" is undefined: write/],
    ['an id with a space', (d) => ({ ...d, id: 'my card' }), /"id" is "my card": write/],
    ['a version that is not a whole number', (d) => ({ ...d, version: '1' }), /"version" is "1": write a whole number from 1; a changed card is a new version/],
    ['no description', (d) => ({ ...d, description: ' ' }), /"description" is " ": write/],
    ['a status other than untested', (d) => ({ ...d, status: 'tested' }), /"status" is "tested": every card in the lab is "untested"/],
    ['no status', (d) => without(d, 'status'), /"status" is undefined: every card in the lab is "untested"/],
    ['a parent that is not a card', (d) => ({ ...d, parent: 'tf1-breakout' }), /"parent" is "tf1-breakout": write null, or \{ "id": "<the card it was made from>", "version": <its version> \}/],
    ['a levels rule that does not exist', (d) => ({ ...d, levelsRule: 'my-levels/v1' }), /"levelsRule" is "my-levels\/v1": write null, or a levels rule that exists: pullback-resume-levels\/v0\.1, first-close-above-levels\/v0\.1/],
    ['a window of no sessions', (d) => ({ ...d, sessions: 0 }), /"sessions" is 0: write a whole number from 1 to 250, or leave it out/],
    ['no readings', (d) => ({ ...d, readings: {} }), /"readings" is missing or empty: write/],
    ['a reading\'s name the conditions cannot use', (d) => ({ ...d, readings: { ...d.readings, 'High-5': SMA20 } }), /readings\.High-5 is not a name the conditions can use/],
    ['a reading that is not in the catalogue', (d) => ({ ...d, readings: { ...d.readings, sma20: { id: 'pivot_low' } } }), /card "probe": readings\.sma20: "pivot_low" is not a reading of the catalogue \(swing pivots and retracement levels come later\)/],
    ['a reading with a param left out', (d) => ({ ...d, readings: { ...d.readings, sma20: { id: 'sma' } } }), /card "probe": readings\.sma20\.params\.n: is missing: write N, a number of sessions/],
    ['a reading no condition uses', (d) => ({ ...d, readings: { ...d.readings, sma50: { id: 'sma', params: { n: 50 } } } }), /readings\.sma50 is used by no condition: use it, or take it out/],
    ['a condition that names no reading of the card', (d) => ({ ...d, conditions: { left: 'clse', op: '>', right: 'sma20' } }), /conditions\.left is "clse": write the name of one of the card's readings \(close, sma20, high5\)/],
    ['a label compared as a number', (d) => ({ ...d, readings: { ...d.readings, tier: 'liquidity_tier' }, conditions: { all: [X, Y, { left: 'tier', op: '>', value: 1 }] } }), /is "tier", a label and not a number: it cannot be compared/],
    ['a condition that is not one', (d) => ({ ...d, conditions: 'close > sma20' }), /conditions is "close > sma20": a condition is \{ "left": …, "op": …, "right": … \}, \{ "all": \[ … \] \}, \{ "any": \[ … \] \}, \{ "in_a_row": \{ … \} \} or \{ "within": \{ … \} \}/],
    ['two kinds of condition in one', (d) => ({ ...d, conditions: { ...X, all: [Y] } }), /conditions has all and left of "left", "all", "any", "in_a_row", "within": write exactly one/],
    ['no kind of condition', (d) => ({ ...d, conditions: { op: '>' } }), /has none of "left", "all", "any", "in_a_row", "within": write exactly one/],
    ['a stray field in a comparison', (d) => ({ ...d, conditions: { all: [{ ...X, sessions: 2 }, Y] } }), /conditions\.all\[0\]\.sessions is not part of this condition: it takes/],
    ['an empty list', (d) => ({ ...d, conditions: { all: [] } }), /conditions\.all is not a list of conditions: write \[ condition, … \] with at least one/],
    ['an operator the form does not have', (d) => ({ ...d, conditions: { all: [{ ...X, op: '==' }, Y] } }), /conditions\.all\[0\]\.op is "==": write one of > >= < <=/],
    ['a constant and a reading at once', (d) => ({ ...d, conditions: { all: [{ ...X, value: 3 }, Y] } }), /compares its left reading with "right" \(another reading\) or with "value" \(a constant\): write exactly one of the two/],
    ['neither a constant nor a reading', (d) => ({ ...d, conditions: { all: [{ left: 'close', op: '>' }, { left: 'sma20', op: '>', right: 'high5' }] } }), /write exactly one of the two/],
    ['a factor with a constant', (d) => ({ ...d, conditions: { all: [X, Y, { left: 'close', op: '>', value: 3, factor: 2 }] } }), /factor goes with "right" only: a constant is written whole, in "value"/],
    ['a constant that is not a number', (d) => ({ ...d, conditions: { all: [X, Y, { left: 'close', op: '>', value: '30' }] } }), /value is "30": write a number/],
    ['a factor that is not a number', (d) => ({ ...d, conditions: { all: [{ ...X, factor: '1.5' }, Y] } }), /factor is "1\.5": write a number, or leave it out for 1/],
    // a factor written as null is not a factor left out: no card says null and means 1
    ['a factor of null', (d) => ({ ...d, conditions: { all: [{ ...X, factor: null }, Y] } }), /conditions\.all\[0\]\.factor is null: write a number, or leave it out for 1/],
    ['a wrapper of no sessions', (d) => ({ ...d, conditions: { all: [Y, { in_a_row: { sessions: 0, of: X } }] } }), /in_a_row\.sessions is 0: write a whole number of sessions from 1 to 250/],
    ['a wrapper with a stray field', (d) => ({ ...d, conditions: { all: [Y, { within: { sessions: 2, nights: 3, of: X } }] } }), /within\.nights is not part of a wrapper: it takes sessions, ago, of/],
    ['a wrapper that starts before the night by a fraction', (d) => ({ ...d, conditions: { all: [Y, { within: { sessions: 2, ago: 0.5, of: X } }] } }), /within\.ago is 0\.5: write how many sessions before the night the wrapper starts/],
    ['a wrapper with nothing inside', (d) => ({ ...d, conditions: { all: [X, Y, { within: { sessions: 2 } }] } }), /within\.of is undefined: a condition is/],
    ['a wrapper that reaches past the sessions the file holds', (d) => ({ ...d, conditions: { all: [Y, { in_a_row: { sessions: 200, ago: 60, of: X } }] } }), /in_a_row reaches 259 sessions before the night: the file holds 243 nights, so the most is 250/],
    ['a wrapper inside a wrapper that reaches past them', (d) => ({ ...d, conditions: { all: [Y, { within: { sessions: 4, of: { in_a_row: { sessions: 249, of: X } } } }] } }), /in_a_row reaches 251 sessions before the night/],
    ['wrappers that unfold into too many comparisons', (d) => ({ ...d, conditions: { all: [Y, { within: { sessions: 100, of: { in_a_row: { sessions: 100, of: X } } } }] } }), /conditions unfold into more than 5000 comparisons: a wrapper inside a wrapper multiplies; ask for fewer sessions/],
    ['a condition whose name says the card works', (d) => ({ ...d, conditions: { all: [{ ...X, label: 'this_works' }, Y] } }), /conditions\.all\[0\]\.label says "works": the lab counts where a card fires and never says a card works; name what the condition looks for/],
    ['a condition named for a winner, inside a wrapper', (d) => ({ ...d, conditions: { all: [Y, { within: { sessions: 2, of: { ...X, label: 'proven-winner' } } }] } }), /within\.of\.label says "proven"/],
  ];
  it('the card the rows start from is a good one', () => {
    expect(cardOf(good).ref).toBe('probe@1');
  });
  it.each(ROWS)('%s', (_, change, message) => {
    const doc = change(structuredClone(good));
    expect(() => cardOf(doc)).toThrow(LabError);
    expect(() => cardOf(doc)).toThrow(message);
  });
  it('a pack: a card written twice, or no list of cards', () => {
    expect(() => cardsOf({ cards: [good, good] })).toThrow(/card "probe" version 1 is written twice: a changed card is a new version/);
    expect(cardsOf({ cards: [good, { ...good, version: 2 }] }).map((c) => c.ref)).toEqual(['probe@1', 'probe@2']);
    expect(() => cardsOf({ card: good })).toThrow(/a pack is written \{ "cards": \[ card, … \] \}/);
  });
  it('a card names a levels rule that exists, and the lab has the two', () => {
    expect(LEVELS_RULES).toEqual([LEVELS_RULE, AVERAGE_LEVELS_RULE]);
    expect(cardOf({ ...good, levelsRule: LEVELS_RULE }).levelsRule).toBe(LEVELS_RULE);
  });
});

describe('untested, and no word that a card works (rule 6)', () => {
  const good = docOf(X);
  it.each(['works', 'Works well', 'a winning pattern', 'the winners', 'profitable', 'beats the index', 'outperforms', 'proven', 'guaranteed', 'a reliable signal', 'successful'])('a name or a description that says "%s" is refused', (claim) => {
    expect(() => cardOf({ ...good, name: `Breakout: ${claim}` })).toThrow(/"name" says ".+": the lab counts where a card fires and never says a card works; describe what it looks for/);
    expect(() => cardOf({ ...good, description: `The close is above the average. It is ${claim}.` })).toThrow(/"description" says/);
  });
  it('plain words about what the card looks for pass', () => {
    expect(cardOf({ ...good, description: 'The close is above the 20-session average, in a network of sectors, with a homework of two closes.' }).id).toBe('probe');
    expect(cardOf({ ...good, conditions: { ...X, label: 'close_above_fast_network' } }).id).toBe('probe');
  });
  it('the largest wrappers the form takes still load', () => {
    expect(cardOf(docOf({ in_a_row: { sessions: 250, of: X } })).used).toHaveLength(500);
    expect(cardOf(docOf({ within: { sessions: 50, of: { in_a_row: { sessions: 100, of: X } } } })).used.length).toBeGreaterThan(200);
  });
});

describe('what a card asks, written one way whatever its words', () => {
  const asks = (conditions, over) => cardOf(docOf(conditions, over)).asks;
  const A = 'stock:close() > 1 x stock:sma(n=20)';
  const B = 'stock:close() > 1 x stock:highest(include_night=false,n=5,of=high())';

  it('a comparison, a group, and the card\'s levels rule and window', () => {
    expect(asks(X)).toBe(`levels none; window none; ${A}`);
    expect(asks({ all: [X, Y] })).toBe(`levels none; window none; all[${B} | ${A}]`);
    expect(asks({ any: [X, Y] })).toBe(`levels none; window none; any[${B} | ${A}]`);
    expect(asks({ left: 'close', op: '<=', value: 12.5 })).toBe('levels none; window none; stock:close() <= 12.5');
    expect(asks({ left: 'close', op: '>=', right: 'sma20', factor: 1.05 })).toBe('levels none; window none; stock:close() >= 1.05 x stock:sma(n=20)');
    expect(asks(X, { levelsRule: LEVELS_RULE, sessions: 55 })).toBe(`levels ${LEVELS_RULE}; window 55; ${A}`);
    expect(cardOf(docOf({ all: [X, Y] })).items).toEqual([B, A]);
    // a card that is one condition, or an "any", asks one thing
    expect(cardOf(docOf(X)).items).toEqual([A]);
    expect(cardOf(docOf({ any: [X, Y] })).items).toEqual([`any[${B} | ${A}]`]);
  });

  it('labels, the names a card gives its readings, defaults written out, the order in a group, a group of one, a group inside its own kind and a condition written twice do not show', () => {
    const same = [
      { all: [X, Y] },
      { all: [Y, X] },
      { all: [{ ...X, label: 'above_the_average' }, { ...Y, label: 'new_high' }], label: 'both' },
      { all: [{ ...X, factor: 1 }, Y] },
      { all: [{ all: [X] }, { any: [Y] }] },
      { all: [X, { all: [Y, { all: [X] }] }] },
      { all: [X, Y, X, Y] },
      { all: [{ in_a_row: { sessions: 1, of: X } }, { within: { sessions: 1, of: Y } }] },
    ].map((c) => asks(c));
    expect(new Set(same).size).toBe(1);
    // other names for the same readings, a default param written out, and a reading written as its id alone
    const renamed = cardOf({
      ...docOf({ all: [{ left: 'c', op: '>', right: 'avg' }, { left: 'c', op: '>', right: 'top' }] }),
      readings: { c: 'close', avg: { id: 'sma', params: { n: 20, ago: 0, on: 'stock' } }, top: { id: 'highest', params: { of: { id: 'high' }, n: 5, include_night: false } } },
    });
    expect(renamed.asks).toBe(same[0]);
  });

  it('anything a card looks for shows: the comparison, the factor, the constant, the reading, its params, whose prices, how many sessions back, all against any, the levels rule and the window', () => {
    const high = (params) => ({ ...docOf({ all: [X, Y] }), readings: { ...READINGS, high5: { id: 'highest', params: { of: 'high', n: 5, ...params } } } });
    const sma = (params) => ({ ...docOf({ all: [X, Y] }), readings: { ...READINGS, sma20: { id: 'sma', params: { n: 20, ...params } } } });
    const lines = [
      asks({ all: [X, Y] }),
      asks({ any: [X, Y] }),
      asks({ all: [X] }),
      asks({ all: [{ ...X, op: '>=' }, Y] }),
      asks({ all: [{ ...X, op: '<' }, Y] }),
      asks({ all: [{ ...X, op: '<=' }, Y] }),
      asks({ all: [{ ...X, factor: 1.01 }, Y] }),
      asks({ all: [{ left: 'sma20', op: '>', right: 'close' }, Y] }),
      asks({ all: [{ left: 'close', op: '>', value: 20 }, Y] }),
      asks({ all: [{ left: 'close', op: '>', value: 21 }, Y] }),
      asks({ all: [X, { left: 'close', op: '>', right: 'sma20', factor: 2 }] }),
      asks({ all: [X, Y] }, { sessions: 30 }),
      asks({ all: [X, Y] }, { sessions: 31 }),
      asks({ all: [X, Y] }, { levelsRule: LEVELS_RULE }),
      asks({ all: [X, Y] }, { levelsRule: AVERAGE_LEVELS_RULE }),
      cardOf(high({ n: 6 })).asks,
      cardOf(high({ of: 'low' })).asks,
      cardOf(high({ include_night: true })).asks,
      cardOf(high({ ago: 1 })).asks,
      cardOf(sma({ n: 21 })).asks,
      cardOf(sma({ ago: 1 })).asks,
      cardOf(sma({ ago: 2 })).asks,
      cardOf(sma({ on: 'spy' })).asks,
      cardOf(sma({ on: 'sector_fund' })).asks,
      asks({ all: [{ in_a_row: { sessions: 2, of: X } }, Y] }),
      asks({ all: [{ in_a_row: { sessions: 3, of: X } }, Y] }),
      asks({ all: [{ within: { sessions: 2, of: X } }, Y] }),
      asks({ all: [{ within: { sessions: 3, of: X } }, Y] }),
      asks({ all: [{ within: { sessions: 2, ago: 1, of: X } }, Y] }),
      asks({ all: [{ in_a_row: { sessions: 2, ago: 1, of: X } }, Y] }),
      asks({ all: [{ in_a_row: { sessions: 2, of: { any: [X, Y] } } }] }),
      asks({ any: [{ in_a_row: { sessions: 2, of: X } }, { in_a_row: { sessions: 2, of: Y } }] }),
    ];
    expect(new Set(lines).size).toBe(lines.length);
  });

  it('two cards with the same line give the same answer for every stock and night: fire, no, or could not be judged', () => {
    const answers = (card, market = m) => STOCKS.map((s) => market.sessions.map((_, i) => card.judge(market.input, market.input.reader(s), i).result).join(' ')).join('\n');
    const pairs = [
      [{ all: [X, Y] }, { all: [{ all: [Y, { ...X, factor: 1 }] }, X] }],
      [{ any: [X, Y] }, { any: [{ any: [Y] }, X, Y] }],
      [{ all: [{ in_a_row: { sessions: 3, of: X } }, Y] }, { all: [Y, { in_a_row: { sessions: 3, of: { all: [X, X] } } }] }],
      [{ any: [{ within: { sessions: 2, of: { all: [X, Y] } } }, X] }, { any: [X, { within: { sessions: 2, of: { all: [Y, X] } } }] }],
    ].map(([a, b]) => [cardOf(docOf(a)), cardOf(docOf(b))]);
    for (const [a, b] of pairs) {
      expect(a.asks).toBe(b.asks);
      expect(answers(a) === answers(b), a.asks).toBe(true);
      expect(answers(a)).toMatch(/fire/);
    }
    // among the lab\'s own cards, the ones written apart that ask the same thing, and they answer the same
    const own = readPacks(OWN_PACKS);
    const twins = own.flatMap((a, n) => own.slice(n + 1).filter((b) => b.asks === a.asks).map((b) => [a, b]));
    expect(twins.map(([a, b]) => `${a.ref} ${b.ref}`)).toEqual(['tf1-breakout@1 astra-2@1', 'astra-1@1 astra-4v@1']);
    for (const [a, b] of twins) expect(answers(a) === answers(b), `${a.ref} ${b.ref}`).toBe(true);
    // and no two of the others do: of the lab\'s 36 cards, 34 ask different things
    expect(new Set(own.map((c) => c.asks)).size).toBe(own.length - twins.length);
  }, 60_000);
});

describe('the lab\'s own cards', () => {
  const packs = OWN_PACKS.map((file) => JSON.parse(readFileSync(file, 'utf8')).cards);
  const cards = readPacks(OWN_PACKS);
  it('every card loads, is untested, and has its own id and version', () => {
    expect(cards.map((c) => c.id).slice(0, 2)).toEqual(['tf1-breakout', 'tf1-pullback-resume']);
    expect(cards).toHaveLength(36);
    expect(new Set(cards.map((c) => c.ref)).size).toBe(36);
    for (const c of cards) expect(c.doc.status, c.ref).toBe(UNTESTED);
  });
  it('the Trend Follower\'s two patterns carry the rule set\'s own numbers and the scan\'s own window', () => {
    const [breakout, pullback] = packs[0];
    const guard = { id: 'plus_ranges', params: { of: { id: 'sma', params: { n: T.smaFastLength } }, k: T.extensionGuardAtrMultiple, n: T.atrLength } };
    const trend = {
      close: { id: 'close' }, sma20: { id: 'sma', params: { n: T.smaFastLength } }, sma50: { id: 'sma', params: { n: T.smaSlowLength } },
      sma50_before: { id: 'sma', params: { n: T.smaSlowLength, ago: T.slowSmaRisingWindowBars } }, guard,
    };
    const uptrend = [
      { label: 'close_above_fast', left: 'close', op: '>', right: 'sma20' }, { label: 'fast_above_slow', left: 'sma20', op: '>', right: 'sma50' },
      { label: 'slow_rising', left: 'sma50', op: '>', right: 'sma50_before' },
    ];
    const stretched = { label: 'not_stretched', left: 'close', op: '<=', right: 'guard' };
    expect(breakout.readings).toEqual({ ...trend, high20: { id: 'highest', params: { of: 'high', n: T.swingLookbackBars } }, volume: { id: 'volume' }, volume_avg20: { id: 'volume_avg', params: { n: T.volumeAverageLength } } });
    expect(breakout.conditions).toEqual({ all: [...uptrend, { label: 'breakout_close', left: 'close', op: '>=', right: 'high20' }, { label: 'breakout_volume', left: 'volume', op: '>=', right: 'volume_avg20', factor: T.breakoutVolumeMultiple }, stretched] });
    expect(pullback.readings).toEqual({ ...trend, low3: { id: 'lowest', params: { of: 'low', n: T.pullbackTouchWindowBars, include_night: true } } });
    expect(pullback.conditions).toEqual({ all: [...uptrend, { label: 'touched_fast', left: 'low3', op: '<=', right: 'sma20' }, stretched] });
    expect([breakout.sessions, pullback.sessions]).toEqual([MIN_COMPLETED_BARS, MIN_COMPLETED_BARS]);
    expect([breakout.levelsRule, pullback.levelsRule]).toEqual([null, LEVELS_RULE]);
    expect([breakout.archetype, pullback.archetype, breakout.version, pullback.version]).toEqual(['trend_follower', 'trend_follower', 1, 1]);
  });
  it('Astra\'s cards each say which card of the count they are', () => {
    expect(packs[1].map((c) => c.source.key)).toEqual([
      '1', '1v', '2', '2v', '3', '3v', '4', '4v', '5', '5v', '6', '6v', '7', '7v', '8', '8v', '9', '10', '10v', '11', '11v', '12', '12v', '13', '13v', '15', '15v', '17', '17v', '17l', '18', '18v', '19', '19v',
    ]);
    for (const c of packs[1]) expect(c.id, c.id).toBe(`astra-${c.source.key}`);
  });
});
