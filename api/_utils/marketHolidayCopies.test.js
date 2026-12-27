// api/_utils/marketHolidayCopies.test.js
//
// EVERY HOLIDAY COPY AGAINST THE CALENDAR OF RECORD (pilot audit fixes, item C). Seven files held a holiday list of their
// own, and every one of the seven ended with 2026. They now ask src/utils/marketCalendar.js. These rows walk every weekday
// of every year that calendar maintains and compare each file's own answer with it, half days included, so a file that
// goes back to a list of its own is red, whatever the list holds and whatever it misses.
//
// Three of the seven are scheduled jobs that keep the check private. Their REAL handlers run at their own schedule times,
// on ordinary days as well as on holidays. No row reads today's date: the clock is set on every read.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

const h = vi.hoisted(() => ({ db: null }));
vi.mock('firebase-admin/app', () => ({ getApps: () => [{}], initializeApp: vi.fn(), cert: vi.fn() }));
vi.mock('firebase-admin/firestore', async (importOriginal) => ({ ...(await importOriginal()), getFirestore: () => h.db }));
// The claims job also seeds the news desk's morning document. That part has its own tests, and no part in this one.
vi.mock('./fantasyTimesConsensus.js', () => ({ seedConsensus: async () => {} }));
vi.mock('./validatedCatalystCache.js', () => ({ flushExpiredCatalysts: async () => {} }));

import { MAINTAINED_HOLIDAY_YEARS, getSessionForDate, etWallClockToMs } from '../../src/utils/marketCalendar.js';
import * as holidays from '../../src/utils/marketHolidays.js';
import * as schedule from '../../src/utils/marketSchedule.js';
import * as battleV4 from '../../src/constants/battleTimingV4.js';
import { isWeekBanked } from '../../src/constants/leagueTournament.js';
import { isMarketHolidayToday } from './marketHolidayCheck.js';
import scoresJob from '../cron/snake-draft-daily-scores.js';
import claimsJob from '../cron/process-draft-claims.js';
import levelsJob from '../cron/compute-daily-baggerbomb-levels.js';
import { cronHeaders, withCronTestSecret } from './__fixtures__/cronAuth.js';

withCronTestSecret();

// ==================== THE DAYS, AND WHAT THE RECORD SAYS OF THEM ====================

