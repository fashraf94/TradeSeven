// api/_utils/companyReports/run.test.js
//
// Monitoring in tabs, the server half, Part A: the calendar's own read of the report dates, on the wake store's double. Whose
// companies are read, over which days, what becomes of a stock whose read failed, and that the read never holds the job.
// That it cannot disturb the wake run is api/cron/plan-wake.test.js's; the reader's rows are at the end.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { makeWakeDb } from '../planWakes/__fixtures__/wakeDb.js';
import { PLAN_FIELDS_READ } from '../planWakes/rules.js';
import { REPORT_DATES_SCHEMA_ID } from './model.js';
import { readReportDates } from './reader.js';
import { REPORTS_BUDGET_MS, VENDOR_AT_ONCE, VENDOR_TIMEOUT_MS, WRITE_AT_ONCE, runReportDates } from './run.js';

const KEY = 'sk-planted-vendor-key-9920';
const NIGHT = '2026-12-15';
const START = Date.parse('2026-12-16T11:45:00.000Z');
const ADMITTED = { owner: 'owner', invited: 'invited' };
const COL = 'companyReportDates';

const plan = (planId, userId, symbol, peers = [], more = {}) => [`ideaPlans/${planId}`, {
  planId, userId, rev: 1, createdAt: '2026-11-13T15:00:00.000Z', status: 'following', choice: { symbol }, nextCheck: { date: '2026-12-16' }, health: {},
  known: [{ kind: 'peer', symbol: 'KNOWNMAP', source: { from: 'map', linkId: 'l-1' } }], story: [{ text: 'the player\'s own' }],
  research: { fields: { peers: { items: peers.map((s) => ({ symbol: s, relation: 'supplier' })), dropped: [{ symbol: 'DROPPED' }] } } }, ...more,
}];
const report = (date, timing = 'BeforeMarket', period = '2026-10-31') => ({ date, timing, period });
const docOf = (symbol, reports, over = {}) => ({ schema: REPORT_DATES_SCHEMA_ID, symbol, night: '2026-12-14', readAt: '2026-12-15T11:45:00.000Z', from: '2026-12-07', through: '2027-03-17', reports, ...over });
const rowOf = (symbol, { date, timing, period }) => ({ code: `${symbol}.US`, report_date: date, date: period, before_after_market: timing });

/** A vendor that lists these reports for the symbols it is asked for; `fail(symbols)` answers in its place when it answers anything. */
function vendorOf(calendar, fail = () => null) {
  const asked = [];
  const fetchImpl = vi.fn(async (url) => {
    const q = new URL(url).searchParams;
    const symbols = q.get('symbols').split(',').map((s) => s.replace(/\.US$/, ''));
    asked.push({ symbols, from: q.get('from'), to: q.get('to') });
    const failed = fail(symbols);
    if (failed) return failed;
    return { ok: true, status: 200, json: async () => ({ earnings: symbols.flatMap((s) => (calendar[s] ?? []).map((r) => rowOf(s, r))) }) };
  });
  return { asked, fetchImpl };
}
let log;
const run = (db, vendor, more = {}) => runReportDates({ db, now: () => START, handlerStartMs: START, night: NIGHT, apiKey: KEY, fetchImpl: vendor.fetchImpl, admissionOf: (uid) => ADMITTED[uid] ?? null, log, ...more });
beforeEach(() => { log = { log: vi.fn(), error: vi.fn() }; });
afterEach(() => { vi.useRealTimers(); });

