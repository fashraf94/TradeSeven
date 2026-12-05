// src/components/Research/ChartRead/levelsCard.test.js
//
// The setup's levels card (build prompt of 3 Dec 2026, LV-2, LV-4 – LV-7, LV-11; R7-2): its states on the store's own
// evaluator's records, "Below 1:1" read off the printed ratio, LV-5's line on every side and with each of TD-1's
// conditions turned off alone, and the card appended to the strip as its last card with its own tab.

import { describe, it, expect, beforeAll } from 'vitest';
import { levelsCardOf, levelsTodayLine, withLevels, LEVELS_CITES } from './levelsCard.js';
import { LEVELS_RULE, setupLevelsOf } from './setupLevels.js';
import { readLineOf } from './chartRead.js';
import { stripOf } from './strip.js';
import { CHART_READ_COPY as C } from './chartReadCopy.js';
import { formatPrice } from './format.js';
import { bodyFor } from './__fixtures__/chartReadRecords.js';

/** Every line the card shows, in order, as text, for the honesty sweep below (LV-11). The cites' squares as digits. A
 *  test helper (review LB3-7: it was exported from levelsCard.js with no production caller); the rendered card's own
 *  words are the copy module's, pinned element by element in AssetResearchModal.levels.jsdom.test.jsx. */
function levelsCardText(card, { battle = false } = {}) {
  if (!card) return [];
  if (card.state === 'unavailable') return [card.line];
  const lvl = (x) => [x.word, x.price, ...(!battle && x.cite != null ? [`${x.side} ${x.cite}`] : []), x.cost].join(' · ');
  const out = [`${card.title} · ${card.asOf}`, lvl(card.stop)];
  if (card.state === 'noTarget') out.push(card.priorHigh);
  else {
    out.push(lvl(card.target), `${card.ratioWord} ${card.ratio}`);
    if (card.belowOne) out.push(card.belowOne);
    if (card.today) out.push(card.today);
  }
  out.push(card.foot);
  // FA-1 (build prompt of 4 Dec 2026): on a battle mount, the line under the footer
  if (card.agentLine) out.push(card.agentLine);
  return out;
}

const SESSION = '2026-11-17';
// Today so far shows (TD-1): today (ET) a session after the record's, its session open, the header printing a price.
const TODAY = { todayEt: '2026-11-18', todayIsSession: true, sessionOpened: true };
const B = {};
beforeAll(async () => {
  for (const s of ['VALID_PULLBACK', 'LEVELS_ABOVE_ONE', 'BOTH_PATTERNS', 'PULLBACK_NO_V', 'NO_ADJUSTMENT', 'VALID_BREAKOUT', 'EXTENDED', 'NO_SETUP', 'REGIME_A', 'UNKNOWN_V', 'SPLIT']) B[s] = await bodyFor(s, { session: SESSION });
});

/** A hand-made record with §5's inputs (the rule's test vector by default) and a line that shows its checks. */
const hand = (o = {}) => {
  const pick = (k, d) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : d);
  return {
    body: { read: { session: SESSION, verdict: 'valid', patternsSatisfied: ['pullback_resume'], facts: { C: pick('C', 100), ATR: pick('ATR', 4), swingHigh: pick('H', 106) }, pullbackLows: pick('lows', [99, 97, 98]).map((low, i) => ({ date: [SESSION, '2026-11-16', '2026-11-13'][i], low })), checks: [{ id: 'pullback_touch', lhs: Math.min(...pick('lows', [99, 97, 98]).filter((v) => typeof v === 'number' && v > 0)) }] } },
    line: { hasChecks: true, marks: [{ n: 1 }, { n: 2 }, { n: 4 }, { n: 5 }], today: pick('today', null) },
  };
};
const cardOf = (o, ctx) => { const h = hand(o); return levelsCardOf(h.body, h.line, ctx); };

describe('LV-2 on the evaluator\'s records: which reads carry the card, and in which state', () => {
  it.each([
    ['VALID_PULLBACK', 'full'], ['LEVELS_ABOVE_ONE', 'full'], ['NO_ADJUSTMENT', 'full'],
    ['BOTH_PATTERNS', 'noTarget'], ['PULLBACK_NO_V', 'noTarget'],
    ['VALID_BREAKOUT', null], ['EXTENDED', null], ['NO_SETUP', null], ['REGIME_A', null], ['UNKNOWN_V', null], ['SPLIT', null],
  ])('%s → %s', (s, want) => {
    const line = readLineOf(B[s], {});
    const card = levelsCardOf(B[s], line);
    expect(card?.state ?? null).toBe(want);
  });
  it('a read that shows no checks carries no card, whatever its record (no line, a quiet line)', () => {
    expect(levelsCardOf(B.VALID_PULLBACK, null)).toBeNull();
    expect(levelsCardOf(B.VALID_PULLBACK, { hasChecks: false, marks: [] })).toBeNull();
  });
});

