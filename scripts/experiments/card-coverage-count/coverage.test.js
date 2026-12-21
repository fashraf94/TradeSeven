// Real Node imports are intentional. No mocks of the calendar, app
// indicators, split policy, evaluator, levels, or slot definitions.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { SCENARIOS } from '../../../api/_utils/setupEvaluator/__fixtures__/syntheticBars.js';
import { toDecimal as D } from '../../../api/_utils/setupEvaluator/evidenceValues.js';
import {
  checkScope, readLimit, sessions, stocks, storedDates, restrictedReader,
  historyOf, readInputs, readOverlays, loadInputs, LIST_VERSION, game, funds,
} from './source.mjs';
import { adjustedAt, readerAt, ranksAt, fundAt, checkedWindow, disputed, strength } from './windows.mjs';
import { agrees, trendOf, evaluateCards, baseIds, idsFor, needOf } from './cards.mjs';
import { slots, slotFor, bands, levels, scale } from './levels.mjs';
import { addObservation, book, finish } from './summary.mjs';
import { mode, afterPrices, failureClass } from './run.mjs';
import { count, auditOf } from './experiment.mjs';
import { render, familyTable } from './report.mjs';

const dates = n => sessions.slice(0, n);
const bar = (close, radius = 1, volume = 100) => ({ close, open: close, high: close + radius, low: close - radius, volume });
const series = (n, price = () => 100, radius = 1) => dates(n).reverse().map((date, i) => ({ date, ...bar(price(i), radius) }));
const make = (symbol, bars, splits) => historyOf({ symbol, bars, splits });
function panel(rows) {
  const names = Object.keys(rows);
  const ds = dates(rows[names[0]].length);
  const history = Object.fromEntries(names.map(s => [s, make(s, rows[s])]));
  return {
    sessions: ds, stocks: names, game: names.slice(0, 2), history, funds: ['SPY', 'XLK'],
    sector: Object.fromEntries(names.map(s => [s, 'XLK'])),
    nights: Object.fromEntries(ds.map(d => [d, { splits: { held: true } }])),
    stamps: ['2026-12-21T06:45:00Z'], version: 'synthetic',
  };
}
const at = (data, s = 'AAA', i = data.sessions.length - 1) => readerAt(data, s, i);
const rank = value => ({ ok: true, value });
function evaluate(bars, { r = 80, g = 33, benchmark, market, quality = 70 } = {}) {
  const data = panel({ AAA: bars, SPY: market ?? series(bars.length), XLK: benchmark ?? series(bars.length) });
  return evaluateCards(at(data), {
    spy: fundAt(at(data, 'SPY')), fund: fundAt(at(data, 'XLK')),
    rank: rank(r), gameRank: rank(g), inGame: true, quality,
  }).out;
}
const hit = (result, ...ids) => ids.forEach(id => expect(result[id], String(id)).toMatchObject({ fire: true }));
const miss = (result, ...ids) => ids.forEach(id => expect(result[id], String(id)).toEqual({ fire: false }));
const patch = (b, i, change) => Object.assign(b[i], change);