describe('whose companies are read', () => {
  it('the stock and the kept related companies of every followed plan of an admitted player, each once; nobody else\'s, and nothing the plan did not keep', async () => {
    const db = makeWakeDb(Object.fromEntries([
      plan('p-1', 'owner', 'DE', ['CAT', 'AGCO']), plan('p-2', 'invited', 'CAT', ['DE']), plan('p-3', 'stranger', 'TSLA', ['F']),
      plan('p-4', 'owner', 'IBM', [], { status: 'ended' }),
    ]));
    const vendor = vendorOf({ DE: [report('2027-02-18')] });
    const answer = await run(db, vendor);
    expect(vendor.asked.map((a) => a.symbols)).toEqual([['AGCO', 'CAT', 'DE']]);
    expect(Object.keys(db.all(COL))).toEqual(['AGCO', 'CAT', 'DE']);
    expect(answer).toEqual({ ok: true, night: NIGHT, stocks: 3, unknown: 0, already: 0, requests: 1, written: 3, failed: {} });
  });
  it('the plans are read as the wakes read them: followed only, through their field mask', async () => {
    const db = makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'DE')]));
    await run(db, vendorOf({}));
    expect(db.log.queries).toEqual([expect.objectContaining({ collection: 'ideaPlans', where: [['status', '==', 'following']], select: [...PLAN_FIELDS_READ] })]);
  });
  it('a stock the vendor\'s calendar cannot be asked for is counted and never asked: the named ones, one with a dot, and one no document can be named after', async () => {
    const db = makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'HEI-A', ['BRK.B', 'a/b', 'DE'])]));
    const vendor = vendorOf({});
    expect(await run(db, vendor)).toMatchObject({ stocks: 4, unknown: 3, written: 1 });
    expect(vendor.asked.map((a) => a.symbols)).toEqual([['DE']]);
    expect(Object.keys(db.all(COL))).toEqual(['DE']);
  });
  it('a plan whose related companies cannot be read still has its own stock read; a plan with neither has nothing', async () => {
    const db = makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'DE', [], { research: { fields: { peers: 'gone' } } }), plan('p-2', 'owner', '  ', [null, {}].map(() => ''))]));
    expect(await run(db, vendorOf({}))).toMatchObject({ stocks: 1, written: 1 });
  });
  it('no followed plan of an admitted player: no stored date is read and no request is made', async () => {
    const db = makeWakeDb(Object.fromEntries([plan('p-3', 'stranger', 'TSLA')]));
    const vendor = vendorOf({});
    expect(await run(db, vendor)).toEqual({ ok: true, night: NIGHT, stocks: 0, unknown: 0, already: 0, requests: 0, written: 0, failed: {} });
    expect([vendor.asked, db.log.getAlls]).toEqual([[], []]);
  });
  it('thirty stocks a request, sorted, as the wake asks', async () => {
    const many = Array.from({ length: 31 }, (_, i) => `S${String(i).padStart(2, '0')}`);
    const db = makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'S30', many)]));
    const vendor = vendorOf({});
    expect(await run(db, vendor)).toMatchObject({ stocks: 31, requests: 2, written: 31 });
    expect(vendor.asked.map((a) => a.symbols.length).sort()).toEqual([1, 30]);
  });
});

describe('over which days', () => {
  const one = () => makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'DE')]));
  it.each([
    ['5 market days back, 63 ahead', NIGHT, '2026-12-08', '2027-03-18'],
    ['across the new year', '2026-12-31', '2026-12-23', '2027-04-05'],
    ['near the end of the market calendar: as far as it reaches', '2027-12-01', '2027-11-23', '2027-12-31'],
  ])('%s', async (_, night, from, to) => {
    const vendor = vendorOf({ DE: [report(from), report(to)] });
    const db = one();
    expect(await run(db, vendor, { night })).toMatchObject({ ok: true, night, written: 1 });
    expect(vendor.asked).toEqual([{ symbols: ['DE'], from, to }]);
    expect(db.peek(`${COL}/DE`)).toEqual({ schema: REPORT_DATES_SCHEMA_ID, symbol: 'DE', night, readAt: '2026-12-16T11:45:00.000Z', from, through: to, reports: [report(from), report(to)] });
  });
  it.each(['2027-12-31', '2025-12-31', 'x', null])('a night the calendar cannot place (%j): nothing is read, asked or written', async (night) => {
    const vendor = vendorOf({});
    const db = one();
    expect(await run(db, vendor, { night })).toEqual({ ok: false, night, code: 'calendar_missing' });
    expect([vendor.asked, db.log.queries, db.all(COL)]).toEqual([[], [], {}]);
  });
});

