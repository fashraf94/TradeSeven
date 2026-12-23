// api/_utils/factSheet/stock.test.js
//
// Beta task 5.3 — THE STOCK PART, fact by fact, through the folder's own reader over stored documents. The bars the moves
// rest on are set by hand (__fixtures__/stored.js CLOSES), and so is every expected number.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { FACT_NAMES, FACT_REASONS } from '../dailyBars/constants.js';
import { historyOf, moveOf as moveOfNightly } from '../dailyBars/facts.js';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { EMPTY_SLOTS, FACT_READERS, REASONS, REFUSALS, factsOf } from './model.js';
import { ALL_TICKERS, FROM_CODE, GAME_LIST_ON, GAME_NAMES_ON, listRecord } from './source.js';
import { readFactSheet, readNightShared } from './reader.js';
import { NIGHT, barsOf, followedPlan, nightDocOf, priceDocs, riskFactsDoc, sessionsThrough } from './__fixtures__/stored.js';

const sheetOf = async (docs, over = {}) => {
  const r = await readFactSheet(makeWakeDb(docs), { symbol: 'DE', night: NIGHT, ...over });
  expect(r.ok, r.code).toBe(true);
  return r.sheet;
};
const TONIGHT = { asOf: NIGHT, from: ['dailyBars/DE_2026'] };

