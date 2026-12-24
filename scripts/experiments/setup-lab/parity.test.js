// scripts/experiments/setup-lab/parity.test.js
//
// The offline setup lab, THE PARITY CHECKS, over a made-up market (__fixtures__/market.mjs). The numbers of the real run are
// in the build record; these rows hold the same three checks on prices small enough to run with the suite, and show that
// each check sees a planted difference.
//   the scan's rows     made by the scan's own rowOf from task 5.1's own facts: the two Trend Follower cards fire exactly where
//                       a row says setup with that pattern, the 17 readings are equal, and the independence mark is the scan's
//   Astra's count       evaluateCards, unchanged, on the same histories: the 34 cards fire exactly where Astra's do
//   a stored split      the lab withholds, the scan's facts and Astra's count restate: said by name, with the split's date

import { beforeAll, describe, expect, it } from 'vitest';
import { marketOf, scanRowsOf, SESSIONS, STOCKS } from './__fixtures__/market.mjs';
import { cardOf } from './cards.mjs';
import { LAB_VERSION, WHY } from './constants.mjs';
import { astraParity, classOf, floatTieOf, mergeAstra, NOT_EXPRESSIBLE, scanParity, TF_PATTERNS } from './parity.mjs';
import { SCAN_READINGS } from './readings.mjs';
import { OWN_PACKS, readPacks } from './run.mjs';

const LONG = 120_000;
const astraCards = () => readPacks([OWN_PACKS[1]]);
const total = (cards, pick) => cards.reduce((a, c) => a + pick(c), 0);