const DAY_MS = 86_400_000;
const shift = (day, by) => new Date(Date.parse(`${day}T12:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
const weekdaysOf = (year) => {
  const days = [];
  for (let day = `${year}-01-01`; day.startsWith(String(year)); day = shift(day, 1)) {
    if (![0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) days.push(day);
  }
  return days;
};
const asked = new Map();
/** The record's own answer for a day, asked once; null outside the years it maintains. */
const sessionOf = (day) => {
  if (!asked.has(day)) asked.set(day, getSessionForDate(day));
  return asked.get(day);
};
const trades = (day) => sessionOf(day).isTradingDay;
const halfDay = (day) => sessionOf(day).isEarlyClose;
/** The next day the market trades, by the record; null once the walk leaves the years it maintains. */
const nextSession = (day) => {
  for (let next = shift(day, 1); sessionOf(next); next = shift(next, 1)) if (trades(next)) return next;
  return null;
};

/** A Date whose LOCAL date is `day`, as the browser helpers take it. */
const localNoon = (day) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const setEtClock = (day, hour, minute) => vi.setSystemTime(etWallClockToMs(day, hour, minute));
const ymd = (date) => holidays.formatDateString(date);

/** The days on which a file's answer is not the record's. */
const wrongDays = (year, answer, record) => weekdaysOf(year).filter((day) => answer(day) !== record(day));

// ==================== THE JOBS ====================

async function call(job, at) {
  vi.setSystemTime(at);
  const res = { statusCode: null, body: null, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
  await job({ method: 'GET', headers: cronHeaders(), query: {} }, res);
  return res.body;
}

/** A database that counts every touch and answers none, for the days a job is let in. */
function refusingDb() {
  const db = { touched: 0 };
  const touch = () => { db.touched += 1; throw new Error('no database in this row'); };
  return Object.assign(db, { collection: touch, doc: touch, batch: touch, runTransaction: touch });
}

/** Did the job turn the day away as a closed one? Anything but its own closed answer or real work is an error. */
async function turnedAway(job, at) {
  h.db = refusingDb();
  const body = await call(job, at);
  const closed = /^Skipped [-—] market closed/.test(body?.message ?? '');
  if (closed === (h.db.touched > 0)) throw new Error(`neither closed nor at work: ${JSON.stringify(body)}`);
  return closed;
}

const JOBS = [
  ['snake-draft-daily-scores, 21:15 UTC', scoresJob, (day) => Date.parse(`${day}T21:15:00Z`)],
  ['process-draft-claims, 9:25 AM in New York', claimsJob, (day) => etWallClockToMs(day, 9, 25)],
  ['compute-daily-baggerbomb-levels, 01:30 UTC the next day', levelsJob, (day) => Date.parse(`${shift(day, 1)}T01:30:00Z`)],
];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  for (const method of ['log', 'warn', 'error']) vi.spyOn(console, method).mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// ==================== EVERY WEEKDAY OF EVERY MAINTAINED YEAR ====================

describe.each(MAINTAINED_HOLIDAY_YEARS)('%i, every weekday against the calendar of record', (year) => {
  it('the record holds closed weekdays and half days for this year, so the rows below compare something', () => {
    expect(weekdaysOf(year).filter((day) => !trades(day)).length).toBeGreaterThan(0);
    expect(weekdaysOf(year).filter(halfDay).length).toBeGreaterThan(0);
  });

  it('src/utils/marketHolidays.js: the holiday, the trading day and the next trading day', () => {
    expect(wrongDays(year, holidays.isMarketHoliday, (day) => !trades(day))).toEqual([]);
    expect(wrongDays(year, (day) => holidays.isMarketOpen(localNoon(day)), trades)).toEqual([]);
    const known = (day) => nextSession(day) !== null;
    expect(weekdaysOf(year).filter(known).filter((day) => ymd(holidays.getNextTradingDay(localNoon(day))) !== nextSession(day))).toEqual([]);
  });

  it('src/utils/marketSchedule.js: the half days, and the market open at 10:00 AM and at 1:30 PM', () => {
    expect(wrongDays(year, schedule.isEarlyCloseDay, halfDay)).toEqual([]);
    const openAt = (hour, minute) => (day) => { setEtClock(day, hour, minute); return schedule.isMarketOpen(); };
    expect(wrongDays(year, openAt(10, 0), trades)).toEqual([]);
    expect(wrongDays(year, openAt(13, 30), (day) => trades(day) && !halfDay(day))).toEqual([]);
  });

  it('src/constants/battleTimingV4.js: the trading day, and the free agents of a closed day', () => {
    expect(wrongDays(year, (day) => battleV4.isTradingDay(localNoon(day)), trades)).toEqual([]);
    expect(wrongDays(year, (day) => battleV4.getFreeAgentConfig(localNoon(day)).includeStocks, trades)).toEqual([]);
  });

  it('api/_utils/marketHolidayCheck.js: the news desk, at noon in New York', () => {
    expect(wrongDays(year, (day) => { setEtClock(day, 12, 0); return isMarketHolidayToday(); }, (day) => !trades(day))).toEqual([]);
  });

  it.each(JOBS)('api/cron/%s: turned away on the closed days and on no other', async (_name, job, at) => {
    const wrong = [];
    for (const day of weekdaysOf(year)) if (await turnedAway(job, at(day)) !== !trades(day)) wrong.push(day);
    expect(wrong).toEqual([]);
  });

  it('api/cron/compute-daily-baggerbomb-levels: each evening’s levels are for the next day the market trades', async () => {
    const battle = { _v: 4, state: { status: 'active' }, thresholds: {}, creator: { portfolio: { star: [{ symbol: 'NVDA' }] } }, opponent: { portfolio: {} } };
    const written = [];
    const query = { where: () => query, get: async () => [{ id: 'b1', data: () => battle }] };
    vi.stubEnv('EODHD_API_KEY', 'made-up-key');
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => [{ code: 'NVDA.US', close: 100 }] }));
    h.db = { collection: () => ({ ...query, doc: () => ({ update: async (patch) => { written.push(patch['state.dailyLevels'].date); } }) }) };
    const evenings = weekdaysOf(year).filter((day) => trades(day) && nextSession(day) !== null);
    for (const day of evenings) await call(levelsJob, Date.parse(`${shift(day, 1)}T01:30:00Z`));
    expect(written).toEqual(evenings.map(nextSession));
  });
});

// ==================== NEW YEAR'S DAY, FRIDAY, JANUARY 1, 2027 ====================

describe('New Year’s Day 2027, the first holiday the old lists missed', () => {
  /** A made-up League week with these four days counted: the store, and the provider's quotes. */
  function leagueWeek(days) {
    const leg = { direction: 'long', baselinePrice: 100, baselineSource: 'draft_resolution', openedAt: 'T0', thresholdHistory: [] };
    const players = ['u1', 'u2', 'u3', 'u4'];
    const scores = (n) => Object.fromEntries(players.map((id, i) => [id, { totalPoints: n * (i + 1), picks: [], agentPoints: 0, compositePoints: n * (i + 1) }]));
    const group = {
      status: 'battle', isTraining: false,
      players: players.map((id, i) => ({ odUserId: id, picks: [{ symbol: ['NVDA', 'AMD', 'TSLA', 'AAPL'][i], legs: [leg], flipCountToday: 0 }] })),
      dailyScores: Object.fromEntries(days.map((day, i) => [`day${i + 1}`, { closeScores: scores(i + 1), recordedAt: `${day}T21:15:00Z`, recordedBy: 'cron', recordedDate: day }])),
      claimSystem: { enabled: true, currentWaiverPriority: [], processingLog: [] },
    };
    const write = (patch) => {
      for (const [key, value] of Object.entries(patch)) {
        if (key.startsWith('dailyScores.')) group.dailyScores[key.slice('dailyScores.'.length)] = value;
        else if (!key.includes('.')) group[key] = value;
      }
    };
    const snap = (data) => ({ exists: data != null, id: 'g1', data: () => data });
    const refOf = (name) => ({ get: async () => snap(name === 'tournamentGroups' ? group : null), update: async (patch) => write(patch), set: async () => {} });
    h.db = {
      collection: (name) => ({
        doc: () => refOf(name),
        where: (field, _op, value) => {
          const docs = (name === 'tournamentGroups' && group[field] === value ? [group] : []).map(snap);
          const query = { where: () => query, limit: () => query, select: () => query, get: async () => ({ empty: !docs.length, size: docs.length, docs, forEach: (cb) => docs.forEach(cb) }) };
          return query;
        },
      }),
      runTransaction: async (fn) => fn({ get: async (ref) => ref.get(), update: (_ref, patch) => write(patch), set: () => {} }),
    };
    vi.stubEnv('EODHD_API_KEY', 'made-up-key');
    vi.stubGlobal('fetch', async (url) => {
      const codes = [...new Set(decodeURIComponent(String(url)).match(/[A-Z]+\.US/g) ?? [])];
      const rows = codes.map((code) => ({ code, open: 100, high: 104, low: 99, close: 103, previousClose: 100, timestamp: Date.parse(`${days.at(-1)}T21:00:00Z`) / 1000, change: 3, change_p: 3, volume: 1 }));
      return { ok: true, status: 200, json: async () => (rows.length === 1 ? rows[0] : rows) };
    });
    return group;
  }
  const evening = (day) => call(scoresJob, Date.parse(`${day}T21:15:00Z`));

  it('the app says the market is closed at 10:00 AM Central, and opens next on Monday, January 4', () => {
    vi.setSystemTime(new Date('2027-01-01T16:00:00Z'));
    const { state, isOpen, nextOpenTime } = schedule.getMarketState();
    expect({ state, isOpen, opens: ymd(nextOpenTime) }).toEqual({ state: 'CLOSED_HOLIDAY', isOpen: false, opens: '2027-01-04' });
  });

  it('from Thursday’s close on, the next opening is Monday, January 4', () => {
    vi.setSystemTime(new Date('2026-12-31T22:00:00Z'));
    const { state, nextOpenTime } = schedule.getMarketState();
    expect({ state, opens: ymd(nextOpenTime) }).toEqual({ state: 'CLOSED_AFTERHOURS', opens: '2027-01-04' });
  });

  it.each([
    ['New Year’s Day', ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'], '2027-01-01', '2027-01-04'],
    ['Christmas Day 2026, right before this fix too', ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'], '2026-12-25', '2026-12-28'],
  ])('%s: the evening job skips, and the League’s fifth day is the Monday after', async (_name, days, holiday, monday) => {
    const group = leagueWeek(days);
    expect((await evening(holiday)).message).toBe('Skipped - market closed (weekend or holiday)');
    expect(Object.keys(group.dailyScores)).toEqual(['day1', 'day2', 'day3', 'day4']);
    expect(isWeekBanked(group)).toBe(false);
    await evening(monday);
    expect(group.dailyScores.day5?.recordedDate).toBe(monday);
    expect(isWeekBanked(group)).toBe(true);
  });
});

// ==================== NO DATES OF THEIR OWN ====================

it.each([
  'src/utils/marketHolidays.js',
  'src/utils/marketSchedule.js',
  'src/constants/battleTimingV4.js',
  'api/_utils/marketHolidayCheck.js',
  'api/cron/snake-draft-daily-scores.js',
  'api/cron/process-draft-claims.js',
  'api/cron/compute-daily-baggerbomb-levels.js',
])('%s holds no typed-in date', (file) => {
  const source = readFileSync(fileURLToPath(new URL(`../../${file}`, import.meta.url)), 'utf8');
  expect(source.match(/['"`]\d{4}-\d{2}-\d{2}['"`]/g) ?? []).toEqual([]);
});