describe('the stock part, fact by fact', () => {
  it('who: symbol, name, sector, sector fund and whether it is one of the 228, each with its date and source', async () => {
    const { who } = (await sheetOf(priceDocs())).stock;
    expect(who).toEqual({
      symbol: { value: 'DE', asOf: NIGHT, from: [FROM_CODE.list] },
      name: { value: 'Deere & Company', asOf: '2026-11-26', from: ['code:api/_utils/sharedResearch/gameCompanyNames.js'], sessionsOld: 16 },
      sector: { value: 'Industrials', asOf: NIGHT, from: [FROM_CODE.list, 'code:api/_utils/rankingConfig.js'] },
      sectorFund: { value: 'XLI', asOf: NIGHT, from: [FROM_CODE.list] },
      inGame: { value: true, asOf: NIGHT, from: ['code:api/_utils/rankingConfig.js'] },
    });
  });
  it('a research stock: the directory\'s name and its date, and not one of the 228', async () => {
    const { who } = (await sheetOf(priceDocs({ symbols: ['A', 'XLV', 'SPY'] }), { symbol: 'A' })).stock;
    expect(who.name).toEqual({ value: 'Agilent Technologies Inc', asOf: listRecord().directoryGeneratedOn, from: [FROM_CODE.listNames], sessionsOld: 16 });
    expect([who.sectorFund.value, who.inGame.value]).toEqual(['XLV', false]);
  });
  it('a fact read from code names the file it came from, and the file is there', () => {
    for (const from of Object.values(FROM_CODE)) expect([from.startsWith('code:api/_utils/'), existsSync(new URL(`../../../${from.slice('code:'.length)}`, import.meta.url))], from).toEqual([true, true]);
  });
  it('the 228 names carry the day their own file says they were fetched', () => {
    const text = readFileSync(new URL('../sharedResearch/gameCompanyNames.js', import.meta.url), 'utf8');
    expect(/saved fetch \((\d{4}-\d{2}-\d{2})T/.exec(text)?.[1]).toBe(GAME_NAMES_ON);
  });
  it('whether it is one of the 228 is said from the day that list last changed, and not for a night before', async () => {
    const inGame = async (night) => (await sheetOf(priceDocs({ night }), { night })).stock.who.inGame;
    expect(await inGame('2026-10-26')).toEqual({ value: true, asOf: '2026-10-26', from: [FROM_CODE.sectors] });
    expect(await inGame('2026-10-23')).toEqual({ value: null, why: 'dated_after_the_night' });
    // the list GAME_LIST_ON is about. When it changes, set that day to the day of the change, then this
    expect([GAME_LIST_ON, ALL_TICKERS.length, createHash('sha256').update([...ALL_TICKERS].sort().join()).digest('hex').slice(0, 12)]).toEqual(['2026-10-25', 228, 'a6a650aab7cc']);
  });
  it('last price: the night\'s own bar, raw, and the prior close with its own date', async () => {
    const { price } = (await sheetOf(priceDocs())).stock;
    const bar = barsOf('DE')[NIGHT];
    expect([bar.close, bar.open]).toEqual([490.02, 484.9]);
    expect(price).toEqual({
      close: { value: 490.02, ...TONIGHT }, open: { value: 484.9, ...TONIGHT }, high: { value: bar.high, ...TONIGHT }, low: { value: bar.low, ...TONIGHT },
      volume: { value: bar.volume, ...TONIGHT }, priorClose: { value: 486.31, asOf: '2026-12-17', from: ['dailyBars/DE_2026'], sessionsOld: 1 },
    });
    expect(bar.high).not.toBe(bar.low);
  });
  it('the moves over the same window, three side by side, each on raw closes', async () => {
    const { moves } = (await sheetOf(priceDocs())).stock;
    const row = (from, stock, fund, spy) => Object.fromEntries([['stock', stock, 'DE'], ['sectorFund', fund, 'XLI'], ['spy', spy, 'SPY']]
      .map(([who, value, symbol]) => [who, { value, asOf: NIGHT, from: [`dailyBars/${symbol}_2026`], window: { from, to: NIGHT } }]));
    expect(moves).toEqual({
      lastSession: row('2026-12-17', 490.02 / 486.31 - 1, 165.98 / 163.64 - 1, 727.39 / 719.14 - 1),
      overnight: row('2026-12-17', 484.9 / 486.31 - 1, 163.93 / 163.64 - 1, 716.97 / 719.14 - 1),
      fiveSessions: row('2026-12-11', 490.02 / 477.7 - 1, 165.98 / 163.51 - 1, 727.39 / 705.29 - 1),
      twentySessions: row('2026-11-19', 490.02 / 471.13 - 1, 165.98 / 161.36 - 1, 727.39 / 715.87 - 1),
    });
    // by hand: 490.02 ÷ 486.31 = 1.00762888…; 484.90 ÷ 486.31 = 0.99710061…; 490.02 ÷ 477.70 = 1.02579024…; 490.02 ÷ 471.13 = 1.04009509…
    expect(moves.lastSession.stock.value).toBeCloseTo(0.0076289, 7);
    expect(moves.overnight.stock.value).toBeCloseTo(-0.0028994, 7);
    expect(moves.fiveSessions.stock.value).toBeCloseTo(0.0257902, 7);
    expect(moves.twentySessions.stock.value).toBeCloseTo(0.0400951, 7);
  });
  it('the last session\'s move is task 5.1\'s own number on a night with no split', async () => {
    const h = historyOf({ symbol: 'DE', bars: Object.entries(barsOf('DE')).map(([date, b]) => ({ date, ...b })) });
    const nights = new Map(sessionsThrough(NIGHT).map((d) => [d, nightDocOf(d)]));
    expect((await sheetOf(priceDocs())).stock.moves.lastSession.stock.value).toBe(moveOfNightly(h, NIGHT, nights).value);
  });
  it('range: the highest and lowest close kept with their dates, and where the history starts', async () => {
    const { range } = (await sheetOf(priceDocs())).stock;
    expect(range).toEqual({
      highestClose: { value: 512.4, ...TONIGHT, on: '2026-03-04' },
      lowestClose: { value: 401.9, ...TONIGHT, on: '2026-08-20' },
      historyStart: { value: '2026-01-02', ...TONIGHT },
    });
  });
  it('range: two sessions with the same close give the later one\'s date', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].bars['2026-05-06'].close = 512.4;
    docs['dailyBars/DE_2026'].bars['2026-02-03'].close = 401.9;
    const { range } = (await sheetOf(docs)).stock;
    expect([range.highestClose.on, range.lowestClose.on]).toEqual(['2026-05-06', '2026-08-20']);
  });
  it('risk facts: task 5.1\'s stored document, copied but for its two lists of 120 moves, with one number of each named as its value', async () => {
    const docs = priceDocs();
    const stored = await riskFactsDoc(docs, 'DE');
    docs[`dailyRiskFacts/${NIGHT}_DE`] = stored;
    const { stock: { risk }, read } = await sheetOf(docs);
    expect(Object.keys(risk)).toEqual([...FACT_NAMES].sort());
    for (const name of FACT_NAMES) {
      const { ok, ...whole } = stored.facts[name];
      expect(ok, name).toBe(true);
      expect(risk[name], name).toMatchObject({ asOf: NIGHT, from: [`dailyRiskFacts/${NIGHT}_DE`] });
      const { priorMoves, moves, ...rest } = whole;
      expect([priorMoves?.length, moves?.length], name).toEqual([name === 'unusualMove' ? 120 : undefined, name === 'overnightDrops' ? 120 : undefined]);
      expect(risk[name].stored, name).toEqual(rest);
    }
    const f = stored.facts;
    expect(Object.fromEntries(FACT_NAMES.map((n) => [n, risk[n].value]))).toEqual({
      swing: f.swing.value, swingRank: 61, move: 490.02 / 486.31 - 1, moveOverSwing: f.moveOverSwing.value, unusualMove: f.unusualMove.smaller,
      overnightDrops: f.overnightDrops.worst, dollarVolume: f.dollarVolume.value, liquidityTier: 'deep', sectorFund: 165.98 / 163.64 - 1,
    });
    expect(read.stock.riskFacts).toEqual({ schemaVersion: 1, reconstruction: false, complete: true, short: [], windows: stored.windows, cutoffs: stored.cutoffs });
  });
  it('the two lists of 120 moves are not on it: every number made from them is, and `from` names the document that holds them', async () => {
    const docs = priceDocs();
    docs[`dailyRiskFacts/${NIGHT}_DE`] = await riskFactsDoc(docs, 'DE');
    const sheet = await sheetOf(docs);
    const { unusualMove, overnightDrops } = sheet.stock.risk;
    expect([Object.keys(unusualMove.stored), Object.keys(overnightDrops.stored)]).toEqual([
      ['beyond', 'line', 'lineRank', 'of', 'restated', 'size', 'smaller', 'tonight', 'window'], ['held', 'restated', 'window', 'worst'],
    ]);
    expect([unusualMove.stored.of, unusualMove.stored.lineRank, overnightDrops.stored.held, overnightDrops.stored.worst.length]).toEqual([120, 3, 120, 3]);
    const at = (fact) => docs[fact.from[0]].facts;
    expect([unusualMove.from.length, at(unusualMove).unusualMove.priorMoves.length, overnightDrops.from.length, at(overnightDrops).overnightDrops.moves.length]).toEqual([1, 120, 1, 120]);
    const longest = (v) => (v === null || typeof v !== 'object' ? 0 : Math.max(Array.isArray(v) ? v.length : 0, ...Object.values(v).map(longest)));
    expect(longest(sheet)).toBe(20); // the dollar volume's twenty days
    // nor on a fund's, nor beside a move task 5.1 measured across a split
    for (const symbol of ['XLI', 'SPY', 'DE']) {
      const other = priceDocs();
      if (symbol === 'DE') other['dailyBars/DE_2026'].splits = { [NIGHT]: { date: NIGHT, ratio: 2, split: '2/1', source: 'file' } };
      other[`dailyRiskFacts/${NIGHT}_${symbol}`] = await riskFactsDoc(other, symbol);
      const { stock } = await sheetOf(other, { symbol });
      expect([stock.risk.unusualMove.stored.of, stock.risk.overnightDrops.stored.held, stock.risk.unusualMove.stored.restated.length, longest(stock)], symbol).toEqual([120, 120, symbol === 'DE' ? 1 : 0, 20]);
    }
  });
  it('risk facts are never computed here: a wrong number stored is the number shown', async () => {
    const docs = priceDocs();
    const stored = await riskFactsDoc(docs, 'DE');
    stored.facts.swing.value = 0.123456;
    docs[`dailyRiskFacts/${NIGHT}_DE`] = stored;
    expect((await sheetOf(docs)).stock.risk.swing.value).toBe(0.123456);
  });
  it('a stored risk fact task 5.1 measured across a split is shown as stored, and says so beside it', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].splits = { [NIGHT]: { date: NIGHT, ratio: 2, split: '2/1', source: 'file' } };
    docs[`dailyRiskFacts/${NIGHT}_DE`] = await riskFactsDoc(docs, 'DE');
    const { stock } = await sheetOf(docs);
    expect([stock.moves.lastSession.stock, stock.range.highestClose, stock.range.lowestClose]).toEqual(Array(3).fill({ value: null, why: 'split_in_window' }));
    expect(stock.risk.move.stored.restated).toEqual([{ date: NIGHT, ratio: 2, split: '2/1', source: 'file' }]);
  });
  it('what could not be trusted: a clean stock has empty lists, which is an answer and not "not known"', async () => {
    const { notTrusted } = (await sheetOf(priceDocs())).stock;
    expect(Object.values(notTrusted).map((f) => [f.value, f.asOf])).toEqual(Array(4).fill([[], NIGHT]));
    const answers = ['dailyBars/DE_2026', 'dailyBarNights', 'dailySplitFiles'];
    expect([notTrusted.splits.from, notTrusted.splitAnswersUnknown.from, notTrusted.sessionsMissing.from, notTrusted.datesNotTrusted.from]).toEqual([answers, answers, answers.slice(0, 1), [FROM_CODE.notTrusted]]);
  });
  it('what could not be trusted: a split with its ratio, one with none, and every session unanswered or missing', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].splits = { '2026-04-06': { date: '2026-04-06', ratio: 1.5, split: '3/2' } };
    docs['dailyBarNights/2026-05-05'].splits.rejected = ['DE'];
    for (const d of ['2026-06-02', '2026-06-03']) docs[`dailyBarNights/${d}`].splits = null;
    for (const d of ['2026-07-07', '2026-07-08']) delete docs['dailyBars/DE_2026'].bars[d];
    const { notTrusted } = (await sheetOf(docs)).stock;
    expect([notTrusted.splits.value, notTrusted.splitAnswersUnknown.value, notTrusted.sessionsMissing.value]).toEqual([
      [{ date: '2026-04-06', ratio: 1.5 }, { date: '2026-05-05', ratio: null }], ['2026-06-02', '2026-06-03'], ['2026-07-07', '2026-07-08'],
    ]);
  });
  it('sessions before a stock\'s first price are not missing sessions', async () => {
    const docs = priceDocs();
    for (const d of Object.keys(docs['dailyBars/DE_2026'].bars)) if (d < '2026-10-01') delete docs['dailyBars/DE_2026'].bars[d];
    const { notTrusted, range } = (await sheetOf(docs)).stock;
    expect([notTrusted.sessionsMissing.value, range.historyStart.value]).toEqual([[], '2026-10-01']);
  });
  it('every empty slot is null with `not_built_yet`', async () => {
    const { later } = (await sheetOf(priceDocs())).stock;
    expect(later).toEqual(Object.fromEntries(['character', 'marketStamp', 'reportDates', 'sectorStamp', 'setupCases', 'setupLevels', 'setupRead'].map((n) => [n, { value: null, why: 'not_built_yet' }])));
  });
  it('a fund: its own prices and moves, no sector fund, no rank and no name', async () => {
    const docs = priceDocs();
    docs[`dailyRiskFacts/${NIGHT}_XLI`] = await riskFactsDoc(docs, 'XLI');
    const { stock } = await sheetOf(docs, { symbol: 'XLI' });
    const no = (why) => ({ value: null, why });
    expect([stock.who.name, stock.who.sector, stock.who.sectorFund, stock.moves.fiveSessions.sectorFund, stock.risk.swingRank, stock.risk.sectorFund])
      .toEqual([no('no_name_held'), ...Array(5).fill(no('not_a_stock'))]);
    expect([stock.moves.lastSession.stock.value, stock.risk.swing.value > 0, stock.who.inGame.value]).toEqual([165.98 / 163.64 - 1, true, false]);
  });
});