describe('the frozen card definitions', () => {
  it('keeps 17 bases, all controls, 17 literal, and separate quality rows', () => {
    expect(baseIds).toHaveLength(17);
    expect(baseIds).not.toContain('14');
    expect(baseIds).not.toContain('16');
    expect(idsFor(false)).toHaveLength(34);
    expect(idsFor(true)).toHaveLength(41);
    expect(needOf('10v')).toBe(140);
    expect(needOf('15')).toBe(200);
  });
  it('1v + 2 match the evaluator including both patterns, decimal boundaries and unknown volume', () => {
    for (const [name, x] of Object.entries(SCENARIOS)) {
      if (x.kind === 'entry') expect(agrees(trendOf(x.build())), name).toBe(true);
    }
    const t = trendOf(SCENARIOS.both_patterns.build());
    expect(agrees({ ...t, breakout: { fire: false } })).toBe(false);
  });
  it('1 and 4 differ only by SPY. 1v disregards both gates and 4v restores SPY', () => {
    const b = series(55, i => 100 - 0.25 * i, 1.5);
    patch(b, 2, { low: 97.625 });
    const x = evaluate(b);
    hit(x, 1, '1v', 4, '4v');
    expect(x[1].target).toBe(101.25);
    const strong = series(55, i => i ? 100 : 200);
    const noSpy = evaluate(b, { market: strong });
    hit(noSpy, 4, '1v');
    miss(noSpy, 1, '4v');
    const noSector = evaluate(b, { benchmark: strong });
    hit(noSector, '1v');
    miss(noSector, 1, 4);
  });
  it('2 and 3 controls omit the cap, with NR7 at yesterday including ties', () => {
    const b = series(55, i => 100 - 0.25 * i, 0.5);
    patch(b, 0, bar(100.5, 0.5, 150));
    const x = evaluate(b);
    hit(x, '2v', '3v');
    miss(x, 2, 3);
    patch(b, 13, { low: 85 }); // widen ATR without raising the breakout high
    hit(evaluate(b), 2, 3);
    patch(b, 7, { high: b[7].close });
    miss(evaluate(b), 3, '3v');
  });
  it('5 uses a close cross or first low test, with positive sector strength', () => {
    const b = series(51);
    patch(b, 0, bar(102));
    hit(evaluate(b), 5);
    miss(evaluate(b), '5v');
    patch(b, 1, bar(102));
    patch(b, 0, { low: 100 });
    hit(evaluate(b), '5v');
    miss(evaluate(b), 5);
  });
  it('6 uses RSI from the first bar and a prior three-high event', () => {
    const b = series(20, i => i ? 100 + i : 105);
    const x = evaluate(b);
    hit(x, 6, '6v');
    expect(x[6].short).toBe(true);
    patch(b, 1, bar(106));
    patch(b, 0, bar(108));
    hit(evaluate(b), '6v');
    miss(evaluate(b), 6);
    expect(evaluate(series(19))[6].missing).toBe('too_few_sessions');
  });
  it('7 uses the spell low, checks histogram rise, and limits only the base to three sessions', () => {
    const b = series(36);
    patch(b, 1, bar(85));
    patch(b, 4, { low: 70 });
    patch(b, 0, bar(102));
    const x = evaluate(b);
    hit(x, 7, '7v');
    expect(x[7].stop).toBe(84);
    expect(x['7v'].stop).toBe(70);
    // Four equal 85s put the last close exactly ON the lower band.
    for (let i = 2; i <= 4; i++) patch(b, i, bar(84 + i));
    hit(evaluate(b), '7v');
    miss(evaluate(b), 7);
    expect(evaluate(series(35))[7].missing).toBe('too_few_sessions');
  });
  it('8 uses the rounded ratio and five previous closes, or just yesterday', () => {
    const b = series(50, i => i ? 100 : 108);
    const benchmark = series(50, i => i ? 100 : 120);
    hit(evaluate(b, { benchmark }), 8, '8v');
    patch(b, 3, bar(103));
    hit(evaluate(b, { benchmark }), '8v');
    miss(evaluate(b, { benchmark }), 8);
    patch(benchmark, 0, bar(119.99));
    miss(evaluate(b, { benchmark }), '8v');
  });
  it('9 includes a high tie with 1.5× volume and uses a separate game rank', () => {
    const b = series(21);
    patch(b, 0, bar(101, 1, 150));
    hit(evaluate(b), 9);
    miss(evaluate(b), '9v');
    const alt = evaluate(b, { r: 79, g: 80 });
    hit(alt, '9v');
    miss(alt, 9);
    patch(b, 20, { volume: 0 });
    expect(evaluate(b)[9].missing).toBe('unusable_volume');
  });
  it('10 uses prior 120-width minima including ties, with separate 140 and 144 bar floors', () => {
    for (const n of [140, 144]) {
      const x = evaluate(series(n, i => i ? 100 : 110));
      hit(x, '10v');
      expect(x['10v'].tied).toBe(true);
      if (n === 140) expect(x[10].missing).toBe('too_few_sessions');
      else hit(x, 10);
    }
    const b = series(144, i => i === 0 ? 110 : i === 1 ? 100 : i === 2 ? 103 : 100);
    hit(evaluate(b), 10);
    miss(evaluate(b), '10v');
  });
  it('11 uses the prior 60-session high and exactly 5% for its printed stop', () => {
    const b = series(61);
    patch(b, 60, { high: 120 });
    patch(b, 1, bar(103));
    patch(b, 0, bar(102, 2));
    const x = evaluate(b);
    hit(x, 11, '11v');
    expect(x[11]).toMatchObject({ stop: 96.9, target: 120, test: { short: 'inside', medium: 'tight' } });
    expect(x[11].distance).toBeCloseTo(0.05, 14);
    patch(b, 0, { low: 101 });
    miss(evaluate(b), 11);
    hit(evaluate(b), '11v');
  });
  it('12 and 15 read the full 200, rank 33 includes the boundary, and quality is separate', () => {
    const b = series(200, i => i > 49 ? 90 : 100);
    patch(b, 1, bar(103));
    patch(b, 0, bar(102, 3));
    const x = evaluate(b, { r: 33 });
    hit(x, 12, '12v', '12q', 15, '15q', '15v');
    expect(x[15].target).toBeNull();
    miss(evaluate(b, { quality: 69, r: 34 }), '12q', 15);
    patch(b, 0, bar(98));
    hit(evaluate(b, { r: 33 }), '15v');
    miss(evaluate(b, { r: 33 }), 15);
    expect(evaluate(series(199))[12].missing).toBe('too_few_sessions');
  });
  it('13 keeps the intraday breakout and midpoint when only the width uses closes', () => {
    const b = series(32);
    patch(b, 0, bar(116));
    patch(b, 10, { high: 113.85 });
    hit(evaluate(b), 13, '13q', '13v');
    patch(b, 10, { high: 114 });
    const x = evaluate(b, { quality: null });
    miss(x, 13);
    hit(x, '13v');
    expect(x['13v'].stop).toBe(106.5);
    expect(x['13vq'].missing).toBe('quality_missing');
  });
  it('17 corrects the inequality, overlaps on equality and leaves the no-volume control readable', () => {
    const b = series(21);
    patch(b, 0, bar(100, 2, 120));
    hit(evaluate(b), 17, '17v', '17l');
    patch(b, 0, { volume: 121 });
    miss(evaluate(b), '17l');
    patch(b, 0, { volume: 119 });
    miss(evaluate(b), 17);
    patch(b, 1, { volume: null });
    hit(evaluate(b), '17v');
    expect(evaluate(b)[17].missing).toBe('unusable_volume');
  });
  it('18 uses ranks 80/67 outside an uptrend and switches target above the slow mean', () => {
    const b = series(50, i => i >= 20 ? 110 : 100);
    patch(b, 0, bar(102, 1, 150));
    hit(evaluate(b), 18);
    const x = evaluate(b, { r: 67 });
    hit(x, '18v');
    miss(x, 18);
    expect(x['18v'].target).toBe(106.04);
    patch(b, 0, bar(110, 1, 150));
    expect(evaluate(b)[18].target).toBeGreaterThan(110);
  });
  it('19 uses 10% or 15%, a low test and no target', () => {
    const b = series(51);
    patch(b, 1, bar(103));
    patch(b, 0, bar(102, 3));
    hit(evaluate(b, { r: 33 }), 19);
    patch(b, 5, { high: 113 });
    const x = evaluate(b, { r: 33 });
    miss(x, 19);
    hit(x, '19v');
    expect(x['19v'].target).toBeNull();
  });
  it('compares all six B5 endpoints and one-to-one reward exactly', () => {
    expect(slotFor(5)).toBeNull();
    expect([10, 30, 60].map(slotFor)).toEqual(slots);
    for (const name of slots) for (const x of Object.values(bands[name])) {
      expect(levels(100, D(100 - x * 100)).test[name]).toBe('inside');
    }
    expect(levels(0.3, D(0.2), D(0.4)).qualifies).toBe(true);
    expect(levels(100, scale(100, 0.95), D(104.999)).qualifies).toBe(false);
  });
  it('keeps ordered targets distinct from one-to-one, absent targets and invalid stops', () => {
    const b = book(['A'], dates(4), false);
    const cases = [levels(100, D(95), D(102)), levels(100, D(95), D(105)),
      levels(100, D(95)), levels(100, D(100), D(110))];
    for (const [i, result] of cases.entries()) {
      const out = Object.fromEntries(b.ids.map(id => [id, id === '5' ? result : { fire: false }]));
      addObservation(b, 'A', i, { out, regime: 'downtrend' }, { regime: 'uptrend' });
    }
    const complete = finish(b);
    expect(complete.rows['5']).toMatchObject({ fires: 4, valid: 3, targets: 3, ordered: 2, qualified: 1 });
    const table = familyTable(complete);
    expect(table).toContain('2/4 (50.00%) | 1/4 (25.00%) | 10 / short | 5.00% | 3/4 (75.00%)');
  });
});

