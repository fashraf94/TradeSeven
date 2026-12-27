// api/_utils/planUpdates/holidays.js
//
// WHICH HOLIDAY CLOSES THE MARKET ON A DAY (monitoring in tabs, the server half, Part B). The market calendar
// (src/utils/marketCalendar.js) says that a day is closed and keeps the holiday's name only as a comment, so the names are
// written here as codes, one for each weekday the calendar closes in the years it holds. The calendar stays the judge of
// what is closed: calendar.js asks it for every day it takes from this table. holidays.test.js holds the two equal, day
// for day, over every year the calendar holds, so a year added there without its codes here is a failing test.
// Codes only: the words are the screens'.

/** The holidays' codes, in the order a year holds them. */
export const CLOSED_CODES = Object.freeze(['new_year', 'mlk_day', 'presidents_day', 'good_friday', 'memorial_day', 'juneteenth', 'independence_day', 'labor_day', 'thanksgiving', 'christmas']);

/** Each weekday the market is closed all day, and the holiday's code. */
export const CLOSED_DAYS = Object.freeze({
  '2026-01-01': 'new_year',
  '2026-01-19': 'mlk_day',
  '2026-02-16': 'presidents_day',
  '2026-04-03': 'good_friday',
  '2026-05-25': 'memorial_day',
  '2026-06-19': 'juneteenth',
  '2026-07-03': 'independence_day',
  '2026-09-07': 'labor_day',
  '2026-11-26': 'thanksgiving',
  '2026-12-25': 'christmas',
  '2027-01-01': 'new_year',
  '2027-01-18': 'mlk_day',
  '2027-02-15': 'presidents_day',
  '2027-03-26': 'good_friday',
  '2027-05-31': 'memorial_day',
  '2027-06-18': 'juneteenth',
  '2027-07-05': 'independence_day',
  '2027-09-06': 'labor_day',
  '2027-11-25': 'thanksgiving',
  '2027-12-24': 'christmas',
});

const YEARS = Object.keys(CLOSED_DAYS).map((day) => Number(day.slice(0, 4)));
/** The first and the last year the market calendar holds, as this table does. */
export const YEARS_HELD = Object.freeze({ first: YEARS[0], last: YEARS.at(-1) });
