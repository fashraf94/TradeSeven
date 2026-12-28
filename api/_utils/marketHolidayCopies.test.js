// api/_utils/marketHolidayCopies.test.js
//
// EVERY HOLIDAY COPY AGAINST THE CALENDAR OF RECORD (pilot audit fixes, item C). Seven files held a holiday list of their
// own, and every one of the seven ended with 2026. They now ask src/utils/marketCalendar.js. These rows walk every day of
// every year that calendar maintains, weekends too, and compare each file's own answer with it, half days included, so a
// file that goes back to a list of its own is red, whatever the list holds and whatever it misses.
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
vi.setConfig({ testTimeout: 30_000 }); // a row walks a whole year

// ==================== THE DAYS, AND WHAT THE RECORD SAYS OF THEM ====================

const DAY_MS = 86_400_000;
const shift = (day, by) => new Date(Date.parse(`${day}T12:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
const daysOf = (year) => {
  const days = [];
  for (let day = `${year}-01-01`; day.startsWith(String(year)); day = shift(day, 1)) days.push(day);
  return days;
};
const asked = new Map();
/** The record's own answer for a day, asked once. */
const sessionOf = (day) => {
  if (!asked.has(day)) asked.set(day, getSessionForDate(day));
  return asked.get(day);
};
const trades = (day) => sessionOf(day).isTradingDay;
const halfDay = (day) => sessionOf(day).isEarlyClose;
const weekend = (day) => [0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay());
/** A weekday the market is closed on: what a holiday list holds. */
const holiday = (day) => !weekend(day) && !trades(day);

/** Every day the market trades, in all the maintained years. */
const SESSIONS = MAINTAINED_HOLIDAY_YEARS.flatMap(daysOf).filter(trades);
/** The next one after `day`, and the next three from `day` on; null where the maintained years end first. */
const nextSession = (day) => SESSIONS.find((session) => session > day) ?? null;
const threeSessions = (day) => { const three = SESSIONS.filter((session) => session >= day).slice(0, 3); return three.length === 3 ? three.join(' ') : null; };

/** A Date whose LOCAL fields are this wall clock, as the browser helpers take it and give it back. */
const localTime = (day, hour, minute = 0) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, hour, minute); };
const ymd = (date) => holidays.formatDateString(date);
const wallClock = (date) => `${ymd(date)} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
const setEtClock = (day, hour, minute) => vi.setSystemTime(etWallClockToMs(day, hour, minute));

/** The days on which a file's answer is not the record's. Where the record has no answer (null), nothing is compared. */
const wrongDays = (year, answer, record) => daysOf(year).filter((day) => record(day) !== null && answer(day) !== record(day));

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

const inTheEvening = (day) => Date.parse(`${day}T21:15:00Z`);
const beforeTheOpen = (day) => etWallClockToMs(day, 9, 25);
const thatNight = (day) => Date.parse(`${shift(day, 1)}T01:30:00Z`);
const JOBS = [
  ['snake-draft-daily-scores, 21:15 UTC', scoresJob, inTheEvening],
  ['process-draft-claims, 9:25 AM in New York', claimsJob, beforeTheOpen],
  ['compute-daily-baggerbomb-levels, 01:30 UTC the next day', levelsJob, thatNight],
];

const PLAYERS = ['u1', 'u2', 'u3', 'u4'];
const answerOf = (docs) => ({ empty: !docs.length, size: docs.length, docs, forEach: (each) => docs.forEach(each) });

/** What day of its battle does the job count each of three casual drafts at? The scores job writes the number. The claims
 *  job names it for a draft whose claims are done for that very day, so each draft says which day that should be. */
async function countedDays(job, at, day) {
  const before = SESSIONS.slice(0, SESSIONS.indexOf(day));
  const drafts = [
    ['began two sessions ago, by its stored start', 3, { battleStartDate: before.at(-2) }],
    ['completed today, before the open', 1, { battleStartTime: etWallClockToMs(day, 8, 0) }],
    ['completed at noon of the session before', 1, { battleStartTime: etWallClockToMs(before.at(-1), 12, 0) }],
  ].map(([id, right, start]) => ({
    id, right, status: 'battle', players: PLAYERS.map((odUserId) => ({ odUserId, picks: ['NVDA'] })), lockedPrices: { NVDA: 100 },
    claimSystem: { enabled: true, lastProcessedDay: right }, ...start,
  }));
  const counted = {};
  const none = { where: () => none, limit: () => none, select: () => none, get: async () => answerOf([]) };
  const battles = { ...none, where: () => battles, get: async () => answerOf(drafts.map((draft) => ({ id: draft.id, data: () => draft }))) };
  h.db = {
    collection: (name) => ({
      ...(name === 'drafts' ? battles : none),
      doc: (id) => ({ get: async () => ({ exists: false, data: () => null }), collection: () => none, update: async (patch) => { counted[id] = patch.currentTradingDay; } }),
    }),
  };
  const body = await call(job, at(day));
  for (const { draftId, day: number } of body.details ?? []) if (number !== undefined) counted[draftId] = number;
  return drafts.filter((draft) => counted[draft.id] !== draft.right).map((draft) => `${day}: ${draft.id}, day ${counted[draft.id]}`);
}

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

// ==================== EVERY DAY OF EVERY MAINTAINED YEAR ====================

describe.each(MAINTAINED_HOLIDAY_YEARS)('%i, every day against the calendar of record', (year) => {
  it('the record holds holidays and half days for this year, so the rows below compare something', () => {
    expect(daysOf(year).filter(holiday).length).toBeGreaterThan(0);
    expect(daysOf(year).filter(halfDay).length).toBeGreaterThan(0);
  });

  it('src/utils/marketHolidays.js: the holiday, the trading day, the next one and the next three', () => {
    expect(wrongDays(year, holidays.isMarketHoliday, holiday)).toEqual([]);
    expect(wrongDays(year, (day) => holidays.isMarketOpen(localTime(day, 12)), trades)).toEqual([]);
    expect(wrongDays(year, (day) => ymd(holidays.getNextTradingDay(localTime(day, 12))), nextSession)).toEqual([]);
    expect(wrongDays(year, (day) => holidays.getTradingDaysFromDate(localTime(day, 12), 3).map(ymd).join(' '), threeSessions)).toEqual([]);
  });

  it.each([[9, 25], [10, 0], [13, 30], [18, 0]])('src/utils/marketSchedule.js at %i:%i in New York: all it says of the market', (hour, minute) => {
    const said = (day) => {
      setEtClock(day, hour, minute);
      const { isOpen, state, isEarlyClose, nextOpenTime, nextCloseTime } = schedule.getMarketState();
      return JSON.stringify({
        state, opens: wallClock(nextOpenTime), closes: wallClock(nextCloseTime), open: [isOpen, schedule.isMarketOpen()],
        halfDay: [isEarlyClose, schedule.isEarlyCloseDay(), schedule.isEarlyCloseDay(day)], holiday: schedule.isTodayHoliday(), warmUp: schedule.isPreMarketWindow(),
      });
    };
    const record = (day) => {
      const at = etWallClockToMs(day, hour, minute);
      const { openMs, closeMs } = sessionOf(day);
      const toOpen = trades(day) && at < openMs;
      const open = trades(day) && at >= openMs && at < closeMs;
      const warmUp = toOpen && at >= openMs - 10 * 60_000;
      const opens = toOpen ? day : nextSession(day);
      if (opens === null) return null;
      const closes = open ? day : opens;
      return JSON.stringify({
        state: weekend(day) ? 'CLOSED_WEEKEND' : holiday(day) ? 'CLOSED_HOLIDAY' : open ? 'OPEN' : warmUp ? 'PRE_MARKET' : 'CLOSED_AFTERHOURS',
        opens: `${opens} 09:30`, closes: `${closes} ${halfDay(closes) ? '13:00' : '16:00'}`, open: [open, open],
        halfDay: [halfDay(day), halfDay(day), halfDay(day)], holiday: holiday(day), warmUp,
      });
    };
    expect(wrongDays(year, said, record)).toEqual([]);
  });

  it('src/constants/battleTimingV4.js: the trading day, the three days of a battle, and the free agents', () => {
    expect(wrongDays(year, (day) => battleV4.isTradingDay(localTime(day, 12)), trades)).toEqual([]);
    expect(wrongDays(year, (day) => battleV4.getTradingDayDates(localTime(day, 12), 3).join(' '), threeSessions)).toEqual([]);
    const stocksAt = (hour, minute) => (day) => battleV4.getFreeAgentConfig(localTime(day, hour, minute)).includeStocks;
    expect(wrongDays(year, stocksAt(10, 0), trades)).toEqual([]);
    // Older than this change and listed in the build record: these hours know no half day, so on its afternoon stocks are
    // still offered until 4:00 PM. The half days are the only days on which the hours differ from the record.
    expect(wrongDays(year, stocksAt(15, 30), (day) => trades(day) && !halfDay(day))).toEqual(daysOf(year).filter(halfDay));
  });

  it('api/_utils/marketHolidayCheck.js: the news desk, at noon in New York', () => {
    expect(wrongDays(year, (day) => { setEtClock(day, 12, 0); return isMarketHolidayToday(); }, holiday)).toEqual([]);
  });

  it.each(JOBS)('api/cron/%s: turned away on the closed days and on no other', async (_name, job, at) => {
    const wrong = [];
    for (const day of daysOf(year)) if (await turnedAway(job, at(day)) !== !trades(day)) wrong.push(day);
    expect(wrong).toEqual([]);
  });

  it.each(JOBS.slice(0, 2))('api/cron/%s: the day of the battle it counts, on every day the market trades', async (_name, job, at) => {
    vi.stubEnv('EODHD_API_KEY', 'made-up-key');
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => [{ code: 'NVDA', close: 100 }] }));
    const wrong = [];
    for (const day of SESSIONS.slice(2).filter((session) => session.startsWith(String(year)))) wrong.push(...await countedDays(job, at, day));
    expect(wrong).toEqual([]);
  });

  it('api/cron/compute-daily-baggerbomb-levels: each evening’s levels are for the next day the market trades', async () => {
    const battle = { _v: 4, state: { status: 'active' }, thresholds: {}, creator: { portfolio: { star: [{ symbol: 'NVDA' }] } }, opponent: { portfolio: {} } };
    const written = [];
    const query = { where: () => query, get: async () => [{ id: 'b1', data: () => battle }] };
    vi.stubEnv('EODHD_API_KEY', 'made-up-key');
    vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => [{ code: 'NVDA.US', close: 100 }] }));
    h.db = { collection: () => ({ ...query, doc: () => ({ update: async (patch) => { written.push(patch['state.dailyLevels'].date); } }) }) };
    const evenings = daysOf(year).filter((day) => trades(day) && nextSession(day) !== null);
    for (const day of evenings) await call(levelsJob, thatNight(day));
    expect(written).toEqual(evenings.map(nextSession));
  });
});