describe('the scan\'s rows (acceptance 1 and 3)', () => {
  let rows;
  let result;
  beforeAll(async () => {
    const m = marketOf();
    rows = scanRowsOf(m);
    result = await scanParity({ input: m.input, rows });
  }, LONG);
  const withRows = async (change) => {
    const copy = rows.map((r) => r);
    change(copy);
    return scanParity({ input: marketOf().input, rows: copy });
  };
  const edited = (row, change) => { const r = structuredClone(row); change(r); return r; };

  it('the rows are the scan\'s own: one for every stock and night, with the 17 readings under the names the lab uses', () => {
    expect(rows).toHaveLength(STOCKS.length * SESSIONS.length);
    expect(Object.keys(rows[0].readings)).toEqual(SCAN_READINGS);
    expect(result).toMatchObject({ lab: LAB_VERSION, rows: rows.length, stockNights: rows.length, stockNightsWithNoRow: 0, rowsOfAnUnknownStock: 0, rowsOfAnUnknownNight: 0 });
  });
  it('the two Trend Follower cards fire exactly where a row says setup with that pattern', () => {
    expect(TF_PATTERNS).toEqual({ 'tf1-breakout': 'breakout', 'tf1-pullback-resume': 'pullback_resume' });
    expect(result.patterns.map((p) => [p.card, p.pattern, p.differences, p.labFires === p.scanFires, p.listed.length])).toEqual([['tf1-breakout@1', 'breakout', 0, true, 0], ['tf1-pullback-resume@1', 'pullback_resume', 0, true, 0]]);
    expect(result.patterns[0].labFires).toBeGreaterThan(0);
    expect(result.patterns[1].labFires).toBeGreaterThan(100);
    expect(result.patterns[1].labFires).toBe(rows.filter((r) => r.answer === 'setup' && r.patternsSatisfied.includes('pullback_resume')).length);
  });
  it('the 17 readings are the same number over the same sessions wherever both hold one', () => {
    for (const r of result.readings) {
      expect([r.id, r.differentCount, r.windowDifferentCount]).toEqual([r.id, 0, 0]);
      expect(r.both, r.id).toBeGreaterThan(2000);
      expect([r.equal, r.sameWindow], r.id).toEqual([r.both, r.both]);
      expect(r.both + r.scanOnly + r.labOnly + r.neither, r.id).toBe(rows.length);
      // no split in this market: the scan has no number the lab lacks
      expect(r.scanOnly, r.id).toBe(0);
    }
    expect(result.readings.map((r) => r.id)).toEqual(SCAN_READINGS);
  });
  it('the scan\'s window and the lab\'s are refused on the same stock-nights', () => {
    expect(result.window).toMatchObject({ sessions: 55, agree: rows.length, onlyScanRefuses: [], onlyLabRefuses: [] });
    expect(result.window.labWindowRefused[WHY.notTrusted]).toBeGreaterThan(0);
    expect(result.window.labWindowRefused[WHY.notTrusted]).toBe(result.window.scanCouldNotJudge['not_trusted:not_trusted']);
  });
  it('the independence mark of the Pullback and Resume card is the scan\'s own, fire by fire', () => {
    const marks = result.independence;
    expect(marks).toMatchObject({ card: 'tf1-pullback-resume@1', compared: result.patterns[1].labFires, differ: 0, differences: [] });
    expect(marks.same).toBe(marks.compared);
    expect(marks.scanCounts).toBeGreaterThan(10);
    expect(marks.scanCounts).toBeLessThan(marks.compared);
    expect(marks.labCounts).toBe(marks.scanCounts);
  });

  describe('planted in the rows: each check sees its difference', () => {
    const setupAt = () => rows.findIndex((r) => r.answer === 'setup' && r.patternsSatisfied.includes('pullback_resume'));
    it('a row that drops its pattern', async () => {
      const at = setupAt();
      const r = await withRows((copy) => { copy[at] = edited(rows[at], (x) => { x.patternsSatisfied = x.patternsSatisfied.filter((p) => p !== 'pullback_resume'); }); });
      expect(r.patterns[1]).toMatchObject({ differences: 1, listed: [{ symbol: rows[at].symbol, night: rows[at].session, lab: 'fire', scan: 'no' }] });
      expect(r.patterns[0].differences).toBe(0);
    }, LONG);
    it('a row that claims a breakout the lab does not see', async () => {
      const at = rows.findIndex((r) => r.answer === 'setup' && !r.patternsSatisfied.includes('breakout'));
      const r = await withRows((copy) => { copy[at] = edited(rows[at], (x) => { x.patternsSatisfied = [...x.patternsSatisfied, 'breakout']; }); });
      expect(r.patterns[0]).toMatchObject({ differences: 1, listed: [{ symbol: rows[at].symbol, night: rows[at].session, lab: 'no', scan: 'fire' }] });
    }, LONG);
    it('a reading off by its last digit, and a reading over other sessions', async () => {
      const at = rows.findIndex((r) => r.readings['tf1/sma20'].value !== null);
      const r = await withRows((copy) => {
        copy[at] = edited(rows[at], (x) => { x.readings['tf1/sma20'].value = Number((x.readings['tf1/sma20'].value + 0.0001).toFixed(4)); x.readings['tf1/atr14'].from = SESSIONS[0]; });
      });
      const by = Object.fromEntries(r.readings.map((x) => [x.id, x]));
      expect(by['tf1/sma20']).toMatchObject({ differentCount: 1, different: [{ symbol: rows[at].symbol, night: rows[at].session, scan: rows[at].readings['tf1/sma20'].value + 0.0001 }] });
      expect(by['tf1/sma20'].equal).toBe(by['tf1/sma20'].both - 1);
      expect(by['tf1/atr14']).toMatchObject({ differentCount: 0, windowDifferentCount: 1 });
      expect(total(r.readings, (x) => x.differentCount + x.windowDifferentCount)).toBe(2);
    }, LONG);
    it('a row the scan could not judge where the lab\'s window is held', async () => {
      const at = rows.findIndex((r) => r.answer === 'nothing_yet');
      const r = await withRows((copy) => { copy[at] = edited(rows[at], (x) => { x.answer = 'not_judged'; x.why = 'missing_bar'; x.whyBy = 'adapter'; }); });
      expect(r.window.agree).toBe(rows.length - 1);
      expect(r.window.onlyScanRefuses).toEqual([{ symbol: rows[at].symbol, night: rows[at].session, scanWhy: 'adapter:missing_bar' }]);
    }, LONG);
    it('a missing row, and a row of a stock the input does not hold', async () => {
      const r = await withRows((copy) => { copy.pop(); copy[0] = { ...rows[0], symbol: 'ZZZZ' }; });
      expect(r).toMatchObject({ stockNightsWithNoRow: 2, rowsOfAnUnknownStock: 1 });
    }, LONG);
    it('rows whose levels are taken away: the scan\'s mark no longer counts them, and every fire the lab counts is listed', async () => {
      const r = await withRows((copy) => copy.forEach((row, at) => { if (row.levels) copy[at] = edited(row, (x) => { x.levels = null; x.levelsWhy = 'planted'; }); }));
      expect(r.independence.scanCounts).toBe(0);
      expect(r.independence.labCounts).toBe(result.independence.labCounts);
      expect(r.independence.differ).toBeGreaterThanOrEqual(r.independence.labCounts);
      expect(r.independence.differences[0]).toMatchObject({ scan: { counts: false, eligible: false }, lab: { counts: true, eligible: true } });
    }, LONG);
  });
});

