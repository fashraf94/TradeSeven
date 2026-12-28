// Trading-day helpers. They hold no dates: the holidays come from the calendar of record.
import { isMarketHoliday } from './marketCalendar.js';

export { isMarketHoliday };

export function formatDateString(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isMarketOpen(date) {
  const day = date.getDay();
  if (day === 0 || day === 6) return false; // Weekend
  return !isMarketHoliday(formatDateString(date));
}

export function getNextTradingDay(date) {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  while (!isMarketOpen(next)) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

// Returns array of N trading days starting from (and including, if it's a trading day) startDate
export function getTradingDaysFromDate(startDate, count) {
  const days = [];
  let current = new Date(startDate);
  while (days.length < count) {
    if (isMarketOpen(current)) {
      days.push(new Date(current));
    }
    current.setDate(current.getDate() + 1);
  }
  return days;
}