describe('causality, adjustments, state and denominators', () => {
  it('will not touch a future price, volume or split, including in adjusted strength', () => {
    const data = panel({ AAA: series(202), BBB: series(202) });
    const last = data.sessions.at(-1);
    for (const h of Object.values(data.history)) {
      for (const key of ['volume', 'open', 'high', 'low', 'close', 'adjustedClose']) {
        Object.defineProperty(h.byDate.get(last), key, { get() { throw new Error('Future price'); } });
      }
      h.exact.set(last, { date: last, get ratio() { throw new Error('Future split'); } });
    }
    const day = data.sessions.at(-2);
    const ranks = ranksAt(data, day, null);
    const ctx = at(data, 'AAA', 200);
    const fund = fundAt(at(data, 'BBB', 200));
    const result = evaluateCards(ctx, { rank: ranks.bySymbol.AAA, spy: fund, fund });
    expect(result.out[12]).toEqual({ fire: false });
    expect(adjustedAt(ctx).map.size).toBe(21);
  });
  it('uses date joins and exact splits, including an oldest missing adjustment after a gap', () => {
    const b = series(22, i => i > 10 ? 200 : 100);
    const data = panel({ AAA: b, BBB: series(22) });
    data.history.AAA = make('AAA', b, [{ date: b[10].date, ratio: 2 }]);
    const ctx = at(data);
    const stock = adjustedAt(ctx);
    expect(stock.map.get(b[20].date)).toBe(100);
    expect(b[20].close).toBe(200);
    const fund = fundAt(at(data, 'BBB'));
    expect(strength(stock, fund, ctx.day, 'sector').value).toBe(0);
    fund.rs.map.delete(b[3].date);
    expect(strength(stock, fund, ctx.day, 'sector').ok).toBe(false);
    data.nights[b[20].date] = {};
    expect(adjustedAt(at(data)).reason).toBe('adjusted_close_missing');
    data.nights[b[1].date] = {};
    expect(at(data).read(21).reason).toBe('splits_unknown');
    data.nights[b[2].date] = { splits: { held: true, rejected: ['AAA'] } };
    expect(at(data).read(21).reason).toBe('split_in_window');
    // Two nights lack answers for both symbols. Only AAA was rejected.
    expect(auditOf(data)).toMatchObject({ indicated: 1, unknown: 4, absent: { AAA: 3, BBB: 2 } });
  });
  it('does not bridge a missing bar or restart a smoothed history', () => {
    const b = series(130);
    const data = panel({ AAA: b });
    data.history.AAA = make('AAA', b.filter((_, i) => i !== 85));
    const x = evaluateCards(at(data), { rank: rank(80) });
    expect(x.out[6].missing).toBe('gap_in_window');
    expect(x.out[7].missing).toBe('gap_in_window');
    expect(x.out[2].fire).toBe(false);
    expect(at(data, 'AAA', 44).read(20).reason).toBe('no_bar_tonight');
  });
  it('excludes all six named actions and releases a clean window after the span', () => {
    for (const [s, [start, end]] of Object.entries(disputed)) {
      const data = panel({ [s]: series(243) });
      const read = d => checkedWindow(data.history[s], d, 2, data.nights);
      expect(read(start).reason).toBe('disputed_' + s);
      expect(read(end).ok).toBe(false);
      expect(read(sessions[sessions.indexOf(end) + 2]).ok).toBe(true);
    }
  });
  it('keeps stored ranks, reconstructs earlier ties and re-ranks the game separately', () => {
    const data = panel({ AAA: series(20), BBB: series(20), CCC: series(20, () => 100, 2) });
    const d = data.sessions.at(-1);
    const rebuilt = ranksAt(data, d, null);
    expect(rebuilt.bySymbol.AAA.value).toBe(50);
    expect(rebuilt.gameRank.AAA.value).toBe(100);
    const changed = ranksAt(data, d, { ...rebuilt.bySymbol, AAA: rank(77) });
    expect(changed.bySymbol.AAA.value).toBe(77);
    expect(changed.summary).toMatchObject({ different: 1, source: 'stored' });
  });
  it('counts overlap and weeks once, respects unknowns, excludes controls and censors both edges', () => {
    const b = book(['A'], dates(9), false);
    const daily = [['3'], ['3', '5'], [], ['5'], [], ['3'], ['3'], [], ['3']];
    for (const [i, fires] of daily.entries()) {
      const out = Object.fromEntries(b.ids.map(id => [id, { fire: fires.includes(id) || id === '4v' }]));
      if (i === 7) out[3] = { missing: 'gap_in_window' };
      if (i === 1) out[2] = { missing: 'unusable_volume' };
      addObservation(b, 'A', i, { out, regime: 'downtrend' }, { regime: 'no_trend' });
    }
    const result = finish(b);
    expect(result.rows[3]).toMatchObject({
      left: { 2: 1 }, right: { 2: 1 }, both: { 1: 1 }, completed: {}, matrix: { 5: 1 }, alone: 4,
    });
    expect(result.rows[5].completed).toEqual({ 1: 2 });
    expect(result.coverage.nights).toMatchObject({ hits: 6, unknown: 1, misses: 2, complete: 7 });
    expect(result.coverage.weeks).toMatchObject({ hits: 3, n: 3 });
    expect(result.order.map(x => [x.id, x.hits])).toEqual([['3', 4], ['5', 1]]);
    expect(result.rows[3].own.downtrend.hits[1]).toBe(1);
    expect(result.rows[3].spy.no_trend.hits[1]).toBe(1);
  });
  it('measures all 243 synthetic nights end to end with separate quality and market-state rows', async () => {
    const data = panel({ AAA: series(243, i => 150 - i / 4, 3), BBB: series(243), CCC: series(243) });
    data.history.SPY = make('SPY', series(243, i => 100 + i));
    data.history.XLK = make('XLK', series(243));
    const calls = [];
    const result = await afterPrices(data, () => {
      calls.push('overlays');
      return { quality: { AAA: { score: 72 } }, ranksFor: () => null };
    }, message => calls.push(message));
    expect(calls[0]).toMatch(/P8 matched 729/);
    expect(calls[1]).toBe('overlays');
    expect(result.proof.valid).toBe(189);
    expect(result.full.rows[1].fires).toBe(189);
    for (const id of result.full.ids) {
      expect(Array.from(result.full.rows[id].read).filter(Boolean).length, id).toBe(244 - needOf(id));
    }
    expect(result.game.rows['12q'].missing.quality_missing).toBe(44);
    expect(result.full.rows[1].spy.downtrend.hits[242]).toBe(1);
    const md = render(result);
    expect(md).toContain('## In plain terms');
    expect(md).toContain('## Which family first');
    expect(md).toContain('2026-12-18 | rebuilt');
    expect(md).not.toMatch(/undefined|NaN|Infinity|\[object Object\]/);
    expect(() => count(data, { ...result.proof, differences: 1 }, {})).toThrow(/P8/);
  }, 60_000);
});


