// api/_utils/planChecks/readings.test.js
//
// WHAT THE JOB READS FOR ONE PLAN AND ONE NIGHT (beta task 3.2, session 2): readings.js, and the session-2 half of
// source.js (the stored prices as the check takes them). The stored prices are the fact sheet's fixture documents; the
// vendor is a double that counts every request. Nothing here leaves the file.
//
//   1. the plan's symbols, from the wake's own stored list (never the peer map)
//   2. a wake as the check takes it: the move of record, field by field
//   3. what the last check left, and the days the stored prices are read from
//   4. the earnings read: its window, its reach back, a symbol that failed, the two figures
//   5. the news read: where it starts, a key that was not handed in, a vendor that failed
//   6. the stored prices: raw closes, the base day, an unusual move by the wake's own reading, a part not known
//   7. everything together, with the market's facts read once a run

import { describe, it, expect } from 'vitest';
import { wakeFactsOf, countedOfWakes, wakeForCheckOf, lastOfCheck, priceSpanOf, readCheckEarnings, readCheckNews, gatherReadings } from './readings.js';
import { readCheckShared, readCheckPrices, notTrustedOf, sectorFundOfStock, MARKET_FUND } from './source.js';
import { EARNINGS_UNKNOWN_SYMBOLS } from '../planWakes/earnings.js';
import { fetchEodhdNews } from '../evidence/eodhdNews.js';
import { NIGHT, MORNING, KEY, PRICE_WRONG_IF, planOfNight, seedOf, checkDbOf, headlineOf, vendorOf, wakesAfter, moveFactOf, factDocs } from './__fixtures__/checkNight.js';

const NOW = new Date(MORNING).toISOString();
const wake = (over = {}) => ({ wakeId: 'w1', reason: 'check_date', opened: { night: NIGHT }, facts: { symbols: { counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'peer' }] } }, ...over });
const wakesIn = (db) => Object.entries(db.everything()).filter(([k]) => k.startsWith('ideaWakes/')).map(([, v]) => v);
const sharedOf = async (db, night = NIGHT) => ({ ...(await readCheckShared(db, night)), marketFacts: new Map() });

describe('1. the plan\'s symbols come from the wake\'s own stored list', () => {
  it('the facts of a wake are the ones stored when it opened, else its own', () => {
    expect(wakeFactsOf({ facts: { a: 1 } })).toEqual({ a: 1 });
    expect(wakeFactsOf({ facts: { a: 1 }, opened: { facts: { a: 2 } } })).toEqual({ a: 2 });
    for (const w of [null, undefined, {}, { facts: 'x' }, { facts: [] }]) expect(wakeFactsOf(w)).toBe(null);
  });

  it('the stock first, then the peers that count, from the newest wake that holds a readable list', () => {
    const older = wake({ wakeId: 'w0', opened: { night: '2026-12-17' }, facts: { symbols: { counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'AGCO', as: 'peer' }] } } });
    expect(countedOfWakes({ symbol: 'DE', wakes: [older, wake()] })).toEqual({ counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'peer' }], from: 'wake', wakeId: 'w1' });
    // the same answer whatever order the wakes come in
    expect(countedOfWakes({ symbol: 'DE', wakes: [wake(), older] }).wakeId).toBe('w1');
    // a peer listed twice is counted once
    const twice = wake({ facts: { symbols: { counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'peer' }, { symbol: 'CAT', as: 'peer' }] } } });
    expect(countedOfWakes({ symbol: 'DE', wakes: [twice] }).counted).toEqual([{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'peer' }]);
  });

  it.each([
    ['no list', {}],
    ['an empty list', { symbols: { counted: [] } }],
    ['an entry with no symbol', { symbols: { counted: [{ symbol: 'DE', as: 'stock' }, { as: 'peer' }] } }],
    ['an entry that is neither the stock nor a peer', { symbols: { counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'supplier' }] } }],
    ['another stock first', { symbols: { counted: [{ symbol: 'CAT', as: 'stock' }, { symbol: 'DE', as: 'peer' }] } }],
    ['a peer first', { symbols: { counted: [{ symbol: 'DE', as: 'peer' }] } }],
    ['two stocks', { symbols: { counted: [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'stock' }] } }],
  ])('a list that cannot be read (%s) is passed over: an older readable one is used, else the stock alone, and said', (_label, facts) => {
    const bad = wake({ facts });
    const older = wake({ wakeId: 'w0', opened: { night: '2026-12-17' } });
    expect(countedOfWakes({ symbol: 'DE', wakes: [bad, older] })).toMatchObject({ from: 'wake', wakeId: 'w0' });
    expect(countedOfWakes({ symbol: 'DE', wakes: [bad] })).toEqual({ counted: [{ symbol: 'DE', as: 'stock' }], from: 'stock_alone', wakeId: null });
    expect(countedOfWakes({ symbol: 'DE', wakes: null })).toMatchObject({ from: 'stock_alone' });
  });
});

