// scripts/experiments/directions-exam-run/market.test.js
// The pack the runner holds now: leave-out-1 (since 31 Dec 2026). The directions-3 pack, which the runner sat on 29 Dec 2026, is spent.
//
// The leave-out-1 check's run — THE MARKET SNAPSHOT, on stubs only: the vendor is never asked here, and the command's own
// file (marketSnapshot.run.mjs) is never run. And the check that the two hosts can be reached, on a stubbed connection.

import { EventEmitter } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { earlierSpendOf } from '../offered-directions-run/runtime.mjs';
import { madeUpSnapshot } from './fakes.mjs';
import { DRY_RUNS_PARENT, MARKET_KEY_NAME, MARKET_LEAST_COMPANIES, RUNS_PARENT, SITTING_DIR, buildSnapshot, checkSnapshot, marketReaderOf, mayBeChosen, mayStartAt, nyDayOf, openSnapshot, saveSnapshot, snapshotCommand, snapshotFileOf } from './market.mjs';
import { mustReach, reachOf } from './reach.mjs';

const KEY = 'made-up-market-key-03';
const DAY = '2027-01-05'; // a Tuesday: the last close is Monday's
const NOW = Date.parse('2027-01-05T18:00:00Z');
const HELD = ['BRK-B', 'CAT', 'DE']; // what the made-up snapshots below hold: not AGCO
const bulkOf = (over = []) => [{ code: 'DE', date: '2027-01-04', close: 401.5 }, { code: 'CAT', date: '2027-01-04', close: '350.25' }, { code: 'BRK-B', date: '2027-01-04', close: 470 }, { code: 'AGCO', date: '2027-01-04', close: 90 }, { code: 'NOTOURS', date: '2027-01-04', close: 1 }, ...over];
const calOf = () => ({ earnings: [{ code: 'DE.US', report_date: '2027-01-20' }, { code: 'DE.US', report_date: '2027-01-12' }, { code: 'NOTOURS.US', report_date: '2027-01-12' }, { code: 'CAT.US', report_date: '2027-03-01' }] });
const vendor = ({ bulk = bulkOf(), cal = calOf(), status = [200, 200] } = {}) => {
  const asked = [];
  return { asked, fetchImpl: async (url, init) => { asked.push([String(url), init.redirect]); const first = /eod-bulk/.test(url); return { ok: status[first ? 0 : 1] === 200, status: status[first ? 0 : 1], json: async () => (first ? bulk : cal) }; } };
};
let tmp;
let n = 0;
const freshDir = () => { n += 1; const dir = path.join(tmp, `d${n}`); mkdirSync(dir); return dir; };
beforeAll(() => { tmp = mkdtempSync(path.join(os.tmpdir(), 'directions-exam-market-')); });
afterAll(() => { rmSync(tmp, { recursive: true, force: true }); });