describe('Astra\'s count (acceptance 2)', () => {
  let whole;
  let input;
  beforeAll(() => {
    input = marketOf().input;
    whole = astraParity({ input, cards: astraCards() });
  }, LONG);

  it('each of the 34 cards fires exactly where Astra\'s evaluateCards fires, and fires somewhere', () => {
    expect(whole.cards).toHaveLength(34);
    for (const c of whole.cards) {
      expect([c.key, c.differences, c.listed.length], c.key).toEqual([c.key, 0, 0]);
      expect(c.labFires, c.key).toBeGreaterThan(0);
      expect(c.astraFires, c.key).toBe(c.labFires);
      // and never one fires where the other says no: a "could not be judged" beside a "no" is all that is left
      expect([c.table[0][1], c.table[1][0], c.table[1][2], c.table[2][1]], c.key).toEqual([0, 0, 0, 0]);
    }
    expect(whole).toMatchObject({ lab: LAB_VERSION, part: '1/1', stocks: STOCKS.length, stockNights: STOCKS.length * SESSIONS.length });
  });
  it('planted: a card with one number changed no longer agrees', () => {
    const doc = structuredClone(astraCards().find((c) => c.doc.source.key === '17').doc);
    const leaf = doc.conditions.all.find((c) => c.factor !== undefined);
    leaf.factor += 0.4;
    const changed = astraParity({ input: marketOf().input, cards: [cardOf(doc)] });
    expect(changed.cards[0].differences).toBeGreaterThan(0);
    expect(changed.cards[0].byClass).toEqual({ unexplained: changed.cards[0].differences });
    expect(changed.cards[0].listed[0]).toMatchObject({ lab: 'no', astra: 'fire', class: 'unexplained' });
  }, LONG);
  it('the count cut in parts adds up to the whole, and a part missing or twice is refused', () => {
    const parts = [1, 2, 3].map((k) => astraParity({ input: marketOf().input, cards: astraCards(), part: [k, 3] }));
    expect(parts.map((p) => p.stocks)).toEqual([6, 5, 5]);
    const merged = mergeAstra(parts);
    expect(merged).toMatchObject({ parts: ['1/3', '2/3', '3/3'], stocks: STOCKS.length, stockNights: whole.stockNights, expressed: 34 });
    merged.cards.forEach((c, n) => {
      expect([c.key, c.labFires, c.astraFires, c.differences]).toEqual([whole.cards[n].key, whole.cards[n].labFires, whole.cards[n].astraFires, 0]);
      expect(c.table.lab_fire.astra_fire).toBe(whole.cards[n].table[1][1]);
      expect(c.table.lab_not_judged.astra_not_judged).toBe(whole.cards[n].table[2][2]);
    });
    expect(() => mergeAstra(parts.slice(0, 2))).toThrow(/the parts are 1\/3, 2\/3: a count cut in 3 needs each of 1\/3 to 3\/3 once/);
    expect(() => mergeAstra([parts[0], parts[0], parts[2]])).toThrow(/a count cut in 3 needs each/);
    expect(() => mergeAstra([parts[0], parts[1], { ...parts[2], inputSha256: 'another' }])).toThrow(/the parts are of different inputs or lab versions/);
  }, LONG);
  it('the cards of the count the form cannot express, each with the one thing it lacks', () => {
    const merged = mergeAstra([whole]);
    expect(merged.notExpressed.map((x) => x.key)).toEqual(['9v', '12q', '12vq', '13q', '13vq', '15q', '15vq']);
    expect(Object.keys(NOT_EXPRESSIBLE).sort()).toEqual(merged.notExpressed.map((x) => x.key).sort());
    for (const x of merged.notExpressed) expect(x.lacks).toBe(NOT_EXPRESSIBLE[x.key]);
    expect(NOT_EXPRESSIBLE['9v']).toMatch(/who is in the game/);
    expect(NOT_EXPRESSIBLE['12q']).toMatch(/quality score/);
  });
});