describe('splits and dates not trusted (rule 7)', () => {
  const moved = (sheet, who = 'stock') => Object.fromEntries(Object.entries(sheet.stock.moves).map(([w, m]) => [w, m[who].why ?? 'known']));
  it('a split inside a window: that window\'s move is null, the shorter ones stand, and nothing is adjusted', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].splits = { '2026-12-14': { date: '2026-12-14', ratio: 2, split: '2/1' } };
    const sheet = await sheetOf(docs);
    expect(moved(sheet)).toEqual({ lastSession: 'known', overnight: 'known', fiveSessions: 'split_in_window', twentySessions: 'split_in_window' });
    expect([moved(sheet, 'sectorFund'), moved(sheet, 'spy')]).toEqual(Array(2).fill({ lastSession: 'known', overnight: 'known', fiveSessions: 'known', twentySessions: 'known' }));
    expect(sheet.stock.range.highestClose).toEqual({ value: null, why: 'split_in_window' });
    expect(sheet.stock.price.close.value).toBe(490.02);
  });
  it('a split on the window\'s first session changes no price inside it: that close is already after it', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].splits = { '2026-12-11': { date: '2026-12-11', ratio: 2, split: '2/1' } };
    expect(moved(await sheetOf(docs))).toEqual({ lastSession: 'known', overnight: 'known', fiveSessions: 'known', twentySessions: 'split_in_window' });
  });
  it('a stored split dated on a day that is no session (Saturday the 12th) still counts', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].splits = { '2026-12-12': { date: '2026-12-12', ratio: 3, split: '3/1' } };
    const sheet = await sheetOf(docs);
    expect(moved(sheet)).toEqual({ lastSession: 'known', overnight: 'known', fiveSessions: 'split_in_window', twentySessions: 'split_in_window' });
    expect([sheet.stock.range.lowestClose.why, sheet.stock.notTrusted.splits.value]).toEqual(['split_in_window', [{ date: '2026-12-12', ratio: 3 }]]);
  });
  it('a split or a listed date inside the window is the reason given, whatever else is missing there', async () => {
    const docs = priceDocs({ symbols: ['DE', 'XLI', 'CBSH', 'XLF', 'SPY'] });
    docs['dailyBars/DE_2026'].splits = { '2026-12-16': { date: '2026-12-16', ratio: 2, split: '2/1' } };
    docs['dailyBarNights/2026-12-15'].splits = null;
    expect((await sheetOf(docs)).stock.moves.fiveSessions.stock.why).toBe('split_in_window');
    for (const s of ['DE', 'CBSH']) delete docs[`dailyBars/${s}_2026`].bars['2026-12-14'];
    const [de, cbsh] = [await sheetOf(docs), await sheetOf(docs, { symbol: 'CBSH' })];
    expect([de.stock.moves.fiveSessions.stock.why, cbsh.stock.moves.fiveSessions.stock.why, cbsh.stock.moves.twentySessions.stock.why, cbsh.stock.range.lowestClose.why]).toEqual(['split_in_window', 'gap_in_window', 'not_trusted', 'not_trusted']);
  });
  it('a stored fact about the sector fund is judged by the fund\'s own dates', async () => {
    const docs = priceDocs();
    docs[`dailyRiskFacts/${NIGHT}_DE`] = await riskFactsDoc(docs, 'DE');
    Object.assign(docs[`dailyRiskFacts/${NIGHT}_DE`].facts.sectorFund, { fund: 'CBSH', window: { from: '2026-11-30', to: NIGHT } }); // no fund is on the list, so a listed stock stands in
    const { risk } = (await sheetOf(docs)).stock;
    expect([risk.sectorFund, risk.move.value === null]).toEqual([{ value: null, why: 'not_trusted' }, false]);
  });
  it('a split of the sector fund stops the fund\'s move only', async () => {
    const docs = priceDocs();
    docs['dailyBars/XLI_2026'].splits = { [NIGHT]: { date: NIGHT, ratio: 2, split: '2/1' } };
    const sheet = await sheetOf(docs);
    expect([moved(sheet), moved(sheet, 'sectorFund')]).toEqual([
      { lastSession: 'known', overnight: 'known', fiveSessions: 'known', twentySessions: 'known' },
      { lastSession: 'split_in_window', overnight: 'split_in_window', fiveSessions: 'split_in_window', twentySessions: 'split_in_window' },
    ]);
  });
  it('a date on the "not trusted" list (CBSH, 1 Dec): the windows that hold it, its range, and the stored risk facts that rest on it', async () => {
    const docs = priceDocs({ symbols: ['CBSH', 'XLF', 'SPY'] });
    docs[`dailyRiskFacts/${NIGHT}_CBSH`] = await riskFactsDoc(docs, 'CBSH');
    const { stock } = await sheetOf(docs, { symbol: 'CBSH' });
    expect(moved({ stock })).toEqual({ lastSession: 'known', overnight: 'known', fiveSessions: 'known', twentySessions: 'not_trusted' });
    expect(stock.range.highestClose.why).toBe('not_trusted');
    expect(stock.notTrusted.datesNotTrusted.value).toEqual([{ from: '2026-12-01', to: '2026-12-01', kind: 'stock_dividend_likely' }]);
    const why = Object.fromEntries(Object.entries(stock.risk).map(([n, f]) => [n, f.why ?? 'known']));
    // the 15-bar swing starts 30 Nov, so it holds 1 Dec, and so does everything that rests on it
    expect(why).toEqual({
      swing: 'not_trusted', swingRank: 'not_trusted', moveOverSwing: 'not_trusted', unusualMove: 'not_trusted', overnightDrops: 'not_trusted',
      dollarVolume: 'not_trusted', liquidityTier: 'not_trusted', move: 'known', sectorFund: 'known',
    });
  });
  it('a listed date that is the night, or the window\'s first session, touches the window; the fund\'s fact beside it stands', async () => {
    const at = async (night) => {
      const docs = priceDocs({ symbols: ['CBSH', 'XLF', 'SPY'], night });
      docs[`dailyRiskFacts/${night}_CBSH`] = await riskFactsDoc(docs, 'CBSH', night);
      const { stock } = await sheetOf(docs, { symbol: 'CBSH', night });
      return [stock.moves.lastSession.stock.why ?? 'known', stock.risk.move.why ?? 'known', stock.risk.sectorFund.why ?? 'known', stock.moves.lastSession.sectorFund.why ?? 'known'];
    };
    for (const night of ['2026-12-01', '2026-12-02']) expect(await at(night), night).toEqual(['not_trusted', 'not_trusted', 'known', 'known']);
    for (const night of ['2026-11-30', '2026-12-03']) expect(await at(night), night).toEqual(Array(4).fill('known'));
  });
  it('the first session kept has no move into it: no answer for it is asked, so none is missing', async () => {
    for (const splits of [null, { held: true, splits: [], rejected: ['DE'] }]) {
      const docs = priceDocs();
      docs['dailyBarNights/2026-01-02'].splits = splits;
      const { range, notTrusted } = (await sheetOf(docs)).stock;
      expect([notTrusted.splitAnswersUnknown.value, notTrusted.splits.value, range.highestClose.value]).toEqual([[], [], 512.4]);
    }
  });
  it('a split on the first session kept changes no close that is kept', async () => {
    const docs = priceDocs();
    docs['dailyBars/DE_2026'].splits = { '2026-01-02': { date: '2026-01-02', ratio: 2, split: '2/1' } };
    docs['dailyBarNights/2026-01-02'].splits.rejected = ['DE'];
    const { range, notTrusted } = (await sheetOf(docs)).stock;
    expect([range.highestClose.value, notTrusted.splits.value]).toEqual([512.4, []]);
  });
  it('a listed span that runs past the night is shown only through the night', async () => {
    const night = '2026-10-27'; // ENHA's runs 26 to 29 Oct
    const { stock } = await sheetOf(priceDocs({ symbols: ['ENHA', 'XLV', 'XLK', 'XLY', 'XLI', 'XLF', 'XLP', 'XLC', 'XLB', 'XLE', 'XLU', 'XLRE', 'SPY'], night }), { symbol: 'ENHA', night });
    expect(stock.notTrusted.datesNotTrusted.value).toEqual([{ from: '2026-10-26', to: night, kind: 'reverse_split' }]);
    expect(JSON.stringify(stock)).not.toMatch(/2026-10-2[89]/);
  });
});