// ==================== NEW YEAR'S DAY, FRIDAY, JANUARY 1, 2027 ====================

describe('New Year’s Day 2027, the first holiday the old lists missed', () => {
  /** A made-up League week with these four days counted: the store, and the provider's quotes. */
  function leagueWeek(days) {
    const leg = { direction: 'long', baselinePrice: 100, baselineSource: 'draft_resolution', openedAt: 'T0', thresholdHistory: [] };
    const scores = (n) => Object.fromEntries(PLAYERS.map((id, i) => [id, { totalPoints: n * (i + 1), picks: [], agentPoints: 0, compositePoints: n * (i + 1) }]));
    const group = {
      status: 'battle', isTraining: false,
      players: PLAYERS.map((id, i) => ({ odUserId: id, picks: [{ symbol: ['NVDA', 'AMD', 'TSLA', 'AAPL'][i], legs: [leg], flipCountToday: 0 }] })),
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
          const query = { where: () => query, limit: () => query, select: () => query, get: async () => answerOf(docs) };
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
  const evening = (day) => call(scoresJob, inTheEvening(day));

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
  ])('%s: the evening job skips, and the League’s fifth day is the Monday after', async (_name, days, closedDay, monday) => {
    const group = leagueWeek(days);
    expect((await evening(closedDay)).message).toBe('Skipped - market closed (weekend or holiday)');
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
  expect(source.match(/['"`](?:\d{4}-)?\d{2}-\d{2}['"`]/g) ?? []).toEqual([]);
});