describe('a stored split: the lab withholds, the scan\'s facts and Astra\'s count restate', () => {
  const SPLIT = 100;
  const split = () => marketOf({
    // a two-for-one split: before its date the kept prices are twice as high and the volume half
    bars: (all) => { for (const x of all.get('AAPL')) if (x.date < SESSIONS[SPLIT]) Object.assign(x, { open: x.open * 2, high: x.high * 2, low: x.low * 2, close: x.close * 2, volume: Math.round(x.volume / 2) }); },
    splits: { AAPL: [{ date: SESSIONS[SPLIT], ratio: 2 }] },
  });
  let scan;
  let astra;
  beforeAll(async () => {
    const m = split();
    scan = await scanParity({ input: m.input, rows: scanRowsOf(m) });
    astra = astraParity({ input: split().input, cards: astraCards() });
  }, LONG);

  it('the scan and the lab refuse the same windows, and no card or reading differs', () => {
    expect(scan.patterns.map((p) => p.differences)).toEqual([0, 0]);
    expect(total(scan.readings, (r) => r.differentCount + r.windowDifferentCount)).toBe(0);
    expect(scan.window).toMatchObject({ onlyScanRefuses: [], onlyLabRefuses: [] });
    // 54 nights of AAPL have the split inside their 55 sessions
    expect(scan.window.labWindowRefused[WHY.split]).toBe(54);
    expect(scan.independence.differ).toBe(0);
  });
  it('the facts the scan copied restated across the split are numbers in its rows and not known in the lab: counted, by name', () => {
    const by = Object.fromEntries(scan.readings.map((r) => [r.id, r]));
    for (const id of ['facts/swing14', 'facts/swing_rank', 'facts/dollar_volume20', 'facts/liquidity_tier']) {
      expect(by[id].scanOnly, id).toBeGreaterThan(10);
      expect(by[id].scanOnlyRestated, id).toBe(by[id].scanOnly);
      expect(by[id].scanOnlyByLabWhy, id).toEqual({ [WHY.split]: by[id].scanOnly });
    }
    expect(by['facts/swing14'].scanOnly).toBe(14);
    expect(by['facts/dollar_volume20'].scanOnly).toBe(19);
    for (const id of SCAN_READINGS.filter((x) => x.startsWith('tf1/'))) expect(by[id].scanOnly, id).toBe(0);
  });
  it('where Astra\'s count fires across the split and the lab could not judge, the difference is said with the split\'s date and ratio', () => {
    const listed = astra.cards.flatMap((c) => c.listed.map((d) => ({ ...d, key: c.key })));
    expect(listed.length).toBeGreaterThan(0);
    expect(total(astra.cards, (c) => c.differences)).toBe(listed.length);
    for (const d of listed) {
      expect(d, `${d.key} ${d.night}`).toMatchObject({ symbol: 'AAPL', lab: 'not_judged', labWhy: WHY.split, astra: 'fire', class: 'lab_withholds_across_split', detail: { whose: 'AAPL', restated: [{ date: SESSIONS[SPLIT], ratio: 2 }], astraWindow: 'restated' } });
      expect(d.night >= SESSIONS[SPLIT]).toBe(true);
    }
    for (const c of astra.cards) {
      expect(Object.keys(c.byClass).filter((k) => k !== 'lab_withholds_across_split'), c.key).toEqual([]);
      // the lab never fires where Astra's count does not
      expect([c.table[1][0], c.table[1][2]], c.key).toEqual([0, 0]);
    }
  });
  it.each([['the stock\'s sector fund', 'XLK', `fund_${WHY.split}`], ['SPY', 'SPY', `spy_${WHY.split}`]])('a split of %s: the difference is shown on that symbol\'s own window, not the stock\'s', (_, symbol, why) => {
    const m = marketOf({
      bars: (all) => { for (const x of all.get(symbol)) if (x.date < SESSIONS[SPLIT]) Object.assign(x, { open: x.open * 2, high: x.high * 2, low: x.low * 2, close: x.close * 2, volume: Math.round(x.volume / 2) }); },
      splits: { [symbol]: [{ date: SESSIONS[SPLIT], ratio: 2 }] },
    });
    const result = astraParity({ input: m.input, cards: astraCards() });
    const listed = result.cards.flatMap((c) => c.listed);
    expect(listed.length).toBeGreaterThan(0);
    for (const d of listed) expect(d).toMatchObject({ lab: 'not_judged', labWhy: why, astra: 'fire', class: 'lab_withholds_across_split', detail: { whose: symbol, restated: [{ date: SESSIONS[SPLIT], ratio: 2 }], astraWindow: 'restated' } });
    // the stock's own window restated nothing: read on it, the same difference would have had nothing to show
    expect(listed.every((d) => d.symbol !== symbol)).toBe(true);
  }, LONG);
});