describe('how old a fact is (rule 6)', () => {
  it('no price on the night: the prior close and the range say how many sessions old they are, and the night\'s own facts are not known', async () => {
    const docs = priceDocs();
    for (const d of ['2026-12-16', '2026-12-17', NIGHT]) delete docs['dailyBars/DE_2026'].bars[d];
    const { stock } = await sheetOf(docs);
    expect(stock.price.priorClose).toMatchObject({ asOf: '2026-12-15', sessionsOld: 3 });
    expect([stock.range.highestClose, stock.range.historyStart].map((f) => [f.asOf, f.sessionsOld])).toEqual(Array(2).fill(['2026-12-15', 3]));
    expect(stock.price.close).toEqual({ value: null, why: 'no_bar_tonight' });
    expect(stock.notTrusted.sessionsMissing.value).toEqual(['2026-12-16', '2026-12-17', NIGHT]);
  });
  it('a fact of the night itself carries no age', async () => {
    const { stock } = await sheetOf(priceDocs());
    expect(factsOf({ stock, plan: null }).filter(([, f]) => f.asOf === NIGHT && 'sessionsOld' in f)).toEqual([]);
    expect(factsOf({ stock, plan: null }).filter(([, f]) => f.value !== null && f.asOf !== NIGHT && !(f.sessionsOld > 0))).toEqual([]);
  });
});