describe('2. a wake as the check takes it', () => {
  const move = {
    night: NIGHT, symbol: 'DE', closes: { from: '2026-12-17', to: NIGHT }, stock: { symbol: 'DE', move: 0.08993710691823886, close: 51.99, priorClose: 47.7 },
    sectorFund: { known: true, symbol: 'XLI', move: 0.0029945553539019176, close: 221.06, priorClose: 220.4 }, market: { known: true, symbol: 'SPY', move: 0.0025074726004650216, close: 603.71, priorClose: 602.2 },
  };
  const CLOSES = { from: '2026-12-17', close: 51.99, priorClose: 47.7, fundClose: 221.06, fundPriorClose: 220.4, marketClose: 603.71, marketPriorClose: 602.2 };

  it('a move wake carries the move of record, field by field as the wake\'s record has it', () => {
    expect(wakeForCheckOf({ wakeId: 'w9', reason: 'unusual_move', facts: { move } })).toEqual({
      wakeId: 'w9', reason: 'unusual_move',
      move: { day: NIGHT, move: 0.08993710691823886, fundSymbol: 'XLI', fundMove: 0.0029945553539019176, marketSymbol: 'SPY', marketMove: 0.0025074726004650216, ...CLOSES },
    });
  });

  it('a part the wake says is not known stays null: no number is worked out here', () => {
    const out = wakeForCheckOf({ wakeId: 'w9', reason: 'unusual_move', facts: { move: { ...move, sectorFund: { known: false, symbol: 'XLI', reason: 'fund_split' }, market: { known: false, symbol: 'SPY', reason: 'market_not_stored' } } } });
    expect(out.move).toEqual({ day: NIGHT, move: 0.08993710691823886, fundSymbol: 'XLI', fundMove: null, marketSymbol: 'SPY', marketMove: null, ...CLOSES, fundClose: null, fundPriorClose: null, marketClose: null, marketPriorClose: null });
  });

  it('a wake of another reason carries no move, even when it holds one; a wake with no reason says so', () => {
    expect(wakeForCheckOf({ wakeId: 'w1', reason: 'check_date', facts: { move } })).toEqual({ wakeId: 'w1', reason: 'check_date' });
    expect(wakeForCheckOf({ wakeId: 'w1', reason: 'unusual_move', facts: {} })).toEqual({ wakeId: 'w1', reason: 'unusual_move' });
    expect(wakeForCheckOf({ wakeId: 'w1' })).toEqual({ wakeId: 'w1', reason: null });
  });
});

