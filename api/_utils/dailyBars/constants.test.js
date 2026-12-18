// api/_utils/dailyBars/constants.test.js
//
// Beta task 5.1 — the numbers, pinned where they are used: the cron entry in vercel.json, the handler's maxDuration,
// the budget inside it, the schedule's Central time, and the collection names store.js writes by literal.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import {
  COLLECTIONS, CRON_PATH, CRON_SCHEDULE, MAX_DURATION_S, RUN_BUDGET_MS, DOWNLOAD_TIMEOUT_MS, DOWNLOAD_RESERVE_MS,
  WRITE_RESERVE_MS, LOOKBACK_SESSIONS, MAX_DOWNLOADS_PER_RUN, FILE_FINAL_AFTER_MS, MIN_SHARE_DATED, FIRST_SESSION,
  LACK_REASONS, RAW_FIELDS, BAR_FIELDS, MAX_ROWS_JSON_BYTES, MAX_SHARE_STALE, LATEST_SEARCH_DAYS, RESUME_OLDER_LIMIT,
  RESUME_OLDER_SCAN, OLDER_SPLITS_TRIES, FACT_WINDOWS, ATR_PERIOD, UNUSUAL_LINE_RANK, OVERNIGHT_WORST, BACKFILL_FACT_NIGHTS, LIQUIDITY_TIERS, FACT_NAMES, CALLS,
} from './constants.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const VERCEL = JSON.parse(read('vercel.json'));

describe('the cron entry and the handler', () => {
  it('vercel.json carries exactly one entry for the path, at the schedule', () => {
    const mine = VERCEL.crons.filter((c) => c.path === CRON_PATH);
    expect(mine).toEqual([{ path: '/api/cron/daily-bars', schedule: '15 10,11 * * 2-6' }]);
    expect(CRON_SCHEDULE).toBe('15 10,11 * * 2-6');
  });
  it('the handler declares maxDuration 300, and the run budget, a download and a write fit inside it', () => {
    expect(read('api/cron/daily-bars.js')).toMatch(/^export const config = \{ maxDuration: 300 \};$/m);
    expect(MAX_DURATION_S).toBe(300);
    expect(RUN_BUDGET_MS + WRITE_RESERVE_MS).toBeLessThan(MAX_DURATION_S * 1000);
    expect(DOWNLOAD_RESERVE_MS).toBeGreaterThan(DOWNLOAD_TIMEOUT_MS);
    expect(DOWNLOAD_RESERVE_MS).toBeLessThan(RUN_BUDGET_MS);
  });
  it('the runs are Tuesday to Saturday at 4:15 and 5:15 AM Central standard time (5:15 and 6:15 in daylight time), read from the schedule itself', () => {
    // every UTC time the schedule names in one winter week and one summer week, in Central time
    const [minute, hours, dom, month, days] = CRON_SCHEDULE.split(' ');
    expect([dom, month]).toEqual(['*', '*']);
    const [d0, d1] = days.split('-').map(Number);
    const runsIn = (sundayIso) => {
      const out = [];
      for (let d = d0; d <= d1; d += 1) {
        for (const h of hours.split(',').map(Number)) {
          const t = new Date(sundayIso);
          t.setUTCDate(t.getUTCDate() + d);
          t.setUTCHours(h, Number(minute), 0, 0);
          out.push(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(t));
        }
      }
      return out;
    };
    const week = (a, b) => ['Tue', 'Wed', 'Thu', 'Fri', 'Sat'].flatMap((d) => [`${d} ${a}`, `${d} ${b}`]);
    expect(runsIn('2027-01-03T00:00:00Z')).toEqual(week('4:15 AM', '5:15 AM'));
    expect(runsIn('2026-07-05T00:00:00Z')).toEqual(week('5:15 AM', '6:15 AM'));
  });
});

describe('the numbers', () => {
  it('are the ones the Phase 0 report and the rulings set', () => {
    expect({ LOOKBACK_SESSIONS, MAX_DOWNLOADS_PER_RUN, FILE_FINAL_AFTER_MS, MIN_SHARE_DATED, MAX_SHARE_STALE, LATEST_SEARCH_DAYS, RESUME_OLDER_LIMIT, RESUME_OLDER_SCAN, OLDER_SPLITS_TRIES, FIRST_SESSION, MAX_ROWS_JSON_BYTES }).toEqual({
      LOOKBACK_SESSIONS: 5, MAX_DOWNLOADS_PER_RUN: 4, FILE_FINAL_AFTER_MS: 8 * 3600 * 1000, MIN_SHARE_DATED: 0.9, MAX_SHARE_STALE: 0.02, LATEST_SEARCH_DAYS: 15, RESUME_OLDER_LIMIT: 5, RESUME_OLDER_SCAN: 20, OLDER_SPLITS_TRIES: 3, FIRST_SESSION: '2026-01-02', MAX_ROWS_JSON_BYTES: 900000,
    });
    expect(LACK_REASONS).toEqual(['not_in_file', 'duplicate_rows', 'stale_date', 'unusable_price']);
    expect(RAW_FIELDS).toEqual(['open', 'high', 'low', 'close', 'volume']);
    expect(BAR_FIELDS).toEqual([...RAW_FIELDS, 'adjustedClose', 'fetchedAt', 'source']);
  });
  it('session 2: the facts\' windows and cutoffs are the Phase 0 table\'s (provisional, Q-4), and a vendor call\'s cost is run stop 1\'s', () => {
    expect(FACT_WINDOWS).toEqual({ swing: 15, move: 2, unusualMove: 122, overnightDrops: 121, dollarVolume: 20 });
    expect([ATR_PERIOD, UNUSUAL_LINE_RANK, OVERNIGHT_WORST, BACKFILL_FACT_NIGHTS]).toEqual([14, 3, 3, 20]);
    expect(LIQUIDITY_TIERS).toEqual([{ tier: 'deep', min: 250e6 }, { tier: 'liquid', min: 50e6 }, { tier: 'thin', min: 10e6 }, { tier: 'very_thin', min: 0 }]);
    expect(FACT_NAMES).toEqual(['swing', 'swingRank', 'move', 'moveOverSwing', 'unusualMove', 'overnightDrops', 'dollarVolume', 'liquidityTier', 'sectorFund']);
    expect(CALLS).toEqual({ file: 100, usage: 0, symbolSplits: 1 });
  });
});

describe('the collections', () => {
  it('store.js writes each by its literal name, and only these', () => {
    expect(COLLECTIONS).toEqual({ files: 'dailyBarFiles', bars: 'dailyBars', nights: 'dailyBarNights', facts: 'dailyRiskFacts', splitFiles: 'dailySplitFiles' });
    const named = [...read('api/_utils/dailyBars/store.js').matchAll(/collection\('([^']+)'\)/g)].map((m) => m[1]);
    expect(new Set(named)).toEqual(new Set(Object.values(COLLECTIONS)));
    expect(read('api/_utils/dailyBars/store.js')).not.toMatch(/collection\((?!')/);
  });
});