describe('a night in the next year', () => {
  const night = '2027-01-08'; // its window of five sessions starts on the last one of 2026
  const docs = () => priceDocs({ night });
  it('a move, the range and the prior close name the year\'s document each price came from', async () => {
    const d = docs();
    const [last, first] = [d['dailyBars/DE_2027'].bars[night].close, d['dailyBars/DE_2026'].bars['2026-12-31'].close];
    const { moves, range, price, notTrusted } = (await sheetOf(d, { night })).stock;
    const both = ['dailyBars/DE_2026', 'dailyBars/DE_2027'];
    expect(moves.fiveSessions.stock).toEqual({ value: last / first - 1, asOf: night, from: both, window: { from: '2026-12-31', to: night } });
    expect([moves.lastSession.stock.from, price.close.from, price.priorClose.from, price.priorClose.asOf]).toEqual([both.slice(1), both.slice(1), both.slice(1), '2027-01-07']);
    expect([range.highestClose, range.lowestClose, range.historyStart].map((f) => [f.value, f.from])).toEqual([[512.4, both], [401.9, both], ['2026-01-02', both]]);
    expect([notTrusted.sessionsMissing, notTrusted.splits].map((f) => [f.value, f.from.slice(0, 2)])).toEqual(Array(2).fill([[], both]));
  });
  it('the year\'s first session: the prior close is last year\'s, and a split between the two years is seen', async () => {
    const d = priceDocs({ night: '2027-01-04' });
    const of = async () => (await sheetOf(d, { night: '2027-01-04' })).stock;
    const { price, moves } = await of();
    expect(price.priorClose).toMatchObject({ value: d['dailyBars/DE_2026'].bars['2026-12-31'].close, asOf: '2026-12-31', from: ['dailyBars/DE_2026'], sessionsOld: 1 });
    expect(moves.lastSession.stock.value).toBe(price.close.value / price.priorClose.value - 1);
    d['dailyBars/DE_2027'].splits = { '2027-01-04': { date: '2027-01-04', ratio: 2, split: '2/1' } };
    expect((await of()).moves.lastSession.stock.why).toBe('split_in_window');
  });
});