describe('the single read boundary, entirely in memory', () => {
  it('allows only safe error categories with no SDK message text', () => {
    expect(failureClass({ code: 14, message: 'private' })).toBe('UNAVAILABLE');
    expect(failureClass({ code: 16 })).toBe('UNAUTHENTICATED');
    expect(failureClass({ response: { status: 403 } })).toBe('PERMISSION_DENIED');
    expect(failureClass({ code: 'DEADLINE_EXCEEDED' })).toBe('DEADLINE_EXCEEDED');
    expect(failureClass({ code: 'private', message: 'private' })).toBe('UNKNOWN');
    expect(failureClass(new Error('Night changed'))).toBe('FAILED_PRECONDITION');
  });
  it('requires an exact switch and rejects repeated, unlisted and out-of-window reads', async () => {
    checkScope();
    expect(mode([])).toBe('stop');
    expect(mode(['--replay'])).toBe('replay');
    expect(mode(['--go', '--go'])).toBe('stop');
    expect(mode(['--go'])).toBe('live');
    const paths = [];
    const r = restrictedReader({ doc: p => p, getAll: async (p, mask) => {
      paths.push([p, mask]); return [{ exists: false }];
    } });
    expect(Object.keys(r)).toEqual(['collection', 'getAll']);
    expect(Object.isFrozen(r)).toBe(true);
    await r.collection('dailyBarFiles').doc(sessions[0]).get();
    for (const [name, id] of [['dailyBarFiles', sessions[0]], ['dailyBarFiles', '2026-12-21'],
      ['dailyBars', 'XYZ_2027'], ['other', 'AAPL'], ['dailyRiskFacts', sessions[0] + '_AAPL']]) {
      await expect(r.collection(name).doc(id).get()).rejects.toThrow(/outside plan/);
    }
    expect(paths).toEqual([['dailyBarFiles/2026-01-02', { fieldMask: ['session', 'list.version', 'rowsJson', 'fetchedAt'] }]]);
  });
  it('pins allowed imports, rejects write verbs, provider, model, search and other packages', () => {
    const text = f => readFileSync(new URL('./' + f, import.meta.url), 'utf8');
    const files = readdirSync(new URL('./', import.meta.url)).filter(name => name.endsWith('.mjs'));
    const imports = code => [...code.matchAll(/(?:from |import\s*\(\s*|import )['"]([^'"]+)['"]/g)].map(m => m[1]);
    expect(imports(text('source.mjs'))).toEqual([
      '../../../api/_utils/rankingConfig.js', ...['constants', 'list', 'reader', 'factsRun', 'store', 'facts', 'splits']
        .map(f => '../../../api/_utils/dailyBars/' + f + '.js'),
    ]);
    expect(text('source.mjs')).toMatch(/import \{ factsIdOf \} from '[^']+store.js'/);
    expect(text('source.mjs')).toMatch(/import \{ readNightAnswers \} from '[^']+factsRun.js'/);
    expect(imports(text('run.mjs')).filter(p => p.includes('firebase'))).toEqual(['../../../api/_utils/firebaseAdmin.js']);
    const cli = text('run.mjs');
    const rest = cli.indexOf("process.env.FIRESTORE_PREFER_REST = 'true'");
    expect(rest).toBeGreaterThan(cli.indexOf("if (run === 'live')"));
    expect(rest).toBeLessThan(cli.indexOf("await import('../../../api/_utils/firebaseAdmin.js')"));
    const writes = /\.(set|add|update|create|delete|batch|runTransaction|bulkWriter|recursiveDelete|commit)\s*\(|writeBatch/;
    expect('db.doc(key).set(x)').toMatch(writes);
    for (const f of files) {
      const code = text(f);
      expect(code, f).not.toMatch(writes);
      expect(code, f).not.toMatch(/\b(fetch|axios|openai|anthropic|exa-js|perplexity|computeRSTrend|computeReturnsSeries)\b/i);
      expect(imports(code).filter(p => !p.startsWith('.') && !p.startsWith('node:'))).toEqual([]);
      if (f !== 'run.mjs') expect(code).not.toMatch(/firebaseAdmin|process\.env|writeFile|console\./);
    }
  });
  it('exercises every planned document key and mask with fake snapshots only', async () => {
    const kept = {};
    const memory = { save: (k, x) => { kept[k] = x; }, load: k => kept[k] };
    const masks = {};
    let reads = 0;
    const liveShape = {
      doc: p => p,
      getAll: async (...args) => {
        const { fieldMask } = args.pop();
        return args.map(path => {
          reads++;
          const [name, id] = path.split('/');
          masks[name] = fieldMask;
          let value;
          if (name === 'dailyBarNights') value = {
            session: id, status: 'complete', splits: { by: 'ratio_check', scan: { unknown: [], indicated: [] } },
            facts: storedDates.includes(id) ? { status: 'complete' } : null,
          };
          if (name === 'dailyBarFiles') value = {
            session: id, list: { version: LIST_VERSION }, fetchedAt: '2026-12-21T06:45:00Z',
            rowsJson: JSON.stringify([...funds, 'AAPL'].map(code => ({ code, date: id, ...bar(50), adjusted_close: 45 }))),
          };
          if (name === 'dailyRiskFacts') value = {
            session: id.slice(0, 10), symbol: id.slice(11), list: { version: LIST_VERSION }, facts: { swingRank: rank(33) },
          };
          if (name === 'peerRankings') value = { ticker: id, compositeScore: 70 };
          return { exists: Boolean(value), data: () => value };
        });
      },
    };
    const r = restrictedReader(liveShape);
    await readInputs(r, memory);
    const data = loadInputs(memory);
    expect(reads).toBe(3214);
    expect(masks.dailyBars).toEqual(['splits']);
    expect(data.history.AAPL.byDate.size).toBe(243);
    expect(data.history.AAPL.byDate.get(sessions[0]).close).toBe(50);
    expect(masks.dailyRiskFacts).toBeUndefined();
    await readOverlays(r, memory);
    expect(readLimit).toBe(52822);
    expect(reads).toBe(readLimit);
    expect(masks.peerRankings).toEqual(['ticker', 'compositeScore', 'computedAt']);
    expect(Object.keys(kept.quality)).toHaveLength(game.length);
    expect(Object.keys(kept['rank-' + storedDates[0]])).toHaveLength(stocks.length);
    expect(storedDates[0]).toBe('2026-11-20');
    expect(kept['rank-' + sessions[222]]).toBeUndefined();
  }, 30_000);
});