describe('LV-4: the full card — every number from §5, every word from the copy', () => {
  it('the rule\'s test vector: stop $96.00 below ④ risk $4.00 · 4.0%; target $106.00 at ⑤ reward $6.00 · 6.0%; 1.5', () => {
    const card = cardOf({});
    expect(card).toMatchObject({
      kind: 'levels', key: 'levels', group: 'levels', tag: 'Levels', title: 'The setup’s levels', asOf: 'as of Tue Nov 17 close', state: 'full',
      stop: { word: 'Stop', price: '$96.00', side: 'below', cite: 4, cost: 'risk $4.00 · 4.0%' },
      target: { word: 'Target', price: '$106.00', side: 'at', cite: 5, cost: 'reward $6.00 · 6.0%' },
      ratioWord: 'Reward against risk', ratio: '1.5', belowOne: null, today: null, lit: [4, 5],
      plan: { stop: 96, target: 106, close: 100, day: SESSION },
      foot: 'Pullback and Resume · levels v0.1 · the shape of the bet, not a recommendation',
    });
  });
  it('the footer names the rule\'s own version', () => {
    expect(C.levels.foot).toContain(`levels ${LEVELS_RULE.split('/')[1]}`);
    expect(LEVELS_CITES).toEqual({ stop: 4, target: 5 });
  });
  it('the evaluator\'s records: VALID_PULLBACK below 1:1 (0.2), LEVELS_ABOVE_ONE above it (1.6)', () => {
    const v = levelsCardOf(B.VALID_PULLBACK, readLineOf(B.VALID_PULLBACK, {}));
    expect([v.ratio, v.belowOne]).toEqual(['0.2', 'Below 1:1 at this close.']);
    const a = levelsCardOf(B.LEVELS_ABOVE_ONE, readLineOf(B.LEVELS_ABOVE_ONE, {}));
    expect([a.ratio, a.belowOne]).toEqual(['1.6', null]);
    // Display agreement (§9): the card's prices are format.js's strings of §5's own values.
    const lv = setupLevelsOf(B.LEVELS_ABOVE_ONE.read);
    expect([a.stop.price, a.target.price]).toEqual([formatPrice(lv.stop), formatPrice(lv.target)]);
    // Mark 5's value IS the target (H20), so its printed value on the scale is the same string.
    expect(readLineOf(B.LEVELS_ABOVE_ONE, {}).marks.find((m) => m.n === 5).value).toBe(lv.target);
  });
  it('"Below 1:1" is read off the ratio as printed: 0.949 → 0.9, below; 0.95 and 0.96 → 1.0, not below', () => {
    // close 100, stop 98 (risk 2): the target sets the ratio.
    const at = (H) => cardOf({ lows: [99, 99, 99], ATR: 4, H });
    expect([at(101.898).ratio, at(101.898).belowOne]).toEqual(['0.9', 'Below 1:1 at this close.']); // 0.949
    expect([at(101.9).ratio, at(101.9).belowOne]).toEqual(['1.0', null]); // 0.95 (just over, in binary)
    expect([at(101.92).ratio, at(101.92).belowOne]).toEqual(['1.0', null]); // 0.96
    expect([at(101.998).ratio, at(101.998).belowOne]).toEqual(['1.0', null]); // 0.999
    expect([at(102).ratio, at(102).belowOne]).toEqual(['1.0', null]); // exactly 1
  });
  it('risk and reward are §5\'s own numbers printed once — a cent off the printed close minus the printed stop where the roundings fall apart', () => {
    // close 100.006 (prints $100.01), stop 96.004 (prints $96.00): risk 4.002 prints $4.00, not 100.01 − 96.00 = 4.01.
    const card = cardOf({ C: 100.006, lows: [97.004, 98, 99], H: 106 });
    expect([formatPrice(100.006), card.stop.price]).toEqual(['$100.01', '$96.00']);
    expect(card.stop.cost).toBe('risk $4.00 · 4.0%');
  });
  it('a level whose mark does not exist cites nothing', () => {
    const h = hand({});
    h.line.marks = [{ n: 1 }];
    const card = levelsCardOf(h.body, h.line);
    expect([card.stop.cite, card.target.cite, card.lit]).toEqual([null, null, []]);
  });
});

