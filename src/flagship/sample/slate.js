// src/flagship/sample/slate.js
//
// THE SAMPLE WEEK'S FORTY STOCKS. Every price, every move and every score here
// is made up: this is the week the game's mockup played, so the screens can be
// seen and tested before there is a real one. Who the companies are is in
// ../solo/companies.js. Nothing outside the preview reads this folder.
//
//   normalDayPct  how far the stock moves on a normal day, in percent
//   close         last Friday's close
//   setup         what its chart looks like: up, turning, breakout, sideways or falling
//   chart         how good that chart is, 0 to 100
//   week          its moves from Monday to Friday, in percent

import { COMPANIES, FUND_NAMES } from '../solo/companies.js';

export { GROUPS, MARKET, fundOf } from '../solo/companies.js';

const NUMBERS = {
  GEV: { normalDayPct: 3.2, close: 598, setup: 'up', chart: 92, week: [5, -0.7, 1.4, 0.9, 1.2] },
  VST: { normalDayPct: 4.2, close: 186.4, setup: 'up', chart: 89, week: [2.6, -4.3, 2, -1.3, 2.9] },
  ETN: { normalDayPct: 2.2, close: 371.25, setup: 'up', chart: 84, week: [1.2, -0.6, 0.8, 1.3, -0.9] },
  CEG: { normalDayPct: 3.4, close: 347.8, setup: 'turning', chart: 80, week: [1.9, -2.6, 0.6, 0.4, 2.2] },
  PWR: { normalDayPct: 2.4, close: 436.1, setup: 'up', chart: 79, week: [1.6, 0.4, 0.9, 0.7, 1.1] },
  NRG: { normalDayPct: 3.6, close: 164.2, setup: 'breakout', chart: 74, week: [0.9, 2.6, 2.4, 1.2, 7.4] },
  NVDA: { normalDayPct: 2.9, close: 187.65, setup: 'sideways', chart: 82, week: [1.1, -3.1, 1.9, -0.6, 2.1] },
  AMD: { normalDayPct: 3.8, close: 213.9, setup: 'sideways', chart: 66, week: [-0.9, -4.8, 2.7, -1.4, 1.2] },
  AVGO: { normalDayPct: 3.3, close: 361.4, setup: 'up', chart: 81, week: [0.8, -0.9, 2.4, 0.3, -0.8] },
  MU: { normalDayPct: 3.9, close: 238.15, setup: 'up', chart: 87, week: [-2.1, 2.4, 3.9, 0.8, -0.4] },
  ANET: { normalDayPct: 3.1, close: 141.6, setup: 'turning', chart: 74, week: [1.2, -1.6, 2.1, -0.8, 1.4] },
  INTC: { normalDayPct: 3.4, close: 37.2, setup: 'falling', chart: 58, week: [4.6, 1.1, -1.3, 2.1, 1.2] },
  PLTR: { normalDayPct: 4.1, close: 178.35, setup: 'breakout', chart: 78, week: [1.5, -2.2, 3.1, -1, 4.4] },
  CRWD: { normalDayPct: 3, close: 511.7, setup: 'up', chart: 76, week: [0.9, 1.2, -1.1, 1.4, 3.1] },
  NOW: { normalDayPct: 2.4, close: 172.4, setup: 'sideways', chart: 60, week: [-0.6, 0.8, 0.5, -1.9, 0.7] },
  NFLX: { normalDayPct: 2.1, close: 109.85, setup: 'up', chart: 77, week: [0.5, 1.3, -0.4, 0.9, 1.1] },
  SHOP: { normalDayPct: 3.7, close: 161.5, setup: 'breakout', chart: 81, week: [2, 1.6, -0.8, 2.4, 3.9] },
  AMZN: { normalDayPct: 1.9, close: 231.9, setup: 'up', chart: 83, week: [0.7, 0.6, 1.1, 0.4, 2] },
  NKE: { normalDayPct: 2, close: 66.3, setup: 'falling', chart: 57, week: [0.9, 2.1, -0.5, 1.5, 0.3] },
  SBUX: { normalDayPct: 1.8, close: 85.75, setup: 'falling', chart: 56, week: [-0.3, 1.2, 0.4, 0.8, 0.8] },
  COST: { normalDayPct: 1.3, close: 912.6, setup: 'up', chart: 82, week: [1.4, 0.6, 0.5, -0.4, 2.1] },
  WMT: { normalDayPct: 1.2, close: 107.45, setup: 'up', chart: 78, week: [0.4, 1.3, -0.1, 0.7, 0.6] },
  MCD: { normalDayPct: 1.1, close: 305.8, setup: 'sideways', chart: 70, week: [-0.2, 0.8, 0.3, 0.2, -0.1] },
  RCL: { normalDayPct: 2.8, close: 287.9, setup: 'up', chart: 93, week: [1.4, 1.7, -0.9, 2, 1.1] },
  DECK: { normalDayPct: 3, close: 96.2, setup: 'turning', chart: 66, week: [1.1, 1.4, 1, 1.8, 3.1] },
  LLY: { normalDayPct: 2.2, close: 1041.5, setup: 'turning', chart: 77, week: [1.2, 1.5, -0.6, 0.5, 2.3] },
  UNH: { normalDayPct: 2.3, close: 331.6, setup: 'falling', chart: 55, week: [2.4, 0.6, 1.6, -1.1, 1.2] },
  ISRG: { normalDayPct: 1.9, close: 547.3, setup: 'up', chart: 74, week: [0.9, 0.5, 2, -0.3, 1.4] },
  JNJ: { normalDayPct: 1.1, close: 206.1, setup: 'sideways', chart: 73, week: [0.1, 1.2, -0.2, 0.3, 0.2] },
  JPM: { normalDayPct: 1.5, close: 311.75, setup: 'up', chart: 76, week: [0.8, -0.4, 1.6, 0.3, 1.2] },
  COIN: { normalDayPct: 5, close: 268.4, setup: 'breakout', chart: 79, week: [3.2, -3.4, 4.4, -2.2, 5.2] },
  HOOD: { normalDayPct: 4.6, close: 121.9, setup: 'up', chart: 85, week: [1.8, -1.2, 2.9, -1.7, 2.6] },
  PYPL: { normalDayPct: 2.4, close: 61.85, setup: 'falling', chart: 54, week: [-0.7, 1.4, 0.3, 0.6, -0.9] },
  V: { normalDayPct: 1.2, close: 342.2, setup: 'sideways', chart: 72, week: [0.5, 0.9, 0.5, -0.1, 1.3] },
  XOM: { normalDayPct: 1.5, close: 117.6, setup: 'turning', chart: 68, week: [1, -0.8, 0.6, 1.6, 0.2] },
  OXY: { normalDayPct: 2.3, close: 42.35, setup: 'falling', chart: 53, week: [1.2, -1, 0.2, 2.4, -0.7] },
  CAT: { normalDayPct: 1.8, close: 588.4, setup: 'up', chart: 78, week: [1.3, -0.9, 0.7, 0.5, 1.9] },
  BA: { normalDayPct: 2.4, close: 216.05, setup: 'falling', chart: 52, week: [-0.7, 0.9, 0.6, -1.4, 2.5] },
  TSLA: { normalDayPct: 3.7, close: 437.8, setup: 'falling', chart: 59, week: [-1.6, 3.1, 1.3, 1.9, 3.9] },
  KO: { normalDayPct: 1, close: 70.9, setup: 'sideways', chart: 74, week: [0.4, 1.1, 0.3, 0.2, 1.6] },
};
/** They move like the stocks above. Their prices and moves are made up too. */
const FUND_NUMBERS = {
  SPY: { normalDayPct: 0.9, close: 684.2, setup: 'up', week: [0.7, -0.5, 0.9, 0.2, 1.1] },
  XLU: { normalDayPct: 1.2, close: 43.8, setup: 'up', week: [1, -1.1, 0.9, 0.1, 1.6] },
  XLI: { normalDayPct: 1.1, close: 157.3, setup: 'up', week: [1.2, -0.4, 0.8, 0.5, 1] },
  XLK: { normalDayPct: 1.5, close: 145.9, setup: 'turning', week: [0.8, -1.3, 1.6, -0.2, 1.4] },
  XLC: { normalDayPct: 1.2, close: 118.6, setup: 'up', week: [0.4, 0.5, 0.2, 0.3, 0.8] },
  XLY: { normalDayPct: 1.3, close: 120.4, setup: 'sideways', week: [0.1, 1.2, 0.6, 0.9, 1.6] },
  XLP: { normalDayPct: 0.8, close: 78.9, setup: 'up', week: [0.5, 0.7, 0.1, 0.2, 0.9] },
  XLV: { normalDayPct: 0.9, close: 154.7, setup: 'turning', week: [0.8, 0.7, 0.3, -0.2, 0.9] },
  XLF: { normalDayPct: 1.1, close: 54.3, setup: 'up', week: [0.6, -0.5, 1.1, -0.2, 1.1] },
  XLE: { normalDayPct: 1.4, close: 45.2, setup: 'falling', week: [0.9, -0.8, 0.4, 1.7, -0.2] },
};