describe('3. what the last check left, and the days the stored prices are read from', () => {
  it('the last check\'s carry is used only when it names its night and its check', () => {
    const carry = { night: '2026-12-11', checkId: 'c1', readFrom: { news: '2026-12-09' } };
    expect(lastOfCheck({ record: { carry } })).toEqual(carry);
    for (const doc of [null, {}, { record: {} }, { record: { carry: { night: 'x', checkId: 'c1' } } }, { record: { carry: { night: '2026-12-11', checkId: '' } } }]) expect(lastOfCheck(doc)).toBe(null);
  });

  it('a first check reads from its base day; with a price wrong-if, from the level\'s own day when that is earlier', () => {
    expect(priceSpanOf({ plan: planOfNight(), last: null, base: '2026-12-10' })).toEqual({ first: true, levelDay: null, startDay: '2026-12-10', movesAfter: '2026-12-11', closesAfter: '2026-12-10', splitsAfter: '2026-12-10' });
    const early = { ...PRICE_WRONG_IF, value: { ...PRICE_WRONG_IF.value, closeDate: '2026-12-04' } };
    expect(priceSpanOf({ plan: planOfNight({ wrongIf: early }), last: null, base: '2026-12-10' })).toMatchObject({ levelDay: '2026-12-04', closesAfter: '2026-12-04', splitsAfter: '2026-12-04', startDay: '2026-12-10' });
  });

  it('a later check reads from what the last one left: its close day, the day its moves reached, and the day its price test got to', () => {
    const last = { night: '2026-12-11', checkId: 'c1', closes: { date: '2026-12-11' }, movesSince: '2026-12-09', priceTestedTo: '2026-12-11' };
    expect(priceSpanOf({ plan: planOfNight(), last, base: null })).toEqual({ first: false, levelDay: null, startDay: null, movesAfter: '2026-12-09', closesAfter: '2026-12-09', splitsAfter: '2026-12-11' });
    // a price test that got past its level's day goes on from where it got to
    const priced = planOfNight({ wrongIf: { ...PRICE_WRONG_IF, value: { ...PRICE_WRONG_IF.value, closeDate: '2026-12-04' } } });
    expect(priceSpanOf({ plan: priced, last: { ...last, movesSince: null }, base: null })).toMatchObject({ levelDay: '2026-12-04', movesAfter: '2026-12-11', closesAfter: '2026-12-11', splitsAfter: '2026-12-04' });
    // a test that could not run last time is run again from the level's own day
    expect(priceSpanOf({ plan: priced, last: { ...last, movesSince: null, priceStopped: { why: 'split' } }, base: null })).toMatchObject({ closesAfter: '2026-12-04' });
    // a day the moves reached that is not before the last night is not used
    expect(priceSpanOf({ plan: planOfNight(), last: { ...last, movesSince: '2026-12-15' }, base: null }).movesAfter).toBe('2026-12-11');
  });
});