describe('the list the night was kept under', () => {
  const other = (docs) => { docs[`dailyBarNights/${NIGHT}`].list = { ...listRecord(), version: 'another-list' }; return docs; };
  it('another version, and the night\'s own risk facts name the fund: that fund is used, and its document is the source', async () => {
    const docs = priceDocs();
    docs[`dailyRiskFacts/${NIGHT}_DE`] = await riskFactsDoc(docs, 'DE');
    const { stock, read } = await sheetOf(other(docs));
    expect(stock.who.sectorFund).toEqual({ value: 'XLI', asOf: NIGHT, from: [`dailyRiskFacts/${NIGHT}_DE`] });
    expect([stock.who.sector.value, stock.who.inGame.value, stock.moves.lastSession.sectorFund.value]).toEqual(['Industrials', true, 165.98 / 163.64 - 1]);
    expect(read.stock.list).toEqual({ version: listRecord().version, nightVersion: 'another-list' });
  });
  it('another version, and risk facts that are another stock\'s: they do not name this one\'s fund', async () => {
    const docs = other(priceDocs());
    docs[`dailyRiskFacts/${NIGHT}_DE`] = { ...await riskFactsDoc(priceDocs(), 'DE'), symbol: 'CAT' };
    expect((await sheetOf(docs)).stock.who.sectorFund).toEqual({ value: null, why: 'list_not_the_nights' });
  });
  it('another version and nothing stored: the sector, the fund and the fund\'s moves are not known', async () => {
    const { stock } = await sheetOf(other(priceDocs()));
    expect([stock.who.sector, stock.who.sectorFund, stock.moves.lastSession.sectorFund]).toEqual(Array(3).fill({ value: null, why: 'list_not_the_nights' }));
    expect(stock.moves.lastSession.spy.value).toBe(727.39 / 719.14 - 1);
  });
});