const withNumbers = (numbers) => (company) => ({ ...company, ...numbers[company.symbol] });
export const SLATE = Object.freeze(COMPANIES.map(withNumbers(NUMBERS)));
/** The funds a plan can look at: SPY for the whole market, and one for each sector. */
export const FUNDS = Object.freeze(FUND_NAMES.map(withNumbers(FUND_NUMBERS)));

/**
 * What the last days before the week did to some of the charts (market.js SHAPES), beside their setup: resting under a
 * high, through that high on Friday, back over an average, turned up after a hard fall, or under an old low and back.
 */
const LATELY = Object.entries({ rested: ['VST', 'MU', 'HOOD', 'CRWD', 'AMZN'], fresh: ['GEV', 'AVGO', 'RCL', 'NRG', 'PLTR', 'SHOP', 'COIN'], recovered: ['AMD', 'MCD', 'NOW'], washed: ['INTC', 'TSLA'], shaken: ['OXY', 'NKE'] });
const LATELY_OF = new Map(LATELY.flatMap(([how, symbols]) => symbols.map((symbol) => [symbol, how])));
/** How a stock's last four weeks are drawn: by what its last days did, else by its setup. */
export const shapeOf = (symbol) => LATELY_OF.get(symbol) ?? stockOf(symbol).setup;

const BY_SYMBOL = new Map([...SLATE, ...FUNDS].map((s) => [s.symbol, s]));

/** One stock of the sample week, or one of its funds. */
export const stockOf = (symbol) => BY_SYMBOL.get(symbol);