describe('a difference is explained only by what proves it', () => {
  const [NO, FIRE, NOT_JUDGED] = [0, 1, 2];
  const restated = [{ date: '2026-05-28', ratio: 2 }];
  const labAlone = { exactSaysNarrowest: true, floatSaysNarrowest: false, yesterday: [37, 35.91], sessionsBefore: 5, other: [35.91, 34.82], float: [37 - 35.91, 35.91 - 34.82], exactlyEqual: true };
  const astraAlone = { ...labAlone, exactSaysNarrowest: false, floatSaysNarrowest: true };
  const kindOf = (a) => classOf({ key: '5', why: null, ...a }).kind;

  it('across a split: the lab could not judge for a split, Astra\'s count fires, and Astra\'s reader restated one', () => {
    const split = { lab: NOT_JUDGED, astra: FIRE, why: WHY.split, whose: 'AAPL', restated, astraWindow: 'restated' };
    expect(classOf({ key: '5', ...split })).toEqual({ kind: 'lab_withholds_across_split', detail: { whose: 'AAPL', restated, astraWindow: 'restated' } });
    expect(kindOf({ ...split, why: `fund_${WHY.split}`, whose: 'XLK' })).toBe('lab_withholds_across_split');
    expect(kindOf({ ...split, why: `spy_${WHY.split}`, whose: 'SPY' })).toBe('lab_withholds_across_split');
    // a split refusal with nothing restated in that window proves nothing
    expect(classOf({ key: '5', ...split, restated: [], astraWindow: 'nothing_restated' })).toEqual({ kind: 'unexplained', detail: { whose: 'AAPL', restated: [], astraWindow: 'nothing_restated' } });
    expect(kindOf({ ...split, restated: null, astraWindow: 'split_in_window' })).toBe('unexplained');
    // another reason the lab could not judge is not a split, whatever was restated
    for (const why of [WHY.volume, WHY.tooFew, WHY.gap, WHY.notTrusted, WHY.splitUnverified, WHY.splitsUnknown, null]) expect(kindOf({ ...split, why }), String(why)).toBe('unexplained');
    // and it explains only that side: the lab not judged, Astra's count firing
    expect(kindOf({ ...split, lab: NO })).toBe('unexplained');
    expect(kindOf({ ...split, lab: FIRE, astra: NO })).toBe('unexplained');
  });

  it('a tie floating point breaks: a tight-day card, and the tight-day test itself says the two different things', () => {
    expect(classOf({ key: '3', lab: FIRE, astra: NO, why: null, tie: labAlone })).toEqual({ kind: 'float_tie', detail: labAlone });
    expect(kindOf({ key: '3v', lab: FIRE, astra: NO, tie: labAlone })).toBe('float_tie');
    expect(kindOf({ key: '3', lab: NO, astra: FIRE, tie: astraAlone })).toBe('float_tie');
    // the test says the opposite of what the two sides did: it explains nothing
    expect(kindOf({ key: '3', lab: FIRE, astra: NO, tie: astraAlone })).toBe('unexplained');
    expect(kindOf({ key: '3', lab: NO, astra: FIRE, tie: labAlone })).toBe('unexplained');
    // no such pair of ranges, another card, or Astra's count not judging at all
    expect(kindOf({ key: '3', lab: FIRE, astra: NO, tie: null })).toBe('unexplained');
    expect(kindOf({ key: '5', lab: FIRE, astra: NO, tie: labAlone })).toBe('unexplained');
    expect(kindOf({ key: '3', lab: FIRE, astra: NOT_JUDGED, tie: labAlone })).toBe('unexplained');
  });
});