describe('LV-6 and LV-7', () => {
  it('LV-6: the 20-session high at the close — the stop and its risk, "Prior high already reached", no target, no ratio, no LV-5 line', () => {
    const card = cardOf({ H: 100, today: 'Today so far: …' }, { headerPrice: '101.00' });
    expect(card).toMatchObject({ state: 'noTarget', stop: { price: '$96.00', cost: 'risk $4.00 · 4.0%' }, target: null, priorHigh: 'Prior high already reached', ratio: null, belowOne: null, today: null, lit: [4] });
    expect(card.plan).toEqual({ stop: 96, target: null, close: 100, day: SESSION });
  });
  it.each([['no ATR', { ATR: undefined }], ['the stop at the close', { lows: [101, 102, 103] }], ['the stop at zero', { lows: [1, 2, 3] }], ['a low missing', { lows: [99, null, 98] }]])('LV-7: %s — one line, no number, no plan', (_, o) => {
    const card = cardOf(o);
    expect(card).toMatchObject({ state: 'unavailable', line: 'Levels unavailable for this record.', lit: [], plan: null });
    expect(levelsCardText(card)).toEqual(['Levels unavailable for this record.']);
  });
});

describe('LV-5: from today\'s price, against the stop and the target as printed', () => {
  const lv = { stop: 96, target: 106 };
  it.each([
    ['below the stop', '95.99', 'Today’s $95.99 so far is at or below the stop.'],
    ['at the stop', '96.00', 'Today’s $96.00 so far is at or below the stop.'],
    ['a cent above the stop', '96.01', 'From today’s $96.01 so far: 999.0'],
    ['between', '100.00', 'From today’s $100.00 so far: 1.5'],
    ['a cent under the target', '105.99', 'From today’s $105.99 so far: 0.0'],
    ['at the target', '106.00', 'Today’s $106.00 so far has reached the target.'],
    ['above the target', '107.50', 'Today’s $107.50 so far has reached the target.'],
  ])('%s (%s)', (_, p, want) => expect(levelsTodayLine(lv, p)).toBe(want));
  it('compared as printed: a stop half a cent under $96.00 prints $96.00, and a price of $96.00 is at it', () => {
    expect(levelsTodayLine({ stop: 95.995, target: 106 }, '96.00')).toBe('Today’s $96.00 so far is at or below the stop.');
    expect(levelsTodayLine({ stop: 95.994, target: 106 }, '96.00')).toMatch(/^From today’s \$96\.00 so far: /);
    expect(levelsTodayLine({ stop: 96, target: 106.005 }, '106.01')).toBe('Today’s $106.01 so far has reached the target.'); // the target prints $106.01
  });
  it('no line without a target, or without a price printed to the cent', () => {
    expect(levelsTodayLine({ stop: 96, target: null }, '100.00')).toBeNull();
    expect(levelsTodayLine(lv, null)).toBeNull();
    expect(levelsTodayLine(lv, '0.9999')).toBeNull();
    expect(levelsTodayLine(lv, '100')).toBeNull();
  });

  // Through the read's own line, on the evaluator's record: LV-5 shows exactly where today so far shows.
  const PRICE = '205.00';
  const cardWith = (ctx) => {
    const line = readLineOf(B.LEVELS_ABOVE_ONE, { ...TODAY, headerPrice: PRICE, ...ctx });
    return { line, card: levelsCardOf(B.LEVELS_ABOVE_ONE, line, { headerPrice: ctx.headerPrice === undefined ? PRICE : ctx.headerPrice }) };
  };
  it('today so far shows → the line shows, never changing the card\'s own numbers', () => {
    const { line, card } = cardWith({});
    expect(line.today).toBeTruthy();
    expect(card.today).toMatch(/^From today’s \$205\.00 so far: \d+\.\d$/);
    const quiet = levelsCardOf(B.LEVELS_ABOVE_ONE, readLineOf(B.LEVELS_ABOVE_ONE, {}));
    expect({ ...card, today: null }).toEqual(quiet);
  });
  it.each([
    ['today is not a session', { todayIsSession: false }],
    ['today\'s session has not opened', { sessionOpened: false }],
    ['today is the record\'s own day', { todayEt: SESSION }],
    ['the header has no price', { headerPrice: null }],
    ['the header prints four places (under $1)', { headerPrice: '0.9999' }],
  ])('TD-1 off alone — %s: no today so far, no LV-5 line', (_, ctx) => {
    const { line, card } = cardWith(ctx);
    expect(line.today).toBeNull();
    expect(card.today).toBeNull();
  });
  it('TD-6: on the Battle chart today so far shows, and so does the line', () => {
    const { line, card } = cardWith({ battle: true });
    expect(line.today).toBeTruthy();
    expect(card.today).toMatch(/^From today’s/);
  });
});