describe('what has no sheet', () => {
  const ask = (docs, p) => readFactSheet(makeWakeDb(docs), { symbol: 'DE', night: NIGHT, ...p });
  it.each([
    ['2026-12-19', 'night_not_a_session'], ['2026-12-25', 'night_not_a_session'], ['yesterday', 'night_not_a_session'], [null, 'night_not_a_session'], ['2025-12-31', 'night_not_a_session'],
  ])('the night %s → %s', async (night, code) => {
    expect(await ask(priceDocs(), { night })).toEqual({ ok: false, code });
    expect(await readNightShared(makeWakeDb(priceDocs()), night)).toEqual({ ok: false, code });
  });
  it('a night that is not kept, or not complete', async () => {
    const none = priceDocs();
    delete none[`dailyBarNights/${NIGHT}`];
    const partial = priceDocs();
    partial[`dailyBarNights/${NIGHT}`].status = 'partial';
    for (const docs of [none, partial]) expect(await ask(docs, {})).toEqual({ ok: false, code: 'night_not_complete' });
  });
  it('a symbol that is not on the list', async () => {
    for (const symbol of ['NOPE1', 'de', '', undefined]) expect(await ask(priceDocs(), { symbol })).toEqual({ ok: false, code: 'symbol_not_on_the_list' });
  });
  it('every code there is no sheet for is on the fixed list, and the list holds no other', async () => {
    const plan = followedPlan();
    const asked = [{ night: '2026-12-19' }, { night: '2026-12-21' }, { symbol: 'NOPE1' }, { plan: { ...plan, planId: '' } }, { symbol: 'XLI', plan }];
    const codes = [];
    for (const p of asked) codes.push((await ask(priceDocs(), p)).code);
    expect(codes.sort()).toEqual(Object.keys(REFUSALS).sort());
  });
  it('what was read for one night is never used for another', async () => {
    const db = makeWakeDb(priceDocs());
    const shared = await readNightShared(db, '2026-12-17');
    await expect(readFactSheet(db, { symbol: 'DE', night: NIGHT, shared })).rejects.toThrow('what was shared is for 2026-12-17');
  });
  it('a sheet made from what the night shares is the same sheet', async () => {
    const db = makeWakeDb(priceDocs());
    const [alone, shared] = [await readFactSheet(db, { symbol: 'DE', night: NIGHT }), await readFactSheet(db, { symbol: 'DE', night: NIGHT, shared: await readNightShared(db, NIGHT) })];
    expect(JSON.stringify(shared)).toBe(JSON.stringify(alone));
  });
});