describe('4. the earnings read', () => {
  const counted = [{ symbol: 'DE', as: 'stock' }, { symbol: 'CAT', as: 'peer' }];

  it('one request for the plan\'s symbols, from the day the plan was made, with each report\'s two figures', async () => {
    const vendor = vendorOf({ reports: { DE: [{ date: '2026-12-16', period: '2026-10-31', timing: 'BeforeMarket', actual: 4.1, estimate: 3.9 }], CAT: [{ date: '2027-01-08', period: '2026-12-31', timing: 'AfterMarket' }] } });
    const out = await readCheckEarnings({ counted, night: NIGHT, madeSession: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    // one batch, in the wake job's own order of asking (by symbol)
    expect(vendor.asked.earnings).toEqual([{ symbols: ['CAT', 'DE'], from: '2026-12-11', to: '2027-01-12' }]);
    expect(out).toEqual({
      state: 'read', readAt: NOW, reason: null, from: '2026-12-11', to: '2027-01-12', requests: 1,
      bySymbol: {
        DE: { state: 'read', reports: [{ date: '2026-12-16', timing: 'BeforeMarket', period: '2026-10-31', epsActual: 4.1, epsEstimate: 3.9 }] },
        CAT: { state: 'read', reports: [{ date: '2027-01-08', timing: 'AfterMarket', period: '2026-12-31', epsActual: null, epsEstimate: null }] },
      },
    });
  });

  it('a later check reads from the day the last one left owed, and never later than the last check\'s night', async () => {
    const vendor = vendorOf();
    const last = { night: '2026-12-11', checkId: 'c1', readFrom: { earnings: '2026-12-04' } };
    expect((await readCheckEarnings({ counted, night: NIGHT, madeSession: '2026-12-01', last, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW })).from).toBe('2026-12-04');
    // a day left owed that is LATER than the last check's night is not trusted to skip anything
    expect((await readCheckEarnings({ counted, night: NIGHT, madeSession: '2026-12-01', last: { ...last, readFrom: { earnings: '2026-12-16' } }, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW })).from).toBe('2026-12-11');
    expect((await readCheckEarnings({ counted, night: NIGHT, madeSession: '2026-12-01', last: { night: '2026-12-11', checkId: 'c1' }, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW })).from).toBe('2026-12-11');
  });

  it('a symbol the vendor cannot be asked about is unknown, never "no report"; it is not sent', async () => {
    const dashed = EARNINGS_UNKNOWN_SYMBOLS[0];
    const vendor = vendorOf();
    const out = await readCheckEarnings({ counted: [{ symbol: 'DE', as: 'stock' }, { symbol: dashed, as: 'peer' }], night: NIGHT, madeSession: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect(vendor.asked.earnings).toEqual([{ symbols: ['DE'], from: '2026-12-11', to: '2027-01-12' }]);
    expect(out.bySymbol[dashed].state).toBe('unknown');
    expect(out.bySymbol.DE).toEqual({ state: 'read', reports: [] });
    expect(out.state).toBe('read');
  });

  it('a vendor that fails is a read that failed, with the vendor\'s reason and no report invented', async () => {
    const vendor = vendorOf({ earningsStatus: 503 });
    const out = await readCheckEarnings({ counted, night: NIGHT, madeSession: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect(out.state).toBe('failed');
    expect(out.reason).toBeTypeOf('string');
    expect(out.bySymbol.DE.state).toBe('failed');
    expect(JSON.stringify(out)).not.toContain(KEY);
  });

  it('a night the calendar cannot read gives no window and no request', async () => {
    const vendor = vendorOf();
    const out = await readCheckEarnings({ counted, night: 'tonight', madeSession: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect(out).toMatchObject({ state: 'failed', requests: 0, bySymbol: null, from: null, to: null });
    expect(vendor.asked.earnings).toEqual([]);
  });
});

describe('5. the news read', () => {
  it('a first check reads from the day the plan was made: the vendor\'s own text, up to 50 headlines', async () => {
    const vendor = vendorOf({ headlines: [headlineOf()] });
    const out = await readCheckNews({ symbol: 'DE', startDay: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect(vendor.asked.news).toEqual([{ symbol: 'DE.US', from: '2026-12-11', limit: '50' }]);
    expect(out).toMatchObject({ state: 'read', readAt: NOW, reason: null, from: '2026-12-11', cut: false, returned: 1 });
    expect(out.items).toHaveLength(1);
    expect(Object.keys(out.items[0]).sort()).toEqual(['body', 'newsId', 'publishedAt', 'source', 'title', 'url']);
    expect(out.items[0]).toMatchObject({ source: 'reuters.com', publishedAt: '2026-12-18T15:30:00.000Z' });
    expect(out.items[0].body).toContain('orders for large farm equipment rose again this quarter');
  });

  it('a stock with a dash in its symbol is handed to the reader in the dotted form it matches by: a headline the vendor lists under that stock is kept', async () => {
    // the title names no ticker, so the vendor's own listing decides whether the headline is about the stock
    const h = { ...headlineOf({ title: 'Greif reports record results in its paper packaging business' }), symbols: ['GEF-B.US'] };
    const vendor = vendorOf({ headlines: [h] });
    const out = await readCheckNews({ symbol: 'GEF-B', startDay: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect(out).toMatchObject({ state: 'read', returned: 1 });
    expect(out.items.map((i) => i.title)).toEqual([h.title]);
    expect(vendor.asked.news.map((a) => a.symbol)).toEqual(['GEF-B.US']);
    // planted: the reader handed the dashed form drops the same headline as not about the stock, and the read looks quiet
    const dashed = await fetchEodhdNews({ symbol: 'GEF-B', sinceMs: null, fromDate: '2026-12-11', apiKey: KEY, fetchImpl: vendorOf({ headlines: [h] }).fetchImpl, withText: true });
    expect([dashed.status, dashed.items]).toEqual(['ok', []]);
  });

  it('a later check reads from the oldest thing left unread, and never later than the last check\'s night', async () => {
    const vendor = vendorOf();
    const read = (last) => readCheckNews({ symbol: 'DE', startDay: '2026-12-01', last, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect((await read({ night: '2026-12-11', checkId: 'c1', readFrom: { news: '2026-12-08' } })).from).toBe('2026-12-08');
    expect((await read({ night: '2026-12-11', checkId: 'c1', readFrom: { news: '2026-12-15' } })).from).toBe('2026-12-11');
    expect((await read({ night: '2026-12-11', checkId: 'c1' })).from).toBe('2026-12-11');
    expect(vendor.asked.news.map((a) => a.from)).toEqual(['2026-12-08', '2026-12-11', '2026-12-11']);
  });

  it('a key that was not handed in is never taken from the environment: the read failed, and no request is made', async () => {
    const before = process.env.EODHD_API_KEY;
    process.env.EODHD_API_KEY = 'a-key-in-the-environment-9911';
    try {
      const vendor = vendorOf({ headlines: [headlineOf()] });
      for (const apiKey of [undefined, null, '', ' ']) {
        const out = await readCheckNews({ symbol: 'DE', startDay: '2026-12-11', last: null, apiKey, fetchImpl: vendor.fetchImpl, nowIso: NOW });
        expect(out).toMatchObject({ state: 'failed', items: [], returned: 0 });
      }
      expect(vendor.asked).toEqual({ earnings: [], news: [], other: [] });
    } finally {
      if (before === undefined) delete process.env.EODHD_API_KEY; else process.env.EODHD_API_KEY = before;
    }
  });

  it('a vendor that fails is a read that failed, with a reason and no headline', async () => {
    const vendor = vendorOf({ newsStatus: 500, headlines: [headlineOf()] });
    const out = await readCheckNews({ symbol: 'DE', startDay: '2026-12-11', last: null, apiKey: KEY, fetchImpl: vendor.fetchImpl, nowIso: NOW });
    expect(out).toMatchObject({ state: 'failed', from: '2026-12-11', cut: false, returned: 0, items: [] });
    expect(out.reason).toBeTypeOf('string');
    expect(JSON.stringify(out)).not.toContain(KEY);
  });
});

describe('6. the stored prices, as the check takes them', () => {
  it('the market\'s fund and a stock\'s sector fund are the nightly prices\' own; the "not trusted" list is asked for one stock', () => {
    expect(MARKET_FUND).toBe('SPY');
    expect(sectorFundOfStock('DE')).toBe('XLI');
    expect(sectorFundOfStock('NO-SUCH-STOCK')).toBe(null);
    const ask = notTrustedOf('DE');
    expect(ask).toBeTypeOf('function');
    expect(ask('2026-12-01', '2026-12-18')).toBe(null);
  });

  it('raw closes for every market day after the base, the base day\'s own closes, and no move worked out from two closes', async () => {
    const db = checkDbOf();
    const out = await readCheckPrices(db, { symbol: 'DE', night: NIGHT, closesAfter: '2026-12-10', splitsAfter: '2026-12-10', movesAfter: '2026-12-11', startDay: '2026-12-10', shared: await sharedOf(db) });
    expect(out).toMatchObject({ state: 'read', source: 'nightly_prices', fund: 'XLI', splits: [] });
    expect(out.sessions.map((s) => [s.date, s.close, s.fund.close, s.market.close])).toEqual([
      ['2026-12-11', 477.7, 163.51, 705.29], ['2026-12-14', 475.8, 162.58, 709.1], ['2026-12-15', 470.3, 160.7, 700.9],
      ['2026-12-16', 464.8, 158.82, 692.7], ['2026-12-17', 486.31, 163.64, 719.14], ['2026-12-18', 490.02, 165.98, 727.39],
    ]);
    expect(out.start).toEqual({ date: '2026-12-10', close: 472.75, fund: { symbol: 'XLI', close: 161.54 }, market: { symbol: 'SPY', close: 704.54 } });
    // no stored price fact for these days: each day's move is not known, said, and no number stands in for it
    for (const s of out.sessions) expect([s.move, s.unusual, s.fund.move, s.market.move]).toEqual([null, null, null, null]);
    expect(out.factsRead).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
    expect(out.notKnown.map((n) => [n.day, n.reason])).toEqual(out.factsRead.map((d) => [d, 'facts_not_stored']));
    expect(out.sessions.find((s) => s.date === '2026-12-11').moveWhy).toBe(undefined); // not asked: it is the day the moves are read AFTER
  });

  it('a day is unusual by the stored fact, read as the wake reads it: the stored fact\'s numbers, never the closes\' own', async () => {
    const db = checkDbOf(seedOf({ more: factDocs(moveFactOf()) }));
    const out = await readCheckPrices(db, { symbol: 'DE', night: NIGHT, closesAfter: '2026-12-10', splitsAfter: '2026-12-10', movesAfter: '2026-12-11', shared: await sharedOf(db) });
    const night = out.sessions.find((s) => s.date === NIGHT);
    // the stored fact's own move (47.70 to 51.99), not the stored closes' (486.31 to 490.02)
    expect(night).toMatchObject({ close: 490.02, unusual: true, move: 51.99 / 47.7 - 1, fund: { symbol: 'XLI', move: 221.06 / 220.4 - 1 }, market: { symbol: 'SPY', move: 603.71 / 602.2 - 1 } });
    expect(night.move).not.toBe(490.02 / 486.31 - 1);
    expect(out.start).toBe(null); // no base day asked for: a later check
    expect(out.notKnown.map((n) => n.day)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('a part the stored fact withholds stays withheld, with the reason', async () => {
    const db = checkDbOf(seedOf({ more: factDocs(moveFactOf({ fund: { ok: false, reason: 'fund_not_stored', fund: 'XLI' } })) }));
    const out = await readCheckPrices(db, { symbol: 'DE', night: NIGHT, closesAfter: '2026-12-17', splitsAfter: '2026-12-17', movesAfter: '2026-12-17', shared: await sharedOf(db) });
    const [night] = out.sessions;
    expect(night).toMatchObject({ date: NIGHT, unusual: true, move: 51.99 / 47.7 - 1, fund: { symbol: 'XLI', move: null }, market: { move: 603.71 / 602.2 - 1 } });
    expect(night.fundWhy).toBeTypeOf('string');
  });

  it('the night\'s own row is always listed, even when every close is asked for after it; a day with no stored close is left out', async () => {
    const db = checkDbOf();
    const shared = await sharedOf(db);
    const out = await readCheckPrices(db, { symbol: 'DE', night: NIGHT, closesAfter: NIGHT, splitsAfter: NIGHT, movesAfter: NIGHT, shared });
    expect(out.sessions.map((s) => s.date)).toEqual([NIGHT]);
    expect(out.factsRead).toEqual([]);
    // a stock with no stored price at all: no row, and nothing invented
    const none = await readCheckPrices(db, { symbol: 'CAT', night: NIGHT, closesAfter: '2026-12-10', splitsAfter: '2026-12-10', movesAfter: NIGHT, shared });
    expect(none.sessions).toEqual([]);
    expect(none.start).toBe(null);
  });

  it('it needs the stock, the night and the three days', async () => {
    const db = checkDbOf();
    const shared = await sharedOf(db);
    const ok = { symbol: 'DE', night: NIGHT, closesAfter: '2026-12-10', splitsAfter: '2026-12-10', movesAfter: '2026-12-11', shared };
    for (const bad of [{ symbol: '' }, { night: 'x' }, { closesAfter: null }, { splitsAfter: 'x' }, { movesAfter: undefined }]) await expect(readCheckPrices(db, { ...ok, ...bad })).rejects.toThrow(TypeError);
  });

  it('what every check of a night shares: the sessions up to the night newest first, the nights\' answers and the market\'s history', async () => {
    const shared = await readCheckShared(checkDbOf(), NIGHT);
    expect(shared.night).toBe(NIGHT);
    expect(shared.sessions.slice(0, 6)).toEqual(['2026-12-18', '2026-12-17', '2026-12-16', '2026-12-15', '2026-12-14', '2026-12-11']);
    expect([...shared.funds.keys()]).toEqual(['SPY']);
    expect(shared.nights.has(NIGHT)).toBe(true);
  });

  it('the stock\'s sector fund is the run\'s shared history when the run holds it, and is read beside the stock when it does not: the same closes either way', async () => {
    const db = checkDbOf();
    const lean = await sharedOf(db); // the market only
    const ask = { symbol: 'DE', night: NIGHT, closesAfter: '2026-12-10', splitsAfter: '2026-12-10', movesAfter: NIGHT, startDay: '2026-12-10' };
    const beside = await readCheckPrices(db, { ...ask, shared: lean });
    // the fact sheet's shape: every fund's whole history on the shared answer
    const { readNightShared } = await import('../factSheet/reader.js');
    const whole = await readNightShared(db, NIGHT);
    expect(whole.ok && whole.funds.has('XLI')).toBe(true);
    const fromShared = await readCheckPrices(db, { ...ask, shared: { night: NIGHT, sessions: whole.sessions, nights: whole.nights, funds: whole.funds, marketFacts: new Map() } });
    expect(beside).toEqual(fromShared);
    expect(beside.sessions.map((s) => s.fund.close)).toEqual([163.51, 162.58, 160.7, 158.82, 163.64, 165.98]);
    expect(beside.start.fund).toEqual({ symbol: 'XLI', close: 161.54 });
  });
});

describe('7. everything the pure check is handed, but the paid step', () => {
  const moveSeed = () => {
    const plan = planOfNight();
    return { plan, db: checkDbOf(seedOf({ plan, nights: [], more: { ...wakesAfter(plan, [{ night: NIGHT, move: moveFactOf() }]), ...factDocs(moveFactOf()) } })) };
  };

  it('the readings in the shapes the check takes, the wakes with the move of record, and what was read', async () => {
    const { plan, db } = moveSeed();
    const vendor = vendorOf({ headlines: [headlineOf()] });
    const g = await gatherReadings(db, { plan, night: NIGHT, nowIso: NOW, wakes: wakesIn(db), lastDoc: null, base: '2026-12-10', shared: await sharedOf(db), apiKey: KEY, fetchImpl: vendor.fetchImpl });
    expect(Object.keys(g).sort()).toEqual(['counted', 'countedFrom', 'countedWakeId', 'last', 'madeSession', 'pricesRead', 'readings', 'span', 'wakes']);
    expect(g).toMatchObject({ counted: [{ symbol: 'DE', as: 'stock' }], countedFrom: 'wake', last: null, madeSession: '2026-12-11', span: { first: true, startDay: '2026-12-10' } });
    expect(Object.keys(g.readings).sort()).toEqual(['earnings', 'news', 'prices', 'start']);
    expect(Object.keys(g.readings.prices).sort()).toEqual(['sessions', 'source', 'splits', 'state']);
    expect(g.readings.start).toMatchObject({ date: '2026-12-10', close: 472.75 });
    expect(g.readings.earnings).toMatchObject({ state: 'read', requests: 1 });
    expect(g.readings.news).toMatchObject({ state: 'read', returned: 1 });
    expect(g.wakes.map((w) => [w.reason, w.move?.day ?? null]).sort()).toEqual([['check_date', null], ['unusual_move', NIGHT]]);
    expect(g.pricesRead).toMatchObject({ state: 'read', fund: 'XLI' });
    // one request for each vendor read, none other
    expect(vendor.asked).toEqual({ earnings: [{ symbols: ['DE'], from: '2026-12-11', to: '2027-01-12' }], news: [{ symbol: 'DE.US', from: '2026-12-11', limit: '50' }], other: [] });
  });

  it('the market\'s stored facts are read once a run, however many plans are checked', async () => {
    const { plan, db } = moveSeed();
    const shared = await sharedOf(db);
    const vendor = vendorOf();
    const reads = () => db.log.getAlls.flatMap((g) => g.paths).filter((p) => p.endsWith('_SPY')).length + (db.log.gets ?? []).length;
    const args = { plan, night: NIGHT, nowIso: NOW, wakes: wakesIn(db), lastDoc: null, base: '2026-12-10', shared, apiKey: KEY, fetchImpl: vendor.fetchImpl };
    await gatherReadings(db, args);
    const days = [...shared.marketFacts.keys()].sort();
    expect(days).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18']);
    const kept = new Map(shared.marketFacts);
    const after = reads();
    await gatherReadings(db, args);
    // the second plan's read finds every day on the run's own map: the same documents, not read again
    for (const d of days) expect(shared.marketFacts.get(d)).toBe(kept.get(d));
    expect(reads()).toBe(after);
  });

  it('stored prices that cannot be read are a read that failed, by the error\'s name and never its message', async () => {
    const { plan, db } = moveSeed();
    const shared = await sharedOf(db);
    const broken = { ...shared, sessions: null }; // the run's shared answer is unusable
    const vendor = vendorOf();
    const g = await gatherReadings(db, { plan, night: NIGHT, nowIso: NOW, wakes: wakesIn(db), lastDoc: null, base: '2026-12-10', shared: broken, apiKey: KEY, fetchImpl: vendor.fetchImpl });
    expect(g.readings.prices).toEqual({ state: 'failed', source: 'nightly_prices', sessions: [], splits: [], reason: 'TypeError' });
    expect(g.readings.start).toBe(null);
    expect(g.pricesRead).toEqual({ state: 'failed', fund: null, factsRead: [], notKnown: [] });
    // the two vendor reads still ran
    expect(g.readings.earnings.state).toBe('read');
    expect(g.readings.news.state).toBe('read');
  });
});
