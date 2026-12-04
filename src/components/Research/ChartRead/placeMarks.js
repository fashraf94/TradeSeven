// src/components/Research/ChartRead/placeMarks.js
//
// The Chart view's read — WHERE EACH MARK SITS (MK-5; spec docs/specs/CHART_READ_SPEC_V1.md). A mark carries the
// record's own date; this finds the chart's bar for it. 1D: the bar of that day. 1W: the week bar holding that
// day (the StockChart record-pin rule). Mark 3 (the 50-day five sessions ago) sits five sessions before the
// record's day, counted on the daily series' own dates — the same count on 1D and 1W. A date with no bar on the
// chart draws nothing (never a nearest guess). Positions only: no value is read or changed here. Pure.
//
// The setup's plan (LV-9, build prompt of 3 Dec 2026) is placed the same way: its lines start at the bar of the record's
// day (placePlan); its levels are levelsCard.js's, from §5 (setupLevels.js), never computed here.

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** A daily/weekly chart time is a local-midnight parse of a calendar date (chartUtils.formatTime); this recovers it. */
export const calendarDateOf = (time) => {
  const d = new Date(time * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The Monday (YYYY-MM-DD) of the week holding a date. */
export const weekStartOf = (dateKey) => {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/** The date `back` sessions before `day` on the daily series (newest first), or null. */
export function sessionsBefore(day, back, dailyDates) {
  if (!Array.isArray(dailyDates)) return null;
  const i = dailyDates.indexOf(day);
  if (i < 0 || i + back >= dailyDates.length) return null;
  const d = dailyDates[i + back];
  return typeof d === 'string' && DATE_RE.test(d) ? d : null;
}

/** The chart's bar for a date: 1D the day's own bar, 1W the week bar holding it — or null (never a nearest guess). */
function barLookup(barTimes, timeframe) {
  const times = Array.isArray(barTimes) ? barTimes : [];
  const byDay = new Map();
  const byWeek = new Map();
  for (const t of times) {
    const day = calendarDateOf(t);
    byDay.set(day, t);
    if (!byWeek.has(weekStartOf(day))) byWeek.set(weekStartOf(day), t);
  }
  return (day) => {
    if (typeof day !== 'string' || !DATE_RE.test(day)) return null;
    return (timeframe === '1W' ? byWeek.get(weekStartOf(day)) : byDay.get(day)) ?? null;
  };
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/**
 * LV-9 (build prompt of 3 Dec 2026): the setup's plan for the chart's primitive — its two levels, the close, and the bar of
 * the record's day (1D: that day's; 1W: the week bar holding it), where its lines start; the words that label them. Null on
 * any other chart (Battle included), or where the record's day has no bar.
 * @param {{ plan: { stop: number, target: number|null, close: number, day: string } | null, barTimes: number[],
 *   timeframe: string, words: { stop: string, target: string } }} p
 */
export function placePlan({ plan, barTimes, timeframe, words }) {
  if ((timeframe !== '1D' && timeframe !== '1W') || !plan || !isNum(plan.stop)) return null;
  const time = barLookup(barTimes, timeframe)(plan.day);
  if (time == null) return null;
  return { stop: plan.stop, target: isNum(plan.target) ? plan.target : null, close: plan.close, time, words: { stop: words?.stop, target: words?.target } };
}

/**
 * The scene for the chart's primitive: each SHOWN mark placed on its bar, lit or not.
 * @param {{ marks: object[], shown: number[], lit: number[], barTimes: number[], timeframe: '1D'|'1W', dailyDates?: string[]|null }} p
 * @returns {Array<{ n, id, kind, time, value, lit, times? }>}
 */
export function placeMarks({ marks, shown, lit, barTimes, timeframe, dailyDates = null }) {
  if (timeframe !== '1D' && timeframe !== '1W') return [];
  const barOf = barLookup(barTimes, timeframe);
  const show = new Set(shown || []);
  const on = new Set(lit || []);
  const out = [];
  for (const m of marks || []) {
    if (!show.has(m.n)) continue;
    const day = m.sessionsBack ? sessionsBefore(m.day, m.sessionsBack, dailyDates) : m.day;
    const time = barOf(day);
    if (time == null) continue;
    const item = { n: m.n, id: m.id, kind: m.kind, time, value: m.value, lit: on.has(m.n) };
    if (m.kind === 'bracket') {
      const ts = (m.days || []).map(barOf);
      if (ts.length !== 3 || ts.some((t) => t == null)) continue;
      item.times = ts;
    }
    out.push(item);
  }
  return out;
}