describe('the command, on a stubbed vendor', () => {
  const run = async (over = {}) => {
    const dir = over.dir ?? freshDir();
    const v = over.vendor ?? vendor();
    const lines = [];
    const out = await snapshotCommand({ env: { D3_FOUNDER_SAID_GO: 'yes', [MARKET_KEY_NAME]: KEY }, nowMs: NOW, readEnvFile: () => { throw new Error('the env file was read'); }, fetchImpl: v.fetchImpl, dir, least: 4, log: (l) => lines.push(l), ...over.command }).catch((err) => err);
    return { dir, out, lines, asked: v.asked };
  };
  it('two requests, one file, its hash printed; the key goes out on both and is in no line and no file', async () => {
    const { dir, out, lines, asked } = await run();
    expect(asked).toEqual([
      [`https://eodhd.com/api/eod-bulk-last-day/US?date=2027-01-04&api_token=${KEY}&fmt=json`, 'error'], [`https://eodhd.com/api/calendar/earnings?from=${DAY}&to=2027-02-05&api_token=${KEY}&fmt=json`, 'error'],
    ]);
    expect(readdirSync(dir)).toEqual([`market-snapshot.${DAY}.json`]);
    const text = readFileSync(out.file, 'utf8');
    const snapshot = JSON.parse(text);
    expect(snapshot).toMatchObject({ day: DAY, closeDate: '2027-01-04', closes: { DE: 401.5, CAT: 350.25, 'BRK-B': 470, AGCO: 90 }, earnings: { from: DAY, to: '2027-02-05', dates: { DE: ['2027-01-12', '2027-01-20'] } } });
    expect(Object.keys(snapshot.closes)).not.toContain('NOTOURS');
    expect(lines.join('\n')).toContain(out.sha256);
    expect(lines.join('\n')).toContain(`${MARKET_KEY_NAME} present`);
    for (const t of [lines.join('\n'), text]) expect(t).not.toContain(KEY);
    // and the run opens it with the same hash
    expect(openSnapshot({ day: DAY, dir })).toMatchObject({ sha256: out.sha256, snapshot: { day: DAY } });
  });
  it('without the founder\'s go nothing is asked: "yes" and no other word', async () => {
    for (const said of [undefined, '', 'YES', 'true', '1', 'yes ']) {
      const { out, asked, dir } = await run({ command: { env: { D3_FOUNDER_SAID_GO: said, [MARKET_KEY_NAME]: KEY } } });
      expect(out.message, String(said)).toContain('founder\'s own typed "go"');
      expect([asked, readdirSync(dir)]).toEqual([[], []]);
    }
  });
  it('the key is read by name: the process\'s own first, else the env file\'s line, and none is refused by name', async () => {
    const fromFile = await run({ command: { env: { D3_FOUNDER_SAID_GO: 'yes' }, readEnvFile: () => `OTHER=x\n${MARKET_KEY_NAME}="${KEY}"\n` } });
    expect(fromFile.asked[0][0]).toContain(KEY);
    const none = await run({ command: { env: { D3_FOUNDER_SAID_GO: 'yes' }, readEnvFile: () => 'OTHER=x\n' } });
    expect(none.out.message).toContain(`needs the key named ${MARKET_KEY_NAME}`);
    expect(none.asked).toEqual([]);
  });
  it('a day is fetched once: a second command that day asks nothing', async () => {
    const first = await run();
    const again = await run({ dir: first.dir });
    expect([again.out.message, again.asked]).toEqual(['directions exam: the market snapshot of today is saved already; it is fetched once', []]);
    expect(() => saveSnapshot(JSON.parse(readFileSync(first.out.file, 'utf8')), { dir: first.dir })).toThrow('saved already');
  });
  it('is whole or not saved: a refusal, no answer, an answer that cannot be read, too few closes, no report date', async () => {
    const boom = (err) => ({ asked: [], fetchImpl: async () => { throw err; } });
    const cases = [
      [vendor({ status: [402, 200] }), 'closes request was answered 402'], [vendor({ status: [200, 500] }), 'report dates request was answered 500'],
      [boom(Object.assign(new TypeError(`fetch failed for api_token=${KEY}`), { cause: { code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' } })), 'got no answer (UNABLE_TO_VERIFY_LEAF_SIGNATURE)'],
      [vendor({ bulk: { error: 'no' } }), 'closes answer cannot be read'], [vendor({ bulk: bulkOf().slice(0, 2) }), 'closes for 2 companies, and a whole one holds 4 or more'], [vendor({ bulk: bulkOf().map((r) => ({ ...r, date: '2027-01-02' })) }), 'closes for 0 companies'],
      [vendor({ cal: { earnings: 'x' } }), 'report dates answer cannot be read'], [vendor({ cal: { earnings: [] } }), 'no report date at all'],
    ];
    for (const [v, why] of cases) {
      const { out, dir, lines } = await run({ vendor: v });
      expect(out.message).toContain(why);
      expect(readdirSync(dir)).toEqual([]);
      expect(`${out.message}${lines.join('')}`).not.toContain(KEY);
    }
  });
  it('keeps every company a form may choose, and only those: the app\'s own answer, class shares in its own spelling', async () => {
    expect(['DE', 'AGCO', 'BRK-B', 'NOTOURS', 'BRK.B', 'constructor'].map(mayBeChosen)).toEqual([true, true, true, false, false, false]);
    expect(MARKET_LEAST_COMPANIES).toBe(1850);
    await expect(buildSnapshot({ apiKey: KEY, day: DAY, nowIso: 'now', fetchImpl: vendor().fetchImpl })).rejects.toThrow('a whole one holds 1850 or more');
    const built = await buildSnapshot({ apiKey: KEY, day: DAY, nowIso: 'now', least: 4, fetchImpl: vendor({ bulk: bulkOf().map((r) => (r.code === 'BRK-B' ? { ...r, code: 'BRK.B' } : r)) }).fetchImpl });
    expect(built.closes['BRK-B']).toBe(470);
  });
});

describe('the run\'s own door to it', () => {
  it('the sitting\'s folder is leave-out-1\'s own: the snapshot, the runs and the dry runs are all in it, so nothing of the spent exam\'s folder is read', () => {
    expect([SITTING_DIR, RUNS_PARENT, DRY_RUNS_PARENT]).toEqual(['C:/Users/fashr/pd-measurements/leave-out-1', 'C:/Users/fashr/pd-measurements/leave-out-1/runs', 'C:/Users/fashr/pd-measurements/leave-out-1/dry-runs']);
    expect(snapshotFileOf(DAY).replace(/\\/g, '/')).toBe(`C:/Users/fashr/pd-measurements/leave-out-1/market-snapshot.${DAY}.json`);
  });
  it('none, another day\'s, or one that was changed is refused', () => {
    const dir = freshDir();
    expect(() => openSnapshot({ day: DAY, dir })).toThrow('is not in the sitting\'s folder; take it first, and nothing was sent');
    saveSnapshot(madeUpSnapshot('2027-01-04', HELD), { dir });
    expect(() => openSnapshot({ day: DAY, dir })).toThrow('is not in the sitting\'s folder');
    // yesterday's under today's name: the day it holds is asked, not its name
    writeFileSync(snapshotFileOf(DAY, dir), readFileSync(snapshotFileOf('2027-01-04', dir)));
    expect(() => openSnapshot({ day: DAY, dir })).toThrow('of another day than today');
    writeFileSync(snapshotFileOf('2027-01-06', dir), '{ not json');
    expect(() => openSnapshot({ day: '2027-01-06', dir })).toThrow('cannot be read');
    const s = madeUpSnapshot(DAY, HELD);
    expect(checkSnapshot(s)).toBe(s);
    for (const bad of [{ ...s, closes: { DE: 0 } }, { ...s, closes: {} }, { ...s, closeDate: DAY }, { ...s, earnings: { ...s.earnings, to: '2027-01-06' } }, { ...s, earnings: { ...s.earnings, dates: { DE: ['soon'] } } }, { ...s, schema: 'x' }, null]) expect(() => checkSnapshot(bad)).toThrow('market snapshot');
  });
  it('is a plain file beside the runs\' folders: the count of earlier spend never reads it as a run', () => {
    const dir = freshDir();
    saveSnapshot(madeUpSnapshot(DAY, HELD), { dir });
    expect(earlierSpendOf(dir)).toEqual({ spentMicros: 0, runs: [], unreadable: [] });
  });
  it('the day is New York\'s, and a run starts before 10:00 PM Central', () => {
    expect([nyDayOf(Date.parse('2027-01-06T04:59:00Z')), nyDayOf(Date.parse('2027-01-06T05:00:00Z'))]).toEqual([DAY, '2027-01-06']);
    expect([mayStartAt(Date.parse('2027-01-06T03:59:00Z')), mayStartAt(Date.parse('2027-01-06T04:00:00Z')), mayStartAt(Date.parse('2027-01-06T05:30:00Z'))]).toEqual([true, false, false]);
    expect([mayStartAt(Date.parse('2027-01-06T06:00:00Z')), mayStartAt(NOW)]).toEqual([true, true]);
  });
});

describe('what the app\'s two reads are answered', () => {
  const notes = [];
  const reader = () => { notes.length = 0; return marketReaderOf(madeUpSnapshot(DAY, HELD), (w) => notes.push(w)); };
  it('a close: the snapshot\'s; a company not in it says so; a day before its close is refused as outside it', async () => {
    const r = reader();
    expect(await r.readLastClose({ symbol: 'DE', onOrBefore: DAY })).toEqual({ ok: true, close: expect.any(Number), date: '2027-01-04' });
    expect(await r.readLastClose({ symbol: 'AGCO', onOrBefore: DAY })).toEqual({ ok: false, reason: 'not_in_the_snapshot' });
    expect(await r.readLastClose({ symbol: 'DE', onOrBefore: '2027-01-03' })).toEqual({ ok: false, reason: 'outside_the_snapshot' });
    expect(await r.readLastClose({})).toEqual({ ok: false, reason: 'outside_the_snapshot' });
    expect(notes.map((w) => [w.what, w.missing, w.answer])).toEqual([['close', [], 'ok'], ['close', ['AGCO'], 'not_in_the_snapshot'], ['close', [], 'outside_the_snapshot'], ['close', [], 'outside_the_snapshot']]);
  });
  it('report dates: those of the days asked; a company with none has none; one not covered is noted; days outside are refused, never "no date"', async () => {
    const r = reader();
    expect(await r.readEarningsDates({ symbols: ['DE', 'CAT', 'BRK-B'], from: DAY, to: '2027-02-05' })).toEqual({ ok: true, dates: { DE: ['2027-01-09'], CAT: ['2027-02-03'] } });
    expect(await r.readEarningsDates({ symbols: ['DE', 'CAT'], from: DAY, to: '2027-01-20' })).toEqual({ ok: true, dates: { DE: ['2027-01-09'] } });
    expect(await r.readEarningsDates({ symbols: ['DE', 'AGCO'], from: DAY, to: '2027-02-05' })).toEqual({ ok: true, dates: { DE: ['2027-01-09'] } });
    expect(notes.at(-1).missing).toEqual(['AGCO']);
    expect(await r.readEarningsDates({ symbols: ['AGCO'], from: DAY, to: '2027-02-05' })).toEqual({ ok: false, reason: 'not_in_the_snapshot' });
    expect(await r.readEarningsDates({ symbols: ['DE'], from: DAY, to: '2027-02-06' })).toEqual({ ok: false, reason: 'outside_the_snapshot' });
    expect(await r.readEarningsDates({ symbols: ['DE'], from: '2027-01-04', to: DAY })).toEqual({ ok: false, reason: 'outside_the_snapshot' });
  });
});

describe('can the two hosts be reached', () => {
  const connectOf = (what) => vi.fn(() => { const s = new EventEmitter(); s.destroy = vi.fn(); setTimeout(() => what(s), 0); return s; });
  it('a secure connection is opened to each and closed, and no request is made on it', async () => {
    const made = [];
    const connect = vi.fn((asked) => { const s = new EventEmitter(); s.destroy = vi.fn(); s.write = vi.fn(); made.push([asked, s]); setTimeout(() => s.emit('secureConnect'), 0); return s; });
    await mustReach(['one.example', 'two.example'], { connect });
    expect(made.map(([a]) => a)).toEqual([{ host: 'one.example', port: 443, servername: 'one.example' }, { host: 'two.example', port: 443, servername: 'two.example' }]);
    for (const [, s] of made) expect([s.destroy.mock.calls.length, s.write.mock.calls.length]).toEqual([1, 0]);
  });
  it('a certificate this process does not take, and a host that never answers, each stop the run by name', async () => {
    const bad = connectOf((s) => s.emit('error', Object.assign(new Error('some words'), { code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' })));
    await expect(mustReach(['one.example'], { connect: bad })).rejects.toThrow('cannot reach one.example (UNABLE_TO_VERIFY_LEAF_SIGNATURE); nothing was sent, and no sitting was used');
    expect(await reachOf('one.example', { connect: connectOf(() => {}), timeoutMs: 20 })).toBe('timeout');
    expect(await reachOf('one.example', { connect: connectOf((s) => s.emit('error', new Error('some words'))) })).toBe('no secure connection');
    expect(await reachOf('one.example', { connect: () => { throw new Error('some words'); } })).toBe('no secure connection');
  });
});
