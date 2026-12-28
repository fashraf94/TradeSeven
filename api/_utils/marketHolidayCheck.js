// api/_utils/marketHolidayCheck.js
// Server-side market holiday check for cron endpoints.
// It holds no dates: the holidays come from the calendar of record.

import { isMarketHoliday } from '../../src/utils/marketCalendar.js';

export function isMarketHolidayToday() {
  const today = new Date().toISOString().split('T')[0];
  return isMarketHoliday(today);
}