describe('the strip: the levels card last, with its own tab', () => {
  it('appended after the rules; its tab goes to it; the strip\'s own cards and tabs unchanged', () => {
    const line = readLineOf(B.VALID_PULLBACK, {});
    const strip = stripOf(B.VALID_PULLBACK, line);
    const card = levelsCardOf(B.VALID_PULLBACK, line);
    const s = withLevels(strip, card);
    expect(s.cards.slice(0, -1)).toEqual(strip.cards);
    expect(s.cards.at(-1)).toBe(card);
    expect(s.tabs.slice(0, -1)).toEqual(strip.tabs);
    expect(s.tabs.at(-1)).toEqual({ key: 'levels', label: 'Levels', sub: null, dim: false, index: strip.cards.length });
  });
  it('no card: the strip is returned as it was (the same object)', () => {
    const line = readLineOf(B.VALID_BREAKOUT, {});
    const strip = stripOf(B.VALID_BREAKOUT, line);
    expect(withLevels(strip, null)).toBe(strip);
    expect(withLevels(null, null)).toBeNull();
  });
});

describe('FA-1 (build prompt of 4 Dec 2026): on a battle mount, one line under the footer — not the agent\'s plan', () => {
  it('the full card and LV-6\'s carry it, naming the agent the action row names', () => {
    expect(cardOf({}, { agent: 'Juno' }).agentLine).toBe('Not Juno’s plan. Juno sets its own exits.');
    expect(C.levels.notAgents('Juno')).toBe('Not Juno’s plan. Juno sets its own exits.');
    const noTarget = cardOf({ H: 100 }, { agent: 'Momentum Chaser' });
    expect(noTarget.state).toBe('noTarget');
    expect(noTarget.agentLine).toBe('Not Momentum Chaser’s plan. Momentum Chaser sets its own exits.');
    expect(levelsCardText(noTarget).slice(-2)).toEqual([C.levels.foot, noTarget.agentLine]);
  });
  it('LV-7 has no footer, so no line; no agent (a browse mount), no line', () => {
    expect(cardOf({ ATR: 0 }, { agent: 'Juno' }).agentLine ?? null).toBeNull();
    expect(cardOf({}).agentLine).toBeNull();
    expect(cardOf({}, { agent: '' }).agentLine).toBeNull();
    expect(cardOf({}, { agent: null }).agentLine).toBeNull();
  });
});

describe('the card\'s lines as text', () => {
  it('full, with the LV-5 line; on the Battle chart no cites (ST-11)', () => {
    const card = cardOf({ today: 'x' }, { headerPrice: '100.00' });
    expect(levelsCardText(card)).toEqual([
      'The setup’s levels · as of Tue Nov 17 close',
      'Stop · $96.00 · below 4 · risk $4.00 · 4.0%',
      'Target · $106.00 · at 5 · reward $6.00 · 6.0%',
      'Reward against risk 1.5',
      'From today’s $100.00 so far: 1.5',
      'Pullback and Resume · levels v0.1 · the shape of the bet, not a recommendation',
    ]);
    expect(levelsCardText(card, { battle: true })[1]).toBe('Stop · $96.00 · risk $4.00 · 4.0%');
  });
  it('LV-11: no state\'s lines say will, likely, should, buy, sell, odds, win or live (FA-1\'s line too, with a name)', () => {
    const cards = [cardOf({}), cardOf({ H: 101 }), cardOf({ H: 100 }), cardOf({ ATR: 0 }), cardOf({ today: 'x' }, { headerPrice: '95.00' }), cardOf({ today: 'x' }, { headerPrice: '107.00' }),
      cardOf({}, { agent: 'Juno' }), cardOf({ H: 100 }, { agent: 'Momentum Chaser' })];
    expect(cards.filter((c) => c.agentLine)).toHaveLength(2); // premise: the sweep reads the agent's line
    const words = cards.flatMap((c) => levelsCardText(c)).join('\n');
    for (const w of ['will', 'likely', 'should', 'buy', 'sell', 'odds', 'win', 'live']) expect(new RegExp(`\\b${w}\\b`, 'i').test(words), w).toBe(false);
  });
});