describe('a tie that floating point breaks (Astra\'s cards 3 and 3v)', () => {
  const wide = { high: 50, low: 40 };
  const stockOf = (bars) => ({ bar: bars, has: (i) => i >= 0 && i < bars.length && bars[i] !== null });
  it('yesterday\'s range and an earlier one, equal as decimals and unequal as doubles, are found and given', () => {
    const bars = Array.from({ length: 11 }, () => ({ ...wide }));
    bars[9] = { high: 37, low: 35.91 };
    bars[5] = { high: 35.91, low: 34.82 };
    expect(37 - 35.91 > 35.91 - 34.82).toBe(true);
    // in exact decimals yesterday's range is the narrowest of the seven (level with one of them); the app's own function,
    // subtracting in floating point, says it is not
    expect(floatTieOf(stockOf(bars), 10)).toEqual({ exactSaysNarrowest: true, floatSaysNarrowest: false, yesterday: [37, 35.91], sessionsBefore: 5, other: [35.91, 34.82], float: [37 - 35.91, 35.91 - 34.82], exactlyEqual: true });
  });
  it('a pair floating point orders wrongly that does not change the answer explains nothing: a narrower day elsewhere decides', () => {
    const bars = Array.from({ length: 11 }, () => ({ ...wide }));
    bars[9] = { high: 37, low: 35.91 };
    bars[5] = { high: 35.91, low: 34.82 };
    // a day plainly narrower than yesterday: both ways say yesterday is not the narrowest
    bars[7] = { high: 40, low: 39.5 };
    expect(floatTieOf(stockOf(bars), 10)).toBeNull();
  });
  it('the other way round: floating point calls a wider day level with a narrower one', () => {
    const bars = Array.from({ length: 11 }, () => ({ ...wide }));
    // yesterday's range is a hair wider in exact decimals where its floating-point subtraction comes out level or under
    bars[9] = { high: 35.91, low: 34.82 };
    bars[5] = { high: 37, low: 35.91 };
    expect(35.91 - 34.82 <= 37 - 35.91).toBe(true);
    // exactly equal ranges: both ways say narrowest, so there is nothing to explain
    expect(floatTieOf(stockOf(bars), 10)).toBeNull();
  });
  it('no such pair: nothing is found, so the difference stays unexplained', () => {
    const bars = Array.from({ length: 11 }, () => ({ ...wide }));
    bars[9] = { high: 37, low: 35.9 };
    expect(floatTieOf(stockOf(bars), 10)).toBeNull();
    expect(floatTieOf(stockOf(bars.slice(6)), 4)).toBeNull();
  });
});