describe('what becomes of what is stored', () => {
  const two = (docs = {}) => makeWakeDb({ ...Object.fromEntries([plan('p-1', 'owner', 'DE', ['CAT'])]), ...Object.fromEntries(Object.entries(docs).map(([s, d]) => [`${COL}/${s}`, d])) });
  it('a date that moved is replaced, one that vanished is gone, and a past one stays', async () => {
    const db = two({ DE: docOf('DE', [report('2026-11-24'), report('2027-02-18')]), CAT: docOf('CAT', [report('2027-01-28')]) });
    await run(db, vendorOf({ DE: [report('2027-02-25')] }));
    expect(db.peek(`${COL}/DE`).reports).toEqual([report('2026-11-24'), report('2027-02-25')]);
    expect(db.peek(`${COL}/CAT`)).toMatchObject({ night: NIGHT, reports: [] });
  });
  it.each([
    ['the vendor refuses the request', () => ({ ok: false, status: 402 }), 'http_402'],
    ['the vendor cannot be reached', () => { throw new TypeError(`https://x?api_token=${KEY}`); }, 'network'],
    ['the request runs out of its time', () => { throw Object.assign(new Error('late'), { name: 'TimeoutError' }); }, 'timeout'],
    ['the answer is no list', () => ({ ok: true, status: 200, json: async () => ({}) }), 'unreadable'],
  ])('%s: both documents are as they were, their night and their time too', async (_, fail, reason) => {
    const docs = { DE: docOf('DE', [report('2027-02-18')]), CAT: docOf('CAT', []) };
    const db = two(docs);
    expect(await run(db, vendorOf({}, fail))).toEqual({ ok: true, night: NIGHT, stocks: 2, unknown: 0, already: 0, requests: 1, written: 0, failed: { [reason]: 2 } });
    expect(db.all(COL)).toEqual(docs);
  });
  it('with no key nothing is asked and nothing is written', async () => {
    const db = two({ DE: docOf('DE', [report('2027-02-18')]) });
    const vendor = vendorOf({});
    expect(await run(db, vendor, { apiKey: undefined })).toMatchObject({ requests: 0, written: 0, failed: { no_key: 2 } });
    expect(db.peek(`${COL}/DE`).night).toBe('2026-12-14');
  });
  it('one stock\'s rows cannot be read: it keeps what it had, and the other is written', async () => {
    const db = two({ DE: docOf('DE', [report('2027-02-18')]) });
    const answer = await run(db, vendorOf({ DE: [report('2027-02-31')], CAT: [report('2027-01-28')] }));
    expect(answer).toMatchObject({ written: 1, failed: { unreadable: 1 } });
    expect(db.peek(`${COL}/DE`)).toEqual(docOf('DE', [report('2027-02-18')]));
    expect(db.peek(`${COL}/CAT`).reports).toEqual([report('2027-01-28')]);
  });
  it('one batch fails and the other is read: only the first keeps its older night', async () => {
    const many = Array.from({ length: 31 }, (_, i) => `S${String(i).padStart(2, '0')}`);
    const db = makeWakeDb({ ...Object.fromEntries([plan('p-1', 'owner', 'S30', many)]), [`${COL}/S30`]: docOf('S30', [report('2027-02-18')]) });
    const vendor = vendorOf({ S00: [report('2027-01-28')] }, (symbols) => (symbols.includes('S30') ? { ok: false, status: 500 } : null));
    expect(await run(db, vendor)).toMatchObject({ requests: 2, written: 30, failed: { http_500: 1 } });
    expect([db.peek(`${COL}/S30`).night, db.peek(`${COL}/S00`).night]).toEqual(['2026-12-14', NIGHT]);
  });
  it('an answer with no report at all that would wipe the dates of two stocks is a failed read: both keep theirs, and so does a third in the batch', async () => {
    const docs = { DE: docOf('DE', [report('2027-02-18')]), CAT: docOf('CAT', [report('2027-01-28')]) };
    const db = makeWakeDb({ ...Object.fromEntries([plan('p-1', 'owner', 'DE', ['CAT', 'AGCO'])]), [`${COL}/DE`]: docs.DE, [`${COL}/CAT`]: docs.CAT });
    expect(await run(db, vendorOf({}))).toMatchObject({ requests: 1, written: 0, failed: { empty_answer: 3 } });
    expect(db.all(COL)).toEqual(docs);
  });
  describe('over more than one request', () => {
    const many = Array.from({ length: 31 }, (_, i) => `S${String(i).padStart(2, '0')}`); // thirty in the first request, S30 alone in the second
    const holding = (symbols, more = []) => makeWakeDb({ ...Object.fromEntries([plan('p-1', 'owner', 'S00', [...many, ...more])]), ...Object.fromEntries(symbols.map((s) => [`${COL}/${s}`, docOf(s, [report('2027-02-18')])])) });
    it.each([
      ['every one of thirty-one stocks holds dates: the last, alone in its request, keeps its own too', many],
      ['two hold dates, one in each request: both keep them', ['S00', 'S30']],
    ])('no report in any answer, and %s', async (_, symbols) => {
      const db = holding(symbols);
      const before = db.all(COL);
      expect(await run(db, vendorOf({}))).toMatchObject({ requests: 2, written: 0, failed: { empty_answer: 31 } });
      expect(db.all(COL)).toEqual(before);
    });
    it('no report in any answer, and one stock alone holds dates: it is taken as it is', async () => {
      const db = holding(['S30']);
      expect(await run(db, vendorOf({}))).toMatchObject({ requests: 2, written: 31, failed: {} });
      expect(db.peek(`${COL}/S30`)).toMatchObject({ night: NIGHT, reports: [] });
    });
    it('another request has a report: each empty answer is judged by itself, and the ones that would wipe one stock each are taken as they are', async () => {
      // three requests: S00 to S29, S30 to S59 and S60. The first alone holds a report
      const db = holding(['S01', 'S30', 'S60'], Array.from({ length: 30 }, (_, i) => `S${31 + i}`));
      expect(await run(db, vendorOf({ S00: [report('2027-01-28')] }))).toMatchObject({ requests: 3, written: 61, failed: {} });
      expect(['S00', 'S30', 'S60'].map((s) => db.peek(`${COL}/${s}`).reports.length)).toEqual([1, 0, 0]);
    });
    it('another request has a report, and one empty answer would wipe two stocks: that one alone is held back', async () => {
      const db = holding(['S30', 'S31'], ['S31']);
      expect(await run(db, vendorOf({ S00: [report('2027-01-28')] }))).toMatchObject({ requests: 2, written: 30, failed: { empty_answer: 2 } });
      expect([db.peek(`${COL}/S00`).night, db.peek(`${COL}/S30`), db.peek(`${COL}/S31`)]).toEqual([NIGHT, docOf('S30', [report('2027-02-18')]), docOf('S31', [report('2027-02-18')])]);
    });
    it('one request fails and the other is empty: the one stock it would wipe is taken as it is, and no empty answer is counted for the failed one', async () => {
      const db = holding(['S00', 'S30']);
      expect(await run(db, vendorOf({}, (symbols) => (symbols.includes('S00') ? { ok: false, status: 500 } : null)))).toMatchObject({ requests: 2, written: 1, failed: { http_500: 30 } });
      expect([db.peek(`${COL}/S00`), db.peek(`${COL}/S30`).reports]).toEqual([docOf('S00', [report('2027-02-18')]), []]);
    });
  });
  it('reports past the window it asked for do not make an answer less empty', async () => {
    const docs = { DE: docOf('DE', [report('2027-02-18')]), CAT: docOf('CAT', [report('2027-01-28')]) };
    const db = two(docs);
    expect(await run(db, vendorOf({ DE: [report('2027-05-20')], CAT: [report('2026-11-02')] }))).toMatchObject({ written: 0, failed: { empty_answer: 2 } });
    expect(db.all(COL)).toEqual(docs);
  });
  it.each([
    ['one stock alone holds a date it would wipe', { DE: docOf('DE', [report('2027-02-18')]), CAT: docOf('CAT', []) }],
    ['the dates of the other are all behind the window', { DE: docOf('DE', [report('2027-02-18')]), CAT: docOf('CAT', [report('2026-12-07')]) }],
  ])('%s: the empty answer is taken as it is', async (_, docs) => {
    const db = two(docs);
    expect(await run(db, vendorOf({}))).toMatchObject({ written: 2, failed: {} });
    expect(db.peek(`${COL}/DE`)).toMatchObject({ night: NIGHT, reports: [] });
  });
  it('a stock with a date beside one whose dates vanished is an answer: both are written', async () => {
    const db = two({ DE: docOf('DE', [report('2027-02-18')]), CAT: docOf('CAT', [report('2027-01-28')]) });
    expect(await run(db, vendorOf({ CAT: [report('2027-01-28')] }))).toMatchObject({ written: 2, failed: {} });
    expect(db.peek(`${COL}/DE`).reports).toEqual([]);
  });
  it('one already read for this night, or a later one, is not asked for again and not written', async () => {
    const docs = { DE: docOf('DE', [report('2027-02-18')], { night: NIGHT }), CAT: docOf('CAT', [], { night: '2026-12-16' }) };
    const db = two(docs);
    const vendor = vendorOf({});
    expect(await run(db, vendor)).toEqual({ ok: true, night: NIGHT, stocks: 2, unknown: 0, already: 2, requests: 0, written: 0, failed: {} });
    expect([vendor.asked, db.all(COL)]).toEqual([[], docs]);
  });
  it('a stored document that cannot be read is made again', async () => {
    const db = two({ DE: { ...docOf('DE', [report('2026-11-24')], { night: NIGHT }), schema: 'other' } });
    await run(db, vendorOf({ DE: [report('2027-02-18')] }));
    expect(db.peek(`${COL}/DE`)).toMatchObject({ schema: REPORT_DATES_SCHEMA_ID, night: NIGHT, reports: [report('2027-02-18')] });
  });
  it('a document whose write fails is counted, said once with no stock and no key, and holds up no other', async () => {
    const db = makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'DE', ['CAT', 'AGCO'])]));
    const { collection } = db;
    db.collection = (c) => (c === COL ? { doc: (id) => (id === 'AGCO' ? collection(c).doc(id) : { ...collection(c).doc(id), set: async () => { throw Object.assign(new Error(`planted ${id} ${KEY}`), { code: 13 }); } }) } : collection(c));
    expect(await run(db, vendorOf({}))).toMatchObject({ written: 1, failed: { write_failed: 2 } });
    expect(Object.keys(db.all(COL))).toEqual(['AGCO']);
    expect(log.error.mock.calls).toEqual([['[companyReports] a write failed', JSON.stringify({ night: NIGHT, name: 'Error', code: 13 })]]);
  });
  it('neither the answer nor a stored document names a player, a plan or a count', async () => {
    const db = two();
    const answer = await run(db, vendorOf({ DE: [report('2027-02-18')] }));
    expect(Object.keys(db.peek(`${COL}/DE`)).sort()).toEqual(['from', 'night', 'readAt', 'reports', 'schema', 'symbol', 'through']);
    expect(JSON.stringify([answer, db.all(COL)])).not.toMatch(/owner|p-1|sk-planted|the player/);
    expect(JSON.stringify(answer)).not.toMatch(/DE|CAT/);
  });
});

