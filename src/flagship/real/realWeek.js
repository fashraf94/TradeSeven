// src/flagship/real/realWeek.js
//
// A REAL PAST WEEK TO PLAY, made from the prices that have come in so far
// (prices.js asks for them). It brings what the sample brings
// (../sample/sampleGame.js), and says what is not there yet:
//
//   nothing but its days   the player can choose what to bring (SLATE is empty)
//   every stock's days     the draft can start: how far each stock moves, where its chart stands, its patterns
//   the half hours too     the first bell can ring (COMING is null)

import { chartsOf } from '../solo/charts.js';
import { COMPANIES, FUND_NAMES, MARKET } from '../solo/companies.js';
import { CHECK, CLOSE, HALF_HOUR } from '../solo/moments.js';
import { opinionsOf, reasonsAtCheck, viewsAtCheck } from '../solo/opinions.js';
import { scoutingOf } from '../solo/scouting.js';
import { PRINT, marketOf, standing } from './market.js';
import * as people from './people.js';
import { normalDayOf, readStock } from './reading.js';

/** Everybody whose prices a week needs: the forty stocks, and the ten funds their plans look at. */
export const SYMBOLS = Object.freeze([...COMPANIES, ...FUND_NAMES].map((c) => c.symbol));
/** How far apart two teams usually end a day of a real week, in points, and the lead at which the agents change how bold they are. */
export const DAY_SWING = 140, BIG_LEAD = 80;

/**
 * Who a stock or a fund is, and where it stands before the week: { normalDayPct, close, setup, chart }, worked out from
 * its days (reading.js). Null for one that has too few.
 */
function numbersOf(days, week) {
  const stood = standing(days, week), normalDayPct = stood && stood.before.length > 14 ? normalDayOf(stood.before) : null, read = normalDayPct && readStock(stood.before, normalDayPct);
  return read ? { normalDayPct, close: stood.before[stood.before.length - 1].close, ...read } : null;
}

/** A week before any price is in. */
const nothingYet = (week) => ({ WEEK: week, CHECK, CLOSE, HALF_HOUR, PRINT });

/**
 * @param {Object} o
 * @param {Array} o.week                          its trading days (../week.js weekSessions)
 * @param {Map<string, Array>|null} [o.days]      every symbol's days (answers.js readDays); null until all are there
 * @param {Map<string, Array>|null} [o.bars]      every symbol's bars (answers.js readBars); null until all are there
 * @param {{ done: number, of: number, left: number }|null} [o.coming]  what it still waits for (realGame.js)
 * @returns {Object|null} a world for ../solo/game.js; null when the days are there and too few of them for one of the
 *   stocks, or when the market has no prices for one of the week's days
 */
export function realWeek({ week, days = null, bars = null, coming = null }) {
  const numbers = new Map(days ? SYMBOLS.map((symbol) => [symbol, numbersOf(days.get(symbol), week)]) : []);
  if (days && SYMBOLS.some((symbol) => !numbers.get(symbol))) return null;
  const who = new Map([...COMPANIES, ...FUND_NAMES].map((c) => [c.symbol, Object.freeze({ ...c, ...numbers.get(c.symbol) })])), stockOf = (symbol) => who.get(symbol);
  const SLATE = Object.freeze(days ? COMPANIES.map((c) => stockOf(c.symbol)) : []);
  const market = days ? marketOf({ week, days, bars, stockOf }) : nothingYet(week);
  if (days && week.some(({ date }, day) => !days.get(MARKET).some((row) => row.date === date) || (bars && !market.priceAt(MARKET, day, CLOSE)))) return null;
  const opinions = opinionsOf({ SLATE, stockOf, chartOf: market.chartOf, monthPrices: market.monthPrices, bigLead: BIG_LEAD });
  return Object.freeze({ ...market, SLATE, stockOf, ...(days && chartsOf({ ...market, stockOf, barsOf: market.watchedBars })), ...people, ...opinions, viewsAtCheck, reasonsAtCheck, ...scoutingOf({ stockOf }), DAY_SWING, BIG_LEAD, DAY_BY_DAY: true, COMING: coming });
}