describe('facts only (rules 1 and 2)', () => {
  it('no word of judgement in any key, stored word or reason, and every reason of task 5.1 is on the list', async () => {
    const docs = priceDocs();
    docs[`dailyRiskFacts/${NIGHT}_DE`] = await riskFactsDoc(docs, 'DE');
    const words = [JSON.stringify(await sheetOf(docs)), ...Object.keys(FACT_READERS), ...Object.entries(REASONS).flat()].join(' ');
    expect(words).not.toMatch(/\b(?:strong|weak|leading|lagging|risky|safe|cheap|expensive|good|bad|bullish|bearish|because|outperform\w*|underperform\w*|52-week)\b/i);
    expect(FACT_REASONS.filter((r) => !Object.hasOwn(REASONS, r))).toEqual([]);
  });
  it('every fact is either known, with its date and source, or null with a reason on the list, and nothing else', async () => {
    const sheet = await sheetOf(priceDocs());
    expect(factsOf(sheet).map(([p]) => p)).toEqual([...Object.keys(FACT_READERS), ...Object.keys(EMPTY_SLOTS)].filter((p) => p.startsWith('stock.')).sort());
    for (const [path, f] of factsOf(sheet)) {
      if (f.value === null) expect([Object.keys(f), Object.hasOwn(REASONS, f.why)], path).toEqual([['value', 'why'], true]);
      else expect([typeof f.asOf, Array.isArray(f.from) && f.from.length > 0], path).toEqual(['string', true]);
    }
  });
});