describe('it never holds the job', () => {
  const one = () => makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'DE')]));
  it('it stops 20 seconds before the job\'s own limit, and its requests are held to the wake run\'s time', async () => {
    const { config } = await import('../../cron/plan-wake.js');
    expect([REPORTS_BUDGET_MS, VENDOR_TIMEOUT_MS, VENDOR_AT_ONCE, WRITE_AT_ONCE]).toEqual([config.maxDuration * 1000 - 20_000, 15_000, 4, 8]);
    let signal;
    await run(one(), { fetchImpl: async (_, opts) => { signal = opts.signal; return { ok: false, status: 500 }; } });
    expect(signal).toBeInstanceOf(AbortSignal);
  });
  it('with no time left it reads nothing', async () => {
    const db = one();
    const vendor = vendorOf({});
    expect(await run(db, vendor, { now: () => START + REPORTS_BUDGET_MS })).toEqual({ ok: false, night: NIGHT, code: 'out_of_time', stocks: 0, unknown: 0, already: 0, requests: 0, written: 0, failed: {} });
    expect([vendor.asked, db.log.queries]).toEqual([[], []]);
  });
  it.each([
    ['a vendor that never answers', (db, never) => [db, { fetchImpl: () => never }]],
    ['a database that never answers', (db, never) => { db.getAll = () => never; return [db, vendorOf({})]; }],
    ['a write that never ends', (db, never) => { const { collection } = db; db.collection = (c) => (c === COL ? { doc: (id) => ({ ...collection(c).doc(id), set: () => never }) } : collection(c)); return [db, vendorOf({})]; }],
  ])('%s: it answers at its limit, not after', async (_, worldOf) => {
    vi.useFakeTimers({ now: START });
    const [db, vendor] = worldOf(one(), new Promise(() => {}));
    let answer = null;
    run(db, vendor, { now: () => Date.now(), handlerStartMs: START - 100_000 }).then((a) => { answer = a; });
    await vi.advanceTimersByTimeAsync(179_999);
    expect(answer).toBe(null);
    await vi.advanceTimersByTimeAsync(1); // never waited for: a run that hangs fails the line below, not the clock
    expect(answer).toMatchObject({ ok: false, night: NIGHT, code: 'out_of_time', written: 0 });
  });
  it('past its limit no request and no write begins, whatever comes back late', async () => {
    vi.useFakeTimers({ now: START });
    const many = Array.from({ length: 151 }, (_, i) => `S${String(i).padStart(3, '0')}`);
    const db = makeWakeDb(Object.fromEntries([plan('p-1', 'owner', 'S000', many)]));
    const waiting = [];
    const fetchImpl = vi.fn(() => new Promise((done) => { waiting.push(done); }));
    const running = run(db, { fetchImpl }, { now: () => Date.now() });
    await vi.advanceTimersByTimeAsync(REPORTS_BUDGET_MS);
    expect(await running).toMatchObject({ ok: false, code: 'out_of_time', requests: VENDOR_AT_ONCE });
    for (const done of waiting) done({ ok: true, status: 200, json: async () => ({ earnings: [rowOf('S000', report('2027-02-18'))] }) });
    await vi.advanceTimersByTimeAsync(1000);
    expect([fetchImpl.mock.calls.length, db.all(COL)]).toEqual([VENDOR_AT_ONCE, {}]);
  });
  it('past its limit no read begins either: plans that come back late are the last thing it reads', async () => {
    vi.useFakeTimers({ now: START });
    const db = one();
    const { collection, getAll } = db;
    let late;
    db.collection = (c) => (c === 'ideaPlans' ? { where: () => ({ select: () => ({ get: () => new Promise((done) => { late = async () => done(await collection(c).where('status', '==', 'following').select('userId').get()); }) }) }) } : collection(c));
    db.getAll = vi.fn(getAll);
    const vendor = vendorOf({});
    const running = run(db, vendor, { now: () => Date.now() });
    await vi.advanceTimersByTimeAsync(REPORTS_BUDGET_MS);
    expect(await running).toMatchObject({ ok: false, code: 'out_of_time', stocks: 0 });
    await late();
    await vi.advanceTimersByTimeAsync(1000);
    expect([db.getAll.mock.calls.length, vendor.asked, db.all(COL)]).toEqual([0, [], {}]);
  });
  it('its time is up by the clock and its timer has not rung yet: the same answer', async () => {
    const db = one();
    const { collection } = db;
    let at = START;
    db.collection = (c) => { if (c === 'ideaPlans') at = START + REPORTS_BUDGET_MS; return collection(c); };
    const vendor = vendorOf({});
    expect(await run(db, vendor, { now: () => at })).toEqual({ ok: false, night: NIGHT, code: 'out_of_time', stocks: 0, unknown: 0, already: 0, requests: 0, written: 0, failed: {} });
    expect(vendor.asked).toEqual([]);
  });
  it('a read that ends in time leaves no clock running', async () => {
    vi.useFakeTimers({ now: START });
    await run(one(), vendorOf({}));
    expect(vi.getTimerCount()).toBe(0);
  });
  it('plans or stored dates that cannot be read are the job file\'s to catch: it throws', async () => {
    const db = one();
    db.getAll = async () => { throw Object.assign(new Error('x'), { code: 14 }); };
    await expect(run(db, vendorOf({}))).rejects.toMatchObject({ code: 14 });
  });
});

describe('the reader', () => {
  it('one document a stock, by id, each once, 300 a request; null where none is kept or none can be read; no entry for what is no symbol', async () => {
    const many = Array.from({ length: 301 }, (_, i) => `S${String(i).padStart(3, '0')}`);
    const db = makeWakeDb({ [`${COL}/S000`]: docOf('S000', [report('2027-02-18')]), [`${COL}/S001`]: docOf('ANOTHER', []) });
    const read = await readReportDates(db, [...many, 'S000', 'a/b', null, undefined]);
    expect(db.log.getAlls.map((g) => g.paths.length)).toEqual([300, 1]);
    expect([read.size, read.get('S001'), read.get('S300'), read.has('a/b')]).toEqual([301, null, null, false]);
    const { schema: _schema, ...rest } = docOf('S000', [report('2027-02-18')]);
    expect(read.get('S000')).toEqual(rest);
  });
  it.each([[[]], [null], [['a/b']]])('nothing to read (%j): no request', async (symbols) => {
    const db = makeWakeDb({});
    expect([(await readReportDates(db, symbols)).size, db.log.getAlls]).toEqual([0, []]);
  });
});
